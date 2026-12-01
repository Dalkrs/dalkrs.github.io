// Fichas, lote 228 (sem mesa): Preparar → Habilidades e a aba "Raça e classe".
//   · fichas/?habilidades abre só a Oficina de habilidades, na página inteira (sem a barra das Fichas nem o elenco);
//   · o "+ Nova habilidade" abre o editor em passo a passo; criar volta para a página, com a habilidade na lista;
//   · sem as habilidades das árvores, a aba da ficha se chama "Raça e classe": marcar a raça e a classe, sem a Ascensão.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const j = JSON.stringify;
const cfg = R.cfgPadrao();
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3, skills: { arvores: [], pontos: {}, alocados: {} } });
const bib = { nome: 'x', pools: [], arvores: [{ id: 'arv_sam', nome: 'Samurai', categoria: 'classe', nodes: [] }, { id: 'arv_hum', nome: 'Humano', categoria: 'raca', nodes: [] }] };
const estado = JSON.stringify({ v: 1, cfg, bib, personagens: [dain], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const passo = async (P, nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const foto = async (P, nome) => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };

  const { page: P } = await t.device({ name: 'fichas-l228', w: 1300, h: 860, seed: { urgm_calc_atributos_v1: estado, 'tinycats:skills-de-arvore': '0' } });
  const w = ms => P.waitForTimeout(ms);
  await passo(P, 'a página da Oficina', async () => {
    await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await w(1200);
    ok(await P.title() === 'Habilidades · Tiny Cats', 'o título: ' + await P.title());
    ok(await P.locator('#oficinaPagina .hb-pagina').isVisible() && /Oficina de habilidades/.test(await P.locator('#oficinaPagina').innerText()), 'a Oficina de habilidades na página inteira');
    ok(!(await P.locator('#topbar').isVisible()) && !(await P.locator('#tab-fichas').isVisible()), 'sem a barra das Fichas e sem o elenco');
    ok(await P.locator('#oficinaPagina [data-jcancela]').count() === 0, 'sem o botão Fechar (é uma página, não uma janela)');
    await foto(P, 'l228-pagina');
    await P.locator('[data-bnova]').click(); await w(300);
    const m = P.locator('.itjanela');
    ok(await m.locator('[data-wz="tipo"][data-v="Inativo"]').count() === 0, '(lote 230) criando, não aparece Inativa');
    await m.locator('[data-wzt="nome"]').fill('Sopro Gelado');
    await m.locator('[data-ir="2"]').click(); await m.locator('[data-wz="ef"][data-v="dano"]').click();
    await m.locator('[data-ir="4"]').click(); await m.locator('[data-wz="cb"][data-v="Vida"]').click(); await m.locator('[data-num="cv"][data-d="-1"]').click();
    await m.locator('[data-ir="3"]').click(); await m.locator('[data-wz="mira"][data-v="si"]').click();
    await m.locator('[data-ir="6"]').click(); await w(150);
    ok(/Tudo certo com “Sopro Gelado”/.test(await m.innerText()), 'dá para pular direto ao último passo');
    const av = await m.locator('.wz-avisos').innerText();
    ok(/dano em quem usa/.test(av) && /custo está em 0/.test(av), '(lote 230) os avisos: dano em quem usa e custo 0 — ' + av.replace(/\n/g, ' | '));
    await foto(P, 'l230-avisos');
    await m.locator('[data-wzvai]').click(); await w(400);
    ok(await P.locator('.itjanela').count() === 0 && (await P.locator('#oficinaPagina .hb-bl b').allInnerTexts()).includes('Sopro Gelado'), 'criar volta para a página, com a habilidade na lista');
    await P.locator('#oficinaPagina [data-oaba="rc"]').click(); await w(200);
    ok(j(await P.locator('#oficinaPagina [data-opainel="rc"] .hb-bl b').allInnerTexts()) === j(['Samurai', 'Humano']), 'a aba Raças e classes');
  });

  await passo(P, 'a aba Raça e classe', async () => {
    await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
    const aba = P.locator('#ficha [data-abaficha="skills"]');
    ok(/Raça e classe/.test(await aba.innerText()), 'a aba se chama Raça e classe');
    await aba.click(); await w(300);
    ok(await P.locator('#painelAsc').count() === 0, 'sem a Ascensão');
    await P.locator('#painelSkills [data-skarv="arv_sam"]').check(); await w(300);
    ok(j(await P.evaluate(() => S.personagens[0].skills.arvores)) === j(['arv_sam']), 'marcar a classe grava na ficha');
    await foto(P, 'l228-raca-classe');
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
