// Lote 571, com dois aparelhos: o encontro escondido, o sinal, a luta e o fim no aparelho do jogador; e o inimigo guardado na mesa.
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
  const nomeMesa = 'Cenas L571 ' + Date.now().toString(36);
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
    const tokId = await C.evaluate(async uid => { const u = __tc, B = u.EncontroBase; await u.Pacotes.ger(); const G = B.grupo([]), P = B.daIdeia('emboscada', { lug: 'floresta', dif: 2, seed: 7 }, G), { sc } = await u.EncontroJogo.cenaNova(P, G, false); u.UI.switchScene(sc.id); const e = sc.encs[0], c = sc.cell, a = u.newToken(u.Store.scene(), Math.floor(e.hx) * c, Math.floor(e.hy) * c, { name: 'Selene', owner: uid }); u.Store.tx('Criar', () => { u.Store.add('tokens', a); u.Store.scn({ light: 'claro', tone: 'dia' }); }); B.guarda(a, 'Cópia da Selene', 'bruto'); return a.id; }, jogId); await w(1500);
    await C.locator('#airBtn').click(); await w(250);
    await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); await w(400);
    await J.locator('#tab-cenas').click();
    ok(await ate(async () => { B = await quadro(J, /\/cenas\//); return B && await B.evaluate(id => !!window.__tc && !!__tc.Store.get('tokens', id), tokId); }, 40000), 'o jogador recebeu a cena');
    const ve = await B.evaluate(() => { const s = __tc.Store.scene(), t = JSON.stringify(s); return { encs: 'encs' in s && !!s.encs, tk: s.tokens.filter(t => /Bandido|Arqueiro|Chefe do bando/.test(t.name)).length, txt: /emboscada|Mentir sobre/.test(t) }; }); ok(!ve.encs && !ve.tk && !ve.txt, 'o plano e os inimigos escondidos não chegam: ' + JSON.stringify(ve));
    await B.evaluate(() => { window.VI = []; const q = GolpeArteMais.passa.enc; GolpeArteMais.passa.enc = (x, z) => { if (!VI.includes(z.s.nm)) VI.push(z.s.nm); q(x, z); }; });
    const id = await C.evaluate(() => __tc.Store.scene().encs[0].id); await C.evaluate(i => __tc.EncontroJogo.sinal(i), id); ok(await ate(() => B.evaluate(() => !!(__tc.Store.scene().pas && /machado/.test(__tc.Store.scene().pas.t)))), 'o sinal aparece para o jogador');
    await C.evaluate(i => __tc.EncontroJogo.comeca(i), id); ok(await ate(() => B.evaluate(() => __tc.Store.scene().turn.on && __tc.Store.scene().tokens.filter(t => /Bandido|Arqueiro|Chefe do bando/.test(t.name)).length > 2)), 'a luta começa e eles aparecem'); ok(!(await B.evaluate(() => JSON.stringify(__tc.Store.scene()).includes('Atirador. Ataca'))), 'sem a nota do papel');
    await C.evaluate(i => { const J = __tc.EncontroJogo, e = J.acha(i); J.vira(i, e.rv[0].id); }, id); ok(await ate(() => B.evaluate(() => /chegando/.test((__tc.Store.scene().pas || {}).t || ''))), 'a reviravolta também'); await w(900, J); if (process.env.FOTOS) await J.screenshot({ path: process.env.FOTOS + '/rede571.png' });
    await C.evaluate(i => __tc.EncontroJogo.fogem(i), id); ok(await ate(() => B.evaluate(() => !__tc.Store.scene().tokens.some(t => /Bandido|Arqueiro|Chefe do bando/.test(t.name)))), 'fugiram: somem da tela do jogador'); await w(3500);
    const vi = await B.evaluate(() => VI.slice()); ok(['i-estrada', 'r-reforco', 'medo'].every(k => vi.includes(k)) && vi.some(k => k.startsWith('s-')), 'os efeitos passam na tela do jogador (lote 572): ' + vi);
    ok(await C.evaluate(() => (__tc.Store.S.prefs.encInim || []).length === 1), 'o inimigo guardado fica na mesa'); ok(await B.evaluate(() => !JSON.stringify(__tc.Store.S.prefs).includes('Cópia da Selene')), 'e o jogador não recebe');
    // os eventos do lugar (lote 573): o texto, a pessoa e o efeito chegam; a lista e a lembrança, não
    await C.evaluate(() => { const V = __tc.EventoLugar; __tc.Store.scn({ evs: { k: 'taverna', l: [] } }); V.acontece({ n: 'NomeDoEvento', tm: 2, tx: 'Um copo quebra no chão.', fx: 'l-quebra', lem: 'LembrancaSecreta', qm: 'O marinheiro', jg: { n: 'Queda', a: 'FOR' } }, 'taverna'); });
    ok(await ate(() => B.evaluate(() => /copo quebra/.test((__tc.Store.scene().pas || {}).t || '') && __tc.Store.scene().tokens.some(t => t.name === 'O marinheiro') && VI.includes('l-quebra'))), 'o evento acontece na tela do jogador'); ok(await B.evaluate(() => { const s = __tc.Store.scene(), t = JSON.stringify(s); return !('evs' in s && s.evs) && !/LembrancaSecreta|NomeDoEvento/.test(t) && !document.getElementById('evlBtn') && !document.querySelector('.evl-vivo'); }), 'sem a lista, a lembrança nem o botão');
    // o relógio do perigo (lote 572): o jogador vê o lugar escurecer, e não as fatias
    const t2 = await C.evaluate(async uid => { const u = __tc, B = u.CatacumbaBase, p = B.sorteia({ t: 'catacumba', tm: 'medio', dif: 2, seed: 21 }); p.rel = { n: 0, vi: [] }; const sc = await u.CatacumbaUI.monta(p, B.mapaDe(p), null); u.UI.switchScene(sc.id); const s = u.Store.scene(), e = s.cat.salas[B.entrada(s.cat)], a = u.newToken(s, (e.x + 1) * s.cell, (e.y + 1) * s.cell, { name: 'Selene', owner: uid }); u.Store.tx('Criar', () => u.Store.add('tokens', a)); return a.id; }, jogId); await w(1200);
    await C.locator('#airBtn').click(); await w(250); await C.locator('.menu-i', { hasText: 'Mostrar esta cena aos jogadores' }).click(); ok(await ate(() => B.evaluate(id => !!__tc.Store.get('tokens', id), t2), 40000), 'o jogador entrou na catacumba');
    await C.evaluate(() => { for (let i = 0; i < 4; i++) __tc.CatacumbaJogo.fatia(1); }); ok(await ate(() => B.evaluate(() => __tc.Store.scene().amb === 4)), 'o lugar escurece para o jogador'); ok(await B.evaluate(() => !document.getElementById('cat-rel') && !JSON.stringify(__tc.Store.scene()).includes('"rel"') && !/Rel[óo]gio|fatia/i.test(document.body.innerText)), 'e ele não vê o relógio nem as fatias'); await C.evaluate(() => __tc.CatacumbaJogo.zera()); ok(await ate(() => B.evaluate(() => !__tc.Store.scene().amb)), 'zerou: a luz volta');
  } finally {
    if (!apagada) { try { await M.keyboard.press('Escape'); await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada: ' + String(e.message).split('\n')[0] + ')'); } }
  }
  const inesperados = t.errs.filter(e => !/WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (inesperados.length) console.log(inesperados.slice(0, 10).join('\n'));
  ok(inesperados.length === 0, 'sem erros inesperados no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
