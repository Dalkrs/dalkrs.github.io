/* Tiny Cats · os Veículos (lote 233): as contas, sem tela.
   As naves (relíquias do mundo antigo) e as carroças do grupo. Cada veículo é um documento do Mundo (mundo:veic:<id>):
     · o nome, o tipo (nave | carroca), a cor;
     · as barras: a nave tem Combustível e Casco; a carroça, Suprimentos (a comida das montarias) e Estrutura;
       o mestre pode pôr outras. { id, nome, val, max, cor };
     · o movimento no Mapa-múndi: a velocidade (cubos por tempo de marcha, como o grupo), os terrenos que ele atravessa
       com outro custo (ter: { idDoTerreno: cubos }) e o gasto: ligado ou não (gasta), de qual barra (gb) e quanto por
       dia de viagem (gd);
     · o grupo do mapa que está a bordo (grupo: { mapa, g }): o grupo anda na velocidade e nos terrenos do veículo;
     · a planta de dentro: uma grade (w × h) de quadradinhos (cel: { "x,y": tipo }), os cômodos (nomes e anotações num
       quadradinho), a tripulação (os personagens a bordo: trip) e onde cada boneco está (pos: { pc: [x, y, t] });
     · o diário de bordo (dia: [{ t, txt, q }]);
     · escondido dos jogadores (oc).
   Quem joga move o próprio boneco num documento dele (mundo:veicpos:<conta>: { pos: { veic: { pc: [x, y, t] } } }); vale
   a posição mais nova. */
