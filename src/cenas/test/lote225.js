// (lote 225) A habilidade do editor age no mapa: o que ela faz vem nela mesma (h.sp), sem o gerador das árvores.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const a = newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain' }), b = newToken(sc, 11 * sc.cell, 6 * sc.cell, { name: 'Bandido' });
    b.bars[0] = Object.assign({}, b.bars[0], { n: 'Vida', v: 30, m: 30, on: true });
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); });
    return { a: a.id, b: b.id };
  });
  const usar = (sp, nome) => ev(([ids, sp, nome]) => {
    const { Store, HabAcao } = __tc, tok = Store.get('tokens', ids.a);
    window.__feito = 0;
    return HabAcao.comecar({}, tok, { v: 1e9 }, { id: 'ed:x', nome, sp, custo: 0, desc: nome }, () => { window.__feito++; });
  }, [ids, sp, nome]);
  const centro = id => ev(id => { const { Store } = __tc, sc = Store.scene(), t = Store.get('tokens', id); return { x: t.x + t.size * sc.cell / 2, y: t.y + t.size * sc.cell / 2 }; }, id);
  chk(await ev(() => !!(window.TC && window.TC.habilidades && window.TC.habilidades.efetiva)), 'o TC.habilidades está nas Cenas');
  // 1. um lugar, com zona de fogo
  chk(await usar({ m: 'ponto', al: 8, f: 'circ', r: 1, q: 'i', z: { fx: 'fogo', t: 2 } }, 'Chão em Chamas'), 'a habilidade do editor tem regra (o sp dela)');
  chk(await ev(() => __tc.HabAcao.ativa()) && await ev(() => window.__feito) === 0, 'mira ligada; nada gasto ainda');
  const pa = await centro(ids.a);
  await ev(p => __tc.HabAcao.clique({ x: p.x + 80, y: p.y }), pa); await w(250);
  chk(await ev(() => __tc.Store.scene().effects.some(e => e.fx === 'fogo' && e.dur === 2)) && await ev(() => window.__feito) === 1, 'o fogo no chão por 2 turnos, e o uso contou');
  // 2. um alvo, com Caído e teste de Vigor: a janela Resolver
  await usar({ m: 'alvo', al: 6, c: [['caido', 1, 'vigor', 'a']], d: 2 }, 'Rasteira');
  const pb = await centro(ids.b);
  await ev(p => __tc.HabAcao.clique(p), pb); await w(250);
  const tx = page.locator('.ha-janela');
  chk(await tx.count() === 1 && /Teste de Vigor/.test(await tx.innerText()) && /Dano tier II/.test(await tx.innerText()), 'a janela Resolver: o teste de Vigor e o Dano tier II');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l225-resolver.png' });
  // (lote 226) a classe nova da Oficina: um painel simples, com a barra e os botões "como enche"
  const g = await ev(() => { const PB = window.TC.painelBarras, id = PB.barraDaArvore({ id: 'aPist', nome: 'Pistoleiro', categoria: 'raca', barraDef: { simples: true, nome: 'Pólvora', max: 12, inicio: 3, teto: '4', ganhos: [{ t: 'acertou um tiro', v: 2 }] } });
    const d = PB.BARRA[id]; return d && [id, d.barra, d.max, d.inicio, d.teto, d.ganhos.map(x => x.c + ':' + x.v).join()].join('|'); });
  chk(g === 'gen_aPist|Pólvora|12|3|4|acertou um tiro:2', '(lote 226) a raça nova tem o painel simples (lote 238: a classe usa a Mana): ' + g);
  chk(await ev(() => window.TC.painelBarras.barraDaArvore({ id: 'aGun', nome: 'Gunner', categoria: 'classe', barraDef: { simples: true, nome: 'Pólvora', max: 12 } })) === 'mana', '(lote 238) a classe nova, mesmo com painel simples, usa a Mana');
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
