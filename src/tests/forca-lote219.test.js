// Lote 219: a força do grupo (tc/forca.js) e a tela (fichas/forca.js), sem mesa (quem usa a página mestra).
//   · as contas: só atributo e atributo + equipamento, as cores (10% acima/abaixo), a peça atrasada e a que falta;
//   · "Subir para a faixa": o material e a melhoria escolhidos, os números sobem até o da faixa (nenhum desce);
//   · na página: o aviso grande no alto da ficha, "Ver o grupo e subir", a tabela com as cores, o formulário do
//     Subir (pergunta o material e a melhoria), Desfazer; o passo "equip" dos lembretes; a lista dos lembretes.
// Uso: node src/tests/forca-lote219.test.js   (TC_SCRATCH=pasta guarda as fotos)
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const Fz = require('../../tc/forca.js');
const Lb = require('../../tc/lembretes.js');
const j = JSON.stringify;
const cfg = R.cfgPadrao();

// Dain, nível 7 (pede F2): espada da F1 (FOR 10), armadura da F1 (9+9), sem bota
const espada = { id: 'it_esp', nome: 'Espada curta', tipo: 'arma', equipado: true, faixa: 1, bonus: { FOR: 10 } };
const armad = { id: 'it_arm', nome: 'Gibão', tipo: 'armadura', equipado: true, faixa: 1, bonus: { DFF: 9, DFM: 9 } };
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 7, itens: [espada, armad] });
// Lia, nível 7: tudo da F2 e com melhoria; a bota também
const lia = Object.assign(R.personagemPadrao('Lia'), { id: 'pc_lia', nome: 'Lia', level: 7, itens: [
  { id: 'l1', nome: 'Lança', tipo: 'arma', equipado: true, faixa: 2, mat: 3, melhoria: 5, bonus: { FOR: 30 } },
  { id: 'l2', nome: 'Cota', tipo: 'armadura', equipado: true, faixa: 2, mat: 3, melhoria: 5, bonus: { DFF: 16, DFM: 15 } },
  { id: 'l3', nome: 'Bota de couro', tipo: 'vestimenta', equipado: true, faixa: 2, mat: 3, melhoria: 5, bonus: { ESQ: 19 } }] });
// Rato: sem equipamento
const rato = Object.assign(R.personagemPadrao('Rato'), { id: 'pc_rato', nome: 'Rato', level: 7, itens: [] });

/* ---------------- as contas ---------------- */
const fd = Fz.forcaDe(dain, cfg), fl = Fz.forcaDe(lia, cfg), fr = Fz.forcaDe(rato, cfg);
const pts = R.calcular(dain, cfg).total;
ok(fd.faixa === 2 && fd.nivel === 7, 'nível 7 pede a F2');
ok(fd.atr.quer === Math.round(pts) && fd.atr.cor === 'normal', 'só atributo: os pontos do nível (no automático, igual ao esperado): ' + j(fd.atr));
ok(j(fd.pecas.map(x => [x.peca, x.tem, x.quer, x.atrasada, x.falta])) === j([['arma', 10, 14, true, false], ['armadura', 18, 26, true, false], ['bota', 0, 14, true, true]]), 'as peças: arma 10/14, armadura 18/26, falta a bota (14): ' + j(fd.pecas.map(x => [x.peca, x.tem, x.quer])));
ok(fd.total.tem === fd.atr.tem + 28 && fd.total.quer === fd.atr.quer + 54 && fd.atrasadas === 3, 'atributo + equipamento soma as peças');
ok(fd.total.cor === (fd.total.pct <= -10 ? 'fraco' : 'normal'), 'a cor segue os 10%: ' + j(fd.total));
ok(fl.atrasadas === 0 && fl.total.cor === 'forte', 'a Lia, com tudo da F2, +5 e uma lança forte: nada atrasado, verde: ' + j(fl.total));
ok(!fr.usaEq && fr.total === null && fr.pecas.length === 0, 'sem arma nem armadura: só a comparação de atributo');
ok(Fz.cor(110, 100) === 'forte' && Fz.cor(109, 100) === 'normal' && Fz.cor(90, 100) === 'fraco' && Fz.cor(91, 100) === 'normal', 'as cores: 10% acima = verde, 10% abaixo = vermelho, no meio = branco');
// um atributo livre abaixo do nível fica vermelho na comparação só de atributo
{ const p = Object.assign(R.personagemPadrao('Kai'), { level: 7, modoAtr: 'livre', atrLivre: { FOR: 5, DES: 5, VIT: 5, CAN: 5, AGI: 5 } }), f = Fz.forcaDe(p, cfg);
  ok(f.atr.tem === 25 && (f.atr.quer > 28 ? f.atr.cor === 'fraco' : true), 'os pontos livres que faltam distribuir: ' + j(f.atr)); }

