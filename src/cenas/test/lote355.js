// (lote 355) A Disputa (tecla C) na tela nova do confronto, com o valor escrito à mão por cima da ficha.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms || 200);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const ids = await ev(() => { const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 4 * sc.cell, 6 * sc.cell, { name: 'Dain' }), b = newToken(sc, 9 * sc.cell, 6 * sc.cell, { name: 'Lobo' });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); }); return [a.id, b.id]; });
  await ev(ids => __tc.Luta.disputa(ids.map(id => __tc.Store.get('tokens', id))), ids); await w();
  ok(/Preparar a disputa/.test(await page.locator('.modal').innerText()), 'a tecla C (com dois tokens) prepara a disputa nova');
  await page.locator('.modal .modal-a button', { hasText: 'Abrir a disputa' }).click(); await w(300);
  ok(/Disputa · Dain × Lobo/.test(await page.locator('.atq-conf').innerText()), 'a tela nova abriu como Disputa');
  await page.locator('#atq-mv-b').fill('77'); await page.locator('#atq-mf-b').fill('77'); await page.locator('#atq-mv-ok-b').click(); await w(100);
  const S = await ev(() => __tc.Ataque._C().b);
  ok(S.valor === 77 && S.fixa === 77 && S.man === 1 && /Valor escrito 77/.test(await page.locator('.atq-conf').innerText()), 'o valor escrito à mão passa por cima');
  ok(await page.locator('#atq-mv-volta-b').count() === 1, 'tem "Voltar à ficha"');
  await page.locator('#atq-mv-a').fill('3'); await page.locator('#atq-mf-a').fill('3'); await page.locator('#atq-mv-ok-a').click(); await w(100);
  await ev(() => { __tc.Ataque.rolarLado('a'); __tc.Ataque.rolarLado('b'); }); await w(3600);
  { const tx = await page.locator('.atq-conf').innerText().catch(() => ''); ok(/Lobo venceu!/.test(tx), 'o veredito diz quem venceu: ' + tx.replace(/\s+/g, ' ').slice(0, 200)); }
  await w(2400);
  ok(await page.locator('.atq-conf').count() === 0 && await page.locator('.modal').count() === 0, 'a disputa fecha sozinha, sem a janela do dano');
  console.log((fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram') + (errs.length ? ' · ERROS: ' + errs.join(' | ') : ''));
  await t.close(); process.exit(fails ? 1 : 0);
})();
