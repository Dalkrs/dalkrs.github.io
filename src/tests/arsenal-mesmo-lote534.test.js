// Lote 534: "no 3º golpe no mesmo alvo" não é "a cada 3 golpes"; e as regiões das cartas (as prontas e as da mesa).
const A = require('../../tc/arsenal.js'), C = require('../../tc/cartas.js'); let n = 0, ruim = 0;
const ok = (c, t) => { n++; if (!c) { ruim++; console.log('✗ FALHA ' + t); } else console.log('ok ' + t); };
const it = [{ id: 'x', ef: [{ id: 'seg', q: 'mesmo', n: 3, f: { k: 'dano', v: '5' } }, { id: 'gua', q: 'mesmo', n: 3, g: 1, f: { k: 'dano', v: '5' } }, { id: 'cada', q: 'cada', n: 3, f: { k: 'dano', v: '5' } }] }];
let m = {}; const bate = (alvo, golpe) => { const r = A.avaliar({ q: 'acertar', alvo, golpe }, it, m); m = r.mem; return r.sai.map(x => x.e.id).join('+'); };
ok(['A', 'A', 'B', 'A', 'A', 'A'].map(bate).join(',') === ',,cada,gua,,seg+cada', 'A A B A A A: cada conta todos; o que espera volta de onde parou; o seguido recomeça');
m = {}; ok([['A', 1], ['B', 1], ['A', 2], ['B', 2], ['A', 3], ['B', 3]].map(x => bate(...x)).join(',') === ',,cada,,seg+gua,seg+gua+cada', 'o golpe em área conta 1 em cada um');
m = {}; bate('A', 1); bate('A', 2); const e = A.efeito(it[0].ef[0]); ok(A.contagem(m, it[0], e, 'A') === 2 && A.contagem(m, it[0], e, 'B') === 0, 'a contagem é de cada alvo');
ok(A.texto(e) === 'No 3º acerto no mesmo alvo, em seguida: causa 5 de dano.', 'o texto diz qual dos dois é');
const k = C.regiaoNova('Karvevas', '#7A4FB0'); ok(k === 'c:#7a4fb0:Karvevas' && C.naipe(k)[1] === 'Karvevas' && C.naipe(k)[3] === '#7a4fb0', 'a região da mesa');
ok(C.rosto({ np: k }).np === k && C.normCasa({ k: 'n', np: k }).n === 'Qualquer carta da região Karvevas', 'ela fica na carta e serve nas combinações');
ok(C.naipe('c:#zzz:x')[0] === 'arcano' && !C.regiaoNova('', '#ffffff') && C.regiaoNova('<b>a"', '#ffffff') === 'c:#ffffff:ba', 'o que vier torto não passa');
ok(C.REGIOES.flatMap(r => r[1]).sort().join() === C.NAIPES.map(x => x[0]).sort().join(), 'toda região está num grupo'); ok(C.normCt({ sb: 'sol', np: 'copas' }).np === 'copas', 'as de antes continuam');
console.log(ruim ? ruim + ' FALHA' : n + ' ok'); process.exit(ruim ? 1 : 0);
