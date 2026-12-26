/* ---------------------------------------------------------------
   10i8v. A DISPUTA ANTES DO EFEITO (lote 467, pedido do Dalmo: "nunca depois, porque a gente quer que o Bruno veja o que está
   acontecendo de efeito também"). Vale para os golpes especiais, o arremesso, os portais, os efeitos do Shift+E e as mecânicas do chefe.
   · pede: "Vai ter disputa?". Cada pessoa na área: Disputa, Leva ou Escapa. As disputas rolam uma por vez, na tela de sempre, e só
     então o efeito acontece.
   · poe: quem escapou fica fora das contas do golpe (Arremesso.kit.naLinha e noCirculo perguntam escapou()) enquanto ele passa.
   · desvia: na hora do impacto, "DESVIOU" em cima de quem escapou, e o aviso para o mestre escolher para onde a pessoa vai.
   · O FOCO: podem estar acontecendo vários golpes ao mesmo tempo (sc.gps). com(id, fn) roda fn "dentro" de um deles, e prende(fn) guarda
     o golpe e a disputa de agora para quando fn rodar (os relógios, as janelas): GolpeEsp.gp() responde sempre o golpe certo.
   · livre: as janelas de vários golpes fazem fila, uma de cada vez.
   --------------------------------------------------------------- */
