/* (lote 389) A janela do Continuar o mapa: escolher o lado (também as diagonais), o tamanho, o bioma, o que tem no
   pedaço novo e a névoa; ver a prévia antes; "Gerar outro" sorteia de novo; um clique na prévia marca onde a estrada
   sai. "Aplicar" põe na cena (com Desfazer). Só o mestre, só no mapa em pixel. */
const ContinuarUI = (() => {
  const LADOS = [['no', '↖'], ['n', '↑ Norte'], ['ne', '↗'], ['o', '← Oeste'], [null, ''], ['l', 'Leste →'], ['so', '↙'], ['s', 'Sul ↓'], ['se', '↘']];
  const NOME = { n: 'norte', s: 'sul', l: 'leste', o: 'oeste', ne: 'nordeste', no: 'noroeste', se: 'sudeste', so: 'sudoeste' };
  const st = { lado: 'n', tam: 'm', bioma: '', conteudo: 'surpresa', nevoa: false, saidas: [], seed: 1, rio: { k: 'auto' }, estrada: { k: 'auto' } };
  // (lote 433) o rio e a estrada do pedaço novo: ter ou não, de onde vem, para onde vai, a largura, ou o traço à mão
  const VIAS = [['rio', 'Rio', 1, '#5ab4ec', 'o rio'], ['estrada', 'Estrada', 2, '#e0a45a', 'a estrada']], OPOSTO = { n: 's', s: 'n', l: 'o', o: 'l' }, SETA = { n: '↑ Norte', s: '↓ Sul', l: '→ Leste', o: '← Oeste' };
  let lapis = null, risco = [];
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
    st.saidas = []; st.seed = 1 + Math.floor(Math.random() * 2147483000); cp = null; st.rio = { k: 'auto' }; st.estrada = { k: 'auto' }; lapis = null; risco = [];
    const K = UI.kit;
    const tela = h('canvas', { class: 'cont-cv', width: 640, height: 420, 'aria-label': 'A prévia do mapa continuado' });
    const aviso = h('p', { class: 'cont-aviso', text: '' });
    const caixa = h('div', { class: 'cont-prev' }, tela, aviso);
    const rosa = h('div', { class: 'cont-rosa' }, LADOS.map(([k, t]) => k ? h('button', { type: 'button', class: 'seg-b' + (st.lado === k ? ' on' : ''), 'data-lado': k, title: 'Continuar para o ' + NOME[k], onclick: () => { st.lado = k; st.saidas = []; zeraVias(); marcar(); pintaVias(); gerar(); } }, t) : h('span', { class: 'cont-meio', text: '◆' })));
    const marcar = () => rosa.querySelectorAll('[data-lado]').forEach(b => b.classList.toggle('on', b.dataset.lado === st.lado));
    // (o seg comum guarda o valor de quando foi feito: aqui a janela não se refaz, então os botões se acendem sozinhos)
    const segTam = h('div', { class: 'seg', role: 'group', id: 'cont-tam' }, [['p', 'Pequeno'], ['m', 'Médio'], ['g', 'Grande']].map(([v, n]) => h('button', { type: 'button', class: 'seg-b' + (st.tam === v ? ' on' : ''), 'data-v': v, 'aria-pressed': String(st.tam === v),
      onclick: e => { if (st.tam === v) return; st.tam = v; st.saidas = []; semTraco(); pintaVias(); e.currentTarget.parentElement.querySelectorAll('.seg-b').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); gerar(); } }, n)));
    const bios = typeof Biomas !== 'undefined' ? Biomas.LISTA : [];
    const selBio = h('select', { class: 'in', id: 'cont-bio', onchange: e => { st.bioma = e.target.value; gerar(); } }, [h('option', { value: '' }, 'Igual ao da borda')].concat(bios.map(b => h('option', { value: b.id, selected: st.bioma === b.id ? true : null }, b.n))));
    const selCont = h('select', { class: 'in', id: 'cont-cont', onchange: e => { st.conteudo = e.target.value; gerar(); } }, Gerador.CONTEUDOS.map(([k, n]) => h('option', { value: k, selected: st.conteudo === k ? true : null }, n)));
    // o que chega na borda do mapa de antes, do lado escolhido
    const chega = c => { try { return st.lado.length === 1 && Emenda.bordaDe(sc0.px, st.lado).some(f => f.c === c); } catch (e) { return false; } };
    const semTraco = () => { for (const [k] of VIAS) delete st[k].pts; lapis = null; risco = []; };
    const zeraVias = () => { semTraco(); for (const [k] of VIAS) { delete st[k].de; delete st[k].para; } };
    const caixaVias = h('div', { id: 'cont-vias', class: 'cont-lado', style: 'max-height:none;overflow:visible;padding:0' });
    const pintaVias = () => {
      tela.classList.toggle('lapis', !!lapis);
      if (st.lado.length > 1) { caixaVias.replaceChildren(K.note('Rio e estrada: nas diagonais eles seguem sozinhos. Para escolher, use Norte, Sul, Leste ou Oeste.')); return; }
      const livres = ['n', 'o', 'l', 's'].filter(k => k !== OPOSTO[st.lado]);
      caixaVias.replaceChildren(...VIAS.map(([k, nome, c, cor, o]) => {
        const v = st[k], vem = chega(c), muda = x => { Object.assign(v, x); pintaVias(); gerar(); };
        if (v.k === 'sim') { if (!vem && !livres.includes(v.de)) v.de = livres.find(z => z !== st.lado); if (!livres.includes(v.para) || (!vem && v.para === v.de)) v.para = vem ? st.lado : livres.find(z => z !== v.de && !VIAS.some(q => q[0] !== k && st[q[0]].k === 'sim' && st[q[0]].para === z)) || livres.find(z => z !== v.de); }
        const botoes = (campo, atual, fora) => h('div', { class: 'cont-lados', style: `--cc:${cor}`, 'data-campo': campo }, livres.map(z => h('button', { type: 'button', 'data-v': z, class: atual === z && !v.pts ? 'on' : '', disabled: z === fora ? true : null, 'aria-pressed': String(atual === z && !v.pts), onclick: () => { delete v.pts; if (lapis === k) lapis = null; muda({ [campo]: z }); } }, SETA[z])));
        const seg = (id, val, ops, f) => h('div', { class: 'seg', role: 'group', id }, ops.map(([x, n]) => h('button', { type: 'button', class: 'seg-b' + (val === x ? ' on' : ''), 'data-v': x, 'aria-pressed': String(val === x), onclick: () => f(x) }, n)));
        const sem = c === 1 ? 'Sem rio' : 'Sem estrada', com = c === 1 ? 'Com rio' : 'Com estrada';
        return K.field(nome + (vem ? ' (já chega até aqui)' : ''), h('div', {}, seg('cont-' + k, v.k, [['auto', vem ? 'Segue sozinho'.replace('sozinho', c === 1 ? 'sozinho' : 'sozinha') : 'Tanto faz'], ['nao', sem], ['sim', com]], x => { if (x !== 'sim') { delete v.pts; if (lapis === k) lapis = null; } muda({ k: x }); }),
          v.k === 'nao' && vem ? K.note(c === 1 ? 'O rio que chega acaba num lago pequeno.' : 'A estrada que chega some no mato.') : null,
          v.k === 'sim' ? h('div', { class: 'cont-op' },
            vem ? null : h('span', { text: `De onde vem ${o}?` }), vem ? null : botoes('de', v.de),
            h('span', { text: `Para onde vai ${o}?` }), botoes('para', v.para, vem ? null : v.de),
            vem ? null : seg('cont-' + k + '-larg', v.larg || 'm', c === 1 ? [['p', 'Riacho'], ['m', 'Rio'], ['g', 'Rio largo']] : [['p', 'Trilha'], ['m', 'Estrada'], ['g', 'Larga']], x => muda({ larg: x })),
            K.btn(lapis === k ? 'Agora risque na prévia…' : v.pts ? 'Desenhar de novo' : 'Desenhar à mão', () => { lapis = lapis === k ? null : k; pintaVias(); }, { kind: 'small', id: 'cont-' + k + '-lapis' }),
            v.pts ? K.btn('Apagar o traço', () => { delete v.pts; muda({}); }, { kind: 'small' }) : null) : null), 'stack');
      }));
    };
    pintaVias();
    const nevoa = K.toggle('cont-nevoa', st.nevoa, v => { st.nevoa = v; gerar(); }, 'O pedaço novo nasce coberto pela névoa');
    const lado = h('div', { class: 'cont-lado' },
      K.field('Para onde', rosa, 'stack'),
      K.field('Tamanho', segTam, 'stack'),
      caixaVias,
      K.field('Bioma', selBio, 'stack'),
      K.field('O que tem lá', selCont, 'stack'),
      nevoa,
      h('div', { class: 'row' }, K.btn('Gerar outro', () => { st.seed = 1 + Math.floor(Math.random() * 2147483000); st.saidas = []; gerar(); }, { kind: 'small', id: 'cont-outro' }),
        K.btn('Tirar as saídas', () => { st.saidas = []; gerar(); }, { kind: 'small', id: 'cont-tira' })),
      K.note('Quando a estrada já chega aqui, um clique na prévia, perto da borda, também marca onde ela sai.'));
    const posDe = ev => {      // o ponto do ponteiro, em quadrados do mapa final (o canvas pode ter folga dos lados)
      const r = tela.getBoundingClientRect(), z = Math.min(r.width / tela.width, r.height / tela.height), fx = (r.width - tela.width * z) / 2, fy = (r.height - tela.height * z) / 2;
      return [((ev.clientX - r.left - fx) / z - tela._ox) / tela._esc, ((ev.clientY - r.top - fy) / z - tela._oy) / tela._esc];
    };
    let riscando = false, pulaClique = false;
    tela.onpointerdown = ev => { pulaClique = false; if (!lapis || !cp || !pedaco()) return; riscando = true; pulaClique = true; risco = [posDe(ev)]; try { tela.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura */ } ev.preventDefault(); };
    tela.onpointermove = ev => {
      if (!riscando) return; const p = posDe(ev), u = risco[risco.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) < 0.6) return; risco.push(p);
      const c = tela.getContext('2d'), P = (VIAS.find(z => z[0] === lapis) || [])[3]; c.strokeStyle = P; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(u[0] * tela._esc, u[1] * tela._esc); c.lineTo(p[0] * tela._esc, p[1] * tela._esc); c.stroke();
    };
    tela.onpointerup = tela.onpointercancel = () => {
      if (!riscando) return; riscando = false; const P = pedaco(), k = lapis, l = risco.filter(([x, y]) => x >= P[0] - 1 && y >= P[1] - 1 && x <= P[0] + P[2] + 1 && y <= P[1] + P[3] + 1).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]); risco = [];
      if (l.length < 3) { UI.toast('Risque dentro do pedaço novo (o que tem a borda tracejada), segurando o botão.'); if (cp) desenhar(tela); return; }
      st[k].pts = l; lapis = null; pintaVias(); gerar();
    };
    tela.onclick = ev => {
      if (pulaClique) { pulaClique = false; return; }
      const P = pedaco(); if (!P || !tela._esc) { if (!P) UI.toast('Nas diagonais a estrada segue sozinha.'); return; }
      const [x, y] = posDe(ev);
      if (x < P[0] || y < P[1] || x > P[0] + P[2] || y > P[1] + P[3]) { UI.toast('Clique dentro do pedaço novo (o que tem a borda tracejada).'); return; }
      if (!chega(2)) { UI.toast('Nenhuma estrada chega aqui. Para ter uma, escolha “Com estrada”.'); return; }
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
      try { r = await Gerador.preparar(sc0, st.lado, { tam: st.tam, bioma: st.bioma || undefined, conteudo: st.conteudo, nevoa: st.nevoa, saidas: st.estrada.k === 'nao' ? [] : st.saidas, seed: st.seed, rio: st.rio, estrada: st.estrada }); } catch (e) { console.error(e); }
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
