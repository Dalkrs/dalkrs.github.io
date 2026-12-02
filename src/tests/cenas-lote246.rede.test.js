// Lote 246 (as Cenas), numa mesa de verdade (banco local de ensaio ou o projeto real), com o mestre e um jogador:
//   · o jogador anda com o token passo a passo, depressa: os pedidos vão juntos (poucas gravações do documento de pedidos,
//     não uma por passo) e o mestre aplica todos, na ordem — o token chega aonde o jogador parou;
//   · depois que o mestre confirma, o jogador não grava de novo na hora só para tirar da fila o que já foi aplicado: a
//     limpeza espera alguns segundos (ou vai junto com o próximo pedido).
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
  const nomeMesa = 'Cenas L246 ' + Date.now().toString(36);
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
    await w(3000, J);                                        // (o que a abertura grava fica para trás)

    // ---------- lote 246: o NPC com a Vida escondida e o efeito de uma habilidade ----------
    const npc = await C.evaluate(() => {
      const u = __tc, sc = u.Store.scene(), cl = sc.cell;
      const n = u.newToken(sc, cl * 8, cl * 3, { name: 'Bandido' }); n.barVis = 'bar';
      n.bars[0] = Object.assign({}, n.bars[0], { n: 'Vida', v: 50, m: 50, on: true, vis: 'bar' });
      u.Store.tx('Criar', () => u.Store.add('tokens', n));
      return n.id;
    });
    ok(await ate(async () => await B.evaluate(id => !!__tc.Store.get('tokens', id), npc), 15000), 'o jogador vê o NPC');
    await B.evaluate(() => { window.__floats = []; window.__fx = []; setInterval(() => { for (const f of __tc.App.floats) if (!window.__floats.includes(f.text)) window.__floats.push(f.text); for (const f of (__tc.App.habFx || [])) if (!window.__fx.includes(f.an)) window.__fx.push(f.an); }, 50); });
    await C.evaluate(id => { const u = __tc, t = u.Store.get('tokens', id), bars = t.bars.slice(); bars[0] = Object.assign({}, bars[0], { v: 20 }); u.Store.tx('Golpe', () => u.Store.upd('tokens', id, { bars })); }, npc);
    ok(await ate(async () => (await B.evaluate(() => JSON.stringify(window.__floats))).includes('30'), 15000), 'o jogador vê o número do golpe (30) mesmo sem ver a Vida do NPC: ' + await B.evaluate(() => JSON.stringify(window.__floats)));
    // o mestre usa uma habilidade com a animação "Corte": o jogador vê o efeito
    await C.evaluate(([a, b]) => { const u = __tc; u.HabAcao.comecar({}, u.Store.get('tokens', a), { v: 1e9 }, { id: 'ed:x', nome: 'Talho', custo: 0, desc: 'x', an: 'corte', el: 'FOGO', sp: { m: 'alvo', al: 10, d: 1 } }, () => {}); }, [tokId, npc]);
    const pb = await C.evaluate(b => { const u = __tc, sc = u.Store.scene(), t = u.Store.get('tokens', b); return { x: t.x + t.size * sc.cell / 2, y: t.y + t.size * sc.cell / 2 }; }, npc);
    await C.evaluate(p => __tc.HabAcao.clique(p), pb);
    ok(await ate(async () => (await B.evaluate(() => window.__fx)).includes('corte'), 15000), 'o jogador vê a animação da habilidade do mestre (Corte)');
    if (await C.locator('.ha-janela').count()) await C.locator('.ha-janela .modal-a button', { hasText: 'Cancelar' }).click().catch(() => {});

    await apagarMesaTela(M, nomeMesa); apagada = true;
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
