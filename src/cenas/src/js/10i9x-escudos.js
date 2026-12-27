/* ---------------------------------------------------------------
   10i9x. O GOLPE QUE BATE NO ESCUDO (lote 510; ideia do Dalmo, 27/12): o domo, a barreira e a muralha seguram o golpe na borda.
   · O escudo é um efeito do mapa (e.fx em DE_FABRICA, ou e.esc === 1; e.esc === 0 desliga). A vida é a de sempre (e.pv / e.pvm);
     e.rx = [[dx, dy, n]]: as rachaduras, onde cada batida pegou (a partir do meio dele) e o tamanho, de 1 a 5.
   · entre(a, b): o primeiro escudo que a linha encontra vindo de fora. Quem está dentro atira para fora à vontade.
   · bateu(o): o painel do mestre. Ele diz o dano da batida e escolhe: Segura, Reflete, Quebra ou Passa.
     o = { e, x, y, an, tp, c, el, nome, de, ids (quem ele salvou), gp (o blaster ligado), passa(ids, meia) }.
   · tp: 0 raio, 1 bola, 2 corte, 3 pancada, 4 tiro. O desenho: os sinais 'batida', 'escvolta' e 'escquebra' (GolpeEsp.manda).
   · Quem bloqueia com o corpo ou com um escudo na mão: a batida na frente dele, sem rachadura (noCorpo).
   --------------------------------------------------------------- */
