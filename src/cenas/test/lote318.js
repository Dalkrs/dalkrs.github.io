// (lote 318) O ataque com cara de jogo: escolher a arma, mirar, o mestre prepara o confronto, os dados grandes rolam para
// todos, o veredito, o dano (a janela do Ataque com defesa já com a arma) e o golpe no mapa (o tiro, o tranco, o número).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const F = process.env.FOTOS;
  const ids = await ev(() => {
    const { Store, newToken, Fichas, Combate } = __tc, sc = Store.scene();
    Fichas.on = () => true; Combate.listaDefesas = () => [{ k: 'DFF', n: 'Defesa Física', g: 0 }, { k: 'DFM', n: 'Defesa Mágica', g: 0 }];
    const a = newToken(sc, 4 * sc.cell, 6 * sc.cell, { name: 'Pistoleira', color: '#4fb8e0' });
    const b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Bandido', color: '#c0504d' });
    b.bars = [{ n: 'Vida', v: 12, m: 30, c: '#d9534f', k: 'bar', on: true, vis: '' }];
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    const v = __tc.App.view; v.z = 1; v.x = 0; v.y = 2 * sc.cell; __tc.Render.request();
    return [a.id, b.id];
  });
  await ev(id => __tc.Ataque.atacar(__tc.Store.get('tokens', id)), ids[0]); await w(250);
  chk(await page.locator('.atq-arma').count() >= 6, 'o NPC sem ficha escolhe entre os golpes prontos');
  await page.locator('.atq-arma', { hasText: /^.*Tiro/ }).first().click(); await w(150);
  chk(await ev(() => __tc.Ataque.ativa()), 'a mira liga');
  const tela = async id => ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell, v = T.App.view, r = T.Render.cv.getBoundingClientRect(), s = t.size * c; return [r.left + (t.x + s / 2 - v.x) * v.z, r.top + (t.y + s / 2 - v.y) * v.z]; }, id);
  const [bx, by] = await tela(ids[1]);
  await page.mouse.move(bx - 30, by - 20); await page.mouse.move(bx, by); await w(150);
  if (F) await page.screenshot({ path: F + '/l318-mira.png' });
  // (lote 319) mirando, o mapa não pode travar: o alvo sob o cursor é achado no movimento do mouse, não a cada quadro
  const fps = await ev(() => new Promise(res => { const t0 = performance.now(); let n = 0; const f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else res(n / 1.5); }; requestAnimationFrame(f); }));
  chk(fps >= 20, 'mirando, o mapa segue leve (' + Math.round(fps) + ' quadros por segundo)');
  await page.mouse.click(bx, by); await w(300);
  chk(await page.locator('.modal', { hasText: 'Preparar o confronto' }).count() === 1, 'o mestre prepara o confronto');
  await page.fill('#atq-p-va', '100'); await page.fill('#atq-p-vb', '1');
  await page.locator('.modal .btn.primary', { hasText: 'Abrir o confronto' }).click(); await w(400);
  chk(await page.locator('.atq-conf').count() === 1 && /Pistoleira/.test(await page.locator('.atq-conf').innerText()) && await page.locator('#atq-rolar-a').count() === 1, 'a tela de confronto abre, com o Rolar');
  await page.click('#atq-rolar-a', { force: true }); await w(400);
  if (F) await page.screenshot({ path: F + '/l318-rolando.png' });
  chk(await page.locator('#atq-dado-a.rolando').count() === 1, 'o dado grande rola');
  await page.click('#atq-rolar-b', { force: true }); await w(2600);
  const fim = await ev(() => { const C = __tc.Ataque._C(); return C && C.fim; });
  if (F) await page.screenshot({ path: F + '/l318-veredito.png' });
  chk(/acertou|empate/.test(fim || '') || await page.locator('.modal', { hasText: 'Ataque com defesa' }).count() === 1, 'o veredito: ' + fim);
  if (fim === 'empate') { await page.click('#atq-emp-sim'); await w(1200); }
  await w(1200);
  chk(await page.locator('.modal', { hasText: 'Ataque com defesa' }).count() === 1 && await page.inputValue('#at-nome') === 'Tiro', 'acertou: o dano abre com a arma');
  await page.fill('#at-dano', '7'); await w(100);
  await page.locator('.modal .btn.primary', { hasText: 'Aplicar e atacar' }).click(); await w(160);
  if (F) await page.screenshot({ path: F + '/l318-tiro.png' });
  await w(700);
  const vida = await ev(id => __tc.Store.get('tokens', id).bars[0].v, ids[1]);
  chk(vida === 5, 'o dano entra depois do tiro (12 − 7 = ' + vida + ')');
  chk(await page.locator('.atq-conf').count() === 0, 'o confronto fecha');
  // golpe final: zera a Vida
  await ev(id => __tc.Ataque.atacar(__tc.Store.get('tokens', id)), ids[0]); await w(200);
  await page.locator('.atq-arma', { hasText: 'Golpe de espada' }).click(); await w(100);
  await page.mouse.move(bx, by); await page.mouse.click(bx, by); await w(300);
  await page.fill('#atq-p-va', '100'); await page.locator('.modal .btn.primary', { hasText: 'Abrir o confronto' }).click(); await w(300);
  await ev(() => { __tc.Ataque.rolarLado('a'); __tc.Ataque.rolarLado('b'); }); await w(2600);
  if (await ev(() => (__tc.Ataque._C() || {}).fim === 'empate')) { await ev(() => __tc.Ataque.decidirEmpate('acertou')); await w(1200); }
  await w(1000);
  await page.fill('#at-dano', '20'); await page.locator('.modal .btn.primary', { hasText: 'Aplicar e atacar' }).click();
  await w(700);
  const abat = await ev(id => __tc.App.ultimoAbatido === id, ids[1]);
  if (F) await page.screenshot({ path: F + '/l318-abatido.png' });
  chk(abat, 'Vida a zero: o golpe final');
  // o pedido do jogador chega ao mestre
  await ev(ids => { const S = __tc.Store; if (!S.S.players.some(p => p.id === 'pl_d')) S.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' }); S.tx('x', () => S.upd('tokens', ids[0], { owner: 'pl_d' })); }, ids); await w(1800);
  const okp = await ev(ids => __tc.Ataque.pedidoDe('pl_d', { t: 'atq', de: ids[0], alvo: ids[1], arma: { id: 'g-flecha', nome: 'Flecha', an: 'flecha', atr: 'DES' } }, __tc.Store.scene()), ids); await w(300);
  chk(okp && /pedido de Dalmo/.test(await page.locator('.modal').innerText()), 'o pedido do jogador abre o Preparar no mestre');
  await page.locator('.modal .btn', { hasText: 'Abrir o confronto' }).click(); await w(300);
  chk(await page.locator('#atq-por-a').count() === 1 && /esperando Dalmo/.test(await page.locator('.atq-conf').innerText()), 'o lado do jogador espera por ele (o mestre pode rolar por ele)');
  const ok2 = await ev(() => { const C = __tc.Ataque._C(); return __tc.Ataque.pedidoDe('pl_d', { t: 'atqRolar', id: C.id, lado: 'a' }, __tc.Store.scene()); }); await w(200);
  chk(ok2 && await ev(() => !!__tc.Ataque._C().ra), 'o jogador rola o lado dele');
  await page.click('#atq-cancelar'); await w(200);
  chk(await page.locator('.atq-conf').count() === 0, 'o mestre cancela o confronto');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
