// Lote 531, com dois aparelhos: o que o mestre pinta (traço, borracha, corrente) e o tornado chegam iguais ao jogador.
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
  const nomeMesa = 'Cenas L436 ' + Date.now().toString(36);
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


    const iguais = async (f, m) => { let a, b2; const r = await ate(async () => { a = JSON.stringify(await C.evaluate(f)); b2 = JSON.stringify(await B.evaluate(f)); return a === b2 && a !== 'null' && a !== '[]'; }, 12000); ok(r, m + (r ? '' : ': ' + a + ' // ' + b2)); return a; }, marcas = () => __tc.Store.scene().shapes.filter(s => s.k === 'marca' && s.m !== 'cenario').map(s => [s.id, s.m, s.tz, s.bo || 0, s.ele || 0, s.f || 0]), tor = () => (__tc.Store.scene().tors || []).map(v => [v.el, v.x, v.y, v.pres.length]);
    const pinta = (t2, l, o) => C.evaluate(([t2, l, o]) => { const P = __tc.Pincel, c = __tc.Store.scene().cell; Object.assign(P.op, { t: t2, bo: false, q: false, f: false, c: null }, o); P.solta(l.map(q => [q[0] * c, q[1] * c]), c); }, [t2, l, o || {}]);
    await pinta('poca', [[2, 7], [4, 7.4], [7, 7]]); await pinta('eletrica', [[6.8, 7], [10, 8]], { f: true }); let a = await iguais(marcas, 'a água e a corrente chegam ao jogador'); ok(/"poca".*,1,\{/.test(a), 'com a poça eletrificada'); await pinta('sangue', [[5, 7], [5, 7.2]], { bo: true }); await iguais(marcas, 'a borracha também'); await w(800, J); if (process.env.FOTOS) await J.screenshot({ path: process.env.FOTOS + '/r531-pincel.png' });
    await C.evaluate(() => { const c = __tc.Store.scene().cell; __tc.Tornado.nasce({ x: c * 4.5, y: c * 4, r: 2 }); }); ok(await ate(() => C.locator('.pv-modal').isVisible().then(v => v || C.evaluate(() => __tc.Store.scene().tors[0].pres.length > 0))), 'puxou'); await ate(() => C.evaluate(id => __tc.Store.scene().tors[0].pres.includes(id), tokId)); a = await iguais(tor, 'o tornado e quem ele prendeu'); ok(await ate(() => B.evaluate(id => __tc.Tornado.preso(id) && __tc.Sons.lacos.size === 1, tokId)), 'o Selene gira na tela do jogador, com o som'); await w(1200, J); if (process.env.FOTOS) await J.screenshot({ path: process.env.FOTOS + '/r531-tornado.png' }); ok(await B.locator('.ge-tor').count() === 1 && await B.locator('.ge-tor button').count() === 0, 'o jogador vê a faixa, sem botões');
    await C.evaluate(() => { const v = __tc.Store.scene().tors[0], c = __tc.Store.scene().cell; __tc.Tornado.anda(v.id, c * 5, c * 7); }); a = await iguais(tor, 'andou e mudou de elemento nos dois'); ok(/raio|agua/.test(a), 'na poça eletrificada: ' + a); await w(1500); await C.evaluate(() => __tc.Tornado.acaba(__tc.Store.scene().tors[0].id, false)); ok(await ate(() => B.evaluate(id => !(__tc.Store.scene().tors || []).length && !__tc.Tornado.preso(id) && !__tc.Sons.lacos.size, tokId)), 'acabou nos dois, e o som parou');
    ok(!t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load/i.test(e)).length, 'sem erros: ' + t.errs.slice(0, 2).join().slice(0, 300));
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
