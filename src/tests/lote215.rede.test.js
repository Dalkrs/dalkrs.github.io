// Lote 215, numa mesa de verdade (banco local de ensaio, ou o real com TC_REAL=1): o mestre (Bruno) e um jogador (Dalmo).
//   · Leitura: o mestre cria o livro na estante (prêmios escondidos) e dá ao Dain, que é do Dalmo. A estante fica no
//     documento que só o mestre recebe; na ficha, só o ponto de cada meta. O Dalmo lê (o dado com o bônus), a
//     rolagem vai para a mesa ao vivo; o aparelho do mestre vê a barra passar da meta e dá o prêmio (a skill vira
//     skill única), que o Dalmo passa a ver.
//   · Skills únicas no painel de barras das Cenas: um NPC com a barra de classe (Bárbaro: Ira) e skills únicas — o bloco
//     "Únicas" ao lado da Ira; "Usar" gasta o custo (10 SP na ficha; 2 de Ira no painel) e conta na mesa; sem SP, avisa.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const j = JSON.stringify;
const pc = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain' });
const local = j({ v: 1, cfg: R.cfgPadrao(), personagens: [pc], situacoes: [], tabelas: [], log: [], bib: null, sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });

(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: local, 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const J = (await t.device({ name: 'jogador', w: 1250, h: 820, seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re) => { for (let i = 0; i < 80; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(350); } };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const foto = async (p, nome) => { if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/' + nome + '.png' }); };
  const registro = mesa => M.evaluate(async mesa => { const r = await supabase.createClient(TC_CONFIG.url, TC_CONFIG.chave).from('registro').select('*').eq('mesa_id', mesa); return r.error ? ['erro ' + r.error.message] : r.data.map(x => JSON.stringify(x)); }, mesa);
  const noBanco = (p, tabela, id, mesa) => p.evaluate(async ([tabela, id, mesa]) => { const a = supabase.createClient(TC_CONFIG.url, TC_CONFIG.chave); const { data, error } = await a.from(tabela).select('*').eq('mesa_id', mesa).eq('id', id); return error ? 'erro: ' + error.message : (data || [])[0] || null; }, [tabela, id, mesa]);

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Lote 215 E2E ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa);
  let apagada = false;
  try {
    let F = null, G = null;
    ok(await ate(async () => { F = await quadro(M, /\/fichas\//); return F && (await F.locator('#ofertaSim').count()) === 1; }), '(a mesa nova oferece trazer a ficha)');
    await F.locator('#ofertaSim').click(); await w(600);
    ok(await ate(() => M.evaluate(() => TC.dados.col('personagens').todas().length === 1 && TC.dados.pendentes === 0)), '(a ficha sobe)');
    const mesa = await M.evaluate(() => TC.mesas.atual.id);
    await J.goto(t.base, { waitUntil: 'load' }); await w(1500, J);
    await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, codigo, 'Dalmo');
    ok(await ate(async () => { G = await quadro(J, /\/fichas\//); return !!G; }) && await ate(async () => (await F.locator('#f_dono option').allInnerTexts()).join('|').includes('Dalmo')), '(o jogador entra)');
    await F.locator('#f_dono').selectOption({ label: 'Dalmo' }); await w(500);
    ok(await ate(async () => (await G.locator('#lista .pc .nm').allInnerTexts()).join('|') === 'Dain'), '(o Dalmo recebe a ficha do Dain)');
    await G.locator('#lista .pc').first().click(); await w(400, J);

    await passo('o mestre: a estante e o livro', async () => {
      await F.locator('#ficha [data-abaficha="leitura"]').click(); await w(300);
      await F.locator('[data-lvestante]').click(); await w(250);
      await F.locator('[data-lvestnovo]').click(); await w(250);
      await F.locator('[data-lvn]').fill('Tratado das Runas'); await F.locator('[data-lvt]').fill('300'); await F.locator('[data-lvfixa]').fill('60');
      await F.locator('[data-lvmmais]').click(); await F.locator('[data-lvmmais]').click(); await w(150);
      const ls = F.locator('[data-lvm]');
      await ls.nth(0).locator('[data-lvmem]').fill('50'); await ls.nth(0).locator('[data-lvmnome]').fill('Olho rúnico'); await ls.nth(0).locator('[data-lvmdesc]').fill('Vê runas escondidas.');
      await ls.nth(1).locator('[data-lvmem]').fill('290'); await ls.nth(1).locator('[data-lvmtipo]').selectOption('aptidao'); await ls.nth(1).locator('[data-lvmnome]').fill('Ler runas');
      await F.locator('[data-lvesc]').check();
      await F.locator('[data-lvok]').click(); await w(400);
      await F.locator('.itjanela [data-lvestdar]').click(); await w(800);
      ok(await ate(async () => { const s = await noBanco(M, 'documentos', 'fichas:segredos', mesa), b = await noBanco(M, 'personagens', 'pc_dain', mesa);
        const bib = s && s.dados && s.dados.v && s.dados.v.leituraBib, l = b && b.ficha && b.ficha.leitura;
        return bib && bib.length === 1 && bib[0].metas[0].nome === 'Olho rúnico' && l && l.length === 1 && l[0].pts === 0 && l[0].metas.every(m => !m.nome && !m.tipo); }),
        'no banco: a estante (com os prêmios) no documento do mestre; na ficha do Dain, o livro sem os prêmios');
    });

    await passo('o jogador lê', async () => {
      await G.locator('#ficha [data-abaficha="leitura"]').click(); await w(300, J);
      ok(await ate(async () => /Tratado das Runas/.test(await G.locator('#painelLeitura').innerText())), 'o Dalmo vê o livro na aba Leitura');
      const txt = await G.locator('#painelLeitura').innerText();
      ok(/0\s*de 300/.test(txt) && (txt.match(/Prêmio escondido/g) || []).length === 2 && !/Olho rúnico/.test(txt) && await G.locator('[data-lvestante], [data-lvpts], [data-lvtira]').count() === 0,
        'vê 0 de 300 e as metas com "Prêmio escondido" (sem a estante, sem os pontos à mão)');
      await G.locator('[data-lvler]').click(); await w(800, J);
      const l = await G.evaluate(() => S.personagens[0].leitura[0]);
      ok(l.pts >= 61 && l.pts <= 160, 'Ler: 1d100+60 (' + l.pts + ')');
      ok(await ate(async () => (await registro(mesa)).some(x => /Leitura · Tratado das Runas/.test(x))), 'a leitura aparece na mesa ao vivo — ' + (await registro(mesa)).join(' || ').slice(0, 400));
      ok(await ate(async () => { const b = await noBanco(M, 'personagens', 'pc_dain', mesa); return b && (b.skills.unicas || []).some(u => u.nome === 'Olho rúnico') && b.ficha.leitura[0].metas[0].ok; }, 30000),
        'o aparelho do mestre deu o prêmio: a skill única "Olho rúnico" na ficha do Dain (no banco)');
      ok(await ate(async () => /Olho rúnico/.test(await G.locator('#painelLeitura').innerText())), 'e o Dalmo passa a ver o prêmio alcançado');
      await G.locator('#ficha [data-abaficha="unicas"]').click(); await w(300, J);
      ok(await ate(async () => (await G.locator('#habsUnicas .skl', { hasText: 'Olho rúnico' }).count()) === 1), 'e a skill na aba Skills únicas dele');
      await foto(J, 'l215-jogador-unicas');
    });

    await passo('o painel de barras: o bloco Únicas', async () => {
      await M.evaluate(() => {
        const bib = { nome: 'Urgm', pools: [{ id: 'p1', nome: 'Pontos', cor: '#D9A441', padrao: 10 }], usos: [{ id: 'ativa', nome: 'Ativa', sigla: 'At' }, { id: 'passiva', nome: 'Passiva', sigla: 'Pa' }], naturezas: [], tipos: { notavel: { nome: 'Notável', raio: 18, custo: 2, forma: 'circulo' } }, cofres: [],
          arvores: [{ id: 'aasemzgk9a', nome: 'Bárbaro', categoria: 'classe', nodes: [{ id: 'b0', nome: 'Ira', tipo: 'notavel', pais: [], usos: [], desc: 'Ira (barra): máximo 20; começa em 0.', graus: [{ custos: {}, texto: '' }] }] }] };
        TC.dados.col('documentos').gravar('arvore:biblioteca', { vis: 'mestre', dados: bib });
        const P = TC.dados.col('personagens');
        const f = Object.assign(TC.rules.personagemPadrao('Ogro', 'pc_ogro'), { tier: 'C', level: 3, barrasArv: 1,
          recursos: [{ id: 'hp', nome: 'HP', fml: '100' }, { id: 'pa_aasemzgk9a', nome: 'Ira', fml: '20', comeca: '0', arvs: ['aasemzgk9a'], cat: 'classe', comb: 'inicio' }, { id: 'sp', nome: 'SP', fml: '15' }] });
        P.gravar('pc_ogro', { nome: 'Ogro', ficha: f, dono_id: null, vis: 'mestre', ordem: 1, estado: { rec: { pa_aasemzgk9a: 5 } },
          skills: { arvores: ['aasemzgk9a'], pontos: {}, alocados: { b0: 1 }, unicas: [
            { id: 'u1', nome: 'Rugido', desc: 'Assusta quem estiver perto.', uso: [{ b: 'SP', v: '10' }], usos: ['ativa'] },
            { id: 'u2', nome: 'Pancada', desc: 'Um golpe que custa Ira.', uso: [{ b: 'Ira', v: '2' }], usos: ['ativa'] },
            { id: 'u3', nome: 'Couro grosso', desc: 'Aguenta frio.', usos: ['passiva'] }] } });
      });
      ok(await ate(() => M.evaluate(() => TC.dados.pendentes === 0)), '(o Ogro sobe)');
      await M.locator('#tab-cenas').click();
      let C = null;
      ok(await ate(async () => { C = await quadro(M, /\/cenas\//); return C && await C.evaluate(() => !!window.__tc && !!__tc.Store.scene() && __tc.Fichas.on() && !!__tc.Fichas.get('pc_ogro')); }, 40000), '(o mestre abre as Cenas)');
      if (await C.locator('.modal').count()) { await M.keyboard.press('Escape'); await w(300); }
      await C.evaluate(() => __tc.Combate.trazer(['pc_ogro'], 0, 0)); await w(700);
      const tok = await C.evaluate(() => __tc.Store.scene().tokens.find(x => x.char === 'pc_ogro').id);
      await C.evaluate(id => __tc.PainelBarras.abrirNpc(id), tok); await w(500);
      const abas = await C.locator('#pbHost .pb:not(.moeda) .pb-aba').allInnerTexts();
      ok(abas.length === 2 && /Sangue Quente\s*5/.test(abas[0]) && /Únicas\s*3/.test(abas[1]), 'o painel do Ogro: a aba da barra do Bárbaro (Sangue Quente, a Ira da ficha) e o bloco "Únicas 3" — ' + j(abas));
      await C.locator('#pbHost .pb-aba-u').click(); await w(300);
      const txt = await C.locator('#pbHost .pb-unicas').innerText();
      ok(/Rugido/.test(txt) && /▼ 10 SP/.test(txt) && /Pancada/.test(txt) && /▼ 2 Ira/.test(txt) && /Couro grosso/.test(txt) && await C.locator('#pbHost .pb-uusar').count() === 2, 'as três skills únicas, com o custo; "Usar" nas duas ativas (a passiva só mostra) — ' + txt.replace(/\n/g, ' | ').slice(0, 200));
      await foto(M, 'l215-painel-unicas');
      await C.locator('#pbHost .pb-uusar[data-u="u1"]').click(); await w(600);
      ok(await ate(async () => { const b = await noBanco(M, 'personagens', 'pc_ogro', mesa); return b && b.estado.rec.sp === 5; }), 'Usar o Rugido: 15 − 10 = 5 de SP na ficha (no banco)');
      ok(await ate(async () => (await registro(mesa)).some(x => /Ogro usou Rugido \(−10 SP\)/.test(x))), 'e conta na mesa ao vivo: "Ogro usou Rugido (−10 SP)."');
      ok(await C.locator('#pbHost .pb-aba-u[aria-selected="true"]').count() === 1, 'o painel continua no bloco Únicas');
      await C.locator('#pbHost .pb-uusar[data-u="u1"]').click(); await w(400);
      ok(/Falta SP/.test(await C.locator('#pbHost .pb:not(.moeda)').innerText()), 'sem SP (5, custa 10): o aviso, e nada muda');
      await C.locator('#pbHost .pb-uusar[data-u="u2"]').click(); await w(600);
      ok(await ate(async () => { const b = await noBanco(M, 'personagens', 'pc_ogro', mesa); return b && b.estado.rec.pa_aasemzgk9a === 3; }), 'a Pancada gasta 2 de Ira — a mesma barra do painel (5 → 3)');
      await C.locator('#pbHost .pb-aba').first().click(); await w(300);
      ok(/3/.test(await C.locator('#pbHost .pb-valor').innerText()), 'na aba da Ira, o 3');
    });
    await apagarMesaTela(M, nomeMesa); apagada = true;
  } finally {
    if (!apagada) { try { await apagarMesaTela(M, nomeMesa); } catch (e) { console.log('não deu para apagar a mesa de teste: ' + e.message); } }
  }
  const fora = t.errs.filter(e => !/status of (400|401|409)/.test(e) && !/favicon|GoTrueClient/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 12).join('\n'));
  ok(fora.length === 0, 'sem erros inesperados no console');
  await t.close(); end();
})();
