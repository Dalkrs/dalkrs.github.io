// Lote 379: a Vida da raça vem da árvore de raça equipada (sem comprar a origem); com duas, a escolhida.
const R = require('../../tc/rules.js');
let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } };
const raca = (id, hp, vv) => ({ id, nome: id, categoria: 'raca', nodes: [{ id: id + '_o', nome: 'Origem', graus: [{ bonus: { HP: hp, 'Vida por VIT': vv } }] }, { id: id + '_f', pais: [id + '_o'], graus: [{ bonus: { HP: 99 } }] }] });
const bib = { arvores: [raca('kit', 32, 1), raca('ana', 24, 3), { id: 'cl', categoria: 'classe', nodes: [] }] };
let v = R.vidaDeRaca({ arvores: ['kit', 'cl'], alocados: {} }, bib);
ok(v.racas.length === 1 && v.vida.vv === 1 && v.vida.base === 32, 'uma raça equipada, origem não comprada: conta ' + JSON.stringify(v.vida));
let b = R.fontesDaArvore({ arvores: ['kit'], alocados: {} }, bib);
ok(JSON.stringify(b).includes('vida da raça'), 'a fonte diz "vida da raça"');
v = R.vidaDeRaca({ arvores: ['kit', 'ana'], alocados: {} }, bib);
ok(v.mestico && v.arv === 'kit' && !v.escolhida, 'duas raças: a primeira até escolher');
v = R.vidaDeRaca({ arvores: ['kit', 'ana'], alocados: {}, vidaMestica: { modo: 'raca', arv: 'ana' } }, bib);
ok(v.vida.vv === 3 && v.vida.base === 24 && v.escolhida, 'duas raças: a escolhida');
const bib2 = { arvores: [Object.assign(raca('nova', 20, 2), { vidaBase: 40 })] };
ok(R.vidaDeRaca({ arvores: ['nova'] }, bib2).vida.base === 40, 'a Vida inicial da Oficina vale no lugar do HP da origem');
// a Vida não conta duas vezes quando a origem também está comprada (árvores ligadas, no Node)
const out = R.fontesDaArvore({ arvores: ['kit'], alocados: { kit_o: 1 } }, bib);
const hp = (out.HP || out.hp || []).reduce((s, x) => s + x.v, 0);
ok(hp === 32, 'o HP da origem conta uma vez só: ' + hp);
console.log(f ? f + ' de ' + n + ' falharam' : n + ' verificações passaram'); process.exit(f ? 1 : 0);
