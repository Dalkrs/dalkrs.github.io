// (lote 245) O pedido do jogador para usar uma habilidade do editor (ed:…) chega ao mestre: grande, no meio da tela,
// com Aceitar e Recusar. Antes, o mestre não achava o que ela faz (procurava só nas árvores) e o pedido sumia.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const id = await ev(() => {
    const { Store, newToken, Fichas } = __tc, sc = Store.scene();
    if (!Store.S.players.some(p => p.id === 'pl_d')) Store.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' });
    Fichas.habilidades = c => (c === 'c1' ? [{ id: 'et0', nome: 'Reflexo das Sombras', tipo: 'Ativo', sp: { m: 'si', inv: { n: 1, t: 8, clone: true } } }] : []);
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain', char: 'c1', owner: 'pl_d' });
    Store.tx('Criar', () => Store.add('tokens', a));
    return a.id;
  });
  const n0 = await ev(() => __tc.Store.scene().tokens.length);
  const okPed = await ev(id => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:et0', nome: 'Reflexo das Sombras', grau: 1, texto: 'Um clone de sombras.', cor: '#8a6fd1' }, alvos: [] }, __tc.Store.scene()), id);
  await w(300);
  const g = page.locator('.pedg');
  chk(okPed && await g.count() === 1 && /Dain \(Dalmo\) pede para usar/i.test(await g.innerText()) && /Reflexo das Sombras/.test(await g.locator('.pedg-n').innerText()), 'o pedido aparece grande para o mestre');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l245-pedido.png' });
  await g.locator('.pedg-sim').click(); await w(400);
  chk(await g.count() === 0 && (await ev(() => __tc.Store.scene().tokens.length)) === n0 + 1, 'Aceitar: o clone entra no mapa');
  // sem nada no mapa (ou que o mestre não acha): o pedido chega mesmo assim, só para decidir à mão
  await ev(id => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:xx', nome: 'Grito Antigo', grau: 1, texto: 'grita' }, alvos: [] }, __tc.Store.scene()), id); await w(300);
  chk(await g.count() === 1 && /Grito Antigo/.test(await g.innerText()), 'o pedido sem o que fazer no mapa também aparece');
  await page.keyboard.press('Escape'); await w(200);
  chk(await g.count() === 0, 'Esc recusa');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
