// Lote 218, numa mesa (TC_LOCAL=… no banco local): o Caderno do mestre, no lugar do txt do PC.
//   · para o mestre, o botão diz "Caderno" e ao lado vem "Anotar"; quem joga não tem nenhum dos dois novos;
//   · ⤢ abre em tela cheia (lembrado no aparelho) e ⤡ volta à coluna;
//   · "+ Seções" põe as quatro partes; "Versões" mostra o texto de antes e volta para ele (no "notasv:", só do mestre);
//   · a cópia deste aparelho fica no localStorage;
//   · "Colar txt" separa em capítulos, mostra antes, junta um com o de cima e cria (com Desfazer);
//   · "Anotar" põe a linha com a hora no capítulo "Sessão de DD/MM" (criado sozinho, e o mesmo na segunda vez).
const { start, checker, espiarBanco } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
const j = JSON.stringify;
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const novo = async (name, o) => { const d = await t.device(Object.assign({ name, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1' } }, o)); await espiarBanco(d.ctx); d.page.setDefaultTimeout(15000); return d.page; };
  const M = await novo('mestre', { w: 1400, h: 900 }), A = await novo('dalmo', { w: 1300, h: 850 });
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* recarregando */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const foto = async (p, nome) => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await p.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const doBanco = (p, pre) => p.evaluate(async ([mesa, pre]) => ((await window.__sb.from('documentos').select('id,vis,dono_id,apagado,dados').eq('mesa_id', mesa).like('id', pre + '%')).data || []).filter(x => !x.apagado), [mesa, pre]);
  const caps = () => M.locator('.nt-cap b').allInnerTexts();
  let mesa = null;
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha);
  const nomeMesa = 'Caderno 218 ' + Date.now().toString(36);
  const codigo = await criarMesaTela(M, nomeMesa);
  mesa = await M.evaluate(() => TC.mesas.atual.id);
  let apagada = false;
  try {
    await A.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(A, c.jog1, c.senha); await entrarMesaTela(A, codigo, 'Dalmo');

    await passo('os botões', async () => {
      ok(await M.locator('#btnNotas').isVisible() && /Caderno/.test(await M.locator('#btnNotas').innerText()), 'para o mestre, o botão diz "Caderno"');
      ok(await M.locator('#btnAnotar').isVisible(), 'e ao lado vem "Anotar"');
      ok(await A.locator('#btnNotas').isVisible() && !/Caderno/.test(await A.locator('#btnNotas').innerText()) && await A.locator('#btnAnotar').isHidden(), 'quem joga tem o bloco de sempre, sem "Anotar"');
      await A.locator('#btnNotas').click(); await w(400, A);
      ok(await A.locator('#nt-colar').count() === 0 && await A.locator('#nt-cheia').isVisible(), 'nem "Colar txt" (a tela cheia, sim)');
    });

    await passo('tela cheia e seções', async () => {
      await M.locator('#btnNotas').click(); await w(400);
      ok(/Caderno/.test(await M.locator('#nt-nome').innerText()), 'o painel se chama Caderno');
      await M.locator('#nt-cheia').click(); await w(300);
      const larg = await M.evaluate(() => document.getElementById('notas').getBoundingClientRect().width);
      ok(await M.evaluate(() => document.getElementById('notas').classList.contains('cheia')) && larg > 1000, '⤢: tela cheia (' + Math.round(larg) + 'px)');
      ok(await M.evaluate(() => localStorage.getItem('tinycats:notas-cheia')) === '1', 'lembrado neste aparelho');
      await M.locator('#nt-novo').click(); await w(300);
      await M.locator('#nt-tit').fill('Arco do barão');
      await M.locator('#nt-secoes').click(); await w(200);
      ok(j(await M.locator('#nt-texto h3').allInnerTexts()) === j(['Plano da próxima sessão', 'Durante o jogo', 'Estado dos personagens', 'Segredos do mundo']), '"+ Seções": as quatro partes');
      await M.locator('#nt-texto p').first().click(); await M.keyboard.type('Começar na estalagem.'); await w(1300);
      let l = null;
      ok(await ate(async () => { const ls = await doBanco(M, 'notas:'); l = ls.find(x => x.dados.t === 'Arco do barão'); return l && /estalagem/.test(l.dados.html); }), 'salva sozinho no banco');
      await foto(M, 'l218-cheia');
    });

    await passo('versões e a cópia', async () => {
      const v = await ate(async () => { const ls = await doBanco(M, 'notasv:'); return ls.length === 1 && ls[0].vis === 'mestre' && ls[0].dados.l.length >= 1; });
      ok(v, 'a primeira versão vai para "notasv:", vis mestre');
      ok((await doBanco(A, 'notasv:')).length === 0, 'quem joga não recebe as versões do banco');
      const cp = await M.evaluate(m => JSON.parse(localStorage.getItem('tinycats:caderno-copia:' + m) || '{}'), mesa);
      ok(Object.values(cp).some(x => x.t === 'Arco do barão' && /estalagem/.test(x.html)), 'e a cópia neste aparelho');
      // apaga tudo do texto e volta pela versão
      await M.locator('#nt-texto').click(); await M.keyboard.press('Control+A'); await M.keyboard.type('xx'); await w(1300);
      await M.locator('#nt-versoes').click(); await w(300);
      ok(await M.locator('#nt-sobre').isVisible() && await M.locator('#nt-sobre .nt-ver').count() >= 1, '"Versões" lista o texto de antes');
      await foto(M, 'l218-versoes');
      await M.locator('#nt-sobre .nt-ver').last().locator('button').click(); await w(800);
      ok(/estalagem/.test(await M.locator('#nt-texto').innerText()), '"Voltar para esta": o texto volta');
      ok(await ate(async () => { const ls = await doBanco(M, 'notasv:'); return ls[0] && ls[0].dados.l.some(x => /xx/.test(x.html)); }), 'e o "xx" de antes ficou guardado nas versões');
    });

    await passo('colar o txt', async () => {
      await M.locator('#nt-colar').click(); await w(300);
      await M.locator('#nt-sobre textarea').fill('anotações soltas\n\nPLANO:\nOs heróis chegam a Pasto Bonito.\nO barão manda um bilhete.\n\nNPCS\nLia, a ferreira.\n\nSegredos:\nO barão é o vilão.\n');
      await M.locator('#nt-separar').click(); await w(200);
      ok(j(await M.locator('#nt-sobre .nt-prev-i input').evaluateAll(xs => xs.map(x => x.value))) === j(['Do txt', 'Plano', 'Npcs', 'Segredos']), 'separa pelas linhas de título: ' + j(await M.locator('#nt-sobre .nt-prev-i input').evaluateAll(xs => xs.map(x => x.value))));
      await M.locator('#nt-sobre .nt-prev-i').nth(2).locator('button', { hasText: 'Juntar' }).click(); await w(200);
      await M.locator('#nt-sobre .nt-prev-i input').nth(0).fill('Avulsas');
      ok(await M.locator('#nt-sobre .nt-prev-i').count() === 3 && /Criar 3 capítulos/.test(await M.locator('#nt-colar-ok').innerText()), 'juntar com o de cima: 3 capítulos');
      await foto(M, 'l218-colar');
      await M.locator('#nt-colar-ok').click(); await w(1500);
      const cs = await caps();
      ok(['Avulsas', 'Plano', 'Segredos'].every(x => cs.includes(x)), 'os capítulos aparecem na lista: ' + j(cs));
      ok(await ate(async () => { const ls = await doBanco(M, 'notas:'); const p = ls.find(x => x.dados.t === 'Plano'); return p && /Pasto Bonito/.test(p.dados.html) && /Lia, a ferreira/.test(p.dados.html) && p.dados.tags.includes('txt'); }), 'o Plano tem o texto (com os NPCs juntados) e a tag "txt"');
    });

    await passo('anotar', async () => {
      await M.locator('#nt-cheia').click(); await w(200);
      ok(!(await M.evaluate(() => document.getElementById('notas').classList.contains('cheia'))), '⤡: volta para a coluna');
      await M.locator('#btnAnotar').click(); await w(200);
      ok(await M.locator('#anotar-pop').isVisible(), '"Anotar" abre a caixinha');
      await M.locator('#anotar-pop input').fill('Dain roubou a chave.'); await M.keyboard.press('Enter'); await w(300);
      await M.locator('#anotar-pop input').fill('A Lia desconfia.'); await M.keyboard.press('Enter'); await w(1500);
      await M.keyboard.press('Escape');
      const d = new Date(), tit = 'Sessão de ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
      let l = null;
      ok(await ate(async () => { const ls = await doBanco(M, 'notas:'); const ss = ls.filter(x => x.dados.t === tit); l = ss[0]; return ss.length === 1 && /roubou a chave/.test(l.dados.html) && /desconfia/.test(l.dados.html); }), 'as duas linhas no mesmo capítulo "' + tit + '"');
      ok(l && /<b>\d\d:\d\d<\/b> Dain roubou a chave\./.test(l.dados.html) && l.dados.sessao, 'cada uma com a hora: ' + (l && l.dados.html));
      ok((await caps()).includes(tit), 'e o capítulo aparece na lista');
      await foto(M, 'l218-anotar');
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
