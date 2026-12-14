// Lote 340: buscar, favoritar e filtrar as habilidades na Oficina (Preparar) e na ficha do jogador.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const HABS = [
  { id: 'b1', nome: 'Bola de Fogo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', el: 'FOGO', desc: 'Explode', autor: 'mestre' },
  { id: 'b2', nome: 'Parar o Tempo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', desc: 'Congela', sp: { m: 'alvo', ex: { k: 'parar', t: 2 } }, autor: 'mestre' },
  { id: 'b3', nome: 'Lança de Gelo', tipo: 'Ativo', cat: 'raca', vin: 'Elfo', el: 'GELO', desc: 'Fura', autor: 'mestre' },
  { id: 'b4', nome: 'Contra-ataque', tipo: 'Reativo', gat: 'dano', cat: 'especial', desc: 'Devolve', autor: 'mestre' },
];
const pc = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d', habilidades: HABS.map(h => Object.assign({}, h, { id: 'p' + h.id, m: h.id })) });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [pc], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'hab340', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': JSON.stringify(HABS) } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  // ---- a Oficina
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  const nomes = () => P.evaluate(() => [...document.querySelectorAll('[data-blista] .hb-bl b')].map(b => b.textContent));
  ok((await nomes()).length === 4, 'a Oficina mostra as 4: ' + JSON.stringify(await nomes()));
  await P.selectOption('[data-ftp]', 'Reativo'); await w(150);
  ok(JSON.stringify(await nomes()) === '["Contra-ataque"]', 'Tipo: Reação');
  await P.selectOption('[data-ftp]', ''); await P.selectOption('[data-fel]', 'FOGO'); await w(150);
  ok(JSON.stringify(await nomes()) === '["Bola de Fogo"]', 'Elemento: Fogo');
  await P.selectOption('[data-fel]', ''); await P.selectOption('[data-fg]', 'Tempo'); await w(150);
  ok(JSON.stringify(await nomes()) === '["Parar o Tempo"]', 'Efeito especial: Tempo');
  await P.selectOption('[data-fg]', ''); await P.selectOption('[data-fo]', 'raca'); await w(150);
  ok(JSON.stringify(await nomes()) === '["Lança de Gelo"]', 'Origem: Raça');
  await P.selectOption('[data-fo]', ''); await w(150);
  await P.fill('[data-fq]', 'congela'); await w(150);
  ok(JSON.stringify(await nomes()) === '["Parar o Tempo"]', 'a busca acha pela descrição');
  await P.fill('[data-fq]', ''); await w(150);
  await P.locator('.hb-bl', { hasText: 'Bola de Fogo' }).locator('[data-hfav]').click(); await w(150);
  await P.locator('[data-ffav]').click(); await w(150);
  ok(JSON.stringify(await nomes()) === '["Bola de Fogo"]', 'a estrela e "Favoritas": só a Bola de Fogo');
  // ---- a ficha (a mesma favorita aparece marcada)
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await P.locator('button', { hasText: /^Passivas e habilidades/ }).first().click(); await w(400);
  const vis = () => P.evaluate(() => [...document.querySelectorAll('#painelHabs .hb-card')].filter(x => !x.hidden).map(x => x.querySelector('.hb-topo b').textContent));
  ok(await P.locator('#painelHabs [data-hfq]').count() === 1, 'a ficha tem a busca');
  ok((await vis()).length === 4, 'a ficha mostra as 4');
  ok(await P.locator('#painelHabs .hb-card', { hasText: 'Bola de Fogo' }).locator('.hf-star.on').count() === 1, 'a favorita da Oficina aparece marcada na ficha');
  await P.fill('#painelHabs [data-hfq]', 'gelo'); await w(200);
  ok(JSON.stringify(await vis()) === '["Lança de Gelo"]', 'procurar na ficha: ' + JSON.stringify(await vis()));
  await P.locator('#painelHabs [data-hflimpa]').click(); await w(150);
  await P.selectOption('#painelHabs [data-hfs="tp"]', 'Reativo'); await w(150);
  ok(JSON.stringify(await vis()) === '["Contra-ataque"]', 'filtrar na ficha por tipo');
  await t.close(); end();
})();
