// Lote 491, com dois aparelhos: o ferimento do token. O jogador recebe o estado (nunca a Vida), o escondido não chega, e a ficha manda no tipo.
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
  const nomeMesa = 'Cenas L491 ' + Date.now().toString(36);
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
    // a ficha do Dain (mecanoide), ligada ao token do jogador; e um chefe do mestre
    await M.evaluate(uid => { const R = TC.rules, P = TC.dados.col('personagens'); P.gravar('pc_dain', { nome: 'Dain', ficha: Object.assign(R.personagemPadrao('Dain', 'pc_dain'), { raca: 'Mecanoide', recursos: [{ id: 'hp', nome: 'HP', fml: '100' }] }), skills: { arvores: [], pontos: {}, alocados: {} }, estado: {}, dono_id: uid, vis: 'mesa', ordem: 0 }); }, jogId);
    ok(await ate(() => C.evaluate(() => __tc.Fichas.on() && !!__tc.Fichas.get('pc_dain')), 30000), '(a ficha chegou nas Cenas)');
    const ids = await C.evaluate(uid => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, a = u.newToken(sc, cl * 3, cl * 3, { name: 'Dain', owner: uid, char: 'pc_dain' }), b = u.newToken(sc, cl * 6, cl * 3, { name: 'Chefe', res: 'snegro' }); b.bars = [{ n: 'HP', on: true, v: 40, m: 100, c: '#c33', k: 'bar', vis: 'none' }]; u.Store.tx('Criar', () => { u.Store.add('tokens', a); u.Store.add('tokens', b); }); return [a.id, b.id]; }, jogId);
    ok(await ate(() => C.evaluate(id => { __tc.Fichas.syncAll && __tc.Fichas.syncAll(); return __tc.Store.get('tokens', id).res === 'pecas'; }, ids[0]), 15000), 'a raça Mecanoide põe Engrenagens no token');
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400); await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'jogador' && !!__tc.Store.get('tokens', id), ids[1]); }, 40000), 'o jogador vê a cena');
    const ve = id => B.evaluate(id => { const t = __tc.Store.get('tokens', id); return { res: t.res, extra: ['fe', 'fso', 'resF', 'resM'].filter(k => k in t).join() }; }, id);
    { const v = await ve(ids[1]); ok(v.res === 'snegro' && !v.extra, 'o chefe tem sangue negro, e nada mais vai: ' + v.extra); }
    // a ficha muda: o token acompanha, e o jogador recebe
    await M.evaluate(() => { const P = TC.dados.col('personagens'), l = P.pegar('pc_dain'); P.gravar('pc_dain', Object.assign({}, l, { ficha: Object.assign({}, l.ficha, { residuo: 'estrelas' }) })); }); ok(await ate(async () => (await ve(ids[0])).res === 'estrelas', 20000), 'trocou na ficha: o jogador vê Estrelas');
    // o mestre escolhe no token: a ficha não troca mais, até ele voltar para "Igual à ficha"
    await C.evaluate(id => { const S = __tc.Store; S.tx('t', () => S.upd('tokens', id, { res: 'vidro', resF: undefined, resM: 1 })); }, ids[0]); ok(await ate(async () => (await ve(ids[0])).res === 'vidro', 15000), 'escolheu no token: vidro'); await w(2500); await C.evaluate(() => { __tc.Fichas.syncAll && __tc.Fichas.syncAll(); }); await w(800); ok((await ve(ids[0])).res === 'vidro', 'a ficha não desfaz a escolha');
    await C.evaluate(id => __tc.setSel([{ c: 'tokens', id }]), ids[0]); await w(500); await C.evaluate(() => { for (const s of document.querySelectorAll('summary')) if (/Identidade/.test(s.textContent) && !s.parentElement.open) s.click(); }); await w(300); await C.selectOption('#tk-res', ''); ok(await ate(async () => (await ve(ids[0])).res === 'estrelas', 15000), 'Igual à ficha: volta a estrelas');
    await M.evaluate(() => { const P = TC.dados.col('personagens'), l = P.pegar('pc_dain'); P.gravar('pc_dain', Object.assign({}, l, { ficha: Object.assign({}, l.ficha, { residuo: undefined, raca: 'Humano' }) })); }); ok(await ate(() => C.evaluate(id => { const t = __tc.Store.get('tokens', id); return !t.res && !t.resF; }, ids[0]), 20000), 'sem escolha e humano: volta ao sangue');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/willReadFrequently|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
