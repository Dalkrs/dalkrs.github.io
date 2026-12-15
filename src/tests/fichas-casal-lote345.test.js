// Fichas, lote 345 (sem mesa): a situação do casal na aba Social (namorando, noivos, casados com a data, separados),
// valendo nas duas fichas; as datas no topo; o topo em festa e o aviso em cima da lista quando o aniversário (de
// nascimento ou de casamento) cai em até 3 dias do dia do mundo.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const pc = (id, nome, extra) => Object.assign(R.personagemPadrao(nome), { id, nome, level: 3 }, extra);
const dain = pc('pc_dain', 'Dain', { estado: { san: 80, conf: 60, rels: { r1: { alvo: 'pc_lia', nome: 'Lia', v: 40, rom: 3, o: 0 } } }, aniv: { d: 3, m: 0, a: 500 } });
const lia = pc('pc_lia', 'Lia', { estado: { san: 80, conf: 60, rels: { r2: { alvo: 'pc_dain', nome: 'Dain', v: 50, o: 0 } } } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [dain, lia], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-casal', w: 1300, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms), S0 = (fn, a) => P.evaluate(fn, a);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  // o dia do mundo: 1 de Alvorada, ano 530 (12 meses de 30 dias)
  await S0(() => { const ms = ['Alvorada', 'Degelo', 'Semeadura', 'Florada', 'Verdor', 'Solar', 'Colheita', 'Âmbar', 'Brumas', 'Geada', 'Vigília', 'Noite Longa'].map(nome => ({ nome, dias: 30 })); FichasMesa.calendario = () => ({ meses: ms, hoje: { d: 1, m: 0, a: 530 }, mapa: 'Teste' }); render(); });
  await w(300);
  await P.locator('#ficha [data-abaficha="social"]').click(); await w(300);
  ok(await P.locator('[data-relsit="r1"]').count() === 1, 'a linha com corações ganha a Situação');
  await P.locator('[data-relsit="r1"]').selectOption('casado'); await w(300);
  ok(await S0(() => S.personagens[0].par.r1.s) === 'casado', 'casado fica guardado na ficha');
  ok(await P.locator('[data-sitdata="r1"]').count() === 1, 'casado pede a data do casamento');
  await S0(() => { S.personagens[0].par.r1.d = { d: 2, m: 0, a: 520 }; save(); render(); }); await w(300);
  const topo = await P.locator('#resumo .datastopo').innerText().catch(() => '');
  ok(/Nasceu em/.test(topo) && /Casado com/.test(topo) && /Lia/.test(topo) && /desde/.test(topo), 'o topo mostra o nascimento e o casamento (' + topo.replace(/\s+/g, ' ') + ')');
  const festa = await P.locator('.festa-topo').innerText().catch(() => '');
  ok(/Amanhã: aniversário de casamento de Dain e Lia \(vai fazer 10 anos\)/.test(festa) && /Em 2 dias: aniversário de Dain \(vai fazer 30 anos\)/.test(festa), 'o topo em festa com a contagem');
  const aviso = await P.locator('#datasAviso').innerText().catch(() => '');
  ok(/casamento de Dain e Lia/.test(aviso) && /aniversário de Dain/.test(aviso), 'o aviso em cima da lista');
  // a outra ficha: vale também
  await P.locator('#lista .pc', { has: P.locator('.nm', { hasText: /^Lia$/ }) }).click(); await w(400);
  await P.locator('#ficha [data-abaficha="social"]').click().catch(() => {}); await w(200);
  ok(/Casado com/.test(await P.locator('#resumo .datastopo').innerText().catch(() => '')) && await P.locator('.festa-topo').count() === 1, 'a ficha da Lia também mostra o casamento e a festa');
  ok(await P.locator('[data-sitrow="r2"]').count() === 1 && /marcado por Dain/.test(await P.locator('[data-sitrow="r2"]').innerText()), 'na linha da Lia: casado, marcado por Dain');
  await P.locator('[data-relsit="r2"]').selectOption('ex'); await w(300);
  ok(await S0(() => R0 = TC.rules.parDe('pc_dain', S.personagens.map(p => ({ id: p.id, nome: p.nome, ficha: p })))[0].s) === 'ex', 'a Lia muda para separados: vale nas duas (a mais nova)');
  ok(await P.locator('.festa-topo').count() === 0, 'separados: sem festa de casamento');
  ok(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros[0] : ''));
  await t.close(); end();
})();
