-- (lote 451) O lobby: quem está agora em cada mesa de que participo. Só lê, e só das minhas mesas. As presenças de verdade ficam
-- em public.presencas, que ninguém lê direto; mesa_membros.visto_em anda até 10 minutos atrasado. Pode rodar de novo.
create or replace function public.presenca_das_mesas()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  select coalesce(jsonb_object_agg(z.mesa_id::text, z.gente), '{}'::jsonb) from (
    select mm.mesa_id, jsonb_agg(jsonb_build_object('id', mm.usuario_id, 'nome', mm.nome, 'papel', mm.papel,
             'agora', coalesce(greatest(mm.visto_em, p.visto_em) > now() - interval '130 seconds', false)) order by (mm.papel = 'mestre') desc, mm.nome) gente
      from public.mesa_membros mm
      left join public.presencas p on p.mesa_id = mm.mesa_id and p.usuario_id = mm.usuario_id
     where mm.mesa_id in (select eu.mesa_id from public.mesa_membros eu where eu.usuario_id = (select auth.uid()))
     group by mm.mesa_id) z;
$function$;
revoke all on function public.presenca_das_mesas() from public, anon;
grant execute on function public.presenca_das_mesas() to authenticated;
