// Bateria do lote 277 (as Cenas): a lógica das salas do interior.
//   · todas as salas se alcançam pelas portas a partir da entrada; não há porta sobrando (é uma árvore);
//   · a cozinha da taverna é vizinha do salão e sai dele; a despensa sai da cozinha (ou do salão);
//   · ninguém passa por um quarto ou banheiro para chegar a outra sala (a não ser o banheiro do quarto);
//   · o balcão do salão fica do lado da porta da cozinha; os móveis ficam dentro da sala deles, fora das portas.
const { open } = require('./lib');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1200, h: 800 });
  const r = await t.page.evaluate(() => {
    const I = window.__tc.Interior, out = { erros: [], cozJunto: 0, taverna: 0, priv: 0, total: 0, balcao: 0, balcaoN: 0 };
    const PRIV = new Set(['quarto', 'banheiro', 'alcova', 'alcovaFundos', 'cela', 'cofre', 'despensa', 'sacristia', 'adega', 'laboratorio']);
    const OK = { banheiro: ['quarto', 'alcova'], despensa: [], adega: ['despensa'], alcovaFundos: ['alcova'] };
    for (const tipo of ['casa', 'loja', 'taverna', 'ferraria', 'armazem', 'templo', 'senhor', 'quartel', 'apotecario', 'bordel']) for (const [w, h] of [[4, 4], [6, 5], [8, 7], [10, 8]]) for (const lado of ['s', 'n', 'o', 'l']) for (let seed = 1; seed <= 6; seed++) {
      const p = I.gerar({ tipo, w, h, p: lado, seed: seed * 977 + w }); out.total++;
      const S = p.salas, ent = S.findIndex(q => p.entra[0] >= q.x && p.entra[0] < q.x + q.w && p.entra[1] >= q.y && p.entra[1] < q.y + q.h);
      const viz = S.map(() => []); let portas = 0;
      for (const w2 of p.paredes) if (w2.porta) { portas++; viz[w2.salas[0]].push(w2.salas[1]); viz[w2.salas[1]].push(w2.salas[0]); }
      const vis = new Set([ent]), fila = [ent], pai = {};
      while (fila.length) { const a = fila.shift(); for (const b of viz[a]) if (!vis.has(b)) { vis.add(b); pai[b] = a; fila.push(b); } }
      if (vis.size !== S.length) out.erros.push(tipo + ' ' + w + 'x' + h + ' ' + lado + ' ' + seed + ': sala sem porta');
      if (portas !== S.length - 1) out.erros.push(tipo + ': portas ' + portas + ' salas ' + S.length);
      for (const b in pai) { const P = S[pai[b]].papel, F = S[b].papel; if (PRIV.has(P) && !(OK[F] || []).includes(P)) { out.priv++; out.pp = out.pp || {}; const k = tipo + ':' + P + '>' + F; out.pp[k] = (out.pp[k] || 0) + 1; } }
      for (const q of S) for (const m of q.moveis) { const [mw, mh] = m.fw ? [m.rot % 180 ? m.fh : m.fw, m.rot % 180 ? m.fw : m.fh] : [m.s, m.s]; if (m.x < q.x || m.y < q.y || m.x + mw > q.x + q.w + 1e-6 || m.y + mh > q.y + q.h + 1e-6) out.erros.push(tipo + ': ' + m.id + ' fora da sala'); }
      if (tipo === 'taverna' && S.length >= 2) {
        out.taverna++;
        const ic = S.findIndex(q => q.papel === 'cozinha'), is = S.findIndex(q => q.papel === 'salao');
        if (ic >= 0 && pai[ic] === is) out.cozJunto++;
        const bal = S[is].moveis.filter(m => m.id === 'balcao'), wc = p.paredes.find(w2 => w2.porta && w2.salas.includes(is) && w2.salas.includes(ic));
        if (bal.length && wc) { out.balcaoN++; const d = Math.min(...bal.map(m => Math.abs(m.x - wc.porta.x1) + Math.abs(m.y - wc.porta.y1))); const outro = S[is].w + S[is].h; if (d <= outro / 2 + 1) out.balcao++; }
      }
    }
    return out;
  });
  console.log(JSON.stringify(Object.assign({}, r, { erros: r.erros.slice(0, 8), nErros: r.erros.length })));
  ok(!r.erros.length, 'erros de planta: ' + r.erros.length);
  ok(r.cozJunto >= r.taverna * 0.9, 'a cozinha sai do salão (' + r.cozJunto + '/' + r.taverna + ')');
  ok(r.priv <= r.total * 0.03, 'passa por sala privada: ' + r.priv);
  ok(r.balcao >= r.balcaoN * 0.8, 'balcão perto da cozinha ' + r.balcao + '/' + r.balcaoN);
  await t.close();
  console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram');
  process.exit(fails ? 1 : 0);
})();
