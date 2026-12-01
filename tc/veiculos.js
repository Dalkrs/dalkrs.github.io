/* Tiny Cats · os Veículos (lote 233): as contas, sem tela.
   As naves (relíquias do mundo antigo) e as carroças do grupo. Cada veículo é um documento do Mundo (mundo:veic:<id>):
     · o nome, o tipo (nave | carroca), a cor;
     · as barras: a nave tem Combustível e Casco; a carroça, Suprimentos (a comida das montarias) e Estrutura;
       o mestre pode pôr outras. { id, nome, val, max, cor };
     · o movimento no Mapa-múndi: a velocidade (cubos por tempo de marcha, como o grupo), os terrenos que ele atravessa
       com outro custo (ter: { idDoTerreno: cubos }) e o gasto: ligado ou não (gasta), de qual barra (gb) e quanto por
       dia de viagem (gd);
     · o grupo do mapa que está a bordo (grupo: { mapa, g }): o grupo anda na velocidade e nos terrenos do veículo;
     · (lote 234) a planta de dentro, em andares (andares: [{ id, nome, w, h, cel, obj, area }]): a grade de
       quadradinhos (cel: { "x,y": tipo }), os objetos por cima (obj: { "x,y": cama, mesa, baú… }) e a área de cada
       cômodo (area: { "x,y": idDoCômodo }); os cômodos (comodos: [{ id, nome, cor, nota }]); a tripulação (trip) e
       onde cada boneco está (pos: { pc: [x, y, t, andar] }). Os veículos de antes (uma grade só, w/h/cel, e o cômodo
       num quadradinho, x/y) viram o primeiro andar;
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
  /* (lote 234) os objetos da planta, em pixels 8×8 (k preto, w madeira, l madeira clara, m metal, r vermelho, y amarelo,
     g verde, c pano, b azul, o laranja) */
  const OBJS = Object.freeze([
    ['cama', 'Cama', ['........', '.cccccc.', '.cccccc.', '.rrrrrr.', '.rrrrrr.', '.rrrrrr.', '.w....w.', '........']],
    ['rede', 'Rede', ['........', 'w......w', '.c....c.', '..cccc..', '........', '........', '........', '........']],
    ['mesa', 'Mesa', ['........', '........', 'llllllll', 'wwwwwwww', '.w....w.', '.w....w.', '.w....w.', '........']],
    ['cadeira', 'Cadeira', ['..w.....', '..w.....', '..w.....', '..llll..', '..w..w..', '..w..w..', '........', '........']],
    ['bau', 'Baú', ['........', '.wwwwww.', 'wllllllw', 'wyyyyyyw', 'wlllyllw', 'wllllllw', 'wwwwwwww', '........']],
    ['barril', 'Barril', ['..wwww..', '.wllllw.', '.mmmmmm.', '.wllllw.', '.wllllw.', '.mmmmmm.', '.wllllw.', '..wwww..']],
    ['caixa', 'Caixa', ['........', '.wwwwww.', '.wlwwlw.', '.wwllww.', '.wwllww.', '.wlwwlw.', '.wwwwww.', '........']],
    ['timao', 'Timão', ['...w....', '.w.w.w..', '..www...', 'wwwlwww.', '..www...', '.w.w.w..', '...w....', '........']],
    ['canhao', 'Canhão', ['........', '........', '.mmmmmm.', 'kmmmmmmm', '.mmmmmm.', '..w..w..', '.www.www', '........']],
    ['fogareiro', 'Fogareiro', ['...o....', '..oyo...', '..oyyo..', '.mmmmmm.', '.m....m.', '.mmmmmm.', '........', '........']],
    ['lampiao', 'Lampião', ['...k....', '..kkk...', '..yyy...', '.kyoyk..', '..yyy...', '..kkk...', '........', '........']],
    ['escada', 'Escada', ['.w....w.', '.wwwwww.', '.w....w.', '.wwwwww.', '.w....w.', '.wwwwww.', '.w....w.', '........']],
  ]);
  // (lote 235) o desenho de cada tipo de veículo, em pixels (a = a cor do veículo, b = mais escura, w = vidro, k = contorno,
  // r = roda, f = fogo, c = pano, d = pano mais escuro) — a aba Veículos e o ícone no Mapa-múndi usam o mesmo
  const SPRITES = Object.freeze({
    nave: ['.........kkkk.........', '.......kkwwwwkk........', '....kkkaawwaaakkk......', '..kkaaaaaaaaaaaaaakk...', 'kkaaaabbbbbbbbbbaaaakf.',
      'kbbbbbbbbbbbbbbbbbbbkff', '.kkkbbbbbbbbbbbbbkkk.f.', '....kkk.......kkk......'],
    carroca: ['....kkkkkkkkkk....', '...kccccccccccck..', '..kcccdcccdcccck..', '..kccccccccccccck.', '.kbbbbbbbbbbbbbbk.',
      '.kaaaaaaaaaaaaaak.', '.kkkkkkkkkkkkkkkk.', '..krrrk....krrrk..', '..krkrk....krkrk..', '...kkk......kkk...'],
  });
  const COR_OBJ = Object.freeze({ k: '#0b0d14', w: '#7a4a22', l: '#b9824a', m: '#8f9aa8', r: '#c94a3a', y: '#f2c14e', g: '#5fbf8f', c: '#efe3c4', b: '#4f8fe6', o: '#ff9b3d' });
  const CORES_COMODO = Object.freeze(['#e6ab4f', '#6fb7e8', '#7ed36b', '#e07a9b', '#9b7be0', '#5fd0c0', '#f08a4b', '#c8c86a']);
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
  /* ---------- (lote 234) as plantas prontas ---------- */
  const andarVazio = (id, nome, w, h) => ({ id, nome, w, h, cel: {}, obj: {}, area: {} });
  // a sala: parede em volta e piso dentro (de x0,y0 a x1,y1, os dois cantos incluídos)
  function sala(an, x0, y0, x1, y1, comodo) {
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
      if (x < 0 || y < 0 || x >= an.w || y >= an.h) continue;
      const k = x + ',' + y, borda = x === ax || x === bx || y === ay || y === by;
      if (borda) { if (an.cel[k] !== 'porta' && an.cel[k] !== 'janela') an.cel[k] = 'parede'; delete an.obj[k]; delete an.area[k]; }
      else { an.cel[k] = 'piso'; if (comodo) an.area[k] = comodo; }
    }
    return an;
  }
  // o balde: pinta a área contínua do mesmo tipo (de quadradinhos ou de vazio) a partir de x, y
  function balde(an, x, y, tipo) {
    const k0 = x + ',' + y, de = an.cel[k0] || null, para = tipo === 'vazio' ? null : tipo;
    if (de === para) return an;
    const fila = [[x, y]], visto = new Set([k0]);
    while (fila.length) {
      const [cx, cy] = fila.shift(), k = cx + ',' + cy;
      if (para) an.cel[k] = para; else { delete an.cel[k]; delete an.obj[k]; delete an.area[k]; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, nk = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= an.w || ny >= an.h || visto.has(nk) || (an.cel[nk] || null) !== de) continue;
        visto.add(nk); fila.push([nx, ny]);
      }
    }
    return an;
  }
  // a área de um cômodo: pinta as células de piso ligadas a x, y (até as paredes) com o cômodo (ou tira)
  function areaDoComodo(an, x, y, comodo) {
    const k0 = x + ',' + y; if (!an.cel[k0] || an.cel[k0] === 'parede') return an;
    const fila = [[x, y]], visto = new Set([k0]);
    while (fila.length) {
      const [cx, cy] = fila.shift(), k = cx + ',' + cy;
      if (comodo) an.area[k] = comodo; else delete an.area[k];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, nk = nx + ',' + ny, c = an.cel[nk];
        if (nx < 0 || ny < 0 || nx >= an.w || ny >= an.h || visto.has(nk) || !c || c === 'parede' || c === 'porta' || c === 'janela') continue;
        visto.add(nk); fila.push([nx, ny]);
      }
    }
    return an;
  }
  const MODELOS = Object.freeze([['naveP', 'Nave pequena', 'nave'], ['naveG', 'Nave grande (3 andares)', 'nave'], ['carroca', 'Carroça coberta', 'carroca'], ['diligencia', 'Diligência', 'carroca']]);
  // → { andares, comodos }
  function modelo(qual) {
    const obj = (an, x, y, o) => { an.obj[x + ',' + y] = o; };
    if (qual === 'naveG') {
      const cm = [{ id: 'cm1', nome: 'Ponte', cor: CORES_COMODO[1] }, { id: 'cm2', nome: 'Cabines', cor: CORES_COMODO[3] }, { id: 'cm3', nome: 'Refeitório', cor: CORES_COMODO[0] }, { id: 'cm4', nome: 'Porão', cor: CORES_COMODO[2] }, { id: 'cm5', nome: 'Motores', cor: CORES_COMODO[6] }];
      const p = sala(andarVazio('a1', 'Ponte', 22, 10), 13, 2, 20, 7, 'cm1');
      p.cel['20,4'] = 'janela'; p.cel['20,5'] = 'janela'; p.cel['16,2'] = 'janela'; p.cel['16,7'] = 'janela'; p.cel['19,4'] = 'leme';
      obj(p, 18, 4, 'timao'); obj(p, 18, 5, 'cadeira'); obj(p, 15, 3, 'lampiao'); obj(p, 14, 6, 'escada'); obj(p, 15, 6, 'mesa');
      const c = sala(andarVazio('a2', 'Convés', 22, 10), 1, 1, 20, 8);
      sala(c, 1, 1, 8, 4, 'cm2'); sala(c, 1, 5, 8, 8, 'cm2'); sala(c, 8, 1, 20, 8, 'cm3');
      c.cel['8,2'] = 'porta'; c.cel['8,7'] = 'porta'; c.cel['20,4'] = 'janela'; c.cel['12,1'] = 'janela'; c.cel['12,8'] = 'janela';
      obj(c, 2, 2, 'cama'); obj(c, 2, 3, 'cama'); obj(c, 2, 6, 'cama'); obj(c, 2, 7, 'cama'); obj(c, 6, 2, 'bau'); obj(c, 6, 7, 'bau');
      obj(c, 12, 4, 'mesa'); obj(c, 13, 4, 'mesa'); obj(c, 12, 3, 'cadeira'); obj(c, 13, 5, 'cadeira'); obj(c, 17, 2, 'fogareiro'); obj(c, 14, 6, 'escada');
      obj(c, 19, 2, 'canhao'); obj(c, 19, 7, 'canhao'); obj(c, 10, 4, 'lampiao');
      const po = sala(andarVazio('a3', 'Porão', 22, 10), 1, 1, 20, 8, 'cm4');
      sala(po, 1, 1, 6, 8, 'cm5'); po.cel['6,4'] = 'porta'; po.cel['2,3'] = 'motor'; po.cel['2,4'] = 'motor'; po.cel['2,5'] = 'motor'; po.cel['2,6'] = 'motor';
      for (const [x, y] of [[9, 2], [10, 2], [11, 2], [9, 7], [10, 7], [16, 2], [17, 2]]) obj(po, x, y, 'caixa');
      for (const [x, y] of [[12, 7], [13, 7], [18, 7], [19, 7]]) obj(po, x, y, 'barril');
      obj(po, 14, 6, 'escada'); obj(po, 4, 2, 'lampiao');
      return { andares: [p, c, po], comodos: cm };
    }
    if (qual === 'carroca') {
      const an = sala(andarVazio('a1', 'Carroça', 10, 6), 0, 0, 9, 5);
      sala(an, 0, 0, 3, 5, 'cm1'); sala(an, 3, 0, 9, 5, 'cm2'); an.cel['3,2'] = 'porta'; an.cel['3,3'] = 'porta'; an.cel['9,3'] = 'porta';
      obj(an, 1, 2, 'cadeira'); obj(an, 1, 3, 'cadeira'); obj(an, 4, 1, 'caixa'); obj(an, 5, 1, 'caixa'); obj(an, 4, 4, 'barril'); obj(an, 7, 1, 'bau'); obj(an, 7, 4, 'rede'); obj(an, 6, 2, 'lampiao');
      return { andares: [an], comodos: [{ id: 'cm1', nome: 'Boleia', cor: CORES_COMODO[0] }, { id: 'cm2', nome: 'Caçamba', cor: CORES_COMODO[2] }] };
    }
    if (qual === 'diligencia') {
      const an = sala(andarVazio('a1', 'Diligência', 12, 6), 0, 0, 11, 5);
      sala(an, 0, 0, 3, 5, 'cm1'); sala(an, 3, 0, 11, 5, 'cm2'); an.cel['3,2'] = 'porta'; an.cel['7,0'] = 'porta'; an.cel['7,5'] = 'porta'; an.cel['5,0'] = 'janela'; an.cel['9,0'] = 'janela'; an.cel['5,5'] = 'janela'; an.cel['9,5'] = 'janela';
      obj(an, 1, 2, 'cadeira'); obj(an, 1, 3, 'cadeira'); for (const x of [4, 5, 9, 10]) { obj(an, x, 1, 'cadeira'); obj(an, x, 4, 'cadeira'); } obj(an, 7, 2, 'lampiao');
      return { andares: [an], comodos: [{ id: 'cm1', nome: 'Boleia', cor: CORES_COMODO[0] }, { id: 'cm2', nome: 'Cabine', cor: CORES_COMODO[1] }] };
    }
    // a nave pequena
    const an = sala(andarVazio('a1', 'Convés', 16, 8), 0, 0, 15, 7);
    sala(an, 0, 0, 8, 7, 'cm2'); sala(an, 8, 0, 15, 7, 'cm1');
    an.cel['8,3'] = 'porta'; an.cel['8,4'] = 'porta'; an.cel['4,0'] = 'janela'; an.cel['12,0'] = 'janela'; an.cel['15,3'] = 'janela'; an.cel['15,4'] = 'janela'; an.cel['14,3'] = 'leme'; an.cel['1,3'] = 'motor'; an.cel['1,4'] = 'motor';
    obj(an, 13, 3, 'timao'); obj(an, 13, 4, 'cadeira'); obj(an, 10, 1, 'cama'); obj(an, 10, 6, 'cama'); obj(an, 11, 2, 'lampiao');
    obj(an, 3, 1, 'caixa'); obj(an, 4, 1, 'caixa'); obj(an, 3, 6, 'barril'); obj(an, 4, 6, 'barril'); obj(an, 6, 6, 'bau');
    return { andares: [an], comodos: [{ id: 'cm1', nome: 'Cabine', cor: CORES_COMODO[1] }, { id: 'cm2', nome: 'Porão', cor: CORES_COMODO[2] }] };
  }
  function novo(tipo, nome, qual) {
    const t = tipo === 'nave' ? 'nave' : 'carroca', p = padraoDe(t), md = modelo(qual || (t === 'nave' ? 'naveP' : 'carroca'));
    return norm({ id: 'vc' + rnd(), tipo: t, nome: nome || (t === 'nave' ? 'Nave sem nome' : 'Carroça sem nome'), cor: p.cor, vel: p.vel, ter: p.ter,
      gasta: p.gasta, gb: p.gb, gd: p.gd, barras: p.barras, andares: md.andares, comodos: md.comodos });
  }
  /* (lote 234) aumentar ou diminuir a grade de um andar por um lado ('e' esquerda, 'd' direita, 'c' cima, 'b' baixo):
     o que está desenhado acompanha (e o que sai da grade some). Os bonecos desse andar também andam. → o veículo novo */
  function redimensionar(v, andarId, lado, d) {
    const x = norm(v); if (!x) return v;
    const an = x.andares.find(a => a.id === andarId); if (!an) return x;
    const dx = lado === 'e' ? d : 0, dy = lado === 'c' ? d : 0;
    const w = Math.max(3, Math.min(LIM.w, an.w + (lado === 'e' || lado === 'd' ? d : 0))), h = Math.max(3, Math.min(LIM.h, an.h + (lado === 'c' || lado === 'b' ? d : 0)));
    if (w === an.w && h === an.h) return x;
    const mexe = o => { const n = {}; for (const k of Object.keys(o)) { const [a, b] = k.split(',').map(Number), nx = a + dx, ny = b + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) n[nx + ',' + ny] = o[k]; } return n; };
    an.cel = mexe(an.cel); an.obj = mexe(an.obj); an.area = mexe(an.area); an.w = w; an.h = h;
    for (const id of Object.keys(x.pos)) { const p = x.pos[id]; if ((p[3] || x.andares[0].id) === andarId) x.pos[id] = [Math.max(0, Math.min(w - 1, p[0] + dx)), Math.max(0, Math.min(h - 1, p[1] + dy)), p[2], andarId]; }
    return norm(x);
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
      andares: [], comodos: [], trip: [], pos: {}, dia: [] };
    const vistos = new Set();
    for (const b of Array.isArray(x.barras) ? x.barras : []) { const n = normBarra(b); if (n && !vistos.has(n.id) && v.barras.length < LIM.barras) { vistos.add(n.id); v.barras.push(n); } }
    v.gb = v.barras.some(b => b.id === x.gb) ? x.gb : (v.barras[0] ? v.barras[0].id : null);
    if (ehObj(x.ter)) for (const k of Object.keys(x.ter)) if (/^[A-Za-z0-9_-]{1,20}$/.test(k)) { const c = Number(x.ter[k]); if (Number.isFinite(c) && c >= 0) v.ter[k] = Math.min(999, Math.round(c * 10) / 10); }
    // os cômodos: { id, nome, cor, nota } (os de antes tinham x/y: o quadradinho vira o começo da área)
    const velhos = [];
    for (const c of Array.isArray(x.comodos) ? x.comodos : []) {
      if (!ehObj(c) || !idOk(c.id) || v.comodos.length >= LIM.comodos) continue;
      v.comodos.push({ id: c.id, nome: linha(c.nome, 40) || 'Cômodo', cor: corOk(c.cor) || CORES_COMODO[v.comodos.length % CORES_COMODO.length], nota: txt(c.nota, LIM.nota) });
      if (Number.isFinite(+c.x) && Number.isFinite(+c.y)) velhos.push([c.id, +c.x, +c.y]);
    }
    const ids = new Set(v.comodos.map(c => c.id));
    // os andares (um veículo de antes: a grade dele vira o primeiro andar)
    const fonte = Array.isArray(x.andares) && x.andares.length ? x.andares : [{ id: 'a1', nome: tipo === 'nave' ? 'Convés' : 'Carroça', w: x.w || p.w, h: x.h || p.h, cel: x.cel, obj: {}, area: {}, velho: true }];
    for (const a of fonte) {
      if (!ehObj(a) || !idOk(a.id) || v.andares.length >= 6 || v.andares.some(y => y.id === a.id)) continue;
      const an = { id: a.id, nome: linha(a.nome, 30) || 'Andar', w: int(a.w, 3, LIM.w, p.w), h: int(a.h, 3, LIM.h, p.h), cel: {}, obj: {}, area: {} };
      const dentro = k => { const m = /^(\d{1,2}),(\d{1,2})$/.exec(k); return !!m && +m[1] < an.w && +m[2] < an.h; };
      if (ehObj(a.cel)) for (const k of Object.keys(a.cel)) if (dentro(k) && COR_CEL[a.cel[k]]) an.cel[k] = a.cel[k];
      if (ehObj(a.obj)) for (const k of Object.keys(a.obj)) if (dentro(k) && OBJS.some(o => o[0] === a.obj[k])) an.obj[k] = a.obj[k];
      if (ehObj(a.area)) for (const k of Object.keys(a.area)) if (dentro(k) && ids.has(a.area[k])) an.area[k] = a.area[k];
      if (a.velho) for (const [cid, cx, cy] of velhos) areaDoComodo(an, cx, cy, cid);
      v.andares.push(an);
    }
    if (!v.andares.length) v.andares.push({ id: 'a1', nome: 'Convés', w: p.w, h: p.h, cel: {}, obj: {}, area: {} });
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
  // a posição de um boneco: [x, y, quando, andar] (sem andar: o primeiro)
  function posOk(p, v) {
    if (!Array.isArray(p) || p.length < 2) return null;
    const an = (v.andares || []).find(a => a.id === p[3]) || (v.andares || [])[0];
    if (!an) return null;
    const x = int(p[0], 0, an.w - 1, -1), y = int(p[1], 0, an.h - 1, -1);
    return x < 0 || y < 0 ? null : [x, y, int(p[2], 0, 9e15, 0), an.id];
  }

  /* ---------- a planta ---------- */
  const andarDe = (v, id) => (v.andares || []).find(a => a.id === id) || (v.andares || [])[0] || null;
  // dá para ficar num quadradinho? (piso, porta, carga ou leme; um objeto por cima não atrapalha)
  const anda = (v, x, y, andarId) => { const an = andarDe(v, andarId); const c = an && an.cel[x + ',' + y]; return !!c && c !== 'parede' && c !== 'janela' && c !== 'motor'; };
  // o primeiro quadradinho livre (para um boneco que acabou de embarcar), no primeiro andar
  function livre(v, ocupados, andarId) {
    const an = andarDe(v, andarId); if (!an) return [0, 0, 0, null];
    for (let y = 0; y < an.h; y++) for (let x = 0; x < an.w; x++) if (anda(v, x, y, an.id) && !(ocupados || []).some(p => p[0] === x && p[1] === y && (p[3] || an.id) === an.id)) return [x, y, 0, an.id];
    return [0, 0, 0, an.id];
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
    for (const id of v.trip) { if (!out[id]) out[id] = livre(v, ocup); ocup.push(out[id]); }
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

  const api = { SPRITES, OBJS, COR_OBJ, CORES_COMODO, MODELOS, modelo, sala, balde, areaDoComodo, redimensionar, andarDe, LIM, TIPOS, CELS, COR_CEL, padraoDe, novo, norm, posOk, anda, livre, posicoes, barra, mexerBarra, gastar, noGrupo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.TC = raiz.TC || {}; raiz.TC.veiculos = api; }
})(typeof window !== 'undefined' ? window : globalThis);
