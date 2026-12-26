// (lote 493) A luz no ar pula os tokens: a imagem fica com a mesma cor, com a luz ligada ou não. Em volta, a luz continua.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms);
  await ev(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; for (const k of ['tokens', 'walls', 'shapes', 'effects', 'lights']) sc[k] = []; sc.por = null; sc.turn = { on: false, round: 1, cur: null, list: [] }; sc.tone = 'noite'; sc.light = 'claro'; sc.weather = { k: '', pow: 0.7 }; sc.ar = 'sempre'; sc.fog = { dynamic: false, manual: false, explored: true, shared: true };
    const P = (nm, x, y, o) => S.add('tokens', T.newToken(sc, x * c, y * c, Object.assign({ name: nm, color: '#7a5a48' }, o)));
    S.tx('c', () => { P('Redondo', 7, 5); P('Quadrado', 10, 5, { shape: 'quad' }); P('Junto1', 8, 7); P('Junto2', 8.4, 7.2); S.add('lights', { id: 'L', x: 9 * c, y: 6.5 * c, bright: 4, dim: 8, c: '#ff9a3c', on: true, name: '' }); });
    T.setSel([]); T.App.anim = true; T.App.view.z = 0.9; T.Render.centerOn(9 * c, 6 * c); });
  // a cor média de um pedaço da tela, com a força pedida
  const le = nivel => ev(async nivel => { const T = __tc, sc = T.Store.scene(), c = sc.cell; T.Volume.poe(nivel); await new Promise(r => setTimeout(r, 700)); const cv = document.querySelector('#stage canvas'), v = T.App.view, r = cv.width / cv.clientWidth, g = cv.getContext('2d');
    const cor = (x, y, l) => { const D = g.getImageData((x - l - v.x) * v.z * r, (y - l - v.y) * v.z * r, Math.max(2, 2 * l * v.z * r), Math.max(2, 2 * l * v.z * r)).data, s = [0, 0, 0]; for (let i = 0; i < D.length; i += 4) for (let b = 0; b < 3; b++) s[b] += D[i + b]; return s.map(q => q / (D.length / 4)); };
    const o = { chao: cor(9 * c, 6.5 * c, c * 0.3) }; for (const k of sc.tokens) o[k.name] = cor(k.x + c / 2, k.y + c * 0.27, c * 0.1); o.comum = cor(8.7 * c, 7.75 * c, c * 0.05); return o; }, nivel);
  await w(900); const a = await le(0), b = await le(2), dif = k => Math.max(...a[k].map((v, i) => Math.abs(v - b[k][i])));
  for (const k of ['Redondo', 'Quadrado', 'Junto1', 'Junto2', 'comum']) ok(dif(k) < 2, `${k}: a cor não muda (${dif(k).toFixed(1)})`);
  ok(dif('chao') > 12, 'no chão a luz continua (' + dif('chao').toFixed(1) + ')');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l493.png' });
  const e = (t.errs || []).filter(x => !/willRead/.test(x)); ok(!e.length, 'erros: ' + [...new Set(e)].slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `lote493: ${n} ok`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
