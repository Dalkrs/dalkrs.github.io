/* Tiny Cats · Mapa-múndi · o modo Fronteiras (lote 380).
   Para o mestre mexer nas fronteiras das regiões sem guerra nenhuma: o botão "Fronteiras", na caixa do zoom, abre uma
   tela só com as regiões (cada uma com o nome e a cor da facção) por cima de uma foto parada do mapa — a imagem, o
   desenho à mão e as cores do terreno numa imagem só, feita uma vez: sem marcadores, efeitos nem animação, leve para
   qualquer computador.
     · Arrastar um ponto da fronteira: o ponto anda nas regiões que o dividem (uma cresce, a outra encolhe). Soltar em
       cima de outro ponto junta os dois.
     · Clicar na linha: um ponto novo ali (nas duas regiões, se a linha é dividida), já para arrastar.
     · O clique vale para o ponto mais perto (fica laranja antes de clicar); verde é onde ele vai se juntar (lote 439).
     · Duplo clique num ponto: tira o ponto (das regiões que ficam com 3 ou mais).
     · Arrastar o vazio anda pelo mapa; a roda (ou os botões) aproxima.
   (lote 523) Para o mestre se guiar, por cima das regiões: onde o jogador está, as cidades, fortalezas e torres (só elas,
   sem carregar o mapa) e as marcações dele (bandeirinha com texto, ou risco), que são só do mestre e se salvam sozinhas.
   Nada muda no mapa até "Salvar": aí vira um passo só (App.mudar, com o Desfazer de sempre). "Desfazer" desfaz o
   último arraste aqui dentro; "Cancelar" sai sem salvar (pergunta, se já mexeu). */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const FOTO_LADO = 2048;                   // o lado maior da foto do mapa, em pixels
  const R_ALCA = 3, R_PERTO = 6;            // o raio do ponto e a distância para juntar dois pontos (pixels da tela)
  const R_PEGA = 9, R_PEGA_TOQUE = 18;      // (lote 439) até onde o clique alcança um ponto: vale o MAIS PERTO, não o de cima
  const SOLDA = 0.3;                        // (lote 439) pontos de reinos vizinhos a menos disto (em hexágonos) são o mesmo ponto
  let App = null, N = null;
  let caixa = null, area = null, quadro = null, foto = null, svg = null, gRegs = null, gNomes = null, gAlcas = null, gRiscos = null, gLugares = null, gGrupos = null, gMarcas = null, painelEl = null, cartao = null, dicaEl = null, btDesf = null, btSalvar = null, perguntaEl = null;
  let mapaId = null, modo = null, ferr = {}, marcas = [], sobre = null, ver = null;      // modo: 'marca' ou 'risco'
  let regs = [], jOrig = '', pilha = [], vista = { z: 1, x: 0, y: 0 }, L = 1, A = 1, grupos = new Map(), g = null;

  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') el.textContent = v; else if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  };
  const s = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs || {}) el.setAttribute(k, attrs[k]); return el; };
  const r2 = v => Math.round(v * 2) / 2;
  const chave = p => Math.round(p[0]) + ',' + Math.round(p[1]);
  const jRegs = () => JSON.stringify(regs.map(r => r.pts));

  /* ---- abrir e fechar ---- */
  function abrir() {
    if (caixa || !App || !App.podeEditar() || !App.mapa) return;
    const m = App.mapa;
    mapaId = m.id; modo = null; sobre = null; ver = Object.assign({ jog: 1, con: 1, vila: 0, marca: 1, ter: 1 }, lerVer());
    L = Math.max(1, Number(m.larg) || 1); A = Math.max(1, Number(m.alt) || 1);
    const facs = new Map((m.faccoes || []).map(f => [f.id, f]));
    regs = (m.objs || []).filter(o => o && o.k === 'r' && Array.isArray(o.pts) && o.pts.length >= 3).map(o => {
      const f = o.fac ? facs.get(o.fac) : null;
      return { id: o.id, nome: o.nome || 'Região', cor: (f && f.cor) || o.cor || '#9a8f7a', pts: o.pts.map(p => [Number(p[0]) || 0, Number(p[1]) || 0]) };
    });
    if (!regs.length) { if (App.toast) App.toast('Este mapa ainda não tem regiões.'); return; }
    soldar(SOLDA * (m.grade && Number(m.grade.tam) > 0 ? Number(m.grade.tam) : 20));
    jOrig = jRegs(); pilha = [];
    montar();
    if (ver.ter) fazerFoto(m);
    caber(); aplicarVista();
    desenhar();
    requestAnimationFrame(() => { if (caixa) { caber(); aplicarVista(); } });      // (a medida certa, depois do primeiro desenho)
    const mundo = document.getElementById('mundo'); if (mundo) mundo.style.visibility = 'hidden';      // o mapa de baixo para de pintar
  }
  /* (lote 439) Vizinhos com pontos quase iguais (ou um ponto encostado na linha do outro) andavam separados e a linha
     cruzava. Ao abrir: pontos quase iguais viram um só, e o ponto encostado na linha do vizinho entra nela também.
     Só aqui dentro: o mapa recebe isto junto com o "Salvar". */
  function soldar(tol) {
    agrupar();
    const reps = [];
    for (const ms of [...grupos.values()].sort((a, b) => b.length - a.length)) {
      const p = regs[ms[0][0]].pts[ms[0][1]];
      let q = null, dm = tol;
      for (const c of reps) { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < dm) { dm = d; q = c; } }
      if (!q) { q = [p[0], p[1]]; reps.push(q); }
      for (const [ri, pi] of ms) regs[ri].pts[pi] = [q[0], q[1]];
    }
    regs.forEach((r, ri) => limparRepetidos(ri));
    for (const r of regs) {
      const tem = new Set(r.pts.map(chave)), por = r.pts.map(() => []);
      for (const p of reps) {
        if (tem.has(chave(p))) continue;
        const e = trechoPerto(r.pts, p);
        if (e.d < tol && e.t > 0 && e.t < 1) por[e.i].push([e.t, p]);
      }
      r.pts = r.pts.flatMap((p, i) => [p, ...por[i].sort((a, b) => a[0] - b[0]).map(x => x[1].slice())]);
    }
  }
  // o trecho de um contorno mais perto de p → { i (começo do trecho), t (0 a 1), q (o lugar na linha), d }
  function trechoPerto(ps, p) {
    let m = { i: -1, t: 0, q: null, d: Infinity };
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)), q = [a[0] + t * dx, a[1] + t * dy];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < m.d) m = { i, t, q, d };
    }
    return m;
  }
  // um ponto em cima do vizinho na mesma região sai (não fica um canto repetido)
  function limparRepetidos(ri) {
    const ps = regs[ri].pts, limpos = ps.filter((q, i) => chave(ps[(i + ps.length - 1) % ps.length]) !== chave(q));
    if (limpos.length >= 3) regs[ri].pts = limpos;
  }
  // quantas vezes os dois trechos do ponto pi cruzam o resto do contorno da própria região
  function cruzes(ri, pi) {
    const ps = regs[ri].pts, n = ps.length, lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let v = 0;
    for (const i of [(pi + n - 1) % n, pi]) {
      const a = ps[i], b = ps[(i + 1) % n];
      for (let k = 0; k < n; k++) {
        if (k === i || (k + 1) % n === i || (i + 1) % n === k) continue;
        const c = ps[k], d = ps[(k + 1) % n];
        if (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) v++;
      }
    }
    return v;
  }
  function fechar() {
    if (!caixa) return;
    fecharCartao();
    caixa.remove(); caixa = null; g = null; modo = null; mapaId = null; regs = []; pilha = [];
    const mundo = document.getElementById('mundo'); if (mundo) mundo.style.visibility = '';
    window.removeEventListener('keydown', tecla, true);
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar);
  }
  function mudou() { return jRegs() !== jOrig; }
  function salvar() {
    if (!mudou()) { fechar(); return; }
    const porId = new Map(regs.map(r => [r.id, r.pts]));
    const ok = App.mudar('fronteiras', m => {
      for (const o of m.objs || []) if (o && o.k === 'r' && porId.has(o.id)) o.pts = porId.get(o.id).map(p => [p[0], p[1]]);
    });
    fechar();
    if (App.toast) App.toast(ok ? 'Fronteiras salvas.' : 'Nada mudou nas fronteiras.');
  }
  function cancelar() {
    if (!mudou()) { fechar(); return; }
    perguntaEl.hidden = false;
    perguntaEl.querySelector('[data-sair]').focus();
  }

  /* ---- a tela ---- */
  function montar() {
    const palco = document.getElementById('palco');
    if (!document.getElementById('frt-css')) {
      const st = document.createElement('style'); st.id = 'frt-css';
      st.textContent = `
.frt{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;background:#1b1a17}
.frt-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 12px;background:var(--surface,#23211d);border-bottom:1px solid var(--line,#3a362f)}
.frt-bar h2{margin:0;font-size:17px}
.frt-dica{flex:1 1 280px;font-size:13px;color:var(--fg-2,#c9c2b4);line-height:1.35}
.frt-bar .btn{font-size:14px}
.frt-area{position:relative;flex:1;overflow:hidden;cursor:grab;touch-action:none}
.frt-area.pan{cursor:grabbing}
.frt-quadro{position:absolute;left:0;top:0;transform-origin:0 0}
.frt-quadro canvas{position:absolute;left:0;top:0;image-rendering:auto}
.frt-quadro svg{position:absolute;left:0;top:0;overflow:visible}
.frt-reg{stroke:#15120d;stroke-width:3;stroke-opacity:.9;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.frt-borda{fill:none;stroke:transparent;stroke-width:14;vector-effect:non-scaling-stroke;cursor:copy;pointer-events:stroke}
.frt-nome{font:700 14px Georgia,serif;fill:#fff;paint-order:stroke;stroke:#000a;stroke-width:3px;text-anchor:middle;pointer-events:none}
.frt-alca{fill:#fff;stroke:#222;vector-effect:non-scaling-stroke;stroke-width:1.5;pointer-events:none}
.frt-area.pega,.frt-area.pega .frt-borda{cursor:move}
.frt-alca.div{fill:#f2c14e}
.frt-alca.perto,.frt-alca.on{fill:#ff8a3d}
.frt-alca.junta{fill:#7fe08a;stroke-width:3}
.frt-zoom{position:absolute;right:10px;bottom:10px;display:flex;gap:4px}
.frt-zoom button{width:36px;height:36px;font-size:18px;border-radius:8px;border:1px solid var(--line,#3a362f);background:var(--surface,#23211d);color:var(--fg,#eee);cursor:pointer}
.frt-ferr[aria-pressed=true]{background:var(--lamp,#e6ab4f);color:#1b1a17}
.frt-area.marcando{cursor:crosshair}.frt-area.marcando .frt-borda{cursor:crosshair}
.frt-guia,.frt-guia *{pointer-events:none}
.frt-guia text{font:700 12px system-ui,sans-serif;fill:#fff;paint-order:stroke;stroke:#000c;stroke-width:3.5px;text-anchor:middle}
.frt-lug.cid text{font-size:13px;fill:#ffe2a6}
.frt-lug.sem text{display:none}.frt-lug.sobre text{display:block}
.frt-jog text{font-size:14px;fill:#1b1a17;stroke:none}.frt-jog .sig{fill:#fff;font-size:13px}
.frt-jog .onda{fill:none;stroke:#ffd166;stroke-width:3;animation:frtOnda 1.8s ease-out infinite}
@keyframes frtOnda{from{r:12px;opacity:1}to{r:34px;opacity:0}}
@media (prefers-reduced-motion:reduce){.frt-jog .onda{animation:none;r:20px}}
.frt-risco{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:9 8;vector-effect:non-scaling-stroke}
.frt-risco.fundo{stroke:#000;stroke-opacity:.55;stroke-width:7;stroke-dasharray:none}
.frt-ver{position:absolute;left:10px;top:10px;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:10px;border:1px solid var(--line,#3a362f);background:var(--surface,#23211d);font-size:14px;cursor:default}
.frt-ver b{font-size:13px;color:var(--fg-2,#c9c2b4)}
.frt-ver label{display:flex;align-items:center;gap:7px;min-height:26px;cursor:pointer}
.frt-ver input{width:17px;height:17px;accent-color:#e6ab4f}
.frt-ver .btn{font-size:14px;justify-content:center}
.frt-cartao{position:absolute;z-index:1;width:236px;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:10px;border:2px solid var(--lamp,#e6ab4f);background:var(--surface,#23211d);box-shadow:0 8px 24px #0008;cursor:default}
.frt-cartao input{font-size:15px;padding:7px 9px;width:100%;box-sizing:border-box}
.frt-cores{display:flex;gap:6px}.frt-cores button{width:30px;height:30px;border-radius:6px;border:2px solid #0006;cursor:pointer;padding:0}
.frt-cores button[aria-pressed=true]{border-color:#fff;outline:2px solid #fff}
.frt-pe{display:flex;gap:6px;justify-content:space-between}
.frt-perg{position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:2;padding:14px 18px;border-radius:12px;border:2px solid var(--lamp,#e6ab4f);background:var(--surface,#23211d);display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:15px;box-shadow:0 10px 30px #0008}
.frt-perg[hidden]{display:none}`;
      document.head.appendChild(st);
    }
    btDesf = h('button', { type: 'button', class: 'btn', id: 'frtDesfazer', text: 'Desfazer', disabled: true, onclick: desfazer });
    btSalvar = h('button', { type: 'button', class: 'btn pri', id: 'frtSalvar', text: 'Salvar fronteiras', onclick: salvar });
    ferr = {};
    for (const [k, nome, t] of [['marca', 'Marcar', 'Pôr uma bandeirinha no mapa, com um texto se quiser'], ['risco', 'Riscar', 'Desenhar uma linha para se guiar']]) ferr[k] = h('button', { type: 'button', class: 'btn frt-ferr', id: 'frt-' + k, title: t, 'aria-pressed': 'false', text: nome, onclick: () => usar(modo === k ? null : k) });
    dicaEl = h('div', { class: 'frt-dica', id: 'frtDica' });
    perguntaEl = h('div', { class: 'frt-perg', id: 'frtPergunta', hidden: true, role: 'alertdialog', 'aria-label': 'Sair sem salvar?' },
      h('b', { text: 'Sair sem salvar as fronteiras? (As marcações já estão salvas.)' }),
      h('button', { type: 'button', class: 'btn', 'data-sair': '1', text: 'Sair sem salvar', onclick: fechar }),
      h('button', { type: 'button', class: 'btn pri', text: 'Salvar', onclick: salvar }),
      h('button', { type: 'button', class: 'btn', text: 'Voltar', onclick: () => { perguntaEl.hidden = true; } }));
    foto = h('canvas', { 'aria-hidden': 'true' });
    svg = s('svg', { width: L, height: A, viewBox: '0 0 ' + L + ' ' + A });
    gRegs = s('g'); gNomes = s('g'); gAlcas = s('g');
    gRiscos = s('g', { class: 'frt-guia' }); gLugares = s('g', { class: 'frt-guia' }); gGrupos = s('g', { class: 'frt-guia' }); gMarcas = s('g', { class: 'frt-guia' });
    svg.append(gRegs, gRiscos, gLugares, gNomes, gAlcas, gGrupos, gMarcas);
    painelEl = h('div', { class: 'frt-ver frt-fora', id: 'frtVer', role: 'group', 'aria-label': 'O que mostrar' });
    quadro = h('div', { class: 'frt-quadro' }, foto, svg);
    quadro.style.width = L + 'px'; quadro.style.height = A + 'px';
    area = h('div', { class: 'frt-area', id: 'frtArea' }, quadro, painelEl,
      h('div', { class: 'frt-zoom frt-fora' },
        h('button', { type: 'button', title: 'Afastar', 'aria-label': 'Afastar', text: '−', onclick: () => zoomEm(1 / 1.4) }),
        h('button', { type: 'button', title: 'Aproximar', 'aria-label': 'Aproximar', text: '+', onclick: () => zoomEm(1.4) }),
        h('button', { type: 'button', title: 'Ver o mapa inteiro', 'aria-label': 'Ver o mapa inteiro', text: '⤢', onclick: () => { caber(); aplicarVista(); } })));
    caixa = h('div', { class: 'frt', id: 'frt', role: 'region', 'aria-label': 'Fronteiras das regiões' },
      h('div', { class: 'frt-bar' }, h('h2', { text: 'Fronteiras' }), dicaEl, ferr.marca, ferr.risco, btDesf,
        h('button', { type: 'button', class: 'btn', id: 'frtCancelar', text: 'Cancelar', onclick: cancelar }), btSalvar),
      area, perguntaEl);
    palco.append(caixa);
    // os gestos daqui não chegam à tela do mapa (ela pegaria o ponteiro para si)
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'dblclick', 'click', 'contextmenu']) caixa.addEventListener(ev, e => e.stopPropagation());
    area.addEventListener('pointerdown', apertar);
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    area.addEventListener('pointermove', pairar);
    area.addEventListener('dblclick', duplo);
    area.addEventListener('wheel', e => { e.preventDefault(); if (e.buttons & 4) return; const b = area.getBoundingClientRect(); zoomEm(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - b.left, e.clientY - b.top); }, { passive: false });
    window.addEventListener('keydown', tecla, true);
    caixa.addEventListener('keydown', e => e.stopPropagation());      // escrever aqui não usa os atalhos do mapa
    dica();
  }
  function tecla(e) {
    if (!caixa) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target && e.target.tagName === 'INPUT' && e.target.type === 'text')) { e.preventDefault(); e.stopPropagation(); desfazer(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!perguntaEl.hidden) perguntaEl.hidden = true; else if (cartao) fecharCartao(); else if (modo) usar(null); else cancelar(); }
  }
  function dica(t) {
    dicaEl.textContent = t || (modo === 'marca' ? 'Clique no lugar da marcação.' : modo === 'risco' ? 'Segure o botão do mouse e desenhe a linha.' : '') || 'Arraste um ponto para mover a fronteira. Amarelo: os reinos vizinhos andam juntos. Branco: só um reino; solte em cima de outro ponto para juntar. Clique na linha para criar um ponto. Duplo clique tira o ponto.';
    btDesf.disabled = !pilha.length;
    btSalvar.textContent = mudou() ? 'Salvar fronteiras' : 'Sair';
  }

  /* ---- a foto parada do mapa: a imagem, o desenho à mão e as cores dos hexágonos, numa imagem só ---- */
  let fotoGuardada = null;            // { de: os hexágonos e a imagem do mapa, cv } — abrir de novo sem mudar nada é na hora
  function fazerFoto(m) {
    // a foto não precisa de mais que uns 7 px por hexágono (fica leve de fazer, e o contorno das regiões é que é nítido)
    const tamHex = m.grade && Number(m.grade.tam) > 0 ? Number(m.grade.tam) : 0;
    const k = Math.min(1, FOTO_LADO / Math.max(L, A), tamHex ? 7 / tamHex : 1);
    if (fotoGuardada && fotoGuardada.hx === m.hexes && fotoGuardada.img === (m.img && m.img.url) && fotoGuardada.L === L && fotoGuardada.A === A) {
      foto.width = fotoGuardada.cv.width; foto.height = fotoGuardada.cv.height; foto.style.width = L + 'px'; foto.style.height = A + 'px';
      foto.getContext('2d').drawImage(fotoGuardada.cv, 0, 0);
      return;
    }
    const guardar = () => { const cv = document.createElement('canvas'); cv.width = foto.width; cv.height = foto.height; cv.getContext('2d').drawImage(foto, 0, 0); fotoGuardada = { hx: m.hexes, img: m.img && m.img.url, L, A, cv }; };
    foto.width = Math.max(1, Math.round(L * k)); foto.height = Math.max(1, Math.round(A * k));
    foto.style.width = L + 'px'; foto.style.height = A + 'px';
    const c = foto.getContext('2d');
    if (!c) return;
    const pintarResto = () => {
      const pint = document.querySelector('#mundo canvas.pintura');
      try { if (pint && pint.width > 1) c.drawImage(pint, 0, 0, foto.width, foto.height); } catch (e) { /* sem o desenho à mão */ }
      const ters = new Map((m.terrenos || []).map(t => [t.id, t]));
      const porCor = new Map();
      if (m.hexes && N.lerChaveHex && N.cantosHex) {
        for (const kh of Object.keys(m.hexes)) {
          const v = m.hexes[kh], t = ters.get(typeof v === 'string' ? v : Array.isArray(v) ? v[0] : '');
          if (!t || !t.cor) continue;
          const hx = N.lerChaveHex(kh); if (!hx) continue;
          if (!porCor.has(t.cor)) porCor.set(t.cor, []);
          porCor.get(t.cor).push(hx);
        }
      }
      // os 6 cantos de um hexágono são o centro mais 6 desvios fixos (contados uma vez só: bem mais rápido)
      const c0 = N.centroHex(m, 0, 0), des = N.cantosHex(m, 0, 0).map(p => [(p[0] - c0.x) * k * 1.04, (p[1] - c0.y) * k * 1.04]);
      // pequenos na foto (menos de 6 px): um quadradinho do tamanho do hexágono basta, e é muito mais rápido que o contorno
      const ww = Math.max(...des.map(p => p[0])) * 2, hh = Math.max(...des.map(p => p[1])) * 1.55, miudo = Math.max(ww, hh) < 9;
      for (const [cor, hs] of porCor) {
        c.fillStyle = cor;
        if (miudo) { for (const hx of hs) { const ct = N.centroHex(m, hx.q, hx.r); c.fillRect(ct.x * k - ww / 2, ct.y * k - hh / 2, ww, hh); } continue; }
        c.beginPath();
        for (const hx of hs) { const ct = N.centroHex(m, hx.q, hx.r), x = ct.x * k, y = ct.y * k; c.moveTo(x + des[0][0], y + des[0][1]); for (let i = 1; i < 6; i++) c.lineTo(x + des[i][0], y + des[i][1]); c.closePath(); }
        c.fill();
      }
    };
    c.fillStyle = '#d9cba6'; c.fillRect(0, 0, foto.width, foto.height);         // o papel
    pintarResto();
    if (!(m.img && m.img.url)) guardar();
    // a imagem do mapa, se houver, por baixo (chega depois: refaz a foto com ela)
    if (m.img && m.img.url && App.urlImagem) {
      Promise.resolve(App.urlImagem(m.img)).then(url => {
        if (!url || !caixa) return;
        const im = new Image();
        im.onload = () => { if (!caixa) return; c.drawImage(im, 0, 0, foto.width, foto.height); pintarResto(); guardar(); };
        im.src = url;
      }, () => {});
    }
  }

  /* ---- a vista: zoom e arrasto (só o CSS do quadro muda: o mapa de baixo é uma imagem só) ---- */
  function caber() {
    const b = area.getBoundingClientRect(), w = Math.max(100, b.width), hh = Math.max(100, b.height);
    vista.z = Math.min(w / L, hh / A) * 0.96;
    vista.x = (w - L * vista.z) / 2; vista.y = (hh - A * vista.z) / 2;
  }
  let tZoom = 0;
  function aplicarVista() {
    quadro.style.transform = `translate(${vista.x}px,${vista.y}px) scale(${vista.z})`;
    clearTimeout(tZoom); tZoom = setTimeout(tamanhos, 60);
  }
  const raioDe = c => (c.classList.contains('on') || c.classList.contains('perto') || c.classList.contains('junta') ? R_ALCA * 1.7 : R_ALCA);
  // o raio dos pontos e o tamanho dos nomes ficam iguais na tela em qualquer zoom
  function tamanhos() {
    const z = vista.z;
    for (const c of gAlcas.children) c.setAttribute('r', raioDe(c) / z);
    gNomes.setAttribute('font-size', 14 / z);
    for (const t of gNomes.children) t.style.fontSize = (14 / z) + 'px';
    escalarGuias();
    // longe demais, os pontos somem (só as linhas): aproxime para mexer
    const longe = z * Math.max(L, A) > 0 && grupos.size * 100 > (L * z) * (A * z) * 0.12;
    gAlcas.style.display = longe ? 'none' : '';
    if (!g) dica(longe ? 'Aproxime o mapa (roda do mouse ou +) para aparecerem os pontos da fronteira.' : undefined);
  }
  function zoomEm(f, cx, cy) {
    const b = area.getBoundingClientRect();
    if (cx == null) { cx = b.width / 2; cy = b.height / 2; }
    const z0 = vista.z, z1 = Math.max(0.02, Math.min(8, z0 * f));
    vista.x = cx - (cx - vista.x) * z1 / z0; vista.y = cy - (cy - vista.y) * z1 / z0; vista.z = z1;
    aplicarVista();
  }
  function noMapa(e) { const b = area.getBoundingClientRect(); return [(e.clientX - b.left - vista.x) / vista.z, (e.clientY - b.top - vista.y) / vista.z]; }

  /* ---- o desenho das regiões e dos pontos ---- */
  const dDe = pts => 'M' + pts.map(p => p[0] + ' ' + p[1]).join('L') + 'Z';
  function agrupar() {
    grupos = new Map();
    regs.forEach((r, ri) => r.pts.forEach((p, pi) => { const k = chave(p); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push([ri, pi]); }));
  }
  function desenhar() {
    agrupar();
    gRegs.replaceChildren(); gNomes.replaceChildren(); gAlcas.replaceChildren();
    regs.forEach((r, ri) => {
      const d = dDe(r.pts);
      gRegs.append(s('path', { class: 'frt-reg', 'data-ri': ri, d, fill: r.cor, 'fill-opacity': '0.35' }));
      gRegs.append(s('path', { class: 'frt-borda', 'data-borda': ri, d }));
      const c = N.centroide ? N.centroide(r.pts) : { x: r.pts[0][0], y: r.pts[0][1] };
      const t = s('text', { class: 'frt-nome', x: c.x, y: c.y }); t.textContent = r.nome; gNomes.append(t);
    });
    for (const [k, ms] of grupos) {
      const p = regs[ms[0][0]].pts[ms[0][1]];
      const dividido = new Set(ms.map(x => x[0])).size > 1;
      gAlcas.append(s('circle', { class: 'frt-alca' + (dividido ? ' div' : ''), 'data-k': k, cx: p[0], cy: p[1], r: R_ALCA / vista.z }));
    }
    desenharGuias();
    tamanhos();
    dica();
  }
  function redesenharRegs(ris) {
    for (const ri of ris) {
      const d = dDe(regs[ri].pts);
      const a = gRegs.querySelector(`[data-ri="${ri}"]`), b = gRegs.querySelector(`[data-borda="${ri}"]`);
      if (a) a.setAttribute('d', d); if (b) b.setAttribute('d', d);
    }
  }

  /* ---- os gestos ---- */
  // (lote 439) o ponto mais perto do ponteiro, dentro do alcance → { k, el } ou null
  function pontoPerto(e) {
    if (gAlcas.style.display === 'none') return null;
    const p = noMapa(e); let k = null, dm = (e.pointerType === 'touch' ? R_PEGA_TOQUE : R_PEGA) / vista.z;
    for (const [c, ms] of grupos) { const q = regs[ms[0][0]].pts[ms[0][1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < dm) { dm = d; k = c; } }
    return k == null ? null : { k, el: gAlcas.querySelector(`[data-k="${k}"]`) };
  }
  // onde o ponto arrastado vai se juntar se soltar agora → { k, q } ou null
  function paraJuntar(gg) {
    const p = regs[gg.ms[0][0]].pts[gg.ms[0][1]]; let r = null, dm = R_PERTO / vista.z;
    for (const [k, ms] of grupos) {
      if (k === gg.k) continue;
      const q = regs[ms[0][0]].pts[ms[0][1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < dm) { dm = d; r = { k, q }; }
    }
    return r;
  }
  function acender(classe, el) {
    for (const c of gAlcas.querySelectorAll('.' + classe)) if (c !== el) { c.classList.remove(classe); c.setAttribute('r', raioDe(c) / vista.z); }
    if (el && !el.classList.contains(classe)) { el.classList.add(classe); el.setAttribute('r', raioDe(el) / vista.z); }
  }
  function pairar(e) {
    if (g) return;
    const fora = modo || (e.target.closest && e.target.closest('.frt-fora')), a = fora ? null : pontoPerto(e);
    acender('perto', a && a.el); area.classList.toggle('pega', !!a || (!fora && !!marcaPerto(e, false)));
    lugarSobre(e.target.closest && e.target.closest('.frt-fora') ? null : e);
  }
  function guardar() { pilha.push(JSON.stringify(regs.map(r => r.pts))); if (pilha.length > 60) pilha.shift(); }
  function desfazer() {
    if (!pilha.length) return;
    const u = pilha.pop();
    if (typeof u !== 'string') { fecharCartao(true); App.frtMudar(mapaId, () => u.m); dica(); return; }      // (lote 523) o último passo foi numa marcação
    const ps = JSON.parse(u);
    regs.forEach((r, i) => { r.pts = ps[i]; });
    desenhar();
  }
  function apertar(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.frt-fora')) return;
    const alvo = e.target;
    e.preventDefault();
    if (cartao) fecharCartao();
    if (modo === 'marca') { const p = noMapa(e), id = novoId(); mudarMarcas(l => l.concat([{ id, x: p[0], y: p[1], c: corAtual(), n: '' }])); usar(null); abrirCartao(id, true); return; }
    if (modo === 'risco') { g = { tipo: 'risco', p: [noMapa(e)], c: corAtual() }; g.el = [s('path', { class: 'frt-risco fundo' }), s('path', { class: 'frt-risco', stroke: g.c })]; gRiscos.append(...g.el); return; }
    const pega = pontoPerto(e);
    if (pega) {
      const ms = grupos.get(pega.k);
      guardar();
      g = { tipo: 'ponto', ms: ms.slice(), el: pega.el, k: pega.k, mexeu: false, x0: e.clientX, y0: e.clientY, cruz: ms.map(m => cruzes(m[0], m[1])) };
      acender('perto', null); acender('on', pega.el);
      return;
    }
    const mk = marcaPerto(e, !(alvo.classList && alvo.classList.contains('frt-borda')));
    if (mk) { g = { tipo: 'marca', id: mk.id, mk, x0: e.clientX, y0: e.clientY, mexeu: false }; return; }
    if (alvo.classList && alvo.classList.contains('frt-borda')) {
      const ri = Number(alvo.getAttribute('data-borda')), p = noMapa(e);
      const novo = inserirNaLinha(ri, p);
      if (novo) {
        desenhar();
        const el = gAlcas.querySelector(`[data-k="${chave(novo)}"]`);
        g = { tipo: 'ponto', ms: (grupos.get(chave(novo)) || []).slice(), el, k: chave(novo), mexeu: true };
        g.cruz = g.ms.map(m => cruzes(m[0], m[1]));
        acender('on', el);
        dica('Ponto novo. Arraste para mover a fronteira.');
        return;
      }
    }
    g = { tipo: 'pan', x0: e.clientX, y0: e.clientY };
    area.classList.add('pan');
  }
  function mover(e) {
    if (!g) return;
    if (g.tipo === 'pan') { vista.x += e.clientX - g.x0; vista.y += e.clientY - g.y0; g.x0 = e.clientX; g.y0 = e.clientY; quadro.style.transform = `translate(${vista.x}px,${vista.y}px) scale(${vista.z})`; return; }
    if (g.tipo === 'risco') { const p = noMapa(e), u = g.p[g.p.length - 1]; if (g.p.length < 400 && Math.hypot(p[0] - u[0], p[1] - u[1]) * vista.z > 5) { g.p.push(p); for (const x of g.el) x.setAttribute('d', dLinha(g.p)); } return; }
    if (!g.mexeu && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 3) return;      // um clique tremido não move o ponto
    if (g.tipo === 'marca') { if (g.mk.p) return; const p = noMapa(e), el = gMarcas.querySelector(`[data-m="${g.id}"]`); g.mexeu = true; g.para = p; if (el) { el.dataset.x = p[0]; el.dataset.y = p[1]; por(el); } return; }
    const p = noMapa(e), x = r2(p[0]), y = r2(p[1]), antes = g.ms.map(([ri, pi]) => regs[ri].pts[pi]);
    for (const [ri, pi] of g.ms) regs[ri].pts[pi] = [x, y];
    // (lote 439) a linha não passa por cima dela mesma: o ponto espera no último lugar bom
    if (g.ms.some(([ri, pi], i) => cruzes(ri, pi) > g.cruz[i])) { g.ms.forEach(([ri, pi], i) => { regs[ri].pts[pi] = antes[i]; }); dica('Aí a fronteira cruzaria com ela mesma. Leve o ponto para outro lado.'); g.avisou = true; return; }
    if (g.avisou) { g.avisou = false; dica(); }
    if (g.el) { g.el.setAttribute('cx', x); g.el.setAttribute('cy', y); }
    g.mexeu = true;
    redesenharRegs(new Set(g.ms.map(m => m[0])));
    const jt = paraJuntar(g); acender('junta', jt ? gAlcas.querySelector(`[data-k="${jt.k}"]`) : null);
  }
  function soltar(e) {
    if (!g) return;
    const gg = g; g = null;
    area.classList.remove('pan');
    if (gg.tipo === 'pan') { clearTimeout(tZoom); tZoom = setTimeout(tamanhos, 60); return; }
    if (gg.tipo === 'risco') { usar(null); if (gg.p.length > 1) { const id = novoId(); mudarMarcas(l => l.concat([{ id, p: gg.p, c: gg.c, n: '' }])); } else desenharGuias(); return; }
    if (gg.tipo === 'marca') { if (gg.mexeu && gg.para) mudarMarcas(l => l.map(x => (x.id === gg.id ? Object.assign({}, x, { x: gg.para[0], y: gg.para[1] }) : x))); else abrirCartao(gg.id); return; }
    if (!gg.mexeu) { pilha.pop(); if (gg.el) gg.el.classList.remove('on'); tamanhos(); return; }
    // soltou em cima de outro ponto: junta os dois (o ponto passa a ser dividido pelas regiões dos dois)
    const jt = paraJuntar(gg);
    if (jt) for (const [ri, pi] of gg.ms) regs[ri].pts[pi] = [jt.q[0], jt.q[1]];
    else {
      // soltou na linha de um vizinho: encosta nela e entra nela também (daí em diante os dois andam juntos)
      const p = regs[gg.ms[0][0]].pts[gg.ms[0][1]], meus = new Set(gg.ms.map(m => m[0]));
      let v = null;
      regs.forEach((r, ri) => { if (meus.has(ri)) return; const t = trechoPerto(r.pts, p); if (t.d < R_PERTO / vista.z && t.t > 0 && t.t < 1 && (!v || t.d < v.t.d)) v = { ri, t }; });
      if (v) {
        const q = [r2(v.t.q[0]), r2(v.t.q[1])], ps = regs[v.ri].pts, a = chave(ps[v.t.i]), b = chave(ps[(v.t.i + 1) % ps.length]);
        for (const [ri, pi] of gg.ms) regs[ri].pts[pi] = q.slice();
        regs.forEach((r, ri) => { if (meus.has(ri)) return; for (let i = 0; i < r.pts.length; i++) { const c = chave(r.pts[i]), d = chave(r.pts[(i + 1) % r.pts.length]); if ((c === a && d === b) || (c === b && d === a)) { r.pts.splice(i + 1, 0, q.slice()); break; } } });
      }
    }
    for (const ri of new Set(gg.ms.map(m => m[0]))) limparRepetidos(ri);
    desenhar();
  }
  function duplo(e) {
    const pega = modo || e.target.closest('.frt-fora') ? null : pontoPerto(e);
    if (!pega) return;
    const ms = grupos.get(pega.k);
    guardar();
    let tirou = 0;
    // de trás para a frente, para os índices não mudarem
    for (const [ri, pi] of ms.slice().sort((a, b) => b[1] - a[1])) if (regs[ri].pts.length > 3) { regs[ri].pts.splice(pi, 1); tirou++; }
    if (!tirou) { pilha.pop(); dica('Uma região precisa de pelo menos 3 pontos.'); return; }
    desenhar();
  }
  /* Um ponto novo na linha da região ri, perto de p: entra no trecho mais perto e, se esse trecho é dividido com outra
     região (os dois cantos são os mesmos), entra nela também. → o ponto, ou null. */
  function inserirNaLinha(ri, p) {
    const ps = regs[ri].pts;
    const { i: melhor, d: dm, q: ponto } = trechoPerto(ps, p);
    if (melhor < 0 || dm > 20 / vista.z) return null;
    const ka = chave(ps[melhor]), kb = chave(ps[(melhor + 1) % ps.length]);
    const novo = [r2(ponto[0]), r2(ponto[1])];
    if (chave(novo) === ka || chave(novo) === kb) return null;
    guardar();
    regs.forEach((r, j) => {
      const qs = r.pts;
      for (let i = 0; i < qs.length; i++) {
        const k1 = chave(qs[i]), k2 = chave(qs[(i + 1) % qs.length]);
        if ((k1 === ka && k2 === kb) || (k1 === kb && k2 === ka) || (j === ri && i === melhor)) { qs.splice(i + 1, 0, novo.slice()); break; }
      }
    });
    return novo;
  }

  /* ---- (lote 523) para se guiar: o jogador, as construções e as marcações do mestre ---- */
  const CORES = ['#ffd166', '#ff6b6b', '#6bcb77', '#4dabf7', '#c792ea'], NOME_COR = ['Amarelo', 'Vermelho', 'Verde', 'Azul', 'Roxo'];
  const FORTES = ['castelo', 'forte', 'torre'], K_VER = 'tinycats:mundo:frt-ver', K_COR = 'tinycats:mundo:frt-cor';
  const BANDEIRA = ['kk..........', 'kwkkkkkkk...', 'kwkaaaaaakk.', 'kwkaaaaaaaak', 'kwkaaaaaakk.', 'kwkkkkkkk...', 'kwk.........', 'kwk.........', 'kwk.........', 'kwk.........', 'kwk.........', 'kkk.........'];
  const lerG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, porG = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem guardar */ } };
  function lerVer() { try { return JSON.parse(lerG(K_VER)) || {}; } catch (e) { return {}; } }
  const corAtual = () => { const c = lerG(K_COR); return CORES.includes(c) ? c : CORES[0]; };
  const novoId = () => 'fm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const dLinha = p => 'M' + p.map(q => q[0] + ' ' + q[1]).join('L');
  const objs = () => (App.mapa && App.mapa.id === mapaId ? App.mapa.objs || [] : []);
  // os grupos dos jogadores: os que levam fichas; sem nenhum, os grupos comuns
  function jogadores() { const gs = objs().filter(o => o && o.k === 'g'), com = gs.filter(o => Array.isArray(o.pcs) && o.pcs.length); return com.length ? com : gs.filter(o => !o.tipo && !o.exe); }
  function lugares() { return objs().filter(o => o && o.k === 'm' && !o.falso && ((ver.con && (o.ic === 'cidade' || FORTES.includes(o.ic))) || (ver.vila && o.ic === 'vila'))); }
  // uma peça do tamanho certo na tela em qualquer zoom, presa em (x, y) do mapa
  const tamHex = () => (App.mapa && App.mapa.grade && Number(App.mapa.grade.tam) > 0 ? Number(App.mapa.grade.tam) : 20);
  const por = el => el.setAttribute('transform', `translate(${el.dataset.x} ${el.dataset.y}) scale(${1 / vista.z})`);
  const menor = () => Math.max(0.62, Math.min(1, vista.z * tamHex() / 6));      // de longe, as construções encolhem
  function peca(cls, x, y, ...f) { const el = s('g', { class: cls }); el.dataset.x = x; el.dataset.y = y; el.append(...f.filter(Boolean)); por(el); return el; }
  function pixels(rows, cor, x, y, lado) { const P = window.MundoPixel, q = s('g', { transform: `translate(${x} ${y}) scale(${lado / 12})`, 'shape-rendering': 'crispEdges' }); if (P && rows) for (const c of P.caminhos(rows, cor)) q.append(s('path', { d: c.d, fill: c.cor })); return q; }
  const texto = (t, y, cls) => { const e = s('text', { x: 0, y }); if (cls) e.setAttribute('class', cls); e.textContent = t; return e; };
  function desenharGuias() {
    if (!caixa) return;
    const P = window.MundoPixel, I = N.ICONES || {};
    marcas = App.frtMarcas ? App.frtMarcas(mapaId) : [];
    gLugares.replaceChildren(...lugares().map(o => { const ic = I[o.ic] || {}, cid = o.ic === 'cidade', t = cid ? 26 : 21; const el = peca('frt-lug ' + (cid ? 'cid' : o.ic === 'vila' ? 'vil' : 'for'), o.x, o.y, pixels(P && P.icone(o.ic), ic.cor || '#e6ab4f', -t / 2, -t / 2, t), texto(o.nome || ic.nome || 'Lugar', t / 2 + 12)); el.dataset.n = o.nome || ic.nome || ''; return el; }));
    gGrupos.replaceChildren(...(ver.jog ? jogadores() : []).map(o => { const nm = o.nome || 'Jogadores', w = nm.length * 8.4 + 14; return peca('frt-jog', o.x, o.y, s('circle', { class: 'onda', r: 12 }), s('circle', { r: 12, fill: o.cor || '#333', stroke: '#ffd166', 'stroke-width': 3 }), texto(String(o.sigla || nm[0]).slice(0, 2), 4.5, 'sig'), s('rect', { x: -w / 2, y: -39, width: w, height: 21, rx: 4, fill: '#ffd166', stroke: '#1b1a17', 'stroke-width': 1.5 }), texto(nm, -24)); }));
    const ms = ver.marca ? marcas : [];
    gRiscos.replaceChildren(...ms.filter(m => m.p).flatMap(m => [s('path', { class: 'frt-risco fundo', d: dLinha(m.p) }), s('path', { class: 'frt-risco', d: dLinha(m.p), stroke: m.c })]));
    gMarcas.replaceChildren(...ms.map(m => { const q = m.p ? m.p[Math.floor(m.p.length / 2)] : [m.x, m.y], el = peca('frt-marca', q[0], q[1], m.p ? null : pixels(BANDEIRA, m.c, -3, -27, 27), m.n ? texto(m.n, m.p ? -8 : 13) : null); el.dataset.m = m.id; return el; }));
    pintarPainel(); arrumarNomes();
  }
  function escalarGuias() { for (const G of [gLugares, gGrupos, gMarcas]) for (const el of G.children) por(el); arrumarNomes(); }
  // nomes um em cima do outro: fica o mais importante (o resto aparece ao passar o mouse, ou chegando mais perto)
  function arrumarNomes() {
    const z = vista.z, usados = [], cabe = (x, y, w, hh) => { const c = [x - w / 2, y - hh, x + w / 2, y + 3]; if (usados.some(u => c[0] < u[2] && c[2] > u[0] && c[1] < u[3] && c[3] > u[1])) return false; usados.push(c); return true; };
    for (const t of gNomes.children) cabe(t.getAttribute('x') * z, t.getAttribute('y') * z, t.textContent.length * 8, 14);
    for (const el of gGrupos.children) cabe(el.dataset.x * z, el.dataset.y * z + 14, 90, 54);
    const l = [...gLugares.children], peso = el => (el.classList.contains('cid') ? 0 : el.classList.contains('for') ? 1 : 2);
    for (const el of l.sort((a, b) => peso(a) - peso(b))) {
      const t = (el.classList.contains('cid') ? 26 : 21) * menor(), w = el.dataset.n.length * 7, X = el.dataset.x * z, Y = el.dataset.y * z, tx = el.querySelector('text'), ic = el.querySelector('g');
      ic.setAttribute('transform', `translate(${-t / 2} ${-t / 2}) scale(${t / 12})`);
      let y = t / 2 + 12, ok = cabe(X, Y + y, w, 12); if (!ok) { y = -t / 2 - 4; ok = cabe(X, Y + y, w, 12); if (!ok) y = t / 2 + 12; }      // embaixo; senão, em cima
      tx.setAttribute('y', y); el.classList.toggle('sem', !ok);
    }
  }
  function lugarSobre(e) {
    let q = null, dm = 15; if (e) { const p = noMapa(e); for (const el of gLugares.children) { const d = Math.hypot(el.dataset.x - p[0], el.dataset.y - p[1]) * vista.z; if (d < dm) { dm = d; q = el; } } }
    if (q === sobre) return; if (sobre) sobre.classList.remove('sobre'); sobre = q; if (q) { q.classList.add('sobre'); gLugares.append(q); }
  }
  function pintarPainel() {
    const js = jogadores(), assin = JSON.stringify([ver, js.map(o => [o.id, o.nome])]); if (painelEl.dataset.a === assin) return; painelEl.dataset.a = assin;
    const op = (k, nome) => h('label', {}, h('input', { type: 'checkbox', 'data-ver': k, checked: !!ver[k], onchange: e => { ver[k] = e.target.checked ? 1 : 0; porG(K_VER, JSON.stringify(ver)); if (k === 'ter') { foto.style.visibility = ver.ter ? '' : 'hidden'; if (ver.ter && App.mapa) fazerFoto(App.mapa); } desenharGuias(); } }), nome);
    painelEl.replaceChildren(h('b', { text: 'Mostrar' }), op('jog', 'Jogador'), op('con', 'Cidades, fortes e torres'), op('vila', 'Vilas'), op('marca', 'Minhas marcações'), op('ter', 'Cores do terreno'),
      ...js.slice(0, 4).map(o => h('button', { type: 'button', class: 'btn', 'data-ir': o.id, text: 'Ir até ' + (o.nome || 'os jogadores'), onclick: () => irAte(o.id) })));
  }
  function irAte(id) {
    const o = objs().find(x => x && x.id === id); if (!o) return;
    if (!ver.jog) { ver.jog = 1; porG(K_VER, JSON.stringify(ver)); desenharGuias(); }
    const b = area.getBoundingClientRect(); vista.z = Math.max(vista.z, Math.min(8, 11 / tamHex()));
    vista.x = b.width / 2 - o.x * vista.z; vista.y = b.height / 2 - o.y * vista.z; aplicarVista();
  }
  function usar(k) {
    fecharCartao(); modo = k; for (const x in ferr) ferr[x].setAttribute('aria-pressed', x === k ? 'true' : 'false'); area.classList.toggle('marcando', !!k);
    if (k && !ver.marca) { ver.marca = 1; porG(K_VER, JSON.stringify(ver)); desenharGuias(); } dica();
  }
  function mudarMarcas(f, semPasso) { if (!semPasso) { pilha.push({ m: App.frtMarcas(mapaId) }); if (pilha.length > 60) pilha.shift(); } App.frtMudar(mapaId, f); btDesf.disabled = !pilha.length; }
  // a marcação embaixo do ponteiro: a bandeirinha; e o risco, se comRisco
  function marcaPerto(e, comRisco) {
    if (!ver.marca) return null; const p = noMapa(e), z = vista.z;
    for (const m of marcas.slice().reverse()) if (!m.p) { const dx = (p[0] - m.x) * z, dy = (p[1] - m.y) * z; if (dx > -6 && dx < 25 && dy > -29 && dy < 3) return m; }
    if (comRisco) for (const m of marcas) if (m.p) for (let i = 1; i < m.p.length; i++) { const a = m.p[i - 1], b = m.p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) * z < 8) return m; }
    return null;
  }
  function fecharCartao(semSalvar) { if (!cartao) return; const c = cartao; cartao = null; if (!semSalvar) c.salvar(); c.el.remove(); }
  function abrirCartao(id, nova) {
    fecharCartao(); const m = marcas.find(x => x.id === id); if (!m) return;
    const b = area.getBoundingClientRect(), q = m.p ? m.p[Math.floor(m.p.length / 2)] : [m.x, m.y], X = q[0] * vista.z + vista.x, Y = q[1] * vista.z + vista.y;
    const inp = h('input', { type: 'text', id: 'frtTexto', maxlength: '60', placeholder: 'O que é? (se quiser)', 'aria-label': 'Texto da marcação', value: m.n, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); fecharCartao(); } } });
    const cores = h('div', { class: 'frt-cores' }, CORES.map((c, i) => h('button', { type: 'button', title: NOME_COR[i], 'aria-label': NOME_COR[i], 'aria-pressed': c === m.c ? 'true' : 'false', style: 'background:' + c, onclick: e => { porG(K_COR, c); for (const x of cores.children) x.setAttribute('aria-pressed', x === e.currentTarget ? 'true' : 'false'); mudarMarcas(l => l.map(x => (x.id === id ? Object.assign({}, x, { c }) : x))); } })));
    const el = h('div', { class: 'frt-cartao frt-fora', id: 'frtCartao' }, inp, cores, h('div', { class: 'frt-pe' },
      h('button', { type: 'button', class: 'btn', id: 'frtApagar', text: 'Apagar', onclick: () => { fecharCartao(true); mudarMarcas(l => l.filter(x => x.id !== id)); dica('Marcação apagada. "Desfazer" traz de volta.'); } }),
      h('button', { type: 'button', class: 'btn pri', text: 'Pronto', onclick: () => fecharCartao() })));
    cartao = { el, salvar: () => { const n = inp.value.trim(); if (n !== m.n) mudarMarcas(l => l.map(x => (x.id === id ? Object.assign({}, x, { n }) : x)), nova); } };
    area.append(el); const r = el.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(b.width - r.width - 8, X + 22)) + 'px'; el.style.top = Math.max(8, Math.min(b.height - r.height - 8, Y + 18)) + 'px'; inp.focus();
  }

  /* ---- o botão ---- */
  function pintarBotao() {
    const b = document.getElementById('zFront');
    if (b) b.hidden = !(App && App.podeEditar() && App.mapa && (App.mapa.objs || []).some(o => o && o.k === 'r'));
  }
  function iniciar(app) {
    if (App) return;
    App = app; N = window.MundoNucleo || app.N;
    const trava = document.getElementById('zTrava');
    if (trava && !document.getElementById('zFront')) {
      const b = h('button', { type: 'button', class: 'ib frt-bt', id: 'zFront', hidden: true, title: 'Fronteiras: mexer só nas fronteiras das regiões, numa tela leve', 'aria-label': 'Fronteiras das regiões', text: 'Fronteiras', onclick: abrir });
      b.style.cssText = 'width:auto;padding:0 9px;font-size:12px;font-weight:600';
      trava.after(b);
    }
    pintarBotao();
    App.on('frtmarcas', () => { if (caixa && !g) desenharGuias(); }); App.on('muda', () => { if (caixa && !g) desenharGuias(); });
    App.on('muda', pintarBotao); App.on('papel', pintarBotao); App.on('mapas', pintarBotao);
  }
  window.MundoFronteiras = { iniciar, abrir, fechar, _estado: () => ({ regs, pilha, grupos, vista }) };
})();
