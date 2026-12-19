// Lote 371: /t — cada dado é um teste; conta quantos passaram e quantos falharam (o bônus vale para cada dado).
const D = require('../../tc/dice.js');
let n = 0, f = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FALHOU:', m); } };
const c = D.command('/t 5d20 > 10, 6d20+2 >= 8');
ok(c.type === 'conta' && c.grupos.length === 2 && c.grupos[1].bonus === 2, 'lê dois grupos e o bônus');
for (let i = 0; i < 50; i++) {
  const r = D.rollConta(c.grupos);
  ok(r.ok && r.passaram + r.falharam === 11 && r.total === r.passaram, 'passaram + falharam = número de dados');
  ok(r.grupos[0].rolls.every((v, j) => (v > 10) === r.grupos[0].passou[j]), 'cada dado comparado com o alvo');
  ok(r.grupos[1].rolls.every((v, j) => (v + 2 >= 8) === r.grupos[1].passou[j]), 'o bônus em cada dado');
  ok(D.diceOf(r).length === 11, 'os dados vão para o auditor');
}
ok(/passa|falh/.test(D.summary(D.rollConta(c.grupos))), 'o resumo diz quantos passaram');
ok(D.command('/t 4d20').type === 'erro', 'sem alvo: erro');
ok(D.command('/t 2d6+1d4 > 3').type === 'erro', 'dois tipos de dado num grupo: erro');
ok(D.command('/teste 4d20 <= 5').type === 'conta', '/teste também vale');
ok(D.command('/r 5d20 > 10').type === 'dados', '/r continua somando');
ok(D.HELP.some(h => h.cmd.startsWith('/t ')), 'a ajuda cita o /t');
console.log(f ? f + ' de ' + n + ' falharam' : n + ' verificações passaram'); process.exit(f ? 1 : 0);
