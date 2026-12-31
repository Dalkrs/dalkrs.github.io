// Lote 546: as contas do pedido de atualização (a foto da ficha, o que mudou, o dia que vira às 6).
const P = require('../../tc/pedidos.js'); let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } };
const l = { ficha: { level: 5, tiers: { FOR: 'A' }, itens: [{ id: 'a', nome: 'Espada', bonus: { FOR: 3, DES: 0 }, equipado: true, qtd: 1 }], habilidades: [{ id: 'h', nome: 'Corte' }] }, skills: { pontos: {} } }, c = o => JSON.parse(JSON.stringify(o));
const b = P.foto(l); ok(!P.mudou(b, l).length, 'nada mudou');
{ const x = c(l); x.ficha.itens[0] = { qtd: 4, equipado: false, bonus: { DES: 0, FOR: '3', AGI: null }, nome: 'Espada', id: 'a', nota: '' }; ok(!P.mudou(b, x).length, 'equipar, gastar, ordem dos campos e vazio não contam: ' + P.mudou(b, x)); }
{ const x = c(l); x.ficha.itens[0].bonus.FOR = 4; x.ficha.itens.push({ id: 'n', nome: 'Bota' }); x.ficha.habilidades = []; x.ficha.level = 6; x.ficha.tiers.FOR = 'S'; x.skills.pontos = { a: 1 }; const m = P.mudou(b, x).join('|'); ok(m === 'Item mudou: Espada|Item novo: Bota|Saiu a habilidade: Corte|Atributos|Raça, classe ou pontos|Nível 5 para 6', m); }
{ const x = c(l); x.estado = { rec: { hp: 1 } }; ok(!P.mudou(b, x).length, 'perder Vida não conta'); }
const p = P.novo(l, ['equip', 'habs', 'outro'], '  oi  ', 1000); ok(P.textoQ(p.q) === 'Equipamento, habilidade e outra coisa' && p.t === 'oi' && JSON.stringify(p).length < 700, P.textoQ(p.q));
const noite = new Date(2026, 11, 30, 23, 0).getTime(), h = 36e5; ok(P.dia(noite) === '2026-12-30' && P.dia(noite + 3 * h) === '2026-12-30' && P.dia(noite + 8 * h) === '2026-12-31', 'a madrugada ainda é a mesma sessão');
ok(P.situacao(P.ler({ ped: p }), '2026-12-30') === 'aberto' && P.situacao(P.ler({ ped: { ...p, n: { d: '2026-12-30' } } }), '2026-12-30') === 'espera' && P.situacao(P.ler({ ped: { ...p, n: { d: '2026-12-30' } } }), '2026-12-31') === 'aberto' && P.situacao(P.ler({ ped: { ...p, f: { em: 1, m: [] } } }), 'x') === 'feito' && P.ler({ ped: 3 }) === null && P.ler(null) === null, 'as situações');
console.log(f ? `${n - f} passaram, ${f} falharam` : `${n} verificações passaram`); process.exit(f ? 1 : 0);
