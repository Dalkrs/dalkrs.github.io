// (lote 241) O encantamento que se mantém: a condição não acaba sozinha; no turno seguinte, Manter paga a Mana; quem não
// paga (ou não pode pagar) perde o encantamento.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const id = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Sombria' });
    Store.tx('Criar', () => Store.add('tokens', a));
    const tn = JSON.parse(JSON.stringify(sc.turn)); tn.on = true; tn.round = 1; Store.tx('Turnos', () => Store.scn({ turn: tn }));
    return a.id;
  });
  await ev(id => { const { Store, HabAcao } = __tc; return HabAcao.comecar({}, Store.get('tokens', id), { v: 1e9 }, { id: 'ed:est', hid: 'est', nome: 'Estática das Sombras', man: 1, sp: { m: 'si', c: [['invisivel', 2, '', 's']] }, custo: 0, desc: 'x' }, () => {}); }, id);
  await w(300);
  // a janela Resolver pode abrir: confirma
  const ap = page.locator('.ha-janela .modal-a button', { hasText: 'Aplicar' }); if (await ap.count()) await ap.click();
  await w(300);
  const c = await ev(id => { const t = __tc.Store.get('tokens', id); return { conds: t.conds, i: t.cinfo && t.cinfo.invisivel }; }, id);
  chk(c.conds.includes('invisivel') && c.i && c.i.enc === 'est' && !c.i.d && c.i.encR === 1 && c.i.encC === 1, 'a condição do encantamento não tem duração e guarda quem mantém: ' + JSON.stringify(c));
  const L1 = await ev(id => __tc.PainelBarras._encsDe(__tc.Store.get('tokens', id)), id);
  chk(L1.length === 1 && L1[0].pago && L1[0].nome === 'Estática das Sombras', 'na rodada em que lançou, ele está pago');
  // rodada 2: deve pagar
  await ev(() => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.round = 2; Store.tx('R2', () => Store.scn({ turn: tn })); });
  const L2 = await ev(id => __tc.PainelBarras._encsDe(__tc.Store.get('tokens', id)), id);
  chk(L2.length === 1 && !L2[0].pago, 'na rodada seguinte, ele pede para manter');
  await ev(id => __tc.PainelBarras.mexerEnc(id, 'est', 'manter'), id);
  const L3 = await ev(id => __tc.PainelBarras._encsDe(__tc.Store.get('tokens', id)), id);
  chk(L3.length === 1 && L3[0].pago, 'Manter: fica pago nesta rodada');
  await ev(() => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.round = 3; Store.tx('R3', () => Store.scn({ turn: tn })); });
  // o fim do turno sem pagar: acaba
  await ev(id => __tc.PainelBarras._encsNaVez([__tc.Store.get('tokens', id)], 'fim'), id);
  const c2 = await ev(id => __tc.Store.get('tokens', id).conds, id);
  chk(!c2.includes('invisivel'), 'sem pagar até o fim do turno, o encantamento acaba (a condição sai)');
  console.log(fail ? `${ok} verificações passaram, ${fail} falharam` : `${ok} verificações passaram`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
