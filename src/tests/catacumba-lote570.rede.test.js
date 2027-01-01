// Lotes 568 a 570, com dois aparelhos: a catacumba sem os segredos, a aura, o muro e as nuvens no aparelho do jogador.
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
  const nomeMesa = 'Cenas L570 ' + Date.now().toString(36);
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
    // o mestre cria a catacumba e mostra
    const tokId = await C.evaluate(async uid => { const u = __tc, B = u.CatacumbaBase; await u.Pacotes.ger(); const P = B.sorteia({ t: 'ossuario', tm: 'medio', dif: 3, seed: 99 }), e = P.salas.find(s => s.pp !== 'entrada' && Math.min(s.w, s.h) >= 4); P.salas.forEach(s => { delete s.pz; }); e.ev = { id: 'evt1', k: 'agua' }; const s2 = P.salas.find(s => s !== e && Math.min(s.w, s.h) >= 4); s2.pz = B.novoPuzzle(P, 'lajes', P.salas.indexOf(s2), null); const sc = await u.CatacumbaUI.monta(P, B.mapaDe(P), null); u.UI.switchScene(sc.id); const c = sc.cell, a = u.newToken(u.Store.scene(), (e.x + 1) * c, (e.y + 1) * c, { name: 'Selene', owner: uid }); u.Store.tx('Criar', () => { u.Store.add('tokens', a); u.Store.scn({ light: 'claro', tone: 'dia' }); }); return a.id; }, jogId); await w(1500);
    await C.locator('#airBtn').click(); await w(250);
    await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400);
    await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o jogador recebeu a cena');
    const ve = await B.evaluate(() => { const s = __tc.Store.scene(); return { cat: 'cat' in s && !!s.cat, arm: s.tokens.filter(t => /Dardos|Teto|Runa|Jato|Gás|Alarme|Chave da|Pista do|Sombra|Carcereiro|Arauto|Faminto|Noiva/.test(t.name)).map(t => t.name), la: s.shapes.some(q => q.m === 'lajes' && q.gl), txt: JSON.stringify(s).includes('agua') && JSON.stringify(s).includes('evt1') }; }); ok(!ve.cat && !ve.arm.length && !ve.txt, 'nada do plano, das armadilhas ou dos nomes chega ao jogador: ' + JSON.stringify(ve)); ok(ve.la, 'as lajes com símbolos chegam');
    const i = await C.evaluate(() => __tc.Store.scene().cat.salas.findIndex(s => s.ev && s.ev.k === 'agua')); await C.evaluate(i => __tc.CatacumbaJogo.comeca(i), i); ok(await ate(() => B.evaluate(() => __tc.Store.scene().shapes.some(s => s.m === 'poca') && __tc.Store.scene().pas && /água entra/.test(__tc.Store.scene().pas.t))), 'a água e o texto aparecem para o jogador'); await w(1200); if (await C.locator('.modal').count()) await M.keyboard.press('Escape'); await C.evaluate(i => __tc.CatacumbaJogo.para(i, false), i); ok(await ate(() => B.evaluate(() => !__tc.Store.scene().shapes.some(s => s.m === 'poca'))), 'e somem quando acaba');
    await C.evaluate(id => { __tc.Acumulo.cresce(id, '#ffc23a'); }, tokId); ok(await ate(() => B.evaluate(id => { const a = __tc.Store.get('tokens', id).acu; return a && a.f === 1 && a.c === '#ffc23a'; }, tokId)), 'o acúmulo de aura aparece para o jogador');
    await C.evaluate(() => { const p = __tc.Pincel, s = __tc.Store.scene(), c = s.cell, e = s.cat.salas[0]; Object.assign(p.op, { t: 'muro', w: 0.8, bo: false }); p.solta([[(e.x + 1) * c, (e.y + 1.5) * c], [(e.x + 2.5) * c, (e.y + 1.5) * c]], 0.8 * c); Object.assign(p.op, { t: 'nfumaca' }); p.solta([[(e.x + 1) * c, (e.y + 2) * c], [(e.x + 2) * c, (e.y + 2) * c]], c); }); ok(await ate(() => B.evaluate(() => { const s = __tc.Store.scene(); return s.shapes.some(q => q.m === 'muro') && s.shapes.some(q => q.m === 'nfumaca') && s.walls.some(q => q.mrc); })), 'o muro (com a parede) e a fumaça também'); await w(600, J); if (process.env.FOTOS) await J.screenshot({ path: process.env.FOTOS + '/rede570.png' });
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
