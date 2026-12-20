// Lote 387b: Continuar o mapa — a estrada de terra entre paredes de rocha (o mapa do Bruno) continua no pedaço novo.
const { open } = require('./lib');
const FIX = require('./fix387-estrada.json');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async FIX => {
    const T = __tc, G = T.Gerador, P = T.PixelMapa, S = T.Store;
    const sc = S.scene();
    const ch = new Uint8Array(FIX.s.length); for (let i = 0; i < ch.length; i++) ch[i] = FIX.s.charCodeAt(i);
    sc.cols = 32; sc.rows = 24; sc.px = { W: 32, H: 24, q: 2, v: 1, c: P.encodar(ch), o: FIX.o.map(o => { const c = o.slice(); c[2] -= 19; return c; }) };
    const antes = sc.rows;
    await G.continuar(sc, 'n');
    const px = sc.px, W = px.W * 2, H = px.H * 2, c2 = P.decodar(px), nov = (sc.rows - antes) * 2;
    const linha = y => { let s = ''; for (let x = 0; x < W; x++) s += String.fromCharCode(c2[y * W + x]); return s; };
    const linhas = []; for (let y = 0; y < nov + 2; y++) linhas.push(linha(y));
    return { nov, linhas };
  }, FIX);
  console.log(r.linhas.map((l, i) => String(i).padStart(2) + ' ' + l).join('\n'));
  const perto = r.linhas[r.nov - 1], meio = r.linhas[Math.floor(r.nov / 2)];
  ok(/k t{3,}/.test(perto.replace(/t+/, m => ' ' + m)) || /kt{3,}k?/.test(perto), 'logo acima da emenda a estrada de terra continua, com a rocha do lado: ' + perto);
  ok(/t{3,}/.test(meio), 'e segue pelo pedaço novo: ' + meio);
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
