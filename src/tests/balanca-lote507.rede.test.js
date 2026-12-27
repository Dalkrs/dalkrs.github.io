// Lote 507, com dois aparelhos: a invocação do jogador guarda de qual habilidade veio, o dano dela é contado, e a Balança lê a mesa.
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
  const nomeMesa = 'Cenas L507 ' + Date.now().toString(36);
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
    await M.evaluate(uid => { const R = TC.rules, P = TC.dados.col('personagens'); P.gravar('pc_bardo', { nome: 'Liriel', dono_id: uid, vis: 'mesa', ordem: 0, skills: { arvores: ['a_b'], pontos: {}, alocados: {} }, estado: { rec: { hp: 50, ba_a_b: 8 } },
      ficha: Object.assign(R.personagemPadrao('Liriel', 'pc_bardo'), { barrasArv: 1, recursos: [{ id: 'hp', nome: 'HP', fml: '50' }, { id: 'ba_a_b', nome: 'Mana', fml: '20', comeca: '4', arvs: ['a_b'], cat: 'classe', comb: 'inicio' }],
        habilidades: [{ id: 'hb_r', nome: 'Marionete: Rei', tipo: 'Ativo', cat: 'classe', vin: 'Bardo', custo: { b: 'Mana', v: 2 }, desc: 'x', sp: { m: 'ponto', al: 8, inv: { nome: 'Rei', vida: 20, t: 4, n: 1, tam: 1, atr: { k: 'proprio', v: { FOR: 30 } } } } }, { id: 'hb_f', nome: 'Fogo', tipo: 'Ativo', cat: 'classe', vin: 'Bardo', custo: { b: 'Mana', v: 1 }, desc: 'y', sp: { m: 'alvo', al: 8, d: 1 } }] }) });
      for (const id of ['arvore:biblioteca', 'arvore:pacote']) TC.dados.col('documentos').gravar(id, { vis: 'mesa', dados: { nome: 'B', arvores: [{ id: 'a_b', nome: 'Bardo', categoria: 'classe', nodes: [], barraDef: { simples: true, nome: 'Mana', max: 20 } }] } }); }, jogId);
    ok(await ate(() => C.evaluate(() => !!__tc.Fichas.get('pc_bardo'))), 'a ficha chega às Cenas');
    const tokId = await C.evaluate(uid => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, a = u.newToken(sc, cl * 5, cl * 5, { name: 'Liriel', owner: uid, char: 'pc_bardo' }), o = u.newToken(sc, cl * 8, cl * 5, { name: 'Orc' }); u.Store.tx('Criar', () => { u.Store.add('tokens', a); u.Store.add('tokens', o); }); return a.id; }, jogId);
    await C.locator('#airBtn').click(); await w(250);
    await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400);
    await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'jogador' && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o jogador vê a cena no ar, com o token dele');
    if (await B.locator('.modal').count()) { await J.keyboard.press('Escape'); await w(300, J); }
    await w(1200, J);                                        // (o que a abertura grava fica para trás)


    ok(await ate(() => B.evaluate(id => !!__tc.PainelBarras.atorDe(__tc.Store.get('tokens', id)), tokId)), 'o painel do jogador');
    await B.evaluate(id => { const T = __tc, t = T.Store.get('tokens', id), h = T.Fichas.habilidades(t.char).find(x => x.id === 'hb_r'), c = T.Store.scene().cell; T.HabAcao.aplicar({ de: id, hab: { id: 'ed:hb_r', nome: h.nome }, sp: h.sp, x: 6.5 * c, y: 7.5 * c, area: null, alvos: [] }, { inv: true, alvos: {}, si: [] }, { soLocal: true }); }, tokId);
    ok(await ate(() => C.evaluate(() => { const k = __tc.Store.scene().tokens.find(x => x.name === 'Rei'); return !!k && k.inv && k.inv.h === 'hb_r' && k.inv.pc === 'pc_bardo'; })), 'a invocação do jogador chega com a habilidade de onde veio: ' + await C.evaluate(() => JSON.stringify((__tc.Store.scene().tokens.find(x => x.name === 'Rei') || {}).inv)));
    ok(await C.evaluate(id => { const T = __tc, sc = T.Store.scene(), rei = sc.tokens.find(x => x.name === 'Rei'), orc = sc.tokens.find(x => x.name === 'Orc'); return T.ContaGolpe.conta(rei, null, 12, 0, false) && !T.ContaGolpe.conta(orc, null, 5, 0, false); }, tokId), 'o golpe dela conta; o do inimigo, não');
    await C.evaluate(id => { const T = __tc, sc = T.Store.scene(), orc = sc.tokens.find(x => x.name === 'Orc'), h = T.Fichas.habilidades('pc_bardo').find(x => x.id === 'hb_f'); T.HabAcao.aplicar({ de: id, hab: { id: 'ed:hb_f', nome: 'Fogo' }, sp: h.sp, x: orc.x, y: orc.y, area: null, alvos: [orc.id] }, { alvos: { [orc.id]: { on: true, n: 50, conds: [] } }, si: [] }); }, tokId); ok(await C.evaluate(() => __tc.ContaGolpe.fila().length === 2 && __tc.ContaGolpe.fila()[1].k === true), 'o dano da habilidade entra na conta, com o abate: ' + await C.evaluate(() => JSON.stringify(__tc.ContaGolpe.fila())));
    ok(await C.evaluate(() => __tc.ContaGolpe.gravar()), 'grava de uma vez'); ok(await ate(() => J.evaluate(() => { const l = TC.dados.col('documentos').pegar('fichas:balanca'); return l && Object.values(l.dados.p.pc_bardo)[0].hb_r[0] === 12 && Object.values(l.dados.p.pc_bardo)[0].hb_f[3] === 1; })), 'e chega ao jogador');
    // a Balança do mestre lê os usos da mesa
    await B.evaluate(id => { const T = __tc, a = T.PainelBarras.atorDe(T.Store.get('tokens', id)); a.logar('Liriel usou Marionete: Rei · Avançado (−2 Mana).'); T.PainelBarras.publicarLinhas(a, T.Store.get('tokens', id)); }, tokId); await w(1500);
    await M.locator('#tab-fichas').click(); let F = null; ok(await ate(async () => { F = await quadro(M, /\/fichas\/(?!\?hab)/); return F && await F.evaluate(() => !!window.FichasBalanca && S.personagens.some(p => p.id === 'pc_bardo')); }, 40000), 'as Fichas do mestre'); await F.evaluate(() => FichasBalanca.janela(S.personagens.find(p => p.id === 'pc_bardo'))); await w(400); await F.locator('[data-baba="s"]').click(); await F.locator('[data-bhist]').click();
    ok(await ate(() => F.evaluate(() => /12/.test(document.querySelector('.bal-tab').innerText) && !!FichasBalanca._st.hist && FichasBalanca._st.hist[0].h['Marionete: Rei'].n >= 1), 15000), 'lê os usos e o dano: ' + await F.evaluate(() => JSON.stringify([FichasBalanca._st.hist, FichasBalanca._st.histErro]))); if (process.env.FOTOS) await M.screenshot({ path: process.env.FOTOS + '/r507.png' });
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
