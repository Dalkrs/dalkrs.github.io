// Lote 503, com dois aparelhos: as bombas dos golpes especiais.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const seed = { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' };
  const M = (await t.device({ name: 'mestre', seed })).page;
  const J = (await t.device({ name: 'jogador', w: 1300, h: 860, seed })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re, vezes = 60) => { for (let i = 0; i < vezes; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* moldura recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(250); } };
  // as gravações do documento de pedidos que saem do aparelho do jogador
  const gravacoes = [];
  J.on('request', r => { if (/\/rest\/v1\/documentos/.test(r.url()) && /cena%3Apedido|cena:pedido/.test(r.url() + (r.postData() || '')) && r.method() !== 'GET') gravacoes.push(Date.now()); });

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Cenas L503 ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa, { semCodigo: false });
  let apagada = false;
  try {
    await J.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500, J);
    await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, codigo, 'Dalmo');
    const jogId = await J.evaluate(() => TC.conta.usuario.id);
    await M.locator('#tab-cenas').click();
    let C = null, B = null;
    ok(await ate(async () => { C = await quadro(M, /\/cenas\//); return C && await C.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'mestre' && __tc.Store.S.players.some(p => p.id === id), jogId); }, 40000), '(o mestre está nas Cenas, com o jogador da mesa)');
    if (await C.locator('.modal').count()) { await M.keyboard.press('Escape'); await w(300); }
    const tokId = await C.evaluate(uid => {
      const u = __tc, sc = u.Store.scene(), cl = sc.cell;
      const a = u.newToken(sc, cl * 3, cl * 3, { name: 'Selene', owner: uid });
      u.Store.tx('Criar', () => u.Store.add('tokens', a));
      return a.id;
    }, jogId);
    await C.locator('#airBtn').click(); await w(250);
    await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400);
    await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'jogador' && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o jogador vê a cena no ar, com o token dele');
    if (await B.locator('.modal').count()) { await J.keyboard.press('Escape'); await w(300, J); }
    await w(1200, J);                                        // (o que a abertura grava fica para trás)


    // (lote 503) a bomba grudada chega; a mina escondida, não
    const alvo = await C.evaluate(() => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, b = u.newToken(sc, cl * 7, cl * 3, { name: 'Ogro' }); u.Store.tx('Criar', () => u.Store.add('tokens', b)); return b.id; }); await w(600);
    await C.evaluate(([a, b]) => __tc.GolpeEsp.fazer({ g: 'bombagruda', a, b, c: '#5ab8ff', r: 3, bm: 'bmbgelo' }, 0), [tokId, alvo]);
    ok(await ate(() => B.evaluate(b => (__tc.Store.scene().bbs || []).some(q => q.t === b && q.bm === 'bmbgelo'), alvo), 15000), 'o jogador vê a bomba grudada'); ok(await B.evaluate(() => { const x = document.querySelector('[data-bomba="gruda"]'); return !!x && !x.querySelector('button'); }), 'e o aviso dela, sem os botões do mestre');
    await C.evaluate(a => { const c = __tc.Store.scene().cell; __tc.GolpeEsp.fazer({ g: 'minado', a, x: 9 * c, y: 9 * c, c: '#5ab8ff', r: 3, bm: 'bmbmina' }); }, tokId); ok(await ate(() => C.evaluate(() => (__tc.Store.scene().bbs || []).filter(b => b.oc).length > 3)), 'o mestre espalha as minas'); await w(3000); ok(await B.evaluate(() => !(__tc.Store.scene().bbs || []).some(b => b.oc)), 'o jogador não recebe nenhuma mina');
    await B.evaluate(() => { window.__fx = {}; setInterval(() => { for (const f of (__tc.App.habFx || [])) window.__fx[f.an] = 1; }, 40); }); await C.evaluate(() => { const T = __tc, b = T.Store.scene().bbs.find(q => q.k === 'gruda'); T.Bombas.explodir([b.id]); }); await w(600); await C.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.classList.contains('prim') || x.classList.contains('primary')).filter(x => x.offsetParent).pop(); window.__bt = b && b.textContent; });
    if (!await ate(() => B.evaluate(() => !!window.__fx.bmbgelo), 4000)) console.log('   (na tela do mestre: ' + await C.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.offsetParent).map(x => x.textContent).join(' | ').slice(-400)) + ')');
    ok(await ate(() => B.evaluate(() => !!window.__fx.bmbgelo), 4000), 'o jogador vê a explosão da bomba grudada'); ok(await ate(() => B.evaluate(() => !(__tc.Store.scene().bbs || []).length)), 'e a bomba some para ele');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
