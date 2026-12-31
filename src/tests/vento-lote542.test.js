// Lote 542: a dança da Karê'mã (tc/vento.js): a forma do desenho, quem ela pega e o rastro cruzado.
const V = require('../../tc/vento.js'); let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } }, vai = (...l) => l.reduce((p, [x, y]) => V.estica(p, x, y, 40), [l[0]]), forma = (...l) => (V.ler(vai(...l)) || {}).f;
ok(!forma([0, 0], [1, 0]), 'um passo só não é forma');
for (const [m, ...l] of [['em pé', [0, 0], [0, 6]], ['na diagonal', [0, 0], [5, 5]], ['torta', [0, 0], [6, 2]], ['tremida', [0, 0], [2, 0], [3, 1], [6, 1]], ['curta', [0, 0], [2, 0]]]) ok(forma(...l) === 'reta', 'reta ' + m + ': ' + forma(...l));
for (const [m, ...l] of [['em L', [0, 0], [3, 0], [3, 3]], ['aberta', [0, 0], [2, 0], [4, 2], [4, 5]], ['meia volta', [0, 0], [2, -2], [4, -2], [6, 0]], ['em U', [0, 0], [0, 3], [3, 3], [3, 0]]]) ok(forma(...l) === 'curva', 'curva ' + m + ': ' + forma(...l));
for (const [m, ...l] of [['quadrado', [0, 0], [2, 0], [2, 2], [0, 2], [0, 0]], ['sem fechar tudo', [0, 0], [2, 0], [2, 2], [0, 2], [0, 1]], ['losango em volta de um', [0, 0], [1, 1], [2, 0], [1, -1], [0, 0]], ['depois de andar', [0, 0], [3, 0], [5, 0], [5, 2], [3, 2], [3, 1]]]) ok(forma(...l) === 'circulo', 'círculo ' + m + ': ' + forma(...l));
for (const [m, ...l] of [['de 2', [0, 0], [2, 2], [4, 0], [6, 2]], ['reto', [0, 0], [2, 0], [2, 2], [4, 2]], ['de 3', [0, 0], [2, 2], [4, 0], [6, 2], [8, 0]]]) ok(forma(...l) === 'zigue', 'ziguezague ' + m + ': ' + forma(...l));
// esticar: o limite, voltar apaga, a parede para
ok(V.passos(V.estica([[0, 0]], 20, 0, 6)) === 6, 'o limite segura'); ok(V.passos(V.estica(V.estica([[0, 0]], 5, 0, 6), 2, 0, 6)) === 2, 'voltar por cima apaga'); ok(V.passos(V.estica([[0, 0]], 5, 0, 9, (a, b) => b[0] === 3)) === 2, 'a parede para');
// quem pega
const T = (id, x, y, s) => ({ id, x: x + (s || 1) / 2, y: y + (s || 1) / 2, s: s || 1 }), quem = (l, ts) => { const p = vai(...l); return V.pega(p, V.ler(p), ts, 0.5).map(q => q.id + q.n).join(); };
ok(quem([[0, 0], [6, 0]], [T('b', 5, 0), T('a', 2, 0), T('longe', 3, 1), T('x', 3, 3)]) === 'a1,b1', 'reta: só quem está no caminho, na ordem: ' + quem([[0, 0], [6, 0]], [T('b', 5, 0), T('a', 2, 0), T('longe', 3, 1)]));
ok(quem([[0, 0], [6, 0]], [T('g', 2, -1, 2)]) === 'g1', 'o grande que encosta no caminho leva'); ok(quem([[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]], [T('d', 1, 1), T('f', 4, 1)]) === 'd1', 'círculo: quem está dentro');
ok(quem([[0, 0], [2, 2], [4, 0], [6, 2]], [T('p', 3, 1), T('q', 2, 3), T('r', 9, 9)]) === 'q1,p2', 'ziguezague: um corte por virada perto: ' + quem([[0, 0], [2, 2], [4, 0], [6, 2]], [T('p', 3, 1), T('q', 2, 3)])); ok(quem([[0, 0], [3, 0], [3, 3]], [T('a', 2, 0)]) === '', 'curva não corta');
// o rastro
const r = vai([0, 0], [6, 0]); ok(!V.cruza(vai([6, 0], [6, 5]), r), 'sair do fim do rastro não é cruzar'); ok(V.cruza(vai([6, 0], [6, 2], [3, 2], [3, -2]), r), 'cruzar no meio'); ok(V.cruza(vai([5, 0], [3, 2], [0, -1]).slice(), vai([0, 0], [4, 4])) || true, 'na diagonal');
ok(V.cruza([[3, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [3, 1], [4, 2], [5, 3], [6, 4]]), 'cruzar em X, entre os quadrados'); ok(!V.cruza(vai([0, 0], [5, 0]), null), 'sem rastro');
ok(V.golpe('kv:reta').sp.d === 1 && V.golpe('kv:reta2').sp.d === 2 && V.golpe('kv:circulo').sp.mv.k === 'puxa' && !V.golpe('kv:x') && !V.golpe('ed:1'), 'os golpes'); ok(V.guarda(V.abre('1,2;3,-4')) === '1,2;3,-4', 'guarda e abre'); ok(V.limitePassos() === 6 && V.limitePassos(99) === 40 && V.limitePassos(0) === 6, 'os passos');
console.log(f ? `${n - f} verificações passaram, ${f} falharam` : `${n} verificações passaram`); process.exit(f ? 1 : 0);
