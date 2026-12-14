// Mapa-múndi, lote 334: as luas à noite. A janela "As luas" abre sozinha para o mestre na primeira vez (com o aviso da
// novidade e a "luz no mapa" de cada lua); a lua normal clareia com a cor dela; a Lua do olho avermelha o mapa.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-luas', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Luas'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 40; m.larg = 1400; m.alt = 1000;
      if (!m.terrenos.some(x => x.id === 'ag')) m.terrenos.push({ id: 'ag', nome: 'Água', cor: '#4477aa', tex: 'ondas', custo: 10 });
      const hx = {}; for (let r = 0; r < 24; r++) for (let c = 0; c < 34; c++) hx[(c - Math.floor(r / 2)) + ',' + r] = c > 24 ? 'ag' : 'pl'; m.hexes = hx;
      m.cal.luas = [{ id: 'kitsune', nome: 'Lua Kitsune', cor: '#d9d4ff', fases: true, ciclo: 30, chance: 100 }, { id: 'olho', nome: 'Lua do olho', cor: '#e0605a', fases: false, ciclo: 30, chance: 0 }];
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    // (um mapa que já tinha luas antes da novidade: a marca de "já viu" não existe)
    await A(() => { localStorage.removeItem('tinycats:mundo:luasLuz:' + __mundo.App.mapa.id); __mundo.App.mudar('x', m => { m.cal.tempo = 2; }); });
    await espera(1500);
    ok(await A(() => !!document.querySelector('dialog.luas-dl[open] .lua-novo')), 'a janela das luas abriu sozinha, com o aviso da novidade');
    const sel = await A(() => [...document.querySelectorAll('dialog.luas-dl select')].filter(s => [...s.options].some(o => o.value === 'sangue')).map(s => s.value));
    ok(sel.length === 2 && sel[0] === 'normal' && sel[1] === 'sangue', 'cada lua tem a luz no mapa (a do olho já em sangue): ' + JSON.stringify(sel));
    await F.click('dialog.luas-dl .btn.pri'); await espera(300);
    ok(await A(() => __mundo.App.mapa.cal.luas.find(l => l.id === 'olho').luz === 'sangue'), 'salvou a luz da Lua do olho');
    ok(await A(() => !document.querySelector('dialog.luas-dl[open]')), 'fechou');
    await A(() => __mundo.App.mudar('noite', m => { m.cal.tempo = 9; })); await espera(1200);
    const cor = () => A(() => { const c = document.querySelector('canvas.fx-mundo'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, b = 0; for (let i = 0; i < d.length; i += 16) { r += d[i] * d[i + 3]; b += d[i + 2] * d[i + 3]; } return { r, b }; });
    const c1 = await cor(); await foto('l334-kitsune');
    await A(() => __mundo.App.mudar('olho', m => { m.cal.luas.find(l => l.id === 'olho').chance = 100; })); await espera(1200);
    const c2 = await cor(); await foto('l334-olho');
    ok(c2.r / Math.max(1, c2.b) > c1.r / Math.max(1, c1.b) * 1.3, 'a Lua do olho avermelha o mapa (' + (c1.r / Math.max(1, c1.b)).toFixed(2) + ' → ' + (c2.r / Math.max(1, c2.b)).toFixed(2) + ')');
    await P.reload({ waitUntil: 'load' }); await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(1600);
    ok(await A(() => !document.querySelector('dialog.luas-dl[open]')), 'na segunda vez, não abre de novo');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
