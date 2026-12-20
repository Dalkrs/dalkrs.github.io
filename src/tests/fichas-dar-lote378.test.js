// Lote 378: dar um equipamento para outra ficha (sem mesa: aqui mesmo; na mesa, pelo banco — ficha_dar_item).
const { start, checker } = require('./lib');
const R = require('../../tc/rules.js');
const { ok, end } = checker();
const j = JSON.stringify;
const zero = { FOR: 0, DES: 0, VIT: 0, CAN: 0, AGI: 0 };
const it = (id, nome, o) => Object.assign({ id, nome, equipado: true, bonus: Object.assign({}, zero) }, o);
const pc = (id, nome, grupo, itens) => ({ id, nome, raca: '', lado: 'Aliado', grupo, tags: [], tier: 'C', level: 1, tiers: { FOR: 'C', DES: 'C', AGI: 'C', VIT: 'C', CAN: 'C' }, pctProprio: null, poderes: [],
  skills: { arvores: [], pontos: {}, alocados: {} }, defesas: { DFF: 3, DFM: 6 }, rol: { fixa: 0, fonte: 'total' }, ultRol: null, disputa: { atrA: 'FOR', alvoId: '', atrB: 'FOR', fixaB: 0, valorB: 40 },
  estaque: { a: '', b: '' }, habilidades: [], itens, recursos: [{ id: 'hp', nome: 'HP', fml: '100' }], notas: '' });
const estado = j({ v: 1, cfg: R.cfgPadrao(), personagens: [
  pc('pc_d', 'Dain', 'Grupo A', [it('ka', 'Katana de sombras', { tipo: 'arma', atr: 'FOR', faixa: 1, efeito: 'Corta sombras', bonus: Object.assign({}, zero, { FOR: 12 }) })]),
  pc('pc_a', 'Astie', 'Grupo A', [it('ka', 'Outra com o mesmo id')]), pc('pc_n', 'Ferreiro', '', [])], situacoes: [], tabelas: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'dar378', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado } });
  P.setDefaultTimeout(8000);
  const w = ms => P.waitForTimeout(ms);
  const itens = id => P.evaluate(i => JSON.parse(JSON.stringify(S.personagens.find(x => x.id === i).itens)), id);
  const erros = []; P.on('pageerror', e => erros.push(String(e.message)));
  try {
    await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
    await P.locator('[data-abaficha="bolsas"]').click(); await w(250);
    await P.locator('[data-itemdar="ka"]').click(); await w(250);
    const txt = await P.locator('dialog.dar').innerText();
    ok(/Dar Katana de sombras para quem/.test(txt) && /Do grupo Grupo A/i.test(txt) && /Astie/.test(txt) && /Ferreiro/.test(txt) && !/\bDain\b(?! Katana)/.test(txt.replace('ficha de Dain', '')), 'a janela lista as outras fichas, o grupo primeiro: ' + txt.replace(/\n/g, ' | '));
    await P.screenshot({ path: __dirname + '/shot-dar378.png' });
    await P.locator('[data-darpara="pc_a"]').click(); await w(400);
    const d = await itens('pc_d'), a = await itens('pc_a');
    ok(d.length === 0, 'saiu da ficha do Dain');
    const k = a.find(x => x.nome === 'Katana de sombras');
    ok(a.length === 2 && k && k.id !== 'ka' && k.equipado === false && k.bonus.FOR === 12 && k.efeito === 'Corta sombras', 'chegou inteira e guardada na da Astie (id novo, sem trocar a dela): ' + j(k));
    ok(/foi para Astie/.test(await P.locator('.toast').last().innerText()), 'o aviso diz para quem foi');
    await P.locator('.toast button', { hasText: 'Desfazer' }).last().click(); await w(400);
    ok((await itens('pc_d')).some(x => x.nome === 'Katana de sombras' && x.id === 'ka' && !x.dado) && (await itens('pc_a')).length === 1, 'Desfazer devolve para o Dain');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'parou: ' + String(e.message).split('\n')[0]); }
  await t.close(); end();
})();
