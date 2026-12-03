// Bateria do lote 299 (as Cenas): o toque de cada magia no mundo — a marca de cada elemento, o fogo que acende e queima,
// a água que apaga, a pedra que quebra a porta, a luz que revela, o clarão do raio; as marcas que passam com as rodadas;
// o toque escolhido no editor (mk) e o "nenhum"; o ataque com elemento.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, M = T.Marcas;
    const P = (id, x, y, o) => { const k = T.Props.novo(sc, id, x * c, y * c, 1, false); Object.assign(k, o || {}); S.tx('p', () => S.add('tokens', k)); return k.id; };
    const tocha = P('tocha', 10, 10), barril = P('barril', 11, 10);
    S.tx('apaga', () => S.upd('tokens', tocha, { light: Object.assign({}, S.get('tokens', tocha).light, { on: false }) }));
    const usa = (el, x, y, extra) => { const pl = Object.assign({ hab: Object.assign({ nome: 'Teste', el }, extra || {}), area: { k: 'circ', x: x * c, y: y * c, r: 2 }, x: x * c, y: y * c, alvos: [], sp: {} }); M.daHab(S.scene(), pl); };
    usa('FOGO', 10.5, 10.5);
    const acesa = S.get('tokens', tocha).light.on !== false, queimou = !!S.get('tokens', barril).queimado, luzes = S.scene().lights.filter(l => l.marca).length;
    usa('AGUA', 10.5, 10.5);
    const apagou = S.get('tokens', tocha).light.on === false;
    // a porta
    const w = { id: 'wport', k: 'door', x1: 20 * c, y1: 5 * c, x2: 21 * c, y2: 5 * c, open: false, locked: true };
    S.tx('porta', () => S.add('walls', w));
    usa('PEDRA', 20.5, 5);
    const porta = S.get('walls', 'wport');
    // o escondido
    const esc = T.newToken(S.scene(), 30 * c, 8 * c, { name: 'Ladrão', hidden: true }); S.tx('e', () => S.add('tokens', esc));
    usa('LUZ', 30.5, 8.5);
    const revelou = S.get('tokens', esc.id).hidden === false;
    usa('TROVAO', 5, 15); const clarao = T.App.tela && T.App.tela.k;
    for (const el of ['GELO', 'PLANTA', 'VENTO', 'SOMBRAS', 'PSI']) usa(el, 15, 15);
    usa('FOGO', 40, 15, { mk: 'nada' });
    usa('', 42, 15, { mk: 'luz' });
    const kinds = [...new Set(S.scene().shapes.filter(s => s.k === 'marca').map(s => s.m))].sort();
    // as rodadas: o combate começa, as temporárias com ateR passam
    S.tx('comb', () => S.scn({ turn: Object.assign({}, S.scene().turn, { on: true, round: 1 }) }));
    usa('AGUA', 50, 15);
    const poca = S.scene().shapes.find(s => s.m === 'poca' && s.ateR != null);
    S.tx('r4', () => S.scn({ turn: Object.assign({}, S.scene().turn, { round: poca.ateR }) }));
    window.__dbg = [S.scene().turn.on, S.scene().turn.round, poca && poca.ateR, M.passar(S.scene()), T.App.viewer];
    const pocaFoi = !S.scene().shapes.some(s => s.id === (poca && poca.id)), queimadoFica = S.scene().shapes.some(s => s.m === 'queimado');
    T.Render.request(); await new Promise(r => setTimeout(r, 300));
    return { acesa, queimou, luzes, apagou, porta: porta && porta.open && !porta.locked, revelou, clarao, kinds, poca: !!poca, pocaFoi, queimadoFica, dbg: window.__dbg };
  });
  console.log(JSON.stringify(r));
  ok(r.acesa && r.queimou && r.luzes >= 1, 'o fogo acende a tocha, queima o barril e clareia');
  ok(r.apagou, 'a água apaga a tocha');
  ok(r.porta, 'a pedra quebra a porta trancada');
  ok(r.revelou, 'a luz revela o escondido');
  ok(r.clarao === 'clarao', 'o raio dá o clarão');
  for (const k of ['queimado', 'poca', 'cratera', 'luz', 'raio', 'gelo', 'raizes', 'vento', 'sombra', 'psi']) ok(r.kinds.includes(k), 'marca ' + k);
  ok(r.poca && r.pocaFoi && r.queimadoFica, 'a poça passa com as rodadas; o queimado fica');
  if (process.env.TC_SCRATCH) {
    await page.evaluate(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; let i = 0; S.tx('m', () => { for (const m of T.Marcas.ORDEM) S.add('shapes', { id: 'vv' + i, k: 'marca', m, x: (2 + (i % 6) * 3) * c, y: (2 + Math.floor(i++ / 6) * 3) * c, w: c * 2, h: c * 2, s: '#000', sw: 0, locked: true, seed: 11 + i }); }); T.Render.request(); });
    await page.waitForTimeout(400); await page.screenshot({ path: process.env.TC_SCRATCH + '/l299.png' });
  }
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
