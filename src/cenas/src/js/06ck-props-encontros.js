/* ---------------------------------------------------------------
   6ck. OS RESTOS DE UM ENCONTRO (lote 406) — o que sobra da emboscada, da carroça destruída, do acampamento saqueado e
   do campo de batalha, e as coisas da masmorra que contam história. Desenhos de cima (a luz vem do noroeste), em pixel
   no mapa como todo objeto.
   · cavaloMorto (2): a montaria caída de lado, as pernas duras e a poça escura;
   · corpoCaido (1): um corpo de bruços, com a capa; corpoCaido2: de costas, com a mão aberta;
   · sangue (1): a poça (a mancha muda pelo s); rastroSangue (1): o arrasto;
   · flechas (1): três ou quatro flechas cravadas no chão;
   · corvo (1): o corvo bicando;
   · armasCaidas (1): a espada e o escudo largados;
   · estandarteCaido (2): o mastro no chão e o pano rasgado;
   · carrocaQuebrada (2 × 3): a carroça tombada, a roda solta, as tábuas partidas e a carga caída;
   · barracaRasgada (2): a barraca derrubada, o pano rasgado e uma vara quebrada;
   · bauAberto (1): o baú arrombado, vazio;
   · ossosChao (1): ossos espalhados e um crânio; arranhoes (1): as marcas de garra no chão;
   · entulho (1): pedras do teto caídas; poçaEscura (1): água parada com o reflexo;
   · olhosEscuro (1): dois olhos brilhando no escuro (só o mestre põe; somem quando chega luz? não: é só um enfeite).
   --------------------------------------------------------------- */
