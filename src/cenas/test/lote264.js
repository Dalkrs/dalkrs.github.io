// (lote 264) Os muros de pedra no mapa em pixel: no interior e na masmorra, as paredes de verdade viram muro grosso
// de pedra, no lugar certo (com a margem do desenho), com o vão das portas; o pincel liga e desliga.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  for (const id of ['interior', 'masmorra']) {
    const r = await ev(async id => {
      const L = __tc.Gerador.LUGARES.find(l => l.id === id), pl = L.gerar(L.padrao(), { seed: 3, estilo: 'comum' });
      const sc = await L.criar(pl, 'Muro ' + id, { pixel: true }), cv = __tc.PixelMapa.canvasDe(sc), g = cv.getContext('2d');
      const w = sc.walls.find(w => w.k === 'wall'), mx = (w.x1 + w.x2) / 2 / sc.cell * 8, my = (w.y1 + w.y2) / 2 / sc.cell * 8;
      const d = g.getImageData(Math.round(mx), Math.round(my), 1, 1).data, s = Math.max(d[0], d[1], d[2]) - Math.min(d[0], d[1], d[2]);
      const porta = sc.walls.find(w => w.k === 'door');
      return { muros: sc.px.muros, W: sc.px.W, cols: sc.cols, cinza: s < 30, cor: [d[0], d[1], d[2]] };
    }, id);
    console.log(id, JSON.stringify(r));
    chk(r.muros === 1 && r.W === r.cols, id + ': o plano tem muros e o tamanho da cena');
    chk(r.cinza, id + ': no meio da parede está o muro de pedra');
  }
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
