// Bateria do lote 422 (as Cenas): as escadas com lógica (na rua que cruza o desnível, da largura da rua, no sentido
// dela, nunca debaixo de casa ou da muralha; o lado alto marcado; a porta dos prédios altos; a rampa na terra) e o
// corredor da masmorra com o chão inteiro (o muro e a face na rocha).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const cria = (lug, op, seed, alt) => page.evaluate(async ([lug, op, seed, alt]) => {
    const T = __tc; T.App.opt.genAlturas = alt || 'auto'; const L = T.Gerador.LUGARES.find(l => l.id === lug), st = Object.assign(L.padrao(), op), p = L.gerar(st, { seed, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id); await new Promise(r => setTimeout(r, 300));
    const E = sc.px.o.filter(o => o[0] === 'E'), casas = sc.px.o.filter(o => o[0] === 'b');
    const sob = E.filter(e => e[6] !== 'fixa' && casas.some(c => (e[1] + e[3]) / 2 > c[1] + 0.2 && (e[1] + e[3]) / 2 < c[3] - 0.2 && (e[2] + e[4]) / 2 > c[2] + 0.2 && (e[2] + e[4]) / 2 < c[4] - 0.2)).length;
    return { n: E.length, soltas: E.filter(e => e[6] !== 'fixa').length, lado: E.every(e => 'nsol'.includes(e[7] || 'x') || e[6] === 'fixa'), sob, fixas: E.filter(e => e[6] === 'fixa' && e[7]).length, rampas: E.filter(e => e[6] === 'rampa').length, arrimo: !!sc.px.arrimo, muros: !!sc.px.muros };
  }, [lug, op, seed, alt]);
  const c = await cria('cidade', { tamanho: 'grande' }, 7, 'medio');
  console.log('cidade', JSON.stringify(c));
  ok(c.soltas > 0 && c.lado, 'a cidade tem escadas nas ruas, cada uma com o lado alto marcado');
  ok(c.sob === 0, 'nenhuma escada debaixo de prédio');
  ok(c.fixas >= 2, 'a escada na porta dos prédios altos (templo, casa do senhor, quartel)');
  ok(c.arrimo && !c.muros, 'os terraços usam o muro de arrimo, não as paredes grossas');
  const m = await cria('masmorra', { tipo: 'pedra', variantes: ['escadinhas', 'curvas', 'cavernas', 'formas'] }, 9);
  console.log('masmorra', JSON.stringify(m));
  ok(m.soltas > 0 && m.lado, 'a masmorra tem as escadas das escadinhas, com o lado alto');
  const e = await cria('encontro', {}, 5, 'forte');
  ok(e.n > 0 && e.lado, 'no relevo natural, a escada (ou rampa) onde o caminho cruza o desnível');
  // o desenho: a escada com profundidade desenha sem erro, nos quatro sentidos
  ok(await page.evaluate(() => { const T = __tc, o = []; for (const [d, a] of [['h', 'n'], ['h', 's'], ['v', 'o'], ['v', 'l']]) o.push(['E', 2, 2, 4, 3.4, d, 'escada', a], ['E', 6, 2, 7.4, 4, d, 'rampa', a]); const px = { v: 1, q: 2, W: 10, H: 8, c: T.PixelMapa.encodar(new Uint8Array(20 * 16).fill(114)), o, n: 1 }; return !!T.PixelMapa.desenhar(px); }), 'o desenho novo da escada e da rampa');
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
