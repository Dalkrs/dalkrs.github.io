// (lote 325) O Pântano Amarelo (o enxofre: chão ocre, água amarela, bolhas e névoa) e o pântano de sempre mais pantanoso
// (o brejo: lodo com poças), na Região e no Encontro, em pixel.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const F = process.env.FOTOS;
  const gera = (lugar, st) => page.evaluate(async ([lugar, st]) => {
    const T = __tc, G = T.Gerador, L = G.LUGARES.find(l => l.id === lugar);
    const p = L.gerar(Object.assign(L.padrao(), st), { seed: 7, estilo: 'comum' }), sc = await L.criar(p, 'Teste ' + (st.bioma || st.terreno), { pixel: true, hora: 'dia', o: Object.assign(L.padrao(), st) });
    T.UI.switchScene(sc.id); T.Render.fit(); T.Render.request();
    const ch = T.PixelMapa.decodar(sc.px), conta = {}; for (const v of ch) { const c = String.fromCharCode(v); conta[c] = (conta[c] || 0) + 1; }
    const cv = T.PixelMapa.canvasDe(sc), f = cv && cv._fx;
    return { nome: sc.name, conta, bio: sc.px.bio || null, agua: f ? [0, 1, 2, 3].map(k => { let n = 0; for (let i = 2; i < f.agua.length; i += 3) if (f.agua[i] === k) n++; return n; }) : null, bolhas: f && f.bolhas ? f.bolhas.length : 0, nevoa: f && f.nevoaY ? f.nevoaY.length : 0 };
  }, [lugar, st]);
  const r1 = await gera('regiao', { bioma: 'enxofre', W: 40, H: 30, agua: 'lago' });
  console.log(JSON.stringify(r1));
  ok((r1.conta.y || 0) > (r1.conta.g || 0), 'região do Pântano Amarelo: o chão é lodo de enxofre');
  ok(r1.bolhas > 0 && r1.nevoa > 0, 'tem bolhas e névoa amarela');
  ok(!r1.agua || r1.agua[2] >= r1.agua[0], 'a água perto do enxofre é amarela: ' + JSON.stringify(r1.agua));
  await page.waitForTimeout(600); if (F) await page.screenshot({ path: F + '/l325-regiao-enxofre.png' });
  const r2 = await gera('regiao', { bioma: 'pantano', W: 40, H: 30, agua: 'lago' });
  console.log(JSON.stringify(r2));
  ok((r2.conta.b || 0) > (r2.conta.l || 0) && (r2.conta.b || 0) > 0, 'região do pântano: o chão é brejo (não mais a lama marrom)');
  await page.waitForTimeout(600); if (F) await page.screenshot({ path: F + '/l325-regiao-pantano.png' });
  const r3 = await gera('encontro', { terreno: 'enxofre', situacao: 'ilhas' });
  console.log(JSON.stringify(r3));
  ok((r3.conta.y || 0) > 0, 'encontro no Pântano Amarelo: tem lodo de enxofre');
  await page.waitForTimeout(600); if (F) await page.screenshot({ path: F + '/l325-encontro-enxofre.png' });
  const r4 = await gera('encontro', { terreno: 'pantano', situacao: 'palafita' });
  console.log(JSON.stringify(r4));
  ok((r4.conta.b || 0) > 0, 'encontro no pântano: tem brejo');
  await page.waitForTimeout(600); if (F) await page.screenshot({ path: F + '/l325-encontro-pantano.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
