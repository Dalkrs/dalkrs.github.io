/* ---------------------------------------------------------------
   10i9w4. OS ATAQUES EM CONJUNTO (lote 576): a subaba do Shift + S com os 24 golpes de dupla. Só quem mestra vê e escolhe.
   Os cliques são os de sempre (quem faz, quem ajuda, o alvo ou o lugar). Depois deles o site pergunta o vínculo dos dois, de
   -100 a 100 (se as fichas já têm a relação, ela vem preenchida). O vínculo muda a força e o brilho do golpe; mais nada.
   geo(q): onde cada um vai parar e por onde o desenho passa (q: A, L, B, p em pontos; ra, rl, rb os raios; c o quadrado). É a
   mesma conta para o mapa e para a figurinha do cartão. O desenho de cada um mora em 10i9w5.
   --------------------------------------------------------------- */
const Conjunto = (() => {
  const ABA = 'Ataques em conjunto', M = GolpeEsp.mais, k = GolpeEsp.kit, { T, cen, raio, manda, poe, leva, anda, vo, joga, pousa, marcas, toast, CIN } = k, K = () => Arremesso.kit;
  const GRUPOS = [['Lado a lado', 4], ['Perto e longe', 4], ['Magia e arma', 4], ['Um pelo outro', 4], ['Movimento', 4], ['Quando tudo parece perdido', 4]];
  const ids = GolpeEsp.LISTA.filter(l => l[5] === ABA).map(l => l[0]);
  /* ---- o vínculo ---- */
  const FAIXAS = [[-101, 'Inimigos', 'O golpe sai torto: um atrapalha o outro.'], [-50, 'Desconfiam', 'Falta confiança: o golpe perde força.'], [0, 'Conhecidos', 'O golpe sai do jeito certo.'], [40, 'Parceiros', 'Um já sabe o que o outro vai fazer.'], [80, 'Inseparáveis', 'Os dois se movem como um só.']];
  const nivel = v => { let n = 0; FAIXAS.forEach((f, i) => { if (v > f[0] || (i > 1 && v === f[0])) n = i; }); return n; };
  const forca = (g, v, mais1) => clamp((S[g].dn || 3) + nivel(v) - 2 + (mais1 ? 1 : 0), 1, 5);
  const LEMB = 'tinycats:vinculos', lembra = () => { try { const v = JSON.parse(localStorage.getItem(LEMB) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const chave = (a, b) => [a, b].map(t => t.char || t.id).sort().join('|');
  function guardaV(a, b, v) { try { const l = Object.entries(lembra()).filter(e => e[0] !== chave(a, b)).slice(-79); l.push([chave(a, b), v]); localStorage.setItem(LEMB, JSON.stringify(Object.fromEntries(l))); } catch (e) { /* sem guardar */ } }
  // o que as fichas dizem: [{ de, para, v, rom }] (quem mestra vê também o que está escondido)
  const nasFichas = (a, b) => [[a, b], [b, a]].map(([x, y]) => { const r = x.char && y.char ? Fichas.relacaoDe(x.char, y.char) : null; return r ? { de: tokName(x), para: tokName(y), v: r.v, rom: r.rom } : null; }).filter(Boolean);

  /* ---- a geometria ---- */
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), pt = (o, an, d) => [o[0] + Math.cos(an) * d, o[1] + Math.sin(an) * d], meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const alem = (q, X, r) => pt(q.B, ang(X, q.B), q.rb + r + q.c * 0.7), perto = (q, an, r) => pt(q.B, an, q.rb + r);
  // dois lugares ao lado do alvo, sem um cair em cima do outro
  function doisLados(q) { const a = ang(q.B, q.A); let l = ang(q.B, q.L), d = Math.atan2(Math.sin(l - a), Math.cos(l - a)); const m = Math.min(Math.PI, (q.ra + q.rl) / (q.rb + Math.min(q.ra, q.rl)) * 1.05); if (Math.abs(d) < m) l = a + (d < 0 ? -m : m); return [perto(q, a, q.ra), perto(q, l, q.rl)]; }
  const cruzados = q => { const f1 = alem(q, q.A, q.ra); let f2 = alem(q, q.L, q.rl); if (dist(f1, f2) < q.ra + q.rl) { const an = ang(q.L, q.B) + Math.PI / 2; f2 = pt(f2, an, (q.ra + q.rl) * 1.05); } return [f1, f2]; };
  /* Cada golpe: dn (a força com um vínculo comum), ms (quanto dura), hit (quando acerta), bat (as batidas na tela),
     geo → { P: os pontos do desenho, A, L: onde param, a, l: [começo, duração, jeito, passando por [x, y, chega, sai]] },
     pega(sc, q, N, fora): quem leva; cond: a condição sugerida; voa: quantos quadrados o alvo voa; marca: a cratera */
  const S = {
    cjlaminas: { ms: 1500, hit: 560, bat: [[300, 'som'], [560, 'clarao'], [620, 'treme']], cond: 'sangue', geo: q => { const [f1, f2] = cruzados(q); return { P: [q.A, f1, q.L, f2, q.B], A: f1, L: f2, a: [260, 280], l: [260, 280] }; } },
    cjcostas: { ms: 1700, hit: 700, bat: [[420, 'som'], [700, 'clarao'], [760, 'treme'], [1050, 'treme']], geo: q => { const d = ang(q.A, q.L), f = pt(q.A, d, q.ra + q.rl); return { P: [q.A, f, meio(q.A, f)], A: q.A, L: f, l: [60, 300] }; }, pega: (sc, q, N, f) => { const g = S.cjcostas.geo(q).P[2]; return N(sc, g[0], g[1], (1.6 + q.r * 0.4) * q.c + q.ra, f); } },
    cjbigorna: { ms: 1500, hit: 900, bat: [[350, 'som'], [900, 'clarao'], [920, 'treme'], [1020, 'treme']], geo: q => { const a = ang(q.B, q.A), f = perto(q, a, q.ra), l = perto(q, a + Math.PI, q.rl); return { P: [f, l, q.B], A: f, L: l, l: [0, 340], a: [560, 340, 'pula'] }; }, marca: 1.1 },
    cjrespirar: { ms: 2500, hit: 1900, bat: [[400, 'som'], [700, 'som'], [1000, 'treme'], [1300, 'som'], [1600, 'treme'], [1900, 'clarao'], [1920, 'treme']], voa: 1, geo: q => { const [f, l] = doisLados(q); return { P: [f, l, q.B], A: f, L: l, a: [60, 300], l: [360, 300] }; } },
    cjcaminho: { ms: 1500, hit: 800, bat: [[620, 'som'], [800, 'clarao'], [820, 'treme']], geo: q => { const f = pt(q.A, ang(q.A, q.B), Math.min(dist(q.A, q.B) * 0.45, q.c * 2.5 + q.ra)); return { P: [q.A, f, q.B], A: q.A, L: f, l: [0, 380] }; } },
    cjchuva: { ms: 2400, hit: 1500, bat: [[900, 'som'], [1100, 'treme'], [1300, 'som'], [1500, 'clarao'], [1520, 'treme'], [1700, 'treme']], geo: q => ({ P: [q.L, q.p, q.A], A: q.A, L: q.p, l: [0, 620] }), pega: (sc, q, N, f) => K().naLinha(sc, q.L[0], q.L[1], q.p[0], q.p[1], q.c * (0.5 + q.r * 0.2), f), marcas: q => [0.3, 0.6, 0.9].map(u => ['cratera', q.L[0] + (q.p[0] - q.L[0]) * u, q.L[1] + (q.p[1] - q.L[1]) * u, q.c * 0.6]) },
    cjricochete: { ms: 1400, hit: 760, bat: [[420, 'som'], [760, 'clarao'], [780, 'treme']], geo: q => ({ P: [q.A, pt(q.L, ang(q.L, q.B), q.rl), q.B], A: q.A, L: q.L }) },
    cjunico: { ms: 1900, hit: 1150, dn: 4, bat: [[1150, 'clarao'], [1160, 'treme']], geo: q => ({ P: [q.A, q.L, q.B], A: q.A, L: q.L }) },
    cjemprestada: { el: 1, ms: 1900, hit: 1150, bat: [[500, 'som'], [1150, 'clarao'], [1170, 'treme']], geo: q => { const f = alem(q, q.A, q.ra); return { P: [q.A, f, q.L, q.B], A: f, L: q.L, a: [880, 300] }; }, marca: 0.9 },
    cjcristal: { ms: 2000, hit: 1200, cor: '#9fe0ff', bat: [[500, 'som'], [1200, 'clarao'], [1210, 'treme']], cond: 'gelo', geo: q => { const f = perto(q, ang(q.B, q.A), q.ra); return { P: [q.A, f, q.L, q.B], A: f, L: q.L, a: [860, 320] }; }, pega: (sc, q, N, f) => { const b = T(q.b), l = N(sc, q.B[0], q.B[1], (1.2 + q.r * 0.4) * q.c + q.rb, f); return b && !l.includes(b) && !Previa.escapou(b.id) ? [b].concat(l) : l; }, nota: (t, q) => (t.id === q.b ? 'estava congelado' : 'os estilhaços') },
    cjpararaios: { el: 1, ms: 1900, hit: 820, bat: [[300, 'som'], [820, 'clarao'], [840, 'treme'], [1000, 'treme']], geo: q => ({ P: [q.A, q.L], A: q.A, L: q.L }), pega: (sc, q, N, f) => N(sc, q.A[0], q.A[1], (1 + q.r * 0.7) * q.c + q.ra, f), marca: 1.2, onde: 'A' },
    cjelementos: { ms: 100, hit: 0, geo: q => ({ P: [q.A, q.L, q.p], A: q.A, L: q.L }) },
    cjnaovez: { ms: 1700, hit: 1050, bat: [[420, 'som'], [440, 'treme'], [1050, 'clarao'], [1070, 'treme']], voa: 1, geo: q => { const d = ang(q.L, q.B), D = dist(q.L, q.B), f = pt(q.L, d, Math.min(D * 0.5, q.rl + q.ra)), l = perto(q, d + Math.PI + 0.9, q.rl); return { P: [f, l, q.B, q.L], A: f, L: l, a: [0, 300], l: [720, 330] }; } },
    cjescudo: { ms: 1800, hit: 1150, bat: [[520, 'som'], [1150, 'clarao'], [1170, 'treme']], geo: q => { const d = ang(q.L, q.B), l = perto(q, d + Math.PI, q.rl + q.c * 0.3), tras = pt(l, d + Math.PI, q.rl + q.ra), f = alem(q, q.L, q.ra); return { P: [tras, f, l, q.B], A: f, L: l, l: [0, 520], a: [60, 1120, 'pula', [tras[0], tras[1], 0.45, 0.66]] }; } },
    cjlevanta: { ms: 1700, hit: 420, voa: 2, bat: [[420, 'clarao'], [430, 'treme'], [1000, 'som']], geo: q => { const f = perto(q, ang(q.B, q.A), q.ra); return { P: [q.A, f, q.L, q.B], A: f, L: q.L, a: [120, 300] }; }, fim: q => { const l = T(q.al); if (l && (l.conds || []).includes('caido')) Store.tx('Levanta!', () => Store.upd('tokens', l.id, { conds: l.conds.filter(z => z !== 'caido') })); } },
    cjdor: { ms: 1600, hit: 0, bat: [[700, 'clarao']], geo: q => ({ P: [q.A, q.L], A: q.A, L: q.L }) },
    cjimpulso: { ms: 1700, hit: 1050, voa: 2, bat: [[420, 'som'], [1050, 'clarao'], [1070, 'treme']], geo: q => { const f = perto(q, ang(q.B, q.A), q.rl), m = pt(q.A, ang(q.A, q.L), q.ra + q.rl); return { P: [q.A, f, m, q.B], A: q.A, L: f, l: [0, 1050, 'reto', [m[0], m[1], 0.35, 0.62]] }; }, marca: 1 },
    cjtroca: { ms: 1700, hit: 950, bat: [[300, 'som'], [420, 'clarao'], [950, 'clarao'], [970, 'treme']], geo: q => ({ P: [q.A, q.L, q.B], A: q.L, L: q.A, a: [240, 200], l: [240, 200] }) },
    cjarrastao: { ms: 1600, hit: 700, dn: 2, bat: [[240, 'som'], [700, 'treme'], [1000, 'treme']], geo: q => { const m = meio(q.A, q.L), d = [q.p[0] - m[0], q.p[1] - m[1]], f = [q.A[0] + d[0], q.A[1] + d[1]], l = [q.L[0] + d[0], q.L[1] + d[1]]; return { P: [q.A, f, q.L, l], A: f, L: l, a: [150, 850], l: [150, 850] }; },
      pega: (sc, q, N, f) => { const G = S.cjarrastao.geo(q), w = [q.L[0] - q.A[0], q.L[1] - q.A[1]], d = [G.A[0] - q.A[0], G.A[1] - q.A[1]], D = d[0] * w[1] - d[1] * w[0], R = Math.hypot(...d) + Math.hypot(...w) + q.c, l = N(sc, (q.A[0] + G.L[0]) / 2, (q.A[1] + G.L[1]) / 2, R, f); if (Math.abs(D) < q.c * q.c) return K().naLinha(sc, q.A[0], q.A[1], G.A[0], G.A[1], q.c * 0.6, f); return l.filter(t => { const [x, y] = cen(t), e = [x - q.A[0], y - q.A[1]], u = (e[0] * w[1] - e[1] * w[0]) / D, v = (d[0] * e[1] - d[1] * e[0]) / D; return u > -0.05 && u < 1.1 && v > -0.02 && v < 1.02; }); } },
    cjqueda: { ms: 1900, hit: 1200, dn: 4, bat: [[420, 'som'], [1200, 'clarao'], [1210, 'treme'], [1330, 'treme']], geo: q => { const f = perto(q, ang(q.B, q.L), q.rl), m = pt(q.A, ang(q.A, q.L), q.ra + q.rl); return { P: [q.A, f, m, q.B], A: q.A, L: f, l: [0, 1200, 'pula', [m[0], m[1], 0.3, 0.38]] }; }, pega: (sc, q, N, f) => N(sc, q.B[0], q.B[1], (0.8 + q.r * 0.3) * q.c + q.rb, f), nota: (t, q) => (t.id === q.b ? '' : 'estava perto da cratera'), marca: 1.8 },
    cjlembra: { ms: 2400, hit: 1750, lemb: 1, bat: [[1450, 'som'], [1750, 'clarao'], [1770, 'treme']], geo: q => { const [f1, f2] = cruzados(q); return { P: [q.A, f1, q.L, f2, q.B], A: f1, L: f2, a: [1450, 280], l: [1500, 280] }; } },
    cjarma: { ms: 2100, hit: 1400, dn: 4, cond: 'sangue', bat: [[500, 'som'], [1400, 'clarao'], [1420, 'treme'], [1560, 'treme']], geo: q => { const m = pt(q.L, ang(q.L, q.A), q.rl + q.ra), f = alem(q, q.L, q.ra); return { P: [q.A, f, m, q.B, q.L], A: f, L: q.L, a: [0, 1380, 'reto', [m[0], m[1], 0.3, 0.72]] }; } },
    cjfim: { ms: 2800, hit: 1650, dn: 5, voa: 3, bat: [[0, 'som'], [700, 'treme'], [1650, 'clarao'], [1660, 'treme'], [1800, 'treme'], [1960, 'treme']], geo: q => { const [f, l] = doisLados(q); return { P: [q.A, f, q.L, l, q.B], A: f, L: l, a: [1350, 300], l: [1350, 300] }; }, marca: 2.2, fim: q => Store.tx('Os dois ficam exaustos', () => { for (const i of [q.a, q.al]) { const t = T(i); if (t && !(t.conds || []).includes('exausto')) Store.upd('tokens', i, { conds: (t.conds || []).concat('exausto') }); } }) },
    cjnome: { ms: 2500, hit: 1500, dn: 4, bat: [[300, 'som'], [1500, 'clarao'], [1520, 'treme']], geo: q => { const f = alem(q, q.A, q.ra); return { P: [q.A, f, q.L, q.B], A: f, L: q.L, a: [1200, 300] }; }, marca: 1.3 },
  };
  const num = v => typeof v === 'number' && isFinite(v), usa = (g, c) => (GolpeEsp.LISTA.find(l => l[0] === g) || [0, 0, 0, 0, []])[4].includes(c);
  function q0(pl) { const sc = Store.scene(), a = T(pl.a), l = T(pl.al), b = T(pl.b); if (!a || !l) return null; return { a: a.id, al: l.id, b: b ? b.id : '', A: cen(a).slice(0, 2), L: cen(l).slice(0, 2), B: b ? cen(b).slice(0, 2) : null, p: num(pl.x) ? [pl.x, pl.y] : null, ra: raio(a), rl: raio(l), rb: b ? raio(b) : 0, c: sc.cell, r: clamp(Number(pl.r) || 3, 2, 5) }; }
  function quem(pl, q) { const g = S[pl.g]; q = q || q0(pl); if (!g || !q || pl.g === 'cjdor' || pl.g === 'cjelementos') return []; if (g.pega) return g.pega(Store.scene(), q, K().noCirculo, [q.a, q.al]); const b = T(pl.b); return b && !Previa.escapou(b.id) ? [b] : []; }
  // não atravessa parede: do alvo (ou de onde saiu) até o lugar
  const ate = (de, f) => { const o = K().atePara(Store.scene(), de[0], de[1], f[0], f[1]); return [o.x, o.y]; };

  function fazer(o) {
    const { pl } = o, g = pl.g, s = S[g], q = q0(pl); if (!q || (usa(g, 'b') && (!q.B || q.al === q.b))) return 0; const v = clamp(Math.round(Number(pl.vin) || 0), -100, 100), n = nivel(v), dn = forca(g, v, pl.lem), sc = o.sc, cena = Store.S.current, E = CIN, a = T(q.a), l = T(q.al), cor = s.cor && !pl.corSua ? s.cor : o.cor, nome = pl.nm || o.nome, dep = (ms, fn) => setTimeout(() => { if (Store.S.current === cena) fn(); }, ms);
    const G = s.geo(q), perAlvo = f => f && q.B && usa(g, 'b') && !/^cj(caminho|naovez|imp)/.test(g); if (G.a) { const f = ate(perAlvo(1) ? q.B : q.A, G.A); G.P = G.P.map(z => (z === G.A ? f : z)); G.A = f; } if (G.l) { const f = ate(perAlvo(1) ? q.B : g === 'cjnaovez' ? q.B : q.L, G.L); G.P = G.P.map(z => (z === G.L ? f : z)); G.L = f; }
    manda({ g, a: q.a, al: q.al, b: q.b, nm: nome, c: cor, c2: pl.c2 || o.base.c2, cin: true, n, r: q.r, ms: s.ms, pts: G.P.map(z => z.map(Math.round)), bat: s.bat });
    const corre = (t, de, f, w) => { if (w) anda(t, f[0], f[1], vo(de[0], de[1], w[2] || 'reto', E + w[0] + w[1], Object.assign({ e: E + w[0] }, w[3] ? { m: w[3] } : null))); };
    if (G.a || G.l) Store.tx(nome, () => { corre(a, q.A, G.A, G.a); corre(l, q.L, G.L, G.l); });
    if (g === 'cjdor') { dep(E + 700, () => { const tn = Store.scene().turn; poe(nome, { id: uid('gp'), k: 'dor', a: q.a, b: q.al, p: 0, n, lado: 'b', c: cor, c2: '#ff7ac8', nm: pl.nm, ate: tn.on ? (tn.round || 1) + 2 : 0 }); }); return E + s.ms; }
    dep(E + s.hit, () => {
      const b = T(q.b), alvos = quem(pl, q).filter(t => !(pl.disp && pl.disp.fora.includes(t.id)));
      // (quem andou junto com o golpe: a conta é a de antes)
      const org = G.A, mc = s.marca ? [['cratera', ...(s.onde === 'A' ? q.A : q.B), q.c * s.marca]] : s.marcas ? s.marcas(q) : []; if (mc.length) marcas(mc, 'O ataque em conjunto marca o chão');
      if (s.voa && n > 0 && b && alvos.includes(b)) { const f = joga(b, ...(g === 'cjrespirar' || g === 'cjfim' ? meio(G.A, G.L) : g === 'cjnaovez' ? G.L : org), s.voa, 0); dep(f.ms, () => pousa(b, f)); }
      if (s.fim) dep(600, () => s.fim(q));
      if (!alvos.length) { toast(b ? `${tokName(b)} escapou.` : 'Não havia ninguém no caminho.'); return; }
      const quemSao = `${tokName(a)} e ${tokName(l)}`; leva(nome, q.a, dn, alvos, Object.fromEntries(alvos.map(t => [t.id, [quemSao, `vínculo ${v}`, s.nota ? s.nota(t, q) : ''].filter(Boolean).join(' · ')])), s.cond || undefined, { org });
    });
    return E + s.ms;
  }

  /* ---- a pergunta do vínculo ---- */
  function pergunta(m) {
    const a = T(m.a), l = T(m.al); if (!a || !l) return; const g = m.g, L = GolpeEsp.LISTA.find(x => x[0] === g), s = S[g], fs = nasFichas(a, l), ant = lembra()[chave(a, l)], op = { v: fs.length ? Math.round(fs.reduce((t, f) => t + f.v, 0) / fs.length) : num(ant) ? ant : 0, lem: false, el: ELEMENTOS[m.el] ? m.el : 'fogo' }, corpo = h('div', { class: 'cj2', id: 'cj2' });
    const nu = h('b', { class: 'cj2-n', id: 'cj2-n' }), fx = h('b', { id: 'cj2-fx' }), tx = h('p', { class: 'cj2-tx', id: 'cj2-tx' }), fo = h('div', { class: 'cj2-fo', id: 'cj2-fo', role: 'img' }), rg = h('input', { type: 'range', id: 'cj2-v', min: -100, max: 100, step: 5, 'aria-label': 'O vínculo, de -100 a 100', oninput: e => { op.v = Number(e.target.value); pinta(); } });
    const bts = [-100, -50, 0, 50, 100].map(v => h('button', { type: 'button', class: 'cj2-b', 'data-v': v, text: String(v), onclick: () => { op.v = v; pinta(); } }));
    function pinta() {
      const n = nivel(op.v), d = forca(g, op.v, op.lem); nu.textContent = String(op.v); nu.dataset.n = n; fx.textContent = FAIXAS[n][1]; tx.textContent = FAIXAS[n][2]; if (Number(rg.value) !== op.v) rg.value = op.v; rg.style.setProperty('--q', (op.v + 100) / 2 + '%'); rg.dataset.n = n;
      fo.setAttribute('aria-label', `Força ${d} de 5`); fo.replaceChildren(h('span', { text: 'Força do golpe' }), ...[1, 2, 3, 4, 5].map(i => h('i', { class: i <= d ? 'on' : '' })), h('b', { text: `${d} de 5` })); for (const b of bts) b.setAttribute('aria-pressed', String(Number(b.dataset.v) === op.v));
    }
    corpo.append(...[
      h('div', { class: 'cj2-par' }, UI.kit.tokenAvatar(a, 74), h('div', {}, h('b', { text: `${tokName(a)} e ${tokName(l)}` }), h('p', { text: L[2] })), UI.kit.tokenAvatar(l, 74)),
      h('p', { class: 'cj2-q', text: 'Qual é o vínculo dos dois?' }),
      fs.length ? h('div', { class: 'cj2-fi', id: 'cj2-fi' }, h('span', { text: 'Nas fichas:' }), fs.map(f => h('button', { type: 'button', class: 'cj2-b', title: 'Usar este número', onclick: () => { op.v = f.v; pinta(); } }, `${f.de} por ${f.para}: ${f.v}`, f.rom != null && f.rom !== 0 ? h('em', { text: `coração ${f.rom}` }) : null))) : h('p', { class: 'cj2-tx', text: num(ant) ? 'O número da última vez já está aqui.' : 'Não há relação escrita nas fichas. Escolha o número.' }),
      h('div', { class: 'cj2-l' }, nu, h('div', { class: 'cj2-r' }, fx, tx)), rg, h('div', { class: 'cj2-bs' }, bts),
      s.lemb ? h('div', { class: 'cj2-lem' }, h('p', { class: 'cj2-q', text: 'Peça uma lembrança dos dois. Contaram?' }), UI.kit.seg('cj2-lem', 'n', [['n', 'Ainda não'], ['s', 'Contaram: mais 1 de força']], v => { op.lem = v === 's'; pinta(); })) : '',
      s.el ? h('div', { class: 'cj2-lem' }, h('p', { class: 'cj2-q', text: 'Qual é o elemento?' }), h('select', { class: 'in', id: 'cj2-el', onchange: e => { op.el = e.target.value; } }, Object.entries(ELEMENTOS).map(([id, e]) => h('option', { value: id, selected: op.el === id }, e[0])))) : '',
      g === 'cjelementos' ? '' : fo].filter(Boolean));
    pinta();
    UI.modal({ title: m.nm || L[1], wide: true, cls: 'arr-modal cj2-modal', body: corpo, actions: [{ label: 'Cancelar' }, { label: g === 'cjelementos' ? 'Escolher os elementos' : 'Fazer o ataque', kind: 'primary', run: () => {
      guardaV(a, l, op.v); const pl = Object.assign({}, m, { vin: op.v, lem: op.lem, cin: true }); if (s.el) { pl.el = op.el; pl.c = ELEMENTOS[op.el][1]; }
      if (g === 'cjelementos') return GolpeEsp.decide(Object.assign(pl, { g: 'uniao', nm: m.nm || L[1], r: clamp(1 + nivel(op.v), 2, 5) })); GolpeEsp.decide(pl); } }] });
  }

  /* ---- os cartões: a figurinha é o próprio desenho do golpe, parado na hora boa ---- */
  const figs = new Map();
  function figura(g) {
    if (figs.has(g)) { const o = figs.get(g), c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); c.className = 'cj2-fig'; return c; }
    const W = 104, H = 60, c = 16, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#1c2130'; x.fillRect(0, 0, W, H); for (let j = 0; j < H; j += 10) for (let i = (j / 10 % 2) * 10; i < W; i += 20) { x.fillStyle = '#222838'; x.fillRect(i, j, 10, 10); }
    const q = Object.assign({ A: [24, 18], L: [24, 44], B: [76, 31], p: [84, 30], ra: 7, rl: 7, rb: 8, c, r: 3 }, FIG[g]), s = S[g], G = s.geo(q), n = g === 'cjelementos' ? 'cjfig' : g, T0 = TEMPO[g] || s.hit + 300;
    const bo = (z, r, cor) => { x.globalAlpha = 1; x.fillStyle = '#0c0e16'; x.beginPath(); x.arc(z[0], z[1], r, 0, TAU); x.fill(); x.fillStyle = cor; x.beginPath(); x.arc(z[0], z[1], r - 1.6, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(z[0] - 3, z[1] - 4, 2, 2); };
    const em = (z, f, w) => (!w ? z : T0 >= w[0] + w[1] ? f : w[3] ? [w[3][0], w[3][1]] : T0 <= w[0] ? z : [z[0] + (f[0] - z[0]) * (T0 - w[0]) / w[1], z[1] + (f[1] - z[1]) * (T0 - w[0]) / w[1]]);
    if (usa(g, 'b')) bo(q.B, 8, '#c8463c'); else if (g !== 'cjdor') for (const z of ALVOS[g] || []) bo(z, 6, '#c8463c'); bo(em(q.A, G.A, G.a), 7, '#4f8fe0'); bo(em(q.L, G.L, G.l), 7, '#e6ab4f');
    try { GolpeArteMais.passa[n](x, { s: { g, n: 3, r: 2, c: s.cor || '#7fd4ff', c2: '#ffcf6a', seed: 3.3, ms: 9999 }, T0, P: G.P, c, t: 1.3 }); } catch (e) { console.warn(e); } x.globalAlpha = 1;
    // tudo em pontos inteiros: sem meio-tom
    const d = x.getImageData(0, 0, W, H); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); figs.set(g, cv); return figura(g);
  }
  const FIG = { cjcostas: { A: [45, 30], L: [59, 30] }, cjchuva: { L: [14, 40], p: [92, 40], A: [20, 12] }, cjricochete: { A: [14, 48], L: [48, 12], B: [88, 42] }, cjpararaios: { A: [52, 36], L: [12, 14] }, cjdor: { A: [30, 32], L: [74, 32] }, cjarrastao: { A: [16, 12], L: [16, 48], p: [70, 30] }, cjelementos: { A: [14, 14], L: [14, 46], p: [66, 30] }, cjnaovez: { A: [34, 10], L: [22, 32], B: [76, 32] }, cjlevanta: { A: [20, 14], L: [40, 46], B: [60, 26] } };
  const TEMPO = { cjcostas: 760, cjrespirar: 1740, cjcaminho: 720, cjchuva: 1320, cjricochete: 700, cjunico: 1100, cjpararaios: 1080, cjelementos: 900, cjnaovez: 440, cjescudo: 560, cjlevanta: 1100, cjdor: 800, cjimpulso: 800, cjtroca: 420, cjarrastao: 620, cjlembra: 1100, cjfim: 2100, cjlaminas: 790, cjemprestada: 1060, cjcristal: 1520, cjarma: 920, cjnome: 1000, cjqueda: 1560, cjbigorna: 840 }, ALVOS = { cjcostas: [[24, 14], [82, 46], [84, 16]], cjchuva: [[44, 40], [70, 38]], cjpararaios: [[80, 20], [84, 48], [28, 50]], cjelementos: [[74, 22], [60, 42]], cjarrastao: [[62, 22], [64, 42]] };
  function cartas(escolhe) {
    const out = []; let i = 0; for (const [n, q] of GRUPOS) { const l = ids.slice(i, i += q).map(id => GolpeEsp.LISTA.find(x => x[0] === id)); out.push(h('div', { class: 'cj2-g' }, h('h3', { text: n }), h('div', { class: 'cj2-gs' }, l.map(([id, nm, d]) => h('button', { type: 'button', class: 'cm-card cj2-c', 'data-ge': id, onclick: () => escolhe(id) }, figura(id), h('b', { text: nm }), h('small', { text: d })))))); } return out;
  }

  /* ---- a dor dividida: o elo fica no mapa até a rodada acabar; a faixa de baixo lembra da conta ---- */
  const dores = sc => ((sc && sc.gps) || []).filter(g => g.k === 'dor' && T(g.a) && T(g.b)), solta = id => Store.tx('A dor dividida acaba', () => { const l = (Store.scene().gps || []).filter(g => g.id !== id); Store.scn({ gps: l.length ? l : null }); });
  { const l0 = M.linhas, v0 = M.vigia; M.linhas = (bt, gm) => l0(bt, gm).concat(dores(Store.scene()).map(g => h('div', { class: 'cj2-dor' }, h('div', { class: 'ge-tit' }, h('b', { text: g.nm || 'Dor Dividida' }), h('span', { text: `O dano em ${tokName(T(g.a))} ou ${tokName(T(g.b))} é dividido: metade para cada um.${g.ate ? ` Vai até a rodada ${g.ate}.` : ''}` })), gm ? h('div', { class: 'ge-bs' }, h('button', { type: 'button', class: 'ge-b fraco', id: 'cj2-solta', text: 'Terminar', onclick: () => solta(g.id) })) : null)));
    M.vigia = e => { v0(e); const sc = Store.scene(); if (!isGM() || !sc || (e && e.undo)) return; for (const g of dores(sc)) if (g.ate && sc.turn.on && (sc.turn.round || 1) >= g.ate) setTimeout(() => { if (dores(Store.scene()).some(x => x.id === g.id)) { solta(g.id); toast('A dor dividida acabou.'); } }, 200); }; }

  M.pega = {}; for (const g of ids) { M.cliques[g] = pergunta; M.fazer[g] = fazer; M.pega[g] = quem; }
  return { ABA, GRUPOS, ids, S, FAIXAS, nivel, forca, nasFichas, pergunta, cartas, figura, quem, dores, q0, _figs: figs };
})();
