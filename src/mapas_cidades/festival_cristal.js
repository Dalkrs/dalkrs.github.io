/* A Praça de Cristal em festa (lote 358) — o cenário de uma missão furtiva na Cidade do Progresso (Distrito do Engenho).
   Noite de festival: a praça de cristal no pé da Torre do Progresso, o anel do bonde, as barracas, o palco, as cordas de
   lanternas, os prédios do Engenho em volta (com os becos de trás) e a Estação do Engenho. 14 guardas com rota (ou posto)
   e cone de visão prontos, 50 civis espalhados. O VIP fica para o mestre pôr.
   Escala: 1 quadrado = 1,5 m. 84 × 60 quadrados (126 m × 90 m).
   Uso: no navegador das Cenas, montarFestival(__tc) → a cena pronta (sc), com px, paredes, luzes e tokens. */
function montarFestival(T) {
  const { PixelMapa: PM, newScene, newToken, Props, Rondas, uid } = T;
  const W = 84, H = 60, Q = 2, CW = W * Q, CH = H * Q, CX = 42, CY = 30, c = 32;
  const chao = new Uint8Array(CW * CH), o = [], muros = [], luzes = [], pontos = [];
  let sem = 20261217;
  const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
  const um = v => Math.round(v * 10) / 10, M = ch => ch.charCodeAt(0);
  const set = (i, j, m) => { if (i >= 0 && j >= 0 && i < CW && j < CH) chao[j * CW + i] = m; };
  const get = (x, y) => { const i = Math.floor(x * Q), j = Math.floor(y * Q); return i >= 0 && j >= 0 && i < CW && j < CH ? String.fromCharCode(chao[j * CW + i]) : ''; };
  const rect = (x0, y0, x1, y1, m) => { const v = M(m); for (let j = Math.floor(y0 * Q); j < Math.ceil(y1 * Q); j++) for (let i = Math.floor(x0 * Q); i < Math.ceil(x1 * Q); i++) set(i, j, v); };
  const anel = (cx, cy, r0, r1, m) => { const v = M(m); for (let j = Math.floor((cy - r1) * Q); j < Math.ceil((cy + r1) * Q); j++) for (let i = Math.floor((cx - r1) * Q); i < Math.ceil((cx + r1) * Q); i++) { const d = Math.hypot((i + 0.5) / Q - cx, (j + 0.5) / Q - cy); if (d >= r0 && d < r1) set(i, j, v); } };
  const ponto = (x, y, n, notas) => pontos.push({ x: um(x), y: um(y), n, notas: notas || '' });
  const luz = (x, y, bright, dim, cor) => luzes.push({ x, y, bright, dim, c: cor || '#ffc77a' });

  /* ---- o chão ---- */
  rect(0, 0, W, H, 'O');                                   // as placas de metal do Engenho
  rect(0, 0, W, 2, 'G'); rect(0, H - 2, W, H, 'G');        // os becos de trás (cascalho, escuros)
  rect(0, 0, 2, H, 'G'); rect(W - 2, 0, W, H, 'G');
  rect(CX - 2.5, 0, CX + 2.5, H, 'R'); rect(0, CY - 2.5, W, CY + 2.5, 'R');      // as ruas que chegam à praça
  anel(CX, CY, 0, 22, 'O'); anel(CX, CY, 0, 18, 'Q');     // o anel de metal e a praça de cristal
  anel(CX, CY, 9, 9.8, 'P');                               // o caminho das barracas

  /* ---- os prédios do Engenho em volta (com paredes de verdade e as portas) ---- */
  const parede = (x1, y1, x2, y2, k = 'wall', extra) => muros.push(Object.assign({ k, x1, y1, x2, y2 }, extra || {}));
  // a caixa de um prédio: as quatro paredes, com as portas (lado, posição ao longo do lado, largura, tipo)
  const caixa = (x0, y0, x1, y1, portas) => {
    const lados = { n: [x0, y0, x1, y0], s: [x0, y1, x1, y1], o: [x0, y0, x0, y1], l: [x1, y0, x1, y1] };
    for (const [ld, [ax, ay, bx, by]] of Object.entries(lados)) {
      const ps = (portas || []).filter(p => p[0] === ld).sort((a, b) => a[1] - b[1]);
      const horiz = ay === by; let t0 = horiz ? ax : ay; const fim = horiz ? bx : by;
      for (const [, pos, larg, tipo] of ps) {
        const a = pos - larg / 2, b = pos + larg / 2;
        if (a > t0) horiz ? parede(t0, ay, a, ay) : parede(ax, t0, ax, a);
        const ex = tipo === 'tranca' ? { locked: true } : tipo === 'secreta' ? { secret: true } : {};
        horiz ? parede(a, ay, b, ay, 'door', ex) : parede(ax, a, ax, b, 'door', ex);
        t0 = b;
      }
      if (fim > t0) horiz ? parede(t0, ay, fim, ay) : parede(ax, t0, ax, fim);
    }
  };
  const predio = (x0, y0, x1, y1, tel, nome, portas, notas) => {
    o.push(['b', x0, y0, x1, y1, tel, (x1 - x0) >= (y1 - y0) ? 1 : 0]);
    caixa(x0, y0, x1, y1, portas); ponto((x0 + x1) / 2, (y0 + y1) / 2, nome, notas);
  };
  // noroeste: a Academia dos Pensadores e a Biblioteca de Vidro (o beco entre as duas)
  predio(3, 3, 23, 12, 'cobre', 'A Academia dos Pensadores', [['s', 13, 2], ['n', 6, 1.2, 'tranca']], 'Fechada para a festa. A porta dos fundos (norte) está trancada.');
  predio(3, 15, 15, 24, 'ardosia', 'A Biblioteca de Vidro', [['l', 19.5, 1.5], ['o', 18, 1.2, 'tranca']], 'Janelas altas: de dentro se vê a praça. Bom lugar para olhar sem ser visto.');
  o.push(['C', 9, 19.5, 1.2, 1]);
  // nordeste: a Guilda dos Relojoeiros e a Torre dos Relógios
  predio(61, 3, 81, 12, 'cobre', 'A Guilda dos Relojoeiros', [['s', 66, 2], ['l', 7, 1.2, 'tranca']], 'Os relojoeiros vendem brinquedos de corda na festa. Os fundos dão no beco leste.');
  o.push(['q', 70, 15, 78, 23, 'chumbo']); caixa(70, 15, 78, 23, [['o', 20, 1.2]]); for (const w of muros.slice(-5)) if (w.k === 'wall') w.k = 'mureta';      // a torre: o vigia lá em cima vê por cima o.push(['C', 74, 19, 1.1, 0]);
  ponto(74, 19, 'A Torre dos Relógios', 'Escada por dentro até o alto. De lá se vê a praça inteira (e o anel do bonde).');
  // sudoeste: o Instituto dos Autômatos (com as chaminés) e o depósito
  predio(3, 36, 21, 45, 'chumbo', 'O Instituto dos Autômatos', [['n', 12, 2], ['s', 6, 1.2]], 'Autômatos de exibição no saguão. Um deles está quebrado e pode ser vestido.');
  o.push(['H', 6, 37.5], ['H', 18, 37.5]);
  predio(3, 48, 15, 57, 'chumbo', 'O Depósito da Festa', [['l', 52, 1.5], ['n', 9, 1.2]], 'Caixas de fogos de artifício, barris de óleo de cristal e as fantasias de reserva.');
  // sudeste: a Estação do Engenho (o trem sai para o leste) e a Casa das Patentes
  predio(61, 36, 81, 44, 'chumbo', 'A Estação do Engenho', [['o', 40, 2.5], ['s', 70, 2], ['l', 40, 1.5]], 'O último bonde da noite sai às 23h. Trem de carga parado na linha.');
  predio(64, 48, 79, 57, 'ardosia', 'A Casa das Patentes', [['n', 71, 1.5, 'tranca'], ['o', 52, 1.2, 'secreta']], 'Laboratórios fechados. Uma porta secreta no lado oeste dá no beco.');
  o.push(['U', 60, 46, 84, 46], ['u', 74, 46, 0], ['N', 2.5, 2.5, 2.5, 34, 0.35], ['N', 81.5, 26, 81.5, 58, 0.35]);
  ponto(78, 46, 'O trem de carga parado (fuga para o leste)');

  /* ---- a Torre do Progresso, no meio ---- */
  o.push(['q', CX - 4, CY - 4, CX + 4, CY + 4, 'chumbo'], ['C', CX, CY, 3.2, 1]);
  caixa(CX - 4, CY - 4, CX + 4, CY + 4, [['s', CX, 1.5, 'tranca']]);
  for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) o.push(['C', CX + dx, CY + dy, 1.2, 1]);
  ponto(CX, CY, 'A Torre do Progresso', 'A porta do pé da torre (sul) está trancada. Por dentro, o elevador a vapor sobe até o mirante.');

  /* ---- o anel do bonde (r = 20) ---- */
  { const pts = []; for (let a = 0; a <= 48; a++) pts.push([um(CX + Math.cos(a / 48 * Math.PI * 2) * 20), um(CY + Math.sin(a / 48 * Math.PI * 2) * 20)]);
    for (let k = 0; k + 1 < pts.length; k++) o.push(['U', pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
    o.push(['u', CX + 20, CY - 3, 90]); ponto(CX + 20, CY - 3, 'O bonde do anel (parado para a festa)', 'Dá para se esconder dentro ou subir no teto.'); }

  /* ---- o palco (norte) e a tenda de honra (sul) ---- */
  rect(CX - 6, CY - 16.5, CX + 6, CY - 12.5, 'w');
  ponto(CX, CY - 14.5, 'O palco', 'Música e discursos. Com a multidão olhando para o palco, sobra atenção para nada.');
  o.push(['s', CX - 4.5, CY + 12, 9, 4, 4]); o.push(['n', CX - 4.5, CY + 12], ['n', CX + 4.5, CY + 12]);
  parede(CX - 4.5, CY + 16, CX + 4.5, CY + 16, 'mureta'); parede(CX - 4.5, CY + 12, CX - 4.5, CY + 16, 'mureta'); parede(CX + 4.5, CY + 12, CX + 4.5, CY + 16, 'mureta');
  ponto(CX, CY + 14, 'A tenda de honra', 'Tenda grande, com a frente aberta para a praça. Pode servir para o VIP (o mestre decide).');

  /* ---- as barracas (no anel entre r = 10 e r = 16) ---- */
  const N_B = 16;
  for (let k = 0; k < N_B; k++) {
    const a = (k + 0.5) / N_B * Math.PI * 2, gx = Math.cos(a), gy = Math.sin(a);
    if (gy < -0.8 && Math.abs(gx) < 0.5) continue;                            // o palco
    if (gy > 0.8 && Math.abs(gx) < 0.5) continue;                             // a tenda de honra
    const r = 13 + (k % 2) * 1.6, x = CX + gx * r, y = CY + gy * r;
    if (Math.abs(x - CX) < 3 || Math.abs(y - CY) < 3) continue;              // as ruas cruzam a praça
    o.push(['s', um(x - 1.3), um(y - 0.9), 2.6, 1.8, k % 5]);
    if (k % 3 === 0) o.push(['a', um(x + gx * 2.2), um(y + gy * 2.2)]);
  }
  ponto(CX - 11, CY - 6, 'As barracas de comida', 'Bebida de vapor doce, espetos e pão de engrenagem. Veneno, sonífero ou distração.');
  ponto(CX + 11, CY + 6, 'A barraca das máscaras', 'Máscaras de latão para a festa: disfarce.');

  /* ---- as cordas de lanternas (da torre até o anel) e os lampiões ---- */
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + Math.PI / 8;
    for (let r = 6; r <= 18; r += 2.4) o.push(['n', um(CX + Math.cos(a) * r), um(CY + Math.sin(a) * r)]);
    luz(CX + Math.cos(a) * 12, CY + Math.sin(a) * 12, 2, 5, '#ffb070');
  }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = um(CX + Math.cos(a) * 21.5), y = um(CY + Math.sin(a) * 21.5); o.push(['y', x, y]); luz(x, y, 1.5, 4, '#ffd59a'); }
  luz(CX, CY - 14.5, 3, 7, '#ffe0a0');                     // o palco
  luz(CX, CY, 2, 6, '#7fd8ff');                            // a torre (o cristal grande brilha azul)
  for (const [x, y] of [[13, 13.5], [66, 15], [12, 46.5], [70, 45.5]]) luz(x, y, 1, 3, '#ffc77a');      // as portas dos prédios

  /* ---- os becos: caixas, barris e a escuridão ---- */
  for (const [x, y] of [[1, 8], [1, 28], [1, 50], [83, 10], [83, 33], [83, 52], [20, 1], [52, 1], [30, 59], [56, 59], [26, 14], [58, 14], [26, 47], [57, 50]]) o.push(['a', x, y]);
  o.push(['k', 26, 50, 0], ['k', 58, 40, 90], ['e', CX - 4, 5, 0.8, 1], ['e', CX + 4, 5, 0.8, 1], ['p', 58, 13, 0.7]);
  ponto(1, 30, 'O beco oeste (sem luz)', 'Corre atrás dos prédios do oeste. Escuro: só um guarda passa por aqui.');
  ponto(83, 30, 'O beco leste (sem luz)', 'Liga a Guilda à Estação por trás.');
  ponto(58, 13, 'O bueiro de vapor', 'Desce para as galerias de vapor do Engenho. Sai perto do Fosso Claro.');

  /* ---- a cena ---- */
  const sc = newScene('Praça de Cristal — Festival (missão furtiva)');
  sc.id = 'cena_festival_cristal';
  sc.cols = W; sc.rows = H; sc.cell = c;
  sc.grid = Object.assign({}, sc.grid, { unit: 1.5, unitName: 'm', alpha: 0.12 });
  sc.tone = 'noite'; sc.light = 'penumbra'; sc.bgColor = '#1c2230';
  sc.px = { v: 1, q: Q, W, H, c: PM.encodar(chao), o, n: 1, muros: 1 };
  for (const w of muros) sc.walls.push(Object.assign({ id: uid('wl'), k: w.k, x1: w.x1 * c, y1: w.y1 * c, x2: w.x2 * c, y2: w.y2 * c, open: false, locked: !!w.locked, secret: !!w.secret }));
  for (const l of luzes) sc.lights.push({ id: uid('lz'), name: 'Luz da festa', x: um(l.x * c), y: um(l.y * c), bright: l.bright, dim: l.dim, c: l.c, on: true, fl: true });
  for (const p of pontos) { const t = Props.novo(sc, 'interesse', p.x * c, p.y * c, 1, true); t.name = p.n; t.notes = p.notas; t.hidden = true; sc.tokens.push(t); }

  /* ---- os 14 guardas: rota (quadrados, o canto do token) e cone ---- */
  const G = [
    // os postos (olhando para um lado; dir em graus: 0 leste, 90 sul, 180 oeste, 270 norte)
    { n: 'Guarda do palco (esquerda)', p: [[CX - 7, CY - 17]], dir: 90, r: 7, a: 100 },
    { n: 'Guarda do palco (direita)', p: [[CX + 6, CY - 17]], dir: 90, r: 7, a: 100 },
    { n: 'Guarda da torre', p: [[CX - 1, CY + 4]], dir: 90, r: 6, a: 110 },
    { n: 'Guarda da tenda de honra', p: [[CX + 5, CY + 13]], dir: 180, r: 6, a: 100 },
    { n: 'Sentinela da Estação', p: [[59, CY + 9]], dir: 180, r: 7, a: 90 },
    { n: 'Sentinela da rua norte', p: [[CX + 3, 2]], dir: 90, r: 8, a: 70 },
    { n: 'Sentinela no alto da Torre dos Relógios', p: [[73, 18]], dir: 225, r: 12, a: 70 },
    // as rondas
    { n: 'Ronda do anel (horário)', p: [[CX + 21, CY - 1], [CX, CY + 21], [CX - 22, CY - 1], [CX - 1, CY - 22]], modo: 'volta', passo: 4, luz: 1 },
    { n: 'Ronda do anel (anti-horário)', p: [[CX - 22, CY - 1], [CX, CY + 21], [CX + 21, CY - 1], [CX - 1, CY - 22]], modo: 'volta', passo: 4, luz: 1, i: 2 },
    { n: 'Ronda das barracas', p: [[CX - 9, CY - 9], [CX + 9, CY - 9], [CX + 9, CY + 8], [CX - 9, CY + 8]], modo: 'volta', passo: 3 },
    { n: 'Ronda da rua leste-oeste', p: [[4, CY - 1], [80, CY - 1]], modo: 'ida', passo: 5, luz: 1 },
    { n: 'Ronda do beco norte', p: [[1, 0], [82, 0]], modo: 'ida', passo: 5, luz: 1 },
    { n: 'Ronda do beco sul', p: [[82, 58], [1, 58]], modo: 'ida', passo: 5, luz: 1 },
    { n: 'Ronda do beco oeste', p: [[0, 2], [0, 57]], modo: 'ida', passo: 4, luz: 1 },
  ];
  for (const g of G) {
    const [x, y] = g.p[0], t = newToken(sc, x * c, y * c, { name: g.n, color: '#5a6b8c' });
    t.roupa = { k: 'guarda' };
    const rota = g.p.length > 1 ? g.p : [];
    let dir = g.dir;
    if (dir == null && rota.length > 1) dir = Math.round(Math.atan2(rota[1][1] - rota[0][1], rota[1][0] - rota[0][0]) * 180 / Math.PI);
    t.ronda = Rondas.novaRonda({ pts: rota, i: g.i || 0, modo: g.modo || 'ida', passo: g.passo || 3, r: g.r || 6, a: g.a || 90, dir: ((dir || 90) + 360) % 360 });
    t.vis = Object.assign({}, t.vis, { on: false });
    if (g.luz) t.light = { on: true, bright: 1.5, dim: 4, c: '#ffd59a', fl: true };
    t.notes = (rota.length ? 'Faz a ronda.' : 'De posto.') + ' Guarda da cidade. Mude a rota no painel (bloco "Guarda").';
    sc.tokens.push(t);
  }

  /* ---- os 50 civis (a multidão; ninguém anda sozinho) ---- */
  const TIPOS = [['civil', 'Morador'], ['civil', 'Moradora'], ['funcionario', 'Engenheiro'], ['alquimista', 'Pensadora da Academia'], ['mercador', 'Vendedor'], ['bardo', 'Artista de rua'],
    ['cozinheiro', 'Cozinheiro da barraca'], ['criado', 'Criado de família rica'], ['mensageiro', 'Mensageiro'], ['mendigo', 'Pedinte do Baixio'], ['civil', 'Criança (com os pais)'], ['funcionario', 'Relojoeiro']];
  const livre = (x, y) => { const m = get(x + 0.5, y + 0.5); if (!'QPOR'.includes(m) || !m) return false; if (Math.hypot(x + 0.5 - CX, y + 0.5 - CY) < 5.5) return false; for (const t of sc.tokens) if (!t.prop && Math.abs(t.x / c - x) < 1 && Math.abs(t.y / c - y) < 1) return false; for (const q of o) if (q[0] === 's' && x + 0.5 > q[1] - 0.3 && x + 0.5 < q[1] + q[3] + 0.3 && y + 0.5 > q[2] - 0.3 && y + 0.5 < q[2] + q[4] + 0.3) return false; if (y > CY - 17 && y < CY - 12 && Math.abs(x - CX) < 7) return Math.random() < 0; return true; };
  const conta = new Map();
  let feitos = 0, tent = 0;
  while (feitos < 50 && tent < 5000) {
    tent++;
    // a maioria perto do palco e das barracas; alguns nas ruas e na estação
    const ang = rnd() * Math.PI * 2, rr = feitos < 40 ? 6 + rnd() * 15 : 20 + rnd() * 16;
    const x = Math.round(CX + Math.cos(ang) * rr), y = Math.round(CY + Math.sin(ang) * rr);
    if (x < 3 || y < 3 || x > W - 4 || y > H - 4 || !livre(x, y)) continue;
    const [roupa, nome] = TIPOS[Math.floor(rnd() * TIPOS.length)];
    conta.set(nome, (conta.get(nome) || 0) + 1);
    const t = newToken(sc, x * c, y * c, { name: nome + ' ' + conta.get(nome), color: '#8a7a5a' });
    t.roupa = { k: roupa }; t.vis = Object.assign({}, t.vis, { on: false }); t.showName = false;
    t.notes = 'Civil na festa.';
    sc.tokens.push(t); feitos++;
  }
  return { sc, n: { guardas: G.length, civis: feitos, paredes: muros.length, luzes: luzes.length, pontos: pontos.length, pecas: o.length } };
}
if (typeof module !== 'undefined') module.exports = { montarFestival };
