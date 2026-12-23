/* ---------------------------------------------------------------
   6cl. AS ARMADILHAS POSTAS EM JOGO (lote 432) — os desenhos das que uma invocação, um personagem ou um monstro põe no chão
   (10i7-armadilhas.js). Cada uma tem dois estados: armada e disparada. A de urso, as estacas e o fio com guizos já existiam.
   --------------------------------------------------------------- */
(() => {
  const { caixa, sombra, linha, FER, MAD } = Props.kit, est = Props.kit.est, TAU2 = Math.PI * 2;
  const reg = (id, n, draw) => Props.registrar(id, { n, g: 'perigo', size: 1, armadilha: true, draw });
  reg('caixaSurpresa', 'Caixa surpresa', (c, R) => {
    const ab = est() === 'disparada'; sombra(c, R, 0.75, 0.7, 0.08, 0.1);
    c.fillStyle = '#6a2f8a'; caixa(c, -R * 0.6, -R * 0.5, R * 1.2, R * 1.1, R * 0.08); c.fill(); linha(c, R * 0.06);
    c.fillStyle = '#e0b45a'; c.fillRect(-R * 0.6, -R * 0.02, R * 1.2, R * 0.14); c.fillRect(-R * 0.07, -R * 0.5, R * 0.14, R * 1.1);
    if (!ab) { c.fillStyle = '#f4e0a0'; c.font = `700 ${R * 0.7}px serif`; c.beginPath(); c.arc(0, R * 0.05, R * 0.24, 0, TAU2); c.fill(); linha(c, R * 0.05); c.strokeStyle = '#6a2f8a'; c.lineWidth = R * 0.08; c.beginPath(); c.arc(0, -R * 0.02, R * 0.09, Math.PI, Math.PI * 2.4); c.lineTo(0, R * 0.12); c.stroke(); return; }
    c.fillStyle = '#1a0e24'; caixa(c, -R * 0.45, -R * 0.36, R * 0.9, R * 0.82, R * 0.05); c.fill();
    c.strokeStyle = '#c8ccd6'; c.lineWidth = R * 0.07; c.beginPath(); for (let i = 0; i <= 16; i++) { const y = R * 0.3 - i * R * 0.06, x = Math.sin(i * 1.5) * R * 0.14; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.fillStyle = '#f0e6d8'; c.beginPath(); c.arc(0, -R * 0.62, R * 0.26, 0, TAU2); c.fill(); linha(c, R * 0.05);
    c.fillStyle = '#d83a4a'; c.beginPath(); c.moveTo(-R * 0.3, -R * 0.72); c.lineTo(-R * 0.42, -R); c.lineTo(-R * 0.05, -R * 0.86); c.lineTo(R * 0.36, -R * 1.02); c.lineTo(R * 0.28, -R * 0.7); c.closePath(); c.fill();
    c.fillStyle = '#241018'; for (const x of [-0.09, 0.09]) { c.beginPath(); c.arc(x * R, -R * 0.64, R * 0.045, 0, TAU2); c.fill(); } c.fillRect(-R * 0.12, -R * 0.52, R * 0.24, R * 0.04);
  });
  const lamina = (c, R, x, y, a, L) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#dfe5ec'; c.beginPath(); c.moveTo(0, -L); c.lineTo(R * 0.07, -L * 0.3); c.lineTo(R * 0.07, 0); c.lineTo(-R * 0.07, 0); c.lineTo(-R * 0.07, -L * 0.3); c.closePath(); c.fill(); linha(c, R * 0.03); c.fillStyle = MAD.esc; c.fillRect(-R * 0.05, 0, R * 0.1, L * 0.35); c.fillStyle = '#c9a04a'; c.fillRect(-R * 0.14, -R * 0.02, R * 0.28, R * 0.06); c.restore(); };
  reg('adagasChao', 'Adagas escondidas', (c, R) => {
    if (est() !== 'disparada') { c.fillStyle = 'rgba(40,30,24,0.55)'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU2, x = Math.cos(a) * R * 0.5, y = Math.sin(a) * R * 0.5; c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-R * 0.16, -R * 0.04, R * 0.32, R * 0.08); c.fillStyle = '#cfd6de'; c.fillRect(R * 0.02, -R * 0.02, R * 0.1, R * 0.04); c.fillStyle = 'rgba(40,30,24,0.55)'; c.restore(); } c.beginPath(); c.arc(0, 0, R * 0.12, 0, TAU2); c.fill(); return; }
    sombra(c, R, 0.8, 0.8); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU2 + 0.3; lamina(c, R, Math.cos(a) * R * 0.38, Math.sin(a) * R * 0.38, a + Math.PI / 2, R * 0.55); } lamina(c, R, 0, R * 0.1, 0.1, R * 0.6);
  });
  reg('runaChao', 'Runa no chão', (c, R, t) => {
    const ab = est() === 'disparada', cor = ab ? '#6a5a7a' : '#b48cf0', f = ab ? 0.5 : 0.75 + 0.25 * Math.sin((t || 0) / 500);
    c.save(); c.globalAlpha *= f; c.strokeStyle = cor; c.lineWidth = R * 0.07; c.beginPath(); c.arc(0, 0, R * 0.78, 0, TAU2); c.stroke(); c.lineWidth = R * 0.05; c.beginPath(); c.arc(0, 0, R * 0.58, 0, TAU2); c.stroke();
    c.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 2 * TAU2 / 5, x = Math.cos(a) * R * 0.58, y = Math.sin(a) * R * 0.58; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    if (!ab) { c.fillStyle = '#f0e0ff'; c.beginPath(); c.arc(0, 0, R * 0.1, 0, TAU2); c.fill(); } c.restore();
    if (ab) { c.strokeStyle = '#2c2a3a'; c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(-R * 0.7, -R * 0.3); c.lineTo(-R * 0.1, R * 0.05); c.lineTo(R * 0.1, -R * 0.15); c.lineTo(R * 0.7, R * 0.35); c.stroke(); }
  });
  reg('bombaChao', 'Bomba', (c, R, t) => {
    if (est() === 'disparada') { c.fillStyle = '#23242c'; c.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU2, r = R * (i % 2 ? 0.95 : 0.62); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = '#ff8a3a'; for (let i = 0; i < 6; i++) { const a = i * 1.9; c.fillRect(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.09, R * 0.09); } return; }
    sombra(c, R, 0.6, 0.6, 0.1, 0.14); c.fillStyle = '#2a2c34'; c.beginPath(); c.arc(0, R * 0.08, R * 0.5, 0, TAU2); c.fill(); linha(c, R * 0.06); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-R * 0.18, -R * 0.1, R * 0.14, R * 0.09, -0.6, 0, TAU2); c.fill();
    c.fillStyle = FER.med; c.fillRect(-R * 0.13, -R * 0.54, R * 0.26, R * 0.16); c.strokeStyle = '#d8c49a'; c.lineWidth = R * 0.07; c.beginPath(); c.moveTo(0, -R * 0.54); c.quadraticCurveTo(R * 0.12, -R * 0.82, R * 0.36, -R * 0.74); c.stroke();
    c.fillStyle = Math.sin((t || 0) / 90) > 0 ? '#ffd24a' : '#ff7a2a'; c.beginPath(); c.arc(R * 0.38, -R * 0.74, R * 0.1, 0, TAU2); c.fill();
  });
  reg('redeChao', 'Rede', (c, R) => {
    const ab = est() === 'disparada', k = ab ? 0.92 : 0.55; c.save(); if (!ab) c.globalAlpha *= 0.7;
    c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2 + 0.2; c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); } c.closePath(); c.save(); c.clip(); c.strokeStyle = '#cbb68a'; c.lineWidth = R * 0.05;
    for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * R * 0.24 - R, -R); c.lineTo(i * R * 0.24 + R, R); c.moveTo(i * R * 0.24 + R, -R); c.lineTo(i * R * 0.24 - R, R); c.stroke(); } c.restore(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2 + 0.2; c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); } c.closePath(); c.strokeStyle = '#8a7448'; c.lineWidth = R * 0.08; c.stroke();
    c.fillStyle = FER.med; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2 + 0.2; c.beginPath(); c.arc(Math.cos(a) * R * k, Math.sin(a) * R * k, R * 0.07, 0, TAU2); c.fill(); } c.restore();
  });
})();
