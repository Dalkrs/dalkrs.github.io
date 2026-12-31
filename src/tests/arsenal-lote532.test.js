// Lote 532: o Arsenal e a Forja na página, sem mesa (tela de 1366 × 768, a do Bruno).
const { start, checker } = require('./lib');
const { ok, end } = checker(); const F = process.env.FOTOS;
(async () => {
  const t = await start(), d = await t.device({ name: 'arsenal', w: 1366, h: 768 }), P = d.page; P.setDefaultTimeout(9000);
  const w = ms => P.waitForTimeout(ms), foto = n => (F ? P.screenshot({ path: F + '/ars-' + n + '.png' }) : null), E = (f, a) => P.evaluate(f, a);
  const passo = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ' — parou: ' + String(e.message).split('\n')[0]); await foto('erro'); } };
  await P.goto(t.base + 'fichas/?debug', { waitUntil: 'load' }); await w(700);
  await E(() => {
    const b = personagemPadrao('Selene Vaz', 'Humana', 'C', 5); b.itens = [{ id: 'esp', nome: 'Espada curta', tipo: 'arma', atr: 'FOR', faixa: 1, equipado: true, bonus: { FOR: 10, DES: 13, AGI: 12 } }];
    const c = personagemPadrao('Kairo', 'Anão', 'C', 12); c.itens = []; S.personagens = [b, c]; S.sel = b.id; save(); render();
  }); await w(300);
  await P.goto(t.base + 'fichas/?arsenal&debug', { waitUntil: 'load' }); await w(700);
  await passo('a tela', async () => {
    ok(await P.locator('.ar-pes').count() === 2 && await P.locator('#topbar').isHidden(), 'as duas pessoas, e só o Arsenal na página');
    ok(await P.locator('.ar-peca[data-arit="esp"].s-certo').count() === 1, 'a espada no valor certo');
    await foto('1-tela');
  });
  await passo('a Forja', async () => {
    await P.locator('[data-arforja="pc"]').click(); await w(200); await foto('2-peca');
    await P.locator('[data-fj="peca"][data-v="arma"]').click(); await w(100); await foto('3-nivel');
    ok(await P.locator('[data-fj="faixa"].on').getAttribute('data-v') === '1', 'já vem na faixa do nível da pessoa');
    await P.locator('[data-fa]').click(); await P.locator('[data-fj="dano"][data-v="CAN"]').click(); await w(100); await foto('4-numeros');
    ok(/No valor certo/.test(await P.locator('.fj-luz').innerText()), 'os números já vêm certos');
    await P.locator('[data-fjm="CAN"][data-d="1"]').click(); ok(/Forte/.test(await P.locator('.fj-luz').innerText()), 'passou da régua: Forte'); await P.locator('[data-fjauto]').click();
    await P.locator('[data-fa]').click(); await P.locator('[data-fjnovo]').click();
    await P.locator('[data-fj="eq"][data-v="mesmo"]').click(); await P.locator('[data-fj="eg"][data-v="1"]').click(); await foto('mesmo'); ok(await P.locator('[data-fj="en"].on').innerText() === 'No 3º golpe', 'no 3º golpe no mesmo alvo'); await P.locator('[data-fj="eq"][data-v="cada"]').click(); await P.locator('[data-fj="ek"][data-v="cond"]').click(); await P.locator('[data-fjc]').selectOption('fogo'); await P.locator('[data-fjr]').fill('2'); await w(100); await foto('5-efeito');
    await P.locator('[data-fjesim]').click(); ok(/A cada 3 acertos: põe Queimando por 2 rodadas no alvo/.test(await P.locator('.fj-ef').innerText()), 'o efeito em uma frase — ' + await P.locator('.fj-ef span').first().innerText());
    ok(await P.locator('.fj-falta').innerText() === 'Falta o nome' && await P.locator('[data-fg]').isDisabled(), 'o que falta, em amarelo');
    await P.locator('.fj-falta').click(); await P.locator('[data-fjnome]').fill('Cajado da Brasa'); await w(100); await foto('6-nome');
    await P.locator('[data-fa]').click(); await w(300);
    const r = await E(() => ({ n: S.personagens[0].itens.length, i: S.personagens[0].itens.find(x => x.nome === 'Cajado da Brasa'), b: FichasArsenal.bibDe() }));
    ok(r.i && r.i.bonus.CAN === 10 && r.i.equipado && r.i.ef.length === 1 && r.b.length === 1 && r.i.md === r.b[0].id, 'entrou na ficha, equipada, e no Arsenal'); await foto('7-depois');
  });
  await passo('pai e filho', async () => {
    await P.locator('[data-arpes]').nth(1).click(); await P.locator('.ar-mod [data-ardar]').first().click(); await w(200);
    ok(await E(() => S.personagens[1].itens.length === 1), 'dar o modelo a outra pessoa');
    // a do Kairo é reforjada; a da Selene segue
    await P.locator('[data-ared]').first().click(); await P.locator('[data-fjp="4"]').click(); await P.locator('[data-fjnome]').fill('Cajado do Kairo'); await P.locator('[data-fa]').click(); await w(250);
    ok(/Reforjada/.test(await P.locator('.ar-corpo').innerText()), 'mudou à mão: Reforjada');
    await P.locator('[data-arver]').first().click(); await P.locator('[data-ve]').click(); await P.locator('[data-fjp="2"]').click(); await P.locator('[data-fjm="AGI"][data-d="-1"]').click(); await P.locator('[data-fg]').click(); await w(300);
    const r = await E(() => [S.personagens[0].itens.find(x => x.md).bonus.AGI, S.personagens[1].itens[0].bonus.AGI, FichasArsenal.bibDe()[0].bonus.AGI, document.body.innerText]);
    ok(r[0] === r[2] && r[1] === r[2] + 1, 'o modelo muda quem o segue e não a reforjada — ' + r.slice(0, 3)); ok(/Não mudou: Cajado do Kairo \(Kairo, reforjada\)/.test(r[3]), 'e o aviso diz quem não mudou');
    await P.getByText('Desfazer').last().click(); await w(200); ok(await E(() => FichasArsenal.bibDe()[0].bonus.AGI === S.personagens[1].itens[0].bonus.AGI), 'o Desfazer volta tudo');
    await P.locator('[data-armais]').first().click(); await foto('8-mais'); await P.locator('[data-mv]').click(); await w(200); ok(await E(() => S.personagens[1].itens[0].nome === 'Cajado da Brasa'), 'voltar ao modelo');
  });
  await passo('evoluir', async () => {
    ok(await P.locator('.ar-peca.s-fraco, [data-arevo]').count() > 0, 'no nível 12, a peça F1 pede para evoluir'); await P.locator('[data-arevo]').first().click(); await w(200);
    const r = await E(() => { const it = S.personagens[1].itens[0]; return [it.bonus.CAN, it.faixa, TC.arsenal.estado(it)]; }); ok(r[0] === 22 && r[1] === 3 && r[2] === 'melhorada', 'evoluiu e ficou Melhorada — ' + r);
  });
  await passo('subiu de nível', async () => {
    ok(!await P.locator('.ar-nivel').count(), 'a primeira vez não cobra ninguém');
    await E(() => { S.personagens[0].level = 6; save(); render(); }); await w(400); await foto('9-nivel');
    ok(!await P.locator('.ar-nivel').count() && !await P.locator('#arSelo').count(), '(lote 546) subir de nível não abre nada sozinho'); await P.goto(t.base + 'fichas/?arsenal', { waitUntil: 'load' }); await w(900);
    ok(await P.locator('[data-arpend]').count() === 1, 'fica a marca no Arsenal'); await P.locator('[data-arpend]').click(); await w(200); ok(/Selene Vaz foi do nível 5 para o 6/.test(await P.locator('.ar-nivel').innerText()), 'e ela abre o antes e depois');
    await P.locator('[data-ntodas], [data-nevo]').first().click(); await w(200); ok(/já serve/.test(await P.locator('.ar-nivel').innerText()) || await P.locator('[data-nevo]').count() < 2, 'evoluir tira da lista'); while (await P.locator('[data-nevo]').count()) { await P.locator('[data-nevo]').first().click(); await w(150); }
    await P.locator('[data-nok]').click(); await w(250); ok(!await P.locator('.ar-nivel').count() && !await P.locator('[data-arpend]').count(), '"Eu atualizei" apaga a marca');
  });
  await passo('na ficha', async () => {
    await P.addInitScript(() => { try { localStorage.removeItem('tinycats:testes-ficha-editar'); } catch (e) { /* nada */ } }); await P.goto(t.base + 'fichas/?debug', { waitUntil: 'load' }); await w(800); await E(() => { S.abaFicha = 'bolsas'; render(); }); await w(300); await foto('10-ficha');
    ok(/A cada 3 acertos/.test(await P.locator('#painelItens').innerText()) , 'o cartão da ficha mostra o efeito'); await P.locator('[data-act="additem"]').click(); await w(200); ok(await P.locator('.wz.fj').count() === 1, 'o "+ Item" abre a Forja');
  });
  const er = t.errs.filter(x => !/favicon|fonts\.g/.test(x)); ok(!er.length, 'sem erros: ' + er.slice(0, 3).join(' | '));
  await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
