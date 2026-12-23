-- (aplicada no projeto em 29/11 e trazida para cá no lote 424, na conferência do repositório com o banco)
-- Os pontos extraordinários também podem ser dados pelo mestre auxiliar que está mestrando (antes, só pelo mestre).
create or replace function privado.extra_guarda()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  antes jsonb := case when tg_op = 'UPDATE' then old.skills -> 'extra' else null end;
begin
  if (select auth.uid()) is null or privado.mestrando(new.mesa_id) then return new; end if;
  if new.skills is null then return new; end if;
  if (new.skills -> 'extra') is distinct from antes then
    if antes is null then new.skills := new.skills - 'extra';
    else new.skills := jsonb_set(new.skills, '{extra}', antes); end if;
  end if;
  return new;
end;
$function$;
