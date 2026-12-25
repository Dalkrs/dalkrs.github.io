/* (lote 453) Os sustos e os traumas da mesa de terror, na tela de quem joga.
   Moram na casca do site, e não dentro de cada aba: assim aparecem em qualquer aba (na Cena, na Ficha, no Mapa), por
   cima de tudo. Um recado que chega com a janela escondida, ou com o site fechado, espera até 10 minutos por quem o recebe.
   Um trauma novo abre um cartão, que só sai quando a pessoa lê. Quem mestra não recebe nada disto. */
(() => {
  'use strict';
  const TC = window.TC, T = TC.terror, ESPERA = 600000, h = (n, a, ...f) => { const e = document.createElement(n); for (const k in a || {}) if (k === 'text') e.textContent = a[k]; else if (k.startsWith('on')) e[k] = a[k]; else e.setAttribute(k, a[k]); e.append(...f.filter(Boolean)); return e; };
  const st = document.createElement('style'); st.textContent = `#susto { position: fixed; inset: 0; z-index: 9000; pointer-events: none; } #susto canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
#susto img { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); width: min(60vh, 60vw); image-rendering: pixelated; }
#susto .tx { position: absolute; left: 0; right: 0; bottom: 12%; text-align: center; font: 400 clamp(30px, 4.4vw, 58px)/1.05 VT323, "Courier New", monospace; color: #fff; padding: 12px 24px; background: rgba(5, 6, 6, .86); }
#traumaNovo, .fpcartao { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 8990; width: min(560px, calc(100vw - 24px)); max-height: 80vh; overflow: auto; background: #8f1d17; color: #fff; padding: 18px 22px; display: flex; flex-direction: column; gap: 10px; font: 500 17px/1.45 Barlow, system-ui, sans-serif; box-shadow: 0 10px 40px rgba(0, 0, 0, .6); }
#traumaNovo b, .fpcartao b { font: 400 38px/1 VT323, "Courier New", monospace; } #traumaNovo button, .fpcartao button { align-self: flex-start; min-height: 44px; padding: 8px 20px; border: 0; background: #fff; color: #1a1d1d; font: 700 17px/1.2 Barlow, system-ui, sans-serif; cursor: pointer; } #traumaNovo button:focus-visible, .fpcartao button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) { .susto-treme { animation: sustoTr .35s steps(2) 3; } @keyframes sustoTr { 50% { transform: translate(5px, -3px); } } }`;
  document.head.append(st);
  const D = () => TC.dados.col('documentos'), doc = id => { const l = D().pegar(id); return l && !l.apagado ? l.dados : null; }, eu = () => TC.conta.usuario && TC.conta.usuario.id;
  const mesa = () => { const a = TC.mesas.atual; return a && a.tema === 'terror' && eu() && !TC.mesas.mestra('terror') ? a : null; };
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, por = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* cheio */ } };
  const parado = () => { try { if (localStorage.getItem('tinycats:terror:calmo') === '1') return true; } catch (e) { /* */ } return matchMedia('(prefers-reduced-motion: reduce)').matches; };
  const chave = a => 'tinycats:terror:visto:' + a.id + ':' + eu(), epoca = () => T.normCfg(doc('terror:cfg')).epoca, ficha = () => { const j = doc('terror:jog:' + eu()); return j ? T.normFicha(j.f) : null; };
  const nomes = s => { const f = ficha() || {}, a = TC.mesas.atual; return String(s || '').replace(/\{nome\}/g, (f.nome || (a && a.meuNome) || 'você').split(' ')[0]).replace(/\{perdido\}/g, f.perdido || 'Alguém que morreu'); };
  let caixa = null, tE = 0, tC = 0, fila = [], olhei = '';
  function limpa() { clearTimeout(tE); clearInterval(tC); tE = 0; if (caixa) caixa.replaceChildren(); }
  function mostrar(o) {
    if (!caixa) { caixa = h('div', { id: 'susto', 'aria-live': 'assertive' }); document.body.append(caixa); } limpa();
    if (o.chiado && !parado()) { const c = h('canvas', { width: 256, height: 144 }), q = c.getContext('2d'), ruido = () => { const im = q.createImageData(256, 144), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 190 * ((i >> 10) % 4 ? 1 : 0.55); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } q.putImageData(im, 0, 0); }; ruido(); c.style.opacity = o.op || 0.9; caixa.append(c); tC = setInterval(ruido, 90); }
    else if (o.chiado) caixa.append(h('div', { style: 'position:absolute;inset:0;background:rgba(5,6,6,.85)' }));
    if (o.img) caixa.append(h('img', { src: /^(https?:|data:|blob:)/.test(o.img) ? o.img : 'terror/' + o.img, alt: '' })); if (o.txt) caixa.append(h('div', { class: 'tx', text: o.txt }));
    if (o.treme && !parado()) { document.body.classList.add('susto-treme'); setTimeout(() => document.body.classList.remove('susto-treme'), 1100); }
    tE = setTimeout(() => { limpa(); proximo(); }, o.ms || 2600);
  }
  const mentira = (k, grau, tx) => (k === 'tempo' ? { chiado: 1, txt: tx, ms: 2200 } : k === 'culpa' || k === 'paranoia' ? { txt: tx, treme: grau > 2, ms: 4200 } : { txt: tx, chiado: grau > 1, op: 0.18 * grau, ms: 4200 });
  function proximo() {
    if (tE || document.hidden || !fila.length) return; fila = fila.filter(x => Date.now() - x.em < ESPERA); if (!fila.length) return; const { ef } = fila.shift(), a = mesa(); if (!a) { fila = []; return; } const t = nomes(ef.txt), ar = doc('terror:ar') || {}, v = ler(chave(a)) || {}; v.ef = [ef.id].concat(v.ef || []).slice(0, 12); por(chave(a), v);
    mostrar(ef.tipo === 'mentira' ? mentira(ef.k, ef.g || 1, t) : ef.tipo === 'chiado' ? { chiado: 1, txt: t, ms: 1800 } : ef.tipo === 'aparece' ? { chiado: 1, op: 0.45, img: ef.img || (ar.cr && ar.cr.img) || 'img/soma.png', txt: t, treme: 1, ms: 1500 } : ef.tipo === 'treme' ? { txt: t, treme: 1, ms: 2200 } : { txt: t || '...', ms: 4200 });
    if (ef.so) conta(t);
  }
  // o que apareceu fica na ficha, para o mestre saber
  function conta(txt) { const id = 'terror:jog:' + eu(), l = D().pegar(id); if (!l || l.apagado) return; const d = JSON.parse(JSON.stringify(l.dados)); d.vendo = { t: Date.now(), txt }; D().gravar(id, { dados: d }, null, null, { cas: true, pressa: 250 }); }
  function traumas(a) {
    const f = ficha(); if (!f) return; const v = ler(chave(a)) || {}, antes = v.tr || {}, novos = T.TRAUMAS.filter(t => (f.tr[t.k] || 0) > (antes[t.k] || 0)), velho = document.getElementById('traumaNovo'), guarda = () => { const w = ler(chave(a)) || {}; w.tr = f.tr; por(chave(a), w); };
    if (!novos.length) { if (velho) velho.remove(); if (JSON.stringify(antes) !== JSON.stringify(f.tr)) guarda(); return; }
    const as = JSON.stringify(novos.map(t => [t.k, f.tr[t.k]])); if (velho) { if (velho.dataset.de === as) return; velho.remove(); }
    document.body.append(h('div', { id: 'traumaNovo', role: 'alert', 'data-de': as }, h('b', { text: novos.length > 1 ? 'Ficaram marcas em você' : antes[novos[0].k] ? 'O trauma piorou' : 'Ficou uma marca em você' }), ...novos.map(t => h('div', {}, h('strong', { text: t.n + ', grau ' + f.tr[t.k] + '. ' }), T.paraVoce(t.ef[epoca()]))), h('button', { type: 'button', text: 'Entendi', onclick: () => { guarda(); const c = document.getElementById('traumaNovo'); if (c) c.remove(); } })));
  }
  function olhar() {
    const a = mesa(); if (!a) { fila = []; limpa(); const c = document.getElementById('traumaNovo'); if (c) c.remove(); return; }
    const vistos = (ler(chave(a)) || {}).ef || [], primeira = olhei !== a.id; olhei = a.id;      // (só ao abrir o site a idade do recado conta: com ele aberto, chegou, apareceu, mesmo com o relógio de alguém fora de hora)
    for (const [id, so] of [['terror:ar', 0], ['terror:so:' + eu(), 1]]) { const ef = (doc(id) || {}).ef; if (ef && ef.id && !vistos.includes(ef.id) && !fila.some(x => x.ef.id === ef.id)) { if (primeira && Math.abs(Date.now() - ef.t) > ESPERA) { const v = ler(chave(a)) || {}; v.ef = [ef.id].concat(v.ef || []).slice(0, 12); por(chave(a), v); } else fila.push({ em: Date.now(), ef: Object.assign({ so }, ef) }); } }
    traumas(a); proximo();
  }
  let tO = 0; const logo = () => { if (!tO) tO = setTimeout(() => { tO = 0; try { olhar(); } catch (e) { console.warn('sustos', e); } }, 80); };
  TC.dados.on('muda', (col, l) => { if (col === 'documentos' && l && /^terror:(ar|cfg|so:|jog:)/.test(l.id || '')) logo(); });
  let qual = ''; function trocou() { const a = mesa(), id = a ? a.id : ''; if (id !== qual) { qual = id; olhei = ''; fila = []; limpa(); const c = document.getElementById('traumaNovo'); if (c) c.remove(); } if (a) D().pronta.then(logo, () => {}); }
  TC.mesas.on('muda', trocou); trocou();
  document.addEventListener('visibilitychange', logo);
  // os traumas mentem sozinhos, conforme o grau e o Medo (T.traumasQueVem). Nunca mexem num número: só na tela, e o mestre vê o quê
  function mentir() { const f = ficha(), ks = f ? T.traumasQueVem(f) : []; if (!ks.length || tE) return false; const k = ks[Math.floor(Math.random() * ks.length)], tx = nomes(T.TRAUMAS.find(x => x.k === k).txt[epoca()][0]); mostrar(mentira(k, f.tr[k], tx)); conta(tx); return true; }
  setInterval(() => { if (!mesa() || document.hidden || !document.hasFocus() || (doc('terror:cfg') || {}).semMentira) return; const f = ficha(); if (f && Math.random() < T.chanceTrauma(f)) mentir(); }, 25000);
  /* (lote 457) Quem mestra: um 1 no Medo avisa em qualquer aba. Na Cena e nas Fichas a faixa vermelha já está à vista. */
  const avisados = new Set(); let mesaAv = '';
  function avisarMestre() {
    const a = TC.mesas.atual, velho = document.getElementById('avisoUm'), tira = () => { if (velho) velho.remove(); }; if (!a || a.tema !== 'terror' || !eu() || !TC.mesas.mestra('terror')) return tira(); const id0 = mesaAv !== a.id; mesaAv = a.id;
    const l = D().todas().filter(x => /^terror:jog:/.test(x.id) && !x.apagado && x.dados && x.dados.desc && x.dados.desc.st === 'espera' && !x.dados.desc.crise), nome = x => (T.normFicha(x.dados.f).nome || ((a.membros || []).find(m => m.usuario_id === x.id.slice(11)) || {}).nome || 'Alguém');
    if (id0) { l.forEach(x => avisados.add(x.dados.desc.id)); } const n = l.filter(x => !avisados.has(x.dados.desc.id)), na = ['t_cena', 't_ficha'].some(k => { const t = document.getElementById('tab-' + k); return t && t.getAttribute('aria-selected') === 'true'; });
    if (na) { l.forEach(x => avisados.add(x.dados.desc.id)); return tira(); } if (!n.length) return tira(); const as = n.map(x => x.dados.desc.id).join(); if (velho && velho.dataset.de === as) return; tira();
    const fim = () => { n.forEach(x => avisados.add(x.dados.desc.id)); const c = document.getElementById('avisoUm'); if (c) c.remove(); };
    document.body.append(h('div', { id: 'avisoUm', class: 'fpcartao', role: 'alert', 'data-de': as }, h('b', { text: 'Caiu 1 no Medo' }), ...n.map(x => h('div', {}, h('strong', { text: nome(x) + ' perdeu o controle. ' }), 'O site sorteou: ' + x.dados.desc.reacao + '.')), h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, h('button', { type: 'button', text: 'Decidir na Cena', onclick: () => { fim(); const t = document.getElementById('tab-t_cena'); if (t) t.click(); } }), h('button', { type: 'button', text: 'Depois', onclick: fim }))));
  }
  let tA = 0; TC.dados.on('muda', (col, l) => { if (col === 'documentos' && l && /^terror:jog:/.test(l.id || '') && !tA) tA = setTimeout(() => { tA = 0; try { avisarMestre(); } catch (e) { console.warn('sustos', e); } }, 120); });
  TC.sustos = { olhar, mentir };
})();
