/* ---------------------------------------------------------------
   10i6b. A GENTE DA CIDADE (lote 536) — os moradores são tokens de verdade, como qualquer pessoa da mesa: o mestre arrasta, clica e
   lê quem é. Nascem com cada parte da cidade planejada, ou num clique em qualquer mapa com ruas (aba Cena).
     t.pov: 1 — veio daqui (para tirar todos de uma vez, ou fazer todos mudarem de lugar);
     o nome à vista é o que a pessoa parece ser ("Mercador"); o nome dela, o jeito e o segredo ficam nas notas, só do mestre.
   Ninguém anda sozinho: "As pessoas mudam de lugar" leva todos, num passo só (com Desfazer), a outro ponto da rua ali perto.
   --------------------------------------------------------------- */
const Gente = (() => {
  // [o nome à vista, a cor do token]
  const T = { morador: ['Morador', '#7a5a3e'], moradora: ['Moradora', '#8a4f68'], crianca: ['Criança', '#c08a3a'], pobre: ['Mendigo', '#5c5246'], nobre: ['Nobre', '#5a2f7a'], mercador: ['Mercador', '#a0702c'], carga: ['Carregador', '#6d5a48'], guarda: ['Guarda', '#566074'], monge: ['Sacerdote', '#a89868'], sabio: ['Estudioso', '#34508a'], marujo: ['Marujo', '#3f6f8f'], noite: ['Artista da noite', '#a02a48'], tecnico: ['Magitécnico', '#3a6a72'], artesao: ['Artesão', '#8a4a2a'], musico: ['Músico', '#7a3f8f'] };
  // [quantas pessoas por parte da cidade, quem são (repetido: aparece mais)]
  const DE = {
    residencial: [6, ['morador', 'moradora', 'morador', 'moradora', 'crianca', 'carga']], centro: [8, ['morador', 'moradora', 'nobre', 'mercador', 'guarda', 'sabio']], nobre: [5, ['nobre', 'nobre', 'guarda', 'moradora']], pobre: [7, ['pobre', 'morador', 'crianca', 'pobre', 'moradora']], comercial: [8, ['mercador', 'morador', 'moradora', 'carga', 'guarda']], predios: [6, ['morador', 'moradora', 'crianca', 'carga']],
    artesaos: [6, ['artesao', 'artesao', 'carga', 'mercador']], militar: [6, ['guarda', 'guarda', 'guarda', 'carga']], templo: [5, ['monge', 'monge', 'moradora', 'morador']], porto: [7, ['marujo', 'carga', 'marujo', 'mercador']], prisao: [4, ['guarda', 'guarda', 'morador']], luz: [6, ['noite', 'morador', 'marujo', 'noite']], magitec: [5, ['tecnico', 'tecnico', 'sabio']], academico: [6, ['sabio', 'sabio', 'morador', 'moradora']], jardins: [5, ['moradora', 'nobre', 'crianca', 'morador']], cemiterio: [1, ['monge']], ruinas: [1, ['pobre']],
  };
  const quantas = (tipo, vi) => Math.max(1, Math.round((DE[tipo] || DE.residencial)[0] * ({ parado: 0.4, normal: 1, cheio: 1.7 }[vi] || 1)));
  let racas = null, lidas = 0;
  function racasDaMesa(N) { if (racas && Date.now() - lidas < 30000) return racas; lidas = Date.now(); racas = []; try { const d = window.TC && TC.dados && TC.dados.col ? TC.dados.col('documentos').pegar(N.RACAS) : null; if (d && d.dados) racas = N.normRacas(d.dados); } catch (e) { racas = []; } return racas; }
  // uma pessoa: o token, com as notas de quem ela é. x, y: o quadrado; s: a semente
  function pessoa(sc, tipo, x, y, s) {
    const d = T[tipo] || T.morador, N = window.TC && window.TC.npc; let notas = ''; if (N) try { const l = racasDaMesa(N), v = (s % 9973) / 9973, raca = l.length && N.escolherRaca ? N.escolherRaca(l, null, null, () => v) : null, p = N.gerar(Object.assign({ papel: d[0].toLowerCase() }, raca ? { raca } : null), s), ds = N.descricao(p); notas = [p.nome + '. ' + ds.quem + '.', ds.aparencia, ds.jeito, p.motivacao ? 'Quer: ' + p.motivacao : '', p.segredo ? 'Esconde: ' + p.segredo : ''].filter(Boolean).join('\n'); } catch (e) { console.warn('a pessoa', e); }
    const t = newToken(sc, x * sc.cell, y * sc.cell, { name: d[0], color: d[1], bars: [], barVis: 'none', size: 1 }); t.lado = 'Neutro'; t.notes = notas.slice(0, 1200); t.pov = 1; return t;
  }
  /* espalha n pessoas pelas ruas: na beira (o meio fica livre para o grupo), longe umas das outras, algumas em dupla.
     m: { W, H, rua(x, y), r, n, tipos, fixos: [[x, y, tipo], …] (o mercador na barraca) } → [[x, y, tipo], …] */
  function espalha(m) {
    const { W, H, rua, r } = m, out = [], usado = new Set(), k = (x, y) => y * W + x, um = l => l[Math.floor(r() * l.length) % l.length], ok = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && rua(x, y) && !usado.has(k(x, y)), poe = (x, y, t) => { out.push([x, y, t]); usado.add(k(x, y)); };
    for (const [x, y, t] of m.fixos || []) if (ok(x, y)) poe(x, y, t); const beira = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (rua(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !rua(x + a, y + b))) beira.push([x, y]); if (!beira.length) return out;
    for (let n = 0, v = 0; n < m.n && v < m.n * 30; v++) { const [x, y] = um(beira); if (!ok(x, y) || out.some(p => Math.hypot(p[0] - x, p[1] - y) < 6)) continue; poe(x, y, um(m.tipos)); n++; if (n < m.n && r() < 0.3) { const q = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => ok(x + a, y + b)); if (q) { poe(x + q[0], y + q[1], um(m.tipos)); n++; } } }
    return out;
  }
  /* as ruas de uma cena pronta: o chão de rua, sem prédio, objeto nem token em cima */
  const ANDA = new Set('rRpPcetfqO'.split('').map(z => z.charCodeAt(0)));
  function ruasDe(sc, comGente) {
    const px = sc.px, q = px.q || 2, D = PixelMapa.decodar(px), W = px.W, H = px.H, c = sc.cell, occ = new Uint8Array(W * H), tira = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) occ[y * W + x] = 0; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ANDA.has(D[y * q * W * q + x * q]) && ANDA.has(D[(y * q + q - 1) * W * q + x * q + q - 1])) occ[y * W + x] = 1;
    for (const o of px.o) { if (o[0] === 'h') { const d = Math.round(o[3] / 90) % 2 !== 0, w = d ? o[4] : o[5], h2 = d ? o[5] : o[4]; tira(o[1] - w / 2, o[2] - h2 / 2, o[1] + w / 2, o[2] + h2 / 2); } else if (/^[bqAIXk]$/.test(o[0]) && o[0] !== 'k') tira(o[1], o[2], o[3], o[4]); else if (/^[fopeTRakQycV]$/.test(o[0])) { const R = o[0] === 'k' ? 1.2 : typeof o[3] === 'number' && o[0] !== 'a' && o[0] !== 'Q' && o[0] !== 'V' ? o[3] : 0.6; tira(o[1] - R, o[2] - R, o[1] + R, o[2] + R); } }
    for (const t of sc.tokens) if (!(t.prop && /^(saida|chegada|interesse)$/.test(t.prop)) && !(comGente && t.pov)) tira(t.x / c + 0.05, t.y / c + 0.05, t.x / c + (t.fw || t.size || 1) - 0.05, t.y / c + (t.fh || t.size || 1) - 0.05);
    for (const w of sc.walls || []) if (w.k !== 'door') tira(Math.min(w.x1, w.x2) / c - 0.1, Math.min(w.y1, w.y2) / c - 0.1, Math.max(w.x1, w.x2) / c + 0.1, Math.max(w.y1, w.y2) / c + 0.1); return { W, H, occ, rua: (x, y) => x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] === 1 };
  }
  const lista = sc => (sc ? sc.tokens.filter(t => t.pov) : []);
  function povoa() {
    const sc = Store.scene(); if (!isGM() || !sc || !PixelMapa.valido(sc.px)) return; const R = ruasDe(sc), n = R.occ.reduce((a, b) => a + b, 0), L = n < 40 ? [] : espalha({ W: R.W, H: R.H, rua: R.rua, r: Math.random, n: clamp(Math.round(n / 110), 4, 40), tipos: ['morador', 'moradora', 'morador', 'moradora', 'crianca', 'mercador', 'carga', 'guarda'] });
    if (!L.length) { UI.toast('Não achei ruas neste mapa para pôr gente.'); return; } const ts = L.map(([x, y, t]) => pessoa(sc, t, x, y, 1 + Math.floor(Math.random() * 2147480000))); Store.tx('Pôr gente nas ruas', () => ts.forEach(t => Store.add('tokens', t))); UI.toast(ts.length + ' pessoas nas ruas. Quem é cada uma está nas notas do token.', { action: 'Desfazer', run: Tools.undo });
  }
  function tira() { const sc = Store.scene(), l = lista(sc); if (!isGM() || !l.length) return; Store.tx('Tirar a gente das ruas', () => l.forEach(t => Store.del('tokens', t.id))); UI.toast(l.length + ' pessoas saíram do mapa.', { action: 'Desfazer', run: Tools.undo }); }
  // todos mudam de lugar: cada um para um ponto da rua ali perto, por onde dá para ir andando
  function muda() {
    const sc = Store.scene(), l = lista(sc); if (!isGM() || !l.length) return; const R = ruasDe(sc, true), c = sc.cell, usado = new Set(l.map(t => Math.round(t.y / c) * R.W + Math.round(t.x / c))), vai = [];      // (quem fica parado também ocupa o lugar)
    for (const t of l) {
      if (t.name === T.mercador[0] && Math.random() < 0.7) continue; const x0 = Math.round(t.x / c), y0 = Math.round(t.y / c), de = new Map([[y0 * R.W + x0, 0]]), f = [[x0, y0]]; for (let h = 0; h < f.length; h++) { const [x, y] = f[h], d = de.get(y * R.W + x); if (d >= 14) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * R.W + X; if (R.rua(X, Y) && !de.has(k)) { de.set(k, d + 1); f.push([X, Y]); } } }
      const bons = f.filter(([x, y]) => de.get(y * R.W + x) >= 5 && !usado.has(y * R.W + x) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !R.rua(x + a, y + b))); if (!bons.length) continue; const [x, y] = bons[Math.floor(Math.random() * bons.length)]; usado.add(y * R.W + x); vai.push([t.id, x * c, y * c]);
    }
    if (vai.length) Store.tx('As pessoas mudam de lugar', () => vai.forEach(([id, x, y]) => Store.upd('tokens', id, { x, y })));
  }
  return { T, DE, quantas, pessoa, espalha, ruasDe, lista, povoa, tira, muda };
})();
