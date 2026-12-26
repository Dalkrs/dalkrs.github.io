// Lote 461, com dois aparelhos: a habilidade do jogador que solta um golpe especial e a que acerta o cenário.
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
    const vivo = f => f.evaluate(() => { const s = __tc.Store.scene(); return JSON.stringify([__tc.PixelMapa.planoVivo(s).o.length, s.tokens.filter(t => t.prop).map(t => [t.prop, t.x, t.y, t.rot, t.size])]); }), igual = async m => { let a, b; const r = await ate(async () => { a = await vivo(C); b = await vivo(B); return a === b; }, 15000); ok(r, m + ' — ' + a + (r ? '' : ' // ' + b)); return a; };
    await C.evaluate(id => { const u = __tc, S = u.Store, sc = S.scene(), c = sc.cell, b = u.newToken(sc, 11 * c, 9 * c, { name: 'Boss' }); S.tx('b', () => { S.add('tokens', b); S.upd('tokens', id, { x: 6 * c, y: 9 * c }); }); }, tokId);
    await B.evaluate(() => { const D = Date.now; Date.now = () => D() + 200000; });      // o relógio do jogador, 3 minutos fora
    ok(await ate(() => B.evaluate(() => __tc.Store.scene().tokens.some(t => t.name === 'Boss'))), 'o jogador vê o Boss');
    const fecha = async () => { for (let k = 0; k < 3; k++) { const b = C.locator('.modal button', { hasText: /Ninguém leva|Fechar/ }); if (await b.count()) await b.first().click(); await w(250); } }, aceita = async m => { ok(await ate(() => C.locator('.pedg').isVisible(), 15000), m); await C.locator('.pedg-sim').click(); await w(300); };
    const clicaB = (x, y) => B.evaluate(([x, y]) => { const c = __tc.Store.scene().cell; __tc.GolpeEsp.clique({ x: x * c, y: y * c }); }, [x, y]), idB = await C.evaluate(() => __tc.Store.scene().tokens.find(t => t.name === 'Boss').id);
    // a habilidade do jogador solta o golpe: um pedido só, e o que vale é a ficha (a ação do token)
    await C.evaluate(id => { const S = __tc.Store, sc = S.scene(), c = sc.cell; S.tx('a', () => S.upd('tokens', id, { x: c * 3, y: c * 8, acoes: [{ g: 0, h: { id: 'a1', nome: 'Raio Destruidor', tipo: 'Ativo', el: 'FOGO', sp: { m: 'ponto', al: 15, d: 4, ge: { g: 'blaster', r: 3 } } } }, { g: 0, h: { id: 'a2', nome: 'Quebra-muro', tipo: 'Ativo', sp: { m: 'alvo', al: 12, d: 2, tg: 'c' } } }] })); }, tokId);
    ok(await ate(() => B.evaluate(id => (__tc.Store.get('tokens', id).acoes || []).length === 2, tokId)), 'as ações chegam ao jogador');
    const usa = (k, x, y) => B.evaluate(([id, k, x, y]) => { const T = __tc, t = T.Store.get('tokens', id), a = t.acoes[k], c = T.Store.scene().cell; const r = T.HabAcao.comecar(null, t, { v: 1e9 }, Object.assign({}, a.h, { id: 'ac:' + a.h.id, grau: 1, custo: 0, desc: '' }), () => {}); const p = { x: x * c, y: y * c }; return [r, T.GolpeEsp.ativa() ? T.GolpeEsp.clique(p) : T.HabAcao.clique(p)]; }, [tokId, k, x, y]);
    const r1 = await usa(0, 9, 8.5); ok(r1[0] && r1[1], 'o jogador mira'); await aceita('o pedido da habilidade'); ok(await ate(() => B.evaluate(() => { const g = __tc.Store.scene().gps?.at(-1); return g && g.k === 'blaster' && g.nm === 'Raio Destruidor'; })), 'o blaster sai com o nome dela'); await w(2500); for (let k = 0; k < 3 && await C.locator('.modal').count(); k++) { await M.keyboard.press('Escape'); await C.locator('.modal button', { hasText: /Cancelar|Ninguém leva|Fechar/ }).first().click().catch(() => {}); await w(300); } if (await C.locator('#ge-fim').count()) await C.locator('#ge-fim').click();
    // o alvo no cenário: a parede
    const nw = await C.evaluate(() => { const S = __tc.Store, c = S.scene().cell; S.tx('w', () => S.add('walls', { id: 'wx', k: 'wall', x1: c * 8, y1: c * 6, x2: c * 8, y2: c * 11 })); return S.scene().walls.length; }); ok(await ate(() => B.evaluate(n => __tc.Store.scene().walls.length === n, nw)), 'a parede chega ao jogador');
    const r2 = await usa(1, 8, 8.5); ok(r2[0] && r2[1], 'mira a parede'); await aceita('o pedido de acertar a parede'); ok(await ate(() => B.evaluate(() => !__tc.Store.scene().walls.some(x => x.id === 'wx'))), 'a parede abre para todos');
    // (lote 478) Atravessar, da Mushishi: ir é um pedido; voltar é na hora, sem pedido e sem gastar
    await C.evaluate(id => { const S = __tc.Store; S.tx('a', () => S.upd('tokens', id, { acoes: [{ g: 0, h: { id: 'a3', nome: 'Atravessar', tipo: 'Ativo', sp: { m: 'si', ge: { g: 'espirito', r: 3 } } } }] })); }, tokId); ok(await ate(() => B.evaluate(id => (__tc.Store.get('tokens', id).acoes || [])[0]?.h.nome === 'Atravessar', tokId)), 'a ação Atravessar chega');
    const atrv = () => B.evaluate(id => { const T = __tc, t = T.Store.get('tokens', id), a = t.acoes[0]; window.__g = window.__g || 0; return T.HabAcao.comecar(null, t, { v: 1e9 }, Object.assign({}, a.h, { id: 'ac:a3', grau: 1, custo: 0, desc: '' }), () => { window.__g++; }); }, tokId), zonaB = () => B.evaluate(id => __tc.Espiritual.doDono(id).length, tokId);
    await C.evaluate(id => { const u = __tc, S = u.Store, sc = S.scene(), k = S.get('tokens', id); S.tx('alma', () => S.add('tokens', u.newToken(sc, k.x + sc.cell, k.y, { name: 'Alma', esp: 1 }))); }, tokId); const temAlma = () => B.evaluate(() => __tc.Store.scene().tokens.some(t => t.name === 'Alma')); await w(2500); ok(!await temAlma(), 'o token espiritual não chega ao jogador');
    await atrv(); await aceita('o pedido de atravessar'); ok(await ate(temAlma), 'dentro da zona, o jogador vê o token espiritual'); ok(await ate(async () => await zonaB() === 1), 'a zona aparece para o jogador, presa nele'); await w(1500); await atrv(); ok(await ate(async () => await zonaB() === 0) && await C.locator('.pedg').count() === 0 && await B.evaluate(() => window.__g) === 1, 'volta na hora, sem pedido, e gastou uma vez só'); ok(await ate(async () => !await temAlma()), 'a zona fechou: o token espiritual some para o jogador');
    // o esperto: pedir um golpe que a habilidade não tem
    await B.evaluate(id => __tc.Nuvem.pedirArr({ t: 'gol', g: 'lua', de: id, hab: { id: 'ac:a1', grau: 1 } }), tokId); await w(3500); ok(await C.locator('.pedg').count() === 0, 'a habilidade só solta o golpe dela');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
