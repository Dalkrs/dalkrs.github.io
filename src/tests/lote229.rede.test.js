// Lote 229, numa mesa (TC_LOCAL=… no banco local): a aba Árvore de quem joga só aparece quando um personagem dele tem
// equipada uma árvore com habilidades (nós). Uma classe simples da Oficina (sem nós) não conta.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', w: 1300, h: 800, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1', 'tinycats:skills-de-arvore': '0' } })).page;
  const A = (await t.device({ name: 'dalmo', w: 1300, h: 800, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1', 'tinycats:skills-de-arvore': '0' } })).page;
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const temAba = () => A.evaluate(() => !document.getElementById('tab-arvore').hidden);
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha);
  const nome = 'Árvore 229 ' + Date.now().toString(36), cod = await criarMesaTela(M, nome);
  let apagada = false;
  try {
    await M.evaluate(() => { const D = TC.dados.col('documentos'); D.gravar('arvore:pacote', { dados: { nome: 'B', arvores: [{ id: 'aMonge', nome: 'Monge', categoria: 'classe', nodes: [{ id: 'n1', nome: 'Palma' }] }, { id: 'aPist', nome: 'Pistoleiro', categoria: 'classe', nodes: [] }] }, vis: 'mesa' }); });
    await A.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(A, c.jog1, c.senha); await entrarMesaTela(A, cod, 'Dalmo');
    const jog = await A.evaluate(() => TC.conta.usuario.id);
    await M.evaluate(id => TC.dados.col('personagens').gravar('pc_li', { nome: 'Li', ficha: { nome: 'Li' }, skills: { arvores: ['aPist'], pontos: {}, alocados: {} }, estado: {}, dono_id: id, vis: 'mesa', ordem: 0 }), jog);
    ok(await ate(() => A.evaluate(() => TC.dados.col('personagens').todas().some(l => l.id === 'pc_li'))), '(a ficha da Li, de Dalmo, chega a ele)');
    await A.waitForTimeout(800);
    ok(!(await temAba()), 'só com uma classe simples (sem nós), a aba Árvore não aparece');
    await M.evaluate(() => { const P = TC.dados.col('personagens'), l = P.pegar('pc_li'); P.gravar('pc_li', { skills: Object.assign({}, l.skills, { arvores: ['aPist', 'aMonge'] }) }); });
    ok(await ate(temAba), 'com uma árvore de habilidades (Monge), a aba Árvore aparece no Descanso');
    ok(await A.evaluate(() => document.getElementById('tab-arvore').closest('.grupo').dataset.g === 'descanso'), 'no Descanso');
    ok(await M.evaluate(() => document.getElementById('tab-arvore').hidden && !document.getElementById('tab-oficina').hidden), 'quem mestra continua com a aba Árvores, no Preparar');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
