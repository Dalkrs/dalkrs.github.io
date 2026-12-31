/* ---------------------------------------------------------------
   10g-plantas2. A BIBLIOTECA DE PLANTAS, segunda parte (lote 557) — tavernas, estalagens, templos, casas do senhor, guildas, quartéis,
   bibliotecas, torres do mago, cadeias, casas de banhos, enfermarias e casas noturnas; e os andares de hospedagem.
   Uma planta por linha: id | nome | riqueza (p c r) | de onde vem | linhas (da rua ao fundo) | colunas | o desenho | as portas | estilos
   | os cômodos que não são os de sempre daquele prédio (a lista de cada prédio vem antes). A gramática é a do 10g-plantas.
   Estilos: n nórdico, a anão, o oriental, d desértico, e élfico, c comum; o número é o peso.
   --------------------------------------------------------------- */
(() => {
  const MP = ModelosPlanta, { P, patio } = MP._k, EST = { n: 'nordico', a: 'anao', o: 'oriental', d: 'desertico', e: 'elfico', c: 'comum' }, OUT = /patio|horto/;
  const cods = s => Object.fromEntries((s || '').split(' ').filter(Boolean).map(x => { const k = x.indexOf(':'); return [x.slice(0, k), x.slice(k + 1)]; }));
  function planta(l, base, casa) {
    const cp = l.split('|').map(x => x.trim()), [id, n, q, tx, u, v, g, li, est] = cp, ex = cp.slice(9).join('|'), G = g.split(' '), R = Object.assign({}, base, cods(ex)), s = {}; for (const ch of new Set(G.join(''))) s[ch] = R[ch];
    const e = {}; for (const m of (est || '').matchAll(/([naodec])(\d)/g)) e[EST[m[1]]] = Number(m[2]);
    return P(id, n, q, tx, { u, v, g: G, s, l: li, casa: casa ? 1 : 0, pat: Object.values(s).some(x => OUT.test(x)) ? 1 : 0 }, e);
  }
  const poe = (tipo, base, txt, casa) => { MP.MODELOS[tipo] = (MP.MODELOS[tipo] || []).concat(txt.trim().split('\n').map(l => planta(l, cods(base), casa))); };
  const X = 'X:*quarto,quarto|quarto Z:*banheiro,quarto|quarto';

  /* ================= a taverna, a taverna com hospedagem e a estalagem ================= */
  const VELHAS = MP.MODELOS.taverna; MP.MODELOS.taverna = VELHAS.filter(m => m.id === 'direto').map(m => Object.assign({}, m, { q: 'pc', tx: 'O salão ocupa quase tudo; a cozinha fica logo atrás do balcão', f: K => MP._k.frente(K, { hub: 'salao', g: 0.6, gMax: 14, dir: 1, lista: ['cozinha+despensa', 'adega', '>banheiro'], mais: ['deposito', 'reservado'] }) }));
  MP.MODELOS.tavernaInn = VELHAS.filter(m => m.id !== 'direto').map(m => Object.assign({}, m, { q: m.id === 'patio' ? 'cr' : 'pcr' }));
  const TAV = 'S:salao K:cozinha A:adega D:despensa B:banheiro E:escritorio C:corredor J:patioMesas R:reservado P:passagem V:varanda M:salaJogos G:cervejaria T:palcoSala W:vestibulo H:cocheira L:lar O:deposito Q:quarto ' + X;
  poe('taverna', TAV, `
umasala|Balcão e mais nada|p|A cervejaria de aldeia: a sala da casa aberta para os vizinhos|1:6|4 1.4:3:4|SD|S-D|n2
esquina|Balcão de esquina|pc|O bar de Pompeia: o balcão na rua, o fogo atrás e a despensa ao lado|4 3|4 3|SS KD|S-K K-D|d2
jardim|Salão e jardim|cr|Nos dias quentes, todo mundo bebe debaixo da parreira|4 3 3|3 3 3|SSS KJJ BJJ|S-K S-J J-B|d3e2o2
tresalas|Três salas e um corredor|c|A taverna de aldeia com as três salas de sempre: o salão, a sala fina e a sala dos jogos|3 3 3|4 c 3|SCR SCM KCA|C=S C-R C-M C-K C-A|c3
cervejaria|Cervejaria|cr|Os tachos ficam à vista de quem bebe|4 3 3|3 3 3|SSS KGG DGG|S=G S-K K-D|a3c2n2
nichos|Salão com nichos|r|Cada grupo fecha a cortina do seu nicho|3 3 3|3 5:5 3|RSM TSN USK|S-R S-T S-U S-M S-N S-K|c2o2|M:reservado N:reservado T:reservado U:reservado
compridao|Salão comprido|pc|Uma mesa de ponta a ponta e o fogo no meio|1:6|3 6:6 3|KSA|S-K S-A|n6
vinhos|Casa de vinhos|r|A adega fica atrás do salão, no fresco|4 4|4 3|SR AE|S-R S-A R-E|e4d2
quintal|Mesas na rua|pc|O portão dá nas mesas de fora; o salão fica no fundo|3 4 3|4 3|JJ SK SD|J-S S-K K-D|d3o2
teatro|Taverna com palco|cr|O palco no fundo, com a coxia de um lado e a cozinha do outro|4 3|3 4:4 3|SSS KTO|S=T S-K S-O|c2e2|O:camarim
jogatina|Casa de jogos|r|O salão, duas salas de jogo e o cofre bem trancado|3 3 3|5 3 3|SMM SNN KEB|S=M S=N S-K N-E N-B||N:salaJogos E:escritorio+cofre
estreita|Bar de corredor|c|Um lote fino: o balcão, a sala dos amigos, a cozinha e um pátio no fundo|3 3 3 3|4 c|SP RP KP JP|P=S P-R P-K P-J|o6
trescaves|Três salões|cr|Um salão para cada barulho: o da rua, o das canções e o dos jogos|4 4 3|4 4|SS TU KA|S=T S=U T-K U-A|a4|T:salao U:salaJogos
balcaomeio|Balcão no meio|c|O balcão fica no centro e serve as três salas|4 5|3 3 3|SSS RKM|S-R S-K S=M|c2
passagem|Passagem cruzada|c|Um corredor da porta ao fundo: de um lado bebe-se, do outro trabalha-se|3 3 3|5 c 3|SPK SPD SPA|P=S P-K P-D P-A|c2a2
cais|Taverna do cais|pc|A varanda para olhar os barcos, e o salão atrás|1:3:3 3 3|4 3|VV SK SD|V-S S-K K-D|c2
fundos|Saída pelos fundos|p|Do salão sai um corredor torto, com uma sala que não está no mapa de ninguém|3 3 3|3 3 3|SSK SSD RCC|S-K K-D S-C C-R|
vestibulo|Casa de pasto|r|Quem chega é recebido, deixa a capa e só então entra|3 4 3|3 3:3:4 3|NWR SSS KBE|W-N W-R W=S S-K S-B S-E|e3c2|N:salaJogos
ferradura|Salão em ferradura|c|O salão dá a volta no pátio, e de qualquer mesa se vê o céu|4 3 3|3 3 3|SSS MJR KJB|S=M S=R S-J M-K R-B|d3|M:salao R:salaJogos
alpendres|Dois salões separados|c|O salão do povo e o salão de quem paga mais, cada um com o seu lado do balcão|4 3 3|4 c 4|SCU KCA BCO|C=S C=U C-K C-A C-B C-O|c2|U:salao`);
  MP.MODELOS.taverna.push({ id: 'patio', n: 'Taverna do pátio', q: 'cr', tx: 'O salão na rua e as salas em volta de um pátio com mesas', min: [13, 13], est: { desertico: 3, oriental: 3 }, f: K => patio(K, { hub: 'salao', patio: 'patioMesas', lista: ['cozinha+despensa', 'reservado', 'adega', 'salaJogos', '>banheiro'], mais: ['reservado', 'deposito'] }) });
  poe('tavernaInn', TAV, `
alafundo|Ala dos quartos no fundo|pcr|O barulho fica no salão; uma porta, um corredor e os quartos|4 c 4|3 3 3|SSK CCC XXX|S-K S-C C-X|c3
alalado|Ala dos quartos ao lado|pc|O corredor sai do lado do salão e corre a casa inteira|4 3|5 c 4|SCX KCX|S-K S-C C-X|c2n2
aladupla|Corredor com quartos dos dois lados|cr|O corredor entra pelo fundo do salão, com portas de um lado e do outro|4 6:6|3 2:3 c 2:3 3|SSSKK XXCZZ|S-K S-C C-X C-Z|c4
ele|Corredor em L|cr|O corredor dobra a esquina: quem está no salão não vê os quartos|3 3 c 3|3 2:3 c 4|SSUX KKUX CCUX ZZUX|S-U S-K U=C U-X C-Z|c2|U:corredor
pouso|Pouso de estrada|p|Um lote fino, dois quartos e um corredor|3 3 3 3|4 c|SC KC QC UC|S=C C-K C-Q C-U|n2o2|U:quarto
cocheira|Com cocheira do lado|cr|Quem chega a cavalo guarda o bicho debaixo do mesmo teto|4 c 4|3 3 4|SKH CCH XXH|S-K S-C C-H C-X|c2n2
postas|Estalagem de posta|cr|A carroça passa por baixo da casa e para no pátio; os quartos ficam dos dois lados dele|4 6:6|4 3:4:7 4|SPK XJZ|P-S P-K P-J J-X J-Z|c2d2|J:patioServico
duasalas|Salão entre duas alas|cr|O salão no meio e um corredor de quartos de cada lado|4 3|3 c 4 c 3|XCSUZ XCKUZ|S-C S-U S-K C-X U-Z|c2a2|U:corredor
palha|Cama coletiva|p|Paga-se pouco e dorme-se junto|4 c 4|4 3|SK CC TB|S-K S-C C-T C-B|n3|T:dormitorio
suites|Quartos com banho|r|Poucos quartos, e cada um com a sua banheira|4 3 5|4 c 4|SSS KCE XCZ|S-C C-K C-E C-X C-Z|e2c2|X:*quarto+banheiro|quarto+banheiro Z:*quarto+banheiro|quarto+banheiro
portaria|Portaria e salão|cr|O hóspede tem a porta dele; o salão é de quem quiser|3 3 4|4 2:3:4 4|SWE SCK XCZ|W-S W=C W-E C-K C-X C-Z|c3|W:atendimento
hatago|Hospedaria de estrada oriental|c|Um corredor de terra da rua ao fundo, com o jardim no meio e os quartos atrás|3 3 2:3:4 5|4 c|SP KP JP XP|P=S P-K P-J P-X|o6|J:patio
casalonga|Casa comprida com quartos|pc|O salão com o fogo no meio e o corredor dos quartos numa ponta|3 3|3 5:5 c 4|KSCX DSCX|S-K K-D S-C C-X|n5
palco|Palco e quartos|r|Os artistas dormem na casa|4 3 4|4 c 4|SSS TCK XCZ|S=T S-C C-K C-X C-Z|e2
fermento|Cervejaria com quartos|c|A cerveja é feita ali, e quem prova demais já fica|3 3 c 4|4 3|SG SK CC XX|S=G S-K S-C C-X|a3n2
jardimquartos|Quartos para o jardim|cr|O corredor passa pelo jardim antes dos quartos|4 c 5|4 3:3:5 4|SSK CCC XJZ|S-K S-C C-J C-X C-Z|e3o2|J:patio
corredorT|Corredor em T|cr|O corredor atravessa o serviço e se abre na ala dos quartos|4 3 c 4|3 2:3 c 4|SSSS KKCA UUUU XXXX|S-K S-C C-A C=U U-X|c2a2|U:corredor
reservados|Salas reservadas e quartos|r|Salas fechadas para negócios de um lado, serviço do outro, quartos atrás|3 3 c 4|3 3 3 3|RSSK MSSB CCCC XXXX|S-R S-M S-K S-B S-C C-X|c2
terreiro|Terreiro na frente|pc|Os cavalos esperam no terreiro murado|3 4 c 4|4 3|JJ SK CC XX|J-S S-K S-C C-X|d4|J:patioServico
familia|Com a casa do dono|pc|O estalajadeiro mora numa ponta do corredor|4 c 4|3 3 3|SKL CCL XXL|S-K S-C C-L C-X|c2`, 1);
  const Fq = MP._k.F, Q = (q, m) => Object.assign({ t: 'q', q }, m), qm = K => K.q || 'c', R = (id, n, q, tx, min, f, est) => ({ id, n, q, tx, min, f, est: est || {}, rep: 1 });
  MP.MODELOS.hospedaria = [
    R('lateral', 'Portaria e corredor de lado', 'cr', 'A portaria na rua, e todos os quartos olhando para o mesmo lado', [9, 8], K => Fq.lateral(K, Q(qm(K), { fim: 'banheiro' }))),
    R('te', 'Corredor em T', 'pcr', 'O corredor bate no de trás e se divide', [11, 11], K => Fq.te(K, Q(qm(K), { fim: 'banheiro' }))),
    R('hotel', 'Sala de estar e saletas', 'r', 'Uma sala de estar na entrada, a portaria do outro lado e quartos com saleta', [12, 12], K => Fq.comum(K, Q('r', { a: 'sala', b: 'atendimento' }))),
    R('camas', 'Camas de aluguel', 'p', 'Aluga-se a cama, não o quarto', [9, 8], K => Fq.dormitorio(K), { nordico: 2 }),
    R('anel', 'Dois corredores', 'cr', 'Dois corredores, com uma ilha de quartos no meio', [11, 16], K => Fq.anel(K, Q(qm(K), { fim: 'banheiro' }))),
    R('corredor', 'Corredor no meio', 'pc', 'Uma porta, um corredor e quartos dos dois lados', [6, 8], K => Fq.corredor(K, Q(qm(K), { fim: 'banheiro' }))),
    R('beco', 'Casinhas num beco', 'pc', 'Cada hóspede tem a sua porta para o beco', [9, 11], K => Fq.beco(K, Q('c')), { desertico: 3, oriental: 2 }),
    { id: 'patio', n: 'Quartos em volta do pátio', q: 'cr', tx: 'Os quartos dão para o pátio; em cima, para a varanda', min: [13, 13], est: { desertico: 4, oriental: 3 }, f: K => patio(K, { hub: 'atendimento', lista: ['cozinha+despensa', 'banheiro', 'refeitorio'], mais: ['quarto', 'quarto+banheiro'] }) },
  ];
  poe('hospedaria', 'W:atendimento E:escritorio C:corredor U:corredor R:refeitorio K:cozinha J:patio P:passagem D:deposito H:cocheira O:banhos V:varanda T:dormitorio N:capela L:lar B:banheiro S:sala ' + X, `
simples|Portaria e corredor|pc|O balcão com as chaves, o corredor e os quartos|3 c 4|4 3|WE CC XX|W-E W-C C-X|c3
desjejum|Com sala de desjejum|cr|Só se serve a primeira refeição do dia|4 c 4|4 3 3|WRK CCC XXX|W=R R-K W-C C-X|c3
jardimmeio|Jardim entre dois corredores|r|Todo corredor olha para o jardim|3 7:6|3 c 3:3:6 c 3|WWWWW XCJUZ|W=C W=U C-J C-X U-Z|o5e3
caravana|Caravançarai|cr|Uma porta só, grande, para o camelo passar; os quartos em volta e os animais no fundo|3 6:6 4|4 3:4:8 4|EPD XJZ HHH|P-E P-D P-J J-X J-Z J-H|d6|J:patioServico
ribate|Pouso fortificado|cr|O pátio, os quartos e, no fundo, o lugar de rezar|3 6:6 3|3 3:4:8 3|EPD XJZ KNB|P-E P-D P-J J-X J-Z J-N N-K N-B|d4
termas|Com casa de banhos|cr|Primeiro o banho, depois o quarto|4 c 4|3 4|WO CC XX|W-O W-C C-X|o4e2
varandao|Varanda corrida|pc|Todos os quartos dão numa varanda só|1:3:3 4|6:6 3|VW XW|V-X V-W|d3o2
peregrinos|Pouso de peregrinos|p|Dois dormitórios e uma capela|3 4 3|4 c 4|WWE TCI NNN|W-E W-C C-T C-I C-N|c2|I:dormitorio
estrada|Posto de estrada|c|O cavalo entra por uma porta e o dono pela outra|4 c 4|3 3 4|EWH CCH XXH|W-E W-H W-C C-X|c2n2|H:cocheira
familia|Casa de família|p|A dona da casa aluga os quartos que sobram|4 c 4|3 4 3|WLK CCC XXX|W-L L-K W-C C-X|c2n2
nobres|Aposentos para nobres|r|Cada hóspede tem sala e quarto|4 c 6:6|4 3:3:4 4|SWB CCC XXX|W-S W-B W-C C-X|e3c2|B:biblioteca X:*sala+quarto|sala+quarto
salacentral|Quartos em volta da sala|pc|Sem corredor: todas as portas dão na sala do fogo|3 3 3|3 4:4 3|QLA ILM KLB|L-Q L-I L-K L-A L-M L-B|n4a2|Q:quarto I:quarto A:quarto M:quarto
ele|Corredor em L|cr|O corredor dobra a esquina|3 3 c 3|3 2:3 c 4|WWUX EEUX CCUX ZZUX|W-U W-E U=C U-X C-Z|c2`, 1);

  /* ================= o templo ================= */
  poe('templo', 'N:nave S:sacristia Q:quarto D:deposito P:portico J:patio H:horto B:biblioteca T:santuario C:corredor U:corredor V:vestibulo L:batisterio O:oferendas K:capela G:colunas E:enfermaria R:refeitorio Y:cripta', `
grego|Pórtico, nave e tesouro|cr|O templo grego: o pórtico de colunas, a sala do deus e, atrás, o quarto das oferendas|1:3:4 6:5 3|1:6|P N O|P=N N-O|c2e2
nilo|Pátio, colunas e santuário|r|Cada sala é mais escura que a anterior, até chegar ao deus|4 3 3|3 3:3:4 3|JJJ GGG OTD|J=G G-O G-T G-D|d5
basilica|Basílica|r|A nave alta com uma ala de cada lado, e o batistério junto da porta|3 7:6 3|3 5:4 3|LVO ANB DSQ|V-L V-O V=N N=A N=B N-S S-D S-Q|c4|A:capela B:capela
cruz|Planta em cruz|cr|A nave encontra os dois braços, e o coro fica no fundo|3 3 3|3 4:4 3|LNO ANB STQ|N-L N-O N=A N=B N=T T-S T-Q|c4e2|A:capela B:capela
volta|Santuário com volta|cr|O fiel dá a volta no santuário por um corredor escuro|1:3:3 4 3:3:5 c|c 5:4 c|PPP NNN CTU EEE|P=N N=C N=U N-T C=E|o3d2|E:corredor
torii|Santuário do bosque|pc|O pátio de cascalho, a sala de rezar e a casa do deus, que ninguém abre|3 4 3|1:6|J N T|J-N N-T|o6
monge|Templo e casa do monge|pc|De um lado reza-se; do outro, um corredor leva à casa de quem cuida|3 3 3|5 c 3|NCQ NCI SCK|N-S N-C C-Q C-I C-K|o2c2|I:quarto K:cozinha
hipostilo|Sala de colunas e pátio|cr|A fonte para se lavar no pátio e, depois dela, a floresta de colunas|4 5:5|3 5:4 3|LJB NNN|J-L J-B J=N|d6
galerias|Igreja de madeira|c|Uma galeria estreita em volta da nave guarda o frio do lado de fora|1:3:3 5:4 3|c 4:4 c|PPP CNU TTT|P=N P=C P=U N-T|n6
ermida|Ermida|p|Uma sala para rezar e um canto para dormir|1:6|4 3|NQ|N-Q|n2
terreiro|Santuário de beira de estrada|p|O terreiro, o altar e a casa do zelador|3 4|4 3|JJ NQ|J-N N-Q|d3o2
oraculo|Oráculo|r|A pergunta se faz na nave; a resposta vem de baixo|3 4 4|3 4:4 3|PPP DNB YYY|P=N N-D N-B N-Y|c1d2
criptas|Templo dos mortos|cr|Um corredor de criptas atrás do altar|5 5:5|4 c 4|NNN YCI|N-C C-Y C-I|a3c1|Y:*cripta|cripta I:*cripta|cripta
fogo|Templo do fogo|cr|Quatro corredores em volta da chama; ninguém chega perto dela|3 c 3:3:5 c|c 5:4 c|PPP AAA CTU EEE|P=A A=C A=U A-T C=E|d5|A:corredor E:corredor
bosque|Claustro das árvores|cr|O altar é uma árvore, no meio do templo|3 4 4|3 4:4 3|PPP AHB SHQ|P-H P-A P-B H-S H-Q|e7|A:capela B:capela
nichos|Salão dos ancestrais|r|Seis capelas de pedra, três de cada lado|3 3 3 3|3 4:4 3|ANB CNE FNI STO|N=A N=B N=C N=E N=F N=I N=T T-S T-O|a6|A:capela B:capela C:capela E:capela F:capela I:capela
doisdeuses|Dois altares|c|Dois deuses dividem o mesmo teto, e cada um tem a sua nave|3 5 3|4 4|PP NM SO|P=N P=M N-S M-O|c1o1|M:nave
escola|Templo com escola|cr|Atrás do altar, a escola dos noviços|5 3 3|4 c 4|NNN BCQ RCK|N-C C-B C-Q C-R C-K|c2|Q:dormitorio K:cozinha+despensa
caridade|Templo e enfermaria|pc|Quem não pode andar reza da cama|4 3|4 4|NE SD|N-E N-S E-D|c2|D:banheiro
batismo|Batistério na entrada|c|Ninguém entra sem passar pela água|3 5 3|4 3|LL NN SQ|L=N N-S N-Q|c2e1
torre|Torre na porta|cr|O sino fica em cima da entrada|3 5 3|3 3:3:4 3|DVO NNN SSQ|V-D V-O V=N N-S N-Q|c3|D:batisterio
romaria|Igreja de romaria|r|Os romeiros passam por trás do altar e param em cada capela|4 4 c 4|c 6:6 c|NNN CTU EEE XXX|N=C N=U N=T C=E E-X|c2|E:corredor X:*capela|capela
casatemplo|Casa que virou templo|p|A sala da frente é do deus; o resto, da família|3 3|4 4 3|NLQ NLK|N-L L-Q L-K|c1|L:lar K:cozinha`);

  /* ================= a casa do senhor ================= */
  poe('senhor', 'N:nobre V:vestibulo K:cozinha+despensa B:biblioteca E:escritorio+cofre C:corredor Q:quartoSenhor+banheiro R:quarto G:galeria S:sala J:patio H:horto M:musica A:arsenal T:salaJantar O:capela L:criados D:deposito F:guarda P:passagem U:quarto X:*quarto+banheiro,quarto|quarto', `
agah|Salão entre duas alas|cr|O serviço numa ala, a família na outra e o salão no meio|3 3 3|3 5:5 3|KNB DNQ LNR|N-K N-D N-L N-B N-Q N-R|c4
simetrica|Frente nobre|r|À esquerda recebe-se, à direita janta-se; a família vive atrás do corredor|4 c 5|4 3 4|NVT CCC KQB|V-N V-T V-C C-K C-Q C-B|c3
telas|Passagem das telas|cr|Uma passagem separa a cozinha do salão, e só a mesa alta fica longe dela|4 4|3 c 5:4 3|KPNQ LPNB|P-K P-L P=N N-Q N-B|c3|Q:quartoSenhor
casaforte|Casa-forte|c|A guarda na porta, as armas à mão e o salão atrás de parede grossa|3 3 4|3 3:3:4 3|AFE NNN KKQ|F-A F-E F-N N-K N-Q|a3n2|Q:quartoSenhor
galerialonga|Galeria comprida|r|Quadros de ponta a ponta, e uma porta para cada quarto|4 1:3:3 5|4 3:3:4 4|NVT GGG XXX|V-N V-T V=G G-X|c2e2
enfiada|Salas em sequência|r|Da saleta à música e da música ao salão|3 4 3 3|4 c 4|SSM NNN KCQ BCR|S=M S=N N-C C-K C-B C-Q C-R|e3c2
vila|Vila de campo|r|O salão no centro e um cômodo em cada canto|3 4 4|4 4:4 4|SVB KNT QNR|V-S V-B V=N N-K N-T N-Q N-R|c3
domus|Casa com átrio e jardim|r|Os clientes esperam no átrio; os amigos chegam ao jardim|3 3 3 3|3 4:4 3|DVE QGR SJT KJO|V-D V-E V=G G-Q G-R G-J J-S J-T J-K J-O|d3c1|E:escritorio Q:quarto
doispatios|Dois pátios|r|O primeiro pátio é das visitas; o segundo, só da família|4 4 3 4|3 4:4 3|NNN AJB SSS KIQ|N-J J-A J-B J-S S-I I-K I-Q|o4d3|I:horto A:quarto
varandaoriental|Varanda e salas em fila|cr|Uma galeria corre ao lado das salas, até a mais reservada|3 3 3 3|6:5 c|VC NC SC QC|V=C C-N C-S C-Q|o6|V:varanda
jarl|Salão do chefe|pc|O fogo no meio, os guerreiros nos bancos e o chefe no fundo|3 3|3 7:6 3|ANQ KNR|N-A N-K N-Q N-R|n6|Q:quartoSenhor
cavada|Salão de pedra|cr|O salão dos escudos e um corredor de portas pesadas|4 3 3 3|4 c 4|NNN ACT KCQ ECD|N-C C-A C-T C-K C-Q C-E C-D|a5
jardimcentral|Casa do jardim|r|Todos os cômodos olham para o mesmo jardim|1:3:3 3 3 3|3 4:4 3|VVV NHS QHB KHR|V-H H-N H-S H-Q H-B H-K H-R|e6|V:varanda Q:quartoSenhor
hospedes|Ala dos hóspedes|cr|Atrás do corredor, só quartos para visitas|4 c 5|4 3 3|NTK CCC XXX|N=T T-K N-C C-X|c2
capela|Com capela|cr|A família reza sem sair de casa|4 c 4|3 4 3|ONS CCC KQR|N-O N=S N-C C-K C-Q C-R|c2
audiencia|Salão de audiências|r|O povo entra, pede e sai; o corredor do fundo é da casa|3 3 c 4|3 3 3 3|FNNE FNNB CCCC KQRL|N-F N-E N-B N-C C-K C-Q C-R C-L|c2|E:escritorio
fortificada|Pátio de armas na frente|cr|Portão, pátio, guarda e só depois a casa|4 4 4|4 3 3|JJF NNS KCQ|J-F J-N N=S N-K N-C C-Q|d3|J:patioTreino C:galeria
mercador|Casa do mercador|cr|O negócio fica na rua, e a família em cima e atrás|3 4 3 3|4 c 4|EEA NNN KCQ BCR|E-A E-N N-C C-K C-Q C-B C-R|c2|E:atendimento A:armazem
caca|Pavilhão de caça|c|Troféus nas paredes e lama no chão da varanda|1:3:3 3 3|3 4:4 3|VVV GNA KNQ|V-N N=G N-A N-K N-Q|n2e3|V:varanda Q:quarto
eixo|Galeria no eixo|r|Uma galeria larga da porta ao fundo, com quatro salas de cada lado|3 3 3 3|4 3:3:4 4|NGM TGB KGS QGR|G-N G-T G-K G-Q G-M G-B G-S G-R|c2
falido|Fidalgo falido|p|O salão ainda impressiona, mas a família vive em volta do fogo|4 3|4 3|ND YQ|N-D N-Y Y-Q||Y:lar Q:quarto
cozinhafora|Cozinha do outro lado do pátio|c|O cheiro e o fogo ficam longe das visitas|4 3 4|3 3 3|NNQ JJJ KLD|N-Q N-J J-K J-L J-D|d2|J:patioServico`, 1);

  /* ================= a guilda ================= */
  poe('guilda', 'S:salao A:atendimento R:reuniao E:escritorio+cofre O:oficina T:treino G:arsenal K:cozinha B:biblioteca D:deposito C:corredor Q:quarto J:patioTreino M:missoes V:vestibulo L:loja N:loja H:enfermaria P:capela F:galeria I:laboratorio U:salao Y:palcoSala W:auditorio X:*oficina|oficina Z:*quarto,banheiro|quarto', `
missoes|Mural de missões|c|O salão, o balcão de quem paga e o mural de quem precisa|3 3 3|3 3 3|SSA SSM KRE|S=A S=M S-K S-R M-E|c3
treino|Guilda com pátio de treino|cr|Bebe-se na frente e apanha-se no pátio|4 3 3|3 4:4 3|SSM GJK TJR|S=M S-J J-G J-K J-T J-R|c2d2
mercadores|Casa dos mercadores|r|Duas lojas na rua, o salão nobre e as salas de contas|3 4 3 3|4 2:3:4 4|LVN SSS RCE DCB|V-L V-N V=S S-C C-R C-E C-D C-B|c3
irmandade|Irmandade|c|O salão, a capela e os leitos dos irmãos velhos|4 3|3 5:4 4|PSH DSH|S-P S-D S-H|c3
oficios|Corredor de oficinas|cr|Cada mestre com a sua porta|3 6:6|4 c 4|ACR XCZ|C-A C-R C-X C-Z|a2c2|Z:*oficina,deposito|oficina
fachada|Loja de fachada|pc|Na frente vende-se chapéu; atrás da segunda porta, outra coisa|3 3 4 3|3 3 3|LLL DCO SSS TQG|L-D L-C L-O C-S S-T S-Q S-G|c2
arcana|Guilda dos magos|r|Livros, salão, e um laboratório bem longe da porta|3 4 3 3|4 c 4|BBR SSS ICQ DCE|B=R B=S S-C C-I C-D C-Q C-E|e3
patrono|Casa com pátio de honra|r|Portão, pátio e, no fundo, o salão dos banquetes|3 4 4 3|3 3 3|NVE JJJ SSS KRB|V-N V-E V-J J-S S-K S-R S-B|c2d2|V:passagem J:patio E:escritorio
forja|Forja dos mestres|cr|A forja fica à vista de todos, no coração da casa|4 3 3|3 4:4 3|SSS GOF GEF|S=O S-G S-F O-E|a6|O:forja
barracao|Barracão|p|Um salão, um depósito e um catre|3 3|4 3|SD SQ|S-D S-Q|n2
bancada|Salão dos bancos|pc|Um fogo no meio e lugar para todo mundo|3 3|3 6:6 3|KSG DSR|S-K S-D S-G S-R|n5
alojamento|Com alojamento|cr|O sócio que chega de viagem tem quarto|4 c 4|5 3|SM CC ZZ|S=M S-C C-Z|c3
contratos|Casa de contratos|r|Balcão, guarda, corredor e portas com chave|4 c 4|3 3 3|AAF CCC ERD|A-F A-C C-E C-R C-D|c1a1|F:guarda E:escritorio
assembleia|Assembleia|r|Cabe a cidade inteira para votar|3 5:4 3|3 3 3|EAR WWW DCB|A-E A-R A=W W-C C-D C-B|c2|E:escritorio
aventureiros|Quartel dos aventureiros|cr|Treino, armas, cama e curandeiro no mesmo corredor|4 3 3 3|4 c 4|SSS TCG HCQ KCB|S-C C-T C-G C-H C-Q C-K C-B|c3|Q:dormitorio
bardos|Casa dos bardos|cr|O palco, a sala de ensaio e a cozinha|4 4|4 3 3|SSM YKK|S-M S=Y S-K|e4|M:musica
cacadores|Casa dos caçadores|pc|A varanda para limpar a caça e a sala dos troféus|1:3:3 4 3|3 3 3|VVV SSF OGD|V-S S=F S-O S-G F-D|n3e2|V:varanda
navegantes|Casa dos navegantes|c|A mesa de mapas, o salão e o armazém|3 3 4|4 3|SR SM AE|S-R S=M S-A M-E|c1|A:armazem R:reuniao M:reuniao
patiofrente|Pátio dos ofícios na rua|cr|Trabalha-se ao ar livre, à vista de quem passa|4 3 3|3 4:4 3|JJJ OSR KSE|J-S S-O S-K S-R S-E|d4|J:patioServico
duascasas|Dois salões rivais|r|Duas irmandades, dois salões e um corredor no meio|4 3 3|4 c 4|SCU KCR ECD|C=S C=U C-K C-R C-E C-D|c1`);

  /* ================= o quartel ================= */
  poe('quartel', 'R:refeitorio G:guarda A:arsenal C:corredor T:dormitorio K:cozinha+despensa E:comandante J:patioTreino H:enfermaria L:cela D:deposito F:forja P:treino M:reuniao B:arquivo S:cocheira V:varanda O:capela Q:quarto U:dormitorio I:corredor X:*dormitorio|dormitorio', `
romano|Fileira romana|pc|Uma varanda, uma fila de quartos iguais e o do comandante na ponta|1:3:3 4|7:6 3|VV XE|V-X V-E|c3
posto|Posto da guarda|p|Uma mesa, um armário de lanças e as camas|3 3|4 3|GA GT|G-A G-T|c2
portao|Casa do portão|c|A rua passa por dentro do quartel|3 3 3|4 3:3:4 4|GPA RPT KPT|P-G P-A P-R P-T R-K|c2|P:passagem
duplo|Alojamentos dos dois lados|c|Um corredor reto: ninguém se perde no escuro|3 6:6 3|4 c 4|GCE XCZ RCK|C-G C-E C-X C-Z C-R C-K|c3|Z:*dormitorio|dormitorio K:cozinha
praca|Praça de armas na frente|cr|Forma-se a tropa antes de abrir a porta|4 4 4|3 3 3|JJJ GRA TCU|J-G J-R J-A R-C C-T C-U|d3c1
coberto|Treino coberto|cr|Treina-se com chuva e com neve|5 3 3|4 c 4|PPP ACT KCR|P-C C-A C-K C-T C-R|n2a2
comando|Quartel-general|r|Mais mapas do que camas|4 c 4|4 3 3|GMM CCC EAB|G-M G-C C-E C-A C-B|c2
cavalaria|Cavalaria|cr|O cavaleiro dorme perto do cavalo|4 c 4|3 3 4|AGS CCS TUS|G-A G-S G-C C-T C-U|c2
ferreiro|Com ferraria|cr|A lança quebrada volta no mesmo dia|4 c 4|4 4|GF CC XX|G-F G-C C-X|a3
fortaleza|Quartel de pedra|cr|O refeitório na frente e o corredor cavado atrás|4 3 3|4 c 4|RRR ACF TCU|R-C C-A C-F C-T C-U|a5
guerreiros|Casa dos guerreiros|pc|Come-se e bebe-se no meio; dorme-se nas pontas|3 3|3 6:5 3|TRU KRA|R-T R-K R-U R-A|n5|K:cozinha
arqueiros|Pátio dos arqueiros|cr|Os alvos ficam no pátio, no centro de tudo|1:3:3 3 3|3 5:4 3|VVV TJU AJE|V-J J-T J-U J-A J-E|e6
ilha|Dois corredores|r|Uma companhia inteira cabe aqui|4 6:6|3 c 4 c 3|GGGGG XCYIZ|G-C G-I C-X C-Y I-Z|c2|Y:*dormitorio|dormitorio Z:*arsenal,dormitorio|dormitorio
celas|Com celas|pc|O preso passa a noite à vista da guarda|3 3 3|3 3 3|GGL GGN RTT|G-L G-N G-R G-T|c2|N:cela
hospital|Com enfermaria|c|Quem volta ferido não atravessa a rua|4 c 4|3 4 3|GHH CCC TUD|G-H G-C C-T C-U C-D|c2
cavaleiros|Ordem de cavaleiros|r|Refeitório, capela e quartos de quem jurou|4 c 5|4 3 3|ROO CCC QTA|R-O R-C C-Q C-T C-A|c2e2|Q:quarto+banheiro
muralha|Posto na muralha|pc|Três portas em fila, encostadas no muro|1:6|3 4:4 3|TGA|G-T G-A|c1
deserto|Forte do deserto|cr|O poço no pátio e as portas em volta|3 4 4|3 3 3|AGS JJJ TRK|G-A G-S G-J J-T J-R R-K|d5|J:patioServico K:cozinha
academia|Academia|r|Mapas de um lado, espadas do outro|3 c 5|3 3 3|GMB CCC PPT|G-M G-C C-B C-P C-T|c1e2
corredorT|Corredor em T|c|O serviço na haste, as camas na travessa|4 3 c 4|3 2:3 c 3|RRRR KKCA IIII XXXX|R-K R-C C-A C=I I-X|c2|K:cozinha`);

  /* ================= a biblioteca ================= */
  poe('biblioteca', 'B:biblioteca L:leitura A:atendimento E:escritorio S:scriptorium R:arquivo C:corredor J:patio D:deposito Q:quarto G:galeria U:auditorio H:horto M:reuniao O:cofre V:vestibulo P:passagem T:santuario W:portico X:*biblioteca|biblioteca Z:*leitura,biblioteca|biblioteca', `
unica|Sala de livros|pc|Uma sala cheia, uma mesa e a porta do bibliotecário|3 3|5 3|BE BL|B-E B=L|c1
baias|Baias de mosteiro|cr|Uma galeria com uma baia de livros em cada janela|1:9|4 3:3:4 4|XGZ|G-X G-Z|c3
copistas|Com sala dos copistas|cr|Quem copia precisa de luz e de silêncio|3 4 3|3 3 3|AAS BBB LDR|A-S A=B B=L B-D B-R|c3
acorrentada|Livros acorrentados|r|Os livros raros não saem; os proibidos nem se mostram|3 5 3|4 3|AE BB OR|A-E A=B B-O B-R|a3
colegio|Colégio|r|Entra-se pelo meio; a sala grande atravessa o prédio|3 4 4|4 3:3:4 4|LVE BBB RUS|V=L V-E V=B B-R B-U B-S|c3
aula|Com sala de aula|r|A aula na frente, os livros atrás|4 4 3|3 3 3|VUU BBB LSE|V-U V=B B=L B-S B-E|c2
patiofrente|Pátio de leitura|cr|Lê-se debaixo da árvore|3 4 3|4 3|JJ BL RE|J-B B=L B-R L-E|d4o2
fila|Salas em fila|c|Uma sala abre para a outra, da mais clara à mais quieta|3 3 3 3|3 3|AA BB LL RE|A=B B=L L-R L-E|e2o2
jardimdentro|Jardim dentro|cr|A luz vem do jardim, no meio das estantes|3 3 3|3 3:3:4 3|AAA BHL IHS|A=B A-H A=L H-I H-S|e6|I:biblioteca
arquivo|Arquivo público|c|Registros, dívidas e nomes, em ordem|3 6:6|4 c 4|ACE XCZ|C-A C-E C-X C-Z|a3c2|X:*arquivo|arquivo Z:*arquivo,leitura|arquivo
mapas|Casa dos mapas|cr|A mesa no centro, os rolos nas paredes|4 4 3|3 3 3|AMM BBB DLR|A=M A=B B-D B=L B-R|c1n1
nave|Nave de estantes|cr|O salão alto dos livros, com salas dos lados|3 3 3|3 5:5 3|LBR SBE IBD|B=L B-S B-I B-R B-E B-D|c3|I:leitura
espinha|Balcão no eixo|c|O bibliotecário vê as duas alas da cadeira dele|4 4|4 3:3:4 4|BAL IAR|A=B A=I A=L A-R|c2|I:biblioteca
templo|Templo do saber|r|Colunas na porta, livros no salão e uma chama no fundo|1:3:3 5 3|3 3 3|WWW BBB STO|W=B B-S B-T B-O|d3c1
escriba|Casa do escriba|p|Vive-se entre os livros|3 3|4 3|BS BQ|B-S B-Q|n3
proibida|Seção proibida|r|Atrás da última estante, um corredor sem janelas|3 4 c 3|3 3 3|AAL BBB CCC OIR|A=L A=B B-C C-O C-I C-R|c2|I:cela
estreita|Biblioteca estreita|c|Um corredor de terra, salas de um lado e um jardim no meio|3 4 3 3|4 c|LP BP JP RP|P=L P=B P-J P-R|o6
academia|Academia|r|Aula, leitura e um corredor antes dos livros|4 c 5|4 3 4|UVL CCC BBB|V-U V=L V-C C=B|c2
volta|Leitura em volta|cr|Os livros no miolo; as mesas dão a volta neles|3 5:4 3|3 4:4 3|AAA CBU GGG|A=C A=U A-B C=G|e3|C:leitura U:leitura
tressalas|Três assuntos|pc|Uma porta para cada assunto|4 4|3 3 3|AAA BLI|A=B A=L A=I|c2|I:arquivo`);

  /* ================= a torre do mago ================= */
  poe('magoTorre', 'B:biblioteca L:laboratorio O:observatorio Q:quarto E:escritorio I:circulo H:estufa V:vestibulo C:corredor S:sala K:cozinha D:deposito T:treino J:patio U:auditorio R:cofre G:galeria P:portalSala F:forja Y:cripta X:*laboratorio|laboratorio Z:*circulo,laboratorio|deposito', `
circulo|Círculo no centro|cr|Tudo se organiza em volta do círculo|1:3:3 3 3|3 4:4 3|VVV LIO QIB|V-I I-L I-Q I-O I-B|c3
eremita|Toca do eremita|p|Uma sala, um caldeirão e uma cama|3 3|4 3|SL SQ|S-L S-Q|n2|S:lar
escola|Escola de magia|r|Aula na frente, prática atrás|4 c 4|4 3:3:4 4|UVB CCC XXX|V-U V-B V-C C-X|c3|X:*laboratorio,circulo|laboratorio
estufa|Estufa de plantas mágicas|cr|Metade da casa é das plantas|4 3|3 3 3|BBH LQH|B-H B-L B-Q|e5
estrelas|Casa do astrônomo|cr|A maior sala é a do telescópio|3 3 3|3 3 3|BBB OOL OOQ|B-O B-L O-Q|c2
protegido|Círculo protegido|r|Um corredor fechado dá a volta no círculo|3 c 3:4:6 c|c 5:4 c|VVV AAA CIU EEE|V-A A=C A=U A-I C=E|c1o1|A:corredor U:corredor E:corredor
portal|Casa do portal|r|O portal fica entre a rua e a casa, para o mago ouvir quem chega|3 4 4|4 c 4|VVV PPP LCQ|V-P P-C C-L C-Q|c2
golens|Oficina de golens|cr|A forja e o laboratório dividem o corredor|3 4 3|4 c 4|GGG FCL QCB|G-C C-F C-L C-Q C-B|a6
necromante|Casa do necromante|c|A sala é educada; o corredor cheira a terra|4 c 4|3 3 3|SSB CCC YLQ|S=B S-C C-Y C-L C-Q|c1
onmyoji|Casa do exorcista|c|O corredor de terra, a sala, o círculo e o jardim|3 3 3 3|4 c|SP IP JP QP|P=S P-I P-J P-Q|o7|P:passagem
quatrosalas|Quatro estudos|cr|Um corredor largo e uma ciência em cada porta|3 3 3|4 3 4|SVB LCO QCI|V=S V=B V=C C-L C-O C-Q C-I|c2
aprendizes|Mestre e aprendizes|c|Os aprendizes dormem perto do laboratório, e às vezes se arrependem|4 c 4|3 3 3|STT CCC XXL|S-T S-C C-X C-L|c2|X:*quarto|quarto
clareira|Jardim no centro|cr|O jardim entre os livros e as estrelas|3 3 3|3 4:4 3|BBB LHO QHI|B-H H-L H-O H-Q H-I|e5
reliquias|Casa das relíquias|r|A galeria mostra; o cofre esconde|3 4 3|3 4:4 3|GGG RIL QCB|G-R G-I G-L I-C C-Q C-B|c1a1
druida|Casa do druida|p|Entra-se pela estufa|4 3|3 3 3|HHH SLQ|H-S H-L H-Q|e3n2
portas|Corredor das portas|c|Seis portas, e o visitante só pode abrir uma|3 3 3|4 c 4|BCL OCI QCK|C=B C-L C-O C-I C-Q C-K|c2
miolo|Livros no miolo|cr|A biblioteca é o caminho para todo o resto|3 3 3|3 4:4 3|LBO QBI EBD|B-L B-Q B-E B-O B-I B-D|c2
astrologo|Terraço do astrólogo|cr|O pátio é para ver o céu|4 3 3|3 4:4 3|JJJ SOB LOQ|J-O J-S J-B O-L O-Q|d6
runas|Casa das runas|pc|O fogo de um lado, as pedras do outro|3 3|4 4 3|ISK ISQ|S-I S-K S-Q|n6|S:lar
experimentos|Laboratórios trancados|r|Uma porta para cada experimento, e uma chave para cada porta|3 6:6|4 c 4|VVV XCZ|V-C C-X C-Z|a2c1`, 1);

  /* ================= a cadeia ================= */
  poe('cadeia', 'G:guarda L:cela M:cela C:corredor U:corredor A:arsenal I:interrogatorio E:escritorio J:patioServico V:atendimento D:deposito Q:quarto T:tribunal O:capela K:cozinha R:refeitorio H:enfermaria F:oficina X:*cela|cela Z:*cela|cela', `
aldeia|Cadeia de aldeia|p|Duas celas, uma mesa e um guarda com sono|3 3|4 3|GL GM|G-L G-M|c2
fileira|Fileira de celas|pc|Um corredor e as portas de ferro|3 c 3|4 3|GA CC XX|G-A G-C C-X|c3
ilha|Dois corredores|r|O preso vê o preso da frente, e o guarda vê todos|4 7:6|3 c 3 c 3|GGGGG XCYUZ|G-C G-U C-X C-Y U-Z|c2|Y:*cela|cela
corredorT|Corredor em T|cr|Ninguém corre em linha reta até a rua|3 3 c 3|4 c 4|GGG ACI UUU XXX|G-C C-A C-I C=U U-X|c2
olho|O olho|r|Do meio da sala, o guarda vê todas as grades|3 6:6|3 5:4 3|AVE XGZ|V-A V-E V-G G-X G-Z|c2
tribunal|Tribunal e celas|r|Julga-se na frente e cumpre-se atrás|5 c 4|3 4 3|VTT CCC GXX|V-T V-C C-G C-X|c3
interrogar|Sala das perguntas|cr|Antes das celas, uma sala sem janela|3 6:6|4 3:3:4 4|EGI XCZ|G-E G-I G=C C-X C-Z|c3
murada|Pátio murado|cr|Dois portões antes da primeira cela|4 c 4|3 3 3|JJJ GCC AXX|J-G G-C G-A C-X|d4
trabalhos|Casa de trabalhos|c|Paga-se a pena com serviço|3 c 4|4 4|GF CF XF|G-C C-F C-X|c2
masmorra|Masmorra de pedra|cr|O corredor desce, mesmo quando é plano|4 3 5:4|4 c 4|GGG ACI XCZ|G-C C-A C-I C-X C-Z|a6
jaula|Cela única|p|Bêbados, ladrões e inocentes, todos juntos|4 3|3 3 4|GGL AIL|G-L G-A G-I|n2d2
nobres|Prisão de nobres|r|Quartos com grade na janela e vinho na mesa|4 c 5|4 3|GE CC XX|G-E G-C C-X|c1e1|X:*quarto+banheiro|quarto+banheiro
penitencia|Casa de penitência|c|Reza-se antes de comer|4 c 4|3 3 3|GOO CCC XXK|G-O G-C C-X C-K|c2
asilo|Cadeia com enfermaria|cr|Morto não cumpre pena|4 c 4|3 3 3|VGH CCC XXX|V-G V-C C-H C-X|c2
gaiolas|Posto com jaula|p|A jaula de um lado, as armas do outro|1:6|3 4:4 3|LGA|G-L G-A|n3
ele|Corredor em L|cr|Dobrou a esquina, acabou a luz|3 3 c 3|3 2:3 c 3|GGUX AAUX CCUX ZZUX|G-U G-A U=C U-X C-Z|c2
refeitorio|Com refeitório|c|Come-se em silêncio, um corredor por vez|4 c 4|3 4 3|GRK CCC XXX|G-R R-K G-C C-X|c2
sol|Pátio do sol comprido|cr|Uma hora de sol, contada|3 7:6|3 3:4:6 3|AGI XJZ|G-A G-I G-J J-X J-Z|d3c1
reta|Corredor reto|pc|A guarda numa ponta e o interrogatório na outra|3 5:4 3|4 c 4|GCE XCZ ICD|C-G C-E C-X C-Z C-I C-D|c3
delegacia|Casa da guarda da cidade|pc|Queixas no balcão, celas atrás|4 c 3|3 3 3|VVG CCC ELM|V-G V-C C-E C-L C-M|c4
condenados|Última noite|r|O tribunal, o corredor e a capela|4 c 4|3 4 3|GTT CCC XXO|G-T G-C C-X C-O|c1e1`);

  /* ================= a casa de banhos ================= */
  poe('banhos', 'V:vestiario P:banhos H:caldario M:massagem S:sauna B:banheiro J:patio A:atendimento C:corredor D:fornalhaSala R:sala K:cozinha T:banhos G:patioTreino L:lavanderia U:vestiario Q:banhos O:portico E:enfermaria I:santuario X:*banhoPrivado|banhoPrivado', `
aldeia|Tanque da aldeia|p|Um tanque, um banco e a lenha|3 3|5 3|PV PD|P-V P-D|c1
sequencia|Do frio ao quente|c|Uma sala leva à outra: despir, morno, quente|3 3|3 4 4|VTH VTD|V-T T-H T-D|c3
volta|Volta completa|cr|Entra-se seco de um lado e sai-se limpo do outro|4 4|4 4|VT PH|V-T T-H V-P|c2
imperial|Termas imperiais|r|Dois vestiários, uma piscina que atravessa o prédio e três salas quentes|3 5:4 4|4 3:3:4 4|VAU PPP MHS|A-V A-U A=P P-M P-H P-S|c3
separados|Dois lados|cr|Homens de um lado, mulheres do outro, o mesmo fogo no meio|3 5 3|4 4|AA PQ VU|A-P A-Q P-V Q-U|c2
vapor|Casa de vapor|cr|Descansa-se na sala fria antes e depois do vapor|4 4 3|3 3 3|RRR TTT MHS|R-T T-M T-H T-S|d7|T:sauna S:sauna
fontes|Fontes quentes|cr|Da cabana direto para a pedra quente, a céu aberto|3 3 4|3 3 3|AAR VCU PJQ|A-R A-C C-V C-U C-J J-P J-Q|o6
bairro|Banho do bairro|pc|Uma porta para cada lado, e o dono vê as duas|3 3 5|4 4|AA VU PQ|A-V A-U V-P U-Q|o4c1
suor|Cabana do suor|p|Pedra quente, água e uma porta para a neve|3 3|3 4|RS RV|R-S R-V|n7|R:lar
furnas|Banhos da mina|cr|A água já sai quente da rocha|3 3 5|4 c 4|AAA VCM PPP|A-C C-V C-M C-P|a6
lagoa|Pátio da lagoa|cr|A água fica no meio do jardim|3 3 3|3 4:4 3|AAA VJM PJS|A-J J-V J-P J-M J-S|e6
privados|Banhos fechados|cr|Uma tina, uma porta e nenhum curioso|4 c 4|4 3|AM CC XX|A-M A-C C-X|c2
ginasio|Com ginásio|r|Primeiro a areia, depois a água|5 3 4|4 c 4|GGG VCB PPH|G-C C-V C-B C-P P-H|c2d1
luxo|Casa de luxo|r|Come-se, conversa-se e, se der tempo, toma-se banho|4 c 5|3 3 3|KAR CCC XPP|A-K A=R A-C C-X C-P|e2c2
cura|Águas que curam|c|O curandeiro escolhe a água|3 4 3|4 3 3|AAE PPP HSB|A-E A=P P-H P-S P-B|c1
patioagua|Tanque no pátio|cr|Passa-se pelo sol entre uma água e outra|3 4 4|3 3 3|VVB JJJ PHM|V-B V-J J-P J-H J-M|d4
estreita|Lote estreito|pc|Quatro portas em linha, cada uma mais quente|3 3 3 3|3 3|VV TT HH DB|V-T T-H H-D H-B|c2
lavadeiras|Banho e lavanderia|p|A mesma água lava gente e lençol|3 3|3 4:4 3|VPL VPD|V-P P-L P-D|c2
sagrada|Templo das águas|r|Quem se banha pede licença|1:3:3 3 3|3 5:4 3|OOO VPM IPS|O=P P-V P-M P-I P-S|e2d2o2
quatro|Quatro águas|cr|Fria, morna, quente e a que ninguém explica|3 4 4|4 c 4|VVV PCQ HCT|V-C C-P C-Q C-H C-T|c2`);

  /* ================= a enfermaria ================= */
  poe('enfermaria', 'W:enfermaria U:enfermaria A:atendimento B:botica Q:quarto C:corredor G:corredor S:cirurgia I:isolamento O:capela K:cozinha L:lavanderia H:horto D:deposito M:morgue E:escritorio R:banheiro V:varanda J:patio N:guarda T:auditorio P:passagem X:*enfermaria|enfermaria', `
posto|Posto de cura|p|Um balcão, os remédios e os leitos|3 4|4 3|AB WW|A-B A-W|c2
capela|Leitos de frente para o altar|cr|O hospital medieval: quem está de cama acompanha a reza|3 3 3|5 3|WB WQ OO|W-B W-Q W=O|c4
duasalas|Duas alas|cr|Febre de um lado, feridas do outro|3 6:5|4 3:3:4 4|BAE WCU|A-B A-E A=C C-W C-U|c3
quartinhos|Quartos separados|cr|Uma porta para cada doente|4 c 3|4 3|AB CC XX|A-B A-C C-X|c2|X:*isolamento|isolamento
te|Planta em T|c|Homens e mulheres separados, e a capela para todos|5 4|4 c 4|WCU OOO|C-W C-U C-O|c3
cirurgiao|Casa do cirurgião|cr|A mesa fica perto da porta, porque não há tempo|4 c 4|3 4 3|ABB CCC SWI|A-B A-C C-S C-W C-I|c3
pavilhoes|Pavilhões e pátio|r|Ar limpo entre um doente e outro|3 4 4|3 4:4 3|AAA WJU SJI|A-J J-W J-U J-S J-I|d3c1
peste|Casa da peste|p|Entra-se por uma porta e nem sempre se sai pela mesma|3 c 4|3 3 3|ADD CCC XXM|A-D A-C C-X C-M|c2|X:*isolamento|isolamento
irmas|Casa das irmãs|c|Sopa, reza e lençol limpo|4 c 4|3 3 3|AOK CCC WUQ|A-O A-C C-K C-W C-U C-Q|c2
varanda|Varanda dos convalescentes|pc|O sol faz metade do serviço|1:3:3 4|5:4 3 3|VVV WBQ|V-W V-B V-Q|d3o1
campanha|Hospital de campanha|p|Monta-se perto da batalha|3 5:4|3 3 3|SAD WWW|A-S A-W A-D|c2|D:enfermaria
hortomeio|Horto no meio|cr|O remédio cresce entre os leitos|3 3 4|3 3:3:4 3|BAE HHH WUS|A-B A-E A-H H-W H-U H-S|e6
pedra|Salas de pedra|c|Frio, silêncio e mãos firmes|4 4|4 3:3:4 3|WAU SAB|A-W A-S A-U A-B|a5
curandeira|Casa da curandeira|p|A cama do doente fica ao lado do fogo|3 3|3 4|LW LB|L-W L-B|n5|L:lar
recolhimento|Casa de recolhimento|c|Portas com chave, para o bem de todos|4 c 4|3 3 3|ANR CCC XXO|A-N A-C C-R C-X C-O|c1|X:*cela|cela
partos|Casa de partos|cr|Quartos quietos e muita água quente|4 c 4|3 3 3|ASR CCC XXL|A-S A-C C-R C-X C-L|c1e1|X:*quarto|quarto
estreita|Clínica estreita|c|O corredor de terra leva do balcão aos leitos, passando pelas ervas|3 3 3 4|4 c|AP BP HP WP|P=A P-B P-H P-W|o7
grande|Hospital da cidade|r|Dois corredores, e a cirurgia entre eles|3 6:6|4 c 4 c 4|AAAAA WCSGU|A=C A=G C-W C-S G-U|c3
casinhas|Casinhas dos doentes|pc|Cada um com a sua porta, longe da cidade|3 3 4|4 3|AO JJ XX|A-O A-J J-X|c1d2|X:*quarto|quarto
escola|Escola de medicina|r|Aprende-se com os vivos e com os mortos|4 3 3|4 c 4|AAT SCW ECM|A=T A-C C-S C-W C-E C-M|c2`);

  /* ================= a casa noturna ================= */
  poe('bordel', 'S:salaoNoturno V:vestibulo R:salaReservada M:escritorioMadame C:corredor U:corredor K:cozinha B:banheiro T:camarim P:palcoSala J:patio H:banhos G:salaJogos W:guarda D:deposito L:loja Y:varanda N:salao Q:passagem F:*alcovaFundos|alcovaFundos X:*alcova|alcova Z:*alcova|alcova', `
umaporta|Uma porta só|p|Uma sala e um corredor|4 5:5|4 c|SC XC|S=C C-X|c1
alalado|Ala ao lado do salão|c|O corredor corre ao lado da música|4 3|5 c 4|SCX KCX|S-K S-C C-X|c2
duasalas|Duas alas|r|O salão no meio e um corredor de cada lado|4 3|3 c 5 c 3|XCSUZ XCMUZ|S-C S-U S-M C-X U-Z|c3
banhos|Com banhos|cr|O banho faz parte da conta|5 c 4|4 4|SH CC XX|S-H S-C C-X|o4d4
cabare|Cabaré|r|Quem vem só pelo palco paga menos|4 4 5|3 4 c 4|SSSS TPCK XXCZ|S-T S=P S-C C-K C-X C-Z|c2e2
cassino|Cartas e cortinas|r|Perde-se dinheiro de dois jeitos|4 c 4|4 4 3|SGG CCC XXM|S=G S-C C-X C-M|c2
corredorT|Corredor em T|cr|O corredor vira antes das alcovas|4 3 c 4|3 2:3 c 4|SSSS KKCB UUUU XXXX|S-K S-C C-B C=U U-X|c2
jardim|Jardim das lanternas|r|Cada alcova dá para o jardim|3 7:7|4 3:4:7 4|RVS XJZ|V-R V=S V-J J-X J-Z|o5e4
ele|Corredor em L|cr|Da sala não se vê quem sobe nem quem desce|3 3 c 4|3 2:3 c 4|SSUX KKUX CCUX ZZUX|S-U S-K U=C U-X C-Z|c2
fachada|Atrás da loja|c|Na placa está escrito chapelaria|3 3 4 4|3 3 3|LLL DCM SSS XXX|L-D L-C L-M C-S S-X|c2
estreita|Casa de chá|cr|Um corredor de terra, uma sala fina e um jardim|3 3 3 5|4 c|SP RP JP XP|P=S P-R P-J P-X|o7|P:passagem
suites|Aposentos com banho|r|Poucos clientes, e muito discretos|4 c 6|3 4 4|VRS CCC XXX|V-R V-C C-S C-X|e2c1|X:*alcova+banheiro|alcova+banheiro
cais|Casa do cais|p|Barata, barulhenta e cheia|4 c 3|4 3|SK CC FF|S-K S-C C-F|c2
guarda|Casa com porteiro|r|O porteiro lembra de todos os rostos|3 4 3 5|4 c 4|WWR SSS MCB XCZ|W-R W-S S-C C-M C-B C-X C-Z|c2|W:vestibulo
varanda|Varanda na rua|pc|Chama-se o cliente da varanda|1:3:3 4 c 4|4 3|YY SK CC XX|Y-S S-K S-C C-X|d4
roda|Alcovas em volta|cr|O salão no meio e uma cortina em cada parede|4 4|3 5:4 3|XSZ XSZ|S-X S-Z|d2c1
fogo|Casa do fogo|p|Cerveja, calor e três cortinas|1:6|3 4 4|KSX|S-K S-X|n5
subsolo|Salões de pedra|cr|Jogo de um lado, camarim do outro, alcovas no fundo|4 3 5|4 c 4|SSS GCT XCZ|S-C C-G C-T C-X C-Z|a6
palacete|Palacete|r|Jardim no meio, banhos e salas fechadas|4 4 5|4 4:4 4|SSS HJR XJZ|S-J J-H J-R J-X J-Z|d3e2
disfarce|Taverna de fachada|pc|Quem pergunta pela sopa do dia sabe o que está pedindo|4 c 4|3 3 3|NNK CCC XXM|N-K N-C C-X C-M|c2`);

  /* ================= os andares de hospedagem =================
     A escada chega sempre num corredor, e os quartos abrem para ele. No mezanino, o vão fica em cima do salão, na frente. */
  const A = (g, u, v, l, ex) => { const s = {}, b = cods('C:corredor U:corredor W:corredor T:corredor O:vao S:sala X:*quarto,quarto|quarto Z:*banheiro,quarto|quarto Y:*quarto|quarto E:sala ' + (ex || '')); for (const ch of new Set(g.replace(/ /g, ''))) s[ch] = b[ch]; return { u, v, g: g.split(' '), s, l, e: l[0], casa: 1, sem: 1 }; };
  const ANDARES = [
    [A('XXX CCC ZZZ', '4 c 4', '3 3 3', 'C-X C-Z')], [A('CCC ZZZ', 'c 5', '3 3 3', 'C-Z')], [A('CCCC XXXU ZZZU', 'c 4 4', '3 3 3 c', 'C-X C=U U-Z')], [A('XXXXX CCCCC ZZUYY', '4 c 4', '3 2:3 c 2:3 3', 'C-X C=U U-Z U-Y')],
    [A('TTTTT XCYUZ', 'c 6:5', '4 c 4 c 4', 'T=C T=U C-X C-Y U-Z')], [A('XXCZ YYCZ', '4 4', '3 3 c 4', 'C-X C-Y C-Z')], [A('ECZ XCZ', '3:3:4 5', '4 c 4', 'C-E C-Z C-X')], [A('TTT XCZ', 'c 5:5', '4 c 4', 'T=C C-X C-Z')], [A('UXXX UCCC UZZZ', '4 c 4', 'c 3 3 3', 'U=C C-X C-Z')],
    // o mezanino: o corredor em U em volta do vão do salão
    [A('UOOW CCCC ZZZZ', '4:3:9 c 5', 'c 3 3 c', 'C=U C=W C.O C-Z'), 1], [A('OOW CCW XXW', '4:3:9 c 5', '3 3 c', 'W=C C.O C-X', 'X:*banheiro,quarto|quarto'), 1], [A('XUOOWZ XCCCCZ', '4:3:9 1:3:3', '4 c 3 3 c 4', 'C=U C=W C.O U-X W-Z'), 1],
  ];
  // o: { W, H, lado, entra, seed, mez (há salão embaixo: o mezanino serve), q }
  MP.hospedagem = o => {
    const r = mulberry((((Number(o.seed) || 1) ^ 0x4cf5ad43) >>> 0) || 1); let reserva = null; const soMez = o.mez && r() < 0.5;
    for (let t = 0; t < 260; t++) {
      const [d, mez] = ANDARES[Math.floor(r() * ANDARES.length) % ANDARES.length]; if ((mez && !o.mez) || (soMez && !mez && t < 120)) continue;
      const lado = mez ? o.lado : 'snol'[Math.floor(r() * 4) % 4], hz = lado === 'n' || lado === 's', U = hz ? o.H : o.W, V = hz ? o.W : o.H, K = MP._k.obra(U, V, 0, r); K.q = o.q || 'c'; K.livre = true;
      const res = MP._k.monta(K, d); if (!res) continue; if (r() < 0.5) for (const q of K.S) q.v = V - q.v - q.dv;
      const p = MP._k.fecha(K, res, o.W, o.H, lado); if (!p) continue; const h = p.salas.findIndex(q => q.papel === 'corredor' && o.entra[0] >= q.x && o.entra[0] < q.x + q.w && o.entra[1] >= q.y && o.entra[1] < q.y + q.h); if (h < 0) continue;
      const s = Object.assign(MP._k.primeiro(p, h), { modelo: null, mezanino: !!mez }), ruim = p.salas.some(q => /quarto|banheiro|sala/.test(q.papel) && (q.w * q.h > (q.papel === 'banheiro' ? 30 : 48) || Math.max(q.w, q.h) > Math.min(q.w, q.h) * 3.2)) || p.salas.filter(q => q.papel === 'quarto').length < 2; if (!ruim) return s; if (!reserva || p.salas.length > reserva.salas.length) reserva = s;
    }
    return reserva;
  };
})();
