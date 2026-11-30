// A Leitura (lote 215), as contas (tc/leitura.js): os livros da estante, a cópia na ficha (o prêmio escondido não vai),
// o dado com o ajuste, os pontos presos no total, o que conferir (dar e tirar) e os conhecimentos.
const L = require('../../tc/leitura.js');
const { ok, end } = require('./lib').checker();
const j = JSON.stringify;

const livro = L.livroDe({ id: 'lv_runas', nome: '  Tratado   das Runas ', total: 300, dado: 'd100', fixa: 10, esconder: true,
  metas: [{ id: 'mt_b', em: 200, tipo: 'aptidao', nome: 'Ler runas', desc: 'Lê as runas dos anões.' },
    { id: 'mt_a', em: 100, tipo: 'skill', uso: 'Passivo', nome: 'Olho rúnico', desc: 'Vê runas escondidas.' },
    { id: 'mt_c', em: 900, tipo: 'conhecimento', nome: 'A queda de Hemvria' }, { id: 'mt_a', em: 5, tipo: 'skill' }, { id: '!!', em: 1 }] });
ok(livro.nome === 'Tratado das Runas' && livro.dado === '1d100' && livro.fixa === 10 && livro.esconder, 'o livro arrumado: o nome, o dado (d100 → 1d100), o bônus, esconder');
ok(j(livro.metas.map(m => [m.id, m.em])) === j([['mt_a', 100], ['mt_b', 200], ['mt_c', 300]]), 'as metas em ordem; a que passa do total fica no total; a repetida e a sem id saem: ' + j(livro.metas.map(m => [m.id, m.em])));
ok(livro.metas[0].uso === 'Passivo' && !('uso' in livro.metas[1]), 'a skill guarda o tipo (Passivo); a aptidão, não');
ok(L.dadoLimpo('2d6') === '2d6' && L.dadoLimpo('1d100+5') === '' && L.dadoLimpo('d1') === '' && L.dadoLimpo('x') === '', 'o dado: só "NdF" (o bônus vem à parte)');
ok(L.livroDe({ id: 'lv_x' }).dado === '1d100' && L.livroDe({ id: 'lv_x' }).total === 100, 'sem nada: 1d100 e 100 pontos');

const c0 = L.copiaDoLivro(livro, 'lc_dain1');
ok(c0.pts === 0 && c0.l === 'lv_runas' && c0.metas.every(m => !m.tipo && !m.nome), 'a cópia na ficha: 0 pontos; com os prêmios escondidos, só o ponto de cada meta: ' + j(c0.metas));
const aberto = L.copiaDoLivro(Object.assign({}, livro, { esconder: false }), 'lc_lia1');
ok(aberto.metas[0].tipo === 'skill' && aberto.metas[0].nome === 'Olho rúnico', 'sem esconder, o prêmio vai junto');
ok(j(L.dadoDe(c0)) === j({ dado: '1d100', fixa: 10, expr: '1d100+10', ajustado: false }), 'o dado do livro: 1d100+10');
const aj = L.leituraDe(Object.assign({}, c0, { aj: { dado: '1d20', fixa: -2 } }));
ok(L.dadoDe(aj).expr === '1d20−2' && L.dadoDe(aj).ajustado, 'o ajuste do personagem: 1d20−2');
ok(L.depoisDe(c0, 57) === 57 && L.depoisDe(Object.assign({}, c0, { pts: 280 }), 90) === 300 && L.depoisDe(c0, -5) === 0, 'os pontos ficam entre 0 e o total');

// conferir: a barra passou de 100 → dar a skill (o prêmio vem da estante)
let c = L.leituraDe(Object.assign({}, c0, { pts: 140 }));
let r = L.aConferir(c, livro);
ok(j(r.dar.map(m => m.id)) === j(['mt_a']) && r.dar[0].nome === 'Olho rúnico' && !r.tirar.length, 'aos 140: dar a meta dos 100 (com o prêmio da estante)');
ok(j(L.aConferir(c, null).dar) === '[]', 'sem a estante (no aparelho do jogador), o prêmio escondido não é dado');
c = L.marcar(c, 'mt_a', true, r.dar[0]);
ok(c.metas[0].ok && c.metas[0].nome === 'Olho rúnico' && !c.metas[1].nome, 'marcada: a meta alcançada mostra o prêmio; as outras continuam escondidas');
ok(j(L.aConferir(c, livro)) === j({ dar: [], tirar: [] }), 'conferida: nada a fazer');
c = L.leituraDe(Object.assign({}, c, { pts: 300 }));
r = L.aConferir(c, livro);
ok(j(r.dar.map(m => m.id)) === j(['mt_b', 'mt_c']), 'ao chegar ao fim: dar as duas que faltam');
c = r.dar.reduce((x, m) => L.marcar(x, m.id, true, m), c);
ok(j(L.conhecimentos([c])) === j([{ nome: 'A queda de Hemvria', desc: '', livro: 'Tratado das Runas' }]) && L.terminado(c), 'o conhecimento aparece na lista; o livro foi lido até o fim');
c = L.leituraDe(Object.assign({}, c, { pts: 150 }));
r = L.aConferir(c, livro);
ok(j(r.tirar.map(m => m.id)) === j(['mt_b', 'mt_c']) && !r.dar.length, 'a barra voltou para 150: tirar as duas de cima');
c = L.marcar(L.marcar(c, 'mt_b', false, null), 'mt_c', false, null);
ok(!c.metas[1].ok && !c.metas[1].nome && c.metas[0].ok, 'tirada (no livro que esconde): o prêmio volta a ficar escondido');
// a estante mudou: a cópia nova guarda os pontos, o ajuste e as metas já alcançadas
const novo = L.livroDe(Object.assign({}, livro, { nome: 'Tratado das Runas (2ª ed.)', total: 400 }));
const c2 = L.copiaDoLivro(novo, c.id, Object.assign({}, c, { aj: { fixa: 5 }, hist: [{ v: 57, t: 1, r: '1d100+10 [47] +10', q: 'Dain' }] }));
ok(c2.nome === 'Tratado das Runas (2ª ed.)' && c2.total === 400 && c2.pts === 150 && c2.aj.fixa === 5 && c2.metas[0].ok && c2.metas[0].nome === 'Olho rúnico' && c2.hist.length === 1, 'o livro mudou na estante: a cópia recebe o texto novo e guarda os pontos, o ajuste, as leituras e o que já foi alcançado');
ok(L.idDoPremio('lc_dain1', 'mt_a') === 'lvdain1_a' && /^[A-Za-z0-9_-]{1,40}$/.test(L.idDoPremio('lc_' + 'x'.repeat(40), 'mt_' + 'y'.repeat(40))), 'o id do prêmio na ficha (curto e válido)');
ok(L.norm([c, c, { id: 'x y' }, null]).length === 1, 'a lista arrumada: sem repetidas, sem as quebradas');
end();
