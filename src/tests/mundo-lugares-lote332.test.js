// Mapa-múndi, lote 332: os efeitos dos lugares do mundo (lava, enxofre, Rio que sobe e Picos Flutuantes, aurora no Norte
// gelado, Vale do Crepúsculo, Lago do Vazio e Rio Negro, cristais e Círculo de Pedras, Resíduo e Cratera). Sem erros, e
// cada lugar pinta alguma coisa no canvas dos efeitos. TC_SCRATCH=<pasta> guarda fotos.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-lug', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Lugares'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 40; m.grade.on = false; m.larg = 1400; m.alt = 1000;
      const novos = [['lv', 'Lava', 'lava'], ['rl', 'Rio de lava', 'rioLava'], ['en', 'Pântano de enxofre', 'enxofre'], ['cr', 'Cristais', 'cristais'], ['re', 'Resíduo de metal', 'residuo'], ['cd', 'Cratera', 'cratera'], ['av', 'Água do Vazio', 'aguaNegra'], ['cp', 'Charneca do crepúsculo', 'crepusculo'], ['ne', 'Neve', 'neve'], ['gl', 'Geleira', 'geleira'], ['ri', 'Rio', 'rio']];
      for (const [id, nome, tex] of novos) if (!m.terrenos.some(x => x.id === id)) m.terrenos.push({ id, nome, cor: '#888888', tex, custo: 10 });
      const hx = {};
      for (let r = 0; r < 24; r++) for (let c = 0; c < 34; c++) {
        const q = c - Math.floor(r / 2); let t0 = 'pl';
        if (r < 6) t0 = c % 5 ? 'ne' : 'gl';
        else if (c < 6) t0 = r < 12 ? 'lv' : 'en';
        else if (c < 11) t0 = r < 12 ? 'cr' : 're';
        else if (c < 15) t0 = r < 12 ? 'cd' : 'av';
        else if (c < 20) t0 = 'cp';
        else if (c === 22) t0 = 'ri';
        hx[q + ',' + r] = t0;
      }
      m.hexes = hx;
      m.objs = (m.objs || []).concat([
        { k: 'r', id: 'rg_norte', nome: 'Norte gelado', pts: [[0, 0], [1400, 0], [1400, 210], [0, 210]] },
        { k: 'r', id: 'rg_crep', nome: 'Vale do Crepúsculo', pts: [[640, 260], [860, 260], [860, 900], [640, 900]] },
        { k: 'm', id: 'mk_nasc', ic: 'montanha', nome: 'Nascente do Rio que Sobe', x: 1000, y: 700 },
        { k: 'm', id: 'mk_picos', ic: 'misterio', nome: 'Picos Flutuantes', x: 1250, y: 400 },
        { k: 'm', id: 'mk_circ', ic: 'templo', nome: 'Círculo de Pedras', x: 1150, y: 800 },
        { k: 'm', id: 'mk_crat', ic: 'perigo', nome: 'Cratera do Golpe', x: 520, y: 380 },
        { k: 'm', id: 'mk_lago', ic: 'misterio', nome: 'Lago do Vazio', x: 520, y: 720 }]);
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    await A(() => { const v = JSON.parse(localStorage.getItem('tinycats:mundo:painel') || '{}'); v.animar = true; localStorage.setItem('tinycats:mundo:painel', JSON.stringify(v)); });
    const conta = () => A(() => { const c = document.querySelector('canvas.fx-mundo'); if (!c || c.hidden) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; });
    // de dia
    await A(() => __mundo.App.mudar('dia', m => { m.cal.tempo = 3; })); await espera(1500);
    const lug = await A(() => { const L = window.__mundoFx && window.__mundoFx.lugares ? window.__mundoFx.lugares() : null; return L ? { lava: L.lava.length, enx: L.enxofre.length, cri: L.cristais.length, res: L.residuo.length, cra: L.cratera.length, giros: L.giros.length, crep: L.crepH.length, aurora: !!L.aurora, nasc: !!L.nascente, picos: !!L.picos, circ: !!L.circulo } : null; });
    ok(lug && lug.lava > 0 && lug.enx > 0 && lug.cri > 0 && lug.res > 0 && lug.cra > 0 && lug.giros === 1 && lug.crep > 0 && lug.aurora && lug.nasc && lug.picos && lug.circ, 'acha cada lugar: ' + JSON.stringify(lug));
    const n1 = await conta(); ok(n1 > 0, 'de dia, os efeitos pintam (' + n1 + ' pontos)');
    await foto('l332-dia');
    await A(() => __mundo.App.mudar('noite', m => { m.cal.tempo = 9; })); await espera(1500);
    await foto('l332-noite');
    await P.mouse.move(905, 400); for (let i = 0; i < 2; i++) { await P.mouse.wheel(0, -300); await espera(80); } await espera(1500);
    await foto('l332-perto');
    ok(await conta() > n1, 'à noite (aurora, brilhos) pinta mais');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
