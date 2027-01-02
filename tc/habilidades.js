/* =======================================================================
   TC.habilidades — o editor de habilidades (lote 224). Lógica pura (Node e navegador).

   Uma habilidade (na ficha: ficha.habilidades; na biblioteca: segredos.habBib) é escrita no editor:
     { id, m (o molde da biblioteca), nome, desc, tipo ('Ativo' | 'Reativo' | 'Passivo' | 'Inativo'),
       cat ('classe' | 'raca' | 'especial'), vin (a raça ou a classe a que pertence, pelo nome), autor ('mestre' | 'jogador'),
       custo: { b (a barra, pelo nome; 'Vida' também vale), v, ate (a faixa), p (1: em %), pb ('max' | 'atual': % do quê),
                k ('ou': o jogador escolhe com qual paga | 'e': paga com todas), mais: [{ b, v, p, pb }] (as outras barras, até 2) },
       sp: o que ela faz no mapa — o mesmo formato das habilidades das árvores (tc/habs-acoes.js, lote 185):
         m 'si' | 'volta' | 'alvo' | 'ponto' · al alcance · f 'circ' | 'cone' | 'line' · r área · q 'i' | 'a' | 't' ·
         mx máximo de alvos · d tier do Dano · cu tier da Cura · c [[condição, turnos, teste, 'a' | 's']] ·
         mv { k 'empurra' | 'puxa' | 'salta' | 'troca', d } · z { fx, t } · inv { nome, cor, tam, vida, t, n } | { clone, n, t }
       graus: os 3 graus depois do Básico (Avançado, Supremo, Absoluto; lote 244 — antes eram 4), cada um { pts (os pontos de uso que pede),
              txt (o que melhora, escrito), mais: { d, cu, al, r, custo (o quanto baixa), n (mais tokens) } },
       od: o Overdrive (abre no Absoluto) { txt, max (o tamanho da barra), uso (quanto enche a cada uso), curto, longo, mais } }
   O progresso de cada personagem fica no estado (estado.hab[id] = { u: pontos de uso, o: o Overdrive }): o dono da ficha
   grava, e as Cenas também, a cada uso.
     navegador   o script tc/habilidades.js → window.TC.habilidades
     Node        const H = require('./tc/habilidades.js')
   ======================================================================= */
