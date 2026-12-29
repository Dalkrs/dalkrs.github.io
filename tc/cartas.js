/* =======================================================================
   TC.cartas (lote 526) — as cartas da Cartomante: a carta, a combinação, o baralho (item), o deck, a mão e a tiragem, e o
   desenho em pixel art. As contas não tocam na tela (rodam no Node); o desenho usa canvas.

   A CARTA é uma habilidade com ct: { sb: o símbolo, img: uma imagem no lugar dele, np: o naipe (a cor), px: quantas cartas ela
     puxa quando sai, inv: { ch: a chance de sair invertida (%), txt: o que muda, d: tiers a mais ou a menos, q: quem pega } }.
     A raridade é o grau dela: Básico é Comum, Avançado é Rara, Supremo é Épica, Absoluto é Lendária.
   A COMBINAÇÃO é uma habilidade com cj: { l: [{ m: o molde da carta, n, sb, np, img }] (2 a 4), o: 1 se a ordem importa,
     sg: 1 se é secreta até sair a primeira vez }.
   O BARALHO é um item com bar: { i: cartas no começo da luta, p: puxa por turno, j: joga por turno, m: tamanho da mão,
     lo e hi: o mínimo e o máximo do deck, e: o especial ('' | 'troca' | 've' | 'virar' | 'sorte') }.
   O DECK fica na ficha: ficha.deck = { q: { habilidade: cópias que tem }, d: { habilidade: cópias no deck } }.
   A LUTA fica no estado: estado.ct = { cb: o combate, k: a rodada, m: [[hab, invertida]], mt: o monte, ds: o descarte,
     tr: a tiragem (as jogadas, em ordem), j: jogadas na rodada, ek: a rodada do especial, n: quantas já puxou, q: embaralhadas,
     dk: a assinatura do deck, i: a última jogada }. A mão nasce sozinha no começo da luta (o sorteio sai do combate e do
     personagem: dá o mesmo em todos os aparelhos), e cada rodada nova puxa as cartas do baralho.
   ======================================================================= */
