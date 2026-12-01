// Fichas, lote 224 (sem mesa): o editor de habilidades.
//   · as contas (tc/habilidades.js): o grau pelos pontos de uso, o que melhora, o Overdrive, o bônus, o resumo;
//   · o editor: o básico, o custo, a mira e a área (o desenho de hexágonos), os efeitos, os graus e o Overdrive; a prévia;
//   · a ficha: o cartão com o grau, a barra de uso, o bônus à mão (+12 → Avançado), o Overdrive no Supremo;
//   · a biblioteca: a habilidade do mestre entra nela; a de um jogador entra sozinha (etiqueta Jogador); os filtros;
//     "Disponíveis da raça e da classe"; as escritas à mão de antes continuam.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const Hb = require('../../tc/habilidades.js');
const j = JSON.stringify;
const cfg = R.cfgPadrao();

/* ---------------- as contas ---------------- */
{ const h = Hb.norm({ nome: 'Bola de Fogo', custo: { b: 'Preparo', v: 4 }, sp: { m: 'ponto', al: 8, f: 'circ', r: 2, q: 'i', d: 2, c: [['fogo', 2, 'vigor', 'a']], z: { fx: 'fogo', t: 2 } },
    graus: [{ pts: 5, mais: { d: 1 } }, { pts: 15, mais: { r: 1 } }, {}, { pts: 60, mais: { custo: 2 } }], od: { txt: 'Meteoro', max: 5, uso: 1, longo: 2, mais: { d: 2, r: 2 } } });
  ok(j(h.graus.map(g => g.pts)) === j([5, 15, 50, 60]), 'os graus: os pontos sobem sempre (o vazio pega 50)');
  ok(Hb.grauDe(h, 4) === 0 && Hb.grauDe(h, 5) === 1 && Hb.grauDe(h, 60) === 4, 'o grau pelos pontos de uso');
  const e4 = Hb.efetiva(h, 4), od = Hb.efetiva(h, 4, true);
  ok(e4.custo.v === 2 && e4.sp.d === 3 && e4.sp.r === 3 && od.sp.d === 5 && od.sp.r === 5, 'no Supremo: custo 2, Dano III, área 3; o Overdrive: Dano V, área 5');
  let p = Hb.usar(h, { u: 59, o: 0 });
  ok(p.u === 60 && p.subiu === 'Supremo' && p.o === 1, 'o uso que chega ao Supremo avisa e já enche o Overdrive');
  p = Hb.descanso(h, p, 'longo'); ok(p.o === 3, 'o descanso longo enche');
  ok(Hb.odCheio(h, { u: 60, o: 5 }) && Hb.usar(h, { u: 60, o: 5 }, true).o === 0, 'cheio: o uso do Overdrive zera a barra');
  ok(Hb.bonus(h, { u: 3, o: 0 }, 12).u === 15 && Hb.bonus(h, { u: 3, o: 0 }, -9).u === 0, 'o bônus à mão (+12, e nunca abaixo de 0)');
  ok(j(Hb.efeitos(h)) === j(['dano', 'condicao', 'zona']), 'os efeitos para o filtro');
  const velha = Hb.norm({ id: 'x', nome: 'Velha', desc: 'a', tipo: 'Passivo' });
  ok(velha.nome === 'Velha' && velha.tipo === 'Passivo' && velha.cat === 'especial' && !velha.sp, 'a escrita à mão de antes passa sem perder nada');
}

/* ---------------- a página ---------------- */
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3,
  recursos: [{ id: 'r1', nome: 'Postura', fml: '20' }], skills: { arvores: ['arv_sam'], pontos: {}, alocados: {} },
  habilidades: [{ id: 'hv', nome: 'Olho de Águia', desc: 'Vê longe.', tipo: 'Passivo' }, { id: 'hj', nome: 'Truque Sujo', desc: 'Areia nos olhos.', tipo: 'Ativo', autor: 'jogador', sp: { m: 'alvo', al: 1, c: [['cego', 1, 'DES', 'a']] } }] });
