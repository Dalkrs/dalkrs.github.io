// Lote 524, na mesa: a invocação herda da ficha de verdade, com o equipamento ou só o base (inclusive esquiva e defesas).
const { start, checker } = require('./lib'), { contas, entrar, loginTela, criarMesaTela, apagarMesaTela } = require('./contas'), { ok, end } = checker();
(async () => {
  const t = await start({ net: true }), c = contas(); { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page, ate = async (fn, ms = 40000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (_) { /* recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(250); } };
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await M.waitForTimeout(1500); await loginTela(M, c.mestre, c.senha); const mesa = 'Cenas L524 ' + Date.now().toString(36); await criarMesaTela(M, mesa, { semCodigo: false });
  try {
    await M.locator('#tab-cenas').click(); let C = null; ok(await ate(async () => { C = M.frame({ url: /\/cenas\// }); return C && await C.evaluate(() => !!window.__tc && __tc.Nuvem.modo() === 'mestre'); }), '(nas Cenas)');
    await M.evaluate(() => { const R = TC.rules; TC.dados.col('personagens').gravar('pc_dn', { nome: 'Dain', dono_id: null, vis: 'mesa', ordem: 0, skills: {}, estado: {}, ficha: Object.assign(R.personagemPadrao('Dain', 'pc_dn'), { atrMan: { FOR: 20, DES: 15, VIT: 10, CAN: 25, AGI: 12 }, defesas: { DFF: 3 }, itens: [{ id: 'i1', nome: 'Manto', tipo: 'peitoral', equipado: true, bonus: { CAN: 5, DFF: 4, ESQ: 6 } }] }) }); });
    ok(await ate(() => C.evaluate(() => !!__tc.Fichas.get('pc_dn'))), 'a ficha chega');
    const r = await C.evaluate(() => { const T = __tc, S = T.Store, sc = S.scene(), cl = sc.cell, a = T.newToken(sc, cl * 5, cl * 5, { name: 'Dain', char: 'pc_dn' }); S.tx('a', () => S.add('tokens', a)); const l = Object.fromEntries(T.Fichas.atributosTodos(S.get('tokens', a.id)).map(x => [x[0], [x[2], x[3]]])), out = { l };
      for (const fo of ['t', 'b']) { const pl = { de: a.id, hab: { id: 'ed:' + fo, nome: 'Inv ' + fo }, sp: { m: 'ponto', inv: { nome: 'Inv ' + fo, vida: 20, tam: 1, n: 1, t: 3, atr: { k: 'jogador', fo, m: { FOR: ['CAN', 20], DFF: ['DFF', 0], ESQ: ['ESQ', 0] } } } }, x: cl * 8, y: cl * 5, area: null, alvos: [] }; T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); const m = S.scene().tokens.find(x => x.name === 'Inv ' + fo); out[fo] = m && m.atr; } return out; });
    ok(r.l.CAN.join() === '30,25' && r.l.DFF.join() === '7,3' && r.l.ESQ[0] - r.l.ESQ[1] === 6, 'os dois valores: ' + JSON.stringify(r.l)); ok(r.t.FOR === 36 && r.t.DFF === 7 && r.b.FOR === 30 && r.b.DFF === 3 && r.t.ESQ - r.b.ESQ === 6, 'com e sem o equipamento: ' + JSON.stringify([r.t, r.b]));
  } finally { await apagarMesaTela(M, mesa).catch(e => console.log('mesa de teste não apagada: ' + e.message)); await t.close(); }
  end();
})().catch(e => { console.error(e); process.exit(1); });
