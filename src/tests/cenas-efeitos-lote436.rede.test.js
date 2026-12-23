// Lote 436, com dois aparelhos (o mestre e o jogador, no banco de ensaio): tudo o que a magia faz no chão chega igual aos dois —
// a do jogador que não pega ninguém (o gelo no lago), a corrente que pula, a muralha, a invocação que sai do chão, e o efeito
// que o mestre lança pelo Shift+E. E o que é só do mestre (o que devolver ao restaurar) não chega ao jogador.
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


    const P = { w: 24, h: 14 };
    // um mapa em pixel com um lago à direita e uma árvore; o Selene no meio
    await C.evaluate(([id]) => { const u = __tc, S = u.Store, W = 24, H = 14, ch = new Uint8Array(W * H * 4).fill(103); for (let y = 0; y < H * 2; y++) for (let x = 34; x < 48; x++) ch[y * 48 + x] = 97; const c = S.scene().cell; S.tx('mapa', () => { S.scn({ cols: W, rows: H, px: { W, H, q: 2, v: 1, n: 7, c: u.PixelMapa.encodar(ch), o: [['T', 4, 3, 1, 0], ['M', 2, 12, 8, 12, 0.4]], bio: 'campo' } }); S.upd('tokens', id, { x: 14 * c, y: 6 * c }); }); }, [tokId]);
    ok(await ate(async () => await B.evaluate(() => { const s = __tc.Store.scene(); return s.px && s.cols === 24; }), 20000), 'o mapa chega ao jogador');
    const marcas = f => f.evaluate(() => __tc.Store.scene().shapes.filter(s => s.k === 'marca').map(s => [s.id, s.m, s.e || '', Math.round(s.x), Math.round(s.y), Math.round(s.w), s.seed, JSON.stringify(s.g ? Object.keys(s.g).sort().map(k => [k, s.g[k]]) : 0), JSON.stringify(s.tr || 0), JSON.stringify(s.arv || 0), JSON.stringify(s.ent || 0), s.ruiu || 0].join('|')).sort().join('\n'));
    const iguais = async m => { let a, b; const r = await ate(async () => { a = await marcas(C); b = await marcas(B); return a && a === b; }, 20000); ok(r, m + (r ? '' : ' — mestre: ' + a + ' // jogador: ' + b)); return a; };
    await B.evaluate(() => { window.__fx = []; setInterval(() => { for (const f of (__tc.App.habFx || [])) { const k = f.an + (f.cad ? '+' + f.cad.length : ''); if (!window.__fx.includes(k)) window.__fx.push(k); } }, 40); });
    await C.evaluate(() => { window.__fx = []; setInterval(() => { for (const f of (__tc.App.habFx || [])) if (!window.__fx.includes(f.an)) window.__fx.push(f.an); }, 40); });
    // 1. o jogador lança o gelo num lugar sem ninguém, perto do lago (como o Chão gélido: só a zona)
    const usa = (fr, id, h, x, y) => fr.evaluate(([id, h, x, y]) => { const u = __tc, c = u.Store.scene().cell; u.Store.tx && 0; u.HabAcao.comecar({}, u.Store.get('tokens', id), { v: 1e9 }, h, () => {}); u.HabAcao.clique({ x: x * c, y: y * c }); }, [id, h, x, y]);
    await C.evaluate(id => { const u = __tc, N = u.TC || window.TC, H = N.habilidades; u.Store.tx('ac', () => u.Store.upd('tokens', id, { acoes: [{ g: 0, h: H.norm({ id: 'cg', nome: 'Chão gélido', el: 'GELO', sp: { m: 'ponto', al: 6, f: 'circ', r: 2, q: 't', z: { fx: 'gelo', t: 4 } } }) }] })); }, tokId);
    ok(await ate(async () => await B.evaluate(id => (__tc.Store.get('tokens', id).acoes || []).length === 1, tokId), 15000), '(o jogador tem a habilidade)');
    await usa(B, tokId, { id: 'ac:cg', nome: 'Chão gélido', el: 'GELO', custo: 0, desc: '', sp: { m: 'ponto', al: 6, f: 'circ', r: 2, q: 't', z: { fx: 'gelo', t: 4 } } }, 16, 6);
    ok(await ate(async () => await C.evaluate(() => __tc.Store.scene().shapes.some(s => s.m === 'gelo')), 15000), 'o gelo do jogador, sem acertar ninguém, marca o chão no mestre'); ok(!await C.locator('.pedg').count(), 'sem abrir janela para o mestre');
    await iguais('o gelo aparece igual para os dois');
    const agua = f => f.evaluate(() => { const u = __tc, sc = u.Store.scene(), s = sc.shapes.find(z => z.m === 'gelo'), a = u.MarcasArte.pintar(s, sc, 1), D = a.cv.getContext('2d').getImageData(0, 0, a.cv.width, a.cv.height).data; let n = 0, h = 0; for (let y = 0; y < a.cv.height; y++) for (let x = 0; x < a.cv.width; x++) { const i = (y * a.cv.width + x) * 4; if (D[i + 3]) { h = (h * 31 + D[i] + D[i + 1] * 3) >>> 0; if (a.X0 + x > 17.5 * a.U) n++; } } return [n, h]; });
    { const a = await agua(C), b = await agua(B); ok(a[0] > 400 && a[1] === b[1], 'o lago congela, com o mesmo desenho nos dois — ' + a + ' / ' + b); }
    ok(await ate(async () => (await C.evaluate(() => window.__fx)).length > 0, 5000), 'o mestre vê a animação da magia do jogador');
    // 2. a corrente do mestre, a muralha e a invocação que sai do chão
    const npcs = await C.evaluate(() => { const u = __tc, sc = u.Store.scene(), c = sc.cell, out = []; for (const [n, x, y] of [['Teste 1', 8, 6], ['Teste 2', 7, 8], ['Mago', 3, 7]]) { const k = u.newToken(sc, x * c, y * c, { name: n }); u.Store.tx('c', () => u.Store.add('tokens', k)); out.push(k.id); } return out; });
    const alv = await C.evaluate(([a, id]) => { const u = __tc; return u.HabAcao.cadeia(u.Store.scene(), u.Store.get('tokens', id), u.Store.get('tokens', a), { cad: { n: 1, d: 2, p: 1, q: 'i' } }).map(t => t.name).join(); }, [npcs[0], tokId]); ok(alv === 'Teste 1,Teste 2', 'com um quadrado vazio no meio, a corrente ainda pula (distância 2) — ' + alv);
    await C.evaluate(([a, b, id]) => { const u = __tc, sc = u.Store.scene(), t = u.Store.get('tokens', a), c = sc.cell, sp = { m: 'alvo', al: 9, d: 2, cad: { n: 1, d: 2, p: 1, q: 'i' } }, pl = { de: id, hab: { id: 'x', nome: 'Corrente', el: 'TROVAO', an: 'raio' }, sp, x: t.x + c / 2, y: t.y + c / 2, area: null, alvos: [a, b] }, esc = u.HabAcao.padrao(pl); esc.alvos[a].n = '1'; esc.alvos[b].n = '1'; u.HabAcao.aplicar(pl, esc); }, [npcs[0], npcs[1], tokId]);
    ok(await ate(async () => (await B.evaluate(() => window.__fx)).includes('raioceu+1'), 15000), 'o jogador vê o raio cair e pular — ' + await B.evaluate(() => window.__fx.join())); await iguais('as marcas do raio, nos dois');
    await usa(C, npcs[2], { id: 'm', nome: 'Muralha', el: 'PEDRA', custo: 0, desc: '', sp: { m: 'ponto', al: 30, f: 'line', r: 4, q: 't', z: { fx: 'muralhaNatu', t: 3 } } }, 5, 10); await usa(C, npcs[2], { id: 'i', nome: 'Aragoto', custo: 0, desc: '', sp: { m: 'ponto', al: 30, inv: { nome: 'Aragoto', cor: '#8a6fd1', tam: 2, vida: 5, t: 5, n: 1, ch: 'chao' } } }, 11, 10);
    const m2 = await iguais('a muralha e o Aragoto abrem o chão nos dois'); ok((m2.match(/erguido\|pedra/g) || []).length === 2, 'são duas aberturas');
    ok(await B.evaluate(() => __tc.Store.scene().tokens.some(t => t.name === 'Aragoto' && t.ch && t.ch.k === 'chao')), 'o jogador vê o Aragoto sair do chão');
    // 3. os efeitos do mestre: a tela, o clique no mapa, a armadilha
    await C.evaluate(() => { const v = document.activeElement; if (v && v.blur) v.blur(); __tc.EfeitosMestre.abrir(); }); await w(300);
    await C.locator('#efm-busca').fill('queimar'); ok(await C.locator('.efm-modal .efm-b').count() === 1, 'a busca acha a Bola de fogo por "queimar"');
    await C.locator('#efm-tam [data-v="1.5"]').click(); await C.locator('.efm-modal .efm-b').first().click(); await w(150);
    ok(await C.evaluate(() => { const c = __tc.Store.scene().cell; return __tc.EfeitosMestre.ativa() && __tc.EfeitosMestre.clique({ x: 4 * c, y: 3 * c }); }), 'clica no mapa'); await w(900);
    const m3 = await iguais('o fogo lançado pelo mestre, nos dois'); ok(/queimado/.test(m3) && /cenario/.test(m3), 'queimou o chão e a árvore');
    ok(await B.evaluate(() => __tc.Store.scene().shapes.every(s => !s.vol)) && await C.evaluate(() => __tc.Store.scene().shapes.some(s => s.vol)), 'o que devolver no Restaurar fica só com o mestre');
    await C.evaluate(() => { const c = __tc.Store.scene().cell; __tc.EfeitosMestre.armar('raio', 12.5 * c, 3.5 * c, { r: 1.5, f: 'circ', marca: true }); __tc.EfeitosMestre.cancelar(); }); await w(1500);
    ok(!await B.evaluate(() => __tc.Store.scene().tokens.some(t => t.armd)), 'a armadilha do mestre não chega ao jogador');
    await C.evaluate(id => { const u = __tc, c = u.Store.scene().cell; u.Store.tx('Mover', () => u.Store.upd('tokens', id, { x: 12 * c, y: 3 * c })); }, npcs[2]); await w(600);
    ok(await C.locator('.ha-janela').count() === 1, 'pisou: a janela do mestre abre'); await C.locator('.ha-janela .ha-n').first().fill('2'); await C.locator('.ha-janela button', { hasText: 'Aplicar' }).click(); await iguais('a armadilha disparada marca os dois');
    if (process.env.TC_SCRATCH) { for (const [f, p, n] of [[C, M, 'mestre'], [B, J, 'jogador']]) { await f.evaluate(() => { const u = __tc, c = u.Store.scene().cell; u.App.view.z = 0.8; u.Render.centerOn(12 * c, 7 * c); u.Render.request(); }); await w(900); await p.screenshot({ path: process.env.TC_SCRATCH + '/l436-' + n + '.png' }); } }
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
