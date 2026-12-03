// Bateria do lote 297 (as Cenas): a mansão com andares sai numa cena só, os andares lado a lado com a moldura (a divisão);
// a escada leva ao mesmo lugar no outro andar; só o térreo tem clima.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'mansao'), st = L.padrao();
    st.and = Object.assign({}, st.and || {}, { cima: 1, porao: 1 });
    const p = L.gerar(st, { seed: 4, estilo: 'comum' }), antes = T.Store.S.order.length;
    const sc = await L.criar(p, 'Mansão teste', { pixel: true, hora: 'noite', clima: 'chuva' });
    T.UI.switchScene(sc.id);
    const s2 = T.Store.S.scenes[sc.id], esc = s2.tokens.filter(k => k.prop === 'escada' || k.prop === 'alcapao');
    const bom = esc.filter(k => k.leva && Math.abs(k.leva.x - k.x) > s2.cell).length, cena = s2.tokens.filter(k => k.cena && T.Store.S.scenes[k.cena] === undefined).length;
    T.Render.fit(); T.Render.request(); await new Promise(r => setTimeout(r, 500));
    return { andares: p.andares.length, novas: T.Store.S.order.length - antes, nomes: (s2.andaresJ || []).map(a => a.nome + (a.teto ? '*' : '')), molduras: s2.shapes.filter(s => s.divisa).length, esc: esc.length, bom, cena, px: !!s2.px, cols: s2.cols };
  });
  console.log(JSON.stringify(r));
  ok(r.andares >= 2 && r.novas === 1, 'uma cena só');
  ok(r.nomes.length === r.andares + 1 && r.molduras === r.nomes.length, 'cada andar com a moldura e o nome');
  ok(r.nomes.filter(x => x.endsWith('*')).length === r.andares, 'só o térreo sem teto');
  ok(r.esc >= 2 && r.bom === r.esc && r.cena === 0, 'as escadas levam ao outro andar na mesma cena');
  ok(r.px, 'o chão em pixel');
  if (process.env.TC_SCRATCH) await page.screenshot({ path: process.env.TC_SCRATCH + '/l297.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
