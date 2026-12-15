// (lote 342) A prévia do gerador em pixel mostra os móveis; o magitec em pixel (placas de metal com luz, cristais, trilhos,
// bondes, canos e chaminés); e o plano da Cidade do Progresso abre e desenha.
const { open } = require('./lib');
const fs = require('fs'), path = require('path');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  // 1) o magitec na cidade e na cidade grande
  for (const L of ['Cidade', 'CidadeGrande']) {
    const r = await ev(L => {
      const T = __tc, G = T[L]; if (!G) return null;
      const p = G.gerar({ tam: 'media', seed: 11, estilo: 'magitec' }); p.estilo = 'magitec';
      pl = T.Pixelizar.plano(p, G.pintar ? (q, c) => G.pintar(q, c, false) : null), ch = T.PixelMapa.decodar(pl);
      let met = 0; for (const v of ch) if (v === 79) met++;
      const k = s => pl.o.filter(o => o[0] === s).length, cv = T.PixelMapa.desenhar(pl);
      return { met: met / ch.length, C: k('C'), U: k('U'), H: k('H'), N: k('N'), u: k('u'), cv: !!cv, luzes: cv && cv._fx ? cv._fx.luzes.length : 0, fumaca: cv && cv._fx ? cv._fx.fumaca.length : 0 };
    }, L);
    chk(r && r.met > 0.2, L + ': o chão vira placas de metal (' + (r && Math.round(r.met * 100)) + '%)');
    chk(r && r.C > 10, L + ': postes e torres de cristal (' + (r && r.C) + ')');
    chk(r && r.U > 3 && r.u > 0, L + ': trilhos e bondes (' + (r && r.U) + ', ' + (r && r.u) + ')');
    chk(r && (r.H + r.N) > 2, L + ': canos e chaminés');
    chk(r && r.cv && r.luzes > 10 && r.fumaca > 0, L + ': desenha, com o brilho dos cristais e a fumaça');
  }
  // 2) o estilo comum não muda
  const comum = await ev(() => { const T = __tc, p = T.Cidade.gerar({ tam: 'media', seed: 11 }); const pl = T.Pixelizar.plano(p, (q, c) => T.Cidade.pintar(q, c, false)); return { met: T.PixelMapa.decodar(pl).filter(v => v === 79).length, C: pl.o.filter(o => o[0] === 'C').length }; });
  chk(comum.met === 0 && comum.C === 0, 'a cidade comum não ganha metal nem cristais');
  // 3) a prévia em pixel do Sob medida e do Interior mostra os móveis
  for (const id of ['sobmedida', 'interior']) {
    const r = await ev(id => { const L = __tc.Gerador && __tc.Gerador.LUGARES ? __tc.Gerador.LUGARES.find(l => l.id === id) : null; return L ? { px: !!L.pintarPx, ob: typeof L.objetosPrevia } : 'sem'; }, id);
    if (r === 'sem') { const src = fs.readFileSync(path.join(__dirname, '../src/js/' + (id === 'interior' ? '10g-interior.js' : '10gc-furtividade.js')), 'utf8'); chk(/objetosPrevia/.test(src) && /pintarPx/.test(src), id + ': o lugar passa o chão e os móveis para a prévia'); }
    else chk(r.px && r.ob === 'function', id + ': o lugar passa o chão e os móveis para a prévia');
  }
  chk(/L\.objetosPrevia\(E\.plano\)/.test(fs.readFileSync(path.join(__dirname, '../src/js/10h-gerador.js'), 'utf8')), 'a prévia desenha os móveis por cima do chão em pixel');
  // 4) o plano da Cidade do Progresso
  const px = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../cenas/mapas/progresso_px.json'), 'utf8'));
  const r4 = await ev(px => { const T = __tc, cv = T.PixelMapa.desenhar(px); const ch = T.PixelMapa.decodar(px); const n = c => ch.filter(v => v === c.charCodeAt(0)).length; return { valido: T.PixelMapa.valido(px), w: cv && cv.width, O: n('O'), j: n('j'), e: n('e'), W: px.o.filter(o => o[0] === 'W').length, q: px.o.filter(o => o[0] === 'q').length, D: px.o.filter(o => o[0] === 'D').length, P: px.o.filter(o => o[0] === 'P').length, h: px.o.filter(o => o[0] === 'h').length }; }, px);
  chk(r4.valido && r4.w === 624 * 8, 'a Cidade do Progresso (lote 343: seis vezes maior) é um plano válido de 624 × 416 e desenha');
  chk(r4.O > 10000 && r4.j > 5000 && r4.e > 5000, 'os três níveis: metal (Engenho), jardim (Alto do Cobre) e terra (Baixio)');
  chk(r4.W === 3 && r4.q >= 8, 'o muro de fora, os dois muros entre os níveis e as torres altas');
  chk(r4.D === 6 && r4.P >= 24, 'seis pontes levadiças, com postos de guarda nas duas pontas');
  chk(r4.h > 3000, 'muitas casinhas (' + r4.h + ')');
  chk(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros[0] : ''));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