/* ---------------- subir para a faixa ---------------- */
{ const s = Fz.subirFaixa(espada, 7, 2, 2, 3);
  ok(s.it && s.it.faixa === 2 && s.it.mat === 2 && s.it.melhoria === 3 && s.it.bonus.FOR === 14 + 3 && espada.faixa === 1, 'a espada para a F2, Q2 +3: FOR 17 (14 + 3×1); a original não muda: ' + j(s));
  ok(Fz.subirFaixa(espada, 7, 2, 1, 4).erro === 'Q1 sobe até +2.', 'a melhoria passa do material: erro');
  ok(/material/.test(Fz.subirFaixa(espada, 7, 2, null, 2).erro), 'melhoria sem material: pede o material');
  const s0 = Fz.subirFaixa(armad, 7, 2, null, 0);
  ok(s0.it.faixa === 2 && s0.it.bonus.DFF + s0.it.bonus.DFM === 26 && s0.it.bonus.DFF >= 9 && s0.it.bonus.DFM >= 9, 'a armadura sem melhoria: o total vai para 26');
  const forte = Object.assign({}, espada, { bonus: { FOR: 30 } }), sf = Fz.subirFaixa(forte, 7, 2, 3, 0);
  ok(sf.it.bonus.FOR === 30, 'número acima da faixa não desce'); }

/* ---------------- os lembretes ---------------- */
ok(Lb.itensDe(null)[1].id === 'equip' && Lb.itensDe(null).length === 17, 'o passo novo é o 2º da lista de costume (17 itens)');
{ const l218 = { pv: 3, itens: [{ id: 'fichas', t: 'Vida', ir: 'fichas', p: 'fichas' }, { id: 'aptidoes', t: 'Apt', ir: 'fichas', p: 'aptidoes' }, { id: 'missoes', t: 'Mis', ir: 'missoes', p: 'missoes' }] };
  ok(j(Lb.itensDe(l218).map(i => i.id)) === j(['fichas', 'aptidoes', 'equip', 'missoes']), 'a lista do lote 218 ganha o passo logo depois das Fichas: ' + j(Lb.itensDe(l218).map(i => i.id))); }

