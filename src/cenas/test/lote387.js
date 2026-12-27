// Lote 387: as poções do Dottore — ao invocar rola 2d8 sem repetir e abre a escolha da 3ª; marca usada; Preparar.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const TAB = ['Veneno', 'Cura', 'Loucura', 'Bomba', 'Impacto', 'Silêncio', 'Fogo', 'Congelante'];
  const id = await page.evaluate(TAB => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const pq = T.newToken(sc, c * 20, c * 12, { name: 'Mão' }); S.tx('q', () => S.add('tokens', pq));
    const pl = { de: pq.id, hab: { id: 'ed:dot', nome: 'Dottore' }, sp: { m: 'ponto', inv: { nome: 'Dottore', cor: '#553388', vida: 20, tam: 1, n: 1, t: 3, kit: { n: 'Poções', tab: TAB, r: 2, e: 1 } } }, x: c * 22, y: c * 12, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    return S.scene().tokens.find(k => k.name === 'Dottore').id;
  }, TAB);
  await w(500);
  const k1 = await page.evaluate(id => __tc.Store.get('tokens', id).kit, id);
  ok(k1 && k1.l.length === 2 && k1.l[0][0] !== k1.l[1][0], 'na invocação rolou 2 poções diferentes: ' + JSON.stringify(k1 && k1.l));
  const modal = await page.evaluate(() => { const m = document.querySelector('.modal'); return m ? { t: m.querySelector('.modal-t').textContent, dis: m.querySelectorAll('.kit-op:disabled').length, op: m.querySelectorAll('.kit-op').length } : null; });
  ok(modal && modal.op === 8 && modal.dis === 2, 'abriu a escolha da 3ª, com as 2 que já tem bloqueadas: ' + JSON.stringify(modal));
  await page.evaluate(() => { document.querySelector('.kit-op:not(:disabled)').click(); }); await w(50);
  await page.evaluate(() => { [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Pôr').click(); }); await w(150);
  const k2 = await page.evaluate(id => __tc.Store.get('tokens', id).kit, id);
  ok(k2.l.length === 3 && new Set(k2.l.map(x => x[0])).size === 3, 'agora tem 3 poções sem repetir: ' + JSON.stringify(k2.l));
  // o painel: clicar marca como usada
  await page.evaluate(id => { __tc.setSel([{ c: 'tokens', id }]); }, id); await w(200);
  const chips = await page.evaluate(() => document.querySelectorAll('.kit-chip').length);
  ok(chips === 3, 'o painel do token mostra as 3 poções: ' + chips);
  await page.evaluate(() => document.querySelector('.kit-chip').click()); await w(150);
  const k3 = await page.evaluate(id => __tc.Store.get('tokens', id).kit, id);
  ok(k3.l[0][1] === true, 'clicar marca a poção como usada');
  await page.evaluate(id => { const A = __tc.App, tk = __tc.Store.get('tokens', id); A.view.z = 2; A.view.x = tk.x - 200; A.view.y = tk.y - 150; __tc.Render.dirty && __tc.Render.dirty(); }, id); await w(300);
  await page.screenshot({ path: '/tmp/scr/l387.png' });
  // Preparar: tira as usadas e rola mais 2 (pode repetir)
  await page.evaluate(id => __tc.KitTok.preparar(id, false), id); await w(200);
  const k4 = await page.evaluate(id => __tc.Store.get('tokens', id).kit, id);
  ok(k4.l.length === 4 && k4.l.every(x => !x[1]), 'Preparar tirou a usada e pôs mais 2: ' + JSON.stringify(k4.l));
  ok(await page.evaluate(() => !!document.querySelector('.modal .kit-op')), 'e abriu a escolha de mais uma');
  // (lote 505) no grau em que se escolhem 2: 2 no dado + 2 escolhidas, sem repetir
  await page.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Depois').click()); await w(100);
  const id2 = await page.evaluate(TAB => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, h = TC.habilidades.norm({ id: 'hq', nome: 'D', tipo: 'Ativo', sp: { m: 'ponto', al: 8, inv: { nome: 'Dottore2', vida: 18, n: 1, t: 4, kit: { n: 'Poções', tab: TAB, r: 2, e: 1 } } }, graus: [{ pts: 10, mais: { ke: 1 } }] }), pl = { de: sc.tokens[0].id, hab: { id: 'ed:d2', nome: 'D' }, sp: TC.habilidades.efetiva(h, 1).sp, x: c * 24, y: c * 14, area: null, alvos: [] }; T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); return S.scene().tokens.find(k => k.name === 'Dottore2').id; }, TAB); await w(500);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => document.querySelector('.kit-op:not(:disabled):not(.on)').click()); await w(50); }
  await page.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Pôr').click()); await w(150);
  const k5 = await page.evaluate(id => __tc.Store.get('tokens', id).kit, id2); ok(k5.e === 2 && k5.l.length === 4 && new Set(k5.l.map(x => x[0])).size === 4, 'com o grau, 4 poções diferentes: ' + JSON.stringify(k5));
  // a projeção: o dono pode mudar só a lista
  const v = await page.evaluate(id => { const P = __tc.Proj, sc = __tc.Store.scene(), tk = sc.tokens.find(x => x.id === id); tk.owner = 'jog1'; const r = P.validar({ t: 'upd', c: 'tokens', id, p: { kit: { n: 'X', tab: ['a'], l: [[0, true]], r: 9, e: 9 } } }, 'jog1', Object.assign({}, sc, { perms: { condicoes: true, mover: true } })); return r && r.p.kit; }, id);
  ok(v && v.tab.length === 8 && v.n === 'Poções' && v.l[0][1] === true, 'o jogador dono muda só quais tem e quais usou: ' + JSON.stringify(v));
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
