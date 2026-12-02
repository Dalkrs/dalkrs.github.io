// (lote 239) O combate arcade: a fila de retratos dos turnos, a vida em blocos (a do inimigo, para quem joga, só uma
// ideia em 4 blocos), os números de dano com o "pop" — e a parede de pedra que a habilidade do editor levanta.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain' }), b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Bandido' });
    a.bars[0] = Object.assign({}, a.bars[0], { n: 'Vida', v: 40, m: 40, on: true });
    b.bars[0] = Object.assign({}, b.bars[0], { n: 'Vida', v: 30, m: 30, on: true });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return { a: a.id, b: b.id };
  });
  await ev(ids => { const { Act, Store } = __tc; Act.turnAdd([Store.get('tokens', ids.a), Store.get('tokens', ids.b)]); const tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.on = true; tn.round = 1; Store.tx('Começar', () => Store.scn({ turn: tn })); __tc.UI.refresh && __tc.UI.refresh(); }, ids);
  await w(400);
  const f = await ev(() => { const b = document.querySelector('#fila'); return b && !b.hidden ? { n: b.querySelectorAll('.fila-p, .fila-card').length, agora: b.querySelectorAll('.fila-card').length, r: (b.querySelector('.fila-r b') || {}).textContent } : null; });
  chk(f && f.n >= 2 && f.agora === 1 && f.r === '1', 'a fila de retratos: todos na ordem, quem joga agora em destaque, a rodada: ' + JSON.stringify(f));
  // o golpe: o número sobe com o pop
  await ev(ids => { const { Store } = __tc, tk = Store.get('tokens', ids.b), bars = tk.bars.map((x, i) => i ? x : Object.assign({}, x, { v: 18 })); Store.tx('Dano', () => Store.upd('tokens', ids.b, { bars })); }, ids);
  await w(80);
  const fl = await ev(() => __tc.App.floats.map(x => [x.text, !!x.big]));
  chk(fl.some(x => /−12/.test(x[0]) && x[1]), 'o número de dano sobe, e o golpe grande (40% da vida) vem maior: ' + JSON.stringify(fl));
  if (process.env.FOTOS) { await w(60); await page.screenshot({ path: process.env.FOTOS + '/l239-combate.png' }); }
  // a parede de pedra pela habilidade do editor
  const pa = await ev(id => { const { Store } = __tc, sc = Store.scene(), tk = Store.get('tokens', id); return { x: tk.x + tk.size * sc.cell / 2, y: tk.y + tk.size * sc.cell / 2 }; }, ids.a);
  await ev(([ids, sp]) => { const { Store, HabAcao } = __tc; return HabAcao.comecar({}, Store.get('tokens', ids.a), { v: 1e9 }, { id: 'ed:m', nome: 'Muralha', sp, custo: 0, desc: 'Muralha' }, () => {}); }, [ids, { m: 'ponto', al: 8, f: 'line', r: 3, q: 't', z: { fx: 'muralhaNatu', t: 3 } }]);
  await ev(p => __tc.HabAcao.clique({ x: p.x + 80, y: p.y }), pa); await w(250);
  const mu = await ev(() => { const e = __tc.Store.scene().effects.find(x => x.fx === 'muralhaNatu'); return e ? { dur: e.dur, barra: !!__tc.FX.P.muralhaNatu.barra } : null; });
  chk(mu && mu.dur === 3 && mu.barra, 'a habilidade levanta a Muralha de pedra (barra a passagem) por 3 turnos: ' + JSON.stringify(mu));
  chk(await ev(() => window.TC.habilidades.ZONAS.some(z => z[0] === 'muralhaNatu') && window.TC.habilidades.ZONAS.some(z => z[0] === 'pilarPedra')), 'no editor, a zona "Muralha de pedra" e o "Pilar de pedra"');
  console.log(fail ? `${ok} verificações passaram, ${fail} falharam` : `${ok} verificações passaram`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
