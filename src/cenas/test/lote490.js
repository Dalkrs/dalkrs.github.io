// (lote 490) Onde está o sol: nasce à direita, se põe à esquerda; a lua de noite; a hora da cena e a região.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 250);
  const em = tp => ev(tp => { const T = __tc, S = T.Store; S.tx('s', () => S.scn(T.Sol.vaiPara(tp))); const s = T.Sol.de(S.scene()); return Object.assign({ tone: S.scene().tone, light: S.scene().light, txt: T.Sol.texto(S.scene()) }, s); }, tp);
  const a = await em(1), b = await em(3), c = await em(5), d = await em(6), e = await em(9), f = await em(10);
  ok(a.tone === 'amanhecer' && a.x > 0.5 && a.dx < -0.5, 'de manhã, a luz vem da direita: ' + a.txt); ok(b.tone === 'dia' && Math.abs(b.x) < 0.1 && b.y < -0.9, 'no meio do dia, do alto'); ok(c.tone === 'entardecer' && c.x < -0.5 && c.dx > 0.5, 'à tarde, da esquerda'); ok(a.comp > b.comp * 2 && c.comp > b.comp * 2, 'sombra comprida no começo e no fim');
  ok(d.lua && e.lua && d.x > 0 && e.x < 0 && d.tone === 'noite' && d.light === 'penumbra', 'a lua faz o mesmo caminho'); ok(f.tone === 'amanhecer' && !f.lua && f.comp > a.comp && f.x > a.x && /manhã vem chegando/.test(f.txt), 'no 10º tempo a manhã vem chegando: ' + f.txt); ok((await em(2)).tone === 'dia' && (await em(4)).tone === 'dia', '2º e 4º: dia');
  ok(await ev(() => { __tc.Store.tx('b', () => __tc.Store.scn({ tone: 'breu', light: 'escuro' })); return __tc.Sol.de(__tc.Store.scene()) === null; }), 'no breu, sem sol'); ok(await ev(() => { __tc.Store.tx('b', () => __tc.Store.scn({ tone: 'dia', light: 'claro', sol: null })); return __tc.Sol.tempo(__tc.Store.scene()); }) === 3, 'sem tempo escolhido, o meio da hora');
  // o painel
  await ev(() => { __tc.App.sideOpen = true; __tc.UI.openTab('scene'); }); await w(400); const s = page.locator('#sc-sol'); if (!(await s.count())) await page.getByText('Ambiente').first().click(); await w(200); ok(await s.count() === 1, 'o controle no Ambiente'); await s.fill('5'); await s.dispatchEvent('change'); await w(300); ok(await ev(() => __tc.Store.scene().tone + __tc.Store.scene().sol) === 'entardecer5', 'mover o sol muda a hora');
  await ev(() => { __tc.Volume.poe(2); __tc.Store.tx('w', () => __tc.Store.scn({ weather: { k: 'neblina', pow: 0.7 } })); __tc.App.anim = true; }); await w(900);
  const er = (t.errs || []).filter(x => !/willRead/.test(x)); ok(!er.length, 'erros: ' + [...new Set(er)].slice(0, 4).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `lote490: ${n} ok`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
