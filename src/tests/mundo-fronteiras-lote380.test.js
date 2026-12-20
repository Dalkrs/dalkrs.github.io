// Mapa-múndi, lote 380: o modo Fronteiras — a tela leve só com as regiões; arrastar o ponto dividido move as duas
// regiões juntas; clicar na linha dividida cria o ponto nas duas; duplo clique tira; nada muda até "Salvar".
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
      m.larg = 1000; m.alt = 600; m.grade.tam = 40;
      m.objs.push({ k: 'r', id: 'rA', nome: 'Reino A', pts: [[0, 0], [500, 0], [500, 600], [0, 600]] });
      m.objs.push({ k: 'r', id: 'rB', nome: 'Reino B', pts: [[500, 0], [1000, 0], [1000, 600], [500, 600]] });
      const hx = {}; for (let r = 0; r < 12; r++) for (let c = 0; c < 18; c++) hx[(c - Math.floor(r / 2)) + ',' + r] = 'fl'; m.hexes = hx;
    }));
    await espera(400);
    ok(await F.isVisible('#zFront'), 'o botão Fronteiras aparece para o mestre');
    await F.click('#zFront'); await espera(500);
    ok(await F.isVisible('#frt') && await A(() => document.getElementById('mundo').style.visibility === 'hidden'), 'abre a tela das fronteiras (o mapa de baixo para de pintar)');
    ok(await A(() => document.querySelectorAll('#frt .frt-reg').length === 2 && [...document.querySelectorAll('#frt .frt-nome')].map(t => t.textContent).join() === 'Reino A,Reino B'), 'as duas regiões com o nome');
    const px = await A(() => { const c = document.querySelector('#frt canvas'); const d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return [...d]; });
    ok(px[3] === 255, 'a foto parada do mapa está pintada: ' + j(px));
    ok(await A(() => document.querySelectorAll('#frt .frt-alca.div').length === 2), 'os dois pontos divididos (amarelos)');
    if (process.env.TC_SCRATCH) await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'l380-0.png') });
    // arrastar o ponto dividido de cima para dentro do Reino B
    let a = await alca(500, 0);
    ok(!!a, 'o ponto 500,0 está na tela');
    const z = await A(() => MundoFronteiras._estado().vista.z);
    await P.mouse.move(a[0], a[1]); await P.mouse.down(); await P.mouse.move(a[0] + 100 * z, a[1] + 50 * z, { steps: 5 }); await P.mouse.up(); await espera(200);
    const st = await A(() => MundoFronteiras._estado().regs.map(r => r.pts));
    ok(j(st[0][1]) === j([600, 50]) && j(st[1][0]) === j([600, 50]), 'as duas regiões acompanham: ' + j(st));
    ok(j(await reg('rA')) === j([[0, 0], [500, 0], [500, 600], [0, 600]]), 'o mapa ainda não mudou (só ao salvar)');
    // clicar no meio da linha dividida de baixo: ponto novo nas duas
    const b1 = await alca(600, 50), b2 = await alca(500, 600);
    await P.mouse.move((b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2); await P.mouse.down(); await P.mouse.up(); await espera(200);
    const st2 = await A(() => MundoFronteiras._estado().regs.map(r => r.pts.length));
    ok(j(st2) === '[5,5]', 'o ponto novo entra nas duas regiões: ' + j(st2));
    // desfazer o ponto novo
    await F.click('#frtDesfazer'); await espera(150);
    ok(j(await A(() => MundoFronteiras._estado().regs.map(r => r.pts.length))) === '[4,4]', 'Desfazer tira o ponto novo');
    // salvar
    await F.click('#frtSalvar'); await espera(400);
    ok(!(await F.$('#frt')) && j(await reg('rA')) === j([[0, 0], [600, 50], [500, 600], [0, 600]]) && j((await reg('rB'))[0]) === j([600, 50]), 'Salvar grava as duas regiões');
    ok(await A(() => __mundo.App.rotuloDesfazer()) === 'fronteiras', 'um passo só, com o Desfazer do mapa');
    // cancelar com mudança pergunta
    await F.click('#zFront'); await espera(400);
    a = await alca(600, 50);
    await P.mouse.move(a[0], a[1]); await P.mouse.down(); await P.mouse.move(a[0] + 30, a[1] + 30, { steps: 3 }); await P.mouse.up(); await espera(150);
    await F.click('#frtCancelar'); await espera(150);
    ok(await F.isVisible('#frtPergunta'), 'Cancelar com mudança pergunta');
    await F.click('#frtPergunta [data-sair]'); await espera(200);
    ok(!(await F.$('#frt')) && j((await reg('rA'))[1]) === j([600, 50]), 'Sair sem salvar não muda nada');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
