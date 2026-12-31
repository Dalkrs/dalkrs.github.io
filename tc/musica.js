/* =======================================================================
   TC.musica (lote 505) — as notas do bardo: o instrumento, a partitura e a música. Lógica pura e dois pedaços de tela.

   Uma nota é uma letra: b branca, z azul, a amarela, v vermelha, r roxa, g verde, c cinza; x é a coringa (vale por qualquer uma);
   d é a dourada (lote 522): também vale por qualquer uma, em qualquer instrumento, para quem tem a passiva Bardo Dourado.
   O instrumento é um item da ficha com inst:
     { c: as cores que ele toca, n: quantas notas por vez (1 a 6), g: o que gasta ('livre': de graça, 1 vez por turno;
       'acao': 1 ação a cada vez; 'dois': de graça 1 vez, e de novo por 1 ação),
       e: a mecânica especial ('' | 'troca' | 'coringa' | 'repete' | 'efeito'), ef: { nota: o que ela faz } (só no 'efeito') }
   A música é a habilidade com nt (a sequência, até 6 notas) e nf (quantas das últimas notas ficam depois de lançar).
   A partitura fica no estado da ficha: estado.nt = { l: as notas, cb: o combate, k: a rodada, n: notas tocadas nela,
     v: quantas ainda dá para desfazer sem perder a vez, ek: a rodada do especial, x: coringas gastas no combate }.
   ======================================================================= */
