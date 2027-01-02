/* ---------------------------------------------------------------
   8. RENDER — desenho da cena no canvas
   Ordem das camadas: fundo, terreno, grade, desenhos de baixo, efeitos sem
   brilho, luz e escuridão, auras, efeitos luminosos, tokens, desenhos de cima,
   névoa, véu do mestre e, por fim, o que é só da interface (paredes do
   mestre, portas, seleção, régua, pings).
   --------------------------------------------------------------- */
const Render = (() => {
  const cv = $('#cv'), stage = $('#stage');
  const ctx0 = cv.getContext('2d');
  let ctx = ctx0;                                           // (lote 269: troca por um canvas pequeno no efeito em pixel)
  const live = document.createElement('canvas'), lctx = live.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let dpr = 1, cw = 0, ch = 0, need = true, raf = 0, last = 0, tNow = 0, broke = false;
  let theme = { table: '#0d1017', lamp: '#e6ab4f' };
  const stats = { ms: 0, frames: 0 };       // tempo médio de desenho, para acompanhar desempenho

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    theme = {
      table: cs.getPropertyValue('--table').trim() || '#0d1017',
      lamp: cs.getPropertyValue('--lamp').trim() || '#e6ab4f',
    };
    Vision.setVeilColor(cs.getPropertyValue('--veil').trim());      // o véu do mestre acompanha o tema
    request();
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = stage.clientWidth; ch = stage.clientHeight;
    const w = Math.max(1, Math.round(cw * dpr)), hh = Math.max(1, Math.round(ch * dpr));
    if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; live.width = w; live.height = hh; }
    request();
  }

  function request() { need = true; if (!raf) raf = requestAnimationFrame(frame); }

  const motion = () => App.anim && !reduce.matches;
  let lapisAnima = false;                                  // (lote 65) um rabisco do lápis sumindo: o quadro segue
  function animating() {
    if (typeof Vivo !== 'undefined' && motion() && Vivo.animando(Store.scene())) return true;      // (lote 391) os tokens vivos
    if (motion() && Abismo.vivo()) return true;      // (lote 512) o chão caindo
    if (App.pings.length || App.floats.length || (App.habFx && App.habFx.length) || lapisAnima || telaViva() || (typeof Ataque !== 'undefined' && Ataque.animando()) || ChaoAberto.ativo() || Arremesso.ativo() || GolpeEsp.ativo() || CartaFx.ativo() || ChefePainel.ativo() || Poeira.ativo() || RegiaoEfeitos.vivo()) return true;      // (lote 319: o ataque; 487: a poeira)
    const sc = Store.scene(); if (motion() && (Volume.tem(sc) || Caudas.viva(sc))) return true;
    // (chamas dos objetos e luzes que tremulam também mexem o mapa)
    return !!sc && motion() && (sc.effects.length > 0 || !!(sc.weather && sc.weather.k) || Props.temFogo(sc) || temAgua(sc) || MarcasArte.temVida(sc) || (!!sc.px && PixelMapa.temFx(sc)) || (Vision.out.flick.length > 0 && sc.light !== 'claro'));
  }
  // (lote 48) a água das áreas de terreno corre (os rios, os riachos) e ondula (os lagos)
  const temAgua = sc => sc.shapes.some(x => x.ter && x.ter.t === 'agua');
  function drawAgua(sc, px, t) {
    if (!motion() || !temAgua(sc)) return;
    const cell = sc.cell;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // (lote 54) a correnteza passa por baixo das pontes e dos píeres: as plataformas acima da água ficam de fora
    const plats = sc.shapes.filter(x => x.ter && x.ter.t === 'plataforma' && (Number(x.ter.h) || 0) > 0 && (x.k === 'poly' || x.k === 'rect') && shapeShown(x));
    if (plats.length) {
      ctx.beginPath(); ctx.rect(-1e6, -1e6, 2e6, 2e6);
      for (const x of plats) {
        if (x.k === 'rect') ctx.rect(x.x, x.y, x.w, x.h);
        else if (x.pts && x.pts.length >= 6) { ctx.moveTo(x.pts[0], x.pts[1]); for (let i = 2; i < x.pts.length; i += 2) ctx.lineTo(x.pts[i], x.pts[i + 1]); ctx.closePath(); }
      }
      ctx.clip('evenodd');
    }
    for (const x of sc.shapes) {
      if (!x.ter || x.ter.t !== 'agua' || !shapeShown(x)) continue;
      if (x.k === 'free') {
        // a corrente: traços claros que andam ao longo do rio, em duas velocidades
        const w = Math.max(4, x.sw || cell);
        terPath(ctx, x);
        ctx.setLineDash([cell * 0.5, cell * 1.6]); ctx.lineDashOffset = -t * cell * 0.9;
        ctx.lineWidth = Math.max(1.5 * px, w * 0.12); ctx.strokeStyle = 'rgba(225,242,255,0.22)'; ctx.stroke();
        ctx.setLineDash([cell * 0.25, cell * 2.3]); ctx.lineDashOffset = -t * cell * 1.5 + cell;
        ctx.lineWidth = Math.max(1 * px, w * 0.06); ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // o lago: brilhos curtos que vão e voltam, dentro da área
        ctx.save(); terPath(ctx, x); ctx.clip();
        const b = x.k === 'poly' ? (() => { let a = Infinity, c = Infinity, d = -Infinity, e = -Infinity; for (let i = 0; i < x.pts.length; i += 2) { a = Math.min(a, x.pts[i]); d = Math.max(d, x.pts[i]); c = Math.min(c, x.pts[i + 1]); e = Math.max(e, x.pts[i + 1]); } return [a, c, d, e]; })() : [Math.min(x.x, x.x + x.w), Math.min(x.y, x.y + x.h), Math.max(x.x, x.x + x.w), Math.max(x.y, x.y + x.h)];
        ctx.strokeStyle = 'rgba(225,242,255,0.2)'; ctx.lineWidth = Math.max(1 * px, cell * 0.04);
        let n = 0;
        for (let y = b[1] + cell * 0.4; y < b[3] && n < 400; y += cell * 0.7) for (let xx = b[0] + ((y / cell) % 2) * cell * 0.5; xx < b[2] && n < 400; xx += cell * 1.3, n++) {
          const f = Math.sin(t * 0.9 + xx * 0.013 + y * 0.021), dx = f * cell * 0.15;
          ctx.globalAlpha = 0.35 + 0.65 * Math.abs(f);
          ctx.beginPath(); ctx.moveTo(xx + dx - cell * 0.18, y); ctx.quadraticCurveTo(xx + dx, y - cell * 0.06, xx + dx + cell * 0.18, y); ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  /* (lote 48) A fumaça das chamas e as fagulhas: só com o objeto aceso (e, para os jogadores, à vista). Sem estado:
     cada fiapo é uma conta do tempo. */
  let pxTetos = null; const TETO_CHK = document.createElement('canvas'), TETO_VIS = {};      // (lote 403) a tela do mapa em pixel deste quadro (com os telhados das casas abertas)
  const FOGO_GRANDE = ['fogueira', 'lareira', 'fornalha', 'braseiro'];      // (lote 403) o fogo que derrete a neve e seca as poças
  /* (lote 404) O clima no fogo. Sem abrigo (fora das casas e dos telhados): a chuva encolhe a chama e solta vapor; o
     vento tomba a chama e a fumaça para o mesmo lado (o lado para onde a chuva cai) e leva as fagulhas longe. Só fica
     fraco: nada apaga sozinho. */
  const CHUVOSO = { garoa: 0.8, chuva: 0.62, granizo: 0.5, tempestade: 0.45 };
  const VENTOSO = { tempestade: 0.55, nevasca: 0.45, areia: 0.45, folhas: 0.28, petalas: 0.25, poeira: 0.3, chuva: 0.12, granizo: 0.15 };
  function climaDoFogo(tk, sc) {
    const k = sc && sc.weather && sc.weather.k; if (!k || !(CHUVOSO[k] || VENTOSO[k])) return { f: 1, v: 0, abr: false };
    if (sc.weather.abrigo !== false) {
      const ab = abrigoDe(sc); if (ab) { const [x0, y0] = tokC(tk, sc); if (!TETO_CHK.getContext('2d').isPointInPath(ab, x0, y0, 'evenodd')) return { f: 1, v: 0, abr: true }; }
    }
    const pw = clamp(sc.weather.pow || 0.6, 0.2, 1) / 0.6;
    return { f: CHUVOSO[k] ? Math.max(0.35, 1 - (1 - CHUVOSO[k]) * pw) : 1, v: -(VENTOSO[k] || 0) * Math.min(1.4, pw), chove: !!CHUVOSO[k], abr: false };
  }
  Props.clima = (tk, sc) => (sc && sc.weather && sc.weather.k ? climaDoFogo(tk, sc) : null);
  // (lote 404) na chuva e na neblina, a luz dos objetos (lampião, lanterna, vela…) ganha um halo maior e borrado
  function drawHalos(c, sc, t) {
    const k = sc.weather && sc.weather.k; if (!k || !/chuva|garoa|tempest|granizo|neblina|nevoa/.test(k) || !motion()) return;
    const gm = isGM(); c.save(); c.globalCompositeOperation = 'lighter';
    for (const tk of sc.tokens) {
      if (!tk.prop || !tk.light || tk.light.on === false || (!gm && tk.hidden)) continue;
      const [x0, y0, R] = tokC(tk, sc); if (!naVista(x0, y0, R * 4)) continue;
      const fl = 0.85 + 0.15 * Math.sin(t * 2.2 + (hashStr(tk.id) % 13)), cor = tk.light.c || '#ffd98a';
      for (const [f, a] of [[3.2, 0.035], [2.2, 0.045], [1.4, 0.06]]) { c.globalAlpha = a * fl; c.fillStyle = cor; c.beginPath(); c.arc(x0, y0, R * f, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  /* (lote 405) A LUZ VIVA. Cada luz (objeto aceso, luz fixa, lampião do mapa em pixel) ganha, além da luz da visão:
     · a poça de luz no chão, em anéis (do jeito do pixel), da cor da fonte; o tamanho e a força mudam com a hora
       (discreta de dia, quente e maior no entardecer, forte de noite, e no breu só ela existe) e com o clima (maior e
       borrada na chuva e na neblina, borda azulada na neve, tremendo mais no vento);
     · a luz das janelas no chão de fora (do entardecer em diante);
     · as sombras: os tokens e objetos perto de uma luz jogam sombra para longe dela; no clarão da tempestade, todos
       jogam sombra por um instante;
     · por cima dos tokens: a poeira e as fagulhas flutuando na luz, e o contorno aceso do lado que dá para o fogo (noite e breu).
     A luz respeita as paredes quando a cena tem luz (penumbra/escuro): a poça é recortada pelo alcance da luz. */
  const FLASH = { f: 0, x: 0, t: 0 };
  const HORA_LUZ = { dia: { a: 0.05, r: 0.5, q: 0 }, amanhecer: { a: 0.1, r: 0.7, q: 0.3 }, entardecer: { a: 0.2, r: 0.9, q: 1 }, noite: { a: 0.3, r: 1.1, q: 0.2 }, breu: { a: 0.38, r: 1.15, q: 0.1 } };
  let luzCv = null;
  const misturar = (c1, c2, u) => { const A = hexRGB(c1), B = hexRGB(c2); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * u)},${Math.round(A[1] + (B[1] - A[1]) * u)},${Math.round(A[2] + (B[2] - A[2]) * u)})`; };
  const hexRGB = c => { c = String(c || '#ffd98a').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16) || 0xffd98a; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function fontesDeLuz(sc, gm) {
    const L = [];
    for (const tk of sc.tokens) { if (!tk.light || tk.light.on === false || !(tk.light.dim > 0) || (!gm && tk.hidden)) continue; const [x, y, R] = tokC(tk, sc), d = tk.prop && Props.P[tk.prop]; L.push({ k: tk.id, x, y, R, br: (tk.light.bright || tk.light.dim * 0.5) * sc.cell + R, dim: tk.light.dim * sc.cell + R, c: tk.light.c || '#ffd98a', fogo: !!(d && d.fogo), fl: !!tk.light.fl || !!(d && d.fogo), f: Facho.de(tk) }); }
    for (const l of sc.lights || []) if (l.on && l.dim > 0) L.push({ k: l.id, x: l.x, y: l.y, R: sc.cell * 0.3, br: (l.bright || l.dim * 0.5) * sc.cell, dim: l.dim * sc.cell, c: l.c || '#ffd98a', fogo: false, fl: !!l.fl });
    const cv = sc.px ? PixelMapa.canvasDe(sc) : null, f = cv && cv._fx;
    if (f && f.luzes) { const kk = sc.cols * sc.cell / cv.width; for (const [x, y] of f.luzes.slice(0, 120)) L.push({ k: 'px' + x + ',' + y, x: x * kk, y: y * kk, R: sc.cell * 0.25, br: sc.cell * 1.6, dim: sc.cell * 4, c: '#ffd98a', fogo: false, fl: true }); }
    // (lote 572) o relógio do perigo: as chamas encolhem e tremem mais
    { const a = CatacumbaJogo.penumbra(sc); if (a > 0.01) for (const l of L) { const m = 1 - a * 0.085; l.br *= m; l.dim *= m; if (a > 2) l.fl = true; } }
    return L.slice(0, 160);
  }
  function luzViva(c, sc, t, fase, vo) {
    const gm = isGM(), hora = HORA_LUZ[sc.tone] || HORA_LUZ.dia, wk = sc.weather && sc.weather.k || '', pw = clamp((sc.weather && sc.weather.pow) || 0.6, 0.2, 1);
    const umido = /chuva|garoa|tempest|granizo|neblina|nevoa/.test(wk), neve = /neve|nevasc/.test(wk), vento = (VENTOSO[wk] || 0) * pw / 0.6;
    const W = sc.cols * sc.cell, H = sc.rows * sc.cell, cell = sc.cell, L = fontesDeLuz(sc, gm);
    const tremo = k => { const h0 = hashStr(String(k)) % 97; return 1 + (Math.sin(t * 7.1 + h0) * Math.sin(t * 3.3 + h0 * 0.7)) * (0.05 + vento * 0.12); };
    if (fase === 'chao') {
      { const ab = sc.weather && sc.weather.abrigo === false ? null : abrigoDe(sc), chk = TETO_CHK.getContext('2d'); Sol.sombras(c, sc, sc.tokens.filter(tk => !tk.hidden || gm).slice(0, 260), naVista, ab ? (x, y) => !chk.isPointInPath(ab, x, y, 'evenodd') : null); }      // (lote 490)
      // as sombras (das luzes e do clarão), direto no chão
      const escuro = sc.light !== 'claro' || sc.tone === 'entardecer';
      if ((escuro && L.length) || FLASH.f > 0) {
        c.save();
        const toks = sc.tokens.filter(tk => !tk.hidden || gm).slice(0, 220);
        for (const tk of toks) {
          if (tk.light && tk.light.on !== false && tk.light.dim > 0) continue;
          const d = tk.prop && Props.P[tk.prop]; if (d && (d.chao || d.g === 'chao' || d.plano)) continue;
          const [x, y, R] = tokC(tk, sc); if (!naVista(x, y, R * 6)) continue;
          if (FLASH.f > 0 && t - FLASH.t < 0.2) {      // o clarão: sombra comprida para longe do raio
            const ang = Math.atan2(y - 0, x - FLASH.x), comp = R * 2.4;
            c.globalAlpha = 0.45 * FLASH.f; c.fillStyle = '#05070c'; c.save(); c.translate(x + Math.cos(ang) * comp * 0.6, y + Math.sin(ang) * comp * 0.6); c.rotate(ang); c.beginPath(); c.ellipse(0, 0, comp * 0.75, R * 0.55, 0, 0, TAU); c.fill(); c.restore();
          }
          if (!escuro) continue;
          let best = null; for (const l of L) { if (l.k === tk.id) continue; const dd = Math.hypot(x - l.x, y - l.y); if (dd > R * 0.6 && dd < l.dim && (!best || dd / l.dim < best[1])) best = [l, dd / l.dim, dd]; }
          if (!best) continue;
          const [l, u] = best, ang = Math.atan2(y - l.y, x - l.x), comp = R * (0.6 + u * 1.6), a = (1 - u) * (sc.light === 'escuro' ? 0.5 : sc.light === 'penumbra' ? 0.42 : 0.28);
          c.globalAlpha = a; c.fillStyle = '#06080e'; c.save(); c.translate(x + Math.cos(ang) * (R * 0.35 + comp * 0.5), y + Math.sin(ang) * (R * 0.35 + comp * 0.5)); c.rotate(ang); c.beginPath(); c.ellipse(0, 0, comp * 0.6 + R * 0.3, R * 0.5, 0, 0, TAU); c.fill(); c.restore();
        }
        c.restore();
      }
      if (!L.length && !(sc.px && ['entardecer', 'noite', 'breu'].includes(sc.tone))) return;
      // as poças de luz, numa tela baixa (16 pontos por quadrado: fica em pixel), recortadas pelo alcance da luz
      // (lote 593) só do pedaço do mapa que está na tela: com vários andares na mesma cena, a folha do mapa inteiro pesava em todo quadro
      const PQ = cell * App.view.z * dpr >= 12 ? 16 : 8, G = PQ / cell, vw = App.view, OX = clamp(Math.floor(vw.x * G), 0, sc.cols * PQ), OY = clamp(Math.floor(vw.y * G), 0, sc.rows * PQ), CW = Math.min(Math.ceil((vw.x + cw / vw.z) * G), Math.ceil(sc.cols * PQ)) - OX, CH = Math.min(Math.ceil((vw.y + ch / vw.z) * G), Math.ceil(sc.rows * PQ)) - OY; if (CW < 1 || CH < 1) return;
      if (!luzCv) luzCv = document.createElement('canvas'); if (luzCv.width !== CW || luzCv.height !== CH) { luzCv.width = CW; luzCv.height = CH; }
      const g = luzCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, CW, CH); g.setTransform(G, 0, 0, G, -OX, -OY);
      const fr = hora.a * (umido ? 0.9 : 1), fR = hora.r * (umido ? 1.25 : 1);
      for (const l of L) {
        if (!naVista(l.x, l.y, l.dim * 1.5)) continue;
        const tr = l.fl ? tremo(l.k) : 1, r = Math.min(l.br * 1.15, cell * 5) * fR * tr, cor = hora.q ? misturar(l.c, '#ff8a3a', hora.q * (l.fogo ? 0.5 : 0.3)) : l.c;
        const aneis = [[1, 0.12], [0.72, 0.17], [0.46, 0.24], [0.22, 0.4]];
        if (umido) aneis.unshift([1.4, 0.08]);
        const fa = l.f || null, R0 = fa ? l.dim * 0.8 : r;      // (lote 487) a lanterna de facho: a poça vira uma fatia comprida
        for (const [f, a] of aneis) { g.globalAlpha = fr * a * (l.fogo ? 1 : 0.8); g.fillStyle = cor; if (fa) Facho.fatia(g, l.x, l.y, R0 * Math.min(1, f), fa); else { g.beginPath(); g.arc(l.x, l.y, r * f, 0, TAU); } g.fill(); }
        if (neve) { g.globalAlpha = fr * 0.35; g.strokeStyle = '#bcd8ff'; g.lineWidth = r * 0.16; g.beginPath(); g.arc(l.x, l.y, r * 0.85, 0, TAU); g.stroke(); }
        if (['noite', 'breu'].includes(sc.tone)) { g.globalAlpha = 0.22 * tr; g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(l.x, l.y, Math.max(l.R * 0.8, r * 0.12), 0, TAU); g.fill(); }
      }
      // a luz das janelas no chão de fora
      const cvp = sc.px ? PixelMapa.canvasDe(sc) : null, jan = cvp && cvp._fx && cvp._fx.janelas;
      const aj = { entardecer: 0.35, noite: 0.75, breu: 0.85 }[sc.tone] || 0;
      if (jan && aj) {
        const kk = sc.cols * cell / cvp.width;
        g.fillStyle = '#ffc870';
        for (let i = 0; i < jan.length; i++) {
          const [x, y, ox, oy] = jan[i], X = x * kk, Y = y * kk; if (!naVista(X, Y, cell * 2)) continue;
          const px2 = -oy, py2 = ox, l1 = cell * 0.18, l2 = cell * 0.5, comp = cell * 1.3, fl = 0.9 + 0.1 * Math.sin(t * 1.3 + i);
          for (const [f2, a2] of [[1, 0.25], [0.6, 0.4]]) {
            g.globalAlpha = aj * a2 * fl; g.beginPath();
            g.moveTo(X + px2 * l1, Y + py2 * l1); g.lineTo(X - px2 * l1, Y - py2 * l1);
            g.lineTo(X + ox * comp * f2 - px2 * l2 * f2, Y + oy * comp * f2 - py2 * l2 * f2); g.lineTo(X + ox * comp * f2 + px2 * l2 * f2, Y + oy * comp * f2 + py2 * l2 * f2); g.closePath(); g.fill();
          }
        }
      }
      if (vo && vo.lit && sc.light !== 'claro') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(vo.lit, -OX, -OY, sc.cols * PQ, sc.rows * PQ); g.globalCompositeOperation = 'source-over'; }
      c.save(); c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'screen'; c.drawImage(luzCv, OX / G, OY / G, CW / G, CH / G); c.restore();
      return;
    }
    // fase 'ar': a poeira e as fagulhas na luz, e o contorno aceso dos tokens (noite e breu)
    c.save(); c.globalCompositeOperation = 'lighter';
    const am = { dia: 0.25, amanhecer: 0.4, entardecer: 0.6, noite: 0.9, breu: 1 }[sc.tone] || 0.4;
    for (const l of L) {
      if (String(l.k).startsWith('px') || !naVista(l.x, l.y, l.dim)) continue;
      const h0 = hashStr(String(l.k)) % 97, n = l.fogo ? 6 : 4, rr = Math.min(l.dim * 0.45, cell * 2.2);
      for (let i = 0; i < n; i++) {
        const u = (t * (l.fogo ? 0.18 : 0.08) + i / n + h0 * 0.01) % 1, ang = i * 2.4 + h0, x = l.x + Math.cos(ang + t * 0.2) * rr * (0.3 + 0.7 * ((i * 0.37) % 1)) + vento * -u * cell * 2, y = l.y + Math.sin(ang) * rr * 0.5 - u * rr * (l.fogo ? 1 : 0.4);
        c.globalAlpha = Math.sin(u * Math.PI) * 0.55 * am; c.fillStyle = l.fogo ? (i % 2 ? '#ffb347' : '#ffe08a') : '#fff6dc'; const s2 = Math.max(1.2, cell * 0.035); c.fillRect(x - s2 / 2, y - s2 / 2, s2, s2);
      }
    }
    if (['noite', 'breu'].includes(sc.tone) || sc.light === 'escuro') {
      c.lineCap = 'round';
      for (const tk of sc.tokens) {
        if (tk.prop || (!gm && tk.hidden)) continue;
        const [x, y, R] = tokC(tk, sc); if (!naVista(x, y, R * 2)) continue;
        let best = null; for (const l of L) { if (l.k === tk.id) continue; const dd = Math.hypot(x - l.x, y - l.y); if (dd > R * 0.5 && dd < l.dim * 0.8 && (!best || dd < best[1])) best = [l, dd]; }
        if (!best) continue;
        const [l, dd] = best, ang = Math.atan2(l.y - y, l.x - x), a = (1 - dd / (l.dim * 0.8)) * 0.55 * (l.fl ? tremo(l.k) : 1);
        c.globalAlpha = a; c.strokeStyle = l.c; c.lineWidth = Math.max(1.5, R * 0.09); c.beginPath(); c.arc(x, y, R * 0.92, ang - 0.85, ang + 0.85); c.stroke();
      }
    }
    c.restore();
  }
  const APAGOU = new Map();      // (lote 404) quando cada fogo apagou (neste aparelho): as brasas ficam por ~90 s
  function drawFumaca(c, sc, px, t) {
    if (!motion()) return;
    const gm = isGM(), agora = Date.now();
    for (const tk of sc.tokens) {
      const d = tk.prop ? Props.P[tk.prop] : null;
      if (!d || !d.fogo || (!gm && tk.hidden)) continue;
      const [x0, y0, R] = tokC(tk, sc), k = hashStr(tk.id) % 97, grande = ['fogueira', 'lareira', 'fornalha', 'braseiro', 'carvao', 'circuloInvocacao'].includes(tk.prop);
      if (tk.light && tk.light.on === false) {      // (lote 404) as brasas que sobram: pontos vermelhos que pulsam e um fio de fumaça
        if (!APAGOU.has(tk.id)) { if (APAGOU.get('v:' + tk.id)) APAGOU.set(tk.id, agora); else continue; }
        const u = (agora - APAGOU.get(tk.id)) / 90000; if (u >= 1 || !naVista(x0, y0, R * 3)) continue;
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < (grande ? 7 : 3); i++) { const a = i * 2.4 + k, rr = R * 0.32 * FX.hsh(i, k, 3), pul = 0.5 + 0.5 * Math.sin(t * (2 + i * 0.3) + i); c.globalAlpha = (1 - u) * (0.35 + 0.5 * pul); c.fillStyle = pul > 0.6 ? '#ff7a2a' : '#c8321a'; c.fillRect(x0 + Math.cos(a) * rr - R * 0.05, y0 + Math.sin(a) * rr * 0.7 - R * 0.05, R * 0.1, R * 0.1); }
        c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 2; i++) { const f = ((t * 0.12 + i / 2 + k * 0.01) % 1), r2 = R * (0.12 + f * 0.3); c.globalAlpha = (1 - f) * 0.14 * (1 - u); c.drawImage(fumacaSpr(), x0 + Math.sin(f * 4 + i) * R * 0.2 - r2, y0 - f * R * 2.4 - r2, r2 * 2, r2 * 2); }
        c.restore(); continue;
      }
      APAGOU.delete(tk.id); APAGOU.set('v:' + tk.id, 1);
      if (!naVista(x0, y0 - R * 2, R * 4)) continue;          // (lote 249)
      const cl = Props.clima(tk, sc) || { f: 1, v: 0 }, vx = cl.v || 0;      // (lote 404) vx < 0: o vento empurra para a esquerda
      const n = grande ? 6 : 3, sobe = R * (grande ? 3.4 : 2.2) * (1 - Math.abs(vx) * 0.5);
      c.save();
      // o vapor da chuva no fogo: branco, sobe depressa, junto da chama
      if (cl.chove) for (let i = 0; i < (grande ? 5 : 2); i++) {
        const f = ((t * 0.5 + i / 5 + k * 0.03) % 1), r2 = R * (0.12 + f * 0.35), x = x0 + Math.sin(i * 2.1 + k + f * 3) * R * 0.35 - vx * f * R * 1.5 * -1, y = y0 - R * 0.3 - f * R * 1.6;
        c.globalAlpha = (1 - f) * 0.3; c.drawImage(VAPOR(), x - r2, y - r2, r2 * 2, r2 * 2);
      }
      for (let i = 0; i < n; i++) {
        const f = ((t * 0.16 + i / n + k * 0.013) % 1), y = y0 - f * sobe, x = x0 + Math.sin(f * 5 + i * 1.7 + k) * R * 0.35 * (1 - Math.abs(vx)) + f * R * 0.5 + vx * f * f * R * 6;
        const r = R * (0.18 + f * (grande ? 0.75 : 0.45));
        c.globalAlpha = (1 - f) * (f < 0.1 ? f * 10 : 1) * (grande ? 0.22 : 0.16);
        c.drawImage(fumacaSpr(), x - r, y - r, r * 2, r * 2);   // (lote 249) a mancha pronta, não um gradiente por fiapo
      }
      c.globalCompositeOperation = 'lighter';
      // (lote 402) o fogo tremula: o brilho quente no chão em volta pulsa, cada fogo no seu ritmo
      { const fl = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3 + k) * Math.sin(t * 4.1 + k * 0.7)), rg = R * (grande ? 1.7 : 1.1) * (0.92 + 0.1 * fl) * (0.55 + 0.45 * cl.f);
        c.fillStyle = '#ff9a3c';
        for (const [f, a] of [[1, 0.035], [0.72, 0.04], [0.45, 0.05]]) { c.globalAlpha = a * fl * (grande ? 1 : 0.7); c.beginPath(); c.arc(x0, y0, rg * f, 0, TAU); c.fill(); } }
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < (grande ? 6 : 2) + (vx ? 4 : 0); i++) {
        const f = ((t * 0.55 + i / 6 + k * 0.07) % 1), x = x0 + Math.sin(i * 2.3 + t * 3 + k) * R * 0.4 * f + vx * f * R * (3 + (i % 3) * 2), y = y0 - f * R * 1.8 * (1 - Math.abs(vx) * 0.4);
        c.globalAlpha = (1 - f) * 0.9; c.fillStyle = '#ffb04a'; c.beginPath(); c.arc(x, y, Math.max(0.8 * px, R * 0.035), 0, TAU); c.fill();
      }
      c.restore();
    }
  }
  let vaporCv = null;
  const VAPOR = () => { if (vaporCv) return vaporCv; vaporCv = document.createElement('canvas'); vaporCv.width = vaporCv.height = 32; const g = vaporCv.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(240,244,250,0.95)'); gr.addColorStop(1, 'rgba(240,244,250,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return vaporCv; };
  let fumacaCv = null;
  function fumacaSpr() {
    if (fumacaCv) return fumacaCv;
    fumacaCv = document.createElement('canvas'); fumacaCv.width = fumacaCv.height = 64;
    const g = fumacaCv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(150,150,150,0.9)'); gr.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return fumacaCv;
  }
  /* (lote 249) O mapa que se mexe sozinho (chamas, água, efeitos) redesenha a ~20 quadros por segundo; o que passa
     depressa (números, tiros, sinais) a ~33. Escondido (outra aba do site, a janela minimizada), não anima. */
  const escondido = () => document.hidden || cw < 2 || ch < 2;
  const rapido = () => App.pings.length || App.floats.length || (App.habFx && App.habFx.length) || lapisAnima || telaViva() || ChaoAberto.ativo() || Arremesso.ativo() || GolpeEsp.ativo() || CartaFx.ativo() || ChefePainel.ativo();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  const JANELA = document.getElementsByClassName('ger-janela');      // (lote 593) a janela de gerar cobre o mapa: atrás dela, ele quase para, e sobra máquina para a prévia
  /* quanto esperar até o próximo quadro. (lote 595) O mundo espiritual e as caudas são movimento que se olha: andam a ~30 quadros por segundo, e
     só cedem quando o desenho pesa. O - 4 no frame: a tela anda de 16 em 16 ms, e por um triz ele pulava um quadro a mais (o passo saía torto) */
  const deOlho = () => { const s = Store.scene(); return !!s && motion() && (Espiritual.tem(s) || Caudas.viva(s)); };
  const pausa = () => (rapido() ? Math.max(30, stats.ms * 1.4) : JANELA.length ? Math.max(350, stats.ms * 3) : deOlho() ? Math.max(33, stats.ms * 2) : Math.max(stats.ms > 16 ? 100 : 50, stats.ms * 3));
  function frame(ts) {
    raf = 0; if (typeof aoAparecer !== 'function') { request(); return; }      // (lote 549) o último pedaço da página ainda não chegou: espera
    { const s0 = Store.scene(); Arremesso.olha(s0); ChaoAberto.olha(s0); ChefePainel.olha(s0); Espiritual.olha(s0); }      // (lote 452) o que chegou voando
    const anim = !escondido() && animating();
    // (o mapa pesado — o desenho passando de 16 ms — anima o ambiente a ~10 quadros por segundo; lote 593: e, se ainda assim pesar,
    // mais devagar, para sempre sobrar tempo para o clique e para arrastar)
    if (need || (anim && ts - last > pausa() - 4)) {
      need = false; last = ts; tNow = ts / 1000;
      const t0 = performance.now();
      try { draw(ts); broke = false; }
      catch (err) {
        // Um erro no meio do desenho não pode deixar o mapa pela metade (sem a névoa, por exemplo):
        // zera o estado do canvas, cobre tudo e avisa uma vez só.
        cv.width = cv.width; live.width = live.width;
        ctx.fillStyle = theme.table; ctx.fillRect(0, 0, cv.width, cv.height);
        stats.fail = (stats.fail || 0) + 1;
        if (!broke) { broke = true; console.error(err); UI.toast('Não consegui desenhar o mapa. Recarregue a página; se continuar, me avise.'); }
      }
      stats.ms = stats.ms * 0.9 + (performance.now() - t0) * 0.1; stats.frames++;
    }
    if ((anim || need) && !raf) raf = requestAnimationFrame(frame);      // (lote 492: quem pede um quadro no meio do desenho não dobra a fila)
  }

  // (lote 299) o tremor da cratera: a tela inteira chacoalha por meio segundo (calculado uma vez por quadro)
  let treme = [0, 0];
  const telaViva = () => App.tela && performance.now() - App.tela.t0 < (App.tela.k === 'treme' ? 520 : 420);
  function setWorld(c) {
    const v = App.view, k = dpr * v.z;
    c.setTransform(k, 0, 0, k, -v.x * k + treme[0] * dpr, -v.y * k + treme[1] * dpr);
  }

  // (lote 249) está na tela? (um círculo do mundo: o centro e o raio) — para não desenhar o que não se vê
  const naVista = (x, y, r) => { const v = App.view, w = cw / v.z, h = ch / v.z; return x + r >= v.x && y + r >= v.y && x - r <= v.x + w && y - r <= v.y + h; };
  /* ---- Câmera ---- */
  const toScreen = (x, y) => [(x - App.view.x) * App.view.z, (y - App.view.y) * App.view.z];
  function zoomAt(sx, sy, z) {
    const v = App.view;
    z = clamp(z, 0.1, 4);
    const wx = v.x + sx / v.z, wy = v.y + sy / v.z;
    v.z = z; v.x = wx - sx / z; v.y = wy - sy / z;
    request();
  }
  function fit() {
    const sc = Store.scene();
    if (!sc || cw < 10) return;
    const W = sceneW(sc), H = sceneH(sc), pad = sc.cell * 1.2;
    const z = clamp(Math.min(cw / (W + pad * 2), ch / (H + pad * 2)), 0.1, 4);
    App.view.z = z; App.view.x = W / 2 - cw / (2 * z); App.view.y = H / 2 - ch / (2 * z);
    request();
  }
  // (lote 535) a cena acabou de abrir: a inteira na tela; no mundo grande, o grupo no meio
  const chega = () => { const sc = Store.scene(); if (!(sc && sc.gm && cw >= 10 && typeof MundoGrande !== 'undefined' && MundoGrande.enquadra(sc))) fit(); };
  function centerOn(x, y) {
    App.view.x = x - cw / (2 * App.view.z); App.view.y = y - ch / (2 * App.view.z);
    request();
  }

  /* ---- Peças de desenho ---- */
  function rr(c, x, y, w, hh, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, hh, Math.min(r, w / 2, hh / 2));
    else c.rect(x, y, w, hh);
  }
  function tokPath(c, shape, cx, cy, r) {
    if (shape === 'quad') rr(c, cx - r, cy - r, r * 2, r * 2, r * 0.22);
    else { c.beginPath(); c.arc(cx, cy, r, 0, TAU); }
  }

  // Etiqueta de texto em tamanho fixo de tela.
  function label(c, text, x, y, px, opt) {
    const o = opt || {};
    const fs = (o.size || 12.5) * px;
    c.font = `600 ${fs}px ${FONT_UI}`;
    const w = c.measureText(text).width, padX = fs * 0.55, hh = fs * 1.6;
    const bx = o.align === 'left' ? x : x - w / 2 - padX;
    c.fillStyle = o.bg || 'rgba(14,17,25,0.88)';
    rr(c, bx, y - hh / 2, w + padX * 2, hh, hh * 0.35); c.fill();
    if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = 1.2 * px; c.stroke(); }
    c.fillStyle = o.color || '#f2f4f8';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(text, bx + padX, y + fs * 0.04);
  }

  function drawGrid(sc, px) {
    const g = sc.grid, cell = sc.cell, v = App.view;
    if (!g.on || cell * v.z < 5) return;
    const x0 = clamp(Math.floor(v.x / cell), 0, sc.cols), x1 = clamp(Math.ceil((v.x + cw / v.z) / cell), 0, sc.cols);
    const y0 = clamp(Math.floor(v.y / cell), 0, sc.rows), y1 = clamp(Math.ceil((v.y + ch / v.z) / cell), 0, sc.rows);
    ctx.beginPath();
    for (let i = x0; i <= x1; i++) { ctx.moveTo(i * cell, y0 * cell); ctx.lineTo(i * cell, y1 * cell); }
    for (let j = y0; j <= y1; j++) { ctx.moveTo(x0 * cell, j * cell); ctx.lineTo(x1 * cell, j * cell); }
    ctx.strokeStyle = hexA(g.color, g.alpha);
    ctx.lineWidth = Math.max(1, px);
    ctx.stroke();
  }

  /* ---- Terreno ----
     As áreas de terreno (desenhos com `ter`) são pintadas logo acima do fundo e abaixo da grade. Cada tipo tem a
     cor e uma textura própria; o que é alto ganha uma sombra para baixo e para a direita, e o fosso, uma sombra
     por dentro. Tudo é desenhado opaco numa folha à parte, e a folha entra translúcida no mapa: assim, onde duas
     áreas se cruzam, a de cima cobre a de baixo (é ela que vale), e o fundo continua aparecendo por baixo. */
  const TER_ALPHA = 0.62;
  const tone = (hex, k) => {
    const n = parseInt(String(hex).slice(1), 16) || 0, f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  const terPats = {};
  function terPattern(c, d) {
    if (terPats[d.id] !== undefined) return terPats[d.id];
    let pat = null;
    try {
      const S = 64, cv2 = document.createElement('canvas'), g = cv2.getContext('2d');
      cv2.width = cv2.height = S;
      const claro = tone(d.c, 0.38), escuro = tone(d.c, -0.42);
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3;
      const linha = (cor, pts) => { g.strokeStyle = cor; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
      if (d.id === 'morro') {                               // curvas de nível
        g.strokeStyle = claro;
        g.beginPath(); g.arc(18, 44, 13, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
        g.beginPath(); g.arc(50, 20, 11, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      } else if (d.id === 'montanha') {                     // picos
        linha(claro, [8, 26, 18, 10, 28, 26]); linha(claro, [36, 58, 46, 42, 56, 58]);
        linha(escuro, [18, 10, 22, 22]); linha(escuro, [46, 42, 50, 54]);
      } else if (d.id === 'plataforma') {                   // tábuas de madeira: veios, emendas desencontradas e pregos
        const tons = [0.06, -0.05, 0.1, -0.02], emendas = [40, 12, 52, 26];
        for (let i = 0; i < 4; i++) {
          const y = i * 16;
          g.fillStyle = tone(d.c, tons[i]); g.fillRect(0, y, S, 16);
          g.lineWidth = 1; g.strokeStyle = tone(d.c, 0.22);
          for (const k of [5, 10]) { g.beginPath(); g.moveTo(0, y + k); g.bezierCurveTo(16, y + k - 2, 40, y + k + 2, 64, y + k - 1); g.stroke(); }
          g.lineWidth = 2; linha(tone(d.c, -0.5), [0, y + 0.5, 64, y + 0.5]);                                  // a fresta entre as tábuas
          linha(tone(d.c, -0.45), [emendas[i], y + 1, emendas[i], y + 15]);                                      // a emenda
          g.fillStyle = tone(d.c, -0.6);
          for (const [x, yy] of [[emendas[i] - 3, y + 4], [emendas[i] - 3, y + 12], [emendas[i] + 3, y + 4], [emendas[i] + 3, y + 12]]) { g.beginPath(); g.arc(x, yy, 0.9, 0, TAU); g.fill(); }
        }
      } else if (d.id === 'fosso') {                        // hachura fechada
        g.lineWidth = 4;
        for (let k = -64; k < 64; k += 16) linha('rgba(0,0,0,0.55)', [k, 64, k + 64, 0]);
      } else if (d.id === 'agua') {                         // ondas
        g.strokeStyle = claro;
        for (const y of [16, 48]) { const x0 = y === 16 ? 0 : -16; g.beginPath(); g.moveTo(x0, y); for (let x = x0; x < 80; x += 32) g.bezierCurveTo(x + 8, y - 7, x + 24, y + 7, x + 32, y); g.stroke(); }
      } else {                                              // mata: copas
        g.fillStyle = escuro;
        for (const [x, y, r] of [[14, 14, 7], [44, 22, 9], [22, 46, 9], [54, 52, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
        g.fillStyle = claro;
        for (const [x, y, r] of [[12, 12, 3], [41, 19, 4], [19, 43, 4], [53, 50, 2.500]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      }
      pat = c.createPattern(cv2, 'repeat');
      // 32 unidades do mapa por ladrilho (as tábuas, 64: quatro tábuas por quadrado, largas como tábuas de verdade)
      if (pat && pat.setTransform && typeof DOMMatrix === 'function') pat.setTransform(new DOMMatrix().scale(d.id === 'plataforma' ? 1 : 0.5));
    } catch (e) { pat = null; }
    terPats[d.id] = pat;
    return pat;
  }
  // O contorno da área (para preencher ou traçar). No pincel, é o caminho pintado (a largura vem do traço).
  // (lote 311) o mesmo caminho, sem começar um novo (para somar a outro, como o furo do recorte)
  function terPath2(c, s) { const bp = c.beginPath; c.beginPath = () => {}; try { terPath(c, s); } finally { c.beginPath = bp; } }
  function terPath(c, s) {
    c.beginPath();
    if (s.k === 'rect') c.rect(s.x, s.y, s.w, s.h);
    else if (s.k === 'ell') c.ellipse(s.x + s.w / 2, s.y + s.h / 2, Math.abs(s.w / 2), Math.abs(s.h / 2), 0, 0, TAU);
    else {
      const p = s.pts, n = p.length / 2;
      c.moveTo(p[0], p[1]);
      if (s.k === 'poly') { for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
      else if (n < 3) c.lineTo(p[n * 2 - 2] + 0.01, p[n * 2 - 1]);
      else {
        for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(p[i * 2], p[i * 2 + 1], (p[i * 2] + p[i * 2 + 2]) / 2, (p[i * 2 + 1] + p[i * 2 + 3]) / 2);
        c.lineTo(p[n * 2 - 2], p[n * 2 - 1]);
      }
    }
  }
  /* (lote 310, pedido do Dalmo) O terreno desenhado no chão, em pixel, em vez da mancha lisa por cima: a Mata vira moitas e
     capim alto; o Morro e a Plataforma ganham a encosta (a beira clara em cima, a sombra embaixo, que cai mais longe quanto
     mais alto); o Fosso, a beira escura por dentro; a Água, água com ondinhas e a espuma na margem; a Montanha, rocha com
     rachaduras. A regra (altura, terreno difícil) continua a mesma. O pincel (k 'free') também. */
  function drawTerPx(c, s, sc, px) {
    const d = TERRENO_POR_ID[s.ter.t], t = d.id, h = Number(s.ter.h) || 0, cell = sc.cell, pincel = s.k === 'free', w = pincel ? Math.max(4, s.sw || 0) : 0;
    const niveis = clamp(Math.abs(h) / (sc.grid.unit || 1), 0, 6), passo = cell / 8;
    const area = () => { terPath(c, s); if (pincel) { c.lineWidth = w; c.stroke(); } else c.fill(); };
    const caixa = () => { let xs, ys; if (s.pts) { xs = s.pts.filter((_, i) => !(i % 2)); ys = s.pts.filter((_, i) => i % 2); } else { xs = [s.x, s.x + s.w]; ys = [s.y, s.y + s.h]; } const m = w / 2 + cell; return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]; };
    const hz = (x, y, k2) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k2 * 37.719) * 43758.5453; return v - Math.floor(v); };
    // dentro da área: o retângulo, a elipse, o polígono, ou perto da linha do pincel
    const dentro = (x, y) => {
      if (s.k === 'rect') return x >= Math.min(s.x, s.x + s.w) && x <= Math.max(s.x, s.x + s.w) && y >= Math.min(s.y, s.y + s.h) && y <= Math.max(s.y, s.y + s.h);
      if (s.k === 'ell') { const rx = Math.abs(s.w / 2), ry = Math.abs(s.h / 2); return ((x - s.x - s.w / 2) / rx) ** 2 + ((y - s.y - s.h / 2) / ry) ** 2 <= 1; }
      const p = s.pts || [];
      if (pincel) { const r2 = (w / 2) ** 2; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); if ((x - ax - u * (bx - ax)) ** 2 + (y - ay - u * (by - ay)) ** 2 <= r2) return true; } return p.length === 2 && (x - p[0]) ** 2 + (y - p[1]) ** 2 <= r2; }
      let d2 = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d2 = !d2; } return d2;
    };
    const pontos = (fn) => { const [x0, y0, x1, y1] = caixa(); for (let y = Math.floor(y0 / passo) * passo; y < y1; y += passo) for (let x = Math.floor(x0 / passo) * passo; x < x1; x += passo) if (dentro(x + passo / 2, y + passo / 2)) fn(x, y, Math.round(x / passo), Math.round(y / passo)); };
    const borda = (cor, lw, dx, dy) => { c.save(); c.translate(dx || 0, dy || 0); terPath(c, s); c.lineWidth = lw + (pincel ? w : 0); c.strokeStyle = cor; c.stroke(); c.restore(); };
    c.save(); c.lineJoin = c.lineCap = 'round';
    // a área do pincel vira um contorno grosso: para recortar, desenha numa camada e usa como máscara
    const recorte = fn => {
      if (!pincel) { c.save(); terPath(c, s); c.clip(); fn(); c.restore(); return; }
      c.save(); fn(true); c.restore();      // (o pincel: os pontos já vêm só de dentro da linha)
    };
    const pinta = (cor, a) => { c.save(); c.globalAlpha = a; c.fillStyle = cor; c.strokeStyle = cor; area(); c.restore(); };
    // (lote 311/312) a encosta vista de cima: a forma descida hh, só a parte que aparece embaixo, em três faixas, com a linha do pé e a beirada clara no alto
    const encosta = (hh, cores, pe, rim) => {
      if (!pincel) {
        const fora = () => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); terPath2(c, s); c.clip('evenodd'); };
        for (let k2 = 0; k2 < 3; k2++) { c.save(); fora(); c.translate(0, hh * (k2 + 1) / 3); c.fillStyle = cores[k2]; area(); c.restore(); }
        c.save(); fora(); c.translate(0, hh); terPath(c, s); c.lineWidth = passo * 0.8; c.strokeStyle = pe; c.stroke(); c.restore();
        c.save(); terPath(c, s); c.clip(); terPath(c, s); c.lineWidth = passo * 1.1; c.strokeStyle = rim; c.stroke(); c.restore();
      } else {
        const cv0 = c.canvas, off = document.createElement('canvas'); off.width = cv0.width; off.height = cv0.height;
        const g = off.getContext('2d'); g.setTransform(c.getTransform()); g.lineJoin = g.lineCap = 'round'; g.lineWidth = w;
        for (let k2 = 3; k2 >= 1; k2--) { g.save(); g.translate(0, hh * k2 / 3); terPath(g, s); g.strokeStyle = cores[k2 - 1]; g.stroke(); g.restore(); }
        g.save(); g.translate(0, hh + passo * 0.4); terPath(g, s); g.lineWidth = w + passo * 0.8; g.globalCompositeOperation = 'destination-over'; g.strokeStyle = pe; g.stroke(); g.restore();
        g.save(); g.globalCompositeOperation = 'destination-out'; terPath(g, s); g.lineWidth = w; g.strokeStyle = '#000'; g.stroke(); g.restore();
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(off, 0, 0); c.restore();
        c.save(); c.translate(0, -w * 0.5 + passo * 0.5); terPath(c, s); c.lineWidth = Math.max(2, passo * 0.9); c.strokeStyle = rim; c.stroke(); c.restore();
      }
    };
    if (t === 'agua') {
      pinta('#2f6aa8', 0.85); pinta('#3f86c2', 0.55);
      recorte(() => pontos((x, y, i, j) => { const v = hz(i, j, 3); if (v < 0.07) { c.fillStyle = v < 0.02 ? '#e8f6ff' : '#9fd3e6'; c.fillRect(x, y, passo * (v < 0.035 ? 2 : 1), passo); } }));
      borda('rgba(232,244,250,0.9)', passo * 1.2); borda('#24507e', passo * 0.6);
    } else if (t === 'mata') {
      /* (lote 312) a mata em pixel: moitas redondas em blocos, cada uma com sombra no pé, o corpo e o brilho em cima.
         Nada de mancha lisa e nada passando da borda: só nasce moita onde o centro dela fica dentro da área. */
      const q = passo, R = 3;
      const moita = (cx, cy, r, cores) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d2 = xx * xx + yy * yy; if (d2 > r * r + r * 0.6) continue; const cor = yy < -r * 0.35 && xx < r * 0.3 ? cores[2] : (yy > r * 0.35 || xx > r * 0.55 ? cores[0] : cores[1]); c.fillStyle = cor; c.fillRect(cx + xx * q, cy + yy * q, q, q); } };
      const lista = [];
      pontos((x, y, i, j) => { if ((i + (j % 2) * 2) % 4 || j % 3) return; const v = hz(i, j, 5); const r = v < 0.25 ? R + 1 : v < 0.7 ? R : R - 1; const dx = Math.round((hz(i, j, 6) - 0.5) * 2) * q;
        const cx = x + dx, cy = y; if (!dentro(cx + q / 2, cy + q / 2)) return; lista.push([cx, cy, r, v]); });
      // (lote 313) a mata fica embaixo das árvores: não nasce moita onde a copa de uma árvore do mapa em pixel cobre
      { const pcv = sc.px && typeof PixelMapa !== 'undefined' ? PixelMapa.canvasDe(sc) : null, cp = pcv && pcv._fx && pcv._fx.copas;
        if (cp) { const fz = pcv.width / (sc.cols * sc.cell);
          for (let n = lista.length - 1; n >= 0; n--) { const [cx, cy, r] = lista[n], mx = (cx + q / 2) * fz, my = (cy + q / 2) * fz, rr = r * q * fz;
            const lb = pcv._fx.lab, sob = lb && lb[Math.round(my) * pcv._fx.PW + Math.round(mx)]; if (sob === 97 || sob === 73) { lista.splice(n, 1); continue; }   // nem na água nem no gelo
            for (const [tx, ty, tr] of cp) if ((mx - tx) ** 2 + (my - ty) ** 2 < (tr + rr * 0.6) ** 2) { lista.splice(n, 1); break; } } } }
      lista.sort((m, n) => m[1] - n[1]);
      // primeiro as sombras de todas, depois as moitas de trás para a frente
      c.fillStyle = 'rgba(16,30,14,0.45)'; for (const [cx, cy, r] of lista) for (let xx = -r; xx <= r; xx++) { const hgt = Math.max(1, Math.round(Math.sqrt(Math.max(0, r * r - xx * xx)) * 0.45)); c.fillRect(cx + xx * q + q, cy + (r - hgt + 2) * q, q, hgt * q); }
      for (const [cx, cy, r, v] of lista) {
        moita(cx, cy, r, v < 0.5 ? ['#24502a', '#3f7a3a', '#6fae4c'] : ['#2a5a2c', '#4a8a3e', '#86c058']);
        if (v > 0.85) { c.fillStyle = '#e8d46a'; c.fillRect(cx - q, cy - q, q, q); }  // uma florzinha de vez em quando
      }
    } else if (t === 'fosso') {      // (lote 512) o precipício: a parede de rocha, a névoa e a beira quebrada
      Abismo.desenhar(c, s, cell, terPath, w, motion());
    } else if (t === 'morro') {
      // o chão de cima continua o mesmo; embaixo, a face de terra e capim
      encosta(passo * (1.2 + Math.min(5, niveis) * 0.7), ['#7d8a46', '#6a7a3c', '#566632'], 'rgba(30,36,18,0.8)', 'rgba(214,230,140,0.55)');
    } else if (t === 'plataforma') {
      /* (lote 312) a plataforma é construída (piso, ponte, píer): o piso de tábuas em pixel em cima e, embaixo, a lateral
         de madeira/pedra da altura dela, com a linha do pé e a quina clara. Sem a sombra preta deslocada. */
      pinta('#a88458', 0.9);
      recorte(() => pontos((x, y, i, j) => { const v = hz(i, j, 13); if (j % 3 === 0) { c.fillStyle = 'rgba(70,50,30,0.55)'; c.fillRect(x, y, passo, passo * 0.5); } else if ((i + (Math.floor(j / 3) % 2) * 3) % 7 === 0) { c.fillStyle = 'rgba(70,50,30,0.35)'; c.fillRect(x, y, passo * 0.5, passo); } else if (v < 0.05) { c.fillStyle = '#c9a678'; c.fillRect(x, y, passo, passo); } }));
      if (h > 0) encosta(passo * (1.5 + Math.min(5, niveis) * 0.8), ['#7a5a36', '#664a2c', '#523a22'], 'rgba(28,18,10,0.85)', 'rgba(240,214,160,0.7)');
      else borda('#5a3e22', passo * 0.6);
    } else {
      // Plataforma, Montanha: a sombra que cai (pela altura), a face de cima, a beira clara e a encosta
      const desloc = h > 0 ? (passo * 1.5 + niveis * passo * 1.2) : 0;
      if (desloc) { c.save(); c.translate(desloc * 0.5, desloc); c.globalAlpha = 0.45; c.fillStyle = '#0c0a08'; c.strokeStyle = '#0c0a08'; area(); c.restore(); }
      const base = t === 'plataforma' ? '#a88458' : t === 'montanha' ? '#7d7f88' : '#8d9a55';
      pinta(base, t === 'morro' ? 0.38 : 0.62);
      recorte(() => pontos((x, y, i, j) => { const v = hz(i, j, 13);
        if (t === 'montanha') { if (v < 0.05) { c.fillStyle = '#4a4c55'; c.fillRect(x, y, passo, passo * 2); } else if (v < 0.1) { c.fillStyle = '#b8bac2'; c.fillRect(x, y, passo, passo); } }
        else if (t === 'plataforma') { if (j % 4 === 0) { c.fillStyle = 'rgba(70,50,30,0.5)'; c.fillRect(x, y, passo, passo * 0.5); } else if (v < 0.04) { c.fillStyle = '#c9a678'; c.fillRect(x, y, passo, passo); } }
        else if (v < 0.08) { c.fillStyle = v < 0.03 ? '#c8d27a' : '#5f7a3a'; c.fillRect(x, y, passo, passo); } }));
      // a encosta: claro em cima e à esquerda, escuro embaixo e à direita
      recorte(() => { c.save(); c.translate(passo, passo * 1.2); terPath(c, s); c.restore(); c.lineWidth = passo * 2.2 + (pincel ? w : 0); c.strokeStyle = 'rgba(255,240,200,0.45)'; c.stroke();
        c.save(); c.translate(-passo, -passo * 1.2); terPath(c, s); c.restore(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.stroke(); });
      borda(t === 'plataforma' ? '#5a3e22' : 'rgba(40,36,26,0.7)', passo * 0.6);
    }
    c.restore();
  }
  function drawTer(c, s, sc, px) {
    const d = TERRENO_POR_ID[s.ter.t], h = Number(s.ter.h) || 0, pat = terPattern(c, d);
    const borda = tone(d.c, -0.5), pincel = s.k === 'free', w = pincel ? Math.max(4, s.sw || 0) : 0;
    // quanto mais alto, mais longe a sombra cai (até um limite); medido em quadrados da cena
    const niveis = clamp(Math.abs(h) / (sc.grid.unit || 1), 0, 6);
    /* (lote 7, parte 4b) A área "leve" (opacidade guardada abaixo de 0,5: a do relevo dos lugares gerados, por cima de
       um fundo que já desenha o morro, a água, o penhasco): translúcida, sem a sombra, com o contorno tracejado. As
       outras (0,55, a de sempre) ficam como eram. */
    const leve = s.a != null && s.a < 0.5, desloc = h > 0 && !leve ? (2 + niveis * 1.6) * Math.max(px, sc.cell / 90) : 0;
    c.save();
    c.lineJoin = c.lineCap = 'round';
    if (leve) {
      c.globalAlpha = clamp(s.a / 0.55, 0.12, 1);
      terPath(c, s);
      if (pincel) { c.lineWidth = w; c.strokeStyle = d.c; c.stroke(); if (pat) { c.strokeStyle = pat; c.stroke(); } }
      else { c.fillStyle = d.c; c.fill(); if (pat) { c.fillStyle = pat; c.fill(); } }
      if (!pincel) { c.globalAlpha = clamp(s.a / 0.55 * 2.6, 0.3, 1); c.setLineDash([7 * px, 5 * px]); c.lineWidth = 2 * px; c.strokeStyle = borda; c.stroke(); c.setLineDash([]); }
      c.restore();
      return;
    }
    if (desloc) {                                           // a sombra de quem é alto
      c.save(); c.translate(desloc, desloc); terPath(c, s);
      if (pincel) { c.lineWidth = w; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke(); } else { c.fillStyle = 'rgba(0,0,0,0.6)'; c.fill(); }
      c.restore();
    }
    terPath(c, s);
    if (pincel) {
      c.lineWidth = w + 4 * px; c.strokeStyle = borda; c.stroke();
      c.lineWidth = w; c.strokeStyle = d.c; c.stroke();
      if (pat) { c.strokeStyle = pat; c.stroke(); }
    } else {
      c.fillStyle = d.c; c.fill();
      if (pat) { c.fillStyle = pat; c.fill(); }
      if (h < 0) {                                          // o fosso: sombra por dentro da borda
        c.save(); c.clip();
        c.lineWidth = Math.min(sc.cell * 0.5, (6 + niveis * 3) * Math.max(px, sc.cell / 90)); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.stroke();
        c.restore();
      }
      c.lineWidth = 2.500 * px; c.strokeStyle = borda; c.stroke();
    }
    c.restore();
  }
  // (lote 312) a plataforma alta (ponte, píer) sai depois da água que corre, para a correnteza passar por baixo dela
  const altoPlat = s => s.ter.t === 'plataforma' && (Number(s.ter.h) || 0) > 0;
  function drawTerrain(sc, px, W, H, fase) {
    if (!fase) Abismo.nasce(sc.id, sc.shapes.filter(s => s.ter && s.ter.t === 'fosso'));      // (lote 512)
    let any = false;
    for (const s of sc.shapes) if (isTer(s) && shapeShown(s)) { any = true; break; }
    if (!any) return;
    // (lote 275) na cena em pixel, o terreno pintado sai no ponto do mapa (8 por quadrado)
    if (App.fxPixel !== false) {
      // (lote 305) na cena com chão em pixel, o relevo que veio do gerador já está no chão: só o pintado à mão aparece
      const pxOk = !!(sc.px && PixelMapa.valido(sc.px));
      emPixel(sc, p2 => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); for (const s of sc.shapes) if (isTer(s) && shapeShown(s) && !(pxOk && s.gera) && !(pxOk && s.pxRel && sc.px.alt) && (fase === 'alto') === altoPlat(s)) { try { drawTerPx(ctx, s, sc, p2); } catch (e) { drawTer(ctx, s, sc, p2); } } ctx.restore(); }, px, 16);      // (lote 310: o terreno em pixel, no chão)
      return;
    }
    if (fase === 'alto') return;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
    lctx.clearRect(0, 0, live.width, live.height);
    setWorld(lctx);
    lctx.save();
    lctx.beginPath(); lctx.rect(0, 0, W, H); lctx.clip();
    for (const s of sc.shapes) if (isTer(s) && shapeShown(s) && !(s.pxRel && sc.px && sc.px.alt)) drawTer(lctx, s, sc, px);      // (lote 390: a área que virou relevo em pixel não aparece)
    lctx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = TER_ALPHA;
    ctx.drawImage(live, 0, 0);
    ctx.restore();
  }

  function drawShape(c, s) {
    c.save();
    c.globalAlpha *= s.a == null ? 1 : s.a;
    c.lineWidth = s.sw || 0; c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = s.s; if (s.f) c.fillStyle = s.f;
    switch (s.k) {
      // (lote 296) a marca da batalha no chão: queimado, cratera, gelo ou sangue (no mapa em pixel, sai em pontinhos)
      case 'marca': {
        // (lote 296/299) a marca da batalha no chão; as que passam com o tempo vão sumindo
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2, R = Math.max(4, Math.min(s.w, s.h) / 2);
        let sd = (s.seed || 7) >>> 0; const rn = () => { sd = (sd * 1103515245 + 12345) >>> 0; return (sd >>> 8) / 16777216; };
        const blob = (r, cor, n) => { c.fillStyle = cor; c.beginPath(); const k = n || 11; for (let i = 0; i <= k; i++) { const a = i / k * TAU, rr = r * (0.72 + rn() * 0.4); i ? c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.fill(); };
        const pinta = (cor, n, r0, r1, d) => { for (let i = 0; i < n; i++) { const a = rn() * TAU, dd = rn() * R * (d || 0.85), r2 = R * (r0 + rn() * (r1 - r0)); c.fillStyle = cor; c.beginPath(); c.arc(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, r2, 0, TAU); c.fill(); } };
        const risco = (cor, n, larg, comp) => { c.strokeStyle = cor; c.lineWidth = Math.max(1, R * larg); c.lineCap = 'round'; for (let i = 0; i < n; i++) { let a = rn() * TAU, x = cx, y = cy; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (rn() - 0.5) * 1.2; x += Math.cos(a) * R * comp / 4; y += Math.sin(a) * R * comp / 4; c.lineTo(x, y); } c.stroke(); } };
        if (typeof MarcasArte !== 'undefined' && MarcasArte.tem(s.m)) { MarcasArte.desenhar(c, s, Store.scene()); break; }      // (lote 434) a arte nova, ponto a ponto
        const ga = c.globalAlpha; if (typeof Marcas !== 'undefined') c.globalAlpha = ga * Marcas.resta(s);
        // (lote 385) os resíduos de quem se machuca, no lugar do sangue
        if (s.m === 'lascas') {      // a marionete: lascas de madeira, fios cortados e o pó de serragem
          pinta('rgba(196,160,110,0.45)', 9, 0.05, 0.12, 0.85);
          for (let i = 0; i < 6; i++) { const a = rn() * TAU, d = rn() * R * 0.75, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, ang = rn() * Math.PI, l = R * (0.22 + rn() * 0.22); c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = 'rgba(120,80,45,0.9)'; c.fillRect(-l / 2, -R * 0.035, l, R * 0.07); c.fillStyle = 'rgba(205,165,110,0.85)'; c.fillRect(-l / 2, -R * 0.035, l * 0.6, R * 0.025); c.restore(); }
          c.strokeStyle = 'rgba(235,225,205,0.85)'; c.lineWidth = Math.max(1, R * 0.025); c.lineCap = 'round';
          for (let i = 0; i < 3; i++) { const a = rn() * TAU, x = cx + Math.cos(a) * R * 0.3, y = cy + Math.sin(a) * R * 0.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rn() - 0.5) * R, y + (rn() - 0.5) * R, x + (rn() - 0.5) * R * 1.4, y + (rn() - 0.5) * R * 1.4); c.stroke(); }
        }
        else if (s.m === 'po') { pinta('rgba(200,195,180,0.45)', 12, 0.05, 0.18, 0.9); for (let i = 0; i < 4; i++) { const a = rn() * TAU, d = rn() * R * 0.6; c.fillStyle = 'rgba(235,228,210,0.9)'; c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * 0.22, R * 0.06); } }
        else if (s.m === 'ecto') { const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(170,255,240,0.6)'); g.addColorStop(1, 'rgba(120,230,220,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); pinta('rgba(200,255,245,0.7)', 5, 0.04, 0.1, 0.8); }
        else pinta('rgba(115,10,16,0.78)', 7, 0.12, 0.34, 0.7);
        c.globalAlpha = ga;
        break;
      }
      case 'rect':
        if (s.f) c.fillRect(s.x, s.y, s.w, s.h);
        if (s.sw > 0) c.strokeRect(s.x, s.y, s.w, s.h);
        break;
      case 'ell':
        c.beginPath(); c.ellipse(s.x + s.w / 2, s.y + s.h / 2, Math.abs(s.w / 2), Math.abs(s.h / 2), 0, 0, TAU);
        if (s.f) c.fill();
        if (s.sw > 0) c.stroke();
        break;
      case 'poly': {
        const p = s.pts;
        c.beginPath(); c.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
        c.closePath();
        if (s.f) c.fill();
        if (s.sw > 0) c.stroke();
        break;
      }
      case 'line': {
        const p = s.pts;
        c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke();
        if (s.arrow) {
          const a = Math.atan2(p[3] - p[1], p[2] - p[0]), L = Math.max(14, s.sw * 3.4);
          c.beginPath();
          c.moveTo(p[2] - Math.cos(a - 0.45) * L, p[3] - Math.sin(a - 0.45) * L);
          c.lineTo(p[2], p[3]);
          c.lineTo(p[2] - Math.cos(a + 0.45) * L, p[3] - Math.sin(a + 0.45) * L);
          c.stroke();
        }
        break;
      }
      case 'text': {
        const lines = String(s.txt || '').split('\n');
        c.font = `600 ${s.fs}px ${FONT_UI}`;
        c.textAlign = 'left'; c.textBaseline = 'top';
        c.lineWidth = s.fs * 0.16; c.strokeStyle = inkOn(s.s) === '#ffffff' ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.6)';
        c.fillStyle = s.s;
        lines.forEach((l, i) => { const y = s.y + i * s.fs * 1.25 + s.fs * 0.12; c.strokeText(l, s.x, y); c.fillText(l, s.x, y); });
        break;
      }
      default: {
        const p = s.pts, n = p.length / 2;
        c.beginPath(); c.moveTo(p[0], p[1]);
        if (n < 3) { c.lineTo(p[n * 2 - 2] + 0.01, p[n * 2 - 1]); }
        else {
          for (let i = 1; i < n - 1; i++) {
            const mx = (p[i * 2] + p[i * 2 + 2]) / 2, my = (p[i * 2 + 1] + p[i * 2 + 3]) / 2;
            c.quadraticCurveTo(p[i * 2], p[i * 2 + 1], mx, my);
          }
          c.lineTo(p[n * 2 - 2], p[n * 2 - 1]);
        }
        c.stroke();
      }
    }
    c.restore();
  }

  function drawAura(c, t, a, sc, px) {
    const p = auraShape(t, a, sc);
    c.save();
    if (t.hidden) c.globalAlpha = 0.5;
    c.fillStyle = hexA(a.c, a.a); c.fill(p);
    c.strokeStyle = hexA(a.c, Math.min(1, a.a * 2 + 0.3)); c.lineWidth = 2 * px; c.stroke(p);
    c.restore();
  }

  function drawTokenBody(c, t, sc, px) {
    const s = t.size * sc.cell, cx = t.x + s / 2, cy = t.y + s / 2, r = s / 2 - s * 0.05;
    const dead = t.conds.includes('morto');
    c.save();
    if (App.efTok && App.efTok[t.id] && typeof Ataque !== 'undefined') Ataque.noToken(c, t, cx, cy);      // (lote 318) o tranco e a queda
    GolpeArte.noToken(c, t, cx, cy, r);      // (lote 454) o alvo lançado para o alto
    Vento.noToken(c, t);      // (lote 542) a Karê'mã correndo pelo caminho
    Acumulo.noToken(c, t, r); Tornado.noToken(c, t, cx, cy);      // (lote 531) quem está girando no tornado
    if (t.vo) Arremesso.noToken(c, t, cx, cy, r);      // (lote 441) o personagem arremessado voa
    if (t.ch) ChaoAberto.noToken(c, t, cx, cy, r);      // (lote 435) a chegada: sai do chão, cai do céu…
    ChefePainel.noToken(c, t, cx, cy, r); ChefeMais.noToken(c, t, cx, cy, r);      // (lotes 472 e 473) a reação do chefe; quem ele engoliu
    if (typeof Vivo !== 'undefined') Vivo.noToken(c, t, cx, cy, r);      // (lote 391) respira, treme, afunda, brota
    if (t.hidden || Espiritual.apagado(t) || (t.il && isGM())) c.globalAlpha = 0.5;            // (lote 199) a ilusão, para o mestre: meio apagada
    // (lote 37) a aura da corrupção: só quem recebe a corrupção do personagem (o dono e quem mestra) a vê
    const corr = !dead && typeof Fichas !== 'undefined' && Fichas.corrDoTok ? Fichas.corrDoTok(t) : null;
    if (corr) auraDaCorrupcao(c, t, cx, cy, r, corr, px);
    c.fillStyle = 'rgba(0,0,0,0.38)';
    tokPath(c, t.shape, cx, cy + s * 0.04, r * 1.03); c.fill();
    c.save();
    tokPath(c, t.shape, cx, cy, r); c.clip();
    const im = Assets.img(t.img);
    const fill = dead ? '#565b68' : t.color;
    c.fillStyle = fill; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (im) {
      const k = Math.max(2 * r / im.naturalWidth, 2 * r / im.naturalHeight);
      const w = im.naturalWidth * k, hh = im.naturalHeight * k;
      if (dead && 'filter' in c) c.filter = 'grayscale(1) brightness(0.8)';
      c.drawImage(im, cx - w / 2, t.inv && hh > w * 1.15 ? cy - r - (hh - 2 * r) * 0.12 : cy - hh / 2, w, hh);      // (lote 586) a invocação com imagem em pé mostra o rosto
      if (dead && 'filter' in c) c.filter = 'none';
    } else {
      c.fillStyle = inkOn(fill);
      c.font = `700 ${s * 0.36}px ${FONT_UI}`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(initials(t.name), cx, cy + s * 0.02);
    }
    c.restore();
    const owner = t.owner && t.owner !== '*' ? playerById(t.owner) : null;
    const lw = Math.max(2 * px, s * 0.05);
    tokPath(c, t.shape, cx, cy, r);
    c.lineWidth = lw + 2 * px; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke();
    c.lineWidth = lw; c.strokeStyle = owner ? owner.color : (im ? '#e3ded2' : inkOn(fill) === '#ffffff' ? hexA('#ffffff', 0.85) : hexA('#15181f', 0.8)); c.stroke();
    // Sobrevida: um aro claro por fora do token (o "sobre-efeito"), para quem pode ver as barras dele
    if (barsShown(t).some(x => barX(x.b) > 0)) {
      c.save();
      tokPath(c, t.shape, cx, cy, r + lw * 1.5);
      c.lineWidth = Math.max(1.5 * px, lw * 0.7); c.strokeStyle = hexA(SOBRE_COR, 0.9);
      c.shadowColor = SOBRE_COR; c.shadowBlur = 10 * px;
      c.stroke();
      c.restore();
    }
    if (dead) {
      c.strokeStyle = 'rgba(214,52,46,0.85)'; c.lineWidth = s * 0.09; c.lineCap = 'round';
      const k = r * 0.6;
      c.beginPath(); c.moveTo(cx - k, cy - k); c.lineTo(cx + k, cy + k); c.moveTo(cx + k, cy - k); c.lineTo(cx - k, cy + k); c.stroke();
    }
    c.restore();
  }

  /* (lote 37) A aura da corrupção: um halo da cor do tipo (vinho, âmbar, brasa), que cresce com o estágio; do 3 em
     diante, um aro aceso rente ao token. Discreta: fica por baixo do token e não pisca. */
  function auraDaCorrupcao(c, t, cx, cy, r, k, px) {
    const ext = r * (1.3 + k.n * 0.1), a = 0.2 + k.n * 0.09;
    c.save();
    const g = c.createRadialGradient(cx, cy, r, cx, cy, ext);
    g.addColorStop(0, hexA(k.cor, a)); g.addColorStop(0.45, hexA(k.cor, a * 0.45)); g.addColorStop(1, hexA(k.cor, 0));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, ext, 0, TAU); c.fill();
    if (k.n >= 2) {
      tokPath(c, t.shape, cx, cy, r * 1.14);
      c.lineWidth = Math.max(1.2 * px, r * (0.025 + k.n * 0.008)); c.strokeStyle = hexA(k.cor, 0.35 + k.n * 0.1);
      c.shadowColor = k.cor; c.shadowBlur = (4 + k.n * 2) * px;
      c.stroke();
    }
    c.restore();
  }

  function badge(c, x, y, d, color, iconName, px) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, d / 2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(8,10,16,0.85)'; c.lineWidth = 1.2 * px; c.stroke();
    const def = ICONS[iconName];
    if (!def) return;
    const k = d * 0.62 / 24;
    c.save();
    c.translate(x - 12 * k, y - 12 * k); c.scale(k, k);
    if (def.fill) { c.fillStyle = '#ffffff'; c.fill(iconPath(iconName)); }
    else { c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.stroke(iconPath(iconName)); }
    c.restore();
  }

  // A etiqueta do nome de um token: o que vai nela e onde (w = 0: não há etiqueta). Deixa a fonte já escolhida.
  /* A etiqueta do nome: [Postura] Nome ▲3 m. A "Postura" (lote 6: o token marcado em postura) é uma pílula âmbar no
     começo da etiqueta, que todos veem. */
  function nameBox(c, t, sc, px) {
    const s = t.size * sc.cell, cx = t.x + s / 2, name = tokName(t), alt = Combate.terBadge(Combate.terrainOf(t, sc), sc);
    const fs = clamp(s * 0.2, 11 * px, 15 * px), post = t.post ? 'Postura' : '', fp = fs * 0.74;
    c.font = `800 ${fp}px ${FONT_UI}`;
    const wp = post ? c.measureText(post).width + fp * 1.1 : 0;
    c.font = `600 ${fs}px ${FONT_UI}`;
    const wn = name ? c.measureText(name).width : 0, gap = name && alt ? fs * 0.45 : 0, wa = alt ? c.measureText(alt).width : 0;
    const gp = post && (name || alt) ? fs * 0.4 : 0;
    const w = name || alt || post ? wp + gp + wn + gap + wa : 0;
    return { name, alt, post, fs, fp, wp, gp, wn, gap, w, padX: fs * 0.5, hh: fs * 1.5, y: t.y + s + fs * 0.3, x0: cx - w / 2, cx };
  }

  /* Os números do token (Força, Canalização Mágica, Defesa Física, Defesa Mágica, Esquiva), numa etiqueta ao lado do
     nome: no token sob o cursor e nos escolhidos (até quatro). Só para o mestre e o dono do token. Por cima de tudo
     o que é do mapa, para nenhum token vizinho cobrir. */
  function drawNums(sc, px) {
    const ids = [];
    if (App.hoverTok) ids.push(App.hoverTok);
    const sel = App.sel.filter(x => x.c === 'tokens');
    if (sel.length <= 4) for (const x of sel) if (!ids.includes(x.id)) ids.push(x.id);
    const c = ctx, z = App.view.z;
    for (const id of ids) {
      const t = Store.get('tokens', id);
      if (!t || (!isGM() && t.hidden) || !tokShown(t, sc) || !numsShown(t) || t.size * sc.cell * z < 26) continue;
      const v = tokNums(t);
      if (!v) continue;
      const itens = ST_CAMPOS.map(([, K, nome]) => [K, nome]).filter(([K]) => v[K] != null && isFinite(v[K]));
      if (!itens.length) continue;
      const L = nameBox(c, t, sc, px), fs = L.fs, ic = fs * 0.98, sep = fs * 0.55, padX = fs * 0.45;
      c.save();
      c.font = `700 ${fs * 0.95}px ${FONT_UI}`;
      const larg = itens.map(([K]) => ic + fs * 0.22 + c.measureText(fmt(v[K], 0)).width);
      const W = larg.reduce((a, b) => a + b, 0) + sep * (itens.length - 1) + padX * 2;
      const x0 = L.w > 0 ? L.x0 + L.w + L.padX + 4 * px : L.cx - W / 2, y = L.y;
      c.fillStyle = 'rgba(12,14,20,0.88)'; rr(c, x0, y, W, L.hh, L.hh * 0.35); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1 * px; rr(c, x0, y, W, L.hh, L.hh * 0.35); c.stroke();
      let x = x0 + padX;
      itens.forEach(([K], i) => {
        const nome = 'st_' + K.toLowerCase(), cor = NUM_CORES[K], def = ICONS[nome], k = ic / 24;
        c.save();
        c.translate(x, y + (L.hh - ic) / 2); c.scale(k, k);
        if (def && def.fill) { c.fillStyle = cor; c.fill(iconPath(nome)); }
        else { c.strokeStyle = cor; c.lineWidth = 2.3; c.lineCap = c.lineJoin = 'round'; c.stroke(iconPath(nome)); }
        c.restore();
        c.fillStyle = '#f4f5f8'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(fmt(v[K], 0), x + ic + fs * 0.22, y + L.hh * 0.54);
        x += larg[i] + sep;
      });
      c.restore();
    }
  }

  /* A pilha de fadiga: um corpo escuro com cinco células e a ponta à direita. Cheia (5) e quase cheia (4), verde; 3,
     amarela; 2, laranja; 1, vermelha; vazia (0), só o contorno, em vermelho. */
  const FAD_COR = ['#e0533f', '#e0533f', '#e8913a', '#d8c13f', '#55b874', '#55b874'];
  function drawBateria(c, x, y, w, f, px) {
    const h = w * 0.52, r = h * 0.24, tip = Math.max(1.5 * px, w * 0.09), borda = f === 0 ? FAD_COR[0] : 'rgba(255,255,255,0.92)';
    c.save();
    c.fillStyle = 'rgba(10,12,18,0.86)'; rr(c, x, y, w, h, r); c.fill();
    c.strokeStyle = borda; c.lineWidth = 1.2 * px; rr(c, x, y, w, h, r); c.stroke();
    c.fillStyle = borda; c.fillRect(x + w + 0.4 * px, y + h * 0.3, tip, h * 0.4);
    const pad = Math.max(1.2 * px, h * 0.15), gap = Math.max(0.8 * px, w * 0.035), cw = (w - pad * 2 - gap * 4) / 5, ch = h - pad * 2;
    c.fillStyle = FAD_COR[f];
    for (let i = 0; i < f; i++) c.fillRect(x + pad + i * (cw + gap), y + pad, cw, ch);
    c.restore();
  }
  function drawTokenTop(c, t, sc, px) {
    if (Tornado.preso(t.id)) return;      // (lote 531) girando: o nome e as barras ficam de fora
    const z = App.view.z, s = t.size * sc.cell, sp = s * z;
    if (sp < 16) return;
    const cx = t.x + s / 2;
    c.save();
    if (t.hidden) c.globalAlpha = 0.6;
    Vento.noToken(c, t);
    if (t.ca || t.eqc || t.eqv) MaoCartas.desenhar(c, t, sc, px);      // (lote 526) a tiragem da Cartomante
    if (t.nt) Partitura.desenhar(c, t, sc, px);      // (lote 505) as notas do bardo
    if (t.kit) KitTok.desenhar(c, t, cx, t.y + s / 2, s / 2, px);      // (lote 387) as poções que ele tem (bolinhas em cima)

    // Condições, numa fileira na base do token; as que têm contador vêm primeiro
    const info = t.cinfo || {};
    const conds = t.conds.filter(id => COND_BY_ID[id]).sort((p, q) => (condNum(t, q) ? 1 : 0) - (condNum(t, p) ? 1 : 0));
    if (conds.length) {
      const d = clamp(s * 0.3, 13 * px, 26 * px), step = d * 1.06;
      const max = Math.max(1, Math.floor((s + d * 0.5) / step));
      const show = conds.length > max ? conds.slice(0, Math.max(1, max - 1)) : conds;
      const extra = conds.length - show.length;
      const n = show.length + (extra ? 1 : 0);
      let x = cx - (n * step) / 2 + step / 2;
      const y = t.y + s - d * 0.4;
      for (const id of show) {
        const cd = COND_BY_ID[id], ci = info[id] || {};
        badge(c, x, y, d, cd.c, cd.i, px);
        if (ci.d > 0) {                       // duração: arco do que ainda falta
          c.beginPath(); c.arc(x, y, d / 2 + 1.6 * px, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(ci.d / (ci.d0 || ci.d), 0.08, 1));
          c.strokeStyle = '#ffffff'; c.lineWidth = 1.6 * px; c.lineCap = 'round'; c.stroke();
        }
        const nn = condNum(t, id);            // (lote 7: no Escudado, a sobrevida que resta)
        if (nn > 0) {                         // contador: número no canto do marcador
          const r = d * 0.32, nx = x + d * 0.36, ny = y - d * 0.36;
          c.beginPath(); c.arc(nx, ny, r, 0, TAU); c.fillStyle = '#10131b'; c.fill();
          c.strokeStyle = '#ffffff'; c.lineWidth = 1 * px; c.stroke();
          c.fillStyle = '#ffffff'; c.font = `700 ${r * (nn > 9 ? 1.05 : 1.4)}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(nn > 99 ? '99+' : String(Math.round(nn)), nx, ny + r * 0.08);
        }
        x += step;
      }
      if (extra) {
        c.fillStyle = '#2c3140'; c.beginPath(); c.arc(x, y, d / 2, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(8,10,16,0.85)'; c.lineWidth = 1.2 * px; c.stroke();
        c.fillStyle = '#fff'; c.font = `700 ${d * 0.5}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('+' + extra, x, y + d * 0.03);
      }
    }

    // Barras e pontos, empilhados acima do token; afinam quando são muitos
    // (lote 15) As barras "só ao passar o mouse" (as especiais da ficha, de começo) aparecem com o mouse por cima ou com o
    // token selecionado, no alto da pilha; a altura conta com elas sempre — as outras não saem do lugar quando elas aparecem.
    const todas = barsShown(t), aberto = App.hoverTok === t.id || App.sel.some(x => x.c === 'tokens' && x.id === t.id);
    const passar = todas.filter(x => barMapa(x.b) === 'passar'), rows = todas.filter(x => barMapa(x.b) !== 'passar');
    // Sanidade e Conforto da ficha: só o mestre vê, no alto da pilha, com o contorno tracejado (os jogadores não veem,
    // nem no token deles)
    const mt = isGM() ? Fichas.mente(t) : null;
    if (mt) rows.unshift({ b: { n: 'Sanidade', c: MENTE_COR.san, v: mt.san, m: 100, k: 'bar', on: true }, mode: 'num', gm: 'San' }, { b: { n: 'Conforto', c: MENTE_COR.conf, v: mt.conf, m: 100, k: 'bar', on: true }, mode: 'num', gm: 'Conf' });
    const nCheio = rows.length + passar.length;
    if (aberto) rows.unshift(...passar);
    if (rows.length) {
      const n = rows.length, gap = 1.5 * px, w = s * 0.94, x = cx - w / 2;
      let bh = clamp(s * 0.11, 5 * px, 13 * px);
      if (nCheio > 3) bh = Math.max(3 * px, Math.min(bh, (s * 0.46) / nCheio - gap));
      let y = t.y - 2 * px - n * (bh + gap);
      for (const { b, mode, gm } of rows) {
        // Pontos: uma bolinha por ponto. Se não couberem com folga (token pequeno na tela), a barra comum assume.
        const m = Math.round(b.m), d = m >= 1 ? Math.min(bh, (w - (m - 1) * gap) / m) : 0;
        if (b.k === 'pts' && mode === 'num' && m >= 1 && m <= 12 && d >= 2 * px) {
          const x0 = cx - (m * d + (m - 1) * gap) / 2;
          const podres = Math.round(barPod(b));               // (lote 8) os da ponta, apodrecidos
          for (let k = 0; k < m; k++) {
            const full = k < Math.round(b.v), podre = k >= m - podres;
            c.beginPath(); c.arc(x0 + k * (d + gap) + d / 2, y + bh / 2, d / 2, 0, TAU);
            c.fillStyle = podre ? PODRE_COR : full ? b.c : 'rgba(10,12,18,0.82)'; c.fill();
            c.strokeStyle = podre ? 'rgba(40,30,15,0.9)' : full ? 'rgba(0,0,0,0.7)' : hexA(b.c, 0.95); c.lineWidth = 1 * px; c.stroke();
          }
        } else {
          c.fillStyle = 'rgba(10,12,18,0.82)'; rr(c, x, y, w, bh, bh * 0.3); c.fill();
          let f = clamp(b.v / b.m, 0, 1), cor = b.c;
          const fn = barNeg(b), ideia = mode !== 'num' && ehVida(b);
          // (lote 239) a vida de quem não se vê os números (o inimigo, para quem joga): só uma ideia, em 4 blocos —
          // inteiro (verde), ferido (amarelo), muito ferido (laranja), quase morto (vermelho)
          if (ideia) { const q = f > 0 ? Math.ceil(f * 4 - 1e-9) : 0; f = q / 4; cor = ['#e0695f', '#e0695f', '#e8913a', '#e6c34f', '#6fbf8f'][q]; }
          if (f > 0) { c.fillStyle = cor; rr(c, x, y, w * f, bh, bh * 0.3); c.fill(); }
          // os blocos: 10 na barra com números, 4 na que é só uma ideia
          { const nb = ideia ? 4 : 10; if (w / nb >= 4 * px && bh >= 3 * px) { c.save(); rr(c, x, y, w, bh, bh * 0.3); c.clip(); c.fillStyle = 'rgba(8,10,16,0.75)'; for (let i = 1; i < nb; i++) c.fillRect(x + (w * i) / nb - 0.6 * px, y, 1.2 * px, bh); c.restore(); } }
          // Abaixo de zero: a parte negativa, riscada, cresce da esquerda (quanto do piso já foi gasto).
          if (fn > 0) {
            const wn = Math.max(bh * 0.7, w * fn), passo = Math.max(3 * px, bh * 0.62);
            c.save();
            rr(c, x, y, wn, bh, bh * 0.3); c.clip();
            c.fillStyle = hexA(NEG_COR, 0.28); c.fillRect(x, y, wn, bh);
            c.strokeStyle = NEG_COR; c.lineWidth = Math.max(1 * px, bh * 0.2); c.lineCap = 'butt';
            c.beginPath();
            for (let sx = x - bh; sx < x + wn + bh; sx += passo) { c.moveTo(sx, y + bh); c.lineTo(sx + bh, y); }
            c.stroke();
            c.restore();
          }
          // (lote 8) a ferida permanente: a ponta da barra, apodrecida (a cura não passa dali)
          const pz = barPod(b);
          if (pz > 0) {
            const wp = Math.max(bh * 0.6, w * clamp(pz / b.m, 0, 1)), xp = x + w - wp, passo = Math.max(3 * px, bh * 0.62);
            c.save();
            rr(c, x, y, w, bh, bh * 0.3); c.clip();
            c.fillStyle = PODRE_COR; c.fillRect(xp, y, wp, bh);
            c.strokeStyle = 'rgba(40,30,15,0.85)'; c.lineWidth = Math.max(1 * px, bh * 0.18); c.lineCap = 'butt';
            c.beginPath();
            for (let sx = xp - bh; sx < xp + wp + bh; sx += passo) { c.moveTo(sx, y); c.lineTo(sx + bh, y + bh); }
            c.stroke();
            c.restore();
          }
          if (gm) { c.save(); c.setLineDash([3 * px, 2 * px]); c.strokeStyle = hexA(b.c, 0.95); c.lineWidth = 1.2 * px; rr(c, x, y, w, bh, bh * 0.3); c.stroke(); c.restore(); }
          else { c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 1 * px; rr(c, x, y, w, bh, bh * 0.3); c.stroke(); }
          if (mode === 'num' && bh * z >= 9) {
            c.font = `700 ${bh * 0.84}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.lineWidth = bh * 0.22; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineJoin = 'round';
            const tx = gm ? `${gm} ${fmt(b.v)}` : `${fmtV(b.v)}/${fmt(b.m)}` + (barX(b) > 0 ? ` +${fmt(barX(b))}` : '');
            c.strokeText(tx, cx, y + bh * 0.54); c.fillStyle = '#fff'; c.fillText(tx, cx, y + bh * 0.54);
          }
        }
        // Sobrevida: uma barrinha clara por cima da barra, saindo um pouco para o alto (ela absorve o dano antes).
        if (barX(b) > 0) {
          const xw = Math.max(bh * 0.9, w * clamp(barX(b) / b.m, 0, 1)), xh = Math.max(2 * px, bh * 0.5), xy = y - xh * 0.45;
          c.fillStyle = SOBRE_COR; rr(c, x, xy, xw, xh, xh * 0.45); c.fill();
          c.strokeStyle = 'rgba(6,26,36,0.85)'; c.lineWidth = 1 * px; rr(c, x, xy, xw, xh, xh * 0.45); c.stroke();
        }
        y += bh + gap;
      }
    }

    // Nome — e, na mesma etiqueta, a altura do terreno em que o token está ("▲3 m" em cima de um morro, "▼3 m" num fosso)
    if (sp >= 26) {
      const L = nameBox(c, t, sc, px);
      if (L.w > 0) {
        c.fillStyle = 'rgba(12,14,20,0.74)'; rr(c, L.x0 - L.padX, L.y, L.w + L.padX * 2, L.hh, L.hh * 0.35); c.fill();
        c.textAlign = 'left'; c.textBaseline = 'middle';
        if (L.post) {                          // a pílula "Postura", no começo da etiqueta
          const ph = L.hh * 0.68, py = L.y + (L.hh - ph) / 2;
          c.fillStyle = '#e0a43a'; rr(c, L.x0, py, L.wp, ph, ph * 0.45); c.fill();
          c.font = `800 ${L.fp}px ${FONT_UI}`; c.fillStyle = '#1d1405'; c.fillText(L.post, L.x0 + L.fp * 0.55, L.y + L.hh * 0.54);
          c.font = `600 ${L.fs}px ${FONT_UI}`;
        }
        const x1 = L.x0 + L.wp + L.gp;
        if (L.name) { c.fillStyle = '#f4f5f8'; c.fillText(L.name, x1, L.y + L.hh * 0.54); }
        if (L.alt) { c.fillStyle = '#f0c26a'; c.fillText(L.alt, x1 + L.wn + L.gap, L.y + L.hh * 0.54); }
      }
    }
    if (t.hidden && isGM()) badge(c, t.x + s * 0.14, t.y + s * 0.14, clamp(s * 0.3, 14 * px, 24 * px), '#3a4154', 'eyeOff', px);
    // Ferido: a ficha do personagem tem ferimentos abertos. Um sinal no canto de cima (abaixo do "oculto", se houver),
    // com a conta quando há mais de um. A cor acompanha o mais grave; o que é cada um está no painel do token.
    const fer = Fichas.ferido(t);
    if (fer) {
      const d = clamp(s * 0.3, 14 * px, 24 * px), bx = t.x + s * 0.14, by = t.y + s * 0.14 + (t.hidden && isGM() ? d * 1.1 : 0);
      badge(c, bx, by, d, fer.grave >= 3 || fer.sangra ? '#c2473d' : fer.grave === 2 ? '#b0792a' : '#86754a', 'wound', px);
      if (fer.n > 1) {
        const r = d * 0.32, nx = bx + d * 0.36, ny = by - d * 0.36;
        c.beginPath(); c.arc(nx, ny, r, 0, TAU); c.fillStyle = '#10131b'; c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 1 * px; c.stroke();
        c.fillStyle = '#ffffff'; c.font = `700 ${r * (fer.n > 9 ? 1.05 : 1.4)}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(fer.n > 99 ? '99+' : String(fer.n), nx, ny + r * 0.08);
      }
    }
    // (lote 8) o real de um Clone: a coroa no alto do token, no meio — só o mestre vê
    if (isGM() && sp >= 20 && realDeClone(t, sc)) {
      const d = clamp(s * 0.3, 14 * px, 26 * px);
      badge(c, cx, t.y + d * 0.42, d, '#d9a821', 'real', px);
    }
    // Fadiga: a pilha da ficha (de 5 a 0, como a bateria do celular), no lado direito do token — todos veem
    if (typeof t.fad === 'number' && sp >= 22) {
      const bw = clamp(s * 0.34, 15 * px, 28 * px);
      drawBateria(c, t.x + s - bw * 0.62, t.y + s * 0.6 - bw * 0.26, bw, clamp(Math.round(t.fad), 0, 5), px);
    }
    // Sobrevida: o escudo no canto do token, com o total — também para quem só vê a proporção das barras (numa mesa,
    // a projeção manda os pontos dela em xn)
    if (rows.some(r => barX(r.b) > 0)) {
      const d = clamp(s * 0.36, 16 * px, 30 * px), bx = t.x + s - d * 0.4, by = t.y + d * 0.42, k = d / 19;
      const tot = rows.reduce((a, r) => a + (r.mode === 'num' || !(Number(r.b.xn) > 0) ? barX(r.b) : Number(r.b.xn)), 0);
      c.save();
      c.translate(bx - 12 * k, by - 12 * k); c.scale(k, k);
      const sh = iconPath('shield');
      c.fillStyle = '#1f7fa3'; c.fill(sh);
      c.lineJoin = 'round'; c.lineWidth = 2.4; c.strokeStyle = 'rgba(6,20,30,0.9)'; c.stroke(sh);
      c.lineWidth = 1; c.strokeStyle = SOBRE_COR; c.stroke(sh);
      c.restore();
      if (tot > 0 && d * z >= 15) {
        const tx = tot >= 1000 ? '999+' : fmt(tot, 0), fs = d * (tx.length > 2 ? 0.36 : 0.48);
        c.font = `800 ${fs}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#ffffff'; c.fillText(tx, bx, by - d * 0.02);
      }
    }
    c.restore();
    // (lote 44) o selo do painel de barras: só o mestre vê, em todo token com barra de classe, raça ou linhagem
    if (isGM() && typeof PainelBarras !== 'undefined') PainelBarras.desenharSelo(c, t, sc, px);
  }

  // Ícone clicável de uma abertura, no ponto que doorSpots escolheu. O desenho diz sempre o tipo (porta, janela,
  // cortina) e o estado: aberta em verde, com o desenho aberto; fechada, em claro. Trancada (só o mestre vê): um
  // cadeado pequeno no canto, e o aro vermelho enquanto está fechada. Assim janela e cortina trancadas, uma em
  // cima da outra, continuam se distinguindo, e dá para ver se a trancada está aberta.
  const OPENING_ICONS = { door: ['door', 'doorOpen'], window: ['window', 'windowOpen'], veil: ['veil', 'veilOpen'] };
  function drawOpening(c, s, px, gm) {
    const w = s.w, r = 11 * px, lock = gm && w.locked, open = !!w.open && !w.secret;
    const col = w.secret ? '#e39bff' : open ? '#8fe0a8' : lock ? '#ff8c7e' : '#e9edf5';
    c.save();
    c.fillStyle = open ? 'rgba(17,38,29,0.95)' : 'rgba(18,21,30,0.94)'; c.beginPath(); c.arc(s.x, s.y, r, 0, TAU); c.fill();
    c.strokeStyle = col; c.lineWidth = 1.5 * px; c.stroke();
    const k = 13 * px / 24;
    c.translate(s.x - 12 * k, s.y - 12 * k); c.scale(k, k);
    c.lineWidth = 2; c.lineCap = c.lineJoin = 'round';
    c.stroke(iconPath((OPENING_ICONS[w.k] || OPENING_ICONS.door)[open ? 1 : 0]));
    c.restore();
    if (lock) badge(c, s.x + r * 0.8, s.y - r * 0.8, 12 * px, '#c2473d', 'lock', px);
  }

  /* O que muda de um instante para o outro (e some na névoa para os jogadores) é
     desenhado em dois níveis: os efeitos sem brilho ficam embaixo da escuridão;
     auras, efeitos luminosos e tokens ficam por cima dela, sempre legíveis. */
  function drawFx(c, sc, px, t, glow) {
    const gm = isGM();
    for (const e of sc.effects) {
      if (e.fx === 'espiritual' || !fxVisible(e) || !!(FX.P[e.fx] || FX.P.fogo).glow !== glow) continue;
      const g = FX.geom(e, sc);
      FX.draw(c, e, g, t, px);
      if (e.gm) badge(c, g.cx, g.cy, 18 * px, '#3a4154', 'eyeOff', px);
    }
  }
  function drawUpper(c, sc, px, t) {
    const gm = isGM();
    // (lote 365) as auras e as magias que brilham também em pixel (antes só as do chão): desenhadas no quadro de pontinhos
    // e o resultado cai na camada de agora (c: a da tela ou a da névoa do jogador)
    const auras = [];
    for (const tk of sc.tokens) {
      if (!gm && tk.hidden) continue;
      for (const a of tk.auras) { if (!a.pub && !gm && !ownsTok(tk)) continue; auras.push([tk, a]); }
    }
    if (sc.por) try { PortaisArte.torce(c, ctx.canvas, sc); } catch (e) { console.warn(e); }      // (lote 466) o espaço entorta em volta do portal
    if (Acumulo.tem(sc)) Acumulo.luzes(c, sc);      // (lote 568)
    if (sc.doms || sc.bmd || sc.arg || sc.gue || sc.quedas || sc.por || ChaoAberto.ativo() || ChefeMais.temNoMapa(sc) || sc.tokens.some(k => (k.carga || k.acu || k.brilho) && (gm || !k.hidden))) emPixel(sc, () => GolpeArte.atras(emPx ? ctx : c, sc, gm), px, 16, null, c);      // (lote 454) a aura de quem carrega o golpe
    const temBrilho = sc.effects.some(e => !!(FX.P[e.fx] || FX.P.fogo).glow);
    if (auras.length || temBrilho) emPixel(sc, p2 => { const k = emPx ? ctx : c; for (const [tk, a] of auras) drawAura(k, tk, a, sc, p2); if (temBrilho) drawFx(k, sc, p2, t, true); }, px, 16, null, c, true);
    // os objetos de cenário ficam por baixo dos tokens (o guerreiro fica em cima da mesa, não embaixo dela)
    for (const tk of sc.tokens) if (tk.prop && (gm || (!tk.hidden && (!tk.armd || Armadilhas.ve(tk)) && tokNaoSumiu(tk)))) { if (tk.queimado) { c.save(); c.filter = 'brightness(0.3) sepia(0.7)'; drawProp(c, tk, sc, px, t); c.restore(); } else drawProp(c, tk, sc, px, t); }      // (lote 299: o que o fogo queimou fica carvão)
    drawHalos(c, sc, t);                                   // (lote 404)
    drawFumaca(c, sc, px, t);                              // (lote 48) a fumaça e as fagulhas, por cima dos objetos
    Vigia.desenharCena(c, sc);                             // (lote 151) o calor e os caminhos, por baixo dos cones (só o mestre, com a chave)
    Rondas.desenhar(c, sc, px);                            // (lote 121) as rotas e os cones dos guardas (o mestre; lote 132: e o cone revelado a um jogador)
    for (const tk of sc.tokens) if (tk.vivo && !tk.prop && (gm || (!tk.hidden && tokNaoSumiu(tk)))) { try { Vivo.atras(c, tk, sc, px); } catch (e) { console.error(e); } }      // (lote 391) o corpo e os tentáculos, embaixo
    for (const tk of sc.tokens) if (!tk.prop && (gm || (!tk.hidden && tokNaoSumiu(tk))) && !(tk.vivo && Vivo.semCorpo(tk)) && !Mortes.em(tk)) { const inteiro = x => { Roupas.atras(x, tk, sc, px); drawTokenBody(x, tk, sc, px); Roupas.frente(x, tk, sc, px); }; if (tk.cort) Metade.corpo(c, tk, sc, px, inteiro); else inteiro(c); }      // (lote 133) a roupa: a capa atrás, o resto por cima
    for (const tk of sc.tokens) if (!tk.prop && (gm || (!tk.hidden && tokNaoSumiu(tk))) && !Entradas.oculto(tk) && !Mortes.em(tk)) drawTokenTop(c, tk, sc, px);
    if (typeof Vivo !== 'undefined') { try { Vivo.frente(c, sc, px); } catch (e) { console.error(e); } }
    if (typeof ChefeArena !== 'undefined') { try { ChefeArena.desenhar(c, sc); } catch (e) { console.error(e); } }      // (lote 415) as correntes e os ícones da arena do chefe      // (lote 391) o aviso, o impacto, o chão que racha
    Rondas.selos(c, sc, px);
    Roupas.selos(c, sc, px);                               // (lote 133) o "??" do disfarçado perto de alguém da mesma roupa (só o mestre)                               // (lote 121) o "?" e o "!" dos guardas e de quem é visto (lote 132: idem)
  }
  // Um objeto de cenário: o desenho dele (o oculto, para o mestre, esmaecido e com o olho riscado)
  function drawProp(c, tk, sc, px, t) {
    if (!tk.vo && !sc.tors) { const [x0, y0] = tokC(tk, sc), m0 = Math.max(...tokWH(tk)) * sc.cell; if (!naVista(x0, y0, m0 * 1.2 + sc.cell * 3)) return; }      // (lote 593) o objeto de outro andar, fora da tela
    c.save();
    if (tk.hidden) c.globalAlpha = 0.55; else if (tk.esp && Espiritual.apagado(tk)) c.globalAlpha = 0.45; else if (tk.armd && Armadilhas.armada(tk)) c.globalAlpha = 0.75;      // (lote 432) armada: meio apagada, para quem pôs
    if (sc.tors) { const [w, hh] = tokWH(tk); Tornado.noToken(c, tk, tk.x + w * sc.cell / 2, tk.y + hh * sc.cell / 2); }
    if (tk.vo) { const [w, hh] = tokWH(tk); Arremesso.noToken(c, tk, tk.x + w * sc.cell / 2, tk.y + hh * sc.cell / 2, Math.min(w, hh) * sc.cell / 2); }      // (lote 441)
    Props.draw(c, tk, sc, t);
    c.restore();
    if (tk.hidden && isGM()) { const s = Math.min(...tokWH(tk)) * sc.cell; badge(c, tk.x + s * 0.14, tk.y + s * 0.14, clamp(s * 0.3, 14 * px, 24 * px), '#3a4154', 'eyeOff', px); }
  }
  /* O brilho que tremula das chamas: um clarão quente, que cresce e diminui sem ritmo certo, dentro do que a luz
     alcança (o polígono dela, que as paredes cortam). Só com a cena em penumbra ou no escuro. */
  const brilhos = new Map();
  function brilhoSpr(c) {
    let cv0 = brilhos.get(c); if (cv0) return cv0;
    cv0 = document.createElement('canvas'); cv0.width = cv0.height = 128;
    const g = cv0.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, hexA(c, 0.22)); gr.addColorStop(0.45, hexA(c, 0.11)); gr.addColorStop(1, hexA(c, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    if (brilhos.size > 40) brilhos.clear();
    brilhos.set(c, cv0); return cv0;
  }
  function drawFlicker(sc, t) {
    const fl = Vision.out.flick;
    if (!fl.length || sc.light === 'claro') return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const f of fl) {
      if (!naVista(f.x, f.y, f.r)) continue;                 // (lote 249) a luz fora da tela não pisca
      const k = hashStr(String(f.k)) % 97, n = 0.5 + 0.28 * Math.sin(t * 7.3 + k) + 0.22 * Math.sin(t * 12.9 + k * 1.7);
      if (!f.path) { const p = new Path2D(); p.moveTo(f.poly[0], f.poly[1]); for (let i = 2; i < f.poly.length; i += 2) p.lineTo(f.poly[i], f.poly[i + 1]); p.closePath(); f.path = p; }
      ctx.save();
      ctx.clip(f.path);
      const r = f.r * (0.9 + 0.1 * n);
      // (lote 249) o brilho pronto da cor (um só por cor), com a força pela transparência — antes, um gradiente novo por luz a cada quadro
      ctx.globalAlpha = Math.max(0, Math.min(1, (0.1 + 0.12 * n) / 0.22));
      ctx.drawImage(brilhoSpr(f.c), f.x - r, f.y - r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWalls(sc, px) {
    const active = App.tool === 'wall', pieces = Walls.of(sc).pieces;
    ctx.save();
    ctx.lineCap = 'round';
    for (const w of sc.walls) {
      if (w.mrc && !active) continue;      // (lote 569) o muro do pincel: a pedra já aparece
      if (w.lado) { ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = w.lado === 'e' ? '#8fd8ff' : '#ff9ac8'; ctx.lineWidth = 10 * px; ctx.setLineDash([3 * px, 8 * px]); ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); ctx.restore(); }      // (lote 481) a parede que só existe de um lado
      const sel = selHas('walls', w.id), door = w.k === 'door';
      ctx.globalAlpha = active || sel ? 1 : 0.5;
      // parede: âmbar; porta: azul (tracejada se aberta); secreta: lilás; janela: ciano pontilhado; cortina: roxo tracejado curto.
      // Janela e cortina abertas ficam com o mesmo traço, mais espaçado.
      const open = wallOpen(w);
      ctx.setLineDash(door ? (open ? [6 * px, 6 * px] : []) : w.k === 'window' ? [2 * px, (open ? 11 : 5) * px] : w.k === 'veil' ? (open ? [9 * px, 11 * px] : [9 * px, 4 * px, 2 * px, 4 * px]) : w.k === 'mureta' ? [12 * px, 3 * px, 2 * px, 3 * px] : []);
      // Parede comum: só os trechos que sobraram dela (onde há uma abertura por cima, o traço é o da abertura).
      const pcs = pieces.get(w.id);
      ctx.beginPath();
      if (pcs) for (const q of pcs) { ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); }
      else { ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); }
      ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 5.5 * px; ctx.stroke();
      ctx.strokeStyle = sel ? '#ffffff' : door ? (w.secret ? '#e39bff' : w.locked ? '#ff8c7e' : '#7fd1ff') : w.k === 'window' ? '#8fe9ff' : w.k === 'veil' ? '#b79bff' : w.k === 'mureta' ? '#a8e08a' : '#f0c26a';
      ctx.lineWidth = 2.6 * px; ctx.stroke();
      if (active || sel) {
        ctx.setLineDash([]);
        ctx.fillStyle = sel ? '#ffffff' : '#f0c26a';
        for (const [x, y] of [[w.x1, w.y1], [w.x2, w.y2]]) { ctx.beginPath(); ctx.arc(x, y, (sel ? 5 : 3.2) * px, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1 * px; ctx.stroke(); }
      }
    }
    ctx.restore();
  }

  function drawLights(sc, px) {
    for (const l of sc.lights) {
      const sel = selHas('lights', l.id);
      if (sel || App.tool === 'light') {
        ctx.save();
        ctx.strokeStyle = hexA(l.c, 0.9); ctx.lineWidth = 1.4 * px;
        ctx.setLineDash([7 * px, 6 * px]); ctx.beginPath(); ctx.arc(l.x, l.y, l.dim * sc.cell, 0, TAU); ctx.stroke();
        ctx.setLineDash([2 * px, 5 * px]); ctx.beginPath(); ctx.arc(l.x, l.y, l.bright * sc.cell, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      const r = 11 * px;
      ctx.fillStyle = l.on ? l.c : '#566074';
      ctx.beginPath(); ctx.arc(l.x, l.y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = sel ? '#ffffff' : 'rgba(10,12,18,0.85)'; ctx.lineWidth = (sel ? 2.2 : 1.4) * px; ctx.stroke();
      const k = 14 * px / 24;
      ctx.translate(l.x - 12 * k, l.y - 12 * k); ctx.scale(k, k);
      ctx.strokeStyle = '#1b1608'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.stroke(iconPath('light'));
      ctx.restore();
    }
  }

  function drawSelection(sc, px) {
    ctx.save();
    for (const s of App.sel) {
      const o = Store.get(s.c, s.id);
      if (!o) continue;
      ctx.setLineDash([]);
      if (s.c === 'tokens') {
        const [cx, cy, half] = tokC(o, sc);
        if (ehRet(o)) { const [w, h] = tokWH(o), m = 1.5 * px; ctx.beginPath(); ctx.rect(o.x - m, o.y - m, w * sc.cell + 2 * m, h * sc.cell + 2 * m); }     // (lote 121) o objeto comprido
        else tokPath(ctx, o.shape, cx, cy, half + 1.5 * px);
        ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4.5 * px; ctx.stroke();
        ctx.strokeStyle = theme.lamp; ctx.lineWidth = 2.2 * px; ctx.stroke();
      } else if (s.c === 'shapes') {
        const b = shapeBBox(o), m = (o.sw || 0) / 2 + 4 * px;
        ctx.setLineDash([6 * px, 4 * px]);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3 * px; ctx.strokeRect(b.x - m, b.y - m, b.w + m * 2, b.h + m * 2);
        ctx.strokeStyle = theme.lamp; ctx.lineWidth = 1.5 * px; ctx.strokeRect(b.x - m, b.y - m, b.w + m * 2, b.h + m * 2);
      } else if (s.c === 'effects') {
        const g = FX.geom(o, sc);
        ctx.setLineDash([7 * px, 5 * px]);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3.5 * px; ctx.stroke(g.path);
        ctx.strokeStyle = theme.lamp; ctx.lineWidth = 1.8 * px; ctx.stroke(g.path);
        // (lote 7) o portal selecionado: a linha que liga a entrada à saída
        if (g.x2 != null) { ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x2, g.y2); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3 * px; ctx.stroke(); ctx.strokeStyle = theme.lamp; ctx.lineWidth = 1.4 * px; ctx.stroke(); }
      }
    }
    ctx.setLineDash([]);
    { const b = Tools.bordaAgora && Tools.bordaAgora(); if (b) label(ctx, b.txt, b.x, b.y - 22 * px, px, { size: 15 }); }      // (lote 426) o tamanho, enquanto se puxa a borda
    for (const hd of Tools.handles()) {
      ctx.beginPath();
      if (hd.round) ctx.arc(hd.x, hd.y, 5.5 * px, 0, TAU); else ctx.rect(hd.x - 4.5 * px, hd.y - 4.5 * px, 9 * px, 9 * px);
      ctx.fillStyle = hd.round ? theme.lamp : '#ffffff'; ctx.fill();
      ctx.strokeStyle = 'rgba(8,10,16,0.9)'; ctx.lineWidth = 1.4 * px; ctx.stroke();
    }
    ctx.restore();
  }

  function drawTurnRing(sc, px) {
    const tn = sc.turn;
    if (!tn.on || !tn.cur) return;
    if (!isGM() && !can('turns')) return;
    const e = tn.list.find(x => x.id === tn.cur);
    if (!e || (e.inv && !isGM())) return;          // (a vez de uma linha invisível não aparece para os jogadores)
    // (na vez da faixa de um grupo, o anel vai em cada token dela; lote 8: na vez do real de um Clone, também nas cópias)
    const naVez = [];
    for (const t of turnToks(e)) for (const k of grupoDoClone(t, sc)) if (!naVez.includes(k)) naVez.push(k);
    for (const t of naVez) {
      if (!tokShown(t, sc)) continue;
      const [cx, cy, half] = tokC(t, sc);
      ctx.save();
      tokPath(ctx, t.shape, cx, cy, half + 6 * px);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5 * px; ctx.stroke();
      ctx.strokeStyle = theme.lamp; ctx.lineWidth = 2.5 * px; ctx.setLineDash([10 * px, 6 * px]); ctx.stroke();
      ctx.restore();
    }
  }

  // Linha de medição com a distância total na ponta.
  function drawMeasure(pts, sc, px, color, extra) {
    if (!pts || pts.length < 4) return;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 5 * px; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 2.4 * px; ctx.setLineDash([9 * px, 6 * px]); ctx.stroke();
    ctx.setLineDash([]);
    let total = 0;
    for (let i = 0; i < pts.length; i += 2) {
      if (i) total += gridDist(sc, pts[i - 2], pts[i - 1], pts[i], pts[i + 1]);
      ctx.beginPath(); ctx.arc(pts[i], pts[i + 1], 4 * px, 0, TAU);
      ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1.2 * px; ctx.stroke();
    }
    const n = pts.length;
    // (lote 18) o relevo: a subida que custa movimento, o penhasco que só se escala e a queda
    const rel = typeof Relevo !== 'undefined' ? Relevo.rotulo(sc, total, pts) : '';
    label(ctx, distLabel(sc, total) + rel + (extra || ''), pts[n - 2], pts[n - 1] - 22 * px, px, { stroke: color });
    ctx.restore();
  }

  function drawPings(sc, px, now) {
    if (!App.pings.length) return;
    App.pings = App.pings.filter(p => now - p.t0 < 3200);
    const still = reduce.matches;
    ctx.save();
    for (const p of App.pings) {
      const age = (now - p.t0) / 1000;
      const out = age > 2.6 ? Math.max(0, (3.2 - age) / 0.6) : 1;
      for (let k = 0; k < 3; k++) {
        const f = still ? 0.3 + k * 0.3 : ((age * 0.8 - k * 0.3) % 1.1) / 1.1;
        if (f < 0) continue;
        const r = sc.cell * (0.2 + f * 1.25);
        ctx.globalAlpha = (1 - f) * out;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5 * px; ctx.stroke();
        ctx.strokeStyle = p.c; ctx.lineWidth = 2.6 * px; ctx.stroke();
      }
      ctx.globalAlpha = out;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5 * px, 0, TAU); ctx.fillStyle = p.c; ctx.fill();
      label(ctx, p.n, p.x, p.y - sc.cell * 0.2 - 20 * px, px, { stroke: p.c });
    }
    ctx.restore();
  }

  /* (lote 243 / 246) O efeito de usar uma habilidade, em pixel, na cor do elemento. f.an escolhe a animação:
     projéteis (tiro, flecha, faca, bola, pedra, raio) voam de quem usou até o alvo e estouram; corpo a corpo (corte,
     estocada, impacto, garra) acontecem no alvo; área (explosao, onda, chuva, nevoa, raioceu) no centro da área; cura e
     buffs (cura, escudo, aura) em quem recebe. Cada uma dura ~1,1 s (a chuva, 1,5 s). */
  const FX_DUR = Object.assign({ chuva: 1500, nevoa: 1500, aura: 1300, bala: 800 }, Golpes.DUR);
  const PROJ = { tiro: 1, flecha: 1, faca: 1, bola: 1, pedra: 1, raio: 1, bala: 1 };
  /* (lote 304) A magia com o jeito do elemento, o contato com o chão e a luz. Por cima da animação escolhida (tiro, bola,
     onda…): no caminho, o rastro do elemento; no impacto, o efeito dele (labareda, cristais, raio do céu, respingo, pedras,
     cipós, redemoinho, coluna de luz, tentáculos de sombra, anéis rosa); no chão, a onda de poeira (ou o respingo, se cair
     na água); e a luz da magia, que clareia em volta por um instante. Tudo em pontos (passa pelo pixel da cena). */
  function tempoDoImpacto(f) { if (Explosoes.tem(f.an)) return Explosoes.espera(f.an); const an = f.an || 'tiro', dur = FX_DUR[an] || 1100; if (Golpes.VOO[an]) return f.x1 != null ? Golpes.VOO[an] * dur : 0; return PROJ[an] && f.x1 != null ? (an === 'raio' ? 0.3 : 0.42) * dur : 0; }
  const EL_COR = { FOGO: ['#ffe27a', '#ff9a3a', '#e0482a', '#6a5a58'], GELO: ['#ffffff', '#bfe8ff', '#6fb8e8', '#3a78b0'], TROVAO: ['#ffffff', '#fff27a', '#9fd8ff', '#5a7aff'],
    AGUA: ['#ffffff', '#9fd8ff', '#4f9ae0', '#2a5a9a'], PLANTA: ['#c8f07a', '#7fc84a', '#3f8a35', '#6a4a2a'], VENTO: ['#ffffff', '#e0f0f0', '#b8d8d0', '#90b0a8'],
    LUZ: ['#ffffff', '#fff6c8', '#ffe27a', '#ffc84a'], SOMBRAS: ['#9a6ac8', '#5a3a7a', '#2a1a3a', '#0e0814'], PSI: ['#ffd0f0', '#ff8ad8', '#d050b0', '#7a2a7a'],
    PEDRA: ['#d8c8a8', '#a8907a', '#7a6a58', '#4a3e34'] };
  function elFx(f, now, sq, zig, q, C) {
    const el = f.el, pal = EL_COR[el] || null, sc = Store.scene();
    if (!pal && !f.td) return;
    const an = f.an || 'tiro', ti = f.t0 + tempoDoImpacto(f), e = (now - ti) / 1000;
    const tx = f.x1 != null ? f.x1 : f.x0, ty = f.y1 != null ? f.y1 : f.y0, R = C * (f.r ? Math.max(0.8, f.r) : 0.9);
    const rnd = i => { const v = Math.sin(i * 12.9898 + f.seed * 78.233) * 43758.5453; return v - Math.floor(v); };
    const P = pal || EL_COR.PEDRA;
    // ---- no caminho: o rastro ----
    if (e < 0 && f.x1 != null) {
      const k = Math.max(0, (now - f.t0) / Math.max(1, ti - f.t0)), x = f.x0 + (tx - f.x0) * k, y = f.y0 + (ty - f.y0) * k;
      luz(x, y, C * 1.2, P[1], 0.35);
      for (let i = 0; i < 10; i++) {
        const back = rnd(i) * 0.22, kk = Math.max(0, k - back), bx = f.x0 + (tx - f.x0) * kk, by = f.y0 + (ty - f.y0) * kk, vida = back / 0.22;
        let dx = (rnd(i + 3) - 0.5) * q * 2, dy = (rnd(i + 5) - 0.5) * q * 2;
        if (el === 'FOGO') dy -= vida * C * 0.5; else if (el === 'AGUA' || el === 'GELO') dy += vida * C * 0.5; else if (el === 'SOMBRAS') dy -= vida * C * 0.25; else if (el === 'VENTO') { const a = vida * 9 + i; dx += Math.cos(a) * q * 2; dy += Math.sin(a) * q * 2; }
        sq(bx + dx, by + dy, q * (el === 'GELO' || el === 'LUZ' ? 0.6 : 0.8), P[Math.min(3, Math.floor(vida * 4))], 1 - vida);
      }
      return;
    }
    if (e < 0 || e > 1.5) return;
    const fade = Math.max(0, 1 - e / 1.5);
    // ---- a luz da magia ----
    if (pal) luz(tx, ty, Math.max(R, C) * 1.7, el === 'SOMBRAS' ? '#2a1a3a' : P[1], (el === 'SOMBRAS' ? 0 : 0.32) * Math.max(0, 1 - e / 0.8));
    // ---- o chão: a onda de poeira (ou o respingo na água) ----
    { const naAgua = (() => { try { const cv = sc && sc.px ? PixelMapa.canvasDe(sc) : null, fx = cv && cv._fx; if (!fx || !fx.lab) return false; const k2 = sc.cols * sc.cell / cv.width, xx = Math.round(tx / k2), yy = Math.round(ty / k2); return fx.lab[yy * fx.PW + xx] === 97; } catch (er) { return false; } })();
      const u = Math.min(1, e / 0.6), rr = Math.max(R, C * 0.8) * (0.5 + u * 0.9), n = 26;
      if (u < 1) for (let i = 0; i < n; i++) { const a = i / n * TAU, j = rnd(i + 11) * q; sq(tx + Math.cos(a) * (rr + j), ty + C * 0.25 + Math.sin(a) * (rr + j) * 0.45, q * (naAgua ? 0.7 : 0.9), naAgua ? (i % 2 ? '#ffffff' : '#bfe8ff') : (i % 3 ? '#b8a684' : '#8a7a60'), (1 - u) * 0.8); }
      if (naAgua && e < 0.8) for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.15 + rnd(i) * 0.7), v = C * (0.6 + rnd(i + 1)), tt = e * 1.6; sq(tx + Math.cos(a) * v * tt, ty + Math.sin(a) * v * tt + C * 2.2 * tt * tt, q * 0.7, '#e8f6ff', 1 - e / 0.8); }
    }
    if (!pal) return;
    // ---- o elemento ----
    const N = Math.round(6 + Math.min(14, (R / C) * 4));
    if (el === 'FOGO') {
      for (let i = 0; i < N; i++) {
        const a = rnd(i) * TAU, d = Math.sqrt(rnd(i + 1)) * R * 0.8, bx = tx + Math.cos(a) * d, by = ty + Math.sin(a) * d * 0.7, h = C * (0.5 + rnd(i + 2) * 0.7) * Math.min(1, e * 4) * fade;
        for (let k = 0; k < 6; k++) { const kk = k / 6, w = q * (1.8 - kk * 1.4), fl = Math.sin(now / 60 + i * 3 + k) * q * 0.4 * kk; sq(bx + fl, by - h * kk, w, P[Math.min(3, Math.floor(kk * 3.2))], fade); }
      }
      for (let i = 0; i < 12; i++) { const tt = (e * 1.3 + rnd(i + 7)) % 1, a = rnd(i + 9) * TAU; sq(tx + Math.cos(a) * R * 0.5 + Math.sin(tt * 8 + i) * q, ty - tt * C * 2, q * 0.5, tt < 0.5 ? P[0] : P[1], (1 - tt) * fade); }
    } else if (el === 'GELO') {
      const cresce = Math.min(1, e / 0.35), quebra = e > 0.9 ? (e - 0.9) / 0.6 : 0;
      for (let i = 0; i < N; i++) { const a = i / N * TAU + rnd(i) * 0.4, L = R * (0.45 + rnd(i + 1) * 0.5) * cresce;
        for (let k = 0; k < 7; k++) { const kk = k / 7, d = L * kk, dd = quebra * C * rnd(i + k) * 0.8; sq(tx + Math.cos(a) * d + Math.cos(a) * dd, ty + Math.sin(a) * d * 0.8 + Math.sin(a) * dd + quebra * quebra * C, q * (1.4 - kk), k % 2 ? P[1] : P[0], 1 - quebra); } }
    } else if (el === 'TROVAO') {
      for (const t0 of [0, 0.18, 0.4]) { const u = e - t0; if (u < 0 || u > 0.2) continue; const ox = (rnd(t0 * 10) - 0.5) * R; zig(tx + ox + C * 0.6, ty - C * 7, tx + ox * 0.3, ty, 10, C * 0.5, P[0], Math.max(2, q * 0.9), f.seed + t0 * 50); zig(tx + ox + C * 0.6, ty - C * 7, tx + ox * 0.3, ty, 10, C * 0.5, P[2], Math.max(1, q * 0.4), f.seed + t0 * 50); if (sc && !App.tela) App.tela = { k: 'clarao', t0: performance.now() - 250 }; }
      for (let i = 0; i < 14; i++) { const a = rnd(i) * TAU, d = R * rnd(i + 2) * Math.min(1, e * 3); if (Math.sin(now / 40 + i * 5) > 0.2) sq(tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.7, q * 0.6, i % 2 ? P[1] : P[2], fade); }
    } else if (el === 'AGUA') {
      for (let i = 0; i < N + 6; i++) { const a = -Math.PI * rnd(i), v = C * (0.8 + rnd(i + 1) * 1.4), tt = Math.min(e, 1); const x = tx + Math.cos(a) * v * tt * (rnd(i + 4) < 0.5 ? -1 : 1), y = ty + Math.sin(a) * v * tt + C * 2.6 * tt * tt; sq(x, y, q * 0.8, i % 3 ? P[1] : P[0], fade); }
      for (let r2 = 0; r2 < 2; r2++) { const u = Math.min(1, (e - r2 * 0.25) / 0.9); if (u <= 0) continue; const rr = R * (0.3 + u), n = 30; for (let i = 0; i < n; i++) { const a = i / n * TAU; sq(tx + Math.cos(a) * rr, ty + Math.sin(a) * rr * 0.5, q * 0.6, P[1], (1 - u) * 0.8); } }
    } else if (el === 'PEDRA' || (f.td === 'forca' && !el)) {
      for (let i = 0; i < N; i++) { const a = -Math.PI * (0.1 + rnd(i) * 0.8), v = C * (1 + rnd(i + 1) * 1.6), tt = Math.min(e, 1.1); const x = tx + Math.cos(a) * v * tt * (i % 2 ? 1 : -1), y = ty + Math.sin(a) * v * tt + C * 3.2 * tt * tt; if (y < ty + C * 0.4) sq(x, y, q * (1 + rnd(i + 3)), P[1 + (i % 3)], fade); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, u = Math.min(1, e / 1.2), rr = R * (0.4 + u * 0.8); ctx.globalAlpha = 0.45 * (1 - u); ctx.fillStyle = '#b8a888'; const s2 = C * (0.4 + u * 0.5); ctx.fillRect(Math.round(tx + Math.cos(a) * rr - s2 / 2), Math.round(ty + Math.sin(a) * rr * 0.5 - s2 / 2), Math.round(s2), Math.round(s2)); }
    } else if (el === 'PLANTA') {
      for (let i = 0; i < N; i++) { const a = i / N * TAU + rnd(i), L = R * (0.5 + rnd(i + 1) * 0.6) * Math.min(1, e / 0.5), cv0 = (rnd(i + 2) - 0.5) * 2;
        for (let k = 0; k < 9; k++) { const kk = k / 9, d = L * kk, aa = a + cv0 * kk * 1.2; const x = tx + Math.cos(aa) * d, y = ty + Math.sin(aa) * d * 0.75; if (d > L) break; sq(x, y, q * 0.8, P[k === 8 ? 0 : 2], fade); if (k % 3 === 2) sq(x + q, y - q, q * 0.7, P[1], fade); } }
    } else if (el === 'VENTO') {
      for (let i = 0; i < 28; i++) { const u = (i / 28 + e * 0.6) % 1, a = u * TAU * 3 + e * 9, rr = R * (0.2 + u * 0.8); sq(tx + Math.cos(a) * rr, ty - u * C * 2.2 + Math.sin(a) * rr * 0.3, q * 0.7, i % 3 ? P[1] : P[0], fade * (1 - u * 0.5)); }
      for (let i = 0; i < 6; i++) { const u = (e * 0.8 + i / 6) % 1, a = u * TAU * 2 + i; sq(tx + Math.cos(a) * R * 0.9, ty - u * C * 1.5, q * 0.6, i % 2 ? '#7fb24a' : '#b8862a', fade); }
    } else if (el === 'LUZ') {
      const w = Math.max(C * 0.6, R * 0.6) * (1 - Math.min(1, e / 1.2) * 0.6);
      ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = P[1]; ctx.fillRect(Math.round(tx - w / 2), Math.round(ty - C * 8), Math.round(w), Math.round(C * 8));
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = P[0]; ctx.fillRect(Math.round(tx - w / 5), Math.round(ty - C * 8), Math.round(w / 2.5), Math.round(C * 8));
      for (let i = 0; i < 14; i++) { const a = rnd(i) * TAU, d = R * rnd(i + 1); if (Math.sin(now / 70 + i * 4) > 0.3) sq(tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.7 - e * C * 0.6, q * 0.6, P[0], fade); }
    } else if (el === 'SOMBRAS') {
      const u = Math.min(1, e / 0.5), volta = e > 1 ? (e - 1) / 0.5 : 0;
      for (let i = 0; i < N; i++) { const a = i / N * TAU + rnd(i) * 0.5, L = R * (0.6 + rnd(i + 1) * 0.5) * u * (1 - volta);
        for (let k = 0; k < 8; k++) { const kk = k / 8, d = L * kk, aa = a + Math.sin(now / 160 + i + kk * 4) * 0.35; sq(tx + Math.cos(aa) * d, ty + Math.sin(aa) * d * 0.7, q * (1.3 - kk), P[2 + (k % 2)], 0.9 * fade); } }
      ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#0e0814'; ctx.beginPath(); ctx.ellipse(tx, ty, R * u, R * u * 0.6, 0, 0, TAU); ctx.fill();
    } else if (el === 'PSI') {
      for (let r2 = 0; r2 < 4; r2++) { const u = ((e * 1.2 + r2 / 4) % 1), rr = R * (0.2 + u), n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU; if ((i + r2) % 2) continue; sq(tx + Math.cos(a) * rr, ty + Math.sin(a) * rr * 0.6, q * 0.6, P[r2 % 3], (1 - u) * fade); } }
      for (let i = 0; i < 8; i++) { const a = rnd(i) * TAU + e * 2, d = R * 0.5 * rnd(i + 1); sq(tx + Math.cos(a) * d, ty + Math.sin(a) * d - e * C * 0.4, q * 0.6, P[0], fade); }
    }
    ctx.globalAlpha = 1;
  }
  // a luz da magia: um brilho que soma (clareia o que está em volta), em pontos
  function luz(x, y, r, cor, a) {
    if (!(a > 0.01)) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
  }
  /* (lote 434) A corrente: do alvo que levou o golpe sai um arco para o próximo, um depois do outro. No Trovão, um raio que
     treme e se ramifica, com faíscas em quem leva; nos outros elementos, uma bola que salta e o golpe do elemento nela. */
  function cadeiaFx(f, now, sq, zig, q, C, still) {
    const P = EL_COR[f.el] || ['#ffffff', f.c || '#ffd27a', f.c || '#ffd27a', f.c || '#ffd27a'], t0 = f.t0 + tempoDoImpacto(f) + 350, raio = f.el === 'TROVAO' || f.el === 'LUZ', L = [[f.x1, f.y1]].concat(f.cad);
    for (let i = 1; i < L.length; i++) {
      const e = (now - t0 - (i - 1) * 190) / 1000; if (e < 0 || e > 1.4) continue;
      const [xa, ya] = L[i - 1], [xb, yb] = L[i], k = still ? 1 : Math.min(1, e / 0.16), vida = 1 - Math.max(0, e - 0.75) / 0.65, x = xa + (xb - xa) * k, y = ya + (yb - ya) * k, tic = Math.floor(now / 55), sd = f.seed + i * 3.7;
      if (raio) {
        if (vida > 0 && (still || (tic + i) % 5 || e < 0.3)) {
          luz((xa + x) / 2, (ya + y) / 2, C * 1.6, P[2], 0.3 * vida); ctx.globalAlpha = 0.55 * vida; zig(xa, ya, x, y, 9, C * 0.34, P[3], q * 1.5, sd + tic * 0.37); ctx.globalAlpha = vida; zig(xa, ya, x, y, 9, C * 0.34, P[2], q * 0.8, sd + tic * 0.37); zig(xa, ya, x, y, 9, C * 0.34, P[0], q * 0.35, sd + tic * 0.37);
          zig(xa, ya, x, y, 7, C * 0.55, P[1], q * 0.3, sd + tic * 0.61);
          const m = 0.35 + ((tic * 7) % 5) * 0.08, mx = xa + (x - xa) * m, my = ya + (y - ya) * m, a = Math.atan2(yb - ya, xb - xa) + ((tic % 2) ? 1 : -1); zig(mx, my, mx + Math.cos(a) * C * 0.7, my + Math.sin(a) * C * 0.7, 4, C * 0.14, P[2], q * 0.35, sd + tic);
        }
        if (k >= 1) { const u = Math.min(1, (e - 0.16) / 0.9); if (u < 0.25) luz(xb, yb, C * 1.5, P[0], 0.6 * (1 - u * 4)); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + sd, d = C * (0.35 + ((j * 7) % 5) * 0.12) * (0.4 + u); if ((j + tic) % 3) sq(xb + Math.cos(a) * d, yb + Math.sin(a) * d * 0.8, q * 0.55, j % 2 ? P[1] : P[2], 1 - u); }
          if (u < 1) for (let j = 0; j < 3; j++) { const a = tic * 0.9 + j * 2.1; zig(xb + Math.cos(a) * C * 0.45, yb + Math.sin(a) * C * 0.45, xb + Math.cos(a + 1.6) * C * 0.45, yb + Math.sin(a + 1.6) * C * 0.45, 5, C * 0.12, P[j % 2 ? 0 : 2], q * 0.35, sd + j + tic); } }
        ctx.globalAlpha = 1; continue;
      }
      if (k < 1) { const alto = Math.sin(k * Math.PI) * C * 0.6; for (let j = 5; j >= 0; j--) { const kk = Math.max(0, k - j * 0.07); sq(xa + (xb - xa) * kk, ya + (yb - ya) * kk - Math.sin(kk * Math.PI) * C * 0.6, q * (2 - j * 0.25), P[Math.min(3, j >> 1)], 1 - j * 0.14); } luz(x, y - alto, C, P[1], 0.35); }
      else elFx({ el: f.el, td: f.td, an: 'explosao', x0: xb, y0: yb, x1: null, y1: null, t0: t0 + (i - 1) * 190 + 160, seed: sd, r: 0 }, now, sq, zig, q, C);
    }
    ctx.globalAlpha = 1;
  }
  function drawHabFx(sc, px, now) {
    if (!App.habFx || !App.habFx.length) return;
    App.habFx = App.habFx.filter(f => now - f.t0 < Math.max(FX_DUR[f.an] || Explosoes.dur(f.an) || 1100, f.el || f.td ? tempoDoImpacto(f) + 1500 : 0, f.cad ? tempoDoImpacto(f) + 350 + f.cad.length * 190 + 1500 : 0));
    const still = reduce.matches, q = Math.max(3, sc.cell * 0.12), C = sc.cell;
    const sq = (x, y, s, cor, al) => { ctx.globalAlpha = al == null ? 1 : Math.max(0, al); ctx.fillStyle = cor; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.round(s), Math.round(s)); };
    const zig = (xa, ya, xb, yb, n, amp, cor, w, seed) => { ctx.beginPath(); ctx.moveTo(xa, ya); for (let i = 1; i < n; i++) { const k = i / n, d = (((i * 7919 + Math.floor(seed * 100)) % 13) / 6.5 - 1) * amp; const nx = -(yb - ya), ny = xb - xa, L = Math.hypot(nx, ny) || 1; ctx.lineTo(xa + (xb - xa) * k + nx / L * d, ya + (yb - ya) * k + ny / L * d); } ctx.lineTo(xb, yb); ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.stroke(); };
    ctx.save();
    for (const f of App.habFx) {
      if (!f.sm) { f.sm = 1; Sons.fx(f, tempoDoImpacto(f)); }      // (lote 528) o som, uma vez
      if (now < f.t0 - 60) continue;      // (lote 509) a onda do chefe: cada ponto tem a hora dele
      const an = f.an || 'tiro', dur = FX_DUR[an] || 1100, age = Math.max(0, Math.min(1, (now - f.t0) / dur)), cor = f.c || '#ffd27a';
      const tx = f.x1 != null ? f.x1 : f.x0, ty = f.y1 != null ? f.y1 : f.y0, voa = PROJ[an] && f.x1 != null, voo = voa ? (an === 'raio' ? 0.3 : an === 'bala' ? 0.16 : 0.42) : 0;
      const R0 = C * (f.r ? Math.max(0.8, f.r) : 0.9) * (f.cs ? 0.45 + Math.min(1, age * 1.6) * 0.75 : 1);      // (lote 399) a área que cresce depois dos dados
      // (lote 426) os golpes novos moram no 06f-golpes.js
      if (Explosoes.tem(an)) { try { Explosoes.desenhar(ctx, an, { ms: now - f.t0, C, q, sq, tx, ty, R0, seed: f.seed || 1, f, parado: still }); } catch (e) { /* enfeite */ } ctx.globalAlpha = 1; continue; }      // (lote 498)
      if (Golpes.tem(an)) { try { Golpes.desenhar(ctx, an, { now, age, C, q, sq, x0: f.x0, y0: f.y0, x1: f.x1, tx, ty, R0, seed: f.seed || 1, cor, er: f.er, np: f.np, nt: f.nt, parado: still }); } catch (e) { /* enfeite */ } continue; }
      // ---- o voo ----
      if (voa && age < voo && !still) {
        const k = age / voo, ang = Math.atan2(ty - f.y0, tx - f.x0);
        const at = kk => [f.x0 + (tx - f.x0) * kk, f.y0 + (ty - f.y0) * kk - (an === 'pedra' ? Math.sin(kk * Math.PI) * C * 1.6 : 0)];
        const [x, y] = at(k);
        // (lote 318) a bala: o clarão no cano e o risco de luz voando
        if (an === 'bala') {
          if (k < 0.6) { const ang0 = ang; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(f.x0 + Math.cos(ang0) * C * 0.45, f.y0 + Math.sin(ang0) * C * 0.45, q * (2.4 - k * 2), 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(f.x0 + Math.cos(ang0) * C * 0.45, f.y0 + Math.sin(ang0) * C * 0.45, q * (1.4 - k), 0, TAU); ctx.fill(); }
          const [xa, ya] = at(Math.max(0, k - 0.35)); ctx.globalAlpha = 1; ctx.lineCap = 'round';
          ctx.strokeStyle = cor; ctx.lineWidth = q * 0.9; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(x, y); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = q * 0.35; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(x, y); ctx.stroke(); ctx.lineCap = 'butt';
          continue;
        }
        if (an === 'raio') { for (let j = 0; j < 2; j++) zig(f.x0, f.y0, tx, ty, 9, C * 0.35, j ? '#ffffff' : cor, (j ? 1.5 : 4) * px, f.seed + j + Math.floor(now / 60)); ctx.globalAlpha = 1; continue; }
        if (an === 'flecha') {
          ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.fillStyle = '#d9c7a0'; ctx.fillRect(-C * 0.5, -q * 0.25, C * 0.5, q * 0.5);
          ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(q * 1.4, 0); ctx.lineTo(0, -q * 0.8); ctx.lineTo(0, q * 0.8); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(-C * 0.5, -q * 0.7, q, q * 0.45); ctx.fillRect(-C * 0.5, q * 0.25, q, q * 0.45);
          ctx.restore(); continue;
        }
        if (an === 'faca') { ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(k * 18); ctx.fillStyle = '#e8eef5'; ctx.fillRect(-q * 1.6, -q * 0.3, q * 3.2, q * 0.6); ctx.fillStyle = cor; ctx.fillRect(-q * 1.6, -q * 0.3, q, q * 0.6); ctx.restore(); continue; }
        if (an === 'bola') {
          for (let i = 6; i >= 0; i--) { const [xx, yy] = at(Math.max(0, k - i * 0.035)); sq(xx, yy, q * (2.6 - i * 0.3), i ? cor : '#ffffff', 1 - i * 0.13); }
          ctx.globalAlpha = 0.35; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, q * 3, 0, TAU); ctx.fill(); continue;
        }
        if (an === 'pedra') { for (let i = 4; i > 0; i--) { const [xx, yy] = at(Math.max(0, k - i * 0.04)); sq(xx, yy, q * 0.7, '#a08a70', 0.6 - i * 0.12); } sq(x, y, q * 2.2, cor); sq(x - q * 0.4, y - q * 0.4, q * 0.8, '#ffffff', 0.6); continue; }
        for (let i = 0; i < 5; i++) { const [xx, yy] = at(Math.max(0, k - i * 0.05)); sq(xx, yy, q, i ? cor : '#ffffff', 1 - i * 0.18); }
        sq(x, y, q * 2, cor); continue;
      }
      const b = still ? 0.5 : voo ? Math.min(1, (age - voo) / (1 - voo)) : age;   // 0 → 1 depois do voo
      const fade = Math.max(0, 1 - b);
      // (lote 318) errou: o projétil passou; só a poeira lá longe
      if (f.np && voa) continue;      // (lote 322) entrou no portal: sem impacto
      if (f.er && voa) { for (let i = 0; i < 5; i++) { const a2 = i / 5 * TAU + f.seed; sq(tx + Math.cos(a2) * C * 0.3 * b, ty + Math.sin(a2) * C * 0.3 * b, q * 0.8, '#b8a890', fade * 0.8); } continue; }
      // (lote 318) a bala acertou: as faíscas (no crítico, maiores)
      if (an === 'bala') { const Rb = C * (f.cr ? 0.9 : 0.5) * b; for (let i = 0; i < 8; i++) { const a2 = i / 8 * TAU + f.seed; sq(tx + Math.cos(a2) * Rb, ty + Math.sin(a2) * Rb, q * (f.cr ? 1.2 : 0.8), i % 2 ? '#ffffff' : cor, fade); } sq(tx, ty, q * 2.5 * fade, '#ffffff', fade); continue; }
      if (f.cr && b < 0.35) { ctx.globalAlpha = (0.35 - b) * 1.6; ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(tx, ty, C * 1.3, 0, TAU); ctx.fill(); }
      // ---- corpo a corpo ----
      if (an === 'corte') {
        const ang = Math.atan2(ty - f.y0, tx - f.x0) || 0, sw = Math.min(1, b * 2.2), Rr = C * 0.75;
        ctx.globalAlpha = fade; ctx.lineCap = 'round';
        for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(tx, ty, Rr - j * q * 0.6, ang - 1.2, ang - 1.2 + 2.4 * sw); ctx.strokeStyle = j === 1 ? '#ffffff' : cor; ctx.lineWidth = (j === 1 ? 2 : 4) * px; ctx.stroke(); }
        ctx.lineCap = 'butt'; continue;
      }
      if (an === 'estocada') {
        const ang = Math.atan2(ty - f.y0, tx - f.x0) || 0, L = C * 1.1 * Math.min(1, b * 3);
        ctx.globalAlpha = fade; ctx.save(); ctx.translate(tx - Math.cos(ang) * C * 0.6, ty - Math.sin(ang) * C * 0.6); ctx.rotate(ang);
        ctx.fillStyle = cor; ctx.fillRect(0, -q * 0.5, L, q); ctx.fillStyle = '#fff'; ctx.fillRect(L - q, -q * 0.9, q * 1.4, q * 1.8); ctx.restore();
        for (let i = 0; i < 6; i++) { const a2 = (i / 6) * TAU + f.seed; sq(tx + Math.cos(a2) * C * 0.5 * b, ty + Math.sin(a2) * C * 0.5 * b, q * 0.7, cor, fade); }
        continue;
      }
      if (an === 'garra') {
        ctx.lineCap = 'round';
        for (let j = 0; j < 3; j++) { const kk = Math.min(1, Math.max(0, (b - j * 0.12) * 3)); if (!kk) continue; const ox = (j - 1) * q * 1.6; ctx.globalAlpha = fade; ctx.beginPath(); ctx.moveTo(tx - C * 0.45 + ox, ty - C * 0.45); ctx.lineTo(tx - C * 0.45 + ox + C * 0.9 * kk, ty - C * 0.45 + C * 0.9 * kk); ctx.strokeStyle = j === 1 ? '#fff' : cor; ctx.lineWidth = 4 * px; ctx.stroke(); }
        ctx.lineCap = 'butt'; continue;
      }
      if (an === 'impacto') {
        const jx = still ? 0 : Math.sin(now / 18) * q * 0.6 * fade, R = C * (0.4 + b * 1.1);
        ctx.globalAlpha = fade; ctx.strokeStyle = cor; ctx.lineWidth = 5 * px * fade + 1; ctx.beginPath(); ctx.arc(tx + jx, ty, R, 0, TAU); ctx.stroke();
        for (let i = 0; i < 7; i++) { const a2 = (i / 7) * TAU + f.seed; zig(tx, ty, tx + Math.cos(a2) * R, ty + Math.sin(a2) * R, 3, q * 0.6, '#ffffff', 1.5 * px, f.seed + i); }
        sq(tx, ty, q * 3 * fade, '#ffffff', fade); continue;
      }
      // ---- área ----
      if (an === 'onda') {
        const R = Math.max(R0 * 1.3, C) * b, cx = f.x1 != null && f.r ? tx : f.x0, cy = f.x1 != null && f.r ? ty : f.y0;
        for (let j = 0; j < 3; j++) { const rr = R - j * q * 1.5; if (rr <= 0) continue; ctx.globalAlpha = fade * (1 - j * 0.3); ctx.strokeStyle = j ? cor : '#ffffff'; ctx.lineWidth = (4 - j) * px; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); }
        continue;
      }
      if (an === 'chuva') {
        const n = 7, R = Math.max(R0, C);
        for (let i = 0; i < n; i++) {
          const st = i / n * 0.55, kk = (age - st) / 0.3; if (kk < 0) continue;
          const a2 = f.seed * 3 + i * 2.4, d = R * ((i * 37 % 10) / 10) * 0.9, gx = tx + Math.cos(a2) * d, gy = ty + Math.sin(a2) * d;
          if (kk < 1 && !still) { const y = gy - C * 4 * (1 - kk), x = gx - C * 1.5 * (1 - kk); for (let t2 = 0; t2 < 4; t2++) sq(x - t2 * q * 0.6, y - t2 * q * 1.4, q * (1.8 - t2 * 0.35), t2 ? cor : '#fff', 1 - t2 * 0.2); }
          else { const e2 = Math.min(1, (kk - 1) / 1.2); for (let j = 0; j < 6; j++) { const a3 = j / 6 * TAU; sq(gx + Math.cos(a3) * C * 0.45 * e2, gy + Math.sin(a3) * C * 0.45 * e2, q * 0.8, j % 2 ? cor : '#fff', 1 - e2); } }
        }
        continue;
      }
      if (an === 'nevoa') {
        const R = Math.max(R0, C);
        for (let i = 0; i < 9; i++) { const a2 = i / 9 * TAU + f.seed + age * 0.8, d = R * (0.3 + (i % 3) * 0.25); ctx.globalAlpha = 0.28 * Math.sin(Math.min(1, age) * Math.PI); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(tx + Math.cos(a2) * d, ty + Math.sin(a2) * d, C * (0.55 + (i % 2) * 0.2), 0, TAU); ctx.fill(); }
        continue;
      }
      if (an === 'raioceu') {
        if (age < 0.45 || still) { const top = ty - C * 7; for (let j = 0; j < 2; j++) zig(tx + (j ? 2 : 0), top, tx, ty, 10, C * 0.5, j ? '#ffffff' : cor, (j ? 2 : 5) * px, f.seed + j + Math.floor(now / 70)); }
        ctx.globalAlpha = Math.max(0, 0.5 - age); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, Math.max(R0, C) * 1.2, 0, TAU); ctx.fill();
        for (let i = 0; i < 10; i++) { const a2 = i / 10 * TAU + f.seed; sq(tx + Math.cos(a2) * C * b * 1.2, ty + Math.sin(a2) * C * b * 1.2, q, i % 2 ? cor : '#fff', fade); }
        continue;
      }
      // ---- cura e buffs ----
      if (an === 'cura') {
        for (let i = 0; i < 12; i++) {
          const ph = ((i * 0.13 + age) % 1), xx = tx + Math.sin(i * 2.1 + f.seed) * C * 0.45, yy = ty + C * 0.4 - ph * C * 1.4, al = Math.sin(ph * Math.PI) * (1 - age * 0.6);
          const s2 = q * 0.55; sq(xx, yy, s2, i % 3 ? cor : '#ffffff', al); sq(xx - s2, yy, s2, cor, al * 0.8); sq(xx + s2, yy, s2, cor, al * 0.8); sq(xx, yy - s2, s2, cor, al * 0.8); sq(xx, yy + s2, s2, cor, al * 0.8);
        }
        continue;
      }
      if (an === 'escudo') {
        const R = C * 0.75 * (0.85 + 0.15 * Math.sin(age * 12)); ctx.globalAlpha = fade; ctx.strokeStyle = cor; ctx.lineWidth = 4 * px;
        ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a2 = i / 6 * TAU + Math.PI / 6; const xx = tx + Math.cos(a2) * R, yy = ty + Math.sin(a2) * R; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke();
        ctx.globalAlpha = fade * 0.25; ctx.fillStyle = cor; ctx.fill(); continue;
      }
      if (an === 'aura') {
        for (let j = 0; j < 3; j++) { const ph = (age * 2 + j / 3) % 1; ctx.globalAlpha = (1 - ph) * (1 - age * 0.5); ctx.strokeStyle = j % 2 ? '#ffffff' : cor; ctx.lineWidth = 3 * px; ctx.beginPath(); ctx.arc(tx, ty, C * (0.45 + ph * 0.6), 0, TAU); ctx.stroke(); }
        continue;
      }
      // ---- o estouro (tiro, os outros projéteis e a explosão) ----
      const big = an === 'explosao' || an === 'bola', R = R0 * (big ? 1.25 : 1) * (0.3 + b * 0.9);
      if (big) { ctx.globalAlpha = fade * (f.el ? 0.14 : 0.35); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(tx, ty, R, 0, TAU); ctx.fill(); }
      const npart = big ? 18 : 12;
      for (let i = 0; i < npart; i++) { const a2 = i / npart * TAU + (f.seed || 0), d = R * (0.55 + (i % 3) * 0.2); sq(tx + Math.cos(a2) * d, ty + Math.sin(a2) * d, q * (an === 'pedra' ? 0.8 : 1), an === 'pedra' ? (i % 2 ? '#a08a70' : cor) : (i % 2 ? cor : '#ffffff'), fade); }
      ctx.globalAlpha = fade; ctx.strokeStyle = cor; ctx.lineWidth = 2.5 * px; ctx.beginPath(); ctx.arc(tx, ty, R * 0.7, 0, TAU); ctx.stroke();
    }
    // (lote 434) a corrente que pula de alvo em alvo
    for (const f of App.habFx) if (f.cad && f.x1 != null) try { cadeiaFx(f, now, sq, zig, q, C, still); } catch (e) { /* enfeite */ }
    // (lote 304) o elemento, o chão e a luz, por cima da animação escolhida
    if (!still) for (const f of App.habFx) if (!Explosoes.tem(f.an)) try { elFx(f, now, sq, zig, q, C); } catch (e) { /* enfeite */ }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  // Miras: um retículo em volta do alvo, na cor de quem mira.
  function drawTargets(sc, px) {
    if (!sc.targets.length) return;
    const count = new Map();
    ctx.save();
    ctx.lineCap = 'round';
    for (const tg of sc.targets) {
      const t = Store.get('tokens', tg.t);
      if (!t || !tokShown(t, sc)) continue;
      const k = count.get(t.id) || 0;
      count.set(t.id, k + 1);
      const col = tg.by === 'gm' ? theme.lamp : (playerById(tg.by) || {}).color || '#ffffff';
      const [cx, cy, half] = tokC(t, sc), r = half + (8 + k * 6) * px;
      for (const top of [false, true]) {
        ctx.strokeStyle = top ? col : 'rgba(0,0,0,0.7)'; ctx.lineWidth = (top ? 2.4 : 4.8) * px;
        ctx.beginPath();
        for (let q = 0; q < 4; q++) {
          const a = q * Math.PI / 2;
          ctx.moveTo(cx + Math.cos(a - 0.5) * r, cy + Math.sin(a - 0.5) * r); ctx.arc(cx, cy, r, a - 0.5, a + 0.5);
          ctx.moveTo(cx + Math.cos(a) * (r - 6 * px), cy + Math.sin(a) * (r - 6 * px)); ctx.lineTo(cx + Math.cos(a) * (r + 6 * px), cy + Math.sin(a) * (r + 6 * px));
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Números de dano e cura subindo do token.
  function drawFloats(sc, px, now) {
    if (!App.floats.length) return;
    App.floats = App.floats.filter(f => now - f.t0 < 1500);
    const seen = new Map();
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of App.floats) {
      const t = Store.get('tokens', f.id);
      if (!t || !tokShown(t, sc)) continue;
      const k = seen.get(f.id) || 0;
      seen.set(f.id, k + 1);
      const age = clamp((now - f.t0) / 1500, 0, 1), [cx, cy, half] = tokC(t, sc);
      // (lote 239) estilo arcade: o número nasce grande e encolhe (o "pop"), o golpe grande treme e sai maior
      const pop = reduce.matches ? 1 : age < 0.12 ? 1.7 - (age / 0.12) * 0.7 : 1, treme = f.big && !reduce.matches && age < 0.3 ? Math.sin(now / 18) * 3 * px : 0;
      const fs = clamp(sc.cell * 0.36, 16 * px, 28 * px) * (f.big ? 1.35 : 1) * pop;
      const y = cy - half * 0.15 - (reduce.matches ? 0 : age * sc.cell * 0.6) - k * fs * 1.05;
      ctx.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
      ctx.font = `800 ${fs}px ${FONT_UI}`;
      ctx.lineWidth = fs * 0.28; ctx.strokeStyle = 'rgba(8,10,16,0.95)'; ctx.strokeText(f.text, cx + treme, y);
      ctx.fillStyle = f.c; ctx.fillText(f.text, cx + treme, y);
    }
    ctx.restore();
  }

  // Quantas rodadas ainda restam em cada efeito com duração.
  function drawDurations(sc, px) {
    const gm = isGM();
    for (const e of sc.effects) {
      if (!(e.dur > 0) || !fxVisible(e)) continue;
      const g = FX.geom(e, sc);
      // cone e linha: no meio da área; círculo e quadrado: por dentro, perto do topo; retângulo: por dentro,
      // junto do lado que fica mais alto na tela (vale também quando ele está girado)
      const mid = e.k === 'cone' || e.k === 'line';
      const lx = g.lab ? g.lab.x + g.lab.nx * 11 * px : mid ? g.cx : g.x;
      const ly = g.lab ? g.lab.y + g.lab.ny * 11 * px : mid ? g.cy : g.y - g.R + 11 * px;
      if (!gm && !Vision.canSee(lx, ly)) continue;
      label(ctx, e.dur === 1 ? '1 rodada' : e.dur + ' rodadas', lx, ly, px, { size: 10.5 });
    }
  }

  /* (lote 7) Os pontos de vida da Muralha de cristais, só para o mestre: uma barrinha com os números, no meio dela. */
  // (lote 22) qualquer zona com pontos de vida; os jogadores veem a barrinha (pvp: a proporção, em %), sem os números
  function drawPvZonas(sc, px) {
    const gm = isGM();
    for (const e of sc.effects) {
      const pr = FX.P[e.fx];
      if (!pr || !fxVisible(e)) continue;
      let f, txt = null;
      if (gm || !Number.isFinite(e.pvp)) {
        if (!(pr.pv > 0 || e.pvm > 0) || !gm) continue;
        const m = e.pvm > 0 ? e.pvm : pr.pv, v = clamp(Number.isFinite(e.pv) ? e.pv : m, 0, m);
        f = v / m; txt = `${fmt(v)}/${fmt(m)}`;
      } else f = clamp(e.pvp, 0, 100) / 100;
      const g = FX.geom(e, sc), w = 46 * px, hb = 6 * px, x = g.cx - w / 2, y = g.cy + 12 * px;
      ctx.fillStyle = 'rgba(8,10,16,0.82)'; rr(ctx, x - 2 * px, y - 2 * px, w + 4 * px, hb + 4 * px, 3 * px); ctx.fill();
      ctx.fillStyle = '#9fdcff'; rr(ctx, x, y, Math.max(0, w * f), hb, 2 * px); ctx.fill();
      if (txt) label(ctx, txt, g.cx, y + hb + 11 * px, px, { size: 10 });
    }
  }

  /* (lote 269) O efeito em pixel: na cena com o mapa em pixel, o clima e os efeitos das habilidades são desenhados num
     canvas pequeno, de 8 pontos por quadrado (o tamanho do ponto do mapa), com a transparência em degraus, e ampliados
     sem suavizar — a chuva, a neve, o fogo e o raio saem em pontinhos. De longe (o ponto menor que 1,5 pixel da tela),
     desenha direto. o menu ⋯ → "Efeitos em pontinhos" desliga (neste aparelho). */
  let pxOff = null, emPx = false;
  const POSTER = new Uint8Array(256); for (let i = 0; i < 256; i++) POSTER[i] = Math.min(255, Math.round(i / 36) * 36 + (i > 200 ? 3 : 0));                       // (lote 282) emPx: desenhando dentro do emPixel agora
  // (lote 593) as linhas das paredes ficam guardadas: só são refeitas quando a câmera anda ou alguma coisa da cena muda
  const PAREDES = { k: '', cv: null }; let mudou = 0; Store.on('commit', () => { mudou++; }); Store.on('scene', () => { mudou++; });
  function emPixel(sc, fn, px, dens, alfa, alvo, poster, guarda) {      // (lote 365) alvo: o contexto onde o resultado cai (a camada da névoa do jogador); sem ele, o ctx
    if (!sc || App.fxPixel === false) return fn(px);      // (lote 300: o site inteiro é pixel — toda cena, com ou sem chão em pixel)
    const v = App.view, a = (dens || 8) / sc.cell;      // (lote 275: dens = pontos por quadrado; o chão 8, as formas 16)
    if (v.z / a < 1.5) return fn(px);
    const vx = Math.floor(v.x * a) / a, vy = Math.floor(v.y * a) / a, Wo = Math.ceil((cw / v.z) * a) + 2, Ho = Math.ceil((ch / v.z) * a) + 2;
    if (Wo * Ho > 3e6) return fn(px);
    const ch0 = guarda ? [sc.id, mudou, sc.walls.length, a, vx, vy, Wo, Ho].join() : '', poe = f => { const dst = alvo || ctx; dst.save(); dst.imageSmoothingEnabled = false; dst.globalAlpha = alfa == null ? 1 : alfa; dst.globalCompositeOperation = 'source-over'; dst.drawImage(f, vx, vy, Wo / a, Ho / a); dst.restore(); };
    if (guarda && guarda.k === ch0) { if (guarda.cheio) poe(guarda.cv); return; }
    const antesOff = pxOff; if (guarda) { guarda.k = ''; pxOff = guarda.cv || (guarda.cv = document.createElement('canvas')); } else if (!pxOff) pxOff = document.createElement('canvas');
    try {
    if (pxOff.width !== Wo || pxOff.height !== Ho) { pxOff.width = Wo; pxOff.height = Ho; }
    const oc = pxOff.getContext('2d', { willReadFrequently: true });
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, Wo, Ho);
    oc.setTransform(a, 0, 0, a, -vx * a, -vy * a);
    const antes = ctx; ctx = oc;
    let algo = true;
    emPx = true;
    try { fn(1 / a); } finally { ctx = antes; emPx = false; }
    // a transparência em pontilhado e a cor cheia (sem o meio-tom da borda)
    oc.setTransform(1, 0, 0, 1, 0, 0);
    const im = oc.getImageData(0, 0, Wo, Ho), D = im.data;
    algo = false;
    // o meio-transparente vira pontilhado (a ordem de Bayer): a neblina e o brilho viram pontinhos, sem véu liso
    const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let i = 3, n = 0; i < D.length; i += 4, n++) {
      const al = D[i]; if (!al) continue; algo = true;
      if (poster) { D[i - 3] = POSTER[D[i - 3]]; D[i - 2] = POSTER[D[i - 2]]; D[i - 1] = POSTER[D[i - 1]]; }      // (lote 365) a magia em poucas cores, como pixel art
      if (al >= 90) { D[i] = al >= 200 ? 255 : 215; continue; }              // a partícula (a gota, o floco, a faísca): cheia
      const x = n % Wo, y = (n / Wo) | 0, lim = (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      D[i] = al / 255 * 1.15 > lim ? Math.max(150, Math.min(235, al * 1.5)) : 0;
    }
    if (guarda) { guarda.k = ch0; guarda.cheio = algo; }
    if (!algo) return;
    oc.putImageData(im, 0, 0);
    poe(pxOff);
    } finally { if (guarda) pxOff = antesOff; }
  }

  /* (lote 286) O abrigo: não chove (nem neva, nem venta) dentro das construções. Os quadrados cobertos são os fechados
     por paredes (de fora não se chega neles sem cruzar uma parede, porta ou janela: o interior de um prédio, uma sala
     fechada) e os que ficam debaixo de um telhado no mapa em pixel (as casas e os prédios). Um lugar ao ar livre dentro
     do prédio (um pátio sem teto, uma parede caída) continua com clima. Guardado até as paredes mudarem. */
  const ABRIGO = new WeakMap();
  /* (lote 428) Os telhados fechados do mapa em pixel, em quadrados: [{ x0, y0, x1, y1, r? }] (r: a torre redonda ou a cúpula) */
  const FECHADOS = { px: null, n: -1, lista: [] }, OLHA = {};
  function listaFechados(sc) {
    const ob = (PixelMapa.planoVivo(sc) || sc.px).o || []; if (FECHADOS.px === sc.px && FECHADOS.n === ob.length + ':' + (sc.px.n || 0)) return FECHADOS.lista;
    const out = [];
    for (const o of ob) {
      if (!Array.isArray(o) || !Number.isFinite(o[1])) continue;
      if (o[0] === 'h' && o[6] !== 'ruina') { const v = Math.abs((o[3] || 0) % 180) > 45 && Math.abs((o[3] || 0) % 180) < 135, w2 = (v ? o[4] : o[5]) / 2, h2 = (v ? o[5] : o[4]) / 2; out.push({ x0: o[1] - w2, y0: o[2] - h2, x1: o[1] + w2, y1: o[2] + h2 }); }
      else if (o[0] === 'b' || o[0] === 'q') out.push({ x0: Math.min(o[1], o[3]), y0: Math.min(o[2], o[4]), x1: Math.max(o[1], o[3]), y1: Math.max(o[2], o[4]) });
      else if (o[0] === 'o' || o[0] === 'c') out.push({ x0: o[1] - o[3], y0: o[2] - o[3], x1: o[1] + o[3], y1: o[2] + o[3], r: o[3] });
    }
    FECHADOS.px = sc.px; FECHADOS.n = ob.length + ':' + (sc.px.n || 0); FECHADOS.lista = out; return out;
  }
  function telhadosFechados(sc, vo, base, W, H, naVista) {
    if (sc.tetos === false) return;
    const lista = listaFechados(sc); if (!lista.length) return;
    const C = sc.cols | 0, R = sc.rows | 0, cell = sc.cell, agora = performance.now();
    // o que o jogador vê agora e o que já explorou, um ponto por quadrado (refeito a cada ~1/4 de segundo)
    if (OLHA.sc !== sc.id || !OLHA.t || agora - OLHA.t > 250) {
      const cv2 = OLHA.cv || (OLHA.cv = document.createElement('canvas')); if (cv2.width !== C || cv2.height !== R) { cv2.width = C; cv2.height = R; }
      const g2 = cv2.getContext('2d', { willReadFrequently: true }), ler = im => { g2.clearRect(0, 0, C, R); g2.drawImage(im, 0, 0, C, R); return g2.getImageData(0, 0, C, R).data; };
      OLHA.v = ler(vo.vis); OLHA.e = vo.exp ? ler(vo.exp) : null; OLHA.sc = sc.id; OLHA.t = agora;
    }
    const em = (d, i, j) => !!d && i >= 0 && j >= 0 && i < C && j < R && d[(j * C + i) * 4 + 3] > 40;
    const daGente = []; for (const tk of sc.tokens) if (!tk.prop && tk.owner && !tk.hidden) { const [x, y] = tokC(tk, sc); daGente.push([x / cell, y / cell]); }
    const passa = (k, d) => {      // algum quadrado encostado na volta do telhado é visto?
      const i0 = Math.floor(k.x0 + 0.02) - 1, j0 = Math.floor(k.y0 + 0.02) - 1, i1 = Math.ceil(k.x1 - 0.02), j1 = Math.ceil(k.y1 - 0.02);
      for (let i = i0; i <= i1; i++) if (em(d, i, j0) || em(d, i, j1)) return true;
      for (let j = j0; j <= j1; j++) if (em(d, i0, j) || em(d, i1, j)) return true;
      return false;
    };
    const kx = base.width / W, ky = base.height / H, novo = new Path2D(), velho = new Path2D(); let nv = 0, ne = 0;
    for (const k of lista) {
      const x = k.x0 * cell, y = k.y0 * cell, w = (k.x1 - k.x0) * cell, h2 = (k.y1 - k.y0) * cell; if (!naVista(x + w / 2, y + h2 / 2, Math.max(w, h2))) continue;
      if (daGente.some(([a, b]) => a > k.x0 && a < k.x1 && b > k.y0 && b < k.y1)) continue;      // (alguém da mesa está ali dentro ou em cima: nada cobre)
      const v = passa(k, OLHA.v), e = !v && passa(k, OLHA.e); if (!v && !e) continue;
      const P = v ? novo : velho; if (v) nv++; else ne++;
      if (k.r) { P.moveTo(x + w, y + h2 / 2); P.arc(x + w / 2, y + h2 / 2, w / 2, 0, Math.PI * 2); } else P.rect(x, y, w, h2);
    }
    for (const [n, P, a] of [[ne, velho, 0.45], [nv, novo, 1]]) {
      if (!n) continue;
      ctx.save(); ctx.clip(P, 'nonzero');
      if (a < 1) { ctx.fillStyle = '#06080e'; ctx.fill(P); }      // (o que só foi explorado fica esmaecido, como o resto)
      ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(base, 0, 0, base.width, base.height, 0, 0, W, H);
      if (vo.dark) { ctx.imageSmoothingEnabled = true; ctx.drawImage(vo.dark, 0, 0, vo.w, vo.h); }
      ctx.restore();
    }
    void kx; void ky;
  }
  function abrigoDe(sc) {
    const C = sc.cols | 0, R = sc.rows | 0, cell = sc.cell; if (!C || !R || C * R > 40000) return null;
    let assin = C + 'x' + R + ':' + sc.walls.length + ':' + (sc.andaresJ || []).map(a => a.x0 + (a.teto ? 't' : '') + (a.y0 != null ? 'y' + a.y0 + '-' + a.y1 : '')).join('');
    for (const w of sc.walls) assin += ',' + Math.round(w.x1 + w.y1 * 3 + w.x2 * 7 + w.y2 * 11);
    const ob = sc.px && Array.isArray(sc.px.o) ? (PixelMapa.planoVivo(sc) || sc.px).o : null; assin += ':' + (ob ? ob.length : 0);
    const ant = ABRIGO.get(sc); if (ant && ant.assin === assin) return ant.path;
    const cobre = new Uint8Array(C * R);
    // os telhados do pixel (casas 'h' e prédios 'b'): o retângulo, virado pelo ângulo
    if (ob) for (const o of ob) if (o[0] === 'b' && Number.isFinite(o[1])) {      // (lote 428) o prédio vem pelos cantos (antes era lido como a casa, e o "abrigo" caía em lugar errado: até na ponte)
      for (let j = Math.max(0, Math.floor(Math.min(o[2], o[4]) + 0.5)); j + 0.5 < Math.min(R, Math.max(o[2], o[4])); j++) for (let i = Math.max(0, Math.floor(Math.min(o[1], o[3]) + 0.5)); i + 0.5 < Math.min(C, Math.max(o[1], o[3])); i++) cobre[j * C + i] = 1;
    } else if (o[0] === 'h' && Number.isFinite(o[1])) {
      const a = (o[3] || 0) * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, hw = (o[4] || 1) / 2, hd = (o[5] || 1) / 2;
      const rr = Math.ceil(Math.hypot(hw, hd));
      for (let j = Math.max(0, Math.floor(o[2] - rr)); j <= Math.min(R - 1, Math.ceil(o[2] + rr)); j++) for (let i = Math.max(0, Math.floor(o[1] - rr)); i <= Math.min(C - 1, Math.ceil(o[1] + rr)); i++) {
        const dx = i + 0.5 - o[1], dy = j + 0.5 - o[2];
        if (Math.abs(dx * tx + dy * ty) < hw && Math.abs(dx * nx + dy * ny) < hd) cobre[j * C + i] = 1;
      }
    }
    // (lote 297) os andares com teto (os de cima, os porões, o interior da casa): cobertos inteiros
    const AJ = sc.andaresJ || [];
    if (AJ.length > 1) for (let i = 0; i < C; i++) if (!AJ.some(a => i + 0.5 >= a.x0 && i + 0.5 < a.x1)) for (let j = 0; j < R; j++) cobre[j * C + i] = 1;      // (o vão entre os andares)
    for (const a of AJ) if (a.teto) for (let j = Math.max(0, Math.floor(a.y0 || 0)); j < Math.min(R, Math.ceil(a.y1 != null ? a.y1 : R)); j++) for (let i = Math.max(0, Math.floor(a.x0)); i < Math.min(C, Math.ceil(a.x1)); i++) cobre[j * C + i] = 1;
    // os fechados por paredes: o que não se alcança das beiradas da cena andando entre os centros dos quadrados
    if (sc.walls.length) {
      const ws = sc.walls.filter(w => w.k !== 'mureta' && !w.inv).map(w => [w.x1 / cell, w.y1 / cell, w.x2 / cell, w.y2 / cell]);      // (a mureta não cobre)
      const corta = (ax, ay, bx, by) => { for (const [x1, y1, x2, y2] of ws) { const d1 = (x2 - x1) * (ay - y1) - (y2 - y1) * (ax - x1), d2 = (x2 - x1) * (by - y1) - (y2 - y1) * (bx - x1), d3 = (bx - ax) * (y1 - ay) - (by - ay) * (x1 - ax), d4 = (bx - ax) * (y2 - ay) - (by - ay) * (x2 - ax); if (d1 * d2 <= 0 && d3 * d4 <= 0 && (d1 || d2) && (d3 || d4)) return true; } return false; };
      const vis = new Uint8Array(C * R), fila = [];
      for (let i = 0; i < C; i++) for (const j of [0, R - 1]) if (!vis[j * C + i]) { vis[j * C + i] = 1; fila.push(j * C + i); }
      for (let j = 0; j < R; j++) for (const i of [0, C - 1]) if (!vis[j * C + i]) { vis[j * C + i] = 1; fila.push(j * C + i); }
      while (fila.length) {
        const k = fila.pop(), i = k % C, j = (k / C) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0 || i2 >= C || j2 >= R) continue;
          const k2 = j2 * C + i2; if (vis[k2] || corta(i + 0.5, j + 0.5, i2 + 0.5, j2 + 0.5)) continue;
          vis[k2] = 1; fila.push(k2);
        }
      }
      // cada pedaço fechado: um prédio por dentro fica coberto; um fechado com casas dentro (a cidade murada, o pátio do
      // castelo) é ao ar livre, menos debaixo dos telhados
      const telhado = cobre.slice(), feito = new Uint8Array(C * R);
      for (let k0 = 0; k0 < C * R; k0++) {
        if (vis[k0] || feito[k0]) continue;
        const comp = [k0], pilha = [k0]; feito[k0] = 1;
        while (pilha.length) {
          const k = pilha.pop(), i = k % C, j = (k / C) | 0;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0 || i2 >= C || j2 >= R) continue;
            const k2 = j2 * C + i2; if (vis[k2] || feito[k2] || corta(i + 0.5, j + 0.5, i2 + 0.5, j2 + 0.5)) continue;
            feito[k2] = 1; comp.push(k2); pilha.push(k2);
          }
        }
        const nTel = comp.reduce((n, k) => n + telhado[k], 0);
        if (!(nTel > 0 && comp.length > nTel * 1.5)) for (const k of comp) cobre[k] = 1;
      }
    }
    // o caminho do que fica ao ar livre: a cena inteira menos os quadrados cobertos (par-ímpar), em faixas por linha
    let tem = false; const path = new Path2D(); path.rect(-cell * 50, -cell * 50, (C + 100) * cell, (R + 100) * cell);
    for (let j = 0; j < R; j++) { let i = 0; while (i < C) { if (!cobre[j * C + i]) { i++; continue; } let f = i; while (f < C && cobre[j * C + f]) f++; path.rect(i * cell, j * cell, (f - i) * cell, cell); tem = true; i = f; } }
    const res = tem ? path : null; ABRIGO.set(sc, { assin, path: res }); return res;
  }
  function comAbrigo(sc, fn) {
    if (sc.weather && sc.weather.abrigo === false) return fn();      // (o mestre pode querer chuva dentro, de propósito)
    const ab = abrigoDe(sc); if (!ab) return fn();
    ctx.save(); ctx.clip(ab, 'evenodd');
    try { fn(); } finally { ctx.restore(); }
  }

  /* Clima sobre o mapa. As partículas não guardam estado: a posição de cada uma sai do
     tempo e de um sorteio fixo por ladrilho, então só se calculam as que estão na tela. */
  function drawWeather(sc, px, t) {
    const wz = sc.weather;
    if (!wz || !wz.k) return;
    const W = sceneW(sc), H = sceneH(sc), cell = sc.cell, T = cell * 10, v = App.view, h = FX.hsh;
    const pow = clamp(wz.pow || 0.6, 0.2, 1) * clamp(v.z * 1.6, 0.35, 1);
    const tx0 = Math.max(0, Math.floor(v.x / T)), tx1 = Math.min(Math.ceil(W / T) - 1, Math.floor((v.x + cw / v.z) / T));
    const ty0 = Math.max(0, Math.floor(v.y / T)), ty1 = Math.min(Math.ceil(H / T) - 1, Math.floor((v.y + ch / v.z) / T));
    const wrap = a => ((a % T) + T) % T;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    const each = (n, fn) => { for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const seed = tx * 37 + ty * 91 + 5; for (let i = 0; i < n; i++) fn(tx * T, ty * T, i, seed); } };
    if (wz.k === 'chuva') {
      const len = cell * 0.55;
      ctx.beginPath();
      each(Math.round(34 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T - t * T * 0.35), y = oy + wrap(h(i, 2, s) * T + t * T * (1.5 + h(i, 3, s) * 0.5));
        ctx.moveTo(x, y); ctx.lineTo(x - len * 0.22, y + len);
      });
      ctx.strokeStyle = 'rgba(196,220,255,0.5)'; ctx.lineWidth = Math.max(1.1 * px, cell * 0.018); ctx.lineCap = 'round'; ctx.stroke();
    } else if (wz.k === 'neve') {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      each(Math.round(26 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + Math.sin(t * 0.7 + i) * cell * 0.5 + t * cell * 0.3), y = oy + wrap(h(i, 2, s) * T + t * T * (0.09 + h(i, 3, s) * 0.06));
        const r = Math.max(px * 0.62, cell * (0.035 + h(i, 4, s) * 0.04));
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      });
      ctx.fill();
    } else if (wz.k === 'neblina') {
      each(Math.max(2, Math.round(4 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + t * cell * (0.25 + h(i, 3, s) * 0.2)), y = oy + h(i, 2, s) * T + Math.sin(t * 0.2 + i * 2) * cell;
        FX.blob(ctx, x, y, cell * (3.2 + h(i, 4, s) * 2.5), '#e8eef2', 0.13 + 0.05 * Math.sin(t * 0.4 + i));
        FX.blob(ctx, x - T, y, cell * (3.2 + h(i, 4, s) * 2.5), '#e8eef2', 0.13 + 0.05 * Math.sin(t * 0.4 + i));
      });
    } else if (wz.k === 'cinzas') {
      ctx.fillStyle = 'rgba(40,40,46,0.75)';
      ctx.beginPath();
      each(Math.round(16 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + Math.sin(t * 0.5 + i) * cell * 0.7), y = oy + wrap(h(i, 2, s) * T + t * T * (0.05 + h(i, 3, s) * 0.04));
        const r = Math.max(px * 0.62, cell * (0.03 + h(i, 4, s) * 0.035));
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      });
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      each(Math.round(6 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 5, s) * T + Math.sin(t * 0.9 + i * 3) * cell * 0.6), y = oy + wrap(h(i, 6, s) * T - t * T * (0.06 + h(i, 7, s) * 0.05));
        FX.blob(ctx, x, y, cell * 0.11, '#ff8a3c', 0.5 + 0.4 * Math.sin(t * 3 + i));
      });
    } else if (wz.k === 'folhas' || wz.k === 'petalas') {
      // (lote 48) folhas secas ou pétalas ao vento: caem girando, puxadas para o lado
      const cores = wz.k === 'folhas' ? ['#c8742a', '#a8521e', '#d9a03a', '#8a5a24'] : ['#f6c2d2', '#f0a8c0', '#fbe0ea', '#e98fb0'];
      each(Math.max(2, Math.round(10 * pow)), (ox, oy, i, s) => {
        const sp = 0.06 + h(i, 6, s) * 0.05, f = (t * sp + h(i, 1, s)) % 1;
        const x = ox + wrap(h(i, 2, s) * T + f * T * 1.6 + Math.sin(t * 1.3 + i) * cell * 0.4), y = oy + wrap(f * T + h(i, 3, s) * T);
        const r = cell * (wz.k === 'folhas' ? 0.17 : 0.12), a = t * (1.5 + h(i, 4, s) * 2) + i;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(a * 0.7)));
        ctx.fillStyle = cores[i % 4]; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, TAU); ctx.fill();
        ctx.restore();
      });
    } else if (wz.k === 'poeira') {
      // (lote 48) poeira no ar: grãos que flutuam devagar e brilham de leve (a masmorra, o porão, a cripta)
      each(Math.max(3, Math.round(14 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + Math.sin(t * (0.12 + h(i, 3, s) * 0.1) + i) * cell * 1.5 + t * cell * 0.05);
        const y = oy + wrap(h(i, 2, s) * T + Math.cos(t * (0.1 + h(i, 4, s) * 0.1) + i * 2) * cell * 1.2 - t * cell * 0.03);
        const tw = 0.5 + 0.5 * Math.sin(t * (0.6 + h(i, 5, s)) + i);
        ctx.globalAlpha = 0.25 + 0.45 * tw; ctx.fillStyle = '#e8dcc0';
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.8 * px, cell * (0.015 + h(i, 6, s) * 0.02)), 0, TAU); ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else if (wz.k === 'vagalumes') {
      ctx.globalCompositeOperation = 'lighter';
      each(Math.max(2, Math.round(7 * pow)), (ox, oy, i, s) => {
        const x = ox + h(i, 1, s) * T + Math.sin(t * (0.3 + h(i, 3, s) * 0.3) + i) * cell * 1.2, y = oy + h(i, 2, s) * T + Math.cos(t * (0.25 + h(i, 4, s) * 0.3) + i * 2) * cell * 1.2;
        const tw = Math.sin(t * (0.8 + h(i, 5, s)) + i * 1.7);
        FX.blob(ctx, x, y, cell * 0.2, '#dcff7a', tw > 0 ? tw * 0.85 : 0);
      });
    } else drawWeather158(wz, W, H, cell, T, pow, each, wrap, h, px, t);
    ctx.restore();
  }
  /* (lote 158) Os climas novos. pw: a intensidade escolhida (sem o zoom), para os véus que cobrem a cena. */
  function drawWeather158(wz, W, H, cell, T, pow, each, wrap, h, px, t) {
    const k = wz.k, pw = clamp(wz.pow || 0.6, 0.2, 1);
    const veu = (cor, a) => { ctx.globalAlpha = 1; ctx.fillStyle = `rgba(${cor},${a})`; ctx.fillRect(0, 0, W, H); };
    // a chuva (a de sempre, a forte, a fina, a vermelha e a verde): n gotas por ladrilho, o comprimento, o vento e a cor
    const chuva = (n, len, vento, vel, cor, lw) => {
      ctx.globalAlpha = 1;
      // (lote 282) em pixel: cada gota é um fio de 1 ponto (um ponto por degrau, inclinado pelo vento), sem engrossar
      if (emPx) {
        ctx.fillStyle = cor.replace(/,\s*[\d.]+\)$/, ',1)');
        each(Math.round(n * pow), (ox, oy, i, s) => {
          const x = ox + wrap(h(i, 1, s) * T - t * T * vento), y = oy + wrap(h(i, 2, s) * T + t * T * (vel + h(i, 3, s) * 0.5)), passos = Math.max(2, Math.round(len / px));
          for (let k2 = 0; k2 < passos; k2++) ctx.fillRect(Math.floor((x - len * vento * 0.6 * k2 / passos) / px) * px, Math.floor((y + k2 * px) / px) * px, px, px);
        });
        return;
      }
      ctx.beginPath();
      each(Math.round(n * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T - t * T * vento), y = oy + wrap(h(i, 2, s) * T + t * T * (vel + h(i, 3, s) * 0.5));
        ctx.moveTo(x, y); ctx.lineTo(x - len * vento * 0.6, y + len);
      });
      ctx.strokeStyle = cor; ctx.lineWidth = Math.max(lw * px, cell * lw * 0.016); ctx.lineCap = 'round'; ctx.stroke();
    };
    // os pingos que batem no chão: os anéis que abrem e somem
    const aneis = (n, cor) => {
      ctx.strokeStyle = cor; ctx.lineWidth = Math.max(0.8 * px, cell * 0.012);
      each(Math.round(n * pow), (ox, oy, i, s) => {
        const f = (t * (0.9 + h(i, 4, s) * 0.6) + h(i, 5, s)) % 1, x = ox + h(i, 6, s) * T, y = oy + h(i, 7, s) * T;
        ctx.globalAlpha = (1 - f) * 0.6; ctx.beginPath(); ctx.ellipse(x, y, cell * 0.22 * f + 0.1, cell * 0.12 * f + 0.1, 0, 0, TAU); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    };
    if (k === 'tempestade') {
      veu('12,18,34', 0.2 * pw);
      chuva(emPx ? 110 : 60, cell * 0.8, 0.55, 2.4, 'rgba(190,210,240,0.55)', 1.3);      // (em pixel: mais gotas, finas)
      aneis(10, 'rgba(200,220,255,0.7)');
      // o clarão (com o "Clarões dos raios" ligado na aba Cena, e as animações ligadas): de vez em quando, dois piscos
      if (wz.clarao !== false && motion()) {
        const per = 7, q = Math.floor(t / per), o = h(q, 1, 9) * 4, l = t - q * per - o;
        const f = l >= 0 && l < 0.09 ? 1 : l >= 0.2 && l < 0.26 ? 0.6 : l >= 0.26 && l < 0.6 ? (0.6 - l) / 0.34 * 0.25 : 0;
        FLASH.f = f; FLASH.x = h(q, 2, 9) * W; FLASH.t = t;
        if (f > 0) {
          veu('235,240,255', 0.42 * f * pw);
          if (l < 0.3) {
            // o raio: a linha quebrada, de cima para baixo, num ponto sorteado da cena
            let x = h(q, 2, 9) * W, y = 0; ctx.beginPath(); ctx.moveTo(x, y);
            while (y < H * (0.4 + h(q, 3, 9) * 0.5)) { y += cell * (0.8 + h(q, y, 4) * 1.4); x += (h(q, y, 5) - 0.5) * cell * 2.4; ctx.lineTo(x, y); }
            ctx.globalAlpha = Math.min(1, f + 0.2); ctx.strokeStyle = '#f4f8ff'; ctx.lineWidth = Math.max(2 * px, cell * 0.06); ctx.lineJoin = 'round'; ctx.shadowColor = '#9fc0ff'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
          }
        }
      }
    } else if (k === 'garoa') {
      veu('150,165,180', 0.06 * pw);
      chuva(80, cell * 0.28, 0.15, 1.1, 'rgba(215,230,245,0.5)', 0.9);
      aneis(16, 'rgba(220,235,250,0.55)');
    } else if (k === 'granizo') {
      ctx.fillStyle = 'rgba(245,250,255,0.95)';
      each(Math.round(28 * pow), (ox, oy, i, s) => {
        const sp = 2.6 + h(i, 3, s), f = (t * sp * 0.25 + h(i, 2, s)) % 1, x = ox + wrap(h(i, 1, s) * T - t * T * 0.1), y = oy + f * T, r = cell * (0.04 + h(i, 4, s) * 0.035);
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.25; ctx.fillRect(x - r * 0.4, y - cell * 0.35, r * 0.8, cell * 0.3);
      });
      // as pedrinhas quicando no chão
      each(Math.round(12 * pow), (ox, oy, i, s) => {
        const f = (t * 1.3 + h(i, 5, s)) % 1, x = ox + h(i, 6, s) * T + f * cell * 0.3, y = oy + h(i, 7, s) * T - Math.sin(f * Math.PI) * cell * 0.25;
        ctx.globalAlpha = (1 - f) * 0.9; ctx.beginPath(); ctx.arc(x, y, cell * 0.04, 0, TAU); ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else if (k === 'nevasca') {
      veu('228,236,246', 0.16 * pw);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      each(Math.round(50 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + t * T * (0.9 + h(i, 3, s) * 0.5)), y = oy + wrap(h(i, 2, s) * T + t * T * 0.25 + Math.sin(t * 2 + i) * cell * 0.3);
        const r = cell * (0.03 + h(i, 4, s) * 0.04);
        ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x, y, r * 2.2, r, 0.2, 0, TAU); ctx.fill();
      });
      // as rajadas: as faixas brancas que passam
      each(Math.max(1, Math.round(3 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 5, s) * T + t * T * 1.4), y = oy + h(i, 6, s) * T;
        ctx.save(); ctx.translate(x, y); ctx.scale(3.5, 0.5); FX.blob(ctx, 0, 0, cell * 1.2, '#ffffff', 0.18); ctx.restore();
      });
      ctx.globalAlpha = 1;
    } else if (k === 'areia') {
      veu('196,150,90', 0.2 * pw);
      ctx.strokeStyle = 'rgba(220,180,120,0.55)'; ctx.lineWidth = Math.max(px, cell * 0.02); ctx.lineCap = 'round';
      ctx.beginPath();
      each(Math.round(40 * pow), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + t * T * (1.2 + h(i, 3, s) * 0.8)), y = oy + wrap(h(i, 2, s) * T + Math.sin(t * 1.5 + i) * cell * 0.4 + t * cell * 0.3);
        ctx.moveTo(x, y); ctx.lineTo(x - cell * (0.3 + h(i, 4, s) * 0.5), y - cell * 0.05);
      });
      ctx.stroke();
      each(Math.max(1, Math.round(3 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 5, s) * T + t * T * 0.8), y = oy + h(i, 6, s) * T;
        ctx.save(); ctx.translate(x, y); ctx.scale(3, 0.8); FX.blob(ctx, 0, 0, cell * 1.6, '#d8b078', 0.28); ctx.restore();
      });
      // as bordas somem na areia
      ctx.globalAlpha = 1;
      const r0 = Math.min(W, H) * 0.3, r1 = Math.hypot(W, H) * 0.55, gr = ctx.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
      gr.addColorStop(0, 'rgba(190,145,85,0)'); gr.addColorStop(1, `rgba(190,145,85,${0.75 * pw})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else if (k === 'miragem') {
      veu('255,196,110', 0.09 * pw);
      // o ar tremendo: as faixas claras e onduladas que sobem devagar
      ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = cell * 0.5; ctx.lineCap = 'round';
      each(Math.max(1, Math.round(4 * pow)), (ox, oy, i, s) => {
        const y0 = oy + wrap(h(i, 2, s) * T - t * cell * 0.4), x0 = ox + h(i, 1, s) * T * 0.5;
        ctx.beginPath(); for (let j = 0; j <= 12; j++) { const x = x0 + j * cell * 0.5, y = y0 + Math.sin(t * 2.2 + j * 0.9 + i) * cell * 0.18; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.globalAlpha = 0.05 + 0.03 * Math.sin(t * 1.5 + i); ctx.strokeStyle = '#fff2d0'; ctx.stroke();
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else if (k === 'nuvens') {
      // as sombras das nuvens: as manchas grandes que passam devagar pelo chão
      each(1, (ox, oy, i, s) => {
        for (let j = 0; j < 3; j++) {
          const x = ox + wrap(h(j, 1, s) * T + t * cell * 0.35), y = oy + wrap(h(j, 2, s) * T + t * cell * 0.12), r = cell * (2.4 + h(j, 3, s) * 2);
          for (const dx of [0, -T]) for (const dy of [0, -T]) FX.blob(ctx, x + dx, y + dy, r, '#0a0e18', 0.2 * pw + 0.06);
        }
      });
      ctx.globalAlpha = 1;
    } else if (k === 'nevoaRasteira') {
      // a névoa no chão: as faixas baixas e compridas, que andam de lado
      each(Math.max(2, Math.round(5 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + t * cell * (0.3 + h(i, 3, s) * 0.3)), y = oy + h(i, 2, s) * T, r = cell * (1.6 + h(i, 4, s) * 1.4);
        for (const dx of [0, -T]) { ctx.save(); ctx.translate(x + dx, y); ctx.scale(2.6, 0.55); FX.blob(ctx, 0, 0, r, '#eef3f6', 0.26 + 0.08 * Math.sin(t * 0.5 + i)); ctx.restore(); }
      });
      ctx.globalAlpha = 1;
    } else if (k === 'aurora') {
      veu('6,10,30', 0.12 * pw);
      // as cortinas de luz: as faixas verdes e roxas, onduladas, de um lado ao outro da cena
      ctx.globalCompositeOperation = 'lighter';
      const faixas = [['#3dffa0', 0.22], ['#7a5aff', 0.42], ['#3dd8ff', 0.62]];
      for (const [cor, fy] of faixas) {
        const passo = cell * 1.5, alto = cell * 5;
        for (let x = 0; x < W; x += passo) {
          const y = H * fy + Math.sin(x / (cell * 9) + t * 0.35 + fy * 7) * cell * 3, a = (0.13 + 0.08 * Math.sin(x / (cell * 4) - t * 0.8 + fy * 3)) * pw;
          const gr = ctx.createLinearGradient(0, y - alto, 0, y + alto * 0.3);
          gr.addColorStop(0, cor + '00'); gr.addColorStop(0.75, cor); gr.addColorStop(1, cor + '00');
          ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = gr; ctx.fillRect(x, y - alto, passo + 1, alto * 1.3);
        }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else if (k === 'cadentes') {
      veu('6,10,30', 0.08 * pw);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      each(1, (ox, oy, i, s) => {
        for (let j = 0; j < 2; j++) {
          const per = 3 + h(j, 4, s) * 4, f = ((t + h(j, 5, s) * per) % per) / 0.9;
          if (f > 1) continue;
          const x0 = ox + h(j, 1, s) * T, y0 = oy + h(j, 2, s) * T * 0.6, dx = cell * 4, dy = cell * 2, x = x0 + dx * f, y = y0 + dy * f;
          const gr = ctx.createLinearGradient(x - dx * 0.5, y - dy * 0.5, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,250,220,0.95)');
          ctx.globalAlpha = Math.sin(f * Math.PI); ctx.strokeStyle = gr; ctx.lineWidth = Math.max(1.5 * px, cell * 0.05); ctx.beginPath(); ctx.moveTo(x - dx * 0.5, y - dy * 0.5); ctx.lineTo(x, y); ctx.stroke();
          FX.blob(ctx, x, y, cell * 0.25, '#fff4c0', Math.sin(f * Math.PI) * 0.8);
        }
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else if (k === 'sangue') {
      veu('110,0,10', 0.1 * pw);
      chuva(36, cell * 0.5, 0.25, 1.4, 'rgba(170,20,30,0.7)', 1.3);
      aneis(10, 'rgba(160,20,30,0.75)');
    } else if (k === 'corrupcao') {
      veu('40,70,20', 0.1 * pw);
      chuva(32, cell * 0.45, 0.3, 1.3, 'rgba(150,230,90,0.55)', 1.2);
      // as poças que fumegam (paradas: sorteadas por ladrilho)
      each(2, (ox, oy, i, s) => {
        const x = ox + h(i, 8, s) * T, y = oy + h(i, 9, s) * T, r = cell * (0.6 + h(i, 10, s) * 0.6);
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, h(i, 11, s), 0, TAU); ctx.fill();
        for (let j = 0; j < 3; j++) { const f = (t * 0.25 + j / 3 + h(i, 12, s)) % 1; FX.blob(ctx, x + Math.sin(f * 4 + j) * cell * 0.3, y - f * cell * 1.6, cell * (0.25 + f * 0.5), '#9ad86a', (1 - f) * 0.3); }
      });
      ctx.globalAlpha = 1;
    } else if (k === 'esporos') {
      ctx.globalCompositeOperation = 'lighter';
      each(Math.max(3, Math.round(16 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 1, s) * T + Math.sin(t * (0.2 + h(i, 3, s) * 0.2) + i) * cell * 1.2), y = oy + wrap(h(i, 2, s) * T - t * cell * (0.15 + h(i, 4, s) * 0.2));
        const tw = 0.5 + 0.5 * Math.sin(t * (0.7 + h(i, 5, s)) + i);
        FX.blob(ctx, x, y, cell * (0.13 + h(i, 6, s) * 0.1), i % 3 ? '#7affe0' : '#c88aff', 0.45 + tw * 0.55);
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else if (k === 'submerso') {
      veu('20,80,140', 0.2 * pw);
      // a luz ondulando no fundo (as cáusticas) e as bolhas subindo
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#bfefff'; ctx.lineWidth = Math.max(px, cell * 0.1); ctx.lineJoin = 'round';
      each(Math.max(2, Math.round(6 * pow)), (ox, oy, i, s) => {
        const x0 = ox + h(i, 1, s) * T, y0 = oy + h(i, 2, s) * T;
        ctx.globalAlpha = 0.07 + 0.05 * Math.sin(t * 1.2 + i);
        ctx.beginPath(); for (let j = 0; j <= 8; j++) { const x = x0 + j * cell * 0.6, y = y0 + Math.sin(t * 1.6 + j * 1.1 + i) * cell * 0.5 + Math.cos(t * 0.9 + j) * cell * 0.2; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(220,245,255,0.75)'; ctx.lineWidth = Math.max(0.8 * px, cell * 0.015);
      each(Math.max(2, Math.round(10 * pow)), (ox, oy, i, s) => {
        const x = ox + wrap(h(i, 3, s) * T + Math.sin(t * 2 + i) * cell * 0.2), y = oy + wrap(h(i, 4, s) * T - t * cell * (0.8 + h(i, 5, s) * 0.6)), r = cell * (0.04 + h(i, 6, s) * 0.06);
        ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    } else if (k === 'fagulhas') {
      ctx.globalCompositeOperation = 'lighter';
      const cores = ['#ff7ad8', '#7ad8ff', '#ffd77a', '#a87aff', '#7affa0'];
      each(Math.max(3, Math.round(14 * pow)), (ox, oy, i, s) => {
        const f = (t * (0.15 + h(i, 3, s) * 0.15) + h(i, 4, s)) % 1;
        const x = ox + h(i, 1, s) * T + Math.sin(f * 12 + i) * cell * 0.4, y = oy + wrap(h(i, 2, s) * T - f * cell * 3);
        const tw = Math.sin(t * (3 + h(i, 5, s) * 4) + i);
        FX.blob(ctx, x, y, cell * 0.2, cores[i % 5], Math.max(0.15, tw) * Math.sin(f * Math.PI) * 1.2);
        if (tw > 0.7) { ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.8 * px, cell * 0.012); ctx.beginPath(); ctx.moveTo(x - cell * 0.08, y); ctx.lineTo(x + cell * 0.08, y); ctx.moveTo(x, y - cell * 0.08); ctx.lineTo(x, y + cell * 0.08); ctx.stroke(); }
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }

  /* ---- Quadro completo ---- */
  let vidaPx = null;
  // (lote 310) onde há terreno pintado que não é de capim (água, fosso, plataforma, montanha): uma máscara na resolução da arte
  let bloqC = { k: '', m: null };
  function bloqueioTer(sc, cv) {
    const ts = sc.shapes.filter(s => isTer(s) && s.ter.t !== 'morro' && !(s.gera && sc.px));
    if (!ts.length) return null;
    const k = cv.width + 'x' + cv.height + ':' + ts.map(s => s.id + (s.x || 0) + (s.pts ? s.pts.length + s.pts[0] : 0)).join(',');
    if (bloqC.k === k) return bloqC.m;
    const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height; const g = off.getContext('2d', { willReadFrequently: true }), f = cv.width / (sc.cols * sc.cell);
    g.setTransform(f, 0, 0, f, 0, 0); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    for (const s of ts) { terPath(g, s); if (s.k === 'free') { g.lineWidth = Math.max(4, s.sw || 0); g.stroke(); } else g.fill(); }
    const D = g.getImageData(0, 0, off.width, off.height).data, m = new Uint8Array(off.width * off.height);
    for (let i = 0; i < m.length; i++) m[i] = D[i * 4 + 3] > 40 ? 1 : 0;
    bloqC = { k, m }; return m;
  }
  function draw(ts) {
    const sc = Store.scene();
    if (!sc || cw < 2) return;
    if (typeof PainelBarras !== 'undefined') PainelBarras.novoQuadro();      // (lote 44) os alvos dos selos, de novo a cada quadro
    const z = App.view.z, px = 1 / z, W = sceneW(sc), H = sceneH(sc), gm = isGM();
    if (Vision.isDirty()) Vision.update(sc, App.viewer);
    const vo = Vision.out;
    const t = motion() ? tNow : 1.7;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = theme.table; ctx.fillRect(0, 0, cv.width, cv.height);
    setWorld(ctx);

    // Fundo e grade (recortados no retângulo da cena)
    ctx.save();
    if (App.view.x < 0 || App.view.y < 0 || App.view.x + cw / z > W || App.view.y + ch / z > H) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24 * dpr; ctx.shadowOffsetY = 6 * dpr; }      // (lote 593) a sombra da mesa, só com a beira do mapa à vista
    ctx.fillStyle = sc.bgColor; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    const bg = Assets.img(sc.bg.asset);
    if (bg) {
      // (lote 81) um fundo grande: a cópia reduzida que basta para o zoom de agora (pixels da imagem por pixel da tela)
      const dw = sc.bg.stretch ? W : W * (sc.bg.scale || 1), dpr = window.devicePixelRatio || 1;
      const img = Assets.escolher(bg, bg.naturalWidth / (dw * z * dpr));
      // (lote 256) o fundo em pixel (as cidades grandes convertidas): ampliado sem suavizar
      if (sc.bg.pixel) ctx.imageSmoothingEnabled = bg.naturalWidth / (dw * z * dpr) > 1;
      if (sc.bg.stretch) ctx.drawImage(img, 0, 0, W, H);
      else ctx.drawImage(img, sc.bg.dx || 0, sc.bg.dy || 0, dw, dw * bg.naturalHeight / bg.naturalWidth);
      ctx.imageSmoothingEnabled = true;
    }
    // (lote 251) o plano em pixel: desenhado uma vez (no cache) e ampliado sem suavizar quando o pixel de arte cabe
    { const pxc = sc.px ? PixelMapa.canvasDe(sc) : null; pxTetos = pxc;
      if (pxc) {
        const dpr2 = window.devicePixelRatio || 1, artePx = (W / pxc.width) * z * dpr2; ctx.save(); ctx.imageSmoothingEnabled = artePx < 1; ctx.drawImage(pxc, 0, 0, W, H); ctx.restore();
        // (lote 260) a animação leve do mapa em pixel (só com o movimento ligado e de perto o bastante para ver)
        vidaPx = motion() && artePx >= 0.6 ? pxc : null;
      } else vidaPx = null; }
    drawTerrain(sc, px, W, H);
    if (motion() && temAgua(sc)) emPixel(sc, p2 => drawAgua(sc, p2, t), px, 16);       // (lote 48) a água que corre (lote 303: em pixel também)
    drawTerrain(sc, px, W, H, 'alto');
    // (lote 260/303) a vida do mapa em pixel, por cima do chão e da água pintada: o capim, a água, os bichos e os tokens no chão
    if (vidaPx) {
      const toks = []; for (const tk of sc.tokens) if (!tk.prop && (isGM() || !tk.hidden)) { const [tw, th] = tokWH(tk); toks.push({ id: tk.id, x: tk.x + tw * sc.cell / 2, y: tk.y + th * sc.cell / 2, r: Math.min(tw, th) * sc.cell * 0.42 }); }
      vidaPx._fx && (vidaPx._fx.bloq = bloqueioTer(sc, vidaPx));      // (lote 310) o capim não nasce na água, no fosso, na plataforma e na rocha pintados
      const fogos = []; for (const tk of sc.tokens) { const dP = tk.prop && Props.P[tk.prop]; if (!tk.light || tk.light.on === false || !(tk.light.dim > 0) || (!isGM() && tk.hidden)) continue; const [x0, y0] = tokC(tk, sc), g = !!(dP && dP.fogo && FOGO_GRANDE.includes(tk.prop)); fogos.push({ id: tk.id, x: x0, y: y0, g, fogo: !!(dP && dP.fogo), c: tk.light.c, cel: sc.cell, r: sc.cell * (tk.prop === 'fogueira' || tk.prop === 'braseiro' ? 2.6 : g ? 2 : 0) }); }
      for (const l of sc.lights || []) if (l.on && l.dim > 0) fogos.push({ id: l.id, x: l.x, y: l.y, g: false, fogo: false, c: l.c, cel: sc.cell, r: 0 });
      ctx.save(); PixelMapa.desenharFx(ctx, vidaPx, W / vidaPx.width, t, (x, y) => naVista(x, y, 40), App.fxRico !== false, sc, toks, fogos); ctx.restore();
    }
    drawGrid(sc, px);
    ctx.restore();

    // (lote 275) as formas (o estrado, a plataforma, o palco…) em pixel na cena em pixel: 16 pontos por quadrado
    if (sc.shapes.some(s => !s.top && !isTer(s) && shapeShown(s)) || (typeof Marcas !== 'undefined' && Marcas.locais(sc).length)) emPixel(sc, () => { for (const s of sc.shapes) if (!s.top && !isTer(s) && shapeShown(s)) { ctx.globalAlpha = s.gm ? 0.7 : 1; drawShape(ctx, s); } ctx.globalAlpha = 1;
      if (typeof Marcas !== 'undefined') { for (const s of Marcas.locais(sc)) drawShape(ctx, s); if (sc.px) { ctx.save(); MarcasArte.agua(ctx, sc, ts, motion()); ctx.restore(); } if (motion() && MarcasArte.temVida(sc)) { ctx.save(); MarcasArte.vida(ctx, sc, ts); ctx.restore(); } } }, px, 16);      // (lote 309) o sangue que o jogador já vê, antes do mestre gravar
    ctx.globalAlpha = 1;

    // Para os jogadores com névoa, cada nível vivo só aparece dentro do que eles enxergam.
    const masked = !gm && !!vo.vis;
    const layer = fn => {
      if (!masked) { fn(ctx); return; }
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
      lctx.clearRect(0, 0, live.width, live.height);
      setWorld(lctx);
      fn(lctx);
      lctx.globalCompositeOperation = 'destination-in'; lctx.globalAlpha = 1;
      lctx.drawImage(vo.vis, 0, 0, vo.w, vo.h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(live, 0, 0);
      setWorld(ctx);
    };
    if (sc.effects.some(e => !(FX.P[e.fx] || FX.P.fogo).glow)) { if (!masked) emPixel(sc, p2 => drawFx(ctx, sc, p2, t, false), px, 16, null, null, true); else layer(c => emPixel(sc, p2 => drawFx(emPx ? ctx : c, sc, p2, t, false), px, 16, null, c, true)); }      // (lote 365: o jogador com névoa também vê em pixel)

    // Tom da hora do dia: colore o mapa, não os tokens
    const tone = TONES.find(x => x.id === sc.tone);
    if (tone && tone.tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = tintDoCeu(tone, sc.ceu); ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Luz e escuridão sobre o mapa
    if (vo.dark) {
      if (vo.px) ctx.imageSmoothingEnabled = false;                  // (lote 270) a luz em pixel: ampliada sem suavizar
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(vo.glow, 0, 0, vo.w, vo.h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(vo.dark, 0, 0, vo.w, vo.h);
      ctx.imageSmoothingEnabled = true;
      if (motion()) drawFlicker(sc, t);
    }

    // (lote 405) a luz viva no chão (por cima da escuridão, por baixo dos tokens): as poças de luz, as janelas e as sombras
    if (motion() || sc.light !== 'claro') { try { layer(c => luzViva(c, sc, t, 'chao', vo)); } catch (e) { console.error(e); } }
    // A neblina fica por baixo dos tokens, para eles continuarem legíveis; chuva, neve e afins caem por cima de tudo.
    const mist = !!sc.weather && WEATHER_CHAO.has(sc.weather.k);      // (lote 158: e a névoa rasteira e as sombras das nuvens)
    if (mist) comAbrigo(sc, () => emPixel(sc, p2 => drawWeather(sc, p2, t), px, 16));      // (lote 282: 16 pontos por quadrado, gotas finas; 286: não dentro das construções)

    layer(c => drawUpper(c, sc, px, t));
    if (sc.gm) CidadeEfeitos.desenhar(ctx, sc);      // (lote 537) o ladrão marcado, só para o mestre
    if (motion()) { try { layer(c => luzViva(c, sc, t, 'ar', vo)); } catch (e) { console.error(e); } }      // (lote 405) a poeira na luz e o contorno aceso
    // (lote 403) os telhados das casas abertas: por cima dos tokens; somem quando um token de jogador entra (o mestre vê meio
    // transparente). Para o jogador com névoa, o telhado de uma casa que ele vê por fora fica por cima da névoa.
    const tetosVis = [];
    if (pxTetos && pxTetos._tetos && pxTetos._tetos.length && sc.tetos !== false) {
      const kk = W / pxTetos.width, cellQ = sc.cell / ((pxTetos._tetos[0] || {}).q || 2), dentroDe = [];
      for (const tk of sc.tokens) if (!tk.prop && tk.owner && !tk.hidden) { const [x0, y0] = tokC(tk, sc); dentroDe.push([Math.floor(x0 / cellQ), Math.floor(y0 / cellQ)]); }
      const ab = abrigoDe(sc), chk = TETO_CHK.getContext('2d');
      let amostra = null;
      if (!gm && vo.vis) {      // o que o jogador enxerga, num quadrado por ponto (refeito a cada ~1/4 de segundo)
        const agora = performance.now();
        if (!TETO_VIS.t || agora - TETO_VIS.t > 250 || TETO_VIS.sc !== sc.id) {
          const C = sc.cols | 0, R = sc.rows | 0, cv2 = TETO_VIS.cv || (TETO_VIS.cv = document.createElement('canvas')); cv2.width = C; cv2.height = R;
          const g4 = cv2.getContext('2d', { willReadFrequently: true }); g4.clearRect(0, 0, C, R); g4.drawImage(vo.vis, 0, 0, C, R);
          TETO_VIS.d = g4.getImageData(0, 0, C, R).data; TETO_VIS.C = C; TETO_VIS.R = R; TETO_VIS.t = agora; TETO_VIS.sc = sc.id;
        }
        amostra = (i, j) => i >= 0 && j >= 0 && i < TETO_VIS.C && j < TETO_VIS.R && TETO_VIS.d[(j * TETO_VIS.C + i) * 4 + 3] > 40;
      }
      for (const te of pxTetos._tetos) {
        // só é casa o assoalho fechado pelas paredes (a ponte de tábuas e o deque ficam sem telhado)
        const meio = te.meio || (te.meio = (() => { let best = null; for (let j = 0; j < te.gh; j++) for (let i = 0; i < te.gw; i++) if (te.dentro[j * te.gw + i]) { const d = Math.abs(i - te.gw / 2) + Math.abs(j - te.gh / 2); if (!best || d < best[2]) best = [i, j, d]; } return best; })());
        if (!meio || (te.solto ? false : !ab) || !te.solto && chk.isPointInPath(ab, (te.x0 + meio[0] + 0.5) * cellQ, (te.y0 + meio[1] + 0.5) * cellQ, 'evenodd')) continue;
        if (dentroDe.some(([i, j]) => i >= te.x0 && j >= te.y0 && i < te.x0 + te.gw && j < te.y0 + te.gh && te.dentro[(j - te.y0) * te.gw + (i - te.x0)])) continue;
        const X = te.ax * kk, Y = te.ay * kk, Wd = te.cv.width * kk, Hd = te.cv.height * kk; if (!naVista(X + Wd / 2, Y + Hd / 2, Math.max(Wd, Hd))) continue;
        let fora = false;
        if (amostra) {      // a volta da casa (um quadrado para fora): se o jogador vê algum pedaço, vê o telhado
          const q2 = te.gw / (Wd / sc.cell) || 2, i0 = Math.floor(te.x0 / (sc.cell / cellQ)) - 1, j0 = Math.floor(te.y0 / (sc.cell / cellQ)) - 1, i1 = Math.ceil((te.x0 + te.gw) / (sc.cell / cellQ)), j1 = Math.ceil((te.y0 + te.gh) / (sc.cell / cellQ));
          for (let i = i0; i <= i1 && !fora; i++) fora = amostra(i, j0) || amostra(i, j1);
          for (let j = j0; j <= j1 && !fora; j++) fora = amostra(i0, j) || amostra(i1, j);
        }
        const nv = motion() && sc.weather && /neve|nevasc/.test(sc.weather.k || '') ? PixelMapa.neveNivel(sc) : 0, ns = nv ? PixelMapa.neveDoTeto(te, nv) : null;      // (lote 404) a neve no telhado
        if (fora) { tetosVis.push([te.cv, X, Y, Wd, Hd]); if (ns) tetosVis.push([ns, X, Y, Wd, Hd]); }
        else { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = gm ? 0.72 : 1; ctx.drawImage(te.cv, X, Y, Wd, Hd); if (ns) ctx.drawImage(ns, X, Y, Wd, Hd); ctx.restore(); }
      }
    }

    for (const s of sc.shapes) if (s.top && !isTer(s) && shapeShown(s)) { ctx.globalAlpha = s.gm ? 0.7 : 1; drawShape(ctx, s); }
    ctx.globalAlpha = 1;

    if (!mist && sc.weather && sc.weather.k) comAbrigo(sc, () => emPixel(sc, p2 => drawWeather(sc, p2, t), px, 16));

    // (lote 487) a poeira dos golpes e a luz no ar, por baixo da névoa
    if (motion()) { try { const vz = (VENTOSO[sc.weather && sc.weather.k] || 0) * -1; if (Poeira.ativo()) Volume.poeira(ctx, sc, { naVista, vento: vz }); if (Volume.tem(sc)) { const ab = sc.weather && sc.weather.abrigo === false ? null : abrigoDe(sc), chk = TETO_CHK.getContext('2d'); Volume.desenhar(ctx, sc, { t, naVista, vento: vz, fontes: fontesDeLuz(sc, gm), abrigado: ab ? (x, y) => !chk.isPointInPath(ab, x, y, 'evenodd') : null }); } } catch (e) { console.error(e); } }
    try { Espiritual.desenhar(ctx, sc, { layer, emPixel: fn => emPixel(sc, () => fn(ctx), px, 16), corpo: (c, k) => { if (k.prop) { drawProp(c, k, sc, px, App.anim ? performance.now() / 1000 : 1.3); return; } if (k.vivo) Vivo.atras(c, k, sc, px); if (k.vivo && Vivo.semCorpo(k)) return; Roupas.atras(c, k, sc, px); drawTokenBody(c, k, sc, px); Roupas.frente(c, k, sc, px); }, topo: (c, k) => { if (!k.prop && !Entradas.oculto(k)) drawTokenTop(c, k, sc, px); } }); } catch (e) { console.warn(e); }      // (lote 475) o avesso, antes da névoa
    // Névoa
    if (vo.fog) ctx.drawImage(vo.fog, 0, 0, vo.w, vo.h);
    if (CatacumbaJogo.penumbra(sc) > 0.01) emPixel(sc, () => CatacumbaJogo.escurece(ctx, sc), px, 16);      // (lote 572)
    // (lote 406) os olhos no escuro: por cima da escuridão e da névoa, para todos (menos os ocultos); somem quando uma luz chega
    { const olhos = sc.tokens.filter(tk => tk.prop === 'olhosEscuro' && (gm || !tk.hidden));
      if (olhos.length) { const L = fontesDeLuz(sc, gm); for (const tk of olhos) { const [x, y, R] = tokC(tk, sc); if (!naVista(x, y, R * 2) || L.some(l => Math.hypot(x - l.x, y - l.y) < l.dim * 0.8)) continue; ctx.save(); ctx.globalAlpha = tk.hidden ? 0.5 : 1; ctx.translate(x, y); Props.P.olhosEscuro.draw(ctx, R, tk, hashStr(tk.id) % 7, 0, tk); ctx.restore(); } } }
    // (lote 428) os telhados das casas fechadas: quem está do lado de fora vê o telhado inteiro, e não um buraco preto atrás da
    // parede. O telhado é tirado do próprio mapa e pintado por cima da névoa (com a escuridão da cena); quem está escondido
    // lá dentro continua escondido, embaixo dele.
    if (!gm && vo.fog && vo.vis && pxTetos && sc.px) { try { telhadosFechados(sc, vo, pxTetos, W, H, naVista); } catch (e) { console.error(e); } }
    if (tetosVis.length) { ctx.save(); ctx.imageSmoothingEnabled = false; for (const [c2, X, Y, Wd, Hd] of tetosVis) ctx.drawImage(c2, X, Y, Wd, Hd); ctx.restore(); }      // (lote 403)

    // Véu do mestre: por cima do mapa, dos desenhos, dos efeitos e dos tokens; por baixo de tudo o que é da interface.
    if (gm && vo.veil) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.drawImage(vo.veil, 0, 0, vo.w, vo.h); ctx.restore(); }

    // Interface sobre o mapa
    if (gm && sc.walls.length) emPixel(sc, p2 => drawWalls(sc, p2), px, 32, null, null, false, App.tool === 'wall' || sc.walls.some(w => selHas('walls', w.id)) ? null : PAREDES);
    if (gm) drawLights(sc, px);       // (lote 276: as linhas das paredes em pixel, na cena em pixel)
    for (const s of doorSpots(sc)) drawOpening(ctx, s, px, gm);
    drawDurations(sc, px);
    if (Escudos.temNoMapa(sc)) emPixel(sc, () => Escudos.desenhar(ctx, sc), px, 16);      // (lote 510) as rachaduras dos escudos
    drawPvZonas(sc, px);
    drawTurnRing(sc, px);
    drawTargets(sc, px);
    drawSelection(sc, px);
    drawNums(sc, px);
    Tools.drawPreview(ctx, px, sc);
    if (typeof PixelPincel !== 'undefined') PixelPincel.desenhar(ctx, sc);      // (lote 314) a casa sendo desenhada
    Empurrao.desenhar(ctx, px, sc); GolpeEsp.desenharMira(ctx, px, sc);
    Arremesso.desenhar(ctx, px, sc);      // (lote 441)
    Portais.desenhar(ctx, px, sc); Mundo.desenharMira(ctx, px, sc); EfeitosMestre.desenhar(ctx, px, sc); Pincel.desenhar(ctx, px, sc); RuinaJogo.desenhar(ctx, px, sc); Ruir.desenhar(ctx, px, sc); RuinaPlano.desenhar(ctx, px, sc); Bombardeio.desenhar(ctx, px, sc); CatacumbaJogo.desenhar(ctx, px, sc); EncontroJogo.desenhar(ctx, px, sc);      // (lote 436)
    Vento.desenhar(ctx, px, sc);      // (lote 542)
    if (typeof HabAcao !== 'undefined') HabAcao.desenhar(ctx, px, sc);      // (lote 185) a mira de uma habilidade
    if (typeof Ataque !== 'undefined') Ataque.desenhar(ctx, px, sc);        // (lote 318) a mira do ataque, o pente, os textos
    if (typeof Especial !== 'undefined') Especial.desenhar(ctx, px, sc);    // (lote 322) o parado no tempo, o velho, o acelerado, a premonição
    // (lote 65) os rabiscos do lápis, por cima de tudo (da névoa também: são recados para a mesa)
    try { lapisAnima = typeof Lapis !== 'undefined' && Lapis.desenhar(ctx, sc, px, Tools.rascunhoLapis ? Tools.rascunhoLapis() : null); } catch (e) { lapisAnima = false; }
    drawFloats(sc, px, ts);
    drawPings(sc, px, ts);
    if (Mortes.ativo()) try { Mortes.desenhar(sc, { layer, emPixel: fn => emPixel(sc, () => fn(ctx), px, 16), corpo: (c, k) => { if (k.vivo) Vivo.atras(c, k, sc, px); if (k.vivo && Vivo.semCorpo(k)) return; Roupas.atras(c, k, sc, px); drawTokenBody(c, k, sc, px); Roupas.frente(c, k, sc, px); } }); } catch (e) { console.warn(e); }      // (lote 511) o chefe morre, ou renasce
    if (GolpeEsp.ativo() || ChaoAberto.ativo()) emPixel(sc, () => { if (GolpeEsp.ativo()) GolpeArte.frente(ctx, sc); Entradas.frente(ctx, sc); }, px, 16);
    if (ChefePainel.ativo() || ChefeMais.temNoMapa(sc)) emPixel(sc, () => { ctx.save(); try { ChefeMais.desenhar(ctx, sc); ChefePainel.desenhar(ctx, sc); ChefePainel.fraseDe(sc); } catch (e) { console.warn(e); } ctx.restore(); }, px, 16);      // (lotes 472 e 473)      // (lote 454) os golpes especiais
    // (lote 462) quem está sendo pego por um golpe aparece por cima do efeito; por cima dele, só o que segura na borda (os dedos, os grilhões, o escudo)
    if (sc.pas) { try { ctx.save(); setWorld(ctx); RegiaoEfeitos.desenhar(ctx, sc); ctx.restore(); } catch (e) { console.error(e); } }      // (lote 492)
    { const ids = GolpeEsp.ativo() ? GolpeArteCena.porCima(sc) : null; if (ids && ids.size) { const l = sc.tokens.filter(tk => ids.has(tk.id) && !tk.prop && (gm || (!tk.hidden && tokNaoSumiu(tk)))); layer(c => { for (const tk of l) { if (!(tk.vivo && Vivo.semCorpo(tk))) { Roupas.atras(c, tk, sc, px); drawTokenBody(c, tk, sc, px); Roupas.frente(c, tk, sc, px); } drawTokenTop(c, tk, sc, px); } }); if (l.length) layer(c => emPixel(sc, () => GolpeArteCena.naBorda(emPx ? ctx : c, sc, l), px, 16, null, c)); } }
    if (CartaFx.ativo()) CartaFx.desenhar(ctx, sc, performance.now());      // (lote 528) o efeito da carta jogada
    if (App.habFx && App.habFx.length) emPixel(sc, p2 => drawHabFx(sc, p2, ts), px, 16);                // (lote 272: as habilidades em pontinhos, na cena em pixel)
    // (lote 299) o clarão do raio (a tela fica branca e volta) e o tremor (para o próximo quadro)
    treme = [0, 0];
    if (telaViva() && motion()) {
      const age = performance.now() - App.tela.t0;
      if (App.tela.k === 'clarao') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(235,245,255,${(0.75 * (1 - age / 420)).toFixed(3)})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
      else { const a = 9 * (1 - age / 520); treme = [Math.sin(age / 18) * a, Math.cos(age / 23) * a * 0.7]; }
    } else if (App.tela && !telaViva()) App.tela = null;
    UI.frame();
  }

  return { motion, request, resize, readTheme, fit, chega, zoomAt, centerOn, toScreen, drawShape, drawTer, drawMeasure, label, rr, size: () => [cw, ch], cv, stats };
})();
