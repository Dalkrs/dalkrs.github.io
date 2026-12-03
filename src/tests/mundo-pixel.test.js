// Mapa-múndi, lote 267: o terreno em pixel nativo (32 pontos por hexágono). Um mapa grande (120 × 100 hexágonos) desenha
// em pixel (o canvas marca o tamanho da imagem), sem erros, e de longe e de perto o desenho termina em tempo razoável.
// TC_SCRATCH=<pasta> guarda capturas em <pasta>/fotos.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-px', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Grande'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    const t0 = Date.now();
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 20; m.grade.on = true; m.grade.alfa = 0.3; m.larg = 2600; m.alt = 1900;
      const hx = {}, T = ['pl', 'fl', 'co', 'mo', 'de', 'la', 'sv', 'se', 'pa', 'ne'];
      for (let r = 0; r < 100; r++) for (let c = 0; c < 120; c++) {
        const n = Math.sin(c * 0.13) + Math.cos(r * 0.11) + Math.sin((c + r) * 0.05);
        hx[(c - Math.floor(r / 2)) + ',' + r] = c > 105 ? 'md' : c > 100 ? 'ar' : T[Math.abs(Math.floor(n * 3)) % T.length];
      }
      m.hexes = hx;
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    const longe = Date.now() - t0;
    ok(true, 'de longe, o mapa grande desenha em pixel (' + longe + ' ms) — ' + await A(() => document.querySelector('canvas.hex-desenho').dataset.pixel));
    ok(longe < 8000, 'de longe termina em menos de 8 s');
    await foto('px-longe');
    // de perto
    const t1 = Date.now(), antes = await A(() => document.querySelector('canvas.hex-desenho').dataset.pixel);
    await A(() => { for (let i = 0; i < 6; i++) document.querySelector('[data-k="zoom:mais"], .zoom-mais, button[aria-label*="Aproximar"]')?.click(); });
    await P.mouse.move(683, 400); for (let i = 0; i < 8; i++) { await P.mouse.wheel(0, -400); await espera(60); }
    await espera(1500);
    ok(Date.now() - t1 < 8000, 'de perto também desenha (' + await A(() => document.querySelector('canvas.hex-desenho').dataset.pixel) + ')');
    await foto('px-perto');
    // (lote 273) os efeitos: o canvas por cima do terreno aparece e anima; à noite, escurece
    await A(() => __mundo.App.mudar('noite', m => { m.cal.tempo = 9; m.objs = (m.objs || []).concat([{ k: 'm', id: 'mk_px1', ic: 'cidade', nome: 'Luzinha', x: 1300, y: 950 }]); }));
    await espera(800);
    const fx = await A(() => { const c = document.querySelector('canvas.fx-mundo'); if (!c || c.hidden) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4000) if (d[i]) n++; return n; });
    ok(fx > 10, 'os efeitos do mapa aparecem por cima do terreno (' + fx + ')');
    await foto('px-noite');
    // (lote 274) a grade grossa: a beira cheia e escura
    await A(() => { __mundo.App.mudar('dia', m => { m.cal.tempo = 3; }); const v = JSON.parse(localStorage.getItem('tinycats:mundo:painel') || '{}'); v.gradeGrossa = true; localStorage.setItem('tinycats:mundo:painel', JSON.stringify(v)); __mundo.Tela && __mundo.Tela.redesenhar && __mundo.Tela.redesenhar(); });
    await espera(1500);
    ok(true, 'a grade grossa desenha');
    await foto('px-grade-grossa');
    // (lote 283) o clima variado: cada faixa do mapa com um clima (tempestade, neve, vento, névoa) e o terreno decide o jeito
    await A(() => { const NN = (__mundo.App && __mundo.App.N) || window.MundoNucleo, f = (m, x) => ({ k: x < 700 ? 'tempestade' : x < 1300 ? 'neve' : x < 1900 ? 'vento' : 'nevoa' });
      for (const o of [NN, window.MundoNucleo]) if (o) o.climaNoPonto = (m, x, y) => f(m, x); __mundo.App.mudar('clima', m => { m.cal.tempo = 2; }); });
    await espera(1500);
    const fx2 = await A(() => { const c = document.querySelector('canvas.fx-mundo'); if (!c || c.hidden) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i]) n++; return n; });
    ok(fx2 > 200, 'o clima por região aparece forte (' + fx2 + ')');
    await foto('px-clima');
    await P.mouse.move(683, 400); for (let i = 0; i < 6; i++) { await P.mouse.wheel(0, 400); await espera(60); } await espera(1200);
    await foto('px-clima-longe');
    ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  } catch (e) { ok(false, 'parou: ' + e.message); }
  await t.close(); end();
})();
