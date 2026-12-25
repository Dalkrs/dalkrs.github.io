// Fita Preta (lote 444): as regras, o barulho, os geradores e o facilitador. Só Node: node terror-regras.test.js
const T = require('../../tc/terror.js');
let n = 0, ruim = 0; const ok = (c, t) => { n++; if (!c) { ruim++; console.log('FALHOU: ' + t); } };
const fixo = l => { let i = 0; return () => (l[i++ % l.length] - 0.5) / 6; };
// a ficha e os dados
const f = T.normFicha({ nome: 'Lia', at: { mente: 4 }, pe: { investigacao: 2 }, medo: 3 });
ok(T.PERICIAS.length === 20 && new Set(T.PERICIAS.map(p => p.k)).size === 20, '20 perícias, sem repetir');
let r = T.rolar(f, 'investigacao', fixo([5, 2, 6, 3, 1, 4, 4, 1, 5]));
ok(r.d.length === 6 && r.m.length === 3 && r.suc === 3 && r.um && r.reacao, 'Mente 4 + Investigação 2 + Medo 3: 9 dados, 3 sucessos, e o 1 no Medo descontrola');
r = T.rolar(f, 'investigacao', fixo([1, 1, 1, 1, 1, 1, 4, 4, 4])); ok(!r.um, 'o 1 num dado comum não descontrola');
{ let s = 0; const N = 40000, g = T.normFicha({ at: { mente: 2 } }); for (let i = 0; i < N; i++) if (T.rolar(g, 'mente').suc) s++; ok(Math.abs(s / N - 5 / 9) < 0.02, 'com 2 dados, a chance é de uns 56%'); }
ok(T.normFicha({ at: { corpo: 99 }, pe: { briga: -4 }, medo: 50, img: 'javascript:x', cor: 'red' }).at.corpo === 4 && T.normFicha({ img: 'javascript:x' }).img === '', 'a ficha estragada é consertada');
// o medo, a crise e o trauma
ok(T.mudarMedo(f, -3, 2).medo === 2, 'o Medo não desce abaixo da Tensão'); ok(T.mudarMedo({ medo: 1 }, -1, 3).medo === 1, 'e descansar numa cena tensa não faz o Medo subir');
let c = T.mudarMedo(f, 2); ok(c.medo === 5 && c.crise === 3, 'no 5, a crise começa, com 3 turnos');
let t = T.turnoDeCrise(c); ok(!t.fim && t.f.crise === 2 && t.reacao, 'um turno de crise sorteia uma reação'); t = T.turnoDeCrise(T.turnoDeCrise(t.f).f); ok(t.fim && t.f.medo === 3 && Object.values(t.f.tr).reduce((a, b) => a + b, 0) === 1, 'sem ajuda, acaba com Medo 3 e um trauma');
let a = T.acalmar({ at: { presenca: 2 }, medo: 1 }, c, 'sangue_frio', fixo([6, 2, 3])); ok(a.ok && a.outro.crise === 0 && a.outro.medo === 3 && !Object.keys(a.outro.tr).length && a.quem.medo === 2, 'acalmou: sem trauma, e o medo passa de mão');
a = T.acalmar({ at: { presenca: 2 }, medo: 4 }, c, 'ler_pessoas', fixo([2, 2, 3])); ok(!a.ok && a.outro.crise === 3 && a.quem.crise === 3 && a.barulho === 2, 'falhou com Medo 4: faz barulho e quem ajudou entra em crise também');
a = T.acalmar({ at: { corpo: 3 } }, c, 'calar', fixo([6])); ok(a.ok && a.outro.fer === 1 && a.outro.crise === 3 && a.barulho === 0, 'calar à força: 1 ferimento, e a crise segue por dentro');
{ const g = T.fimDoCaso({ tr: { vozes: 1, culpa: 3 }, medo: 4, uso: ['briga'] }, () => 0.01).f; ok(g.tr.vozes === 1 && g.tr.culpa === 2 && g.medo === 0, 'no fim do caso o trauma baixa, mas nunca some'); }
// a cena
let pior = 9, esc = 0, tot = 0;
for (const ep of ['fita', 'hoje', 'futuro']) for (const lug of T.lugaresDe(ep)) for (const forma of ['corredor', 'fila', 'salao']) for (let q = 3; q <= 6; q++) for (let s = 1; s <= 6; s++) {
  const k = T.gerarCena({ epoca: ep, lugar: lug, forma, n: q, seed: s * 7919 + q }); tot++; const id = [lug, forma, q, s].join(' ');
  for (const x of k.comodos) ok(x.x >= 0.2 && x.y >= 0.2 && x.x + x.w <= 15.85 && x.y + x.h <= 9.85 && x.w > 2.4, 'cômodo dentro da cena: ' + id);
  for (const x of k.comodos) ok(T.distancia(k, k.comodos[0].id, x.id) < 9, 'dá para chegar em todo cômodo: ' + id);
  for (const p of k.portas) for (const o of k.objs) if (!T.OBJ[o.k].f && !T.OBJ[o.k].c) { const v = p.v ? { x: p.x - 20, y: p.y, w: 54, h: 44 } : { x: p.x, y: p.y, w: 44, h: 66 }; ok(!(o.x < v.x + v.w && o.x + o.w > v.x && o.y < v.y + v.h && o.y + o.h > v.y), 'móvel não tapa porta: ' + id + ' ' + o.k); }
  pior = Math.min(pior, k.objs.length); if (k.objs.some(o => T.OBJ[o.k].e)) esc++;
}
ok(pior >= 4, 'toda cena tem móveis (a mais vazia: ' + pior + ')'); ok(esc / tot > 0.95, 'quase toda cena tem esconderijo: ' + esc + '/' + tot);
const k1 = T.gerarCena({ epoca: 'fita', lugar: 'hospital', n: 6, seed: 5 }), k2 = T.gerarCena({ epoca: 'fita', lugar: 'hospital', n: 6, seed: 5 }), forma = k => JSON.stringify(k.objs.map(o => [o.k, o.x, o.y])); ok(forma(k1) === forma(k2), 'a mesma semente dá a mesma cena');
// o barulho
const cor = k1.comodos[0], longe = k1.comodos.map(q => q).sort((x, y) => T.distancia(k1, cor.id, y.id) - T.distancia(k1, cor.id, x.id))[0], meio = q => [Math.round((q.x + q.w / 2) * 64), Math.round((q.y + q.h / 2) * 64)];
k1.cr = { x: meio(cor)[0], y: meio(cor)[1] }; ok(T.barulho(k1, 3, ...meio(cor), 'Maca').aviso.ef === 3, 'no mesmo cômodo, chega inteiro'); ok(T.barulho(k1, 3, ...meio(longe), 'Maca').aviso.ef === 3, 'no vizinho também');
{ const o2 = k1.comodos.find(q => q.id !== cor.id && q.id !== longe.id); k1.cr = { x: meio(o2)[0], y: meio(o2)[1] }; const b = T.barulho(k1, 3, ...meio(longe), 'Maca', 'Lia'); ok(b.aviso.ef === 2 && b.cena.escuta === 2 && !b.cena.aviso, 'a dois cômodos, 1 a menos; abaixo de 4 não há aviso'); const b2 = T.barulho(b.cena, 3, ...meio(longe), 'Maca'); ok(b2.cena.aviso && b2.cena.aviso.niv === 'desconfia', 'em 4, o mestre é avisado'); const ap = T.aproximar(k1, ...meio(longe)); ok(T.comodoEm(ap, ap.cr.x, ap.cr.y) === cor.id, 'ela anda um cômodo na direção do barulho'); }
{ const s = Object.assign({}, k1, { cr: null }); ok(!T.barulho(s, 3, 100, 100, 'x').cena.aviso, 'sem criatura na cena, nenhum aviso'); }
// o que os jogadores recebem
{ const p = JSON.parse(JSON.stringify(k1)); p.comodos[0].visto = 1; p.cr.vis = 0; p.pistas = [{ id: 'x', q: p.comodos[0].id, x: 1, y: 1, t: 'segredo', achada: 0 }]; const u = T.publicar(p), s = JSON.stringify(u); ok(u.comodos.length === 1 && u.objs.every(o => o.q === p.comodos[0].id) && u.cr === null && !/segredo|escuta|"log"/.test(s), 'o jogador só recebe o que já viu: sem a criatura, as pistas e o medidor'); }
// o facilitador
{ const K = T.montarCaso({ n: 'Teste' }); ok(K.cenas.length === 6 && K.pistas.filter(p => p.regra).length === 3 && K.criatura.regra, 'o caso inteiro, amarrado'); const f1 = T.conferir(K); ok(f1.length === 1 && /lugar montado/.test(f1[0].t), 'só falta o lugar do confronto: ' + f1.map(x => x.t).join(' | ')); ok(T.conferir(T.casoVazio('x')).length >= 7, 'o caso vazio diz tudo o que falta'); K.criatura.regra = 'Não olhar para ela'; ok(T.montarCaso(K).criatura.regra === 'Não olhar para ela', 'montar de novo não troca o que o mestre escolheu'); }
ok(T.sugerir('regra', 3, T.LISTAS.regra.slice(0, 3)).every(x => !T.LISTAS.regra.slice(0, 3).includes(x)), 'outras três são outras mesmo'); for (const k in T.LISTAS) ok(new Set(T.LISTAS[k]).size === T.LISTAS[k].length, 'lista sem repetidos: ' + k);
// os mapas
// (lote 446) a munição, a vida, o Medo que sobe sozinho, o teste difícil e o medidor de três erros
{ let f = T.normFicha({ armas: [Object.assign({}, T.ARMAS.fita[0], { id: 'r', mun: 2, res: 5 })] }); let r = T.atirar(f, 'r'); r = T.atirar(r.f, 'r'); ok(r.saiu && r.arma.mun === 0, 'dois tiros esvaziam'); const seco = T.atirar(r.f, 'r'); ok(!seco.saiu && seco.arma.mun === 0, 'sem bala, só o clique'); const c = T.recarregar(r.f, 'r'); ok(c.n === 5 && c.arma.mun === 5 && c.arma.res === 0, 'recarrega só o que há na reserva'); ok(!T.recarregar(c.f, 'r').n, 'reserva vazia não recarrega'); ok(f.armas[0].mun === 2, 'a ficha de antes não muda'); }
for (const ep of ['fita', 'hoje', 'futuro']) for (const a of T.ARMAS[ep]) { const n = T.normArma(a); ok(n.cap === a.cap && n.v === a.v && n.g === a.g, a.n); }
ok(T.vida(0, 3).k === 'bem' && T.vida(1, 3).k === 'cuidado' && T.vida(2, 3).k === 'perigo' && T.vida(3, 3).k === 'caido' && T.bpm(3, 3, 2) === 0 && T.bpm(0, 3, 4) > T.bpm(0, 3, 0), 'a vida e o coração');
{ const j = (id, f, x) => Object.assign({ id, f: T.normFicha(f), naCena: true }, x), junta = (g, l) => g.map(q => { const n = l.find(z => z.id === q.id); return n ? Object.assign({}, q, n) : q; }); let g = [j('a', { medo: 2 }), j('b', { medo: 4 }), j('c', { medo: 1 }, { naCena: false })];
  let l = T.medoAuto(g, 'x', true); g = junta(g, l); ok(g[0].f.medo === 3 && g[1].f.medo === 5 && g[1].f.crise === 3 && g[2].f.medo === 1, 'ver a criatura: +1 para quem está na cena'); l = T.medoAuto(g, 'x', true); g = junta(g, l); ok(g[0].f.medo === 4 && g[2].f.medo === 1, 'o colega em crise: +1 para quem está junto'); ok(!T.medoAuto(g, 'x', true).length, 'e não repete');
  g[0].f.fer = 1; l = T.medoAuto(g, 'x', true); g = junta(g, l); ok(g[0].f.medo === 5 && g[0].f.crise === 3, 'se ferir: +1'); const h = [j('a', { medo: 4 }), j('b', { medo: 5, crise: 3 })]; ok(T.medoAuto(h, 'x', false).find(z => z.id === 'a').f.medo === 4, 'o susto do colega não derruba ninguém: para em 4'); }
{ const f = T.normFicha({}); let i = 0; const s = [0.9, 0.1]; const r = T.rolar(f, 'briga', () => s[i++ % 2], { alvo: 2 }); ok(r.suc === 1 && !r.ok && T.rolar(f, 'briga', () => 0.9, { alvo: 2 }).ok, 'o teste difícil pede 2'); }
{ let c = T.gerarCena({ lugar: 'hospital', seed: 5 }); const q = c.comodos[0], x = (q.x + 1) * 64, y = (q.y + 1.5) * 64; c.cr = { x, y, vis: 0 }; const n = []; for (let k = 0; k < 3; k++) { const b = T.barulho(c, 3, x, y, 'Maca', ''); c = b.cena; n.push(b.aviso.niv); } ok(n.join() === 'desconfia,procura,vem', 'três erros grandes, e ela vem: ' + n); }
for (const ep of ['fita', 'hoje', 'futuro']) for (const tipo of ['cidade', 'bairro', 'local']) for (let s = 1; s < 25; s++) { const m = T.gerarMapa({ epoca: ep, tipo, seed: s * 31, andares: 3 }); if (tipo === 'local') { ok(m.andares.length === 3 && m.andares.every(x => x.q.length >= 4), 'a planta tem 3 andares'); const u = T.publicarMapa(m); ok(u.andares.length === 0, 'nada revelado: nenhum andar'); m.andares[0].q[0].vis = 1; ok(T.publicarMapa(m).andares[0].q.length === 1, 'revelou um cômodo: só ele'); }
  else { ok(m.lug.length >= 4 && m.lug.every(p => p.x > 20 && p.x < 1010 && p.y > 90 && p.y < 760 && p.n), 'lugares dentro do mapa ' + ep + ' ' + tipo + ' ' + s); const u = T.publicarMapa(m); ok(!u.pinos.length && !u.linhas.length && u.lug.every(p => !p.n), 'os alfinetes nascem escondidos'); } }
console.log(ruim ? ruim + ' de ' + n + ' falharam' : 'ok — ' + n + ' conferências'); process.exit(ruim ? 1 : 0);
