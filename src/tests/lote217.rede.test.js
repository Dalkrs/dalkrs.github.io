// Lote 217, numa mesa de verdade: o passo a passo dos lembretes do mestre.
//   · "Começar o passo a passo" (a lista do dia, pelo menu) abre a janelinha do 1º passo, nas Fichas (abrir sozinho
//     para o dono da mesa: o lembretes.rede.test.js);
//   · Vida, XP e nível: a Vida e o "+XP" do personagem do jogador; o NPC que anda com o grupo não ganha XP — a régua
//     pergunta se está no nível certo (Subir); os pontos extraordinários; os lapros;
//   · a fila passa pelas Fichas (8 passos), Missões (a missão cumprida e a entrega da recompensa), Bases (o descanso) e
//     Mapa-múndi (tempo e luas, clima e eventos), e cada "Feito" vira a marca do dia em escudo:lembretes;
//   · "Deixar para depois" não marca; no fim, a lista volta com as marcas; "Preencher" abre um passo só.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const j = JSON.stringify;
const pc = (id, nome, x) => Object.assign(R.personagemPadrao(nome), { id, nome, grupo: 'Heróis', recursos: [{ id: 'hp' + id, nome: 'HP', fml: '50' }] }, x);
const local = j({ v: 1, cfg: R.cfgPadrao(), personagens: [pc('pc_dain', 'Dain', { level: 3 }), pc('pc_lia', 'Lia', { level: 1 })], situacoes: [], tabelas: [], log: [], bib: null, sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: ['Heróis'] });

