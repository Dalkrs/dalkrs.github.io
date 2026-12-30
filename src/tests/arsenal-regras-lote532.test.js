// Lote 532: as regras do Arsenal (tc/arsenal.js), sem navegador.
const A = require('../../tc/arsenal.js'), R = require('../../tc/rules.js');
let n = 0, ruins = 0; const ok = (c, t) => { n++; if (!c) { ruins++; console.log('FALHOU: ' + t); } };
const j = JSON.stringify;
// a forja: os números saem da régua, no valor certo em toda faixa e toda peça
for (const f of [1, 2, 3, 4]) for (const p of ['arma', 'armadura', 'bota', 'escudo', 'acessorio']) for (const est of ['eq', 'pre', 'rap', 'so', 'fis', 'mag']) for (const q of [0, 2, 5]) for (const atr of p === 'arma' ? ['FOR', 'CAN', 'DES', 'AGI', 'dp'] : ['']) {
  const x = A.numeros({ peca: p, faixa: f, melhoria: q, atr, estilo: est }), it = Object.assign({ nome: 'X', tipo: p, peca: p, faixa: f, melhoria: q, atr: atr && atr !== 'dp' ? atr : undefined }, x), s = A.semaforo(it);
  if (p === 'acessorio' && q) continue;
  ok(s.s === 'certo', `F${f} ${p} ${est} +${q} ${atr}: ${s.t} ${j(x)}`);
}
// o modelo e a cópia
const mo = A.modelo({ id: 'eq_1', nome: 'Espada longa', tipo: 'arma', peca: 'arma', faixa: 1, bonus: { FOR: 10, DES: 13, AGI: 12 }, ef: [{ id: 'a', q: 'cada', n: 3, f: { k: 'cond', c: 'fogo', r: 2 } }] });
const it = A.deModelo(mo, { id: 'x1' });
ok(A.estado(it) === 'segue', 'a cópia nasce seguindo o modelo');
ok(A.estado(Object.assign({}, it, { equipado: true, uso: 9, troca: 'Mão', ordem: 3 })) === 'segue', 'equipar, usar e o grupo de troca não mudam isso');
ok(A.estado(R.espelharItem ? R.espelharItem(JSON.parse(j(it))) : it) === 'segue', 'a página normaliza o item e ele continua seguindo');
const mel = R.melhorarItem(Object.assign({}, it, { mat: 1 }), 1).it;
ok(A.estado(mel) === 'melhorada', 'melhorar +1 vira Melhorada — ' + A.estado(mel));
ok(A.estado(Object.assign({}, it, { nome: 'Lâmina do Norte' })) === 'reforjada', 'outro nome vira Reforjada');
ok(A.estado(Object.assign({}, it, { bonus: Object.assign({}, it.bonus, { FOR: 11 }) })) === 'reforjada', 'número à mão vira Reforjada');
ok(A.estado(Object.assign({}, mel, { ef: [] })) === 'reforjada', 'melhorada e sem o efeito: Reforjada');
ok(A.estado({ nome: 'Solta', bonus: {} }) === 'unica', 'sem modelo: única');
const mo2 = A.modelo(Object.assign({}, mo, { bonus: { FOR: 12, DES: 13, AGI: 12 } }));
const ac = A.acompanhar(Object.assign({}, it, { equipado: true, troca: 'Mão' }), mo2);
ok(ac && ac.bonus.FOR === 12 && ac.id === 'x1' && ac.equipado && ac.troca === 'Mão' && A.estado(ac) === 'segue', 'o modelo muda e a cópia acompanha, com o que é de quem usa');
ok(A.acompanhar(mel, mo2) === null && A.acompanhar(Object.assign({}, it, { nome: 'Outra' }), mo2) === null, 'a melhorada e a reforjada não mudam');
const v = A.virarModelo(mel); ok(v && v.mo.id !== mo.id && A.estado(v.it) === 'segue' && v.mo.melhoria === 1, 'virar modelo novo');
ok(!('mb' in mo) && !('md' in A.modelo(it)), 'o modelo não guarda carimbo');
// o motor
let mem = {}; const itens = [Object.assign({}, it)];
const passo = ev => { const r = A.avaliar(ev, itens, mem); mem = r.mem; return r.sai.length; };
ok([1, 2, 3, 4, 5, 6].map(() => passo({ q: 'acertar' })).join('') === '001001', 'a cada 3 acertos');
ok(A.avaliar({ q: 'atingido' }, itens, mem).sai.length === 0, 'ser atingido não conta como acertar');
const ef = (q, o) => [{ id: 'i', nome: 'N', ef: [Object.assign({ id: 'z', q, f: { k: 'cura', v: '5' } }, o)] }];
ok(A.avaliar({ q: 'vida', de: 40, para: 20 }, ef('vida', { n: 25 }), {}).sai.length === 1, 'cruzou 25%');
ok(A.avaliar({ q: 'vida', de: 20, para: 10 }, ef('vida', { n: 25 }), {}).sai.length === 0, 'já estava embaixo: não repete');
ok(A.avaliar({ q: 'vida', de: 40, para: 0 }, ef('vida', { n: 25 }), {}).sai.length === 0, 'caiu direto a zero: só o "zerar"');
ok(A.avaliar({ q: 'vida', de: 10, para: 0 }, ef('zerar'), {}).sai.length === 1, 'a Vida zerou');
let m2 = {}; const um = ef('atingido', { lim: 'luta' });
ok(A.avaliar({ q: 'atingido', rodada: 1 }, um, m2).sai.length === 1, 'uma vez por luta: a primeira'); 
ok(A.avaliar({ q: 'atingido', rodada: 1 }, um, m2).sai.length === 1, 'recusar não gasta');
m2 = A.usou(m2, 'i|z', 1); ok(A.avaliar({ q: 'atingido', rodada: 4 }, um, m2).sai.length === 0, 'aplicar gasta até o fim da luta');
ok(A.avaliar({ q: 'atingido', rodada: 2 }, ef('atingido', { lim: 'rodada' }), A.usou({}, 'i|z', 1)).sai.length === 1 && A.avaliar({ q: 'atingido', rodada: 1 }, ef('atingido', { lim: 'rodada' }), A.usou({}, 'i|z', 1)).sai.length === 0, 'uma vez por rodada');
ok(A.avaliar({ q: 'inimigo', tipos: ['FOGO'] }, ef('inimigo', { ti: 'FOGO' }), {}).sai.length === 1 && A.avaliar({ q: 'inimigo', tipos: ['GELO'] }, ef('inimigo', { ti: 'FOGO' }), {}).sai.length === 0, 'o tipo da habilidade do inimigo');
ok(A.efeitos([{ q: 'acertar', f: { k: 'dano', v: 'alert(1)' } }, { q: 'x', f: { k: 'cura', v: '3' } }, { q: 'acertar', f: { k: 'cond', c: 'inventada' } }]).length === 0, 'efeito torto não entra');
ok(A.rolar('2d6+3', () => 0) === 5 && A.rolar('4') === 4 && A.quantia('2 D 6') === '2d6', 'as quantias');
// o que ainda depende de dado ou teste
const te = (q, em) => A.efeito({ q: 'zerar', f: { k: 'cura', v: '1', em }, te: q });
ok(/se tirar 13 ou mais em 1d20/.test(A.texto(te({ k: 'dado', d: 20, n: 13 }))), 'o dado: ' + A.texto(te({ k: 'dado', d: 20, n: 13 })));
ok(/teste de VIT \(15 ou mais\)/.test(A.texto(te({ k: 'teste', a: 'VIT', n: 15 }))) && !te({ k: 'disputa', a: 'CAN' }, 'eu').te && te({ k: 'disputa', a: 'CAN' }, 'alvo').te.k === 'disputa' && !te({ k: 'teste', a: 'XX' }).te, 'o teste e a disputa (esta só contra um alvo)');
// evoluir
const pc = { id: 'p', level: 11, itens: [{ id: 'a', nome: 'Espada', tipo: 'arma', atr: 'FOR', faixa: 2, mat: 1, melhoria: 2, equipado: true, bonus: { FOR: 16, DES: 20, AGI: 15 } }, { id: 'b', nome: 'Bota', peca: 'bota', faixa: 3, bonus: { ESQ: 22 } }, { id: 'c', nome: 'Corda', peca: 'fora', bonus: {} }] };
const at = A.atrasadas(pc); ok(at.length === 1 && at[0].it.bonus.FOR === 22 && at[0].it.faixa === 3 && !at[0].it.melhoria, 'só a espada ficou para trás — ' + j(at.map(x => x.muda)));
ok(R.itemNaRegra(at[0].it, 11).estado === 'no' && !R.itemNaRegra(at[0].it, 11).outros.acima, 'evoluída, fica no valor certo');
for (let i = 0; i < 400; i++) { const f = 1 + i % 3, r = k => Math.floor(Math.random() * k), a = { id: 'r', nome: 'R', faixa: f, tipo: ['arma', 'armadura', 'escudo'][i % 3], bonus: { FOR: r(30), DES: r(30), AGI: r(20), DFF: i % 3 === 1 ? r(30) : 0, DFM: i % 3 === 1 ? r(30) : 0, BLQ: i % 3 === 2 ? 10 + r(20) : 0 } };
  const x = A.evoluir(a, 25); if (!x) continue; ok(Object.keys(a.bonus).every(k => x.it.bonus[k] >= a.bonus[k]) && x.it.faixa === 4, 'evoluir nunca baixa um número — ' + j([a, x.it])); ok(A.evoluir(x.it, 25) === null, 'evoluir duas vezes não muda — ' + j(x.it)); }
