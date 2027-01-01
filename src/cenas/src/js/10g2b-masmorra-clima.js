/* ---------------------------------------------------------------
   10g2b. O CLIMA DA MASMORRA (lote 406) — o que dá medo e aventura no nível gerado, por cima do plano de sempre.
   Antes de pintar (no plano):
   · a sala do chefão: a sala do chefe (ou a maior), com as colunas, o círculo de invocação no meio e dois braseiros;
   · o altar: uma sala com o altar, as velas em volta e o rastro de sangue;
   · a prisão: nas celas (ou numa sala pequena), os grilhões, a jaula e os ossos de quem ficou;
   · o chão contando história, em cada sala: sangue seco, ossos, marcas de garra, entulho do teto, poças, teias;
   · as armadilhas escondidas (só o mestre vê até revelar): placas de pressão e dardos nos corredores e nas portas, um
     fosso com espetos numa sala;
   · os olhos no escuro: um par ou dois nos cantos mais longe da luz (ocultos: o mestre revela quando quiser).
   Depois de pintar (no mapa em pixel):
   · a ponte sobre o abismo: uma sala comprida ganha uma fenda funda no meio (o relevo desce), com uma ponte de tábuas;
   · a sala inundada: o chão de uma sala vira água rasa, com coisas boiando.
   O resto (as faces das paredes, as rachaduras, o musgo, as correntes, as teias dos cantos, a névoa, as gotas e a
   poeira caindo) é o desenho do mapa em pixel de quem é debaixo da terra (px.sub) — 06z.
   --------------------------------------------------------------- */
