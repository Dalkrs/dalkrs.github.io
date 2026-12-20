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

  // ---------------- um tentáculo em pixel ----------------
  /* de (bx, by) na direção ang, com o comprimento L (ou até o alvo), a grossura w0; balança com o tempo. Pontinhos
     claros de um lado (as ventosas). k: quanto está esticado (0 recolhido, 1 inteiro). */
  function tentaculo(c, bx, by, ang, L, w0, cor, T, fase, px, alvo, k) {
    k = k == null ? 1 : k;
    const N = Math.max(16, Math.min(70, Math.round(L * k / Math.max(px * 2, w0 * 0.3)))), pts = [];
    let x = bx, y = by, a = ang;
    const passo = L * k / N;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push([x, y, w0 * (1 - u * 0.78)]);
      if (alvo) {      // vai até o alvo, com uma curva que diminui
        const qx = alvo[0] - x, qy = alvo[1] - y, desejado = Math.atan2(qy, qx);
        let d = desejado - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        a += d * 0.35 + Math.sin(T * 3 + u * 4 + fase) * 0.06;
      } else a += Math.sin(T * 1.9 + u * 3.4 + fase) * 0.11 * (0.4 + u) + Math.cos(T * 0.7 + fase) * 0.03;
      x += Math.cos(a) * passo; y += Math.sin(a) * passo;
    }
    const sn = v => Math.round(v / (px * 1.5)) * (px * 1.5);      // o ponto da arte (o jeito de pixel)
    c.fillStyle = escurece(cor, 0.4);
    for (const [x0, y0, w] of pts) { c.beginPath(); c.arc(sn(x0), sn(y0), w / 2 + px * 1.6, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = cor;
    for (const [x0, y0, w] of pts) { c.beginPath(); c.arc(sn(x0), sn(y0), w / 2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = escurece(cor, 1.35);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0, w] = pts[i], [x1, y1] = pts[i + 1], an = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
      c.fillRect(sn(x0 + Math.cos(an) * w * 0.22) - px, sn(y0 + Math.sin(an) * w * 0.22) - px, px * 2.2, px * 2.2);       // as ventosas
      if (i % 2) { c.fillStyle = escurece(cor, 1.15); c.fillRect(sn(x0 - Math.cos(an) * w * 0.15) - px, sn(y0 - Math.sin(an) * w * 0.15) - px, px * 1.6, px * 1.6); c.fillStyle = escurece(cor, 1.35); }
    }
    return pts[pts.length - 1];
  }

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
    if (v.k === 'chefe' && v.tn) {
      const partes = v.tv ? sc.tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa && p.vivo.pa.de === t.id) : [];
      const gp = v.gp, ag = gp ? visto(gp.id) : 99;
      for (let i = 0; i < v.tn; i++) {
        const ang = (i / v.tn) * Math.PI * 2 + 0.4, bx = cx + Math.cos(ang) * r * 0.7, by = cy + Math.sin(ang) * r * 0.7;
        const parte = partes.find(p => p.vivo.pa.i === i);
        let k = v.rec || morto ? 0.25 : 1, alvo = null, L = v.tl * sc.cell;
        if (parte) { const ps = parte.size * sc.cell; alvo = [parte.x + ps / 2, parte.y + ps / 2]; L = Math.hypot(alvo[0] - bx, alvo[1] - by) * 1.05; const hp = hpDe(parte); if (hp && hp[0] <= 0) { k = 0.2; alvo = null; L = v.tl * sc.cell; } }
        // o golpe: o tentáculo 0 desce no alvo (de 1,2 s a 1,5 s), fica e volta
        if (gp && i === (gp.i || 0) % v.tn && ag > 1.0 && ag < 2.6 && !(parte && hpDe(parte) && hpDe(parte)[0] <= 0)) { alvo = [gp.x, gp.y]; const dist = Math.hypot(gp.x - bx, gp.y - by); const e = ag < 1.5 ? (ag - 1.0) / 0.5 : ag < 2.0 ? 1 : 1 - (ag - 2.0) / 0.6; L = dist * 1.05; k = Math.max(Math.min(1, v.tl * sc.cell / L), Math.min(1, e)); }
        tentaculo(c, bx, by, ang, L, s * 0.3 * v.gr + px * 2, cor, T, fase + i * 1.7, px, alvo, k);
      }
    }
    if (v.k === 'solto') {
      // o buraco no chão e o tentáculo saindo dele, para cima
      c.fillStyle = 'rgba(18,12,10,0.85)'; c.beginPath(); c.ellipse(cx, cy + r * 0.55, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(90,70,50,0.9)'; c.beginPath(); c.ellipse(cx, cy + r * 0.55, r * 0.62, r * 0.27, 0, Math.PI, Math.PI * 2); c.lineWidth = px * 2; c.strokeStyle = 'rgba(70,52,38,0.9)'; c.stroke();
      const hp = hpDe(t), k0 = v.rec || morto || (hp && hp[0] <= 0) ? 0.25 : 1;
      const gp = v.gp, ag = gp ? visto(gp.id) : 99;
      for (let i = 0; i < (v.tn || 1); i++) {
        const bx = cx + (i - ((v.tn || 1) - 1) / 2) * r * 0.3, by = cy + r * 0.5;
        let alvo = null, L = v.tl * sc.cell, k = k0;
        // (lote 391c) o golpe: o primeiro tentáculo se estica até o alvo, bate e volta (como no chefe)
        if (gp && i === 0 && ag > 1.0 && ag < 2.6 && k0 === 1) { alvo = [gp.x, gp.y]; L = Math.hypot(gp.x - bx, gp.y - by) * 1.05; const e = ag < 1.5 ? (ag - 1.0) / 0.5 : ag < 2.0 ? 1 : 1 - (ag - 2.0) / 0.6; k = Math.max(Math.min(1, v.tl * sc.cell / L), Math.min(1, e)); }
        tentaculo(c, bx, by, -Math.PI / 2 + (i - ((v.tn || 1) - 1) / 2) * 0.35, L, s * 0.32 * v.gr + px * 2, cor, T, fase + i, px, alvo, k);
      }
    }
  }

  // ---------------- por cima de tudo: o aviso e o impacto do golpe, o chão que racha, a sombra que anda ----------------
  function frente(c, sc, px) {
    const T = agora();
    for (const t of sc.tokens) {
      const v = t.vivo; if (!v && !hits.has(t.id)) continue;
      const s = t.size * sc.cell, cx = t.x + s / 2, cy = t.y + s / 2, r = s / 2;
      // o vermelho de quem apanhou
      const h = hits.get(t.id);
      if (h != null && T - h < 0.45) { c.save(); c.globalAlpha = 0.45 * (1 - (T - h) / 0.45); c.fillStyle = '#ff3030'; c.beginPath(); c.arc(cx, cy, r * 0.95, 0, Math.PI * 2); c.fill(); c.restore(); }
      if (!v) continue;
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
      if (v.gp) {
        const a = visto(v.gp.id), R = v.gp.r * sc.cell;
        if (a < 3) {
          c.save();
          if (a < 1.5) {      // o aviso: a área pisca
            const pis = 0.35 + 0.3 * Math.abs(Math.sin(a * 9));
            c.globalAlpha = pis; c.fillStyle = '#e0302a'; c.beginPath(); c.arc(v.gp.x, v.gp.y, R, 0, Math.PI * 2); c.fill();
            c.globalAlpha = 0.9; c.setLineDash([px * 6, px * 4]); c.lineWidth = px * 2.5; c.strokeStyle = '#ffd25e'; c.stroke(); c.setLineDash([]);
          } else {            // o impacto: o anel, a poeira, as rachaduras
            const k = (a - 1.5) / 1.5;
            c.globalAlpha = Math.max(0, 1 - k); c.lineWidth = px * 4; c.strokeStyle = '#f4e2c0'; c.beginPath(); c.arc(v.gp.x, v.gp.y, R * (0.6 + k * 1.2), 0, Math.PI * 2); c.stroke();
            poeira(c, v.gp.x, v.gp.y, R * 1.6, a - 1.5, px, 1.4);
            c.globalAlpha = Math.max(0, 1 - k * 0.8); c.strokeStyle = 'rgba(28,16,8,0.9)'; c.lineWidth = px * 2.4;
            for (let i = 0; i < 6; i++) { const an = i * 1.05 + 0.2; c.beginPath(); c.moveTo(v.gp.x, v.gp.y); c.lineTo(v.gp.x + Math.cos(an) * R * 0.6, v.gp.y + Math.sin(an) * R * 0.6); c.lineTo(v.gp.x + Math.cos(an + 0.3) * R * 1.05, v.gp.y + Math.sin(an + 0.3) * R * 1.05); c.stroke(); }
          }
          c.restore();
          if (a >= 1.5 && a < 1.58 && !App.tela) App.tela = { k: 'treme', t0: performance.now() };
        }
      }
    }
    // a mira do golpe (só quem está mirando)
    if (mira && mira.p) {
      c.save(); c.globalAlpha = 0.6; c.setLineDash([px * 6, px * 4]); c.lineWidth = px * 2.5; c.strokeStyle = mira.k === 'golpe' ? '#e0302a' : '#ffd25e';
      c.beginPath(); c.arc(mira.p.x, mira.p.y, sc.cell * (mira.k === 'golpe' ? mira.r || 1 : 0.5), 0, Math.PI * 2); c.stroke(); c.restore();
    }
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
  function mirar(t, k, i) { mira = { de: t.id, k, r: 1, p: null, i }; UI.toast(k === 'golpe' ? 'Clique no mapa onde o golpe vai cair. A área pisca para todos antes. (Botão direito cancela.)' : 'Clique no mapa onde o tentáculo vai sair do chão. (Botão direito cancela.)', { key: 'vivo' }); Render.request(); }
  function mirando() { return !!mira; }
  function cancelar() { mira = null; Render.request(); }
  function mover(p) { if (mira) { mira.p = p; Render.request(); } }
  function clique(p) {
    if (!mira) return false;
    const sc = Store.scene(), t = sc.tokens.find(x => x.id === mira.de), k = mira.k, ki = mira.i; mira = null;
    if (!t) return true;
    if (k === 'golpe') muda(t, { gp: { id: novoId(), x: Math.round(p.x), y: Math.round(p.y), r: 1, i: ki || 0 } }, 'Golpe com aviso');
    else {
      const tam = 1, c = sc.cell;
      const nt = newToken(sc, Math.round(p.x - c * tam / 2), Math.round(p.y - c * tam / 2), { name: 'Tentáculo', color: corDe(t), size: tam, owner: null, lado: t.lado || 'Inimigo',
        vivo: { p: 'nada', k: 'solto', tn: 1, tl: 2.5, gr: 0.7, cor: corDe(t), br: { id: novoId(), k: 'racha' } } });
      nt.bars = barDefaults().map((b, j) => (j === 0 ? Object.assign({}, b, { v: 10, m: 10, on: true }) : Object.assign({}, b, { on: false })));
      Store.tx('Tentáculo do chão', () => Store.add('tokens', nt));
    }
    Render.request(); UI.refresh && UI.refresh();
    return true;
  }
  // as pontas com vida: um token pequeno por tentáculo (cria as que faltam; tira as que sobram)
  function partes(t, vidaCada) {
    const sc = Store.scene(), v = t.vivo, c = sc.cell, s = t.size * c, cx = t.x + s / 2, cy = t.y + s / 2;
    const tem_ = sc.tokens.filter(p => p.vivo && p.vivo.k === 'parte' && p.vivo.pa && p.vivo.pa.de === t.id);
    Store.tx('Tentáculos com vida', () => {
      for (const p of tem_) if (!v.tv || p.vivo.pa.i >= v.tn) Store.del('tokens', p.id);
      if (!v.tv) return;
      for (let i = 0; i < v.tn; i++) {
        if (tem_.some(p => p.vivo.pa.i === i && p.vivo.pa.i < v.tn)) continue;
        const ang = (i / v.tn) * Math.PI * 2 + 0.4, L = s / 2 + v.tl * c * 0.85;
        const nt = newToken(sc, Math.round(cx + Math.cos(ang) * L - c * 0.25), Math.round(cy + Math.sin(ang) * L - c * 0.25), { name: 'Tentáculo ' + (i + 1), color: corDe(t), size: 0.5, owner: null, lado: t.lado || 'Inimigo', barVis: 'bar', vivo: { p: 'nada', k: 'parte', pa: { de: t.id, i } } });
        nt.bars = barDefaults().map((b, j) => (j === 0 ? Object.assign({}, b, { v: vidaCada, m: vidaCada, on: true }) : Object.assign({}, b, { on: false })));
        Store.add('tokens', nt);
      }
    });
  }
  // quando o chefe anda, as pontas andam junto
  function andou(t, dx, dy) {
    if (!t.vivo || t.vivo.k !== 'chefe' || !t.vivo.tv || (!dx && !dy)) return;
    for (const p of Store.scene().tokens) if (p.vivo && p.vivo.k === 'parte' && p.vivo.pa && p.vivo.pa.de === t.id) Store.upd('tokens', p.id, { x: p.x + dx, y: p.y + dy });
  }

  // ---------------- a seção no painel do token (só o mestre) ----------------
  function secao(t, K) {
    if (!isGM() || t.prop) return null;
    const v = t.vivo || { p: 'nada', k: 'normal' }, U = (p, l) => { muda(t, p, l || 'Token vivo'); };
    if (v.k === 'parte') { const chefe = v.pa && Store.get('tokens', v.pa.de); return K.secR('s-vivo', 'Vivo', true, 'ponta de tentáculo', chefe ? h('div', { class: 'row' }, K.btn('Golpe com aviso…', () => mirar(chefe, 'golpe', v.pa.i), { kind: 'small', id: 'vv-golpe' })) : null, K.note('É a ponta de um tentáculo do chefe: a vida dela é a do tentáculo. Com 0, ele recolhe.')); }
    const resumo = { normal: 'normal', serpente: 'serpente', chefe: 'chefe com tentáculos', solto: 'tentáculo do chão' }[v.k] + (v.p !== 'nada' ? ' · ' + v.p : '');
    return K.secR('s-vivo', 'Vivo (movimento)', !!t.vivo, resumo,
      K.field('Parado', K.seg('vv-p', v.p, [['nada', 'Quieto'], ['respira', 'Respira'], ['balanca', 'Balança'], ['flutua', 'Flutua']], x => U({ p: x }, 'Jeito de ficar parado')), 'stack'),
      K.field('Tipo', K.seg('vv-k', v.k, [['normal', 'Normal'], ['serpente', 'Serpente'], ['chefe', 'Chefe'], ['solto', 'Tentáculo do chão']], x => U({ k: x }, 'Tipo do token vivo')), 'stack'),
      v.k === 'serpente' ? [
        K.field('Gomos do corpo', K.stepper('vv-seg', v.seg || 8, 3, 24, x => U({ seg: x }, 'Gomos'), 'Gomos do corpo')),
        K.field('Grossura', K.seg('vv-gr', String(v.gr || 0.8), [['0.5', 'Fina'], ['0.8', 'Média'], ['1.1', 'Grossa']], x => U({ gr: Number(x) }, 'Grossura')), 'stack'),
        K.toggle('vv-img', !!v.img, x => U({ img: x || undefined }, 'Imagem no corpo'), 'Usar a imagem do token nos gomos'),
        K.note('Arraste a cabeça: o corpo vem atrás, pelo caminho que ela fez.'),
      ] : null,
      v.k === 'chefe' || v.k === 'solto' ? [
        K.field('Tentáculos', K.stepper('vv-tn', v.tn || (v.k === 'solto' ? 1 : 4), 1, 8, x => { U({ tn: x }, 'Tentáculos'); if (v.tv) setTimeout(() => { const t2 = Store.get('tokens', t.id); if (t2) partes(t2, 10); }, 30); }, 'Quantos tentáculos')),
        K.field('Comprimento (quadrados)', K.stepper('vv-tl', Math.round(v.tl || 2.5), 1, 8, x => U({ tl: x }, 'Comprimento'), 'Comprimento')),
        K.field('Grossura', K.seg('vv-gr2', String(v.gr || 0.7), [['0.4', 'Fino'], ['0.7', 'Médio'], ['1', 'Grosso']], x => U({ gr: Number(x) }, 'Grossura')), 'stack'),
        v.k === 'chefe' ? K.toggle('vv-tv', !!v.tv, x => { U({ tv: x || undefined }, x ? 'Tentáculos com vida' : 'Tentáculos sem vida'); setTimeout(() => { const t2 = Store.get('tokens', t.id); if (t2) partes(t2, 10); }, 30); }, 'Cada tentáculo tem vida (uma ponta que dá para atacar)') : null,
        K.toggle('vv-rec', !!v.rec, x => U({ rec: x || undefined }, x ? 'Recolher' : 'Esticar'), 'Recolhidos'),
      ] : null,
      K.field('Cor do corpo', h('input', { type: 'color', class: 'in', id: 'vv-cor', value: v.cor || (t.color && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#6a4a7a'), onchange: e => U({ cor: e.target.value }, 'Cor do corpo') }), 'stack'),
      h('div', { class: 'row' },
        K.btn('Brotar (chão racha)', () => brotar(t, 'racha'), { kind: 'small', id: 'vv-br1' }),
        K.btn('Brotar (sombra)', () => brotar(t, 'sombra'), { kind: 'small', id: 'vv-br2' })),
      h('div', { class: 'row' },
        v.k === 'chefe' || v.k === 'solto' ? K.btn('Golpe com aviso…', () => mirar(t, 'golpe'), { kind: 'small', id: 'vv-golpe' }) : null,
        K.btn('Tentáculo do chão…', () => mirar(t, 'solto'), { kind: 'small', id: 'vv-solto' })),
      K.note('Ele se mexe sozinho. O Golpe e o Brotar todos veem; é só o desenho (as regras não mudam).'));
  }
  return { animando, noToken, atras, frente, semCorpo, clique, mover, mirando, cancelar, secao, brotar, partes, andou, _mira: () => mira };
})();
