// Lote 542, com dois aparelhos: a Karê'mã do jogador desenha o caminho, dança, e o mestre resolve; o rastro, os passos e a habilidade com forma.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const seed = { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' };
  const M = (await t.device({ name: 'mestre', seed })).page;
  const J = (await t.device({ name: 'jogador', w: 1366, h: 860, seed })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re, vezes = 60) => { for (let i = 0; i < vezes; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* moldura recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(250); } };
  // as gravações do documento de pedidos que saem do aparelho do jogador
  const gravacoes = [];
  J.on('request', r => { if (/\/rest\/v1\/documentos/.test(r.url()) && /cena%3Apedido|cena:pedido/.test(r.url() + (r.postData() || '')) && r.method() !== 'GET') gravacoes.push(Date.now()); });

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Cenas L542 ' + Date.now().toString(36);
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
    await M.evaluate(uid => { const R = TC.rules, P = TC.dados.col('personagens'); P.gravar('pc_k', { nome: 'Nira', dono_id: uid, vis: 'mesa', ordem: 0, skills: { arvores: ['a_kare_ma'], pontos: {}, alocados: {} }, estado: { rec: { hp: 50, ba_a_kare_ma: 9 } },
      ficha: Object.assign(R.personagemPadrao('Nira', 'pc_k'), { barrasArv: 1, recursos: [{ id: 'hp', nome: 'HP', fml: '50' }, { id: 'ba_a_kare_ma', nome: 'Mana', fml: '20', comeca: '9', arvs: ['a_kare_ma'], cat: 'classe', comb: 'inicio' }],
        habilidades: [{ id: 'hb_r', nome: 'Lâmina que Dança', tipo: 'Ativo', cat: 'classe', vin: "Karê'mã", kv: 'reta', td: 'forca', el: 'VENTO', sp: { m: 'alvo', al: 5, d: 3 }, custo: { b: 'Mana', v: 2 }, desc: 'Corta forte.' }] }) });
      for (const id of ['arvore:biblioteca', 'arvore:pacote']) TC.dados.col('documentos').gravar(id, { vis: 'mesa', dados: { nome: 'B', arvores: [{ id: 'a_kare_ma', nome: "Karê'mã", categoria: 'classe', nodes: [], barraDef: { simples: true, nome: 'Mana', max: 20 } }] } }); }, jogId);
    ok(await ate(() => C.evaluate(() => !!__tc.Fichas.get('pc_k'))), 'a ficha chega às Cenas');
    const T = await C.evaluate(uid => { const u = __tc, sc = u.Store.scene(), cl = sc.cell, n = (x, y, o) => u.newToken(sc, cl * x, cl * y, o); const vazio = sc.tokens.map(t => t.id), a = n(3, 6, { name: 'Nira', owner: uid, char: 'pc_k' }), o = n(5, 6, { name: 'Orc' }), g = n(10, 9, { name: 'Goblin' }), am = n(6, 6, { name: 'Amigo', owner: uid }); u.Store.tx('Criar', () => { vazio.forEach(i => u.Store.del('tokens', i)); (sc.walls || []).slice().forEach(w => u.Store.del('walls', w.id)); [a, o, g, am].forEach(t => u.Store.add('tokens', t)); }); return { a: a.id, o: o.id, g: g.id }; }, jogId);
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400); await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && __tc.Nuvem.modo() === 'jogador' && !!__tc.Store.get('tokens', id), T.a); }, 40000), 'o jogador vê a cena, com o token dele'); if (await B.locator('.modal').count()) { await J.keyboard.press('Escape'); await w(300, J); } await w(1200, J);
    const onde = f => f.evaluate(id => { const t = __tc.Store.get('tokens', id), c = __tc.Store.scene().cell; return [Math.round(t.x / c), Math.round(t.y / c)].join(); }, T.a), foto = (p, n) => (process.env.FOTOS ? p.screenshot({ path: `${process.env.FOTOS}/vento-${n}.png` }) : 0), bt = k => B.locator(`[data-vnt="${k}"]`);
    ok(await ate(() => B.locator('.vnt').isVisible()), 'o jogador vê a tira da dança'); ok(await C.locator('.vnt').count() === 0, 'o mestre não vê sem selecionar'); await foto(J, '0');
    await C.evaluate(id => { const S = __tc.Store; S.tx('l', () => S.scn({ turn: { on: true, cid: 'cb_9', round: 1, cur: 'e1', list: [{ id: 'e1', token: id, name: 'Nira', init: 9, k: 1 }] } })); }, T.a); ok(await ate(() => B.evaluate(() => __tc.Store.scene().turn.on)), 'a luta começa');
    // desenhar com o mouse, de verdade: do token, quadrado por quadrado
    const moldura = async () => { const f = await J.locator('iframe').elementHandles(); for (const x of f) { const c = await x.contentFrame(); if (c === B) return x.boundingBox(); } return { x: 0, y: 0 }; }, desenha = async (l, foto1) => { const bx = await moldura(), P = await B.evaluate(l => { const c = __tc.Store.scene().cell, r = document.querySelector('#stage canvas').getBoundingClientRect(), v = __tc.App.view; return l.map(([x, y]) => [r.left + ((x + 0.5) * c - v.x) * v.z, r.top + ((y + 0.5) * c - v.y) * v.z]); }, l); await J.mouse.move(bx.x + P[0][0], bx.y + P[0][1]); await J.mouse.down(); for (const [x, y] of P.slice(1)) await J.mouse.move(bx.x + x, bx.y + y, { steps: 6 }); if (foto1) { await w(150, J); await foto(J, foto1); } await J.mouse.up(); await w(200, J); };
    await B.evaluate(() => { const c = __tc.Store.scene().cell; __tc.App.view.z = 0.8; __tc.Render.centerOn(6 * c, 8 * c); }); await bt('des').click(); await w(200, J); await desenha([[3, 6], [6, 6]]); ok(/Termine num lugar vazio/.test(await B.locator('.vnt').innerText()) && await bt('vai').isDisabled(), 'não termina em cima de alguém'); await desenha([[3, 6], [8, 6]], '1');
    const tx = await B.locator('.vnt').innerText(); ok(/Reta/.test(tx) && /Orc/.test(tx) && !/Amigo/.test(tx) && /5 de 6/.test(tx), 'a reta pega o Orc, e não o aliado: ' + tx.replace(/\s+/g, ' ')); ok(await bt('hhb_r').isEnabled(), 'a habilidade que pede reta acende');
    await bt('vai').click(); await w(200, J); await foto(J, '2'); ok(await ate(async () => await onde(C) === '8,6' && await onde(B) === '8,6'), 'o token chega ao fim, nos dois aparelhos: ' + await onde(C));
    ok(await ate(() => C.locator('.pedg').isVisible(), 15000) && /Corte do Vento/.test(await C.locator('.pedg').innerText()) && /Orc/.test(await C.locator('.pedg').innerText()), 'o golpe chega ao mestre, com o alvo'); await foto(M, '3'); await C.locator('.pedg-nao').click();
    ok(await ate(() => C.evaluate(id => (__tc.Store.get('tokens', id).kv || {}).f === 'reta', T.a)), 'o rastro fica no token, para o mestre ver'); ok(await bt('des').isDisabled() && /já dançou/.test(await B.locator('.vnt').innerText()), 'uma dança por turno');
    // a rodada seguinte: cruza o próprio rastro num círculo em volta do Orc
    const rodada = async n => { await C.evaluate(n => { const S = __tc.Store; S.tx('r', () => S.scn({ turn: Object.assign({}, S.scene().turn, { round: n }) })); }, n); await ate(() => B.evaluate(n => __tc.Store.scene().turn.round === n, n)); await w(400, J); };
    await rodada(2); await C.evaluate(id => { const S = __tc.Store, c = S.scene().cell; S.tx('m', () => S.upd('tokens', id, { x: 7 * c, y: 7 * c })); }, T.o); await ate(() => B.evaluate(id => Math.round(__tc.Store.get('tokens', id).y / __tc.Store.scene().cell) === 7, T.o)); await bt('des').click(); await desenha([[8, 6], [6, 6], [6, 8], [8, 8], [8, 7]], '4'); const t2 = await B.locator('.vnt').innerText(); ok(/6 de 6/.test(t2), 'o caminho para no limite de passos');
    await C.evaluate(() => { const V = __tc.Fichas; V.passosVento('pc_k', 10); }); ok(await ate(() => B.locator('.vnt').innerText().then(x => /de 10 passos/.test(x))), 'o mestre muda os passos por turno'); await bt('refaz').click(); await desenha([[8, 6], [6, 6], [6, 8], [8, 8], [8, 7]], '4'); const t3 = await B.locator('.vnt').innerText(); ok(/Círculo/.test(t3) && /Orc/.test(t3) && /Cruzou o seu rastro/.test(t3), 'o círculo pega quem está dentro, mais forte pelo rastro: ' + t3.replace(/\s+/g, ' '));
    await bt('vai').click(); ok(await ate(() => C.locator('.pedg').isVisible(), 15000) && /Redemoinho/.test(await C.locator('.pedg').innerText()), 'o redemoinho chega ao mestre'); await foto(M, '5'); await C.locator('.pedg-sim').click(); await w(900); await foto(M, '6'); ok(await ate(() => C.evaluate(() => /Orc|[Pp]ux/.test(document.body.innerText)), 8000), 'aceito: a janela do puxão'); await M.keyboard.press('Escape'); await w(300);
    // a curva: a condição dele, na hora
    await rodada(3); await bt('des').click(); await desenha([[8, 7], [10, 7], [10, 5]]); ok(/Curva/.test(await B.locator('.vnt').innerText()), 'curva: ' + (await B.locator('.vnt').innerText()).replace(/\s+/g, ' ')); await bt('vai').click(); ok(await ate(() => C.evaluate(id => __tc.Store.get('tokens', id).conds.includes('passoLeve'), T.a)), 'a curva deixa o Passo Leve'); await foto(M, '7');
    // a habilidade que pede reta: gasta a Mana, e o alvo vem do caminho
    await rodada(4); await C.evaluate(id => { const S = __tc.Store, c = S.scene().cell; S.tx('m', () => S.upd('tokens', id, { x: 10 * c, y: 3 * c })); }, T.o); await ate(() => B.evaluate(id => Math.round(__tc.Store.get('tokens', id).y / __tc.Store.scene().cell) === 3, T.o)); await bt('des').click(); await desenha([[10, 5], [10, 1]]); ok(await bt('hhb_r').isEnabled(), 'a habilidade acende'); await bt('hhb_r').click();
    ok(await ate(() => C.locator('.pedg').isVisible(), 15000) && /Lâmina que Dança/.test(await C.locator('.pedg').innerText()) && /Orc/.test(await C.locator('.pedg').innerText()), 'a habilidade vai ao mestre com o alvo do caminho: ' + (await C.locator('.pedg').count() ? (await C.locator('.pedg').innerText()).replace(/\s+/g, ' ') : 'nada')); ok(await ate(() => C.evaluate(() => __tc.Fichas.get('pc_k').estado.rec.ba_a_kare_ma === 2)), 'e gastou 2 de Mana: ' + await C.evaluate(() => JSON.stringify(__tc.Fichas.get('pc_k').estado.rec))); if (await C.locator('.pedg-nao').count()) await C.locator('.pedg-nao').click();
    // usada direto do painel, sem caminho: abre o desenho e não gasta
    await rodada(5); await B.evaluate(id => PainelBarras.lancarHab(id, 'hb_r'), T.a); await w(300, J); ok(await B.evaluate(() => Vento.ativa() && __tc.Fichas.get('pc_k').estado.rec.ba_a_kare_ma === 2), 'do painel, pede o desenho primeiro, sem gastar'); await J.keyboard.press('Escape'); await bt('sai').click().catch(() => {}); ok(await B.evaluate(() => !Vento.ativa()), 'Cancelar sai do desenho');
    await C.evaluate(id => __tc.setSel([{ c: 'tokens', id }]), T.a); ok(await ate(() => C.locator('.vnt [data-vnt="mais"]').isVisible()), 'o mestre, com o token selecionado, vê a tira e os botões dos passos'); await foto(M, '8');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
