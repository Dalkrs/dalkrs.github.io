// Bateria do lote 423 (as Cenas): os bichos em pixel (enfeites que respiram e pastam; o Criador; os geradores põem),
// as peças e a vida de cada bioma, os quatro biomas novos, a estação em todos os chãos e na cidade (trocada na cena
// pronta) e a temperatura (o termômetro, o véu, o vapor, o orvalho).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const cria = (lug, op, seed) => page.evaluate(async ([lug, op, seed]) => {
    const T = __tc; T.App.opt.genAlturas = 'auto'; const L = T.Gerador.LUGARES.find(l => l.id === lug), st = Object.assign(L.padrao(), op), p = L.gerar(st, { seed, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id); await new Promise(r => setTimeout(r, 300));
    const cv = T.PixelMapa.canvasDe(T.Store.scene()), f = cv && cv._fx, cnt = {}; for (const o of sc.px.o) cnt[o[0]] = (cnt[o[0]] || 0) + 1;
    const esp = [...new Set(sc.px.o.filter(o => o[0] === 'bicho').map(o => o[3]))];
    const flora = [...new Set(sc.px.o.filter(o => o[0] === 'flora').map(o => o[3]))];
    const ch = T.PixelMapa.decodar(sc.px), mat = {}; for (const v of ch) mat[String.fromCharCode(v)] = (mat[String.fromCharCode(v)] || 0) + 1;
    return { id: sc.id, cnt, esp, flora, fxB: f ? f.bichos.length : 0, mat, vida: f ? [f.areiaP.length, f.cinzaP.length, f.brilhoP.length, f.polenP.length] : null };
  }, [lug, op, seed]);
  // os desenhos dos bichos, em todas as direções e quadros
  ok(await page.evaluate(() => { const B = __tc.Bichos; return Object.keys(B.ESPECIES).every(k => [0, 1, 2, 3].every(d => [0, 1, 2].every(fr => { const c = B.quadro(['bicho', 0, 0, k, d, 0], 16, fr); return c && c.width > 4; }))); }), 'os 15 bichos desenham nas 4 direções e nos 3 quadros');
  ok(await page.evaluate(() => { const B = __tc.Bichos, c = B.quadro(['bicho', 0, 0, 'criado', 2, 0, { forma: 'aranha', L: 1, olhos: 6, c1: '#ff0000', c2: '#00ff00' }], 16, 1); return c.width > 4; }), 'o bicho do Criador desenha');
  const c = await cria('cidade', { tamanho: 'pequena' }, 4);
  console.log('cidade', JSON.stringify({ esp: c.esp, fxB: c.fxB }));
  ok(c.esp.includes('cachorro') && c.fxB > 0, 'a cidade tem cachorros (e o desenho animado pega os bichos)');
  // (lote 431: poucos bichos — em seis vilas e seis masmorras, há de uns e de outros)
  const ve = new Set(); for (const x of [1, 2, 3, 4, 5, 6]) for (const e of (await cria('vila', {}, x)).esp) ve.add(e);
  ok(ve.size >= 2, 'as vilas têm bichos de quintal: ' + [...ve].join(', '));
  const me = new Set(); for (const x of [1, 2, 3, 4, 5, 6]) for (const e of (await cria('masmorra', { tipo: 'pedra' }, x)).esp) me.add(e);
  ok(me.size >= 2, 'as masmorras têm monstrinhos: ' + [...me].join(', '));
  const d = await cria('regiao', { bioma: 'deserto' }, 3);
  ok(d.flora.includes('cacto') && d.vida[0] > 0, 'o deserto: cactos e a areia que corre: ' + d.flora.join(', '));
  const s2 = await cria('regiao', { bioma: 'sal' }, 3);
  ok((s2.mat.Y || 0) > 100, 'o deserto de sal tem o chão de sal');
  const cg = await cria('regiao', { bioma: 'cogumelos' }, 3);
  ok(cg.flora.includes('cogumeloG'), 'a floresta de cogumelos tem os cogumelos gigantes');
  ok(await page.evaluate(() => ['manguezal', 'cogumelos', 'sal', 'geleira'].every(b => __tc.Biomas ? !!__tc.Biomas.LISTA.find(x => x.id === b) : true)), 'os quatro biomas novos na lista');
  // a estação na cena pronta e a temperatura
  const r = await page.evaluate(async id => {
    const T = __tc, S = T.Store, sc = S.scene(); const antes = T.PixelMapa.canvasDe(sc);
    S.tx('e', () => { S.scn({ px: Object.assign({}, sc.px, { est: 'inverno' }), temp: 'gelado', tone: 'amanhecer' }); });
    const sc2 = S.scene(), depois = T.PixelMapa.canvasDe(sc2);
    return { troca: antes !== depois, temp: T.PixelMapa.tempDe(sc2), auto: T.PixelMapa.tempDe({ px: { bio: 'deserto', est: 'verao' }, tone: 'dia' }), noite: T.PixelMapa.tempDe({ px: { bio: 'campo' }, tone: 'noite' }) };
  }, cg.id).catch(e => ({ erro: String(e) }));
  console.log('estação', JSON.stringify(r));
  ok(r.troca && r.temp === 0, 'a estação troca na cena pronta e a temperatura fica Gelado');
  ok(r.auto === 4 && r.noite === 1, 'no Automático: o deserto no verão é Escaldante; o campo de noite é Frio');
  await page.waitForTimeout(600);
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
