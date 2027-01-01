// Lote 591: o mestre escolhe as salas do térreo no gerador de interior.
const fs = require('fs'), { start, checker } = require('./lib'), { ok, end } = checker(), F = process.env.FOTOS, j = JSON.stringify;
(async () => {
  const t = await start(), d = await t.device({ name: 'terreo', w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page, E = (f, a) => P.evaluate(f, a), erros = []; P.on('pageerror', e => erros.push(e.message));
  await P.goto(t.base + 'cenas/?debug&fora', { waitUntil: 'load' }); await P.waitForFunction(() => window.__tc && __tc.Store.scene()); await E(() => Pacotes.ger());
  const f557 = fs.readFileSync(__dirname + '/plantas-lote557.test.js', 'utf8'), i0 = f557.indexOf('await E(() => { const DONO'), i1 = f557.indexOf('\n  });', i0); await P.evaluate('(' + f557.slice(i0 + 8, i1) + '\n  })()');
  const r = await E(() => {
    const X = /^(corredor|passagem|vao|patio|patioServico|patioTreino|horto)$/, out = { preso: 0, b0: {}, n: 0, certo: 0, faltou: 0, ruim: {}, dif: [], ms: 0 }, sem = (l, x) => { const k = l.indexOf(x); return k < 0 ? l : l.filter((_, i) => i !== k); };
    for (const k of Object.keys(Interior.PLANTAS).filter(z => !Interior.PLANTAS[z].so)) for (const T of [[6, 5], [8, 7], [12, 10]]) for (const rc of ['', 'L', 'U']) for (let s = 1; s <= 3; s++) {
      const o = { tipo: k, w: T[0], h: T[1], p: rc && T[0] > 6 ? 's' : 'snol'[s % 4], seed: s * 71, livre: true, recorte: rc && T[0] > 6 ? ModelosPlanta.Contorno.sorteia(Math.random, T[1], T[0], rc) : '' }, base = Interior.gerar(Object.assign({ andares: { cima: 1 } }, o)), l = base.salas.map(z => z.papel).filter(z => !X.test(z)), ult = l[l.length - 1];
      for (const y of confere(base)) { const c = y.replace(/\d+/g, '#'); out.b0[c] = (out.b0[c] || 0) + 1; }
      for (const ped of [l, sem(l, ult), sem(l, l[1] || l[0]), l.concat('quarto'), l.concat(['biblioteca', 'banheiro']), sem(sem(l, ult), l[1]).concat(['salaJogos', 'escritorio']), ['salao', 'cozinha', 'banheiro', 'escritorio', 'deposito']]) {
        if (!ped.length) continue; const t0 = performance.now(), p = Interior.gerar(Object.assign({ andares: { cima: 1, porao: 1, salas: { 0: ped } } }, o)); out.ms = Math.max(out.ms, performance.now() - t0); out.n++;
        const jun = new Set(); for (let i = 0; i < p.passos.length; i += 2) { const id = c => { const [x, y] = c.split(',').map(Number); return p.salas.findIndex(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h); }, a = id(p.passos[i]), b = id(p.passos[i + 1]); if (a >= 0 && b >= 0 && a !== b && p.salas[a].papel === p.salas[b].papel) jun.add(Math.max(a, b)); }
        { const v = new Set([0]), id = c => { const [x, y] = c.split(',').map(Number); return p.salas.findIndex(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h); }, L = p.paredes.filter(w => w.porta).map(w => w.salas); for (let i = 0; i < p.passos.length; i += 2) L.push([id(p.passos[i]), id(p.passos[i + 1])]); for (let m = 1; m;) { m = 0; for (const [a, b] of L) if (v.has(a) !== v.has(b)) { v.add(a); v.add(b); m = 1; } } if (p.salas.some((z, i) => z.papel !== 'vao' && !v.has(i))) out.preso++; }
        const tem = p.salas.filter((_, i) => !jun.has(i)).map(z => z.papel).filter(z => !X.test(z)), falta = ped.slice(), mais = []; for (const z of tem) { const q = falta.indexOf(z); if (q < 0) mais.push(z); else falta.splice(q, 1); }
        if ((p.faltou || []).length) out.faltou++; else if (!falta.length && !mais.length) out.certo++; else if (out.dif.length < 6) out.dif.push([k, T.join('x'), rc, p.modelo, 'falta ' + falta, 'mais ' + mais]);
        for (const y of confere(p)) { const c = y.replace(/\d+/g, '#'); (out.ruim[c] = out.ruim[c] || []).push(k + T + rc + '/' + p.modelo); }
      } }
    for (const c in out.ruim) out.ruim[c] = [out.ruim[c].length].concat(out.ruim[c].slice(0, 2)); return out; });
  if (process.env.V) console.log(j(r)); ok(r.certo + r.faltou >= r.n * 0.97, `o térreo sai com as salas pedidas: ${r.certo} de ${r.n} (não couberam: ${r.faltou})`); ok(Object.values(r.ruim).reduce((s, x) => s + x[0], 0) <= r.n * 0.03, 'e quase nunca se atravessa um cômodo particular'); ok(!r.preso, 'nenhum cômodo fica sem porta: ' + r.preso);
  // a janela
  await E(() => { App.opt.intTipo = 'hospedaria'; App.opt.intTam = 'grande'; App.opt.intAnd = { cima: 1, porao: 0 }; Gerador.abrir('interior'); }); await P.waitForSelector('#int-l-t', { timeout: 15000 }); await P.waitForTimeout(900);
  const chips = () => P.locator('#int-l-t .and-chip > span').allInnerTexts(), um = await chips(); ok(um.length >= 2, 'o térreo mostra as salas da planta: ' + um.join(', ')); ok(await P.locator('.and-ls .and-l').count() === 2, 'o 1º andar e o térreo');
  await P.locator('#int-mais-t').selectOption('biblioteca'); await P.waitForTimeout(900); const dois = await chips(); ok(dois.length === um.length + 1 && dois.includes('Biblioteca'), 'pôs a biblioteca'); ok(await P.locator('#int-tema-t').inputValue() === 'meu', 'e agora a lista é do mestre');
  await P.locator('#int-l-t').scrollIntoViewIfNeeded(); if (F) await P.screenshot({ path: F + '/t591-a.png' });
  await P.locator('#int-l-t .and-x').last().click(); await P.waitForTimeout(700); ok((await chips()).length === um.length, 'tirou'); await P.locator('#int-tema-t').selectOption(''); await P.waitForTimeout(700); ok(await P.locator('#int-tema-t').inputValue() === '' && (await chips()).join() === um.join(), 'voltou ao que a planta traz');
  ok(!erros.length, 'sem erro: ' + erros.slice(0, 3)); await t.stop?.(); end();
})().catch(e => { console.error(e); process.exit(1); });
