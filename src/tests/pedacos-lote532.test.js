// Lote 532: as Cenas em pedaços. A cena abre sem o gerador; quem mestra o recebe em segundo plano; clicar antes
// dele chegar espera e abre; sem internet, avisa e deixa tentar de novo.
const { start, checker } = require('./lib');
const { ok, end } = checker();
(async () => {
  const t = await start();
  const abre = async (nome, gerador) => {
    const d = await t.device({ name: nome, w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page, pedidos = [];
    P.on('request', r => { if (/gerador\.js/.test(r.url())) pedidos.push(Date.now()); });
    if (gerador) await P.route(/gerador\.js/, gerador);
    await P.goto(t.base + 'cenas/?debug&leve', { waitUntil: 'load' });
    await P.waitForFunction(() => window.__tc && __tc.Store.scene(), null, { timeout: 30000 });
    return { d, P, pedidos, w: ms => P.waitForTimeout(ms) };
  };
  // a primeira visita cria a cena de exemplo (que usa o gerador); a segunda já tem cena
  const a = await abre('mestre');
  ok(a.pedidos.length === 1, 'a cena de exemplo pede o gerador uma vez — ' + a.pedidos.length);
  await a.w(1500);
  await a.P.reload({ waitUntil: 'load' });
  await a.P.waitForFunction(() => window.__tc && __tc.Store.scene(), null, { timeout: 30000 });
  const cedo = await a.P.evaluate(() => ({ tem: __tc.Pacotes.tem(), tok: __tc.Store.scene().tokens.length }));
  ok(cedo.tok > 3, 'a cena guardada abre — ' + JSON.stringify(cedo));
  await a.P.waitForFunction(() => __tc.Pacotes.tem(), null, { timeout: 20000 });
  ok(a.pedidos.length === 2, 'quem mestra recebe o gerador em segundo plano');
  ok(await a.P.evaluate(() => typeof Gerador !== 'undefined' && typeof CidadeGrande !== 'undefined'), 'os módulos do gerador existem depois');

  // o gerador demora: quem clica vê o aviso e a janela abre sozinha
  let solta; const espera = new Promise(r => { solta = r; });
  const b = await abre('lento', async r => { if (b0) await espera; b0 = true; await r.continue(); }); var b0;
  await b.w(3500); await b.P.reload({ waitUntil: 'load' });
  await b.P.waitForFunction(() => window.__tc && __tc.Store.scene(), null, { timeout: 30000 });
  ok(await b.P.evaluate(() => !__tc.Pacotes.tem()), 'o gerador ainda não chegou');
  // tudo que se desenha sem o gerador, com ele ainda fora
  const erros = await b.P.evaluate(async () => {
    const u = __tc, ruins = [], sc = u.Store.scene(), dorme = ms => new Promise(r => setTimeout(r, ms));
    const ve = (n, f) => { try { f(); } catch (e) { ruins.push(n + ': ' + e.message); } };
    for (const aba of ['scene', 'cena', 'tokens', 'layers', 'combate', 'sel']) { ve('aba ' + aba, () => { u.App.tab = aba; u.UI.renderAll(); }); await dorme(60); }
    ve('desenho', () => u.Render.request());
    ve('normalizar', () => u.normalizeScene(JSON.parse(JSON.stringify(sc))));
    ve('menu', () => document.querySelector('#cv').dispatchEvent(new MouseEvent('contextmenu', { clientX: 300, clientY: 300, bubbles: true })));
    await dorme(300);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return ruins;
  });
  ok(!erros.length, 'os painéis abrem sem o gerador — ' + erros.join(' | '));
  await b.P.keyboard.press('Escape');
  await b.P.evaluate(() => { __tc.Pacotes.ger(() => Gerador.abrir()); });
  await b.w(700);
  ok(/Abrindo o gerador/.test(await b.P.locator('body').innerText()), 'o aviso "Abrindo o gerador…"');
  solta();
  await b.P.waitForFunction(() => __tc.UI.modalOpen(), null, { timeout: 20000 });
  ok(true, 'a janela do gerador abre sozinha quando ele chega');

  // sem internet
  let cai = false;
  const c = await abre('fora', async r => { if (cai) await r.abort(); else await r.continue(); });
  await c.w(3500); cai = true; await c.P.reload({ waitUntil: 'load' });
  await c.P.waitForFunction(() => window.__tc && __tc.Store.scene(), null, { timeout: 30000 });
  await c.P.evaluate(() => { __tc.Pacotes.ger(() => Gerador.abrir()); }); await c.w(900);
  ok(/não carregou/.test(await c.P.locator('body').innerText()), 'sem internet: avisa');
  cai = false; await c.P.evaluate(() => { __tc.Pacotes.ger(() => Gerador.abrir()); });
  await c.P.waitForFunction(() => __tc.UI.modalOpen(), null, { timeout: 20000 });
  ok(true, 'e, com a internet de volta, abre');
  await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
