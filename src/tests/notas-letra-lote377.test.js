// Lote 377: o botão "Tela cheia" escrito e A− / A+ no texto do caderno (lembrado neste aparelho).
const { start, checker } = require('./lib');
const { ok, end } = checker();
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'letra377', w: 1366, h: 768 });
  const w = ms => P.waitForTimeout(ms);
  const E = (fn, a) => P.evaluate(fn, a);
  await P.goto(t.base + 'versao.json'); await w(100);
  const css = await E(async () => { const s = await (await fetch('index.html')).text(); return s.split('<style>')[1].split('</style>')[0]; });
  await E(() => { document.documentElement.innerHTML = '<head></head><body style="display:flex;height:740px"><div style="flex:1"></div><button id="bt">Notas</button><aside id="notas" class="notas" hidden></aside></body>'; });
  await P.addStyleTag({ content: css });
  await P.addScriptTag({ url: t.base + 'tc/notas.js' });
  const mk = () => E(() => {
    const docs = new Map(), ouv = {}, emit = (ev, ...a) => (ouv[ev] || []).forEach(f => f(...a));
    window.__ls = window.__ls || {};
    const dados = { on: (ev, f) => (ouv[ev] = ouv[ev] || []).push(f), col: () => ({ pronta: Promise.resolve(), todas: () => [...docs.values()], pegar: id => docs.get(id) || null,
      gravar: (id, x) => { docs.set(id, Object.assign({ id }, docs.get(id) || {}, x)); emit('muda', 'documentos', docs.get(id), 'local'); }, apagar: id => docs.delete(id) }) };
    const mesas = { atual: { id: 'm1', cargo: 'mestre', papel: 'mestre', campanhas: [] }, on: () => {}, campanha: () => null };
    window.__api = TC.notas.iniciar({ mesas, dados, toast: () => {}, confirmar: () => {}, botao: document.getElementById('bt'), painel: document.getElementById('notas'),
      guarda: { ler: k => window.__ls[k] || null, gravar: (k, v) => { window.__ls[k] = v; } }, ir: () => {}, indice: () => Promise.resolve([]), buscar: () => [] });
    window.__api.abrir(true);
  });
  await mk(); await w(200);
  await P.locator('#nt-novo').click(); await w(200);
  const fs = () => E(() => parseFloat(getComputedStyle(document.getElementById('nt-texto')).fontSize));
  ok(await P.locator('#nt-cheia').innerText() === '⤢ Tela cheia', 'o botão diz "Tela cheia"');
  ok(await fs() === 14 && await P.locator('#nt-menos').isDisabled(), 'começa em 14, A− desligado');
  for (let i = 0; i < 5; i++) await P.locator('#nt-mais').click();
  ok(await fs() === 28 && await P.locator('#nt-mais').isDisabled() && await P.locator('#nt-letra').innerText() === '200%', 'A+ vai até o dobro: ' + await fs());
  await P.screenshot({ path: __dirname + '/shot-letra377.png' });
  await P.locator('#nt-cheia').click(); await w(200);
  ok(await fs() === 28 && await P.locator('#nt-cheia').innerText() === '⤡ Tela pequena', 'na tela cheia também, e o botão diz "Tela pequena"');
  await P.locator('#nt-menos').click(); await w(50);
  ok(await fs() === 24, 'A− diminui');
  await P.locator('#nt-letra').click(); await w(50);
  ok(await fs() === 15.5 && await E(() => !window.__ls['tinycats:notas-letra']), 'clicar no 100% volta ao normal');
  await P.locator('#nt-letra').click(); await w(50);
  await E(() => { window.__ls['tinycats:notas-letra'] = '24'; });
  await mk(); await w(200);
  ok(await E(() => window.__ls['tinycats:notas-letra']) === '24' && await E(() => document.getElementById('notas').style.getPropertyValue('--nt-fs')) === '24px', 'fica lembrado');
  await E(() => { window.__ls['tinycats:notas-letra'] = '24'; });
  await t.close(); end();
})();
