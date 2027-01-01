/* ---------------------------------------------------------------
   10e2. OS SONS GRAVADOS (lote 528) — as magias, os golpes especiais e as cartas, com gravações de verdade no lugar dos sons de
   8 bits. São de domínio público (sons/FONTES.md diz de onde veio cada um) e sem eco. Cada arquivo só é baixado quando vai tocar
   pela primeira vez. Valem a chave e o volume de "Sons do site" (o menu da conta); o estalar de dedos continua em 10e-som.js.
   Sons.tocar(id, { em, vol, vel, rev }): em = daqui a quantos ms; rev = de trás para a frente.
   Sons.fx(f, impacto): a animação de uma habilidade ou arma (App.habFx), chamada uma vez, quando ela aparece na tela.
   Sons.golpe(s, espera): o sinal de um golpe especial (GolpeEsp). Sons.lista([[id, ms, vol, o]]): uma sequência.
   --------------------------------------------------------------- */
const Sons = (() => {
  const Q = {papel:2,baralho:1,voa:3,magia:3,fogo:3,fogoimp:2,agua:3,onda:2,pedra:3,escombro:3,gelo:2,geloquebra:2,trovao:2,choque:3,planta:3,folhas:2,vento:2,luz:2,sombra:2,psi:2,lamina:4,metal:3,estocada:2,flecha:2,cravada:2,corrente:3,garra:2,mordida:2,soco:3,pancada:3,tremor:2,explosao:3,explosaogrande:2,vidro:2,vapor:2,fogos:3,pavio:1,queda:1,cura:2,escudo:2,aura:2,asas:2,bigorna:3,tiro:3,recarga:1,clique:1,range:3,passo:2,pano:2,terra:2,trava:2,mola:2,coracao:1,sussurro:2,trompa:2,canto:2,gongo:1,portal:2,feixe:2,sonico:2,carne:2,transforma:1,saque:2,ressoa:2,suga:2,tambor:2,rugido:2,chicote:1,corrida:1,raizes:2,raiolaco:1,ventolaco:1,dominio:1};
  const VER = 1, bufs = new Map(), ult = {}, log = []; let ac = null, saida = null, vozes = 0;
  const pref = () => { try { const S = window.TinySom || (window.top && window.top.TinySom); if (S && S.pref) return S.pref(); } catch (e) { /* outra origem */ } try { const v = JSON.parse(localStorage.getItem('tinycats:sons-jogo') || 'null'); if (v && typeof v === 'object') return { on: v.on !== false, vol: isFinite(Number(v.vol)) ? Math.max(0, Math.min(1, Number(v.vol))) : 0.25 }; } catch (e) { /* sem guardar */ } return { on: true, vol: 0.25 }; };
  function ctx() {
    if (ac) return ac; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ac = new AC(); saida = ac.createDynamicsCompressor(); saida.threshold.value = -10; saida.ratio.value = 6; saida.connect(VolEf.saida(ac)); } catch (e) { ac = null; } return ac;      // (muitos juntos não estouram)
  }
  function carrega(arq) { if (!bufs.has(arq)) bufs.set(arq, fetch('../sons/' + arq + '.mp3?v=' + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))).catch(() => { setTimeout(() => bufs.delete(arq), 30000); return null; })); return bufs.get(arq); }
  function virado(b) { if (!b._v) { const n = ac.createBuffer(1, b.length, b.sampleRate), d = n.getChannelData(0), s = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = s[d.length - 1 - i]; b._v = n; } return b._v; }
  function tocar(id, o) {
    o = o || {}; const em = Math.max(0, o.em || 0), n = Q[id], p = pref(), t = performance.now(); if (!n) return false; const quando = t + em;
    if (ult[id] != null && Math.abs(quando - ult[id]) < 70) return false; ult[id] = quando; log.push([id, Math.round(em)]); if (log.length > 120) log.shift();      // o mesmo som, quase na mesma hora, sai uma vez só
    if (!p.on || !(p.vol > 0) || !ctx() || vozes > 18) return false; const arq = id + (1 + Math.floor(Math.random() * n));
    vozes++; const fim = () => { vozes = Math.max(0, vozes - 1); };
    carrega(arq).then(b => {
      const falta = quando - performance.now(); if (!b || falta < -700) return fim(); if (ac.state === 'suspended') ac.resume().catch(() => {});
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = o.rev ? virado(b) : b; s.playbackRate.value = (o.vel || 1) * (0.95 + Math.random() * 0.1); g.gain.value = Math.min(1.1, p.vol * 3) * (o.vol == null ? 1 : o.vol); s.connect(g); g.connect(saida); s.onended = fim; s.start(ac.currentTime + Math.max(0, falta) / 1000); setTimeout(fim, 9000 + em);
    }).catch(fim); return true;
  }
  /* (lote 530) o som que não para: emenda sem corte (o arquivo dá a volta em 4 s) até para(chave). Baixa um pouco depois de 20 s,
     para dar para conversar */
  const lacos = new Map();
  function segue(chave, id, o) {
    const p = pref(), v = p.on ? Math.min(1.1, p.vol * 3) * (o.vol || 0.6) : 0; let q = lacos.get(chave); if (!(v > 0) || !ctx()) return para(chave);
    if (q) { if (q.g) q.g.gain.setTargetAtTime(v * (performance.now() - q.t > 20000 ? 0.5 : 1), ac.currentTime, 0.4); return; }
    q = { t: performance.now() }; lacos.set(chave, q); log.push([id, 'segue']);
    carrega(id + '1').then(b => { if (!b || lacos.get(chave) !== q) return; if (ac.state === 'suspended') ac.resume().catch(() => {}); const s = q.s = ac.createBufferSource(), g = q.g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 4.2; s.playbackRate.value = o.vel || 1; g.gain.value = 0; g.gain.setTargetAtTime(v, ac.currentTime, 0.12); s.connect(g); g.connect(saida); s.start(ac.currentTime, 0.2); });
  }
  function para(chave) { const q = lacos.get(chave); if (!q) return; lacos.delete(chave); log.push(['fim', 'segue']); if (q.s) { q.g.gain.cancelScheduledValues(ac.currentTime); q.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); q.s.stop(ac.currentTime + 0.7); } }
  const lista = (l, em, o) => { for (const [id, ms, vol, x] of l) tocar(id, Object.assign({ em: (em || 0) + (ms || 0), vol }, o, x)); };

  /* o elemento: [quando sai, quando chega] */
  const EL = { FOGO: ['fogo', 'fogoimp'], AGUA: ['onda', 'agua'], PEDRA: ['terra', 'escombro'], GELO: ['gelo', 'geloquebra'], TROVAO: ['choque', 'trovao'], PLANTA: ['folhas', 'planta'], VENTO: ['vento', 'vento'], LUZ: ['luz', 'luz'], SOMBRAS: ['sombra', 'sombra'], PSI: ['psi', 'psi'] };
  /* as animações: s o que toca ao sair; i ao chegar; e: 1 se o elemento toma o lugar dos dois (magia pura), sem ele o elemento soma */
  const V = [['voa', 0]], AN = {
    tiro: { s: V, i: [['magia', 0]], e: 1 }, bala: { s: [['tiro', 0]] }, flecha: { s: [['flecha', 0]], i: [['cravada', 0]] }, faca: { s: V, i: [['estocada', 0]] }, bola: { s: [['magia', 0, .8]], i: [['fogoimp', 0]], e: 1 }, pedra: { s: V, i: [['pedra', 0]] }, raio: { s: [['choque', 0]], i: [['choque', 0]] }, lanca: { s: [['lamina', 0]], i: [['cravada', 0], ['luz', 0, .6]] },
    corrente: { s: [['corrente', 0]], i: [['corrente', 60]] }, caveira: { s: [['sussurro', 0, .7]], i: [['sombra', 0]] }, feixe: { s: [['feixe', 0]], i: [['explosao', 120, .6]] }, agulhas: { s: [['voa', 0], ['voa', 90], ['voa', 180]], i: [['cravada', 0], ['cravada', 90], ['cravada', 180]] },
    corte: { s: [['lamina', 0], ['carne', 110, .5]] }, estocada: { s: [['voa', 0], ['estocada', 90]] }, impacto: { s: [['pancada', 0], ['soco', 0]] }, garra: { s: [['garra', 0]] }, garrasom: { s: [['garra', 60], ['sombra', 0, .7]] }, mordida: { s: [['mordida', 260]] }, cortex: { s: [['lamina', 0], ['lamina', 200], ['carne', 260, .5]] }, milcortes: { s: [0, 110, 220, 330, 440, 560, 700].map(t => ['lamina', t, .75]) }, punho: { s: [['vento', 0, .6], ['pancada', 380], ['escombro', 420, .7]] },
    explosao: { s: [['explosao', 0]] }, onda: { s: [['sonico', 0]] }, chuva: { s: [['queda', 0, .5], ['fogoimp', 350], ['explosao', 650, .8], ['fogoimp', 950]] }, nevoa: { s: [['vapor', 0, .7]] }, raioceu: { s: [['trovao', 0]] }, ondas: { s: [['sonico', 0, .8]] }, espadas: { s: [['saque', 0], ['lamina', 300], ['cravada', 480], ['metal', 620, .7], ['cravada', 760]] }, pilar: { s: [['feixe', 0], ['pancada', 260]] }, brotar: { s: [['terra', 0], ['planta', 180], ['planta', 340]] }, erguer: { s: [['tremor', 0], ['escombro', 250]] },
    queda: { s: [['queda', 0, .7], ['explosaogrande', 780]] }, tornado: { s: [['vento', 0], ['vento', 620, .8]] }, implosao: { s: [['suga', 0], ['pancada', 760]] }, florada: { s: [['folhas', 0], ['vento', 80, .6]] }, cura: { s: [['cura', 0]] }, escudo: { s: [['escudo', 0], ['ressoa', 40, .6]] }, aura: { s: [['aura', 0]] }, selo: { s: [['ressoa', 0], ['magia', 150]] }, asas: { s: [['asas', 0], ['asas', 420, .8]] }
  };
  // as bombas: o que toca antes de estourar, e o estouro
  const PRE = { pavio: 'pavio', quica: 'pancada', arco: 'voa', suga: 'suga', runa: 'ressoa' }, B = { bmbpolvora: [['explosao', 0]], bmbgranada: [['explosao', 0], ['metal', 70, .5]], bmbmina: [['clique', -120], ['explosao', 0], ['terra', 80, .7]], bmbcadeia: [0, 220, 440, 660].map(t => ['explosao', t, .85]), bmbbombard: [0, 230, 460, 700].map(t => ['explosao', t, .85]), bmbgrande: [['explosaogrande', 0], ['tremor', 200]], bmbfogo: [['fogoimp', 0], ['fogo', 200]], bmbfumaca: [['vapor', 0]], bmbgas: [['vapor', 0]], bmbluz: [['explosao', 0, .6], ['luz', 60]], bmbgelo: [['geloquebra', 0], ['gelo', 180]], bmbraio: [['trovao', 0], ['choque', 120]], bmbagua: [['agua', 0], ['onda', 150]], bmbsom: [['sonico', 0]], bmbiroma: [['feixe', 0], ['explosaogrande', 60]], bmbarcana: [['magia', 0], ['explosao', 60, .7]], bmbvazio: [['sombra', 0], ['explosaogrande', 80]], bmbsangue: [['carne', 0], ['pancada', 0]], bmbsagrada: [['luz', 0], ['explosao', 40, .7]], bmbfogos: [['fogos', 0], ['fogos', 600], ['fogos', 1200]] };
  let tiroEm = -1e9; const foiTiro = () => performance.now() - tiroEm < 6000;
  function fx(f, ti) {
    if (!f || f.nt) return; const em = f.t0 - performance.now(), an = f.an || 'tiro', el = EL[f.el];      // (f.nt: a música do bardo tem as notas dela)
    if (em < -600) return;
    if (B[an]) { const pre = Explosoes.L[an] && PRE[Explosoes.L[an][4].pre]; if (pre) tocar(pre, { em, vol: 0.8 }); lista(B[an], em + ti); return; }
    const a = AN[an] || AN.tiro, puro = a.e && el, chega = a.i ? ti : 0; if (!puro) lista(a.s, em); else tocar(el[0], { em });
    if (f.er) { tocar('voa', { em: em + Math.max(120, ti), vol: 0.8 }); return; }      // errou: só o vento
    if (f.np) return; if (a.i && !puro) lista(a.i, em + ti); if (el) tocar(el[1], { em: em + chega + (puro ? 0 : 60), vol: puro ? 1 : 0.8 });
    if (an === 'bala') tiroEm = performance.now();      // (lote 542) o tiro é só o tiro: sem baque em quem levou, nem o tambor se a pessoa cair
    if (Array.isArray(f.cad)) f.cad.forEach((z, i) => tocar(el ? el[0] : 'choque', { em: em + ti + 350 + i * 190, vol: 0.8 }));
  }

  /* os golpes especiais: [som, ms, volume]; b: o que toca em cada batida do golpe (s.bat). Sem nada escrito: a pancada nas batidas */
  const G = {
    cinema: { s: [['vento', 0, .6], ['tambor', 250]], b: '' }, impacto: { s: [['pancada', 0], ['escombro', 60, .6]], b: '' }, feixe: { s: [['aura', 0, .7], ['feixe', 300], ['explosao', 720]], b: '' }, pulso: { s: [['sonico', 0, .55]], b: '' }, fumaca: { s: [['vapor', 0, .7]], b: '' }, desviou: { s: V, b: '' },
    chuva: { s: Array.from({ length: 22 }, (x, i) => ['soco', 220 + i * 105, i % 3 ? .6 : 1]), b: '' }, contra: { s: [['escudo', 0], ['voa', 160]], b: 'pancada' }, duelo: { s: [['vento', 0, .5], ['saque', 500], ['tambor', 900]], b: '' }, duelofim: { s: [['lamina', 0], ['metal', 90], ['carne', 200]], b: '' }, dupla: { s: [['voa', 0], ['voa', 160], ['pancada', 420], ['explosao', 460, .6]], b: '' },
    atravessar: { s: [['vento', 200, .7]], b: 'escombro', b0: 'pancada' }, investida: { s: [['corrida', 0], ['vento', 200, .7]], b: 'escombro', bf: 'pancada' }, alto: { s: [['pancada', 220], ['vento', 240]], b: '' }, arrastar: { s: [['terra', 200], ['terra', 900, .7]], b: 'pancada' }, corte: { s: [['lamina', 170], ['saque', 500, .4], ['lamina', 1300], ['carne', 1340, .7]], b: '' }, punho: { s: [['vento', 0, .7]], b: 'pancada', bf: 'escombro' }, combo: { s: [['soco', 0]], b: '' }, batida: { s: [['pancada', 0]], b: '' },
    tetocai: { s: [['tremor', 0], ['escombro', 380], ['pedra', 620], ['escombro', 760, .8]], b: '' }, reacao: { s: [['vapor', 0], ['magia', 60, .5]], b: '' }, carregar: { s: [['aura', 0]], b: '' }, acusobe: { s: [['aura', 0], ['tremor', 120, .6], ['choque', 380, .5]], b: '' }, aura: { s: [['aura', 0], ['explosao', 380], ['escombro', 480, .7]], b: '' }, esfera: { s: [['suga', 0], ['suga', 900, .8], ['explosaogrande', 1650]], b: '' }, flutuar: { s: [['vento', 0]], b: '' }, blaster: { s: [['aura', 0, .7], ['feixe', 350], ['feixe', 1500, .8]], b: '' }, raiofim: { s: [['explosao', 0]], b: '' }, segurar: { s: [['escudo', 0], ['choque', 100]], b: '' }, orbita: { s: [['magia', 0], ['magia', 350, .7]], b: '' }, orbe: { s: [['voa', 0], ['fogoimp', 380]], b: '' }, roda: { s: [['magia', 0], ['voa', 300], ['voa', 600], ['voa', 900]], b: 'fogoimp' },
    divide: { s: [['saque', 0], ['lamina', 350], ['tremor', 480], ['escombro', 700]], b: '' }, soco: { s: [['vento', 0, .6]], b: 'pancada', bf: 'escombro' }, stomp: { s: [['rugido', 0, .7], ['tremor', 700, .8]], b: 'pancada', bf: 'escombro' }, mao: { s: [['terra', 0], ['tremor', 150]], b: 'pancada', bf: 'escombro' }, petalas: { s: [['folhas', 0], ['metal', 60, .5]], b: '' }, petalasfim: { s: [['vento', 0], ['folhas', 60], ['lamina', 300], ['lamina', 430]], b: '' }, aomeio: { s: [['saque', 0], ['lamina', 420], ['carne', 520]], b: '' },
    ceu: { s: [['vento', 0, .8], ['trovao', 250, .6]], b: '' }, runas: { s: [['ressoa', 0], ['magia', 250], ['tremor', 500, .6]], b: '' }, pilar: { s: [['feixe', 0], ['explosao', 380]], b: '' }, laminas: { s: [['saque', 0], ['saque', 220], ['ressoa', 380, .6]], b: '' }, lamina: { s: [['lamina', 0], ['cravada', 260]], b: '' }, correntes: { s: [['terra', 0], ['corrente', 120], ['corrente', 520]], b: '' }, infernais: { s: [['terra', 0], ['fogo', 150], ['rugido', 350, .7]], b: '' }, trocasombra: { s: [['sombra', 0], ['sombra', 500, .8]], b: '' }, rasgo: { s: [['lamina', 0], ['papel', 90], ['portal', 200, .6]], b: '' }, guardado: { s: [['portal', 0], ['suga', 100, .6]], b: '' },
    umcorte: { s: [['coracao', 0], ['coracao', 1050], ['saque', 1700]], b: '' }, umcortefim: { s: [['lamina', 0], ['carne', 420], ['tambor', 520]], b: '' }, uniao: { s: [['aura', 0], ['vento', 500], ['explosao', 1100]], b: '' }, choque: { s: [['feixe', 0], ['choque', 200]], b: '' }, rebate: { s: [['voa', 0], ['metal', 120]], b: '' },
    bombagruda: { s: [['trava', 0], ['pavio', 150]], b: '' }, minado: { s: [['trava', 0], ['terra', 120], ['trava', 350]], b: '' }, detonar: { s: [['clique', 0], ['trava', 120]], b: '' }, autobomba: { s: [['pavio', 0], ['aura', 200, .7]], b: '' }, toquebomba: { s: [['choque', 0]], b: '' }, bombavoa: { s: V, b: '' }, bombasuga: { s: [['suga', 0]], b: '' }, rebatebomba: { s: V, b: '' },
    dominio: { s: [['dominio', 0]], b: '' }, regiao: { s: [['dominio', 0]], b: '' }, lua: { s: [['coracao', 0], ['sombra', 300], ['canto', 500, .5]], b: '' }, espirito: { s: [], b: '' }, alma: { s: [['sussurro', 0], ['sombra', 200]], b: '' }, puxaesp: { s: [['corrente', 0], ['sussurro', 200]], b: '' }, tornado: { s: [['vento', 0], ['suga', 100, .8], ['tremor', 300, .6]], b: '' }, transforma: { s: [['transforma', 0], ['explosao', 1500, .7]], b: '' }, copias: { s: [['sombra', 0], ['vapor', 200, .6]], b: '' }, suspiro: { s: [['coracao', 0], ['coracao', 1050], ['trompa', 1500, .7]], b: '' }, golpefinal: { s: [['lamina', 100], ['pancada', 260], ['tambor', 300]], b: '' },
    morte: { s: [['tremor', 0], ['rugido', 200], ['explosaogrande', 900]], b: '' }, renasce: { s: [['coracao', 0], ['transforma', 700], ['explosao', 2300]], b: '' }, escvolta: { s: [['escudo', 0], ['ressoa', 60]], b: '' }, escquebra: { s: [['vidro', 0], ['metal', 0]], b: '' }, escreforca: { s: [['escudo', 0], ['aura', 100, .6]], b: '' }, marionete: { s: [['range', 0], ['corrente', 300, .6]], b: '' }, porabre: { s: [['portal', 0]], b: '' }, porfecha: { s: [['suga', 0]], b: '' }, porsai: { s: [['rugido', 0], ['passo', 500]], b: '' }, porestaca: { s: [['planta', 0], ['cravada', 200]], b: '' }, porchuva: { s: [['fogoimp', 0], ['fogoimp', 300]], b: '' }, porpuxa: { s: [['suga', 0]], b: '' }
  };
  function golpe(s, D) {
    if (s.g === 'cinema' && s.n === 9) { tocar('dominio', { em: 250 }); return; }      // (lote 530) o domínio: o ar é puxado e o baque cai quando ele abre (1,5 s)
    const g = G[s.g] || { s: [], b: 'pancada' }, bat = s.bat || []; if (s.cin && s.g !== 'cinema') lista(G.cinema.s, 0); lista(g.s, D);
    if (g.b) bat.forEach(([ms], i) => tocar(i === 0 && g.b0 ? g.b0 : i === bat.length - 1 && g.bf ? g.bf : g.b, { em: D + ms }));
  }
  // o mestre toca aqui e na tela de todos
  const todos = id => { tocar(id); try { Nuvem.golpeEsp({ g: 'som', nm: id }); } catch (e) { /* sem mesa */ } };
  return { tocar, segue, para, lacos, lista, fx, foiTiro, golpe, todos, EL, log, _q: Q, _an: AN, _b: B, _g: G, _carrega: a => ctx() && carrega(a) };
})();
