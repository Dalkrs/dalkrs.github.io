// Lote 441, com dois aparelhos: o jogador pede para arremessar uma árvore; o mestre aceita; os dois veem o mesmo mapa.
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
    const n0 = JSON.parse(await vivo(C))[0], pedirT = (modo, o, p) => B.evaluate(([id, modo, o, p]) => { const u = __tc, c = u.Store.scene().cell; u.Arremesso.comecar({ modo, de: id, md: 'v' }); u.Arremesso.clique({ x: o[0] * c, y: o[1] * c }); u.Arremesso.clique({ x: p[0] * c, y: p[1] * c }); }, [tokId, modo, o, p]);
    await pedirT('arremessar', [4, 3], [8, 8]); ok(await ate(() => C.locator('.pedg').isVisible(), 15000), 'o pedido chega grande ao mestre'); ok(/Arremessar: Árvore/.test(await C.locator('.pedg').innerText()) && await C.locator('#arr-ped').count() === 1, 'diz o quê, e o mestre escolhe como vai');
    if (process.env.TC_SCRATCH) await M.screenshot({ path: process.env.TC_SCRATCH + '/arr-pedido.png' });
    ok(JSON.parse(await vivo(C))[0] === n0, 'nada muda antes do sim'); await C.locator('.pedg-sim').click(); await w(1600); const z = JSON.parse(await igual('a árvore saiu e caiu no mesmo lugar para os dois')); ok(z[0] === n0 - 1 && z[1].some(x => x[0] === 'arvoreTombada'), 'arrancada');
    for (let k = 0; k < 2 && await C.locator('.modal').count(); k++) { await C.locator('.modal button', { hasText: /Ninguém leva|Fechar/ }).first().click(); await w(200); }
    await iguais('as marcas iguais'); ok(await B.evaluate(() => __tc.Store.scene().shapes.filter(s => s.m === 'cenario').every(s => !s.vol)), 'o que havia antes não vai para o jogador');
    const antes = await vivo(C); await C.evaluate(() => { const u = __tc, c = u.Store.scene().cell, t = u.Props.novo(u.Store.scene(), 'barril', 10 * c, 10 * c, 1, false); u.Store.tx('b', () => u.Store.add('tokens', t)); }); void antes; await igual('(o barril)');
    await pedirT('arremessar', [10.5, 10.5], [14, 10]); await ate(() => C.locator('.pedg').isVisible(), 15000); const a2 = await vivo(C); await C.locator('.pedg-nao').click(); await w(500); ok(await vivo(C) === a2, 'recusado: nada muda');
    await C.evaluate(() => __tc.Marcas.restaurar(__tc.Store.scene())); ok(JSON.parse(await igual('restaurado para os dois'))[0] === n0, 'a árvore volta');
    // (lote 459) o jogador arremessa o próprio personagem
    { const T = f => f.evaluate(id => { const t = __tc.Store.get('tokens', id), c = __tc.Store.scene().cell; return [t.x / c + 0.5, t.y / c + 0.5]; }, tokId), p0 = await T(B), alvo = [p0[0] - 2, p0[1] + 1]; await pedirT('arremessar', p0, alvo); ok(await ate(() => C.locator('.pedg').isVisible(), 15000) && /Se jogar/.test(await C.locator('.pedg').innerText()), 'o pedido de se jogar chega'); await C.locator('.pedg-sim').click(); ok(await ate(async () => { const p = await T(B); return Math.hypot(p[0] - alvo[0], p[1] - alvo[1]) < 0.6; }, 12000), 'e o jogador se vê no lugar novo: ' + p0 + ' → ' + alvo); }
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
