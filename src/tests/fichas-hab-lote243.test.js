// Lote 243: as melhorias da criação de habilidades — modelos, ícone, "Escrever sozinho", semáforo e prévia pela régua,
// recarga, gatilho da reação, pré-requisito e combo, duplicar, rascunhos, a régua editável e a Vida inicial da raça nova.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' })], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab243', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => console.log('PERR', e.message, (e.stack||'').split('\n')[1]));
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const bibL = () => P.evaluate(() => { try { return JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { return []; } });
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await passo('o modelo', async () => {
    await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
    ok(await P.locator('[data-wzmod]').count() === 15, 'quinze modelos prontos no começo');
    await P.locator('[data-wzmod="0"]').click(); await w(200);
    ok(await P.inputValue('.wz-nome') === 'Bola de Fogo' && await P.locator('[data-wz="ic"][data-v="chama"].on').count() === 1, 'o modelo enche o editor (nome e ícone)');
    await P.locator('[data-wzauto]').click(); await w(150);
    ok(/Dano de fogo tier II/.test(await P.inputValue('.wz-desc')), '"Escrever sozinho" monta a frase: ' + (await P.inputValue('.wz-desc')).slice(0, 80));
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l243-nome.png' });
    for (let i = 0; i < 3; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
    // (lote 246) a animação no mapa, no passo Onde pega
    await P.locator('summary', { hasText: 'Animação no mapa' }).click(); await w(100);
    await P.locator('[data-wz="an"][data-v="bola"]').click(); await w(150);
    ok(/Bola de energia/.test(await P.locator('summary', { hasText: 'Animação no mapa' }).innerText()), '(lote 246) escolher a animação: Bola de energia');
    await P.locator('[data-wzvai]').click(); await w(200);
    const bal = await P.locator('.wz-bal').innerText();
    ok(/tier II/.test(bal) && /Custo certo/.test(bal), 'no Custo: a prévia do dano e o semáforo (verde): ' + bal.replace(/\n/g, ' | '));
    await P.locator('[data-wz="rec"][data-v="combate"]').click(); await w(150);
    await P.locator('summary', { hasText: 'Regras extras' }).click(); await w(100);
    await P.fill('[data-wzt="req"]', 'Faísca'); await P.selectOption('[data-wzs="comboc"]', 'oleo'); await w(100);
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l243-custo.png', fullPage: true });
    for (let i = 0; i < 2; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
    await P.locator('[data-wzvai]').click(); await w(400);
    const x = (await bibL()).find(h => h.nome === 'Bola de Fogo');
    ok(x && x.ic === 'chama' && x.rec && x.rec.k === 'combate' && x.req === 'Faísca' && x.combo && x.combo.c === 'oleo' && !x.rasc && x.an === 'bola', 'salva com ícone, recarga, pré-requisito e combo: ' + j(x && { ic: x.ic, rec: x.rec, req: x.req, combo: x.combo }));
  });
  await passo('a reação', async () => {
    await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
    await P.fill('.wz-nome', 'Revide'); await P.locator('[data-wz="tipo"][data-v="Reativo"]').click(); await w(150);
    ok(await P.locator('[data-wz="gat"]').count() === 5, 'a reação pergunta quando dispara (os 4 gatilhos)');
    await P.locator('[data-wz="gat"][data-v="dano"]').click(); await w(100);
    await P.keyboard.press('Escape'); await w(200); await P.locator('.jsair [data-js="salvar"]').click(); await w(400);
    const x = (await bibL()).find(h => h.nome === 'Revide');
    ok(x && x.gat === 'dano' && x.rasc === true, '"Salvar e fechar" guarda como rascunho, com o gatilho: ' + j(x && { gat: x.gat, rasc: x.rasc }));
    await P.selectOption('[data-fras]', '1'); await w(200);
    const nomes = await P.locator('[data-blista] .hb-bl b').allInnerTexts();
    ok(nomes.length === 1 && nomes[0] === 'Revide', 'o filtro "Só os rascunhos": ' + j(nomes));
    await P.selectOption('[data-fras]', ''); await w(150);
  });
  await passo('duplicar e a régua', async () => {
    await P.locator('.hb-bl', { hasText: 'Bola de Fogo' }).locator('[data-bdup]').click(); await w(300);
    ok((await bibL()).some(h => h.nome === 'Bola de Fogo (cópia)'), 'Duplicar faz a cópia');
    await P.locator('[data-bregua]').click(); await w(300);
    await P.fill('[data-rg="2cmin"]', '9'); await P.fill('[data-rg="2cmax"]', '11'); await P.locator('[data-rgok]').click(); await w(300);
    const rg = await P.evaluate(() => S.cfg.regua && S.cfg.regua[2]);
    ok(rg && rg.cmin === 9 && rg.cmax === 11, 'a régua salva os números do mestre: ' + j(rg));
  });
  await passo('a raça nova com Vida inicial', async () => {
    await P.locator('[data-oaba="rc"]').click(); await w(200);
    await P.locator('[data-rcnova="raca"]').click(); await w(200);
    await P.fill('[data-rn]', 'Antro Raposa'); await P.fill('[data-rb]', 'Astúcia'); await P.fill('[data-rvida]', '26'); await P.fill('[data-rmax]', '5');
    await P.locator('[data-rok]').click(); await w(300);
    const a = await P.evaluate(() => S.bib.arvores.find(x => x.nome === 'Antro Raposa'));
    ok(a && a.vidaBase === 26 && a.barraDef.nome === 'Astúcia' && a.barraDef.max === 5, 'a raça guarda a Vida inicial e a barra dela: ' + j(a && { v: a.vidaBase, b: a.barraDef.nome, m: a.barraDef.max }));
    await P.locator('[data-rcnova="classe"]').click(); await w(200);
    ok(await P.locator('[data-rb]').isHidden() && await P.locator('[data-rvida]').count() === 0, 'a classe nova não pede barra (usa a Mana) nem Vida');
  });
  await t.close(); end();
})();
