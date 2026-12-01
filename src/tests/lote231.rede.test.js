// Lote 231, numa mesa (TC_LOCAL=… no banco local): o prêmio "Lugar no mapa" de um livro.
// O mestre põe no livro um marcador escondido do Mapa-múndi; quando a barra chega à meta, as Fichas pedem
// (fichas:revelar) e o Mapa-múndi do mestre revela o marcador, abre a névoa em volta e publica para os jogadores.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', w: 1366, h: 800, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1', 'tinycats:skills-de-arvore': '0' } })).page;
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const quadro = (P, re) => P.frames().find(f => re.test(f.url())) || null;
  const w = ms => M.waitForTimeout(ms);
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha);
  const nome = 'Livro 231 ' + Date.now().toString(36), cod = await criarMesaTela(M, nome);
  let apagada = false;
  try {
    // o mapa, com um lugar escondido debaixo da névoa
    await M.locator('#modo-mundo').click().catch(() => {}); await w(300);
    await M.locator('#tab-mundo').click(); let W = null;
    ok(await ate(async () => { W = quadro(M, /\/mundo\//); return W && await W.evaluate(() => !!window.__mundo && __mundo.App.pronto && __mundo.App.papel === 'mestre'); }), '(o mestre abre o Mapa-múndi)');
    const ids = await W.evaluate(() => {
      const { App, N } = __mundo, out = {};
      App.criarMapa('Ilha');
      App.mudar('montar', m => {
        const toca = Object.assign(N.objNovo('m', { x: 700, y: 500 }), { nome: 'Toca de Hodvar', oculto: true });
        m.objs.push(toca); m.nevoa = { on: true, ops: [] };
        out.toca = toca.id; out.mapa = m.id;
      });
      App.mostrarAosJogadores(out.mapa);
      return out;
    });
    ok(await ate(() => M.evaluate(id => { const p = TC.dados.col('documentos').pegar('mundo:pub:' + id); return !!(p && p.dados) && !p.dados.objs.length && TC.dados.pendentes === 0; }, ids.mapa)), '(publicado sem a Toca)');
    await M.evaluate(() => TC.dados.col('personagens').gravar('pc_li', { nome: 'Li', ficha: { nome: 'Li' }, skills: { arvores: [], pontos: {}, alocados: {} }, estado: {}, vis: 'mestre', ordem: 0 }));
    // nas Fichas: o livro com o prêmio "Lugar no mapa"
    await M.locator('#modo-sessao').click(); await w(300);
    await M.locator('#tab-fichas').click(); let F = null;
    ok(await ate(async () => { F = quadro(M, /\/fichas\/(\?|$)/); return F && await F.evaluate(() => typeof S !== 'undefined' && (S.personagens || []).some(p => p.id === 'pc_li')); }), '(a Li nas Fichas)');
    await F.evaluate(() => { S.sel = 'pc_li'; render(); }); await w(400);
    await F.locator('#ficha [data-abaficha="leitura"]').click(); await w(300);
    await F.locator('[data-lvdar="livro"]').click(); await w(300);
    await F.locator('[data-lvn]').fill('Diário do contrabandista'); await F.locator('[data-lvt]').fill('100');
    await F.locator('[data-lvmmais]').click(); await w(100);
    await F.locator('[data-lvm] [data-lvmtipo]').selectOption('local'); await w(100);
    const op = await F.locator('[data-lvmlugar] option').allInnerTexts();
    ok(op.some(x => /Toca de Hodvar/.test(x)), 'a lista dos lugares escondidos do mapa: ' + JSON.stringify(op));
    await F.locator('[data-lvmlugar]').selectOption({ label: 'Toca de Hodvar' });
    await F.locator('[data-lvm] [data-lvmdesc]').fill('Um mapa rasgado aponta a entrada.');
    await F.locator('[data-lvok]').click(); await w(500);
    const i = F.locator('#painelLeitura [data-lvpts]').first(); await i.fill('100'); await i.press('Enter');
    ok(await ate(() => M.evaluate(id => { const d = TC.dados.col('documentos').pegar('mundo:mapa:' + id); const o = d && d.dados && d.dados.objs.find(x => x.nome === 'Toca de Hodvar'); return !!o && !o.oculto; }, ids.mapa)), 'a meta: a Toca deixa de ser escondida no mapa');
    ok(await ate(() => M.evaluate(id => { const p = TC.dados.col('documentos').pegar('mundo:pub:' + id); return !!(p && p.dados) && p.dados.objs.some(x => x.nome === 'Toca de Hodvar'); }, ids.mapa)), 'e aparece para os jogadores (o mapa publicado)');
    const ops = await M.evaluate(id => TC.dados.col('documentos').pegar('mundo:mapa:' + id).dados.nevoa.ops, ids.mapa);
    ok(ops.some(o => o.t === '+' && o.x === 700 && o.y === 500), 'a névoa abre em volta dela: ' + JSON.stringify(ops));
    ok(await ate(() => M.evaluate(() => { const d = TC.dados.col('documentos').pegar('fichas:revelar'); return !!d && d.dados.pedidos.length === 0; })), 'o pedido sai da fila');
    ok(/Lugares revelados no mapa/.test(await F.locator('#painelLeitura').innerText()) && /Toca de Hodvar/.test(await F.locator('.lvcon').last().innerText()), 'na ficha: "Lugares revelados no mapa"');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
