/* ---------------------------------------------------------------
   10gce. AS RUAS (lote 558) — uma cena de rua com um traçado de verdade.
   1. o padrão: uma linha de texto com as ruas, os becos, o largo, o canal, o desnível, a passagem coberta e o que marca o lugar
      (tudo em porcentagem do mapa: o mesmo padrão serve nos três tamanhos);
   2. a semente entorta as medidas, espelha e vira o padrão (as ruas continuam ligadas); o que tem degrau não vira de lado;
   3. as casas: em volta das ruas, cada uma encostada na vizinha e com a porta para a rua dela, com uma planta da biblioteca de interiores
      (10g-plantas), de tamanho e riqueza conforme o bairro; o que sobra vira quintal ou viela;
   4. o chão, as pontes, as escadas, os arcos, os objetos: tudo em pixel, no mesmo plano dos fortes (10gca).
   A Furtividade ("Casas e ruas") usa o mesmo traçado, com a casa do alvo e os guardas nas ruas dele (gerarRuas, no 10gc).
   Os comandos do padrão: a, r, l, b, v = avenida, rua, travessa, beco, viela: os pontos · q x,y,w,h = o largo (o centro e o tamanho) ·
   g = o jardim · f = o largo de lados tortos (os pontos) · c, R = o canal e o rio · i x,y,w,h = o canal em volta de uma ilha · n y… = cada linha
   de degrau (o que está acima dela é mais alto) · m x… = o mesmo, de lado · k x,y,L = a passagem coberta · K = o túnel · A x,y = o arco ·
   o x,y,id = o que marca o lugar · h x,y,w,h,lado,tipo = um prédio certo (w e h em quadrados) · t x,y,w,h = a cobertura do mercado · s x,y,w,h = a feira
   --------------------------------------------------------------- */
