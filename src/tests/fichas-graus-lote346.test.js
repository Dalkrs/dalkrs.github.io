// Fichas, lote 346: o histórico dos graus no cartão da habilidade (o que o Avançado deu, o que o Supremo deu…) e as
// habilidades quase subindo (80% do caminho): a seta na aba Passivas e habilidades, no cartão, e o botão que mostra só elas.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const g3 = [{ pts: 10, txt: 'Atravessa dois inimigos' }, { pts: 25, txt: 'O dano dobra' }, { pts: 50, txt: 'Vira uma chuva de lanças' }];
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3,
  habilidades: [{ id: 'h1', nome: 'Lança', tipo: 'Ativo', cat: 'classe', desc: 'Arremessa a lança.', graus: g3 }, { id: 'h2', nome: 'Escudo', tipo: 'Passivo', cat: 'classe', desc: 'Defende.', graus: g3 }, { id: 'h3', nome: 'Grito', tipo: 'Ativo', cat: 'classe', desc: 'Assusta.', graus: g3 }],
  estado: { hab: { h1: { u: 30 }, h2: { u: 22 }, h3: { u: 3 } } } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [dain], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-graus', w: 1300, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms), erros = []; P.on('pageerror', e => erros.push(e.message));
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  const aba = P.locator('#ficha [data-abaficha="habs"]');
  ok(await aba.locator('.mkup').count() === 1 && /1/.test(await aba.locator('.mkup').innerText()), 'a aba mostra a seta com 1 quase subindo');
  await aba.locator('.mkup').click(); await w(400);
  const cards = await P.locator('#painelHabs .hb-card').evaluateAll(l => l.filter(c => getComputedStyle(c).display !== 'none').map(c => c.querySelector('b').textContent));
  ok(JSON.stringify(cards) === '["Escudo"]', 'clicar na seta abre a aba mostrando só as quase subindo (' + cards + ')');
  ok(/quase Supremo/.test(await P.locator('[data-hbc="pc_dain|h2"] .hb-quasechip').innerText()), 'o cartão diz: quase Supremo');
  await P.locator('[data-hbquase]').click(); await w(200);
  ok(await P.locator('#painelHabs .hb-card').evaluateAll(l => l.filter(c => getComputedStyle(c).display !== 'none').length) === 3, 'o botão volta a mostrar todas');
  const hist = await P.locator('[data-hbc="pc_dain|h1"] .hb-hist li').allInnerTexts();
  ok(hist.length === 2 && /Avançado/.test(hist[0]) && /Atravessa dois inimigos/.test(hist[0]) && /Supremo/.test(hist[1]) && /O dano dobra/.test(hist[1]), 'no Supremo: o histórico mostra o Avançado e o Supremo');
  ok(await P.locator('[data-hbc="pc_dain|h3"] .hb-hist').count() === 0, 'no Básico: sem histórico');
  ok(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros[0] : ''));
  await t.close(); end();
})();
