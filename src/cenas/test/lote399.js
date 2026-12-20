// Lote 399: a magia contra alguém espera o confronto — a animação sai quando o dado decide (errou: de raspão).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms);
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const a = T.newToken(sc, c * 3, c * 3, { name: 'Maga' }), b = T.newToken(sc, c * 8, c * 4, { name: 'Ogro' });
    S.tx('t', () => { S.add('tokens', a); S.add('tokens', b); });
    T.App.habFx.length = 0; T.App.habFxTeste = true;
    return { a: a.id, b: b.id };
  });
  // usar: a animação não sai na hora
  const r1 = await page.evaluate(ids => {
    const T = __tc; T.App.habFx.length = 0;
    T.HabAcao.planejar({ de: T.Store.get('tokens', ids.a), h: { id: 'bf', nome: 'Raio', an: 'raio' }, sp: { m: 'alvo', al: 9, d: 2 }, x: 0, y: 0, alvo: ids.b });
    return T.App.habFx.length;
  }, ids);
  ok(r1 === 0, 'ao usar contra o alvo, a animação espera o confronto');
  // o confronto (o alvo vence: errou)
  for (const [venceu, nome] of [[false, 'errou'], [true, 'acertou']]) {
    const r = await page.evaluate(async ([ids, venceu]) => {
      const T = __tc, H = T.HabAcao; T.App.habFx.length = 0;
      const pl = { de: ids.a, hab: { id: 'bf', nome: 'Raio', an: 'raio' }, sp: { m: 'alvo', al: 9, d: 2 }, x: 0, y: 0, area: null, alvos: [ids.b] };
      const esc = H.padrao(pl); esc.alvos[ids.b].n = 3;
      const orig = T.Ataque.disputar; T.Ataque.disputar = (de, al, o) => { setTimeout(() => o.aoFim({ venceu, a: 10, b: 12 }), 10); return true; };
      H._confronto(pl, null, esc, ids.b);
      await new Promise(r => setTimeout(r, 500));
      T.Ataque.disputar = orig;
      const f = T.App.habFx[T.App.habFx.length - 1];
      return f ? { er: !!f.er } : null;
    }, [ids, venceu]);
    ok(r && r.er === !venceu, 'depois do dado (' + nome + '), a animação sai' + (venceu ? '' : ' de raspão') + ': ' + JSON.stringify(r));
    await page.keyboard.press('Escape'); await w(200);
  }
  // cura: na hora
  const r3 = await page.evaluate(ids => {
    const T = __tc; T.App.habFx.length = 0;
    T.HabAcao.planejar({ de: T.Store.get('tokens', ids.a), h: { id: 'cu', nome: 'Cura' }, sp: { m: 'alvo', al: 9, cu: 2 }, x: 0, y: 0, alvo: ids.b });
    return T.App.habFx.length;
  }, ids);
  ok(r3 >= 1, 'a cura (sem confronto) sai na hora');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
