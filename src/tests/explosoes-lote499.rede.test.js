// Lote 499, com dois aparelhos: as explosões do mestre aparecem para o jogador.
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


    // cada explosão lançada pelo mestre tem de aparecer (e se desenhar) na tela do jogador
    await B.evaluate(() => { window.__fx = {}; const u = __tc, E = u.Explosoes; setInterval(() => { for (const f of (u.App.habFx || [])) window.__fx[f.an] = Math.max(window.__fx[f.an] || 0, Math.round(performance.now() - f.t0)); }, 40); window.__dz = {}; });
    await C.evaluate(() => { const v = document.activeElement; if (v && v.blur) v.blur(); __tc.EfeitosMestre.abrir('b'); }); await w(300);
    await C.locator('[data-ef="bmbpolvora"]').click(); await w(200);
    const px = await C.evaluate(() => { const u = __tc, c = u.Store.scene().cell; return u.EfeitosMestre.clique({ x: 10 * c, y: 8 * c }); }); ok(px, 'o mestre clica no mapa');
    const viu = () => B.evaluate(() => window.__fx); ok(await ate(async () => (await viu()).bmbpolvora > 1500, 12000), 'o jogador vê a bomba até o fim — ' + JSON.stringify(await viu()));
    if (process.env.TC_SCRATCH) await J.screenshot({ path: process.env.TC_SCRATCH + '/l499-jogador.png' });
    const ids = await C.evaluate(() => { __tc.EfeitosMestre.cancelar(); return __tc.Explosoes.ids; });
    for (const id of ids.filter(x => x !== "bmbpolvora")) { await C.evaluate(id => { const u = __tc, c = u.Store.scene().cell; u.EfeitosMestre.lancar(id, 9 * c, 7 * c, { r: 1.5, f: 'circ' }); }, id); await w(700); }
    { await ate(async () => { const f = await viu(); return ids.every(i => f[i]); }, 15000); const f = await viu(); ok(ids.every(i => f[i]), 'todas chegam ao jogador — faltaram: ' + ids.filter(i => !f[i]).join()); }
    // um segundo aparelho do mestre: quem lança é o que NÃO transmite; o jogador e o outro mestre têm de ver
    const M2 = (await t.device({ name: 'mestre2', seed })).page; await M2.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500, M2); await loginTela(M2, c.mestre, c.senha); await M2.evaluate(m => TC.mesas.abrir(m), await M.evaluate(() => TC.mesas.atual.id || TC.mesas.atual)); await w(800, M2); await M2.keyboard.press('Escape'); await w(300, M2); await M2.locator('#tab-cenas').click(); let C2 = null;
    ok(await ate(async () => { C2 = await quadro(M2, /\/cenas\//); return C2 && await C2.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'mestre' && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o segundo mestre abre a mesma cena'); await w(2500);
    const espia = f => f.evaluate(() => { window.__fx = {}; if (window.__esp) return; window.__esp = setInterval(() => { for (const f of (__tc.App.habFx || [])) window.__fx[f.an] = 1; }, 30); }), lanca = (f, id) => f.evaluate(id => { const u = __tc, c = u.Store.scene().cell; u.EfeitosMestre.lancar(id, 9 * c, 7 * c, { r: 1.5, f: 'circ' }); }, id), tem = async (f, id) => ate(async () => (await f.evaluate(() => window.__fx))[id], 8000);
    let n = 0; for (const [de, outro, id] of [[C, C2, 'bmbpolvora'], [C2, C, 'bmbgelo'], [C, C2, 'bmbfumaca'], [C2, C, 'bmbiroma'], [C, C2, 'bmbvazio']]) { await espia(B); await espia(C); await espia(C2); await lanca(de, id); ok(await tem(B, id), 'mestre ' + (n % 2 + 1) + ' lança ' + id + ': o jogador vê'); ok(await tem(outro, id), 'mestre ' + (n++ % 2 + 1) + ' lança ' + id + ': o outro mestre vê'); await w(1200); }
    /* (lote 521) dois mestres: o som do bardo nos três, e o golpe que está rolando não some quando o outro mestre mexe na cena */
    for (const f of [B, C, C2]) await f.evaluate(() => { TC.musica.tocados.length = 0; });
    const toca = (f, nt) => f.evaluate(([id, nt]) => __tc.Store.tx('nt', () => __tc.Store.upd('tokens', id, { nt })), [tokId, nt]), ouviu = (f, q) => ate(() => f.evaluate(q => TC.musica.tocados.includes(q), q), 10000);
    await espia(B); await espia(C2); await toca(C, { l: 'v', cb: null }); ok(await ouviu(C2, 'v') && await ouviu(B, 'v'), 'mestre 1 toca: o outro mestre e o jogador ouvem'); ok(await tem(C2, 'nota') && await tem(B, 'nota'), 'e veem a onda');
    await w(1500); await espia(C); await toca(C2, { l: 'vz', cb: null }); ok(await ouviu(C, 'z') && await ouviu(B, 'z'), 'mestre 2 toca: o outro mestre e o jogador ouvem'); await w(1500);
    await toca(C, { l: '', cb: null, m: 'vz', i: 'm_9' }); ok(await ouviu(C2, 'vz') && await ouviu(B, 'vz'), 'a música lançada: todos ouvem'); await w(1500);
    for (const [de, outro, nome] of [[C, C2, '2'], [C2, C, '1']]) { await outro.evaluate(() => { const c = __tc.Store.scene().cell; __tc.GolpeEsp.toca({ g: 'combo', a: '', c: '#ff0000', c2: '#0000ff', n: __tc.EfeitosMestre.LISTA ? __tc.EfeitosMestre.LISTA.find(e => e.cb).cb.k : '', r: 2, ms: 9000, pts: [[5 * c, 5 * c]], bat: [] }); }); await w(300); const antes = await outro.evaluate(() => __tc.GolpeEsp.ativo()); await de.evaluate(id => __tc.Store.tx('anda', () => __tc.Store.upd('tokens', id, { x: __tc.Store.get('tokens', id).x + __tc.Store.scene().cell })), tokId); const x = await de.evaluate(id => __tc.Store.get('tokens', id).x, tokId);
      ok(await ate(() => outro.evaluate(([id, x]) => __tc.Store.get('tokens', id).x === x, [tokId, x]), 7000), 'o que um mestre muda chega ao mestre ' + nome); ok(antes && await outro.evaluate(() => __tc.GolpeEsp.ativo()), 'e o golpe na tela do mestre ' + nome + ' continua (antes: ' + antes + ')'); await w(1500); }
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