(function (raiz) {
  'use strict';
  const LIM = Object.freeze({ nome: 60, barras: 6, w: 32, h: 24, comodos: 40, nota: 400, dia: 80, txt: 600, trip: 24, val: 99999 });
  const TIPOS = Object.freeze([['nave', 'Nave'], ['carroca', 'Carroça']]);
  // os quadradinhos da planta (o "vazio" não é guardado)
  const CELS = Object.freeze([['piso', 'Piso', '#7a6a55'], ['parede', 'Parede', '#2d2a35'], ['porta', 'Porta', '#c98a3c'], ['janela', 'Janela', '#6fb7e8'],
    ['motor', 'Motor', '#d65b4a'], ['carga', 'Carga', '#8a7a3a'], ['leme', 'Leme', '#5fbf8f']]);
  const COR_CEL = Object.freeze(Object.fromEntries(CELS.map(c => [c[0], c[2]])));
  const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
  const txt = (x, n) => String(x == null ? '' : x).replace(/\r/g, '').trim().slice(0, n);
  const linha = (x, n) => txt(x, n).replace(/\s+/g, ' ');
  const num = (x, lo, hi, d) => { const v = Number(x); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)) : d; };
  const int = (x, lo, hi, d) => { const v = Math.round(Number(x)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const corOk = x => (typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x) ? x.toLowerCase() : null);
  const rnd = () => Math.random().toString(36).slice(2, 10);

  /* o que cada tipo traz de começo: as barras, a velocidade (cubos por tempo; o grupo a pé anda 3), os terrenos e a
     planta (a nave é comprida, com o leme na frente e o motor atrás; a carroça, pequena) */
  function padraoDe(tipo) {
    if (tipo === 'nave') return {
      cor: '#6fb7e8', vel: 9, gasta: false, gb: 'comb', gd: 10,
      barras: [{ id: 'comb', nome: 'Combustível', val: 100, max: 100, cor: '#f2c14e' }, { id: 'casco', nome: 'Casco', val: 60, max: 60, cor: '#e05555' }],
      // a nave voa: montanha, floresta, pântano, neve e deserto custam o mesmo que planície
      ter: { fl: 5, co: 5, mo: 5, pa: 5, de: 5, ne: 5 }, w: 16, h: 8,
    };
    return {
      cor: '#c98a3c', vel: 5, gasta: false, gb: 'sup', gd: 2,
      barras: [{ id: 'sup', nome: 'Suprimentos', val: 20, max: 20, cor: '#7ed36b' }, { id: 'est', nome: 'Estrutura', val: 30, max: 30, cor: '#c98a3c' }],
      // a carroça atola: pântano e montanha custam muito mais
      ter: { pa: 30, mo: 40 }, w: 8, h: 5,
    };
  }
  function plantaPadrao(tipo, w, h) {
    const cel = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const borda = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      cel[x + ',' + y] = borda ? 'parede' : 'piso';
    }
    if (tipo === 'nave') {
      cel[(w - 2) + ',' + Math.floor(h / 2)] = 'leme'; cel['1,' + Math.floor(h / 2)] = 'motor'; cel['1,' + (Math.floor(h / 2) - 1)] = 'motor';
      for (let y = 1; y < h - 1; y++) cel[Math.floor(w / 2) + ',' + y] = y === Math.floor(h / 2) ? 'porta' : 'parede';
      cel[Math.floor(w / 4) + ',0'] = 'janela'; cel[Math.floor(3 * w / 4) + ',0'] = 'janela'; cel['2,' + (h - 2)] = 'carga'; cel['3,' + (h - 2)] = 'carga';
    } else {
      cel['1,1'] = 'carga'; cel['2,1'] = 'carga'; cel[(w - 1) + ',' + Math.floor(h / 2)] = 'porta';
    }
    return cel;
  }
  function novo(tipo, nome) {
    const t = tipo === 'nave' ? 'nave' : 'carroca', p = padraoDe(t);
    return norm({ id: 'vc' + rnd(), tipo: t, nome: nome || (t === 'nave' ? 'Nave sem nome' : 'Carroça sem nome'), cor: p.cor, vel: p.vel, ter: p.ter,
      gasta: p.gasta, gb: p.gb, gd: p.gd, barras: p.barras, w: p.w, h: p.h, cel: plantaPadrao(t, p.w, p.h),
      comodos: t === 'nave' ? [{ id: 'cm1', nome: 'Cabine', x: Math.floor(p.w * 3 / 4), y: 2, nota: '' }, { id: 'cm2', nome: 'Porão', x: 3, y: p.h - 3, nota: '' }] : [{ id: 'cm1', nome: 'Caçamba', x: 3, y: 2, nota: '' }] });
  }

  /* ---------- a forma ---------- */
  function normBarra(b) {
    if (!ehObj(b) || !idOk(b.id)) return null;
    const max = num(b.max, 1, LIM.val, 10);
    return { id: b.id, nome: linha(b.nome, 30) || 'Barra', val: num(b.val, 0, max, max), max, cor: corOk(b.cor) || '#d9a441' };
  }
  function norm(x) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const tipo = x.tipo === 'nave' ? 'nave' : 'carroca', p = padraoDe(tipo);
    const v = { id: x.id, tipo, nome: linha(x.nome, LIM.nome) || (tipo === 'nave' ? 'Nave sem nome' : 'Carroça sem nome'), cor: corOk(x.cor) || p.cor,
      vel: num(x.vel, 0.5, 100, p.vel), gasta: x.gasta === true, gd: num(x.gd, 0, 9999, p.gd), barras: [], ter: {},
      w: int(x.w, 3, LIM.w, p.w), h: int(x.h, 3, LIM.h, p.h), cel: {}, comodos: [], trip: [], pos: {}, dia: [] };
    const vistos = new Set();
    for (const b of Array.isArray(x.barras) ? x.barras : []) { const n = normBarra(b); if (n && !vistos.has(n.id) && v.barras.length < LIM.barras) { vistos.add(n.id); v.barras.push(n); } }
    v.gb = v.barras.some(b => b.id === x.gb) ? x.gb : (v.barras[0] ? v.barras[0].id : null);
    if (ehObj(x.ter)) for (const k of Object.keys(x.ter)) if (/^[A-Za-z0-9_-]{1,20}$/.test(k)) { const c = Number(x.ter[k]); if (Number.isFinite(c) && c >= 0) v.ter[k] = Math.min(999, Math.round(c * 10) / 10); }
    if (ehObj(x.cel)) for (const k of Object.keys(x.cel)) {
      const m = /^(\d{1,2}),(\d{1,2})$/.exec(k);
      if (m && +m[1] < v.w && +m[2] < v.h && COR_CEL[x.cel[k]]) v.cel[k] = x.cel[k];
    }
    for (const c of Array.isArray(x.comodos) ? x.comodos : []) {
      if (!ehObj(c) || !idOk(c.id) || v.comodos.length >= LIM.comodos) continue;
      v.comodos.push({ id: c.id, nome: linha(c.nome, 40) || 'Cômodo', x: int(c.x, 0, v.w - 1, 0), y: int(c.y, 0, v.h - 1, 0), nota: txt(c.nota, LIM.nota) });
    }
    for (const id of Array.isArray(x.trip) ? x.trip : []) if (idOk(id) && !v.trip.includes(id) && v.trip.length < LIM.trip) v.trip.push(id);
    if (ehObj(x.pos)) for (const id of Object.keys(x.pos)) { const p = posOk(x.pos[id], v); if (p && v.trip.includes(id)) v.pos[id] = p; }
    for (const d of Array.isArray(x.dia) ? x.dia : []) {
      if (!ehObj(d) || v.dia.length >= LIM.dia) continue;
      const t = txt(d.txt, LIM.txt); if (!t) continue;
      v.dia.push({ t: int(d.t, 0, 9e15, 0), txt: t, q: linha(d.q, 40) });
    }
    if (ehObj(x.grupo) && idOk(x.grupo.mapa) && idOk(x.grupo.g)) v.grupo = { mapa: x.grupo.mapa, g: x.grupo.g };
    if (x.oc === true) v.oc = true;
    return v;
  }
  function posOk(p, v) {
    if (!Array.isArray(p) || p.length < 2) return null;
    const x = int(p[0], 0, v.w - 1, -1), y = int(p[1], 0, v.h - 1, -1);
    return x < 0 || y < 0 ? null : [x, y, int(p[2], 0, 9e15, 0)];
  }

  /* ---------- a planta ---------- */
  const anda = (v, x, y) => { const c = v.cel[x + ',' + y]; return !!c && c !== 'parede' && c !== 'janela' && c !== 'motor'; };
  // o primeiro quadradinho livre (para um boneco que acabou de embarcar)
  function livre(v, ocupados) {
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) if (anda(v, x, y) && !(ocupados || []).some(p => p[0] === x && p[1] === y)) return [x, y];
    return [0, 0];
  }
  /* onde está cada boneco: a posição mais nova entre a do veículo (o mestre) e a de quem joga (doc do jogador: só os
     personagens dele contam — donoDe(pc) → conta). → { pc: [x, y] } */
  function posicoes(v, docsJog, donoDe) {
    const out = {};
    for (const id of v.trip) out[id] = v.pos[id] ? v.pos[id].slice() : null;
    for (const d of docsJog || []) {
      const conta = d && d.conta, ps = d && ehObj(d.pos) && ehObj(d.pos[v.id]) ? d.pos[v.id] : null;
      if (!ps) continue;
      for (const id of Object.keys(ps)) {
        if (!v.trip.includes(id) || (donoDe && donoDe(id) !== conta)) continue;
        const p = posOk(ps[id], v); if (!p) continue;
        if (!out[id] || (out[id][2] || 0) < p[2]) out[id] = p;
      }
    }
    const ocup = [];
    for (const id of v.trip) { if (!out[id]) out[id] = livre(v, ocup).concat([0]); ocup.push(out[id]); }
    return out;
  }

  /* ---------- as barras e o gasto ---------- */
  const barra = (v, id) => (v ? v.barras.find(b => b.id === id) : null) || null;
  function mexerBarra(v, id, d) {
    const x = norm(v); if (!x) return v;
    const b = barra(x, id); if (!b) return x;
    b.val = num(b.val + Number(d || 0), 0, b.max, b.val);
    return x;
  }
  // a fração do dia de viagem gasta: dias (pode ser 0,3) × o gasto por dia, na barra do gasto. → { v, gastou, acabou }
  function gastar(v, dias) {
    const x = norm(v); if (!x || !x.gasta || !(dias > 0)) return { v: x, gastou: 0, acabou: false };
    const b = barra(x, x.gb); if (!b) return { v: x, gastou: 0, acabou: false };
    const antes = b.val; b.val = num(b.val - x.gd * dias, 0, b.max, b.val);
    return { v: x, gastou: Math.round((antes - b.val) * 10) / 10, acabou: antes > 0 && b.val <= 0, pouco: b.val > 0 && b.val <= b.max * 0.2 && antes > b.max * 0.2 };
  }
  // o que vai para o grupo do mapa: a velocidade, os terrenos e o nome (o Mapa-múndi guarda no grupo)
  const noGrupo = v => ({ id: v.id, nome: v.nome, tipo: v.tipo, pt: v.vel, ter: Object.assign({}, v.ter), gasta: !!v.gasta });

  const api = { LIM, TIPOS, CELS, COR_CEL, padraoDe, plantaPadrao, novo, norm, posOk, anda, livre, posicoes, barra, mexerBarra, gastar, noGrupo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.TC = raiz.TC || {}; raiz.TC.veiculos = api; }
})(typeof window !== 'undefined' ? window : globalThis);
