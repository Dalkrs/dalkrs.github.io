/* =======================================================================
   TC.ferimentos — o tipo de sangramento de cada personagem (lote 491). Sem dependências (Node e navegador).
   Cada tipo diz o que cai no chão quando ele se machuca (a marca é pintada nas Cenas). O token não muda (lote 492).
     LISTA      [chave, nome, o que cai]
     PRONTOS    os tipos prontos da janela Token novo: [chave, nome, tipo]
     sugere(s)  o tipo que combina com um texto (a raça, o nome, as tags), ou '' (sangue comum)
     diz(k)     a frase curta do que cai no chão
   ======================================================================= */
(function (root) {
  'use strict';
  const LISTA = [
    ['sangue', 'Sangue', 'manchas vermelhas'],
    ['sazul', 'Sangue azul', 'gotas que brilham'],
    ['snegro', 'Sangue negro', 'mancha grossa, com fumaça'],
    ['souro', 'Sangue dourado', 'gotas de luz (somem em 3 rodadas)'],
    ['sprata', 'Sangue prateado', 'poças que refletem'],
    ['sverde', 'Sangue verde', 'ácido que chia no chão'],
    ['sfogo', 'Sangue de fogo', 'brasas e lava que esfriam'],
    ['sgelo', 'Sangue de gelo', 'cristais que se quebram'],
    ['lascas', 'Lascas e fios', 'madeira e fios cortados'],
    ['serragem', 'Fios e serragem', 'fios e pó de madeira'],
    ['pecas', 'Engrenagens', 'molas, parafusos e engrenagens'],
    ['faiscas', 'Faíscas', 'curto-circuito e fio queimado'],
    ['oleo', 'Óleo', 'poça de óleo'],
    ['vapor', 'Óleo e vapor', 'poça e jato de vapor'],
    ['vidro', 'Vidro', 'cacos coloridos'],
    ['porcelana', 'Porcelana', 'cascas brancas'],
    ['rocha', 'Pedra', 'lascas e poeira'],
    ['cristais', 'Cristal', 'pontas que brilham'],
    ['seiva', 'Seiva', 'seiva grossa'],
    ['folhas', 'Folhas e pétalas', 'pétalas que voam'],
    ['cogumelo', 'Cogumelo', 'esporos'],
    ['po', 'Pó e ossos', 'pó e lascas de osso'],
    ['areia', 'Areia', 'grãos escorrendo'],
    ['gosma', 'Gosma', 'gosma verde'],
    ['tinta', 'Tinta', 'borrões coloridos'],
    ['papel', 'Papel', 'tiras e letras soltas'],
    ['estrelas', 'Estrelas', 'pontinhos de luz'],
    ['fumaca', 'Sombra', 'fumaça preta que rasteja'],
    ['ecto', 'Ectoplasma', 'névoa clara (some em 3 rodadas)'],
    ['insetos', 'Insetos', 'bichinhos que correm e somem'],
    ['pixels', 'Pixels', 'quadradinhos que piscam'],
    ['nada', 'Nada', 'não deixa marca'],
  ];
  const CH = new Set(LISTA.map(x => x[0])), ok = k => typeof k === 'string' && CH.has(k), de = k => LISTA.find(x => x[0] === k) || LISTA[0];
  // para guardar: o sangue comum é o de sempre, não ocupa campo
  const limpo = k => (ok(k) && k !== 'sangue' ? k : undefined);
  const PRONTOS = [['pessoa', 'Pessoa', 'sangue'], ['fera', 'Fera', 'sangue'], ['mecanoide', 'Mecanoide', 'pecas'], ['robo', 'Robô elétrico', 'faiscas'], ['vaporm', 'Máquina a vapor', 'vapor'], ['marionete', 'Marionete', 'lascas'], ['espantalho', 'Espantalho ou boneco de pano', 'serragem'],
    ['golem', 'Golem de pedra', 'rocha'], ['morto', 'Morto-vivo', 'po'], ['fantasma', 'Fantasma', 'ecto'], ['planta', 'Planta', 'folhas'], ['fungo', 'Fungo', 'cogumelo'], ['lodo', 'Gosma ou lodo', 'gosma'], ['inseto', 'Inseto gigante', 'sverde'], ['enxame', 'Enxame', 'insetos'],
    ['demonio', 'Demônio ou corrompido', 'snegro'], ['divino', 'Ser divino', 'souro'], ['efogo', 'Elemental de fogo', 'sfogo'], ['egelo', 'Elemental de gelo', 'sgelo'], ['sombra', 'Ser de sombra', 'fumaca'], ['estelar', 'Ser estelar', 'estrelas']];
  const REGRAS = [['pecas', 'mecanoides?|mecanic[oa]|automat|autom[ao]ton|constructo|engrenage|ciborgue|golem de (ferro|aco|metal)'], ['faiscas', 'robo|androide|drone|torreta'], ['serragem', 'espantalho|boneco de pano|pelucia'], ['lascas', 'marionete|fantoche|titere|boneco de madeira'], ['porcelana', 'porcelana|boneca'],
    ['sgelo', 'gelo|glacia\\w*|neve|gelid[oa]'], ['sfogo', 'fogo|magma|lava|chamas?|brasa|salamandra|infernal'], ['cristais', 'cristal|cristalin[oa]'], ['vidro', 'vidro|espelho'], ['rocha', 'golem|gargula|pedra|rocha|estatua'],
    ['po', 'esqueletos?|zumbis?|mort[oa] viv[oa]|mort[oa]s vivos|mumia|lich|cadaver|caveira|carnical'], ['ecto', 'fantasmas?|espectros?|assombracao|alma penada|poltergeist'], ['cogumelo', 'cogumelo|fungo|miconide'], ['folhas', 'plantas?|treant|ent|arvore|driade|flor|vegetal'],
    ['gosma', 'slime|gosma|lodo|limo|gelatinos[oa]'], ['insetos', 'enxame'], ['sverde', 'inset\\w*|aranhas?|escorpi\\w*|besouros?|vespas?|formigas?|louva a deus|centopeia'], ['snegro', 'demoni\\w*|corrompid[oa]|abissal|vampir\\w*'], ['souro', 'anj[oa]|celestial|divin[oa]|serafim'],
    ['estrelas', 'estelar|cosmic[oa]|astral'], ['areia', 'areia'], ['tinta', 'tinta'], ['papel', 'papel|origami'], ['fumaca', 'sombra|sombrio|vulto']].map(([k, r]) => [k, new RegExp('(^|[^a-z])(' + r + ')([^a-z]|$)')]);
  const sugere = s => { const x = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' '); const r = x.trim() && REGRAS.find(q => q[1].test(x)); return r ? r[0] : ''; };

  const diz = k => (k === 'nada' ? 'Não deixa marca no chão.' : 'No chão: ' + de(k)[2] + '.');
  const API = { LISTA, PRONTOS, ok, de, limpo, sugere, diz };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { root.TC = root.TC || {}; root.TC.ferimentos = API; }
})(typeof window !== 'undefined' ? window : globalThis);
