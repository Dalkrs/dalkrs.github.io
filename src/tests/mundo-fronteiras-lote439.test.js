// Mapa-múndi, lote 439: as bolinhas das fronteiras. Pontos quase iguais de reinos vizinhos viram um só ao abrir; o clique
// pega o mais perto; a linha não cruza com ela mesma; soltar na linha do vizinho junta. TC_REGS: o arquivo com regiões de verdade.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
const j = JSON.stringify;
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-frt', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const reg = id => A(i => __mundo.App.mapa.objs.find(o => o.id === i).pts, id);
  const alca = async (x, y) => A(([x, y]) => { const c = document.querySelector(`#frt .frt-alca[data-k="${x},${y}"]`); if (!c) return null; const b = c.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [x, y]);
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Front'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('regiões', m => {
      m.larg = 1000; m.alt = 600; m.grade.tam = 20;
      m.objs.push({ k: 'r', id: 'rA', nome: 'Reino A', pts: [[0, 0], [500, 0], [502, 300], [500, 600], [0, 600]] });
      m.objs.push({ k: 'r', id: 'rB', nome: 'Reino B', pts: [[503, 1], [1000, 0], [1000, 600], [500, 600], [501, 450], [505, 301]] });
    }));
    await espera(300); await F.click('#zFront'); await espera(500);
    const E = () => A(() => { const e = MundoFronteiras._estado(); return { r: e.regs.map(r => r.pts), v: e.vista, n: document.querySelectorAll('#frt .frt-alca').length, d: document.querySelectorAll('#frt .frt-alca.div').length }; });
    const tela = async (x, y) => { const v = (await E()).v, b = await F.locator('#frtArea').boundingBox(); return [b.x + v.x + x * v.z, b.y + v.y + y * v.z]; };
    const puxa = async (a, b) => { const p = await tela(...a), q = await tela(...b); await P.mouse.move(p[0], p[1]); await P.mouse.down(); await P.mouse.move(q[0], q[1], { steps: 12 }); };
    let e = await E(); ok(e.n === 8 && e.d === 4, 'os pontos quase iguais viraram um só, e o solto entrou na linha do vizinho: ' + e.n + ' / ' + e.d);
    ok(await A(() => document.getElementById('frtSalvar').textContent) === 'Sair', 'abrir não conta como mudança');
    ok(await A(() => document.querySelector('#frt .frt-alca').getBoundingClientRect().width < 9), 'as bolinhas são pequenas');
    await puxa([502, 300], [600, 300]); await P.mouse.up(); e = await E();
    const tem = (r, x, y) => r.some(p => Math.abs(p[0] - x) < 2 && Math.abs(p[1] - y) < 2);
    ok(tem(e.r[0], 600, 300) && tem(e.r[1], 600, 300), 'os dois reinos andam juntos');
    // dois pontos a 10 px na tela: vale o mais perto
    await F.click('#frtDesfazer'); const z = e.v.z, d = 10 / z;
    await puxa([1000, 0], [1000 - 0, 0]); await P.mouse.up();
    await A(([d]) => { const r = MundoFronteiras._estado().regs[0]; r.pts.splice(4, 0, [250, 600], [250 - d, 600]); }, [d]); await F.click('#frtCancelar'); await F.click('#frtPergunta [data-sair]'); await espera(200);
    await A(([d]) => __mundo.App.mudar('x', m => { m.objs.find(o => o.id === 'rA').pts.splice(4, 0, [250, 600], [250 - d, 600]); }), [d]); await F.click('#zFront'); await espera(500);
    await puxa([250 - d * 0.65, 598], [150, 500]); await P.mouse.up(); e = await E(); ok(tem(e.r[0], 250, 600) && tem(e.r[0], 150, 500), 'o clique pega o ponto mais perto, não o de cima');
    // cruzar com ela mesma: o ponto para antes
    await puxa([150, 500], [800, 200]); const dica = await F.locator('#frtDica').innerText(); await P.mouse.up(); e = await E(); ok(/cruzaria/.test(dica) && !tem(e.r[0], 800, 200), 'a linha não cruza com ela mesma');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
    if (process.env.TC_REGS) {
      const D = JSON.parse(require('fs').readFileSync(process.env.TC_REGS, 'utf8')); await F.click('#frtCancelar'); await F.click('#frtPergunta [data-sair]');
      await A(D => __mundo.App.mudar('r', m => { m.larg = D.larg; m.alt = D.alt; m.grade.tam = 20; m.objs = D.regs.map(r => Object.assign({ k: 'r' }, r)); }), D); await espera(300); const t0 = Date.now(); await F.click('#zFront'); await espera(600);
      const o = await E(); console.log('pontos', o.n, 'divididos', o.d, 'ms', Date.now() - t0 - 600);
      const i = D.regs.findIndex(r => /Klesh/.test(r.nome)), c = [2, 3].length && D.regs[i].pts.reduce((a, p) => [a[0] + p[0] / D.regs[i].pts.length, a[1] + p[1] / D.regs[i].pts.length], [0, 0]);
      const p = await tela(...c); await P.mouse.move(p[0], p[1]); for (let k = 0; k < 7; k++) { await P.mouse.wheel(0, -100); await espera(60); } await espera(300); await P.screenshot({ path: '/tmp/s/frt.png' });
    }
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
