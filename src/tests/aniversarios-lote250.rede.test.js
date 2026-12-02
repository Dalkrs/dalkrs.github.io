// Lote 250: os aniversários, numa mesa de verdade (banco local de ensaio), para o mestre: quando a data do mundo chega
// no dia, o aviso grande com o nome e a idade; 3 dias antes, o lembrete. Na primeira vez, o dia só fica anotado.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const w = ms => M.waitForTimeout(ms);
  const ate = async (fn, ms = 15000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await w(250); } };
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Aniv L250 ' + Date.now().toString(36);
  await criarMesaTela(M, nomeMesa, { semCodigo: false });
  let apagada = false;
  try {
    // o mundo (o dia 1 do mês 0: dia 0) e um NPC que faz aniversário no dia 12 do mês 0, nascido no ano -20
    const pcId = await M.evaluate(async () => {
      const D = TC.dados.col('documentos'), P = TC.dados.col('personagens');
      await D.pronta; await P.pronta;
      D.gravar('mundo:mapa:t250', { dados: { id: 't250', nome: 'Mundo', cal: { dia: 0, ano0: 1 } } });
      const id = 'pc' + Math.random().toString(36).slice(2, 8);
      P.gravar(id, { nome: 'Velho Tobias', ficha: { nome: 'Velho Tobias', aniv: { d: 12, m: 0, a: -20 } } });
      return id;
    });
    await w(2500);
    const muda = dia => M.evaluate(dia => TC.dados.col('documentos').gravar('mundo:mapa:t250', { dados: { id: 't250', nome: 'Mundo', cal: { dia, ano0: 1 } } }), dia);
    await M.evaluate(() => window.__aniv.conferir()); await w(1200);
    ok(await M.locator('.anivg, .anivl').count() === 0, 'na primeira vez, nada aparece (o dia só fica anotado)');
    await muda(8); // o dia 9: faltam 3
    ok(await ate(async () => (await M.locator('.anivl').count()) === 1), 'o lembrete 3 dias antes aparece');
    ok(/Velho Tobias/.test(await M.locator('.anivl').innerText()), 'com o nome: ' + (await M.locator('.anivl').innerText()).replace(/\n/g, ' | '));
    await muda(11); // o dia 12: hoje
    ok(await ate(async () => (await M.locator('.anivg').count()) === 1), 'no dia, o aviso grande aparece');
    const tx = await M.locator('.anivg').innerText();
    ok(/Velho Tobias/.test(tx) && /faz 21 anos/.test(tx) && /NPC/.test(tx), 'o nome, a idade e de quem é: ' + tx.replace(/\n/g, ' | '));
    if (process.env.TC_SCRATCH) await M.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l250-aniv.png' });
    await M.locator('.anivg-ok').click(); await w(500);
    ok(await M.locator('.anivg').count() === 0, 'Fechar tira o aviso');
    await muda(10); await w(800); await muda(11); await w(1500);
    ok(await M.locator('.anivg').count() === 0, 'o mesmo aniversário não aparece de novo no mesmo dia');
    await apagarMesaTela(M, nomeMesa); apagada = true;
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { /* */ } }
  }
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
