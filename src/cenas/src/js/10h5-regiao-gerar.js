/* ---------------------------------------------------------------
   10h5. A REGIÃO PLANEJADA (lote 489) — do plano do mestre a um mapa só, contínuo.
   O plano divide a região em partes de Q quadrados (só para organizar: no mapa não há emenda). Aqui ele vira cena:
     1. a natureza: cada bioma usado sai do gerador da Região livre, no tamanho da área dele, e o mapa pega de cada um o
        pedaço que é dele (a fronteira torta, na transição suave; quase reta, no corte seco);
     2. a cena de onde a região parte (quando parte de uma), inteira, no lugar dela, com o rio e a estrada seguindo;
     3. os rios riscados; 4. os lugares, cada um saído do gerador dele e recortado em volta do que foi construído;
     5. as estradas e as trilhas (com ponte onde cruzam a água).
   Nada é sorteado fora da semente do plano: o mesmo plano dá o mesmo mapa.
   O plano (sc.plano, só do mestre): { v, n, Q, seed, ox, oy (onde a parte 0,0 começa), bio: [bioma de cada parte], seca,
     ps: [lugares, grupos, chefes…], li: [[id, id, tipo]], ri: [{ t, pts }], ac: [[se, então]], tempo, ini, nevoa, … } */
const RegiaoGen = (() => {
  const Q = 32, AG = 97, code = s => s.split('').map(c => c.charCodeAt(0));
  const NAT = new Set(code('g.tjlAnkSGFbyxuzQOYIa')), VIA = new Set(code('erR')), PLANTA = 'TRJZKFst';
  const enc = (terreno, situacao, x) => ['encontro', Object.assign({ terreno, situacao, tamanho: 'pequeno', caminho: 'nenhum', achados: false }, x)];
  const TR = ['campo', 'floresta', 'deserto', 'neve', 'montanha', 'pantano'], ter = b => (TR.includes(b) ? b : ({ selva: 'floresta', cogumelos: 'floresta', manguezal: 'pantano', enxofre: 'pantano', savana: 'campo', costa: 'campo', tundra: 'neve', geleira: 'neve', sal: 'deserto', lava: 'montanha', cristais: 'montanha' }[b] || 'campo'));
  // (lote 497) as ruínas novas, no tamanho do recorte. A época, o que derrubou e a água vêm do lugar (p.rui) ou da semente
  const ruN = tipo => (b, p, sd) => { const r = rng((sd || 1) * 31 + 7), um = l => l[Math.floor(r() * l.length)][0], x = (p && p.rui) || {}; return ['ruinas', { tipo, tamanho: 'mini', terreno: ter(b), epoca: x.ep || RuinasPx.EP_DE[tipo] || um([['reset'], ['reset'], ['guerra']]), causa: x.ca || um(tipo === 'torre' ? [['golpe'], ['tempo'], ['terremoto']] : [['golpe'], ['tempo'], ['tempo'], ['fogo'], ['terremoto'], ['agua']]), uso: x.us || um([['ninguem'], ['ninguem'], ['bichos'], ['saque'], ['acampa']]), agua: x.ag != null ? x.ag : tipo === 'iroma' ? 4 : um([[4], [4], [7], [5]]) }]; };
  const soz = t => b => ['regiao', { bioma: b, mistura: 'pouca', tamanho: 'pequeno', agua: 'nenhuma', caminho: 'nenhum', pontos: [], sozinha: t }];
  // [nome, desenho, o gerador, o raio do recorte em quadrados]
  const LUGARES = {
    templo: ['Templo abandonado', '🏛', ruN('templo'), 20, 'meio'], santuario: ['Santuário de um deus', '🕯', (b, p, sd) => ['mundo116', { tipo: 'templo', tamanho: 'pequeno', terreno: ter(b), masmorra: true, planta: (sd || 1) % 2 ? 'rotunda' : 'salao' }], 20, 'meio'],
    ruina: ['Forte em ruínas', '🏚', ruN('castelo'), 22, 'meio'], torre: ['Torre tombada', '🗼', ruN('torre'), 21, 'meio'], vigia: ['Torre de vigia', '🧱', soz('torre'), 8],
    cidadeRuina: ['Cidade antiga em ruínas', '🏚', ruN('cidade'), 23, 'meio'], cidadeIroma: ['Cidade de Iroma', '🏙', ruN('iroma'), 23, 'meio'], esgotoAberto: ['Esgoto a céu aberto', '🕳', ruN('esgoto'), 22, 'meio'], trincheiras: ['Campo de trincheiras', '💣', ruN('trincheira'), 23, 'meio'],
    circulo: ['Círculo de pedras', '🗿', ruN('circulo'), 20, 'meio'], mina: ['Mina', '⛓', ruN('mina'), 21, 'meio'], bunker: ['Bunker', '🕳', ruN('bunker'), 20, 'meio'], naveCaida: ['Nave caída', '⚙', ruN('nave'), 21, 'meio'], academiaR: ['Academia de magia em ruínas', '🔭', ruN('academia'), 21, 'meio'], soterrada: ['Cidade enterrada', '🏚', ruN('soterrada'), 22, 'meio'], esquecido: ['Templo esquecido', '🏛', ruN('esquecido'), 22, 'meio'],      // (lote 501)
    ruiCapital: ['Capital de Iroma em ruínas', '🏙', ruN('capital'), 23, 'meio'], ruiMurada: ['Cidade murada em ruínas', '🏚', ruN('murada'), 23, 'meio'], ruiNiveis: ['Cidade em níveis em ruínas', '🏚', ruN('niveis'), 23, 'meio'], ruiPorto: ['Porto afundado', '🏚', ruN('porto'), 23, 'meio'],      // (lote 502)
    gruta: ['Caverna', '🕳', b => ['regiao', { bioma: b, mistura: 'pouca', tamanho: 'pequeno', agua: 'nenhuma', caminho: 'nenhum', pontos: ['gruta'] }], 8],
    camp: ['Acampamento', '🔥', b => enc('floresta', 'acampamento'), 9], saqueado: ['Acampamento saqueado', '💥', b => enc('estrada', 'saqueado', { caminho: 'estrada' }), 10],
    cabana: ['Cabana', '🪵', soz('casa'), 9], moinho: ['Moinho e celeiro', '🌬', b => enc('campo', 'moinho'), 11], aldeia: ['Aldeia', '👥', b => ['vila', { tamanho: 'aldeia', casas: 4, rio: false, muralha: false, terreno: ['campo', 'floresta', 'neve', 'deserto'].includes(b) ? b : 'campo' }], 16],
    tribo: ['Acampamento de um povo', '🪨', b => ['tribo', { tamanho: 'pequena', terreno: ter(b) }], 15], cemiterio: ['Cemitério', '💀', b => ['cemiterio', { tamanho: 'pequeno', igreja: false, mausoleus: 1 }], 19, 'meio'],
    posto: ['Posto de fronteira', '🛡', b => ['mundo116', { tipo: 'posto', tamanho: 'pequeno', terreno: ter(b), pedagio: false }], 18, 'meio'],
    barricada: ['Barricada na estrada', '⚠', b => enc('estrada', 'emboscada', { caminho: 'estrada' }), 10], carroca: ['Carroça destruída', '📦', b => enc('estrada', 'destruida', { caminho: 'estrada' }), 8],
    batalha: ['Campo de batalha', '⚔', b => enc('estrada', 'batalha', { caminho: 'estrada' }), 12], lagoa: ['Lagoa', '🌊', b => enc('floresta', 'lagoa'), 11],
    gigante: ['Árvore gigante', '🌲', b => enc('selva', 'colossal'), 10, 'meio'], ninho: ['Ninho de dragão', '🥚', b => ['mundo116', { tipo: 'ninho', tamanho: 'pequeno', terreno: ter(b) }], 19, 'meio'],
    fossa: ['Fossa das almas', '👻', b => ['mundo116', { tipo: 'fossa', tamanho: 'pequeno', terreno: ter(b) }], 18, 'meio'], cratera: ['Cratera', '☄', b => ['mundo116', { tipo: 'cratera', tamanho: 'pequeno', terreno: ter(b) }], 18, 'meio'],
    ossada: ['Ossada gigante', '🩻', b => enc('deserto', 'ossada'), 10], cristais: ['Geodo de cristal', '💎', b => enc('cristais', 'geodo'), 10, 'meio'], fenda: ['Fenda que brilha', '🔮', b => enc('corrompida', 'fenda'), 10, 'meio'], fontes: ['Fontes quentes', '♨', b => enc('tundra', 'fontes'), 10],
  };
  const rng = s => mulberry((s >>> 0) || 1);
  // um ruído macio de 0 a 1, pela semente
  function ruido(sd) { const hh = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(sd, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hh(i, j) * (1 - u) + hh(i + 1, j) * u) * (1 - v) + (hh(i, j + 1) * (1 - u) + hh(i + 1, j + 1) * u) * v; }; }
  // de quem é cada ponto (em quadrados, sem o deslocamento): o índice da parte cujo bioma vale ali
  function dono(P) {
    const n = P.n, a = ruido(P.seed * 7 + 1), b = ruido(P.seed * 7 + 2), c = ruido(P.seed * 7 + 3), d = ruido(P.seed * 7 + 4), F = P.seca ? 0.8 : 13, f = P.seca ? 0 : 3.4;
    return (x, y) => { const X = x + (a(x / 13, y / 13) - 0.5) * F + (c(x / 2.6, y / 2.6) - 0.5) * f, Y = y + (b(x / 13, y / 13) - 0.5) * F + (d(x / 2.6, y / 2.6) - 0.5) * f; return clamp(Math.floor(Y / Q), 0, n - 1) * n + clamp(Math.floor(X / Q), 0, n - 1); };
  }
  // roda um gerador do site sem pôr a cena na mesa → a cena (só em memória)
  // (lote 571) uma por vez: ela troca o Store.addScene por um instante, e duas juntas deixariam a troca para sempre
  let naVez = Promise.resolve(); const avulsa = (...a) => { const p = naVez.then(() => avulsa1(...a)); naVez = p.catch(() => null); return p; };
  async function avulsa1(id, op, seed, hora) {
    const L = Gerador.LUGARES.find(l => l.id === id); if (!L) return null;
    const st = Object.assign(L.padrao(), op), a = Store.addScene, ps = Persist.scene, pm = Persist.meta, ga = App.opt.genAlturas; let cap = null, novo = null;
    Store.addScene = x => { cap = x; }; Persist.scene = () => {}; Persist.meta = () => {};
    try { novo = await L.criar(L.gerar(st, { seed, estilo: 'comum' }), 'parte', { pixel: true, hora: hora || 'dia', relevo: true, o: st }); } finally { Store.addScene = a; Persist.scene = ps; Persist.meta = pm; App.opt.genAlturas = ga; }
    novo = cap || novo; return novo && PixelMapa.valido(novo.px) ? novo : null;
  }
  const CHAVES = ['tokens', 'walls', 'lights', 'shapes'];
  const meio = o => { if (Number.isFinite(o.x1)) return [(o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2]; if (Array.isArray(o.pts) && o.pts.length) { const l = Array.isArray(o.pts[0]) ? o.pts : o.pts.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []); return [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length]; } return [o.x + (o.w || 0) / 2, o.y + (o.h || 0) / 2]; };
  const meioDe = (k, o, c) => (k === 'tokens' ? [o.x + (o.size || 1) * c / 2, o.y + (o.size || 1) * c / 2] : meio(o));
  function meioPeca(o) { if (PecasRuina.tem(o[0])) return PecasRuina.meio(o); if (o[0] === 'pal' && Array.isArray(o[2])) return meio({ pts: o[2] }); if ((o[0] === 'W' || o[0] === 'mf') && Array.isArray(o[3])) return meio({ pts: o[3] }); return typeof o[1] === 'number' ? (typeof o[3] === 'number' && ['fac', 'arc', 'fal', 'b', 'q', 'B', 'M', 'x', 'E', 'X', 'w', 'm'].includes(o[0]) ? [(o[1] + o[3]) / 2, (o[2] + o[4]) / 2] : [o[1], o[2]]) : null; }      // (lote 535) a casa inclinada é ['h', centro, centro, ÂNGULO…]: o ângulo era lido como largura e a casa sumia no corte
  const escala = (nv, c) => { const k = nv.cell ? c / nv.cell : 1; if (k !== 1) for (const key of CHAVES) for (const o of nv[key] || []) { for (const f of ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'w', 'h', 'r', 'sw']) if (Number.isFinite(o[f]) && !(o.k === 'ter' && f === 'h')) o[f] *= k; if (Array.isArray(o.pts)) o.pts = o.pts.map(v => (Array.isArray(v) ? v.map(z => z * k) : v * k)); } return nv; };

  /* a mesa de montagem: o chão, a altura e as peças, em arrays */
  function abre(sc) { const px = sc.px, q = px.q || 2, W = px.W * q, H = px.H * q; return { sc, q, W, H, c: sc.cell, ch: PixelMapa.decodar(px), alt: PixelMapa.altDe(px) || new Int8Array(W * H), o: px.o || [], prot: new Uint8Array(W * H) }; }
  function fecha(M) { const { sc } = M, px = Object.assign({}, sc.px, { c: PixelMapa.encodar(M.ch), o: M.o, n: (sc.px.n || 0) + 1 }); const a = M.alt.some(v => v) ? PixelMapa.altCod(M.alt) : null; if (a) px.alt = a; else delete px.alt; sc.px = px; return sc; }

  // o que foi construído num lugar: a caixa em volta (em quadrados)
  function foco(nv, tipo) {
    const px = nv.px, q = px.q || 2, W = px.W * q, H = px.H * q, ch = PixelMapa.decodar(px), xs = [], ys = [], poe = (x, y) => { xs.push(x); ys.push(y); };
    const agua = tipo === 'lagoa' || tipo === 'fontes';
    for (let k = 0; k < ch.length; k++) if (agua ? ch[k] === AG : !NAT.has(ch[k]) && !VIA.has(ch[k])) poe((k % W) / q, ((k / W) | 0) / q);
    for (const o of px.o || []) if (!PLANTA.includes(o[0]) && o[0] !== 'bicho') { const m = meioPeca(o); if (m) for (let i = 0; i < 3; i++) poe(m[0], m[1]); }
    for (const t of nv.tokens) if (t.prop && t.prop !== 'chegada' && !/pedra|toco|tronco|arbusto|cogum|flor/.test(t.prop)) for (let i = 0; i < 6; i++) poe(t.x / nv.cell + 0.5, t.y / nv.cell + 0.5);
    if (xs.length < 4) return [nv.cols / 2, nv.rows / 2, 5, 5];
    xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const p = (l, f) => l[Math.min(l.length - 1, Math.floor(l.length * f))], x0 = p(xs, 0.03), x1 = p(xs, 0.97), y0 = p(ys, 0.03), y1 = p(ys, 0.97);
    return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2];
  }
  /* o carimbo: põe a cena `nv` no mapa, com o ponto [fx, fy] dela em [X, Y] (quadrados). O recorte é a caixa [hx, hy] do
     que foi construído, com uma folga; na beira, o chão natural do mapa entra em manchas. inteiro: a cena toda */
  function carimba(M, nv, X, Y, f, R, seed, inteiro) {      // M.um: o relevo que o mestre fez (o lugar fica no nível dele)
    const { q, W, H, c } = M; escala(nv, c); if (nv.px.muros) { nv.px.o = (nv.px.o || []).concat(PixelMapa.murosDe(nv)); }      // (os muros grossos de pedra viram peças: no mapa da região, só eles são grossos)
    const px = nv.px, W2 = px.W * q, H2 = px.H * q, C2 = PixelMapa.decodar(px), A2 = PixelMapa.altDe(px), nz = ruido(seed + 11), base = M.um ? M.um[clamp(Math.floor(Y * q), 0, H - 1) * W + clamp(Math.floor(X * q), 0, W - 1)] : 0;
    const hx = inteiro ? nv.cols / 2 : Math.min(R, f[2] + 2), hy = inteiro ? nv.rows / 2 : Math.min(R, f[3] + 2), folga = inteiro ? 0 : 3, dx = Math.round((X - f[0]) * q) / q, dy = Math.round((Y - f[1]) * q) / q;
    // 0 bem dentro … 1 na beira … mais que 1 fora
    const longe = (x, y) => { const a = Math.max(0, Math.abs(x - f[0]) - hx), b = Math.max(0, Math.abs(y - f[1]) - hy); return folga ? Math.hypot(a, b) / folga : a || b ? 2 : Math.max(0, 1 - Math.min(hx - Math.abs(x - f[0]), hy - Math.abs(y - f[1])) / 3); };
    const beira = (x, y) => { const d = longe(x, y); return d > 1 ? false : nz(x / 1.7, y / 1.7) * 0.75 + 0.25 * nz(x * 2.3, y * 2.3) > d * 0.95 - 0.02; };
    for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
      const x = (i + 0.5) / q, y = (j + 0.5) / q, d = longe(x, y); if (d > 1) continue;
      const I = i + Math.round(dx * q), J = j + Math.round(dy * q); if (I < 0 || J < 0 || I >= W || J >= H) continue;
      const v = C2[j * W2 + i], k = J * W + I, natural = NAT.has(v) || VIA.has(v);
      if (natural && (!beira(x, y) || M.prot[k] === 3)) continue;      // (3: o rio riscado passa por dentro do lugar)
      M.ch[k] = v; M.alt[k] = clamp(base + (A2 ? A2[j * W2 + i] : 0), -3, 5); if (d < 0.05 && !VIA.has(v)) M.prot[k] = natural ? 1 : 2;
    }
    const no = p => p && longe(p[0], p[1]) <= (inteiro ? 1 : 0.8) && p[0] >= 0 && p[1] >= 0 && p[0] <= nv.cols && p[1] <= nv.rows;
    const noMapa = (x, y) => longe(x - dx, y - dy) <= (inteiro ? 1 : 0.8);
    M.o = M.o.filter(o => { const m = meioPeca(o); return !(m && noMapa(m[0], m[1])); });
    for (const o of px.o || []) if (no(meioPeca(o))) { const n = JSON.parse(JSON.stringify(o)); PixelMapa.andaPeca(n, dx, dy); M.o.push(n); }
    for (const key of CHAVES) {
      M.sc[key] = M.sc[key].filter(o => { const m = meioDe(key, o, c); return !noMapa(m[0] / c, m[1] / c); });
      for (const o of nv[key] || []) { const m = meioDe(key, o, c); if (!no([m[0] / c, m[1] / c]) || o.prop === 'chegada') continue; const n = JSON.parse(JSON.stringify(o)); if (!inteiro) n.id = uid(n.id.split('_')[0].slice(0, 3) || 'o'); Gerador.deslocar(n, dx * c, dy * c); if (n.ronda) delete n.ronda; M.sc[key].push(n); }
    }
    if (nv.rui) RuinasPx.junta(M.sc, nv.rui, dx, dy, (x, y) => no([x, y]));      // (lote 497) o que a ruína faz no jogo vai junto
    return [X, Y, hx + 1, hy + 1].map(v => Math.round(v * 10) / 10);
  }

  /* ---- os caminhos ---- */
  const LARG = { rio: 3.6, riacho: 1.6, estrada: 2, trilha: 1.1, lava: 3, gelo: 3.4 }, MATV = { rio: AG, riacho: AG, lava: 76, gelo: 73 };
  const alisa = pts => { let l = pts; for (let v = 0; v < 3 && l.length > 2; v++) { const o = [l[0]]; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = l[i], [d, e] = l[i + 1]; o.push([a * 0.75 + d * 0.25, b * 0.75 + e * 0.25], [a * 0.25 + d * 0.75, b * 0.25 + e * 0.75]); } o.push(l[l.length - 1]); l = o; } return l; };
  const miudo = pts => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [d, e] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(d - a, e - b) * 3)); for (let u = 0; u < n; u++) o.push([a + (d - a) * u / n, b + (e - b) * u / n]); } o.push(pts[pts.length - 1]); return o; };
  // a curva entre dois pontos, com uma ondulação que muda com a semente
  function curva(A, B, sd) { const r = rng(sd), d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / d, ny = (B[0] - A[0]) / d, w1 = (r() - 0.5) * d * 0.35, w2 = (r() - 0.5) * d * 0.35; return miudo(alisa([A, [A[0] + (B[0] - A[0]) * 0.33 + nx * w1, A[1] + (B[1] - A[1]) * 0.33 + ny * w1], [A[0] + (B[0] - A[0]) * 0.67 + nx * w2, A[1] + (B[1] - A[1]) * 0.67 + ny * w2], B])); }
  function via(M, tipo, pts, sd) {
    const { q, W, H, c } = M, agua = !!MATV[tipo], nz = ruido(sd + 5), L = LARG[tipo] || 2, mat = MATV[tipo] || 101, pontes = []; let ini = -1;
    const ehAgua = (x, y) => { const i = Math.floor(x * q), j = Math.floor(y * q); return i >= 0 && j >= 0 && i < W && j < H && (M.ch[j * W + i] === AG || M.ch[j * W + i] === 76); };
    if (!agua) {      // onde cruza a água, uma ponte
      const fim = (a, b) => { const P = pts.slice(Math.max(0, a), b + 1), xs = P.map(p => p[0]), ys = P.map(p => p[1]), hor = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys), w = Math.max(1, L / 2), f2 = v => +v.toFixed(2); if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 14) pontes.push(['B', f2(Math.min(...xs) - (hor ? 0.8 : w)), f2(Math.min(...ys) - (hor ? w : 0.8)), f2(Math.max(...xs) + (hor ? 0.8 : w)), f2(Math.max(...ys) + (hor ? w : 0.8)), 'madeira']); };
      pts.forEach(([x, y], n) => { const a = ehAgua(x, y); if (a && ini < 0) ini = n; if (!a && ini >= 0) { fim(ini, n); ini = -1; } });
    }
    for (const [x, y] of pts) { const R = L / 2 * (0.82 + nz(x / 4, y / 4) * 0.36) * q, X = x * q, Y = y * q; for (let j = Math.floor(Y - R); j <= Y + R; j++) for (let i = Math.floor(X - R); i <= X + R; i++) { if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(i + 0.5 - X, j + 0.5 - Y) > R) continue; const k = j * W + i, v = M.ch[k]; if (M.prot[k] === 2 || (M.prot[k] && agua) || (!agua && (v === AG || v === 76 || !(NAT.has(v) || VIA.has(v))))) continue; M.ch[k] = mat; if (agua) { if (!M.mao) M.alt[k] = 0; M.prot[k] = 3; } } }
    const perto = (x, y, f) => { for (let i = 0; i < pts.length; i += 2) if (Math.hypot(pts[i][0] - x, pts[i][1] - y) < L / 2 + f) return true; return false; };
    M.o = M.o.filter(o => !(PLANTA.includes(o[0]) && perto(o[1], o[2], o[0] === 'T' ? (o[3] || 0.9) * 0.6 : 0.2))).concat(pontes);
    M.sc.tokens = M.sc.tokens.filter(t => !(t.prop && /pedra|toco|tronco|arbusto|cogum|flor/.test(t.prop) && perto(t.x / c + 0.5, t.y / c + 0.5, 0.3)));
    if (mat === AG) { const pq = pts.filter((_, n) => n % 9 === 0).concat([pts[pts.length - 1]]).map(([x, y]) => [clamp(x, 0, W / q) * c, clamp(y, 0, H / q) * c]); const sh = Combate.newTerrain({ k: 'free', pts: [].concat(...pq), sw: L * c }, 'agua', -1.2); sh.gera = 1; M.sc.shapes.push(sh); }
  }

  const respira = () => new Promise(r => setTimeout(r, 0));
  const centro = (P, b) => [(b % P.n + 0.5) * Q, ((b / P.n | 0) + 0.5) * Q];
  /* o plano inteiro → a cena. passo(texto, de 0 a 1): o andamento; origem: a cena de onde a região parte */
  async function monta(P, nome, passo, origem, hora) {
    const S = P.n * Q, diz = async (t, u) => { if (passo) passo(t, u); await respira(); await respira(); };
    const bios = [...new Set(P.bio)], D = dono(P), q = 2, W = S * q, dn = new Uint8Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) dn[j * W + i] = bios.indexOf(P.bio[D((i + 0.5) / q, (j + 0.5) / q)]);
    let base = null, M = null; const total = bios.length + P.ps.filter(p => p.t === 'l').length + 2; let feito = 0;
    for (const [bi, b] of bios.entries()) {
      const nm = Biomas.BIO[b] ? Biomas.BIO[b].n : b; await diz('A natureza: ' + nm, feito++ / total);
      let x0 = W, y0 = W, x1 = 0, y1 = 0; for (let k = 0; k < dn.length; k++) if (dn[k] === bi) { const x = k % W, y = (k / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      x0 = Math.floor(x0 / q); y0 = Math.floor(y0 / q); const w = clamp(Math.ceil((x1 + 1) / q) - x0, 16, 160), hh = clamp(Math.ceil((y1 + 1) / q) - y0, 12, 160), pedacos = [];
      for (let yy = y0; yy * q <= y1; yy += 160) for (let xx = x0; xx * q <= x1; xx += 160) pedacos.push([xx, yy, clamp(Math.ceil((x1 + 1) / q) - xx, 16, 160), clamp(Math.ceil((y1 + 1) / q) - yy, 12, 160)]);
      for (const [xx, yy, ww, h2] of pedacos) {
        const nv = await avulsa('regiao', { bioma: b, mistura: P.pura ? 'pouca' : 'media', agua: 'nenhuma', caminho: 'nenhum', pontos: [], sozinha: 'nada', W: ww, H: h2 }, P.seed + bi * 97 + xx * 3 + yy * 5, hora); if (!nv) continue;
        if (!base) { base = nv; const sc = JSON.parse(JSON.stringify(nv)); sc.id = uid('sc'); sc.name = nome; sc.cols = S; sc.rows = S; for (const k of CHAVES) sc[k] = []; sc.fogOps = []; sc.px = { v: 1, q, W: S, H: S, c: 'g' + W * W, o: [], n: 1, reg: 1 }; for (const k of ['est', 'noite', 'fa', 'semNeve']) if (nv.px[k] != null) sc.px[k] = nv.px[k]; M = abre(sc); }
        escala(nv, M.c); const c = M.c, C2 = PixelMapa.decodar(nv.px), A2 = PixelMapa.altDe(nv.px), W2 = nv.px.W * q, H2 = nv.px.H * q, meu = (x, y) => { const i = Math.floor(x * q), j = Math.floor(y * q); return i >= 0 && j >= 0 && i < W && j < W && dn[j * W + i] === bi; };
        for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const I = i + xx * q, J = j + yy * q; if (I >= W || J >= W || dn[J * W + I] !== bi) continue; M.ch[J * W + I] = C2[j * W2 + i]; if (A2) M.alt[J * W + I] = A2[j * W2 + i]; }
        for (const o of nv.px.o || []) { const m = meioPeca(o); if (!m || !meu(m[0] + xx, m[1] + yy)) continue; const n = o.slice(); PixelMapa.andaPeca(n, xx, yy); M.o.push(n); }
        for (const key of CHAVES) for (const o of nv[key] || []) { const m = meioDe(key, o, c); if (o.prop === 'chegada' || (o.prop && Props.P[o.prop] && Props.P[o.prop].marca) || !meu(m[0] / c + xx, m[1] / c + yy)) continue; Gerador.deslocar(o, xx * c, yy * c); M.sc[key].push(o); }
        await respira();
      }
    }
    const sc = M.sc, focos = new Map(), rios = [], ruas = [], O = RegiaoObras, risc = (P.ri || []).map((r, i) => [r, i]);
    // a cena de onde a região parte, com o que chega nas bordas dela
    if (origem && PixelMapa.valido(origem.px)) {
      await diz('A cena de onde tudo começa', feito / total);
      const nv = JSON.parse(JSON.stringify(origem)), [X, Y] = centro(P, P.ini), x = clamp(X, nv.cols / 2, S - nv.cols / 2), y = clamp(Y, nv.rows / 2, S - nv.rows / 2);
      const F = carimba(M, nv, x, y, [nv.cols / 2, nv.rows / 2, 0, 0], 99, P.seed, true); focos.set('ini', F); const ox = x - nv.cols / 2, oy = y - nv.rows / 2, r = rng(P.seed + 77);
      for (const l of ['n', 's', 'l', 'o']) for (const f of Emenda.bordaDe(origem.px, l)) { const t = (f.t0 + f.t1) / 2 / (origem.px.q || 2), A = l === 'n' ? [ox + t, oy] : l === 's' ? [ox + t, oy + nv.rows] : l === 'o' ? [ox, oy + t] : [ox + nv.cols, oy + t], d = (r() - 0.5) * Q * 1.4, B = l === 'n' ? [A[0] + d, -1] : l === 's' ? [A[0] + d, S + 1] : l === 'o' ? [-1, A[1] + d] : [S + 1, A[1] + d]; if (f.t1 - f.t0 > 12 * 2) continue; (f.c === 1 ? rios : ruas).push([f.c === 1 ? ((f.t1 - f.t0) / 2 > 2.4 ? 'rio' : 'riacho') : ((f.t1 - f.t0) / 2 > 1.4 ? 'estrada' : 'trilha'), curva(A, B, P.seed + t * 31)]); }
    }
    if ((P.al || []).length || (P.ar || []).length || risc.some(([r]) => r.t === 'canion')) await diz('O relevo e a natureza', feito / total); O.relevo(M, P); O.areas(M, Object.assign({}, P, { ar: (P.ar || []).filter(a => a.k !== 'borracha') }));      // (lote 492)
    for (const [t, pts] of rios) via(M, t, pts, P.seed);
    for (const [r, i] of risc) if (O.CORRE.has(r.t)) via(M, r.t, miudo(alisa(r.pts)), P.seed + i);
    // os lugares: onde houver menos água, perto do meio da parte
    for (const p of P.ps) if (p.t === 'l') { await diz('Os lugares: ' + p.no, feito++ / total); const F = await lugar(M, P, p, hora); if (F) focos.set(p.id, F); }
    await diz('As estradas', feito / total);
    for (const [t, pts] of ruas) { via(M, t, pts, P.seed + 3); O.rampas(M, pts, LARG[t]); }
    for (const [r, i] of risc) if (O.CAMINHO.has(r.t)) { const l = miudo(alisa(r.pts)); via(M, r.t, l, P.seed + 40 + i); O.rampas(M, l, LARG[r.t]); }
    for (const [i, [a, b, t]] of (P.li || []).entries()) { const A = focos.get(a) || (a === 'ini' ? centro(P, P.ini) : null), B = focos.get(b) || (b === 'ini' ? centro(P, P.ini) : null); if (A && B) { const l = curva(ponta(A, B), ponta(B, A), P.seed + 60 + i); via(M, t || 'trilha', l, P.seed + 60 + i); O.rampas(M, l, LARG[t] || 1.1); } }
    delete P.tn; for (const [r, i] of risc) if (O.ehLinha(r.t)) O.linha(M, P, r, P.seed + 90 + i); O.areas(M, Object.assign({}, P, { ar: (P.ar || []).filter(a => a.k === 'borracha') })); O.rios(M); fecha(M); const bs = []; for (let y = 0; y < P.n; y++) for (let x = 0; x < P.n; x++) { const b = P.bio[y * P.n + x], u = bs[bs.length - 1]; if (u && u[0] === b && u[2] === y * Q) u[3] += Q; else bs.push([b, x * Q, y * Q, Q, Q]); } sc.px.bios = bs.slice(-40);
    Pixelizar.barracasEmObjeto(sc); delete sc.gerado; P.fo = Object.fromEntries([...focos].map(([k, f]) => [k, f.map(v => Math.round(v * 10) / 10)]));
    if (passo) passo('Pronto', 1); return normalizeScene(sc) || sc;
  }
  // a estrada chega na beira do lugar, do lado de quem vem
  const ponta = (A, B) => { if (A.length < 4) return A; const dx = B[0] - A[0], dy = B[1] - A[1], k = Math.min(A[2] / (Math.abs(dx) || 1e-6), A[3] / (Math.abs(dy) || 1e-6), 1) * 0.92; return [A[0] + dx * k, A[1] + dy * k]; };
  // (lote 492) os lugares que também existem grandes
  const TAMS = { templo: { tamanho: 'recorte' }, ruina: { tamanho: 'recorte' }, torre: { tamanho: 'recorte' }, cidadeRuina: { tamanho: 'recorte' }, cidadeIroma: { tamanho: 'recorte' }, esgotoAberto: { tamanho: 'recorte' }, trincheiras: { tamanho: 'recorte' }, ...Object.fromEntries(['circulo', 'mina', 'bunker', 'naveCaida', 'academiaR', 'soterrada', 'esquecido', 'ruiCapital', 'ruiMurada', 'ruiNiveis', 'ruiPorto'].map(k => [k, { tamanho: 'recorte' }])), santuario: { tamanho: 'medio' }, posto: { tamanho: 'medio' }, ninho: { tamanho: 'medio' }, fossa: { tamanho: 'medio' }, cratera: { tamanho: 'medio' }, tribo: { tamanho: 'media' }, cemiterio: { tamanho: 'medio', mausoleus: 2 }, aldeia: { casas: 8 } };
  async function lugar(M, P, p, hora) {
    const b = P.bio[p.b] || 'floresta', sd = P.seed + p.id * 131 + (p.sd || 0) * 7717; let nv = null, R = 15;
    if (p.k === 'cena') { const o = Store.S.scenes[p.cena]; if (o && PixelMapa.valido(o.px)) nv = JSON.parse(JSON.stringify(o)); if (nv) nv.tokens = nv.tokens.filter(t => !t.owner); } else { const d = LUGARES[p.k]; if (!d) return null; R = d[3]; try { if (d[5]) nv = await RegiaoLugares.compoe(d[5], b, 1 + (sd % 2147483000), hora); else { const [id, op] = d[2](b, p, 1 + (sd % 2147483000)); if (p.tm && TAMS[p.k]) { Object.assign(op, TAMS[p.k]); R = Math.round(R * 1.45); } nv = await avulsa(id, op, 1 + (sd % 2147483000), hora); } } catch (e) { console.error('lugar', p.k, e); } }
    if (!nv) return null; const intei = p.k === 'cena', f = intei ? [nv.cols / 2, nv.rows / 2, 0, 0] : LUGARES[p.k][4] ? [nv.cols / 2, nv.rows / 2, Math.min(R, nv.cols / 2) - 3, Math.min(R, nv.rows / 2) - 3] : foco(nv, p.k), hx = intei ? nv.cols / 2 : Math.min(R, f[2] + 2), hy = intei ? nv.rows / 2 : Math.min(R, f[3] + 2), [X, Y] = centro(P, p.b), ox = P.ox || 0, oy = P.oy || 0, r = rng(sd);
    let m = null, n0 = 1e9; for (let v = 0; v < 26; v++) { const a = Math.max(0, Q / 2 - hx - 1), e = Math.max(0, Q / 2 - hy - 1), x = clamp(X + (v ? (r() - 0.5) * 2 * a : 0) + ox, hx + 1, M.W / M.q - hx - 1), y = clamp(Y + (v ? (r() - 0.5) * 2 * e : 0) + oy, hy + 1, M.H / M.q - hy - 1); let n = v * 0.01; for (let j = Math.floor((y - hy) * M.q); j < (y + hy) * M.q; j += 2) for (let i = Math.floor((x - hx) * M.q); i < (x + hx) * M.q; i += 2) { const k = j * M.W + i; const v = M.ch[k]; if (v === AG || M.prot[k]) n++; else if (M.evita !== undefined && (!NAT.has(v) || (M.evita && i / M.q > M.evita[0] && j / M.q > M.evita[1] && i / M.q < M.evita[2] && j / M.q < M.evita[3]))) n += 2; } if (n < n0) { n0 = n; m = [x, y]; } }
    return carimba(M, nv, m[0], m[1], f, R, sd % 99991, intei);
  }
  // põe um lugar novo num mapa já criado → a cena mudada (uma cópia)
  async function acrescenta(sc, P, p) { const cp = JSON.parse(JSON.stringify(sc)), M = abre(cp), F = await lugar(M, P, p, cp.tone); if (!F) return null; fecha(M); Pixelizar.barracasEmObjeto(cp); (cp.plano.fo = cp.plano.fo || {})[p.id] = F.map(v => Math.round(v * 10) / 10); return cp; }
  return { Q, LUGARES, TAMS, dono, monta, acrescenta, ruido, rng, centro, avulsa, alisa, abre, fecha, meioPeca, meioDe, escala, via, curva, miudo, ponta, lugar };
})();
