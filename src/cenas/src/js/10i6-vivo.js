/* ---------------------------------------------------------------
   10i6. OS TOKENS VIVOS (lote 391): vermes, cobras, nagas e chefes com tentáculos
   · Parado: respira, balança ou flutua. Ao apanhar: treme e pisca vermelho. Ao chegar a 0 de vida: afunda.
   · Serpente: o corpo (em gomos) segue a cabeça pelo caminho que ela fez e ondula parado.
   · Chefe: tentáculos em pixel que se mexem sozinhos; com "cada um tem vida", cada ponta é um token pequeno (com
     a barra), e o tentáculo vai do chefe até ela; a ponta morta recolhe.
   · Tentáculo solto: um tentáculo que sai de um buraco no chão.
   · Brotar (do chão rachando ou da sombra que anda por baixo) e o Golpe com aviso (a área pisca, o tentáculo
     desce, o chão treme) — o mestre manda pelos botões; todos veem.
   Tudo é desenho: cada aparelho anima por conta própria (não grava nada a cada quadro).
   --------------------------------------------------------------- */
const Vivo = (() => {
  const agora = () => performance.now() / 1000;
  const rastro = new Map();          // id → [[x, y], …] o caminho da cabeça (o mais novo primeiro)
  const vida0 = new Map();           // id → a vida da última vez (para ver o golpe e a morte)
  const evs = new Map();             // id do acontecimento → a hora em que este aparelho o viu
  const hits = new Map(), mortes = new Map();
  let mira = null;                   // { de, k: 'golpe' | 'solto' }

  const tem = t => !!(t && t.vivo);
  const semCorpo = t => tem(t) && (t.vivo.k === 'parte' || t.vivo.k === 'solto');
  const visto = id => { if (!evs.has(id)) evs.set(id, agora()); return agora() - evs.get(id); };
  const hpDe = t => { const b = (t.bars || []).find(x => x.on); return b ? [b.v, b.m] : null; };
  const escurece = (hex, k) => { const n = parseInt((hex || '#6a4a7a').slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const corDe = t => (t.vivo && t.vivo.cor) || t.color || '#6a4a7a';

  function animando(sc) {
    if (!sc) return false;
    for (const t of sc.tokens) if (t.vivo) return true;
    return hits.size > 0;
  }

  // ---------------- o que se mexe no próprio token ----------------
  function noToken(c, t, cx, cy, r) {
    const v = t.vivo, T = agora();
    if (!v) return;
    // a vida: caiu → treme; chegou a 0 → afunda
    const hp = hpDe(t);
    if (hp) {
      const a = vida0.get(t.id);
      if (a != null && hp[0] < a) hits.set(t.id, T);
      if (a != null && a > 0 && hp[0] <= 0) mortes.set(t.id, T);
      if (hp[0] > 0) mortes.delete(t.id);
      vida0.set(t.id, hp[0]);
    }
    const h = hits.get(t.id);
    if (h != null) { const a = T - h; if (a > 0.45) hits.delete(t.id); else { const k = (1 - a / 0.45); c.translate(Math.sin(a * 70) * r * 0.12 * k, Math.cos(a * 55) * r * 0.05 * k); } }
    const m = mortes.get(t.id);
    if (m != null) { const k = Math.min(1, (T - m) / 1.2); c.translate(cx, cy); c.scale(1 - 0.22 * k, 1 - 0.3 * k); c.translate(-cx, -cy + r * 0.25 * k); c.globalAlpha *= 1 - 0.4 * k; return; }
    // brotar: antes de sair, não aparece; ao sair, cresce de baixo
    if (v.br) {
      const a = visto(v.br.id), sai = v.br.k === 'sombra' ? 1.6 : 1.2;
      if (a < sai) { c.globalAlpha = 0; return; }
      if (a < sai + 0.6) { const k = (a - sai) / 0.6, q = 1 - Math.pow(1 - k, 3); c.translate(cx, cy + r); c.scale(0.4 + 0.6 * q, q); c.translate(-cx, -cy - r); }
    }
    const fase = (t.id.charCodeAt(3) || 0) * 0.37;
    if (v.p === 'respira') { const k = 1 + 0.035 * Math.sin(T * 2.2 + fase); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy); }
    else if (v.p === 'balanca') { c.translate(cx, cy + r); c.rotate(0.08 * Math.sin(T * 1.7 + fase)); c.translate(-cx, -cy - r); }
    else if (v.p === 'flutua') c.translate(0, -r * 0.1 * (1 + Math.sin(T * 2 + fase)) / 2);
  }

  // ---------------- um tentáculo em pixel (lote 391d: parado, numa curva fixa, até a ponta que o mestre arrasta) ----------------
  /* de (bx, by) até (tx, ty), numa curva leve (lado: 1 ou −1, sempre a mesma), a grossura w0 afinando. Pontinhos claros
     de um lado (as ventosas). Não se mexe sozinho. */
  function tentaculo(c, bx, by, tx, ty, w0, cor, px, lado) {
    const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, cv = 0.22 * L * lado;
    const c1 = [bx + dx * 0.3 + nx * cv, by + dy * 0.3 + ny * cv], c2 = [bx + dx * 0.72 - nx * cv * 0.45, by + dy * 0.72 - ny * cv * 0.45];
    const N = Math.max(12, Math.min(90, Math.round(L / Math.max(px * 2, w0 * 0.28)))), pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = 1 - u;
      pts.push([a * a * a * bx + 3 * a * a * u * c1[0] + 3 * a * u * u * c2[0] + u * u * u * tx, a * a * a * by + 3 * a * a * u * c1[1] + 3 * a * u * u * c2[1] + u * u * u * ty, w0 * (1 - u * 0.78)]);
    }
    const sn = v => Math.round(v / (px * 1.5)) * (px * 1.5);      // o ponto da arte (o jeito de pixel)
    c.fillStyle = escurece(cor, 0.4);
    for (const [x0, y0, w] of pts) { c.beginPath(); c.arc(sn(x0), sn(y0), w / 2 + px * 1.6, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = cor;
    for (const [x0, y0, w] of pts) { c.beginPath(); c.arc(sn(x0), sn(y0), w / 2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = escurece(cor, 1.35);
    for (let i = 1; i < pts.length - 1; i += 2) {
      const [x0, y0, w] = pts[i], [x1, y1] = pts[i + 1], an = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
      c.fillRect(sn(x0 + Math.cos(an) * w * 0.22) - px, sn(y0 + Math.sin(an) * w * 0.22) - px, px * 2.2, px * 2.2);       // as ventosas
    }
  }
  // as pontas deste token (chefe ou tentáculo do chão), pelo número do tentáculo
  const pontasDe = (t, sc) => sc.tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa && p.vivo.pa.de === t.id);
  // onde fica a ponta, antes de existir o token dela (o tentáculo esticado em volta, no comprimento padrão)
  function pontaPadrao(t, sc, i, n) {
    const v = t.vivo, s = t.size * sc.cell, cx = t.x + s / 2, cy = t.y + s / 2, L = s / 2 + (v.tl || 2.5) * sc.cell * 0.85;
    if (v.k === 'solto') { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5; return [cx + Math.cos(a) * L, cy + Math.sin(a) * L]; }
    const a = (i / n) * Math.PI * 2 + 0.4; return [cx + Math.cos(a) * L, cy + Math.sin(a) * L];
  }
  const mostra = new Map();      // id da ponta → onde ela aparece agora (anda até a posição nova: o tentáculo estica)

  // ---------------- o que fica embaixo do token: o corpo da serpente e os tentáculos ----------------
  function atras(c, t, sc, px) {
    const v0 = t.vivo; if (!v0) return;
    const v = vivoLimpo(v0) || v0;      // (os padrões de quem veio sem eles)
    if (semCorpo(t)) { const hp = hpDe(t), T0 = agora(); if (hp) { const a = vida0.get(t.id); if (a != null && hp[0] < a) hits.set(t.id, T0); if (a != null && a > 0 && hp[0] <= 0) mortes.set(t.id, T0); if (hp[0] > 0) mortes.delete(t.id); vida0.set(t.id, hp[0]); } if (hits.has(t.id) && T0 - hits.get(t.id) > 0.45) hits.delete(t.id); }
    const s = t.size * sc.cell, cx = t.x + s / 2, cy = t.y + s / 2, r = s / 2, T = agora(), fase = (t.id.charCodeAt(4) || 0) * 0.41;
    const cor = corDe(t);
    if (v.br && visto(v.br.id) < (v.br.k === 'sombra' ? 1.6 : 1.2)) return;      // ainda debaixo do chão
    const morto = mortes.has(t.id);
    if (v.k === 'serpente') {
      // o caminho da cabeça: anda junto; parado, fica
      const d = s * 0.42 * v.gr + s * 0.1, n = v.seg;
      let tr = rastro.get(t.id);
      if (!tr || tr.length < 2) { tr = []; for (let i = 1; i <= n + 1; i++) tr.push([cx, cy + i * d]); rastro.set(t.id, tr); }      // (o caminho vazio — de quando o tipo veio sem os gomos — começa de novo)
      const [hx, hy] = tr[0] || [cx, cy];
      const mov = Math.hypot(cx - hx, cy - hy);
      if (mov > d * 0.3) {
        const passos = Math.ceil(mov / (d * 0.5));      // o salto de um arraste vira uma linha de pontos
        for (let k = passos - 1; k >= 0; k--) tr.unshift([hx + (cx - hx) * (1 - k / passos), hy + (cy - hy) * (1 - k / passos)]);
        tr.splice(Math.max(n * 4 + 8, 40));
      }
      // os gomos, do rabo para a cabeça, a cada d pelo caminho
      const caminho = [[cx, cy]].concat(tr), gomos = [];
      let acum = 0, alvoD = d, i = 0;
      while (gomos.length < n && i < caminho.length - 1) {
        const [ax, ay] = caminho[i], [bx, by] = caminho[i + 1], L = Math.hypot(bx - ax, by - ay);
        if (acum + L >= alvoD) { const u = (alvoD - acum) / (L || 1); gomos.push([ax + (bx - ax) * u, ay + (by - ay) * u, Math.atan2(by - ay, bx - ax)]); alvoD += d; }
        else { acum += L; i++; }
      }
      const im = v.img && t.img ? Assets.img(t.img) : null;
      for (let g = gomos.length - 1; g >= 0; g--) {
        const [x, y, a] = gomos[g], u = (g + 1) / (n + 1), rr = r * v.gr * (1 - u * 0.62) + px;
        const ond = morto ? 0 : Math.sin(T * 3.2 - g * 0.75 + fase) * s * 0.06, ox = Math.cos(a + Math.PI / 2) * ond, oy = Math.sin(a + Math.PI / 2) * ond;
        c.fillStyle = escurece(cor, 0.4); c.beginPath(); c.arc(x + ox, y + oy, rr + px * 1.6, 0, Math.PI * 2); c.fill();
        if (im) { c.save(); c.beginPath(); c.arc(x + ox, y + oy, rr, 0, Math.PI * 2); c.clip(); const kk = Math.max(2 * rr / im.naturalWidth, 2 * rr / im.naturalHeight); c.drawImage(im, x + ox - im.naturalWidth * kk / 2, y + oy - im.naturalHeight * kk / 2, im.naturalWidth * kk, im.naturalHeight * kk); c.restore(); }
        else {
          c.fillStyle = g % 2 ? cor : escurece(cor, 0.88); c.beginPath(); c.arc(x + ox, y + oy, rr, 0, Math.PI * 2); c.fill();
          c.fillStyle = escurece(cor, 1.3); c.beginPath(); c.arc(x + ox - rr * 0.25, y + oy - rr * 0.3, rr * 0.35, 0, Math.PI * 2); c.fill();      // o brilho das escamas
        }
      }
    }
    if ((v.k === 'chefe' || v.k === 'solto') && v.tn) {
      if (v.k === 'solto') {      // o buraco no chão
        c.fillStyle = 'rgba(18,12,10,0.85)'; c.beginPath(); c.ellipse(cx, cy + r * 0.2, r * 0.6, r * 0.3, 0, 0, Math.PI * 2); c.fill();
        c.lineWidth = px * 2; c.strokeStyle = 'rgba(90,70,50,0.9)'; c.beginPath(); c.ellipse(cx, cy + r * 0.2, r * 0.68, r * 0.36, 0, Math.PI, Math.PI * 2); c.stroke();
      }
      const pontas = pontasDe(t, sc);
      for (let i = 0; i < v.tn; i++) {
        const base = v.k === 'solto' ? [cx + (i - (v.tn - 1) / 2) * r * 0.3, cy + r * 0.15] : (() => { const a = (i / v.tn) * Math.PI * 2 + 0.4; return [cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7]; })();
        const ponta = pontas.find(p => p.vivo.pa.i === i);
        let alvo = ponta ? [ponta.x + ponta.size * sc.cell / 2, ponta.y + ponta.size * sc.cell / 2] : pontaPadrao(t, sc, i, v.tn);
        // anda suave até a posição nova (o tentáculo estica até lá)
        const key = ponta ? ponta.id : t.id + ':' + i, ant = mostra.get(key);
        if (ant) { const nx = ant[0] + (alvo[0] - ant[0]) * 0.35, ny = ant[1] + (alvo[1] - ant[1]) * 0.35; alvo = Math.hypot(alvo[0] - nx, alvo[1] - ny) < px ? alvo : [nx, ny]; }
        mostra.set(key, alvo);
        const hp = ponta && hpDe(ponta), caido = morto || (hp && hp[0] <= 0);
        if (caido) alvo = [base[0] + (alvo[0] - base[0]) * 0.3, base[1] + (alvo[1] - base[1]) * 0.3];      // sem vida: cai mole, curto
        tentaculo(c, base[0], base[1], alvo[0], alvo[1], s * (v.k === 'solto' ? 0.32 : 0.3) * v.gr + px * 2, caido ? escurece(cor, 0.6) : cor, px, i % 2 ? -1 : 1);
      }
    }
  }

  // ---------------- por cima de tudo: o chão que racha, a sombra que anda ----------------
  function frente(c, sc, px) {
    const T = agora();
    for (const t of sc.tokens) {
      const v = t.vivo; if (!v && !hits.has(t.id)) continue;
      const s = t.size * sc.cell, cx = t.x + s / 2, cy = t.y + s / 2, r = s / 2;
      // o vermelho de quem apanhou
      const h = hits.get(t.id);
      if (h != null && T - h < 0.45) { c.save(); c.globalAlpha = 0.45 * (1 - (T - h) / 0.45); c.fillStyle = '#ff3030'; c.beginPath(); c.arc(cx, cy, r * 0.95, 0, Math.PI * 2); c.fill(); c.restore(); }
      if (!v) continue;
      // a ponta do tentáculo, para o mestre achar e arrastar: um anel tracejado pequeno
      if (v.k === 'parte' && isGM()) { c.save(); c.globalAlpha = 0.75; c.setLineDash([px * 3, px * 3]); c.lineWidth = px * 1.6; c.strokeStyle = '#ffd25e'; c.beginPath(); c.arc(cx, cy, Math.max(r * 0.9, px * 8), 0, Math.PI * 2); c.stroke(); c.restore(); }
      if (v.br) {
        const a = visto(v.br.id), sai = v.br.k === 'sombra' ? 1.6 : 1.2;
        if (a < sai + 1.2) {
          c.save();
          if (v.br.k === 'sombra' && a < sai) {      // a sombra que anda por baixo, em volta, e para no lugar
            const k = a / sai, ox = Math.cos(k * 7) * s * (1 - k) * 1.4, oy = Math.sin(k * 5) * s * (1 - k) * 0.8;
            c.globalAlpha = 0.25 + 0.35 * k; c.fillStyle = '#0a0806'; c.beginPath(); c.ellipse(cx + ox, cy + oy + r * 0.3, r * (0.8 + 0.3 * Math.sin(T * 9)), r * 0.45, Math.sin(k * 4) * 0.5, 0, Math.PI * 2); c.fill();
          } else if (v.br.k === 'racha') {           // as rachaduras crescendo e a terra pulando
            const k = Math.min(1, a / sai);
            c.strokeStyle = 'rgba(30,18,10,0.9)'; c.lineWidth = px * 2.4; c.lineCap = 'round';
            for (let i = 0; i < 7; i++) {
              const an = i * 0.9 + 0.3; let x = cx, y = cy + r * 0.4; c.beginPath(); c.moveTo(x, y);
              for (let j = 1; j <= 4; j++) { const L = s * 0.35 * k; x += Math.cos(an + Math.sin(i * 3 + j) * 0.5) * L / 2; y += Math.sin(an + Math.sin(i * 7 + j) * 0.5) * L / 3; c.lineTo(x, y); }
              c.globalAlpha = a < sai + 0.6 ? 1 : Math.max(0, 1 - (a - sai - 0.6) / 0.6); c.stroke();
            }
          }
          if (a > sai - 0.3 && a < sai + 1.0) poeira(c, cx, cy + r * 0.4, s, a - sai + 0.3, px, 1.3);
          c.restore();
          if (a >= sai && a < sai + 0.08 && !App.tela) { App.tela = { k: 'treme', t0: performance.now() }; }
        }
      }
    }
    // a mira do tentáculo do chão (só quem está mirando)
    if (mira && mira.p) { c.save(); c.globalAlpha = 0.6; c.setLineDash([px * 6, px * 4]); c.lineWidth = px * 2.5; c.strokeStyle = '#ffd25e'; c.beginPath(); c.arc(mira.p.x, mira.p.y, sc.cell * 0.5, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  function poeira(c, x, y, s, a, px, dur) {
    if (a < 0 || a > dur) return;
    const k = a / dur;
    c.save(); c.globalAlpha = Math.max(0, 1 - k);
    for (let i = 0; i < 14; i++) {
      const an = i * 2.4, v = 0.4 + ((i * 37) % 10) / 10, d = s * 0.55 * v * Math.min(1, k * 2.2), up = Math.sin(Math.min(1, k * 1.6) * Math.PI) * s * 0.18 * v;
      c.fillStyle = i % 3 ? '#8a6a4a' : '#c9b08a';
      c.fillRect(x + Math.cos(an) * d - px * 1.5, y + Math.sin(an) * d * 0.55 - up - px * 1.5, px * 3, px * 3);
    }
    c.restore();
  }

  // ---------------- as ações do mestre ----------------
  const novoId = () => Math.random().toString(36).slice(2, 10);
  // (sempre limpo: o tipo novo já ganha os padrões dele — os gomos, a grossura, os tentáculos)
  const muda = (t, p, label) => { const t0 = Store.get('tokens', t.id) || t; Store.tx(label, () => Store.upd('tokens', t.id, { vivo: vivoLimpo(Object.assign({}, t0.vivo || { p: 'nada', k: 'normal' }, p)) || undefined })); };
  function brotar(t, k) { muda(t, { br: { id: novoId(), k } }, 'Brotar do chão'); Render.request(); }
  function mirar(t) { mira = { de: t.id, k: 'solto', p: null }; UI.toast('Clique no mapa onde o tentáculo vai sair do chão. (Botão direito cancela.)', { key: 'vivo' }); Render.request(); }
  function mirando() { return !!mira; }
  function cancelar() { mira = null; Render.request(); }
  function mover(p) { if (mira) { mira.p = p; Render.request(); } }
  function clique(p) {
    if (!mira) return false;
    const sc = Store.scene(), t = sc.tokens.find(x => x.id === mira.de); mira = null;
    if (!t) return true;
    const c = sc.cell;
    const nt = newToken(sc, Math.round(p.x - c / 2), Math.round(p.y - c / 2), { name: 'Tentáculo do chão', color: corDe(t), size: 1, owner: null, lado: t.lado || 'Inimigo', barVis: 'none',
      vivo: { p: 'nada', k: 'solto', tn: 1, tl: 2, gr: 0.7, cor: corDe(t), br: { id: novoId(), k: 'racha' } } });
    nt.bars = barDefaults().map(b => Object.assign({}, b, { on: false }));
    Store.tx('Tentáculo do chão', () => Store.add('tokens', nt));
    pontas(Store.get('tokens', nt.id) || nt);
    Render.request(); UI.refresh && UI.refresh();
    return true;
  }
  /* (lote 391d) as pontas: um token pequeno por tentáculo, que o mestre arrasta — o tentáculo vai até ela. Sem vida no
     começo (só a ponta); "Tem vida" liga a barra daquela ponta. Cria as que faltam; tira as que sobram. */
  function pontas(t) {
    const sc = Store.scene(), v = t.vivo; if (!v) return;
    const tem_ = pontasDe(t, sc), n = v.k === 'chefe' || v.k === 'solto' ? (v.tn || 1) : 0;
    Store.tx('Pontas dos tentáculos', () => {
      for (const p of tem_) if (p.vivo.pa.i >= n) Store.del('tokens', p.id);
      for (let i = 0; i < n; i++) {
        if (tem_.some(p => p.vivo.pa.i === i)) continue;
        const [x, y] = pontaPadrao(t, sc, i, n), c = sc.cell;
        const nt = newToken(sc, Math.round(x - c * 0.25), Math.round(y - c * 0.25), { name: 'Ponta ' + (i + 1) + ' · ' + tokName(t), color: corDe(t), size: 0.5, owner: null, lado: t.lado || 'Inimigo', barVis: 'none', showName: false, vivo: { p: 'nada', k: 'parte', pa: { de: t.id, i } } });
        nt.bars = barDefaults().map(b => Object.assign({}, b, { on: false }));
        Store.add('tokens', nt);
      }
    });
  }
  function vidaDaPonta(p, liga, quanto) {
    Store.tx(liga ? 'A ponta tem vida' : 'A ponta sem vida', () => Store.upd('tokens', p.id, { barVis: liga ? 'bar' : 'none', bars: p.bars.map((b, j) => (j === 0 ? Object.assign({}, b, liga ? { v: quanto, m: quanto, on: true } : { on: false }) : Object.assign({}, b, { on: false }))) }));
  }

  // ---------------- a seção no painel do token (só o mestre) ----------------
  function secao(t, K) {
    if (!isGM() || t.prop) return null;
    const v = t.vivo || { p: 'nada', k: 'normal' }, U = (p, l) => { muda(t, p, l || 'Token vivo'); };
    if (v.k === 'parte') {
      const hp = hpDe(t), dono = v.pa && Store.get('tokens', v.pa.de);
      return K.secR('s-vivo', 'Ponta do tentáculo', true, hp ? 'com vida' : 'sem vida',
        K.toggle('vv-pvida', !!hp, x => vidaDaPonta(t, x, 10), 'Este tentáculo tem vida (dá para atacar)'),
        K.note('Arraste esta ponta no mapa: o tentáculo ' + (dono ? 'de ' + tokName(dono) + ' ' : '') + 'vai até ela e para ali. Com vida 0, ele cai mole.'));
    }
    const comPontas = v.k === 'chefe' || v.k === 'solto', faltam = comPontas && pontasDe(t, Store.scene()).length < (v.tn || 1);
    const resumo = { normal: 'normal', serpente: 'serpente', chefe: 'chefe com tentáculos', solto: 'tentáculo do chão' }[v.k] + (v.p !== 'nada' ? ' · ' + v.p : '');
    const mudaTipo = x => { U({ k: x }, 'Tipo do token vivo'); setTimeout(() => { const t2 = Store.get('tokens', t.id); if (t2) pontas(t2); }, 30); };
    return K.secR('s-vivo', 'Vivo (movimento)', !!t.vivo, resumo,
      K.field('Parado', K.seg('vv-p', v.p, [['nada', 'Quieto'], ['respira', 'Respira'], ['balanca', 'Balança'], ['flutua', 'Flutua']], x => U({ p: x }, 'Jeito de ficar parado')), 'stack'),
      K.field('Tipo', K.seg('vv-k', v.k, [['normal', 'Normal'], ['serpente', 'Serpente'], ['chefe', 'Chefe'], ['solto', 'Tentáculo do chão']], mudaTipo), 'stack'),
      v.k === 'serpente' ? [
        K.field('Gomos do corpo', K.stepper('vv-seg', v.seg || 8, 3, 24, x => U({ seg: x }, 'Gomos'), 'Gomos do corpo')),
        K.field('Grossura', K.seg('vv-gr', String(v.gr || 0.8), [['0.5', 'Fina'], ['0.8', 'Média'], ['1.1', 'Grossa']], x => U({ gr: Number(x) }, 'Grossura')), 'stack'),
        K.toggle('vv-img', !!v.img, x => U({ img: x || undefined }, 'Imagem no corpo'), 'Usar a imagem do token nos gomos'),
        K.note('Arraste a cabeça: o corpo vem atrás, pelo caminho que ela fez.'),
      ] : null,
      comPontas ? [
        K.field('Tentáculos', K.stepper('vv-tn', v.tn || 1, 1, 8, x => { U({ tn: x }, 'Tentáculos'); setTimeout(() => { const t2 = Store.get('tokens', t.id); if (t2) pontas(t2); }, 30); }, 'Quantos tentáculos')),
        K.field('Grossura', K.seg('vv-gr2', String(v.gr || 0.7), [['0.4', 'Fino'], ['0.7', 'Médio'], ['1', 'Grosso']], x => U({ gr: Number(x) }, 'Grossura')), 'stack'),
        faltam ? h('div', { class: 'row' }, K.btn('Pôr as pontas para arrastar', () => pontas(Store.get('tokens', t.id) || t), { kind: 'small', id: 'vv-pontas' })) : null,
        K.note('Cada tentáculo tem uma ponta no mapa: arraste a ponta e o tentáculo vai até ela e para ali. Para dar vida a um tentáculo, escolha a ponta dele.'),
      ] : null,
      K.field('Cor do corpo', h('input', { type: 'color', class: 'in', id: 'vv-cor', value: v.cor || (t.color && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#6a4a7a'), onchange: e => U({ cor: e.target.value }, 'Cor do corpo') }), 'stack'),
      h('div', { class: 'row' },
        K.btn('Brotar (chão racha)', () => brotar(t, 'racha'), { kind: 'small', id: 'vv-br1' }),
        K.btn('Brotar (sombra)', () => brotar(t, 'sombra'), { kind: 'small', id: 'vv-br2' })),
      h('div', { class: 'row' }, K.btn('Tentáculo do chão…', () => mirar(t), { kind: 'small', id: 'vv-solto' })),
      K.note('O Brotar todos veem. É só o desenho: as regras não mudam.'));
  }
  return { animando, noToken, atras, frente, semCorpo, clique, mover, mirando, cancelar, secao, brotar, pontas, vidaDaPonta, _mira: () => mira };
})();
