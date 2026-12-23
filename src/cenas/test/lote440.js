// (lote 440) Escolher a zona pelo nome: a janelinha com busca no lugar da lista comprida.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 200);
  const foto = x => (process.env.FOTOS ? page.screenshot({ path: process.env.FOTOS + '/l440-' + x + '.png' }) : 0), fx = () => ev(() => __tc.App.opt.fx), z = () => page.locator('#fxz .fxz-c').evaluateAll(l => l.map(x => x.dataset.z));
  await ev(() => { try { localStorage.removeItem('tinycats:cenas:zonas-ultimas'); } catch (e) { /* */ } __tc.Tools.set('fx'); }); await w();
  await page.click('#o-fx'); await w(400); ok(await ev(() => document.activeElement.id) === 'fxz-busca', 'abre com a busca pronta para escrever'); ok((await z()).length === await ev(() => __tc.FX.ORDER.length), 'todas as zonas, por grupo');
  const b = await page.locator('#fxz').boundingBox(); ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= 1366 && b.y + b.height <= 768, 'cabe no notebook'); await foto('aberta');
  await page.keyboard.type('muralha'); await w(); let l = await z(); ok(l.length >= 5 && l.length < 15, 'muralha: só as muralhas — ' + l); await foto('muralha');
  await page.fill('#fxz-busca', 'nevoa'); await w(); l = await z(); ok(l[0] === 'nevoa' || /N[ée]voa/.test(await page.locator('#fxz .fx-n').first().innerText()), 'sem acento: ' + l);
  await page.fill('#fxz-busca', 'gelo'); await w(); l = await z(); ok(l[0] === 'gelo', 'o nome igual vem primeiro: ' + l);
  await page.fill('#fxz-busca', 'gelo mur'); await w(); l = await z(); ok(l.length >= 1 && l[0] === 'cristais', 'duas palavras em qualquer ordem: ' + l);
  await page.fill('#fxz-busca', 'zzz'); await w(); ok(await page.locator('#fxz-nada').isVisible(), 'nada achado: diz o que tentar'); await page.keyboard.press('Enter'); ok(await page.locator('#fxz').count() === 1, 'Enter sem resultado não faz nada');
  await page.fill('#fxz-busca', 'teia'); await page.keyboard.press('Enter'); await w(); ok(await fx() === 'teia' && !await page.locator('#fxz').count(), 'Enter pega a primeira'); ok(/Teia/.test(await page.locator('#o-fx').innerText()), 'o botão mostra o nome');
  await ev(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('y'); await w(); ok(await page.locator('#fxz').count() === 1, 'Y de novo abre a busca'); ok(await page.inputValue('#fxz-busca') === '', 'sem a letra Y na busca'); ok((await z())[0] === 'teia', 'a última usada vem primeiro');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowRight'); const f2 = await ev(() => document.activeElement.dataset.z); await page.keyboard.press('Enter'); await w(); ok(f2 && await fx() === f2, 'as setas e o Enter: ' + f2);
  await page.click('#o-fx'); await w(); await page.keyboard.press('Escape'); await w(); ok(!await page.locator('#fxz').count() && await ev(() => __tc.App.tool) === 'fx', 'Esc fecha e a ferramenta continua');
  await page.click('#o-fx'); await w(); await page.click('#o-fx'); await w(); ok(!await page.locator('#fxz').count(), 'o segundo clique no botão fecha');
  await page.click('#o-fx'); await page.locator('#fxz [data-g="obras"]').click(); await w(); l = await z(); ok(l.length > 5 && l.length < 20, 'o grupo filtra: ' + l.length); await page.locator('#fxz .fxz-c').first().click(); await w(); ok(await fx() === l[0], 'o clique escolhe');
  await ev(() => __tc.UI.openTab('fx')); await w(); await page.click('#fxt-busca'); await w(); await page.keyboard.type('lava'); await page.keyboard.press('Enter'); await w(); ok(await fx() === 'lava', 'a aba Efeitos também procura');
  // o painel de uma zona que já está no mapa
  await ev(() => { const T = __tc, S = T.Store, c = S.scene().cell; S.tx('z', () => S.add('effects', { id: 'zz', fx: 'fogo', k: 'circ', x: 5 * c, y: 5 * c, r: 2, w: 1, ang: 60, dir: 0, pow: 1, token: null, gm: false, by: null, seed: 1 })); T.Tools.set('select'); T.setSel([{ c: 'effects', id: 'zz' }]); T.UI.openTab('sel'); }); await w(300);
  await page.click('#fx-id'); await w(300); await foto('painel'); await page.keyboard.type('veneno'); await page.keyboard.press('Enter'); await w(); ok(await ev(() => __tc.Store.get('effects', 'zz').fx) === 'veneno', 'troca a zona que já está no mapa');
  const er = t.errs.filter(x => !/\[warning\]/.test(x)); ok(!er.length, 'sem erros: ' + er.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
