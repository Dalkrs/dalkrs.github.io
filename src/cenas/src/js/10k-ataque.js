/* ---------------------------------------------------------------
   10k. O ATAQUE COM CARA DE JOGO (lote 318)
   Atacar com uma arma (a espada, o revólver, o arco…), do começo ao fim, para todos verem:
   1. Quem ataca escolhe a arma (as da ficha; o NPC sem ficha, um golpe pronto) — pelo "Atacar…" do token ou pela
      tecla A — e clica no alvo (a mira: a linha e o alvo vermelho; Esc ou o botão direito cancela). A arma de fogo, o
      arco e a besta gastam 1 na hora; sem munição, o clique seco.
   2. O mestre prepara o confronto: o atributo de quem ataca e, a cada ataque, contra o quê — o alvo rola um atributo
      dele, ou um número a vencer.
   3. A tela de confronto abre para todos: os dois lados, os dados grandes rolando no meio da tela. Cada um rola o seu
      (o jogador o dele; o mestre o do NPC, e pode rolar por um jogador que demora).
   4. Errou: o tiro passa direto e o "Errou!" aparece. Acertou: o mestre abre o dano (a arma já preenche; ele escolhe a
      defesa ou a defesa mágica); só quando ele aplica, o golpe sai no mapa — o tiro, o corte —, o som, o alvo dá um
      tranco, o número do dano salta. Crítico (o dado no máximo): a tela treme, o dourado. Vida a zero: o golpe final.
   Os sons são feitos aqui no navegador (sem arquivo). Têm chave própria: "tinycats:som-golpes" (ligado por padrão).
   --------------------------------------------------------------- */
