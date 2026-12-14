// (lote 329) O custo: em % (do máximo ou do que tem agora) e com mais barras — "ou" (quem usa escolhe) e "e" (todas
// descem). O jogo pelo painel de barras das Cenas.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const id = await ev(() => {
    const { Store, newToken, Fichas } = __tc, sc = Store.scene();
    Fichas.get = c => (c === 'c1' ? { id: c, ficha: {}, estado: {}, skills: {} } : null);
    window.__m = 15; Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: window.__m, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }];
    Fichas.arvore = () => ({ id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } });
    Fichas.usoHab = () => null; window.__mana = []; Fichas.gravarPainel = (c, rec) => { window.__mana.push(rec); window.__m = rec.r_mana; return true; }; Fichas.diaDeHoje = () => '1-0-1';
    Fichas.habilidades = c => (c === 'c1' ? [
      { id: 'pct', nome: 'Raio', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 10, p: 1, pb: 'max' }, desc: 'x' },
      { id: 'ou', nome: 'Sangue ou Mana', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 5, k: 'ou', mais: [{ b: 'Vida', v: 20, p: 1, pb: 'max' }] }, desc: 'x' },
      { id: 'e', nome: 'Pacto', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 3, k: 'e', mais: [{ b: 'Vida', v: 4 }] }, desc: 'x' },
    ] : []);
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain', char: 'c1' });
    a.bars[0] = Object.assign({}, a.bars[0], { n: 'Vida', v: 30, m: 30, on: true });
    Store.tx('Criar', () => Store.add('tokens', a));
    return a.id;
  });
  const estado = () => ev(id => { const t = __tc.Store.get('tokens', id), m = window.__mana[window.__mana.length - 1]; return { vida: (t.bars.find(b => b.n === 'Vida') || {}).v, mana: m ? m.r_mana : 15 }; }, id);
  const info = await ev(id => { const P = __tc.PainelBarras, a = P._atorDe(__tc.Store.get('tokens', id)); return a.barras.map(b => [b.def.barra, (b.habs || []).map(h => h.nome + ':' + h.custo)]); }, id);
  console.log(JSON.stringify(info));
  const usa = (nome) => ev(([id, nome]) => { const P = __tc.PainelBarras, a = P._atorDe(__tc.Store.get('tokens', id)); const bi = a.barras.findIndex(b => (b.habs || []).some(h => h.nome === nome)); const i = a.barras[bi].habs.findIndex(h => h.nome === nome); return P.usarReacao(id, bi, i); }, [id, nome]);
  chk(info.some(([b, hs]) => /Mana/.test(b) && hs.includes('Raio:2')), 'o % do máximo: 10% de 20 de Mana = 2');
  await usa('Raio'); await w(200);
  let s = await estado(); chk(s.mana === 13, 'Raio gastou 2 de Mana: ' + JSON.stringify(s));
  // e: as duas descem
  await usa('Pacto'); await w(200);
  s = await estado(); chk(s.mana === 10 && s.vida === 26, 'Pacto (e): 3 de Mana e 4 de Vida: ' + JSON.stringify(s));
  // ou: a janela pergunta; escolhe a Vida (20% de 30 = 6)
  await usa('Sangue ou Mana'); await w(300);
  const bt = page.locator('.modal button', { hasText: 'de Vida' });
  chk(await bt.count() === 1, 'ou: a janela pergunta com qual pagar');
  await bt.click(); await w(300);
  s = await estado(); chk(s.mana === 10 && s.vida === 20, 'ou → Vida: 6 de Vida, a Mana fica: ' + JSON.stringify(s));
  await usa('Sangue ou Mana'); await w(300);
  await page.locator('.modal button', { hasText: 'de Mana' }).click(); await w(300);
  s = await estado(); chk(s.mana === 5 && s.vida === 20, 'ou → Mana: 5 de Mana: ' + JSON.stringify(s));
  console.log(`lote329: ${ok} ok, ${fail} falhou`);
  await t.close(); process.exit(fail ? 1 : 0);
})();
