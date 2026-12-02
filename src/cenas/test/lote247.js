// (lote 247) A habilidade de raça aparece no painel das Cenas, na barra da raça (mesmo sem custo).
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const r = await ev(() => {
    const { Store, newToken, Fichas, PainelBarras } = __tc, sc = Store.scene();
    const arvs = { aMago: { id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } }, aRap: { id: 'aRap', nome: 'Antro Raposa', categoria: 'raca', barraDef: { simples: true, nome: 'Astúcia', max: 5, inicio: 3 } } };
    Fichas.get = c => ({ id: c, ficha: {}, estado: {}, skills: {} });
    Fichas.arvore = id => arvs[id] || null;
    Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: 10, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }, { ref: 'r_ast', v: 3, min: 0, max: 5, inicio: 3, arvs: ['aRap'] }];
    Fichas.habilidades = () => [
      { id: 'h1', nome: 'Faísca', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', grau: 0 },
      { id: 'h2', nome: 'Faro da Raposa', tipo: 'Ativo', cat: 'raca', vin: 'Antro Raposa', custo: null, desc: 'fareja', grau: 0 },
      { id: 'h3', nome: 'Truque Esperto', tipo: 'Ativo', cat: 'raca', vin: 'Antro Raposa', custo: { b: 'Astúcia', v: 1 }, desc: 'x', grau: 0 },
    ];
    const a = newToken(sc, sc.cell * 5, sc.cell * 5, { name: 'Raposa', char: 'c1' });
    Store.tx('Criar', () => Store.add('tokens', a));
    const at = PainelBarras._atorDe(Store.get('tokens', a.id));
    return at ? at.barras.map(b => [b.def.barra || b.def.nome || b.id, (b.habs || []).map(h => h.nome)]) : null;
  });
  const txt = JSON.stringify(r);
  const raca = (r || []).find(x => /Ast/.test(x[0]));
  chk(raca && raca[1].includes('Faro da Raposa') && raca[1].includes('Truque Esperto'), 'as habilidades da raça vão para a barra da raça: ' + txt);
  const mana = (r || []).find(x => /Mana/.test(x[0]));
  chk(mana && mana[1].includes('Faísca') && !mana[1].includes('Faro da Raposa'), 'e não para a Mana');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
