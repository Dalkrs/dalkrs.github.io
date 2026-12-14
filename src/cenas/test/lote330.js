// (lote 330) A faixa em cada barra do custo: "e" com faixa na Vida (o mestre escolhe na janela), o pedido do jogador com
// duas faixas (uma barrinha por barra, e a resposta leva os dois números), e a skill sem nenhuma barra do custo: travada.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const id = await ev(() => {
    const { Store, newToken, Fichas, Nuvem } = __tc, sc = Store.scene();
    if (!Store.S.players.some(p => p.id === 'pl_d')) Store.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' });
    Fichas.get = c => (c === 'c1' ? { id: c, ficha: {}, estado: {}, skills: {} } : null);
    window.__m = 15; Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: window.__m, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }];
    Fichas.arvore = () => ({ id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } });
    Fichas.usoHab = () => null; Fichas.gravarPainel = (c, rec) => { window.__m = rec.r_mana; return true; }; Fichas.diaDeHoje = () => '1-0-1';
    Fichas.habilidades = c => (c === 'c1' ? [
      { id: 'e', nome: 'Pacto', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 3, k: 'e', mais: [{ b: 'Vida', v: 2, ate: 10 }] }, desc: 'x' },
      { id: 'chi', nome: 'Golpe do Chi', tipo: 'Ativo', cat: 'classe', vin: 'Monge', custo: { b: 'Chi', v: 2 }, desc: 'x' },
    ] : []);
    window.__resp = []; Nuvem.custoHab = o => window.__resp.push(o);
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain', char: 'c1', owner: 'pl_d' });
    a.bars[0] = Object.assign({}, a.bars[0], { n: 'Vida', v: 30, m: 30, on: true });
    Store.tx('Criar', () => Store.add('tokens', a));
    return a.id;
  });
  const vida = () => ev(id => __tc.Store.get('tokens', id).bars.find(b => b.n === 'Vida').v, id);
  // o mestre usa: a janela pede a faixa da Vida
  await ev(id => { const P = __tc.PainelBarras, a = P._atorDe(__tc.Store.get('tokens', id)), bi = a.barras.findIndex(b => b.habs.some(h => h.nome === 'Pacto')), i = a.barras[bi].habs.findIndex(h => h.nome === 'Pacto'); P.usarReacao(id, bi, i); }, id); await w(300);
  const num = page.locator('.modal .pedg-cn');
  chk(await num.count() === 1, 'a janela do mestre traz a faixa da Vida');
  await num.fill('7'); await num.dispatchEvent('change'); await page.locator('.modal button', { hasText: 'Usar' }).click(); await w(300);
  chk(await vida() === 23 && await ev(() => window.__m) === 12, 'Pacto: 3 de Mana e 7 de Vida (o mestre escolheu): vida ' + await vida() + ', mana ' + await ev(() => window.__m));
  // o pedido do jogador com duas faixas: duas barrinhas, e a resposta leva os dois
  await ev(id => __tc.HabAcao.pedidoDe('pl_d', { t: 'hab', de: id, hab: { id: 'ed:e', nome: 'Pacto', grau: 1, texto: 'x' }, alvos: [], fx: { pid: 'p2', b: 'Mana', min: 2, max: 6, mais: [{ b: 'Vida', min: 3, max: 9 }] } }, __tc.Store.scene()), id); await w(300);
  chk(await page.locator('.pedg .pedg-cr').count() === 2, 'o pedido mostra uma barrinha por barra');
  await page.locator('.pedg-sim').click(); await w(300);
  const r = await ev(() => window.__resp[window.__resp.length - 1]);
  chk(r && r.ok && Array.isArray(r.vs) && r.vs.length === 1 && r.v >= 2, 'a resposta leva os dois números: ' + JSON.stringify(r));
  // sem nenhuma barra do custo: travada na aba Habilidades
  const u = await ev(id => { const a = __tc.PainelBarras._atorDe(__tc.Store.get('tokens', id)); return (a.unicas || []).find(x => x.nome === 'Golpe do Chi'); }, id);
  chk(u && !u.usar && /Falta a barra Chi/.test(u.falta), 'sem a barra Chi: travada, com o aviso ' + JSON.stringify(u && u.falta));
  console.log(`lote330: ${ok} ok, ${fail} falhou`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
