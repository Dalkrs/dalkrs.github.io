-- (lote 424) O pulso: uma pergunta só, no lugar de muitas.
-- De tempos em tempos (30 s com o tempo real; 3 s sem ele) o site lia as novidades de três tabelas, e a cada 3 min relia
-- os membros, as campanhas, quem participa e o nome da mesa — quase sempre para receber "nada mudou". Agora ele faz uma
-- pergunta só: "até que revisão a mesa vai?". Se for a mesma da última vez, não lê mais nada.
--   d, p : documentos e personagens — a maior revisão e quantas linhas há (uma linha tirada de vez não mexe na revisão)
--   r    : o registro (as rolagens e a conversa) — a maior revisão
--   m    : um resumo (md5) do nome da mesa, dos membros (menos a presença), das campanhas e de quem participa
-- Não devolve nenhum conteúdo: só números e o resumo. Quem não participa da mesa recebe null.
create or replace function public.pulso(p_mesa uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
begin
  if not privado.e_membro(p_mesa) then return null; end if;
  return jsonb_build_object(
    'd', (select coalesce(max(x.rev), 0)::text || '.' || count(*)::text from public.documentos x where x.mesa_id = p_mesa),
    'p', (select coalesce(max(x.rev), 0)::text || '.' || count(*)::text from public.personagens x where x.mesa_id = p_mesa),
    'r', (select coalesce(max(x.rev), 0)::text from public.registro x where x.mesa_id = p_mesa),
    'm', md5(concat_ws('|',
      (select to_jsonb(ms)::text from public.mesas ms where ms.id = p_mesa),
      (select jsonb_agg(to_jsonb(mm) - 'visto_em' order by mm.usuario_id)::text from public.mesa_membros mm where mm.mesa_id = p_mesa),
      (select jsonb_agg(to_jsonb(c) order by c.id)::text from public.campanhas c where c.mesa_id = p_mesa),
      (select jsonb_agg(to_jsonb(cm) order by cm.campanha_id, cm.usuario_id)::text from public.campanha_membros cm where cm.mesa_id = p_mesa))));
end;
$function$;
comment on function public.pulso(uuid) is 'Até onde vai cada parte da mesa (revisões e um resumo dos membros e das campanhas), para o site só ler quando algo mudou.';
revoke all on function public.pulso(uuid) from public, anon;
grant execute on function public.pulso(uuid) to authenticated;
