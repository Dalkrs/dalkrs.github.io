// Bateria do lote 421 (as Cenas): a cidade em terraços (o nobre no alto, o templo num terraço com escadaria) e a cara
// de cada bairro (o porto, o pobre, o nobre, o comércio, o quartel com a prisão, a luz vermelha); a arena em camadas
// (arquibancada e patamares), as bordas de cinema (correntes, portão, cachoeiras, névoa) e os detalhes da masmorra.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const cria = (lug, op, seed, alt) => page.evaluate(async ([lug, op, seed, alt]) => {
    const T = __tc; T.App.opt.genAlturas = alt || 'auto'; const L = T.Gerador.LUGARES.find(l => l.id === lug), st = Object.assign(L.padrao(), op), p = L.gerar(st, { seed, estilo: 'comum' });
    const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id); await new Promise(r => setTimeout(r, 300));
    const A = sc.px.alt ? T.PixelMapa.altDe(sc.px) : null, alt2 = {}; if (A) for (const v of A) alt2[v] = (alt2[v] || 0) + 1;
    const cnt = {}; for (const o of sc.px.o) cnt[o[0]] = (cnt[o[0]] || 0) + 1;
    const f = T.PixelMapa.canvasDe(T.Store.scene())._fx;
    return { alt: alt2, cnt, muros: !!sc.px.arrimo, cine: !!sc.px.cine, prisao: !!p.prisaoPx, lv: !!p.luzVermelha, verm: sc.px.o.filter(o => o[0] === 'n' && o[3] === 'v').length, fixa: sc.px.o.filter(o => o[0] === 'E' && o[6] === 'fixa').length, quedas: f ? f.quedas.length / 3 : 0, nevoa: f ? f.nevoaV.length / 2 : 0, temp: (p.predios || []).some(k => k.tipo === 'templo') };
  }, [lug, op, seed, alt]);

  const c = await cria('cidade', { tamanho: 'pequena' }, 4);
  console.log('cidade', JSON.stringify(c));
  ok(c.muros && c.alt[1] > 0, 'a cidade tem terraços (o nobre no alto) com muros de pedra');
  ok(c.temp && c.fixa >= 1, 'o templo tem a escadaria na porta');
  ok(c.cnt.S > 0, 'as placas nas lojas e tavernas');
  ok(c.cnt.F > 0 && c.prisao && c.cnt.X === 1, 'o quartel: bonecos de treino e a prisão');
  ok(c.lv && c.verm > 0, 'a luz vermelha: lanternas vermelhas em volta da taverna');
  const cn = await cria('cidade', { tamanho: 'pequena' }, 4, 'nenhum');
  ok(!cn.alt[1] && !cn.alt[-1], 'com o relevo em "Nenhum", a cidade fica plana');
  const cf = await cria('cidade', { tamanho: 'pequena' }, 4, 'forte');
  ok(cf.alt[2] > 0 && cf.alt[-1] > 0, 'no Forte, mais níveis (o nobre dois acima, a cidade baixa)');

  const ar = await cria('arena', { tipo: 'trono', camadas: 'arquibancada' }, 3);
  ok(ar.alt[2] > 0 && ar.alt[1] > 0 && ar.fixa >= 4, 'a arquibancada: dois anéis subindo e as escadas: ' + JSON.stringify(ar.alt));
  const pa = await cria('arena', { tipo: 'trono', camadas: 'patamares' }, 3);
  ok(pa.alt[-2] > 0 && pa.alt[-1] > 0 && pa.muros, 'os patamares descem até o chefe: ' + JSON.stringify(pa.alt));
  ok(ar.cnt.z > 0 && ar.cnt.m === 1 && ar.cine, 'as correntes penduradas e o portão da entrada');
  const fo = await cria('arena', { tipo: 'forja' }, 3);
  ok(fo.quedas > 0, 'a cachoeira de lava na forja');
  const ra = await cria('arena', { tipo: 'ratos' }, 3);
  ok(ra.quedas > 0, 'a cachoeira de água no esgoto');
  const su = await cria('arena', { tipo: 'suspensa' }, 3);
  ok(su.nevoa > 0, 'a névoa subindo do precipício');

  const ma = await cria('masmorra', { tipo: 'pedra' }, 9);
  ok(ma.cnt.w > 0 && ma.cnt.d > 0 && ma.cnt.i > 0, 'a masmorra: portas com ferragem, tochas e teias: ' + JSON.stringify(ma.cnt));

  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
