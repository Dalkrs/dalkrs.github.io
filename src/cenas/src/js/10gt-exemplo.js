/* ---------------------------------------------------------------
   10gt. O ESTILO POR EXEMPLO (lote 156) — o colapso de funções de onda (Wave Function Collapse, o modelo de sobreposição):
   o gerador olha um exemplo pequeno, aprende os pedaços de 3 × 3 que aparecem nele (e quantas vezes) e monta um mapa
   grande só com pedaços que se encaixam como no exemplo. O mapa sai "no mesmo jeito": o labirinto vira labirinto, a
   caverna vira caverna.
   As casas: x (parede ou rocha), . (chão), p (porta), a (água), m (mato).
   O exemplo vem de três lugares: os prontos (abaixo), o desenho do mestre (uma grade de 12 × 12) e uma cena dele (as
   paredes viram casas de parede; um pedaço de até 24 × 24 do meio).
   --------------------------------------------------------------- */
const Exemplo = (() => {
  const CASAS = [['x', 'Parede'], ['.', 'Chão'], ['p', 'Porta'], ['a', 'Água'], ['m', 'Mato'],
    // (lote 367) mais tipos: os chãos, a ponte e o que fica em cima do chão (a árvore, a pedra, a coluna)
    ['w', 'Assoalho'], ['c', 'Calçada'], ['d', 'Terra'], ['e', 'Areia'], ['b', 'Ponte'], ['t', 'Árvore'], ['r', 'Pedra'], ['o', 'Coluna']];
  const COR = { x: '#2a2622', '.': '#b9a98a', p: '#d4893a', a: '#3f7396', m: '#5d8a3e', w: '#8a6040', c: '#9a9aa2', d: '#7a5a3a', e: '#d8c28a', b: '#a87848', t: '#2f6a32', r: '#6f6e79', o: '#c9c2b4' };
  // (lote 367) a dica de cada tinta (o que ela vira no mapa)
  const DICA = { x: 'Rocha e paredes (o fundo)', '.': 'O chão escolhido embaixo', p: 'Porta: no meio de uma parede de 1 quadrado', a: 'Água (não se anda)', m: 'Grama com arbustos',
    w: 'Chão de tábuas', c: 'Chão de pedras (rua)', d: 'Chão de terra', e: 'Chão de areia', b: 'Tábuas por cima da água', t: 'Uma árvore em cada quadrado', r: 'Uma pedra em cada quadrado', o: 'Uma coluna em cada quadrado' };
  const PRONTOS = {
    labirinto: { n: 'Labirinto', chao: 'laje', cerca: true, g: [
      '.x.x...x...x',
      'xx.xxxxxxxxx',
      '.x...x.x....',
      '.xxx.xxx.xxx',
      '.x.x.x...x..',
      '.xxx.xxxxxxx',
      '...x.x...x.x',
      '.x.xxx.x.x.x',
      '...x...x.x..',
      'xxxxxx.x.x.x',
      '...x.......x',
      '.x.xxx.xxx.x'] },
    caverna: { n: 'Caverna', chao: 'terra', g: [
      'xxxxxxxxxxxxxx',
      'xxx...xxxx..xx',
      'xx.....xx....x',
      'x......x...a.x',
      'x..xx.....aa.x',
      'xx.xxx.......x',
      'xx..xx..xx..xx',
      'x....x.xxx..xx',
      'x.aa......xxxx',
      'xx.a...x...xxx',
      'xxx...xxx..xxx',
      'xxxxxxxxxxxxxx'] },
    salas: { n: 'Salas e corredores', chao: 'laje', g: [
      'xxxxxxxxxxxxxx',
      'x....xxxxx...x',
      'x....p...p...x',
      'x....xx.xx...x',
      'xxpxxxx.xxxpxx',
      'xx.xxxx.xxx.xx',
      'xx.......xx.xx',
      'xx.xxxxx.xx.xx',
      'x...xx.....p.x',
      'x...p......x.x',
      'x...xx.....x.x',
      'xxxxxxxxxxxxxx'] },
    cidade: { n: 'Cidade em quarteirões', chao: 'calcada', g: [
      '.............',
      '.xxx.xxx.xxx.',
      '.xxx.xxx.xxx.',
      '.xxx.xxx.xxx.',
      '.............',
      '.xx.......xx.',
      '.xx..mmm..xx.',
      '.xx..mmm..xx.',
      '.............',
      '.xxx.xxxx.xx.',
      '.xxx.xxxx.xx.',
      '.............'] },
    jardim: { n: 'Jardim', chao: 'grama', g: [
      'mmmmmmmmmmmmm',
      'm.....m.....m',
      'm.mmm.m.mmm.m',
      'm.m.......m.m',
      'm.m..aaa..m.m',
      'm....aaa....m',
      'm.m..aaa..m.m',
      'm.m.......m.m',
      'm.mmm.m.mmm.m',
      'm.....m.....m',
      'mmmmmmmmmmmmm'] },
    ruinas: { n: 'Ruínas', chao: 'laje', g: [
      'mmm.....mmmm.',
      'm.xx.x...x..m',
      '..x....m.x...',
      '.xx.xx...xxx.',
      '....m..mm....',
      '.x.......x.x.',
      '.x..xx.x...x.',
      '.xx.x....xxx.',
      '..m...m......',
      'm..xx..xx.m.m',
      'mm.....m..mmm'] },
  };
  const LISTA = Object.keys(PRONTOS).map(k => [k, PRONTOS[k].n]);
  const valida = g => Array.isArray(g) && g.length >= 4 && g.length <= 40 && g.every(l => typeof l === 'string' && l.length === g[0].length && l.length >= 4 && l.length <= 40 && /^[x.pamwcdebtro]+$/.test(l));
  const vazio = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
  const desenhoPadrao = () => PRONTOS.salas.g.map(l => l.slice(0, 12)).slice(0, 12);

  /* ---------------- aprender: os pedaços N × N do exemplo (com os giros e os espelhos, se pedido) ---------------- */
  const gira = g => { const H = g.length, W = g[0].length, out = []; for (let x = 0; x < W; x++) { let l = ''; for (let y = H - 1; y >= 0; y--) l += g[y][x]; out.push(l); } return out; };
  const espelha = g => g.map(l => l.split('').reverse().join(''));
  function aprender(g, N, sim) {
    const H = g.length, W = g[0].length, pats = new Map();
    const grades = [g];
    if (sim) { let q = g; for (let i = 0; i < 3; i++) { q = gira(q); grades.push(q); } for (const x of grades.slice()) grades.push(espelha(x)); }
    // (a entrada dá a volta: o pedaço que passa da beira continua do outro lado — assim todo pedaço tem com quem se encaixar)
    for (const G of grades) { const gh = G.length, gw = G[0].length; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s2 = ''; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s2 += G[(y + j) % gh][(x + i) % gw]; pats.set(s2, (pats.get(s2) || 0) + 1); } }
    const P = [...pats.keys()], peso = P.map(k => pats.get(k));
    const at = (k, i, j) => P[k][j * N + i];
    // o encaixe: b pode ficar em (dx, dy) de a, se as partes que se cobrem são iguais
    const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const comb = DIRS.map(([dx, dy]) => P.map((_, a) => {
      const l = [];
      for (let b = 0; b < P.length; b++) {
        let ok = true;
        for (let j = Math.max(0, dy); j < Math.min(N, N + dy) && ok; j++) for (let i = Math.max(0, dx); i < Math.min(N, N + dx); i++) if (at(a, i, j) !== at(b, i - dx, j - dy)) { ok = false; break; }
        if (ok) l.push(b);
      }
      return l;
    }));
    return { N, P, peso, comb, at, borda: (g[0] + g[H - 1] + g.map(l => l[0] + l[W - 1]).join('')).split('').every(c => c === g[0][0]) ? g[0][0] : null };
  }

  /* ---------------- gerar: W × H casas (ou null, se não deu) ---------------- */
  function gerar(M, W, H, r) {
    const { N, P, peso, comb, at } = M, NP = P.length;
    if (!NP) return null;
    const GW = W - N + 1, GH = H - N + 1, C = GW * GH;
    if (GW < 1 || GH < 1) return null;
    const pode = new Uint8Array(C * NP).fill(1), n = new Int32Array(C).fill(NP);
    const somaP = new Float64Array(C), somaPL = new Float64Array(C);
    const pl = peso.map(w => w * Math.log(w)), tot = peso.reduce((a, b) => a + b, 0), totL = pl.reduce((a, b) => a + b, 0);
    somaP.fill(tot); somaPL.fill(totL);
    const OPP = [1, 0, 3, 2], DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    // os contadores do AC-4: cont[(c * 4 + d) * NP + b] = quantos de a, no vizinho do lado d, ainda deixam b
    const cont = new Int16Array(C * 4 * NP);
    for (let c = 0; c < C; c++) for (let d = 0; d < 4; d++) for (let b = 0; b < NP; b++) cont[(c * 4 + d) * NP + b] = comb[OPP[d]][b].length;
    const pilha = [];
    let erro = false;
    const tira = (c, b) => {
      if (!pode[c * NP + b]) return;
      pode[c * NP + b] = 0; n[c]--; somaP[c] -= peso[b]; somaPL[c] -= pl[b];
      if (n[c] <= 0) erro = true;
      pilha.push(c, b);
    };
    const espalha = () => {
      while (pilha.length && !erro) {
        const b = pilha.pop(), c = pilha.pop(), x = c % GW, y = (c - x) / GW;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const v = ny * GW + nx, l = comb[d][b];
          for (const k of l) { const i = (v * 4 + d) * NP + k; cont[i]--; if (cont[i] === 0) tira(v, k); }
        }
      }
    };
    // a beira: se o exemplo tem a beira toda de uma casa (a parede em volta), o mapa também tem
    if (M.borda) {
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const c = y * GW + x;
        for (let k = 0; k < NP; k++) {
          let ok = true;
          if (x === 0) for (let j = 0; j < N; j++) if (at(k, 0, j) !== M.borda) ok = false;
          if (y === 0) for (let i = 0; i < N; i++) if (at(k, i, 0) !== M.borda) ok = false;
          if (x === GW - 1) for (let j = 0; j < N; j++) if (at(k, N - 1, j) !== M.borda) ok = false;
          if (y === GH - 1) for (let i = 0; i < N; i++) if (at(k, i, N - 1) !== M.borda) ok = false;
          if (!ok) tira(c, k);
        }
      }
      espalha();
      if (erro) return null;
    }
    for (let passo = 0; passo < C; passo++) {
      // a casa com menos incerteza (a entropia de Shannon, com um ruído para desempatar)
      let melhor = -1, menor = Infinity;
      for (let c = 0; c < C; c++) {
        if (n[c] <= 1) continue;
        const e = Math.log(somaP[c]) - somaPL[c] / somaP[c] + r() * 1e-6;
        if (e < menor) { menor = e; melhor = c; }
      }
      if (melhor < 0) break;
      // sorteia um pedaço, pelo peso
      let alvo = r() * somaP[melhor], esc = -1;
      for (let k = 0; k < NP; k++) if (pode[melhor * NP + k]) { alvo -= peso[k]; if (alvo <= 0) { esc = k; break; } }
      if (esc < 0) for (let k = NP - 1; k >= 0; k--) if (pode[melhor * NP + k]) { esc = k; break; }
      for (let k = 0; k < NP; k++) if (k !== esc && pode[melhor * NP + k]) tira(melhor, k);
      espalha();
      if (erro) return null;
    }
    // o mapa: cada casa vem do canto do pedaço dela (as últimas fileiras, do resto do pedaço da beira)
    const out = Array.from({ length: H }, () => new Array(W).fill('x'));
    const pat = c => { for (let k = 0; k < NP; k++) if (pode[c * NP + k]) return k; return 0; };
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const k = pat(y * GW + x);
      out[y][x] = at(k, 0, 0);
      if (x === GW - 1) for (let i = 1; i < N; i++) out[y][x + i] = at(k, i, 0);
      if (y === GH - 1) for (let j = 1; j < N; j++) out[y + j][x] = at(k, 0, j);
      if (x === GW - 1 && y === GH - 1) for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) out[y + j][x + i] = at(k, i, j);
    }
    return out.map(l => l.join(''));
  }
  // tenta algumas vezes (com outra semente); sem os giros, se o exemplo tiver pedaços demais
  function fazer(g, W, H, seed, sim, cerca) {
    if (!valida(g)) return null;
    let M = aprender(g, 3, sim);
    if (M.P.length > 420 && sim) M = aprender(g, 3, false);
    if (M.P.length > 700) return null;
    for (let t = 0; t < 10; t++) {
      const r = mulberry(((seed >>> 0) + t * 7919) || 1);
      let out = gerar(t < 6 ? M : Object.assign({}, M, { borda: null }), W, H, r);
      if (out && cerca) out = out.map((l, y) => (y === 0 || y === H - 1 ? 'x'.repeat(W) : 'x' + l.slice(1, W - 1) + 'x'));
      if (out) return { g: limpar(out), padroes: M.P.length, tentativas: t + 1 };
    }
    return null;
  }
  // depois: só a maior região de chão fica (o resto vira parede); a porta sem parede dos dois lados vira chão
  // depois: as regiões de chão soltas se ligam à maior por uma abertura numa parede de 1 casa (as que não dá, viram
  // parede); a porta sem parede dos dois lados vira chão
  function limpar(g) {
    const H = g.length, W = g[0].length, a = g.map(l => l.split('')), anda = c => c !== 'x';
    const regioes = () => {
      const id = new Int32Array(W * H).fill(-1), tam = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!anda(a[y][x]) || id[y * W + x] >= 0) continue;
        const k = tam.length, fila = [y * W + x]; id[y * W + x] = k;
        for (let i = 0; i < fila.length; i++) { const q = fila[i], qx = q % W, qy = (q - qx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || !anda(a[ny][nx]) || id[ny * W + nx] >= 0) continue; id[ny * W + nx] = k; fila.push(ny * W + nx); } }
        tam.push(fila.length);
      }
      return { id, tam };
    };
    for (let volta = 0; volta < 60; volta++) {
      const { id, tam } = regioes();
      if (tam.length <= 1) break;
      const maior = tam.indexOf(Math.max(...tam));
      // a parede de 1 casa entre a maior e outra: abre (a do meio da lista, para não ser sempre na beira)
      const cand = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        if (a[y][x] !== 'x') continue;
        for (const [p1, p2] of [[[x - 1, y], [x + 1, y]], [[x, y - 1], [x, y + 1]]]) {
          const i1 = id[p1[1] * W + p1[0]], i2 = id[p2[1] * W + p2[0]];
          if (i1 >= 0 && i2 >= 0 && i1 !== i2 && (i1 === maior || i2 === maior)) cand.push([x, y]);
        }
      }
      if (!cand.length) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (anda(a[y][x]) && id[y * W + x] !== maior) a[y][x] = 'x';      // (lote 157: a água e o mato soltos também)
        break;
      }
      const [x, y] = cand[Math.floor(cand.length / 2)];
      a[y][x] = '.';
    }
    const S = (x, y) => x < 0 || y < 0 || x >= W || y >= H || a[y][x] === 'x';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[y][x] === 'p' && !((S(x - 1, y) && S(x + 1, y) && !S(x, y - 1) && !S(x, y + 1)) || (S(x, y - 1) && S(x, y + 1) && !S(x - 1, y) && !S(x + 1, y)))) a[y][x] = '.';
    return a.map(l => l.join(''));
  }

  /* ---------------- o exemplo de uma cena: as paredes viram casas de parede (um pedaço do meio) ---------------- */
  function daCena(sc, max) {
    if (!sc || !sc.cols || !sc.rows) return null;
    max = max || 24;
    const c = sc.cell, W = sc.cols, H = sc.rows, M = Vigia.novo(W, H);
    for (const w of sc.walls || []) { const k = w.k || 'wall'; if (k === 'wall' || k === 'mureta' || k === 'door' || k === 'window') Vigia.parede(M, w.x1 / c, w.y1 / c, w.x2 / c, w.y2 / c, k !== 'door', true); }
    // fora: o que se alcança da beira sem passar parede (as portas fecham); fora vira parede
    const fora = new Uint8Array(W * H), fila = [];
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { fora[y * W + x] = 1; fila.push(y * W + x); }
    for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { fora[y * W + x] = 1; fila.push(y * W + x); }
    for (let i = 0; i < fila.length; i++) { const q = fila[i], x = q % W, y = (q - x) / W; for (const [dx, dy, b] of [[1, 0, M.pV[y * (W + 1) + x + 1]], [-1, 0, M.pV[y * (W + 1) + x]], [0, 1, M.pH[(y + 1) * W + x]], [0, -1, M.pH[y * W + x]]]) { const nx = x + dx, ny = y + dy; if (b || nx < 0 || ny < 0 || nx >= W || ny >= H || fora[ny * W + nx]) continue; fora[ny * W + nx] = 1; fila.push(ny * W + nx); } }
    const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (fora[y * W + x] ? 'x' : '.')));
    // as paredes de dentro (entre duas casas de chão): a casa da direita (ou de baixo) vira parede; a porta, porta
    const porta = new Set();
    for (const w of sc.walls || []) if (w.k === 'door') porta.add(Math.round(Math.min(w.x1, w.x2) / c) + ',' + Math.round(Math.min(w.y1, w.y2) / c) + (Math.abs(w.x2 - w.x1) < Math.abs(w.y2 - w.y1) ? 'v' : 'h'));
    for (let y = 0; y < H; y++) for (let x = 1; x < W; x++) if (M.pV[y * (W + 1) + x] && g[y][x] === '.' && g[y][x - 1] === '.') g[y][x] = porta.has(x + ',' + y + 'v') ? 'p' : 'x';
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (M.pH[y * W + x] && g[y][x] === '.' && g[y - 1][x] === '.') g[y][x] = porta.has(x + ',' + y + 'h') ? 'p' : 'x';
    // a água e o mato, pelos objetos e pelas áreas da cena? (não: o exemplo da cena é de paredes e chão)
    // o pedaço do meio com mais chão (até max × max)
    const w = Math.min(W, max), h = Math.min(H, max);
    let best = null, bn = -1;
    for (let y0 = 0; y0 + h <= H; y0 += 2) for (let x0 = 0; x0 + w <= W; x0 += 2) {
      let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (g[y][x] !== 'x') n++;
      const bom = n > 0 && n < w * h * 0.85 ? n : n * 0.3;
      if (bom > bn) { bn = bom; best = [x0, y0]; }
    }
    if (!best) return null;
    const out = []; for (let y = best[1]; y < best[1] + h; y++) out.push(g[y].slice(best[0], best[0] + w).join(''));
    return out.some(l => /[.p]/.test(l)) ? out : null;
  }

  /* ---------------- o desenho: a grade de 12 × 12 onde o mestre pinta ----------------
     (lote 157) A tinta escolhida fica escolhida (a janela redesenha a cada traço); o botão direito pinta parede; Desfazer
     volta o último traço; "Encher" pinta a grade toda com a tinta; a linha de baixo diz quanto chão tem e avisa quando o
     desenho vai dar um mapa ruim (pouco chão, corredores finos demais). */
  const ed = { tinta: '.', hist: [] };
  function avaliar(g) {
    const t = g.join(''), n = t.length, chao = (t.match(/[.pwcdebro]/g) || []).length, agua = (t.match(/a/g) || []).length, mato = (t.match(/[mt]/g) || []).length, parede = (t.match(/x/g) || []).length;
    const avisos = [];
    if (chao / n < 0.25) avisos.push('pouco chão: o mapa vai sair quase todo de rocha');
    if (parede / n < 0.08 && chao / n > 0.8) avisos.push('quase sem parede: o mapa vai sair todo aberto');
    // os corredores de 1 quadrado: o chão com parede dos dois lados (na linha ou na coluna)
    let fino = 0;
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) if (g[y][x] === '.' && ((g[y][x - 1] === 'x' && g[y][x + 1] === 'x') || (g[y - 1][x] === 'x' && g[y + 1][x] === 'x'))) fino++;
    if (chao && fino / chao > 0.6) avisos.push('quase tudo é corredor de 1 quadrado: faça umas salas de 3 × 3 ou mais');
    return { chao: Math.round(chao / n * 100), agua: Math.round(agua / n * 100), mato: Math.round(mato / n * 100), parede: Math.round(parede / n * 100), avisos };
  }
  /* (lote 367) O editor, mais fácil: as ferramentas (o pincel de 1, 2 ou 3 quadrados, o retângulo, o balde e a borracha),
     a grade de 12 ou 16, e o desenho já em pixel (como o chão vai ficar no mapa), com a porta marcada. */
  const FERR = [['pincel', 'Pincel'], ['ret', 'Retângulo'], ['balde', 'Balde'], ['borracha', 'Borracha']];
  const ed2 = { ferr: 'pincel', tam: 1, chao: 'laje' };
  // a cor de pixel de cada casa (o material do chão em pixel)
  const MAT_DE = { x: 'k', a: 'a', m: 'g', t: 'g', w: 'w', b: 'w', c: 'r', d: 't', e: 'A' };
  const CHAO_MAT = { laje: 'P', madeira: 'w', terra: 't', calcada: 'r', grama: 'g' };
  function emPixel(linhas, chao) {
    const L = linhas.length, q = 2, arr = new Uint8Array(L * q * L * q), o = [];
    const ch = CHAO_MAT[chao] || 'P';
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const k = linhas[y][x], m = (MAT_DE[k] || ch).charCodeAt(0);
      for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) arr[(y * q + j) * L * q + x * q + i] = m;
      if (k === 't') o.push(['T', x + 0.5, y + 0.5, 0.55, 0]);
      else if (k === 'r') o.push(['R', x + 0.5, y + 0.5, 0.38]);
      else if (k === 'o') o.push(['o', x + 0.5, y + 0.5, 0.32]);
      else if (k === 'm' && (x * 7 + y * 13) % 3 === 0) o.push(['T', x + 0.5, y + 0.5, 0.3, 0]);
    }
    try { return PixelMapa.desenhar({ v: 1, q, W: L, H: L, c: PixelMapa.encodar(arr), o, n: 1 }); } catch (e) { return null; }
  }
  function editor(g, K, aoMudar, op) {
    op = op || {};
    if (op.chao) ed2.chao = op.chao === 'auto' ? 'laje' : op.chao;
    let pintando = false, tintaAgora = ed.tinta, ini = null, fimR = null;
    const L = g.length, cel = Math.floor(384 / L), cv = h('canvas', { class: 'ex-cv', id: 'ex-cv', width: L * cel, height: L * cel, 'aria-label': 'O desenho do exemplo: clique e arraste para pintar; o botão direito apaga (vira parede)' });
    const linhas = g.map(l => l.split(''));
    const pinta = () => {
      const c = cv.getContext('2d'), img = emPixel(linhas, ed2.chao);
      c.imageSmoothingEnabled = false;
      if (img) c.drawImage(img, 0, 0, L * cel, L * cel);
      else for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { c.fillStyle = COR[linhas[y][x]] || '#000'; c.fillRect(x * cel, y * cel, cel, cel); }
      // a grade fina, as portas (o laranja) e a pedra das paredes mais escura (para ler o desenho)
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        const k = linhas[y][x];
        if (k === 'x') { c.fillStyle = 'rgba(10,8,6,0.45)'; c.fillRect(x * cel, y * cel, cel, cel); }
        if (k === 'p') { c.fillStyle = '#d4893a'; c.fillRect(x * cel + cel * 0.2, y * cel + cel * 0.2, cel * 0.6, cel * 0.6); c.strokeStyle = '#3a2210'; c.lineWidth = 2; c.strokeRect(x * cel + cel * 0.2, y * cel + cel * 0.2, cel * 0.6, cel * 0.6); }
        c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 1; c.strokeRect(x * cel + 0.5, y * cel + 0.5, cel - 1, cel - 1);
      }
      // o retângulo sendo arrastado
      if (ini && fimR && ed2.ferr === 'ret') { const x0 = Math.min(ini[0], fimR[0]), y0 = Math.min(ini[1], fimR[1]), x1 = Math.max(ini[0], fimR[0]), y1 = Math.max(ini[1], fimR[1]); c.fillStyle = 'rgba(230,171,79,0.25)'; c.fillRect(x0 * cel, y0 * cel, (x1 - x0 + 1) * cel, (y1 - y0 + 1) * cel); c.strokeStyle = '#e6ab4f'; c.lineWidth = 3; c.strokeRect(x0 * cel + 1.5, y0 * cel + 1.5, (x1 - x0 + 1) * cel - 3, (y1 - y0 + 1) * cel - 3); }
    };
    const casa = e => { const b = cv.getBoundingClientRect(); return [Math.floor((e.clientX - b.left) / b.width * L), Math.floor((e.clientY - b.top) / b.height * L)]; };
    const dentro = (x, y) => x >= 0 && y >= 0 && x < L && y < L;
    const pincel = (x, y, t) => { let mudou = false; const n = ed2.tam, o0 = -Math.floor((n - 1) / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const xx = x + o0 + i, yy = y + o0 + j; if (dentro(xx, yy) && linhas[yy][xx] !== t) { linhas[yy][xx] = t; mudou = true; } } return mudou; };
    const balde = (x, y, t) => { if (!dentro(x, y)) return; const de = linhas[y][x]; if (de === t) return; const fila = [[x, y]]; linhas[y][x] = t; while (fila.length) { const [a, b] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (dentro(nx, ny) && linhas[ny][nx] === de) { linhas[ny][nx] = t; fila.push([nx, ny]); } } } };
    const fecha = () => aoMudar(linhas.map(l => l.join('')));
    const guarda = () => { ed.hist.push(linhas.map(l => l.join(''))); if (ed.hist.length > 40) ed.hist.shift(); };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); guarda();
      const apaga = e.button === 2 || ed2.ferr === 'borracha';
      tintaAgora = apaga ? 'x' : ed.tinta;
      const [x, y] = casa(e);
      if (ed2.ferr === 'balde' && !apaga) { balde(x, y, tintaAgora); pinta(); fecha(); return; }
      if (ed2.ferr === 'ret' && !apaga) { ini = [x, y]; fimR = [x, y]; pintando = true; cv.setPointerCapture(e.pointerId); pinta(); return; }
      pintando = true; cv.setPointerCapture(e.pointerId); if (pincel(x, y, tintaAgora)) pinta();
    });
    cv.addEventListener('pointermove', e => {
      if (!pintando) return;
      const [x, y] = casa(e);
      if (ini) { const nx = Math.max(0, Math.min(L - 1, x)), ny = Math.max(0, Math.min(L - 1, y)); if (!fimR || fimR[0] !== nx || fimR[1] !== ny) { fimR = [nx, ny]; pinta(); } return; }
      if (pincel(x, y, tintaAgora)) pinta();
    });
    const fim = () => {
      if (!pintando) return; pintando = false;
      if (ini && fimR) { const x0 = Math.min(ini[0], fimR[0]), y0 = Math.min(ini[1], fimR[1]), x1 = Math.max(ini[0], fimR[0]), y1 = Math.max(ini[1], fimR[1]); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) linhas[y][x] = tintaAgora; ini = fimR = null; }
      fecha();
    };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    setTimeout(pinta, 0);
    const botao = (id, on, conteudo, title, fn, extra) => h('button', Object.assign({ type: 'button', class: 'ex-tinta' + (on ? ' on' : ''), id, 'aria-pressed': String(on), title, onclick: fn }, extra || {}), conteudo);
    const paleta = h('div', { class: 'ex-pal', id: 'ex-pal', role: 'group', 'aria-label': 'A tinta' }, CASAS.map(([k, n]) => botao('ex-t-' + (k === '.' ? 'chao' : k), k === ed.tinta, [h('span', { class: 'ex-amostra', style: 'background:' + COR[k] }), n], DICA[k] || n, () => { ed.tinta = k; if (ed2.ferr === 'borracha') ed2.ferr = 'pincel'; aoMudar(linhas.map(l => l.join(''))); })));
    const ferr = h('div', { class: 'ex-pal ex-ferr', id: 'ex-ferr', role: 'group', 'aria-label': 'A ferramenta' }, FERR.map(([k, n]) => botao('ex-f-' + k, ed2.ferr === k, n, k === 'pincel' ? 'Clique e arraste' : k === 'ret' ? 'Arraste uma caixa: ela enche com a tinta (bom para salas)' : k === 'balde' ? 'Clique numa área: ela toda vira a tinta' : 'Clique e arraste para apagar (vira parede)', () => { ed2.ferr = k; aoMudar(linhas.map(l => l.join(''))); })),
      ed2.ferr === 'pincel' || ed2.ferr === 'borracha' ? h('span', { class: 'ex-tam' }, ' Tamanho:', [1, 2, 3].map(n => botao('ex-tam-' + n, ed2.tam === n, String(n), n === 1 ? '1 quadrado' : n + ' × ' + n + ' quadrados', () => { ed2.tam = n; aoMudar(linhas.map(l => l.join(''))); }))) : null);
    const av = avaliar(linhas.map(l => l.join('')));
    return h('div', { class: 'ex-ed' },
      h('ol', { class: 'ex-passos' }, h('li', { text: 'Escolha a ferramenta e a tinta.' }), h('li', { text: 'Desenhe na grade. O botão direito apaga.' }), h('li', { text: 'Ao soltar o mouse, a prévia faz o mapa grande.' })),
      h('div', { class: 'ex-rot', text: 'Ferramenta' }), ferr,
      h('div', { class: 'ex-rot', text: 'Tinta' }), paleta, cv,
      h('div', { class: 'row ex-acoes' },
        K.btn('Desfazer', () => { const v = ed.hist.pop(); if (v) aoMudar(v); }, { kind: 'small', icon: 'undo', id: 'ex-desfazer', disabled: !ed.hist.length }),
        K.btn('Encher com a tinta', () => { guarda(); aoMudar(Array.from({ length: L }, () => ed.tinta.repeat(L))); }, { kind: 'small', id: 'ex-encher' }),
        K.btn('Limpar (tudo parede)', () => { guarda(); aoMudar(Array.from({ length: L }, () => 'x'.repeat(L))); }, { kind: 'small', id: 'ex-limpar' }),
        op.mudarTamanho ? K.btn(L === 12 ? 'Grade maior (16)' : 'Grade menor (12)', () => { guarda(); op.mudarTamanho(L === 12 ? 16 : 12, linhas.map(l => l.join(''))); }, { kind: 'small', id: 'ex-grade' }) : null),
      h('p', { class: 'note ex-conta', id: 'ex-conta', text: `Chão ${av.chao}% · parede ${av.parede}%` + (av.agua ? ` · água ${av.agua}%` : '') + (av.mato ? ` · mato ${av.mato}%` : '') + '. O mapa sai com mais ou menos essa mistura.' }),
      av.avisos.length ? h('p', { class: 'note ex-aviso', id: 'ex-aviso', text: 'Atenção: ' + av.avisos.join('; ') + '.' }) : null,
      K.note('Dica: o gerador copia os pedaços de 3 × 3 do desenho. Salas de 3 × 3 ou mais, corredores ligando tudo e uma porta no meio de uma parede de 1 quadrado dão os melhores mapas.'));
  }
  // (lote 367) o desenho em outro tamanho de grade (corta ou completa com parede)
  const redimensionar = (g, L) => { const out = g.slice(0, L).map(l => (l + 'x'.repeat(L)).slice(0, L)); while (out.length < L) out.push('x'.repeat(L)); return out; };
  // uma miniatura de um exemplo (o pronto, o da cena)
  function miniatura(g) {
    const H = g.length, W = g[0].length, cel = Math.max(4, Math.floor(180 / Math.max(W, H))), cv = h('canvas', { class: 'ex-mini', width: W * cel, height: H * cel });
    setTimeout(() => { const c = cv.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = COR[g[y][x]] || '#000'; c.fillRect(x * cel, y * cel, cel, cel); } }, 0);
    return cv;
  }
  return { redimensionar, emPixel, DICA, avaliar, CASAS, COR, PRONTOS, LISTA, valida, vazio, desenhoPadrao, aprender, gerar, fazer, limpar, daCena, editor, miniatura };
})();
