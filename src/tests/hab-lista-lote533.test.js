// Lote 533: o criador de habilidades com tudo numa tela, a sorte, e a lista "O que falta" (tela de 1366 × 768).
const { start, checker } = require('./lib');
const { ok, end } = checker(); const F = process.env.FOTOS;
(async () => {
  const t = await start(), d = await t.device({ name: 'hab', w: 1366, h: 768 }), P = d.page; P.setDefaultTimeout(9000);
  const w = ms => P.waitForTimeout(ms), foto = n => (F ? P.screenshot({ path: F + '/h533-' + n + '.png' }) : null), E = (f, a) => P.evaluate(f, a);
  await P.addInitScript(() => { try { localStorage.removeItem('tinycats:testes-ficha-editar'); } catch (e) { /* nada */ } });
  await P.goto(t.base + 'fichas/?habilidades&debug', { waitUntil: 'load' }); await w(800);
  try {
    await P.locator('[data-bnova]').click(); await w(300); await foto('1-novo');
    ok(await P.locator('.wz-sech').count() === 7 && await P.locator('.wz-sech.on').count() === 1, 'tudo dela na lista, uma parte aberta'); ok(!await P.locator('.wz-sech.falta:not(.on)').count(), 'nada amarelo antes de passar por lá');
    await P.locator('[data-wzt="nome"]').fill('Bola de Brasa'); await P.locator('.wz-sech[data-ir="2"]').click(); await w(150); await P.locator('.wz-corpo [data-wz="ef"][data-v="dano"]').click(); await w(150); await foto('2-faz');
    await P.locator('.wz-sech[data-ir="4"]').click(); await w(150); await P.locator('[data-wz="dd"][data-v="1"]').click(); await w(100); await P.locator('[data-num="ddn"][data-d="1"]').click(); await w(100);
    ok(/1d20: 12 ou mais/.test(await P.locator('.wz-lado').innerText()), 'a sorte entra no resumo'); await P.locator('.wz-sech[data-ir="5"]').click(); await w(150); await foto('3-graus');
    const faz = await P.locator('.wz-sech[data-ir="2"] span').innerText(); ok(/O dano não tem tipo/.test(faz) && /1d20/.test(await P.locator('.wz-sech[data-ir="4"] span').innerText()), 'cada linha diz o que falta ou o que foi escolhido');
    const am = await P.locator('.wz-sech.falta:not(.on)').allInnerTexts(); ok(am.some(x => /O dano não tem tipo/.test(x)), 'o que falta fica amarelo — ' + JSON.stringify(am));
    await P.locator('[data-wzmodo]').click(); await w(100); ok(await P.locator('.wz-passos').isVisible() && await P.locator('.wz-lista').isHidden(), '"Um passo por vez" volta ao de antes'); await P.locator('[data-wzmodo]').click();
    await P.locator('.wz-sech[data-ir="6"]').click(); await w(100); await P.locator('[data-wzvai]').click(); await w(400);
    ok(await E(() => { const b = FichasHabs.bibDe(); return b.length === 1 && b[0].sp.dd.n === 12 && b[0].sp.d === 1; }), 'criou, com a sorte guardada');
    // o que falta
    await E(() => { const b = personagemPadrao('Selene Vaz', 'Humana', 'C', 12); b.itens = [{ id: 'esp', nome: 'Espada curta', tipo: 'arma', atr: 'FOR', faixa: 1, equipado: true, bonus: { FOR: 10, DES: 13, AGI: 12 } }]; S.personagens = [b]; save(); render(); }); await w(300);
    const L = await E(() => FichasFalta.lista().map(x => x.t)); ok(L.length === 4 && /Espada curta/.test(L[0]) && /sem armadura/.test(L[1]) && /Bola de Brasa/.test(L[3]), 'a lista: ' + L.join(' | '));
    await E(() => FichasFalta.abrir()); await w(150); await foto('4-falta'); ok(/1 de 4/.test(await P.locator('.flt').innerText()), 'uma por vez'); await P.locator('[data-ff]').click(); await w(300); ok(await E(() => S.personagens[0].itens[0].faixa === 3) && /1 de 3/.test(await P.locator('.flt').innerText()), 'Evoluir resolve e já mostra a próxima');
    await P.locator('[data-fn]').click(); await w(100); ok(/sem botas/.test(await P.locator('.flt').innerText()) && await E(() => FichasFalta.lista().length === 2), '"Não precisa" tira da lista'); await P.locator('[data-fp]').click(); await w(80); ok(/Bola de Brasa/.test(await P.locator('.flt h2').innerText()), 'Pular vai para a próxima');
    await P.locator('[data-ff]').click(); await w(400); ok(await P.locator('.wz-corpo [data-wz="vin"]').count() > 0, 'Arrumar abre o criador no lugar certo'); await foto('5-arrumar'); await P.locator('.wz-sech[data-ir="2"]').click(); await P.locator('[data-wz="td"][data-v="forca"]').click(); await w(80); ok(/Dano tier I/.test(await P.locator('.wz-sech[data-ir="2"] span').innerText()), 'arrumou o tipo: a linha deixa de ser amarela'); await P.locator('[data-hok2]').click(); await w(500); ok(await E(() => FichasHabs.bibDe()[0].td === 'forca'), 'e salvou');
  } catch (x) { ok(false, 'parou: ' + String(x.message).split('\n').slice(0, 3).join(' ')); await foto('erro'); }
  const er = t.errs.filter(x => !/favicon|fonts\.g/.test(x)); ok(!er.length, 'sem erros: ' + er.slice(0, 3).join(' | '));
  await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
