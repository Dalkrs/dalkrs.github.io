// Lote 227, numa mesa (TC_LOCAL=… no banco local): a classe nova da Oficina chega aos jogadores na hora (no pacote
// das árvores), sem esperar a aba Árvore do mestre. Se o pacote estava atrasado, fica para a aba Árvore (que monta tudo).
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', w: 1300, h: 800, seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const A = (await t.device({ name: 'dalmo', w: 1200, h: 800, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1' } })).page;
  const quadro = async (p, re) => { for (let i = 0; i < 80; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const pacote = p => p.evaluate(() => { const l = TC.dados.col('documentos').pegar('arvore:pacote'); return l && !l.apagado && l.dados ? l.dados.arvores.map(a => a.nome) : null; });
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha);
  const nome = 'Oficina 227 ' + Date.now().toString(36), cod = await criarMesaTela(M, nome);
  let apagada = false;
  try {
    // a mesa com a biblioteca e o pacote em dia (como a aba Árvore deixa)
    const bib = { nome: 'B', arvores: [{ id: 'aSam', nome: 'Samurai', categoria: 'classe', nodes: [{ id: 'n1', nome: 'Corte' }] }, { id: 'aSeg', nome: 'Segredo', categoria: 'escola', secreta: true, senha: 'x', nodes: [] }] };
    await M.evaluate(b => { const D = TC.dados.col('documentos'); D.gravar('arvore:biblioteca', { dados: b, vis: 'mestre' }); }, bib);
    await M.waitForTimeout(800);
    await M.evaluate(() => { const D = TC.dados.col('documentos'); D.gravar('arvore:pacote', { dados: { nome: 'B', arvores: [{ id: 'aSam', nome: 'Samurai', categoria: 'classe', nodes: [{ id: 'n1', nome: 'Corte' }] }, { id: 'aSeg', nome: 'Segredo', categoria: 'escola', trancada: true, nodes: [] }] }, vis: 'mesa' }); });
    await A.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(A, c.jog1, c.senha); await entrarMesaTela(A, cod, 'Dalmo');
    ok(await ate(async () => JSON.stringify(await pacote(A)) === JSON.stringify(['Samurai', 'Segredo'])), 'quem joga recebe o pacote de antes');
    const F = await quadro(M, /\/fichas\//);
    ok(await ate(() => F.evaluate(() => typeof FichasMesa !== 'undefined' && FichasMesa.ativo())), 'as Fichas do mestre na mesa');
    // a classe nova, criada na Oficina (o mesmo que o botão "Criar" faz)
    await F.evaluate(() => { const b = JSON.parse(JSON.stringify(S.bib || { arvores: [] })); b.arvores.push({ id: 'aPist', nome: 'Pistoleiro', categoria: 'classe', nodes: [], barraDef: { simples: true, nome: 'Pólvora', max: 12, inicio: 3, ganhos: [{ t: 'acertou', v: 2 }] } }); return FichasMesa.gravarArvores(b); });
    ok(await ate(async () => (await pacote(A) || []).includes('Pistoleiro')), 'a classe nova chega ao jogador na hora, sem abrir a aba Árvore');
    const p = await pacote(A);
    ok(JSON.stringify(p) === JSON.stringify(['Samurai', 'Segredo', 'Pistoleiro']), 'o resto do pacote fica como estava: ' + JSON.stringify(p));
    ok(await A.evaluate(() => { const l = TC.dados.col('documentos').pegar('arvore:pacote'); const s = l.dados.arvores.find(a => a.id === 'aSeg'); return !s.senha && s.trancada; }), 'a escola secreta continua trancada (sem a senha)');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
