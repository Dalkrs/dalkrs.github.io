// (lote 249) Ao criar um token, o painel já pergunta o lado (Aliado, Inimigo, Neutro) no alto; e o objeto parado vira
// imagem guardada (o desenho fica igual).
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const id = await ev(() => { const { Store, newToken, UI } = __tc, sc = Store.scene(); const k = newToken(sc, sc.cell * 4, sc.cell * 4, { name: 'Novo' }); Store.tx('C', () => Store.add('tokens', k)); __tc.setSel ? __tc.setSel([{ c: 'tokens', id: k.id }]) : null; return k.id; });
  await ev(id => { const { Tools } = __tc; if (__tc.App) __tc.App.sel = [{ c: 'tokens', id }]; __tc.UI.refresh && __tc.UI.refresh(); }, id); await w(400);
  const row = page.locator('.tk-lado');
  chk(await row.count() === 1 && /Aliado/.test(await row.innerText()) && /Inimigo/.test(await row.innerText()) && /Neutro/.test(await row.innerText()), 'o painel do token novo mostra o Lado no alto');
  chk(await page.locator('.tk-lado.novo').count() === 1, 'em destaque enquanto ninguém escolheu');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l249-lado.png' });
  await row.locator('button', { hasText: /^Aliado$/ }).click(); await w(200);
  chk((await ev(id => __tc.Store.get('tokens', id).lado, id)) === 'Aliado', 'escolher Aliado grava no token');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