/* ---------------- a página ---------------- */
const estado = JSON.stringify({ v: 1, cfg, personagens: [dain, lia, rato], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-l219', w: 1366, h: 800, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);

  await passo('o aviso na ficha', async () => {
    const av = P.locator('#ficha .fz-aviso');
    ok(await av.isVisible(), 'o aviso grande no alto da ficha do Dain');
    const tx = await av.innerText();
    ok(/Equipamento atrasado para o nível 7 \(pede F2\)/.test(tx) && /Espada curta \(F1\)/.test(tx) && /falta bota/.test(tx), 'diz o nível, a faixa e as peças: ' + tx.replace(/\s+/g, ' '));
    await foto('l219-aviso');
    await P.evaluate(() => { S.sel = 'pc_lia'; render(); }); await w(300);
    ok(await P.locator('#ficha .fz-aviso').count() === 0, 'na ficha da Lia (em dia), sem aviso');
    await P.evaluate(() => { S.sel = 'pc_dain'; render(); }); await w(300);
  });

  await passo('a tabela do grupo', async () => {
    await P.locator('#ficha [data-fzgrupo]').click(); await w(400);
    ok(await P.locator('dialog.lbp[open] .fz-tab').isVisible(), '"Ver o grupo e subir" abre a tabela');
    const linha = n => P.locator('dialog.lbp tr[data-fzpc="' + n + '"]');
    ok(await linha('pc_lia').locator('.fz-forte').count() === 1, 'a Lia em verde (atributo + equipamento)');
    ok(await linha('pc_dain').locator('.fz-fraco, .fz-normal').count() === 2 && /Subir para a F2/.test(await linha('pc_dain').innerText()), 'o Dain com o "Subir para a F2"');
    ok(/sem equipamento na regra/.test(await linha('pc_rato').innerText()), 'o Rato: só o atributo');
    await foto('l219-tabela');
    await linha('pc_dain').locator('[data-fzsubir="pc_dain|it_esp"]').click(); await w(200);
    const f = P.locator('dialog.lbp .fz-form');
    ok(await f.isVisible() && await f.locator('[data-fzmat]').count() === 1 && await f.locator('[data-fzmelh]').count() === 1, 'pergunta o material e a melhoria');
    await f.locator('[data-fzmat]').selectOption('1'); await f.locator('[data-fzmelh]').selectOption('4');
    await f.locator('[data-fzok]').click(); await w(200);
    ok(/Q1 sobe até \+2/.test(await f.innerText()), 'Q1 com +4: avisa e não grava');
    await f.locator('[data-fzmat]').selectOption('2');
    await f.locator('[data-fzok]').click(); await w(400);
    await foto('l219-subiu');
    let it = await P.evaluate(() => S.personagens[0].itens.find(x => x.id === 'it_esp'));
    ok(it.faixa === 2 && it.mat === 2 && it.melhoria === 4 && it.bonus.FOR === 18, 'subiu: F2, Q2, +4, FOR 18: ' + JSON.stringify(it));
    ok(!(await linha('pc_dain').locator('[data-fzsubir="pc_dain|it_esp"]').count()), 'a espada sai das atrasadas');
    await P.locator('.toast button', { hasText: 'Desfazer' }).last().click(); await w(400);
    it = await P.evaluate(() => S.personagens[0].itens.find(x => x.id === 'it_esp'));
    ok(it.faixa === 1 && it.bonus.FOR === 10, 'Desfazer volta a espada');
    await P.locator('dialog.lbp .lbp-f button.pri').click(); await w(400);
    ok(await P.locator('dialog.lbp').count() === 0 && await P.locator('#ficha .fz-aviso').isVisible(), 'fechar volta para a ficha');
  });

  await passo('(lote 222) o botão Força do grupo', async () => {
    ok(await P.locator('#btnForca').isVisible(), 'o botão "Força do grupo" no alto das Fichas');
    await P.locator('#btnForca').click(); await w(400);
    ok(await P.locator('dialog.lbp[open] .fz-tab').isVisible() && await P.locator('dialog.lbp tr[data-fzpc]').count() === 3, 'abre a tabela do grupo');
    await foto('l222-botao');
    await P.locator('dialog.lbp .lbp-f button.pri').click(); await w(300);
  });

  await passo('o passo dos lembretes', async () => {
    await P.evaluate(() => FichasLembretes.abrir({ passos: [{ id: 'equip', p: 'equip', n: 'Equipamentos e força do grupo', t: 'x' }], de: 1, total: 13 })); await w(400);
    ok(await P.locator('dialog.lbp h2').innerText() === 'Equipamentos e força do grupo' && await P.locator('dialog.lbp .fz-tab').isVisible(), 'o passo "equip" mostra a mesma tabela');
    await P.locator('dialog.lbp .lbp-f button', { hasText: 'Parar' }).click(); await w(300);
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
