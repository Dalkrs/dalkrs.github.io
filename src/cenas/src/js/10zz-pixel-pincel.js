/* ---------------------------------------------------------------
   10zz. O PINCEL DO MAPA EM PIXEL (lote 251)
   Só o mestre, numa cena com o plano em pixel (sc.px). Abre uma faixa embaixo, com:
   · o que fazer: Chão (pinta o material nos subquadrados), Casa (põe uma casa onde clicar), Árvore, Apagar peça;
   · o material do chão, o tamanho do pincel e o telhado da casa;
   · Desfazer, Cancelar e Salvar.
   O que se pinta fica só neste aparelho até "Salvar": aí o plano novo vai de uma vez para a cena (uma gravação só —
   para economizar o Supabase). Enquanto pinta, o mapa mostra a mudança em blocos de cor; ao soltar o botão, desenha
   de novo em pixel.
   --------------------------------------------------------------- */
const PixelPincel = (() => {
  let ed = null;            // { scId, q, W, H, chao, objs, hist: [], ferr, mat, tam, tel, pintando, mexeu }
  let faixa = null;
  const COR_MAT = { '.': '#30503a', g: '#4f7d4a', t: '#735d40', e: '#8a6a45', j: '#6c9a57', r: '#6f6e79', R: '#84838d', p: '#a19fa6', c: '#93877b', l: '#65523f', P: '#8a8790', a: '#2c5e86', m: '#62616d', A: '#c2aa72', n: '#d2dde3', k: '#6e6a60', w: '#7a5838', L: '#e0622a' };
  const TELHADOS = [['barro', 'Barro'], ['ardosia', 'Ardósia'], ['tabua', 'Tábua'], ['sape', 'Sapé'], ['cobre', 'Cobre'], ['chumbo', 'Chumbo'], ['laca', 'Laca'], ['verde', 'Verde']];
  const ativo = () => !!ed;

  function abrir() {
    const sc = Store.scene();
    if (!isGM() || !sc) return false;
    const px = PixelMapa.planoDe(sc);
    if (!px) { UI.toast('Esta cena não tem o mapa em pixel (ou ele ainda está carregando).'); return false; }
    ed = { scId: sc.id, q: px.q || 2, W: px.W, H: px.H, chao: PixelMapa.decodar(px), objs: JSON.parse(JSON.stringify(px.o)), hist: [], ferr: 'chao', mat: 'r', tam: 2, tel: 'barro', mexeu: false, pintando: false };
    desenharPrevia();
    montarFaixa();
    return true;
  }
  function fechar() { ed = null; if (faixa) { faixa.remove(); faixa = null; } PixelMapa.previa(null); Render.request(); }
  function guardar() { ed.hist.push({ chao: ed.chao.slice(), objs: JSON.stringify(ed.objs) }); if (ed.hist.length > 15) ed.hist.shift(); }
  function desfazer() { const h_ = ed && ed.hist.pop(); if (!h_) return; ed.chao = h_.chao; ed.objs = JSON.parse(h_.objs); desenharPrevia(); }
  function planoAtual() { return { v: 1, q: ed.q, W: ed.W, H: ed.H, c: PixelMapa.encodar(ed.chao), o: ed.objs }; }
  function desenharPrevia() {
    if (!ed) return;
    const cv = PixelMapa.desenhar(planoAtual());
    PixelMapa.previa({ scId: ed.scId, cv });
    Render.request();
  }
  function salvar() {
    if (!ed) return;
    const sc = Store.scene(); if (!sc || sc.id !== ed.scId) { fechar(); return; }
    const n = ((sc.px && sc.px.n) || 0) + 1, px = Object.assign(planoAtual(), { n });
    const kb = Math.round(JSON.stringify(px).length / 1024);
    Store.tx('Pintar o mapa', () => Store.scn({ px }));
    UI.toast(`Mapa salvo (${kb} KB).`, { key: 'pxsalvo' });
    fechar();
  }
  // ---------------- o que o clique faz ----------------
  function pintaEm(p) {
    const sc = Store.scene(), c = sc.cell, sub = c / ed.q, gi = Math.floor(p.x / sub), gj = Math.floor(p.y / sub), r = ed.tam;
    const W = ed.W * ed.q, H = ed.H * ed.q, v = ed.mat.charCodeAt(0);
    let mudou = false;
    for (let j = gj - Math.floor((r - 1) / 2); j < gj - Math.floor((r - 1) / 2) + r; j++) for (let i = gi - Math.floor((r - 1) / 2); i < gi - Math.floor((r - 1) / 2) + r; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      if (ed.chao[j * W + i] !== v) { ed.chao[j * W + i] = v; mudou = true; ed.blocos.push([i, j]); }
    }
    if (mudou) { ed.mexeu = true; blocosNaPrevia(); }
  }
  function blocosNaPrevia() {
    const pv = PixelMapa.previa(); if (!pv || !ed.blocos.length) return;
    const g = pv.cv.getContext('2d'), b = PixelMapa.S / ed.q;
    g.fillStyle = COR_MAT[ed.mat] || '#888';
    for (const [i, j] of ed.blocos) g.fillRect(i * b, j * b, b, b);
    ed.blocos = [];
    Render.request();
  }
  const um = v => Math.round(v * 10) / 10;
  function acertaPeca(p) {
    const c = Store.scene().cell, x = p.x / c, y = p.y / c;
    const dentroRet = (x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    for (let k = ed.objs.length - 1; k >= 0; k--) {
      const o = ed.objs[k];
      let ok = false;
      switch (o[0]) {
        case 'h': ok = Math.hypot(x - o[1], y - o[2]) < Math.max(o[4], o[5]) / 2; break;
        case 'b': case 'q': case 'B': ok = dentroRet(o[1], o[2], o[3], o[4]); break;
        case 's': ok = dentroRet(o[1], o[2], o[1] + o[3], o[2] + o[4]); break;
        case 'o': case 'c': case 'T': case 'f': ok = Math.hypot(x - o[1], y - o[2]) < o[3]; break;
        case 'v': ok = Math.abs(x - o[1]) < o[3] / 2 && Math.abs(y - o[2]) < 0.6; break;
        case 'y': ok = Math.hypot(x - o[1], y - o[2]) < 0.5; break;
        default: ok = false;           // (a muralha não sai pelo pincel: ela é parede de verdade na cena)
      }
      if (ok) return k;
    }
    return -1;
  }
  function down(p, e) {
    if (!ed) return false;
    const sc = Store.scene(); if (!sc || sc.id !== ed.scId) { fechar(); return false; }
    const c = sc.cell;
    guardar();
    if (ed.ferr === 'chao') { ed.pintando = true; ed.blocos = []; pintaEm(p); return true; }
    if (ed.ferr === 'casa') { ed.objs.push(['h', um(p.x / c), um(p.y / c), 90, 2.4, 2.8, ed.tel]); ed.mexeu = true; desenharPrevia(); return true; }
    if (ed.ferr === 'arvore') { ed.objs.push(['T', um(p.x / c), um(p.y / c), 0.9, 0]); ed.mexeu = true; desenharPrevia(); return true; }
    if (ed.ferr === 'apagar') { const k = acertaPeca(p); if (k >= 0) { ed.objs.splice(k, 1); ed.mexeu = true; desenharPrevia(); } else { ed.hist.pop(); UI.toast('Nenhuma peça aqui (casa, árvore, torre, barraca…). A muralha sai pelas Paredes.', { key: 'pxap' }); } return true; }
    return true;
  }
  function move(p) { if (!ed) return false; if (ed.pintando) pintaEm(p); return true; }
  function up() { if (!ed) return false; if (ed.pintando) { ed.pintando = false; setTimeout(desenharPrevia, 10); } return true; }

  // ---------------- a faixa de baixo ----------------
  function montarFaixa() {
    if (faixa) faixa.remove();
    const seg = (id, val, ops, fn) => h('div', { class: 'seg pxp-seg', role: 'group' }, ops.map(([v, n]) => h('button', { type: 'button', class: 'seg-b' + (v === val ? ' on' : ''), 'data-v': v, 'aria-pressed': String(v === val), onclick: () => { fn(v); montarFaixa(); } }, n)));
    faixa = h('div', { class: 'pxp', role: 'toolbar', 'aria-label': 'Pintar o mapa em pixel' },
      h('div', { class: 'pxp-l' },
        h('b', { class: 'pxp-t', text: 'Pintar o mapa' }),
        seg('pxp-f', ed.ferr, [['chao', 'Chão'], ['casa', 'Casa'], ['arvore', 'Árvore'], ['apagar', 'Apagar peça']], v => { ed.ferr = v; })),
      ed.ferr === 'chao' ? h('div', { class: 'pxp-l pxp-mats' },
        PixelMapa.MATS.map(([k, n]) => h('button', { type: 'button', class: 'pxp-mat' + (k === ed.mat ? ' on' : ''), 'data-m': k, title: n, onclick: () => { ed.mat = k; montarFaixa(); } }, h('i', { style: { background: COR_MAT[k] } }), n)),
        seg('pxp-tam', String(ed.tam), [['1', 'Fino'], ['2', 'Médio'], ['4', 'Grosso']], v => { ed.tam = Number(v); })) : null,
      ed.ferr === 'casa' ? h('div', { class: 'pxp-l' }, h('span', { text: 'Telhado:' }), seg('pxp-tel', ed.tel, TELHADOS, v => { ed.tel = v; })) : null,
      h('div', { class: 'pxp-l pxp-b' },
        h('button', { type: 'button', class: 'btn', onclick: desfazer, disabled: !ed.hist.length }, 'Desfazer'),
        h('button', { type: 'button', class: 'btn', onclick: () => { if (!ed.mexeu) return fechar(); UI.confirm('Sair sem salvar?', 'O que você pintou agora some.', 'Sair sem salvar').then(ok => { if (ok) fechar(); }); } }, 'Cancelar'),
        h('button', { type: 'button', class: 'btn primary', id: 'pxp-salvar', onclick: salvar }, 'Salvar')));
    (document.querySelector('#stage') || document.body).appendChild(faixa);
  }
  return { abrir, fechar, ativo, down, move, up, salvar, _ed: () => ed };
})();