const Escudos = (() => {
  const DE_FABRICA = /^(barreira|domo|espelho|cristais|muralhaNatu|pilarPedra|barricada|gaiola|muralhaOssos|muralhaSombras)$/, PEDRA = /^(cristais|muralhaNatu|pilarPedra|barricada|muralhaOssos|gaiola)$/, cx = document.createElement('canvas').getContext('2d');
  const eh = e => !!e && e.esc !== 0 && (e.esc === 1 || DE_FABRICA.test(e.fx)), nome = e => (FX.P[e.fx] || {}).n || 'Escudo', E = id => Store.get('effects', id), T = id => (id ? Store.get('tokens', id) : null);
  const maximo = e => (e.pvm > 0 ? e.pvm : (FX.P[e.fx] || {}).pv || 40), vida = e => (Number.isFinite(e.pv) ? Math.min(e.pv, maximo(e)) : maximo(e)), corE = e => { const c = e.cor || (FX.P[e.fx] || {}).edge; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#bfe3ff'; };
  const limpa = l => { l = (Array.isArray(l) ? l : []).filter(r => Array.isArray(r) && r.length >= 3 && r.every(v => typeof v === 'number' && isFinite(v))).slice(-12).map(r => [Math.round(r[0]), Math.round(r[1]), clamp(Math.round(r[2]), 1, 5)]); return l.length ? l : null; };

  /* ---------------- onde a linha encontra o escudo ---------------- */
  function entre(a, b, sem) {
    const sc = Store.scene(); if (!sc || !a || !b) return null; const c = sc.cell, l = sc.effects.filter(e => eh(e) && !(sem && sem.includes(e.id)) && !(e.gm && !isGM())); if (!l.length) return null;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), N = Math.max(1, Math.ceil(L / (c * 0.1))); let melhor = null;
    for (const e of l) { const g = FX.geom(e, sc), em = (x, y) => cx.isPointInPath(g.path, x, y); if (em(a[0], a[1])) continue; for (let i = 1; i <= N; i++) { const u = i / N; if (melhor && u >= melhor.u) break; if (em(a[0] + dx * u, a[1] + dy * u)) { melhor = { e, g, u, x: a[0] + dx * u, y: a[1] + dy * u, an: Math.atan2(dy, dx) }; break; } } }
    return melhor;
  }
  // quem, desta lista, está atrás de um escudo → [{ e, x, y, an, ids }]
  function protege(org, l) { const m = new Map(), sc = Store.scene(); if (!org) return []; for (const t of l) { const s = entre(org, tokC(t, sc).slice(0, 2)); if (!s) continue; const v = m.get(s.e.id); if (v) v.ids.push(t.id); else m.set(s.e.id, Object.assign(s, { ids: [t.id] })); } return [...m.values()]; }

  /* ---------------- o sinal ---------------- */
  function sinal(g, o, e, ex) { const G = FX.geom(e, Store.scene()), circ = /^(circ|anel)$/.test(e.k) || e.fx === 'domo'; GolpeEsp.manda(Object.assign({ g, a: '', c: o.c || '#5ab8ff', c2: corE(e), al: o.el || '', nm: circ ? 'circ' : 'linha', n: o.tp || 0, r: 1, ms: 1300, pts: [[o.x, o.y, o.an], [G.x, G.y, G.R]], bat: [[0, 'treme']] }, ex)); }
  const som = k => { try { Ataque.som(k); } catch (er) { /* sem som */ } };

  /* ---------------- o painel da batida ---------------- */
  let fila = [], caixa = null;
  function bateu(o) {
    if (!isGM() || !o || !E(o.e)) return; o = Object.assign({ tp: 0, ids: [], nome: 'O golpe', c: '#5ab8ff', t: Date.now(), cena: Store.S.current }, o);
    const j = fila.find(q => q.e === o.e && (o.gp ? q.gp === o.gp : Date.now() - q.t < 2500)); if (j) { j.ids = [...new Set(j.ids.concat(o.ids))]; if (o.passa) j.passa = o.passa; if (o.de) j.de = o.de; } else { fila.push(o); if (!o.semSinal) sinal('batida', o, E(o.e)); } if (fila.length > 6) fila.shift(); pintar();
  }
  const fecha = () => { fila.shift(); pintar(); };
  function pintar() {
    fila = fila.filter(o => o.cena === Store.S.current && E(o.e)); if (caixa) { caixa.remove(); caixa = null; } const o = fila[0]; if (!o || !isGM()) return; const e = E(o.e), m = maximo(e), v = vida(e); let n = o.n || 0, refl = false;
    const bt = (id, tx, d, f, k) => h('button', { type: 'button', id, class: 'chp-b' + (k ? ' ' + k : ''), onclick: f }, h('span', {}, h('b', { text: tx }), d ? h('small', { text: d }) : null)), corpo = h('div', { class: 'esc-corpo' });
    const nomes = o.ids.map(T).filter(Boolean).map(tokName), txt = nomes.length ? `Protege ${nomes.length > 3 ? nomes.length + ' pessoas' : nomes.join(' e ')}.` : '';
    const tinta = () => {
      const fica = Math.max(0, v - n), inp = h('input', { class: 'in num', id: 'esc-n', type: 'number', min: 0, max: 9999, value: n || '', placeholder: '0', 'aria-label': 'Dano no escudo', oninput: ev => { n = o.n = clamp(Math.round(Number(ev.target.value) || 0), 0, 9999); vivo(); } });
      corpo.replaceChildren(...(refl ? [h('p', { class: 'esc-q', text: 'O golpe volta em quem?' }), h('div', { class: 'esc-bts' }, T(o.de) ? bt('esc-dono', 'Em quem atirou', tokName(T(o.de)), () => reflete(o, T(o.de)), 'forte') : null, bt('esc-outro', 'Escolher no mapa…', 'Clique em quem leva', () => { const x = T(o.de) || Store.scene().tokens.find(t => !t.prop); if (!x) return; caixa.hidden = true; Ataque.mirar(x, { nome: 'O golpe volta', an: 'bala', org: [o.x, o.y] }, al => reflete(o, al)); }), bt('esc-volta', 'Voltar', '', () => { refl = false; tinta(); }, 'fraco'))] : [
        h('div', { class: 'esc-vida', 'aria-hidden': 'true' }, h('i', { id: 'esc-b0', style: { width: v / m * 100 + '%' } }), h('i', { id: 'esc-b1', style: { width: fica / m * 100 + '%' } })), h('p', { class: 'esc-pv', id: 'esc-pv' }),
        h('div', { class: 'esc-dano' }, h('span', { text: 'Dano no escudo' }), inp, ...[5, 10, 20].map(q => h('button', { type: 'button', class: 'chp-b mini', 'data-q': q, onclick: () => { n = o.n = Math.min(9999, n + q); inp.value = n; vivo(); } }, '+' + q)), h('button', { type: 'button', class: 'chp-b mini fraco', onclick: () => { n = o.n = 0; inp.value = ''; vivo(); } }, 'Zerar')),
        h('div', { class: 'esc-bts' }, bt('esc-segura', 'Segura', '', () => segura(o, n), 'forte'), bt('esc-reflete', 'Reflete…', 'O golpe volta', () => { refl = true; tinta(); }), bt('esc-quebra', 'Quebra', 'Estoura e o golpe passa mais fraco', () => quebra(o)), bt('esc-passa', 'Passa', 'Atravessa sem quebrar', () => passa(o)))]).filter(Boolean)); if (!refl) vivo();
    };
    const vivo = () => { const f = Math.max(0, v - n), q = id => corpo.querySelector('#' + id); q('esc-b1').style.width = f / m * 100 + '%'; q('esc-pv').textContent = n ? `Vida ${v} → ${f} de ${m}${f <= 0 ? ': quebra!' : ''}` : `Vida ${v} de ${m}`; const s = q('esc-segura'); s.querySelector('b').textContent = n && f <= 0 ? 'Quebra com o dano' : 'Segura'; const d = s.querySelector('small'); if (d) d.remove(); s.firstChild.append(h('small', { text: !n ? 'Sem dano, só o impacto' : f <= 0 ? 'A vida do escudo acabou' : 'Racha onde o golpe pegou' })); };
    caixa = h('div', { class: 'esc-pan', id: 'escPainel', role: 'dialog', 'aria-label': 'A batida no escudo' }, h('div', { class: 'esc-cab' }, h('b', { text: `${o.nome} bateu em: ${nome(e)}` }), h('button', { type: 'button', class: 'chp-b mini fraco', id: 'esc-x', title: 'Fechar sem mudar nada', 'aria-label': 'Fechar', onclick: fecha }, '×')), txt ? h('p', { class: 'esc-q', text: txt }) : null, corpo, fila.length > 1 ? h('small', { class: 'esc-q', text: `Depois deste, ${fila.length - 1 === 1 ? 'mais uma batida' : `mais ${fila.length - 1} batidas`}.` }) : null); tinta(); document.body.append(caixa);
    // do lado da tela em que o escudo não está
    const G = FX.geom(e, Store.scene()), V = App.view, st = document.getElementById('stage'), q = st ? st.getBoundingClientRect() : { left: 0 }, dir = q.left + (G.x + G.R - V.x) * V.z; if (window.innerWidth > 640 && dir < window.innerWidth - 420) { caixa.style.left = 'auto'; caixa.style.right = '12px'; }
  }

  /* ---------------- o que o mestre escolheu ---------------- */
  function segura(o, n) {
    const e = E(o.e); if (!e) return fecha(); const m = maximo(e), f = vida(e) - n; if (n > 0 && f <= 0) return quebra(o); if (n > 0) { const G = FX.geom(e, Store.scene()), k = clamp(Math.ceil(n / m * 7), 1, 5), dx = Math.round(o.x - G.x), dy = Math.round(o.y - G.y), l = (e.rx || []).slice(), c = Store.scene().cell, j = l.findIndex(r => Math.hypot(r[0] - dx, r[1] - dy) < c * 0.7); if (j >= 0) l[j] = [l[j][0], l[j][1], Math.min(5, l[j][2] + k)]; else l.push([dx, dy, k]); Store.tx('O escudo segura', () => Store.upd('effects', e.id, { pvm: m, pv: f, rx: limpa(l) })); }
    sinal('batida', o, e, { r: n > 0 ? 2 : 1, bat: [[0, 'treme']].concat(n > m * 0.3 ? [[90, 'treme']] : []) }); som('impacto'); fecha();
  }
  function depoisPassa(o) {      // o que vinha segue: o blaster ligado continua; os outros golpes levam quem estava atrás
    if (o.gp) return GolpeEsp.cena.passouEscudo(o.gp); const t = o.ids.map(T).filter(Boolean); if (t[0]) GolpeEsp.manda({ g: 'escvolta', a: '', c: o.c, al: o.el || '', n: o.tp, r: 0.6, ms: 700, pts: [[o.x, o.y]].concat([tokC(t[0], Store.scene()).slice(0, 2)]) }); if (o.passa && t.length) o.passa(t.map(k => k.id), true);
  }
  function quebra(o) { const e = E(o.e); if (!e) return fecha(); sinal('escquebra', o, e, { ms: 1500, bat: [[0, 'clarao'], [40, 'treme'], [200, 'treme']] }); som('critico'); Store.tx('O escudo quebra', () => Store.del('effects', e.id)); UI.toast(`${nome(e)} quebrou!`, { action: 'Desfazer', run: Tools.undo, long: true, key: 'escudo' }); fecha(); depoisPassa(o); }
  function passa(o) { const e = E(o.e); fecha(); if (o.gp && e) return GolpeEsp.cena.passouEscudo(o.gp, e.id); depoisPassa(o); }
  function reflete(o, al) {
    const e = E(o.e); fila = fila.filter(q => q !== o); pintar(); if (!e || !al) return; const [x, y] = tokC(al, Store.scene()); if (o.gp) GolpeEsp.cena.semEscudo(o.gp); sinal('batida', o, e, { r: 2 }); GolpeEsp.manda({ g: 'escvolta', a: '', c: o.c, al: o.el || '', n: o.tp, r: o.tp === 0 ? 1.4 : 1, ms: 1100, pts: [[o.x, o.y], [x, y]], bat: [[320, 'treme']] });
    setTimeout(() => GolpeEsp.leva(o.nome + ', de volta', '', o.dn || 3, [al], null, '', { passou: 1, org: [o.x, o.y] }), 500);
  }
  // o tiro (só o efeito, ou o confronto): vai até a borda e abre o painel → true se bateu
  const TPA = { bala: 4, flecha: 4, faca: 4, corte: 2, garra: 2, impacto: 3, estocada: 3 };
  function tiro(de, arma, alvo, passar) { const sc = Store.scene(), a = tokC(de, sc).slice(0, 2), b = [alvo.x + (alvo.size || 1) * sc.cell / 2, alvo.y + (alvo.size || 1) * sc.cell / 2], s = entre(a, b); if (!s) return false; const c = sc.cell; Ataque.soEfeito(de, arma, { x: s.x - c / 2, y: s.y - c / 2, size: 1 }, true); const dist = /^(bala|flecha|faca)$/.test(arma.an); setTimeout(() => bateu({ e: s.e.id, x: s.x, y: s.y, an: s.an, tp: TPA[arma.an] == null ? 1 : TPA[arma.an], c: '#ffe08a', el: arma.el || '', nome: arma.nome || 'O golpe', de: de.id, ids: alvo.id ? [alvo.id] : [], passa: passar || null }), dist ? 140 : 60); return true; }
  // quem bloqueia com o corpo ou o escudo na mão: a batida na frente dele, sem rachadura
  function noCorpo(t, de, c, tp, el) { const sc = Store.scene(), [X, Y] = tokC(t, sc), [a, b] = de ? tokC(de, sc) : [X + 1, Y], an = Math.atan2(Y - b, X - a), r = GolpeEsp.raio(t) * 1.05; GolpeEsp.manda({ g: 'batida', a: '', c: c || '#ffe08a', c2: '#e8eef8', al: el || '', nm: 'corpo', n: tp || 0, r: 1, ms: 900, pts: [[X - Math.cos(an) * r, Y - Math.sin(an) * r, an], [X, Y, r]], bat: [[0, 'treme']] }); som('impacto'); }

  /* ---------------- o desenho ---------------- */
  const EL = { FOGO: ['#ff8a3a', '#ffe08a'], GELO: ['#9ad8ff', '#f4ffff'], TROVAO: ['#ffe45c', '#ffffff'], AGUA: ['#5aa8ff', '#d8f0ff'], PLANTA: ['#7fd36a', '#e0ffc8'], SOMBRAS: ['#7a5ad0', '#c8a8ff'], VENTO: ['#cfe9df', '#ffffff'], LUZ: ['#fff1a8', '#ffffff'], PEDRA: ['#b59a78', '#e8d8b8'] };
  // o ponto da casca, a q (−1 a 1) do lugar da batida: no domo, corre pela curva; na parede, corre reto
  function casca(P, circ, q, larg) { const [[X, Y, an], [CX, CY, R]] = P; if (circ) { const f = Math.atan2(Y - CY, X - CX), a = f + q * Math.min(2.4, larg / Math.max(1, R)); return [CX + Math.cos(a) * R, CY + Math.sin(a) * R, a]; } return [X - Math.sin(an) * q * larg, Y + Math.cos(an) * q * larg, an + Math.PI]; }
  // o raio que se abre na casca e escorre pelos dois lados; as fagulhas voam para fora
  function leque(x, P, circ, o) {
    const G = GolpeArte, { c, cor, el, t, u, k, sd } = o, [X, Y, an] = P[0], e = EL[el], c1 = e ? e[0] : cor, c2 = e ? e[1] : G.clareia(cor, 0.6), larg = c * (1.2 + 1.8 * k) * Math.min(1, u * 5), N = 9, some = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1; x.lineCap = 'round';
    if (some > 0.02) for (const s of [-1, 1]) for (const [w, q] of [[0.42, c1], [0.24, c2], [0.1, '#ffffff']]) for (let i = 0; i < N; i++) { const p = casca(P, circ, s * i / N, larg), z = casca(P, circ, s * (i + 1) / N, larg), tr = (G.h1(i + sd, Math.floor(t * 16)) - 0.5) * c * 0.12; x.globalAlpha = 1; x.strokeStyle = q; x.lineWidth = Math.max(0.5, c * w * k * (1 - i / N) * some); x.beginPath(); x.moveTo(p[0] + Math.cos(p[2]) * tr, p[1] + Math.sin(p[2]) * tr); x.lineTo(z[0], z[1]); x.stroke(); }
    const n = Math.round(14 + 10 * k); for (let i = 0; i < n; i++) { const z = (t * 1.9 + G.h1(i, sd)) % 1, lado = i % 2 ? 1 : -1, p = casca(P, circ, lado * G.h1(i, 4) * 0.7, larg), fora = circ ? p[2] : an + Math.PI, a = fora + lado * G.h1(i, 9) * 1.1, d = z * c * (0.8 + k * 1.2); if (some > z * 0.6) G.quad(x, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d - (el === 'FOGO' ? z * c * 0.7 : 0) + (el === 'AGUA' ? z * z * c * 0.6 : 0), c * 0.24 * (1.2 - z), i % 3 ? c1 : c2, 1); }
    if (el === 'FOGO') for (let i = -3; i <= 3; i++) { const p = casca(P, circ, i / 3.4, larg), H = c * (0.7 + 0.4 * Math.sin(t * 9 + i * 2)) * some * k; for (const [w, q] of [[1, '#ff6a2a'], [0.55, '#ffe08a']]) { x.globalAlpha = 1; x.fillStyle = q; x.beginPath(); x.moveTo(p[0] - c * 0.16 * w, p[1]); x.lineTo(p[0], p[1] - H * w - c * 0.05); x.lineTo(p[0] + c * 0.16 * w, p[1]); x.fill(); } }
    if (el === 'GELO') for (let i = -5; i <= 5; i++) { const p = casca(P, circ, i / 5, larg), s = c * (0.34 + 0.2 * G.h1(i + 9, sd)) * Math.min(1, u * 6) * some; G.quad(x, p[0], p[1], s, '#bfe8ff', 1); G.quad(x, p[0] - s * 0.15, p[1] - s * 0.15, s * 0.5, '#ffffff', 1); }
    if (el === 'TROVAO') for (const s of [-1, 1]) { x.globalAlpha = some; x.strokeStyle = '#ffffff'; x.lineWidth = c * 0.06; x.beginPath(); for (let i = 0; i <= 8; i++) { const p = casca(P, circ, s * i / 6, larg), d = (G.h1(i + sd, Math.floor(t * 20)) - 0.3) * c * 0.4; i ? x.lineTo(p[0] + Math.cos(p[2]) * d, p[1] + Math.sin(p[2]) * d) : x.moveTo(X, Y); } x.stroke(); }
  }
  // a casca acende a partir da batida
  function onda(x, P, circ, cor, u, c) { const G = GolpeArte; if (u >= 1) return; if (circ) { const [[X, Y], [CX, CY, R]] = P, f = Math.atan2(Y - CY, X - CX), a = Math.min(Math.PI, u * 4.2); for (const s of [-1, 1]) { x.globalAlpha = 1 - u; x.strokeStyle = '#ffffff'; x.lineWidth = c * 0.12; x.beginPath(); x.arc(CX, CY, R, f + s * a - 0.22, f + s * a + 0.22); x.stroke(); } x.globalAlpha = (1 - u) * 0.8; x.strokeStyle = cor; x.lineWidth = c * 0.08; x.beginPath(); x.arc(CX, CY, R * (1 + 0.03 * Math.sin(u * 30)), 0, TAU); x.stroke(); } else G.anel(x, P[0][0], P[0][1], c * (0.3 + u * 1.8), c * 0.16 * (1 - u), cor, 1 - u); }
  const passaArte = {
    batida(x, { s, T0, P, c, t }) {
      const G = GolpeArte, u = T0 / s.ms, circ = s.nm !== 'linha', corpo = s.nm === 'corpo', k = Math.min(2.1, (corpo ? 0.6 : 1.15) * (s.r || 1) ** 0.6), [X, Y, an] = P[0], cl = G.clareia(s.c, 0.6), sd = s.seed; if (u >= 1 || !P[1]) return; if (!corpo) onda(x, P, circ, s.c2, u * 1.25, c);
      if (s.n === 0) { leque(x, P, circ, { c, cor: s.c, el: s.al, t, u, k, sd }); if (u < 0.6) { G.disco(x, X, Y, c * 0.5 * k * (1 - u), s.c, 1); G.disco(x, X, Y, c * 0.3 * k * (1 - u), '#ffffff', 1); } }
      else if (s.n === 1) { leque(x, P, circ, { c, cor: s.c, el: s.al, t, u: Math.min(1, u * 1.4), k: k * 0.6, sd }); const fora = circ ? Math.atan2(Y - P[1][1], X - P[1][0]) : an + Math.PI; for (let i = 0; i < 4; i++) { const a = fora + (i - 1.5) * 0.55 + (G.h1(i, sd) - 0.5) * 0.3, d = c * 3 * (1 - (1 - u) ** 2); G.disco(x, X + Math.cos(a) * d, Y + Math.sin(a) * d, c * 0.3 * (1 - u * 0.6), s.c, 1); G.disco(x, X + Math.cos(a) * d, Y + Math.sin(a) * d, c * 0.16 * (1 - u), '#ffffff', 1); } }
      else if (s.n === 2) { const z = Math.min(1, u * 6), l = c * 2.2 * k; x.lineCap = 'round'; for (const [w, q] of [[0.42, s.c], [0.18, '#ffffff']]) { x.globalAlpha = Math.min(1, (1 - u) * 1.6); x.strokeStyle = q; x.lineWidth = c * w * (1 - u * 0.7); x.beginPath(); for (let i = 0; i <= 10; i++) { const p = casca(P, circ, (-1 + i / 5 * z), l * 0.6), v = (i / 10 - 0.5) * c * 0.7; i ? x.lineTo(p[0] + v, p[1] - v) : x.moveTo(p[0] + v, p[1] - v); } x.stroke(); } for (let i = 0; i < 16; i++) { const p = casca(P, circ, (G.h1(i, sd) - 0.5) * 2 * z, l * 0.6), a = p[2] + (G.h1(i, 5) - 0.5), d = u * c * 1.6 * G.h1(i, 7); G.quad(x, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, c * 0.12 * (1 - u), i % 2 ? '#ffffff' : cl, 1); } }
      else if (s.n === 3) { const z = 1 - (1 - u) ** 3; G.anel(x, X, Y, c * (0.4 + z * 2.2 * k), c * 0.3 * (1 - u), '#ffffff', 1); G.anel(x, X, Y, c * (0.3 + z * 1.4 * k), c * 0.2 * (1 - u), s.c, 1); G.poeira(x, X, Y, u, c * 1.8 * k, sd); if (circ && !corpo) { x.globalAlpha = (1 - u) * 0.9; x.strokeStyle = '#d8cbb4'; x.lineWidth = c * 0.22 * (1 - u); x.beginPath(); x.arc(P[1][0], P[1][1], P[1][2] * (1 + z * 0.35), 0, TAU); x.stroke(); } }
      else { const fora = circ ? Math.atan2(Y - P[1][1], X - P[1][0]) : an + Math.PI, a = 2 * fora - an - Math.PI, d = c * 5 * u; if (u < 0.7) { x.globalAlpha = 1; x.strokeStyle = '#ffffff'; x.lineWidth = c * 0.09; x.beginPath(); x.moveTo(X + Math.cos(a) * d * 0.6, Y + Math.sin(a) * d * 0.6); x.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); x.stroke(); } for (let i = 0; i < 14; i++) { const b = fora + (G.h1(i, sd) - 0.5) * 2.4, q = u * c * (0.6 + G.h1(sd, i) * 1.4); G.quad(x, X + Math.cos(b) * q, Y + Math.sin(b) * q, c * 0.13 * (1 - u), i % 2 ? '#ffffff' : s.c, 1); } if (u < 0.25) G.disco(x, X, Y, c * 0.3 * (1 - u * 4), '#ffffff', 1); }
    },
    // o golpe que volta (ou que passa, mais fino)
    escvolta(x, { s, T0, P, c, t }) {
      const G = GolpeArte, [p, q] = P; if (!q) return; const u = Math.min(1, T0 / 300), f = T0 > s.ms - 260 ? Math.max(0, (s.ms - T0) / 260) : 1, X = p[0] + (q[0] - p[0]) * u, Y = p[1] + (q[1] - p[1]) * u, e = EL[s.al], cor = e ? e[0] : s.c;
      if (s.n === 0) { G.feixe(x, p[0], p[1], X, Y, c * 0.75 * s.r * f, cor, t, 3); if (u >= 1) G.estouro(x, q[0], q[1], c * 1.4 * s.r, (T0 - 300) / 600, cor, c, s.seed); } else { const an = Math.atan2(q[1] - p[1], q[0] - p[0]); if (u < 1) { G.riscos(x, p[0], p[1], q[0], q[1], u, c * 0.8, cor, s.seed); G.bola(x, X, Y, c * 0.26 * s.r, cor, t, an); } else G.estouro(x, q[0], q[1], c * 1.1 * s.r, (T0 - 300) / 500, cor, c, s.seed); }
    },
    // o escudo estoura em cacos de luz
    escquebra(x, { s, T0, P, c }) {
      const G = GolpeArte, u = T0 / s.ms, circ = s.nm === 'circ', [X, Y, an] = P[0], pd = P[1]; if (u >= 1 || !pd) return; const N = circ ? clamp(Math.round(pd[2] / c * 14), 24, 80) : 34, q = 1 - (1 - u) ** 2;
      for (let i = 0; i < N; i++) { const a0 = i / N * TAU, b = circ ? [pd[0] + Math.cos(a0) * pd[2], pd[1] + Math.sin(a0) * pd[2]] : [X - Math.sin(an) * (i / N - 0.5) * c * 4, Y + Math.cos(an) * (i / N - 0.5) * c * 4], a = circ ? a0 + (G.h1(i, s.seed) - 0.5) : an + (G.h1(i, s.seed) - 0.5) * 2, d = q * c * (0.6 + G.h1(i, 3) * 2.2), gx = b[0] + Math.cos(a) * d, gy = b[1] + Math.sin(a) * d + u * u * c * 1.4, z = c * (0.16 + G.h1(i, 8) * 0.24) * (1 - u * 0.8), r = i + u * 7 * (G.h1(i, 6) - 0.5) * 2; x.globalAlpha = 1; x.fillStyle = i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? G.clareia(s.c2, 0.5) : s.c2; x.beginPath(); x.moveTo(gx + Math.cos(r) * z, gy + Math.sin(r) * z); x.lineTo(gx + Math.cos(r + 2.2) * z * 0.8, gy + Math.sin(r + 2.2) * z * 0.8); x.lineTo(gx + Math.cos(r + 4) * z * 0.6, gy + Math.sin(r + 4) * z * 0.6); x.fill(); }
      G.anel(x, circ ? pd[0] : X, circ ? pd[1] : Y, (circ ? pd[2] : c) * (1 + q * 0.5), c * 0.2 * (1 - u), '#ffffff', 1 - u); if (u < 0.3) { G.disco(x, X, Y, c * 0.9 * (1 - u * 3), '#ffffff', 1); }
    },
  };
  Object.assign(GolpeArteMais.passa, passaArte);
  // o blaster ligado, enquanto o escudo segura: o leque não para
  function noRaio(x, g, R, c, t) { const e = R.esc.e, G = FX.geom(e, Store.scene()), circ = /^(circ|anel)$/.test(e.k), P = [[R.esc.x, R.esc.y, R.an], [G.x, G.y, G.R]], w = R.w * 2 / c; leque(x, P, circ, { c, cor: g.c, el: g.ea || '', t, u: 0.5, k: Math.min(1.8, w * 0.9), sd: 3 }); onda(x, P, circ, corE(e), (t * 1.1) % 1, c); GolpeArte.disco(x, R.esc.x, R.esc.y, R.w * (1.1 + Math.sin(t * 30) * 0.08), g.c, 1); GolpeArte.disco(x, R.esc.x, R.esc.y, R.w * 0.7, '#ffffff', 1); GolpeArte.raios(x, R.esc.x, R.esc.y, R.w * 2.4, 4, '#ffffff', t, c * 0.06); }
  // as rachaduras, por cima do escudo
  const temNoMapa = sc => sc.effects.some(e => e.rx && e.rx.length);
  function desenhar(x, sc) {
    const G = GolpeArte, c = sc.cell; for (const e of sc.effects) {
      if (!e.rx || !e.rx.length || (e.gm && !isGM())) continue; const g = FX.geom(e, sc), pedra = PEDRA.test(e.fx); x.save(); x.clip(g.path); x.lineCap = 'round'; x.globalAlpha = 1;
      for (const [dx, dy, n] of e.rx) {
        const X = g.x + dx, Y = g.y + dy, sd = Math.abs(dx * 3 + dy * 7) % 97, meio = Math.atan2(g.cy - Y, g.cx - X), B = 3 + n, l = [];
        for (let i = 0; i < B; i++) { let a = meio + (i / (B - 1) - 0.5) * 2.7 + (G.h1(i, sd) - 0.5) * 0.4, px = X, py = Y; const L = c * (0.35 + n * 0.36) * (0.6 + G.h1(sd, i) * 0.7), S = 3 + n; for (let k = 0; k < S; k++) { const b = a + (G.h1(k + i * 7, sd) - 0.5) * 1.3, qx = px + Math.cos(b) * L / S, qy = py + Math.sin(b) * L / S; l.push([px, py, qx, qy, 1 - k / S]); if (k && k % 2 && n > 1) { const z = b + (G.h1(k, i + sd) > 0.5 ? 0.9 : -0.9); l.push([qx, qy, qx + Math.cos(z) * L * 0.2, qy + Math.sin(z) * L * 0.2, 0.3]); } px = qx; py = qy; } }
        for (const [cor, w] of pedra ? [['#0e0b09', 0.15], ['#3a322a', 0.05]] : [['rgba(10,20,40,0.75)', 0.17], ['#ffffff', 0.075]]) { x.strokeStyle = cor; for (const s of l) { x.lineWidth = c * w * (0.5 + s[4] * 0.6); x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); x.stroke(); } }
        if (!pedra) G.quad(x, X, Y, c * (0.12 + n * 0.05), '#ffffff', 1);
      }
      x.restore();
    }
  }
  return { eh, nome, limpa, entre, protege, bateu, tiro, noCorpo, noRaio, temNoMapa, desenhar, fila: () => fila, maximo, vida };
})();