(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: local, 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const J = (await t.device({ name: 'jogador', seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1' } })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const quadro = async (p, re) => { for (let i = 0; i < 80; i++) { const f = p.frame({ url: re }); if (f) return f; await p.waitForTimeout(250); } return null; };
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(300); } };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const foto = async (p, nome) => { if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/' + nome + '.png' }); };
  const doc = () => M.evaluate(() => { const l = TC.dados.col('documentos').pegar('escudo:lembretes'); return l && !l.apagado ? l.dados : null; });
  const pcB = id => M.evaluate(id => { const l = TC.dados.col('personagens').pegar(id); return l ? JSON.parse(JSON.stringify(l)) : null; }, id);
  const titulo = async F => (await F.locator('dialog.lbp h2').innerText().catch(() => '')).trim();
  const feito = async F => { await F.locator('dialog.lbp .lbp-f button.pri').click(); await w(500); };

  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await w(1500);
  await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Lote 217 E2E ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa);
  let apagada = false;
  try {
    let F = null, G = null;
    ok(await ate(async () => { F = await quadro(M, /\/fichas\//); return F && (await F.locator('#ofertaSim').count()) === 1; }), '(a mesa nova oferece trazer as fichas)');
    await F.locator('#ofertaSim').click(); await w(800);
    ok(await ate(() => M.evaluate(() => TC.dados.col('personagens').todas().length === 2 && TC.dados.pendentes === 0)), '(as fichas sobem)');
    await J.goto(t.base, { waitUntil: 'load' }); await w(1500, J);
    await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, codigo, 'Dalmo');
    ok(await ate(async () => (await F.locator('#f_dono option').allInnerTexts()).join('|').includes('Dalmo')), '(o jogador entra)');
    await F.locator('#f_dono').selectOption({ label: 'Dalmo' }); await w(800);
    ok(await ate(async () => (await pcB('pc_dain')).dono_id), '(o Dain é do Dalmo)');

    let W = null;
    await passo('(o mapa do mundo, com um evento escondido)', async () => {
      await M.locator('#tab-mundo').click();
      ok(await ate(async () => { W = await quadro(M, /\/mundo\//); return W && await W.evaluate(() => !!window.__mundo && __mundo.App.pronto && __mundo.App.naMesa && __mundo.App.papel === 'mestre'); }, 40000), '(o Mapa-múndi abre)');
      await W.evaluate(() => {
        const { App, N } = __mundo;
        App.criarMapa('Urgm');
        App.mudar('montar', m => { const e = Object.assign(N.objNovo('e', { x: 200, y: 200 }), { nome: 'Cerco de Pedravermelha', ini: m.cal.dia, fim: m.cal.dia + 3, oculto: true, r: 60 }); m.objs.push(e); });
      });
      await w(800);
      // (uma missão do grupo, em andamento)
      await M.evaluate(() => TC.dados.col('documentos').gravar('fichas:mis:quadro', { vis: 'mesa', dados: { v: 1, ms: { m1: { t: 'Resgatar o ferreiro', r: '50 lapros e a gratidão da vila', quem: 'grupo', e: 'ativa', o: { o1: { t: 'Achar o ferreiro', n: 0 } }, ok: {}, pegas: {}, c: Date.now(), tp: 'principal' } } } }));
      await w(600);
      await M.locator('#tab-fichas').click(); await w(500);
    });
    await passo('começar pelo menu', async () => {
      await M.locator('#btnConta').click(); await w(300);
      await M.locator('#mn-lembretes').click(); await w(500);
      ok(/Começar o passo a passo \(14 passos\)/.test(await M.locator('#lb-comecar').innerText()), 'a lista do dia oferece o passo a passo (14 passos)');
      await M.locator('#lb-comecar').click();
      ok(await ate(async () => { F = await quadro(M, /\/fichas\//); return F && await F.locator('dialog.lbp[open]').count() === 1; }, 30000), '"Começar": a janelinha abre nas Fichas');
      ok(await titulo(F) === 'Vida, XP e nível' && /passo 1 de 14/i.test(await F.locator('dialog.lbp .lbp-k').innerText()), 'no passo 1 de 14: Vida, XP e nível');
    });
    await passo('Vida, XP e nível', async () => {
      const txt = await F.locator('dialog.lbp .lbp-b').innerText();
      ok(/Dain/.test(txt) && /NPCs que andam com o grupo/.test(txt) && /Será que Lia está no nível certo\?/.test(txt) && /No nível 1, no mundo: Camponês/.test(txt), 'o Dain na tabela; a Lia (NPC do grupo) com a régua e a pergunta');
      await F.locator('[data-lbvida="pc_dain"]').fill('31'); await F.locator('[data-lbvida="pc_dain"]').press('Tab'); await w(400);
      await F.locator('[data-lbxp="pc_dain"]').fill('+12'); await F.locator('[data-lbxpok="pc_dain"]').click(); await w(400);
      await F.locator('[data-lbnv="pc_lia|2"]').click(); await w(400);
      await foto(M, 'l217-fichas');
      ok(await ate(async () => { const d = await pcB('pc_dain'), l = await pcB('pc_lia'); return d.estado.rec.hppc_dain === 31 && d.estado.xp.v === 12 && d.estado.xpHist.length === 1 && l.ficha.level === 2; }), 'no banco: HP 31 e +12 XP (com o histórico) do Dain; a Lia no nível 2');
      await feito(F);
      // (lote 219) o passo 2: a força do grupo
      ok(await titulo(F) === 'Equipamentos e força do grupo' && await F.locator('dialog.lbp .fz-tab').isVisible(), '(lote 219) Feito: o passo 2, a força do grupo, com a tabela');
      await feito(F);
      ok(await titulo(F) === 'Aptidões', 'o passo 3, Aptidões');
    });
    await passo('aptidões, leitura, extraordinários, lapros', async () => {
      ok(/Dain/.test(await F.locator('dialog.lbp .lbp-b').innerText()), 'o quadro das aptidões, com o Dain');
      await feito(F);
      ok(await titulo(F) === 'Leitura' && /Ninguém está lendo/.test(await F.locator('dialog.lbp .lbp-b').innerText()), 'Leitura: ninguém lendo');
      await F.locator('dialog.lbp .lbp-f button', { hasText: 'Deixar para depois' }).click(); await w(400);
      ok(await titulo(F) === 'Pontos extraordinários', 'Deixar para depois: o passo seguinte');
      const ex = await F.locator('[data-lbxok]').count();
      if (ex) {
        await F.locator('[data-lbxm="pc_dain"]').fill('salvou a vila'); await F.locator('[data-lbxok="pc_dain"]').click(); await w(400);
        ok(await ate(async () => ((await pcB('pc_dain')).skills.extra || []).some(x => x.motivo === 'salvou a vila' && x.n === 1)), 'o extraordinário vai para a ficha, com o motivo');
      } else ok(/tipos de ponto/.test(await F.locator('dialog.lbp .lbp-b').innerText()), 'sem tipos de ponto na Árvore: o aviso');
      await feito(F);
      ok(await titulo(F) === 'Lapros e pagamentos', 'os lapros');
      await F.locator('[data-lblp="pc_dain"]').fill('+30'); await F.locator('[data-lblpn="pc_dain"]').fill('recompensa'); await F.locator('[data-lblpok="pc_dain"]').click(); await w(400);
      ok(await ate(async () => (await pcB('pc_dain')).estado.lapros === 30), '+30 lapros na ficha do Dain');
      await feito(F); await feito(F); await feito(F);
      ok(await titulo(F) === 'O que entrou sozinho', 'ferimentos, relações e o passo 8: o que entrou sozinho');
      await feito(F);
    });
    let Mi = null, A = null, Mu = null;
    await passo('Missões, Bases e Mapa-múndi', async () => {
      ok(await ate(async () => { Mi = await quadro(M, /\/missoes\//); return Mi && await Mi.locator('dialog.lbp[open]').count() === 1; }, 30000), 'a casca leva às Missões, já na janelinha');
      ok(await titulo(Mi) === 'Missões' && /passo 10 de 14/i.test(await Mi.locator('dialog.lbp .lbp-k').innerText()), 'o passo 10 de 14');
      const tm = await Mi.locator('dialog.lbp .lbp-b').innerText();
      ok(/Resgatar o ferreiro/.test(tm) && /Recompensa: 50 lapros/.test(tm) && /Dain/.test(tm), 'a missão em andamento, com a recompensa e quem faz');
      await Mi.locator('dialog.lbp input[type=checkbox]').first().check(); await w(400);
      await Mi.locator('dialog.lbp button', { hasText: 'Cumprida' }).click(); await w(600);
      ok(/Entregar a recompensa/.test(await Mi.locator('dialog.lbp .lbp-b').innerText()), 'Cumprida: abre a entrega da recompensa');
      await Mi.locator('dialog.lbp [data-lp="pc_dain"]').fill('50'); await Mi.locator('dialog.lbp [data-xp="pc_dain"]').fill('5');
      await foto(M, 'l217-missoes');
      await Mi.locator('dialog.lbp button', { hasText: 'Entregar' }).click(); await w(600);
      ok(await ate(async () => { const d = await pcB('pc_dain'); return d.estado.lapros === 80 && d.estado.xp.v === 17; }), 'a recompensa na ficha do Dain: 30 + 50 lapros e 12 + 5 XP');
      ok(await ate(() => M.evaluate(() => { const q = TC.dados.col('documentos').pegar('fichas:mis:quadro'); return q && q.dados.ms.m1.e === 'feita' && q.dados.ms.m1.ok.o1; })), 'a missão: cumprida, com o objetivo marcado');
      ok(/Nenhuma missão em andamento/.test(await Mi.locator('dialog.lbp .lbp-b').innerText()), 'e sai da lista');
      await feito(Mi);
      ok(await ate(async () => { A = await quadro(M, /\/acampamento\//); return A && await A.locator('dialog.lbp[open]').count() === 1; }, 30000) && await titulo(A) === 'Descanso longo', 'depois, as Bases: o descanso longo');
      await feito(A);
      ok(await ate(async () => { Mu = await quadro(M, /\/mundo\//); return Mu && await Mu.locator('dialog.lbp[open]').count() === 1; }, 40000) && await titulo(Mu) === 'Tempo e luas', 'depois, o Mapa-múndi: tempo e luas');
      const dia0 = await Mu.evaluate(() => __mundo.App.mapa.cal.dia);
      ok(/Hoje no mundo \(Urgm\)/.test(await Mu.locator('dialog.lbp .lbp-b').innerText()), 'a data de hoje do mapa');
      await Mu.locator('dialog.lbp button', { hasText: 'Próximo dia' }).click(); await w(500);
      ok(await Mu.evaluate(() => __mundo.App.mapa.cal.dia) === dia0 + 1, '"Próximo dia": o mundo anda um dia');
      await foto(M, 'l217-tempo');
      await feito(Mu);
      ok(await titulo(Mu) === 'Clima e eventos', 'o último: clima e eventos');
      ok(/Cerco de Pedravermelha/.test(await Mu.locator('dialog.lbp .lbp-b').innerText()) && /escondido dos jogadores/.test(await Mu.locator('dialog.lbp .lbp-b').innerText()), 'o evento de hoje, escondido');
      await Mu.locator('dialog.lbp button', { hasText: 'Mostrar aos jogadores' }).click(); await w(400);
      await Mu.locator('dialog.lbp select').selectOption('tempestade'); await w(400);
      const mm = await Mu.evaluate(() => ({ oc: __mundo.App.mapa.objs.find(o => o.nome === 'Cerco de Pedravermelha').oculto, ch: __mundo.N.climaDoDia(__mundo.App.mapa, __mundo.App.mapa.cal.dia, null) }));
      ok(!mm.oc && mm.ch.k === 'tempestade' && mm.ch.mao, 'o evento passa a ser visto; o clima de agora vira Tempestade (à mão)');
      await foto(M, 'l217-clima');
      await feito(Mu);
      // (lote 218) o último: o Caderno, em tela cheia, no capítulo "Próxima sessão" com as quatro seções
      ok(await ate(() => M.locator('#nt-faixa').isVisible()) && /Passo 14 de 14 · Planejar a próxima sessão/.test(await M.locator('#nt-faixa').innerText()), '(lote 218) o passo 14: o Caderno, com a faixa do passo');
      ok(await M.evaluate(() => document.getElementById('notas').classList.contains('cheia')) && await M.locator('#nt-tit').inputValue() === 'Próxima sessão', 'em tela cheia, no capítulo "Próxima sessão"');
      ok(j(await M.locator('#nt-texto h3').allInnerTexts()) === j(['Plano da próxima sessão', 'Durante o jogo', 'Estado dos personagens', 'Segredos do mundo']), 'com as quatro seções');
      await foto(M, 'l218-caderno-passo');
      await M.locator('#nt-faixa button', { hasText: 'Pronto, próximo' }).click();
      ok(await ate(() => M.locator('#f-lembretes').isVisible()), 'no fim, a lista volta');
      ok(await M.locator('#notas').isHidden(), 'e o Caderno, aberto pelo passo, fecha');
      const d = await doc();
      ok(d && d.feitos && d.feitos.ids.length === 13 && d.feitos.ids.includes('caderno') && d.feitos.ids.includes('equip') && !d.feitos.ids.includes('leitura'), 'cada Feito virou a marca do dia (13, com o Caderno e a força); o que ficou para depois, não: ' + j(d && d.feitos));
      ok(/Começar o passo a passo \(1 passo\)/.test(await M.locator('#lb-comecar').innerText()), 'a lista oferece o que falta (1 passo)');
      await foto(M, 'l217-lista');
    });
    await passo('Preencher um só', async () => {
      await M.locator('#f-lembretes li', { hasText: 'Rolar a leitura' }).locator('button', { hasText: 'Preencher' }).click();
      ok(await ate(async () => { F = await quadro(M, /\/fichas\//); return F && await F.locator('dialog.lbp[open]').count() === 1 && await titulo(F) === 'Leitura'; }), '"Preencher" abre só aquele passo');
      ok(/Feito · fechar/.test(await F.locator('dialog.lbp .lbp-f button.pri').innerText()), 'com "Feito · fechar"');
      await feito(F);
      ok(await ate(async () => { const d = await doc(); return d.feitos.ids.length === 14; }), 'e marca o feito');
    });
    await apagarMesaTela(M, nomeMesa); apagada = true;
  } finally {
    if (!apagada) { try { await apagarMesaTela(M, nomeMesa); } catch (e) { console.log('não deu para apagar a mesa de teste: ' + e.message); } }
  }
  const fora = t.errs.filter(e => !/favicon|fonts\.g|WebSocket|status of (400|401|409)|GoTrueClient/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 12).join('\n'));
  ok(fora.length === 0, 'sem erros inesperados no console');
  await t.close(); end();
})();
