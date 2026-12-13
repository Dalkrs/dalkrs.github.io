// (lote 326) O mapa que continua herda o chão: o pedaço novo é do mesmo bioma da borda (o pântano continua pântano); com
// outro bioma escolhido, o chão de antes entra no pedaço novo e some aos poucos.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const F = process.env.FOTOS;
  const r = await page.evaluate(async () => {
    const T = __tc, G = T.Gerador, L = G.LUGARES.find(l => l.id === 'regiao');
    const mk = async bio => { const st = Object.assign(L.padrao(), { bioma: bio, W: 30, H: 24, mistura: 'pouca' }); const p = L.gerar(st, { seed: 11, estilo: 'comum' }); return L.criar(p, 'C ' + bio, { pixel: true, hora: 'dia', o: st }); };
    const conta = (sc, x0, x1) => { const px = sc.px, q = px.q || 2, W = px.W * q, H = px.H * q, ch = T.PixelMapa.decodar(px), c = {}; for (let y = 0; y < H; y++) for (let x = x0 * q; x < x1 * q; x++) { const s = String.fromCharCode(ch[y * W + x]); c[s] = (c[s] || 0) + 1; } return c; };
    const out = {};
    const a = await mk('pantano'); T.UI.switchScene(a.id);
    out.detA = G.biomaDaBorda(a, 'l');
    const c0 = a.cols; await G.continuar(a, 'l');
    out.novoA = conta(a, c0, a.cols);
    const b = await mk('enxofre'); T.UI.switchScene(b.id);
    out.detB = G.biomaDaBorda(b, 'l');
    const c1 = b.cols; await G.continuar(b, 'l', 'campo');
    const w = b.cols - c1;
    out.pertoB = conta(b, c1, c1 + Math.round(w * 0.2)); out.longeB = conta(b, b.cols - Math.round(w * 0.3), b.cols);
    T.Render.fit(); T.Render.request();
    return out;
  });
  console.log(JSON.stringify(r));
  ok(r.detA.id === 'pantano', 'o mapa de pântano é lido como pântano: ' + r.detA.id);
  ok((r.novoA.b || 0) > (r.novoA.g || 0), 'o pedaço novo do pântano é brejo, não grama verde');
  ok(r.detB.id === 'enxofre', 'o Pântano Amarelo é lido como enxofre: ' + r.detB.id);
  ok((r.pertoB.y || 0) > (r.longeB.y || 0), 'mudando para campo: o enxofre entra perto da emenda e some longe dela');
  await page.waitForTimeout(700); if (F) await page.screenshot({ path: F + '/l326-transicao.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
