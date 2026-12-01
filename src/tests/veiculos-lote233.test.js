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

  await passo('a planta (lote 234)', async () => {
    const an = async (i = 0) => (await ls())[0].andares[i];
    ok((await ls())[0].andares.length === 1 && Object.keys((await an()).obj).length > 5 && Object.keys((await an()).area).length > 10, 'a nave nasce com a planta pronta: objetos e as áreas da Cabine e do Porão');
    ok(await P.locator('.rot-com', { hasText: 'Cabine' }).count() === 1, 'o nome do cômodo no meio da área');
    await P.locator('[data-ferr="pincel"]').click(); await w(100); await P.locator('[data-tile="motor"]').click(); await w(100);
    await P.locator('.cel[data-x="5"][data-y="2"]').click(); await w(900);
    ok((await an()).cel['5,2'] === 'motor', 'o Pincel com Motor');
    await P.locator('[data-desfaz]').click(); await w(900);
    ok((await an()).cel['5,2'] === 'piso', '↶ desfaz');
    await P.locator('[data-refaz]').click(); await w(900);
    ok((await an()).cel['5,2'] === 'motor', '↷ refaz');
    await P.keyboard.press('Control+z'); await w(900);
    ok((await an()).cel['5,2'] === 'piso', 'e o Ctrl+Z');
    await P.locator('[data-tam="d+"]').click(); await w(900);
    ok((await an()).w === 17, 'o + da direita: mais uma coluna');
    await P.locator('[data-tam="e+"]').click(); await w(900);
    const a2 = await an();
    ok(a2.w === 18 && a2.cel['15,3'] === 'leme', 'o + da esquerda: mais uma coluna, e o desenho anda junto (o leme foi de 14 para 15)');
    // a sala: arrastar um retângulo
    await P.locator('[data-ferr="sala"]').click(); await w(150);
    await P.locator('[data-tam="b+"]').click(); await w(200); for (let i = 0; i < 4; i++) { await P.locator('[data-tam="b+"]').click(); await w(150); }
    const c1 = await P.locator('.cel[data-x="2"][data-y="8"]').boundingBox(), c2 = await P.locator('.cel[data-x="7"][data-y="12"]').boundingBox();
    await P.mouse.move(c1.x + 5, c1.y + 5); await P.mouse.down(); await P.mouse.move(c2.x + 5, c2.y + 5, { steps: 5 }); await P.mouse.up(); await w(900);
    const a3 = await an();
    ok(a3.h === 13 && a3.cel['2,8'] === 'parede' && a3.cel['7,12'] === 'parede' && a3.cel['4,10'] === 'piso', 'a Sala: parede em volta e piso dentro');
    // o objeto, o balde e o cômodo
    await P.locator('[data-ferr="objeto"]').click(); await w(100); await P.locator('[data-objsel="bau"]').click(); await w(100);
    await P.locator('.cel[data-x="4"][data-y="10"]').click(); await w(900);
    ok((await an()).obj['4,10'] === 'bau' && await P.locator('.cel[data-x="4"][data-y="10"] svg').count() === 1, 'o Objeto: um baú no quadradinho');
    await P.locator('[data-ferr="balde"]').click(); await w(100); await P.locator('[data-tile="carga"]').click(); await w(100);
    await P.locator('.cel[data-x="5"][data-y="11"]').click(); await w(900);
    const a4 = await an();
    ok(a4.cel['3,9'] === 'carga' && a4.cel['6,11'] === 'carga' && a4.cel['2,8'] === 'parede', 'o Balde pinta a sala inteira (até as paredes)');
    await P.locator('[data-ferr="comodo"]').click(); await w(100); await P.locator('.paleta [data-comnovo]').click(); await w(900);
    await P.locator('.cel[data-x="5"][data-y="10"]').click(); await w(900);
    const v5 = (await ls())[0];
    ok(v5.comodos.length === 3 && Object.values(v5.andares[0].area).filter(x => x === v5.comodos[2].id).length === 12, 'o Cômodo novo pinta a área da sala (os 12 quadradinhos de dentro)');
    await foto('l234-construcao');
    // os andares e a planta pronta
    await P.locator('[data-andarnovo]').click(); await w(900);
    ok((await ls())[0].andares.length === 2 && await P.locator('.andar').count() === 3, '+ Andar');
    await P.locator('[data-modelo]').selectOption('naveG'); await w(900);
    const v6 = (await ls())[0];
    ok(v6.andares.map(x => x.nome).join() === 'Ponte,Convés,Porão' && v6.comodos.length === 5, 'a planta pronta "Nave grande": Ponte, Convés e Porão');
    await P.locator('[data-andar="a2"]').click(); await w(200);
    await foto('l234-nave-grande');
    await P.locator('[data-zoom="1"]').click(); await w(200);
    ok(/125%/.test(await P.locator('.ferr .tam').innerText()), 'o zoom');
    await P.locator('[data-desfaz]').click(); await w(900);
    ok((await ls())[0].andares.length === 2, '↶ desfaz a planta pronta');
  });

  await passo('os cômodos e o diário', async () => {
    await P.locator('[data-aba="comodos"]').click(); await w(150);
    ok(await P.locator('[data-com]').count() === 3, 'os cômodos: Cabine, Porão e o novo');
    await P.locator('[data-com] [data-comnota]').first().fill('O painel pisca quando o combustível acaba.'); await w(1200);
    ok((await ls())[0].comodos[0].nota === 'O painel pisca quando o combustível acaba.', 'a anotação do cômodo grava');
    await P.locator('[data-aba="diario"]').click(); await w(150);
    await P.locator('[data-dianovo]').fill('Decolamos de Pasto Bonito.'); await P.locator('[data-diaok]').click(); await w(400);
    ok((await ls())[0].dia[0].txt === 'Decolamos de Pasto Bonito.' && /Decolamos/.test(await P.locator('.dia').innerText()), 'o diário de bordo');
  });

  await passo('a carroça', async () => {
    await P.locator('#btCarroca').click(); await w(300); await P.locator('[data-ok]').click(); await w(900);
    const l = await ls(), c = l.find(x => x.tipo === 'carroca');
    ok(c && c.barras.map(b => b.nome).join() === 'Suprimentos,Estrutura' && c.ter.pa === 30 && c.comodos.map(x => x.nome).join() === 'Boleia,Caçamba', 'a carroça: Suprimentos e Estrutura, atola no pântano (30), com a Boleia e a Caçamba');
    ok(await P.locator('.cart').count() === 2, 'dois cartões na lista');
    await foto('l233-carroca');
  });

  await passo('quem joga', async () => {
    await P.goto(t.base + 'veiculos/?debug&jogador', { waitUntil: 'load' }); await w(800);
    ok(await P.locator('#acoes').isHidden() && await P.locator('[data-mexe], [data-cfg], [data-ferr], [data-tam], [data-modelo]').count() === 0, 'quem joga: sem criar, sem mexer nas barras, sem construir');
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
