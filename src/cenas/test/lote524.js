// Lote 524: a invocação que já diz se herda com o equipamento ou só o base não pergunta na hora; a escolha é lembrada no cálculo.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }), { page } = t; let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const inv = (fo, nome) => page.evaluate(([fo, nome]) => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; let a = sc.tokens.find(x => x.name === 'Dain'); if (!a) { S.tx('limpa', () => { for (const k of sc.tokens.slice()) S.del('tokens', k.id); }); a = T.newToken(sc, c * 10, c * 10, { name: 'Dain' }); S.tx('a', () => S.add('tokens', a)); }
    const F = T.Fichas; if (!window.__at) { window.__at = 1; const x = t => t.id === a.id ? [['CAN', 'Canalização', 50, 40], ['DFF', 'Defesa', 7, 3]] : []; F.atributosTodos = x; F.atributosDeDano = x; }
    const atr = { k: 'jogador', m: { FOR: ['CAN', 20], DFF: ['DFF', 0] } }; if (fo) atr.fo = fo; const pl = { de: a.id, hab: { id: 'ed:' + nome, nome }, sp: { m: 'ponto', inv: { nome, vida: 20, tam: 1, n: 1, t: 3, atr } }, x: c * 14, y: c * 10, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl)); const m = S.scene().tokens.find(x => x.name === nome); return { atr: m && m.atr, modal: !!document.querySelector('.modal') }; }, [fo, nome]);
  let r = await inv('b', 'Base'); ok(!r.modal && r.atr && r.atr.FOR === 48 && r.atr.DFF === 3, 'só o base, sem perguntar: ' + JSON.stringify(r));
  r = await inv('t', 'Tudo'); ok(!r.modal && r.atr && r.atr.FOR === 60 && r.atr.DFF === 7, 'com o equipamento, sem perguntar: ' + JSON.stringify(r));
  r = await inv('', 'Pergunta'); ok(r.modal && !r.atr, 'sem a escolha, pergunta como antes: ' + JSON.stringify(r));
  ok(!t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)).length, 'sem erros: ' + t.errs.join('|')); console.log(fails ? fails + ' falhas de ' + n : 'lote524: ' + n + ' ok'); await t.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
