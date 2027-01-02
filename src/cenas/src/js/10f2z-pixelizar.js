/* ---------------------------------------------------------------
   10f2z. O PLANO DO GERADOR VIRA MAPA EM PIXEL (lote 252)
   Todo gerador que cria a cena pelo MO.criarPlano (vila, cidade, cidade grande, porto, tribo, ruínas, natureza,
   região, lugares do mundo) passa por aqui quando "Desenho em pixel" está ligado:
   · o chão: o desenho pintado do gerador, num tamanho pequeno (8 pontos por casa), é lido subquadrado por
     subquadrado e cada cor vira o material mais parecido (água, grama, terra, rua, areia, neve, rocha, lava…);
   · as peças: as casas do plano viram casas em pixel (telhado pelo estilo), as árvores viram árvores, os navios e as
     casas abertas viram assoalho;
   O resultado é o sc.px (o plano editável pelo pincel). As paredes, portas, luzes e entradas continuam as de sempre.
   --------------------------------------------------------------- */
const Pixelizar = (() => {
  const Q = 2, PTS = 12, SUB = PTS / Q;
  const TEL = {
    comum: ['barro', 'barro', 'barro2', 'ardosia', 'tabua'], oriental: ['laca', 'chumbo', 'laca', 'verde'], nordico: ['tabua', 'sape', 'tabua', 'ardosia'],
    desertico: ['areia', 'areia', 'barro2'], elfico: ['verde', 'cobre', 'verde'], anao: ['pedra', 'ardosia', 'chumbo'], orc: ['sape', 'tabua', 'sape'],
    konaito: ['laca', 'verde', 'tabua'], kobold: ['pedra', 'sape', 'tabua'], antro: ['sape', 'tabua', 'barro'], silk: ['ardosia', 'cobre', 'ardosia2'],
    vampiro: ['ardosia2', 'chumbo', 'ardosia2'], magitec: ['cobre', 'chumbo', 'ardosia'],
  };
  // as linhas finas (rua, muro, praça, cais) ganham do fundo: um subquadrado com um pouco de rua é rua
  const PESO = { e: 2.6, r: 2, p: 2, t: 2.2, k: 2.5, w: 3, a: 1.6, A: 1.4, P: 2 };
  const ok = r => PixelMapa.ROOF.includes(r) ? r : 'barro';
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return h; };
  // a cor de um ponto → o material (os códigos das letras de PixelMapa.MATS)
  /* (lote 325) o chão natural do pântano vira o brejo (o lodo com poças) e o do Pântano Amarelo, o lodo de enxofre */
  const BIO_DA_PAL = { floresta: 'floresta', campo: 'campo', areia: 'deserto', rocha: 'montanha', pantano: 'pantano', enxofre: 'enxofre', neve: 'neve', selva: 'selva', corrompida: 'corrompida', basalto: 'lava', cristal: 'cristais', savana: 'savana', tundra: 'tundra' };
  function bioDoPlano(p) {
    const ok = id => (typeof Biomas !== 'undefined' && Biomas.BIO[id] ? id : null);
    return ok(p.bioId) || ok(p.bioma) || ok(p.terreno) || ok(BIO_DA_PAL[p.pal]) || null;
  }
  function material(r, g, b, pal) {
    const m = material0(r, g, b, pal);
    if (pal === 'pantano' && 'g.tlj'.includes(m)) return 'b';
    if (pal === 'enxofre' && 'g.tljA'.includes(m)) return 'y';
    // (lote 328) os quatro que saíam de grama: a lava (o basalto), a terra corrompida, a tundra e os cristais
    if (pal === 'basalto' && 'g.tljSGk'.includes(m)) return 'x';
    if (pal === 'corrompida' && 'g.tljSGk'.includes(m)) return 'u';
    if (pal === 'tundra' && 'g.tljSG'.includes(m)) return 'z';
    if (pal === 'cristal' && 'g.tljSGk'.includes(m)) return 'Q';
    return m;
  }
  function material0(r, g, b, pal) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    let h = 0;
    if (mx !== mn) { const d = mx - mn; h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    if (r > 190 && g > 50 && g < 150 && b < 70 && s > 0.6) return 'L';                         // lava
    if (v > 205 && s < 0.13) return 'n';                                                        // neve
    if (b > r + 12 && b >= g - 6 && s > 0.15) return 'a';                                       // água
    if (h >= 165 && h < 215 && s > 0.2 && v > 60) return 'a';
    if (s < 0.16 && g > r + 5 && g > b + 3 && v > 60) return v > 150 ? 'j' : 'g';             // o verde acinzentado (grama pálida)
    if (s < 0.16) return v < 55 ? 'k' : v < 150 ? (pal === 'masmorra' ? 'P' : 'r') : 'p';      // os cinzas: rocha, rua, praça
    if (h >= 65 && h < 170) return v < 62 ? '.' : (v > 150 && s < 0.55 ? 'j' : 'g');            // os verdes
    if (h >= 22 && h < 50 && s >= 0.2 && s < 0.58 && v >= 105 && v < 205) return 'e';           // a terra batida das ruas
    if (h >= 33 && h < 65) return v > 185 && s < 0.5 ? 'A' : v < 80 ? 'l' : 't';                // amarelados: areia, lama, terra
    if (h < 33 || h >= 330) return v < 70 ? 'l' : 't';                                          // os marrons e avermelhados
    return v < 70 ? 'k' : 'r';
  }
  const DE_METAL = new Set(['nave', 'bunker', 'soterrada', 'batalha']);      // (lote 497) nas ruínas de metal, o azul-cinza é placa, não água
  function chaoDe(p, pint) {
    const metal = p.lugar === 'ruinas' && DE_METAL.has(p.tipo);
    const cv = pint ? pint(p, PTS) : Encontro.motor.pintar(p, PTS), g = cv.getContext('2d'), W = Math.round(cv.width / PTS) * Q, H = Math.round(cv.height / PTS) * Q;
    const d = g.getImageData(0, 0, cv.width, cv.height).data, cw = cv.width;
    const out = new Uint8Array(W * H), conta = new Map();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      conta.clear();
      for (let y = j * SUB; y < (j + 1) * SUB; y++) for (let x = i * SUB; x < (i + 1) * SUB; x++) {
        const k = (y * cw + x) * 4, m0 = material(d[k], d[k + 1], d[k + 2], p.pal), m = metal && m0 === 'a' ? 'O' : m0;
        conta.set(m, (conta.get(m) || 0) + (PESO[m] || 1));
      }
      let best = 'g', n = -1; for (const [m, c] of conta) if (c > n) { n = c; best = m; }
      out[j * W + i] = best.charCodeAt(0);
    }
    return { out, W, H };
  }
  // o ruído: um subquadrado que discorda de quase todos os vizinhos vira o que eles são (o pátio de pedras misturadas
  // fica um pátio só); a água e o assoalho não mudam
  function alisar(ch, W, H) {
    const src = ch.slice(), FIXO = new Set([97, 119]), cnt = new Map();
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i; if (FIXO.has(src[k])) continue;
      cnt.clear();
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = src[k + b * W + a]; cnt.set(v, (cnt.get(v) || 0) + 1); }
      let best = src[k], n = cnt.get(best);
      for (const [v, c] of cnt) if (c > n && !FIXO.has(v)) { best = v; n = c; }
      if (n >= 5) ch[k] = best;
    }
  }
  // (lote 257) a família dos cinzas (rua, praça, pedra, calçamento): num pátio grande, o cinza que mais aparece em volta
  // vence, para o pátio não sair manchado
  function cinzas(ch, W, H) {
    const F = new Set(['r', 'p', 'P', 'R'].map(c => c.charCodeAt(0))), src = ch.slice(), cnt = new Map(), R = 2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (!F.has(src[k])) continue;
      cnt.clear(); let fam = 0, tot = 0;
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = src[y * W + x]; tot++; if (F.has(v)) { fam++; cnt.set(v, (cnt.get(v) || 0) + 1); } }
      if (fam < tot * 0.8) continue;                       // perto da borda (rua estreita), fica como está
      let best = src[k], n = 0; for (const [v, c] of cnt) if (c > n) { n = c; best = v; }
      ch[k] = best;
    }
  }
  // as linhas de um subquadrado só somem no filtro de cantos do desenho: a rua, o muro e a praça engordam um pouco
  // por cima do campo (a terra batida, só onde há casas — no mato ela ficaria grande demais)
  function engordar(ch, W, H, comTerra) {
    const FUNDO = new Set(['g', '.', 'j', 'l'].map(c => c.charCodeAt(0)));
    const LINHA = new Set(['r', 'p', 'k', 'P', 'R'].concat(comTerra ? ['e'] : []).map(c => c.charCodeAt(0)));
    const src = ch.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (!FUNDO.has(src[k])) continue;
      const viz = [i > 0 ? src[k - 1] : 0, i < W - 1 ? src[k + 1] : 0, j > 0 ? src[k - W] : 0, j < H - 1 ? src[k + W] : 0];
      // só engorda para o lado direito e para baixo (a linha fica com 2, sem dobrar a largura dos dois lados)
      const a = viz[0], b = viz[2];
      // só a linha fina de verdade: a vizinha é rua, a de trás dela não é, e ela continua para cima ou para baixo
      // (os pontinhos soltos de um pátio de pedra não engordam)
      const finaH = i > 1 && LINHA.has(a) && !LINHA.has(src[k - 2]) && ((j > 0 && src[k - 1 - W] === a) || (j < H - 1 && src[k - 1 + W] === a));
      const finaV = j > 1 && LINHA.has(b) && !LINHA.has(src[k - 2 * W]) && ((i > 0 && src[k - W - 1] === b) || (i < W - 1 && src[k - W + 1] === b));
      if (finaH) ch[k] = a; else if (finaV) ch[k] = b;
    }
  }
  const um = v => Math.round(v * 10) / 10;
  /* (lote 364) Com os arredores, o plano do lugar (a vila, a cidade, a tribo, o porto) fica dentro de um plano maior
     ({ arredores, lugar, a }). As casas, as tendas, as ruas, o rio e o resto vinham só da leitura das cores do desenho —
     e as casas sumiam (o telhado virava água, a tenda virava terra). Aqui o plano de dentro é trazido para o lugar dele
     (deslocado pela largura dos arredores) e junta com o de fora: as peças saem de verdade. */
  const CAMPOS_XY = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'x0', 'y0']);
  function deslocar(v, a, fundo) {
    if (fundo > 6 || v == null) return v;
    if (Array.isArray(v)) {
      if (v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number') return [v[0] + a, v[1] + a];      // um ponto [x, y]
      return v.map(x => deslocar(x, a, fundo + 1));
    }
    if (typeof v === 'object') { const o = {}; for (const k in v) o[k] = CAMPOS_XY.has(k) && typeof v[k] === 'number' ? v[k] + a : deslocar(v[k], a, fundo + 1); return o; }
    return v;
  }
  function comOLugar(p) {
    if (!p || !p.arredores || !p.lugar || typeof p.lugar !== 'object') return p;
    const a = Number(p.a) || 0, L = p.lugar, o = Object.assign({}, p);
    for (const k in L) { if (k === 'W' || k === 'H' || k === 'a' || k === 'lugar' || k === 'pintados') continue; if (o[k] == null || k === 'casas' || k === 'predios') o[k] = deslocar(L[k], a, 0); }
    // (lote 429) a cidade com arredores: a grade dos bairros no tamanho do mapa todo (sem isto, os bairros perdiam a cara deles)
    if (L.bairros && typeof L.bairros.grade === 'string' && L.bairros.grade.length === L.W * L.H && L.W + a <= p.W && L.H + a <= p.H) {
      const g = L.bairros.grade, cheia = '.'.repeat(p.W); let nova = '';
      for (let j = 0; j < p.H; j++) nova += j < a || j >= a + L.H ? cheia : '.'.repeat(a) + g.slice((j - a) * L.W, (j - a + 1) * L.W) + '.'.repeat(p.W - a - L.W);
      o.bairros = Object.assign({}, L.bairros, { grade: nova });
    }
    // (lote 429) as estradas e o rio de fora seguem os do lugar até a borda do mapa, pelo próprio traçado; e o que o lugar pinta à
    // parte (a paliçada, os píeres, a muralha, o farol) entra também, no lugar dele
    const F = p.anel || {}, lista = v => (Array.isArray(v) ? v : []);
    o.caminhos = lista(F.caminhos).concat(lista(o.caminhos)); o.aguas = lista(F.aguas).filter(q => q && q.hw && q.tipo !== 'lava' && q.tipo !== 'gelo').concat(lista(o.aguas));
    o.penhascos = lista(F.massas).filter(m => m && Array.isArray(m.pts) && m.pts.length > 2).map(m => m.pts);
    o.pintados = deslocar(lista(L.pintados), a, 0).concat(lista(F.pintados).filter(d => d.k === 'ponte' || d.k === 'passarela'));
    o.doLugar = { x: a, y: a, w: L.W, h: L.H, lugar: L.lugar };
    return o;
  }
  // (lote 508) as cavernas de gelo e de fungos, o vilarejo, a tribo e o porto ganham o que é só deles
  // (lote 559) o chão de fora de um molde: por cima do que se leu, menos dentro dos prédios; com a altura, a água e as peças dele
  function comSobre(p, r) { const s = p.sobre, q = r.q || 2; if (r.W !== p.W || r.H !== p.H) return r; const C = PixelMapa.decodar(r); for (let k = 0; k < C.length; k++) if (s.c[k]) C[k] = s.c[k]; const n = Object.assign({}, r, { c: PixelMapa.encodar(C), o: r.o.filter(z => !'TRJZKFtn'.includes(z[0]) && z[0] !== 'bicho').concat(s.o.map(z => JSON.parse(JSON.stringify(z)))) }); void q; if (s.alt) { n.alt = s.alt; if (s.arr) n.arrimo = 1; if (s.fa) n.fa = s.fa; } if (s.est) n.est = s.est; n.muros = 1; n.semTeto = 1; if (s.bio) n.bios = [[s.bio, 0, 0, n.W, n.H]]; return n; }
  function plano(p, pint) { const r = plano0(p, pint); if (p && p.pxPronto) return r; if (p && p.sobre) return comSobre(p, r); try { return LugaresPx.enfeita(p, r); } catch (e) { console.error('enfeite', e); return r; } }
  function plano0(p, pint) {
    if (p.pxPronto) return Object.assign({}, p.pxPronto, { o: p.pxPronto.o.slice() });      // (lote 464) o forte já escreve o chão, a altura e as peças
    p = comOLugar(p);
    // (lote 264) o desenho do gerador pode ter uma margem em volta do plano (o interior): o chão é lido no desenho
    // inteiro, o plano trabalha no miolo e no fim tudo volta para o tamanho do desenho, com as peças deslocadas
    const lido = chaoDe(p, pint), CW = lido.W, CH = lido.H, C = lido.out;
    /* (lote 430) em volta da casa por dentro: no térreo, o gramado com a trilha até a porta; no porão (e nos andares anexados a
       outra cena), a rocha escura; em cima, a laje. A leitura das cores dava lama com névoa em volta de toda casa. */
    if (p.lugar === 'interior' && (p.salas || []).length) { const nv = p.nivel || 0, v = p.anexo || nv < 0 ? 75 : nv > 0 ? 107 : 103; C.fill(v);
      if (v === 103 && p.porta) { const mx = (CW - p.W * Q) / 2, my = (CH - p.H * Q) / 2, a = p.porta, x0 = Math.min(a.x1, a.x2), x1 = Math.max(a.x1, a.x2), y0 = Math.min(a.y1, a.y2), y1 = Math.max(a.y1, a.y2), S = { s: [x0 - 0.3, y1, x1 + 0.3, p.H + 9], n: [x0 - 0.3, -9, x1 + 0.3, y0], o: [-9, y0 - 0.3, x0, y1 + 0.3], l: [x1, y0 - 0.3, p.W + 9, y1 + 0.3] }[a.lado || 's'];
        for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (i + 0.5 - mx) / Q, y = (j + 0.5 - my) / Q; if (x > S[0] && x < S[2] && y > S[1] && y < S[3]) C[j * CW + i] = 114; } } }
    if (p.fundo === 'rocha' && p.lugar !== 'masmorra') C.fill(75);
    alisar(C, CW, CH);
    cinzas(C, CW, CH);
    /* (lote 398) é povoado? Uma construção sozinha (a cabana, a torre, o moinho) na Região livre ou no Encontro não faz
       do lugar um povoado: o chão, as árvores e as pedras continuam os da natureza. (Antes, uma cabana só trocava o
       chão do mapa inteiro por rua e pátio, e tirava as árvores — o Continuar o mapa saía outro cenário.) */
    const nPred = (p.predios || p.casas || []).length, povoado = nPred > 0 && !(nPred <= 3 && ['regiao', 'encontro'].includes(p.lugar));
    engordar(C, CW, CH, povoado);
    // (lote 266) o chão nativo: nos lugares ao ar livre (com paleta ou terreno), o fundo vem da paleta do lugar, limpo; da
    // leitura das cores só ficam as manchas grandes do que o plano não conta (o mar, a areia, a pedra, a neve, a lava, o
    // calçamento) — a grama, a terra e o mato manchados somem
    const BASE = { campo: 'g', floresta: '.', selva: '.', savana: 'S', rocha: 'k', montanha: 'k', neve: 'n', deserto: 'A', costa: 'g', pantano: 'b', enxofre: 'y', vulcao: 'k', estrada: 'g', basalto: 'x', corrompida: 'u', tundra: 'z', cristal: 'Q', manguezal: 'b', cogumelos: 'u', sal: 'Y', geleira: 'I' };
    // (só nos povoados: na natureza aberta, a leitura das cores guarda melhor o relevo, as manchas e as margens)
    const base = povoado ? (BASE[p.pal] || BASE[p.terreno]) : null;
    if (base) {
      const B = base.charCodeAt(0), FICA = new Set((p.ruas || p.caminhos ? 'aAknLPprRwmc' : 'aAknLPprRwmcetj.gl').split('').map(c => c.charCodeAt(0)).filter(c => c !== B));
      const visto = new Uint8Array(C.length), fila = [];
      for (let k0 = 0; k0 < C.length; k0++) {
        if (visto[k0]) continue;
        const v = C[k0];
        if (!FICA.has(v)) { visto[k0] = 1; C[k0] = B; continue; }
        // a mancha: grande fica, pequena some no fundo
        fila.length = 0; fila.push(k0); visto[k0] = 1;
        for (let n = 0; n < fila.length; n++) { const k = fila[n], x = k % CW; for (const d of [x > 0 ? -1 : 0, x < CW - 1 ? 1 : 0, -CW, CW]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= C.length || visto[k2] || C[k2] !== v) continue; visto[k2] = 1; fila.push(k2); } }
        if (fila.length < (v === 97 ? 10 : 'gj.let'.includes(String.fromCharCode(v)) ? 24 : 8)) for (const k of fila) C[k] = B;
      }
      const FORTE = new Set('aknLPprRwmcA'.split('').map(c => c.charCodeAt(0)));
      // os biomas (as manchas de outra paisagem dentro do mapa)
      for (const bi of p.biomas || []) {
        const m = (BASE[bi.pal] || base).charCodeAt(0);
        for (const pts of bi.pts || []) {
          if (!Array.isArray(pts) || pts.length < 3) continue;
          const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), X0 = Math.max(0, Math.floor(Math.min(...xs) * Q)), X1 = Math.min(CW, Math.ceil(Math.max(...xs) * Q)), Y0 = Math.max(0, Math.floor(Math.min(...ys) * Q)), Y1 = Math.min(CH, Math.ceil(Math.max(...ys) * Q));
          for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) {
            const px_ = (i + 0.5) / Q, py_ = (j + 0.5) / Q; let dentro = false;
            for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > py_) !== (yb > py_) && px_ < (xb - xa) * (py_ - ya) / (yb - ya) + xa) dentro = !dentro; }
            if (dentro && !FORTE.has(C[j * CW + i])) C[j * CW + i] = m;
          }
        }
      }
    }
    // (lote 268) a natureza aberta em pixel nativo: o fundo da paleta, os biomas, e o relevo do plano (a água, a mata, a
    // montanha, o morro, o fosso, a praia); da leitura das cores só as manchas grandes do que o plano não conta
    if (!base && p.pal && Array.isArray(p.relevo)) {
      const BN = { campo: 'g', floresta: 'g', selva: '.', savana: 'S', rocha: 'G', montanha: 'G', neve: 'n', deserto: 'A', areia: 'A', praia: 'A', gelo: 'n', costa: 'g', pantano: 'b', enxofre: 'y', vulcao: 'G', caverna: 'G', basalto: 'x', corrompida: 'u', tundra: 'z', cristal: 'Q', manguezal: 'b', cogumelos: 'u', sal: 'Y', geleira: 'I' };   // (lote 305: areia/praia/gelo — o deserto saía de grama)
      const nb = BN[p.pal] || 'g', B = nb.charCodeAt(0), FORTE = new Set('aAnLwcPpRrm'.split('').map(c => c.charCodeAt(0)));
      const ox = Math.max(0, Math.round((CW / Q - p.W) / 2)), oy = Math.max(0, Math.round((CH / Q - p.H) / 2));
      const visto = new Uint8Array(C.length), fila = [];
      for (let k0 = 0; k0 < C.length; k0++) {
        if (visto[k0]) continue;
        const v = C[k0];
        if (!FORTE.has(v) || v === B) { visto[k0] = 1; C[k0] = B; continue; }
        fila.length = 0; fila.push(k0); visto[k0] = 1;
        for (let n = 0; n < fila.length; n++) { const k = fila[n], x = k % CW; for (const d of [x > 0 ? -1 : 0, x < CW - 1 ? 1 : 0, -CW, CW]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= C.length || visto[k2] || C[k2] !== v) continue; visto[k2] = 1; fila.push(k2); } }
        // (lote 287) a pedra lida (rocha, rua, calçamento) só fica se for uma mancha grande: as pedras da margem do lago
        // e as sombras cinzas viravam manchas de calçamento
        if (fila.length < (v === 97 ? 10 : 'rpRPk'.includes(String.fromCharCode(v)) ? 96 : 24)) for (const k of fila) C[k] = B;
      }
      // na natureza, a pedra lida (a rua, a praça, o calçamento, a rocha) é pedra solta: cascalho
      const PEDRA = new Set('rpRPk'.split('').map(c => c.charCodeAt(0))), GV = 71;
      for (let k = 0; k < C.length; k++) if (PEDRA.has(C[k])) C[k] = GV;
      const dentroPoli = (pts, cb) => {
        const xs = pts.map(q => q[0] + ox), ys = pts.map(q => q[1] + oy), X0 = Math.max(0, Math.floor(Math.min(...xs) * Q)), X1 = Math.min(CW, Math.ceil(Math.max(...xs) * Q)), Y0 = Math.max(0, Math.floor(Math.min(...ys) * Q)), Y1 = Math.min(CH, Math.ceil(Math.max(...ys) * Q));
        for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) {
          const px_ = (i + 0.5) / Q - ox, py_ = (j + 0.5) / Q - oy; let dentro = false;
          for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > py_) !== (yb > py_) && px_ < (xb - xa) * (py_ - ya) / (yb - ya) + xa) dentro = !dentro; }
          if (dentro) cb(j * CW + i);
        }
      };
      const faixaC = (pts, r, v) => {
        for (let n = 0; n + 1 < pts.length; n++) {
          const [xa, ya] = pts[n], [xb, yb] = pts[n + 1], L = Math.hypot(xb - xa, yb - ya) || 1;
          for (let j = Math.max(0, Math.floor((Math.min(ya, yb) - r + oy) * Q)); j < Math.min(CH, Math.ceil((Math.max(ya, yb) + r + oy) * Q)); j++)
            for (let i = Math.max(0, Math.floor((Math.min(xa, xb) - r + ox) * Q)); i < Math.min(CW, Math.ceil((Math.max(xa, xb) + r + ox) * Q)); i++) {
              const px_ = (i + 0.5) / Q - ox, py_ = (j + 0.5) / Q - oy, t = Math.max(0, Math.min(1, ((px_ - xa) * (xb - xa) + (py_ - ya) * (yb - ya)) / (L * L)));
              if (Math.hypot(px_ - xa - t * (xb - xa), py_ - ya - t * (yb - ya)) <= r) C[j * CW + i] = v;
            }
        }
      };
      for (const bi of p.biomas || []) { const m = (BN[bi.pal] || nb).charCodeAt(0); for (const pts of bi.pts || []) if (Array.isArray(pts) && pts.length > 2) dentroPoli(pts, k => { if (!FORTE.has(C[k]) || C[k] === B) C[k] = m; }); }
      // (lote 305) o morro é capim mais seco (não Jardim); o fosso é terra (não estrada), com a beira de rocha (o paredão do
      // penhasco); o lago congelado é gelo
      const REL = { mata: '.', montanha: 'G', morro: nb === 'g' ? 'S' : nb, fosso: 't' }, fossos = new Uint8Array(C.length);
      for (const r of p.relevo) {
        if (!Array.isArray(r.pts) || r.pts.length < 2) continue;
        if (r.t === 'agua') { if (r.k === 'free' && r.sw) faixaC(r.pts, r.sw / 2, 97); else if (r.pts.length > 2) dentroPoli(r.pts, k => { C[k] = 97; }); continue; }
        const m = REL[r.t]; if (!m || r.pts.length < 3) continue;
        const v = m.charCodeAt(0); dentroPoli(r.pts, k => { if (C[k] !== 97) { C[k] = v; if (r.t === 'fosso') fossos[k] = 1; } });
      }
      for (let k = 0; k < C.length; k++) if (fossos[k] && C[k] !== 97) { const x = k % CW; if ((x > 0 && !fossos[k - 1]) || (x < CW - 1 && !fossos[k + 1]) || (k >= CW && !fossos[k - CW]) || (k + CW < C.length && !fossos[k + CW])) C[k] = 107; }
      for (const ag of p.aguas || []) if (ag && ag.tipo === 'gelo' && Array.isArray(ag.pts) && ag.pts.length > 2) dentroPoli(ag.pts, k => { C[k] = 73; });
      if (nb === 'n' || p.sit === 'congelado') for (let k = 0; k < C.length; k++) if (C[k] === 97) C[k] = 73;      // (lote 305) na neve, a água parada vira gelo
      // as poças miúdas soltas (2 a 4 subquadrados de água no meio da areia ou da grama) somem
      { const vis = new Uint8Array(C.length); for (let k0 = 0; k0 < C.length; k0++) { if (vis[k0] || C[k0] !== 97) continue; const f = [k0]; vis[k0] = 1; for (let n = 0; n < f.length; n++) { const k = f[n], x = k % CW; for (const d of [x > 0 ? -1 : 0, x < CW - 1 ? 1 : 0, -CW, CW]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= C.length || vis[k2] || C[k2] !== 97) continue; vis[k2] = 1; f.push(k2); } } if (f.length <= Q * Q * 3) for (const k of f) C[k] = B; } }
      for (const d of p.pintados || []) if (d.k === 'praia' && Array.isArray(d.pts) && d.pts.length > 2) dentroPoli(d.pts, k => { if (C[k] !== 97) C[k] = 65; });
    }
    const OX = Math.max(0, Math.round((CW / Q - p.W) / 2)), OY = Math.max(0, Math.round((CH / Q - p.H) / 2));
    const W = p.W * Q, H = p.H * Q, o = [], chao = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) chao[j * W + i] = C[(j + OY * Q) * CW + i + OX * Q] || 103;
    const pinta = (x0, y0, x1, y1, m) => { const v = m.charCodeAt(0); for (let j = Math.max(0, Math.floor(y0 * Q)); j < Math.min(H, Math.ceil(y1 * Q)); j++) for (let i = Math.max(0, Math.floor(x0 * Q)); i < Math.min(W, Math.ceil(x1 * Q)); i++) chao[j * W + i] = v; };
    const tels = TEL[p.estilo] || TEL.comum;
    (p.predios || p.casas || []).forEach((k, n) => {
      if (!(k.w > 0 && k.h > 0)) return;
      if (k.aberto || (k.moveis && !p.predios)) { pinta(k.x, k.y, k.x + k.w, k.y + k.h, 'w'); return; }      // a casa aberta: o assoalho (as paredes são as de verdade)
      // (lote 266) a tenda, a oca e a iurte (redondas): a cúpula de palha — (lote 364) sem a calçada em volta
      // (lote 370) as moradias da tribo, cada uma com o seu desenho
      if (/^(tenda|iurte|iglu|palafita|cabana)$/.test(k.desenho || '')) { o.push(['Y', um(k.x + k.w / 2), um(k.y + k.h / 2), um(k.w), um(k.h), k.desenho]); return; }
      if (k.forma === 'oct' || /tenda|iurte|oca|cabana/.test(k.desenho || k.tipo || '')) { o.push(['c', um(k.x + k.w / 2), um(k.y + k.h / 2), um(Math.min(k.w, k.h) / 2), p.estilo === 'nordico' ? 'tabua' : 'sape']); return; }
      pinta(k.x - 0.25, k.y - 0.25, k.x + k.w + 0.25, k.y + k.h + 0.25, 'p');      // a calçada em volta
      // (lote 402) nas ruínas (e nas casas marcadas como ruína), parte das casas sai com o telhado aberto
      // (lote 421) o bairro pobre de sapé e tábua; o nobre de ardósia e cobre (no estilo comum)
      const telsK = (!p.estilo || p.estilo === 'comum') && k.bairro === 'pobres' ? ['sape', 'tabua', 'sape'] : (!p.estilo || p.estilo === 'comum') && k.bairro === 'nobres' ? ['ardosia', 'ardosia2', 'cobre'] : tels;
      const tel = k.ruina || (p.lugar === 'ruinas' && hash(n, 977) % 10 < 6) ? 'ruina' : ok(telsK[hash(n, Math.round(k.x * 7 + k.y)) % telsK.length]);
      if (k.w * k.h >= 30) o.push(['b', um(k.x), um(k.y), um(k.x + k.w), um(k.y + k.h), tel]);
      else {
        // (lote 279) a casa olha para o lado da porta (a porta e o degrau saem na rua); sem porta, pelo formato
        const ld = k.porta && k.porta.lado, ANG = { n: 90, s: 270, o: 0, l: 180 };
        if (ld && ANG[ld] != null) o.push(ld === 'n' || ld === 's' ? ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), ANG[ld], um(k.w), um(k.h), tel] : ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), ANG[ld], um(k.h), um(k.w), tel]);
        else o.push(k.w >= k.h ? ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), 90, um(k.w), um(k.h), tel] : ['h', um(k.x + k.w / 2), um(k.y + k.h / 2), 0, um(k.h), um(k.w), tel]);
      }
    });
    // o que o gerador desenhou por cima: píeres, molhes e pontes (caixa, faixa ou polígono) e os barcos
    const faixa = (pts, larg, m) => {
      const v = m.charCodeAt(0), r = (larg || 1) / 2;
      for (let n = 0; n + 1 < pts.length; n++) {
        const [x1, y1] = pts[n], [x2, y2] = pts[n + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
        for (let j = Math.max(0, Math.floor((Math.min(y1, y2) - r) * Q)); j < Math.min(H, Math.ceil((Math.max(y1, y2) + r) * Q)); j++)
          for (let i = Math.max(0, Math.floor((Math.min(x1, x2) - r) * Q)); i < Math.min(W, Math.ceil((Math.max(x1, x2) + r) * Q)); i++) {
            const px = (i + 0.5) / Q, py = (j + 0.5) / Q, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / (L * L)));
            if (Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1))) <= r) chao[j * W + i] = v;
          }
      }
    };
    const poli = (pts, m) => {
      const v = m.charCodeAt(0), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
      for (let j = Math.max(0, Math.floor(Math.min(...ys) * Q)); j < Math.min(H, Math.ceil(Math.max(...ys) * Q)); j++)
        for (let i = Math.max(0, Math.floor(Math.min(...xs) * Q)); i < Math.min(W, Math.ceil(Math.max(...xs) * Q)); i++) {
          const px = (i + 0.5) / Q, py = (j + 0.5) / Q; let dentro = false;
          for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) dentro = !dentro; }
          if (dentro) chao[j * W + i] = v;
        }
    };
    const fossos = [];
    // (lote 429) o fosso das estacas em volta da paliçada (a ponte de troncos passa por cima dele; antes ela atravessava o nada)
    for (const d of p.pintados || []) if (d.k === 'fossoEstacas' && Array.isArray(d.pts) && d.pts.length > 2) fossos.push(d.pts);
    for (const d of p.pintados || []) if (d.k === 'palicada' && Array.isArray(d.trechos) && base) { const anel = [].concat(...d.trechos); if (anel.length > 2) poli(anel, 'g'); }
    for (const d of p.pintados || []) if (d.k === 'assentos' && d.x != null) faixa([[d.x - 0.05, d.y], [d.x + 0.05, d.y]], (d.r || 1.7) * 2 + 2.6, 'e');      // (lote 429: o chão batido em volta da fogueira do meio)
    // (lote 262) direto do plano: a água e as ruas saem do próprio traçado do gerador (nítidas, na largura certa),
    // por cima do que a leitura das cores achou
    const ehCidade = !!(p.bairros && typeof p.bairros.grade === 'string' && p.bairros.grade.length === p.W * p.H && Array.isArray(p.ruas) && (p.predios || []).length);
    if (ehCidade && base) chaoDaCidade(p, chao, W, H, base, o, um, pinta, poli, faixa);
    for (const ag of p.aguas || []) {
      if (!Array.isArray(ag.pts) || ag.pts.length < 2) continue;
      if (ag.k === 'lago' && ag.pts.length > 2) poli(ag.pts, 'a'); else if (ag.hw) faixa(ag.pts, ag.hw * 2, 'a');
    }
    for (const d of p.pintados || []) if (d.k === 'cachoeira' && Math.sin(d.ang) > 0.8) faixa([[d.x, d.y - 1.6], [d.x, d.y + 2.4]], d.larg || 2.4, 'a');      // (lote 488) a queda d'água do lugar: a água passa inteira pelo vão do paredão
    const cidadeGrande = (p.predios || []).length > 60 || p.lugar === 'cidadeGrande';
    const TIPO = { estrada: p.lugar === 'cidadeGrande' ? 'R' : 'e', rua: cidadeGrande ? 'r' : 'e', trilha: 'e' };
    // (lote 406) as manchas de chão do encontro (a clareira de terra, o barro pisado, a areia): no pixel, viram chão de verdade
    { const MANCHA = { '#6b5a40': 't', '#4a3f2c': 'l', '#d4b37a': 'A' };
      for (const m of p.chao || []) { const k = m && Array.isArray(m.cores) && MANCHA[m.cores[0]]; if (k && Array.isArray(m.pts) && m.pts.length > 2) poli(m.pts, k); } }
    /* (lote 429) a natureza pelo próprio plano: a terra solta que a leitura das cores achava (manchas de "estrada" no meio do campo)
       vira o chão em volta; o paredão é rocha, o abismo é o vazio, e a ilha do lago (ou do pântano) é terra firme */
    if (['encontro', 'regiao'].includes(p.lugar) && !povoado) {
      const vis = new Uint8Array(W * H);
      for (let k0 = 0; k0 < chao.length; k0++) { if (vis[k0] || chao[k0] !== 101) continue; const f = [k0], viz = {}; vis[k0] = 1;
        for (let n = 0; n < f.length; n++) { const k = f[n], x = k % W; for (const d of [x > 0 ? -1 : 0, x < W - 1 ? 1 : 0, -W, W]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= chao.length || vis[k2]) continue; if (chao[k2] === 101) { vis[k2] = 1; f.push(k2); } else if (chao[k2] !== 97) viz[chao[k2]] = (viz[chao[k2]] || 0) + 1; } }
        const m = Object.keys(viz).sort((a, b) => viz[b] - viz[a])[0], v = m ? +m : 103; for (const k of f) chao[k] = v; }
      for (const m of p.massas || []) if (m && Array.isArray(m.pts) && m.pts.length > 2) poli(m.pts, 'G');
      // o lado de baixo da falésia: o vale verde, sem as manchas de terra
      for (const r of p.relevo || []) if (r.t === 'fosso' && r.alt <= -3 && r.k === 'poly' && Array.isArray(r.pts) && ['rocha', 'montanha', 'campo', 'floresta'].includes(p.pal)) { const antes = chao.slice(), T = new Set([101, 116]); poli(r.pts, 'g'); for (let k = 0; k < chao.length; k++) if (chao[k] !== antes[k] && !T.has(antes[k])) chao[k] = antes[k]; }
      for (const m of p.abismos || []) if (m && Array.isArray(m.pts) && m.pts.length > 2) poli(m.pts, 'V');
      for (const r of p.relevo || []) if (r.t === 'morro' && r.alt < 1 && r.k === 'poly' && Array.isArray(r.pts)) poli(r.pts, p.terreno === 'enxofre' ? 'y' : 'g');
    }
    for (const c of p.caminhos || []) if (Array.isArray(c.pts) && c.pts.length > 1 && c.hw) faixa(c.pts, Math.max(0.9, c.hw * 2), TIPO[c.tipo] || 'e');
    // (lote 429) a ponte vai de terra firme a terra firme (a cabeça dela não fica no ar, em cima do abismo ou da água)
    if (['encontro', 'regiao'].includes(p.lugar) && !povoado) p = Object.assign({}, p, { pintados: (p.pintados || []).map(d => {
      if (d.k !== 'ponte' || !d.comp || d.x == null) return d;
      const ux = Math.cos(d.ang || 0), uy = Math.sin(d.ang || 0), firme = t => { const x = Math.floor((d.x + ux * t) * Q), y = Math.floor((d.y + uy * t) * Q); if (x < 0 || y < 0 || x >= W || y >= H) return true; const v = chao[y * W + x]; return v !== 86 && v !== 97; };
      const ponta = l => { let t = d.comp / 2 - 0.3, n = 0; while (n++ < 12 && !(firme(t * l) && firme((t + 0.6) * l))) t += 0.3; return n >= 12 ? d.comp / 2 : Math.max(d.comp / 2, t + 0.5); }, a = ponta(1), b = ponta(-1);
      return Object.assign({}, d, { x: d.x + ux * (a - b) / 2, y: d.y + uy * (a - b) / 2, comp: a + b });
    }) });
    // (lote 429) a cidade grande: o paredão é rocha, e a rua que o canal corta tem a ponte dela
    if (p.lugar === 'cidadeGrande') {
      for (const m of p.massas || []) if (m && Array.isArray(m.pts) && m.pts.length > 2) poli(m.pts, 'G');
      for (const d of p.degraus || []) for (let j = Math.max(0, Math.floor((d[1] - 1.6) * Q)); j < Math.min(H, Math.ceil((d[1] + 0.6) * Q)); j++) for (let i = 0; i < W; i++) if (chao[j * W + i] === 114 || chao[j * W + i] === 109) chao[j * W + i] = 103;      // (o risco do muro de arrimo virava uma rua fina)
      const cs = (p.caminhos || []).filter(c => Array.isArray(c.pts) && c.pts.length > 1), jaTem = (p.pintados || []).filter(d => d.k === 'ponte').map(d => [d.x, d.y]);
      for (let n = 0; n + 1 < cs.length; n++) { const A = cs[n], C = cs[n + 1]; if (A.tipo !== C.tipo) continue; const a = A.pts[A.pts.length - 1], b = C.pts[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4 || L > 7) continue;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (chao[Math.floor(my * Q) * W + Math.floor(mx * Q)] !== 97 || jaTem.some(q => Math.hypot(q[0] - mx, q[1] - my) < 4)) continue;
        jaTem.push([mx, my]); o.push(['B', um(a[0]), um(a[1]), um(b[0]), um(b[1]), 'pedra', um(Math.max(1.4, A.hw * 2))]); }
      for (const d of p.pintados || []) if (d.k === 'escadaPedra' && Array.isArray(d.pts) && d.pts.length > 1) { const a = d.pts[0], b = d.pts[d.pts.length - 1], l2 = (d.larg || 1.8) / 2; faixa([a, b], l2 * 2 + 0.4, 'R'); o.push(['E', um(a[0] - l2), um(Math.min(a[1], b[1])), um(a[0] + l2), um(Math.max(a[1], b[1])), 'h', 'fixa']); }
    }
    // (lote 429) o vau e a passarela têm a trilha deles até a estrada
    if (['encontro', 'regiao'].includes(p.lugar) && !povoado) { const pts0 = []; for (const d of p.pintados || []) if ((d.k === 'pedras' || (d.k === 'passarela' && p.lugar === 'encontro')) && Array.isArray(d.pts) && d.pts.length > 1) pts0.push(d.pts[0], d.pts[d.pts.length - 1]);
      const molha = chao.slice(); let pintou = false;
      for (const e of pts0) { let m = null; for (const c of p.caminhos || []) for (const q of c.pts || []) { const D = Math.hypot(q[0] - e[0], q[1] - e[1]); if (D < 9 && (!m || D < m[0])) m = [D, q]; }
        if (!m || m[0] < 0.8) continue; let ag = 0; for (let t = 0.1; t < 1; t += 0.1) { const x = e[0] + (m[1][0] - e[0]) * t, y = e[1] + (m[1][1] - e[1]) * t; if (molha[Math.max(0, Math.min(H - 1, Math.floor(y * Q))) * W + Math.max(0, Math.min(W - 1, Math.floor(x * Q)))] === 97) ag++; } if (ag > 3) continue; faixa([e, m[1]], 1, 'e'); pintou = true; }
      if (pintou) for (let k = 0; k < chao.length; k++) if (molha[k] === 97) chao[k] = 97; }
    // (lote 429) a estrada chega até a cabeça da ponte (na natureza, ela parava uns passos antes)
    if (['encontro', 'regiao'].includes(p.lugar)) for (const d of p.pintados || []) if (d.k === 'ponte' && d.comp && d.x != null) for (const l of [-1, 1]) {
      const e = [d.x + Math.cos(d.ang || 0) * (d.comp / 2 - 0.2) * l, d.y + Math.sin(d.ang || 0) * (d.comp / 2 - 0.2) * l]; let m = null;
      for (const c of p.caminhos || []) for (const q of c.pts || []) { const D = Math.hypot(q[0] - e[0], q[1] - e[1]), longe = Math.hypot(q[0] - d.x, q[1] - d.y); if (longe > d.comp / 2 - 0.3 && D < 9 && (!m || D < m[0])) m = [D, q, c.hw]; }
      if (m && m[0] > 0.5) faixa([e, m[1]], Math.max(0.9, m[2] * 2), 'e');
    }
    for (const r of p.ruas || []) if (Array.isArray(r.pts) && r.pts.length > 1 && r.hw) faixa(r.pts, Math.max(0.9, r.hw * 2), p.casas ? 'e' : r.k === 'principal' ? 'R' : 'r');
    const MAT_D = { pier: ['pier', 'w'], passarela: ['madeira', 'w'], ponte: ['pedra', 'c'], ponteTroncos: ['madeira', 'w'], molhe: ['pedra', 'c'], caisPorto: ['pedra', 'c'], quebraMar: ['pedra', 'm'], plataformaPedra: ['pedra', 'P'], pisoSala: ['pedra', 'P'] };
    // (lote 428) a ponte, a passarela ou o píer em pé, deitado ou torto: a peça reta, com o chão firme embaixo
    const embaixo = (a, b, larg) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.max(0.6, larg - 0.4), c = Math.min(L / 2 - 0.05, l2 / 2) / L; faixa([[a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c], [b[0] - (b[0] - a[0]) * c, b[1] - (b[1] - a[1]) * c]], l2, 'r'); };      // (as pontas redondas da faixa não passam da peça)
    const reta = (a, b, larg, pedra) => { embaixo(a, b, larg); o.push(['B', um(a[0]), um(a[1]), um(b[0]), um(b[1]), pedra ? 'pedra' : 'madeira', um(larg)]); };
    for (const d of p.pintados || []) {
      const md = MAT_D[d.k];
      if (md && d.w > 0 && d.h > 0 && d.x != null) o.push(['B', um(d.x), um(d.y), um(d.x + d.w), um(d.y + d.h), md[0]]);
      else if (md && Array.isArray(d.pts) && d.pts.length > 1) { if (d.larg && 'wc'.includes(md[1]) && d.k !== 'caisPorto') { for (let n = 0; n + 1 < d.pts.length; n++) reta(d.pts[n], d.pts[n + 1], d.larg, md[1] === 'c'); } else if (d.larg) faixa(d.pts, d.larg, md[1]); else if (d.pts.length > 2) poli(d.pts, md[1]); }
      else if (md && d.comp && d.x != null) { const ux = Math.cos(d.ang || 0), uy = Math.sin(d.ang || 0); reta([d.x - ux * d.comp / 2, d.y - uy * d.comp / 2], [d.x + ux * d.comp / 2, d.y + uy * d.comp / 2], d.larg || 1.6, d.mat === 'pedra'); }
      else if (d.k === 'pedras' && Array.isArray(d.pts)) for (const q of d.pts) o.push(['R', um(q[0]), um(q[1]), 0.34]);      // (lote 429) as pedras do vau (a trilha chegava ao rio e não havia por onde passar)
      else if ((d.k === 'barco' || d.k === 'canoa') && d.x != null) o.push(['v', um(d.x), um(d.y), um(Math.max(1.6, Math.min(4, d.L || 2.4)))]);
    }
    // (lote 257) as praças redondas, a muralha da cidade com as torres e as pontes do vilarejo, pelo próprio plano
    const disco = (cx, cy, r, m) => { const v = m.charCodeAt(0); for (let j = Math.max(0, Math.floor((cy - r) * Q)); j < Math.min(H, Math.ceil((cy + r) * Q)); j++) for (let i = Math.max(0, Math.floor((cx - r) * Q)); i < Math.min(W, Math.ceil((cx + r) * Q)); i++) if (Math.hypot((i + 0.5) / Q - cx, (j + 0.5) / Q - cy) <= r) chao[j * W + i] = v; };
    for (const d of p.pintados || []) {
      if (d.k === 'pracaCidade' && d.r) { disco(d.x, d.y, d.r, 'p'); o.push(['f', um(d.x), um(d.y), um(Math.max(0.6, Math.min(1.4, d.r * 0.22))), d.r > 4 ? 1 : 0]); }
      else if (d.k === 'muralhaCidade' && Array.isArray(d.pts) && d.pts.length > 1) {
        const larg = d.larg || 1.1;
        o.push(['W', um(larg), d.fechada === false ? 0 : 1, [].concat(...d.pts.map(q => [um(q[0]), um(q[1])])), (d.portoes || []).map(g => [um(g[0]), um(g[1]), um(Math.max(1, g[2] || 1.6))])]);
        if (d.torres) for (const [x, y] of d.pts) o.push(['o', um(x), um(y), um(larg * 1.25)]);
      }
    }
    // (lote 257) o castelo e o que mais usa as mesmas marcas: o piso, as salas, os caminhos, a muralha e as torres
    const PISO = { calcada: 'P', pedra: 'P', lajes: 'P', madeira: 'w', tabuas: 'w', terra: 'e', grama: 'g', areia: 'A', cascalho: 'r', horta: 'F' };
    const ps = p.pintados || [];
    for (const d of ps) if (d.k === 'piso' && d.w > 0 && d.h > 0 && PISO[d.tipo] !== null) pinta(d.x, d.y, d.x + d.w, d.y + d.h, PISO[d.tipo] || 'P');
    // (lote 430) os tapetes das casas (na mansão, na taverna, na cripta): o tapete comprido do mapa, na cor da sala
    if (p.lugar !== 'masmorra' && !p.arena) for (const d of ps) if (d.k === 'tapete' && d.w >= 0.8 && d.h >= 0.8) { const cores = ['#7a1c26', '#1f3f66', '#2f5a3a', '#5a2f5e', '#7a4a1c']; o.push(['G', um(d.x), um(d.y), um(d.x + d.w), um(d.y + d.h), d.cor || cores[(Math.floor(d.x) * 7 + Math.floor(d.y) * 3 + (p.seed || 0)) % cores.length]]); }
    // (lote 369) o chão de cada sala pelo uso dela: o ladrilho na cozinha e no banheiro, o taco nobre, o mármore do templo,
    // a laje escura no porão e nas celas, a pedra no salão e na forja, a terra na baia
    const PISO_SALA = [[/^(patioMesas|estufa)$/, 'j'], [/^(portico|colunas|santuario|batisterio|oferendas|circulo|portalSala)$/, 'D'], [/^(caldario|massagem|banhoPrivado|cirurgia|isolamento|morgue)$/, 'X'], [/^(sauna|quartoSenhor|musica|salaJantar|tribunal|scriptorium|arquivo|comandante)$/, 'H'], [/^(cervejaria|fornalhaSala|treino)$/, 'P'], [/^interrogatorio$/, 'C'], [/^(palheiro|eira|picadeiro|casebre)$/, 'e'], [/^(cocheira|ferrador)$/, 'P'], [/^(padaria|secagem)$/, 'X'], [/^atelie$/, 'H'], [/^(patio|horto)$/, 'j'], [/^patioServico$/, 'P'], [/^patioTreino$/, 'e'], [/^vao$/, 'V'], [/^passagem$/, 'e'], [/atendimento|vestibulo|salaReservada|camarim/, 'H'], [/cozinha|banheiro|banhos|lavanderia|botica|laboratorio|enfermaria/, 'X'], [/nobre|biblioteca|escritorio|galeria|alcova|escritorioMadame|salaoNoturno|leitura/, 'H'],
      [/nave|igreja|capela|sacristia|trono|menagem|santuario/, 'D'], [/adega|cela|cofre|tunel|porao|calabouco|masmorra|mausoleu|cripta|camara/, 'C'], [/forja|arsenal|treino|carvoaria|oficina/, 'P'], [/salao|refeitorio|loja|armazem|reuniao/, 'p'],
      [/estabulo|celeiro|ferraria|baia/, 'e']];
    // (lote 420) na masmorra, a sala sem uso de madeira é de laje (a madeira fica para o depósito, o quartel, a biblioteca…)
    const MADEIRA_MAS = /deposito|quartel|alojamento|dormitorio|biblioteca|taverna|cozinha|oficina|escritorio|guarda/;
    const pisoSala = papel => { for (const [re, m] of PISO_SALA) if (re.test(papel || '')) return m; return p.lugar === 'masmorra' && !MADEIRA_MAS.test(papel || '') ? 'C' : 'w'; };
    // (lote 408) a arena: o chão do tipo dela (a areia do coliseu, o mármore do trono, a neve do lago…), em vez do assoalho
    const PISO_ARENA = { coliseu: 'A', trono: 'D', mausoleu: 'C', covil: 'G', altar: 'P', ponte: 'P', topo: 'P', circulo: 'g', vampiro: 'C', clareira: 'g', fosso: 'x', ratos: 'C', lago: 'n', forja: 'P',
      fantasma: 'w', biblioteca: 'H', pantano: 'l', espelhos: 'X', mina: 'G', ilhas: 'g', suspensa: 'P', espaco: 'O' };
    const tipoArena = p.tipo === 'arena' && p.arena ? p.arena.tipo : null;
    const semSala = p.lugar === 'interior' && p.forma === 'oct' ? chao.slice() : null;
    for (const k of p.salas || []) if (k.w > 0 && k.h > 0) pinta(k.x, k.y, k.x + k.w, k.y + k.h, k.papel === 'arena' && PISO_ARENA[tipoArena] ? PISO_ARENA[tipoArena] : pisoSala(k.papel));
    // (lote 557) o canto cortado: o assoalho para na parede (antes saía para o gramado)
    if (semSala) { const ct = p.corte || 2; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / Q, y = (j + 0.5) / Q, a = Math.min(x, p.W - x) + Math.min(y, p.H - y); if (a < ct && x > 0 && y > 0 && x < p.W && y < p.H) chao[j * W + i] = semSala[j * W + i]; } }
    // (lote 408) o que a masmorra e a arena guardam em polígonos (cada lista vale pelo par/ímpar: o abismo em volta da
    // ponte é "o mapa todo menos a ponte"): o abismo (o vazio, bem fundo), a lava, o gelo e a água
    const altA = new Int8Array(W * H); let temAlt = false;
    const parImpar = (lista, m, alt) => {
      const polys = (lista || []).filter(q => Array.isArray(q) && q.length > 2 && Array.isArray(q[0])); if (!polys.length) return;
      const v = m.charCodeAt(0);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / Q, y = (j + 0.5) / Q; let dentro = false;
        for (const pts of polys) for (let a2 = 0, b2 = pts.length - 1; a2 < pts.length; b2 = a2++) { const [xa, ya] = pts[a2], [xb, yb] = pts[b2]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) dentro = !dentro; }
        if (dentro) { chao[j * W + i] = v; if (alt) { altA[j * W + i] = alt; temAlt = true; } }
      }
    };
    /* (lote 420) a masmorra: a rocha em volta é rocha bruta (não tijolo); o corredor é de laje gasta; o trecho de caverna
       do corredor é de cascalho; os desníveis do relevo (o patamar, o fosso, a escadinha) descem ou sobem o chão; e os
       degraus da escadinha */
    const masSalas = p.lugar === 'masmorra' && !tipoArena && typeof p.grade === 'string' && p.grade.length === p.W * p.H;
    if (masSalas) {
      const NATU = ['caverna', 'mina', 'gelo', 'vulcanica', 'fungos', 'colmeia', 'covil'].includes(p.tipo);
      const vK = 75, vE = 69, vG = 71, cavs = new Set(); for (const cv of p.cavs || []) for (const [a2, b2] of cv) cavs.add(b2 * p.W + a2);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const gi = Math.floor(i / Q), gj = Math.floor(j / Q), g = p.grade[gj * p.W + gi], k = j * W + i;
        if (g === '0') chao[k] = vK;
        else if (g === '2' && !NATU) chao[k] = cavs.has(gj * p.W + gi) ? vG : vE;
      }
      // (lote 553) embaixo da terra não nasce grama nem há assoalho: a mina e a gruta são de cascalho, terra e entulho; a dos cogumelos tem musgo; a vulcânica, basalto
      const CHAO_NATU = { mina: 'GGed', caverna: 'GGed', covil: 'Gded', fungos: 'Gejj', colmeia: 'Geej', vulcanica: 'xxdG' }[p.tipo];
      if (CHAO_NATU) { const sd = (p.seed || 1) % 997, rd = Fortes.kit.ruido; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (p.grade[Math.floor(j / Q) * p.W + Math.floor(i / Q)] === '0') continue; const n = rd(i / Q, j / Q, 3.4, sd) * 0.65 + rd(i / Q, j / Q, 1.3, sd + 5) * 0.35; chao[k] = CHAO_NATU.charCodeAt(n < 0.36 ? 0 : n < 0.54 ? 1 : n < 0.68 ? 2 : 3); } }
      for (const r of p.relevo || []) if (r.k === 'rect' && Number.isFinite(r.alt) && r.alt) {
        const a = Math.max(-2, Math.min(3, Math.round(r.alt)));
        for (let j = Math.max(0, Math.floor(r.y * Q)); j < Math.min(H, Math.ceil((r.y + r.h) * Q)); j++) for (let i = Math.max(0, Math.floor(r.x * Q)); i < Math.min(W, Math.ceil((r.x + r.w) * Q)); i++) { altA[j * W + i] = a; temAlt = true; }
      }
      // (lote 562) o esgoto e a pedreira de ossos: o chão de cada um, a água suja, as pontes, a água rasa no dreno e as paredes de ossos
      if (p.planta) {
        const PD = p.pedreiraPx, sd = (p.seed || 1) % 997, rd = Fortes.kit.ruido, rasos = new Set(p.raso || []), med = p.planta === 'medieval' || p.planta === 'romano', GA = (i, j) => p.grade[j * p.W + i];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const gi = Math.floor(i / Q), gj = Math.floor(j / Q), g = p.grade[gj * p.W + gi], k = j * W + i, kg = gj * p.W + gi; if (g === '0') continue; const n = rd(i / Q, j / Q, 3.2, sd) * 0.6 + rd(i / Q, j / Q, 1.2, sd + 5) * 0.4;
          if (PD && PD[kg] !== '0' && PD[kg] !== '2') chao[k] = (PD[kg] === '4' ? 'E' : n < 0.4 ? 'G' : n < 0.6 ? 'd' : PD[kg] === '3' ? 'E' : 'G').charCodeAt(0); else if (p.tipo === 'pedreira' && g === '2') chao[k] = n < 0.55 ? 71 : 100; else if (med && g === '2') chao[k] = n < 0.62 ? 69 : 102; }
        // a água rasa: um fio no meio do chão, ligado ao do vizinho
        for (const kg of rasos) { const x = kg % p.W, y = (kg / p.W) | 0, R2 = (a, b) => rasos.has((y + b) * p.W + x + a), viz = (a, b) => rasos.has((y + b) * p.W + x + a) || GA(x + a, y + b) === '3'; for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) { const ox = a < Q / 2 ? -1 : 1, oy = b < Q / 2 ? -1 : 1; if ([-1, 1].some(u => [-1, 1].some(v => R2(u, 0) && R2(0, v) && R2(u, v)))) { if (viz(ox, 0) && viz(0, oy) && viz(ox, oy) || (viz(-ox, 0) && viz(ox, 0) && viz(0, oy)) || (viz(0, -oy) && viz(0, oy) && viz(ox, 0))) chao[(y * Q + b) * W + x * Q + a] = 97; continue; } const hz = viz(1, 0) || viz(-1, 0), vt = viz(0, 1) || viz(0, -1); if ((hz && oy > 0 && viz(ox, 0)) || (vt && ox > 0 && viz(0, oy)) || (ox > 0 && oy > 0)) chao[(y * Q + b) * W + x * Q + a] = 97; } }
        for (const [x, y, dx, dy, n] of p.pontesPx || []) o.push(p.planta === 'galeria' || p.planta === 'rede' || p.planta === 'camaras' ? ['pc', um(x + (dx ? -0.15 : 0.5)), um(y + (dy ? -0.15 : 0.5)), { d: [dx ? n + 0.3 : 0, dy ? n + 0.3 : 0], l: 0.9, k: 'pedra' }] : ['B', um(x + (dx ? -0.2 : 0.02)), um(y + (dy ? -0.2 : 0.02)), um(x + (dx ? n + 0.2 : 0.98)), um(y + (dy ? n + 0.2 : 0.98)), 'madeira']);
        o.push(['ag', um(p.W / 2), um(p.H / 2), { r: Math.ceil(Math.hypot(p.W, p.H)), t: 10 }]);
        for (const [x, y, w, h2] of p.pilaresPx || []) o.push(['dq', x + 0.04, y + 0.04, { w: w - 0.08, h: h2 - 0.08, z: p.planta === 'camaras' ? 1.5 : 1.1, k: p.planta === 'camaras' ? 'pedra' : 'rocha', s: x * 7 + y }]);
        (p.ossosPx || []).forEach(([x, y, dx, dy, pil], i) => o.push(['oss', um(x), um(y), pil ? { r: 0.85, z: 1.5, s: 7 + i } : { d: [um(dx), um(dy)], l: 0.42, z: dy ? 0.75 : 0.85, s: 3 + i }]));
      }
      // (os degraus da escadinha saem sozinhos do relevo: o RelevoPx põe a escada na beira do desnível)
      detalhesMasmorra(p, o);      // (lote 421) as portas com ferragem, as tochas, as teias, as raízes e as grades
    }
    if (p.lugar === 'masmorra') {
      parImpar(p.abismos, 'V', -2); parImpar(p.lavas, 'L'); parImpar(p.gelos, 'I');
      parImpar((p.aguas || []).filter(q => Array.isArray(q)), 'a');
      /* (lote 430) na gruta, o chão acaba na parede tremida (a conta par/ímpar das paredes): a água e o piso passavam por fora dela */
      if (['caverna', 'subsolo', 'covil', 'gelo', 'vulcanica', 'colmeia'].includes(p.tipo) && masSalas) {
        const ws = (p.paredes || []).filter(w => (w.k || 'wall') === 'wall' && w.y1 !== w.y2), novo = chao.slice(); let fora = 0, dentroN = 0;
        for (let j = 0; j < H; j++) { const y = (j + 0.5) / Q + 1e-4, xs = []; for (const w of ws) if ((w.y1 > y) !== (w.y2 > y)) xs.push(w.x1 + (w.x2 - w.x1) * (y - w.y1) / (w.y2 - w.y1)); xs.sort((a, b) => a - b);
          for (let i = 0; i < W; i++) { const x = (i + 0.5) / Q; let n = 0; while (n < xs.length && xs[n] < x) n++; const k = j * W + i; if (n % 2 === 0) { if (chao[k] !== 75) { novo[k] = 75; fora++; } else dentroN++; } else if (chao[k] === 75) { for (const d of [1, -1, W, -W]) if (chao[k + d] !== undefined && chao[k + d] !== 75) { novo[k] = chao[k + d]; break; } } } }
        // (só quando a conta fecha: a beira é uma faixa fina; se sumisse meio mapa, as paredes não estão em volta fechada)
        if (fora < (W * H - dentroN) * 0.3) chao.set(novo);
      }
    }
    // (lote 408) a arena: o que é rocha no plano (fora do salão) vira a rocha escura — ou o chão de fora, nas arenas a céu
    // aberto (a mata do círculo e da clareira, o brejo do pântano)
    if (tipoArena && typeof p.grade === 'string' && p.grade.length === p.W * p.H) {
      const FORA_AR = { circulo: '.', clareira: '.', pantano: 'b', coliseu: 'P' }, fv = (FORA_AR[tipoArena] || 'K').charCodeAt(0);      // (lote 420: a rocha bruta)
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const gi = Math.floor(i / Q), gj = Math.floor(j / Q); if (p.grade[gj * p.W + gi] === '0') chao[j * W + i] = fv; }
    }
    // (lote 408) as passarelas sobre o vazio: de tábuas nas ilhas e nas plataformas suspensas, de luz (cristal) no espaço
    if (['ilhas', 'suspensa', 'espaco'].includes(tipoArena) && typeof p.grade === 'string' && p.grade.length === p.W * p.H) {
      const pv = (tipoArena === 'espaco' ? 'Q' : 'w').charCodeAt(0);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const gi = Math.floor(i / Q), gj = Math.floor(j / Q); if (p.grade[gj * p.W + gi] === '6') chao[j * W + i] = pv; }
    }
    /* (lote 430) a clareira e o círculo de pedras têm a trilha por onde o grupo chega (antes, a mata fechava tudo) e o chão
       pisado no meio; o navio fantasma é um navio: o casco com a proa, a amurada e os mastros (era um tablado na água) */
    if (['circulo', 'clareira'].includes(tipoArena)) {
      const e = p.arena.entrada || { x: p.W / 2, y: p.H - 1.5 }, ch = p.arena.pt && p.arena.pt.centro || [p.W / 2, p.H / 2], cx = tipoArena === 'circulo' ? p.W / 2 : ch[0], cy = tipoArena === 'circulo' ? p.H / 2 : ch[1], hz = (i, j) => { let h0 = Math.imul(i * 374761393 + j * 668265263 | 0, 1274126177); return ((h0 ^ (h0 >>> 15)) >>> 0) / 4294967296; };
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / Q, y = (j + 0.5) / Q, r = hz(i >> 1, j >> 1);
        const t = Math.max(0, Math.min(1, (y - cy) / (p.H - cy))), meio = cx + (e.x - cx) * t + Math.sin(y * 0.7) * 0.55;
        if ((y > cy && Math.abs(x - meio) < 0.75 + r * 0.35) || Math.hypot((x - cx) / 1.25, y - cy) < 1.9 + r * 0.6) chao[j * W + i] = 101; }
    }
    if (tipoArena === 'fantasma' && typeof p.grade === 'string') {
      let x0 = p.W, x1 = 0, y0 = p.H, y1 = 0; for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) if (p.grade[j * p.W + i] === '1') { x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); y0 = Math.min(y0, j); y1 = Math.max(y1, j + 1); }
      const cx = (x0 + x1) / 2, m = (x1 - x0) / 2 + 0.3, d = [[1, y0 + 4.6], [1.02, y1 - 3], [0.92, y1 - 0.9], [0.66, y1 + 0.4]], a0 = [[0.22, y0 + 0.1], [0.5, y0 + 1], [0.78, y0 + 2.3]];
      const lado2 = sg => a0.concat(d).map(([f, y]) => [um(cx + sg * f * m), um(y)]), pts = [[um(cx), um(Math.max(0.3, y0 - 1.3))]].concat(lado2(1), lado2(-1).reverse());
      if (x1 - x0 > 5 && y1 - y0 > 7) o.push(['navio', um(cx), um((y0 + y1) / 2), [].concat(...pts), 0, 0, [[um(cx), um(y0 + (y1 - y0) * 0.45), 0.45], [um(cx), um(y1 - 1.8), 0.38]], 1]);
    }
    // (lote 408) o coliseu: fora do contorno da areia é a arquibancada de pedra
    if (tipoArena === 'coliseu' && Array.isArray(p.contorno) && Array.isArray(p.contorno[0]) && p.contorno[0].length > 2) {
      const pts = p.contorno[0], vP = 80;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / Q, y = (j + 0.5) / Q; let d = false; for (let a2 = 0, b2 = pts.length - 1; a2 < pts.length; b2 = a2++) { const [xa, ya] = pts[a2], [xb, yb] = pts[b2]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } if (!d) chao[j * W + i] = vP; }
    }
    // (lote 420) a arena: a escadaria monumental na frente do estrado do chefe e as duas estátuas colossais dos lados
    if (tipoArena && p.escadariaPx && !['ilhas', 'suspensa', 'espaco', 'ponte', 'topo', 'fantasma', 'clareira', 'circulo', 'pantano', 'ratos'].includes(tipoArena)) {
      const e = p.escadariaPx;
      o.push(['E', um(e.x), um(e.y), um(e.x + e.w), um(e.y + e.h), 'h', 'fixa']);
      const bronze = ['trono', 'forja', 'mina', 'coliseu'].includes(tipoArena) ? 1 : 0;
      for (const sx of [e.ex - 1.6, e.ex + e.ew + 1.6]) { const k = Math.floor(e.ey + 1) * W + Math.floor(sx * Q); const gi = Math.floor(sx), gj = Math.floor(e.ey + 1); if (sx > 1 && sx < p.W - 1 && typeof p.grade === 'string' && p.grade[gj * p.W + gi] !== '0') o.push(['e', um(sx), um(e.ey + 1), 1.4, bronze]); }
    }
    // (lote 421) as bordas de cinema: as correntes penduradas da parede de cima e o portão enorme na entrada
    let altTudo = false;
    if (tipoArena && typeof p.grade === 'string' && p.grade.length === p.W * p.H && !['ilhas', 'suspensa', 'espaco', 'ponte', 'topo', 'fantasma', 'clareira', 'circulo', 'pantano'].includes(tipoArena)) {
      const gAt = (i, j) => (i >= 0 && j >= 0 && i < p.W && j < p.H ? p.grade[j * p.W + i] : '0');
      if (['trono', 'mausoleu', 'vampiro', 'forja', 'altar', 'biblioteca', 'covil', 'mina', 'espelhos', 'ratos', 'lago', 'fosso'].includes(tipoArena)) {
        for (let x = 3; x < p.W - 3; x += 4) {
          if (Math.abs(x + 0.5 - p.W / 2) < 3) continue;
          let yt = -1; for (let j = 1; j < p.H; j++) if (gAt(x, j) !== '0') { yt = j; break; }
          if (yt > 0 && gAt(x, yt - 1) === '0' && rndP(x, yt, 71) < 0.75) o.push(['z', um(x + 0.5), um(yt), um(0.8 + rndP(x, yt, 73) * 1.2)]);
        }
      }
      // as cachoeiras: duas poças junto da parede do fundo, onde a lava (ou a água) desce pela rocha
      const QUEDA = { covil: 'L', fosso: 'L', forja: 'L', mina: 'L', trono: null, altar: 'a', lago: 'a', ratos: 'a', mausoleu: 'a', biblioteca: null };
      if (QUEDA[tipoArena]) for (const fx of [0.3, 0.7]) {
        const x = Math.floor(p.W * fx); let yt = -1; for (let j = 1; j < p.H; j++) if (gAt(x, j) !== '0') { yt = j; break; }
        if (yt < 1 || gAt(x, yt - 1) !== '0') continue;
        const v = QUEDA[tipoArena].charCodeAt(0), r = 1.15;
        for (let jj = Math.floor(yt * Q); jj < Math.min(H, Math.ceil((yt + r) * Q)); jj++) for (let ii = Math.max(0, Math.floor((x + 0.5 - r - 0.3) * Q)); ii < Math.min(W, Math.ceil((x + 0.5 + r + 0.3) * Q)); ii++) {
          const px_ = (ii + 0.5) / Q, py_ = (jj + 0.5) / Q; if (gAt(Math.floor(px_), Math.floor(py_)) === '0') continue;
          if (Math.hypot((px_ - x - 0.5) / (r + 0.3), (py_ - yt) / r) <= 1) chao[jj * W + ii] = v;
        }
      }
      const cx = Math.floor(p.W / 2); let jb = -1;
      for (let j = p.H - 1; j > 0; j--) { if (gAt(cx, j) === '2') jb = j; else if (jb >= 0) break; }
      if (jb > 0) { let x0 = cx, x1 = cx; while (gAt(x0 - 1, jb) === '2') x0--; while (gAt(x1 + 1, jb) === '2') x1++; o.push(['m', um(x0 - 0.9), um(jb - 0.15), um(x1 + 1.9), um(jb + 0.85)]); }
    }
    // (lote 421) a arena em camadas: a altura de cada quadrado (a arquibancada sobe em volta, os patamares descem até o
    // chefe) e as escadas; na arquibancada, os degraus são de laje
    if (tipoArena && typeof p.camadasAlt === 'string' && p.camadasAlt.length === p.W * p.H) {
      const vE = 69;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = p.camadasAlt.charCodeAt(Math.floor(j / Q) * p.W + Math.floor(i / Q)) - 50, k = j * W + i;
        altA[k] = a; if (a > 0) chao[k] = vE;
      }
      temAlt = true; altTudo = true;
      for (const e of p.camadasEsc || []) o.push(['E', um(e[0]), um(e[1]), um(e[2]), um(e[3]), e[4], 'fixa']);
    }
    // (lote 408) a arena no espaço: os asteroides são rocha escura (basalto), não o metal da plataforma
    if (tipoArena === 'espaco' && Array.isArray(p.arena.rochas)) for (const [x, y, r] of p.arena.rochas) {
      for (let j = Math.max(0, Math.floor((y - r - 1) * Q)); j < Math.min(H, Math.ceil((y + r + 1) * Q)); j++) for (let i = Math.max(0, Math.floor((x - r - 1) * Q)); i < Math.min(W, Math.ceil((x + r + 1) * Q)); i++) {
        const k = j * W + i; if (chao[k] !== 86 && Math.hypot((i + 0.5) / Q - x, (j + 0.5) / Q - y) <= r + 0.6) chao[k] = 120;
      }
    }
    for (const d of ps) if (d.k === 'caminho' && Array.isArray(d.pts) && d.pts.length > 1) faixa(d.pts, d.w || 1.4, PISO[d.tipo] === 'P' ? 'r' : PISO[d.tipo] || 'e');
    for (const d of ps) if (d.k === 'muralha' && d.x1 != null) faixa([[d.x1, d.y1], [d.x2, d.y2]], 0.6, 'm');
    // (lote 266) a paliçada da tribo (a cerca grossa de estacas), o chão limpo dentro dela e as torres de vigia
    for (const d of ps) if (d.k === 'palicada' && Array.isArray(d.trechos)) {
      const anel = [].concat(...d.trechos);
      for (const tr of d.trechos) for (let n = 0; n + 1 < tr.length; n++) o.push(['x', um(tr[n][0]), um(tr[n][1]), um(tr[n + 1][0]), um(tr[n + 1][1]), 1]);
    }
    for (const d of ps) if (d.k === 'torreVigia' && d.x != null) { const sz = d.s || 2; o.push(['q', um(d.x), um(d.y), um(d.x + sz), um(d.y + sz), 'tabua']); }
    for (const d of ps) if (d.k === 'paredeFina' && d.x1 != null) faixa([[d.x1, d.y1], [d.x2, d.y2]], 0.5, 'm');
    /* (lote 429) o pé das paredes: a sombra e a grossura do muro do desenho viravam uma beirada de pedra roída em volta das casas e
       da muralha; do lado de fora, o chão é o do terreno, até encostar no muro */
    if (['castelo', 'cemiterio', 'crime', 'mansao', 'casarao', 'fortaleza', 'guilda', 'acampamento', 'torre', 'sobmedida', 'ruas'].includes(p.lugar) && (p.paredes || []).length) {
      const den = new Uint8Array(W * H), PE = new Set('mkPCGK'.split('').map(c => c.charCodeAt(0))), cont = {};
      const marca = (x, y, w, h) => { for (let j = Math.max(0, Math.round(y * Q)); j < Math.min(H, Math.round((y + h) * Q)); j++) for (let i = Math.max(0, Math.round(x * Q)); i < Math.min(W, Math.round((x + w) * Q)); i++) den[j * W + i] = 1; };
      for (const d of ps) if (d.k === 'piso' && d.w > 0 && d.tipo !== 'grama') marca(d.x, d.y, d.w, d.h);
      for (const k of p.salas || []) if (k.w > 0) marca(k.x, k.y, k.w, k.h);
      for (let k = 0; k < chao.length; k++) if (!den[k] && !PE.has(chao[k]) && chao[k] !== 97) cont[chao[k]] = (cont[chao[k]] || 0) + 1;
      const fora = Object.keys(cont).sort((a, b) => cont[b] - cont[a])[0];
      if (fora && cont[fora] > W * H * 0.08) for (const s of p.paredes) for (let j = Math.max(0, Math.floor((Math.min(s.y1, s.y2) - 1.3) * Q)); j < Math.min(H, Math.ceil((Math.max(s.y1, s.y2) + 1.3) * Q)); j++) for (let i = Math.max(0, Math.floor((Math.min(s.x1, s.x2) - 1.3) * Q)); i < Math.min(W, Math.ceil((Math.max(s.x1, s.x2) + 1.3) * Q)); i++) { const k = j * W + i; if (!den[k] && PE.has(chao[k])) chao[k] = +fora; }
    }
    for (const d of ps) if (d.k === 'torre' && d.r) o.push(['o', um(d.x), um(d.y), um(Math.min(3, d.r))]);
    if (p.praca && p.praca.r) { disco(p.praca.x, p.praca.y, p.praca.r, 'p'); o.push(['f', um(p.praca.x), um(p.praca.y), p.praca.r > 3.5 ? 1.2 : 0.6, p.praca.r > 3.5 ? 1 : 0]); }
    // (lote 262) a cidade: o largo da feira, as barracas, o rio e a muralha com as torres e os portões
    if (p.largo && p.largo.w) pinta(p.largo.x, p.largo.y, p.largo.x + p.largo.w, p.largo.y + p.largo.h, 'p');
    for (const b of p.barracas || []) if (b.w) o.push(['s', um(b.x), um(b.y), um(b.w), um(b.h || 1.5), (b.cor | 0) % 5]);
    if (p.rio && Array.isArray(p.rio.pts) && p.rio.hw) faixa(p.rio.pts, p.rio.hw * 2, 'a');
    if (ehCidade && base) aguaDaCidade(p, o, um, poli, faixa);
    if (p.muralha && Array.isArray(p.ring) && p.ring.length > 2) {
      // (lote 429) com mar, o lado do cais fica aberto (o muro fechava o porto por fora dos navios)
      const ab = p.mar && Number.isInteger(p.mar.aberto) ? p.mar.aberto : Number.isInteger(p.aberto) ? p.aberto : -1, NR = p.ring.length, anelM = ab >= 0 ? p.ring.map((_, i) => p.ring[(ab + 1 + i) % NR]) : p.ring;
      o.push(['W', 1.1, ab >= 0 ? 0 : 1, [].concat(...anelM.map(q => [um(q[0]), um(q[1])])), (p.portoes || []).map(g => [um(g.x), um(g.y), 1.8])]);
      for (const [x, y] of (Array.isArray(p.torres) && p.torres.length ? p.torres.filter(i => p.ring[i]).map(i => p.ring[i]) : p.ring)) o.push(['o', um(x), um(y), 1.4]);
      // as duas torres de cada portão
      if (ehCidade) for (const g of p.portoes || []) { const e = g.ex != null ? [g.ex, g.ey] : g.lado === 'n' || g.lado === 's' ? [1, 0] : [0, 1]; for (const l of [-1, 1]) o.push(['o', um(g.x + e[0] * l * 2.5), um(g.y + e[1] * l * 2.5), 0.95]); }
    }
    for (const b of p.pontes || (p.ponte ? [p.ponte] : [])) {
      if (b.x == null || !b.comp) continue;
      const ux = Math.cos(b.ang || 0), uy = Math.sin(b.ang || 0), m = p.estilo === 'anao' || p.estilo === 'desertico' ? 'c' : 'w';
      // (lote 428) a ponte é uma peça (a beira reta, o corrimão), e não uma mancha de tábuas; embaixo dela fica a rua
      const L = b.larg || 1.4, a0 = [b.x - ux * b.comp / 2, b.y - uy * b.comp / 2], a1 = [b.x + ux * b.comp / 2, b.y + uy * b.comp / 2];
      const molha = (q, s) => { for (const n of [-0.35, 0, 0.35]) { const x = q[0] + ux * s * 0.2 - uy * n * L, y = q[1] + uy * s * 0.2 + ux * n * L, i = Math.floor(x * Q), j = Math.floor(y * Q); if (i >= 0 && j >= 0 && i < W && j < H && chao[j * W + i] === 97) return true; } return false; };
      for (const [q, s] of [[a0, -1], [a1, 1]]) for (let n = 0; n < 10 && molha(q, s); n++) { q[0] += ux * s * 0.25; q[1] += uy * s * 0.25; }      // (a ponta chega até o seco)
      embaixo(a0, a1, L);
      o.push(['B', um(a0[0]), um(a0[1]), um(a1[0]), um(a1[1]), m === 'c' ? 'pedra' : 'madeira', um(L)]);
    }
    // (lote 428) os navios, com casco, convés, castelo de popa e mastros (eram um bloco de tábuas); e as pranchas, uma peça
    for (const nv of (p.navios || []).concat((p.mar && p.mar.navios) || [])) {
      try {
        const n = nv.casco ? nv : Navio.conves(Object.assign({ estilo: p.estilo }, nv)); if (!Array.isArray(n.casco) || n.casco.length < 3) continue;
        const R4 = q => (q && q.w ? [um(q.x), um(q.y), um(q.x + q.w), um(q.y + q.h)] : 0);
        poli(n.casco, 'w'); o.push(['navio', um(n.casco[0][0]), um(n.casco[0][1]), [].concat(...n.casco.map(q => [um(q[0]), um(q[1])])), R4(n.castelo), R4(n.escotilha), (n.mastros || []).map(m => [um(m.x), um(m.y), m.r]), nv.danificado || n.danificado ? 1 : 0]);
      } catch (e) { pinta(nv.x, nv.y, nv.x + (nv.L || 4), nv.y + (nv.B || 2), 'w'); }
    }
    for (const d of p.pintados || []) if (d.k === 'farol' && d.x != null) { o.push(['o', um(d.x), um(d.y), um(d.r || 1.3)]); o.push(['y', um(d.x), um(d.y)]); }      // (lote 429: o farol do porto não aparecia no pixel)
    { try { portasAteARua(p, chao, W, H, o, um, faixa, pinta); } catch (e) { console.error(e); } }
    for (const pts of fossos) faixa(pts, 1.5, 'e');
    /* (lote 305) as árvores: nenhuma em cima de rocha, estrada, rua, água ou piso; na natureza, a árvore sozinha ganha
       companhia (vira um bosquinho) ou sai — a mata fica em grupos, não salpicada */
    const matEm = (x, y) => { const i = Math.floor(x * Q), j = Math.floor(y * Q); return i >= 0 && j >= 0 && i < W && j < H ? chao[j * W + i] : 0; };
    const RUIM_T = new Set('kerRaPpwcLmI'.split('').map(c => c.charCodeAt(0))), RUIM_R = new Set('erRaPpwcI'.split('').map(c => c.charCodeAt(0)));
    const hz = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    let arv = (p.arvores || []).filter(a => a.x >= -1 && a.y >= -1 && a.x <= p.W + 1 && a.y <= p.H + 1 && !RUIM_T.has(matEm(a.x, a.y)) && !(p._hortas || []).some(q => a.x > q[0] - 0.4 && a.x < q[2] + 0.4 && a.y > q[1] - 0.4 && a.y < q[3] + 0.4));
    if (p.relevo && !povoado && arv.length > 3) {
      const mais = [], sai = new Set();
      for (const a of arv) {
        if (arv.some(b => b !== a && Math.hypot(b.x - a.x, b.y - a.y) < 2.4)) continue;
        const h0 = hz(a.x, a.y, 1);
        if (h0 < 0.6) { for (let n = 0, m = 1 + (h0 < 0.3 ? 1 : 0); n < m; n++) { const an = hz(a.x, a.y, 2 + n) * Math.PI * 2, d = 1.3 + hz(a.x, a.y, 5 + n) * 0.7, x = a.x + Math.cos(an) * d, y = a.y + Math.sin(an) * d; if (x > 0.5 && y > 0.5 && x < p.W - 0.5 && y < p.H - 0.5 && !RUIM_T.has(matEm(x, y)) && matEm(x, y) && !arv.concat(mais).some(b => Math.hypot(b.x - x, b.y - y) < 1.1)) mais.push({ x, y, r: (a.r || 1) * (0.75 + hz(x, y, 9) * 0.3) }); } }
        else if (h0 < 0.85) sai.add(a);
      }
      arv = arv.filter(a => !sai.has(a)).concat(mais);
    }
    for (const a of arv) o.push(['T', um(a.x), um(a.y), um(Math.max(0.5, Math.min(2.6, a.r || 1))), 0]);
    // (lote 408) as arenas na mata (o círculo de pedras, a clareira): a mata fechada em volta, e não um muro de pedra
    if (['circulo', 'clareira'].includes(tipoArena) && typeof p.grade === 'string' && p.grade.length === p.W * p.H) {
      const hz2 = (x, y, k) => { let h0 = (x * 374761393 + y * 668265263 + k * 69069) | 0; h0 = Math.imul(h0 ^ (h0 >>> 13), 1274126177); return ((h0 ^ (h0 >>> 16)) >>> 0) / 4294967296; };
      for (let j = 0; j < p.H; j += 1) for (let i = (j % 2); i < p.W; i += 2) {
        if (p.grade[j * p.W + i] !== '0') continue;
        let perto = false; for (let dj = -1; dj <= 1 && !perto; dj++) for (let di = -1; di <= 1; di++) { const gi = i + di, gj = j + dj; if (gi >= 0 && gj >= 0 && gi < p.W && gj < p.H && p.grade[gj * p.W + gi] !== '0') { perto = true; break; } }
        if (hz2(i, j, 3) < (perto ? 0.55 : 0.8)) o.push(['T', um(i + 0.5 + (hz2(i, j, 4) - 0.5) * 0.6), um(j + 0.5 + (hz2(i, j, 5) - 0.5) * 0.6), um(0.9 + hz2(i, j, 6) * 0.9), 0]);
      }
    }
    // (lote 287) as pedras do plano: na natureza, a pedra grande (a peça R, um bloco com sombra), e não um quadrado de cascalho
    for (const r of p.rochas || []) if (r.r && !RUIM_R.has(matEm(r.x, r.y))) { if (p.relevo && !povoado) o.push(['R', um(r.x), um(r.y), um(Math.max(0.35, Math.min(2.5, r.r * 0.7)))]); else pinta(r.x - r.r * 0.6, r.y - r.r * 0.6, r.x + r.r * 0.6, r.y + r.r * 0.6, 'k'); }
    // (lote 342) o magitec steampunk: as ruas e as praças viram placas de metal com as linhas de luz; os bondes nos trilhos
    // das ruas principais; os postes de cristal pelas ruas e a torre de cristal na praça; os canos de cobre e as chaminés
    // nos prédios grandes
    if (p.estilo === 'magitec') magitec(p, chao, W, H, o, um, matEm);
    // (lote 344) os outros estilos com cara própria em pixel, e as peças de cidade (poço, carroça, caixas, varal, estátua, forca)
    if (ESTILO_PX[p.estilo]) ESTILO_PX[p.estilo](p, chao, W, H, o, um, matEm);
    pecasCidade(p, chao, W, H, o, um, matEm);
    profundidadeCidade(p, chao, W, H, o, um, matEm);      // (lote 420) a praça de verdade, o mercado, as calçadas, a hera, os torreões, as lanternas
    bairrosCidade(p, chao, W, H, o, um, matEm);      // (lote 421) a cara de cada bairro (o templo, o porto, o pobre, o nobre, o comércio, o quartel e a prisão, a luz vermelha)
    arrumaPecas(p, o, matEm);      // (lote 428)
    const degr = Array.isArray(p.degraus) && p.lugar === 'cidadeGrande' ? (() => { const t = new Int8Array(p.W * p.H); for (let j = 0; j < p.H; j++) { const y = j + 0.5, d = p.degraus.find(q => y >= q[0] && y < q[1]), v = d ? d[2] : y < p.degraus[0][0] ? p.degraus[0][2] : 0; for (let i = 0; i < p.W; i++) t[j * p.W + i] = v; } return t; })() : null;      // (lote 429) a Cidade-fornalha: cada terraço na altura dele
    const terr = degr || terracosCidade(p, chao, W);      // (lote 421) o desnível da cidade (os terraços)
    // a ordem do desenho já cuida de quem fica por cima; a árvore muito em cima de uma casa sai
    const casas = o.filter(x => x[0] === 'h' || x[0] === 'b');
    const fora = t => casas.some(c => c[0] === 'b' ? (t[1] > c[1] && t[1] < c[3] && t[2] > c[2] && t[2] < c[4]) : Math.hypot(t[1] - c[1], t[2] - c[2]) < Math.max(c[4], c[5]) / 2);
    try { floraBioma(p, chao, W, H, o, um, matEm); } catch (e) { console.error(e); }      // (lote 423) as peças de cada bioma
    try { if (!p.semBichos) bichosNoPlano(p, chao, W, H, o, um, matEm, tipoArena); } catch (e) { console.error(e); }      // (lote 423) os bichos
    const objs = o.filter(x => x[0] !== 'T' || !fora(x)).slice(0, 6000);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j + OY * Q) * CW + i + OX * Q; if (k < C.length) C[k] = chao[j * W + i]; }
    // (lote 305) depois de tudo pintado: o lugar coberto de neve (mais de um terço do chão, sem contar a água): a água parada congela
    if (!povoado) { let ne = 0, ag = 0; for (let k = 0; k < C.length; k++) { if (C[k] === 110) ne++; else if (C[k] === 97) ag++; } if (ne > (C.length - ag) * 0.34) for (let k = 0; k < C.length; k++) if (C[k] === 97) C[k] = 73; }
    // (lote 305) os pedacinhos soltos de estrada (até 2 quadrados, sem ligar a nada) somem no chão em volta
    { const E = 101, vis = new Uint8Array(C.length);
      for (let k0 = 0; k0 < C.length; k0++) { if (vis[k0] || C[k0] !== E) continue; const f = [k0], viz = new Map(); vis[k0] = 1;
        for (let n = 0; n < f.length; n++) { const k = f[n], x = k % CW; for (const d of [x > 0 ? -1 : 0, x < CW - 1 ? 1 : 0, -CW, CW]) { const k2 = k + d; if (!d || k2 < 0 || k2 >= C.length) continue; if (C[k2] !== E) { viz.set(C[k2], (viz.get(C[k2]) || 0) + 1); continue; } if (!vis[k2]) { vis[k2] = 1; f.push(k2); } } }
        if (f.length <= Q * Q * 2) { let m = 103, nm = -1; for (const [v, c] of viz) if (c > nm && v !== 97) { nm = c; m = v; } for (const k of f) C[k] = m; } } }
    if (OX || OY) for (const x of objs) PixelMapa.andaPeca(x, OX, OY);
    /* (lote 430) o interior: a água da tina, da pia e da piscina (antes ficava só a moldura vazia), o palco de tábua clara, o
       estrado do altar com o tapete e a passadeira da porta até ele */
    if (p.lugar === 'interior' && (p.salas || []).length) {
      const ox = (CW / Q - p.W) / 2, oy = (CH / Q - p.H) / 2, enche = (r, cod) => { for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (i + 0.5) / Q - ox, y = (j + 0.5) / Q - oy; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) C[j * CW + i] = cod; } };
      const sala = r => (p.salas || []).find(q => r.x + r.w / 2 >= q.x && r.x + r.w / 2 < q.x + q.w && r.y + r.h / 2 >= q.y && r.y + r.h / 2 < q.y + q.h), tap = (x0, y0, x1, y1, cor) => objs.push(['G', um(x0 + ox), um(y0 + oy), um(x1 + ox), um(y1 + oy), cor]);
      for (const r of p.relevo || []) {
        if (r.t === 'agua') { if (r.k === 'rect') enche(r, 97); else objs.push(['f', um(r.x + r.w / 2 + ox), um(r.y + r.h / 2 + oy), 0.45]); }
        if (r.t === 'plataforma' && r.k === 'rect') { const q = sala(r), nave = q && q.papel === 'nave';
          if (q && q.papel === 'salao') enche(r, 72);
          else tap(r.x + 0.2, r.y + 0.2, r.x + r.w - 0.2, r.y + r.h - 0.2, '#6e1f2a');
          if (nave && p.entra && p.porta) { const [ei, ej] = p.entra, v = p.porta.lado === 's' || p.porta.lado === 'n';
            if (v) { const a = p.porta.lado === 's' ? r.y + r.h - 0.2 : ej + 0.1, b = p.porta.lado === 's' ? ej + 0.9 : r.y + 0.2; if (b - a > 1) tap(ei + 0.05, a, ei + 0.95, b, '#6e1f2a'); }
            else { const a = p.porta.lado === 'l' ? r.x + r.w - 0.2 : ei + 0.1, b = p.porta.lado === 'l' ? ei + 0.9 : r.x + 0.2; if (b - a > 1) tap(a, ej + 0.05, b, ej + 0.95, '#6e1f2a'); } } }
      }
    }
    // (lote 328) na terra corrompida e nos cristais, o cascalho dos planaltos vira o chão deles
    { const tr = { corrompida: [71, 117], cristais: [71, 81] }[bioDoPlano(p)]; if (tr) for (let k = 0; k < C.length; k++) if (C[k] === tr[0]) C[k] = tr[1]; }
    for (const d of p.pintados || []) if (d.k === 'cachoeira' && Math.sin(d.ang) > 0.8) objs.push(['cq', um(d.x + OX), um(d.y + OY + 0.5), um(d.larg || 2.4)]);      // (lote 488)
    const out = { v: 1, q: Q, W: CW / Q, H: CH / Q, c: PixelMapa.encodar(C), o: objs, n: 1 }; if (p.lugar === 'interior' || p.semTeto) out.semTeto = 1;
    // (lote 328) o bioma do mapa fica guardado (para o Continuar saber o que continua): [id, x, y, w, h], em quadrados
    { const b = bioDoPlano(p); if (b) out.bios = [[b, 0, 0, out.W, out.H]]; }
    // (lote 264) os muros de pedra: onde as paredes ficam à vista (interior, masmorra, castelo, casas abertas) e não há
    // telhado fechado por cima delas
    if ((p.doLugar ? p.doLugar.lugar : p.lugar) !== 'tribo' && !['circulo', 'clareira', 'ilhas', 'espaco', 'suspensa', 'ponte', 'topo', 'fantasma'].includes(tipoArena) && !objs.some(x => x[0] === 'h' || x[0] === 'b') && ((p.salas && p.salas.length) || (p.casas && p.casas.length) || (p.paredes && p.paredes.length))) out.muros = 1;
    // (lote 429) a casa aberta no meio de casas fechadas (a praia, o lago): as paredes dela aparecem também (era só um piso solto)
    if (!out.muros && !tipoArena) for (const k of p.predios || []) if (k && k.aberto && !k.soDesenho) { try { for (const s of Estilos.paredesDaCasa(k)) if (s.k === 'wall') out.o.push(['M', um(s.x1 + OX), um(s.y1 + OY), um(s.x2 + OX), um(s.y2 + OY), 0.5]); } catch (e) { /* sem a planta da casa */ } }
    // (lote 259) a estação do lugar gerado
    const est = String(p.estacao || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (['primavera', 'outono', 'inverno'].includes(est)) out.est = est;
    // (lote 394) o relevo em pixel do tipo do lugar (natureza, cidade, masmorra, água, montanha), na força da janela
    let fim = typeof RelevoPx !== 'undefined' && PixelMapa.valido(out) ? RelevoPx.noPlano(out, p) : out;
    // (lote 408) o fundo do abismo da masmorra e da arena: dois níveis abaixo (as faces do paredão aparecem)
    if (terr && PixelMapa.valido(fim)) {
      // (lote 421) a cidade em terraços: a altura vem dos bairros (não do relevo solto), com as escadas onde a rua desce
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) altA[j * W + i] = terr[Math.floor(j / Q) * p.W + Math.floor(i / Q)];
      temAlt = true; altTudo = true;
    }
    if (p.lugar === 'cidadeGrande' && (p.massas || []).length) p = Object.assign({}, p, { penhascos: p.massas.filter(m => m && Array.isArray(m.pts) && m.pts.length > 2).map(m => m.pts) });
    // (lote 429) o penhasco dos arredores sobe de verdade no lugar da parede dele (antes a parede ficava solta no mato)
    if (p.penhascos && p.penhascos.length && !terr && !fim.arrimo && PixelMapa.valido(fim)) {
      const A = fim.alt ? PixelMapa.altDe(fim) : new Int8Array(CW * CH); let n = 0;
      for (const pts of p.penhascos || []) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        for (let j = Math.max(0, Math.floor(y0 * Q)); j < Math.min(H, Math.ceil(y1 * Q)); j++) for (let i = Math.max(0, Math.floor(x0 * Q)); i < Math.min(W, Math.ceil(x1 * Q)); i++) {
          const x = (i + 0.5) / Q, y = (j + 0.5) / Q; let d = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; }
          if (d) { A[(j + OY * Q) * CW + i + OX * Q] = 2; n++; } } }
      const cod = n && PixelMapa.altCod(A); if (cod) fim = Object.assign({}, fim, { alt: cod });
    }
    if (temAlt && PixelMapa.valido(fim)) {
      const A = fim.alt && !altTudo ? PixelMapa.altDe(fim) : new Int8Array(CW * CH);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = altA[j * W + i]; if (v || altTudo) { const k = (j + OY * Q) * CW + i + OX * Q; if (k < A.length) A[k] = v; } }
      const cod = PixelMapa.altCod(A); fim = Object.assign({}, fim); if (cod) fim.alt = cod; else delete fim.alt;
      // (lote 422) as escadas saem da altura final (a do plano, com os desníveis feitos), não do relevo solto de antes
      if (cod && typeof RelevoPx !== 'undefined' && RelevoPx.escadas && !terr) fim.o = (fim.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa').concat(RelevoPx.escadas(fim, A, (p.seed || 1) + 422, p.lugar === 'masmorra' ? RelevoPx.PISO : undefined));
      if (altTudo) {
        fim.arrimo = 1;      // (lote 421; lote 422: "arrimo", porque "muros" já era o dos muros grossos das paredes) os desníveis feitos (os terraços da cidade, as camadas da arena): muros retos de pedra
        fim.o = (fim.o || []).filter(x => x[0] !== 'E' || x[6] === 'fixa');
        if (terr && cod && typeof RelevoPx !== 'undefined' && RelevoPx.escadas) fim.o = fim.o.concat(RelevoPx.escadas(fim, A, (p.seed || 1) + 421));
      }
    }
    return fim;
  }
  /* (lote 344) os estilos em pixel. Cada um muda o chão (o que é rua, o que é campo) e as árvores, e põe as suas peças. */
  const C_ = s => new Set(s.split('').map(c => c.charCodeAt(0)));
  const rndP = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + (s || 0) * 74.7) * 43758.5453; return v - Math.floor(v); };
  const ruidoP = (x, y, G, s) => { const sm = t => t * t * (3 - 2 * t), gx = x / G, gy = y / G, i = Math.floor(gx), j = Math.floor(gy), fx = sm(gx - i), fy = sm(gy - j); return (rndP(i, j, s) * (1 - fx) + rndP(i + 1, j, s) * fx) * (1 - fy) + (rndP(i, j + 1, s) * (1 - fx) + rndP(i + 1, j + 1, s) * fx) * fy; };
  const trocaChao = (p, chao, W, fn) => { const Q2 = W / p.W; for (let k = 0; k < chao.length; k++) { const n = fn(chao[k], (k % W + 0.5) / Q2, (Math.floor(k / W) + 0.5) / Q2); if (n) chao[k] = n.charCodeAt(0); } };
  const linhasDe = p => (p.ruas || []).concat(p.caminhos || []).filter(r => r && Array.isArray(r.pts) && r.pts.length > 1);
  const aoLongo = (p, passo, fn) => { for (const r of linhasDe(p)) { let acc = 0; for (let n = 0; n + 1 < r.pts.length; n++) { const [a, b] = [r.pts[n], r.pts[n + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; for (let t = 0; t < L; t += 0.5) { acc += 0.5; if (acc < passo) continue; acc = 0; fn(a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, nx, ny, r, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI); } } } };
  const ESTILO_PX = {
    desertico(p, chao, W, H, o, um, matEm) {
      const G = C_('g.jFtz');
      trocaChao(p, chao, W, (m, x, y) => G.has(m) ? (ruidoP(x, y, 6, 1) < 0.78 ? 'A' : m === 116 ? null : 'S') : m === 101 ? 'A' : null);
      for (const t of o) if (t[0] === 'T') t[4] = 3;
      aoLongo(p, 14, (x, y, nx, ny) => { const lx = x + nx * 1.8, ly = y + ny * 1.8; if (matEm(lx, ly) === 65 && rndP(x, y, 3) < 0.5) o.push(['s', um(lx - 0.8), um(ly - 0.5), 1.6, 1.1, Math.floor(rndP(x, y, 4) * 5)]); });
    },
    nordico(p, chao, W, H, o, um, matEm) {
      trocaChao(p, chao, W, (m, x, y) => m === 103 || m === 46 ? (ruidoP(x, y, 7, 2) > 0.7 ? 'n' : ruidoP(x, y, 5, 3) > 0.45 ? 'z' : null) : m === 106 ? 'z' : null);
      for (const t of o) if (t[0] === 'T') t[4] = 1;
      for (const h of o.slice()) if (h[0] === 'h' && rndP(h[1], h[2], 5) < 0.3) o.push(['a', um(h[1] + h[4] / 2 + 0.6), um(h[2]), 0]);
    },
    oriental(p, chao, W, H, o, um, matEm) {
      const RUA = C_('rR');
      trocaChao(p, chao, W, m => RUA.has(m) ? 'P' : null);
      for (const t of o) if (t[0] === 'T' && rndP(t[1], t[2], 6) < 0.55) t[4] = 4;
      aoLongo(p, 6, (x, y, nx, ny) => { const lx = x + nx * 1.6, ly = y + ny * 1.6; if (!AGUA_P.has(matEm(lx, ly))) o.push(['n', um(lx), um(ly)]); });
      let nt = 0; for (const r of linhasDe(p).filter(r => r.k === 'principal' || r.tipo === 'estrada' || (r.hw || 0) >= 1.5)) { if (nt >= 4) break; const a = r.pts[0], b = r.pts[1]; o.push(['t', um(a[0] + (b[0] - a[0]) * 0.3), um(a[1] + (b[1] - a[1]) * 0.3), Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) + 90, Math.max(2, Math.min(5, (r.hw || 1.2) * 2 + 1))]); nt++; }
    },
    elfico(p, chao, W, H, o, um, matEm) {
      const RUA = C_('rReG');
      trocaChao(p, chao, W, (m, x, y) => RUA.has(m) ? (ruidoP(x, y, 3, 4) < 0.5 ? 'j' : 'G') : m === 116 ? 'g' : null);
      for (const t of o) if (t[0] === 'T') { t[4] = 5; if (rndP(t[1], t[2], 7) < 0.25) t[3] = Math.min(4, (t[3] || 1) * 1.9); }
      for (let n = 0; n < Math.min(400, p.W * p.H / 60); n++) { const x = rndP(n, 1, 8) * p.W, y = rndP(n, 2, 8) * p.H; if (C_('gj').has(matEm(x, y))) o.push(['Z', um(x), um(y), 0.35, n]); }
      for (const t of o.filter(t => t[0] === 'T' && t[3] > 2)) o.push(['y', um(t[1] + t[3] * 0.8), um(t[2] + t[3] * 0.6)]);
    },
    anao(p, chao, W, H, o, um, matEm) {
      trocaChao(p, chao, W, (m, x, y) => m === 103 || m === 106 || m === 46 || m === 70 ? (ruidoP(x, y, 6, 5) > 0.55 ? 'k' : 'G') : m === 114 || m === 101 ? 'P' : null);
      for (const t of o) if (t[0] === 'T') t[4] = 1;
      for (const b of o.slice()) if (b[0] === 'b' && rndP(b[1], b[2], 9) < 0.5) o.push(['H', um(b[3] - 0.8), um(b[2] + 0.8), 0.8]);
      let nl = 0; for (const f of o.filter(f => f[0] === 'f')) { if (nl++ > 3) break; f[0] = 'e'; f[4] = 0; }
    },
    orc(p, chao, W, H, o, um, matEm) {
      trocaChao(p, chao, W, (m, x, y) => m === 114 || m === 82 || m === 112 ? 'l' : m === 103 || m === 106 ? (ruidoP(x, y, 5, 6) > 0.5 ? 'e' : 'S') : null);
      for (const t of o) if (t[0] === 'T') t[4] = rndP(t[1], t[2], 10) < 0.4 ? 2 : 0;
      for (const f of o.filter(f => f[0] === 'f').slice(0, 1)) { f[0] = 'g'; }
      for (const h of o.slice()) if (h[0] === 'h' && rndP(h[1], h[2], 11) < 0.25) o.push(['a', um(h[1] - h[4] / 2 - 0.6), um(h[2]), 0]);
    }
  };
  ESTILO_PX.konaito = ESTILO_PX.oriental;
  const AGUA_P = C_('abmIL');
  /* (lote 344) as peças de cidade: o poço nas praças, as carroças na beira das ruas, as caixas e os barris junto das casas,
     os varais entre as casas pequenas, uma estátua no lugar de algumas fontes e, na cidade grande, a forca na praça */
  function pecasCidade(p, chao, W, H, o, um, matEm) {
    const casas = o.filter(t => t[0] === 'h' || t[0] === 'b'); if (casas.length < 6) return;
    const dentroCasa = (x, y, m) => casas.some(c => c[0] === 'b' ? x > c[1] - m && x < c[3] + m && y > c[2] - m && y < c[4] + m : Math.hypot(x - c[1], y - c[2]) < Math.max(c[4], c[5]) / 2 + m);
    const ocup = []; const livre = (x, y, r) => !AGUA_P.has(matEm(x, y)) && !dentroCasa(x, y, r) && !ocup.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r) && x > 1 && y > 1 && x < p.W - 1 && y < p.H - 1;
    const poe = (t, x, y, r) => { o.push(t); ocup.push([x, y, r]); };
    for (const t of o) if ('fsCq'.includes(t[0])) ocup.push([t[1], t[2], (t[0] === 'f' ? t[3] : 1) + 0.6]);
    const PRACA = C_('pP');
    // o poço: um para cada 25 casas, num pedaço de praça ou de terra perto delas
    let pocos = Math.max(1, Math.round(casas.length / 25)), tent = 0;
    while (pocos > 0 && tent++ < 400) { const c = casas[Math.floor(rndP(tent, 3, 21) * casas.length)], a = rndP(tent, 4, 21) * 6.283, d = 2.4 + rndP(tent, 5, 21) * 2, cx = c[0] === 'b' ? (c[1] + c[3]) / 2 : c[1], cy = c[0] === 'b' ? (c[2] + c[4]) / 2 : c[2], x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (livre(x, y, 0.9) && (PRACA.has(matEm(x, y)) || C_('te.gA').has(matEm(x, y)))) { poe(['p', um(x), um(y), 0.55], x, y, 0.9); pocos--; } }
    // uma estátua no lugar de algumas fontes (não no oriental, nem no élfico)
    if (!['oriental', 'konaito', 'elfico'].includes(p.estilo)) for (const f of o.filter(f => f[0] === 'f' && f[4] !== 1)) if (rndP(f[1], f[2], 22) < 0.35) { f[0] = 'e'; f[3] = Math.max(0.6, Math.min(1.4, f[3])); f[4] = rndP(f[1], f[2], 23) < 0.5 ? 1 : 0; }
    // as carroças na beira das ruas
    let nc = 0; aoLongo(p, 11, (x, y, nx, ny, r, ang) => { if (nc > casas.length / 8 || rndP(x, y, 24) > 0.3) return; const s = rndP(x, y, 25) < 0.5 ? 1 : -1, lx = x + nx * s * ((r.hw || 1) + 0.4), ly = y + ny * s * ((r.hw || 1) + 0.4); if (livre(lx, ly, 1.3)) { poe(['k', um(lx), um(ly), Math.round(ang)], lx, ly, 1.3); nc++; } });
    // as caixas e os barris junto das casas
    for (const c of casas) { if (rndP(c[1], c[2], 26) > 0.14) continue; const x = (c[0] === 'b' ? c[3] : c[1] + c[4] / 2) + 0.9, y = (c[0] === 'b' ? c[4] : c[2] + c[5] / 2) + 0.2; if (livre(x, y, 0.9)) poe(['a', um(x), um(y), Math.round(c[1] * 7 + c[2])], x, y, 0.9); }
    // os varais entre casas pequenas vizinhas
    if (!['magitec'].includes(p.estilo)) { const peq = casas.filter(c => c[0] === 'h'); let nv = 0; for (let i = 0; i < peq.length && nv < peq.length / 12; i++) { const a = peq[i]; if (rndP(a[1], a[2], 27) > 0.25) continue; const b = peq.find(q => q !== a && Math.hypot(q[1] - a[1], q[2] - a[2]) > 3 && Math.hypot(q[1] - a[1], q[2] - a[2]) < 6); if (!b) continue; const mx = (a[1] + b[1]) / 2, my = (a[2] + b[2]) / 2; if (!dentroCasa(mx, my, 0.2)) { o.push(['l', um(a[1]), um(a[2]), um(b[1]), um(b[2])]); nv++; } } }
    // a forca, na praça da cidade grande
    if (p.tipo === 'cidadeGrande' || (p.pintados || []).some(d => d.k === 'muralhaCidade')) { const f = o.find(f => f[0] === 'f' || f[0] === 'e'); if (f) { const x = f[1] + 3.5, y = f[2] + 1.5; if (livre(x, y, 1.2)) poe(['g', um(x), um(y)], x, y, 1.2); } }
  }
  /* (lote 420) A profundidade da cidade (só nos povoados com casas):
     · a praça de verdade: a fonte maior, o calçamento em roda em volta, os bancos, os lampiões, os canteiros e as
       bandeirolas cruzando a praça;
     · o mercado: as barracas ganham a mercadoria (no desenho) e, em volta, as caixas, uma carroça e o poço;
     · as ruas largas ganham a calçada (a beira de pedra clara), as ruas e becos estreitos continuam como são;
     · as casas: a hera em algumas, e o torreão redondo na quina de alguns prédios grandes;
     · a vida na rua: lanternas ao longo das ruas principais e varais de bandeirolas entre as casas perto da praça. */
  function profundidadeCidade(p, chao, W, H, o, um, matEm) {
    const casas = o.filter(t => t[0] === 'h' || t[0] === 'b'); if (casas.length < 6 || p.estilo === 'magitec') return;
    const Q2 = W / p.W, PRACA = C_('pP'), AGUA = C_('abmIL'), RUAS = C_('rRpPce');
    const dentroCasa = (x, y, m) => casas.some(c => c[0] === 'b' ? x > c[1] - m && x < c[3] + m && y > c[2] - m && y < c[4] + m : Math.hypot(x - c[1], y - c[2]) < Math.max(c[4], c[5]) / 2 + m);
    const ocup = o.filter(t => 'fesCqakpgnyQAO'.includes(t[0])).map(t => [t[1], t[2], t[0] === 'f' ? (t[3] || 1) + 0.4 : 0.7]);
    const livre = (x, y, r) => x > 1 && y > 1 && x < p.W - 1 && y < p.H - 1 && !AGUA.has(matEm(x, y)) && !dentroCasa(x, y, r) && !ocup.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r);
    const poe = (t, x, y, r) => { o.push(t); ocup.push([x, y, r]); };
    // 1) a calçada das ruas largas: o R que encosta em algo que não é rua vira pátio (a pedra clara)
    const R_ = 82, P_ = 80;
    const borda = new Uint8Array(chao.length);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (chao[k] !== R_) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = chao[y * W + x]; if (!RUAS.has(v)) { borda[k] = 1; break; } } }
    for (let k = 0; k < chao.length; k++) if (borda[k]) chao[k] = P_;
    // 2) as praças: em volta de cada fonte (ou estátua) no meio do calçamento
    const fontes = o.filter(t => (t[0] === 'f' || t[0] === 'e') && PRACA.has(matEm(t[1], t[2])));
    let nB = 0;
    for (const f of fontes) {
      // o tamanho da praça: até onde o calçamento vai, em 8 direções (o menor)
      let rp = 8; for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2; let d = 0.5; while (d < 8 && PRACA.has(matEm(f[1] + Math.cos(an) * d, f[2] + Math.sin(an) * d)) && !dentroCasa(f[1] + Math.cos(an) * d, f[2] + Math.sin(an) * d, 0.2)) d += 0.25; rp = Math.min(rp, d); }
      if (rp < 1.6) continue;
      if (f[0] === 'f') f[3] = Math.max(f[3] || 0.6, Math.min(1.5, rp * 0.32));
      const R = Math.min(rp - 0.2, (f[3] || 1) + 2.2);
      o.push(['O', um(f[1]), um(f[2]), um(R)]);
      // os bancos (nas diagonais) e os lampiões (nos lados), por fora do calçamento em roda, se couber
      for (let k = 0; k < 4; k++) {
        const an = (k + 0.5) / 4 * Math.PI * 2, d = Math.min(rp - 0.5, R + 0.6), x = f[1] + Math.cos(an) * d, y = f[2] + Math.sin(an) * d;
        if (PRACA.has(matEm(x, y)) && livre(x, y, 0.5)) { poe(['Q', um(x), um(y), Math.abs(Math.cos(an)) > Math.abs(Math.sin(an)) ? 90 : 0], x, y, 0.6); nB++; }
        const an2 = k / 4 * Math.PI * 2, x2 = f[1] + Math.cos(an2) * d, y2 = f[2] + Math.sin(an2) * d;
        if (PRACA.has(matEm(x2, y2)) && livre(x2, y2, 0.4)) poe(['y', um(x2), um(y2)], x2, y2, 0.4);
      }
      // os canteiros: dois, nas pontas da praça
      for (let k = 0; k < 2; k++) { const an = rndP(f[1], f[2], 31 + k) * Math.PI * 2, d = Math.min(rp - 0.9, R + 1.3), x = f[1] + Math.cos(an) * d, y = f[2] + Math.sin(an) * d; if (PRACA.has(matEm(x, y)) && livre(x, y, 0.8)) poe(['A', um(x - 0.7), um(y - 0.4), um(x + 0.7), um(y + 0.4), Math.round(x * 7 + y)], x, y, 0.9); }
      // as bandeirolas: de um lado da praça ao outro, por cima
      // (lote 428) de lampião a lampião, em volta da fonte (atravessavam as barracas e a estátua)
      const lp = o.filter(t => t[0] === 'y' && Math.hypot(t[1] - f[1], t[2] - f[2]) < R + 1.2);
      for (let a = 0; a < lp.length; a++) for (let b = a + 1; b < lp.length; b++) { const L = Math.hypot(lp[a][1] - lp[b][1], lp[a][2] - lp[b][2]), oposto = Math.hypot((lp[a][1] + lp[b][1]) / 2 - f[1], (lp[a][2] + lp[b][2]) / 2 - f[2]) < 0.8; if (!oposto && L > 1.5) o.push(['l', lp[a][1], lp[a][2], lp[b][1], lp[b][2], 'b']); }
    }
    // 3) o mercado: em volta das barracas, as caixas; uma carroça e o poço no largo
    const bar = o.filter(t => t[0] === 's');
    bar.forEach((b, n) => { if (rndP(b[1], b[2], 41) < 0.45) { const x = b[1] + (b[3] || 1.5) + 0.5, y = b[2] + (b[4] || 1.5) * 0.5; if (livre(x, y, 0.6)) poe(['a', um(x), um(y), n + 3], x, y, 0.7); } });
    if (bar.length >= 3) {
      const cx = bar.reduce((a, b) => a + b[1], 0) / bar.length, cy = bar.reduce((a, b) => a + b[2], 0) / bar.length;
      if (!o.some(t => t[0] === 'p' && Math.hypot(t[1] - cx, t[2] - cy) < 6)) for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2, x = cx + Math.cos(an) * 3, y = cy + Math.sin(an) * 3; if (livre(x, y, 0.8)) { poe(['p', um(x), um(y), 0.6], x, y, 0.9); break; } }
      for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2 + 0.3, x = cx + Math.cos(an) * 4.5, y = cy + Math.sin(an) * 4.5; if (livre(x, y, 1.2)) { poe(['k', um(x), um(y), rndP(x, y, 43) < 0.5 ? 0 : 90], x, y, 1.3); break; } }
    }
    // 4) as casas: a hera numa beira de algumas; o torreão redondo na quina de alguns prédios grandes
    for (const c of casas) {
      const h0 = rndP(c[1], c[2], 47);
      if (c[0] === 'h' && h0 < 0.16) { const w = c[4], f = c[5], x0 = c[1] - (c[3] % 180 ? w : f) / 2, y0 = c[2] - (c[3] % 180 ? f : w) / 2, ww = c[3] % 180 ? w : f, hh = c[3] % 180 ? f : w;      // (lote 428: a largura e o fundo estavam trocados, e a hera caía na rua)
        o.push(rndP(c[1], c[2], 49) < 0.5 ? ['I', um(x0), um(y0), um(x0 + Math.min(1.1, ww * 0.35)), um(y0 + hh)] : ['I', um(x0), um(y0 + hh - Math.min(1.1, hh * 0.4)), um(x0 + ww), um(y0 + hh)]); }
      if (c[0] === 'b' && (c[3] - c[1]) * (c[4] - c[2]) >= 36 && h0 < 0.3) { const qx = rndP(c[1], c[2], 51) < 0.5 ? c[1] : c[3], qy = rndP(c[1], c[2], 53) < 0.5 ? c[2] : c[4]; o.push(['o', um(qx), um(qy), um(Math.min(1.5, Math.max(0.9, (c[3] - c[1]) * 0.12)))]); }
      if (c[0] === 'b' && h0 > 0.85) o.push(['I', um(c[1]), um(c[4] - 0.8), um(c[1] + Math.min(3, (c[3] - c[1]) * 0.5)), um(c[4])]);
    }
    // 5) as lanternas penduradas ao longo das ruas principais (não no oriental, que já tem as dele)
    if (!['oriental', 'konaito'].includes(p.estilo) && !(p.bairros && (p.postes || []).length > 8)) { let nl = 0; aoLongo(p, 9, (x, y, nx, ny, r) => { if (nl > 60 || !(r.k === 'principal' || (r.hw || 0) >= 1.2)) return; const s0 = rndP(x, y, 55) < 0.5 ? 1 : -1, lx = x + nx * s0 * ((r.hw || 1) + 0.3), ly = y + ny * s0 * ((r.hw || 1) + 0.3); if (livre(lx, ly, 0.3)) { poe(['n', um(lx), um(ly)], lx, ly, 0.4); nl++; } }); }
  }
  /* (lote 421) os detalhes da masmorra em pixel: a porta de madeira com ferragem em cada porta (as secretas não), as
     tochas na parede de cima das salas, as teias nos cantos, as raízes descendo da rocha (mais nas cavernas) e umas
     grades no chão dos corredores */
  function detalhesMasmorra(p, o) {
    const g = p.grade, W = p.W, H = p.H, at = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? g[j * W + i] : '0');
    const NATU = ['caverna', 'mina', 'gelo', 'vulcanica', 'fungos', 'colmeia', 'covil'].includes(p.tipo);
    let n = 0; for (const w of p.paredes || []) if (w && w.k === 'door' && !w.secret && Number.isFinite(w.x1) && n++ < 60) o.push(['w', um(w.x1), um(w.y1), um(w.x2), um(w.y2)]);
    let nt = 0, nw = 0, nr = 0, ng = 0;
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const c = at(i, j), norte = at(i, j - 1) === '0';
      if (c === '1' && norte && !NATU && nt < 50 && (i + j * 3) % 4 === 0 && rndP(i, j, 101) < 0.6) { o.push(['d', um(i + 0.5), um(j + 0.22)]); nt++; continue; }
      if ((c === '1' || c === '2') && norte && nw < 30) {
        if (at(i - 1, j) === '0' && rndP(i, j, 103) < 0.4) { o.push(['i', i, j, 0]); nw++; continue; }
        if (at(i + 1, j) === '0' && rndP(i, j, 105) < 0.4) { o.push(['i', i + 1, j, 1]); nw++; continue; }
      }
      if ((c === '1' || c === '2') && norte && nr < 30 && rndP(i, j, 107) < (NATU ? 0.14 : 0.05)) { o.push(['r', um(i + 0.5), um(j + 0.05), 90, i * 7 + j]); nr++; continue; }
      if (c === '2' && ng < 8 && rndP(i, j, 109) < 0.03) { o.push(['j', um(i + 0.5), um(j + 0.5)]); ng++; }
    }
  }
  /* (lote 421) o desnível da cidade: cada bairro num patamar (o nobre no alto; no Médio e no Forte, o quartel também, e
     a cidade baixa do bairro pobre e da beira d'água), cada prédio inteiro no patamar do bairro dele, e o templo num
     terraço um nível acima. A força vem do "Relevo em pixel" da janela (Automático = Leve). → Int8Array (um por
     quadrado) ou null */
  /* (lote 429) Nos povoados (a vila, a tribo, o porto, o cemitério): cada porta tem a sua trilha até a estrada ou a praça — o
     caminho mais curto a pé, sem passar por casa nem por água, aproveitando as trilhas que já existem —, e a trilha de terra
     que não chega a nada é ligada à mais perto. Na vila, atrás de parte das casas, a horta cercada. */
  function portasAteARua(p, chao, W, H, o, um, faixa, pinta) {
    const LUG = p.ruaP && p.casas ? 'vila' : p.doLugar ? p.doLugar.lugar : p.lugar; const cid = LUG === 'cidade', praia = LUG === 'encontro' && (p.predios || []).some(k => k.w > 0 && !k.soDesenho) && !(p.pintados || []).some(d => d.k === 'passarela' && p.sit === 'palafita'); if (!cid && !praia && !['vila', 'tribo', 'porto', 'cemiterio'].includes(LUG)) return;
    const Q2 = W / p.W, casas = (p.predios || p.casas || []).concat(LUG === 'cemiterio' ? p.salas || [] : []).filter(k => k.w > 0); if (!casas.length) return;
    const NAO = C_('aLVmkI'), VIA = C_(cid ? 'erRpcl' : 'erRpPct'), em = (i, j) => chao[Math.floor((j + 0.5) * Q2) * W + Math.floor((i + 0.5) * Q2)];
    const N = p.W * p.H, tapa = new Uint8Array(N), via = new Uint8Array(N);
    for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) { const v = em(i, j), k = j * p.W + i; if (NAO.has(v)) tapa[k] = 1; if (VIA.has(v) && v !== 116) via[k] = 1; }
    for (const t of o) if (t[0] === 'B' && t[6] > 0) { const L = Math.hypot(t[3] - t[1], t[4] - t[2]) || 1; for (let a = 0; a <= L; a += 0.4) for (let b = -t[6] / 2 + 0.3; b < t[6] / 2; b += 0.4) { const x = t[1] + (t[3] - t[1]) * a / L - (t[4] - t[2]) * b / L, y = t[2] + (t[4] - t[2]) * a / L + (t[3] - t[1]) * b / L, i = Math.floor(x), j = Math.floor(y); if (i >= 0 && j >= 0 && i < p.W && j < p.H) tapa[j * p.W + i] = 0; } }
    for (const q of casas) for (let j = Math.max(0, Math.floor(q.y)); j < Math.min(p.H, Math.ceil(q.y + q.h)); j++) for (let i = Math.max(0, Math.floor(q.x)); i < Math.min(p.W, Math.ceil(q.x + q.w)); i++) { tapa[j * p.W + i] = 2; via[j * p.W + i] = 0; }
    for (const c of p.cercado ? [p.cercado] : []) for (let j = c.y; j < c.y + c.h; j++) for (let i = c.x; i < c.x + c.w; i++) if (i >= 0 && j >= 0 && i < p.W && j < p.H) tapa[j * p.W + i] = 1;
    for (const t of o) if (t[0] === 's') for (let j = Math.floor(t[2]); j < t[2] + t[4]; j++) for (let i = Math.floor(t[1]); i < t[1] + t[3]; i++) if (i >= 0 && j >= 0 && i < p.W && j < p.H) tapa[j * p.W + i] = 1;
    for (const q of cid ? p.quintais || [] : []) if (q.w > 0) for (let j = Math.floor(q.y); j < q.y + q.h; j++) for (let i = Math.floor(q.x); i < q.x + q.w; i++) if (i >= 0 && j >= 0 && i < p.W && j < p.H && em(i, j) !== 114) via[j * p.W + i] = 0;      // (o terreiro de uma casa não é rua)
    if (cid) {      // na cidade, a muralha e os pátios murados não se atravessam (a porta de dentro do pátio tem o caminho dela)
      for (const t of o) if (t[0] === 'W' && Array.isArray(t[3])) { const f = t[3], n2 = f.length / 2; for (let a = 0; a < (t[2] ? n2 : n2 - 1); a++) { const b = (a + 1) % n2, x0 = f[a * 2], y0 = f[a * 2 + 1], x1 = f[b * 2], y1 = f[b * 2 + 1], L = Math.hypot(x1 - x0, y1 - y0) || 1; for (let u = 0; u <= L; u += 0.4) { const i = Math.floor(x0 + (x1 - x0) * u / L), j = Math.floor(y0 + (y1 - y0) * u / L); if (i >= 0 && j >= 0 && i < p.W && j < p.H && !via[j * p.W + i]) tapa[j * p.W + i] = 1; } } }
      for (const q of p.patios || []) if (q.w > 0) for (let j = Math.floor(q.y); j < q.y + q.h; j++) for (let i = Math.floor(q.x); i < q.x + q.w; i++) if (i >= 0 && j >= 0 && i < p.W && j < p.H) { tapa[j * p.W + i] = 2; via[j * p.W + i] = 0; }
    }
    // a rede principal: a mancha de rua que toca a praça (ou o centro); sem ela, a maior
    const comp = new Int32Array(N).fill(-1), tams = [];
    for (let k0 = 0; k0 < N; k0++) { if (!via[k0] || comp[k0] >= 0) continue; const f = [k0]; comp[k0] = tams.length; for (let n = 0; n < f.length; n++) { const k = f[n], x = k % p.W, y = (k / p.W) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= p.W || Y >= p.H) continue; const k2 = Y * p.W + X; if (via[k2] && comp[k2] < 0) { comp[k2] = tams.length; f.push(k2); } } } tams.push(f); }
    if (!tams.length) return;
    let alvo = tams.reduce((m, f, i) => (f.length > tams[m].length ? i : m), 0);
    const c0 = p.praca && p.praca.r ? [p.praca.x, p.praca.y] : null; if (c0) { const k = Math.floor(c0[1]) * p.W + Math.floor(c0[0]); if (comp[k] >= 0) alvo = comp[k]; }
    const rede = new Uint8Array(N); for (const k of tams[alvo]) rede[k] = 1;
    const larg = LUG === 'tribo' ? 0.9 : 1.05, MAXC = praia ? 60 : 26;
    const liga = (si, sj, max) => {      // do ponto até a rede: o caminho mais barato (a trilha que já existe custa menos)
      if (si < 0 || sj < 0 || si >= p.W || sj >= p.H) return false; const s0 = sj * p.W + si; if (rede[s0]) return true; if (tapa[s0] === 2) return false;
      const D = new Float32Array(N).fill(1e9), de = new Int32Array(N).fill(-1), fila = [[0, s0]]; D[s0] = 0; let fim = -1;
      while (fila.length) {
        let mi = 0; for (let n = 1; n < fila.length; n++) if (fila[n][0] < fila[mi][0]) mi = n; const [d, k] = fila.splice(mi, 1)[0]; if (d > D[k]) continue; if (rede[k]) { fim = k; break; } if (d > max) break;
        const x = k % p.W, y = (k / p.W) | 0;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= p.W || Y >= p.H) continue; const k2 = Y * p.W + X; if (tapa[k2] || (a && b && (tapa[y * p.W + X] || tapa[Y * p.W + x]))) continue; const junto = tapa[Math.min(N - 1, k2 + 1)] === 2 || tapa[Math.max(0, k2 - 1)] === 2 || tapa[Math.min(N - 1, k2 + p.W)] === 2 || tapa[Math.max(0, k2 - p.W)] === 2, nd = d + Math.hypot(a, b) * (via[k2] ? 0.35 : junto ? 1.25 : 1); if (nd < D[k2]) { D[k2] = nd; de[k2] = k; fila.push([nd, k2]); } }
      }
      if (fim < 0) return false;
      const pts = []; for (let k = fim; k >= 0; k = de[k]) { pts.push([k % p.W + 0.5, ((k / p.W) | 0) + 0.5]); rede[k] = 1; via[k] = 1; }
      // (as quinas do caminho somem: cada ponto vai para o meio dos vizinhos)
      const sv = pts.map((q, n) => (n && n < pts.length - 1 ? [(pts[n - 1][0] + 2 * q[0] + pts[n + 1][0]) / 4, (pts[n - 1][1] + 2 * q[1] + pts[n + 1][1]) / 4] : q)); if (sv.length > 1) faixa(sv, cid ? 1.3 : larg, cid ? 'r' : 'e'); return true;
    };
    const FORA = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] };
    const portas = [];
    for (const q of casas) {
      let d = q.porta && FORA[q.porta.lado] ? q.porta : null;
      if (!d && LUG === 'cemiterio') { const pt = (p.paredes || []).find(z => z.k === 'door' && Math.min(z.x1, z.x2) >= q.x - 0.1 && Math.max(z.x1, z.x2) <= q.x + q.w + 0.1 && Math.min(z.y1, z.y2) >= q.y - 0.1 && Math.max(z.y1, z.y2) <= q.y + q.h + 0.1); if (pt) d = { x1: pt.x1, y1: pt.y1, x2: pt.x2, y2: pt.y2, lado: pt.y1 === pt.y2 ? (Math.abs(pt.y1 - q.y) < 0.2 ? 'n' : 's') : Math.abs(pt.x1 - q.x) < 0.2 ? 'o' : 'l' }; }
      if (!d) continue; const [fx, fy] = FORA[d.lado], mx = (d.x1 + d.x2) / 2, my = (d.y1 + d.y2) / 2; portas.push([Math.floor(mx + fx * 0.5), Math.floor(my + fy * 0.5), Math.hypot(mx - (c0 ? c0[0] : p.W / 2), my - (c0 ? c0[1] : p.H / 2)), mx, my]);
    }
    portas.sort((a, b) => a[2] - b[2]);
    for (const [i, j] of portas) liga(i, j, MAXC);
    // as trilhas soltas que sobraram: ligadas à rede, a partir do ponto mais perto dela
    for (const f of tams) { if (rede[f[0]] || f.length < 3 || f.length > N / 4) continue; let m = null; for (const k of f) { if (rede[k]) { m = null; break; } let d = 1e9; const x = k % p.W, y = (k / p.W) | 0; for (let r2 = 1; r2 < 9 && d > 1e8; r2++) for (let a = -r2; a <= r2; a++) for (const [X, Y] of [[x + a, y - r2], [x + a, y + r2], [x - r2, y + a], [x + r2, y + a]]) if (X >= 0 && Y >= 0 && X < p.W && Y < p.H && rede[Y * p.W + X]) d = r2; if (d < 1e8 && (!m || d < m[0])) m = [d, x, y]; } if (m) liga(m[1], m[2], 12); }
    if (LUG !== 'vila') return;
    // os quintais que o plano já tem
    for (const q of p.quintais || []) if (q.w > 0) { if (q.k === 'terreiro') { pinta(q.x + 0.2, q.y + 0.2, q.x + q.w - 0.2, q.y + q.h - 0.2, 'e'); continue; } pinta(q.x + 0.25, q.y + 0.25, q.x + q.w - 0.25, q.y + q.h - 0.25, 'F'); o.push(['x', q.x, q.y, q.x + q.w, q.y], ['x', q.x, q.y, q.x, q.y + q.h], ['x', q.x + q.w, q.y, q.x + q.w, q.y + q.h]); p._hortas = (p._hortas || []).concat([[q.x, q.y, q.x + q.w, q.y + q.h]]); for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) tapa[Math.floor(j) * p.W + Math.floor(i)] = 1; }
    // as hortas da vila, atrás das casas
    const GR = C_('g.St'); let nh = 0;
    for (const q of casas) {
      if (nh > 6 || !q.porta || !FORA[q.porta.lado] || (q.tipo && q.tipo !== 'casa') || rndP(q.x, q.y, 133) > 0.62) continue;
      const [fx, fy] = FORA[q.porta.lado], hw = Math.min(5, fx ? q.h : q.w), hd = 3, x0 = fx ? (fx > 0 ? q.x - hd - 1 : q.x + q.w + 1) : q.x + Math.floor((q.w - hw) / 2), y0 = fy ? (fy > 0 ? q.y - hd - 1 : q.y + q.h + 1) : q.y + Math.floor((q.h - hw) / 2), w2 = fx ? hd : hw, h2 = fx ? hw : hd;
      let ok2 = x0 > 1 && y0 > 1 && x0 + w2 < p.W - 1 && y0 + h2 < p.H - 1; for (let j = y0 - 1; j <= y0 + h2 && ok2; j++) for (let i = x0 - 1; i <= x0 + w2; i++) { const k = j * p.W + i; if (k < 0 || k >= N || rede[k] || via[k] || (tapa[k] && !(tapa[k] === 2 && (i < x0 || j < y0 || i >= x0 + w2 || j >= y0 + h2))) || !(GR.has(em(i, j)) || tapa[k] === 2)) { ok2 = false; break; } }
      if (!ok2) continue; nh++;
      pinta(x0 + 0.25, y0 + 0.25, x0 + w2 - 0.25, y0 + h2 - 0.25, 'F'); const c = [[x0, y0], [x0 + w2, y0], [x0 + w2, y0 + h2], [x0, y0 + h2]], abre = fy > 0 ? 2 : fy < 0 ? 0 : fx > 0 ? 1 : 3;
      for (let n = 0; n < 4; n++) if (n !== abre) o.push(['x', c[n][0], c[n][1], c[(n + 1) % 4][0], c[(n + 1) % 4][1]]);
      for (let j = y0; j < y0 + h2; j++) for (let i = x0; i < x0 + w2; i++) tapa[j * p.W + i] = 1;
      p._hortas = (p._hortas || []).concat([[x0, y0, x0 + w2, y0 + h2]]);
    }
  }
  /* (lote 429) O chão da cidade sai do plano, e não da leitura das cores do desenho (a leitura deixava pedaços de rua soltos no
     gramado e manchas de terra sem razão): o pátio do quartel é de terra batida; o cemitério e o jardim do senhor têm o
     caminho do portão até a porta; os quintais viram horta, terreiro ou jardim; em volta das casas do centro, do mercado, do
     porto e do bairro pobre o chão é pisado; e os pátios ganham o muro baixo com o portão. */
  function chaoDaCidade(p, chao, W, H, base, o, um, pinta, poli, faixa) {
    const Q2 = W / p.W, d = p.doLugar || { x: 0, y: 0, w: p.W, h: p.H }, B = base.charCodeAt(0), g = p.bairros.grade, verde = base === 'g' || base === '.';
    for (let j = Math.floor(d.y * Q2); j < (d.y + d.h) * Q2; j++) for (let i = Math.floor(d.x * Q2); i < (d.x + d.w) * Q2; i++) if (i >= 0 && j >= 0 && i < W && j < H) chao[j * W + i] = B;
    const casas = (p.predios || []).filter(k => k.w > 0), PISADO = { c: 0.62, m: 0.66, p: 0.75, o: 0.66, q: 0.45, r: 0.4 };
    const perto = new Uint8Array(p.W * p.H); for (const k of casas) for (let j = Math.max(0, k.y - 3); j < Math.min(p.H, k.y + k.h + 3); j++) for (let i = Math.max(0, k.x - 3); i < Math.min(p.W, k.x + k.w + 3); i++) { const di = Math.max(k.x - i, i - k.x - k.w + 1, 0), dj = Math.max(k.y - j, j - k.y - k.h + 1, 0); perto[j * p.W + i] = Math.max(perto[j * p.W + i], 4 - Math.max(di, dj)); }
    if (verde) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / Q2, y = (j + 0.5) / Q2, k = Math.floor(y) * p.W + Math.floor(x), f = PISADO[g[k]]; if (!f || !perto[k]) continue;
      if (ruidoP(x, y, 3.2, 129) < f * (0.55 + perto[k] * 0.12)) chao[j * W + i] = 116;
    }
    const FORA = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] }, meio = pt => [(pt.x1 + pt.x2) / 2, (pt.y1 + pt.y2) / 2];
    for (const pt of p.patios || []) {
      if (!(pt.w > 0)) continue;
      if (pt.tipo === 'quartel') pinta(pt.x, pt.y, pt.x + pt.w, pt.y + pt.h, 'e'); else pinta(pt.x, pt.y, pt.x + pt.w, pt.y + pt.h, base);
      if (pt.portao && Number.isFinite(pt.portao.x1)) {
        const a = meio(pt.portao), k = casas.find(q => q.tipo === pt.tipo && q.x >= pt.x && q.y >= pt.y && q.x + q.w <= pt.x + pt.w && q.y + q.h <= pt.y + pt.h), f = FORA[pt.portao.lado] || [0, 1];
        if (k && k.porta && pt.tipo !== 'quartel') { const b = meio(k.porta), horiz = f[0] !== 0; faixa(horiz ? [a, [b[0], a[1]], b] : [a, [a[0], b[1]], b], 1.4, 'P'); }
        else if (pt.tipo === 'cemiterio') faixa([a, [a[0] - f[0] * ((f[0] ? pt.w : 0) - 1.2), a[1] - f[1] * ((f[1] ? pt.h : 0) - 1.2)]], 1, 't');
        o.push(['W', pt.tipo === 'cemiterio' ? 0.35 : 0.5, 1, [pt.x, pt.y, pt.x + pt.w, pt.y, pt.x + pt.w, pt.y + pt.h, pt.x, pt.y + pt.h], [[um(a[0]), um(a[1]), 0.9]]]);
      }
      if (pt.lago && pt.lago.w) { const L = pt.lago, pts = []; for (let n = 0; n < 20; n++) { const an = n / 20 * Math.PI * 2; pts.push([L.x + L.w / 2 + Math.cos(an) * L.w / 2, L.y + L.h / 2 + Math.sin(an) * L.h / 2]); } poli(pts, 'a'); }
    }
    for (const q of p.quintais || []) {
      if (q.k === 'horta') { pinta(q.x, q.y, q.x + q.w, q.y + q.h, 'F'); const c = [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]; for (let n = 0; n < 4; n++) if (n !== (Math.round(q.x + q.y) % 4)) o.push(['x', c[n][0], c[n][1], c[(n + 1) % 4][0], c[(n + 1) % 4][1]]); }
      else if (q.k === 'terreiro') { poli([[q.x + 0.5, q.y], [q.x + q.w - 0.4, q.y], [q.x + q.w, q.y + q.h * 0.6], [q.x + q.w - 0.5, q.y + q.h], [q.x, q.y + q.h - 0.2], [q.x, q.y + 0.6]], 'e'); if (rndP(q.x, q.y, 131) < 0.35) o.push(['a', um(q.x + q.w / 2), um(q.y + q.h / 2), q.x * 7 + q.y]); }
      else { const n = q.w >= 3 ? 2 : 1; for (let k = 0; k < n; k++) o.push(['A', um(q.x + 0.2 + k * q.w / n), um(q.y + 0.3), um(q.x + (k + 1) * q.w / n - 0.2), um(q.y + q.h - 0.3), q.x * 7 + q.y + k]); }
    }
    // o mar, a praia de fora do muro e o cais de pedra
    const m = p.mar; if (m && Array.isArray(m.poli)) {
      poli(m.poli, 'a');
      for (const pr of m.praias || []) if (pr.length > 2) poli(pr, 'A');
      if (m.cais && Array.isArray(m.cais.pts)) poli(m.cais.pts, 'c');
    }
  }
  /* (lote 429) a água da cidade: o afluente e o lago; dentro da cidade, a margem do rio é um cais de pedra dos dois lados (a
     beira de grama roída ficava ao lado da rua); os molhes e as pranchas do porto */
  function aguaDaCidade(p, o, um, poli, faixa) {
    if (p.afluente && Array.isArray(p.afluente.pts)) faixa(p.afluente.pts, p.afluente.hw * 2, 'a');
    if (Array.isArray(p.lago) && p.lago.length > 2) poli(p.lago, 'a');
    const dentro = (x, y) => { const r = p.ring; if (!Array.isArray(r) || r.length < 3) return false; let d = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const [xa, ya] = r[a], [xb, yb] = r[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } return d; };
    const ruaM = (p.ruas || []).filter(q => q.margem), junto = (x, y) => ruaM.some(q => q.pts.some(z => Math.hypot(z[0] - x, z[1] - y) < 3.2));
    const naAgua = (R0, x, y) => [p.rio, p.afluente].some(R => R && R !== R0 && R.pts.some(z => Math.hypot(z[0] - x, z[1] - y) < R.hw)) || (p.mar && Array.isArray(p.mar.poli) && (() => { const m = p.mar; return m.lado === 's' ? y > m.b : m.lado === 'n' ? y < m.b : m.lado === 'l' ? x > m.b : x < m.b; })());
    for (const R of [p.rio, p.afluente]) if (R && Array.isArray(R.pts) && R.pts.length > 3) for (const l of [-1, 1]) {
      let ped = []; const fecha = () => { if (ped.length > 3) faixa(ped, 0.3, 'a');      // (a água vai até embaixo da pedra)
        if (ped.length > 3) o.push(['cm', um(ped[0][0]), um(ped[0][1]), 0.55, [].concat(...ped.map(q => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100])), -l]); ped = []; };
      for (let i = 0; i < R.pts.length; i++) {
        const a = R.pts[Math.max(0, i - 2)], b = R.pts[Math.min(R.pts.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = R.pts[i][0] - (b[1] - a[1]) / L * (R.hw + 0.12) * l, y = R.pts[i][1] + (b[0] - a[0]) / L * (R.hw + 0.12) * l;
        if ((dentro(x, y) || junto(x, y)) && !naAgua(R, x, y)) ped.push([x, y]); else fecha();
      }
      fecha();
    }
    // as comportas: onde a água cruza a muralha
    if (p.muralha && Array.isArray(p.ring)) for (const R of [p.rio, p.afluente]) if (R && Array.isArray(R.pts)) for (let i = 0; i + 1 < R.pts.length; i++) for (let n = 0; n < p.ring.length; n++) {
      const ab = p.mar && Number.isInteger(p.mar.aberto) ? p.mar.aberto : Number.isInteger(p.aberto) ? p.aberto : -1; if (n === ab) continue;
      const a = R.pts[i], b = R.pts[i + 1], c = p.ring[n], d = p.ring[(n + 1) % p.ring.length], r1 = [b[0] - a[0], b[1] - a[1]], s1 = [d[0] - c[0], d[1] - c[1]], den = r1[0] * s1[1] - r1[1] * s1[0]; if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * s1[1] - (c[1] - a[1]) * s1[0]) / den, u = ((c[0] - a[0]) * r1[1] - (c[1] - a[1]) * r1[0]) / den; if (t < 0 || t >= 1 || u < 0 || u > 1) continue;
      const L = Math.hypot(s1[0], s1[1]) || 1, sen = Math.max(0.5, Math.abs(den) / (Math.hypot(r1[0], r1[1]) * L)); o.push(['cp', um(a[0] + r1[0] * t), um(a[1] + r1[1] * t), Math.round(Math.atan2(s1[1], s1[0]) * 180 / Math.PI), um(R.hw * 2 / sen + 0.5)]);
    }
    const m = p.mar; if (!m) return;
    if (m.cais && Array.isArray(m.cais.pts)) { poli(m.cais.pts, 'c'); if (p.rio && p.rio.hw) faixa(p.rio.pts, p.rio.hw * 2 + 0.4, 'a'); }
    if (m.cais && Array.isArray(m.cais.a)) o.push(['cm', um(m.cais.a[0]), um(m.cais.a[1]), 0.6, [m.cais.a[0], m.cais.a[1], m.cais.b[0], m.cais.b[1]], 0]);
    for (const q of m.molhes || []) if (q.w > 0) { const h2 = q.w >= q.h; o.push(h2 ? ['B', um(q.x), um(q.y + q.h / 2), um(q.x + q.w), um(q.y + q.h / 2), 'pedra', um(q.h)] : ['B', um(q.x + q.w / 2), um(q.y), um(q.x + q.w / 2), um(q.y + q.h), 'pedra', um(q.w)]); }
    for (const q of m.pranchas || []) o.push(['B', um(q.x), um(q.y1), um(q.x), um(q.y2), 'madeira', 0.9]);
    for (const b of m.barcos || []) o.push(['v', um(b.x), um(b.y), um(Math.min(3.4, b.L || 2.6))]);
  }
  function terracosCidade(p, chao, W) {
    const g = p.bairros && p.bairros.grade; if (typeof g !== 'string' || g.length !== p.W * p.H || (p.predios || []).length < 6) return null;
    const f = (typeof App !== 'undefined' && App.opt && App.opt.genAlturas) || 'auto'; if (f === 'nenhum') return null;
    const NIV = f === 'forte' ? { n: 2, q: 1, p: -1, r: -1, o: -1 } : f === 'medio' ? { n: 1, q: 1, p: -1 } : {};      // (lote 429) no automático, só o templo e a casa do senhor ficam no alto (o muro atravessava as ruas e o gramado sem razão)
    const L = { centro: 'c', nobres: 'n', mercado: 'm', pobres: 'p', quartel: 'q', rio: 'r', porto: 'o' }, A = new Int8Array(p.W * p.H);
    for (let k = 0; k < A.length; k++) A[k] = NIV[g[k]] || 0;
    const enche = (x0, y0, x1, y1, v) => { for (let j = Math.max(0, Math.floor(y0)); j < Math.min(p.H, Math.ceil(y1)); j++) for (let i = Math.max(0, Math.floor(x0)); i < Math.min(p.W, Math.ceil(x1)); i++) A[j * p.W + i] = v; };
    for (const k of p.predios) if (k.w > 0 && k.h > 0 && !['templo', 'senhor', 'quartel'].includes(k.tipo)) enche(k.x, k.y, k.x + k.w, k.y + k.h, NIV[L[k.bairro]] || 0);
    // (lote 422) os prédios altos (o templo, a casa do senhor, o quartel) num terraço um nível acima, com a escada na porta
    for (const k of p.predios) if (['templo', 'senhor', 'quartel'].includes(k.tipo) && k.w > 0) { const b = NIV[L[k.bairro] || 'c'] || 0; const pt = k.tipo === 'senhor' && (p.patios || []).find(q => q.tipo === 'senhor'); if (f === 'auto' && k.tipo === 'quartel') continue; if (pt) enche(pt.x, pt.y, pt.x + pt.w, pt.y + pt.h, Math.min(3, b + 1)); else enche(k.x - 1, k.y - 1, k.x + k.w + 1, k.y + k.h + 1, Math.min(3, b + 1)); }
    /* (lote 422) a rua fica inteira num patamar: cada quadrado de rua pega a altura da maioria das ruas em volta (a rua
       que corre ao longo da divisa fica de um lado só, com o muro na beira dela), e a troca de nível cai onde a rua
       entra no outro bairro, atravessada — é ali que a escada nasce */
    if (chao && W) {
      const Qc = W / p.W, RUA = C_('rRetP'), rua = new Uint8Array(p.W * p.H);
      for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) { let n = 0; for (let b = 0; b < Qc; b++) for (let a = 0; a < Qc; a++) if (RUA.has(chao[(j * Qc + b) * W + i * Qc + a])) n++; if (n * 2 >= Qc * Qc) rua[j * p.W + i] = 1; }
      const fixo = new Uint8Array(p.W * p.H);
      for (const k of p.predios) if (k.w > 0) for (let j = Math.max(0, k.y - (['templo', 'senhor', 'quartel'].includes(k.tipo) ? 1 : 0)); j < Math.min(p.H, k.y + k.h + 1); j++) for (let i = Math.max(0, k.x - 1); i < Math.min(p.W, k.x + k.w + 1); i++) if (['templo', 'senhor', 'quartel'].includes(k.tipo)) fixo[j * p.W + i] = 1;
      for (let it = 0; it < 4; it++) {
        const B = A.slice();
        for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) {
          const k = j * p.W + i; if (!rua[k] || fixo[k]) continue;
          const conta = new Map(); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= p.W || y >= p.H || !rua[y * p.W + x]) continue; conta.set(B[y * p.W + x], (conta.get(B[y * p.W + x]) || 0) + 1); }
          let m = B[k], n = 0; for (const [v, c] of conta) if (c > n || (c === n && v === B[k])) { n = c; m = v; } A[k] = m;
        }
      }
    }
    return A.some(v => v) ? A : null;
  }
  /* (lote 421) a cara de cada bairro:
     · o templo: a escadaria na porta (ele fica num terraço) e as estátuas dos lados;
     · o porto: os guindastes e as caixas na beira do cais;
     · o bairro pobre: a lama nas ruas de terra, os varais e o lixo;
     · o bairro nobre: os jardins (canteiros e chafarizes) em volta dos casarões e os postes de luz nas ruas;
     · o comércio: a placa pendurada na porta das lojas, tavernas, ferrarias e armazéns;
     · o quartel: os bonecos de treino, os alvos e o cavalete das armas no pátio, e a prisão (as celas e o pátio);
     · a luz vermelha: em volta de uma taverna (do porto, ou do bairro pobre), as lanternas vermelhas e as bandeirolas. */
  /* (lote 428) A arrumação final das peças da cidade: nenhuma em cima da outra. A ordem de quem manda: as casas, as pontes, a
     água, a fonte e a estátua, a barraca, o poço, a prisão; depois a carroça, as caixas, os bancos, os canteiros e as
     lanternas. Quem encosta em alguém que manda mais sai do mapa. E o varal que cruza uma barraca, uma ponte ou outra
     casa sai também. */
  function arrumaPecas(p, o, matEm) {
    const casas = o.filter(t => t[0] === 'h' || t[0] === 'b'); if (casas.length < 6) return;
    const RET = t => {
      switch (t[0]) {
        case 'b': case 'X': case 'A': case 'q': return [Math.min(t[1], t[3]), Math.min(t[2], t[4]), Math.max(t[1], t[3]), Math.max(t[2], t[4])];
        case 'E': return t[6] === 'fixa' ? [Math.min(t[1], t[3]), Math.min(t[2], t[4]), Math.max(t[1], t[3]), Math.max(t[2], t[4])] : null;
        case 'h': { const v = t[3] % 180 !== 0, a = (v ? t[4] : t[5]) / 2, b = (v ? t[5] : t[4]) / 2; return [t[1] - a, t[2] - b, t[1] + a, t[2] + b]; }
        case 's': return [t[1], t[2], t[1] + t[3], t[2] + t[4]];
        case 'k': { const v = Math.abs((t[3] || 0) % 180) > 45 && Math.abs((t[3] || 0) % 180) < 135, a = v ? 0.6 : 1.5, b = v ? 1.5 : 0.6; return [t[1] - a, t[2] - b, t[1] + a, t[2] + b]; }
        case 'f': case 'e': case 'p': case 'o': { const r = t[3] || 0.6; return [t[1] - r, t[2] - r, t[1] + r, t[2] + r]; }
        case 'a': return [t[1] - 0.8, t[2] - 0.7, t[1] + 0.8, t[2] + 0.7];
        case 'Q': return t[3] === 90 ? [t[1] - 0.3, t[2] - 0.5, t[1] + 0.3, t[2] + 0.5] : [t[1] - 0.5, t[2] - 0.3, t[1] + 0.5, t[2] + 0.3];
        case 'g': return [t[1] - 1, t[2] - 1, t[1] + 1, t[2] + 1];
        case 'V': return [t[1] - 0.9, t[2] - 0.9, t[1] + 0.9, t[2] + 0.9];
        case 'F': return [t[1] - 0.4, t[2] - 0.4, t[1] + 0.4, t[2] + 0.4];
        case 'n': case 'y': return [t[1] - 0.25, t[2] - 0.25, t[1] + 0.25, t[2] + 0.25];
      }
      return null;
    };
    const bate = (a, b, m) => a[0] < b[2] - m && a[2] > b[0] + m && a[1] < b[3] - m && a[3] > b[1] + m;
    const pontes = o.filter(t => t[0] === 'B' && t[6] > 0), naPonte = (x, y, f) => pontes.some(t => { const L = Math.hypot(t[3] - t[1], t[4] - t[2]) || 1, ux = (t[3] - t[1]) / L, uy = (t[4] - t[2]) / L, a = (x - t[1]) * ux + (y - t[2]) * uy, b = -(x - t[1]) * uy + (y - t[2]) * ux; return a > -f && a < L + f && Math.abs(b) < t[6] / 2 + f; });
    const AGUA = C_('abmIL'), pontos = r => { const s = []; for (let y = r[1]; y <= r[3] + 0.01; y += Math.max(0.3, (r[3] - r[1]) / 3)) for (let x = r[0]; x <= r[2] + 0.01; x += Math.max(0.3, (r[2] - r[0]) / 3)) s.push([x, y]); return s; };
    const MANDA = ['h', 'b', 'q', 'o', 'E', 'f', 'e', 'g', 's', 'X', 'p', 'V', 'k', 'a', 'F', 'Q', 'A', 'y', 'n'], FIXO = new Set(['h', 'b', 'q', 'o', 'E', 'f', 'g', 's', 'X']), SECO = new Set(['s', 'p', 'k', 'a', 'Q', 'A', 'e', 'F', 'X', 'n', 'y']);
    const feitos = [], sai = new Set();
    for (const t of o.map((t, i) => [MANDA.indexOf(t[0]), i, t]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2])) {
      const r = RET(t); if (!r) continue;
      if (!FIXO.has(t[0]) || t[0] === 's') {
        const m = t[0] === 'n' || t[0] === 'y' ? 0.12 : 0.1, pts = pontos(r);
        if (feitos.some(q => bate(r, q, m)) || (SECO.has(t[0]) && pts.some(([x, y]) => AGUA.has(matEm(x, y)) || naPonte(x, y, 0.3)))) { sai.add(t); continue; }
      }
      feitos.push(r);
    }
    const barreira = o.filter(t => ['s', 'k', 'f', 'e', 'X'].includes(t[0]) && !sai.has(t)).map(RET), rc = casas.map(c => [c, RET(c)]);
    for (const t of o) if (t[0] === 'l') {
      const L = Math.hypot(t[3] - t[1], t[4] - t[2]); if (L < 1) { sai.add(t); continue; }
      const meio = []; for (let a = 0.3; a < L - 0.2; a += 0.3) meio.push([t[1] + (t[3] - t[1]) * a / L, t[2] + (t[4] - t[2]) * a / L]);
      const den = (x, y, r) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
      if (meio.some(([x, y]) => barreira.some(r => den(x, y, r)) || naPonte(x, y, 0))) { sai.add(t); continue; }
      const cruza = new Set(); for (const [x, y] of meio) rc.forEach(([, r], i) => { if (den(x, y, r)) cruza.add(i); }); if (cruza.size > 2) { sai.add(t); continue; }
      // de casa a casa: as pontas vêm para a beira das paredes (os postes não ficam no meio do telhado)
      if (cruza.size) { const fora = meio.filter(([x, y]) => !rc.some(([, r]) => den(x, y, r))); if (fora.length < 4) { sai.add(t); continue; } const a = fora[0], b = fora[fora.length - 1], um = v => Math.round(v * 10) / 10; t[1] = um(a[0]); t[2] = um(a[1]); t[3] = um(b[0]); t[4] = um(b[1]); }
    }
    const vL = new Set(); for (const t of o) if (t[0] === 'l') { const k = [[t[1], t[2]].join(), [t[3], t[4]].join()].sort().join('|'); if (vL.has(k)) sai.add(t); vL.add(k); }
    if (sai.size) { const fica = o.filter(t => !sai.has(t)); o.length = 0; for (const t of fica) o.push(t); }
  }
  function bairrosCidade(p, chao, W, H, o, um, matEm) {
    const preds = p.predios || []; if (preds.length < 6 || p.estilo === 'magitec') return;
    const g = p.bairros && typeof p.bairros.grade === 'string' && p.bairros.grade.length === p.W * p.H ? p.bairros.grade : null;
    const bairroEm = (x, y) => { if (!g) return ''; const i = Math.floor(x), j = Math.floor(y); return i >= 0 && j >= 0 && i < p.W && j < p.H ? g[j * p.W + i] : ''; };
    const casas = o.filter(t => t[0] === 'h' || t[0] === 'b'), Q2 = W / p.W, AGUA = C_('abmIL');
    const dentroCasa = (x, y, m) => casas.some(c => c[0] === 'b' ? x > c[1] - m && x < c[3] + m && y > c[2] - m && y < c[4] + m : Math.hypot(x - c[1], y - c[2]) < Math.max(c[4], c[5]) / 2 + m);
    const ocup = o.filter(t => 'fesCqakpgnyQAOVFXl'.includes(t[0])).map(t => [t[1], t[2], t[0] === 'f' ? (t[3] || 1) + 0.4 : 0.7]);
    const livre = (x, y, r) => x > 1 && y > 1 && x < p.W - 1 && y < p.H - 1 && !AGUA.has(matEm(x, y)) && !dentroCasa(x, y, r) && !ocup.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r);
    const poe = (t, x, y, r) => { o.push(t); ocup.push([x, y, r]); };
    const FORA = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] };
    const portaDe = k => (k.porta && Number.isFinite(k.porta.x1) ? { x: (k.porta.x1 + k.porta.x2) / 2, y: (k.porta.y1 + k.porta.y2) / 2, f: FORA[k.porta.lado] || [0, 1] } : null);
    // 1) o templo: a escadaria e as estátuas
    for (const k of preds.filter(k => ['templo', 'senhor', 'quartel'].includes(k.tipo))) {
      const d = portaDe(k); if (!d) continue; const [fx, fy] = d.f, horiz = fx === 0, tpl = k.tipo === 'templo';
      const hw = tpl ? 1.6 : 1.1, r = horiz ? [d.x - hw, fy > 0 ? d.y + 0.35 : d.y - 1.55, d.x + hw, fy > 0 ? d.y + 1.8 : d.y - 0.3] : [fx > 0 ? d.x + 0.35 : d.x - 1.6, d.y - hw, fx > 0 ? d.x + 1.6 : d.x - 0.35, d.y + hw];
      o.push(['E', um(r[0]), um(r[1]), um(r[2]), um(r[3]), horiz ? 'h' : 'v', 'fixa', fy > 0 ? 'n' : fy < 0 ? 's' : fx > 0 ? 'o' : 'l']);
      if (tpl) for (const s2 of [-1, 1]) { const x = horiz ? d.x + s2 * 2.3 : d.x + fx * 0.8, y = horiz ? d.y + fy * 0.8 : d.y + s2 * 2.3; if (livre(x, y, 0.3)) poe(['e', um(x), um(y), 0.7, 0], x, y, 0.6); }
    }
    // 2) o porto: os guindastes e as caixas na beira do cais
    if (g && g.includes('o')) {
      let nG = 0, nC = 0;
      for (let j = 1; j < p.H - 1; j++) for (let i = 1; i < p.W - 1; i++) {
        if (g[j * p.W + i] !== 'o') continue; const x = i + 0.5, y = j + 0.5; if (AGUA.has(matEm(x, y))) continue;
        let dir = null; for (const [a, b, ang] of [[0, 1, 90], [0, -1, 270], [1, 0, 0], [-1, 0, 180]]) if (AGUA.has(matEm(x + a * 1.3, y + b * 1.3))) { dir = ang; break; }
        if (dir == null) continue;
        if (nG < 3 && rndP(i, j, 81) < 0.1 && livre(x, y, 1.4)) { poe(['V', um(x), um(y), dir], x, y, 3); nG++; }
        else if (nC < 14 && rndP(i, j, 83) < 0.2 && livre(x, y, 0.7)) { poe(['a', um(x), um(y), i * 7 + j], x, y, 0.9); nC++; }
      }
    }
    // 3) o bairro pobre: a lama, os varais e o lixo
    if (g && g.includes('p')) {
      // as ruas de bairro viram becos de terra com poças de lama
      const vL = 108, vE = 101, BECO = C_('ret');
      for (let jj = 0; jj < H; jj++) for (let ii = 0; ii < W; ii++) {
        const k = jj * W + ii; if (bairroEm((ii + 0.5) / Q2, (jj + 0.5) / Q2) !== 'p') continue; const v = chao[k];
        if (BECO.has(v)) chao[k] = ruidoP(ii, jj, 5, 91) > 0.68 ? vL : vE;
      }
      const peq = casas.filter(c => c[0] === 'h' && bairroEm(c[1], c[2]) === 'p'); let nv = 0, nx = 0;
      for (const a of peq) {
        if (nv < 8 && rndP(a[1], a[2], 93) < 0.4) { const b = peq.find(q => q !== a && Math.hypot(q[1] - a[1], q[2] - a[2]) > 2.5 && Math.hypot(q[1] - a[1], q[2] - a[2]) < 5.5); if (b) { o.push(['l', um(a[1]), um(a[2]), um(b[1]), um(b[2])]); nv++; } }
        if (nx < 10 && rndP(a[1], a[2], 95) < 0.3) { const x = a[1] + a[4] / 2 + 0.6, y = a[2] + 0.3; if (livre(x, y, 0.6)) { poe(['a', um(x), um(y), Math.round(x * 13 + y)], x, y, 0.8); nx++; } }
      }
    }
    // 4) o bairro nobre: os jardins e os postes
    { let nj = 0;
      for (const k of preds) {
        if (k.bairro !== 'nobres' || k.tipo === 'senhor' || !(k.w > 0) || nj > 40) continue;
        const cx = k.x + k.w / 2, cy = k.y + k.h / 2, R = Math.max(k.w, k.h) / 2 + 1.3; let feitos = 0;
        for (let t = 0; t < 8 && feitos < 2; t++) {
          const an = (t / 8 + rndP(cx, cy, 97)) * Math.PI * 2, x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R;
          if (!C_('g.S').has(matEm(x, y)) || !livre(x, y, 0.8)) continue;
          if (feitos === 1 && rndP(x, y, 99) < 0.5) poe(['f', um(x), um(y), 0.5, 1], x, y, 1.1); else poe(['A', um(x - 0.7), um(y - 0.4), um(x + 0.7), um(y + 0.4), Math.round(x * 7 + y)], x, y, 0.9);
          feitos++; nj++;
        }
      }
      if (g && g.includes('n')) { let np = 0; aoLongo(p, 5, (x, y, nx, ny, r) => { if (np > 24 || bairroEm(x, y) !== 'n') return; const s0 = rndP(x, y, 57) < 0.5 ? 1 : -1, lx = x + nx * s0 * ((r.hw || 1) + 0.35), ly = y + ny * s0 * ((r.hw || 1) + 0.35); if (livre(lx, ly, 0.4)) { poe(['y', um(lx), um(ly)], lx, ly, 0.5); np++; } }); }
    }
    // 5) o comércio: as placas
    { let ns = 0;
      for (const k of preds) {
        if (!['loja', 'taverna', 'ferraria', 'armazem'].includes(k.tipo) || ns > 90) continue;
        const d = portaDe(k); if (!d) continue; const [fx, fy] = d.f, x = d.x + (fx === 0 ? 0.95 : fx * 0.35), y = d.y + (fy === 0 ? 0.95 : fy * 0.35);
        o.push(['S', um(x), um(y), k.tipo]); ns++;
      }
    }
    // 6) o quartel: o pátio de treino e a prisão
    const pq = (p.patios || []).find(t => t.tipo === 'quartel');
    if (pq) {
      let n = 0;
      for (let j = pq.y + 1; j < pq.y + pq.h - 1 && n < 7; j += 1.5) for (let i = pq.x + 1; i < pq.x + pq.w - 1 && n < 7; i += 1.5) {
        const x = i + 0.5, y = j + 0.5; if (!livre(x, y, 0.5) || rndP(x, y, 61) > 0.45) continue;
        poe(['F', um(x), um(y), n % 4 === 3 ? 'alvo' : n === 5 ? 'armas' : 'boneco'], x, y, 0.8); n++;
      }
    }
    // a prisão: no quartel; sem lugar lá, no bairro pobre, no porto ou no mercado (num pedaço livre, fora das ruas e dos muros)
    if (g) {
      const RUA = C_('rReRPmcW'), PW_ = 3.5, PH_ = 2.5, cercados = (p.patios || []).filter(t => t.w > 0 && t.tipo !== 'quartel').concat(p.largo && p.largo.w ? [p.largo] : []);
      const cabe = (x0, y0, b) => { if (cercados.some(t => x0 < t.x + t.w + 0.4 && x0 + PW_ > t.x - 0.4 && y0 < t.y + t.h + 0.4 && y0 + PH_ > t.y - 0.4)) return false; for (let y = y0; y <= y0 + PH_; y += 0.5) for (let x = x0; x <= x0 + PW_; x += 0.5) { if (bairroEm(x, y) !== b || !livre(x, y, 0.1) || RUA.has(matEm(x, y))) return false; } return true; };
      let feito = false;
      for (const b of ['q', 'p', 'o', 'm', 'n']) for (let j = 2; j < p.H - 4 && !feito; j++) for (let i = 2; i < p.W - 5 && !feito; i++) if (g[j * p.W + i] === b && cabe(i, j, b)) { o.push(['X', i, j, i + PW_, j + PH_]); for (let y = j; y <= j + PH_; y++) for (let x = i; x <= i + PW_; x++) ocup.push([x, y, 0.6]); feito = true; p.prisaoPx = { x: i, y: j, w: PW_, h: PH_ }; }
    }
    // 7) a luz vermelha
    const tv = preds.find(k => k.tipo === 'taverna' && k.bairro === 'porto') || preds.find(k => k.tipo === 'taverna' && k.bairro === 'pobres') || preds.find(k => k.tipo === 'taverna');
    if (tv) {
      const cx = tv.x + tv.w / 2, cy = tv.y + tv.h / 2, R = 7;
      for (const t of o) if (t[0] === 'n' && Math.hypot(t[1] - cx, t[2] - cy) < R) t[3] = 'v';
      let nl = 0; aoLongo(p, 2.5, (x, y, nx, ny, r) => { if (nl > 16 || Math.hypot(x - cx, y - cy) > R) return; const s0 = nl % 2 ? 1 : -1, lx = x + nx * s0 * ((r.hw || 1) + 0.3), ly = y + ny * s0 * ((r.hw || 1) + 0.3); if (livre(lx, ly, 0.3)) { poe(['n', um(lx), um(ly), 'v'], lx, ly, 0.4); nl++; } });
      const d = portaDe(tv); if (d) { const [fx, fy] = d.f, mx = d.x + fx * 1.6, my = d.y + fy * 1.6; o.push(fx === 0 ? ['l', um(mx - 2.4), um(my), um(mx + 2.4), um(my), 'v'] : ['l', um(mx), um(my - 2.4), um(mx), um(my + 2.4), 'v']); }
      let ns = 0; for (const k of preds) if (ns < 3 && k !== tv && k.tipo === 'casa' && Math.hypot(k.x + k.w / 2 - cx, k.y + k.h / 2 - cy) < R) { const d2 = portaDe(k); if (d2) { o.push(['S', um(d2.x + (d2.f[0] === 0 ? 0.95 : d2.f[0] * 0.35)), um(d2.y + (d2.f[1] === 0 ? 0.95 : d2.f[1] * 0.35)), 'vermelha']); ns++; } }
      p.luzVermelha = { x: cx, y: cy };
    }
  }
  /* (lote 423) os bichos que o gerador põe (enfeites, não tokens): na cidade, os cachorros na rua, os gatos, as
     galinhas e os porcos do bairro pobre e os cavalos do quartel e da taverna; na vila e na tribo, os bichos de quintal;
     na natureza, os de cada bioma (as ovelhas no campo, as cabras na montanha, os lobos na floresta e na neve…); na
     masmorra, os ratos gigantes, os morcegos, as aranhas, os slimes e, nas cavernas, os cogumelos andantes */
  function bichosNoPlano(p, chao, W, H, o, um, matEm, tipoArena) {
    if (tipoArena) return;
    /* (lote 431) poucos bichos, e nunca dentro de casa, de barraca nem de cômodo: além do telhado, contam a planta de cada prédio
       (a casa aberta não tem telhado no plano), as salas, as tendas, os objetos grandes e o piso de dentro */
    const RUIM = C_(p.lugar === 'masmorra' ? 'abmILkKVx_W' : 'abmILkKVx_WwXHDC'), casas = o.filter(t => t[0] === 'h' || t[0] === 'b' || t[0] === 'X');
    const fechados = [].concat(p.lugar === 'masmorra' ? [] : (p.salas || []), p.predios || [], p.casas || [], p.barracas || []).filter(k => k && k.w > 0 && k.h > 0).map(k => [k.x, k.y, k.x + k.w, k.y + k.h])
      .concat(o.filter(t => t[0] === 'Y').map(t => [t[1] - t[3] / 2, t[2] - t[4] / 2, t[1] + t[3] / 2, t[2] + t[4] / 2]), o.filter(t => t[0] === 'c').map(t => [t[1] - t[3], t[2] - t[3], t[1] + t[3], t[2] + t[3]]),
        (p.pintados || []).filter(d => /^(tenda|carroca|moradia)$/.test(d.k) && d.x != null).map(d => [d.x - 1.3, d.y - 1.3, d.x + 1.3, d.y + 1.3]),
        (p.objetos || []).filter(d => d.x != null).map(d => { const z = d.s || (Props.P[d.id] && Props.P[d.id].size) || 1; return [d.x, d.y, d.x + z, d.y + z]; }));
    const FOLGA = p.lugar === 'masmorra' ? 0.2 : 0.8, coberto = (x, y) => fechados.some(q => x > q[0] - FOLGA && x < q[2] + FOLGA && y > q[1] - FOLGA && y < q[3] + FOLGA);
    const dentroCasa = (x, y) => casas.some(c => c[0] === 'h' ? Math.hypot(x - c[1], y - c[2]) < Math.max(c[4], c[5]) / 2 + 0.7 : x > c[1] - 0.7 && x < c[3] + 0.7 && y > c[2] - 0.7 && y < c[4] + 0.7);
    const ocup = [];
    const livre = (x, y) => x > 0.8 && y > 0.8 && x < p.W - 0.8 && y < p.H - 0.8 && !RUIM.has(matEm(x, y)) && !dentroCasa(x, y) && !coberto(x, y) && !ocup.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.9);
    let semente = (p.seed || 1) * 7 + 3;
    const sorte = () => rndP(semente++, 31, 423);
    const poe = (esp, x, y) => { if (!livre(x, y)) return false; o.push(['bicho', um(x), um(y), esp, Math.floor(sorte() * 4), Math.floor(sorte() * 5)]); ocup.push([x, y]); return true; };
    // n bichos da espécie, em volta de (x, y) num raio r (ou no mapa todo, onde o teste aceitar)
    const bando = (esp, n, x0, y0, r, ok) => { let feitos = 0; for (let t = 0; t < n * 30 && feitos < n; t++) { const x = x0 != null ? x0 + (sorte() - 0.5) * 2 * r : 1 + sorte() * (p.W - 2), y = y0 != null ? y0 + (sorte() - 0.5) * 2 * r : 1 + sorte() * (p.H - 2); if (ok && !ok(x, y)) continue; if (poe(esp, x, y)) feitos++; } return feitos; };
    const em = s => { const set = C_(s); return (x, y) => set.has(matEm(x, y)); };
    if (p.lugar === 'masmorra') {
      if (typeof p.grade !== 'string') return;
      const chaoM = (x, y) => '125'.includes(p.grade[Math.floor(y) * p.W + Math.floor(x)] || '0');
      const cav = ['caverna', 'fungos', 'mina', 'covil', 'colmeia'].includes(p.tipo);
      // (um tipo só, um ou dois; numa masmorra em cada três, nenhum)
      if (sorte() < 0.33) return;
      const e = ['rato', 'morcego', 'aranha', 'slime'].concat(cav ? ['cogumelo'] : []);
      bando(e[Math.floor(sorte() * e.length)], 1 + Math.floor(sorte() * 2), null, null, 0, chaoM);
      return;
    }
    const preds = p.predios || p.casas || [];
    if (p.bairros && preds.length >= 6) {      // a cidade
      bando('cachorro', 1, null, null, 0, em('rRe'));
      if (sorte() < 0.5) bando('gato', 1, null, null, 0, em('pP'));
      const tv = preds.find(k => k.tipo === 'taverna'); if (tv && tv.porta && sorte() < 0.5) { const d = tv.porta; bando('cavalo', 1, (d.x1 + d.x2) / 2 + 1.5, (d.y1 + d.y2) / 2 + 1.5, 1.5); }
      return;
    }
    if (preds.length) {      // a vila, a tribo, o povoado
      const k0 = preds[Math.floor(sorte() * preds.length)], cx = k0.x + (k0.w || 1) / 2, cy = k0.y + (k0.h || 1) / 2;
      if (sorte() < 0.6) bando('galinha', 2, cx, cy, 4);
      const q = sorte();      // e mais um tipo só
      if (q < 0.25) bando('cachorro', 1, cx, cy, 6); else if (q < 0.45) bando('porco', 1, cx + 3, cy + 2, 4); else if (q < 0.6) bando('ovelha', 2, cx + 6, cy - 4, 3, em('g.S')); else if (q < 0.7) bando('vaca', 1, cx - 5, cy + 4, 3, em('g.S')); else if (q < 0.8) bando('cavalo', 1, cx - 5, cy - 4, 3, em('g.Ste'));
      return;
    }
    // a natureza: os bichos do bioma (em bando, num ponto do mapa)
    const pal = p.pal || p.terreno || '';
    const ponto = () => [2 + sorte() * (p.W - 4), 2 + sorte() * (p.H - 4)];
    const GR = em('g.SFj');
    const um1 = (esp, n, ch, raio, ok) => { if (sorte() < ch) { const [x, y] = ponto(); bando(esp, n, x, y, raio, ok); } };
    if (pal === 'campo' || pal === 'costa' || pal === 'estrada') { const q = sorte(); um1(q < 0.6 ? 'ovelha' : q < 0.8 ? 'vaca' : 'cavalo', q < 0.6 ? 2 + Math.floor(sorte() * 2) : 1, 0.6, 3, GR); }
    else if (pal === 'floresta' || pal === 'selva') um1(sorte() < 0.7 ? 'lobo' : 'cogumelo', 1, 0.3, 2.5);
    else if (pal === 'montanha' || pal === 'rocha') um1('cabra', 1 + Math.floor(sorte() * 2), 0.5, 3);
    else if (pal === 'savana') um1('cabra', 1, 0.3, 3);
    else if (pal === 'neve' || pal === 'tundra') um1('lobo', 1, 0.35, 3);
    else if (pal === 'pantano' || pal === 'enxofre') um1('slime', 1, 0.35, 3);
    else if (pal === 'corrompida') um1('aranha', 1, 0.4, 3);
    else if (pal === 'cristal') um1('slime', 1, 0.3, 3);
  }
  /* (lote 423) as peças de cada bioma, pelo chão de cada quadrado (na natureza aberta: sem casas) */
  function floraBioma(p, chao, W, H, o, um, matEm) {
    if ((p.predios || p.casas || []).length > 3 || p.lugar === 'masmorra') return;
    const pal = p.pal || p.terreno || '', ocup = o.filter(t => t[0] === 'T' || t[0] === 'R').map(t => [t[1], t[2]]);
    const AG = C_('abIL'), perto = (x, y, s, r) => { const st = C_(s); for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2; if (st.has(matEm(x + Math.cos(an) * r, y + Math.sin(an) * r))) return true; } return false; };
    let n = 0;
    for (let j = 1; j < p.H - 1; j++) for (let i = 1; i < p.W - 1; i++) {
      if (n > 260) return;
      const x = i + 0.2 + rndP(i, j, 501) * 0.6, y = j + 0.2 + rndP(i, j, 503) * 0.6, v = matEm(x, y), h = rndP(i, j, 505);
      if (AG.has(v) || ocup.some(q => Math.abs(q[0] - x) < 0.9 && Math.abs(q[1] - y) < 0.9)) continue;
      let t = null;
      if (v === 65) { if (perto(x, y, 'a', 1.5)) t = h < 0.03 ? 'concha' : h < 0.045 ? 'alga' : null; else if (['areia', 'deserto', 'canion'].includes(pal) || pal === '') t = h < 0.012 ? 'cacto' : h < 0.016 ? 'ossada' : null; }
      else if (v === 83) t = h < 0.008 ? 'cupinzeiro' : null;
      else if (v === 122) t = h < 0.02 ? 'liquen' : null;
      else if (v === 98) t = pal === 'manguezal' ? (h < 0.05 ? 'raizMangue' : null) : (h < 0.01 ? 'tronco' : null);
      else if (v === 46 || v === 103) {
        if (pal === 'cogumelos') t = h < 0.03 ? 'cogumeloG' : h < 0.04 ? 'samambaia' : null;
        else if (pal === 'selva') t = h < 0.012 ? 'florGrande' : h < 0.02 ? 'cipo' : h < 0.03 ? 'samambaia' : null;
        else if (pal === 'floresta') t = h < 0.007 ? 'tronco' : h < 0.02 ? 'samambaia' : null;
      }
      else if ((v === 107 || v === 120 || v === 71) && perto(x, y, 'L', 2)) t = h < 0.06 ? 'fumarola' : null;
      else if (v === 81) t = h < 0.025 ? 'cristais' : null;
      else if (v === 117) t = pal === 'cogumelos' ? (h < 0.03 ? 'cogumeloG' : h < 0.04 ? 'samambaia' : null) : h < 0.018 ? 'galho' : null;
      else if (v === 89) t = h < 0.004 ? 'ossada' : null;
      else if ((v === 73 || v === 110) && pal === 'geleira') t = h < 0.02 ? 'gelo' : null;
      if (t) { o.push(['flora', um(x), um(y), t, Math.floor(h * 1000)]); ocup.push([x, y]); n++; }
    }
  }
  function magitec(p, chao, W, H, o, um, matEm) {
    const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const MET = 79, VIRA = new Set('rRpPc'.split('').map(c => c.charCodeAt(0)));
    for (let k = 0; k < chao.length; k++) if (VIRA.has(chao[k])) chao[k] = MET;
    // dentro da cidade o chão de terra e de grama também vira metal; sobram uns jardins (manchas grandes, pelo ruído)
    const NATU = new Set('gtjeF.S'.split('').map(c => c.charCodeAt(0))), Q2 = W / p.W;
    // o anel da cidade: o da cidade (p.ring) ou a maior muralha fechada da cidade grande
    let anel = Array.isArray(p.ring) && p.ring.length > 2 ? p.ring : null;
    if (!anel) { let melhor = 0; for (const d of p.pintados || []) if (d.k === 'muralhaCidade' && d.fechada !== false && Array.isArray(d.pts) && d.pts.length > 2) { let ar = 0; for (let a = 0, b = d.pts.length - 1; a < d.pts.length; b = a++) ar += (d.pts[b][0] + d.pts[a][0]) * (d.pts[b][1] - d.pts[a][1]); ar = Math.abs(ar); if (ar > melhor) { melhor = ar; anel = d.pts; } } }
    const dentroAnel = (x, y) => { const r = anel; if (!Array.isArray(r) || r.length < 3) return true; let d = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const [xa, ya] = r[a], [xb, yb] = r[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) d = !d; } return d; };
    const sm = t => t * t * (3 - 2 * t), parque = (x, y) => { const G = 9, gx = x / G, gy = y / G, i = Math.floor(gx), j = Math.floor(gy), fx = sm(gx - i), fy = sm(gy - j), v = (a, b) => rnd(a + 0.37, b + 0.71); const n = (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy; return n > 0.74; };
    if (anel || (p.predios || []).length > 20) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (!NATU.has(chao[k])) continue; const x = (i + 0.5) / Q2, y = (j + 0.5) / Q2;
      if (dentroAnel(x, y) && !parque(x, y)) chao[k] = MET;
    }
    const livre = (x, y) => matEm(x, y) === MET;
    // a fonte da praça vira a torre de cristal
    for (let n = o.length - 1; n >= 0; n--) if (o[n][0] === 'f') { const f = o[n]; o.splice(n, 1); o.push(['C', f[1], f[2], Math.max(1.4, Math.min(2.6, (f[3] || 1) * 2)), 1]); }
    // as ruas principais: o trilho no meio e um bonde em algumas; os postes de cristal dos dois lados
    const linhas = (p.ruas || []).concat(p.caminhos || []).filter(r => r && Array.isArray(r.pts) && r.pts.length > 1);
    const princ = linhas.filter(r => r.k === 'principal' || r.tipo === 'estrada' || (r.hw || 0) >= 1.5);
    const todas = linhas;
    let bondes = 0, postes = 0;
    princ.forEach((r, ri) => {
      for (let n = 0; n + 1 < r.pts.length; n++) { const [a, b] = [r.pts[n], r.pts[n + 1]]; if (livre(a[0], a[1]) || livre(b[0], b[1]) || livre((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) o.push(['U', um(a[0]), um(a[1]), um(b[0]), um(b[1])]); }
      if (bondes < 8 && r.pts.length > 2 && rnd(ri, 3) < 0.75) { const n = Math.floor(r.pts.length / 2), a = r.pts[n - 1], b = r.pts[n]; o.push(['u', um((a[0] + b[0]) / 2), um((a[1] + b[1]) / 2), Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI)]); bondes++; }
    });
    for (const r of todas) {
      let acc = 0, lado = 1;
      for (let n = 0; n + 1 < r.pts.length && postes < 260; n++) {
        const [a, b] = [r.pts[n], r.pts[n + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, off = Math.max(0.6, (r.hw || 1) - 0.35);
        for (let t = 0; t < L; t += 0.5) { acc += 0.5; if (acc < 7) continue; acc = 0; lado = -lado; const x = a[0] + (b[0] - a[0]) * t / L + nx * off * lado, y = a[1] + (b[1] - a[1]) * t / L + ny * off * lado; if (livre(x, y)) { o.push(['C', um(x), um(y), 0.32, 0]); postes++; } }
      }
    }
    // sem ruas no plano (outros lugares): postes de cristal pelo metal, espalhados
    if (!todas.length) for (let j = 2; j < p.H - 1; j += 6) for (let i = 2; i < p.W - 1; i += 6) { const x = i + rnd(i, j) * 2, y = j + rnd(j, i) * 2; if (livre(x, y) && postes < 200) { o.push(['C', um(x), um(y), 0.32, 0]); postes++; } }
    // os prédios grandes: o cano de cobre num lado e, em muitos, a chaminé de tijolo (com fumaça)
    let n = 0;
    for (const b of o.slice()) {
      if (b[0] !== 'b') continue;
      const [, x0, y0, x1, y1] = b, h0 = rnd(x0, y0); n++;
      if (h0 < 0.6) o.push(['N', um(x0 + 0.2), um(y1 + 0.3), um(x1 - 0.2), um(y1 + 0.3), 0.3]);
      if (h0 < 0.45 || h0 > 0.85) o.push(['H', um(x1 - 0.7), um(y0 + 0.7), um(Math.min(1, 0.45 + (x1 - x0) * 0.04))]);
    }
    // nas casas pequenas: um cano de vez em quando
    for (const h of o.slice()) if (h[0] === 'h' && rnd(h[1], h[2]) < 0.2) o.push(['N', um(h[1] - h[4] / 2), um(h[2] + h[5] / 2 + 0.25), um(h[1] + h[4] / 2), um(h[2] + h[5] / 2 + 0.25), 0.22]);
    void W; void H; void n;
  }
  // os lugares que passam pelo MO.criarPlano (a masmorra, a arena e os arredores juntos ficam de fora, por ora)
  const DENTRO = new Set(['vila', 'cidade', 'cidadeGrande', 'tribo', 'porto', 'encontro', 'regiao', 'ruinas', 'mundo116', 'lago', 'praia', 'penhasco', 'desfiladeiro', 'castelo', 'cemiterio', 'crime', 'masmorra', 'catacumbas', 'arena', 'interior', 'sobmedida', 'exemplo',
    'mansao', 'casarao', 'fortaleza', 'guilda', 'acampamento', 'ruas', 'torre', 'forte', 'rua']);      // (lote 428) a prévia da furtividade também em pixel (a cena já era)
  const vale = (L, p) => !!(L && p && DENTRO.has(L.id) && p.W && p.H);
  // (lote 253) o fundo da cena criada: em pixel quando pedido e o plano coube; se não, devolve false e quem chamou
  // sobe a imagem pintada de sempre
  /* (lote 427) SÓ PIXEL. Nenhum gerador volta para a imagem pintada: se o plano falha, tenta sem o que falhou, depois só o
     chão lido do desenho, e em último caso o chão do terreno, limpo. "pedido" falso só vale nos testes antigos
     (window.__semPixelTeste). */
  const soTeste = () => !!window.__semPixelTeste;
  function planoSeguro(p, pint) {
    const seco = { W: p.W, H: p.H, pal: p.pal, terreno: p.terreno, estilo: p.estilo, seed: p.seed };
    for (const [n, f] of [['plano', () => plano(p, pint)], ['sem a pintura', () => plano(p)], ['só o chão', () => plano(seco, pint ? (q, c) => pint(p, c) : null)]]) {
      try { const px = f(); if (PixelMapa.valido(px)) { if (n !== 'plano') px.falhou = 1; return px; } } catch (e) { console.error('Pixelizar (' + n + '):', e); }
    }
    const nada = { neve: 'n', deserto: 'A', areia: 'A', praia: 'A', rocha: 'k', montanha: 'k', caverna: 'k', pantano: 'b' }[p.pal || p.terreno] || 'g';
    return Object.assign(PixelMapa.emBranco({ cols: p.W, rows: p.H }, nada).px, { falhou: 1 });      // (lote 514) falhou: a prévia fica com o desenho simples, em vez de mostrar só grama
  }
  /* (lote 431) as barracas do chão (peças 's') viram objetos na cena: o mestre move e apaga cada uma. A que está debaixo de um objeto
     Barraca é a mesma, em dobro: só o desenho sai. → quantas viraram objeto */
  function barracasEmObjeto(sc) {
    if (!sc || !sc.px || !Array.isArray(sc.px.o) || !Props.P.barracaFeira) return 0;
    const lista = sc.px.o.filter(q => Array.isArray(q) && q[0] === 's'); if (!lista.length) return 0;
    const c = sc.cell; sc.tokens = sc.tokens || []; const ja = sc.tokens.filter(t => /^barraca/.test(t.prop || '')).map(t => [t.x / c + (t.size || 2) / 2, t.y / c + (t.size || 2) / 2]); let n = 0;
    sc.px = Object.assign({}, sc.px, { o: sc.px.o.filter(q => !(Array.isArray(q) && q[0] === 's')) });
    for (const q of lista) { const mx = q[1] + q[3] / 2, my = q[2] + q[4] / 2; if (ja.some(b => Math.hypot(b[0] - mx, b[1] - my) < 1.3)) continue; sc.tokens.push(Props.novo(sc, 'barracaFeira', (mx - 1) * c, (my - 1) * c, 2, false)); n++; }
    return n;
  }
  function aplicar(sc, p, pint, pedido, hora) {
    if ((!pedido && soTeste()) || !p || !p.W || !p.H) return false;
    try {
      let px = planoSeguro(p, pint); delete px.falhou; if (hora === 'noite') px.noite = 1;
      // (lote 390) a montanha ganha os patamares, as valas, os picos e as escadas (só o visual)
      if (p.tipo === 'arena' && p.arena && ['ilhas', 'suspensa', 'espaco', 'ponte', 'topo'].includes(p.arena.tipo)) px.ceu = p.arena.tipo === 'espaco' ? 'espaco' : 'aberto';      // (lote 408) o vazio: as estrelas ou o céu com nuvens
      if ((p.lugar === 'masmorra' || p.tipo && p.nivel != null) && !(p.tipo === 'arena' && p.arena && ['coliseu', 'topo', 'circulo', 'clareira', 'fantasma', 'pantano', 'ilhas', 'suspensa', 'espaco', 'ponte'].includes(p.arena.tipo))) px.sub = 1;      // (lote 406) debaixo da terra: sem telhado, com o clima da masmorra
      if (p.tipo === 'arena') px.cine = 1;      // (lote 421) as bordas de cinema (a névoa do abismo, as cachoeiras)
      sc.px = PixelMapa.valido(px) ? PixelMapa.arruma(px) : px;      // (lote 513) sem chão debaixo da ponte e sem retalho de água nos degraus
      barracasEmObjeto(sc);
      // (lote 305) o relevo do gerador já está no chão em pixel: as manchas lisas dele não se desenham por cima (as regras
      // — a mata, o morro, a água — continuam valendo); o gelo do lago congelado já é gelo: os círculos do chão gelado saem
      if ((p.aguas || []).some(a => a && a.tipo === 'gelo')) sc.effects = (sc.effects || []).filter(e => e.fx !== 'gelado');
      return true;
    } catch (e) { console.error(e); return false; }
  }
  // a prévia (o canvas) de um plano, em pixel
  function previa(cv, p, pint, maxW, maxH) { const pc = PixelMapa.desenhar(planoSeguro(p, pint)), k = Math.min(maxW / pc.width, maxH / pc.height); cv.width = Math.round(pc.width * k); cv.height = Math.round(pc.height * k); const g = cv.getContext('2d'); g.imageSmoothingEnabled = k < 1; g.drawImage(pc, 0, 0, cv.width, cv.height); return cv.width / p.W; }
  // (lote 514) um andar pequeno, no canto da prévia: o chão e os muros em pixel (null se não der: fica o desenho simples)
  // (lote 593) só o pedaço r ([x0, y0, x1, y1], em quadrados) onde fica o prédio, com um quadrado de folga: o andar é o terreno inteiro,
  // e desenhar tudo para mostrar a casa era o que travava a janela. → { cv, x, y, W } ou null (ainda não chegou, ou não deu)
  const MINI = new WeakMap();
  function miniatura(p, pint, r) {
    try {
      let m = MINI.get(p);
      if (!m) {
        const pl = plano(p, pint); if (!PixelMapa.valido(pl) || pl.W !== p.W) { MINI.set(p, { nao: 1 }); return null; }
        const q = pl.q || 2, x0 = Math.max(0, Math.floor(r[0]) - 1), y0 = Math.max(0, Math.floor(r[1]) - 1), W = Math.min(p.W, Math.ceil(r[2]) + 1) - x0, H = Math.min(p.H, Math.ceil(r[3]) + 1) - y0, C = PixelMapa.decodar(pl), c = new Uint8Array(W * q * H * q);
        for (let y = 0; y < H * q; y++) for (let x = 0; x < W * q; x++) c[y * W * q + x] = C[(y + y0 * q) * pl.W * q + x + x0 * q];
        const perto = o => typeof o[1] !== 'number' || (Math.max(o[1], DOIS_PT.has(o[0]) ? o[3] : o[1]) > x0 - 3 && Math.min(o[1], DOIS_PT.has(o[0]) ? o[3] : o[1]) < x0 + W + 3 && Math.max(o[2], DOIS_PT.has(o[0]) ? o[4] : o[2]) > y0 - 3 && Math.min(o[2], DOIS_PT.has(o[0]) ? o[4] : o[2]) < y0 + H + 3);
        const pc = { v: 1, q, W, H, c: PixelMapa.encodar(c), o: pl.o.concat(murosPrevia(p, 0, 0)).filter(perto).map(o => PixelMapa.andaPeca(JSON.parse(JSON.stringify(o)), -x0, -y0)) }; for (const k of ['muros', 'noite', 'est', 'sub', 'pal']) if (pl[k] != null) pc[k] = pl[k];
        m = { pl: pc, x: x0, y: y0, W }; MINI.set(p, m);
      }
      if (m.nao) return null; const cv = Desenhista.pega(m.pl); return cv ? { cv, x: m.x, y: m.y, W: m.W } : null;
    } catch (e) { console.warn('miniatura', e); MINI.set(p, { nao: 1 }); return null; }
  }
  const DOIS_PT = new Set(['fac', 'arc', 'fal', 'b', 'q', 'B', 'M', 'x', 'E', 'X', 'w', 'm', 'A', 'I', 'U', 'N', 'D', 'l', 'G']);
  // os muros de um plano com paredes soltas (com tipo), como a cena desenha: as portas e as janelas ficam abertas
  const murosPrevia = (p, mx, my) => (p.paredes || []).filter(w => w && w.x1 != null && !w.inv && (!w.k || w.k === 'wall' || w.k === 'mureta' || (w.k === 'door' && w.secret))).slice(0, 4000).map(w => ['M', w.x1 + mx, w.y1 + my, w.x2 + mx, w.y2 + my, w.k === 'mureta' ? 0.3 : 0.62]);
  return { miniatura, murosPrevia, plano, planoSeguro, previa, soTeste, material, vale, aplicar, barracasEmObjeto };
})();
