/* ---------------------------------------------------------------
   6cm. O QUE FICA CAÍDO (lote 441): a árvore, o pilar e a pedra que alguém arrancou (ou derrubou). São compridos num
   quadrado (o tamanho é o comprimento) para poderem ficar em qualquer ângulo. Barram a passagem como uma mureta baixa
   (parede: 'mureta': dá para ver por cima) e servem de meia cobertura (cob).
   --------------------------------------------------------------- */
(() => {
  const { caixa, linha, grad, hsh, PED, pedrinha } = Props.kit, TAU = Math.PI * 2;
  const reg = (id, def) => Props.registrar(id, Object.assign({ g: 'ruinas', size: 3, parede: 'mureta', cob: 1 }, def));
  const elipse = (c, x, y, a, b, cor) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  reg('arvoreTombada', { n: 'Árvore caída', g: 'natureza', draw(c, R, t, s) {
    const e = Math.min(R * 0.2, 16 + R * 0.06);
    elipse(c, R * 0.1, e * 0.7, R * 0.92, R * 0.42, 'rgba(0,0,0,0.28)');
    c.strokeStyle = '#4a3220'; c.lineCap = 'round';                                       // as raízes, na ponta esquerda
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8 - 0.5) * 2.5, l = R * (0.2 + hsh(s, i, 1) * 0.16); c.lineWidth = e * (0.18 + hsh(s, i, 2) * 0.2); c.beginPath(); c.moveTo(-R * 0.72, 0); c.quadraticCurveTo(-R * 0.72 + Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.9, -R * 0.72 + Math.cos(a) * l, Math.sin(a) * l * 1.25); c.stroke(); }
    elipse(c, -R * 0.74, 0, e * 0.8, e * 1.15, '#6b4a2e'); elipse(c, -R * 0.76, 0, e * 0.45, e * 0.75, '#3b281a');
    caixa(c, -R * 0.74, -e / 2, R * 1.1, e, e * 0.4); c.fillStyle = grad(c, 0, -e / 2, 0, e / 2, ['#8a6038', '#66442a', '#40291a']); c.fill(); linha(c, e * 0.1);
    c.strokeStyle = 'rgba(25,14,5,0.5)'; c.lineWidth = e * 0.09; for (let i = 0; i < 6; i++) { const y = (hsh(s, i, 3) - 0.5) * e * 0.7, x = -R * 0.6 + hsh(s, i, 4) * R * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R * 0.22, y); c.stroke(); }
    const V = ['#1f3524', '#2b4c2f', '#3a673e', '#4f8449', '#73a860'];                         // a copa amassada, na ponta direita
    for (let k = 0; k < 5; k++) for (let i = 0; i < 12 - k; i++) { const a = hsh(s, i, 10 + k) * TAU, d = Math.sqrt(hsh(s, i, 20 + k)) * (1 - k * 0.12); elipse(c, R * 0.42 + Math.cos(a) * d * R * 0.42 - k * R * 0.02, Math.sin(a) * d * R * 0.4 - k * R * 0.025, R * (0.17 - k * 0.022), R * (0.15 - k * 0.02), V[k]); }
    for (let i = 0; i < 8; i++) elipse(c, R * (0.1 + hsh(s, i, 31) * 0.85), (hsh(s, i, 32) - 0.5) * R * 1.3, R * 0.03, R * 0.025, V[2 + i % 3]);
  } });
  reg('troncoLancado', { n: 'Tronco', g: 'natureza', size: 2, draw(c, R, t, s) {
    const e = R * 0.46; elipse(c, R * 0.03, e * 0.35, R * 0.95, e * 0.62, 'rgba(0,0,0,0.3)');
    caixa(c, -R * 0.94, -e / 2, R * 1.88, e, e * 0.45); c.fillStyle = grad(c, 0, -e / 2, 0, e / 2, ['#94683e', '#6e4a2c', '#452d1b']); c.fill(); linha(c, e * 0.09);
    c.strokeStyle = 'rgba(25,14,5,0.5)'; c.lineWidth = e * 0.07; for (let i = 0; i < 9; i++) { const y = (hsh(s, i, 3) - 0.5) * e * 0.75, x = -R * 0.8 + hsh(s, i, 4) * R * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R * 0.3, y); c.stroke(); }
    elipse(c, R * 0.82, 0, e * 0.24, e * 0.48, '#d9b07a'); linha(c, e * 0.07); elipse(c, R * 0.82, 0, e * 0.13, e * 0.28, '#b98a56'); elipse(c, R * 0.82, 0, e * 0.05, e * 0.12, '#8d6238');
  } });
  reg('pilarTombado', { n: 'Pilar caído', draw(c, R, t, s) {
    const e = Math.min(R * 0.42, 22 + R * 0.12); elipse(c, R * 0.03, e * 0.4, R * 0.95, e * 0.66, 'rgba(0,0,0,0.3)');
    const partes = [[-0.94, -0.3], [-0.24, 0.3], [0.38, 0.74]];                                   // partido em três na queda
    partes.forEach(([a, b], i) => { c.save(); c.translate(R * (a + b) / 2, (hsh(s, i, 1) - 0.5) * e * 0.3); c.rotate((hsh(s, i, 2) - 0.5) * 0.22); const w = R * (b - a); caixa(c, -w / 2, -e / 2, w, e, e * 0.12); c.fillStyle = grad(c, 0, -e / 2, 0, e / 2, [PED.luz, PED.cla, PED.med, PED.esc]); c.fill(); linha(c, e * 0.07); c.strokeStyle = 'rgba(50,52,60,0.45)'; c.lineWidth = e * 0.05; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(-w * 0.46, k * e * 0.18); c.lineTo(w * 0.46, k * e * 0.18); c.stroke(); } c.restore(); });
    caixa(c, R * 0.78, -e * 0.72, R * 0.18, e * 1.44, e * 0.1); c.fillStyle = grad(c, 0, -e * 0.7, 0, e * 0.7, [PED.luz, PED.cla, PED.med]); c.fill(); linha(c, e * 0.07);
    for (let i = 0; i < 9; i++) pedrinha(c, (hsh(s, i, 5) - 0.5) * R * 1.8, (hsh(s, i, 6) < 0.5 ? -1 : 1) * e * (0.7 + hsh(s, i, 7) * 0.4), e * (0.08 + hsh(s, i, 8) * 0.12), s + i);
  } });
  reg('pedraLancada', { n: 'Pedra grande', g: 'natureza', size: 1, draw(c, R, t, s) {
    elipse(c, R * 0.06, R * 0.2, R * 0.92, R * 0.8, 'rgba(0,0,0,0.3)');
    const P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = R * (0.76 + hsh(s, i, 1) * 0.2); P.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]); }
    c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = grad(c, -R, -R, R, R, [PED.luz, PED.cla, PED.med, PED.esc]); c.fill(); linha(c, R * 0.06);
    c.beginPath(); c.moveTo(P[5][0] * 0.8, P[5][1] * 0.8); c.lineTo(P[7][0] * 0.75, P[7][1] * 0.75); c.lineTo(P[0][0] * 0.35, P[0][1] * 0.35); c.lineTo(-R * 0.15, R * 0.12); c.closePath(); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fill();
    c.strokeStyle = 'rgba(30,30,36,0.5)'; c.lineWidth = R * 0.04; c.beginPath(); c.moveTo(-R * 0.15, R * 0.12); c.lineTo(P[2][0] * 0.7, P[2][1] * 0.7); c.moveTo(-R * 0.15, R * 0.12); c.lineTo(P[4][0] * 0.6, P[4][1] * 0.6); c.stroke();
  } });
})();
