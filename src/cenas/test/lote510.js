// O confronto com quem não tem o atributo guardado (a invocação sem Esquiva): o que a lista mostra é o que rola.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }), { page } = t; let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const ids = await page.evaluate(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; S.tx('limpa', () => { for (const k of sc.tokens.slice()) S.del('tokens', k.id); });
    const a = T.newToken(sc, c * 6, c * 6, { name: 'Cria', atr: { FOR: 30, DES: 20 } }), b = T.newToken(sc, c * 9, c * 6, { name: 'Colombina', atr: { FOR: 20, DES: 32, VIT: 10, CAN: 10, AGI: 36 } }); S.tx('a', () => { S.add('tokens', a); S.add('tokens', b); }); return [a.id, b.id]; });
  const abre = async (g, opt) => { await page.evaluate(([i, g, opt]) => { const T = __tc, S = T.Store; T.App.opt.atqContra = 'alvo'; if (opt) T.App.opt.atqAtrB = opt; else delete T.App.opt.atqAtrB; T.Ataque.disputar(S.get('tokens', i[0]), S.get('tokens', i[1]), { nome: 'Explosão de aura', atr: g }); }, [ids, g, opt]); await page.waitForTimeout(250); };
  const vai = async () => { await page.evaluate(() => [...document.querySelectorAll('.modal .btn.primary')].pop().click()); await page.waitForTimeout(300); const x = await page.evaluate(() => document.querySelector('.atq-conf')?.innerText || document.body.innerText); await page.evaluate(() => __tc.Ataque.fechar && __tc.Ataque.fechar()); return x; };
  await abre('FOR', ''); let v = await page.evaluate(() => [document.querySelector('#atq-p-b').value, document.querySelector('#atq-p-a').value]); ok(v[0] === 'AGI' && v[1] === 'FOR', 'sem Esquiva, vem a Agilidade: ' + v);
  let x = await vai(); ok(/Agilidade\D{0,12}36/.test(x) && !/Força\D{0,12}20/.test(x), 'rola a Agilidade 36, não a Força 20: ' + x.slice(0, 300).replace(/\n/g, ' '));
  await abre('AGI', 'PER'); v = await page.evaluate(() => [document.querySelector('#atq-p-b').value, document.querySelector('#atq-p-a').value]); ok(v[0] === 'AGI' && v[1] === 'FOR', 'quem ataca sem Agilidade mostra e usa a primeira: ' + v);
  await page.selectOption('#atq-p-b', 'DES'); x = await vai(); ok(/Destreza\D{0,12}32/.test(x), 'a escolha na mão vale'); ok(await page.evaluate(() => __tc.App.opt.atqAtrB) === 'DES', 'e fica lembrada');
  ok(!t.errs.length, 'sem erros: ' + t.errs.join('|')); console.log(fails ? fails + ' falhas de ' + n : 'tudo certo: ' + n); await (t.close ? t.close() : t.browser.close()); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
