// lote 301/302: a invocação cresce com o grau (Vida, dano, tamanho, quantos); a transformação; o "só nesta forma".
const H = require('../../tc/habilidades.js');
let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } };
const h = H.norm({ id: 'hb1', nome: 'Lobos de Sombra', tipo: 'Ativo', sp: { m: 'ponto', al: 6, inv: { nome: 'Lobo', vida: 10, tam: 1, n: 1, t: 3, dn: 1 } },
  graus: [{ pts: 10, mais: { iv: 5, id: 1, n: 1 } }, { pts: 25, mais: { it: 1, iv: 5 } }, { pts: 50, mais: { id: 2, it: 9 } }] });
ok(h.sp.inv.dn === 1, 'o dano base da invocação');
ok(h.graus[2].mais.it === 3, 'o tamanho a mais vai até 3');
const e0 = H.efetiva(h, 0).sp.inv, e1 = H.efetiva(h, 1).sp.inv, e2 = H.efetiva(h, 2).sp.inv, e3 = H.efetiva(h, 3).sp.inv;
ok(e0.vida === 10 && e0.dn === 1 && e0.n === 1 && e0.tam === 1, 'Básico');
ok(e1.vida === 15 && e1.dn === 2 && e1.n === 2, 'Avançado: +5 Vida, +1 tier, +1 invocado');
ok(e2.vida === 20 && e2.tam === 2, 'Supremo: +1 tamanho, +5 Vida');
ok(e3.dn === 4 && e3.tam === 4, 'Absoluto: o dano sobe 2 tiers; o tamanho para em 4');
const t = H.norm({ id: 'hb2', nome: 'Forma de Urso', tipo: 'Ativo', sp: { m: 'si', tf: { t: 3, tam: 2, vida: 20 } }, graus: [{ pts: 10, mais: { iv: 10, it: 1 } }] });
ok(t.sp.tf.t === 3 && t.sp.tf.tam === 2 && t.sp.tf.vida === 20, 'a transformação');
ok(H.efeitos(t).includes('transformacao'), 'efeito Transformação');
const t1 = H.efetiva(t, 1).sp.tf; ok(t1.vida === 30 && t1.tam === 3, 'a forma cresce com o grau');
// (lote 505) a tabela da invocação cresce com o grau: o Dottore, 2 no dado + 1 escolhida → 2 + 2
const dt = H.norm({ id: 'hb9', nome: 'Dottore', tipo: 'Ativo', sp: { m: 'ponto', al: 8, inv: { nome: 'Dottore', vida: 18, n: 1, t: 4, kit: { n: 'Poções', tab: ['Veneno', 'Cura', 'Bomba'], r: 2, e: 1 } } }, graus: [{ pts: 10, mais: { iv: 8, ke: 1 } }, { pts: 25, mais: { kr: 9 } }] });
ok(H.efetiva(dt, 0).sp.inv.kit.e === 1 && H.efetiva(dt, 1).sp.inv.kit.e === 2 && H.efetiva(dt, 1).sp.inv.kit.r === 2 && H.efetiva(dt, 2).sp.inv.kit.r === 6 && dt.sp.inv.kit.e === 1, 'a tabela cresce com o grau, sem mexer na habilidade');
const g = H.norm({ id: 'hb3', nome: 'Patada', tipo: 'Ativo', forma: 'Forma de Urso', sp: { m: 'alvo', al: 1, d: 2 } });
ok(g.forma === 'Forma de Urso', 'só nesta forma');
ok(/invoca Lobo/i.test(H.descAuto(h)) && /vira a forma por 3 turnos/i.test(H.descAuto(t)), 'a descrição automática');
console.log(f ? f + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(f ? 1 : 0);
