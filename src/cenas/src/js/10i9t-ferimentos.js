/* ---------------------------------------------------------------
   10i9t. O TIPO DE SANGRAMENTO (lotes 491 e 492): o que cai no chão quando o token se machuca.
   · A lista mora em TC.ferimentos (a mesma da ficha e do Bestiário). O desenho no chão, em 10i3c.
   · (lote 492) O Dalmo não gostou das marcas de ferimento por cima do token: saíram. Só o chão fica marcado.
   · t.res     o tipo (sem campo: sangue). t.resF: veio da ficha. t.resM: o mestre escolheu neste token, e a ficha não troca.
   --------------------------------------------------------------- */
const Ferimentos = (() => {
  const F = TC.ferimentos;
  // o <select>: os tipos prontos primeiro, depois todos os tipos. dá a chave do resíduo ('' = igual à ficha)
  function escolha(id, v, ao, op) {
    const s = h('select', { class: 'in', id, disabled: !!(op && op.preso), 'aria-label': 'Tipo de sangramento', onchange: e => { const x = e.target.value; ao(x.startsWith('p:') ? F.PRONTOS.find(q => q[0] === x.slice(2))[2] : x, x); } },
      op && op.ficha ? h('option', { value: '', text: op.ficha }) : null,
      op && op.prontos ? h('optgroup', { label: 'Tipos prontos' }, F.PRONTOS.map(([k, n]) => h('option', { value: 'p:' + k, text: n }))) : null,
      h('optgroup', { label: 'Tipo de sangramento' }, F.LISTA.map(([k, n]) => h('option', { value: k, text: n }))));
    s.value = op && op.igual ? '' : (op && op.pronto && F.PRONTOS.some(q => q[0] === op.pronto) ? 'p:' + op.pronto : null) || (F.ok(v) ? v : 'sangue'); return s;
  }
  const mostra = k => h('p', { class: 'note', text: F.diz(k) });
  // no painel do token. Com ficha: o mestre pode deixar igual à ficha ou escolher outro só para este token
  function campo(t, U) {
    const k = Marcas.resDe(t), daFicha = !!t.char, livre = isGM() || !t.resF, q = daFicha ? Fichas.sangramento(t.char) : '';
    return h('div', { class: 'fer-campo' }, UI.kit.field('Tipo de sangramento', escolha('tk-res', k, v => {
      if (v === '' && daFicha) { const d = Fichas.sangramento(t.char); return U({ res: F.limpo(d), resF: d ? 1 : undefined, resM: undefined }, 'Tipo de sangramento'); }
      U({ res: F.limpo(v), resF: undefined, resM: daFicha && isGM() ? 1 : undefined }, 'Tipo de sangramento');
    }, { prontos: true, preso: !livre, ficha: daFicha ? 'Igual à ficha: ' + F.de(q || 'sangue')[1] : null, igual: daFicha && !t.resM && (!!t.resF || k === 'sangue') }), 'stack'), mostra(k));
  }
  // na janela Token novo: a escolha acompanha o nome até alguém mexer nela
  function campoNovo(nomeEl) {
    let k = F.sugere(nomeEl.value) || 'sangue', mexeu = false; const pv = h('div', {}, mostra(k)), pinta = () => pv.replaceChildren(mostra(k));
    const s = escolha('nt-res', k, v => { k = v; mexeu = true; pinta(); }, { prontos: true, pronto: k === 'sangue' ? 'pessoa' : '' });
    nomeEl.addEventListener('input', () => { if (mexeu) return; const q = F.sugere(nomeEl.value) || 'sangue'; if (q !== k) { k = q; s.value = q === 'sangue' ? 'p:pessoa' : q; pinta(); } });
    return { el: h('div', { class: 'fer-campo' }, UI.kit.field('Do que ele é feito? (tipo de sangramento)', s, 'stack'), pv), poe: t => { const v = F.limpo(k); if (v) t.res = v; else delete t.res; } };
  }
  return { campo, campoNovo, escolha, F };
})();
