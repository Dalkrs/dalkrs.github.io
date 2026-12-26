// Lotes 470 a 474, com dois aparelhos: a entrada pela fenda, as reações, a fase nova e as mecânicas chegam ao jogador; o que o chefe
// ainda vai fazer, não.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const seed = { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' };
  const M = (await t.device({ name: 'mestre', mudou: true, lembretes: true, seed })).page;
  const J = (await t.device({ name: 'jogador', mudou: true, lembretes: true, w: 1300, h: 860, seed })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re, vezes = 60) => { for (let i = 0; i < vezes; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* moldura recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(250); } };
  // as gravações do documento de pedidos que saem do aparelho do jogador
  const gravacoes = [];
  J.on('request', r => { if (/\/rest\/v1\/documentos/.test(r.url()) && /cena%3Apedido|cena:pedido/.test(r.url() + (r.postData() || '')) && r.method() !== 'GET') gravacoes.push(Date.now()); });

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await M.evaluate(() => { localStorage.setItem('tinycats:mudou:habilidades-438', '1'); localStorage.setItem('tinycats:aviso-mestre:habilidades-226', '1'); }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Cenas L436 ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa, { semCodigo: false });
  let apagada = false;
  try {
    await J.goto(t.base + '?debug', { waitUntil: 'load' }); await J.evaluate(() => { localStorage.setItem('tinycats:mudou:habilidades-438', '1'); localStorage.setItem('tinycats:aviso-mestre:habilidades-226', '1'); }); await w(1500, J);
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



    // o chefe com linha do tempo, reações, postura e uma mecânica nova; o que o jogador vê e o que não vê
    const boss = await C.evaluate(() => { const u = __tc, S = u.Store, sc = S.scene(), c = sc.cell, k = u.newToken(sc, 9 * c, 3 * c, { name: 'Rei Golem', size: 2, owner: null, lado: 'Inimigo', hidden: true }); S.tx('chefe', () => S.add('tokens', k)); S.tx('c', () => { let f = 0; S.upd('tokens', k.id, { bars: S.get('tokens', k.id).bars.map(b => (f++ ? b : Object.assign({}, b, { v: 200, m: 200, on: true }))) }); }); u.ChefeProntos.aplicar('loucura', k.id); return k.id; });
    await C.evaluate(id => __tc.Chefe.entradaDeCinema(id), boss); await w(500);
    ok(await ate(() => B.evaluate(id => { const t = __tc.Store.get('tokens', id); return !!t && t.ch && t.ch.k === 'p:karvevas'; }, boss), 15000), 'o chefe sai da fenda na tela do jogador');
    const pub = await B.evaluate(id => Object.keys(__tc.Store.get('tokens', id).chefe).join(), boss); ok(!/\b(lt|reas|mec|rot|entk|falas|fxp|nf)\b/.test(pub), 'o jogador não recebe o que o chefe vai fazer: ' + pub); ok(/\bpo\b/.test(pub), 'mas vê a postura');
    await C.evaluate(id => __tc.ChefePainel.reagir(id, 'rir'), boss); ok(await ate(() => B.evaluate(id => { const c = __tc.Store.get('tokens', id).chefe; return c.re && c.re.k === 'rir' && __tc.ChefePainel.ativo(); }, boss), 8000), 'o jogador vê a reação');
    ok(await B.evaluate(() => { __tc.ChefePainel.abrir(); return !document.getElementById('chefePainel') && !document.querySelector('.cb-cmd'); }), 'o jogador não abre a tela de comando');
    await C.evaluate(() => { __tc.Act.turnAdd(__tc.Store.scene().tokens.filter(t => !t.prop)); __tc.Act.turnPatch(x => { x.on = true; x.cid = 'cb'; x.round = 1; x.cur = x.list[0].id; }, 't'); });
    await C.evaluate(id => { const u = __tc, S = u.Store; u.ChefeMec.criar(S.get('tokens', id), S.get('tokens', id).chefe.mec.find(m => m.k === 'tabuleiro'), {}); }, boss); ok(await ate(() => B.evaluate(() => __tc.Store.scene().effects.some(e => e.k === 'cels' && e.cels.length > 20)), 8000), 'o tabuleiro chega ao jogador');
    await C.evaluate(id => { const S = __tc.Store; S.tx('v', () => { let f = 0; S.upd('tokens', id, { bars: S.get('tokens', id).bars.map(b => (f++ ? b : Object.assign({}, b, { v: 0 }))) }); }); }, boss); await w(600); await C.evaluate(id => __tc.ChefeTempo.passar(id), boss);
    ok(await ate(() => B.evaluate(id => { const t = __tc.Store.get('tokens', id); return t && t.chefe.av && t.chefe.av.t === 'FASE 2' && t.chefe.p === 1; }, boss), 8000), 'a fase 2 aparece para o jogador, com a barra cheia'); await w(9000);
    ok(await ate(() => B.evaluate(() => (__tc.Store.scene().doms || []).some(d => d.t === 'xadrez')), 8000), 'o domínio da fase 2 também');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
