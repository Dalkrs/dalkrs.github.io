// (lote 317) A faixa de custo: a habilidade custa "de 2 a 8 de Mana". O pedido do jogador chega ao mestre com a
// barrinha (e o número) para escolher quanto custa; acima da Mana que o token tem fica bloqueado. Aceitar manda o valor
// ao jogador (que paga só aí); Recusar avisa (nada é pago). Com a faixa, o que o jogador faria sozinho (a invocação
// comum) vai para o mestre aplicar.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const id = await ev(() => {
    const { Store, newToken, Fichas, Nuvem } = __tc, sc = Store.scene();
    if (!Store.S.players.some(p => p.id === 'pl_d')) Store.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' });
    Fichas.habilidades = c => (c === 'c1' ? [{ id: 'mao', nome: 'Mão Mágica', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 2, ate: 8 }, desc: 'Uma mão de luz que pega coisas.', sp: { m: 'si', inv: { n: 1, t: 6 } } }] : []);
    window.__resp = []; Nuvem.custoHab = o => window.__resp.push(o);
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain', char: 'c1', owner: 'pl_d' });
    // (lote 386: a Mana já vem nas barras de começo) a Mana do token: 5 de 20
    a.bars = (a.bars || []).filter(b => b.n !== 'Mana').concat([{ n: 'Mana', v: 5, m: 20, c: '#5aa0ff', k: 'bar', on: true, vis: '' }]);
    Store.tx('Criar', () => Store.add('tokens', a));
    return a.id;
  });
  const n0 = await ev(() => __tc.Store.scene().tokens.length);
  const fx = { pid: 'p1', b: 'Mana', min: 2, max: 8 };
  await ev(([id, fx]) => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:mao', nome: 'Mão Mágica', grau: 1, texto: 'Uma mão de luz.' }, alvos: [], fx }, __tc.Store.scene()), [id, fx]);
  await w(300);
  const g = page.locator('.pedg');
  chk(await g.count() === 1 && await g.locator('.pedg-cr').count() === 1 && await g.locator('.pedg-cn').count() === 1, 'o pedido traz a barrinha e o número');
  chk(/De 2 a 8 de Mana/.test(await g.innerText()) && /tem só 5 de Mana/i.test(await g.innerText()), 'mostra a faixa e o que ele tem');
  chk(await g.locator('.pedg-cn').inputValue() === '4', 'começa no meio do que dá (4)');
  await g.locator('.pedg-cn').fill('7'); await g.locator('.pedg-cn').dispatchEvent('change'); await w(50);
  chk(await g.locator('.pedg-cn').inputValue() === '5' && await g.locator('.pedg-cr').inputValue() === '5', 'acima da Mana fica bloqueado (vai a 5)');
  await g.locator('.pedg-cr').fill('3'); await w(50);
  chk(await g.locator('.pedg-cn').inputValue() === '3', 'a barrinha mexe o número');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l317-faixa.png' });
  await g.locator('.pedg-sim').click(); await w(400);
  const r1 = await ev(() => window.__resp.slice());
  chk(r1.length === 1 && r1[0].ok === true && r1[0].v === 3 && r1[0].pid === 'p1' && r1[0].para === 'pl_d', 'Aceitar manda o custo escolhido ao jogador');
  chk((await ev(() => __tc.Store.scene().tokens.length)) === n0 + 1, 'a invocação (que o jogador faria sozinho) entra pelo mestre');
  // Recusar
  await ev(([id, fx]) => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:mao', nome: 'Mão Mágica', grau: 1, texto: 'x' }, alvos: [], fx: Object.assign({}, fx, { pid: 'p2' }) }, __tc.Store.scene()), [id, fx]);
  await w(300); await g.locator('.pedg-nao').click(); await w(200);
  const r2 = await ev(() => window.__resp.slice());
  chk(r2.length === 2 && r2[1].ok === false && r2[1].pid === 'p2', 'Recusar avisa o jogador');
  // sem Mana nem para o mínimo: Aceitar fica travado
  await ev(id => { const S = __tc.Store, tk = S.get('tokens', id); S.tx('x', () => S.upd('tokens', id, { bars: tk.bars.map(b => b.n === 'Mana' ? Object.assign({}, b, { v: 1 }) : b) })); }, id);
  await ev(([id, fx]) => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:mao', nome: 'Mão Mágica', grau: 1, texto: 'x' }, alvos: [], fx: Object.assign({}, fx, { pid: 'p3' }) }, __tc.Store.scene()), [id, fx]);
  await w(300);
  chk(await g.locator('.pedg-sim').isDisabled() && /não dá nem o mínimo/.test(await g.innerText()), 'sem o mínimo: Aceitar travado');
  await page.keyboard.press('Escape'); await w(200);
  // o editor: a habilidade com faixa diz "de 2 a 8" no texto
  const tx = await ev(() => { const H = window.TC && window.TC.habs; if (!H || !H.descAuto) return 'sem'; return H.descAuto({ nome: 'x', tipo: 'Ativo', custo: { b: 'Mana', v: 2, ate: 8 }, sp: { m: 'si' } }); });
  chk(tx === 'sem' || /de 2 a 8 de Mana/.test(tx), 'o texto automático fala da faixa');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
