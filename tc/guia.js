/* Tiny Cats · o guia de cada aba (lote 16).
   O "?" da barra de cima abre o guia da aba aberta: os assuntos dela, cada um com um texto curto e, quando dá,
   "Mostrar onde fica" — a casca pede ao sistema que destaque o lugar (ver TC.ponte, "guia.mostrar"). Quem mestra a aba
   vê o guia do mestre; quem joga, o do jogador (sem mesa, cada um é o mestre de tudo).
   Cada assunto: { t: o título, txt: o texto, onde?: { sel: o lugar (seletor CSS, dentro do sistema), sub?: a parte do
   sistema em que ele fica (nas Fichas, a aba da ficha), nada?: o que dizer quando o lugar não está à vista } }.
   Só texto: nada aqui muda nada. */
(() => {
  'use strict';
  const fichaNada = 'Abra uma ficha primeiro (clique num personagem do elenco).';
  const G = {
    fichas: {
      mestre: [
        { t: 'O elenco e os grupos', txt: 'À esquerda, os personagens por grupo. Na mesa, três abas: Ativos (na aventura), Inativos (fora desta sessão) e Toldo (guardados longe da aventura, fora do “Puxar o grupo” e das listas das Cenas). Arraste pela alça ⠿ para mudar a ordem ou trocar de grupo; solte numa aba para mudar a ficha de lugar, ou use “Vários” para mover várias de uma vez (sempre com Desfazer). A pata ao lado do dono esconde os pets.', onde: { sel: '#lista' } },
        { t: 'Jogando e Editar', txt: 'A ficha abre em Jogando: as barras, a de XP (digite +5 para somar), os números (um clique rola; o “base” embaixo rola sem o equipamento) e o que vale agora. Editar, no alto da ficha, traz o cadastro. + Pet, Duplicar e Excluir ficam no “⋯”; Tabelas base, Importar e Apagar dados, no “⋯” do alto. A Corrupção fica no fim da ficha, recolhida.', onde: { sel: '.fmodos', nada: fichaNada } },
        { t: 'O resumo de cima', txt: 'Fica fixo enquanto você troca de aba: o nome, as barras (digite −8 para tirar, +25% para pôr um quarto do máximo), os atributos e as defesas, os lapros, a caixinha do grupo, os ferimentos, a Sanidade e o Conforto. Os selos levam à parte da ficha em que cada coisa fica.', onde: { sel: '#resumo', nada: fichaNada } },
        { t: 'As abas da ficha', txt: 'Atributos · Bolsas e itens · Social · Skills · Notas (e Tropas, nas fichas com tropa). A ficha lembra a aba em que você estava, também ao trocar de personagem.', onde: { sel: '#ficha .abasficha', nada: fichaNada } },
        { t: 'Sem internet', txt: 'O que você muda sem internet fica esperando e sobe quando ela volta, mesmo se a página fechar antes (fica guardado neste navegador). O que a mesa não aceita, como algo grande demais, avisa e volta ao que estava salvo.' },
        { t: 'Duas pessoas na mesma ficha', txt: 'Você e o jogador podem mexer na mesma ficha ao mesmo tempo (ele nas notas, você no nível ou nos itens): as duas mudanças ficam. O Desfazer volta só o que você mudou.' },
        { t: 'A caixinha do grupo', txt: 'Na aba Bolsas e itens: os lapros que o grupo guarda junto. Põe e pega com os lapros da ficha (a conta aparece antes), e você também lança um achado ou uma despesa sem ficha. O extrato diz quem fez o quê.', onde: { sel: '#painelCaixa', sub: 'bolsas', nada: fichaNada } },
        { t: 'Skills e skills únicas', txt: 'Na aba Skills, uma linha para cada coisa aprendida na árvore (toque para ler o texto inteiro). As skills únicas — só daquele personagem, já aprendidas — você cria na Árvore (modo Jogador, no personagem). As habilidades escritas à mão viram skills únicas em “Passar para skills únicas…”.', onde: { sel: '#painelSkills', sub: 'skills', nada: fichaNada } },
        { t: 'O aniversário', txt: 'Em Atributos, no “Quem é”: o dia e o mês no calendário do mundo (o ano é opcional, para a idade). No dia, o resumo avisa, e o Jornal sugere a nota no rascunho — só sai se você publicar.', onde: { sel: '#anivBox', sub: 'atributos', nada: fichaNada } },
        { t: 'Quem vê e quem controla', txt: 'O olho no elenco abre ou esconde a ficha dos jogadores. Em “Quem é”, o dono diz qual jogador controla a ficha; “Personagem ativo” é o mesmo dos dois blocos do elenco (na cena, “Puxar o grupo” traz marcados os ativos).', onde: { sel: '#f_dono', sub: 'atributos', nada: 'Isso só existe numa mesa, com uma ficha aberta.' } },
        { t: 'Estaque, missões e notas', txt: 'Na aba Notas. O Estaque pode ficar escondido do jogador, ficha por ficha (a marca no próprio Estaque).', onde: { sel: '#abafichac-notas', sub: 'notas', nada: fichaNada } },
        // (lote 34)
        { t: 'As barras da raça e da classe', txt: 'A raça, a classe e a linhagem trazem a barra delas (o Calor da Forja, a Ira, a Fome…) como barra comum, logo depois do HP e do SP — com a faixa e o começo definidos na árvore, na Oficina. Os nós que somam ao início (“+1 de Calor inicial”) já entram; o início não passa de 10.', onde: { sel: '#ficha .res', sub: 'atributos', nada: fichaNada } },
        // (lote 37)
        { t: 'Os pontos de atributo', txt: 'Nas Tabelas base (no “⋯” do alto), aba Níveis e pontos: “Inicial”, “Por level” e “Level máximo” refazem a tabela de uma vez (mudar só o máximo corta ou estende, sem perder o que foi mudado à mão; quem está acima do máximo baixa junto, depois de você confirmar). As fichas por tier acompanham sozinhas; as de distribuição livre que passarem do total novo aparecem numa janela: “Tirar na proporção” tira de cada atributo na mesma proporção, e dá para desfazer.', onde: { sel: '#btnCfg', nada: fichaNada } },
        { t: 'A corrupção', txt: 'No painel lilás em cima da ficha (só você vê): Vampírica, Licantropa ou Demoníaca. As duas primeiras crescem com os pontos gastos na árvore que você escolher, em cinco estágios (os cortes ficam nas Tabelas base); − e + ajustam; a demoníaca é à mão. Só o dono do personagem e você veem o efeito — na ficha, no retrato e na aura do token.', onde: { sel: '#corrBarra', nada: fichaNada } },
        // (lote 40)
        { t: 'As tropas', txt: '“+ Tropas”, no fim das abas da ficha, dá uma tropa ao personagem: a guarda pessoal dele, numa aba nova, uma carta por unidade. Você muda os números (“Números…”, a veterania na própria carta, a moral e os mantimentos), põe e tira unidades e registra as batalhas — as baixas e as promoções vão para o diário da tropa. O dono escolhe o nome, a raça e a classe (das árvores), o brasão, os equipamentos e os suprimentos (das listas das Tabelas base) e os soldados com nome de cada unidade. Os outros jogadores não veem a tropa. Ligada a um exército do Mapa-múndi, é a mesma tropa nos dois lugares (o comandante pela ficha fica nas Tabelas base).', onde: { sel: '#tropasAba, [data-trcriar]', sub: 'tropas', nada: fichaNada } },
        { t: 'As perícias das tropas', txt: 'Cada unidade tem perícias de 0 a 10, da lista das Tabelas base (Investigação, Caçada, Rastreio, Emboscada, Formação, Cerco, Sobrevivência, Pontaria — renomeie, tire ou ponha outras). “Pontos…”, na carta, muda os pontos; o d20 rola 1d20 + os pontos e vai para o registro. Nas Tabelas base: “Os jogadores distribuem os pontos das perícias” deixa o dono mudar os pontos (só eles) e “A rolagem soma o bônus da veterania” soma o bônus da veterania da unidade. A veterania vai até 5: Lendária (★, +3) e Mítica (★★, +4), também no Mapa-múndi.', onde: { sel: '#tropasAba .tr-pers', sub: 'tropas', nada: fichaNada } },
        { t: 'As aptidões', txt: 'Na aba Aptidões, “+ Nova aptidão” cria o que o personagem treina (Rastreio, Escalada, Pescar…): nome, descrição, XP para subir, nível máximo e o que cada nível dá. Dê XP com +1, +5 ou escrevendo “+15 −4” e Enter. Barra cheia: “▲ Subir de nível” (e um aviso). O olho deixa a aptidão secreta. O jogador vê só o nome, a descrição e o nível. Na aba Mesa, “Aptidões dos personagens” junta as de todos.', onde: { sel: '#painelApt', sub: 'aptidoes', nada: fichaNada } },
        // (lote 89)
        { t: 'A regra dos equipamentos', txt: 'Cada item tem a faixa (F1 até o nível 5, F2 do 6 ao 10, F3 do 11 ao 20, F4 do 21 ao 30), o material (Q1 sobe até +2, Q2 até +4, Q3 até +5) e a melhoria. A armadura tem um total para repartir entre DEF F e DEF M (F1 18, F2 26, F3 40, F4 56), até 2/3 num lado; a arma pode ter dano de elemento por cima (a sugestão: até 3, 4, 7 e 10, em 1, 1, 2 e 3 elementos, em “+ barra, defesa ou elemento…”). O elemento aparece ao lado do atributo da arma e vai com a rolagem, como um selo ao lado do total. O Bloqueio é VIT/2 + o da raça, do escudo e das skills (o Embate saiu; o que somava Embate soma no Bloqueio). No “Editar” do item, o bloco Regra: “Melhorar +1” sobe a melhoria e o número principal (o Compendiânio sai à mão), e o aviso diz o número que a faixa pede, com “Usar o valor da faixa”. “Ajustar equipamentos à regra…”, no “⋯” do alto, mostra o que muda em cada ficha antes de aplicar.', onde: { sel: '#painelItens', sub: 'bolsas', nada: fichaNada } }
      ],
      jogador: [
        { t: 'As cores dos números', txt: 'Cada atributo, subatributo e defesa tem a sua cor e um desenho pequeno. Com um ou dois personagens, o elenco sai e um seletor no alto da ficha troca de personagem.' },
        { t: 'Jogando e Editar', txt: 'A ficha abre em Jogando: as barras e os números. Um clique no número rola com o equipamento; o “base”, embaixo, rola sem — quando o mestre pede o atributo base. Editar, no alto da ficha, traz o resto do cadastro.', onde: { sel: '.fmodos', nada: fichaNada } },
        { t: 'A sua ficha', txt: 'Em cima, o resumo, que fica fixo: as barras (digite −8 para tirar, +25% para pôr um quarto do máximo), os atributos, os lapros, a caixinha do grupo e o que está machucado. Os selos levam à parte da ficha em que cada coisa fica.', onde: { sel: '#resumo', nada: fichaNada } },
        { t: 'As abas da ficha', txt: 'Atributos · Bolsas e itens · Social · Skills · Notas (e Tropas, quando o personagem tem uma). A ficha lembra a aba em que você estava.', onde: { sel: '#ficha .abasficha', nada: fichaNada } },
        { t: 'Sem internet', txt: 'Pode continuar mexendo: o que você muda fica esperando e sobe quando a internet volta. Se a página fechar antes, sobe quando você abrir a mesa de novo.' },
        { t: 'Mexendo junto com o mestre', txt: 'Você e o mestre podem mexer na sua ficha ao mesmo tempo: você nas notas, ele no nível ou nos itens. As duas mudanças ficam.' },
        { t: 'A caixinha do grupo', txt: 'Na aba Bolsas e itens: os lapros que o grupo guarda junto. Você põe e pega com os lapros da sua ficha — a conta aparece antes, e dá para desfazer. O extrato mostra o que cada um fez.', onde: { sel: '#painelCaixa', sub: 'bolsas', nada: fichaNada } },
        { t: 'Skills', txt: 'Na aba Skills, uma linha para cada coisa que o personagem aprendeu (e as skills únicas que o mestre criou para ele). Toque na linha para ler o texto inteiro. Para pegar mais, “Abrir na Árvore”.', onde: { sel: '#painelSkills', sub: 'skills', nada: fichaNada } },
        // (lote 43)
        { t: 'Os ícones das skills', txt: 'O ícone diz o que a skill faz: espada (Ofensiva), escudo (Defensiva), cruz (Suporte), corrente (Controle), bota com asa (Movimento), espírito (Invocação), fogueira (Fora de combate), chave (Utilidade). No canto, quando ela entra: o raio dourado da reação, as pegadas da postura, o anel da passiva. À direita, a barra: ▼ gasta, ▲ enche, ⇄ balança, com o número.', onde: { sel: '#habsDaArvore', sub: 'skills', nada: 'Os ícones aparecem na aba Skills, quando o personagem já aprendeu alguma coisa.' } },
        { t: 'O filtro de um toque e as favoritas', txt: 'Em cima das skills: Todas · Reações · Ofensivas · Defensivas… · Favoritas — um toque mostra só aquelas (“o que eu posso usar de reação agora?”). A estrela de cada skill leva ela para o topo; a alça ⋮⋮ muda a ordem das favoritas.', onde: { sel: '#skf-rapido', sub: 'skills', nada: 'O filtro aparece na aba Skills, quando o personagem tem alguma skill.' } },
        { t: 'O aniversário', txt: 'Em Atributos, no “Quem é”: o dia e o mês no calendário do mundo, e o ano se quiser (para a idade). No dia, a ficha avisa.', onde: { sel: '#anivBox', sub: 'atributos', nada: fichaNada } },
        { t: 'As missões', txt: 'Na aba Notas: as do grupo e as suas, com o que falta fazer.', onde: { sel: '#painelMissoes', sub: 'notas', nada: fichaNada } },
        { t: 'A barra da raça e da classe', txt: 'Em Atributos, junto do HP e do SP: a barra que a sua raça, a sua classe ou a sua linhagem trazem, com onde ela começa o combate.', onde: { sel: '#ficha .res', sub: 'atributos', nada: fichaNada } },
        { t: 'As tropas', txt: 'Quando o mestre dá uma tropa ao seu personagem, a ficha ganha a aba Tropas: a guarda dele, uma carta por unidade. Os números são do mestre; em “Editar o que é seu” você escolhe o nome, a raça, a classe, o brasão, os equipamentos e os suprimentos de cada unidade, e os soldados com nome (nome, raça e classe dos que importam). O diário guarda as batalhas e as promoções.', onde: { sel: '#tropasAba', sub: 'tropas', nada: 'A aba Tropas só aparece quando o mestre dá uma tropa ao seu personagem.' } },
        { t: 'As perícias das tropas', txt: 'Cada unidade tem perícias de 0 a 10 (Investigação, Caçada, Rastreio, Emboscada…). O d20 da perícia rola 1d20 + os pontos, para os eventos que o mestre pedir. Quando o mestre deixa, “Pontos…” é seu para distribuir. A veterania vai de Recruta a Elite e depois vira estrela: Lendária (★) e Mítica (★★). O nascimento dos soldados com nome fica no calendário do mundo, e a idade cresce sozinha.', onde: { sel: '#tropasAba .tr-pers', sub: 'tropas', nada: 'A aba Tropas só aparece quando o mestre dá uma tropa ao seu personagem.' } },
        { t: 'As aptidões', txt: 'O que o seu personagem faz cada vez melhor com a prática (Rastreio, Escalada, Pescar…). Quem cria e faz subir de nível é o mestre; você vê o nome, a descrição e o nível.', onde: { sel: '#painelApt', sub: 'aptidoes', nada: fichaNada } },
        // (lote 89)
        { t: 'As etiquetas dos equipamentos', txt: 'Ao lado do nome do item: a faixa (F1 a F4, pelo nível), o material (Q1 a Q3) e a melhoria (+1 a +5), como “F2 · Q2 · +3”. Quem muda é o mestre. Uma arma pode dar dano de um elemento por cima do dano dela: aparece ao lado do atributo da arma (a Força com “🔥+3”), no cartão do item e no selo da rolagem.', onde: { sel: '#painelItens', sub: 'bolsas', nada: fichaNada } }
      ],
    },
    cenas: {
      mestre: [
        { t: 'Os modos, no alto', txt: 'Sessão, Mundo, Descanso e Preparar: cada modo mostra só as abas dele, e volta para a última que você usou nele. Quem prefere ver todas as abas liga “Mostrar as abas de todos os modos” no menu da conta. Fechada, a Mesa ao vivo vira um trilho fino à direita, com o número do que chegou.' },
        { t: 'Trocar de cena', txt: 'O nome da cena, em cima: abre a lista para trocar, criar ou renomear.', onde: { sel: '#sceneBtn' } },
        { t: 'Morto ao chegar a 0', txt: 'Quando a vida de um token chega a 0, ele ganha Morto sozinho. Se o dano passaria do zero (e a ficha deixa a vida ficar negativa), ela para em 0 e o aviso pergunta se aplica o resto como vida negativa; já negativa, o dano seguinte desce direto (com os Feridos). Se ele está na ordem de turnos, o aviso pergunta: “Tirar da iniciativa” (com Desfazer). Curado acima de 0, o Morto sai.', onde: { sel: '#turnb', nada: 'Acontece quando a vida de um token chega a 0.' } },
        { t: 'A lista de cenas', txt: 'O botão com o nome da cena abre a lista. Ela abre recolhida: pastas, famílias e prédios (os andares ligados por escada) ficam fechados, e só o caminho até a cena aberta vem aberto. No alto, a busca (Enter abre a primeira) e as recentes.', onde: { sel: '#sceneBtn', nada: 'Abra as Cenas como mestre.' } },
        { t: 'Construção ou Mestrando', txt: 'No alto das Cenas, escolha a visão. Construção: paredes, objetos, desenhos e luzes se mexem. Mestrando: só os tokens andam; um clique abre e fecha portas, dois cliques acendem luzes e abrem baús e passagens, e o resto do mapa fica parado. Cada cena lembra a última escolha; a cena no ar abre em Mestrando.', onde: { sel: '#visaoSeg', nada: 'Abra uma cena como mestre.' } },
        { t: 'Andares no ar', txt: 'No botão “No ar”, “Pôr no ar com os andares…”: a cena e os andares dela (as cenas ligadas por escada, porta ou saída já vêm marcadas; marque ou tire outras) ficam no ar juntos. Cada jogador vê o andar do token dele, e você troca de cena à vontade sem mudar o que eles veem. Botão direito num token (ou em vários selecionados) → “Levar para…” leva a outro andar, na formação; PageUp e PageDown sobem e descem. A barra de andares no alto mostra o prédio, com quantos tokens em cada andar, e “Pôr o prédio no ar”. Na escada, “Leva ao pisar”; na aba Cena, o “Andar” e “Só pela escada”. “Só esta cena” tira os andares.', onde: { sel: '#airBtn', nada: 'Abra uma mesa nas Cenas.' } },
        { t: 'As ferramentas', txt: 'À esquerda: selecionar, desenhar, terreno, luz, névoa, régua… Passe o mouse em cada uma para ver o que faz.', onde: { sel: '#rail' } },
        { t: 'O painel', txt: 'À direita: os tokens, a iniciativa, as condições e o que está selecionado. O botão do painel, em cima, mostra ou esconde.', onde: { sel: '#side' } },
        { t: 'Os turnos', txt: 'Com o combate ligado, a faixa dos turnos mostra de quem é a vez, com o próximo e o anterior.', onde: { sel: '#turnb', nada: 'A faixa dos turnos aparece com o combate ligado.' } },
        { t: 'O relevo', txt: 'Na aba Cena, em Relevo: as regras da altura (subir custa movimento, o penhasco só escalando, a queda sugere o dano, de cima dá bônus) e a chave da visão pelo relevo. Tudo é sugestão: você confirma.', onde: { sel: '#tab-scene' } },
        // (lote 65)
        { t: 'O lápis', txt: 'Tecla S: rabisque por cima da cena para todos verem (os jogadores também têm). Some em segundos ou fica até limpar; “Limpar os de todos” apaga os da mesa. Com a visão pelo relevo, as paredes têm altura: de cima de um morro se vê por cima delas.', onde: { sel: '#tool-lapis' } },
        { t: 'A caverna embaixo', txt: 'Dois cliques numa Entrada (ou na entrada de gruta da Região livre): “Gerar a caverna embaixo…” faz o subsolo alinhado com esta cena, com o rio de cima, o bioma de baixo, um achado e um ninho.', onde: { sel: '#stage' } },
        { t: 'Planejar um encontro', txt: 'No menu das cenas, “Planejar…” e depois Encontro: o site mostra três prontos, com o mapa, quem ataca, o objetivo e a reviravolta. A Vida e a força saem das fichas de quem joga. Eles nascem escondidos, e nada começa sozinho.' },
        { t: 'Os efeitos do encontro', txt: 'No último passo, “Efeitos na tela”: o sinal, quem vê primeiro, o começo, a reviravolta, o medo e o fim. Ligue só os que quiser. “Ver” mostra cada um antes.' },
        { t: 'Acontece algo aqui', txt: 'O botão “Evento”, no alto, abre três ideias para o lugar onde o grupo está. Escolha o tom (leve, tenso, estranho ou triste) e clique em Acontecer. Em “Mudar antes” você troca o texto, o efeito, quem entra e se os jogadores podem tentar alguma coisa. No fim, diga como acabou: o lugar lembra quando o grupo voltar. Se você fizer outra cena do mesmo lugar, diga ali qual é: as duas dividem a lembrança.', onde: { sel: '#evlBtn' } },
        { t: 'Escrever na tela', txt: 'Uma frase sua, grande, na tela de todos. Está no botão “Evento”, na faixa do encontro e na da catacumba.' },
        { t: 'O relógio do perigo', txt: 'É opcional, nas catacumbas, no passo Eventos. Você enche uma fatia quando o grupo demora ou faz barulho. Com 2, cabe um sinal. Com 4, um problema. Com 6, algo acha o grupo. Os jogadores só veem o lugar escurecer.' },
        { t: 'A arena do chefe', txt: 'Em “Planejar…”, Lugar, a aba Arena faz a sala da luta com o chefe, com as fases prontas (cada mudança liga, desliga ou troca). São 19 tipos, agrupados por tema; as arenas novas têm mudanças só delas (os caixões que se abrem, o gelo que racha, o portal do fosso). Na cena, a aba Cena mostra as fases: acionar mostra antes o que muda, e o Desfazer volta.', onde: { sel: '#tab-scene' } },
        { t: 'Os objetos de cenário', txt: 'A ferramenta Objetos (J) tem oito grupos: as luzes, os móveis, a natureza, os perigos, a masmorra e o chefe, o clã e a sede, as linhagens e a viagem. No painel do estandarte, do brasão, da mesa de guerra, do quadro de missões e do atril ficam as duas cores; os que vêm da sede do clã já chegam com as cores do brasão.', onde: { sel: '#tool-obj' } },
        { t: 'As condições das raças', txt: 'Nas condições do token, a aba Raças: as das árvores de raça, com a raça junto do nome. Já entram com as rodadas e o contador de começo; o contador para no máximo e, no limite, sugere o que vem (o Frio no 5, Congelado). Os membros perdidos perguntam o lado e marcam a ficha. As zonas e os objetos (o Totem, a Arapuca, a Terra Morta…) ficam na aba Efeitos, no grupo Raças.', onde: { sel: '#tab-fx' } },
        { t: 'O começo do combate', txt: '“Iniciar” (ou o primeiro “Próximo turno”) leva as barras de raça, classe e linhagem de quem luta para o começo delas, com o que os nós somam — num passo só, com Desfazer. A Fome do Vampiro fica como está; a Barra Bestial do Licantropo, a mesa pergunta: Dia, 0, 5, 10 ou 15 na lua cheia.', onde: { sel: '#turnOnOff', nada: 'O botão Iniciar fica na aba Turnos, quando há alguém na ordem.' } },
        { t: 'O campo de batalha', txt: 'Na janela da Batalha do Mapa-múndi, “Abrir no campo de batalha…” faz a cena do hexágono com os dois exércitos em blocos de soldados. O comandante move os blocos dele; na aba Cena, “Levar para a batalha…” leva o flanco, o terreno alto, a cobertura e a reserva como bônus sugeridos.', onde: { sel: '#tab-scene' } },
        // (lote 44)
        { t: 'O painel de barras', txt: 'Cada personagem com barra de classe, raça ou linhagem (as 49 do guia de barras) ganha um painel com as regras dela: a face, as posturas, os ganhos da rodada e o teto. O jogador vê o dele no turno dele; você vê o dos NPCs no turno deles, e um selo em cada token com barra (um clique no selo de um NPC abre o painel). Cada toque escreve na Mesa ao vivo (o NPC escondido ou sem nome, só para você) e tem Desfazer.', onde: { sel: '#pbHost', nada: 'O painel aparece no combate, na vez de um NPC com barra.' } },
        { t: 'Ligar e desligar o painel', txt: 'Na aba Turnos, no bloco “Painel de barras”: o interruptor vale para a mesa toda e começa ligado. Desligado, ninguém vê painel nem selo, e a passagem de turno não mexe nas barras.', onde: { sel: '#t-painel', nada: 'Fica na aba Turnos, no bloco “Painel de barras”.' } },
        { t: 'A barra de um NPC sem ficha', txt: 'Selecione o token e, no bloco “Painel de barras”, escolha a “Barra especial”: o token ganha a barra (o número) e o painel com as regras dela. “Nenhuma” tira. O NPC com ficha usa as árvores da ficha.', onde: { sel: '#s-pbar', nada: 'Selecione o token de um NPC sem ficha.' } },
        { t: 'O fim do combate e as barras', txt: '“Encerrar” faz o fim de cada barra do painel: a Postura zera, a Geada e o Frenesi voltam ao começo, a Fome fica… O aviso tem Desfazer. A tela das barrinhas não abre na vez de quem tem painel.', onde: { sel: '#turnOnOff', nada: 'O botão Encerrar fica na aba Turnos, com o combate ligado.' } },
        // (lote 47)
        { t: 'Tirar uma condição', txt: 'Na faixa de baixo do mapa (com um token selecionado), um clique na condição tira ela, com Desfazer. As de contador continuam com o − e o + ao lado. O escudo no fim da faixa abre a janela de condições.', onde: { sel: '#hud', nada: 'Selecione um token com condição: a faixa aparece embaixo do mapa.' } },
        { t: 'O cadeado “Só à mão”', txt: 'Nas opções de cada barra (os três pontos ao lado dela): trancada, a Cura total, o Restaurar energias e o começo do combate não mexem nela. As barras especiais da ficha com a regra “Só à mão” já vêm trancadas (o cadeado pequeno aparece ao lado do nome). As do painel de barras seguem as regras delas: a Cura total e o Restaurar não mexem nelas.', onde: { sel: '#side' } },
        { t: 'Atrasar, pular, entrar', txt: 'Na aba Turnos, com o combate rodando: “Atrasar a vez…” (ele joga depois de quem você escolher, e fica nesse lugar), “Pular a vez” (a mesa ao vivo fica sabendo; quando a vez chega em alguém Atordoado, Paralisado ou Inconsciente, o aviso oferece pular) e “Entrar no combate” (os selecionados rolam e entram no lugar que a iniciativa dá, sem reordenar os outros).', onde: { sel: '#tab-turn' } },
        { t: 'A rodada de surpresa', txt: 'Na aba Turnos, antes de começar (ou na 1ª rodada): “Rodada de surpresa…” marca quem foi surpreendido. Na 1ª rodada a vez passa por cima deles; da 2ª em diante, todos jogam.', onde: { sel: '#tab-turn' } },
        { t: 'Lembretes por rodada', txt: 'Na aba Turnos, em “Lembretes por rodada”: o texto, a rodada e, se quiser, repetir a cada N rodadas, os tokens ocultos que aparecem e “Mostrar o texto à mesa”. Na rodada certa, uma janela mostra o lembrete só para você; “Fazer” revela os tokens (que entram na ordem) e manda o texto.', onde: { sel: '#tab-turn' } },
        // (lote 48)
        { t: 'Objetos com estado', txt: 'Dois cliques num objeto trocam o estado: o baú, o caixote, o cofre, o caixão e o sarcófago abrem e fecham; a alavanca sobe e desce; a armadilha arma e dispara (armada, os jogadores não a veem); o portão, a grade e a cortina abrem e fecham. Nos objetos de luz, dois cliques acendem e apagam — apagada, a chama some. Tudo com Desfazer, e também no painel do objeto.', onde: { sel: '#rail' } },
        { t: 'A alavanca e os portões', txt: 'No painel da alavanca, “Abre e fecha” liga ela a uma porta, janela ou cortina da cena, ou a um portão que é objeto. Os portões do grupo Portões e cortinas barram de verdade quando fechados: o portão como uma porta, a grade como uma janela (o passo, não a vista) e a cortina como uma cortina.', onde: { sel: '#rail' } },
        { t: 'O ambiente que se mexe', txt: 'As chamas acesas soltam fumaça e fagulhas, a água das áreas de terreno corre e ondula, e o clima ganhou folhas, pétalas e poeira. O gerador de lugares põe o clima da estação quando nenhum é escolhido. Tudo segue o “Animar efeitos e clima” do menu ⋯.', onde: { sel: '#rail' } },
        // (lote 49)
        // (lote 61)
        { t: 'Povoados e masmorras variados', txt: 'Em “Planejar…”, Lugar: no Vilarejo, o Formato (ao redor da praça, beira de estrada, encruzilhada com a estalagem, na encosta em patamares com o muro de arrimo e as escadas, palafitas sobre a água com as passarelas) e os prédios a mais (moinho, celeiro e campos; estalagem e estábulo; torre de vigia e guaritas). No Vilarejo e na Cidade, a Situação — dia de feira (barracas e carroças), festa (a fogueira, o palco, as mesas e as bandeirinhas), atacada (casas queimadas com buracos nas paredes, barricadas, fumaça) ou abandonada (tudo em ruína, mato nas ruas, sem luz) — e os Detalhes pelo chão (pouco, normal, muito). Na Cidade, também os banhos, a guilda e a escola. Na Masmorra, os tipos caverna de gelo, vulcânica, colmeia de fungos e tumba do deserto; as salas especiais (o enigma e a fonte têm um marcador oculto com a resposta e o efeito; a ponte sobre o abismo; a sala do chefe com o chefe no lugar); as armadilhas (nascem armadas e escondidas, com o efeito no nome; a alavanca escondida abre a parede falsa) e as variações (salas redondas, o rio subterrâneo, os desníveis, os corredores irregulares).', onde: { sel: '#sceneBtn' } },
        // (lote 58)
        { t: 'Lagos, praias, penhascos e desfiladeiros', txt: 'Em “Planejar…”, Lugar, o grupo Água e penhasco: o Lago (a margem com junco e píer, a ilha no meio com as pedras de atravessar, a cabana do pescador, o lago congelado), a Praia (a enseada, a vila de pescadores, o naufrágio, as piscinas de maré), o Penhasco (a beira do precipício com a escada cavada e as grutas no pé, a falésia no mar, a trilha na encosta) e o Desfiladeiro (a garganta, o rio no fundo, a ponte suspensa sobre o abismo, o cânion). Na Floresta do Encontro, mais duas situações: as ruínas no mato e a lagoa na clareira. No hexágono do Mapa-múndi, a beira da água vem do mapa e o desfiladeiro segue a fenda (“Gerar a cena aqui” no desfiladeiro já abre a aba dele).', onde: { sel: '#sceneBtn', nada: 'Abra o botão da cena e escolha “Gerar um lugar…”.' } },
        { t: 'Fazer desabar', txt: 'Botão direito no mapa, “Fazer desabar…”. Arraste por cima de uma casa, ponte ou mina: o site acha os cômodos. Escolha como cai, o que faz avançar (passos, rodadas, pancadas ou o seu botão) e se os jogadores veem os sinais. Também derruba torre. “Voltar inteiro” desfaz tudo.', onde: { sel: '#cv' } },
        { t: 'Planejar uma guerra', txt: 'No menu das cenas, “Planejar…”, Guerra. Você escolhe entre 24 frontes, desenha a linha com o mouse e o site monta as trincheiras em volta dela. O grupo pode fazer missões pequenas no meio da batalha, ou alguém comanda as tropas, ou os dois.' },
        { t: 'A guerra em jogo', txt: 'Tudo fica na faixa de baixo. “Começar” põe a missão no mapa. “Conseguiu” e “Não conseguiu” fazem o front andar e chamam a próxima. “Mais” traz os bombardeios e “Acontece algo”.' },
        { t: 'Comandar as tropas', txt: 'Quem comanda aperta “Dar ordens” e escolhe uma para cada tropa. Você aperta “Resolver a rodada”: o site sugere quanto cada uma perde, e você muda o número que quiser.' },
        { t: 'A ficha do boss', txt: 'O site lê as fichas do grupo inteiro (o personagem do jogador e os companheiros do mesmo grupo) e faz a conta. Ele mostra como chegou em cada número. Escreva por cima do que quiser.' },
        { t: 'Trancar uma porta', txt: 'Botão direito na porta (ou Shift+T com o mouse em cima). Um clique no nível tranca e já cria o puzzle de gazuas. Quem clicar na porta recebe a fechadura e tenta abrir. Abriu: a porta abre no mapa sozinha.' },
        { t: 'Planejar um boss', txt: 'No menu das cenas, “Planejar…”, Boss. Oito passos: a ideia, o lugar, o boss, a ficha, as fases, as mecânicas, os presentes e conferir. São 150 lugares, cada um com uma regra só dele. “Não sei ainda” escolhe por você. Na luta, a faixa de baixo avisa o perigo no chão antes de ele cair, e “Recomeçar” volta tudo para ensaiar.', onde: { sel: '#sceneBtn' } },
        { t: 'Planejar uma ruína', txt: 'No menu das cenas, “Planejar…”, Ruína. Cinco passos: o que era, o que derrubou, faz quanto tempo, quem está lá e o que ainda vai cair. Para estragar um mapa que já existe, botão direito nele: “Arruinar…”.', onde: { sel: '#sceneBtn' } },
        { t: 'A ficha e o conferidor do chefe', txt: 'Em “Montar o chefe”, o passo 2 guarda os atributos dele, com o equipamento já somado. O último passo, Conferir, joga a luta 400 vezes com os números das fichas e avisa se está maçante, injusto ou com mecânicas demais. Cada aviso traz um botão que arruma.', onde: { sel: '#cv' } },
        { t: 'Bombardear', txt: 'Botão direito no mapa, “Bombardear…”. São 24: pedras, flechas, dragão, dirigível, naves, mina, névoa… Escolha quando cai e quem vê a sombra. Depois, a janela mostra quem foi pego.', onde: { sel: '#cv' } },
        { t: 'O castelo e o cemitério', txt: 'Em “Planejar…”, Lugar, as abas Castelo (inteiro, sitiado ou em ruínas; com fosso, a ponte levadiça abre e fecha) e Cemitério (a igreja, os mausoléus, os túmulos). Nos dois, uma escada oculta leva para baixo: o calabouço do castelo, as catacumbas do cemitério.', onde: { sel: '#rail' } },
        { t: 'As catacumbas e as entradas', txt: 'A aba Catacumbas tem quatro jeitos: o ossuário antigo, a de culto, a inundada e a cripta nobre. As Entradas ocultas dos lugares (a escada da cripta, a do calabouço, o poço e o alçapão da vila povoada) geram o nível certo com dois cliques.', onde: { sel: '#rail' } },
        { t: 'A cena do crime e as pistas', txt: 'Em “Planejar…”, Lugar, a aba Cena do crime (a mansão, a taverna, o beco, a cripta, a clareira) e, em qualquer lugar, o bloco Mistério: o corpo (ou o lugar revirado) e uma marca de pista oculta para cada vestígio do caso. Dois cliques numa marca a revelam e entregam a pista à mesa.', onde: { sel: '#sceneBtn' } },
        { t: 'Povoar o lugar', txt: 'Embaixo da janela do gerador (e na janela do nível de uma Entrada): ligado, o lugar nasce com as luzes da hora, os inimigos do Bestiário que combinam com ele (sem nenhum, um token com o nome), os moradores com o gerador de NPC e o saque nos baús — tudo oculto, no perigo escolhido.', onde: { sel: '#rail' } },
        { t: 'O grupo Mestre', txt: 'Na barra da esquerda, embaixo, o grupo Mestre tem quatro botões: o controle da vez (próximo turno, atrasar, pular, entrar no combate, a surpresa), os momentos preparados (soltar com um clique), os lembretes por rodada e a cura e as energias. Cada um abre um painel ao lado da barra; um clique fora ou o Esc fecha.', onde: { sel: '#mt-rail-vez' } },
        { t: 'Momentos preparados', txt: 'Na aba Cena, em “Momentos preparados”: junte o que vai acontecer de uma vez — tokens ocultos que aparecem, a hora do dia, luzes que acendem ou apagam, a névoa, um som para todos, zonas escondidas e uma narração à mesa. “Soltar” faz tudo num passo, com Desfazer.', onde: { sel: '#tab-scene' } },
      ],
      jogador: [
        { t: 'Os andares', txt: 'Com mais de um andar no ar, a barra dos andares aparece no alto: o andar do seu token fica marcado. Clique em outro para olhar; “Voltar ao meu token” volta. Para ir de andar, dê dois cliques na escada, pare o token numa escada que leva ao pisar, use PageUp e PageDown, ou botão direito no seu token → “Ir para…” (ou “Levar todos os meus”, com mais de um token).', onde: { sel: '#andaresBar', nada: 'Só aparece quando o mestre põe mais de um andar no ar.' } },
        { t: 'A rolagem grande', txt: 'Quando alguém rola, o total aparece grande no meio da tela de todos por 3 segundos (em segredo, só para quem rolou). No painel Dados da Mesa ao vivo, a base fica embaixo dos cinco atributos: um clique rola sem o equipamento.' },
        { t: 'Os modos, no alto', txt: 'Sessão, Mundo e Descanso: cada modo mostra só as abas dele. Fechada, a Mesa ao vivo vira um trilho fino à direita: a conversa (com o número do que chegou) e os dados. Ela lembra, em cada aba, se você a deixou aberta ou fechada.' },
        { t: 'O lápis', txt: 'Tecla S (ou o lápis à esquerda): rabisque para a mesa ver na hora. Some em segundos ou fica até limpar; Ctrl+Z desfaz o seu último.', onde: { sel: '#tool-lapis' } },
        { t: 'A cena', txt: 'O mapa que o mestre mostra. Seus tokens você move e usa; o resto, só vê.', onde: { sel: '#stage' } },
        { t: 'O painel', txt: 'À direita: os seus personagens, as barras e o que está selecionado.', onde: { sel: '#side' } },
        { t: 'Os turnos', txt: 'No combate, a faixa dos turnos mostra de quem é a vez.', onde: { sel: '#turnb', nada: 'A faixa dos turnos aparece quando o mestre liga o combate.' } },
        // (lote 44)
        { t: 'O painel de barras', txt: 'Se o seu personagem tem barra de classe, raça ou linhagem, o painel dela abre no seu turno, no canto do mapa: a face da barra, as escolhas (a postura, a forma…) e os ganhos. Cada toque vai para a sua ficha e para a Mesa ao vivo, e “Desfazer” volta o último. Fora do seu turno, ele vira uma moeda com o número: toque para abrir.', onde: { sel: '#pbHost', nada: 'O painel aparece no combate, no seu turno.' } },
        { t: 'Esconder o painel', txt: 'O olho cortado, no alto do painel, esconde ele neste aparelho. Para mostrar de novo: selecione o seu token e, no bloco “Painel de barras”, ligue “Mostrar o painel neste aparelho”.', onde: { sel: '#s-pbar', nada: 'Selecione o seu token.' } },
      ],
    },
    mundo: {
      mestre: [
        { t: 'Trocar de mapa', txt: 'O nome do mapa, em cima: trocar, criar ou renomear.', onde: { sel: '#btMapa' } },
        { t: 'A data do mundo', txt: 'O dia, a hora e o clima. As setas passam o tempo — é a data que o Jornal, a corte e os aniversários usam.', onde: { sel: '#dataTxt' } },
        { t: 'As ferramentas', txt: 'À esquerda: regiões, marcadores, rotas, grupos e exércitos. Shift + clique em dois exércitos oferece a batalha entre os dois.', onde: { sel: '#rail' } },
        { t: 'O painel', txt: 'À direita, por abas: reinos, corte (gente, casas, títulos), diplomacia, guerra, economia… Na Corte, o titular de um título pode ser uma ficha da mesa; na Diplomacia, quem fala por cada facção.', onde: { sel: '#tabs' } },
        { t: 'Ver como jogador', txt: 'Mostra o mapa como os jogadores veem: sem o que é só seu e com a névoa fechada.', onde: { sel: '#comoJogBox' } },
        // (lote 54)
        { t: 'Rios e estradas', txt: 'Ferramenta Terreno (H), por hexágono: pinte Rio ou uma das três estradas. O fundo pega o terreno dos vizinhos e tudo liga sozinho; a estrada por cima do rio vira ponte.', onde: { sel: '#rail .tool[data-f="h"]' } },
        // (lote 57)
        { t: 'Lagos, mares e desfiladeiros', txt: 'A água pintada (Água, Água rasa, Mar profundo e o Lago, de água doce) vira um corpo só, com a margem do lado da terra: areia com espuma na planície, junco e lama no pântano, na mata e na beira do lago, paredão de pedra onde a montanha ou o desfiladeiro encostam na água (a falésia) e borda de gelo na neve. Perto da terra, a água clareia sozinha (o raso). O Desfiladeiro liga sozinho aos vizinhos, como o rio: vira uma fenda com as duas paredes; o rio que chega nele corre lá no fundo, e a estrada que o atravessa ganha uma ponte suspensa (custando o da estrada; sem ponte, 15). De perto, os montes vizinhos viram cordilheira, a mata ganha borda e as poças do pântano se ligam por canais.', onde: { sel: '#rail .tool[data-f="h"]' } },
        { t: 'A guerra no mapa', txt: 'A zona de guerra aparece sozinha: as terras ocupadas e a fronteira entre facções em guerra, com a linha do front. A ferramenta Frente ajusta a zona e desenha setas de ofensiva; a tabela da defesa do terreno fica na aba Guerra.', onde: { sel: '#rail [data-f="f"]' } },
        // (lote 41)
        { t: 'A tropa de uma ficha', txt: 'No painel de um exército (aba Seleção), “Tropa da ficha” liga o exército à tropa de um personagem (a aba Tropas das Fichas): daí em diante são a mesma tropa — o que muda no mapa (uma batalha, a moral, as unidades) muda na ficha, e as escolhas do jogador (os nomes, os equipamentos) chegam ao mapa. A plaquinha em cima do token é a veterania média; a veterania soma no ATQ e na DEF, e o comandante pode tirar o bônus da ficha dele (o atributo fica nas tabelas base das Fichas). As batalhas entram no diário da tropa.', onde: { sel: '#pane', nada: 'Selecione um exército no mapa para ver o painel dele.' } },
        { t: 'A caneta', txt: 'No canto do mapa (ou a tecla W): desenhe para a mesa inteira ver na hora. A caneta que some apaga sozinha em segundos; a que fica, só com “Limpar desenhos”, que apaga a de todos.', onde: { sel: '#zCaneta' } },
        // (lote 63)
        { t: 'Os modos de trabalho', txt: 'No alto, ao lado do nome do mapa: Sessão, Guerra, Política e Preparar. Cada modo mostra só as ferramentas e as abas dele (a Seleção está em todos). Alt+1 a Alt+4 trocam; o “?” mostra de novo a apresentação.', onde: { sel: '#modos', nada: 'Os modos aparecem para quem mestra, fora do “Ver como jogador”.' } },
        { t: 'Novo exército', txt: 'No modo Guerra, a ferramenta Novo exército (X) ou o botão direito no mapa: a facção, o tipo e o tamanho, e o exército aparece no lugar clicado, com os soldados divididos pelos modelos de unidade. A aba Exércitos lista todos por facção.', onde: { sel: '#rail .tool[data-f="x"]', nada: 'Escolha o modo Guerra no alto para ver a ferramenta.' } },
        { t: 'Modelos de unidade', txt: 'Na aba Regras do modo Guerra: Aegis, Infantaria, Cavalaria, Arqueiros, Shajis, Sacerdotes e Magos. Mude o ataque, a defesa e a vida, ou crie os seus; valem para os exércitos e para as tropas do clã.', onde: { sel: '#tabs' } },
        // (lote 64)
        { t: 'Estradas na serra e no desfiladeiro', txt: 'Pinte a estrada (Terreno, H) pelas colinas e montanhas: ela serpenteia entre os morros. Chegando a um Desfiladeiro sem atravessar, vira uma trilha pela beirada até a próxima estrada do mesmo lado (sem outra, para num mirante).', onde: { sel: '#rail .tool[data-f="h"]', nada: 'Escolha o modo Preparar no alto para ver a ferramenta Terreno.' } },
        { t: 'Lugares conquistados', txt: 'Num marcador, com a economia ligada: “Recursos ao conquistar…” e, depois, “Conquistado por”. Os recursos vão toda semana para quem conquistou; o mapa mostra a bandeirinha. Cada lugar pode ter vários recursos.', onde: { sel: '#tabs' } },
      ],
      jogador: [
        { t: 'O mapa', txt: 'O que o mestre mostra do mundo: as regiões e os lugares que vocês conhecem. A costa mostra o que há na beira: praia, junco, falésia ou gelo; os desfiladeiros são fendas, e a ponte suspensa é o caminho para atravessar.', onde: { sel: '#palco' } },
        { t: 'A data do mundo', txt: 'O dia, a hora e o clima de agora.', onde: { sel: '#dataTxt' } },
        { t: 'O painel', txt: 'À direita: o que vocês sabem dos reinos, da corte e da diplomacia.', onde: { sel: '#tabs' } },
        { t: 'A caneta', txt: 'No canto do mapa: desenhe para a mesa ver na hora (uma rota, um alvo). A caneta que some apaga sozinha em segundos; a que fica, até alguém limpar — você limpa os seus.', onde: { sel: '#zCaneta' } },
        { t: 'A guerra', txt: 'As listras são a zona de guerra, com a linha do front. As setas mostram as ofensivas da sua facção (e as que o mestre mostrar).', onde: { sel: '#palco' } },
        { t: 'A veterania dos exércitos', txt: 'A plaquinha com as divisas em cima de um exército é a veterania média das unidades dele (Recruta 1, Veterana 2, Elite 3). Se é a tropa do seu personagem, as escolhas que você faz na aba Tropas das Fichas aparecem aqui.', onde: { sel: '#palco' } },
      ],
    },
    acampamento: {
      mestre: [
        { t: 'Os descansos', txt: 'Descanso curto (uma pausa, sem gastar provisões) e longo (a noite: recupera as barras, gasta rações e mexe em Conforto e Sanidade). Sempre com prévia antes.', onde: { sel: '#acoes' } },
        { t: 'Fogueira e Arrumar', txt: 'No alto: Fogueira deixa a cena com a tela (os descansos e os momentos embaixo); Arrumar abre o painel (o grupo, as provisões, a estrutura, a caravana).', onde: { sel: '#modoAcamp' } },
        { t: 'A noite entre eles', txt: 'Depois do descanso longo, um cartão sobre a cena pergunta como ficou cada par: Pior, Igual ou Melhor (o Relacionamento dos dois lados, ±1). Registrar tem Desfazer; Pular fecha.' },
        { t: 'As rações', txt: 'A soma das provisões guardadas.', onde: { sel: '#chipRacoes' } },
        { t: 'O lembrete do descanso longo', txt: 'Quando o dia vira no Mapa-múndi e o grupo ainda não teve o descanso longo, o selo “Falta o descanso longo” aparece no alto do site. Ele abre o Acampamento; o × diz que hoje não tem (volta no dia seguinte).' },
        { t: 'As áreas', txt: 'As partes do acampamento (a fogueira, as oficinas, o convívio, a guarda e a caça), com quem está em cada uma.', onde: { sel: '#areas' } },
        { t: 'Distribuir pelas áreas', txt: '“Distribuir…” abre um quadro com uma coluna por área: arraste cada retrato para onde o personagem fica (ou use as setas do teclado). Tem Desfazer.', onde: { sel: '#btDistribuir', nada: 'O botão aparece quando há alguém no acampamento.' } },
        { t: 'A caça', txt: 'Quem fica na área Caça caça no descanso longo: cada um rola (a Percepção, de começo) contra a dificuldade do lugar, e o resultado sugere rações. Você confirma; as regras ficam no Diário, em Regras do descanso.', onde: { sel: '#area-tab-caca' } },
        { t: 'Momentos e todos de uma vez', txt: '“Momento…” mexe no relacionamento de dois personagens; “Mexer em todos…”, na Fadiga, no Conforto e na Sanidade de quem está no acampamento, com o antes e o depois.', onde: { sel: '#btMomento' } },
      ],
      jogador: [
        { t: 'O acampamento', txt: 'Quem está em cada área e o que o grupo tem guardado. Com a permissão do mestre, você também mexe nas provisões e nas áreas (“Distribuir…” arruma todos de uma vez).', onde: { sel: '#areas' } },
        { t: 'A caça', txt: 'Quem fica na área Caça sai para caçar no descanso longo: o resultado vira Carne de caça nas provisões.', onde: { sel: '#area-tab-caca' } },
        { t: 'As rações', txt: 'A soma das provisões guardadas.', onde: { sel: '#chipRacoes' } },
      ],
    },
    arvore: {
      mestre: [
        { t: 'Mestre e Jogador', txt: 'Em cima: “Mestre” edita as árvores; “Jogador” mostra cada personagem — os pontos, o que ele pegou e as skills únicas dele.', onde: { sel: '.seg[aria-label="Modo"]' } },
        { t: 'A busca', txt: 'Acha pelo nome e pelo texto dos nódulos (também o de cada grau), em todas as árvores: a lista leva até lá.', onde: { sel: '#busca' } },
        { t: 'Os filtros', txt: 'Em cima da árvore: as naturezas e os tipos de uso (ativa, passiva…). Apagam o que não é daquele tipo.', onde: { sel: '#filtroNat', nada: 'Os filtros aparecem quando a árvore à vista tem naturezas ou tipos de uso.' } },
        { t: 'As skills únicas', txt: 'No modo Jogador, no painel do personagem: “+ Skill única” cria uma skill só dele (o texto, o bônus na ficha, o custo de uso), já aprendida. Aparece na ficha, na aba Skills.', onde: { sel: '#blocoUnicas', nada: 'Passe para o modo Jogador e escolha o personagem.' } },
        // (lote 34)
        // (lote 43)
        { t: 'O papel e o efeito na barra', txt: 'No nó: “Papel” escolhe o ícone (os 8 do guia, ou Nenhum); “Efeito na barra” diz o que ele faz com a barra especial — Automático lê o custo de uso do 1º grau (com “+” enche, sem “+” gasta; SP e itens não contam). Marque Enche na passiva que rende barra sem custo, e Balança no Compasso.', onde: { sel: '#grupoPapel', nada: 'Selecione um nó no modo Mestre: o painel mostra “Papel” e “Efeito na barra”.' } },
        { t: 'A barra da raça e da classe', txt: 'Na árvore de raça, de classe ou de linhagem, o bloco Árvore mostra a barra que ela traz para a ficha: o nome, a faixa, o início, o que o combate faz com ela e o resto do guia de barras. Mudar aqui vale para esta mesa (“Voltar ao guia” desfaz). No nó, cada grau diz quanto soma ao início (vem lido do texto).', onde: { sel: '#grupoBarraArv', nada: 'Abra uma árvore de raça, classe ou linhagem no modo Mestre: o bloco Árvore, no painel, mostra a barra dela.' } },
      ],
      jogador: [
        { t: 'O seu personagem', txt: 'À esquerda: os pontos de cada tipo, o que você pegou e as árvores equipadas. Clique num nódulo liberado para aprender.', onde: { sel: '#painel' } },
        { t: 'A busca', txt: 'Acha pelo nome e pelo texto, nas árvores equipadas: a lista leva até lá.', onde: { sel: '#busca' } },
        { t: 'Os filtros', txt: 'Em cima da árvore: as naturezas e os tipos de uso (ativa, passiva…).', onde: { sel: '#filtroNat', nada: 'Os filtros aparecem quando a árvore à vista tem naturezas ou tipos de uso.' } },
        { t: 'As skills únicas', txt: 'As que o mestre criou só para o seu personagem: já vêm aprendidas.', onde: { sel: '#blocoUnicas' } },
        // (2026.11.02-2)
        { t: 'Em duas abas', txt: 'Com o site aberto em mais de uma aba, cada uma mostra o que está na mesa: o que você gasta aqui fica salvo, e as outras abas recebem.' },
        // (lote 43)
        { t: 'Os ícones dos nós', txt: 'No centro do nó, o que a skill faz (espada, escudo, cruz…); no canto de cima, quando ela entra (o raio dourado é reação); embaixo, a barra: ▼2 gasta 2, ▲ enche. No painel da skill que você já tem, “Favoritar” leva ela para o topo da aba Skills da ficha.', onde: { sel: '#painel' } },
      ],
    },
    jornal: {
      mestre: [
        { t: 'Ler e escrever', txt: 'Em cima, o que ver: o jornal publicado ou o rascunho, que só você vê até publicar.', onde: { sel: '#modos', nada: 'Os modos aparecem para quem mestra o Jornal, numa mesa.' } },
        { t: 'Sugestões no rascunho', txt: 'O rascunho sugere notas prontas — os aniversários dos personagens da semana, por exemplo. “Pôr no rascunho” põe; nada sai sem você publicar.', onde: { sel: '#ed', nada: 'As sugestões aparecem no rascunho.' } },
        { t: 'Publicar', txt: 'Mostra antes o que vai sair, e só então publica para a mesa.', onde: { sel: '#btPublicar', nada: 'O botão aparece no rascunho.' } },
      ],
      jogador: [
        { t: 'O jornal', txt: 'O que o mestre publicou: as notícias, os boatos e os anúncios da semana.', onde: { sel: '#leitura' } },
      ],
    },
    meditacao: {
      mestre: [
        { t: 'Os ambientes', txt: 'Onde os personagens meditam, cada um com o que pode ser achado lá.', onde: { sel: '#ambientes', nada: 'Os ambientes aparecem para quem mestra a Meditação.' } },
        { t: 'O painel', txt: 'Quem está meditando, as tentativas liberadas e o que cada um já achou.', onde: { sel: '#painel' } },
        // (lote 45)
        { t: 'As palavras', txt: 'Na prática de cada personagem, “Dar uma palavra…”: a palavra, o sentido e uma nota, para um ou mais personagens. Ela vai para o dicionário dele e entra nos pilares como os símbolos; só o dono recebe o aviso na Mesa ao vivo. Lá você muda o sentido, a nota, ou tira a palavra (com Desfazer), e vê a nota e a estrela do jogador.', onde: { sel: '[data-k="pal:dar"]', nada: 'Escolha um personagem em “Ver a prática de”.' } },
        { t: 'Receitas com palavras', txt: 'Em Receitas e símbolos, o grupo Palavras traz as que algum personagem tem; “Outra palavra” põe uma que ninguém tem ainda (a receita avisa). Um pilar pode ter um símbolo ou uma palavra; o jogador só usa as do dicionário dele.', onde: { sel: '[data-vista="receitas"]' } },
      ],
      jogador: [
        { t: 'A prática numa linha', txt: 'Depois de preenchida, a prática (o objeto, o mantra) vira uma linha, com “Editar” para mudar. Os pilares ficam logo embaixo.' },
        { t: 'Meditar', txt: 'No painel: entrar na meditação com o seu personagem e tentar uma combinação nos pilares quando o mestre liberar.', onde: { sel: '#painel' } },
        // (lote 45)
        { t: 'O dicionário', txt: 'As palavras que o mestre deu ao seu personagem, com o sentido. Busque, ordene (de A a Z, as mais novas, as mais usadas), escreva a sua nota e veja onde cada palavra já foi usada. A estrela leva a palavra para o começo da lista dos pilares.', onde: { sel: '[data-k="dic:busca"], #painel', nada: 'O dicionário aparece quando o mestre der a primeira palavra.' } },
        { t: 'Palavras nos pilares', txt: 'Nos pilares, o grupo Palavras: cada pilar recebe um símbolo ou uma palavra do seu dicionário. Na pedra fica a primeira letra; embaixo, a palavra inteira.', onde: { sel: '[data-k="pilares"]' } },
      ],
    },
    cla: {
      mestre: [
        { t: 'O cofre de lapros e o líder', txt: 'Em Cofre e obras, o cofre de lapros: “Pôr no cofre…” (sem ficha, você põe do nada), “Pagar a um membro…” e “Tirar (sem ficha)…”, com o extrato. O líder do clã dos jogadores cuida dos recursos, das construções e dos membros; a última mudança dele aparece aqui com Desfazer.', onde: { sel: '[data-k="sec:lapros"]', nada: 'Abra o clã em Cofre e obras.' } },
        { t: 'Os clãs da mesa', txt: 'O dos jogadores e os de NPC (rivais, aliados). Escolha um para abrir.', onde: { sel: '#mestre', nada: 'A lista dos clãs aparece fora de um clã aberto.' } },
        { t: 'As partes do clã', txt: 'Cargos, construções, recursos, respeito, relações e o histórico. No clã de NPC, você marca o que os jogadores veem.', onde: { sel: '#abas', nada: 'Abra um clã primeiro.' } },
        // (lote 30) a Sede e o construtor
        { t: 'A Sede', txt: 'No painel do clã, “Montar a Sede” (ou “Abrir a Sede”): arraste as plantas prontas (Salão, Quartel, Forja, Templo, Estábulo e Torre, nos níveis 1 a 3) para o terreno, ligue cada prédio a uma construção do clã e ponha a muralha, os portões, as estradas, o poço e os jardins. O chão vem do lugar do clã no Mapa-múndi. “Ver nas Cenas” cria a cena da sede e a de cada andar; pedir de novo atualiza (os tokens, a névoa e as luzes ficam).', onde: { sel: '[data-k="sec:sede"]', nada: 'Abra um clã no painel (Mestre) primeiro.' } },
        { t: 'O construtor', txt: 'Na Sede, escolha um prédio e “Editar no construtor”: faça cômodos (arrastando), ponha portas e janelas (clique na parede), troque o piso, ponha móveis e escadas, e mais andares (ou o porão). “Salvar como planta” guarda para usar de novo, em “Minhas plantas”.' },
        // (lote 45)
        { t: 'O brasão', txt: 'No painel do clã, “Brasão…”: 12 formas (escudo, bandeira, gonfalão, pendão…), 16 divisões (cruz, aspa, asna, xadrez…), duas cores e um símbolo — os da Meditação, a heráldica, as 12 classes e as raças de Urgm. O mesmo montador desenha as bandeiras do Mapa-múndi e os brasões das tropas.', onde: { sel: '[data-k="c:brasao"]', nada: 'Abra um clã primeiro.' } },
        // (lote 42)
        { t: 'Os membros do clã', txt: 'No cartão Membros, “+ Membro”: um nome ou uma ficha (que traz o nome e o aniversário), a raça e a classe (das árvores, ou escritas), o nascimento na janela do calendário — o do mapa principal, de onde o Jornal tira a data — e o cargo, ou sem cargo. A idade cresce com o mundo. No rol você muda tudo e tira do clã (o respeito fica guardado). Nos clãs de NPC, a parte “Membros” é uma das que você mostra ou não aos jogadores.', onde: { sel: '[data-k="sec:rol"]', nada: 'Abra um clã no painel do mestre.' } },
        // (lote 59)
        { t: 'Os recursos do clã', txt: 'No cofre, “+ Recurso” mostra a lista (Madeira, Orith e Pedra de Q1 a Q3, Suprimentos, Compendiânio, Ouro e os minerais do mundo): um clique escolhe. Os da lista aparecem pelo desenho, com a qualidade em pontinhos, no cofre e no alto do clã. Escrever outro nome cria um recurso próprio, que fica só no cofre. A moeda (os lapros) fica no cofre de lapros.', onde: { sel: '[data-k="sec:rec"]', nada: 'Abra um clã e a aba Cofre e obras.' } },
        { t: 'A foto padrão por cargo', txt: 'No cartão de cada cargo (aba Geral), o botão com a câmera escolhe a foto padrão do cargo: quem não tem foto própria nem da ficha aparece com ela (também quando você puxa os membros para uma cena). Em Membros, a “Foto padrão do clã”: vale para quem não tem foto, nem retrato na ficha, nem foto do cargo (com cargo ou sem). Com foto, o botão troca ou tira.', onde: { sel: '[data-k^="fcg:"]', nada: 'Abra um clã no painel (Mestre) primeiro.' } },
        { t: 'A foto dos membros e o clã na cena', txt: 'No cartão Membros, clique no avatar de um membro para pôr uma foto (PNG, JPG ou WebP); o × volta para o retrato da ficha ligada (ou as iniciais). Nas Cenas, “Puxar o clã…” (no painel, sem nada selecionado, ou no botão direito do mapa) abre a lista do clã com todos marcados: cada um vira um token com o nome e a foto, com a borda na cor do brasão. Um Desfazer tira todos.', onde: { sel: '[data-k="sec:rol"]', nada: 'Abra um clã no painel do mestre.' } },
        // (lote 62)
        { t: 'O painel do clã em abas', txt: 'O painel de um clã fica em abas: Geral (a hierarquia), Membros (o rol), Cofre e obras, Sede e tropas, Relações e histórico — a aba aberta fica lembrada, e o cabeçalho mostra os membros, o respeito e os primeiros recursos. No cofre, escreva +50 para somar, -20 para tirar ou um número para trocar (Enter confirma, Esc desiste). O rol é uma tabela: o respeito de cada membro fica na linha, com − e +; clique na linha (ou no ✎) para abrir os campos daquele membro; a busca acha pelo nome, raça, classe ou cargo, e a ordem pode ser pelo cargo, pelo nome ou pelo respeito. As construções ficam em linhas, com a barra do que o cofre já tem: a estrela marca as favoritas, as etiquetas (no ✎) servem para filtrar, e os filtros mostram as que dá para subir agora. Em Sede e tropas, “Ligar a uma cena…” liga a sede a um mapa que você já fez nas Cenas; “Abrir a cena” leva até ele (no salão, os jogadores também têm o botão: as Cenas mostram o que estiver no ar).', onde: { sel: '[data-aba-m]', nada: 'Abra um clã no painel do mestre.' } },
        // (lote 60)
        { t: 'Membros ligados às fichas e às tropas', txt: 'No cartão Membros: “Ficha…” liga um membro anotado a uma ficha (o nome, o aniversário e o retrato passam a vir dela; a raça, a classe e a foto anotadas ficam) e “Desligar” solta, deixando o nome anotado. “Das fichas…” traz várias fichas de uma vez: escolha um grupo das Fichas ou uma campanha, desmarque quem não entra e escolha o cargo. “Das tropas…” traz os soldados com nome das tropas do clã, e “Tropa…” põe um membro anotado como soldado de uma unidade. Membro e soldado são a mesma pessoa: mudar o nome, a raça, a classe ou o nascimento no clã muda na tropa, e o que muda nas Fichas aparece no clã. Um Desfazer volta os dois.', onde: { sel: '[data-k="sec:rol"]', nada: 'Abra um clã no painel do mestre.' } },
        { t: 'As tropas do clã', txt: 'No painel do clã, “Tropas do clã” → “+ Tropa”: escolha quem lidera. A tropa mora na ficha dele (aba Tropas, nas Fichas): cada personagem lidera uma só, e quem já tem tropa entra com ela. O líder do clã vê todas, sem mudar os números; “Tirar do clã” deixa a tropa na ficha.', onde: { sel: '[data-k="sec:tropas"]', nada: 'Abra um clã no painel do mestre.' } },
        // (lote 63)
        { t: 'A tropa com modelo', txt: 'Ao criar a tropa, escolha o modelo de unidade (os do Mapa-múndi), quantos soldados (1 a 500) e a veterania. Tudo na mesma janela.', onde: { sel: '[data-k="tr:nova"]', nada: 'Abra um clã, na aba Sede e tropas.' } },
      ],
      jogador: [
        { t: 'Ver ou editar o clã', txt: 'Quem lidera o clã tem “Ver” e “Editar” ao lado das abas: no Ver, o clã como todos veem; no Editar, os botões dos membros, das construções e dos recursos.', onde: { sel: '[data-k="lider-modo"]', nada: 'Só aparece para quem tem o personagem no cargo de líder.' } },
        { t: 'O cofre de lapros', txt: 'Na aba Cofre: “Pôr no cofre…” tira os lapros da ficha do seu personagem e guarda no cofre do clã. O líder paga os membros. Quem lidera também mexe nos recursos, nas construções e nos membros, e tudo fica no histórico com o nome dele.', onde: { sel: '[data-k="sec:lapros"]', nada: 'Abra a aba Cofre.' } },
        { t: 'O clã', txt: 'As partes do clã que vocês veem: os cargos, as construções, os recursos e o histórico. O líder mexe nos outros cargos.', onde: { sel: '#abas', nada: 'O mestre ainda não mostrou um clã.' } },
        { t: 'A sede', txt: 'Na parte Sede do salão, a planta da sede do clã: os prédios, a muralha, as estradas. Quem monta é o mestre; nas sessões, ela vira cena.', onde: { sel: '#abas [data-aba="sede"]', nada: 'O mestre ainda não mostrou a sede deste clã.' } },
        { t: 'Os membros do clã', txt: 'A aba Membros: todo mundo do clã, com cargo ou sem — o nome, a raça, a classe, o cargo e a idade, que cresce com o calendário do mundo.', onde: { sel: '#abas [data-aba="membros"]', nada: 'A aba Membros aparece quando o mestre mostra os membros do clã.' } },
        { t: 'As tropas do clã', txt: 'Na parte Tropas do salão (quando alguma tropa do clã é sua): quem lidera o clã vê todas as tropas do clã; quem lidera uma tropa vê a dela. Os números são do mestre; o que é seu (nomes, brasões, equipamentos, soldados) você escolhe na aba Tropas das Fichas.', onde: { sel: '#abas [data-aba="tropas"]', nada: 'A parte Tropas aparece quando o mestre põe a sua tropa no clã.' } },
      ],
    },
    rolador: {
      mestre: [
        { t: 'Da ficha', txt: 'Na Fixa, escolha o personagem em “Da ficha” e clique num número: o total (com o equipamento) ou a base, embaixo. Ele vai para o Atributo, e o nome para “O que está sendo rolado”.', onde: { sel: '#daFicha', nada: 'Aparece numa mesa com fichas.' } },
        { t: 'Rolar', txt: 'Escreva a rolagem (2d6+3) ou monte pelo formulário: o resultado entra no histórico, com o título que você der.', onde: { sel: '#log' } },
        { t: 'As tabelas', txt: 'Tabelas de eventos para sortear, com o histórico de cada uma.', onde: { sel: '#newTableBtn' } },
      ],
      jogador: [],
    },
    // (lote 29) as abas Bestiário e Itens, do mestre, e a Loja, de quem joga
    bestiario: {
      mestre: [
        { t: 'A lista e as tags', txt: 'O ☰ abre e fecha a lista com o nome de todos os inimigos. A busca acha pelo nome; “Tags” separa por bioma, tipo de criatura, papel no combate e facção.', onde: { sel: '#btLista' } },
        { t: 'Um inimigo novo', txt: '“+ Inimigo” cria e abre a gaveta. Os números saem pela regra das fichas (o tier, o level e onde os pontos caem) e dá para ajustar à mão. Tudo tem Desfazer.', onde: { sel: '#btNovo' } },
        { t: 'A gaveta', txt: 'Clique numa carta: a gaveta mostra os números, a árvore (distribuída pelos nódulos de prioridade), o comportamento e o saque. “Duplicar” faz um parecido num clique.', onde: { sel: '#meio' } },
        { t: 'O encontro', txt: 'O “+” das cartas põe o inimigo na bandeja, embaixo. Ela mostra a dificuldade contra os ativos do grupo (só uma sugestão) e “Puxar para a cena” traz as cópias para a cena aberta. “Guardar encontro” guarda para depois.', onde: { sel: '#bandeja', nada: 'A bandeja aparece quando um inimigo entra no encontro (o “+” da carta).' } },
        { t: 'Os encontros guardados', txt: 'Abre um encontro guardado de volta na bandeja.', onde: { sel: '#btEncontros' } },
        { t: 'Na cena', txt: 'O token puxado do Bestiário rola e defende com os números de lá (a tecla F, o ataque com defesa). No painel dele, o lembrete do comportamento e “Rolar o saque” — para a bolsa de alguém ou num baú no chão. Na vez do inimigo, o lembrete aparece só para você.' },
        // (lote 33) os números à mão, o equipamento e a conta da dificuldade
        { t: 'Números à mão', txt: 'Em Números, cada atributo pode ter a letra ou “Número”: o número digitado é a base, e o equipamento soma por cima. Os derivados (vazios: a conta de sempre), a iniciativa e as barras também aceitam um número fixo.', onde: { sel: '#btNovo' } },
        { t: 'O equipamento', txt: 'Na aba Equipamento do inimigo: escreva uma peça (os bônus, as barras, as defesas específicas) ou traga do catálogo da aba Itens. Cada peça diz se vem equipada e a chance de cair no saque. Nas Cenas, cada token liga e desliga as peças dele, no painel.', onde: { sel: '#btNovo' } },
        { t: 'A dificuldade', txt: 'O “?” ao lado da dificuldade, na bandeja, mostra a conta: o poder de cada inimigo e de cada personagem (a soma dos cinco atributos finais, com o equipamento), os totais, a porcentagem e as faixas.', onde: { sel: '#bandeja', nada: 'A bandeja aparece quando um inimigo entra no encontro (o “+” da carta).' } },
      ],
      jogador: [],
    },
    itens: {
      mestre: [
        { t: 'O catálogo', txt: 'Os itens da bolsa (poção, bomba, runa, munição, material) e os equipamentos, com o preço. “Dar a…” põe o item na ficha de alguém, com Desfazer.', onde: { sel: '#aba-catalogo' } },
        { t: 'As lojas', txt: 'Cada loja fica num lugar do Mapa-múndi, com o preço e o estoque de cada item. Quando o grupo de um jogador para no hexágono desse lugar, a aba Loja aparece para ele. Quem anda com cada grupo você marca no painel do grupo, no Mapa-múndi.', onde: { sel: '#aba-lojas' } },
        { t: 'As receitas', txt: 'O que entra (os ingredientes), o que sai e, se quiser, um teste. Na falha, o padrão é perder os ingredientes; você pode pôr dano numa barra ou uma condição. Com “Só você” marcado, a bancada não mostra a receita.', onde: { sel: '#aba-receitas' } },
        { t: 'As compras', txt: 'Cada compra fica no Jornal, em “Compras nas lojas”, com “Desfazer a compra”.' },
      ],
      jogador: [],
    },
    loja: {
      mestre: [
        { t: 'A loja por perto', txt: 'As lojas no lugar em que o grupo está, com o que cada uma vende.', onde: { sel: '#meio' } },
      ],
      jogador: [
        { t: 'A loja por perto', txt: 'Esta aba aparece quando o grupo do seu personagem para no lugar de uma loja do Mapa-múndi.', onde: { sel: '#meio' } },
        { t: 'Comprar', txt: 'Escolha a quantidade e “Comprar”: os lapros saem da ficha e o item vai para a bolsa. Cada compra tem Desfazer por 15 minutos.', onde: { sel: '#meio' } },
      ],
    },
    // (lote 575) Preparar → Time Skip
    timeskip: {
      mestre: [
        { t: 'Os planos do mundo', txt: 'O que cada grupo quer, em curto, médio e longo prazo, e quantos anos leva. O cartão conta quanto falta, pela data do Mapa-múndi.', onde: { sel: '[data-k="p:planos"]' } },
        { t: 'Dar o salto', txt: 'Escolha o dia, o mês e o ano. O site lembra o que ficou pronto no caminho, as idades novas e os relógios. “Mudar a data do mundo” muda só a data.', onde: { sel: '[data-k="p:salto"]' } },
        { t: 'A Genealogia', txt: 'Monte a sua fileira de dados: o que é, o dado e o que cada número quer dizer. Ela aparece no F2, na aba Genealogia. Você rola, e o site anota.', onde: { sel: '[data-k="p:gen"]' } },
        { t: 'A Abertura', txt: 'Uma tela cheia para todos: a data correndo, de 1 a 5 quadros com imagem e frase, os personagens entrando um por um e o nome da campanha. “Ver antes” mostra só a você. Em “Começar para todos”, você avança cada parte no botão.', onde: { sel: '[data-k="p:abre"]' } },
      ],
    },
    // (lote 31) o Escudo do mestre e as Pistas
    escudo: {
      mestre: [
        { t: 'Hoje e Preparar', txt: 'O Escudo abre em Hoje: a sessão em jogo (ou a próxima), com o passo de agora marcado, os relógios com − e +, e o que os passos ligam (o handout para mostrar, o NPC, o encontro). Preparar traz o Roteiro, os Relógios, os Handouts, os NPCs, os Encontros e os Mistérios.', onde: { sel: '#modoEsc' } },
        { t: 'Os mistérios', txt: 'Na aba Mistérios: “+ Caso” sorteia o culpado, o motivo e o método, os suspeitos (com álibi, segredo e o que cada um sabe) e três pistas para cada conclusão, com a pista falsa e a reviravolta. “Abrir à mesa” põe o caso nas Pistas de quem joga, com o mural do grupo; daí você entrega as pistas, mostra os suspeitos (com as respostas do interrogatório) e confirma ou não a acusação. “Gerar a cena do crime…” abre as Cenas com o caso.', onde: { sel: '[data-k="aba:misterios"]' } },
        { t: 'O roteiro', txt: 'Cada sessão é uma lista de passos. Ligue um passo a uma cena, a um lugar do Mapa-múndi, a um encontro do Bestiário, a um handout, a um relógio ou a um NPC: o botão do passo faz a ação.', onde: { sel: '[data-k="aba:roteiro"]' } },
        { t: 'Abrir e fechar a sessão', txt: '“Abrir a sessão” marca o começo. O botão do roteiro, na barra de cima, mostra os passos ao lado em qualquer aba. Ao fechar, você escolhe os passos que passam para a próxima e sai o resumo, que pode ir para o rascunho do Jornal.', onde: { sel: '[data-k="aba:roteiro"]' } },
        { t: 'Os relógios', txt: 'Um círculo com gomos que enchem conforme a ameaça avança. Clique num gomo para encher até ali. Os que você mostrar aparecem num cantinho das Cenas para os jogadores. Marcado “quando passa um dia”, o Mapa-múndi sugere avançar e você confirma.', onde: { sel: '[data-k="aba:relogios"]' } },
        { t: 'Handouts', txt: 'Imagem, carta ou puzzle. Na carta, escreva {{assim}} (ou selecione e “Esconder o trecho”) para um trecho que os jogadores veem como mancha; na imagem, arraste para esconder uma área. “Revelar” mostra aos poucos.', onde: { sel: '[data-k="aba:handouts"]' } },
        { t: 'Os puzzles', txt: 'Cifras, charadas, mecanismos (runas, alavancas, cadeado e placas), o quebra-cabeça de imagem e (lote 46) as palavras (cruzadas, caça-palavras, anagrama), os caminhos (labirinto, espelhos de luz, ligar os fios), a lógica (sudoku de runas, a pedra falsa, equilibrar os pratos, o tabuleiro deslizante) e a memória (pares, repetir a sequência). Sorteados com solução garantida, em fácil, médio ou difícil. A prévia é um teste jogável, com a resposta para você e “Dar uma dica (no teste)”.', onde: { sel: '[data-k="aba:handouts"]' } },
        // (lote 46)
        { t: 'As palavras dos puzzles', txt: 'Nas cruzadas, no caça-palavras e no anagrama: escolha o tema do banco (Taverna, Floresta, Masmorra, Mar, Magia, Guerra, Corte, Templo) e “Sortear outro” troca as palavras; “Escrever as minhas palavras” abre a lista para você trocar, tirar e pôr as suas, uma por linha, com a dica depois do traço.', onde: { sel: '[data-k="pz:tema"]', nada: 'Escolha um puzzle de palavras primeiro.' } },
        { t: 'O cronômetro e a dica', txt: 'Todo puzzle pode ter cronômetro (de 1 a 30 minutos): o tempo começa na entrega; acabou, conta um erro e o puzzle trava até você usar “Mais 2 minutos”. Em “Com os jogadores”, “Dar uma dica” ajuda conforme o puzzle: uma letra, os próximos passos, um espelho no lugar, um fio ligado, uma pedra descartada…', onde: { sel: '[data-k="pz:tempo"]', nada: 'Abra um puzzle primeiro.' } },
        { t: 'Acertar e errar', txt: 'No puzzle, “Ao acertar” revela parte de outro handout ou entrega outro; “Ao errar” faz um relógio andar. Uma porta das Cenas pode abrir com o puzzle: escolha a porta e ligue-a no painel dela.', onde: { sel: '[data-k="aba:handouts"]' } },
        { t: 'Entregar', txt: 'À mesa toda ou só a alguns. Quem recebe vê uma janela, e o handout fica guardado na aba Pistas dele. Depois de entregar: mandar a versão nova, dar uma dica, recomeçar o puzzle ou tirar dos jogadores.', onde: { sel: '#meio' } },
        // (lote 32) os NPCs e os encontros por bioma
        { t: 'Os NPCs', txt: '“Gerar NPC”: escolha a raça, o papel e onde ele vive, e saem três opções — o nome no estilo do povo dele, a aparência, o jeito, o que quer, o que esconde, o gancho e os números de ficha. Fique com uma e mude o que quiser; o ↻ sorteia outro só para aquele campo.', onde: { sel: '[data-k="aba:npcs"]' } },
        { t: 'As raças', txt: 'O botão Raças monta a lista da mesa: o estilo dos nomes (nórdico, élfico, anão…) e a aparência típica de cada raça e sub-raça. “Trazer as raças das fichas” começa pelas que já estão nas fichas.', onde: { sel: '[data-k="aba:npcs"]' } },
        { t: 'Ficha, token e roteiro', txt: 'No NPC aberto: “Virar ficha” cria a ficha dele nas Fichas; “Token na cena” põe o token na cena aberta; “Pôr no roteiro” liga o NPC a um passo da sessão (no painel do roteiro, o cartão dele abre ali mesmo).', onde: { sel: '#meio' } },
        { t: 'Encontros por bioma', txt: 'Uma tabela para cada bioma do Mapa-múndi: a chance e os resultados com peso — inimigos do Bestiário (com os dados da quantidade), um encontro guardado, um NPC sorteado na hora, um evento ou “nada”. “Sugerir do Bestiário” põe os inimigos com as tags do bioma. Onde a região tem a tabela dela, vale a da região.', onde: { sel: '[data-k="aba:encontros"]' } },
        { t: 'No Mapa-múndi', txt: 'O sorteio mostra a quantidade (com − e + antes de puxar) e a dificuldade contra os personagens do grupo; “Puxar para a cena” leva os inimigos às Cenas. Quando os grupos andam, o Mapa-múndi pergunta se sorteia — uma vez por dia, a cada tempo ou nunca, como você escolher aqui.', onde: { sel: '[data-k="aba:encontros"]' } },
      ],
      jogador: [],
    },
    // (lote 36) o Bestiário do clã: o livro de caça de cada clã
    livro: {
      mestre: [
        { t: 'O livro de cada clã', txt: 'Cada clã tem o livro dele: escolha o clã no alto. O livro começa trancado; com “Liberado para o clã”, quem tem personagem nos cargos do clã passa a ler.', onde: { sel: '#chLiberar', nada: 'Crie um clã na aba Clã: cada clã tem o livro dele.' } },
        { t: 'Uma página nova', txt: '“+ Página” cria uma criatura à mão. Do seu Bestiário, “Enviar ao livro do clã” (na gaveta do inimigo) manda o nome, a imagem, os números aproximados, as fraquezas e o saque. Tudo chega escondido do clã.', onde: { sel: '#btNova', nada: 'Crie um clã na aba Clã: cada clã tem o livro dele.' } },
        { t: 'Revelar o que o clã descobriu', txt: 'Na página, “Mostrar ao clã” mostra a página (o nome). Cada parte tem o botão dela: a ilustração, a descrição, o que sabemos, as fraquezas e o que deixa cair. O que não foi revelado aparece para o clã como tinta borrada, sem o conteúdo. Tudo tem Desfazer.', onde: { sel: '#pagEsq' } },
        { t: 'Editar a página', txt: 'O nome, a ilustração (um desenho a mão, como os do Gemini), a legenda a lápis, a descrição (a primeira letra vira a capitular), os números, as fraquezas e o saque. O que você muda aqui fica, mesmo se enviar de novo do Bestiário.', onde: { sel: '#btEditar', nada: 'O botão aparece com uma página aberta.' } },
        { t: 'Como o clã vê', txt: '“Como o clã vê” mostra o livro exatamente como chega a eles: só as páginas e as partes reveladas, com as anotações.', onde: { sel: '#vistas', nada: 'Crie um clã na aba Clã: cada clã tem o livro dele.' } },
        { t: 'As anotações do clã', txt: 'Quem é do clã anota na margem, com o nome do personagem. Você pode apagar qualquer anotação.', onde: { sel: '#pagEsq' } },
      ],
      jogador: [
        { t: 'O livro do clã', txt: 'O que o clã já descobriu de cada criatura. As partes borradas são o que ainda não se sabe: quando o clã descobrir, o mestre revela.', onde: { sel: '#livro' } },
        { t: 'Folhear', txt: 'As letras na beira do livro, “Anterior” e “Próxima” (ou as setas do teclado). A busca acha pelo nome, pelo texto e pelas anotações.', onde: { sel: '#busca' } },
        { t: 'Anotar na margem', txt: '“Anotar na margem…” deixa uma anotação na página, com o nome do seu personagem. Todo o clã lê; você muda ou apaga a sua quando quiser.', onde: { sel: '#btAnotar', nada: 'O botão aparece com uma página aberta.' } },
      ],
    },
    pistas: {
      mestre: [],
      jogador: [
        { t: 'As pistas', txt: 'O que o mestre entregou: imagens, cartas e puzzles, a mais nova primeiro. As manchas são trechos que o mestre ainda não revelou.', onde: { sel: '#meio' } },
        { t: 'Os puzzles', txt: 'Quem recebeu resolve junto: cada lance aparece para os outros na hora. Em vários puzzles errar conta (a charada, o cadeado, as placas, o anagrama, o sudoku, as balanças, os pares, a sequência), e o mestre pode ter ligado alguma coisa a isso. Alguns têm cronômetro: quando acaba, o puzzle trava até o mestre dar mais tempo.', onde: { sel: '#meio' } },
        { t: 'Achar', txt: 'A busca e os filtros (Novas, Puzzles), no alto.', onde: { sel: '#busca' } },
        { t: 'Os casos e o mural', txt: 'Quando o mestre abre um mistério, ele aparece em Casos: as pistas viram cartões presos no mural do grupo. Arrastem os cartões, liguem com fio o que se conecta (“Ligar com fio”, depois dois cartões) e colem notas. Ao lado, os suspeitos e o que cada um disse no interrogatório. “Acusar…” aponta o culpado; o mestre diz se acertaram.', onde: { sel: '#vista', nada: 'Os casos aparecem quando o mestre abre um mistério para a mesa.' } },
      ],
    },
  };
  // (lote 142) a Bancada: os minigames de ofício, na Sessão
  G.bancada = {
    mestre: [
      { t: 'A Bancada', txt: 'Minigames de alquimia, ferreiro e invenção, dois jeitos cada, do Fácil ao Lendário. O resultado (deu certo ou não, e a nota de 0 a 100) vai para a mesa ao vivo: você decide o que saiu.', onde: { sel: '#abas' } },
      { t: 'Mandar', txt: 'Escolha o personagem, o ofício, o jeito e o nível; se quiser, o dano da falha (sai do HP) e um recado. Aparece na aba Pedidos de quem joga; o resultado volta aqui.', onde: { sel: '#aba-mandar' } },
      { t: 'Ao vivo e Regras', txt: 'Ao vivo: quem está jogando agora e os últimos resultados. Regras: se os jogadores podem abrir sozinhos, até que nível e o dano de cada nível.', onde: { sel: '#aba-regras' } },
    ],
    jogador: [
      { t: 'A Bancada', txt: 'Escolha o ofício, o jeito e o nível e jogue o minigame. O resultado vai para a mesa; o mestre diz o que saiu. Falhar pode machucar (o mestre avisa antes).', onde: { sel: '#aba-jogar' } },
      { t: 'Pedidos', txt: 'Os minigames que o mestre mandou para o seu personagem.', onde: { sel: '#aba-pedidos' } },
    ],
  };
  window.TC_GUIA = { abas: G };
})();
