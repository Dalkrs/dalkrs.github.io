// (lote 432) As armadilhas e as ações: o Zanni invocado traz as ações do grau; o A mostra Ataques, Armadilhas e Habilidades; a
// armadilha fica armada, só o dono e o mestre veem; o inimigo que pisa (ou passa por cima) dispara, para em cima, e o mestre
// confirma; o aliado não dispara; uma por turno; o máximo no mapa; some com quem pôs; o monstro do mestre também põe.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 250), errs = []; page.on('pageerror', e => errs.push(e.message));
  const foto = x => (process.env.FOTOS ? page.screenshot({ path: process.env.FOTOS + '/l434-' + x + '.png' }) : 0);
  const ids = await ev(async () => { const { Store, newToken, HabAcao } = __tc, sc = Store.scene(), H = window.TC.habilidades, c = sc.cell; sc.tokens = []; sc.walls = []; sc.effects = []; if (!Store.S.players.some(p => p.id === 'pl_d')) Store.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' }, { id: 'pl_x', name: 'Outro', color: '#aa5' });
    const dain = newToken(sc, 4 * c, 6 * c, { name: 'Dain', owner: 'pl_d' }), gob = newToken(sc, 12 * c, 6 * c, { name: 'Goblin' }), ali = newToken(sc, 4 * c, 10 * c, { name: 'Amia', owner: 'pl_x' });
    Store.tx('Criar', () => { for (const x of [dain, gob, ali]) Store.add('tokens', x); }); const M = nome => H.MODELOS.find(m => m.nome === nome);
    const z = H.norm({ nome: 'Marionete: Zanni', sp: { m: 'ponto', al: 6, inv: { nome: 'Zanni', vida: 8, t: 9, atr: { k: 'proprio', v: { CAN: 30 } }, atk: [{ n: 'Facada', k: 'corpo', a: 'DES', dn: 1 }], acoes: [{ g: 0, h: M('Armadilha de Urso') }, { g: 0, h: M('Armadilha de Adagas') }, { g: 2, h: M('Caixa Mágica') }, { g: 0, h: { nome: 'Camuflar', sp: { m: 'si', c: [['invisivel', 2, null, 's']] } } }] } } });
    HabAcao.comecar({}, Store.get('tokens', dain.id), { v: 1e9 }, { id: 'ed:z', nome: z.nome, sp: H.efetiva(z, 0).sp, custo: 0, desc: '' }, () => {}); HabAcao.clique({ x: 6.5 * c, y: 6.5 * c });
    return { dain: dain.id, gob: gob.id, ali: ali.id, c }; });
  await w(); const zid = await ev(() => { const z = __tc.Store.scene().tokens.find(t => t.name === 'Zanni'); return z && z.id; });
  ok(zid && await ev(id => __tc.Store.get('tokens', id).acoes.map(y => y.h.nome).join(), zid) === 'Armadilha de Urso,Armadilha de Adagas,Camuflar', 'o Zanni nasce com as ações do grau Básico');
  await ev(id => __tc.Ataque.atacar(__tc.Store.get('tokens', id)), zid); await w();
  ok((await page.locator('.modal .atq-tit').allInnerTexts()).join() === 'Ataques,Armadilhas,Habilidades' && await page.locator('.atq-arma', { hasText: 'Facada' }).count() === 1, 'o A mostra os três blocos, com o ataque dele'); await foto('menu');
  await page.locator('.atq-acao', { hasText: 'Urso' }).click(); await w();
  await ev(c => __tc.HabAcao.clique({ x: 8.5 * c, y: 6.5 * c }), ids.c); await w();
  const arm = () => ev(() => __tc.Store.scene().tokens.filter(t => t.armd).map(t => ({ id: t.id, p: t.prop, e: t.est, h: !!t.hidden, d: t.armd.dono, de: t.armd.de, x: t.x / __tc.Store.scene().cell, y: t.y / __tc.Store.scene().cell, n: t.name, can: t.atr && t.atr.CAN })));
  let a = await arm(); ok(a.length === 1 && a[0].p === 'armadilha' && a[0].e === 'armada' && !a[0].h && a[0].d === 'pl_d' && a[0].x === 8 && a[0].y === 6 && a[0].can === 30, 'a armadilha de urso armada no quadrado, do Dalmo, com os números do Zanni — ' + JSON.stringify(a));
  const vis = v => ev(([v, id]) => { const { App, Store, Armadilhas } = __tc, o = App.viewer; App.viewer = v; const r = Armadilhas.ve(Store.get('tokens', id)); App.viewer = o; return r; }, [v, a[0].id]);
  ok(await vis('gm') && await vis('pl_d') && !(await vis('pl_x')), 'armada: o mestre e o dono veem; o outro jogador, não');
  const pub = await ev(() => { const P = __tc.Projecao; if (!P || !P.projetar) return null; const r = P.projetar(__tc.Store.scene(), {}, __tc.Store.S.players); const x = r.v.tokens.find(t => t.armd); return x && x.armd; }); ok(pub === null || (pub && !pub.h), 'o que ela faz não vai para os jogadores — ' + JSON.stringify(pub)); await foto('armada');
  const anda = (id, x, y) => ev(([id, x, y]) => { const { Store } = __tc, c = Store.scene().cell; Store.tx('Mover', () => Store.upd('tokens', id, { x: x * c, y: y * c })); }, [id, x, y]);
  await anda(ids.ali, 8, 10); await anda(ids.ali, 8, 2); await w(); ok((await arm())[0].e === 'armada', 'o aliado passa e nada acontece');
  await anda(ids.gob, 3, 6); await w(500);
  a = await arm(); const gx = await ev(id => __tc.Store.get('tokens', id).x / __tc.Store.scene().cell, ids.gob);
  ok(a[0].e === 'disparada' && !a[0].h && gx === 8, 'o Goblin passou por cima: disparou, e ele parou nela — ' + JSON.stringify([a, gx]));
  ok(await page.locator('.ha-janela').count() === 1 && /Goblin/.test(await page.locator('.ha-janela').innerText()), 'a janela do mestre abre com o Goblin'); await foto('disparou');
  await page.locator('.ha-janela .ha-n').fill('7'); const v0 = await ev(id => __tc.Store.get('tokens', id).bars[0].v, ids.gob); await page.locator('.ha-janela button', { hasText: 'Aplicar' }).click(); await w();
  const g = await ev(id => { const x = __tc.Store.get('tokens', id); return [x.bars[0].v, x.conds.includes('preso')]; }, ids.gob); ok(g[0] === v0 - 7 && g[1], 'o dano e o Preso no Goblin — ' + JSON.stringify([v0, g]));
  // uma por turno, com o combate andando; no turno seguinte pode de novo
  await ev(z => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.on = true; tn.round = 1; Store.tx('T', () => { Store.scn({ turn: tn }); }); }, zid);
  const poe = (nome, x, y, id) => ev(([id, nome, x, y]) => { const { Store, Armadilhas } = __tc, t = Store.get('tokens', id), k = t.acoes.find(q => q.h.nome === nome), c = Store.scene().cell; return Armadilhas.usar(t, k.h, k.h.sp, (x + 0.5) * c, (y + 0.5) * c); }, [id || zid, nome, x, y]);
  ok(await poe('Armadilha de Adagas', 5, 3) === true && await poe('Armadilha de Urso', 6, 3) === false, 'a segunda no mesmo turno não entra');
  for (let r = 2; r <= 4; r++) { await ev(r => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.round = r; Store.tx('T', () => Store.scn({ turn: tn })); }, r); await poe('Armadilha de Adagas', 5 + r, 3); }
  a = (await arm()).filter(x => x.e === 'armada'); ok(a.length === 3 && !a.some(x => x.x === 5), 'no máximo 3 no mapa: a mais antiga saiu — ' + a.map(x => x.x));
  // o monstro do mestre: só o mestre vê; dispara com o jogador; e a que some junto
  await ev(id => { __tc.setSel([{ c: 'tokens', id }]); __tc.UI.openTab('sel'); }, ids.gob); await w();
  if (!(await page.locator('#ac-mais').isVisible())) await page.locator('#s-acoes summary, [data-sec="s-acoes"] summary, #s-acoes button').first().click(); await w(); await page.locator('#ac-mais').selectOption({ label: 'Caixa Mágica' }); await w(); ok(await ev(id => __tc.Store.get('tokens', id).acoes.length, ids.gob) === 1, 'o mestre dá a Caixa Mágica ao Goblin pelo painel');
  await ev(id => { const { Store } = __tc, t = Store.get('tokens', id), l = JSON.parse(JSON.stringify(t.acoes)); l[0].h.sp.arm.jt = 1; Store.tx('x', () => Store.upd('tokens', id, { acoes: l })); }, ids.gob); await poe('Caixa Mágica', 10, 10, ids.gob); await w();
  a = (await arm()).filter(x => x.p === 'caixaSurpresa'); ok(a.length === 1 && a[0].h && !a[0].d, 'a do monstro nasce oculta, só do mestre');
  await anda(ids.dain, 9, 11); await anda(ids.ali, 14, 14); await anda(ids.ali, 10, 10); await w(500);
  const j = await page.locator('.ha-janela').innerText(); ok(/Dain/.test(j) && /Amia/.test(j), 'a Caixa pega quem pisou e o aliado dele em volta — ' + j.slice(0, 120)); await foto('caixa'); await page.locator('.ha-janela button', { hasText: 'Cancelar' }).click(); await w();
  await ev(() => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.on = false; Store.tx('T', () => Store.scn({ turn: tn })); }); await poe('Caixa Mágica', 2, 2, ids.gob); await ev(id => { const { Store } = __tc; Store.tx('Apagar', () => Store.del('tokens', id)); }, ids.gob); await w();
  ok(!(await arm()).some(x => x.x === 2), 'a que some junto sai com quem pôs');
  // o pedido do jogador, no mestre
  const ped = await ev(([z]) => { const { Store, HabAcao } = __tc, sc = Store.scene(), t = Store.get('tokens', z), y = t.acoes[0]; return [HabAcao.pedidoDe('pl_d', { t: 'hab', de: z, hab: { id: 'ac:' + y.h.id, nome: y.h.nome }, x: 14.5 * sc.cell, y: 4.5 * sc.cell, alvos: [] }, sc), HabAcao.pedidoDe('pl_x', { t: 'hab', de: z, hab: { id: 'ac:' + y.h.id, nome: y.h.nome }, x: 15.5 * sc.cell, y: 4.5 * sc.cell, alvos: [] }, sc)]; }, [zid]); await w();
  ok(ped[0] === true && ped[1] === false && (await arm()).some(x => x.x === 14 && x.y === 4) && !(await arm()).some(x => x.x === 15), 'o pedido do dono arma; o de outro jogador, não');
  ok(await ev(() => ['caixaSurpresa', 'adagasChao', 'runaChao', 'bombaChao', 'redeChao', 'armadilha', 'estacas', 'guizos'].every(k => __tc.Props.P[k] && __tc.Props.estados(k))) && await ev(() => window.TC.habilidades.ARMADILHAS.every(k => __tc.Props.P[k[2]])), 'os 8 desenhos existem');
  if (process.env.FOTOS) { await ev(() => { const { Store, Props, App, Render } = __tc, sc = Store.scene(), c = sc.cell; sc.tokens = []; window.TC.habilidades.ARMADILHAS.forEach((k, i) => { for (const e of [0, 1]) { const t = Props.novo(sc, k[2], (2 + i * 2) * c, (4 + e * 2) * c, 1, false); t.est = e ? 'disparada' : 'armada'; t.hidden = false; sc.tokens.push(t); } }); App.view.z = 1.2; Render.centerOn(9 * c, 5.5 * c); Render.request(); }); await w(900); await foto('desenhos'); }
  ok(!errs.length, 'sem erros: ' + errs.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