; (function (root) {
  'use strict';
  const MAX = 6;
  // [letra, nome, cor, cor clara, a ideia, o efeito sugerido]
  const NOTAS = Object.freeze([
    ['b', 'Branca', '#e9e4d6', '#ffffff', 'cura', 'Cura um pouco um aliado'],
    ['z', 'Azul', '#4a8fe0', '#a9d0ff', 'protege', 'Dá um pouco de Defesa'],
    ['a', 'Amarela', '#e8b830', '#fff0a0', 'move', 'Um aliado anda 1 cédula'],
    ['v', 'Vermelha', '#d6463f', '#ffa89c', 'machuca', 'Causa um pouco de dano'],
    ['r', 'Roxa', '#9a5ad8', '#dcb8ff', 'atrapalha', 'Atrapalha um inimigo'],
    ['g', 'Verde', '#4fae5a', '#b4f0b0', 'fortalece', 'Dá um bônus pequeno a um aliado'],
    ['c', 'Cinza', '#8a919e', '#d3d8e0', 'silencia', 'Enfraquece um efeito do inimigo'],
  ]);
  const GASTOS = Object.freeze([['livre', 'De graça', '1 vez por turno'], ['acao', 'Uma ação', 'a cada vez que toca'], ['dois', 'De graça e mais', '1 vez de graça, e de novo por 1 ação']]);
  const ESPECIAIS = Object.freeze([['', 'Nenhuma', ''], ['troca', 'Trocar uma nota', '1 vez por turno, muda a cor de uma nota já tocada'], ['coringa', 'Nota coringa', '1 vez por luta, uma nota que vale por qualquer cor'],
    ['repete', 'Repetir a última', '1 vez por turno, a última nota sai de novo'], ['efeito', 'Nota com efeito', 'cada nota tocada já faz algo pequeno']]);
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x);
  // (lote 522) a dourada não se escolhe no instrumento nem na música: quem a libera é a passiva (o molde da biblioteca, ou uma com esse nome)
  const DOURADA = Object.freeze(['d', 'Dourada', '#f5b21a', '#fff7c8', 'vale por qualquer uma', '']), MOLDE_DOURADO = 'hm_bardodour';
  const temDourada = ficha => (eh(ficha) && Array.isArray(ficha.habilidades) ? ficha.habilidades : []).some(h => eh(h) && h.tipo === 'Passivo' && (h.m === MOLDE_DOURADO || /^\s*bardo dourado\s*$/i.test(String(h.nome || ''))));
  const comDourada = inst => (inst && !inst.c.includes('d') ? Object.assign({}, inst, { c: inst.c.concat(['d']) }) : inst);
  const info = k => NOTAS.find(n => n[0] === k) || (k === 'd' ? DOURADA : null) || (k === 'x' ? ['x', 'Coringa', '#3fd0c8', '#ffffff', 'vale por qualquer uma', ''] : null);
  const nome = k => (info(k) || [, '?'])[1];
  const int = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
  // a sequência arrumada (lista de letras); com coringa só na partitura
  const seq = (l, comX) => (Array.isArray(l) ? l : typeof l === 'string' ? [...l] : []).filter(k => NOTAS.some(n => n[0] === k) || (comX && (k === 'x' || k === 'd'))).slice(0, MAX);
  const texto = l => seq(l, true).map(k => nome(k).toLowerCase()).join(', ');

  function instrumento(x) {
    if (!eh(x)) return null;
    const c = NOTAS.map(n => n[0]).filter(k => (Array.isArray(x.c) ? x.c : []).includes(k));
    const o = { c, n: int(x.n, 1, MAX, 2), g: GASTOS.some(g => g[0] === x.g) ? x.g : 'livre', e: ESPECIAIS.some(s => s[0] === x.e) ? x.e : '' };
    if (o.e === 'efeito') { o.ef = {}; for (const k of c) { const t = String((eh(x.ef) && x.ef[k]) || '').replace(/\s+/g, ' ').trim().slice(0, 80); if (t) o.ef[k] = t; } }
    return o;
  }
  function textoInst(x) {
    const i = instrumento(x); if (!i) return '';
    if (!i.c.length) return 'Falta escolher as notas.';
    return 'Toca ' + i.n + (i.n === 1 ? ' nota' : ' notas') + ' por vez: ' + texto(i.c) + '. ' + { livre: 'De graça, 1 vez por turno.', acao: 'Gasta 1 ação.', dois: 'De graça 1 vez por turno, e de novo por 1 ação.' }[i.g]
      + (i.e ? ' ' + ESPECIAIS.find(s => s[0] === i.e)[1] + '.' : '');
  }
  /* (lote 517) os instrumentos sugeridos, para o mestre dar com um clique: [nome, o instrumento]. Depois ele muda o que quiser na ficha */
  const sug = (c, n, g, e) => instrumento({ c: [...c], n, g, e, ef: e === 'efeito' ? Object.fromEntries([...c].map(k => [k, info(k)[5]])) : undefined });
  const PRONTOS = Object.freeze([['Alaúde', sug('bag', 2, 'livre', '')], ['Tambor', sug('av', 2, 'livre', 'repete')], ['Flauta', sug('bzg', 1, 'dois', 'efeito')], ['Harpa', sug('bzr', 3, 'acao', 'troca')], ['Violino', sug('vzr', 2, 'acao', 'coringa')]]);
  const doItem = it => (it && it.inst ? instrumento(it.inst) : null);
  const itensDe = ficha => (eh(ficha) && Array.isArray(ficha.itens) ? ficha.itens : []).filter(it => { const i = doItem(it); return !!i && i.c.length > 0; });
  const naMao = ficha => itensDe(ficha).find(it => it.equipado !== false) || null;

  /* ---------- a partitura ---------- ctx = { cb: o combate de agora (null fora dele), r: a rodada } */
  const vazio = ctx => ({ l: [], cb: ctx.cb || null, k: ctx.cb ? ctx.r || 1 : null, n: 0, v: 0, ek: null, x: 0 });
  function ler(estado, ctx) {
    ctx = ctx || {};
    const e = eh(estado) && eh(estado.nt) ? estado.nt : null;
    if (!e || (e.cb || null) !== (ctx.cb || null)) return vazio(ctx);      // as notas ficam até o fim da luta: outra luta, partitura vazia
    const l = seq(e.l, true), k = ctx.cb ? ctx.r || 1 : null;
    const s = { l, cb: ctx.cb || null, k: e.k == null ? null : e.k, n: int(e.n, 0, 99, 0), v: int(e.v, 0, l.length, 0), ek: e.ek == null ? null : e.ek, x: int(e.x, 0, 9, 0) };
    if (s.k !== k) { s.k = k; s.n = 0; s.v = 0; }
    return s;
  }
  const emLuta = s => !!s.cb;
  // dá para tocar mais uma nota? { ok, falta, acao (esta nota começa uma vez que gasta ação) }
  function podeTocar(inst, s) {
    if (!inst) return { ok: false, falta: 'Pegue um instrumento.' };
    if (s.l.length >= MAX) return { ok: false, falta: 'A partitura está cheia. Lance uma música ou apague.' };
    if (!emLuta(s)) return { ok: true, falta: '', acao: false };
    const comeca = s.n % inst.n === 0, vez = Math.floor(s.n / inst.n);
    if (inst.g === 'livre' && vez >= 1) return { ok: false, falta: 'Já tocou neste turno.' };
    return { ok: true, falta: '', acao: comeca && (inst.g === 'acao' || (inst.g === 'dois' && vez >= 1)) };
  }
  const copia = s => Object.assign({}, s, { l: s.l.slice() });
  function tocar(inst, s, k) {
    const p = podeTocar(inst, s);
    if (!p.ok || !inst.c.includes(k)) return { ok: false, falta: p.falta || 'Este instrumento não toca essa nota.', s };
    const z = copia(s); z.l.push(k); z.n++; z.v = Math.min(z.l.length, z.v + 1);
    return { ok: true, s: z, acao: p.acao, ef: inst.e === 'efeito' ? (inst.ef && inst.ef[k]) || info(k)[5] : '' };
  }
  // apagar as últimas é de graça; a nota tocada agora ainda devolve a vez dela
  function apagar(s, q) {
    const z = copia(s);
    for (let i = 0; i < (q || 1) && z.l.length; i++) { z.l.pop(); if (z.v > 0) { z.v--; z.n = Math.max(0, z.n - 1); } }
    return z;
  }
  function podeEspecial(inst, s) {
    if (!inst || !['troca', 'coringa', 'repete'].includes(inst.e)) return { ok: false, falta: '' };
    if (inst.e !== 'coringa' && emLuta(s) && s.ek === s.k) return { ok: false, falta: 'Já usou neste turno.' };
    if (inst.e === 'coringa' && emLuta(s) && s.x >= 1) return { ok: false, falta: 'Já usou nesta luta.' };
    if (inst.e !== 'troca' && s.l.length >= MAX) return { ok: false, falta: 'A partitura está cheia.' };
    if (inst.e !== 'coringa' && !s.l.length) return { ok: false, falta: 'Toque uma nota antes.' };
    return { ok: true, falta: '' };
  }
  // o especial: 'troca' pede o lugar (i) e a nota nova (k)
  function especial(inst, s, i, k) {
    const p = podeEspecial(inst, s); if (!p.ok) return { ok: false, falta: p.falta, s };
    const z = copia(s); z.v = 0;
    if (inst.e === 'troca') { if (!(i >= 0 && i < z.l.length) || !inst.c.includes(k)) return { ok: false, falta: 'Escolha a nota.', s }; z.l[i] = k; z.ek = z.k; }
    else if (inst.e === 'repete') { z.l.push(z.l[z.l.length - 1]); z.ek = z.k; }
    else { z.l.push('x'); z.x++; }
    return { ok: true, s: z };
  }
  // a música bate: a partitura inteira, desde a primeira nota, é a música. 'comeca': ainda pode virar ela
  const igual = (a, b) => a === b || b === 'x' || b === 'd';
  function situacao(nt, l) {
    nt = seq(nt); l = seq(l, true);
    if (!nt.length) return { bate: true, comeca: true, falta: [] };
    const comeca = l.length <= nt.length && l.every((k, i) => igual(nt[i], k));
    return { bate: comeca && l.length === nt.length, comeca, falta: comeca ? nt.slice(l.length) : nt.slice() };
  }
  // lançou: ficam só as últimas nf notas (sem nada escrito, a partitura fica vazia)
  function lancar(h, s) { const z = copia(s), nf = int(h && h.nf, 0, MAX, 0); z.l = nf ? z.l.slice(-nf) : []; z.v = 0; return z; }
  const trava = (nt, l) => { const q = situacao(nt, l); return q.bate ? '' : q.comeca && seq(l, true).length ? 'Falta tocar: ' + texto(q.falta) + '.' : 'Toque: ' + texto(nt) + '.'; };

  /* ---------- o desenho ---------- cada nota tem um formato: não depende só da cor */
  const FORMAS = {
    b: ['.....kk...', '.....kwk..', '.....kakk.', '.....kkwk.', '.....k.kk.', '.....k....', '..kkkk....', '.kwaak....', '.kaaak....', '..kkk.....'],
    z: ['...kkkkkk.', '...kaaaak.', '...kkkkkk.', '...k....k.', '...k....k.', '...k....k.', '.kkk..kkk.', 'kwak.kwak.', 'kaak.kaak.', '.kk...kk..'],
    a: ['....kk....', '....kk....', '....kk....', '....kk....', '...kwwk...', '..kwaaak..', '.kwaaaaak.', '..kaaaak..', '...kaak...', '....kk....'],
    v: ['.kkkkkkkk.', '.kwaaaaak.', '..kwaaak..', '...kaak...', '....kk....', '....kk....', '....kk....', '....kk....', '..kkkkkk..', '..kkkkkk..'],
    r: ['...kkkk...', '..kwaaak..', '.kwkkkaak.', '.kk...kak.', '.....kaak.', '....kaak..', '...kak....', '...kkk....', '...kak....', '...kkk....'],
    g: ['.....k....', '.....kk...', '.....kak..', '.....kwak.', '.....kkak.', '.....k.kk.', '.kkkkk....', 'kwwaak....', 'kaaaak....', '.kkkk.....'],
    c: ['..........', '..kkkkkk..', '.kwwaaaak.', 'kwaakkaaak', 'kaak..kaak', 'kak....kak', 'kk..kk..kk', '...kwak...', '...kaak...', '....kk....'],
    d: ['a...kk...a', '....kwk...', '....kakk..', 'a...kkwk.a', '....k.kk..', '....k.....', '.kkkk....a', 'kwwak.....', 'kwaak..a..', '.kkk......'],
    x: ['....kk....', '....kk....', '.kk.kk.kk.', '..kkwwkk..', 'kkkwaawkkk', 'kkkwaawkkk', '..kkwwkk..', '.kk.kk.kk.', '....kk....', '....kk....'],
  };
  function icone(k, px) {
    const L = FORMAS[k], n = info(k); if (!L || !n) return '';
    const P = { k: '#14171f', w: n[3], a: n[2] }, por = {};
    L.forEach((ln, y) => [...ln].forEach((c, x) => { if (P[c]) (por[c] = por[c] || []).push('M' + x + ' ' + y + 'h1v1h-1z'); }));
    return '<svg viewBox="0 0 10 10" width="' + (px || 20) + '" height="' + (px || 20) + '" shape-rendering="crispEdges" aria-hidden="true">' + Object.keys(por).map(c => '<path d="' + por[c].join('') + '" fill="' + P[c] + '"/>').join('') + '</svg>';
  }
  // a nota dentro da casinha da cor dela
  const casa = (k, px, cls) => { const n = info(k); return n ? '<span class="mus-n' + (cls ? ' ' + cls : '') + '" style="--mc:' + n[2] + '" title="' + n[1] + '">' + icone(k, px || 20) + '</span>' : '<span class="mus-n vazia' + (cls ? ' ' + cls : '') + '"></span>'; };
  const linha = (l, px, ate) => { const s = seq(l, true), out = s.map(k => casa(k, px)); for (let i = s.length; i < (ate || 0); i++) out.push(casa('', px)); return '<span class="mus-l" role="img" aria-label="' + (texto(s) || 'sem notas') + '">' + out.join('') + '</span>'; };

  /* ---------- o som ---------- (lote 518) cada cor toca num estilo, montado na hora com o WebAudio, sem arquivo nenhum:
     branca calma, amarela alegre, azul ópera, vermelha rock, roxa punk, verde reggae, cinza melancólica. Todas em dó maior e lá menor,
     para qualquer sequência combinar. Segue o volume dos sons do jogo (TinySom). PASSO: os segundos entre uma nota e a outra na música. */
  const ESTILOS = Object.freeze({ b: 'calma', a: 'alegre', z: 'ópera', v: 'rock', r: 'punk', g: 'reggae', c: 'melancólica', d: 'divina', x: 'brilho' }), PASSO = 0.55;
  const HZ = n => 440 * Math.pow(2, (n - 69) / 12);
  function mesaDeSom(a, vol) {
    const m = a.createGain(), cp = a.createDynamicsCompressor(), eco = a.createConvolver(), vai = a.createGain(), n = Math.floor(a.sampleRate * 1.5), buf = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    m.gain.value = vol; cp.threshold.value = -14; cp.ratio.value = 4; eco.buffer = buf; vai.gain.value = 0.5; vai.connect(eco); eco.connect(cp); cp.connect(m); m.connect(root && root.TC && root.TC.saidaFx ? root.TC.saidaFx(a) : a.destination);      // (lote 541) nas Cenas, pelo volume dos efeitos
   
    const rb = a.createBuffer(1, a.sampleRate, a.sampleRate), rd = rb.getChannelData(0); for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
    const curva = q => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * q); return c; };
    return { a, m, cp, vai, rb, curvas: { v: curva(9), r: curva(28) } };
  }
  function tocaNota(M, k, t, L) {
    const a = M.a, sai = (v, eco) => { const g = a.createGain(); g.gain.value = v; g.connect(M.cp); if (eco) { const e = a.createGain(); e.gain.value = eco; g.connect(e); e.connect(M.vai); } return g; };
    const env = (t0, at, pico, dur, para) => { const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(pico, t0 + at); g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(at + 0.02, dur)); g.connect(para); return g; };
    const osc = (tp, f, t0, dur, para, det) => { const o = a.createOscillator(); o.type = tp; o.frequency.setValueAtTime(f, t0); if (det) o.detune.value = det; o.connect(para); o.start(t0); o.stop(t0 + dur + 0.05); return o; };
    const filtro = (tp, f, q, para) => { const x = a.createBiquadFilter(); x.type = tp; x.frequency.value = f; x.Q.value = q; x.connect(para); return x; };
    const chia = (t0, dur, v, f, tp, para) => { const s = a.createBufferSource(); s.buffer = M.rb; s.connect(filtro(tp || 'highpass', f, 0.8, env(t0, 0.003, v, dur, para))); s.start(t0, (t0 * 7) % 0.5); s.stop(t0 + dur + 0.03); };
    const bumbo = (t0, v, para) => { const o = osc('sine', 150, t0, 0.2, env(t0, 0.004, v, 0.2, para)); o.frequency.exponentialRampToValueAtTime(46, t0 + 0.13); };
    const caixa = (t0, v, para) => { chia(t0, 0.13, v, 1500, 'highpass', para); osc('triangle', 190, t0, 0.09, env(t0, 0.003, v * 0.8, 0.09, para)); };
    // o acorde de guitarra: a nota, a quinta e a oitava, sujas
    const guitarra = (cv, corte, para) => { const lp = filtro('lowpass', corte, 0.7, para), w = a.createWaveShaper(); w.curve = M.curvas[cv]; w.connect(filtro('highpass', 90, 0.7, lp)); return (n, t0, dur, v) => { const e = env(t0, 0.005, v, dur, w); for (const [q, d] of [[0, -6], [0, 6], [7, -4], [12, 5]]) osc('sawtooth', HZ(n + q), t0, dur, e, d); }; };
    if (k === 'b') { const s = sai(0.66, 0.7); [60, 67, 72, 76, 79].forEach((n, i) => { const t0 = t + i * 0.09, d = L * 1.5; osc('sine', HZ(n), t0, d, env(t0, 0.09, 0.3, d, s)); osc('triangle', HZ(n), t0, d * 0.6, env(t0, 0.03, 0.09, d * 0.6, s)); }); }
    else if (k === 'a') { const s = sai(1.5, 0.15); [[79, 0], [83, 0.1], [86, 0.2], [83, 0.3], [91, 0.4]].forEach(([n, d]) => { osc('triangle', HZ(n), t + d, 0.24, env(t + d, 0.004, 0.42, 0.24, s)); osc('sine', HZ(n + 12), t + d, 0.09, env(t + d, 0.003, 0.2, 0.09, s)); osc('triangle', HZ(n - 24), t + d, 0.14, env(t + d, 0.004, 0.22, 0.14, s)); }); for (const d of [0.1, 0.3]) { chia(t + d, 0.05, 0.4, 1100, 'bandpass', s); chia(t + d + 0.015, 0.07, 0.35, 1300, 'bandpass', s); } }
    else if (k === 'z') {      // a voz: o som passa pelos formantes do "a", com vibrato que cresce
      const s = sai(0.4, 0.8), d = L * 1.15, g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.12); g.gain.linearRampToValueAtTime(0.6, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); g.connect(s);
      const F = [[850, 7, 1], [1200, 8, 0.7], [2900, 9, 0.4], [3900, 9, 0.18]].map(([f, q, v]) => { const x = a.createGain(); x.gain.value = v; x.connect(g); return filtro('bandpass', f, q, x); }), vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 5.8; vg.gain.setValueAtTime(4, t); vg.gain.linearRampToValueAtTime(42, t + d * 0.6); vib.connect(vg); vib.start(t); vib.stop(t + d + 0.05);
      for (const [n, dt, v] of [[81, -7, 1], [81, 7, 1], [69, 0, 0.8], [76, 4, 0.5]]) { const m = a.createGain(); m.gain.value = v; F.forEach(f => m.connect(f)); const o = osc('sawtooth', HZ(n - 5), t, d, m, dt); o.frequency.setValueAtTime(HZ(n - 5), t + 0.08); o.frequency.exponentialRampToValueAtTime(HZ(n), t + 0.24); vg.connect(o.detune); }
    } else if (k === 'g') {      // o baixo no tempo e o acorde curto no contratempo, com eco
      const s = sai(0.62, 0.12), u = 0.17, ac = (t0, v) => { const e = env(t0, 0.005, v, 0.1, filtro('lowpass', 2600, 1, s)); for (const n of [67, 71, 74]) { osc('square', HZ(n), t0, 0.1, e); osc('sawtooth', HZ(n), t0, 0.1, e, 8); } };
      [[43, 0], [43, 1.5], [47, 2]].forEach(([n, i]) => { const e = env(t + i * u, 0.012, 0.75, 0.26, s); osc('sine', HZ(n), t + i * u, 0.26, e); osc('triangle', HZ(n), t + i * u, 0.2, e); }); for (const [i, v] of [[1, 0.2], [3, 0.2], [4.5, 0.09], [6, 0.04]]) ac(t + i * u, v); chia(t + u, 0.03, 0.18, 6000, 'highpass', s); chia(t + 3 * u, 0.03, 0.18, 6000, 'highpass', s); caixa(t + 2 * u, 0.22, s);
    } else if (k === 'v') { const s = sai(0.36, 0.18), G = guitarra('v', 3000, sai(0.24, 0.2)); G(45, t, 0.13, 0.5); G(45, t + 0.15, 0.13, 0.5); G(48, t + 0.3, Math.max(0.5, L * 0.95), 0.6); bumbo(t, 1, s); bumbo(t + 0.15, 0.7, s); caixa(t + 0.3, 0.75, s); chia(t + 0.3, 0.5, 0.14, 5000, 'highpass', s); }
    else if (k === 'r') { const s = sai(0.42, 0.05), G = guitarra('r', 5200, sai(0.22, 0.04)), u = 0.083; [50, 50, 50, 50, 53, 53, 55, 55].forEach((n, i) => G(n, t + i * u, i === 7 ? 0.2 : 0.075, 0.6)); for (let i = 0; i < 8; i++) (i % 2 ? caixa : bumbo)(t + i * u, i % 2 ? 0.65 : 0.8, s); }
    else if (k === 'c') { const s = sai(1.0, 0.8), d = L * 1.5, lp = filtro('lowpass', 900, 0.8, s), e = env(t, 0.2, 0.2, d, lp); for (const n of [45, 52]) { osc('sawtooth', HZ(n), t, d, e, -5); osc('sawtooth', HZ(n), t, d, e, 6); } [[76, 0], [74, 0.26], [72, 0.52]].forEach(([n, q]) => { osc('triangle', HZ(n - 12), t + q, d - q, env(t + q, 0.02, 0.34, d - q, s)); osc('sine', HZ(n), t + q, 0.5, env(t + q, 0.01, 0.12, 0.5, s)); }); }
    else if (k === 'd') {      // a dourada: um coro que se abre, a harpa que sobe e os sinos lá no alto
      const s = sai(0.62, 0.95), d = L * 1.7, g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.22); g.gain.linearRampToValueAtTime(0.34, t + d * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + d); g.connect(s);
      const F = [[620, 5, 1], [1050, 7, 0.7], [2700, 8, 0.35]].map(([f, q, v]) => { const x = a.createGain(); x.gain.value = v; x.connect(g); return filtro('bandpass', f, q, x); }), vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 4.8; vg.gain.value = 9; vib.connect(vg); vib.start(t); vib.stop(t + d + 0.05);
      for (const n of [48, 60, 64, 67, 72, 74, 79]) for (const dt of [-8, 8]) { const m = a.createGain(); m.gain.value = 0.42; F.forEach(f => m.connect(f)); vg.connect(osc('sawtooth', HZ(n), t, d, m, dt).detune); }
      [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96].forEach((n, i) => { const t0 = t + 0.05 + i * 0.042; osc('triangle', HZ(n), t0, 0.7, env(t0, 0.004, 0.17, 0.7, s)); osc('sine', HZ(n + 12), t0, 0.25, env(t0, 0.003, 0.05, 0.25, s)); });
      [[96, 0.5], [91, 0.62], [100, 0.74]].forEach(([n, q]) => { for (const [m, v] of [[1, 0.16], [2.76, 0.05], [5.4, 0.02]]) osc('sine', HZ(n) * m, t + q, 1.6, env(t + q, 0.004, v, 1.6 / m ** 0.5, s)); }); osc('sine', HZ(36), t, d, env(t, 0.1, 0.4, d, s));
    }
    else { const s = sai(1.1, 0.6); [84, 88, 91, 96, 100].forEach((n, i) => osc('sine', HZ(n), t + i * 0.055, 0.6, env(t + i * 0.055, 0.005, 0.3, 0.6, s))); }
  }
  // a música inteira num contexto de áudio (também serve para gravar fora do ar)
  function compor(a, l, vol, t0) { const M = mesaDeSom(a, vol), s = seq(l, true); s.forEach((k, i) => tocaNota(M, k, t0 + i * PASSO, i === s.length - 1 ? 1.15 : 0.7)); return M; }
  const acordar = () => { const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; falante = falante || new AC(); if (falante.state === 'suspended') falante.resume(); };
  let falante = null; const tocados = [];
  function som(l) {
    const s = seq(l, true); if (!s.length) return false;
    try {
      const T = root.TinySom || (root.top && root.top.TinySom), p = T && T.pref ? T.pref() : null; if (!p || !p.on || !(p.vol > 0)) return false;
      const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false; falante = falante || new AC(); if (falante.state === 'suspended') falante.resume();
      const M = compor(falante, s, Math.min(0.85, p.vol * 2.2), falante.currentTime + 0.03); setTimeout(() => { try { M.m.disconnect(); } catch (e) { /* já saiu */ } }, (s.length * PASSO + 4) * 1000);
      tocados.push(s.join('')); if (tocados.length > 20) tocados.shift(); return true;
    } catch (e) { return false; }
  }

  /* ---------- as telas de editar ---------- (o instrumento no item; a sequência na habilidade) */
  const CSS = '.mus-l{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap}.mus-n{display:inline-grid;place-items:center;padding:3px;box-sizing:content-box;background:color-mix(in srgb,var(--mc,#888) 55%,#20242c);border:2px solid var(--mc,#888)}.mus-n.vazia{width:20px;height:20px;background:#0003;border:2px dashed #8886}'
    + '.mus-ed{display:grid;gap:10px;padding:12px;border:2px solid var(--line,#8886)}.mus-ed .mus-q{font-weight:700}.mus-ch{display:flex;flex-wrap:wrap;gap:6px}.mus-b{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 11px;font:inherit;color:inherit;background:transparent;border:2px solid var(--line,#8886);cursor:pointer;text-align:left}.mus-b small{display:block;opacity:.75}.mus-b.on{border-color:var(--mc,#e6ab4f);background:color-mix(in srgb,var(--mc,#e6ab4f) 22%,transparent)}.mus-b:focus-visible{outline:3px solid #4fc3d6;outline-offset:2px}.mus-b:disabled{opacity:.45;cursor:default}.mus-ef{display:grid;grid-template-columns:auto 1fr;gap:6px 8px;align-items:center}.mus-ef input{font:inherit;min-width:0;width:100%;box-sizing:border-box;padding:7px 9px}';
  function estilo(d) { if (d.getElementById('mus-css')) return; const s = d.createElement('style'); s.id = 'mus-css'; s.textContent = CSS; d.head.appendChild(s); }
  function el(d, tag, cls, html) { const x = d.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  function botao(d, html, on, fn, o) { const b = el(d, 'button', 'mus-b' + (on ? ' on' : ''), html); b.type = 'button'; if (o && o.cor) b.style.setProperty('--mc', o.cor); if (o && o.d) b.setAttribute('data-mus', o.d); if (o && o.off) b.disabled = true; b.setAttribute('aria-pressed', !!on); b.onclick = fn; return b; }
  function manter(box, fn) { const f = box.ownerDocument.activeElement, k = f && box.contains(f) ? f.getAttribute('data-mus') : null; fn(); if (k) { const n = box.querySelector('[data-mus="' + k + '"]'); if (n) n.focus(); } }
  // o instrumento: as cores, quantas por vez, o que gasta e a mecânica especial. mudar(inst) a cada clique
  function editorInst(caixa, inst, mudar) {
    const d = caixa.ownerDocument; estilo(d);
    let i = instrumento(inst) || { c: [], n: 2, g: 'livre', e: '' };
    const poe = p => { i = instrumento(Object.assign({}, i, p)); mudar(i); manter(caixa, pinta); };
    function pinta() {
      const box = el(d, 'div', 'mus-ed'), q = t => el(d, 'span', 'mus-q', t), ch = l => { const c = el(d, 'div', 'mus-ch'); l.forEach(x => c.appendChild(x)); return c; };
      box.append(q('Que notas ele toca?'), ch(NOTAS.map(n => botao(d, casa(n[0], 20) + '<span>' + n[1] + '<small>' + n[4] + '</small></span>', i.c.includes(n[0]), () => { if (!i.c.includes(n[0])) som([n[0]]); poe({ c: i.c.includes(n[0]) ? i.c.filter(k => k !== n[0]) : i.c.concat([n[0]]) }); }, { cor: n[2], d: 'c' + n[0] }))),
        q('Quantas notas por vez?'), ch([1, 2, 3, 4, 5, 6].map(n => botao(d, String(n), i.n === n, () => poe({ n }), { d: 'n' + n }))),
        q('O que gasta para tocar?'), ch(GASTOS.map(g => botao(d, '<span>' + g[1] + '<small>' + g[2] + '</small></span>', i.g === g[0], () => poe({ g: g[0] }), { d: 'g' + g[0] }))),
        q('Mecânica especial'), ch(ESPECIAIS.map(s => botao(d, '<span>' + s[1] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</span>', i.e === s[0], () => poe({ e: s[0] }), { d: 'e' + s[0] }))));
      if (i.e === 'efeito') { const g = el(d, 'div', 'mus-ef'); for (const k of i.c) { const inp = d.createElement('input'); inp.value = (i.ef && i.ef[k]) || ''; inp.maxLength = 80; inp.placeholder = info(k)[5]; inp.setAttribute('aria-label', 'O que a nota ' + nome(k).toLowerCase() + ' faz'); inp.setAttribute('data-mus', 'f' + k); inp.onchange = () => { i = instrumento(Object.assign({}, i, { ef: Object.assign({}, i.ef, { [k]: inp.value }) })); mudar(i); }; g.append(el(d, 'span', '', casa(k, 18)), inp); } box.append(q('O que cada nota faz?'), g); }
      caixa.replaceChildren(box);
    }
    pinta();
  }
  // a música: clicar nas notas em ordem. mudar({ nt, nf })
  function editorSeq(caixa, h, mudar) {
    const d = caixa.ownerDocument; estilo(d);
    let nt = seq(h && h.nt), nf = int(h && h.nf, 0, nt.length, 0);
    const poe = () => { nf = Math.min(nf, nt.length); mudar({ nt: nt.slice(), nf }); manter(caixa, pinta); };
    function pinta() {
      const box = el(d, 'div', 'mus-ed'), ch = l => { const c = el(d, 'div', 'mus-ch'); l.forEach(x => c.appendChild(x)); return c; };
      box.append(el(d, 'div', '', linha(nt, 26, MAX)),
        ch(NOTAS.map(n => botao(d, casa(n[0], 20) + '<span>' + n[1] + '</span>', false, () => { if (nt.length < MAX) { nt.push(n[0]); som([n[0]]); poe(); } }, { cor: n[2], d: 'p' + n[0], off: nt.length >= MAX })).concat([botao(d, 'Apagar a última', false, () => { nt.pop(); poe(); }, { d: 'del', off: !nt.length }), botao(d, 'Ouvir', false, () => som(nt), { d: 'ouvir', off: !nt.length })])));
      if (nt.length) box.append(el(d, 'span', 'mus-q', 'Depois de lançar, o que fica na partitura?'), ch([0].concat(nt.map((_, i) => i + 1)).map(n => botao(d, n === 0 ? 'Nada' : n === nt.length ? 'Tudo' : n === 1 ? 'A última nota' : 'As últimas ' + n, nf === n, () => { nf = n; poe(); }, { d: 'k' + n }))));
      caixa.replaceChildren(box);
    }
    pinta();
  }

  const API = { DOURADA, MOLDE_DOURADO, temDourada, comDourada, ESTILOS, PASSO, compor, som, acordar, tocados, MAX, PRONTOS, NOTAS, GASTOS, ESPECIAIS, FORMAS, info, nome, seq, texto, instrumento, textoInst, doItem, itensDe, naMao, ler, podeTocar, tocar, apagar, podeEspecial, especial, situacao, trava, lancar, icone, casa, linha, estilo, editorInst, editorSeq };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') { window.TC = window.TC || {}; window.TC.musica = API; }
})(typeof window !== 'undefined' ? window : this);
