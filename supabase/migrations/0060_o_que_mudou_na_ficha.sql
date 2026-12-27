-- Tiny Cats · o que mudou na ficha (lote 504)
-- Guarda, para o dono da ficha, o que OUTRA pessoa mudou nela: quando, quem e o quê (equipamento, habilidades, atributos…).
-- O que o próprio dono muda não entra. Só o dono lê. Mudanças da mesma pessoa em 10 minutos ficam numa linha só.
-- Se algo aqui falhar, a ficha é gravada do mesmo jeito.
create table if not exists public.ficha_mudancas (
  id bigint generated always as identity primary key,
  mesa_id uuid not null references public.mesas (id) on delete cascade,
  pc_id text not null,
  pc_nome text not null default '',
  dono_id uuid not null references auth.users (id) on delete cascade,
  por uuid,
  por_nome text not null default '',
  desde timestamptz not null default now(),
  ate timestamptz not null default now(),
  mud jsonb not null default '[]'::jsonb
);
create index if not exists ficha_mudancas_dono_idx on public.ficha_mudancas (dono_id, ate desc);
create index if not exists ficha_mudancas_mesa_idx on public.ficha_mudancas (mesa_id);
alter table public.ficha_mudancas enable row level security;
revoke all on public.ficha_mudancas from anon, authenticated;
grant select on public.ficha_mudancas to authenticated;
create policy "o dono lê o que mudou na ficha dele" on public.ficha_mudancas for select to authenticated using (dono_id = (select auth.uid()));

-- a diferença entre duas fichas: [{ k: o campo, t: 'novo' | 'saiu' | 'mudou', n: o nome da coisa, de, para }]
create or replace function privado.dif_ficha(a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k text; va jsonb; vb jsonb; out jsonb := '[]'::jsonb; r record;
begin
  for k in select x from jsonb_object_keys(coalesce(a, '{}') || coalesce(b, '{}')) x loop
    va := a -> k; vb := b -> k; continue when va is not distinct from vb or k in ('arvVistas', 'leitura');
    if jsonb_typeof(coalesce(vb, va)) = 'array' and jsonb_typeof(coalesce(va, vb)) = 'array' and coalesce(vb, va) @? '$[*] ? (@.nome != null)' then
      for r in
        select coalesce(y.n, x.n) n, x.e ea, y.e eb from
          (select coalesce(e ->> 'id', e ->> 'nome') c, left(coalesce(e ->> 'nome', ''), 80) n, e from jsonb_array_elements(coalesce(va, '[]')) e where jsonb_typeof(e) = 'object') x
          full join (select coalesce(e ->> 'id', e ->> 'nome') c, left(coalesce(e ->> 'nome', ''), 80) n, e from jsonb_array_elements(coalesce(vb, '[]')) e where jsonb_typeof(e) = 'object') y on x.c = y.c
        where x.e is distinct from y.e
      loop
        out := out || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('k', k, 't', case when r.ea is null then 'novo' when r.eb is null then 'saiu' else 'mudou' end, 'n', r.n,
          'c', case when r.ea is not null and r.eb is not null then (select left(string_agg(z, ', '), 160) from jsonb_object_keys(r.ea || r.eb) z where r.ea -> z is distinct from r.eb -> z) end)));
      end loop;
    elsif jsonb_typeof(coalesce(vb, va)) in ('string', 'number', 'boolean') then
      out := out || jsonb_build_array(jsonb_build_object('k', k, 't', 'mudou', 'de', case when k = 'img' then '' else left(coalesce(va #>> '{}', ''), 80) end, 'para', case when k = 'img' then '' else left(coalesce(vb #>> '{}', ''), 80) end));
    else
      out := out || jsonb_build_array(jsonb_build_object('k', k, 't', 'mudou'));
    end if;
  end loop;
  return out;
end $$;

create or replace function privado.anota_mudanca_da_ficha() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v jsonb; v_id bigint;
begin
  begin
    if new.dono_id is null or v_uid is null or v_uid = new.dono_id then return null; end if;
    v := privado.dif_ficha(old.ficha, new.ficha);
    if new.skills is distinct from old.skills then v := v || '[{"k": "skills", "t": "mudou"}]'::jsonb; end if;
    if new.dono_id is distinct from old.dono_id then v := v || '[{"k": "dono", "t": "mudou"}]'::jsonb; end if;
    if new.apagado and not old.apagado then v := v || '[{"k": "apagado", "t": "mudou"}]'::jsonb; end if;
    if jsonb_array_length(v) = 0 then return null; end if;
    select id into v_id from public.ficha_mudancas where dono_id = new.dono_id and mesa_id = new.mesa_id and pc_id = new.id and por = v_uid and ate > now() - interval '10 minutes' and jsonb_array_length(mud) < 80 order by ate desc limit 1;
    if v_id is not null then update public.ficha_mudancas set ate = now(), mud = mud || v where id = v_id;
    else insert into public.ficha_mudancas (mesa_id, pc_id, pc_nome, dono_id, por, por_nome, mud)
      values (new.mesa_id, new.id, new.nome, new.dono_id, v_uid, coalesce((select nome from public.mesa_membros where mesa_id = new.mesa_id and usuario_id = v_uid), ''), v); end if;
  exception when others then null; end;
  return null;
end $$;
revoke all on function privado.anota_mudanca_da_ficha() from public, anon, authenticated;
drop trigger if exists anota_mudanca_da_ficha on public.personagens;
create trigger anota_mudanca_da_ficha after update on public.personagens for each row
  when (new.dono_id is not null and (old.ficha is distinct from new.ficha or old.skills is distinct from new.skills or old.apagado is distinct from new.apagado))
  execute function privado.anota_mudanca_da_ficha();
