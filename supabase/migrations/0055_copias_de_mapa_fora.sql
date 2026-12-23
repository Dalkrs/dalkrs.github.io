-- (lote 425) As cópias de segurança de mapas que continuam vivos saem (confirmado pelo Dalmo em 22/12).
-- Fica: privado.copia_mapas_20261104, a única cópia do mapa do mundo antigo ("Mundo conhecido").
drop table if exists backup.mapa_ilhagrande_hex_20261215;
drop table if exists backup.mapa_ilhagrande_antes_estradas_20261215;
drop table if exists backup.mapa_ilhagrande_regioes_20261214;
drop table if exists backup.mapa_pasto_bonito_20261116;

-- A gaveta das imagens guardadas: privada, sem regra de acesso para ninguém do site (só o painel do Supabase).
insert into storage.buckets (id, name, public) values ('guardados', 'guardados', false) on conflict (id) do nothing;
