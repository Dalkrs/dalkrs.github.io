// Fichas, lote 215 (sem mesa: quem usa a página é o mestre):
//   · a aba Leitura: a estante (o livro novo, com o total, o dado, o bônus, as metas e o esconder), "+ Dar livro",
//     Ler (rola o dado + o bônus e enche a barra), os pontos à mão, o ajuste do personagem (outro dado);
//   · os prêmios entram sozinhos: a skill vira passiva/habilidade (lote 216; na aba Passivas e habilidades), a aptidão entra em Aptidões, o
//     conhecimento fica na aba; a barra voltando para trás da meta tira o prêmio; Desfazer;
//   · mudar o livro na estante muda na ficha (os pontos ficam);
//   · o pet não tem a aba Leitura.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const pc = (id, nome, extra) => Object.assign(R.personagemPadrao(nome), { id, nome, level: 5, recursos: [{ id: 'hp' + id, nome: 'HP', fml: '100' }] }, extra);
const dain = pc('pc_dain', 'Dain', { grupo: 'Heróis' });
const pet = pc('pc_pet', 'Corvo', { petDe: 'pc_dain' });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [dain, pet], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: ['Heróis'] });

(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-l215', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:habBib': JSON.stringify([{ id: 'hm_olho', nome: 'Olho rúnico', tipo: 'Passivo', cat: 'especial', desc: 'Vê runas escondidas.' }]) } });   // (lote 231) a habilidade da biblioteca que o livro dá
  const w = ms => P.waitForTimeout(ms);
  const j = JSON.stringify;
  const S0 = fn => P.evaluate(fn);
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png'), fullPage: true }); } };
  const aba = async k => { await P.locator('#ficha [data-abaficha="' + k + '"]').click(); await w(250); };
  const leitura = () => S0(() => JSON.parse(JSON.stringify(S.personagens[0].leitura || [])));
  const pts = async v => { const i = P.locator('#painelLeitura [data-lvpts]').first(); await i.fill(String(v)); await i.press('Enter'); await w(350); };
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);

  await passo('a aba e a estante', async () => {
    const abas = (await P.locator('#ficha [data-abaficha]').allInnerTexts()).map(x => x.replace(/\d+$/, '').trim());
    ok(abas.includes('Passivas e habilidades') && abas.includes('Livros e treinos'), 'as abas novas: ' + j(abas));
    // (cabem na tela do notebook do Bruno, sem quebrar em duas linhas)
    const linhas = await S0(() => new Set([...document.querySelectorAll('#ficha [data-abaficha]')].map(b => Math.round(b.getBoundingClientRect().top))).size);
    ok(linhas === 1, 'as oito abas numa linha só, em 1366 px');
    await aba('leitura');
    ok(/Nenhum livro/.test(await P.locator('#painelLeitura').innerText()), 'sem livro: o aviso');
    await P.locator('[data-lvestante]').click(); await w(250);
    ok(/Nenhum livro ainda/.test(await P.locator('.itjanela').innerText()) && /Nenhum treino ainda/.test(await P.locator('.itjanela').innerText()), '(lote 231) a estante vazia, com as duas prateleiras');
    await P.locator('[data-lvestnovo="livro"]').click(); await w(250);
    await P.locator('[data-lvn]').fill('Tratado das Runas');
    await P.locator('[data-lvt]').fill('300');
    await P.locator('[data-lvdado]').fill('1d100+5');
    await P.locator('[data-lvok]').click(); await w(200);
    ok(/1d100, d20 ou 2d6/.test(await P.locator('[data-lverro]').innerText()), 'o dado com o bônus junto é recusado, com a explicação');
    await P.locator('[data-lvdado]').fill('d100'); await P.locator('[data-lvfixa]').fill('10');
    for (let i = 0; i < 3; i++) { await P.locator('[data-lvmmais]').click(); await w(80); }
    const linhas2 = P.locator('[data-lvm]');
    ok(await linhas2.count() === 3 && j(await P.locator('[data-lvmem]').evaluateAll(l => l.map(i => +i.value))) === j([75, 150, 225]), '"+ Meta" três vezes: 75, 150, 225 (a cada quarto do total)');
    await linhas2.nth(0).locator('[data-lvmem]').fill('100'); ok(await linhas2.nth(0).locator('[data-lvmtipo]').inputValue() === 'hab', '(lote 231) a meta nova do livro já começa em Habilidade'); await linhas2.nth(0).locator('[data-lvmref]').selectOption('hm_olho');
    await linhas2.nth(1).locator('[data-lvmem]').fill('200'); await linhas2.nth(1).locator('[data-lvmtipo]').selectOption('aptidao'); await linhas2.nth(1).locator('[data-lvmnome]').fill('Ler runas');
    ok(await linhas2.nth(1).locator('[data-lvmuso]').count() === 0, 'a aptidão não tem o tipo (Ativa, Passiva)');
    await linhas2.nth(2).locator('[data-lvmem]').fill('300'); await linhas2.nth(2).locator('[data-lvmtipo]').selectOption('conhecimento'); await linhas2.nth(2).locator('[data-lvmnome]').fill('A queda de Hemvria');
    await P.locator('[data-lvesc]').check();
    await foto('l215-editor');
    await P.locator('[data-lvok]').click(); await w(400);
    const bib = await S0(() => JSON.parse(localStorage.getItem('tc:leituraBib') || '[]'));
    ok(bib.length === 1 && bib[0].dado === '1d100' && bib[0].fixa === 10 && bib[0].esconder && j(bib[0].metas.map(m => [m.em, m.tipo, m.nome])) === j([[100, 'hab', 'Olho rúnico'], [200, 'aptidao', 'Ler runas'], [300, 'conhecimento', 'A queda de Hemvria']]), 'o livro entra na estante (neste navegador): ' + j(bib));
    ok(await P.locator('.itjanela [data-lvestdar]').count() === 1, 'a estante volta, com "Dar a Dain"');
    await P.locator('.itjanela [data-lvestdar]').click(); await w(400);
    const l = await leitura();
    ok(l.length === 1 && l[0].pts === 0 && l[0].total === 300 && l[0].metas.every(m => !m.nome), 'o livro na ficha: 0 de 300; os prêmios escondidos não vão para a ficha: ' + j(l[0].metas));
    ok(/0\s*de 300/.test(await P.locator('.lvpts').innerText()) && /Ler · 1d100\+10/.test(await P.locator('[data-lvler]').innerText()), 'o cartão: 0 de 300 e "Ler · 1d100+10"');
    ok(await P.locator('.lvmetas li .tagseg', { hasText: 'escondido' }).count() === 3, 'quem mestra vê os prêmios, com a marca "escondido"');
  });

  await passo('ler', async () => {
    await P.locator('[data-lvler]').click(); await w(400);
    const l = await leitura(), h = l[0].hist[0];
    ok(l[0].pts >= 11 && l[0].pts <= 110 && h.v === l[0].pts && /^1d100\+10/.test(h.r), 'Ler: rola 1d100+10 e soma na barra (' + l[0].pts + ')');
    ok(await S0(() => /Leitura · Tratado das Runas/.test((S.log[0] || {}).det || '')), 'a rolagem vai para o registro (e, na mesa, para a mesa ao vivo)');
  });

  await passo('os prêmios', async () => {
    await pts(120);
    let s = await S0(() => ({ u: (S.personagens[0].habilidades || []).map(h => h.nome + ':' + h.tipo), l: S.personagens[0].leitura[0] }));
    ok(j(s.u) === j(['Olho rúnico:Passivo']), '(lote 231) aos 120: a habilidade dos 100 vem da biblioteca (com o tipo dela) — ' + j(s.u));
    ok(s.l.metas[0].ok && s.l.metas[0].nome === 'Olho rúnico' && !s.l.metas[1].nome, 'a meta alcançada mostra o prêmio na ficha; a de cima continua escondida');
    ok(/ganhou Habilidade: Olho rúnico/.test(await P.locator('.toast').innerText()), 'o aviso: ganhou Habilidade: Olho rúnico');
    await aba('habs');
    ok(await P.locator('#painelHabs .hb-topo > b').evaluateAll(l => l.map(i => i.textContent).join()) === 'Olho rúnico', 'e aparece na aba Passivas e habilidades');
    await aba('leitura');
    await pts(300);
    s = await S0(() => ({ apt: FichasApt.listaDe(S.personagens[0]).map(a => a.n + ':' + a.nv), l: S.personagens[0].leitura[0] }));
    ok(j(s.apt) === j(['Ler runas:1']) && s.l.metas.every(m => m.ok), 'aos 300: a aptidão entra no nível 1; todas as metas alcançadas — ' + j(s.apt));
    ok(/A queda de Hemvria/.test(await P.locator('.lvcon').innerText()) && /lido até o fim/.test(await P.locator('.lvcard').innerText()) && await P.locator('[data-lvler]').count() === 0, 'o conhecimento aparece em "Conhecimentos"; o livro foi lido até o fim (sem o Ler)');
    await foto('l215-leitura');
    await pts(150);
    s = await S0(() => ({ u: (S.personagens[0].habilidades || []).length, apt: FichasApt.listaDe(S.personagens[0]).length, l: S.personagens[0].leitura[0] }));
    ok(s.u === 1 && s.apt === 0 && !s.l.metas[1].ok && !s.l.metas[1].nome && !s.l.metas[2].ok, 'voltou para 150: a aptidão e o conhecimento saem (e voltam a ficar escondidos); a skill dos 100 fica');
    await P.locator('.toast button', { hasText: 'Desfazer' }).click(); await w(400);
    s = await S0(() => ({ apt: FichasApt.listaDe(S.personagens[0]).length, l: S.personagens[0].leitura[0] }));
    ok(s.apt === 1 && s.l.pts === 300, 'Desfazer: volta a 300, com a aptidão');
    await pts(0);
    s = await S0(() => ({ u: (S.personagens[0].habilidades || []).length, apt: FichasApt.listaDe(S.personagens[0]).length }));
    ok(s.u === 0 && s.apt === 0, 'a 0: tudo sai');
    await P.locator('.toast button', { hasText: 'Desfazer' }).click(); await w(400);
    s = await S0(() => ({ u: (S.personagens[0].habilidades || []).length, apt: FichasApt.listaDe(S.personagens[0]).length, p: S.personagens[0].leitura[0].pts }));
    ok(s.u === 1 && s.apt === 1 && s.p === 300, 'Desfazer de novo: tudo volta — ' + JSON.stringify(s));
  });

  await passo('o ajuste e a estante', async () => {
    const d = P.locator('#painelLeitura [data-lvajd]').first();
    await pts(50); await d.fill('1d20'); await d.press('Enter'); await w(350);
    ok(/Ler · 1d20\+10/.test(await P.locator('[data-lvler]').innerText()) && await P.locator('.lvacoes .tagseg', { hasText: 'ajuste' }).count() === 1, 'o ajuste do Dain: 1d20 (o bônus do livro fica)');
    await P.locator('[data-lvestante]').click(); await w(250);
    await P.locator('[data-lvested]').click(); await w(250);
    ok(/Com este livro: Dain/.test(await P.locator('.itjanela').innerText()), 'o editor diz quem lê');
    await P.locator('[data-lvn]').fill('Tratado das Runas, 2ª ed.'); await P.locator('[data-lvok]').click(); await w(400);
    if (await P.locator('.itjanela').count()) { await P.locator('.itjanela [data-jcancela]').last().click(); await w(200); }
    const l = (await leitura())[0];
    ok(l.nome === 'Tratado das Runas, 2ª ed.' && l.pts === 50 && l.aj.dado === '1d20', 'o nome novo chega à ficha; os pontos e o ajuste ficam');
    // (lote 223) "Editar" direto no cartão do livro
    await P.locator('#painelLeitura [data-lvedit]').click(); await w(300);
    ok(/Livro: Tratado das Runas, 2ª ed\./.test(await P.locator('.itjanela').innerText()), '(lote 223) "Editar" no cartão abre o livro');
    await P.locator('[data-lvm] [data-lvmnome]').first().fill('Runas do tempo'); await P.locator('[data-lvok]').click(); await w(400);
    ok((await S0(() => JSON.parse(localStorage.getItem('tc:leituraBib') || '[]')))[0].metas[1].nome === 'Runas do tempo' && /Runas do tempo/.test(await P.locator('#painelLeitura').innerText()), 'e o prêmio muda no livro (o mestre vê no cartão)');
    await P.locator('[data-lvtira]').click(); await P.locator('[data-lvtira]').click(); await w(400);
    ok((await leitura()).length === 0 && await S0(() => !(S.personagens[0].habilidades || []).length), '"Tirar" (duas vezes): o livro sai, e o que ele deu sai junto');
  });

  await passo('o pet', async () => {
    await P.locator('#lista .pc', { has: P.locator('.nm', { hasText: /^Corvo$/ }) }).click().catch(() => {}); await w(400);
    const abas = (await P.locator('#ficha [data-abaficha]').allInnerTexts()).map(x => x.replace(/\d+$/, '').trim());
    ok(await S0(() => S.sel) !== 'pc_pet' || !abas.includes('Livros e treinos'), 'o pet não tem a aba Livros e treinos: ' + j(abas));
  });

  const erros = t.errs.filter(x => !/favicon/i.test(x));
  if (erros.length) console.log(erros.slice(0, 6).join('\n'));
  ok(erros.length === 0, 'sem erros no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
