// Bateria do lote 425 (as Cenas): ao começar e ao encerrar o combate de turnos, o site pergunta se é para recarregar
// as energias (pedido do Bruno). "Recarregar" volta ao começo; "Deixar como está" e Esc não mexem em nenhuma.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const cria = async (nome, x, mana) => {
    await page.evaluate(x => { const T = __tc, sc = T.Store.scene(); window.__nt = null; const k = T.newToken(sc, sc.cell * x, sc.cell * 2); T.UI.novoTokenBox(k, tk => { T.Store.tx('c', () => T.Store.add('tokens', tk)); window.__nt = tk.id; }); }, x);
    await page.waitForSelector('#nt-hp');
    await page.fill('#nt-nome', nome); await page.fill('#nt-hp', '30');
    await page.click('#nt-tipo [data-v="rp"], #nt-tipo button:has-text("RP")');
    await page.fill('#nt-mana', String(mana));
    await page.click('.modal button:has-text("Criar token"), button:has-text("Criar token")');
    await page.waitForFunction(() => window.__nt);
    return page.evaluate(() => window.__nt);
  };
  await page.evaluate(() => { const S = __tc.Store; S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); }); });
  const a = await cria('Capitão', 2, 4), b = await cria('Feiticeira', 5, 6), ids = [a, b];
  const mana = () => page.evaluate(ids => ids.map(id => __tc.Store.get('tokens', id).bars.find(x => x.n === 'Mana').v).join(), ids);
  const por = vs => page.evaluate(([ids, vs]) => { const S = __tc.Store; S.tx('m', () => ids.forEach((id, i) => { const k = S.get('tokens', id); S.upd('tokens', id, { bars: k.bars.map(x => x.n === 'Mana' ? Object.assign({}, x, { v: vs[i] }) : x) }); })); }, [ids, vs]);
  const vida = () => page.evaluate(ids => ids.map(id => __tc.Store.get('tokens', id).bars.find(x => x.n !== 'Mana').v).join(), ids);
  const aberta = () => page.locator('#energ').count();
  const turno = () => page.evaluate(() => { const x = __tc.Store.scene().turn; return { on: x.on, r: x.round, cur: x.list.findIndex(e => e.id === x.cur) }; });
  await page.evaluate(ids => { const T = __tc; T.Act.turnAdd(ids.map(id => T.Store.get('tokens', id))); T.UI.openTab('turn'); }, ids);
  // 1. todos no começo: não pergunta nada
  await page.click('#turnNext'); await w(250);
  ok(!(await aberta()) && await mana() === '6,6', 'no começo, sem pergunta; só o +2 de quem joga: ' + await mana());
  // 2. o fim pergunta; recarregar volta ao começo de cada um
  await por([11, 1]);
  await page.click('#turnOnOff'); await w(250);
  ok(await aberta() === 1 && /O combate acabou/i.test(await page.locator('#energ').innerText()), 'o fim pergunta');
  ok(await mana() === '11,1', 'antes da resposta, nada muda');
  ok(/Capitão/.test(await page.locator('#energ').innerText()) && /Mana 11 → 4/.test(await page.locator('#energ').innerText()) && /Mana 1 → 6/.test(await page.locator('#energ').innerText()), 'mostra o que vai mudar');
  await page.click('#energ-sim'); await w(250);
  ok(!(await aberta()) && await mana() === '4,6', 'recarregar no fim: ' + await mana());
  // 3. o fim com "deixar como está" guarda, e a próxima luta começa com o que sobrou
  await page.click('#turnOnOff'); await w(250);
  await por([13, 2]);
  await page.click('#turnOnOff'); await w(250); await page.click('#energ-nao'); await w(250);
  ok(await mana() === '13,2', 'deixar no fim: ' + await mana());
  await page.click('#turnNext'); await w(300);
  ok(await aberta() === 1 && /O combate começou/i.test(await page.locator('#energ').innerText()), 'o começo pergunta');
  await page.screenshot({ path: '/tmp/energ.png' });
  // teclas soltas não decidem nem passam a vez
  const antes = JSON.stringify(await turno());
  for (const k of ['n', 'Enter', ' ', 'N']) await page.keyboard.press(k);
  ok(await aberta() === 1 && JSON.stringify(await turno()) === antes && await mana() === '13,2', 'N, Enter e espaço não respondem nem passam a vez');
  await page.click('#energ-nao'); await w(300);
  ok(await mana() === '15,2', 'deixar no começo: fica o que tinha, e quem joga ganha o +2: ' + await mana());
  // 4. recarregar no começo: volta ao começo, e depois vem o +2 de quem joga; desfaz num passo
  await page.click('#turnOnOff'); await w(250); await page.keyboard.press('Escape'); await w(250);
  ok(!(await aberta()) && await mana() === '15,2', 'Esc deixa como está');
  await page.click('#turnOnOff'); await w(300); await page.click('#energ-sim'); await w(300);
  ok(await mana() === '6,6', 'recarregar no começo (e o +2 de quem joga): ' + await mana());
  ok(await vida() === '30,30', 'a Vida não muda');
  // 5. pelo teclado: Tab chega aos botões
  await por([9, 9]);
  await page.click('#turnOnOff'); await w(250); await page.keyboard.press('Tab');
  ok(await page.evaluate(() => document.activeElement.id) === 'energ-sim', 'Tab vai para Recarregar');
  await page.keyboard.press('Enter'); await w(250);
  ok(!(await aberta()) && await mana() === '4,6', 'Enter no botão recarrega: ' + await mana());
  // 6. o token fantasma: a pergunta vale para todos da cena
  await page.evaluate(() => { const T = __tc; T.Store.tx('l', () => T.Store.scn({ turn: { on: false, round: 1, cur: null, list: [] } })); }); await por([10, 10]); await page.evaluate(() => __tc.UI.openTab('turn'));
  await page.click('#turnFantasma'); await page.click('#turnNext'); await w(300);
  ok(await aberta() === 1 && await page.locator('.energ-l li').count() === 2, 'com o fantasma, todos entram');
  await page.click('#energ-sim'); await w(300);
  ok(await mana() === '6,8', 'fantasma: volta ao começo e ganha o +2: ' + await mana());
  // as barras soltas do token (a "Energia" antiga, em 0) não entram na pergunta, nem mudam
  await page.click('#turnOnOff'); await w(250); if (await aberta()) await page.click('#energ-sim'); await w(250);
  await page.evaluate(id => { const S = __tc.Store, k = S.get('tokens', id); S.tx('e', () => S.upd('tokens', id, { bars: k.bars.concat([Object.assign({}, k.bars[0], { n: 'Energia', v: 0, m: 10 })]) })); }, a);
  await page.click('#turnOnOff'); await w(300);
  ok(!(await aberta()) && await page.evaluate(id => __tc.Store.get('tokens', id).bars.find(x => x.n === 'Energia').v, a) === 0, 'a barra solta em 0 não faz a pergunta aparecer');
  await por([10, 10]);
  // 7. muita gente: a lista encurta e cabe na tela do notebook
  await page.evaluate(id => { const T = __tc, S = T.Store; S.tx('cp', () => { for (let i = 0; i < 12; i++) { const k = JSON.parse(JSON.stringify(S.get('tokens', id))); k.id = 'cp' + i; k.name = 'Guarda ' + (i + 1); k.x += i * 20; S.add('tokens', k); } }); }, a);
  await page.click('#turnOnOff'); await w(300);
  const cx = await page.locator('#energ-nao').boundingBox();
  ok(/e mais 9/.test(await page.locator('#energ').innerText()) && cx.y + cx.height <= 768, 'a lista encurta e os botões cabem: ' + JSON.stringify(cx));
  await page.screenshot({ path: '/tmp/energ14.png' });
  await page.click('#energ-nao'); await w(200);
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently|ERR_|Failed to load/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
