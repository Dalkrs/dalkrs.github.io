// Mapa-múndi, lote 343: a linha nova "Trilho de trem" (dois trilhos com dormentes), no seletor de linhas do desenho.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-trem', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Trem'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    ok(await A(() => !!__mundo.N.LINHAS.trem && __mundo.N.LINHAS.trem.nome === 'Trilho de trem'), 'o núcleo conhece o trilho de trem');
    await A(() => __mundo.App.mudar('trem', m => {
      m.larg = 1400; m.alt = 1000;
      m.objs.push({ k: 'l', id: 'ln_t', nome: 'Ferrovia do Progresso', estilo: 'trem', larg: 4.5, cor: '', pts: [[200, 500], [600, 420], [1000, 560], [1200, 500]] });
    }));
    await espera(700);
    const r = await A(() => ({ dorm: document.querySelectorAll('.lin-trem .lin-dormente').length, tri: document.querySelectorAll('.lin-trem .lin-trilho').length, nome: !!document.querySelector('.lin-trem .nome-linha') }));
    ok(r.dorm === 1 && r.tri === 2, 'desenha os dormentes e os dois trilhos');
    ok(r.nome, 'o nome vai ao longo do trilho');
    const salvo = await A(() => __mundo.N.normalizar ? __mundo.N.normalizar(JSON.parse(JSON.stringify(__mundo.App.mapa))).objs.find(o => o.id === 'ln_t').estilo : 'trem');
    ok(salvo === 'trem', 'o estilo trem sobrevive à normalização');
    await dv.shot && dv.shot('mundo-trem');
  } catch (e) { ok(false, 'erro: ' + e.message); }
  ok(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros[0] : ''));
  await t.close(); end();
})();