(() => {
  const { caixa, sombra, linha, grad, MAD, FER, PED, osso, cranio, hsh } = Props.kit;
  const reg = (id, def) => Props.registrar(id, def);
  const PELO = [['#8a5a34', '#6a4226', '#3a2414'], ['#5a3a26', '#46301e', '#22160c'], ['#c8b08a', '#a8906a', '#6a5636'], ['#3a3236', '#2a2428', '#141014'], ['#d8d0c4', '#b0a898', '#787064']];
  const ROUPA = ['#6a3a2a', '#3a4a5a', '#4a5a3a', '#5a4a6a', '#7a6a4a', '#5a2a2a'];
  const PELE = ['#e0b48c', '#c08a60', '#8a5a3a', '#f0c8a0'];
  const poca = (c, x, y, rx, ry, s, cor) => {
    c.fillStyle = cor || '#5a0e10';
    c.beginPath();
    const n = 9;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 0.75 + 0.35 * hsh(i, s, 7); const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.25, ry * 0.15, -0.4, 0, Math.PI * 2); c.fill();
  };
  // uma flecha de cima: a haste, a pena e a ponta (cravada: a ponta some no chão)
  const flecha = (c, x, y, ang, L, cravada) => {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.strokeStyle = '#7a5a30'; c.lineWidth = L * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke();
    c.fillStyle = '#d8d0c0'; c.beginPath(); c.moveTo(L, 0); c.lineTo(L - L * 0.25, -L * 0.1); c.lineTo(L - L * 0.2, 0); c.lineTo(L - L * 0.25, L * 0.1); c.closePath(); c.fill();
    if (!cravada) { c.fillStyle = FER.cla; c.beginPath(); c.moveTo(-L * 0.12, 0); c.lineTo(0, -L * 0.06); c.lineTo(0, L * 0.06); c.closePath(); c.fill(); }
    else { c.fillStyle = 'rgba(30,20,10,0.6)'; c.beginPath(); c.arc(0, 0, L * 0.07, 0, Math.PI * 2); c.fill(); }
    c.restore();
  };
  // um corpo de cima (deitado), do tamanho m
  function corpo(c, m, s, deCostas) {
    const roupa = ROUPA[s % ROUPA.length], pele = PELE[(s >> 1) % PELE.length];
    sombra(c, m, 0.45, 0.8, 0.05, 0.08);
    // a capa / o tronco
    c.fillStyle = grad(c, -m * 0.3, 0, m * 0.3, 0, [roupa, roupa, '#1a1410']); caixa(c, -m * 0.28, -m * 0.35, m * 0.56, m * 0.75, m * 0.18); c.fill(); linha(c, m * 0.04);
    // as pernas
    c.fillStyle = '#3a2e24'; caixa(c, -m * 0.24, m * 0.35, m * 0.2, m * 0.5, m * 0.08); c.fill(); linha(c, m * 0.03);
    c.save(); c.translate(m * 0.12, m * 0.4); c.rotate(-0.25); caixa(c, -m * 0.08, 0, m * 0.2, m * 0.48, m * 0.08); c.fill(); linha(c, m * 0.03); c.restore();
    // os braços: um estendido, o outro dobrado
    c.fillStyle = roupa; c.save(); c.translate(-m * 0.26, -m * 0.25); c.rotate(deCostas ? -1.1 : -0.6); caixa(c, -m * 0.07, -m * 0.5, m * 0.14, m * 0.5, m * 0.06); c.fill(); linha(c, m * 0.03); c.fillStyle = pele; c.beginPath(); c.arc(0, -m * 0.52, m * 0.08, 0, Math.PI * 2); c.fill(); c.restore();
    c.fillStyle = roupa; c.save(); c.translate(m * 0.26, -m * 0.2); c.rotate(0.9); caixa(c, -m * 0.07, -m * 0.38, m * 0.14, m * 0.38, m * 0.06); c.fill(); linha(c, m * 0.03); c.restore();
    // a cabeça (de bruços: o cabelo; de costas: o rosto)
    c.fillStyle = deCostas ? pele : ['#2a1a10', '#5a3a1a', '#8a7a5a', '#1a1a1a'][s % 4]; c.beginPath(); c.arc(-m * 0.02, -m * 0.5, m * 0.17, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
  }
  reg('cavaloMorto', {
    n: 'Montaria morta', g: 'perigo', size: 2,
    draw(c, R, t, s) {
      const m = R * 0.9, pelo = PELO[s % PELO.length];
      poca(c, R * 0.15, R * 0.25, R * 0.55, R * 0.3, s);
      sombra(c, R, 0.85, 0.42, 0.04, 0.1);
      // as pernas duras, para o lado
      c.strokeStyle = pelo[2]; c.lineCap = 'round'; c.lineWidth = m * 0.12;
      for (const [x0, ang] of [[-m * 0.55, 1.2], [-m * 0.35, 1.45], [m * 0.4, 1.3], [m * 0.6, 1.6]]) { c.beginPath(); c.moveTo(x0, m * 0.1); c.lineTo(x0 + Math.cos(ang) * m * 0.55, m * 0.1 + Math.sin(ang) * m * 0.55); c.stroke(); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(x0 + Math.cos(ang) * m * 0.58, m * 0.1 + Math.sin(ang) * m * 0.58, m * 0.07, 0, Math.PI * 2); c.fill(); }
      // o corpo de lado
      c.fillStyle = grad(c, 0, -m * 0.4, 0, m * 0.3, [pelo[0], pelo[1], pelo[2]]); c.beginPath(); c.ellipse(0, 0, m * 0.75, m * 0.36, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.05);
      // o pescoço e a cabeça caída
      c.fillStyle = pelo[1]; c.save(); c.translate(-m * 0.7, -m * 0.1); c.rotate(-0.5); c.beginPath(); c.ellipse(-m * 0.25, 0, m * 0.32, m * 0.15, 0, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
      c.fillStyle = pelo[0]; c.beginPath(); c.ellipse(-m * 0.6, m * 0.05, m * 0.22, m * 0.13, 0.3, 0, Math.PI * 2); c.fill(); linha(c, m * 0.04);
      c.fillStyle = '#0a0806'; c.beginPath(); c.arc(-m * 0.58, -m * 0.02, m * 0.03, 0, Math.PI * 2); c.fill(); c.restore();
      // a crina e o rabo
      c.strokeStyle = pelo[2]; c.lineWidth = m * 0.08; c.beginPath(); c.moveTo(-m * 0.55, -m * 0.3); c.quadraticCurveTo(-m * 0.3, -m * 0.42, -m * 0.1, -m * 0.34); c.stroke();
      c.beginPath(); c.moveTo(m * 0.72, -m * 0.05); c.quadraticCurveTo(m * 0.95, m * 0.05, m * 0.9, m * 0.3); c.stroke();
      // a sela (às vezes) e a flecha cravada
      if (s % 2 === 0) { c.fillStyle = '#5a3018'; caixa(c, -m * 0.1, -m * 0.3, m * 0.35, m * 0.32, m * 0.06); c.fill(); linha(c, m * 0.03); }
      flecha(c, m * 0.2, -m * 0.1, -2.4, m * 0.45, true);
    },
  });
  reg('corpoCaido', { n: 'Corpo caído', g: 'perigo', size: 1, draw(c, R, t, s) { poca(c, R * 0.1, -R * 0.1, R * 0.45, R * 0.3, s); corpo(c, R * 0.95, s, false); } });
  reg('corpoCaido2', { n: 'Corpo caído (de costas)', g: 'perigo', size: 1, draw(c, R, t, s) { poca(c, -R * 0.2, R * 0.1, R * 0.4, R * 0.28, s + 3); corpo(c, R * 0.95, s + 1, true); flecha(c, R * 0.05, -R * 0.1, -2.1, R * 0.5, true); } });
  reg('sangue', { n: 'Poça de sangue', g: 'perigo', size: 1, chao: true, draw(c, R, t, s) { poca(c, 0, 0, R * 0.7, R * 0.5, s); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((hsh(i, s, 3) - 0.5) * R * 1.6, (hsh(i, s, 5) - 0.5) * R * 1.4, R * (0.05 + 0.06 * hsh(i, s, 9)), 0, Math.PI * 2); c.fill(); } } });
  reg('rastroSangue', {
    n: 'Rastro de sangue', g: 'perigo', size: 1, chao: true,
    draw(c, R, t, s) { c.strokeStyle = '#5a0e10'; c.lineCap = 'round'; for (const [dx, w] of [[-R * 0.12, R * 0.12], [R * 0.12, R * 0.09]]) { c.lineWidth = w; c.beginPath(); c.moveTo(-R * 0.85 + dx * 0.3, R * 0.3 + dx); c.bezierCurveTo(-R * 0.3, -R * 0.2 + dx, R * 0.2, R * 0.3 + dx, R * 0.85, -R * 0.2 + dx); c.stroke(); } poca(c, R * 0.75, -R * 0.2, R * 0.25, R * 0.18, s); },
  });
  reg('flechas', {
    n: 'Flechas cravadas', g: 'perigo', size: 1,
    draw(c, R, t, s) { const n = 3 + (s % 3); for (let i = 0; i < n; i++) flecha(c, (hsh(i, s, 11) - 0.5) * R * 1.2, (hsh(i, s, 13) - 0.5) * R * 1.2, -2.2 + (hsh(i, s, 17) - 0.5) * 0.6, R * 0.55, true); },
  });
  reg('corvo', {
    n: 'Corvo', g: 'natureza', size: 1, vivo: true,
    draw(c, R, t, s, ang, tk) {
      const tm = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 + s, bica = Math.sin(tm * 3) > 0.6;
      const m = R * 0.5;
      sombra(c, R, 0.3, 0.2, 0.04, 0.06);
      c.fillStyle = '#16141a'; c.beginPath(); c.ellipse(0, 0, m * 0.38, m * 0.6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2a2632'; c.beginPath(); c.ellipse(-m * 0.08, m * 0.05, m * 0.26, m * 0.45, 0.15, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#16141a'; c.beginPath(); c.moveTo(-m * 0.2, m * 0.5); c.lineTo(0, m * 0.95); c.lineTo(m * 0.2, m * 0.5); c.closePath(); c.fill();
      const hy = bica ? -m * 0.75 : -m * 0.6; c.beginPath(); c.arc(0, hy, m * 0.24, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a3640'; c.beginPath(); c.moveTo(-m * 0.08, hy - m * 0.18); c.lineTo(0, hy - m * 0.48); c.lineTo(m * 0.08, hy - m * 0.18); c.closePath(); c.fill();
      c.fillStyle = '#e8d060'; c.fillRect(m * 0.08, hy - m * 0.06, m * 0.07, m * 0.07);
    },
  });
  reg('armasCaidas', {
    n: 'Armas caídas', g: 'perigo', size: 1,
    draw(c, R, t, s) {
      sombra(c, R, 0.6, 0.4, 0.04, 0.08);
      // o escudo redondo
      c.fillStyle = grad(c, -R * 0.5, -R * 0.5, R * 0.1, R * 0.1, [['#8a3a2a', '#3a5a7a', '#5a6a3a'][s % 3], '#2a1a12']); c.beginPath(); c.arc(-R * 0.22, R * 0.12, R * 0.42, 0, Math.PI * 2); c.fill(); linha(c, R * 0.05);
      c.strokeStyle = FER.med; c.lineWidth = R * 0.06; c.beginPath(); c.arc(-R * 0.22, R * 0.12, R * 0.36, 0, Math.PI * 2); c.stroke();
      c.fillStyle = FER.cla; c.beginPath(); c.arc(-R * 0.22, R * 0.12, R * 0.1, 0, Math.PI * 2); c.fill();
      // a espada atravessada
      c.save(); c.translate(R * 0.15, -R * 0.05); c.rotate(-0.7);
      c.fillStyle = grad(c, 0, -R * 0.05, 0, R * 0.05, [FER.luz, FER.cla]); caixa(c, -R * 0.1, -R * 0.06, R * 0.95, R * 0.12, R * 0.03); c.fill(); linha(c, R * 0.03);
      c.fillStyle = '#6a4a1a'; caixa(c, -R * 0.15, -R * 0.2, R * 0.08, R * 0.4, R * 0.02); c.fill(); c.fillStyle = MAD.esc; caixa(c, -R * 0.42, -R * 0.05, R * 0.28, R * 0.1, R * 0.03); c.fill();
      c.restore();
    },
  });
  reg('estandarteCaido', {
    n: 'Estandarte caído', g: 'perigo', size: 2,
    draw(c, R, t, s) {
      const cor = ['#8a1a1a', '#1a3a7a', '#2a5a2a', '#6a2a6a', '#a8801a'][s % 5];
      sombra(c, R, 0.85, 0.3, 0.04, 0.1);
      c.strokeStyle = MAD.esc; c.lineWidth = R * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-R * 0.9, R * 0.35); c.lineTo(R * 0.6, -R * 0.15); c.stroke();
      c.fillStyle = FER.cla; c.beginPath(); c.arc(R * 0.65, -R * 0.17, R * 0.06, 0, Math.PI * 2); c.fill();
      // o pano rasgado, caído do mastro
      c.fillStyle = cor; c.beginPath(); c.moveTo(R * 0.4, -R * 0.08); c.lineTo(-R * 0.2, R * 0.12); c.lineTo(-R * 0.1, R * 0.6); c.lineTo(R * 0.05, R * 0.45); c.lineTo(R * 0.15, R * 0.62); c.lineTo(R * 0.3, R * 0.4); c.lineTo(R * 0.55, R * 0.45); c.closePath(); c.fill(); linha(c, R * 0.03);
      c.fillStyle = 'rgba(240,220,150,0.8)'; c.beginPath(); c.arc(R * 0.18, R * 0.22, R * 0.08, 0, Math.PI * 2); c.fill();
      poca(c, -R * 0.45, -R * 0.2, R * 0.12, R * 0.08, s, 'rgba(60,40,20,0.5)');
    },
  });
  reg('carrocaQuebrada', {
    n: 'Carroça quebrada', g: 'viagem', size: 3, fw: 2, fh: 3,
    draw(c, R, t, s, ang, tk, B) {
      B = B || R * 1.5; const m = R, w = m * 1.5;
      c.save(); c.fillStyle = 'rgba(0,0,0,0.32)'; caixa(c, -w / 2 + m * 0.14, -B + m * 0.2, w, B * 2 - m * 0.4, m * 0.1); c.fill(); c.restore();
      // a caixa tombada (inclinada), com o fundo à mostra
      c.save(); c.rotate(0.18);
      caixa(c, -w / 2, -B + m * 0.2, w, B * 2 - m * 0.4, m * 0.06); c.fillStyle = grad(c, -w / 2, 0, w / 2, 0, [MAD.cla, MAD.med, MAD.esc]); c.fill(); linha(c, m * 0.07);
      c.strokeStyle = MAD.esc; c.lineWidth = m * 0.04; for (let i = 1; i < 6; i++) { const yy = -B + m * 0.2 + (B * 2 - m * 0.4) * i / 6; c.beginPath(); c.moveTo(-w / 2, yy); c.lineTo(w / 2, yy); c.stroke(); }
      // as tábuas partidas (um rombo no meio)
      c.fillStyle = '#1a120a'; c.beginPath(); c.moveTo(-w * 0.1, -m * 0.2); c.lineTo(w * 0.32, -m * 0.35); c.lineTo(w * 0.22, m * 0.25); c.lineTo(-w * 0.05, m * 0.3); c.lineTo(w * 0.05, m * 0.05); c.closePath(); c.fill();
      c.strokeStyle = MAD.luz; c.lineWidth = m * 0.05; c.beginPath(); c.moveTo(w * 0.32, -m * 0.35); c.lineTo(w * 0.5, -m * 0.5); c.stroke();
      // as rodas: duas no lugar (uma torta), uma solta ao lado
      c.fillStyle = '#3a2a1a'; caixa(c, -w / 2 - m * 0.1, -B + m * 0.55, m * 0.18, m * 0.6, m * 0.05); c.fill(); linha(c, m * 0.04);
      caixa(c, -w / 2 - m * 0.1, B - m * 1.0, m * 0.18, m * 0.6, m * 0.05); c.fill(); linha(c, m * 0.04);
      c.restore();
      c.strokeStyle = '#3a2a1a'; c.lineWidth = m * 0.09; c.beginPath(); c.arc(w * 0.75, B * 0.55, m * 0.38, 0, Math.PI * 2); c.stroke();
      c.lineWidth = m * 0.05; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; c.beginPath(); c.moveTo(w * 0.75, B * 0.55); c.lineTo(w * 0.75 + Math.cos(a) * m * 0.36, B * 0.55 + Math.sin(a) * m * 0.36); c.stroke(); }
      c.fillStyle = FER.med; c.beginPath(); c.arc(w * 0.75, B * 0.55, m * 0.08, 0, Math.PI * 2); c.fill();
      // o varal partido na frente
      c.strokeStyle = MAD.esc; c.lineWidth = m * 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(-m * 0.15, -B + m * 0.2); c.lineTo(-m * 0.25, -B - m * 0.1); c.stroke(); c.beginPath(); c.moveTo(m * 0.2, -B + m * 0.2); c.lineTo(m * 0.45, -B + m * 0.02); c.stroke();
      flecha(c, -w * 0.2, B * 0.3, -2.6, m * 0.4, true); flecha(c, w * 0.15, -B * 0.4, -2.0, m * 0.4, true);
    },
  });
  reg('barracaRasgada', {
    n: 'Barraca rasgada', g: 'viagem', size: 2,
    draw(c, R, t, s) {
      const cor = [['#b8a27a', '#8a7a5a'], ['#8a9a6a', '#5a6a4a'], ['#a87a5a', '#7a5a3a']][s % 3];
      sombra(c, R, 0.9, 0.6, 0.05, 0.1);
      // o pano caído (meio murcho), com os rasgos escuros
      c.fillStyle = grad(c, -R, 0, R, 0, [cor[0], cor[1]]); c.beginPath(); c.moveTo(-R * 0.85, -R * 0.55); c.lineTo(R * 0.2, -R * 0.7); c.lineTo(R * 0.85, -R * 0.2); c.lineTo(R * 0.7, R * 0.6); c.lineTo(-R * 0.3, R * 0.75); c.lineTo(-R * 0.8, R * 0.3); c.closePath(); c.fill(); linha(c, R * 0.04);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = R * 0.05; c.beginPath(); c.moveTo(-R * 0.8, -R * 0.1); c.lineTo(R * 0.8, R * 0.15); c.stroke();
      c.fillStyle = '#1a140e'; for (const [x, y, a] of [[-R * 0.3, -R * 0.2, 0.4], [R * 0.35, R * 0.3, -0.6]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-R * 0.25, 0); c.lineTo(-R * 0.05, -R * 0.08); c.lineTo(R * 0.25, R * 0.02); c.lineTo(0, R * 0.09); c.closePath(); c.fill(); c.restore(); }
      // a vara quebrada saindo do pano
      c.strokeStyle = MAD.esc; c.lineWidth = R * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(R * 0.2, -R * 0.7); c.lineTo(R * 0.55, -R * 0.95); c.stroke(); c.beginPath(); c.moveTo(R * 0.6, -R * 0.9); c.lineTo(R * 0.8, -R * 0.85); c.stroke();
    },
  });
  reg('bauAberto', {
    n: 'Baú arrombado', g: 'viagem', size: 1,
    draw(c, R, t, s) {
      sombra(c, R, 0.6, 0.4, 0.04, 0.08);
      caixa(c, -R * 0.55, -R * 0.15, R * 1.1, R * 0.6, R * 0.06); c.fillStyle = grad(c, 0, -R * 0.15, 0, R * 0.45, [MAD.cla, MAD.esc]); c.fill(); linha(c, R * 0.05);
      c.fillStyle = '#140c06'; caixa(c, -R * 0.45, -R * 0.08, R * 0.9, R * 0.42, R * 0.03); c.fill();
      // a tampa aberta para trás, torta, e a fechadura no chão
      c.save(); c.translate(0, -R * 0.15); c.rotate(-0.15); caixa(c, -R * 0.55, -R * 0.45, R * 1.1, R * 0.42, R * 0.08); c.fillStyle = MAD.med; c.fill(); linha(c, R * 0.05); c.fillStyle = FER.med; c.fillRect(-R * 0.5, -R * 0.3, R * 1.0, R * 0.06); c.restore();
      c.fillStyle = FER.cla; c.fillRect(R * 0.55, R * 0.35, R * 0.14, R * 0.12);
      for (let i = 0; i < 3; i++) { c.fillStyle = '#d8b040'; c.beginPath(); c.arc(R * (0.3 + hsh(i, s, 3) * 0.5), R * (0.5 + hsh(i, s, 5) * 0.3), R * 0.06, 0, Math.PI * 2); c.fill(); }
    },
  });
  reg('ossosChao', {
    n: 'Ossos no chão', g: 'perigo', size: 1, chao: true,
    draw(c, R, t, s) {
      for (let i = 0; i < 4; i++) { const x = (hsh(i, s, 3) - 0.5) * R * 1.2, y = (hsh(i, s, 5) - 0.5) * R * 1.2, a = hsh(i, s, 7) * Math.PI, l = R * (0.25 + 0.2 * hsh(i, s, 9)); osso(c, x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, R * 0.09); }
      if (s % 2 === 0) cranio(c, R * 0.25, -R * 0.2, R * 0.22);
    },
  });
  reg('arranhoes', {
    n: 'Marcas de garra', g: 'perigo', size: 1, chao: true,
    draw(c, R, t, s) { c.strokeStyle = 'rgba(20,14,10,0.7)'; c.lineCap = 'round'; c.lineWidth = R * 0.07; for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * R * 0.18; c.beginPath(); c.moveTo(-R * 0.6 + dx, -R * 0.5); c.quadraticCurveTo(dx, 0, R * 0.55 + dx, R * 0.55); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = R * 0.03; for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * R * 0.18 + R * 0.04; c.beginPath(); c.moveTo(-R * 0.6 + dx, -R * 0.5); c.quadraticCurveTo(dx, 0, R * 0.55 + dx, R * 0.55); c.stroke(); } },
  });
  reg('entulho', {
    n: 'Entulho do teto', g: 'natureza', size: 1,
    draw(c, R, t, s) {
      sombra(c, R, 0.75, 0.5, 0.05, 0.08);
      for (let i = 0; i < 7; i++) { const x = (hsh(i, s, 3) - 0.5) * R * 1.3, y = (hsh(i, s, 5) - 0.5) * R * 1.1, r = R * (0.12 + 0.2 * hsh(i, s, 7)); c.fillStyle = grad(c, x - r, y - r, x + r, y + r, [PED.luz, PED.med, PED.esc]); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r * 0.3, y - r); c.lineTo(x + r, y - r * 0.4); c.lineTo(x + r * 0.7, y + r * 0.8); c.lineTo(x - r * 0.5, y + r * 0.7); c.closePath(); c.fill(); linha(c, R * 0.03); }
      c.fillStyle = 'rgba(200,190,170,0.35)'; for (let i = 0; i < 12; i++) c.fillRect((hsh(i, s, 11) - 0.5) * R * 1.8, (hsh(i, s, 13) - 0.5) * R * 1.6, R * 0.05, R * 0.05);
    },
  });
  reg('pocaEscura', { n: 'Poça escura', g: 'natureza', size: 1, chao: true, draw(c, R, t, s) { poca(c, 0, 0, R * 0.75, R * 0.5, s, 'rgba(20,28,36,0.75)'); c.fillStyle = 'rgba(160,190,210,0.25)'; c.fillRect(-R * 0.3, -R * 0.15, R * 0.4, R * 0.05); } });
  reg('olhosEscuro', {
    n: 'Olhos no escuro', g: 'perigo', size: 1, vivo: true,
    draw(c, R, t, s) {
      const tm = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 + s * 1.7, pisca = (tm % 5) < 0.15;
      if (pisca) return;
      const cor = ['#ffd040', '#ff4030', '#60ff80', '#c060ff'][s % 4], dx = Math.sin(tm * 0.4) * R * 0.08;
      for (const sx of [-1, 1]) { c.fillStyle = cor; c.globalAlpha = 0.35; c.beginPath(); c.arc(sx * R * 0.18 + dx, 0, R * 0.14, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.beginPath(); c.ellipse(sx * R * 0.18 + dx, 0, R * 0.07, R * 0.045, 0, 0, Math.PI * 2); c.fill(); }
    },
  });
})();
