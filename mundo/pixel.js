/* Tiny Cats · Mapa-múndi: os desenhos em pixel (lote 237). Sem página: os desenhos (linhas de letras, uma letra por
   pixel) e a conta que vira um <path> por cor — leve, mesmo com muitos lugares no mapa.
   Cores: a = a cor do lugar ou do grupo, b = ela mais escura, l = ela mais clara; as outras letras são fixas (PAL).
   "." é vazio. Os grupos ganham o contorno escuro sozinhos (contorno: true). */
(function (raiz) {
  'use strict';
  const PAL = {
    k: '#14171f', w: '#f3ead2', d: '#2a2230', n: '#7a5a3a', g: '#4f9a4f', u: '#4f86c0', r: '#c0503a', y: '#f0c24f',
    s: '#a9a69e', f: '#ff9b3d', p: '#b48cf0', m: '#c9ced8', h: '#5a3a24', e: '#f2c9a0', o: '#e8d27a', c: '#efe3c4', x: '#3a2f26',
  };
  const ICONES = {
    cidade: ['..k.....k...', '.kak...kak..', '.kak...kak..', 'kaaak.kaaak.', 'kawak.kawak.', 'kaaakkkaaak.', 'kaaaaaaaaaak', 'kawaaawaaawk', 'kaaaaaaaaaak', 'kaaaakdkaaak', 'kaaaakdkaaak', 'kkkkkkkkkkkk'],
    vila: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kaaaaaaaak.', '.kawwaaawwk.', '.kawwaaawwk.', '.kaaakdkaak.', '.kaaakdkaak.', '.kkkkkkkkkk.'],
    castelo: ['k.k.k..k.k.k', 'kkkkk..kkkkk', 'kaaak..kaaak', 'kaaakkkkaaak', 'kaaaaaaaaaak', 'kawaaaaaawak', 'kaaaaaaaaaak', 'kaaaakkaaaak', 'kaaakddkaaak', 'kaaakddkaaak', 'kaaakddkaaak', 'kkkkkkkkkkkk'],
    ruina: ['............', '.kk.........', '.kak....kk..', '.kak....kak.', '.kak....kak.', '.kak.kk.kak.', '.kak.kak....', '.kak.kak....', '.kak.kak.kk.', '.kak.kak.kak', 'kkkkkkkkkkkk', 'ksskssksskks'],
    masmorra: ['...kkkkkk...', '..kaaaaaak..', '.kaaaaaaaak.', 'kaaakkkkaaak', 'kaakddddkaak', 'kakddddddkak', 'kakddddddkak', 'kakdkddkdkak', 'kakdkddkdkak', 'kakdkddkdkak', 'kakddddddkak', 'kkkkkkkkkkkk'],
    templo: ['.....kk.....', '...kkaakk...', '.kkaaaaaakk.', 'kaaaaaaaaaak', 'kkkkkkkkkkkk', '.kwk.kk.kwk.', '.kwk.kk.kwk.', '.kwk.kk.kwk.', '.kwk.kk.kwk.', '.kwk.kk.kwk.', 'kkkkkkkkkkkk', 'kaaaaaaaaaak'],
    porto: ['.....kk.....', '....kaak....', '....kaak....', '..kkkaakkk..', '..kaaaaaak..', '..kkkaakkk..', '.k..kaak..k.', 'kak.kaak.kak', 'kaakkaakkaak', '.kaaaaaaaak.', 'uukkkaakkkuu', 'uuuuukkuuuuu'],
    torre: ['..kk.kk.kk..', '..kkkkkkkk..', '..kaaaaaak..', '...kaaaak...', '...kawwak...', '...kawwak...', '...kaaaak...', '...kaaaak...', '..kaaaaaak..', '..kaakkaak..', '..kaaddaak..', '..kkkkkkkk..'],
    acampamento: ['............', '.....krr....', '.....kr.....', '.....k......', '....kak.....', '...kaaak....', '..kaaaaak...', '.kaaakaaak..', 'kaaakdkaaak.', 'kaakdddkaak.', 'kkkkkkkkkkk.', '............'],
    caverna: ['....kkkk....', '..kkaaaakk..', '.kaaaaaaaak.', '.kaaakkaaak.', 'kaaakddkaaak', 'kaakddddkaak', 'kaakddddkaak', 'kakddddddkak', 'kakddddddkak', 'kkddddddddkk', 'kaddddddddak', 'kkkkkkkkkkkk'],
    floresta: ['............', '..kk....kk..', '.kggk..kggk.', 'kggggkkggggk', 'kggggkkggggk', '.kggk..kggk.', 'kggggkkggggk', 'kggggkkggggk', '.kkkk..kkkk.', '.knk....knk.', '.knk....knk.', '............'],
    montanha: ['............', '.....kk.....', '....kwwk....', '...kwwaak...', '...kaaaak...', '..kaaaaaak..', '..kaaaaaakk.', '.kaaaaaaaaak', '.kaaaaaaaaak', 'kaaaaaaaaaak', 'kaaaaaaaaaak', 'kkkkkkkkkkkk'],
    ponte: ['............', '............', 'k..........k', 'kkkkkkkkkkkk', 'kaaaaaaaaaak', 'kaakkkkkkaak', 'kak......kak', 'kak......kak', 'kauuuuuuuuak', 'kauuuuuuuuak', 'uuuuuuuuuuuu', '............'],
    mina: ['kkkkkkkkkkkk', 'knnnnnnnnnnk', 'kkkkkkkkkkkk', '.knkddddknk.', '.knkddddknk.', '.knkdyddknk.', '.knkddddknk.', '.knkddddknk.', '.knkddddknk.', '.knkddddknk.', 'ssssssssssss', 'kkkkkkkkkkkk'],
    tesouro: ['............', '............', '..kkkkkkkk..', '.kyyyyyyyyk.', '.kaaaaaaaak.', 'kkkkkkkkkkkk', 'kaaaakykaaak', 'kaaaakkkaaak', 'kaaaaaaaaaak', 'kaaaaaaaaaak', 'kkkkkkkkkkkk', '............'],
    perigo: ['............', '...kkkkkk...', '..kwwwwwwk..', '.kwwwwwwwwk.', '.kwkkwwkkwk.', '.kwkkwwkkwk.', '.kwwwwwwwwk.', '..kwwkkwwk..', '..kwwwwwwk..', '...kwkwkwk..', '....kkkkk...', '............'],
    misterio: ['...kkkkk....', '..kaaaaak...', '.kaakkkaak..', '.kkk..kaak..', '.....kaak...', '....kaak....', '....kaak....', '....kkkk....', '............', '....kkkk....', '....kaak....', '....kkkk....'],
    bandeira: ['kkk.........', 'knkkkkkkkk..', 'knkaaaaaaak.', 'knkaaaaaaaak', 'knkaaaaaaak.', 'knkkkkkkkk..', 'knk.........', 'knk.........', 'knk.........', 'knk.........', 'knk.........', 'kkk.........'],
    fazenda: ['....kkkk....', '...kaaaak...', '..kaaaaaak..', '.kaaaaaaaak.', 'kkkkkkkkkkkk', 'kaaaawwaaaak', 'kaaakwwkaaak', 'kaaakddkaaak', 'kaakdkkdkaak', 'kaakdkkdkaak', 'kaakddddkaak', 'kkkkkkkkkkkk'],
    pedreira: ['............', '............', '....kkkk....', '....kaak....', '..kkkkkkkk..', '..kaakkaak..', '..kaakkaak..', 'kkkkkkkkkkkk', 'kaakkaakkaak', 'kaakkaakkaak', 'kkkkkkkkkkkk', '............'],
    serraria: ['............', '............', '....kkkk....', '...kcccck...', '...kcnnck...', '...kcccck...', '.kkkkkkkkkk.', 'kcccckcccck.', 'kcnnckcnnck.', 'kcccckcccck.', '.kkkk.kkkk..', '............'],
    forte: ['.....kaa....', '.....kaaa...', '.....k......', 'kkk.kkkk.kkk', 'knk.knnk.knk', 'knkkknnkkknk', 'knnnnnnnnnnk', 'knnnnnnnnnnk', 'knnnnkknnnnk', 'knnnkddknnnk', 'knnnkddknnnk', 'kkkkkkkkkkkk'],
    farol: ['..y......y..', '...y.kk.y...', '....kyyk....', '...kkkkkk...', '....kwwk....', '....krrk....', '...kwwwwk...', '...krrrrk...', '...kwwwwk...', '..krrrrrrk..', '..kwwddwwk..', 'kkkkkkkkkkkk'],
    estalagem: ['.....kk.....', '...kkaakk...', '.kkaaaaaakk.', 'kaaaaaaaaaak', 'kkkkkkkkkkkk', '.kwwnnnnwwk.', '.kwwnnnnwwk.', '.knnnnnnnnk.', '.knnnkknnnk.', '.knnkddknnk.', '.knnkddknnk.', '.kkkkkkkkkk.'],
    mercado: ['............', 'kkkkkkkkkkkk', 'kawawawawawk', 'kawawawawawk', 'kkkkkkkkkkkk', '.kk..kk..kk.', '.kn......nk.', '.kn......nk.', 'kkkkkkkkkkkk', 'kyykggkrrkyk', 'knnnnnnnnnnk', 'kkkkkkkkkkkk'],
    cemiterio: ['............', '............', '..kkk...kkk.', '.kssk..kssk.', '.ksssk.ksssk', '.kskkk.kskkk', '.ksssk.ksssk', '.ksssk.ksssk', '.ksssk.ksssk', 'gkkkkkgkkkkk', 'gggggggggggg', '............'],
    portal: ['...kkkkkk...', '..kaaaaaak..', '.kaakkkkaak.', 'kaakppppkaak', 'kakppwwppkak', 'kakpwppwpkak', 'kakpwppwpkak', 'kakppwwppkak', 'kaakppppkaak', '.kaakkkkaak.', '..kaaaaaak..', '...kkkkkk...'],
    ninho: ['............', '............', '............', '...kkk.kkk..', '..kwwwkwwwk.', '..kwwwkwwwk.', 'kknnnnnnnnkk', 'knnnnnnnnnnk', '.knnnnnnnnk.', '..kkkkkkkk..', '............', '............'],
  };
  /* Os grupos: o bando de aventureiros (três pessoas), a patrulha (dois guardas de lança) e a caravana (a carroça com
     quem a guia). Dois quadros (A e B): as pernas trocam enquanto o grupo anda. */
  const PESSOA = { A: ['.hhh.', '.eee.', 'aaaaa', 'eaaae', '.aaa.', '.b.b.', '.x.x.'], B: ['.hhh.', '.eee.', 'aaaaa', 'eaaae', '.aaa.', 'b...b', 'x...x'] };
  function compor(larg, alt, pecas) {
    const g = Array.from({ length: alt }, () => Array(larg).fill('.'));
    for (const [rows, x0, y0, troca] of pecas) rows.forEach((ln, y) => [...ln].forEach((c, x) => { if (c !== '.' && g[y0 + y] && x0 + x < larg) g[y0 + y][x0 + x] = (troca && troca[c]) || c; }));
    return g.map(l => l.join(''));
  }
  function bando(q) {
    const p = PESSOA[q];
    return compor(17, 9, [[p, 1, 1, { h: 'h' }], [PESSOA[q === 'A' ? 'B' : 'A'], 6, 0, { h: 'y' }], [p, 11, 1, { h: 'd' }], [['m', 'n', 'n', 'n', 'n', 'n'], 0, 2]]);
  }
  const GUARDA = { A: ['.mmm.', '.eee.', 'aaaaa', 'eaaae', '.aaa.', '.b.b.', '.x.x.'], B: ['.mmm.', '.eee.', 'aaaaa', 'eaaae', '.aaa.', 'b...b', 'x...x'] };
  function patrulha(q) {
    const lanca = ['m', 'n', 'n', 'n', 'n', 'n', 'n', 'n'];
    return compor(14, 9, [[lanca, 0, 0], [GUARDA[q], 1, 1], [lanca, 7, 0], [GUARDA[q === 'A' ? 'B' : 'A'], 8, 1]]);
  }
  const CARROCA = ['....kkkkkkkkkk....', '...kccccccccccck..', '..kcccdcccdcccck..', '..kccccccccccccck.', '.kbbbbbbbbbbbbbbk.', '.kaaaaaaaaaaaaaak.', '.kkkkkkkkkkkkkkkk.', '..krrrk....krrrk..', '..krkrk....krkrk..', '...kkk......kkk...'];
  function caravana(q) { return compor(24, 10, [[CARROCA, 0, 0, { c: 'o', r: 'n' }], [PESSOA[q], 18, 2, { a: 'n', h: 'h' }]]); }
  const GRUPOS = { '': { A: bando('A'), B: bando('B'), contorno: true }, patrulha: { A: patrulha('A'), B: patrulha('B'), contorno: true }, caravana: { A: caravana('A'), B: caravana('B'), contorno: true } };
  // o contorno: o vazio ao lado de um pixel cheio vira escuro (k)
  function contornar(rows) {
    const H = rows.length + 2, W = Math.max(...rows.map(r => r.length)) + 2;
    const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (rows[y - 1] && rows[y - 1][x - 1]) || '.'));
    const out = g.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (g[y][x] !== '.') continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== '.' && g[y + dy][x + dx] !== 'k')) out[y][x] = 'k';
    }
    return out.map(r => r.join(''));
  }
  function escurecer(hex, f) { const n = parseInt(String(hex).slice(1), 16); if (!Number.isFinite(n)) return '#555555'; return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(x => Math.max(0, Math.min(255, Math.round(f < 1 ? x * f : x + (255 - x) * (f - 1)))).toString(16).padStart(2, '0')).join(''); }
  /* rows (linhas de letras) e a cor do lugar → [{ cor, d }]: um caminho por cor, com os pixels em (0,0)–(larg,alt) */
  const cache = new Map();
  function caminhos(rows, cor) {
    const ch = rows.join('|') + cor;
    if (cache.has(ch)) return cache.get(ch);
    const pal = Object.assign({}, PAL, { a: cor, b: escurecer(cor, 0.62), l: escurecer(cor, 1.45) }), por = new Map();
    rows.forEach((ln, y) => {
      let x = 0;
      while (x < ln.length) {
        const c = ln[x];
        if (c === '.' || !pal[c]) { x++; continue; }
        let x2 = x + 1; while (x2 < ln.length && ln[x2] === c) x2++;
        por.set(c, (por.get(c) || '') + 'M' + x + ' ' + y + 'h' + (x2 - x) + 'v1h' + (x - x2) + 'z');
        x = x2;
      }
    });
    const out = [...por].map(([c, d]) => ({ cor: pal[c], d }));
    cache.set(ch, out);
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    return out;
  }
  function grupo(tipo) {
    const G = GRUPOS[tipo || ''];
    if (!G) return null;
    if (!G.prontos) { G.prontos = true; if (G.contorno) { G.A = contornar(G.A); G.B = contornar(G.B); } }
    return { A: G.A, B: G.B };
  }
  const api = { PAL, ICONES, GRUPOS, caminhos, grupo, contornar, escurecer, icone: k => ICONES[k] || null };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.MundoPixel = api;
})(typeof window !== 'undefined' ? window : globalThis);
