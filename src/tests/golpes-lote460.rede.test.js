// Lote 460, com dois aparelhos: o V do blaster, as esferas que o jogador dispara e o palco.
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
    // o blaster: o jogador vê o raio e o V, sem os botões
    await C.evaluate(([a, b]) => { const c = __tc.Store.scene().cell; __tc.GolpeEsp.fazer({ g: 'segurar', a, b, c: '#ff5a5a', r: 3, x: c, y: c }); }, [tokId, idB]); ok(await ate(() => B.evaluate(id => { const g = __tc.Store.scene().gps?.at(-1); return g && g.k === 'blaster' && g.d === id && g.e === 3; }, tokId)), 'o jogador vê alguém segurar o blaster'); ok(await B.evaluate(() => { const g = __tc.GolpeEsp.cena.raioGeo(__tc.GolpeEsp.gp()); return !!g.bra && g.bra.length === 2; }), 'em V'); ok(await B.locator('#gePainel').count() === 0 || await B.locator('#gePainel button').count() === 0, 'sem os botões'); if (process.env.TC_SCRATCH) await J.screenshot({ path: process.env.TC_SCRATCH + '/v-jogador.png' });
    await w(2500); { const m = C.locator('.modal button', { hasText: 'Ninguém leva' }); if (await m.count()) await m.first().click(); } await C.locator('#ge-fim').click();
    // as esferas em órbita: pede uma vez; depois ele dispara sozinho
    await B.evaluate(id => __tc.GolpeEsp.comecar({ g: 'orbita', a: id, c: '#3ae8e0', r: 3, n: 3 }), tokId); await aceita('o pedido das esferas'); ok(await ate(() => B.evaluate(id => ((__tc.Store.get('tokens', id) || {}).orb || {}).n === 3, tokId)), 'três esferas em volta dele'); ok(await ate(() => B.locator('[data-orb] button').count().then(n => n === 2)), 'os dois botões de disparar');
    await B.locator('[data-orb] button', { hasText: 'uma a uma' }).click(); await B.evaluate(id => { const t = __tc.Store.get('tokens', id), c = __tc.Store.scene().cell; __tc.GolpeEsp.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, idB); await B.evaluate(() => __tc.GolpeEsp.cancelar()); ok(await ate(() => C.evaluate(id => ((__tc.Store.get('tokens', id) || {}).orb || {}).n === 2, tokId)) && await C.locator('.pedg').count() === 0, 'dispara sem pedir de novo'); ok(await ate(() => C.locator('.cm-pegos').count().then(n => n > 0)), 'a janela do dano abre no mestre'); await C.locator('.modal button', { hasText: 'Ninguém leva' }).first().click();
    // o esperto: disparar as esferas de outro não vale
    await C.evaluate(id => __tc.GolpeEsp.fazer({ g: 'orbita', a: id, c: '#ff5a5a', n: 3 }), idB); await w(1500); await B.evaluate(id => __tc.Nuvem.pedirArr({ t: 'gol', g: 'orbes', de: id, x: 100, y: 100 }), idB); await w(3500); ok(await C.evaluate(id => __tc.Store.get('tokens', id).orb.n === 3, idB), 'as esferas do Boss não são dele');
    // o palco com o holofote, e a lua
    await C.evaluate(([a, b]) => { const S = __tc.Store, t = S.get('tokens', a); S.tx('d', () => S.scn({ doms: [].concat(__tc.GolpeEsp.mais.limpaDom({ id: 'd1', a, x: t.x, y: t.y, r: 99, t: 'palco', nm: 'Grande Palco', rg: '', ex: { fios: 1, gig: 1, hol: b } })) })); }, [tokId, idB]); ok(await ate(() => B.evaluate(id => { const d = __tc.Store.scene().doms?.[0]; return d && d.r === 99 && d.ex && d.ex.hol === id && d.ex.fios === 1; }, idB)), 'o palco inteiro chega ao jogador'); await w(1500); if (process.env.TC_SCRATCH) await J.screenshot({ path: process.env.TC_SCRATCH + '/palco-jogador.png' });
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