// os pendentes
let p = A.pendentes([pc], {}); ok(!p.pend.length && p.novos.p === 11, 'a primeira vez não cobra');
p = A.pendentes([pc], { p: 10 }); ok(p.pend.length === 1 && p.pend[0].de === 10 && p.pend[0].pecas.length === 1, 'subiu: cobra');
ok(!A.pendentes([pc], { p: 11 }).pend.length && A.pendentes([pc], { p: 12 }).novos.p === 11, 'conferido, ou voltou o nível: não cobra');
// sugestões
const bib = A.normBib([mo, { nome: 'Bota do vento', peca: 'bota', faixa: 3, bonus: { ESQ: 22 } }, { nome: 'Cajado', peca: 'arma', faixa: 3, cl: ['Druida'], bonus: { CAN: 22 } }, { nome: 'Peitoral', peca: 'armadura', faixa: 3, bonus: { DFF: 20, DFM: 20 } }]);
const s = A.sugerir(bib, pc, ['Samurai']); ok(s.length && s[0].m.nome === 'Peitoral' && !s.some(x => x.m.nome === 'Cajado'), 'sugere o que falta e respeita a classe — ' + s.map(x => x.m.nome));
console.log(n - ruins + ' ok' + (ruins ? ', ' + ruins + ' falharam' : '')); process.exit(ruins ? 1 : 0);
