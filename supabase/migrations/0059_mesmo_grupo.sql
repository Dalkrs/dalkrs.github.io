-- (lote 456) Nova campanha com o mesmo grupo: quem é o mestre das duas mesas leva os participantes de uma para a outra, que
-- acabou de criar. Todos entram como jogadores (o auxiliar é escolhido de novo). Só acrescenta; nada sai da mesa de origem.
create or replace function public.trazer_grupo(p_de uuid, p_para uuid)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_n integer;
begin
  if v_uid is null then raise exception 'Entre na sua conta primeiro.'; end if;
  if p_de is null or p_para is null or p_de = p_para then raise exception 'Escolha outra mesa.'; end if;
  if (select count(*) from public.mesa_membros mm where mm.usuario_id = v_uid and mm.papel = 'mestre' and mm.mesa_id in (p_de, p_para)) <> 2 then
    raise exception 'Só o mestre das duas mesas leva o grupo de uma para a outra.';
  end if;
  if exists (select 1 from public.mesa_membros mm where mm.mesa_id = p_para and mm.usuario_id <> v_uid) then
    raise exception 'A mesa nova já tem gente.';
  end if;
  insert into public.mesa_membros (mesa_id, usuario_id, papel, nome, cor)
  select p_para, mm.usuario_id, 'jogador', mm.nome, mm.cor from public.mesa_membros mm
   where mm.mesa_id = p_de and mm.usuario_id <> v_uid
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $function$;
comment on function public.trazer_grupo(uuid, uuid) is 'Leva os participantes de uma mesa para outra, recém-criada; só quem é mestre das duas.';
revoke all on function public.trazer_grupo(uuid, uuid) from public, anon;
grant execute on function public.trazer_grupo(uuid, uuid) to authenticated;
