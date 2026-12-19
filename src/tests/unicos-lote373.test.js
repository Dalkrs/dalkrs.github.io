// Lote 373: a aba Únicos (só de quem mestra): barras de contador (agora de máximo) ou de nível, com biblioteca, e o
// quadro na aba Mesa. Fora de uma mesa (quem usa mestra).
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const A = require('../../tc/aptidoes.js');
const j = JSON.stringify;
// a conta do contador
{ let r = A.mudar([], { t: 'nova', id: 'u1', n: 'Caudas', ct: true, max: 9, xp: 3, cor: '#ff8800' });
  ok(r.a.ct && r.a.xp === 3 && r.a.max === 9 && r.a.cor === '#ff8800', 'o contador: 3 de 9, com a cor');
  r = A.mudar(r.lista, { t: 'xp', id: 'u1', d: 20 }); ok(r.a.xp === 9 && !A.pronta(r.a), 'não passa do máximo e não "sobe de nível"');
  r = A.mudar(r.lista, { t: 'xp', id: 'u1', d: -50 }); ok(r.a.xp === 0, 'não fica abaixo de zero');
  const mo = A.moldeDaAptidao(r.a, 'm1'); ok(mo.ct && mo.cor === '#ff8800', 'o molde guarda o tipo e a cor');
  ok(A.doMolde(mo, 'u2').ct && A.doMolde(mo, 'u2').xp === 0, 'da biblioteca: o contador começa vazio'); }
const pc = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain' });
const estado = j({ v: 1, cfg: R.cfgPadrao(), personagens: [pc], situacoes: [], tabelas: [], log: [], bib: null, sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'unq', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms), E = fn => P.evaluate(fn);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
    ok(await P.locator('[data-abaficha="unicos"]').count() === 1, 'a aba Únicos (quem mestra)');
    await P.locator('[data-abaficha="unicos"]').click(); await w(300);
    ok(/Nenhuma barra única/.test(await P.locator('#painelUnq').innerText()), 'vazia: o convite');
    await P.locator('[data-unqnova]').click(); await w(200);
    await P.locator('[data-unqcriar]').click(); await w(200);
    await P.locator('[data-unqn]').fill('Caudas');
    ok(await P.locator('input[name="unqtipo"][value="ct"]').isChecked(), 'nasce como contador');
    await P.locator('[data-unqctmax]').fill('9'); await P.locator('[data-unqctv]').fill('3');
    await P.locator('[data-unqok]').click(); await w(300);
    const u = await E(() => S.personagens[0].estado.unq);
    ok(u && u[0].ct && u[0].max === 9 && u[0].xp === 3, 'criada: Caudas 3 de 9');
    if (process.env.TC_SCRATCH) await P.locator('#painelUnq').screenshot({ path: require('path').join(process.env.TC_SCRATCH, 'unq.png') });
    ok(await P.locator('#painelUnq .ctpontos i.on').count() === 3 && await P.locator('#painelUnq .ctpontos i').count() === 9, 'os 9 quadradinhos, 3 acesos');
    const k = 'pc_dain|' + u[0].id;
    await P.locator(`[data-unqxp="${k}|1"]`).click(); await w(200);
    ok(await E(() => S.personagens[0].estado.unq[0].xp) === 4, '+1: 4 de 9');
    await P.locator(`[data-unqconta="${k}"]`).fill('-2'); await P.locator(`[data-unqconta="${k}"]`).press('Enter'); await w(250);
    ok(await E(() => S.personagens[0].estado.unq[0].xp) === 2, '"−2": 2 de 9');
    // uma de nível
    await P.locator('[data-unqnova]').click(); await w(200);
    ok(/contador até 9/.test(await P.locator('.itjanela').innerText()), 'a biblioteca guarda a Caudas');
    await P.locator('[data-unqcriar]').click(); await w(200);
    await P.locator('[data-unqn]').fill('Linhagem do dragão');
    await P.locator('input[name="unqtipo"][value="nv"]').check(); await w(100);
    ok(await P.locator('[data-unqnvnums]').isVisible() && !(await P.locator('[data-unqctnums]').isVisible()), 'de nível: os campos de nível');
    await P.locator('[data-unqok]').click(); await w(300);
    ok(await E(() => S.personagens[0].estado.unq.length === 2 && !S.personagens[0].estado.unq[1].ct), 'a de nível');
    await E(() => { S.aba = 'mesa'; save(); render(); }); await w(400);
    ok(await P.locator('#unqMesa').count() === 1 && /Caudas/.test(await P.locator('#unqMesa').innerText()), 'o quadro na aba Mesa');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'parou: ' + e.message); }
  await t.close(); end();
})();
