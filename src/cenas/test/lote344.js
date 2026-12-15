// (lote 344) Os estilos com cara própria em pixel (desértico, nórdico, oriental, élfico, anão, orc) e as peças novas de
// cidade (poço, carroça, estátua, caixas e barris, varal, forca, portão oriental e lanterna).
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const erros = []; page.on('pageerror', e => erros.push(e.message));
  const gera = e => ev(e => { const T = __tc, p = T.Cidade.gerar({ tam: 'pequena', seed: 7, estilo: e }); p.estilo = e; const pl = T.Pixelizar.plano(p, (q, c) => T.Cidade.pintar(q, c, false)), ch = T.PixelMapa.decodar(pl), cv = T.PixelMapa.desenhar(pl); const n = c => ch.filter(v => v === c.charCodeAt(0)).length, k = s => pl.o.filter(o => o[0] === s).length; return { cv: !!cv, A: n('A'), n: n('n'), z: n('z'), P: n('P'), l: n('l'), G: n('G'), palma: pl.o.filter(o => o[0] === 'T' && o[4] === 3).length, cere: pl.o.filter(o => o[0] === 'T' && o[4] === 4).length, elf: pl.o.filter(o => o[0] === 'T' && o[4] === 5).length, pinho: pl.o.filter(o => o[0] === 'T' && o[4] === 1).length, T: k('T'), p: k('p'), k: k('k'), a: k('a'), lv: k('l'), e: k('e'), g: k('g'), t: k('t'), lan: k('n'), Z: k('Z'), H: k('H') }; }, e);
  const co = await gera('comum'), de = await gera('desertico'), no = await gera('nordico'), ori = await gera('oriental'), el = await gera('elfico'), an = await gera('anao'), orc = await gera('orc');
  chk(co.cv && co.p > 0 && co.k > 0 && co.a > 0 && co.lv > 0, 'a cidade comum ganha poço, carroças, caixas e varais');
  chk(de.A > co.A * 3 && de.palma > 10, 'desértico: o chão vira areia e as árvores viram palmeiras');
  chk(no.n + no.z > 500 && no.pinho > 10, 'nórdico: tundra e manchas de neve, pinheiros');
  chk(ori.lan > 20 && ori.cere > 5 && ori.t > 0, 'oriental: lanternas de papel, cerejeiras e o portão (torii)');
  chk(el.elf > 10 && el.Z > 10, 'élfico: árvores élficas e flores');
  chk(an.G + an.P > co.G + co.P && an.e >= 1, 'anão: chão de pedra e cascalho, estátua na praça');
  chk(orc.l > co.l && orc.g === 1, 'orc: ruas de lama e a forca');
  chk(de.cv && no.cv && ori.cv && el.cv && an.cv && orc.cv, 'todos desenham');
  chk(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros[0] : ''));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
