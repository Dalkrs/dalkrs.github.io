// Lote 398: o Continuar o mapa não troca o cenário — a cabana (ou a torre, o moinho) sozinha numa Região livre deixa o
// chão e as árvores da natureza; e o pedaço novo tem a fundura fixa (Pequeno 12, Médio 16, Grande 24).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  for (const soz of ['casa', 'torre']) {
    const r = await page.evaluate(async soz => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'regiao');
      const st = Object.assign(L.padrao(), { bioma: 'montanha', W: 40, H: 16, agua: 'nenhuma', caminho: 'nenhum', sozinha: soz, pontos: [] });
      const p = L.gerar(st, { seed: 1234, estilo: 'comum' });
      const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', relevo: true, o: st });
      const ch = T.PixelMapa.decodar(sc.px); let G = 0, rua = 0; for (const v of ch) { if (v === 71) G++; if (v === 114 || v === 112) rua++; }
      return { G: G / ch.length, rua: rua / ch.length, arv: sc.px.o.filter(o => o[0] === 'T').length };
    }, soz);
    ok(r.G > 0.6 && r.rua < 0.05 && r.arv > 5, 'com ' + soz + ', o chão continua de montanha e com árvores: ' + JSON.stringify(r));
  }
  const tam = await page.evaluate(async () => {
    const T = __tc, P = T.PixelMapa, sc = T.Store.scene(); sc.cols = 60; sc.rows = 30; sc.px = { W: 60, H: 30, q: 2, v: 1, c: 'G3600', o: [] };
    const out = {}; for (const k of ['p', 'm', 'g']) { const cp = await T.Gerador.preparar(sc, 'n', { tam: k, seed: 5 }); out[k] = cp ? cp.rows - 30 : null; } return out;
  });
  ok(tam.p === 12 && tam.m === 16 && tam.g === 24, 'o pedaço novo tem a fundura fixa: ' + JSON.stringify(tam));
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
