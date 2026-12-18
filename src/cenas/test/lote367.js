// Lote 367: o "Por exemplo" mais fácil de desenhar (ferramentas, mais tintas, grade de 16, o desenho em pixel).
const { open } = require('./lib.js');
(async () => {
  const { page, close, errs } = await open({ w: 1366, h: 768 });
  let ok = 0, falhou = 0;
  const conf = (c, m) => { if (c) ok++; else { falhou++; console.log('FALHOU:', m); } };
  await page.evaluate(() => { __tc.App.opt.exSt = { fonte: 'desenho' }; __tc.Gerador.abrir('exemplo'); });
  await page.waitForTimeout(1500);
  for (const id of ['#ex-f-pincel', '#ex-f-ret', '#ex-f-balde', '#ex-f-borracha', '#ex-t-w', '#ex-t-t', '#ex-t-r', '#ex-t-o', '#ex-t-b', '#ex-t-e', '#ex-grade']) conf(!!(await page.$(id)), 'existe ' + id);
  const cel = async () => { const b = await page.$eval('#ex-cv', e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; }); return b; };
  // retângulo de assoalho
  await page.click('#ex-f-ret'); await page.click('#ex-t-w');
  let b = await cel(), c = b[2] / 12;
  await page.mouse.move(b[0] + c * 1.5, b[1] + c * 1.5); await page.mouse.down(); await page.mouse.move(b[0] + c * 4.5, b[1] + c * 3.5, { steps: 3 }); await page.mouse.up();
  await page.waitForTimeout(600);
  let d = await page.evaluate(() => __tc.App.opt.exSt.desenho);
  conf(d[1].slice(1, 5) === 'wwww' && d[3].slice(1, 5) === 'wwww', 'o retângulo de assoalho: ' + d.slice(0, 4).join('/'));
  // pincel 2 × 2 de árvore
  await page.click('#ex-f-pincel'); await page.click('#ex-tam-2'); await page.click('#ex-t-t');
  b = await cel(); c = b[2] / 12;
  await page.mouse.click(b[0] + c * 8.5, b[1] + c * 8.5);
  await page.waitForTimeout(600);
  d = await page.evaluate(() => __tc.App.opt.exSt.desenho);
  conf(d[8][8] === 't' && d[9][9] === 't', 'o pincel 2 × 2 de árvore: ' + d.slice(7, 10).join('/'));
  // balde
  await page.click('#ex-f-balde'); await page.click('#ex-t-c');
  b = await cel(); c = b[2] / 12;
  await page.mouse.click(b[0] + c * 2.5, b[1] + c * 2.5);
  await page.waitForTimeout(600);
  d = await page.evaluate(() => __tc.App.opt.exSt.desenho);
  conf(d[1].slice(1, 5) === 'cccc' && d[3].slice(1, 5) === 'cccc', 'o balde troca a área toda');
  // a grade de 16
  await page.click('#ex-grade'); await page.waitForTimeout(800);
  d = await page.evaluate(() => __tc.App.opt.exSt.desenho);
  conf(d.length === 16 && d[0].length === 16, 'a grade de 16');
  // o mapa: os chãos novos e os objetos
  const r = await page.evaluate(() => {
    const g = ['xxxxxxxxxxxx', 'xwwwwx....tx', 'xwwwwp..r..x', 'xwwwwx....ox', 'xxxpxxxx.xxx', 'x...eee.....', 'x..eeee..t..', 'xccccccccccx', 'x....x.....x', 'x.t..p..r..x', 'x....x.....x', 'xxxxxxxxxxxx'];
    const L = __tc.Gerador.LUGARES ? __tc.Gerador.LUGARES.find(l => l.id === 'exemplo') : null;
    const p = L.gerar({ fonte: 'desenho', desenho: g, tamanho: 'medio', sim: true, chao: 'auto' }, { seed: 5 });
    return { falhou: !!p.falhou, mad: (p.pintados || []).some(d => d.k === 'piso' && d.tipo === 'madeira'), cal: (p.pintados || []).some(d => d.k === 'piso' && d.tipo === 'calcada'), are: (p.pintados || []).some(d => d.k === 'piso' && d.tipo === 'areia'), arv: (p.objetos || []).filter(o => o.id === 'arvore').length, ped: (p.objetos || []).filter(o => o.id === 'pedra').length };
  });
  conf(!r.falhou, 'o exemplo com as tintas novas gera');
  conf(r.mad && r.cal && r.are, 'os chãos novos no mapa: ' + JSON.stringify(r));
  conf(r.arv > 0 && r.ped > 0, 'as árvores e as pedras no mapa: ' + JSON.stringify(r));
  conf(!errs.some(e => /pageerror/.test(e)), 'sem erros: ' + errs.join(' | '));
  console.log(`lote367: ${ok} ok, ${falhou} falhou`);
  await close(); process.exit(falhou ? 1 : 0);
})();
