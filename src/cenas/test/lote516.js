// Lote 515: as mecânicas do chefe valem para os jogadores e para os NPCs do grupo; os lacaios, os mortos e as invocações ficam fora das marcas.
const { open } = require('./lib'); let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }), { page } = t;
  const r = await page.evaluate(() => {
    const T = __tc, S = T.Store, M = T.ChefeMec, sc0 = S.scene(), c = sc0.cell, out = {};
    S.tx('l', () => { S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); for (const k of ['tokens', 'walls', 'shapes', 'effects']) for (const x of sc0[k].slice()) S.del(k, x.id); });
    const mk = (nm, x, y, ex) => { const k = Object.assign(T.newToken(S.scene(), x * c, y * c, { name: nm }), ex); S.tx('a', () => S.add('tokens', k)); return k.id; };
    const B = mk('Chefe', 14, 9, { lado: 'Inimigo', size: 2, chefe: { v: 1 } }); mk('Jogador', 10, 9, { owner: 'u1', lado: '' }); mk('Aliado', 10, 11, { owner: null, lado: 'Aliado' }); mk('Neutro', 10, 13, { owner: null, lado: 'Neutro' }); mk('Lacaio', 12, 11, { owner: null, lado: 'Inimigo' }); mk('Solto', 12, 13, { owner: null, lado: '' }); mk('Morto', 9, 9, { owner: null, lado: 'Aliado', conds: ['morto'] }); mk('Caido', 9, 11, { owner: 'u2', conds: ['morto'] }); mk('Invoc', 9, 13, { owner: 'u1', inv: { d: 3 } }); mk('Oculto', 8, 13, { owner: null, lado: 'Aliado', hidden: true });
    const nomes = l => l.map(x => x.name).sort().join(); out.grupo = nomes(M.jogadores(S.scene())); out.prim = M.jogadores(S.scene())[0].name;
    const limpaE = () => S.tx('e', () => S.scene().effects.slice().forEach(e => S.del('effects', e.id)));
    for (const k of ['espalhar', 'olhar', 'sequencia', 'vento', 'torre', 'polos', 'ordem', 'esconda']) { limpaE(); try { M.criar(S.get('tokens', B), M.limpaMec({ k, n: k, r: k === 'torre' ? 1 : undefined }), { p: { x: 2 * c, y: 9 * c } }); const es = S.scene().effects.filter(e => e.mec); const a = es.filter(e => e.token && e.token !== B).map(e => S.get('tokens', e.token)); let p = []; try { p = M.pegos(es).map(x => x.t); } catch (e) { p = [{ name: 'ERRO ' + e.message }]; } out[k] = [nomes(a), nomes(p)]; } catch (e) { out[k] = 'ERRO ' + e.message; } }
    limpaE(); M.criar(S.get('tokens', B), M.limpaMec({ k: 'circulo', r: 9 }), { p: { x: 10.5 * c, y: 11.5 * c } }); out.circulo = nomes(M.pegos(S.scene().effects.filter(e => e.mec)).map(x => x.t)); limpaE();
    // marcar um NPC com um clique, e ligar jogador e NPC pela corrente
    M.soltar(S.get('tokens', B), M.limpaMec({ k: 'bomba' })); T.Chefe.clique({ x: 10.5 * c, y: 11.5 * c }); out.bomba = S.scene().effects.filter(e => e.mec).map(e => S.get('tokens', e.token).name).join(); limpaE();
    M.soltar(S.get('tokens', B), M.limpaMec({ k: 'corrente' })); T.Chefe.clique({ x: 10.5 * c, y: 9.5 * c }); T.Chefe.clique({ x: 10.5 * c, y: 13.5 * c }); out.corrente = S.scene().effects.filter(e => e.mec).map(e => S.get('tokens', e.token).name).sort().join(); limpaE(); return out;
  });
  console.log(JSON.stringify(r)); const G = 'Aliado,Caido,Jogador,Neutro';
  ok(r.grupo === G, 'o grupo: ' + r.grupo); ok(["Jogador", "Caido"].includes(r.prim), 'os jogadores vêm primeiro');
  for (const k of ['espalhar', 'polos', 'ordem']) ok(r[k][0] === G, `${k} marca o grupo: ${r[k]}`); for (const k of ['olhar', 'sequencia', 'vento', 'torre', 'esconda']) ok(r[k][1] === G, `${k} pega o grupo: ${r[k]}`);
  ok(/Aliado/.test(r.circulo) && /Invoc/.test(r.circulo) && /Jogador/.test(r.circulo), 'a área pega quem estiver dentro: ' + r.circulo); ok(r.bomba === 'Aliado', 'a bomba num NPC: ' + r.bomba); ok(r.corrente === 'Jogador,Neutro', 'a corrente entre jogador e NPC: ' + r.corrente);
  const er = t.errs.filter(x => !/\[warning\]/.test(x)); ok(!er.length, 'sem erros: ' + er.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
