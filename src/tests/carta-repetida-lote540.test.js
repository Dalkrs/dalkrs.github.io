// Lote 540: a segunda carta não repete o efeito da primeira. Quem joga vê na hora; a cena ainda traz a carta anterior até o mestre responder.
const { start, checker } = require('./lib'), { ok, end } = checker();
(async () => {
  const t = await start(), d = await t.device({ name: 'carta', w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page, w = ms => P.waitForTimeout(ms), E = (f, a) => P.evaluate(f, a);
  await P.goto(t.base + 'cenas/?debug&fora', { waitUntil: 'load' }); await P.waitForFunction(() => window.__tc && __tc.Store.scene());
  const id = await E(() => { const S = __tc.Store, sc = S.scene(), k = Object.assign(newToken(sc, 300, 300), { name: 'Dain III', x: 300, y: 300 }); window.__v = []; const a = CartaFx.lista, p = a.push; a.push = function (f) { window.__v.push(f.u.n); return p.apply(this, arguments); }; S.tx('a', () => S.add('tokens', k)); return k.id; });
  await w(3300);
  const ca = (i, n, tp) => ({ i, l: [{ np: 'copas', sb: 'estrela' }], u: { n, np: 'copas', sb: 'estrela', tp } });
  const vem = c => E(([id, c]) => { const S = __tc.Store; S.tx('c', () => S.upd('tokens', id, { ca: c })); MaoCartas.vigia(); }, [id, c]), joga = c => E(([id, c]) => MaoCartas.jogou(__tc.Store.get('tokens', id), c), [id, c]), v = () => E(() => window.__v.join());
  const A = ca('c1', 'Anuara', 'npc'), B = ca('c2', 'Alma'), C = ca('c3', 'Anuara', 'npc');
  await joga(A); await vem(A); ok(await v() === 'Anuara', 'a primeira aparece uma vez: ' + await v());
  await joga(B); await vem(A); await vem(B); ok(await v() === 'Anuara,Alma', 'a segunda não repete a primeira: ' + await v());
  await vem(C); ok(await v() === 'Anuara,Alma,Anuara', 'a mesma carta jogada de novo aparece de novo: ' + await v());
  end(); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
