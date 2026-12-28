// Lote 505, com dois aparelhos: o bardo do jogador toca, a mesa vê as notas, ele troca de instrumento (o mestre diz o custo) e lança a música.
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
  const nomeMesa = 'Cenas L505 ' + Date.now().toString(36);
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
        itens: [{ id: 'al', nome: 'Alaúde', tipo: 'instrumento', troca: 'Instrumento', equipado: true, bonus: {}, inst: { c: ['b', 'g'], n: 2, g: 'livre', e: '' } }, { id: 'vi', nome: 'Violino', tipo: 'instrumento', troca: 'Instrumento', equipado: false, bonus: {}, inst: { c: ['v', 'r'], n: 3, g: 'acao', e: '' } }],
        habilidades: [{ id: 'hb_c', nome: 'Hino', tipo: 'Ativo', cat: 'classe', vin: 'Bardo', nt: ['b', 'g', 'v'], custo: { b: 'Mana', v: 2 }, desc: 'x' }] }) });
      for (const id of ['arvore:biblioteca', 'arvore:pacote']) TC.dados.col('documentos').gravar(id, { vis: 'mesa', dados: { nome: 'B', arvores: [{ id: 'a_b', nome: 'Bardo', categoria: 'classe', nodes: [], barraDef: { simples: true, nome: 'Mana', max: 20 } }] } }); }, jogId);
    ok(await ate(() => C.evaluate(() => !!__tc.Fichas.get('pc_bardo'))), 'a ficha chega às Cenas');
    const tokId = await C.evaluate(uid => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, a = u.newToken(sc, cl * 5, cl * 5, { name: 'Liriel', owner: uid, char: 'pc_bardo' }), o = u.newToken(sc, cl * 8, cl * 5, { name: 'Orc' }); u.Store.tx('Criar', () => { u.Store.add('tokens', a); u.Store.add('tokens', o); }); return a.id; }, jogId);
    await C.locator('#airBtn').click(); await w(250);
    await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400);
    await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'jogador' && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o jogador vê a cena no ar, com o token dele');
    if (await B.locator('.modal').count()) { await J.keyboard.press('Escape'); await w(300, J); }
    await w(1200, J);                                        // (o que a abertura grava fica para trás)


    const nt = f => f.evaluate(id => { const n = __tc.Store.get('tokens', id).nt; return n ? n.l : ''; }, tokId), cl = async q => { await B.locator(`.ptt [data-ptt="${q}"]`).click(); await w(250, J); };
    ok(await ate(() => B.locator('.ptt').isVisible()), 'o jogador vê a partitura'); ok(await C.locator('.ptt').count() === 0, 'o mestre não vê a tira sem selecionar');
    await C.evaluate(id => { const S = __tc.Store; S.tx('l', () => S.scn({ turn: { on: true, cid: 'cb_9', round: 1, cur: 'e1', list: [{ id: 'e1', token: id, name: 'Liriel', init: 9, k: 1 }] } })); }, tokId); ok(await ate(() => B.evaluate(() => __tc.Store.scene().turn.on)), 'a luta começa'); await w(500, J);
    await cl('tb'); await cl('tg'); ok(await ate(async () => await nt(C) === 'bg' && await nt(B) === 'bg'), 'as notas em cima do token, nos dois aparelhos: ' + await nt(C) + '/' + await nt(B)); ok(await B.locator('[data-ptt="tb"]').isDisabled(), 'já tocou neste turno');
    await B.locator('[data-ptt="inst"]').selectOption('vi'); ok(await ate(() => C.locator('.pedg').isVisible(), 15000) && /Trocar para Violino/.test(await C.locator('.pedg').innerText()), 'o pedido de troca chega ao mestre'); await C.locator('.pedg-cn').fill('3'); await C.locator('.pedg-sim').click();
    ok(await ate(() => B.locator('[data-ptt="tv"]').count().then(n => n === 1)), 'o jogador pega o violino'); ok(await ate(() => C.evaluate(() => { const l = __tc.Fichas.get('pc_bardo'); return l.estado.rec.ba_a_b === 5 && l.ficha.itens[0].equipado === false && l.ficha.itens[1].equipado === true; })), 'pagou 3 de Mana, e a ficha mostra o violino na mão: ' + await C.evaluate(() => JSON.stringify([__tc.Fichas.get('pc_bardo').estado.rec, __tc.Fichas.get('pc_bardo').ficha.itens.map(x => x.equipado)])));
    await C.evaluate(() => { const S = __tc.Store; S.tx('r', () => S.scn({ turn: Object.assign({}, S.scene().turn, { round: 2 }) })); }); ok(await ate(() => B.evaluate(() => __tc.Store.scene().turn.round === 2)), 'rodada 2'); await w(400, J); await cl('tv'); ok(await ate(() => B.evaluate(() => document.querySelector('[data-ptt="mhb_c"]').classList.contains('bate'))), 'a música acende'); if (process.env.FOTOS) await J.screenshot({ path: process.env.FOTOS + '/r505.png' });
    for (const f of [C, B]) await f.evaluate(() => { __tc.App.anim = true; window.__fxs = []; const p = Array.prototype.push; __tc.App.habFx.push = function (...a) { a.forEach(x => __fxs.push(x.an + ':' + (x.nt || ''))); return p.apply(this, a); }; });
    await cl('mhb_c'); await w(600); if (await C.locator('.pedg-sim').count()) await C.locator('.pedg-sim').click(); ok(await ate(() => C.evaluate(() => { const e = __tc.Fichas.get('pc_bardo').estado; return e.rec.ba_a_b === 3 && !e.nt.l.length && e.hab.hb_c.u === 1; })), 'lançou: gastou as notas e 2 de Mana: ' + await C.evaluate(() => JSON.stringify(__tc.Fichas.get('pc_bardo').estado))); ok(await ate(async () => await nt(C) === ''), 'as notas somem do token');
    ok(await ate(() => C.evaluate(() => TC.musica.tocados.includes('bgv'))), 'o mestre ouve a música do jogador: ' + await C.evaluate(() => TC.musica.tocados.join())); ok(await B.evaluate(() => TC.musica.tocados.filter(x => x === 'bgv').length === 1), 'o jogador ouve uma vez só: ' + await B.evaluate(() => TC.musica.tocados.join()));
    /* (lote 517) o NPC bardo do mestre, com a classe e sem instrumento nenhum */
    const npc = await M.evaluate(() => { const R = TC.rules, P = TC.dados.col('personagens'); P.gravar('pc_npcb', { nome: 'Bardo', dono_id: null, vis: 'mesa', ordem: 1, skills: { arvores: ['a_b'], pontos: {}, alocados: {} }, estado: {}, ficha: Object.assign(R.personagemPadrao('Bardo', 'pc_npcb'), { lado: 'Aliado', barrasArv: 1, recursos: [{ id: 'hp', nome: 'HP', fml: '50' }, { id: 'ba_a_b', nome: 'Mana', fml: '20', comeca: '20', arvs: ['a_b'], cat: 'classe', comb: 'inicio' }], itens: [], habilidades: [] }) }); return 1; });
    ok(npc && await ate(() => C.evaluate(() => !!__tc.Fichas.get('pc_npcb'))), 'a ficha do NPC chega'); const nid = await C.evaluate(() => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, a = u.newToken(sc, cl * 7, cl * 7, { name: 'Bardo', char: 'pc_npcb' }); u.Store.tx('npc', () => u.Store.add('tokens', a)); u.setSel([{ c: 'tokens', id: a.id }]); return a.id; });
    ok(await ate(() => C.locator('.ptt').isVisible()), 'o mestre seleciona o NPC bardo e vê a partitura, mesmo sem instrumento'); ok(await C.locator('.ptt .ptt-pr').count() === 5 && /ainda não tem instrumento/.test(await C.locator('.ptt').innerText()), 'com 5 instrumentos para dar'); if (process.env.FOTOS) await M.screenshot({ path: process.env.FOTOS + '/r517-dar.png' });
    await C.locator('[data-ptt="dar-Alaúde"]').click(); ok(await ate(() => C.locator('[data-ptt="tb"]').count().then(n => n === 1)) && await C.evaluate(() => { const i = __tc.Fichas.get('pc_npcb').ficha.itens; return i.length === 1 && i[0].tipo === 'instrumento' && i[0].equipado === true; }), 'um clique, e ele já está com o alaúde'); await C.locator('[data-ptt="tb"]').click(); ok(await ate(() => B.evaluate(id => { const n = (__tc.Store.get('tokens', id) || {}).nt; return !!n && n.l === 'b'; }, nid)), 'a mesa vê a nota em cima do NPC'); ok(await ate(() => B.evaluate(() => TC.musica.tocados[TC.musica.tocados.length - 1] === 'b')) && await C.evaluate(() => TC.musica.tocados.join().endsWith(',b')), 'o jogador ouve a nota do NPC'); if (process.env.FOTOS) await M.screenshot({ path: process.env.FOTOS + '/r517-toca.png' });
    await C.locator('[data-ptt="dar"]').click(); await C.locator('[data-ptt="dar-Violino"]').click(); ok(await ate(() => C.evaluate(() => { const i = __tc.Fichas.get('pc_npcb').ficha.itens; return i.length === 2 && i[0].equipado === false && i[1].equipado === true; })), 'o segundo vai para a mão, e o primeiro é guardado');
    /* (lote 522) a passiva Bardo Dourado libera a nota dourada, no instrumento que estiver na mão */
    ok(await C.locator('[data-ptt="td"]').count() === 0, 'sem a passiva, não há nota dourada'); await M.evaluate(() => { const P = TC.dados.col('personagens'), l = P.pegar('pc_npcb'); P.gravar('pc_npcb', { ficha: Object.assign({}, l.ficha, { habilidades: [{ id: 'hb_d', m: 'hm_bardodour', nome: 'Bardo Dourado', tipo: 'Passivo', cat: 'classe', vin: 'Bardo', sp: { m: 'si' }, desc: 'x' }] }) }); });
    ok(await ate(() => C.locator('[data-ptt="td"]').count().then(n => n === 1)), 'com a passiva, a dourada aparece no violino'); if (process.env.FOTOS) await M.screenshot({ path: process.env.FOTOS + '/r522.png' }); await C.locator('[data-ptt="td"]').click(); ok(await ate(() => B.evaluate(id => ((__tc.Store.get('tokens', id) || {}).nt || {}).l.endsWith('d') && TC.musica.tocados.includes('d'), nid)), 'a mesa vê e ouve a nota dourada');
    ok(await B.evaluate(id => { __tc.setSel([{ c: 'tokens', id }]); return !document.querySelector('.ptt') || !/^Bardo/.test(document.querySelector('.ptt').innerText); }, nid), 'o jogador não mexe na partitura do NPC');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
