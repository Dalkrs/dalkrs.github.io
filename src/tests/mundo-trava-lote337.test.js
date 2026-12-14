// Mapa-múndi, lote 337: as regiões e as zonas começam travadas (arrastar anda pelo mapa, sem alças); o cadeado ao lado do
// zoom destrava. E os efeitos não refazem as estações a cada quadro, nem desenham nada no meio do movimento.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-trava', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Trava'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('regiao', m => {
      m.larg = 1400; m.alt = 1000;
      m.objs.push({ k: 'r', id: 'rg_t', nome: 'Reino Teste', pts: [[300, 300], [900, 300], [900, 700], [300, 700]], fac: null, cor: '#c0503a', custo: null, enc: { chance: 0, itens: [] }, pai: null });
      m.objs.push({ k: 'm', id: 'mc_t', nome: 'Vila', x: 1100, y: 500, ic: 'vila', cor: '', rumor: false, falso: false, liga: null });
    }));
    await espera(600);
    const pts = id => A(id => JSON.stringify(__mundo.App.mapa.objs.find(o => o.id === id).pts || [__mundo.App.mapa.objs.find(o => o.id === id).x]), id);
    const trava = P.locator('#zTrava');
    ok(await trava.isVisible(), 'o mestre vê o cadeado');
    ok((await trava.getAttribute('aria-pressed')) === 'false', 'começa travado');
    const centro = async (x, y) => A(([x, y]) => { const r = document.getElementById('palco').getBoundingClientRect(); const tr = getComputedStyle(document.getElementById('mundo')).transform; const mt = new DOMMatrix(tr); return [r.left + mt.e + x * mt.a, r.top + mt.f + y * mt.d]; }, [x, y]);
    const arrastar = async (x, y, dx, dy) => { await P.mouse.move(x, y); await P.mouse.down(); for (let i = 1; i <= 8; i++) await P.mouse.move(x + dx * i / 8, y + dy * i / 8); await P.mouse.up(); await espera(400); };
    const antes = await pts('rg_t');
    let [x, y] = await centro(600, 500);
    await P.mouse.click(x, y); await espera(300);
    ok(await A(() => (__mundo.App.sel || []).includes('rg_t')), 'clicar escolhe a região');
    ok(await A(() => !document.querySelector('[data-alca]')), 'travada: sem as alças dos cantos');
    await arrastar(x, y, 80, 40);
    ok(await pts('rg_t') === antes, 'travada: arrastar não move a região');
    // um marcador continua livre
    const vAntes = await pts('mc_t'); [x, y] = await centro(1100, 500);
    await P.mouse.click(x, y); await espera(200); await arrastar(x, y, 40, 0);
    ok(await pts('mc_t') !== vAntes, 'o marcador continua andando');
    // destrava
    await trava.click(); await espera(300);
    ok((await trava.getAttribute('aria-pressed')) === 'true', 'o cadeado abre');
    [x, y] = await centro(600, 500);
    await P.mouse.click(x, y); await espera(300);
    ok(await A(() => !!document.querySelector('[data-alca]')), 'destravada: as alças aparecem');
    [x, y] = await centro(600, 500);
    await arrastar(x, y, 80, 40);
    ok(await pts('rg_t') !== antes, 'destravada: arrastar move a região');
    await trava.click(); await espera(200);
    ok((await trava.getAttribute('aria-pressed')) === 'false', 'trava de novo');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
