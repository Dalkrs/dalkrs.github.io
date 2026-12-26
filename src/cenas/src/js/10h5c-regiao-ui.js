/* ---------------------------------------------------------------
   10h5c. PLANEJAR A REGIÃO (lote 489) — a janela em que o mestre monta a mini campanha: começar (de onde, o tamanho, quem
   monta), montar (os lugares, os grupos, os chefes, os caminhos e os biomas no quadro) e criar. O plano em montagem fica
   guardado neste navegador até virar cena; depois, mora na própria cena (sc.plano), e só o mestre recebe.
   --------------------------------------------------------------- */
const RegiaoUI = (() => {
  const Q = RegiaoGen.Q, LUG = RegiaoGen.LUGARES;
  const GRU = { band: ['Bandidos', '🗡', 1, 'Humanoide'], bicho: ['Feras', '🐗', 1, 'Fera'], mortos: ['Mortos-vivos', '💀', 1, 'Morto-vivo'], culto: ['Cultistas', '🕯', 1, 'Humanoide'], patr: ['Patrulha', '🛡', 0], viaj: ['Viajantes', '👥', 0], meu: ['Um grupo meu', '👣', 1] };
  const COISA = { bau: ['Baú escondido', '📦'], npc: ['Uma pessoa', '💬'], pista: ['Pista', '📜'], perigo: ['Perigo', '⚠'], surp: ['Surpresa', '🔮'] };
  const QUER = [['ronda', 'Rondar por perto'], ['caca', 'Caçar os jogadores'], ['foge', 'Evitar os jogadores'], ['fica', 'Ficar parado'], ['busca', 'Ir de lugar em lugar']];
  const GAT = [['chegar', 'Quando chegarem na parte dele'], ['lugar', 'Quando acharem um lugar'], ['tempo', 'Depois de um tempo'], ['mandar', 'Só quando eu mandar']];
  const PER = [[0, 'Fácil'], [1, 'Médio'], [2, 'Difícil']], VIDA = [120, 250, 500], VIAS = [['trilha', 'Trilha'], ['estrada', 'Estrada'], ['rio', 'Rio'], ['riacho', 'Riacho']];
  const CORB = { floresta: '#3d6b3a', campo: '#7ea254', deserto: '#d8b36a', montanha: '#857f78', pantano: '#4a5a38', enxofre: '#a79a3c', neve: '#dfe8f0', selva: '#2c5a34', corrompida: '#5b3f66', lava: '#5a2f2a', cristais: '#8fb8cc', savana: '#b8a452', costa: '#86b27a', tundra: '#9aa79a', manguezal: '#3f6650', cogumelos: '#6d4f7c', sal: '#d9d4c8', geleira: '#b9dcea' };
  const nomeBio = b => (Biomas.BIO[b] ? Biomas.BIO[b].n : b), info = p => (p.t === 'l' ? (p.k === 'cena' ? ['Uma cena minha', '🎬'] : LUG[p.k]) : p.t === 'c' ? ['Chefe secreto', '👹'] : p.t === 'x' ? COISA[p.k] : GRU[p.k]) || ['Surpresa', '🔮'];
  const novoPlano = () => ({ v: 1, n: 5, Q, seed: 1 + Math.floor(Math.random() * 2147480000), ox: 0, oy: 0, bio: [], seca: false, pura: false, ps: [], li: [], ri: [], ac: [], tempo: 0, ini: null, nevoa: true, de: 'cena', como: 'auto', tema: 'culto', mist: true, prox: 1, nome: '' });
  const CH = 'tinycats:regiao-rascunho';
  let P = null, vivo = null, raiz = null, tela = 1, sel = null, modo = 'mover', liga = null, arma = null, hist = [], dica = '', viaT = 'trilha', bioT = 'campo', risco = null, fundo = null, pronta = null, abaP = 'l', filtro = '';
  const guardaRasc = () => { if (!vivo) try { localStorage.setItem(CH, JSON.stringify(P)); } catch (e) { /* cheio: fica só na janela */ } };
  const mudou = () => { pronta = null; fundo = null; guardaRasc(); };
  const passo = () => { hist.push(JSON.stringify(P)); if (hist.length > 50) hist.shift(); };
  const xy = b => [b % P.n, (b / P.n) | 0], dist = (a, b) => { const [p, q] = xy(a), [r, s] = xy(b); return Math.abs(p - r) + Math.abs(q - s); };
  const achar = id => P.ps.find(p => p.id === id), novoId = () => P.prox++;
  const origem = () => { const sc = Store.scene(); return P.de === 'cena' && sc && PixelMapa.valido(sc.px) ? sc : null; };
  let hexDado = null;

  /* ---- o "Monte para mim" ---- */
  function biomaInicial() { if (P.de === 'hex' && hexDado && Biomas.BIO[hexDado]) return hexDado; const o = origem(); if (o) try { const b = Emenda.biomaDaBorda(o.px, 'l').id; if (Biomas.BIO[b]) return b; } catch (e) { /* segue */ } return P.como === 'auto' ? RegiaoTemas[P.tema].b[0] : 'floresta'; }
  function espalhaBiomas(lista) {
    const n = P.n, b0 = biomaInicial(); P.bio = Array(n * n).fill(b0); if (!P.mist) return;
    const outros = [...new Set((lista || RegiaoTemas[P.tema].b).filter(b => b !== b0 && Biomas.BIO[b]))];
    for (const b of outros) for (let v = 0; v < (n > 5 ? 2 : 1); v++) { const cx = Math.random() < 0.5 ? 0 : n - 1, cy = Math.floor(Math.random() * n), R = n * (0.28 + Math.random() * 0.2), virar = Math.random() < 0.5; for (let k = 0; k < n * n; k++) { const [x, y] = xy(k), [a, c] = virar ? [y, x] : [x, y]; if (Math.hypot(a - cx, c - cy) < R && k !== P.ini) P.bio[k] = b; } }
  }
  function monte() {
    passo(); const T = RegiaoTemas[P.tema], n = P.n, pr = P.ps.filter(p => p.tr); P.nome = T.n; P.seed = 1 + Math.floor(Math.random() * 2147480000);
    P.ini = P.de === 'cena' && origem() ? n * (n >> 1) + (n >> 1) : n * (n >> 1); espalhaBiomas();
    const usado = new Set([P.ini, ...pr.filter(p => p.t === 'l').map(p => p.b)]), livre = [...Array(n * n).keys()].filter(b => !usado.has(b)).sort(() => Math.random() - 0.5), novos = [], meta = (n >> 1) + 1;
    const o = origem(); if (o) { const mx = Math.ceil((o.cols / Q - 1) / 2), my = Math.ceil((o.rows / Q - 1) / 2), [a, b] = xy(P.ini); for (let k = livre.length - 1; k >= 0; k--) { const [x, y] = xy(livre[k]); if (Math.abs(x - a) <= mx && Math.abs(y - b) <= my) livre.splice(k, 1); } }
    T.l.slice(0, n === 3 ? 3 : 4).forEach(([k, no, se], i) => { if (pr.some(p => p.no === no)) return; if (!i) livre.sort((a, b) => Math.min(dist(b, P.ini), meta) - Math.min(dist(a, P.ini), meta) || Math.random() - 0.5); const j = livre.findIndex(b => novos.every(p => dist(p.b, b) > (n > 3 ? 1 : 0))); const b = livre.splice(Math.max(0, j), 1)[0]; if (b == null) return; novos.push({ id: novoId(), t: 'l', k, no, se, pe: i ? 1 : 2, b }); livre.sort(() => Math.random() - 0.5); });
    const lug = pr.filter(p => p.t === 'l').concat(novos), fim = novos[0] || lug[0], solto = () => { const l = [...Array(n * n).keys()].filter(b => dist(b, P.ini) > 1); return l[Math.floor(Math.random() * l.length)]; };
    for (const [k, no, q, qt] of T.g) if (!pr.some(p => p.no === no)) novos.push({ id: novoId(), t: 'g', k, no, se: '', pe: GRU[k][2], b: q === 'fica' && lug.length ? lug[Math.floor(Math.random() * lug.length)].b : solto(), q, qt });
    if (T.c && fim && !pr.some(p => p.t === 'c')) novos.push({ id: novoId(), t: 'c', k: 'chefe', no: T.c[0], se: T.c[2], pe: 2, vida: VIDA[2], b: fim.b, g: T.c[1], gv: T.c[1] === 'tempo' ? 4 : T.c[1] === 'lugar' ? fim.id : 0 });
    P.ps = pr.concat(novos); const ordem = P.ps.filter(p => p.t === 'l').sort((a, b) => dist(a.b, P.ini) - dist(b.b, P.ini)); P.li = []; let ant = 'ini'; ordem.forEach((p, i) => { const de = i && dist(ordem[i - 1].b, p.b) > dist(P.ini, p.b) + 1 ? 'ini' : ant; P.li.push([de, p.id, i === 0 ? 'estrada' : 'trilha']); ant = p.id; });
    P.ri = []; if (T.rio) { const S = n * Q, dei = Math.random() < 0.5, l = S * (0.2 + Math.random() * 0.6), pts = [0, 1, 2, 3, 4].map(i => [l + (Math.random() - 0.5) * Q * 1.3, -1 + (S + 2) * i / 4]); P.ri.push({ t: 'rio', pts: pts.map(([a, b]) => (dei ? [b, a] : [a, b]).map(v => Math.round(v * 10) / 10)) }); }
    P.ac = T.a.map(a => a.slice()); sel = null; mudou(); pinta();
  }

  /* ---- a janela ---- */
  function abrir(o) {
    o = o || {}; const sc = Store.scene(); if (!isGM()) return;
    vivo = o.vivo ? sc : null; hist = []; sel = null; modo = 'mover'; liga = null; arma = null; dica = ''; pronta = null; fundo = null; filtro = ''; abaP = 'l';
    if (vivo) { P = JSON.parse(JSON.stringify(sc.plano)); tela = 2; if (o.sel) sel = o.sel; }
    else { let r = null; try { r = JSON.parse(localStorage.getItem(CH)); } catch (e) { r = null; } P = Object.assign(novoPlano(), r && r.v === 1 && !o.hex ? r : null); hexDado = o.hex ? (Biomas.BIO[o.hex] ? o.hex : 'campo') : null; if (hexDado) P.de = 'hex'; else if (P.de === 'hex') P.de = 'cena'; if (!origem() && P.de === 'cena') P.de = 'livre'; tela = r && !o.hex && P.ps.length ? 2 : 1; if (tela === 2) dica = 'O plano que você estava montando.'; }
    raiz = h('div', { class: 'rgp', id: 'rgp' }); UI.modal({ title: vivo ? 'O plano da região' : 'Planejar a região', cls: 'rgp-modal', body: raiz, onCancel: () => { raiz = null; } }); pinta();
  }
  const vivaJanela = () => raiz && document.body.contains(raiz);
  function pinta() { if (!vivaJanela()) return; raiz.replaceChildren(tela === 1 ? comeco() : quadro()); if (tela === 2) desenhaFundo(); }
  const bt = (txt, fn, o) => h('button', Object.assign({ type: 'button', class: 'rgp-b' + (o && o.p ? ' p' : '') + (o && o.on ? ' on' : '') + (o && o.s ? ' s' : ''), onclick: fn }, o && o.id ? { id: o.id } : null, o && o.dis ? { disabled: true } : null, o && o.on != null ? { 'aria-pressed': String(!!o.on) } : null), txt);
  const seg = (v, ops, fn) => h('div', { class: 'rgp-seg' }, ops.map(([k, t]) => bt(t, () => fn(k), { on: v === k })));
  const cartoes = (v, ops, fn, cls) => h('div', { class: 'rgp-ops ' + (cls || '') }, ops.map(([k, t, d]) => h('button', { type: 'button', class: 'rgp-c' + (v === k ? ' on' : ''), 'data-k': String(k), 'aria-pressed': String(v === k), onclick: () => fn(k) }, h('b', {}, t), d ? h('small', {}, d) : null)));

  function comeco() {
    const o = Store.scene(), temCena = o && PixelMapa.valido(o.px), S = P.n * Q, cabe = !temCena || (o.cols <= S - 8 && o.rows <= S - 8), poe = (k, v) => { P[k] = v; mudou(); pinta(); };
    if (!temCena && P.de === 'cena') P.de = 'livre';
    return h('div', { class: 'rgp-1' },
      h('h3', {}, 'De onde começa?'), cartoes(P.de, [temCena ? ['cena', 'Desta cena', cabe ? `"${o.name}" fica no meio, e o mapa cresce em volta` : 'Ela é grande: escolha um tamanho maior'] : null, hexDado ? ['hex', 'Do hexágono do Mapa-múndi', 'Começa em ' + nomeBio(hexDado).toLowerCase()] : null, ['livre', 'De um mapa novo', 'Os jogadores chegam pela borda']].filter(Boolean), v => poe('de', v)),
      h('h3', {}, 'Qual o tamanho?'), cartoes(P.n, [[3, 'Pequena', '3 × 3, uma sessão'], [5, 'Média', '5 × 5, o padrão'], [7, 'Grande', '7 × 7, várias sessões']], v => { P.n = v; P.ps = []; P.li = []; P.ri = []; P.bio = []; mudou(); pinta(); }),
      h('h3', {}, 'Quem monta?'), cartoes(P.como, [['auto', 'Monte para mim', 'O site propõe, você muda o que quiser'], ['vazio', 'Começo vazio', 'Você põe cada coisa']], v => poe('como', v)),
      P.como === 'auto' ? [h('h3', {}, 'Sobre o que é a história?'), cartoes(P.tema, Object.entries(RegiaoTemas).map(([k, t]) => [k, t.n, t.d]), v => poe('tema', v), 'tres')] : null,
      h('div', { class: 'rgp-pe' }, P.ps.length ? bt('Voltar ao plano que eu tinha', () => { tela = 2; pinta(); }) : null, bt('Abrir o plano', () => { if (P.de === 'cena' && !cabe) { UI.toast('Esta cena não cabe nesse tamanho. Escolha um maior.'); return; } hist = []; if (P.como === 'auto') { P.ps = []; monte(); hist = []; dica = 'Esta é a proposta. Arraste o que quiser mudar.'; } else { P.ps = []; P.li = []; P.ri = []; P.ac = []; P.nome = 'Região nova'; P.ini = P.de === 'cena' ? P.n * (P.n >> 1) + (P.n >> 1) : P.n * (P.n >> 1); P.bio = Array(P.n * P.n).fill(biomaInicial()); mudou(); dica = 'Arraste um lugar ou um grupo para o mapa.'; } tela = 2; pinta(); }, { p: true, id: 'rgp-vai' })));
  }

  const paleta = () => (abaP === 'l' ? Object.entries(LUG).map(([k, d]) => ['l', k, d[0], d[1]]).concat([['l', 'cena', 'Uma cena minha', '🎬']]) : abaP === 'g' ? Object.entries(GRU).map(([k, d]) => ['g', k, d[0], d[1]]).concat([['c', 'chefe', 'Chefe secreto', '👹']]) : Object.entries(COISA).map(([k, d]) => ['x', k, d[0], d[1]]));
  function quadro() {
    const n = P.n, fixo = !!vivo, l = filtro.trim().toLowerCase();
    const abas = h('div', { class: 'rgp-seg abas' }, [['l', 'Lugares'], ['g', 'Grupos'], ['x', 'Outros']].map(([k, t]) => bt(t, () => { abaP = k; filtro = ''; pinta(); }, { on: abaP === k, s: true })));
    const itens = h('div', { class: 'rgp-itens' }, paleta().filter(i => !l || i[2].toLowerCase().includes(l)).map(([t, k, nome, ic]) => h('button', { type: 'button', class: 'rgp-i' + (arma && arma.k === k ? ' on' : ''), 'data-k': k, onpointerdown: e => arrasta(e, { t, k, ic }, null), onclick: e => { if (e.detail === 0) armar(t, k); } }, h('span', { class: 'rgp-ic' }, ic), nome)));
    const pal = h('div', { class: 'rgp-pal' }, abas, itens);
    const ferr = [['mover', 'Mover'], ...(fixo ? [] : [['ligar', 'Ligar lugares'], ['riscar', 'Riscar caminho'], ['bioma', 'Pintar bioma']])].map(([k, t]) => bt(t, () => { modo = k; liga = null; arma = null; dica = { mover: '', ligar: 'Clique num lugar e depois no outro.', riscar: 'Escolha o tipo e risque no mapa, segurando o botão.', bioma: 'Escolha o bioma e pinte as partes do mapa.' }[k]; pinta(); }, { on: modo === k, s: true, id: 'rgp-m-' + k }));
    const barra = h('div', { class: 'rgp-bar' }, fixo ? null : bt('Monte para mim', () => { P.como = 'auto'; dica = 'Outra proposta. O que estava travado ficou.'; monte(); }, { p: true, s: true, id: 'rgp-monte' }), ferr, bt('Desfazer', () => { const v = hist.pop(); if (v) { P = JSON.parse(v); sel = null; mudou(); pinta(); } }, { s: true, dis: !hist.length, id: 'rgp-desf' }));
    const extra = modo === 'riscar' || modo === 'ligar' ? h('div', { class: 'rgp-bar' }, VIAS.slice(0, modo === 'ligar' ? 2 : 4).map(([k, t]) => bt(t, () => { viaT = k; pinta(); }, { on: viaT === k, s: true }))) : modo === 'bioma' ? h('div', { class: 'rgp-bar bio' }, Biomas.LISTA.map(b => h('button', { type: 'button', class: 'rgp-bio' + (bioT === b.id ? ' on' : ''), 'data-b': b.id, 'aria-pressed': String(bioT === b.id), onclick: () => { bioT = b.id; pinta(); } }, h('i', { style: { background: CORB[b.id] || '#777' } }), b.n))) : null;
    const cv = h('canvas', { width: n * Q * 3, height: n * Q * 3, 'aria-hidden': 'true' }), grade = h('div', { class: 'rgp-grade', style: { gridTemplate: `repeat(${n},1fr)/repeat(${n},1fr)` } }, [...Array(n * n).keys()].map(b => h('button', { type: 'button', class: 'rgp-bl', 'data-b': b, 'aria-label': `Parte ${b % n + 1}, ${((b / n) | 0) + 1}: ${nomeBio(P.bio[b])}`, onclick: () => { if (arma) poe(arma.t, arma.k, b); else if (modo === 'mover') { sel = null; pinta(); } } })));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 ${n * Q} ${n * Q}`); svg.innerHTML = linhas();
    const mapa = h('div', { class: 'rgp-mapa n' + n + ' m-' + modo, id: 'rgp-mapa' }, cv, grade, svg, pinos()); mapa.addEventListener('pointerdown', e => noMapa(e, mapa, svg));
    const falta = fixo ? null : h('div', { class: 'rgp-acao' }, bt('Começar de novo', () => { tela = 1; pinta(); }, { s: true }), bt('Ver o mapa', () => gerar(false), { s: true, id: 'rgp-ver' }), bt('Criar a região', () => gerar(true), { p: true, s: true, id: 'rgp-criar' }));
    return h('div', { class: 'rgp-2' }, pal, h('div', { class: 'rgp-meio' }, barra, extra, h('div', { class: 'rgp-cx' }, mapa), h('div', { class: 'rgp-dica', role: 'status', id: 'rgp-dica' }, dica)), h('div', { class: 'rgp-lado', id: 'rgp-lado' }, lado(), fixo ? h('div', { class: 'rgp-acao' }, bt('Guardar', guardar, { p: true, s: true, id: 'rgp-guarda' })) : falta));
  }
  const pt = id => { const F = P.fo && P.fo[id]; if (F && vivo) return [F[0] - (P.ox || 0), F[1] - (P.oy || 0)]; const b = id === 'ini' ? P.ini : (achar(id) || {}).b; return b == null ? null : RegiaoGen.centro(P, b); };
  const linhas = () => { const cor = { rio: '#6cb7ea', riacho: '#6cb7ea', estrada: '#e8c178', trilha: '#e8c178' }, z = P.n / 5, d = (p, t) => `<path d="${p}" fill="none" stroke="#14100a" stroke-width="${(t === 'estrada' || t === 'rio' ? 3.6 : 2.6) * z}"/><path d="${p}" fill="none" stroke="${cor[t]}" stroke-width="${(t === 'estrada' || t === 'rio' ? 2.2 : 1.3) * z}" ${t === 'trilha' ? `stroke-dasharray="${3 * z} ${2.4 * z}"` : ''}/>`; return vivo ? '' : pronta && !risco ? '' : (P.ri || []).map(r => d('M' + RegiaoGen.alisa(r.pts).map(p => p.join(' ')).join('L'), r.t)).join('') + P.li.map(([a, b, t]) => { const p = pt(a), q = pt(b); return p && q ? d(`M${p.join(' ')}L${q.join(' ')}`, t || 'trilha') : ''; }).join('') + (risco ? d('M' + risco.map(p => p.join(' ')).join('L'), viaT) : ''); };
  function pinos() {
    const n = P.n, S = n * Q, c = {}, um = (p, cls, x, y) => { const id = p === 'ini' ? 'ini' : p.id, no = p === 'ini' ? 'Chegada' : p.no; return h('button', { type: 'button', class: 'rgp-pin ' + cls + (sel === id || liga === id ? ' sel' : ''), 'data-id': id, style: { left: x + '%', top: y + '%' }, 'aria-label': no, onpointerdown: e => { e.stopPropagation(); arrasta(e, null, p); }, onclick: e => { if (e.detail === 0) toca(p); } }, h('span', { class: 'rgp-ic' }, p === 'ini' ? '📍' : info(p)[1]), h('span', { class: 'rgp-nm' + (x < 15 ? ' e' : x > 85 ? ' d' : '') }, no)); };
    const l = P.ps.map(p => { const [bx, by] = xy(p.b); if (p.t === 'l') { const [x, y] = pt(p.id); return um(p, 'l', x / S * 100, y / S * 100 - 8 / n); } const i = c[p.b] = (c[p.b] == null ? -1 : c[p.b]) + 1; return um(p, p.t + (p.t === 'g' && !(p.pe > 0) ? ' paz' : ''), (bx + 0.19 + (i % 3) * 0.31) * 100 / n, (by + 0.84 - Math.floor(i / 3) * 0.3) * 100 / n); });
    if (P.ini != null) { const [x, y] = xy(P.ini); l.push(um('ini', 'ini', (x + 0.5) * 100 / n, (y + (P.ps.some(p => p.t === 'l' && p.b === P.ini) ? 0.14 : 0.42)) * 100 / n)); } return l;
  }
  const armar = (t, k) => { arma = arma && arma.k === k ? null : { t, k }; modo = 'mover'; dica = arma ? 'Agora clique na parte do mapa.' : ''; pinta(); };
  const parteEm = e => { const m = raiz.querySelector('#rgp-mapa'); if (!m) return null; const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; return x >= 0 && y >= 0 && x < 1 && y < 1 ? Math.floor(y * P.n) * P.n + Math.floor(x * P.n) : null; };
  function arrasta(e, novo, p) {
    if (e.button) return; if (p && modo === 'bioma') return; e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; let f = null;
    const mv = v => { if (!f && Math.hypot(v.clientX - x0, v.clientY - y0) < 7) return; if (!f) { f = h('div', { class: 'rgp-fant' }, novo ? novo.ic : p === 'ini' ? '📍' : info(p)[1]); document.body.append(f); } f.style.left = v.clientX + 'px'; f.style.top = v.clientY + 'px'; const b = parteEm(v); raiz.querySelectorAll('.rgp-bl').forEach(q => q.classList.toggle('alvo', +q.dataset.b === b)); };
    const fim = v => { removeEventListener('pointermove', mv); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); if (f) f.remove(); if (!vivaJanela() || v.type !== 'pointerup') return; if (f) { const b = parteEm(v); if (b == null) return pinta(); if (novo) poe(novo.t, novo.k, b); else leva(p, b); } else if (novo) armar(novo.t, novo.k); else toca(p); };
    addEventListener('pointermove', mv); addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
  }
  const preso = p => vivo && p !== 'ini' && p.t === 'l' && P.fo && P.fo[p.id];
  function toca(p) {
    const id = p === 'ini' ? 'ini' : p.id; if (modo === 'ligar') { if (p !== 'ini' && p.t !== 'l') { dica = 'O caminho liga lugares.'; return pinta(); } if (vivo) { dica = 'O mapa já foi feito: use o pincel das Cenas para novas estradas.'; return pinta(); } if (liga == null) { liga = id; dica = 'Agora clique no outro lugar.'; } else if (liga !== id) { passo(); const i = P.li.findIndex(([a, b]) => (a === liga && b === id) || (a === id && b === liga)); if (i < 0) P.li.push([liga, id, viaT === 'estrada' ? 'estrada' : 'trilha']); else P.li.splice(i, 1); dica = i < 0 ? 'Ligados.' : 'Caminho tirado.'; liga = null; mudou(); } else liga = null; return pinta(); }
    sel = id; pinta();
  }
  function leva(p, b) { if (preso(p) || (vivo && p === 'ini')) { dica = 'Este lugar já está no mapa. Os grupos e os chefes você pode mover.'; return pinta(); } if (p !== 'ini' && p.t === 'l' && P.ps.some(q => q !== p && q.t === 'l' && q.b === b)) { dica = 'Já tem um lugar aí. Cabe um por parte.'; return pinta(); } passo(); if (p === 'ini') P.ini = b; else p.b = b; dica = ''; if (p === 'ini' || p.t === 'l') mudou(); else guardaRasc(); pinta(); }
  function poe(t, k, b) {
    if (t === 'l' && P.ps.some(q => q.t === 'l' && q.b === b)) { dica = 'Já tem um lugar aí. Cabe um por parte.'; return pinta(); }
    passo(); const p = { id: novoId(), t, k, no: info({ t, k })[0], se: '', pe: 1, b }; if (t === 'g') Object.assign(p, { q: 'ronda', qt: 4, pe: GRU[k][2] }); if (t === 'c') Object.assign(p, { pe: 2, vida: VIDA[2], g: 'chegar', gv: 0 }); if (t === 'l' && k === 'cena') { const l = minhas(); if (!l.length) { hist.pop(); dica = 'Nenhuma outra cena em pixel que caiba (até 60 quadrados).'; arma = null; return pinta(); } p.cena = l[0].id; p.no = l[0].name; }
    P.ps.push(p); sel = p.id; arma = null; dica = ''; if (t === 'l') mudou(); else guardaRasc(); pinta();
  }
  const minhas = () => Store.S.order.map(id => Store.S.scenes[id]).filter(s => s && s.id !== Store.S.current && PixelMapa.valido(s.px) && s.cols <= 60 && s.rows <= 60 && !s.plano && (typeof Nuvem === 'undefined' || !Nuvem.naVista || Nuvem.naVista(s.id)));
  function noMapa(e, mapa, svg) {
    if (e.button || (modo !== 'riscar' && modo !== 'bioma')) return; e.preventDefault(); const S = P.n * Q, r = mapa.getBoundingClientRect(), em = v => [clamp((v.clientX - r.left) / r.width * S, -1, S + 1), clamp((v.clientY - r.top) / r.height * S, -1, S + 1)].map(z => Math.round(z * 10) / 10);
    passo(); let mexeu = false; if (modo === 'riscar') risco = [em(e)]; const pint = v => { const b = parteEm(v); if (b != null && P.bio[b] !== bioT) { P.bio[b] = bioT; mexeu = true; fundo = null; desenhaFundo(); } }; if (modo === 'bioma') pint(e);
    const mv = v => { if (modo === 'bioma') return pint(v); const p = em(v), u = risco[risco.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) > 2.5) { risco.push(p); svg.innerHTML = linhas(); } };
    const fim = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); if (modo === 'riscar') { const l = risco; risco = null; if (l.length > 2) { const m = 5, n = l.length - 1, est = p => p.map(v => (v < m ? -1 : v > S - m ? S + 1 : v)); l[0] = est(l[0]); l[n] = est(l[n]); P.ri.push({ t: viaT, pts: l }); mexeu = true; } else dica = 'Risque segurando o botão do mouse.'; } if (mexeu) mudou(); else hist.pop(); pinta(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
  }
  // o fundo do quadro: o mapa de verdade, quando já foi feito; antes, um rascunho com a cor de cada bioma
  function desenhaFundo() {
    const cv = raiz && raiz.querySelector('#rgp-mapa canvas'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width; g.imageSmoothingEnabled = true;
    const real = vivo || pronta; if (real) { const im = PixelMapa.canvasDe(real); if (im) { const k = im.width / real.cols; g.drawImage(im, (P.ox || 0) * k, (P.oy || 0) * k, P.n * Q * k, P.n * Q * k, 0, 0, W, W); return; } }
    if (!fundo) { fundo = document.createElement('canvas'); const N = P.n * Q * 2; fundo.width = fundo.height = N; const f = fundo.getContext('2d'), im = f.createImageData(N, N), D = RegiaoGen.dono(P), nz = RegiaoGen.ruido(P.seed + 9), cor = {}; for (const b in CORB) cor[b] = [1, 3, 5].map(i => parseInt(CORB[b].slice(i, i + 2), 16)); const MATA = { floresta: 0.5, selva: 0.62, pantano: 0.4, campo: 0.2, savana: 0.14, costa: 0.2, manguezal: 0.45, cogumelos: 0.4, neve: 0.22, montanha: 0.16, corrompida: 0.25, tundra: 0.1 };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const b = P.bio[D(x / 2, y / 2)], c = cor[b] || [90, 120, 80], v = 0.86 + nz(x / 9, y / 9) * 0.22 + (nz(x * 1.7, y * 1.7) - 0.5) * 0.1, m = nz(x / 5 + 40, y / 5) < (MATA[b] || 0) && nz(x / 1.6, y / 1.6 + 9) < 0.55 ? 0.72 : 1, i = (y * N + x) * 4; im.data[i] = c[0] * v * m; im.data[i + 1] = c[1] * v * m; im.data[i + 2] = c[2] * v * m; im.data[i + 3] = 255; } f.putImageData(im, 0, 0); }
    g.imageSmoothingEnabled = false; g.drawImage(fundo, 0, 0, W, W); const o = origem(); if (o && P.ini != null) { try { const im = PixelMapa.canvasDe(o), [X, Y] = RegiaoGen.centro(P, P.ini), S = P.n * Q, x = clamp(X, o.cols / 2, S - o.cols / 2) - o.cols / 2, y = clamp(Y, o.rows / 2, S - o.rows / 2) - o.rows / 2; if (im) g.drawImage(im, x * 3, y * 3, o.cols * 3, o.rows * 3); } catch (e) { /* sem a miniatura */ } }
  }

  /* ---- o painel do lado ---- */
  const campo = (t, el) => h('label', { class: 'rgp-f' }, h('span', {}, t), el);
  function lado() {
    const p = achar(sel); if (!p) return resumo(); const mu = (k, v) => { passo(); p[k] = v; guardaRasc(); pinta(); }, tx = (k, ph, area) => h(area ? 'textarea' : 'input', { class: 'in' + (area ? ' area' : ''), id: 'rgp-' + k, placeholder: ph || '', maxlength: area ? 600 : 60, rows: area ? 3 : null, value: p[k] || '', 'data-enter': 'proprio', onchange: e => mu(k, e.target.value) });
    const sel2 = (v, ops, fn, id) => { const s = h('select', { class: 'in', id, onchange: e => fn(e.target.value) }, ops.map(([k, t]) => h('option', { value: k, selected: String(v) === String(k) ? true : null }, t))); return s; };
    const best = () => { const l = typeof Fichas !== 'undefined' && Fichas.listaBest ? Fichas.listaBest().sort((a, b) => a.nome.localeCompare(b.nome)) : []; return l.length ? campo('Do Bestiário', sel2(p.best || '', [['', 'Não ligar']].concat(l.map(e => [e.id, e.nome])), v => mu('best', v || undefined), 'rgp-best')) : null; };
    const lugares = P.ps.filter(q => q.t === 'l'), noMapa_ = preso(p);
    return h('div', { class: 'rgp-det' }, h('div', { class: 'rgp-tit' }, h('span', { class: 'rgp-ic' }, info(p)[1]), h('h3', {}, p.no || info(p)[0])), campo('Nome', tx('no', info(p)[0])),
      p.t === 'l' && !noMapa_ ? campo('O que é', sel2(p.k, Object.entries(LUG).map(([k, d]) => [k, d[0]]).concat([['cena', 'Uma cena minha']]), v => { passo(); p.k = v; if (v === 'cena' && !p.cena) { const m = minhas(); if (m.length) p.cena = m[0].id; else p.k = 'ruina'; } mudou(); pinta(); }, 'rgp-k')) : null,
      p.k === 'cena' && !noMapa_ ? campo('Qual cena', sel2(p.cena, minhas().map(s => [s.id, s.name]), v => { passo(); p.cena = v; p.no = (Store.S.scenes[v] || {}).name || p.no; mudou(); pinta(); }, 'rgp-cena')) : null,
      p.t === 'g' && p.k === 'meu' ? null : null, campo('Perigo', seg(p.pe, PER, v => { passo(); p.pe = v; if (p.t === 'c') p.vida = VIDA[v]; guardaRasc(); pinta(); })),
      p.t === 'g' ? [campo('O que eles querem?', sel2(p.q, QUER, v => mu('q', v), 'rgp-q')), campo('Quantos são?', seg(p.qt, [1, 2, 3, 4, 6, 8, 12].map(v => [v, String(v)]), v => mu('qt', v))), best()] : null,
      p.t === 'c' ? [campo('Quando aparece?', sel2(p.g, GAT, v => { passo(); p.g = v; p.gv = v === 'tempo' ? 3 : v === 'lugar' ? (lugares[0] || {}).id || 0 : 0; guardaRasc(); pinta(); }, 'rgp-g')), p.g === 'tempo' ? campo('Depois de quantos tempos?', seg(p.gv, [1, 2, 3, 4, 6].map(v => [v, String(v)]), v => mu('gv', v))) : p.g === 'lugar' ? campo('Qual lugar?', sel2(p.gv, lugares.map(q => [q.id, q.no]), v => mu('gv', +v), 'rgp-gv')) : null, campo('Vida', h('input', { class: 'in', type: 'number', min: 1, max: 99999, id: 'rgp-vida', value: p.vida, 'data-enter': 'proprio', onchange: e => mu('vida', clamp(Math.round(+e.target.value) || VIDA[p.pe], 1, 99999)) })), best()] : null,
      campo(p.t === 'x' && p.k === 'pista' ? 'O que a pista diz (só você vê)' : 'Segredo (só você vê)', tx('se', 'Não sei ainda', true)),
      h('div', { class: 'rgp-bar' }, vivo ? null : bt(p.tr ? '🔒 Travado' : '🔓 Travar', () => mu('tr', p.tr ? undefined : 1), { on: !!p.tr, s: true }), noMapa_ ? null : bt('Tirar do mapa', () => { passo(); P.ps = P.ps.filter(q => q !== p); P.li = P.li.filter(l => l[0] !== p.id && l[1] !== p.id); sel = null; if (p.t === 'l') mudou(); else guardaRasc(); pinta(); }, { s: true }), bt('Fechar', () => { sel = null; pinta(); }, { s: true })), vivo ? null : h('p', { class: 'rgp-n' }, 'Travado não muda quando você usa “Monte para mim” de novo.'));
  }
  function resumo() {
    const poeAc = () => { const a = raiz.querySelector('#rgp-se-ac').value.trim(), b = raiz.querySelector('#rgp-en-ac').value.trim(); if (!a || !b) { UI.toast('Escreva o “se” e o “então”.'); return; } passo(); P.ac.push([a.slice(0, 160), b.slice(0, 160)]); guardaRasc(); pinta(); }, lig = (k, t, d) => h('button', { type: 'button', class: 'rgp-lig' + (P[k] ? ' on' : ''), id: 'rgp-o-' + k, 'aria-pressed': String(!!P[k]), onclick: () => { passo(); P[k] = !P[k]; if (k === 'nevoa') guardaRasc(); else mudou(); pinta(); } }, h('i', {}), h('span', {}, t, d ? h('small', {}, d) : null));
    return h('div', { class: 'rgp-det' }, campo('Nome da região', h('input', { class: 'in', id: 'rgp-nome', maxlength: 60, value: P.nome || '', 'data-enter': 'proprio', onchange: e => { passo(); P.nome = e.target.value; guardaRasc(); } })),
      vivo ? null : h('details', { class: 'rgp-dt', open: !!P._ab, ontoggle: e => { P._ab = e.target.open; } }, h('summary', {}, 'Como o mapa é feito'), lig('nevoa', 'Revelar aos poucos', 'O mapa aparece onde os jogadores passam'), lig('seca', 'Biomas com corte seco', 'Desligado: um bioma entra no outro'), lig('pura', 'Biomas puros', 'Sem manchas do bioma vizinho'), lig('mist', 'Misturar biomas na proposta', 'O “Monte para mim” usa vários')),
      !vivo && P.ri.length ? h('details', { class: 'rgp-dt' }, h('summary', {}, `Caminhos riscados (${P.ri.length})`), P.ri.map((r, i) => h('div', { class: 'rgp-ac' }, (VIAS.find(v => v[0] === r.t) || ['', 'Caminho'])[1], ' ', bt('Tirar', () => { passo(); P.ri.splice(i, 1); mudou(); pinta(); }, { s: true })))) : null,
      h('h3', {}, 'Se acontecer, então…'), P.ac.map((a, i) => h('div', { class: 'rgp-ac' }, h('b', {}, 'Se '), a[0], ', ', h('b', {}, 'então '), a[1], '. ', bt('Tirar', () => { passo(); P.ac.splice(i, 1); guardaRasc(); pinta(); }, { s: true }))),
      h('div', { class: 'rgp-ac novo' }, h('input', { class: 'in', id: 'rgp-se-ac', placeholder: 'Se… (demorarem 2 tempos)', 'aria-label': 'Se', 'data-enter': 'proprio' }), h('input', { class: 'in', id: 'rgp-en-ac', placeholder: 'Então… (os bandidos acham o templo)', 'aria-label': 'Então', 'data-enter': 'proprio' }), bt('Pôr na lista', poeAc, { s: true })));
  }

  /* ---- gerar ---- */
  async function gerar(criar) {
    if (pronta && !criar) { pinta(); return; } const cx = h('div', { class: 'rgp-anda' }, h('b', {}, 'Desenhando o mapa…'), h('span', {}, ''), h('div', { class: 'rgp-tr' }, h('i', {}))); raiz.append(cx); const meu = P;
    let sc = pronta; try { if (!sc) { const pl = JSON.parse(JSON.stringify(P)); sc = await RegiaoGen.monta(pl, (P.nome || 'Região').slice(0, 60), (t, u) => { cx.children[1].textContent = t; cx.querySelector('i').style.width = Math.round(u * 100) + '%'; }, origem(), (origem() || {}).tone); meu.fo = pl.fo; } } catch (e) { console.error(e); sc = null; }
    if (!vivaJanela()) return; cx.remove(); if (!sc) { UI.toast('Não deu para fazer este mapa. Tente “Monte para mim” de novo.'); return; } pronta = sc; if (!criar) { dica = 'Este é o mapa. Mudou algo? Clique em “Ver o mapa” de novo.'; pinta(); return; }
    const o = origem(); sc = JSON.parse(JSON.stringify(sc)); sc.id = uid('sc'); sc.name = (P.nome || 'Região').slice(0, 60); const pl = JSON.parse(JSON.stringify(P)); for (const k of ['de', 'como', 'tema', 'mist', '_ab']) delete pl[k]; pl.vi = []; sc.plano = pl;
    if (P.nevoa) { sc.fog = Object.assign({}, sc.fog, { manual: true }); sc.fogOps = [{ id: uid('fg'), m: 'h', k: 'all' }]; } else sc.fogOps = [];
    if (o) for (const k of ['light', 'weather', 'grid', 'perms']) if (o[k]) sc[k] = JSON.parse(JSON.stringify(o[k]));
    normalizeScene(sc); Store.addScene(sc); Persist.scene(sc.id); Persist.meta(); try { localStorage.removeItem(CH); } catch (e) { /* segue */ } UI.closeModal(); raiz = null; UI.switchScene(sc.id); RegiaoViva.comeca(true);
  }
  // o plano de uma região já criada: guarda o que mudou; o lugar novo entra no mapa
  async function guardar() {
    const sc = vivo; if (!sc || Store.scene() !== sc) return; const novos = P.ps.filter(p => p.t === 'l' && !(P.fo && P.fo[p.id])); let cp = null; const cx = h('div', { class: 'rgp-anda' }, h('b', {}, 'Guardando…')); raiz.append(cx);
    delete P._ab; for (const p of novos) { const base = cp || JSON.parse(JSON.stringify(sc)); base.plano = P; const r = await RegiaoGen.acrescenta(base, P, p); if (r) { cp = r; P.fo = r.plano.fo; } }
    // o que já estava no mapa (os grupos à vista) continua com o que o jogo mudou enquanto a janela estava aberta
    const ag = sc.plano; for (const k of ['tempo', 'vi', 'ox', 'oy']) P[k] = ag[k]; for (const p of P.ps) { const q = ag.ps.find(z => z.id === p.id); if (q) for (const k of ['on', 'vis', 'gd', 'ok']) if (q[k] !== undefined) p[k] = q[k]; else delete p[k]; }
    if (cp) { cp.plano = P; Gerador.aplicarPronto(sc, cp); UI.toast(novos.length > 1 ? 'Os lugares novos entraram no mapa.' : 'O lugar novo entrou no mapa.', { action: 'Desfazer', run: () => { Gerador.desfazerContinuar(sc); UI.refresh(); } }); Vision.invalidate(); } else Store.remoteIn(sc.id, [{ t: 'scn', p: { plano: JSON.parse(JSON.stringify(P)) } }]);
    UI.closeModal(); raiz = null; vivo = null; UI.refresh(); RegiaoViva.logo();
  }
  return { abrir, info, GRU, COISA, _p: () => P, _monte: monte };
})();
