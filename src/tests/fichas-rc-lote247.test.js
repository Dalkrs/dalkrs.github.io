// Lote 247: na Oficina → Raças e classes, todas podem ser editadas (as de antes: o nome e a Vida; a barra fica), o nome
// novo leva as habilidades junto, e "Transferir tudo…" passa as habilidades de uma para outra (na biblioteca e nas fichas).
const R = require('../../tc/rules.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
const pc = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' });
pc.habilidades = [{ id: 'h1', nome: 'Faro', tipo: 'Ativo', cat: 'raca', vin: 'Velha', custo: { b: 'Faro', v: 1 } }, { id: 'h2', nome: 'Garra', tipo: 'Ativo', cat: 'raca', vin: 'Velha' }];
const bib = { nome: 'Bib', arvores: [{ id: 'a_velha', nome: 'Velha', categoria: 'raca', nodes: [], vidaBase: 25 }, { id: 'a_nova', nome: 'Nova', categoria: 'raca', nodes: [], barraDef: { simples: true, nome: 'Brilho', max: 5 } }] };
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [pc], situacoes: [], tabelas: [], log: [], bib, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'rc247', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': JSON.stringify([{ id: 'hm1', nome: 'Faro', tipo: 'Ativo', cat: 'raca', vin: 'Velha' }]) } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => console.log('PERR', e.message));
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
  await passo('editar a de antes', async () => {
    await P.locator('[data-oaba="rc"]').click(); await w(300);
    ok(await P.locator('[data-rced="a_velha"]').count() === 1, 'a raça de antes tem o botão Editar');
    await P.locator('[data-rced="a_velha"]').click(); await w(200);
    ok(await P.locator('[data-rb]').isHidden(), 'nela a barra não aparece (é feita à mão)');
    await P.fill('[data-rn]', 'Velha Raposa'); await P.fill('[data-rvida]', '28'); await P.locator('[data-rok]').click(); await w(300);
    const r = await P.evaluate(() => ({ a: S.bib.arvores.find(x => x.id === 'a_velha'), v: S.personagens[0].habilidades.map(h => h.vin) }));
    ok(r.a.nome === 'Velha Raposa' && r.a.vidaBase === 28 && !r.a.barraDef, 'salva o nome e a Vida, sem mexer na barra: ' + j(r.a));
    ok(j(r.v) === j(['Velha Raposa', 'Velha Raposa']), 'o nome novo leva as habilidades da ficha junto');
  });
  await passo('transferir tudo', async () => {
    await P.locator('[data-rctr="a_velha"]').click(); await w(200);
    await P.selectOption('[data-trpara]', 'a_nova'); await P.locator('[data-trok]').click(); await w(300);
    const r = await P.evaluate(() => ({ v: S.personagens[0].habilidades.map(h => h.vin), b: JSON.parse(localStorage.getItem('tc:habBib') || '[]').map(h => h.vin) }));
    ok(j(r.v) === j(['Nova', 'Nova']) && j(r.b) === j(['Nova']), 'Transferir tudo: as habilidades passam para a Nova (ficha e biblioteca): ' + j(r));
  });
  await t.close(); end();
})();
