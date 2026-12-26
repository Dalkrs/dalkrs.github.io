// Bateria do lote 426, 2ª parte (as Cenas): a habilidade com a forma e a cor do editor — a área em estrela pega quem está
// nela, a zona nasce em anel azul, a aura vai presa a quem recebe; os 18 golpes novos saem na cor escolhida, sem erro.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a), j = JSON.stringify;
  const ids = await ev(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; S.tx('limpa', () => { for (const k of sc.tokens.slice()) S.del('tokens', k.id); for (const e of sc.effects.slice()) S.del('effects', e.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); }); const o = [['Dain', 4, 9, 'Aliado'], ['Lobo', 14, 9, 'Inimigo'], ['Longe', 22, 3, 'Inimigo']].map(([n, x, y, lado]) => { const k = T.newToken(sc, x * c, y * c, { name: n, lado, bars: [{ n: 'HP', c: '#d34a4a', v: 30, m: 30, k: 'bar', on: true, vis: '' }] }); S.tx('t', () => S.add('tokens', k)); return k.id; }); return o; });
  const usa = async (hab, sp, x, y) => { await ev(([id, hab, sp]) => { const T = __tc, k = T.Store.get('tokens', id); T.HabAcao.comecar({ tok: id, barras: [] }, k, { v: 99 }, Object.assign({ id: 'ed:x', nome: 'Teste', custo: 0, sp }, hab), () => {}); }, [ids[0], hab, sp]); if (x != null) { await ev(([x, y]) => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: x * c, y: y * c }); }, [x, y]); } await w(150); };
  const efs = () => ev(() => JSON.parse(JSON.stringify(__tc.Store.scene().effects))), zera = () => ev(() => { const S = __tc.Store; S.tx('z', () => { for (const e of S.scene().effects.slice()) S.del('effects', e.id); }); });
  const tira = async () => { for (let i = 0; i < 4 && await page.locator('.modal').count(); i++) { await page.keyboard.press('Escape'); await w(100); } };
  // a zona com cor e forma
  await usa({}, { m: 'ponto', al: 30, f: 'circ', r: 3, q: 'i', z: { fx: 'fogo', t: 3, cor: '#4a8aff', sat: 150, f: 'anel' } }, 14, 9); await tira();
  let e = (await efs())[0]; ok(e && e.k === 'anel' && e.furo === 0.55 && e.cor === '#4a8aff' && e.sat === 150 && e.dur === 3 && e.r === 3, 'a zona em anel azul: ' + j(e && [e.k, e.furo, e.cor, e.sat, e.dur])); await zera();
  for (const f of ['quad', 'oval', 'tri', 'hex', 'estrela', 'cruz', 'lua', 'mancha', 'anel']) { await usa({}, { m: 'ponto', al: 30, f, r: 3, q: 'i', z: { fx: 'nevoa', t: 2 } }, 14, 9); await tira(); e = (await efs())[0]; ok(e && e.k === f, 'a área em ' + f + ' faz a zona igual: ' + j(e && e.k)); await zera(); }
  // a área pega quem está dentro dela (e o buraco do anel, não)
  const alvos = f => ev(([id, f]) => { const T = __tc, sc = T.Store.scene(), k = T.Store.get('tokens', id), L = T.Store.get('tokens', 0) || sc.tokens.find(x => x.name === 'Lobo'), c = sc.cell, x = L.x + c / 2, y = L.y + c / 2, ar = T.HabAcao.areaDe ? T.HabAcao.areaDe({ m: 'ponto', f, r: 3, al: 20 }, k, x, y, sc) : null; return ar ? T.tokensIn(T.FX.geom(ar, sc).path, sc).map(q => q.name) : 'sem'; }, [ids[0], f]);
  const an = await alvos('anel'), es = await alvos('estrela'); if (an !== 'sem') ok(!an.includes('Lobo') && es.includes('Lobo') && !es.includes('Longe'), 'o meio do anel é seguro; a estrela pega: ' + j([an, es]));
  // as auras
  await usa({}, { m: 'si', z: { fx: 'aChamas', t: 4, cor: '#4ad85a' } }); await tira(); e = (await efs())[0];
  ok(e && e.token === ids[0] && e.fx === 'aChamas' && e.cor === '#4ad85a' && e.dur === 4 && e.r === 0.35, 'a aura em quem usa: ' + j(e && [e.fx, e.token === ids[0], e.cor, e.dur, e.r])); await zera();
  await ev(([a, b]) => { const T = __tc, k = T.Store.get('tokens', b), pl = { de: a, hab: { id: 'ed:x', nome: 'Bênção' }, sp: { m: 'alvo', al: 30, q: 'a', c: [['bencao', 2, null, 'a']], z: { fx: 'aAsas', t: 2 } }, x: k.x, y: k.y, area: null, alvos: [b] }; T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); }, ids); await w(100);
  e = (await efs())[0]; ok(e && e.token === ids[1] && e.fx === 'aAsas', 'a aura no alvo: ' + j(e && [e.fx, e.token === ids[1]])); await zera();
  // os golpes: na lista do editor, no código e sem erro
  const lista = await ev(() => { const A = TC.habilidades.ANIMS.map(a => a[0]), G = Object.keys(__tc.Golpes.D); return { falta: G.filter(g => !A.includes(g)), n: G.length, zonas: TC.habilidades.ZONAS.filter(z => !__tc.FX.P[z[0]]).map(z => z[0]), novas: __tc.FX.ORDER.filter(k => ['mente', 'morte', 'magitec', 'ceu', 'corpo'].includes(__tc.FX.P[k].g) && !TC.habilidades.ZONAS.some(z => z[0] === k)) }; });
  ok(!lista.falta.length && lista.n === 20 && !lista.zonas.length && !lista.novas.length, 'as listas do editor batem com as das Cenas: ' + j(lista));
  const gs = await ev(() => Object.keys(__tc.Golpes.D));
  for (const g of gs) { await usa({ an: g, cor: '#a05aff' }, { m: 'ponto', al: 30, f: 'circ', r: 2, q: 'i', z: { fx: 'nevoa', t: 1 } }, 14, 9); const f = await ev(() => { const l = __tc.App.habFx; return l[l.length - 1] && { an: l[l.length - 1].an, c: l[l.length - 1].c }; }); if (!f || f.an !== g || f.c !== '#a05aff') ok(false, 'o golpe ' + g + ': ' + j(f)); if (g === 'espadas' || g === 'tornado') { await w(450); await page.screenshot({ path: '/tmp/l426-' + g + '.png' }); } await tira(); await zera(); }
  ok(true, 'os golpes saem');
  await ev(() => { const S = __tc.Store; ['hipnose', 'engrenagens', 'redemoinho', 'eclipse', 'aurora', 'meteoros'].forEach((fx, i) => { const c = S.scene().cell; S.tx('p', () => S.add('effects', { id: 'fx_v' + i, fx, k: ['estrela', 'hex', 'mancha', 'circ', 'oval', 'cruz'][i], x: (4 + (i % 3) * 9) * c, y: (5 + Math.floor(i / 3) * 9) * c, r: 3.6, w: 1, rw: 7, rh: 4, ang: 60, dir: -90 * (i !== 4), pow: 0.9, token: null, gm: false, by: 'gm', seed: 5 + i, fs: 21, dur: 0, dur0: 0, at: null, apply: null })); }); }); await w(700); await page.screenshot({ path: '/tmp/l426-cena.png' });
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently|ERR_|Failed to load/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 6).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERRO', e.message.slice(0, 700)); process.exit(1); });
