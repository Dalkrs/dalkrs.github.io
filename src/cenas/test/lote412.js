// Bateria do lote 412 (as Cenas): a sobrevida das habilidades (número ou %, em quem usa ou nos alvos, por rodadas ou até o
// fim do combate; o mestre escolhe se soma ou fica a maior) e a invocação com atributos (próprios ou herdados) e ataques.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const clica = async (txt) => { await page.waitForSelector(`.modal button:has-text("${txt}")`, { timeout: 4000 }); await page.click(`.modal button:has-text("${txt}")`); await page.waitForTimeout(250); };
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); });
    const vida = (v) => T.barDefaults ? null : null;
    const a = T.newToken(sc, c * 10, c * 10, { name: 'Clériga' }), b = T.newToken(sc, c * 13, c * 10, { name: 'Guarda' });
    S.tx('a', () => { S.add('tokens', a); S.add('tokens', b); });
    const fixa = (id, v, m) => { const k = S.get('tokens', id); const i = k.bars.findIndex(x => /vida|hp/i.test(x.n || '') ) >= 0 ? k.bars.findIndex(x => /vida|hp/i.test(x.n || '')) : 0; S.tx('v', () => S.upd('tokens', id, { bars: k.bars.map((x, j) => (j === i ? Object.assign({}, x, { v, m, on: true }) : x)) })); };
    fixa(a.id, 30, 30); fixa(b.id, 40, 40);
    return { a: a.id, b: b.id };
  });
  const svDe = id => page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id), v = T.barraDaVida(k.bars); return { x: (v && v.x) || 0, svd: k.svd || null }; }, id);
  const usa = (sp, alvos) => page.evaluate(([a, sp, alvos]) => { const T = __tc, k = T.Store.get('tokens', a); const pl = { de: a, hab: { id: 'ed:x', nome: 'Bênção' }, sp, x: k.x, y: k.y, area: null, alvos: alvos || [] }; T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); }, [ids.a, sp, alvos]);
  // 1. sobrevida em quem usa: 15 por 2 rodadas
  await usa({ m: 'si', sv: { k: 'n', v: 15, em: 'si', dur: 2 } });
  let s1 = await svDe(ids.a);
  ok(s1.x === 15 && s1.svd && s1.svd.r === 2, 'sobrevida 15 em quem usa, por 2 rodadas: ' + JSON.stringify(s1));
  // 2. de novo: o mestre escolhe somar
  await usa({ m: 'si', sv: { k: 'n', v: 15, em: 'si', dur: 2 } }); await clica('Somar');
  s1 = await svDe(ids.a); ok(s1.x === 30, 'somou: 30 — ' + s1.x);
  // 3. menor, fica a maior
  await usa({ m: 'si', sv: { k: 'n', v: 10, em: 'si', dur: -1 } }); await clica('Fica a maior');
  s1 = await svDe(ids.a); ok(s1.x === 30 && s1.svd && s1.svd.c, 'ficou a maior (30), até o fim do combate: ' + JSON.stringify(s1));
  // 4. % da Vida máxima no alvo
  await usa({ m: 'alvo', al: 6, sv: { k: 'p', v: 25, em: 'alvos', dur: 1 } }, [ids.b]);
  let s2 = await svDe(ids.b); ok(s2.x === 10 && s2.svd && s2.svd.r === 1, '25% de 40 no alvo = 10, por 1 rodada: ' + JSON.stringify(s2));
  // 5. a rodada passa: a do alvo acaba; a de quem usa (até o fim do combate) fica
  await page.evaluate(([a, b]) => { const T = __tc, S = T.Store; T.Act.turnAdd([S.get('tokens', a), S.get('tokens', b)]); }, [ids.a, ids.b]);
  await page.evaluate(() => { const T = __tc; T.Act.turnStep(1); T.Act.turnStep(1); T.Act.turnStep(1); });
  s2 = await svDe(ids.b); s1 = await svDe(ids.a);
  ok(s2.x === 0 && !s2.svd, 'a de 1 rodada acabou: ' + JSON.stringify(s2));
  ok(s1.x === 30, 'a até o fim do combate continua: ' + s1.x);
  // 6. invocação com atributos próprios e ataques
  const inv1 = await page.evaluate((a) => { const T = __tc, S = T.Store, k = S.get('tokens', a);
    const pl = { de: a, hab: { id: 'ed:m', nome: 'Marionete' }, sp: { m: 'ponto', inv: { nome: 'Arlequim', vida: 20, tam: 1, n: 1, t: 3, atr: { k: 'proprio', v: { FOR: 18, AGI: 12 } }, atk: [{ n: 'Lâmina', k: 'corpo', a: 'FOR', dn: 2 }, { n: 'Faca', k: 'dist', a: 'AGI', dn: 1, al: 6 }] } }, x: k.x + 200, y: k.y, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const m = S.scene().tokens.find(x => x.name === 'Arlequim');
    return { atr: m && m.atr, atk: m && m.atk, notes: m && m.notes, rol: m ? T.Fichas.rolaveis(m).map(x => x[0] + x[2]).join() : '', dano: m ? T.Fichas.atributosDeDano(m).map(x => x[0]).join() : '', pode: m ? T.Fichas.podeRolar(m) : null, lig: m ? T.Fichas.ligado(m) : null };
  }, ids.a);
  console.log(JSON.stringify(inv1));
  ok(inv1.atr && inv1.atr.FOR === 18 && inv1.atr.AGI === 12, 'atributos próprios no token');
  ok(inv1.atk && inv1.atk.length === 2 && /Lâmina/.test(inv1.notes) && /Faca/.test(inv1.notes), 'os ataques no token e na nota');
  ok(inv1.rol === 'FOR18,AGI12' && inv1.lig && inv1.pode, 'rola pelos atributos dela: ' + inv1.rol);
  // 7. herdados: Força dela = CAN de quem invoca +20%; Destreza = VIT −50%; pergunta com/sem equipamento
  await page.evaluate((a) => { const T = __tc, S = T.Store, k = S.get('tokens', a);
    window.__adD = T.Fichas.atributosDeDano; window.__adT = T.Fichas.atributosTodos; T.Fichas.atributosTodos = t => T.Fichas.atributosDeDano(t); T.Fichas.atributosDeDano = t => (t.id === a ? [['FOR', 'Força', 10, 8], ['DES', 'Destreza', 10, 8], ['VIT', 'Vitalidade', 20, 16], ['CAN', 'Canalização', 50, 40], ['AGI', 'Agilidade', 10, 8]] : window.__adD(t));
    const pl = { de: a, hab: { id: 'ed:m2', nome: 'Marionete' }, sp: { m: 'ponto', inv: { nome: 'Colombina', vida: 20, tam: 1, n: 1, t: 3, atr: { k: 'jogador', m: { FOR: ['CAN', 20], DES: ['VIT', -50] } } } }, x: k.x + 300, y: k.y, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); }, ids.a);
  await clica('Com o equipamento');
  const inv2 = await page.evaluate(() => { __tc.Fichas.atributosDeDano = window.__adD;  __tc.Fichas.atributosTodos = window.__adT; const m = __tc.Store.scene().tokens.find(x => x.name === 'Colombina'); return m && m.atr; });
  ok(inv2 && inv2.FOR === 60 && inv2.DES === 10, 'herdou: FOR 60 (CAN 50 +20%), DES 10 (VIT 20 −50%): ' + JSON.stringify(inv2));
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
