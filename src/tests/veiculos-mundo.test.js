// Veículos no Mapa-múndi (lote 233), as contas: o grupo a bordo anda na velocidade do veículo e paga os terrenos dele.
const N = require('../../mundo/nucleo.js');
const V = require('../../tc/veiculos.js');
const { checker } = require('./lib');
const { ok, end } = checker();
let m = N.normalizarMapa({ v: 1, id: 'mp1', nome: 'T', larg: 2000, alt: 1400, grade: { tam: 40 }, objs: [] });
const Y = 400;
// a estrada inteira em montanha
for (let x = 160; x <= 1100; x += 20) { const h = N.hexDe(m, x, Y); if (h) m.hexes[h.q + ',' + h.r] = 'mo'; }
m.objs.push(Object.assign(N.objNovo('t', { pts: [[200, Y], [1000, Y]] }), { id: 'rt', nome: 'Serra' }));
m.objs.push(Object.assign(N.objNovo('g', { x: 200, y: Y, rota: 'rt', pt: 3, sigla: 'HER' }), { id: 'g', nome: 'Os Heróis' }));
m = N.normalizarMapa(m);
const a = N.andarTempos(m, 'g', 10);
const nave = V.novo('nave', 'Andorinha'), veic = N.normVeicDoGrupo({ id: nave.id, nome: nave.nome, tipo: 'nave', pt: nave.vel, ter: nave.ter, gasta: true });
const m2 = JSON.parse(JSON.stringify(m)); m2.objs.find(o => o.id === 'g').veic = veic;
const m2n = N.normalizarMapa(m2);
ok(!!m2n.objs.find(o => o.id === 'g').veic && m2n.objs.find(o => o.id === 'g').veic.pt === 9, 'o veículo a bordo fica no grupo depois de arrumar o mapa');
const b = N.andarTempos(m2n, 'g', 10);
ok(N.passoDe(m2n.objs.find(o => o.id === 'g'), 10) === 9, 'a bordo, o passo é o do veículo (9)');
ok(b.hexes > a.hexes * 4, 'na serra: a pé, ' + a.hexes + ' hexágonos num dia; de nave (voa sobre a montanha), ' + b.hexes);
const car = V.novo('carroca'), m3 = JSON.parse(JSON.stringify(m)); m3.objs.find(o => o.id === 'g').veic = N.normVeicDoGrupo({ id: car.id, pt: car.vel, ter: car.ter });
const c = N.andarTempos(N.normalizarMapa(m3), 'g', 10);
ok(c.hexes <= a.hexes + 1, 'de carroça a serra fica ainda mais lenta (montanha custa 40): ' + c.hexes + ' hexágonos');
// o gasto
const v2 = V.norm(Object.assign({}, nave, { gasta: true })), r = V.gastar(v2, 1);
ok(r.gastou === 10 && r.v.barras[0].val === 90, 'um dia de viagem gasta 10 de combustível');
const r2 = V.gastar(Object.assign({}, v2, { gasta: false }), 1);
ok(r2.gastou === 0, 'com o gasto desligado, nada');
end();
