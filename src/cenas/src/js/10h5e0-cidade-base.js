/* ---------------------------------------------------------------
   10h5e0. A CIDADE PLANEJADA (lote 535) — as contas que todo mundo usa: o mestre, o gerador e o mapa do jogador.
   A cidade é um mundo grande (MundoGrande): uma grade de partes de 78 × 64 quadrados, num mapa contínuo. Cada parte tem um tipo de
   bairro e só nasce quando o grupo chega perto. As ruas, o rio e as separações saem de contas na posição ABSOLUTA (a semente e o
   lugar), então a rua que sai de uma parte entra na outra no mesmo ponto, com a mesma curva.
   O plano (sc.gm.f.p; só do mestre):
     { v, n: nome, seed, W, H (em partes), te: terreno, es: estilo, b: [tipo de cada parte], mu: muralha, po: ['parte+lado'] os
       portões, rio: '' | 'lo' | 'ns', rl: a linha ou coluna dele, mar: '' | n | s | l | o, se: { 'a-b': separação }, lu: [{ id, c, k,
       no, se }], no: { parte: nome }, sd: { parte: quantas vezes refez }, vi: movimento, tam: 1 se o jogador sabe o tamanho, ini: onde
       o grupo começa, vs: [partes por onde o grupo passou] }
   --------------------------------------------------------------- */
