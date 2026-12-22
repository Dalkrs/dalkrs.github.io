// lote 408: as arenas em pixel com o chão do tipo (abismo, lava, gelo, água, rocha em volta), as três novas (ilhas,
// plataformas suspensas, espaço) e a sala do chefe do último nível em pixel
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  const r = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'arena'), out = {};
    for (const tipo of ['coliseu', 'ponte', 'fosso', 'lago', 'fantasma', 'trono', 'ilhas', 'suspensa', 'espaco']) {
      const p = L.gerar(Object.assign(L.padrao(), { tipo }), { seed: 3, estilo: 'comum' }); const sc = await L.criar(p, 'x', { pixel: true });
      const ch = sc.px ? T.PixelMapa.decodar(sc.px) : [], c = {}; for (const v of ch) { const k = String.fromCharCode(v); c[k] = (c[k] || 0) + 1; }
      out[tipo] = { px: !!sc.px, c, ceu: sc.px && sc.px.ceu, sub: sc.px && sc.px.sub, tap: sc.px && sc.px.o.some(o => o[0] === 'G') };
    }
    out.novas = ['ilhas', 'suspensa', 'espaco'].every(k => T.Masmorra.ARENAS.some(a => a[0] === k) && T.Masmorra.FASES_ARENA[k]);
    return out;
  });
  const tem = (k, m, n) => (r[k].c[m] || 0) > (n || 50);
  const ck = [['coliseu areia + arquibancada', tem('coliseu', 'A') && tem('coliseu', 'P')], ['ponte com abismo', tem('ponte', 'V')], ['fosso com lava', tem('fosso', 'L')], ['lago com gelo', tem('lago', 'I')],
    ['navio na água', tem('fantasma', 'a')], ['trono com mármore, rocha e tapete', tem('trono', 'D') && tem('trono', 'K') && r.trono.tap], ['ilhas: grama, céu e passarela', tem('ilhas', 'g') && tem('ilhas', 'V') && tem('ilhas', 'w', 5) && r.ilhas.ceu === 'aberto'],
    ['suspensa: pedra sobre o vazio', tem('suspensa', 'P') && tem('suspensa', 'V')], ['espaço: metal, asteroides, estrelas', tem('espaco', 'O') && tem('espaco', 'x') && r.espaco.ceu === 'espaco'], ['as três novas na lista', r.novas],
    ['arenas a céu aberto sem o clima de masmorra', !r.ilhas.sub && !r.coliseu.sub]];
  for (const [n, v] of ck) { if (v) ok++; else falha(n + ' ' + JSON.stringify(r)); }
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