const Ruas = (() => {
  const TK = Fortes.kit, r2 = v => Math.round(v * 100) / 100, TAU2 = Math.PI * 2;
  const GRUPOS_R = [['cruz', 'Encruzilhadas'], ['te', 'Ruas em T e em Y'], ['curva', 'Curvas e esquinas'], ['beco', 'Becos e ruelas'], ['largo', 'Largos e mercados'], ['patio', 'Pátios internos'], ['altura', 'Ladeiras e escadarias'], ['agua', 'Canais e rio'], ['coberta', 'Arcos e passagens']];
  const PADROES = [], P = (id, g, n, tx, d, dp) => PADROES.push({ id, g, n, tx, d, dp });      // (dp: o desenho do mapa pequeno, quando o outro não cabe)
  /* ---- encruzilhadas ---- */
  P('cruz', 'cruz', 'Encruzilhada', 'Duas ruas que se cruzam', 'r 0,50 100,50; r 50,0 50,100; o 50,50,poco');
  P('torta', 'cruz', 'Encruzilhada torta', 'As travessas não se encaram: quem vem de uma não vê a outra', 'r 0,50 100,50; r 32,0 32,50; r 68,50 68,100');
  P('cruzlargo', 'cruz', 'Cruzamento com largo', 'As ruas se abrem num largo com a fonte', 'r 0,50 100,50; r 50,0 50,100; q 50,50,30,36; o 50,50,fonte');
  P('avenida', 'cruz', 'Avenida e travessas', 'Uma rua larga e duas travessas que passam por ela', 'a 0,50 100,50; l 24,0 24,100; l 76,0 76,100');
  P('grade', 'cruz', 'Quarteirões', 'Quatro ruas em grade, com um quarteirão no meio', 'l 0,24 100,24; l 0,76 100,76; l 26,0 26,100; l 74,0 74,100');
  P('xis', 'cruz', 'Em xis', 'Duas ruas de viés que se cruzam', 'r 0,6 100,94; r 0,94 100,6; o 50,50,estatua');
  P('cinco', 'cruz', 'Cinco pontas', 'Cinco ruas saem do mesmo ponto', 'r 50,52 0,52; r 50,52 100,22; r 50,52 26,0; r 50,52 82,100; l 50,52 34,100; q 50,52,20,24; o 50,52,obelisco');
  P('aga', 'cruz', 'Em H', 'Duas ruas iguais e uma que liga as duas', 'r 24,0 24,100; r 76,0 76,100; l 24,50 76,50');
  /* ---- T e Y ---- */
  P('te', 'te', 'Rua em T', 'Uma rua termina na outra', 'r 0,34 100,34; r 50,34 50,100');
  P('teigreja', 'te', 'T com o templo no fundo', 'A rua de baixo termina na porta do templo', 'r 0,48 100,48; a 50,48 50,100; h 50,22,10,10,s,templo');
  P('doistes', 'te', 'Dois T', 'Duas travessas descem da mesma rua', 'r 0,28 100,28; l 28,28 28,100; l 72,28 72,100');
  P('telargo', 'te', 'T com largo', 'O encontro das ruas alarga num largo pequeno', 'r 0,36 100,36; r 50,36 50,100; q 50,40,30,30; o 50,40,poco');
  P('ypsilon', 'te', 'Rua em Y', 'Uma rua se divide em duas', 'r 50,58 50,100; r 50,58 12,0; r 50,58 88,0; o 50,58,estatua');
  P('forquilha', 'te', 'Forquilha', 'A rua se parte e uma casa fica na ponta, no meio das duas', 'r 0,50 26,50; r 26,50 58,18 100,18; r 26,50 58,82 100,82');
  /* ---- curvas ---- */
  P('esquina', 'curva', 'Esquina', 'Uma rua só, que vira', 'r 0,40 58,40 58,100');
  P('ziguezague', 'curva', 'Zigue-zague', 'A rua dobra quatro vezes; nunca se vê o fim', 'r 0,20 34,20 34,56 68,56 68,84 100,84');
  P('baioneta', 'curva', 'Rua quebrada', 'A rua desvia no meio e volta a seguir', 'r 0,32 48,32 48,68 100,68');
  P('serpente', 'curva', 'Rua que serpenteia', 'Uma rua antiga, de curvas largas', 'r 0,30 14,24 28,28 42,44 56,62 72,72 86,68 100,60');
  P('meialua', 'curva', 'Meia-lua', 'Uma rua em arco que sai da rua reta e volta', 'r 0,86 100,86; l 12,86 14,54 28,28 50,18 72,28 86,54 88,86; g 50,60,20,16');
  P('ferradura', 'curva', 'Ferradura', 'A rua dá a volta num quarteirão e sai do mesmo lado', 'r 24,100 24,24 76,24 76,100');
  P('laco', 'curva', 'Laço', 'A rua chega e dá a volta em um quarteirão de casas', 'r 0,84 100,84; l 26,84 26,18 74,18 74,84');
  /* ---- becos ---- */
  P('espinha', 'beco', 'Espinha de peixe', 'Uma rua larga e os becos saindo dos dois lados', 'a 0,50 100,50; b 14,50 14,0; b 40,50 40,0; b 68,50 68,0; b 28,50 28,100; b 56,50 56,100; b 84,50 84,100');
  P('semsaida', 'beco', 'Beco sem saída', 'O beco termina num largo fechado', 'r 0,80 100,80; l 50,80 50,34; q 50,26,24,26; o 50,26,poco');
  P('gemeos', 'beco', 'Dois becos', 'Um beco fechado de cada lado da rua', 'r 0,50 100,50; l 28,50 28,12; l 72,50 72,88; q 28,14,16,18; q 72,86,16,18');
  P('medina', 'beco', 'Becos em árvore', 'Um beco que se divide em outros, todos sem saída', 'r 0,88 100,88; l 50,88 50,44; b 50,60 18,60 18,32; b 50,44 82,44 82,16; b 50,44 44,44 44,14');
  P('labirinto', 'beco', 'Labirinto de becos', 'Becos que se cruzam e se enganam', 'l 0,22 30,22 30,50; b 30,50 0,50; b 30,50 56,50; b 56,0 56,78; l 56,78 100,78; b 30,50 30,100; b 56,28 100,28; b 80,28 80,78');
  P('vielas', 'beco', 'Vielas apertadas', 'Passagens de uma pessoa só entre duas ruas', 'r 0,14 100,14; r 0,86 100,86; v 26,14 26,86; b 50,14 50,86; v 74,14 74,86');
  P('fundos', 'beco', 'Rua e beco dos fundos', 'O beco corre por trás das casas', 'r 0,28 100,28; b 0,72 100,72; b 34,28 34,72; b 70,28 70,72');
  P('atalho', 'beco', 'O atalho', 'Um beco torto liga duas ruas', 'r 0,16 100,16; r 0,84 100,84; b 26,16 26,50 70,50 70,84');
  P('becoele', 'beco', 'Beco em L', 'O beco entra, vira e sai mais adiante na mesma rua', 'r 0,82 100,82; b 24,82 24,28 74,28 74,82');
  P('funil', 'beco', 'Rua que afunila', 'Começa larga e termina num beco', 'a 0,50 34,50; l 34,50 68,50; b 68,50 100,50; b 50,50 50,0; b 72,50 72,100');
  /* ---- largos ---- */
  P('catavento', 'largo', 'Largo cata-vento', 'Uma rua em cada canto: de dentro, o largo parece fechado', 'q 50,50,40,46; r 0,32 34,32; r 66,0 66,32; r 66,68 100,68; r 34,68 34,100; o 50,50,fonte');
  P('mercadofunil', 'largo', 'Mercado em funil', 'A rua se abre num mercado de lados tortos', 'r 0,50 24,50; f 18,44 90,20 90,80 18,56; r 86,28 86,0; r 86,72 86,100; s 64,50,34,30');
  P('largotemplo', 'largo', 'Largo do templo', 'O templo de um lado, o largo na frente', 'q 50,60,46,36; h 50,24,12,10,s,templo; r 0,60 100,60; l 50,70 50,100; o 50,62,estatua');
  P('praca', 'largo', 'Praça com jardim', 'Quatro ruas e o jardim no meio', 'q 50,50,46,56; g 50,50,24,26; r 0,50 28,50; r 72,50 100,50; r 50,0 50,24; r 50,76 50,100; o 50,50,fonte');
  P('ruamercado', 'largo', 'Rua do mercado', 'A rua engorda no meio, com as barracas', 'r 0,50 100,50; q 50,50,56,34; s 50,50,48,20; b 50,60 50,100');
  P('mercadocoberto', 'largo', 'Mercado coberto', 'O telhado sobre as bancas, aberto dos lados', 'q 50,50,52,60; t 50,50,34,30; r 0,28 30,28; r 70,72 100,72; r 50,74 50,100');
  P('doislargos', 'largo', 'Dois largos', 'Um largo grande e um pequeno, ligados por uma passagem', 'q 26,42,32,44; q 78,58,26,36; l 40,50 68,50; k 54,50,6; r 26,60 26,100; r 78,0 78,42; o 26,42,fonte; o 78,58,poco');
  P('ilhacasas', 'largo', 'Casas no meio do largo', 'Um prédio sozinho no centro, com a rua em volta', 'q 50,50,52,62; h 50,50,10,8,s,taverna; r 0,50 28,50; r 72,50 100,50; r 50,80 50,100');
  /* ---- pátios ---- */
  P('patio', 'patio', 'Pátio atrás da passagem', 'Só se entra no pátio por baixo de uma casa', 'r 0,86 100,86; l 50,86 50,50; k 50,68,6; q 50,34,40,36; o 50,34,poco');
  P('cortico', 'patio', 'Cortiço', 'Muitas portas em volta de um pátio só', 'l 0,90 100,90; b 50,90 50,56; q 50,44,42,34; o 46,44,poco; o 58,40,varal; o 40,38,varal');
  P('quadra', 'patio', 'Quadra fechada', 'As casas fecham a quadra; o pátio tem duas entradas', 'l 0,6 100,6; l 0,94 100,94; q 50,50,36,28; b 50,38 50,6; b 50,62 50,94; k 50,22,6; k 50,78,6; g 50,50,16,12');
  P('trespatios', 'patio', 'Pátios em fila', 'Um pátio leva a outro', 'r 0,50 14,50; q 20,50,14,34; b 24,50 46,50; q 50,50,14,34; b 54,50 76,50; q 80,50,14,34; r 84,50 100,50; k 35,50,5; k 65,50,5; o 50,50,poco');
  /* ---- alturas (a parte de cima do mapa é a mais alta) ---- */
  P('escadaria', 'altura', 'Escadaria', 'A escada sobe em lances entre as casas', 'r 0,86 100,86; r 0,12 100,12; r 50,12 50,86; n 31 35 65 69', 'r 0,92 100,92; r 50,0 50,92; n 48 54');
  P('ladeira', 'altura', 'Ladeira', 'Uma rua que sobe, com travessas em cada altura', 'a 50,0 50,100; l 0,28 50,28; l 50,60 100,60; l 0,91 50,91; n 34 66');
  P('duasalturas', 'altura', 'Rua de cima, rua de baixo', 'Duas ruas em alturas diferentes, ligadas por escadas', 'r 0,38 100,38; r 0,87 100,87; l 26,38 26,87; b 74,38 74,87; n 45');
  P('mirante', 'altura', 'Mirante', 'O largo de cima olha para a rua de baixo', 'r 0,86 100,86; q 50,34,48,36; r 0,34 26,34; l 50,44 50,86; n 53; o 40,30,estatua');
  P('terracos', 'altura', 'Terraços', 'Três ruas, uma acima da outra', 'l 0,28 100,28; l 0,61 100,61; l 0,93 100,93; b 24,28 24,61; b 72,61 72,93; n 34 67');
  P('rampalado', 'altura', 'A rua que sobe', 'A rua sobe de um lado ao outro', 'r 0,50 100,50; l 50,0 50,50; l 84,50 84,100; m 34 68');
  P('escadacotovelo', 'altura', 'Escada em cotovelo', 'A escada sobe, vira e sobe de novo', 'r 0,86 100,86; l 32,86 32,46 68,46 68,0; n 53 22');
  /* ---- água ---- */
  P('canal', 'agua', 'Canal com pontes', 'Uma rua de cada lado da água', 'c 0,50 100,50; l 0,36 100,36; l 0,64 100,64; r 50,0 50,100; b 18,36 18,64; b 84,36 84,64');
  P('canalseco', 'agua', 'Casas na água', 'As casas dão direto no canal; só se passa pela ponte', 'c 50,0 50,100; r 0,50 100,50; l 22,0 22,100; l 78,0 78,100');
  P('canalte', 'agua', 'Encontro dos canais', 'Dois canais se juntam e as pontes também', 'c 0,44 100,44; c 58,44 58,100; l 0,30 100,30; l 0,60 48,60 48,100; l 100,60 70,60 70,100; b 28,30 28,60; b 84,30 84,60; b 48,80 70,80');
  P('beirario', 'agua', 'Beira do rio', 'A rua do cais, as casas de frente para a água', 'R 0,94 100,94; a 0,74 100,74; l 26,0 26,74; l 74,0 74,74; o 40,80,caixasContrabando; o 60,80,cordasEnroladas');
  P('pontegrande', 'agua', 'A ponte grande', 'O rio no meio e uma ponte larga', 'R 0,50 100,50; a 50,0 50,100; r 0,20 100,20; r 0,80 100,80');
  P('ilha', 'agua', 'A ilha', 'Um largo cercado de água, com quatro pontes', 'i 50,50,52,58; q 50,50,34,34; r 0,50 100,50; r 50,0 50,100; o 50,50,estatua');
  /* ---- arcos e passagens ---- */
  P('coberta', 'coberta', 'Passagem coberta', 'A travessa passa por baixo das casas', 'r 0,20 100,20; r 0,82 100,82; l 50,20 50,82; k 50,50,8');
  P('arcos', 'coberta', 'Rua dos arcos', 'Arcos de casa a casa, por cima da rua', 'r 0,86 100,86; r 50,0 50,86; A 50,18; A 50,42; A 50,66; b 50,52 100,52');
  P('tunel', 'coberta', 'Túnel entre as casas', 'Um beco comprido e escuro liga duas ruas', 'r 0,14 100,14; r 0,86 100,86; b 50,14 50,86; K 50,50,14; b 22,14 22,48; b 78,86 78,52');
  P('portabairro', 'coberta', 'A porta do bairro', 'O arco grande marca onde o bairro começa', 'a 50,0 50,100; A 50,48; l 0,72 50,72; l 50,24 100,24; q 50,74,22,22');
  P('galeria', 'coberta', 'Duas passagens', 'A rua entra por baixo de uma casa e sai por baixo de outra', 'r 0,34 40,34; l 40,34 40,68 100,68; k 20,34,7; k 72,68,8; l 40,0 40,34; b 40,68 40,100');
  const porId = id => PADROES.find(p => p.id === id);
  const TAMS_R = { pequeno: { n: 'Pequeno', W: 30, H: 24, tx: '30 × 24 quadrados' }, medio: { n: 'Médio', W: 44, H: 36, tx: '44 × 36 quadrados' }, grande: { n: 'Grande', W: 64, H: 48, tx: '64 × 48 quadrados' } };
  const LARG = { a: [4, 5, 7], r: [3, 4, 4], l: [2, 3, 3], b: [2, 2, 2], v: [1, 1, 1], c: [3, 4, 5], R: [5, 7, 9] };
  /* o bairro: as casas que aparecem (e quantas vezes), a riqueza, o chão da rua larga, da rua, do beco e do largo, o quintal e o que fica na rua */
  const BAIRROS = {
    comum: { n: 'Comum', tx: 'De tudo um pouco', casas: { casa: 8, loja: 3, taverna: 1, ferraria: 1, armazem: 1, apotecario: 1 }, q: 'ccccr', ch: 'rrfp', qt: 'gjF', obj: 'barril caixote vasoGrande banco lixo pilhaLenha sacos cesto carroca' },
    comercio: { n: 'Comércio', tx: 'Lojas, oficinas e tavernas', casas: { loja: 7, casa: 3, taverna: 2, ferraria: 2, apotecario: 2, armazem: 2, guilda: 1, hospedaria: 1 }, q: 'cccrr', ch: 'rrfp', qt: 'PgP', obj: 'barril caixote placaLoja sacos barracaFeira cesto quadroAvisos carroca banco vasoGrande' },
    pobre: { n: 'Pobre', tx: 'Terra batida, casas pequenas, lixo', casas: { casa: 9, cabana: 2, taverna: 1, armazem: 1, quartos: 2 }, q: 'pppc', ch: 'eeel', qt: 'tFl', obj: 'lixo barril caixote varal pilhaLenha sacos lixo rodaCarroca cesto carrocaQuebrada', pq: 1 },
    nobre: { n: 'Nobre', tx: 'Casas grandes, jardins e estátuas', casas: { senhor: 3, casa: 5, biblioteca: 1, banhos: 1, loja: 1 }, q: 'rrrrc', ch: 'pppP', qt: 'jjg', obj: 'canteiro vasoGrande floreira bancoPedra posteLampiao vasoGrande estatua arbusto', gr: 1 },
    porto: { n: 'Cais', tx: 'Armazéns, tavernas e carga', casas: { armazem: 5, taverna: 2, casa: 4, hospedaria: 1, loja: 1 }, q: 'ppccc', ch: 'ccfc', qt: 'PtP', obj: 'caixote barril caixasContrabando redesPesca cordasEnroladas ancora sacos caixote carrinhoMao bote' },
  };
  const CASA_SO = { cabana: 'casa' };      // (o tipo que a biblioteca não tem no feitio reto)

  /* ================= o traçado: do texto para a grade =================
     cel: 0 livre, 1 rua, 2 água, 3 prédio, 4 reservado (o pé do degrau). larg: a classe da rua em cada quadrado. */
  const lerPt = s => s.split(',').map(z => (isNaN(+z) ? z : +z));
  function ler(d) { return d.split(';').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(/\s+/); return { c: p[0], a: p.slice(1).map(lerPt) }; }); }
  // as medidas entortam sem quebrar: uma função que só cresce, presa em 0, 50 e 100 com folga
  function torce(rn, f) { const v = [0, 25, 50, 75, 100].map((z, i) => z + (i && i < 4 ? (rn() - 0.5) * 2 * f : 0)); return z => { if (z <= 0) return z; if (z >= 100) return z; const i = Math.min(3, Math.floor(z / 25)); return v[i] + (v[i + 1] - v[i]) * (z - i * 25) / 25; }; }
  function tracado(pad, tam, seed, liso) {
    const T = TAMS_R[tam] || TAMS_R.medio, ti = tam === 'pequeno' ? 0 : tam === 'grande' ? 2 : 1, { W, H } = T, rn = mulberry((seed * 31 + 558) >>> 0), cmd = ler((!ti && pad.dp) || pad.d);
    const alto = cmd.some(z => z.c === 'n' || z.c === 'm'), lado = cmd.some(z => z.c === 'h' || z.c === 't'), folga = liso ? 0 : 6, jx = torce(rn, folga), jy = torce(rn, folga), ex = !liso && rn() < 0.5, ey = !liso && !alto && !lado && rn() < 0.5, vira = !liso && !alto && !lado && !cmd.some(z => z.c === 'A') && rn() < 0.4;
    const pt = (x, y) => { if (vira) [x, y] = [y, x]; x = jx(x); y = jy(y); return [(ex ? 100 - x : x) / 100 * W, (ey ? 100 - y : y) / 100 * H]; }, tm = (w, h) => { if (vira) [w, h] = [h, w]; return [w / 100 * W, h / 100 * H]; };
    const G = { W, H, cel: new Uint8Array(W * H), larg: new Uint8Array(W * H), niv: new Int8Array(W * H), vias: [], agua: [], largos: [], jardins: [], cob: [], arcos: [], marcos: [], forcados: [], feira: [], telhado: [], degraus: [], degrausV: [], ti, alto };
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : G.cel[y * W + x]), poe = (x, y, v, l) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = y * W + x; G.cel[k] = v; if (l) G.larg[k] = Math.max(G.larg[k], l); };
    const centro = (v, w, L) => { const u = PRESA[L].get(v.toFixed(3)); if (u != null) v = u; const c = w % 2 ? Math.floor(v) + 0.5 : Math.round(v); return Math.max(w / 2, Math.min(L - w / 2, c)); };      // (a rua fica nas linhas da grade e dentro do mapa)
    /* a rua que corre perto da beira do mapa: ou cola na beira, ou deixa lugar para uma casa do lado de fora. Quem termina nela vai junto */
    const PRESA = { [W]: new Map(), [H]: new Map() }; if (!liso) for (const z of cmd) if (LARG[z.c] && z.c !== 'c' && z.c !== 'R') { const w = LARG[z.c][ti], q = z.a.map(([x, y]) => pt(x, y)); for (let i = 0; i + 1 < q.length; i++) for (const e of [0, 1]) { const L = e ? H : W, v = q[i][e]; if (Math.abs(v - q[i + 1][e]) > 0.01 || v <= 0 || v >= L) continue; const a = v - w / 2, b = L - v - w / 2, cola = !ti || (alto && e), k = v.toFixed(3); if (PRESA[L].has(k)) continue; if (a > 0 && a < 6 && a <= b) PRESA[L].set(k, cola ? w / 2 : 6 + w / 2); else if (b > 0 && b < 6) PRESA[L].set(k, L - w / 2 - (cola ? 0 : 6)); } }
    const risca = (pts, w, v, l) => {
      const q = pts.map(([x, y]) => [x <= 0 ? -w : x >= W ? W + w : centro(x, w, W), y <= 0 ? -w : y >= H ? H + w : centro(y, w, H)]);
      for (let i = 0; i + 1 < q.length; i++) { const [a, b] = q[i], [c, d] = q[i + 1];
        if (Math.abs(a - c) < 0.01 || Math.abs(b - d) < 0.01) { for (let y = Math.round(Math.min(b, d) - w / 2); y < Math.round(Math.max(b, d) + w / 2); y++) for (let x = Math.round(Math.min(a, c) - w / 2); x < Math.round(Math.max(a, c) + w / 2); x++) poe(x, y, v, l); }
        else for (let y = Math.floor(Math.min(b, d) - w); y <= Math.max(b, d) + w; y++) for (let x = Math.floor(Math.min(a, c) - w); x <= Math.max(a, c) + w; x++) if (TK.distSeg(x + 0.5, y + 0.5, a, b, c, d) < w / 2 + 0.12) poe(x, y, v, l); }
      return q;
    };
    // o ponto reto continua reto: quem está na mesma linha no texto fica na mesma linha no mapa (o torce é por eixo)
    const pts = z => z.a.map(([x, y]) => pt(x, y)), CL = { a: 5, r: 4, l: 3, b: 2, v: 1 };
    // 1. a água; 2. o largo; 3. as ruas (por cima da água, viram ponte)
    for (const z of cmd) if (z.c === 'c' || z.c === 'R') { const w = LARG[z.c][ti]; G.agua.push({ p: risca(pts(z), w, 2), w, rio: z.c === 'R' }); }
    for (const z of cmd) if (z.c === 'i') { const [x, y, w, h] = z.a[0], [cx, cy] = pt(x, y), m = ti ? 8 : 7, ww = Math.min(tm(w, h)[0], 2 * (Math.min(cx, W - cx) - m)), hh = Math.min(tm(w, h)[1], 2 * (Math.min(cy, H - cy) - m)), e = ti ? LARG.c[ti] - 0.5 : 2; G.ilha = [Math.round(cx - ww / 2), Math.round(cy - hh / 2), Math.round(cx + ww / 2), Math.round(cy + hh / 2), Math.round(e)]; for (let j = G.ilha[1]; j < G.ilha[3]; j++) for (let i = G.ilha[0]; i < G.ilha[2]; i++) if (i < G.ilha[0] + e || j < G.ilha[1] + e || i >= G.ilha[2] - e || j >= G.ilha[3] - e) poe(i, j, 2); else poe(i, j, 1, 6); }
    G.molhado = G.cel.slice();
    const ret = (z, mi) => { const [x, y, w, h] = z.a[0], [cx, cy] = pt(x, y), [ww0, hh0] = tm(w, h), ww = Math.max(mi || 5, Math.round(ww0)), hh = Math.max(mi || 5, Math.round(hh0)), x0 = Math.max(0, Math.min(W - ww, Math.round(cx - ww / 2))), y0 = Math.max(0, Math.min(H - hh, Math.round(cy - hh / 2))); return [x0, y0, Math.min(W, ww), Math.min(H, hh)]; };
    for (const z of cmd) if (z.c === 'q') { const q = ret(z); if (!liso) for (const [a, L] of alto ? [[0, W]] : [[0, W], [1, H]]) { const m = q[a], z1 = L - q[a] - q[a + 2]; if (m > 0 && m < 7 && q[a + 2] - (7 - m) >= 6) { q[a] = 7; q[a + 2] -= 7 - m; } if (z1 > 0 && z1 < 7 && q[a + 2] - (7 - z1) >= 6) q[a + 2] -= 7 - z1; } G.largos.push(q); for (let j = q[1]; j < q[1] + q[3]; j++) for (let i = q[0]; i < q[0] + q[2]; i++) if (at(i, j) !== 2) poe(i, j, 1, 6); }
    for (const z of cmd) if (z.c === 'f') { const p = pts(z); G.poli = p; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j) !== 2 && TK.dentroPoli(p, i + 0.5, j + 0.5)) poe(i, j, 1, 6); }
    for (const z of cmd) if (CL[z.c]) { const w = LARG[z.c][ti]; G.vias.push({ k: z.c, w, p: risca(pts(z), w, 1, CL[z.c]) }); }
    for (const z of cmd) if (z.c === 'h') { const [x, y, w0, h0, ld, tipo] = z.a[0], e = [0, 1, 1][ti], w = Math.max(6, Math.min(12, w0 + (ti ? 0 : -2) + (e && ti === 2 ? 2 : 0))), h = Math.max(6, Math.min(12, h0 + (ti ? 0 : -2) + (ti === 2 ? 2 : 0))), [cx, cy] = pt(x, y); let hf = h, y0 = Math.max(0, Math.min(H - h, Math.round(cy - h / 2))), x0 = Math.max(0, Math.min(W - w, Math.round(cx - w / 2)));
      // encosta na rua: a porta dá para ela
      const frente = yy => { let n = 0; for (let i = x0; i < x0 + w; i++) if (at(i, yy) === 1) n++; return n; }; if (ld === 's') for (let t = 0; t < 14 && y0 + h < H - 1 && frente(y0 + h) < w * 0.6; t++) y0++; if (ld === 's') while (frente(y0 + h - 1) === w && frente(y0 + h - 2) === w && frente(y0 - 1) < 1 && y0 > 0) y0--;
      if (tipo === 'templo') { const pisa = () => { for (let j = y0; j < y0 + hf; j++) for (let i = x0; i < x0 + w; i++) if (at(i, j) === 1) return true; return false; }; while (pisa() && y0 > 0) y0--; while (pisa() && hf > 6) hf -= 2; }      // o templo não fecha a rua
      G.forcados.push({ x: x0, y: y0, w, h: hf, lado: ld, tipo }); for (let j = y0; j < y0 + hf; j++) for (let i = x0; i < x0 + w; i++) poe(i, j, 3); }
    // 4. as alturas: tudo acima da linha sobe um nível; no pé do degrau (dos lados da rua) o quadrado fica reservado
    const nY = cmd.filter(z => z.c === 'n').flatMap(z => z.a.map(q => Math.round(jy(q[0]) / 100 * H))), nX = cmd.filter(z => z.c === 'm').flatMap(z => z.a.map(q => { const v = jx(q[0]) / 100 * W; return Math.round(ex ? W - v : v); })); G.degraus = nY; G.degrausV = nX; G.sobeL = !ex;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let n = 0; for (const y of nY) if (j < y) n++; for (const x of nX) if (ex ? i < x : i >= x) n++; G.niv[j * W + i] = n; }
    for (const y of nY) for (let i = 0; i < W; i++) if (y < H && at(i, y) === 0) poe(i, y, 4);
    for (const z of cmd) { if (z.c === 'k' || z.c === 'K') { const [x, y, L] = z.a[0], [cx, cy] = pt(x, y); G.cob.push([cx, cy, Math.max(4, Math.round(L * [0.7, 0.9, 1.15][ti])), z.c === 'K']); } if (z.c === 'A') G.arcos.push(pt(...z.a[0])); if (z.c === 'o') { const [x, y, id] = z.a[0]; G.marcos.push([...pt(x, y), id]); } if (z.c === 'g') G.jardins.push(ret(z, 3)); if (z.c === 's') G.feira.push(ret(z)); if (z.c === 't') G.telhado.push(ret(z)); }
    // o cais: o pedaço estreito entre a água e a rua é calçada, e não quintal
    if (G.molhado.some(v => v === 2)) { const olha = (x, y, dx, dy) => { for (let t = 1; t < 7; t++) { const v = at(x + dx * t, y + dy * t); if (v === 1 || v === 2) return [v, t]; if (v !== 0) return null; } return null; }, l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (G.cel[y * W + x] !== 0) continue; for (const [dx, dy] of [[1, 0], [0, 1]]) { const a = olha(x, y, dx, dy), b = olha(x, y, -dx, -dy); if (a && b && a[0] !== b[0] && a[1] + b[1] <= 6) { l.push(y * W + x); break; } } } for (const k of l) { G.cel[k] = 1; G.larg[k] = 7; } }
    liga(G); G.at = at; G.poe = poe; return G;
  }
  // o pedaço de rua que ficou solto (o largo encolheu, a rua colou na beira) ganha um beco até o resto
  function liga(G) {
    const { W, H, cel, niv, larg } = G, viz = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let n = 0; n < 8; n++) {
      const g = new Int16Array(W * H).fill(-1), T = []; for (let k0 = 0; k0 < W * H; k0++) { if (cel[k0] !== 1 || g[k0] >= 0) continue; const f = [k0]; g[k0] = T.length; for (let a = 0; a < f.length; a++) { const x = f[a] % W, y = (f[a] / W) | 0; for (const [i, j] of viz) { const X = x + i, Y = y + j, z = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && cel[z] === 1 && g[z] < 0) { g[z] = T.length; f.push(z); } } } T.push(f); }
      if (T.length < 2) return; const m = T.reduce((a, f, i) => (f.length < T[a].length ? i : a), 0), de = new Int32Array(W * H).fill(-1), f = T[m].slice(); for (const k of f) de[k] = k; let fim = -1; for (let a = 0; a < f.length && fim < 0; a++) { const x = f[a] % W, y = (f[a] / W) | 0; for (const [i, j] of viz) { const X = x + i, Y = y + j, z = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || de[z] >= 0 || cel[z] === 2 || cel[z] === 3) continue; de[z] = f[a]; if (cel[z] === 1) { fim = z; break; } f.push(z); } }
      if (fim < 0) { for (const k of T[m]) cel[k] = 0; continue; } for (let k = de[fim]; de[k] !== k; k = de[k]) for (const z of [k, k % W + 1 < W ? k + 1 : k - 1, k + W < W * H ? k + W : k - W]) if ((cel[z] === 0 || cel[z] === 4) && niv[z] === niv[k]) { cel[z] = 1; larg[z] = Math.max(larg[z], 2); }
    }
  }
  /* no mapa maior, o miolo longe de qualquer rua ganha um beco com um pátio no fim: assim nenhuma casa fica sem porta */
  function abreMiolo(G, lim, so) {
    const { W, H, cel } = G, larga = (x, y) => { for (let j = -2; j <= 3; j++) for (let i = -2; i <= 3; i++) if (G.at(x + i, y + j) !== 0 || G.niv[(y + j) * W + x + i] !== G.niv[y * W + x]) return false; return true; };
    const nao = new Uint8Array(W * H), pula = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (G.at(x + i, y + j) >= 0) nao[(y + j) * W + x + i] = 1; };
    for (let n = 0; n < 24; n++) {
      const d = new Int16Array(W * H).fill(-1), de = new Int32Array(W * H), f = []; for (let k = 0; k < W * H; k++) if (cel[k] === 1) { d[k] = 0; f.push(k); }
      for (let a = 0; a < f.length; a++) { const k = f[a], x = k % W, y = (k / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, z = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || d[z] >= 0 || cel[z] !== 0 || G.niv[z] !== G.niv[k]) continue; d[z] = d[k] + 1; de[z] = k; f.push(z); } }
      let m = 0, mk = -1; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const k = y * W + x; if (d[k] > m && !nao[k] && larga(x, y)) { m = d[k]; mk = k; } } if (m < lim) return;
      let x = mk % W, y = (mk / W) | 0, k = mk, encosta = 0, reto = null; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let a = 0; for (let t = 1; t < 40; t++) { const v = G.at(x + i * t, y + j * t); if (v === 1) { a = t; break; } if (v !== 0) break; } if (a && (!reto || a < reto[2])) reto = [i, j, a]; }
      if (!reto) { pula(x, y); continue; } let [i, j, a] = reto;
      // o beco só vale se couber casa de um dos lados; numa faixa estreita, ele corre junto da beira
      { const px = j ? 1 : 0, py = i ? 1 : 0, sobra = s => { let m2 = 99; for (const t of [0, a >> 2, a >> 1]) { let q = 0; while (q < 12 && G.at(x + i * t + px * s * (q + 1 + (s > 0 ? 1 : 0)), y + j * t + py * s * (q + 1 + (s > 0 ? 1 : 0))) === 0) q++; m2 = Math.min(m2, q); } return m2; }, A = sobra(-1), B = sobra(1); if (A < 6 && B < 6) { if (A + B < 6) { pula(x, y); continue; } const d2 = B; x += px * d2; y += py * d2; encosta = 1; const x9 = mk % W, y9 = (mk / W) | 0; let a2 = 0; for (let t = 1; t < 40; t++) { const v = G.at(x + i * t, y + j * t); if (v === 1) { a2 = t; break; } if (v !== 0) break; } if (!a2 || G.at(x, y) !== 0) { pula(x9, y9); continue; } a = a2; } }
      const val = (X, Y) => { if (G.at(X, Y) === 0) G.poe(X, Y, 1, 2); }; for (let t = 0; t < a; t++) { val(x + i * t, y + j * t); val(x + i * t + (j ? 1 : 0), y + j * t + (i ? 1 : 0)); }
      if (!so && !encosta) for (let v = -1; v < 3; v++) for (let u = -1; u < 3; u++) val(x + u, y + v); G.vias.push({ k: 'b', w: 2, p: [[x + 1, y + 1], [x + 1 + i * a, y + 1 + j * a]], extra: 1 });
    }
  }
  /* ---------------- as casas em volta das ruas ---------------- */
  function lotes(G, rn, BR, op) {
    const { W, H, cel, niv, ti } = G, out = [], LS = BR.pq ? [6, 8] : ti ? [6, 8, 10, 12] : [6, 8, 10];
    const soma = fn => { const S = new Int32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let l = 0; for (let x = 0; x < W; x++) { l += fn(y * W + x) ? 1 : 0; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + l; } } return (x, y, w, h) => { const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h); return x1 <= x0 || y1 <= y0 ? 0 : S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]; }; };
    const fecha = q => { for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) cel[y * W + x] = 3; out.push(q); };
    if (op.ja) out.push(...op.ja); else for (const q of G.forcados) if (!out.some(z => q.x < z.x + z.w && q.x + q.w > z.x && q.y < z.y + z.h && q.y + q.h > z.y)) fecha(Object.assign({ forcado: 1 }, q));
    const max = op.max || 60; for (let n = 0; n < max; n++) {
      const nao = soma(k => cel[k] !== 0), rua = soma(k => cel[k] === 1), cheio = soma(k => cel[k] === 3 || cel[k] === 4); let m = null;
      // a rua de viés: a fachada recua em degraus, e o chão entre ela e a rua vira calçada (até 3 quadrados)
      const rec = (x, y, dx, dy, nv0) => { let t = 0, X = x, Y = y; for (; t < 4; t++) { X += dx; Y += dy; const v = G.at(X, Y); if (v === 1) return niv[Y * W + X] === nv0 ? t : 9; if (v !== 0 || niv[Y * W + X] !== nv0) return 9; } return 9; }, recuo = (x, y, w, h, ld) => { let m2 = 0, s = 0; const L = ld === 'n' || ld === 's' ? w : h; for (let t = 0; t < L; t++) { const r = ld === 's' ? rec(x + t, y + h - 1, 0, 1, niv[y * W + x]) : ld === 'n' ? rec(x + t, y, 0, -1, niv[y * W + x]) : ld === 'l' ? rec(x + w - 1, y + t, 1, 0, niv[y * W + x]) : rec(x, y + t, -1, 0, niv[y * W + x]); if (r > 3) return null; m2 = Math.max(m2, r); s += r; } return [m2, s / L]; };
      for (const w of LS) for (const h of LS) { if (w > 2 * h || h > 2 * w || w + h > (ti ? 20 : 16)) continue; const gosto = (BR.gr ? (w + h - 14) * 0.05 : BR.pq ? (14 - w - h) * 0.04 : -Math.abs(w + h - 16) * 0.035);
        for (let y = 0; y + h <= H; y++) for (let x = 0; x + w <= W; x++) {
          if (cel[y * W + x] || nao(x, y, w, h)) continue; if (G.alto && (niv[y * W + x] !== niv[(y + h - 1) * W + x + w - 1] || niv[y * W + x] !== niv[(y + h - 1) * W + x])) continue;
          const F = { s: rua(x, y + h, w, 1) / w, n: rua(x, y - 1, w, 1) / w, l: rua(x + w, y, 1, h) / h, o: rua(x - 1, y, 1, h) / h }; let ld = null; let rc = null; for (const k of ['s', 'n', 'l', 'o']) if (F[k] > 0 && F[k] < 0.99) { const z = recuo(x, y, w, h, k); if (z && z[0]) { F[k] = Math.max(F[k], 0.85 - z[1] * 0.12); (rc = rc || {})[k] = 1; } else F[k] = 0; } for (const k of ['s', 'n', 'l', 'o']) if (F[k] > 0.3 && (!ld || F[k] + (k === 's' ? 0.06 : 0) > F[ld])) ld = k; if (!ld) continue;
          const enc = { n: y === 0 ? 1 : cheio(x, y - 1, w, 1) / w, s: y + h === H ? 1 : cheio(x, y + h, w, 1) / w, o: x === 0 ? 1 : cheio(x - 1, y, 1, h) / h, l: x + w === W ? 1 : cheio(x + w, y, 1, h) / h };
          let sc = F[ld] * 2 + gosto; for (const k of ['n', 's', 'l', 'o']) { if (k === ld) continue; sc += Math.max(enc[k], F[k]) * 0.9; }
          // a fresta que não serve para outra casa conta contra; o vão de um quadrado vira viela, e passa
          const vao = (dx, dy, mx, my) => { let t = 0; while (t < 7 && G.at(mx + dx * (t + 1), my + dy * (t + 1)) === 0) t++; return t; }, cx = x + (w >> 1), cy = y + (h >> 1); for (const g of [vao(1, 0, x + w - 1, cy), vao(-1, 0, x, cy), vao(0, 1, cx, y + h - 1), vao(0, -1, cx, y)]) if (g > 0 && g < 6) sc -= g === 1 ? 0.3 : g < 4 ? 1.15 : 0.95;
          sc += rn() * 0.5; if (!m || sc > m.sc) m = { x, y, w, h, lado: ld, sc, fr: F[ld], rc: rc && rc[ld] };
        } }
      if (!m || m.fr < 0.34) break; {
        if (m.rc) { const [dx, dy] = { n: [0, -1], s: [0, 1], l: [1, 0], o: [-1, 0] }[m.lado], L = dx ? m.h : m.w; for (let t = 0; t < L; t++) { let X = dx ? (dx > 0 ? m.x + m.w : m.x - 1) : m.x + t, Y = dy ? (dy > 0 ? m.y + m.h : m.y - 1) : m.y + t; for (let z = 0; z < 4 && G.at(X, Y) === 0; z++) { G.poe(X, Y, 1, 4); X += dx; Y += dy; } } }
        fecha(m);
      }
    }
    // a casa cresce até encostar na vizinha ou na beira do mapa (de dois em dois quadrados, para os lados que não são a frente)
    if (op.fim) for (let volta = 0; volta < 3; volta++) for (const q of out) { if (q.forcado || BR.pq && q.w * q.h > 80) continue; const lim = BR.pq ? 10 : ti ? 14 : 10; for (const k of ['l', 'o', 'n', 's']) { if (k === q.lado) continue; const hz = k === 'l' || k === 'o', L = hz ? q.h : q.w, novo = (hz ? q.w : q.h) + 2; if (novo > lim || novo > L * 2) continue; let ok = 1;
      if (hz === (q.lado === 'n' || q.lado === 's')) for (let z = 1; z <= 2; z++) { const X = k === 'l' ? q.x + q.w - 1 + z : k === 'o' ? q.x - z : q.lado === 'l' ? q.x + q.w : q.x - 1, Y = k === 's' ? q.y + q.h - 1 + z : k === 'n' ? q.y - z : q.lado === 's' ? q.y + q.h : q.y - 1; if (G.at(X, Y) !== 1) ok = 0; }      // a frente nova também dá para a rua
      for (let t = 0; t < L && ok; t++) for (let z = 1; z <= 2; z++) { const X = k === 'l' ? q.x + q.w - 1 + z : k === 'o' ? q.x - z : q.x + t, Y = k === 's' ? q.y + q.h - 1 + z : k === 'n' ? q.y - z : q.y + t; if (G.at(X, Y) !== 0 || niv[Y * W + X] !== niv[q.y * W + q.x]) { ok = 0; break; } } if (!ok) continue; if (k === 'l') q.w += 2; else if (k === 'o') { q.x -= 2; q.w += 2; } else if (k === 's') q.h += 2; else { q.y -= 2; q.h += 2; } for (let Y = q.y; Y < q.y + q.h; Y++) for (let X = q.x; X < q.x + q.w; X++) cel[Y * W + X] = 3; } }
    return out;
  }

  /* ================= a cena ================= */
  const mapaDe = id => { try { return porId(id); } catch (e) { return null; } };
  function escolhe(o) { if (mapaDe(o.padrao)) return porId(o.padrao); const g = GRUPOS_R.some(z => z[0] === o.grupo) ? PADROES.filter(p => p.g === o.grupo) : PADROES, rn = mulberry((o.seed * 17 + 5) >>> 0); rn(); return g[Math.floor(rn() * g.length)]; }
  /* monta(o, op): o: { padrao, grupo, tamanho, bairro, seed, estilo, estacao }; op: { alvo: a casa que sai por fora (a da missão) } */
  function monta(o, op) {
    op = op || {}; const tam = TAMS_R[o.tamanho] ? o.tamanho : 'medio', T = TAMS_R[tam], pad = escolhe(o), BR = BAIRROS[o.bairro] || BAIRROS[pad.id === 'beirario' ? 'porto' : 'comum'], seed = (Math.round(Number(o.seed)) >>> 0) || 1, rn = mulberry((seed * 97 + 11) >>> 0), { W, H } = T;
    const G = tracado(pad, tam, seed + (op.vez || 0) * 7919), neve = o.estacao === 'inverno'; abreMiolo(G, G.ti === 2 ? 13 : 12);
    const K = TK.novo(W, H, seed, Object.assign({}, o, { tamanho: tam, povo: 'coroa' }), 't'), { p } = K, cod = c => c.charCodeAt(0), cel0 = G.cel.slice(); K.G = G; K.BR = BR; K.lu = [];
    let casas = lotes(G, rn, BR, {}); abreMiolo(G, 7, 1); casas = lotes(G, rn, BR, { ja: casas, fim: 1 }); const at = G.at, N = G.niv, nv = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : N[y * W + x]), CH = BR.ch;
    p.padraoRua = pad.id; p.largosRua = G.largos.length; p.nomeRua = pad.n; p.bairroRua = BR.n;
    /* ---- as passagens cobertas: de parede a parede, no ponto do traçado ---- */
    const COB = []; for (const [cx0, cy0, L, tunel] of G.cob) {
      let cx = Math.floor(cx0), cy = Math.floor(cy0); if (at(cx, cy) !== 1) { let m = null; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (at(cx + i, cy + j) === 1 && (!m || Math.abs(i) + Math.abs(j) < m[2])) m = [cx + i, cy + j, Math.abs(i) + Math.abs(j)]; if (!m) continue; [cx, cy] = m; }
      const corre = (dx, dy) => { let t = 0; while (t < 30 && at(cx + dx * (t + 1), cy + dy * (t + 1)) === 1) t++; return t; }, l = corre(-1, 0), r = corre(1, 0), n = corre(0, -1), s = corre(0, 1), hz = l + r > n + s, R = hz ? [cx - Math.min(l, L >> 1), cy - n, 0, n + s + 1] : [cx - l, cy - Math.min(n, L >> 1), l + r + 1, 0]; if (hz) R[2] = Math.min(l, L >> 1) + Math.min(r, L - (L >> 1)); else R[3] = Math.min(n, L >> 1) + Math.min(s, L - (L >> 1)); if ((hz ? R[3] : R[2]) > 6 || (hz ? R[2] : R[3]) < 2) continue;
      // só cobre o trecho de rua com a mesma largura
      const ok = t => { for (let v = 0; v < (hz ? R[3] : R[2]); v++) if (at(hz ? t : R[0] + v, hz ? R[1] + v : t) !== 1) return false; return at(hz ? t : R[0] - 1, hz ? R[1] - 1 : t) !== 1 && at(hz ? t : R[0] + R[2], hz ? R[1] + R[3] : t) !== 1; }; const a0 = hz ? R[0] : R[1], a1 = a0 + (hz ? R[2] : R[3]); let u0 = null, u1 = null, meio = hz ? cx : cy; for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (ok(meio + d) && ok(meio + d + 1)) { meio += d; break; } for (let t = meio; t >= Math.min(a0, meio - 1) && ok(t); t--) u0 = t; for (let t = meio; t < Math.max(a1, meio + 2) && ok(t); t++) u1 = t + 1; if (u0 == null || u1 == null || u1 - u0 < 2) continue; if (hz) { R[0] = u0; R[2] = u1 - u0; } else { R[1] = u0; R[3] = u1 - u0; }
      COB.push({ r: R, hz, tunel }); }
    if (COB.length < G.cob.length && (op.vez || 0) < 6) return monta(Object.assign({}, o, { padrao: pad.id }), Object.assign({}, op, { vez: (op.vez || 0) + 1 }));      // a passagem não coube: outras medidas, o mesmo desenho
    const naCob = (x, y) => COB.some(({ r }) => x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3]);
    /* ---- o que sobrou: quintal (com cerca e portão) ou viela ---- */
    const quintal = [], grupoDe = new Int16Array(W * H).fill(-1); { const vis = new Uint8Array(W * H); for (let k0 = 0; k0 < W * H; k0++) { if (vis[k0] || (G.cel[k0] !== 0 && G.cel[k0] !== 4)) continue; const f = [k0]; vis[k0] = 1; for (let a = 0; a < f.length; a++) { const k = f[a], x = k % W, y = (k / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, z = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || vis[z] || (G.cel[z] !== 0 && G.cel[z] !== 4) || N[z] !== N[k]) continue; vis[z] = 1; f.push(z); } }
      const S = new Set(f); let larga = 0; for (const k of f) if (S.has(k + 1) && S.has(k + W) && S.has(k + W + 1) && S.has(k + 2) && S.has(k + 2 * W) && S.has(k + 2 * W + 2) && S.has(k + W + 2) && S.has(k + 2 * W + 1)) larga++; const q = { c: f, S, viela: !larga, ch: BR.qt[Math.floor(rn() * BR.qt.length)] }; for (const k of f) grupoDe[k] = quintal.length; quintal.push(q); } }
    /* ---- o chão ---- */
    const rd = (x, y, c, s) => TK.ruido(x, y, c, K.sd + s), ruaEm = (x, y) => { const l = G.larg[y * W + x]; return l === 7 ? (BR.pq ? 'l' : 'P') : l >= 6 ? CH[3] : l === 5 ? CH[0] : l >= 3 ? CH[1] : CH[2]; };
    K.chao((x, y) => { const i = Math.floor(x), j = Math.floor(y), v = at(i, j); if (v === 2 || (G.molhado[j * W + i] === 2 && v === 1)) return 'a'; if (v === 1) { const m = ruaEm(i, j); return m === 'e' && rd(x, y, 3, 5) > 0.64 ? 'l' : m === 'r' && G.larg[j * W + i] < 3 && rd(x, y, 3, 7) > 0.7 ? 't' : m; } const g = grupoDe[j * W + i]; if (g >= 0) { const q = quintal[g]; return q.viela ? CH[2] : q.ch === 'F' ? (rd(x, y, 5, 9) > 0.5 ? 'F' : 'g') : rd(x, y, 4, 11) > 0.62 ? 't' : neve && q.ch !== 'P' ? 'n' : q.ch; } return 't'; });
    for (const q of G.jardins) { K.ret(q[0], q[1], q[2], q[3], 'j'); for (let j = q[1]; j < q[1] + q[3]; j++) for (let i = q[0]; i < q[0] + q[2]; i++) K.jar = (K.jar || new Set()).add(i + ',' + j); }
    // a margem do canal: a beira de pedra (meio quadrado) e a água um degrau abaixo
    if (G.agua.length || G.ilha) { K.alt((x, y) => (G.molhado[Math.floor(y) * W + Math.floor(x)] === 2 ? -1 : null)); }
    if (G.alto) K.alt((x, y, a) => (a < 0 ? null : N[Math.floor(y) * W + Math.floor(x)]));
    /* ---- a ocupação: a água, as casas e o meio da rua (que fica livre) ---- */
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = at(i, j); if (v === 3 || v === 2 || (v === 1 && G.molhado[j * W + i] === 2)) K.ocupa(i, j, 1, 1); if (naCob(i, j)) K.reserva.add(i + ',' + j); }
    const livreDeRua = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j) === 1) { let beira = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = at(i + a, j + b); if (v === 3 || v === 0 || v === 4) beira++; } if (!beira || G.larg[j * W + i] < 2) { livreDeRua[j * W + i] = 1; if (G.larg[j * W + i] < 6) K.reserva.add(i + ',' + j); } }
    /* ---- as pontes ---- */
    p.pontesRua = []; { const vis = new Uint8Array(W * H); for (let k0 = 0; k0 < W * H; k0++) { if (vis[k0] || G.molhado[k0] !== 2 || G.cel[k0] !== 1) continue; let x1 = k0 % W, y1 = (k0 / W) | 0; const x0 = x1, y0 = y1, e = (x, y) => at(x, y) === 1 && G.molhado[y * W + x] === 2 && !vis[y * W + x]; while (e(x1 + 1, y0)) x1++; const linha = y => { for (let x = x0; x <= x1; x++) if (!e(x, y)) return false; return !e(x0 - 1, y) && !e(x1 + 1, y); }; while (y1 + 1 < H && linha(y1 + 1)) y1++; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) vis[y * W + x] = 1; if (x1 - x0 < 0) continue;
      const seco = (x, y) => x >= 0 && y >= 0 && x < W && y < H && at(x, y) === 1 && G.molhado[y * W + x] !== 2, vert = seco(x0, y0 - 1) || seco(x0, y1 + 1) || (!seco(x0 - 1, y0) && !seco(x1 + 1, y0) && y1 - y0 >= x1 - x0), w = vert ? x1 - x0 + 1 : y1 - y0 + 1, mat = BR.pq || w <= 2 ? 'madeira' : 'pedra';
      if (vert) K.O.push(['B', (x0 + x1 + 1) / 2, Math.max(0, y0 - 0.5), (x0 + x1 + 1) / 2, Math.min(H, y1 + 1.5), mat, w + 0.3]); else K.O.push(['B', Math.max(0, x0 - 0.5), (y0 + y1 + 1) / 2, Math.min(W, x1 + 1.5), (y0 + y1 + 1) / 2, mat, w + 0.3]); p.pontesRua.push([x0, y0, x1 + 1, y1 + 1]); } }
    /* ---- as escadas, onde a rua muda de altura ---- */
    p.escadasRua = []; const FACE = 0.5; for (let hz = 0; hz < 2; hz++) for (const c of hz ? G.degrausV : G.degraus) { const L = hz ? H : W; for (let t = 0; t < L; t++) { const anda = q => (hz ? at(c - 1, q) === 1 && at(c, q) === 1 : at(q, c - 1) === 1 && at(q, c) === 1); if (!anda(t)) continue; let u = t; while (u + 1 < L && anda(u + 1)) u++; const w = u - t + 1;
      if (hz) K.O.push(['E', c - 1.1, t, c + 1.1, u + 1, 'v', 'fixa', G.sobeL ? 'l' : 'o']); else K.O.push(['E', t, c - 0.9, u + 1, c + FACE + 1, 'h', 'fixa', 'n']); p.escadasRua.push(hz ? [c, t, 0, w] : [t, c, w, 0]); for (let q = t; q <= u; q++) for (let z = -2; z < 3; z++) K.reserva.add(hz ? (c + z) + ',' + q : q + ',' + (c + z)); t = u; } }
    /* ---- as casas, com as plantas da biblioteca ---- */
    const E = new Map(), kE = (v, x, y) => (v ? 'v' : 'h') + x + ',' + y, poeE = (x1, y1, x2, y2, k, sub) => { const v = x1 === x2; for (let t = Math.min(v ? y1 : x1, v ? y2 : x2); t < Math.max(v ? y1 : x1, v ? y2 : x2); t++) { const key = v ? kE(1, x1, t) : kE(0, t, y1), a = E.get(key); if (a && a.k === 'door' && !sub) continue; if (a && a.fora && !sub) { E.set(key, { k: 'wall', fora: 2 }); continue; } E.set(key, { k, fora: sub ? 0 : 1 }); } };
    const saco = []; const tipoDe = q => { if (q.tipo) return q.tipo; if (!saco.length) { for (const [t, n] of Object.entries(BR.casas)) for (let i = 0; i < n; i++) saco.push(t); for (let i = saco.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; } } let t = saco.pop(); if (q.w * q.h < 64 && /senhor|guilda|biblioteca|banhos|hospedaria|quartos/.test(t)) t = 'casa'; return CASA_SO[t] || t; };
    // a casa da missão: a maior com a porta para o norte ou o sul
    let alvo = null; if (op.alvo) alvo = casas.filter(q => !q.forcado && /[ns]/.test(q.lado) && q.w >= 6 && q.h >= 6 && q.fr > 0.6).sort((a, b) => b.w * b.h - a.w * a.h)[0] || casas.filter(q => /[ns]/.test(q.lado)).sort((a, b) => b.w * b.h - a.w * a.h)[0] || null;
    const DX = { n: [0, -1], s: [0, 1], l: [1, 0], o: [-1, 0] }, prontas = []; casas.forEach((q, i) => {
      if (q === alvo) return; q.tipo = tipoDe(q); let ip = null, por = null; const riq = BR.q[Math.floor(rn() * BR.q.length)], sd0 = 1 + Math.floor(rn() * 2e9);
      for (let t = 0; t < 14; t++) { let a; try { a = Interior.gerar({ tipo: q.tipo, w: q.w / 2, h: q.h / 2, p: q.lado, seed: sd0 + t * 7919, q: riq, estilo: o.estilo || 'comum', estacao: o.estacao, forma: 'reta' }); } catch (e) { continue; } if (!a || !a.porta || a.W !== q.w || a.H !== q.h || a.vazios || (a.forma && !/^(reto|reta|quadrada|ret)/.test(a.forma))) { if (t === 6) q.tipo = 'casa'; continue; }
        const [dx, dy] = DX[a.porta.lado || q.lado], px = q.x + Math.min(a.porta.x1, a.porta.x2) - (dx < 0 ? 1 : 0), py = q.y + Math.min(a.porta.y1, a.porta.y2) - (dy < 0 ? 1 : 0); ip = a; por = [px, py, dx, dy]; if (at(px, py) === 1 && G.molhado[py * W + px] !== 2 && !(G.alto && nv(px, py) !== nv(q.x, q.y))) break; }
      if (!ip) return; q.porta = por; q.ip = ip; q.i = i; prontas.push(q); (K.frente = K.frente || new Set()).add(por[0] + ',' + por[1]); K.reserva.add(por[0] + ',' + por[1]); K.reserva.add((por[0] + por[2]) + ',' + (por[1] + por[3]));
      // o chão e o que é pintado (os tapetes, a água) saem do próprio interior
      const pl = Pixelizar.planoSeguro(ip, (z, c) => Interior.pintar(z, c)), cc = PixelMapa.decodar(pl), Q = 2, ox = (pl.W - ip.W) / 2, oy = (pl.H - ip.H) / 2; for (let y = 0; y < q.h * Q; y++) for (let x = 0; x < q.w * Q; x++) K.C[(q.y * Q + y) * W * Q + q.x * Q + x] = cc[(oy * Q + y) * pl.W * Q + ox * Q + x];
      for (const z of pl.o || []) if (z[0] === 'G' || z[0] === 'f') { const c = z.slice(); PixelMapa.andaPeca(c, q.x - ox, q.y - oy); K.O.push(c); }
      for (const s of ip.salas) { p.salas.push({ x: s.x + q.x, y: s.y + q.y, w: s.w, h: s.h, papel: s.papel, casa: i }); for (const m of s.moveis) if (Props.P[m.id]) p.objetos.push(Object.assign({}, m, { x: m.x + q.x, y: m.y + q.y, s: m.s || 1, casa: i })); }
      for (const w of Interior.paredesFora(ip)) poeE(w.x1 + q.x, w.y1 + q.y, w.x2 + q.x, w.y2 + q.y, w.k || 'wall');
      for (const w of ip.paredes) { poeE(w.x1 + q.x, w.y1 + q.y, w.x2 + q.x, w.y2 + q.y, w.parapeito ? 'window' : 'wall', 1); if (w.porta) { const d = w.porta; poeE(d.x1 + q.x, d.y1 + q.y, d.x2 + q.x, d.y2 + q.y, 'door', 1); } }
    });
    // a janela só onde há rua, água ou quintal do outro lado; a porta dos fundos também
    const lados = key => { const v = key[0] === 'v', [x, y] = key.slice(1).split(',').map(Number); return v ? [[x - 1, y], [x, y]] : [[x, y - 1], [x, y]]; }, daCasa = (x, y) => casas.find(q => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h);
    for (const [key, e] of E) { if (!e.fora || e.k === 'wall') continue; const [a, b] = lados(key), ca = daCasa(...a), cb = daCasa(...b); if ((ca && cb) || at(...a) < 0 || at(...b) < 0) { e.k = 'wall'; continue; } const f = ca ? b : a; if (e.k === 'door' && at(...f) === 2) e.k = 'window'; }
    // o quintal fechado: uma casa vizinha ganha a porta dos fundos
    quintal.forEach((q, n) => { if (q.c.length < 2) return; const viz = [], port = []; let rua = 0; for (const k of q.c) { const x = k % W, y = (k / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, v = at(X, Y); if (v === 1 && nv(X, Y) === nv(x, y) && G.molhado[Y * W + X] !== 2) rua++; if (v !== 3) continue; const key = i ? kE(1, i > 0 ? X : x, y) : kE(0, x, j > 0 ? Y : y), e = E.get(key); if (!e) continue; if (e.k === 'door') port.push(key); else if (p.salas.some(s => X >= s.x && Y >= s.y && X < s.x + s.w && Y < s.y + s.h) && !p.objetos.some(m => { const w = m.fw || m.s || 1, h = m.fh || m.s || 1, [a, b] = Math.round((m.rot || 0) / 90) % 2 ? [h, w] : [w, h]; return X >= m.x && Y >= m.y && X < m.x + a && Y < m.y + b; })) viz.push([key, x, y]); } }
      q.rua = rua; q.n = n; if (!rua && !port.length && viz.length) { const z = viz[Math.floor(rn() * viz.length)]; E.get(z[0]).k = 'door'; K.reserva.add(z[1] + ',' + z[2]); port.push(z[0]); } q.portas = port.length; for (const key of port) for (const [x, y] of lados(key)) K.reserva.add(x + ',' + y); });
    // a cerca do quintal que dá para a rua, com o portão
    for (const q of quintal) if (!q.viela && q.rua) { const l = []; for (const k of q.c) { const x = k % W, y = (k / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + i, y + j) === 1) l.push([i ? 1 : 0, i > 0 ? x + 1 : x, j > 0 ? y + 1 : y, x, y]); } const g = l[Math.floor(l.length / 2)]; for (const z of l) { if (z === g || (z[0] === g[0] && Math.abs(z[1] - g[1]) + Math.abs(z[2] - g[2]) === 1 && l.length > 3)) { K.reserva.add(z[3] + ',' + z[4]); continue; } const key = kE(z[0], z[1], z[2]); if (!E.has(key)) E.set(key, { k: 'mureta', fora: 0 }); } }
    // os lados da passagem coberta sem casa: uma parede
    for (const { r: R, hz } of COB) for (let t = 0; t < (hz ? R[2] : R[3]); t++) for (const f of [0, 1]) { const key = hz ? kE(0, R[0] + t, R[1] + f * R[3]) : kE(1, R[0] + f * R[2], R[1] + t), a = E.get(key); if (!a || a.k === 'mureta') E.set(key, { k: 'wall', fora: 1 }); }
    // a beira da água: um peitoril onde há rua (menos na ponte)
    if (alvo) for (const key of [...E.keys()]) { const [a, b] = lados(key), d = z => z[0] >= alvo.x && z[1] >= alvo.y && z[0] < alvo.x + alvo.w && z[1] < alvo.y + alvo.h; if (d(a) || d(b)) E.delete(key); }
    // as paredes, em trechos compridos
    { const g = {}; for (const [key, e] of E) { const v = key[0] === 'v', [x, y] = key.slice(1).split(',').map(Number); if (e.k === 'door' || e.k === 'window') { K.parede(x, y, v ? x : x + 1, v ? y + 1 : y, e.k, e.fora && e.k === 'door' ? { fora: 1 } : null); continue; } const c = (v ? 'v' : 'h') + (v ? x : y) + e.k; (g[c] = g[c] || []).push(v ? y : x); }
      for (const [c, l] of Object.entries(g)) { l.sort((a, b) => a - b); const v = c[0] === 'v', m = /^.(\d+)(.*)$/.exec(c), fixo = +m[1], tp = m[2]; for (let i = 0; i < l.length;) { let j = i; while (j + 1 < l.length && l[j + 1] === l[j] + 1) j++; if (v) K.parede(fixo, l[i], fixo, l[j] + 1, tp); else K.parede(l[i], fixo, l[j] + 1, fixo, tp); i = j + 1; } } }
    /* ---- os telhados das passagens, os arcos, o mercado coberto ---- */
    const e0 = BR.pq ? 'velha' : 'coroa', TEL = BR.pq ? 'palha' : BR.gr ? 'ardosia' : 'telha'; p.cobertas = []; for (const { r: R, hz, tunel } of COB) { K.O.push(['tp', R[0] - 0.3, R[1] - 0.3, { w: R[2] + 0.6, h: R[3] + 0.6, k: TEL, z: 0.3, v: hz ? 0 : 1, e: e0, s: K.ri(1, 900) }]); p.cobertas.push(R.concat(tunel ? 1 : 0)); if (tunel) K.lu.push([R[0] + R[2] / 2, R[1] + R[3] / 2, 2.2, '#ffb45e']); }
    p.arcosRua = []; for (const [ax, ay] of G.arcos) { let x = Math.floor(ax), y = Math.floor(ay); const l = (dx, dy) => { let t = 0; while (t < 12 && at(x + dx * (t + 1), y + dy * (t + 1)) === 1) t++; return t; }; if (at(x, y) !== 1) continue; let a = l(-1, 0), b = l(1, 0), c = l(0, -1), d = l(0, 1); for (let t = 0; t < 8 && Math.min(a + b, c + d) > 7; t++) { if (a + b < c + d) y--; else x--; if (at(x, y) !== 1) break; a = l(-1, 0); b = l(1, 0); c = l(0, -1); d = l(0, 1); } if (at(x, y) !== 1 || Math.min(a + b, c + d) > 8) continue;
      const hz = a + b <= c + d, w = (hz ? a + b : c + d) + 1, X = hz ? x - a : x + 0.5, Y = hz ? y + 0.5 : y - c, pts = []; for (let t = 0; t <= w * 2; t++) pts.push(hz ? [t / 2, 0, 2.5] : [0, t / 2, 1.1]); K.O.push(['rm', X, Y, { p: pts, l: 0.7, e: e0, s: K.ri(1, 900), a: hz ? [[w / 2, 0, w / 2 - 0.35, 1.85]] : [[0, w / 2, w / 2 - 0.35, 0.8]] }]); p.arcosRua.push([X, Y, w, hz ? 1 : 0]); }
    for (const q of G.telhado) { K.O.push(['tp', q[0], q[1], { w: q[2], h: q[3], k: TEL, z: 1.6, v: q[3] > q[2] ? 1 : 0, e: e0, s: K.ri(1, 900) }]); p.cobertas.push(q.concat(0)); for (let y = q[1]; y < q[1] + q[3]; y += Math.max(3, Math.floor(q[3] / 3))) for (const x of [q[0], q[0] + q[2] - 1]) K.poe1('coluna', x, y) || K.poe1('pilar', x, y); G.feira.push([q[0] + 2, q[1] + 1, q[2] - 4, q[3] - 2]); }
    /* ---- o que marca o lugar, a feira, os lampiões, a tralha ---- */
    const obj = (id, x, y, rot, ex) => TK.objeto(K, id, x, y, 1, rot || 0, ex), DOIS = { fonte: 1, estatua: 1, obelisco: 1 }; for (const [x, y, id] of G.marcos) { const s = DOIS[id] && G.ti ? 2 : 1, x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1]]) { for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) if (at(x0 + i + a, y0 + j + b) === 1 && G.molhado[(y0 + j + b) * W + x0 + i + a] !== 2 && !naCob(x0 + i + a, y0 + j + b)) K.reserva.delete((x0 + i + a) + ',' + (y0 + j + b)); if (K.poeR(id, x0 + i, y0 + j, s, s, 0)) { p.marcoRua = [x0 + i, y0 + j, s]; break; } } }
    for (const q of G.feira) for (let y = q[1]; y + 2 <= q[1] + q[3]; y += 4) for (let x = q[0]; x + 2 <= q[0] + q[2]; x += 3 + (rn() < 0.3 ? 1 : 0)) { if (rn() < 0.12) continue; let ok = 1; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (at(x + a, y + b) !== 1 || !K.livre(x + a, y + b) || (K.frente && K.frente.has((x + a) + ',' + (y + b)))) ok = 0; if (!ok) continue; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) K.reserva.delete((x + a) + ',' + (y + b)); K.poeR('barracaFeira', x, y, 2, 2, 0); }
    { const luz = BR.gr ? 'posteLampiao' : 'lampiao', l = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j) === 1 && !naCob(i, j) && G.molhado[j * W + i] !== 2 && G.larg[j * W + i] > 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [0, 3, 4].includes(at(i + a, j + b)))) l.push([i, j]); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } const pos = [], n = Math.round(W * H / 170), dist = BR.pq ? 11 : 7.5; for (const [x, y] of l) { if (pos.length >= n) break; if (pos.some(q => Math.hypot(q[0] - x, q[1] - y) < dist)) continue; if (K.poe1(luz, x, y)) pos.push([x, y]); } p.lampioes = pos;
      // a tralha encosta na parede, em montes pequenos; nunca na frente da porta nem no meio do caminho
      const L = BR.obj.split(' ').filter(id => Props.P[id]), m = Math.round(l.length * (BR.pq ? 0.14 : 0.1)); let f = 0; for (const [x, y] of l) { if (f >= m) break; if (K.reserva.has(x + ',' + y) || !passaAinda(K, G, x, y)) continue; const id = L[Math.floor(rn() * L.length)]; if (obj(id, x, y, [0, 90, 180, 270][Math.floor(rn() * 4)])) { f++; if (rn() < 0.35) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (l.some(q => q[0] === x + a && q[1] === y + b) && passaAinda(K, G, x + a, y + b) && obj(rn() < 0.5 ? 'barril' : 'caixote', x + a, y + b)) { f++; break; } } } }
    for (const q of G.jardins) { for (let t = 0; t < q[2] * q[3] / 5; t++) { const x = q[0] + Math.floor(rn() * q[2]), y = q[1] + Math.floor(rn() * q[3]); K.reserva.delete(x + ',' + y); if (rn() < 0.3) obj('arvore', x, y); else obj(['arbusto', 'flores', 'canteiro', 'bancoPedra'][Math.floor(rn() * 4)], x, y, 0); } }
    for (const q of quintal) { const n = q.viela ? Math.floor(q.c.length / 9) : Math.ceil(q.c.length / 7), L = q.viela ? ['lixo', 'barril', 'caixote', 'cesto'] : BR.gr ? ['arvore', 'canteiro', 'arbusto', 'flores', 'bancoPedra', 'vasoGrande'] : ['varal', 'galinheiro', 'pilhaLenha', 'arvore', 'barril', 'canteiro', 'poco', 'arbusto', 'jarrosAgua', 'fornoBarro']; for (let t = 0, f = 0; t < n * 5 && f < n; t++) { const k = q.c[Math.floor(rn() * q.c.length)], x = k % W, y = (k / W) | 0; if (q.viela && !q.c.some(z => z !== k && Math.abs(z % W - x) + Math.abs(((z / W) | 0) - y) === 1 && q.c.length > 5 && K.livre(z % W, (z / W) | 0))) continue; if (q.viela && q.rua > 2) continue; if (obj(L[Math.floor(rn() * L.length)], x, y, 0)) f++; } }
    for (const a of G.agua) if (!G.molhado.every(v => v !== 2)) { const n = a.rio ? 2 : 1; for (let t = 0, f = 0; t < 30 && f < n; t++) { const i = Math.floor(rn() * (a.p.length - 1)), u = rn(), x = a.p[i][0] + (a.p[i + 1][0] - a.p[i][0]) * u, y = a.p[i][1] + (a.p[i + 1][1] - a.p[i][1]) * u; let ok = 1; for (let j = -2; j <= 2; j++) for (let z = -2; z <= 2; z++) if (Math.abs(j) + Math.abs(z) < 4 && Math.hypot(j, z) < Math.min(2.1, a.w / 2) && at(Math.floor(x + z), Math.floor(y + j)) !== 2) ok = 0; if (ok) { K.O.push(['v', r2(x), r2(y), 2]); f++; } } }
    /* ---- as luzes das casas (para a noite) ---- */
    p.luzCasa = prontas.map(q => { const s = q.ip.salas[0]; return { x: q.x + s.x + s.w / 2, y: q.y + s.y + s.h / 2, r: Math.max(3, Math.min(6, Math.max(s.w, s.h) * 0.7)) }; }).filter((_, i) => i % 5 !== 4).slice(0, 34); p.luzRua = K.lu;
    const entra = []; for (let i = 0; i < W; i++) for (const j of [0, H - 1]) if (at(i, j) === 1 && G.molhado[j * W + i] !== 2) entra.push([i, j, G.larg[j * W + i]]); for (let j = 0; j < H; j++) for (const i of [0, W - 1]) if (at(i, j) === 1 && G.molhado[j * W + i] !== 2) entra.push([i, j, G.larg[j * W + i]]); entra.sort((a, b) => b[2] - a[2] || a[0] - b[0] || b[1] - a[1]); const e1 = entra[0] || [1, 1]; const igual = entra.filter(z => z[2] === e1[2] && (z[0] === e1[0] || z[1] === e1[1]) && Math.abs(z[0] - e1[0]) + Math.abs(z[1] - e1[1]) < 8); p.chegada = (igual[igual.length >> 1] || e1).slice(0, 2);
    // o caminho livre da rua: da chegada até cada porta; o que estiver no meio sai
    { const oc = new Map(); for (const q of p.objetos) if (q.casa == null && !/^(bueiro|flores)$/.test(q.id)) { const g = Math.round((q.rot || 0) / 90) % 2, a = q.fw || q.s || 1, b = q.fh || q.s || 1; for (let y = q.y; y < q.y + (g ? a : b); y++) for (let x = q.x; x < q.x + (g ? b : a); x++) oc.set(y * W + x, q); }
      const s0 = p.chegada[1] * W + p.chegada[0], fora = new Set(); for (let volta = 0; volta < 4; volta++) { const d = new Int32Array(W * H).fill(1e6), de = new Int32Array(W * H).fill(-1), f = [s0]; d[s0] = 0; for (let a = 0; a < f.length; a++) { const k = f[a], x = k % W, y = (k / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const z = (y + j) * W + x + i, q = oc.get(z); if (at(x + i, y + j) !== 1) continue; const c = d[k] + (q && !fora.has(q) ? 1 : 0); if (c < d[z]) { d[z] = c; de[z] = k; f.push(z); } } } let mexeu = 0; for (const q of prontas) { let k = q.porta[1] * W + q.porta[0]; if (d[k] === 0 || d[k] >= 1e6) continue; for (let t = 0; k >= 0 && t < 4000; k = de[k], t++) { const z = oc.get(k); if (z && !fora.has(z)) { fora.add(z); mexeu = 1; } } } if (!mexeu) break; }
      if (fora.size) p.objetos = p.objetos.filter(q => !fora.has(q)); }
    p.cena = p.marcoRua ? p.marcoRua.slice(0, 2) : [W >> 1, H >> 1]; p.casasRua = casas.map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h, lado: q.lado, tipo: q.tipo || 'casa', porta: q.porta ? q.porta.slice(0, 2) : null })); p.quintais = quintal.map(q => ({ n: q.c.length, viela: q.viela, rua: q.rua || 0, portas: q.portas || 0 }));
    Object.defineProperty(p, '_G', { value: G, enumerable: false }); K.casas = casas; K.prontas = prontas; K.alvoRua = alvo; K.quintal = quintal; K.cob = COB; return K;
  }
  // com um objeto aqui, ainda dá para passar na rua? (sobram dois quadrados livres de través, ou um no beco)
  function passaAinda(K, G, x, y) { const w = G.larg[y * G.W + x]; if (w >= 6) return true; const liv = (a, b) => G.at(a, b) === 1 && K.livre(a, b); let h = 0, v = 0; for (const s of [-1, 1]) { for (let t = 1; t < 8 && liv(x + s * t, y); t++) h++; for (let t = 1; t < 8 && liv(x, y + s * t); t++) v++; } return Math.min(h, v) >= (w <= 2 ? 1 : 2); }
  // fecha o plano em pixel
  function fecha(K, o) { const { p } = K, C = K.C.slice(), sal = p.salas; p.salas = []; const tx = p.pintados; p.pintados = []; TK.fechaPx(K); p.salas = sal; p.pintados = tx; void C; const px = p.pxPronto; if (K.G.alto || K.G.agua.length || K.G.ilha) px.arrimo = 1; delete px.fa; if (!K.G.alto && !px.alt) delete px.alt; if (o && o.estacao === 'inverno') px.est = 'inverno'; p.ruaPx = 1; return px; }
  function gerar(o) {
    o = Object.assign({}, o); o.seed = (Math.round(Number(o.seed)) >>> 0) || 1; const K = monta(o), { p } = K; fecha(K, o); p.guardas = []; p.npcs = []; p.marcas = []; p.andares = []; delete p.guardas_; delete p.furtivo; p.lugar = 'rua'; p.tamanho = o.tamanho; p.opRua = { padrao: p.padraoRua, bairro: o.bairro }; return p;
  }
  /* a prévia: o mesmo desenho da cena, com os muros e os objetos */
  function previa(cv, p, maxW, maxH, op) {
    const cell = Math.max(5, Math.floor(Math.min((maxW || 640) / p.W, (maxH || 460) / p.H))), px = Object.assign({}, p.pxPronto, { pv: 1 }); px.o = px.o.concat(Pixelizar.murosPrevia(p, 0, 0)); const f = Desenhista.pega(px); if (!f) { cv.width = p.W * cell; cv.height = p.H * cell; const g1 = cv.getContext('2d'); g1.fillStyle = '#1b2029'; g1.fillRect(0, 0, cv.width, cv.height); return { cell }; } const k = f.width / p.W, c = document.createElement('canvas'); c.width = f.width; c.height = f.height; const g0 = c.getContext('2d'); g0.drawImage(f, 0, 0);
    for (const q of p.objetos) if (Props.P[q.id]) { try { Props.desenhar(g0, q.id, q.x, q.y, q.fw || q.s || 1, q.fh || q.s || 1, q.rot || 0, k); } catch (e) { /* um objeto estranho não para a prévia */ } } for (const te of f._tetos || []) if (te.solto) { g0.globalAlpha = 0.85; g0.drawImage(te.cv, te.ax, te.ay); g0.globalAlpha = 1; }
    cv.width = p.W * cell; cv.height = p.H * cell; const g = cv.getContext('2d'); g.imageSmoothingEnabled = cell < k; g.drawImage(c, 0, 0, cv.width, cv.height); void op; return { cell };
  }
  async function criar(p, nome, ex) {
    const guarda = Store.addScene, ps = Persist.scene, pm = Persist.meta; let sc; Store.addScene = () => {}; Persist.scene = () => {}; Persist.meta = () => {}; try { sc = await Furtividade.criar(p, String(nome || '').trim() || p.nomeRua, Object.assign({}, ex, { horaLivre: true, pixel: true })); } finally { Store.addScene = guarda; Persist.scene = ps; Persist.meta = pm; }
    luzes(sc, p, ex && ex.hora); normalizeScene(sc); Store.addScene(sc); Persist.scene(sc.id); Persist.meta(); return sc;
  }
  function luzes(sc, p, hora) { const c = sc.cell, poe = (n, l) => { for (const q of l) { const [x, y, r, cor] = Array.isArray(q) ? q : [q.x, q.y, q.r, '#ffc77a']; sc.lights.push({ id: uid('lz'), name: n, x: x * c, y: y * c, bright: r2(r * 0.4), dim: r2(r), c: cor, on: true, fl: true }); } }; poe('Luz do túnel', p.luzRua || []); if (hora === 'noite' || hora === 'breu' || hora === 'entardecer') poe('Luz da casa', p.luzCasa || []); }

  /* ---------------- a miniatura e a escolha ---------------- */
  const MINI = new Map();
  function mini(id) {
    if (MINI.has(id)) return MINI.get(id); const G = tracado(porId(id), 'medio', 1, true), { W, H } = G, por = { a: '', r: '', q: '', j: '' }, no = (l, x, y) => l.some(q => x >= q[0] && y >= q[1] && x < q[0] + q[2] && y < q[1] + q[3]); let s = `<svg viewBox="0 0 ${W} ${H}" width="92" height="75" aria-hidden="true" shape-rendering="crispEdges"><rect width="${W}" height="${H}" fill="#6b4a3a"/>`;
    const tom = (x, y) => { const k = y * W + x, v = G.cel[k]; return v === 2 ? 'a' : v === 1 ? (G.molhado[k] === 2 ? 'b' : no(G.jardins, x, y) ? 'j' : G.larg[k] >= 6 ? 'q' : 'r') : ''; }; por.b = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const t = tom(x, y); let u = x + 1; while (u < W && tom(u, y) === t) u++; if (t) por[t] += `M${x} ${y}h${u - x}v1h${x - u}z`; x = u; }
    for (const [k, c] of [['r', '#cfc7b8'], ['q', '#e6dcc4'], ['j', '#5f8a4c'], ['a', '#3f7ea6'], ['b', '#a77b4a']]) if (por[k]) s += `<path d="${por[k]}" fill="${c}"/>`;
    for (const y of G.degraus) for (const d of [0, 0.9]) s += `<rect x="0" y="${y - 0.4 + d}" width="${W}" height=".4" fill="#1d1a22"/>`; for (const x of G.degrausV) for (const d of [0, 0.9]) s += `<rect x="${x - 0.4 + d}" y="0" width=".4" height="${H}" fill="#1d1a22"/>`;
    for (const q of G.forcados) s += `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="#9a5b3c" stroke="#1d1a22" stroke-width=".5"/>`; for (const [x, y, L] of G.cob) s += `<rect x="${x - 2.4}" y="${y - 2.4}" width="4.8" height="4.8" fill="#9a5b3c"/>`; for (const q of G.telhado) s += `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" fill="#9a5b3c"/>`;
    for (const [x, y] of G.arcos) s += `<rect x="${x - 3.2}" y="${y - 0.6}" width="6.4" height="1.3" fill="#1d1a22"/>`; for (const [x, y] of G.marcos) s += `<rect x="${x - 1}" y="${y - 1}" width="2" height="2" fill="#c98a2b"/>`; s += '</svg>'; MINI.set(id, s); return s;
  }
  // o campo com as miniaturas, por grupo; st.padrao ('' = sorteia) e st.grupo ('' = de todos)
  function campo(K, st, mudou, pre) {
    const cx = h('div', { class: 'ruas-c' }), pinta = () => { const velha = cx.querySelector('.int-pls'), onde = velha ? velha.scrollTop : 0; cx.textContent = ''; const g = st.grupo || '', sel = h('select', { class: 'in', id: pre + '-grupo', 'aria-label': 'O tipo de rua', onchange: e => { st.grupo = e.target.value; if (st.padrao && st.grupo && porId(st.padrao).g !== st.grupo) st.padrao = ''; pinta(); mudou(true); } }, h('option', { value: '', text: `Todos (${PADROES.length} desenhos)` }), ...GRUPOS_R.map(([id, n]) => h('option', { value: id, text: `${n} (${PADROES.filter(p => p.g === id).length})` }))); sel.value = g;
      const card = p => h('button', { type: 'button', class: 'int-pl' + ((st.padrao || '') === p.id ? ' on' : ''), 'aria-pressed': String((st.padrao || '') === p.id), title: p.tx, 'data-rua': p.id, onclick: () => { st.padrao = p.id; pinta(); mudou(true); } }, (() => { const d = h('span', { class: 'int-pl-d' }); if (p.id) d.innerHTML = mini(p.id); else d.textContent = '?'; return d; })(), h('span', { text: p.n }));
      cx.append(sel, h('div', { class: 'int-pls', id: pre + '-pls' }, [{ id: '', n: 'Sortear', tx: 'Cada vez, um desenho diferente' }].concat(PADROES.filter(p => !g || p.g === g)).map(card)), h('p', { class: 'hint', text: st.padrao ? porId(st.padrao).tx + '.' : '"Gerar outro" troca o desenho das ruas.' })); cx.querySelector('.int-pls').scrollTop = onde; };
    pinta(); return K.field('O desenho das ruas', cx, 'stack');
  }
  const okP = v => (porId(v) ? v : ''), okG = v => (GRUPOS_R.some(z => z[0] === v) ? v : '');
  const LUGAR = { id: 'rua', n: 'Rua', aceitaEstacao: true, previaPx: true,
    padrao: () => { const o = App.opt; return { padrao: okP(o.ruaPad), grupo: okG(o.ruaGrupo), tamanho: TAMS_R[o.ruaTam] ? o.ruaTam : 'medio', bairro: BAIRROS[o.ruaBairro] ? o.ruaBairro : 'comum' }; },
    controles(st, K, mudou) {
      const m = (...a) => { App.opt.ruaPad = st.padrao; App.opt.ruaGrupo = st.grupo; App.opt.ruaTam = st.tamanho; App.opt.ruaBairro = st.bairro; mudou(...a); }, muda = (k, v) => { st[k] = v; m(true); };
      return h('div', { class: 'ger-c' }, campo(K, st, m, 'rua'), K.field('Tamanho', K.seg('rua-tam', st.tamanho, Object.keys(TAMS_R).map(k => [k, TAMS_R[k].n, null, TAMS_R[k].tx]), v => muda('tamanho', v)), 'stack'), K.field('O bairro', K.seg('rua-bairro', st.bairro, Object.keys(BAIRROS).map(k => [k, BAIRROS[k].n, null, BAIRROS[k].tx]), v => muda('bairro', v)), 'stack'));
    },
    opcoesDe: st => ({ padrao: st.padrao, grupo: st.grupo, tamanho: st.tamanho, bairro: st.bairro }), aplicarOpcoes(st, o) { if (!o) return; if (typeof o.padrao === 'string') st.padrao = okP(o.padrao); if (typeof o.grupo === 'string') st.grupo = okG(o.grupo); if (TAMS_R[o.tamanho]) st.tamanho = o.tamanho; if (BAIRROS[o.bairro]) st.bairro = o.bairro; },
    gerar: (st, comum) => gerar(Object.assign({}, st, { seed: comum && comum.seed, estilo: comum && comum.estilo, estacao: comum && comum.estacao })), previa, criar,
    resumo: p => `${p.nomeRua} · ${p.bairroRua.toLowerCase()} · ${p.W} × ${p.H} quadrados · ${p.casasRua.length} casas abertas e mobiliadas.`, nomePadrao: p => p.nomeRua,
    partes: () => [], parteEm: () => null, nomeDaParte: () => '', formaDaParte: () => [], travada: () => false, alternar: (p, parte, trava) => trava, quantasTravadas: () => 0, baseDe: () => null, travaDe: () => null,
    relevoTxt: 'Com relevo', dica: 'Escolha um desenho ou deixe em Sortear. "Gerar outro" muda as medidas, o lado e as casas.', nota: 'Sai uma cena nova, sem guardas: serve para briga, perseguição, emboscada ou conversa. Todas as casas são abertas, com os móveis. A passagem coberta tem telhado, que some quando um personagem entra. Onde há degrau, a altura é só desenho.',
    feito: sc => `"${sc.name}" criada: as portas abrem com dois cliques.` };
  return { PADROES, GRUPOS_R, TAMS_R, BAIRROS, LUGAR, tracado, monta, fecha, gerar, previa, criar, mini, campo, okP, okG, porId, luzes, passaAinda };
})();
