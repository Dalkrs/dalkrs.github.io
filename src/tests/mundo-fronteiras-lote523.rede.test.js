// Mapa-múndi, lote 523, numa mesa: as marcações do editor de fronteiras ficam salvas, chegam ao outro aparelho do mestre com o editor aberto, e o jogador não as recebe.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
const j = JSON.stringify;

(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', seed: { 'tinycats:aba': 'mundo' } })).page;
  const J = (await t.device({ name: 'jogador', w: 1250, h: 820, seed: { 'tinycats:aba': 'mundo' } })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re) => { for (let i = 0; i < 60; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* moldura recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(400); } };
  // eslint-disable-next-line
  const doc = (p, id) => p.evaluate(id => { const l = TC.dados.col('documentos').pegar(id); return l && !l.apagado ? l.dados : null; }, id);
  const marca = (F, id) => F.evaluate(id => { const g = document.querySelector(`#mundo svg [data-id="${id}"] .missao`); if (!g) return null; const cls = g.getAttribute('class'); return { e: (cls.match(/\bm-(ativa|feita|falhou)\b/) || [])[1], so: /so-mestre/.test(cls), dica: (g.querySelector('title') || {}).textContent || '' }; }, id);
  const MIS = (e, oculta) => ({ t: 'O dragão de Urgm', d: 'Ele voltou.', r: '', e, de: 'm', c: 1 });
  let nomeMesa = null;
  try {
    // ---------- a mesa e o jogador ----------
    await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
    await loginTela(M, c.mestre, c.senha);
    nomeMesa = 'Missao E2E ' + Date.now().toString(36);
    const codigo = await criarMesaTela(M, nomeMesa);
    await J.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500, J);
    await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, codigo, 'Dalmo');

    const abre = async p => { await p.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); location.hash = '#/mundo'; }); let W = null; await ate(async () => { W = await quadro(p, /\/mundo\//); return W && await W.evaluate(() => !!window.__mundo && __mundo.App.pronto && __mundo.App.naMesa && __mundo.App.papel === 'mestre'); }); return W; };
    const W = await abre(M), mapa = await W.evaluate(() => { const { App } = __mundo; App.criarMapa('Ilha'); App.mudar('montar', m => { m.objs.push({ k: 'r', id: 'rA', nome: 'Reino A', pts: [[0, 0], [500, 0], [500, 600], [0, 600]] }); }); App.mostrarAosJogadores(App.mapa.id); return App.mapa.id; });
    const M2 = (await t.device({ name: 'mestre2', seed: { 'tinycats:aba': 'mundo' } })).page; await M2.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500, M2); await loginTela(M2, c.mestre, c.senha); await M2.evaluate(m => TC.mesas.abrir(m), await M.evaluate(() => TC.mesas.atual.id || TC.mesas.atual)); await w(800, M2); const W2 = await abre(M2);
    ok(await ate(() => W2.evaluate(id => { if (__mundo.App.mapa && __mundo.App.mapa.id === id && (__mundo.App.mapa.objs || []).length) { if (!document.getElementById('frt')) MundoFronteiras.abrir(); return !!document.getElementById('frt'); } return false; }, mapa)), 'o segundo aparelho do mestre abre o editor');
    await W.locator('#zFront').click(); await w(500); await W.locator('#frt-marca').click(); const b = await W.locator('#frtArea').boundingBox(); await M.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await M.keyboard.type('Segredo do norte'); await M.keyboard.press('Enter');
    ok(await ate(() => W2.evaluate(() => /Segredo do norte/.test(document.querySelector('#frt').textContent))), 'a marcação aparece no editor aberto do outro aparelho'); ok(await ate(async () => { const l = await M.evaluate(id => { const l = TC.dados.col('documentos').pegar(id); return l && [l.vis, l.dados.m.length, TC.dados.pendentes]; }, 'mundo:frt:' + mapa); return j(l) === j(['mestre', 1, 0]); }), 'salva só para o mestre');
    ok(await ate(() => J.evaluate(id => !!TC.dados.col('documentos').pegar(id), 'mundo:pub:' + mapa)) && await J.evaluate(async () => !TC.dados.col('documentos').todas().some(l => /Segredo do norte/.test(JSON.stringify(l)))), 'o jogador recebe o mapa, mas não a marcação');
  } catch (e) {
    ok(false, 'parou: ' + String((e && e.message) || e).slice(0, 600));
  } finally {
    if (nomeMesa) { try { await apagarMesaTela(M, nomeMesa); } catch (e) { console.log('não deu para apagar a mesa de teste:', e.message); } }
    const erros = (t.errs || []).filter(e => !/^\[prep\]/.test(e) && !/Multiple GoTrueClient instances/.test(e) && !/status of (400|401|403|409)/.test(e));
    if (erros.length) console.log(erros.slice(0, 8).join('\n'));
    ok(erros.length === 0, 'sem erros inesperados no console');
    await t.close();
    end();
  }
})().catch(e => { console.error(e); process.exit(1); });
