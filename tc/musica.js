/* =======================================================================
   TC.musica (lote 505) — as notas do bardo: o instrumento, a partitura e a música. Lógica pura e dois pedaços de tela.

   Uma nota é uma letra: b branca, z azul, a amarela, v vermelha, r roxa, g verde, c cinza; x é a coringa (vale por qualquer uma).
   O instrumento é um item da ficha com inst:
     { c: as cores que ele toca, n: quantas notas por vez (1 a 6), g: o que gasta ('livre': de graça, 1 vez por turno;
       'acao': 1 ação a cada vez; 'dois': de graça 1 vez, e de novo por 1 ação),
       e: a mecânica especial ('' | 'troca' | 'coringa' | 'repete' | 'efeito'), ef: { nota: o que ela faz } (só no 'efeito') }
   A música é a habilidade com nt (a sequência, até 6 notas) e nf (quantas das últimas notas ficam depois de lançar).
   A partitura fica no estado da ficha: estado.nt = { l: as notas, cb: o combate, k: a rodada, n: notas tocadas nela,
     v: quantas ainda dá para desfazer sem perder a vez, ek: a rodada do especial, x: coringas gastas no combate }.
   ======================================================================= */
; (function (root) {
  'use strict';
  const MAX = 6;
  // [letra, nome, cor, cor clara, a ideia, o efeito sugerido]
  const NOTAS = Object.freeze([
    ['b', 'Branca', '#e9e4d6', '#ffffff', 'cura', 'Cura um pouco um aliado'],
    ['z', 'Azul', '#4a8fe0', '#a9d0ff', 'protege', 'Dá um pouco de Defesa'],
    ['a', 'Amarela', '#e8b830', '#fff0a0', 'move', 'Um aliado anda 1 cédula'],
    ['v', 'Vermelha', '#d6463f', '#ffa89c', 'machuca', 'Causa um pouco de dano'],
    ['r', 'Roxa', '#9a5ad8', '#dcb8ff', 'atrapalha', 'Atrapalha um inimigo'],
    ['g', 'Verde', '#4fae5a', '#b4f0b0', 'fortalece', 'Dá um bônus pequeno a um aliado'],
    ['c', 'Cinza', '#8a919e', '#d3d8e0', 'silencia', 'Enfraquece um efeito do inimigo'],
  ]);
  const GASTOS = Object.freeze([['livre', 'De graça', '1 vez por turno'], ['acao', 'Uma ação', 'a cada vez que toca'], ['dois', 'De graça e mais', '1 vez de graça, e de novo por 1 ação']]);
  const ESPECIAIS = Object.freeze([['', 'Nenhuma', ''], ['troca', 'Trocar uma nota', '1 vez por turno, muda a cor de uma nota já tocada'], ['coringa', 'Nota coringa', '1 vez por luta, uma nota que vale por qualquer cor'],
    ['repete', 'Repetir a última', '1 vez por turno, a última nota sai de novo'], ['efeito', 'Nota com efeito', 'cada nota tocada já faz algo pequeno']]);
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const info = k => NOTAS.find(n => n[0] === k) || (k === 'x' ? ['x', 'Coringa', '#3fd0c8', '#ffffff', 'vale por qualquer uma', ''] : null);
  const nome = k => (info(k) || [, '?'])[1];
  const int = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
  // a sequência arrumada (lista de letras); com coringa só na partitura
  const seq = (l, comX) => (Array.isArray(l) ? l : typeof l === 'string' ? [...l] : []).filter(k => NOTAS.some(n => n[0] === k) || (comX && k === 'x')).slice(0, MAX);
  const texto = l => seq(l, true).map(k => nome(k).toLowerCase()).join(', ');

  function instrumento(x) {
    if (!eh(x)) return null;
    const c = NOTAS.map(n => n[0]).filter(k => (Array.isArray(x.c) ? x.c : []).includes(k));
    const o = { c, n: int(x.n, 1, MAX, 2), g: GASTOS.some(g => g[0] === x.g) ? x.g : 'livre', e: ESPECIAIS.some(s => s[0] === x.e) ? x.e : '' };
    if (o.e === 'efeito') { o.ef = {}; for (const k of c) { const t = String((eh(x.ef) && x.ef[k]) || '').replace(/\s+/g, ' ').trim().slice(0, 80); if (t) o.ef[k] = t; } }
    return o;
  }
  function textoInst(x) {
    const i = instrumento(x); if (!i) return '';
    if (!i.c.length) return 'Falta escolher as notas.';
    return 'Toca ' + i.n + (i.n === 1 ? ' nota' : ' notas') + ' por vez: ' + texto(i.c) + '. ' + { livre: 'De graça, 1 vez por turno.', acao: 'Gasta 1 ação.', dois: 'De graça 1 vez por turno, e de novo por 1 ação.' }[i.g]
      + (i.e ? ' ' + ESPECIAIS.find(s => s[0] === i.e)[1] + '.' : '');
  }
  /* (lote 517) os instrumentos sugeridos, para o mestre dar com um clique: [nome, o instrumento]. Depois ele muda o que quiser na ficha */
  const sug = (c, n, g, e) => instrumento({ c: [...c], n, g, e, ef: e === 'efeito' ? Object.fromEntries([...c].map(k => [k, info(k)[5]])) : undefined });
  const PRONTOS = Object.freeze([['Alaúde', sug('bag', 2, 'livre', '')], ['Tambor', sug('av', 2, 'livre', 'repete')], ['Flauta', sug('bzg', 1, 'dois', 'efeito')], ['Harpa', sug('bzr', 3, 'acao', 'troca')], ['Violino', sug('vzr', 2, 'acao', 'coringa')]]);
  const doItem = it => (it && it.inst ? instrumento(it.inst) : null);
  const itensDe = ficha => (eh(ficha) && Array.isArray(ficha.itens) ? ficha.itens : []).filter(it => { const i = doItem(it); return !!i && i.c.length > 0; });
  const naMao = ficha => itensDe(ficha).find(it => it.equipado !== false) || null;

  /* ---------- a partitura ---------- ctx = { cb: o combate de agora (null fora dele), r: a rodada } */
  const vazio = ctx => ({ l: [], cb: ctx.cb || null, k: ctx.cb ? ctx.r || 1 : null, n: 0, v: 0, ek: null, x: 0 });
  function ler(estado, ctx) {
    ctx = ctx || {};
    const e = eh(estado) && eh(estado.nt) ? estado.nt : null;
    if (!e || (e.cb || null) !== (ctx.cb || null)) return vazio(ctx);      // as notas ficam até o fim da luta: outra luta, partitura vazia
    const l = seq(e.l, true), k = ctx.cb ? ctx.r || 1 : null;
    const s = { l, cb: ctx.cb || null, k: e.k == null ? null : e.k, n: int(e.n, 0, 99, 0), v: int(e.v, 0, l.length, 0), ek: e.ek == null ? null : e.ek, x: int(e.x, 0, 9, 0) };
    if (s.k !== k) { s.k = k; s.n = 0; s.v = 0; }
    return s;
  }
  const emLuta = s => !!s.cb;
  // dá para tocar mais uma nota? { ok, falta, acao (esta nota começa uma vez que gasta ação) }
  function podeTocar(inst, s) {
    if (!inst) return { ok: false, falta: 'Pegue um instrumento.' };
    if (s.l.length >= MAX) return { ok: false, falta: 'A partitura está cheia. Lance uma música ou apague.' };
    if (!emLuta(s)) return { ok: true, falta: '', acao: false };
    const comeca = s.n % inst.n === 0, vez = Math.floor(s.n / inst.n);
    if (inst.g === 'livre' && vez >= 1) return { ok: false, falta: 'Já tocou neste turno.' };
    return { ok: true, falta: '', acao: comeca && (inst.g === 'acao' || (inst.g === 'dois' && vez >= 1)) };
  }
  const copia = s => Object.assign({}, s, { l: s.l.slice() });
  function tocar(inst, s, k) {
    const p = podeTocar(inst, s);
    if (!p.ok || !inst.c.includes(k)) return { ok: false, falta: p.falta || 'Este instrumento não toca essa nota.', s };
    const z = copia(s); z.l.push(k); z.n++; z.v = Math.min(z.l.length, z.v + 1);
    return { ok: true, s: z, acao: p.acao, ef: inst.e === 'efeito' ? (inst.ef && inst.ef[k]) || info(k)[5] : '' };
  }
  // apagar as últimas é de graça; a nota tocada agora ainda devolve a vez dela
  function apagar(s, q) {
    const z = copia(s);
    for (let i = 0; i < (q || 1) && z.l.length; i++) { z.l.pop(); if (z.v > 0) { z.v--; z.n = Math.max(0, z.n - 1); } }
    return z;
  }
  function podeEspecial(inst, s) {
    if (!inst || !['troca', 'coringa', 'repete'].includes(inst.e)) return { ok: false, falta: '' };
    if (inst.e !== 'coringa' && emLuta(s) && s.ek === s.k) return { ok: false, falta: 'Já usou neste turno.' };
    if (inst.e === 'coringa' && emLuta(s) && s.x >= 1) return { ok: false, falta: 'Já usou nesta luta.' };
    if (inst.e !== 'troca' && s.l.length >= MAX) return { ok: false, falta: 'A partitura está cheia.' };
    if (inst.e !== 'coringa' && !s.l.length) return { ok: false, falta: 'Toque uma nota antes.' };
    return { ok: true, falta: '' };
  }
  // o especial: 'troca' pede o lugar (i) e a nota nova (k)
  function especial(inst, s, i, k) {
    const p = podeEspecial(inst, s); if (!p.ok) return { ok: false, falta: p.falta, s };
    const z = copia(s); z.v = 0;
    if (inst.e === 'troca') { if (!(i >= 0 && i < z.l.length) || !inst.c.includes(k)) return { ok: false, falta: 'Escolha a nota.', s }; z.l[i] = k; z.ek = z.k; }
    else if (inst.e === 'repete') { z.l.push(z.l[z.l.length - 1]); z.ek = z.k; }
    else { z.l.push('x'); z.x++; }
    return { ok: true, s: z };
  }
  // a música bate: a partitura inteira, desde a primeira nota, é a música. 'comeca': ainda pode virar ela
  const igual = (a, b) => a === b || b === 'x';
  function situacao(nt, l) {
    nt = seq(nt); l = seq(l, true);
    if (!nt.length) return { bate: true, comeca: true, falta: [] };
    const comeca = l.length <= nt.length && l.every((k, i) => igual(nt[i], k));
    return { bate: comeca && l.length === nt.length, comeca, falta: comeca ? nt.slice(l.length) : nt.slice() };
  }
  // lançou: ficam só as últimas nf notas (sem nada escrito, a partitura fica vazia)
  function lancar(h, s) { const z = copia(s), nf = int(h && h.nf, 0, MAX, 0); z.l = nf ? z.l.slice(-nf) : []; z.v = 0; return z; }
  const trava = (nt, l) => { const q = situacao(nt, l); return q.bate ? '' : q.comeca && seq(l, true).length ? 'Falta tocar: ' + texto(q.falta) + '.' : 'Toque: ' + texto(nt) + '.'; };

  /* ---------- o desenho ---------- cada nota tem um formato: não depende só da cor */
  const FORMAS = {
    b: ['.....kk...', '.....kwk..', '.....kakk.', '.....kkwk.', '.....k.kk.', '.....k....', '..kkkk....', '.kwaak....', '.kaaak....', '..kkk.....'],
    z: ['...kkkkkk.', '...kaaaak.', '...kkkkkk.', '...k....k.', '...k....k.', '...k....k.', '.kkk..kkk.', 'kwak.kwak.', 'kaak.kaak.', '.kk...kk..'],
    a: ['....kk....', '....kk....', '....kk....', '....kk....', '...kwwk...', '..kwaaak..', '.kwaaaaak.', '..kaaaak..', '...kaak...', '....kk....'],
    v: ['.kkkkkkkk.', '.kwaaaaak.', '..kwaaak..', '...kaak...', '....kk....', '....kk....', '....kk....', '....kk....', '..kkkkkk..', '..kkkkkk..'],
    r: ['...kkkk...', '..kwaaak..', '.kwkkkaak.', '.kk...kak.', '.....kaak.', '....kaak..', '...kak....', '...kkk....', '...kak....', '...kkk....'],
    g: ['.....k....', '.....kk...', '.....kak..', '.....kwak.', '.....kkak.', '.....k.kk.', '.kkkkk....', 'kwwaak....', 'kaaaak....', '.kkkk.....'],
    c: ['..........', '..kkkkkk..', '.kwwaaaak.', 'kwaakkaaak', 'kaak..kaak', 'kak....kak', 'kk..kk..kk', '...kwak...', '...kaak...', '....kk....'],
    x: ['....kk....', '....kk....', '.kk.kk.kk.', '..kkwwkk..', 'kkkwaawkkk', 'kkkwaawkkk', '..kkwwkk..', '.kk.kk.kk.', '....kk....', '....kk....'],
  };
  function icone(k, px) {
    const L = FORMAS[k], n = info(k); if (!L || !n) return '';
    const P = { k: '#14171f', w: n[3], a: n[2] }, por = {};
    L.forEach((ln, y) => [...ln].forEach((c, x) => { if (P[c]) (por[c] = por[c] || []).push('M' + x + ' ' + y + 'h1v1h-1z'); }));
    return '<svg viewBox="0 0 10 10" width="' + (px || 20) + '" height="' + (px || 20) + '" shape-rendering="crispEdges" aria-hidden="true">' + Object.keys(por).map(c => '<path d="' + por[c].join('') + '" fill="' + P[c] + '"/>').join('') + '</svg>';
  }
  // a nota dentro da casinha da cor dela
  const casa = (k, px, cls) => { const n = info(k); return n ? '<span class="mus-n' + (cls ? ' ' + cls : '') + '" style="--mc:' + n[2] + '" title="' + n[1] + '">' + icone(k, px || 20) + '</span>' : '<span class="mus-n vazia' + (cls ? ' ' + cls : '') + '"></span>'; };
  const linha = (l, px, ate) => { const s = seq(l, true), out = s.map(k => casa(k, px)); for (let i = s.length; i < (ate || 0); i++) out.push(casa('', px)); return '<span class="mus-l" role="img" aria-label="' + (texto(s) || 'sem notas') + '">' + out.join('') + '</span>'; };

  /* ---------- as telas de editar ---------- (o instrumento no item; a sequência na habilidade) */
  const CSS = '.mus-l{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap}.mus-n{display:inline-grid;place-items:center;padding:3px;box-sizing:content-box;background:color-mix(in srgb,var(--mc,#888) 55%,#20242c);border:2px solid var(--mc,#888)}.mus-n.vazia{width:20px;height:20px;background:#0003;border:2px dashed #8886}'
    + '.mus-ed{display:grid;gap:10px;padding:12px;border:2px solid var(--line,#8886)}.mus-ed .mus-q{font-weight:700}.mus-ch{display:flex;flex-wrap:wrap;gap:6px}.mus-b{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 11px;font:inherit;color:inherit;background:transparent;border:2px solid var(--line,#8886);cursor:pointer;text-align:left}.mus-b small{display:block;opacity:.75}.mus-b.on{border-color:var(--mc,#e6ab4f);background:color-mix(in srgb,var(--mc,#e6ab4f) 22%,transparent)}.mus-b:focus-visible{outline:3px solid #4fc3d6;outline-offset:2px}.mus-b:disabled{opacity:.45;cursor:default}.mus-ef{display:grid;grid-template-columns:auto 1fr;gap:6px 8px;align-items:center}.mus-ef input{font:inherit;min-width:0;width:100%;box-sizing:border-box;padding:7px 9px}';
  function estilo(d) { if (d.getElementById('mus-css')) return; const s = d.createElement('style'); s.id = 'mus-css'; s.textContent = CSS; d.head.appendChild(s); }
  function el(d, tag, cls, html) { const x = d.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  function botao(d, html, on, fn, o) { const b = el(d, 'button', 'mus-b' + (on ? ' on' : ''), html); b.type = 'button'; if (o && o.cor) b.style.setProperty('--mc', o.cor); if (o && o.d) b.setAttribute('data-mus', o.d); if (o && o.off) b.disabled = true; b.setAttribute('aria-pressed', !!on); b.onclick = fn; return b; }
  function manter(box, fn) { const f = box.ownerDocument.activeElement, k = f && box.contains(f) ? f.getAttribute('data-mus') : null; fn(); if (k) { const n = box.querySelector('[data-mus="' + k + '"]'); if (n) n.focus(); } }
  // o instrumento: as cores, quantas por vez, o que gasta e a mecânica especial. mudar(inst) a cada clique
  function editorInst(caixa, inst, mudar) {
    const d = caixa.ownerDocument; estilo(d);
    let i = instrumento(inst) || { c: [], n: 2, g: 'livre', e: '' };
    const poe = p => { i = instrumento(Object.assign({}, i, p)); mudar(i); manter(caixa, pinta); };
    function pinta() {
      const box = el(d, 'div', 'mus-ed'), q = t => el(d, 'span', 'mus-q', t), ch = l => { const c = el(d, 'div', 'mus-ch'); l.forEach(x => c.appendChild(x)); return c; };
      box.append(q('Que notas ele toca?'), ch(NOTAS.map(n => botao(d, casa(n[0], 20) + '<span>' + n[1] + '<small>' + n[4] + '</small></span>', i.c.includes(n[0]), () => poe({ c: i.c.includes(n[0]) ? i.c.filter(k => k !== n[0]) : i.c.concat([n[0]]) }), { cor: n[2], d: 'c' + n[0] }))),
        q('Quantas notas por vez?'), ch([1, 2, 3, 4, 5, 6].map(n => botao(d, String(n), i.n === n, () => poe({ n }), { d: 'n' + n }))),
        q('O que gasta para tocar?'), ch(GASTOS.map(g => botao(d, '<span>' + g[1] + '<small>' + g[2] + '</small></span>', i.g === g[0], () => poe({ g: g[0] }), { d: 'g' + g[0] }))),
        q('Mecânica especial'), ch(ESPECIAIS.map(s => botao(d, '<span>' + s[1] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</span>', i.e === s[0], () => poe({ e: s[0] }), { d: 'e' + s[0] }))));
      if (i.e === 'efeito') { const g = el(d, 'div', 'mus-ef'); for (const k of i.c) { const inp = d.createElement('input'); inp.value = (i.ef && i.ef[k]) || ''; inp.maxLength = 80; inp.placeholder = info(k)[5]; inp.setAttribute('aria-label', 'O que a nota ' + nome(k).toLowerCase() + ' faz'); inp.setAttribute('data-mus', 'f' + k); inp.onchange = () => { i = instrumento(Object.assign({}, i, { ef: Object.assign({}, i.ef, { [k]: inp.value }) })); mudar(i); }; g.append(el(d, 'span', '', casa(k, 18)), inp); } box.append(q('O que cada nota faz?'), g); }
      caixa.replaceChildren(box);
    }
    pinta();
  }
  // a música: clicar nas notas em ordem. mudar({ nt, nf })
  function editorSeq(caixa, h, mudar) {
    const d = caixa.ownerDocument; estilo(d);
    let nt = seq(h && h.nt), nf = int(h && h.nf, 0, nt.length, 0);
    const poe = () => { nf = Math.min(nf, nt.length); mudar({ nt: nt.slice(), nf }); manter(caixa, pinta); };
    function pinta() {
      const box = el(d, 'div', 'mus-ed'), ch = l => { const c = el(d, 'div', 'mus-ch'); l.forEach(x => c.appendChild(x)); return c; };
      box.append(el(d, 'div', '', linha(nt, 26, MAX)),
        ch(NOTAS.map(n => botao(d, casa(n[0], 20) + '<span>' + n[1] + '</span>', false, () => { if (nt.length < MAX) { nt.push(n[0]); poe(); } }, { cor: n[2], d: 'p' + n[0], off: nt.length >= MAX })).concat([botao(d, 'Apagar a última', false, () => { nt.pop(); poe(); }, { d: 'del', off: !nt.length })])));
      if (nt.length) box.append(el(d, 'span', 'mus-q', 'Depois de lançar, o que fica na partitura?'), ch([0].concat(nt.map((_, i) => i + 1)).map(n => botao(d, n === 0 ? 'Nada' : n === nt.length ? 'Tudo' : n === 1 ? 'A última nota' : 'As últimas ' + n, nf === n, () => { nf = n; poe(); }, { d: 'k' + n }))));
      caixa.replaceChildren(box);
    }
    pinta();
  }

  const API = { MAX, PRONTOS, NOTAS, GASTOS, ESPECIAIS, FORMAS, info, nome, seq, texto, instrumento, textoInst, doItem, itensDe, naMao, ler, podeTocar, tocar, apagar, podeEspecial, especial, situacao, trava, lancar, icone, casa, linha, estilo, editorInst, editorSeq };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') { window.TC = window.TC || {}; window.TC.musica = API; }
})(typeof window !== 'undefined' ? window : this);
