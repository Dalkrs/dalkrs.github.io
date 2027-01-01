/* ---------------------------------------------------------------
   10gv. OS EVENTOS DOS LUGARES (lote 573) — só os textos. Em cada lugar, quatro tons; em cada tom, um pequeno (1), um médio (2) e um grande (3).
   Uma linha: tamanho; nome; o que aparece na tela; o efeito (10j3b); o que o lugar lembra; quem aparece; o que fica no mapa; jogo:atributo.
   Nada aqui fala do mundo do Bruno: são cenas que cabem em qualquer vila.
   --------------------------------------------------------------- */
const EventosDados = (() => {
  const D = {
    taverna: { leve: `
1;Um brinde;Alguém sobe na mesa e faz um brinde. A taverna inteira responde.;l-brinde;;;canecas;
2;Queda de braço;Um marinheiro bate o cotovelo na mesa. “Quem aguenta?”;l-olhares;Ainda falam da queda de braço.;O marinheiro;;Queda de braço:FOR
3;Noite de música;Um bardo começa a tocar. Todos afastam as mesas para dançar.;l-notas;O bardo fez uma música sobre aquela noite.;O bardo;;Desafio de canto:CAN`, tenso: `
1;O copo quebra;Um copo quebra no chão. Todo mundo se cala.;l-quebra;;;garrafasChao;
2;Alguém roubou no jogo;“Você trocou os dados!” Uma cadeira cai. Mãos vão para as facas.;l-quebra;A mesa de jogo ficou vazia desde a briga.;O jogador furioso;;Dados:DES
3;Ele tranca a porta;Um homem ferido entra, tranca a porta e diz: “Apaguem as luzes.”;l-porta;A tranca da porta é nova, e mais grossa.;O homem ferido;rastroSangue;`, estranho: `
1;A cadeira vazia;O taverneiro serve um prato numa mesa vazia. Ninguém pergunta por quê.;l-silencio;;;vela;
2;A mesma história;Um velho conta uma história. Nela, alguém do grupo já morreu.;l-frio;O velho nunca mais apareceu. Ninguém lembra dele.;O velho;;
3;O fogo muda de cor;As chamas da lareira ficam azuis. Por um instante, ninguém faz sombra.;i-estranho;A lareira nunca mais esquentou direito.;;;`, triste: `
1;Um lugar guardado;Há um chapéu numa cadeira. Ninguém se senta ali.;l-silencio;;;;
2;A última rodada;O taverneiro paga a bebida de todos. A casa fecha amanhã.;l-choro;A taverna quase fechou naquela semana.;O taverneiro;canecas;
3;A carta chega;Uma mensageira entra e entrega uma carta. A cozinheira lê e cai de joelhos.;l-papeis;A cozinheira voltou ao trabalho. Ela fala pouco.;A cozinheira;cartaRasgada;` },
    rua: { leve: `
1;Crianças correndo;Três crianças passam correndo no meio do grupo, rindo.;s-poeira;;;;
2;Corrida de rua;“Até a fonte! Quem perder paga o doce!”;l-olhares;As crianças conhecem o grupo pelo nome.;A menina da corrida;;Corrida:AGI
3;Um cortejo;Tambores, fitas e flores. Um casamento toma a rua toda.;l-petalas;O casal ainda manda lembranças.;A noiva;flores;`, tenso: `
1;A janela fecha;Uma por uma, as janelas da rua se fecham.;l-silencio;;;;
2;Pega ladrão!;“Pega ladrão!” Um menino passa correndo com uma bolsa.;l-moedas;O menino da bolsa vigia o grupo de longe.;O menino da bolsa;;Pegar o menino:AGI
3;A carroça sem freio;Uma carroça desce a rua sem ninguém nas rédeas.;s-poeira;A rua tem uma marca funda de roda.;;carrocaQuebrada;Segurar a carroça:FOR`, estranho: `
1;Passos a mais;Há um som de passos a mais, sempre atrás do grupo.;s-som;;;;
2;A mesma mulher;Uma mulher varre a calçada. Na outra rua, a mesma mulher varre a calçada.;l-frio;Ninguém aqui conhece a mulher da vassoura.;A mulher da vassoura;;
3;A sombra passa;Uma sombra enorme cruza os telhados. No céu não há nada.;l-sombra;Ninguém estende roupa nos telhados desde aquele dia.;;;`, triste: `
1;Um sapato pequeno;Um sapato de criança ficou no meio da rua.;l-silencio;;;;
2;O despejo;Os móveis de uma família estão na calçada. Chove em cima da cama.;l-choro;A casa do despejo segue vazia.;A mãe da família;comoda;
3;O enterro passa;A rua para. Um caixão pequeno passa, levado por quatro pessoas.;l-sino;Há flores secas na calçada.;;flores;` },
    mercado: { leve: `
1;Prova grátis;Um vendedor põe um pedaço de fruta na mão de cada um. “Prova!”;l-brinde;;;frutas;
2;O pechincheiro;“Por esse preço? Você quer que meus filhos passem fome!” Ele sorri.;l-moedas;O vendedor guarda um desconto para o grupo.;O vendedor;;Pechinchar:CAN
3;A galinha que fugiu;Uma galinha foge. Em segundos, metade do mercado corre atrás dela.;s-poeira;A galinha virou mascote do mercado.;;cesto;Pegar a galinha:AGI`, tenso: `
1;A mão no bolso;Alguém esbarra, pede desculpa e vai embora depressa demais.;l-olhares;;;;
2;Peso errado;Uma mulher vira a balança de um vendedor. O fundo é falso.;l-quebra;O vendedor da balança perdeu a barraca.;A mulher da balança;balanca;
3;Revista geral;Guardas fecham as saídas. “Ninguém sai. Abram as bolsas.”;l-porta;Os guardas ainda revistam quem entra.;O capitão da guarda;barricada;Achar a mentira:PER`, estranho: `
1;Sem preço;Uma barraca não tem placa nem preço. Ninguém para nela.;l-silencio;;;;
2;O vendedor de ontem;“Você já comprou isto”, diz o vendedor. “Veio devolver?”;l-frio;A barraca sumiu. O chão embaixo dela está seco.;O vendedor calado;medalhao;
3;Tudo para;Por um instante, o mercado inteiro fica parado. Só o grupo se mexe.;i-estranho;Alguns juram que perderam um minuto naquele dia.;;;`, triste: `
1;O fim da feira;Uma velha junta do chão as verduras que sobraram.;l-silencio;;;;
2;Vendendo a aliança;Um homem tenta vender uma aliança. Ele não quer soltar.;l-choro;A aliança ainda está na vitrine.;O homem da aliança;;
3;A barraca queimada;Uma barraca queimou à noite. O dono procura alguma coisa nas cinzas.;s-fumaca;Os vizinhos ajudaram a erguer a barraca de novo.;O dono da barraca;entulho;` },
    templo: { leve: `
1;O coral desafina;O coral ensaia. Alguém erra a nota, e todos tentam não rir.;l-notas;;;;
2;Uma bênção;Uma sacerdotisa velha segura a mão de quem está mais perto. “Coma mais.”;s-luz;A sacerdotisa pergunta se o grupo está comendo.;A sacerdotisa;;
3;Dia de festa;Os sinos tocam, as portas se abrem e entra gente com pão e flores.;l-petalas;Há uma fita do grupo pendurada na entrada.;;oferendas;`, tenso: `
1;A vela apaga;Uma vela se apaga. O sacerdote para de falar.;l-chama;;;vela;
2;Alguém pede abrigo;Uma jovem corre até o altar. “Aqui vocês não podem me tocar!”;l-porta;A jovem ainda mora nos fundos do templo.;A jovem;;
3;O cálice sumiu;“Ninguém saiu daqui.” O sacerdote olha para cada rosto.;l-olhares;O lugar do cálice continua vazio.;O sacerdote;;Achar a mentira:PER`, estranho: `
1;A água treme;A água da pia treme sozinha.;l-agua;;;;
2;A estátua virou;A estátua olhava para a porta. Agora olha para o grupo.;l-silencio;A estátua foi virada de volta. Ela virou de novo.;;;
3;O sino toca só;O sino toca três vezes. A corda não se mexeu.;l-sino;O sino toca na mesma hora todos os dias.;;;`, triste: `
1;Uma vela a mais;Uma menina acende uma vela e fica olhando.;l-chama;;;vela;
2;A fé acabou;O sacerdote guarda as vestes numa caixa. “Não ouço nada há anos.”;l-choro;Outro sacerdote cuida do templo agora.;O sacerdote;;
3;A lista de nomes;Alguém lê em voz alta os nomes de quem não voltou. A lista é longa.;l-sino;A lista ficou pregada na parede.;;papeis;` },
    guilda: { leve: `
1;Aposta no quadro;Alguém pregou no quadro: “Procuro quem roubou meu sanduíche.”;l-papeis;;;;
2;Treino no pátio;“Ei, novatos! Uma rodada, sem machucar.”;l-olhares;A guilda anotou quem ganhou o treino.;O veterano;;Treino:FOR
3;Alguém subiu de posto;Gritos, canecas no alto. Alguém acabou de ganhar a primeira insígnia.;l-brinde;A novata cumprimenta o grupo como se fossem velhos amigos.;A novata;bandeirolas;`, tenso: `
1;O contrato rasgado;Um contrato é arrancado do quadro e rasgado.;l-papeis;;;papeis;
2;Dois grupos, um trabalho;“Esse trabalho é nosso.” Cinco pessoas se levantam.;l-olhares;O outro grupo não esqueceu.;A líder do outro grupo;;Quem pisca primeiro:CAN
3;Um da casa traiu;As portas se fecham. “Alguém aqui vendeu a nossa rota.”;l-porta;A guilda pede senha na porta desde então.;O mestre da guilda;;Achar a mentira:PER`, estranho: `
1;O contrato sem nome;Há um contrato novo no quadro. Ninguém viu quem pregou.;l-silencio;;;cartaSelo;
2;O pagamento adiantado;Um saco de moedas espera pelo grupo no balcão. O trabalho é de amanhã.;l-moedas;Ninguém veio cobrar o trabalho. Ainda.;;sacoOuro;
3;Quem morreu voltou;Entra alguém que a guilda enterrou há um ano. “Por que essas caras?”;l-frio;Quem voltou dorme na guilda. Ninguém dorme perto.;Quem voltou;;`, triste: `
1;A caneca virada;Viram uma caneca de boca para baixo na mesa. É a terceira do mês.;l-silencio;;;canecas;
2;Só um voltou;Saíram seis. Um volta, senta e não fala nada.;l-choro;Quem voltou pediu para sair da guilda.;O que voltou;;
3;A parede dos nomes;Um nome novo é gravado na parede. Todos ficam de pé.;l-sino;O nome novo já tem flores embaixo.;;flores;` },
    loja: { leve: `
1;O gato do balcão;Um gato dorme em cima da mercadoria mais cara.;l-silencio;;;gato;
2;Martelo pesado;“Levanta este martelo com uma mão e eu dou um desconto.”;l-faisca;O martelo tem o nome do grupo riscado no cabo.;A ferreira;;Erguer o martelo:FOR
3;Cai a prateleira;Uma prateleira cai, e outra, e mais outra. No fim, silêncio. “Estava na hora de arrumar.”;l-quebra;As prateleiras agora estão pregadas.;;entulho;`, tenso: `
1;A campainha;A campainha da porta toca. Ninguém entrou.;s-som;;;;
2;O cobrador;Um homem bem vestido conta as moedas do caixa. “Falta.” O dono olha para o chão.;l-moedas;O cobrador passa toda semana.;O cobrador;;
3;Fogo na oficina;Uma faísca pega na palha. O fogo sobe pela parede.;r-fogo;A parede ainda está preta.;;entulho;Salvar a mercadoria:AGI`, estranho: `
1;Relógios errados;Todos os relógios da loja param ao mesmo tempo.;l-silencio;;;;
2;A peça que não vende;“Essa já voltou nove vezes. Sozinha.”;l-frio;A peça está de volta na prateleira.;O lojista;espelho;
3;A lâmina canta;Uma lâmina na parede começa a vibrar. A nota fica cada vez mais alta.;s-som;A lâmina fica calada, menos quando o grupo entra.;;;`, triste: `
1;Um brinquedo na vitrine;Há um cavalinho de madeira pela metade na bancada.;l-silencio;;;;
2;O aprendiz vai embora;O aprendiz se despede. A mestra finge que não liga.;l-choro;A bancada do aprendiz continua limpa.;A mestra;;
3;A última peça;O velho artesão entrega a última peça. As mãos dele não param de tremer.;l-chama;A oficina fechou. A última peça ficou na vitrine.;O velho artesão;;` },
    casa: { leve: `
1;Cheiro de bolo;Um cheiro de bolo toma a casa.;l-vapor;;;;
2;A avó decide;“Ninguém sai daqui sem comer.” Ela já pôs os pratos.;l-brinde;A avó guarda pratos para o grupo.;A avó;;
3;É hoje!;“É hoje! Vai nascer hoje!” A casa inteira corre para todo lado.;l-petalas;O bebê tem um nome parecido com o de alguém do grupo.;;;`, tenso: `
1;O cachorro para;O cachorro para de abanar o rabo e olha para a porta.;l-silencio;;;cachorro;
2;Batem na porta;Três batidas fortes. A dona da casa faz sinal para ninguém falar.;l-porta;A dona da casa trocou a fechadura.;A dona da casa;;
3;Alguém no andar de cima;“Somos só nós na casa.” Lá em cima, uma tábua range.;s-poeira;Há tábuas pregadas na escada.;;;Ouvir de onde vem:PER`, estranho: `
1;Um prato a mais;A mesa está posta. Há um prato a mais.;l-silencio;;;;
2;A criança fala;A criança aponta para alguém do grupo. “Ele já esteve aqui. De noite.”;l-frio;A criança desenhou o grupo na parede.;A criança;papeis;
3;A porta errada;A porta do quarto se abre. Do outro lado não está o quarto.;i-estranho;Aquela porta foi fechada com tijolos.;;;`, triste: `
1;O quarto fechado;Uma porta tem o nome de uma criança. Está fechada há muito tempo.;l-silencio;;;;
2;Esperando;A mãe olha pela janela toda vez que passa alguém. “Ele disse que voltava.”;l-choro;A mãe ainda espera na janela.;A mãe;vela;
3;A mala pronta;Há uma mala na porta. Ninguém na mesa consegue falar.;l-papeis;Falta uma cadeira na mesa.;Quem vai embora;;` },
    nobre: { leve: `
1;O quadro torto;Um criado arruma um quadro. O quadro entorta do outro lado.;l-silencio;;;;
2;Uma dança;Uma nobre estende a mão. “Você não sabe dançar. Ótimo, eu também não.”;l-notas;Comentam aquela dança nos salões.;A nobre;;Dançar:AGI
3;O baile;Os músicos começam. Cem velas se acendem de uma vez.;l-brinde;O grupo agora recebe convites.;;;`, tenso: `
1;Conversa baixa;A conversa para quando o grupo entra. Depois recomeça, mais baixa.;l-olhares;;;;
2;A ofensa;Um jovem nobre joga a luva no chão. “Repita isso.”;l-quebra;O jovem nobre treina todos os dias desde então.;O jovem nobre;;Duelo de palavras:CAN
3;O vinho;Alguém bebe, leva a mão ao pescoço e cai. Há outras taças na mesa.;l-quebra;Ninguém bebe nesta casa sem um provador.;Quem bebeu;frascoVeneno;Notar quem mente:PER`, estranho: `
1;O retrato;Um retrato antigo tem o rosto de alguém do grupo.;l-silencio;;;;
2;O anfitrião não come;O anfitrião serve todos. O prato dele está vazio, e ele não para de olhar.;l-frio;O anfitrião manda perguntar quando o grupo volta.;O anfitrião;;
3;O espelho demora;No espelho do salão, todos se mexem. Um segundo depois.;i-estranho;O espelho do salão está coberto com um pano.;;espelho;`, triste: `
1;Lugar à mesa;Há vinte lugares à mesa. Só um está posto.;l-silencio;;;;
2;O herdeiro;Um menino de roupa cara brinca sozinho num salão enorme.;l-choro;O menino pergunta pelo grupo.;O herdeiro;;
3;A casa vendida;Homens levam os móveis. A velha senhora escolhe uma coisa só para guardar.;l-papeis;Os salões estão vazios. Dá para ouvir o eco.;A velha senhora;caixote;` },
    saber: { leve: `
1;Shhh!;“Shhh!” Ninguém tinha falado nada.;l-silencio;;;;
2;O desafio do livro;“Abra em qualquer página. Eu digo a próxima linha.”;l-papeis;O estudante quer uma revanche.;O estudante;;Duelo de memória:CAN
3;O feitiço errado;Um estalo, fumaça rosa, e todos os papéis da sala voam.;l-faisca;Ainda há papéis presos no teto.;A aprendiz;papeis;`, tenso: `
1;A página cortada;Falta uma página. O corte é novo.;l-papeis;;;;
2;O livro proibido;Um guarda fecha o livro na mão do leitor. “Quem te deu este?”;l-olhares;O livro foi para trás de uma grade.;O leitor;;
3;A chama e os livros;Uma vela cai. O fogo chega à primeira estante.;r-fogo;Uma estante inteira virou carvão.;;pilhaLivros;Salvar os livros:AGI`, estranho: `
1;A tinta molhada;Um livro de cem anos tem uma frase com a tinta ainda molhada.;l-frio;;;diario;
2;Já leram por você;A ficha do livro tem o nome de alguém do grupo. Trinta vezes.;l-papeis;Há mais um nome na ficha do livro.;;;
3;As letras andam;As letras saem das páginas e correm pelo chão, todas para o mesmo canto.;l-ratos;Há um canto com o chão todo riscado de tinta.;;runasChao;`, triste: `
1;A dedicatória;Uma dedicatória antiga: “Volto antes de você terminar este livro.”;l-silencio;;;;
2;Ele esquece;O velho mestre explica a lição. Depois explica de novo. E de novo.;l-choro;O mestre não lembra do grupo, mas sorri.;O velho mestre;;
3;A obra perdida;Água no porão. Uma vida inteira de páginas vira papa nas mãos dela.;l-agua;A estudiosa recomeçou da primeira página.;A estudiosa;papeis;` },
    cadeia: { leve: `
1;O guarda ronca;O guarda dorme sentado. As chaves balançam no cinto.;l-silencio;;;molhoChaves;
2;Dados na cela;“Uma partida? Não vou a lugar nenhum mesmo.”;l-olhares;O preso diz que o grupo ainda deve uma moeda.;O preso;;Dados:DES
3;O preso errado;“Soltem ele! Prendemos o irmão errado!” O irmão errado ri sem parar.;l-brinde;O irmão errado paga bebida para o grupo.;O irmão errado;;`, tenso: `
1;Batem nas grades;Uma caneca bate na grade. Depois outra. Depois todas.;s-som;;;;
2;Um bilhete;Um preso passa um bilhete pela grade. “Leia lá fora.”;l-papeis;A cela de quem deu o bilhete está vazia.;O preso calado;cartaRasgada;
3;A fuga;Um estrondo. Poeira. “Fugiram! Fechem tudo!”;s-poeira;A parede tem um remendo de tijolo novo.;O fugitivo;entulho;Pegar o fugitivo:AGI`, estranho: `
1;A cela limpa;Uma cela está limpa e aberta. Ninguém quer ficar nela.;l-silencio;;;;
2;Ele pediu para ficar;“Não me soltem. Aqui dentro aquilo não entra.”;l-frio;Ele continua na cela. A porta está aberta.;O que não quer sair;;
3;As luzes do corredor;As tochas se apagam, uma por uma, vindo na direção do grupo.;r-escurece;Ninguém faz ronda sozinho naquele corredor.;;olhosEscuro;`, triste: `
1;Riscos na parede;Os riscos na parede contam os dias. São muitos.;l-silencio;;;arranhoes;
2;A visita;Uma menina segura a mão do pai pela grade. “Falta muito?”;l-choro;A menina vem toda semana.;A menina;;
3;A sentença;Leem a sentença em voz alta. Ninguém no corredor se mexe.;l-sino;A cela já tem outro nome na porta.;O condenado;;` },
    porto: { leve: `
1;Gaivota ladra;Uma gaivota rouba o lanche de alguém do grupo.;s-aves;;;;
2;O peixe enorme;“Segura aí! SEGURA!” A linha de pesca puxa três homens.;l-agua;O peixe está pendurado na taverna do cais.;A pescadora;;Puxar a linha:FOR
3;O navio chegou;Sinos, gritos, abraços. Um navio atrasado entra no porto.;l-sino;A tripulação lembra do grupo no cais.;;bandeirolas;`, tenso: `
1;A corda estala;Uma corda estala e passa perto demais.;l-quebra;;;cordasEnroladas;
2;A carga que respira;Um caixote se mexe. Os homens do cais fingem que não viram.;s-poeira;O caixote tem buracos por dentro.;;caixasContrabando;Abrir sem ninguém ver:FUR
3;Homem ao mar;“Homem ao mar!” Uma mão aparece na água, e some.;l-agua;Há uma boia nova no cais.;Quem caiu;;Nadar até lá:VIT`, estranho: `
1;Nenhuma onda;O mar fica liso como vidro.;l-silencio;;;;
2;O barco vazio;Um barco encosta sozinho. A sopa na mesa ainda está quente.;l-vapor;Ninguém quis comprar o barco.;;bote;
3;O que passa embaixo;Alguma coisa enorme passa por baixo do cais. Demora a passar.;l-sombra;Ninguém pesca naquele canto do cais.;;;`, triste: `
1;O lenço;Uma mulher acena com um lenço. O navio já sumiu.;l-silencio;;;;
2;A lista do capitão;O capitão lê quem não voltou. As famílias vão embora uma a uma.;l-choro;O capitão não embarcou mais.;O capitão;papeis;
3;Trazem um corpo;Os pescadores tiram o chapéu. Há alguém na rede.;l-agua;Há flores amarradas no cais.;;flores;` },
    cura: { leve: `
1;O remédio é ruim;“Vai doer menos do que o gosto.”;l-vapor;;;;
2;O paciente foge;Um velho de camisola passa correndo. A curandeira vem atrás.;s-poeira;O velho pergunta quando o grupo ajuda na próxima fuga.;O velho de camisola;;Pegar o velho:AGI
3;Ela acordou;Depois de um mês, ela abre os olhos. “Estou com fome.”;s-luz;Ela manda doces para o grupo.;A paciente;;`, tenso: `
1;Lençol limpo;A curandeira troca um lençol e evita olhar para vocês.;l-silencio;;;;
2;Só há um frasco;Só sobrou um frasco. Há dois pacientes.;l-olhares;Um dos dois não está mais aqui.;A curandeira;;
3;Abram caminho!;Trazem um ferido nos braços. “Preciso de mãos! Você, aperta aqui!”;l-porta;O ferido anda com uma bengala. Está vivo.;O ferido;sangue;Mão firme:DES`, estranho: `
1;A mesma febre;Todos os doentes murmuram a mesma palavra.;s-som;;;;
2;O sangue errado;A curandeira olha o sangue contra a luz. “Isto não devia brilhar.”;s-luz;A curandeira guardou uma amostra.;A curandeira;frascoVeneno;
3;Ninguém sente dor;Por um minuto, ninguém na sala sente dor. Depois, tudo volta.;i-estranho;Os doentes perguntam quando o grupo volta.;;;`, triste: `
1;A cama vazia;A cama do canto está vazia. Ontem não estava.;l-silencio;;;;
2;Segurando a mão;Ela pede para alguém segurar a mão dela. Pode ser qualquer um.;l-choro;Ela deixou um lenço para quem segurou a mão dela.;A senhora;;
3;Não deu tempo;A curandeira para. Lava as mãos devagar. Ninguém pergunta.;l-chama;A curandeira não atende mais à noite.;A curandeira;vela;` },
    noite: { leve: `
1;A entrada;As cortinas se abrem. O salão inteiro aplaude.;l-petalas;;;;
2;O número da plateia;“Preciso de um voluntário.” A luz para em alguém do grupo.;l-olhares;O número da plateia continua no cartaz.;A artista;mascaras;Improvisar:CAN
3;A noite virou festa;A música sobe, o vapor sobe, e estranhos viram amigos.;l-notas;A casa reserva uma mesa para o grupo.;;;`, tenso: `
1;Alguém vigia;No mezanino, alguém não tira os olhos do grupo.;l-olhares;;;;
2;A dívida;“A casa sempre recebe”, diz ela, e dois homens fecham a saída.;l-porta;O nome do grupo está no livro-caixa.;A dona da casa;livroCaixa;Blefar:CAN
3;As máscaras caem;Uma máscara cai. O salão inteiro reconhece o rosto.;l-quebra;Aquele rosto não entra mais aqui.;Quem estava de máscara;mascaras;`, estranho: `
1;A música que falta;A banda toca. Um dos instrumentos toca sem ninguém.;l-notas;;;;
2;O perfume;Um perfume doce passa. Cada um lembra de uma pessoa diferente.;l-petalas;O perfume ficou nas cortinas.;;;
3;O vapor desenha;O vapor toma forma: uma porta, uma escada, alguém esperando.;l-vapor;Há uma marca de mão no espelho. Ela não sai.;;espelho;`, triste: `
1;Sem maquiagem;A artista tira a maquiagem devagar. Ela parece muito cansada.;l-silencio;;;;
2;A última canção;“Esta era dele.” Ela canta, e ninguém bate palma no fim.;l-choro;Ninguém mais pediu aquela canção.;A cantora;;
3;Quem ela esperava;Ela guardou uma cadeira a noite toda. As luzes se apagam.;l-chama;A cadeira continua guardada.;Quem espera;vela;` },
    esgoto: { leve: `
1;O rato de chapéu;Um rato passa com um dedal na cabeça. Ninguém comenta.;l-ratos;;;;
2;O guia dos canos;“Turistas? Cinco moedas e eu mostro onde não pisar.”;l-moedas;O guia cobra menos do grupo.;O guia;;
3;O que a cidade perdeu;Uma grade solta: anéis, colheres, dentaduras e uma coroa de lata.;l-moedas;Alguém já levou a coroa de lata.;;bauAberto;`, tenso: `
1;A água sobe;A água estava no tornozelo. Agora está no joelho.;l-agua;;;;
2;Os ratos fogem;Centenas de ratos passam correndo. Todos na mesma direção.;l-ratos;Não há mais ratos neste trecho.;;ninhoRatos;
3;A comporta;Um estrondo lá na frente. A água vem.;l-agua;A marca da água está na parede, acima da cabeça.;;entulho;Segurar na grade:FOR`, estranho: `
1;O eco responde;O eco responde. Com outra frase.;s-som;;;;
2;Velas na água;Pequenas velas descem pela água, acesas.;l-chama;Há cera na beira do canal.;;vela;
3;A porta limpa;No meio da sujeira, uma porta branca, limpa, sem fechadura.;i-estranho;A porta branca não está mais lá.;;;`, triste: `
1;Um berço;Há um berço velho preso na grade.;l-silencio;;;;
2;Quem mora aqui;Uma família vive atrás dos canos. Eles escondem a comida quando veem o grupo.;l-choro;A família mudou de canto.;O pai da família;sacoDormir;
3;O nome na parede;Uma lista de nomes riscada na pedra. O último é de ontem.;l-frio;Há mais um nome na pedra.;;arranhoes;` },
    cemiterio: { leve: `
1;O coveiro canta;O coveiro canta alto, e muito mal.;l-notas;;;;
2;Uma flor trocada;Duas viúvas discutem. As duas trouxeram flores para o mesmo homem.;l-petalas;As duas viúvas agora vêm juntas.;A viúva;flores;
3;O gato e o enterro;O gato do coveiro dorme em cima do caixão. Ninguém tem coragem de tirar.;l-silencio;O gato agora tem uma casinha com o nome dele.;O coveiro;gato;`, tenso: `
1;Terra mexida;A terra de um túmulo está fofa. E é antiga.;s-poeira;;;;
2;Lanternas à noite;Três lanternas entre os túmulos. Elas se apagam ao mesmo tempo.;l-chama;Há uma pá esquecida perto do muro.;O ladrão de túmulos;;Chegar sem barulho:FUR
3;Batem de dentro;Batem. De dentro do túmulo.;s-poeira;O túmulo está aberto. E vazio.;;tumulo;`, estranho: `
1;Névoa baixa;Uma névoa baixa cobre os pés de todos.;r-nevoa;;;;
2;A data errada;Uma lápide nova. A data é da semana que vem.;l-frio;A data na lápide mudou.;;tumulo;
3;Eles escutam;Os corvos pousam, um em cada túmulo. Todos olham para o grupo.;s-aves;Os corvos voltam quando o grupo volta.;;corvo;`, triste: `
1;Sem nome;Um túmulo pequeno não tem nome. Tem um brinquedo.;l-silencio;;;;
2;Todo domingo;Um velho conversa com uma lápide, como quem conta o dia.;l-choro;Agora são duas lápides, lado a lado.;O velho;flores;
3;A última pá;A última pá de terra cai. Ninguém quer ser o primeiro a ir embora.;l-sino;A grama já começou a crescer ali.;;flores;` },
    ruina: { leve: `
1;Alguém já passou;Na parede, com carvão: “Aqui não tem nada. Já olhei.”;l-silencio;;;;
2;Um colega perdido;“Finalmente gente! Estou aqui há dois dias. Vocês têm pão?”;l-brinde;O colega perdido conta a história, cada vez maior.;O explorador;;
3;A luz na sala;O sol entra por um buraco e a sala inteira brilha em cores.;s-luz;O raio de luz aponta para outro canto agora.;;cristal;`, tenso: `
1;Cai pó do teto;Um fio de pó cai do teto. E para.;s-poeira;;;;
2;Pegadas frescas;As pegadas entram. Nenhuma sai.;s-rastro;Há pegadas novas por cima das antigas.;;ossosChao;Seguir o rastro:PER
3;A passagem fecha;A pedra desce atrás do grupo. Devagar. Sem pressa nenhuma.;l-porta;A pedra está aberta de novo. Não foi o grupo.;;entulho;Segurar a pedra:FOR`, estranho: `
1;O vento muda;O vento para. Depois sopra de dentro para fora.;l-frio;;;;
2;O desenho do grupo;Na parede, um desenho muito antigo. São vocês.;i-estranho;O desenho tem uma pessoa a menos.;;runaChao;
3;As tochas acendem;Tochas apagadas há séculos se acendem. Uma a uma, mostrando um caminho.;l-chama;As tochas ainda estão acesas.;;tocha;`, triste: `
1;Uma mesa posta;Pratos, copos e pó. Eles saíram no meio do jantar.;l-silencio;;;;
2;O diário;A última página: “Se alguém ler isto, diga a ela que eu tentei.”;l-papeis;O diário está no mesmo lugar, fechado.;;diario;
3;Abraçados;Dois esqueletos abraçados no canto. Eles esperaram juntos.;l-choro;Alguém deixou flores no canto.;;ossosChao;` },
    estrada: { leve: `
1;O burro parado;Um burro parado no meio da estrada. O dono já desistiu.;s-poeira;;;;
2;Contador de histórias;“Andar sozinho é chato. Troco uma história por uma companhia.”;l-notas;O viajante deixou um sinal no caminho: está tudo bem.;O viajante;;
3;A caravana colorida;Carroças pintadas, sinos e música. “Jantem com a gente!”;l-brinde;A caravana riscou um desenho de boas-vindas na pedra.;A chefe da caravana;fogueira;Aguentar a bebida:VIT`, tenso: `
1;A estrada vazia;Era para ter gente nesta estrada.;l-silencio;;;;
2;O pedágio;“A ponte é nossa. Cinco moedas por cabeça.” Não há placa nenhuma.;l-moedas;O pedágio agora tem uma placa.;O cobrador da ponte;barricada;Convencer:CAN
3;Alguém atrás;Poeira atrás do grupo. Cavalos. Muitos, e com pressa.;s-poeira;O chão ainda tem as marcas dos cavalos.;;;Esconder-se a tempo:FUR`, estranho: `
1;A placa;A placa aponta para onde o grupo veio. Com o nome para onde o grupo vai.;l-silencio;;;placaDirecao;
2;O mesmo lugar;Aquela árvore torta de novo. É a terceira vez.;r-nevoa;A árvore torta tem uma fita amarrada.;;;Achar o caminho:PER
3;O viajante sem rosto;Alguém de capa passa em silêncio. Embaixo do capuz não há nada.;l-sombra;Ninguém passa por aqui depois do pôr do sol.;O viajante de capa;;`, triste: `
1;Uma cruz na beira;Há uma marca na beira da estrada, com flores novas.;l-silencio;;;flores;
2;Com a casa nas costas;Uma fila de gente carrega tudo o que tem. Ninguém conversa.;l-choro;Alguns daquela fila ficaram por perto.;A mulher da fila;;
3;O cavalo que espera;Um cavalo selado espera ao lado de um homem caído.;s-aves;O cavalo ainda ronda aquele trecho.;;corpoCaido;` },
    mata: { leve: `
1;O esquilo atrevido;Um esquilo leva uma coisa pequena da mochila e sobe na árvore.;s-folhas;;;;
2;Histórias no fogo;“Minha vez. Essa é de verdade.” A fogueira estala.;l-chama;Há um círculo de pedras onde foi a fogueira.;;fogueira;
3;Os vaga-lumes;Um vaga-lume. Dez. Mil. A mata inteira se acende.;s-luz;Os vaga-lumes voltam ao mesmo lugar.;;flores;`, tenso: `
1;Silêncio na mata;Os pássaros param de cantar. Todos juntos.;s-aves;;;;
2;Olhos no escuro;Dois olhos na beira da luz. Depois, mais quatro.;s-olhos;Há marcas de garra na casca da árvore.;;arranhoes;
3;A árvore cai;Um estalo, e outro. “Corre!”;s-poeira;A árvore caída virou passagem para os bichos.;;arvoreTombada;Sair da frente:AGI`, estranho: `
1;O círculo;Os cogumelos formam um círculo perfeito. Dentro dele não há vento.;l-silencio;;;cogumelos;
2;A voz conhecida;Uma voz chama alguém do grupo pelo nome. É a voz de quem está ao lado.;s-som;Ninguém responde a chamados naquela mata.;;;Não responder:CAN
3;A mata andou;As árvores não estão onde estavam.;r-nevoa;O caminho de antes não existe mais.;;;`, triste: `
1;Filhote;Um filhote chama. Ninguém responde.;l-silencio;;;;
2;O acampamento de outro;Uma fogueira fria, uma barraca, uma carta que ninguém mandou.;l-papeis;A barraca caiu. A carta não está mais lá.;;barracaRasgada;
3;A árvore dos nomes;Dois nomes num coração, na casca. Um deles foi riscado com força.;l-choro;Brotou um galho novo em cima dos nomes.;;;` },
  };
  const P = {}; for (const [l, T] of Object.entries(D)) { P[l] = {}; for (const [t, s] of Object.entries(T)) P[l][t] = s.trim().split('\n').map((x, i) => { const [m, n, tx, fx, lem, qm, mk, jg] = x.split(';'), [jn, ja] = (jg || '').split(':'); return { k: l + '.' + t + i, tm: +m, n, tx, fx, lem: lem || '', qm: qm || '', mk: mk || '', jg: jn ? { n: jn, a: ja } : null }; }); }
  return { P };
})();
