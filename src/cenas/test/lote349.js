// (lote 349) Vantagem e desvantagem: as duas marcadas se anulam; no confronto, cada lado tem a sua (o mestre muda
// qualquer lado, o jogador pede pela mesa a do lado dele); o dado com vantagem fica com o maior.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0, ok349; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  // a regra
  const regra = await ev(() => {
    const { Combate } = __tc; let maior = true, menor = true, normal = true;
    for (let i = 0; i < 300; i++) {
      const v = Combate.rolarFixa(60, 10, 1); if (!(v.vant === 1 && v.total >= v.outro)) maior = false;
      const d = Combate.rolarFixa(60, 10, -1); if (!(d.vant === -1 && d.total <= d.outro)) menor = false;
      const n = Combate.rolarFixa(60, 10, 2); if (!(n.vant === 2 && n.outro == null)) normal = false;
    }
    return { maior, menor, normal };
  });
  chk(regra.maior, 'vantagem fica com o maior'); chk(regra.menor, 'desvantagem fica com o menor'); chk(regra.normal, 'as duas marcadas: rola uma vez');
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 4 * sc.cell, 6 * sc.cell, { name: 'Dain', color: '#4fb8e0' }), b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Lobo', color: '#c0504d' });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return [a.id, b.id];
  });
  await ev(ids => __tc.Ataque._abrir({ id: 'cf_v', cena: __tc.Store.scene().id, de: ids[0], alvo: ids[1], arma: { nome: 'Espada', an: 'corte' },
    a: { nome: 'Dain', tok: ids[0], rot: 'Valor', valor: 50, fixa: 10, quem: 'gm', vant: 0 }, b: { nome: 'Lobo', tok: ids[1], rot: 'Valor', valor: 40, fixa: 10, quem: 'gm', vant: 0 }, ra: null, rb: null, fim: null }), ids);
  await w(300);
  chk(await page.locator('#atq-v-a-vant').count() === 1 && await page.locator('#atq-v-b-desv').count() === 1, 'cada lado tem as caixinhas');
  await page.locator('#atq-v-a-vant').check(); await w(100);
  await page.locator('#atq-v-b-desv').check(); await w(100);
  chk(await ev(() => __tc.Ataque._C().a.vant) === 1 && await ev(() => __tc.Ataque._C().b.vant) === -1, 'o atacante com vantagem e o alvo com desvantagem');
  await page.locator('#atq-v-b-vant').check(); await w(100);
  chk(await ev(() => __tc.Ataque._C().b.vant) === 2 && /se anulam/.test(await page.locator('.atq-conf').innerText()), 'as duas no alvo: se anulam');
  await ev(() => { __tc.Ataque.rolarLado('a'); __tc.Ataque.rolarLado('b'); }); await w(1900);
  const r = await ev(() => { const C = __tc.Ataque._C(); return C ? { a: C.ra, b: C.rb } : null; });
  // (lote 359) com vantagem, os dois dados: o outro fica apagado e riscado
  ok349 = await page.locator('#atq-dado2-a.descartado').count() === 1 && (await page.locator('#atq-dado2-a').innerText()) === String(r.a.d2);
  chk(ok349, 'o lado com vantagem mostra os dois dados (o outro riscado)');
  chk(await page.locator('#atq-dado2-b').count() === 0, 'o lado que se anulou mostra um dado só');
  await page.screenshot({ path: '/tmp/fest/vant.png' });
  chk(r && r.a.vant === 1 && r.a.t2 != null && r.a.total >= r.a.t2, 'o atacante rolou duas vezes e ficou o maior');
  chk(r && r.b.vant === 2 && r.b.t2 == null, 'o alvo rolou uma vez (se anularam)');
  const txt = await page.locator('.atq-conf').innerText().catch(() => '');
  chk(/vantagem:/.test(txt) || !txt, 'a tela mostra a rolagem descartada: ' + txt.replace(/\s+/g, ' ').slice(0, 160));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
