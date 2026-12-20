// Lote 386: no "Gerar um lugar", a coluna da direita rola sozinha (sem rolar a janela inteira).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const p = t.page;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  await p.evaluate(() => { __tc.Gerador.abrir('vila'); }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.ger-bl').forEach(d => { d.open = true; })); await p.waitForTimeout(200);
  const r = await p.evaluate(() => { const l = document.querySelector('.ger2 > .ger-lado'), b = l.getBoundingClientRect(); return { sh: l.scrollHeight, ch: l.clientHeight, ov: getComputedStyle(l).overflowY, fundo: b.bottom, vh: innerHeight }; });
  console.log(JSON.stringify(r));
  ok(r.ov === 'auto' && r.sh > r.ch && r.fundo <= r.vh, 'a coluna da direita tem rolagem própria e cabe na tela');
  await p.screenshot({ path: '/tmp/scr/l386.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
