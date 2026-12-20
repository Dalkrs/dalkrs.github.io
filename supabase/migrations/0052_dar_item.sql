-- (lote 378) Dar um equipamento para outra ficha da mesma campanha.
-- Quem dá: o dono da ficha de onde o item sai, ou quem mestra as fichas. A ficha que recebe pode ser de outra pessoa
-- (ou um NPC): por isso as duas pontas mudam aqui, juntas, no banco. O item chega guardado (não equipado) e leva a
-- marca "dado" ({ por, de, em }), que deixa quem deu desfazer por 10 minutos.

create or replace function public.ficha_dar_item(p_mesa uuid, p_de text, p_para text, p_item text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_de public.personagens; v_para public.personagens;
  v_itens jsonb; v_it jsonb; v_novo jsonb; v_id text; i int;
begin
  if v_uid is null then raise exception 'Entre na sua conta primeiro.'; end if;
  if p_de = p_para then raise exception 'Escolha outra ficha para receber.'; end if;
  select * into v_de from public.personagens p where p.mesa_id = p_mesa and p.id = p_de and not p.apagado for update;
  if not found then raise exception 'A ficha de onde o item sai não existe mais.'; end if;
  select * into v_para from public.personagens p where p.mesa_id = p_mesa and p.id = p_para and not p.apagado for update;
  if not found then raise exception 'A ficha que vai receber não existe mais.'; end if;
  if not (privado.mestra(p_mesa, 'fichas') or (privado.e_membro(p_mesa) and v_de.dono_id = v_uid)) then
    raise exception 'Só o dono da ficha (ou o mestre) dá os equipamentos dela.';
  end if;
  if v_de.campanha is distinct from v_para.campanha then raise exception 'As duas fichas precisam ser da mesma campanha.'; end if;
  if not privado.campanha_aberta(p_mesa, v_de.campanha) then raise exception 'Esta campanha está encerrada: só consulta.'; end if;
  if (v_de.ficha ? 'arquivo') or (v_para.ficha ? 'arquivo') then raise exception 'Ficha arquivada: só consulta.'; end if;

  v_itens := coalesce(v_de.ficha -> 'itens', '[]'::jsonb);
  if jsonb_typeof(v_itens) <> 'array' then raise exception 'Este item não está mais na ficha.'; end if;
  i := null;
  for k in 0 .. jsonb_array_length(v_itens) - 1 loop
    if v_itens -> k ->> 'id' = p_item then i := k; exit; end if;
  end loop;
  if i is null then raise exception 'Este item não está mais na ficha.'; end if;
  v_it := v_itens -> i;

  -- o id fica o mesmo, a não ser que a outra ficha já tenha um item com ele
  v_id := p_item;
  while exists (select 1 from jsonb_array_elements(coalesce(v_para.ficha -> 'itens', '[]'::jsonb)) x where x ->> 'id' = v_id) loop
    v_id := substr(md5(gen_random_uuid()::text), 1, 8);
  end loop;
  v_novo := (v_it - 'dado') || jsonb_build_object('id', v_id, 'equipado', false,
              'dado', jsonb_build_object('por', v_uid, 'de', p_de, 'em', floor(extract(epoch from now()))::bigint, 'idAnt', p_item));

  update public.personagens set ficha = jsonb_set(ficha, '{itens}', v_itens - i, true)
   where mesa_id = p_mesa and id = p_de;
  update public.personagens
     set ficha = jsonb_set(coalesce(ficha, '{}'::jsonb), '{itens}',
                           (case when jsonb_typeof(ficha -> 'itens') = 'array' then ficha -> 'itens' else '[]'::jsonb end) || jsonb_build_array(v_novo), true)
   where mesa_id = p_mesa and id = p_para;
  return jsonb_build_object('item', v_id, 'nome', coalesce(v_it ->> 'nome', ''), 'de', v_de.nome, 'para', v_para.nome);
end $$;

-- Desfazer: só quem deu, em até 10 minutos, e se o item ainda está na outra ficha. Volta guardado na ficha de antes.
create or replace function public.ficha_desfazer_dar(p_mesa uuid, p_para text, p_item text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_para public.personagens; v_de public.personagens;
  v_itens jsonb; v_it jsonb; v_id text; i int;
begin
  if v_uid is null then raise exception 'Entre na sua conta primeiro.'; end if;
  select * into v_para from public.personagens p where p.mesa_id = p_mesa and p.id = p_para and not p.apagado for update;
  if not found then raise exception 'A ficha que recebeu não existe mais.'; end if;
  v_itens := coalesce(v_para.ficha -> 'itens', '[]'::jsonb);
  i := null;
  if jsonb_typeof(v_itens) = 'array' then
    for k in 0 .. jsonb_array_length(v_itens) - 1 loop
      if v_itens -> k ->> 'id' = p_item then i := k; exit; end if;
    end loop;
  end if;
  if i is null then raise exception 'O item não está mais na outra ficha.'; end if;
  v_it := v_itens -> i;
  if (v_it -> 'dado' ->> 'por') is distinct from v_uid::text then raise exception 'Só quem deu o item desfaz.'; end if;
  if coalesce((v_it -> 'dado' ->> 'em')::bigint, 0) < floor(extract(epoch from now()))::bigint - 600 then
    raise exception 'Já passaram 10 minutos: peça para devolverem o item.';
  end if;
  select * into v_de from public.personagens p where p.mesa_id = p_mesa and p.id = (v_it -> 'dado' ->> 'de') and not p.apagado for update;
  if not found then raise exception 'A ficha de antes não existe mais.'; end if;
  if not privado.campanha_aberta(p_mesa, v_de.campanha) then raise exception 'Esta campanha está encerrada: só consulta.'; end if;
  v_id := coalesce(v_it -> 'dado' ->> 'idAnt', p_item);
  while exists (select 1 from jsonb_array_elements(coalesce(v_de.ficha -> 'itens', '[]'::jsonb)) x where x ->> 'id' = v_id) loop
    v_id := substr(md5(gen_random_uuid()::text), 1, 8);
  end loop;
  update public.personagens set ficha = jsonb_set(ficha, '{itens}', v_itens - i, true) where mesa_id = p_mesa and id = p_para;
  update public.personagens
     set ficha = jsonb_set(coalesce(ficha, '{}'::jsonb), '{itens}',
                           (case when jsonb_typeof(ficha -> 'itens') = 'array' then ficha -> 'itens' else '[]'::jsonb end) || jsonb_build_array((v_it - 'dado') || jsonb_build_object('id', v_id, 'equipado', false)), true)
   where mesa_id = p_mesa and id = v_de.id;
  return jsonb_build_object('item', v_id, 'de', v_de.id);
end $$;

revoke all on function public.ficha_dar_item(uuid, text, text, text) from public, anon;
revoke all on function public.ficha_desfazer_dar(uuid, text, text) from public, anon;
grant execute on function public.ficha_dar_item(uuid, text, text, text) to authenticated;
grant execute on function public.ficha_desfazer_dar(uuid, text, text) to authenticated;
