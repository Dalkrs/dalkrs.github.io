/* ---------------------------------------------------------------
   06h. AS EXPLOSÕES E AS BOMBAS (lote 498) — a aba "Explosões" do Lançar um efeito (Shift+E).
   Cada uma tem o seu jeito: o que vem antes (o pavio, a queda, a implosão), a bola em pixel, o anel, os cacos, a fumaça e a marca no chão.
   A animação viaja com o nome (an: 'bmb…'), então aparece igual na tela de todos. Ela só enfeita: a marca, o cenário e o dano são os
   de sempre (Marcas.daHab e a janela do mestre), com a pergunta da disputa e do dano antes.
   --------------------------------------------------------------- */
const Explosoes = (() => {
  const FOGO = ['#fff6d0', '#ffd24a', '#ff8a2a', '#c23a1c', '#4a1c18'], FUM = ['#8a857e', '#5e5a56', '#3a3836'];
  /* id: [nome, a cor, a marca no chão, as palavras da busca, { p: as cores da bola, f: a fumaça, pre: o que vem antes, t: quanto dura, … }] */
  const L = {
    bmbpolvora: ['Bomba de pólvora', '#ff9a3a', 'explosao', 'bomba polvora barril', { p: FOGO, f: FUM, pre: 'pavio', cacos: '#6e5036' }],
    bmbgranada: ['Granada de estilhaços', '#d8c8a8', 'explosao', 'granada estilhaco metal', { p: ['#ffffff', '#ffe9a8', '#ffb04a', '#8a5a34', '#3a2c24'], f: FUM, pre: 'quica', cacos: '#b8c0cc', nc: 34, bola: 0.6 }],
    bmbmina: ['Mina enterrada', '#c89a5a', 'cratera', 'mina enterrada terra', { p: ['#ffe9a8', '#ffb04a', '#b8743a', '#7a5230', '#4a3420'], f: ['#a08058', '#7a5e40', '#54402c'], coluna: 1, cacos: '#7a5a3a', nc: 26 }],
    bmbcadeia: ['Explosão em cadeia', '#ff8a34', 'explosao', 'cadeia varias sequencia dinamite', { p: FOGO, f: FUM, n: 6, t: 2600, cacos: '#8a6a4a' }],
    bmbbombard: ['Bombardeio', '#ff7a2a', 'cratera', 'bombardeio chuva artilharia canhao morteiro', { p: FOGO, f: FUM, n: 8, cai: 1, t: 3400, cacos: '#6a5a4a' }],
    bmbgrande: ['Cogumelo de fogo', '#ff6a2a', 'cratera', 'cogumelo nuclear enorme gigante', { p: FOGO, f: ['#a8988a', '#6e6058', '#40363a'], pre: 'clarao', cogu: 1, t: 4200, anel: 2, cacos: '#5a4a40' }],
    bmbfogo: ['Bomba incendiária', '#ff7a1a', 'queimado', 'incendiaria coquetel oleo chama', { p: FOGO, f: ['#6a4a3a', '#4a3a34', '#2c2624'], pre: 'arco', chamas: 1, t: 3000 }],
    bmbfumaca: ['Bomba de fumaça', '#a8acb4', 'nada', 'fumaca esconder ninja cortina', { p: ['#e8e8ec', '#c4c8d0', '#9aa0aa'], f: ['#d0d4da', '#a8aeb8', '#7e848e'], pre: 'arco', nuvem: 1, t: 4200 }],
    bmbgas: ['Bomba de gás', '#9ac04a', 'esporos', 'gas veneno toxico', { p: ['#e6f0a0', '#b8d04a', '#7a9a2e'], f: ['#b4cc5a', '#86a03c', '#566a28'], pre: 'arco', nuvem: 1, t: 4200 }],
    bmbluz: ['Bomba de luz', '#fff6c8', 'luz', 'luz cegar clarao atordoar', { p: ['#ffffff', '#fffbe0', '#ffe98a', '#e8c04a'], f: ['#f0e8c8', '#c8bc94', '#948a6a'], pre: 'quica', raios: 1, bola: 0.7, t: 1700 }],
    bmbgelo: ['Bomba de gelo', '#a8e4ff', 'gelo', 'gelo congelar nevasca', { p: ['#ffffff', '#d8f4ff', '#94d4f4', '#5a9ad0', '#2c5a90'], f: ['#e4f4fc', '#b4d8ec', '#82b0d0'], cacos: '#c8eeff', nc: 30, espinhos: 1, t: 2200 }],
    bmbraio: ['Bomba de raios', '#ffe45c', 'raio', 'eletrica trovao choque', { p: ['#ffffff', '#fff2a0', '#8ad0ff', '#4a7ae0', '#2a3a80'], f: ['#a0b0d0', '#6a7aa0', '#404a6a'], eletro: 1, t: 2000 }],
    bmbagua: ['Bomba d\u2019água', '#5aa8ff', 'poca', 'agua onda splash', { p: ['#ffffff', '#c8ecff', '#6ab8f0', '#3a80c8', '#1e4a80'], f: ['#cfe8f8', '#9cc8e8', '#6aa0cc'], cacos: '#a8dcff', nc: 34, coluna: 1, t: 1900 }],
    bmbsom: ['Bomba de som', '#c8b8ff', 'vento', 'som onda sonora empurra grito', { p: ['#f4f0ff', '#c8b8ff', '#8a74e0'], f: ['#d8d0f0', '#a89cd0', '#766ca0'], anel: 5, bola: 0.35, t: 1700 }],
    bmbiroma: ['Núcleo de Iroma', '#5ff0e4', 'explosao', 'iroma nucleo magitec turquesa energia', { p: ['#ffffff', '#c8fff6', '#4fe6dc', '#1a98a0', '#0c3a50'], f: ['#8ad8d4', '#4a9498', '#28505a'], pre: 'suga', anel: 3, eletro: 1, cacos: '#8ea1ad', t: 3200 }],
    bmbarcana: ['Bomba arcana', '#b478f4', 'circulo', 'arcana magia roxa runa', { p: ['#ffffff', '#ecd0ff', '#b478f4', '#6a34b0', '#2c1450'], f: ['#b8a0d8', '#8064a8', '#4c3870'], pre: 'runa', anel: 2, t: 2600 }],
    bmbvazio: ['Bomba do vazio', '#7a5ad0', 'sombra', 'vazio buraco negro puxa sombra', { p: ['#d8c8ff', '#7a5ad0', '#2c1c50', '#0a0610', '#000000'], f: ['#4a3a70', '#2c2248', '#140e24'], pre: 'suga', buraco: 1, t: 3200 }],
    bmbsangue: ['Bomba de sangue', '#c0202c', 'sangue', 'sangue carne oculta', { p: ['#ffb0a0', '#e0404c', '#a01820', '#5c0c14'], f: ['#8a3038', '#5c1a22', '#340c12'], cacos: '#a01820', nc: 40, t: 1900 }],
    bmbsagrada: ['Bomba sagrada', '#ffe9a0', 'luz', 'sagrada luz divina deus', { p: ['#ffffff', '#fff6d0', '#ffd86a', '#d8a030'], f: ['#fff0c8', '#e0cc94', '#b09a60'], pre: 'runa', raios: 1, coluna: 1, anel: 2, t: 2600 }],
    bmbfogos: ['Fogos de artifício', '#ff6ab0', 'nada', 'festa fogos comemorar', { p: ['#ffffff', '#ff6ab0', '#6ac8ff', '#ffe45c', '#7af08a'], f: FUM, n: 6, festa: 1, t: 3200 }] };
  const ids = Object.keys(L), tem = an => !!L[an], dur = an => (L[an] ? (L[an][4].t || 1900) + PRE(L[an][4].pre) : 0), PRE = p => ({ pavio: 700, quica: 600, arco: 520, suga: 800, runa: 700, clarao: 200 }[p] || 0);
  const EFEITOS = ids.map(id => ({ id, n: L[id][0], g: 'b', an: id, mk: L[id][2], el: '', cor: L[id][1], b: L[id][3] + ' bomba explosao', espera: PRE(L[id][4].pre) + (L[id][4].n ? 700 : 220) }));
  const h = (i, s) => { let v = (Math.imul(i + 1, 374761393) + Math.imul((s * 997) | 0, 668265263)) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }, mis = (a, b, k) => a + (b - a) * k, lim = v => Math.max(0, Math.min(1, v));

  // a bola em pixel: cheia de buracos no fim, do branco no meio ao escuro na beira
  function bola(sq, x, y, R, u, P, sd, al, q) {
    const g = Math.max(q, R / 11), n = Math.ceil(R / g) + 1; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const r = h(i * 57 + j * 131, sd), d = Math.hypot(i, j) * g / R + (r - 0.5) * 0.34, some = u > 0.45 ? (u - 0.45) / 0.55 : 0; if (d > 1 || r * 0.8 + (1 - d) * 0.2 < some) continue; const k = Math.max(0, Math.min(P.length - 1, Math.floor((d * 0.75 + u * 0.75) * P.length))); sq(x + i * g, y + j * g, g + 1, P[k], al); }
  }
  function nuvens(sq, x, y, R, u, F, sd, al, q, sobe, n) {
    for (let i = 0; i < n; i++) { const a = h(i, sd) * 6.283, d = R * (0.25 + 0.75 * h(i, sd + 1)) * (0.35 + 0.65 * Math.min(1, u * 2.2)), s = q * (1.5 + 2.3 * h(i, sd + 2)) * (0.7 + u * 0.7), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75 - sobe * u * (0.5 + h(i, sd + 3)), v = lim((1 - u) * 1.8) * al, c = F[Math.floor(h(i, sd + 4) * F.length)]; sq(px, py, s, c, v); sq(px - s * 0.35, py - s * 0.35, s * 0.6, F[0], v * 0.7); sq(px + s * 0.4, py + s * 0.15, s * 0.7, c, v * 0.9); }
  }
  function anel(ctx, x, y, R, u, c, C, al) { const r = R * (0.3 + 1.1 * Math.sqrt(u)); ctx.globalAlpha = al * (1 - u); ctx.fillStyle = c; const n = Math.max(24, Math.round(r / C * 18)), s = Math.max(3, C * 0.13 * (1 - u * 0.6)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.82), s, s); } }
  function cacos(sq, x, y, R, e, c, sd, n, q) { for (let i = 0; i < n; i++) { const a = h(i, sd + 7) * 6.283, v = R * (0.7 + 1.1 * h(i, sd + 8)), t = Math.min(1, e / 0.75), sob = Math.sin(t * Math.PI) * R * 0.55 * h(i, sd + 9), s = q * (0.6 + h(i, sd + 10)); if (e > 1.5) return; sq(x + Math.cos(a) * v * t, y + Math.sin(a) * v * t * 0.8 - sob, s, i % 3 ? c : '#2a2422', e > 1.1 ? (1.5 - e) / 0.4 : 1); } }

  // uma explosão: e = segundos desde o estouro
  function estoura(ctx, sq, x, y, R, e, D, O, sd, C, q, meia) {
    if (e < 0) return; const T = (O.t || 1900) / 1000, u = lim(e / T), ub = lim(e / 0.62), Rb = R * (O.bola || 0.85) * (0.35 + 0.65 * Math.min(1, e / 0.14));
    if (e < 0.5) { const l = (1 - e / 0.5) * (meia ? 0.3 : 0.5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, R * 2.4); g.addColorStop(0, D[1]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = l; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 2.4, 0, 6.2832); ctx.fill(); ctx.restore(); }
    if (O.nuvem) { nuvens(sq, x, y, R * 1.15, Math.min(0.999, u), O.f, sd, 0.85, q * 1.5, R * 0.35, 96); if (e < 0.3) bola(sq, x, y, Rb * 0.5, e / 0.3, O.p, sd, 1, q); return; }
    if (!O.festa) nuvens(sq, x, y, R, lim((e - 0.12) / (T - 0.12)), O.f, sd, e < 0.12 ? 0 : 0.75, q * 1.2, R * (O.cogu ? 0.2 : 0.8), meia ? 18 : 40);
    for (let i = 0; i < (O.anel || 1); i++) { const a = lim((e - i * 0.16) / 0.7); if (a > 0 && a < 1) anel(ctx, x, y, R * (1 + i * 0.12), a, O.p[Math.min(i, 2)], C, 0.8); }
    if (O.festa) { const c = O.p[1 + Math.floor(h(3, sd) * (O.p.length - 1))]; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, d = R * (i % 2 ? 1 : 0.6) * Math.sqrt(lim(e / 0.6)); if (e < 1.2) sq(x + Math.cos(a) * d, y + Math.sin(a) * d + e * e * R * 0.35, q * 0.8, i % 5 ? c : '#ffffff', 1 - e / 1.2); } return; }
    if (O.coluna && e < 1.1) { const k = lim(e / 0.22), v = 1 - lim((e - 0.45) / 0.65); for (let i = 0; i < 60; i++) { const s = h(i, sd + 20), alto = R * 2.1 * s * k, l = R * 0.42 * (0.5 + s * 0.7); sq(x + (h(i, sd + 21) - 0.5) * 2 * l, y - alto + (1 - v) * R * 0.8 * s, q * (1.2 + h(i, sd + 22)), O.p[1 + (i % (O.p.length - 1))], v); } }
    if (O.cogu) { const k = lim(e / 0.9), v = 1 - lim((e - T * 0.6) / (T * 0.4)), ty = y - R * 1.5 * k; for (let i = 0; i < 26; i++) { const s = i / 26; sq(x + (h(i, sd + 30) - 0.5) * R * 0.5 * (1 + 0.5 * Math.abs(s - 0.5)), y - R * 1.5 * k * s, q * 2.4, i % 3 ? O.f[1] : O.p[2 + (i % 2)], v * 0.95); } bola(sq, x, ty, R * (0.35 + 0.55 * k), lim(e / T) * 0.9, O.p.concat(O.f), sd + 3, v, q * 1.2); }
    if (ub < 1) bola(sq, x, y, Rb, ub, O.p, sd, 1, q);
    if (O.cacos) cacos(sq, x, y, R, e, O.cacos, sd, meia ? 10 : O.nc || 18, q);
    if (O.chamas) for (let i = 0; i < 26; i++) { const a = h(i, sd + 40) * 6.283, d = R * Math.sqrt(h(i, sd + 41)), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8, f = (e * 2.4 + h(i, sd + 42)) % 1, v = 1 - lim((e - T * 0.6) / (T * 0.4)); if (e < 0.15) break; sq(px, py - f * C * 0.7, q * (1.7 - f * 1.2), O.p[1 + Math.floor(f * 3)], v); sq(px, py, q * 1.4, O.p[2], v * 0.9); }
    if (O.eletro && e < 1.4) for (let i = 0; i < 7; i++) { const t = Math.floor(e * 14) + i * 3; if (t % 3 === 0) continue; const a = h(t, sd + i) * 6.283; let px = x, py = y; for (let k = 1; k <= 9; k++) { const d = R * 1.15 * k / 9, b = a + (h(t * 9 + k, sd + 50) - 0.5) * 0.9; px = x + Math.cos(b) * d; py = y + Math.sin(b) * d * 0.85; sq(px, py, q * 0.8, k % 2 ? O.p[1] : O.p[2], 1 - e / 1.4); } }
    if (O.espinhos) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + h(i, sd + 60) * 0.3, k = lim(e / 0.25), v = 1 - lim((e - T * 0.6) / (T * 0.4)), n = 7, r0 = R * 0.55; for (let j = 0; j < n; j++) { const d = r0 + R * 0.55 * (j / n) * k * (0.6 + 0.5 * h(i, sd + 61)); sq(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, q * (1.9 - j / n * 1.5), O.p[1 + (j + i) % 3], v); } }
    if (O.raios && e < 0.9) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + sd, k = 1 - e / 0.9; for (let j = 2; j < 12; j++) sq(x + Math.cos(a) * R * 1.5 * j / 12, y + Math.sin(a) * R * 1.5 * j / 12, q * (1.3 - j / 12) * (1 + k), O.p[j < 6 ? 0 : 1], k * 0.8); }
    if (O.buraco && e < T * 0.85) { const k = e < 0.3 ? e / 0.3 : 1 - lim((e - T * 0.6) / (T * 0.25)); for (let i = 0; i < 40; i++) { const f = (e * 0.9 + h(i, sd + 70)) % 1, a = h(i, sd + 71) * 6.283 + f * 4, d = R * 1.3 * (1 - f); sq(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, q * (0.5 + f), i % 3 ? O.p[1] : O.p[0], k * f); } bola(sq, x, y, R * 0.5 * k + 1, 0.55, ['#000000', '#000000', '#120a20', '#7a5ad0'], sd + 5, k, q); }
  }
  // o que vem antes: k de 0 a 1
  function antes(ctx, sq, x, y, R, k, D, O, sd, C, q, f) {
    const c = O.p[1]; if (O.pre === 'pavio') { sq(x, y, C * 0.42, '#1c1a20'); sq(x - C * 0.07, y - C * 0.08, C * 0.12, '#5a5866'); const a = -0.9, L2 = C * 0.42 * (1 - k); sq(x + Math.cos(a) * (C * 0.2 + L2 * 0.5), y + Math.sin(a) * (C * 0.2 + L2 * 0.5), q * 0.7, '#8a6a44'); const px = x + Math.cos(a) * (C * 0.2 + L2), py = y + Math.sin(a) * (C * 0.2 + L2); for (let i = 0; i < 5; i++) sq(px + (h(i, k * 40) - 0.5) * C * 0.3, py + (h(i, k * 40 + 1) - 0.5) * C * 0.3, q * 0.6, i % 2 ? '#ffd24a' : '#ffffff'); }
    else if (O.pre === 'quica' || O.pre === 'arco') { const x0 = f.x0 != null && Math.hypot(f.x0 - x, f.y0 - y) > C ? f.x0 : x - C * 3.2, y0 = f.x0 != null && Math.hypot(f.x0 - x, f.y0 - y) > C ? f.y0 : y - C * 1.2, alto = O.pre === 'arco' ? Math.sin(k * Math.PI) * C * 2 : Math.abs(Math.sin(k * Math.PI * 2.5)) * C * 1.4 * (1 - k), px = mis(x0, x, Math.min(1, k * 1.08)), py = mis(y0, y, Math.min(1, k * 1.08)); sq(px, py + C * 0.12, C * 0.22, '#000000', 0.3); sq(px, py - alto, C * 0.26, '#2a2c34'); sq(px - C * 0.05, py - alto - C * 0.05, C * 0.11, c); }
    else if (O.pre === 'suga') { for (let i = 0; i < 34; i++) { const g = (k * 1.6 + h(i, sd)) % 1, a = h(i, sd + 1) * 6.283 + g * 2, d = R * 1.6 * (1 - g); sq(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, q * (0.5 + g), i % 2 ? c : O.p[2], g); } sq(x, y, C * (0.2 + 0.5 * k), O.p[0]); }
    else if (O.pre === 'runa') { const n = 36; for (let i = 0; i < n * k; i++) { const a = i / n * 6.283 - 1.57; sq(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.66, q * 0.9, c); if (i % 6 === 0) sq(x + Math.cos(a) * R * 0.5, y + Math.sin(a) * R * 0.42, q * 1.4, O.p[2]); } }
    else if (O.pre === 'clarao') { ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x, y, R * 3, 0, 6.2832); ctx.fill(); }
  }
  /* o que o quadro chama: s = { C, q, sq, tx, ty, R0, seed, ms: quanto passou, f, parado } */
  function desenhar(ctx, an, s) {
    const D = L[an], O = D[4], { C, q, sq, tx, ty, R0: R, seed } = s, pre = PRE(O.pre); if (s.parado) { bola(sq, tx, ty, R * 0.8, 0.3, O.p, seed, 0.8, q); return; }
    if (s.ms < pre) return antes(ctx, sq, tx, ty, R, s.ms / pre, D, O, seed, C, q, s.f); const e = (s.ms - pre) / 1000;
    if (!O.n) return estoura(ctx, sq, tx, ty, R, e, D, O, seed, C, q);
    for (let i = 0; i < O.n; i++) { const t0 = i * (O.festa ? 0.32 : 0.24), a = h(i, seed + 80) * 6.283, d = i ? R * 0.75 * Math.sqrt(h(i, seed + 81)) : 0, x = tx + Math.cos(a) * d, y = ty + Math.sin(a) * d * 0.8, r = Math.max(C * 0.7, R * 0.52), O2 = Object.assign({}, O, { t: 1500 }), ei = e - t0 - (O.cai ? 0.25 : 0);
      if ((O.cai || O.festa) && ei < 0 && ei > -0.25) { const k = 1 + ei / 0.25; for (let j = 0; j < 5; j++) sq(x + (O.festa ? 0 : C * 2 * (1 - k) + j * q * 0.8), O.festa ? y + C * 5 * (1 - k) + j * q : y - C * 7 * (1 - k) - j * q * 1.6, q * (1.4 - j * 0.2), j ? O.p[1 + (j % 3)] : '#1c1a20'); } if (ei >= 0 && ei < 1.5) estoura(ctx, sq, x, y, r, ei, D, O2, seed + i * 3.1, C, q, true); }
  }
  const espera = an => PRE(L[an][4].pre);
  return { L, ids, espera, tem, dur, EFEITOS, desenhar };
})();
