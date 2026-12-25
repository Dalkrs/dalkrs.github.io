// Lote 455, com dois aparelhos: o domínio pedido pelo jogador, as lâminas que ele lança, as cópias sem dica e o último suspiro.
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
    // a tela do jogador não tem o último suspiro
    await B.evaluate(() => { document.activeElement && document.activeElement.blur(); __tc.GolpeEsp.abrir(); }); await w(400); await B.locator('[data-aba="Cena"]').click(); ok(await B.locator('[data-ge]').count() === 6 && await B.locator('[data-ge="suspiro"]').count() === 0, 'o último suspiro não aparece para o jogador');
    // o domínio: o jogador pede, o mestre escreve a regra
    await B.locator('#ge-nm').fill('Trono de Gelo'); await B.locator('[data-ge="dominio"]').click(); await aceita('o pedido do domínio chega'); ok(await C.locator('#gd-nm').inputValue() === 'Trono de Gelo', 'com o nome que o jogador deu'); await C.locator('#gd-rg').fill('Ninguém corre.'); await C.locator('.modal button', { hasText: 'Abrir o domínio' }).click();
    ok(await ate(() => B.evaluate(() => (__tc.Store.scene().doms?.[0] || {}).rg === 'Ninguém corre.')), 'o jogador vê o domínio e a regra'); ok(await B.locator('#gePainel button').count() === 0, 'sem os botões'); if (process.env.TC_SCRATCH) await J.screenshot({ path: process.env.TC_SCRATCH + '/dominio-jogador.png' });
    // as lâminas: aceito uma vez, cada lâmina vai direto
    await B.evaluate(id => { __tc.GolpeEsp.op.nm = ''; __tc.GolpeEsp.comecar({ g: 'laminas', a: id, nm: '', c: '#5ab8ff', r: 3 }); }, tokId); await aceita('o pedido das lâminas'); ok(await ate(() => B.evaluate(() => (__tc.Store.scene().gps?.at(-1) || {}).k === 'laminas')), 'as lâminas aparecem'); await B.locator('#ge-lanca').click(); await clicaB(11.5, 9.5); await clicaB(11.5, 9.5);
    ok(await ate(() => C.evaluate(id => { const g = __tc.Store.scene().gps?.at(-1); return g && g.n === 6 && g.h[id] === 2; }, idB)) && await C.locator('.pedg').count() === 0, 'duas lâminas no Boss, sem pedir de novo'); await B.evaluate(() => __tc.GolpeEsp.cancelar()); await C.locator('#ge-fim').click(); await w(1000); await fecha();
    // as cópias do Boss: o jogador não recebe quem é o verdadeiro
    await C.evaluate(id => __tc.GolpeEsp.fazer({ g: 'copias', a: id, c: '#b98aff' }), idB); ok(await ate(() => B.evaluate(() => __tc.Store.scene().tokens.filter(t => t.name === 'Boss').length === 5)), 'cinco Bosses para o jogador'); ok(await B.evaluate(() => __tc.Store.scene().tokens.every(t => !t.cop && !t.clone)) && await B.locator('.ge-carga').count() === 0, 'sem dica de quem é'); await C.evaluate(id => __tc.GolpeEsp.mais.somem(id), idB); await w(600);
    // o último suspiro: sem liberar, não vale; liberado, o jogador golpeia
    await B.evaluate(([a, b]) => __tc.Nuvem.pedirArr({ t: 'gol', g: 'golpefinal', de: a, b }), [tokId, idB]); await w(3500); ok(await C.locator('.pedg').count() === 0, 'sem liberar, o pedido não vale'); await C.evaluate(id => __tc.GolpeEsp.mais.libera(id), tokId); ok(await ate(() => B.locator('.ge-sus').isVisible()), 'liberado, o botão aparece para ele');
    await B.locator('.ge-sus button').first().click(); await B.evaluate(id => { const t = __tc.Store.get('tokens', id), c = __tc.Store.scene().cell; __tc.GolpeEsp.clique({ x: t.x + c / 2, y: t.y + c / 2 }); }, idB); await aceita('o pedido do golpe final'); ok(await ate(() => C.evaluate(id => { const t = __tc.Store.get('tokens', id); return !t.sus && t.conds.includes('caido'); }, tokId)), 'golpeia e cai'); await w(900); await fecha();
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
