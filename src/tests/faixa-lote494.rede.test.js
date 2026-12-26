// Lote 494, com dois aparelhos: a faixa feita puxando chega ao jogador; ele muda a barra do chefe só na tela dele.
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
  const nomeMesa = 'Cenas L494 ' + Date.now().toString(36);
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
    const ids = await C.evaluate(async uid => { const T = __tc, S = T.Store, L = T.Gerador.LUGARES.find(l => l.id === 'regiao'), st = Object.assign(L.padrao(), { bioma: 'campo', tamanho: 'pequeno' }), sc = await L.criar(L.gerar(st, { seed: 5, estilo: 'cor' }), 'Luta', st), c = sc.cell; const P = (nm, x, o) => { const t = T.newToken(sc, x * c, 6 * c, Object.assign({ name: nm }, o)); sc.tokens.push(t); return t.id; };
      const r = [P('Den', 5, { owner: uid }), P('Yanarai', 7, { owner: uid }), P('Orc', 9, { chefe: { tit: 'O Primeiro', seg: 10 } })]; S.addScene(sc); T.UI.switchScene(sc.id); T.Act.turnAdd(r.map(id => S.get('tokens', id))); const tn = JSON.parse(JSON.stringify(S.scene().turn)); tn.list.forEach((e, i) => { e.init = [18, 12, 5][i]; }); tn.on = true; tn.cur = tn.list[0].id; S.tx('t', () => S.scn({ turn: tn, perms: Object.assign({}, S.scene().perms, { turnos: true }) })); return r; }, jogId); await w(800);
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); ok(await ate(() => B.evaluate(id => !!__tc.Store.get('tokens', id), ids[0]), 40000), 'o jogador vê a cena');
    await C.evaluate(([a, b]) => { const l = __tc.Store.scene().turn.list; __tc.FaixaPuxar.une([l.find(e => e.token === b).id], l.find(e => e.token === a).id); }, ids);
    ok(await ate(() => B.evaluate(() => { const e = __tc.Store.scene().turn.list.find(x => x.toks); return !!e && e.name === 'Den e Yanarai' && e.init === 18 && !e.mem && __tc.Store.scene().turn.cur === e.id; }), 20000), 'a faixa chega ao jogador, sem a memória');
    ok(await B.evaluate(() => { __tc.UI.openTab('turn'); return !document.querySelector('.turn-elo, .band-f, .turns.puxa'); }), 'o jogador não tem os botões de juntar');
    ok(await ate(async () => (await B.locator('#chefeBarras .chefe-barra').count()) === 1, 12000), 'o jogador vê a barra do chefe'); const cx = P => P.locator('#chefeBarras').boundingBox(), m0 = await cx(C), b0 = await cx(B);
    await (B.mouse || B.page().mouse).move(b0.x + 25, b0.y + 12); await (B.mouse || B.page().mouse).down(); await (B.mouse || B.page().mouse).move(b0.x, 260, { steps: 5 }); await (B.mouse || B.page().mouse).move(110, 200, { steps: 5 }); await (B.mouse || B.page().mouse).up(); await w(1800); const b1 = await cx(B), m1 = await cx(C); ok(b1.y < b0.y - 80, 'o jogador mudou a barra: ' + JSON.stringify([b0, b1])); ok(Math.abs(m1.x - m0.x) < 3 && !(await C.locator('#chefeBarras.solto').count()), 'a do mestre ficou onde estava');
    await C.evaluate(() => { const e = __tc.Store.scene().turn.list.find(x => x.toks); __tc.FaixaPuxar.tira(e.id, e.toks.slice(), e.toks[1]); }); ok(await ate(() => B.evaluate(b => { const tn = __tc.Store.scene().turn, e = tn.list.find(x => x.id === tn.cur); return !tn.list.some(x => x.toks) && !!e && e.token === b && e.init === 12; }, ids[1]), 20000), 'separou: a vez ficou com a Yanarai');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/willReadFrequently|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
