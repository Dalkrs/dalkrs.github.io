#!/usr/bin/env bash
# Junta os fontes em três saídas:
#   cenas-de-urgm.html        o fragmento (para o publicador de artefatos, que aplica o próprio esqueleto)
#   test/page.html            o fragmento embrulhado nesse mesmo esqueleto: é a página que os testes abrem
#   ../../cenas/index.html    a página do site: documento HTML completo, que não depende de visualizador nenhum
set -euo pipefail
export LC_ALL=C   # ordem dos arquivos sempre a mesma (10-ui antes de 10b-tour)
cd "$(dirname "$0")"
OUT=cenas-de-urgm.html
SITE=../../cenas/index.html

# O que vai no <head>: título, fontes e o CSS.
head_parts() {
  echo '<title>Cenas · Tiny Cats</title>'
  echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;500;600;700&display=swap">'
  echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap">'
  echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;600;700&family=Grenze:wght@500;600;700&display=swap">'
  # o tema do site (escuro, claro ou o do aparelho): a mesma escolha da casca e dos outros sistemas
  echo '<script>'
  cat ../../tc/tema.js
  echo '</script>'
  echo '<style>'
  cat src/style.css
  echo '</style>'
}
# O que vai no <body>: a marcação e o programa (todos os módulos numa função só).
body_parts() {
  cat src/body.html
  echo '<script>'
  echo '(() => {'
  echo "'use strict';"
  cat src/js/*.js
  echo '})();'
  echo '</script>'
}

{ head_parts; body_parts; } > "$OUT"

{
  printf '%s' '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif;background:#faf9f5}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
  # (lote 44) o painel de barras, dentro da página de teste (no site ele vem por <script src>)
  echo '<script>'
  cat ../../tc/px-icones.js      # (lote 486) os ícones em pixel
  cat ../../tc/simbolos.js
  cat ../../tc/caudas.js
  cat ../../tc/ferimentos.js     # (lote 491)
  cat ../../tc/barras-painel.js
  cat ../../tc/habs-acoes.js
  cat ../../tc/habs-ler.js
  cat ../../tc/condicoes.js      # (lote 550)
  cat ../../tc/habilidades.js
  cat ../../tc/balanca.js        # (lote 507)
  cat ../../tc/musica.js         # (lote 505)
  cat ../../tc/vento.js          # (lote 542)
  cat ../../tc/retratos.js ../../tc/cartas.js         # (lote 526)
  cat ../../tc/rules.js ../../tc/arsenal.js      # (lote 532)
  cat ../../tc/formas.js
  cat ../../tc/npc.js
  cat ../../tc/misterio.js
  cat ../../tc/missoes.js
  echo '</script>'
  cat "$OUT"
  printf '%s' '</body></html>'
} > test/page.html

mkdir -p "$(dirname "$SITE")"
# (lote 532) no site, o programa vem em pedaços compactados (cenas/js/*.js), cada um com a versão dele: numa atualização
# só desce de novo o que mudou, e o gerador só desce quando alguém vai gerar um lugar (ver src/js/00-pacotes.js)
for f in src/js/*.js; do node --check "$f" || { echo "ERRO de sintaxe em $f"; exit 1; }; done
node pedacos.js montar
v() { node -p "require('./test/pedacos.json')['$1'].v"; }
{
  echo '<!doctype html>'
  echo "<html lang=\"pt-BR\" data-gerador=\"js/gerador.js?v=$(v gerador)\" data-desenho=\"js/desenho.js?v=$(v desenho)\">"
  echo '<head>'
  echo '<meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
  head_parts
  echo '</head>'
  echo '<body>'
  # só a página do site fala com a casca: mesa ao vivo, fichas da mesa, regras da ficha e dados
  echo '<script src="../tc/ponte.js?v=30"></script>'
  echo '<script src="../tc/dice.js?v=7"></script>'
  echo '<script src="../tc/rules.js?v=50"></script>'
  echo '<script src="../tc/tags.js?v=4"></script>'
  echo '<script src="../tc/bestiario.js?v=7"></script>'
  echo '<script src="../tc/sede.js?v=3"></script>'
  echo '<script src="../tc/corrupcao.js?v=1"></script>'
  echo '<script src="../cla/nucleo.js?v=11"></script>'            # (lote 59) os membros do clã, para "Puxar os membros do clã"
  echo '<script src="../tc/px-icones.js?v=4"></script>'          # (lote 486) os ícones em pixel no lugar dos emojis
  echo '<script src="../tc/simbolos.js?v=2"></script>'           # (lote 172) os desenhos no lugar dos kanjis
  echo '<script src="../tc/caudas.js?v=5"></script>'             # (lote 173) as caudas da Kitsune
  echo '<script src="../tc/ferimentos.js?v=2"></script>'         # (lote 491) o tipo de sangue ou ferimento
  echo '<script src="../tc/barras-painel.js?v=38"></script>'      # (lote 44) o painel de barras
  echo '<script src="../tc/habs-acoes.js?v=7"></script>'         # (lote 185) o que cada habilidade faz no mapa
  echo '<script src="../tc/calendario.js?v=2"></script>'         # (lote 243) o dia do mundo, para a recarga por dia
  echo '<script src="../tc/condicoes.js?v=3"></script>'          # (lote 550) "Fica melhor se…", para cartas, habilidades e itens
  echo '<script src="../tc/habilidades.js?v=62"></script>'        # (lote 225) as habilidades do editor (o grau, o Overdrive)
  echo '<script src="../tc/arsenal.js?v=5"></script>'            # (lote 532) o que os itens fazem
  echo '<script src="../tc/balanca.js?v=2"></script>'           # (lote 507) o que cada habilidade rende
  echo '<script src="../tc/musica.js?v=6"></script>'            # (lote 505) as notas do bardo
  echo '<script src="../tc/vento.js?v=1"></script>'             # (lote 542) a dança da Karê'mã
  echo '<script src="../tc/retratos.js?v=2"></script>'           # (lote 567) os retratos das cartas (antes de cartas.js)
  echo '<script src="../tc/cartas.js?v=12"></script>'            # (lote 526) as cartas da Cartomante
  echo '<script src="../tc/habs-ler.js?v=5"></script>'           # (lote 205) e o que não está lá, lido do texto da árvore na hora
  echo '<script src="../tc/formas.js?v=2"></script>'             # (lote 188) as formas (a imagem da transformação)
  echo '<script src="../tc/npc.js?v=1"></script>'                # (lote 49) o gerador de NPC, para os moradores do lugar povoado
  echo '<script src="../tc/misterio.js?v=1"></script>'           # (lote 53) os mistérios: a cena do crime e as marcas de pista
  echo '<script src="../tc/missoes.js?v=3"></script>'            # (lote 129) as missões, para os marcadores de missão
  cat src/body.html
  for p in base arte mapa telas jogo golpes inicio; do echo "<script src=\"js/$p.js?v=$(v $p)\"></script>"; done
  echo '</body>'
  echo '</html>'
} > "$SITE"

for f in src/js/*.js; do node --check "$f" || { echo "ERRO de sintaxe em $f"; exit 1; }; done
if grep -n '</script' src/js/*.js; then echo 'ERRO: </script dentro do JS'; exit 1; fi
wc -c "$OUT" | awk '{printf "ok: %s (%.0f KB)\n", $2, $1/1024}'
wc -c "$SITE" | awk '{printf "ok: %s (%.0f KB)\n", $2, $1/1024}'
