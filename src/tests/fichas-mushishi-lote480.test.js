// Lote 480: toda Kitsune é Mushishi por natureza — a classe aparece marcada, a Atravessar entra uma vez só, e as novas de Mushishi ficam para dar.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const novo = (n, id, arv) => Object.assign(R.personagemPadrao(n), { id, skills: { arvores: arv, alocados: {}, pontos: {} } });
const bib = { nome: 'Bib', arvores: [{ id: 'a_kitsune_ayto', nome: 'Kitsune Ayto', categoria: 'raca', nodes: [] }, { id: 'a_kitsune_nirus', nome: 'Kitsune Nirus', categoria: 'raca', nodes: [] }, { id: 'a_hum', nome: 'Humano', categoria: 'raca', nodes: [] }, { id: 'a_mushishi', nome: 'Mushishi', categoria: 'classe', especial: true, nodes: [], barraDef: { simples: true, nome: 'Mana', max: 20 } }] };
const habs = [{ id: 'hm_mushatrv', nome: 'Atravessar', tipo: 'Ativo', cat: 'classe', vin: 'Mushishi', autor: 'mestre', sp: { m: 'si', ge: { g: 'espirito', r: 3 } } }, { id: 'hm_novo', nome: 'Passo Fino', tipo: 'Ativo', cat: 'classe', vin: 'Mushishi', autor: 'mestre' }];
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [novo('Dain', 'pk', ['a_kitsune_ayto']), novo('Zé', 'ph', ['a_hum']), novo('Amia', 'pn', ['a_kitsune_nirus'])], situacoes: [], tabelas: [], log: [], bib, sel: 'pk', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start(); const { page: P } = await t.device({ name: 'mu480', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': JSON.stringify(habs) } });
  const errs = []; P.on('pageerror', e => errs.push(e.message)); const w = ms => P.waitForTimeout(ms);
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  const de = i => P.evaluate(i => (S.personagens[i].habilidades || []).map(h => h.nome).join(), i);
  ok(await de(0) === 'Atravessar', 'a Kitsune ganhou a Atravessar: ' + await de(0)); ok(await de(1) === '', 'o Humano não'); ok(await de(2) === '' && await P.evaluate(() => !FichasHabs.porNatureza(S.personagens[2]).length), 'a Kitsune Nirus não');
  const rc = await P.evaluate(() => blocoRacaClasse(S.personagens[0], { arvores: ['a_kitsune_ayto'] })); ok(/por natureza/.test(rc) && /disabled/.test(rc), 'a classe aparece marcada, por natureza'); ok(!/por natureza/.test(await P.evaluate(() => blocoRacaClasse(S.personagens[1], { arvores: ['a_hum'] }))), 'no Humano, não');
  ok(/Passo Fino/.test(await P.evaluate(() => FichasHabs.painel(S.personagens[0]))), 'a nova de Mushishi fica disponível para dar');
  await P.evaluate(() => { S.personagens[0].habilidades = []; save(); renderFicha(); FichasHabs.conferir(); }); await w(300); ok(await de(0) === '', 'o mestre tirou: não volta sozinha');
  ok(!errs.length, 'sem erros ' + errs.slice(0, 2)); await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
