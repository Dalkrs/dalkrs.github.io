/* ---------------------------------------------------------------
   10g. INTERIOR — a planta de dentro de um prédio (lote 7)
   Dois cliques no marcador de Entrada de um prédio da cidade abrem "Gerar o interior": o tipo do prédio e o estilo já
   vêm escolhidos (dá para trocar), a prévia mostra a planta e "Gerar outro" sorteia de novo. Uma Entrada que o mestre
   pôs à mão (sem prédio gerado) também gera: aí ele escolhe o tamanho. A planta tem o dobro das
   medidas do prédio (cada quadrado da cidade vira dois por dois), é dividida em salas conforme o tipo (a taverna com o
   salão, a cozinha e os quartos; o templo com a nave e a sacristia; a casa do senhor com o salão, a biblioteca, os
   quartos e a cozinha…), com uma porta entre as salas, janelas nas paredes de fora e os móveis de cada sala, no estilo
   do lugar. Sai uma cena nova, dentro da de fora (na lista de cenas), com a Saída junto da porta de entrada levando de
   volta; o marcador fica ligado à cena nova. Nada sai escrito.
   --------------------------------------------------------------- */
const Interior = (() => {
  // as salas de cada tipo: a primeira é a da porta de entrada; min: quantas no mínimo; grande: a sala da porta fica com
  // a faixa da frente, inteira (essa parte da largura ou do fundo), e não se divide mais (o salão, a nave, a forja)
  const PLANTAS = {
    casa: { n: 'Casa', salas: ['sala', 'quarto', 'banheiro', 'cozinha'], min: 3 },      // (lote 128: o banheiro)
    loja: { n: 'Loja', salas: ['loja', 'deposito', 'quarto'], min: 2 },
    taverna: { n: 'Taverna', salas: ['salao', 'cozinha', 'despensa', 'quarto'], min: 3, grande: 0.58 },      // (lote 277: a despensa atrás da cozinha; os quartos dos hóspedes ficam no andar de cima)
    // (lote 557) três casas diferentes: só beber, beber e dormir, só dormir
    tavernaInn: { n: 'Taverna com hospedagem', salas: ['salao', 'cozinha', 'despensa', 'quarto'], min: 3, grande: 0.58 },
    hospedaria: { n: 'Estalagem (só quartos)', salas: ['atendimento', 'quarto', 'banheiro'], min: 1, corr: 'q' },
    ferraria: { n: 'Ferraria', salas: ['forja', 'deposito'], min: 2, grande: 0.62 },
    armazem: { n: 'Armazém', salas: ['armazem', 'escritorio', 'deposito'], min: 1, grande: 0.72 },      // (lote 288: a faixa dos fundos vira escritório e depósito)
    templo: { n: 'Templo', salas: ['nave', 'sacristia'], min: 2, grande: 0.72 },
    senhor: { n: 'Casa do senhor', salas: ['nobre', 'biblioteca', 'quarto', 'banheiro', 'cozinha', 'quarto'], min: 4, grande: 0.42 },
    quartel: { n: 'Quartel', salas: ['refeitorio', 'dormitorio', 'arsenal'], min: 3 },
    // (lote 189) o apotecário (a botica na frente, o laboratório e o quarto atrás) e a casa noturna (o salão fino na
    // frente; as alcovas finas, o escritório da madame e as alcovas sujas dos fundos atrás)
    apotecario: { n: 'Apotecário', salas: ['botica', 'laboratorio', 'quarto'], min: 2, grande: 0.55 },
    bordel: { n: 'Casa noturna', salas: ['salaoNoturno', 'alcova', 'alcova', 'escritorioMadame', 'alcovaFundos', 'alcovaFundos', 'cozinha'], min: 4, grande: 0.42 },
    // (lote 369) os prédios novos: a biblioteca, a torre do mago, a cadeia, o estábulo, a casa de banhos, a enfermaria e a guilda
    biblioteca: { n: 'Biblioteca', salas: ['biblioteca', 'leitura', 'escritorio', 'deposito'], min: 2, grande: 0.6 },
    magoTorre: { n: 'Torre do mago', salas: ['laboratorio', 'biblioteca', 'observatorio', 'quarto'], min: 3 },
    cadeia: { n: 'Cadeia', salas: ['guarda', 'cela', 'cela', 'cela', 'arsenal'], min: 3, grande: 0.4 },
    estabulo: { n: 'Estábulo', salas: ['baia', 'baia', 'baia', 'selaria'], min: 2 },
    banhos: { n: 'Casa de banhos', salas: ['banhos', 'vestiario', 'banheiro'], min: 2, grande: 0.6 },
    enfermaria: { n: 'Enfermaria', salas: ['enfermaria', 'botica', 'quarto'], min: 2, grande: 0.6 },
    guilda: { n: 'Guilda', salas: ['salao', 'reuniao', 'escritorio', 'arsenal'], min: 3, grande: 0.5 },
    // (lote 534) o corredor no meio, da porta ao fundo, e as portas dos dois lados (corr: 'q' quartos, 'a' apartamentos)
    quartos: { n: 'Prédio de quartos', salas: ['corredor', 'quarto', 'banheiro'], min: 1, corr: 'q' },
    apartamentos: { n: 'Prédio de apartamentos', salas: ['corredor', 'sala', 'quarto', 'cozinha', 'banheiro'], min: 1, corr: 'a' },
    // (lote 7, parte 4b) o navio: a planta vem do Navio (do tamanho do convés, com o porão e as cabines)
    navio: { n: 'Navio', salas: ['capitao', 'cabine', 'porao', 'alojamento', 'paiol'], min: 1, so: true, planta: o => Navio.planta(Object.assign({}, o, { tipo: 'navio' })) },
    // (lote 7, parte 4b) as moradias da tribo: a planta vem da Tribo (uma sala só, redonda nas tendas, nas iurtes e nos
    // iglus, com a fogueira no meio, as peles e os baús); fogo: a fogueira já ilumina (nenhuma luz da sala à noite)
    tenda: { n: 'Tenda', salas: ['tenda'], min: 1, so: true, fogo: true, planta: o => Tribo.planta(o) },
    iurte: { n: 'Iurte', salas: ['iurte'], min: 1, so: true, fogo: true, planta: o => Tribo.planta(o) },
    iglu: { n: 'Iglu', salas: ['iglu'], min: 1, so: true, fogo: true, planta: o => Tribo.planta(o) },
    cabana: { n: 'Cabana', salas: ['cabana'], min: 1, so: true, fogo: true, planta: o => Tribo.planta(o) },
    palafita: { n: 'Palafita', salas: ['cabana'], min: 1, so: true, fogo: true, planta: o => Tribo.planta(o) },
  };
  const DO_VILAREJO = { capela: 'templo', estalagem: 'tavernaInn', celeiro: 'armazem', moinho: 'armazem', estabulo: 'armazem', torre: 'quartel', guarita: 'quartel', banhos: 'casa', guilda: 'loja', escola: 'casa' };      // (lote 61: os prédios novos usam a planta mais parecida)
  const TIPOS_I = Object.keys(PLANTAS).filter(k => !PLANTAS[k].so);      // (o navio e as moradias da tribo só aparecem no marcador deles)
  // os móveis de cada sala, na ordem em que entram (o tapete que vem primeiro fica por baixo da mesa); com "#", uma
  // arrumação: o estrado do altar, a colunata, os bancos e a pia de água benta da nave; o balcão no fundo da taverna e
  // da loja; o palquinho do bardo; a mesa alta no estrado do salão nobre e as colunas; a tina da forja; o alçapão do
  // porão no armazém. O estrado, o palco, a pia, a tina e o alçapão são áreas de terreno (com a altura ou a fundura)
  const MOVEIS = {
    sala: ['tapete', 'mesa', 'cadeira', 'cadeira', 'estante', 'bau', 'poltrona', 'comoda', 'quadro', 'cesto'],
    quarto: ['cama', 'bau', 'vela', 'tapete', 'armario', 'penteadeira', 'comoda'],
    banheiro: ['banheira', 'latrina', 'lavatorio', 'espelho', 'toalheiro', 'tina'],      // (lote 128) se a banheira não cabe, a tina
    // (lote 54: os sacos de grãos e as frutas na cozinha, na loja e no depósito; o quadro de missões na taverna; o troféu
    //  no salão nobre; a pedra de amolar e os lingotes na forja; o atril no templo e na biblioteca; o boneco e o alvo no
    //  arsenal do quartel; a cortina na sacristia)
    cozinha: ['fogao', 'piaCozinha', 'mesa', 'barril', 'jarro', 'sacos', 'prateleiraPanelas', 'pilhaLenha', 'cesto', 'frutas'],      // (lote 148: o fogão a lenha, a pia e as panelas)
    loja: ['#balcao', 'estante', 'estante', 'caixote', 'barril', 'jarro', 'frutas', 'sacos', 'balanca', 'cesto', 'rolosTecido'],
    deposito: ['caixote', 'barril', 'caixote', 'estante', 'barril', 'sacos', 'cesto', 'tonel'],
    salao: ['#balcao', '#palco', '#rodas', 'mesa', 'cadeira', 'cadeira', 'mesa', 'cadeira', 'cadeira', 'barril', 'mesa', 'cadeira', 'lareira', 'quadroMissoes', 'chopeira', 'mesaJogo', 'canecas'],      // (lote 284: a lareira no lugar do braseiro)
    corredor: ['tapete', 'vela', 'candelabro'],      // (lote 284) o corredor dos quartos, no andar de cima
    nobre: ['#mesaAlta', 'tapete', 'cadeira', 'cadeira', '#colunas', 'estatua', 'estatua', 'braseiro', 'estante', 'trofeu', 'sofa', 'poltrona', 'aparador', 'vasoGrande', 'relogioPe', 'quadro'],      // (lote 148: o sofá, a poltrona, o aparador e o vaso)
    forja: ['braseiro', 'bigorna', '#tina', 'barril', 'caixote', 'bigorna', 'rebolo', 'lingotes', 'fole', 'carvao', 'armaduraSuporte', 'cavaleteArmas'],
    armazem: ['#alcapao', 'caixote', 'caixote', 'barril', 'estante', 'barril', 'caixote', 'jarro', 'barril', 'sacos', 'sacos'],
    escritorio: ['escrivaninha', 'cadeira', 'estante', 'bau', 'pilhaLivros', 'relogioPe'],
    nave: ['altar', 'estatua', 'estatua', 'vela', 'vela', '#estrado', '#colunata', '#bancos', '#pia', 'atril', 'incensario', 'oferendas'],
    sacristia: ['estante', 'bau', 'vela', 'cortina', 'armario', 'calice'],
    biblioteca: ['#estantes', 'estante', 'estante', 'estante', 'mesa', 'cadeira', 'vela', 'atril', 'estante', 'pilhaLivros', 'globoCeleste', 'poltrona'],
    dormitorio: ['#camas', 'beliche', 'beliche', 'cama', 'cama', 'bau', 'bau', 'armario', 'beliche'],
    arsenal: ['estante', 'caixote', 'bau', 'estante', 'boneco', 'alvo', 'armaduraSuporte', 'cavaleteArmas', 'posteEscudos'],
    refeitorio: ['mesa', 'banco', 'banco', 'mesa', 'banco', 'banco', 'barril', 'canecas'],
    // (lote 141) os andares de cima, o porão e a base secreta
    sotao: ['bau', 'caixote', 'cestoRoupa', 'caixote', 'chamine', 'estatua'],
    adega: ['prateleiraVinho', 'tonel', 'barril', 'barril', 'prateleiraVinho', 'vela', 'tonel'],
    despensa: ['barril', 'sacos', 'caixote', 'estante', 'jarro', 'sacos'],
    galeria: ['tapete', 'estatua', 'estatua', 'candelabro', 'trofeu', 'estatua', 'quadro', 'vasoGrande'],
    cela: ['grilhoes', 'catre', 'balde', 'feno'],
    reuniao: ['mesaGuerra', 'cadeira', 'cadeira', 'cadeira', 'cadeira', 'estante', 'candelabro'],
    laboratorio: ['alambique', 'caldeirao', 'estante', 'jarro', 'vela', 'bau', 'quadroRunas', 'cristalVidencia'],
    cofre: ['cofre', 'cofre', 'bau', 'lingotes', 'sacos', 'sacoOuro'],
    // (lote 189) o apotecário e a casa noturna
    botica: ['#balcao', 'estante', 'estante', 'vasinhosErvas', 'jarro', 'balanca', 'cesto', 'pilhaLivros', 'sacos'],
    salaoNoturno: ['#palcoPole', '#balcao', '#rodas', 'diva', 'diva', 'poltronaVeludo', 'mesinhaTacas', 'mesinhaTacas', 'poltronaVeludo', 'piano', 'narguile', 'velasCor', 'cortinaVeludo', 'mesinhaTacas'],
    alcova: ['camaDossel', 'baciaJarro', 'biomboSeda', 'velaCor', 'tapete'],
    alcovaFundos: ['colchaoChao', 'balde', 'garrafasChao', 'vela'],
    escritorioMadame: ['mesa', 'cadeira', 'livroCaixa', 'quadroChaves', 'cofre', 'cartasClientes', 'poltronaVeludo', 'candelabroCor'],
    tunel: ['tunel', 'escombros', 'caixote', 'lampiao'],
    // (lote 369) as salas dos prédios novos
    leitura: ['tapete', 'poltrona', 'poltrona', 'mesa', 'pilhaLivros', 'candelabro', 'estante', 'globoCeleste'],
    observatorio: ['telescopio', 'globoCeleste', 'mesa', 'cadeira', 'quadroRunas', 'cristalVidencia', 'pergaminhosVoando', 'estante'],
    guarda: ['mesa', 'cadeira', 'cadeira', 'molhoChaves', 'estante', 'quadroAvisos', 'lampiao', 'armaduraSuporte'],
    baia: ['feno', 'cocho', 'cavalo', 'balde', 'feno'],
    selaria: ['estante', 'bau', 'caixote', 'sacos', 'pilhaLenha', 'mourao'],
    banhos: ['#piscina', 'banheira', 'banheira', 'tina', 'toalheiro', 'vasoGrande', 'banquinho', 'espelho', 'jarrosAgua'],
    vestiario: ['banco', 'armario', 'cestoRoupa', 'toalheiro', 'espelho', 'biomboPano'],
    // (lote 539) os cômodos dos modelos de planta novos
    atendimento: ['#balcao', 'tapete', 'bancoPedra', 'quadroAvisos', 'pilhaLivros', 'candelabro', 'vasoGrande', 'globoCeleste'],
    passagem: ['lampiao', 'feno', 'balde', 'cocho', 'cordaGancho', 'sacos'],
    patio: ['#jardim', 'arvore', 'floreira', 'bancoPedra', 'flores', 'floreira', 'arbusto', 'bancoPedra', 'flores', 'posteLampiao', 'arbusto', 'vasoGrande'],
    patioServico: ['#poco', 'pilhaLenha', 'caixote', 'barril', 'carrinhoMao', 'caixote', 'posteLampiao', 'tonel', 'sacos', 'cesto', 'pilhaPedras'],
    patioTreino: ['boneco', 'alvo', 'cavaleteArmas', 'boneco', 'posteEscudos', 'alvo', 'pesos', 'boneco', 'posteLampiao', 'bancoPedra'],
    horto: ['#jardim', 'canteiro', 'canteiro', 'vasinhosErvas', 'canteiro', 'floreira', 'bancoPedra', 'canteiro', 'vasinhosErvas', 'arbusto', 'colmeia', 'canteiro'],
    vao: [],
    vestibulo: ['tapete', 'poltronaVeludo', 'vasoGrande', 'espelho', 'candelabroCor', 'quadro', 'poltronaVeludo', 'relogioPe'],
    salaReservada: ['tapete', 'diva', 'mesinhaTacas', 'poltronaVeludo', 'narguile', 'velasCor', 'cortinaVeludo', 'mesaJogo'],
    camarim: ['penteadeira', 'espelho', 'araraFigurinos', 'biomboSeda', 'cestoRoupa', 'penteadeira', 'poltronaVeludo', 'velaCor'],
    capela: ['estatua', 'vela', 'oferendas', 'bancoIgreja', 'candelabro', 'vela'],
    oficina: ['bancada', 'estante', 'caixote', 'rebolo', 'banquinho', 'lampiao', 'caixote'],
    enfermaria: ['#camas', 'catre', 'catre', 'catre', 'catre', 'lavatorio', 'estante', 'jarro', 'balde', 'biomboPano', 'catre'],
    // (lote 556) os cômodos da biblioteca de plantas
    lar: ['lareiraEspeto', 'mesa', 'cadeira', 'cadeira', 'banco', 'pilhaLenha', 'cesto', 'prateleiraPanelas', 'barril', 'cadeiraBalanco', 'jarro', 'sacos'],
    casebre: ['cama', 'lareiraEspeto', 'mesa', 'banquinho', 'banquinho', 'bau', 'catre', 'pilhaLenha', 'balde', 'cesto', 'sacos'],
    varanda: ['cadeiraBalanco', 'floreira', 'bancoPedra', 'pilhaLenha', 'vasoGrande', 'floreira', 'banquinho', 'posteLampiao'],
    padaria: ['fornoBarro', 'bancada', 'fornoBarro', 'sacos', 'sacos', 'pilhaLenha', 'mesa', 'cesto', 'jarro', 'barril', 'moinhoMao'],
    atelie: ['tear', 'rolosTecido', 'bancada', 'araraFigurinos', 'banquinho', 'espelho', 'rolosTecido', 'mesa', 'cadeira', 'cesto'],
    ferrador: ['mourao', 'cavalo', 'feno', 'bigorna', 'balde', 'mourao', 'rodaCarroca', 'cocho'],
    carvoaria: ['carvao', 'pilhaLenha', 'carvao', 'pilhaLenha', 'tocoMachado', 'carvao', 'cesto', 'carrinhoMao'],
    secagem: ['vasinhosErvas', 'cordaGancho', 'estante', 'vasinhosErvas', 'bancada', 'cesto', 'vasinhosErvas', 'sacos', 'moinhoMao', 'jarro'],
    palheiro: ['feno', 'feno', 'feno', 'ferramentasFazenda', 'feno', 'sacos', 'escadaMao', 'feno', 'carrinhoMao'],
    eira: ['ferramentasFazenda', 'sacos', 'cesto', 'arado'],
    cocheira: ['carruagem', 'rodaCarroca', 'caixote', 'barril', 'lampiao', 'cordaGancho', 'rodaCarroca'],
    picadeiro: ['mourao', 'cavalo', 'cavalo', 'bebedouro', 'mourao', 'feno', 'mourao'],
    // (lote 557) os cômodos da segunda parte da biblioteca
    patioMesas: ['mesaJardim', 'mesaJardim', 'barril', 'posteLampiao', 'mesaJardim', 'arvore', 'floreira', 'bancoPedra', 'tonel', 'flores'],
    reservado: ['mesa', 'cadeira', 'cadeira', 'cadeira', 'velaCor', 'cortina', 'canecas'],
    salaJogos: ['mesaJogo', 'cadeira', 'cadeira', 'mesaJogo', 'cadeira', 'cadeira', 'alvo', 'canecas', 'barril', 'mesaJogo'],
    cervejaria: ['caldeirao', 'tonel', 'tonel', 'caldeirao', 'barril', 'sacos', 'tonel', 'balde', 'pilhaLenha', 'barril'],
    palcoSala: ['palcoCortina', 'alaude', 'tambor', 'harpa', 'mascaras', 'banquinho', 'caixote'],
    lavanderia: ['tinaLavar', 'varal', 'cesto', 'tinaLavar', 'cestoRoupa', 'balde', 'jarrosAgua'],
    portico: ['coluna', 'estatua', 'coluna', 'braseiro', 'vasoGrande', 'coluna', 'bancoPedra', 'coluna'],
    colunas: ['coluna', 'coluna', 'coluna', 'coluna', 'braseiro', 'estatua', 'coluna', 'coluna', 'incensario'],
    santuario: ['altar', 'estatua', 'braseiro', 'oferendas', 'incensario', 'candelabro', 'vela', 'vela'],
    batisterio: ['pia', 'bancoPedra', 'jarrosAgua', 'candelabro', 'toalheiro', 'vela'],
    oferendas: ['oferendas', 'bau', 'vasoGrande', 'oferendas', 'estante', 'candelabro', 'sacos'],
    cripta: ['sarcofago', 'nichoOssos', 'vela', 'caixao', 'candelabro', 'sarcofago'],
    quartoSenhor: ['camaDossel', 'tapete', 'armario', 'penteadeira', 'comoda', 'bau', 'candelabro', 'poltrona', 'espelho'],
    criados: ['catre', 'catre', 'catre', 'bau', 'lavatorio', 'cestoRoupa', 'vela'],
    salaJantar: ['tapete', 'mesa', 'cadeira', 'cadeira', 'cadeira', 'cadeira', 'aparador', 'candelabro', 'quadro', 'mesa', 'cadeira', 'cadeira', 'vasoGrande'],
    musica: ['piano', 'harpa', 'alaude', 'poltrona', 'sofa', 'tapete', 'candelabro', 'banquinho'],
    treino: ['boneco', 'alvo', 'pesos', 'cavaleteArmas', 'tapeteLuta', 'boneco', 'posteEscudos', 'bancoPedra'],
    missoes: ['quadroMissoes', 'mesaGuerra', 'cadeira', 'cadeira', 'quadroAvisos', 'estante', 'mapaParede', 'candelabro'],
    auditorio: ['podio', 'banco', 'banco', 'banco', 'banco', 'banco', 'banco', 'candelabro', 'quadroAvisos', 'banco', 'banco'],
    comandante: ['escrivaninha', 'cadeira', 'mapaParede', 'cama', 'bau', 'estante', 'estandarte', 'armaduraSuporte'],
    scriptorium: ['escrivaninha', 'cadeira', 'escrivaninha', 'cadeira', 'atril', 'pilhaLivros', 'vela', 'estante', 'papeis'],
    arquivo: ['estante', 'estante', 'caixote', 'pilhaLivros', 'estante', 'papeis', 'mesa', 'cadeira'],
    circulo: ['circulo', 'runasChao', 'velasCor', 'pilarEnergia', 'atril', 'cristalVidencia', 'velasCor'],
    estufa: ['canteiro', 'vasinhosErvas', 'canteiro', 'florCarnivora', 'arbusto', 'canteiro', 'balde', 'flores', 'cogumelos'],
    portalSala: ['portalArcano', 'pilarEnergia', 'runasChao', 'pilarEnergia', 'orbe', 'quadroRunas'],
    interrogatorio: ['mesaInterrogatorio', 'cadeira', 'grilhoes', 'lampiao', 'balde', 'estante'],
    tribunal: ['podio', 'mesa', 'cadeira', 'banco', 'banco', 'banco', 'banco', 'estandarte', 'candelabro'],
    caldario: ['#piscina', 'braseiro', 'bancoPedra', 'jarrosAgua', 'toalheiro', 'braseiro', 'banheira'],
    massagem: ['catre', 'toalheiro', 'vasinhosErvas', 'catre', 'biomboPano', 'velaCor'],
    sauna: ['braseiro', 'bancoPedra', 'bancoPedra', 'balde', 'pilhaLenha', 'braseiro', 'bancoPedra'],
    fornalhaSala: ['fornalha', 'pilhaLenha', 'carvao', 'balde', 'pilhaLenha', 'carrinhoMao'],
    banhoPrivado: ['banheira', 'toalheiro', 'banquinho', 'espelho', 'velaCor', 'tina'],
    cirurgia: ['mesaLonga', 'bancada', 'lavatorio', 'estante', 'balde', 'lampiao', 'biomboPano'],
    isolamento: ['catre', 'lavatorio', 'balde', 'vela', 'biomboPano'],
    morgue: ['caixao', 'caixao', 'mesaLonga', 'lampiao', 'balde', 'caixao'],
  };
  // (lote 539) o que se repete numa sala grande
  const REPETE = { guarda: ['mesa', 'cadeira', 'cadeira', 'armaduraSuporte', 'cavaleteArmas', 'banco'], nobre: ['poltrona', 'vasoGrande', 'estante', 'sofa'], botica: ['estante', 'estante', 'vasinhosErvas', 'jarro', 'estante', 'cesto'], loja: ['estante', 'caixote', 'estante', 'barril', 'rolosTecido', 'cesto'], deposito: ['caixote', 'barril', 'estante', 'caixote', 'sacos', 'tonel'], armazem: ['caixote', 'barril', 'caixote', 'estante', 'sacos', 'tonel'],
    biblioteca: ['estante', 'estante', 'mesa', 'cadeira', 'cadeira', 'poltrona', 'estante'], leitura: ['mesa', 'cadeira', 'cadeira', 'poltrona', 'estante'], laboratorio: ['estante', 'bancada', 'caldeirao', 'alambique', 'estante'], refeitorio: ['mesa', 'banco', 'banco', 'mesa', 'banco'], forja: ['bigorna', 'caixote', 'bancada', 'barril'],
    patioMesas: ['mesaJardim', 'barril', 'floreira'], salaJogos: ['mesaJogo', 'cadeira', 'cadeira'], cervejaria: ['tonel', 'barril', 'tonel'], colunas: ['coluna', 'coluna'], portico: ['coluna', 'vasoGrande'], salaJantar: ['mesa', 'cadeira', 'cadeira', 'aparador'], treino: ['boneco', 'alvo', 'cavaleteArmas'], auditorio: ['banco', 'banco', 'banco'], arquivo: ['estante', 'estante', 'caixote'], estufa: ['canteiro', 'arbusto'], tribunal: ['banco', 'banco'], cripta: ['sarcofago', 'nichoOssos'], sauna: ['bancoPedra'], enfermaria: ['catre', 'catre', 'biomboPano'], cela: ['catre', 'grilhoes'], nave: ['banco', 'banco', 'candelabro'], salao: ['mesa', 'cadeira', 'cadeira', 'banco'], palheiro: ['feno', 'feno', 'sacos'], cocheira: ['carroca', 'caixote', 'barril'], picadeiro: ['mourao', 'cavalo'], padaria: ['bancada', 'sacos', 'cesto'], atelie: ['tear', 'rolosTecido', 'bancada'], carvoaria: ['carvao', 'pilhaLenha'], secagem: ['vasinhosErvas', 'estante', 'cesto'],
    vestibulo: ['bancoPedra', 'vasoGrande', 'poltronaVeludo'], atendimento: ['bancoPedra', 'estante', 'vasoGrande'], sala: ['poltrona', 'estante', 'vasoGrande'], arsenal: ['cavaleteArmas', 'estante', 'caixote', 'posteEscudos'], patioTreino: ['boneco', 'alvo', 'cavaleteArmas'], patioServico: ['caixote', 'barril', 'pilhaLenha', 'sacos'] };
  // perto de quê cada móvel gosta de ficar (a cadeira junto da mesa, o baú e a vela junto da cama, as estátuas junto do altar)
  const PERTO = { cadeira: ['mesa', 'mesaGuerra'], banco: ['mesa'], vela: ['altar', 'cama', 'mesa'], bau: ['cama'], estatua: ['altar'], bigorna: ['braseiro'], jarro: ['braseiro', 'mesa'] };
  // o estilo troca alguns móveis e põe outros
  const TROCA = { oriental: { cadeira: 'almofada', vela: 'lanterna' }, desertico: { cadeira: 'almofada' }, anao: { vela: 'braseiro' } };
  const EXTRA = { nordico: { sala: 'fogueira', salao: 'fogueira', nobre: 'fogueira' }, elfico: { sala: 'flores', quarto: 'flores', salao: 'flores', nobre: 'flores' }, desertico: { sala: 'jarro', quarto: 'tapete' }, oriental: { sala: ['lanterna', 'tatame', 'bonsai'], quarto: ['tatame', 'biombo'], salao: ['lanterna', 'biombo'], nobre: ['lanterna', 'biombo', 'bonsai'] } };     // (lote 54: o tatame, o biombo e o bonsai)
  /* (lote 556) A RIQUEZA: 'p' (pobre), 'c' (comum) ou 'r' (rica). Escolhe os modelos de planta (ModelosPlanta.RIQ) e muda os móveis:
     na casa pobre o luxo sai e a cama vira catre; na rica entram o tapete, o quadro, o sofá */
  const RIQUEZAS = { p: 'Pobre', c: 'Comum', r: 'Rica' }, LUXO = /^(tapete|quadro|relogioPe|poltrona|sofa|aparador|penteadeira|espelho|estatua|trofeu|globoCeleste|vasoGrande|candelabro|cristaleira|toalheiro|banheira|comoda|poltronaVeludo|candelabroCor|floreira)$/, POBRE = { cama: 'catre', armario: 'cestoRoupa', cadeira: 'banquinho', estante: 'caixote' };
  const RICA = { sala: ['sofa', 'lareira', 'quadro', 'candelabro', 'piano'], quarto: ['camaCasal', 'poltrona', 'quadro', 'candelabro'], lar: ['aparador', 'quadro', 'candelabro'], cozinha: ['fogao', 'aparador', 'canecas'], corredor: ['quadro', 'vasoGrande'], escritorio: ['quadro', 'globoCeleste', 'poltrona'], loja: ['espelho', 'quadro', 'candelabro'], varanda: ['estatua'], galeria: ['floreira'] };
  const POR_RIQUEZA = new Set(Object.keys(PLANTAS).filter(k => !PLANTAS[k].so));      // (lote 557: todos os prédios)
  const riquezaDe = o => (/^[pcr]$/.test(o.q || '') ? o.q : ['p', 'c', 'c', 'r', 'c', 'p', 'r', 'c'][Math.floor(mulberry((((Number(o.seed) || 1) ^ 0x3c6ef372) >>> 0) || 1)() * 8) % 8]);
  // o piso de cada tipo (pelo tipo do vilarejo que mais se parece)
  const PISO_DE = { quartos: 'taverna', tavernaInn: 'taverna', hospedaria: 'taverna', apartamentos: 'casa', biblioteca: 'casa', magoTorre: 'casa', cadeia: 'ferraria', estabulo: 'armazem', banhos: 'capela', enfermaria: 'casa', guilda: 'taverna', apotecario: 'casa', bordel: 'taverna', casa: 'casa', loja: 'armazem', taverna: 'taverna', ferraria: 'ferraria', armazem: 'armazem', templo: 'capela', senhor: 'taverna', quartel: 'ferraria', navio: 'armazem' };
  const tipoValido = t => (PLANTAS[t] ? t : PLANTAS[DO_VILAREJO[t]] ? DO_VILAREJO[t] : 'casa');
  /* (lote 141) Os andares: as salas que o interior sabe mobiliar, os temas de cada andar e o da base secreta. */
  const TEMAS_CIMA = {
    quartos: { n: 'Quartos', lista: ['quarto', 'quarto', 'banheiro', 'quarto'] },
    servico: { n: 'Serviço', lista: ['cozinha', 'despensa', 'deposito', 'quarto'] },
    trabalho: { n: 'Trabalho', lista: ['escritorio', 'biblioteca', 'deposito'] },
    luxo: { n: 'Luxo', lista: ['nobre', 'galeria', 'biblioteca', 'banheiro'] },
    quartel: { n: 'Quartel', lista: ['dormitorio', 'refeitorio', 'arsenal', 'dormitorio'] },
    sotao: { n: 'Sótão', lista: ['sotao', 'deposito'] },
    saloes: { n: 'Salas reservadas', lista: ['reservado', 'salaJogos', 'reservado', 'deposito', 'reservado'] },
    senhorio: { n: 'Aposentos da família', lista: ['quartoSenhor', 'quarto', 'banheiro', 'biblioteca', 'quarto'] },
    clero: { n: 'Celas dos sacerdotes', lista: ['quarto', 'biblioteca', 'quarto', 'quarto', 'capela'] },
    // (lote 539) os andares que combinam com cada prédio
    moradia: { n: 'Moradia do dono', lista: ['sala', 'cozinha', 'quarto', 'quarto', 'banheiro'] },
    noturno: { n: 'Alcovas', lista: ['alcova', 'alcova', 'camarim', 'alcova', 'banheiro', 'alcova'] },
    acervo: { n: 'Livros e leitura', lista: ['biblioteca', 'leitura', 'escritorio', 'biblioteca'] },
    estudo: { n: 'Estudo', lista: ['observatorio', 'laboratorio', 'biblioteca', 'quarto'] },
    celas: { n: 'Celas', lista: ['cela', 'cela', 'guarda', 'cela'] },
    leitos: { n: 'Leitos', lista: ['enfermaria', 'enfermaria', 'quarto', 'banheiro'] },
    deposito: { n: 'Depósito', lista: ['deposito', 'armazem', 'despensa'] },
  };
  const TEMAS_PORAO = {
    adega: { n: 'Adega e despensa', lista: ['adega', 'despensa', 'deposito'] },
    celas: { n: 'Celas', lista: ['cela', 'cela', 'deposito'] },
    deposito: { n: 'Depósito', lista: ['deposito', 'deposito', 'adega'] },
  };
  const BASE_I = ['reuniao', 'arsenal', 'dormitorio', 'laboratorio', 'cofre', 'cela', 'tunel'];
  let ultTerreo = [], ultFaltou = [];      // (lote 591) as salas do térreo da última planta (o que a janela mostra enquanto ninguém mexe)
  const catDe = tipo => ({
    terreo: () => ultTerreo, faltou: () => ultFaltou, salas0: Object.keys(MOVEIS).filter(k => !ModelosPlanta.DAPLANTA.test(k)),
    salas: Object.keys(MOVEIS), cima: TEMAS_CIMA, porao: TEMAS_PORAO, base: BASE_I,
    padrao: (n, N) => (n < 0 ? (tipo === 'quartel' || tipo === 'cadeia' ? 'celas' : 'adega')
      : n === N && N >= 2 && tipo !== 'quartel' ? 'sotao'
        : { taverna: 'moradia', templo: 'clero', loja: 'moradia', apotecario: 'moradia', ferraria: 'moradia', bordel: 'noturno', biblioteca: 'acervo', magoTorre: 'estudo', cadeia: 'celas', enfermaria: 'leitos', guilda: 'trabalho', estabulo: 'deposito' }[tipo] ? { taverna: 'moradia', templo: 'clero', loja: 'moradia', apotecario: 'moradia', ferraria: 'moradia', bordel: 'noturno', biblioteca: 'acervo', magoTorre: 'estudo', cadeia: 'celas', enfermaria: 'leitos', guilda: 'trabalho', estabulo: 'deposito' }[tipo]
        : tipo === 'quartel' ? 'quartel' : tipo === 'senhor' ? (n === 2 ? 'luxo' : 'senhorio') : tipo === 'armazem' ? 'deposito' : 'quartos'),
  });
  // o tamanho, para uma Entrada posta à mão (em quadrados de fora; a planta tem o dobro)
  // (lote 292) com o pixel, cabem prédios bem maiores: o enorme (24 × 20 quadrados) e o imenso (40 × 32: o palácio, a catedral)
  const TAMANHOS_I = { pequeno: { n: 'Pequeno', w: 4, h: 4 }, medio: { n: 'Médio', w: 6, h: 5 }, grande: { n: 'Grande', w: 8, h: 7 }, enorme: { n: 'Enorme', w: 12, h: 10 }, imenso: { n: 'Imenso', w: 20, h: 16 } };

  /* ================= a planta (conta pura) ================= */
  // o: { tipo, w, h, p (o lado da porta), estilo, f (forma), seed, andares (lote 141: a escolha da PlantaAndares) }
  const subS = (seed, k) => (((Math.imul(seed ^ 0x5bd1e995, 0x01000193 + k * 0x9e3779b1) >>> 0) ^ (k * 0x85ebca6b)) >>> 0) || (k + 1);
  const N0 = a => !!(a && a.cima);
  function gerar(o) {
    o = o || {};
    if (o.f === 'navio') return PLANTAS.navio.planta(o);
    if (PLANTAS[o.tipo] && PLANTAS[o.tipo].planta) return PLANTAS[o.tipo].planta(o);
    const tipo = tipoValido(o.tipo), cat = catDe(tipo);
    const a = o.andares ? PlantaAndares.normalizar(o.andares, cat) : null;
    if (POR_RIQUEZA.has(tipo)) o = Object.assign({}, o, { q: riquezaDe(o) }); else if (o.q) { o = Object.assign({}, o); delete o.q; }
    if (a && a.salas[0] && a.salas[0].length) o = Object.assign({}, o, { terreo: a.salas[0].slice() });      // (lote 591) as salas do térreo que o mestre escolheu
    if (!a || (!a.cima && !a.porao)) return gerar1(o, null);
    /* (lote 141) Os andares: todos do mesmo tamanho (as cenas ficam alinhadas: quem sobe aparece no mesmo lugar). As
       escadas: A e B (nos cantos de cima) se revezam subindo; C desce do térreo ao 1º porão; D, do 1º ao 2º (com a base,
       um alçapão escondido). */
    const W = clamp(Math.round(Number(o.w) || 4) * 2, 6, 40), H = clamp(Math.round(Number(o.h) || 4) * 2, 6, 40), seed = (Math.round(Number(o.seed)) >>> 0) || 1;
    let A = [W - 2, 1]; if (N0(a)) o = Object.assign({}, o, { comCima: true });
    const corpo = (o.recorte && gerar1(o, { nivel: 0, escadas: [] }).corpo) || [0, 0, W, H], [cX, cY, cW, cH] = corpo; A = [cX + cW - 2, cY + 1];      // (lote 556) as escadas ficam no corpo do prédio (os braços podem ter um andar só)
         // (lote 539) com andar de cima, a moradia sai do térreo
    const C = [cX + 1, cY + cH - 2], D = [cX + cW - 2, cY + cH - 2];
    const esc = (c, para, de, oc) => ({ x: c[0], y: c[1], para, de, oculto: !!oc });
    const N = a.cima, P = a.porao;
    /* (lote 284) A escada que sobe fica na sala principal (o salão da taverna, a sala da casa), num canto longe da porta
       de entrada e fora das passagens; quem chega lá em cima sai no corredor. Primeiro a planta sem a escada (para saber
       onde fica a sala), depois a mesma planta com ela (o sorteio das salas é o mesmo). */
    const livreDe = pl => { const s2 = new Set(); for (const w of pl.paredes || []) if (w.porta) { const pt = w.porta; if (pt.x1 === pt.x2) { s2.add((pt.x1 - 1) + ',' + pt.y1); s2.add(pt.x1 + ',' + pt.y1); } else { s2.add(pt.x1 + ',' + (pt.y1 - 1)); s2.add(pt.x1 + ',' + pt.y1); } } const fd = pl.fundos; if (fd) for (const [x, y] of [[fd.x1, fd.y1], [fd.x1 - 1, fd.y1], [fd.x1, fd.y1 - 1]]) s2.add(x + ',' + y); for (const k of pl.passos || []) s2.add(k); return s2; };
    if (N) {
      const pr = gerar1(o, { nivel: 0, escadas: P ? [esc(C, -1, 0)] : [] }), hub = pr.salas[pr.escadaEm || 0], ocup = livreDe(pr), en = pr.entra || [0, 0];
      const cands = [];
      for (let y = hub.y; y < hub.y + hub.h; y++) for (let x = hub.x; x < hub.x + hub.w; x++) {
        const borda = (x === hub.x || x === hub.x + hub.w - 1) + (y === hub.y || y === hub.y + hub.h - 1);
        if (!borda || ocup.has(x + ',' + y) || (x === C[0] && y === C[1]) || Math.abs(x - en[0]) + Math.abs(y - en[1]) < 3) continue;
        cands.push([x, y, borda * 10 + Math.abs(x - en[0]) + Math.abs(y - en[1])]);
      }
      cands.sort((p1, p2) => p2[2] - p1[2]);
      if (cands.length) A = [cands[0][0], cands[0][1]];
    }
    const p0 = gerar1(o, { nivel: 0, escadas: [].concat(N ? [esc(A, 1, 0)] : [], P ? [esc(C, -1, 0)] : []) });
    const andares = [];
    const outro = k => Object.assign({}, o, { seed: (subS(seed, k) % 2147483000) + 1 });
    // (lote 284) com dois quartos ou mais, o andar ganha o corredor (a primeira sala, onde a escada chega)
    const comCorredor = l => l.filter(x => /^(quarto|dormitorio|alcova|banheiro|cela|enfermaria)$/.test(x)).length >= 2 || l.length >= 3, patio = ModelosPlanta.temPatio(p0);
    let baixo = A;
    for (let n = 1; n <= N; n++) {
      let lista = PlantaAndares.salasDe(a, cat, n); const lista0q = lista.join(), rep = ((ModelosPlanta.MODELOS[tipo] || []).find(m => m.id === p0.modelo) || {}).rep;
      const corr = PLANTAS[tipo].corr ? true : comCorredor(lista); if (PLANTAS[tipo].corr) lista = []; if (corr) lista = ['corredor'].concat(lista);
      const ex1 = { nivel: n, entra: baixo, semPorta: true, lista, corredor: corr, patio, partes: p0.corpo ? p0 : null, mez: !!(p0.salas[p0.escadaEm || 0] && /^(salao|atendimento)$/.test(p0.salas[p0.escadaEm || 0].papel)) && n === 1, quartos: (PLANTAS[tipo].corr === 'q' && !rep) || (lista0q && lista0q === TEMAS_CIMA.quartos.lista.join()), repete: PLANTAS[tipo].corr && p0.modelo && rep ? { seed, modelo: p0.modelo, d: p0.d } : null, escadas: [esc(baixo, n - 1, n)] };
      let pn = gerar1(outro(300 + n), ex1);
      if (n < N) {
        // a escada para o próximo: na mesma sala (no corredor), a dois passos desta, fora das portas
        const hub = pn.salas[0], ocup = livreDe(pn); let cima = null, melhor = -1;
        for (let y = hub.y; y < hub.y + hub.h; y++) for (let x = hub.x; x < hub.x + hub.w; x++) {
          const dd = Math.abs(x - baixo[0]) + Math.abs(y - baixo[1]); if (dd < 2 || ocup.has(x + ',' + y)) continue;
          const nota = (dd === 2 ? 100 : 50 - dd) + (x === baixo[0] || y === baixo[1] ? 10 : 0);
          if (nota > melhor) { melhor = nota; cima = [x, y]; }
        }
        cima = cima || [baixo[0] >= cX + cW / 2 ? cX + 1 : cX + cW - 2, baixo[1]];
        ex1.escadas.push(esc(cima, n + 1, n)); pn = gerar1(outro(300 + n), ex1); baixo = cima;
      }
      andares.push(pn);
    }
    for (let n = -1; n >= -P; n--) {
      const pp = PlantaAndares.papelDoNivel(a, n), sobe = n === -1 ? C : D;
      const escs = [esc(sobe, n + 1, n)].concat(n === -1 && P === 2 ? [esc(D, -2, -1, a.base)] : []);
      const ex = { nivel: n, entra: sobe, semPorta: true, subsolo: true, escadas: escs, partes: p0.corpo ? p0 : null };
      if (pp === 'base') Object.assign(ex, { lista: PlantaAndares.salasDe(a, cat, 'base'), base: true });      // (o corredor entra logo abaixo)
      else { ex.lista = PlantaAndares.salasDe(a, cat, n); if (pp === 'dividido') ex.baseLista = PlantaAndares.salasDe(a, cat, 'base'); }
      if (!ex.baseLista && ex.lista.length >= 2) { ex.corredor = true; ex.lista = ['corredor'].concat(ex.lista); }      // (lote 539) no porão também: ninguém passa por dentro de uma cela
      andares.push(gerar1(outro(400 - n), ex));
    }
    p0.andares = andares; p0.and = a;
    return p0;
  }
  /* Um andar. ex (lote 141): { nivel, lista (os papéis das salas, a primeira é a da escada de baixo), entra (a casa da
     escada de baixo), semPorta, subsolo (sem janelas, piso de lajes), escadas [{ x, y, para, de, oculto }], base (o
     andar todo é a base secreta), baseLista (o porão se divide: a base fica atrás de uma parede com a porta secreta) } */
  /* (lote 277) A lógica das salas: de que sala cada uma sai (a cozinha sai do salão, a despensa da cozinha, o banheiro
     do quarto…). Na escolha das salas, cada papel fica numa sala vizinha da que ele prefere; e as portas de dentro
     seguem essa ordem (uma árvore a partir da sala da entrada), sem passar por um quarto ou um banheiro para chegar a
     outra sala. PRIV: as salas de onde não se sai para outras (a não ser as que pedem isso). */
  const PREF = {
    cozinha: ['salao', 'sala', 'refeitorio', 'nobre', 'loja', 'botica', 'salaoNoturno', 'escritorioMadame'],
    despensa: ['cozinha', 'salao', 'loja', 'refeitorio'], adega: ['cozinha', 'despensa'],
    deposito: ['loja', 'forja', 'cozinha', 'armazem', 'salao', 'botica', 'escritorio'],
    quarto: ['corredor', 'sala', 'nobre', 'salao', 'loja', 'refeitorio', 'botica', 'biblioteca', 'galeria'],
    banheiro: ['corredor', 'quarto', 'sala', 'nobre', 'dormitorio', 'alcova'],
    sacristia: ['nave'], escritorio: ['armazem', 'loja', 'forja'], biblioteca: ['nobre', 'sala', 'galeria'],
    dormitorio: ['corredor', 'refeitorio', 'arsenal'], sotao: ['corredor'], arsenal: ['refeitorio', 'dormitorio'], laboratorio: ['botica', 'escritorio'],
    alcova: ['salaoNoturno', 'corredor'], escritorioMadame: ['salaoNoturno'], alcovaFundos: ['cozinha', 'escritorioMadame', 'salaoNoturno', 'alcova'],      // (no aperto, pelo corredor das alcovas)
    cofre: ['escritorio', 'reuniao', 'escritorioMadame'], cela: ['guarda', 'cela', 'reuniao', 'arsenal', 'deposito'],
    leitura: ['biblioteca'], observatorio: ['biblioteca', 'laboratorio'], selaria: ['baia'], vestiario: ['banhos'], baia: ['baia', 'selaria'],      // (lote 369)
  };
  const PRIV = new Set(['quarto', 'banheiro', 'alcova', 'alcovaFundos', 'cela', 'cofre', 'despensa', 'sacristia', 'adega', 'laboratorio']);
  // o trecho de parede que duas salas dividem (ou null): { v (vertical), c (a linha), s0, s1 }
  function junta(a, b) {
    if (a.x + a.w === b.x || b.x + b.w === a.x) { const s0 = Math.max(a.y, b.y), s1 = Math.min(a.y + a.h, b.y + b.h); if (s1 > s0) return { v: true, c: a.x + a.w === b.x ? b.x : a.x, s0, s1 }; }
    if (a.y + a.h === b.y || b.y + b.h === a.y) { const s0 = Math.max(a.x, b.x), s1 = Math.min(a.x + a.w, b.x + b.w); if (s1 > s0) return { v: false, c: a.y + a.h === b.y ? b.y : a.y, s0, s1 }; }
    return null;
  }
  // quão bem a sala filho sai da sala pai (menos é melhor)
  const notaLig = (filho, pai) => { if (pai === 'corredor') return -1; const k = (PREF[filho] || []).indexOf(pai); return k >= 0 ? k : PRIV.has(pai) ? 60 : 20; };
  /* (lote 556) um andar feito só no corpo do prédio, levado para o lugar dele na planta inteira */
  function levar(p, x, y, W, H, vazios) {
    const seg = s => (s && s.x1 != null ? Object.assign({}, s, { x1: s.x1 + x, y1: s.y1 + y, x2: s.x2 + x, y2: s.y2 + y }) : s);
    for (const q of p.salas) { q.x += x; q.y += y; for (const m of q.moveis) { m.x += x; m.y += y; } }
    p.paredes = p.paredes.map(w => Object.assign(seg(w), { porta: seg(w.porta) })); p.janelas = p.janelas.map(seg); p.porta = seg(p.porta); p.fundos = seg(p.fundos); p.entra = [p.entra[0] + x, p.entra[1] + y];
    p.relevo = p.relevo.map(r => Estilos.moverRelevo(r, x, y)); p.formas = p.formas.map(f => Estilos.moverRelevo(f, x, y)); p.luzes = p.luzes.map(l => Object.assign({}, l, { pts: l.pts.map(([a, b]) => [a + x, b + y]) }));
    if (p.escadas) for (const e of p.escadas) { e.x += x; e.y += y; } p.passos = p.passos.map(k => { const [a, b] = k.split(',').map(Number); return (a + x) + ',' + (b + y); });
    return Object.assign(p, { W, H, vazios });
  }
  function gerar1(o, ex) {
    let MPp = null;
    if (ex && ex.partes && ex.nivel) {      // (lote 556) o andar de cima e o porão de um prédio com contorno: o corpo; e os braços, se der para passar do corredor
      const [cx, cy, cw, ch] = ex.partes.corpo, W0 = ex.partes.W, H0 = ex.partes.H, ld = o.p || 's', r2 = mulberry((((Number(o.seed) || 1) ^ 0x1b873593) >>> 0) || 1); let c = null;
      const en = [ex.entra[0] - cx, ex.entra[1] - cy], base = { tipo: tipoValido(o.tipo), W: cw, H: ch, lado: ld };
      if (ex.nivel > 0 && ex.repete && !ex.patio) MPp = ModelosPlanta.monta(Object.assign(base, { W: W0, H: H0, d: ex.repete.d, seed: ex.repete.seed, modelo: ex.repete.modelo, so: true, estilo: o.estilo, q: o.q, nivel: ex.nivel, recorte: o.recorte }));
      else if (ex.nivel > 0) { c = (ex.patio ? ModelosPlanta.cima(Object.assign(base, { lista: ex.lista.length > 1 ? ex.lista : ['corredor', 'quarto', 'quarto', 'quarto', 'banheiro'], entra: en })) : null) || (ex.quartos ? ModelosPlanta.hospedagem(Object.assign(base, { entra: en, seed: o.seed, mez: ex.mez, q: o.q })) : null) || (ex.corredor ? ModelosPlanta.andar(Object.assign(base, { lista: ex.lista, entra: en })) : null); if (c) MPp = ModelosPlanta.junta(c, cx, cy, ex.partes.bracos, ex.partes.vaos0, W0, H0, base.tipo, r2, false); }
      if (!MPp) { const vz = ex.partes.vaos0.concat(ex.partes.bracos), o2 = Object.assign({}, o, { w: cw / 2, h: ch / 2 }); delete o2.recorte; return levar(gerar1(o2, Object.assign({}, ex, { partes: null, repete: null, entra: en, escadas: (ex.escadas || []).map(e => Object.assign({}, e, { x: e.x - cx, y: e.y - cy })) })), cx, cy, W0, H0, vz); }
    }
    const tipo = tipoValido(o.tipo), PL = PLANTAS[tipo], estilo = Estilos.valido(o.estilo);
    const W = clamp(Math.round(Number(o.w) || 4) * 2, 6, 40), H = clamp(Math.round(Number(o.h) || 4) * 2, 6, 40);
    const seed = (Math.round(Number(o.seed)) >>> 0) || 1, rnd = mulberry(seed);
    const r = (a, b) => a + rnd() * (b - a), ri = (a, b) => Math.floor(r(a, b + 1));
    const forma = o.f === 'oct' && W >= 8 && H >= 8 ? 'oct' : 'ret', corte = forma === 'oct' ? 2 : 0;
    const lado = typeof o.p === 'string' && o.p.length === 1 && 'nsol'.includes(o.p) ? o.p : 's';
    // a porta de entrada, no meio do lado (fora dos cantos cortados)
    const len = lado === 'n' || lado === 's' ? W : H; let d = clamp(Math.floor(len / 2) - 1 + ri(0, 1), corte + 1, len - corte - 2);
    if (ex && ex.repete) d = ex.repete.d;
    /* (lote 539) O MODELO DE PLANTA: a organização vem de prédios de verdade (10g-modelos e 10g-plantas) — os cômodos já saem com
       o papel, e as portas, de quem abre para quem. No andar de cima do prédio com pátio, a varanda em volta do vão. (lote 556:
       a conta vem antes da porta, porque algumas plantas pedem a porta no lugar delas) */
    const L1 = ex && ex.lista && ex.lista.length ? ex.lista : null, PRI = { tipo, W, H, lado, d, estilo, q: o.q };
    let faltou = null; const ped = !(ex && ex.nivel) && o.terreo && o.terreo.length ? q => ModelosPlanta.pedir(Object.assign({}, q, { entra0: (e => (lado === 'n' ? [e, 0] : lado === 's' ? [e, H - 1] : lado === 'o' ? [0, e] : [W - 1, e]))(q.d != null ? q.d : d) }), o.terreo) : null;
    let MP = MPp || (ex && ex.baseLista && ex.baseLista.length && W >= 8 ? null : ex && ex.nivel ? (ex.patio && ex.nivel > 0 ? ModelosPlanta.cima({ W, H, lado, lista: PL.corr ? (tipo === 'apartamentos' ? ['cozinha', 'banheiro', 'sala+quarto', 'sala+quarto', 'sala+quarto', 'sala+quarto', 'sala+quarto', 'sala+quarto'] : ['quarto+banheiro', 'banheiro', 'quarto', 'quarto', 'quarto', 'quarto']) : ex.lista, entra: ex.entra }) || (PL.corr ? ModelosPlanta.cima({ W, H, lado, lista: ['quarto', 'quarto', 'quarto', 'banheiro'], entra: ex.entra }) : null) : null) || (ex.repete ? ModelosPlanta.monta(Object.assign(PRI, { seed: ex.repete.seed, modelo: ex.repete.modelo, so: true, nivel: ex.nivel })) : null) || (ex.quartos && ex.nivel > 0 ? ModelosPlanta.hospedagem({ W, H, lado, entra: ex.entra, seed, mez: ex.mez, q: o.q }) : null) || (ex.corredor ? ModelosPlanta.andar({ W, H, entra: ex.entra, lista: PL.corr && (!L1 || L1.length < 3) ? ['corredor', 'quarto', 'quarto', 'banheiro', 'quarto'] : ex.lista }) : null)
      : (sd => { const faz = s3 => ModelosPlanta.monta(Object.assign({}, PRI, { seed: s3, modelo: o.modelo, cima: !!o.comCima && !PL.corr, livre: !!o.livre && forma === 'ret', recorte: forma === 'ret' ? o.recorte : null })); const p1 = faz(sd); if (!ped || !p1) return p1;
        // (lote 591) o térreo pedido: entre algumas plantas, a que menos precisa mudar e em que tudo cabe
        const custo = q => { const r1 = ped(q), tem = q.salas.map(z => z.papel).filter(x => !ModelosPlanta.DAPLANTA.test(x)), quer = o.terreo.slice(); let dif = 0; for (const x of tem) { const k = quer.indexOf(x); if (k < 0) dif++; else quer.splice(k, 1); } return r1.mal * 200 + r1.faltou.length * 100 + dif + quer.length; }; let m = p1, c = custo(p1); for (let k = 1; k < 14 && c > 0; k++) { const q = faz((subS(sd, 900 + k) % 2147483000) + 1); if (!q || (o.modelo && p1.modelo === o.modelo && q.modelo !== o.modelo)) continue; const c2 = custo(q); if (c2 < c) { m = q; c = c2; } } return m; })(seed));
    if (MP && MP.d != null) d = MP.d;
    if (MP && ped) { const r1 = ped(MP); MP = r1.p; faltou = r1.faltou; }
    const porta = lado === 'n' ? { lado, x1: d, y1: 0, x2: d + 1, y2: 0 } : lado === 's' ? { lado, x1: d, y1: H, x2: d + 1, y2: H } : lado === 'o' ? { lado, x1: 0, y1: d, x2: 0, y2: d + 1 } : { lado, x1: W, y1: d, x2: W, y2: d + 1 };
    // a casa logo para dentro da porta (lote 141: num andar sem porta, a casa da escada de baixo)
    const entra = ex && ex.entra ? ex.entra.slice() : lado === 'n' ? [d, 0] : lado === 's' ? [d, H - 1] : lado === 'o' ? [0, d] : [W - 1, d];
    // as salas: divide a maior até ter quantas o tipo pede (pela área); (lote 141) num andar com lista, quantas a lista pede
    let lista0 = ex && ex.lista && ex.lista.length ? ex.lista.slice() : null; if (!MP && ped) { lista0 = o.terreo.slice(); const k0 = lista0.indexOf(PL.salas[0]); if (k0 > 0) lista0.unshift(lista0.splice(k0, 1)[0]); } const baseL = ex && ex.baseLista && ex.baseLista.length && W >= 8 ? ex.baseLista : null;
    const cabem = area => Math.max(1, Math.floor(area / 14));
    // (lote 292) o prédio grande ganha mais salas (do papel que sobra: mais quartos, mais depósitos), até 14
    const n = lista0 ? clamp(lista0.length, 1, cabem(W * H)) : clamp(Math.round((W * H) / 34), PL.min, W * H > 400 ? 14 : PL.salas.length);
    const salas = [{ x: 0, y: 0, w: W, h: H }], paredes = [];
    if (ex && ex.base) salas[0].base = true;
    const contem = (q, [i, j]) => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h;
    // divide a sala k com uma parede vertical (emPe) ou deitada em t; a porta entre as duas fica fora das pontas
    function dividir(k, emPe, t) {
      const q = salas[k];
      const a = emPe ? { x: q.x, y: q.y, w: t, h: q.h } : { x: q.x, y: q.y, w: q.w, h: t }, b = emPe ? { x: q.x + t, y: q.y, w: q.w - t, h: q.h } : { x: q.x, y: q.y + t, w: q.w, h: q.h - t };
      if (q.base) a.base = b.base = true;      // (lote 141) o lado da base continua base
      const comp = emPe ? q.h : q.w, ini = emPe ? q.y : q.x, pd = comp >= 3 ? ri(ini + 1, ini + comp - 2) : ini;
      const linha = emPe ? { x1: q.x + t, y1: q.y, x2: q.x + t, y2: q.y + q.h } : { x1: q.x, y1: q.y + t, x2: q.x + q.w, y2: q.y + t };
      paredes.push(Object.assign(linha, { porta: emPe ? { x1: q.x + t, y1: pd, x2: q.x + t, y2: pd + 1 } : { x1: pd, y1: q.y + t, x2: pd + 1, y2: q.y + t } }));
      salas.splice(k, 1, a, b);
    }
    // (lote 141) o porão dividido: a base (à direita) fica atrás de uma parede com a porta secreta
    let alvoN = null;
    if (baseL) {
      const xs = clamp(Math.round(W * 0.5), 3, W - 3);
      dividir(0, true, xs);
      paredes[paredes.length - 1].secreta = true;
      salas[1].base = true;
      alvoN = { c: clamp(n, 1, cabem(xs * H)), b: clamp(baseL.length, 1, cabem((W - xs) * H)) };
    }
    /* (lote 284) O andar de cima com corredor: uma faixa de 2 quadrados (o corredor) passa pela escada de baixo, de um
       lado ao outro do prédio; os quartos ficam dos dois lados, todos com a porta para o corredor. Sem lugar para o
       corredor (o prédio pequeno demais), divide como antes. */
    let feitoCorr = false;
    if (MP) { MP.salas.forEach(q => { q.fixo = q.papel; }); salas.splice(0, salas.length, ...MP.salas); lista0 = lista0 || [MP.salas[0].papel]; feitoCorr = true; }
    if (!feitoCorr && ex && ex.corredor && !baseL) {
      const nR = Math.max(1, (lista0 ? lista0.length : n) - 1);
      fora: for (const horiz of W >= H ? [true, false] : [false, true]) {
        const L = horiz ? H : W, p0 = horiz ? entra[1] : entra[0], comp = horiz ? W : H;
        for (const lg of [2, 3, 1]) for (let c0 = p0 - lg + 1; c0 <= p0; c0++) {
          const a = c0, b = L - c0 - lg;
          if (c0 < 0 || b < 0 || (a && a < 3) || (b && b < 3) || (!a && !b)) continue;
          // (lote 292) o andar fundo (mais de 8 quadrados de um lado do corredor): o pente — faixas de quartos e corredores
          // alternados, ligados por um corredor de través que passa pela escada
          if (a > 8 || b > 8) {
            const bandas = [{ v: c0, h: lg, c: true }];
            const empilha = (cur, sobe) => {
              let lim = sobe ? cur : L - cur, pos = cur, vezC = false;
              while (lim > 0) {
                if (vezC) { if (lim < 5) { const last = bandas[bandas.length - 1]; if (sobe) { last.v -= lim; } last.h += lim; break; } const v = sobe ? pos - 2 : pos; bandas.push({ v, h: 2, c: true }); pos = sobe ? pos - 2 : pos + 2; lim -= 2; vezC = false; continue; }
                let hh = Math.min(8, lim); if (lim - hh > 0 && lim - hh < 5) hh = lim <= 12 ? lim : lim - 5;
                const v = sobe ? pos - hh : pos; bandas.push({ v, h: hh, c: false }); pos = sobe ? pos - hh : pos + hh; lim -= hh; vezC = true;
              }
            };
            empilha(c0, true); empilha(c0 + lg, false);
            const pu = horiz ? entra[0] : entra[1], cu = clamp(pu - 1, 0, comp - 2), novas = [];
            const ret = (u, v, du, dv, fixo) => { const q = horiz ? { x: u, y: v, w: du, h: dv } : { x: v, y: u, w: dv, h: du }; q.papel = ''; q.faixa = 'x'; if (fixo) q.fixo = fixo; return q; };
            novas.push(ret(0, c0, comp, lg));                  // o corredor da escada (a primeira sala)
            let quartos = 0;
            for (const bd of bandas.slice(1)) {
              if (bd.c) { novas.push(ret(0, bd.v, comp, bd.h, 'corredor')); continue; }
              // a faixa de quartos, cortada pelo corredor de través (que liga os corredores)
              // (só a faixa entre dois corredores leva o de través; a de fora encosta num corredor só e fica inteira)
              const entre = bandas.some(x2 => x2.c && x2.v + x2.h === bd.v) && bandas.some(x2 => x2.c && x2.v === bd.v + bd.h);
              if (!entre) { const kk = Math.max(1, Math.ceil(comp / 7)); let ini = 0; for (let j = 0; j < kk; j++) { const fim = j === kk - 1 ? comp : clamp(ini + Math.round((comp - ini) / (kk - j)), ini + 3, comp - 3 * (kk - j - 1)); novas.push(ret(ini, bd.v, fim - ini, bd.h)); quartos++; ini = fim; } continue; }
              const pedacos = [[0, cu], [cu + 2, comp]].filter(([u0, u1]) => u1 - u0 >= 3);
              novas.push(ret(cu, bd.v, 2, bd.h, 'corredor'));
              for (const [u0, u1] of pedacos) { const kk = Math.max(1, Math.ceil((u1 - u0) / 7)); let ini = u0; for (let j = 0; j < kk; j++) { const fim = j === kk - 1 ? u1 : clamp(ini + Math.round((u1 - ini) / (kk - j)), ini + 3, u1 - 3 * (kk - j - 1)); novas.push(ret(ini, bd.v, fim - ini, bd.h)); quartos++; ini = fim; } }
              // (o pedaço fino demais, de 1 ou 2 quadrados, junta no corredor de través)
              for (const [u0, u1] of [[0, cu], [cu + 2, comp]]) if (u1 - u0 > 0 && u1 - u0 < 3) { const cr = novas[novas.length - 1 - pedacos.reduce((n2, [x0, x1]) => n2 + Math.max(1, Math.ceil((x1 - x0) / 7)), 0)]; if (cr && cr.fixo) { if (horiz) { if (u0 < cu) { cr.x = u0; cr.w += u1 - u0; } else cr.w += u1 - u0; } else { if (u0 < cu) { cr.y = u0; cr.h += u1 - u0; } else cr.h += u1 - u0; } } }
            }
            if (lista0) { const base0 = lista0.filter(x2 => x2 !== 'corredor'); while (base0.length < quartos) base0.push('quarto'); lista0 = ['corredor'].concat(base0.slice(0, quartos)); }
            salas.splice(0, salas.length, ...novas); feitoCorr = true; break fora;
          }
          const faixas = [[0, a], [c0 + lg, b]].filter(f => f[1] > 0), novas = [horiz ? { x: 0, y: c0, w: W, h: lg } : { x: c0, y: 0, w: lg, h: H }];
          let resta = nR;
          faixas.forEach((f, i) => {
            const quer = i === faixas.length - 1 ? resta : clamp(Math.round(nR * f[1] / (a + b)), 1, Math.max(1, resta - 1));
            resta -= quer;
            // (lote 288) nenhum quarto mais comprido que 7 quadrados ao longo do corredor: sobrando corredor, entra mais um quarto
            const kk = clamp(Math.max(quer, Math.ceil(comp / 7)), 1, Math.max(1, Math.floor(comp / 3)));
            if (kk > quer && lista0) for (let x2 = quer; x2 < kk; x2++) lista0.push('quarto');
            let ini = 0;
            for (let j = 0; j < kk; j++) {
              const fim = j === kk - 1 ? comp : clamp(ini + Math.round((comp - ini) / (kk - j) + r(-0.6, 0.6)), ini + 3, comp - 3 * (kk - j - 1));
              novas.push(horiz ? { x: ini, y: f[0], w: fim - ini, h: f[1] } : { x: f[0], y: ini, w: f[1], h: fim - ini });
              ini = fim;
            }
          });
          salas.splice(0, salas.length, ...novas); feitoCorr = true; break fora;
        }
      }
    }
    // a faixa da frente: a parede é paralela à da porta, e a sala da porta fica com a parte "grande"
    if (PL.grande && n > 1 && !lista0) {
      const emPe = lado === 'o' || lado === 'l', L = emPe ? W : H, g = clamp(Math.round(L * PL.grande), 3, L - 3);
      dividir(0, emPe, lado === 'n' || lado === 'o' ? g : L - g);
    }
    for (let volta = 0; !feitoCorr && (alvoN || salas.length < n) && volta < 40; volta++) {
      const fixa = PL.grande && !lista0 ? salas.find(q => contem(q, entra)) : null;
      const falta = q => (alvoN ? salas.filter(s2 => !!s2.base === !!q.base).length < (q.base ? alvoN.b : alvoN.c) : true);
      const cand = salas.map((q, k) => [q, k]).filter(([q]) => q !== fixa && (q.w >= 6 || q.h >= 6) && falta(q)).sort((a, b) => b[0].w * b[0].h - a[0].w * a[0].h);
      if (!cand.length) break;
      const [q, k] = cand[0], emPe = q.w >= q.h, L = emPe ? q.w : q.h;   // emPe: a parede nova é vertical (divide a largura)
      dividir(k, emPe, clamp(Math.round(L * r(0.38, 0.62)), 3, L - 3));
    }
    // (lote 288) nenhuma sala comprida demais (mais de 3,5 vezes o lado curto, com 8 ou mais de comprimento): parte ao meio
    if (!feitoCorr) for (let k = 0; k < salas.length && salas.length < 12; k++) {
      const q = salas[k], lg = Math.max(q.w, q.h), ct = Math.min(q.w, q.h);
      if (lg < 8 || lg / ct <= 3.5 || contem(q, entra)) continue;
      const h0 = Math.floor(lg / 2), b = q.w >= q.h ? { x: q.x + h0, y: q.y, w: q.w - h0, h: q.h } : { x: q.x, y: q.y + h0, w: q.w, h: q.h - h0 };
      if (q.w >= q.h) q.w = h0; else q.h = h0;
      if (q.base) b.base = true;
      salas.push(b); k--;
    }
    // os papéis: a sala da porta é a primeira; as outras, das maiores para as menores
    const comuns = salas.filter(q => !q.base || (ex && ex.base));
    const primeira = comuns.find(q => contem(q, entra)) || comuns[0];
    const resto = comuns.filter(q => q !== primeira).sort((a, b) => b.w * b.h - a.w * a.h);
    const daBase = ex && ex.base ? [] : salas.filter(q => q.base).sort((a, b) => b.w * b.h - a.w * a.h);
    // (lote 128) o banheiro fica com a menor sala; (lote 141) num andar com lista, os papéis vêm dela (a mais, a última
    // se repete); a base, com os dela. (lote 277) Cada papel vai para a sala vizinha da que ele prefere (a cozinha junto
    // do salão, a despensa junto da cozinha, o banheiro junto do quarto); empatando, a maior (o banheiro, a menor)
    const L = lista0 || PL.salas, nc = 1 + resto.filter(q => !q.fixo).length, area = q => q.w * q.h;
    const SOBRA = { casa: 'quarto', loja: 'deposito', taverna: 'deposito', ferraria: 'deposito', armazem: 'deposito', templo: 'deposito', senhor: 'quarto', quartel: 'dormitorio', apotecario: 'deposito', bordel: 'alcova' };
    const pap = Array.from({ length: nc }, (_, i) => (i < L.length ? L[i] : lista0 ? L[L.length - 1] : SOBRA[tipo] || L[L.length - 1])), kb = pap.indexOf('banheiro');
    if (kb > 0 && kb < pap.length - 1) { pap.splice(kb, 1); pap.push('banheiro'); }
    primeira.papel = pap[0];
    // (lote 292) as salas de papel fixo (os corredores do pente) já entram com o papel delas
    const feitas = [primeira], livres = resto.filter(q => !q.fixo);
    for (const q of resto) if (q.fixo) { q.papel = q.fixo; feitas.push(q); }
    // (as salas de passagem primeiro: a cozinha e o escritório pegam as vizinhas do salão; os quartos, o que sobra)
    const ordem = pap.slice(1).map((papel, k) => [papel, k]).sort((x, y) => (PRIV.has(x[0]) ? 1 : 0) - (PRIV.has(y[0]) ? 1 : 0) || x[1] - y[1]).map(x => x[0]);
    for (let i = 0; i < ordem.length; i++) {
      const papel = ordem[i], nota = q => Math.min(99, ...feitas.filter(f => junta(q, f)).map(f => notaLig(papel, f.papel)));
      livres.sort((a, b) => nota(a) - nota(b) || (papel === 'banheiro' ? area(a) - area(b) : area(b) - area(a)));
      const q = livres.shift(); q.papel = papel; feitas.push(q);
    }
    daBase.forEach((q, i) => { q.papel = baseL[Math.min(i, baseL.length - 1)]; });
    const lista = MP ? MP.salas : feitas.concat(daBase); if (MP) lista.forEach(q => { q.papel = q.fixo; });
    lista.forEach(q => { q.moveis = []; });
    // (lote 277) as portas de dentro: só onde faz sentido. Parte da sala da entrada e liga, uma a uma, a sala que melhor
    // sai de uma já ligada (pela PREF), pelo trecho de parede que elas dividem; a base só por uma porta (a secreta)
    const passos = [];
    {
      const segs = [];
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) { const jt = junta(lista[i], lista[j]); if (jt) segs.push(Object.assign(jt, { a: i, b: j })); }
      const lig = new Set([0]);
      if (MP) {
        const acha = ([a, b]) => segs.find(g => (g.a === a && g.b === b) || (g.a === b && g.b === a));
        for (const par of MP.ligas) { const sg = acha(par), len = sg.s1 - sg.s0, lo = sg.s0 + (len >= 3 ? 1 : 0), hi = Math.max(lo, sg.s1 - (len >= 3 ? 2 : 1)), pd = ri(lo, hi); sg.porta = sg.v ? { x1: sg.c, y1: pd, x2: sg.c, y2: pd + 1 } : { x1: pd, y1: sg.c, x2: pd + 1, y2: sg.c }; }
        for (const par of MP.vaos) { const sg = acha(par), len = sg.s1 - sg.s0, n2 = len <= 3 ? len : Math.min(len - 2, Math.max(2, Math.round(len * 0.4))), i0 = sg.s0 + Math.floor((len - n2) / 2); sg.vao = [i0, i0 + n2]; }
        lista.forEach((q, i) => { lig.add(i); });
      }
      for (let volta = 0; lig.size < lista.length && volta < 400; volta++) {
        let melhor = null;
        for (const sg of segs) {
          if (sg.porta || lig.has(sg.a) === lig.has(sg.b)) continue;
          const f = lig.has(sg.a) ? sg.b : sg.a, pai = f === sg.a ? sg.b : sg.a, Q = lista[f], P2 = lista[pai];
          const nota = notaLig(Q.papel, P2.papel) + (sg.s1 - sg.s0 < 3 ? 5 : 0) + (!!Q.base !== !!P2.base ? 200 : 0);
          if (!melhor || nota < melhor.nota) melhor = { sg, f, nota };
        }
        if (!melhor) break;
        const sg = melhor.sg, len = sg.s1 - sg.s0, lo = sg.s0 + (len >= 3 ? 1 : 0), hi = Math.max(lo, sg.s1 - (len >= 3 ? 2 : 1)), pd = ri(lo, hi);
        sg.porta = sg.v ? { x1: sg.c, y1: pd, x2: sg.c, y2: pd + 1 } : { x1: pd, y1: sg.c, x2: pd + 1, y2: sg.c };
        if (!(ex && ex.base) && !!lista[sg.a].base !== !!lista[sg.b].base) sg.secreta = true;
        lig.add(melhor.f);
      }
      paredes.length = 0;
      for (const sg of segs) if (sg.vao) {      // (lote 539) a passagem aberta: só as pontas têm parede
        for (const [s0, s1] of [[sg.s0, sg.vao[0]], [sg.vao[1], sg.s1]]) if (s1 > s0) paredes.push(Object.assign(sg.v ? { x1: sg.c, y1: s0, x2: sg.c, y2: s1 } : { x1: s0, y1: sg.c, x2: s1, y2: sg.c }, { porta: null, salas: [sg.a, sg.b] }));
        for (let t = sg.vao[0]; t < sg.vao[1]; t++) { passos.push(sg.v ? (sg.c - 1) + ',' + t : t + ',' + (sg.c - 1), sg.v ? sg.c + ',' + t : t + ',' + sg.c); }
      }
      for (const sg of segs) if (!sg.vao) paredes.push(Object.assign(sg.v ? { x1: sg.c, y1: sg.s0, x2: sg.c, y2: sg.s1 } : { x1: sg.s0, y1: sg.c, x2: sg.s1, y2: sg.c }, { porta: sg.porta || null, salas: [sg.a, sg.b] }, sg.secreta ? { secreta: true } : null, lista[sg.a].papel === 'vao' || lista[sg.b].papel === 'vao' ? { parapeito: true } : null));
    }
    const fundos = ex && (ex.nivel || ex.base) ? null : ModelosPlanta.fundos(tipo, lista, W, H, lado, corte);      // (lote 539) a porta dos fundos
    // as janelas: uma por sala, numa parede de fora (nos lados retos, longe da porta de entrada); no porão, nenhuma
    const janelas = [], vazios = MP && MP.vazios && MP.vazios.length ? MP.vazios : null, deFora = (i, j) => i < 0 || j < 0 || i >= W || j >= H || !!(vazios && vazios.some(([x, y, w, h]) => i >= x && i < x + w && j >= y && j < y + h));
    for (const q of ex && ex.subsolo ? [] : lista) {
      // (lote 556) os lados que dão para fora: a beira da planta ou o vão do contorno (o trecho mais comprido de cada lado)
      const lados = [], trechos = {};
      for (const l of ['n', 's', 'o', 'l']) { const hz = l === 'n' || l === 's', i0 = hz ? q.x : q.y, i1 = i0 + (hz ? q.w : q.h); let ini = -1, m = null; for (let t = i0; t <= i1; t++) { const f = t < i1 && deFora(...(l === 'n' ? [t, q.y - 1] : l === 's' ? [t, q.y + q.h] : l === 'o' ? [q.x - 1, t] : [q.x + q.w, t])); if (f && ini < 0) ini = t; if (!f && ini >= 0) { if (!m || t - ini > m[1] - m[0]) m = [ini, t]; ini = -1; } } if (m) { lados.push(l); trechos[l] = m; } }
      for (const l of lados.sort(() => rnd() - 0.5)) {
        const horiz = l === 'n' || l === 's', [a0, a1] = trechos[l], lim = horiz ? W : H, fixo = l === 'n' ? q.y : l === 's' ? q.y + q.h : l === 'o' ? q.x : q.x + q.w;
        let lo = Math.max(a0 + 1, corte + 1), hi = Math.min(a1 - 2, lim - corte - 2);
        if (hi < lo) { lo = Math.max(a0, corte); hi = Math.min(a1 - 1, lim - corte - 1) - 0; if (a1 - a0 < 2) continue; hi = Math.min(hi, a1 - 1); if (hi > lo) hi = lo; }      // (lote 288) parede curta: a janela no meio dela
        let p0 = Math.floor((lo + hi) / 2);
        if (hi < lo) continue;
        if (l === lado && !(ex && ex.semPorta) && Math.abs(p0 - d) < 2) p0 = p0 + 2 <= hi ? p0 + 2 : p0 - 2 >= lo ? p0 - 2 : -1;
        if (fundos && l === fundos.lado) { const fp = horiz ? fundos.x1 : fundos.y1; if (Math.abs(p0 - fp) < 2) p0 = p0 + 2 <= hi ? p0 + 2 : p0 - 2 >= lo ? p0 - 2 : -1; }
        if (p0 < lo || p0 > hi) continue;
        janelas.push(horiz ? { lado: l, x1: p0, y1: fixo, x2: p0 + 1, y2: fixo } : { lado: l, x1: fixo, y1: p0, x2: fixo, y2: p0 + 1 });
        break;
      }
    }
    // (lote 288) o quadrado de dentro de cada janela: o móvel alto (estante, armário, fogão, lareira) não fica na frente dela
    const diantejanela = new Set();
    for (const jn of janelas) { const v = jn.x1 === jn.x2, i0 = v ? (jn.lado === 'o' ? jn.x1 : jn.x1 - 1) : Math.min(jn.x1, jn.x2), j0 = v ? Math.min(jn.y1, jn.y2) : (jn.lado === 'n' ? jn.y1 : jn.y1 - 1); diantejanela.add(i0 + ',' + j0); }
    const ALTO = /^(estante|armario|guardaRoupa|prateleira\w*|lareira|forno|fogao|cristaleira|relogioPe|aparador)$/;
    // os móveis de cada sala: longe das portas, fora dos cantos cortados
    const fora = (i, j) => corte && (i + j < corte || (W - 1 - i) + j < corte || i + (H - 1 - j) < corte || (W - 1 - i) + (H - 1 - j) < corte);
    const passagens = new Set();
    const passagem = (i, j) => passagens.add(i + ',' + j);
    // diante da porta de entrada (duas casas) e dos dois lados de cada porta de dentro
    { const di = lado === 'l' ? -1 : lado === 'o' ? 1 : 0, dj = lado === 's' ? -1 : lado === 'n' ? 1 : 0; for (let k = 0; k < 2; k++) passagem(entra[0] + di * k, entra[1] + dj * k); }
    for (const pw of paredes) { const p = pw.porta; if (!p) continue; if (p.x1 === p.x2) { passagem(p.x1 - 1, p.y1); passagem(p.x1, p.y1); } else { passagem(p.x1, p.y1 - 1); passagem(p.x1, p.y1); } }
    for (const k of passos) passagens.add(k);
    if (fundos) { const f = fundos, fx = f.lado === 'l' ? W - 1 : f.x1, fy = f.lado === 's' ? H - 1 : f.y1; passagem(fx, fy); }
    for (const e of (ex && ex.escadas) || []) passagem(e.x, e.y);      // (lote 141) as escadas ficam livres
    const TR = TROCA[estilo] || {}, EX = EXTRA[estilo] || {};
    // o relevo (as áreas de terreno: o estrado, o palco, a água, o alçapão) e as formas de enfeite, em quadrados da planta
    const relevo = [], formas = [];
    // encosta (pela beira) ou fica do lado (pela quina) de um móvel m
    // (lote 121) as medidas de um móvel na planta (o comprido, pelo retângulo dele)
    const dims = m => (m.fw ? tokWH({ prop: m.id, fw: m.fw, fh: m.fh, rot: m.rot }) : [m.s, m.s]);
    const encosta = (i, j, s, m) => { const [mw, mh] = dims(m); return ((i + s === m.x || i === m.x + mw) && j < m.y + mh && j + s > m.y) || ((j + s === m.y || j === m.y + mh) && i < m.x + mw && i + s > m.x); };
    const aoLado = (i, j, s, m, g) => { const [mw, mh] = dims(m); return i < m.x + mw + g && i + s > m.x - g && j < m.y + mh + g && j + s > m.y - g; };
    // o giro de quem fica junto de m, virado para ele (a cadeira de frente para a mesa; o banco ao comprido)
    const viradoPara = (i, j, s, m, id) => {
      const [mw, mh] = dims(m), dx = (i + s / 2) - (m.x + mw / 2), dy = (j + s / 2) - (m.y + mh / 2), deLado = Math.abs(dx) > Math.abs(dy);
      if (id === 'banco') return deLado ? 90 : 0;
      return deLado ? (dx < 0 ? 270 : 90) : (dy < 0 ? 0 : 180);
    };
    // virado para dentro da sala, de costas para a parede mais perto (a cabeceira da cama, as lombadas da estante)
    const deCostas = (i, j, s, q) => { const b = [j - q.y, q.y + q.h - s - j, i - q.x, q.x + q.w - s - i], k = b.indexOf(Math.min(...b)); return [0, 180, 270, 90][k]; };
    const riq = (pp, l) => (o.q === 'p' ? l.filter(id => !LUXO.test(id)).map(id => POBRE[id] || id) : o.q === 'r' && RICA[pp] ? l.concat(RICA[pp]) : l);
    for (const q of lista) {
      // ocup: os móveis; sob: os tapetes (um móvel pode ficar em cima do tapete; um tapete não fica em cima de nada)
      const ocup = new Set(), sob = new Set(), reserva = [];
      const livre = (i, j, tapete) => i >= q.x && j >= q.y && i < q.x + q.w && j < q.y + q.h && !fora(i, j) && !passagens.has(i + ',' + j) && !ocup.has(i + ',' + j) && !(tapete && sob.has(i + ',' + j));
      const livreS = (i, j, s) => { for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) if (!livre(i + a, j + b, false)) return false; return true; };
      const poe = (id, i, j, rot, arranjo) => {
        const s = Props.P[id].size || 1, d = Props.P[id];
        // (lote 121) o comprido com costas (a cama, a estante): ocupa só o retângulo dele, rente à parede, dentro do quadrado
        if (d.fw && d.costas && s > 1) {
          const tk = { prop: id, rot: rot || 0, fw: Math.max(1, Math.round((d.legado ? d.legado.w : 1) * s)), fh: Math.max(1, Math.round((d.legado ? d.legado.h : 1) * s)) }, [w, h] = tokWH(tk);
          const r4 = ((Math.round((rot || 0) / 90) % 4) + 4) % 4, costas = ['n', 'l', 's', 'o'][(['n', 'l', 's', 'o'].indexOf(d.costas) + r4) % 4];
          const ox = s - w <= 0 ? 0 : costas === 'o' ? 0 : costas === 'l' ? s - w : i === q.x ? 0 : i + s === q.x + q.w ? s - w : 0;
          const oy = s - h <= 0 ? 0 : costas === 'n' ? 0 : costas === 's' ? s - h : j === q.y ? 0 : j + s === q.y + q.h ? s - h : 0;
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) ocup.add((i + ox + a) + ',' + (j + oy + b));
          const m = { id, x: i + ox, y: j + oy, s, fw: tk.fw, fh: tk.fh };
          if (rot) m.rot = rot;
          if (arranjo) m.arranjo = true;
          q.moveis.push(m);
          return;
        }
        for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) (id === 'tapete' ? sob : ocup).add((i + a) + ',' + (j + b));
        const m = { id, x: i, y: j, s };
        if (rot) m.rot = rot;
        if (arranjo) m.arranjo = true;
        q.moveis.push(m);
      };
      // a sala vista da porta: u vai da parede da porta para o fundo, v de um lado ao outro (vc: a linha da porta)
      const U = lado === 'n' || lado === 's' ? q.h : q.w, V = lado === 'n' || lado === 's' ? q.w : q.h;
      const ij = (u, v) => (lado === 's' ? [q.x + v, q.y + q.h - 1 - u] : lado === 'n' ? [q.x + v, q.y + u] : lado === 'o' ? [q.x + u, q.y + v] : [q.x + q.w - 1 - u, q.y + v]);
      const uv = (i, j) => (lado === 's' ? [q.y + q.h - 1 - j, i - q.x] : lado === 'n' ? [j - q.y, i - q.x] : lado === 'o' ? [i - q.x, j - q.y] : [q.x + q.w - 1 - i, j - q.y]);
      const vc = clamp((lado === 'n' || lado === 's' ? d - q.x : d - q.y), 0, V - 1);
      const rotFrente = { s: 0, n: 180, o: 90, l: 270 }[lado], rotDeitado = lado === 'n' || lado === 's' ? 0 : 90;
      const comColunata = V >= 7 && U >= 7, c0 = V >= 12 ? 2 : 1;
      // um retângulo dado em (u, v), na planta; e as casas dele marcadas como "chão coberto" (o tapete não cai nelas)
      const retUV = (u0, u1, v0, v1) => { const [a, b] = ij(u0, v0), [c2, d2] = ij(u1, v1); return { x: Math.min(a, c2), y: Math.min(b, d2), w: Math.abs(a - c2) + 1, h: Math.abs(b - d2) + 1 }; };
      const marcaSob = r => { for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) sob.add(i + ',' + j); };
      // as arrumações: a colunata e os bancos da nave, o balcão (da taverna e da loja), as colunas do salão nobre
      const ARRANJOS = {
        colunata() {
          if (!comColunata) return;
          for (let u = 2; u <= U - 3; u += 3) for (const v of [c0, V - 1 - c0]) { const [i, j] = ij(u, v); if (livreS(i, j, 1)) poe('coluna', i, j, 0, true); }
        },
        bancos() {
          // (lote 430) os bancos dos dois lados do corredor, na mesma medida, e as fileiras até perto do estrado
          const m0 = comColunata && V >= 14 ? c0 + 1 : 1, m1 = comColunata && V >= 14 ? V - 2 - c0 : V - 2, meia = Math.max(2, Math.min(vc - m0, m1 - vc));
          for (let u = 2; u <= U - 4 + (U < 9 ? 1 : 0); u += 2) for (let v = m0; v <= m1; v++) {
            if (Math.abs(v - vc) <= 1 || Math.abs(v - vc) > meia) continue;                              // o corredor do meio, da porta ao altar
            const [i, j] = ij(u, v); if (livreS(i, j, 1)) poe('banco', i, j, rotDeitado, true);
          }
        },
        /* (lote 430) a piscina da casa de banhos: no meio do salão, com a borda de pedra e lugar para andar em volta */
        piscina() {
          if (q.w < 4 || q.h < 4 || q.w * q.h < 20) return;
          const lado2 = n2 => (n2 < 7 ? n2 - 2 : n2 - 4), w2 = Math.min(lado2(q.w), 14), h2 = Math.min(lado2(q.h), 14), x2 = q.x + Math.floor((q.w - w2) / 2), y2 = q.y + Math.floor((q.h - h2) / 2);
          for (let j = y2; j < y2 + h2; j++) for (let i = x2; i < x2 + w2; i++) if (!livre(i, j, false)) return;
          for (let j = y2; j < y2 + h2; j++) for (let i = x2; i < x2 + w2; i++) ocup.add(i + ',' + j);
          relevo.push({ t: 'agua', alt: -1, k: 'rect', x: x2, y: y2, w: w2, h: h2 }); q.piscina = true;
          formas.push({ k: 'rect', x: x2 - 0.06, y: y2 - 0.06, w: w2 + 0.12, h: h2 + 0.12, f: null, s: '#9a9ca4', sw: 0.16 });
        },
        // (lote 430) as fileiras de estantes da biblioteca, de um lado do salão; o outro lado fica para a mesa de leitura
        estantes() {
          if (q.w < 8 || q.h < 6) return;
          const n2 = Math.max(1, Math.floor((q.w - 1) / 2 / 2)), esq = Math.abs(d - q.x) > q.w / 2 || lado === 'o' ? lado !== 'o' : true, x2 = esq ? q.x + 1 : q.x + q.w - 1 - n2 * 2;
          for (let j = q.y + 2; j <= q.y + q.h - 2; j += 2) for (let k = 0; k < n2; k++) { const i = x2 + k * 2; if (livre(i, j, false) && livre(i + 1, j, false)) poe('estante', i, j, 0, true); }
        },
        // (lote 430) as camas do dormitório (e as macas da enfermaria) em fila, com a cabeceira na parede e o mesmo espaço entre elas
        camas() {
          const id = q.papel === 'enfermaria' ? 'catre' : 'beliche', S = { n: [q.w, q.h, 0], s: [q.w, q.h, 180], o: [q.h, q.w, 270], l: [q.h, q.w, 90] };
          const lugaresDe = l => { const [comp, prof] = S[l], out = []; if (prof < 4) return out;
            for (const de of [0, 1]) { const o2 = []; for (let t = de; t < comp; t += 2) { const cel = l === 'n' ? [[q.x + t, q.y], [q.x + t, q.y + 1]] : l === 's' ? [[q.x + t, q.y + q.h - 1], [q.x + t, q.y + q.h - 2]] : l === 'o' ? [[q.x, q.y + t], [q.x + 1, q.y + t]] : [[q.x + q.w - 1, q.y + t], [q.x + q.w - 2, q.y + t]]; if (cel.every(([i, j]) => livre(i, j, false))) o2.push(cel); } if (o2.length > out.length) out.splice(0, out.length, ...o2); }
            return out; };
          const filas = ['n', 's', 'o', 'l'].map(l => [l, lugaresDe(l)]).sort((a, b) => b[1].length - a[1].length), [l0, c0a] = filas[0], quer = clamp(Math.round(q.w * q.h / 7), 2, 12);
          if (c0a.length < 2) return;
          const op2 = { n: 's', s: 'n', o: 'l', l: 'o' }[l0], usa = [[l0, c0a]]; if (S[l0][1] >= 6) usa.push([op2, lugaresDe(op2)]);
          let n2 = 0;
          for (const [l, cs] of usa) for (const cel of cs) { if (n2 >= quer) break; const i = Math.min(cel[0][0], cel[1][0]), j = Math.min(cel[0][1], cel[1][1]); for (const [a, b] of cel) ocup.add(a + ',' + b); q.moveis.push({ id, x: i, y: j, s: 2, fw: 1, fh: 2, rot: S[l][2], emFila: true }); n2++; }
          q.emFila = n2;
        },
        balcao() {
          const len = clamp(Math.round(V / 3), 2, 5), u = q.papel === 'loja' && U >= 6 ? U - 3 : U - 2;
          if (u < 2 || V < len + 2) return;
          // encostado num dos lados (o outro lado fica aberto, para passar), o mais longe das portas
          let melhor = null;
          const iq = lista.indexOf(q), wc = q.papel === 'salao' ? paredes.find(w => w.porta && w.salas && w.salas.includes(iq) && /cozinha|despensa/.test(lista[w.salas[0] === iq ? w.salas[1] : w.salas[0]].papel)) : null;
          const pCoz = wc ? [wc.porta.x1, wc.porta.y1] : null;
          for (const v0 of [0, V - len]) {
            const cel = Array.from({ length: len }, (_, k) => ij(u, v0 + k));
            if (!cel.every(([i, j]) => livreS(i, j, 1))) continue;
            let dist = Infinity;
            for (const ps of passagens) { const [pi, pj] = ps.split(',').map(Number); for (const [i, j] of cel) dist = Math.min(dist, Math.abs(pi - i) + Math.abs(pj - j)); }
            // (lote 277) no salão, o balcão fica do lado da porta da cozinha (quem serve sai da cozinha e já está atrás dele)
            if (pCoz) { let dc = Infinity; for (const [i, j] of cel) dc = Math.min(dc, Math.abs(pCoz[0] - i) + Math.abs(pCoz[1] - j)); dist = 1000 - dc; }
            if (!melhor || dist > melhor.dist) melhor = { v0, dist, cel };
          }
          if (!melhor) return;
          for (const [i, j] of melhor.cel) poe('balcao', i, j, rotFrente, true);
          // um barril atrás, na ponta encostada na parede
          const [bi, bj] = ij(U - 1, melhor.v0 === 0 ? 0 : V - 1);
          if (q.papel === 'salao' && livreS(bi, bj, 1)) poe('barril', bi, bj, 0, true);
        },
        /* (lote 539) as rodas: mesas com assentos em volta, espalhadas pelo salão em vez de tudo encostado na parede */
        rodas() {
          const fino = q.papel === 'salaoNoturno', mesa = fino ? 'mesinhaTacas' : 'mesa', as = fino ? 'poltronaVeludo' : 'cadeira', sm = Props.P[mesa].size || 1, sa = Props.P[as].size || 1; if (q.w < 7 || q.h < 6) return;
          let n2 = 0; const max2 = Math.min(16, Math.floor(q.w * q.h / 18)), pas = sm + 2 * sa + 1, folga = Math.floor(((q.w - 2) % pas) / 2);
          for (let j = q.y + sa; j + sm + sa <= q.y + q.h && n2 < max2; j += pas) for (let i = q.x + 1 + folga + sa; i + sm + sa <= q.x + q.w - 1 && n2 < max2; i += pas) {
            if (!livreS(i, j, sm)) continue; const m0 = q.moveis.length; poe(mesa, i, j, 0, true); const m = q.moveis[m0]; m.roda = 1; const c2 = Math.floor((sm - 1) / 2);
            for (const [x, y] of [[i - sa, j + c2], [i + sm, j + c2], [i + c2, j - sa], [i + c2, j + sm]].slice(0, fino ? 3 : 4)) if (livreS(x, y, sa) && rnd() < 0.85) { const id = TR[as] || as; if ((Props.P[id].size || 1) === sa) poe(id, x, y, viradoPara(x, y, sa, m, id), true); }
            n2++;
          }
        },
        palcoPole() { const s = Props.P.palcoPole.size || 1, i = q.x + Math.floor((q.w - s) / 2), j = q.y + Math.floor((q.h - s) / 2); if (Math.min(q.w, q.h) >= s + 3 && livreS(i, j, s)) { poe('palcoPole', i, j, 0, true); for (let b = -1; b <= s; b++) for (let a = -1; a <= s; a++) if (livre(i + a, j + b, false)) reserva.push((i + a) + ',' + (j + b)); for (const k of reserva) ocup.add(k); } },
        poco() { const s = Props.P.poco.size || 1, i = q.x + Math.floor((q.w - s) / 2), j = q.y + Math.floor((q.h - s) / 2); if (Math.min(q.w, q.h) >= s + 3 && livreS(i, j, s)) poe('poco', i, j, 0, true); },
        /* (lote 539) o jardim do pátio: a água no meio, os canteiros em volta dela e as árvores nos quatro cantos, com as beiras livres para andar */
        jardim() {
          ARRANJOS.poco(); if (q.w < 7 || q.h < 7) return; const horto = q.papel === 'horto', cx = q.x + q.w / 2, cy = q.y + q.h / 2, um = (id, x, y) => { const s = Props.P[id].size || 1, i = Math.round(x - s / 2), j = Math.round(y - s / 2); if (i > q.x && j > q.y && i + s < q.x + q.w && j + s < q.y + q.h && livreS(i, j, s)) poe(id, i, j, 0, true); };
          const nx = Math.max(1, Math.floor((q.w / 2 - 2) / 3)), ny = Math.max(1, Math.floor((q.h / 2 - 2) / 3));
          for (let a = 1; a <= nx; a++) for (let b = 1; b <= ny; b++) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) um(horto ? (a + b) % 3 === 2 && a > 1 ? 'arbusto' : 'canteiro' : a === nx && b === ny ? 'arvore' : (a + b) % 2 ? 'arbusto' : 'floreira', cx + sx * a * 3, cy + sy * b * 3);
        },
        colunas() {
          if (U < 5 || V < 8) return;
          for (const u of [1, U - 2]) for (let v = 2; v <= V - 3; v += 3) {
            if (Math.abs(v - vc) <= 1) continue;
            const [i, j] = ij(u, v); if (livreS(i, j, 1)) poe('coluna', i, j, 0, true);
          }
        },
        // o estrado do altar: as duas fileiras do fundo, de dois quadrados para cada lado do altar (meio metro acima)
        estrado() {
          const alt = q.moveis.find(m => m.id === 'altar');
          if (!alt) return;
          const [, va] = uv(alt.x, alt.y), r = retUV(U - 2, U - 1, Math.max(0, va - 2), Math.min(V - 1, va + 2));
          relevo.push(Object.assign({ t: 'plataforma', alt: 0.5, k: 'rect' }, r));
          marcaSob(r);
        },
        // a pia de água benta, perto da entrada, ao lado do corredor
        pia() {
          for (const v of [vc + 2, vc - 2, vc + 3, vc - 3]) {
            if (v < 0 || v >= V) continue;
            const [i, j] = ij(1, v);
            if (!livreS(i, j, 1)) continue;
            ocup.add(i + ',' + j);
            relevo.push({ t: 'agua', alt: -0.5, k: 'ell', x: i + 0.15, y: j + 0.15, w: 0.7, h: 0.7 });
            formas.push({ k: 'ell', x: i + 0.08, y: j + 0.08, w: 0.84, h: 0.84, f: null, s: '#9a9ca4', sw: 0.1 });
            return;
          }
        },
        // o palquinho do bardo: um bloco de 2 × 2 livre na metade do fundo, de preferência num canto
        palco() {
          let melhor = null;
          for (let u = U - 2; u >= Math.ceil(U / 2) - 1 && u >= 1; u--) for (let v = 0; v + 1 < V; v++) {
            const cel = [ij(u, v), ij(u + 1, v), ij(u, v + 1), ij(u + 1, v + 1)];
            if (!cel.every(([i, j]) => livreS(i, j, 1))) continue;
            const canto = Math.min(v, V - 2 - v) + (U - 2 - u), dp = Math.min(...[...passagens].map(ps => { const [pi, pj] = ps.split(',').map(Number); return Math.min(...cel.map(([i, j]) => Math.abs(pi - i) + Math.abs(pj - j))); }));
            if (dp < 2) continue;
            if (!melhor || canto < melhor.canto) melhor = { canto, cel };
          }
          if (!melhor) return;
          for (const [i, j] of melhor.cel) ocup.add(i + ',' + j);
          const xs = melhor.cel.map(c => c[0]), ys = melhor.cel.map(c => c[1]);
          relevo.push({ t: 'plataforma', alt: 0.5, k: 'rect', x: Math.min(...xs), y: Math.min(...ys), w: 2, h: 2 });
        },
        // a mesa alta do salão nobre, num estrado no fundo (as cadeiras vêm depois, junto dela)
        mesaAlta() {
          const v0 = clamp(vc - 1, 0, V - 2), cel = [ij(U - 2, v0), ij(U - 1, v0), ij(U - 2, v0 + 1), ij(U - 1, v0 + 1)];
          const r = retUV(U - 2, U - 1, Math.max(0, v0 - 2), Math.min(V - 1, v0 + 3));
          relevo.push(Object.assign({ t: 'plataforma', alt: 0.5, k: 'rect' }, r));
          marcaSob(r);
          if (cel.every(([i, j]) => livreS(i, j, 1))) { const xs = cel.map(c => c[0]), ys = cel.map(c => c[1]); poe('mesa', Math.min(...xs), Math.min(...ys), 0, false); }
        },
        // a tina de água da forja (para temperar o ferro), junto da bigorna ou do braseiro
        tina() {
          const perto = q.moveis.filter(m => m.id === 'bigorna' || m.id === 'braseiro');
          for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) for (const [w2, h2] of [[2, 1], [1, 2]]) {
            if (i + w2 > q.x + q.w || j + h2 > q.y + q.h || !livreS(i, j, 1) || !livreS(i + w2 - 1, j + h2 - 1, 1)) continue;
            if (perto.length && !perto.some(m => aoLado(i, j, Math.max(w2, h2), m, 1))) continue;
            for (let b = 0; b < h2; b++) for (let a = 0; a < w2; a++) ocup.add((i + a) + ',' + (j + b));
            relevo.push({ t: 'agua', alt: -0.5, k: 'rect', x: i + 0.1, y: j + 0.1, w: w2 - 0.2, h: h2 - 0.2 });
            formas.push({ k: 'rect', x: i + 0.04, y: j + 0.04, w: w2 - 0.08, h: h2 - 0.08, f: null, s: '#5b3f22', sw: 0.12 });
            return;
          }
        },
        // o alçapão do porão (aberto: 3 m de fundura), encostado numa parede, com a tampa ao lado
        alcapao() {
          const beira = ([i, j]) => Math.min(i - q.x, j - q.y, q.x + q.w - 1 - i, q.y + q.h - 1 - j);
          const lugares = [];
          for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) if (livreS(i, j, 1) && beira([i, j]) === 1) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (livreS(i + di, j + dj, 1)) lugares.push([i, j, di, dj]);
          if (!lugares.length) return;
          const [i, j, di, dj] = lugares[Math.floor(rnd() * lugares.length) % lugares.length];
          ocup.add(i + ',' + j); ocup.add((i + di) + ',' + (j + dj));
          relevo.push({ t: 'fosso', alt: -3, k: 'rect', x: i + 0.1, y: j + 0.1, w: 0.8, h: 0.8 });
          formas.push({ k: 'rect', x: i + di + 0.08, y: j + dj + 0.08, w: 0.84, h: 0.84, f: '#7a5532', s: '#3b2a14', sw: 0.06 });
          formas.push({ k: 'free', pts: [[i + di + 0.2, j + dj + 0.5], [i + di + 0.8, j + dj + 0.5]], s: '#3b2a14', sw: 0.05 });
        },
      };
      // os móveis da sala (com os do estilo); o "#" marca uma arrumação
      const ids = [].concat(EX[q.papel] || []).concat(riq(q.papel, MOVEIS[q.papel] || MOVEIS.sala)).filter(id => id[0] === '#' || Props.P[TR[id] || id]);
      { const rp = REPETE[q.papel], vz = rp ? Math.min(4, Math.floor(q.w * q.h / 45)) : 0; for (let k = 0; k < vz; k++) ids.push(...(o.q === 'p' ? riq('', rp) : rp)); }      // (lote 539) a sala grande não fica vazia
      // quantos (o tapete e as arrumações não contam; o tapete só entra em sala de 12 casas ou mais)
      const max = clamp(Math.round(q.w * q.h / 5), 1, ids.filter(id => id[0] !== '#').length), contam = () => q.moveis.filter(m => m.id !== 'tapete' && !m.arranjo).length;
      const cx0 = q.x + q.w / 2, cy0 = q.y + q.h / 2;
      // o altar: encostado na parede do fundo, o mais perto da linha da porta
      const fundo = ([i, j]) => { const [u, v] = uv(i, j); return (U - 1 - u) * 100 + Math.abs(v - vc); };
      for (const id0 of ids) {
        if (id0[0] === '#') { const f = ARRANJOS[id0.slice(1)]; if (f) f(); continue; }
        // id0: o móvel da lista (para saber perto de quê ele fica); id: o que entra (o estilo pode trocar)
        const id = TR[id0] || id0, tap = id === 'tapete';
        if (q.emFila && /^(beliche|cama|catre)$/.test(id0)) continue;      // (lote 430) as camas já estão em fila
        if (id0 === 'tina' && (q.piscina || q.moveis.some(m => m.id === 'banheira'))) continue;      // (lote 128) a tina só se a banheira não coube
        if (tap ? q.w * q.h < 12 : contam() >= max) continue;
        const s = Props.P[id].size || 1, lugares = [];
        for (let j = q.y; j + s <= q.y + q.h; j++) for (let i = q.x; i + s <= q.x + q.w; i++) {
          let ok = true;
          for (let b = 0; b < s && ok; b++) for (let a = 0; a < s && ok; a++) if (!livre(i + a, j + b, tap)) ok = false;
          if (ok && ALTO.test(id)) for (let b = 0; b < s && ok; b++) for (let a = 0; a < s && ok; a++) if (diantejanela.has((i + a) + ',' + (j + b))) ok = false;
          if (ok) lugares.push([i, j]);
        }
        if (!lugares.length) continue;
        const sorteia = l => l[Math.floor(rnd() * l.length) % l.length];
        const perto = l => { const cx = cx0 - s / 2, cy = cy0 - s / 2; return l.slice().sort((u, v) => Math.hypot(u[0] - cx, u[1] - cy) - Math.hypot(v[0] - cx, v[1] - cy)); };
        let esc = null, rot = 0;
        // junto de quem ele gosta (se já está na sala): primeiro encostado; senão, do lado
        const ancoras = (PERTO[id0] || []).map(a => q.moveis.filter(m => m.id === (TR[a] || a) && !m.arranjo)).find(l => l.length);
        if (ancoras) {
          // junto do altar: as estátuas dos lados dele; as velas dos lados ou na quina da frente (nunca bem na frente)
          const doAltar = ancoras[0].id === 'altar', [ua, va] = doAltar ? uv(ancoras[0].x, ancoras[0].y) : [0, 0];
          const vale = ([i, j]) => { if (!doAltar) return true; const [u, v] = uv(i, j); return id0 === 'estatua' ? u === ua && Math.abs(v - va) <= 2 : v !== va; };
          const bons = lugares.filter(vale);
          const junto = bons.filter(([i, j]) => ancoras.some(m => encosta(i, j, s, m)));
          const l = junto.length ? junto : bons.filter(([i, j]) => ancoras.some(m => aoLado(i, j, s, m, 1)));
          // (a estátua: a do lado do altar mais perto dele, na mesma fileira)
          const est = doAltar && id0 === 'estatua' ? bons.slice().sort((a, b) => Math.abs(uv(a[0], a[1])[1] - va) - Math.abs(uv(b[0], b[1])[1] - va)) : null;
          if (est && est.length) esc = est[0];
          else if (l.length) {
            esc = sorteia(l);
            if (id === 'cadeira' || id === 'banco') { const m = ancoras.find(a => aoLado(esc[0], esc[1], s, a, 1)); if (m) rot = viradoPara(esc[0], esc[1], s, m, id); }
          }
        }
        if (esc) { /* já escolhido */ }
        else if (id === 'altar') { esc = lugares.slice().sort((u, v) => fundo(u) - fundo(v))[0]; rot = rotFrente; }
        else if (id === 'mesa') {
          // a mesa perto do meio, longe das outras mesas (sobra lugar para as cadeiras)
          const outras = q.moveis.filter(m => m.id === 'mesa');
          const longe = g => lugares.filter(([i, j]) => !outras.some(m => aoLado(i, j, s, m, g)));
          const l = [3, 2, 1].map(longe).find(x => x.length) || lugares;
          esc = perto(l)[Math.min(l.length - 1, ri(0, 2))];
        } else if (id === 'fogueira' || tap) esc = perto(lugares)[0];
        else {
          // encostado na parede (um dos mais encostados, sorteado); a cama e a estante, bem encostadas
          const beira = ([i, j]) => Math.min(i - q.x, j - q.y, q.x + q.w - s - i, q.y + q.h - s - j);
          const l = lugares.slice().sort((u, v) => beira(u) - beira(v));
          const rente = id === 'cama' || id === 'estante' || Props.P[id].costas === 'n' ? l.filter(p => beira(p) === beira(l[0])) : null;
          esc = rente ? sorteia(rente) : l[Math.floor(rnd() * Math.max(1, Math.ceil(l.length / 3))) % l.length];
          if (rente) rot = deCostas(esc[0], esc[1], s, q);
        }
        poe(id, esc[0], esc[1], rot, false);
      }
    }
    /* (lote 430) o tapete com sentido: debaixo da mesa ele é maior que ela e fica no mesmo meio; pisado por outro móvel, muda
       para o chão livre mais perto (antes, a mesa e o sofá ficavam com meio tapete saindo de um lado) */
    for (const q of lista) for (const t of q.moveis.filter(m => m.id === 'tapete')) {
      const bate = (x, y, w, h, m) => { const [mw, mh] = dims(m); return x < m.x + mw - 0.01 && x + w > m.x + 0.01 && y < m.y + mh - 0.01 && y + h > m.y + 0.01; };
      const outros = q.moveis.filter(m => m !== t && m.id !== 'tapete'), pisa = outros.filter(m => bate(t.x, t.y, t.s, t.s, m)); if (!pisa.length) continue;
      const mesa = pisa.find(m => m.id === 'mesa');
      if (mesa) { const [mw, mh] = dims(mesa), w = Math.min(q.w, mw + 1), h2 = Math.min(q.h, mh + 1); t.fw = w; t.fh = h2; t.x = clamp(mesa.x + mw / 2 - w / 2, q.x, q.x + q.w - w); t.y = clamp(mesa.y + mh / 2 - h2 / 2, q.y, q.y + q.h - h2); continue; }
      let melhor = null;
      for (let j = q.y; j + t.s <= q.y + q.h; j++) for (let i = q.x; i + t.s <= q.x + q.w; i++) { if (outros.some(m => bate(i, j, t.s, t.s, m))) continue; const dd = Math.hypot(i - t.x, j - t.y); if (!melhor || dd < melhor[0]) melhor = [dd, i, j]; }
      if (melhor) { t.x = melhor[1]; t.y = melhor[2]; }
    }
    /* (lote 288) O caminho livre: em cada sala, todo o chão sem móvel precisa se alcançar a pé a partir das portas (e da
       escada). Se uma fileira de móveis fechou um pedaço (a mesa com as cadeiras de lado a lado numa sala estreita), tira
       o móvel que mais abre caminho, um de cada vez, até ficar tudo ligado — nunca o essencial (a cama, o balcão, o fogão…). */
    const ESSENCIAL = /^(cama|camaDossel|camaCasal|colchaoChao|catre|baia|palcoPole|poco|balcao|fogao|forno|altar|bigorna|braseiro|lareira|banheira|latrina|trono)$/;
    for (const q of lista) {
      const dentroQ = (i, j) => i >= q.x && j >= q.y && i < q.x + q.w && j < q.y + q.h && !fora(i, j);
      const cels = m => { const [mw, mh] = dims(m), out = []; for (let j = Math.floor(m.y + 1e-6); j < Math.ceil(m.y + mh - 1e-6); j++) for (let i = Math.floor(m.x + 1e-6); i < Math.ceil(m.x + mw - 1e-6); i++) out.push(i + ',' + j); return out; };
      const req = [...passagens].filter(k => { const [i, j] = k.split(',').map(Number); return dentroQ(i, j); });
      if (!req.length) continue;
      const alcance = sem => {
        const oc = new Set(); for (const m of q.moveis) if (m !== sem && m.id !== 'tapete') for (const k of cels(m)) oc.add(k);
        const vis = new Set(), fila = req.filter(k => !oc.has(k)).slice(0, 1); fila.forEach(k => vis.add(k));      // (de uma porta só: as outras têm de ser alcançadas)
        while (fila.length) { const [i, j] = fila.pop().split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + di) + ',' + (j + dj); if (!vis.has(k) && dentroQ(i + di, j + dj) && !oc.has(k)) { vis.add(k); fila.push(k); } } }
        let livres = 0; for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) if (dentroQ(i, j) && !oc.has(i + ',' + j)) livres++;
        return { falta: livres - vis.size + req.filter(k => oc.has(k)).length * 50 };
      };
      let copia = null, custo = 0;      // (lote 557) um canto sem saída atrás do balcão não pode esvaziar o salão inteiro
      for (let volta = 0; volta < 80; volta++) {
        const agora = alcance(null).falta; if (agora <= 0) { copia = null; break; }
        let melhor = null;
        for (const m of q.moveis) { if (m.id === 'tapete' || m.roda || ESSENCIAL.test(m.id)) continue; const f = alcance(m).falta; if (!melhor || f < melhor.f || (f === melhor.f && !m.arranjo && melhor.m.arranjo)) melhor = { m, f }; }
        if (!melhor || melhor.f >= agora) { const lr = q.moveis.find(m => m.id === 'lareira' && alcance(m).falta < agora); if (lr) { q.moveis.splice(q.moveis.indexOf(lr), 1); continue; } if (!copia) { copia = q.moveis.slice(); custo = agora; }      // (lote 292: só camas na sala — o dormitório — também cai aqui)
          // nenhum sozinho resolve (a barreira tem várias peças): tira o último posto que encosta no pedaço fechado
          const oc = new Set(); for (const m of q.moveis) if (m.id !== 'tapete') for (const k of cels(m)) oc.add(k);
          const vis = new Set(), fila = req.filter(k => !oc.has(k)).slice(0, 1); fila.forEach(k => vis.add(k));
          while (fila.length) { const [i, j] = fila.pop().split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + di) + ',' + (j + dj); if (!vis.has(k) && dentroQ(i + di, j + dj) && !oc.has(k)) { vis.add(k); fila.push(k); } } }
          const encostaVis = m => cels(m).some(k => { const [i, j] = k.split(',').map(Number); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => vis.has((i + di) + ',' + (j + dj))); });
          let cand = q.moveis.filter(m => m.id !== 'tapete' && !m.roda && !ESSENCIAL.test(m.id) && encostaVis(m));
          if (!cand.length) cand = q.moveis.filter(m => m.id !== 'tapete' && encostaVis(m) && q.moveis.filter(o2 => o2.id === m.id).length > 1);      // (o essencial que se repete: uma das camas do dormitório)
          if (!cand.length) break;
          q.moveis.splice(q.moveis.indexOf(cand[cand.length - 1]), 1);
          continue;
        }
        q.moveis.splice(q.moveis.indexOf(melhor.m), 1);
      }
      if (copia && custo <= 6) q.moveis = copia; else if (copia && custo < 50 && copia.length - q.moveis.length > 6) q.moveis = copia;
    }
    // os feixes de luz que entram pelas janelas (a cor vem da hora, na cena): da janela para dentro da sala, abrindo
    const luzes = [];
    for (const jn of janelas) {
      const di = jn.lado === 'o' ? 1 : jn.lado === 'l' ? -1 : 0, dj = jn.lado === 'n' ? 1 : jn.lado === 's' ? -1 : 0;
      const dentro = [jn.lado === 'l' ? jn.x1 - 1 : jn.x1, jn.lado === 's' ? jn.y1 - 1 : jn.y1], q = lista.find(s2 => contem(s2, dentro) && s2.papel !== 'vao');
      if (!q) continue;
      const fundo2 = di ? q.w : q.h, L = Math.min(3.2, fundo2 - 0.3), A = [jn.x1, jn.y1], B = [jn.x2, jn.y2];
      const lx = (B[0] - A[0]), ly = (B[1] - A[1]), sol = [0.5 * L / 3.2, 0.35 * L / 3.2];
      luzes.push({ pts: [A, B, [B[0] + di * L + lx * 0.55 + sol[0], B[1] + dj * L + ly * 0.55 + sol[1]], [A[0] + di * L - lx * 0.55 + sol[0], A[1] + dj * L - ly * 0.55 + sol[1]]] });
    }
    const semPorta = !!(ex && (ex.semPorta || ex.subsolo));
    return Object.assign({ v: 1, lugar: 'interior', tipo, estilo, W, H, forma, seed, porta: semPorta ? null : porta, entra, salas: lista, paredes, janelas, relevo, formas, luzes },
      faltou && faltou.length ? { faltou } : null, { modelo: MP ? MP.modelo : null, mezanino: !!(MP && MP.mezanino), d, riqueza: o.q || null, fundos, escadaEm: MP ? MP.escada : 0, passos },
      MP && MP.corpo && !(ex && ex.nivel) ? { corpo: MP.corpo, bracos: MP.bracos, vaos0: MP.vaos0, recorte: o.recorte } : null, vazios ? { vazios } : null,
      ex ? { nivel: ex.nivel || 0, escadas: (ex.escadas || []).map(e => Object.assign({}, e)), nomeAndar: PlantaAndares.nomeAndar(ex.nivel || 0) } : null,
      ex && ex.subsolo ? { piso: 'lajes' } : null);
  }

  /* ================= o desenho ================= */
  const M = 2;                                             // a margem em volta da planta, na cena (em quadrados)
  // a casa vista como o gerador de vilarejo vê (para o piso e as paredes de fora)
  const casaDe = p => ({ x: M, y: M, w: p.W, h: p.H, forma: p.forma, corte: p.corte || 2, proa: p.proa, porta: desloca(p.porta), fundos: desloca(p.fundos), janelas: p.janelas.map(desloca) });
  const desloca = s => (s ? Object.assign({}, s, { x1: s.x1 + M, y1: s.y1 + M, x2: s.x2 + M, y2: s.y2 + M }) : null);
  /* (lote 556) as paredes de fora: a casa reta, pelas de sempre; com contorno, pela volta dos cômodos */
  function paredesFora(p) {
    if (!p.vazios) return Estilos.paredesDaCasa({ x: 0, y: 0, w: p.W, h: p.H, forma: p.forma, corte: p.corte || 2, proa: p.proa, porta: p.porta, fundos: p.fundos, janelas: p.janelas });
    const g = new Uint8Array(p.W * p.H), t = (x, y) => x >= 0 && y >= 0 && x < p.W && y < p.H && g[y * p.W + x], ab = new Map(), out = []; for (const q of p.salas) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) g[y * p.W + x] = 1;
    for (const [l, k] of [[p.porta, 'door'], [p.fundos, 'door']].concat(p.janelas.map(j => [j, 'window']))) if (l) ab.set((l.x1 === l.x2 ? 'v' : 'h') + Math.min(l.x1, l.x2) + ',' + Math.min(l.y1, l.y2), k);
    for (const v of [0, 1]) for (let c = 0; c <= (v ? p.W : p.H); c++) { let cur = null; for (let s = 0; s <= (v ? p.H : p.W); s++) { const a = v ? t(c - 1, s) : t(s, c - 1), b = v ? t(c, s) : t(s, c), sou = !!a !== !!b, k = sou ? ab.get(v ? 'v' + c + ',' + s : 'h' + s + ',' + c) || 'wall' : null; if (cur && (cur.k !== k || k !== 'wall')) { out.push(v ? { k: cur.k, x1: c, y1: cur.s, x2: c, y2: s } : { k: cur.k, x1: cur.s, y1: c, x2: s, y2: c }); cur = null; } if (sou && !cur) cur = { k, s }; } }
    return out;
  }
  function pintar(p, c) {
    const W = (p.W + 2 * M) * c, H = (p.H + 2 * M) * c, est = Estilos.valido(p.estilo), TP = Estilos.tipos(est), piso = p.piso || (TP[PISO_DE[p.tipo]] || TP.casa).piso;
    const cv = document.createElement('canvas'); cv.width = Math.round(W); cv.height = Math.round(H);
    const g = cv.getContext('2d'), rnd = mulberry((p.seed ^ 0x27d4eb2f) >>> 0 || 5);
    // lá fora: escuro
    g.fillStyle = '#16130f'; g.fillRect(0, 0, W, H);
    const k = casaDe(p), cont = Estilos.contorno(k);
    g.save(); g.beginPath(); if (p.vazios) for (const q of p.salas) g.rect((q.x + M) * c, (q.y + M) * c, q.w * c, q.h * c); else { cont.forEach(([x, y], i) => (i ? g.lineTo(x * c, y * c) : g.moveTo(x * c, y * c))); g.closePath(); } g.clip();
    Estilos.piso(g, k, c, rnd, piso);
    // a sombra das paredes de dentro
    for (const q of p.salas) {
      const x = (q.x + M) * c, y = (q.y + M) * c, gr = g.createLinearGradient(0, y, 0, y + c * 0.35);
      gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, q.w * c, c * 0.35);
    }
    g.restore();
    // as paredes de dentro (mais finas), com o vão da porta
    const P = Estilos.de(est).parede, lw = Math.max(2, P.larg * c * 0.75);
    g.lineCap = 'square';
    for (const pw of p.paredes) {
      const pd = pw.porta, horiz = pw.y1 === pw.y2;
      // (lote 141) a parede da porta secreta sai inteira no fundo (quem olha não vê o vão)
      const pedacos = pw.secreta || !pd ? (horiz ? [[pw.x1, pw.x2]] : [[pw.y1, pw.y2]]) : horiz ? [[pw.x1, pd.x1], [pd.x2, pw.x2]] : [[pw.y1, pd.y1], [pd.y2, pw.y2]];
      for (const [a, b] of pedacos) {
        if (b <= a) continue;
        g.strokeStyle = P.cor; g.lineWidth = lw; g.beginPath();
        if (horiz) { g.moveTo((a + M) * c, (pw.y1 + M) * c); g.lineTo((b + M) * c, (pw.y1 + M) * c); } else { g.moveTo((pw.x1 + M) * c, (a + M) * c); g.lineTo((pw.x1 + M) * c, (b + M) * c); }
        g.stroke();
      }
    }
    if (p.vazios) { g.strokeStyle = P.cor; g.lineWidth = lw * 1.4; for (const s of paredesFora(p)) { g.beginPath(); g.moveTo((s.x1 + M) * c, (s.y1 + M) * c); g.lineTo((s.x2 + M) * c, (s.y2 + M) * c); g.stroke(); } }
    else Estilos.paredesPintadas(g, k, c, rnd, est, p.parede || null);
    return cv;
  }
  // os feixes de luz das janelas, como formas, na cor da hora (no breu, nenhum)
  const LUZ_DA_HORA = { dia: ['#fff1c2', 0.16], entardecer: ['#ffc27a', 0.18], noite: ['#b7cdfc', 0.09] };
  const feixes = (p, tom) => { const L = LUZ_DA_HORA[tom]; return L ? (p.luzes || []).map(l => ({ k: 'poly', pts: l.pts, f: L[0], a: L[1], s: null, sw: 0 })) : []; };
  function previa(cv, p, maxW, maxH, op) {
    // (lote 141) com andares, a prévia de um deles (op.nivel)
    if (op && op.nivel && Array.isArray(p.andares)) p = p.andares.find(q => q.nivel === op.nivel) || p;
    const cell = Math.max(6, Math.floor(Math.min((maxW || 460) / (p.W + 2 * M), (maxH || 330) / (p.H + 2 * M))));
    const fundo = pintar(p, cell);
    cv.width = fundo.width; cv.height = fundo.height;
    const g = cv.getContext('2d');
    g.drawImage(fundo, 0, 0);
    const seg = (s, cor, w) => { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo((s.x1 + M) * cell, (s.y1 + M) * cell); g.lineTo((s.x2 + M) * cell, (s.y2 + M) * cell); g.stroke(); };
    g.lineCap = 'round';
    if (p.porta) seg(p.porta, '#7fd1ff', Math.max(2, cell * 0.24));
    if (p.fundos) seg(p.fundos, '#7fd1ff', Math.max(2, cell * 0.24));
    for (const pw of p.paredes) if (pw.porta) seg(pw.porta, pw.secreta ? '#c58bff' : '#7fd1ff', Math.max(2, cell * 0.2));
    // (lote 141) as escadas: amarelas; a escondida, roxa
    for (const e of p.escadas || []) { g.fillStyle = e.oculto ? '#c58bff' : '#ffd34d'; g.fillRect((e.x + M) * cell + cell * 0.2, (e.y + M) * cell + cell * 0.2, cell * 0.6, cell * 0.6); g.strokeStyle = '#1a1208'; g.lineWidth = 1; g.strokeRect((e.x + M) * cell + cell * 0.2, (e.y + M) * cell + cell * 0.2, cell * 0.6, cell * 0.6); }
    for (const j of p.janelas) seg(j, '#bff3ff', Math.max(2, cell * 0.2));
    // o relevo, as formas e a luz das janelas (como na cena)
    if (!op || op.relevo !== false) Estilos.relevoNaPrevia(g, (p.relevo || []).map(r => Estilos.moverRelevo(r, M, M)), (p.formas || []).concat(feixes(p, (op && op.tom) || 'dia')).map(f => Estilos.moverRelevo(f, M, M)), cell, 1.5);
    g.fillStyle = '#f3ead2';
    for (const q of p.salas) for (const mv of q.moveis) {
      if (mv.fw) { const [w, hh] = tokWH({ prop: mv.id, fw: mv.fw, fh: mv.fh, rot: mv.rot }); g.fillRect((mv.x + M) * cell + 1, (mv.y + M) * cell + 1, w * cell - 2, hh * cell - 2); continue; }      // (lote 121) o comprido: o retângulo dele
      g.beginPath(); g.arc((mv.x + M + mv.s / 2) * cell, (mv.y + M + mv.s / 2) * cell, Math.max(1.5, cell * 0.18 * mv.s), 0, Math.PI * 2); g.fill();
    }
    return { cell };
  }
  const resumo = p => {
    const todos = [p].concat(p.andares || []), n = todos.reduce((s, q) => s + q.salas.length, 0), m = todos.reduce((s, q) => s + q.salas.reduce((s2, x) => s2 + x.moveis.length, 0), 0);
    const mn = p.modelo ? ModelosPlanta.nome(p.tipo, p.modelo) : '';
    return (mn ? mn + ' · ' : '') + (p.riqueza ? RIQUEZAS[p.riqueza].toLowerCase() + ' · ' : '') + (p.recorte ? ModelosPlanta.Contorno.nome(p.recorte) + ' · ' : '') + `${n} ${n === 1 ? 'sala' : 'salas'} · ${m} móveis · ${p.W} × ${p.H} quadrados` + (p.and ? ` · ${PlantaAndares.resumo(p.and)} (${todos.length} andares numa cena só)` : '') + '.';
  };

  /* ================= a cena ================= */
  /* Monta a cena da planta, dentro da cena de fora (fora): as paredes de fora (com a porta e as janelas) e as de dentro
     (com as portas fechadas), os móveis, e a Saída junto da porta de entrada. A hora e o clima vêm da cena de fora; à
     noite, uma luz em cada sala. */
  /* (lote 141) Com andares: uma cena para cada (do mesmo tamanho), ligadas pelas escadas; o andar de cada cena
     (sc.nivel) põe a ordem na barra de andares. A Saída fica no térreo. → a cena do térreo */
  /* (lote 293) Com andares: TODOS NA MESMA CENA, lado a lado (do porão, à esquerda, ao último andar, à direita), com um
     vão escuro entre eles. A escada leva o token ao mesmo lugar no outro andar (sem cena nova para pôr no ar); com a
     visão limitada, cada um só vê o andar em que está (uma linha invisível em volta de cada andar barra a vista); com a
     visão livre, vê todos. O nome de cada andar fica escrito em cima dele, e a barra "Andares" leva a câmera até ele.
     → a cena */
  const VAO = 4, dentroDosFundos = p => { const f = p.fundos; return [f.lado === 'l' ? p.W - 1 : f.x1, f.lado === 's' ? p.H - 1 : f.y1]; };
  /* (lote 294) Entrar na casa da cidade: o interior entra NA MESMA CENA, à direita do mapa de fora (que cresce), com
     todos os andares dele. A Entrada da casa leva para dentro (o botão "Entrar" quando o token para nela) e a Saída, de
     volta. A barra Andares ganha "Lado de fora" e os andares da casa. Só no mapa em pixel (o chão cresce junto). → a cena
     de fora, ou null (não deu: segue o jeito de antes) */
  function anexar(p, fora, op, tokId) {
    if (!fora || !PixelMapa.valido(fora.px) || fora.px.src) return null;
    const planos = [p].concat(p.andares || []).sort((a, b) => (a.nivel || 0) - (b.nivel || 0));
    const pxs = planos.map(q => { try { const px = Pixelizar.plano(Object.assign({}, q, { anexo: true }), (qq, cc) => pintar(qq, cc)); return PixelMapa.valido(px) ? px : null; } catch (e) { return null; } });
    if (!pxs.every(Boolean)) return null;
    const c = fora.cell, W0 = fora.cols, Wf = p.W + 2 * M, Hf = p.H + 2 * M, oxDe = {};
    planos.forEach((q, i) => { oxDe[q.nivel || 0] = W0 + VAO + i * (Wf + VAO); });
    const cols = W0 + VAO + planos.length * (Wf + VAO) - VAO, rows = Math.max(fora.rows, Hf + 2);
    if (cols > 400 || rows > 400) return null;
    const antes = { px: fora.px, cols: fora.cols, rows: fora.rows };
    fora.cols = cols; fora.rows = rows;      // (lote 430) a cena cresce antes de os móveis entrarem (o tapete e a banheira ficavam presos na beira do mapa de fora)
    const multi = { sc: fora, junto: true, anexo: true, oxDe, ids: {} };
    for (const q of planos) { multi.ox = oxDe[q.nivel || 0]; criar1(q, null, null, op, multi, false); }
    fora.px = PixelMapa.juntar([antes.px].concat(pxs), [0].concat(planos.map(q => oxDe[q.nivel || 0])), cols, rows);
    fora.cols = cols; fora.rows = rows;
    const nomeCasa = (p.nome || PLANTAS[p.tipo].n);
    if (!Array.isArray(fora.andaresJ) || !fora.andaresJ.length) fora.andaresJ = [{ n: 0, nome: 'Lado de fora', x0: 0, x1: W0 }];
    for (const q of planos) {
      const ox = oxDe[q.nivel || 0], nm = nomeCasa + (planos.length > 1 ? ' — ' + (q.nivel ? PlantaAndares.nomeAndar(q.nivel) : 'térreo') : '');
      beiraDoAndar(fora, ox, Wf, Hf, nm, fora.andaresJ.length, true);
    }
    // a Entrada leva para dentro; a Saída (junto da porta, por dentro), de volta
    const tok = tokId ? fora.tokens.find(t => t.id === tokId) : null, t0 = p, ox0 = oxDe[0] != null ? oxDe[0] : oxDe[planos[0].nivel || 0];
    const dentro = { x: (t0.entra[0] + M + ox0) * c, y: (t0.entra[1] + M) * c };
    const s2 = Props.novo(fora, 'saida', dentro.x, dentro.y, 1, true); s2.name = 'Saída: ' + nomeCasa;
    if (tok) { tok.leva = { x: dentro.x, y: dentro.y, nome: nomeCasa.toLowerCase() + ' (por dentro)', sobe: true, entrar: true }; delete tok.cena; s2.leva = { x: tok.x, y: tok.y, nome: 'lado de fora', sobe: false, sair: true }; }
    fora.tokens.push(s2);
    // (lote 539) a porta dos fundos: sai atrás da casa, e de lá também se entra (se outra casa encosta ali, leva para a frente)
    if (p.fundos && s2.leva) {
      const [fx, fy] = dentroDosFundos(p), g0 = tok.gera || {}, D = { n: [0, 1], s: [0, -1], o: [1, 0], l: [-1, 0] }[g0.p], fim = D && (D[0] ? g0.w : g0.h) + 1.1, cx = (tok.x / c) + 0.375, cy = (tok.y / c) + 0.375, bx = D ? cx + D[0] * fim : 0, by = D ? cy + D[1] * fim : 0;
      const casa = o => { if (o[0] !== 'h') return false; const v = Math.abs(Math.sin(o[3] || 0)) > 0.7 || o[3] === 90 || o[3] === 270, a = (v ? o[4] : o[5]) / 2 + 0.2, b = (v ? o[5] : o[4]) / 2 + 0.2; return Math.abs(bx - o[1]) < a && Math.abs(by - o[2]) < b; };
      const pode = D && Number.isFinite(fim) && bx > 0.5 && by > 0.5 && bx < W0 - 0.5 && by < antes.rows - 0.5 && !(antes.px.o || []).some(casa), s3 = Props.novo(fora, 'saida', (fx + M + ox0) * c, (fy + M) * c, 1, true);
      s3.name = 'Saída dos fundos: ' + nomeCasa; s3.leva = Object.assign({}, s2.leva, pode ? { x: (bx - 0.375) * c, y: (by - 0.375) * c } : null); fora.tokens.push(s3);
      if (pode) { const e2 = Props.novo(fora, 'entrada', (bx - 0.375) * c, (by - 0.375) * c, 1, true); e2.size = 0.75; e2.x = (bx - 0.375) * c; e2.y = (by - 0.375) * c; e2.name = 'Porta dos fundos: ' + nomeCasa; e2.leva = Object.assign({}, tok.leva, { x: s3.x, y: s3.y }); fora.tokens.push(e2); }
    }
    normalizeScene(fora); Persist.scene(fora.id);
    return fora;
  }
  async function criar(p, nome, fora, op) {
    const base = String(nome || '').trim().slice(0, 60) || (p.nome || PLANTAS[p.tipo].n) + ' — por dentro';
    if (!Array.isArray(p.andares) || !p.andares.length) return criar1(p, base, fora, op, null, true);
    const planos = [p].concat(p.andares).sort((a, b) => (a.nivel || 0) - (b.nivel || 0));
    const sc = newScene(base), c = sc.cell, Wf = p.W + 2 * M, Hf = p.H + 2 * M, oxDe = {};
    planos.forEach((q, i) => { oxDe[q.nivel || 0] = i * (Wf + VAO); });
    sc.cols = planos.length * Wf + (planos.length - 1) * VAO; sc.rows = Hf + 2;            // (uma faixa a mais em cima, para os nomes)
    const multi = { sc, junto: true, oxDe, ids: {} };
    for (const q of planos) { multi.ox = oxDe[q.nivel || 0]; await criar1(q, null, fora, op, multi, false); }
    // o chão: em pixel, os planos de cada andar juntos; senão, os desenhos lado a lado numa imagem só
    const pxs = (op && op.pixel) || !Pixelizar.soTeste() ? planos.map(q => Pixelizar.planoSeguro(q, (qq, cc) => pintar(qq, cc))) : [];      // (lote 427)
    if (pxs.length && pxs.every(Boolean)) { sc.px = PixelMapa.juntar(pxs, planos.map(q => oxDe[q.nivel || 0]), sc.cols, sc.rows); if (op && op.hora === 'noite') sc.px.noite = 1; }
    else {
      try {
        const cv = document.createElement('canvas'); cv.width = sc.cols * c; cv.height = sc.rows * c; const g = cv.getContext('2d'); g.fillStyle = '#0d0b09'; g.fillRect(0, 0, cv.width, cv.height);
        for (const q of planos) g.drawImage(pintar(q, c), oxDe[q.nivel || 0] * c, 0);
        const a = await Assets.fromCanvas(cv, 'bg', sc.name); sc.bg.asset = a.id;
      } catch (e) { console.error(e); }
    }
    // em volta de cada andar: a linha invisível que barra a vista (com a visão limitada, cada um vê só o andar dele) e o nome
    sc.andaresJ = [];
    for (const q of planos) {
      const ox = oxDe[q.nivel || 0], nm = q.nivel ? PlantaAndares.nomeAndar(q.nivel) : 'Térreo';
      beiraDoAndar(sc, ox, Wf, Hf, nm, q.nivel || 0, true);
    }
    normalizeScene(sc);
    Store.addScene(sc); Persist.scene(sc.id); Persist.meta();
    if (fora) { UI.porNaFamilia(sc.id, fora.id); UI.herdarCampanha(sc.id, fora.id); }
    return sc;
  }
  async function criar1(p, nome, fora, op, multi, guardar) {
    const sc = multi ? multi.sc : newScene(nome);
    // (lote 293) os andares na mesma cena: cada um deslocado ox quadrados para a direita (o MX é a margem dele)
    const OX = (multi && multi.ox) || 0, MX = M + OX;
    if (!multi || !multi.junto) { sc.cols = p.W + 2 * M; sc.rows = p.H + 2 * M; }
    const c = sc.cell;
    if (!multi || !multi.anexo) {                         // (lote 294: anexado à cena de fora, a cena fica como estava)
      sc.fog.dynamic = true; sc.fog.explored = true;
      sc.tone = op && TONES.some(t => t.id === op.hora) ? op.hora : fora ? fora.tone : 'dia';      // (lote 149) a hora escolhida na janela
      sc.light = fora && sc.tone === fora.tone ? fora.light : sc.tone === 'dia' ? 'claro' : 'penumbra';
      sc.bgColor = '#16130f'; sc.bg.stretch = true;
    }
    if (multi && multi.junto) { /* (o chão de todos os andares é montado junto, no criar) */ }
    else if (!Pixelizar.aplicar(sc, p, (q, cc) => pintar(q, cc), op && op.pixel, op && op.hora)) { try { const cv = pintar(p, c); const a = await Assets.fromCanvas(cv, 'bg', sc.name); sc.bg.asset = a.id; } catch (e) { console.error(e); } }
    const parede = (x1, y1, x2, y2, k) => sc.walls.push({ id: uid('wl'), k: k || 'wall', x1: (x1 + MX) * c, y1: (y1 + M) * c, x2: (x2 + MX) * c, y2: (y2 + M) * c, open: false, locked: false });
    for (const s of paredesFora(p)) parede(s.x1, s.y1, s.x2, s.y2, s.k);
    for (const pw of p.paredes) {
      const pd = pw.porta, horiz = pw.y1 === pw.y2;
      if (!pd) { parede(pw.x1, pw.y1, pw.x2, pw.y2, pw.parapeito ? 'window' : 'wall'); continue; }      // (lote 277) parede sem porta
      if (horiz) { if (pd.x1 > pw.x1) parede(pw.x1, pw.y1, pd.x1, pw.y1); parede(pd.x1, pw.y1, pd.x2, pw.y1, 'door'); if (pw.x2 > pd.x2) parede(pd.x2, pw.y1, pw.x2, pw.y1); }
      else { if (pd.y1 > pw.y1) parede(pw.x1, pw.y1, pw.x1, pd.y1); parede(pw.x1, pd.y1, pw.x1, pd.y2, 'door'); if (pw.y2 > pd.y2) parede(pw.x1, pd.y2, pw.x1, pw.y2); }
      if (pw.secreta) { const w = sc.walls[sc.walls.length - (horiz ? (pw.x2 > pd.x2 ? 2 : 1) : (pw.y2 > pd.y2 ? 2 : 1))]; if (w && w.k === 'door') { w.secret = true; w.name = 'Passagem secreta (a base)'; } }      // (lote 141) a porta secreta da base
    }
    // (lote 141) as escadas (e o alçapão escondido da base, que só o mestre vê): levam ao outro andar
    for (const e of p.escadas || []) {
      const id = e.oculto ? 'alcapao' : 'escada', t = Props.novo(sc, id, (e.x + MX) * c, (e.y + M) * c, 1, !!e.oculto);
      t.name = e.oculto ? 'Alçapão secreto: desce para a base' : (e.para > e.de ? 'Escada que sobe: ' : 'Escada que desce: ') + PlantaAndares.nomeAndar(e.para);
      if (id === 'escada') t.rot = e.para > e.de ? 180 : 0; else t.est = 'fechado';
      if (multi && multi.junto && multi.oxDe[e.para] != null) { t.leva = { x: (e.x + M + multi.oxDe[e.para]) * c, y: (e.y + M) * c, nome: PlantaAndares.nomeAndar(e.para), sobe: e.para > e.de }; }      // (lote 293) leva ao mesmo lugar no outro andar, nesta cena
      else if (multi && multi.ids[e.para]) t.cena = multi.ids[e.para];
      sc.tokens.push(t);
    }
    const noite = sc.tone === 'noite' || sc.tone === 'breu';
    for (const q of p.salas) {
      const ms = q.moveis.slice().sort((a, b) => (a.id === 'tapete' ? 0 : 1) - (b.id === 'tapete' ? 0 : 1));
      for (const mv of ms) if (Props.P[mv.id]) {
        const tk = Props.novo(sc, mv.id, (mv.x + MX) * c, (mv.y + M) * c, mv.s, false);
        if (mv.rot) tk.rot = mv.rot;
        if (mv.fw) { tk.fw = mv.fw; tk.fh = mv.fh; tk.size = Math.max(mv.fw, mv.fh); tk.x = (mv.x + MX) * c; tk.y = (mv.y + M) * c; delete tk.q0; }      // (lote 121) já no lugar certo
        sc.tokens.push(tk);
      }
      if (noite && !(PLANTAS[p.tipo] && PLANTAS[p.tipo].fogo)) sc.lights.push({ id: uid('lz'), name: 'Luz da sala', x: (q.x + MX + q.w / 2) * c, y: (q.y + M + q.h / 2) * c, bright: 1.5, dim: Math.max(3, Math.round(Math.max(q.w, q.h) * 0.8)), c: '#ffc77a', on: true, fl: true });
    }
    // o relevo (o estrado, o palco, a água, o alçapão), as formas de enfeite (travadas) e os feixes de luz das janelas
    if (!op || op.relevo !== false) {
      for (const r of p.relevo || []) sc.shapes.push(Estilos.terrenoNaCena(r, c, MX, M));
      for (const f of (p.formas || []).concat(feixes(p, sc.tone))) sc.shapes.push(Estilos.formaNaCena(f, c, MX, M));
    }
    // a Saída: logo para dentro da porta de entrada (só no térreo)
    if (fora && !p.nivel) {
      const s = Props.novo(sc, 'saida', (p.entra[0] + MX) * c, (p.entra[1] + M) * c, 1, true);
      s.cena = fora.id; sc.tokens.push(s);
      if (p.fundos) { const [fx, fy] = dentroDosFundos(p), s2 = Props.novo(sc, 'saida', (fx + MX) * c, (fy + M) * c, 1, true); s2.name = 'Saída dos fundos'; s2.cena = fora.id; sc.tokens.push(s2); }
    }
    normalizeScene(sc);
    if (!guardar) return sc;
    Store.addScene(sc); Persist.scene(sc.id); Persist.meta();
    if (fora) { UI.porNaFamilia(sc.id, fora.id); UI.herdarCampanha(sc.id, fora.id); }
    return sc;
  }

  /* ================= (lote 149) a aba Interior da janela "Gerar um lugar…" =================
     A janela "Gerar o interior" virou a aba Interior do "Gerar um lugar…" (as duas eram parecidas: agora é uma só). O
     estilo, a hora, o relevo, a semente, os modelos, o Povoar e o Mistério são os da janela. Pelos dois cliques (ou pelo
     menu) na Entrada de um prédio, a janela abre já nesta aba, com o prédio preenchido (o tipo, as medidas, a porta, a
     semente), a hora da cena de fora, e a cena nova sai dentro dela (com a Saída) e fica ligada à Entrada. */
  // (lote 557) a taverna com hospedagem já abre com o andar dos quartos; trocando de prédio, ele sai
  const comInn = (st, a) => { if (st.tipo === 'tavernaInn' && !a.cima) { a.cima = 1; st._inn = true; } else if (st._inn && st.tipo !== 'tavernaInn' && a.cima === 1) { a.cima = 0; st._inn = false; } return a; };
  const novaSemente = () => 1 + Math.floor(Math.random() * 2147483000);
  let tipoNota = 'casa';
  const semPartes = { partes: () => [], parteEm: () => null, nomeDaParte: () => '', formaDaParte: () => [], travada: () => false, alternar: (p, parte, trava) => trava, quantasTravadas: () => 0, baseDe: () => null, travaDe: () => null };
  const soPredio = st => !!(st.predio && PLANTAS[st.predio.t] && PLANTAS[st.predio.t].so);
  const comAndaresI = st => !(PLANTAS[st.tipo] && PLANTAS[st.tipo].so);
  /* (lote 556) A SEMENTE MUDA TUDO: no gerador, o tamanho (até um quadrado de fora para mais ou para menos, e às vezes a frente troca
     com o fundo), o contorno e o lugar da porta também saem dela. No prédio que já está num mapa, as medidas e o contorno são os dele */
  function sorteio(st, seed, estilo) {
    const m = medidasDe(st, estilo), r = mulberry((((Number(seed) || 1) ^ 0x6a09e667) >>> 0) || 1); if (st.predio) return Object.assign(m, { recorte: st.predio.r || '', q: st.riq || st.predio.q || '' });
    const v = Math.max(1, Math.round(m.w / 8)), j = () => Math.floor(r() * (2 * v + 1)) - v; let w = clamp(m.w + j(), 3, 20), h = clamp(m.h + j(), 3, 20); if (r() < 0.35) [w, h] = [h, w];
    const md = st.modelo && (ModelosPlanta.MODELOS[st.tipo] || []).find(x => x.id === st.modelo); if (md) { w = Math.max(w, Math.ceil(md.min[1] / 2)); h = Math.max(h, Math.ceil(md.min[0] / 2)); if (st._mais) { w = Math.min(20, w + st._mais); h = Math.min(20, h + st._mais); } }
    const pediu = !!st.modelo, s0 = r(), quer = st.forma || (s0 < 0.5 ? 'x' : s0 < 0.62 ? 'corte' : 'reto'), rec = quer === 'reto' || quer === 'corte' || (st._reto && pediu) ? '' : ModelosPlanta.Contorno.sorteia(r, h, w, quer === 'x' ? '' : quer);
    return { w, h, p: 's', f: !rec && !(st._reto && pediu) && (quer === 'corte' || m.f === 'oct') && w >= 5 && h >= 5 ? 'oct' : 'ret', recorte: rec, livre: true, q: st.riq || '' };
  }
  const medidasDe = (st, estilo) => {
    const g0 = st.predio;
    if (g0) return { w: g0.w, h: g0.h, p: g0.p, f: g0.f, c: !!g0.c };
    const T = TAMANHOS_I[st.tam] || TAMANHOS_I.medio;
    return { w: T.w, h: T.h, p: 's', f: estilo === 'elfico' && T.w >= 5 && T.h >= 5 ? 'oct' : 'ret' };
  };
  /* (lote 342) a prévia em pixel: o chão pelo mesmo pintor da cena e os móveis por cima (como ficam na cena) */
  const objetosPrevia = p => (p.escadas || []).map(e => ({ id: e.oculto ? 'alcapao' : 'escada', x: e.x, y: e.y, w: 1, h: 1, rot: !e.oculto && e.para > e.de ? 180 : 0 })).concat(...(p.salas || []).map(q => (q.moveis || []).map(mv => ({ id: mv.id, x: mv.x, y: mv.y, w: mv.fw || mv.s || 1, h: mv.fh || mv.s || 1, rot: mv.rot }))));
  // (lote 539) o modelo da planta: "Sorteado" ou um dos que cabem no tamanho
  function modeloUI(st, K, mudou) {
    const m = medidasDe(st, 'comum'), W = clamp(Math.round(m.w) * 2, 6, 40), H = clamp(Math.round(m.h) * 2, 6, 40), folga = st.predio ? 0 : 2 * Math.max(1, Math.round(m.w / 8)), todos = ModelosPlanta.MODELOS[st.tipo], l = todos.filter(x => ModelosPlanta.lista(st.tipo, W + folga, H + folga, m.p || 's').includes(x) && (!st.riq || !POR_RIQUEZA.has(st.tipo) || ModelosPlanta.RIQ(x).includes(st.riq)));
    if (!l.some(x => x.id === st.modelo)) st.modelo = '';
    const at = l.find(x => x.id === st.modelo), escolhe = v => { st.modelo = v; mudou(true); };
    const card = x => h('button', { type: 'button', class: 'int-pl' + (at === x ? ' on' : ''), 'aria-pressed': String(at === x), title: x.tx, 'data-m': x.id, onclick: () => escolhe(x.id) }, (() => { const d = h('span', { class: 'int-pl-d' }); d.innerHTML = ModelosPlanta.mini(st.tipo, x); return d; })(), h('span', { text: x.n }));
    const riq = POR_RIQUEZA.has(st.tipo) ? K.field('Riqueza', K.seg('int-riq', st.riq || '', [['', 'Sorteia'], ['p', 'Pobre'], ['c', 'Comum'], ['r', 'Rica']], v => { st.riq = v; mudou(true); }), 'stack') : null;
    const forma = st.predio ? null : K.field('Formato', K.seg('int-forma', st.forma || '', [['', 'Sorteia'], ['reto', 'Reto'], ['L', 'Em L'], ['T', 'Em T'], ['U', 'Em U'], ['Z', 'Em Z'], ['F', 'Puxado'], ['P', 'Avançado'], ['corte', 'Canto cortado']], v => { st.forma = v; mudou(true); }), 'stack');
    return h('div', {}, riq, forma, K.field('Planta', K.seg('int-mod', st.modelo ? 'x' : '', [['', 'Sorteia'], ['x', at ? at.n : 'Escolher…']], v => { if (v) { st.verPl = !st.verPl; mudou(true); } else escolhe(''); }), 'stack'),
      st.verPl || at ? h('div', { class: 'int-pls', id: 'int-pls' }, l.map(card)) : null,
      K.note((at ? at.tx + '.' : `${l.length} plantas para este prédio. "Gerar outro" muda a planta, os cômodos${st.predio ? '' : ', o formato e o tamanho'}.`) + (l.length < todos.length ? ' Outras aparecem com outro tamanho ou outra riqueza.' : '')));
  }
  // a escada em volta de amarelo, a escondida em roxo
  const marcasPx = (g, p, cell) => { for (const e of p.escadas || []) { g.strokeStyle = e.oculto ? '#c58bff' : '#ffd34d'; g.lineWidth = Math.max(2, cell * 0.16); g.strokeRect(e.x * cell, e.y * cell, cell, cell); } };
  const NOME_NIVEL = n => (n === 0 ? 'Térreo' : n < 0 ? (n === -1 ? '1º porão' : '2º porão') : n + 'º andar');
  const LUGAR = Object.assign({ marcasPx, id: 'interior', n: 'Interior', pintarPx: (q, c) => pintar(q, c), objetosPrevia, margemPx: M,
    padrao: () => { const tipo = TIPOS_I.includes(App.opt.intTipo) ? App.opt.intTipo : 'casa'; return { tipo, tam: TAMANHOS_I[App.opt.intTam] ? App.opt.intTam : 'medio', and: comInn({ tipo }, PlantaAndares.normalizar(App.opt.intAnd, catDe(tipo))), ver: 0, predio: null, fora: null, tok: null }; },
    controles(st, K, mudou) {
      const tipos = soPredio(st) ? [st.tipo] : TIPOS_I;
      return h('div', { class: 'ger-c' }, ...[
        st.predio && st.fora ? K.note('O prédio da Entrada' + (Store.S.scenes[st.fora] ? ' de "' + Store.S.scenes[st.fora].name + '"' : '') + ': o tipo e as medidas vêm dele; a cena sai dentro dela, com a Saída junto da porta.') : null,
        // (lote 539) os botões saem da escolha dos andares (antes, da planta anterior: demoravam uma mudança para aparecer)
        comAndaresI(st) && (st.and.cima || st.and.porao) ? K.field('Ver na prévia', K.seg('int-ver', st.ver || 0, PlantaAndares.niveis(st.and).concat(0).sort((a, b) => b - a).map(n => [n, NOME_NIVEL(n)]), v => { st.ver = v; mudou(true); }), 'stack') : null,
        K.field('Que prédio', K.seg('int-tipo', st.tipo, tipos.map(k => [k, PLANTAS[k].n]), v => { st.tipo = v; st.modelo = ''; App.opt.intTipo = v; delete st.and.salas[0]; st.and = comInn(st, PlantaAndares.normalizar(st.and, catDe(v))); mudou(true); }), 'stack'),
        ModelosPlanta.MODELOS[st.tipo] ? modeloUI(st, K, mudou) : null,
        st.predio ? null : K.field('Tamanho', K.seg('int-tam', st.tam, Object.keys(TAMANHOS_I).map(k => [k, TAMANHOS_I[k].n, null, `${TAMANHOS_I[k].w * 2} × ${TAMANHOS_I[k].h * 2} quadrados`]), v => { st.tam = v; App.opt.intTam = v; mudou(true); }), 'stack'),
        comAndaresI(st) ? h('details', { class: 'sec and-sec', id: 'int-and-sec', open: true }, h('summary', { text: 'Os andares e as salas de cada um' }),      // (lote 369: sempre aberto)
         
          PlantaAndares.ui(st.and, catDe(st.tipo), a => { st.and = a; App.opt.intAnd = JSON.parse(JSON.stringify(a)); mudou(true); }, 'int')) : null,
        ].filter(Boolean));
    },
    opcoesDe: st => ({ tipo: st.tipo, tam: st.tam, modelo: st.modelo || '', riq: st.riq || '', forma: st.forma || '', and: JSON.parse(JSON.stringify(st.and)) }),
    aplicarOpcoes(st, o) {
      if (!o || typeof o !== 'object') return;
      if (o.predio && typeof o.predio === 'object') { st.predio = o.predio; st.tipo = PLANTAS[o.predio.t] && PLANTAS[o.predio.t].so ? o.predio.t : tipoValido(o.predio.t); }
      else if (TIPOS_I.includes(o.tipo)) st.tipo = o.tipo;
      if (TAMANHOS_I[o.tam]) st.tam = o.tam;
      if (typeof o.modelo === 'string') st.modelo = o.modelo;
      if (/^[pcr]?$/.test(o.riq == null ? 'x' : o.riq)) st.riq = o.riq;
      if (/^(reto|corte|[LTUZFP])?$/.test(o.forma == null ? 'x' : o.forma)) st.forma = o.forma;
      if (o.and) st.and = PlantaAndares.normalizar(o.and, catDe(st.tipo));
      else comInn(st, st.and);
      if (typeof o.fora === 'string') st.fora = o.fora;
      if (typeof o.tok === 'string') st.tok = o.tok;
    },
    gerar(st, comum) {
      tipoNota = st.tipo;
      const faz = sd => gerar(Object.assign(sorteio(st, comum && comum.seed, comum && comum.estilo), { tipo: st.tipo, modelo: st.modelo || '', estilo: comum && comum.estilo, seed: sd }, comAndaresI(st) ? { andares: st.and } : null));
      const s0 = (comum && comum.seed) || 1; let p = faz(s0); for (let k = 1; k < 9 && st.predio && st.predio.r && !p.recorte; k++) p = faz(s0 + k * 7919);      // (o contorno do prédio do mapa não muda)
      if (!st.predio && st.modelo && p.modelo !== st.modelo) { const g0 = st._mais; for (let k = 1; k < 16 && p.modelo !== st.modelo; k++) { st._mais = k >> 2; p = faz(s0 + k * 7919); } if (p.modelo !== st.modelo) { st._mais = 0; st._reto = true; p = faz(s0); st._reto = false; } st._mais = g0; }      // (a planta escolhida manda: o prédio cresce até ela caber no corpo; se nem assim, sai reto)
      st.niveis = [0].concat((p.andares || []).map(q => q.nivel)).sort((a, b) => b - a);
      if (!st.niveis.includes(st.ver)) st.ver = 0;
      p._ver = st.ver;
      if (comAndaresI(st)) { ultTerreo = p.salas.map(q => q.papel).filter(k => !ModelosPlanta.DAPLANTA.test(k)); ultFaltou = p.faltou || []; const rf = () => { const w0 = document.getElementById('int-and'); if (w0 && w0._terreo) w0._terreo(); }; rf(); setTimeout(rf, 0); }
      return p;
    },
    previa: (cv, p, w, hh, o) => previa(cv, p, w, hh, { relevo: !o || o.relevo !== false, nivel: p._ver || 0 }),
    andarDaPrevia: p => (p && p._ver ? (p.andares || []).find(q => q.nivel === p._ver) : null) || p,
    resumo,
    nomePadrao: p => (p.nome || PLANTAS[p.tipo].n) + ' — por dentro',
    relevoTxt: 'Com relevo e formas (o estrado, o palco, a água, a luz das janelas)',
    criar(p, nome, ex) {
      const st = ex && ex.op ? ex.op : {}, fora = st.fora && Store.S.scenes[st.fora] ? Store.S.scenes[st.fora] : null;
      // (lote 294) a casa da cidade em pixel: o interior entra na mesma cena
      if (fora && st.tok && (!ex || ex.pixel) && PixelMapa.valido(fora.px)) {
        const ja = anexar(p, fora, { relevo: !ex || ex.relevo !== false, hora: ex && ex.hora, pixel: true }, st.tok);
        if (ja) { ja._interiorFora = null; return Promise.resolve(ja); }
      }
      return criar(p, nome, fora, { relevo: !ex || ex.relevo !== false, hora: ex && ex.hora, pixel: !!(ex && ex.pixel) }).then(sc => {
        const t = fora && st.tok ? (fora.tokens || []).find(x => x.id === st.tok) : null;
        if (t && Store.S.current === fora.id && Store.get('tokens', t.id)) UI.ligarObjeto(t, sc.id);
        sc._interiorFora = fora ? fora.name : null;
        return sc;
      });
    },
    feito(sc, p) {
      const dentro = sc._interiorFora ? `, dentro de "${sc._interiorFora}"` : ''; delete sc._interiorFora;
      return p.andares && p.andares.length ? `"${sc.name}" criada${dentro}: ${PlantaAndares.resumo(p.and)}, os ${p.andares.length + 1} andares lado a lado nesta cena (a escada leva ao outro; a barra Andares leva a câmera).` + (dentro ? ' A Saída, junto da porta, leva de volta.' : '')
        : `"${sc.name}" criada${dentro}: ${p.salas.length === 1 ? 'uma sala' : p.salas.length + ' salas'}.` + (dentro ? ' A Saída, junto da porta, leva de volta.' : '');
    },
    dica: '"Gerar outro" sorteia outra planta para o mesmo prédio. Na prévia: as portas em azul, as escadas em amarelo, a passagem da base em roxo.',
    // a nota acompanha o prédio da prévia (a moradia da tribo, o navio, os outros)
    get nota() {
      return PLANTAS[tipoNota] && PLANTAS[tipoNota].fogo ? 'Por dentro, no dobro do tamanho da moradia: a fogueira no meio, as peles para dormir em volta, os baús e os jarros (na do chefe, mais peles, o assento e as armas). Pela Entrada, sai uma cena nova, dentro da de fora, com a Saída junto da porta levando de volta; o marcador fica ligado a ela.'
        : tipoNota === 'navio' ? 'O porão e as cabines, do tamanho do convés: a cabine do capitão (com as janelas da popa), as cabines pequenas, o porão de carga, o alojamento e o paiol da proa, com as portas de dentro fechadas e a carga de cada sala. Pela Entrada, sai uma cena nova, dentro da de fora, com a Saída na escada da escotilha levando de volta ao convés.'
        : 'A planta é dividida em salas, com as portas de dentro fechadas, as janelas e os móveis de cada sala. Pela Entrada de um prédio, a cena sai dentro da cena de fora, com a Saída junto da porta levando de volta. Com andares, cada andar e o porão viram uma cena, ligadas pelas escadas.';
    },
  }, semPartes);
  /* A Entrada de um prédio (o marcador da cidade) ou posta à mão: abre o "Gerar um lugar…" na aba Interior. */
  function abrir(t) {
    const fora = Store.scene();
    if (!isGM() || !t || !fora) return;
    const g0 = t.gera && t.gera.t ? t.gera : null;
    const op = { fora: fora.id, tok: t.id };
    if (g0) op.predio = { t: g0.t, w: g0.w, h: g0.h, p: g0.p, f: g0.f, c: !!g0.c, r: g0.r || '', q: g0.q || '' };
    Gerador.abrir('interior', Object.assign({ op, hora: fora.tone }, g0 ? { estilo: g0.e, semente: g0.s || null } : null));
  }
  return { PLANTAS, MOVEIS, TAMANHOS_I, RIQUEZAS, paredesFora, gerar, pintar, previa, resumo, criar, abrir, catDe, LUGAR };
})();
