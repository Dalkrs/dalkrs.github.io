// Veículos (lote 233), sem mesa: criar uma nave, as barras, o gasto, pintar a planta, os cômodos e o diário.
const { start, checker } = require('./lib');
const { ok, end } = checker();
(async () => {
  const t = await start();
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const { page: P } = await t.device({ name: 'veic', w: 1366, h: 768 });
  const w = ms => P.waitForTimeout(ms), S0 = fn => P.evaluate(fn);
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const ls = () => S0(() => JSON.parse(localStorage.getItem('tc:veiculos') || '[]'));
  await P.goto(t.base + 'veiculos/?debug', { waitUntil: 'load' }); await w(800);

  await passo('criar', async () => {
    ok(/Nenhum veículo ainda/.test(await P.locator('#lista').innerText()), 'vazio: o convite para criar');
    await P.locator('#btNave').click(); await w(300);
    ok(await P.locator('dialog[open] .ajustes').count() === 1, '"+ Nave" cria e abre os ajustes');
    await P.locator('[data-a="nome"]').fill('Andorinha');
    await P.locator('[data-ok]').click(); await w(900);
    const l = await ls();
    ok(l.length === 1 && l[0].nome === 'Andorinha' && l[0].tipo === 'nave' && l[0].barras.map(b => b.nome).join() === 'Combustível,Casco' && l[0].ter.mo === 5, 'a nave: Combustível e Casco, voa sobre a montanha (custo 5)');
    ok(/NAVE/.test(await P.locator('.hud').innerText()) && /VEL 9/.test(await P.locator('.hud').innerText()) && /GASTO OFF/.test(await P.locator('.hud').innerText()), 'o painel: NAVE, VEL 9, GASTO OFF');
    await foto('l233-nave');
  });

  await passo('as barras e o gasto', async () => {
    await P.locator('[data-mexe="comb"][data-d="-10"]').click(); await P.locator('[data-mexe="comb"][data-d="-10"]').click(); await w(900);
    ok((await ls())[0].barras[0].val === 80, '−10 duas vezes: 80 de combustível');
    ok(await P.locator('.hud-barra.grande[data-barra="comb"] .blocos i.on').count() === 16, 'a barra em blocos: 16 de 20');
    await P.locator('[data-gasto]').click(); await w(300);
    ok((await ls())[0].gasta === true && /GASTO ON · −10\/dia/.test(await P.locator('.hud').innerText()), '"Ligar gasto": GASTO ON, −10 por dia');
    const g = await S0(() => __veic.V.gastar(__veic.pegar(__veic.veiculos()[0].id), 0.5).v.barras[0].val);
    ok(g === 75, 'meio dia de viagem gasta 5 (80 → 75)');
  });

  await passo('a planta', async () => {
    await P.locator('[data-ferr="motor"]').click(); await w(150);
    const c = P.locator('.cel[data-x="5"][data-y="2"]'); await c.click(); await w(900);
    ok((await ls())[0].cel['5,2'] === 'motor', 'pintar um quadradinho de Motor');
    await P.locator('[data-tam="w+"]').click(); await w(900);
    ok((await ls())[0].w === 17, '▶ aumenta a largura');
  });

  await passo('os cômodos e o diário', async () => {
    await P.locator('[data-aba="comodos"]').click(); await w(150);
    ok(await P.locator('[data-com]').count() === 2, 'a nave vem com Cabine e Porão');
    await P.locator('[data-com] [data-comnota]').first().fill('O painel pisca quando o combustível acaba.'); await w(1200);
    ok((await ls())[0].comodos[0].nota === 'O painel pisca quando o combustível acaba.', 'a anotação do cômodo grava');
    await P.locator('[data-aba="diario"]').click(); await w(150);
    await P.locator('[data-dianovo]').fill('Decolamos de Pasto Bonito.'); await P.locator('[data-diaok]').click(); await w(400);
    ok((await ls())[0].dia[0].txt === 'Decolamos de Pasto Bonito.' && /Decolamos/.test(await P.locator('.dia').innerText()), 'o diário de bordo');
  });

  await passo('a carroça', async () => {
    await P.locator('#btCarroca').click(); await w(300); await P.locator('[data-ok]').click(); await w(900);
    const l = await ls(), c = l.find(x => x.tipo === 'carroca');
    ok(c && c.barras.map(b => b.nome).join() === 'Suprimentos,Estrutura' && c.ter.pa === 30, 'a carroça: Suprimentos e Estrutura, atola no pântano (30)');
    ok(await P.locator('.cart').count() === 2, 'dois cartões na lista');
    await foto('l233-carroca');
  });

  await passo('quem joga', async () => {
    await P.goto(t.base + 'veiculos/?debug&jogador', { waitUntil: 'load' }); await w(800);
    ok(await P.locator('#acoes').isHidden() && await P.locator('[data-mexe], [data-cfg], [data-ferr]').count() === 0, 'quem joga: sem criar, sem mexer nas barras, sem pintar');
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
