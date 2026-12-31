// Lote 555: na Forja, a peça dá Vida, Mana ou outra barra (pelo nome), defesa contra um tipo e dano de elemento; soma em qualquer ficha, enquanto em uso.
const { start, checker } = require('./lib'), { ok, end } = checker(); const F = process.env.FOTOS;
(async () => {
  const t = await start(), d = await t.device({ name: 'forja', w: 1366, h: 768 }), P = d.page, erros = []; P.setDefaultTimeout(9000); P.on('pageerror', e => erros.push(e.message)); const w = ms => P.waitForTimeout(ms), E = (f, a) => P.evaluate(f, a);
  await P.goto(t.base + 'fichas/?debug', { waitUntil: 'load' }); await w(700);
  await E(() => { const b = personagemPadrao('Selene', 'Humana', 'C', 5); b.recursos = [{ id: 'h1', nome: 'HP', fml: '100' }, { id: 'm1', nome: 'Mana', fml: '20', comeca: '4' }]; b.poderes = [{ id: 'fr', nome: 'Fúria', max: 5, atual: 0 }]; b.itens = [{ id: 'vel', nome: 'Anel velho', tipo: 'acessorio', peca: 'acessorio', faixa: 1, equipado: true, bonus: { CAN: 1 }, rec: { h1: 7 } }]; const c = personagemPadrao('Kairo', 'Anão', 'C', 12); c.recursos = [{ id: 'zz9', nome: 'hp', fml: '50' }]; c.itens = []; S.personagens = [b, c]; S.sel = b.id; save(); render(); }); await w(300);
  await P.goto(t.base + 'fichas/?arsenal&debug', { waitUntil: 'load' }); await w(700);
  const max = () => E(() => S.personagens.map(p => TC.rules.calcular(p).recursos.map(r => r.max)).concat([TC.rules.especiais(S.personagens[0], {}).map(x => x.max)]));
  ok(JSON.stringify(await max()) === '[[107,20],[50],[5]]', 'o item antigo continua somando', JSON.stringify(await max()));
  await P.locator('[data-arforja="pc"]').click(); await P.locator('[data-fj="peca"][data-v="armadura"]').click(); await P.locator('[data-fa]').click();
  const hp = P.locator('[data-fjx="barra"][data-k="HP"]'), mana = P.locator('[data-fjx="barra"][data-k="Mana"]'); ok(await hp.isVisible() && await mana.isVisible(), 'HP e Mana aparecem sem procurar'); const luz = await P.locator('.fj-luz').innerText();
  await hp.fill('30'); await P.locator('[data-fjxm="barra"][data-k="Mana"][data-d="1"]').click(); await P.locator('[data-fjxm="barra"][data-k="Mana"][data-d="1"]').click(); ok(await hp.inputValue() === '30' && await mana.inputValue() === '2', 'digitar e os botões + e −'); ok(await P.locator('.fj-luz').innerText() === luz, 'a régua não muda');
  await P.locator('[data-fjxn]').selectOption('barra:Fúria'); await P.locator('[data-fjx="barra"][data-k="Fúria"]').fill('3'); await P.locator('[data-fjxn]').selectOption('def:' + await E(() => TC.rules.DEFESAS_ESP[0].k)); await P.locator('[data-fjx="def"]').first().fill('4'); await P.locator('[data-fjxn]').selectOption('dano:FOGO'); await P.locator('[data-fjx="dano"]').first().fill('5'); await w(150);
  const l = await P.locator('.fj-lado').innerText(); ok(/\+30\s*HP/.test(l) && /\+2\s*Mana/.test(l) && /\+3\s*Fúria/.test(l) && /Def\./.test(l) && /\+5/.test(l), 'o cartão do lado mostra tudo', l.replace(/\n/g, ' ')); if (F) await P.screenshot({ path: F + '/forja-barras.png' });
  await P.locator('[data-fjp="4"]').click(); await P.locator('[data-fjnome]').fill('Peitoral Vivo'); await P.locator('[data-fa]').click(); await w(300);
  ok(JSON.stringify(await max()) === '[[137,22],[50],[8]]', 'em uso: a Vida, a Mana e a barra especial sobem', JSON.stringify(await max()));
  await P.locator('[data-arpes]').nth(1).click(); await P.locator('.ar-mod [data-ardar]').first().click(); await w(250); ok((await max())[1][0] === 80, 'o mesmo modelo serve em outra ficha (o id da barra é outro)', JSON.stringify(await max()));
  // mudar o modelo muda quem o segue
  await P.locator('[data-arver]').first().click(); await P.locator('[data-ve]').click(); await P.locator('[data-fjp="2"]').click(); ok(await hp.inputValue() === '30', 'reabre com o que tinha'); await hp.fill('10'); await P.locator('[data-fg]').click(); await w(300); const m2 = await max(); ok(m2[0][0] === 117 && m2[1][0] === 60, 'mudou o modelo: muda nas duas', JSON.stringify(m2));
  ok(await E(() => { const it = S.personagens[1].itens[0], a = TC.arsenal.estado(it); return a === 'segue' && TC.arsenal.estado(Object.assign({}, it, { barra: { HP: 99 } })) === 'reforjada'; }), 'mexer na Vida à mão conta como Reforjada');
  // o item antigo, com a barra pelo id, abre na Forja com o número dele e não perde nada
  await P.locator('[data-arpes]').first().click(); await P.locator('[data-arit="vel"] [data-ared]').click(); await P.locator('[data-fjp="2"]').click(); ok(await hp.inputValue() === '7', 'o anel antigo mostra os 7 de HP'); await P.locator('[data-fg]').click(); await w(250); ok((await max())[0][0] === 117, 'e guardar não muda a conta', JSON.stringify(await max()));
  // tirar de uso
  await E(() => { S.personagens[0].itens.forEach(i => { i.equipado = false; }); }); ok(JSON.stringify((await max())[0]) === '[100,20]', 'fora de uso, nada soma');
  await P.goto(t.base + 'fichas/?debug', { waitUntil: 'load' }); await w(600); ok(!erros.length, 'sem erros', erros.join(' | ')); end(); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
