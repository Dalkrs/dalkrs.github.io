// Fichas, lote 231 (sem mesa): os treinos e os prêmios novos dos livros.
//   · a aba "Livros e treinos": duas partes, cada uma com o seu "+ Dar"; a estante com duas prateleiras;
//   · o treino: igual ao livro (o dado, a barra, as metas), com "Treinar"; dá ponto de atributo (soma nas contas),
//     desvantagem e vício da biblioteca; a meta "Lugar no mapa" só no livro, "Ponto de atributo" só no treino;
//   · a habilidade da biblioteca é obrigatória na meta "Habilidade".
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const j = JSON.stringify;
const cfg = R.cfgPadrao();
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3 });
const estado = JSON.stringify({ v: 1, cfg, bib: null, personagens: [dain], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const { page: P } = await t.device({ name: 'fichas-l231', w: 1366, h: 768, seed: {
    urgm_calc_atributos_v1: estado,
    'tc:desvBib': JSON.stringify([{ id: 'dm_manco', n: 'Manco', d: 'Anda devagar.' }]),
    'tc:vicBib': JSON.stringify([{ id: 'vm_cach', n: 'Fumo de cachimbo', d: 'Precisa fumar.' }]),
  } });
  const w = ms => P.waitForTimeout(ms), S0 = fn => P.evaluate(fn);
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const agi = () => S0(() => { const pc = S.personagens[0]; const r = TC.rules.calcular(pc, S.cfg, { arvore: TC.rules.bonusDaArvore(pc.skills, S.bib) }); return { AGI: r.tot.AGI, ESQ: (r.der || {}).ESQ }; });
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await P.locator('#ficha [data-abaficha="leitura"]').click(); await w(300);

  await passo('a aba', async () => {
    const tx = await P.locator('#painelLeitura').innerText();
    ok(/Livros e treinos/.test(tx) && /Nenhum livro/.test(tx) && /Nenhum treino/.test(tx), 'a aba com as duas partes');
    ok(await P.locator('[data-lvdar="livro"]').count() === 1 && await P.locator('[data-lvdar="treino"]').count() === 1, '"+ Dar livro" e "+ Dar treino"');
  });

  const ag0 = await agi();
  await passo('o treino novo', async () => {
    await P.locator('[data-lvdar="treino"]').click(); await w(300);          // (estante vazia: abre o "Novo treino")
    ok(/Novo treino/.test(await P.locator('.itjanela').innerText()) && /Dado de cada treino/.test(await P.locator('.itjanela').innerText()), 'abre o "Novo treino"');
    await P.locator('[data-lvn]').fill('Corrida na areia'); await P.locator('[data-lvt]').fill('100');
    for (let i = 0; i < 3; i++) { await P.locator('[data-lvmmais]').click(); await w(80); }
    const L = P.locator('[data-lvm]');
    const tipos = await L.nth(0).locator('[data-lvmtipo] option').evaluateAll(o => o.map(x => x.value));
    ok(j(tipos) === j(['hab', 'aptidao', 'desv', 'vicio', 'conhecimento', 'atrib']) && await L.nth(0).locator('[data-lvmtipo]').inputValue() === 'atrib', 'o treino: Ponto de atributo (e já começa nele), sem Lugar no mapa');
    await L.nth(0).locator('[data-lvmem]').fill('30'); await L.nth(0).locator('[data-lvmch]').selectOption('AGI'); await L.nth(0).locator('[data-lvmv]').fill('2');
    await L.nth(1).locator('[data-lvmem]').fill('60'); await L.nth(1).locator('[data-lvmtipo]').selectOption('desv'); await w(80);
    await L.nth(1).locator('[data-lvmref]').selectOption('dm_manco'); await w(50);
    ok(await L.nth(1).locator('[data-lvmnome]').inputValue() === 'Manco', 'escolher a desvantagem da biblioteca enche o nome');
    await L.nth(2).locator('[data-lvmem]').fill('100'); await L.nth(2).locator('[data-lvmtipo]').selectOption('hab'); await w(80);
    ok(/biblioteca de habilidades está vazia/.test(await L.nth(2).innerText()), 'Habilidade sem biblioteca: o aviso para criar em Preparar → Habilidades');
    await P.locator('[data-lvok]').click(); await w(200);
    ok(/precisa da habilidade da biblioteca/.test(await P.locator('[data-lverro]').innerText()), 'e não salva sem escolher a habilidade');
    await L.nth(2).locator('[data-lvmtipo]').selectOption('vicio'); await w(80); await L.nth(2).locator('[data-lvmref]').selectOption('vm_cach');
    await foto('l231-editor-treino');
    await P.locator('[data-lvok]').click(); await w(400);
    const b = await S0(() => JSON.parse(localStorage.getItem('tc:leituraBib') || '[]'));
    ok(b.length === 1 && b[0].k === 'treino' && j(b[0].metas.map(m => [m.em, m.tipo, m.ch || m.ref])) === j([[30, 'atrib', 'AGI'], [60, 'desv', 'dm_manco'], [100, 'vicio', 'vm_cach']]), 'o treino na estante: ' + j(b));
    const l = await S0(() => S.personagens[0].leitura);
    ok(l && l.length === 1 && l[0].k === 'treino' && l[0].pts === 0, 'e já entra na ficha do Dain (0 de 100)');
    ok(/Treinar · 1d100/.test(await P.locator('#painelLeitura [data-lvparte="treino"] [data-lvler]').innerText()), 'o cartão: "Treinar · 1d100", na parte dos treinos');
  });

  await passo('os prêmios do treino', async () => {
    const pts = async v => { const i = P.locator('#painelLeitura [data-lvpts]').first(); await i.fill(String(v)); await i.press('Enter'); await w(400); };
    await pts(40);
    const a1 = await agi();
    ok(a1.AGI === ag0.AGI + 2 && j(await S0(() => S.personagens[0].skills.ganhos ? Object.values(S.personagens[0].skills.ganhos) : null)) === j([{ k: 'AGI', v: 2, n: 'Corrida na areia' }]), 'aos 40: +2 em Agilidade, que soma nas contas (' + ag0.AGI + ' → ' + a1.AGI + ')');
    ok(/Ponto de atributo\s*\+2 em Agilidade/.test(await P.locator('#painelLeitura').innerText()), 'o cartão mostra "+2 em Agilidade"');
    await pts(100);
    const s = await S0(() => ({ d: FichasDesv.listaDe(S.personagens[0]).map(x => x.n), v: FichasVic.listaDe(S.personagens[0]).map(x => x.n + ':' + x.nec) }));
    ok(j(s.d) === j(['Manco']) && j(s.v) === j(['Fumo de cachimbo:0']), 'aos 100: a desvantagem e o vício (necessidade 0) — ' + j(s));
    ok(/treinado até o fim/.test(await P.locator('#painelLeitura').innerText()), '"treinado até o fim"');
    await foto('l231-treino');
    await pts(10);
    const s2 = await S0(() => ({ d: FichasDesv.listaDe(S.personagens[0]).length, v: FichasVic.listaDe(S.personagens[0]).length, g: S.personagens[0].skills.ganhos || null }));
    ok(s2.d === 0 && s2.v === 0 && s2.g === null && (await agi()).AGI === ag0.AGI, 'voltou para 10: tudo sai (e a Agilidade volta)');
  });

  await passo('o livro: Lugar no mapa', async () => {
    await P.locator('[data-lvestante]').click(); await w(250);
    ok(await P.locator('.itjanela .lvprat').count() === 2, 'a estante com as prateleiras Livros e Treinos');
    await P.locator('[data-lvestnovo="livro"]').click(); await w(250);
    await P.locator('[data-lvmmais]').click(); await w(80);
    const tipos = await P.locator('[data-lvm] [data-lvmtipo] option').evaluateAll(o => o.map(x => x.value));
    ok(tipos.includes('local') && !tipos.includes('atrib') && !tipos.includes('skill'), 'o livro: Lugar no mapa, sem Ponto de atributo (e sem a skill antiga)');
    await P.locator('[data-lvm] [data-lvmtipo]').selectOption('local'); await w(80);
    ok(/Nenhum lugar escondido/.test(await P.locator('[data-lvm]').innerText()), 'fora de uma mesa: sem lugares escondidos, o aviso');
    await P.locator('.itjanela [data-jcancela]').click(); await w(150);
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