; (function (root) {
  'use strict';
  // (lote 244) a ordem do Bruno: Básico → Avançado → Supremo → Absoluto; o Overdrive abre ao chegar no Absoluto
  const GRAUS = Object.freeze(['Básico', 'Avançado', 'Supremo', 'Absoluto']);
  const NG = 3;   // os graus depois do Básico
  const TIPOS = Object.freeze(['Ativo', 'Reativo', 'Passivo', 'Inativo']);
  const CATS = Object.freeze([['classe', 'Classe'], ['raca', 'Raça'], ['especial', 'Especial']]);
  const MIRAS = Object.freeze([['si', 'Em você'], ['volta', 'Em volta de você'], ['alvo', 'Um alvo'], ['ponto', 'Um lugar']]);
  const FORMAS = Object.freeze([['', 'Nenhuma'], ['circ', 'Círculo'], ['cone', 'Cone'], ['line', 'Linha'],
    ['quad', 'Quadrado'], ['anel', 'Anel'], ['oval', 'Oval'], ['tri', 'Triângulo'], ['hex', 'Hexágono'], ['estrela', 'Estrela'], ['cruz', 'Cruz'], ['lua', 'Meia-lua'], ['mancha', 'Mancha']]);      // (lote 426) as formas novas
  const QUEM = Object.freeze([['i', 'Inimigos'], ['a', 'Aliados'], ['t', 'Todos']]);
  /* (lote 322) Os efeitos especiais: o que a habilidade faz de diferente no mapa (o portal, o tempo, a mente…).
     [k, nome, grupo, o que faz, mira sugerida]. sp.ex = { k, t (turnos) [, q 'todos'|'aliados', tr 0|1 (o portal)] } */
  const ESPECIAIS = Object.freeze([
    ['portal', 'Portal', 'Espaço', 'Dois círculos ligados: quem entra num sai no outro.', 'ponto'],
    ['parar', 'Parar o tempo', 'Tempo', 'O alvo fica cinza e congelado: não age.', 'alvo'],
    ['rebobinar', 'Rebobinar', 'Tempo', 'O alvo volta ao lugar e à Vida de 1 rodada atrás.', 'alvo'],
    ['acelerar', 'Acelerar', 'Tempo', 'O alvo age duas vezes na rodada.', 'alvo'],
    ['lentidao', 'Lentidão', 'Tempo', 'O alvo vai para o fim da fila da rodada.', 'alvo'],
    ['eco', 'Eco temporal', 'Tempo', 'A habilidade se repete sozinha na rodada seguinte, no mesmo lugar.', ''],
    ['premonicao', 'Premonição', 'Tempo', 'O próximo dado do alvo já sai sabido: o jogador vê antes.', 'alvo'],
    ['envelhecer', 'Envelhecer', 'Tempo', 'O alvo fica velho e fraco (sépia) por uns turnos.', 'alvo'],
    // (lote 323) a mente
    ['loucura', 'Reino da loucura', 'Loucura e mente', 'Uma zona: a tela de quem está dentro ondula e troca de cor, e o passo sai ao contrário.', 'ponto'],
    ['alucinacao', 'Alucinação', 'Loucura e mente', 'Só o alvo vê inimigos que não existem.', 'alvo'],
    ['paredes', 'Paredes falsas', 'Loucura e mente', 'Só o alvo vê paredes em volta dele.', 'alvo'],
    ['medo', 'Medo', 'Loucura e mente', 'Na vez dele, o alvo é empurrado para longe de quem lançou.', 'alvo'],
    ['confusao', 'Confusão', 'Loucura e mente', 'Na vez dele, o site sorteia quem ele ataca: o mais perto.', 'alvo'],
    ['controle', 'Controle mental', 'Loucura e mente', 'Quem lançou passa a mover o alvo por uns turnos.', 'alvo'],
    ['sussurros', 'Sussurros', 'Loucura e mente', 'Frases estranhas aparecem e somem na tela do alvo.', 'alvo'],
    ['cegueira', 'Cegueira', 'Loucura e mente', 'A visão do alvo fecha para 1 quadrado.', 'alvo'],
    // (lote 323) o espaço e o corpo
    ['piscar', 'Piscar', 'Espaço', 'Quem usa some e reaparece no lugar clicado.', 'ponto'],
    ['fenda', 'Fenda dimensional', 'Espaço', 'Uma zona que puxa todos para o centro a cada rodada.', 'ponto'],
    ['banimento', 'Banimento', 'Espaço', 'O alvo some do mapa por uns turnos e volta no mesmo lugar.', 'alvo'],
    ['ancora', 'Âncora dimensional', 'Espaço', 'Uma área onde portal e piscar não funcionam.', 'ponto'],
    ['espelho', 'Espelho', 'Espaço', 'O próximo golpe ou magia volta para quem atacou.', 'si'],
    ['buraco', 'Buraco negro', 'Espaço', 'Puxa tudo a cada rodada; quem está no centro se machuca (o mestre dá o dano).', 'ponto'],
    ['encolher', 'Encolher', 'Corpo', 'O alvo fica com metade do tamanho por uns turnos.', 'alvo'],
    ['crescer', 'Crescer', 'Corpo', 'O alvo fica com o dobro do tamanho por uns turnos.', 'alvo'],
    ['fantasma', 'Fantasma', 'Corpo', 'Atravessa paredes por uns turnos, meio transparente.', 'si'],
    ['invisivel', 'Invisível de verdade', 'Corpo', 'Some da tela dos outros jogadores (o mestre e o dono veem).', 'si'],
    ['petrificar', 'Petrificar', 'Corpo', 'Vira estátua: não age nem se move.', 'alvo'],
    ['polimorfo', 'Polimorfo', 'Corpo', 'Vira um bicho (outro nome, cor e tamanho) por uns turnos.', 'alvo'],
    // (lote 323) o campo de batalha
    ['muralha', 'Muralha que se ergue', 'Campo de batalha', 'Uma parede de verdade (bloqueia passagem e visão), em dois cliques.', 'ponto'],
    ['levitar', 'Levitar', 'Campo de batalha', 'Flutua com uma sombra embaixo: não pisa em runas nem cai.', 'alvo'],
    ['elo', 'Elo de alma', 'Campo de batalha', 'Liga quem usa ao alvo: o dano que um leva é dividido com o outro.', 'alvo'],
    ['marca', 'Marca de caça', 'Campo de batalha', 'O alvo fica visível para todos, mesmo na névoa.', 'alvo'],
    // (lote 341) mais tempo
    ['bolha', 'Bolha do tempo', 'Tempo', 'Uma zona: quem está dentro fica parado (perde a vez) enquanto ela durar.', 'ponto'],
    ['ampulheta', 'Ampulheta lenta', 'Tempo', 'Uma zona: quem começa a vez dentro dela vai para o fim da fila.', 'ponto'],
    ['laco', 'Laço temporal', 'Tempo', 'No fim da vez, o alvo volta para onde estava no começo dela.', 'alvo'],
    ['roubar', 'Roubar o tempo', 'Tempo', 'O alvo perde a próxima vez e quem usou ganha uma vez extra.', 'alvo'],
    ['trocarVez', 'Trocar a vez', 'Tempo', 'Quem usa troca de lugar com o alvo na fila da rodada.', 'alvo'],
    ['adiado', 'Dano adiado', 'Tempo', 'O dano que o alvo levar fica guardado e só cai na vez seguinte dele.', 'alvo'],
    ['rejuvenescer', 'Rejuvenescer', 'Tempo', 'A Vida do alvo volta para a do começo da rodada anterior (o lugar não muda).', 'alvo'],
    ['clonePassado', 'Clone do passado', 'Tempo', 'Uma cópia transparente de quem usou aparece ao lado e age por uns turnos.', 'si'],
    ['visao', 'Visão do futuro', 'Tempo', 'Cada passo do alvo deixa uma seta no mapa, para todos verem para onde ele vai.', 'alvo'],
    ['paradoxo', 'Paradoxo', 'Tempo', 'Quem usa e o alvo trocam de lugar no começo de cada rodada.', 'alvo'],
    ['pararTiros', 'Parar os tiros', 'Tempo', 'Uma zona: tiros, flechas e facas que cruzam por ela param no ar.', 'ponto'],
    ['pular', 'Pular a rodada', 'Tempo', 'O alvo some e só volta na rodada seguinte, no mesmo lugar.', 'alvo'],
    // (lote 341) sorte e destino
    ['sorte', 'Sorte', 'Sorte e destino', 'O próximo dado do alvo rola duas vezes e fica o maior.', 'alvo'],
    ['azar', 'Azar', 'Sorte e destino', 'O próximo dado do alvo rola duas vezes e fica o menor.', 'alvo'],
    ['destino', 'Destino selado', 'Sorte e destino', 'O próximo dado do alvo sai no máximo.', 'alvo'],
    ['sina', 'Sina', 'Sorte e destino', 'O próximo dado do alvo sai no mínimo.', 'alvo'],
    ['moeda', 'Moeda do destino', 'Sorte e destino', 'Cara ou coroa: na coroa, as condições da habilidade voltam para quem usou.', 'alvo'],
    ['certeiro', 'Golpe certeiro', 'Sorte e destino', 'O próximo acerto do alvo no Atacar vira crítico.', 'alvo'],
    // (lote 341) som
    ['silencio', 'Silêncio', 'Som', 'Uma zona: quem está dentro não lança magia (Canalização).', 'ponto'],
    ['grito', 'Grito atordoante', 'Som', 'Empurra 1 quadrado todos que estão em volta de quem usa.', 'volta'],
    ['ninar', 'Canção de ninar', 'Som', 'O alvo dorme (perde a vez) até levar dano ou os turnos acabarem.', 'alvo'],
    ['ventriloquo', 'Ventríloquo', 'Som', 'Uma fala aparece num balão em cima do alvo, para todos verem.', 'alvo'],
    ['pegadas', 'Eco de passos', 'Som', 'O alvo deixa pegadas por onde anda, que todos veem.', 'alvo'],
    // (lote 341) sangue
    ['sugar', 'Sugar a vida', 'Sangue', 'Quem usa se cura com metade do dano que esta habilidade fez.', 'alvo'],
    ['sangria', 'Sangria', 'Sangue', 'No começo de cada vez, o alvo sangra (o mestre dá o dano).', 'alvo'],
    ['marionete', 'Marionete de sangue', 'Sangue', 'Por 1 turno, quem usa move o token do alvo.', 'alvo'],
    ['pacto', 'Pacto de sangue', 'Sangue', 'Quem usa paga Vida (o mestre tira) e o próximo dado dele ganha metade a mais.', 'si'],
    ['rastro', 'Rastro de sangue', 'Sangue', 'O alvo deixa uma trilha de sangue por onde anda, que todos veem.', 'alvo'],
    // (lote 341) natureza
    ['raizes', 'Raízes', 'Natureza', 'Raízes prendem o alvo: o token não anda.', 'alvo'],
    ['espinhos', 'Espinhos', 'Natureza', 'Uma zona: quem anda dentro dela se fere (o mestre dá o dano).', 'ponto'],
    ['nevoa', 'Névoa', 'Natureza', 'Uma zona: quem está dentro some da vista de quem está fora.', 'ponto'],
    ['mato', 'Mato fechado', 'Natureza', 'Uma zona de terreno difícil: quem entra é avisado (anda metade).', 'ponto'],
    ['chuva', 'Chamar a chuva', 'Natureza', 'Uma zona: apaga o fogo do chão e quem está pegando fogo dentro dela.', 'ponto'],
    ['animais', 'Chamar animais', 'Natureza', 'Chegam 1d3 lobos do lado de quem usou, por uns turnos.', 'si'],
    // (lote 341) luz e sombra
    ['clarao', 'Clarão', 'Luz e sombra', 'Uma luz forte: quem é pego fica cego por uns turnos.', 'alvo'],
    ['escuridao', 'Escuridão', 'Luz e sombra', 'Uma zona escura: quem está dentro some da vista de quem está fora.', 'ponto'],
    ['passoSombra', 'Passo das sombras', 'Luz e sombra', 'Quem usa some numa sombra e aparece no lugar clicado, escondido.', 'ponto'],
    ['farol', 'Farol', 'Luz e sombra', 'Uma luz forte em volta do alvo: todos o veem, mesmo na névoa.', 'alvo'],
    ['sombraViva', 'Sombra viva', 'Luz e sombra', 'Uma sombra segue o alvo; no começo da vez dele, ela ataca (o mestre dá o dano).', 'alvo'],
    ['imagens', 'Imagens espelhadas', 'Luz e sombra', 'Aparecem 3 cópias de quem usou; o golpe pode pegar uma cópia.', 'si'],
  ]);
  // (lote 341) os efeitos que acontecem uma vez (sem "por N turnos")
  const SEM_TURNOS = new Set(['rebobinar', 'eco', 'premonicao', 'piscar', 'espelho', 'roubar', 'trocarVez', 'rejuvenescer', 'sorte', 'azar', 'destino', 'sina', 'moeda', 'certeiro', 'grito', 'sugar', 'pacto', 'passoSombra']);
  /* (lote 432) A ARMADILHA: a habilidade não acontece na hora. Quem usa clica num quadrado, o objeto fica armado ali, e tudo o
     que ela faz (dano, condição, zona, efeito) acontece quando alguém pisa. [chave, nome, o objeto das Cenas, a frase] */
  const ARREMESSOS = Object.freeze([['q', 'O que estiver perto', 'árvore, pilar, pedra ou objeto'], ['arvore', 'Árvore', 'arranca do chão'], ['pilar', 'Pilar', 'coluna ou estátua'], ['pedra', 'Pedra', 'pedra grande'], ['pessoa', 'Uma pessoa', 'joga alguém longe']]);      // (lote 441)
  /* (lote 461) Os golpes especiais que uma habilidade pode soltar: [id, nome, o que faz, grupo, o que clica ('si' nada, 'alvo',
     'ponto'), as opções: r (tamanho), n (quantas esferas), d (o domínio)]. Os mesmos do Shift+S (cenas: 10i9b LISTA). */
  const GOLPES = Object.freeze([
    ['blaster', 'Blaster contínuo', 'um raio que não para', 'Energia', 'ponto', 'r'], ['roda', 'Cerco de esferas', 'cada uma chega por um lado', 'Energia', 'alvo', 'n'], ['orbita', 'Esferas em órbita', 'ele dispara quando quiser', 'Energia', 'si', 'n'], ['carregar', 'Carregar o golpe', 'cresce a cada turno', 'Energia', 'si', ''], ['acumulo', 'Acúmulo de aura', 'cresce em 4 fases', 'Energia', 'si', ''], ['aura', 'Explosão de aura', 'empurra todos em volta', 'Energia', 'si', 'r'], ['esfera', 'Esfera que engole', 'puxa e explode', 'Energia', 'ponto', 'r'], ['flutuar', 'Flutuar', 'fica no ar', 'Energia', 'si', ''],
    ['chuva', 'Chuva de golpes', 'dezenas de socos', 'Pancadas', 'alvo', ''], ['atravessar', 'Atravessar tudo', 'quebra parede atrás de parede', 'Pancadas', 'alvo', ''], ['investida', 'Investida', 'corre em linha reta e quebra o que estiver na frente', 'Pancadas', 'ponto', ''], ['alto', 'Lançar para o alto', 'dá para acertar no ar', 'Pancadas', 'alvo', ''], ['arrastar', 'Agarrar e arrastar', 'raspa o chão', 'Pancadas', 'alvo', ''], ['corte', 'Corte que demora', 'o corte só aparece depois', 'Pancadas', 'ponto', ''], ['punho', 'Punho gigante', 'esmaga ou segura', 'Pancadas', 'ponto', 'r'], ['divide', 'Corte que divide a cena', 'escolhe de onde vem e até onde vai', 'Pancadas', 'ponto', ''], ['soco', 'Pancada em V', 'um soco que estoura na frente', 'Pancadas', 'ponto', ''],  ['stomp', 'Pancada no chão', 'bate com as duas mãos e racha tudo em volta', 'Pancadas', 'si', 'r'], ['mao', 'Mão do pacto', 'sai do chão e varre', 'Pancadas', 'ponto', ''], ['petalas', 'Pétalas', 'junta e solta todas', 'Pancadas', 'si', ''], ['aomeio', 'Cortar ao meio', 'parte o alvo em dois', 'Pancadas', 'alvo', ''],
    ['ceu', 'Golpe do céu', 'cai na rodada seguinte', 'Poder', 'ponto', 'r'], ['runas', 'Céu de runas', '7 pilares de luz', 'Poder', 'ponto', 'r'], ['laminas', 'Mil lâminas', '8 espadas, uma a uma', 'Poder', 'si', ''], ['correntes', 'Correntes do chão', 'prendem o alvo', 'Poder', 'alvo', ''], ['infernais', 'Mãos infernais', 'seguram o alvo', 'Poder', 'alvo', ''], ['tornado', 'Tornado', 'suga e gira tudo; na lava, pega fogo', 'Poder', 'ponto', 'r'], ['trocasombra', 'Troca com a sombra', 'um aparece no lugar do outro', 'Poder', 'alvo', ''], ['rasgo', 'Rasgo que corta', 'fica 2 rodadas e fere quem passa', 'Poder', 'ponto', ''], ['guardado', 'Golpe guardado', 'sai de um portal, quando quiser', 'Poder', 'ponto', ''],
    ['choque', 'Choque de poderes', 'raio contra raio', 'Duelos', 'alvo', ''], ['rebate', 'Rebater', 'a bola vai e volta', 'Duelos', 'alvo', ''], ['contra', 'Contra-ataque perfeito', 'devolve o golpe', 'Duelos', 'alvo', ''], ['segurar', 'Segurar o blaster', 'o raio abre em V', 'Duelos', 'alvo', 'r'], ['duelo', 'Duelo final', 'só um fica de pé', 'Duelos', 'alvo', ''], ['umcorte', 'Um só corte', 'tudo escurece', 'Duelos', 'alvo', ''], ['dupla', 'Golpe em dupla', 'com um aliado', 'Duelos', 'alvo', ''], ['uniao', 'Combinar poderes', 'dois elementos', 'Duelos', 'ponto', 'r'],
    ['bombagruda', 'Bomba grudada', 'explode em 2 rodadas', 'Bombas', 'alvo', 'b'], ['minado', 'Campo minado', 'minas escondidas', 'Bombas', 'ponto', 'b'], ['detonar', 'Detonar tudo', 'planta, e depois estala os dedos', 'Bombas', 'ponto', 'b'], ['tapete', 'Tapete de bombas', 'as explosões correm em linha', 'Bombas', 'ponto', 'b'], ['rebatebomba', 'Rebater a bomba', 'vai e volta até alguém errar', 'Bombas', 'alvo', 'b'], ['autobomba', 'Autodestruição', 'explode tudo em volta, com ele junto', 'Bombas', 'si', 'b'], ['bombapuxa', 'Bomba que puxa', 'suga e só então estoura', 'Bombas', 'ponto', 'b'], ['toquebomba', 'Toque explosivo', 'o que ele toca vira bomba', 'Bombas', 'ponto', 'b'],
    ['dominio', 'Domínio', 'o cenário em volta muda', 'Cena', 'si', 'd'], ['regiao', 'Domínio numa região', 'um pedaço do mapa vira o domínio', 'Cena', 'ponto', 'd'], ['lua', 'Lua de sangue', 'a cena toda fica vermelha', 'Cena', 'si', ''], ['espirito', 'Mundo espiritual', 'estala os dedos e as cores viram o avesso', 'Cena', 'si', 'r'], ['alma', 'Corpo e alma', 'a alma sai do corpo e anda do outro lado', 'Cena', 'si', ''], ['puxaesp', 'Puxar um espírito', 'arranca um espírito para o mundo real', 'Cena', 'alvo', ''], ['transforma', 'Transformação', 'coluna de luz e aura', 'Cena', 'si', ''], ['copias', 'Cópias de sombra', '4 cópias', 'Cena', 'si', '']]);
  const TEMAS_DOM = Object.freeze([['sombra', 'Sombras'], ['sangue', 'Sangue'], ['fogo', 'Fogo'], ['gelo', 'Gelo'], ['estrelas', 'Estrelas'], ['laminas', 'Cemitério de lâminas'], ['jardim', 'Jardim'], ['templo', 'Templo dourado'], ['palco', 'Palco de marionetes'], ['desenho', 'Desenho animado'], ['inferno', 'Inferno'], ['oceano', 'Fundo do mar'], ['ceu', 'Acima das nuvens'], ['relogio', 'Relógio do tempo'], ['xadrez', 'Tabuleiro de xadrez'], ['teia', 'Ninho de aranha'], ['neon', 'Cidade de neon'], ['ossos', 'Vale dos ossos'], ['cerejeira', 'Cerejeiras'], ['tempestade', 'Olho da tempestade'], ['cristal', 'Caverna de cristal'], ['areia', 'Mar de areia'], ['lua', 'Lua de sangue']]);
  const golpeDe = g => GOLPES.find(x => x[0] === (g && g.g)) || null;
  const golpeTxt = g => { const x = golpeDe(g); return x ? 'golpe especial: ' + x[1] + (g.dom ? ' (' + ((TEMAS_DOM.find(t => t[0] === g.dom.t) || [])[1] || '') + ')' : '') : ''; };
  // o alvo de uma habilidade de um alvo só: '' os personagens, 'c' só o cenário, 'd' os dois, 'l' qualquer ponto (gente, cenário ou o chão)
  const tgTxt = sp => (sp.tg === 'c' ? 'no cenário' : sp.tg === 'd' ? 'num personagem ou no cenário' : sp.tg === 'l' ? 'em qualquer ponto' : '') + (sp.tg && sp.tc === 'm' ? ' (só marca)' : '');
  const arrTxt = a => 'arremessa ' + { q: 'algo do cenário', arvore: 'uma árvore', pilar: 'um pilar', pedra: 'uma pedra', pessoa: 'uma pessoa' }[a.o] + ' (pega até ' + a.pg + ')' + (a.md === 'v' ? ', voando' : a.md === 'r' ? ', rolando' : '');
  const ARMADILHAS = Object.freeze([
    ['urso', 'Armadilha de urso', 'armadilha', 'A boca de ferro que fecha na perna'], ['caixa', 'Caixa surpresa', 'caixaSurpresa', 'Abre e solta a magia'], ['adagas', 'Adagas escondidas', 'adagasChao', 'As lâminas saltam do chão'],
    ['runa', 'Runa no chão', 'runaChao', 'O círculo mágico que acende'], ['bomba', 'Bomba', 'bombaChao', 'O pavio curto que estoura'], ['rede', 'Rede', 'redeChao', 'Cai por cima e prende'],
    ['estacas', 'Estacas', 'estacas', 'O chão falso com pontas'], ['fio', 'Fio com guizos', 'guizos', 'Faz barulho e avisa'],
  ]);
  // (lote 435) como a invocação aparece no mapa
  const CHEGADAS = Object.freeze([['', 'Só aparece', ''], ['chao', 'Sai do chão', 'o chão racha, a terra voa'], ['ceu', 'Cai do céu', 'abre uma cratera'], ['circulo', 'Círculo mágico', 'aparece dentro dele'], ['sombra', 'Das sombras', 'sai de uma mancha escura'], ['raizes', 'Das raízes', 'brota do mato'],
    // (lote 470) por uma fenda: os portais das Cenas (10i9l). A fenda se fecha sozinha
    ["p:infernal", "Demoníaco", "sobe de dentro da fenda"],
    ["p:necrotico", "Necrótico", "sobe de dentro da fenda"],
    ["p:selva", "Selva voraz", "sobe de dentro da fenda"],
    ["p:micelio", "Micélio", "sobe de dentro da fenda"],
    ["p:abissal", "Abissal", "sobe de dentro da fenda"],
    ["p:dunas", "Dunas", "sobe de dentro da fenda"],
    ["p:carne", "Carne viva", "sobe de dentro da fenda"],
    ["p:teia", "Teia", "desce pendurado num fio"],
    ["p:fios", "Fios da Tecelã", "desce pendurado num fio"],
    ["p:celestial", "Celestial", "desce numa coluna de luz"],
    ["p:espirito", "Espiritual", "desce numa coluna de luz"],
    ["p:tempestade", "Tempestade", "aparece no clarão do raio"],
    ["p:estelar", "Estelar", "cai do alto em chamas"],
    ["p:vazio", "Vazio", "sai girando do meio"],
    ["p:arcano", "Arcano", "sai girando do meio"],
    ["p:dimensional", "Dimensional", "se monta pedaço por pedaço"],
    ["p:tecnologico", "Tecnológico", "se monta pedaço por pedaço"],
    ["p:residuo", "Resíduo de Iroma", "sobe de dentro da fenda"],
    ["p:enxame", "Enxame", "se monta pedaço por pedaço"],
    ["p:espelho", "Espelho", "o reflexo aparece antes dele"],
    ["p:glacial", "Glacial", "o gelo se quebra e ele está dentro"],
    ["p:tinta", "Tinta", "é pintado no ar"],
    ["p:relogio", "Relógio partido", "chega aos trancos, como um ponteiro"],
    ["p:luaolho", "Lua do Olho", "um olho se abre e ele está lá"],
    ["p:pesadelo", "Pesadelo", "atravessa uma porta"],
    ["p:eco", "Eco de Volkhum'Pan", "vibra até ficar nítido"],
    ["p:karvevas", "Dimensão de Karvevas", "está atrás de uma carta que vira"],
    ["p:iroma", "Entranhas de Iroma", "é cuspido para fora, coberto de sangue"],
    ["p:paranoia", "Paranoia de Karvevas", "a luz pisca, e ele está mais perto"],
    ["p:velorio", "O Seu Velório", "sobe de dentro da fenda"],
    ["p:papel", "A Casa que Respira", "atravessa uma porta"],
    ["p:sussurro", "Mil Sussurros", "vibra até ficar nítido"],
    ["p:poco", "Cabelo no Poço", "sobe de dentro da fenda"],
    ["p:procissao", "Procissão da Meia-Noite", "a luz pisca, e ele está mais perto"],
    ["p:pescoco", "Pescoço sem Fim", "sai girando do meio"]]);
  const MOVER = Object.freeze([['', 'Nada'], ['empurra', 'Empurra'], ['puxa', 'Puxa'], ['salta', 'Salta'], ['troca', 'Troca de lugar']]);
  const TESTES = Object.freeze([['', 'Sem teste'], ['vigor', 'Vigor (FOR ou VIT)'], ['candes', 'CAN ou DES'], ['FOR', 'FOR'], ['DES', 'DES'], ['VIT', 'VIT'], ['CAN', 'CAN'], ['AGI', 'AGI']]);
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
  // (lote 360) os tamanhos da forma da transformação: 0 = não muda; ½ = menor que um quadrado (a cobra, o rato)
  const TAM_TF = [0, 0.5, 1, 2, 3, 4];
  const TAM_INV = [0.25, 0.5, 1, 2, 3, 4];      // (lote 384) a invocação: de ¼ (um boneco pequenino) a 4 quadrados
  const tamTfTxt = v => (v === 0.5 ? '½' : String(v));
  const LIM = Object.freeze({ nome: 80, desc: 2000, txt: 400, bib: 500, lista: 80, al: 30, r: 10, n: 9, t: 20, pts: 100000, od: 100 });
  const EFEITOS = Object.freeze([['dano', 'Dano'], ['cura', 'Cura'], ['condicao', 'Condição'], ['invocacao', 'Invocação'], ['transformacao', 'Transformação'], ['zona', 'Zona no chão'], ['mover', 'Mover'], ['sobrevida', 'Sobrevida'], ['armadilha', 'Armadilha'], ['arremesso', 'Arremessar'], ['golpe', 'Golpe especial'], ['nenhum', 'Sem efeito no mapa']]);
  // (lote 238) os elementos (os mesmos do dano de elemento das armas: TC.rules.ELEM_INFO) e os tipos de dano, com a cor
  const ELEMS = Object.freeze(['FOGO', 'AGUA', 'PEDRA', 'GELO', 'TROVAO', 'PLANTA', 'VENTO', 'LUZ', 'SOMBRAS', 'PSI']);
  const TDS = Object.freeze([['forca', 'Força', '#e0695f'], ['canal', 'Canalização', '#5aa8e6'], ['hib', 'Híbrida', '#6fbf8f']]);
  const COR_PROIBIDA = '#b48cf0';
  /* (lote 243) A recarga (o limite de usos), os gatilhos da reação e a régua (dano e custo de cada tier). */
  const RECARGAS = Object.freeze([['combate', 'Vezes por combate'], ['descanso', 'Vezes por descanso'], ['turnos', 'Esperar turnos'], ['dia', 'Vezes por dia de jogo']]);
  const GATILHOS = Object.freeze([['dano', 'Ao perder vida'], ['aliado', 'Quando um aliado cair'], ['turno', 'No começo do meu turno'], ['perto', 'Quando um inimigo chega perto']]);
  // a régua aprovada: dano = atributo × a + b; custo de cmin a cmax (o mestre pode mudar: cfg.regua)
  const REGUA = Object.freeze([null, { n: 'leve', a: 0.5, b: 3, cmin: 3, cmax: 5 }, { n: 'médio', a: 1, b: 3, cmin: 6, cmax: 9 }, { n: 'forte', a: 1.5, b: 0, cmin: 10, cmax: 14 },
    { n: 'topo', a: 2, b: 0, cmin: 16, cmax: 18 }, { n: 'topo máximo', a: 2.5, b: 0, cmin: 18, cmax: 20 }]);
  function normRegua(r) {
    if (!Array.isArray(r)) return REGUA.slice();
    return REGUA.map((d, i) => {
      if (!d) return null;
      const x = ehObj(r[i]) ? r[i] : {}, n = (v, lo, hi, p) => { const k = Number(v); return Number.isFinite(k) ? Math.max(lo, Math.min(hi, k)) : p; };
      const cmin = Math.round(n(x.cmin, 0, 99, d.cmin));
      return { n: d.n, a: n(x.a, 0, 10, d.a), b: Math.round(n(x.b, -50, 99, d.b)), cmin, cmax: Math.max(cmin, Math.round(n(x.cmax, 0, 99, d.cmax))) };
    });
  }
  const danoPrevisto = (tier, atrib, regua) => { const r = normRegua(regua)[tier]; return r ? Math.max(1, Math.round((Number(atrib) || 0) * r.a + r.b)) : 0; };
  // o semáforo do custo (na barra da classe, a Mana): 'barata', 'ok' ou 'cara' para o tier do dano (ou da cura)
  function semaforo(h, regua) {
    const sp = (h && h.sp) || {}, t = sp.d || sp.cu, c = h && h.custo;
    if (!t || !c || c.p || String(c.b).toLowerCase() === 'vida') return null;
    const r = normRegua(regua)[t]; if (!r) return null;
    const area = sp.m === 'volta' || !!sp.f, cmin = r.cmin + (area ? 2 : 0), cmax = r.cmax + (area ? 3 : 0);
    return { k: c.v < cmin ? 'barata' : c.v > cmax ? 'cara' : 'ok', cmin, cmax, area };
  }
  /* Os ícones em pixel (10 × 10): a = a cor (do elemento, ou do tipo de dano), w = o brilho, k = o contorno */
  const ICONES = Object.freeze({
    espada: ['........kk', '.......kwk', '......kwk.', '.....kwk..', 'k...kwk...', 'kk.kwk....', '.kkwk.....', '..kkk.....', '.kk.kk....', 'kk...k....'],
    escudo: ['.kkkkkkkk.', 'kwaaaaaaak', 'kwaaaaaaak', 'kwaaaaaaak', 'kaaaaaaaak', '.kaaaaaak.', '.kaaaaaak.', '..kaaaak..', '...kaak...', '....kk....'],
    chama: ['....k.....', '...kak....', '...kaak...', '..kaaak.k.', '..kaaaakak', '.kaaawaaak', '.kaawwwaak', 'kaawwwwaak', '.kaawwaak.', '..kkkkkk..'],
    gota: ['....kk....', '....kk....', '...kaak...', '...kaak...', '..kaaaak..', '.kawaaaak.', '.kawaaaak.', '.kaaaaaak.', '..kaaaak..', '...kkkk...'],
    raio: ['.....kkkk.', '....kaak..', '...kaak...', '..kaaakkk.', '.kaaaaaak.', '.kkkkaak..', '....kak...', '...kak....', '..kak.....', '..kk......'],
    folha: ['......kkk.', '....kkaak.', '...kaaaak.', '..kaawaak.', '.kaawaaak.', '.kawaaak..', '.kwaaak...', 'kwkkkk....', 'k.........', '..........'],
    estrela: ['....kk....', '....kk....', '...kaak...', 'kkkkaakkkk', '.kaaaaaak.', '..kaaaak..', '..kaaaak..', '.kaakkaak.', '.kak..kak.', '.kk....kk.'],
    caveira: ['..kkkkkk..', '.kwwwwwwk.', 'kwwwwwwwwk', 'kwkkwwkkwk', 'kwkkwwkkwk', 'kwwwkkwwwk', '.kwwwwwwk.', '..kwkwkwk.', '..kkkkkk..', '..........'],
    olho: ['..........', '...kkkk...', '.kkwwwwkk.', 'kwwwkkwwwk', 'kwwkaakwwk', 'kwwkaakwwk', 'kwwwkkwwwk', '.kkwwwwkk.', '...kkkk...', '..........'],
    coracao: ['..........', '.kk...kk..', 'kaak.kaak.', 'kawakaaaak', 'kaaaaaaaak', '.kaaaaaak.', '..kaaaak..', '...kaak...', '....kk....', '..........'],
    punho: ['..........', '..kkkkkk..', '.kakakakk.', '.kakakaak.', '.kkkkkkak.', '.kaaaaaak.', '.kaaaaaak.', '..kaaaak..', '..kaaaak..', '..kkkkkk..'],
    runa: ['...kkkk...', '..kaaaak..', '.kaakkaak.', 'kaak..kaak', 'kak.kk.kak', 'kak.kk.kak', 'kaak..kaak', '.kaakkaak.', '..kaaaak..', '...kkkk...'],
  });
  const ICONE_NOME = { espada: 'Espada', escudo: 'Escudo', chama: 'Chama', gota: 'Gota', raio: 'Raio', folha: 'Folha', estrela: 'Estrela', caveira: 'Caveira', olho: 'Olho', coracao: 'Coração', punho: 'Punho', runa: 'Runa' };
  // o ícone em SVG (cor: a do elemento, ou do tipo de dano, ou o dourado)
  function iconeSvg(k, cor, px) {
    const L = ICONES[k]; if (!L) return '';
    const P = { k: '#14171f', w: '#fff6d8', a: cor || '#e6ab4f' }, por = {};
    L.forEach((ln, y) => [...ln].forEach((c, x) => { if (P[c]) (por[c] = por[c] || []).push('M' + x + ' ' + y + 'h1v1h-1z'); }));
    return `<svg viewBox="0 0 10 10" width="${px || 18}" height="${px || 18}" shape-rendering="crispEdges" aria-hidden="true">${Object.keys(por).map(c => `<path d="${por[c].join('')}" fill="${P[c]}"/>`).join('')}</svg>`;
  }
  /* Os modelos prontos (para começar de um exemplo): o que está aqui vai direto para o editor */
  const MODELOS = Object.freeze([
    { nome: 'Bola de Fogo', desc: 'Uma esfera de fogo que explode no lugar escolhido.', tipo: 'Ativo', el: 'FOGO', td: 'canal', ic: 'chama', custo: { b: 'Mana', v: 8 }, sp: { m: 'ponto', al: 8, f: 'circ', r: 2, q: 'i', d: 2, c: [['fogo', 1, null, 'a']] } },
    { nome: 'Cura em Área', desc: 'Uma luz quente que fecha as feridas de quem está perto.', tipo: 'Ativo', el: 'LUZ', td: 'canal', ic: 'coracao', custo: { b: 'Mana', v: 7 }, sp: { m: 'volta', r: 2, q: 'a', cu: 2 } },
    { nome: 'Muralha de Pedra', desc: 'Uma parede de pedra sobe do chão e barra a passagem.', tipo: 'Ativo', el: 'PEDRA', td: 'canal', ic: 'escudo', custo: { b: 'Mana', v: 6 }, sp: { m: 'ponto', al: 8, f: 'line', r: 3, q: 't', z: { fx: 'muralhaNatu', t: 3 } } },
    { nome: 'Golpe que Derruba', desc: 'Um golpe pesado que joga o alvo no chão.', tipo: 'Ativo', td: 'forca', ic: 'punho', custo: { b: 'Mana', v: 5 }, sp: { m: 'alvo', al: 1, q: 'i', d: 2, c: [['caido', 1, 'vigor', 'a']] } },
    { nome: 'Lâmina Encantada', desc: 'A arma brilha com o elemento enquanto quem lançou mantiver.', tipo: 'Ativo', el: 'TROVAO', td: 'hib', ic: 'espada', custo: { b: 'Mana', v: 4 }, man: 1, sp: { m: 'si', q: 'i', c: [['eletrizado', 2, null, 's']] } },
    { nome: 'Domo de Proteção', desc: 'Uma cúpula de luz que ninguém atravessa.', tipo: 'Ativo', el: 'LUZ', td: 'canal', ic: 'escudo', custo: { b: 'Mana', v: 10 }, sp: { m: 'volta', r: 2, q: 't', z: { fx: 'domo', t: 3 } } },
    { nome: 'Contra-ataque', desc: 'Quando leva um golpe, devolve na hora.', tipo: 'Reativo', gat: 'dano', td: 'forca', ic: 'espada', custo: { b: 'Mana', v: 3 }, rec: { k: 'turnos', n: 2 }, sp: { m: 'alvo', al: 1, q: 'i', d: 1 } },
    { nome: 'Armadilha de Urso', desc: 'A boca de ferro fecha na perna de quem pisa.', tipo: 'Ativo', td: 'forca', ic: 'alvo', custo: { b: 'Mana', v: 3 }, sp: { m: 'ponto', al: 4, d: 1, c: [['preso', 1, 'vigor', 'a']], arm: { k: 'urso', q: 'i', pt: 1, mx: 3 } } },
    { nome: 'Caixa Mágica', desc: 'Uma caixa que abre e solta magia em volta.', tipo: 'Ativo', td: 'canal', ic: 'runa', custo: { b: 'Mana', v: 5 }, sp: { m: 'ponto', al: 4, f: 'circ', r: 2, q: 'i', d: 2, arm: { k: 'caixa', q: 'i', pt: 1, mx: 3 } } },
    { nome: 'Armadilha de Adagas', desc: 'Adagas saltam do chão e deixam a pessoa sangrando.', tipo: 'Ativo', td: 'forca', ic: 'espada', custo: { b: 'Mana', v: 4 }, sp: { m: 'ponto', al: 4, d: 2, c: [['sangue', 2, null, 'a']], arm: { k: 'adagas', q: 'i', pt: 1, mx: 3 } } },
    { nome: 'Arrancar e Arremessar', desc: 'Arranca uma árvore, um pilar ou uma pedra e joga no inimigo.', tipo: 'Ativo', td: 'forca', ic: 'punho', custo: { b: 'Mana', v: 5 }, sp: { m: 'ponto', al: 8, q: 'i', d: 2, c: [['caido', 1, null, 'a']], arr: { o: 'q', md: 'e', pg: 3 } } },
    // (lote 461) as que soltam um golpe especial, e a que mira o cenário
    { nome: 'Raio Destruidor', desc: 'Um raio que rasga o chão e quebra tudo no caminho.', tipo: 'Ativo', td: 'canal', ic: 'raio', custo: { b: 'Mana', v: 14 }, sp: { m: 'ponto', al: 12, d: 3, ge: { g: 'blaster', r: 3 } } },
    { nome: 'Expansão de Domínio', desc: 'O mundo em volta vira o palco de quem abriu.', tipo: 'Ativo', td: 'canal', ic: 'runa', custo: { b: 'Mana', v: 18 }, rec: { k: 'combate', n: 1 }, sp: { m: 'si', ge: { g: 'dominio', cin: 1, dom: { t: 'palco', r: 8, fios: 1, gig: 1 } } } },
    { nome: 'Derrubar', desc: 'Um golpe que põe abaixo uma árvore, um pilar ou uma parede.', tipo: 'Ativo', td: 'forca', ic: 'punho', custo: { b: 'Mana', v: 3 }, sp: { m: 'alvo', al: 2, d: 2, tg: 'd' } },
    { nome: 'Grito de Guerra', desc: 'Um grito que dá coragem aos aliados por perto.', tipo: 'Ativo', td: 'forca', ic: 'estrela', custo: { b: 'Mana', v: 4 }, rec: { k: 'combate', n: 1 }, sp: { m: 'volta', r: 3, q: 'a', c: [['bencao', 2, null, 'a']] } },
  ]);
  /* A descrição automática: o que foi marcado, numa frase que o mestre só ajusta */
  function descAuto(h, R) {
    const x = norm(h); if (!x) return '';
    const sp = x.sp || {}, p = [], ROMx = ROM, EL = (R && R.ELEM_INFO) || {};
    const de = x.el && EL[x.el] ? ' de ' + EL[x.el].nome.toLowerCase() : '';
    const onde = sp.m === 'si' ? 'em quem usa' : sp.m === 'volta' ? 'em volta de quem usa' + (sp.r ? ' (até ' + sp.r + ')' : '') : sp.m === 'alvo' ? (tgTxt(sp) || 'num alvo') + (sp.al ? ' a até ' + sp.al : '') : sp.m === 'ponto' ? 'num lugar' + (sp.al ? ' a até ' + sp.al : '') : '';
    const forma = sp.f ? ({ circ: 'num círculo', cone: 'num cone', line: 'numa linha', quad: 'num quadrado', anel: 'num anel', oval: 'num oval', tri: 'num triângulo', hex: 'num hexágono', estrela: 'numa estrela', cruz: 'numa cruz', lua: 'numa meia-lua', mancha: 'numa mancha' }[sp.f] || '') + ' de ' + (sp.r || 1) : '';
    const quem = sp.f || sp.m === 'volta' ? ({ i: 'os inimigos', a: 'os aliados', t: 'todos' }[sp.q] || '') : '';
    if (sp.d) p.push('Dano' + de + ' tier ' + ROMx[sp.d]);
    if (sp.cu) p.push('cura tier ' + ROMx[sp.cu]);
    if (sp.arr) p.unshift(arrTxt(sp.arr)); if (sp.ge) p.unshift(golpeTxt(sp.ge));
    if (sp.cad) p.push(cadTxt(sp.cad));
    if (sp.sv) p.push(svTxt(sp.sv));      // (lote 412)
    for (const c of sp.c || []) { const cd = CONDS.find(k => k[0] === c[0]); p.push((cd ? cd[1] : c[0]) + (c[5] > 1 ? ' ×' + c[5] : '') + (c[1] ? ' por ' + c[1] + (c[1] === 1 ? ' turno' : ' turnos') : ' até ser tirada') + (c[2] ? ' (teste de ' + c[2] + ')' : '') + (c[3] === 's' && sp.m !== 'si' ? ' em quem usa' : '')); }
    if (sp.z) { const z = ZONAS.find(k => k[0] === sp.z.fx); p.push('cria ' + (z ? z.length > 1 && z[1].replace(/\s*\(.*\)/, '').toLowerCase() : 'uma zona') + (sp.z.r ? ' de raio ' + sp.z.r : '') + ' por ' + sp.z.t + ' turnos' + (sp.z.cr ? ' (' + { cresce: 'cresce ' + sp.z.cr.d + ' por vez, até ' + sp.z.cr.ate, diminui: 'diminui ' + sp.z.cr.d + ' por vez' + (sp.z.cr.ate ? ', até ' + sp.z.cr.ate : ', até sumir'), pulsa: 'pulsa até ' + sp.z.cr.ate + ' e volta' }[sp.z.cr.k] + ')' : '')); }      // (lote 331)
    if (sp.inv && !sp.inv.clone) p.push('invoca ' + (sp.inv.n > 1 ? sp.inv.n + ' × ' : '') + sp.inv.nome + (sp.inv.imgs ? ' (' + sp.inv.imgs.length + (sp.inv.imgs.length === 1 ? ' imagem' : ' imagens') + ')' : '') + ' (Vida ' + sp.inv.vida + (sp.inv.dn ? ', dano tier ' + ROMx[sp.inv.dn] : '') + ') ' + (sp.inv.sf ? 'até cair' : 'por ' + sp.inv.t + ' turnos') + invAtrTxt(sp.inv));
    if (sp.tf) p.push('vira a forma' + (sp.tf.t ? ' por ' + sp.tf.t + ' turnos' : '') + (sp.tf.vida ? ' (Vida da forma ' + sp.tf.vida + ')' : '') + (sp.tf.tam && sp.tf.tam !== 1 ? ', tamanho ' + tamTfTxt(sp.tf.tam) : ''));
    if (sp.mv) p.push({ empurra: 'empurra', puxa: 'puxa', salta: 'salta', troca: 'troca de lugar' }[sp.mv.k] + (sp.mv.d ? ' ' + sp.mv.d : ''));
    if (sp.ex) { const ex = ESPECIAIS.find(k => k[0] === sp.ex.k); if (ex) p.push(ex[1].toLowerCase() + (sp.ex.k === 'portal' ? ' (passam ' + (sp.ex.q === 'aliados' ? 'só os aliados' : 'todos') + (sp.ex.tr ? ', e tiros e magias também' : '') + ')' : '') + (!SEM_TURNOS.has(sp.ex.k) ? ' por ' + sp.ex.t + (sp.ex.t === 1 ? ' turno' : ' turnos') : '')); }
    let f = (sp.arm ? 'armadilha (' + armTxt(sp.arm) + '): ' : '') + (p.length ? p.join(', ') : 'Efeito') + (onde ? ' ' + onde : '') + (forma ? ', ' + forma : '') + (quem ? ', pegando ' + quem : '') + '.';
    f = f.charAt(0).toUpperCase() + f.slice(1);
    if (x.custo) f += ' Custa ' + custoTxt(x.custo) + (x.custo.ate > x.custo.v ? ' (o mestre decide quanto)' : '') + (x.custo.k === 'ou' ? ' (quem usa escolhe)' : '') + '.';
    if (x.man) f += ' Se mantém: ' + x.man + ' de ' + (x.custo ? x.custo.b : 'Mana') + ' por turno.';
    if (x.rec) f += ' ' + textoRecarga(x.rec) + '.';
    if (x.gat) f += ' Dispara: ' + (GATILHOS.find(g => g[0] === x.gat) || [, ''])[1].toLowerCase() + '.';
    return f;
  }
  const textoRecarga = r => !r ? '' : r.k === 'turnos' ? 'Depois de usar, espera ' + r.n + (r.n === 1 ? ' turno' : ' turnos') : r.k === 'combate' ? r.n + (r.n === 1 ? ' vez' : ' vezes') + ' por combate'
    : r.k === 'descanso' ? r.n + (r.n === 1 ? ' vez' : ' vezes') + ' por descanso ' + (r.d === 'curto' ? 'curto' : 'longo') : r.n + (r.n === 1 ? ' vez' : ' vezes') + ' por dia de jogo';
  // as condições e as zonas das Cenas (o mesmo id), para escolher no editor
  // (lote 527) sete ids não eram os das Cenas, e a condição não entrava: os antigos, já guardados, valem pelos certos
  const COND_VELHA = { sono: 'adormecido', concentrando: 'foco', silenciado: 'silencio', amaldicoado: 'maldicao', fraquejado: 'fraco', abencoado: 'bencao', regeneracao: 'regen' }, condId = v => { const k = String(v || ''); return Object.prototype.hasOwnProperty.call(COND_VELHA, k) ? COND_VELHA[k] : k; };
  const CONDS = [["veneno", "Envenenado"], ["sangue", "Sangrando"], ["hemorragia", "Hemorragia"], ["fogo", "Queimando"], ["gelo", "Congelado"], ["resfriado", "Resfriado"], ["molhado", "Molhado"], ["oleo", "Óleo"], ["eletrizado", "Eletrizado"], ["corroido", "Corroído"], ["enregelado", "Enregelado"], ["ventania", "Ventania"], ["atordoado", "Atordoado"], ["paralisia", "Paralisado"], ["emaranhado", "Emaranhado"], ["agarrado", "Agarrado"], ["caido", "Caído"], ["inconsciente", "Inconsciente"], ["petrificado", "Petrificado"], ["adormecido", "Adormecido"], ["preso", "Preso"], ["sonolento", "Sonolento"], ["enraizado", "Enraizado"], ["furia", "Fúria"], ["grito", "Grito de Batalha"], ["provocado", "Provocado"], ["defendendo", "Defendendo"], ["desarmado", "Desarmado"], ["foco", "Concentrando"], ["vulneravel", "Vulnerável"], ["determinado", "Determinado"], ["distraido", "Distraído"], ["exposto", "Exposto"], ["escolhido", "Escolhido"], ["protegido", "Protegido"], ["medo", "Amedrontado"], ["abalado", "Abalado"], ["histeria", "Histeria"], ["paranoico", "Paranoico"], ["confuso", "Confuso"], ["enfeiticado", "Enfeitiçado"], ["silencio", "Silenciado"], ["maldicao", "Amaldiçoado"], ["marcado", "Marcado"], ["transformado", "Transformado"], ["possuido", "Possuído"], ["refletindo", "Refletindo"], ["enlouquecido", "Enlouquecido"], ["cego", "Cego"], ["surdo", "Surdo"], ["fraco", "Fraquejado"], ["exausto", "Exausto"], ["doente", "Doente"], ["ofuscado", "Ofuscado"], ["agigantado", "Agigantado"], ["encolhido", "Encolhido"], ["lento", "Lento"], ["acelerado", "Acelerado"], ["voando", "Voando"], ["escondido", "Escondido"], ["oculto", "Oculto"], ["invisivel", "Invisível"], ["etereo", "Etéreo"], ["escudado", "Escudado"], ["bencao", "Abençoado"], ["inspirado", "Inspirado"], ["regen", "Regeneração"]];
  const ZONAS = [["espiritual", "Mundo espiritual"], ["fogo", "Fogo"], ["gelo", "Gelo"], ["raio", "Raio"], ["agua", "Água"], ["vento", "Vento"], ["terra", "Terra"], ["veneno", "Veneno"], ["nevoa", "Névoa"], ["sombra", "Sombra"], ["cura", "Cura"], ["sagrado", "Luz sagrada"], ["arcano", "Magia arcana"], ["antimagia", "Antimagia"], ["lava", "Lava"], ["areia", "Areia movediça"], ["tempestade", "Tempestade de raios"], ["nevasca", "Nevasca"], ["acida", "Chuva ácida"], ["escuridao", "Escuridão mágica"], ["teia", "Teia"], ["barreira", "Barreira de força"], ["circulo", "Círculo arcano"], ["silencio", "Silêncio"], ["toxica", "Nuvem tóxica"], ["espinhos", "Espinhos e raízes"], ["esporos", "Esporos"], ["pantano", "Pântano"], ["aura", "Aura sagrada"], ["consagrado", "Chão consagrado"], ["chamasNegras", "Chamas negras"], ["maldicao", "Maldição"], ["gelado", "Chão congelado"], ["fumaca", "Fumaça"], ["brasas", "Brasas"], ["cristais", "Muralha de cristais de gelo"], ["cinzas", "Cinzas vulcânicas"], ["correnteza", "Correnteza"], ["aguaEletrica", "Água eletrificada"], ["vortice", "Vórtice"], ["gravidade", "Gravidade pesada"], ["tempo", "Distorção do tempo"], ["runas", "Runas-armadilha"], ["selos", "Formação de selos"], ["oleo", "Óleo derramado"], ["lama", "Lama"], ["jardim", "Jardim florescendo"], ["espiritos", "Névoa de espíritos"], ["santuario", "Santuário"], ["luaSangue", "Lua de sangue"], ["chaoRachado", "Chão Rachado"], ["arapuca", "Arapuca"], ["totem", "Totem"], ["muralhaNatu", "Muralha de pedra (barra a passagem)"], ["pilarPedra", "Pilar de pedra (barra a passagem)"], ["estacas", "Estacas (dano ao entrar)"], ["domo", "Domo de proteção"], ["barricada", "Barricada de madeira"], ["muralhaFogo", "Muralha de fogo"], ["gaiola", "Gaiola (prende um alvo)"], ["muralhaOssos", "Muralha de ossos"], ["muralhaSombras", "Muralha de sombras"], ["torreVigia", "Torre de vigia"], ["ponteGelo", "Ponte de gelo"], ["pontePedra", "Ponte de pedra"], ["espelho", "Espelho mágico"], ["escudoHex", "Escudo de hexágonos"], ["escudoRunas", "Escudo de runas"], ["escudoBolha", "Bolha de água"], ["escudoGelo", "Casca de gelo"], ["escudoFios", "Parede de fios"], ["escudoAsas", "Asas que fecham"], ["escudoMaos", "Mãos gigantes"], ["escudoSombras", "Muralha de olhos"],
    // (lote 426) as novas: [id, nome, grupo]
    ["sonho", "Sonho", "Mente e sonho"], ["pesadelo", "Pesadelo", "Mente e sonho"], ["hipnose", "Hipnose", "Mente e sonho"], ["ilusao", "Ilusão", "Mente e sonho"], ["olhos", "Olhos que observam", "Mente e sonho"], ["pocaSangue", "Poça de sangue", "Sangue e morte"], ["carneViva", "Carne viva", "Sangue e morte"], ["ossario", "Ossário", "Sangue e morte"], ["maosTumulo", "Mãos do túmulo", "Sangue e morte"], ["corvos", "Enxame de corvos", "Sangue e morte"], ["campoEletrico", "Campo elétrico", "Magitec"], ["vapor", "Vapor", "Magitec"], ["engrenagens", "Engrenagens", "Magitec"], ["laser", "Grade de laser", "Magitec"], ["magnetico", "Campo magnético", "Magitec"], ["aurora", "Aurora", "Céu e natureza"], ["eclipse", "Eclipse", "Céu e natureza"], ["meteoros", "Chuva de meteoros", "Céu e natureza"], ["geiser", "Gêiser", "Céu e natureza"], ["petalas", "Pétalas", "Céu e natureza"], ["redemoinho", "Redemoinho de água", "Céu e natureza"], ["estelar", "Estelar", "Magia"], ["infernal", "Infernal", "Magia"], ["aChamas", "Corpo em chamas", "Aura no personagem"], ["aAsas", "Asas de energia", "Aura no personagem"], ["aRunas", "Runas girando", "Aura no personagem"], ["aSombra", "Sombra viva", "Aura no personagem"], ["aRaios", "Corpo elétrico", "Aura no personagem"], ["aGelo", "Manto de gelo", "Aura no personagem"], ["aVento", "Ventania", "Aura no personagem"], ["aFlores", "Flores em volta", "Aura no personagem"], ["aEstrelas", "Estrelas em órbita", "Aura no personagem"], ["aSangue", "Aura de sangue", "Aura no personagem"], ["aLuz", "Halo de luz", "Aura no personagem"], ["aPoder", "Poder liberado", "Aura no personagem"]];   // (lote 240: as construções)   // (lote 239: as paredes de pedra das Cenas)

  const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const txt = (s, n) => String(s == null ? '' : s).replace(/\s+$/, '').slice(0, n);
  const int = (v, lo, hi, pad) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : pad; };
  const de = (lista, v, pad) => (lista.some(x => x[0] === v) ? v : pad);
  const NOTA_OK = /^[bzavrgc]$/, NOTA_NOME = { b: 'branca', z: 'azul', a: 'amarela', v: 'vermelha', r: 'roxa', g: 'verde', c: 'cinza' };
  const rnd = () => Math.random().toString(36).slice(2, 10);

  function normMais(x) {
    const o = {}; if (!ehObj(x)) return o;
    // (lote 301) iv: + Vida da invocação (e da forma) · id: + Dano da invocação (tier) · it: + Tamanho (da invocação e da forma)
    for (const [k, lo, hi] of [['d', 0, 5], ['cu', 0, 5], ['al', 0, LIM.al], ['r', 0, LIM.r], ['custo', 0, 99], ['n', 0, LIM.n], ['iv', 0, 9999], ['id', 0, 5], ['it', 0, 3], ['zr', 0, LIM.r], ['sv', 0, 9999], ['ap', -500, 500], ['av', 0, 9999], ['cn', 0, 12], ['cc', 0, 12], ['ke', 0, 6], ['kr', 0, 6]]) {      // (lote 505) ke e kr: a tabela que a invocação carrega (as poções do Dottore): + escolhidas e + no dado
      const v = int(x[k], lo, hi, 0); if (v) o[k] = v; }      // (lote 331) zr: + Zona · (lote 412) sv: + Sobrevida; ap: + % dos atributos herdados da invocação; av: + atributos próprios dela
    return o;
  }
  // as condições: [[id, turnos, teste, 'a' (no alvo) | 's' (em si), '', acúmulos (só com 2 ou mais; lote 527)]]
  const normConds = l => (Array.isArray(l) ? l : []).filter(Array.isArray).map(y => { const o = [condId(y[0]), int(y[1], 0, LIM.t, 1), de(TESTES, y[2] || '', '') || null, y[3] === 's' ? 's' : 'a'], n = int(y[5], 1, 99, 1); if (n > 1) o.push('', n); return o; })
    .filter(y => CONDS.some(k => k[0] === y[0])).slice(0, 6);
  /* (lote 244) o que um grau (ou o Overdrive) muda nas condições: c (as que entram, ou trocam a de mesmo id) e
     tira (os ids das que saem) */
  function normCondMuda(o, x) {
    const c = normConds(x && x.c); if (c.length) o.c = c;
    const t = (Array.isArray(x && x.tira) ? x.tira : []).map(condId).filter(id => CONDS.some(k => k[0] === id)).slice(0, 6); if (t.length) o.tira = [...new Set(t)];
    return o;
  }
  // (lote 381) uma imagem que dá para guardar numa habilidade: o endereço do banco (https) ou, sem mesa, a imagem embutida (pequena)
  const imgOk = v => typeof v === 'string' && ((/^https:\/\/[^\s"'<>]{8,600}$/.test(v)) || (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 90000));
  // (lote 412) os atributos e os ataques da invocação
  // (lote 510) ATRI: os 5 e os que saem deles (a esquiva, a furtividade, a percepção, as defesas e o bloqueio)
  const ATR5 = ['FOR', 'DES', 'VIT', 'CAN', 'AGI'], ATRI = ATR5.concat(['ESQ', 'FUR', 'PER', 'DFF', 'DFM', 'BLQ']), ATK_TIPOS = [['corpo', 'Corpo a corpo'], ['dist', 'À distância'], ['magia', 'Mágico']];
  function normInvAtr(x) {
    if (!ehObj(x)) return null;
    if (x.k === 'jogador') { const m = {}; for (const k of ATRI) { const y = ehObj(x.m) ? x.m[k] : null; if (Array.isArray(y) && ATRI.includes(y[0])) m[k] = [y[0], int(y[1], -100, 500, 0)]; } return Object.keys(m).length ? Object.assign({ k: 'jogador', m }, x.fo === 't' || x.fo === 'b' ? { fo: x.fo } : null) : null; }      // (lote 524) fo: 't' com o equipamento, 'b' só o atributo base; sem ela, o site pergunta na hora
    if (x.k === 'proprio') { const v = {}; for (const k of ATRI) { const n = int(ehObj(x.v) ? x.v[k] : 0, 0, 9999, 0); if (n) v[k] = n; } return Object.keys(v).length ? { k: 'proprio', v } : null; }
    return null;
  }
  // (lote 524) um atributo da ficha (c: a conta de TC.rules.calcular): com tudo ('total') ou só o base, sem equipamento nem bônus temporário
  function valorAtr(c, k, fonte) {
    const n = v => Number(v) || 0, sem = v => (fonte === 'base' ? n(v) - n(c.eq && c.eq[k]) - n(c.tmp && c.tmp[k]) : n(v));
    return Math.max(0, Math.round(ATR5.includes(k) ? n(fonte === 'base' ? c.base[k] : c.tot[k]) : sem((c.der && k in c.der ? c.der : c.def || {})[k])));
  }
  // os atributos da invocação, herdados: pega(k) → o valor de quem invoca. Só os que passam de 0
  function herdados(atr, pega) {
    const out = {}; for (const k of Object.keys((atr && atr.m) || {})) { const v = Math.round((Number(pega(atr.m[k][0])) || 0) * (1 + (Number(atr.m[k][1]) || 0) / 100)); if (v > 0) out[k] = v; }
    return out;
  }
  const normInvAtk = l => (Array.isArray(l) ? l : []).filter(ehObj).slice(0, 4).map(y => {
    const k = ATK_TIPOS.some(t => t[0] === y.k) ? y.k : 'corpo';
    return Object.assign({ n: txt(y.n, 30).trim() || (ATK_TIPOS.find(t => t[0] === k) || [])[1], k, a: ATR5.includes(y.a) ? y.a : (k === 'magia' ? 'CAN' : k === 'dist' ? 'DES' : 'FOR'), dn: int(y.dn, 1, 5, 1) }, k !== 'corpo' ? { al: int(y.al, 1, LIM.al, 6) } : null);
  });
  /* (lote 432) As ações de uma invocação ou de um monstro: [{ g: o grau em que abre (0 a 3), h: a habilidade }], até 8. A
     habilidade vai inteira (uma cópia; h.m liga com a da Oficina), sem custo de barra; ela não invoca outro ser. */
  const LIM_ACOES = 8;
  function normAcoes(l) {
    return (Array.isArray(l) ? l : []).filter(y => ehObj(y) && ehObj(y.h)).slice(0, LIM_ACOES).map(y => {
      const c = Object.assign({}, y.h); if (ehObj(c.sp) && ehObj(c.sp.inv) && !c.sp.inv.clone) { c.sp = Object.assign({}, c.sp); delete c.sp.inv; }
      const h = norm(c); return h && h.nome.trim() ? { g: int(y.g, 0, NG, 0), h } : null;
    }).filter(Boolean);
  }
  // o que é cada ação, para o menu: 'armadilha' ou 'habilidade'
  const tipoAcao = h => (h && h.sp && h.sp.arm ? 'armadilha' : 'habilidade');
  const armTxt = a => (ARMADILHAS.find(k => k[0] === a.k) || [, 'Armadilha'])[1].toLowerCase() + (a.q === 't' ? ', dispara com qualquer um' : ', dispara com os inimigos') + (a.t ? ', some em ' + a.t + (a.t === 1 ? ' turno' : ' turnos') : '');
  // o texto da sobrevida e dos atributos da invocação (para a descrição e o resumo)
  const svTxt = sv => 'sobrevida de ' + (sv.k === 'p' ? sv.v + '% da Vida máxima' : sv.v) + ' ' + ({ si: 'em quem usa', alvos: 'nos alvos', ambos: 'em quem usa e nos alvos' }[sv.em] || '') + (sv.dur > 0 ? ' por ' + sv.dur + (sv.dur === 1 ? ' rodada' : ' rodadas') : sv.dur < 0 ? ' até o fim do combate' : '');
  function invAtrTxt(inv) {
    const a = inv && inv.atr, p = [];
    if (a && a.k === 'proprio') p.push(ATRI.filter(k => a.v[k]).map(k => k + ' ' + a.v[k]).join(', '));
    if (a && a.k === 'jogador') p.push(ATRI.filter(k => a.m[k]).map(k => k + ' = ' + a.m[k][0] + ' de quem invoca' + (a.m[k][1] ? (a.m[k][1] > 0 ? ' +' : ' ') + a.m[k][1] + '%' : '')).join(', ') + (a.fo ? (a.fo === 'b' ? ' (só o atributo base)' : ' (com o equipamento)') : ''));
    if (inv && inv.atk) p.push('ataques: ' + inv.atk.map(t => t.n + ' (' + t.a + ', tier ' + ROM[t.dn] + (t.al ? ', até ' + t.al : '') + ')').join(', '));
    if (inv && inv.acoes) p.push('ações: ' + inv.acoes.map(y => y.h.nome + (y.g ? ' (' + GRAUS[y.g] + ')' : '')).join(', '));
    return p.length ? '; ' + p.join('; ') : '';
  }
  const normCorFx = x => { const o = {}; if (/^#[0-9a-f]{6}$/i.test(x.cor || '')) o.cor = x.cor.toLowerCase(); if (x.sat != null && int(x.sat, 0, 200, 100) !== 100) o.sat = int(x.sat, 0, 200, 100); if (x.bri != null && int(x.bri, 40, 160, 100) !== 100) o.bri = int(x.bri, 40, 160, 100); return o; };
  function normSp(x) {
    if (!ehObj(x)) return null;
    const m = de(MIRAS, x.m, 'si'), o = { m };
    if (m === 'alvo' || m === 'ponto') o.al = int(x.al, 1, LIM.al, 6);
    const f = de(FORMAS, x.f || '', '');
    if (m === 'volta') o.r = int(x.r, 1, LIM.r, 1);
    else if (f) { o.f = f; o.r = int(x.r, 1, LIM.r, 1); }
    if (m === 'volta' || f) { o.q = de(QUEM, x.q, 'i'); const mx = int(x.mx, 0, 20, 0); if (mx) o.mx = mx; }
    const d = int(x.d, 0, 5, 0), cu = int(x.cu, 0, 5, 0); if (d) o.d = d; if (cu) o.cu = cu;
    // (lote 533) a sorte: antes de acontecer, precisa tirar n ou mais num dado de d lados
    if (ehObj(x.dd)) { const l = [4, 6, 8, 10, 12, 20, 100].includes(+x.dd.d) ? +x.dd.d : 20; o.dd = { d: l, n: int(x.dd.n, 2, l, Math.ceil(l / 2) + 1) }; }
    // (lote 412) a sobrevida: k 'n' (um número) ou 'p' (% da Vida máxima de quem recebe), em quem ('si', 'alvos', 'ambos')
    // e quanto dura (0: até acabar; -1: até o fim do combate; 1 a 20: rodadas)
    if (ehObj(x.sv)) { const k = x.sv.k === 'p' ? 'p' : 'n'; o.sv = { k, v: int(x.sv.v, 1, k === 'p' ? 100 : 9999, 10), em: ['si', 'alvos', 'ambos'].includes(x.sv.em) ? x.sv.em : 'si', dur: int(x.sv.dur, -1, LIM.t, 0) }; }
    // (lote 434) a corrente: pula do primeiro alvo para os próximos (só na mira de um alvo, sem área)
    if (ehObj(x.cad) && m === 'alvo' && !f) { o.cad = { n: int(x.cad.n, 1, 12, 1), d: int(x.cad.d, 1, 10, 1), p: int(x.cad.p, 0, 2, 1), q: ['i', 'a', 't'].includes(x.cad.q) ? x.cad.q : 'i' }; const ch = int(x.cad.ch, 0, 12, 0); if (ch) o.cad.ch = ch; if (x.cad.pa) o.cad.pa = 1; }
    const c = normConds(x.c);
    if (c.length) o.c = c;
    if (ehObj(x.mv) && de(MOVER, x.mv.k, '')) o.mv = { k: x.mv.k, d: int(x.mv.d, 1, LIM.al, 2) };
    if (ehObj(x.z) && ZONAS.some(k => k[0] === x.z.fx)) {
      o.z = { fx: x.z.fx, t: int(x.z.t, 1, LIM.t, 3) };
      // (lote 331) o raio da zona (sem ele, o da área) e como ela muda na vez de quem lançou: cresce, diminui ou pulsa,
      // d quadrados por vez, até "ate" (o máximo; no diminuir, o mínimo — 0: some)
      const zr = int(x.z.r, 0, LIM.r, 0); if (zr) o.z.r = zr;
      // (lote 426) a cor (e a saturação e o brilho) e a forma da zona; sem forma, a da área
      Object.assign(o.z, normCorFx(x.z));
      if (x.z.f && FORMAS.some(k => k[0] === x.z.f) && x.z.f !== 'cone' && x.z.f !== 'line') o.z.f = x.z.f;
      if (ehObj(x.z.cr) && ['cresce', 'diminui', 'pulsa'].includes(x.z.cr.k)) o.z.cr = { k: x.z.cr.k, d: int(x.z.cr.d, 1, 5, 1), ate: int(x.z.cr.ate, 0, LIM.r * 2, x.z.cr.k === 'diminui' ? 0 : 5) };
    }
    if (ehObj(x.inv)) {
      if (x.inv.clone) o.inv = { clone: true, n: int(x.inv.n, 1, LIM.n, 1), t: int(x.inv.t, 1, LIM.t, 3) };
      else if (txt(x.inv.nome, 40).trim()) o.inv = { nome: txt(x.inv.nome, 40).trim(), cor: /^#[0-9a-f]{6}$/i.test(x.inv.cor || '') ? x.inv.cor : '#8a6fd1', tam: TAM_INV.includes(Number(x.inv.tam)) ? Number(x.inv.tam) : int(x.inv.tam, 1, 4, 1),
        vida: int(x.inv.vida, 1, 9999, 10), t: int(x.inv.t, 1, LIM.t, 3), n: int(x.inv.n, 1, LIM.n, 1) }; if (o.inv && !o.inv.clone && x.inv.sf) o.inv.sf = 1;      // (lote 564) sf: fica até cair
      // (lote 381) as imagens dos bonecos: uma para cada um que sai (o 1º usa a 1ª…; sem imagem, a cor)
      // (lote 385) o que sai do boneco quando ele se machuca: sangue (sem campo), lascas e fios, óleo, seiva, pó e ossos, gosma, ectoplasma, nada
      if (o.inv && !o.inv.clone && CHEGADAS.some(k => k[0] && k[0] === x.inv.ch)) o.inv.ch = x.inv.ch;      // (lote 435) como ela chega
      if (o.inv && !o.inv.clone && typeof x.inv.res === 'string' && /^(sazul|snegro|souro|sprata|sverde|sfogo|sgelo|lascas|serragem|pecas|faiscas|oleo|vapor|vidro|porcelana|rocha|cristais|seiva|folhas|cogumelo|po|areia|gosma|tinta|papel|estrelas|fumaca|ecto|insetos|pixels|nada)$/.test(x.inv.res)) o.inv.res = x.inv.res;
      // (lote 387) a tabela que o boneco carrega (as poções do Dottore): o nome, os itens, quantos rola ao preparar e quantos se escolhem
      if (o.inv && !o.inv.clone && x.inv.kit && typeof x.inv.kit === 'object' && Array.isArray(x.inv.kit.tab)) {
        const tab = x.inv.kit.tab.map(v => txt(v, 30).trim()).filter(Boolean).slice(0, 12);
        if (tab.length) o.inv.kit = { n: txt(x.inv.kit.n, 30) || 'Itens', tab, r: int(x.inv.kit.r, 0, 6, 0), e: int(x.inv.kit.e, 0, 6, 0) };
      }
      if (o.inv && !o.inv.clone && Array.isArray(x.inv.imgs)) { const im = x.inv.imgs.filter(imgOk).slice(0, 9); if (im.length) o.inv.imgs = im; }
      const dn = int(x.inv.dn, 0, 5, 0); if (o.inv && !o.inv.clone && dn) o.inv.dn = dn;   // (lote 301) o dano da invocação (tier; 0 = não ataca)
      // (lote 412) os atributos da invocação: próprios (v) ou herdados de quem invoca (m: cada atributo dela vem de um
      // atributo do jogador, com uma % a mais ou a menos); e os ataques dela (nome, tipo, atributo do dano, tier, alcance)
      if (o.inv && !o.inv.clone) { const a = normInvAtr(x.inv.atr); if (a) o.inv.atr = a; const k = normInvAtk(x.inv.atk); if (k.length) o.inv.atk = k; }
      if (o.inv && !o.inv.clone) { const ac = normAcoes(x.inv.acoes); if (ac.length) o.inv.acoes = ac; }      // (lote 432)
    }
    // (lote 432) a armadilha: k o desenho; q quem dispara ('i' só os inimigos de quem pôs, 't' qualquer um); t os turnos (0: até
    // disparar); mx quantas no mapa (0: sem limite); pt quantas por rodada (0: sem limite); jt some junto com quem pôs
    if (ehObj(x.arm)) { o.arm = { k: de(ARMADILHAS, x.arm.k, 'urso'), q: x.arm.q === 't' ? 't' : 'i', t: int(x.arm.t, 0, LIM.t, 0), mx: int(x.arm.mx, 0, 9, 3), pt: int(x.arm.pt, 0, 5, 1) }; if (x.arm.jt) o.arm.jt = 1; o.m = 'ponto'; o.al = int(x.al, 1, LIM.al, 6); delete o.inv; delete o.cad; }
    // (lote 441) arrancar do cenário e arremessar: o o quê ('q' qualquer coisa); md como vai ('v' voando, 'r' rolando, 'e' o mestre escolhe); pg até
    // onde pega; v: sem nada por perto, surge na mão dele
    else if (ehObj(x.arr)) { o.arr = { o: de(ARREMESSOS, x.arr.o, 'q'), md: /^[vre]$/.test(x.arr.md || '') ? x.arr.md : 'e', pg: int(x.arr.pg, 1, LIM.al, 3) }; if (x.arr.v && o.arr.o !== 'pessoa') o.arr.v = 1; o.m = 'ponto'; o.al = int(x.al, 1, LIM.al, 8); delete o.f; delete o.inv; delete o.cad; }
    // (lote 461) o golpe especial: g qual; r o tamanho; n as esferas; c a cor (sem ela, a da habilidade); cin mostra o retrato; dom o domínio pronto
    else if (ehObj(x.ge) && golpeDe(x.ge)) { const G = golpeDe(x.ge), ge = { g: G[0] }; if (G[5] === 'r' || G[5] === 'b') ge.r = [2, 3, 5].includes(Number(x.ge.r)) ? Number(x.ge.r) : 3; if (G[5] === 'b') ge.bm = ANIMS.some(z => z[0] === x.ge.bm && /^bmb/.test(z[0])) ? x.ge.bm : 'bmbpolvora'; if (G[5] === 'n') ge.n = int(x.ge.n, 1, 12, 5); if (/^#[0-9a-f]{6}$/i.test(x.ge.c || '')) ge.c = x.ge.c.toLowerCase(); if (x.ge.cin) ge.cin = 1;
      if (G[5] === 'd') { const d = ehObj(x.ge.dom) ? x.ge.dom : {}; ge.dom = { t: de(TEMAS_DOM, d.t, 'sombra'), r: [3, 5, 8, 12, 99].includes(Number(d.r)) ? Number(d.r) : 5 }; if (txt(d.rg, 300).trim()) ge.dom.rg = txt(d.rg, 300).trim(); if (d.fios) ge.dom.fios = 1; if (d.gig) ge.dom.gig = 1; }
      o.ge = ge; o.m = G[4]; if (o.m === 'si') { delete o.al; } else o.al = int(x.al, 1, LIM.al, 10); for (const k of ['f', 'r', 'q', 'mx', 'inv', 'cad']) delete o[k]; }
    // (lote 461) o que a habilidade de um alvo pode mirar
    else if (o.m === 'alvo' && /^[cdl]$/.test(x.tg || '')) { o.tg = x.tg; if (x.tc === 'm') o.tc = 'm'; if (x.tg === 'c') delete o.cad; }
    // (lote 302) a transformação: quem usa vira a forma por t turnos (0 = até tirar), com o tamanho e a Vida extra da forma
    if (ehObj(x.tf)) o.tf = { t: int(x.tf.t, 0, LIM.t, 3), tam: TAM_TF.includes(Number(x.tf.tam)) ? Number(x.tf.tam) : 1, vida: int(x.tf.vida, 0, 9999, 0) };      // (lote 360) tam: 0 (não muda), ½, 1 a 4
    // (lote 322) o efeito especial
    if (ehObj(x.ex) && ESPECIAIS.some(k => k[0] === x.ex.k)) { o.ex = { k: x.ex.k, t: int(x.ex.t, 1, LIM.t, 2) }; if (x.ex.k === 'portal') { o.ex.q = x.ex.q === 'aliados' ? 'aliados' : 'todos'; o.ex.tr = x.ex.tr ? 1 : 0; } if (x.ex.k === 'polimorfo') o.ex.nome = txt(x.ex.nome, 30).trim() || 'Sapo'; if ((x.ex.k === 'sussurros' || x.ex.k === 'ventriloquo') && txt(x.ex.txt, 120).trim()) o.ex.txt = txt(x.ex.txt, 120).trim(); }
    return o;
  }
  /* (lote 229) o Overdrive pode mudar a natureza da habilidade: onde ela pega (m), o alcance (al), a área (f; '' = sem área),
     o tamanho (r), quem a área pega (q) e até quantos (mx). Só o que mudar fica guardado; o resto é igual à habilidade. */
  function normOdSp(x) {
    if (!ehObj(x)) return null;
    const o = {};
    if (MIRAS.some(k => k[0] === x.m)) o.m = x.m;
    if (x.al != null && x.al !== '') o.al = int(x.al, 1, LIM.al, 6);
    if (typeof x.f === 'string' && FORMAS.some(k => k[0] === x.f)) o.f = x.f;
    if (x.r != null && x.r !== '') o.r = int(x.r, 1, LIM.r, 1);
    if (QUEM.some(k => k[0] === x.q)) o.q = x.q;
    if (x.mx != null && x.mx !== '') o.mx = int(x.mx, 0, 20, 0);
    if (x.exq === 'todos' || x.exq === 'aliados') o.exq = x.exq;      // (lote 322) o portal, neste grau: quem passa
    if (x.extr === 0 || x.extr === 1 || x.extr === '0' || x.extr === '1') o.extr = Number(x.extr);   // e se tiros e magias passam
    return Object.keys(o).length ? o : null;
  }
  // a mira e a área do Overdrive: a da habilidade com o que o Overdrive muda (e arrumada de novo)
  function spDoOd(sp, osp) {
    if (!osp) return sp;
    const x = Object.assign({}, sp || { m: 'si' });
    for (const k of ['m', 'al', 'f', 'r', 'q', 'mx']) if (osp[k] !== undefined) x[k] = osp[k];
    if (x.f === '') delete x.f;
    if (x.m !== 'alvo' && x.m !== 'ponto') delete x.al; else if (!x.al) x.al = 6;
    if (x.m === 'volta') delete x.f;
    if (x.m === 'volta' || x.f) { x.r = x.r || 1; x.q = x.q || 'i'; } else { delete x.r; delete x.q; delete x.mx; }
    if (!x.mx) delete x.mx;
    if (x.ex && (osp.exq !== undefined || osp.extr !== undefined)) { x.ex = Object.assign({}, x.ex); if (osp.exq !== undefined) x.ex.q = osp.exq; if (osp.extr !== undefined) x.ex.tr = osp.extr; }
    delete x.exq; delete x.extr;
    return x;
  }
  /* (lote 244) os graus guardados do jeito antigo eram 4 (Avançado, Elite, Absoluto, Supremo); agora são 3 (Avançado,
     Supremo, Absoluto). Só renomeia: o Elite vira o Supremo, e o Absoluto fica com o que o Absoluto e o Supremo antigos
     davam (os pontos do Absoluto; os textos juntos; as melhorias somadas). */
  function grausNovos(l) {
    const g = [0, 1, 2, 3].map(i => (ehObj(l[i]) ? l[i] : null));
    if (l.length <= NG || !g[3]) return [g[0], g[1], g[2]];
    const a = g[2] || {}, b = g[3], mais = Object.assign({}, a.mais || {});
    for (const k of Object.keys(b.mais || {})) mais[k] = (Number(mais[k]) || 0) + (Number(b.mais[k]) || 0);
    return [g[0], g[1], { pts: a.pts != null ? a.pts : b.pts, txt: [a.txt, b.txt].map(t => String(t || '').trim()).filter(Boolean).join(' ').slice(0, LIM.txt), mais, sp: a.sp, c: a.c, tira: a.tira }];
  }
  // → a habilidade arrumada (as escritas à mão de antes, { id, nome, desc, tipo }, passam sem perder nada)
  const condTC = () => (typeof window !== 'undefined' ? window.TC && window.TC.condicoes : typeof require === 'function' ? require('./condicoes.js') : null) || null;
  const cartasTC = () => (typeof window !== 'undefined' ? window.TC && window.TC.cartas : typeof require === 'function' ? require('./cartas.js') : null) || null;
  function norm(x) {
    if (!ehObj(x)) return null;
    const h = { id: txt(x.id, 40) || 'hb_' + rnd(), nome: txt(x.nome, LIM.nome), desc: txt(x.desc, LIM.desc), tipo: TIPOS.includes(x.tipo) ? x.tipo : 'Ativo' };
    if (x.m) h.m = txt(x.m, 40);
    h.cat = de(CATS, x.cat, 'especial');
    if (x.vin) h.vin = txt(x.vin, 60).trim();
    if (x.autor === 'mestre' || x.autor === 'jogador') h.autor = x.autor;
    if (ehObj(x.custo) && txt(x.custo.b, 40).trim()) h.custo = normCusto(x.custo);   // (lote 317) ate: a faixa (o mestre escolhe); (lote 329) %, e com qual barra
    const sp = normSp(x.sp); if (sp) h.sp = sp;
    // (lote 238) o elemento (os do TC.rules: FOGO, AGUA…), o tipo de dano (Força, Canalização, Híbrida) e a Proibida
    if (typeof x.el === 'string' && ELEMS.includes(x.el)) h.el = x.el;
    if (TDS.some(k => k[0] === x.td)) h.td = x.td;
    if (x.proib === true) h.proib = true;
    // (lote 241) o encantamento que se mantém: as condições dele não acabam sozinhas; no começo de cada turno de quem
    // lançou, ele paga "man" (1 a 5) da barra do custo para manter, ou solta (sem barra, acaba)
    { const mn = Math.round(Number(x.man)); if (mn >= 1 && mn <= 5) h.man = mn; }
    // (lote 243) a recarga, o gatilho da reação, o pré-requisito, o combo, o ícone e o rascunho
    if (ehObj(x.rec) && RECARGAS.some(r => r[0] === x.rec.k)) { h.rec = { k: x.rec.k, n: int(x.rec.n, 1, 20, 1) }; if (x.rec.k === 'descanso') h.rec.d = x.rec.d === 'curto' ? 'curto' : 'longo'; }
    if (h.tipo === 'Reativo' && GATILHOS.some(g => g[0] === x.gat)) h.gat = x.gat;
    if (txt(x.req, 80).trim()) h.req = txt(x.req, 80).trim();
    if (ehObj(x.combo) && (txt(x.combo.c, 40) || txt(x.combo.el, 12))) {
      const c = {}; if (txt(x.combo.c, 40)) c.c = condId(txt(x.combo.c, 40)); if (ELEMS.includes(x.combo.el)) c.el = x.combo.el;
      c.t = int(x.combo.t, 0, 3, 1); if (txt(x.combo.txt, 160).trim()) c.txt = txt(x.combo.txt, 160).trim();
      if (c.c || c.el) h.combo = c;
    }
    // (lote 550) "Fica melhor se…" (a da carta mora em ct.se)
    if (Array.isArray(x.se) && !ehObj(x.ct)) { const D = condTC(), l = D ? D.norm(x.se, 'hab') : x.se.filter(ehObj).slice(0, 3); if (l.length) h.se = l; }
    if (typeof x.ic === 'string' && ICONES[x.ic]) h.ic = x.ic;
    { const u = int(x.ut, 0, 3, 0); if (u) h.ut = u; }      // (lote 507) a utilidade que a Balança não mede: 1 pouca, 2 média, 3 muita
    // (lote 505) a música do bardo: nt, as notas em ordem (TC.musica: b z a v r g c, até 6); nf, quantas das últimas ficam depois de lançar
    { const nt = (Array.isArray(x.nt) ? x.nt : []).filter(k => typeof k === 'string' && NOTA_OK.test(k)).slice(0, 6); if (nt.length) { h.nt = nt; const nf = int(x.nf, 0, nt.length, 0); if (nf) h.nf = nf; } }
    if (/^(reta|curva|circulo|zigue)$/.test(x.kv || '')) h.kv = x.kv;      // (lote 542) a forma do caminho que a habilidade da Karê'mã pede (TC.vento)
    // (lote 526) a carta (ct) e a combinação de cartas (cj) da Cartomante: as regras são de TC.cartas (sem ele na página, ficam como vieram)
    { const C = cartasTC(); if (ehObj(x.ct)) { h.ct = C ? C.normCt(x.ct) : x.ct; if (C) { h.ct = C.face(h); const ef = h.ct.inv && h.ct.inv.ef; if (ef) { const s2 = normSp(ef.sp); if (s2) ef.sp = s2; else delete h.ct.inv.ef; } for (const y of (h.ct.eq && h.ct.eq.hb) || []) if (y.sp) { const s2 = normSp(y.sp); if (s2) y.sp = s2; else delete y.sp; } } } else if (ehObj(x.cj)) h.cj = C ? C.normCj(x.cj) : x.cj; }
    if (/^#[0-9a-f]{6}$/i.test(x.cor || '')) h.cor = x.cor.toLowerCase();      // (lote 426) a cor da animação (sem ela, a do elemento)
    if (typeof x.an === 'string' && ANIMS.some(a => a[0] === x.an)) h.an = x.an;   // (lote 246) a animação no mapa
    if (typeof x.mk === 'string' && (x.mk === 'nada' || TOQUES.some(a => a[0] === x.mk))) h.mk = x.mk;   // (lote 299) o toque no mundo
    { const fo = txt(x.forma, LIM.nome).trim(); if (fo && !FORMAS.some(k => k[0] === fo)) h.forma = fo; }   // (lote 321: 'circ'/'cone'/'line' eram a área caindo aqui por engano)   // (lote 302) só se usa transformado nesta forma (o nome da transformação)
    if (x.rasc === true) h.rasc = true;
    if (Array.isArray(x.graus) && x.graus.some(Boolean)) {
      let ant = 0;
      h.graus = grausNovos(x.graus).map((g, i) => {
        g = ehObj(g) ? g : {};
        const pts = Math.max(ant + 1, int(g.pts, 1, LIM.pts, Math.max(ant + 1, [10, 25, 50][i]))); ant = pts;
        const o = { pts, txt: txt(g.txt, LIM.txt) }, mais = normMais(g.mais); if (Object.keys(mais).length) o.mais = mais;
        const gsp = normOdSp(g.sp); if (gsp) o.sp = gsp;   // (lote 244) onde pega e a área, neste grau
        if (h.ct) { const nm = txt(g.nome, LIM.nome).trim(), C = cartasTC(), vi = C ? C.visual(g.ct) : ehObj(g.ct) ? g.ct : null; if (nm) o.nome = nm; if (vi) o.ct = vi; }      // (lote 530) a carta troca de nome e de desenho
        normCondMuda(o, g);                                  // (lote 244) as condições que entram ou saem
        return o;
      });
    }
    /* (lote 245) os graus vazios (sem texto, sem números, sem mudar área ou condição) não contam: a habilidade "sempre
       Básico" (o editor guardava os 3 com os pontos padrão) não sobe de grau. Os vazios do fim saem; se todos são vazios
       e não há Overdrive, ela fica sem graus. */
    if (h.graus) {
      const cheio = g => !!(g.txt.trim() || g.mais || g.sp || g.c || g.tira || g.nome || g.ct);
      const tem = !!(x.od && ehObj(x.od));
      if (!tem) { while (h.graus.length && !cheio(h.graus[h.graus.length - 1])) h.graus.pop(); if (!h.graus.length) delete h.graus; }
    }
    if (ehObj(x.od) && (txt(x.od.txt, LIM.txt).trim() || Object.keys(normMais(x.od.mais)).length || normOdSp(x.od.sp) || normConds(x.od.c).length || (Array.isArray(x.od.tira) && x.od.tira.length))) {
      h.od = { txt: txt(x.od.txt, LIM.txt), max: int(x.od.max, 1, LIM.od, 10), uso: int(x.od.uso, 0, LIM.od, 1), curto: int(x.od.curto, 0, LIM.od, 0), longo: int(x.od.longo, 0, LIM.od, 0) };
      const mais = normMais(x.od.mais); if (Object.keys(mais).length) h.od.mais = mais;
      const osp = normOdSp(x.od.sp); if (osp) h.od.sp = osp;
      normCondMuda(h.od, x.od);
    }
    return h;
  }
  const lista = l => (Array.isArray(l) ? l.map(norm).filter(Boolean).slice(0, LIM.lista) : []);
  // o molde (para a biblioteca): a habilidade sem o que é de cada personagem
  const molde = h => { const x = norm(h); if (!x) return null; x.id = x.m || x.id; delete x.m; return x; };
  const normBib = l => (Array.isArray(l) ? l.map(molde).filter(Boolean).slice(0, LIM.bib) : []);
  // a cópia de um molde para uma ficha (ligada pelo m); id: o da cópia que já existia
  const copia = (mo, id) => { const x = norm(mo); if (!x) return null; x.m = mo.id; x.id = id || 'hb_' + rnd(); return x; };

  /* ---------- o progresso ---------- */
  const prog = (estado, id) => { const p = estado && ehObj(estado.hab) && ehObj(estado.hab[id]) ? estado.hab[id] : {}; return { u: int(p.u, 0, LIM.pts, 0), o: int(p.o, 0, LIM.od, 0) }; };
  // o grau (0 = Básico … 3 = Absoluto) com u pontos de uso
  const grauDe = (h, u) => (h && h.graus ? Math.min(NG, h.graus.filter(g => u >= g.pts).length) : 0);
  // quanto falta para o próximo grau: { de, ate, prox (o nome) } | null (no Supremo ou sem graus)
  function proximo(h, u) {
    const g = grauDe(h, u); if (!h || !h.graus || g >= NG) return null;
    return { de: g ? h.graus[g - 1].pts : 0, ate: h.graus[g].pts, prox: GRAUS[g + 1] };
  }
  const temOd = (h, u) => !!(h && h.od && grauDe(h, u) >= NG);
  // a soma do que melhora até o grau g (e no Overdrive)
  function somaMais(h, g, od) {
    const s = { d: 0, cu: 0, al: 0, r: 0, custo: 0, n: 0, iv: 0, id: 0, it: 0, zr: 0, sv: 0, ap: 0, av: 0, cn: 0, cc: 0, ke: 0, kr: 0 };
    const pega = m => { if (m) for (const k of Object.keys(s)) s[k] += m[k] || 0; };
    if (h && h.graus) for (let i = 0; i < Math.min(NG, g); i++) pega(h.graus[i].mais);
    if (od && h && h.od) pega(h.od.mais);
    return s;
  }
  /* (lote 329) O custo: uma barra (b, v), ou a faixa (ate), em valor ou em % (p: 1; pb: 'max' do máximo da barra, 'atual'
     do que tem agora), e mais barras: k 'ou' (o jogador escolhe com qual paga, na hora) ou 'e' (paga todas). As outras
     barras também podem ter faixa (lote 330). */
  function normCusto(x) {
    const um_ = (y, faixa) => {
      const o = { b: txt(y.b, 40).trim(), v: int(y.v, 0, 999, 0) };
      if (y.p) { o.p = 1; o.v = Math.min(o.v, 100); o.pb = y.pb === 'atual' ? 'atual' : 'max'; }
      const ate = faixa ? int(y.ate, 0, o.p ? 100 : 999, 0) : 0; if (ate > o.v) o.ate = ate;
      return o;
    };
    const c = um_(x, true);
    if ((x.k === 'ou' || x.k === 'e') && Array.isArray(x.mais)) {
      const mais = x.mais.filter(y => ehObj(y) && txt(y.b, 40).trim() && txt(y.b, 40).trim().toLowerCase() !== c.b.toLowerCase()).slice(0, 2).map(y => um_(y, true));      // (lote 330) cada barra com a sua faixa
      if (mais.length) { c.k = x.k; c.mais = mais; }
    }
    return c;
  }
  // o custo em texto: "5 de Mana", "10% da Vida máxima", "5 de Mana ou 10% da Vida", "5 de Mana e 3 de Vida"
  function custoTxt(c) {
    if (!c) return '';
    const um_ = y => y.p ? (y.ate > y.v ? y.v + ' a ' + y.ate + '%' : y.v + '%') + ' da ' + y.b + (y.pb === 'atual' ? ' que tem agora' : ' máxima') : (y.ate > y.v ? y.v + ' a ' + y.ate : y.v) + ' de ' + y.b + (y.sug != null ? ' (sugerido: ' + y.sug + ')' : '');
    return [c].concat(c.mais || []).map(um_).join(c.k === 'ou' ? ' ou ' : ' e ');
  }
  /* o que a habilidade faz agora (grau g, e se é o Overdrive): { custo: { b, v }, sp } */
  function efetiva(h, g, od) {
    const s = somaMais(h, g, od), custo = h.custo ? Object.assign({ b: h.custo.b, v: Math.max(0, h.custo.v - s.custo) }, h.custo.ate > h.custo.v ? { ate: Math.max(1, h.custo.ate - s.custo) } : null,
      h.custo.p ? { p: 1, pb: h.custo.pb || 'max' } : null, h.custo.k && h.custo.mais ? { k: h.custo.k, mais: h.custo.mais.map(y => Object.assign({}, y, { v: Math.max(0, y.v - s.custo) })) } : null) : null;   // (lote 329) o −Custo baixa todas
    // (lote 244) cada grau aberto (e o Overdrive) pode mudar onde pega, a área e as condições
    const passos = [];
    if (h.graus) for (let i = 0; i < Math.min(NG, g); i++) passos.push(h.graus[i]);
    if (od && h.od) passos.push(h.od);
    let base = h.sp;
    for (const p of passos) if (p.sp) base = spDoOd(base, p.sp);
    if (!base && passos.some(p => p.c)) base = { m: 'si' };
    if (!base) return { custo, sp: null };
    const sp = JSON.parse(JSON.stringify(base));
    for (const p of passos) {
      let c = Array.isArray(sp.c) ? sp.c.slice() : [];
      if (p.tira) c = c.filter(y => !p.tira.includes(y[0]));
      if (p.c) for (const y of p.c) { c = c.filter(z => z[0] !== y[0]); c.push(y.slice()); }
      if (c.length) sp.c = c.slice(0, 8); else delete sp.c;
    }
    if (sp.d) sp.d = Math.min(5, sp.d + s.d); else if (s.d && (sp.m === 'alvo' || sp.r)) sp.d = Math.min(5, s.d);
    if (sp.cu) sp.cu = Math.min(5, sp.cu + s.cu); else if (s.cu) sp.cu = Math.min(5, s.cu);
    if (sp.al) sp.al = Math.min(LIM.al, sp.al + s.al);
    if (sp.r) sp.r = Math.min(LIM.r, sp.r + s.r);
    if (sp.z && s.zr) {      // (lote 331) o +Zona dos graus: a zona e o limite do crescer andam juntos
      sp.z = Object.assign({}, sp.z, { r: Math.min(LIM.r * 2, (sp.z.r || sp.r || 1) + s.zr) });
      if (sp.z.cr && sp.z.cr.k !== 'diminui') sp.z.cr = Object.assign({}, sp.z.cr, { ate: Math.min(LIM.r * 2, sp.z.cr.ate + s.zr) });
    }
    if (sp.inv && s.n) sp.inv.n = Math.min(LIM.n, sp.inv.n + s.n);
    if (sp.inv && !sp.inv.clone) { if (s.iv) sp.inv.vida = Math.min(9999, sp.inv.vida + s.iv); if (s.id) sp.inv.dn = Math.min(5, (sp.inv.dn || 0) + s.id); if (s.it) { const i = TAM_INV.indexOf(sp.inv.tam); sp.inv.tam = TAM_INV[Math.min(TAM_INV.length - 1, (i < 0 ? 2 : i) + s.it)]; } }      // (lote 384) um degrau por ponto (¼ → ½ → 1 → 2…)
    if (sp.inv && sp.inv.kit && (s.ke || s.kr)) sp.inv.kit = Object.assign({}, sp.inv.kit, { e: Math.min(6, (sp.inv.kit.e || 0) + s.ke), r: Math.min(6, (sp.inv.kit.r || 0) + s.kr) });
    if (sp.cad) { sp.cad.n = Math.min(12, sp.cad.n + s.cn); if (s.cc) sp.cad.ch = Math.min(12, (sp.cad.ch || 0) + s.cc); }      // (lote 434) os graus: mais pulos, e mais pulos com o dano cheio
    if (sp.sv && s.sv) sp.sv.v = Math.min(sp.sv.k === 'p' ? 100 : 9999, sp.sv.v + s.sv);      // (lote 412)
    if (sp.inv && sp.inv.acoes) { const ac = sp.inv.acoes.filter(y => od || y.g <= g); if (ac.length) sp.inv.acoes = ac; else delete sp.inv.acoes; }      // (lote 432) só as ações já abertas neste grau
    if (sp.inv && sp.inv.atk && s.id) sp.inv.atk = sp.inv.atk.map(t => Object.assign({}, t, { dn: Math.min(5, t.dn + s.id) }));
    if (sp.inv && sp.inv.atr && sp.inv.atr.k === 'jogador' && s.ap) for (const k of Object.keys(sp.inv.atr.m)) sp.inv.atr.m[k] = [sp.inv.atr.m[k][0], Math.max(-100, Math.min(500, sp.inv.atr.m[k][1] + s.ap))];
    if (sp.inv && sp.inv.atr && sp.inv.atr.k === 'proprio' && s.av) for (const k of Object.keys(sp.inv.atr.v)) sp.inv.atr.v[k] = Math.min(9999, sp.inv.atr.v[k] + s.av);
    if (sp.tf) { if (s.iv) sp.tf.vida = Math.min(9999, sp.tf.vida + s.iv); if (s.it && sp.tf.tam > 0) { const i = TAM_TF.indexOf(sp.tf.tam); sp.tf.tam = TAM_TF[Math.min(TAM_TF.length - 1, Math.max(1, (i < 0 ? 2 : i) + s.it))]; } }      // (lote 360) cresce um degrau por ponto (½ → 1 → 2…)
    return { custo, sp };
  }
  // um uso: +1 ponto de uso; no Supremo, o Overdrive enche. odUsado: foi o uso do Overdrive (zera a barra)
  function usar(h, p, odUsado) {
    const u = Math.min(LIM.pts, p.u + 1), g0 = grauDe(h, p.u), g1 = grauDe(h, u);
    let o = p.o;
    if (odUsado) o = 0;
    else if (temOd(h, u)) o = Math.min(h.od.max, o + (h.od.uso || 0));
    return { u, o, subiu: g1 > g0 ? GRAUS[g1] : null };
  }
  // o bônus à mão (treino): +5, −2 nos pontos de uso
  const bonus = (h, p, n) => { const u = Math.max(0, Math.min(LIM.pts, p.u + Math.round(Number(n) || 0))); return { u, o: temOd(h, u) ? Math.min(h.od.max, p.o) : 0 }; };
  // o descanso enche o Overdrive ('curto' | 'longo')
  const descanso = (h, p, tipo) => (temOd(h, p.u) ? { u: p.u, o: Math.min(h.od.max, p.o + (h.od[tipo] || 0)) } : p);
  const odCheio = (h, p) => temOd(h, p.u) && p.o >= h.od.max;
  // (lote 244) a barra do Overdrive à mão (o mestre ou o dono): v = o novo valor (0 até o máximo)
  const odPor = (h, p, v) => (temOd(h, p.u) ? { u: p.u, o: Math.max(0, Math.min(h.od.max, Math.round(Number(v) || 0))) } : p);

  /* ---------- os filtros da biblioteca ---------- */
  function efeitos(h) {
    const sp = h && h.sp, out = [];
    if (sp) { if (sp.d) out.push('dano'); if (sp.cu) out.push('cura'); if (sp.c && sp.c.length) out.push('condicao'); if (sp.inv) out.push('invocacao'); if (sp.tf) out.push('transformacao'); if (sp.ex) out.push('especial'); if (sp.z) out.push('zona'); if (sp.mv) out.push('mover'); if (sp.sv) out.push('sobrevida'); if (sp.arm) out.push('armadilha'); if (sp.arr) out.push('arremesso'); if (sp.ge) out.push('golpe'); }
    return out.length ? out : ['nenhum'];
  }
  // (lote 434) a corrente em texto
  const cadTxt = k => 'pula para ' + (k.n >= 12 ? 'até 12' : 'mais ' + k.n) + (k.d > 1 ? ' (até ' + k.d + ' de distância)' : ' (ao lado)') + (k.p === 1 ? ', com 1 tier a menos' : k.p === 2 ? ', perdendo 1 tier por pulo' : '') + (k.ch ? (k.ch === 1 ? ', o primeiro' : ', os ' + k.ch + ' primeiros') + ' com o dano cheio' : '') + (k.pa ? ', até alguém se esquivar' : '');
  // um resumo curto do que ela faz (para a lista e a prévia)
  /* (lote 533) o que falta (ou parece errado) numa habilidade → [[passo do criador, a frase]]. Serve ao criador (o que fica
     amarelo) e à lista "O que falta" do mestre. Só o que atrapalha o jogo: o que é opcional não entra. */
  function faltas(h) {
    const o = [], sp = h.sp || {}, t = String(h.desc || ''), nada = !sp.d && !sp.cu && !(sp.c || []).length && !sp.mv && !sp.z && !sp.inv && !sp.il && !sp.ex && !sp.tf && !sp.sv && !sp.arm && !sp.arr && !sp.ge && !sp.lp && !(sp.tira || []).length, area = sp.m === 'volta' || !!sp.f;
    if (!String(h.nome || '').trim()) o.push(['nome', 'Falta o nome']);
    if (h.rasc) o.push(['nome', 'Ainda é um rascunho']);
    if ((h.cat === 'classe' || h.cat === 'raca') && !h.vin && !h.cj) o.push(['dono', 'Falta dizer de quem é']);
    if (!t.trim() && nada && !h.ct && !h.cj && !h.nt) o.push(['faz', 'Falta dizer o que ela faz']);
    if (sp.d && !h.td) o.push(['faz', 'O dano não tem tipo (Força, Canalização ou Híbrida)']);
    if (!sp.d && !sp.inv && !sp.arm && !sp.ge && !sp.tf && !sp.z && /\b(causa|causando|d[áa]|leva|sofre)\b[^.]{0,30}\bdano\b/i.test(t) && !/(reduz|aumenta|menos|diminui|absorve|imune|metade|protege)[^.]{0,40}dano/i.test(t)) o.push(['faz', 'O texto fala em dano, mas o dano não está marcado']);
    if (sp.d && sp.m === 'si' && !area && !sp.ge) o.push(['onde', 'O dano está caindo em quem usa']);
    if (sp.d && area && sp.q === 'a') o.push(['onde', 'O dano da área está nos aliados']);
    if (sp.cu && !sp.d && area && sp.q === 'i') o.push(['onde', 'A cura da área está nos inimigos']);
    return o;
  }
  function resumo(h, g, od) {
    const e = efetiva(h, g || 0, od), sp = e.sp, p = [];
    if (h.nt) p.push('Notas: ' + h.nt.map(k => NOTA_NOME[k]).join(', '));      // (lote 505)
    if (e.custo) p.push(e.custo.v || e.custo.mais ? custoTxt(e.custo) : e.custo.b);
    if (h.kv) p.push('Forma: ' + { reta: 'reta', curva: 'curva', circulo: 'círculo', zigue: 'ziguezague' }[h.kv]);
    if (h.man > 0 && e.custo) p.push('mantém: ' + h.man + ' de ' + e.custo.b + ' por turno');   // (lote 241)
    if (sp) {
      if (sp.arr) p.push(arrTxt(sp.arr).replace(/^a/, 'A')); if (sp.ge) p.push(golpeTxt(sp.ge).replace(/^g/, 'G'));
      if (sp.arm) p.push('Armadilha: ' + armTxt(sp.arm));
      const mira = (MIRAS.find(x => x[0] === sp.m) || [])[1] || '';
      p.push((sp.tg ? { c: 'O cenário', d: 'Personagem ou cenário', l: 'Qualquer ponto' }[sp.tg] : mira) + (sp.al ? ' (até ' + sp.al + ')' : ''));
      if (sp.f || sp.m === 'volta') p.push(((FORMAS.find(x => x[0] === sp.f) || [])[1] || 'Círculo') + ' de ' + sp.r + ' · ' + ((QUEM.find(x => x[0] === sp.q) || [])[1] || '').toLowerCase() + (sp.mx ? ' (até ' + sp.mx + ')' : ''));
      if (sp.dd) p.push('1d' + sp.dd.d + ': ' + sp.dd.n + ' ou mais');
      if (sp.d) p.push('Dano tier ' + ROM[sp.d]);
      if (sp.cad) p.push(cadTxt(sp.cad));
      if (sp.cu) p.push('Cura tier ' + ROM[sp.cu]);
      if (sp.sv) p.push('Sobrevida ' + (sp.sv.k === 'p' ? sp.sv.v + '%' : sp.sv.v));
      for (const c of sp.c || []) p.push(((CONDS.find(k => k[0] === c[0]) || [])[1] || c[0]) + (c[5] > 1 ? ' ×' + c[5] : '') + (c[1] ? ' ' + c[1] + 't' : '') + (c[2] ? ' (teste ' + ((TESTES.find(k => k[0] === c[2]) || [])[1] || c[2]) + ')' : '') + (c[3] === 's' ? ' em você' : ''));
      if (sp.mv) p.push(((MOVER.find(k => k[0] === sp.mv.k) || [])[1] || '') + ' ' + sp.mv.d);
      if (sp.z) p.push('Zona: ' + ((ZONAS.find(k => k[0] === sp.z.fx) || [])[1] || sp.z.fx) + ' ' + sp.z.t + 't' + (sp.z.r ? ', raio ' + sp.z.r : '') + (sp.z.cr ? ', ' + { cresce: 'cresce até ', diminui: 'diminui até ', pulsa: 'pulsa até ' }[sp.z.cr.k] + sp.z.cr.ate : ''));      // (lote 331)
      if (sp.inv) p.push(sp.inv.clone ? sp.inv.n + ' cópia(s) ' + sp.inv.t + 't' : sp.inv.n + '× ' + sp.inv.nome + ' ' + sp.inv.t + 't' + (sp.inv.acoes ? ' · ' + sp.inv.acoes.length + (sp.inv.acoes.length === 1 ? ' ação' : ' ações') : ''));
    }
    return p.filter(Boolean).join(' · ');
  }

  /* (lote 243) A recarga, nas Cenas. O que já foi gasto mora no estado da ficha: estado.hrc[id] = { n (usos), cb (o combate),
     r (a rodada do último uso), dia (a chave do dia do mundo) }. ctx = { cb: o combate de agora (null fora dele), r: a rodada,
     dia: a chave do dia de hoje (null sem calendário) }. */
  const recDe = (estado, id) => (estado && ehObj(estado.hrc) && ehObj(estado.hrc[id]) ? estado.hrc[id] : {});
  function recLivre(h, rc, ctx) {
    const r = h && h.rec; rc = rc || {}; ctx = ctx || {};
    if (!r) return { ok: true, falta: '' };
    const n = Math.max(0, Math.round(Number(rc.n) || 0)), vz = x => x + (x === 1 ? ' vez' : ' vezes');
    if (r.k === 'combate') { const u = rc.cb === (ctx.cb || null) ? n : 0; return { ok: u < r.n, falta: u < r.n ? '' : 'Já usou ' + vz(u) + ' neste combate. Volta no próximo.' }; }
    if (r.k === 'descanso') return { ok: n < r.n, falta: n < r.n ? '' : 'Já usou ' + vz(n) + '. Volta no descanso ' + (r.d === 'curto' ? 'curto ou longo' : 'longo') + '.' };
    if (r.k === 'dia') { const u = (rc.dia || null) === (ctx.dia || null) ? n : 0; return { ok: u < r.n, falta: u < r.n ? '' : 'Já usou ' + vz(u) + ' hoje. Volta amanhã (no mundo).' }; }
    if (r.k === 'turnos') {
      if (!ctx.cb || rc.cb !== ctx.cb || rc.r == null) return { ok: true, falta: '' };
      const falta = r.n - ((Number(ctx.r) || 1) - Number(rc.r));
      return { ok: falta <= 0, falta: falta <= 0 ? '' : 'Espere ' + falta + (falta === 1 ? ' turno.' : ' turnos.') };
    }
    return { ok: true, falta: '' };
  }
  function recUsar(h, rc, ctx) {
    const r = h && h.rec; rc = rc || {}; ctx = ctx || {};
    if (!r) return null;
    const n = Math.max(0, Math.round(Number(rc.n) || 0));
    if (r.k === 'combate') return { n: (rc.cb === (ctx.cb || null) ? n : 0) + 1, cb: ctx.cb || null };
    if (r.k === 'descanso') return { n: n + 1 };
    if (r.k === 'dia') return { n: ((rc.dia || null) === (ctx.dia || null) ? n : 0) + 1, dia: ctx.dia || null };
    if (r.k === 'turnos') return { cb: ctx.cb || null, r: Number(ctx.r) || 1 };
    return null;
  }
  // o descanso devolve: → o novo (null = apagar) ou undefined (não mexe)
  function recDescanso(h, rc, tipo) {
    const r = h && h.rec; if (!r || !rc) return undefined;
    if (r.k === 'descanso' && (r.d === 'curto' || tipo === 'longo')) return null;
    if (tipo === 'longo' && (r.k === 'combate' || r.k === 'turnos' || (r.k === 'dia' && !rc.dia))) return null;
    return undefined;
  }
  // o pré-requisito: a ficha tem uma habilidade com esse nome (que não esteja Inativa)
  const semAc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const reqOk = (h, lista) => !h || !h.req || (Array.isArray(lista) && lista.some(x => x && x.id !== h.id && x.tipo !== 'Inativo' && semAc(x.nome) === semAc(h.req)));
  // o combo: o alvo tem a condição (ids das condições dele) ou o elemento (o dele, ou de uma condição)
  const comboAtivo = (h, conds, els) => !!(h && h.combo && ((h.combo.c && Array.isArray(conds) && conds.includes(h.combo.c)) || (h.combo.el && Array.isArray(els) && els.includes(h.combo.el))));
  const textoCombo = h => {
    if (!h || !h.combo) return '';
    const c = h.combo.c ? (CONDS.find(x => x[0] === h.combo.c) || [, h.combo.c])[1] : '', el = h.combo.el || '';
    return 'Combo (' + [c, el].filter(Boolean).join(' ou ') + '): +' + (h.combo.t || 1) + ' tier' + (h.combo.txt ? ' — ' + h.combo.txt : '');
  };

  /* (lote 246) As animações no mapa, para o mestre escolher em cada habilidade: [chave, nome, grupo]. Sem escolha, a
     automática (animAuto): cura → brilho; área → explosão; só em si → aura; o resto → o tiro de pixel. */
  const ANIMS = Object.freeze([
    ['tiro', 'Tiro de pixel', 'Projéteis'], ['flecha', 'Flecha', 'Projéteis'], ['faca', 'Faca girando', 'Projéteis'], ['bola', 'Bola de energia', 'Projéteis'], ['pedra', 'Pedra em arco', 'Projéteis'], ['raio', 'Raio', 'Projéteis'],
    ['lanca', 'Lança de luz', 'Projéteis'], ['corrente', 'Correntes', 'Projéteis'], ['caveira', 'Crânio espectral', 'Projéteis'], ['feixe', 'Feixe de energia', 'Projéteis'], ['agulhas', 'Rajada de agulhas', 'Projéteis'],      // (lote 426)
    ['corte', 'Corte', 'Corpo a corpo'], ['estocada', 'Estocada', 'Corpo a corpo'], ['impacto', 'Impacto (treme)', 'Corpo a corpo'], ['garra', 'Garras', 'Corpo a corpo'],
    ['garrasom', 'Garra de sombra', 'Corpo a corpo'], ['mordida', 'Mordida', 'Corpo a corpo'], ['cortex', 'Corte em X', 'Corpo a corpo'], ['milcortes', 'Mil cortes', 'Corpo a corpo'], ['punho', 'Punho gigante', 'Corpo a corpo'],
    ['explosao', 'Explosão', 'Área'], ['onda', 'Onda de choque', 'Área'], ['chuva', 'Chuva de meteoros', 'Área'], ['nevoa', 'Névoa', 'Área'], ['raioceu', 'Raio do céu', 'Área'], ['ondas', 'Ondas sonoras', 'Área'],
    ['espadas', 'Chuva de espadas', 'Área'], ['pilar', 'Pilar de energia', 'Área'], ['brotar', 'Espinhos do chão', 'Área'], ['erguer', 'Chão que se abre', 'Área'], ['queda', 'Queda do céu', 'Área'], ['tornado', 'Tornado', 'Área'], ['implosao', 'Implosão', 'Área'], ['florada', 'Explosão de pétalas', 'Área'],
    ['bmbinferno', 'Explosão infernal', 'Explosões no chão'], ['bmbestalo', 'Estalo de dedos', 'Explosões no chão'], ['bmbmeteoro', 'Meteoro', 'Explosões no chão'], ['bmbgeiser', 'Gêiser de lava', 'Explosões no chão'], ['bmbpilar', 'Pilar de fogo', 'Explosões no chão'], ['bmbaneis', 'Anéis de fogo', 'Explosões no chão'], ['bmbcruz', 'Explosão em cruz', 'Explosões no chão'], ['bmbespiral', 'Espiral de fogo', 'Explosões no chão'], ['bmbflor', 'Flor de fogo', 'Explosões no chão'], ['bmbsol', 'Pequeno sol', 'Explosões no chão'], ['bmbchao', 'Chão em brasa', 'Explosões no chão'], ['bmbterra', 'Estouro de terra', 'Explosões no chão'], ['bmbazul', 'Explosão de fogo azul', 'Explosões no chão'], ['bmbnegra', 'Explosão de chama negra', 'Explosões no chão'], ['bmbalma', 'Explosão espectral', 'Explosões no chão'], ['bmbcristal', 'Estouro de cristal', 'Explosões no chão'], ['bmbareia', 'Explosão de areia', 'Explosões no chão'], ['bmbfolhas', 'Explosão de folhas', 'Explosões no chão'],      // (lote 594) sem bomba: o chão estoura
    ['bmbpolvora', 'Bomba de pólvora', 'Explosões e bombas'], ['bmbgranada', 'Granada de estilhaços', 'Explosões e bombas'], ['bmbmina', 'Mina enterrada', 'Explosões e bombas'], ['bmbcadeia', 'Explosão em cadeia', 'Explosões e bombas'], ['bmbbombard', 'Bombardeio', 'Explosões e bombas'], ['bmbgrande', 'Cogumelo de fogo', 'Explosões e bombas'], ['bmbfogo', 'Bomba incendiária', 'Explosões e bombas'], ['bmbfumaca', 'Bomba de fumaça', 'Explosões e bombas'], ['bmbgas', 'Bomba de gás', 'Explosões e bombas'], ['bmbluz', 'Bomba de luz', 'Explosões e bombas'], ['bmbgelo', 'Bomba de gelo', 'Explosões e bombas'], ['bmbraio', 'Bomba de raios', 'Explosões e bombas'], ['bmbagua', 'Bomba d\u2019água', 'Explosões e bombas'], ['bmbsom', 'Bomba de som', 'Explosões e bombas'], ['bmbiroma', 'Núcleo de Iroma', 'Explosões e bombas'], ['bmbarcana', 'Bomba arcana', 'Explosões e bombas'], ['bmbvazio', 'Bomba do vazio', 'Explosões e bombas'], ['bmbsangue', 'Bomba de sangue', 'Explosões e bombas'], ['bmbsagrada', 'Bomba sagrada', 'Explosões e bombas'], ['bmbfogos', 'Fogos de artifício', 'Explosões e bombas'],      // (lote 500) as da aba Explosões das Cenas (06h)
    ['cura', 'Brilho de cura', 'Cura e buffs'], ['escudo', 'Escudo', 'Cura e buffs'], ['aura', 'Aura', 'Cura e buffs'], ['selo', 'Selo mágico', 'Cura e buffs'], ['asas', 'Asas se abrem', 'Cura e buffs'],
  ]);
  function animAuto(h) {
    const sp = h && h.sp; if (!sp) return 'aura';
    if (sp.cu && !sp.d) return 'cura';
    if (sp.m === 'volta' || sp.f) return 'explosao';
    if (sp.m === 'si') return 'aura';
    return 'tiro';
  }
  /* (lote 299) O toque no mundo: a marca que a habilidade deixa no chão e o que ela faz em volta (as Cenas, 10i3-marcas.js).
     '' = automático pelo elemento; 'nada' = não mexe no mapa. */
  const TOQUES = Object.freeze([
    ['queimado', 'Chão queimado', 'queima árvores e móveis, clareia'], ['raio', 'Chão rachado', 'racha árvores, corre pela água'], ['gelo', 'Gelo', 'congela a água em volta (4 rodadas)'],
    ['poca', 'Poça', 'apaga o fogo (3 rodadas)'], ['raizes', 'Raízes e mato', 'fica no chão'], ['vento', 'Folhas e poeira', 'apaga o fogo, derruba objetos leves'],
    ['luz', 'Chão brilhando', 'clareia e revela o escondido (2 rodadas)'], ['sombra', 'Sombra', 'mancha escura (3 rodadas)'], ['psi', 'Névoa rosa', '2 rodadas'],
    ['cratera', 'Cratera', 'quebra portas, muros e cercas'], ['sangue', 'Sangue', 'fica no chão'],
    // (lote 434) para as que não têm elemento
    ['corte', 'Cortes no chão', 'fica no chão'], ['explosao', 'Explosão', 'fuligem, fica no chão'], ['fios', 'Fios', 'linhas esticadas (4 rodadas)'], ['esporos', 'Esporos', 'cogumelos e pó (3 rodadas)'], ['ossos', 'Ossos', 'fica no chão'],
    ['engrenagem', 'Engrenagens e óleo', 'fica no chão'], ['circulo', 'Círculo mágico', 'na cor da magia (2 rodadas)'], ['erguido', 'Chão aberto', 'placas levantadas e rachaduras, fica'], ['tempo', 'Areia do tempo', 'um relógio no chão (3 rodadas)'],
  ]);
  const TOQUE_DO_EL = { FOGO: 'queimado', TROVAO: 'raio', GELO: 'gelo', AGUA: 'poca', PLANTA: 'raizes', VENTO: 'vento', LUZ: 'luz', SOMBRAS: 'sombra', PSI: 'psi', PEDRA: 'cratera' };
  /* (lote 434) sem elemento, a marca vem do que a habilidade é: o tempo, a animação escolhida, o que ela invoca, o tipo de dano */
  const EX_TEMPO = new Set(ESPECIAIS.filter(x => x[2] === 'Tempo').map(x => x[0]));
  const TOQUE_DA_AN = { corte: 'corte', estocada: 'corte', garra: 'corte', cortex: 'corte', milcortes: 'corte', garrasom: 'corte', espadas: 'corte', faca: 'corte', agulhas: 'fios', explosao: 'explosao', bola: 'explosao', chuva: 'explosao', impacto: 'cratera', punho: 'cratera', onda: 'cratera', pedra: 'cratera', brotar: 'cratera', erguer: 'erguido', queda: 'cratera', caveira: 'ossos', mordida: 'ossos', florada: 'esporos', nevoa: 'esporos', selo: 'circulo', pilar: 'circulo', feixe: 'circulo', lanca: 'circulo', raio: 'raio', raioceu: 'raio', tornado: 'vento' };
  function toqueAuto(h) {
    if (!h) return ''; if (TOQUE_DO_EL[h.el]) return TOQUE_DO_EL[h.el];
    const sp = h.sp; if (!sp) return '';
    if (sp.arm && !sp.d) return '';
    if (sp.arr || sp.ge) return '';      // (o arremesso marca o chão sozinho)
    const area = !!sp.f || sp.m === 'volta', bate = !!sp.d || (sp.c || []).some(c => c[3] === 'a') || (sp.mv && sp.mv.k !== 'salta' && sp.mv.k !== 'troca');
    if (sp.ex && EX_TEMPO.has(sp.ex.k)) return 'tempo';
    if (h.an && bate && TOQUE_DA_AN[h.an]) return TOQUE_DA_AN[h.an];
    if (sp.inv && !sp.inv.clone) return { lascas: 'fios', serragem: 'fios', oleo: 'engrenagem', pecas: 'engrenagem', vapor: 'engrenagem', po: 'ossos', seiva: 'raizes', folhas: 'raizes', gosma: 'esporos', cogumelo: 'esporos', sgelo: 'gelo', sfogo: 'queimado', fumaca: 'sombra' }[sp.inv.res] || 'circulo';
    if ((sp.ex && sp.ex.k === 'portal') || (sp.cu && area)) return 'circulo';
    if (!sp.d) return '';
    if (area) return h.td === 'forca' ? 'cratera' : h.td === 'canal' ? 'circulo' : 'explosao';
    return h.td === 'canal' ? 'circulo' : h.td ? 'corte' : '';
  }
  /* (lote 340) Buscar, favoritar e filtrar as habilidades — o mesmo nas Cenas (o painel do token), na Oficina e na ficha.
     Os favoritos são de cada pessoa: ficam neste navegador (tinycats:habFav), pela habilidade da biblioteca (h.m) ou pelo id.
     A lista que filtra marca cada item com hfAttrs(h); a barra é filtroHTML(f); hfLigar(caixa, f) liga os toques;
     hfAplicar(caixa, f) esconde o que não passa. f = { q, tp, el, g, o, fav } (tudo vazio: mostra todas). */
  const HF_CHAVE = 'tinycats:habFav';
  const hfNorm = v => String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const hfEsc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function hfFavs() { try { const v = JSON.parse(root.localStorage.getItem(HF_CHAVE) || '[]'); return new Set(Array.isArray(v) ? v.map(String) : []); } catch (e) { return new Set(); } }
  const hfChave = h => String((h && (h.m || h.hid || h.id)) || '').replace(/^(ed|od):/, '');
  function hfAlternar(k) {
    const s = hfFavs(); k = String(k || ''); if (!k) return false;
    if (s.has(k)) s.delete(k); else s.add(k);
    try { root.localStorage.setItem(HF_CHAVE, JSON.stringify([...s].slice(-600))); } catch (e) { /* sem espaço */ }
    return s.has(k);
  }
  const HF_TIPOS = Object.freeze([['Ativo', 'Ativa'], ['Reativo', 'Reação'], ['Passivo', 'Passiva']]);
  const HF_ORIGENS = Object.freeze([['classe', 'Classe'], ['raca', 'Raça'], ['especial', 'Especial'], ['arvore', 'Árvore']]);
  const grupoDoEspecial = k => { const x = ESPECIAIS.find(e => e[0] === k); return x ? x[2] : ''; };
  const HF_GRUPOS = () => [...new Set(ESPECIAIS.map(e => e[2]))];
  const nomeEl = k => { const R = root.TC && root.TC.rules; return (R && R.ELEM_INFO && R.ELEM_INFO[k] && R.ELEM_INFO[k].nome) || k; };
  /* os dados de uma habilidade para o filtro (h: a do editor, ou o item do painel das Cenas, que traz tipo/cat/exk) */
  function hfDados(h) {
    const exk = (h && (h.exk || (h.sp && h.sp.ex && h.sp.ex.k))) || '';
    const tipo = h && h.tipo ? ({ Ativa: 'Ativo', 'Reação': 'Reativo', Passiva: 'Passivo' }[h.tipo] || h.tipo) : 'Ativo';
    const o = h && h.cat ? h.cat : (h && h.arv ? 'arvore' : (h && h.ed === false ? 'arvore' : 'especial'));
    return { k: hfChave(h), n: hfNorm([h && h.nome, h && h.desc, h && h.vin].filter(Boolean).join(' ')), tp: tipo, el: (h && h.el) || '', g: grupoDoEspecial(exk), o };
  }
  function hfAttrs(h) {
    const d = hfDados(h);
    return `data-hf="1" data-hfk="${hfEsc(d.k)}" data-hfn="${hfEsc(d.n)}" data-hftp="${hfEsc(d.tp)}" data-hfel="${hfEsc(d.el)}" data-hfg="${hfEsc(d.g)}" data-hfo="${hfEsc(d.o)}"`;
  }
  function hfPassa(d, f, favs) {
    if (!f) return true;
    if (f.fav && !favs.has(d.k)) return false;
    if (f.tp && d.tp !== f.tp) return false;
    if (f.el && d.el !== f.el) return false;
    if (f.g && d.g !== f.g) return false;
    if (f.o && d.o !== f.o) return false;
    if (f.q) { const pal = hfNorm(f.q).split(/\s+/).filter(Boolean); if (!pal.every(p => d.n.includes(p))) return false; }
    return true;
  }
  /* a estrela de favorito (um span, para caber dentro do botão da habilidade nas Cenas) */
  function hfEstrela(h) {
    const k = hfChave(h), on = hfFavs().has(k);
    return `<span class="hf-star${on ? ' on' : ''}" role="button" tabindex="0" data-hfav="${hfEsc(k)}" aria-pressed="${on}" aria-label="${on ? 'Tirar dos favoritos' : 'Pôr nos favoritos'}" title="${on ? 'Favorita (clique para tirar)' : 'Favoritar'}">${on ? '★' : '☆'}</span>`;
  }
  const hfOpts = (L, v, todos) => `<option value="">${todos}</option>` + L.map(([k, n]) => `<option value="${hfEsc(k)}"${k === v ? ' selected' : ''}>${hfEsc(n)}</option>`).join('');
  /* a barra: a busca, "só favoritas" e os quatro filtros. o.compacto: os filtros atrás do botão "Filtros" (no painel das Cenas) */
  function filtroHTML(f, o) {
    f = f || {}; o = o || {};
    const ativos = ['tp', 'el', 'g', 'o'].filter(k => f[k]).length;
    const sel = (k, L, todos) => `<select class="hf-sel" data-hfs="${k}" aria-label="${hfEsc(todos)}">${hfOpts(L, f[k] || '', todos)}</select>`;
    const filtros = sel('tp', HF_TIPOS, 'Tipo: todos') + sel('el', ELEMS.map(k => [k, nomeEl(k)]), 'Elemento: todos') + sel('g', HF_GRUPOS().map(g => [g, g]), 'Efeito especial: todos') + sel('o', HF_ORIGENS, 'Origem: todas');
    return `<div class="hf-barra${o.compacto ? ' compacto' : ''}" data-hfbarra>
      <div class="hf-l1"><input type="search" class="hf-q" data-hfq="1" placeholder="Procurar habilidade" value="${hfEsc(f.q || '')}" autocomplete="off" aria-label="Procurar habilidade">
        <button type="button" class="hf-bt hf-fav${f.fav ? ' on' : ''}" data-hfsofav="1" aria-pressed="${!!f.fav}" title="Mostrar só as favoritas">★</button>
        ${o.compacto ? `<button type="button" class="hf-bt hf-mais${f.aberto ? ' on' : ''}" data-hfmais="1" aria-expanded="${!!f.aberto}" title="Filtrar por tipo, elemento, efeito e origem">Filtros${ativos ? ' (' + ativos + ')' : ''}</button>` : ''}
        ${ativos || f.q || f.fav ? '<button type="button" class="hf-bt hf-limpa" data-hflimpa="1" title="Tirar a busca e os filtros">Limpar</button>' : ''}</div>
      <div class="hf-l2"${o.compacto && !f.aberto ? ' hidden' : ''}>${filtros}</div>
      <p class="hf-nada" data-hfnada hidden>Nenhuma habilidade com essa busca.</p></div>`;
  }
  function hfAplicar(caixa, f) {
    if (!caixa) return 0;
    const favs = hfFavs(), ativo = !!(f && (f.q || f.tp || f.el || f.g || f.o || f.fav)); let n = 0, tot = 0;
    caixa.classList.toggle('hf-ativo', ativo);
    for (const it of caixa.querySelectorAll('[data-hf]')) {
      const d = { k: it.dataset.hfk || '', n: it.dataset.hfn || '', tp: it.dataset.hftp || '', el: it.dataset.hfel || '', g: it.dataset.hfg || '', o: it.dataset.hfo || '' };
      // (data-hffora: fora da aba de agora, como a classe no painel das Cenas — só aparece buscando ou filtrando)
      const ok = hfPassa(d, f, favs) && (ativo || !it.dataset.hffora); it.hidden = !ok; it.classList.toggle('hf-esc', !ok); tot++; if (ok) n++;
      const st = it.querySelector('[data-hfav]'); if (st) { const on = favs.has(st.dataset.hfav); st.classList.toggle('on', on); st.textContent = on ? '★' : '☆'; st.setAttribute('aria-pressed', String(on)); }
    }
    const nada = caixa.querySelector('[data-hfnada]'); if (nada) nada.hidden = !(tot && !n);
    return n;
  }
  /* liga os toques da barra e das estrelas de uma caixa (uma vez por caixa). aoMudar(f): quando o filtro muda (para guardar). */
  function hfLigar(caixa, f, aoMudar) {
    if (!caixa) return;
    caixa.__hf = f;
    if (caixa.__hfLigado) { hfAplicar(caixa, f); return; }
    caixa.__hfLigado = true;
    const F = () => caixa.__hf, mudou = (redesenhaBarra) => {
      hfAplicar(caixa, F());
      if (redesenhaBarra) { const b = caixa.querySelector('[data-hfbarra]'); if (b) { const q = b.querySelector('[data-hfq]'), foco = q && q === caixa.ownerDocument.activeElement; b.outerHTML = filtroHTML(F(), { compacto: b.classList.contains('compacto') }); if (foco) { const q2 = caixa.querySelector('[data-hfq]'); if (q2) { q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } } } }
      if (aoMudar) aoMudar(F());
    };
    caixa.addEventListener('input', e => { const q = e.target.closest && e.target.closest('[data-hfq]'); if (!q) return; F().q = q.value; mudou(false); const b = caixa.querySelector('[data-hflimpa]'); if (!b && q.value) mudou(true); });
    caixa.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-hfs]'); if (!s) return; F()[s.dataset.hfs] = s.value; mudou(true); });
    const toque = e => {
      const st = e.target.closest && e.target.closest('[data-hfav]');
      if (st) { e.preventDefault(); e.stopPropagation(); hfAlternar(st.dataset.hfav); mudou(false); return true; }
      const b = e.target.closest && e.target.closest('[data-hfsofav],[data-hfmais],[data-hflimpa]'); if (!b || !caixa.contains(b)) return false;
      e.preventDefault(); e.stopPropagation();
      if (b.dataset.hfsofav) F().fav = !F().fav;
      else if (b.dataset.hfmais) F().aberto = !F().aberto;
      else { const ab = F().aberto; for (const k of ['q', 'tp', 'el', 'g', 'o']) F()[k] = ''; F().fav = false; F().aberto = ab; }
      mudou(true); return true;
    };
    caixa.addEventListener('click', toque, true);
    caixa.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-hfav]')) toque(e); }, true);
    hfAplicar(caixa, f);
  }
  const API = { faltas, GOLPES, TEMAS_DOM, golpeDe, golpeTxt, cadTxt, CHEGADAS, ARREMESSOS, arrTxt, ARMADILHAS, LIM_ACOES, normAcoes, tipoAcao, armTxt, valorAtr, herdados, ATR5, ATRI, ATK_TIPOS, svTxt, invAtrTxt, ESPECIAIS, SEM_TURNOS, normCusto, custoTxt, TOQUES, toqueAuto, RECARGAS, GATILHOS, REGUA, normRegua, danoPrevisto, semaforo, ICONES, ICONE_NOME, iconeSvg, MODELOS, descAuto, textoRecarga, ANIMS, animAuto, recDe, recLivre, recUsar, recDescanso, reqOk, comboAtivo, textoCombo, ELEMS, TDS, COR_PROIBIDA, GRAUS, TIPOS, CATS, MIRAS, FORMAS, QUEM, MOVER, TESTES, ROM, LIM, EFEITOS, CONDS, ZONAS,
    norm, normOdSp, spDoOd, hfFavs, hfAlternar, hfChave, hfDados, hfAttrs, hfPassa, hfEstrela, filtroHTML, hfAplicar, hfLigar, grupoDoEspecial, HF_TIPOS, HF_ORIGENS, HF_GRUPOS, lista, molde, normBib, copia, prog, grauDe, proximo, temOd, somaMais, efetiva, usar, bonus, descanso, odCheio, odPor, NG, normConds, efeitos, resumo };
  (root.TC || (root.TC = {})).habilidades = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
