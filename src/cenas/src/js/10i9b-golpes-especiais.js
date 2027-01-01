/* ---------------------------------------------------------------
   10i9b. OS GOLPES ESPECIAIS (lote 454), pique batalha de anime. Shift+S abre a tela; o mestre faz na hora, o jogador pede.
   · O que dura (o choque, o rebater, o alvo no ar) mora na cena: sc.gps = [{ id, k, a, b, p, n, lado, c, c2, nm, nt }], quantos forem ao mesmo tempo (lote 467), e todos veem. gp(): o que está em foco (Previa).
   · A carga mora no token: t.carga = { n: 1 a 5, c, r (a rodada em que subiu) }.
   · O que passa (o corte, o rastro, a cartela) é um sinal 'ge': cada aparelho toca o dele (tocar). O boneco anda pelo t.vo (10i9).
   · Quem leva e quanto, o mestre confirma na janela das mecânicas. Nada gasta barra sozinho: o mestre escolhe em "Gasta".
   O desenho está em 10i9c.
   --------------------------------------------------------------- */
const GolpeEsp = (() => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms);      // (lote 467) cada relógio lembra de qual golpe ele é
  // [id, nome, o que faz, figura, os cliques, o assunto]
  const LISTA = [
    ['choque', 'Choque de poderes', 'Dois raios se batem no meio. Cada disputa empurra o raio para um lado.', '⚡', ['a', 'b'], 'Duelos'],
    ['rebate', 'Rebater', 'A bola vai e volta entre os dois, mais forte a cada vez.', '🔵', ['a', 'b'], 'Duelos'],
    ['contra', 'Contra-ataque perfeito', 'O golpe para a um dedo do rosto. Quem defendeu devolve tudo.', '🛡️', ['a', 'b'], 'Duelos'],
    ['duelo', 'Duelo final', 'A tela mostra os dois rostos. Os dois correm, e só um fica de pé.', '⚔️', ['a', 'b'], 'Duelos'],
    ['dupla', 'Golpe em dupla', 'Dois personagens acertam o mesmo alvo ao mesmo tempo.', '🤝', ['a', 'al', 'b'], 'Duelos'],
    ['chuva', 'Chuva de golpes', 'Dezenas de socos no alvo, com um contador de acertos na tela.', '👊', ['a', 'b'], 'Pancadas'],
    ['atravessar', 'Atravessar tudo', 'O alvo voa e quebra parede atrás de parede.', '🧱', ['a', 'b', 'p'], 'Pancadas'],
    ['investida', 'Investida', 'Corre em linha reta e quebra o que estiver na frente.', '🧱', ['a', 'p'], 'Pancadas'],      // (lote 527)
    ['alto', 'Lançar para o alto', 'O alvo sobe. Dá para acertar no ar e depois derrubar.', '⬆️', ['a', 'b'], 'Pancadas'],
    ['arrastar', 'Agarrar e arrastar', 'Segura o alvo e corre com ele, raspando o chão.', '✊', ['a', 'b', 'p'], 'Pancadas'],
    ['corte', 'Corte que demora', 'Passa por todos, tudo para… e só depois o corte aparece.', '🗡️', ['a', 'p'], 'Pancadas'],
    ['punho', 'Punho gigante', 'Uma mão de energia esmaga uma área ou segura uma pessoa.', '🖐️', ['a', 'p'], 'Pancadas'],
    ['carregar', 'Carregar o golpe', 'A aura cresce a cada turno, até 5. Depois é só soltar.', '🔥', ['a'], 'Energia'],
    ['acumulo', 'Acúmulo de aura', 'Fica ligado e cresce em quatro fases: pedras sobem, o chão racha e as tochas se apagam. Depois é só soltar.', '🌟', ['a'], 'Energia'],      // (lote 568)
    ['aura', 'Explosão de aura', 'Empurra todos em volta e racha o chão.', '💥', ['a'], 'Energia'],
    ['esfera', 'Esfera que engole', 'Puxa todos e os objetos leves para o centro. Depois explode.', '🌑', ['a', 'p'], 'Energia'],
    ['ceu', 'Golpe do céu', 'Uma sombra cresce no chão. Na rodada seguinte, algo enorme cai ali.', '☄️', ['a', 'p'], 'Poder'],
    ['laminas', 'Mil lâminas', 'Oito espadas flutuam em volta e saem uma a uma, onde você clicar.', '🔪', ['a'], 'Poder'],
    ['correntes', 'Correntes do chão', 'Prendem o alvo. Cada aliado pode puxar uma, até arrancar.', '⛓️', ['a', 'b'], 'Poder'],
    // (lote 484)
    ['aomeio', 'Cortar ao meio', 'Parte o alvo em dois: deitado, em pé ou na diagonal.', '🪓', ['a', 'b'], 'Pancadas'],
    ['trocasombra', 'Troca com a sombra', 'Os dois somem na sombra e aparecem um no lugar do outro.', '🔄', ['a', 'b'], 'Poder'],
    ['rasgo', 'Rasgo que corta', 'Uma fenda fica 2 rodadas no mapa. Quem passar por ela leva dano.', '🩻', ['a', 'q', 'p'], 'Poder'],
    ['guardado', 'Golpe guardado', 'O golpe fica guardado num portal. Depois ele sai de lá, quando quiser.', '⏳', ['a', 'p'], 'Poder'],
    // (lote 503) os que têm bomba: a explosão é a que o mestre escolher
    ['bombagruda', 'Bomba grudada', 'Gruda no alvo e explode em 2 rodadas. Dá para passar para outro.', '💣', ['a', 'b'], 'Bombas'],
    ['minado', 'Campo minado', 'Espalha minas escondidas. Só o mestre vê onde estão.', '💣', ['a', 'p'], 'Bombas'],
    ['detonar', 'Detonar tudo', 'Planta bombas pelo mapa. Um estalar de dedos explode todas.', '🫰', ['a', 'p'], 'Bombas'],
    ['tapete', 'Tapete de bombas', 'As explosões correm em linha, de um ponto até o outro.', '💥', ['a', 'q', 'p'], 'Bombas'],
    ['rebatebomba', 'Rebater a bomba', 'A bomba vai e volta até alguém errar.', '💣', ['a', 'b'], 'Bombas'],
    ['autobomba', 'Autodestruição', 'Carrega por uma rodada e explode tudo em volta, com ele junto.', '💥', ['a'], 'Bombas'],
    ['bombapuxa', 'Bomba que puxa', 'Suga todos para o meio e só então estoura.', '🌑', ['a', 'p'], 'Bombas'],
    ['toquebomba', 'Toque explosivo', 'O que ele toca vira bomba: uma pessoa, um objeto ou o chão.', '✋', ['a', 'p'], 'Bombas'],
    // (lote 460) os que mexem com a cena inteira
    ['umcorte', 'Um só corte', 'Tudo escurece e os dois ficam parados. Um único corte decide.', '🌙', ['a', 'b'], 'Duelos'],
    ['segurar', 'Segurar o blaster', 'Alguém põe a mão na frente e o raio abre em V. Quem está atrás fica a salvo.', '✋', ['a', 'b'], 'Duelos'],
    ['uniao', 'Combinar poderes', 'Dois personagens juntam dois elementos: fogo e vento viram um tornado de fogo.', '🌪️', ['a', 'al', 'p'], 'Duelos'],
    ['divide', 'Corte que divide a cena', 'O chão se abre. Você escolhe de onde vem e até onde vai o corte.', '⚔️', ['a', 'q', 'p'], 'Pancadas'],
    ['soco', 'Pancada em V', 'Um soco que estoura na frente e abre o chão em V.', '🤛', ['a', 'p'], 'Pancadas'],
    ['stomp', 'Pancada no chão', 'Ergue os braços e bate com as duas mãos. O chão racha em volta.', '🦍', ['a'], 'Pancadas'],
    ['mao', 'Mão do pacto', 'Uma mão gigante sai do chão e varre tudo até onde você clicar.', '🫳', ['a', 'p'], 'Pancadas'],
    ['petalas', 'Pétalas', 'Cada golpe aparado vira uma pétala. Depois ele solta todas de uma vez.', '🌸', ['a'], 'Pancadas'],
    ['blaster', 'Blaster contínuo', 'Um raio que não para. Quebra tudo no caminho até alguém segurar.', '💠', ['a', 'p'], 'Energia'],
    ['roda', 'Cerco de esferas', 'Cada esfera chega por um lado: pela frente, por cima, por trás.', '🔮', ['a', 'b'], 'Energia'],
    ['orbita', 'Esferas em órbita', 'As esferas ficam girando em volta dele. Ele dispara quando quiser.', '🪐', ['a'], 'Energia'],
    ['flutuar', 'Flutuar', 'Sobe e fica no ar. Faça de novo para pousar.', '🕊️', ['a'], 'Energia'],
    ['runas', 'Céu de runas', 'Um círculo mágico enorme cobre o céu. Caem 7 pilares de luz, onde você clicar.', '🔯', ['a', 'p'], 'Poder'],
    ['tornado', 'Tornado', 'Suga gente, árvores e objetos e gira tudo. Se passar na lava, pega fogo.', '🌪️', ['a', 'p'], 'Poder'],
    ['infernais', 'Mãos infernais', 'Mãos saem do chão em brasa e seguram o alvo.', '👹', ['a', 'b'], 'Poder'],
    ['lua', 'Lua de sangue', 'A cena inteira fica vermelha, a lua aparece e o chão racha em veias.', '🌕', ['a'], 'Cena'],
    ['dominio', 'Domínio', 'O cenário em volta muda. Lá dentro vale a regra que o mestre escrever.', '🌀', ['a'], 'Cena'],
    ['regiao', 'Domínio numa região', 'Um pedaço do mapa vira o domínio dele. Clique num canto e depois no outro.', '🗺️', ['a', 'q', 'p'], 'Cena'],
    ['espirito', 'Mundo espiritual', 'Um estalar de dedos: em volta dele as cores viram o avesso. Faça de novo para voltar.', '🫰', ['a'], 'Cena'],
    ['alma', 'Corpo e alma', 'O corpo cai e a alma sai andando do outro lado, presa por um fio. Faça de novo para voltar.', '🧘', ['a'], 'Cena'],
    ['puxaesp', 'Puxar um espírito', 'Arranca um espírito para o mundo real por 3 rodadas.', '🪝', ['a', 'b'], 'Cena'],
    ['transforma', 'Transformação', 'Coluna de luz, a imagem troca e a aura fica.', '✨', ['a'], 'Cena'],
    ['copias', 'Cópias de sombra', 'Surgem 4 cópias. Ninguém sabe qual é o verdadeiro.', '👥', ['a'], 'Cena'],
    ['suspiro', 'Último suspiro', 'O mestre libera. O personagem dá um golpe final antes de cair.', '💔', ['a'], 'Cena'],
    ['cinema', 'Corte de cinema', 'A tela escurece e mostra o retrato e o nome do golpe.', '🎬', ['a'], 'Cena'],
    // (lote 576) os ataques em conjunto: a geometria e a pergunta do vínculo moram em 10i9w4; o desenho, em 10i9w5
    ['cjlaminas', 'Duas Lâminas, Um Corte', 'Os dois correm juntos e se cruzam no alvo.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjcostas', 'Costas com Costas', 'Giram colados e acertam todos em volta.', '', ['a', 'al'], 'Ataques em conjunto'],
    ['cjbigorna', 'Martelo e Bigorna', 'Um segura o inimigo. O outro bate.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjrespirar', 'Sem Respirar', 'Seis golpes, um de cada vez, cada um mais forte.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjcaminho', 'Abre Caminho', 'Quem está na frente se abaixa. O tiro passa por cima.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjchuva', 'Chuva Marcada', 'Um corre marcando o chão. O outro acerta a linha toda.', '', ['a', 'al', 'p'], 'Ataques em conjunto'],
    ['cjricochete', 'Flecha na Lâmina', 'O tiro bate na arma do parceiro e muda de direção.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjunico', 'Alvo Único', 'Um prende o olhar do inimigo. O outro acha o ponto fraco.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjemprestada', 'Lâmina Emprestada', 'A magia de um entra na arma do outro.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjcristal', 'Cristal Partido', 'Um congela, o outro quebra. Os estilhaços voam.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjpararaios', 'Para-Raios', 'A arma no chão puxa a magia. Todos em volta levam.', '', ['a', 'al'], 'Ataques em conjunto'],
    ['cjelementos', 'Dois Elementos', 'As duas magias se encontram no ar.', '', ['a', 'al', 'p'], 'Ataques em conjunto'],
    ['cjnaovez', 'Não Desta Vez', 'Um entra na frente do golpe. O outro devolve.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjescudo', 'Escudo Vivo', 'Um avança com o escudo. O outro salta de trás dele.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjlevanta', 'Levanta!', 'Um derruba o inimigo. O outro põe o parceiro de pé.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjdor', 'Dor Dividida', 'Por duas rodadas, o dano vira metade para cada um.', '', ['a', 'al'], 'Ataques em conjunto'],
    ['cjimpulso', 'Impulso', 'Um arremessa o outro em cima do alvo.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjtroca', 'Troca de Lugar', 'Trocam de lugar no meio do golpe.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjarrastao', 'Arrastão', 'Correm com uma corda esticada e derrubam a linha.', '', ['a', 'al', 'p'], 'Ataques em conjunto'],
    ['cjqueda', 'Queda do Céu', 'Um lança o outro para o alto. Ele cai com tudo.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjlembra', 'Lembra Daquele Dia?', 'O mestre pede uma lembrança dos dois. Contaram, fica mais forte.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjarma', 'A Arma do Outro', 'O parceiro caiu. Ele luta com as duas armas.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjfim', 'Juntos até o Fim', 'Os dois gastam o que resta. Depois ficam exaustos.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
    ['cjnome', 'O Nome Dele', 'Um golpe só, com a força de quem caiu.', '', ['a', 'al', 'b'], 'Ataques em conjunto'],
  ];
  const NOMEK = { choque: 'Choque', rebate: 'Rebater', alto: 'No ar', duelo: 'Duelo', correntes: 'Correntes', laminas: 'Lâminas', punho: 'Punho', blaster: 'Blaster', umcorte: 'Um só corte', runas: 'Céu de runas' };
  const SO_MESTRE = new Set(['suspiro'].concat(LISTA.filter(l => l[5] === 'Ataques em conjunto').map(l => l[0])));      // o jogador só vê o último suspiro quando o mestre libera
  const DE = Object.fromEntries(LISTA.concat([['golpefinal', 'Último suspiro', 'O golpe final, antes de cair.', '💔', ['a', 'b'], '']]).map(l => [l[0], l])), CORES = [['#5ab8ff', 'Azul'], ['#ff8a3a', 'Laranja'], ['#ffe45c', 'Amarelo'], ['#ff5a5a', 'Vermelho'], ['#b98aff', 'Roxo'], ['#7fe08a', 'Verde'], ['#f4f4ff', 'Branco'],
    ['#3ae8e0', 'Ciano'], ['#4a5cff', 'Azul-escuro'], ['#ff7ac8', 'Rosa'], ['#e23ad8', 'Magenta'], ['#ffc23a', 'Dourado'], ['#c8ff3a', 'Verde-limão'], ['#1fae6a', 'Esmeralda'], ['#c01828', 'Sangue'], ['#c87a3a', 'Cobre'], ['#a8b4c8', 'Prata'], ['#4a3a6a', 'Sombra']];
  const DICA = { cjnaovez: { a: 'Clique em quem entra na frente.', al: 'Clique em quem ia levar o golpe.', b: 'Clique no inimigo.' }, cjlevanta: { a: 'Clique em quem derruba o inimigo.', al: 'Clique em quem está caído.' }, cjarma: { a: 'Clique em quem continua de pé.', al: 'Clique em quem caiu.' }, cjnome: { a: 'Clique em quem faz o golpe.', al: 'Clique em quem caiu nesta luta.' }, cjcaminho: { a: 'Clique em quem atira.', al: 'Clique em quem está na frente e se abaixa.' }, cjchuva: { a: 'Clique em quem atira.', al: 'Clique em quem corre.' }, cjricochete: { a: 'Clique em quem atira.', al: 'Clique em quem rebate com a arma.' }, cjunico: { a: 'Clique em quem acerta o ponto fraco.', al: 'Clique em quem prende o olhar.' }, cjemprestada: { a: 'Clique em quem ataca com a arma.', al: 'Clique em quem empresta a magia.' }, cjcristal: { a: 'Clique em quem quebra o gelo.', al: 'Clique em quem congela.' }, cjpararaios: { a: 'Clique em quem crava a arma no chão.', al: 'Clique em quem solta a magia.' }, cjbigorna: { a: 'Clique em quem bate.', al: 'Clique em quem segura.' }, cjescudo: { a: 'Clique em quem salta e ataca.', al: 'Clique em quem leva o escudo.' }, cjimpulso: { a: 'Clique em quem arremessa.', al: 'Clique em quem voa.' }, cjqueda: { a: 'Clique em quem lança.', al: 'Clique em quem cai do céu.' }, a: 'Clique em quem faz o golpe.', b: 'Clique no alvo.', al: 'Clique em quem ajuda no golpe.', q: 'Clique de onde vem o corte.', p: { cjchuva: 'Clique até onde ele corre.', cjarrastao: 'Clique até onde os dois correm.', cjelementos: 'Clique onde as magias se encontram.', regiao: 'Agora clique no canto do outro lado.', atravessar: 'Clique até onde o alvo voa.', investida: 'Clique até onde a corrida vai.', arrastar: 'Clique até onde vai arrastando.', corte: 'Clique onde quem corta vai parar.', soltar: 'Clique onde o golpe acerta.', punho: 'Clique no chão para esmagar, ou numa pessoa para segurar.', esfera: 'Clique no centro da esfera.', ceu: 'Clique onde vai cair.', lamina: 'Clique onde cada lâmina acerta.', jogapunho: 'Clique para onde a mão arremessa.', blaster: 'Clique até onde o raio vai.', mirablaster: 'Clique para onde o raio vira.', divide: 'Clique para onde vai o corte.', soco: 'Clique até onde a pancada chega.', mao: 'Clique até onde a mão varre.', runas: 'Clique no meio do céu de runas.', pilar: 'Clique onde cai cada pilar.', orbe: 'Clique onde cada esfera acerta.', orbes: 'Clique onde todas acertam.', soltapetalas: 'Clique onde as pétalas cortam.', marionete: 'Clique onde a marionete bate.', uniao: 'Clique onde os dois poderes se juntam.' }, regiao: { a: 'Clique em quem cria o domínio.', q: 'Clique num canto da região.' }, contra: { a: 'Clique em quem defende e devolve.', b: 'Clique em quem atacou.' }, correntes: { a: 'Clique em quem prende.' }, suspiro: { a: 'Clique em quem ganha o último suspiro.' }, puxa: { a: 'Clique em quem puxa a corrente.' }, acertacopia: { b: 'Clique em quem foi acertado: cópia ou verdadeiro.' }, golpefinal: { b: 'Clique em quem leva o golpe final.' }, segurar: { a: 'Clique em quem segura.', b: 'Clique em quem atira o raio.' }, segurablaster: { a: 'Clique em quem segura o raio.' }, contrablaster: { a: 'Clique em quem atira o outro raio.' }, holofote: { b: 'Clique em quem fica no holofote.' }, uniao: { a: 'Clique no primeiro.', al: 'Clique no segundo.' }, infernais: { a: 'Clique em quem chama as mãos.' }, flutuar: { a: 'Clique em quem sobe (ou pousa).' }, petalas: { a: 'Clique em quem ganha a pétala.' } };
  const NOME = { soltar: 'Soltar o golpe', noar: 'Acertar no ar', puxa: 'Correntes do chão', acertacopia: 'Cópias de sombra', lamina: 'Mil lâminas', jogapunho: 'Punho gigante', segurablaster: 'Segurar o blaster', mirablaster: 'Blaster contínuo', pilar: 'Céu de runas', orbe: 'Esferas em órbita', orbes: 'Esferas em órbita', contrablaster: 'Choque de poderes', soltapetalas: 'Pétalas', holofote: 'Holofote', soltaguardado: 'Golpe guardado', passabomba: 'Passar a bomba', marionete: 'Marionete gigante' }, SEM_B = new Set(['laminas', 'blaster', 'runas']);
  const CIN = 1700, MAX = 5, op = { nm: '', cin: false, c: '#5ab8ff', r: 3, n: 5, el: '', bar: '', q: 1, aba: 'Duelos', bm: 'bmbpolvora' };
  const HEX = /^#[0-9a-f]{6}$/i, K = () => Arremesso.kit, T = id => (id ? Store.get('tokens', id) : null), num = v => typeof v === 'number' && isFinite(v);
  const toast = (x, o) => UI.toast(x, Object.assign({ key: 'gesp' }, o)), cen = t => tokC(t, Store.scene()), raio = t => (t.size || 1) * Store.scene().cell / 2;
  const outra = c => ({ '#ff8a3a': '#5ab8ff', '#ff5a5a': '#5ab8ff', '#ffe45c': '#b98aff', '#f4f4ff': '#ff5a5a' }[c] || '#ff8a3a');
  const gps = sc => { sc = sc || Store.scene(); return ((sc && sc.gps) || []).filter(g => T(g.a) && (T(g.b) || SEM_B.has(g.k))); }, gp = sc => { const l = gps(sc), f = Previa.emFoco(); return l.find(g => g.id === f) || (Previa.soEle() ? null : l[l.length - 1]) || null; };
  // sem o golpe em foco; ou com ele mudado (o que não existia entra no fim)
  const guarda = l => ({ gps: l.length ? l : null }), semGp = () => { const g = gp(), l = Store.scene().gps || []; return guarda(g ? l.filter(q => q.id !== g.id) : l); }, comGp = v => { v = limpaGp(v); const l = Store.scene().gps || []; return guarda(!v ? l : l.some(q => q.id === v.id) ? l.map(q => (q.id === v.id ? v : q)) : l.concat(v).slice(-MAXG)); }, MAXG = 16;
  const pode = () => isGM() || (Nuvem.modo && Nuvem.modo() === 'jogador');
  const vida = t => { const b = t && barraDaVida(t.bars || []); return b ? Number(b.v) : null; };

  /* ---------------- o que é guardado ---------------- */
  const limpaGp = v => (v && typeof v === 'object' && /^(choque|rebate|alto|duelo|correntes|laminas|punho|blaster|umcorte|runas|dor)$/.test(v.k) && typeof v.a === 'string' && typeof v.b === 'string' ? Object.assign({ id: String(v.id || 'g').slice(0, 30), k: v.k, a: v.a, b: v.b, p: clamp(Math.round(Number(v.p) || 0), v.k === 'blaster' ? 0 : -3, v.k === 'blaster' ? 12 : 3), n: clamp(Math.round(Number(v.n) || 0), 0, 20), lado: v.lado === 'a' ? 'a' : 'b', c: HEX.test(v.c || '') ? v.c : '#5ab8ff', c2: HEX.test(v.c2 || '') ? v.c2 : '#ff8a3a', nm: String(v.nm || '').slice(0, 40), nt: Number(v.nt) || 0 }, v.k === 'rebate' && Explosoes.tem(v.bm) ? { bm: v.bm } : null, v.k === 'dor' ? { ate: clamp(Math.round(Number(v.ate) || 0), 0, 9999) } : null, /^(blaster|runas)$/.test(v.k) ? { x: Math.round(Number(v.x) || 0), y: Math.round(Number(v.y) || 0), r: clamp(Math.round(Number(v.r) || 3), 1, 8), e: clamp(Math.round(Number(v.e) || 3), 1, 8), d: typeof v.d === 'string' ? v.d.slice(0, 40) : '' } : null, v.k === 'blaster' && typeof v.at === 'string' && v.at ? { at: v.at.slice(0, 40) } : null, /^(blaster|choque)$/.test(v.k) ? Object.fromEntries(['ea', 'eb'].filter(q => ELEMENTOS[v[q]]).map(q => [q, v[q]]).concat(v.ev > 0 ? [['ev', 1]] : [])) : null, v.k === 'correntes' && v.st === 'maos' ? { st: 'maos' } : null, v.k === 'correntes' ? { l: (Array.isArray(v.l) ? v.l : []).filter(x => typeof x === 'string').slice(0, 4) } : null, v.k === 'laminas' || v.k === 'runas' ? { h: Object.fromEntries(Object.entries(v.h && typeof v.h === 'object' ? v.h : {}).filter(x => x[1] > 0).slice(0, 12).map(x => [x[0], clamp(Math.round(Number(x[1]) || 1), 1, 20)])) } : null) : null);
  const limpaCarga = v => (v && typeof v === 'object' && v.n > 0 ? { n: clamp(Math.round(v.n), 1, MAX), c: HEX.test(v.c || '') ? v.c : '#5ab8ff', r: Math.max(0, Math.round(Number(v.r) || 0)) } : null);
  const limpaGps = l => { l = [].concat(l || []).map(limpaGp).filter(Boolean).slice(-MAXG); return l.length ? l : null; };
  const poe = (rot, v) => { const t = Object.assign({}, v, { nt: Date.now() }); Store.tx(rot, () => Store.scn(comGp(t))); Previa.foca(t.id); };

  /* ---------------- os sinais (todos os aparelhos) ---------------- */
  const cenas = [];      // os que estão tocando: { g, t0, ate, … }
  const ativo = () => { const n = performance.now(); for (let i = cenas.length - 1; i >= 0; i--) if (n > cenas[i].ate) cenas.splice(i, 1); const sc = Store.scene(); return cenas.length > 0 || gps(sc).length > 0 || !!(sc && sc.bbs && sc.bbs.length) || !!(sc && sc.tors) || Ruir.vivo(sc) || Bombardeio.tem(sc) || ArenaRegra.tem(sc) || Guerra.tem(sc) || Destruicao.tem(sc) || (!!sc && ((sc.doms || []).some(d => d.ex) || sc.tokens.some(t => t.orb || t.pet))) || (App.anim && !!sc && (!!sc.doms || !!sc.quedas || (!!sc.por && sc.por.some(p => !p.ci)) || sc.tokens.some(t => t.carga || t.acu || t.flu || (t.brilho && t.conds.includes('transformado'))))); };
  const som = k => { try { Ataque.som(k); } catch (e) { /* sem som */ } };
  function tocar(s) {
    const n = performance.now(), D = s.cin ? CIN : 0;
    if (s.cin) cartela(s);
    if (s.g !== 'cinema') cenas.push(Object.assign({}, s, { t0: n + D, ate: n + D + s.ms, seed: 1 + Math.random() * 6 }));
    while (cenas.length > 48) cenas.shift();
    setTimeout(() => mais.tela(s), D);
    for (const [ms, k] of s.bat || []) setTimeout(() => { if (k !== 'som') Marcas.tela(k === 'clarao' ? 'clarao' : 'treme'); }, D + ms); Sons.golpe(s, D);      // (lote 528) os sons gravados
    Render.request();
  }
  // o mestre toca aqui e manda para todos
  function manda(s) { s = Object.assign({ ms: 900 }, s); tocar(s); if (Nuvem.golpeEsp) Nuvem.golpeEsp(s); }
  function chegou(p) {
    if (p && p.g === 'tensao') return Tensao.chegou(p); if (p && p.g === 'som') { Sons.tocar(String(p.nm || '')); return; } if (p && p.g === 'cartasai') { const q = Array.isArray(p.pts) && p.pts[0], [sb, np, tp] = String(p.nm || '').split('|'); if (q && num(q[0]) && num(q[1])) CartaFx.salta(q[0], q[1], { sb, np, tp }); return; }      // (lote 528)
    if (!p || (!DE[p.g] && !/^(desviou|impacto|feixe|pulso|fumaca|lamina|duelofim|combo|umcortefim|pilar|raiofim|morte|renasce|batida|escvolta|escquebra|escreforca|orbe|petalasfim|marionete|porabre|porfecha|porsai|porestaca|porchuva|porpuxa|bombavoa|bombasuga|enc|ruir|torrecai|bombardeia)$/.test(p.g))) return; const N = v => (num(v) ? v : 0), str = v => (typeof v === 'string' ? v.slice(0, 60) : '');
    tocar({ g: p.g, a: str(p.a), b: str(p.b), al: str(p.al), nm: str(p.nm).slice(0, 40), c: HEX.test(p.c || '') ? p.c : '#5ab8ff', c2: HEX.test(p.c2 || '') ? p.c2 : '#ff8a3a', cin: !!p.cin, ms: clamp(N(p.ms), 100, 6000), pts: Array.isArray(p.pts) ? p.pts.slice(0, 12).filter(q => Array.isArray(q) && q.every(num)).map(q => q.slice(0, 3)) : [], r: clamp(N(p.r), 0, 20), n: clamp(N(p.n), 0, 20), bat: Array.isArray(p.bat) ? p.bat.slice(0, 8).filter(q => Array.isArray(q) && num(q[0])).map(q => [clamp(q[0], 0, 6000), str(q[1])]) : [] });
  }

  /* a cartela: a tela escurece, a faixa entra com o retrato e o nome do golpe */
  let carta = null;
  function cartela(s) {
    const a = T(s.a), al = T(s.al); if (!a) return; if (carta) carta.remove();
    const st = document.getElementById('stage') || document.body, cara = (t, k) => h('div', { class: 'gc-cara ' + k }, UI.kit.tokenAvatar(t, 190)), nomes = al ? `${tokName(a)} e ${tokName(al)}` : tokName(a);
    const e = carta = h('div', { class: 'gc-ov' + (al ? ' dois' : ''), id: 'golpeCartela', role: 'status', style: { '--gc': s.c }, onclick: () => e.remove() },
      h('div', { class: 'gc-faixa' }, h('div', { class: 'gc-riscos', 'aria-hidden': 'true' }), cara(a, 'c1'), h('div', { class: 'gc-tx' }, h('span', { class: 'gc-quem', text: nomes }), h('b', { class: 'gc-nome', text: s.nm || (DE[s.g] || [])[1] || 'Golpe especial' })), al ? cara(al, 'c2') : null));
    st.append(e); if (s.g !== 'cinema' || s.n !== 9) try { Som.momento('gongo'); } catch (x) { /* sem som */ }
    setTimeout(() => { e.classList.add('sai'); setTimeout(() => { e.remove(); if (carta === e) carta = null; }, 260); }, s.g === 'cinema' ? 2600 : CIN - 250);
  }

  /* ---------------- fazer (o mestre) ---------------- */
  function paga(t, g) {
    if (!t || !g || !g.bar || !(g.q > 0)) return; const i = (t.bars || []).findIndex(b => b.on && b.n === g.bar); if (i < 0) return;
    Act.barSet(t, i, '-' + Math.round(g.q));
  }
  /* (lote 461) O golpe que veio de uma habilidade: quem leva, leva o dano e as condições dela. habs: 'quem|golpe' → { h, sp, g }, no
     aparelho do mestre. Nos que já foram decididos numa disputa, a janela de sempre, com o tier dela; nos outros, o confronto. */
  const habs = new Map(), PROPRIO = new Set(['orbita', 'petalas']), chHab = (de, g) => de + '|' + (PROPRIO.has(g) ? g : ''), DECIDIDO = /^(choque|rebate|contra|duelo|umcorte|correntes|infernais|punho|alto|carregar|soltar)$/;
  function pelaHab(H, de, l, ex) {
    const sp = JSON.parse(JSON.stringify(H.sp)), jv = ex && ex.jv; delete sp.ge; sp.m = 'alvo'; if (jv) delete sp.mv; const mvOff = !jv && !sp.mv; if (mvOff) sp.mv = { k: 'empurra', d: 2 }; const org = (ex && ex.org) || (T(de) ? cen(T(de)).slice(0, 2) : null);
    HabAcao.resolver({ de, hab: Object.assign({ id: H.h.id, nome: H.h.nome, grau: H.h.grau || 1, texto: String(H.h.desc || '').split('\n')[0] }, HabAcao.extrasHab(H.h), { mk: 'nada' }), sp, mvOff, org, fxFeito: true, semConf: Previa.recente(), x: Math.round(cen(l[0])[0]), y: Math.round(cen(l[0])[1]), area: null, alvos: l.map(t => t.id).slice(0, 12) });
  }
  // o jeito da batida no escudo, pelo golpe; a cor, a do último golpe dele que tocou
  const tpDe = (g, nome) => (/corte|l[âa]mina|rasgo|p[ée]tala/i.test(nome) ? 2 : /punho|soco|pancada|m[ãa]o|meteoro|c[ée]u|marionete|aura|terra/i.test(nome) ? 3 : /esfera|bomba|bola/i.test(nome) ? 1 : 0), corGolpe = de => { for (let i = cenas.length - 1; i >= 0; i--) if (cenas[i].a === de && cenas[i].c) return cenas[i].c; return op.c; };
  function leva(nome, de, dn, lista, notas, c, ex) {
    const cena = Store.S.current, ids = lista.map(t => t.id), jaFoi = Previa.recente(); if (!ids.length) return; const H = habs.get(chHab(de, ex && ex.g)), sH = H && H.sp; if (H) { nome = H.h.nome; if (sH.d) dn = sH.d; const q = (sH.c || []).find(z => z[3] !== 's'); if (q) c = q[0]; }
    setTimeout(() => Previa.livre(() => { let l = ids.map(T).filter(Boolean); if (Store.S.current !== cena || !l.length) return;
    // (lote 510) quem está atrás de um escudo fica a salvo até o mestre decidir a batida
    if (!(ex && ex.passou)) { const org0 = (ex && ex.org) || (T(de) ? cen(T(de)).slice(0, 2) : null), pr = Escudos.protege(org0, l); for (const s of pr) { l = l.filter(t => !s.ids.includes(t.id)); Escudos.bateu({ e: s.e.id, x: s.x, y: s.y, an: s.an, tp: tpDe(ex && ex.g, nome), c: corGolpe(de), nome, de, ids: s.ids, dn, passa: (q, meia) => leva(nome, de, meia ? Math.max(1, dn / 2) : dn, q.map(T).filter(Boolean), notas, c, Object.assign({}, ex, { passou: 1, org: org0 })) }); } if (!l.length) return; } const sd = (ex && ex.sd) || jaFoi ? 1 : 0; if (H && T(de) && !DECIDIDO.test(H.g) && (sH.d || sH.cu || (sH.c || []).length)) return pelaHab(H, de, l, ex);      // (deixa ver o golpe antes da janela)
    ChefeMec.janela([{ mec: { k: 'arremesso', n: nome, dn: clamp(Math.round(dn), 1, 5), c: c === undefined ? 'caido' : c, de: de || '', esc: 1, sd, jv: ex && ex.jv ? 1 : 0, org: (ex && ex.org) || (T(de) ? cen(T(de)) : null) } }], null, l.map(t => ({ t, nota: [(notas && notas[t.id]) || '', Previa.nota(t.id)].filter(Boolean).join(' · ') }))); }), 650);
  }
  const cruza = (ax, ay, bx, by, w) => { const rx = bx - ax, ry = by - ay, sx = w.x2 - w.x1, sy = w.y2 - w.y1, d = rx * sy - ry * sx; if (Math.abs(d) < 1e-6) return -1; const u = ((w.x1 - ax) * sy - (w.y1 - ay) * sx) / d, v = ((w.x1 - ax) * ry - (w.y1 - ay) * rx) / d; return u > 0.001 && u < 0.999 && v >= 0 && v <= 1 ? u : -1; };
  // as paredes no caminho: [u, ...] em ordem; as coladas (a parede dupla) contam uma vez
  function paredes(sc, ax, ay, bx, by) { const L = Math.hypot(bx - ax, by - ay) || 1, us = sc.walls.filter(w => /^(wall|mureta|door|window)$/.test(w.k) && !(w.k === 'door' && w.open)).map(w => cruza(ax, ay, bx, by, w)).filter(u => u > 0).sort((a, b) => a - b), out = []; for (const u of us) if (!out.length || (u - out[out.length - 1]) * L > sc.cell * 0.5) out.push(u); return out; }
  // as árvores, os pilares e as estátuas do mapa em pixel na linha
  function pecas(sc, ax, ay, bx, by, w) {
    const pl = sc.px && typeof PixelMapa !== 'undefined' ? PixelMapa.planoVivo(sc) : null, c = sc.cell, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1; if (!pl) return [];
    return pl.o.filter(o => o[0] === 'T' || o[0] === 'e').map(o => { const x = o[1] * c, y = o[2] * c, k = clamp(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1); return { o, x, y, d: Math.hypot(ax + dx * k - x, ay + dy * k - y) }; }).filter(q => q.d <= w * 0.6 + (q.o[3] || 0.9) * c * 0.6).slice(0, 8)
      .map(q => ({ t: q.o[0], tipo: q.o[0] === 'T' ? 'arvore' : 'pilar', nome: q.o[0] === 'T' ? 'Árvore' : 'Estátua', x: q.x, y: q.y, r: (q.o[3] || 0.9) * c, o: q.o }));
  }
  function tomba(sc, l, g) {
    if (!l.length) return; const c = sc.cell, W = sc.cols * c, H = sc.rows * c;
    Store.tx('O cenário cai', () => l.forEach((pc, i) => { const G = (g + (i % 2 ? 25 : -25) + 360) % 360, a = G * Math.PI / 180, d = clamp(pc.r * 1.2, c, c * 2.4); K().muda(sc, pc, clamp(pc.x + Math.cos(a) * d, c, W - c), clamp(pc.y + Math.sin(a) * d, c, H - c), Math.round(G), { x: Math.round(pc.x), y: Math.round(pc.y), nt: Date.now(), k: 'tomba', d: 700 }); }));
  }
  const vo = (x, y, k, d, ex) => Object.assign({ x: Math.round(x), y: Math.round(y), nt: Date.now(), k, d: Math.round(d) }, ex);
  // o token vai com o centro para (x, y), animado
  function anda(t, x, y, v) { const sc = Store.scene(), s = raio(t); Store.upd('tokens', t.id, { x: Math.round(clamp(x - s, 0, sc.cols * sc.cell - s * 2)), y: Math.round(clamp(y - s, 0, sc.rows * sc.cell - s * 2)), vo: v }); }
  // colado no alvo, do lado de quem vem
  const junto = (t, b) => { const [x0, y0] = cen(t), [x1, y1] = cen(b), L = Math.hypot(x1 - x0, y1 - y0) || 1, f = raio(t) + raio(b); return L <= f * 1.15 ? [x0, y0] : [x1 - (x1 - x0) / L * f, y1 - (y1 - y0) / L * f]; };
  const marcas = (l, n) => Marcas.aplicar(Store.scene(), l.filter(Boolean), n, { semRevelar: true });
  // o alvo é jogado para longe de (ox, oy) por q quadrados; para na parede → { x, y, ms, l0 }
  function joga(b, ox, oy, q, e, emp) {
    const sc = Store.scene(), c = sc.cell, [x, y] = cen(b), L = Math.hypot(x - ox, y - oy) || 1, s = raio(b), fx = clamp(x + (x - ox) / L * q * c, s, sc.cols * c - s), fy = clamp(y + (y - oy) / L * q * c, s, sc.rows * c - s), f = emp && emp.q != null ? Empurrao.destino(b, x, y, emp, [ox, oy]) : K().atePara(sc, x, y, fx, fy), ms = clamp(300 + Math.hypot(f.x - x, f.y - y) / c * 50, 320, 900);
    anda(b, f.x, f.y, vo(x, y, emp && emp.q === 0 ? 'reto' : 'rola', e + ms, { e })); return { x: f.x, y: f.y, x0: x, y0: y, ms: e + ms, bate: f.bate };
  }
  const pousa = (b, f) => { const sc = Store.scene(), c = sc.cell; marcas([K().raspao(sc, f.x + (f.x0 - f.x) * 0.6, f.y + (f.y0 - f.y) * 0.6, f.x, f.y, Math.max(0.6, (b.size || 1) * 0.6)), f.bate ? ['raio', f.bate[0], f.bate[1], c * 0.7] : ['cratera', f.x, f.y, c * 0.6 * Math.max(1, b.size || 1)]], 'A queda marca o chão'); };

  /* pl = { g, a, b, al, x, y, nm, c, cin, r, gasta: { bar, q } } */
  function fazer(pl) {
    const sc = Store.scene(); if (!isGM() || !sc) return 0; const a = T(pl.a), b = T(pl.b), c = sc.cell, L = DE[pl.g]; if (!a || (!L && pl.g !== 'soltar')) return 0;
    if (L && L[4].includes('b') && (!b || b.id === a.id)) return 0; if (L && L[4].includes('p') && !(num(pl.x) && num(pl.y))) return 0;
    // (lote 527) a investida que encontra parede: o mestre diz se ela para ali
    if (pl.g === 'investida' && pl.par === undefined) {
      const [x0, y0] = cen(a), n = paredes(sc, x0, y0, pl.x, pl.y).length; if (n) { const vai = par => fazer(Object.assign({}, pl, { par }));
        UI.modal({ title: `${pl.nm || 'Investida'}: tem parede no caminho`, body: h('p', { text: `${tokName(a)} vai bater em ${n === 1 ? 'uma parede' : n + ' paredes'}. A corrida para ali?` }), actions: [{ label: 'Quebra e para na primeira', run: () => vai(1) }, { label: n > 1 ? 'Quebra todas e segue' : 'Quebra e segue', kind: 'primary', run: () => vai(0) }] }); return 1; }
    }
    if (pl.hab) habs.set(chHab(a.id, pl.g), { h: pl.hab, sp: pl.sp, g: pl.g }); else if (pl.g !== 'soltar') habs.delete(chHab(a.id, pl.g));      // (lote 461)
    if (pl.disp) Previa.poe(pl.disp);      // (lote 467) quem ganhou a disputa fica fora do golpe
    const cena = Store.S.current, D = pl.cin ? CIN : 0, nome = pl.nm || (L ? L[1] : 'Golpe carregado'), cor = HEX.test(pl.c || '') ? pl.c : '#5ab8ff', base = { g: pl.g, a: a.id, b: b ? b.id : '', nm: pl.nm || '', c: cor, c2: outra(cor), cin: !!pl.cin };
    const depois = (ms, fn) => setTimeout(() => { if (Store.S.current === cena) fn(Store.scene()); }, D + ms), [ax, ay] = cen(a), [bx, by] = b ? cen(b) : [0, 0];
    /* (lote 459) quem voa sozinho no golpe: antes, o mestre escolhe quantos quadrados e para onde (emp: { q, dir }; {} = o de sempre) */
    if (pl.emp === undefined && /^(chuva|contra|aura|esfera|soco|stomp)$/.test(pl.g)) {
      const r = pl.g === 'aura' ? clamp(Number(pl.r) || 3, 1, 8) : clamp(Number(pl.r) || 3, 2, 6) + 1, l = pl.g === 'aura' ? K().noCirculo(sc, ax, ay, r * c, [a.id]) : pl.g === 'stomp' ? K().noCirculo(sc, ax, ay, cenaG.raioStomp(pl, a) * c, [a.id]) : pl.g === 'esfera' ? K().noCirculo(sc, pl.x, pl.y, r * c, [a.id]) : pl.g === 'soco' ? cenaG.noLeque(a, cenaG.leque(a, pl.x, pl.y)) : [b];
      if (!l.length) return fazer(Object.assign({}, pl, { emp: {} })); Empurrao.abrir({ ids: l.map(t => t.id), q: { chuva: 3, contra: 5, soco: 4, stomp: 2 }[pl.g] || r, org: pl.g === 'esfera' ? [pl.x, pl.y] : [ax, ay], ini: pl.g === 'contra' ? { [b.id]: junto(b, a) } : {}, bt: 'Fazer o golpe', cancela: () => toast('O golpe foi cancelado.'), ok: emp => fazer(Object.assign({}, pl, { emp })) }); return 1;
    }
    if (pl.disp && !pl.disp.fez) { pl.disp.fez = 1; Previa.desvia(pl.disp.fora, num(pl.x) && /^(esfera|uniao)$/.test(pl.g) ? [pl.x, pl.y] : [ax, ay], D + 500); }
    UI.tiraFaixa(); if (!/^(dominio|regiao|transforma|lua|uniao|espirito|alma|aomeio)$/.test(pl.g)) paga(a, pl.gasta);
    /* (lote 467) vários ao mesmo tempo: só sai o golpe igual da mesma pessoa (o segundo blaster dela troca o primeiro), ou o que segura o mesmo alvo do mesmo jeito */
    if (!(pl.g === 'blaster' && cenaG.cruzaBlaster(pl))) { const q = { segurar: 'blaster', infernais: 'correntes' }[pl.g] || pl.g, quem = pl.g === 'segurar' ? b.id : a.id, noAlvo = /^(alto|punho|correntes)$/.test(q); for (const g of gps(sc)) if (g.k === q && (noAlvo ? b && g.b === b.id : g.a === quem)) Previa.com(g.id, () => encerrar(true)); }
    if (mais.fazer[pl.g]) return mais.fazer[pl.g]({ pl, sc, a, b, c, base, nome, cor, D, depois, ax, ay, bx, by, paga: () => paga(T(a.id), pl.gasta) });

    if (pl.g === 'cinema') { manda(Object.assign(base, { cin: true, ms: 100 })); return 2600; }
    if (pl.g === 'choque' || pl.g === 'rebate') {
      if (pl.cin) manda(Object.assign({}, base, { g: 'cinema' })); depois(0, () => { if (!T(a.id) || !T(b.id)) return; const v = { id: uid('gp'), k: pl.g, a: a.id, b: b.id, p: 0, n: 0, lado: 'b', c: cor, c2: outra(cor), nm: pl.nm }; poe(nome, pl.g === 'choque' && cenaG.elDe(pl) ? cenaG.comEl(v, cenaG.elDe(pl), '', 0) : v); K().treme(); }); return D + 600;
    }
    if (pl.g === 'alto') {
      const [x, y] = junto(a, b); manda(Object.assign(base, { ms: 700, pts: [[bx, by]], bat: [[220, 'treme']] }));
      Store.tx(nome, () => anda(a, x, y, vo(ax, ay, 'reto', D + 220, { e: D }))); depois(220, () => { if (T(b.id)) poe(nome, { id: uid('gp'), k: 'alto', a: a.id, b: b.id, n: 0, c: cor, c2: outra(cor), nm: pl.nm }); }); return D + 700;
    }
    if (pl.g === 'atravessar') {
      const s = raio(b), [jx, jy] = junto(a, b); let x = clamp(pl.x, s, sc.cols * c - s), y = clamp(pl.y, s, sc.rows * c - s), us = paredes(sc, bx, by, x, y);
      if (us.length > MAX) { const u = us[MAX], q = Math.max(0, u - c * 0.6 / Math.hypot(x - bx, y - by)); x = bx + (x - bx) * q; y = by + (y - by) * q; us = us.slice(0, MAX).map(v => v / q); }
      const d = Math.hypot(x - bx, y - by), ms = clamp(320 + d / c * 55, 450, 1500), hits = us.map(u => [bx + (x - bx) * u, by + (y - by) * u, 220 + (1 - Math.pow(1 - u, 1 / 1.7)) * ms]), arv = pecas(sc, bx, by, x, y, c * 0.9), g = K().grau(bx, by, x, y);
      manda(Object.assign(base, { ms: 220 + ms + 700, pts: [[bx, by, 220], [x, y, 220 + ms]].concat(hits), bat: [[220, 'treme']].concat(hits.map(q => [q[2], 'treme']), [[220 + ms, 'treme']]) }));
      Store.tx(nome, () => { anda(a, jx, jy, vo(ax, ay, 'reto', D + 220, { e: D })); anda(b, x, y, vo(bx, by, 'rola', D + 220 + ms, { e: D + 220 })); });
      depois(220 + ms, s2 => {
        let n = 0; for (const q of hits) if (K().abreParede(s2, q[0], q[1], Math.max(1.3, (b.size || 1) * 1.2) * c)) n++;
        tomba(Store.scene(), arv, g); const u = Math.min(1, c * 3 / (d || 1)); marcas([K().raspao(s2, x + (bx - x) * u, y + (by - y) * u, x, y, Math.max(0.7, (b.size || 1) * 0.7)), ['cratera', x, y, c * 0.8 * Math.max(1, b.size || 1)]], 'A queda marca o chão');
        const t = arv.length, nota = [n ? `atravessou ${n} ${n === 1 ? 'parede' : 'paredes'}` : '', t ? `${t} ${t === 1 ? 'árvore ou pilar' : 'árvores ou pilares'}` : ''].filter(Boolean).join(' e ');
        leva(nome, a.id, 2 + n + (t ? 1 : 0), [b].concat(K().noCirculo(Store.scene(), x, y, c * 0.5, [a.id, b.id])), { [b.id]: nota }, undefined, { jv: 1 });
      });
      return D + 220 + ms;
    }
    if (pl.g === 'investida') {
      const s = raio(a); let x = clamp(pl.x, s, sc.cols * c - s), y = clamp(pl.y, s, sc.rows * c - s), us = paredes(sc, ax, ay, x, y); const lim = pl.par ? 1 : MAX;
      if (us.length > lim || (pl.par && us.length)) { const i = pl.par ? 0 : MAX, q = Math.max(0, us[i] + (pl.par ? 0.3 : -0.6) * c / Math.hypot(x - ax, y - ay)); x = ax + (x - ax) * Math.min(1, q); y = ay + (y - ay) * Math.min(1, q); us = us.slice(0, lim).map(v => Math.min(1, v / Math.min(1, q))); }
      const d = Math.hypot(x - ax, y - ay), ms = clamp(300 + d / c * 60, 420, 1500), quando = u => 200 + u * ms, hits = us.map(u => [ax + (x - ax) * u, ay + (y - ay) * u, quando(u)]), arv = pecas(sc, ax, ay, x, y, c * 0.9), g = K().grau(ax, ay, x, y), l = K().naLinha(sc, ax, ay, x, y, Math.max(c * 0.8, s), [a.id]);
      manda(Object.assign(base, { ms: 200 + ms + 700, pts: [[ax, ay, 200], [x, y, 200 + ms]].concat(hits), bat: [[200, 'treme']].concat(hits.map(q => [q[2], 'treme']), [[200 + ms, 'treme']]) }));
      Store.tx(nome, () => anda(a, x, y, vo(ax, ay, 'reto', D + 200 + ms, { e: D + 200 })));
      for (const q of hits) depois(q[2], s2 => { K().abreParede(s2, q[0], q[1], Math.max(1.3, (a.size || 1) * 1.2) * c); });
      depois(200 + ms, s2 => { tomba(s2, arv, g); marcas([K().raspao(s2, ax, ay, x, y, Math.max(0.6, (a.size || 1) * 0.6))], 'A corrida marca o chão'); if (l.length) leva(nome, a.id, 3, l, Object.fromEntries(l.map(t => [t.id, 'estava no caminho'])), undefined, { org: [ax, ay] }); });
      return D + 200 + ms;
    }
    if (pl.g === 'arrastar') {
      const [jx, jy] = junto(a, b), f = K().atePara(sc, bx, by, clamp(pl.x, raio(b), sc.cols * c - raio(b)), clamp(pl.y, raio(b), sc.rows * c - raio(b))), d = Math.hypot(f.x - bx, f.y - by) || 1, ms = clamp(380 + d / c * 70, 500, 1500), m = raio(a) + raio(b), tx = f.x - (f.x - bx) / d * m, ty = f.y - (f.y - by) / d * m;
      manda(Object.assign(base, { ms: 200 + ms + 500, pts: [[bx, by, 200], [f.x, f.y, 200 + ms]], bat: [[200, 'treme'], [200 + ms, 'treme']] }));
      Store.tx(nome, () => { anda(a, tx, ty, vo(ax, ay, 'reto', D + 200 + ms, { e: D, m: [Math.round(jx), Math.round(jy), Math.round(200 / (200 + ms) * 1000) / 1000] })); anda(b, f.x, f.y, vo(bx, by, 'reto', D + 200 + ms, { e: D + 200 })); });
      depois(200 + ms, s2 => { marcas([K().raspao(s2, bx, by, f.x, f.y, Math.max(0.7, (b.size || 1) * 0.7)), f.bate ? ['raio', f.bate[0], f.bate[1], c * 0.8] : ['cratera', f.x, f.y, c * 0.5]], 'O arrasto marca o chão'); leva(nome, a.id, f.bate ? 4 : 3, [b], { [b.id]: `arrastado ${Math.max(1, Math.round(d / c))} quadrados` + (f.bate ? ' até a parede' : '') }, undefined, { jv: 1 }); });
      return D + 200 + ms;
    }
    if (pl.g === 'corte') {
      const s = raio(a), f = K().atePara(sc, ax, ay, clamp(pl.x, s, sc.cols * c - s), clamp(pl.y, s, sc.rows * c - s)), l = K().naLinha(sc, ax, ay, f.x, f.y, c * 0.9, [a.id]), arv = pecas(sc, ax, ay, f.x, f.y, c * 1.1), g = K().grau(ax, ay, f.x, f.y);
      manda(Object.assign(base, { ms: 2300, pts: [[ax, ay], [f.x, f.y]].concat(l.slice(0, 8).map(t => cen(t))), bat: [[0, 'som'], [1300, 'clarao']] }));
      Store.tx(nome, () => anda(a, f.x, f.y, vo(ax, ay, 'reto', D + 170, { e: D })));
      depois(1500, s2 => { tomba(s2, arv, (g + 90) % 360); marcas([K().raspao(s2, ax, ay, f.x, f.y, 0.3)], 'O corte marca o chão'); }); depois(2100, () => leva(nome, a.id, 4, l, null, ''));
      return D + 2100;
    }
    if (pl.g === 'carregar') { if (pl.cin) manda(Object.assign({}, base, { g: 'cinema' })); depois(0, () => carregar(a.id, 1, cor)); return D + 600; }
    if (pl.g === 'aura') {
      const r = clamp(Number(pl.r) || 3, 1, 8), l = K().noCirculo(sc, ax, ay, r * c, [a.id]), ac = a.acu ? a.acu.f : 0; if (ac) depois(380, () => Store.tx('A aura explode', () => Acumulo.fim(a.id)));      // (lote 568)
      manda(Object.assign(base, { ms: 1300, r, pts: [[ax, ay]], bat: [[380, 'treme'], [650, 'treme']] })); let max = 0;
      Store.tx(nome, () => { for (const t of l) { if (pl.emp && pl.emp.ids && !pl.emp.ids.includes(t.id)) continue; const [x, y] = cen(t), d = Math.hypot(x - ax, y - ay) / c, f = joga(t, d < 0.1 ? ax - 1 : ax, ay, Math.max(1.5, r + 0.5 - d), D + 380, pl.emp); max = Math.max(max, f.ms); } });
      depois(max ? max - D : 700, () => { marcas([['vento', ax, ay, r * c * 0.9], ['cratera', ax, ay, c * (Math.max(1.1, (a.size || 1) * 0.9) + ac * 0.3)], ac > 2 ? ['raio', ax, ay, r * c * 0.7] : null], 'A aura marca o chão'); leva(nome, a.id, ac ? ac + 1 : 2, l, null, undefined, { jv: 1 }); });
      return Math.max(max, D + 700);
    }
    if (pl.g === 'dupla') {
      const al = T(pl.al); if (!al || al.id === a.id || al.id === b.id) return 0; const [lx, ly] = cen(al), alem = (x, y, t) => { const d = Math.hypot(bx - x, by - y) || 1, m = raio(b) + raio(t) + c * 0.7; return [bx + (bx - x) / d * m, by + (by - y) / d * m]; };
      let p1 = alem(ax, ay, a), p2 = alem(lx, ly, al); if (Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < raio(a) + raio(al)) { const d = Math.hypot(bx - lx, by - ly) || 1, m = raio(al) + c * 0.35; p2 = [p2[0] - (by - ly) / d * m * 2, p2[1] + (bx - lx) / d * m * 2]; }
      const f1 = K().atePara(sc, bx, by, p1[0], p1[1]), f2 = K().atePara(sc, bx, by, p2[0], p2[1]), E = CIN; base.cin = true;
      manda(Object.assign(base, { al: al.id, ms: 1500, pts: [[ax, ay], [f1.x, f1.y], [lx, ly], [f2.x, f2.y], [bx, by]], bat: [[260, 'som'], [420, 'clarao'], [700, 'treme']] }));
      Store.tx(nome, () => { anda(a, f1.x, f1.y, vo(ax, ay, 'reto', E + 320, { e: E })); anda(al, f2.x, f2.y, vo(lx, ly, 'reto', E + 460, { e: E + 140 })); });
      setTimeout(() => { if (Store.S.current !== cena) return; marcas([['cratera', bx, by, c * Math.max(0.9, (b.size || 1) * 0.8)]], 'O golpe em dupla marca o chão'); leva(nome, a.id, 5, [b], { [b.id]: `${tokName(a)} e ${tokName(al)}` }); }, E + 900);
      return E + 900;
    }
    if (pl.g === 'soltar') {
      const pl0 = [pl.x, pl.y], n = a.carga ? a.carga.n : 1, k = a.carga ? a.carga.c : cor, r = 0.8 + n * 0.45, l = K().noCirculo(sc, pl.x, pl.y, r * c, [a.id]);
      const se = Escudos.entre([ax, ay], [pl.x, pl.y]); if (se) { l.length = 0; pl.x = se.x; pl.y = se.y; depois(560, () => Escudos.bateu({ e: se.e.id, x: se.x, y: se.y, an: se.an, tp: 0, c: k, nome, de: a.id, dn: n, ids: K().noCirculo(Store.scene(), pl0[0], pl0[1], r * c, [a.id]).map(t => t.id), passa: q => leva(nome, a.id, Math.max(1, n / 2), q.map(T).filter(Boolean), null, '', { passou: 1, org: [ax, ay] }) })); }      // (lote 510) o escudo segura na borda
      manda({ g: 'feixe', a: a.id, c: k, n, r, cin: !!pl.cin, nm: pl.nm, ms: 1500, pts: [[ax, ay], [pl.x, pl.y]], bat: [[500, 'clarao'], [720, 'treme']] });
      depois(0, () => Store.tx('Soltar o golpe', () => Store.upd('tokens', a.id, { carga: undefined }))); depois(900, () => { marcas([['cratera', pl.x, pl.y, r * c * 0.8]], 'O golpe carregado marca o chão'); leva(nome, a.id, n, l, null, n >= 3 ? 'caido' : '', { org: [ax, ay] }); });
      return D + 900;
    }
    return 0;
  }

  /* (lote 467) A DISPUTA ANTES: quem o golpe vai pegar, pelas mesmas contas dele. null: não pergunta (não pega ninguém agora, ou o
     próprio golpe já é uma disputa: o choque, o rebater, o duelo, um só corte e segurar o blaster) */
  const UM = /^(chuva|atravessar|alto|arrastar|contra|dupla|golpefinal|roda|correntes|infernais)$/;
  function quemPega(pl) {
    const sc = Store.scene(), a = T(pl.a), b = T(pl.b), c = sc.cell; if (!a) return null; const [ax, ay] = cen(a), N = K().noCirculo, { x, y, g } = pl;
    if (mais.pega && mais.pega[g]) return mais.pega[g](pl); if (/^(bombagruda|tapete|bombapuxa)$/.test(g)) return Bombas.quemPega(pl, a, b); if (UM.test(g) || g === 'trocasombra' || g === 'aomeio' || (g === 'punho' && b)) return b ? [b] : null; if (g === 'aura') return N(sc, ax, ay, clamp(Number(pl.r) || 3, 1, 8) * c, [a.id]); if (g === 'stomp') return N(sc, ax, ay, cenaG.raioStomp(pl, a) * c, [a.id]);
    if (!num(x) || !num(y)) return null;
    if (g === 'esfera') return N(sc, x, y, (clamp(Number(pl.r) || 3, 2, 6) + 1) * c, [a.id]); if (g === 'soco') return cenaG.noLeque(a, cenaG.leque(a, x, y)); if (g === 'punho') return N(sc, x, y, clamp(Number(pl.r) || 3, 2, 6) * 0.8 * c, [a.id]);
    if (g === 'investida') return K().naLinha(sc, ax, ay, x, y, Math.max(c * 0.8, raio(a)), [a.id]);
    if (g === 'corte') { const s = raio(a), f = K().atePara(sc, ax, ay, clamp(x, s, sc.cols * c - s), clamp(y, s, sc.rows * c - s)); return K().naLinha(sc, ax, ay, f.x, f.y, c * 0.9, [a.id]); }
    if (g === 'soltar') return N(sc, x, y, (0.8 + (a.carga ? a.carga.n : 1) * 0.45) * c, [a.id]); if (g === 'uniao') return N(sc, x, y, clamp(Number(pl.r) || 3, 2, 5) * c, [a.id, pl.al]);
    if (g === 'rasgo') return K().naLinha(sc, pl.x0 != null ? pl.x0 : ax, pl.y0 != null ? pl.y0 : ay, x, y, c * 0.6, [a.id]); if (g === 'divide') { const l = cenaG.linhaDivide(pl, a); return K().naLinha(sc, ...l[0][0], ...l[0][1], c * 0.7, [a.id]); } if (g === 'mao') return cenaG.naMao(pl, a);
    if (g === 'blaster') return cenaG.cruzaBlaster(pl) ? null : cenaG.noRaio({ a: a.id, b: '', d: '', x, y, r: pl.r || 3, p: 0 }); return null;
  }
  function decide(pl) {
    const l = quemPega(pl); if (!l || !l.length) return fazer(pl); const L = DE[pl.g], tn = pl.cin || pl.g === 'golpefinal' ? Tensao.abre() : '';      // (lote 529) o tambor bate até sair quem leva
    Previa.pede({ nome: pl.nm || (L ? L[1] : 'Golpe carregado'), de: pl.a, ids: l.map(t => t.id), cancela: () => { Tensao.fecha(tn); toast('O golpe foi cancelado.'); }, ok: r => (Tensao.fecha(tn), pl.b && r.fora.includes(pl.b) && (UM.test(pl.g) || pl.g === 'punho') ? erra(pl, r) : fazer(Object.assign({}, pl, { disp: r }))) });
  }
  // o alvo venceu a disputa: o golpe sai mesmo assim, e acerta o vazio
  function erra(pl, r) {
    const a = T(pl.a), b = T(pl.b), D = pl.cin ? CIN : 0, c = Store.scene().cell; if (!a || !b) return; const [ax, ay] = cen(a), [bx, by] = cen(b), cor = HEX.test(pl.c || '') ? pl.c : '#5ab8ff', L = Math.hypot(bx - ax, by - ay) || 1, nome = pl.nm || (DE[pl.g] || [0, 'Golpe'])[1], dep = (ms, fn) => { const s = Store.S.current; setTimeout(() => { if (Store.S.current === s) fn(); }, D + ms); };
    UI.tiraFaixa(); paga(a, pl.gasta); if (pl.cin) manda({ g: 'cinema', a: a.id, b: b.id, c: cor, c2: outra(cor), nm: nome, cin: true, ms: 100 });
    if (pl.g === 'contra') { dep(200, () => { manda({ g: 'impacto', a: b.id, b: a.id, c: outra(cor), r: 1.2, ms: 1000, pts: [[ax, ay]], bat: [[0, 'treme']] }); toast(`${tokName(a)} não conseguiu devolver.`); leva(nome, b.id, 3, [a], { [a.id]: 'o contra-ataque falhou' }, undefined, { sd: 1 }); }); return D + 900; }
    const alem = [bx + (bx - ax) / L * c * 1.1, by + (by - ay) / L * c * 1.1], [jx, jy] = junto(a, b);
    if (!/^(roda|correntes|infernais|punho|alto)$/.test(pl.g)) Store.tx(nome, () => { anda(a, jx, jy, vo(ax, ay, 'reto', D + 240, { e: D })); if (pl.g === 'golpefinal') Store.upd('tokens', a.id, { sus: undefined, conds: a.conds.includes('caido') ? a.conds : a.conds.concat('caido') }); });
    dep(260, () => { manda({ g: 'impacto', a: a.id, b: b.id, c: cor, r: 1.3, ms: 1000, pts: [alem], bat: [[0, 'treme']] }); marcas([['cratera', alem[0], alem[1], c * 0.8]], 'O golpe acerta o chão'); }); Previa.desvia(r.fora, [ax, ay], D + 260); return D + 900;
  }

  /* ---------------- a carga ---------------- */
  const rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : 0);
  function carregar(id, q, cor) {
    const t = T(id), sc = Store.scene(); if (!t || !isGM()) return; const n = clamp((t.carga ? t.carga.n : 0) + q, 0, MAX); if (n <= 0) return perder(id);
    Store.tx('Carregar o golpe', () => Store.upd('tokens', id, { carga: { n, c: t.carga ? t.carga.c : cor || '#5ab8ff', r: rodada(sc) } })); manda({ g: 'pulso', a: id, c: t.carga ? t.carga.c : cor, n, ms: 700, bat: [[60, n >= 4 ? 'treme' : 'som']] });
  }
  function perder(id) { const t = T(id); if (!t || !t.carga) return; Store.tx('Perder a carga', () => Store.upd('tokens', id, { carga: undefined })); toast(`${tokName(t)} perdeu a carga.`, { action: 'Desfazer', run: Tools.undo }); }
  // na vez dele, a carga sobe sozinha; se leva dano, o mestre decide se ela se perde
  const vidas = new Map();
  function vigia(e) {
    const sc = Store.scene(); if (!sc) return; painel(); mais.vigia(e); if (!isGM() || (e && e.undo)) return;
    const tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null;
    for (const t of sc.tokens) {
      if (!t.carga) { vidas.delete(t.id); continue; }
      const v = vida(t), ant = vidas.get(t.id); vidas.set(t.id, v); if (ant != null && v != null && v < ant) toast(`${tokName(t)} levou dano carregando o golpe.`, { key: 'gesp-dano', long: true, action: 'Perde a carga', run: () => perder(t.id) });
      if (cur && (cur.token === t.id || (cur.toks || []).includes(t.id)) && t.carga.n < MAX && (tn.round || 1) > t.carga.r) { const r = tn.round, id = t.id; setTimeout(() => { const k = T(id), s2 = Store.scene(); if (k && k.carga && s2.turn.on && s2.turn.round === r && r > k.carga.r) carregar(id, 1); }, 300); }
    }
  }
  Store.on('commit', vigia); Store.on('scene', (id, a) => { habs.clear(); vidas.clear(); mais.vidas.clear(); if (!a) { cenas.length = 0; mira = null; } painel(); });      // (lote 521) a: a mesma cena, mudada pelo outro mestre

  /* ---------------- o que está acontecendo: o choque, o rebater, o alvo no ar ---------------- */
  function avanca(d, emp) {
    const g = gp(); if (!g || g.k !== 'choque' || !isGM()) return; const p = g.p + d;
    if (Math.abs(p) < 3) { poe('O choque anda', Object.assign({}, g, { p, n: g.n + 1 })); return K().treme(); }
    const ven = T(p > 0 ? g.a : g.b), per = T(p > 0 ? g.b : g.a), [vx, vy] = cen(ven), [px, py] = cen(per), cena = Store.S.current; let f;
    if (emp === undefined) return Empurrao.abrir({ ids: [per.id], q: 4, org: [vx, vy], cancela: () => {}, ok: e => avanca(d, e) });      // (lote 459)
    manda({ g: 'impacto', a: ven.id, b: per.id, c: p > 0 ? g.c : g.c2, r: 2.4, ms: 1100, pts: [[px, py]], bat: [[0, 'clarao'], [120, 'treme'], [420, 'treme']] });
    const [mx, my] = cenaG.encontro(g);
    Store.tx('Fim do choque', () => { Store.scn(semGp()); f = joga(per, vx, vy, 4, 60, emp); });
    setTimeout(() => { if (Store.S.current !== cena) return; marcas([['cratera', px, py, Store.scene().cell * 1.2]], 'O choque marca o chão'); if (cenaG.doChoque(g)) Combos.solta(mx, my, g.ea, g.eb, g.ev, 2.5); pousa(per, f); leva(g.nm || 'Choque de poderes', ven.id, 5, [per], { [per.id]: 'leva os dois golpes' }, undefined, { jv: 1, sd: 1 }); }, f.ms);
  }
  function rebate(q, emp) {
    const g = gp(); if (!g || g.k !== 'rebate' || !isGM()) return; const alvo = T(g.lado === 'b' ? g.b : g.a), quem = T(g.lado === 'b' ? g.a : g.b), sc = Store.scene(), c = sc.cell, cena = Store.S.current, cor = g.lado === 'b' ? g.c : g.c2, [qx, qy] = cen(quem), [x, y] = cen(alvo), nome = g.nm || 'Rebater', r = 1 + g.n * 0.3;
    if (q === 'volta') { poe('Rebateu', Object.assign({}, g, { n: g.n + 1, lado: g.lado === 'b' ? 'a' : 'b' })); manda({ g: 'pulso', a: alvo.id, c: cor, n: 3, ms: 500, bat: [[0, 'treme']] }); return; }
    let f, L = Math.hypot(x - qx, y - qy) || 1;
    if (q === 'pega') {
      if (emp === undefined) return Empurrao.abrir({ ids: [alvo.id], q: Math.round(1.5 + g.n * 0.5), org: [qx, qy], cancela: () => {}, ok: e => rebate('pega', e) });      // (lote 459)
      manda({ g: 'impacto', a: quem.id, b: alvo.id, c: cor, r: 1 + r * 0.6, ms: 1000, pts: [[x, y]], bat: [[0, 'treme'], [200, 'treme']] }); Store.tx('A bola acerta', () => { Store.scn(semGp()); f = joga(alvo, qx, qy, 1.5 + g.n * 0.5, 40, emp); });
      setTimeout(() => { if (Store.S.current !== cena) return; pousa(alvo, f); leva(nome, quem.id, 2 + g.n, [alvo], { [alvo.id]: g.n ? `rebatida ${g.n} ${g.n === 1 ? 'vez' : 'vezes'}` : '' }, undefined, { jv: 1 }); }, f.ms); Bombas.rebateu(g, x, y); return;
    }
    const e = K().atePara(sc, x, y, clamp(x + (x - qx) / L * c * 4, c, (sc.cols - 1) * c), clamp(y + (y - qy) / L * c * 4, c, (sc.rows - 1) * c));      // desviou: passa e estoura atrás
    manda({ g: 'feixe', a: quem.id, c: cor, n: 1, r, ms: 1300, pts: [[x, y], [e.x, e.y]], bat: [[700, 'treme']] }); Store.tx('Desviou da bola', () => Store.scn(semGp())); Empurrao.esquivou([alvo.id], [qx, qy]); setTimeout(() => { if (Store.S.current === cena) { Bombas.rebateu(g, e.x, e.y); marcas([['cratera', e.x, e.y, r * c * 0.8]], 'A bola estoura atrás'); leva(nome, quem.id, 2 + g.n, K().noCirculo(Store.scene(), e.x, e.y, r * c, [quem.id, alvo.id]), null, undefined, { org: [e.x, e.y] }); } }, 760);
  }
  const decideNoAr = id => { const g = gp(); if (!g || g.k !== 'alto' || id === g.b) return noAr(id); Previa.pede({ nome: 'Acerto no ar', de: id, ids: [g.b], cancela: () => {}, ok: r => { if (r.fora.length) toast(`${tokName(T(g.b))} desviou no ar.`); else noAr(id); } }); };
  function noAr(id) {      // alguém pula e acerta o alvo no ar
    const g = gp(), t = T(id); if (!g || g.k !== 'alto' || !t || t.id === g.b || !isGM()) return; const b = T(g.b), [x0, y0] = cen(t), [x, y] = junto(t, b), [bx, by] = cen(b), cena = Store.S.current;
    Store.tx('Acertar no ar', () => anda(t, x, y, vo(x0, y0, 'pula', 700))); manda({ g: 'alto', a: t.id, b: b.id, c: g.c2, n: 1, ms: 900, pts: [[bx, by]], bat: [[350, 'treme']] });
    setTimeout(() => { const k = gp(); if (Store.S.current === cena && k && k.id === g.id) { poe('Acertou no ar', Object.assign({}, k, { n: k.n + 1 })); leva('Acerto no ar', t.id, 2, [b], { [b.id]: `${k.n + 1}º acerto, continua no ar` }, '', { jv: 1 }); } }, 360);
  }
  function derruba(manso) {
    const g = gp(); if (!g || g.k !== 'alto' || !isGM()) return; const b = T(g.b), [x, y] = cen(b), c = Store.scene().cell, cena = Store.S.current, r = c * Math.max(1, (b.size || 1)) * (0.9 + g.n * 0.25);
    Store.tx(manso ? 'Pousou em pé' : 'Derrubar', () => { Store.scn(semGp()); Store.upd('tokens', b.id, { vo: vo(x, y, 'cai', manso ? 700 : 320) }); }); if (manso) return;
    manda({ g: 'impacto', a: g.a, b: b.id, c: g.c, r: 1.6 + g.n * 0.3, ms: 1300, n: 1, pts: [[x, y]], bat: [[320, 'treme'], [520, 'treme']] });
    setTimeout(() => { if (Store.S.current === cena) { marcas([['cratera', x, y, Math.min(r, c * 3)]], 'A queda abre uma cratera'); leva(g.nm || 'Lançar para o alto', g.a, 2, [b], { [b.id]: g.n ? `acertado ${g.n} ${g.n === 1 ? 'vez' : 'vezes'} no ar` : '' }); } }, 340);
  }
  function rolar() {
    const g = gp(); if (!g) return; const id = g.id; if (g.k === 'choque') return Ataque.disputar(T(g.a), T(g.b), { nome: g.nm || 'Choque de poderes', aoFim: r => { const k = gp(); if (k && k.id === id) avanca(r.venceu ? 1 : -1); } });
    if (g.k === 'rebate') { const alvo = T(g.lado === 'b' ? g.b : g.a), quem = T(g.lado === 'b' ? g.a : g.b); return Ataque.disputar(alvo, quem, { nome: 'Rebater', aoFim: r => { const k = gp(); if (k && k.id === id && k.n === g.n) rebate(r.venceu ? 'volta' : 'pega'); } }); }
  }
  function encerrar(quieto) { if (!isGM() || !gp()) return; Store.tx('Encerrar o golpe', () => Store.scn(semGp())); if (!quieto) toast('O golpe acabou sem ninguém levar.', { action: 'Desfazer', run: Tools.undo }); }

  /* o painel, embaixo do mapa: todos veem o placar; só o mestre tem os botões */
  let pnl = null, assina = '', mini = false;      // mini: encolhido num botão (lote 466)
  let sel = '', vistos = new Set();      // (lote 467) com vários golpes: de qual são os botões
  function painel(ja) {
    if (ja) assina = '';
    const sc = Store.scene(), todos = gps(sc); { const nv = todos.filter(q => !vistos.has(q.id)); vistos = new Set(todos.map(q => q.id)); if (nv.length) sel = nv[nv.length - 1].id; } const g = todos.find(q => q.id === sel) || todos[todos.length - 1] || null, gm = isGM(), cs = gm && sc ? sc.tokens.filter(t => t.carga).slice(0, 4) : [], s = JSON.stringify([gm, g, todos.map(q => [q.id, q.k, tokName(T(q.a))]), g && tokName(T(g.a)), g && T(g.b) && tokName(T(g.b)), g && g.k === 'alto' && gm && sc.tokens.filter(t => !t.prop).map(t => [t.id, tokName(t), t.x, t.y, t.conds.includes('caido')]), cs.map(t => [t.id, tokName(t), t.carga]), mais.estado(sc)]);
    if (s === assina && (!pnl || pnl.isConnected)) return; assina = s; if (pnl) { pnl.remove(); pnl = null; document.body.classList.remove('ge-aberto'); }
    const bt = (id, t, run, k) => h('button', { type: 'button', class: 'ge-b' + (k ? ' ' + k : ''), id, text: t, onclick: () => (g ? Previa.com(g.id, run) : run()) }), linhas = [];
    if (todos.length > 1) linhas.push(h('div', { class: 'ge-bs ge-quais', role: 'group', 'aria-label': 'Golpes no mapa' }, gm ? h('button', { type: 'button', class: 'ge-b fraco', id: 'ge-todos', text: 'Parar todos', onclick: () => Store.tx('Parar todos os golpes', () => { for (const q of gps()) if (q.k === 'correntes' && q.p && T(q.b)) Store.upd('tokens', q.b, { conds: T(q.b).conds.filter(z => z !== 'preso') }); Store.scn({ gps: null }); }) }) : null, todos.map(q => h('button', { type: 'button', class: 'emp-p' + (q === g ? ' on' : ''), 'data-gq': q.id, 'aria-pressed': q === g ? 'true' : 'false', style: { '--gq': q.c }, text: `${NOMEK[q.k] || q.nm} · ${tokName(T(q.a))}`, onclick: () => { sel = q.id; if (gm) Render.centerOn(...cen(T(q.a))); painel(true); } }))));
    if (g) {
      const A = tokName(T(g.a)), B = T(g.b) ? tokName(T(g.b)) : '';
      if (g.k === 'choque') linhas.push(h('div', { class: 'ge-tit' }, h('b', { text: g.nm || 'Choque de poderes' })), h('div', { class: 'ge-placar' }, h('span', { style: { color: g.c }, text: A }), h('span', { class: 'ge-pip', role: 'img', 'aria-label': `Vantagem: ${g.p > 0 ? A : g.p < 0 ? B : 'ninguém'}` }, [-2, -1, 0, 1, 2].map(i => h('i', { class: i === -g.p ? 'on' : '' }))), h('span', { style: { color: g.c2 }, text: B })),
        gm ? h('div', { class: 'ge-bs' }, bt('ge-a', `${A} empurra`, () => avanca(1)), bt('ge-rola', 'Rolar a disputa', rolar, 'prim'), bt('ge-b', `${B} empurra`, () => avanca(-1)), bt('ge-fim', 'Parar', () => encerrar(), 'fraco')) : null);
      if (g.k === 'rebate') { const quem = g.lado === 'b' ? B : A; linhas.push(h('div', { class: 'ge-tit' }, h('b', { text: `A ${g.bm ? 'bomba' : 'bola'} vai em ${quem}` }), h('span', { text: g.n ? `Rebatida ${g.n}×` : 'Primeiro golpe' })), gm ? h('div', { class: 'ge-bs' }, bt('ge-rola', 'Rolar a disputa', rolar, 'prim'), bt('ge-volta', 'Rebateu', () => rebate('volta')), bt('ge-pega', 'Acertou', () => rebate('pega')), bt('ge-desvia', 'Desviou', () => rebate('desvia')), bt('ge-fim', 'Parar', () => encerrar(), 'fraco')) : null); }
      if (g.k === 'alto') linhas.push(h('div', { class: 'ge-tit' }, h('b', { text: `${B} está no ar` }), h('span', { text: g.n ? `Acertado ${g.n}×` : '' })), gm ? h('div', { class: 'ge-bs' }, bt('ge-cai', 'Derrubar', () => derruba(false), 'prim'), bt('ge-pousa', 'Pousou em pé', () => derruba(true), 'fraco')) : null);
    }
    // (lote 459) quem pula: um botão com o nome de cada um que está por perto (os dos jogadores primeiro)
    if (g && g.k === 'alto' && gm) { const [x, y] = cen(T(g.b)), l = sc.tokens.filter(t => !t.prop && !t.clone && t.id !== g.b && !t.conds.includes('caido')).map(t => ({ t, d: Math.hypot(cen(t)[0] - x, cen(t)[1] - y) - (t.owner ? 1e5 : 0) - (t.id === g.a ? 2e5 : 0) })).sort((p, q) => p.d - q.d).slice(0, 5); linhas.splice(linhas.length - 1, 0, h('div', { class: 'ge-bs', id: 'ge-pula' }, h('span', { class: 'ge-rot', text: 'Quem pula e acerta?' }), l.map(({ t }) => bt('', tokName(t), () => decideNoAr(t.id))), bt('ge-ar', 'Outro…', () => comecar({ g: 'noar', passos: ['a'] }), 'fraco'))); }
    for (const t of cs) linhas.push(h('div', { class: 'ge-carga', 'data-t': t.id }, h('b', { text: `${tokName(t)} carrega` }), h('span', { class: 'ge-pip', role: 'img', 'aria-label': `Carga ${t.carga.n} de ${MAX}`, style: { '--ge': t.carga.c } }, [1, 2, 3, 4, 5].map(i => h('i', { class: i <= t.carga.n ? 'on' : '' }))),
      bt('', 'Soltar…', () => comecar({ g: 'soltar', a: t.id, passos: ['p'], c: t.carga.c }), 'prim'), bt('', '+1', () => carregar(t.id, 1)), bt('', 'Perder', () => perder(t.id), 'fraco')));
    linhas.push(...Previa.com(g ? g.id : '', () => mais.linhas(bt, gm))); if (!linhas.length) return;
    if (mini) { const nm = linhas.map(l => l && l.querySelector && l.querySelector('b')).filter(Boolean).map(b => b.textContent); pnl = h('button', { type: 'button', class: 'ge-mini', id: 'gePainel', 'aria-expanded': 'false', title: 'Abrir', onclick: () => { mini = false; assina = ''; painel(); } }, h('b', { text: nm[0] || 'Golpe no mapa' }), nm.length > 1 ? h('span', { text: `e mais ${nm.length - 1}` }) : null, h('span', { 'aria-hidden': 'true', text: '▴' })); }
    else pnl = h('div', { class: 'ge-painel na-dock', id: 'gePainel' }, h('div', { class: 'ge-lins' }, linhas), !gm ? null : h('button', { type: 'button', class: 'ge-b fraco ge-min', id: 'ge-min', title: 'Encolher', 'aria-label': 'Encolher este aviso', text: '▾', onclick: () => { mini = true; assina = ''; painel(); } }));
    Avisos.embaixo(pnl); document.body.classList.add('ge-aberto');
  }

  const kitG = { T, cen, raio, manda, poe, leva, anda, vo, joga, pousa, marcas, junto, toast, comecar: o => comecar(o), gp, gps, semGp, comGp, encerrar, CIN, paredes, pecas, tomba, op, limpaGp }, mais = GolpeMais(kitG);      // (lote 455) a segunda leva
  /* (lote 460) a terceira: os golpes que mexem com a cena inteira */
  const cenaG = GolpeCena(Object.assign(kitG, { poeDom: mais.poeDom, telaDominio: mais.telaDominio })); { const l0 = mais.linhas, e0 = mais.estado; Object.assign(mais.fazer, cenaG.fazer); Object.assign(mais.cliques, cenaG.cliques); mais.linhas = (bt, gm) => (Store.scene() ? cenaG.linhas(bt, gm) : []).concat(l0(bt, gm)); mais.estado = sc => (sc ? [e0(sc), cenaG.estado(sc)] : null); }

  /* ---------------- a mira ---------------- */
  let mira = null;      // { g, passos: ['a', 'b', 'p'…], a, b, al, x, y, p (o mouse), … }
  const ativa = () => !!mira, tiraDica = () => { Passos.tira('gesp'); for (const x of document.querySelectorAll('.toast[data-k="gesp"]')) x.remove(); };
  // (lote 463) o passo a passo na tela
  const PN = { a: 'Quem faz', b: 'O alvo', al: 'Quem ajuda', q: 'De onde vem', p: { regiao: 'O outro canto', atravessar: 'Até onde voa', investida: 'Até onde corre', arrastar: 'Até onde arrasta', corte: 'Onde para', blaster: 'Até onde vai', divide: 'Para onde vai', soco: 'Até onde chega', mao: 'Até onde varre', punho: 'O lugar ou a pessoa', jogapunho: 'Para onde' } };
  const dizK = k => (mira.g === 'noar' ? 'Clique em quem pula e acerta o alvo no ar.' : k === 'p' ? DICA.p[mira.g] : (DICA[mira.g] || {})[k] || DICA[k]);
  function aviso() {
    const m = mira, i = m.todos.length - m.passos.length; Passos.mostra('gesp', { tit: m.hab ? m.nm : (DE[m.g] || [0, NOME[m.g] || ''])[1], i, passos: m.todos.map(k => ({ n: k === 'p' ? PN.p[m.g] || 'Onde' : k === 'q' && m.g === 'regiao' ? 'Um canto' : PN[k], d: dizK(k), ok: k === 'q' ? (m.q === 'a' && T(m.a) ? 'Sai de ' + tokName(T(m.a)) : m.q ? 'Começo marcado' : '') : k !== 'p' && T(m[k]) ? tokName(T(m[k])) : '' })),
      // (lote 463) o corte: de onde vem (de quem faz, ou de um ponto) e até onde vai
      botoes: m.passos[0] === 'q' && m.g !== 'regiao' ? [{ t: 'Sai de ' + tokName(T(m.a)), run: () => passou('q', 'a') }] : m.passos[0] === 'p' && m.g === 'ceu' ? [[1, 'Os jogadores veem a sombra'], [0, 'Surpresa: só eu vejo']].map(([v, t]) => ({ t, on: (m.mj === 0 ? 0 : 1) === v, run: () => { m.mj = v; aviso(); Render.request(); } })) : m.passos[0] === 'p' && m.g === 'divide' ? [['1', 'Até o fim do mapa'], ['0', 'Até onde eu clicar']].map(([v, t]) => ({ t, on: !!m.fim === (v === '1'), run: () => { m.fim = v === '1'; aviso(); Render.request(); } })) : [],
      volta: m.feitos.length ? () => { const k = m.feitos.pop(); m.passos.unshift(k); if (k === 'p') m.x = m.y = null; else m[k] = null; if (k === 'q') m.x0 = m.y0 = null; aviso(); Render.request(); } : null, cancela: cancelar });
  }
  function comecar(o) { if (Arremesso.ativa()) Arremesso.cancelar(); if (EfeitosMestre.ativa()) EfeitosMestre.cancelar(); mira = Object.assign({ p: null, foco: Previa.emFoco() }, o, { passos: (o.passos || DE[o.g][4]).filter(k => k === 'p' || k === 'q' || !o[k]) }); if (App.mouse && App.mouse.inside) mira.p = { x: App.mouse.x, y: App.mouse.y }; mira.feitos = []; { const l = (o.passos || DE[o.g][4]).slice(); mira.todos = l.filter(k => !mira.passos.includes(k)).concat(mira.passos); } if (!mira.passos.length) return vai(); aviso(); Render.request(); }
  function cancelar() { if (!mira) return false; mira = null; tiraDica(); Render.request(); return true; }
  function vai() { return Previa.com(mira.foco, vai0); }
  function vai0() { const m = mira; mira = null; tiraDica(); Render.request(); if (m.g === 'noar') return decideNoAr(m.a); if (mais.cliques[m.g]) return mais.cliques[m.g](m);
    if (m.g === 'lamina') { const g = gp(), n = g && g.k === 'laminas' ? g.n - 1 : 0; if (isGM()) mais.decideLamina(m.x, m.y); else if (Nuvem.pedirArr) Nuvem.pedirArr({ t: 'gol', g: 'lamina', de: m.a, x: Math.round(m.x), y: Math.round(m.y) }); if (n > 0) comecar({ g: 'lamina', a: m.a, passos: ['p'], c: m.c }); return; }
    if (m.hab && m.fazer) m.fazer(); if (isGM()) decide(m); else pedir(m); }
  // (lote 461) a habilidade ligada a um golpe (sp.ge): os cliques de sempre, e só então gasta a barra
  const daHab = (de, h, sp) => ({ g: sp.ge.g, a: de, nm: String(h.nome || '').slice(0, 40), c: HEX.test(sp.ge.c || '') ? sp.ge.c : (HabAcao.extrasHab(h).cor || '#5ab8ff'), cin: !!sp.ge.cin, r: sp.ge.r || 3, n: sp.ge.n || 5, bm: sp.ge.bm || '', dom: sp.ge.dom || null, hab: h, sp });
  function daFicha(t, h, sp, gasta) { if (!DE[sp.ge.g] || SO_MESTRE.has(sp.ge.g)) return false; comecar(Object.assign(daHab(t.id, h, sp), { fazer: gasta })); return true; }
  function passou(k, v) { const m = mira; m[k] = v; m.fim = v === 'a'; m.feitos.push(m.passos.shift()); aviso(); Render.request(); }
  function clique(p) {
    if (!mira) return false; const sc = Store.scene(), k = mira.passos[0]; if (k === 'q') { mira.x0 = p.x; mira.y0 = p.y; const q = T(mira.a), [ax, ay] = q ? cen(q) : [-1e6, 0], eu = q && mira.g !== 'regiao' && Math.hypot(p.x - ax, p.y - ay) <= raio(q); if (eu) mira.x0 = mira.y0 = null; passou('q', eu ? 'a' : 'p'); return true; }
    if (mira.hab && mira.sp.al > 0 && mira.sp.al < 30 && (k === 'p' || k === 'b') && T(mira.a)) { const [ax, ay] = cen(T(mira.a)), q = k === 'b' ? Arremesso.pecaEm(sc, p, 'pessoa') : null; if (Math.hypot(p.x - ax, p.y - ay) > (mira.sp.al + 0.5) * sc.cell + raio(T(mira.a)) + (q ? q.r : 0)) { toast(`Longe demais (até ${mira.sp.al} quadrados).`); return true; } }
    if (k === 'p' && mira.g === 'punho') { const q = Arremesso.pecaEm(sc, p, 'pessoa'); mira.b = q && q.id !== mira.a ? q.id : null; mira.x = p.x; mira.y = p.y; }
    else if (k === 'p' && mira.x0 != null) { if (Math.hypot(p.x - mira.x0, p.y - mira.y0) < sc.cell * 0.9) { toast('Clique um pouco mais longe.'); return true; } mira.x = p.x; mira.y = p.y; }
    else if (k === 'p') { const o = T(mira.b || mira.a); if (o && Math.hypot(p.x - cen(o)[0], p.y - cen(o)[1]) < sc.cell * 0.9) { toast('Clique um pouco mais longe.'); return true; } mira.x = p.x; mira.y = p.y; }
    else {
      const q = Arremesso.pecaEm(sc, p, 'pessoa'); if (!q) { toast('Clique num personagem.'); return true; }
      if (mira.g === 'noar' && gp() && q.id === gp().b) { q.id = gp().a; }      // (lote 459) clicou em quem está no ar: quem lançou é que pula
      if ([mira.a, mira.b, mira.al].includes(q.id) || (mira.g === 'noar' && gp() && gp().b === q.id)) { toast('Escolha outra pessoa.'); return true; } if (k === 'a' && !isGM() && !ownsTok(T(q.id))) { toast('Escolha o seu personagem.'); return true; }
      { const m = mira; if (k === 'b' && !m.forca && Espiritual.segura(T(m.a), T(q.id), () => { if (mira === m) { m.forca = true; clique(p); } })) return true; }      // (lote 480)
      mira[k] = q.id;
    }
    mira.feitos.push(mira.passos.shift()); if (mira.passos.length) { aviso(); Render.request(); } else vai(); return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  function desenharMira(ctx, px, sc) {
    if (!mira) return; { const k = mira.passos[0]; if (k !== 'p' && k !== 'q') for (const q of Passos.naTela(Passos.pessoas(sc, [mira.a, mira.b, mira.al], k === 'a' && !isGM() ? ownsTok : null), mira.p)) Passos.canto(ctx, px, q.x, q.y, q.r, null, 2); for (const id of [mira.a, mira.al, mira.b]) { const t = T(id); if (t) Passos.canto(ctx, px, ...cen(t), raio(t), Passos.VERDE, 4); } }
    if (!mira.p) return; const m = mira, p = m.p, c = sc.cell; ctx.save(); ctx.lineWidth = 2.5 * px; ctx.setLineDash([7 * px, 5 * px]); ctx.strokeStyle = m.c || '#ffcf6a'; ctx.fillStyle = 'rgba(255,190,80,0.18)';
    const bola = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }, tk = id => { const t = T(id); if (t) bola(...cen(t), raio(t) + 3 * px); return t; }; const o = [tk(m.a), tk(m.al), tk(m.b)].filter(Boolean).pop(), k = m.passos[0];
    if (m.g === 'regiao' && (k === 'q' || k === 'p')) { const q = mais.caixaDe(k === 'q' ? p.x - 1 : m.x0, k === 'q' ? p.y - 1 : m.y0, p.x, p.y); ctx.fillRect(q.x - q.w * c / 2, q.y - q.h * c / 2, q.w * c, q.h * c); ctx.strokeRect(q.x - q.w * c / 2, q.y - q.h * c / 2, q.w * c, q.h * c); if (k === 'p') Passos.nome(ctx, px, q.x, q.y, `${q.w} por ${q.h} quadrados`); }
    else if (k === 'q') bola(p.x, p.y, c * 0.3);
    else if (m.g === 'divide' && k === 'p' && o) { for (const q of cenaG.linhaDivide(Object.assign({}, m, { x: p.x, y: p.y }), o)) { ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.save(); ctx.setLineDash([]); ctx.lineWidth = c * 1.4; ctx.strokeStyle = 'rgba(255,190,80,0.2)'; ctx.stroke(); ctx.restore(); ctx.stroke(); bola(...q[1], c * 0.3); } if (m.x0 != null) { Passos.canto(ctx, px, m.x0, m.y0, c * 0.3, Passos.VERDE, 4); Passos.nome(ctx, px, m.x0, m.y0 - c * 0.3 - 24 * px, 'Começa aqui', Passos.VERDE); } if (!m.fim) Passos.nome(ctx, px, p.x, p.y + c * 0.3 + 20 * px, 'Termina aqui'); }
    else if (m.g === 'soco' && k === 'p' && o) { const G = cenaG.leque(o, p.x, p.y); ctx.beginPath(); ctx.moveTo(G.x, G.y); ctx.arc(G.x, G.y, G.R, G.an - G.A, G.an + G.A); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const t of cenaG.noLeque(o, G)) bola(...cen(t), raio(t) + 3 * px); Empurrao.rotulo(ctx, px, sc, G.x, G.y, G.x + Math.cos(G.an) * G.R, G.y + Math.sin(G.an) * G.R); }
    else if (k === 'p' && o) { const [x, y] = cen(o), f = m.g === 'arrastar' || m.g === 'corte' ? K().atePara(sc, x, y, p.x, p.y) : p; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(f.x, f.y); ctx.stroke(); if (/^(atravessar|arrastar|jogapunho|investida)$/.test(m.g)) Empurrao.rotulo(ctx, px, sc, x, y, f.x, f.y); if (m.g === 'atravessar' || m.g === 'investida') for (const u of paredes(sc, x, y, p.x, p.y).slice(0, MAX)) bola(x + (p.x - x) * u, y + (p.y - y) * u, c * 0.3); bola(f.x, f.y, m.g === 'soltar' ? (0.8 + (T(m.a).carga || { n: 1 }).n * 0.45) * c : m.g === 'esfera' ? (clamp(m.r || 3, 2, 6) + 1) * c : m.g === 'ceu' || m.g === 'uniao' ? (m.r || 3) * c : m.g === 'runas' ? ((m.r || 3) + 4) * c : m.g === 'marionete' ? c * 1.7 : m.g === 'pilar' ? c * 0.9 : m.g === 'soltapetalas' && T(m.a).pet ? (1.2 + T(m.a).pet.n * 0.35) * c : m.g === 'punho' ? (m.r || 3) * 0.8 * c : m.g === 'lamina' ? c * 0.3 : raio(o)); }
    else { const q = Arremesso.pecaEm(sc, p, 'pessoa'); if (q) { bola(q.x, q.y, q.r + 3 * px); Passos.nome(ctx, px, q.x, q.y - q.r - 22 * px, q.nome); } else bola(p.x, p.y, c * 0.25); if (o) { const [x, y] = cen(o); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(p.x, p.y); ctx.stroke(); } }
    ctx.restore();
  }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape' && !UI.modalOpen()) { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  /* ---------------- o pedido do jogador ---------------- */
  function pedir(m) {
    const N = v => (num(v) ? Math.round(v) : null), ok = Nuvem.pedirArr && Nuvem.pedirArr({ t: 'gol', g: m.g, de: m.a, b: m.b || '', al: m.al || '', x: N(m.x), y: N(m.y), x0: N(m.x0), y0: N(m.y0), fim: m.fim == null ? null : m.fim ? 1 : 0, nm: String(m.nm || '').slice(0, 40), c: m.c, cin: m.cin ? 1 : 0, r: m.r || 3, n: m.n || 5, el: m.el || '', bm: m.bm || '', hab: m.hab ? { id: m.hab.id, grau: m.hab.grau || 1 } : null, fx: m.hab && m.hab.faixa ? m.hab.faixa : undefined });
    toast(ok ? 'O pedido foi para o mestre.' : 'A mesa precisa estar no ar para pedir ao mestre.');
  }
  function campoGasto(t, g) {
    const bs = ((t && t.bars) || []).filter(b => b.on && b.n).slice(0, 5); if (!bs.length) return null; const n = h('input', { type: 'number', class: 'in num', id: 'ge-q', min: 1, max: 9999, value: g.q, 'aria-label': 'Quanto gasta', oninput: e => { g.q = Math.max(0, Math.round(Number(e.target.value) || 0)); } }), cx = h('div', { class: 'ge-gasto' });
    const pinta = () => cx.replaceChildren(UI.kit.seg('ge-bar', g.bar, [['', 'Nada']].concat(bs.map(b => [b.n, b.n])), v => { g.bar = v; pinta(); }), g.bar ? n : ''); pinta(); return UI.kit.field('Gasta', cx, 'stack');
  }
  function pedidoDe(quem, o, sc) {
    if (cenaG.direto.has(o.g)) { const t = sc.tokens.find(z => z.id === o.de); if (t && (t.owner === quem || t.owner === '*') && num(o.x) && num(o.y)) cenaG.decideDispara(o.g, t.id, o.x, o.y); return true; }
    if (o.g === 'lamina') { const g = gps(sc).find(q => q.k === 'laminas' && q.a === o.de), t = g && T(g.a); if (t && (t.owner === quem || t.owner === '*') && num(o.x) && num(o.y)) Previa.com(g.id, () => mais.decideLamina(o.x, o.y)); return true; }      // (o golpe já foi aceito: cada lâmina vai direto)
    const de = sc.tokens.find(t => t.id === o.de), L = DE[o.g]; if (SO_MESTRE.has(o.g) || (o.g === 'golpefinal' && !(de && de.sus))) return false; if (!de || !L || !(de.owner === quem || de.owner === '*')) return false;
    const ve = id => { const t = sc.tokens.find(x => x.id === id); return t && !t.hidden && !t.prop ? t : null; }, pl = { g: o.g, a: de.id, nm: String(o.nm || '').slice(0, 40), c: HEX.test(o.c || '') ? o.c : '#5ab8ff', cin: !!o.cin, el: ELEMENTOS[o.el] ? o.el : '', bm: Explosoes.tem(o.bm) ? o.bm : '', n: clamp(Math.round(Number(o.n) || 5), 1, 12), r: clamp(Number(o.r) || 3, 2, 5), gasta: { bar: '', q: 1 } };
    if (o.g === 'alma' && Mundo.par(de)) { Mundo.alma(de.id); return true; }
    if (o.g === 'espirito' && Espiritual.voltar(de.id)) return true;      // (lote 478) voltar não precisa do sim do mestre
    let H = null; if (o.hab && typeof o.hab.id === 'string') { H = HabAcao.daFicha(de, o.hab.id, o.hab.grau); if (!H || !H.sp || !H.sp.ge || H.sp.ge.g !== o.g) return false; Object.assign(pl, daHab(de.id, Object.assign({}, H.h, { id: o.hab.id }), H.sp)); }      // (lote 461) o que vale é a ficha
    for (const k of ['b', 'al']) if (L[4].includes(k)) { const t = ve(o[k]); if (!t || t.id === de.id) return false; pl[k] = t.id; }
    if (L[4].includes('p')) { if (!num(o.x) || !num(o.y)) return false; pl.x = o.x; pl.y = o.y; if (num(o.x0) && num(o.y0)) { pl.x0 = o.x0; pl.y0 = o.y0; } if (o.fim === 0 || o.fim === 1) pl.fim = !!o.fim; }
    if (o.g === 'punho' && o.b) { const t = ve(o.b); if (t && t.id !== de.id) pl.b = t.id; }
    const [ax, ay] = tokC(de, sc), alvo = pl.b ? T(pl.b) : null, [x, y] = num(pl.x) ? [pl.x, pl.y] : alvo ? tokC(alvo, sc) : [ax, ay];
    HabAcao.pedidoGrande({ de: de.id, hab: { nome: pl.nm || L[1], texto: H && H.h.desc ? String(H.h.desc).split('\n')[0] : (pl.nm ? L[1] + '. ' : '') + L[2], cor: pl.c }, alvos: [pl.al, pl.b].filter(Boolean), sp: {}, soTexto: true, extra: H ? null : campoGasto(de, pl.gasta), ver: [ax, ay, x, y], aoAceitar: () => decide(pl), fx: H ? HabAcao.faixaDe(o) || undefined : undefined }, quem);
    return true;
  }

  /* ---------------- a tela (Shift+S) ---------------- */
  function abrir(deId) {
    if (!pode()) { toast('A mesa precisa estar no ar.'); return; } cancelar(); const gm = isGM(), U = UI.kit, meu = t => !t.prop && (gm || ownsTok(t)), sel = selOf('tokens').filter(meu), de = deId ? T(deId) : sel.length === 1 ? sel[0] : gm ? null : Store.scene().tokens.find(meu) || null, corpo = h('div', { class: 'arr-tela ge-tela' });
    if (!gm && !de) { toast('Você precisa de um token seu nesta cena.'); return; } const gasta = { bar: '', q: 1 };
    const dupla = gm && sel.length === 2 ? sel : [], escolhe = g => { const d2 = dupla.length === 2 && Conjunto.ids.includes(g); UI.closeModal(); comecar({ g, a: d2 ? dupla[0].id : de ? de.id : null, al: d2 ? dupla[1].id : null, nm: op.nm.trim(), c: op.c, cin: op.cin, r: op.r, n: op.n, bm: op.bm, el: /^(blaster|choque|segurar|uniao)$/.test(g) ? op.el : '', gasta: gm && de ? gasta : null }); };
    const pinta = () => corpo.replaceChildren(...[
      h('p', { class: 'cm-ajuda', text: (de ? `Quem faz: ${tokName(de)}. ` : 'Quem faz: você clica no mapa. ') + (gm ? 'Escolha o golpe e siga os cliques.' : 'Escolha, clique no mapa e o mestre decide.') }),
      h('div', { class: 'ge-abas', role: 'tablist' }, ['Duelos', 'Pancadas', 'Energia', 'Poder', 'Bombas', 'Cena'].concat(gm ? [Conjunto.ABA] : []).map(x => h('button', { type: 'button', role: 'tab', class: 'ge-aba' + (op.aba === x ? ' on' : ''), 'aria-selected': op.aba === x ? 'true' : 'false', 'data-aba': x, text: x, onclick: () => { op.aba = x; pinta(); } }))),
      ...(gm && op.aba === Conjunto.ABA ? [dupla.length === 2 ? h('p', { class: 'cm-ajuda', id: 'cj2-dupla', text: `A dupla: ${dupla.map(tokName).join(' e ')}.` }) : '', ...Conjunto.cartas(escolhe)] : [h('div', { class: 'arr-modos' }, LISTA.filter(l => l[5] === op.aba && (gm || !SO_MESTRE.has(l[0]))).map(([k, n, d, ic]) => h('button', { type: 'button', class: 'cm-card arr-m', 'data-ge': k, onclick: () => escolhe(k) }, h('span', { class: 'cm-ic', 'aria-hidden': 'true', text: ic }), h('b', { text: n }), h('small', { text: d }))))]),
      h('div', { class: 'ge-ops' },
        U.field('Nome do golpe (se quiser)', h('input', { type: 'text', class: 'in', id: 'ge-nm', maxlength: 40, value: op.nm, placeholder: 'Ex.: Punho do Dragão', oninput: e => { op.nm = e.target.value; } }), 'stack'),
        op.aba === Conjunto.ABA ? null : U.field('Mostrar o retrato antes', U.seg('ge-cin', op.cin ? 's' : 'n', [['n', 'Não'], ['s', 'Sim']], v => { op.cin = v === 's'; pinta(); }), 'stack'),
        U.field('Cor', h('div', { class: 'ge-cores', role: 'group', 'aria-label': 'Cor' }, CORES.map(([c, n]) => h('button', { type: 'button', class: 'ge-cor' + (c === op.c ? ' on' : ''), title: n, 'aria-label': n, 'aria-pressed': c === op.c ? 'true' : 'false', style: { background: c }, onclick: () => { op.c = c; pinta(); } })), h('label', { class: 'ge-cor ge-outra' + (CORES.some(q => q[0] === op.c) ? '' : ' on'), title: 'Outra cor', style: CORES.some(q => q[0] === op.c) ? {} : { background: op.c } }, h('input', { type: 'color', id: 'ge-cor-livre', value: op.c, 'aria-label': 'Outra cor', onchange: e => { op.c = e.target.value; pinta(); } }))), 'stack'),
        U.field('Tamanho (área e grossura do raio)', U.seg('ge-r', String(op.r), [['2', 'Pequena'], ['3', 'Média'], ['5', 'Grande']], v => { op.r = Number(v); pinta(); }), 'stack'),
        op.aba === 'Bombas' ? U.field('Qual explosão', h('select', { class: 'in', id: 'ge-bm', onchange: e => { op.bm = e.target.value; } }, Explosoes.ids.map(id => h('option', { value: id, selected: op.bm === id }, Explosoes.L[id][0]))), 'stack') : null,
        op.aba === 'Energia' || op.aba === 'Duelos' ? U.field('Elemento do raio (blaster, choque e combinar)', h('select', { class: 'in', id: 'ge-el', onchange: e => { op.el = e.target.value; if (op.el) op.c = ELEMENTOS[op.el][1]; pinta(); } }, [['', ['Sem elemento']]].concat(Object.entries(ELEMENTOS)).map(([id, e]) => h('option', { value: id, selected: op.el === id }, e[0]))), 'stack') : null,
        op.aba === 'Energia' ? U.field('Quantas esferas (cerco e órbita)', U.seg('ge-n', String(op.n), [['3', '3'], ['5', '5'], ['8', '8'], ['12', '12']], v => { op.n = Number(v); pinta(); }), 'stack') : null,
        gm && de ? campoGasto(de, gasta) : null),
    ].filter(Boolean));
    pinta(); UI.modal({ title: 'Golpes especiais', wide: true, cls: 'arr-modal ge-modal', body: corpo, actions: [{ label: 'Fechar' }] }); const b1 = corpo.querySelector('[data-ge]'); if (b1) setTimeout(() => { try { b1.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }, 60);
  }
  return { leva, kit: kitG, toca: s => tocar(Object.assign({ ms: 900 }, s)), manda, mais, cena: cenaG, LISTA, CORES, CIN, op, abrir, fazer, decide, quemPega, comecar, daFicha, habs, ativa, cancelar, clique, mover, desenharMira, pedidoDe, chegou, ativo, cenas, gp, gps, limpaGp, limpaGps, limpaCarga, avanca, rebate, noAr, derruba, rolar, encerrar, carregar, perder, painel, T, raio };
})();