const MasmorraClima = (() => {
  const FORA = new Set(['entrada', 'descida', 'poco', 'arena']);
  const rnd = seed => { let a = (seed >>> 0) || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const salasBoas = p => (p.salas || []).filter(q => q && q.w >= 3 && q.h >= 3 && !FORA.has(q.papel));
  const area = q => q.w * q.h;
  function temperar(p) {
    if (!p || !Array.isArray(p.salas) || !Array.isArray(p.objetos) || p.tipo === 'arena' || p.clima406) return p;
    p.clima406 = 1;
    const r = rnd((p.seed || 1) * 7 + 406), pick = a => a[Math.floor(r() * a.length) % a.length];
    const ocupado = new Set(p.objetos.map(o => Math.floor(o.x) + ',' + Math.floor(o.y)));
    const poe = (id, x, y, extra) => { const k = Math.floor(x) + ',' + Math.floor(y); if (ocupado.has(k) || !Props.P[id]) return false; ocupado.add(k); p.objetos.push(Object.assign({ id, x, y, s: Props.P[id].size || 1, rot: Math.round(r() * 4) * 90 }, extra || null)); return true; };
    const dentro = (q, m) => [q.x + m + r() * Math.max(0.01, q.w - m * 2 - 1), q.y + m + r() * Math.max(0.01, q.h - m * 2 - 1)];
    const boas = salasBoas(p).sort((a, b) => area(b) - area(a));
    p.especiais = {};
    // a sala do chefão
    let chefe = p.chefeEm ? boas.find(q => p.chefeEm.x >= q.x && p.chefeEm.y >= q.y && p.chefeEm.x < q.x + q.w && p.chefeEm.y < q.y + q.h) : null;
    const M = !!p.mao;      // (lote 570) o que veio do planejador: cada sala fica com o que o mestre escolheu, e as armadilhas são as dele
    if (!chefe && !M) chefe = boas.find(q => q.papel !== 'tesouro' && q.w >= 5 && q.h >= 5) || null;
    if (chefe) {
      p.especiais.chefe = chefe;
      for (const [fx, fy] of [[1, 1], [chefe.w - 2, 1], [1, chefe.h - 2], [chefe.w - 2, chefe.h - 2]]) poe('coluna', chefe.x + fx, chefe.y + fy, { rot: 0 });
      const cx = chefe.x + chefe.w / 2, cy = chefe.y + chefe.h / 2;
      if (!p.chefeEm) poe('circulo', cx - 1, cy - 1, { rot: 0 });
      poe('braseiro', chefe.x + 1, cy - 0.5); poe('braseiro', chefe.x + chefe.w - 2, cy - 0.5);
      poe('ossosChao', cx + 1.5, cy + 1); poe('sangue', cx - 2, cy + 1.2);
    }
    const resto = boas.filter(q => q !== chefe);
    // o altar
    const altarQ = resto.find(q => /altar|capela|templo|santuario/.test(q.papel || '')) || (M ? null : resto.find(q => q.w >= 4 && q.h >= 4 && !/tesouro|celas/.test(q.papel || '')));
    if (altarQ) {
      p.especiais.altar = altarQ;
      const cx = altarQ.x + altarQ.w / 2, cy = altarQ.y + 1.2;
      if (!p.objetos.some(o => o.id === 'altar' && o.x >= altarQ.x && o.x < altarQ.x + altarQ.w && o.y >= altarQ.y && o.y < altarQ.y + altarQ.h)) poe('altar', cx - 0.5, cy - 0.5);
      for (const [dx, dy] of [[-1.5, 0.3], [1.5, 0.3], [-1.2, 1.6], [1.2, 1.6]]) poe('vela', cx + dx - 0.5, cy + dy - 0.5);
      poe('rastroSangue', cx - 0.5, cy + 1.8);
    }
    // a prisão
    const celas = resto.filter(q => /cela|calabouco/.test(q.papel || ''));
    const pris = celas.length || M ? celas : resto.filter(q => q !== altarQ && area(q) <= 30).slice(0, 1);
    for (const q of pris) {
      poe('grilhoes', q.x + 0.2, q.y + 0.1); poe('ossosChao', q.x + 0.6, q.y + 1.1);
      if (r() < 0.6) poe('ossada', q.x + q.w - 1.4, q.y + q.h - 1.4);
      if (r() < 0.5) poe('jaula', q.x + q.w - 1.2, q.y + 0.2);
    }
    if (pris.length) p.especiais.prisao = pris[0];
    // a ponte sobre o abismo e a sala inundada (o mapa em pixel muda depois): as salas compridas e as do meio
    const livres = M ? [] : resto.filter(q => q !== altarQ && !pris.includes(q) && q.papel !== 'tesouro');
    const nObj = q => p.objetos.filter(o => o.x >= q.x && o.y >= q.y && o.x < q.x + q.w && o.y < q.y + q.h).length;
    const ponteQ = livres.filter(q => Math.max(q.w, q.h) >= 6 && Math.min(q.w, q.h) >= 4).sort((a, b) => nObj(a) - nObj(b))[0];
    if (ponteQ) p.especiais.abismo = ponteQ;
    const aguaQ = livres.find(q => q !== ponteQ && q.w >= 4 && q.h >= 4);
    if (aguaQ) { p.especiais.inundada = aguaQ; for (const id of ['barril', 'caixote', 'ossosChao']) { const [x, y] = dentro(aguaQ, 1); poe(id, x, y); } }
    // o chão contando história (cada sala, um ou três)
    const HIST = { cripta: ['ossosChao', 'ossosChao', 'teia', 'entulho'], ossuario: ['ossosChao', 'ossosChao', 'entulho'], caverna: ['arranhoes', 'pocaEscura', 'ossosChao', 'entulho'], covil: ['arranhoes', 'ossosChao', 'sangue', 'rastroSangue'],
      mina: ['entulho', 'entulho', 'pocaEscura'], esgoto: ['pocaEscura', 'pocaEscura', 'ossosChao'], gelo: ['ossosChao', 'arranhoes'], tumba: ['ossosChao', 'entulho', 'teia'] };
    const base = HIST[p.tipo] || ['sangue', 'ossosChao', 'arranhoes', 'entulho', 'pocaEscura', 'rastroSangue'];
    for (const q of salasBoas(p)) { if (q === chefe) continue; const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const id = pick(base) === 'teia' ? 'teiaGigante' : pick(base), [x, y] = dentro(q, 0.6); poe(id, x, y); } }
    // as armadilhas escondidas: perto das portas e no meio dos corredores
    const portas = [].concat(...(p.salas || []).map(q => q.portas || [])).map(d => d && (d.x != null ? d : d.fx != null ? { x: d.fx - 0.5, y: d.fy - 0.5 } : null)).filter(Boolean);
    let na = 0;
    if (!M) for (const d of portas) { if (na >= 4 || r() > 0.35) continue; if (poe(r() < 0.6 ? 'placaPressao' : 'dardos', d.x, d.y, { oculto: true, n: 'Armadilha' })) na++; }
    const fq = livres.find(q => q !== ponteQ && q !== aguaQ && q.w >= 4 && q.h >= 4);
    if (fq) for (let k = 0; k < 8; k++) { const [x, y] = dentro(fq, 1); if (poe('fossoEspetos', x, y, { oculto: true, n: 'Fosso com espetos' })) break; }
    // e, sem porta com armadilha, uma placa no meio de uma sala qualquer
    if (!na) for (const q of livres) { const [x, y] = dentro(q, 1); if (poe('placaPressao', x, y, { oculto: true, n: 'Armadilha' })) break; }
    // os olhos no escuro: nos cantos das salas mais longe da entrada
    const ent = (p.salas || []).find(q => q.papel === 'entrada') || { x: 0, y: 0, w: 0, h: 0 };
    const longe = boas.slice().sort((a, b) => Math.hypot(b.x - ent.x, b.y - ent.y) - Math.hypot(a.x - ent.x, a.y - ent.y)).slice(0, 2);
    for (const q of longe) for (const [cx, cy] of [[0.2, 0.2], [q.w - 1.2, 0.2], [0.2, q.h - 1.2], [q.w - 1.2, q.h - 1.2]]) if (poe('olhosEscuro', q.x + cx, q.y + cy, { oculto: true, n: 'Olhos no escuro' })) break;
    return p;
  }
  /* (lote 408) O que o desenho antigo só pintava (o tapete, o sarcófago, os ossos, o entulho, os cristais…): no mapa em
     pixel, vira objeto de verdade (o tapete vira o tapete comprido do próprio mapa). Antes dos tokens saírem do plano. */
  const PINT_PROP = { sarcofago: 'caixao', caixao: 'caixao', ossos: 'ossosChao', entulho: 'entulho', colunaCaida: 'entulho', desabamento: 'entulho', sangue: 'sangue', teia: 'teiaGigante',
    cogumelos: 'cogumelos', caldeirao: 'caldeirao', espelho: 'espelho', cristal: 'cristal', estalagmite: 'pedra', menir: 'pedra', coluna: 'coluna', correntes: 'grilhoes', poco: 'poco', garras: 'arranhoes', moedas: 'bauAberto', livrosAbertos: 'estante', ninho: 'ossosChao' };
  function pintadosNoPixel(sc, p) {
    if (!sc || !sc.px || !p || !Array.isArray(p.pintados) || p.pint408) return; p.pint408 = 1;
    for (const d of p.pintados) {
      if (!d) continue;
      if (d.k === 'tapete' && d.w > 0 && d.h > 0) { sc.px.o.push(['G', d.x, d.y, d.x + d.w, d.y + d.h, d.cor || '#7a1c26']); continue; }
      const id = PINT_PROP[d.k]; if (!id || !Props.P[id]) continue;
      const s0 = Props.P[id].size || 1, cx = d.w > 0 ? d.x + d.w / 2 : d.x, cy = d.h > 0 ? d.y + d.h / 2 : d.y; if (!isFinite(cx) || !isFinite(cy)) continue;
      p.objetos.push({ id, x: cx - s0 / 2, y: cy - s0 / 2, s: s0, rot: 0 });
    }
  }
  /* (lote 430) O que caiu dentro da rocha volta para o chão: a sala redonda, em L ou de cantos cortados tem o canto cheio de
     pedra, e a teia do canto saía metade do lado de fora da parede. Cada objeto anda até o lugar livre mais perto onde cabe
     inteiro (até três quadrados); sem lugar, sai. O que é de parede (os grilhões, a tocha, o estandarte) fica. */
  function arruma(sc, p) {
    if (typeof p.grade !== 'string' || p.grade.length !== p.W * p.H || p.tipo === 'arena') return;
    const aberto = (x, y) => x >= 0 && y >= 0 && x < p.W && y < p.H && p.grade[y * p.W + x] !== '0', PAREDE = /grilhoes|tocha|estandarte|quadro|espelho|vitral|cortina|gradeJanela|canoEsgoto|gradeEsgoto|raizes/;
    const dim = o => { const P = Props.P[o.id] || {}, a = o.fw || P.fw || o.s || 1, b = o.fh || P.fh || o.s || 1; return Math.round((o.rot || 0) / 90) % 2 ? [b, a] : [a, b]; };
    const cabe = (x, y, w, h) => { for (let j = Math.floor(y + 0.15); j <= Math.ceil(y + h - 0.15) - 1; j++) for (let i = Math.floor(x + 0.15); i <= Math.ceil(x + w - 0.15) - 1; i++) if (!aberto(i, j)) return false; return true; };
    const fica = [];
    for (const o of p.objetos) {
      const [w, h] = dim(o), cx = Math.floor(o.x + w / 2), cy = Math.floor(o.y + h / 2), teia = o.id === 'teiaGigante';
      if (PAREDE.test(o.id) || (teia ? cabe(o.x, o.y, w, h) : aberto(cx, cy))) { fica.push(o); continue; }
      let m = null;
      for (let d = 0.5; d <= 3 && !m; d += 0.5) for (let a = 0; a < 16; a++) { const x = Math.round((o.x + Math.cos(a / 16 * Math.PI * 2) * d) * 2) / 2, y = Math.round((o.y + Math.sin(a / 16 * Math.PI * 2) * d) * 2) / 2; if (cabe(x, y, w, h)) { const D = Math.hypot(x - o.x, y - o.y); if (!m || D < m[0]) m = [D, x, y]; } }
      if (m) { o.x = m[1]; o.y = m[2]; fica.push(o); } else if (o.para || o.alvo || o.gera) fica.push(o);
    }
    p.objetos = fica;
  }
  /* depois de pintar: a fenda do abismo (o relevo desce dois níveis, a rocha no fundo) com a ponte de tábuas, e a água
     rasa da sala inundada */
  function noPixel(sc, p) {
    try { pintadosNoPixel(sc, p); arruma(sc, p); } catch (e) { console.error(e); }
    if (!sc || !sc.px || !p || !p.especiais || !PixelMapa.valido(sc.px)) return;
    const px = sc.px, q = px.q || 2, Wq = px.W * q, Hq = px.H * q, ch = PixelMapa.decodar(px);
    let alt = px.alt ? PixelMapa.altDe(px) : null;
    const pinta = (x0, y0, x1, y1, m, a) => { for (let j = Math.max(0, Math.floor(y0 * q)); j < Math.min(Hq, Math.ceil(y1 * q)); j++) for (let i = Math.max(0, Math.floor(x0 * q)); i < Math.min(Wq, Math.ceil(x1 * q)); i++) { if (m) ch[j * Wq + i] = m.charCodeAt(0); if (a != null) { if (!alt) alt = new Int8Array(Wq * Hq); alt[j * Wq + i] = a; } } };
    const A = p.especiais.abismo;
    if (A) {
      const horiz = A.w >= A.h, larg = 2;
      if (horiz) { const x = A.x + Math.floor(A.w / 2) - 1; pinta(x, A.y, x + larg, A.y + A.h, 'V', -2); const by = A.y + Math.floor(A.h / 2); px.o.push(['B', x - 0.3, by, x + larg + 0.3, by + 1, 'madeira']); pinta(x, by, x + larg, by + 1, null, 0); }
      else { const y = A.y + Math.floor(A.h / 2) - 1; pinta(A.x, y, A.x + A.w, y + larg, 'V', -2); const bx = A.x + Math.floor(A.w / 2); px.o.push(['B', bx, y - 0.3, bx + 1, y + larg + 0.3, 'madeira']); pinta(bx, y, bx + 1, y + larg, null, 0); }
      px.abismos = (px.abismos || []).concat([[A.x, A.y, A.w, A.h, horiz ? 1 : 0]]);
      // o que estava no lugar da fenda cai nela (sai do plano)
      const fx0 = horiz ? A.x + Math.floor(A.w / 2) - 1.5 : A.x - 1, fx1 = horiz ? fx0 + 3 : A.x + A.w, fy0 = horiz ? A.y - 1 : A.y + Math.floor(A.h / 2) - 1.5, fy1 = horiz ? A.y + A.h : fy0 + 3;
      p.objetos = p.objetos.filter(o => { const cx = o.x + (o.s || 1) / 2, cy = o.y + (o.s || 1) / 2; return !(cx > fx0 && cx < fx1 && cy > fy0 && cy < fy1); });
    }
    const I = p.especiais.inundada;
    if (I) pinta(I.x, I.y, I.x + I.w, I.y + I.h, 'a', null);
    px.c = PixelMapa.encodar(ch);
    if (alt) { const a2 = PixelMapa.altCod(alt); if (a2) px.alt = a2; }
  }
  return { temperar, noPixel };
})();
