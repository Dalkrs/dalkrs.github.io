/* ---------------------------------------------------------------
   6cj. A CARAVANA DO GRUPO (lote 366) — a carroça grande de toldo, que o Encontro põe no mapa com o grupo dentro.
   · caravana (2 × 5): a carroça andando, com os dois cavalos atrelados na frente (a frente é o lado de cima, de pé);
   · carrocaToldo (2 × 4): a mesma carroça parada, com os varais no chão (o acampamento);
   · cavalo (1 × 2): um cavalo solto, pastando (o acampamento).
   Desenhos de cima, em pixel no mapa (como todo objeto), com R (a meia largura) e B (o meio comprimento).
   --------------------------------------------------------------- */
(() => {
  const { caixa, linha, grad, MAD, FER } = Props.kit;
  const reg = (id, def) => Props.registrar(id, def);
  const TOLDO = [['#efe4c8', '#d6c7a2', '#b3a17a'], ['#e9d9b0', '#cdb88a', '#a8915f'], ['#e6e0d2', '#c9c1ae', '#a39a86']];
  const PELO = [['#8a5a34', '#6a4226', '#3a2414'], ['#5a3a26', '#46301e', '#22160c'], ['#c8b08a', '#a8906a', '#6a5636'], ['#3a3236', '#2a2428', '#141014']];

  // a roda de lado (vista de cima: um retângulo escuro com o aro de ferro)
  function roda(c, x, y, m) {
    caixa(c, x - m * 0.09, y - m * 0.3, m * 0.18, m * 0.6, m * 0.05);
    c.fillStyle = '#3a2a1a'; c.fill(); c.lineWidth = m * 0.05; c.strokeStyle = FER.med; c.stroke();
  }
  // a carroça de toldo, de y0 (a frente, onde fica o banco do cocheiro) até y1 (a traseira)
  function carroca(c, m, y0, y1, s) {
    const t = TOLDO[s % TOLDO.length], w = m * 1.56, x = -w / 2;
    // a sombra no chão (a luz vem do noroeste)
    c.save(); c.fillStyle = 'rgba(0,0,0,0.32)'; caixa(c, x + m * 0.12, y0 + m * 0.14, w, y1 - y0, m * 0.12); c.fill(); c.restore();
    // as quatro rodas, saindo dos lados
    for (const sx of [-1, 1]) for (const yy of [y0 + m * 0.55, y1 - m * 0.45]) roda(c, sx * (w / 2 + m * 0.02), yy, m);
    // a caixa de tábuas
    caixa(c, x, y0, w, y1 - y0, m * 0.06); c.fillStyle = grad(c, x, 0, x + w, 0, [MAD.cla, MAD.med, MAD.esc]); c.fill(); linha(c, m * 0.07);
    // o banco do cocheiro, na frente
    caixa(c, x + m * 0.1, y0 + m * 0.08, w - m * 0.2, m * 0.3, m * 0.05); c.fillStyle = MAD.esc; c.fill(); linha(c, m * 0.04);
    // o toldo: o pano em arco (claro do lado da luz, escuro do outro) e as costelas
    const ty0 = y0 + m * 0.45, ty1 = y1 - m * 0.12, th = ty1 - ty0;
    caixa(c, x - m * 0.04, ty0, w + m * 0.08, th, m * 0.3); c.fillStyle = grad(c, x, 0, x + w, 0, [t[0], t[1], t[2]]); c.fill();
    c.strokeStyle = t[2]; c.lineWidth = m * 0.07;
    const n = Math.max(3, Math.round(th / (m * 0.5)));
    for (let i = 1; i < n; i++) { const yy = ty0 + th * i / n; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
    // a cumeeira (o meio do arco, mais claro) e a boca do toldo na frente
    c.fillStyle = 'rgba(255,250,235,0.45)'; c.fillRect(-w * 0.12, ty0 + m * 0.06, w * 0.12, th - m * 0.12);
    c.fillStyle = '#2a1e12'; c.beginPath(); c.ellipse(0, ty0 + m * 0.06, w * 0.3, m * 0.12, 0, 0, Math.PI * 2); c.fill();
    caixa(c, x - m * 0.04, ty0, w + m * 0.08, th, m * 0.3); linha(c, m * 0.06);
    // o barril amarrado atrás
    c.fillStyle = MAD.med; c.beginPath(); c.ellipse(-w * 0.28, y1 - m * 0.02, m * 0.2, m * 0.12, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
  }
  // um cavalo de cima: o corpo, o pescoço e a cabeça para cima (a frente), a crina e o rabo
  function cavalo(c, x, y, m, pelo, pastando) {
    const [cl, me, es] = pelo;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(m * 0.08, m * 0.1, m * 0.3, m * 0.72, 0, 0, Math.PI * 2); c.fill();
    // o rabo
    c.strokeStyle = es; c.lineWidth = m * 0.12; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, m * 0.6); c.quadraticCurveTo(m * 0.08, m * 0.8, 0, m * 0.95); c.stroke();
    // o corpo
    c.fillStyle = grad(c, -m * 0.28, 0, m * 0.28, 0, [cl, me, es]); c.beginPath(); c.ellipse(0, m * 0.12, m * 0.27, m * 0.55, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.05);
    // o pescoço e a cabeça (pastando: a cabeça mais à frente e mais baixa, com o focinho no chão)
    const hy = pastando ? -m * 0.78 : -m * 0.62;
    c.fillStyle = me; c.beginPath(); c.ellipse(0, hy + m * 0.22, m * 0.14, m * 0.26, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
    c.fillStyle = cl; c.beginPath(); c.ellipse(0, hy - m * 0.08, m * 0.13, m * 0.2, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
    // as orelhas e a crina
    c.fillStyle = es; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * m * 0.08, hy + m * 0.07, m * 0.045, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = es; c.lineWidth = m * 0.07; c.beginPath(); c.moveTo(0, hy + m * 0.1); c.lineTo(0, -m * 0.28); c.stroke();
    c.restore();
  }

  reg('caravana', {
    n: 'Caravana (andando)', g: 'viagem', size: 5, fw: 2, fh: 5, costas: 's',
    draw(c, R, t, s, ang, tk, B) {
      B = B || R * 2.5;
      const m = R, y0 = -B, pelo = PELO[s % PELO.length];
      // os varais e os arreios, da carroça até os cavalos
      const yc = y0 + m * 2;
      c.strokeStyle = MAD.esc; c.lineWidth = m * 0.08; c.lineCap = 'round';
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * m * 0.18, yc + m * 0.1); c.lineTo(sx * m * 0.18, y0 + m * 0.6); c.stroke(); }
      c.beginPath(); c.moveTo(-m * 0.7, yc - m * 0.12); c.lineTo(m * 0.7, yc - m * 0.12); c.stroke();
      cavalo(c, -m * 0.46, y0 + m * 0.95, m, pelo, false);
      cavalo(c, m * 0.46, y0 + m * 0.95, m, PELO[(s + 1) % PELO.length], false);
      c.strokeStyle = '#2a1a0e'; c.lineWidth = m * 0.04;
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * m * 0.46, y0 + m * 0.45); c.lineTo(sx * m * 0.2, yc + m * 0.2); c.stroke(); }
      carroca(c, m, yc, B, s);
    },
  });
  reg('carrocaToldo', {
    n: 'Carroça de toldo (parada)', g: 'viagem', size: 4, fw: 2, fh: 4, costas: 's',
    draw(c, R, t, s, ang, tk, B) {
      B = B || R * 2;
      const m = R, y0 = -B, yc = y0 + m;
      // os varais no chão, na frente
      c.strokeStyle = MAD.esc; c.lineWidth = m * 0.08; c.lineCap = 'round';
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * m * 0.2, yc + m * 0.1); c.lineTo(sx * m * 0.12, y0 + m * 0.15); c.stroke(); }
      c.beginPath(); c.moveTo(-m * 0.12, y0 + m * 0.25); c.lineTo(m * 0.12, y0 + m * 0.25); c.stroke();
      carroca(c, m, yc, B, s);
    },
  });
  reg('cavalo', {
    n: 'Cavalo', g: 'viagem', size: 2, fw: 1, fh: 2, costas: 's',
    draw(c, R, t, s, ang, tk, B) {
      B = B || R * 2;
      cavalo(c, 0, B * 0.12, R * 1.25, PELO[s % PELO.length], true);
    },
  });
})();
