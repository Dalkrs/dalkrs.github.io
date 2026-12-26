// (lote 478) A habilidade com o Mundo espiritual: usar gasta uma vez; usar de novo volta, sem gastar, mesmo sem barra. O molde da Mushishi passa limpo.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms);
  await ev(() => { const T = __tc, sc = T.Store.scene(), c = sc.cell; for (const k of ['tokens', 'walls', 'shapes', 'effects']) sc[k] = []; sc.turn = { on: false, round: 1, cur: null, list: [] }; T.setSel([]); T.Store.tx('c', () => T.Store.add('tokens', T.newToken(sc, 6 * c, 6 * c, { name: 'Mushi' }))); });
  const H = { id: 'hm_mushatrv', nome: 'Atravessar', tipo: 'Ativo', cat: 'classe', vin: 'Mushishi', autor: 'mestre', desc: 'Um estalar de dedos.\nTexto.', custo: { b: 'Mana', v: 4 }, cor: '#8fd8ff', ic: 'runa', sp: { m: 'si', ge: { g: 'espirito', r: 3 } } };
  const m = await ev(H => TC.habilidades.normBib([H])[0], H); console.log(JSON.stringify(m)); ok(m && m.sp.ge.g === 'espirito' && m.sp.ge.r === 3 && m.sp.m === 'si' && m.vin === 'Mushishi' && m.custo.v === 4, 'o molde passa');
  const usa = v => ev(([H, v]) => { const t = __tc.Store.scene().tokens[0]; window.g = window.g || 0; return __tc.HabAcao.comecar(null, t, { v }, { id: 'ed:' + H.id, nome: H.nome, grau: 0, custo: 4, desc: H.desc, sp: H.sp }, () => { window.g++; }); }, [H, v]), zona = () => ev(() => __tc.Espiritual.doDono(__tc.Store.scene().tokens[0].id).length);
  ok(await usa(3) === false && await zona() === 0, 'sem Mana, não abre'); ok(await usa(9) === true, 'abre'); await w(900); ok(await zona() === 1 && await ev(() => window.g) === 1, 'abriu e gastou uma vez'); await w(1200);
  ok(await usa(0) === true, 'volta sem Mana'); await w(300); ok(await zona() === 0 && await ev(() => window.g) === 1, 'voltou e não gastou');
  const e = (t.errs || []).filter(x => !/willRead/.test(x)); ok(!e.length, 'erros: ' + e.slice(0, 3)); console.log(fails ? `${fails} de ${n} falharam` : `lote478: ${n} ok`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
