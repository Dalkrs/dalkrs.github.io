/* ---------------------------------------------------------------
   10h5f. PLANEJAR A CIDADE (lote 535) — a janela em que o mestre monta a cidade inteira, um passo de cada vez: o terreno e o tamanho,
   a muralha e a água, os bairros, os lugares e a vida. O mapa pequeno fica sempre à vista e cada clique já aparece nele. O plano em
   montagem fica guardado neste navegador até virar cena; depois, mora na própria cena (sc.gm.f.p), e só o mestre recebe.
   Numa cidade já criada, a mesma janela mostra por onde o grupo passou, muda o que ninguém viu ainda e leva o grupo para um bairro.
   Para o jogador (e para todos), o botão Mapa da cidade: só os bairros por onde o grupo passou.
   --------------------------------------------------------------- */
const CidadeUI = (() => {
  const B = CidadeBase, CH = 'tinycats:cidade-rascunho', PASSOS = [['Terreno', 'Onde a cidade fica e o tamanho dela'], ['Muralha e água', 'O que cerca e o que corta a cidade'], ['Bairros', 'Escolha um tipo e pinte no mapa'], ['Lugares', 'Escolha um lugar e clique onde ele fica'], ['Efeitos', 'O que pode acontecer em cada bairro. O site sempre pergunta antes de ligar'], ['Vida', 'Os últimos detalhes'], ['Desenhar', 'Se quiser: risque ruas, água e muros no mapa. Pode pular']];
  // (lote 551) a ordem dos passos na tela (o número é a posição em PASSOS)
  const ORDEM = [0, 1, 2, 6, 3, 4, 5], vizinho = d => ORDEM[ORDEM.indexOf(tela) + d];
  const TEXTO = { palacio: 'murado, com torres', praca: 'fonte, bancos e árvores', mercado: 'poço e barracas', catedral: 'com cúpula e duas torres', guilda: 'com quadro de missões', taverna: 'para beber e ouvir', quartel: 'com pátio de treino', cadeia: 'murada, com a forca', biblioteca: 'com cúpula', torreMago: 'a torre alta', arena: 'com arquibancada', forja: 'fumaça e bigorna', banhos: 'as termas', enfermaria: 'para curar', apartamentos: 'corredor e portas', quartos: 'corredor e quartos', noturna: 'da luz vermelha', parque: 'com lago e caminho', capela: 'com túmulos', bueiro: 'desce para o esgoto' };
  const COR_L = { palacio: '#ffd24a', praca: '#7fc8ff', mercado: '#ff9a3a', catedral: '#e8e2ff', guilda: '#c9775a', taverna: '#e0a04a', quartel: '#e0504a', cadeia: '#8a8a98', biblioteca: '#73afa4', torreMago: '#a878e8', arena: '#e6b06a', forja: '#ff7a3a', banhos: '#5fd4e6', enfermaria: '#ff8a9a', apartamentos: '#b0aabc', quartos: '#b0aabc', noturna: '#ff5a7a', parque: '#6fd06a', capela: '#cfd6c8', bueiro: '#6a7a5a' };
  let traT = 'rua', tamT = 1, risco = null, base = null, selE = null, efT = 'recolher', P = null, vivo = null, raiz = null, tela = 0, hist = [], tinta = 'residencial', modo = 'pintar', sepT = '', lugT = 'praca', sel = null, selL = null, dica = '', ult = null, perto = null, hora = 'dia';
  const guarda = () => { if (!vivo && !idNovo) try { localStorage.setItem(CH, JSON.stringify({ P, tela, hora })); } catch (e) { /* cheio: fica só na janela */ } };
  const passo = () => { hist.push(JSON.stringify(P)); if (hist.length > 40) hist.shift(); }, mudou = () => { guarda(); pinta(); };
  const aberta = () => !!(raiz && raiz.isConnected);
  const bt = (t, fn, o) => h('button', Object.assign({ type: 'button', class: 'cdd-b' + ((o && o.on) ? ' on' : '') + ((o && o.p) ? ' p' : '') + ((o && o.s) ? ' s' : ''), onclick: fn, 'aria-pressed': o && o.on != null ? String(!!o.on) : null }, o && o.id ? { id: o.id } : null, o && o.off ? { disabled: true } : null), t);
  const cartao = (t, s, on, fn, cor, id) => h('button', { type: 'button', class: 'cdd-c' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: fn, id: id || null }, cor ? h('i', { style: { background: cor } }) : null, h('span', {}, h('b', {}, t), s ? h('small', {}, s) : null));
  const titulo = t => h('h3', {}, t);
  const nasceu = i => !!vivo && MundoGrande.nasceu(vivo, i % P.W, (i / P.W) | 0);

  let idNovo = null;
  // pre: o que o marcador do Mapa-múndi já sabe { id, nome, te, rio, mar, hora }
  const nova = pre => abrir(pre && typeof pre === 'object' && pre.id ? pre : true);
  function abrir(outra) {
    const sc = Store.scene(); if (!isGM()) return; const pre = outra && outra.id ? outra : null; if (pre) outra = true; idNovo = pre ? pre.id : null; vivo = outra !== true && sc && sc.gm && sc.gm.f && sc.gm.f.k === 'cidade' ? sc : null; hist = []; sel = selL = selE = null; perto = null; dica = '';
    if (vivo) { P = JSON.parse(JSON.stringify(vivo.gm.f.p)); tela = 2; modo = 'ver'; } else {
      let r = null; try { r = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* sem rascunho */ } P = pre ? null : r && B.limpa(r.P); if (P) P.g = 2; tela = P ? clamp(r.tela | 0, 0, 6) : 0; hora = (r && r.hora) || 'dia'; modo = 'pintar'; if (!P) { const p0 = pre || {}, rio = pre ? (['lo', 'ns'].includes(p0.rio) ? p0.rio : '') : 'lo', G = pre ? B.TAM.grande : B.TAM.media; P = B.novo({ n: String(p0.nome || '').slice(0, 60), W: G[1], H: G[2], rio, rl: Math.floor((rio === 'ns' ? G[1] : G[2]) / 2), mar: B.LADOS.includes(p0.mar) ? p0.mar : '', te: B.TERRENOS[p0.te] ? p0.te : 'campo' }); B.enche(P); if (pre) { tela = 0; hora = ['noite', 'breu'].includes(p0.hora) ? 'noite' : p0.hora === 'entardecer' ? 'entardecer' : 'dia'; dica = 'O terreno, o rio e o mar vieram do Mapa-múndi.'; } }
    }
    raiz = h('div', { class: 'cdd', id: 'cdd' }); UI.modal({ title: vivo ? 'A cidade: ' + (P.n || vivo.name) : 'Planejar a cidade', cls: 'cdd-modal', body: raiz, onCancel: () => { raiz = null; } }); pinta();
  }
  const fecha = () => { UI.closeModal(); raiz = null; };
  function pinta() {
    if (!aberta()) return; const rol = raiz.querySelector('.cdd-lado'), y = rol ? rol.scrollTop : 0; raiz.textContent = '';
    raiz.append(vivo ? h('div', { class: 'cdd-passos' }, [['ver', 'Ver e levar o grupo'], ['pintar', 'Mudar bairros'], ['desenhar', 'Desenhar'], ['lugar', 'Pôr lugares'], ['efeito', 'Efeitos'], ['nome', 'Nomes']].map(([k, t]) => bt(t, () => { modo = k; sel = selL = selE = null; perto = null; dica = ''; pinta(); }, { on: modo === k, id: 'cdd-m-' + k }))) :
      h('ol', { class: 'cdd-passos' }, ORDEM.map((i, n) => h('li', {}, h('button', { type: 'button', class: 'cdd-p' + (i === tela ? ' on' : n < ORDEM.indexOf(tela) ? ' ok' : ''), id: 'cdd-p' + i, 'aria-current': i === tela ? 'step' : null, onclick: () => { tela = i; sel = selL = selE = null; perto = null; modo = 'pintar'; dica = ''; mudou(); } }, h('i', {}, String(n + 1)), PASSOS[i][0])))));
    const cv = h('canvas', { id: 'cdd-cv', 'aria-label': 'O mapa da cidade' }), cx = h('div', { class: 'cdd-mapa', style: { aspectRatio: P.W * B.TW + ' / ' + P.H * B.TH, '--r': P.W * B.TW / (P.H * B.TH) } }, cv, h('div', { class: 'cdd-pinos' }, pinos()));
    raiz.append(h('div', { class: 'cdd-meio' }, h('div', { class: 'cdd-cx' }, cx), h('aside', { class: 'cdd-lado' }, vivo ? ladoVivo() : [PASSO0, PASSO1, PASSO2, PASSO3, PASSO_E, PASSO4, painelTraco][tela]())));
    raiz.append(h('div', { class: 'cdd-pe' }, hist.length ? bt('Desfazer', () => { P = JSON.parse(hist.pop()); mudou(); }, { id: 'cdd-desf' }) : null, h('p', { class: 'cdd-dica', id: 'cdd-dica' }, dica || (vivo ? 'As partes mais claras são as que o grupo já conhece.' : PASSOS[tela][1] + '.')),
      vivo ? [bt('Fechar', fecha), hist.length ? bt('Guardar', guardar, { p: true, id: 'cdd-guardar' }) : null] : [tela ? bt('Voltar', () => { tela = vizinho(-1); dica = ''; mudou(); }, { id: 'cdd-volta' }) : null, tela !== 5 ? bt('Próximo: ' + PASSOS[vizinho(1)][0], () => { tela = vizinho(1); perto = null; dica = ''; sel = null; mudou(); }, { p: true, id: 'cdd-prox' }) : bt('Criar a cidade', criar, { p: true, id: 'cdd-criar' })]));
    const l2 = raiz.querySelector('.cdd-lado'); if (l2 && ult === (vivo ? modo : tela)) l2.scrollTop = y; ult = vivo ? modo : tela;
    desenha(cv); liga(cx);
  }
  function desenha(cv) {
    B.desenha(cv, P, vivo ? { sabe: new Set(P.b.map((_, i) => i).filter(i => P.vs.includes(i))) } : null); const g = cv.getContext('2d'), quad = (i, c, w) => { g.strokeStyle = c; g.lineWidth = w || 2; g.strokeRect((i % P.W) * B.TW + w / 2, ((i / P.W) | 0) * B.TH + w / 2, B.TW - w, B.TH - w); };
    if ((!vivo && tela === 2) || (vivo && modo === 'pintar')) { g.fillStyle = 'rgba(0,0,0,.28)'; for (let x = 1; x < P.W; x++) g.fillRect(x * B.TW, 0, 1, cv.height); for (let y = 1; y < P.H; y++) g.fillRect(0, y * B.TH, cv.width, 1); }
    if (sel != null) quad(sel, '#ffc477', 2);
    if (desenhando()) { base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; base.getContext('2d').drawImage(cv, 0, 0); }
  }
  /* ---- (lote 551) desenhar no mapa: a linha (rua, água, muro) ou a mancha (praça, jardim, lago…), segurando o botão ---- */
  const desenhando = () => (vivo ? modo === 'desenhar' : tela === 6), raioDe = k => (B.MANCHA[k] ? { r: B.RAIOS[tamT] } : null);
  const GRUPOS = [['Riscar', ['avenida', 'rua', 'beco', 'rio', 'canal', 'muralha', 'muro', 'cerca']], ['Pintar', ['calcada', 'jardim', 'bosque', 'horta', 'lago', 'vazio']], ['O chão', ['sobe', 'desce']]], nomeT = k => (B.LINHA[k] || B.MANCHA[k])[0];
  function painelTraco() {
    const l = (P.de || []).map((t, i) => [t, i]), quad2 = k => h('button', { type: 'button', class: 'cdd-c mini' + (traT === k ? ' on' : ''), id: 'cdd-tr-' + k, 'aria-pressed': String(traT === k), onclick: () => { traT = k; dica = (B.MANCHA[k] ? 'Segure o botão e pinte: ' : 'Segure o botão e risque: ') + nomeT(k) + '.'; pinta(); } }, h('i', { style: { background: (B.LINHA[k] || B.MANCHA[k])[1] } }), h('span', {}, h('b', {}, nomeT(k))));
    const verP = ult1 != null && l.length ? h('div', { class: 'cdd-perto', id: 'cdd-perto' }, perto || bt('Ver de perto como ficou', () => olhaDePerto(ult1), { id: 'cdd-ver' })) : null;
    return [perto ? verP : null, GRUPOS.map(([t, ks]) => [titulo(t), h('div', { class: 'cdd-g2' }, ks.map(quad2))]), B.MANCHA[traT] ? h('div', { class: 'cdd-g3', id: 'cdd-tams' }, ['Pequeno', 'Médio', 'Grande'].map((t, i) => cartao(t, '', tamT === i, () => { tamT = i; pinta(); }, null, 'cdd-tam-' + i))) : h('p', { class: 'cdd-n' }, B.LINHA[traT][3] === 'muro' ? 'Onde uma rua cruza, o portão abre sozinho.' : B.LINHA[traT][3] === 'agua' ? 'Onde uma rua cruza, a ponte aparece sozinha.' : 'A rua passa por cima da água com ponte, e abre portão nos muros.'),
      perto ? null : verP,
      l.length ? [titulo('No mapa (' + l.length + ')'), h('div', { class: 'cdd-l', id: 'cdd-riscos' }, l.reverse().map(([t, i]) => h('div', { class: 'cdd-ri' }, h('i', { style: { background: (B.LINHA[t.k] || B.MANCHA[t.k])[1] } }), h('span', {}, nomeT(t.k) + (t.auto ? ' do portão' : '')), bt('Tirar', () => { passo(); if (t.auto) { P.sv = 1; for (const z of P.de) delete z.auto; } P.de.splice(i, 1); perto = null; dica = ''; mudou(); }, { s: true }))))] : null];
  }
  let ult1 = null;
  function risca(cx, e) {
    if (e.button) return; const cv = cx.querySelector('canvas'), em = v => { const r = cx.getBoundingClientRect(); return [clamp((v.clientX - r.left) / r.width, 0, 1) * P.W * B.W, clamp((v.clientY - r.top) / r.height, 0, 1) * P.H * B.H].map(z => Math.round(z * 2) / 2); }, id = e.pointerId; if (risco) return;
    risco = Object.assign({ k: traT, pts: [em(e)] }, raioDe(traT)); cx.setPointerCapture(id); const passoR = Math.max(3, P.W * 0.6), mostra = () => { const g = cv.getContext('2d'); g.drawImage(base, 0, 0); B.traca(g, [Object.assign({}, risco, { pts: risco.pts.slice() })]); }; mostra();
    const mv = v => { if (v.pointerId !== id) return; const p = em(v), u = risco.pts[risco.pts.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) >= passoR && risco.pts.length < 1500) { risco.pts.push(p); mostra(); } };
    const fim = v => { if (v.pointerId !== id) return; for (const [k, f] of [['pointermove', mv], ['pointerup', fim], ['pointercancel', fim]]) cx.removeEventListener(k, f); const t = risco; risco = null; if (!aberta()) return; if (v.type === 'pointercancel') return pinta(); const f = em(v), u = t.pts[t.pts.length - 1]; if (Math.hypot(f[0] - u[0], f[1] - u[1]) > 1) t.pts.push(f);
      if (B.LINHA[t.k] && (t.pts.length < 2 || Math.hypot(...[0, 1].map(k => Math.max(...t.pts.map(p => p[k])) - Math.min(...t.pts.map(p => p[k])))) < 6)) { dica = 'Segure o botão do mouse e arraste para riscar.'; return pinta(); } if ((P.de || []).length >= 150) { dica = 'O mapa já tem 150 desenhos. Tire algum antes.'; return pinta(); }
      // a água, a rua e a muralha que acabam rente à beira saem do mapa
      if (B.LINHA[t.k]) { const X = P.W * B.W, Y = P.H * B.H, bo = p => [p[0] < 7 ? -8 : p[0] > X - 7 ? X + 8 : p[0], p[1] < 7 ? -8 : p[1] > Y - 7 ? Y + 8 : p[1]], n = t.pts.length - 1; t.pts[0] = bo(t.pts[0]); t.pts[n] = bo(t.pts[n]); }
      t.pts = B.enxuga(t.pts, 1.1); passo(); P.de = (P.de || []).concat(t); const onde2 = B.partesDe(P, t), vistas = [...onde2].filter(nasceu), livres = [...onde2].filter(i => !nasceu(i)), m = t.pts[t.pts.length >> 1]; ult1 = B.em(P, clamp(Math.floor(m[0] / B.W), 0, P.W - 1), clamp(Math.floor(m[1] / B.H), 0, P.H - 1)); perto = null;
      if (vivo && !livres.length) { P = JSON.parse(hist.pop()); dica = 'O grupo já viu esta parte: o desenho só entra onde ninguém foi.'; } else dica = nomeT(t.k) + ' no mapa.' + (vistas.length ? ' Onde o grupo já foi, nada muda.' : ''); mudou(); };
    cx.addEventListener('pointermove', mv); cx.addEventListener('pointerup', fim); cx.addEventListener('pointercancel', fim);
  }
  // os pinos por cima do mapa: os portões, os lugares, o começo e o grupo
  function pinos() {
    const out = [], at = (x, y) => ({ left: x / (P.W * B.TW) * 100 + '%', top: y / (P.H * B.TH) * 100 + '%' }), meio = i => [((i % P.W) + 0.5) * B.TW, (((i / P.W) | 0) + 0.5) * B.TH], T = vivo ? 9 : tela;
    if (T === 1 && (P.mu || 1)) for (const p of P.po) { const i = parseInt(p, 10), l = p.slice(-1), [x, y] = meio(i), [a, b] = B.PASSO[l]; out.push(h('span', { class: 'cdd-pt', style: at(x + a * B.TW * 0.36, y + b * B.TH * 0.36) }, 'Portão')); }
    if (T === 4 || (T === 9 && modo === 'efeito')) { for (const e of P.ef || []) { const [x, y] = meio(e.c); out.push(h('button', { type: 'button', class: 'cdd-lu cdd-ef nm' + (selE === e.id ? ' on' : '') + (e.at ? ' lig' : ''), 'data-ef': e.id, title: CidadeEfeitos.nome(e), style: at(x, y) }, h('i', {}), h('b', {}, CidadeEfeitos.nome(e)))); } }
    else if (T === 3 || T === 5 || T === 9 || T === 2) { const por = {}; for (const l of P.lu) { const n = por[l.c] = (por[l.c] || 0) + 1, [x, y] = meio(l.c), nome = l.no || B.LUG[l.k]; out.push(h('button', { type: 'button', class: 'cdd-lu' + (selL === l.id ? ' on' : '') + (T === 3 || (T === 9 && modo === 'lugar') ? ' nm' : ''), 'data-lu': l.id, title: nome, style: Object.assign(at(x + (n - 1) * 9 - (n > 1 ? 4 : 0), y - B.TH * 0.12 + (n > 1 ? 7 : 0)), { '--c': COR_L[l.k] || '#fff' }) }, h('i', {}), h('b', {}, nome))); } }
    if (T === 5) out.push(h('span', { class: 'cdd-ini', style: at(...meio(P.ini)) }, 'Começo'));
    if (vivo) for (const s of [vivo].concat(MundoGrande.irmas(vivo))) for (const [x, y] of MundoGrande.grupoNoMundo(s)) out.push(h('span', { class: 'cdd-eu', style: at(x / 2, y / 2) }));
    return out;
  }
  // onde o ponteiro está: { i: a parte, l: o lado mais perto, j: a vizinha desse lado }
  function onde(cx, e) { const r = cx.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 0.9999) * P.W, y = clamp((e.clientY - r.top) / r.height, 0, 0.9999) * P.H, i = Math.floor(y) * P.W + Math.floor(x), u = x % 1, v = y % 1, d = { o: u, l: 1 - u, n: v, s: 1 - v }, l = Object.keys(d).sort((a, b) => d[a] - d[b])[0]; return { i, l, j: B.viz(P, i, l), wx: x * B.W, wy: y * B.H }; }
  function liga(cx) {
    let pint = false; const pincel = !vivo ? tela === 2 && modo === 'pintar' : modo === 'pintar';
    const poe = i => { if (nasceu(i)) { dica = 'O grupo já viu esta parte. Para trocar o desenho dela, clique em “Ver e levar o grupo”.'; const q = raiz.querySelector('#cdd-dica'); if (q) q.textContent = dica; return; } if (P.b[i] === tinta) return; P.b[i] = tinta; desenha(cx.querySelector('canvas')); };
    cx.addEventListener('pointerdown', e => {
      const lu = e.target.closest('[data-lu]'); if (lu && (!vivo ? tela === 3 : modo === 'lugar')) { selL = lu.dataset.lu; sel = null; pinta(); return; } const o = onde(cx, e); e.preventDefault();
      const efb = e.target.closest('[data-ef]'); if (efb) { selE = efb.dataset.ef; pinta(); return; }
      if (desenhando()) { risca(cx, e); return; }
      if (pincel) { passo(); pint = true; cx.setPointerCapture(e.pointerId); poe(o.i); return; }
      clica(o);
    });
    cx.addEventListener('pointermove', e => { if (pint) poe(onde(cx, e).i); }); const fim = () => { if (pint) { pint = false; mudou(); } }; cx.addEventListener('pointerup', fim); cx.addEventListener('pointercancel', fim);
  }
  function clica(o) {
    const T = vivo ? 9 : tela;
    if (T === 1) {      // a borda: põe e tira portão; o meio: o rio passa por ali
      const [x, y] = B.xy(P, o.i), bordas = [['n', y], ['s', P.H - 1 - y], ['o', x], ['l', P.W - 1 - x]].filter(z => !z[1] && z[0] !== P.mar).map(z => z[0]); passo();
      if (bordas.length && (o.j == null || !P.rio)) { const l = bordas.includes(o.l) ? o.l : bordas[0], k = o.i + l; P.po = P.po.includes(k) ? P.po.filter(q => q !== k) : P.po.concat(k); B.vias(P); dica = P.po.includes(k) ? 'Portão aberto aqui.' : 'Portão tirado.'; } else if (P.rio) { P.rl = P.rio === 'lo' ? y : x; dica = 'O rio passa por aqui agora.'; } else hist.pop(); return mudou();
    }
    if (T === 2) { if (modo === 'entre') { if (o.j == null) { dica = 'Clique na linha entre dois bairros.'; return pinta(); } passo(); const k = B.chave(o.i, o.j); if (sepT) P.se[k] = sepT; else delete P.se[k]; dica = sepT ? B.SEP[sepT][0] + ' entre ' + B.nome(P, o.i) + ' e ' + B.nome(P, o.j) + '.' : 'O site escolhe o que fica aqui.'; return mudou(); } sel = o.i; return pinta(); }
    if (T === 3 || (T === 9 && modo === 'lugar')) { if (nasceu(o.i)) { dica = 'O grupo já viu esta parte: os lugares novos só entram onde ninguém foi.'; return pinta(); } if (P.lu.filter(l => l.c === o.i).length >= 2) { dica = 'Aqui já tem dois lugares. Escolha outra parte.'; return pinta(); } passo(); const l = { id: 'l' + P.prox++, c: o.i, k: lugT, no: '', se: '', meu: 1 }; P.lu.push(l); selL = l.id; dica = B.LUG[lugT] + ' aqui. Quer dar um nome?'; return mudou(); }
    if (T === 4 || (T === 9 && modo === 'efeito')) { const area = B.bairroDe(P, o.i); if ((P.ef || []).filter(e => area.includes(e.c)).length >= 4) { dica = 'Este bairro já tem quatro efeitos. Tire um antes.'; return pinta(); } passo(); let c = o.i; for (const k of area) if ((P.ef || []).some(e => e.c === c)) c = k; else break; const e = { id: 'e' + P.prox++, k: efT, c, meu: 1 }; if (efT === 'som') e.sm = 'misterio'; if (efT === 'emboscada') e.qt = 4; P.ef = (P.ef || []).concat(e); selE = e.id; dica = CidadeEfeitos.nome(e) + ' em: ' + B.nome(P, o.i) + '. Vale no bairro todo.'; return mudou(); }
    if (T === 5) { passo(); P.ini = o.i; dica = 'O grupo começa em: ' + B.nome(P, o.i) + '.'; return mudou(); }
    if (T === 9) { sel = o.i; perto = null; pinta(); }
  }
  const nomeDe = (id, ph, v, fn, max) => h('input', { class: 'in', id, maxlength: max || 60, placeholder: ph, value: v || '', 'data-enter': 'proprio', onchange: e => fn(e.target.value.trim()) });
  const PASSO0 = () => [h('label', { class: 'cdd-f' }, h('span', {}, 'Nome da cidade'), nomeDe('cdd-nome', 'Não sei ainda', P.n, v => { passo(); P.n = v; guarda(); })),
    titulo('Tamanho'), h('div', { class: 'cdd-g2' }, Object.entries(B.TAM).map(([k, [t, w, hh]]) => cartao(t, w * B.W + ' × ' + hh * B.H + ' quadrados', P.W === w && P.H === hh, () => { passo(); P.W = w; P.H = hh; P.rl = Math.floor((P.rio === 'ns' ? w : hh) / 2); P.lu = []; P.vs = []; P.ef = []; P.de = []; delete P.sv; if ((k === 'vila') === !!P.mu) P.mu = k === 'vila' ? 0 : 1; B.enche(P); mudou(); }, null, 'cdd-t-' + k))),
    titulo('Terreno'), h('div', { class: 'cdd-g2' }, Object.entries(B.TERRENOS).map(([k, t]) => cartao(t, '', P.te === k, () => { passo(); P.te = k; mudou(); }, { campo: '#6a8a4c', floresta: '#3d6b3a', areia: '#cdb077', neve: '#d5dee4' }[k], 'cdd-te-' + k))),
    h('div', { class: 'cdd-cx2' }, h('b', {}, 'Sem ideia?'), h('span', {}, 'O site monta a cidade toda. Depois você muda o que quiser.'), bt('Montar outra cidade', () => { passo(); P.seed = 1 + Math.floor(Math.random() * 2147480000); P.lu = P.lu.filter(l => l.meu); B.enche(P); dica = 'Outra cidade. Clique de novo para ver mais uma.'; mudou(); }, { id: 'cdd-monte' }))];
  const PASSO1 = () => [titulo('Muralha em volta'), h('div', { class: 'cdd-g2' }, cartao('Com muralha', 'torres e portões', !!P.mu, () => { passo(); P.mu = 1; mudou(); }, null, 'cdd-mu1'), cartao('Aberta', 'a cidade acaba no campo', !P.mu, () => { passo(); P.mu = 0; mudou(); }, null, 'cdd-mu0')),
    h('p', { class: 'cdd-n' }, 'Clique na beira do mapa para pôr ou tirar um portão.'), titulo('Rio'), h('div', { class: 'cdd-g3' }, [['', 'Sem rio'], ['lo', 'Deitado'], ['ns', 'Em pé']].map(([k, t]) => cartao(t, '', P.rio === k, () => { passo(); P.rio = k; P.rl = Math.min(P.rl, (k === 'ns' ? P.W : P.H) - 1); mudou(); }, null, 'cdd-rio-' + (k || 'nao')))), P.rio ? h('p', { class: 'cdd-n' }, 'Clique no meio do mapa para mudar o rio de lugar. As pontes aparecem sozinhas.') : null,
    titulo('Mar'), h('div', { class: 'cdd-g3' }, [['', 'Sem mar'], ['n', 'Norte'], ['s', 'Sul'], ['l', 'Leste'], ['o', 'Oeste']].map(([k, t]) => cartao(t, '', P.mar === k, () => { passo(); P.mar = k; if (k) P.po = P.po.filter(q => !q.endsWith(k)); B.vias(P); mudou(); }, null, 'cdd-mar-' + (k || 'nao'))))];
  const paleta = () => h('div', { class: 'cdd-l' }, Object.entries(B.BAI).map(([k, v]) => cartao(v[0], v[3], tinta === k, () => { tinta = k; dica = 'Agora pinte no mapa: ' + v[0] + '.'; pinta(); }, v[2][0], 'cdd-b-' + k)));
  const PASSO2 = () => [h('div', { class: 'cdd-abas' }, bt('Pintar', () => { modo = 'pintar'; sel = null; pinta(); }, { on: modo === 'pintar', s: true, id: 'cdd-pintar' }), bt('Entre eles', () => { modo = 'entre'; sel = null; pinta(); }, { on: modo === 'entre', s: true, id: 'cdd-entre' }), bt('Nome', () => { modo = 'nome'; pinta(); }, { on: modo === 'nome', s: true, id: 'cdd-nomes' })),
    modo === 'pintar' ? paleta() : modo === 'entre' ? [h('p', { class: 'cdd-n' }, 'O que fica entre dois bairros. Escolha e clique na linha entre eles.'), h('div', { class: 'cdd-l' }, cartao('O site escolhe', 'pelo tipo dos bairros', !sepT, () => { sepT = ''; pinta(); }, null, 'cdd-s-auto'), Object.entries(B.SEP).map(([k, v]) => cartao(v[0], v[1], sepT === k, () => { sepT = k; pinta(); }, { aberto: '#b0a898', muro: '#a2a1ab', canal: '#2c5e86', fosso: '#2a2833', paredao: '#55524a' }[k], 'cdd-s-' + k)))] : painelNome()];
  const painelNome = () => (sel == null ? h('p', { class: 'cdd-n' }, 'Clique num bairro do mapa para dar um nome a ele.') : [titulo(B.nome(P, sel)), h('label', { class: 'cdd-f' }, h('span', {}, 'Nome do bairro'), nomeDe('cdd-no', B.nome(Object.assign({}, P, { no: {} }), sel), P.no[sel], v => { passo(); if (v) P.no[sel] = v; else delete P.no[sel]; mudou(); })), h('p', { class: 'cdd-n' }, 'O nome aparece no mapa da cidade quando o grupo passar por lá.')]);
  function painelLugar() {
    const l = P.lu.find(z => z.id === selL); if (l) return [titulo(B.LUG[l.k]), h('label', { class: 'cdd-f' }, h('span', {}, 'Nome'), nomeDe('cdd-ln', B.LUG[l.k], l.no, v => { passo(); l.no = v; l.meu = 1; mudou(); })), h('label', { class: 'cdd-f' }, h('span', {}, 'Segredo (só você vê)'), h('textarea', { class: 'in area', id: 'cdd-ls', rows: 4, maxlength: 600, placeholder: 'Não sei ainda', onchange: e => { passo(); l.se = e.target.value.trim(); l.meu = 1; guarda(); } }, l.se || '')),
      nasceu(l.c) ? h('p', { class: 'cdd-n' }, 'O grupo já viu este lugar.') : bt('Tirar daqui', () => { passo(); P.lu = P.lu.filter(z => z !== l); selL = null; mudou(); }, { id: 'cdd-ltira' }), bt('Pôr outro lugar', () => { selL = null; pinta(); }, { id: 'cdd-loutro' })];
    return h('div', { class: 'cdd-l' }, Object.entries(B.LUG).map(([k, t]) => cartao(t, TEXTO[k], lugT === k, () => { lugT = k; dica = 'Clique no mapa onde fica: ' + t + '.'; pinta(); }, COR_L[k], 'cdd-l-' + k)));
  }
  const PASSO3 = () => painelLugar();
  function painelEfeito() {
    const E = CidadeEfeitos.EF, e = (P.ef || []).find(z => z.id === selE); if (e) { const muda = (k, v) => { passo(); if (v === '' || v == null) delete e[k]; else e[k] = v; e.meu = 1; mudou(); }; return [titulo(E[e.k][0]), h('p', { class: 'cdd-n' }, E[e.k][1] + '.'), h('p', { class: 'cdd-n' }, 'Bairro: ' + B.nome(P, e.c) + (e.nq ? '. Você marcou Nunca.' : e.at ? '. Ligado agora.' : e.ja ? '. Já foi usado.' : '.')),
      e.k === 'texto' ? h('label', { class: 'cdd-f' }, h('span', {}, 'O que aparece na tela'), h('textarea', { class: 'in area', id: 'cdd-etx', rows: 3, maxlength: 160, placeholder: 'As ruas ficam em silêncio…', onchange: v => muda('tx', v.target.value.trim()) }, e.tx || '')) : null, e.k === 'som' ? h('label', { class: 'cdd-f' }, h('span', {}, 'Qual som'), h('select', { class: 'in', id: 'cdd-esm', onchange: v => muda('sm', v.target.value) }, SONS_MOMENTO.map(s => h('option', { value: s.id, selected: e.sm === s.id ? true : null }, s.n)))) : null,
      e.k === 'motim' ? h('label', { class: 'cdd-f' }, h('span', {}, 'Vida de cada morador'), h('input', { class: 'in', id: 'cdd-ehp', type: 'number', min: 1, max: 9999, value: CidadeEfeitos.hpDe(e), 'data-enter': 'proprio', onchange: v => { const n = CidadeEfeitos.hpLimpo(v.target.value); if (n) muda('hp', n); else pinta(); } })) : null,
      e.k === 'doenca' ? h('label', { class: 'cdd-f' }, h('span', {}, 'O grupo testa'), h('select', { class: 'in', id: 'cdd-eatr', onchange: v => muda('atr', v.target.value) }, CidadeEfeitos.ATRS.map(a => h('option', { value: a[0], selected: CidadeEfeitos.atrDe(e)[0] === a[0] ? true : null }, a[1])))) : null,
      e.k === 'emboscada' ? [h('label', { class: 'cdd-f' }, h('span', {}, 'Quem ataca'), nomeDe('cdd-eqn', 'Emboscador', e.qn, v => muda('qn', v), 40)), h('div', { class: 'cdd-g3' }, [2, 4, 6].map(n => cartao(String(n), '', (e.qt || 4) === n, () => muda('qt', n))))] : null,
      h('label', { class: 'cdd-f' }, h('span', {}, 'Segredo (só você vê)'), h('textarea', { class: 'in area', id: 'cdd-ese', rows: 3, maxlength: 400, placeholder: 'Não sei ainda', onchange: v => muda('se', v.target.value.trim()) }, e.se || '')),
      vivo ? (e.at ? bt('Desligar', () => { aplica(); hist = []; CidadeEfeitos.desliga(e.id); rele(); }, { id: 'cdd-edes' }) : bt('Ligar agora', () => { aplica(); hist = []; const id = e.id; fecha(); CidadeEfeitos.liga(id); }, { p: true, id: 'cdd-elig' })) : null, vivo && (e.nq || e.ja) && !e.at ? bt('Perguntar de novo', () => { passo(); delete e.nq; delete e.ja; mudou(); }, { id: 'cdd-ede' }) : null,
      e.at ? null : bt('Tirar daqui', () => { passo(); P.ef = P.ef.filter(z => z !== e); selE = null; mudou(); }, { id: 'cdd-etira' }), bt('Pôr outro efeito', () => { selE = null; pinta(); }, { id: 'cdd-eoutro' })]; }
    const g = [...new Set(Object.values(E).map(v => v[2]))]; return [h('p', { class: 'cdd-n' }, 'Escolha um efeito e clique no bairro. Alguns já vêm sugeridos.'), g.map(n => [titulo(n), h('div', { class: 'cdd-l' }, Object.entries(E).filter(v => v[1][2] === n).map(([k, v]) => cartao(v[0], v[1], efT === k, () => { efT = k; dica = 'Clique no bairro para: ' + v[0] + '.'; pinta(); }, null, 'cdd-e-' + k)))])];
  }
  const PASSO_E = () => painelEfeito(), rele = () => { vivo = Store.S.scenes[vivo.id]; P = JSON.parse(JSON.stringify(vivo.gm.f.p)); pinta(); };
  const PASSO4 = () => [titulo('Gente nas ruas'), h('div', { class: 'cdd-g3' }, [['parado', 'Pouca'], ['normal', 'Normal'], ['cheio', 'Muita']].map(([k, t]) => cartao(t, '', P.vi === k, () => { passo(); P.vi = k; mudou(); }, null, 'cdd-v-' + k))), titulo('Hora'), h('div', { class: 'cdd-g3' }, [['dia', 'Dia'], ['entardecer', 'Tarde'], ['noite', 'Noite']].map(([k, t]) => cartao(t, '', hora === k, () => { hora = k; mudou(); }, null, 'cdd-h-' + k))),
    titulo('No mapa do jogador'), h('div', { class: 'cdd-l' }, cartao('Só por onde passaram', 'ele não sabe o tamanho da cidade', !P.tam, () => { passo(); P.tam = 0; mudou(); }, null, 'cdd-tam0'), cartao('O tamanho inteiro', 'o que não viu fica escuro', !!P.tam, () => { passo(); P.tam = 1; mudou(); }, null, 'cdd-tam1')), h('p', { class: 'cdd-n' }, 'Clique no mapa para escolher onde o grupo começa.')];

  /* ---- a cidade já criada ---- */
  const levaTexto = i => 'Levar o grupo para: ' + B.nome(P, i);
  function ladoVivo() {
    if (modo === 'pintar') return [h('p', { class: 'cdd-n' }, 'Você pode pintar onde o grupo ainda não foi. Depois, clique em Guardar.'), paleta()]; if (modo === 'desenhar') return [h('p', { class: 'cdd-n' }, 'O desenho entra onde o grupo ainda não foi. Depois, clique em Guardar.'), painelTraco()]; if (modo === 'nome') return painelNome(); if (modo === 'efeito') return painelEfeito(); if (modo === 'lugar') return painelLugar();
    if (sel == null) return [titulo('Clique num bairro'), h('p', { class: 'cdd-n' }, 'Você vê o bairro de perto e pode levar o grupo direto para lá.'), h('h3', {}, 'No mapa do jogador'), h('div', { class: 'cdd-l' }, cartao('Só por onde passaram', '', !P.tam, () => { passo(); P.tam = 0; pinta(); }), cartao('O tamanho inteiro', '', !!P.tam, () => { passo(); P.tam = 1; pinta(); }))];
    const lus = P.lu.filter(l => l.c === sel), n = nasceu(sel); return [titulo(B.nome(P, sel)), h('p', { class: 'cdd-n' }, (z => z.charAt(0).toUpperCase() + z.slice(1) + '.')((B.BAI[P.b[sel]] || ['', '', '', ''])[3])), lus.length ? h('p', { class: 'cdd-n' }, 'Lugares: ' + lus.map(l => l.no || B.LUG[l.k]).join(', ') + '.') : null, bt(levaTexto(sel), () => levar(sel), { p: true, id: 'cdd-levar', off: !MundoGrande.grupoNoMundo(vivo).length }), MundoGrande.grupoNoMundo(vivo).length ? null : h('p', { class: 'cdd-n' }, 'Ponha o token de um jogador na cena para levar o grupo.'),
      h('div', { class: 'cdd-perto', id: 'cdd-perto' }, perto || bt('Ver de perto', () => olhaDePerto(sel), { id: 'cdd-ver' })), bt('Outro desenho deste bairro', () => outro(sel), { id: 'cdd-outro' }), n ? h('p', { class: 'cdd-n' }, 'O grupo já conhece esta parte. Outro desenho apaga o que mudou nela.') : null];
  }
  async function olhaDePerto(i) { const q = raiz.querySelector('#cdd-perto'); if (q) q.textContent = 'Desenhando…'; await Pacotes.ger(); await new Promise(r => setTimeout(r, 30)); const x = i % P.W, y = (i / P.W) | 0, d = CidadeBairros.faz(P, x, y), cv = PixelMapa.desenhar(Object.assign({}, d.px, { ox: x * B.W, oy: y * B.H, pv: 1 })); if (!aberta() || (desenhando() ? ult1 : sel) !== i) return; perto = cv; cv.className = 'cdd-pcv'; pinta(); if (desenhando()) raiz.querySelector('.cdd-lado').scrollTop = 0; }
  function outro(i) {
    const faz = async () => { const x = i % P.W, y = (i / P.W) | 0; passo(); P.sd[i] = (P.sd[i] || 0) + 1; const id = vivo.id; aplica(); if (nasceu(i)) { dica = 'Refazendo…'; pinta(); await MundoGrande.refaz(id, x, y); vivo = Store.S.scenes[id]; } dica = 'Este bairro tem outro desenho.'; if (aberta()) await olhaDePerto(i); };
    if (nasceu(i)) { const guardado = [tela, modo, sel]; UI.confirm('Outro desenho deste bairro?', 'O grupo já conhece esta parte. O que mudou nela (portas abertas, objetos, tokens do lugar) se perde. Os personagens dos jogadores ficam.', 'Trocar o desenho', true).then(ok => { abrir(); [tela, modo, sel] = guardado; pinta(); if (ok) faz(); }); } else faz();
  }
  // o plano novo passa a valer em todas as janelas deste mundo
  function aplica() { const v = Store.S.scenes[vivo.id]; if (!v || !v.gm) return; P.vs = v.gm.f.p.vs; if (v.gm.f.p.tira) P.tira = v.gm.f.p.tira; MundoGrande.plano(v, JSON.parse(JSON.stringify(P))); vivo = Store.S.scenes[vivo.id]; }
  function guardar() { aplica(); hist = []; fecha(); UI.toast('A cidade mudou. O que é novo aparece quando o grupo chegar lá.', { key: 'cidade' }); }
  async function levar(i) { const id = vivo.id, sc = Store.S.scenes[id], ids = MundoGrande.idsDoGrupo(sc), p = await MundoGrande.chegada(sc, i % P.W, (i / P.W) | 0), nome = B.nome(P, i); if (hist.length) aplica(); fecha(); UI.toast('Levando o grupo…', { key: 'cidade' }); const ok = await MundoGrande.leva(id, ids, p[0], p[1]); UI.toast(ok ? 'O grupo chegou: ' + nome + '.' : 'Não deu para levar o grupo agora. Tente de novo.', { key: 'cidade' }); }

  async function criar() {
    const cx = h('div', { class: 'cdd-anda', id: 'cdd-anda' }, h('b', {}, 'Construindo a cidade…'), h('span', {}, 'Só o começo é feito agora. O resto nasce quando o grupo andar.'), h('div', { class: 'cdd-tr' }, h('i', {}))); raiz.append(cx);
    try {
      const p = JSON.parse(JSON.stringify(P)); p.n = p.n || 'Cidade'; p.vs = []; const tom = (typeof TONES !== 'undefined' && TONES.find(t => t.id === hora)) || { id: 'dia', light: 'claro' }, sc = await MundoGrande.cria({ id: idNovo, nome: p.n, NX: p.W, NY: p.H, cx: p.ini % p.W, cy: (p.ini / p.W) | 0, s: p.seed, f: { k: 'cidade', p }, base: { tone: tom.id, light: tom.light }, passo: u => { cx.querySelector('i').style.width = Math.round(u * 100) + '%'; } });
      Store.S.scenes[sc.id].fog.dynamic = true; Store.S.scenes[sc.id].fog.explored = true; Persist.scene(sc.id); if (!idNovo) try { localStorage.removeItem(CH); } catch (e) { /* segue */ } idNovo = null; fecha(); UI.switchScene(sc.id); const c = await MundoGrande.chegada(sc, p.ini % p.W, (p.ini / p.W) | 0), s = Store.scene(); if (s && s.id === sc.id) Render.centerOn((c[0] - s.gm.x0 * s.gm.P) * s.cell, (c[1] - s.gm.y0 * s.gm.Q) * s.cell); UI.toast('A cidade está pronta. Ponha os tokens dos jogadores no mapa.', { key: 'cidade' });
    } catch (e) { console.error(e); cx.remove(); UI.toast('Não deu para fazer a cidade. Tente de novo.'); }
  }

  /* ---- o Mapa da cidade: o que o grupo já conhece (para todos) ---- */
  const publicoDe = sc => (!sc ? null : sc.cm || (sc.gm && sc.gm.f && sc.gm.f.k === 'cidade' && sc.gm.f.p.vs.length ? B.publico(sc.gm.f.p, sc.gm.f.p.vs[sc.gm.f.p.vs.length - 1]) : null));
  const temMapa = sc => !!publicoDe(sc);
  function mapa() {
    const sc = Store.scene(), m = publicoDe(sc); if (!m) return; const cv = h('canvas', { class: 'cdd-mj', 'aria-label': 'O mapa da cidade' }), sabe = new Set(m.b.map((k, i) => (k ? i : -1)).filter(i => i >= 0)); B.desenha(cv, m, { escuro: 1 });
    const nomes = [...sabe].filter((i, n, l) => l.findIndex(j => m.no[j] === m.no[i]) === n), at = (i, d) => ({ left: ((i % m.W) + 0.5) / m.W * 100 + '%', top: (((i / m.W) | 0) + (d || 0.5)) / m.H * 100 + '%' });
    UI.modal({ title: m.n || 'A cidade', cls: 'cdd-mapa-modal', body: h('div', { class: 'cdd-cx' }, h('div', { class: 'cdd-mapa', style: { aspectRatio: cv.width + ' / ' + cv.height, '--r': cv.width / cv.height, maxWidth: m.W * 300 + 'px' } }, cv, h('div', { class: 'cdd-pinos' }, nomes.map(i => h('span', { class: 'cdd-nb', style: at(i, 0.16) }, m.no[i])), m.eu != null ? h('span', { class: 'cdd-eu g', style: at(m.eu), title: 'O grupo' }) : null))), actions: [{ label: 'Fechar', kind: 'primary' }] });
  }
  return { abrir, nova, mapa, temMapa, _p: () => P };
})();
