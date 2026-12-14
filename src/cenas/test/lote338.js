// (lote 338) O confronto com a fixa dos dois lados: a janela do mestre mostra "Fixando" para quem ataca e para o alvo
// (o jogador: a fixa da ficha dele); o dado sai com a fixa (1d(valor − fixa) + fixa), também quando o jogador rola depois.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 4 * sc.cell, 6 * sc.cell, { name: 'Dain', color: '#4fb8e0' });
    const b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Bandido', color: '#c0504d' });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return [a.id, b.id];
  });
  const abrirPrep = async () => { await ev(ids => __tc.Ataque._preparar({ de: ids[0], alvo: ids[1], arma: { id: 'g-espada', nome: 'Golpe de espada', an: 'corte', atr: 'FOR' } }, null), ids); await w(250); };
  await abrirPrep();
  chk(await page.locator('#atq-p-fa').count() === 1 && await page.locator('#atq-p-fb').count() === 1, 'a janela tem a fixa de quem ataca e a do alvo');
  await page.fill('#atq-p-va', '30'); await page.fill('#atq-p-fa', '20');
  await page.fill('#atq-p-vb', '25'); await page.fill('#atq-p-fb', '10');
  await page.locator('.modal .btn.primary', { hasText: 'Abrir o confronto' }).click(); await w(300);
  const C = await ev(() => { const C = __tc.Ataque._C(); return { a: C.a, b: C.b }; });
  chk(C.a.fixa === 20 && C.b.fixa === 10, 'os dois lados levam a fixa: ' + JSON.stringify([C.a.fixa, C.b.fixa]));
  chk(/1d10 \+ 20/.test(await page.locator('.atq-conf').innerText()) && /1d15 \+ 10/.test(await page.locator('.atq-conf').innerText()), 'a tela mostra o dado com a fixa');
  await ev(() => { __tc.Ataque.rolarLado('a'); __tc.Ataque.rolarLado('b'); }); await w(200);
  const r = await ev(() => { const C = __tc.Ataque._C(); return [C.ra, C.rb]; });
  chk(r[0].fixa === 20 && r[0].die === 10 && r[0].total >= 21 && r[0].total <= 30, 'o dado de quem ataca: 1d10 + 20 = ' + r[0].total);
  chk(r[1].fixa === 10 && r[1].die === 15 && r[1].total >= 11 && r[1].total <= 25, 'o dado do alvo: 1d15 + 10 = ' + r[1].total);
  await ev(() => { try { __tc.Ataque.decidirEmpate('errou'); } catch (e) {} }); await w(3200);
  await ev(() => { const x = document.querySelector('#atq-cancelar'); if (x) x.click(); document.querySelectorAll('.modal .btn').forEach(b => { if (/Cancelar/.test(b.textContent)) b.click(); }); }); await w(300);
  // lembrada para o próximo confronto
  await abrirPrep();
  chk(await page.inputValue('#atq-p-fa') === '20' && await page.inputValue('#atq-p-fb') === '10', 'a fixa fica lembrada no token');
  // o lado do jogador: a fixa vale quando ele rola depois
  await ev(ids => { const S = __tc.Store; if (!S.S.players.some(p => p.id === 'pl_d')) S.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' }); S.tx('x', () => S.upd('tokens', ids[0], { owner: 'pl_d' })); }, ids);
  await page.fill('#atq-p-va', '40'); await page.fill('#atq-p-fa', '35');
  await page.locator('.modal .btn.primary', { hasText: 'Abrir o confronto' }).click(); await w(300);
  await ev(() => { const C = __tc.Ataque._C(); __tc.Ataque.pedidoDe('pl_d', { t: 'atqRolar', id: C.id, lado: 'a' }, __tc.Store.scene()); }); await w(200);
  const ra = await ev(() => __tc.Ataque._C().ra);
  chk(ra && ra.fixa === 35 && ra.die === 5, 'o jogador rola o lado dele com a fixa: ' + JSON.stringify(ra));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
