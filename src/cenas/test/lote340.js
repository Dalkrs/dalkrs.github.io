// (lote 340) A busca, os favoritos e os filtros das habilidades no painel do token (Cenas): procurar pelo nome, filtrar
// por tipo, elemento, efeito especial e origem, favoritar (a estrela) e ver só as favoritas.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  await ev(() => { try { localStorage.removeItem('tinycats:habFav'); } catch (e) {} });
  const id = await ev(() => {
    const { Store, newToken, Fichas } = __tc, sc = Store.scene();
    Fichas.get = c => (c === 'c1' ? { id: c, ficha: {}, estado: {}, skills: {} } : null);
    window.__m = 20; Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: window.__m, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }];
    Fichas.arvore = () => ({ id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } });
    Fichas.usoHab = () => null; Fichas.gravarPainel = () => true; Fichas.diaDeHoje = () => '1-0-1';
    Fichas.habilidades = c => (c === 'c1' ? [
      { id: 'h1', m: 'b1', nome: 'Bola de Fogo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', el: 'FOGO', custo: { b: 'Mana', v: 3 }, desc: 'Explode' },
      { id: 'h2', m: 'b2', nome: 'Parar o Tempo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 5 }, desc: 'Congela', sp: { m: 'alvo', ex: { k: 'parar', t: 2 } } },
      { id: 'h3', m: 'b3', nome: 'Lança de Gelo', tipo: 'Ativo', cat: 'raca', vin: 'Mago', el: 'GELO', custo: { b: 'Mana', v: 2 }, desc: 'Fura' },
      { id: 'h4', m: 'b4', nome: 'Contra-ataque', tipo: 'Reativo', gat: 'dano', cat: 'especial', custo: { b: 'Mana', v: 1 }, desc: 'Devolve' },
    ] : []);
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Mago', char: 'c1' });
    Store.tx('Criar', () => Store.add('tokens', a));
    return a.id;
  });
  await ev(id => __tc.PainelBarras.abrirNpc(id), id); await w(400);
  const vis = () => ev(() => [...document.querySelectorAll('.pb-hab')].filter(x => !x.hidden).map(x => x.textContent.replace(/[☆★▼·\d]/g, '').trim()));
  chk((await vis()).length === 2, 'na aba Mago, as 2 do Mago: ' + JSON.stringify(await vis()));
  chk(await page.locator('.pb [data-hfq]').count() === 1, 'a barra de busca aparece no painel');
  await page.locator('.pb [data-hfq]').fill('fogo'); await w(150);
  let v = await vis(); chk(v.length === 1 && /Bola de Fogo/.test(v[0]), 'procurar "fogo": só a Bola de Fogo ' + JSON.stringify(v));
  await page.locator('.pb [data-hfq]').fill('congela'); await w(150);
  v = await vis(); chk(v.length === 1 && /Parar o Tempo/.test(v[0]), 'a busca acha pela descrição também');
  chk(await ev(() => document.activeElement && document.activeElement.dataset.hfq === '1'), 'o foco continua na busca');
  await page.locator('.pb [data-hflimpa]').click(); await w(150);
  chk((await vis()).length === 2, 'Limpar volta à aba de antes');
  await page.locator('.pb [data-hfq]').fill('gelo'); await w(150);
  v = await vis(); chk(v.length === 1 && /Lança/.test(v[0]), 'a busca acha a de outra aba (Outras)');
  await page.locator('.pb [data-hflimpa]').click(); await w(150);
  await page.locator('.pb [data-hfmais]').click(); await w(150);
  chk(await page.locator('.pb .hf-l2:not([hidden])').count() === 1, 'Filtros abre os quatro filtros');
  await page.selectOption('.pb [data-hfs="tp"]', 'Reativo'); await w(150);
  v = await vis(); chk(v.length === 1 && /Contra-ataque/.test(v[0]), 'Tipo: Reação ' + JSON.stringify(v));
  await page.selectOption('.pb [data-hfs="tp"]', ''); await page.selectOption('.pb [data-hfs="el"]', 'GELO'); await w(150);
  v = await vis(); chk(v.length === 1 && /Lança de Gelo/.test(v[0]), 'Elemento: Gelo');
  await page.selectOption('.pb [data-hfs="el"]', ''); await page.selectOption('.pb [data-hfs="g"]', 'Tempo'); await w(150);
  v = await vis(); chk(v.length === 1 && /Parar o Tempo/.test(v[0]), 'Efeito especial: Tempo');
  await page.selectOption('.pb [data-hfs="g"]', ''); await page.selectOption('.pb [data-hfs="o"]', 'raca'); await w(150);
  v = await vis(); chk(v.length === 1 && /Lança/.test(v[0]), 'Origem: Raça');
  await page.selectOption('.pb [data-hfs="o"]', ''); await w(150);
  // favoritar: a estrela não usa a habilidade
  const mana0 = await ev(() => window.__m);
  await page.locator('.pb [data-hfq]').fill('lança'); await w(150);
  await page.locator('.pb-hab', { hasText: 'Lança de Gelo' }).locator('[data-hfav]').click(); await w(200);
  await page.locator('.pb [data-hfq]').fill(''); await w(150);
  chk(await ev(() => JSON.parse(localStorage.getItem('tinycats:habFav') || '[]').includes('b3')), 'a estrela guarda a favorita');
  chk(await ev(() => window.__m) === mana0 && await page.locator('.modal').count() === 0, 'clicar na estrela não usa a habilidade');
  await page.locator('.pb [data-hfsofav]').click(); await w(150);
  v = await vis(); chk(v.length === 1 && /Lança/.test(v[0]), 'Só favoritas: a Lança de Gelo');
  // redesenhar o painel mantém o filtro
  await ev(() => __tc.PainelBarras.render()); await w(200);
  chk((await vis()).length === 1, 'o filtro fica depois de redesenhar');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
