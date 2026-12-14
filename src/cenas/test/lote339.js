// (lote 339) No jogador, a tela do confronto fecha quando o mestre termina o dano (o sinal "fim" chegava com o id trocado
// pela mesa e a tela ficava parada). Um sinal velho do mesmo confronto não a reabre.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 4 * sc.cell, 6 * sc.cell, { name: 'Dain', color: '#4fb8e0' }), b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Mago estranho', color: '#c0504d' });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return [a.id, b.id];
  });
  const virouJogador = await ev(() => { __tc.App.viewer = 'pl_d'; return __tc.App.viewer === 'pl_d'; });
  chk(virouJogador, 'o teste faz de conta que é o jogador');
  const c = await ev(ids => ({ id: 'cf_x', cena: __tc.Store.scene().id, de: ids[0], alvo: ids[1], arma: { nome: 'Revólver', an: 'bala' }, a: { nome: 'Dain', tok: ids[0], rot: 'Destreza', valor: 47, fixa: 35, quem: 'gm' }, b: { nome: 'Mago estranho', tok: ids[1], rot: 'Valor', valor: 32, fixa: 32, quem: 'gm' }, ra: { total: 43, d: 8, die: 12, fixa: 35 }, rb: { total: 32, d: 0, die: 0, fixa: 32 }, fim: 'acertou' }), ids);
  // o sinal como a mesa entrega: o "id" é o do sinal
  await ev(c => __tc.Ataque.chegou({ id: 'aq_1', k: 'atq', s: 'conf', c }), c); await w(3500);
  chk(await page.locator('.atq-conf').count() === 1 && /Acertou/.test(await page.locator('.atq-conf').innerText()), 'a tela abre no jogador, com o Acertou');
  await ev(() => __tc.Ataque.chegou({ id: 'aq_2', k: 'atq', s: 'fim', cf: 'cf_x' })); await w(200);
  chk(await page.locator('.atq-conf').count() === 0, 'o fim do mestre fecha a tela');
  await ev(c => __tc.Ataque.chegou({ id: 'aq_1', k: 'atq', s: 'conf', c }), c); await w(300);
  chk(await page.locator('.atq-conf').count() === 0, 'o sinal velho do mesmo confronto não reabre');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
