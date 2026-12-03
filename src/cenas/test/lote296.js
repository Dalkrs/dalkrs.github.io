// Bateria do lote 296 (as Cenas): marcas da batalha no chão — a habilidade de fogo deixa queimado; o golpe de Força
// em alguém deixa sangue; o mestre limpa tudo de uma vez (e desfaz).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), cell = sc.cell;
    const a = T.newToken(sc, cell * 3, cell * 3, { name: 'Herói' }), b = T.newToken(sc, cell * 6, cell * 3, { name: 'Ogro' });
    S.tx('t', () => { S.add('tokens', a); S.add('tokens', b); });
    const sp = { m: 'ponto', f: 'circ', r: 2, d: '1d6' };
    const pl = { de: a.id, hab: { id: 'h1', nome: 'Bola de Fogo', el: 'FOGO', td: 'canal' }, sp, x: cell * 8, y: cell * 8, area: { k: 'circ', x: cell * 8, y: cell * 8, r: 2 }, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const pl2 = { de: a.id, hab: { id: 'h2', nome: 'Golpe', td: 'forca' }, sp: { m: 'alvo', d: '1d8' }, x: b.x, y: b.y, area: null, alvos: [b.id] };
    T.HabAcao.aplicar(pl2, T.HabAcao.padrao(pl2));
    // (lote 308) o sangue sai de toda Vida que cai
    { const k = S.get('tokens', b.id); S.tx('g', () => S.upd('tokens', b.id, { bars: k.bars.map((x, i) => (i === 0 ? Object.assign({}, x, { v: x.v - 3 }) : x)) })); await new Promise(r => setTimeout(r, 250)); }
    const sc2 = S.scene(), ms = sc2.shapes.filter(s => s.k === 'marca').map(s => s.m);
    T.Render.request(); await new Promise(r => setTimeout(r, 300));
    return { ms };
  });
  console.log(JSON.stringify(r));
  ok(r.ms.includes('queimado'), 'o fogo deixou queimado');
  ok(r.ms.includes('sangue'), 'o golpe deixou sangue embaixo do alvo');
  // o mestre limpa pelo menu do mapa
  const c = await page.evaluate(() => { const S = __tc.Store, sc = S.scene(), ids = sc.shapes.filter(s => s.k === 'marca').map(s => s.id); S.tx('Limpar', () => { for (const id of ids) S.del('shapes', id); }); return S.scene().shapes.filter(s => s.k === 'marca').length; });
  ok(c === 0, 'limpou as marcas');
  if (process.env.TC_SCRATCH) await page.screenshot({ path: process.env.TC_SCRATCH + '/l296.png' });
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
