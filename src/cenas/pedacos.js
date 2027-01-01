/* Os pedaços da página das Cenas (lote 532; ver src/js/00-pacotes.js).
     node pedacos.js            confere: ninguém de fora do gerador chama o gerador sem passar por Pacotes
     node pedacos.js montar     confere, compacta (esbuild) e escreve ../../cenas/js/*.js e a lista em test/pedacos.json
   A ordem dos arquivos dentro da base é a mesma de sempre (a do nome). O boot vai no fim, sozinho. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const DIR = path.join(__dirname, 'src/js'), SAI = path.join(__dirname, '../../cenas/js');
const TODOS = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
const GER = /^10(c2-|c5-|c9-|d-vila|f\d?|f1b|f2z|f6c|f6d|f7a|fa-|fb-|fc-|g-interior|g-modelos|g-plantas2?|g2-|g2[bc]-|g4-arena|g7-|g9-|gc-|gca-|gcb-|gcc\d?[a-z]?-|gce-|gcf\d?-|gt-|gv-|gw-|h-gerador|h2-|h3-|h5a2-|h5b-|h6)/;
const pedacoDe = f => (GER.test(f) ? 'gerador' : f < '06' ? 'base' : f < '07' ? 'arte' : f < '10' ? 'mapa' : f < '10c' ? 'telas' : f < '10i' ? 'jogo' : f < '10j' ? 'golpes' : 'inicio');
const ORDEM = ['base', 'arte', 'mapa', 'telas', 'jogo', 'golpes', 'inicio'];      // a mesma ordem do nome dos arquivos
const texto = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const semComentario = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n').map(l => l.replace(/(^|\s)\/\/ .*$/, '')).join('\n');
const nomesDe = f => [...semComentario(texto(f)).matchAll(/^(?:const|let|function\*?|async function|class) +([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);

const doGer = new Set(TODOS.filter(f => GER.test(f)).flatMap(nomesDe));
// só rodam depois de RegiaoUI.abrir, que já esperou o gerador; o pincel pede o gerador ao entrar na ferramenta
const DEPOIS = new Set(['10h5-regiao-gerar.js', '10h5a-regiao-obras.js', '10h5a3-regiao-efeitos.js', '10h5c-regiao-ui.js', '10gx-tempo.js', '10gy-trama.js', '10gs-temas.js', '10ga-povoar.js', '10zz-pixel-pincel.js', '10b2-novidades.js', '10h5d-regiao-viva.js', '10h5e-mundo-grande.js', '10h5f-cidade-ui.js', '10h5g-cidade-efeitos.js', '10h7-catacumba-base.js', '10j3-catacumba-ui.js', '10h8-encontro-base.js', '10j4-encontro-jogo.js', '10j3b-encontro-fx.js', '10j7-eventos-lugar.js', '10j8-ruina-plano.js', '10j9-boss-plano.js', '10j9b-guerra-plano.js', '10j5-encontro-ui.js', '10j6-planejar.js']);
function conferir() {
  const re = new RegExp('(?<![\\w$.\'"-])(' + [...doGer].join('|') + ')(?=[.(,;)}\\]])', 'g'), ruins = [];
  for (const f of TODOS) {
    if (GER.test(f) || f === '00-pacotes.js' || DEPOIS.has(f)) continue;
    semComentario(texto(f)).split('\n').forEach((l, i) => {
      if (/Pacotes\./.test(l) || /__tc/.test(l)) return;
      const m = (l.match(re) || []).filter(n => !new RegExp('typeof ' + n + '\\b').test(l) && !new RegExp('(const|let|,|\\(|\\{)\\s*' + n + '\\s*[=,)}]').test(l));
      if (m.length) ruins.push(f + ':' + (i + 1) + ' ' + [...new Set(m)].join(', '));
    });
  }
  return ruins;
}
const ruins = conferir();
if (ruins.length) { console.error('ERRO: fora do gerador, sem passar por Pacotes:\n  ' + ruins.join('\n  ')); process.exit(1); }
if (process.argv[2] === 'montar') {
  fs.mkdirSync(SAI, { recursive: true }); fs.mkdirSync(path.join(__dirname, 'test'), { recursive: true });
  const lista = {}, ESB = process.env.ESBUILD || '';
  for (const p of ORDEM.concat('gerador')) {
    const arqs = TODOS.filter(f => pedacoDe(f) === p), junto = "'use strict';\n" + arqs.map(texto).join('\n');
    const o = { input: junto, maxBuffer: 1 << 28, encoding: 'utf8' }, op = ['--minify-whitespace', '--minify-syntax', '--charset=utf8', '--target=es2021', '--log-level=error'];
    const r = ESB ? cp.spawnSync(ESB, op, o) : cp.spawnSync('npx', ['--yes', 'esbuild@0.25.0'].concat(op), o);
    if (r.status !== 0) { console.error('ERRO ao compactar ' + p + ': ' + (r.stderr || r.error)); process.exit(1); }
    fs.writeFileSync(path.join(SAI, p + '.js'), r.stdout);
    lista[p] = { v: crypto.createHash('sha1').update(r.stdout).digest('hex').slice(0, 10), kb: Math.round(Buffer.byteLength(r.stdout) / 1024), n: arqs.length };
  }
  { // (lote 535) o ajudante que desenha o mapa fora da tela: só os arquivos do desenho, com o mínimo que eles pedem
    const d = "'use strict';\nconst window = self, document = { createElement: () => new OffscreenCanvas(1, 1) }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rad = d => d * Math.PI / 180, TAU = Math.PI * 2;\n" + /^function hashStr[\s\S]*?^}/m.exec(texto('01-base.js'))[0] + '\n' + TODOS.filter(f => /^06z[^z]/.test(f)).map(texto).join('\n') + '\n' + fs.readFileSync(path.join(__dirname, 'src/desenho-fim.js'), 'utf8');
    const o = { input: d, maxBuffer: 1 << 28, encoding: 'utf8' }, op = ['--minify-whitespace', '--minify-syntax', '--charset=utf8', '--target=es2021', '--log-level=error'], r = ESB ? cp.spawnSync(ESB, op, o) : cp.spawnSync('npx', ['--yes', 'esbuild@0.25.0'].concat(op), o); if (r.status !== 0) { console.error('ERRO no desenho: ' + r.stderr); process.exit(1); }
    fs.writeFileSync(path.join(SAI, 'desenho.js'), r.stdout); lista.desenho = { v: crypto.createHash('sha1').update(r.stdout).digest('hex').slice(0, 10), kb: Math.round(Buffer.byteLength(r.stdout) / 1024), n: 1 };
  }
  fs.writeFileSync(path.join(__dirname, 'test/pedacos.json'), JSON.stringify(lista));
  console.log('pedaços: ' + Object.entries(lista).map(([k, x]) => k + ' ' + x.kb + ' KB (' + x.n + ')').join(' · '));
}
