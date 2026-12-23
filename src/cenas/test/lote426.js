// Bateria do lote 426 (as Cenas): as formas novas dos efeitos (prontas, mancha, à mão, quadrados), a cor, puxar a borda,
// os "Meus efeitos", as zonas e as auras novas, e o que o jogador pode mandar.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const w = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a), j = JSON.stringify;
  await ev(() => { const S = __tc.Store, sc = S.scene(); S.tx('limpa', () => { for (const c of ['effects', 'tokens']) for (const k of sc[c].slice()) S.del(c, k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); }); __tc.setSel([]); });
  const box = await page.locator('#cv').boundingBox();
  // da célula (em quadrados) para a tela
  const tela = async (x, y) => { const v = await ev(() => ({ v: Object.assign({}, __tc.App.view), c: __tc.Store.scene().cell })); return [box.x + (x * v.c - v.v.x) * v.v.z, box.y + (y * v.c - v.v.y) * v.v.z]; };
  const arrasta = async (l, passos = 6) => { const a = await tela(...l[0]); await page.mouse.move(...a); await page.mouse.down(); for (const p of l.slice(1)) await page.mouse.move(...await tela(...p), { steps: passos }); await page.mouse.up(); await w(120); };
  const efs = () => ev(() => JSON.parse(JSON.stringify(__tc.Store.scene().effects)));
  const poe = (o) => ev(o => { const S = __tc.Store, c = S.scene().cell, e = Object.assign({ id: 'fx_t' + Math.floor(Math.random() * 1e9), fx: 'fogo', k: 'circ', r: 2, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8, token: null, gm: false, by: 'gm', seed: 5, dur: 0, dur0: 0, at: null, apply: null }, o, { x: o.x * c, y: o.y * c }); S.tx('p', () => S.add('effects', e)); __tc.Tools.set('select'); __tc.setSel([{ c: 'effects', id: e.id }]); return e.id; }, o);
  const zera = () => ev(() => { const S = __tc.Store; __tc.setSel([]); S.tx('z', () => { for (const e of S.scene().effects.slice()) S.del('effects', e.id); }); });

  // ---- 1. a geometria: área certa, os pontos sorteados caem dentro, o meio é de dentro
  const geo = await ev(() => { const F = __tc.FX, sc = { cell: 40, tokens: [] }, o = {}; for (const [k] of F.FORMAS) { const e = { fx: 'fogo', k, x: 500, y: 500, r: 3, w: 1, rw: 6, rh: 3, ang: 60, dir: 30, fs: 9, pts: [0.9, -0.2, 0, -1, -1, 0, -0.2, 0.1, 0, 1], cels: [0, 0, 1, 0, 2, 0, 0, 1, 2, 1, 0, 2, 1, 2, 2, 2] }; const g = F.geom(e, sc); let fora = 0; for (let i = 0; i < 400; i++) { const [x, y] = g.sample(F.hsh(i, 1, 2), F.hsh(i, 2, 2)); if (!F.pontoEm(g.path, x, y)) fora++; } let den = 0; for (let x = 300; x < 700; x += 4) for (let y = 300; y < 700; y += 4) if (F.pontoEm(g.path, x, y)) den++; o[k] = { fora, area: g.area, conta: den * 16 / 1600, meio: F.pontoEm(g.path, g.cx, g.cy) || k === 'anel' || k === 'cels', nan: ![g.cx, g.cy, g.inR, g.R].every(Number.isFinite) }; } return o; });
  for (const k in geo) ok(geo[k].fora <= 8 && Math.abs(geo[k].area - geo[k].conta) < geo[k].area * 0.05 + 0.9 && geo[k].meio && !geo[k].nan, 'geometria de ' + k + ': ' + j(geo[k]));
  const furo = await ev(() => { const F = __tc.FX, sc = { cell: 10, tokens: [] }, e = { fx: 'fogo', k: 'cels', x: 0, y: 0, cels: [0, 0, 1, 0, 2, 0, 0, 1, 2, 1, 0, 2, 1, 2, 2, 2] }; return { voltas: F.contornos(e, sc).length, buraco: F.pontoEm(F.geom(e, sc).path, 15, 15), canto: F.pontoEm(F.geom(e, sc).path, 5, 5) }; });
  ok(furo.voltas === 2 && !furo.buraco && furo.canto, 'os quadrados em volta de um vazio: o meio fica de fora — ' + j(furo));

  // ---- 2. a barra e a aba: as 15 formas, com o desenho
  await ev(() => { __tc.Tools.set('fx'); __tc.UI.openTab('fx'); }); await w(200);
  ok(await page.locator('#o-fxk .forma').count() === 15 && await page.locator('#ab-fxk .forma').count() === 15, 'as 15 formas na barra e na aba');
  const barra = await page.locator('#o-fxk').boundingBox(); ok(barra.width < 960, 'as formas cabem na barra do notebook');
  await page.screenshot({ path: '/tmp/l426-aba.png' });

  // ---- 3. riscar à mão
  await page.click('#ab-fxk [data-k="livre"]'); await w(100);
  const c0 = [12, 8], volta = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = 2.4 + Math.sin(a * 3) * 0.5; return [c0[0] + Math.cos(a) * r, c0[1] + Math.sin(a) * r]; });
  await arrasta(volta, 2);
  let e = (await efs())[0];
  ok(e && e.k === 'livre' && e.pts.length >= 12 && e.pts.length <= 96 && e.r > 2 && e.r < 3.6, 'riscou: ' + j(e && { k: e.k, n: e.pts && e.pts.length, r: e.r }));
  // ---- 4. a borda: puxar para fora aumenta; um passo só no desfazer
  const antes = e.r, pB = await ev(id => { const S = __tc.Store, x = S.get('effects', id), q = __tc.FX.contorno(x, S.scene()), g = __tc.FX.geom(x, S.scene()); const k = q.slice().sort((a, b) => a[1] - b[1])[0]; return { a: [k[0] / S.scene().cell, k[1] / S.scene().cell], c: [g.x / S.scene().cell, g.y / S.scene().cell] }; }, e.id);
  await arrasta([pB.a, [pB.a[0] + (pB.a[0] - pB.c[0]) * 0.6, pB.a[1] + (pB.a[1] - pB.c[1]) * 0.6]]);
  e = (await efs())[0]; ok(e.r > antes + 0.9, 'puxar a borda do risco aumenta: ' + antes + ' → ' + e.r);
  await ev(() => __tc.Tools.undo()); ok((await efs())[0].r === antes, 'um Desfazer volta');
  await zera();
  await poe({ k: 'circ', x: 10, y: 8, r: 2 }); await arrasta([[10, 6], [10, 4]]); ok((await efs())[0].r === 4, 'o círculo pela borda de cima: ' + (await efs())[0].r); 
  await arrasta([[14, 8], [11.5, 8]]); ok((await efs())[0].r === 1.5, 'e encolhe'); await zera();
  await poe({ k: 'rect', x: 10, y: 8, rw: 4, rh: 2 }); await arrasta([[11, 9], [11, 11]]); e = (await efs())[0]; const cel = await ev(() => __tc.Store.scene().cell);
  ok(e.rh === 4 && e.rw === 4 && Math.abs(e.y / cel - 9) < 0.01, 'o retângulo: só o lado puxado anda — ' + j([e.rw, e.rh, e.y / cel])); await zera();
  await poe({ k: 'cone', x: 10, y: 8, r: 4, dir: 0, ang: 60 }); { const a = Math.PI / 6; await arrasta([[10 + Math.cos(a) * 2, 8 + Math.sin(a) * 2], [10 + 1.4, 8 + 1.45]]); } ok((await efs())[0].ang === 90, 'o lado do cone muda a abertura: ' + (await efs())[0].ang); await zera();
  await poe({ k: 'anel', x: 10, y: 8, r: 4, furo: 0.5 }); await arrasta([[10, 6], [10, 5]]); ok((await efs())[0].furo === 0.75 && (await efs())[0].r === 4, 'a borda de dentro do anel muda o buraco: ' + (await efs())[0].furo); await zera();
  // ---- 5. pintar os quadrados
  await ev(() => { __tc.Tools.set('fx'); __tc.App.opt.fxShape = 'cels'; __tc.Store.emit('tool'); }); await w(80);
  await arrasta([[5.5, 5.5], [8.5, 5.5]]); await arrasta([[8.5, 6.5], [8.5, 8.5]]);
  e = (await efs()); ok(e.length === 1 && e[0].cels.length === 14, 'dois arrastos, um efeito de 7 quadrados: ' + j(e.map(x => x.cels.length / 2)));
  await arrasta([[5.5, 5.5], [6.5, 5.5]]); ok((await efs())[0].cels.length === 10, 'começando num pintado, tira');
  await page.click('#o-fxpronto'); await w(120);
  ok(await ev(() => __tc.App.tool === 'select' && __tc.App.sel.length === 1), '"Pronto" termina e seleciona');
  await arrasta([[9, 7.5], [10.1, 7.5]]); ok((await efs())[0].cels.length > 30, 'puxar a borda dos quadrados cresce uma volta: ' + (await efs())[0].cels.length / 2);
  // ---- 6. o painel: trocar a forma guarda o lugar; a cor; guardar em Meus efeitos
  await zera(); await poe({ fx: 'nevoa', k: 'circ', x: 10, y: 8, r: 3 }); await ev(() => __tc.UI.openTab('sel')); await w(150);
  for (const k of ['estrela', 'mancha', 'oval', 'cels', 'livre', 'lua', 'circ']) { await page.click(`#fx-k [data-k="${k}"]`); await w(60); const x = (await efs())[0], g = await ev(id => { const S = __tc.Store, g = __tc.FX.geom(S.get('effects', id), S.scene()); return [g.cx / S.scene().cell, g.cy / S.scene().cell, g.area]; }, x.id); ok(x.k === k && Math.hypot(g[0] - 10, g[1] - 8) < (k === 'lua' ? 3 : 2) && g[2] > 6 && g[2] < 45, 'virar ' + k + ': ' + j(g)); }
  await page.click('#fx-cor [data-cor="#a05aff"]'); await w(80);
  await page.locator('#fx-cor-sat').evaluate(i => { i.value = 160; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await w(80);
  e = (await efs())[0]; ok(e.cor === '#a05aff' && e.sat === 160, 'a cor e a saturação no efeito: ' + j([e.cor, e.sat]));
  const pinta = await ev(() => { const F = __tc.FX, m = o => { const cv = document.createElement('canvas'); cv.width = cv.height = 60; const c = cv.getContext('2d'), e = Object.assign({ fx: 'fogo', k: 'circ', x: 30, y: 30, r: 2.5, pow: 1, seed: 3 }, o); F.draw(c, e, F.geom(e, { cell: 10, tokens: [] }), 2, 1); const d = c.getImageData(0, 0, 60, 60).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i] * d[i + 3]; g += d[i + 1] * d[i + 3]; b += d[i + 2] * d[i + 3]; } return [r, g, b].map(v => Math.round(v / 1e5)); }; return { n: m({}), azul: m({ cor: '#4a8aff' }), cinza: m({ sat: 0 }), escuro: m({ bri: 50 }) }; });
  ok(pinta.n[0] > pinta.n[2] * 1.5 && pinta.azul[2] > pinta.azul[0] * 1.3 && Math.abs(pinta.cinza[0] - pinta.cinza[2]) < pinta.cinza[0] * 0.08 && pinta.escuro[0] < pinta.n[0] * 0.8, 'o fogo azul é azul, o sem saturação é cinza, o escuro é mais escuro: ' + j(pinta));
  await page.locator('#fx-cor').scrollIntoViewIfNeeded(); await page.screenshot({ path: '/tmp/l426-painel.png' });
  await page.click('#fx-guardar'); await page.fill('#mf-nome', 'Névoa roxa'); await page.click('.modal .btn.primary'); await w(150);
  await ev(() => { __tc.UI.openTab('fx'); }); await w(100); await page.click('#fxt-meus'); await w(150);
  ok(await page.locator('.fx-meu').count() === 1 && /Névoa roxa/.test(await page.locator('.fx-meu').innerText()), 'aparece em Meus');
  await page.click('.fx-meu .fx-card'); const pm = await tela(16, 10); await page.mouse.click(...pm); await w(150);
  e = (await efs()); ok(e.length === 2 && e[1].cor === '#a05aff' && e[1].sat === 160 && e[1].fx === 'nevoa', 'usar o Meu efeito põe outro igual: ' + j(e[1] && [e[1].fx, e[1].cor, e[1].sat]));
  // ---- 7. as zonas e as auras novas desenham sem erro, em todas as formas; a aura vai presa ao token
  const erros = await ev(() => { const F = __tc.FX, r = [], cv = document.createElement('canvas'); cv.width = cv.height = 120; const c = cv.getContext('2d'); for (const id of F.ORDER) for (const [k] of F.FORMAS) { const e = { fx: id, k, x: 60, y: 60, r: 2, w: 1, rw: 4, rh: 2, ang: 60, dir: 20, fs: 3, pts: [1, 0, 0, 1, -1, 0], cels: [0, 0, 1, 0], pow: 0.8, seed: 4, cor: k === 'hex' ? '#4a8aff' : undefined }; try { const g = F.geom(e, { cell: 12, tokens: [] }); for (const t of [0, 1.7, 9.3]) F.draw(c, e, g, t, 1); } catch (x) { r.push(id + '/' + k + ': ' + x.message); } } return r; });
  ok(!erros.length, 'todos os efeitos em todas as formas: ' + erros.slice(0, 4).join(' | '));
  const semCond = await ev(() => __tc.FX.ORDER.filter(k => __tc.FX.P[k].sug && !__tc.CONDS.some(c => c.id === __tc.FX.P[k].sug))); ok(!semCond.length, 'as condições sugeridas existem: ' + semCond);
  await zera(); const tk = await ev(() => { const T = __tc, sc = T.Store.scene(), k = T.newToken(sc, sc.cell * 9, sc.cell * 7, { name: 'Dain' }); T.Store.tx('t', () => T.Store.add('tokens', k)); return k.id; });
  await ev(() => { __tc.UI.openTab('fx'); }); await w(80); await page.click('#fxt-corpo'); await w(120); await page.click('#fxc-aAsas'); await page.mouse.click(...await tela(9.5, 7.5)); await w(150);
  e = (await efs())[0]; ok(e && e.fx === 'aAsas' && e.token === tk && e.r === 0.4, 'a aura fica no personagem: ' + j(e && [e.fx, e.token === tk, e.r]));
  await w(300); await page.screenshot({ path: '/tmp/l426-aura.png' });
  // ---- 8. o que o jogador manda passa pela mesma limpeza
  const val = await ev(tk => { const T = __tc, sc = JSON.parse(JSON.stringify(T.Store.scene())); sc.perms.efeitos = true; const base = { fx: 'fogo', k: 'livre', x: 100, y: 100, r: 2, pow: 0.8, seed: 3, token: null }, m = (id, o) => { const q = T.Proj.validar({ t: 'add', c: 'effects', v: Object.assign({ id }, base, o) }, 'jog1', sc); return q && q.v; };
    return { bom: m('fx_aaaaaaaa1', { pts: [1, 0, 0, 1, -1, 0], cor: '#4A8AFF', sat: 500 }), ruim: m('fx_aaaaaaaa2', { pts: [9, 0, 0, 1, -1, 0], cor: 'url(x)' }), muitos: m('fx_aaaaaaaa3', { k: 'cels', cels: Array.from({ length: 5000 }, (_, i) => i % 300) }), quad: m('fx_aaaaaaaa4', { k: 'cels', cels: [0, 0, 1, 0, 0.5, 3] }) }; }, tk);
  ok(val.bom && val.bom.k === 'livre' && val.bom.cor === '#4a8aff' && val.bom.sat === 200 && val.ruim && val.ruim.k === 'circ' && !val.ruim.cor && !val.ruim.pts && val.muitos && val.muitos.k === 'quad' && val.quad.cels.length === 4, 'a limpeza do que o jogador manda: ' + j({ b: val.bom && [val.bom.k, val.bom.cor, val.bom.sat], r: val.ruim && [val.ruim.k, val.ruim.cor], m: val.muitos && val.muitos.k, q: val.quad && val.quad.cels }));
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently|ERR_|Failed to load/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 6).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERRO', e.message.slice(0, 700)); process.exit(1); });
