// Bateria do lote 288 (as Cenas): a análise da lógica das construções (Gerar interior, cidades e vilas).
//   · nenhuma sala sem caminho a pé, nenhuma escada cercada, nenhum móvel alto na janela, nenhuma sala comprida demais.
const { open } = require('./lib');
(async () => { const t = await open({ w: 800, h: 600 }); const r = await t.page.evaluate(() => {
  const I = __tc.Interior, R = {}, ex = {}, total = { interiores: 0, andares: 0, salas: 0, cidades: 0, vilas: 0, predios: 0, casas: 0 };
  const add = (k, tag) => { R[k] = (R[k] || 0) + 1; (ex[k] = ex[k] || []).length < 4 && ex[k].push(tag); };
  const PRIV = new Set(['quarto', 'banheiro', 'alcova', 'alcovaFundos', 'cela', 'cofre', 'despensa', 'sacristia', 'adega', 'laboratorio']);
  const ANDA = /tapete/;
  const celulas = m => { const w = m.fw ? (m.rot % 180 ? m.fh : m.fw) : (m.s || 1), h = m.fw ? (m.rot % 180 ? m.fw : m.fh) : (m.s || 1), out = []; for (let y = Math.floor(m.y + 1e-6); y < Math.ceil(m.y + h - 1e-6); y++) for (let x = Math.floor(m.x + 1e-6); x < Math.ceil(m.x + w - 1e-6); x++) out.push([x, y]); return out; };
  function analisa(pl, tag, terreo) {
    const W = pl.W, H = pl.H, S = pl.salas, dentro = (q, x, y) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
    const salaDe = (x, y) => S.findIndex(q => dentro(q, x, y));
    total.salas += S.length;
    // ocupação dos móveis
    const oc = new Map();
    for (const q of S) for (const m of q.moveis) for (const [x, y] of celulas(m)) {
      if (!dentro(q, x, y)) add('móvel fora da sala (atravessa parede)', tag + ' ' + m.id + ' em ' + q.papel);
      if (ANDA.test(m.id)) continue;
      const k = x + ',' + y; if (oc.has(k) && !m.arranjo) add('dois móveis no mesmo quadrado', tag + ' ' + m.id + '+' + oc.get(k)); oc.set(k, m.id);
    }
    // paredes como bloqueio entre quadrados vizinhos (porta = vão)
    const bloq = new Set();
    for (const w of pl.paredes) { const v = w.x1 === w.x2; const a = v ? Math.min(w.y1, w.y2) : Math.min(w.x1, w.x2), b = v ? Math.max(w.y1, w.y2) : Math.max(w.x1, w.x2);
      for (let s = a; s < b; s++) { const pd = w.porta, aberto = pd && (v ? s >= Math.min(pd.y1, pd.y2) && s < Math.max(pd.y1, pd.y2) : s >= Math.min(pd.x1, pd.x2) && s < Math.max(pd.x1, pd.x2));
        if (aberto) continue; /* (a porta secreta também passa: a base é de propósito) */ if (v) bloq.add((w.x1 - 1) + ',' + s + '|' + w.x1 + ',' + s); else bloq.add(s + ',' + (w.y1 - 1) + '|' + s + ',' + w.y1); } }
    const passa = (x1, y1, x2, y2) => !bloq.has(Math.min(x1, x2) + ',' + Math.min(y1, y2) + '|' + Math.max(x1, x2) + ',' + Math.max(y1, y2));
    const livre = (x, y) => salaDe(x, y) >= 0 && !oc.has(x + ',' + y);
    // da entrada, andando sem passar por móvel
    const e = pl.entra; if (!livre(e[0], e[1])) add('móvel em cima da entrada (ou da chegada da escada)', tag);
    const vis = new Set([e[0] + ',' + e[1]]), fila = [e];
    while (fila.length) { const [x, y] = fila.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x2 = x + dx, y2 = y + dy, k = x2 + ',' + y2; if (vis.has(k) || !livre(x2, y2) || !passa(x, y, x2, y2)) continue; vis.add(k); fila.push([x2, y2]); } }
    S.forEach((q, i) => { let ok2 = false, tot = 0; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { if (livre(x, y)) tot++; if (vis.has(x + ',' + y)) ok2 = true; } if (!ok2) { add('sala onde não se chega a pé (móveis fecham o caminho)', tag + ' ' + q.papel); if (!window.__g1) { const g = []; for (let y = 0; y < H; y++) { let row = ''; for (let x = 0; x < W; x++) row += pl.entra[0] === x && pl.entra[1] === y ? '@' : (pl.escadas || []).some(e2 => e2.x === x && e2.y === y) ? '#' : oc.has(x + ',' + y) ? oc.get(x + ',' + y)[0] : vis.has(x + ',' + y) ? '.' : String(salaDe(x, y)); g.push(row); } window.__g1 = { tag, papel: q.papel, g, par: pl.paredes.map(w => [w.x1, w.y1, w.x2, w.y2, w.porta && [w.porta.x1, w.porta.y1, w.porta.x2, w.porta.y2]]) }; } } if (tot / (q.w * q.h) < 0.35) add('sala abarrotada (menos de 35% do chão livre)', tag + ' ' + q.papel + ' ' + q.w + 'x' + q.h); });
    for (const es of pl.escadas || []) { if (!vis.has(es.x + ',' + es.y) && !es.oculto) add('escada onde não se chega', tag); const i = salaDe(es.x, es.y); if (i >= 0 && terreo && PRIV.has(S[i].papel)) add('escada dentro de sala privada', tag + ' ' + S[i].papel); }
    // tamanho e formato
    for (const q of S) { if (q.w < 2 || q.h < 2) add('sala com 1 quadrado de largura', tag + ' ' + q.papel + ' ' + q.w + 'x' + q.h);
      if (Math.max(q.w, q.h) / Math.min(q.w, q.h) > 3.5 && q.papel !== 'corredor') add('sala comprida demais (parece corredor)', tag + ' ' + q.papel + ' ' + q.w + 'x' + q.h);
      if (!q.moveis.length && !/corredor|deposito|sotao/.test(q.papel)) add('sala vazia (sem móvel)', tag + ' ' + q.papel);
      const ids = q.moveis.map(m => m.id).join(' ');
      if (q.papel === 'quarto' && !/cama/.test(ids)) add('quarto sem cama', tag);
      if (q.papel === 'cozinha' && !/fog|forno|lareira|caldeir/.test(ids)) add('cozinha sem fogão', tag);
      if (q.papel === 'salao' && !/balcao/.test(ids)) add('salão sem balcão', tag);
      if (q.papel === 'banheiro' && !/banh|tina|latrina|bacia/.test(ids)) add('banheiro sem banheira/latrina', tag + ' [' + ids + ']');
    }
    const papeis = S.map(q => q.papel), cont = {}; for (const p of papeis) cont[p] = (cont[p] || 0) + 1;
    for (const k in cont) if (cont[k] > 1 && /cozinha|salao|banheiro|nobre|sala$|loja|forja|nave|despensa/.test(k)) add('papel repetido no mesmo andar', tag + ' ' + k + '×' + cont[k]);
    // portas: num canto (encostada numa parede que chega) ou janela/porta de fora tapada
    const pontas = []; for (const w of pl.paredes) { pontas.push([w.x1, w.y1], [w.x2, w.y2]); }
    const bordaW = [[0, 0], [W, 0], [0, H], [W, H]];
    for (const w of pl.paredes) if (w.porta) { const pd = w.porta, v = pd.x1 === pd.x2; for (const [px, py] of [[pd.x1, pd.y1], [pd.x2, pd.y2]]) { if (pontas.some(([a, b]) => a === px && b === py) && !(px === w.x1 && py === w.y1) && !(px === w.x2 && py === w.y2)) add('porta encostada no encontro de paredes', tag); } }
    if (terreo) { const i0 = salaDe(e[0], e[1]); if (i0 >= 0 && PRIV.has(S[i0].papel)) add('a porta da rua entra numa sala privada', tag + ' ' + S[i0].papel); }
    for (const j of pl.janelas || []) { const v = j.x1 === j.x2, cx = v ? (j.lado === 'o' ? j.x1 : j.x1 - 1) : Math.min(j.x1, j.x2), cy = v ? Math.min(j.y1, j.y2) : (j.lado === 'n' ? j.y1 : j.y1 - 1); const m = oc.get(cx + ',' + cy); if (m && /estante|armario|guarda|lareira|forno|fogao|prateleira/.test(m)) add('móvel alto tapando janela', tag + ' ' + m); }
    S.forEach(q => { const tem = (pl.janelas || []).some(j => { const v = j.x1 === j.x2, cx = v ? (j.lado === 'o' ? j.x1 : j.x1 - 1) : Math.min(j.x1, j.x2), cy = v ? Math.min(j.y1, j.y2) : (j.lado === 'n' ? j.y1 : j.y1 - 1); return dentro(q, cx, cy); }); if (!tem && !/corredor|despensa|adega|cofre|cela|deposito/.test(q.papel)) add('sala sem janela', tag + ' ' + q.papel + ' ' + q.x + ',' + q.y + ' ' + q.w + 'x' + q.h + ' W' + W + 'xH' + H); });
  }
  const TIPOS = ['casa', 'loja', 'taverna', 'ferraria', 'armazem', 'templo', 'senhor', 'quartel', 'apotecario', 'bordel'];
  for (const tipo of TIPOS) for (const [w, h] of [[4, 4], [6, 5], [8, 6], [10, 8], [12, 10], [20, 16]]) for (const lado of ['s', 'l']) for (let seed = 1; seed <= 5; seed++) {
    const tag = tipo + ' ' + w + 'x' + h + ' ' + lado + ' s' + seed;
    let p; try { p = I.gerar({ tipo, w, h, p: lado, seed: seed * 131 + w, andares: seed % 2 ? { cima: 1 } : undefined }); } catch (er) { add('erro ao gerar', tag + ' ' + er.message); continue; }
    total.interiores++; analisa(p, tag, true); for (const a of p.andares || []) { total.andares++; analisa(a, tag + ' nível ' + a.nivel, false); }
  }
  // cidades e vilas
  const distRua = (ruas, x, y) => { let d = 1e9; for (const r of ruas || []) { const hw = r.hw || 1; for (const [a, b] of r.pts || []) d = Math.min(d, Math.hypot(a - x, b - y) - hw); } return d; };
  function fora(p, tag, lista) {
    for (let i = 0; i < lista.length; i++) { const a = lista[i];
      if (a.x < 0 || a.y < 0 || a.x + a.w > p.W || a.y + a.h > p.H) add('prédio saindo do mapa', tag);
      for (let j = i + 1; j < lista.length; j++) { const b = lista[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) add('prédios um em cima do outro', tag + ' ' + a.tipo + '/' + b.tipo); }
      const pd = a.porta; if (!pd) { add('prédio sem porta', tag + ' ' + a.tipo); continue; }
      const mx = (pd.x1 + pd.x2) / 2, my = (pd.y1 + pd.y2) / 2, [dx, dy] = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] }[pd.lado] || [0, 0], fx = mx + dx * 1, fy = my + dy * 1;
      const dr = distRua(p.ruas, fx, fy), pr = p.praca && (p.praca.r != null ? Math.hypot(fx - p.praca.x, fy - p.praca.y) <= p.praca.r + (a.tipo === 'templo' ? 4 : 2) : fx >= p.praca.x - 1 && fx <= p.praca.x + p.praca.w + 1 && fy >= p.praca.y - 1 && fy <= p.praca.y + p.praca.h + 1);
      const pat = (p.patios || []).find(q => a.x >= q.x && a.y >= q.y && a.x + a.w <= q.x + q.w && a.y + a.h <= q.y + q.h);
      if (pat) { const g = pat.portao, gx = (g.x1 + g.x2) / 2, gy = (g.y1 + g.y2) / 2, [ex, ey] = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] }[g.lado]; const dg = distRua(p.ruas, gx + ex, gy + ey); if (dg > 2.5) add('portão do pátio longe da rua', tag + ' ' + a.tipo + ' (' + dg.toFixed(1) + ')'); continue; }
      if (dr > 2.5 && !pr) add('porta que não dá para rua nem praça', tag + ' ' + a.tipo + ' (' + dr.toFixed(1) + ' quadrados da rua)');
      if (lista.some(b => b !== a && fx >= b.x && fx < b.x + b.w && fy >= b.y && fy < b.y + b.h)) add('porta dando na parede de outro prédio', tag + ' ' + a.tipo);
      // em cima da rua
      let emRua = 0; for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) if (distRua(p.ruas, x + 0.5, y + 0.5) < -0.2) emRua++; if (emRua) add('prédio em cima da rua', tag + ' ' + a.tipo + ' (' + emRua + ' quadrados)');
      const ladoRua = ['n', 's', 'o', 'l'].map(l => { const [ex2, ey2] = { n: [a.x + a.w / 2, a.y - 1], s: [a.x + a.w / 2, a.y + a.h + 1], o: [a.x - 1, a.y + a.h / 2], l: [a.x + a.w + 1, a.y + a.h / 2] }[l]; return [l, distRua(p.ruas, ex2, ey2)]; }).sort((u, v) => u[1] - v[1])[0];
      if (ladoRua[1] < 1 && ladoRua[0] !== pd.lado && distRua(p.ruas, fx, fy) > 2 && !pr) add('porta de costas para a rua (a rua está do outro lado)', tag + ' ' + a.tipo);
    }
  }
  for (const tam of ['pequena', 'media', 'grande', 'capital']) for (let seed = 1; seed <= 4; seed++) { const c = __tc.Cidade.gerar({ tam, seed }); total.cidades++; total.predios += c.predios.length; fora(c, 'cidade ' + tam + ' s' + seed, c.predios); }
  for (let seed = 1; seed <= 8; seed++) { const v = __tc.Vila.gerar({ seed }); total.vilas++; total.casas += v.casas.length; fora(v, 'vila s' + seed, v.casas);
    for (const c of v.casas) { const pd = c.porta; if (!pd) continue; const v2 = pd.x1 === pd.x2, ix = v2 ? (pd.lado === 'o' ? pd.x1 : pd.x1 - 1) : Math.min(pd.x1, pd.x2), iy = v2 ? Math.min(pd.y1, pd.y2) : (pd.lado === 'n' ? pd.y1 : pd.y1 - 1);
      for (const m of c.moveis || []) for (const [x, y] of celulas(m)) if (x === ix && y === iy) add('móvel bloqueando a porta da casa (vila)', 'vila s' + seed + ' ' + c.tipo + ' ' + m.id); } }
  return { R, ex, total, g1: window.__g1 };
});
  console.log(JSON.stringify(r.R));
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FALHOU:', m); } };
  for (const k of ['sala onde não se chega a pé (móveis fecham o caminho)', 'escada onde não se chega', 'móvel alto tapando janela', 'sala comprida demais (parece corredor)', 'móvel fora da sala (atravessa parede)', 'dois móveis no mesmo quadrado', 'prédios um em cima do outro', 'prédio em cima da rua', 'porta que não dá para rua nem praça', 'porta de costas para a rua (a rua está do outro lado)']) ok(!r.R[k], k + ': ' + (r.R[k] || 0) + ' ' + JSON.stringify(r.ex[k] || []));
  ok((r.R['portão do pátio longe da rua'] || 0) <= 4, 'portões longe: ' + (r.R['portão do pátio longe da rua'] || 0));
  await t.close(); console.log(fails ? fails + ' FALHARAM' : 'tudo certo'); process.exit(fails ? 1 : 0); })();
