// Bateria do lote 284 (as Cenas): a taverna (e as outras) com andares.
//   · a escada que sobe fica na sala principal (o salão), longe da porta, fora das passagens;
//   · no andar de cima com quartos, a escada chega num corredor e todo quarto tem a porta para o corredor;
//   · a escada para o andar seguinte fica no mesmo corredor; nenhum móvel em cima de escada; todas as salas se alcançam.
const { open } = require('./lib');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1200, h: 800 });
  const r = await t.page.evaluate(() => {
    const I = window.__tc.Interior, out = { total: 0, erros: [], salaoEsc: 0, taverna: 0, corr: 0, andCima: 0, quartoCorr: 0, quartos: 0 };
    const dentro = (q, x, y) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
    for (const tipo of ['taverna', 'casa', 'senhor', 'bordel']) for (const [w, h] of [[5, 4], [6, 5], [8, 6], [10, 8]]) for (const lado of ['s', 'n', 'o', 'l']) for (let seed = 1; seed <= 4; seed++) {
      const p = I.gerar({ tipo, w, h, p: lado, seed: seed * 131 + w, andares: { cima: 2, porao: 1 } }); out.total++;
      const tag = tipo + ' ' + w + 'x' + h + ' ' + lado + ' ' + seed;
      const todos = [p].concat(p.andares || []);
      for (const pl of todos) {
        const S = pl.salas, ent = pl.entra, i0 = S.findIndex(q => dentro(q, ent[0], ent[1]));
        const viz = S.map(() => []); for (const w2 of pl.paredes) if (w2.porta) { viz[w2.salas[0]].push(w2.salas[1]); viz[w2.salas[1]].push(w2.salas[0]); }
        const vis = new Set([i0]), fila = [i0], pai = {}; while (fila.length) { const a = fila.shift(); for (const b of viz[a]) if (!vis.has(b)) { vis.add(b); pai[b] = a; fila.push(b); } }
        if (vis.size !== S.length) out.erros.push(tag + ' nível ' + (pl.nivel || 0) + ': sala sem porta');
        for (const e of pl.escadas || []) for (const q of S) for (const m of q.moveis) { const mw = m.fw ? (m.rot % 180 ? m.fh : m.fw) : m.s, mh = m.fw ? (m.rot % 180 ? m.fw : m.fh) : m.s; if (e.x + 0.5 > m.x && e.x + 0.5 < m.x + mw && e.y + 0.5 > m.y && e.y + 0.5 < m.y + mh && !/tapete/.test(m.id)) out.erros.push(tag + ' nível ' + (pl.nivel || 0) + ': ' + m.id + ' na escada'); }
        if (!pl.nivel && tipo === 'taverna') { out.taverna++; const sobe = (pl.escadas || []).find(e => e.para === 1); if (sobe && S.find(q => dentro(q, sobe.x, sobe.y)).papel === 'salao') out.salaoEsc++; }
        if (pl.nivel > 0 && S.filter(q => q.papel === 'quarto').length >= 2) {
          out.andCima++;
          const ch = S.find(q => dentro(q, ent[0], ent[1])); if (ch.papel === 'corredor') out.corr++;
          const ic = S.indexOf(ch);
          for (const [b, a] of Object.entries(pai)) if (S[b].papel === 'quarto') { out.quartos++; if (S[a].papel === 'corredor' || a == ic) out.quartoCorr++; }
          const sobe = (pl.escadas || []).find(e => e.para > pl.nivel); if (sobe && !dentro(ch, sobe.x, sobe.y)) out.erros.push(tag + ' nível ' + pl.nivel + ': a escada de cima fora do corredor');
        }
      }
    }
    return out;
  });
  console.log(JSON.stringify(Object.assign({}, r, { erros: r.erros.slice(0, 8), nErros: r.erros.length })));
  ok(!r.erros.length, 'erros: ' + r.erros.length);
  ok(r.salaoEsc >= r.taverna * 0.95, 'a escada no salão ' + r.salaoEsc + '/' + r.taverna);
  ok(r.corr >= r.andCima * 0.9, 'o corredor no alto da escada ' + r.corr + '/' + r.andCima);
  ok(r.quartoCorr >= r.quartos * 0.9, 'os quartos saem do corredor ' + r.quartoCorr + '/' + r.quartos);
  await t.close();
  console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram');
  process.exit(fails ? 1 : 0);
})();
