// Lote 383: na janela do ataque, escolher o atributo do dano (os 5 de ataque) e o valor Base (sem itens).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    T.Fichas.on = () => true; if (!T.Combate.listaDefesas().length) T.Combate.listaDefesas = () => [{ k: 'DFF', n: 'Física' }];
    const a = T.newToken(sc, c * 10, c * 10, { name: 'Bandido' }); S.tx('a', () => S.add('tokens', a));
    const ops = [['FOR', 'Força', 20, 18], ['DES', 'Destreza', 15, 15], ['VIT', 'Vitalidade', 12, 12], ['CAN', 'Canalização', 34, 22], ['AGI', 'Agilidade', 28, 20]];
    const rd = { k: 'AGI', base: false, opcoes: ops.map(x => ({ k: x[0], rot: x[1], total: x[2], base: x[3] })), fx: 14, rot: 'Agilidade', valor: 28, fixa: 14, vant: 0,
      escolher(k, base) { const o = this.opcoes.find(x => x.k === k); this.k = k; this.base = !!base; this.rot = o.rot + (base ? ' (base)' : ''); this.valor = base ? o.base : o.total; this.fixa = Math.min(this.fx, this.valor); },
      rolar() { window.__rolou = { v: this.valor, f: this.fixa }; return { ok: true, total: this.valor }; } };
    T.Luta.ataque([a], { dano: '', nome: 'Colombina', titulo: 'Dain → Bandido', rolarDano: rd });
  });
  await page.waitForTimeout(300);
  const txt = () => page.$eval('#at-rolar-dano', b => b.textContent);
  ok((await page.$$('.atq-atr')).length === 5, 'os 5 atributos de ataque aparecem');
  ok(/Agilidade 28 · 1d14 \+ 14/.test(await txt()) && await page.$eval('.atq-atr[data-atr="AGI"]', b => b.classList.contains('on')), 'vem marcado o da arma: ' + await txt());
  await page.click('.atq-atr[data-atr="CAN"]'); await page.waitForTimeout(100);
  ok(/Canalização 34 · 1d20 \+ 14/.test(await txt()), 'trocar para Canalização: ' + await txt());
  await page.check('#at-dano-base'); await page.waitForTimeout(100);
  ok(/Canalização \(base\) 22 · 1d8 \+ 14/.test(await txt()) && /22/.test(await page.$eval('.atq-atr[data-atr="CAN"]', b => b.textContent)), 'Base: o valor sem itens: ' + await txt());
  await page.click('#at-rolar-dano'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => JSON.stringify(window.__rolou)) === '{"v":22,"f":14}' && await page.$eval('.atq-top input', i => i.value) === '22', 'rola com o escolhido e põe no Dano');
  await page.screenshot({ path: '/tmp/scr/l383.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
