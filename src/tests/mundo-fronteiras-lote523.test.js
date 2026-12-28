// Mapa-múndi, lote 523: no editor de fronteiras o mestre vê o jogador, as cidades, fortes e torres, e põe as marcações dele. TC_MAPA: um mapa de verdade, para a foto.
const { start, checker } = require('./lib'); const { ok, end } = checker(); const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start(), dv = await t.device({ name: 'mundo-frt523', w: 1366, h: 768 }), P = dv.page, F = P.mainFrame(), A = (fn, a) => F.evaluate(fn, a), erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' }); await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Front'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('x', m => { m.larg = 1000; m.alt = 600; m.grade.tam = 20; m.objs.push({ k: 'r', id: 'rA', nome: 'Reino A', pts: [[0, 0], [500, 0], [500, 600], [0, 600]] }, { k: 'r', id: 'rB', nome: 'Reino B', pts: [[500, 0], [1000, 0], [1000, 600], [500, 600]] },
      { k: 'm', id: 'm1', ic: 'cidade', nome: 'Hemvria', x: 700, y: 400 }, { k: 'm', id: 'm2', ic: 'torre', nome: 'Torre Caída', x: 850, y: 150, oculto: true }, { k: 'm', id: 'm3', ic: 'forte', nome: 'Forte do Rio', x: 300, y: 450 }, { k: 'm', id: 'm4', ic: 'vila', nome: 'Vila Mansa', x: 120, y: 120 }, { k: 'm', id: 'm5', ic: 'caverna', nome: 'Toca', x: 200, y: 300 },
      { k: 'g', id: 'g1', nome: 'Dain', sigla: 'D', cor: '#0a0a0a', x: 400, y: 200, pcs: ['pc1'] }, { k: 'g', id: 'g2', tipo: 'patrulha', nome: 'Batedores', x: 600, y: 200 }); }));
    await espera(300); await F.click('#zFront'); await espera(500);
    const n = q => F.locator(q).count(), v = () => A(() => MundoFronteiras._estado().vista), marcas = () => A(() => __mundo.App.frtMarcas(__mundo.App.mapa.id)), tela = async (x, y) => { const z = await v(), b = await F.locator('#frtArea').boundingBox(); return [b.x + z.x + x * z.z, b.y + z.y + y * z.z]; }, clica = async (x, y) => { const p = await tela(x, y); await P.mouse.click(p[0], p[1]); };
    ok(await n('.frt-jog') === 1 && /Dain/.test(await F.locator('.frt-jog').textContent()), 'o jogador aparece, e a patrulha não'); ok(await n('.frt-lug') === 3, 'só a cidade, o forte e a torre');
    await F.click('[data-ver="vila"]'); ok(await n('.frt-lug') === 4, 'com Vilas, a vila também'); await F.click('[data-ver="vila"]');
    await A(() => __mundo.App.mudar('anda', m => { m.objs.find(o => o.id === 'g1').x = 420; })); await espera(150); ok(await A(() => document.querySelector('.frt-jog').dataset.x) === '420', 'o jogador andou: o editor acompanha');
    const jm = await A(() => JSON.stringify(__mundo.App.mapa));
    // a marca: um clique, escreve, Enter
    await F.click('#frt-marca'); await clica(200, 200); ok(await F.locator('#frtTexto').isVisible(), 'o texto abre na hora'); await P.keyboard.type('Aqui é deserto'); await P.keyboard.press('Enter'); let m = await marcas(); ok(m.length === 1 && m[0].n === 'Aqui é deserto' && Math.abs(m[0].x - 200) < 2, 'a marcação fica: ' + JSON.stringify(m)); ok(await F.locator('#frt-marca').getAttribute('aria-pressed') === 'false', 'e o clique volta a mexer na fronteira');
    { const p = await tela(200, 200), q = await tela(260, 260); await P.mouse.move(p[0] + 8, p[1] - 18); await P.mouse.down(); await P.mouse.move(q[0], q[1], { steps: 6 }); await P.mouse.up(); m = await marcas(); ok(Math.abs(m[0].x - 260) < 2 && Math.abs(m[0].y - 260) < 2, 'arrasta a marcação'); }
    { const p = await tela(260, 260); await P.mouse.click(p[0] + 8, p[1] - 18); await F.click('#frtCartao [title="Verde"]'); await F.click('#frtApagar'); ok((await marcas()).length === 0, 'apaga'); await F.click('#frtDesfazer'); m = await marcas(); ok(m.length === 1 && m[0].c === '#6bcb77', 'Desfazer traz de volta'); }
    // o risco, por cima da fronteira
    await F.click('#frt-risco'); { const p = await tela(450, 100), q = await tela(560, 500); await P.mouse.move(p[0], p[1]); await P.mouse.down(); await P.mouse.move(q[0], q[1], { steps: 20 }); await P.mouse.up(); } m = await marcas(); ok(m.length === 2 && m[1].p.length > 8, 'o risco fica'); ok(await A(() => MundoFronteiras._estado().regs[0].pts.length) === 4, 'e não mexe na fronteira');
    if (process.env.FOTOS) await P.screenshot({ path: process.env.FOTOS + '/frt523-a.png' });
    ok(await A(() => document.getElementById('frtSalvar').textContent) === 'Sair' && await A(() => JSON.stringify(__mundo.App.mapa)) === jm, 'marcar não muda o mapa'); ok(!/Aqui é deserto/.test(await A(() => JSON.stringify(MundoNucleo.projetar ? MundoNucleo.projetar(__mundo.App.mapa) : {}))), 'e não vai para os jogadores');
    // a fronteira continua funcionando com tudo por cima
    { const p = await tela(500, 0), q = await tela(560, 30); await P.mouse.move(p[0], p[1]); await P.mouse.down(); await P.mouse.move(q[0], q[1], { steps: 6 }); await P.mouse.up(); ok(await A(() => MundoFronteiras._estado().regs[0].pts.some(p => Math.abs(p[0] - 560) < 3)), 'arrastar a fronteira'); }
    await F.click('[data-ir="g1"]'); await espera(150); { const p = await tela(420, 200), b = await F.locator('#frtArea').boundingBox(); ok(Math.abs(p[0] - b.x - b.width / 2) < 3, 'Ir até Dain põe ele no meio'); }
    await F.click('#frtSalvar'); await espera(200); await F.click('#zFront'); await espera(300); ok(await n('.frt-marca') === 2, 'ao abrir de novo, as marcações estão lá');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
    if (process.env.TC_MAPA) { await F.click('#frtSalvar'); const D = JSON.parse(require('fs').readFileSync(process.env.TC_MAPA, 'utf8')); await A(D => { localStorage.removeItem('tinycats:mundo:frt:' + __mundo.App.mapa.id); return __mundo.App.mudar('r', m => { m.larg = D.larg; m.alt = D.alt; m.faccoes = D.faccoes; m.objs = D.objs; }); }, D); await espera(500); await F.click('#zFront'); await espera(700); await P.screenshot({ path: '/tmp/s/frt523-b.png' }); await F.click('#frt [data-ir]'); await espera(400); await P.screenshot({ path: '/tmp/s/frt523-c.png' }); }
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
