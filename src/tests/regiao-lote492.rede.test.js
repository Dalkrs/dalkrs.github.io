// Lote 492, com dois aparelhos: o mapa que já está no ar cresce (Shift+R), a parte nova chega coberta ao jogador,
// os efeitos de quem entra passam pela tela dele, e nada do plano chega a ele.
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
  const nomeMesa = 'Cenas L492 ' + Date.now().toString(36);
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
    // uma cena pequena no ar, com o jogador nela; depois ela cresce para a direita
    const id2 = await C.evaluate(async uid => { const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'regiao'), st = Object.assign(L.padrao(), { bioma: 'floresta', agua: 'rio', caminho: 'estrada', tamanho: 'pequeno' }), sc = await L.criar(L.gerar(st, { seed: 5, estilo: 'cor' }), 'Partida', st); const c = sc.cell, t = T.newToken(sc, 6 * c, 6 * c, { name: 'Selene', owner: uid }); sc.tokens.push(t); T.Store.addScene(sc); T.UI.switchScene(sc.id); return t.id; }, jogId); await w(800);
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); ok(await ate(() => B.evaluate(id => !!__tc.Store.get('tokens', id), id2), 40000), 'o jogador vê a cena pequena');
    const c0 = await B.evaluate(() => __tc.Store.scene().cols); await C.evaluate(() => __tc.RegiaoUI.abrir({ vivo: true })); await w(500);
    await C.evaluate(() => { const P = __tc.RegiaoUI._p(), m = P.n >> 1, b = m * P.n + m + 1; P.nv.push(b); P.al.push({ t: 'p', k: 'penhasco', x: (m + 1.5) * 32, y: (m + 0.5) * 32, r: 12 }); P.ps.push({ id: 77, t: 'e', k: 'sombra', no: 'Sombra enorme', b, al: 'cena' }); });
    await C.locator('.rgp-seg.abas button').nth(1).click(); await C.locator('#rgp-guarda').click(); await w(600); if (await C.locator('#rgp-simaplica').count()) await C.locator('#rgp-simaplica').click();
    ok(await ate(() => C.evaluate(c => __tc.Store.scene().cols > c, c0), 90000), 'o mapa cresceu para o mestre'); ok(await ate(() => B.evaluate(c => __tc.Store.scene().cols > c, c0), 40000), 'e para o jogador, na mesma cena');
    ok(await B.evaluate(id => { const s = __tc.Store.scene(); return !!__tc.Store.get('tokens', id) && !!(s.fog && s.fog.manual) && s.fogOps.length > 0; }, id2), 'a parte nova chega coberta, com o token dele no lugar');
    const nada = () => B.evaluate(() => { const t = JSON.stringify(__tc.Store.scene()); return !t.includes('"plano"') && !t.includes('Sombra enorme') && !document.getElementById('regiaoViva') && !document.getElementById('rgv-efeito'); }); ok(await nada(), 'sem plano, sem aviso, sem minimapa');
    // o jogador entra na parte: o aviso é só do mestre, e o efeito só vem depois do sim
    await w(1500); await B.evaluate(([id, x]) => { const S = __tc.Store, c = S.scene().cell; S.tx('Mover', () => S.upd('tokens', id, { x: x * c, y: 12 * c })); }, [id2, c0 + 14]);
    if (process.env.VER) { await w(6000); console.log(JSON.stringify(await C.evaluate(id => { const s = __tc.Store.scene(), t = __tc.Store.get('tokens', id), P = s.plano || {}; return [s.cols, t && [t.x / s.cell, t.y / s.cell, t.owner, t.kind], P.n, P.ox, P.oy, P.ps, P.vi, P.nv, !!document.getElementById('regiaoViva'), !!document.querySelector('.modal')]; }, id2))); }
    ok(await ate(async () => (await C.locator('#rgv-efeito').count()) === 1, 20000), 'o mestre recebe a pergunta'); ok(await nada() && await B.evaluate(() => !__tc.Store.scene().pas), 'o jogador não sabe de nada');
    await C.locator('#rgv-ativa').click(); ok(await ate(() => B.evaluate(() => (__tc.Store.scene().pas || {}).k === 'sombra'), 12000), 'Ativar: a sombra passa na tela do jogador');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/willReadFrequently|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
