// Lote 290, nas Fichas: toda classe começa a Mana em 4; o personagem especial (o "Começa em" mudado na ficha) fica no dele.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
const no = (id, nome) => ({ id, nome, tipo: 'keystone', pais: [], usos: [], desc: nome, graus: [{ custos: {}, texto: '' }] });
const bib = { nome: 'Bib', pools: [{ id: 'p1', nome: 'Pontos', cor: '#D9A441', padrao: 10 }], usos: [], naturezas: [],
  arvores: [{ id: 'cl_mago', nome: 'Mago', categoria: 'classe', barraDef: { nome: 'Mana', max: 20, inicio: 6 }, nodes: [no('m0', 'Magia')] }] };
const pc = (id, nome, mao) => Object.assign(R.personagemPadrao(nome), { id, nome, level: 5, barrasArv: 1, arvVistas: ['cl_mago'],
  recursos: [{ id: 'hp', nome: 'HP', fml: '100' }, Object.assign({ id: 'ba_mago', nome: 'Mana', fml: '20', comeca: '6', arvs: ['cl_mago'], cat: 'classe', comb: 'inicio', arvDef: 'Mana|0|20|6|inicio' }, mao ? { comecaMao: true } : {})],
  estado: { rec: { ba_mago: 6 } }, skills: { arvores: ['cl_mago'], pontos: { p1: 10 }, alocados: {} } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [pc('pc_eli', 'Eli', true), pc('pc_rui', 'Rui', false)], situacoes: [], tabelas: [], log: [], bib, sel: 'pc_eli', selSit: null, aba: 'fichas', grupos: [], skillsUI: { equipar: true, distribuir: true } });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-mana290', w: 1300, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await P.waitForTimeout(1200);
  await P.evaluate(() => { for (const id of ['pc_rui']) { S.sel = id; } }); await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await P.waitForTimeout(600);
  await P.evaluate(() => { if (window.selecionar) selecionar('pc_rui'); });
  const r = await P.evaluate(() => { for (const p of S.personagens) { if (typeof barrasDeArvore === 'function') barrasDeArvore(p); } return S.personagens.map(p => ({ n: p.nome, c: p.recursos.find(x => x.nome === 'Mana').comeca, v: p.estado.rec.ba_mago })); });
  ok(r.find(x => x.n === 'Rui').c === '4' && r.find(x => x.n === 'Rui').v === 4, 'o Rui (mago comum) começa em 4, e o valor de agora foi junto: ' + j(r));
  ok(r.find(x => x.n === 'Eli').c === '6' && r.find(x => x.n === 'Eli').v === 6, 'a Eli (caso especial da ficha) fica em 6: ' + j(r));
  await t.close(); end();
})();
