/* =======================================================================
   TC.cartas (lote 526) — as cartas da Cartomante: a carta, a combinação, o baralho (item), o deck, a mão e a tiragem, e o
   desenho em pixel art. As contas não tocam na tela (rodam no Node); o desenho usa canvas.

   A CARTA é uma habilidade com ct: { sb: o símbolo, img: uma imagem no lugar dele, np: a região (a cor do fundo), tp: o tipo (a borda),
     px: quantas cartas ela puxa quando sai, inv: { ch: a chance de sair invertida (%), txt, d: tiers a mais ou a menos, q: quem
     pega, ef: { sp, desc }: um efeito só do lado invertido },
     (lote 527) sc: quantas cartas da mão ela sacrifica · dz: { px, mn, txt }: o que faz se for descartada · eco: repete a carta
     jogada antes, 1 tier mais fraca · gu: pode ser guardada (fora da mão até a rodada seguinte) · eq: { a: { FOR: 2 }, t }: os
     atributos que dá, por t rodadas (0: até o fim da luta) · tt: em alguém, 's' sempre com teste, 'n' sempre direto, '' pergunta ·
     se: [{ s: 'ultima' | 'naipe' | 'inv', k: 'tier' | 'puxa' | 'custo' | 'txt', n, txt }]: o que ganha se… }.
     A raridade é o grau dela: Básico é Comum, Avançado é Rara, Supremo é Épica, Absoluto é Lendária.
   A COMBINAÇÃO é uma habilidade com cj: { l: 2 a 4 casas, o: 1 se a ordem importa, sg: 1 se é secreta até sair a primeira vez }.
     Uma casa é uma carta { m: o molde, n, sb, np, img }, qualquer carta de uma região { k: 'n', np } ou de um tipo { k: 't', tp }.
   O BARALHO é um item com bar: { i: cartas no começo da luta, p: puxa por turno, j: joga por turno, m: tamanho da mão,
     lo e hi: o mínimo e o máximo do deck, e: o especial ('' | 'troca' | 've' | 'virar' | 'sorte') }. (lote 527) Nada disso trava
     mais: passar do limite só avisa. (lote 534) Menos o tamanho da mão, que é limite mesmo.
   O DECK fica na ficha: ficha.deck = { q: { habilidade: cópias que tem }, d: { habilidade: cópias no deck }, fora: [as cartas que o
     jogador tirou de vez, para dar para voltar atrás] }.
   A LUTA fica no estado: estado.ct = { cb: o combate, k: a rodada, m: [[hab, invertida]], g: [[hab, invertida, rodada]] as
     guardadas, mt: o monte, ds: o descarte, tr: a tiragem (as jogadas, em ordem), a: 1 se já puxou a mão, pu: puxadas na rodada,
     j: jogadas na rodada, ek: a rodada do especial, n: quantas já puxou, q: embaralhadas, dk: a assinatura do deck, i: a última
     jogada }. (lote 527) Nada é puxado sozinho: a luta começa com a mão vazia e quem joga clica em "Puxar a mão".
   ======================================================================= */