const bib = { nome: 'x', pools: [], arvores: [{ id: 'arv_sam', nome: 'Samurai', categoria: 'classe', nodes: [{ id: 'n_sam_x', nome: 'Corte Cruzado', tipo: 'ativa', desc: 'Ramo do Vento\nDois cortes em X.', graus: [{ texto: 'Um alvo colado: Dano tier II.', uso: [{ b: 'Postura', v: '-3' }] }, { texto: 'Dano tier III.', uso: [{ b: 'Postura', v: '-3' }] }] }], barraDef: { nome: 'Postura', max: 20, inicio: 4 } }, { id: 'arv_hum', nome: 'Humano', categoria: 'raca', nodes: [] }] };
const estado = JSON.stringify({ v: 1, cfg, bib, personagens: [dain], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-l224', w: 1366, h: 900, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const S0 = f => P.evaluate(f);
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await S0(b => { if (!S.bib || !(S.bib.arvores || []).length) { S.bib = b; render(); } }, bib); await w(300);
  await P.locator('#ficha [data-abaficha="habs"]').click(); await w(300);

  await passo('as de antes e a do jogador', async () => {
    ok(j(await P.locator('#painelHabs .hb-topo > b').allInnerTexts()) === j(['Olho de Águia', 'Truque Sujo']), 'as habilidades de antes aparecem como cartões');
    const b = await S0(() => FichasHabs.bibDe());
    const mj = await S0(() => (S.personagens[0].habilidades.find(h => h.id === 'hj') || {}).m);
    ok(b.length === 1 && b[0].nome === 'Truque Sujo' && b[0].autor === 'jogador' && mj === b[0].id, 'a do jogador entrou sozinha na biblioteca (ligada à ficha)');
  });

  await passo('o editor', async () => {
    await P.locator('[data-hbnova]').click(); await w(300);
    const m = P.locator('.itjanela');
    await m.locator('[data-hn]').fill('Corte do Vento');
    await m.locator('[data-hcat]').selectOption('classe'); await m.locator('[data-hvin]').selectOption('Samurai');
    await m.locator('[data-hcb]').fill('Postura'); await m.locator('[data-hcv]').fill('3');
    await m.locator('[data-sm]').selectOption('alvo'); await m.locator('[data-sal]').fill('4');
    await m.locator('[data-sf]').selectOption('cone'); await m.locator('[data-sr]').fill('3');
    await m.locator('[data-sd]').selectOption('2');
    await m.locator('[data-cmais]').click(); await m.locator('[data-ccond]').selectOption('caido'); await m.locator('[data-cteste]').selectOption('vigor');
    await m.locator('[data-si]').selectOption('tok'); await m.locator('[data-sin]').fill('Redemoinho'); await m.locator('[data-sinn]').fill('2');
    await m.locator('[data-g="1"] [data-gpts]').fill('10'); await m.locator('[data-g="1"] [data-gtxt]').fill('O corte chega mais longe'); await m.locator('[data-g="1"] [data-gal]').fill('2');
    await m.locator('[data-otxt]').fill('Tufão: o cone vira um círculo enorme'); await m.locator('[data-omax]').fill('4'); await m.locator('[data-or]').fill('3');
    await w(200);
    const prev = await m.locator('[data-prev]').innerText();
    ok(/3 de Postura/.test(prev) && /Cone de 3/.test(prev) && /Dano tier II/.test(prev) && /Caído/.test(prev) && /2× Redemoinho/.test(prev), 'a prévia junta tudo: ' + prev);
    ok(await m.locator('.hb-hex polygon').count() > 50 && await m.locator('.hb-hex polygon[fill^="rgba(230,171,79,.75"]').count() > 3, 'o desenho de hexágonos mostra a área');
    await foto('l224-editor');
    await m.locator('[data-hok]').click(); await w(400);
    const h = await S0(() => S.personagens[0].habilidades.find(x => x.nome === 'Corte do Vento'));
    ok(h && h.cat === 'classe' && h.vin === 'Samurai' && h.autor === 'mestre' && h.custo.v === 3 && h.sp.f === 'cone' && h.sp.inv.n === 2 && h.graus[0].mais.al === 2 && h.od.max === 4 && h.m, 'grava tudo na ficha, com a etiqueta de mestre e ligada à biblioteca');
    ok((await S0(() => FichasHabs.bibDe())).some(x => x.nome === 'Corte do Vento'), 'e entra na biblioteca');
  });

  await passo('o cartão, o bônus e o Overdrive', async () => {
    const card = P.locator('.hb-card', { hasText: 'Corte do Vento' });
    ok(/Básico/.test(await card.locator('.hb-grau').innerText()) && /0 de 10 para Avançado/.test(await card.innerText()), 'o cartão: Básico, 0 de 10 para Avançado');
    await card.locator('[data-hbbonus]').fill('+12'); await card.locator('[data-hbbonus]').press('Enter'); await w(400);
    ok(/Avançado/.test(await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('.hb-grau').innerText()) && /O corte chega mais longe/.test(await P.locator('.hb-card', { hasText: 'Corte do Vento' }).innerText()), '+12: Avançado, com o texto do grau');
    ok(/até 6/.test(await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('.hb-rs').innerText()), 'e o alcance já conta o grau (4 + 2)');
    await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('[data-hbbonus]').fill('+200'); await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('[data-hbbonus]').press('Enter'); await w(400);
    ok(/Supremo/.test(await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('.hb-grau').innerText()) && await P.locator('.hb-card', { hasText: 'Corte do Vento' }).locator('.hb-od').isVisible(), 'no Supremo aparece a barra do Overdrive');
    await foto('l224-cartao');
  });

  await passo('a biblioteca', async () => {
    await P.locator('[data-hbbib]').click(); await w(300);
    const m = P.locator('.itjanela');
    ok(await m.locator('.hb-bl').count() === 2 && await m.locator('.hb-bl .hb-jogador').count() === 1 && await m.locator('.hb-bl .hb-mestre').count() === 1, 'as duas, com as etiquetas Mestre e Jogador');
    await m.locator('[data-fef]').selectOption('dano'); await w(150);
    ok(await m.locator('.hb-bl').count() === 1, 'o filtro de efeito (dano)');
    await m.locator('[data-fef]').selectOption(''); await m.locator('[data-fvin]').selectOption('Samurai'); await w(150);
    ok(j(await m.locator('.hb-bl b').allInnerTexts()) === j(['Corte do Vento']), 'o filtro da classe');
    await m.locator('[data-fvin]').selectOption(''); await m.locator('[data-fau]').selectOption('jogador'); await w(150);
    ok(j(await m.locator('.hb-bl b').allInnerTexts()) === j(['Truque Sujo']), 'o filtro de autor');
    await foto('l224-biblioteca');
    await m.locator('[data-jcancela]').last().click(); await w(200);
  });

  await passo('disponíveis da classe', async () => {
    await S0(() => { const H = TC.habilidades, b = FichasHabs.bibDe(); b.push(H.molde({ id: 'hm_x', nome: 'Postura do Trovão', cat: 'classe', vin: 'Samurai', autor: 'mestre' })); S.segredos = S.segredos || {}; localStorage.setItem('tc:habBib', JSON.stringify(b)); render(); });
    await w(300);
    ok(/Disponíveis de Samurai/.test(await P.locator('.hb-disp').innerText()) && await P.locator('[data-hbdar="hm_x"]').count() === 1, 'a da classe Samurai aparece para dar');
    await P.locator('[data-hbdar="hm_x"]').click(); await w(300);
    ok((await P.locator('#painelHabs .hb-topo > b').allInnerTexts()).includes('Postura do Trovão') && await P.locator('[data-hbdar="hm_x"]').count() === 0, 'dar: entra na ficha e sai das disponíveis');
  });

  await passo('(lote 226) a Oficina: copiar da árvore', async () => {
    await P.locator('[data-hbnova]').click(); await w(300);
    const m = P.locator('.itjanela');
    await m.locator('[data-hcopiar]').click(); await w(150);
    await m.locator('[data-ca]').selectOption('arv_sam'); await m.locator('[data-cn]').selectOption('n_sam_x'); await m.locator('[data-cok]').click(); await w(300);
    const m2 = P.locator('.itjanela');
    ok(await m2.locator('[data-hn]').inputValue() === 'Corte Cruzado' && await m2.locator('[data-hcb]').inputValue() === 'Postura' && await m2.locator('[data-hcv]').inputValue() === '3', 'copiar: o nome e o custo (3 de Postura) vêm da árvore');
    ok(await m2.locator('[data-hcat]').inputValue() === 'classe' && await m2.locator('[data-hvin]').inputValue() === 'Samurai' && /Dano tier II/.test(await m2.locator('[data-hd]').inputValue()) && await m2.locator('[data-g="1"] [data-gtxt]').inputValue() === 'Dano tier III.', 'a classe, o texto e o grau 2 da árvore');
    await m2.locator('[data-jcancela]').click(); await w(200);
  });

  await passo('(lote 226) a Oficina: raças e classes', async () => {
    await P.locator('[data-hbbib]').click(); await w(300);
    const m = P.locator('.itjanela');
    ok(/Oficina de habilidades/.test(await m.innerText()), 'a janela se chama Oficina de habilidades');
    await m.locator('[data-oaba="rc"]').click(); await w(200);
    ok(j(await m.locator('[data-opainel="rc"] .hb-bl b').allInnerTexts()) === j(['Samurai', 'Humano']), 'as classes e as raças: ' + j(await m.locator('[data-opainel="rc"] .hb-bl b').allInnerTexts()));
    await m.locator('[data-rcnova="classe"]').click(); await w(150);
    await m.locator('[data-rn]').fill('Pistoleiro'); await m.locator('[data-rb]').fill('Pólvora'); await m.locator('[data-rmax]').fill('12'); await m.locator('[data-rini]').fill('3');
    await m.locator('[data-rgt]').first().fill('acertou um tiro'); await m.locator('[data-rgv]').first().fill('2');
    await foto('l226-classe-nova');
    await m.locator('[data-rok]').click(); await w(300);
    const a = await S0(() => S.bib.arvores.find(x => x.nome === 'Pistoleiro'));
    ok(a && a.categoria === 'classe' && a.barraDef.simples && a.barraDef.nome === 'Pólvora' && a.barraDef.max === 12 && a.barraDef.ganhos[0].v === 2, 'a classe nova entra na biblioteca de árvores, com a barra simples');
    ok((await m.locator('[data-opainel="rc"] .hb-bl b').allInnerTexts()).includes('Pistoleiro'), 'e aparece na lista');
    const pb = await S0(() => { const d = TC.barras.defDaArvore(S.bib.arvores.find(x => x.nome === 'Pistoleiro')); return d && d.nome + '|' + d.max + '|' + d.inicio; });
    ok(pb === 'Pólvora|12|3', 'a barra que ela cria na ficha: ' + pb);
    await m.locator('[data-jcancela]').last().click(); await w(200);
  });

  await passo('(lote 225) sem as habilidades das árvores', async () => {
    const { page: Q } = await t.device({ name: 'fichas-l225', w: 1300, h: 850, seed: { urgm_calc_atributos_v1: estado, 'tinycats:skills-de-arvore': '0' } });
    await Q.goto(t.base + 'fichas/', { waitUntil: 'load' }); await Q.waitForTimeout(1200);
    await Q.locator('#ficha [data-abaficha="skills"]').click(); await Q.waitForTimeout(300);
    const tx = await Q.locator('#painelSkills').innerText();
    ok(/As habilidades agora nascem no editor/.test(tx) && /Árvores equipadas/.test(tx) && !/Distribuir pontos/.test(tx) && !/Aprendidas/.test(tx), 'a aba Skills: só a raça e a classe (Árvores equipadas), sem as aprendidas e sem distribuir pontos');
    ok(await Q.evaluate(() => FichasQuadros.pontosParados(S.personagens[0]).length) === 0, 'e sem pontos de árvore parados nos lembretes');
    ok(await Q.evaluate(() => Object.keys(TC.rules.bonusDaArvore({ arvores: ['arv_sam'], alocados: { n_sam_x: 1 } }, S.bib)).length) === 0, '(lote 226) os nós das árvores não somam mais nos números');
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
