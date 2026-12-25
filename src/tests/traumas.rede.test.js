// Os traumas e a crise numa mesa de terror (lote 453): aparecem em qualquer aba, esperam quem recarrega, e o mestre tira os dois.
const { start, checker, espiarBanco } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, codigoDaMesa, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true }), c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); for (const [e, n] of [[c.mestre, 'Dalmo'], [c.jog1, 'Ana']]) await entrar(d.page, e, c.senha, n); await d.ctx.close(); }
  const dev = async n => { const d = await t.device({ name: n, w: 1366, h: 768, seed: { 'tinycats-tour': '1' }, modos: true }); await espiarBanco(d.ctx); return d.page; }, M = await dev('mestre'), J = await dev('ana');
  const ate = async (fn, ms = 25000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 200)); } };
  const q = (P, a) => P.frames().find(f => f.url().includes('/terror/?aba=' + a)), doc = (P, id) => P.evaluate(id => { const l = TC.dados.col('documentos').pegar(id); return l && !l.apagado ? l.dados : null; }, id);
  const abre = async (P, a) => { await P.locator('#tab-t_' + a).click(); await ate(async () => q(P, a) && await q(P, a).evaluate(() => window.FP && FP.pronto)); return q(P, a); };
  const foto = async (P, n) => { if (process.env.TC_SCRATCH) { const pa = require('path'), d = pa.join(process.env.TC_SCRATCH, 'fotos'); require('fs').mkdirSync(d, { recursive: true }); await P.screenshot({ path: pa.join(d, n + '.png') }); } };
  const nome = 'Traumas ' + Date.now().toString(36); let feita = false;
  try {
    await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha); await M.locator('#m-tema').selectOption('terror'); await criarMesaTela(M, nome, { semCodigo: true }); feita = true;
    const cod = await codigoDaMesa(M); await J.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, cod, 'Ana'); const id = 'terror:jog:' + await J.evaluate(() => TC.conta.usuario.id); await ate(async () => await doc(J, id));
    const F = await abre(M, 'ficha'), dar = k => F.locator('[aria-label="Dar um trauma"]').selectOption(k), cartao = J.locator('#traumaNovo');
    // Ana numa aba que não é do terror
    const outra = await J.evaluate(() => [...document.querySelectorAll('[id^="tab-"]')].map(e => [e.id, e.offsetParent !== null])); const fora = outra.find(([i, v]) => v && !i.startsWith('tab-t_')); if (fora) await J.locator('#' + fora[0]).click(); else await abre(J, 'mapa'); console.log('aba da Ana:', fora ? fora[0] : 't_mapa');
    await dar('vozes'); ok(await ate(() => cartao.isVisible()) && /Vozes, grau 1/.test(await cartao.innerText()), 'o trauma novo abre um cartão para a Ana, fora da Cena e da Ficha'); await foto(J, 'tr-cartao');
    await J.reload({ waitUntil: 'load' }); ok(await ate(() => cartao.isVisible()), 'recarregar sem ler: o cartão volta'); await cartao.locator('button').click(); await J.reload({ waitUntil: 'load' }); await ate(async () => await doc(J, id)); await J.waitForTimeout(1500); ok(!await cartao.count(), 'depois de "Entendi", não volta'); ok(!await M.locator('#traumaNovo').count(), 'o mestre não recebe o cartão');
    await F.locator('button', { hasText: 'Mostrar agora' }).click(); ok(await ate(() => J.locator('#susto .tx').isVisible(), 15000), 'Mostrar agora aparece na tela dela'); await foto(J, 'tr-mostra'); ok(await ate(async () => !!((await doc(M, id)).vendo || {}).txt), 'e o mestre fica sabendo');
    // chega enquanto ela está recarregando
    await J.goto('about:blank'); await F.locator('button', { hasText: 'Mostrar agora' }).click(); await M.waitForTimeout(2500); await J.goto(t.base + '?debug', { waitUntil: 'load' }); ok(await ate(() => J.locator('#susto .tx').isVisible()), 'o recado que chegou com o site fechado aparece quando ela volta');
    await F.locator('button', { hasText: 'Grau +1' }).click(); ok(await ate(() => cartao.isVisible()) && /piorou/.test(await cartao.innerText()), 'o grau que sobe avisa de novo'); await cartao.locator('button').click();
    await ate(async () => !await J.locator('#susto .tx').count()); ok(!await J.evaluate(() => TC.sustos.mentir()), 'grau 2 com Medo 0: não vem'); await F.locator('[aria-label="Medo 2"]').first().click(); await ate(async () => (await doc(J, id)).f.medo === 2); ok(await J.evaluate(() => TC.sustos.mentir()) && await J.locator('#susto .tx').isVisible(), 'com Medo 2, vem sozinho'); await F.locator('button', { hasText: 'Grau −1' }).click(); await ate(async () => (await doc(J, id)).f.tr.vozes === 1); await ate(async () => !await J.locator('#susto .tx').count()); ok(!await J.evaluate(() => TC.sustos.mentir()), 'grau 1 com Medo 2: não vem');
    await foto(M, 'tr-ficha'); await F.locator('[data-tira-trauma="vozes"]').click(); ok(await ate(async () => !Object.keys((await doc(J, id)).f.tr).length), 'o mestre tira o trauma, e some para ela'); await J.waitForTimeout(500); ok(!await cartao.count(), 'tirar não abre cartão');
    // Medo 5 por engano
    const FJ = await abre(J, 'ficha'); await FJ.locator('[aria-label="Medo 5"]').first().click(); await FJ.locator('dialog button', { hasText: 'Cancelar' }).click(); ok((await doc(J, id)).f.medo === 2, 'Medo 5 à mão pergunta antes'); await FJ.locator('[aria-label="Medo 5"]').first().click(); await FJ.locator('dialog button', { hasText: 'Entrar em crise' }).click();
    ok(await ate(() => F.locator('[data-tira-crise]').isVisible()), 'em crise: o mestre vê "Tirar da crise"'); await foto(M, 'tr-crise'); ok(!await FJ.locator('[data-tira-crise]').count(), 'e a Ana não vê'); await F.locator('[data-tira-crise]').click();
    ok(await ate(async () => { const f = (await doc(J, id)).f; return !f.crise && f.medo === 3 && !Object.keys(f.tr || {}).length; }) && await ate(async () => !await FJ.locator('.crise').count()), 'saiu da crise, com Medo 3 e sem trauma, e o aviso some para ela');
  } catch (e) { ok(false, 'parou: ' + e.message.split('\n').slice(0, 3).join(' | ')); await foto(M, 'tr-erro-m'); await foto(J, 'tr-erro-j'); } finally { if (feita) try { await apagarMesaTela(M, nome); } catch (e) { /* */ } }
  await t.close(); end();
})();