const Ataque = (() => {
  const toast = (t, o) => UI.toast(t, o);
  /* ================= os sons ================= */
  let ac = null;
  const somOn = () => { try { return localStorage.getItem('tinycats:som-golpes') !== '0'; } catch (e) { return true; } };
  function audio() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ac = new AC(); } catch (e) { ac = null; }
    return ac;
  }
  function ruido(a, t0, dur, vol, tipo, f0, f1, q) {
    const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = tipo || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(VolEf.saida(a)); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  function tom(a, t0, f0, f1, tipo, vol, dur) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(VolEf.saida(a)); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const SONS = {
    bala: (a, t) => { ruido(a, t, 0.22, 0.9, 'lowpass', 4000, 300); tom(a, t, 160, 40, 'sine', 0.7, 0.25); ruido(a, t + 0.02, 0.5, 0.12, 'bandpass', 900, 200, 0.6); },
    flecha: (a, t) => { tom(a, t, 320, 140, 'triangle', 0.28, 0.18); ruido(a, t + 0.03, 0.3, 0.25, 'bandpass', 600, 2400, 2); },
    faca: (a, t) => { ruido(a, t, 0.25, 0.3, 'bandpass', 1200, 3000, 3); },
    corte: (a, t) => { ruido(a, t, 0.22, 0.5, 'bandpass', 500, 3500, 2.5); tom(a, t + 0.14, 2600, 2400, 'sine', 0.06, 0.35); },
    estocada: (a, t) => { ruido(a, t, 0.14, 0.4, 'bandpass', 900, 2500, 2); tom(a, t + 0.1, 130, 60, 'sine', 0.4, 0.15); },
    garra: (a, t) => { for (let i = 0; i < 3; i++) ruido(a, t + i * 0.06, 0.1, 0.35, 'bandpass', 1500 + i * 300, 3000, 2); },
    impacto: (a, t) => { tom(a, t, 150, 45, 'sine', 0.8, 0.3); ruido(a, t, 0.18, 0.5, 'lowpass', 700, 200); },
    acerto: (a, t) => { tom(a, t, 110, 50, 'sine', 0.55, 0.2); ruido(a, t, 0.1, 0.35, 'lowpass', 1200, 300); },
    errou: (a, t) => { ruido(a, t, 0.35, 0.25, 'bandpass', 300, 1500, 1.5); },
    seco: (a, t) => { tom(a, t, 1900, 1200, 'square', 0.12, 0.03); tom(a, t + 0.01, 400, 300, 'triangle', 0.1, 0.05); },
    recarga: (a, t) => { tom(a, t, 1500, 900, 'square', 0.1, 0.03); ruido(a, t + 0.08, 0.16, 0.25, 'bandpass', 2000, 900, 2); tom(a, t + 0.3, 1200, 700, 'square', 0.13, 0.04); },
    dados: (a, t) => { for (let i = 0; i < 9; i++) { const tt = t + i * 0.09 + Math.random() * 0.04; tom(a, tt, 900 + Math.random() * 900, 0, 'triangle', 0.08 * (1 - i / 11), 0.05); } },
    pousou: (a, t) => { tom(a, t, 520, 0, 'triangle', 0.18, 0.12); },
    critico: (a, t) => { for (const [f, d] of [[523, 0], [659, 0.06], [784, 0.12], [1047, 0.18]]) tom(a, t + d, f, 0, 'sine', 0.22, 0.9); ruido(a, t, 0.6, 0.08, 'highpass', 5000); },
    falha: (a, t) => { tom(a, t, 300, 120, 'sawtooth', 0.12, 0.5); },
    abatido: (a, t) => { tom(a, t, 90, 40, 'sine', 0.8, 1.4); tom(a, t, 135, 60, 'sine', 0.35, 1.1); ruido(a, t, 0.4, 0.4, 'lowpass', 400, 80); },
  };
  function som(k) {
    if (!somOn() || !SONS[k]) return;
    const a = audio(); if (!a) return;
    try { if (a.state === 'suspended') a.resume(); SONS[k](a, a.currentTime + 0.01); } catch (e) { /* o navegador ainda não deixou tocar */ }
  }

  /* ================= as armas ================= */
  const GENERICOS = [['g-espada', 'Golpe de espada', 'corte', 'FOR'], ['g-pancada', 'Pancada (clava, martelo)', 'impacto', 'FOR'], ['g-lanca', 'Estocada (lança)', 'estocada', 'FOR'],
    ['g-garra', 'Garras / mordida', 'garra', 'FOR'], ['g-soco', 'Soco', 'impacto', 'FOR'], ['g-tiro', 'Tiro', 'bala', 'DES'], ['g-flecha', 'Flecha', 'flecha', 'DES'], ['g-faca', 'Faca arremessada', 'faca', 'DES']];
  const ARMAS_AN = new Set(['bala', 'flecha', 'faca', 'corte', 'estocada', 'garra', 'impacto']);
  function animDe(nome, dist) {
    if (dist) return dist.k === 'fogo' ? 'bala' : 'flecha';
    const n = String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (/pistola|mosquete|revolver|espingarda|rifle|fuzil|garrucha/.test(n)) return 'bala';
    if (/\barco\b|besta/.test(n)) return 'flecha';
    if (/shuriken|kunai|dardo|azagaia|chakram/.test(n)) return 'faca';
    if (/lanca|yari|tridente|naginata|rapieira|florete|estilete|adaga|punhal|faca|alabarda|glaive/.test(n)) return 'estocada';
    if (/machad|martelo|maca|clava|mangual|bastao|cajado|tonfa|nunchaku|punho|soco|manopla/.test(n)) return 'impacto';
    if (/garra|mordida/.test(n)) return 'garra';
    return 'corte';
  }
  const ELS = new Set(['FOGO', 'TROVAO', 'GELO', 'AGUA', 'PLANTA', 'VENTO', 'LUZ', 'SOMBRAS', 'PSI', 'PEDRA']);
  function armasDe(t) {
    const out = [];
    // (lote 432) os ataques da invocação, os que o mestre escreveu na habilidade
    if (Array.isArray(t.atk) && t.atk.length) return t.atk.map((a, i) => ({ id: 'inv-' + i, nome: a.n, an: a.k === 'dist' ? (animDe(a.n) === 'bala' || animDe(a.n) === 'faca' ? animDe(a.n) : 'flecha') : a.k === 'magia' ? 'impacto' : animDe(a.n), dist: null, dano: null, atr: a.a, el: '', al: a.k !== 'corpo' ? a.al || 6 : 0, sub: ({ corpo: 'corpo a corpo', dist: 'à distância', magia: 'mágico' })[a.k] + ' · tier ' + ['', 'I', 'II', 'III', 'IV', 'V'][a.dn] }));
    const da = typeof Fichas !== 'undefined' && Fichas.armas ? Fichas.armas(t) : [];
    for (const a of da) out.push({ id: a.id, nome: a.nome, an: animDe(a.nome, a.dist), dist: a.dist ? { k: a.dist.k, bal: a.dist.bal, cap: a.dist.cap, pen: a.dist.pen, um: a.dist.tipo.um } : null,
      dano: a.dist || a.tiro.dp ? a.tiro.dp : null, atr: a.chaves[0] || (a.dist ? 'DES' : 'FOR'), el: a.elem[0] && ELS.has(String(a.elem[0][0]).toUpperCase()) ? String(a.elem[0][0]).toUpperCase() : '', ficha: true });
    if (out.length) out.push({ id: 'g-soco', nome: 'Desarmado (soco)', an: 'impacto', dist: null, dano: null, atr: 'FOR', el: '' });
    else for (const [id, nome, an, atr] of GENERICOS) out.push({ id, nome, an, dist: null, dano: null, atr, el: '' });
    return out;
  }
  const pode = t => !!t && !t.prop && (isGM() || ownsTok(t));
  const centro = t => { const sc = Store.scene(), s = (t.size || 1) * sc.cell; return [t.x + s / 2, t.y + s / 2]; };
  const nomeTok = t => (t ? (t.showName === false && !isGM() ? '???' : t.name) : '?');

  /* ================= escolher a arma (o menu junto do token) ================= */
  function atacar(t0) {
    const sc = Store.scene();
    let t = t0 || null;
    if (!t) { const sel = (typeof selOf === 'function' ? selOf('tokens') : []).filter(pode); t = sel[0] || null; }
    if (!t) { const meus = sc.tokens.filter(x => ownsTok(x) && !x.prop); if (!isGM() && meus.length === 1) t = meus[0]; }
    if (!pode(t)) { toast(isGM() ? 'Selecione quem ataca e aperte A (ou "Atacar…" no token).' : 'Selecione o seu personagem e aperte A.'); return; }
    const lista = armasDe(t);
    const lembr = (App.opt.atqArma || {})[t.id], modo = isGM() ? h('div', { class: 'seg atq-modo', role: 'group', id: 'atq-modo', 'aria-label': 'Como atacar' }) : null;      // (lote 509) o mestre: com os dados, ou só o efeito na tela
    const pintaModo = () => modo.replaceChildren(...[[0, 'Com os dados', 'O confronto de sempre'], [1, 'Só o efeito', 'O tiro sai na tela de todos: sem dado, sem dano e sem gastar munição'], [2, 'Só o efeito, gastando munição', 'O tiro sai na tela de todos, sem dado e sem dano, e cada clique gasta 1 da arma']].map(([v, n, d]) => h('button', { type: 'button', class: 'seg-b' + ((App.opt.atqSoEf || 0) === v ? ' on' : ''), 'data-v': String(v), 'aria-pressed': String((App.opt.atqSoEf || 0) === v), title: d, onclick: () => { App.opt.atqSoEf = v; pintaModo(); } }, n))); if (modo) pintaModo();
    const mais = typeof Armadilhas !== 'undefined' ? Armadilhas.menu(t, () => UI.closeModal()) : [];      // (lote 432) as armadilhas e as habilidades dele
    const card = UI.modal({
      title: mais.length ? `${nomeTok(t)}: o que fazer?` : `${nomeTok(t)} ataca com…`,
      body: h('div', {}, modo, mais.length ? h('h3', { class: 'atq-tit', text: 'Ataques' }) : null, h('div', { class: 'atq-armas' }, lista.map((a, i) => {
        const vazio = a.dist && !a.dist.bal;
        return h('button', { type: 'button', class: 'atq-arma' + (a.id === lembr ? ' on' : ''), id: 'atq-arma-' + i, 'data-focus': a.id === lembr || (!lembr && i === 0) ? '' : null,
          onclick: () => { UI.closeModal(); escolheu(t, a); } },
          h('span', { class: 'atq-ic atq-ic-' + a.an, 'aria-hidden': 'true' }),
          h('b', { text: a.nome }),
          h('small', { text: a.dist ? `${a.dist.bal}/${a.dist.cap} ${a.dist.um}${a.dist.bal === 1 ? '' : 's'}${vazio ? ' · vazia' : ''}` : a.sub || (a.dano ? 'dano ' + a.dano : '') }));
      })), ...mais),
      actions: [{ label: 'Cancelar' }],
    });
    return card;
  }
  function escolheu(t, a) {
    App.opt.atqArma = Object.assign({}, App.opt.atqArma, { [t.id]: a.id });
    if (isGM() && App.opt.atqSoEf) { if (App.opt.atqSoEf === 2 && a.dist && !a.dist.bal) { semMunicao(t, a); return; } mirar(t, a, null, App.opt.atqSoEf === 2); return; }
    if (a.dist && !a.dist.bal) { semMunicao(t, a); return; }
    mira = { de: t.id, arma: a, x: null, y: null };
    toast(`${a.nome}: clique no alvo. Esc ou o botão direito cancela.`, { key: 'atq-mira' });
    Render.request();
  }
  /* (lote 509) Só o efeito (o mestre): cada clique num token, ou num ponto do mapa, solta o tiro na tela de todos. Sem dado,
     sem dano, sem munição; continua mirando até o Esc. cb(alvo): quem chamou decide o que fazer (e a mira acaba no 1º clique). */
  // (lote 511) gasta: cada tiro tira 1 da arma da ficha (sem munição, o clique seco e a mira acaba)
  function gastou(de, a) { if (!(a.dist && a.ficha && Fichas.municao)) return true; const r = Fichas.municao(de, a.id, 'disparar'); if (!r.ok) { if (/recarregue|acabou/i.test(r.error || '')) semMunicao(de, Object.assign({}, a, { dist: Object.assign({}, a.dist, { bal: 0 }) })); else toast(r.error); return false; } const [x, y] = centro(de); flutua(x, y - Store.scene().cell * 0.7, `${r.d.bal}/${r.d.cap}`, r.d.bal ? '#ffe6a8' : '#ff9a8a'); return true; }
  function mirar(t, a, cb, gasta) { if (!isGM()) return; mira = { de: t.id, arma: a, x: null, y: null, soEf: 1, cb: cb || null, gasta: !!gasta }; toast(cb ? `${a.nome}: clique ${a.raio ? 'em qualquer lugar do mapa' : 'no alvo'}. Esc cancela.` : `${a.nome}, só o efeito${gasta && a.dist ? ' (gasta munição)' : ''}: clique no alvo ou em qualquer lugar, quantas vezes quiser. Esc termina.`, { key: 'atq-mira' }); Render.request(); }
  function soEfeito(de, a, alvo, direto) { if (!direto && Escudos.tiro(de, a, alvo)) return; golpe({ arma: a, crit: false }, de, alvo, false); }
  function semMunicao(t, a) {
    Sons.tocar('clique');
    const [x, y] = centro(t); flutua(x, y - Store.scene().cell * 0.6, 'click!', '#c9c9c9');
    toast(`${a.nome} está vazia: ${a.dist.pen ? 'recarregue (no token: Recarregar)' : 'acabou a munição'}.`, { key: 'atq-vazia' });
  }

  /* ================= a mira ================= */
  let mira = null;
  const ativa = () => !!mira;
  function cancelar() { if (!mira) return; const so = mira.soEf && !mira.cb, cb = mira.cb; mira = null; Render.request(); if (cb) Escudos.repinta(); toast(so ? 'Pronto.' : 'Ataque cancelado.', { key: 'atq-mira' }); }
  // (o alvo sob o cursor é achado aqui, quando o mouse mexe — não a cada quadro do mapa)
  function mover(p) {
    if (!mira) return;
    mira.x = p.x; mira.y = p.y;
    const hit = Tools.hitTest(p, { tokensOnly: true, noProps: true }), id = hit && hit.id !== mira.de ? hit.id : null;
    if (id !== mira.alvo) { mira.alvo = id; Render.request(); }      // (o resto segue na animação do mapa, que se segura no mapa pesado)
  }
  function clique(p) {
    if (!mira) return false;
    const hit = Tools.hitTest(p, { tokensOnly: true, noProps: true });
    if (mira.soEf) { const de = Store.get('tokens', mira.de), al = hit && hit.id !== mira.de ? Store.get('tokens', hit.id) : null, c = Store.scene().cell, m = mira; if (!de) { mira = null; return true; } if (m.cb && m.arma.raio) { mira = null; Render.request(); m.cb({ x: p.x, y: p.y }); return true; } if (m.cb) { if (!al) { toast('Clique num token (Esc cancela).', { key: 'atq-mira' }); return true; } mira = null; Render.request(); m.cb(al); return true; } if (m.gasta && !gastou(de, m.arma)) { mira = null; Render.request(); return true; } soEfeito(de, m.arma, al || { x: p.x - c / 2, y: p.y - c / 2, size: 1 }); return true; }
    if (!hit || hit.id === mira.de) { toast('Clique num token para atacar (Esc cancela).', { key: 'atq-mira' }); return true; }
    { const d0 = Store.get('tokens', mira.de), a0 = Store.get('tokens', hit.id), al = mira.arma.al; if (al > 0 && d0 && a0) { const [x0, y0] = centro(d0), [x1, y1] = centro(a0), cel = Store.scene().cell; if (Math.hypot(x1 - x0, y1 - y0) > (al + 0.5 + ((a0.size || 1) + (d0.size || 1)) / 2) * cel) { toast(`Longe demais: ${mira.arma.nome} alcança ${al}.`, { key: 'atq-mira' }); return true; } } }
    const m = mira; mira = null; Render.request();
    const de = Store.get('tokens', m.de), alvo = Store.get('tokens', hit.id);
    if (de && alvo) disparar(de, m.arma, alvo);
    return true;
  }
  function disparar(de, arma, alvo, forca) {
    if (!forca && Espiritual.segura(de, alvo, () => disparar(de, arma, alvo, true))) return;      // (lote 480)
    // a munição sai na hora (o tiro foi dado)
    if (arma.dist && arma.ficha && typeof Fichas !== 'undefined' && Fichas.municao) {
      const r = Fichas.municao(de, arma.id, 'disparar');
      if (!r.ok) { if (/recarregue|acabou/i.test(r.error || '')) semMunicao(de, Object.assign({}, arma, { dist: Object.assign({}, arma.dist, { bal: 0 }) })); else toast(r.error); return; }
      const [x, y] = centro(de); flutua(x, y - Store.scene().cell * 0.7, `${r.d.bal}/${r.d.cap}`, r.d.bal ? '#ffe6a8' : '#ff9a8a');
    }
    // (lote 341) parar os tiros: o tiro que cruza a zona para no ar
    if (arma.dist || /^(bala|flecha|faca)$/.test(arma.an)) {
      const sc = Store.scene(), [x0, y0] = centro(de), [x1, y1] = centro(alvo), p = typeof Especial !== 'undefined' && Especial.tiroParado ? Especial.tiroParado(sc, x0, y0, x1, y1) : null;
      if (p) { som('errou'); flutua(p[0], p[1] - sc.cell * 0.3, 'parou no ar!', '#cfe3ff'); toast(`${arma.nome}: o tiro parou no ar.`, { key: 'atq-parou' }); return; }
    }
    const op = { de: de.id, alvo: alvo.id, arma: { id: arma.id, nome: arma.nome, an: arma.an, dano: arma.dano, atr: arma.atr, el: arma.el } };
    if (isGM()) { preparar(op, null); return; }
    const ok = typeof Nuvem !== 'undefined' && Nuvem.pedirAtq && Nuvem.pedirAtq(Object.assign({ t: 'atq' }, op));
    toast(ok ? `${arma.nome} em ${nomeTok(alvo)}: o mestre abre o confronto.` : 'A mesa precisa estar no ar para atacar.', { key: 'atq-ped' });
  }

  /* ================= o mestre prepara o confronto ================= */
  const comFicha = t => !!(t && typeof Fichas !== 'undefined' && Fichas.ligado(t) && Fichas.podeRolar(t));
  const fixa = t => { try { return Luta.fixaAtual(t); } catch (e) { return 0; } };
  const quemRola = t => { if (!t || !t.owner || t.owner === '*') return 'gm'; return Store.S.players.some(p => p.id === t.owner) ? t.owner : 'gm'; };
  const nomeAtr = k => { try { return (window.TC && TC.rules && TC.rules.NOMES && TC.rules.NOMES[k]) || k; } catch (e) { return k; } };
  const valorMem = new Map();
  /* (lote 338) fx: a fixa escolhida na janela do mestre para este lado (vem da ficha do jogador, ou da última que o
     mestre usou para o token); fica guardada no lado (S.fx) para valer também quando o dado for rolado depois. */
  // o atributo que este token pode mesmo rolar: o pedido; sem ele, a Agilidade; sem ela, o primeiro (a invocação não tem todos)
  const atrVale = (t, k) => { const l = Fichas.rolaveis(t); return l.some(x => x[0] === k) ? k : l.some(x => x[0] === 'AGI') ? 'AGI' : l.length ? l[0][0] : k; };
  function lado(t, k, fx) {
    const f = fx != null ? Math.max(0, Math.round(+fx || 0)) : fixa(t);
    if (comFicha(t)) { const l = Fichas.rolaveis(t), it = l.find(x => x[0] === atrVale(t, k)); return { nome: t.name, tok: t.id, rot: it[1], k: it[0], valor: it[2], fixa: Math.min(f, it[2]), fx: f, quem: quemRola(t), vant: vantDe(t.id) }; }
    const v = valorMem.has(t.id) ? valorMem.get(t.id) : 40;
    return { nome: t.name, tok: t.id, rot: 'Valor', k: '', valor: v, fixa: Math.min(f, v), fx: f, quem: quemRola(t), vant: vantDe(t.id) };
  }
  const fixaDaFicha = t => { try { return comFicha(t) || (typeof Fichas !== 'undefined' && Fichas.ligado(t)) ? Fichas.fixaPadrao(t) : null; } catch (e) { return null; } };
  function preparar(op, quem) {
    const sc = Store.scene(), de = Store.get('tokens', op.de), alvo = Store.get('tokens', op.alvo);
    if (!de || !alvo) return;
    const { field, seg, inSelect } = UI.kit;
    const atrB0 = App.opt.atqAtrB || 'ESQ', st = { atr: op.arma.atr || 'FOR', contra: App.opt.atqContra === 'num' ? 'num' : 'alvo', atrB: atrB0, num: App.opt.atqNum > 0 ? App.opt.atqNum : 20, vA: valorMem.get(de.id) || 40, vB: valorMem.get(alvo.id) || 30, fA: fixaDaFicha(de) != null ? fixaDaFicha(de) : fixa(de), fB: fixaDaFicha(alvo) != null ? fixaDaFicha(alvo) : fixa(alvo) };
    // o que a lista mostra é o que rola: a escolha guardada que este token não tem é trocada aqui (o confronto mostrava Agilidade e rolava Força)
    if (comFicha(de)) st.atr = atrVale(de, st.atr); if (comFicha(alvo)) st.atrB = atrVale(alvo, st.atrB);
    // (lote 407) a vantagem de cada lado, já aqui: vai marcada para a tela da rolagem (onde ainda dá para mudar)
    st.vtA = vantDe(de.id); st.vtB = vantDe(alvo.id);
    const campoVant = (id, chave, quem) => (typeof Luta !== 'undefined' && Luta.vantBox ? field(`Vantagem de ${quem}`, Luta.vantBox(id, st[chave], v => { st[chave] = v; paint(); }), 'stack') : null);
    // (lote 338) a fixa de cada lado: a do jogador vem da ficha dele; o mestre pode mudar aqui (fica lembrada no token)
    const campoFixa = (id, t, chave) => {
      const ff = fixaDaFicha(t);
      return field('Fixando' + (ff != null ? ` (na ficha: ${ff})` : ''), h('input', { id, class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: st[chave],
        title: 'Regra da fixa: rola um dado de (atributo − fixa) lados e soma a fixa',
        oninput: e => { st[chave] = Math.max(0, Math.round(Number(e.target.value) || 0)); try { Luta.guardarFixa(t, st[chave]); } catch (er) { /* sem a luta */ } } }), 'stack');
    };
    // (lote 436) a aba Efeitos: o golpe de quem não tem a habilidade cadastrada
    st.ef = op.arma.ef || ''; st.efR = op.arma.efR || 0.55; const abaEf = !op.modo || op.modo === 'arma' ? EfeitosMestre.aba(st, 'atq-p') : null;
    const corpo = h('div', { class: 'atq-prep' });
    const paint = () => {
      const fa = comFicha(de), fb = comFicha(alvo);
      corpo.replaceChildren(...[
        h('p', { class: 'atq-prep-q', text: (op.modo === 'disputa' ? `Disputa: ${de.name} × ${alvo.name}` : op.modo === 'hab' ? `${de.name} usa ${op.arma.nome} em ${alvo.name}` : `${de.name} ataca ${alvo.name} com ${op.arma.nome}`) + `${quem ? ' (pedido de ' + ((Store.S.players.find(p => p.id === quem) || {}).name || 'jogador') + ')' : ''}.` }),
        abaEf,
        (se => (se && (!op.modo || op.modo === 'arma') ? h('button', { type: 'button', class: 'btn primary atq-esc', id: 'atq-esc', title: 'O golpe para na borda dele, e você decide a batida', onclick: () => { UI.closeModal(); Escudos.tiro(de, op.arma, alvo, () => preparar(op, quem)); } }, `Há ${Escudos.nome(se.e).toLowerCase()} no caminho: bater nele`) : null))(Escudos.entre(centro(de), centro(alvo))),      // (lote 510)
        (cb => (cb ? h('p', { class: 'atq-cob', id: 'atq-cob', text: `Meia cobertura: há ${cb.toLowerCase()} entre os dois. Se o golpe for à distância, a Defesa sobe 1 tier.` }) : null))(Arremesso.cobre(sc, de, alvo)),      // (lote 441)
        field(`${de.name} rola`, fa ? inSelect('atq-p-a', st.atr, Fichas.rolaveis(de).map(x => [x[0], `${x[1]} · ${x[2]}`]), v => { st.atr = v; })
          : h('input', { id: 'atq-p-va', class: 'in num', type: 'number', min: 1, max: 100000, value: st.vA, oninput: e => { st.vA = Math.max(1, Math.round(Number(e.target.value) || 1)); } }), 'stack'),
        campoFixa('atq-p-fa', de, 'fA'),
        campoVant('atq-p-vta', 'vtA', de.name),
        field('Contra', seg('atq-p-contra', st.contra, [['alvo', 'O alvo rola'], ['num', 'Um número a vencer']], v => { st.contra = v; paint(); }), 'stack'),
        st.contra === 'alvo'
          ? field(`${alvo.name} rola`, fb ? inSelect('atq-p-b', st.atrB, Fichas.rolaveis(alvo).map(x => [x[0], `${x[1]} · ${x[2]}`]), v => { st.atrB = v; st.mexeuB = 1; })
            : h('input', { id: 'atq-p-vb', class: 'in num', type: 'number', min: 1, max: 100000, value: st.vB, oninput: e => { st.vB = Math.max(1, Math.round(Number(e.target.value) || 1)); } }), 'stack')
          : null,
        st.contra === 'alvo' ? campoVant('atq-p-vtb', 'vtB', alvo.name) : null,
        st.contra === 'alvo' ? campoFixa('atq-p-fb', alvo, 'fB')
          : field('Precisa tirar (ou mais)', h('input', { id: 'atq-p-num', class: 'in num', type: 'number', min: 1, max: 100000, value: st.num, oninput: e => { st.num = Math.max(1, Math.round(Number(e.target.value) || 1)); } }), 'stack')].filter(Boolean));
    };
    paint();
    UI.modal({
      title: op.modo === 'disputa' ? 'Preparar a disputa' : 'Preparar o confronto', body: corpo,
      onCancel: () => { recusou(op, quem); if (op.aoCancelar) op.aoCancelar(); },
      actions: [{ label: op.local ? 'Cancelar' : 'Recusar', run: () => { recusou(op, quem); if (op.aoCancelar) op.aoCancelar(); } }, !op.modo || op.modo === 'arma' ? { label: 'Só o efeito', title: 'Solta o golpe na tela de todos, sem dado e sem dano', run: () => { if (st.ef) { const [x, y] = centro(alvo); EfeitosMestre.lancar(st.ef, x, y, { r: st.efR || 0.55, f: 'circ' }, de); } else soEfeito(de, op.arma, alvo); } } : null, { label: op.modo === 'disputa' ? 'Abrir a disputa' : 'Abrir o confronto', kind: 'primary', run: () => {
        App.opt.atqContra = st.contra; if (st.mexeuB) App.opt.atqAtrB = st.atrB; App.opt.atqNum = st.num; if (op.modo === 'disputa') App.opt.atqAtrDisp = st.atr;
        if (!comFicha(de)) valorMem.set(de.id, st.vA);
        if (!comFicha(alvo) && st.contra === 'alvo') valorMem.set(alvo.id, st.vB);
        const a = lado(de, st.atr, st.fA);
        const b = st.contra === 'num' ? { num: st.num } : lado(alvo, st.atrB, st.fB);
        a.vant = st.vtA || 0; guardarVant(de.id, a.vant); if (b.num == null) { b.vant = st.vtB || 0; guardarVant(alvo.id, b.vant); }      // (lote 407)
        const id = uid('cf');
        if (op.aoFim) retornos.set(id, op.aoFim);      // (lote 355) o que fazer com o resultado (só no aparelho do mestre)
        abrir(Object.assign({ id, cena: sc.id, de: de.id, alvo: alvo.id, arma: op.arma, a, b, ra: null, rb: null, fim: null, quem: quem || null }, st.ef && abaEf ? { arma: Object.assign({}, op.arma, { ef: st.ef, efR: st.efR }) } : {}, op.modo && op.modo !== 'arma' ? { modo: op.modo } : {}));
      } }].filter(Boolean),
    });
  }
  /* (lote 349) a vantagem de cada lado do confronto. Antes de rolar, o mestre muda a de qualquer lado; o jogador, a do
     lado dele (o pedido vai ao mestre). As duas marcadas se anulam. */
  const vtDe = r => (r && (r.vant === 1 || r.vant === -1) && r.t2 != null ? ` · ${r.vant > 0 ? 'vantagem' : 'desvantagem'}: ${r.total} e ${riscado(r.t2)}` : r && r.vant === 2 ? ' · vantagem e desvantagem se anularam' : '');
  const vtNome = v => (v === 1 ? 'com vantagem' : v === -1 ? 'com desvantagem' : v === 2 ? 'vantagem e desvantagem: se anulam' : '');
  function mudarVant(L, v) {
    if (!C || C['r' + L] || !C[L] || C[L].num != null) return;
    if (!(v === 1 || v === -1 || v === 2)) v = 0;
    if (!isGM()) { const ok = typeof Nuvem !== 'undefined' && Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqVant', id: C.id, lado: L, v }); if (!ok) toast('A mesa precisa estar no ar.'); else { C[L].vant = v; desenharTela(); } return; }
    C[L].vant = v; guardarVant(C[L].tok, v); desenharTela(); pub({ s: 'conf', c: C });
  }
  /* (lote 355) A mesma tela do confronto para as habilidades e para a Disputa (tecla C): modo 'hab' (a habilidade em
     um alvo: o resultado volta para quem chamou, que aplica) e 'disputa' (dois tokens, sem dano). Só o mestre abre. */
  const retornos = new Map();
  function disputar(de, alvo, o = {}) {
    if (!isGM()) { toast('A disputa pelo mapa é do mestre.'); return false; }
    if (!de || !alvo) return false;
    preparar({ de: de.id, alvo: alvo.id, local: true, modo: o.modo || 'disputa', aoFim: Previa.prende(o.aoFim) || null, aoCancelar: Previa.prende(o.aoCancelar) || null,
      arma: { nome: o.nome || 'Disputa', atr: o.atr || (App.opt.atqAtrDisp || 'FOR'), an: o.an || null, el: o.el || '' } }, null);
    return true;
  }
  /* (lote 355) O valor de um lado, escrito à mão (por cima da ficha ou do que estava): o mestre muda qualquer lado;
     o jogador, o lado dele (o pedido vai ao mestre). A fixa não passa do valor. */
  function mudarValor(L, v, f) {
    if (!C || C['r' + L] || !C[L] || C[L].num != null) return;
    v = Math.max(1, Math.min(100000, Math.round(Number(v) || 0))); f = Math.max(0, Math.round(Number(f) || 0));
    if (!(v >= 1)) return;
    if (!isGM()) { const ok = typeof Nuvem !== 'undefined' && Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqValor', id: C.id, lado: L, v, f }); if (!ok) toast('A mesa precisa estar no ar.'); return; }
    const S = C[L];
    if (!S.man) S.orig = { rot: S.rot, valor: S.valor, fixa: S.fixa };
    Object.assign(S, { man: 1, rot: 'Valor escrito', valor: v, fixa: Math.min(f, v) });
    desenharTela(); pub({ s: 'conf', c: C });
  }
  function voltarValor(L) {
    if (!C || C['r' + L] || !C[L] || !C[L].man) return;
    if (!isGM()) { const ok = typeof Nuvem !== 'undefined' && Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqValor', id: C.id, lado: L, volta: 1 }); if (!ok) toast('A mesa precisa estar no ar.'); return; }
    const S = C[L]; Object.assign(S, S.orig || {}); delete S.man; delete S.orig;
    desenharTela(); pub({ s: 'conf', c: C });
  }
  function recusou(op, quem) { if (quem) pub({ s: 'recusado', para: quem, arma: op.arma.nome }); }

  /* ================= o confronto (o mestre manda; todos veem) ================= */
  let C = null, tela = null;
  const visto = { a: false, b: false, fim: false }, anim = { a: false, b: false };
  function pub(o) { if (isGM() && typeof Nuvem !== 'undefined' && Nuvem.atqPing) Nuvem.atqPing(o); }
  function abrir(c) { C = c; visto.a = visto.b = visto.fim = false; desenharTela(); pub({ s: 'conf', c: C }); }
  // o mestre rola (o dele, ou pelo jogador que pediu)
  function rolarLado(L) {
    if (!C || C['r' + L]) return;
    const S = C[L]; if (!S || S.num != null) return;
    // o valor de agora (a ficha pode ter mudado)
    const t = Store.get('tokens', S.tok);
    if (t && comFicha(t) && S.k) { const it = Fichas.rolaveis(t).find(x => x[0] === S.k); if (it) { S.valor = it[2]; S.fixa = Math.min(S.fx != null ? S.fx : fixa(t), it[2]); } }
    let r = Combate.rolarFixa(S.valor, S.fixa, S.vant || 0);      // (lote 349) com vantagem ou desvantagem
    if (!r.ok) { toast(r.error); return; }
    if (typeof Especial !== 'undefined') r = Especial.noDado(S.tok, r);      // (lote 322) a premonição
    C['r' + L] = Object.assign({ total: r.total, d: r.dieValue, die: r.die, fixa: r.fixa }, r.vant ? { vant: r.vant } : {}, r.outro != null ? { t2: r.outro, d2: r.outroD } : {});      // (lote 359) d2: o outro dado
    const pronto = C.ra && (C.b.num != null || C.rb);
    if (pronto) {
      const alvoN = C.b.num != null ? C.b.num : C.rb.total;
      C.crit = !!(C.ra.die > 1 && C.ra.d === C.ra.die);
      if (C.ra.total >= (C.b.num != null ? C.b.num : C.rb.total) && typeof Especial !== 'undefined' && Especial.certeiro && Especial.certeiro(C.a.tok)) { C.crit = true; C.certeiro = true; }   // (lote 341) o golpe certeiro
      C.falha = !!(C.ra.die > 1 && C.ra.d === 1);
      C.fim = C.ra.total > alvoN ? 'acertou' : C.ra.total < alvoN ? 'errou' : 'empate';
      if (C.b.num != null && C.ra.total === alvoN) C.fim = 'acertou';      // (o número: "tirar ou mais")
      registrar(); C.esp = seguraRf();
    }
    desenharTela(); pub({ s: 'conf', c: C });
    if (pronto && C.fim !== 'empate') agenda(C, C.esp || (C.modo ? 4600 : 2300));      // (lote 355) sem a janela do dano: o veredito fica na tela um pouco
  }
  /* (lote 545) REFORJAR O DESTINO: quem já rolou rola de novo, e vale o dado novo. Gasta 1 da barra "Reforjar" (Reforjar Destino) de quem
     rola. O jogador reforja o lado dele; o mestre, qualquer um, e o NPC que não tem a barra reforja de graça, se o mestre quiser.
     Se quem perdeu pode reforjar, o confronto espera um pouco (C.esp) antes de seguir; "Fica assim" segue na hora. C.rf conta quantas
     vezes cada lado reforjou, C.giro cancela a espera de antes. */
  const barraRf = t => (t && Array.isArray(t.bars) ? t.bars.findIndex(b => b && /^\s*reforjar/i.test(b.n || '')) : -1), agenda = (c, ms) => { const g = c.giro | 0; setTimeout(() => { if ((c.giro | 0) === g) depois(c); }, ms); };
  // → { tem (quantas ainda), livre (o NPC sem a barra) } ou null
  function podeRf(L) { const S = C && C[L]; if (!S || S.num != null || !C['r' + L] || !(C['r' + L].die > 1) || C.dano) return null; const t = Store.get('tokens', S.tok), i = barraRf(t); if (i >= 0) return { tem: Math.floor(Number(t.bars[i].v) || 0) }; return S.quem === 'gm' ? { tem: 1, livre: 1 } : null; }
  const seguraRf = () => { const perdeu = C.fim === 'errou' ? 'a' : C.fim === 'acertou' ? 'b' : null, p = perdeu && podeRf(perdeu); return p && p.tem > 0 ? (p.livre ? 5000 : 9000) : 0; };
  function reforjar(L) {
    const p = podeRf(L); if (!p || p.tem < 1 || anim[L]) return false;
    if (!isGM()) { if (!euRolo(C[L])) return false; const ok = Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqReforja', id: C.id, lado: L }); if (!ok) toast('A mesa precisa estar no ar.'); else for (const b of tela ? tela.querySelectorAll('.atq-rf button, .atq-seg button') : []) b.disabled = true; return !!ok; }
    const S = C[L], t = Store.get('tokens', S.tok), i = barraRf(t), antes = C['r' + L].total;
    if (i >= 0) { Store.tx('Reforjar o destino', () => Store.upd('tokens', t.id, { bars: t.bars.map((x, j) => (j === i ? barWith(x, { v: Math.max(0, p.tem - 1) }) : x)) })); }      // (a ficha acompanha sozinha)
    try { if (Ext.roll) Ext.roll({ kind: 'aviso', titulo: 'Reforjar o destino', resumo: `${S.nome} tinha tirado ${antes} e rola de novo.` + (p.livre ? '' : p.tem === 2 ? ' Falta 1.' : ` ${p.tem > 1 ? 'Faltam ' + (p.tem - 1) : 'Acabou'}.`), oculto: !!(t && t.hidden) }); } catch (e) { /* sem a mesa */ }
    C.giro = (C.giro | 0) + 1; C.rf = Object.assign({}, C.rf, { [L]: ((C.rf || {})[L] || 0) + 1 }); for (const k of ['r' + L, 'fim', 'crit', 'falha', 'certeiro', 'esp']) delete C[k]; visto[L] = visto.fim = false; if (tela) tela.classList.remove('acertou', 'errou', 'crit');
    rolarLado(L); return true;
  }
  function segue() { if (!C || !C.esp || !C.fim) return; if (!isGM()) { Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqSegue', id: C.id }); for (const b of tela ? tela.querySelectorAll('.atq-seg button') : []) b.disabled = true; return; } C.giro = (C.giro | 0) + 1; depois(C); }
  // os botões, quando o dado pousa
  function pintaRf() {
    if (!C || !tela) return;
    for (const L of ['a', 'b']) { const el = tela.querySelector('#atq-rf-' + L); if (!el) continue; const p = visto[L] && !anim[L] ? podeRf(L) : null, meu = p && (isGM() || euRolo(C[L])), n = (C.rf || {})[L];
      el.replaceChildren(...[n ? h('small', { text: n > 1 ? `reforjado ${n} vezes` : 'reforjado' }) : null, meu ? h('button', { type: 'button', class: 'atq-por', id: 'atq-rfb-' + L, disabled: p.tem > 0 ? null : true, title: 'Rola este dado de novo. Vale o novo, mesmo se for pior.', onclick: () => reforjar(L), text: p.livre ? 'Rolar de novo' : `Reforjar destino (${p.tem})` }) : null].filter(Boolean)); }
    const s = tela.querySelector('#atq-seg'), quer = C.esp && C.fim && visto.fim && !['a', 'b'].some(L => anim[L]) && (isGM() || ['a', 'b'].some(L => euRolo(C[L]) && podeRf(L)));
    if (s && !!quer !== !!s.firstChild) s.replaceChildren(...(quer ? [h('button', { type: 'button', class: 'atq-por', id: 'atq-segue', onclick: segue, text: 'Fica assim' }), h('i', { style: { animationDuration: Math.max(1000, C.esp - 1800) + 'ms' } })] : []));
  }
  /* (lote 407) O mestre muda o número a vencer: antes de rolar, só troca; depois de rolar, o resultado é refeito e a
     mesa fica sabendo ("o mestre mudou de 21 para 19"). Enquanto ele mexe no campo, o veredito espera. */
  function mudarNum(v) {
    if (!C || !isGM() || !C.b || C.b.num == null) return;
    v = Math.max(1, Math.min(100000, Math.round(Number(v) || 0))); if (!(v >= 1) || v === C.b.num) return;
    const antes = C.b.num; if (C.numAntes == null) C.numAntes = antes;
    C.b.num = v;
    if (C.ra) {
      const fim0 = C.fim; C.fim = C.ra.total >= v ? 'acertou' : 'errou';
      if (C.fim === 'acertou' && typeof Especial !== 'undefined' && Especial.certeiro && Especial.certeiro(C.a.tok)) { C.crit = true; C.certeiro = true; }
      try { if (Ext.roll) Ext.roll({ kind: 'aviso', titulo: (C.modo === 'disputa' ? 'Disputa' : 'Confronto') + ' · o número mudou', resumo: `O mestre mudou o número de ${antes} para ${v}. ${C.a.nome} tirou ${C.ra.total}: ${C.fim === 'acertou' ? (C.modo ? 'venceu' : 'acertou') : (C.modo ? 'perdeu' : 'errou')}.`, oculto: !!(Store.get('tokens', C.de) || {}).hidden }); } catch (e) { /* sem a mesa */ }
      if (!fim0 || fim0 === 'empate') agenda(C, C.modo ? 4600 : 2300);
    }
    desenharTela(); pub({ s: 'conf', c: C });
  }
  function decidirEmpate(fim) { if (!C || C.fim !== 'empate') return; C.fim = fim; desenharTela(); C.esp = 0; pub({ s: 'conf', c: C }); agenda(C, 900); }
  function registrar() {
    if (typeof Ext === 'undefined' || !Ext.roll) return;
    const como = r => (r.die ? `${r.d} no d${r.die}${r.fixa ? ' + ' + r.fixa : ''}` : 'fixa total') + vtDe(r);
    const b = C.b.num != null ? `precisava de ${C.b.num}` : `${C.b.nome} (${C.b.rot} ${C.b.valor}): ${C.rb.total} (${como(C.rb)})`;
    const res = C.modo ? (C.fim === 'acertou' ? C.a.nome + ' venceu' : C.fim === 'errou' ? (C.b.num != null ? C.a.nome + ' perdeu' : C.b.nome + ' venceu') : 'empate') : C.fim === 'acertou' ? (C.crit ? 'acertou em cheio (crítico)' : 'acertou') : C.fim === 'errou' ? 'errou' : 'empate';
    try { Ext.roll({ kind: 'aviso', titulo: (C.modo === 'disputa' ? 'Disputa' : 'Confronto') + (C.modo === 'disputa' && C.arma.nome === 'Disputa' ? '' : ' · ' + C.arma.nome), resumo: `${C.a.nome} (${C.a.rot} ${C.a.valor}): ${C.ra.total} (${como(C.ra)}) × ${b} → ${res}.` }); } catch (e) { console.error(e); }
  }
  // depois do veredito: errou → o tiro passa; acertou → o dano (o mestre)
  function depois(c) {
    if (!isGM() || C !== c) return;
    if (c.segura) { setTimeout(() => depois(c), 700); return; }      // (lote 407) o mestre está mudando o número
    const de = Store.get('tokens', c.de), alvo = Store.get('tokens', c.alvo);
    // (lote 355) a disputa e a habilidade: sem a janela do dano da arma; o resultado volta para quem chamou
    if (c.modo) {
      const cb = retornos.get(c.id); retornos.delete(c.id);
      if (c.modo === 'hab' && de && alvo && c.arma.an) golpe(c, de, alvo, c.fim !== 'acertou');
      fechar();
      if (cb) { try { cb({ venceu: c.fim === 'acertou', crit: !!c.crit, a: c.ra ? c.ra.total : null, b: c.b.num != null ? c.b.num : c.rb ? c.rb.total : null }); } catch (e) { console.error(e); } }
      return;
    }
    if (c.fim === 'errou' || !de || !alvo) { if (de && alvo) { golpe(c, de, alvo, true); if (!bloqueou(c)) setTimeout(() => Empurrao.esquivou([alvo.id], centro(de)), 500); } fechar(); return; }      // (lote 459) quem desvia escolhe para onde
    c.dano = 1; fecharTela(true);
    const arma = c.arma;
    let rolarDano = null;
    /* (lote 383) o atributo do dano: vem marcado o da arma, e a janela deixa trocar pelos 5 de ataque, com tudo (total) ou
       só o da ficha, sem itens (base). */
    if (!(arma.dano > 0) && comFicha(de)) {
      const k = /^(FOR|DES|VIT|CAN|AGI)$/.test(arma.atr) ? arma.atr : 'FOR', ops = Fichas.atributosDeDano ? Fichas.atributosDeDano(de) : [], it = ops.find(x => x[0] === k);
      if (it) rolarDano = { k, base: false, opcoes: ops.map(x => ({ k: x[0], rot: x[1], total: x[2], base: x[3] })), fx: fixa(de), rot: it[1], valor: it[2], fixa: Math.min(fixa(de), it[2]), vant: vantDe(de.id) };
    }
    Luta.ataque([alvo], {
      de: de.id, ef: arma.ef || '', efR: arma.efR,      // (lote 436)
      dano: arma.dano > 0 ? arma.dano : '', nome: arma.nome, el: arma.el || '', titulo: `${de.name} → ${alvo.name}`,
      rolarDano: rolarDano ? Object.assign({
        // escolher o atributo (k) e se é o base: muda o valor e a fixa do rolar
        escolher(k, base) { const o = this.opcoes.find(x => x.k === k); if (!o) return; this.k = k; this.base = !!base; this.rot = o.rot + (base ? ' (base)' : ''); this.valor = base ? o.base : o.total; this.fixa = Math.min(this.fx, this.valor); },
        rolar(vt) { const rd = this, r = Combate.rolarFixa(rd.valor, rd.fixa, vt || 0); if (r.ok) { const tit = 'Dano · ' + arma.nome + ' · ' + rd.rot, rr = Object.assign({ total: r.total, d: r.dieValue, die: r.die, fixa: r.fixa }, r.vant ? { vant: r.vant } : {}, r.outro != null ? { t2: r.outro } : {}); dadoSolo({ titulo: tit, r: rr }); pub({ s: 'dado', titulo: tit, r: rr }); } return r; } }, rolarDano) : null,
      animar: () => { golpe(c, de, alvo, false); return 380; },
      depois: (linhas, barra) => {
        for (const l of linhas) if (l.final > 0) { const t = Store.get('tokens', l.t.id), i = t ? Combate.barraDe(t, barra) : -1; ContaGolpe.conta(Store.get('tokens', de.id) || de, null, l.final, 0, i >= 0 && Number(t.bars[i].v) <= 0); }      // (lote 507)
        for (const l of linhas) if (l.final > 0) ItensFx.acertou(Store.get('tokens', de.id), l.t.id, arma.ficha ? arma.id : null);      // (lote 532) os itens de quem acertou
        // o golpe final: a barra (Vida) chegou a zero
        for (const l of linhas) { const t = Store.get('tokens', l.t.id), i = t ? Combate.barraDe(t, barra) : -1; if (t && i >= 0 && l.final > 0 && Number(t.bars[i].v) <= 0) { abatido(t.id); pub({ s: 'abatido', tok: t.id }); } }
        fechar();
      },
      aoCancelar: () => fechar(),
    });
  }
  // (lote 339) o id do confronto vai em "cf": o "id" do sinal é trocado pelo da mesa (era por isso que a tela ficava
  // aberta nos jogadores depois do dano)
  function fechar() { fecharTela(); if (C) pub({ s: 'fim', cf: C.id }); C = null; }
  // o golpe no mapa (para todos): o tiro, o corte; errou: passa ao lado
  const bloqueou = c => !!(c && c.b && c.b.k === 'BLQ' && c.fim === 'errou');      // (lote 510) defendeu rolando Bloqueio: o golpe bate nele e para
  function golpe(c, de, alvo, errou) {
    if (errou && bloqueou(c)) { const [a, b] = centro(de), [X, Y] = centro(alvo), an = Math.atan2(Y - b, X - a), r = (alvo.size || 1) * Store.scene().cell * 0.5, s1 = Store.scene().cell / 2; golpe({ arma: c.arma, crit: false }, de, { x: X - Math.cos(an) * r - s1, y: Y - Math.sin(an) * r - s1, size: 1 }, false); setTimeout(() => { Escudos.noCorpo(alvo, de, '', ({ bala: 4, flecha: 4, faca: 4, corte: 2, garra: 2 })[c.arma.an] || 3, c.arma.el); flutua(X, Y - Store.scene().cell * 0.6, 'Bloqueou!', '#cfe3ff'); }, /^(bala|flecha|faca)$/.test(c.arma.an) ? 140 : 60); return; }
    if (de.id && c.modo !== 'hab') Fichas.atacouEq(de.id, alvo && alvo.id);      // (lote 543) a carta que quebra ao atacar
    const [x0, y0] = centro(de), [ax, ay] = centro(alvo), sc = Store.scene();
    let x1 = ax, y1 = ay;
    if (errou) { const ang = Math.atan2(ay - y0, ax - x0) + (Math.random() < 0.5 ? 0.35 : -0.35), L = Math.hypot(ax - x0, ay - y0) + sc.cell * 1.6; x1 = x0 + Math.cos(ang) * L; y1 = y0 + Math.sin(ang) * L; }
    const COR = { FOGO: '#ff8a3a', GELO: '#9ad8ff', TROVAO: '#ffe45c', AGUA: '#5aa8ff', PLANTA: '#7fd36a', VENTO: '#cfe9df', LUZ: '#fff1a8', SOMBRAS: '#9b7bd6', PSI: '#e58bd8', PEDRA: '#b59a78' };
    const f = { x0, y0, x1, y1, r: 0, c: COR[c.arma.el] || (c.arma.an === 'bala' ? '#ffe08a' : '#f2f2f2'), an: ARMAS_AN.has(c.arma.an) ? c.arma.an : 'corte', er: errou ? 1 : 0, cr: !errou && c.crit ? 1 : 0, tk: alvo.id };
    // (lote 322) pelo portal (com "tiros e magias"): o tiro entra num círculo e sai pelo outro
    const via = typeof Especial !== 'undefined' && (f.an === 'bala' || f.an === 'flecha' || f.an === 'faca') ? Especial.viaPortal(sc, x0, y0, x1, y1) : null;
    if (via) {
      const f1 = Object.assign({}, f, { x1: via.a[0], y1: via.a[1], er: 0, cr: 0, tk: undefined, np: 1 });
      efeitoLocal(f1); if (typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f1, null);
      setTimeout(() => { const f2 = Object.assign({}, f, { x0: via.b[0], y0: via.b[1] }); efeitoLocal(f2); if (typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f2, null); }, 160);
      return;
    }
    efeitoLocal(f);
    if (typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f, null);
  }
  // o efeito chegou (aqui, ou de um sinal do mestre)
  function efeitoLocal(f) {
    if (!App.habFx) App.habFx = [];
    App.habFx.push(Object.assign({}, f, { t0: performance.now(), seed: Math.random() * 6 })); if (App.habFx.length > 6) App.habFx.shift();
    // (lote 528: o som sai com a animação, em Sons.fx)
    const sc = Store.scene(), voo = f.an === 'bala' ? 120 : (f.an === 'flecha' || f.an === 'faca') ? 330 : 120;
    if (f.np) return;      // (lote 322) a primeira perna do tiro pelo portal: só entra no círculo
    setTimeout(() => {
      if (f.er) { flutua(f.x1, f.y1 - sc.cell * 0.4, 'Errou!', '#d8d8d8'); return; }
      const t = f.tk ? Store.get('tokens', f.tk) : null;
      if (t && !(App.efTok && App.efTok[t.id] && App.efTok[t.id].k === 'abatido')) { const ang = Math.atan2(f.y1 - f.y0, f.x1 - f.x0); App.efTok = App.efTok || {}; App.efTok[t.id] = { k: 'tranco', t0: performance.now(), dx: Math.cos(ang) * sc.cell * (f.cr ? 0.45 : 0.25), dy: Math.sin(ang) * sc.cell * (f.cr ? 0.45 : 0.25) }; }
      if (f.cr) { som('critico'); flutua(f.x1, f.y1 - sc.cell * 0.9, 'CRÍTICO!', '#ffd447', 1.6); try { if (typeof Marcas !== 'undefined') Marcas.tela('treme'); } catch (e) { /* sem tremor */ } }
      Render.request();
    }, voo);
  }
  function abatido(tokId) {
    const t = Store.get('tokens', tokId); if (!t) return;
    App.efTok = App.efTok || {}; App.efTok[tokId] = { k: 'abatido', t0: performance.now() }; App.ultimoAbatido = tokId;
    if (!Sons.foiTiro()) Sons.lista([['pancada', 0], ['tambor', 60], ['carne', 120, .5]]);
    const [x, y] = centro(t); flutua(x, y - Store.scene().cell * 1.1, 'ABATIDO', '#ff6a5a', 1.5);
    const v = h('div', { class: 'atq-vinheta' }); document.body.append(v); setTimeout(() => v.remove(), 1700);
    Render.request();
  }
  // um texto que sobe e some no mapa (o "click!", o "Errou!", o "5/6")
  const textos = [];
  function flutua(x, y, txt, cor, tam) { textos.push({ x, y, txt, cor, tam: tam || 1, t0: performance.now() }); if (textos.length > 12) textos.shift(); Render.request(); }

  /* ================= a tela de confronto (o desenho, igual para todos) ================= */
  const avatar = t => { try { return UI.kit.tokenAvatar(t); } catch (e) { return h('span', { class: 'atq-av', text: String(t && t.name || '?').slice(0, 2) }); } };
  function fecharTela(manter) { if (tela) { tela.remove(); tela = null; } if (!manter) { clearTimeout(fecharTela.tm); } }
  const euRolo = S => S && S.quem && (S.quem === 'gm' ? isGM() : !isGM() && S.quem === App.viewer);
  function pedirRolar(L) {
    if (isGM()) { rolarLado(L); return; }
    const ok = typeof Nuvem !== 'undefined' && Nuvem.pedirAtq && Nuvem.pedirAtq({ t: 'atqRolar', id: C.id, lado: L });
    if (!ok) toast('A mesa precisa estar no ar.');
    else { const b = tela && tela.querySelector('#atq-rolar-' + L); if (b) { b.disabled = true; b.textContent = 'Rolando…'; } }
  }
  function valorManual(L, S) {
    const iv = h('input', { class: 'atq-mv-in', id: 'atq-mv-' + L, type: 'number', min: 1, max: 100000, step: 1, placeholder: String(S.valor), 'aria-label': 'Valor escrito à mão', title: 'Escreva o valor (passa por cima da ficha)' });
    const ifx = h('input', { class: 'atq-mv-in fx', id: 'atq-mf-' + L, type: 'number', min: 0, max: 100000, step: 1, value: String(S.fixa || 0), 'aria-label': 'Fixando', title: 'Fixando' });
    const usar = () => { if (Number(iv.value) >= 1) mudarValor(L, iv.value, ifx.value); };
    iv.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); usar(); } });
    ifx.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); usar(); } });
    return h('div', { class: 'atq-mv' }, h('span', { class: 'atq-mv-l', text: 'Valor' }), iv, h('span', { class: 'atq-mv-l', text: 'fixa' }), ifx,
      h('button', { type: 'button', class: 'atq-mv-b', id: 'atq-mv-ok-' + L, text: 'Usar', onclick: usar }),
      S.man ? h('button', { type: 'button', class: 'atq-mv-b', id: 'atq-mv-volta-' + L, text: 'Voltar à ficha', onclick: () => voltarValor(L) }) : null);
  }
  function desenharTela() {
    if (!C) { fecharTela(); return; }
    const sc = Store.scene(); if (C.cena && C.cena !== sc.id) return;
    const de = Store.get('tokens', C.de), alvo = Store.get('tokens', C.alvo);
    const novo = !tela;
    if (novo) { tela = h('div', { class: 'atq-conf', role: 'dialog', 'aria-label': 'Confronto' }); document.body.append(tela); som('pousou'); }
    const ladoEl = (L, t) => {
      const S = C[L], r = C['r' + L];
      // (lote 407) o número a vencer: o mestre muda a qualquer hora (antes ou depois de rolar; o resultado é refeito)
      if (S.num != null) return h('div', { class: 'atq-l atq-l-num' }, h('div', { class: 'atq-ln', text: 'Precisa tirar' }),
        isGM() ? h('input', { class: 'in num atq-num-in', id: 'atq-num-in', type: 'number', min: 1, max: 100000, value: S.num, title: 'O mestre pode mudar o número a qualquer hora',
          onfocus: () => { if (C) C.segura = true; }, onblur: () => { if (C) setTimeout(() => { if (C) delete C.segura; }, 400); },
          onchange: e => mudarNum(e.target.value), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); mudarNum(e.target.value); e.target.blur(); } } })
          : h('div', { class: 'atq-dado atq-num', text: String(S.num) }),
        h('div', { class: 'atq-lr', text: 'ou mais' + (C.numAntes != null && C.numAntes !== S.num ? ` (era ${C.numAntes})` : '') }));
      const quemN = S.quem === 'gm' ? 'o mestre' : ((Store.S.players.find(p => p.id === S.quem) || {}).name || 'o jogador');
      return h('div', { class: 'atq-l', 'data-l': L },
        t ? avatar(t) : null,
        h('div', { class: 'atq-ln', text: S.nome }),
        h('div', { class: 'atq-lr', text: `${S.rot} ${S.valor}` + (S.valor - S.fixa > 0 ? ` · 1d${S.valor - S.fixa}${S.fixa ? ' + ' + S.fixa : ''}` : ' · fixa total') }),
        // (lote 355) o valor à mão: por cima da ficha ou do que estava (o mestre em qualquer lado; o jogador no dele)
        !r && (isGM() || euRolo(S)) ? valorManual(L, S) : null,
        // (lote 349) a vantagem: antes de rolar, as caixinhas (para quem pode mexer) ou o selo; depois, a rolagem que saiu
        !r && (isGM() || euRolo(S)) && Luta.vantBox ? h('div', { class: 'atq-vd' }, Luta.vantBox('atq-v-' + L, S.vant || 0, v => mudarVant(L, v), true))
          : !r && S.vant ? h('div', { class: 'atq-vt', id: 'atq-vt-' + L, text: vtNome(S.vant) })
          : r && r.vant ? h('div', { class: 'atq-vt', id: 'atq-vt-' + L, text: visto[L] && !anim[L] ? vtDe(r).replace(/^ · /, '') : '' }) : null,      // (lote 359) a linha fica; o texto entra quando o dado pousa
        // (lote 359) com vantagem ou desvantagem, dois dados: o que vale e o outro (apagado e riscado quando pousa)
        dois(L, S, r) ? h('div', { class: 'atq-dados' },
          h('div', { class: 'atq-dado' + (!r ? ' vazio' : anim[L] ? ' rolando' : visto[L] ? ' pousou' + (r.die > 1 && r.d === r.die ? ' max' : '') + (r.die > 1 && r.d === 1 ? ' min' : '') : ' vazio'), id: 'atq-dado-' + L, text: r && visto[L] && !anim[L] ? String(r.die ? r.d : r.total) : '?' }),
          h('div', { class: 'atq-dado' + (!r ? ' vazio' : anim[L] ? ' rolando' : visto[L] ? ' pousou descartado' : ' vazio'), id: 'atq-dado2-' + L, title: 'O dado que não valeu', text: r && visto[L] && !anim[L] && r.d2 != null ? String(r.d2) : '?' }))
        : h('div', { class: 'atq-dado' + (!r ? ' vazio' : anim[L] ? ' rolando' : visto[L] ? ' pousou' + (r.die > 1 && r.d === r.die ? ' max' : '') + (r.die > 1 && r.d === 1 ? ' min' : '') : ' vazio'), id: 'atq-dado-' + L, text: r && visto[L] && !anim[L] ? String(r.die ? r.d : r.total) : '?' }),
        h('div', { class: 'atq-tot', id: 'atq-tot-' + L, text: r && visto[L] && !anim[L] ? `= ${r.total}` : '' }), h('div', { class: 'atq-rf', id: 'atq-rf-' + L }),
        r ? null : euRolo(S) ? h('button', { type: 'button', class: 'atq-rolar', id: 'atq-rolar-' + L, onclick: () => pedirRolar(L), text: '🎲 Rolar' })
          : h('div', { class: 'atq-esp' }, h('span', { text: `esperando ${quemN}…` }), isGM() ? h('button', { type: 'button', class: 'atq-por', id: 'atq-por-' + L, onclick: () => rolarLado(L), text: 'rolar por ele' }) : null));
    };
    const ver = h('div', { class: 'atq-ver', id: 'atq-ver' });
    tela.replaceChildren(h('div', { class: 'atq-card' },
      h('div', { class: 'atq-tit' }, h('span', { class: 'atq-ic atq-ic-' + (C.arma.an || 'corte'), 'aria-hidden': 'true' }), h('span', { text: C.modo === 'disputa' ? `Disputa · ${C.a.nome} × ${C.b.num != null ? (alvo ? alvo.name : 'o alvo') : C.b.nome}` + (C.arma.nome !== 'Disputa' ? ' · ' + C.arma.nome : '') : C.modo === 'hab' ? `${C.a.nome} usa ${C.arma.nome} em ${C.b.num != null ? (alvo ? alvo.name : 'o alvo') : C.b.nome}` : `${C.a.nome} ataca ${C.b.num != null ? (alvo ? alvo.name : 'o alvo') : C.b.nome} · ${C.arma.nome}` })),
      h('div', { class: 'atq-lados' }, ladoEl('a', de), h('div', { class: 'atq-vs', text: 'VS' }), ladoEl('b', alvo)),
      ver, h('div', { class: 'atq-seg', id: 'atq-seg' }),
      isGM() ? h('button', { type: 'button', class: 'atq-x', id: 'atq-cancelar', title: 'Cancelar o confronto', onclick: () => fechar(), text: '×' }) : null));
    // os dados que acabaram de chegar rolam; o veredito vem depois deles
    let espera = 0;
    for (const L of ['a', 'b']) if (C['r' + L] && !visto[L]) { rolarDado(L, C['r' + L], espera); espera += 700; }
    const ultimo = espera ? espera + 1150 : 0;
    if (C.fim && !visto.fim) setTimeout(() => veredito(), ultimo);
    else if (C.fim) veredito(true);
    pintaRf();
  }
  // (o dado é procurado a cada passo: a tela pode ser redesenhada no meio, quando chega o outro lado)
  const dois = (L, S, r) => (r ? (r.vant === 1 || r.vant === -1) && r.d2 != null : S.vant === 1 || S.vant === -1);
  function rolarDado(L, r, atraso) {
    visto[L] = true; anim[L] = true;
    setTimeout(() => {
      som('dados');
      const die = Math.max(1, r.die || 1), t0 = performance.now();
      const it = setInterval(() => {
        const el = tela && tela.querySelector('#atq-dado-' + L), tot = tela && tela.querySelector('#atq-tot-' + L);
        if (!el) { clearInterval(it); anim[L] = false; return; }
        el.classList.remove('vazio'); el.classList.add('rolando');
        el.textContent = String(1 + Math.floor(Math.random() * die));
        const el2 = tela.querySelector('#atq-dado2-' + L);
        if (el2) { el2.classList.remove('vazio'); el2.classList.add('rolando'); el2.textContent = String(1 + Math.floor(Math.random() * die)); }
        if (performance.now() - t0 > 1050) {
          clearInterval(it); anim[L] = false;
          if (el2) { el2.textContent = String(r.d2 != null ? r.d2 : '?'); el2.classList.remove('rolando'); el2.classList.add('pousou', 'descartado'); }
          el.textContent = String(r.die ? r.d : r.total); el.classList.remove('rolando'); el.classList.add('pousou');
          if (r.die > 1 && r.d === r.die) el.classList.add('max'); if (r.die > 1 && r.d === 1) el.classList.add('min');
          if (tot) tot.textContent = `= ${r.total}`; som('pousou');
          const vt = tela.querySelector('#atq-vt-' + L); if (vt && r.vant) vt.textContent = vtDe(r).replace(/^ · /, ''); pintaRf();
        }
      }, 55);
    }, atraso);
  }
  function veredito(ja) {
    if (!C || !tela || !C.fim || (!ja && visto.fim)) return;
    if (!ja && ['a', 'b'].some(L => anim[L])) return setTimeout(() => veredito(), 200);
    visto.fim = true; pintaRf();
    const v = tela.querySelector('#atq-ver'); if (!v) return;
    tela.classList.toggle('acertou', C.fim === 'acertou'); tela.classList.toggle('errou', C.fim === 'errou'); tela.classList.toggle('crit', !!(C.crit && C.fim === 'acertou'));
    if (C.fim === 'empate') {
      v.replaceChildren(h('b', { text: 'Empate!' }), isGM() ? h('span', { class: 'atq-emp' }, h('button', { type: 'button', id: 'atq-emp-sim', onclick: () => decidirEmpate('acertou'), text: 'Acertou' }), h('button', { type: 'button', id: 'atq-emp-nao', onclick: () => decidirEmpate('errou'), text: 'Errou' })) : h('small', { text: 'o mestre decide' }));
      return;
    }
    const txt = C.modo ? (C.fim === 'acertou' ? (C.crit ? `CRÍTICO! ${C.a.nome} venceu` : `${C.a.nome} venceu!`) : C.b.num != null ? `${C.a.nome} perdeu!` : `${C.b.nome} venceu!`) : C.fim === 'acertou' ? (C.crit ? 'CRÍTICO!' : 'Acertou!') : C.falha ? 'Falha feia!' : 'Errou!';
    v.replaceChildren(...[h('b', { text: txt }), C.fim === 'acertou' && !isGM() && !C.modo ? h('small', { text: 'o mestre está definindo o dano…' }) : null].filter(Boolean));      // (lote 359) sem o "null"
    if (!ja) { if (C.fim === 'acertou') som(C.crit ? 'critico' : C.arma && C.arma.an === 'bala' ? 'pousou' : 'acerto'); else som(C.falha ? 'falha' : 'errou'); if (C.crit && C.fim === 'acertou') { try { Marcas.tela('treme'); } catch (e) { /* sem tremor */ } } }
    if (!isGM()) { clearTimeout(fecharTela.tm); const id = C.id; fecharTela.tm = setTimeout(() => { if (C && C.id === id && (C.fim === 'errou' || C.fim === 'acertou')) { fechados.add(id); C = null; fecharTela(); } }, C.fim === 'errou' ? Math.max(4000, (C.esp || 0) + 1500) : 90000); }   // (lote 339) acertou: some sozinha se o sinal do fim se perder
  }
  function dadoSolo(o) {
    const el = h('div', { class: 'atq-solo' }, h('div', { class: 'atq-card' }, h('div', { class: 'atq-tit', text: o.titulo }), h('div', { class: 'atq-dado vazio', id: 'atq-dado-s', text: '?' }), h('div', { class: 'atq-tot', id: 'atq-tot-s' })));
    document.body.append(el);
    const r = o.r, d = el.querySelector('#atq-dado-s'), tot = el.querySelector('#atq-tot-s'), die = Math.max(1, r.die || 1), t0 = performance.now();
    som('dados'); d.classList.remove('vazio'); d.classList.add('rolando');
    const it = setInterval(() => { d.textContent = String(1 + Math.floor(Math.random() * die)); if (performance.now() - t0 > 1000) { clearInterval(it); d.textContent = String(r.die ? r.d : r.total); d.classList.remove('rolando'); d.classList.add('pousou'); tot.textContent = `= ${r.total}` + vtDe(r); som('pousou'); } }, 55);
    setTimeout(() => el.remove(), r.vant ? 3600 : 2600);
  }

  /* ================= o que chega pela mesa ================= */
  // no mestre: o pedido do jogador (atacar, ou rolar o lado dele)
  function pedidoDe(quem, op, sc) {
    if (!op || typeof op !== 'object') return false;
    if (op.t === 'atq') {
      const de = sc.tokens.find(t => t.id === op.de), alvo = sc.tokens.find(t => t.id === op.alvo);
      if (!de || !alvo || !(de.owner === quem || de.owner === '*') || !op.arma) return false;
      const a = op.arma, arma = { id: String(a.id || '').slice(0, 60), nome: String(a.nome || 'Ataque').slice(0, 60), an: ARMAS_AN.has(a.an) ? a.an : 'corte', dano: Number(a.dano) > 0 ? Math.round(Number(a.dano)) : null, atr: /^[A-Z]{3}$/.test(a.atr || '') ? a.atr : 'FOR', el: ELS.has(a.el) ? a.el : '' };
      setTimeout(() => preparar({ de: de.id, alvo: alvo.id, arma }, quem), 0);
      return true;
    }
    if (op.t === 'atqValor') {      // (lote 355) o jogador escreveu o valor do lado dele
      if (!C || op.id !== C.id || !(op.lado === 'a' || op.lado === 'b')) return false;
      const S = C[op.lado]; if (!S || S.quem !== quem || C['r' + op.lado]) return false;
      if (op.volta) voltarValor(op.lado); else mudarValor(op.lado, op.v, op.f);
      return true;
    }
    if (op.t === 'atqVant') {      // (lote 349) o jogador marcou a vantagem do lado dele
      if (!C || op.id !== C.id || !(op.lado === 'a' || op.lado === 'b')) return false;
      const S = C[op.lado]; if (!S || S.quem !== quem || C['r' + op.lado]) return false;
      mudarVant(op.lado, op.v); return true;
    }
    if (op.t === 'atqReforja' || op.t === 'atqSegue') {      // (lote 545)
      if (!C || op.id !== C.id) return false; if (op.t === 'atqSegue') { if (!['a', 'b'].some(L => C[L] && C[L].quem === quem && podeRf(L))) return false; segue(); return true; }
      if (!(op.lado === 'a' || op.lado === 'b') || !C[op.lado] || C[op.lado].quem !== quem) return false; return reforjar(op.lado);
    }
    if (op.t === 'atqRolar') {
      if (!C || op.id !== C.id || !(op.lado === 'a' || op.lado === 'b')) return false;
      const S = C[op.lado]; if (!S || S.quem !== quem) return false;
      rolarLado(op.lado); return true;
    }
    return false;
  }
  // em todos: o sinal do mestre (a tela de confronto, o dado do dano, o golpe final, o fim)
  const fechados = new Set();
  function chegou(p) {
    if (!p || isGM()) return;
    if (p.s === 'conf' && p.c && typeof p.c === 'object') {
      if (fechados.has(p.c.id)) return;          // (lote 339) um sinal velho não reabre um confronto que já fechou
      if (!C || C.id !== p.c.id) { visto.a = visto.b = visto.fim = false; fecharTela(); }
      else for (const L of ['a', 'b']) if (((p.c.rf || {})[L] || 0) !== ((C.rf || {})[L] || 0)) { visto[L] = visto.fim = false; clearTimeout(fecharTela.tm); if (tela) tela.classList.remove('acertou', 'errou', 'crit'); }      // (lote 545) reforjou: o dado rola de novo
      C = p.c; desenharTela(); return;
    }
    if (p.s === 'fim') { if (p.cf) fechados.add(p.cf); if (C && (!p.cf || C.id === p.cf)) { C = null; fecharTela(); } else if (!C) fecharTela(); return; }
    if (p.s === 'dado' && p.r) { dadoSolo(p); return; }
    if (p.s === 'abatido' && p.tok) { abatido(p.tok); return; }
    if (p.s === 'recusado' && p.para === App.viewer) { toast(`O mestre recusou o ataque (${p.arma || 'arma'}).`, { key: 'atq-ped' }); }
  }
  // o efeito de arma que chegou nos sinais (o som, o tranco, o "Errou!", o crítico)
  function fxChegou(f) { if (ARMAS_AN.has(f.an) && (f.tk || f.er)) { const x = Object.assign({}, f); App.habFx.pop(); efeitoLocal(x); } }
  // a recarga: o pente enchendo junto do token
  function recarregou(t, d) {
    Sons.lista([['clique', 0], ['recarga', 220]]);
    App.efTok = App.efTok || {}; App.efTok[t.id] = { k: 'pente', t0: performance.now(), cap: d.cap, bal: d.bal };
    Render.request();
  }

  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ================= o desenho no mapa ================= */
  function desenhar(ctx, px, sc) {
    const now = performance.now();
    let vivo = false;
    if (mira) {
      const de = Store.get('tokens', mira.de);
      if (de && mira.x != null) {
        const [x0, y0] = mira.arma.org || centro(de), C2 = sc.cell;
        const alvo = mira.alvo ? Store.get('tokens', mira.alvo) : null;
        const [x1, y1] = alvo && !mira.arma.raio ? centro(alvo) : [mira.x, mira.y];
        if (mira.arma.raio) { ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(x1, y1, mira.arma.raio * C2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = Math.max(2 / App.view.z, C2 * 0.06); ctx.stroke(); ctx.restore(); }      // (lote 512) o tamanho da explosão
        ctx.save();
        ctx.setLineDash([C2 * 0.18, C2 * 0.12]); ctx.lineDashOffset = -now / 30; ctx.lineWidth = Math.max(2, 3 * px); ctx.strokeStyle = alvo ? '#ff5a4a' : 'rgba(255,220,160,0.8)';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
        const R = alvo ? (alvo.size || 1) * C2 * 0.55 : C2 * 0.3, gira = now / 600;
        ctx.strokeStyle = alvo ? '#ff5a4a' : '#ffdca0'; ctx.lineWidth = Math.max(2, 3 * px);
        ctx.beginPath(); ctx.arc(x1, y1, R, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 4; i++) { const a = gira + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(x1 + Math.cos(a) * R * 0.7, y1 + Math.sin(a) * R * 0.7); ctx.lineTo(x1 + Math.cos(a) * R * 1.25, y1 + Math.sin(a) * R * 1.25); ctx.stroke(); }
        if (alvo) { ctx.font = `700 ${Math.round(C2 * 0.32)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff5a4a'; ctx.fillText(mira.arma.nome, x1, y1 - R - C2 * 0.15); }
        ctx.restore(); vivo = true;
      }
    }
    // o pente enchendo
    for (const [id, ef] of Object.entries(App.efTok || {})) {
      if (ef.k !== 'pente') continue;
      const t = Store.get('tokens', id), a = (now - ef.t0) / 1100;
      if (!t || a > 1) { delete App.efTok[id]; continue; }
      const [x, y] = centro(t), C2 = sc.cell, n = Math.min(12, ef.cap), w = C2 * 0.12, gap = w * 0.5, larg = n * (w + gap), x0 = x - larg / 2, yy = y - (t.size || 1) * C2 * 0.75;
      ctx.save(); ctx.globalAlpha = a > 0.8 ? (1 - a) / 0.2 : 1;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0 - gap, yy - w * 2.2, larg + gap, w * 3);
      for (let i = 0; i < n; i++) { const on = i < Math.round(Math.min(1, a / 0.7) * Math.min(n, ef.bal)); ctx.fillStyle = on ? '#ffd27a' : 'rgba(255,255,255,0.15)'; ctx.fillRect(x0 + i * (w + gap), yy - w * 1.8, w, w * 2.2); }
      ctx.restore(); vivo = true;
    }
    // os textos que sobem
    for (let i = textos.length - 1; i >= 0; i--) {
      const tx = textos[i], a = (now - tx.t0) / 1300;
      if (a > 1) { textos.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = a > 0.7 ? (1 - a) / 0.3 : 1; ctx.textAlign = 'center';
      const fs = Math.round(sc.cell * 0.34 * tx.tam * (a < 0.12 ? 0.6 + a * 3.3 : 1));
      ctx.font = `900 ${fs}px system-ui`; ctx.lineWidth = Math.max(3, fs * 0.18); ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      const y = tx.y - a * sc.cell * 0.6;
      ctx.strokeText(tx.txt, tx.x, y); ctx.fillStyle = tx.cor; ctx.fillText(tx.txt, tx.x, y);
      ctx.restore(); vivo = true;
    }
  }
  // o tranco e a queda do token (o 08-render chama no corpo do token, dentro do save)
  /* (lote 319) o que está mexendo (a mira, os textos, o tranco, a queda, o pente) entra na animação do mapa, que já se
     segura no mapa pesado (~10 a 20 quadros por segundo). Pedir um quadro novo a cada quadro (Render.request) fazia o
     mapa inteiro — a névoa, a visão, as luzes — ser redesenhado 60 vezes por segundo e travava a máquina do mestre. */
  function animando() {
    if (mira || textos.length) return true;
    const ef = App.efTok; if (!ef) return false;
    const agora = performance.now();
    for (const id in ef) { const e = ef[id], dur = e.k === 'tranco' ? 300 : e.k === 'abatido' ? 1600 : 1100; if (agora - e.t0 < dur) return true; delete ef[id]; }
    return false;
  }
  function noToken(c, t, cx, cy) {
    const ef = App.efTok && App.efTok[t.id]; if (!ef) return;
    const a = performance.now() - ef.t0;
    if (ef.k === 'tranco') { if (a > 300) { delete App.efTok[t.id]; return; } const k = Math.sin(a / 300 * Math.PI); c.translate(ef.dx * k, ef.dy * k); return; }
    if (ef.k === 'abatido') {
      if (a > 1600) { delete App.efTok[t.id]; return; }
      const k = Math.min(1, a / 900), q = 1 - Math.pow(1 - k, 3);
      c.translate(cx, cy); c.rotate(q * 1.2); c.scale(1 - q * 0.12, 1 - q * 0.12); c.translate(-cx, -cy);
      c.globalAlpha *= 1 - q * 0.45;      // (sem filtro de canvas: o filtro pesa demais em máquina fraca)
    }
  }

  return { mirar, soEfeito, reforjar, podeRf, conf: () => C, decidido: () => !!(C && C.fim && C.fim !== 'empate' && visto.fim), mudarNum, disputar, mudarValor, animando, atacar, escolher: escolheu, armasDe, ativa, cancelar, mover, clique, desenhar, noToken, pedidoDe, chegou, fxChegou, recarregou, som, abatido, rolarLado, decidirEmpate, _C: () => C, _preparar: preparar, _abrir: abrir };
})();
