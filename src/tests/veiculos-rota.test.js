// Lote 235: a rota mais rápida (grupo → hexágono), parar sem combustível e o acampamento.
const N = require('../../mundo/nucleo.js');
const { checker } = require('./lib');
const { ok, end } = checker();
let m = N.normalizarMapa({ v: 1, id: 'mp1', nome: 'T', larg: 2000, alt: 1400, grade: { tam: 40 }, objs: [] });
// um muro de montanha com uma brecha em baixo, e um lago no meio
for (let x = 520; x <= 620; x += 10) for (let y = 0; y <= 1000; y += 10) { const h = N.hexDe(m, x, y); m.hexes[h.q + ',' + h.r] = 'mo'; }
m = N.normalizarMapa(m);
const de = N.hexDe(m, 200, 400), para = N.hexDe(m, 1000, 400);
const pe = N.rotaMaisRapida(m, de, para, null);
const de2 = N.hexDe(m, 200, 950), para2 = N.hexDe(m, 1000, 950), pe2 = N.rotaMaisRapida(m, de2, para2, null);
ok(pe2.some(h => N.centroHex(m, h.q, h.r).y > 1000), 'perto da brecha, a pé dá a volta em vez de subir a serra');
ok(pe && pe[0].q === de.q && pe[pe.length - 1].q === para.q, 'acha um caminho do começo ao fim');
ok(pe.length - 1 === N.distHex(de, para), 'longe da brecha, subir a serra é mais rápido que dar a volta');
const nave = N.rotaMaisRapida(m, de, para, { veic: { tipo: 'nave', ter: { mo: 5 } } });
ok(nave.length - 1 === N.distHex(de, para), 'de nave, vai reto por cima da serra');
const pts = N.pontosDoCaminho(m, nave);
ok(pts.length === 2, 'a rota reta vira só dois pontos');
// a água: a pé não entra
let m2 = JSON.parse(JSON.stringify(m)); m2.hexes = {};
const alvo = N.hexDe(m2, 1000, 400); m2.hexes[alvo.q + ',' + alvo.r] = 'ag';
m2 = N.normalizarMapa(m2);
ok(N.rotaMaisRapida(m2, de, alvo, null) === null, 'a pé não entra na água');
ok(!!N.rotaMaisRapida(m2, de, alvo, { veic: { tipo: 'nave', ter: {} } }), 'de nave, entra');
// sem combustível
m.objs.push(Object.assign(N.objNovo('t', { pts: [[200, 400], [1000, 400]] }), { id: 'rt' }));
m.objs.push(Object.assign(N.objNovo('g', { x: 200, y: 400, rota: 'rt', pt: 3 }), { id: 'g', nome: 'Os Heróis', veic: { id: 'v1', nome: 'Andorinha', tipo: 'nave', pt: 9, vazio: 'Combustível' } }));
m = N.normalizarMapa(m);
ok(m.objs.find(o => o.id === 'g').veic.vazio === 'Combustível', 'o "vazio" fica no grupo');
const r = N.andarTempos(m, 'g', 3);
ok(!r.ok && r.semComb && /combustível/.test(r.msg), 'sem combustível o grupo não anda: ' + r.msg);
// acampado
const m3 = JSON.parse(JSON.stringify(m)); const g3 = m3.objs.find(o => o.id === 'g'); delete g3.veic.vazio; g3.pausado = true; g3.acampado = true;
const n3 = N.normalizarMapa(m3);
ok(n3.objs.find(o => o.id === 'g').acampado === true, 'o acampamento fica no grupo');
const r3 = N.andarTempos(n3, 'g', 3);
ok(!r3.ok && /Seguir viagem/.test(r3.msg), 'acampado não anda: ' + r3.msg);
// a rota de clique guarda a marca "auto"
const t = N.normalizarMapa({ v: 1, id: 'x', nome: 'x', larg: 100, alt: 100, objs: [Object.assign(N.objNovo('t', { pts: [[1, 1], [50, 50]] }), { auto: true })] }).objs[0];
ok(t.auto === true, 'a rota de clique fica marcada');
end();
