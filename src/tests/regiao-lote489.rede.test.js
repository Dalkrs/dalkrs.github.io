// Lote 489, com dois aparelhos: a região planejada no ar. O jogador vê o mapa, anda, e nada do plano chega a ele.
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
  const nomeMesa = 'Cenas L489 ' + Date.now().toString(36);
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
    let env = 0; J.on('response', async r => { if (/rest\/v1/.test(r.url())) try { const n = (await r.body()).length; env += n; if (process.env.VER) console.log(new Date().toISOString().slice(14, 23), r.request().method(), r.url().replace(/.*rest\/v1\//, '').slice(0, 130), n); } catch (e) { /* sem corpo */ } });
    const pronto = await C.evaluate(async () => { const T = __tc, G = T.RegiaoGen; T.RegiaoUI.abrir(); const P = T.RegiaoUI._p(); P.n = 5; P.de = 'livre'; P.tema = 'bandidos'; P.como = 'auto'; T.RegiaoUI._monte(); return P.ps.length; }); ok(pronto > 5, 'a proposta');
    await C.locator('.modal button', { hasText: 'Criar a região' }).or(C.locator('#rgp-vai')).first().click(); await w(400); if (await C.locator('#rgp-criar').count()) await C.locator('#rgp-criar').click();
    ok(await ate(() => C.evaluate(() => !!__tc.Store.scene().plano), 120000), 'a região foi criada'); await w(8000);
    // o token do jogador entra, no meio
    const id2 = await C.evaluate(uid => { const u = __tc, S = u.Store, sc = S.scene(), c = sc.cell, t = u.newToken(sc, 60 * c, 80 * c, { name: 'Selene', owner: uid }); S.tx('t', () => S.add('tokens', t)); return t.id; }, jogId);
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click();
    ok(await ate(() => B.evaluate(id => !!__tc.Store.get('tokens', id) && __tc.Store.scene().cols === 160, id2), 40000), 'o jogador vê o mapa inteiro, com o token dele'); await w(6000);
    console.log('baixado pelo jogador (KB):', Math.round(env / 1024));
    const nada = () => B.evaluate(() => { const t = JSON.stringify(__tc.Store.scene()); return !t.includes('"plano"') && !t.includes('"rg"') && !document.getElementById('regiaoViva'); }); ok(await nada(), 'sem plano, sem minimapa');
    const esc = await C.evaluate(() => __tc.Store.scene().tokens.filter(t => t.rg).map(t => t.id)), ops = f => f.evaluate(() => ((__tc.Store.scene().rv || {}).p || []).length), f0 = await ops(C); ok(f0 > 1, 'o mapa se revela onde ele está');
    // o jogador anda sozinho: o mestre revela e chama quem está perto
    await C.evaluate(() => { const P = JSON.parse(JSON.stringify(__tc.Store.scene().plano)); P.ps.filter(p => p.t === 'g').forEach(p => { p.b = 18; p.q = 'fica'; }); __tc.Store.remoteIn(__tc.Store.S.current, [{ t: 'scn', p: { plano: P } }]); });
    console.log('— anda'); env = 0; for (let k = 0; k < 6; k++) { await B.evaluate(([id, k]) => { const S = __tc.Store, c = S.scene().cell; S.tx('Mover', () => S.upd('tokens', id, { x: (66 + k * 5) * c, y: (82 + k * 3) * c })); }, [id2, k]); await w(3000); } console.log('6 passos (KB):', Math.round(env / 1024)); await B.evaluate(id => { const S = __tc.Store, c = S.scene().cell; S.tx('Mover', () => S.upd('tokens', id, { x: 100 * c, y: 100 * c })); }, id2);
    ok(await ate(async () => (await ops(C)) > f0 && (await ops(B)) === (await ops(C)), 20000), 'andou: o mapa abriu para os dois'); ok(await ate(() => C.evaluate(() => __tc.Store.scene().tokens.some(t => t.rg)), 10000), 'os grupos de perto entraram no mapa do mestre'); ok(await nada(), 'e o jogador ainda não sabe');
    const g = await C.evaluate(() => { const t = __tc.Store.scene().tokens.find(t => t.rg); __tc.RegiaoViva.mostra(t.rg); return t.id; }); ok(await ate(() => B.evaluate(id => !!__tc.Store.get('tokens', id), g), 15000), 'o mestre mostrou: o jogador vê o grupo'); console.log('andar e mostrar (KB):', Math.round(env / 1024));
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/willReadFrequently|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
