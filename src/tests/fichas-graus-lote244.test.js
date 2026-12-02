// Lote 244: a ordem dos graus do Bruno (Básico → Avançado → Supremo → Absoluto; o Overdrive abre no Absoluto), a
// habilidade antiga de 4 graus convertida (o Elite vira o Supremo; o Supremo antigo soma no Absoluto), a barra do
// Overdrive à mão (Encher, Esvaziar, ±1) e as condições e a área que cada grau muda.
const R = require('../../tc/rules.js');
const Hb = require('../../tc/habilidades.js');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
// a conversão (sem navegador)
{
  const h = Hb.norm({ nome: 'Lança', sp: { m: 'alvo', al: 6, d: 1 }, graus: [{ pts: 5, txt: 'a' }, { pts: 10, txt: 'elite' }, { pts: 20, txt: 'abs', mais: { d: 1 } }, { pts: 40, txt: 'sup', mais: { al: 2 } }], od: { txt: 'chuva de gelo' } });
  ok(j(Hb.GRAUS) === j(['Básico', 'Avançado', 'Supremo', 'Absoluto']), 'a ordem: Básico, Avançado, Supremo, Absoluto');
  ok(h.graus.length === 3 && h.graus[1].txt === 'elite' && h.graus[2].txt === 'abs sup' && h.graus[2].pts === 20 && j(h.graus[2].mais) === j({ d: 1, al: 2 }), 'a antiga de 4 graus: o Elite vira o Supremo, e o Supremo antigo soma no Absoluto: ' + j(h.graus));
  ok(Hb.temOd(h, 20) && !Hb.temOd(h, 19), 'o Overdrive abre ao chegar no Absoluto');
  const c = Hb.norm({ nome: 'Raio', sp: { m: 'alvo', al: 6, d: 1, c: [['lento', 1, null, 'a']] }, graus: [{ pts: 5, c: [['eletrizado', 2, null, 'a']] }, { pts: 9, tira: ['lento'], c: [['paralisia', 1, null, 'a']], sp: { f: 'circ', r: 2 } }, { pts: 20 }] });
  ok(j(Hb.efetiva(c, 1).sp.c.map(x => x[0])) === j(['lento', 'eletrizado']) && j(Hb.efetiva(c, 2).sp.c.map(x => x[0])) === j(['eletrizado', 'paralisia']) && Hb.efetiva(c, 2).sp.f === 'circ', 'cada grau põe, troca e tira condições, e muda a área');
}
const pc = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_d' });
pc.habilidades = [{ id: 'hl', nome: 'Lança de Gelo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 3 }, sp: { m: 'alvo', al: 6, d: 1, c: [['lento', 1, null, 'a']] },
  graus: [{ pts: 5, txt: 'a' }, { pts: 10, txt: 'elite' }, { pts: 20, txt: 'abs' }, { pts: 40, txt: 'sup' }], od: { txt: 'chuva de gelo', max: 6, uso: 1 } }];
pc.estado = Object.assign({}, pc.estado || {}, { hab: { hl: { u: 25, o: 2 } } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [pc], situacoes: [], tabelas: [], log: [], bib: { nome: 'Bib', arvores: [] }, sel: 'pc_d', aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'graus244', w: 1300, h: 950, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  P.on('pageerror', e => console.log('PERR', e.message));
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const pr = () => P.evaluate(() => S.personagens[0].estado.hab.hl);
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await passo('a ficha', async () => {
    await P.locator('#ficha [data-abaficha="habs"]').click(); await w(400);
    const card = P.locator('.hb-card', { hasText: 'Lança de Gelo' });
    ok(await card.count() === 1 && /Absoluto/.test(await card.locator('.hb-grau').first().innerText()), 'na ficha, com 25 usos, a habilidade está no Absoluto');
    await card.locator('[data-hbod][data-v="cheio"]').click(); await w(300);
    ok((await pr()).o === 6, 'Encher: o Overdrive fica cheio (6 de 6)');
    await P.locator('.hb-card', { hasText: 'Lança de Gelo' }).locator('[data-hbod][data-v="-1"]').click(); await w(300);
    ok((await pr()).o === 5, '−1: 5 de 6');
    await P.locator('.hb-card', { hasText: 'Lança de Gelo' }).locator('[data-hbod][data-v="vazio"]').click(); await w(300);
    ok((await pr()).o === 0, 'Esvaziar: 0');
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l244-ficha.png' });
  });
  await passo('o editor', async () => {
    await P.locator('.hb-card', { hasText: 'Lança de Gelo' }).locator('[data-hbed]').click(); await w(500);
    for (let i = 0; i < 5; i++) { await P.locator('[data-wzvai]').click(); await w(200); }
    const nomes = await P.locator('.wz-grau .hb-grau').allInnerTexts();
    ok(j(nomes) === j(['Básico', 'Avançado', 'Supremo', 'Absoluto', 'Overdrive']), 'o passo Graus na ordem nova: ' + j(nomes));
    const g0 = P.locator('.wz-grau[data-gi="0"]');
    await g0.locator('summary', { hasText: 'Condições' }).click(); await w(100);
    await g0.locator('[data-gcadd]').selectOption('eletrizado'); await w(200);
    await P.locator('.wz-grau[data-gi="1"] summary', { hasText: 'Condições' }).click(); await w(100);
    await P.locator('.wz-grau[data-gi="1"] [data-gtira][data-v="lento"]').click(); await w(200);
    await P.locator('.wz-grau[data-gi="1"] summary', { hasText: 'Mudar onde pega' }).click(); await w(100);
    await P.locator('.wz-grau[data-gi="1"] [data-wz="gs1f"][data-v="circ"]').click(); await w(200);
    if (process.env.TC_SCRATCH) await P.screenshot({ path: process.env.TC_SCRATCH + '/fotos/l244-graus.png', fullPage: true });
    await P.locator('[data-wzvai]').click(); await w(300);
    ok(/Eletrizado/.test(await P.locator('.wz-corpo, .wz').first().innerText()), 'o Pronto mostra o que o grau põe');
    await P.locator('[data-wzvai]').click(); await w(500);
    const h = await P.evaluate(() => S.personagens[0].habilidades.find(x => x.id === 'hl'));
    ok(h.graus.length === 3 && j(h.graus[0].c) === j([['eletrizado', 1, null, 'a']]) && j(h.graus[1].tira) === j(['lento']) && h.graus[1].sp && h.graus[1].sp.f === 'circ', 'salva as condições e a área de cada grau: ' + j(h.graus.map(g => ({ c: g.c, tira: g.tira, sp: g.sp }))));
  });
  await t.close(); end();
})();