(function (root) {
  'use strict';
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const int = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== null && v !== '' ? Math.max(a, Math.min(b, n)) : d; };
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const RAR = Object.freeze(['Comum', 'Rara', 'Épica', 'Lendária']), RAR_COR = Object.freeze(['#c9bda0', '#5fa8f0', '#b478f0', '#ffcf4a']);
  const NAIPES = Object.freeze([['arcano', 'Arcano', '#3a2160', '#8a4fc0', '#e8c8ff'], ['copas', 'Copas', '#123a5e', '#3a86b8', '#bfeaff'], ['espadas', 'Espadas', '#272e42', '#717f9e', '#e4ecfa'], ['ouros', 'Ouros', '#4a2c0c', '#c0802a', '#ffe9a0'], ['paus', 'Paus', '#1e3416', '#5a8c32', '#d8f4a0'], ['sangue', 'Sangue', '#3c0a16', '#a82a3a', '#ffc0b0'], ['noite', 'Noite', '#0c0e1c', '#30365a', '#aab4e8'],
    ['eterea', 'Etérea', '#0c3a44', '#58c8d0', '#e8ffff'], ['tempo', 'Tempo', '#33240f', '#3f9a8a', '#ffd98a'], ['inferno', 'Inferno', '#240808', '#d8541c', '#ffd060'], ['tempestade', 'Tempestade', '#141a4a', '#4a6ae0', '#fff07a'], ['ilusao', 'Ilusão', '#3a0c34', '#d0509c', '#ffd0ec'], ['ferrugem', 'Ferrugem', '#26160f', '#96562e', '#f0c090'],
    ['divino', 'Divino', '#6a5420', '#e8d090', '#fffdf0'], ['heroi', 'Herói', '#0a4a9a', '#46a0ff', '#ffe27a'], ['vilao', 'Vilão', '#14061e', '#6a1a78', '#ff5a6a'], ['realeza', 'Realeza', '#4a0a2a', '#b01e5a', '#ffd45a'], ['monstro', 'Monstro', '#1a2a0c', '#7a9a1a', '#ff8a5a'], ['morte', 'Morte', '#101412', '#4e6a5e', '#d8ffe0'],
    ['abismo', 'Abismo', '#04060c', '#123a5a', '#46ffd8'], ['natureza', 'Natureza', '#0c3a1c', '#2ea04a', '#ccffb0'], ['mar', 'Mar', '#062a3c', '#1494a0', '#b8fff0'], ['gelo', 'Gelo', '#2a4a6a', '#a0d0ea', '#ffffff'], ['maquina', 'Máquina', '#2a2420', '#8a7a6a', '#5affe0'], ['sonho', 'Sonho', '#3a2a6a', '#a890f0', '#ffe0ff']]);
  /* (lote 534) A COR É A REGIÃO da carta: de onde ela vem ou quem ela é. As de antes continuam; os grupos só arrumam a escolha.
     O Bruno pode criar as dele: a região própria mora inteira na carta, em np = 'c:#rrggbb:Nome'. */
  const REGIOES = Object.freeze([['Quem ou o quê', ['arcano', 'divino', 'heroi', 'vilao', 'realeza', 'monstro', 'morte', 'maquina']], ['De onde vem', ['eterea', 'abismo', 'inferno', 'natureza', 'mar', 'gelo', 'tempestade', 'noite', 'sonho', 'tempo', 'ilusao', 'sangue', 'ferrugem']], ['Os naipes', ['copas', 'espadas', 'ouros', 'paus']]]);
  const mistura = (h, com, k) => '#' + [1, 3, 5].map((p, i) => Math.round(parseInt(h.slice(p, p + 2), 16) * (1 - k) + com[i] * k).toString(16).padStart(2, '0')).join('');
  const proprias = new Map();
  function propria(k) { const m = typeof k === 'string' && k.length < 60 && /^c:(#[0-9a-f]{6}):([^<>"&]{1,24})$/.exec(k); if (!m) return null; if (!proprias.has(k)) proprias.set(k, Object.freeze([k, m[2], mistura(m[1], [12, 8, 18], 0.68), m[1], mistura(m[1], [255, 255, 255], 0.72)])); return proprias.get(k); }
  const regiaoNova = (nome, cor) => { const n = txt(String(nome || '').replace(/[<>"&]/g, ''), 24), c = String(cor || '').toLowerCase(); return n && /^#[0-9a-f]{6}$/.test(c) ? 'c:' + c + ':' + n : ''; };
  const naipe = k => NAIPES.find(n => n[0] === k) || propria(k) || NAIPES[0];
  const ESPECIAIS = Object.freeze([['', 'Nenhum', ''], ['troca', 'Trocar uma carta', '1 vez por turno, devolve uma carta da mão e puxa outra'], ['ve', 'Ver a próxima', 'a carta de cima do monte fica sempre à vista'],
    ['virar', 'Virar uma carta', '1 vez por turno, inverte uma carta da mão (as que podem)'], ['sorte', 'Mão do destino', 'dobra a chance de sair invertida']]);
  const MAX_TIRAGEM = 6;

  /* ---------- a carta e a combinação ---------- */
  const imgOk = u => typeof u === 'string' && u.length < 700000 && /^(https?:\/\/|data:image\/|\.{0,2}\/)/.test(u);
  // (lote 527) os tipos: cada um tem a sua borda. [id, nome, o que é]
  const TIPOS = Object.freeze([['', 'Magia', 'a carta comum'], ['equip', 'Equipamento', 'arma ou proteção'], ['npc', 'Invocação', 'chama alguém'], ['lugar', 'Lugar', 'muda o cenário'], ['arm', 'Armadilha', 'espera no chão']]);
  const tpOk = v => (typeof v === 'string' && v && TIPOS.some(t => t[0] === v) ? v : ''), nomeTipo = k => (TIPOS.find(t => t[0] === (k || '')) || TIPOS[0])[1];
  const ATRS = Object.freeze([['FOR', 'Força'], ['DES', 'Destreza'], ['VIT', 'Vitalidade'], ['CAN', 'Canalização'], ['AGI', 'Agilidade'], ['ESQ', 'Esquiva'], ['FUR', 'Furtividade'], ['PER', 'Percepção'], ['DFF', 'Defesa física'], ['DFM', 'Defesa mágica']]);
  // (lote 550) "Fica melhor se…": a lista é uma só, para cartas, habilidades e itens (TC.condicoes). Sem ela na página, o que veio fica como veio
  const Cd = () => (root.TC && root.TC.condicoes) || (typeof require === 'function' ? require('./condicoes.js') : null);
  const rosto = x => { const o = { sb: typeof x.sb === 'string' && /^[a-z0-9_]{1,24}$/i.test(x.sb) ? x.sb : 'estrela', np: naipe(x.np)[0] }, t = tpOk(x.tp); if (t) o.tp = t; if (imgOk(x.img)) o.img = x.img; return o; };
  function normEq(x) {
    if (!eh(x) || !eh(x.a)) return null; const a = {}; for (const [k] of ATRS) { const v = int(x.a[k], -99, 999, 0); if (v) a[k] = v; }
    if (!Object.keys(a).length) return null; const o = { a, t: int(x.t, 0, 20, 0) };
    // (lote 543) us: quantos usos ela aguenta antes de quebrar; hb: as habilidades da arma (cada uma gasta um uso). Sem hb, gasta ao atacar
    { const us = int(x.us, 0, 9, 0), hb = (Array.isArray(x.hb) ? x.hb : []).filter(y => eh(y) && txt(y.n, 40)).slice(0, 4).map(y => { const z = { n: txt(y.n, 40) }, d = txt(y.d, 300); if (d) z.d = d; if (eh(y.sp)) z.sp = y.sp; return z; }); if (us) o.us = us; if (us && hb.length) o.hb = hb; }
    if (x.p) { o.p = 1; const f = {}; for (const k in a) { const v = eh(x.f) ? int(x.f[k], -99, 999, 0) : 0; if (v) f[k] = v; } if (Object.keys(f).length) o.f = f; }      // (lote 530) em %: f = quanto dá a quem não tem o atributo
    return o;
  }
  /* (lote 564) a busca: o quê (uma casa: a carta, a cor ou o tipo) + { q: quantas (9: todas, só para o topo), pa: 'mao' | 'topo', es: quem
     joga escolhe (sem isso, vem a primeira que aparecer), ds: procura no descarte também } */
  function normBu(x) { const c = eh(x) ? normCasa(x) : null; if (!c) return null; const o = Object.assign(c, { pa: x.pa === 'topo' ? 'topo' : 'mao' }), n = int(x.q, 1, 9, 1); o.q = n > 3 ? (o.pa === 'topo' ? 9 : 3) : n; if (x.es && o.q < 9 && o.k) o.es = 1; if (x.ds) o.ds = 1; return o; }
  function normCt(x) {
    if (!eh(x)) return null;
    const o = rosto(x), px = int(x.px, 0, 3, 0); if (px) o.px = px;
    if (eh(x.inv)) {
      o.inv = { ch: int(x.inv.ch, 5, 100, 25), d: int(x.inv.d, -3, 3, 0) }; const t = txt(x.inv.txt, 300); if (t) o.inv.txt = t; if (['i', 'a', 't'].includes(x.inv.q)) o.inv.q = x.inv.q;
      { const f = eh(x.inv.fx) ? x.inv.fx : null, z = {}; if (f) { if (/^[a-z]{3,10}$/.test(f.an || '')) z.an = f.an; if (/^#[0-9a-f]{6}$/i.test(f.cor || '')) z.cor = f.cor; if (/^[A-Z]{3,8}$/.test(f.el || '')) z.el = f.el; if (/^[a-zA-Z]{2,12}$/.test(f.mk || '')) z.mk = f.mk; if (f.ja) z.ja = 1; if (Object.keys(z).length) o.inv.fx = z; } }      // (lote 594) a animação, a cor, o elemento e a marca dela; ja: veio do criador (o que falta é automático)
      if (eh(x.inv.ef) && eh(x.inv.ef.sp)) { o.inv.ef = { sp: x.inv.ef.sp }; const d = String(x.inv.ef.desc || '').slice(0, 600).trim(); if (d) o.inv.ef.desc = d; }
    }
    // (lote 566) a evolução: o nível 1 é ela; cada tier a mais sobe um nível, que pode ter outro nome, outra imagem do TOKEN da invocação (img, ou sb: um retrato) e outros números. A frente da carta nunca muda (Dalmo, 1 jan.). inv.ev: o nível em que a invertida já chega
    { const ev = (Array.isArray(x.ev) ? x.ev : []).slice(0, 4).map(y => { const z = {}, n = eh(y) ? txt(y.n, 80) : ''; if (n) z.n = n; if (eh(y) && imgOk(y.img)) z.img = y.img; else if (eh(y) && typeof y.sb === 'string' && /^[a-z0-9_]{1,24}$/i.test(y.sb)) z.sb = y.sb; if (eh(y) && imgOk(y.ti)) { z.img = y.ti; delete z.sb; } { const iv = eh(y) ? normNivel(y.iv) : null; if (iv) z.iv = iv; } return z; }); while (ev.length && !Object.keys(ev[ev.length - 1]).length) ev.pop(); if (ev.length) o.ev = ev; }
    if (o.inv) { const n = int(x.inv.ev, 1, 5, 1); if (n > 1) o.inv.ev = n; if (x.inv.cu != null && x.inv.cu !== '') o.inv.cu = int(x.inv.cu, 0, 20, 0); }
    const sc = int(x.sc, 0, 3, 0); if (sc) o.sc = sc; if (x.eco) o.eco = 1; if (x.gu) o.gu = 1; if (eh(x.sq)) { o.sq = { d: int(x.sq.d, 0, 3, 1) }; if (x.sq.ss) o.sq.ss = 1; } if (x.tt === 's' || x.tt === 'n') o.tt = x.tt;
    if (eh(x.dz)) { const d = {}, a = int(x.dz.px, 0, 3, 0), m = int(x.dz.mn, 0, 20, 0), t = txt(x.dz.txt, 200); if (a) d.px = a; if (m) d.mn = m; if (t) d.txt = t; if (Object.keys(d).length) o.dz = d; }
    const e = normEq(x.eq); if (e) o.eq = e;
    // (lote 564) bu: busca no deck; ul: o último suspiro (a invocação caiu); fu: a fusão (as invocações que saem para ela chegar)
    { const b = normBu(x.bu); if (b) o.bu = b; }
    if (eh(x.ul)) { const u = {}, a = int(x.ul.px, 0, 3, 0), m = int(x.ul.mn, 0, 20, 0), t = txt(x.ul.txt, 200), b = normBu(x.ul.bu); if (a) u.px = a; if (m) u.mn = m; if (b) u.bu = b; if (t) u.txt = t; if (Object.keys(u).length) o.ul = u; }
    { const fu = (Array.isArray(x.fu) ? x.fu : []).map(normCasa).filter(Boolean).slice(0, 3); if (fu.length > 1) o.fu = fu; }
    const se = Cd() ? Cd().norm(x.se, 'carta') : (Array.isArray(x.se) ? x.se : []).filter(eh).slice(0, 3); if (se.length) o.se = se;
    return o;
  }
  // a casa de uma combinação: uma carta, uma cor ou um tipo
  const nomeCasa = c => c.k === 'n' ? 'Qualquer carta da região ' + naipe(c.np)[1] : c.k === 't' ? 'Qualquer carta de ' + nomeTipo(c.tp) : c.n;
  function normCasa(y) {
    if (!eh(y)) return null; if (y.k === 'n') { const o = { k: 'n', sb: 'qualquer', np: naipe(y.np)[0] }; o.n = nomeCasa(o); return o; }
    if (y.k === 't') { const o = { k: 't', sb: 'qualquer', np: 'arcano', tp: tpOk(y.tp) }; o.n = nomeCasa(o); return o; }
    return typeof y.m === 'string' && y.m ? Object.assign({ m: y.m.slice(0, 40), n: txt(y.n, 80) || 'Carta' }, rosto(y)) : null;
  }
  function normCj(x) {
    if (!eh(x)) return null;
    const o = { l: (Array.isArray(x.l) ? x.l : []).map(normCasa).filter(Boolean).slice(0, 4) }; if (x.o) o.o = 1; if (x.sg) o.sg = 1; const px = int(x.px, 0, 3, 0); if (px) o.px = px; return o;
  }
  // o tipo da carta: o que o mestre marcou; sem marcar, o que ela faz diz
  const tipoDe = h => { const c = (h && h.ct) || {}, s = (h && h.sp) || {}; return tpOk(c.tp) || (c.eq ? 'equip' : s.inv ? 'npc' : s.arm ? 'arm' : ''); };
  const face = h => { const t = tipoDe(h); return t && h.ct.tp !== t ? Object.assign({}, h.ct, { tp: t }) : h.ct; };
  /* (lote 530) o que a carta mostra na raridade g: cada uma pode ter outro nome e outro desenho (o resto segue a anterior) */
  const visual = x => { if (!eh(x)) return null; const o = {}, r = rosto(x); if (x.sb) o.sb = r.sb; if (x.np) o.np = r.np; if (r.img) o.img = r.img; return Object.keys(o).length ? o : null; };
  function naRaridade(h, g) {
    let nome = h.nome, ct = h.ct; if (!ct) return h; for (const x of (Array.isArray(h.graus) ? h.graus : []).slice(0, g)) { if (!x) continue; if (x.nome) nome = x.nome; if (eh(x.ct)) { ct = Object.assign({}, ct, x.ct); if (x.ct.sb && !x.ct.img) delete ct.img; } }
    return nome === h.nome && ct === h.ct ? h : Object.assign({}, h, { nome, ct });
  }
  const ehCartomante = s => /cartomant/i.test(String(s || ''));
  const secreta = (h, usos) => !!(h && h.cj && h.cj.sg && !(usos > 0));
  // a carta invertida: muda a força e quem ela pega (o texto conta o resto). sp já no grau dela
  function inverter(ct, sp) {
    const v = ct && ct.inv; if (v && v.ef) return JSON.parse(JSON.stringify(v.ef.sp)); if (!v || !sp) return sp || null;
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
  /* (lote 527) tirar n cópias da carta para sempre: → { deck, habilidades } para gravar na ficha. Tirou todas: a carta sai da ficha e
     fica em deck.fora (com quantas eram), para dar para voltar atrás */
  function tirar(f, id, n) {
    const h = cartasDe(f).find(x => x.id === id); if (!h) return null; const tem = copias(f, id), dk = Object.assign({}, eh(f.deck) ? f.deck : {}), q = Object.assign({}, eh(dk.q) ? dk.q : {}), d = eh(dk.d) ? Object.assign({}, dk.d) : null, k = Math.min(tem, int(n, 1, 9, 1)), fica = tem - k; let habs = f.habilidades;
    if (fica > 0) { if (fica > 1) q[id] = fica; else delete q[id]; if (d && d[id] > fica) d[id] = fica; }
    else { delete q[id]; if (d) delete d[id]; habs = f.habilidades.filter(x => !x || x.id !== id); dk.fora = (Array.isArray(dk.fora) ? dk.fora : []).concat([{ h, q: tem }]).slice(-40); }
    dk.q = q; if (d) dk.d = d; return { deck: dk, habilidades: habs };
  }
  const deFora = f => (f && eh(f.deck) && Array.isArray(f.deck.fora) ? f.deck.fora : []).filter(x => eh(x) && eh(x.h) && eh(x.h.ct));
  function devolver(f, i) {
    const l = deFora(f), x = l[i]; if (!x) return null; const dk = Object.assign({}, f.deck, { fora: l.filter((y, j) => j !== i) }); if (!dk.fora.length) delete dk.fora;
    if (x.q > 1) dk.q = Object.assign({}, eh(dk.q) ? dk.q : {}, { [x.h.id]: int(x.q, 1, 9, 1) }); return { deck: dk, habilidades: (f.habilidades || []).filter(y => !y || y.id !== x.h.id).concat([x.h]) };
  }
  function avisoDeck(f) { const b = barDe(f) || PADRAO, n = total(deck(f)); return n < b.lo ? 'Faltam ' + (b.lo - n) + ' para o mínimo do baralho (' + b.lo + ').' : n > b.hi ? 'Passou do máximo do baralho (' + b.hi + '). Tire ' + (n - b.hi) + '.' : ''; }

  /* ---------- a luta ---------- */
  function sorteio(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function embaralhar(l, s) { const a = l.slice().sort(), r = sorteio(s); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const lista = d => Object.keys(d).sort().flatMap(k => new Array(d[k]).fill(k));
  const copia = s => Object.assign({}, s, s.pb ? { pb: s.pb.slice() } : null, s.rv ? { rv: s.rv.slice() } : null, { m: s.m.map(x => x.slice()), g: (s.g || []).map(x => x.slice()), mt: s.mt.slice(), ds: s.ds.slice(), tr: s.tr.slice() });
  // puxa n cartas; o monte vazio recebe o descarte embaralhado. (lote 534) o limite da mão é limite mesmo: com 3 de 4, puxar 2 traz só 1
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
  const acaso = () => Math.random().toString(36).slice(2, 8);
  function nova(f, ctx, quem, sx) {
    const d = deck(f), s = { cb: ctx.cb || null, k: ctx.cb ? ctx.r || 1 : null, m: [], g: [], mt: [], ds: [], tr: [], a: 0, pu: 0, j: 0, ek: null, n: 0, q: 0, dk: assina(d) }; if (sx) s.sx = sx;
    s.mt = embaralhar(lista(d), quem + '|' + s.cb + '|0|' + (sx || '')); return s;
  }
  const assina = d => lista(d).join(',');
  /* o estado de agora: outra luta, tudo de volta ao monte e a mão vazia; rodada nova, as contas zeram e as guardadas voltam para a
     mão. Nada é puxado sozinho (lote 527). ctx = { cb, r }; quem: o id do personagem (para o sorteio) */
  function ler(f, estado, ctx, quem) {
    ctx = ctx || {}; const e = eh(estado) && eh(estado.ct) ? estado.ct : null, cb = ctx.cb || null, r = ctx.r || 1;
    /* (lote 534) a luta começou: a mão, o monte e o descarte de antes dela continuam (só as contas da rodada zeram). Antes, o combate
       refazia o baralho inteiro e a mão puxada sumia. De uma luta para outra, ou no fim dela, tudo volta ao monte, como sempre */
    // (lote 592) o descarte de antes da luta volta para o monte: ela começa só com a mão que a pessoa puxou
    if (e && cb && !e.cb && e.dk === assina(deck(f)) && (e.a || (Array.isArray(e.m) && e.m.length))) return ler(f, { ct: Object.assign({}, e, Array.isArray(e.ds) && e.ds.length ? { mt: embaralhar((Array.isArray(e.mt) ? e.mt : []).concat(e.ds), quem + '|' + cb + '|0'), ds: [] } : null, { cb, k: r, pu: 0, j: 0, ek: null, tr: [], jg: [], ul: [], g: (Array.isArray(e.g) ? e.g : []).map(x => (Array.isArray(x) ? [x[0], x[1], r] : x)) }) }, ctx, quem);
    if (!e || (e.cb || null) !== cb || (!cb && e.dk !== assina(deck(f)))) return nova(f, ctx, quem);      // (lote 563) o mestre voltar uma rodada não refaz mais o baralho: a mão continua
    const resta = {}; for (const h of cartasDe(f)) resta[h.id] = copias(f, h.id);      // nunca mais cópias do que a ficha tem (a que foi tirada de vez some daqui)
    const cabe = id => typeof id === 'string' && resta[id] > 0 && resta[id]-- > 0, pares = l => (Array.isArray(l) ? l : []).filter(x => Array.isArray(x) && cabe(x[0])), tem = new Set(Object.keys(resta));
    const rv = Array.isArray(e.rv) && cabe(e.rv[0]) ? [e.rv[0], e.rv[1] ? 1 : 0] : null;      // (lote 564) a reservada
    const m = pares(e.m).map(x => [x[0], x[1] ? 1 : 0]), g = pares(e.g).map(x => [x[0], x[1] ? 1 : 0, int(x[2], 0, 9999, 0)]), ids = l => (Array.isArray(l) ? l : []).slice(0, 200).filter(cabe);
    const s = { cb, k: e.k == null ? null : e.k, m, g, mt: ids(e.mt), ds: ids(e.ds), tr: (Array.isArray(e.tr) ? e.tr : []).filter(x => tem.has(x)).slice(-MAX_TIRAGEM), a: e.a || m.length || (e.a == null && e.n > 0) ? 1 : 0, pu: int(e.pu, 0, 99, 0),
      j: int(e.j, 0, 99, 0), ek: e.ek == null ? null : e.ek, n: int(e.n, 0, 9999, 0), q: int(e.q, 0, 999, 0), dk: e.dk || '' };
    if (rv) s.rv = rv; { const jg = (Array.isArray(e.jg) ? e.jg : []).filter(x => tem.has(x)).slice(-80), pb = (Array.isArray(e.pb) ? e.pb : []).filter(x => typeof x === 'string' && tem.has(x.replace(/^u:/, ''))).slice(0, 6), ul = (Array.isArray(e.ul) ? e.ul : []).filter(x => typeof x === 'string').slice(-40); if (jg.length) s.jg = jg; if (pb.length) s.pb = pb; if (ul.length) s.ul = ul; }
    if (e.sx) s.sx = String(e.sx).slice(0, 12); if (e.i) s.i = e.i; { const rg = (Array.isArray(e.rg) ? e.rg : []).filter(x => m.some(y => y[0] === x)).slice(0, 12); if (rg.length) s.rg = rg; }      // (lote 550) as que voltaram do descarte para a mão
    if (cb && r < s.k) { s.k = r; s.g = s.g.map(x => [x[0], x[1], Math.min(x[2], r)]); }
    // (lote 563) a guardada só volta se couber na mão; sem lugar, ela espera na guarda
    if (cb && r > s.k) { const lim = (barDe(f) || PADRAO).m; s.g = s.g.filter(x => { if (x[2] < r && s.m.length < lim) { s.m.push([x[0], x[1]]); return false; } return true; }); s.k = r; s.pu = 0; s.j = 0; s.ek = null; }
    return s;
  }
  const puxarMao = (f, s, quem) => { const z = copia(s), b = barDe(f) || PADRAO, n = puxa(z, b.i, f, quem); z.a = 1; return { n, s: z }; };
  function puxar(f, s, n, quem) { const z = copia(s), k = puxa(z, n, f, quem); z.a = 1; if (z.cb) z.pu += k; return { n: k, s: z }; }
  // quantas ainda pode puxar nesta rodada, pela regra do baralho
  const faltaPuxar = (f, s) => (s.cb && s.a ? Math.max(0, (barDe(f) || PADRAO).p - s.pu) : 0);
  // (lote 534) quantas cabem na mão, e quantas o botão de puxar traz: as que faltam da rodada, ou o tanto que o baralho puxa, até encher a mão
  const cabem = (f, s) => Math.max(0, (barDe(f) || PADRAO).m - s.m.length);
  const quantasPuxa = (f, s) => Math.min(cabem(f, s), faltaPuxar(f, s) || Math.max(1, (barDe(f) || PADRAO).p));
  /* os avisos: '' = dentro da regra. Quem confirma, passa (o mestre às vezes não avança o turno) */
  function avisoPuxar(f, s, n) {
    const b = barDe(f) || PADRAO, l = []; if (s.cb && s.a && s.pu + n > b.p) l.push(b.p ? 'Olha, você já puxou o máximo desta rodada (' + b.p + ').' : 'O seu baralho não puxa carta por rodada.');
    return l.length ? l.join(' ') + ' Tem certeza que quer puxar mais ' + (n === 1 ? 'uma' : n) + '?' : '';
  }
  const avisoJogar = (f, s) => { const b = barDe(f) || PADRAO; return s.cb && s.j >= b.j ? 'Você já lançou ' + (b.j === 1 ? 'a sua carta' : 'as suas ' + cs(b.j)) + ' desta rodada. Tem certeza que quer lançar mais uma?' : ''; };
  // por que não dá para jogar esta carta agora ('' = dá)
  function trava(f, s, id) {
    if (!s.m.some(x => x[0] === id) && !(s.rv && s.rv[0] === id)) return 'Esta carta não está na mão.'; const h = cartasDe(f).find(x => x.id === id);
    return h && h.ct.eco && !ecoDe(f, s, id) ? 'O Eco repete a carta de antes. Jogue outra primeiro.' : '';
  }
  // o Eco: a última jogada que não é um Eco
  function ecoDe(f, s) { const por = new Map(cartasDe(f).map(h => [h.id, h])); for (let i = s.tr.length - 1; i >= 0; i--) { const h = por.get(s.tr[i]); if (h && !h.ct.eco) return h; } return null; }
  /* (lote 564) A HISTÓRIA ENTRE AS CARTAS. serveEm: a carta h é a da casa c? contaHist: quantas das que a condição pede aparecem em ids
     (os ids das habilidades: as que caíram, as em campo, as já jogadas, as do descarte) */
  const mesmoNome = (a, b) => { const z = v => String(v || '').replace(/^Invocação: */i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); return !!z(a) && z(a) === z(b); };
  const serveEm = (c, h) => !!h && !!h.ct && (c.k === 'n' ? naipe(h.ct.np)[0] === naipe(c.np)[0] : c.k === 't' ? tipoDe(h) === (c.tp || '') : (h.m || h.id) === c.m || h.id === c.m || mesmoNome(h.nome, c.n));
  function contaHist(f, y, ids) { const por = new Map(cartasDe(f).map(h => [h.id, h])), l = (ids || []).map(i => por.get(i)).filter(Boolean); return y.gp ? l.filter(h => serveEm(y.gp, h)).length : y.cd ? l.filter(h => y.l.some(c => serveEm(c, h))).length : (y.l || []).filter(c => l.some(h => serveEm(c, h))).length; }
  const idsHist = (s, y, o) => (y.s === 'hcaiu' ? o.caiu : y.s === 'hsaiu' ? o.saiu : y.s === 'hcampo' ? o.campo : y.s === 'hdesc' ? s.ds : s.jg) || [];
  // quantas vezes o ganho vale: 0 não vale; 1 vale; "para cada uma" pode passar de 1
  function vezesHist(f, s, y, o) { const n = contaHist(f, y, idsHist(s, y, o)), quer = y.gp ? y.m || 1 : y.l.length; return y.cd ? Math.min(y.mx || 5, n) : n >= quer ? 1 : 0; }
  /* (lote 564) a busca no deck: as que servem (sem repetir), e trazer as escolhidas. Mão cheia: a carta fica no topo do monte */
  function candidatas(f, s, bu) { const por = new Map(cartasDe(f).map(h => [h.id, h])), v = new Set(), o = []; for (const [l, de] of [[s.mt, 'mt']].concat(bu.ds ? [[s.ds, 'ds']] : [])) for (const id of l) if (!v.has(id) && serveEm(bu, por.get(id))) { v.add(id); o.push({ id, de }); } return o; }
  function trazer(f, s, bu, ids) {
    const z = copia(s), vao = []; for (const id of ids) { const l = z.mt.includes(id) ? z.mt : bu.ds && z.ds.includes(id) ? z.ds : null; if (!l) continue; l.splice(l.indexOf(id), 1); vao.push(id); }
    const mao = [], topo = []; for (const id of vao) { if (bu.pa !== 'topo' && cabem(f, z)) { z.m.push([id, 0]); z.a = 1; mao.push(id); } else topo.push(id); } z.mt = topo.concat(z.mt); return { s: z, mao, topo };
  }
  // sem escolher: as primeiras que aparecem, na ordem do monte (depois, as do descarte)
  function buscaSo(f, s, bu) { const por = new Map(cartasDe(f).map(h => [h.id, h])), l = s.mt.concat(bu.ds ? s.ds : []).filter(id => serveEm(bu, por.get(id))); return trazer(f, s, bu, l.slice(0, bu.q > 3 ? 99 : bu.q)); }
  const buDe = (f, k) => { const u = /^u:/.test(k), h = cartasDe(f).find(x => x.id === k.replace(/^u:/, '')); return h ? { h, bu: u ? h.ct.ul && h.ct.ul.bu : h.ct.bu } : null; };
  // a busca que espera a escolha (s.pb): resolvida com ids (vazio: deixou passar)
  function resolver(f, s, k, ids) { const b = buDe(f, k), i = (s.pb || []).indexOf(k); if (i < 0) return null; const z = copia(s); z.pb.splice(i, 1); if (!z.pb.length) delete z.pb; return b && b.bu ? trazer(f, z, b.bu, (ids || []).slice(0, b.bu.q)) : { s: z, mao: [], topo: [] }; }
  function pedeBusca(f, s, k, bu) { if (!bu) return s; if (!bu.es) { const r = buscaSo(f, s, bu); r.s._bu = { mao: r.mao, topo: r.topo }; return r.s; } if (!candidatas(f, s, bu).length) return Object.assign(copia(s), { _bu: { mao: [], topo: [] } });      // (_bu: o que veio, só para avisar; quem grava tira)
    const z = copia(s); z.pb = (z.pb || []).concat([k]).slice(0, 6); return z; }
  // o último suspiro: a invocação tok, da carta h, caiu. Uma vez só por invocação
  function suspiro(f, s, h, tok, quem) { if (!h.ct.ul || (s.ul || []).includes(tok)) return null; let z = copia(s); z.ul = (z.ul || []).concat([tok]).slice(-40); if (h.ct.ul.px) puxa(z, h.ct.ul.px, f, quem); z = pedeBusca(f, z, 'u:' + h.id, h.ct.ul.bu); return z; }
  // a reserva: um lugar só, fora do limite da mão, até ser usada. Com outra lá, as duas trocam
  function reservar(s, i) { const z = copia(s), x = z.m[i]; if (!x) return z; z.m.splice(i, 1); if (z.rv) z.m.splice(i, 0, z.rv); z.rv = [x[0], x[1] ? 1 : 0]; return z; }
  function pegarReserva(f, s) { if (!s.rv || !cabem(f, s)) return null; const z = copia(s); z.m.push(z.rv); delete z.rv; return z; }
  /* a fusão: dá para montar com as invocações em campo? campo: [{ tok, h (o id da carta) }] → os tokens que saem, ou null */
  function fusao(f, fu, campo) {
    const por = new Map(cartasDe(f).map(h => [h.id, h])), dono = new Array(campo.length).fill(-1), tenta = (i, v) => { for (let j = 0; j < campo.length; j++) if (!v[j] && serveEm(fu[i], por.get(campo[j].h))) { v[j] = 1; if (dono[j] < 0 || tenta(dono[j], v)) { dono[j] = i; return true; } } return false; };
    return fu.map((c, i) => i).sort((a, b) => !!fu[a].k - !!fu[b].k).every(i => tenta(i, [])) ? campo.filter((x, j) => dono[j] >= 0).map(x => x.tok) : null;
  }
  // a cara dela com d tiers a mais: { n, img } (o que faltar num nível vem do de baixo), ou null
  function evoluida(ct, d) { if (!ct || !ct.ev || !(d > 0)) return null; const o = {}; for (const y of ct.ev.slice(0, d)) { if (y.sb) delete o.img; if (y.img) delete o.sb; Object.assign(o, y); } return Object.keys(o).length ? o : null; }
  const nomesCasas = l => l.map(c => c.n.replace(/^Invocação: */i, '')).join(' + '), oQue = b => (b.k === 'n' ? (b.q > 1 ? 'cartas de ' : 'uma carta de ') + naipe(b.np)[1] : b.k === 't' ? (b.q > 1 ? 'cartas do tipo ' : 'uma carta do tipo ') + nomeTipo(b.tp) : b.n.replace(/^Invocação: */i, ''));
  const textoBu = b => { const q = b.q > 3 ? 'todas as ' : b.q > 1 ? 'até ' + b.q + ' ' : '', d = b.ds ? 'do deck ou do descarte' : 'do deck'; return (b.pa === 'topo' ? 'põe ' + q + oQue(b) + ' no topo do monte' : 'busca ' + q + oQue(b) + ' ' + d + ' para a mão') + (b.es ? ' (você escolhe)' : ''); };
  /* (lotes 586 e 590, pedidos do Dalmo) os números da invocação em cada nível (ev[i].iv):
       k 'pc': p% em cima dos números que já existem (os do último nível que tem números próprios; sem nenhum, os do nível 1)
       k 'j': herda de quem invoca, como no nível 1 (atr: { k: 'jogador', m: { FOR: ['CAN', 20] }, fo }), com Vida e dano opcionais
       k 'n': os números escritos (vida, v: os atributos, dn: o tier dos ataques)
     Sem nada disso, +25% por nível */
  const ATRN = ['FOR', 'DES', 'VIT', 'CAN', 'AGI', 'ESQ', 'FUR', 'PER', 'DFF', 'DFM', 'BLQ'];
  function normNivel(x) {
    if (!eh(x)) return null; if (x.k === 'pc') return { k: 'pc', p: int(x.p, -90, 900, 25) }; if (x.k !== 'n' && x.k !== 'j') return null;
    const o = { k: x.k }, vi = int(x.vida, 0, 9999, 0), dn = int(x.dn, 0, 5, 0); if (vi) o.vida = vi; if (dn) o.dn = dn;
    if (x.k === 'n') { const v = {}; for (const a of ATRN) { const n = int(eh(x.v) ? x.v[a] : 0, 0, 9999, 0); if (n) v[a] = n; } if (Object.keys(v).length) o.v = v; }
    else { const m = {}, a = eh(x.atr) ? x.atr : {}; for (const k of ATRN) { const y = eh(a.m) ? a.m[k] : null; if (Array.isArray(y) && ATRN.includes(y[0])) m[k] = [y[0], int(y[1], -100, 500, 0)]; } o.atr = Object.assign({ k: 'jogador', m }, a.fo === 't' || a.fo === 'b' ? { fo: a.fo } : null); }
    return o;
  }
  // de onde o nível d cresce: { L: o nível (0 é a carta), f: quanto multiplica }
  function baseNivel(ev, d) {
    const iv = i => (ev[i - 1] && ev[i - 1].iv) || null; let L = 0; for (let i = d; i > 0; i--) if (iv(i) && iv(i).k !== 'pc') { L = i; break; }
    let f = 1 + 0.25 * (d - L); for (let i = d; i > L; i--) if (iv(i)) { f = 1 + iv(i).p / 100 + 0.25 * (d - i); break; } return { L, f };
  }
  // a habilidade da carta com d tiers a mais: a invocação pelo nível dela; a sobrevida e o equipamento, como sempre
  function crescer(ct, sp, d) {
    const ev = (ct && ct.ev) || []; if (!sp || !(d > 0) || !sp.inv || sp.inv.clone || !ev.slice(0, d).some(y => y.iv)) return forte(sp, d);
    const { L, f } = baseNivel(ev, d), iv = L ? ev[L - 1].iv : null, base = sp.inv; let inv = Object.assign({}, base);
    if (iv) { if (iv.vida) inv.vida = iv.vida; if (iv.k === 'n' && iv.v) inv.atr = { k: 'proprio', v: Object.assign({}, iv.v) }; if (iv.k === 'j' && Object.keys(iv.atr.m).length) inv.atr = JSON.parse(JSON.stringify(iv.atr)); if (iv.dn) { if (base.dn) inv.dn = iv.dn; if (Array.isArray(base.atk)) inv.atk = base.atk.map(a => Object.assign({}, a, { dn: iv.dn })); } }
    const o = forte(Object.assign({}, sp, { inv: undefined }), d); o.inv = d > L ? forte({ inv }, d - L, f).inv : inv; return o;
  }
  /* (lote 564) "fica mais forte" também vale na invocação (Vida, atributos e dano), na sobrevida e no equipamento: 25% a mais por tier */
  function forte(sp, n, fator) {
    if (!sp || !(n > 0)) return sp; const k = fator || 1 + 0.25 * n, mais = v => Math.sign(v) * Math.ceil(Math.abs(v) * k - 1e-9);
    if (sp.inv && !sp.inv.clone) { const i = (sp.inv = Object.assign({}, sp.inv)); if (i.vida > 0) i.vida = Math.min(9999, mais(i.vida)); if (i.dn) i.dn = Math.min(5, i.dn + n); if (i.atr && i.atr.m) { const m = {}; for (const a in i.atr.m) m[a] = [i.atr.m[a][0], Math.round((1 + (Number(i.atr.m[a][1]) || 0) / 100) * k * 100 - 100)]; i.atr = Object.assign({}, i.atr, { m }); } else if (i.atr && i.atr.v) { const v = {}; for (const a in i.atr.v) v[a] = mais(i.atr.v[a]); i.atr = Object.assign({}, i.atr, { v }); } }
    if (sp.sv && sp.sv.k === 'n' && sp.sv.v > 0) sp.sv = Object.assign({}, sp.sv, { v: mais(sp.sv.v) });
    if (sp.eq && sp.eq.a) { const a = {}; for (const x in sp.eq.a) a[x] = sp.eq.a[x] > 0 ? mais(sp.eq.a[x]) : sp.eq.a[x]; sp.eq = Object.assign({}, sp.eq, { a }); }
    return sp;
  }
  /* as condicionais da carta, agora: { d: tiers a mais, p: cartas que puxa, c: quanto baixa o custo, on: [quais valem] } */
  /* o: { inv, equip, v (invertida), vale(y, i): as que dependem do mapa (quem sabe são as Cenas) }. A força que vem do ALVO não entra em d:
     cada alvo pode ter a sua, e só se sabe depois da mira. vo: volta para a mão; us: não gasta o uso */
  function ganhos(f, s, h, o) {
    const r = { d: 0, p: 0, c: 0, ns: 0, vo: 0, us: 0, on: [] }, por = new Map(cartasDe(f).map(x => [x.id, x])), ant = por.get(s.tr[s.tr.length - 1]), D = Cd(); o = o || {};
    (h.ct.se || []).forEach((y, i) => {
      let x = 1; const v = D && D.HIST.test(y.s) ? !!(x = vezesHist(f, s, y, o)) : y.s === 'ultima' ? s.m.length === 1 : y.s === 'naipe' ? !!ant && naipe(ant.ct.np)[0] === naipe(h.ct.np)[0] : y.s === 'equip' ? !!o.equip : y.s === 'inv' ? !!o.inv : y.s === 'terceira' ? !!s.cb && s.j >= 2 : y.s === 'invertida' ? !!o.v : y.s === 'descarte' ? (s.rg || []).includes(h.id) : !!(o.vale && o.vale(y, i));
      if (!v) return; r.on.push(i); if (y.k === 'tier') { if (!D || !(D.doAlvo(y.s) || y.s === 'livre')) r.d += y.n * x; } else if (y.k === 'puxa') r.p += y.n * x; else if (y.k === 'custo') r.c += y.n * x; else if (y.k === 'caro') r.c -= y.n * x; else if (y.k === 'sacr') r.ns = 1; else if (y.k === 'volta') r.vo = 1; else if (y.k === 'uso') r.us = 1;
    });
    return r;
  }
  // (na carta que invoca, a condição vai em quem chega)
  const textoSe = (y, ct) => { const t = Cd() ? Cd().texto(y) : ''; return ct && ct.tp === 'npc' && y.k === 'cond' ? t.replace(': põe ', ': ela chega com ') : t; };
  const nomeAtr = k => (ATRS.find(a => a[0] === k) || [, k])[1], sin = v => (v > 0 ? '+' : '') + v;
  /* (lote 530) o equipamento em números, para quem vai receber: tem(k) = quanto a pessoa tem do atributo. Em %, arredonda e muda pelo
     menos 1. → { a: { atributo: quanto }, falta: [os que ela não tem e a carta não diz quanto dar] } */
  function contaEq(q, tem) {
    const a = {}, falta = []; for (const k in q.a) { if (!q.p) { a[k] = q.a[k]; continue; } const b = Number(tem(k)) || 0; if (b > 0) a[k] = Math.sign(q.a[k]) * Math.max(1, Math.round(b * Math.abs(q.a[k]) / 100)); else if (q.f && q.f[k]) a[k] = q.f[k]; else falta.push(k); }
    return { a, falta };
  }
  const textoEq = q => Object.keys(q.a).map(k => sin(q.a[k]) + (q.p ? '%' : '') + ' de ' + nomeAtr(k) + (q.p && q.f && q.f[k] ? ' (' + sin(q.f[k]) + ' se não tiver)' : '')).join(', ') + (q.t ? ', por ' + q.t + (q.t === 1 ? ' rodada' : ' rodadas') : ', até o fim da luta') + (q.us ? '. Quebra depois de ' + (q.us === 1 ? '1 uso' : q.us + ' usos') : '') + (q.hb ? ': ' + q.hb.map(y => y.n).join(', ') : '');
  const textoUl = u => [u.px ? 'puxa ' + cs(u.px) : '', u.mn ? 'recupera ' + u.mn + ' de Mana' : '', u.bu ? textoBu(u.bu) : '', u.txt || ''].filter(Boolean).join('; ');
  const textoDz = d => [d.px ? 'puxa ' + cs(d.px) : '', d.mn ? 'recupera ' + d.mn + ' de Mana' : '', d.txt || ''].filter(Boolean).join('. ');
  // tudo o que a carta tem de regra, em frases curtas (para ler na mão, no deck e no criador)
  // (o segredo, y.sg, só entra para o mestre: tudo = 1)
  function regras(ct, tudo) {
    const l = []; if (ct.eco) l.push('Eco: repete a carta de antes, 1 tier mais fraca.'); if (ct.sc) l.push('Sacrifica ' + cs(ct.sc) + ' da sua mão.'); if (ct.eq) l.push('Dá ' + textoEq(ct.eq) + '.'); if (ct.px) l.push('Puxa ' + cs(ct.px) + '.');
    if (ct.fu) l.push('Fusão: ' + nomesCasas(ct.fu) + ' em campo saem, e ela chega.'); if (ct.bu) l.push((t => t[0].toUpperCase() + t.slice(1))(textoBu(ct.bu)) + '.'); if (ct.ev) l.push('Evolui: ' + ct.ev.map((y, i) => 'nível ' + (i + 2) + (y.n ? ', ' + y.n : '')).join('; ') + '.'); if (ct.inv && ct.inv.ev) l.push('Invertida, já chega no nível ' + ct.inv.ev + '.'); if (ct.inv && ct.inv.cu != null) l.push('Invertida, custa ' + ct.inv.cu + '.'); if (ct.ul) l.push('Último suspiro, quando cai: ' + textoUl(ct.ul) + '.');
    for (const y of ct.se || []) if (tudo || !y.sg) l.push(textoSe(y, ct)); if (ct.dz) l.push('Se for descartada: ' + textoDz(ct.dz) + '.'); if (ct.sq) l.push('Segura cartas de equipamento' + (ct.sq.d ? ', que custam ' + ct.sq.d + ' a menos nela' : '') + (ct.sq.ss ? ' e não sacrificam nada' : '') + '.'); return l;
  }
  const acha = (m, id, inv) => { const i = m.findIndex(x => x[0] === id && !!x[1] === !!inv); return i >= 0 ? i : m.findIndex(x => x[0] === id); };
  // jogou: sai da mão (a invertida ou a normal, a que foi clicada), vai para o descarte e entra na tiragem. o = { sac: [[hab, inv]] as sacrificadas, p: a mais que puxa }
  function jogar(f, s, h, inv, quem, o) {
    let z = copia(s), i; o = o || {}; const daRv = !!z.rv && z.rv[0] === h.id && (o.rv || acha(z.m, h.id, inv) < 0); i = daRv ? 0 : acha(z.m, h.id, inv);
    if (i < 0) return z; if (daRv) delete z.rv; else z.m.splice(i, 1); if (z.rg) { const k = z.rg.indexOf(h.id); if (k >= 0) z.rg = z.rg.filter((x, j) => j !== k); } const d0 = z.ds.length, q0 = z.q; if (h.ct.sc) for (const x of (o.sac || []).slice(0, h.ct.sc)) { const k = acha(z.m, x[0], x[1]); if (k >= 0) z.ds.push(z.m.splice(k, 1)[0][0]); }
    if (o.volta) z.m.push([h.id, 0]);      // (lote 550) a que volta para a mão
    z.tr = z.tr.concat([h.id]).slice(-MAX_TIRAGEM); z.jg = (z.jg || []).concat([h.id]).slice(-80); if (z.cb) z.j++; const p = (h.ct.px || 0) + (o.p || 0); if (p) puxa(z, p, f, quem); if (!o.volta) z.ds.splice(z.q === q0 ? d0 : z.ds.length, 0, h.id); return h.ct.bu && !(inv && h.ct.inv && h.ct.inv.ef) ? pedeBusca(f, z, h.id, h.ct.bu) : z;      // (lote 563) ela só vai para o descarte depois de puxar: não puxa a si mesma
  }
  // descartar a carta i da mão: ef, com o efeito de descarte dela (o Mana quem devolve é a tela)
  function descartar(f, s, i, ef, quem) { const z = copia(s); if (!z.m[i]) return { s: z, dz: null }; const [id] = z.m.splice(i, 1)[0], h = cartasDe(f).find(x => x.id === id), dz = ef && h && h.ct.dz ? h.ct.dz : null; if (dz && dz.px) puxa(z, dz.px, f, quem); z.ds.push(id); return { s: z, dz }; }
  // (lote 544) resgatar a carta i do descarte: volta para a mão (se couber) ou para o topo do monte
  function resgatar(f, s, i, monte) { const z = copia(s); if (!z.ds[i] || (!monte && !cabem(f, s))) return null; const id = z.ds.splice(i, 1)[0]; if (monte) z.mt.unshift(id); else { z.m.push([id, 0]); z.a = 1; z.rg = (z.rg || []).concat([id]); } return z; }
  function guardar(f, s, i) { const z = copia(s), x = z.m[i], h = x && cartasDe(f).find(y => y.id === x[0]); if (h && h.ct.gu) { z.m.splice(i, 1); z.g.push([x[0], x[1], z.k || 0]); } return z; }
  const pegarGuardada = (s, i) => { const z = copia(s), x = z.g.splice(i, 1)[0]; if (x) z.m.push([x[0], x[1]]); return z; };
  // embaralhar: 'monte' só ele; 'descarte' junta o descarte; 'tudo' junta a mão e as guardadas também (e a mão volta a esperar)
  function misturar(f, s, modo, quem) {
    const z = copia(s); z.q++; z.sx = acaso(); if (modo !== 'monte') { z.mt = z.mt.concat(z.ds); z.ds = []; } if (modo === 'tudo') { z.mt = z.mt.concat(z.m.map(x => x[0]), z.g.map(x => x[0])); z.m = []; z.g = []; z.a = 0; z.pu = 0; }
    z.mt = embaralhar(z.mt, quem + '|' + z.cb + '|' + z.q + '|' + z.sx); return z;
  }
  /* a combinação contra a tiragem: { bate, tem (quantas já saíram), ja, usa (os lugares da tiragem que ela gasta) }.
     (lote 527) sem ordem, uma carta que serve em duas casas vai para a que falta (a cor e o tipo aceitam várias) */
  function situacao(cj, tr, f) {
    const mol = new Map(cartasDe(f).map(h => [h.id, h])), t = tr.map(id => mol.get(id)), N = cj.l.length, de = new Array(N).fill(-1);
    const serve = (c, h) => !!h && (c.k === 'n' ? naipe(h.ct.np)[0] === c.np : c.k === 't' ? tipoDe(h) === (c.tp || '') : (h.m || h.id) === c.m);
    if (cj.o) { let p = 0; for (let i = 0; i < N; i++) { let j = p; while (j < t.length && !serve(cj.l[i], t[j])) j++; if (j >= t.length) break; de[i] = j; p = j + 1; } }
    else { const dono = new Array(t.length).fill(-1), tenta = (i, v) => { for (let j = 0; j < t.length; j++) if (!v[j] && serve(cj.l[i], t[j])) { v[j] = 1; if (dono[j] < 0 || tenta(dono[j], v)) { dono[j] = i; return true; } } return false; }; cj.l.map((c, i) => i).sort((a, b) => !!cj.l[a].k - !!cj.l[b].k).forEach(i => tenta(i, [])); dono.forEach((i, j) => { if (i >= 0) de[i] = j; }); }
    const usa = de.filter(j => j >= 0); return { bate: N > 1 && usa.length === N, tem: usa.length, ja: de.map(j => j >= 0), usa };
  }
  const travaCombo = (cj, s, f) => { const q = situacao(cj, s.tr, f); return q.bate ? '' : 'Falta jogar: ' + cj.l.filter((c, i) => !q.ja[i]).map(c => c.n).join(', ') + '.'; };
  function combinar(f, s, h, quem) { const z = copia(s), q = situacao(h.cj, z.tr, f); z.tr = z.tr.filter((x, i) => !q.usa.includes(i)); if (h.cj.px) puxa(z, h.cj.px, f, quem); return z; }
  function podeEspecial(f, s, i) {
    const b = barDe(f); if (!b || !['troca', 'virar'].includes(b.e)) return { ok: false, falta: '' };
    if (!s.m.length) return { ok: false, falta: 'A mão está vazia.' };
    if (i != null && b.e === 'virar') { const h = cartasDe(f).find(x => x.id === (s.m[i] || [])[0]); if (!h || !h.ct.inv) return { ok: false, falta: 'Esta carta não tem lado invertido.' }; }
    return { ok: true, falta: '', aviso: s.cb && s.ek === s.k ? 'Você já usou o especial do baralho nesta rodada. Usar de novo?' : '' };
  }
  function especial(f, s, i, quem) {
    const p = podeEspecial(f, s, i); if (!p.ok || !s.m[i]) return { ok: false, falta: p.falta || 'Escolha uma carta.', s };
    const z = copia(s); z.ek = z.k;
    if (barDe(f).e === 'virar') z.m[i][1] = z.m[i][1] ? 0 : 1; else { const [id] = z.m.splice(i, 1)[0]; if (!z.mt.length) { z.q++; z.mt = embaralhar(z.ds, quem + '|' + z.cb + '|' + z.q); z.ds = []; } puxa(z, 1, f, quem); z.ds.push(id); }
    return { ok: true, s: z };
  }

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
    // (lote 527) os das cartas do Bruno e mais 50
    ['espadaquebrada', 'Espada quebrada', 'Armas', 'p G 17,9 20,12 19,15 23,14 14,21 10,17; p g 17,9 20,12 12,19 10,17; p g 24,4 30,1 30,6 26,10 25,7 22,8; l 25 5 29 2 w; . o 13,16 15,15 17,13 27,6 25,8 18,16; t 7 13 17 23 Y; l 7 13 17 23 y; t 9 21 4 26 N; d 3.5 27.5 2.2 r; . r 21,18 22,20 22,21 20,24 27,13 27,14'],
    ['pistola', 'Pistola do tempo', 'Armas', 'r 2 9 18 6 G; r 2 9 18 2 g; r 0 8 3 8 D; r 4 16 10 2 D; p n 19,13 28,13 31,28 24,29; p N 27,14 31,28 28,29; o 16 18 3.6 Y; d 21 11 7 Y; d 21 11 5.8 y; d 21 11 4.6 w; l 21 11 21 8 k; l 21 11 18 11 r; . k 21,7 25,11 21,15; . c 1,3 4,1 8,1 11,3 10,1 12,1 12,4; l 4 2 9 2 c'],
    ['chicote', 'Chicote de planta', 'Armas', 't 2 28 8 22 n; l 2 28 8 22 y; d 9 21 2 Y; t 10 20 18 24 E; t 18 24 26 20 E; t 26 20 25 12 E; t 25 12 15 11 E; t 15 11 9 7 E; t 9 7 14 2 E; l 10 20 18 24 e; l 18 24 26 20 e; l 26 20 25 12 e; l 25 12 15 11 e; l 15 11 9 7 e; l 9 7 14 2 e; p e 19,25 25,27 22,31; p e 28,15 31,10 31,17; p e 19,10 17,4 23,7; p e 8,11 3,9 5,14; d 17 2 2.2 p; . y 17,2 14,24 28,19 20,13 11,10'],
    ['domo', 'Domo', 'Armas', 'o 15.5 19 14.5 c; o 15.5 19 13.4 C; l 3 13 28 13 C; l 8 8 4 21 C; l 23 8 27 21 C; r 0 22 32 10 0; r 1 22 30 4 y; r 1 24 30 2 Y; r 5 26 22 2 N; r 13 17 2 5 z; r 17 17 2 5 z; p r 12,11 19,11 21,18 10,18; r 13 11 6 7 b; d 15.5 9.5 2.6 s; r 13 7 6 2 N; . w 6,12 7,10 8,9 10,7 5,14 26,3 29,6 3,4'],
    ['runafogo', 'Pilar de fogo', 'Elementos', 'p R 1,25 7,20 24,20 30,25 24,30 7,30; p o 3,25 8,21 23,21 28,25 23,29 8,29; p z 6,25 10,22 21,22 25,25 21,28 10,28; l 6 25 21 22 y; l 10 22 25 25 y; l 10 28 21 22 y; p r 9,25 8,13 11,6 13,10 16,0 18,9 22,5 23,14 22,25; p o 11,25 11,15 13,12 16,6 18,13 20,13 20,25; p y 13,25 13,18 16,12 18,18 18,25; r 15 19 2 6 w; . y 5,15 26,10 3,9 28,17'],
    ['estalo', 'Estalo de dedos', 'Elementos', 'r 9 26 14 5 V; r 9 26 14 1 y; p s 8,26 7,18 10,15 22,15 24,20 22,26; r 8 17 3 6 S; t 9 17 5 10 s; t 13 16 15 11 s; t 14 16 16 11 s; t 21 20 19 12 S; t 22 19 20 12 s; l 15 17 15 22 S; l 19 18 19 23 S; p r 18,0 23,5 21,10 15,10 13,5; p o 18,3 21,6 20,10 16,10 15,6; p y 18,6 19,9 17,10; . y 8,3 10,6 27,3 25,7 28,10 26,13; l 9 1 11 4 o; l 28 0 26 3 o'],
    ['almavento', 'Espírito do vento', 'Elementos', 'p C 15,1 23,8 25,17 21,25 12,26 6,20 7,10; p c 15,2 21,8 22,16 18,23 11,23 8,18 9,10; p w 14,9 18,13 18,19 13,21 10,17; r 11 14 2 4 k; r 16 14 2 4 k; p c 11,25 20,24 15,31; t 24 20 29 20 w; t 29 20 30 16 w; l 29 14 27 14 w; t 1 25 7 25 w; t 1 25 0 22 w; l 1 20 3 20 w; . w 3,6 27,6 5,3 25,28'],
    ['torrente', 'Jato de água', 'Elementos', 'p B 0,24 16,0 31,0 31,17 8,31 0,31; p b 0,27 18,2 22,4 25,1 27,6 31,5 28,11 31,14 25,16 5,30 0,30; p c 0,29 20,6 22,9 26,8 23,12 26,14 3,30; p w 1,29 21,9 22,11 3,30; l 3 22 14 4 c; l 11 28 29 17 c; p 0 0,0 14,0 0,20; p 0 31,20 31,31 13,31; . c 11,3 7,8 5,13 24,22 29,20 19,25; . w 8,4 4,9 26,24 21,27 30,2 24,3'],
    ['lagarto', 'Lagarto com espada', 'Criaturas', 'p g 25,0 31,1 31,7 15,22 10,17; p w 25,0 29,1 12,17 10,17; t 6 14 16 24 Y; p r 1,16 3,8 7,12 9,6 12,12; p e 0,17 9,11 19,14 28,20 28,24 15,25 11,31 0,31; p E 0,25 9,22 15,25 11,31 0,31; r 12 15 4 3 y; r 14 15 1 3 k; . k 25,20; l 15 23 27 22 k; . w 17,24 20,24 23,24 26,23; . y 4,19 6,22 3,23 8,19'],
    ['omega', 'Portal de emergência', 'Mistério', 'o 15.5 15.5 14.6 r; o 15.5 15.5 13.5 R; d 15.5 15.5 12.2 V; d 15.5 15.5 10.6 z; o 15.5 14 7 w; o 15.5 14 5.9 g; r 13 18 6 4 z; r 7 20 7 2 w; r 18 20 7 2 w; r 12 18 2 3 w; r 18 18 2 3 w; d 15.5 14 1.8 r; p y 0,3 5,0 5,6; p y 31,3 26,0 26,6; p y 0,28 5,25 5,31; p y 31,28 26,25 26,31'],
    ['kitsune', 'Kitsune', 'Criaturas', 'p P 9,31 1,24 0,10 5,13 11,27; p p 8,30 2,23 1,12 5,16; p w 1,16 0,10 5,13 4,17; m; p w 5,2 12,9 19,9 26,2 27,15 21,23 15.5,28 10,23 4,15; p r 6,5 10,10 6,12; p r 25,5 21,10 25,12; p g 27,15 21,23 15.5,28 17,20; l 8 16 13 18 k; l 8 17 13 19 k; l 18 18 23 16 k; l 18 19 23 17 k; p r 14,9 17,9 15.5,15; . r 6,19 8,20 25,19 23,20 9,22 22,22; r 14 23 3 2 k; d 15.5 5 1.6 v'],
    ['raiodado', 'Dado com raio', 'Mistério', 'p o 28,0 18,9 23,11 13,20 31,10 26,8 31,1; p y 28,0 20,9 25,10 17,17 29,10 24,8; p w 11,13 22,18 11,23 0,18; p g 0,18 11,23 11,31 0,26; p G 22,18 11,23 11,31 22,26; d 11 18 1.9 r; d 3.5 22.5 1.3 k; d 8 27 1.3 k; d 14.5 27 1.2 k; d 19 25 1.2 k; d 19 21.5 1.2 k; . c 8,9 5,5 14,8 27,16 30,20 26,24; l 2 9 6 11 c; l 25 19 28 23 c'],
    ['fogueira', 'Acampamento', 'Mistério', 'd 27 5 4 w; d 25.5 4 3.4 0; . w 3,4 9,2 21,3 29,14; p Y 1,25 14,5 17,5 30,25; p o 1,25 14,5 20,25; p N 15.5,9 9,25 21,25; p z 15.5,13 11,25 19,25; l 14 5 12 2 n; l 17 5 19 2 n; r 0 25 32 2 E; t 9 30 22 28 N; t 9 28 22 30 n; p r 15.5,16 21,23 19,28 12,28 10,23; p o 15.5,19 19,24 18,28 13,28 12,24; p y 15.5,23 17,28 14,28'],
    ['elmo', 'Cavaleiro', 'Armas', 'p r 14,5 8,0 20,0 28,4 29,12 24,8; p R 20,2 28,4 29,12 24,8; p g 6,11 10,5 21,5 25,11 25,22 19,30 12,30 6,22; p G 17,5 21,5 25,11 25,22 19,30 17,30; r 6 12 20 2 y; r 7 14 18 4 k; . c 11,16 20,16 12,16 19,16; r 14 5 4 25 y; r 16 5 2 25 Y; . k 9,21 9,24 11,22 11,25 22,21 22,24 20,22 20,25; l 8 10 11 7 w'],
    ['essencia', 'Essência', 'Mistério', 'r 5 1 22 30 c; r 6 2 20 28 C; r 8 4 16 24 z; . w 5,1 26,1 5,30 26,30; p v 16,6 21,12 22,19 18,25 13,25 9,19 11,12; p c 16,9 19,14 19,20 16,23 12,20 13,14; p w 16,13 17,18 16,21 14,18; r 13 17 1 2 k; r 17 17 1 2 k; l 8 11 14 5 w; l 8 13 16 5 c; . w 21,25 22,24 23,23; . v 1,6 30,10 2,24 29,27'],
    ['serra', 'Serra', 'Armas', 'd 15.5 15.5 12.5 G; p g 15.5,0 20,5 11,6; p g 27,4 26,11 20,5; p g 31,15.5 26,20 26,11; p g 27,27 20,26 26,20; p g 15.5,31 11,26 20,26; p g 4,27 5,20 11,26; p g 0,15.5 5,11 5,20; p g 4,4 11,5 5,11; d 15.5 15.5 11 g; o 15.5 15.5 9 G; d 15.5 15.5 5 R; d 15.5 15.5 3.6 r; d 15.5 15.5 1.4 y; l 8 9 11 7 w; l 7 11 8 9 w; . r 26,8 28,14 25,12 23,25 27,23; p r 24,14 27,18 24,20 22,17; . r 25,23 25,25'],
    ['machado', 'Machado', 'Armas', 't 8 30 20 4 n; l 8 30 20 4 y; p G 16,5 27,2 31,10 28,18 20,15; p g 18,6 26,3 29,10 27,16 20,13; l 27 3 30 10 w; l 30 10 28 17 w; p G 15,6 9,4 6,9 9,14 15,12; p g 14,7 9,6 8,9 10,12; d 19 5 1.6 r'],
    ['martelo', 'Martelo', 'Armas', 't 15 14 15 30 n; l 15 14 15 30 y; r 4 3 24 11 G; r 4 3 24 3 g; r 6 6 20 5 g; r 3 4 3 9 D; r 26 4 3 9 D; d 15.5 8.5 3 b; d 15.5 8.5 1.5 c; r 14 27 5 3 Y; . w 6,4 8,4 10,4'],
    ['lanca', 'Lança', 'Armas', 't 3 28 21 10 n; l 3 28 21 10 y; p g 31,0 27,12 22,13 18,9 19,4; p w 30,1 20,8 20,5; p r 17,11 21,15 15,21 14,17; p R 15,17 15,21 11,22; l 24 7 29 2 G'],
    ['arco', 'Arco', 'Armas', 't 8 2 18 4 n; t 18 4 25 11 n; t 25 11 27 22 n; t 27 22 26 24 n; l 8 2 26 25 w; l 9 2 19 4 y; l 26 11 28 22 y; t 5 26 20 11 Y; p g 24,6 18,9 22,13; p r 2,24 6,23 9,27 5,30'],
    ['bomba', 'Bomba', 'Armas', 'd 14 19 11.5 z; d 14 19 10 D; d 10 15 3 G; d 9 14 1.4 w; r 15 5 6 5 G; l 20 6 24 3 n; l 24 3 27 5 n; p o 28,0 31,5 29,9 25,7 25,3; p y 28,3 29,6 27,6; . y 24,1 31,1 31,10 23,8'],
    ['katana', 'Katana', 'Armas', 'p g 30,0 31,2 24,13 14,22 11,20 22,10; p w 30,0 22,10 11,20 13,20 24,10; t 8 18 14 25 Y; t 9 23 3 29 z; . r 8,24 6,26 4,28; . w 7,25 5,27; p p 5,4 8,2 9,5 7,7; p p 20,26 23,25 23,28; . p 12,9 27,20 3,11'],
    ['cajado', 'Cajado', 'Armas', 't 10 30 17 12 n; l 10 30 17 12 y; o 18 8 7 n; o 18 8 6 N; d 18 8 4 v; d 18 8 2.4 c; . w 17,7; l 25 9 23 14 n; . c 6,5 28,3 29,14 9,12; . w 5,9 27,1'],
    ['armadura', 'Armadura', 'Armas', 'p g 4,5 11,3 15.5,8 15.5,29 9,27 7,15 2,13; p G 9,17 15.5,19 15.5,29 9,27; m; p y 13,4 15.5,8 18,4 18,2 13,2; r 15 9 2 17 y; r 9 20 14 2 Y; . w 6,7 7,6 8,6 5,9; d 15.5 14 2.2 r'],
    ['botas', 'Botas', 'Armas', 'p n 6,2 15,2 15,18 26,22 28,28 6,28; p N 6,2 9,2 9,28 6,28; r 5 28 24 2 z; r 5 2 11 3 y; r 9 10 6 2 Y; r 9 14 6 2 Y; p w 16,14 27,8 24,13 29,12 24,17 20,19; p g 17,15 25,14 20,18; . c 2,10 1,16 3,22'],
    ['anel', 'Anel', 'Armas', 'o 15.5 20 10.5 y; o 15.5 20 9.4 Y; o 15.5 20 8.3 y; p c 9,5 13,1 18,1 22,5 15.5,13; p w 13,1 15.5,5 11,5; p C 18,5 22,5 15.5,13; . w 26,3 27,4 28,3 27,2 5,12; . y 7,2'],
    ['colar', 'Colar', 'Armas', 'l 4 1 6 11 y; l 6 11 12 18 y; l 5 1 7 11 Y; m; p r 15.5,17 21,22 15.5,30 10,22; p p 15.5,18 15.5,23 11,22; p R 21,22 15.5,30 16,24; o 15.5 23.5 7.6 y; . w 13,21; . y 4,4 27,4'],
    ['capa', 'Capa', 'Armas', 'p R 9,4 22,4 28,29 21,27 15.5,30 10,27 3,29; p r 10,5 15,5 13,27 9,26 5,28; p r 18,5 21,5 25,27 20,26; r 8 3 16 3 y; d 15.5 5 2.4 Y; d 15.5 5 1.2 c; l 15 8 15 28 k; . y 4,28 27,28 10,26 21,26'],
    ['manopla', 'Manopla', 'Armas', 'r 9 18 14 11 G; r 9 18 14 3 y; r 9 26 14 2 Y; r 8 9 4 10 g; r 13 5 3 14 g; r 17 4 3 15 g; r 21 6 3 13 g; p g 23,18 28,11 30,14 25,23; l 8 13 11 13 D; l 13 10 15 10 D; l 17 9 19 9 D; l 21 11 23 11 D; d 15.5 23 2 r; . w 9,10 14,6 18,5 22,7'],
    ['alvo', 'Alvo', 'Armas', 'd 14.5 17 13.5 w; d 14.5 17 11 r; d 14.5 17 8 w; d 14.5 17 5 r; d 14.5 17 2 y; t 15 16 26 5 n; p e 25,6 26,1 30,0 31,4 30,6'],
    ['meteoro', 'Meteoro', 'Elementos', 'p r 31,0 30,9 18,20 12,12 22,2; p o 29,1 27,9 17,18 13,12 22,4; p y 26,4 23,10 16,16 14,13; d 10 21 8.5 N; d 10 21 7 n; d 8 19 2 N; d 13 24 1.6 N; d 6 24 1.2 N; . o 2,13 20,27 24,20 3,30'],
    ['tornado', 'Tornado', 'Elementos', 'p g 2,3 29,3 26,8 5,8; p c 5,10 26,10 23,14 8,14; p g 9,16 23,16 20,20 11,20; p c 12,22 20,22 17,25 13,25; p g 13,27 17,27 14,31; l 3 4 26 4 w; l 7 11 22 11 w; l 11 17 19 17 w; . n 2,14 28,17 6,23 25,24 3,28; . w 29,11 24,28'],
    ['trovoada', 'Trovoada', 'Elementos', 'd 9 10 7 G; d 17 8 8 G; d 24 12 6 G; r 5 12 23 6 G; d 9 9 5 g; d 17 7 6 g; . w 13,3 14,2 15,2 7,6; p y 16,14 9,23 14,23 11,31 22,20 17,20 20,14; p w 16,15 11,22 13,22; l 4 21 2 25 b; l 26 21 24 26 b; l 7 26 5 30 b; l 29 24 28 28 b'],
    ['vulcao', 'Vulcão', 'Elementos', 'p N 1,29 11,12 20,12 30,29; p n 1,29 11,12 14,12 12,29; p r 11,12 20,12 18,17 19,24 16,20 14,27 13,18; p y 13,12 18,12 15.5,16; p r 12,11 9,3 13,7 15.5,0 18,7 22,3 19,11; p o 13,11 15.5,4 18,11; . o 6,5 25,6 4,10 27,2; r 1 29 30 2 R'],
    ['floco', 'Floco de neve', 'Elementos', 'l 15 1 15 30 w; l 16 1 16 30 c; l 3 8 28 23 w; l 3 9 28 24 c; l 28 8 3 23 w; l 28 9 3 24 c; l 11 3 15 7 w; l 20 3 16 7 w; l 11 28 15 24 w; l 20 28 16 24 w; l 3 13 8 12 c; l 7 6 8 11 c; l 28 13 23 12 c; l 24 6 23 11 c; l 3 18 8 19 c; l 7 25 8 20 c; l 28 18 23 19 c; l 24 25 23 20 c; d 15.5 15.5 2.6 b; d 15.5 15.5 1.2 w'],
    ['cogumelo', 'Cogumelo', 'Elementos', 'p r 2,16 5,7 11,2 20,2 26,7 29,16; p R 2,16 29,16 26,18 5,18; p s 11,17 20,17 22,29 9,29; p S 17,17 20,17 22,29 18,29; d 9 9 2.4 w; d 18 6 2.4 w; d 24 12 2 w; d 14 13 1.6 w; . k 13,22 18,22 13,23 18,23; r 4 29 24 2 E'],
    ['arvore', 'Árvore', 'Elementos', 'r 13 18 6 12 n; r 16 18 3 12 N; l 12 29 8 31 n; l 19 29 23 31 n; d 9 13 7.5 E; d 22 13 7.5 E; d 15.5 8 8 E; d 8 12 5 e; d 21 11 5 e; d 14.5 6 5.4 e; . r 6,15 23,15 17,11 11,9 25,9; . y 13,3 5,10'],
    ['espinhos', 'Espinhos', 'Elementos', 't 2 27 9 18 E; t 9 18 18 21 E; t 18 21 24 12 E; t 24 12 29 3 E; l 2 27 9 18 e; l 9 18 18 21 e; l 18 21 24 12 e; l 24 12 29 3 e; p w 6,20 1,16 8,17; p w 13,18 15,11 17,20; p w 20,18 27,20 22,14; p w 24,11 18,6 26,8; p w 10,21 9,28 13,22; p w 27,8 31,11 29,5; d 6 6 3.4 r; d 6 6 1.4 y; . e 9,8 3,9'],
    ['veneno', 'Veneno', 'Elementos', 'p E 15.5,0 25,14 25,22 20,29 11,29 6,22 6,14; p e 15.5,4 22,15 22,22 18,27 11,26 9,21 9,14; r 10 13 11 7 w; r 12 20 7 3 w; r 11 15 3 3 k; r 17 15 3 3 k; r 15 18 1 2 k; . k 13,22 15,22 17,22; . e 3,6 28,8 2,26 29,27'],
    ['polvo', 'Polvo', 'Criaturas', 'd 15.5 10 9 V; d 14 8 6.5 v; r 7 12 18 6 V; r 10 10 4 4 w; r 18 10 4 4 w; r 12 11 2 3 k; r 18 11 2 3 k; t 7 17 2 23 V; t 2 23 4 28 V; t 11 18 8 26 V; t 8 26 11 30 V; t 14 18 14 28 v; m; . p 4,24 9,24 27,24 22,24 14,24 17,24; . p 9,4 12,3'],
    ['urso', 'Urso', 'Criaturas', 'd 6 7 4.5 N; d 25 7 4.5 N; d 6 7 2.4 S; d 25 7 2.4 S; d 15.5 15.5 12.5 N; d 14.5 14 10 n; d 15.5 21 6 s; r 13 17 6 3 k; l 15 20 15 23 k; . k 12,24 13,25 14,25 17,25 18,25 19,24; r 8 12 3 3 k; r 21 12 3 3 k; . w 8,12 21,12; p w 11,26 13,26 12,29; p w 18,26 20,26 19,29'],
    ['coruja', 'Coruja', 'Criaturas', 'p n 4,2 11,6 15.5,6 15.5,30 9,28 4,20; p N 4,12 8,14 9,28 4,20; m; d 10 12 5 w; d 21 12 5 w; d 10 12 3 y; d 21 12 3 y; d 10 12 1.3 k; d 21 12 1.3 k; p o 13,14 18,14 15.5,19; . s 12,21 15,22 18,21 13,24 17,24 15,26; l 12 30 12 31 Y; l 19 30 19 31 Y'],
    ['sapo', 'Sapo', 'Criaturas', 'd 8 8 5 e; d 23 8 5 e; d 15.5 18 12 E; d 15.5 16 11 e; p e 1,30 6,22 11,30; p e 30,30 25,22 20,30; d 8 8 3 w; d 23 8 3 w; r 7 6 2 5 k; r 23 6 2 5 k; l 6 18 15 21 k; l 25 18 16 21 k; d 15.5 26 5 y; . E 11,12 20,12 13,10; . k 14,14 17,14'],
    ['morcego', 'Morcego', 'Criaturas', 'p z 14,12 8,6 0,8 3,13 2,19 7,17 9,23 13,19 15.5,25 15.5,11; p V 12,13 7,8 3,9 6,13 5,16 9,15 10,19; m; r 12 8 8 9 z; p z 12,9 12,3 15,8; p z 19,9 19,3 16,8; r 13 11 2 2 r; r 17 11 2 2 r; . w 14,15 17,15; . w 4,2 27,1'],
    ['escorpiao', 'Escorpião', 'Criaturas', 'd 15 20 6 R; d 14 19 4.5 r; t 20 19 26 15 R; t 26 15 26 8 R; t 26 8 20 4 R; p y 20,2 14,5 20,8; l 10 17 4 14 r; l 10 21 3 21 r; l 11 24 5 28 r; l 19 23 25 27 r; t 9 14 7 9 r; p r 7,10 2,7 4,3 6,6 9,2 11,7; . k 12,17 15,17; . o 13,22 16,21'],
    ['peixe', 'Peixe', 'Criaturas', 'p b 1,15 8,8 18,7 24,14 18,23 8,22; p B 1,15 24,16 18,23 8,22; p c 23,15 31,7 29,15 31,24; p c 11,7 15,2 19,8; p c 11,22 14,27 17,22; r 5 12 3 3 w; r 6 13 1 1 k; . c 12,12 15,14 18,12 12,17 15,19 18,17; l 10 9 10 20 c; . w 3,4 5,2 2,7'],
    ['golem', 'Golem', 'Criaturas', 'r 9 2 14 10 G; r 9 2 14 3 g; r 5 12 22 12 G; r 5 12 22 3 g; r 1 12 5 14 D; r 26 12 5 14 D; r 1 12 5 3 G; r 26 12 5 3 G; r 8 24 6 7 D; r 18 24 6 7 D; r 12 6 3 2 c; r 17 6 3 2 c; d 15.5 18 3 C; d 15.5 18 1.6 c; . E 10,3 11,2 21,13 22,14 6,16; l 9 15 11 20 D; l 21 17 23 22 D'],
    ['fenix', 'Fênix', 'Criaturas', 'p r 14,12 6,2 0,4 1,12 5,18 12,20 9,27 15.5,24 15.5,10; p o 13,14 6,5 2,6 4,13 10,18; m; d 15.5 9 3.6 o; p y 14,5 15.5,0 17,5; p y 13,12 18,12 18,22 15.5,30 13,22; r 14 8 1 2 k; r 17 8 1 2 k; p y 15,10 17,10 16,12; . y 3,7 6,12 28,7 25,12'],
    ['cervo', 'Cervo', 'Criaturas', 'p n 10,13 15.5,11 15.5,31 13,30 11,22; p s 13,20 15.5,20 15.5,31 13,30; p n 10,14 3,13 9,18; m; l 12 12 8 6 S; l 8 6 9 1 S; l 8 6 3 6 S; l 3 6 2 2 S; l 11 10 4 10 S; l 19 12 23 6 S; l 23 6 22 1 S; l 23 6 28 6 S; l 28 6 29 2 S; l 20 10 27 10 S; r 12 17 2 2 k; r 18 17 2 2 k; r 14 27 4 3 k; . w 14,14 17,14 15,12'],
    ['gosma', 'Gosma', 'Criaturas', 'p E 2,29 3,19 8,10 15,7 22,10 28,19 29,29; p e 4,27 5,19 10,12 15,9 20,12 25,19 26,26; d 10 18 3 w; d 20 18 3 w; r 10 17 2 3 k; r 19 17 2 3 k; l 12 23 18 23 E; l 11 22 12 23 E; l 18 23 19 22 E; . w 9,13 10,12 8,15; d 25 8 1.8 e; d 5 9 1.4 e; . w 23,24 7,25'],
    ['vampiro', 'Vampiro', 'Criaturas', 'p z 3,31 1,12 8,19 15.5,31; p R 4,30 4,17 9,21 13,31; m; d 15.5 13 8 g; p z 7,13 6,4 15.5,2 15.5,8; p z 24,13 25,4 15.5,2 15.5,8; r 11 12 3 2 r; r 18 12 3 2 r; l 12 17 19 17 R; p w 13,18 15,18 14,21; p w 17,18 19,18 18,21; . r 14,22 14,24'],
    ['abelha', 'Abelha', 'Criaturas', 'd 10 7 5.5 c; d 20 6 5.5 c; d 10 7 3 w; d 20 6 3 w; d 15 18 8.5 y; r 11 10 3 17 z; r 17 10 3 17 z; r 22 15 2 7 z; p k 23,17 30,18 23,20; d 7 17 4 Y; r 5 15 2 3 k; l 5 13 2 9 k; l 8 13 7 9 k; . o 9,23 15,25'],
    ['espelho', 'Espelho', 'Mistério', 'd 15.5 12 11.5 y; d 15.5 12 10 Y; d 15.5 12 8.6 C; d 15.5 12 7.4 c; l 11 14 18 6 w; l 12 16 20 7 w; r 14 23 4 7 y; r 16 23 2 7 Y; d 15.5 30 1.8 r; d 15.5 1.6 1.6 p; d 4.5 12 1.4 p; d 26.5 12 1.4 p'],
    ['relogio', 'Relógio', 'Mistério', 'o 15.5 3 3 Y; d 15.5 17.5 13 Y; d 15.5 17.5 12 y; d 15.5 17.5 10 w; l 15 17 15 10 k; l 16 17 16 10 k; l 15 17 21 20 r; . k 15,8 15,27 6,17 25,17; . G 10,10 21,10 9,24 22,24; d 15.5 17.5 1.4 r'],
    ['bussola', 'Bússola', 'Mistério', 'd 15.5 15.5 14.5 Y; d 15.5 15.5 13 y; d 15.5 15.5 10.6 z; p r 22,6 18,18 13,13; p w 9,25 13,13 18,18; d 15.5 15.5 1.6 y; . c 15,6 15,25 6,15 25,15 16,6 16,25; . w 9,9 22,22; . y 24,24'],
    ['pergaminho', 'Pergaminho', 'Mistério', 'p s 6,4 26,4 26,26 6,26; r 3 2 26 5 S; r 3 2 26 2 s; r 3 24 26 5 S; r 3 24 26 2 s; r 2 2 3 5 N; r 27 2 3 5 N; r 2 24 3 5 N; r 27 24 3 5 N; l 9 10 22 10 n; l 9 13 20 13 n; l 9 16 22 16 n; l 9 19 16 19 n; d 21 20 2.4 r; d 21 20 1 R'],
    ['moeda', 'Moedas', 'Mistério', 'd 19 20 10.5 Y; d 18 19 10 y; o 18 19 8 Y; p Y 18,13 20,17 24,18 21,21 22,25 18,23 14,25 15,21 12,18 16,17; d 8 9 7 Y; d 7.5 8 6.5 y; o 7.5 8 5 Y; r 7 5 2 7 Y; . w 3,5 4,4 11,12 12,11; . w 26,5 27,6 28,5 27,4'],
    ['bau', 'Baú', 'Mistério', 'p n 3,14 5,6 9,3 22,3 26,6 28,14; p N 3,14 28,14 27,11 4,11; r 2 15 28 14 n; r 2 24 28 5 N; r 2 13 28 3 Y; r 2 13 28 1 y; r 6 3 3 26 Y; r 22 3 3 26 Y; r 13 12 6 8 y; r 15 14 2 4 k; . w 11,5 12,5; . y 15,0 11,1 20,1'],
    ['calice', 'Cálice', 'Mistério', 'p y 5,3 26,3 24,13 19,18 12,18 7,13; p Y 18,3 26,3 24,13 19,18 17,18; p R 7,3 24,3 23,7 8,7; p r 8,4 23,4 22,6 9,6; r 14 18 4 7 y; r 16 18 2 7 Y; p y 8,29 12,25 19,25 23,29; r 7 28 18 3 Y; d 15.5 12 2 c; . r 26,10 27,13 27,16'],
    ['teia', 'Teia', 'Mistério', 'l 0 0 31 31 g; l 31 0 0 31 g; l 15 0 15 31 g; l 0 15 31 15 g; l 15 9 20 11 w; l 20 11 22 15 w; l 22 15 20 20 w; l 20 20 15 22 w; l 15 22 11 20 w; l 11 20 9 15 w; l 9 15 11 11 w; l 11 11 15 9 w; l 15 3 24 7 w; l 24 7 28 15 w; l 28 15 24 24 w; l 24 24 15 28 w; l 15 28 7 24 w; l 7 24 3 15 w; l 3 15 7 7 w; l 7 7 15 3 w; d 21 21 3.4 z; . r 20,20 22,20; l 24 20 27 18 z; l 24 22 27 24 z; l 18 22 16 25 z'],
    ['runa', 'Pedra rúnica', 'Mistério', 'p G 9,30 4,20 7,6 15,1 24,5 28,18 23,30; p g 9,28 6,19 9,7 15,3 18,5 14,28; p D 24,5 28,18 23,30 19,30; l 15 8 15 24 c; l 16 8 16 24 c; l 16 9 21 13 c; l 21 13 16 17 c; l 15 16 10 21 c; l 15 9 10 12 c; . w 15,8 21,13 10,21; r 5 29 22 2 E'],
    ['caldeirao', 'Caldeirão', 'Mistério', 'd 15.5 20 11 z; r 4 11 23 9 z; d 12 19 6 D; r 2 9 27 4 D; r 4 9 23 2 e; r 5 28 4 3 z; r 22 28 4 3 z; d 10 6 2.6 e; d 18 4 3.2 e; d 23 7 1.8 e; . w 9,5 17,3; l 9 16 9 21 G; . y 14,31 17,31; p o 11,31 13,28 15.5,31 18,28 20,31'],
    ['lanterna', 'Lanterna', 'Mistério', 'o 15.5 4 3.6 G; p Y 8,9 12,6 19,6 23,9; r 7 9 18 3 y; r 9 12 14 14 z; d 15.5 19 5.6 o; d 15.5 19.5 3.8 y; d 15.5 20 1.8 w; r 9 12 2 14 Y; r 21 12 2 14 Y; r 7 26 18 3 y; r 7 28 18 2 Y; . y 3,16 28,16 4,22 27,22 2,10 29,10'],
    ['musica', 'Nota musical', 'Mistério', 't 11 6 11 24 v; t 25 3 25 21 v; p v 11,5 26,1 26,7 11,11; p p 12,5 25,2 25,3 12,7; d 8 25 4.6 V; d 7.5 24.5 3.4 v; d 22 22 4.6 V; d 21.5 21.5 3.4 v; . w 6,23 20,20; . y 4,8 5,9 6,8 5,7 29,27 30,28; . c 16,15 17,28 3,15'],
    ['engrenagem', 'Engrenagem', 'Mistério', 'r 13 0 6 32 Y; r 0 13 32 6 Y; t 5 5 25 25 Y; t 6 4 26 24 Y; t 25 5 5 25 Y; t 26 6 6 26 Y; d 15.5 15.5 11.5 y; o 15.5 15.5 10 Y; d 15.5 15.5 5 Y; d 15.5 15.5 4 z; d 15.5 15.5 1.6 c; . w 9,8 10,7 8,10; . r 23,23'],
    ['trevo', 'Trevo de quatro folhas', 'Mistério', 't 16 16 21 30 E; d 10 7 5 e; d 5 12 4.6 e; p e 4,14 10,3 15,15; d 21 7 5 e; d 26 12 4.6 e; p e 27,14 21,3 16,15; d 9 22 4.6 e; d 5 18 4.4 e; p e 4,16 15,15 9,26; d 22 22 4.6 e; d 26 18 4.4 e; p e 27,16 16,15 22,26; l 7 8 14 14 E; l 24 8 17 14 E; l 7 21 14 16 E; l 24 21 17 16 E; . w 8,5 23,5 4,20 25,20'],
    ['qualquer', 'Qualquer carta', '', 'p y 8,10 8,6 12,2 19,2 24,6 24,12 19,17 19,21 13,21 13,14 18,10 18,8 14,8 14,10; p Y 19,17 19,21 13,21; d 16 27 3 y; . w 11,4 12,4 10,6'],
    ['foguinho', 'Foguinho', '', 'p C 16,0 24,10 28,18 25,27 16,31 7,27 4,19 8,12 10,15 12,8; p c 16,7 21,15 24,20 21,27 16,29 10,27 8,20 11,17 13,18; p w 16,16 20,22 18,27 14,27 12,23'],
  ].map(Object.freeze);
  // (lote 567) os retratos (TC.retratos, se a página carregou antes): símbolos do tamanho da carta toda
  const RT = () => (root.TC && root.TC.retratos) || (typeof require === 'function' ? require('./retratos.js') : null); if (RT()) for (const [id, n, g] of RT().lista) SIMBOLOS.push([id, n, g, null]);
  const GRUPOS = [...new Set(SIMBOLOS.map(s => s[2]).filter(Boolean))], simbolo = k => SIMBOLOS.find(s => s[0] === k) || null;
  const PIPS = { divino: '..#..,#.#.#,.###.,#.#.#,..#..', heroi: '#####,#####,#####,.###.,..#..', vilao: '#...#,##.##,#####,.###.,..#..', realeza: '#.#.#,#.#.#,#####,#####,.###.', monstro: '#.#.#,#.#.#,.....,.###.,#####', morte: '.###.,#.#.#,#####,.###.,.#.#.', abismo: '.###.,#...#,#.#.#,#...#,.###.', natureza: '...##,.####,.###.,.##..,#....', mar: '.....,.#..#,#.##.,.#..#,#.##.', gelo: '#.#.#,.#.#.,#.#.#,.#.#.,#.#.#', maquina: '.#.#.,#####,.#.#.,#####,.#.#.', sonho: '.#...,###.#,.#...,...#.,#.###',
    arcano: '..#..,..#..,#####,.###.,#...#', copas: '.#.#.,#####,#####,.###.,..#..', espadas: '..#..,.###.,#####,..#..,.###.', ouros: '..#..,.###.,#####,.###.,..#..', paus: '.###.,.###.,#####,#####,..#..', sangue: '..#..,.###.,.###.,#####,.###.', noite: '..##.,.##..,.##..,.###.,..##.',
    eterea: '..#..,.#.#.,#...#,.#.#.,..#..', tempo: '#####,.###.,..#..,.###.,#####', inferno: '..#..,.##..,.###.,#####,.###.', tempestade: '..##.,.##..,####.,..##.,.##..', ilusao: '#...#,##.##,#####,#.#.#,.###.', ferrugem: '.#.#.,#####,.#.#.,#####,.#.#.' };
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
  const grades = new Map(), gradeDe = k => { if (!grades.has(k)) { const s = simbolo(k); grades.set(k, grade((s && s[3] ? s : simbolo('estrela'))[3])); } return grades.get(k); };
  // o retrato: na carta, a janela toda; num quadradinho (lado 40), a cabeça
  function pintaRetrato(c, k, x0, y0, alto) { const p = RT().pinta(k); for (let y = 0; y < Math.min(p.h, alto || p.h); y++) for (let x = 0; x < p.w; x++) { const q = p.d[y * p.w + x]; if (q) { c.fillStyle = q; c.fillRect(x0 + x, y0 + y, 1, 1); } } }
  const ehRet = k => !!RT() && RT().tem(k);
  function pintaSimbolo(c, k, x0, y0) { if (ehRet(k)) return pintaRetrato(c, k, x0 - 4, y0 - 7); gradeDe(k).forEach((l, i) => { if (l) { c.fillStyle = COR[l]; c.fillRect(x0 + i % 32, y0 + Math.floor(i / 32), 1, 1); } }); }
  // a foto do mestre vira pixel art: pequena, com menos cores e o pontilhado
  function pintaFoto(c, im) {
    const w = W - 8, h = H - 22, e = Math.max(w / im.naturalWidth, h / im.naturalHeight), t = novo(w, h), d = t.getContext('2d', { willReadFrequently: true }); d.imageSmoothingQuality = 'high'; d.drawImage(im, (w - im.naturalWidth * e) / 2, (h - im.naturalHeight * e) / 2, im.naturalWidth * e, im.naturalHeight * e);
    try { const q = d.getImageData(0, 0, w, h), p = q.data; for (let i = 0; i < p.length; i += 4) { const n = i / 4, b = (BAYER[(Math.floor(n / w) % 4) * 4 + n % w % 4] / 16 - 0.5) * 26; for (let j = 0; j < 3; j++) p[i + j] = Math.round(Math.max(0, Math.min(255, p[i + j] + b)) / 36) * 36; } d.putImageData(q, 0, 0); } catch (e2) { /* imagem de outro site: fica sem o pontilhado */ }
    c.drawImage(t, 4, 11);
  }
  /* (lote 527) a borda de cada tipo: o equipamento tem chapa e rebites; a invocação, um arco de retrato; o lugar, colunas; a armadilha, dentes */
  function borda(c, tp, bd) {
    const K = '#17121f', r = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(x, y, w, h); }, esp = (x, y, w, h, q) => { r(x, y, w, h, q); r(W - x - w, y, w, h, q); r(x, H - y - h, w, h, q); r(W - x - w, H - y - h, w, h, q); };
    if (tp === 'equip') { c.clearRect(0, 0, 3, 1); esp(1, 1, 5, 5, bd); esp(2, 2, 3, 3, K); esp(3, 3, 1, 1, '#fff6d8'); for (const y of [22, 44]) { r(1, y, 4, 3, bd); r(W - 5, y, 4, 3, bd); r(2, y + 1, 1, 1, K); r(W - 3, y + 1, 1, 1, K); } r(18, 1, 12, 3, bd); r(18, H - 4, 12, 3, bd); r(20, 2, 8, 1, K); r(20, H - 3, 8, 1, K); }
    else if (tp === 'npc') { for (let i = 0; i < 9; i++) { const n = Math.round(9 - Math.sqrt(81 - (9 - i) * (9 - i))); esp(3, 3 + i, n, 1, bd); r(3 + n, 3 + i, 1, 1, K); r(W - 4 - n, 3 + i, 1, 1, K); r(3 + n, H - 4 - i, 1, 1, K); r(W - 4 - n, H - 4 - i, 1, 1, K); } }
    else if (tp === 'lugar') { for (const x of [3, W - 6]) for (let y = 12; y < H - 12; y++) { r(x, y, 3, 1, y % 6 === 0 ? K : bd); if (y % 6) r(x + 1, y, 1, 1, '#fff6d8'); } esp(3, 8, 5, 3, bd); esp(3, 11, 4, 1, K); r(3, 3, W - 6, 2, bd); r(3, H - 5, W - 6, 2, bd); }
    else if (tp === 'arm') { for (let y = 5; y < H - 6; y += 6) for (let i = 0; i < 3; i++) { r(3, y + i, 3 - i, 1, bd); r(3, y + 4 - i, 3 - i, 1, bd); r(W - 6 + i, y + i, 3 - i, 1, bd); r(W - 6 + i, y + 4 - i, 3 - i, 1, bd); } for (let x = 13; x < W - 15; x += 6) for (let i = 0; i < 3; i++) { r(x + i, 3, 5 - i * 2, i + 1, bd); r(x + i, H - 4 - i, 5 - i * 2, i + 1, bd); } }
  }
  // a invertida: a moldura vermelha, rachada
  function rachada(c) {
    const f = (l, x, y, w, h) => { c.strokeStyle = l; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }; f('#e4454e', 1, 1, W - 2, H - 2); f('#8c1c34', 2, 2, W - 4, H - 4); c.fillStyle = '#17121f';
    for (const [x, y] of [[0, 20], [1, 21], [2, 22], [3, 22], [4, 23], [5, 25], [46, 40], [45, 41], [44, 43], [43, 43], [42, 45], [30, 1], [29, 2], [29, 3], [28, 4], [28, 5]]) c.fillRect(x, y, 1, 1);
  }
  /* o rosto da carta em 48 × 68: a moldura diz a raridade, o fundo diz o naipe */
  function rostoCv(ct, g, aoMudar, inv) {
    ct = rosto(eh(ct) ? ct : {}); g = int(g, 0, 3, 0); const ch = [ct.sb, ct.np, ct.img || '', g, ct.tp || '', inv ? 1 : 0].join('|'), f0 = ct.img ? fotos.get(ct.img) : null, pronta = !ct.img || (f0 && f0.ok);
    if (feitas.has(ch) && pronta) return feitas.get(ch);
    const cv = novo(W, H), c = cv.getContext('2d'), n = naipe(ct.np), A = rgb(n[2]), B = rgb(n[3]), bd = RAR_COR[g];
    c.fillStyle = '#17121f'; c.fillRect(1, 0, W - 2, H); c.fillRect(0, 1, W, H - 2); c.fillStyle = bd; c.fillRect(1, 1, W - 2, H - 2); c.fillStyle = '#17121f'; c.fillRect(3, 3, W - 6, H - 6);
    for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
      const r = Math.hypot(x - 23.5, (y - 33.5) * 0.86), v = Math.max(0, Math.min(1, 1 - r / 32)) * 4, k = Math.floor(v + BAYER[(y % 4) * 4 + x % 4] / 16) / 4;
      c.fillStyle = 'rgb(' + A.map((a, i) => Math.round(a + (B[i] - a) * k)).join(',') + ')'; c.fillRect(x, y, 1, 1);
    }
    const pip = (x, y, vira) => { (PIPS[n[0]] || '..#..,.#.#.,#...#,.#.#.,..#..').split(',').forEach((ln, j) => [...ln].forEach((q, i) => { if (q === '#') { c.fillStyle = n[4]; c.fillRect(x + (vira ? 4 - i : i), y + (vira ? 4 - j : j), 1, 1); } })); };
    if (ct.img) { let f = f0; if (!f) { f = { ok: false }; fotos.set(ct.img, f); const im = f.im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { f.ok = true; f.esp.forEach(z => z()); f.esp = []; }; im.onerror = () => { f.ruim = true; }; f.esp = []; im.src = ct.img; } if (f.ok) pintaFoto(c, f.im); else { if (!f.ruim && aoMudar) f.esp.push(aoMudar); if (f.ruim) pintaSimbolo(c, ct.sb, 8, 18); } }
    else { c.fillStyle = n[4]; for (let i = 0; i < 14; i++) { const r = sorteio(ch + i); const x = 5 + Math.floor(r() * 38), y = 5 + Math.floor(r() * 57); if (Math.hypot(x - 23.5, y - 33.5) > 17) { c.globalAlpha = 0.35 + r() * 0.5; c.fillRect(x, y, 1, 1); } } c.globalAlpha = 1; pintaSimbolo(c, ct.sb, 8, 18); }
    pip(5, 5); pip(W - 10, H - 10, true);
    // os enfeites da raridade: cantos (rara), cantos e meio (épica), e o fio de ouro por dentro (lendária)
    c.fillStyle = bd; const canto = (x, y, i, j) => { for (let q = 0; q < 5; q++) { c.fillRect(x + q * i, y, 1, 1); c.fillRect(x, y + q * j, 1, 1); } c.fillRect(x + i, y + j, 1, 1); };
    if (g >= 1) { canto(W - 5, 4, -1, 1); canto(4, H - 5, 1, -1); }
    if (g >= 2) { for (const y of [3, H - 5]) { c.fillRect(21, y, 6, 2); c.fillRect(23, y === 3 ? 5 : y - 1, 2, 1); } }
    if (g >= 3) { c.fillStyle = '#fff3b8'; for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2], [24, 1], [23, H - 2], [1, 34], [W - 2, 34]]) c.fillRect(x, y, 1, 1); c.fillStyle = bd; for (let y = 14; y < H - 14; y += 3) { c.fillRect(4, y, 1, 1); c.fillRect(W - 5, y, 1, 1); } }
    borda(c, ct.tp, bd, g); if (inv) rachada(c);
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
    const pinta = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(o.verso ? verso() : rostoCv(ct, o.g, pinta, o.inv), 0, 0); }; pinta();
    const L = bolhas(o.custo); if (!L.length) return cv;      // (lote 527) o custo numa bolha, por cima da carta: a primeira barra em cima, a segunda embaixo
    const cx = document.createElement('span'), t = Math.max(16, Math.round(px * 0.3)); cx.className = 'ctb'; cx.style.cssText = 'position:relative;display:inline-block;flex:none;width:' + cv.style.width + ';height:' + cv.style.height; cx.append(cv);
    L.slice(0, 2).forEach((b, i) => { const n = document.createElement('i'); n.className = 'ctbola' + (b.hp ? ' hp' : ''); n.textContent = b.t; n.title = (b.sug ? 'Sugerido: ' : 'Custa ') + b.t + ' de ' + b.b; n.setAttribute('aria-hidden', 'true');
      n.style.cssText = 'position:absolute;display:grid;place-items:center;box-sizing:border-box;min-width:' + t + 'px;height:' + t + 'px;padding:0 ' + (b.t.length > 1 ? 3 : 0) + 'px;border-radius:' + t + 'px;border:2px solid #17121f;box-shadow:inset 0 0 0 1px #ffffff80;font:700 ' + Math.max(11, Math.round(t * 0.6)) + 'px/1 "Atkinson Hyperlegible Next","Segoe UI",sans-serif;font-style:normal;color:#fff;background:' + b.cor + ';' + (i ? 'right:-' : 'left:-') + Math.round(t * 0.22) + 'px;' + (i ? 'bottom:-' : 'top:-') + Math.round(t * 0.22) + 'px'; cx.append(n); }); return cx;
  }
  // as bolhas de um custo: [{ t: '2' ou '2/3', b: a barra, cor, hp }]
  function bolhas(c) {
    if (!eh(c) || !c.b) return []; const f = x => { const v = int(x.v, 0, 9999, 0), ate = int(x.ate, 0, 9999, 0); return v || ate ? { t: (x.sug != null ? x.sug : v + (ate > v ? '/' + ate : '')) + (x.p ? '%' : ''), b: String(x.b), hp: /^(vida|hp|life)$/i.test(x.b), cor: /^(vida|hp|life)$/i.test(x.b) ? '#c22f3f' : /^mana$/i.test(x.b) ? '#2a6fd8' : '#7a48c0' } : null; };
    return [c].concat(Array.isArray(c.mais) ? c.mais : []).map(f).filter(Boolean);
  }
  // nas telas montadas em texto: um lugar marcado, que hidratar() troca pelo desenho
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const html = (ct, o) => '<i data-ctf="' + esc(JSON.stringify([ct, o || {}])) + '"></i>';
  function hidratar(raiz) { raiz.querySelectorAll('i[data-ctf]').forEach(i => { try { const [ct, o] = JSON.parse(i.dataset.ctf); i.replaceWith(o.sb ? simboloEl(o.sb, o.px) : el(ct, o)); } catch (e) { i.remove(); } }); }
  function simboloEl(k, px) { const rt = ehRet(k), cv = novo(rt ? 40 : 32, rt ? 40 : 32); cv.style.width = cv.style.height = (px || 48) + 'px'; cv.style.imageRendering = 'pixelated'; cv.setAttribute('aria-hidden', 'true'); if (rt) pintaRetrato(cv.getContext('2d'), k, 0, 0, 40); else pintaSimbolo(cv.getContext('2d'), k, 0, 0); return cv; }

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
    A('sacerdotisa', '', 'Um véu cobre a boca do alvo: ele fica em silêncio.', { m: 'alvo', al: 6, q: 'i', c: [['silencio', 1, 'candes', 'a']] }, 'copas', null, { an: 'selo' }),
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
    A('diabo', '', 'Correntes de fumaça marcam o alvo: ele se machuca e fica amaldiçoado.', { m: 'alvo', al: 6, q: 'i', d: 2, c: [['maldicao', 2, null, 'a']] }, 'sangue', { ch: 40, d: 2, txt: 'Um pacto: muito mais forte, mas a maldição cobra você também (o mestre diz como).' }, { an: 'caveira' }),
    A('torre', '', 'Um raio racha a torre: dano em área, e quem está embaixo cai.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', d: 3, c: [['caido', 1, 'vigor', 'a']] }, 'espadas', { ch: 25, d: 1, txt: 'A torre cai para todos os lados: mais forte, e pega aliados também.', q: 't' }, { an: 'raioceu', custo: { b: 'Mana', v: 3 } }),
    A('estrela', '', 'Uma estrela cai do céu num alvo distante.', { m: 'alvo', al: 10, q: 'i', d: 3 }, 'noite', null, { an: 'queda' }),
    A('lua', '', 'Uma lua de mentira confunde o alvo.', { m: 'alvo', al: 6, q: 'i', c: [['confuso', 1, 'candes', 'a']] }, 'noite', { ch: 35, d: 0, txt: 'A lua engana quem lançou: o alvo é sorteado pelo mestre.' }, { an: 'nevoa' }),
    A('sol', '', 'Um clarão de meio-dia queima e cega.', { m: 'ponto', al: 6, f: 'circ', r: 2, q: 'i', d: 2, c: [['cego', 1, 'DES', 'a']] }, 'ouros', null, { an: 'bmbluz' }),
    A('julgamento', '', 'A trombeta soa: quem está em volta se machuca e cai.', { m: 'volta', r: 3, q: 'i', d: 2, c: [['caido', 1, 'vigor', 'a']] }, 'ouros', null, { an: 'ondas', custo: { b: 'Mana', v: 3 } }),
    A('mundo', '', 'Um ciclo se fecha. Puxa 3 cartas.', { m: 'si', q: 'a' }, 'paus', null, { an: 'aura', ct: { sb: 'mundo', np: 'paus', px: 3 } }),
  ]);

  rostoCv.verso = verso;
  const api = { crescer, normNivel, baseNivel, evoluida, normBu, serveEm, contaHist, candidatas, trazer, buscaSo, resolver, buDe, suspiro, reservar, pegarReserva, fusao, nomesCasas, textoBu, textoUl, forte, RAR, RAR_COR, NAIPES, REGIOES, naipe, regiaoNova, ESPECIAIS, PRONTOS, PADRAO, SIMBOLOS, GRUPOS, ARCANOS, MAX_TIRAGEM, simbolo, rosto, normCt, normCj, ehCartomante, secreta, inverter, baralho, textoBar, itensDe, naMao, barDe, cartasDe, combosDe, copias, deck, total, montado, porNoDeck, porCopia, avisoDeck,
    resgatar, TIPOS, ATRS, nomeTipo, nomeCasa, normCasa, normEq, contaEq, nomeAtr, visual, naRaridade, tipoDe, face, tirar, deFora, devolver, ganhos, ecoDe, regras, textoSe, textoEq, textoDz, bolhas,
    ler, trava, avisoJogar, avisoPuxar, faltaPuxar, cabem, quantasPuxa, puxarMao, puxar, jogar, descartar, guardar, pegarGuardada, misturar, situacao, travaCombo, combinar, podeEspecial, especial, grade, editorBar, el, html, hidratar, simboloEl, rostoCv, W, H };
  (root.TC || (root.TC = {})).cartas = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
