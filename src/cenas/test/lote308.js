// Bateria do lote 308 (as Cenas): todo golpe sangra — a Vida que cai (por qualquer caminho) deixa sangue embaixo do token,
// maior quanto maior o golpe; a magia de elemento não sangra (fica só a marca dela); a cura não sangra.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1100, h: 700 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell, espera = ms => new Promise(r => setTimeout(r, ms));
    const novo = (nome, x) => { const k = T.newToken(sc, c * x, c * 4, { name: nome }); S.tx('n', () => S.add('tokens', k)); return k.id; };
    const vida = (id, v) => { const k = S.get('tokens', id); S.tx('golpe', () => S.upd('tokens', id, { bars: k.bars.map((b, i) => (i === 0 ? Object.assign({}, b, { v }) : b)) })); };
    const marcas = () => S.scene().shapes.filter(s => s.k === 'marca' && s.m === 'sangue').length;
    const a = novo('Bandido', 3), b = novo('Ogro', 8);
    const m0 = marcas();
    vida(a, S.get('tokens', a).bars[0].v - 2); await espera(250);
    const m1 = marcas();
    vida(a, S.get('tokens', a).bars[0].v + 1); await espera(250);
    const m2 = marcas();
    // a magia de elemento: a marca do fogo, sem sangue
    const pl = { de: a, hab: { id: 'x', nome: 'Bola de fogo', el: 'FOGO' }, sp: { d: 2 }, x: c * 8.5, y: c * 4.5, area: { k: 'circ', x: c * 8.5, y: c * 4.5, r: 1 }, alvos: [b] };
    vida(b, S.get('tokens', b).bars[0].v - 5); T.Marcas.daHab(S.scene(), pl); await espera(250);
    const m3 = marcas(), fogo = S.scene().shapes.some(s => s.k === 'marca' && s.m === 'queimado');
    return { m0, m1, m2, m3, fogo };
  });
  console.log(JSON.stringify(r));
  ok(r.m1 > r.m0, 'o golpe deixou sangue');
  ok(r.m2 === r.m1, 'a cura não sangra');
  ok(r.m3 === r.m2 && r.fogo, 'a magia de fogo deixou o queimado, sem sangue');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
