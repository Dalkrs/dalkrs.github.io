/* ---------------------------------------------------------------
   10e. SOM — os sons da vez (lote 7), feitos no próprio navegador, sem arquivo nenhum
   O gongo na vez de um aliado (os personagens dos jogadores e os NPCs do lado deles), o tambor na de um inimigo, dois
   toques claros no "Sua vez!" do jogador e o sino grave com tambor da rodada nova. Seguem a chave de som da mesa ao
   vivo ("Som ao rolar", tinycats:som, em cada aparelho): desligada, nada toca.
   --------------------------------------------------------------- */
/* (lote 541) O VOLUME DOS EFEITOS — magias, golpes especiais, cartas, ataques, bombas e momentos. Fica no fim do caminho do som
   (depois do compressor, que segura os picos): por isso baixar aqui baixa de verdade, até o som que já está tocando. Só neste
   aparelho. 100 é o som cheio; metade da barra soa como metade. */
const VolEf = (() => {
  const K = 'tinycats:som-efeitos-vol', nos = new Map();
  const valor = () => { try { const v = localStorage.getItem(K); return v == null || v === '' || !isFinite(Number(v)) ? 100 : Math.max(0, Math.min(100, Math.round(Number(v)))); } catch (e) { return mem; } };
  let mem = 100; const ganho = () => Math.pow(valor() / 100, 1.7);
  const acerta = () => { for (const [a, g] of nos) g.gain.setTargetAtTime(ganho(), a.currentTime, 0.03); };
  function define(v) { mem = Math.max(0, Math.min(100, Math.round(Number(v) || 0))); try { localStorage.setItem(K, String(mem)); } catch (e) { /* sem guardar: vale até recarregar */ } acerta(); return mem; }
  function saida(a) { let g = nos.get(a); if (!g) { g = a.createGain(); g.gain.value = ganho(); g.connect(a.destination); nos.set(a, g); } return g; }
  window.addEventListener('storage', e => { if (e.key === K) acerta(); });
  return { valor, define, ganho, saida };
})();
if (window.TC) window.TC.saidaFx = VolEf.saida;      // as notas do bardo (TC.musica) também saem por aqui
const Som = (() => {
  let saiPor = null;      // (lote 541) por onde sai o que toca agora: nos momentos, pelo volume dos efeitos
  let ac = null, ultimo = null, vezes = 0;
  const ligado = () => { try { return localStorage.getItem('tinycats:som') === '1'; } catch (e) { return false; } };
  function contexto() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); } catch (e) { ac = null; }
    return ac;
  }
  // um parcial: um oscilador com ataque curto e queda exponencial
  function tom(a, t0, freq, tipo, vol, dur, ataque) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + (ataque || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(saiPor || a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // o gongo: parciais que não são múltiplos uns dos outros, cada um caindo no seu tempo
  function gongo(a, t0, base, vol) {
    for (const [m, v, d] of [[1, 1, 2.6], [2.03, 0.5, 2.1], [2.74, 0.34, 1.7], [3.9, 0.2, 1.2], [5.4, 0.1, 0.9]]) tom(a, t0, base * m, 'sine', vol * v, d, 0.015);
  }
  // a batida do tambor: um tom que cai depressa (150 → 55 Hz) e um sopro curto de ruído abafado
  function tambor(a, t0, vol) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.25);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    o.connect(g); g.connect(saiPor || a.destination); o.start(t0); o.stop(t0 + 0.5);
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 900; gn.gain.value = vol * 0.5;
    s.connect(f); f.connect(gn); gn.connect(saiPor || a.destination); s.start(t0);
  }
  // qual: 'aliado' | 'inimigo' | 'sua' | 'rodada' → tocou?
  function tocar(qual) {
    if (!ligado()) return false;
    const a = contexto();
    if (!a) return false;
    try { if (a.state === 'suspended') a.resume(); } catch (e) { /* o navegador ainda não deixou tocar */ }
    try {
      const t0 = a.currentTime + 0.02;
      if (qual === 'inimigo') { tambor(a, t0, 0.6); tambor(a, t0 + 0.22, 0.45); }
      else if (qual === 'sua') { gongo(a, t0, 262, 0.28); gongo(a, t0 + 0.16, 392, 0.18); }
      else if (qual === 'rodada') { gongo(a, t0, 98, 0.36); tambor(a, t0, 0.32); }
      else gongo(a, t0, 196, 0.3);
    } catch (e) { return false; }
    ultimo = qual; vezes++;
    return true;
  }
  /* (lote 28) Os sons dos avisos da cena, só no aparelho do mestre (quem chama confere): um por tipo, curtos e
     baixos — a zona (um sino duplo, suave), a condição (dois toques de madeira) e o urgente (três batidas, para o HP
     abaixo de zero, a queda, a armadilha, os reforços). Valem a chave e o volume deste aparelho (o ícone do sino, no
     alto das Cenas: um clique liga e desliga; segurar abre o volume). O mesmo tipo não toca de novo antes de um
     segundo (vários avisos juntos fazem um som só). */
  const AV_KEY = 'tinycats:som-avisos', AV_VOL = 'tinycats:som-avisos-vol', TIPOS_AV = ['zona', 'condicao', 'urgente'];
  let ultimoAviso = null, vezesAviso = 0;
  const ultimoDe = {};
  const avisosLigados = () => { try { return localStorage.getItem(AV_KEY) !== '0'; } catch (e) { return true; } };
  function volumeAvisos() {
    try { const v = localStorage.getItem(AV_VOL); return v == null || v === '' || !isFinite(Number(v)) ? 70 : Math.max(0, Math.min(100, Math.round(Number(v)))); } catch (e) { return 70; }
  }
  function ligarAvisos(on) { try { localStorage.setItem(AV_KEY, on ? '1' : '0'); } catch (e) { /* sem armazenamento: vale até recarregar */ } }
  function volumeDosAvisos(v) { try { localStorage.setItem(AV_VOL, String(Math.max(0, Math.min(100, Math.round(Number(v) || 0))))); } catch (e) { /* idem */ } }
  // a batida de madeira: um triângulo que cai depressa, com o corpo uma oitava abaixo
  function madeira(a, t0, f, vol) { tom(a, t0, f, 'triangle', vol, 0.28, 0.004); tom(a, t0, f / 2, 'sine', vol * 0.6, 0.22, 0.004); }
  // o sino pequeno: dois parciais claros
  function sino(a, t0, f, vol) { tom(a, t0, f, 'sine', vol, 1.1, 0.008); tom(a, t0, f * 2.76, 'sine', vol * 0.25, 0.6, 0.008); }
  // tipo: 'zona' | 'condicao' | 'urgente'. teste: toca mesmo desligado e sem esperar (o "Ouvir" do volume) → tocou?
  function aviso(tipo, teste) {
    if (!TIPOS_AV.includes(tipo)) tipo = 'condicao';
    if (!teste && !avisosLigados()) return false;
    const vol = volumeAvisos() / 100;
    if (!(vol > 0)) return false;
    const agora = Date.now();
    if (!teste && ultimoDe[tipo] && agora - ultimoDe[tipo] < 1000) return false;
    ultimoDe[tipo] = agora;
    ultimoAviso = tipo; vezesAviso++;
    const a = contexto();
    if (!a) return true;
    try { if (a.state === 'suspended') a.resume(); } catch (e) { /* o navegador ainda não deixou tocar */ }
    try {
      const t0 = a.currentTime + 0.02, v = 0.5 * vol;
      if (tipo === 'zona') { sino(a, t0, 784, v * 0.45); sino(a, t0 + 0.15, 1046, v * 0.35); }
      else if (tipo === 'urgente') { for (let k = 0; k < 3; k++) madeira(a, t0 + k * 0.15, 880, v * 0.7); }
      else { madeira(a, t0, 587, v * 0.6); madeira(a, t0 + 0.1, 440, v * 0.5); }
    } catch (e) { /* sem som: o aviso escrito continua */ }
    return true;
  }
  /* (lote 47) O som de um momento preparado: o mestre solta, e cada aparelho com o som da mesa ligado toca o seu. */
  function ruido(a, t0, dur, freq, vol) {
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(saiPor || a.destination); s.start(t0);
  }
  // (lote 475) o estalar de dedos DE VERDADE: gravação "finger snap 02", de SoundCollectah (freesound.org/s/109400), em domínio público (CC0)
  const ESTALO = 'data:audio/mpeg;base64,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';
  let estaloBuf = null;
  function estalar(a) {
    const toca = buf => {
      const t0 = a.currentTime + 0.01, vai = (dt, vol, corte, pan, vel) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = vel; f.type = 'lowpass'; f.frequency.value = corte; g.gain.value = vol; s.connect(f); f.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(VolEf.saida(a)); p.connect(sala); } else { g.connect(VolEf.saida(a)); g.connect(sala); } s.start(t0 + dt); };
      // a sala: um lugar grande e vazio, que segura o estalo no ar
      const n = Math.floor(a.sampleRate * 2.6), ir = a.createBuffer(2, n, a.sampleRate), sala = a.createConvolver(), gs = a.createGain(); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let m = 0; for (let i = 0; i < n; i++) { const k = i / n; m += (Math.random() * 2 - 1 - m) * (0.6 - 0.5 * k); d[i] = m * Math.pow(1 - k, 3.2); } } sala.buffer = ir; gs.gain.value = 0.55; sala.connect(gs); gs.connect(VolEf.saida(a));
      vai(0, 0.95, 18000, 0, 1); for (let i = 1; i <= 6; i++) vai(i * 0.27 + i * i * 0.008, 0.5 * Math.pow(0.6, i - 1), 5200 * Math.pow(0.72, i - 1), i % 2 ? -0.65 : 0.65, 1 - i * 0.018);      // o eco: cada volta mais fraca, mais abafada e do outro lado
    };
    if (estaloBuf) return toca(estaloBuf);
    const s = atob(ESTALO.split(',')[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); a.decodeAudioData(u.buffer, buf => { estaloBuf = buf; toca(buf); }, () => { /* sem som */ });
  }
  let ultimoMomento = null, vezesMomento = 0;
  function momento(k) {
    ultimoMomento = k; vezesMomento++;
    if (!ligado()) return false;
    const a = contexto();
    if (!a) return true;
    try { if (a.state === 'suspended') a.resume(); } catch (e) { /* o navegador ainda não deixou tocar */ }
    try {
      const t0 = a.currentTime + 0.03; saiPor = VolEf.saida(a);
      if (k === 'trovao') { ruido(a, t0, 0.35, 2400, 0.5); ruido(a, t0 + 0.12, 2.8, 260, 0.9); }
      else if (k === 'gongo') gongo(a, t0, 98, 0.32);
      else if (k === 'estalo') estalar(a);
      else if (k === 'tambores') { for (const [dt, v] of [[0, 0.7], [0.3, 0.5], [0.6, 0.7], [0.75, 0.5], [1.05, 0.8], [1.5, 0.7], [1.8, 0.5], [2.1, 0.9]]) tambor(a, t0 + dt, v * 0.6); }
      else if (k === 'sino') { for (let n = 0; n < 3; n++) { tom(a, t0 + n * 0.9, 523, 'sine', 0.22, 2.2, 0.01); tom(a, t0 + n * 0.9, 523 * 2.76, 'sine', 0.06, 1.2, 0.01); } }
      else if (k === 'tremor') { tom(a, t0, 38, 'sine', 0.5, 2.6, 0.4); tom(a, t0, 55, 'triangle', 0.25, 2.2, 0.3); ruido(a, t0, 2.6, 180, 0.6); }
      else if (k === 'misterio') { tom(a, t0, 392, 'sine', 0.12, 2.4, 0.5); tom(a, t0, 395, 'sine', 0.12, 2.4, 0.5); tom(a, t0 + 0.8, 311, 'sine', 0.1, 2.2, 0.5); tom(a, t0 + 0.8, 466, 'sine', 0.07, 2.2, 0.5); }
    } catch (e) { /* sem som */ } finally { saiPor = null; }
    return true;
  }
  return { momento, _estalar: estalar, get ultimoMomento() { return ultimoMomento; }, get vezesMomento() { return vezesMomento; }, tocar, ligado, aviso, avisosLigados, ligarAvisos, volumeAvisos, volumeDosAvisos, get ultimo() { return ultimo; }, get vezes() { return vezes; },
    get ultimoAviso() { return ultimoAviso; }, get vezesAviso() { return vezesAviso; } };
})();
