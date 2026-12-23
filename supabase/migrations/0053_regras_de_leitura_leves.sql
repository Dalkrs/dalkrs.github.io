-- (lote 424) As regras de LEITURA leves.
-- As regras de quem vê cada linha chamavam, em CADA linha lida, várias funções que consultam os membros da mesa (e a
-- auditoria): perto de 0,6 ms por linha. Uma leitura simples dos documentos (cerca de mil) levava 0,5 s no jogador.
-- Agora o que não muda de linha para linha (de que mesas eu participo, quais eu mestro, que abas, que campanhas) é
-- perguntado UMA vez por leitura, e cada linha só é comparada com a resposta. O que cada um vê é exatamente o mesmo.
-- E volta o pedaço da regra do Livro do Clã (migração 0027: quem está nos cargos do clã lê as páginas que o mestre
-- revelou), que tinha se perdido no projeto de verdade: lá, o livro liberado não chegava a ninguém do clã.
-- Só mudam as três regras de SELECT (documentos, personagens e registro); as de gravar continuam como estavam.

-- as mesas de que participo (ou que estou auditando): o mesmo que privado.e_membro
create or replace function privado.ids_membro() returns uuid[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(m), '{}'::uuid[]) from (
    select mm.mesa_id m from public.mesa_membros mm where mm.usuario_id = (select auth.uid())
    union
    select a.mesa_id from public.admin_auditoria a join public.admins x on x.usuario_id = a.admin_id
     where a.admin_id = (select auth.uid()) and a.ate > now()) z;
$$;
-- as mesas em que mestro TODAS as abas (o mestre e quem audita)
create or replace function privado.ids_mestre() returns uuid[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(m), '{}'::uuid[]) from (
    select mm.mesa_id m from public.mesa_membros mm where mm.usuario_id = (select auth.uid()) and mm.papel = 'mestre'
    union
    select a.mesa_id from public.admin_auditoria a join public.admins x on x.usuario_id = a.admin_id
     where a.admin_id = (select auth.uid()) and a.ate > now()) z;
$$;
-- as mesas em que estou mestrando (o mestre, o auxiliar que não está jogando e quem audita): o mesmo que privado.mestrando
create or replace function privado.ids_mestrando() returns uuid[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(m), '{}'::uuid[]) from (
    select mm.mesa_id m from public.mesa_membros mm
     where mm.usuario_id = (select auth.uid()) and (mm.papel = 'mestre' or (mm.papel = 'auxiliar' and not mm.jogando))
    union
    select a.mesa_id from public.admin_auditoria a join public.admins x on x.usuario_id = a.admin_id
     where a.admin_id = (select auth.uid()) and a.ate > now()) z;
$$;
-- as abas que mestro como auxiliar, cada uma como '<mesa>:<aba>'
create or replace function privado.chaves_abas() returns text[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(mm.mesa_id::text || ':' || a.aba), '{}'::text[])
    from public.mesa_membros mm cross join lateral unnest(mm.abas) a(aba)
   where mm.usuario_id = (select auth.uid()) and mm.papel = 'auxiliar' and not mm.jogando;
$$;
-- as campanhas de que participo, cada uma como '<mesa>:<campanha>'
create or replace function privado.chaves_campanhas() returns text[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(cm.mesa_id::text || ':' || cm.campanha_id), '{}'::text[])
    from public.campanha_membros cm where cm.usuario_id = (select auth.uid());
$$;
-- as mesas em que o mestre fechou a mesa ao vivo para mim: o mesmo que privado.vivo_fechado
create or replace function privado.ids_vivo_fechado() returns uuid[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(mm.mesa_id), '{}'::uuid[]) from public.mesa_membros mm
   where mm.usuario_id = (select auth.uid()) and mm.sem_vivo and not privado.mestrando(mm.mesa_id);
$$;
-- as campanhas do documento, com a mesa na frente (para comparar com privado.chaves_campanhas)
create or replace function privado.com_mesa(m uuid, cs text[]) returns text[] language sql immutable set search_path to '' as $$
  select array(select m::text || ':' || c from unnest(cs) c);
$$;

revoke all on function privado.ids_membro(), privado.ids_mestre(), privado.ids_mestrando(), privado.chaves_abas(), privado.chaves_campanhas(), privado.ids_vivo_fechado(), privado.com_mesa(uuid, text[]) from public, anon;
grant execute on function privado.ids_membro(), privado.ids_mestre(), privado.ids_mestrando(), privado.chaves_abas(), privado.chaves_campanhas(), privado.ids_vivo_fechado(), privado.com_mesa(uuid, text[]) to authenticated;

alter policy documentos_ver on public.documentos using (
  mesa_id = any ((select privado.ids_mestre())::uuid[])
  or (mesa_id = any ((select privado.ids_membro())::uuid[]) and (
    dono_id = (select auth.uid())
    or ((vis = 'mesa' or (para is not null and (select auth.uid()) = any (para)))
        and (campanhas is null or campanhas = '{}'::text[]
             or mesa_id = any ((select privado.ids_mestrando())::uuid[])
             or privado.com_mesa(mesa_id, campanhas) && (select privado.chaves_campanhas())::text[]))
    or (mesa_id::text || ':' || privado.aba_do_doc(id)) = any ((select privado.chaves_abas())::text[])
    or (id like 'cla:lpub:%' and privado.ve_livro(mesa_id, id))))
);

alter policy personagens_ver on public.personagens using (
  mesa_id = any ((select privado.ids_mestre())::uuid[])
  or (mesa_id = any ((select privado.ids_membro())::uuid[]) and (
    dono_id = (select auth.uid())
    or (vis = 'mesa' and (campanha is null
        or mesa_id = any ((select privado.ids_mestrando())::uuid[])
        or (mesa_id::text || ':' || campanha) = any ((select privado.chaves_campanhas())::text[])))
    or (mesa_id::text || ':fichas') = any ((select privado.chaves_abas())::text[])))
);

alter policy registro_ver on public.registro using (
  mesa_id = any ((select privado.ids_membro())::uuid[])
  and (not secreta or autor_id = (select auth.uid()) or para = (select auth.uid()))
  and (campanha is null
       or mesa_id = any ((select privado.ids_mestrando())::uuid[])
       or (mesa_id::text || ':' || campanha) = any ((select privado.chaves_campanhas())::text[]))
  and (autor_id = (select auth.uid()) or para = (select auth.uid())
       or mesa_id <> all ((select privado.ids_vivo_fechado())::uuid[]))
);
