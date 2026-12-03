// Bateria dos lotes 301/302 (as Cenas): a invocação com o dano, o tamanho grande e muitas; a transformação (tamanho,
// Vida da forma; acaba quando a Vida da forma chega a 0 e volta ao tamanho de antes).
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const a = T.newToken(sc, c * 20, c * 12, { name: 'Druida' }); S.tx('a', () => S.add('tokens', a));
    const antes = S.scene().tokens.length;
    const pl = { de: a.id, hab: { id: 'ed:lobos', nome: 'Lobos' }, sp: { m: 'ponto', inv: { nome: 'Lobo', cor: '#553388', vida: 25, tam: 3, n: 7, t: 3, dn: 3 } }, x: c * 26, y: c * 12, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const lobos = S.scene().tokens.filter(k => k.name === 'Lobo');
    const pl2 = { de: a.id, hab: { id: 'ed:urso', nome: 'Forma de Urso' }, sp: { m: 'si', tf: { t: 3, tam: 2, vida: 20 } }, x: a.x, y: a.y, area: null, alvos: [] };
    T.HabAcao.aplicar(pl2, T.HabAcao.padrao(pl2));
    const u = S.get('tokens', a.id), vf = u.bars.find(b => b.ref === 'forma');
    const vestiu = { size: u.size, vida: vf && vf.v, cond: u.conds.includes('transformado') };
    S.tx('golpe', () => S.upd('tokens', a.id, { bars: u.bars.map(b => (b.ref === 'forma' ? Object.assign({}, b, { v: 0 }) : b)) }));
    await new Promise(r => setTimeout(r, 100));
    const v = S.get('tokens', a.id);
    return { novos: S.scene().tokens.length - antes, lobos: lobos.length, tam: lobos[0] && lobos[0].size, dn: lobos[0] && lobos[0].inv && lobos[0].inv.dn, nota: lobos[0] && lobos[0].notes, vestiu, voltou: { size: v.size, cond: v.conds.includes('transformado'), barra: v.bars.some(b => b.ref === 'forma'), tf: !!v.tf } };
  });
  console.log(JSON.stringify(r));
  ok(r.lobos === 7 && r.tam === 3, '7 lobos de tamanho 3');
  ok(r.dn === 3 && /tier III/.test(r.nota || ''), 'o ataque da invocação: Dano tier III');
  ok(r.vestiu.size === 2 && r.vestiu.vida === 20 && r.vestiu.cond, 'transformou: tamanho 2, Vida da forma 20');
  ok(r.voltou.size === 1 && !r.voltou.cond && !r.voltou.barra && !r.voltou.tf, 'a Vida da forma acabou: voltou ao normal');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
