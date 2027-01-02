/* ---------------------------------------------------------------
   10h. GERADOR — a janela "Gerar um lugar…" (lote 7)
   Uma janela com uma aba por lugar (o Vilarejo, a Cidade, a Tribo, o Encontro, a Região livre, as Ruínas, a Masmorra e o Porto), as escolhas de cada um e, embaixo, o que vale
   para todos: o estilo (Comum, Oriental, Nórdico, Desértico, Élfico, Anão), a hora do dia, o clima da cena, a estação
   (lote 13, parte 13c: só nos lugares de fora — L.aceitaEstacao) e o relevo (as áreas de terreno com altura e as formas
   de enfeite; desligado, o lugar sai plano). A prévia
   mostra o lugar; um clique numa parte dela (uma casa, o rio, as ruas e a praça) trava a parte, e "Gerar outro"
   sorteia só o resto. A semente fica à mostra (a mesma semente, com as mesmas escolhas, dá o mesmo lugar) e o lugar
   pode ser guardado como modelo, para gerar outros parecidos (os modelos são do mestre: na mesa, vão no índice das
   cenas). Nada muda nas cenas que já existem até "Criar a cena".
   --------------------------------------------------------------- */
const Gerador = (() => {

  /* (lote 366) Os objetos da prévia em pixel, como no mapa: desenhados 4 vezes maiores, reduzidos a 8 pontos por quadrado
     (a média), a borda endurecida, e postos na prévia sem suavizar. */
  function objetosEmPixel(g, obs, ox, oy, W, H, cell) {
    const A = document.createElement('canvas'), B = document.createElement('canvas');
    A.width = W * 32; A.height = H * 32; B.width = W * 8; B.height = H * 8;
    const a = A.getContext('2d'), b = B.getContext('2d', { willReadFrequently: true });
    for (const o of obs) { try { Props.desenhar(a, o.id, o.x + ox, o.y + oy, o.w, o.h, o.rot, 32); } catch (er) { /* um objeto estranho não para a prévia */ } }
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(A, 0, 0, B.width, B.height);
    const im = b.getImageData(0, 0, B.width, B.height), D = im.data;
    for (let i = 3; i < D.length; i += 4) if (D[i]) { D[i] = D[i] < 110 ? 0 : 255; }
    b.putImageData(im, 0, 0);
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(B, 0, 0, W * cell, H * cell); g.imageSmoothingEnabled = sm;
  }
  // (lote 14, parte 14c: o Vilarejo, a Cidade, a Tribo, as Ruínas e o Porto com os arredores — Arredores.envolver)
  // (lote 49) as catacumbas, o castelo e o cemitério; (lote 53) a cena do crime — e a ordem dos grupos da janela
  const LUGARES = [Arredores.LUGARES.vila, Arredores.LUGARES.cidade, CidadeGrande.LUGAR, Ruas.LUGAR, Arredores.LUGARES.tribo, Arredores.LUGARES.porto,
    Encontro.LUGAR, Regiao.LUGAR,
    AguaPenhasco.LUGARES.lago, AguaPenhasco.LUGARES.praia, AguaPenhasco.LUGARES.penhasco, AguaPenhasco.LUGARES.desfiladeiro,      // (lote 58)
    Fortes.LUGAR, LugaresFora.CASTELO, Arredores.LUGARES.ruinas, LugaresFora.CEMITERIO, LugaresMundo.LUGAR,      // (lote 126) os lugares do mundo
    Furtividade.LUGAR_SOB,      // (lote 150) o lugar sob medida (a ficha)
    Furtividade.LUGAR_EX,      // (lote 156) o estilo por exemplo
    Interior.LUGAR,      // (lote 149) o interior (a janela "Gerar o interior" virou esta aba)
    Masmorra.LUGAR, Masmorra.LUGAR_CAT,
    LugaresFora.CRIME, Arena.LUGAR].concat(Furtividade.IDS.map(id => Furtividade.LUGARES[id]));      // (lote 121) a furtividade
  /* (lote 53) os lugares em grupos, na coluna da esquerda da janela, cada um com o desenho dele */
  const GRUPOS = [['Povoados', ['vila', 'cidade', 'cidadeGrande', 'rua', 'tribo', 'porto']], ['Sob medida', ['sobmedida', 'exemplo']], ['Por dentro', ['interior']], ['Natureza', ['encontro', 'regiao']], ['Água e penhasco', ['lago', 'praia', 'penhasco', 'desfiladeiro']], ['Fortes e ruínas', ['forte', 'castelo', 'ruinas', 'cemiterio']], ['Lugares do mundo', ['mundo116']],
    ['Subterrâneo', ['masmorra', 'catacumbas']], ['Especiais', ['crime', 'arena']], ['Furtividade', Furtividade.IDS]];
  const GLIFOS = {
    rua: 'M3 4h6v6H3zM15 4h6v6h-6zM3 15h6v5H3zM15 15h6v5h-6zM12 3v3M12 9v2.500M12 14.500v2M12 19v2M3 12.500h2M8 12.500h2M14 12.500h2M19 12.500h2',      // (lote 558)
    forte: 'M2 20h20M4 20V11h2v1.5h2V11h2v9M14 20v-9h2v1.5h2V11h2v9M9 20V6l3-3 3 3v14M11 20v-3h2v3',      // (lote 464)
    vila: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5', cidade: 'M3.5 20V9l4-3 4 3v11M11.5 20V5h5v15M16.5 20v-8h4v8M2.5 20h19',
    tribo: 'M12 4 4 20h16L12 4zM12 4v16M9.5 20 12 13l2.5 7', porto: 'M12 4v16M8 7.5h8M12 20c-4 0-7-2.5-7.5-6M12 20c4 0 7-2.5 7.5-6M12 6a1.6 1.6 0 1 0 0-.1',
    encontro: 'M5 5l14 14M19 5 5 19M5 5h3M5 5v3M19 5h-3M19 5v3', regiao: 'M3 19l6-10 4 6 2.5-3.5L21 19H3zM16.5 7a1.8 1.8 0 1 0 0-.1',
    castelo: 'M4 20V8h3v2h2.5V8h5v2H17V8h3v12H4zM10 20v-4h4v4', ruinas: 'M6 20V8h3v12M15 20v-6h3v6M5 8h5M4.5 20h15M14 11l2-3 3 1',
    cemiterio: 'M7 20v-9a5 5 0 0 1 10 0v9M5 20h14M12 9.5v5M10 11.5h4', masmorra: 'M5 20V10a7 7 0 0 1 14 0v10M5 20h14M9 20v-6h6v6M8.5 10h7',
    catacumbas: 'M12 4a6 6 0 0 0-6 6v3l2 2v3h8v-3l2-2v-3a6 6 0 0 0-6-6zM9.5 11v.1M14.5 11v.1M10.5 18v-2M13.5 18v-2', crime: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3 20.5 20.5',
    // (lote 58) o lago (a água parada com o junco), a praia (a onda na areia), o penhasco (o degrau) e o desfiladeiro (a fenda)
    lago: 'M4 14c2-3 14-3 16 0-2 3-14 3-16 0zM8 14h1.5M13 13.5h3M6.5 10V7M8 10.5V6M17 10V7.5', praia: 'M3 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2 1 3 1M3 12c3-4 7-6 12-6M15 6l2 3',
    penhasco: 'M3 7h8l1 4 1 9h8M3 7v13h18M7 11v.1M9 15v.1', desfiladeiro: 'M3 5l4 2 2 13M21 5l-4 3-2 12M9 20h6M11 9l1 2-1 3 1 3',
    cidadeGrande: 'M2 20h20M3 20V8l3-2 3 2v12M9 20V4h6v16M15 20v-9l3-2 3 2v9M11 7h2M11 10h2M11 13h2',
    interior: 'M3 20V5h18v15H3zM3 12h7M10 5v4M10 12v8M10 15h11M15 15v5M6 8h.1',
    sobmedida: 'M4 20h16M6 20v-7l5-4 5 4v7M9 20v-3h4v3M17 4l3 3-6 6-3 1 1-3 5-5z',      // (lote 150) a casa e o lápis
    exemplo: 'M3 3h7v7H3zM14 14h7v7h-7zM3 14h7v7H3zM14 3h7v7h-7zM6.5 6.5h.1M17.5 17.5h.1',      // (lote 156) os quadradinhos do exemplo
      // (lote 149) a planta por dentro (as salas)
    mundo116: 'M3 20h18M5 20V10l7-5 7 5v10M9 20v-5h6v5M12 5V2.5M10.5 3h3',          // (lote 126) o templo
    arena: 'M3 9c0-2 4-3.5 9-3.5S21 7 21 9v7c0 2-4 3.5-9 3.5S3 18 3 16V9zM3 9c0 2 4 3.5 9 3.5S21 11 21 9M7 12v6M12 12.5v7M17 12v6',
    // (lote 121) a furtividade: a mansão (a casa grande com o muro), a fortaleza (a torre com as ameias), a guilda (o cofre),
    // o acampamento (a barraca e o fogo), as ruas (as casas e o lampião) e a torre de guarda (a torre e o olho)
    mansao: 'M3 20h18M5 20v-8l7-5 7 5v8M9.5 20v-4h5v4M8 13h.1M16 13h.1M2.5 20v-3h2M21.5 20v-3h-2',
    casarao: 'M2 20h20M4 20v-7l5-4 5 4v7M7 20v-3h4v3M16 20v-5h5v5M16 15l2.5-2 2.5 2M18 8c0-2 2-3 3-3-1 2-1 4-3 4',      // (lote 146) o casarão (a casa e a estufa, com a folha)
    fortaleza: 'M5 20V9h2.5v2H10V9h4v2h2.5V9H19v11H5zM10.5 20v-4.5h3V20M3 20h18',
    guilda: 'M4 5h16v14H4zM12 12m-3.5 0a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M12 8.5V12l2 1.5M7 8h.1M17 16h.1',
    acampamento: 'M3 19 10 6l7 13H3zM10 6v13M8 19l2-5 2 5M17.5 19c0-1.5 1-2 1-3.2.8.6 2 1.8 2 3.2M16 19h6',
    ruas: 'M3 20V11l4-3 4 3v9M13 20v-7l4-3 4 3v7M2 20h20M7 20v-3M17 20v-3M12 4v3M10.8 4h2.4',
    torre: 'M8 20V9h8v11M7 9h10V6h-2v1.5h-2V6h-2v1.5H9V6H7zM10.5 20v-3h3v3M5 20h14M12 12.5a1.5 1 0 1 0 .1 0',
  };
  const glifo = id => { const NS = 'http://www.w3.org/2000/svg', v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('width', '18'); v.setAttribute('height', '18'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('class', 'ger-gl'); const pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', GLIFOS[id] || GLIFOS.vila); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', 'currentColor'); pa.setAttribute('stroke-width', '1.7'); pa.setAttribute('stroke-linecap', 'round'); pa.setAttribute('stroke-linejoin', 'round'); v.append(pa); return v; };
  // os blocos da coluna da direita: o que está aberto fica lembrado (nos testes, tudo aberto)
  const tudoAberto = (() => { try { return localStorage.getItem('tinycats:testes-tudo-aberto') === '1'; } catch (e) { return false; } })();
  const blocoAberto = k => tudoAberto || (App.opt.genAbertos && typeof App.opt.genAbertos === 'object' && k in App.opt.genAbertos ? !!App.opt.genAbertos[k] : k === 'lugar');
  const novaSemente = () => 1 + Math.floor(Math.random() * 2147483000);
  const lugar = id => LUGARES.find(l => l.id === id) || null;
  const EH_ENC = id => id === 'encontro' || id === 'arena';      // (lote 560) o nome leva a data, e a cena nasce na aba Encontros
  const modelos = () => Proj.normModelos(Store.S.prefs.modelos);
  const guardarModelos = lista => { Store.S.prefs.modelos = Proj.normModelos(lista); Persist.meta(); };
  let aberta = null;
  /* (lote 48) sem clima escolhido, o lugar ganha o ambiente da estação (folhas secas no outono, pétalas na primavera) e a
     masmorra, a poeira no ar. Escolher "Nenhum" depois, na aba Cena, tira. */
  const climaDe = l => comumAtual.clima || (l.aceitaEstacao && comumAtual.estacao === 'outono' ? 'folhas' : l.aceitaEstacao && comumAtual.estacao === 'primavera' ? 'petalas' : l.id === 'masmorra' ? 'poeira' : '');
  let comumAtual = { clima: '', estacao: 'verao' };                                       // (a janela aberta, para os testes: a aba, o estado e o plano)

  /* Desenha um cadeado pequeno em (x, y) (o canto de cima, à esquerda, da marca). */
  function cadeado(g, x, y, s) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(20,16,10,0.85)'; g.beginPath(); g.arc(s * 0.5, s * 0.55, s * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f3d28a'; g.lineWidth = Math.max(1.5, s * 0.14); g.beginPath(); g.arc(s * 0.5, s * 0.42, s * 0.22, Math.PI, 0); g.stroke();
    g.fillStyle = '#e6ab4f'; g.fillRect(s * 0.18, s * 0.42, s * 0.64, s * 0.5);
    g.fillStyle = '#3a2a12'; g.fillRect(s * 0.46, s * 0.55, s * 0.08, s * 0.2);
    g.restore();
  }
  // o desenho de uma parte (em quadrados) na prévia: o contorno, o círculo ou a linha grossa
  function caminho(g, f, cell) {
    g.beginPath();
    if (f.k === 'circ') g.arc(f.x * cell, f.y * cell, f.r * cell, 0, Math.PI * 2);
    else f.pts.forEach(([x, y], i) => (i ? g.lineTo(x * cell, y * cell) : g.moveTo(x * cell, y * cell)));
    if (f.k === 'poli') g.closePath();
  }
  // onde vai o cadeado da parte: no canto da casa, no meio da praça, no meio do rio
  function ancora(f) {
    if (f.k === 'circ') return [f.x, f.y];
    if (f.k === 'poli') return [Math.min(...f.pts.map(p => p[0])), Math.min(...f.pts.map(p => p[1]))];
    const p = f.pts[Math.floor(f.pts.length / 2)];
    return [p[0], p[1]];
  }

  /* (lote 7, parte 5a) A chave dos eventos do Mapa-múndi: os nomes deles e o que levam para a cena. */
  function textoEventos(ev) {
    const leva = [];
    if (ev.seco) leva.push('o chão seco');
    for (const k of ev.fx) leva.push('a zona ' + FX.P[k].n + ' cobrindo a cena');
    return 'Com os eventos do Mapa-múndi' + (ev.nomes.length ? ' (' + ev.nomes.join(', ') + ')' : '') + ': ' + leva.join(' e ');
  }
  // as zonas dos eventos cobrindo a cena toda (leves: o véu e o contorno), à mostra para todos; um passo de criar
  function cobrirComZonas(sc, fxs) {
    const c = sc.cell, W = sc.cols, H = sc.rows;
    for (const k of fxs) sc.effects.push({ id: uid('fx'), fx: k, k: 'circ', x: W * c / 2, y: H * c / 2, r: Math.ceil(Math.hypot(W, H) / 2) + 1, w: 1, rw: 2, rh: 2, ang: 0, dir: 0, pow: 0.6, token: null, gm: false, leve: true, by: null, seed: 1 + Math.floor(Math.random() * 997), dur: 0, dur0: 0, at: null, apply: null });
    normalizeScene(sc); Persist.scene(sc.id);
  }
  /* Abre a janela. lugarId: a aba que abre ('vila'); pre: escolhas que já vêm feitas ({ op, estilo, hora, clima, relevo }) e,
     quando quem pede é o Mapa-múndi, o nome da cena (nome) e o id que ela vai ter (id: o marcador do mapa já leva a ele). */
  function abrir(lugarId, pre) {
    if (!isGM()) return;
    const K = UI.kit, { field, seg, btn, note, iconBtn } = K;
    let L = lugar(lugarId) || lugar(App.opt.genLugar) || LUGARES[0];
    const comum = { estilo: Estilos.valido(App.opt.genEstilo), hora: TONES.some(t => t.id === App.opt.genHora) ? App.opt.genHora : 'dia', clima: WEATHERS.some(w => w[0] === App.opt.genClima) ? App.opt.genClima : '', relevo: App.opt.genRelevo !== false, pixel: !window.__semPixelTeste,      // (lote 265) só pixel: o desenho pintado antigo saiu do gerador (fica só para os testes antigos)
 estacao: Estacoes.valida(App.opt.genEstacao) };
    comumAtual = comum;
    const lembrarComum = () => { App.opt.genEstilo = comum.estilo; App.opt.genHora = comum.hora; App.opt.genClima = comum.clima; App.opt.genRelevo = comum.relevo; App.opt.genEstacao = comum.estacao; App.opt.genLugar = L.id; };
    // (lote 13, parte 13c) a estação vai só para os lugares de fora (os outros não a conhecem)
    const comEstacao = (l, o) => (l.aceitaEstacao ? Object.assign(o, { estacao: comum.estacao }) : o);
    // o estado de cada aba (as escolhas, a semente, o que está travado e o plano na tela): trocar de aba não perde nada
    const estados = {};
    const estadoDe = l => estados[l.id] || (estados[l.id] = { op: l.padrao(), seed: novaSemente(), trava: null, base: null, plano: null });
    if (pre && typeof pre === 'object') {
      if (pre.op) L.aplicarOpcoes(estadoDe(L).op, pre.op);
      if (Number.isInteger(pre.semente) && pre.semente >= 1) estadoDe(L).seed = pre.semente;      // (lote 149: o prédio da cidade)
      if (pre.estilo) comum.estilo = Estilos.valido(pre.estilo);
      if (TONES.some(t => t.id === pre.hora)) comum.hora = pre.hora;
      comum.sol = Number.isFinite(pre.sol) ? { h: comum.hora, v: clamp(Math.round(pre.sol), 1, 10) } : null;      // (lote 490) o tempo do dia do Mapa-múndi
      if (WEATHERS.some(w => w[0] === pre.clima)) comum.clima = pre.clima;
      if (typeof pre.relevo === 'boolean') comum.relevo = pre.relevo;
      if (Estacoes.LISTA.some(e => e[0] === pre.estacao)) comum.estacao = pre.estacao;
    }
    /* (lote 7, parte 5a) o que os eventos do Mapa-múndi levam para a cena (o clima e a hora já vêm nas escolhas de baixo):
       o chão seco (a seca) e as zonas que cobrem a cena (a Lua de sangue, a Névoa de espíritos). Uma chave tira. */
    const evPedido = pre && typeof pre === 'object' && (pre.seco === true || (Array.isArray(pre.fx) && pre.fx.some(k => FX.P[k])))
      ? { seco: pre.seco === true, fx: (Array.isArray(pre.fx) ? pre.fx : []).filter(k => FX.P[k]).slice(0, 4), nomes: (Array.isArray(pre.eventos) ? pre.eventos : []).filter(x => typeof x === 'string').slice(0, 6) } : null;
    comum.comEventos = !!evPedido;
    // o que vale em cada aba: o chão seco só onde o gerador sabe secar (L.aceitaSeco: o Encontro); lá embaixo
    // (L.semHora: a masmorra), nada
    const evDaAba = l => !evPedido || l.semHora ? null : { seco: evPedido.seco && !!l.aceitaSeco, fx: evPedido.fx, nomes: evPedido.nomes };
    const temEv = l => { const e = evDaAba(l); return !!e && (e.seco || e.fx.length > 0); };
    const usaEv = l => comum.comEventos && temEv(l);
    /* (lote 14, parte 14a) O hexágono do Mapa-múndi ("Gerar a cena aqui"): o chão dele e dos vizinhos nas bordas, o rio e
       os caminhos do mapa pelos pontos certos — nas abas que aceitam (o Encontro, nos terrenos de chão de bioma, e a
       Região livre). Uma chave tira. As outras abas também vêm preenchidas (pre.ops: a Região livre com o bioma, a água e
       o caminho do hexágono), sem mexer no que a janela lembra para a próxima vez. */
    const hexPedido = pre && typeof pre === 'object' ? HexCena.valida(pre.hex) : null;
    const mundoPedido = MundoCena.valida(pre);      // (lote 155) o reino, o que está por perto e os eventos do Mapa-múndi
    // (lote 18) o campo de batalha (da janela da Batalha do Mapa-múndi): os dois exércitos e os soldados por bloco
    const campoPedido = pre && typeof pre === 'object' && pre.campo ? Campo.valida(pre.campo) : null;
    comum.campoPor = campoPedido ? campoPedido.por : 100;
    comum.comHex = !!hexPedido;
    // (lote 14, parte 14b) as marcas da guerra do hexágono: os botões no bloco dele (de começo, todas — menos o exército
    // escondido no mapa)
    comum.guerra = hexPedido && hexPedido.guerra ? MarcasGuerra.padrao(hexPedido.guerra) : null;
    const hexDaAba = l => (hexPedido && l.aceitaHex && l.aceitaHex(estadoDe(l).op, hexPedido) ? hexPedido : null);
    const usaHex = l => (comum.comHex ? hexDaAba(l) : null);
    const comHex = (l, o) => { const hx = usaHex(l); return hx ? Object.assign(o, { hex: hx }, hx.guerra ? { guerra: comum.guerra } : null) : o; };
    if (pre && pre.ops && typeof pre.ops === 'object') {
      const lembrado = Object.assign({}, App.opt);
      for (const id of Object.keys(pre.ops)) { const l = lugar(id); if (l && l !== L && pre.ops[id] && typeof pre.ops[id] === 'object') l.aplicarOpcoes(estadoDe(l).op, pre.ops[id]); }
      for (const k of Object.keys(App.opt)) if (!(k in lembrado)) delete App.opt[k];
      Object.assign(App.opt, lembrado);
    }
    // (lote 14, parte 14c) os lugares com os arredores vêm preenchidos pelo hexágono: o rio (de onde vem e para onde vai) e
    // os portões nas direções dos caminhos do mapa — sem mexer no que a janela lembra
    if (hexPedido && HexCena.aceita(hexPedido)) for (const l of LUGARES) if (l.preencherHex) l.preencherHex(estadoDe(l).op, hexPedido);
    // (lote 53) o caso do Escudo do mestre que pediu esta janela: o bloco "Mistério" já vem ligado nele
    if (pre && typeof pre.misterio === 'string') { App.opt.genMist = true; App.opt.genMistCaso = pre.misterio; }
    let nomeMexido = !!(pre && typeof pre.nome === 'string' && pre.nome.trim()), foco = -1, sobre = null, modeloNovo = false;
    const idPedido = pre && typeof pre.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(pre.id) ? pre.id : null;
    const cv = h('canvas', { class: 'ger-cv', id: 'ger-prev', width: 640, height: 460, tabindex: 0, 'data-focus': '', 'data-enter': 'proprio', 'aria-label': 'Prévia do lugar. Clique numa parte para travar; com o teclado, as setas escolhem a parte e Enter trava.' });
    const fundo = document.createElement('canvas');
    let cell = 10;
    const ctl = h('div', { class: 'ger-blocos' }), abas = h('div', { class: 'ger-ab' }), resumo = h('p', { class: 'note', id: 'ger-resumo', role: 'status' }), dica = h('p', { class: 'note ger-dica', id: 'ger-dica' });
    const inNome = h('input', { id: 'ger-nome', class: 'in', type: 'text', maxlength: 60, autocomplete: 'off', 'aria-label': 'Nome da cena', oninput: () => { nomeMexido = true; } });
    if (nomeMexido) inNome.value = pre.nome.trim().slice(0, 60);
    const inSemente = h('input', { id: 'ger-semente', class: 'in num', type: 'number', min: 1, max: 2147483647, step: 1, 'data-enter': 'proprio', 'aria-label': 'A semente do sorteio',
      title: 'A mesma semente, com as mesmas escolhas, dá o mesmo lugar',
      onchange: () => { const v = Math.round(Number(inSemente.value)); if (v >= 1 && v <= 2147483647) { const E = estadoDe(L); E.base = E.plano ? L.baseDe(E.plano) : null; E.seed = v; if (E.op) E.op.variantes = null; refazer(); } else inSemente.value = estadoDe(L).seed; },
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); inSemente.dispatchEvent(new Event('change')); } } });
    const btOutro = btn('Gerar outro', () => { const E = estadoDe(L); E.base = E.plano ? L.baseDe(E.plano) : null; E.seed = novaSemente(); if (E.op) E.op.variantes = null; refazer(); }, { icon: 'reset', id: 'ger-outro', title: 'Sorteia de novo, com as mesmas escolhas; o que está travado fica igual' });
    const btSoltar = btn('Soltar tudo', () => soltarTudo(), { icon: 'unlock', id: 'ger-soltar', title: 'Solta todas as partes travadas (o lugar na tela não muda)' });
    const md = h('div', { class: 'ger-md', id: 'ger-md' }), nota = note(L.nota);

    /* ---- a prévia e as partes ---- */
    const partes = () => (estadoDe(L).plano ? L.partes(estadoDe(L).plano) : []);
    function desenhar() {
      const E = estadoDe(L), p = E.plano;
      if (!p) return;
      if (cv.width !== fundo.width || cv.height !== fundo.height) { cv.width = fundo.width; cv.height = fundo.height; }
      const g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height); g.drawImage(fundo, 0, 0);
      // a hora do dia escolhida tinge a prévia (como na cena) — menos no lugar sem hora (a masmorra, lá embaixo)
      const tom = L.semHora ? null : TONES.find(t => t.id === comum.hora);
      if (tom && tom.tint) { g.fillStyle = tom.tint; g.fillRect(0, 0, cv.width, cv.height); if (tom.id === 'breu') { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, cv.width, cv.height); } }
      const marcar = (parte, modo) => {
        const fs = L.formaDaParte(p, parte);
        g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
        for (const f of fs) {
          caminho(g, f, cell);
          if (f.k === 'linha') {
            g.strokeStyle = modo === 'trava' ? 'rgba(230,171,79,0.35)' : 'rgba(255,255,255,0.22)'; g.lineWidth = (f.hw * 2 + 0.4) * cell; g.stroke();
          } else { g.fillStyle = modo === 'trava' ? 'rgba(230,171,79,0.22)' : 'rgba(255,255,255,0.16)'; g.fill(); }
          if (f.k !== 'linha') { g.strokeStyle = modo === 'trava' ? '#e6ab4f' : '#ffffff'; g.lineWidth = Math.max(2, cell * 0.2); g.setLineDash(modo === 'trava' ? [] : [Math.max(3, cell * 0.4), Math.max(3, cell * 0.3)]); g.stroke(); g.setLineDash([]); }
        }
        g.restore();
        if (modo === 'trava' && fs.length) { const [ax, ay] = ancora(fs[0]), s = Math.max(10, cell * 0.9); cadeado(g, ax * cell + 2, ay * cell + 2, s); }
      };
      if (Desenhista.esperando()) { g.save(); g.font = '600 15px system-ui, sans-serif'; const tx = 'Desenhando em pixel…', w = g.measureText(tx).width + 24; g.fillStyle = 'rgba(10,12,18,0.86)'; g.fillRect(8, cv.height - 40, w, 30); g.fillStyle = '#f3ead2'; g.textBaseline = 'middle'; g.fillText(tx, 20, cv.height - 25); g.restore(); }
      for (const parte of partes()) if (L.travada(p, parte)) marcar(parte, 'trava');
      const alvo = sobre || (foco >= 0 ? partes()[foco] : null);
      if (alvo) marcar(alvo, 'sobre');
    }
    function mostrarDica() {
      const E = estadoDe(L), p = E.plano, alvo = sobre || (foco >= 0 ? partes()[foco] : null);
      dica.textContent = alvo && p ? `Clique para ${L.travada(p, alvo) ? 'soltar' : 'travar'} ${L.nomeDaParte(p, alvo)}.` : L.dica || 'Clique numa parte da prévia (uma casa, o rio, as ruas e a praça) para travar: ela fica igual quando você gera outro.';
      cv.classList.toggle('parte', !!sobre);
    }
    function mostrarResumo() {
      const E = estadoDe(L), p = E.plano, n = L.quantasTravadas(p);
      resumo.textContent = L.resumo(p) + Trama.resumo(p) + (n ? ` ${n === 1 ? 'Uma parte travada' : n + ' partes travadas'}.` : '') + (p.soltas ? ` ${p.soltas === 1 ? 'Uma casa travada não coube e saiu' : p.soltas + ' casas travadas não couberam e saíram'}.` : '');
      btSoltar.disabled = !n;
    }
    /* (lote 593) gerar e pintar se separaram: o lugar sai na hora, com o desenho simples, e a pintura em pixel vem do ajudante (o
       Desenhista). Quando ela chega, só a pintura é refeita, com o mesmo plano */
    const PLANOS = new WeakMap(); let repinta = 0;
    const avisou = () => { if (!cv.isConnected || repinta) return; repinta = requestAnimationFrame(() => { repinta = 0; const E = estadoDe(L); if (E.plano && E.plano === pintado) Desenhista.naPrevia(pintaPlano, avisou); }); };
    let pintado = null;
    function refazer() {
      const E = estadoDe(L);
      if (Zonas.vale(L)) E.op.zonas = Zonas.de(L.id);      // (lote 154) as zonas desenhadas à mão
      E.plano = L.gerar(E.op, comHex(L, comEstacao(L, { estilo: comum.estilo, seed: E.seed, trava: E.trava, base: E.base, seco: usaEv(L) && evDaAba(L).seco })));
      E.trava = L.travaDe(E.plano);                // (o que não coube sai da trava)
      if (Zonas.vale(L) && L.id !== 'masmorra' && E.op.zonas && E.op.zonas.length) { try { Zonas.pos(E.plano, E.op.zonas); } catch (e) { console.error(e); } }
      if (Trama.vale(L, E.op) && Trama.prefs().on && !E.plano.semGuardas) { try { Trama.tecer(E.plano, Trama.prefs()); } catch (e) { console.error(e); } }      // (lote 152) a história da missão
      sobre = null; foco = -1; pintado = E.plano; Desenhista.naPrevia(pintaPlano, avisou, true);
      inSemente.value = E.seed;
      if (!nomeMexido) inNome.value = CenasJanela.nomeNovo(L.nomePadrao(E.plano), EH_ENC(L.id));
      nota.textContent = L.nota;                    // (lote 149: a nota que depende do plano, como a do Interior)
    }
    function pintaPlano() {
      const E = estadoDe(L);
      let rp = null;
      try { rp = L.previa(fundo, E.plano, 640, 460, { relevo: comum.relevo }); cell = rp.cell; } catch (e) { console.error(e); }
      // (lote 539) com andares, a prévia em pixel desenha o andar escolhido (antes, sempre o térreo)
      const VER = (L.andarDaPrevia && L.andarDaPrevia(E.plano)) || E.plano;
      // (lote 252) a prévia em pixel: o mesmo plano, desenhado como vai ficar (e as paredes por cima)
      if (rp && !L.previaPx && !(VER && VER.pxPronto) && comum.pixel && Pixelizar.vale(L, VER)) {
        // (lote 275) a prévia do lugar desenha no tamanho dela (o interior com a margem em volta): o desenho volta para
        // 12 pontos por quadrado antes de ser lido, e a imagem em pixel cobre a prévia inteira, com a margem
        const pelaPrevia = (q, c) => {
          const cv = document.createElement('canvas'), r = L.previa(cv, q, q.W * c * 3, q.H * c * 3, { relevo: false }), cp = (r && r.cell) || c;
          if (cp === c) return cv;
          const o = document.createElement('canvas'); o.width = Math.round(cv.width / cp * c); o.height = Math.round(cv.height / cp * c);
          const go = o.getContext('2d'); go.imageSmoothingEnabled = true; go.drawImage(cv, 0, 0, o.width, o.height); return o;
        };
        try { const g = fundo.getContext('2d'), pint = L.pintarPx && !VER.arredores ? L.pintarPx : VER.arredores ? pelaPrevia
            : L.id === 'vila' ? (q, c) => Vila.pintar(q, c) : L.id === 'cidade' ? (q, c) => Cidade.pintar(q, c, false)
            : !Array.isArray(VER.chao) ? pelaPrevia : null,      // (lote 514) o pintor do Encontro só entende o plano que tem 'chao': os outros iam para ele e saía só grama
            pl0 = PLANOS.get(VER) || Pixelizar.planoSeguro(VER, pint), pl = Object.assign({}, pl0, { o: (pl0.o || []).slice() }); PLANOS.set(VER, pl0); if (pl.falhou) throw new Error('o plano em pixel de ' + L.id + ' falhou: fica o desenho simples');
          // as paredes do plano (o interior) viram os muros de pedra na prévia, com as portas em azul por cima
          const mx = (pl.W - VER.W) / 2, my = (pl.H - VER.H) / 2, PAR = Array.isArray(VER.paredes) && pl.muros ? VER.paredes.filter(w => w && w.x1 != null) : [];
          const soltas = PAR.some(w => w.k);      // (lote 514) as paredes com tipo (a casa sob medida, a masmorra…): só o muro vira pedra, sem a moldura da casa
          if (soltas) pl.o = pl.o.concat(Pixelizar.murosPrevia(VER, mx, my));
          else if (PAR.length) {
            pl.o = pl.o.concat(PAR.map(w => ['M', w.x1 + mx, w.y1 + my, w.x2 + mx, w.y2 + my, 0.62]));
            const X1 = mx + VER.W, Y1 = my + VER.H;      // a volta da casa
            if (VER.vazios) for (const w of Interior.paredesFora(VER)) pl.o.push(['M', w.x1 + mx, w.y1 + my, w.x2 + mx, w.y2 + my, 0.62]);      // (lote 556) com contorno
            else pl.o.push(['M', mx, my, X1, my, 0.62], ['M', X1, my, X1, Y1, 0.62], ['M', X1, Y1, mx, Y1, 0.62], ['M', mx, Y1, mx, my, 0.62]);
          }
          // (lote 368) as casas abertas (o vilarejo, o povoado): as paredes viram muros na prévia, e os móveis vão por cima
          const qA = VER.arredores && VER.lugar ? VER.lugar : VER, aA = qA !== VER ? Number(VER.a) || 0 : 0, movA = [];
          if (!PAR.length) for (const k of (qA.casas || []).concat(qA.predios || [])) {
            if (!k || !(k.aberto || (Array.isArray(k.moveis) && k.moveis.length)) || k.soDesenho || k.desenho) continue;
            try { for (const w of Estilos.paredesDaCasa(k)) if (!w.k || w.k === 'wall') pl.o.push(['M', w.x1 + mx + aA, w.y1 + my + aA, w.x2 + mx + aA, w.y2 + my + aA, 0.5]); } catch (er) { /* a casa estranha fica sem muro */ }
            for (const m of k.moveis || []) if (m && Props.P[m.id]) movA.push({ id: m.id, x: m.x + aA, y: m.y + aA, w: m.fw || m.s || 1, h: m.fh || m.s || 1, rot: m.rot || 0 });
          }
          const pc = Desenhista.pega(pl); if (pc) { g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, pl.W * cell, pl.H * cell);
          if (L.id === 'cidade' && VER.modo === 'bairros') Cidade.tomNaPrevia(g, VER, cell);      // (lote 427)
          // (lote 342) os móveis e os objetos do plano, por cima do chão em pixel (antes ficavam escondidos embaixo)
          if (L.objetosPrevia && typeof Props !== 'undefined') { const ox = L.margemPx != null ? L.margemPx : mx, oy = L.margemPx != null ? L.margemPx : my, obs = L.objetosPrevia(VER).filter(o => o && Props.P[o.id]); if (obs.length) objetosEmPixel(g, obs, ox, oy, pl.W, pl.H, cell); }
          if (movA.length && typeof Props !== 'undefined') objetosEmPixel(g, movA, mx, my, pl.W, pl.H, cell);      // (lote 366: em pixel, como no mapa)
          if (L.marcasPx && !VER.arredores) { g.save(); g.translate(mx * cell, my * cell); try { L.marcasPx(g, VER, cell); } finally { g.restore(); } }      // (lote 514) as portas, os guardas, as rotas, o alvo, as entradas e os andares
          if (PAR.length && !soltas) { g.lineCap = 'round'; g.strokeStyle = '#7fd1ff'; g.lineWidth = Math.max(2, cell * 0.22); for (const d of [VER.porta, VER.fundos].concat(PAR.map(w => w.porta))) if (d && d.x1 != null) { g.beginPath(); g.moveTo((d.x1 + mx) * cell, (d.y1 + my) * cell); g.lineTo((d.x2 + mx) * cell, (d.y2 + my) * cell); g.stroke(); } } g.imageSmoothingEnabled = true; if (!pint) Encontro.motor.previaSobre(g, VER, cell, { relevo: comum.relevo }); } } catch (e) { console.error(e); }
      }
      if (Erosao.MAPAS.has(E.plano)) { try { Erosao.sombrear(fundo.getContext('2d'), E.plano, cell); } catch (e) { console.error(e); } }      // (lote 156) o relevo gasto pela água
      if (Tempo.vale(L)) { try { Tempo.previa(fundo.getContext('2d'), E.plano, cell); } catch (e) { console.error(e); } }      // (lote 153) o tempo, por baixo dos números da história
      if (E.plano.trama && !(rp && rp.trama)) Trama.desenhar(fundo.getContext('2d'), E.plano, cell);
      if (Zonas.vale(L) && E.op.zonas && E.op.zonas.length) Zonas.desenhar(fundo.getContext('2d'), E.op.zonas, cell);      // (lote 154)
      desenhar(); mostrarDica(); mostrarResumo();
    }
    function alternar(parte) {
      const E = estadoDe(L);
      if (!E.plano || !parte) return;
      E.trava = L.alternar(E.plano, parte, E.trava);
      desenhar(); mostrarDica(); mostrarResumo();
    }
    function soltarTudo() {
      const E = estadoDe(L);
      if (!E.plano) return;
      for (const parte of partes()) if (L.travada(E.plano, parte)) E.trava = L.alternar(E.plano, parte, E.trava);
      E.trava = null;
      desenhar(); mostrarDica(); mostrarResumo();
    }
    // o ponto do mouse em quadrados do plano (a prévia fica centrada na caixa dela, sem esticar)
    const parteNoPonto = e => {
      const E = estadoDe(L), r = cv.getBoundingClientRect();
      if (!E.plano || !r.width || !cv.width) return null;
      const k = Math.min(r.width / cv.width, r.height / cv.height), ox = (r.width - cv.width * k) / 2, oy = (r.height - cv.height * k) / 2;
      return L.parteEm(E.plano, (e.clientX - r.left - ox) / k / cell, (e.clientY - r.top - oy) / k / cell);
    };
    cv.addEventListener('pointermove', e => { const pt = parteNoPonto(e); if (pt !== sobre) { sobre = pt; foco = -1; desenhar(); mostrarDica(); } });
    cv.addEventListener('pointerleave', () => { if (sobre) { sobre = null; desenhar(); mostrarDica(); } });
    // (lote 154) o mouse em quadrados do plano; clicar num cômodo (sem parte) sorteia outra versão dele
    const noPlano = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / cv.width, r.height / cv.height), ox = (r.width - cv.width * k) / 2, oy = (r.height - cv.height * k) / 2; return [(e.clientX - r.left - ox) / k / cell, (e.clientY - r.top - oy) / k / cell]; };
    const comodoNoPonto = e => { const E = estadoDe(L), p = E.plano; if (!p || !(L.furtivo || L.id === 'sobmedida') || !Array.isArray(p.salas)) return null; const [x, y] = noPlano(e); return p.salas.find(q => q.papel && q.papel !== 'corredor' && x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h) || null; };
    cv.addEventListener('click', e => {
      const pt = parteNoPonto(e);
      if (pt) { alternar(pt); return; }
      const q = comodoNoPonto(e);
      if (!q) return;
      const E = estadoDe(L), k = Furtividade.chaveSala({ p: { nivel: 0 } }, q);
      E.op.variantes = Object.assign({}, E.op.variantes || {}, { [k]: ((E.op.variantes || {})[k] || 0) + 1 });
      refazer();
      UI.toast(`Outra versão: ${(PlantaAndares.NOMES[q.papel] || q.papel).toLowerCase()}. O resto ficou igual.`, { key: 'ger-var' });
    });
    cv.classList.toggle('desenhando', Zonas.ativo());
    Zonas.prender(cv, noPlano, () => L.id, vivo => { desenhar(); if (vivo) Zonas.desenhar(cv.getContext('2d'), [], cell, vivo); }, () => { pintar(); refazer(); });
    cv.addEventListener('keydown', e => {
      const ps = partes();
      if (!ps.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { foco = (foco + 1) % ps.length; sobre = null; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { foco = (foco - 1 + ps.length) % ps.length; sobre = null; }
      else if ((e.key === 'Enter' || e.key === ' ') && foco >= 0) { e.preventDefault(); e.stopPropagation(); alternar(ps[foco]); return; }
      else return;
      e.preventDefault(); desenhar(); mostrarDica();
    });
    cv.addEventListener('blur', () => { if (foco >= 0) { foco = -1; desenhar(); mostrarDica(); } });

    /* ---- os modelos ---- */
    function pintarModelos(focoId) {
      const lista = modelos();
      if (modeloNovo) {
        const inM = h('input', { id: 'ger-modelo-nome', class: 'in', type: 'text', maxlength: 40, autocomplete: 'off', 'data-enter': 'proprio', 'data-esc': 'proprio', placeholder: 'Nome do modelo', 'aria-label': 'Nome do modelo',
          onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); guardarModelo(inM.value); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); modeloNovo = false; pintarModelos('ger-guardar'); } } });
        md.replaceChildren(inM, btn('Guardar', () => guardarModelo(inM.value), { kind: 'small', id: 'ger-modelo-ok' }), btn('Cancelar', () => { modeloNovo = false; pintarModelos('ger-guardar'); }, { kind: 'small', id: 'ger-modelo-nao' }));
        inM.value = inNome.value.trim().slice(0, 40);
        setTimeout(() => { inM.focus(); inM.select(); }, 0);
        return;
      }
      const sel = h('select', { id: 'ger-modelo', class: 'in', 'aria-label': 'Abrir um modelo guardado', disabled: !lista.length, value: '',
        onchange: e => { const v = e.target.value; e.target.blur(); if (v) abrirModelo(v); } },
        h('option', { value: '', text: lista.length ? 'Abrir um modelo…' : 'Nenhum modelo guardado' }),
        ...lista.map(m => h('option', { value: m.id, text: m.nome + (lugar(m.lugar) && LUGARES.length > 1 ? ' · ' + lugar(m.lugar).n : '') })));
      md.replaceChildren(...[sel,
        btn('Guardar como modelo', () => { if (modelos().length >= 30) { UI.toast('Já são 30 modelos: apague um para guardar outro.'); return; } modeloNovo = true; pintarModelos(); }, { icon: 'plus', kind: 'small', id: 'ger-guardar', title: 'Guarda as escolhas, a semente e as partes travadas, para gerar outros parecidos' }),
        lista.length ? iconBtn('trash', 'Apagar um modelo…', () => apagarModeloMenu(), { size: 15, id: 'ger-apagar' }) : null].filter(Boolean));
      if (focoId) { const n = document.getElementById(focoId); if (n) n.focus(); }
    }
    function guardarModelo(nome) {
      nome = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!nome) { UI.toast('Dê um nome ao modelo.'); return; }
      const E = estadoDe(L), lista = modelos();
      const m = { id: uid('md'), nome, lugar: L.id, o: comEstacao(L, Object.assign(L.opcoesDe(E.op), { estilo: comum.estilo, hora: comum.hora, clima: comum.clima, relevo: comum.relevo })), seed: E.seed, trava: L.travaDe(E.plano) };
      guardarModelos(lista.concat([m]));
      modeloNovo = false; pintarModelos('ger-guardar');
      UI.toast(`Modelo "${nome}" guardado: as escolhas, a semente ${E.seed} e as partes travadas.`, { action: 'Desfazer', run: () => { guardarModelos(modelos().filter(x => x.id !== m.id)); if (md.isConnected) pintarModelos(); } });
    }
    function abrirModelo(id) {
      const m = modelos().find(x => x.id === id), l = m && lugar(m.lugar);
      if (!m || !l) { UI.toast('Esse modelo é de um lugar que esta janela não gera.'); pintarModelos(); return; }
      const antes = { L, comum: Object.assign({}, comum), E: JSON.parse(JSON.stringify(Object.assign({}, estadoDe(l), { plano: null }))) };
      L = l;
      const E = estadoDe(L);
      L.aplicarOpcoes(E.op, m.o, { modelo: true });                 // (lote 13, parte 13b: o modelo de antes do chão novo fica no de antes)
      comum.estilo = Estilos.valido(m.o.estilo);
      if (TONES.some(t => t.id === m.o.hora)) comum.hora = m.o.hora;
      if (WEATHERS.some(w => w[0] === m.o.clima)) comum.clima = m.o.clima;
      if (typeof m.o.relevo === 'boolean') comum.relevo = m.o.relevo;
      if (L.aceitaEstacao) comum.estacao = Estacoes.valida(m.o.estacao);       // (o modelo de antes das estações: o verão)
      E.seed = m.seed; E.trava = m.trava; E.base = null;
      lembrarComum(); pintar(); refazer();
      UI.toast(`Modelo "${m.nome}" aberto: a semente ${m.seed} e as partes travadas dele. "Gerar outro" sorteia outros parecidos.`, { action: 'Desfazer', run: () => {
        if (!cv.isConnected) return;
        L = antes.L; Object.assign(comum, antes.comum); estados[l.id] = Object.assign(antes.E, { plano: null }); lembrarComum(); pintar(); refazer();
      } });
    }
    function apagarModeloMenu() {
      const b = document.getElementById('ger-apagar'), r = b ? b.getBoundingClientRect() : { left: 0, bottom: 0 };
      const items = [{ head: 'Apagar qual modelo?' }].concat(modelos().map(m => ({ label: m.nome, icon: 'trash', danger: true, run: () => {
        const lista = modelos();
        guardarModelos(lista.filter(x => x.id !== m.id)); pintarModelos();
        UI.toast(`Modelo "${m.nome}" apagado.`, { action: 'Desfazer', run: () => { guardarModelos(lista); if (md.isConnected) pintarModelos(); } });
      } })));
      UI.menuEm(r.left, r.bottom + 4, items);
    }

    /* ---- as escolhas ---- */
    function pintar() {
      const a = document.activeElement, fid = a && a.id && (ctl.contains(a) || abas.contains(a)) ? a.id : null;
      const E = estadoDe(L);
      // (lote 53) a coluna dos lugares, em grupos (cada botão é um .seg-b dentro de #ger-lugar, como era a fileira de abas)
      const naLista = new Set(GRUPOS.flatMap(g => g[1])), sobra = LUGARES.filter(l => !naLista.has(l.id)).map(l => l.id);
      const grupos = GRUPOS.map(([n, ids]) => [n, ids.concat(n === 'Especiais' ? sobra : [])]);
      abas.replaceChildren(...(LUGARES.length > 1 ? [h('div', { class: 'ger-rail seg', role: 'group', id: 'ger-lugar', 'aria-label': 'O lugar' },
        grupos.map(([n, ids]) => { const ls = ids.map(lugar).filter(Boolean); return ls.length ? [h('div', { class: 'ger-rail-t', text: n }),
          ls.map(l => h('button', { type: 'button', class: 'seg-b' + (l.id === L.id ? ' on' : ''), 'aria-pressed': String(l.id === L.id), title: l.n, 'data-lugar': l.id,
            onclick: () => { if (l.id === L.id) return; L = l; lembrarComum(); nomeMexido = false; pintar(); refazer(); } }, glifo(l.id), h('span', { text: l.n })))] : []; }))] : []));
      // (lote 14, parte 14a) o hexágono do Mapa-múndi, no alto: a chave e o que vem dele (na aba que não aceita, o porquê)
      const blocoHex = hexDaAba(L) ? h('div', { class: 'ger-hex', id: 'ger-hex-bloco' },
        K.toggle('ger-hex', comum.comHex, v => { comum.comHex = v; const E2 = estadoDe(L); E2.trava = null; E2.base = null; pintar(); refazer(); }, 'Com o hexágono do Mapa-múndi: os vizinhos nas bordas, o rio e os caminhos pelos lados certos'),
        (n => { n.id = 'ger-hex-txt'; return n; })(note(HexCena.texto(hexPedido, L.biomaDe ? L.biomaDe(E.op) : null))),
        h('button', { type: 'button', class: 'btn small', id: 'ger-hex-regiao', onclick: () => { UI.closeModal(); RegiaoUI.abrir({ hex: hexPedido.ter }); } }, 'Planejar uma região inteira neste hexágono…'),      // (lote 489)
        comum.comHex && hexPedido.guerra ? MarcasGuerra.campo(hexPedido.guerra, comum.guerra, K, v => { comum.guerra = v; const E2 = estadoDe(L); E2.base = E2.plano ? L.baseDe(E2.plano) : null; pintar(); refazer(); }) : null)
        : hexPedido && L.aceitaHex ? h('div', { class: 'ger-hex', id: 'ger-hex-bloco' }, (n => { n.id = 'ger-hex-nao'; return n; })(note(L.hexNaoTxt && L.hexNaoTxt(E.op, hexPedido) ? L.hexNaoTxt(E.op, hexPedido) : !HexCena.aceita(hexPedido)
          ? (hexPedido.ter === 'agua' ? 'O hexágono do Mapa-múndi é de água: os vizinhos, o rio e os caminhos dele não entram aqui.' : 'O hexágono do Mapa-múndi não tem terreno: pinte o terreno dele (na aba Terreno do Mapa-múndi) para os vizinhos, o rio e os caminhos entrarem.')
          : 'O hexágono do Mapa-múndi não entra no pântano nem na água: eles cobrem a cena toda.'))) : null;
      const blocoCampo = campoPedido ? Campo.bloco(campoPedido, comum, K, () => pintar()) : null;
      // (lote 53) os blocos que abrem e fecham, cada um com o resumo do que está escolhido
      const bloco = (k, titulo, resumo, ...kids) => {
        const d = h('details', { class: 'ger-bl', id: 'ger-bl-' + k, open: blocoAberto(k) ? true : null },
          h('summary', {}, h('span', { class: 'ger-bl-t', text: titulo }), h('span', { class: 'ger-bl-r', text: resumo })),
          h('div', { class: 'ger-bl-c' }, ...kids.filter(Boolean)));
        d.addEventListener('toggle', () => { App.opt.genAbertos = Object.assign({}, App.opt.genAbertos || {}, { [k]: d.open }); });
        return d;
      };
      const nomeDe = (lista, v, nada) => { const x = lista.find(y => y[0] === v); return x ? x[1] : nada; };
      const resAmb = [nomeDe(Estilos.LISTA, comum.estilo, 'Comum'), L.semHora ? null : (TONES.find(t => t.id === comum.hora) || {}).n, L.semHora ? null : (comum.clima ? nomeDe(WEATHERS, comum.clima, '') : 'sem clima'), L.aceitaEstacao ? nomeDe(Estacoes.LISTA, comum.estacao, '') : null].filter(Boolean).join(' · ').toLowerCase();
      const pv = Povoar.prefs(), mi = Misterio.prefs();
      const casoMi = mi.on && mi.caso ? Misterio.casos().find(x => x.id === mi.caso) : null;
      ctl.replaceChildren(...[
        mundoPedido ? bloco('mundo', 'Do mundo', MundoCena.resumoBloco(mundoPedido), MundoCena.controles(mundoPedido, K, () => pintar())) : null,      // (lote 155)
        bloco('lugar', L.n, '', blocoCampo, blocoHex,
          L.controles(E.op, K, (regerar, o) => { if (o && o.soltar) { E.trava = null; E.base = null; } else E.base = E.plano ? L.baseDe(E.plano) : null; pintar(); if (regerar) refazer(); }, { hex: usaHex(L) })),
        bloco('amb', 'Ambiente', resAmb,
          field('Estilo', seg('ger-est', comum.estilo, Estilos.LISTA.map(([k, n]) => [k, n]), v => { comum.estilo = v; lembrarComum(); const E2 = estadoDe(L); E2.base = E2.plano ? L.baseDe(E2.plano) : null; pintar(); refazer(); }), 'stack'),
          L.semHora ? null : field('Hora do dia', seg('ger-hora', comum.hora, TONES.map(t => [t.id, t.n]), v => { comum.hora = v; lembrarComum(); pintar(); desenhar(); }), 'stack'),
          L.semHora ? null : field('Clima', selClima('ger-clima', comum.clima, v => { comum.clima = v; lembrarComum(); pintar(); }), 'stack'),      // (lote 158: 23 climas, em grupos)
          L.aceitaEstacao ? field('Estação', seg('ger-estacao', comum.estacao, Estacoes.LISTA, v => { comum.estacao = v; lembrarComum(); pintar(); refazer(); }), 'stack') : null,
          // (lote 394) o relevo desenhado em pixel (patamares, barrancos, escadarias, valas): a força, ou nenhum
          field('Relevo em pixel', seg('ger-alturas', App.opt.genAlturas || 'auto', [['auto', 'Automático'], ['nenhum', 'Nenhum'], ['leve', 'Leve'], ['medio', 'Médio'], ['forte', 'Forte']], v => { App.opt.genAlturas = v; pintar(); refazer(); }), 'stack'),
          K.toggle('ger-relevo', comum.relevo, v => { comum.relevo = v; lembrarComum(); pintar(); refazer(); }, L.relevoTxt || 'Com relevo e formas (água, plataformas, torres, bandeirinhas)'),
          temEv(L) ? K.toggle('ger-eventos', comum.comEventos, v => { comum.comEventos = v; pintar(); refazer(); }, textoEventos(evDaAba(L))) : null),
        bloco('tema', 'Objetos do tema', Temas.resumoBloco(L, E.op), ...Temas.controles(K, L, E.op, () => pintar())),      // (lote 158) as 15 categorias
        bloco('pov', 'Povoar', pv.on ? 'perigo ' + nomeDe(Povoar.PERIGOS, pv.perigo, 'médio').toLowerCase() : 'desligado', Povoar.controles(K, () => pintar())),       // (lote 49) povoar o lugar
        Zonas.vale(L) ? bloco('zonas', 'Zonas à mão', Zonas.resumoBloco(L), Zonas.controles(L, K, regerar => { pintar(); if (regerar) refazer(); else { desenhar(); cv.classList.toggle('desenhando', Zonas.ativo()); } })) : null,      // (lote 154)
        Tempo.vale(L) ? bloco('tempo', 'O tempo', Tempo.resumoBloco(), Tempo.controles(K, () => { pintar(); refazer(); })) : null,      // (lote 153) o lugar envelhecido
        Trama.vale(L, E.op) ? bloco('trama', 'A história', Trama.resumoBloco(), Trama.controles(K, () => { pintar(); refazer(); })) : null,      // (lote 152) a história da missão
        bloco('mist', 'Mistério', mi.on ? (casoMi ? casoMi.c.titulo : 'um caso novo') : 'desligado', Misterio.controles(K, () => pintar())),     // (lote 53) o mistério
        // (lote 129) os marcadores de missão, nos povoados
        MissaoCenas.POVOADOS.has(L.id) ? bloco('mq', 'Missões', ({ nada: 'sem marcadores', vazios: 'marcadores vazios', minhas: (n => n + (n === 1 ? ' missão' : ' missões'))(MissaoCenas.prefs().ids.length) })[MissaoCenas.prefs().modo], MissaoCenas.controles(K, () => pintar())) : null].filter(Boolean));
      nota.textContent = L.nota;
      if (fid) { const n = document.getElementById(fid); if (n) n.focus({ preventScroll: true }); }
    }
    pintar(); refazer(); pintarModelos();
    aberta = { get lugar() { return L.id; }, get estado() { return estadoDe(L); }, comum, cell: () => cell };
    // (lote 53) a janela em três colunas: os lugares, a prévia grande (com o nome, a semente e os modelos) e as escolhas
    const body = h('div', { class: 'ger ger2' },
      abas,
      h('div', { class: 'ger-pv ger-centro' }, cv,
        h('div', { class: 'row ger-acoes' }, btOutro, btSoltar, h('span', { class: 'ger-sem' }, inSemente)),
        dica, resumo,
        field('Nome da cena', inNome, 'stack'),
        K.toggle('ger-pincel', App.opt.gerPincel === true, v => { App.opt.gerPincel = v; }, 'Pintar à mão depois de criar: o Pincel abre logo (chão, casas, árvores e peças)'),
        h('div', { class: 'ger-mds' }, h('span', { class: 'lb', text: 'Modelos' }), md),
        nota),
      h('div', { class: 'ger-op ger-lado' }, ctl));
    UI.modal({
      title: 'Gerar um lugar', xl: true, cls: 'ger-janela', body,
      actions: [{ label: 'Cancelar' }, {
        label: 'Criar a cena', kind: 'primary', keep: true, run: () => {
          const b = UI.kit.card() && UI.kit.card().querySelector('.modal-a .btn.primary');
          if (b) { b.disabled = true; b.textContent = 'Criando…'; }
          const E = estadoDe(L), p = E.plano, l = L;
          l.criar(p, inNome.value, { pixel: comum.pixel, hora: comum.hora, clima: climaDe(l), relevo: comum.relevo, id: idPedido, op: E.op, o: comEstacao(l, Object.assign(l.opcoesDe(E.op), { estilo: comum.estilo, relevo: comum.relevo })) }).then(async sc => {
            if (sc && EH_ENC(l.id)) CenasJanela.marcarEncontro(sc.id);
            if (sc && comum.sol && comum.sol.h === sc.tone) { sc.sol = comum.sol.v; Persist.scene(sc.id); }
            // (lote 156) o sombreado do relevo gasto pela água, no fundo
            if (Erosao.MAPAS.has(p)) { try { if (await Erosao.noFundo(sc, p)) Persist.scene(sc.id); } catch (e) { console.error(e); } }
            // (lote 153) o tempo primeiro (as portas da história ficam de fora), depois a história
            const tp = Tempo.prefs();
            const txtTp = Tempo.vale(l) && Tempo.liga(tp) ? await Tempo.aplicar(sc, Object.assign({}, tp, { mascara: Tempo.mascaraDe(p), proteger: p.trama ? p.trama.passos.filter(x => x.porta).map(x => x.porta).concat(p.trama.atalho ? [p.trama.atalho.porta] : []) : [] }), p.seed).catch(e => { console.error(e); return ''; }) : '';
            if (usaEv(l) && evDaAba(l).fx.length) cobrirComZonas(sc, evDaAba(l).fx);
            if (pre && (pre.ceu === 'rosa' || pre.ceu === 'cinza')) { sc.ceu = pre.ceu; Persist.scene(sc.id); }      // (lote 285) o céu da região do mapa
            // (lote 158) os objetos do tema, antes de povoar (os inimigos e os moradores ficam fora deles)
            let txtTema = '';
            try {
              let formas = []; try { formas = l.partes(p).flatMap(pt => l.formaDaParte(p, pt) || []); } catch (e) { formas = []; }
              txtTema = Temas.aplicar(sc, l.id, E.op, E.seed, formas); if (txtTema) Persist.scene(sc.id);
            } catch (e) { console.error(e); }
            const pv = Povoar.prefs(), txtPov = pv.on ? Povoar.aplicar(sc, l.id, p, pv) : '';      // (lote 49) o lugar povoado
            const mi = Misterio.prefs(), txtMi = mi.on ? Misterio.aplicar(sc, l.id, p, mi) : '';    // (lote 53) o mistério
            const txtTr = p.trama ? Trama.aplicar(sc, p) : '';                                        // (lote 152) a história da missão
            if (txtTr) Persist.scene(sc.id);
            const txtMu = mundoPedido ? MundoCena.aplicar(sc, mundoPedido) : '';                    // (lote 155) o que o mundo empresta
            if (txtMu) Persist.scene(sc.id);
            if (txtTp) Persist.scene(sc.id);
            const txtMq = MissaoCenas.aplicar(sc, l.id);                                              // (lote 129) os marcadores de missão
            // (lote 562) os outros andares da masmorra, já ligados pelas escadas
            const txtAn = l.maisAndares && E.op.andares > 1 ? await l.maisAndares(sc, p, { st: E.op, pv, relevo: comum.relevo, pixel: comum.pixel, tema: (nv, sd) => Temas.aplicar(nv, l.id, E.op, sd, []) }) : '';
            const conta = campoPedido ? Campo.montar(sc, campoPedido, comum.campoPor) : null;
            UI.closeModal();
            UI.switchScene(sc.id);
            if (App.opt.gerPincel === true && sc.px && typeof PixelPincel !== 'undefined') setTimeout(() => { PixelPincel.abrir(); UI.refresh(); }, 400);      // (lote 314)
            UI.toast(l.feito(sc, p) + (txtAn ? ' ' + txtAn : '') + (conta ? ' ' + Campo.feitoTxt(campoPedido, conta) : '') + (txtTema ? ' ' + txtTema : '') + (txtPov ? ' ' + txtPov : '') + (txtMi ? ' ' + txtMi : '') + (txtTp ? ' ' + txtTp : '') + (txtTr ? ' ' + txtTr : '') + (txtMu ? ' ' + txtMu : '') + (txtMq ? ' ' + txtMq : ''), { long: true });
          }, err => { console.error(err); if (b) { b.disabled = false; b.textContent = 'Criar a cena'; } UI.toast('Não deu para criar a cena: ' + ((err && err.message) || 'falha ao guardar o fundo') + '.'); });
          return false;
        },
      }],
    });
  }
  /* (lote 295) O mapa que continua: gera o pedaço vizinho (uma Região livre, do tamanho da borda) e emenda do lado
     pedido (n, s, l, o) na mesma cena — o chão em pixel, as árvores, as pedras, as luzes e as paredes. Para o norte e o
     oeste, o que já estava anda para dar lugar. Só no mapa em pixel. → a cena, ou null */
  function deslocar(o, dx, dy) {
    if (!o || typeof o !== 'object') return;
    for (const k of ['x', 'x1', 'x2', 'cx']) if (Number.isFinite(o[k])) o[k] += dx;
    for (const k of ['y', 'y1', 'y2', 'cy']) if (Number.isFinite(o[k])) o[k] += dy;
    if (Array.isArray(o.pts)) o.pts = o.pts.map((v, i) => (Array.isArray(v) ? [v[0] + dx, v[1] + dy].concat(v.slice(2)) : Number.isFinite(v) ? v + (i % 2 ? dy : dx) : v));
  }
  function moverTudo(sc, dx, dy) {
    for (const k of ['tokens', 'walls', 'lights', 'shapes', 'fogOps']) for (const o of sc[k] || []) deslocar(o, dx, dy);
    if (!dx && !dy) return;
    // (lote 477) tudo o que está pregado no chão anda junto. O contorno à mão de um efeito (pts) é relativo a ele: não se mexe
    const c = sc.cell || 64, qx = Math.round(dx / c), qy = Math.round(dy / c), xy = o => { if (!o) return; if (Number.isFinite(o.x)) o.x += dx; if (Number.isFinite(o.y)) o.y += dy; };
    for (const e of sc.effects || []) { xy(e); if (Number.isFinite(e.x2)) e.x2 += dx; if (Number.isFinite(e.y2)) e.y2 += dy; }
    for (const p of sc.por || []) { xy(p); p.ox = (p.ox || 0) + qx; p.oy = (p.oy || 0) + qy; }      // (ox, oy: a corrupção continua com o mesmo recorte)
    for (const p of (sc.me && sc.me.pi) || []) xy(p);      // (lote 481) as pistas espirituais
    for (const k of ['doms', 'quedas', 'bbs', 'tors']) for (const o of sc[k] || []) xy(o);
    for (const g of sc.gps || []) if (/^(blaster|runas)$/.test(g.k)) xy(g);
    for (const t of sc.tokens || []) {
      for (const r of [t.ronda, t.ronda && t.ronda.guardada]) if (r && Array.isArray(r.pts)) r.pts = r.pts.map(q => [q[0] + qx, q[1] + qy]);      // a rota dos guardas, em quadrados
      for (const k of ['previsto', 'pegadas', 'rastroSangue']) { const i = t.cinfo && t.cinfo[k]; if (i && Array.isArray(i.pts)) i.pts = i.pts.map(q => [q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy]); }
      if (t.vo) xy(t.vo);
    }
    if (sc.rui) { const ru = Object.assign({}, sc.rui); for (const k of ['alto', 'piso', 'solta']) if (Array.isArray(ru[k])) ru[k] = ru[k].map(q => [q[0] + qx, q[1] + qy].concat(q.slice(2))); if (ru.coisas) ru.coisas = LugaresPx.anda(ru.coisas, qx, qy); sc.rui = ru; }      // (lote 497)
    if (sc.rv) sc.rv = { s: sc.rv.s, p: sc.rv.p.map((v, i) => v + (i % 2 ? qy : qx)) };
    if (sc.plano) { const pl = sc.plano; pl.ox = (pl.ox || 0) + qx; pl.oy = (pl.oy || 0) + qy; for (const k in pl.fo || {}) { pl.fo[k][0] += qx; pl.fo[k][1] += qy; } }      // (lote 489)
    if (dx || dy) sc.explored = {};
  }
  const DESFAZ = new WeakMap();      // (fora da cena: o banco do navegador não guarda função)
  const desfazerContinuar = sc => { const f = DESFAZ.get(sc); if (!f) return false; DESFAZ.delete(sc); f(); return true; };
  /* (lote 389) O Continuar o mapa em partes: gerar o pedaço (guardado, para a prévia não gerar de novo a cada clique),
     emendar numa cópia da cena e, no fim, aplicar a cópia na cena de verdade (com o Desfazer).
     op: { bioma, tam: 'p'|'m'|'g', conteudo: 'surpresa'|'nada'|'gruta'|tipo da Sozinha, nevoa, saidas: [[x, y] em
     quadrados do mapa final], seed }. lado: n, s, l, o ou as diagonais ne, no, se, so (o norte e depois o leste…). */
  // (lote 398) a fundura do pedaço novo em quadrados, fixa (antes era uma parte do mapa: no mapa grande, o pedaço
  // saía enorme e o gerador mudava de jeito — o cenário virava outro)
  const TAM_CONT = { p: 12, m: 16, g: 24 };      // (a Região livre não nasce com menos de 12)
  const CONTEUDOS = [['surpresa', 'Surpresa (o que a natureza der)'], ['nada', 'Nada, só natureza'], ['gruta', 'Entrada de caverna'], ['torre', 'Torre ou ruína (posto)'], ['acampamento', 'Acampamento'], ['casa', 'Casa / cabana'], ['moinho', 'Moinho e celeiro'],
    ['r:torre', 'Ruína: torre caída'], ['r:ruina', 'Ruína: castelo'], ['r:templo', 'Ruína: templo'], ['r:cidadeRuina', 'Ruína: cidade antiga'], ['r:cidadeIroma', 'Ruína: cidade de Iroma'], ['r:esgotoAberto', 'Ruína: esgoto aberto'], ['r:trincheiras', 'Ruína: trincheiras'], ['r:circulo', 'Ruína: círculo de pedras'], ['r:mina', 'Ruína: mina'], ['r:bunker', 'Ruína: bunker'], ['r:naveCaida', 'Ruína: nave caída'], ['r:academiaR', 'Ruína: academia de magia'], ['r:soterrada', 'Ruína: cidade soterrada'], ['r:esquecido', 'Ruína: templo esquecido'], ['r:ruiCapital', 'Ruína: capital de Iroma'], ['r:ruiMurada', 'Ruína: cidade murada'], ['r:ruiNiveis', 'Ruína: cidade em níveis'], ['r:ruiPorto', 'Ruína: porto afundado']];      // (lote 497)
  const DIAG = { ne: ['n', 'l'], no: ['n', 'o'], se: ['s', 'l'], so: ['s', 'o'] };
  const GUARDA = new Map();
  async function gerarPedaco(sc, lado, op, bioma, faixas) {
    const vert = lado === 'n' || lado === 's', rui = /^r:/.test(op.conteudo || '') ? op.conteudo.slice(2) : null, f = Math.max(TAM_CONT[op.tam] || TAM_CONT.m, rui ? 30 : 0);      // (a ruína precisa de fundo)
    const W = vert ? sc.cols : f, H = vert ? f : sc.rows;
    const semLago = !!(op.rio && op.rio.k !== 'auto');      // (lote 433) com o rio decidido, a natureza não põe um lago por conta
    const chave = [lado, W, H, bioma, op.conteudo || 'surpresa', op.seed, Emenda.temAgua(faixas), semLago].join('|');
    if (GUARDA.has(chave)) return JSON.parse(GUARDA.get(chave));
    const L = LUGARES.find(l => l.id === 'regiao');
    const cont = op.conteudo || 'surpresa', soz = typeof Sozinha !== 'undefined' && Sozinha.valido(cont) !== 'nada' ? cont : 'nada';
    const rnd0 = ((op.seed || 1) * 2654435761) >>> 0;
    const st = Object.assign(L.padrao(), bioma ? { bioma } : null, { W, H, agua: Emenda.temAgua(faixas) || semLago || rnd0 % 2 ? 'nenhuma' : 'lago', caminho: 'nenhum', sozinha: soz, t: Tracado.limpar({}) },
      cont === 'surpresa' ? null : { pontos: cont === 'gruta' ? ['gruta'] : [] });
    const p = L.gerar(st, { seed: op.seed || 1, estilo: 'comum' });
    const a = Store.addScene, ps = Persist.scene, pm = Persist.meta; let cap = null, novo;
    Store.addScene = x => { cap = x; }; Persist.scene = () => {}; Persist.meta = () => {};
    try { novo = await L.criar(p, 'pedaço', { pixel: true, hora: sc.tone, relevo: true, o: st }); } finally { Store.addScene = a; Persist.scene = ps; Persist.meta = pm; }
    novo = cap || novo;
    if (!novo || !PixelMapa.valido(novo.px)) return null;
    if (rui) { try { const M = RegiaoGen.abre(novo), sd = op.seed || 1; await RegiaoGen.lugar(M, { bio: [bioma || 'campo'], n: 1, seed: sd, ox: W / 2 - 16, oy: H / 2 - 16 }, { k: rui, id: 1, b: 0 }, sc.tone); RegiaoGen.fecha(M); const c0 = novo.cell; novo.tokens = novo.tokens.filter(t => t.x >= 0 && t.y >= 0 && t.x + (t.size || 1) * c0 <= novo.cols * c0 + 1 && t.y + (t.size || 1) * c0 <= novo.rows * c0 + 1); } catch (e) { console.error('ruína', e); } }
    const txt = JSON.stringify(novo);
    if (GUARDA.size > 12) GUARDA.delete(GUARDA.keys().next().value);
    GUARDA.set(chave, txt);
    return JSON.parse(txt);
  }
  // um passo (um lado) na cópia `sc`; → true se emendou
  async function passo(sc, lado, op) {
    if (!sc || !PixelMapa.valido(sc.px) || sc.px.src) return false;
    const vert = lado === 'n' || lado === 's';
    const faixas = Emenda.bordaDe(sc.px, lado);
    const deAntes = Emenda.biomaDaBorda(sc.px, lado), outro = op.bioma && op.bioma !== deAntes.id ? op.bioma : null;
    const bioma = outro || deAntes.id;
    const novo = await gerarPedaco(sc, lado, op, bioma, faixas);
    if (!novo) return false;
    if ((vert ? sc.rows + novo.rows : sc.cols + novo.cols) > 400) return false;
    const c = sc.cell, k = novo.cell ? c / novo.cell : 1;
    if (k !== 1) for (const key of ['tokens', 'walls', 'lights', 'shapes']) for (const o of novo[key] || []) { for (const f of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (Number.isFinite(o[f])) o[f] *= k; if (Array.isArray(o.pts)) o.pts = o.pts.map(v => (Array.isArray(v) ? v.map(z => z * k) : v * k)); if (Number.isFinite(o.r)) o.r *= k; if (Number.isFinite(o.w)) o.w *= k; if (Number.isFinite(o.h) && o.k !== 'ter') o.h *= k; }
    const nW = novo.cols, nH = novo.rows, velho = { cols: sc.cols, rows: sc.rows };
    let cols = sc.cols, rows = sc.rows, offVelho = [0, 0], offNovo = [0, 0];
    if (lado === 'l') { offNovo = [sc.cols, 0]; cols += nW; rows = Math.max(rows, nH); }
    else if (lado === 's') { offNovo = [0, sc.rows]; rows += nH; cols = Math.max(cols, nW); }
    else if (lado === 'o') { offVelho = [nW, 0]; cols += nW; rows = Math.max(rows, nH); }
    else { offVelho = [0, nH]; rows += nH; cols = Math.max(cols, nW); }
    const velhoPx = sc.px;
    moverTudo(sc, offVelho[0] * c, offVelho[1] * c);
    if (Array.isArray(sc.andaresJ)) for (const x of sc.andaresJ) { x.x0 += offVelho[0]; x.x1 += offVelho[0]; if (x.y1 != null) { x.y0 += offVelho[1]; x.y1 += offVelho[1]; } }
    // o que era do mapa de antes (para continuar os muros, as cercas e os morros que chegam na emenda)
    const velhos = { walls: sc.walls.slice(), shapes: sc.shapes.slice() };
    moverTudo(novo, offNovo[0] * c, offNovo[1] * c);
    for (const key of ['tokens', 'walls', 'lights', 'shapes']) for (const o of novo[key] || []) sc[key].push(o);
    if (novo.rui) RuinasPx.junta(sc, novo.rui, 0, 0);      // (lote 497)
    const oDeAntes = (velhoPx.o || []).length;
    sc.px = PixelMapa.juntar([velhoPx, novo.px], [offVelho, offNovo], cols, rows);
    sc.px.n = (velhoPx.n || 0) + 1;
    sc.cols = cols; sc.rows = rows;
    Pixelizar.barracasEmObjeto(sc);      // (lote 431) as barracas são objetos, uma só de cada
    const g = { lado, novo: [offNovo[0], offNovo[1], nW, nH], velho: [offVelho[0], offVelho[1], velho.cols, velho.rows], saidas: op.saidas || [], rio: op.rio && op.rio.k !== 'auto' ? op.rio : null, estrada: op.estrada && op.estrada.k !== 'auto' ? op.estrada : null };
    const tenta = (nome, fn) => { try { fn(); } catch (e) { console.error(nome, e); } };
    tenta('estrada', () => Emenda.continuar(sc, faixas, g));
    tenta('linhas', () => Emenda.linhas(sc, g, velhos, oDeAntes));
    tenta('relevo', () => Emenda.relevo(sc, g, velhos.shapes));
    tenta('costura', () => Emenda.costura(sc, g));      // (lote 388) sem corte seco
    if (outro) tenta('transicao', () => Emenda.transicao(sc, Object.assign({ mat: deAntes.mat }, g)));
    if (op.nevoa) {      // (lote 389) o pedaço novo nasce coberto: os jogadores descobrem
      sc.fog = Object.assign({}, sc.fog, { manual: true });
      sc.fogOps.push({ id: uid('fg'), m: 'h', k: 'rect', x: offNovo[0] * c, y: offNovo[1] * c, w: nW * c, h: nH * c });
    }
    normalizeScene(sc);
    return true;
  }
  // → a cópia da cena já emendada (para a prévia), ou null
  async function preparar(sc, lado, op) {
    op = Object.assign({ tam: 'm', conteudo: 'surpresa', seed: 1 + Math.floor(Math.random() * 2147483000) }, op);
    if (!sc || !PixelMapa.valido(sc.px) || sc.px.src) return null;
    const cp = JSON.parse(JSON.stringify(sc)), lados = DIAG[lado] || [lado];
    for (const [i, l] of lados.entries()) if (!(await passo(cp, l, Object.assign({}, op, { seed: op.seed + i * 7919, saidas: lados.length > 1 ? [] : op.saidas, rio: lados.length > 1 ? null : op.rio, estrada: lados.length > 1 ? null : op.estrada })))) return null;
    return cp;
  }
  // põe a cópia pronta na cena de verdade, com o Desfazer
  function aplicarPronto(sc, cp) {
    const antes = JSON.parse(JSON.stringify(sc));
    DESFAZ.set(sc, () => { for (const k of Object.keys(sc)) delete sc[k]; Object.assign(sc, antes); normalizeScene(sc); Persist.scene(sc.id); if (typeof Render !== 'undefined') Render.request(); });
    for (const k of Object.keys(sc)) if (k !== 'id') delete sc[k];
    Object.assign(sc, cp, { id: sc.id });
    normalizeScene(sc); Persist.scene(sc.id);
    if (typeof Render !== 'undefined') Render.request();
    return sc;
  }
  // o atalho de antes (sem prévia): continuar(sc, lado, bioma | op)
  async function continuar(sc, lado, op) {
    op = typeof op === 'string' ? { bioma: op } : Object.assign({}, op);
    const cp = await preparar(sc, lado, op);
    return cp ? aplicarPronto(sc, cp) : null;
  }
  return { LUGARES, deslocar, moverTudo, abrir, continuar, preparar, aplicarPronto, CONTEUDOS, TAM_CONT, biomaDaBorda: (sc, lado) => Emenda.biomaDaBorda(sc.px, lado || 'l'), desfazerContinuar, vivo: () => (aberta && document.getElementById('ger-prev') ? aberta : null) };
})();
