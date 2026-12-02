// Lote 238, nas Fichas: as barras de classe de antes (Foco, Almas) viram uma Mana só, com o maior valor; e o editor de
// habilidades escolhe o tipo de dano (com a cor), a Proibida e o elemento.
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
const no = (id, nome) => ({ id, nome, tipo: 'keystone', pais: [], usos: [], desc: nome, graus: [{ custos: {}, texto: '' }] });
const bib = { nome: 'Bib', pools: [{ id: 'p1', nome: 'Pontos', cor: '#D9A441', padrao: 10 }], usos: [], naturezas: [],
  arvores: [{ id: 'cl_arq', nome: 'Arqueiro', categoria: 'classe', barraDef: { nome: 'Foco', max: 20, inicio: 4 }, nodes: [no('a0', 'Arco')] },
    { id: 'cl_nec', nome: 'Necromante', categoria: 'classe', barraDef: { nome: 'Almas', max: 20, inicio: 3 }, nodes: [no('n0', 'Almas')] }] };
const rui = Object.assign(R.personagemPadrao('Rui'), { id: 'pc_rui', nome: 'Rui', level: 5, barrasArv: 1, arvVistas: ['cl_arq', 'cl_nec'],
  recursos: [{ id: 'hp', nome: 'HP', fml: '100' }, { id: 'ba_arq', nome: 'Foco', fml: '20', comeca: '4', arvs: ['cl_arq'], cat: 'classe', comb: 'inicio' }, { id: 'ba_nec', nome: 'Almas', fml: '20', comeca: '3', arvs: ['cl_nec'], cat: 'classe', comb: 'inicio' }],
  estado: { rec: { ba_arq: 4, ba_nec: 11 } }, skills: { arvores: ['cl_arq', 'cl_nec'], pontos: { p1: 10 }, alocados: {} } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [rui], situacoes: [], tabelas: [], log: [], bib, sel: 'pc_rui', selSit: null, aba: 'fichas', grupos: [], skillsUI: { equipar: true, distribuir: true } });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-mana', w: 1300, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1500);
  await passo('a Mana', async () => {
    const f = await P.evaluate(() => { const p = S.personagens.find(x => x.id === 'pc_rui'); return { rec: p.recursos.map(r => [r.nome, r.arvs ? r.arvs.length : 0]), v: p.estado.rec, aviso: [...document.querySelectorAll('.toast')].map(x => x.innerText).join(' ') }; });
    const mana = f.rec.filter(r => r[0] === 'Mana');
    ok(mana.length === 1 && mana[0][1] === 2 && !f.rec.some(r => r[0] === 'Foco' || r[0] === 'Almas'), 'o Foco e as Almas viraram uma Mana só, das duas classes: ' + j(f.rec));
    ok(Object.values(f.v).includes(11) && Object.keys(f.v).length === 1, 'o maior valor de agora ficou (11): ' + j(f.v));
  });
  await passo('o editor', async () => {
    await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
    const novo = P.locator('button', { hasText: /Nova habilidade/ }).first();
    await novo.click(); await w(400);
    await P.fill('.wz-nome', 'Bola de Fogo'); await P.locator('[data-wzvai]').click(); await w(250);   // → De quem é
    await P.locator('[data-wzvai]').click(); await w(250);                                             // → O que faz
    ok(await P.locator('.wz-td [data-wz="td"]').count() === 4 && await P.locator('[data-wz="el"]').count() === 11, 'o passo "O que faz" pergunta o tipo de dano (nenhum + 3) e o elemento (nenhum + 10)');
    await P.locator('[data-wz="td"][data-v="canal"]').click(); await P.locator('[data-wz="el"][data-v="FOGO"]').click(); await P.locator('[data-wz="proib"]').click(); await w(200);
    const r = await P.evaluate(() => ({ td: !!document.querySelector('[data-wz="td"][data-v="canal"].on'), el: !!document.querySelector('[data-wz="el"][data-v="FOGO"].on'), pr: !!document.querySelector('[data-wz="proib"].on') }));
    ok(r.td && r.el && r.pr, 'Canalização, Fogo e Proibida marcados: ' + j(r));
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l238-editor.png' });
    for (let i = 0; i < 5; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
    const h = await P.evaluate(() => Object.keys(localStorage).join(','));
    const salvo = await P.evaluate(() => { let L = []; try { L = JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { L = []; } L = [].concat(L || [], ...(S.personagens || []).map(p => p.habilidades || [])); return L.find(x => x && x.nome === 'Bola de Fogo') || null; });
    ok(salvo && salvo.td === 'canal' && salvo.el === 'FOGO' && salvo.proib === true, 'salva com o tipo, o elemento e a Proibida: ' + j(salvo) + (salvo ? '' : ' ' + h));
  });
  await passo('a pergunta antes de fechar (lote 241)', async () => {
    await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
    await P.locator('button', { hasText: /Nova habilidade/ }).first().click(); await w(400);
    await P.fill('.wz-nome', 'Estática das Sombras'); await w(100);
    await P.mouse.click(5, 5); await w(300);
    ok(await P.locator('.jsair').count() === 1 && await P.locator('.itjanela').count() === 1, 'clicar fora não fecha: pergunta "Fechar sem terminar?"');
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l241-fechar.png' });
    await P.locator('.jsair [data-js="cont"]').click(); await w(150);
    ok(await P.locator('.jsair').count() === 0 && await P.locator('.itjanela').count() === 1, '"Continuar editando" volta para a tela, com tudo');
    // o custo: "Ela se mantém?"
    for (let i = 0; i < 4; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
    await P.locator('[data-wz="cb"][data-v="Mana"]').click(); await w(150);
    await P.locator('[data-wz="man"][data-v="1"]').click(); await w(150);
    ok(await P.locator('[data-wz="man"][data-v="1"].on').count() === 1, 'no Custo: "Sim, se mantém", com o custo por turno');
    await P.keyboard.press('Escape'); await w(200);
    await P.locator('.jsair [data-js="salvar"]').click(); await w(400);
    const salvo = await P.evaluate(() => { let L = []; try { L = JSON.parse(localStorage.getItem('tc:habBib') || '[]'); } catch (e) { L = []; } return (L || []).find(x => x && x.nome === 'Estática das Sombras') || null; });
    ok(await P.locator('.itjanela').count() === 0 && salvo && salvo.man === 1 && salvo.custo && salvo.custo.b === 'Mana', '"Salvar e fechar" guarda até onde foi (com o "se mantém"): ' + j(salvo && { man: salvo.man, custo: salvo.custo }));
  });
  await t.close(); end();
})();
