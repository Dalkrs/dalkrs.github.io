-- (lote 426) Sobras que nada usa (confirmado pelo Dalmo em 22/12). Sem cascade: se algo dependesse delas, a migração pararia.
drop function if exists public.estado_juntar(uuid, text, jsonb);
do $$ begin if to_regnamespace('backup') is not null then drop function if exists backup.ac_ins(jsonb); end if; end $$;
drop extension if exists http;