const CidadeBase = (() => {
  const W = 78, H = 64, LADOS = ['n', 's', 'l', 'o'], OPOSTO = { n: 's', s: 'n', l: 'o', o: 'l' }, PASSO = { n: [0, -1], s: [0, 1], l: [1, 0], o: [-1, 0] };
  const TAM = { vila: ['Vila', 3, 3], pequena: ['Pequena', 4, 4], media: ['Média', 8, 6], grande: ['Grande', 12, 9], gigante: ['Gigante', 16, 13] };
  // [nome, o chão no mapa, os telhados no mapa, o que é]
  const BAI = {
    residencial: ['Residencial', '#6a7a4e', ['#ad573d', '#80593e', '#b9683f'], 'casas comuns, uma praça'], centro: ['Centro', '#8d8a86', ['#5b667d', '#ad573d', '#4f8f87'], 'o palácio, a guilda, a praça grande'],
    nobre: ['Nobre', '#5d8a4c', ['#5b667d', '#4f8f87', '#525869'], 'casarões com jardim'], pobre: ['Pobre', '#6b5a40', ['#80593e', '#9f894c', '#684732'], 'barracos apertados e becos'],
    comercial: ['Comercial', '#94877a', ['#c9775a', '#467a4a', '#a3342a'], 'lojas, tavernas, a feira'], predios: ['Prédios', '#7b7a80', ['#7b7a86', '#8f4130', '#646b7b'], 'prédios de quartos e de apartamentos'],
    artesaos: ['Dos artesãos', '#7a6a4c', ['#684732', '#646b7b', '#9c4f33'], 'forjas, oficinas, depósitos'], militar: ['Militar', '#8a7a5a', ['#4e5462', '#62616d', '#3e4353'], 'quartéis e pátios de treino'],
    templo: ['Do templo', '#a19fa6', ['#76829a', '#525869', '#b39c68'], 'o templo grande e as casas dos fiéis'], porto: ['Do porto', '#7d7268', ['#646b7b', '#80593e', '#5b667d'], 'armazéns, cais e barcos'],
    prisao: ['Da prisão', '#5b5a64', ['#3e4353', '#4a4954', '#62616d'], 'a cadeia murada e os guardas'], luz: ['Da luz vermelha', '#5c3a44', ['#a3342a', '#7d2420', '#6d2f4a'], 'casas noturnas e tavernas'],
    magitec: ['Magitec', '#4a5a66', ['#3d7470', '#4f8f87', '#5fd4e6'], 'oficinas de cristal e energia'], academico: ['Acadêmico', '#6f8a5a', ['#475064', '#4f8f87', '#8f4130'], 'bibliotecas, torres de mago, escolas'],
    jardins: ['Jardins', '#4c7a44', ['#36613a', '#4c7f47', '#6fa35c'], 'árvores, lago, fontes, quase sem casas'], cemiterio: ['Cemitério', '#56604e', ['#7b7a86', '#4a4954', '#3e4353'], 'túmulos, mausoléus, a capela'],
    rural: ['Rural', '#76884c', ['#9f894c', '#80593e', '#b39c58'], 'casas afastadas, cada uma com a horta comprida'],
    ruinas: ['Em ruínas', '#6a6456', ['#7a4a38', '#64392c', '#8e5c48'], 'a parte da cidade que caiu'],
  };
  const SEP = { aberto: ['Só a rua', 'passa em qualquer ponto'], muro: ['Muro', 'com um portão'], canal: ['Canal', 'com pontes'], fosso: ['Fosso', 'com ponte levadiça'], paredao: ['Paredão', 'com uma escada'] };
  const LUG = { palacio: 'Palácio', praca: 'Praça com fonte', mercado: 'Mercado', catedral: 'Templo grande', guilda: 'Guilda', taverna: 'Taverna', quartel: 'Quartel', cadeia: 'Cadeia', biblioteca: 'Biblioteca', torreMago: 'Torre do mago', arena: 'Arena', forja: 'Forja grande', banhos: 'Casa de banhos', enfermaria: 'Enfermaria', apartamentos: 'Prédio de apartamentos', quartos: 'Prédio de quartos', noturna: 'Casa noturna', parque: 'Parque com lago', capela: 'Capela com cemitério', bueiro: 'Entrada do esgoto' };
  const TERRENOS = { campo: 'Campo', floresta: 'Floresta', areia: 'Deserto', neve: 'Neve' }, FORTE = new Set(['nobre', 'militar', 'prisao', 'cemiterio']);
  /* (lote 551) O QUE O MESTRE DESENHA (P.de): linhas e manchas em quadrados do MUNDO, então atravessam os bairros sem emenda.
     { k, pts: [[x, y]…], r (o raio, nas manchas), auto: 1 (as ruas que saem dos portões, feitas pelo site) }.  [nome, a cor no mapa, meia largura, a família] */
  const LINHA = { avenida: ['Rua larga', '#cbbfa4', 2.1, 'via'], rua: ['Rua', '#b0a898', 1.35, 'via'], beco: ['Beco', '#8f7c5c', 0.8, 'via'], rio: ['Rio', '#2c5e86', 3.4, 'agua'], canal: ['Canal', '#3d7fae', 1.9, 'agua'], muralha: ['Muralha', '#d6d2c8', 1.1, 'muro'], muro: ['Muro', '#a2a1ab', 0.4, 'muro'], cerca: ['Cerca', '#a97c4e', 0.25, 'muro'] };
  const MANCHA = { calcada: ['Praça de pedra', '#a8a4a0'], jardim: ['Jardim', '#5f9a50'], bosque: ['Árvores', '#36613a'], horta: ['Plantação', '#a08a48'], lago: ['Lago', '#3d7fae'], vazio: ['Sem casas', '#7a7466'], sobe: ['Subir o chão', '#ffb45a'], desce: ['Descer o chão', '#5a7dff'] };
  const RAIOS = [5, 10, 18];
  const hsh = (a, b, c) => { let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const em = (P, x, y) => (x < 0 || y < 0 || x >= P.W || y >= P.H ? null : y * P.W + x), xy = (P, i) => [i % P.W, (i / P.W) | 0];
  const viz = (P, i, l) => { const [x, y] = xy(P, i), [a, b] = PASSO[l]; return em(P, x + a, y + b); };
  // (x0, y0: o mapa do jogador é um pedaço da cidade; a conta usa a posição de verdade)
  const avX = (P, x) => { x += P.x0 || 0; return [20 + Math.round(hsh(x, 7, P.seed) * 5), 53 + Math.round(hsh(x, 8, P.seed) * 5)]; }, avY = (P, y) => { y += P.y0 || 0; return [15 + Math.round(hsh(y, 17, P.seed) * 4), 43 + Math.round(hsh(y, 18, P.seed) * 4)]; };
  // o meio de uma rua, em quadrados do mundo: a vertical k (0: a avenida, 1: a rua, 2: a que fica entre duas partes, na borda do começo)
  // da coluna x, na altura Y; e a horizontal, na linha y, no ponto X. Elas ondulam de leve
  // (lote 551) as cidades novas (P.g 2) têm ruas mais curvas
  const onda = (P, n, k, v) => { const g2 = P.g === 2, a = g2 ? (k >= 10 ? 1.3 : 2.1) + hsh(n, k + 40, P.seed) * (k >= 10 ? 1.3 : 2.2) : 1 + hsh(n, k + 40, P.seed) * 1.1, l = (g2 ? 24 : 19) + hsh(n, k + 50, P.seed) * 13; return a * Math.sin(v / l + hsh(n, k + 60, P.seed) * 6.28) + 0.5 * Math.sin(v / 7.3 + n * 1.7 + k); };
  const ruaV = (P, x, k, Y) => x * W + (k === 2 ? 0 : avX(P, x)[k]) + onda(P, x, k, Y) * (k === 2 ? 0.6 : 1), ruaH = (P, y, k, X) => y * H + (k === 2 ? 0 : avY(P, y)[k]) + onda(P, y, k + 10, X) * (k === 2 ? 0.6 : 1);
  const chave = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
  function auto(a, b) { if (a === b) return 'aberto'; if (FORTE.has(a) || FORTE.has(b)) return 'muro'; if (a === 'magitec' || b === 'magitec') return 'canal'; if (a === 'ruinas' || b === 'ruinas') return 'paredao'; return 'aberto'; }
  /* o que há num lado da parte: { k: aberto | muro | canal | fosso | paredao | mar | muralha | campo, j: a parte vizinha, v: por quais
     avenidas (0 e 1) se passa } */
  function lado(P, i, l) {
    const [x, y] = xy(P, i);
    if (P.bo) { const k = (P.bo[i] || '')['nslo'.indexOf(l)]; if (k && k !== '.') { const t = { M: 'mar', W: 'muralha', G: 'muralha', C: 'campo', a: 'aberto', m: 'muro', c: 'canal', f: 'fosso', p: 'paredao' }[k]; return { k: t, j: null, v: k === 'G' ? [0] : t === 'aberto' || t === 'canal' || t === 'campo' ? [0, 1] : [0] }; } }
    const j = viz(P, i, l);
    if (j == null) { const mar = P.mar === l; return { k: mar ? 'mar' : P.mu ? 'muralha' : 'campo', j: null, v: mar ? [] : P.mu ? ((P.po || []).includes(i + l) ? [0] : []) : (P.po || []).includes(i + l) ? [0] : [] }; }
    const k = (P.se || {})[chave(i, j)] || auto(P.b[i], P.b[j]); return { k, j, v: k === 'aberto' || k === 'canal' ? [0, 1] : [0] };
  }
  // o meio do rio, em quadrados do mundo: o y no ponto X ('lo') ou o x na altura Y ('ns')
  const rioEm = (P, v) => { const m = P.rio === 'lo' ? H : W, f = hsh(3, 5, P.seed) * 6.28; return (P.rl + 0.5) * m - (P.rio === 'lo' ? 1 : 0) + 5.5 * Math.sin(v / 61 + f) + 2.2 * Math.sin(v / 23 + f * 2) + 0.7 * Math.sin(v / 9 + f); };
  const temRio = (P, i) => { if (!P.rio) return false; const [x, y] = xy(P, i); return P.rio === 'lo' ? y + (P.y0 || 0) === P.rl : x + (P.x0 || 0) === P.rl; };
  /* (lote 551) numa cidade de verdade as ruas menores não cruzam tudo: param noutra rua. De cada rua menor (v e h) desta parte, qual dos
     três trechos falta (−1: nenhum; 9: a rua inteira, no campo) */
  function falta(P, i) {
    if (P.g !== 2) return { v: -1, h: -1 }; if (P.b[i] === 'rural') return { v: 9, h: 9 }; const [x, y] = xy(P, i), a = x + (P.x0 || 0), b = y + (P.y0 || 0), pode = l => lado(P, i, l).k !== 'canal', um = (n, l0, l1) => { const k = Math.floor(hsh(a * 57 + n, b * 31, P.seed) * 4.4); return k === 0 && !pode(l0) ? 1 : k === 2 && !pode(l1) ? 1 : k > 2 ? -1 : k; };
    return { v: um(301, 'n', 's'), h: um(302, 'o', 'l') };
  }
  /* no campo, nem toda parte se liga à do lado: as estradas da vila formam uma espinha (a linha P.mr) com ramos, e não um tabuleiro.
     Há estrada entre esta parte e a do lado l? */
  function ramo(P, i, l) {
    const j = viz(P, i, l); if (P.g !== 2 || P.b[i] !== 'rural' || (j != null && P.b[j] !== 'rural')) return true; if (j == null) return lado(P, i, l).v.length > 0; const [x, y] = xy(P, Math.min(i, j)), a = x + (P.x0 || 0), b = y + (P.y0 || 0);
    return l === 'n' || l === 's' ? true : b === (P.mr == null ? -1 : P.mr) || hsh(a, b * 13 + 5, P.seed) < 0.25;
  }
  const nome = (P, i) => (P.no && P.no[i]) || (BAI[P.b[i]] ? (/^(D[aeo]s? |Em )/.test(BAI[P.b[i]][0]) ? 'Bairro ' + BAI[P.b[i]][0].toLowerCase().replace(/^em /, 'em ') : { centro: 'Centro', jardins: 'Jardins', cemiterio: 'Cemitério', predios: 'Bairro dos prédios' }[P.b[i]] || 'Bairro ' + BAI[P.b[i]][0].toLowerCase()) : 'Parte ' + (i + 1));
  const novo = o => Object.assign({ v: 1, n: '', seed: 1 + Math.floor(Math.random() * 2147480000), W: 5, H: 4, te: 'campo', es: 'comum', b: [], mu: 1, po: [], rio: 'lo', rl: 2, mar: '', se: {}, lu: [], no: {}, sd: {}, vi: 'normal', tam: 0, ini: 0, vs: [], ef: [], de: [], g: 2, fm: 1, prox: 1 }, o);
  // o bairro de uma parte: as partes do mesmo tipo que encostam nela (e nas outras)
  function bairroDe(P, i) { const t = P.b[i], v = new Set([i]), f = [i]; for (let n = 0; n < f.length; n++) for (const l of LADOS) { const j = viz(P, f[n], l); if (j != null && !v.has(j) && P.b[j] === t) { v.add(j); f.push(j); } } return f; }
  /* o "Monte para mim": espalha os bairros (cada um cresce em volta de um ponto), põe a muralha, os portões e os lugares de cada tipo.
     de: só os bairros; os lugares que o mestre pôs ficam */
  function enche(P) {
    const N = P.W * P.H, r = (() => { let n = 0; return () => hsh(n++, 991, P.seed); })(), cx = (P.W - 1) / 2, cy = (P.H - 1) / 2, L = Math.max(P.W, P.H), pts = [], beira = (x, y) => Math.min(x, y, P.W - 1 - x, P.H - 1 - y);
    const por = (t, quer, peso) => { let m = null; for (let v = 0; v < 60; v++) { const x = r() * (P.W - 1), y = r() * (P.H - 1), n = quer(x, y) + r() * 0.5 - pts.reduce((s, p) => s + Math.max(0, 1.7 - Math.hypot(p.x - x, p.y - y)) * 2, 0); if (!m || n > m.n) m = { n, x, y }; } pts.push({ t, x: m.x, y: m.y, p: peso || 1 }); };
    const longe = (x, y) => -Math.abs(Math.hypot(x - cx, y - cy) / L - 0.42) * 6, perto = (x, y) => -Math.abs(Math.hypot(x - cx, y - cy) / L - 0.2) * 8, muro = (x, y) => -beira(x, y) * 1.5, agua = (x, y) => (P.mar ? -({ n: y, s: P.H - 1 - y, o: x, l: P.W - 1 - x })[P.mar] * 2 : P.rio === 'lo' ? -Math.abs(y - P.rl) * 2 : P.rio === 'ns' ? -Math.abs(x - P.rl) * 2 : muro(x, y));
    // (lote 551) a vila: uma rua, casas com horta comprida, a capela na ponta
    if (N <= 9) { P.b = Array(N).fill('rural'); P.no = {}; P.se = {}; P.sd = {}; portoes(P); lugares(P); efeitos(P); return P; }
    pts.push({ t: 'centro', x: cx, y: cy, p: 1.05 }); const fila = [['comercial', perto], ['residencial', longe], ['pobre', muro, 1.05], ['nobre', perto], ['residencial', longe, 1.1], ['templo', perto, 0.9], ['artesaos', P.g === 2 && (P.rio || P.mar) ? agua : longe], ['militar', muro, 0.9], [P.mar || P.rio ? 'porto' : 'comercial', agua], ['predios', longe], ['jardins', perto, 0.85], ['residencial', longe, 1.1], ['academico', perto], ['cemiterio', muro, 0.75], ['luz', agua, 0.8], ['prisao', muro, 0.65], ['magitec', longe], ['pobre', muro], ['comercial', longe], ['residencial', longe, 1.15], ['predios', longe], ['ruinas', muro, 0.8], ['residencial', longe], ['nobre', longe], ['artesaos', muro], ['residencial', muro, 1.1], ['jardins', longe, 0.8], ['comercial', agua], ['residencial', longe, 1.1], ['pobre', muro]];
    for (const [t, f, p] of fila.slice(0, Math.max(5, Math.min(fila.length, Math.round(N / 5.2) - 1)))) por(t, f, p);
    P.b = Array.from({ length: N }, (_, i) => { const [x, y] = xy(P, i); let m = null; for (const p of pts) { const d = Math.hypot(p.x - x, p.y - y) / p.p + hsh(x * 31 + pts.indexOf(p), y, P.seed) * 0.55; if (!m || d < m.d) m = { d, t: p.t }; } return m.t; });
    // cada tipo tem um tanto; o que passa vira casa, loja ou barraco, o que estiver mais perto
    const TETO = { centro: 7, nobre: 9, templo: 4, prisao: 2, luz: 4, ruinas: 5, cemiterio: 3, militar: 7, magitec: 6, academico: 6, porto: 9, jardins: 6 }, f = Math.max(0.35, N / 130), comum = pts.filter(p => /^(residencial|pobre|comercial|artesaos|predios)$/.test(p.t));
    for (const t in TETO) { const m = Math.max(1, Math.round(TETO[t] * f)), l = P.b.map((k, i) => i).filter(i => P.b[i] === t), d = i => { const [x, y] = xy(P, i); return Math.min(...pts.filter(p => p.t === t).map(p => Math.hypot(p.x - x, p.y - y))); }; l.sort((a, b) => d(a) - d(b) || a - b); for (const i of l.slice(m)) { const [x, y] = xy(P, i); P.b[i] = comum.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) / a.p - Math.hypot(b.x - x, b.y - y) / b.p)[0].t; } }
    const meio = Math.round(cy) * P.W + Math.round(cx); P.b[meio] = 'centro'; if (!P.b.includes('comercial')) P.b[meio + 1] = 'comercial';
    P.no = {}; P.se = {}; P.sd = {}; portoes(P); lugares(P); efeitos(P); return P;
  }
  // os portões: um por lado que dá para fora (menos o do mar), perto do meio
  function portoes(P) {
    // (lote 551) nas cidades novas os portões não ficam um na frente do outro: as ruas deles entram na diagonal e se encontram no centro
    if (P.g === 2 && P.W * P.H > 9) { const u = (n, k, s) => { const v = Math.max(0, Math.min(n - 1, Math.floor(n * (s ? 0.66 : 0.18) + hsh(k, 71, P.seed) * n * 0.18))); return v; }, fg = (v, n) => (v === P.rl ? (v > 0 ? v - 1 : v + 1) : v), t = hsh(9, 72, P.seed) < 0.5, xn = u(P.W, 1, t), xs = u(P.W, 2, !t), yo = u(P.H, 3, t), yl = u(P.H, 4, !t), X = v => (P.rio === 'ns' ? fg(v, P.W) : v), Y = v => (P.rio === 'lo' ? fg(v, P.H) : v);
      P.po = [[X(xn), 0, 'n'], [X(xs), P.H - 1, 's'], [P.W - 1, Y(yl), 'l'], [0, Y(yo), 'o']].filter(p => p[2] !== P.mar).map(p => em(P, p[0], p[1]) + p[2]); P.ini = +P.po[1 % P.po.length].slice(0, -1) || 0; return vias(P); }
    const x = Math.floor(P.W / 2), y = Math.floor(P.H / 2), foge = (v, n) => (P.rio && v === P.rl ? (v > 0 ? v - 1 : Math.min(n - 1, v + 1)) : v), a = foge(x, P.W), b = foge(y, P.H), X = P.rio === 'ns' ? a : x, Y = P.rio === 'lo' ? b : y;
    P.po = [[X, 0, 'n'], [X, P.H - 1, 's'], [P.W - 1, Y, 'l'], [0, Y, 'o']].filter(p => p[2] !== P.mar).map(p => em(P, p[0], p[1]) + p[2]); P.ini = +P.po[1 % P.po.length].slice(0, -1) || 0; return P;
  }
  // (lote 551) as ruas largas que saem dos portões e se encontram no centro. O mestre pode tirar: P.sv
  function vias(P) {
    P.de = (P.de || []).filter(t => !t.auto); if (P.sv || P.g !== 2 || P.W * P.H <= 9) return P; let c = P.b.map((k, i) => i).filter(i => P.b[i] === 'centro'); if (!c.length) c = [em(P, P.W >> 1, P.H >> 1)]; const mx = (P.W - 1) / 2, my = (P.H - 1) / 2, d = i => Math.hypot(xy(P, i)[0] - mx, xy(P, i)[1] - my); c = xy(P, c.sort((a, b) => d(a) - d(b) || a - b)[0]);
    const no = (x, y) => { let a = y * H + 17, b = 0; for (let n = 0; n < 5; n++) { b = ruaV(P, x, 0, a); a = ruaH(P, y, 0, b); } return [b, a]; }, alvo = no(c[0], c[1]);
    for (const q of P.po) { const i = parseInt(q, 10), l = q.slice(-1), [x, y] = xy(P, i), hz = l === 'n' || l === 's', v = hz ? (l === 'n' ? 0 : (y + 1) * H) : l === 'o' ? 0 : (x + 1) * W, s = l === 'n' || l === 'o' ? 1 : -1, at = e => (hz ? [ruaV(P, x, 0, v + s * e), v + s * e] : [v + s * e, ruaH(P, y, 0, v + s * e)]), a = at(1), b = at(17), D = Math.hypot(alvo[0] - b[0], alvo[1] - b[1]); if (D < 70) continue;
      const n = [-(alvo[1] - b[1]) / D, (alvo[0] - b[0]) / D], w = k => (hsh(i, k + 80, P.seed) - 0.5) * D * 0.2, p = f => [b[0] + (alvo[0] - b[0]) * f, b[1] + (alvo[1] - b[1]) * f], em2 = (f, z) => { const u = p(f); return [u[0] + n[0] * z, u[1] + n[1] * z]; }; P.de.push({ k: 'avenida', auto: 1, pts: [a, b, em2(0.33, w(1)), em2(0.66, w(2)), alvo].map(u => u.map(Math.round)) }); }
    return P;
  }
  // os lugares de cada tipo de bairro: na parte mais perto do meio dele; e os que se repetem numa cidade grande
  const DELE = { centro: ['palacio', 'praca', 'guilda', 'biblioteca'], comercial: ['mercado', 'taverna', 'guilda'], templo: ['catedral', 'enfermaria', 'praca'], militar: ['quartel', 'arena'], prisao: ['cadeia'], artesaos: ['forja', 'taverna'], predios: ['apartamentos', 'quartos', 'praca', 'apartamentos'], academico: ['biblioteca', 'torreMago', 'banhos'], jardins: ['parque', 'praca'], cemiterio: ['capela'], luz: ['noturna', 'taverna'], pobre: ['bueiro', 'taverna'], residencial: ['praca', 'taverna', 'banhos', 'praca'], porto: ['taverna', 'mercado'], nobre: ['praca', 'banhos'], magitec: ['torreMago', 'praca'], rural: ['praca', 'taverna', 'forja', 'capela', 'mercado'], ruinas: ['bueiro'] };
  function lugares(P) {
    { const q = P.po.find(z => /[lo]$/.test(z)); P.mr = q ? xy(P, parseInt(q, 10))[1] : P.H >> 1; } P.lu = P.lu.filter(l => l.meu); for (const t of Object.keys(DELE)) { const cs = P.b.map((k, i) => [k, i]).filter(z => z[0] === t).map(z => z[1]); if (!cs.length) continue; const mx = cs.reduce((n, i) => n + xy(P, i)[0], 0) / cs.length, my = cs.reduce((n, i) => n + xy(P, i)[1], 0) / cs.length, d = i => Math.hypot(xy(P, i)[0] - mx, xy(P, i)[1] - my), l = cs.slice().sort((a, b) => d(a) - d(b) || a - b);
      DELE[t].forEach((k, n) => { const c = k === 'capela' && t === 'rural' ? l[l.length - 1] : l[n]; if (c != null && !P.lu.some(z => z.c === c)) P.lu.push({ id: 'l' + P.prox++, c, k, no: '', se: '' }); }); }
    // (lote 551) as paróquias: cada bairro grande de casas tem a capela dele
    if (P.g === 2 && P.W * P.H > 9) { const visto = new Set(); P.b.forEach((k, i) => { if (visto.has(i) || !/^(residencial|pobre|predios)$/.test(k)) return; const a = bairroDe(P, i); a.forEach(j => visto.add(j)); if (a.length < 4 || P.lu.some(z => z.k === 'capela' && a.includes(z.c))) return; const c = a.slice().reverse().find(j => !P.lu.some(z => z.c === j)); if (c != null) P.lu.push({ id: 'l' + P.prox++, c, k: 'capela', no: '', se: '' }); }); }
    return P;
  }
  // (lote 537) o efeito que cada tipo de bairro já traz: um só, no maior bairro daquele tipo; o que o mestre pôs fica
  function efeitos(P) {
    P.ef = (P.ef || []).filter(e => e.meu); const D = CidadeEfeitos.DO_BAIRRO; for (const t of Object.keys(D)) { let m = null; const visto = new Set(); P.b.forEach((k, i) => { if (k !== t || visto.has(i)) return; const l = bairroDe(P, i); l.forEach(j => visto.add(j)); if (!m || l.length > m.length) m = l; }); if (m && !P.ef.some(e => m.includes(e.c))) P.ef.push({ id: 'e' + P.prox++, k: D[t], c: m[Math.floor(m.length / 2)] }); } return P;
  }
  const arruma = { portoes, lugares, efeitos, vias };
  /* ---- os traços: a linha alisada (a mesma em toda parte) e o que passa perto de um retângulo ---- */
  const lisas = new WeakMap();
  function lisa(t) {
    let v = lisas.get(t); if (v && v.n === t.pts.length) return v.p; let p = t.pts; if (p.length > 2) for (let n = 0; n < 2; n++) { const q = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; if (i) q.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25]); if (i < p.length - 2) q.push([a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } q.push(p[p.length - 1]); p = q; }
    lisas.set(t, { n: t.pts.length, p }); return p;
  }
  // a linha em passos de até s quadrados
  function passos(p, s) { const o = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / s)); for (let k = 1; k <= n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]); } return o; }
  const raio = t => (LINHA[t.k] ? LINHA[t.k][2] : t.r || 5);
  const tracosEm = (P, x0, y0, x1, y1) => (P.de || []).filter(t => { const m = raio(t) * 1.3 + 2; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of t.pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return a - m < x1 && c + m > x0 && b - m < y1 && d + m > y0; });
  function perto(p, x, y) { let m = 1e9; for (let i = 0; i + 1 < p.length || !i; i++) { const [a, b] = p[i], [c, d] = p[i + 1] || p[i], L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L)) : 0, e = (x - a - (c - a) * t) ** 2 + (y - b - (d - b) * t) ** 2; if (e < m) m = e; } return Math.sqrt(m); }
  // por quais partes um traço passa (o traço mais a largura dele)
  function partesDe(P, t) { const v = new Set(), r = raio(t); for (const [x, y] of passos(lisa(t), 6)) for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const i = em(P, Math.floor((x + a) / W), Math.floor((y + b) / H)); if (i != null) v.add(i); } return v; }
  // menos pontos, a mesma linha
  function enxuga(p, e) { if (p.length < 3) return p; const [a, b] = p[0], [c, d] = p[p.length - 1], L = Math.hypot(c - a, d - b); let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const z = L ? Math.abs((c - a) * (b - p[i][1]) - (a - p[i][0]) * (d - b)) / L : Math.hypot(p[i][0] - a, p[i][1] - b); if (z > m) { m = z; k = i; } } return m <= e ? [p[0], p[p.length - 1]] : enxuga(p.slice(0, k + 1), e).slice(0, -1).concat(enxuga(p.slice(k), e)); }
  const limpaDe = (l, X, Y) => (Array.isArray(l) ? l : []).filter(t => t && (LINHA[t.k] || MANCHA[t.k]) && Array.isArray(t.pts) && t.pts.length).slice(0, 200).map(t => Object.assign({ k: t.k, pts: t.pts.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(0, 400).map(p => [Math.max(-9, Math.min(X + 9, p[0])), Math.max(-9, Math.min(Y + 9, p[1]))]) }, MANCHA[t.k] ? { r: Math.max(1.5, Math.min(30, +t.r || 5)) } : null, t.auto ? { auto: 1 } : null)).filter(t => t.pts.length);
  // o plano que chega de fora: só o que se entende
  function limpa(P) {
    const ob = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}); if (!P || typeof P !== 'object' || P.v !== 1 || !(P.W >= 1 && P.W <= 16 && P.H >= 1 && P.H <= 16) || !Array.isArray(P.b) || P.b.length !== P.W * P.H) return undefined;
    const N = P.W * P.H, um = i => Number.isInteger(i) && i >= 0 && i < N; P.ef = (Array.isArray(P.ef) ? P.ef : []).filter(e => e && typeof e === 'object' && typeof e.id === 'string' && um(e.c) && typeof e.k === 'string').slice(0, 120); if (P.tira !== undefined && !Array.isArray(P.tira)) delete P.tira; P.b = P.b.map(k => (BAI[k] ? k : 'residencial')); for (const k of ['se', 'no', 'sd']) P[k] = ob(P[k]); for (const k of Object.keys(P.se)) if (!SEP[P.se[k]]) delete P.se[k];
    P.de = limpaDe(P.de, P.W * W, P.H * H); if (P.g !== 2) delete P.g;
    P.lu = (Array.isArray(P.lu) ? P.lu : []).filter(x => x && um(x.c) && LUG[x.k]).slice(0, 200); P.po = (Array.isArray(P.po) ? P.po : []).filter(s => /^\d+[nslo]$/.test(s)); P.vs = (Array.isArray(P.vs) ? P.vs : []).filter(um); if (!um(P.ini)) P.ini = 0; if (!TERRENOS[P.te]) P.te = 'campo'; P.n = String(P.n || 'Cidade').slice(0, 60); return P;
  }
  // o mapa que os jogadores recebem: só as partes por onde passaram; sem o tamanho, nem o número de partes vai junto
  function publico(P, aqui) {
    const vs = [...new Set(P.vs.concat(aqui))], xs = vs.map(i => i % P.W), ys = vs.map(i => (i / P.W) | 0), x0 = P.tam ? 0 : Math.min(...xs), y0 = P.tam ? 0 : Math.min(...ys), w = P.tam ? P.W : Math.max(...xs) - x0 + 1, h2 = P.tam ? P.H : Math.max(...ys) - y0 + 1, b = Array(w * h2).fill(''), bo = Array(w * h2).fill(''), no = {};
    const L = { mar: 'M', campo: 'C', aberto: 'a', muro: 'm', canal: 'c', fosso: 'f', paredao: 'p' };
    for (const i of vs) { const [x, y] = xy(P, i), n = (y - y0) * w + x - x0; b[n] = P.b[i]; no[n] = nome(P, i); bo[n] = LADOS.map(l => { const z = lado(P, i, l); return z.k === 'muralha' ? (z.v.length ? 'G' : 'W') : L[z.k]; }).join(''); }
    // (lote 551) do que foi desenhado, só o pedaço que passa pelas partes conhecidas
    const de = [], sei = new Set(vs); for (const t of P.de || []) { let r = []; const fecha = () => { if (r.length) de.push(Object.assign({ k: t.k, pts: enxuga(r, 0.6).map(p => [Math.round(p[0] - x0 * W), Math.round(p[1] - y0 * H)]) }, t.r ? { r: t.r } : null)); r = []; }; for (const p of passos(lisa(t), 4)) { const i = em(P, Math.floor(p[0] / W), Math.floor(p[1] / H)); if (i != null && sei.has(i)) r.push(p); else fecha(); } fecha(); }
    const [ax, ay] = xy(P, aqui); return Object.assign(P.g === 2 ? { g: 2, mr: P.mr } : {}, de.length ? { de: de.slice(0, 200) } : null, { n: P.n, W: w, H: h2, x0, y0, seed: P.seed, te: P.te, rio: P.rio, rl: P.rl, tam: P.tam ? 1 : 0, b, bo, no, eu: (ay - y0) * w + ax - x0 });
  }
  function limpaPub(m) { if (!m || typeof m !== 'object' || !(m.W >= 1 && m.W <= 16 && m.H >= 1 && m.H <= 16) || !Array.isArray(m.b) || m.b.length !== m.W * m.H || !Array.isArray(m.bo)) return undefined; m.b = m.b.map(k => (BAI[k] ? k : '')); m.bo = m.b.map((_, i) => String(m.bo[i] || '').slice(0, 4)); m.no = m.no && typeof m.no === 'object' ? m.no : {}; if (m.de !== undefined) m.de = limpaDe(m.de, m.W * W, m.H * H); m.n = String(m.n || '').slice(0, 60); return m; }

  /* ---- o mapa desenhado: uma parte tem 39 × 32 pontos (um ponto = 2 quadrados) ---- */
  const TW = 39, TH = 32, CHAO = { campo: '#6a8a4c', floresta: '#4a6a3c', areia: '#cdb077', neve: '#d5dee4' };
  function tile(g, P, i, X, Y) {
    const t = P.b[i], q = (x, y, w, h2, c) => { g.fillStyle = c; g.fillRect(X + Math.round(x), Y + Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h2))); }; if (!t) { q(0, 0, TW, TH, '#10131b'); return; }
    const [px, py] = xy(P, i), T = BAI[t], rx = px + (P.x0 || 0), ry = py + (P.y0 || 0), r = (() => { let n = 0; return () => hsh(rx * 97 + n++, ry * 61, P.seed + 5); })(), ax = [0, 1].map(k => (ruaV(P, rx, k, (ry + 0.5) * H) - rx * W) / 2), ay = [0, 1].map(k => (ruaH(P, ry, k, (rx + 0.5) * W) - ry * H) / 2), L = {}; for (const l of LADOS) L[l] = lado(P, i, l);
    const fo = l => (['muralha', 'campo'].includes(L[l].k) ? 4 : L[l].k === 'mar' ? 9 : L[l].k === 'aberto' ? 0 : 2), d = { n: fo('n'), s: fo('s'), l: fo('l'), o: fo('o') };
    q(0, 0, TW, TH, CHAO[P.te] || CHAO.campo); q(d.o, d.n, TW - d.o - d.l, TH - d.n - d.s, T[1]);
    const sup = t === 'nobre' || t === 'jardins' ? 5 : t === 'pobre' ? 3 : 4, livre = (x, y, w, h2) => x >= d.o + 1 && y >= d.n + 1 && x + w <= TW - d.l - 1 && y + h2 <= TH - d.s - 1 && ax.every(a => x > a + 1 || x + w < a) && ay.every(a => y > a + 1 || y + h2 < a);
    const R = temRio(P, i), rm = v => (P.rio === 'lo' ? (rioEm(P, rx * W + v * 2) - ry * H) / 2 : (rioEm(P, ry * H + v * 2) - rx * W) / 2), noRio = (x, y) => R && (P.rio === 'lo' ? Math.abs(y - rm(x)) < 3.6 : Math.abs(x - rm(y)) < 3.6);
    for (let y = d.n + 1; y < TH - d.s - 2; y += sup) for (let x = d.o + 1; x < TW - d.l - 2; x += sup + (t === 'pobre' ? 0 : 1)) {
      const v = r(), w = sup - 1, h2 = sup - 1; if (!livre(x, y, w, h2) || noRio(x + w / 2, y + h2 / 2)) continue;
      if (t === 'jardins') { if (v < 0.5) q(x, y, 3, 3, T[2][Math.floor(v * 6) % 3]); continue; } if (t === 'cemiterio') { if (v < 0.75) { q(x + 1, y, 1, 2, '#a2a1ab'); q(x + 1, y + 2, 1, 1, '#3e4353'); } continue; }
      if (v < (t === 'ruinas' ? 0.45 : 0.1)) { if (v < 0.05) q(x, y, 2, 2, '#36613a'); continue; } const c = T[2][Math.floor(r() * 3)]; q(x, y, w, h2, c); q(x, y + h2 - 1, w, 1, 'rgba(0,0,0,.35)'); q(x, y, w, 1, 'rgba(255,255,255,.18)');
    }
    const via = (P.te === 'areia' ? '#b39c68' : '#b0a898'); const fa = falta(P, i), tre = (n, f, lim, c) => (!n || f < 0 ? [[lim[0], lim[1]]] : f === 9 ? [] : [[lim[0], c[0]], [c[0], c[1]], [c[1], lim[1]]].filter((_, k) => k !== f)); for (const [n, a] of ax.entries()) for (const [u, v] of tre(n, fa.v, [!n && !ramo(P, i, 'n') ? ay[0] : L.n.v.includes(n) ? 0 : d.n + 1, !n && !ramo(P, i, 's') ? ay[0] : TH - (L.s.v.includes(n) ? 0 : d.s + 1)], ay)) q(a, u, 1, v - u, via); for (const [n, a] of ay.entries()) for (const [u, v] of tre(n, fa.h, [!n && !ramo(P, i, 'o') ? ax[0] : L.o.v.includes(n) ? 0 : d.o + 1, !n && !ramo(P, i, 'l') ? ax[0] : TW - (L.l.v.includes(n) ? 0 : d.l + 1)], ax)) q(u, a, v - u, 1, via);
    if (R) { if (P.rio === 'lo') { for (let x = 0; x < TW; x++) q(x, rm(x) - 1.7, 1, 4, '#2c5e86'); for (const a of fa.v === 9 ? [ax[0]] : ax) q(a, rm(a) - 2.5, 1, 6, '#98734b'); } else { for (let y = 0; y < TH; y++) q(rm(y) - 1.7, y, 4, 1, '#2c5e86'); for (const a of fa.h === 9 ? [ay[0]] : ay) q(rm(a) - 2.5, a, 6, 1, '#98734b'); } }
    const faixa = (l, w, c, w0) => { w0 = w0 || 0; if (l === 'n') q(0, w0, TW, w, c); if (l === 's') q(0, TH - w0 - w, TW, w, c); if (l === 'o') q(w0, 0, w, TH, c); if (l === 'l') q(TW - w0 - w, 0, w, TH, c); }, porta = (l, n, c, w0, w) => { const a = (l === 'n' || l === 's' ? ax : ay)[n]; if (l === 'n') q(a - 1, w0, 3, w, c); if (l === 's') q(a - 1, TH - w0 - w, 3, w, c); if (l === 'o') q(w0, a - 1, w, 3, c); if (l === 'l') q(TW - w0 - w, a - 1, w, 3, c); };
    for (const l of LADOS) { const z = L[l]; if (z.k === 'mar') faixa(l, 9, '#21496b'); else if (z.k === 'canal') faixa(l, 2, '#2c5e86'); else if (z.k === 'fosso') faixa(l, 2, '#1c1b22'); else if (z.k === 'paredao') faixa(l, 2, '#55524a'); else if (z.k === 'muro') faixa(l, 1, '#a2a1ab'); else if (z.k === 'muralha') { const [w0, u] = [4, 1]; if (l === 'n' || l === 's') q(L.o.k === 'muralha' ? 4 : 0, l === 'n' ? w0 : TH - w0 - 1, TW - (L.o.k === 'muralha' ? 4 : 0) - (L.l.k === 'muralha' ? 4 : 0), u, '#d6d2c8'); else q(l === 'o' ? w0 : TW - w0 - 1, L.n.k === 'muralha' ? 4 : 0, u, TH - (L.n.k === 'muralha' ? 4 : 0) - (L.s.k === 'muralha' ? 4 : 0), '#d6d2c8'); }
      if (z.k !== 'aberto' && z.k !== 'mar' && z.k !== 'campo') for (const n of z.v) porta(l, n, z.k === 'muralha' || z.k === 'muro' ? '#5a3f29' : '#98734b', z.k === 'muralha' ? 4 : 0, z.k === 'muralha' || z.k === 'muro' ? 1 : 2); }
  }
  // (lote 551) o que foi desenhado, por cima do mapa: manchas, água, ruas e muros, nesta ordem
  function traca(g, l) {
    const fam = t => (MANCHA[t.k] ? (t.k === 'sobe' || t.k === 'desce' ? 4 : 0) : { agua: 1, via: 2, muro: 3 }[LINHA[t.k][3]]); g.save(); g.lineCap = g.lineJoin = 'round';
    for (const t of l.slice().sort((a, b) => fam(a) - fam(b))) { const p = lisa(t), via = LINHA[t.k], cor = (via || MANCHA[t.k])[1], w = Math.max(via ? 1.4 : 2, raio(t)), risca = (c, e) => { g.strokeStyle = c; g.lineWidth = w + e; g.beginPath(); g.moveTo(p[0][0] / 2, p[0][1] / 2); if (p.length < 2) g.lineTo(p[0][0] / 2 + 0.01, p[0][1] / 2); for (const z of p.slice(1)) g.lineTo(z[0] / 2, z[1] / 2); g.stroke(); }; g.globalAlpha = 1; if (via && t.k !== 'beco') risca('rgba(16,18,26,.55)', 1.4); if (fam(t) === 4) g.globalAlpha = 0.4; else if (t.k === 'vazio') g.globalAlpha = 0.75; risca(cor, 0); }
    g.restore();
  }
  function desenha(cv, P, o) {      // o.sabe: só estas partes (as outras ficam no escuro)
    o = o || {}; cv.width = P.W * TW; cv.height = P.H * TH; const g = cv.getContext('2d'); for (let i = 0; i < P.b.length; i++) { const X = (i % P.W) * TW, Y = ((i / P.W) | 0) * TH; tile(g, P, i, X, Y); } if (P.de && P.de.length) traca(g, P.de); if (o.sabe) { g.fillStyle = 'rgba(10,12,18,.42)'; for (let i = 0; i < P.b.length; i++) if (!o.sabe.has(i)) g.fillRect((i % P.W) * TW, ((i / P.W) | 0) * TH, TW, TH); }
    return cv;
  }
  return { LINHA, MANCHA, RAIOS, falta, ramo, vias, lisa, passos, raio, tracosEm, perto, partesDe, enxuga, traca, W, H, TW, TH, TAM, BAI, SEP, LUG, TERRENOS, LADOS, OPOSTO, PASSO, hsh, em, xy, viz, avX, avY, ruaV, ruaH, chave, auto, lado, rioEm, temRio, nome, novo, limpa, publico, limpaPub, desenha, enche, arruma, bairroDe };
})();
