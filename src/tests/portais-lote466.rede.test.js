// Lote 466, com dois aparelhos: a surpresa do golpe do céu e os portais, vistos pelo jogador.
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
    const v = f => B.evaluate(f), M2 = (f, a) => C.evaluate(f, a);
    await B.evaluate(() => { window.__ge = []; setInterval(() => { for (const q of __tc.GolpeEsp.cenas) if (!window.__ge.includes(q.g)) window.__ge.push(q.g); }, 30); });
    // o golpe do céu: primeiro surpresa, depois à vista, depois cai
    const ceu = mj => M2(([a, mj]) => { const c = __tc.Store.scene().cell; __tc.GolpeEsp.fazer({ g: 'ceu', a, x: 16 * c, y: 4 * c, r: 2, c: '#ff8a3a', mj }); }, [idB, mj]);
    await ceu(0); ok(await ate(() => M2(() => !!__tc.Store.scene().quedas?.at(-1))), 'o mestre tem o golpe do céu'); await w(2500); ok(await v(() => !__tc.Store.scene().quedas?.at(-1) && !document.getElementById('gePainel')), 'surpresa: o jogador não recebe nada');
    await C.locator('#ge-mj').click(); ok(await ate(() => v(() => !!__tc.Store.scene().quedas?.at(-1) && /sombra cresce/.test((document.getElementById('gePainel') || {}).innerText || ''))), 'Mostrar: o jogador vê a sombra'); await C.locator('#ge-mj').click(); ok(await ate(() => v(() => !__tc.Store.scene().quedas?.at(-1))), 'Esconder: some do jogador');
    await C.locator('#ge-cai-ceu').click(); ok(await ate(() => v(() => window.__ge.includes('ceu')), 6000), 'e ele vê cair'); await w(2200); await fecha();
    // o portal secreto, mostrado, e quem sai
    const dem = await M2(() => { const S = __tc.Store, c = S.scene().cell, k = __tc.newToken(S.scene(), 20 * c, 11 * c, { name: 'Demônio', hidden: true }); S.tx('d', () => S.add('tokens', k)); __tc.Portais.op.mj = 0; __tc.Portais.abrirEm(10 * c, 4 * c, 2); return k.id; });
    await w(2500); ok(await v(() => !(__tc.Store.scene().por || []).length && !window.__ge.includes('porabre')) && !(await v(() => __tc.Store.scene().tokens.some(t => t.name === 'Demônio'))), 'o portal secreto não chega ao jogador');
    await C.locator('#gePainel button', { hasText: 'Mostrar' }).click(); ok(await ate(() => v(() => (__tc.Store.scene().por || []).length === 1 && window.__ge.includes('porabre')), 8000), 'mostrado: o jogador vê abrir'); ok(await v(() => !document.getElementById('gePainel')), 'e não tem os botões');
    await M2(id => __tc.Portais.sair(__tc.Portais.lista()[0].id, { ids: [id] }), dem); ok(await ate(() => v(() => window.__ge.includes('porsai') && __tc.Store.scene().tokens.some(t => t.name === 'Demônio' && t.vo && t.vo.k === 'sai')), 8000), 'o Demônio sai na tela do jogador');
    await M2(() => { const c = __tc.Store.scene().cell; __tc.Portais.op.j = 'vazio'; __tc.Portais.estaca(6.5 * c, 9.5 * c, 1); }); ok(await ate(() => v(() => window.__ge.includes('porestaca')), 6000), 'a estaca cai para o jogador'); await w(2200); await fecha();
    await M2(() => __tc.Portais.fechar(__tc.Portais.lista()[0].id)); ok(await ate(() => v(() => !__tc.Store.scene().por && window.__ge.includes('porfecha')), 8000), 'e fecha');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/willReadFrequently|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
