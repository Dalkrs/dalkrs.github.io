/* ---------------------------------------------------------------
   10i9s. ONDE ESTÁ O SOL (lote 490) — o dia tem 10 tempos (lote 491, os do Dalmo): amanhece no 1º, meio-dia no 3º, entardece no
   5º, noite do 6º ao 9º, e no 10º a manhã já vem chegando. O sol nasce no leste (a direita da tela), passa por cima e se põe no oeste; de noite, a
   lua faz o mesmo caminho. A cena guarda o tempo em sc.sol (1 a 10); sem ele, vale o meio da hora escolhida.
   Usam isto: a luz no ar (de que lado ela entra), os feixes das copas e das janelas, e a sombra dos tokens. As sombras das
   árvores e das casas, no desenho do mapa, já caíam para o lado certo em cada hora.
   --------------------------------------------------------------- */
const Sol = (() => {
  const MEIO = { amanhecer: 1, dia: 3, entardecer: 5, noite: 7.5 }, NOME = { amanhecer: 'Amanhecer', dia: 'Dia', entardecer: 'Entardecer', noite: 'Noite' };
  const ARCO = [0.05, 0.12, 0.3, 0.5, 0.72, 0.9];      // onde o sol está em cada tempo: 0 no leste, 0.5 no alto, 1 no oeste
  const arco = tp => { const i = Math.min(4, Math.floor(tp)); return ARCO[i] + (ARCO[i + 1] - ARCO[i]) * Math.min(1, tp - i); };
  const horaDo = tp => (tp >= 9.5 || tp < 1.6 ? 'amanhecer' : tp <= 4.4 ? 'dia' : tp <= 5.5 ? 'entardecer' : 'noite');
  const tempo = sc => (Number.isFinite(sc.sol) && sc.sol >= 1 && sc.sol <= 10 && (horaDo(sc.sol) === 'noite') === (sc.tone === 'noite') ? sc.sol : MEIO[sc.tone] || 0);
  /* → { tp, lua, u (0 o leste, 1 o oeste), alt (0 no horizonte, 1 no alto), x, y (de onde ele vem, no mapa), dx, dy, ang (para onde a
       luz vai), comp (o comprimento da sombra), cor, forca } ou null (no breu e debaixo da terra não há sol) */
  function de(sc) {
    if (!sc || sc.tone === 'breu' || sc.light === 'escuro' || (sc.px && sc.px.sub)) return null; const tp = tempo(sc); if (!tp) return null;
    const lua = sc.tone === 'noite', u = clamp(lua ? (tp - 5.5) / 4 : tp >= 9.5 ? 0.05 : arco(tp), 0.04, 0.96), alt = Math.sin(Math.PI * u), x0 = Math.cos(Math.PI * u), y0 = -(0.28 + alt * 0.6), n = Math.hypot(x0, y0), x = x0 / n, y = y0 / n, k = 1 - alt;
    const cor = lua ? '#9cbcff' : misto('#fff0c0', u < 0.5 ? '#ffbf8c' : '#ff9248', clamp(k * 1.5 - 0.1, 0, 1));
    return { tp, lua, u, alt, x, y, dx: -x, dy: -y, ang: Math.atan2(-y, -x), comp: clamp(0.5 / Math.max(0.22, alt), 0.45, 2.2), cor, forca: lua ? 0.6 : 0.85 + k * 0.3 };
  }
  const misto = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // o que mudar na cena para ir a um tempo do dia
  const vaiPara = tp => { const h2 = horaDo(tp); return { sol: tp, tone: h2, light: (TONES.find(t => t.id === h2) || TONES[0]).light }; };
  const ONDE = u => (u < 0.2 ? 'nascendo, à direita' : u < 0.42 ? 'subindo, à direita' : u < 0.58 ? 'no alto' : u < 0.8 ? 'descendo, à esquerda' : 'se pondo, à esquerda');
  const texto = sc => { const s = de(sc); return s ? `${Math.round(s.tp)}º tempo · ${s.tp >= 9.5 ? 'A manhã vem chegando' : s.tp > 2.5 && s.tp < 3.5 ? 'Meio-dia' : NOME[sc.tone]} · ${s.lua ? 'a lua' : 'o sol'} ${ONDE(s.u)}` : 'Sem sol nesta cena'; };
  // a sombra dos tokens na luz do sol (ou da lua), para o lado contrário a ele
  function sombras(c, sc, toks, naVista, abrigado) {
    const s = de(sc); if (!s) return; const w = (sc.weather && sc.weather.k) || '', nublado = /chuva|tempest|neblina|nevasc|granizo|nevoa/i.test(w) ? 0.45 : 1; c.save(); c.fillStyle = '#0a0c14'; c.globalAlpha = (s.lua ? 0.2 : 0.24 + 0.1 * (1 - s.alt)) * nublado;
    for (const t of toks) { const d = t.prop && Props.P[t.prop]; if (d && (d.chao || d.g === 'chao' || d.plano || d.marca)) continue; const [x, y, R] = tokC(t, sc); if (!naVista(x, y, R * 5) || (abrigado && abrigado(x, y))) continue; const L = R * s.comp; c.save(); c.translate(x + s.dx * (R * 0.25 + L * 0.7), y + s.dy * (R * 0.25 + L * 0.7)); c.rotate(s.ang); c.beginPath(); c.ellipse(0, 0, R * 0.55 + L * 0.7, R * 0.72, 0, 0, TAU); c.fill(); c.restore(); }
    c.restore();
  }
  return { de, tempo, horaDo, vaiPara, texto, sombras };
})();
