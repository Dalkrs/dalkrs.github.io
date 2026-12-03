// Lote 238: a Mana. Todas as classes usam a mesma energia (0 a 20), +2 no começo de cada turno, o desenho da chama,
// as abas das classes nas habilidades e a cor de cada habilidade (Força, Canalização, Híbrida, Proibida) com o elemento.
const B = require('../../tc/barras.js');
const P = require('../../tc/barras-painel.js');
const H = require('../../tc/habilidades.js');
global.TC = global.TC || {}; TC.rules = require('../../tc/rules.js');
const { checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
// as barras: duas classes viram uma Mana só, a raça fica com a dela
const A = { mago: { id: 'cm', categoria: 'classe', nome: 'Mago', nodes: [] }, gun: { id: 'cg', categoria: 'classe', nome: 'Gunner', nodes: [] }, nec: { id: 'a6u9yzd4xi', categoria: 'classe', nome: 'X', nodes: [] }, anao: { id: 'aaj23w9sif', categoria: 'raca', nome: 'Anão', nodes: [] } };
const dp = B.doPersonagem(['aaj23w9sif', 'cm', 'cg', 'a6u9yzd4xi'], id => Object.values(A).find(a => a.id === id));
ok(j(dp.map(b => [b.nome, b.max, b.arvs.length])) === j([['Calor da Forja', 20, 1], ['Mana', 20, 3]]), 'três classes, uma Mana só; a raça segue com a barra dela: ' + j(dp.map(b => b.nome)));
ok(dp[1].inicio === 4, '(lote 290) a Mana começa em 4 em toda classe');
{ const esp = { id: 'ce', categoria: 'classe', nome: 'Especial', nodes: [], barraDef: { nome: 'X', max: 20, inicio: 7, especial: true } }, velha = { id: 'cv', categoria: 'classe', nome: 'Velha', nodes: [], barraDef: { nome: 'Foco', max: 20, inicio: 9 } };
  ok(B.defDaArvore(velha).inicio === 4 && B.defDaArvore(esp).inicio === 7, '(lote 290) a classe velha (Início 9) começa em 4; a classe especial, no Início dela (7)'); }
// o painel: toda classe abre a Mana; +2 no começo do turno
ok(P.barraDaArvore(A.gun) === 'mana' && P.barraDaArvore('a_necromante') === 'mana' && P.barraDaArvore('a_kitsune') === 'kitsune', 'no painel, toda classe abre a Mana (e a raça, a dela)');
const b = P.instancia('mana', 6, null, {}), at = { chave: 'x', nome: 'Dain', dono: 'jogador', barras: [b], aba: 0, aberto: true, linhas: [], rodada: () => 1, logar(t){ this.linhas.push(t); } };
P.comecarTurno(at);
ok(b.v === 8 && /\+2 Mana/.test(at.linhas.join(' ')), 'no começo do turno: +2 de Mana (6 → ' + b.v + ')');
const face = P.BARRA.mana.face.call(P.BARRA.mana, b.s, 10, b);
ok(/clipPath/.test(face) && /#3d8fe0/.test(face), 'o desenho: a chama que enche');
// as abas das classes e as cores
b.habs = [{ nome: 'Bola de Fogo', custo: 6, classe: 'Mago', el: 'FOGO', td: 'canal' }, { nome: 'Tiro Duplo', custo: 4, classe: 'Gunner', td: 'forca' }, { nome: 'Pacto', custo: 8, classe: 'Mago', td: 'hib', proib: true }];
let html = P.habsHTML(b);
ok((html.match(/data-a="__classe"/g) || []).length === 2 && /Bola de Fogo/.test(html) && !/Tiro Duplo/.test(html), 'as abas das classes: a primeira (Mago) aberta, só as habilidades dela');
ok(/--hc:#5aa8e6/.test(html) && /--hc:#b48cf0/.test(html) && /pb-hab-el/.test(html), 'Canalização azul, Proibida roxa por cima da Híbrida, e o desenho do Fogo');
b.s.cl = 'Gunner'; html = P.habsHTML(b);
ok(/Tiro Duplo/.test(html) && !/Bola de Fogo/.test(html) && /--hc:#e0695f/.test(html), 'na aba Gunner: o Tiro Duplo, vermelho (Força)');
// a habilidade guarda o elemento, o tipo e a Proibida
const h = H.norm({ nome: 'Raio', el: 'TROVAO', td: 'hib', proib: true }), h2 = H.norm({ nome: 'X', el: 'NADA', td: 'outro', proib: 'sim' });
ok(h.el === 'TROVAO' && h.td === 'hib' && h.proib === true && !h2.el && !h2.td && !h2.proib, 'a habilidade guarda o elemento, o tipo de dano e a Proibida (e recusa o que não existe)');
end();
