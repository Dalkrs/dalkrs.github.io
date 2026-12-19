// Lote 371: a rolagem geral com "Teste de dados" (cada dado é um teste: conta quantos passaram).
const { open } = require('./lib.js');
(async () => {
  const { page, close, errs } = await open({ w: 1366, h: 900 });
  let ok = 0, falhou = 0; const conf = (c, m) => { if (c) ok++; else { falhou++; console.log('FALHOU:', m); } };
  await page.addScriptTag({ path: require('path').join(__dirname, '../../../tc/dice.js') });      // (no site, a casca carrega os dados da mesa)
  await page.evaluate(() => { __tc.App.opt.gerAtr = 'PER'; __tc.Luta.rolagemGeral(); });
  await page.waitForTimeout(500);
  conf(!!(await page.$('#ger-a-teste')), 'o chip Teste de dados');
  conf(await page.evaluate(() => document.getElementById('ger-teste-campo').hidden), 'o campo do teste só aparece no teste');
  await page.click('#ger-a-teste'); await page.waitForTimeout(200);
  conf(!(await page.evaluate(() => document.getElementById('ger-teste-campo').hidden)), 'o campo aparece');
  conf(!(await page.$('#ger-fx-0')), 'sem a fixa no teste');
  await page.fill('#ger-teste', '4d20 > 10'); await page.waitForTimeout(100);
  await page.click('#ger-tudo'); await page.waitForTimeout(300);
  const t = await page.evaluate(() => [...document.querySelectorAll('[id^="ger-como-"]')].map(e => e.textContent));
  conf(t.length && t.every(x => /passa|passou/.test(x)), 'cada linha diz quantos passaram: ' + t.join(' | '));
  conf(/Quantos passaram/.test(await page.evaluate(() => document.getElementById('ger-resumo').textContent)), 'o resumo de quantos passaram');
  await page.evaluate(() => { [...document.querySelectorAll('[id^="ger-de-novo-"]')].forEach(b => b.click()); });
  await page.fill('#ger-teste', '4d20'); await page.click('#ger-tudo'); await page.waitForTimeout(300);
  conf(await page.evaluate(() => [...document.querySelectorAll('[id^="ger-como-"]')].every(e => /falta/.test(e.textContent))), 'teste sem alvo não rola');
  conf(!errs.some(e => /pageerror/.test(e)), 'sem erros: ' + errs.join(' | '));
  console.log(`lote371: ${ok} ok, ${falhou} falhou`); await close(); process.exit(falhou ? 1 : 0);
})();