(function (root) {
  'use strict';
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const int = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== null && v !== '' ? Math.max(a, Math.min(b, n)) : d; };
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const RAR = Object.freeze(['Comum', 'Rara', 'Épica', 'Lendária']), RAR_COR = Object.freeze(['#c9bda0', '#5fa8f0', '#b478f0', '#ffcf4a']);
  const NAIPES = Object.freeze([['arcano', 'Arcano', '#3a2160', '#8a4fc0', '#e8c8ff'], ['copas', 'Copas', '#123a5e', '#3a86b8', '#bfeaff'], ['espadas', 'Espadas', '#272e42', '#717f9e', '#e4ecfa'], ['ouros', 'Ouros', '#4a2c0c', '#c0802a', '#ffe9a0'], ['paus', 'Paus', '#1e3416', '#5a8c32', '#d8f4a0'], ['sangue', 'Sangue', '#3c0a16', '#a82a3a', '#ffc0b0'], ['noite', 'Noite', '#0c0e1c', '#30365a', '#aab4e8']]);
  const naipe = k => NAIPES.find(n => n[0] === k) || NAIPES[0];
  const ESPECIAIS = Object.freeze([['', 'Nenhum', ''], ['troca', 'Trocar uma carta', '1 vez por turno, devolve uma carta da mão e puxa outra'], ['ve', 'Ver a próxima', 'a carta de cima do monte fica sempre à vista'],
    ['virar', 'Virar uma carta', '1 vez por turno, inverte uma carta da mão (as que podem)'], ['sorte', 'Mão do destino', 'dobra a chance de sair invertida']]);
  const MAX_TIRAGEM = 6;

  /* ---------- a carta e a combinação ---------- */
  const imgOk = u => typeof u === 'string' && u.length < 700000 && /^(https?:\/\/|data:image\/|\.{0,2}\/)/.test(u);
  const rosto = x => { const o = { sb: typeof x.sb === 'string' && /^[a-z0-9_]{1,24}$/i.test(x.sb) ? x.sb : 'estrela', np: naipe(x.np)[0] }; if (imgOk(x.img)) o.img = x.img; return o; };
  function normCt(x) {
    if (!eh(x)) return null;
    const o = rosto(x), px = int(x.px, 0, 3, 0); if (px) o.px = px;
    if (eh(x.inv)) { o.inv = { ch: int(x.inv.ch, 5, 100, 25), d: int(x.inv.d, -3, 3, 0) }; const t = txt(x.inv.txt, 300); if (t) o.inv.txt = t; if (['i', 'a', 't'].includes(x.inv.q)) o.inv.q = x.inv.q; }
    return o;
  }
  function normCj(x) {
    if (!eh(x)) return null;
    const l = (Array.isArray(x.l) ? x.l : []).filter(y => eh(y) && typeof y.m === 'string' && y.m).slice(0, 4).map(y => Object.assign({ m: y.m.slice(0, 40), n: txt(y.n, 80) || 'Carta' }, rosto(y)));
    const o = { l }; if (x.o) o.o = 1; if (x.sg) o.sg = 1; const px = int(x.px, 0, 3, 0); if (px) o.px = px; return o;
  }
  const ehCartomante = s => /cartomant/i.test(String(s || ''));
  const secreta = (h, usos) => !!(h && h.cj && h.cj.sg && !(usos > 0));
  // a carta invertida: muda a força e quem ela pega (o texto conta o resto). sp já no grau dela
  function inverter(ct, sp) {
    const v = ct && ct.inv; if (!v || !sp) return sp || null;
    const s = JSON.parse(JSON.stringify(sp)), lim = n => Math.max(1, Math.min(5, n + v.d));
    if (s.d) s.d = lim(s.d); if (s.cu) s.cu = lim(s.cu); if (v.q) s.q = v.q; return s;
  }

  /* ---------- o baralho (item) ---------- */
  const PADRAO = Object.freeze({ i: 3, p: 1, j: 2, m: 7, lo: 8, hi: 15, e: '' });
  function baralho(x) {
    if (!eh(x)) return null;
    const o = { i: int(x.i, 1, 10, 3), p: int(x.p, 0, 5, 1), j: int(x.j, 1, 9, 2), m: int(x.m, 1, 12, 7), lo: int(x.lo, 1, 40, 8), hi: int(x.hi, 1, 60, 15), e: ESPECIAIS.some(e => e[0] === x.e) ? x.e : '' };
    if (o.hi < o.lo) o.hi = o.lo; if (o.i > o.m) o.i = o.m; return o;
  }
  const cs = n => n + (n === 1 ? ' carta' : ' cartas');
  function textoBar(x) { const b = baralho(x); return b ? 'Começa a luta com ' + cs(b.i) + ' e puxa ' + b.p + ' por turno. Joga até ' + b.j + ' por turno. Mão de até ' + b.m + '. Deck de ' + b.lo + ' a ' + b.hi + '.' + (b.e ? ' Especial: ' + ESPECIAIS.find(e => e[0] === b.e)[1].toLowerCase() + '.' : '') : ''; }
  const pr = o => Object.freeze(Object.assign({}, PADRAO, o));
  const PRONTOS = Object.freeze([['Baralho de viajante', pr({})], ['Baralho de taverna', pr({ e: 'troca', m: 6 })], ['Baralho da vidente', pr({ i: 2, e: 've' })], ['Baralho torto', pr({ i: 4, m: 6, e: 'sorte' })], ['Baralho de Karvevas', pr({ i: 4, j: 3, hi: 20, e: 'virar' })]]);
  const itensDe = f => (eh(f) && Array.isArray(f.itens) ? f.itens : []).filter(it => it && baralho(it.bar));
  const naMao = f => itensDe(f).find(it => it.equipado !== false) || null;
  const barDe = f => { const it = naMao(f); return it ? baralho(it.bar) : null; };

  /* ---------- a coleção e o deck ---------- */
  const habsDe = f => (eh(f) && Array.isArray(f.habilidades) ? f.habilidades : []).filter(h => eh(h) && h.tipo !== 'Inativo');
  const cartasDe = f => habsDe(f).filter(h => eh(h.ct)), combosDe = f => habsDe(f).filter(h => eh(h.cj) && Array.isArray(h.cj.l) && h.cj.l.length > 1);
  const copias = (f, id) => int(f && eh(f.deck) && eh(f.deck.q) ? f.deck.q[id] : 1, 1, 9, 1);
  // o deck: { habilidade: quantas }. Sem nada montado ainda, vão todas as que tem
  function deck(f) {
    const L = cartasDe(f), d = f && eh(f.deck) && eh(f.deck.d) ? f.deck.d : null, o = {};
    for (const h of L) { const n = d ? int(d[h.id], 0, copias(f, h.id), 0) : copias(f, h.id); if (n) o[h.id] = n; }
    return o;
  }
  const total = d => Object.values(d).reduce((a, b) => a + b, 0);
  const montado = f => !!(f && eh(f.deck) && eh(f.deck.d));
  function porNoDeck(f, id, q) { const d = Object.assign({}, deck(f)), n = int((d[id] || 0) + q, 0, copias(f, id), 0); if (n) d[id] = n; else delete d[id]; return Object.assign({}, eh(f.deck) ? f.deck : {}, { d }); }
  function porCopia(f, id, q) { const dk = eh(f.deck) ? f.deck : {}, n = int(copias(f, id) + q, 1, 9, 1), k = Object.assign({}, eh(dk.q) ? dk.q : {}); if (n > 1) k[id] = n; else delete k[id]; return Object.assign({}, dk, { q: k }); }
  function avisoDeck(f) { const b = barDe(f) || PADRAO, n = total(deck(f)); return n < b.lo ? 'Faltam ' + (b.lo - n) + ' para o mínimo do baralho (' + b.lo + ').' : n > b.hi ? 'Passou do máximo do baralho (' + b.hi + '). Tire ' + (n - b.hi) + '.' : ''; }

  /* ---------- a luta ---------- */
  function sorteio(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function embaralhar(l, s) { const a = l.slice().sort(), r = sorteio(s); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const lista = d => Object.keys(d).sort().flatMap(k => new Array(d[k]).fill(k));
  const copia = s => Object.assign({}, s, { m: s.m.map(x => x.slice()), mt: s.mt.slice(), ds: s.ds.slice(), tr: s.tr.slice() });
  // puxa n cartas (até a mão encher); o monte vazio recebe o descarte embaralhado
  function puxa(s, n, f, quem) {
    const b = barDe(f) || PADRAO, por = new Map(cartasDe(f).map(h => [h.id, h])); let k = 0;
    while (k < n && s.m.length < b.m) {
      if (!s.mt.length) { if (!s.ds.length) break; s.q++; s.mt = embaralhar(s.ds, quem + '|' + s.cb + '|' + s.q); s.ds = []; }
      const id = s.mt.shift(), h = por.get(id); if (!h) continue;
      s.n++; const v = h.ct.inv, r = sorteio(quem + '|' + s.cb + '|' + s.n + '|' + id + '|' + (s.sx || ''))();
      s.m.push([id, v && r * 100 < Math.min(100, (v.ch || 25) * (b.e === 'sorte' ? 2 : 1)) ? 1 : 0]); k++;
    }
    return k;
  }
  function nova(f, ctx, quem, sx) {
    const d = deck(f), b = barDe(f) || PADRAO, s = { cb: ctx.cb || null, k: ctx.cb ? ctx.r || 1 : null, m: [], mt: [], ds: [], tr: [], j: 0, ek: null, n: 0, q: 0, dk: assina(d) }; if (sx) s.sx = sx;
    s.mt = embaralhar(lista(d), quem + '|' + s.cb + '|0|' + (sx || '')); puxa(s, b.i, f, quem); return s;
  }
  const assina = d => lista(d).join(',');
  /* o estado de agora: outra luta, mão nova; rodada nova, puxa. ctx = { cb, r }; quem: o id do personagem (para o sorteio) */
  function ler(f, estado, ctx, quem) {
    ctx = ctx || {}; const e = eh(estado) && eh(estado.ct) ? estado.ct : null, cb = ctx.cb || null, r = ctx.r || 1;
    if (!e || (e.cb || null) !== cb || (cb && r < (e.k || 1)) || (!cb && e.dk !== assina(deck(f)))) return nova(f, ctx, quem);
    const tem = new Set(cartasDe(f).map(h => h.id)), ids = l => (Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && tem.has(x)).slice(0, 200);
    const s = { cb, k: e.k == null ? null : e.k, m: (Array.isArray(e.m) ? e.m : []).filter(x => Array.isArray(x) && tem.has(x[0])).map(x => [x[0], x[1] ? 1 : 0]).slice(0, 14), mt: ids(e.mt), ds: ids(e.ds), tr: ids(e.tr).slice(-MAX_TIRAGEM),
      j: int(e.j, 0, 99, 0), ek: e.ek == null ? null : e.ek, n: int(e.n, 0, 9999, 0), q: int(e.q, 0, 999, 0), dk: e.dk || '' };
    if (e.sx) s.sx = String(e.sx).slice(0, 12); if (e.i) s.i = e.i;
    if (cb && r > s.k) { const b = barDe(f) || PADRAO; puxa(s, b.p * Math.min(4, r - s.k), f, quem); s.k = r; s.j = 0; s.ek = null; }
    return s;
  }
  // por que não dá para jogar esta carta agora ('' = dá)
  function trava(f, s, id) {
    if (!s.m.some(x => x[0] === id)) return 'Esta carta não está na mão.';
    const b = barDe(f) || PADRAO; return s.cb && s.j >= b.j ? 'Já jogou ' + cs(b.j) + ' neste turno.' : '';
  }
  // jogou: sai da mão (a invertida ou a normal, a que foi clicada), vai para o descarte e entra na tiragem
  function jogar(f, s, h, inv, quem) {
    const z = copia(s); let i = z.m.findIndex(x => x[0] === h.id && !!x[1] === !!inv); if (i < 0) i = z.m.findIndex(x => x[0] === h.id);
    if (i < 0) return z; z.m.splice(i, 1); z.ds.push(h.id); z.tr = z.tr.concat([h.id]).slice(-MAX_TIRAGEM); if (z.cb) z.j++;
    if (h.ct.px) puxa(z, h.ct.px, f, quem); return z;
  }
  /* a combinação contra a tiragem: { bate, tem (quantas já saíram), usa (os lugares da tiragem que ela gasta) } */
  function situacao(cj, tr, f) {
    const mol = new Map(cartasDe(f).map(h => [h.id, h.m || h.id])), t = tr.map(id => mol.get(id)), usa = [], ja = [];
    if (cj.o) { let p = 0; for (const c of cj.l) { const i = t.indexOf(c.m, p); if (i < 0) break; usa.push(i); ja.push(true); p = i + 1; } while (ja.length < cj.l.length) ja.push(false); }
    else for (const c of cj.l) { const i = t.findIndex((m, j) => m === c.m && !usa.includes(j)); if (i >= 0) usa.push(i); ja.push(i >= 0); }
    return { bate: cj.l.length > 1 && usa.length === cj.l.length, tem: usa.length, ja, usa };
  }
  const travaCombo = (cj, s, f) => { const q = situacao(cj, s.tr, f); return q.bate ? '' : 'Falta jogar: ' + cj.l.filter((c, i) => !q.ja[i]).map(c => c.n).join(', ') + '.'; };
  function combinar(f, s, h, quem) { const z = copia(s), q = situacao(h.cj, z.tr, f); z.tr = z.tr.filter((x, i) => !q.usa.includes(i)); if (h.cj.px) puxa(z, h.cj.px, f, quem); return z; }
  function podeEspecial(f, s, i) {
    const b = barDe(f); if (!b || !['troca', 'virar'].includes(b.e)) return { ok: false, falta: '' };
    if (s.cb && s.ek === s.k) return { ok: false, falta: 'Já usou neste turno.' };
    if (!s.m.length) return { ok: false, falta: 'A mão está vazia.' };
    if (i != null && b.e === 'virar') { const h = cartasDe(f).find(x => x.id === (s.m[i] || [])[0]); if (!h || !h.ct.inv) return { ok: false, falta: 'Esta carta não tem lado invertido.' }; }
    return { ok: true, falta: '' };
  }
  function especial(f, s, i, quem) {
    const p = podeEspecial(f, s, i); if (!p.ok || !s.m[i]) return { ok: false, falta: p.falta || 'Escolha uma carta.', s };
    const z = copia(s); z.ek = z.k;
    if (barDe(f).e === 'virar') z.m[i][1] = z.m[i][1] ? 0 : 1; else { const [id] = z.m.splice(i, 1)[0]; if (!z.mt.length) { z.q++; z.mt = embaralhar(z.ds, quem + '|' + z.cb + '|' + z.q); z.ds = []; } puxa(z, 1, f, quem); z.ds.push(id); }
    return { ok: true, s: z };
  }
  const maisUma = (f, s, quem) => { const z = copia(s); return { n: puxa(z, 1, f, quem), s: z }; };
  // fora da luta: junta tudo e embaralha de novo
  const recomecar = (f, ctx, quem) => nova(f, ctx, quem, Math.random().toString(36).slice(2, 8));

  /* ======================= o desenho =======================
     Cada símbolo tem 32 × 32 pontos, descrito por formas (como em tc/px-icones.js); o contorno escuro sai sozinho.
       r x y l a cor  retângulo   d x y raio cor  disco   o x y raio cor  anel   l x y x y cor  linha   t x y x y cor  linha grossa
       p cor x,y …  polígono   . cor x,y …  pontos   m  espelha a metade esquerda na direita (vale para o que veio antes) */
  const COR = { k: '#17121f', w: '#fbf6e6', g: '#c3cad6', G: '#828da2', D: '#4a5266', r: '#e4454e', R: '#8c1c34', o: '#f4923a', y: '#ffd85a', Y: '#cc8a2a', n: '#b0743e', N: '#6a421f', e: '#68c85a', E: '#2c7a40', c: '#7ce6f6', C: '#2f9cc4', b: '#4f8ef2', B: '#28489c', v: '#b27af0', V: '#6236a4', p: '#f79ac0', P: '#c04c86', s: '#f6cda2', S: '#cc8f68', z: '#2c2440' };
  // [id, nome, grupo, desenho]
  const SIMBOLOS = [
    // os 22 arcanos
    ['louco', 'O Louco', 'Arcanos', 'p r 15,17 9,8 3,9 2,17 8,15 8,20 15,20; p R 9,8 6,8 3,9 2,17 4,14; m; p y 12,17 15,6 16,6 19,17; r 7 19 18 3 Y; r 8 19 16 1 y; d 2.5 18.5 1.7 y; d 28.5 18.5 1.7 y; d 15.5 5 1.9 y; r 10 22 12 7 s; r 11 29 10 1 S; r 12 24 2 2 k; r 18 24 2 2 k; l 12 27 19 27 r; . r 12,26 19,26'],
    ['mago', 'O Mago', 'Arcanos', 't 7 27 20 12 n; l 8 28 21 13 N; d 22 9 5 y; d 22 9 3 w; l 22 1 22 3 y; l 29 9 31 9 y; l 27 3 28 2 y; l 27 14 29 16 y; l 14 6 16 7 y; o 7 8 3 c; o 12.5 8 3 c; . w 5,6 14,10; . c 4,20 27,24 13,28 25,29; . w 28,23 15,16'],
    ['sacerdotisa', 'A Sacerdotisa', 'Arcanos', 'r 2 6 6 22 D; r 3 6 2 22 G; r 1 4 8 3 g; r 1 27 8 3 g; r 24 6 6 22 w; r 28 6 2 22 g; r 23 4 8 3 g; r 23 27 8 3 g; d 16 13 7 c; d 19 11 6 0; d 16 25 3 b; d 16 25 1.4 w; . w 12,15 21,10 14,4 18,20'],
    ['imperatriz', 'A Imperatriz', 'Arcanos', 'p y 3,20 2,7 9,13 15,4 16,4 16,20; m; r 3 20 26 4 Y; r 3 20 26 1 y; d 2.5 6 1.7 p; d 28.5 6 1.7 p; d 15.5 3 2 p; p r 15.5,18 10,12 11,10 13.5,10 15.5,12 17.5,10 20,10 21,12; r 5 25 22 2 r; . w 6,22 12,22 19,22 25,22 12,11'],
    ['imperador', 'O Imperador', 'Arcanos', 'r 7 3 18 22 R; r 9 5 14 14 r; p y 7,3 11,0 15,3 16,3 20,0 24,3; r 4 16 4 12 Y; r 24 16 4 12 Y; r 4 15 4 2 y; r 24 15 4 2 y; r 8 20 16 5 r; r 8 20 16 1 p; r 6 25 20 3 Y; r 6 28 3 2 N; r 23 28 3 2 N; p y 11,14 11,9 13,11 15.5,8 18,11 20,9 20,14'],
    ['papa', 'O Papa', 'Arcanos', 'r 14 2 4 28 y; r 17 2 1 28 Y; r 10 5 12 3 y; r 8 11 16 3 y; r 6 17 20 3 y; r 10 7 12 1 Y; r 8 13 16 1 Y; r 6 19 20 1 Y; d 15.5 3 2 r; . w 15,2 9,11 7,17; . r 7,18 24,18 9,12 22,12'],
    ['enamorados', 'Os Enamorados', 'Arcanos', 'p r 11,22 2,12 3,6 8,5 11,8 14,5 19,6 19,12; p p 5,11 5,7 8,7; p P 20,28 12,19 13,13 17,12 20,15 23,12 27,13 28,19; p p 15,18 15,15 17,14; l 1 28 28 3 y; p y 30,1 24,3 28,7; p g 1,30 1,25 6,30'],
    ['carro', 'O Carro', 'Arcanos', 'p b 7,4 24,4 26,18 5,18; p c 9,6 14,6 13,12 9,12; r 4 17 24 3 y; r 4 19 24 1 Y; o 8 24 6 n; d 8 24 2 y; l 8 19 8 29 N; l 3 24 13 24 N; o 23 24 6 n; d 23 24 2 y; l 23 19 23 29 N; l 18 24 28 24 N; r 15 0 2 5 Y; p r 17,0 23,1 17,3; p y 18,9 20,13 16,13; r 17 8 3 1 y'],
    ['forca', 'A Força', 'Arcanos', 'd 15.5 15 13 Y; d 15.5 15 11.5 n; d 6 6 3 Y; d 25 6 3 Y; d 15.5 15.5 8.5 y; r 10 11 3 3 k; r 19 11 3 3 k; . w 10,11 19,11; p k 12,16 19,16 15.5,19; d 12.5 20 3 w; d 18.5 20 3 w; p r 14,21 17,21 17,25 14,25; . w 13,22 18,22'],
    ['eremita', 'O Eremita', 'Arcanos', 'o 15.5 5 4 G; r 9 9 14 3 G; r 9 9 14 1 g; r 10 12 12 13 z; d 15.5 18.5 5.4 o; d 15.5 19 3.8 y; p w 15.5,13 18,19 15.5,23 13,19; r 10 12 2 13 G; r 20 12 2 13 G; r 8 25 16 4 G; r 8 25 16 1 g; . y 4,14 27,14 3,20 28,20 5,26 26,26'],
    ['roda', 'A Roda da Fortuna', 'Arcanos', 'd 15.5 15.5 14 Y; d 15.5 15.5 12 z; o 15.5 15.5 12 y; l 15 3 15 28 y; l 16 3 16 28 Y; l 3 15 28 15 y; l 3 16 28 16 Y; l 6 6 25 25 y; l 25 6 6 25 y; d 15.5 15.5 4 y; d 15.5 15.5 2 r; d 15.5 1.8 1.6 r; d 15.5 29.2 1.6 b; d 1.8 15.5 1.6 e; d 29.2 15.5 1.6 v'],
    ['justica', 'A Justiça', 'Arcanos', 'r 15 3 2 24 g; r 16 3 1 24 G; p w 15,1 17,1 17,4 15,4; r 5 7 22 2 y; r 5 8 22 1 Y; l 5 9 2 18 g; l 6 9 9 18 g; l 26 9 29 18 g; l 25 9 22 18 g; p y 1,18 11,18 8,22 4,22; p y 20,18 30,18 27,22 23,22; r 9 27 14 3 Y; r 9 27 14 1 y; d 15.5 8 2 r'],
    ['enforcado', 'O Enforcado', 'Arcanos', 'r 2 2 28 3 N; r 2 2 28 1 n; r 3 5 3 25 N; r 3 5 1 25 n; l 18 5 18 9 Y; r 17 9 2 7 b; t 18 14 24 11 B; r 14 15 8 7 r; r 14 15 8 1 y; r 12 16 2 7 r; r 22 16 2 7 r; d 18 25.5 3 s; r 15 27 7 2 y; . y 14,29 17,29 20,29; . k 17,25 19,25'],
    ['morte', 'A Morte', 'Arcanos', 't 26 6 14 30 n; p g 27,5 20,0 10,1 4,8 12,5 20,6 26,8; p w 20,1 11,2 6,6 13,3 20,4; d 12 16 7 w; r 8 20 9 6 w; r 8 14 4 4 k; r 13 14 4 4 k; r 11 19 2 2 k; . r 9,15 14,15; r 9 23 1 3 k; r 12 23 1 3 k; r 15 23 1 3 k; . g 6,19 17,11 18,18'],
    ['temperanca', 'A Temperança', 'Arcanos', 'p y 2,5 13,3 14,10 9,13 5,12; p c 4,6 12,5 12,7 5,8; p Y 9,12 11,16 6,17 6,13; p y 17,19 29,17 28,24 24,27 20,27; r 20 27 7 3 Y; p c 19,20 27,19 26,21 20,22; p c 13,7 18,9 23,14 23,20 21,20 20,14 13,11; . w 15,9 20,13 22,17; . w 4,25 27,6 9,23; . y 26,9 7,26'],
    ['diabo', 'O Diabo', 'Arcanos', 'p N 9,12 3,8 2,1 7,5 13,8; p n 8,10 4,7 3,3 7,6; p r 6,11 15,9 15,29 10,24 6,18; p R 6,14 8,24 12,27 6,20; m; p y 8,14 13,17 9,18; p y 23,14 18,17 22,18; . k 11,17 20,17; r 14 18 3 3 R; r 10 22 12 2 k; . w 11,22 13,22 18,22 20,22; p k 13,27 18,27 15.5,31'],
    ['torre', 'A Torre', 'Arcanos', 'r 9 10 14 20 G; r 9 10 4 20 g; r 20 10 3 20 D; r 7 7 18 4 g; r 7 4 4 4 g; r 14 4 4 3 g; r 21 4 4 4 G; r 14 14 4 5 k; r 15 15 2 3 y; r 13 24 6 6 k; r 11 20 4 1 D; r 17 22 4 1 D; p y 27,0 20,9 24,10 18,19 30,8 26,7 30,1; . w 25,5 23,12; p o 8,4 10,0 12,3 14,0 15,4; d 4 28 1.5 G; d 27 28 1.8 G'],
    ['estrela', 'A Estrela', 'Arcanos', 'p y 15.5,1 19,11 30,11 21,18 24,29 15.5,22 7,29 10,18 1,11 12,11; p w 15.5,5 17,12 15.5,15 12,13; p Y 21,18 24,29 15.5,22 15.5,18; . w 3,4 4,5 5,4 4,3 27,4 28,5 29,4 28,3; . c 4,4 28,4; . w 2,24 29,24'],
    ['lua', 'A Lua', 'Arcanos', 'd 14 14 12.5 y; d 14 14 11 w; d 20 11 10 0; . Y 5,16 8,20 6,10 10,23; r 7 13 2 2 k; l 7 18 9 19 r; p G 14,27 17,23 21,24 24,21 28,24 30,28 14,29; p g 16,26 18,24 21,25 24,23 27,26; . w 22,4 27,9 23,13 29,3; . c 25,6 20,8'],
    ['sol', 'O Sol', 'Arcanos', 'p o 14,0 17,0 18,6 13,6; p o 14,31 17,31 18,25 13,25; p o 0,14 0,17 6,18 6,13; p o 31,14 31,17 25,18 25,13; p o 3,5 5,3 10,7 7,10; p o 28,5 26,3 21,7 24,10; p o 3,26 5,28 10,24 7,21; p o 28,26 26,28 21,24 24,21; d 15.5 15.5 9.5 y; d 14 14 7 w; d 15.5 15.5 7.4 y; r 11 13 2 3 k; r 18 13 2 3 k; l 12 19 19 19 r; . r 11,18 20,18; . o 9,17 22,17'],
    ['julgamento', 'O Julgamento', 'Arcanos', 'p w 12,12 3,4 1,10 4,11 2,15 6,15 5,19 12,18; p g 4,11 2,15 12,16; p w 19,12 28,4 30,10 27,11 29,15 25,15 26,19 19,18; r 14 5 4 16 y; r 17 5 1 16 Y; r 13 3 6 2 Y; p y 13,20 18,20 23,29 8,29; p Y 17,20 23,29 18,29; r 8 28 16 2 y; . r 15,9 15,13; r 13 16 6 1 Y'],
    ['mundo', 'O Mundo', 'Arcanos', 'o 15.5 15.5 14.5 e; o 15.5 15.5 13.5 E; d 15.5 15.5 10.5 b; p e 8,10 13,7 16,10 13,14 14,18 10,20 7,15; p e 19,14 24,12 25,17 21,22 18,18; p E 12,14 14,18 10,20; . c 12,7 20,8 22,10; . w 11,8 10,9; d 15.5 1.6 1.6 r; d 15.5 29.4 1.6 r; . y 3,7 28,7 3,24 28,24 1,15 30,15'],
    // armas e proteção
    ['espada', 'Espada', 'Armas', 'p w 27,1 30,1 30,4 14,20 11,17; p g 30,2 30,4 14,20 13,18; t 8 13 17 22 y; l 8 13 17 22 w; t 9 21 4 26 n; d 3.5 27.5 2.2 r'],
    ['espadas', 'Três espadas', 'Armas', 'p r 15.5,29 3,16 4,9 10,7 15.5,12 21,7 27,9 28,16; p p 6,14 6,11 9,10; p w 15,0 17,0 17,24 15,24; r 16 0 1 24 g; l 2 3 26 24 w; l 3 3 27 24 g; l 29 3 5 24 w; l 28 3 4 24 g; r 12 4 8 2 y; t 3 8 7 5 y; t 27 8 24 5 y'],
    ['adagas', 'Adagas', 'Armas', 'p w 3,2 6,2 17,17 14,19; p g 6,2 17,17 15,18; t 12 20 19 15 y; t 18 20 23 26 n; p w 28,2 25,2 14,17 17,19; p g 28,2 17,19 16,18; t 19 20 12 15 Y; t 13 20 8 26 N; d 24 27.5 1.8 r; d 7 27.5 1.8 b'],
    ['foice', 'Foice', 'Armas', 't 23 6 11 30 n; l 24 6 12 30 N; p g 25,7 20,1 11,1 3,6 1,13 8,8 16,7 22,9; p w 19,2 11,2 5,6 12,4 19,4; . r 1,14 1,16 2,17'],
    ['escudo', 'Escudo', 'Armas', 'p b 4,3 15.5,1 27,3 27,16 15.5,30 4,16; p B 15.5,1 27,3 27,16 15.5,30; p g 7,6 15.5,4 24,6 24,15 15.5,26 7,15; p b 9,8 15.5,6 22,8 22,14 15.5,23 9,14; r 14 6 3 17 y; r 9 11 13 3 y; . w 6,5 8,4'],
    ['flecha', 'Flecha', 'Armas', 't 5 26 23 8 n; p g 30,1 20,4 27,11; p w 29,2 22,4 25,7; p r 2,24 6,20 9,23 5,27; p r 5,29 9,25 11,27 7,31; l 3 28 7 24 Y'],
    ['punho', 'Punho', 'Armas', 'r 6 9 20 12 s; r 6 9 4 7 S; r 11 7 1 9 S; r 16 7 1 9 S; r 21 7 1 9 S; r 6 7 20 2 s; r 6 17 14 3 S; r 8 15 13 4 s; r 9 21 14 5 r; r 9 21 14 1 y; r 9 26 14 3 R; l 2 4 4 6 y; l 15 1 15 4 y; l 28 4 26 6 y'],
    // elementos
    ['chama', 'Chama', 'Elementos', 'p r 16,1 23,10 27,18 24,27 16,30 7,27 4,19 8,12 10,15 12,8; p o 16,8 21,15 23,20 20,27 16,28 10,26 8,20 11,17 13,19; p y 16,15 20,21 18,27 14,27 11,23; p w 16,21 17,26 14,26'],
    ['gelo', 'Cristal de gelo', 'Elementos', 'p c 16,1 22,8 22,22 16,30 10,22 10,8; p w 16,1 16,28 11,21 11,9; p C 19,6 22,9 22,22 17,29; p c 5,11 9,16 9,25 5,29 2,24 2,16; p w 5,12 5,27 3,23 3,16; p c 26,13 30,18 29,26 26,29 23,25 23,17; p C 27,14 30,18 29,26 26,29'],
    ['raio', 'Raio', 'Elementos', 'p y 19,0 6,17 14,17 10,31 26,12 17,12 23,0; p w 18,3 9,15 15,15 14,19 12,16; p o 16,18 10,31 26,12 22,13; . c 3,6 28,20 4,25 27,3'],
    ['gota', 'Gota', 'Elementos', 'p b 15.5,1 24,15 24,23 19,29 12,29 7,23 7,15; p c 15.5,6 13,14 10,18 10,22 13,24 12,17; p B 24,17 24,23 19,29 14,29 21,24; . w 11,18 11,19 12,16'],
    ['vento', 'Vento', 'Elementos', 't 2 11 19 11 c; t 19 11 23 7 c; t 23 7 20 3 c; l 18 4 16 6 c; t 5 17 26 17 w; t 26 17 29 21 w; t 29 21 26 24 w; l 25 23 23 22 w; t 2 23 16 23 c; t 16 23 18 26 c; l 17 28 14 27 c'],
    ['folha', 'Folha', 'Elementos', 'p e 29,2 28,16 19,26 9,25 5,20 9,10 18,4; p E 29,2 28,16 19,26 9,25; t 2 29 24 7 y; l 12 19 12 12 y; l 17 14 17 8 y; l 12 19 19 20 y; l 18 14 24 14 y'],
    ['montanha', 'Montanha', 'Elementos', 'p G 1,28 12,5 20,20 24,13 31,28; p D 12,5 20,20 18,28 13,28; p w 12,5 8,13 11,12 13,15 16,13; p w 24,13 21,18 24,18 27,19; p D 24,13 31,28 25,28; r 1 28 30 2 E; d 26 5 3 y'],
    ['onda', 'Onda', 'Elementos', 'p b 1,28 3,16 9,7 18,4 26,8 27,14 22,16 22,12 17,11 14,16 17,22 30,24 30,29 1,29; p c 4,18 10,9 18,6 13,11 9,18 10,26 5,27; . w 18,4 20,5 22,5 25,7 26,9 27,11 25,16 23,17 27,15; p B 14,24 30,26 30,29 8,29'],
    // criaturas
    ['corvo', 'Corvo', 'Criaturas', 'd 19 8 5 z; p z 15,9 24,12 23,22 15,26 6,28 2,31 5,22; p V 14,14 20,16 17,23 8,26; p y 23,6 31,9 23,11; r 20 6 2 2 r; l 15 26 14 30 Y; l 19 24 19 30 Y; l 12 30 16 30 Y; l 17 30 21 30 Y; . v 16,5 18,4'],
    ['lobo', 'Lobo', 'Criaturas', 'p G 4,1 11,8 15.5,7 15.5,30 11,25 8,19 3,17; p g 5,4 9,9 6,13; p D 3,17 8,19 11,25 6,21; m; p y 7,13 12,15 8,16; p y 24,13 19,15 23,16; p w 12,18 19,18 18,27 13,27; r 13 24 5 3 k; . w 11,26 20,26'],
    ['serpente', 'Serpente', 'Criaturas', 't 6 27 24 27 e; t 24 27 27 23 e; t 27 23 23 19 e; t 23 19 9 19 e; t 9 19 6 15 e; t 6 15 10 11 e; t 10 11 18 11 e; p e 17,3 25,3 29,8 25,14 17,14; p E 19,13 25,14 29,8 25,10; r 23 6 2 2 r; l 29 9 31 9 r; . y 10,12 14,12 12,20 17,20 21,20 11,28 16,28 21,28; . E 8,28 13,20 19,28'],
    ['aranha', 'Aranha', 'Criaturas', 'l 15 0 15 8 g; l 11 13 3 7 z; l 3 7 1 13 z; l 11 15 2 15 z; l 2 15 1 21 z; l 11 18 3 22 z; l 3 22 3 28 z; l 12 20 8 26 z; l 8 26 9 30 z; m; d 15.5 19 6.5 z; d 15.5 11 4 V; . r 14,10 17,10 13,12 18,12; p r 13,17 18,17 15.5,20; p r 13,23 18,23 15.5,20'],
    ['borboleta', 'Borboleta', 'Criaturas', 'p v 14,15 4,3 1,6 2,13 7,17; p p 11,12 5,6 4,11; p V 14,16 6,18 4,25 9,28 14,21; p c 11,19 7,21 8,25; m; r 14 9 4 16 z; l 14 8 11 3 z; l 17 8 20 3 z; . y 11,3 20,3 3,7 28,7'],
    ['gato', 'Gato', 'Criaturas', 'p z 5,2 11,8 15.5,8 15.5,29 9,27 4,20 4,8; m; p p 6,5 9,9 6,10; p p 25,5 22,9 25,10; d 10 16 2.8 y; d 21 16 2.8 y; r 10 14 1 5 k; r 21 14 1 5 k; r 14 20 3 2 p; l 15 22 12 24 g; l 16 22 19 24 g; l 1 19 6 20 g; l 30 19 25 20 g; l 1 23 6 22 g; l 30 23 25 22 g'],
    ['dragao', 'Dragão', 'Criaturas', 'p R 6,2 13,8 9,10; p R 14,1 18,7 13,8; p r 7,11 14,7 22,9 30,16 29,20 19,20 18,25 21,30 6,30 4,20; p R 7,24 10,18 9,30 6,30; r 16 11 3 3 y; r 17 11 1 3 k; . k 28,16 27,16; l 20 21 29 21 k; . w 21,21 24,21 27,21 22,22 26,22; p o 22,25 27,23 31,26 27,28 30,30 23,29'],
    ['fantasma', 'Fantasma', 'Criaturas', 'd 15.5 11 9.5 w; r 6 11 19 14 w; p w 6,25 6,30 9,27; p w 12,25 12,29 15,26; p w 18,25 18,29 21,26; p w 22,25 24,31 25,25; r 21 11 4 14 g; r 10 10 3 5 k; r 18 10 3 5 k; d 15.5 19 2 k; . c 3,8 28,6 2,18 29,17'],
    // mistério
    ['olho', 'Olho', 'Mistério', 'p w 0,16 7,8 15.5,5 24,8 31,16 24,23 15.5,26 7,23; d 15.5 15.5 7 v; d 15.5 15.5 5 V; d 15.5 15.5 2.8 k; r 12 11 3 3 w; l 15 0 15 3 y; l 6 2 8 5 y; l 25 2 23 5 y; l 15 28 15 31 y; l 6 29 8 26 y; l 25 29 23 26 y'],
    ['mao', 'Mão que vê', 'Mistério', 'r 8 5 4 14 s; r 13 2 4 16 s; r 18 4 4 14 s; r 23 8 3 11 s; p s 3,13 6,12 9,18 9,24 5,19; r 8 16 18 10 s; p s 9,25 25,25 22,31 12,31; p S 23,18 26,18 25,26 21,31 20,31; r 12 5 1 11 S; r 17 5 1 11 S; r 22 8 1 8 S; p w 10,21 16.5,17 23,21 16.5,25; d 16.5 21 2.4 v; . k 16,21 17,21'],
    ['caveira', 'Caveira', 'Mistério', 'd 15.5 13 12 w; r 9 22 14 7 w; p g 24,6 27,14 23,23 20,24 24,15; r 8 11 6 6 k; r 18 11 6 6 k; . r 10,14 11,14 20,14 21,14; p k 15,18 17,18 18,21 14,21; r 11 25 1 4 k; r 14 25 1 4 k; r 17 25 1 4 k; r 20 25 1 4 k'],
    ['mascara', 'Máscara', 'Mistério', 'p w 3,4 15.5,7 15.5,30 9,27 4,18; p v 16,7 28,4 27,18 22,27 16,30; p k 7,12 13,14 8,16; p k 24,16 18,14 23,12; l 9 22 15 20 r; l 16 20 22 24 k; . r 9,17 9,18 9,19; p y 12,2 15.5,0 19,2 15.5,6; . Y 24,8 20,9'],
    ['coracao', 'Coração', 'Mistério', 'p r 15.5,30 2,16 2,8 7,3 12,4 15.5,8 19,4 24,3 29,8 29,16; p p 5,13 5,8 8,6 10,7; p R 29,11 29,16 15.5,30 13,27 24,17'],
    ['rosa', 'Rosa', 'Mistério', 'd 15.5 11 8.5 r; d 15.5 10 6 R; d 15 9.5 4 r; d 15.5 9 1.8 R; p r 7,12 15,19 9,18; p p 24,9 24,14 20,18 21,13; t 15 19 15 30 E; p e 15,24 8,20 5,24 10,27; p e 17,27 23,23 27,26 22,29'],
    ['chave', 'Chave', 'Mistério', 'o 9 9 7 y; o 9 9 6 Y; d 9 9 2.4 r; t 13 13 27 27 y; l 15 14 28 27 Y; t 23 23 27 19 y; t 19 20 22 17 y; . w 4,6 6,4'],
    ['ampulheta', 'Ampulheta', 'Mistério', 'r 6 1 20 4 n; r 6 1 20 1 y; r 6 27 20 4 n; r 6 27 20 1 y; p c 8,5 23,5 22,11 17,16 22,21 23,27 8,27 9,21 14,16 9,11; p y 10,9 21,9 16,15 15,15; r 15 15 1 7 y; p y 15.5,20 21,27 10,27; . w 10,6 11,6 10,23'],
    ['dado', 'Dado', 'Mistério', 'p w 15.5,1 29,8 15.5,15 2,8; p g 2,8 15.5,15 15.5,31 2,23; p G 29,8 15.5,15 15.5,31 29,23; d 15.5 8 1.8 r; d 6 14 1.5 k; d 11 23 1.5 k; d 8.5 18.5 1.5 k; d 20 20 1.5 k; d 25 18 1.5 k; d 20 26 1.5 k; d 25 24 1.5 k'],
    ['livro', 'Livro', 'Mistério', 'p V 1,6 15.5,9 30,6 30,26 15.5,29 1,26; p w 3,4 15,7 15,26 3,23; p g 28,4 16,7 16,26 28,23; l 5 9 12 11 G; l 5 13 12 15 G; l 5 17 12 19 G; o 22 14 4 v; . v 22,14 21,14 22,13; l 19 20 25 19 G'],
    ['pocao', 'Poção', 'Mistério', 'r 12 1 8 4 n; r 13 5 6 7 c; p c 13,11 19,11 27,23 24,30 8,30 5,23; p v 9,19 23,19 26,24 24,29 8,29 6,24; p p 10,20 14,20 10,26; . w 13,6 13,8 12,24 19,22 21,26 16,25; d 20 24 1.4 p'],
    ['correntes', 'Correntes', 'Mistério', 'o 6 6 5 g; o 6 6 4 G; o 13 13 5 g; o 13 13 4 G; o 20 20 5 g; o 20 20 4 G; o 26 26 4.5 g; o 25 6 5 G; o 18 13 4 G; o 6 25 5 G; o 11 19 4 G; . w 3,3 10,10 17,17 24,23'],
    ['vela', 'Vela', 'Mistério', 'p o 15.5,0 20,7 19,12 12,12 11,7; p y 15.5,4 18,9 17,12 14,12; r 15 11 1 4 k; r 11 14 10 13 w; r 18 14 3 13 g; p w 11,14 9,20 11,22; r 5 26 21 3 Y; r 5 26 21 1 y; r 9 29 13 2 N; o 27 24 3 Y'],
    ['sino', 'Sino', 'Mistério', 'r 13 1 5 4 Y; p y 11,5 20,5 23,12 24,21 28,26 3,26 7,21 8,12; p Y 18,5 23,12 24,21 28,26 21,26; r 3 25 26 2 Y; d 15.5 28.5 2.6 n; . w 10,9 10,11 9,14; l 1 10 3 14 c; l 30 10 28 14 c'],
    ['portal', 'Portal', 'Mistério', 'd 15.5 15.5 14.5 V; d 15.5 15.5 12 v; d 14.5 16 9.5 V; d 16 15 7 v; d 15 15.5 4.5 z; . w 15,14 13,17 18,12; . p 6,10 24,20 10,24 21,6; . w 4,16 26,12'],
    ['marionete', 'Marionete', 'Mistério', 'r 4 1 24 3 n; r 4 1 24 1 y; l 6 4 6 17 w; l 25 4 25 17 w; l 13 4 13 8 w; l 18 4 18 8 w; d 15.5 11 4.5 s; r 11 6 9 2 R; r 13 10 2 2 k; r 17 10 2 2 k; l 14 14 17 14 r; r 12 16 8 7 v; r 6 17 6 2 v; r 20 17 6 2 v; . s 5,18 26,18; r 12 23 3 6 V; r 17 23 3 6 V; r 11 29 4 2 N; r 17 29 4 2 N; . y 15,18 15,21'],
    ['coroa', 'Coroa partida', 'Mistério', 'p y 3,25 1,8 8,15 13,5 14,14 12,25; p Y 17,25 19,14 18,6 24,15 30,8 28,25; r 3 25 9 3 r; r 18 25 11 3 r; d 1.8 7 1.6 c; d 29.5 7 1.6 c; . w 5,14 4,19; . g 15,20 14,28 16,9'],
    ['asas', 'Asas', 'Mistério', 'p w 14,8 9,2 1,1 2,7 4,8 2,12 6,13 4,18 9,18 8,23 14,22; p g 4,8 14,13 2,12; p g 6,13 14,18 4,18; m; o 15.5 5 4 y; r 14 9 4 18 y; p y 13,27 18,27 15.5,31'],
    ['infinito', 'Infinito', 'Mistério', 'o 8.5 16 7 v; o 8.5 16 6 p; o 22.5 16 7 v; o 22.5 16 6 p; r 14 13 3 6 p; . w 4,12 27,20 15,15; . y 8,16 22,16 15,5 15,27'],
  ].map(Object.freeze);
  const GRUPOS = [...new Set(SIMBOLOS.map(s => s[2]))], simbolo = k => SIMBOLOS.find(s => s[0] === k) || null;
  const PIPS = { arcano: '..#..,..#..,#####,.###.,#...#', copas: '.#.#.,#####,#####,.###.,..#..', espadas: '..#..,.###.,#####,..#..,.###.', ouros: '..#..,.###.,#####,.###.,..#..', paus: '.###.,.###.,#####,#####,..#..', sangue: '..#..,.###.,.###.,#####,.###.', noite: '..##.,.##..,.##..,.###.,..##.' };
  function grade(t, N) {
    N = N || 32; const g = new Array(N * N).fill(null), poe = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = c === '0' ? null : c; };
    const linha = (x0, y0, x1, y1, f) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) f(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };
    for (const passo of t.split(';')) {
      const q = passo.trim().split(/\s+/), k = q[0], a = q.slice(1);
      if (k === 'r') { for (let y = 0; y < +a[3]; y++) for (let x = 0; x < +a[2]; x++) poe(+a[0] + x, +a[1] + y, a[4]); }
      else if (k === 'd' || k === 'o') { const [X, Y, r] = a.map(Number); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - X, y - Y); if (d <= r + 0.12 && (k === 'd' || d > r - 1.1)) poe(x, y, a[3]); } }
      else if (k === 'l') linha(+a[0], +a[1], +a[2], +a[3], (x, y) => poe(x, y, a[4]));
      else if (k === 't') linha(+a[0], +a[1], +a[2], +a[3], (x, y) => { x = Math.round(x); y = Math.round(y); poe(x, y, a[4]); poe(x + 1, y, a[4]); poe(x, y + 1, a[4]); poe(x + 1, y + 1, a[4]); });
      else if (k === '.') a.slice(1).forEach(p => { const [x, y] = p.split(',').map(Number); poe(x, y, a[0]); });
      else if (k === 'm') { for (let y = 0; y < N; y++) for (let x = 0; x < N / 2; x++) if (g[y * N + x]) g[y * N + N - 1 - x] = g[y * N + x]; }
      else if (k === 'p') { const l = a.slice(1).map(p => p.split(',').map(Number)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [xi, yi] = l[i], [xj, yj] = l[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi + 0.01) d = !d; } if (d) poe(x, y, a[0]); } l.forEach((p, i) => { const s = l[(i + 1) % l.length]; linha(p[0], p[1], s[0], s[1], (x, y) => poe(x, y, a[0])); }); }
    }
    const s = g.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y * N + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => x + i >= 0 && y + j >= 0 && x + i < N && y + j < N && g[(y + j) * N + x + i])) s[y * N + x] = 'k';
    return s;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], W = 48, H = 68, feitas = new Map(), fotos = new Map();
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const grades = new Map(), gradeDe = k => { if (!grades.has(k)) grades.set(k, grade((simbolo(k) || simbolo('estrela'))[3])); return grades.get(k); };
  function pintaSimbolo(c, k, x0, y0) { gradeDe(k).forEach((l, i) => { if (l) { c.fillStyle = COR[l]; c.fillRect(x0 + i % 32, y0 + Math.floor(i / 32), 1, 1); } }); }
  // a foto do mestre vira pixel art: pequena, com menos cores e o pontilhado
  function pintaFoto(c, im) {
    const w = W - 8, h = H - 22, e = Math.max(w / im.naturalWidth, h / im.naturalHeight), t = novo(w, h), d = t.getContext('2d', { willReadFrequently: true }); d.imageSmoothingQuality = 'high'; d.drawImage(im, (w - im.naturalWidth * e) / 2, (h - im.naturalHeight * e) / 2, im.naturalWidth * e, im.naturalHeight * e);
    try { const q = d.getImageData(0, 0, w, h), p = q.data; for (let i = 0; i < p.length; i += 4) { const n = i / 4, b = (BAYER[(Math.floor(n / w) % 4) * 4 + n % w % 4] / 16 - 0.5) * 26; for (let j = 0; j < 3; j++) p[i + j] = Math.round(Math.max(0, Math.min(255, p[i + j] + b)) / 36) * 36; } d.putImageData(q, 0, 0); } catch (e2) { /* imagem de outro site: fica sem o pontilhado */ }
    c.drawImage(t, 4, 11);
  }
  /* o rosto da carta em 48 × 68: a moldura diz a raridade, o fundo diz o naipe */
  function rostoCv(ct, g, aoMudar) {
    ct = rosto(eh(ct) ? ct : {}); g = int(g, 0, 3, 0); const ch = [ct.sb, ct.np, ct.img || '', g].join('|'), f0 = ct.img ? fotos.get(ct.img) : null, pronta = !ct.img || (f0 && f0.ok);
    if (feitas.has(ch) && pronta) return feitas.get(ch);
    const cv = novo(W, H), c = cv.getContext('2d'), n = naipe(ct.np), A = rgb(n[2]), B = rgb(n[3]), bd = RAR_COR[g];
    c.fillStyle = '#17121f'; c.fillRect(1, 0, W - 2, H); c.fillRect(0, 1, W, H - 2); c.fillStyle = bd; c.fillRect(1, 1, W - 2, H - 2); c.fillStyle = '#17121f'; c.fillRect(3, 3, W - 6, H - 6);
    for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
      const r = Math.hypot(x - 23.5, (y - 33.5) * 0.86), v = Math.max(0, Math.min(1, 1 - r / 32)) * 4, k = Math.floor(v + BAYER[(y % 4) * 4 + x % 4] / 16) / 4;
      c.fillStyle = 'rgb(' + A.map((a, i) => Math.round(a + (B[i] - a) * k)).join(',') + ')'; c.fillRect(x, y, 1, 1);
    }
    const pip = (x, y, vira) => { PIPS[n[0]].split(',').forEach((ln, j) => [...ln].forEach((q, i) => { if (q === '#') { c.fillStyle = n[4]; c.fillRect(x + (vira ? 4 - i : i), y + (vira ? 4 - j : j), 1, 1); } })); };
    if (ct.img) { let f = f0; if (!f) { f = { ok: false }; fotos.set(ct.img, f); const im = f.im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { f.ok = true; f.esp.forEach(z => z()); f.esp = []; }; im.onerror = () => { f.ruim = true; }; f.esp = []; im.src = ct.img; } if (f.ok) pintaFoto(c, f.im); else { if (!f.ruim && aoMudar) f.esp.push(aoMudar); if (f.ruim) pintaSimbolo(c, ct.sb, 8, 18); } }
    else { c.fillStyle = n[4]; for (let i = 0; i < 14; i++) { const r = sorteio(ch + i); const x = 5 + Math.floor(r() * 38), y = 5 + Math.floor(r() * 57); if (Math.hypot(x - 23.5, y - 33.5) > 17) { c.globalAlpha = 0.35 + r() * 0.5; c.fillRect(x, y, 1, 1); } } c.globalAlpha = 1; pintaSimbolo(c, ct.sb, 8, 18); }
    pip(5, 5); pip(W - 10, H - 10, true);
    // os enfeites da raridade: cantos (rara), cantos e meio (épica), e o fio de ouro por dentro (lendária)
    c.fillStyle = bd; const canto = (x, y, i, j) => { for (let q = 0; q < 5; q++) { c.fillRect(x + q * i, y, 1, 1); c.fillRect(x, y + q * j, 1, 1); } c.fillRect(x + i, y + j, 1, 1); };
    if (g >= 1) { canto(W - 5, 4, -1, 1); canto(4, H - 5, 1, -1); }
    if (g >= 2) { for (const y of [3, H - 5]) { c.fillRect(21, y, 6, 2); c.fillRect(23, y === 3 ? 5 : y - 1, 2, 1); } }
    if (g >= 3) { c.fillStyle = '#fff3b8'; for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2], [24, 1], [23, H - 2], [1, 34], [W - 2, 34]]) c.fillRect(x, y, 1, 1); c.fillStyle = bd; for (let y = 14; y < H - 14; y += 3) { c.fillRect(4, y, 1, 1); c.fillRect(W - 5, y, 1, 1); } }
    if (pronta || (f0 && f0.ruim)) { if (feitas.size > 400) feitas.clear(); feitas.set(ch, cv); } return cv;
  }
  let costas = null;
  function verso() {
    if (costas) return costas; const cv = costas = novo(W, H), c = cv.getContext('2d'); c.fillStyle = '#17121f'; c.fillRect(1, 0, W - 2, H); c.fillRect(0, 1, W, H - 2); c.fillStyle = '#c8a24a'; c.fillRect(1, 1, W - 2, H - 2); c.fillStyle = '#2a1746'; c.fillRect(3, 3, W - 6, H - 6);
    for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) if ((x + y) % 8 === 0 || (x - y + 80) % 8 === 0) { c.fillStyle = '#4c2c7c'; c.fillRect(x, y, 1, 1); } else if ((x + y) % 8 === 4 && (x - y + 80) % 8 === 4) { c.fillStyle = '#8a5cc8'; c.fillRect(x, y, 1, 1); }
    pintaSimbolo(c, 'olho', 8, 18); return cv;
  }
  // um canvas para pôr na tela (px: a largura). o = { g: o grau, inv, px, verso, nome }
  function el(ct, o) {
    o = o || {}; const cv = novo(W, H), px = o.px || 96; cv.className = 'ctf' + (o.inv ? ' inv' : ''); cv.style.width = px + 'px'; cv.style.height = Math.round(px * H / W) + 'px'; cv.style.imageRendering = 'pixelated'; if (o.inv) cv.style.transform = 'rotate(180deg)';
    if (o.nome) { cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.nome); } else cv.setAttribute('aria-hidden', 'true');
    const pinta = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(o.verso ? verso() : rostoCv(ct, o.g, pinta), 0, 0); }; pinta(); return cv;
  }
  // nas telas montadas em texto: um lugar marcado, que hidratar() troca pelo desenho
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const html = (ct, o) => '<i data-ctf="' + esc(JSON.stringify([ct, o || {}])) + '"></i>';
  function hidratar(raiz) { raiz.querySelectorAll('i[data-ctf]').forEach(i => { try { const [ct, o] = JSON.parse(i.dataset.ctf); i.replaceWith(o.sb ? simboloEl(o.sb, o.px) : el(ct, o)); } catch (e) { i.remove(); } }); }
  function simboloEl(k, px) { const cv = novo(32, 32); cv.style.width = cv.style.height = (px || 48) + 'px'; cv.style.imageRendering = 'pixelated'; cv.setAttribute('aria-hidden', 'true'); pintaSimbolo(cv.getContext('2d'), k, 0, 0); return cv; }

  // as regras do baralho, para o item (na ficha e em Itens)
  function editorBar(cx, x, muda) {
    let b = baralho(x || {}); const D = (t, a, ...f) => { const n = document.createElement(t); for (const k in a || {}) if (k === 'onclick' || k === 'onchange') n[k] = a[k]; else if (k === 'text') n.textContent = a[k]; else n.setAttribute(k, a[k]); n.append(...f); return n; };
    const pinta = () => {
      const num = (k, rot, lo, hi) => D('label', { style: 'display:inline-flex;align-items:center;gap:6px;font-size:13px' }, D('span', { text: rot }), D('input', { type: 'number', min: lo, max: hi, value: b[k], 'data-bar': k, style: 'width:62px;min-height:32px', onchange: ev => { b = baralho(Object.assign({}, b, { [k]: ev.target.value })); muda(b); pinta(); } }));
      const sel = D('select', { 'data-bar': 'e', 'aria-label': 'O especial do baralho', style: 'min-height:32px;max-width:100%', onchange: ev => { b = baralho(Object.assign({}, b, { e: ev.target.value })); muda(b); pinta(); } }, ...ESPECIAIS.map(s => D('option', Object.assign({ value: s[0], text: s[1] + (s[2] ? ': ' + s[2] : '') }, s[0] === b.e ? { selected: '' } : null))));
      cx.replaceChildren(D('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 14px;margin:6px 0' }, num('i', 'No começo da luta', 1, 10), num('p', 'Puxa por turno', 0, 5), num('j', 'Joga por turno', 1, 9), num('m', 'Tamanho da mão', 1, 12), num('lo', 'Deck: mínimo', 1, 40), num('hi', 'Deck: máximo', 1, 60)), D('label', { style: 'display:grid;gap:4px;font-size:13px' }, D('span', { text: 'Especial' }), sel), D('p', { style: 'margin:6px 0 0;font-size:13px;opacity:.85', text: textoBar(b) }));
    };
    pinta(); if (!x) muda(b);
  }

  /* ---------- os 22 arcanos, prontos para o mestre copiar e mudar ---------- [símbolo, nome, texto, onde e o que faz, cor, invertida, animação] */
  const A = (sb, nome, desc, sp, np, inv, mais) => { const s = simbolo(sb); return Object.freeze(Object.assign({ nome: nome || s[1], desc, tipo: 'Ativo', cat: 'classe', td: 'canal', sp, ct: Object.assign({ sb, np }, inv ? { inv } : null) }, mais)); };
  const ARCANOS = Object.freeze([
    A('louco', '', 'Um palhaço de luz dança pelo campo e tira a atenção dos inimigos em volta. Puxa 1 carta.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', c: [['distraido', 1, 'candes', 'a']] }, 'arcano', { ch: 25, d: 0, txt: 'O palhaço se volta para você: quem fica distraído é todo mundo na área.', q: 't' }, { an: 'florada', ct: { sb: 'louco', np: 'arcano', px: 1, inv: { ch: 25, d: 0, txt: 'O palhaço dança para todo mundo: os aliados na área também se distraem.', q: 't' } } }),
    A('mago', '', 'Um raio de arcano acerta um alvo.', { m: 'alvo', al: 8, q: 'i', d: 2 }, 'arcano', null, { an: 'feixe' }),
    A('sacerdotisa', '', 'Um véu cobre a boca do alvo: ele fica em silêncio.', { m: 'alvo', al: 6, q: 'i', c: [['silenciado', 1, 'candes', 'a']] }, 'copas', null, { an: 'selo' }),
    A('imperatriz', '', 'Um jardim de espinhos nasce no chão. Quem está ali se machuca e fica lento.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', d: 2, c: [['lento', 1, null, 'a']], z: { fx: 'espinhos', t: 2 } }, 'paus', null, { an: 'brotar' }),
    A('imperador', '', 'Um soldado de ouro luta por você durante 3 turnos.', { m: 'ponto', al: 3, inv: { nome: 'Soldado de Ouro', cor: '#e0b040', tam: 1, vida: 12, n: 1, t: 3, dn: 2 } }, 'ouros', null, { an: 'selo' }),
    A('papa', '', 'Um círculo sagrado protege você e os aliados em volta.', { m: 'volta', r: 2, q: 'a', c: [['protegido', 2, null, 'a']] }, 'ouros', null, { an: 'aura' }),
    A('enamorados', '', 'Um fio vermelho puxa o alvo para perto de você e o deixa enfeitiçado.', { m: 'alvo', al: 6, q: 'i', c: [['enfeiticado', 1, 'candes', 'a']], mv: { k: 'puxa', d: 2 } }, 'copas', null, { an: 'corrente' }),
    A('carro', '', 'Um carro de luz atravessa o campo, machuca e empurra quem estiver na frente.', { m: 'si', f: 'line', r: 6, q: 'i', d: 2, mv: { k: 'empurra', d: 1 } }, 'espadas', { ch: 25, d: 1, txt: 'O carro perde o freio: mais forte, mas pega quem estiver na linha, aliado ou não.', q: 't' }, { an: 'onda' }),
    A('forca', '', 'Uma leoa de luz salta da carta e luta por 2 turnos.', { m: 'ponto', al: 3, inv: { nome: 'Leoa de Luz', cor: '#f0a030', tam: 1, vida: 10, n: 1, t: 2, dn: 3 } }, 'ouros', null, { an: 'garra' }),
    A('eremita', '', 'A lanterna do Eremita ofusca quem olha para ela.', { m: 'volta', r: 3, q: 'i', c: [['cego', 1, 'DES', 'a']] }, 'noite', null, { an: 'bmbluz' }),
    A('roda', '', 'A roda gira a seu favor: o próximo dado do alvo rola duas vezes e fica com o maior. Puxa 1 carta.', { m: 'alvo', al: 6, q: 'a', ex: { k: 'sorte' } }, 'arcano', { ch: 30, d: 0, txt: 'A roda gira ao contrário: o mestre escolhe em quem a sorte cai.' }, { ct: { sb: 'roda', np: 'arcano', px: 1, inv: { ch: 30, d: 0, txt: 'A roda gira ao contrário: o mestre escolhe em quem a sorte cai.' } } }),
    A('justica', '', 'Uma espada de luz cai sobre quem te feriu.', { m: 'alvo', al: 8, q: 'i', d: 3 }, 'espadas', { ch: 25, d: 1, txt: 'A balança pende: bate mais forte, e você leva metade do dano (o mestre aplica).' }, { an: 'espadas' }),
    A('enforcado', '', 'Fios de luz penduram o alvo de cabeça para baixo.', { m: 'alvo', al: 6, q: 'i', c: [['preso', 1, 'candes', 'a']] }, 'noite', null, { an: 'corrente' }),
    A('morte', '', 'A foice desce. Contra quem está com pouca Vida, o mestre pode dar crítico.', { m: 'alvo', al: 6, q: 'i', d: 4 }, 'sangue', { ch: 25, d: -2, txt: 'A Morte olha para você: o golpe é fraco, mas você puxa 2 cartas.' }, { an: 'corte', custo: { b: 'Mana', v: 4 } }),
    A('temperanca', '', 'A água das duas taças fecha as feridas de um aliado.', { m: 'alvo', al: 6, q: 'a', cu: 2 }, 'copas', null, { an: 'cura' }),
    A('diabo', '', 'Correntes de fumaça marcam o alvo: ele se machuca e fica amaldiçoado.', { m: 'alvo', al: 6, q: 'i', d: 2, c: [['amaldicoado', 2, null, 'a']] }, 'sangue', { ch: 40, d: 2, txt: 'Um pacto: muito mais forte, mas a maldição cobra você também (o mestre diz como).' }, { an: 'caveira' }),
    A('torre', '', 'Um raio racha a torre: dano em área, e quem está embaixo cai.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', d: 3, c: [['caido', 1, 'vigor', 'a']] }, 'espadas', { ch: 25, d: 1, txt: 'A torre cai para todos os lados: mais forte, e pega aliados também.', q: 't' }, { an: 'raioceu', custo: { b: 'Mana', v: 3 } }),
    A('estrela', '', 'Uma estrela cai do céu num alvo distante.', { m: 'alvo', al: 10, q: 'i', d: 3 }, 'noite', null, { an: 'queda' }),
    A('lua', '', 'Uma lua de mentira confunde o alvo.', { m: 'alvo', al: 6, q: 'i', c: [['confuso', 1, 'candes', 'a']] }, 'noite', { ch: 35, d: 0, txt: 'A lua engana quem lançou: o alvo é sorteado pelo mestre.' }, { an: 'nevoa' }),
    A('sol', '', 'Um clarão de meio-dia queima e cega.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', d: 2, c: [['cego', 1, 'DES', 'a']] }, 'ouros', null, { an: 'bmbluz' }),
    A('julgamento', '', 'A trombeta soa: quem está em volta se machuca e cai.', { m: 'volta', r: 3, q: 'i', d: 2, c: [['caido', 1, 'vigor', 'a']] }, 'ouros', null, { an: 'ondas', custo: { b: 'Mana', v: 3 } }),
    A('mundo', '', 'Um ciclo se fecha. Puxa 3 cartas.', { m: 'si', q: 'a' }, 'paus', null, { an: 'aura', ct: { sb: 'mundo', np: 'paus', px: 3 } }),
  ]);

  const api = { RAR, RAR_COR, NAIPES, naipe, ESPECIAIS, PRONTOS, PADRAO, SIMBOLOS, GRUPOS, ARCANOS, MAX_TIRAGEM, simbolo, rosto, normCt, normCj, ehCartomante, secreta, inverter, baralho, textoBar, itensDe, naMao, barDe, cartasDe, combosDe, copias, deck, total, montado, porNoDeck, porCopia, avisoDeck,
    ler, trava, jogar, situacao, travaCombo, combinar, podeEspecial, especial, maisUma, recomecar, grade, editorBar, el, html, hidratar, simboloEl, rostoCv, W, H };
  (root.TC || (root.TC = {})).cartas = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
