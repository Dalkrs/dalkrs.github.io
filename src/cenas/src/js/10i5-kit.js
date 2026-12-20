/* (lote 387) A tabela que um token carrega: as poções do Dottore (rola 2d8 e escolhe mais uma).
   t.kit = { n: 'Poções', tab: [nomes], l: [[índice, usado?], ...], r: dados que o Preparar rola, e: quantos se escolhem }.
   Na invocação: os dados não repetem. No Preparar de cada rodada: pode repetir, e as usadas saem.
   Quem mexe: o dono do token e o mestre. Os outros só veem. */
const KitTok = (() => {
  const rolar = n => 1 + Math.floor(Math.random() * n);
  const cor = i => KIT_CORES[i % KIT_CORES.length];

  // avisa a mesa (todos veem): o título e os dados
  function avisar(t, titulo, resumo, dd) {
    try {
      const T = window.TC && window.TC.ponte;
      if (T && T.estado && T.estado.mesa && typeof T.publicar === 'function') T.publicar('cena', { kind: 'uso', titulo: String(titulo).slice(0, 120), resumo: String(resumo || '').slice(0, 600), total: null, char: t.char || null, oculto: !!t.hidden, dd: dd || [] });
    } catch (e) { /* sem a casca */ }
  }
  const pode = t => isGM() || ownsTok(t);
  const gravar = (t, l, label) => { const t0 = Store.get('tokens', t.id); if (!t0 || !t0.kit) return; Store.tx(label, () => Store.upd('tokens', t.id, { kit: Object.assign({}, t0.kit, { l }) })); };

  /* Prepara: as usadas saem, rola r dados (sem repetir na invocação) e abre a escolha das e que faltam.
     inicial = true na invocação. */
  function preparar(tid, inicial) {
    const t = Store.get('tokens', tid);
    if (!t || !t.kit) return;
    const k = t.kit, N = k.tab.length;
    const fica = inicial ? [] : k.l.filter(x => !x[1]);
    const novos = [], dd = [];
    for (let i = 0; i < k.r && fica.length + novos.length < KIT_MAX; i++) {
      let v = rolar(N), tent = 0;
      if (inicial) while (novos.includes(v - 1) && tent++ < 40 && novos.length < N) v = rolar(N);
      dd.push([N, v]); novos.push(v - 1);
    }
    const l = fica.concat(novos.map(i => [i, false]));
    gravar(t, l, inicial ? k.n + ': preparadas' : 'Preparar ' + k.n.toLowerCase());
    if (k.r) avisar(t, `${tokName(t)} prepara ${k.n.toLowerCase()} (${k.r}d${N})`, novos.map(i => k.tab[i]).join(', ') + (k.e ? ` · escolhe mais ${k.e}` : ''), dd);
    if (k.e > 0) setTimeout(() => escolher(tid, k.e, inicial), 50);
    else UI.refresh && UI.refresh();
  }

  // a janela para escolher as que faltam (um clique por item; na invocação, sem repetir)
  function escolher(tid, quantas, semRepetir) {
    const t = Store.get('tokens', tid);
    if (!t || !t.kit) return;
    const k = t.kit, pegas = [];
    const ja = () => (Store.get('tokens', tid) || t).kit.l.map(x => x[0]);
    const lista = h('div', { class: 'kit-esc' });
    const pintar = () => {
      lista.replaceChildren(...k.tab.map((nome, i) => {
        const bloq = semRepetir && (ja().includes(i) || pegas.includes(i));
        const n = pegas.filter(x => x === i).length;
        return h('button', { type: 'button', class: 'kit-op' + (n ? ' on' : ''), disabled: bloq && !n ? true : null, style: `--kc:${cor(i)}`,
          onclick: () => { if (n) pegas.splice(pegas.indexOf(i), 1); else if (pegas.length < quantas) pegas.push(i); else { pegas.shift(); pegas.push(i); } pintar(); } },
          h('span', { class: 'kit-num', text: String(i + 1) }), h('span', { text: nome }), n > 1 ? h('b', { text: ' ×' + n }) : null);
      }));
    };
    pintar();
    UI.modal({
      title: `${tokName(t)}: escolha mais ${quantas === 1 ? '1' : quantas} (${k.n.toLowerCase()})`,
      text: 'Clique na que quiser. ' + (semRepetir ? 'Na invocação não repete.' : 'Pode repetir.'),
      body: lista,
      actions: [{ label: 'Depois' }, { label: 'Pôr', kind: 'primary', run: () => {
        if (!pegas.length) return;
        const t0 = Store.get('tokens', tid); if (!t0 || !t0.kit) return;
        gravar(t0, t0.kit.l.concat(pegas.map(i => [i, false])).slice(0, KIT_MAX), 'Escolher ' + k.n.toLowerCase());
        avisar(t0, `${tokName(t0)} escolhe`, pegas.map(i => k.tab[i]).join(', '), []);
      } }],
    });
  }

  // a seção no painel do token
  function secao(t, K) {
    if (!t.kit) return null;
    const k = t.kit, mexe = pode(t), livres = k.l.filter(x => !x[1]).length;
    const chips = h('div', { class: 'kit-chips' }, k.l.length ? k.l.map((x, j) => h('button', {
      type: 'button', class: 'kit-chip' + (x[1] ? ' usada' : ''), style: `--kc:${cor(x[0])}`, disabled: mexe ? null : true,
      title: mexe ? (x[1] ? 'Usada. Clique para desmarcar.' : 'Clique quando usar.') : '',
      onclick: () => { const l = k.l.map((y, i) => (i === j ? [y[0], !y[1]] : y)); gravar(t, l, x[1] ? 'Desmarcar ' + k.tab[x[0]] : 'Usou ' + k.tab[x[0]]); if (!x[1]) avisar(t, `${tokName(t)} usa ${k.tab[x[0]]}`, '', []); },
    }, h('span', { class: 'kit-dot' }), k.tab[x[0]])) : K.note('Nenhuma agora.'));
    return K.sec('s-kit', k.n + ' (' + livres + ')', true,
      chips,
      mexe ? h('div', { class: 'row' },
        k.r || k.e ? K.btn('Preparar' + (k.r ? ` (${k.r}d${k.tab.length}${k.e ? ' + ' + k.e : ''})` : ''), () => preparar(t.id, false), { kind: 'small', id: 'tk-kit-prep', title: 'Tira as usadas, rola os dados no chat e abre a escolha.' }) : null,
        K.btn('+ Uma', () => escolher(t.id, 1, false), { kind: 'small', id: 'tk-kit-mais' }),
        k.l.some(x => x[1]) ? K.btn('Tirar as usadas', () => gravar(t, k.l.filter(x => !x[1]), 'Tirar as usadas'), { kind: 'small' }) : null) : null,
      mexe ? K.note('Clique na ' + k.n.toLowerCase().replace(/s$/, '') + ' quando usar: ela fica riscada até o próximo Preparar.') : null);
  }

  // as bolinhas em volta do token (só as que ainda não foram usadas)
  function desenhar(ctx, t, x, y, raio, px) {
    if (!t.kit || !t.kit.l.length) return;
    const l = t.kit.l.filter(v => !v[1]); if (!l.length) return;
    const r = clamp(raio * 0.17, 3.5 * px, 8 * px), R = raio + r * 0.9;
    ctx.save();
    l.forEach((v, i) => {
      const a = (i - (l.length - 1) / 2) * Math.min(0.55, 2.4 / l.length);     // num arco do lado direito (em cima ficam as barras, embaixo as condições)
      const bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R;      // (lote 392: o nome "px" aqui escondia o tamanho do ponto — a borda saía enorme)
      ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU);
      ctx.fillStyle = cor(v[0]); ctx.fill();
      ctx.lineWidth = 1.4 * px; ctx.strokeStyle = 'rgba(10,12,20,.85)'; ctx.stroke();
    });
    ctx.restore();
  }
  return { preparar, escolher, secao, desenhar, cor };
})();
