// Lote 525: o criador de habilidades ocupa a tela inteira, inclusive o menu do site; "Tela cheia" esconde o navegador.
const { start, checker } = require('./lib'), { ok, end } = checker();
(async () => {
  const t = await start(), errs = [];
  for (const [nome, w, h] of [['bruno', 1366, 625], ['celular', 400, 800]]) {
    const { page: P } = await t.device({ name: nome, w, h, seed: { 'tinycats:aba': 'fichas', 'tinycats-tour': '1', 'tc:habBib': '[]' } }); P.on('pageerror', e => errs.push(e.message)); const foto = n => (process.env.FOTOS ? P.screenshot({ path: `${process.env.FOTOS}/f525-${nome}-${n}.png` }) : 0);
    await P.goto(t.base + '?debug', { waitUntil: 'load' }); await P.waitForTimeout(1500); await P.evaluate(() => document.querySelector('.stage iframe') && (document.querySelector('.stage iframe').src = 'fichas/?habilidades')); await P.waitForTimeout(2500);
    const F = P.frames().find(f => /habilidades/.test(f.url())); ok(!!F, 'abre as Habilidades dentro do site'); await F.locator('button', { hasText: /Nova habilidade/ }).first().click(); await P.waitForTimeout(400);
    const med = () => P.evaluate(() => { const f = document.querySelector('.stage iframe.tela-toda'); if (!f) return null; const r = f.getBoundingClientRect(), s = f.contentDocument.querySelector('.wz-tela .sheet').getBoundingClientRect(); return { r: [r.x, r.y, r.width, r.height].map(Math.round).join(), s: [s.x, s.y, s.width, s.height].map(Math.round).join(), topo: [document.elementFromPoint(5, 5), document.elementFromPoint(innerWidth - 5, 5), document.elementFromPoint(5, innerHeight - 5)].every(x => x === f) }; });
    const m = await med(); ok(m && m.r === `0,0,${w},${h}` && m.s === m.r && m.topo, nome + ': cobre tudo: ' + JSON.stringify(m)); await foto('nome');
    await F.fill('.wz-nome', 'Boneco'); const vai = () => F.locator('.wz-tela [data-wzvai]').click();
    for (let i = 0; i < 9 && !(await F.locator('[data-wz="ef"][data-v="inv"]').count()); i++) { await vai(); await P.waitForTimeout(120); } await F.locator('[data-wz="ef"][data-v="inv"]').click(); await foto('faz'); await F.locator('[data-wz="ef"][data-v="dano"]').click();
    for (let i = 0; i < 12 && !(await F.locator('.wz-final').count()); i++) {
      const z = await F.evaluate(() => { const g = s => document.querySelector('.wz-tela ' + s).getBoundingClientRect(), c = g('[data-wzcorpo]'); return { p: g('[data-wzvai]').bottom <= innerHeight, larg: document.querySelector('.wz-tela .sheet').scrollWidth <= innerWidth, corpo: Math.round(c.height), t: document.querySelector('.wz-p.on span').textContent }; });
      ok(z.p && z.larg, `${nome} · ${z.t}: os botões à vista e nada sai pelo lado: ${JSON.stringify(z)}`); if (/invoca|Graus|Onde/.test(z.t)) { if (/Atrib/.test(z.t)) { await F.locator('[data-wz="iak"][data-v="jogador"]').click(); } await foto(z.t.replace(/\W+/g, '')); } await vai(); await P.waitForTimeout(120);
    }
    if (nome === 'bruno') {
      const cheia = () => P.evaluate(() => !!document.fullscreenElement), b = F.locator('[data-cheia]'); if (await b.isVisible()) { await b.click(); await P.waitForTimeout(500); ok(await cheia() && /Sair/.test(await b.innerText()), 'Tela cheia: o navegador some'); } else console.log('(sem tela cheia neste navegador)');
      await vai(); await P.waitForTimeout(600); ok(!(await med()) && !(await cheia()), 'criou: o menu do site volta e a tela cheia acaba');
      await F.locator('button', { hasText: /Nova habilidade/ }).first().click(); await P.waitForTimeout(500); ok(await cheia(), 'da próxima vez já abre em tela cheia'); await F.locator('[data-cheia]').click(); await P.waitForTimeout(400); ok(!(await cheia()) && !!(await med()), 'sair da tela cheia não fecha o criador');
      await F.locator('.wz-tela [data-jx]').click(); await P.waitForTimeout(400); ok(await P.evaluate(() => !document.querySelector('.tela-toda')), 'Cancelar também devolve o menu'); await F.locator('button', { hasText: /Nova habilidade/ }).first().click(); await P.waitForTimeout(300); ok(!(await cheia()), 'e lembra que saiu');
    }
  }
  ok(!errs.length, 'sem erros: ' + errs.join(' | ')); await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
