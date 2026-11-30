// Fichas, lote 217 (sem mesa: quem usa a página mestra): as janelinhas dos lembretes do mestre, passo a passo, com
// dados de verdade — o ferimento que sara e o bônus que acaba, a leitura (Ler), as aptidões (o quadro), o
// relacionamento (+10) e o que entrou sozinho (o prêmio do livro). Desfazer volta.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const R = require('../../tc/rules.js');
const L = require('../../tc/leitura.js');
const livro = L.livroDe({ id: 'lv_r', nome: 'Tratado das Runas', total: 100, dado: '1d2', fixa: 58, metas: [{ id: 'mt_a', em: 50, tipo: 'conhecimento', nome: 'Runas antigas' }] });
const dain = Object.assign(R.personagemPadrao('Dain'), { id: 'pc_dain', nome: 'Dain', level: 3, recursos: [{ id: 'hp', nome: 'HP', fml: '50' }],
  leitura: [L.copiaDoLivro(livro, 'lc_1')],
  estado: { fer: { f1: { p: 'bracoE', t: 'corte', g: 1 } }, tmp: { t1: { n: 'Ensopado', k: 'VIT', v: 3 } }, apt: [{ id: 'ap1', n: 'Rastreio', nv: 1, xp: 10, max: 10 }],
    rels: { r1: { nome: 'Lia', v: 5, o: 0 } } } });
const estado = JSON.stringify({ v: 1, cfg: R.cfgPadrao(), personagens: [dain], situacoes: [], tabelas: [], log: [], sel: 'pc_dain', selSit: null, aba: 'fichas', grupos: [] });

(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'fichas-l217', w: 1366, h: 768, seed: { urgm_calc_atributos_v1: estado, 'tc:leituraBib': JSON.stringify([livro]) } });
  const w = ms => P.waitForTimeout(ms);
  const j = JSON.stringify;
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } };
  const titulo = () => P.locator('dialog.lbp h2').innerText();
  const corpo = () => P.locator('dialog.lbp .lbp-b').innerText();
  const feito = async () => { await P.locator('dialog.lbp .lbp-f button.pri').click(); await w(300); };
  const est = () => P.evaluate(() => JSON.parse(JSON.stringify(S.personagens[0])));
  await P.goto(t.base + 'fichas/', { waitUntil: 'load' }); await w(1200);
  await P.evaluate(() => FichasLembretes.abrir({ passos: ['leitura', 'aptidoes', 'ferimentos', 'relacoes', 'conferencia'].map(p => ({ id: p, p, n: p, t: p })), de: 0, total: 5 }));
  await w(400);

  await passo('leitura', async () => {
    ok(await titulo() === 'leitura' && /Tratado das Runas/.test(await corpo()) && /Ler · 1d2\+58/.test(await corpo()), 'a leitura do Dain, com o "Ler"');
    await P.locator('[data-lbler]').click(); await w(400);
    const d = await est();
    ok([59, 60].includes(d.leitura[0].pts) && new RegExp(d.leitura[0].pts + ' / 100').test(await corpo()), 'Ler: 1d2+58, e a janela mostra a barra nova');
    await feito();
  });
  await passo('aptidões', async () => {
    ok(/Rastreio/.test(await corpo()), 'o quadro das aptidões');
    const sobe = P.locator('dialog.lbp [data-aptsobe]');
    if (await sobe.count()) { await sobe.first().click(); await w(500); ok(await P.evaluate(() => S.personagens[0].estado.apt.find(a => a.id === 'ap1').nv) === 2, '"Subir" a aptidão cheia, pela janelinha'); }
    else ok(false, 'o botão de subir a aptidão cheia');
    await feito();
  });
  await passo('ferimentos', async () => {
    const tx = await corpo();
    ok(/Ferimento:/.test(tx) && /Bônus: Ensopado · VIT \+3/.test(tx), 'o ferimento aberto e o bônus temporário');
    await P.locator('[data-lbcura]').click(); await w(300);
    await P.locator('[data-lbtmp]').click(); await w(300);
    let d = await est();
    ok(!d.estado.fer.f1 && !d.estado.tmp.t1 && /Ninguém tem ferimento/.test(await corpo()), 'Curado e Acabou: saem da ficha');
    await P.locator('.toast button', { hasText: 'Desfazer' }).last().click(); await w(300);
    d = await est();
    ok(d.estado.tmp.t1 && /Ensopado/.test(await corpo()), 'Desfazer volta o bônus (e a janela mostra)');
    await feito();
  });
  await passo('relações', async () => {
    ok(/Lia/.test(await corpo()), 'o relacionamento com a Lia');
    await P.locator('[data-lbrel$="|10"]').click(); await w(300);
    ok(await P.evaluate(() => S.personagens[0].estado.rels.r1.v) === 15, '+10: de 5 para 15');
    await feito();
  });
  await passo('conferência', async () => {
    ok(/Do livro “Tratado das Runas” \(meta 50\): Conhecimento: Runas antigas/.test(await corpo()), 'o prêmio que entrou sozinho (o conhecimento do livro)');
    await feito();
    ok(await P.locator('dialog.lbp').count() === 0, 'no fim, a janela fecha');
  });
  const erros = t.errs.filter(x => !/favicon/i.test(x));
  if (erros.length) console.log(erros.slice(0, 6).join('\n'));
  ok(erros.length === 0, 'sem erros no console');
  await t.close();
  end();
})().catch(e => { console.error(e); process.exit(1); });
