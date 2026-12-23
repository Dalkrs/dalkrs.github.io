// Lotes 437 e 438, com dois aparelhos (o mestre e o jogador, no banco de ensaio): o golpe do chefe cai igual para os dois (a
// animação e a marca), o que é do mestre não vaza; e a tela "O que mudou", só para quem mestra, uma vez.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const seed = { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' };
  const M = (await t.device({ name: 'mestre', mudou: true, lembretes: true, seed })).page;
  const J = (await t.device({ name: 'jogador', mudou: true, lembretes: true, w: 1300, h: 860, seed })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re, vezes = 60) => { for (let i = 0; i < vezes; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* moldura recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(250); } };
  // as gravações do documento de pedidos que saem do aparelho do jogador
  const gravacoes = [];
  J.on('request', r => { if (/\/rest\/v1\/documentos/.test(r.url()) && /cena%3Apedido|cena:pedido/.test(r.url() + (r.postData() || '')) && r.method() !== 'GET') gravacoes.push(Date.now()); });

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await M.evaluate(() => { localStorage.setItem('tinycats:mudou:habilidades-438', '1'); localStorage.setItem('tinycats:aviso-mestre:habilidades-226', '1'); }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Cenas L436 ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa, { semCodigo: false });
  let apagada = false;
  try {
    await J.goto(t.base + '?debug', { waitUntil: 'load' }); await J.evaluate(() => { localStorage.setItem('tinycats:mudou:habilidades-438', '1'); localStorage.setItem('tinycats:aviso-mestre:habilidades-226', '1'); }); await w(1500, J);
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
    const marcas = f => f.evaluate(() => __tc.Store.scene().shapes.filter(s => s.k === 'marca').map(s => [s.id, s.m, s.e || '', Math.round(s.x), Math.round(s.y), Math.round(s.w), s.seed, JSON.stringify(s.g ? Object.keys(s.g).filter(k => s.g[k] != null).sort().map(k => [k, s.g[k]]) : 0), JSON.stringify(s.tr || 0), JSON.stringify(s.arv || 0), JSON.stringify(s.ent || 0), s.ruiu || 0].join('|')).sort().join('\n'));
    const iguais = async m => { let a, b; const r = await ate(async () => { a = await marcas(C); b = await marcas(B); return a && a === b; }, 20000); ok(r, m + (r ? '' : ' — mestre: ' + a + ' // jogador: ' + b)); return a; };
    await B.evaluate(() => { window.__fx = []; setInterval(() => { for (const f of (__tc.App.habFx || [])) { const k = f.an + (f.cad ? '+' + f.cad.length : ''); if (!window.__fx.includes(k)) window.__fx.push(k); } }, 40); });
    await C.evaluate(() => { window.__fx = []; setInterval(() => { for (const f of (__tc.App.habFx || [])) if (!window.__fx.includes(f.an)) window.__fx.push(f.an); }, 40); });
    const boss = await C.evaluate(() => { const u = __tc, S = u.Store, sc = S.scene(), c = sc.cell, k = u.newToken(sc, 9 * c, 3 * c, { name: 'Rei Golem', size: 2, owner: null, lado: 'Inimigo' }); S.tx('chefe', () => S.add('tokens', k)); S.tx('c', () => S.upd('tokens', k.id, { chefe: { seg: 10, fxp: 'fogo', rot: ['Meteoro'], rfx: { Meteoro: ['gelo', 2.5] }, entk: 'ceu' } })); u.Act.turnAdd(S.scene().tokens.filter(t => !t.prop)); u.Act.turnStep(1); return k.id; });
    ok(await ate(async () => await B.evaluate(id => !!__tc.Store.get('tokens', id), boss), 15000), 'o chefe chega ao jogador');
    ok(await B.evaluate(id => { const c = __tc.Store.get('tokens', id).chefe; return !('rfx' in c) && !('fxp' in c) && !('rot' in c); }, boss), 'o jogador não recebe o roteiro nem os efeitos');
    await C.evaluate(id => { const u = __tc, S = u.Store, c = S.scene().cell; u.ChefeMec.soltar(S.get('tokens', id), u.ChefeMec.limpaMec({ k: 'linha', r: 8, w: 2, av: 1 })); u.Chefe.clique({ x: 20 * c, y: 4 * c }); for (let i = 0; i < 8; i++) { u.Act.turnStep(1); if (!S.scene().effects.length) break; } }, boss); await w(2500);
    ok(await C.locator('.modal .cm-pegos').count() === 1, 'a janela de quem foi pego'); let m1 = await iguais('a linha do chefe: a marca igual nos dois'); ok(/queimado/.test(m1) && /line/.test(m1), 'queimada, na forma da linha');
    ok(await ate(async () => (await B.evaluate(() => window.__fx)).includes('bola'), 5000), 'o jogador vê a animação do golpe'); await C.locator('.modal button', { hasText: /Ninguém leva|Fechar/ }).first().click(); await w(300);
    await C.evaluate(id => { const u = __tc, c = u.Store.scene().cell; u.Chefe.proximoGolpe(u.Store.get('tokens', id)); u.Chefe.clique({ x: 16 * c, y: 10 * c }); }, boss); await w(900); m1 = await iguais('o golpe do roteiro igual nos dois'); ok(/gelo/.test(m1), 'com o gelo');
    // a tela "O que mudou"
    await M.evaluate(() => { const D = TC.dados.col('documentos'), H = [{ id: 'a', nome: 'Raiz sem elemento', tipo: 'Ativo', sp: { m: 'alvo', al: 5 } }, { id: 'b', nome: 'Bola quente', tipo: 'Ativo', el: 'FOGO', sp: { m: 'alvo', al: 5, d: 1 } }]; D.gravar('fichas:segredos', { dados: { v: { habBib: H } }, vis: 'mestre' }); });
    await w(1500); for (const p of [M, J]) { await p.evaluate(() => localStorage.removeItem('tinycats:mudou:habilidades-438')); await p.setViewportSize({ width: 1366, height: 768 }); await p.reload({ waitUntil: 'load' }); }
    ok(await ate(() => M.locator('#mudou').isVisible(), 25000), 'quem mestra vê a tela ao entrar'); await w(2500); ok(!await M.locator('#aviso-mestre').count() && await M.locator('.mudou-k').count() === 6, 'sem o aviso antigo junto; seis blocos');
    const cabe = () => M.evaluate(() => { const m = document.querySelector('.mudou-m'); return m.scrollHeight <= m.clientHeight + 1; }), fotoM = n => (process.env.TC_SCRATCH ? M.screenshot({ path: process.env.TC_SCRATCH + '/mudou-' + n + '.png' }) : 0);
    ok(await cabe(), 'a primeira cabe sem rolar (1366 x 768)'); await fotoM(1); await M.click('#mudou-segue'); await w(200); ok(await cabe(), 'a segunda cabe sem rolar'); await fotoM(2); await M.check('#mudou-elemento'); await M.click('#mudou-segue'); await w(200);
    const nomes = await M.locator('#mudou-lista span').allInnerTexts(); ok(nomes.length === 1 && nomes[0] === 'Raiz sem elemento', 'a lista sai das habilidades da mesa — ' + nomes); await fotoM(3);
    await M.click('#mudou-depois'); await w(300); ok(!await M.locator('#mudou').count(), '"Ler depois" fecha'); if (await M.locator('dialog[open]').count()) { await M.keyboard.press('Escape'); await w(300); }
    await M.reload({ waitUntil: 'load' }); ok(await ate(() => M.locator('#mudou').isVisible(), 25000), 'e volta na próxima entrada'); await M.click('#mudou-segue'); ok(await M.locator('#mudou-elemento').isChecked(), 'o que já foi marcado fica'); await M.click('#mudou-segue');
    await M.click('#mudou-abrir'); await w(1500); ok(!await M.locator('#mudou').count() && !!(await quadro(M, /habilidades/)), '"Abrir as Habilidades" leva para a aba'); ok(await M.evaluate(() => localStorage.getItem('tinycats:mudou:habilidades-438')) === '1', 'e fica como lida');
    ok(!await J.locator('#mudou').count(), 'quem joga não vê');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
