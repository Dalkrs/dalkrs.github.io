/* ---------------------------------------------------------------
   10i9w3. O ACÚMULO DE AURA (lote 568, pedido do Dalmo). Shift+S → "Acúmulo de aura", ou pela habilidade ou carta.
   · A aura fica ligada no personagem e cresce em quatro fases: sozinha, na vez dele; ou no botão Crescer.
   · Em volta: pedras e poeira sobem, o chão racha e afunda, raios e vento, e as tochas se apagam (voltam a acender no fim).
   · No fim: Soltar (a Explosão de aura, mais forte a cada fase) ou Acalmar (some sem ferir ninguém).
   Mora no token: t.acu = { f: 1 a 4, c, r (a rodada em que subiu), nt, ap: [as luzes que ele apagou] }. Dura na cena e todos veem.
   --------------------------------------------------------------- */
const Acumulo = (() => {
  const M = GolpeEsp.mais, { T, cen, raio, toast, manda } = GolpeEsp.kit, sc0 = () => Store.scene(), MAXF = 4, HEX = /^#[0-9a-f]{6}$/i;
  const FASES = ['', 'A aura desperta', 'A aura cresce', 'A aura transborda', 'No limite'];
  const limpa = v => (v && typeof v === 'object' && v.f > 0 ? Object.assign({ f: clamp(Math.round(v.f), 1, MAXF), c: HEX.test(v.c || '') ? v.c : '#5ab8ff', r: Math.max(0, Math.round(Number(v.r) || 0)), nt: Number(v.nt) || 0 }, Array.isArray(v.ap) && v.ap.length ? { ap: v.ap.filter(i => typeof i === 'string').slice(0, 24) } : null) : null);
  const rodada = () => { const t = sc0().turn; return t && t.on ? t.round || 1 : 0; }, alcance = (t, f) => raio(t) + sc0().cell * (0.8 + f * 1.15);
  // as chamas em volta que a aura apaga: [ids]
  const apagaveis = (t, f) => { if (f < 3) return []; const [x, y] = cen(t), R = alcance(t, f) + sc0().cell * 2; return sc0().tokens.filter(o => o.prop && o.light && o.light.on !== false && (Props.P[o.prop] || {}).fogo && Math.hypot(cen(o)[0] - x, cen(o)[1] - y) < R).map(o => o.id).slice(0, 24); };
  const luz = (id, on) => { const o = T(id); if (o && o.light && (o.light.on !== false) !== on) Store.upd('tokens', id, { light: Object.assign({}, o.light, { on }) }); };
  function cresce(id, cor, nm) {
    const t = T(id); if (!t || !isGM()) return; const a = t.acu, f = (a ? a.f : 0) + 1; if (f > MAXF) return toast(`${tokName(t)} já está no limite. Agora é soltar ou acalmar.`);
    const c = HEX.test(cor || '') ? cor : a ? a.c : '#5ab8ff', ap = apagaveis(t, f);
    Store.tx(nm || 'Acúmulo de aura', () => { ap.forEach(i => luz(i, false)); Store.upd('tokens', id, { acu: limpa({ f, c, r: rodada(), nt: Date.now(), ap: ((a && a.ap) || []).concat(ap) }) }); });
    manda({ g: 'acusobe', a: id, c, n: f, ms: 1100, bat: f >= 3 ? [[0, 'treme'], [420, f === MAXF ? 'clarao' : 'treme']] : [[200, 'treme']] });
  }
  function fim(id) { const t = T(id); if (!t || !t.acu) return; (t.acu.ap || []).forEach(i => luz(i, true)); Store.upd('tokens', id, { acu: undefined }); }
  function acalma(id) { const t = T(id); if (!t || !t.acu || !isGM()) return; const [x, y] = cen(t), f = t.acu.f; Store.tx('Acalmar a aura', () => { fim(id); if (f >= 2) Marcas.aplicar(sc0(), [['raio', x, y, sc0().cell * (0.6 + f * 0.35)]], 'O chão fica rachado', { soDesenho: true }); }); toast(`${tokName(t)} acalmou a aura.`, { action: 'Desfazer', run: Tools.undo }); }
  function solta(id) { const t = T(id); if (!t || !t.acu || !isGM()) return; GolpeEsp.fazer({ g: 'aura', a: id, c: t.acu.c, r: 2 + t.acu.f, nm: 'Explosão de aura', acu: t.acu.f }); }

  M.fazer.acumulo = o => { if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' })); o.depois(0, () => cresce(o.a.id, o.pl.c, o.pl.nm)); return o.D + 900; };
  { const l0 = M.linhas, e0 = M.estado, tem = sc => sc.tokens.filter(t => t.acu); M.estado = sc => (sc && tem(sc).length ? [e0(sc), tem(sc).map(t => [t.id, tokName(t), t.acu.f, t.acu.c])] : e0(sc));
    M.linhas = (bt, gm) => { const out = l0(bt, gm); if (gm) for (const t of tem(sc0()).slice(0, 4)) { const a = t.acu; out.push(h('div', { class: 'ge-carga', 'data-acu': t.id }, h('b', { text: `${tokName(t)}: ${FASES[a.f].toLowerCase()}` }), h('span', { class: 'ge-pip', role: 'img', 'aria-label': `Fase ${a.f} de ${MAXF}`, style: { '--ge': a.c } }, [1, 2, 3, 4].map(i => h('i', { class: i <= a.f ? 'on' : '' }))), a.f < MAXF ? bt('', 'Crescer', () => cresce(t.id)) : null, bt('', 'Soltar em explosão', () => solta(t.id), 'prim'), bt('', 'Acalmar', () => acalma(t.id), 'fraco'))); } return out; }; }

  // na vez dele, sobe uma fase sozinha; se ele leva dano, o mestre decide
  const vidas = new Map(); let cena = null;
  const vida = t => { const b = barraDaVida(t.bars || []); return b ? Number(b.v) : null; };
  function vigia(e) {
    const sc = sc0(); if (!sc || !isGM()) return; if (cena !== sc.id) { cena = sc.id; vidas.clear(); } if (e && e.undo) { vidas.clear(); return; } const tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null;
    for (const t of sc.tokens) {
      if (!t.acu) { vidas.delete(t.id); continue; } const id = t.id, v = vida(t), ant = vidas.get(id); vidas.set(id, v);
      if (ant != null && v != null && v < ant) toast(`${tokName(t)} levou dano com a aura acesa.`, { key: 'acu-dano', long: true, action: 'Apagar a aura', run: () => acalma(id) });
      if (cur && (cur.token === id || (cur.toks || []).includes(id)) && t.acu.f < MAXF && (tn.round || 1) > t.acu.r) { const r = tn.round; setTimeout(() => { const k = T(id), s2 = sc0(); if (k && k.acu && s2 && s2.turn.on && s2.turn.round === r && r > k.acu.r) cresce(id); }, 300); }
    }
  }
  Store.on('commit', vigia); Store.on('scene', () => vigia(null));

  /* ---------------- o desenho ---------------- */
  const { h1, quad, disco, clareia, raios } = GolpeArte, suave = new Map(), tremeu = new Map();
  // a fase na tela desliza até a nova: nada aparece de repente
  function fase(t) { const n = performance.now(), p = suave.get(t.id); if (!p || GolpeArte.calmo()) { if (suave.size > 40) suave.clear(); suave.set(t.id, { v: p || GolpeArte.calmo() ? t.acu.f : t.acu.f - 1, t: n }); return suave.get(t.id).v; } const d = Math.min(0.1, (n - p.t) / 1000); p.t = n; p.v += clamp(t.acu.f - p.v, -d * 2, d * 1.3); return p.v; }
  const semente = t => h1(t.id.length, t.id.charCodeAt(t.id.length - 1)) * 50, ve = (t, gm) => t.acu && (gm || !t.hidden);
  // o contorno da chama: a altura em cada coluna (u de -1 a 1)
  const chama = (u, t, sd, f) => { const m = Math.pow(Math.max(0, 1 - u * u), 0.62), l = Math.abs(Math.sin(u * 7.3 + sd + t * 2.1)) * 0.34 + Math.abs(Math.sin(u * 13.1 - t * 3.7 + sd)) * 0.2; return m * (0.62 + l) * (1 + 0.05 * Math.sin(t * 11 + f)); };
  function atras(x, sc, gm, c, t) {
    for (const k of sc.tokens) {
      if (!ve(k, gm)) continue; const f = fase(k), [X, Y] = cen(k), r = raio(k), cor = k.acu.c, sd = semente(k), R = r + c * (0.35 + f * 0.5), q = Math.max(2, c * 0.1), pe = Y + r * 0.55;
      // o chão que afunda: degraus escuros, com a beira clara
      if (f > 1) for (let i = 0; i < 3; i++) { const e = (1 - i * 0.24) * Math.min(1, (f - 1) / 2.4); x.globalAlpha = 0.2 + i * 0.09; x.fillStyle = '#140e0c'; x.beginPath(); for (let j = 0; j <= 22; j++) { const a = j / 22 * TAU, z = R * e * (0.9 + h1(j % 22, sd + i) * 0.22); x.lineTo(X + Math.cos(a) * z, pe + Math.sin(a) * z * 0.62); } x.fill(); }
      // as rachaduras, com a cor da aura lá no fundo
      const n = Math.round(4 + f * 2.2); for (let i = 0; i < n; i++) { let a = i / n * TAU + h1(i, sd) * 0.6, px = X + Math.cos(a) * r * 0.6, py = pe + Math.sin(a) * r * 0.4; const P = [[px, py]]; for (let j = 0; j < 4; j++) { a += (h1(i * 5 + j, sd) - 0.5) * 1.2; px += Math.cos(a) * c * (0.14 + f * 0.13); py += Math.sin(a) * c * (0.14 + f * 0.13) * 0.72; P.push([px, py]); } for (const [w, z, al] of [[0.15, '#120c0a', 0.9], [0.06, cor, clamp((f - 1.2) / 2, 0, 1) * (0.65 + 0.35 * Math.sin(t * 5 + i))]]) { if (al <= 0) continue; x.globalAlpha = al; x.strokeStyle = z; x.lineWidth = c * w; x.beginPath(); P.forEach((p, j) => (j ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); } }
      // o vento: a poeira que gira e é empurrada para fora
      const m = Math.round(16 + f * 14); for (let i = 0; i < m; i++) { const u = (t * (0.45 + f * 0.1) + h1(i, sd)) % 1, a = h1(sd, i) * TAU + u * 1.6, z = R * (0.5 + u * (0.7 + f * 0.16)); quad(x, X + Math.cos(a) * z, pe + Math.sin(a) * z * 0.6, q * (1.5 - u * 0.7), i % 5 ? ['#b8a488', '#8f7f6a', '#d8cbb4'][i % 3] : '#ffffff', (1 - u) * 0.85); }
      // a chama de trás: a mais escura e a mais alta
      labareda(x, X, pe, r * 1.15 + c * 0.14 * f, r * 1.5 + c * (0.45 + f * 0.62), q, t, sd, f, [[1, cor, 0.55], [0.8, clareia(cor, 0.3), 0.5], [0.55, clareia(cor, 0.72), 0.5]]);
    }
  }
  function labareda(x, X, Y, L, H, q, t, sd, f, camadas) { for (const [e, cor, al] of camadas) { x.globalAlpha = al; x.fillStyle = cor; const l = L * (0.72 + e * 0.28); for (let px = -l; px <= l; px += q) { const u = px / l, a = chama(u, t, sd + e, f) * H * e, base = Math.sqrt(Math.max(0, 1 - u * u)) * L * 0.34; x.fillRect(Math.round((X + px) / q) * q, Math.round((Y + base - a) / q) * q, q + 0.5, a); } } }
  function frente(x, sc, c, t, gm) {
    for (const k of sc.tokens) {
      if (!ve(k, gm)) continue; const f = fase(k), [X, Y] = cen(k), r = raio(k), cor = k.acu.c, sd = semente(k), R = r + c * (0.35 + f * 0.5), q = Math.max(2, c * 0.1), pe = Y + r * 0.55, H = r * 1.5 + c * (0.45 + f * 0.62);
      // as línguas da frente, só nos lados, para não tapar o rosto
      for (let i = 0; i < 8 + f * 5; i++) { const u = (t * (1 + h1(i, sd) * 0.8) + h1(sd, i)) % 1, l = i % 2 ? 1 : -1, d = (r * 0.82 + c * 0.1 * f) * (1 - u * 0.45) * (0.85 + h1(i, 4) * 0.35); quad(x, X + l * d, pe - u * H, q * (1.9 - u * 1.3), u < 0.3 ? '#ffffff' : u < 0.6 ? clareia(cor, 0.5) : cor, 1 - u * 0.5); }
      // as pedras que sobem, cada vez maiores; no limite, ficam tremendo no ar
      const n = Math.round(3 + f * 4); for (let i = 0; i < n; i++) { const a = h1(i, 11 + sd) * TAU, z = R * (0.62 + h1(i, 5) * 0.55), par = f > 3.4 && i % 2, u = par ? 0.55 + 0.04 * Math.sin(t * 17 + i) : (t * (0.16 + h1(i, 8) * 0.14) + h1(i, 3)) % 1, al = u * c * (0.7 + f * 0.6), px = X + Math.cos(a) * z, py = pe + Math.sin(a) * z * 0.6, s = c * (0.1 + h1(i, 2) * 0.07 * f) * (u > 0.85 ? (1 - u) / 0.15 : 1); quad(x, px, py, s, '#000000', 0.28 * (1 - u * 0.5)); quad(x, px, py - al, s * 1.25, '#3a3029', 1); quad(x, px - s * 0.1, py - al - s * 0.12, s * 0.95, i % 2 ? '#8f8070' : '#75675a', 1); quad(x, px - s * 0.25, py - al - s * 0.3, s * 0.4, clareia(cor, 0.35), 0.9); }
      // os raios
      if (f > 1.6) { raios(x, X, Y - r * 0.2, r + c * (0.3 + f * 0.34), Math.round(f * 1.5 - 1), clareia(cor, 0.65), t, c * 0.05); if (f > 2.6) raios(x, X, Y - r * 0.2, r + c * (0.2 + f * 0.3), 2, '#ffffff', t + 3, c * 0.035); }
      // no limite: a coluna de luz que pisca até o céu
      if (f > 3.2) { const o = (f - 3.2) / 0.8; for (let i = 0; i < 7; i++) { const z = (h1(i, Math.floor(t * 9)) - 0.5) * r * 2.3; x.globalAlpha = 0.5 * o; x.fillStyle = i % 2 ? '#ffffff' : clareia(cor, 0.4); x.fillRect(Math.round((X + z) / q) * q, pe - H * (1.25 + h1(i, 6) * 0.9), q * 0.8, H * (0.9 + h1(i, 6) * 0.6)); } if (!GolpeArte.calmo()) { const a = tremeu.get(k.id) || 0, ag = performance.now(); if (ag - a > 5200) { tremeu.set(k.id, ag); if (a) Marcas.tela('treme'); } } }
    }
  }
  // por baixo de tudo, liso (fora do quadro de pontinhos): a cena escurece em volta de quem acumula, e o clarão da aura bate no chão
  function luzes(x, sc) {
    const gm = isGM(), c = sc.cell; x.save(); for (const k of sc.tokens) {
      if (!ve(k, gm)) continue; const f = fase(k), [X, Y] = cen(k), r = raio(k), cor = k.acu.c, bola = (R, l) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); for (const [p, z] of l) g.addColorStop(p, z); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill(); };
      if (f > 1.5) bola(c * (5 + f * 2), [[0, 'rgba(8,6,18,0)'], [0.4, `rgba(8,6,18,${(0.13 * (f - 1.5)).toFixed(3)})`], [0.7, `rgba(8,6,18,${(0.1 * (f - 1.5)).toFixed(3)})`], [1, 'rgba(8,6,18,0)']]);
      const p = 0.85 + 0.15 * Math.sin((GolpeArte.calmo() ? 0 : performance.now()) / 130); x.globalCompositeOperation = 'lighter'; x.globalAlpha = (0.3 + f * 0.07) * p; bola(r + c * (1 + f * 0.75), [[0, cor], [0.45, cor + '88'], [1, cor + '00']]); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    } x.restore();
  }
  GolpeArteMais.passa.acusobe = (x, { s, T0, c, a, sc }) => { if (!a) return; const [X, Y] = tokC(a, sc), r = raio(a), u = T0 / s.ms, R = c * (2 + s.n), e = 1 - Math.pow(1 - u, 3); GolpeArte.anel(x, X, Y, r + R * e, c * 0.3 * (1 - u), s.c, 1 - u); GolpeArte.anel(x, X, Y, r + R * e * 0.7, c * 0.14 * (1 - u), '#ffffff', 1 - u); if (u < 0.3) disco(x, X, Y, r * (1 + u * 3), '#ffffff', 0.75 * (1 - u / 0.3)); for (let i = 0; i < 22; i++) { const an = h1(i, 3) * TAU, z = r + R * e * (0.6 + h1(i, 7) * 0.6); quad(x, X + Math.cos(an) * z, Y + Math.sin(an) * z * 0.8, c * 0.17 * (1 - u), i % 3 ? '#9a8a72' : clareia(s.c, 0.5), 1 - u); } };
  { const c0 = GolpeArteMais.chao; GolpeArteMais.chao = (x, sc, c, t, id) => { c0(x, sc, c, t, id); if (tem(sc)) atras(x, sc, isGM(), c, t); }; }
  { const f0 = GolpeArteMais.frenteExtra; GolpeArteMais.frenteExtra = (x, sc, c, t, gm) => { if (f0) f0(x, sc, c, t, gm); if (tem(sc)) frente(x, sc, c, t, gm); }; }
  const tem = sc => !!sc && sc.tokens.some(t => t.acu);
  // transbordando, ele sai um pouco do chão
  function noToken(c, t, r) { if (!t.acu || t.acu.f < 3) return; const f = fase(t), n = GolpeArte.calmo() ? 0 : performance.now() / 1000; c.translate(0, -r * clamp(f - 2, 0, 2) * 0.16 + Math.sin(n * 2.4) * r * 0.04); }
  return { luzes, limpa, cresce, acalma, solta, fim, tem, noToken, alcance, MAXF };
})();
