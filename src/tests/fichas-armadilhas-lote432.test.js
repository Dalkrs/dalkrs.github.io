// Lote 432: no editor, o efeito Armadilha e as ações da invocação (modelo pronto, criar do zero numa janela por cima, trazer da
// Oficina, o grau em que abre) — e editar a da Oficina muda a ação da invocação.
const R = require('../../tc/rules.js'), H = require('../../tc/habilidades.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
// a lógica pura
{ const urso = H.MODELOS.find(m => m.nome === 'Armadilha de Urso'), h = H.norm({ nome: 'Zanni', sp: { m: 'ponto', al: 6, inv: { nome: 'Zanni', vida: 8, t: 3, acoes: [{ g: 0, h: urso }, { g: 2, h: { nome: 'Clone', sp: { m: 'si', inv: { clone: true, n: 1, t: 2 } } } }, { g: 1, h: { nome: 'Chama outro', sp: { m: 'ponto', inv: { nome: 'Outro' } } } }] } } });
  ok(h.sp.inv.acoes.length === 3 && h.sp.inv.acoes[1].h.sp.inv.clone && !h.sp.inv.acoes[2].h.sp.inv, 'a ação pode clonar, mas não invoca outro ser');
  ok(H.efetiva(h, 0).sp.inv.acoes.length === 1 && H.efetiva(h, 1).sp.inv.acoes.length === 2 && H.efetiva(h, 2).sp.inv.acoes.length === 3, 'cada ação abre no grau dela');
  ok(H.tipoAcao(h.sp.inv.acoes[0].h) === 'armadilha' && H.tipoAcao(h.sp.inv.acoes[1].h) === 'habilidade' && H.efeitos(H.norm(urso)).includes('armadilha'), 'o que é armadilha e o que é habilidade');
  ok(JSON.stringify(H.norm(H.norm(h))) === JSON.stringify(h), 'arrumar duas vezes dá o mesmo'); }
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'atributos' });
const bibIni = JSON.stringify([H.molde(Object.assign({ id: 'hm_caixa', autor: 'mestre' }, JSON.parse(JSON.stringify(H.MODELOS.find(m => m.nome === 'Caixa Mágica')))))]);
(async () => {
  const t = await start(); const { page: P } = await t.device({ name: 'arm432', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': bibIni } });
  const w = ms => P.waitForTimeout(ms), errs = []; P.on('pageerror', e => errs.push(e.message)); const foto = n => (process.env.TC_SCRATCH ? P.screenshot({ path: process.env.TC_SCRATCH + '/l432-' + n + '.png' }) : 0);
  const top = () => P.locator('.modal.itjanela').last(), vai = async sel => { for (let i = 0; i < 7 && !(await top().locator(sel).count()); i++) { await top().locator('[data-wzvai]').click(); await w(200); } };
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400); await P.fill('.wz-nome', 'Marionete: Zanni');
  await vai('[data-wz="ef"][data-v="inv"]'); await top().locator('[data-wz="ef"][data-v="inv"]').click(); await w(200); await P.fill('[data-wzt="invnome"]', 'Zanni');
  await vai('[data-wz="acnova"]'); await top().locator('summary', { hasText: 'Armadilhas prontas' }).click();      // (lote 506) a tela das habilidades da invocação
  await top().locator('[data-wz="acmod"]', { hasText: 'Armadilha de Urso' }).click(); await w(200);
  await P.selectOption('[data-acof]', 'hm_caixa'); await w(200);
  await top().locator('[data-wz="acg"][data-v="1:2"]').click(); await w(150);
  await top().locator('[data-wz="acnova"]').click(); await w(400);
  ok(await P.locator('.modal.itjanela').count() === 2 && await top().locator('.wz-p').count() === 4, 'criar do zero abre uma janela por cima, com 4 passos');
  await top().locator('.wz-nome').fill('Camuflar'); await vai('[data-wz="ef"][data-v="cond"]'); await top().locator('[data-wz="ef"][data-v="cond"]').click(); await w(200); await top().locator('[data-coutra]').selectOption('invisivel'); await w(150);
  await vai('.wz-final'); await top().locator('[data-wzvai]').click(); await w(400);
  ok(await P.locator('.modal.itjanela').count() === 1 && await P.locator('.wz-acao').count() === 3, 'a invocação continua aberta, com as 3 ações');
  await P.locator('.wz-acoes').scrollIntoViewIfNeeded(); await foto('acoes');
  await vai('.wz-final'); await top().locator('[data-wzvai]').click(); await w(500);
  const bib = () => P.evaluate(() => JSON.parse(localStorage.getItem('tc:habBib') || '[]')); let z = (await bib()).find(x => x.nome === 'Marionete: Zanni');
  ok(z && z.sp.inv.acoes.map(y => y.h.nome + y.g).join() === 'Armadilha de Urso0,Caixa Mágica2,Camuflar0' && z.sp.inv.acoes[1].h.m === 'hm_caixa' && !z.sp.inv.acoes[1].h.custo, 'as ações guardadas, com o grau e sem custo — ' + JSON.stringify(z && z.sp.inv.acoes.map(y => [y.h.nome, y.g, y.h.m])));
  // editar a Caixa na Oficina muda a ação do Zanni; e o efeito Armadilha no editor
  await P.locator('[data-bed="hm_caixa"]').click(); await w(400); await vai('[data-wz="ef"][data-v="arm"]');
  ok(await top().locator('[data-wz="ef"][data-v="arm"].on').count() === 1 && await top().locator('[data-wz="armk"][data-v="caixa"].on').count() === 1, 'a armadilha abre marcada, com o desenho dela'); await foto('arm');
  await top().locator('[data-wz="armk"][data-v="bomba"]').click(); await w(100); await top().locator('[data-wz="armq"][data-v="t"]').click(); await w(100); await top().locator('[data-hok2]').click(); await w(500);
  z = (await bib()).find(x => x.nome === 'Marionete: Zanni'); const a = z.sp.inv.acoes[1].h.sp.arm; ok(a.k === 'bomba' && a.q === 't' && z.sp.inv.acoes[1].g === 2, 'mudar a da Oficina muda a ação da invocação — ' + JSON.stringify(a));
  ok(!errs.length, 'sem erros: ' + errs.join(' | ')); await t.close(); end();
})();
