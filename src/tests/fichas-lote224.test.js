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
  { const x = Hb.norm({ nome: 'z', sp: { m: 'ponto', al: 5, f: 'cone', r: 3, q: 't', d: 2 }, graus: [{}, {}, {}, {}], od: { sp: { f: 'circ', q: 'i', r: 4 } } });
    const o = Hb.efetiva(x, 4, true).sp, n = Hb.efetiva(x, 4).sp;
    ok(o.f === 'circ' && o.q === 'i' && o.r === 4 && o.al === 5 && n.f === 'cone' && n.q === 't', '(lote 229) o Overdrive muda a natureza (cone de todos → círculo de inimigos); fora dele, igual');
    const y = Hb.norm({ nome: 'y', sp: { m: 'alvo', al: 3, d: 1 }, od: { sp: { m: 'volta', r: 2 } } }), oy = Hb.efetiva(y, 4, true).sp;
    ok(oy.m === 'volta' && oy.r === 2 && oy.q === 'i' && oy.al === undefined, '(lote 229) e arruma o resto (um alvo → em volta, sem alcance)'); }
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

  await passo('o editor (lote 228: em passo a passo)', async () => {
    await P.locator('[data-hbnova]').click(); await w(300);
    const m = P.locator('.itjanela');
    const vai = async () => { await m.locator('[data-wzvai]').click(); await w(120); };
    const clic = async (sel, n) => { for (let i = 0; i < (n || 1); i++) await m.locator(sel).first().click(); await w(60); };
    ok(await m.locator('.wz-p').count() === 7 && /1\s*Nome/.test(await m.locator('.wz-p.on').innerText()), 'sete passos; começa no Nome');
    await vai(); ok(/escreva o nome/i.test(await m.locator('[data-herro]').innerText()), 'sem nome, não segue');
    await m.locator('[data-wzt="nome"]').fill('Corte do Vento'); await m.locator('[data-wzt="nome"]').press('Enter'); await w(120);
    ok(/De quem é/.test(await m.locator('.wz-p.on').innerText()), 'Enter no nome leva ao passo 2');
    await clic('[data-wz="cat"][data-v="classe"]'); await clic('[data-wz="vin"][data-v="Samurai"]'); await vai();
    await clic('[data-wz="ef"][data-v="dano"]'); await clic('[data-tier="d"][data-v="2"]');
    await clic('[data-wz="ef"][data-v="cond"]'); await clic('[data-wz="cond"][data-v="caido"]');
    await clic('[data-ci="0"] .wz-det summary'); await m.locator('[data-ce="0"]').selectOption('vigor');
    ok(/fraco/.test(await m.locator('[data-tier="d"][data-v="1"]').innerText()) && /devastador/.test(await m.locator('[data-tier="d"][data-v="5"]').innerText()), '(lote 230) os tiers com nome (I fraco … V devastador)');
    await clic('[data-wz="ef"][data-v="inv"]'); await m.locator('[data-wzt="invnome"]').fill('Redemoinho'); await clic('[data-num="invn"][data-d="1"]');
    await foto('l228-passo-faz');
    await vai();
    ok(await m.locator('[data-wz="mira"][data-v="alvo"].on').count() === 1, '(lote 230) com Dano, “Onde pega” já começa em Um alvo');
    await clic('[data-wz="mira"][data-v="alvo"]'); await clic('[data-num="al"][data-d="-1"]', 2);
    await clic('[data-wz="forma"][data-v="cone"]'); await clic('[data-num="r"][data-d="1"]', 2);
    ok(await m.locator('.wz-lado .hb-hex polygon[fill="rgba(224,85,85,.85)"]').count() > 3, 'o desenho: a área que pega inimigos fica vermelha');
    await clic('[data-wz="quem"][data-v="a"]');
    ok(await m.locator('.wz-lado .hb-hex polygon[fill="rgba(79,143,230,.85)"]').count() > 3, 'e azul quando pega aliados');
    await clic('[data-wz="quem"][data-v="i"]');
    await foto('l228-passo-onde');
    await vai();
    await clic('[data-wz="cb"][data-v="Postura"]'); await clic('[data-num="cv"][data-d="1"]', 2); await vai();
    ok(await m.locator('[data-gabre]').count() === 1 && await m.locator('.wz-grau.trancado').count() === 3, 'os graus: só o Avançado para liberar; os outros trancados');
    await clic('[data-gabre="0"]'); await m.locator('[data-gtxt="0"]').fill('O corte chega mais longe'); await clic('[data-gi="0"] .wz-det summary'); await clic('[data-num="g0al"][data-d="1"]', 2);
    await clic('[data-gabre="1"]'); await clic('[data-gabre="2"]');
    ok(await m.locator('[data-odabre]').count() === 0, 'o Overdrive só aparece depois do Supremo');
    await clic('[data-gabre="3"]'); await clic('[data-odabre]');
    await m.locator('[data-wzt="odtxt"]').fill('Tufão: o cone vira um círculo enorme'); await clic('[data-num="odmax"][data-d="-1"]', 6); await clic('.wz-grau.od .wz-det summary'); await clic('[data-num="or"][data-d="1"]', 3);
    // (lote 229) o Overdrive muda a natureza: o cone vira círculo e pega os aliados
    await clic('.wz-grau.od .wz-det:has(.wz-odsp) summary'); await clic('[data-wz="odf"][data-v="circ"]'); await clic('[data-wz="odq"][data-v="a"]');
    ok(await m.locator('.wz-lado .hb-hex').count() === 2 && await m.locator('.wz-lado .hb-hex').nth(1).locator('polygon[fill="rgba(79,143,230,.85)"]').count() > 3, '(lote 229) o Overdrive com outra natureza ganha um segundo desenho (círculo azul)');
    await foto('l228-passo-graus');
    const prev = await m.locator('[data-wzprev]').innerText();
    ok(/3 de Postura/.test(prev) && /Cone de 3/.test(prev) && /Dano tier II/.test(prev) && /Caído/.test(prev) && /2× Redemoinho/.test(prev), 'o cartão ao lado junta tudo: ' + prev);
    await vai(); await foto('l228-passo-pronto');
    ok(await m.locator('.wz-gl li').count() >= 2 && /O corte chega mais longe/.test(await m.locator('.wz-gl').innerText()) && /Overdrive/.test(await m.locator('.wz-gl').innerText()), '(lote 230) o Pronto mostra os graus e o Overdrive');
    ok(await m.locator('.wz-avisos').count() === 0, '(lote 230) nada errado, nenhum aviso');
    ok(/Criar a habilidade/.test(await m.locator('[data-wzvai]').innerText()), 'no fim: Criar a habilidade');
    await vai(); await w(300);
    const h = await S0(() => S.personagens[0].habilidades.find(x => x.nome === 'Corte do Vento'));
    ok(h && h.cat === 'classe' && h.vin === 'Samurai' && h.autor === 'mestre' && h.custo.v === 3 && h.sp.f === 'cone' && h.sp.al === 4 && h.sp.inv.n === 2 && h.graus[0].mais.al === 2 && h.od.max === 4 && h.od.mais.r === 3 && h.od.sp && h.od.sp.f === 'circ' && h.od.sp.q === 'a' && h.m, 'grava tudo na ficha, com a etiqueta de mestre e ligada à biblioteca');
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
    await m.locator('[data-jcancela]').last().click(); await w(200); if (await P.locator('.jsair').count()) { await P.locator('.jsair [data-js="desc"]').click(); await P.waitForTimeout(150); }   // (lote 241: a pergunta antes de fechar)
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
    ok(await m2.locator('[data-wzt="nome"]').inputValue() === 'Corte Cruzado' && /Dano tier II/.test(await m2.locator('[data-wzt="desc"]').inputValue()), 'copiar: o nome e o texto vêm da árvore');
    await m2.locator('[data-ir="1"]').click(); await w(100);
    ok(await m2.locator('[data-wz="cat"][data-v="classe"].on').count() === 1 && await m2.locator('[data-wz="vin"][data-v="Samurai"].on').count() === 1, 'a classe Samurai');
    await m2.locator('[data-ir="4"]').click(); await w(100);
    ok(await m2.locator('[data-wz="cb"][data-v="Postura"].on').count() === 1 && await m2.locator('[data-numv="cv"]').innerText() === '3', 'o custo (3 de Postura)');
    await m2.locator('[data-ir="5"]').click(); await w(100);
    ok(await m2.locator('[data-gtxt="0"]').inputValue() === 'Dano tier III.', 'e o grau 2 da árvore (já aberto)');
    await m2.locator('[data-jx]').click(); await w(200); if (await P.locator('.jsair').count()) { await P.locator('.jsair [data-js="desc"]').click(); await P.waitForTimeout(150); }   // (lote 241: a pergunta antes de fechar)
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
    ok(pb === 'Mana|20|3', '(lote 238) a classe cria a Mana na ficha (começa onde a classe diz): ' + pb);
    await m.locator('[data-jcancela]').last().click(); await w(200); if (await P.locator('.jsair').count()) { await P.locator('.jsair [data-js="desc"]').click(); await P.waitForTimeout(150); }   // (lote 241: a pergunta antes de fechar)
  });

  await passo('(lote 225) sem as habilidades das árvores', async () => {
    const { page: Q } = await t.device({ name: 'fichas-l225', w: 1300, h: 850, seed: { urgm_calc_atributos_v1: estado, 'tinycats:skills-de-arvore': '0' } });
    await Q.goto(t.base + 'fichas/', { waitUntil: 'load' }); await Q.waitForTimeout(1200);
    await Q.locator('#ficha [data-abaficha="skills"]').click(); await Q.waitForTimeout(300);
    const tx = await Q.locator('#painelSkills').innerText();
    ok(/Raça e classe/.test(tx) && /Samurai/.test(tx) && /Humano/.test(tx) && !/Árvores equipadas/.test(tx) && !/Distribuir pontos/.test(tx) && !/Aprendidas/.test(tx) && !/nódulo/.test(tx), '(lote 228) a aba "Raça e classe": só marcar a raça e a classe, sem árvores, sem aprendidas e sem distribuir pontos');
    ok(await Q.locator('#painelAsc').count() === 0 && /Raça e classe/.test(await Q.locator('#ficha [data-abaficha="skills"]').innerText()), '(lote 228) sem a Ascensão; a aba se chama Raça e classe');
    ok(await Q.evaluate(() => FichasQuadros.pontosParados(S.personagens[0]).length) === 0, 'e sem pontos de árvore parados nos lembretes');
    ok(await Q.evaluate(() => Object.keys(TC.rules.bonusDaArvore({ arvores: ['arv_sam'], alocados: { n_sam_x: 1 } }, S.bib)).length) === 0, '(lote 226) os nós das árvores não somam mais nos números');
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
