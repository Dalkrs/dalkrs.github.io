// Fichas, lote 220 (sem mesa): os pontos parados no passo "Vida, XP e nível" dos lembretes — só aviso.
//   · quem joga (atributos no modo livre): "X pontos de atributo para distribuir"; ao subir de nível, o aviso diz quantos
//     pontos novos ficaram; a ficha não muda sozinha;
//   · automático (os NPCs): onde o nível pôs os pontos;
//   · os pontos de árvore: os de nível que faltam dar (abaixo do teto) e os sem gastar.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const cfg = R.cfgPadrao();
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3, modoAtr: 'livre', atrLivre: { FOR: 5, DES: 5, VIT: 5, CAN: 0, AGI: 5 },
  recursos: [{ id: 'hp', nome: 'HP', fml: '50' }], estado: { xp: { v: 999 } }, skills: { arvores: [], pontos: { pc: 6 }, alocados: {} } });
const kai = Object.assign(R.personagemPadrao('Kai'), { id: 'pc_kai', nome: 'Kai', level: 3, recursos: [{ id: 'hp', nome: 'HP', fml: '40' }], skills: { arvores: [], pontos: { pc: 10 }, alocados: {} } });
const estado = JSON.stringify({ v: 1, cfg, personagens: [dain, kai], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });

(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-l220', w: 1366, h: 800, seed: { urgm_calc_atributos_v1: estado } });
  const w = ms => P.waitForTimeout(ms);
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const foto = async nome => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await P.evaluate(() => { S.bib = { nome: 'x', pools: [{ id: 'pc', nome: 'Classe', cor: '#585550', padrao: 6 }] }; render(); });
  const lim = await P.evaluate(() => calcular(S.personagens[0]).limite);

  await passo('os pontos parados', async () => {
    await P.evaluate(() => FichasLembretes.abrir({ passos: [{ id: 'fichas', p: 'fichas', n: 'Vida, XP e nível', t: 'x' }], de: 0, total: 1 })); await w(400);
    const d = await P.locator('dialog.lbp tr[data-lbpts="pc_dain"]').innerText(), k = await P.locator('dialog.lbp tr[data-lbpts="pc_kai"]').innerText();
    const falta = lim - 20;
    ok(new RegExp(String(falta).replace('.', ',?\\.?') + ' pontos? de atributo para distribuir').test(d) || new RegExp(falta + ' pontos? de atributo para distribuir').test(d), 'o Dain (livre): ' + falta + ' pontos de atributo para distribuir: ' + d.replace(/\s+/g, ' '));
    ok(/Classe:/.test(d) && /faltam dar 4 pontos de nível \(teto 10\)/.test(d) && /6 sem gastar/.test(d), 'a Classe: faltam 4 para o teto do nível 3 (10) e 6 sem gastar');
    ok(/Atributos no automático — no nível 3 entraram: /.test(k) && /FOR \+/.test(k), 'o Kai (automático): onde o nível pôs os pontos: ' + k.replace(/\s+/g, ' '));
    ok(/Pontos parados:.*Dain/.test(await P.locator('dialog.lbp .lbp-pts-aviso').innerText()), 'em cima, quem tem pontos parados');
    await foto('l220-pontos');
  });

  await passo('subir de nível', async () => {
    const sobe = P.locator('dialog.lbp [data-lbsobe="pc_dain"]');
    if (!(await sobe.count())) { ok(false, 'o "Subir para o 4"'); return; }
    await sobe.click(); await w(400);
    const msg = await P.locator('.toast').last().innerText();
    const n = await P.evaluate(() => { const c = calcular(S.personagens[0]); return Math.round((c.limite - c.usados) * 10) / 10; });
    ok(/subiu para o nível 4\./.test(msg) && new RegExp(n + ' pontos novos de atributo para distribuir').test(msg.replace(',', '.')), 'o aviso diz os pontos novos (' + n + '): ' + msg);
    const a = await P.evaluate(() => S.personagens[0].atrLivre);
    ok(JSON.stringify(a) === JSON.stringify({ FOR: 5, DES: 5, VIT: 5, CAN: 0, AGI: 5 }), 'a ficha não distribui sozinha');
    await P.locator('dialog.lbp .lbp-f button', { hasText: 'Parar' }).click(); await w(300);
  });

  const fora = t.errs.filter(e => !/favicon|fonts\.g/i.test(e));
  if (fora.length) console.log('CONSOLE:\n' + fora.slice(0, 8).join('\n'));
  ok(fora.length === 0, 'sem erros no console');
  await t.close(); end();
})();
