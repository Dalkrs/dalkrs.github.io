-- ============================================================================================
-- Tiny Cats · 0051 · os Veículos (lote 233)
-- Os veículos (naves e carroças) moram em documentos do Mundo (mundo:veic:<id>), que quem mestra o Mundo grava. Quem
-- joga move o próprio boneco na planta: a posição vai num documento dele, mundo:veicpos:<a conta dele>, com ele de dono
-- e vis 'mesa' (toda a mesa vê onde cada um está). O editar já vale para o dono; aqui, o criar.
-- Rodar uma vez no SQL Editor, depois da 0050.
-- ============================================================================================
alter policy documentos_criar on public.documentos
  with check (
    privado.doc_aberto(mesa_id, id) and (
      privado.mestra_doc(mesa_id, id) or (
        privado.e_membro(mesa_id) and dono_id = (select auth.uid()) and not apagado and (
          id = 'cena:pedido:' || (select auth.uid())::text
          or (id = 'jornal:cartas:' || (select auth.uid())::text and vis = 'mestre')
          or (id like 'medit:pratica:%' and vis = 'mestre' and privado.dono_do_personagem(mesa_id, substr(id, 15)) = (select auth.uid()))
          or (id = 'mundo:rabisco:' || (select auth.uid())::text and vis = 'mesa')
          or (id like 'notasj:' || (select auth.uid())::text || ':%' and position('@' in id) = 0 and vis = 'mestre')
          or (id like 'notasg:%' and vis = 'mesa' and (position('@' in id) = 0 or privado.ve_campanha(mesa_id, split_part(id, '@', 2))))
          or (id like 'baralho:pc:%' and vis = 'mestre' and position('@' in id) = 0
              and privado.dono_do_personagem(mesa_id, substr(id, 12)) = (select auth.uid()))
          or (id like 'quadroj:' || (select auth.uid())::text || ':%' and position('@' in id) = 0 and vis = 'mestre')
          -- (lote 167) a parte de cada jogador numa partida dos Jogos de Tabuleiro
          or (id ~ '^jogo:[a-z0-9]{6,16}:' and id = split_part(id, ':', 1) || ':' || split_part(id, ':', 2) || ':' || (select auth.uid())::text and vis = 'mesa')
          -- (lote 233) onde estão os bonecos de quem joga, nas plantas dos veículos
          or (id = 'mundo:veicpos:' || (select auth.uid())::text and vis = 'mesa')
        )
      )
    )
  );
