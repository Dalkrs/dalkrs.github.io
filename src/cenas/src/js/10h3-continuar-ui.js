/* (lote 389) A janela do Continuar o mapa: escolher o lado (também as diagonais), o tamanho, o bioma, o que tem no
   pedaço novo e a névoa; ver a prévia antes; "Gerar outro" sorteia de novo; um clique na prévia marca onde a estrada
   sai. "Aplicar" põe na cena (com Desfazer). Só o mestre, só no mapa em pixel. */
const ContinuarUI = (() => {
  const LADOS = [['no', '↖'], ['n', '↑ Norte'], ['ne', '↗'], ['o', '← Oeste'], [null, ''], ['l', 'Leste →'], ['so', '↙'], ['s', 'Sul ↓'], ['se', '↘']];
  const NOME = { n: 'norte', s: 'sul', l: 'leste', o: 'oeste', ne: 'nordeste', no: 'noroeste', se: 'sudeste', so: 'sudoeste' };
  const st = { lado: 'n', tam: 'm', bioma: '', conteudo: 'surpresa', nevoa: false, saidas: [], seed: 1 };
  let cp = null, vez = 0, sc0 = null;

  // onde fica o pedaço novo na cópia (em quadrados): [x0, y0, w, h]
  function pedaco() {
    if (!cp || !sc0) return null;
    const dW = cp.cols - sc0.cols, dH = cp.rows - sc0.rows, l = st.lado;
    if (l === 'n') return [0, 0, cp.cols, dH];
    if (l === 's') return [0, sc0.rows, cp.cols, dH];
    if (l === 'o') return [0, 0, dW, cp.rows];
    if (l === 'l') return [sc0.cols, 0, dW, cp.rows];
    return null;
  }

  function abrir() {
    sc0 = Store.scene();
    if (!sc0 || !PixelMapa.valido(sc0.px) || sc0.px.src) { UI.toast('O Continuar o mapa só funciona no mapa em pixel.'); return; }
    st.saidas = []; st.seed = 1 + Math.floor(Math.random() * 2147483000); cp = null;
    const K = UI.kit;
    const tela = h('canvas', { class: 'cont-cv', width: 640, height: 420, 'aria-label': 'A prévia do mapa continuado' });
    const aviso = h('p', { class: 'cont-aviso', text: '' });
    const caixa = h('div', { class: 'cont-prev' }, tela, aviso);
    const rosa = h('div', { class: 'cont-rosa' }, LADOS.map(([k, t]) => k ? h('button', { type: 'button', class: 'seg-b' + (st.lado === k ? ' on' : ''), 'data-lado': k, title: 'Continuar para o ' + NOME[k], onclick: () => { st.lado = k; st.saidas = []; marcar(); gerar(); } }, t) : h('span', { class: 'cont-meio', text: '◆' })));
    const marcar = () => rosa.querySelectorAll('[data-lado]').forEach(b => b.classList.toggle('on', b.dataset.lado === st.lado));
    // (o seg comum guarda o valor de quando foi feito: aqui a janela não se refaz, então os botões se acendem sozinhos)
    const segTam = h('div', { class: 'seg', role: 'group', id: 'cont-tam' }, [['p', 'Pequeno'], ['m', 'Médio'], ['g', 'Grande']].map(([v, n]) => h('button', { type: 'button', class: 'seg-b' + (st.tam === v ? ' on' : ''), 'data-v': v, 'aria-pressed': String(st.tam === v),
      onclick: e => { if (st.tam === v) return; st.tam = v; st.saidas = []; e.currentTarget.parentElement.querySelectorAll('.seg-b').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); gerar(); } }, n)));
    const bios = typeof Biomas !== 'undefined' ? Biomas.LISTA : [];
    const selBio = h('select', { class: 'in', id: 'cont-bio', onchange: e => { st.bioma = e.target.value; gerar(); } }, [h('option', { value: '' }, 'Igual ao da borda')].concat(bios.map(b => h('option', { value: b.id, selected: st.bioma === b.id ? true : null }, b.n))));
    const selCont = h('select', { class: 'in', id: 'cont-cont', onchange: e => { st.conteudo = e.target.value; gerar(); } }, Gerador.CONTEUDOS.map(([k, n]) => h('option', { value: k, selected: st.conteudo === k ? true : null }, n)));
    const nevoa = K.toggle('cont-nevoa', st.nevoa, v => { st.nevoa = v; gerar(); }, 'O pedaço novo nasce coberto pela névoa');
    const lado = h('div', { class: 'cont-lado' },
      K.field('Para onde', rosa, 'stack'),
      K.field('Tamanho', segTam, 'stack'),
      K.field('Bioma', selBio, 'stack'),
      K.field('O que tem lá', selCont, 'stack'),
      nevoa,
      h('div', { class: 'row' }, K.btn('Gerar outro', () => { st.seed = 1 + Math.floor(Math.random() * 2147483000); st.saidas = []; gerar(); }, { kind: 'small', id: 'cont-outro' }),
        K.btn('Tirar as saídas', () => { st.saidas = []; gerar(); }, { kind: 'small', id: 'cont-tira' })),
      K.note('A estrada: clique na prévia, perto da borda do pedaço novo, onde ela deve sair. Um clique por estrada.'));
    tela.onclick = ev => {
      const P = pedaco(); if (!P || !tela._esc) { if (!P) UI.toast('Nas diagonais a estrada segue sozinha.'); return; }
      const r = tela.getBoundingClientRect(), x = ((ev.clientX - r.left) * (tela.width / r.width) - tela._ox) / tela._esc, y = ((ev.clientY - r.top) * (tela.height / r.height) - tela._oy) / tela._esc;
      if (x < P[0] || y < P[1] || x > P[0] + P[2] || y > P[1] + P[3]) { UI.toast('Clique dentro do pedaço novo (o que tem a borda tracejada).'); return; }
      st.saidas.push([+x.toFixed(2), +y.toFixed(2)]); gerar();
    };
    UI.modal({
      title: 'Continuar o mapa', cls: 'cont-modal', xl: true,
      body: h('div', { class: 'cont-grid' }, caixa, lado),
      actions: [{ label: 'Cancelar' }, { label: 'Aplicar', kind: 'primary', run: () => {
        if (!cp) { UI.toast('Espere a prévia terminar.'); return false; }
        const sc = Store.scene(); if (sc !== sc0) return;
        Gerador.aplicarPronto(sc, cp);
        UI.toast('O mapa continuou para o ' + NOME[st.lado] + '.', { action: 'Desfazer', run: () => { Gerador.desfazerContinuar(sc); UI.refresh(); } });
        UI.refresh();
      } }],
    });
    async function gerar() {
      const minha = ++vez; cp = null; aviso.textContent = 'Gerando a prévia…'; caixa.classList.add('gerando');
      let r = null;
      try { r = await Gerador.preparar(sc0, st.lado, { tam: st.tam, bioma: st.bioma || undefined, conteudo: st.conteudo, nevoa: st.nevoa, saidas: st.saidas, seed: st.seed }); } catch (e) { console.error(e); }
      if (minha !== vez) return;
      caixa.classList.remove('gerando');
      if (!r) { aviso.textContent = 'Não deu: o mapa precisa estar em pixel e caber (até 400 quadrados de cada lado). Tente um tamanho menor.'; return; }
      cp = r; aviso.textContent = cp.cols + ' × ' + cp.rows + ' quadrados' + (st.saidas.length ? ' · ' + st.saidas.length + (st.saidas.length === 1 ? ' saída marcada' : ' saídas marcadas') : '');
      desenhar(tela);
    }
    gerar();
  }

  function desenhar(tela) {
    let img = null;
    try { img = PixelMapa.desenhar(PixelMapa.planoDe(cp) || cp.px); } catch (e) { console.error(e); }
    const ctx = tela.getContext('2d'), esc = Math.min(tela.width / cp.cols, tela.height / cp.rows);
    const ox = Math.round((tela.width - cp.cols * esc) / 2), oy = Math.round((tela.height - cp.rows * esc) / 2);
    tela._esc = esc; tela._ox = ox; tela._oy = oy;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.translate(ox, oy);
    ctx.imageSmoothingEnabled = false;
    if (img) ctx.drawImage(img, 0, 0, cp.cols * esc, cp.rows * esc);
    // o pedaço novo: a borda tracejada (e, nas diagonais, o mapa de antes)
    const P = pedaco();
    ctx.save(); ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd25e';
    if (P) ctx.strokeRect(P[0] * esc + 1, P[1] * esc + 1, P[2] * esc - 2, P[3] * esc - 2);
    else { const dx = st.lado.includes('o') ? cp.cols - sc0.cols : 0, dy = st.lado.includes('n') ? cp.rows - sc0.rows : 0; ctx.strokeStyle = '#9fd0ff'; ctx.strokeRect(dx * esc + 1, dy * esc + 1, sc0.cols * esc - 2, sc0.rows * esc - 2); }
    ctx.restore();
    if (st.nevoa && P) { ctx.fillStyle = 'rgba(20,24,36,.45)'; ctx.fillRect(P[0] * esc, P[1] * esc, P[2] * esc, P[3] * esc); }
    // as saídas marcadas
    st.saidas.forEach(([x, y], i) => {
      ctx.beginPath(); ctx.arc(x * esc, y * esc, 8, 0, TAU); ctx.fillStyle = '#e8792b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x * esc, y * esc + 0.5);
    });
  }
  return { abrir, st };
})();
