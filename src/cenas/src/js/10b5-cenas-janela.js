/* ---------------------------------------------------------------
   10b5. A JANELA DAS CENAS (lote 560) — no lugar do menu comprido: as cenas com a miniatura, separadas sozinhas, sem ninguém pôr
   em pasta. Quatro abas: Agora (a que está no ar e as abertas por último), Lugares, Encontros e Guardadas (soltas e paradas há mais
   de 14 dias; abrir uma delas a traz de volta). Nada disto muda a cena: a aba é uma conta, feita na hora, com o nome, a data e as
   pastas. Só a escolha à mão fica guardada, no índice do mestre (pastas.aba: cena → { t: 'l' | 'e' | 'g', em }).
   As miniaturas são feitas uma a uma, só quando aparecem, fora da tela, e ficam neste aparelho: não vão para o banco.
   --------------------------------------------------------------- */
const CenasJanela = (() => {
  const DIA = 86400000, PRAZO = 14 * DIA, S = Store.S, K = () => UI.listaKit;
  const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ENC = /^(encontro|abordagem|emboscada|combate|batalha|luta|briga|duelo|arena|a arena|chefe|boss)(?![a-z])/, PASTA_ENC = /(encontro|combate|batalha|luta|arena|chefe|boss)/;

  /* ---- quando cada cena foi aberta neste aparelho ---- */
  const CHAVE = 'tinycats:cenas:abertas';
  let abertas = {};
  try {
    const a = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (a && typeof a === 'object' && !Array.isArray(a)) abertas = a;
    else { const l = JSON.parse(localStorage.getItem('tinycats:cenas:recentes') || '[]'); if (Array.isArray(l)) l.forEach((id, i) => { if (typeof id === 'string') abertas[id] = Date.now() - (i + 1) * 60000; }); }
  } catch (e) { abertas = {}; }
  let ultima = null;
  Store.on('scene', id => {
    const k = id || S.current;
    if (!k || !S.scenes[k] || k === ultima) return;
    ultima = k; abertas[k] = Date.now();
    const ids = Object.keys(abertas); if (ids.length > 500) for (const x of ids.sort((a, b) => abertas[a] - abertas[b]).slice(0, ids.length - 400)) delete abertas[x];
    try { localStorage.setItem(CHAVE, JSON.stringify(abertas)); } catch (e) { /* vale só nesta visita */ }
  });
  const usada = id => Math.max(Number(abertas[id]) || 0, Nuvem.mudouEm(id));      // a última vez que se abriu ou se mexeu (0: não se sabe)

  /* ---- que lugar é ---- */
  const BASES = { '#6b675e': 'montanha', '#a8673f': 'cânion', '#3e4a33': 'pântano', '#2f4f2a': 'selva', '#8a7030': 'pântano de enxofre', '#463c4e': 'terra corrompida', '#2c2624': 'vulcão', '#555f6c': 'campo de cristal', '#1d4a6b': 'mar', '#8a8648': 'savana', '#8c9384': 'tundra', '#4b5b40': 'campo', '#3a4a32': 'floresta', '#c9a86a': 'deserto', '#dfe6ec': 'neve', '#4a4a36': 'mangue', '#4a4058': 'campo de cogumelos', '#e8e2dc': 'deserto de sal', '#c8dcea': 'geleira' };
  const DE = { g: 'campo', j: 'campo', t: 'campo', e: 'campo', F: 'campo', r: 'cidade', R: 'cidade', p: 'cidade', P: 'cidade', c: 'cais', a: 'água', A: 'deserto', n: 'neve', I: 'neve', k: 'montanha', G: 'montanha', l: 'pântano', b: 'pântano', w: 'interior', X: 'interior', H: 'interior', D: 'interior', C: 'subterrâneo', K: 'subterrâneo', E: 'subterrâneo', L: 'vulcão', x: 'vulcão', S: 'savana', z: 'tundra', y: 'pântano de enxofre', u: 'terra corrompida', Q: 'campo de cristal', O: 'base magitec', f: 'ruínas', q: 'ruínas', d: 'ruínas', Y: 'deserto' };
  const memo = new WeakMap();
  function trechos(c, fn) { const re = /([^0-9])([0-9]*)/g; let m; while ((m = re.exec(c))) fn(m[1], m[2] ? +m[2] : 1); }
  // nos andares lado a lado (a mansão com o porão e o andar de cima numa cena só), o que vale é o térreo: { x0, x1, y0, y1 } em quadrados
  function terreo(sc) { const l = Array.isArray(sc.andaresJ) ? sc.andaresJ : [], a = l.length > 1 ? l.find(x => x.n === 0) : null; return a ? { x0: a.x0, x1: a.x1, y0: a.y0 || 0, y1: a.y1 || sc.rows } : null; }
  function contarLugar(sc, px) {
    if (Number(sc.nivel) < 0) return 'subterrâneo';
    if (!px) return sc.comodos ? 'interior' : BASES[String(sc.bgColor || '').toLowerCase()] || '';
    const n = {}, T = terreo(sc), qq = px.q || 2, w = px.W * qq; let tot = 0, i = 0;
    const soma = (d, q) => { if (d && q > 0) { n[d] = (n[d] || 0) + q; tot += q; } };
    trechos(px.c, (k, q) => {
      const d = DE[k]; if (!T) { soma(d, q); return; }
      for (let a = i, f = i + q; a < f;) { const y = (a / w) | 0, b = Math.min(f, (y + 1) * w); if (y >= T.y0 * qq && y < T.y1 * qq) soma(d, Math.min(b - y * w, T.x1 * qq) - Math.max(a - y * w, T.x0 * qq)); a = b; }
      i += q;
    });
    if (!tot) return '';
    let casas = 0, mata = 0; for (const o of px.o) { if (T && !(o[1] >= T.x0 && o[1] < T.x1 && o[2] >= T.y0 && o[2] < T.y1)) continue; if (o[0] === 'h' || o[0] === 'b') casas++; else if (o[0] === 'T') mata += Math.PI * (o[3] || 0.9) ** 2; }
    // se há um bom pedaço a céu aberto, é ele que diz o lugar (o casarão com o porão ao lado continua sendo no campo)
    const dentro = (n.interior || 0) + (n['subterrâneo'] || 0), ks = Object.keys(n).filter(k => tot - dentro < tot * 0.15 || (k !== 'interior' && k !== 'subterrâneo'));
    const melhor = ks.reduce((a, b) => (n[b] > n[a] ? b : a)), area = T ? (T.x1 - T.x0) * (T.y1 - T.y0) : px.W * px.H;
    if (casas > 7 && melhor !== 'subterrâneo') return 'cidade';
    return melhor === 'campo' && mata > area * 0.12 ? 'floresta' : melhor;
  }
  function lugarDe(sc) {
    const px = sc.px && PixelMapa.valido(sc.px) ? sc.px : null, k = (px ? px.c.length + ':' + px.o.length + ':' + (px.n || 0) : sc.bgColor) + ':' + sc.nivel + ':' + !!sc.comodos;
    const m = memo.get(sc); if (m && m.k === k) return m.v;
    let v = ''; try { v = contarLugar(sc, px); } catch (e) { v = ''; }
    memo.set(sc, { k, v }); return v;
  }
  const dd = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return z(d.getDate()) + '/' + z(d.getMonth() + 1) + (d.getFullYear() !== new Date().getFullYear() ? '/' + d.getFullYear() : ''); };
  function dataDe(t) {
    if (!t) return '';
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    return t >= +hoje ? 'hoje' : t >= +hoje - DIA ? 'ontem' : dd(t);
  }
  const campanhaDe = id => { if (!Nuvem.comCampanhas()) return ''; const cs = Nuvem.campanhasDaCena(id); return cs.length ? cs.map(c => K().nomeDaCampanha(c)).join(' e ') : 'todas as campanhas'; };

  /* ---- o nome da cena nova: com a data, e sem repetir um que já existe ---- */
  function nomeNovo(base, sempre) {
    base = String(base || 'Cena').trim().slice(0, 46);
    const ha = new Set(S.order.map(id => S.scenes[id] && plano(S.scenes[id].name))), d = ', ' + dd(Date.now());
    if (!sempre && !ha.has(plano(base))) return base;
    let n = base + d; for (let i = 2; ha.has(plano(n)) && i < 99; i++) n = base + d + ' (' + i + ')';
    return n;
  }

  /* ---- em que aba cada uma fica ----
     O que se separa é a família inteira (a cidade com as casas) e o prédio inteiro (os andares): fica na aba da cena de fora, e a
     data é a da mais recente de todas. */
  const TODAS = '*', campanhaDaVez = () => (Nuvem.comCampanhas() && Nuvem.campanha()) || TODAS;
  // (lote 561) o filtro: uma campanha (as cenas dela e as de todas as campanhas), ou TODAS
  const passa = (id, f) => { if (f === TODAS || !Nuvem.comCampanhas()) return true; const cs = Nuvem.campanhasDaCena(id); return !cs.length || cs.includes(f); };
  function separar(filtro) {
    if (!filtro) filtro = campanhaDaVez();
    const { familiasVistas, pastasP, pastaDaCena } = K(), P = pastasP(), manual = P.aba || {}, agora = Date.now(), ar = new Set(Nuvem.andaresNoAr()), mundo = Nuvem.noMundo();
    if (Nuvem.noAr()) ar.add(Nuvem.noAr());
    const vis = S.order.filter(id => S.scenes[id] && passa(id, filtro)), F = familiasVistas(vis), feitos = new Set(), grupos = [];
    for (const id of F.raizes) {
      if (feitos.has(id)) continue;
      const lig = new Set(Nuvem.ligadas(id, filtro !== campanhaDaVez())), pr = F.raizes.filter(x => !feitos.has(x) && (x === id || lig.has(x))); pr.forEach(x => feitos.add(x));
      pr.sort((a, b) => Andares.nivelDe(a) - Andares.nivelDe(b));
      const base = pr.length < 2 ? id : pr.find(x => Andares.nivelDe(x) >= 0) || pr[0], todas = pr.flatMap(x => [x, ...F.dentro(x)]);
      const m = pr.map(x => manual[x]).filter(Boolean).sort((a, b) => b.em - a.em)[0], pasta = pr.map(pastaDaCena).find(Boolean) || null, nomeP = pasta ? plano(K().nomeDaPasta(pasta)) : '';
      let uso = todas.reduce((a, x) => Math.max(a, usada(x)), 0);
      let t = m && m.t !== 'g' ? m.t : ENC.test(plano(S.scenes[base].name)) || PASTA_ENC.test(nomeP) ? 'e' : 'l';
      if (m && m.t !== 'g') uso = Math.max(uso, m.em);
      const noAr = todas.some(x => ar.has(x)), viva = noAr || pasta || todas.some(x => mundo[x]);
      if (!noAr && m && m.t === 'g' ? uso <= m.em : !viva && uso && agora - uso > PRAZO) t = 'g';
      grupos.push({ id: base, pr, todas, uso, t, pasta, manual: m ? m.t : null });
    }
    grupos.sort((a, b) => b.uso - a.uso || S.order.indexOf(b.id) - S.order.indexOf(a.id));
    return { vis, F, grupos, mundo };
  }
  // a escolha à mão: 'l', 'e', 'g', ou null (volta ao automático). Vale para o grupo inteiro
  function mover(ids, t, texto) { const em = Date.now(); return K().mudarPastas(p => { p.aba = Object.assign({}, p.aba); for (const id of ids) { if (t) p.aba[id] = { t, em }; else delete p.aba[id]; } }, texto); }
  // a cena que o gerador de encontros fez já nasce marcada: o mestre pode trocar o nome à vontade
  const marcarEncontro = id => { if (S.scenes[id]) mover([id], 'e', ''); };

  /* ================= as miniaturas ================= */
  const MW = 300, MH = 190, prontas = new Map(), banco = makeDB('tinycats-cenas-mini');
  let bancoOk = null, fila = [], ocupado = false, ajudante = null, semAjudante = false, folga = 0;
  const assina = sc => { const px = sc.px; return px ? ['p2', px.src || '', px.W, px.H, px.n || 0, String(px.c || '').length, (px.o || []).length, px.est || '', sc.tone || ''].join(':') : 'i1:' + ((sc.bg && sc.bg.asset) || sc.bgColor); };
  const COR = { g: '#4f7a38', j: '#5b8a40', t: '#7a5c3c', e: '#8f7048', F: '#8a7a3a', r: '#7d7a78', R: '#8c8986', p: '#a39a8c', P: '#948c80', c: '#8a6a48', a: '#2f6f9f', m: '#77756f', A: '#cdb078', n: '#dfe8f0', I: '#a9d4e8', k: '#77747a', G: '#8d8a84', K: '#34313a', E: '#5a5660', l: '#5d4c36', b: '#41513a', w: '#8a5f38', X: '#b9b4aa', H: '#94683e', D: '#d6d2cc', C: '#4a474e', L: '#e0662a', x: '#35302e', S: '#a39a52', z: '#8c9384', y: '#a08a34', u: '#54465c', Q: '#7fa6c0', O: '#6f8494', f: '#8a8272', q: '#6a7a8a', d: '#6e6862', Y: '#e6e0d2', V: '#0d0f14' };
  // o mapa grande demais para desenhar inteiro: as cores do chão, as casas e as árvores
  function resumido(px) {
    const q = px.q || 2, w = px.W * q, hh = px.H * q, c = h('canvas', { width: w, height: hh }), g = c.getContext('2d'), im = g.createImageData(w, hh), D = new Uint32Array(im.data.buffer), C32 = {}; let i = 0;
    for (const k in COR) C32[k] = (255 << 24 | parseInt(COR[k].slice(5, 7), 16) << 16 | parseInt(COR[k].slice(3, 5), 16) << 8 | parseInt(COR[k].slice(1, 3), 16)) >>> 0;
    trechos(px.c, (k, n) => { D.fill(C32[k] || 0, i, Math.min(D.length, i + n)); i += n; }); g.putImageData(im, 0, 0);
    for (const o of px.o) { if ((o[0] === 'h' || o[0] === 'b') && o[4] > 0 && o[5] > 0) { g.save(); g.translate(o[1] * q, o[2] * q); g.rotate(o[3] * Math.PI / 180); g.fillStyle = '#8a4a34'; g.fillRect(-o[4] * q / 2, -o[5] * q / 2, o[4] * q, o[5] * q); g.restore(); } else if (o[0] === 'T') { g.fillStyle = '#2f5a34'; g.beginPath(); g.arc(o[1] * q, o[2] * q, (o[3] || 0.9) * q, 0, 7); g.fill(); } }
    return c;
  }
  function peloAjudante(px) {
    return new Promise(res => {
      const src = document.documentElement.dataset.desenho;
      if (semAjudante || !src || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { res(null); return; }
      try { if (!ajudante) ajudante = new Worker(src); } catch (e) { semAjudante = true; res(null); return; }
      let fim = false; const acaba = v => { if (fim) return; fim = true; clearTimeout(t); res(v); }, cai = () => { semAjudante = true; if (ajudante) ajudante.terminate(); ajudante = null; acaba(null); }, t = setTimeout(cai, 20000);
      ajudante.onerror = cai; ajudante.onmessage = ev => acaba(ev.data && ev.data.bm ? ev.data.bm : null);
      try { ajudante.postMessage({ n: 1, px }); } catch (e) { acaba(null); }
    });
  }
  const carregar = url => new Promise(res => { const im = new Image(); im.decoding = 'async'; if (/^https?:/.test(url)) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
  async function fonteDe(sc) {
    const px = sc.px ? PixelMapa.planoDe(sc) : null; let fonte = null;
    if (sc.px && !px) return undefined;      // (o plano que mora num arquivo ainda está chegando: fica para a próxima)
    if (px) {
      const area = px.W * px.H;
      if (area <= 12000) fonte = await peloAjudante(Object.assign({}, px, sc.tone ? { hora: sc.tone } : null));
      if (!fonte && area <= 1500) try { fonte = PixelMapa.desenhar(px); } catch (e) { fonte = null; }
      if (!fonte) fonte = resumido(px);
    } else if (sc.bg && sc.bg.asset && S.assets[sc.bg.asset]) fonte = await carregar(S.assets[sc.bg.asset].url);
    return fonte;
  }
  async function fazer(sc) {
    const fonte = await fonteDe(sc); if (fonte === undefined) return null; const c = h('canvas', { width: MW, height: MH }); encaixar(c, fonte, sc);
    try { return c.toDataURL('image/webp', 0.8); } catch (e) { return null; }
  }
  const por = (el, url) => { if (el.isConnected && url) el.style.backgroundImage = 'url(' + url + ')'; };
  function pedir(el, id) {
    const sc = S.scenes[id]; if (!sc) return;
    const p = prontas.get(id); if (p && p.a === assina(sc)) { por(el, p.u); return; }
    if (p) por(el, p.u); else rascunho(el, sc);
    fila = fila.filter(x => x.el.isConnected && x.id !== id); fila.push({ el, id }); andar();
  }
  // o rascunho, na hora: só as cores do chão. O desenho de verdade entra por cima quando fica pronto
  const rascunhos = new Map();
  function rascunho(el, sc) {
    const px = sc.px ? PixelMapa.planoDe(sc) : null; if (!px) return;
    const a = assina(sc), r = rascunhos.get(sc.id); let u = r && r.a === a ? r.u : null;
    if (!u) try { const c = h('canvas', { width: MW / 2, height: MH / 2 }); encaixar(c, resumido(px), sc); u = c.toDataURL('image/webp', 0.7); rascunhos.set(sc.id, { a, u }); } catch (e) { return; }
    por(el, u);
  }
  function encaixar(c, fonte, sc) {
    const g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = sc.bgColor || '#1f2431'; g.fillRect(0, 0, W, H); if (!fonte) return;
    const T = terreo(sc), fw = fonte.naturalWidth || fonte.width, fa = fonte.naturalHeight || fonte.height, ex = fw / sc.cols, ey = fa / sc.rows, R = T ? [T.x0 * ex, T.y0 * ey, (T.x1 - T.x0) * ex, (T.y1 - T.y0) * ey] : [0, 0, fw, fa], w = R[2], a = R[3], k = Math.max(w / a, a / w) > 2.4 ? Math.min(W / w, H / a) * 1.25 : Math.max(W / w, H / a);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(fonte, ...R, (W - w * k) / 2, (H - a * k) / 2, w * k, a * k); if (fonte.close) fonte.close();
  }
  async function andar() {
    if (ocupado) return; ocupado = true;
    try {
      if (bancoOk === null) { bancoOk = await banco.open(); if (bancoOk) for (const [id, v] of await banco.all()) if (v && v.u && !prontas.has(id)) prontas.set(id, v); }
      while (fila.length) {
        const { el, id } = fila.shift(), sc = S.scenes[id]; if (!el.isConnected || !sc) continue;
        const a = assina(sc), p = prontas.get(id); if (p && p.a === a) { por(el, p.u); continue; }
        const u = await fazer(sc); if (!u) continue;
        prontas.set(id, { a, u }); por(el, u); if (bancoOk) banco.write([[id, { a, u }]], []);
        await new Promise(r => setTimeout(r, 15));
      }
    } catch (e) { console.warn('A miniatura da cena não saiu.', e); } finally { ocupado = false; }
    clearTimeout(folga); folga = setTimeout(() => { if (!ocupado && ajudante) { ajudante.terminate(); ajudante = null; } }, 20000);
  }

  /* ================= a janela ================= */
  const ABAS = [['agora', 'Agora'], ['l', 'Lugares'], ['e', 'Encontros'], ['g', 'Guardadas']];
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  let aba = 'agora', q = '', filtro = TODAS, dentro = null;      // dentro: a cena de fora cujas cenas se está vendo
  function abrir() {
    aba = 'agora'; q = ''; dentro = null; filtro = campanhaDaVez();      // abre sempre na campanha em que a mesa está
    const busca = h('input', { type: 'search', id: 'cj-busca', class: 'in', placeholder: 'Procurar por nome, lugar, campanha ou personagem', 'aria-label': 'Procurar cena', autocomplete: 'off', 'data-enter': 'proprio', oninput: e => { q = e.target.value; pinta(); },
      onkeydown: e => { if (e.key === 'Enter') { const b = lista.querySelector('.cj-b'); if (b && q.trim()) { e.preventDefault(); b.click(); } } } });
    const bt = (id, ic, n, itens) => { const b = h('button', { type: 'button', class: 'btn', id, 'aria-haspopup': 'menu', onclick: () => K().anchorMenu(b, itens(), true) }, icon(ic, 16), h('span', { text: n }), icon('down', 13)); return b; };
    const opcoes = () => [...Nuvem.campanhas().map(c => [c.id, c.nome + (c.encerrada ? ' (encerrada)' : '') + (c.id === campanhaDaVez() ? ' (agora)' : '')]), [TODAS, 'Todas as campanhas']];
    const filtrar = v => { filtro = v; dentro = null; const s = document.getElementById('cj-camp'); if (s) s.value = v; pinta(); lista.scrollTop = 0; };
    const camp = Nuvem.comCampanhas() ? h('label', { class: 'cj-camp' }, h('span', { text: 'Campanha' }), h('select', { id: 'cj-camp', class: 'in', value: filtro, title: 'As cenas da campanha escolhida e as que servem para todas', onchange: e => filtrar(e.target.value) }, opcoes().map(([v, n]) => h('option', { value: v, text: n })))) : null;
    const abas = h('div', { class: 'cj-abas', role: 'tablist', 'aria-label': 'As cenas' }), lista = h('div', { class: 'cj-lista', id: 'cj-lista' });
    const olho = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(es => { for (const x of es) if (x.isIntersecting) { olho.unobserve(x.target); pedir(x.target, x.target.dataset.id); } }, { root: lista, rootMargin: '160px' });
    const ir = id => {
      UI.closeModal(); if (id === S.current) return;
      UI.switchScene(id);
      // a de outra campanha abre, mas quem joga agora não a vê: uma cópia resolve
      if (!passa(id, campanhaDaVez())) { const minha = K().nomeDaCampanha(campanhaDaVez()); UI.toast(`"${S.scenes[id].name}" é da campanha ${campanhaDe(id)}. Os jogadores de ${minha} não a veem.`, { action: 'Copiar para ' + minha, long: true, run: () => { if (S.current === id) K().duplicateScene(); } });  }
    };
    let D = null;

    function cartao(id, o) {
      o = o || {};
      const sc = S.scenes[id], ar = Nuvem.noAr() === id || Nuvem.andaresNoAr().includes(id), nm = D.mundo[id], g = o.g, n = g ? g.todas.length - 1 : D.F.dentro(id).length, predio = g && g.pr.length > 1;
      const linha = [lugarDe(sc), dataDe(g ? g.uso : usada(id)), campanhaDe(id)].filter(Boolean).join(' · '), onde = o.onde || '';
      const mini = h('span', { class: 'cj-m', data: { id }, style: { backgroundColor: sc.bgColor || '#1f2431' } }); if (olho) olho.observe(mini); else setTimeout(() => pedir(mini, id), 0);
      const mais = h('button', { type: 'button', class: 'ib cj-mais', title: 'Mudar de lugar', 'aria-label': 'Mudar de lugar: ' + sc.name, onclick: () => K().anchorMenu(mais, menuDoCartao(id, o.g), true) }, icon('more', 16));
      return h('div', { class: 'cj-c' + (id === S.current ? ' atual' : ''), data: { cena: id } },
        h('button', { type: 'button', class: 'cj-b', title: sc.name, onclick: () => ir(id) }, mini,
          ar || id === S.current || nm ? h('span', { class: 'cj-selos' }, ar ? h('span', { class: 'cj-selo ar', text: 'no ar' }) : null, id === S.current ? h('span', { class: 'cj-selo', text: 'aberta' }) : null, nm ? h('span', { class: 'cj-selo', title: 'No Mapa-múndi: ' + nm.join(', ') }, icon('globe', 12)) : null) : null,
          h('span', { class: 'cj-n', text: sc.name }), h('span', { class: 'cj-d', text: linha || 'sem data' }), onde ? h('span', { class: 'cj-d cj-onde', text: onde }) : null),
        o.g ? mais : null,
        n && !o.semDentro ? h('button', { type: 'button', class: 'cj-dentro', onclick: () => { dentro = id; pinta(); lista.scrollTop = 0; } }, icon(predio ? 'layers' : 'folder', 14), h('span', { text: predio ? 'Ver os ' + g.pr.length + ' andares' : n === 1 ? 'Ver a cena de dentro' : 'Ver as ' + n + ' de dentro' })) : null);
    }
    function menuDoCartao(id, g) {
      const nome = S.scenes[id].name, leva = (t, onde) => () => mover(g.pr, t, `"${nome}" foi para ${onde}.`);
      return [{ head: 'Onde esta cena aparece' }, g.t !== 'l' ? { label: 'Pôr em Lugares', icon: 'map', run: leva('l', 'Lugares') } : null, g.t !== 'e' ? { label: 'Pôr em Encontros', icon: 'shield', run: leva('e', 'Encontros') } : null, g.t !== 'g' ? { label: 'Guardar', icon: 'folder', run: leva('g', 'Guardadas') } : null,
        g.manual ? { label: 'Deixar o site escolher', icon: 'undo', run: () => mover(g.pr, null, `O site volta a escolher a aba de "${nome}".`) } : null];
    }
    const grade = (gs, f) => h('div', { class: 'cj-g' }, gs.map(f));
    const secao = (titulo, corpo, n) => h('section', { class: 'cj-s' }, h('h3', { class: 'cj-h' }, h('span', { text: titulo }), n ? h('span', { class: 'cj-q', text: String(n) }) : null), corpo);
    const vazio = t => h('p', { class: 'cj-vazio', text: t });

    const texto = (id, g) => { const sc = S.scenes[id]; return plano([sc.name, lugarDe(sc), campanhaDe(id), g && g.pasta ? K().nomeDaPasta(g.pasta) : '', ...new Set((sc.tokens || []).filter(x => !x.prop).map(x => x.name))].join(' ')); };
    function achadas() {
      const ps = plano(q.trim()).split(/\s+/).filter(Boolean), raiz = new Map(); for (const g of D.grupos) for (const id of g.todas) raiz.set(id, g);
      const out = D.vis.filter(id => { const t = texto(id, raiz.get(id)); return ps.every(p => t.includes(p)); });
      const noNome = id => (ps.every(p => plano(S.scenes[id].name).includes(p)) ? 0 : 1);      // quem tem a palavra no nome vem antes
      out.sort((a, b) => noNome(a) - noNome(b) || usada(b) - usada(a));
      const fora = filtro === TODAS ? 0 : S.order.filter(id => S.scenes[id] && !passa(id, filtro) && ps.every(p => texto(id, null).includes(p))).length;
      const mais = fora ? h('button', { type: 'button', class: 'btn small', id: 'cj-fora', onclick: () => filtrar(TODAS) }, icon('search', 14), h('span', { text: fora === 1 ? 'Ver mais 1 em outra campanha' : `Ver mais ${fora} em outras campanhas` })) : null;
      if (!out.length) return [vazio(`Nenhuma cena com "${q.trim()}"${fora ? ' nesta campanha' : ''}.`), mais];
      return [secao(out.length === 1 ? '1 cena achada' : out.length + ' cenas achadas', grade(out.slice(0, 60), id => { const g = raiz.get(id), m = D.F.maeVis(id); return cartao(id, { onde: m ? 'dentro de ' + S.scenes[m].name : g && g.t === 'g' ? 'em Guardadas' : g && g.pasta ? 'na pasta ' + K().nomeDaPasta(g.pasta) : '' }); })), out.length > 60 ? vazio('Mostrando as 60 primeiras. Escreva mais uma palavra para achar melhor.') : null, mais];
    }
    function agora() {
      const ar = Nuvem.noAr(), out = [], ja = new Set();
      const no = ar ? [ar, ...Nuvem.andaresNoAr().filter(x => x !== ar)].filter(x => S.scenes[x]) : [];
      if (no.length) { out.push(secao('Os jogadores estão vendo', grade(no, id => cartao(id, { semDentro: true })))); no.forEach(x => ja.add(x)); }
      const aqui = S.scenes[S.current] ? [S.current, ...D.F.filhas(S.current)].filter(x => !ja.has(x)) : [];
      if (aqui.length) { out.push(secao(aqui.length > 1 ? 'A cena aberta e o que há dentro dela' : 'A cena aberta', grade(aqui, id => cartao(id, { semDentro: id === S.current })))); aqui.forEach(x => ja.add(x)); }
      const rec = D.vis.filter(id => !ja.has(id) && usada(id)).sort((a, b) => usada(b) - usada(a)).slice(0, 12);
      if (rec.length) out.push(secao('Usadas por último', grade(rec, id => cartao(id, { onde: D.F.maeVis(id) ? 'dentro de ' + S.scenes[D.F.maeVis(id)].name : '' }))));
      return out.length ? out : [vazio('Ainda não há cenas. Use "Criar".')];
    }
    function deUmaAba(t) {
      // uma pasta aparece inteira numa aba só: a da maioria das cenas dela
      const ps = K().pastasP().lista, abaDaPasta = {};
      for (const p of ps) { const gs = D.grupos.filter(g => g.pasta === p.id && g.t !== 'g'); abaDaPasta[p.id] = gs.filter(g => g.t === 'e').length * 2 > gs.length ? 'e' : 'l'; }
      const gs = D.grupos.filter(g => (g.t === 'g' || !g.pasta ? g.t === t : abaDaPasta[g.pasta] === t)), f = g => cartao(g.id, { g }), out = [];
      if (t === 'g') {
        if (!gs.length) return { n: 0, els: () => [vazio('Nada guardado. Uma cena solta vem para cá sozinha depois de 14 dias sem uso.')] };
        const por = new Map(); for (const g of gs) { const d = new Date(g.uso || 0), k = g.uso ? MESES[d.getMonth()] + ' de ' + d.getFullYear() : 'Sem data'; if (!por.has(k)) por.set(k, []); por.get(k).push(g); }
        return { n: gs.length, els: () => [h('p', { class: 'cj-nota', text: 'Paradas há mais de 14 dias, ou guardadas à mão. Nada foi apagado: abrir uma cena a traz de volta.' }), ...[...por].map(([k, l]) => secao(k, grade(l, f), l.length))] };
      }
      const soltas = gs.filter(g => !g.pasta);
      return { n: gs.length, els: () => { for (const p of ps) { const l = gs.filter(g => g.pasta === p.id); if (l.length) out.push(secao('Pasta ' + p.nome, grade(l, f), l.length)); }
        if (soltas.length) { if (out.length) out.push(secao('Fora de pasta', grade(soltas, f), soltas.length)); else out.push(grade(soltas, f)); }
        return out.length ? out : [vazio(t === 'e' ? 'Nenhum encontro recente.' : 'Nenhum lugar recente.')]; } };
    }
    function pinta() {
      D = separar(filtro); if (dentro && !D.vis.includes(dentro)) dentro = null;
      const C = { l: deUmaAba('l'), e: deUmaAba('e'), g: deUmaAba('g') }, rola = lista.scrollTop;
      abas.replaceChildren(...ABAS.map(([k, n]) => h('button', { type: 'button', class: 'cj-aba' + (k === aba && !q.trim() ? ' on' : ''), role: 'tab', id: 'cj-aba-' + k, 'aria-selected': String(k === aba && !q.trim()), onclick: () => { aba = k; dentro = null; q = ''; busca.value = ''; pinta(); lista.scrollTop = 0; } }, h('span', { text: n }), C[k] ? h('span', { class: 'cj-q', text: String(C[k].n) }) : null)));
      if (olho) olho.disconnect();
      let els;
      if (q.trim()) els = achadas();
      else if (dentro) {
        const g = D.grupos.find(x => x.id === dentro && x.pr.length > 1), m = D.F.maeVis(dentro), l = g ? g.pr.slice().reverse() : D.F.filhas(dentro);
        els = [h('button', { type: 'button', class: 'btn small', id: 'cj-volta', onclick: () => { dentro = m; pinta(); lista.scrollTop = 0; } }, icon('left', 14), h('span', { text: m ? 'Voltar para ' + S.scenes[m].name : 'Voltar' })), secao(S.scenes[dentro].name, grade(g ? l : [dentro, ...l], id => cartao(id, { semDentro: id === dentro && !g })))];
      } else els = aba === 'agora' ? agora() : C[aba].els();
      lista.replaceChildren(...els.filter(Boolean)); lista.scrollTop = rola;
    }
    const corpo = h('div', { class: 'cj' }, h('div', { class: 'cj-topo' }, h('label', { class: 'cj-busca' }, icon('search', 15), busca), camp, bt('cj-criar', 'plus', 'Criar', () => K().itensCriar()), bt('cj-desta', 'map', 'Esta cena', () => K().itensDesta())), abas, lista);
    UI.modal({ title: 'Cenas', cls: 'cj-modal', body: corpo, actions: [{ label: 'Pastas…', keep: true, run: () => { K().organizarCenas(); } }, { label: 'Fechar' }] });
    pinta(); UI.kit.live(pinta);
  }
  // (lote 571) a mesma miniatura, num canvas de qualquer tamanho (a prévia do encontro)
  async function foto(sc, W, H2) { let f = null; if (sc.px && sc.px.vel) try { f = PixelMapa.canvasDe(sc); } catch (e) { f = null; } if (!f) f = await fonteDe(sc); const c = h('canvas', { width: W, height: H2 }); encaixar(c, f || null, sc); return c; }
  return { foto, abrir, separar, lugarDe, nomeNovo, marcarEncontro, mover, BASES, _abertas: () => abertas, _mini: () => ({ prontas: prontas.size, fila: fila.length, ocupado, semAjudante }) };
})();
