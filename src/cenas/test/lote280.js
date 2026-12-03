// Bateria do lote 280 (as Cenas): a construção à mão (paredes, portas, janelas).
//   · com a Porta (ou Janela) escolhida, um clique numa parede põe a abertura nela: um quadrado, na grade, na linha;
//   · Shift+clique continua selecionando a parede;
//   · começar uma parede perto do meio de outra: o ponto cai em cima dela (encosta em T, sem fresta).
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const pt = (cx, cy) => ev(([cx, cy]) => { const u = __urgm, sc = u.Store.scene(), r = u.Render.cv.getBoundingClientRect(); const [sx, sy] = u.Render.toScreen(cx * sc.cell, cy * sc.cell); return [r.left + sx, r.top + sy]; }, [cx, cy]);
  const click = async (cx, cy, opt) => { const [x, y] = await pt(cx, cy); if (opt && opt.shift) await page.keyboard.down('Shift'); await page.mouse.click(x, y); if (opt && opt.shift) await page.keyboard.up('Shift'); await page.waitForTimeout(80); };
  const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(80); };
  const ult = () => ev(() => { const sc = __urgm.Store.scene(), w = sc.walls[sc.walls.length - 1], c = sc.cell; return { n: sc.walls.length, k: w && w.k, x1: w && w.x1 / c, y1: w && w.y1 / c, x2: w && w.x2 / c, y2: w && w.y2 / c, sel: __urgm.App.sel }; });
  await key('w'); await click(3, 10); await click(9, 10); await key('Enter');
  let s = await ult(); const n0 = s.n;
  ok(s.k === 'wall' && s.y1 === 10 && s.x2 === 9, 'a parede de 3 a 9 ' + JSON.stringify(s));
  await key('d'); await click(5.6, 10.15);
  s = await ult();
  ok(s.n === n0 + 1 && s.k === 'door' && s.y1 === 10 && s.y2 === 10 && Math.abs(Math.abs(s.x2 - s.x1) - 1) < 1e-6 && Number.isInteger(s.x1 * 2), 'um clique põe a porta na parede ' + JSON.stringify(s));
  await key('Escape'); await click(7.5, 10, { shift: true });
  s = await ult();
  ok(s.n === n0 + 1 && s.sel.length >= 1 && s.sel.every(x => x.c === 'walls'), 'Shift+clique seleciona a parede');
  await key('w'); { const [x0, y0] = await pt(7.1, 10.2), [x1, y1] = await pt(7, 13); await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(90); await key('Enter'); }   // arrastar a partir da parede
  s = await ult();
  ok(s.k === 'wall' && s.x1 === 7 && s.y1 === 10 && s.y2 === 13, 'a parede nova encosta em T na de cima ' + JSON.stringify(s));
  if (t.errs.length) { fails += t.errs.length; console.log(t.errs.join('\n')); }
  await t.close();
  console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram');
  process.exit(fails ? 1 : 0);
})();