const Previa = (() => {
  const T = id => (id ? Store.get('tokens', id) : null), DURA = 9000;
  let at = { fora: new Set(), res: {}, ate: 0 }, foco = '', preso = false;
  const recente = () => Date.now() < at.ate, escapou = id => recente() && at.fora.has(id), nota = id => (recente() && at.res[id]) || '';
  const poe = r => { at = { fora: new Set((r && r.fora) || []), res: (r && r.res) || {}, ate: Date.now() + DURA }; };
  const foca = id => { foco = id || ''; }, emFoco = () => foco, soEle = () => preso && !!foco;
  const dentro = (f, a, p, fn) => { const f0 = foco, a0 = at, p0 = preso; foco = f; preso = p; if (a) at = a; try { return fn(); } finally { foco = f0; preso = p0; if (a) at = a0; } };
  const com = (id, fn) => dentro(id || '', null, !!id, fn);
  // so: guarda só o golpe em foco (a disputa é a que acabou de sair)
  const prende = (fn, so) => { const f = foco, a = so ? null : at; return fn && ((...q) => dentro(f, a, !!f, () => fn(...q))); };
  const fila = []; let tF = 0;
  const ocupado = () => UI.modalOpen() || !!(Ataque.conf && Ataque.conf()) || !!document.querySelector('.pedg');
  function andaFila() { clearTimeout(tF); if (fila.length && !ocupado()) fila.shift()(); if (fila.length) tF = setTimeout(andaFila, 260); }
  function livre(fn) { fn = prende(fn); if (!fila.length && !ocupado()) return fn(); const c = Store.S.current; fila.push(() => { if (Store.S.current === c) fn(); }); clearTimeout(tF); tF = setTimeout(andaFila, 260); }
  function desvia(ids, org, ms) {
    const cena = Store.S.current; if (!ids || !ids.length) return;
    setTimeout(() => { const l = ids.map(T).filter(Boolean); if (Store.S.current !== cena || !l.length) return; GolpeEsp.manda({ g: 'desviou', a: '', c: '#7fe08a', ms: 1500, pts: l.slice(0, 12).map(t => tokC(t, Store.scene()).slice(0, 2).concat((t.size || 1) / 2)), bat: [[0, 'som']] }); setTimeout(() => Empurrao.esquivou(l.map(t => t.id), org || null), 500); }, ms || 0);
  }
  // { nome, de (quem ataca), ids, so (o botão "Só o efeito"), cancela(), ok({ fora, res, so }) }. Sem ninguém na área, segue direto
  function pede(o, est) {
    if (!est) o = Object.assign({}, o, { ok: prende(o.ok, 1), cancela: prende(o.cancela, 1) });
    const de = T(o.de), l = est || [...new Set(o.ids || [])].filter(id => id !== o.de).map(T).filter(t => t && !t.prop).map(t => ({ id: t.id, q: 'd', res: '' }));
    if (!isGM() || !l.length) return o.ok({ fora: [], res: {} }); const estado = { contra: o.de || (est && est.contra) || '' };
    const pronto = so => { const r = { fora: l.filter(x => x.q === 'e').map(x => x.id), res: Object.fromEntries(l.filter(x => x.res).map(x => [x.id, x.res])) }; if (so) { r.so = 1; r.fora = []; } poe(r); o.ok(r); };
    const faltam = () => l.filter(x => x.q === 'd'), volta = () => { l.contra = estado.contra; pede(o, l); };
    function rola() {
      const x = faltam()[0]; if (!x) return pronto(); const a = T(estado.contra), t = T(x.id); if (!t || !a || a.id === x.id) { x.q = t ? 'l' : 'e'; return rola(); }
      const cena = Store.S.current; if (!Ataque.disputar(a, t, { nome: o.nome, aoCancelar: () => setTimeout(volta, 0), aoFim: r => { x.q = r.venceu ? 'l' : 'e'; x.res = `${r.venceu ? 'perdeu' : 'venceu'} a disputa (${r.b} × ${r.a})`; setTimeout(() => { if (Store.S.current === cena) rola(); }, 250); } })) volta();
    }
    const corpo = h('div', { class: 'arr-tela pv-tela' }), bt = () => { const b = document.querySelector('.pv-modal .modal-a .btn.primary'); if (!b) return; const n = faltam().length; PxIcones.por(b, n ? (n === 1 ? '🎲 Rolar a disputa' : `🎲 Rolar ${n} disputas`) : 'Fazer agora'); b.disabled = n > 0 && !estado.contra; };
    const pinta = () => { corpo.replaceChildren(...[h('p', { class: 'cm-ajuda', text: 'Primeiro a disputa, depois o efeito.' }),
      !de && faltam().length ? UI.kit.field('Disputa contra quem?', UI.kit.inSelect('pv-de', estado.contra, [['', 'Escolha…']].concat(Store.scene().tokens.filter(k => !k.prop && !k.clone).map(k => [k.id, tokName(k)])), v => { estado.contra = v; pinta(); }), 'stack') : null,
      h('div', { class: 'pv-l' }, l.map(x => { const t = T(x.id); return t ? h('div', { 'data-pv': x.id }, UI.kit.tokenAvatar(t, 44), h('div', { class: 'pv-n' }, h('b', { text: tokName(t) }), x.res ? h('small', { text: x.res }) : null), h('div', { class: 'pv-q', role: 'group', 'aria-label': tokName(t) }, [['d', '🎲 Disputa'], ['l', 'Leva'], ['e', 'Escapa']].map(([v, n]) => h('button', { type: 'button', class: 'emp-p' + (x.q === v ? ' on' : ''), 'data-q': v, 'aria-pressed': x.q === v ? 'true' : 'false', text: n, onclick: () => { x.q = v; x.res = ''; pinta(); } })))) : null; }))].filter(Boolean)); bt(); };
    pinta(); let foi = false;
    UI.modal({ title: `${o.nome}: vai ter disputa?`, cls: 'pv-modal', body: corpo, actions: (o.naoCancela ? [] : o.so ? [{ label: 'Só o efeito', run: () => { foi = true; setTimeout(() => pronto(true), 0); } }] : [{ label: 'Cancelar', run: () => { foi = true; if (o.cancela) o.cancela(); } }]).concat([{ label: l.length === 1 ? 'Não, leva direto' : 'Não, todos levam', run: () => { foi = true; for (const x of l) if (x.q === 'd') x.q = 'l'; setTimeout(pronto, 0); } }, { label: 'Rolar', kind: 'primary', run: () => { foi = true; setTimeout(rola, 0); } }]), onCancel: () => { if (foi) return; if (o.naoCancela) { for (const x of l) if (x.q === 'd') x.q = 'l'; setTimeout(pronto, 0); } else if (o.cancela) o.cancela(); } });      // (a mecânica do chefe cai de qualquer jeito)
    bt();
  }
  /* os que saem um a um (as lâminas, as esferas, os pilares): pergunta uma vez por pessoa, e vale até o golpe acabar */
  const memo = new Map();
  function umaVez(chave, o) {
    const m = memo.get(chave), v = m && Date.now() - m.t < 120000 ? m : { t: 0, r: { fora: [], res: {} }, ja: new Set(), esp: null }; if (memo.size > 20) memo.clear(); memo.set(chave, v); v.t = Date.now();
    if (v.esp) { v.esp.push(prende(() => umaVez(chave, o))); return; }      // a pergunta deste golpe está na tela: os próximos esperam a resposta
    const novos = o.ids.filter(id => !v.ja.has(id)), segue = () => { poe(v.r); o.ok(v.r, o.ids.filter(id => v.r.fora.includes(id))); }, solta = () => { const l = v.esp || []; v.esp = null; for (const f of l) f(); }; if (!novos.length) return segue();
    v.esp = []; pergunta(Object.assign({}, o, { ids: novos, cancela: () => { solta(); if (o.cancela) o.cancela(); }, ok: r => { for (const id of novos) v.ja.add(id); v.r.fora.push(...r.fora); Object.assign(v.r.res, r.res); segue(); solta(); } }));
  }
  const pergunta = o => (isGM() && ocupado() && (o.ids || []).length ? livre(() => pede(o)) : pede(o));
  return { com, prende, foca, emFoco, soEle, livre, pede: pergunta, umaVez, poe, desvia, recente, escapou, nota };
})();
