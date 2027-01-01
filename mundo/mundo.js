/* Tiny Cats · Mapa-múndi: o aplicativo (window.Mundo).
   Guarda o mapa aberto, o desfazer, a seleção e a ferramenta; salva no navegador (sem mesa) ou na mesa (dentro da
   casca, com uma mesa aberta); manda aos jogadores só a projeção pública; e aplica o que chega de fora sem atropelar
   quem está no meio de um gesto ou digitando.
   É o último script da página: monta o App, carrega os mapas e só então chama MundoTela.iniciar e MundoPainel.iniciar.

   Na mesa, cada mapa é o documento "mundo:mapa:<id>" (só o mestre lê); o que os jogadores recebem é
   "mundo:pub:<id>" (a projeção) e "mundo:indice" (quais mapas existem para eles e qual está sendo mostrado).

   Numa mesa com campanhas, cada mapa é de uma ou mais campanhas — ou de nenhuma: "do mundo", que aparece em todas.
   As campanhas ficam na linha do documento do mapa (a coluna `campanhas`), não dentro dele, e a projeção leva as
   mesmas: o banco só a entrega a quem participa de alguma delas. Quem mestra trabalha na campanha em vista: a lista
   tem os mapas dela e os do mundo. No índice (que a mesa inteira recebe) só entram os nomes dos mapas do mundo; os de
   campanha, cada jogador conhece pelas projeções que recebe. Numa mesa sem campanhas nada disso existe. */
(() => {
  'use strict';
  const N = window.MundoNucleo;
  const j = JSON.stringify;
  const $ = id => document.getElementById(id);
  const CHAVE = 'tinycats:mundo:v1';                 // { atual, mapas: { [id]: Mapa } } — sem mesa
  const PRE_MAPA = 'mundo:mapa:', PRE_PUB = 'mundo:pub:', INDICE = 'mundo:indice';
  /* (lote 20) a projeção de um mapa na data de uma campanha (a linha do tempo): mundo:pubc:<mapa>@<campanha> — o "@" faz
     o banco entregá-la só a quem participa daquela campanha; o jogador dela usa esta no lugar da projeção de sempre. */
  const PRE_PUBC = 'mundo:pubc:';
  /* (lote 87) A grade de hexágonos (250 KB num mapa grande) mora num documento só dela, e não em cada uma das cópias do mapa:
     mundo:hexm:<mapa> { hexes } (a do mestre) e mundo:hexp:<mapa> { hexes } (a dos jogadores: sem o que a névoa cobre).
     Assim, mexer num rio ou numa tropa não regrava nem reenvia a grade. As cópias continuam sendo entendidas com a grade
     dentro: é como vêm as de antes, e a de um mapa cuja grade ainda não chegou ao banco. Quem lê junta em comHex. */
  const PRE_HEXM = 'mundo:hexm:', PRE_HEXP = 'mundo:hexp:';
  /* (lote 203) A pintura (o terreno pintado a pincel, perto de 180 KB num mapa grande) também mora num documento só dela,
     como a grade: mundo:pinm:<mapa> { pintura } (a do mestre) e mundo:pinp:<mapa> { pintura } (a dos jogadores). Mover uma
     tropa ou um marcador não regrava nem reenvia a pintura. Quem lê junta em comPint: a pintura que veio dentro do mapa
     vale, se tiver traços (é como vêm as cópias de antes); sem traços, vale a separada. */
  const PRE_PINM = 'mundo:pinm:', PRE_PINP = 'mundo:pinp:';
  const FERRAMENTAS = ['sel', 'm', 'g', 'r', 'e', 't', 'f', 'h', 'p', 'n', 'd', 'w', 'x'];      // (lote 17: w, a caneta — de todos; lote 63: x, o exército novo)
  const MAX_DESFAZER = 100;
  const ESPERA = { local: 400, fora: 900 };
  const DEBUG = /[?&]debug(?:[=&]|$)/.test(location.search);
  // a mesma regra de id do núcleo: o que não passa nela ganharia um id novo a cada leitura
  const idValido = k => typeof k === 'string' && k.length <= 80 && /^[A-Za-z0-9_:.-]+$/.test(k) && k !== '__proto__';

  /* Monta um elemento: h('button', { class: 'btn', onclick }, 'texto', outroElemento). Texto sempre entra como texto. */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.style.cssText = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  }
  const guarda = {
    ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    gravar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  };

  /* ---------------- o App ---------------- */
  const ouvintes = {};
  let modo = 'local';                                // 'local' | 'mesa'
  let D = null;                                      // documentos da mesa (TC.dados)
  let jAtual = null;                                 // JSON do mapa aberto, para comparar sem custo
  let pilhaDesfazer = [], pilhaRefazer = [], contaPasso = 0;   // cada passo tem um número: o "Desfazer" de um aviso confere se é o dele
  let comoJog = false, cacheVista = { de: null, v: null };
  let camp = null, campsMesa = [];                   // a campanha em vista (id) e as que quem usa vê ([{ id, nome, encerrada }])
  /* Dizer de que campanhas é um mapa é organizar as campanhas: só o mestre da mesa. O mestre auxiliar mestra os mapas
     da campanha em que está (e os cria nela), mas não os passa de uma para outra. */
  let organiza = false;
  const campsDoc = l => (l && Array.isArray(l.campanhas) ? l.campanhas.filter(x => typeof x === 'string' && x) : []);
  const naVista = cs => !cs.length || (!!camp && cs.includes(camp));       // do mundo, ou da campanha em vista
  const mesmas = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || (a.id < b.id ? -1 : 1);

  const App = {
    N,
    papel: 'mestre', naMesa: false, mesa: null, eu: null,
    mapa: null, mapas: [], mostrado: null,
    sel: [], ferramenta: 'sel',
    // opções das ferramentas; oculto = o que for criado já nasce escondido dos jogadores (para preparar um segredo
    // num mapa que eles estão vendo, sem que ele apareça no meio do caminho)
    // (ter/terModo/custo/hexPincel: o pincel da ferramenta Terreno por hexágono — o terreno, ou o custo próprio, e quantos
    //  hexágonos; terPincel: 'livre' ou 'hex' ('' = pela grade); pinTer/pinRaio: o pincel livre (o terreno, ou '-' = a
    //  borracha, e o tamanho na tela); freModo: linha de frente ou zona de guerra; des: o que a ferramenta Desenho põe —
    //  carimbo (qual, tamanho na tela), texto (letra, tamanho na tela) ou linha (estilo e largura: de 1, fina, a 4, bem larga))
    opt: { ic: 'cidade', rumor: false, tipo: 'guerra', via: 'trilha', a: null, b: null, pincel: 'revelar', raio: 60, oculto: false, ter: 'fl', terModo: 'ter', custo: 10, hexPincel: 0,
      terPincel: '', pinTer: 'fl', pinRaio: 24, freModo: 'linha', des: 'carimbo', carimbo: 'arvore', carTam: 40, fonte: 'mapa', txtTam: 28, estilo: 'rio', linNivel: 2 },
    gesto: false,                                    // a tela liga durante um arrasto ou desenho
    salvo: { estado: 'ok', texto: '' },
    pronto: false,

    on(ev, fn) { (ouvintes[ev] = ouvintes[ev] || []).push(fn); return () => { ouvintes[ev] = (ouvintes[ev] || []).filter(f => f !== fn); }; },
    emit(ev, ...a) { for (const f of (ouvintes[ev] || []).slice()) { try { f(...a); } catch (e) { console.error(e); } } },

    // O que desenhar: o jogador vê o que recebeu; o mestre "vendo como jogador" vê a projeção do próprio mapa.
    vista() {
      if (!App.mapa) return null;
      if (App.papel !== 'mestre' || !comoJog) return App.mapa;
      if (cacheVista.de !== App.mapa || cacheVista.br !== brasoesVer || cacheVista.mis !== misVer || cacheVista.cl !== App.clas) cacheVista = { de: App.mapa, br: brasoesVer, mis: misVer, cl: App.clas, v: comMissoes(comBrasoes(N.projetar(App.mapa, projOpts()), App.mapa.id)) };
      return cacheVista.v;
    },
    /* (lote 8) A bandeira do clã ligado a uma facção (o brasão), para desenhar: a dos clãs que este aparelho lê e, senão,
       a que veio com o mapa (a projeção leva a dos clãs escondidos); sem clã, a bandeira própria da facção (f.band).
       null: sem bandeira. */
    brasoes: new Map(),
    brasaoDe(fid) {
      if (!fid) return null;
      const v = App.brasoes.get(fid);
      if (v) return v;
      const m = App.vista(), f = m && Array.isArray(m.faccoes) ? m.faccoes.find(x => x.id === fid) : null;
      return (f && f.br) || (f && f.band) || null;
    },
    /* (lote 9) As missões do grupo das Fichas, para a missão ligada no mapa: o título, a situação e se ainda está escondida
       dos jogadores (com o mestre). Só na mesa (fora dela não há Fichas da mesa: null). */
    missaoDaFicha(id, oid) {
      const f = id ? misFichas.get(id) : null;
      if (!f) return null;
      // (lote 129) o objetivo opcional da missão: o nome e a situação são os dele (a missão escondida esconde o objetivo)
      if (oid) { const o = (f.ops || []).find(x => x.id === oid); return o ? Object.assign({}, f, { t: o.t || 'Objetivo', e: o.e, de: f.t, op: true }) : null; }
      return Object.assign({}, f);
    },
    // as que dá para ligar: as do mundo e as da campanha em vista (as ativas primeiro); fora da mesa, null
    missoesDasFichas() {
      if (modo !== 'mesa' || !D) return null;
      const peso = { ativa: 0, feita: 1, falhou: 2 };
      return [...misFichas].filter(([, f]) => !f.camp || f.camp === camp).map(([id, f]) => Object.assign({ id }, f))
        .sort((a, b) => (peso[a.e] - peso[b.e]) || a.t.localeCompare(b.t, 'pt-BR') || (a.id < b.id ? -1 : 1));
    },
    podeEditar() { return App.papel === 'mestre' && !comoJog && !!App.mapa; },
    /* (lote 10, parte 3) Os clãs da página Clã, para a sede do clã num assentamento: id → { id, nome, fac (a facção ligada
       a ele), cons: [{ id, nome, ico, nivel, efeito }] (as construções dele), jog }. Na mesa, os clãs inteiros (cla:c:, de
       quem mestra o Clã); fora dela, os deste navegador. */
    clas: new Map(),
    // para a conta da produção: clã → { fac, cons: Set } | null
    infoDoCla(id) { const c = id ? App.clas.get(id) : null; return c ? { fac: c.fac, cons: new Set(c.cons.map(k => k.id)) } : null; },

    /* Toda mudança no mapa passa por aqui: fn mexe num rascunho (ou devolve false para desistir); o resultado é
       normalizado e, se mudou de fato, vira um passo de desfazer e é gravado logo depois. */
    mudar(rotulo, fn) { return App.podeEditar() ? mudarMapa(rotulo, fn) : false; },
    desfazer() {
      if (!App.podeEditar() || !pilhaDesfazer.length) return false;
      const p = pilhaDesfazer.pop();
      pilhaRefazer.push({ rotulo: p.rotulo, json: jAtual, n: p.n, fora: p.fora });
      trocarConteudo(JSON.parse(p.json), p.json, { origem: 'desfazer', rotulo: p.rotulo });
      agendarGravacao();
      foraDoMapa(p.fora, 'desfazer');
      return true;
    },
    refazer() {
      if (!App.podeEditar() || !pilhaRefazer.length) return false;
      const p = pilhaRefazer.pop();
      pilhaDesfazer.push({ rotulo: p.rotulo, json: jAtual, n: p.n, fora: p.fora });
      trocarConteudo(JSON.parse(p.json), p.json, { origem: 'refazer', rotulo: p.rotulo });
      agendarGravacao();
      foraDoMapa(p.fora, 'refazer');
      return true;
    },
    podeDesfazer() { return App.podeEditar() && pilhaDesfazer.length > 0; },
    podeRefazer() { return App.podeEditar() && pilhaRefazer.length > 0; },
    rotuloDesfazer() { return pilhaDesfazer.length ? pilhaDesfazer[pilhaDesfazer.length - 1].rotulo : ''; },
    rotuloRefazer() { return pilhaRefazer.length ? pilhaRefazer[pilhaRefazer.length - 1].rotulo : ''; },
    // o passo que o próximo desfazer (ou refazer) vai mexer: 0 = nenhum. Quem oferece "Desfazer" num aviso guarda
    // este número logo depois da mudança e só desfaz se ele ainda estiver no topo (senão desfaria outra coisa).
    passoAtual() { return pilhaDesfazer.length ? pilhaDesfazer[pilhaDesfazer.length - 1].n : 0; },
    // (lote 9) o que o passo de agora mudou fora do mapa (o HP das fichas, numa batalha): { desfazer, refazer } — o
    // Desfazer e o Refazer desse passo (os de cima, o do aviso, Ctrl+Z) levam junto
    foraDoPasso(fora) { const p = pilhaDesfazer[pilhaDesfazer.length - 1]; if (!p || !fora) return false; p.fora = fora; return true; },
    passoRefazer() { return pilhaRefazer.length ? pilhaRefazer[pilhaRefazer.length - 1].n : 0; },

    selecionar(ids, somar = false) {
      const existe = escolhiveis();
      const lista = (Array.isArray(ids) ? ids : ids == null ? [] : [ids]).filter(id => existe.has(id));
      let nova;
      if (somar) {
        nova = App.sel.slice();
        for (const id of lista) {
          const i = nova.indexOf(id);
          if (i < 0) nova.push(id); else if (lista.length === 1) nova.splice(i, 1);     // Shift num já selecionado tira
        }
      } else nova = [...new Set(lista)];
      if (j(nova) === j(App.sel)) return;
      App.sel = nova;
      App.emit('sel', nova);
    },
    usarFerramenta(f) {
      if (!FERRAMENTAS.includes(f)) return;
      if (f !== 'sel' && !App.podeEditar() && !(f === 'w' && App.podeRabiscar())) f = 'sel';
      // (lote 63) a ferramenta de outro modo (pela tecla): o modo troca para o dela
      if (App.comModos() && f !== 'sel' && !modoAtual().fer.includes(f)) { const md = MODOS.find(x => x.fer.includes(f)); if (md) App.mudarModo(md.id, { ferramenta: f }); }
      if (f === App.ferramenta) return;
      App.ferramenta = f;
      App.emit('ferramenta', f);
    },

    trocarMapa, criarMapa, duplicarMapa, renomearMapa, apagarMapa,
    definirImagem, urlImagem, mostrarAosJogadores, esconderMapa, publicarNaMesa,
    // campanhas (numa mesa que as tem): a em vista, as da mesa, as de um mapa — e trocar as de um mapa (só quem mestra)
    campanha: () => camp,
    campanhas: () => campsMesa.map(c => Object.assign({}, c)),
    organizaCampanhas: () => organiza,                                   // (só o mestre da mesa diz de que campanha é cada mapa)
    campanhasDoMapa(id) {
      id = id || (App.mapa && App.mapa.id);
      if (App.papel === 'mestre') return campsDoMapa(id);
      const it = App.mapas.find(x => x.id === id);                       // (o jogador não recebe o documento do mapa: vale o da lista)
      return it && it.camps ? it.camps.slice() : [];
    },
    definirCampanhas,
    deQuais: cs => deQuais(Array.isArray(cs) ? cs : []),                 // "do mundo", "da campanha X", "das campanhas X e Y"
    // o mapa que está sendo mostrado é de outra campanha (não está na lista daqui)
    mostradoDeFora: () => !!App.mostrado && App.papel === 'mestre' && !App.mapas.some(m => m.id === App.mostrado),
    exportar, importar,
    salvarJa,

    // Versões mínimas: o painel troca pelas de verdade em iniciar().
    toast(texto) { console.info('[Mapa-múndi] ' + texto); },
    confirmar(o) { o = o || {}; return Promise.resolve(window.confirm([o.titulo, o.texto].filter(Boolean).join('\n\n'))); },
  };
  // "Ver como jogador": não edita enquanto isso; a tela redesenha a projeção.
  Object.defineProperty(App, 'comoJogador', {
    enumerable: true,
    get: () => comoJog,
    set(v) {
      v = !!v && App.papel === 'mestre';
      if (v === comoJog) return;
      comoJog = v;
      if (v && App.ferramenta !== 'sel') { App.ferramenta = 'sel'; App.emit('ferramenta', 'sel'); }
      podarSel();
      App.emit('vista', v);
      App.emit('muda', { origem: 'vista' });
    },
  });
  /* (lote 63) Os modos de trabalho de quem mestra: Sessão, Guerra, Política e Preparar. Cada um mostra só as ferramentas
     e as abas dele (a Seleção está em todos). Trocar de modo leva a ferramenta para Selecionar (quando a de agora não é
     do modo novo) e abre a aba principal do modo. O modo fica lembrado neste aparelho. Quem joga, o mestre em "Ver como
     jogador" e os testes de antes (a marca tinycats:testes-tudo-aberto) não têm modos. */
  const MODOS = [
    { id: 'sessao', nome: 'Sessão', fer: ['sel', 'g', 'e', 'm', 'd', 'w'], abas: ['selecao', 'hoje', 'linha'], dica: 'mover grupos, eventos do dia, marcadores, régua e caneta' },
    { id: 'guerra', nome: 'Guerra', fer: ['sel', 'x', 'f', 'd'], abas: ['selecao', 'exercitos', 'guerra'], dica: 'exércitos, frentes e batalhas' },
    { id: 'politica', nome: 'Política', fer: ['sel', 'r', 't'], abas: ['selecao', 'faccoes', 'corte', 'diplomacia', 'intrigas'], dica: 'reinos, corte, diplomacia e intrigas' },
    { id: 'preparar', nome: 'Preparar', fer: ['sel', 'h', 'p', 'n', 'r', 't'], abas: ['selecao', 'terreno', 'mapa'], dica: 'terreno, desenho, névoa e o mapa' },
  ];
  const CHAVE_MODO = 'tinycats:mundo:modo';
  // (os testes de antes e os do lote 26, que conferem os grupos de abas do mestre: tinycats:mundo:semModos)
  const COMO_ANTES_M = (() => { try { return localStorage.getItem('tinycats:testes-tudo-aberto') === '1' || localStorage.getItem('tinycats:mundo:semModos') === '1'; } catch (e) { return false; } })();
  let modoId = (() => { const v = guarda.ler(CHAVE_MODO); return MODOS.some(m => m.id === v) ? v : 'sessao'; })();
  const modoAtual = () => MODOS.find(m => m.id === modoId) || MODOS[0];
  App.MODOS = MODOS;
  App.comModos = () => App.papel === 'mestre' && !App.comoJogador && !COMO_ANTES_M;
  App.modo = () => modoAtual();
  App.modoDaAba = id => (id === 'selecao' ? null : MODOS.find(m => m.abas.includes(id)) || null);
  // o: { ferramenta, aba } — a ferramenta e a aba que vão abrir no modo novo (sem: Selecionar e a aba principal)
  App.mudarModo = (id, o) => {
    const md = MODOS.find(m => m.id === id); if (!md) return;
    o = o || {};
    const trocou = md.id !== modoId;
    modoId = md.id; guarda.gravar(CHAVE_MODO, md.id);
    if (o.ferramenta == null && App.ferramenta !== 'sel' && !md.fer.includes(App.ferramenta)) { App.ferramenta = 'sel'; App.emit('ferramenta', 'sel'); }
    const aba = o.aba || (trocou ? md.abas[1] || 'selecao' : null);
    if (aba && window.MundoPainel && MundoPainel.abrirAba) MundoPainel.abrirAba(aba, true);
    App.emit('modo', md.id);
  };
  /* (lote 63) Os modelos de unidade da mesa (tc/modelos.js): o documento mundo:modelos — o mesmo que o Clã lê —, ou,
     sem mesa, neste navegador. */
  const TM = () => (window.TC && TC.modelos) || null;
  App.modelos = () => {
    const T = TM(); if (!T) return [];
    if (modo === 'mesa') return T.lista(D ? dadosDoc(D.pegar(T.DOC)) : null);
    let v = null; try { v = JSON.parse(guarda.ler(T.LOCAL) || 'null'); } catch (e) { v = null; }
    return T.lista(v);
  };
  App.podeModelos = () => App.papel === 'mestre' && !App.comoJogador && !!TM() && (modo !== 'mesa' || !!D);
  App.gravarModelos = (lista, rotulo) => {
    const T = TM(); if (!App.podeModelos()) return false;
    const antes = App.modelos(), novo = T.docDe(lista);
    if (j(novo.lista) === j(antes)) return false;
    const gravar = l => { const d = T.docDe(l); if (modo === 'mesa') gravarDocMesa(T.DOC, { dados: d, vis: 'mesa' }); else guarda.gravar(T.LOCAL, j(d)); App.emit('modelos'); App.emit('muda', { origem: 'modelos' }); };
    gravar(novo.lista);
    if (rotulo && App.toast) App.toast(rotulo, 'Desfazer', () => gravar(antes));
    return true;
  };
  window.Mundo = App;
  // (lote 8) uma camada escondida ou travada neste aparelho tira da seleção o que está nela
  App.on('camadas', () => podarSel());
  if (DEBUG) window.__mundo = { App, N, get Tela() { return window.MundoTela; }, get Painel() { return window.MundoPainel; }, salvarJa, idb: () => idb };

  /* ---------------- o mapa aberto ---------------- */
  function foraDoMapa(fora, qual) { if (fora && typeof fora[qual] === 'function') { try { fora[qual](); } catch (e) { console.error(e); } } }
  function mudarMapa(rotulo, fn) {
    if (!App.mapa || typeof fn !== 'function') return false;
    let rasc = N.copia(App.mapa), r;
    try { r = fn(rasc); } catch (e) { console.error(e); App.toast('Não deu para fazer isso agora.'); return false; }
    if (r === false) return false;
    if (r && typeof r === 'object' && Array.isArray(r.objs)) rasc = r;              // fn que devolve o mapa pronto também vale
    const novo = N.normalizarMapa(rasc);
    novo.id = App.mapa.id;                                                         // o id do mapa não muda por aqui
    const jn = j(novo);
    if (jn === jAtual) return false;                                               // nada mudou: nem passo, nem gravação
    pilhaDesfazer.push({ rotulo: String(rotulo || ''), json: jAtual, n: ++contaPasso });
    if (pilhaDesfazer.length > MAX_DESFAZER) pilhaDesfazer.shift();
    pilhaRefazer = [];
    trocarConteudo(novo, jn, { origem: 'local', rotulo: String(rotulo || '') });
    agendarGravacao();
    return true;
  }
  function trocarConteudo(novo, jn, info) {
    const antes = App.mapa;
    App.mapa = novo; jAtual = jn;
    podarSel();
    if (!antes || !novo || antes.nome !== novo.nome || antes.oculto !== novo.oculto) { if (atualizarLista()) App.emit('mapas', App.mapas); }
    App.emit('muda', info);
  }
  // Abre outro mapa (ou nenhum): desfazer e seleção recomeçam.
  function abrir(m, emitir = true) {
    App.mapa = m; jAtual = m ? j(m) : null;
    pilhaDesfazer = []; pilhaRefazer = [];
    const tinhaSel = App.sel.length > 0;
    App.sel = [];
    // a "sombra" é o que está guardado deste mapa agora: a próxima gravação compara com ela para ver se outra aba
    // ou outro aparelho mexeu nele nesse meio-tempo
    if (m && App.papel === 'mestre') {
      if (modo === 'local') { const cru = lerLocal().mapas[m.id]; sombraLocal = cru ? j(N.normalizarMapa(Object.assign({}, cru, { id: m.id }))) : null; }
      else { const d = docMapa(m.id); if (d) sombraDoc.set(m.id, j(d)); }
    }
    if (m) lembrarAtual(m.id);
    atualizarLista();
    if (m && modo === 'mesa') setTimeout(linhasDasCampanhas, 0);
    if (!emitir) return;
    if (tinhaSel) App.emit('sel', App.sel);
    App.emit('mapas', App.mapas);
    App.emit('muda', { origem: 'troca' });
  }
  // o que dá para escolher: o que está na vista, menos o que está numa camada escondida ou travada neste aparelho (lote 8)
  function escolhiveis() {
    const v = App.vista(), Cm = window.MundoCamadas;
    return new Set(v ? v.objs.filter(o => !Cm || Cm.objLivre(o)).map(o => o.id) : []);
  }
  function podarSel() {
    if (!App.sel.length) return;
    const existe = escolhiveis();
    const nova = App.sel.filter(id => existe.has(id));
    if (nova.length !== App.sel.length) { App.sel = nova; App.emit('sel', nova); }
  }
  /* (lote 27) A linha do tempo de cada campanha: no mapa que tem linha do tempo, a campanha que vê o mapa (do mundo, ou
     marcada nele) e ainda não tem linha ganha a dela, na data da linha que está no mapa agora — a campanha criada depois
     que a linha do tempo começou não fica sem data. Só quem organiza as campanhas (o mestre da mesa); dá para desfazer. */
  function linhasDasCampanhas() {
    const m = App.mapa;
    if (modo !== 'mesa' || App.papel !== 'mestre' || !organiza || !m || !m.linha || !campsMesa.length) return;
    const cs = campsDoMapa(m.id);
    // (só ids que a linha do tempo aceita — os de campanha são assim; um id fora disso seria apagado da linha, e ela nasceria de novo a cada vez)
    const faltam = campsMesa.filter(c => !c.encerrada && /^[a-z0-9]{4,16}$/.test(c.id) && (!cs.length || cs.includes(c.id)) && !m.linha.lin.some(l => l.camp === c.id));
    if (!faltam.length) return;
    const at = N.linhaAtiva(m), d = at ? N.dataDaLinha(m, at) : { dia: m.cal.dia, tempo: m.cal.tempo || 0 };
    const r = App.mudar(faltam.length === 1 ? 'a linha da campanha ' + faltam[0].nome : 'as linhas das campanhas novas', mm => {
      let fez = false;
      for (const c of faltam) {
        if (mm.linha.lin.some(l => l.camp === c.id)) continue;
        const id = N.linhaNova(mm, { nome: c.nome, camp: c.id, dia: d.dia });
        const l = id && N.linhaDe(mm, id);
        if (l) { l.tempo = d.tempo || 0; fez = true; }
      }
      return fez ? undefined : false;
    });
    if (r !== false) App.toast((faltam.length === 1 ? 'A campanha ' + faltam[0].nome + ' ganhou a linha dela' : 'As campanhas ' + faltam.map(c => c.nome).join(', ') + ' ganharam as linhas delas') + ' na linha do tempo, na data de agora.');
  }
  function resumo(d, id) {
    const n = N.normalizarMapa({ nome: d && d.nome, oculto: d && d.oculto });       // só o nome e o "escondido", do jeito normalizado
    return { id, nome: n.nome, oculto: n.oculto };
  }
  // Numa mesa com campanhas, cada item da lista diz de quais o mapa é ([] = do mundo). Sem campanhas, o item é o de sempre.
  const comCamps = (r, cs) => (campsMesa.length ? Object.assign(r, { camps: cs.slice() }) : r);
  const itemDoJogador = m => comCamps({ id: m.id, nome: m.nome, oculto: false }, m.camps || []);
  // As campanhas de um mapa da mesa: as da linha do documento dele (a que ainda não está aqui: nenhuma).
  function campsDoMapa(id) { return modo === 'mesa' && D && id ? campsDoc(D.pegar(PRE_MAPA + id)) : []; }
  const nomeDaCampanha = id => { const c = campsMesa.find(x => x.id === id); return c ? c.nome : null; };
  // "do mundo", "da campanha X", "das campanhas X e Y" (a que quem usa não vê fica sem nome: "de outra campanha")
  function deQuais(cs) {
    if (!cs.length) return 'do mundo';
    const nomes = cs.map(nomeDaCampanha).filter(Boolean);
    if (!nomes.length) return 'de outra campanha';
    if (nomes.length === 1) return 'da campanha ' + nomes[0];
    return 'das campanhas ' + nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
  }
  /* Os campos de uma gravação com as campanhas do documento. A coluna só vai quando há o que dizer: numa mesa sem
     campanhas ela nem existe para quem grava (e num banco de antes das campanhas, não existe mesmo). */
  function comColuna(campos, cs, idDoc) {
    if (cs.length || campsDoc(D && D.pegar(idDoc)).length) campos.campanhas = cs.slice();
    return campos;
  }
  // Todos os mapas da mesa (de todas as campanhas), como estão agora: o aberto vale como está na tela.
  function todosOsMapas() {
    const lista = docsMapas().map(l => Object.assign(resumo(l.dados, l.id.slice(PRE_MAPA.length)), { camps: campsDoc(l) }));
    if (App.mapa && App.papel === 'mestre') {
      const i = lista.findIndex(x => x.id === App.mapa.id), r = { id: App.mapa.id, nome: App.mapa.nome, oculto: App.mapa.oculto, camps: campsDoMapa(App.mapa.id) };
      if (i >= 0) lista[i] = r; else lista.push(r);
    }
    return lista.sort(porNome);
  }
  // A lista do seletor de mapas. O mapa aberto vale como está agora (pode ainda não ter sido gravado).
  function atualizarLista() {
    let lista;
    if (modo === 'local') {
      const est = lerLocal();
      for (const [id, m] of pendentes) est.mapas[id] = m;                        // os que não couberam no navegador
      lista = Object.keys(est.mapas).map(id => resumo(est.mapas[id], id));
    }
    // (na mesa, quem mestra tem na lista os mapas da campanha em vista e os do mundo)
    else if (App.papel === 'mestre') lista = docsMapas().filter(l => naVista(campsDoc(l))).map(l => comCamps(resumo(l.dados, l.id.slice(PRE_MAPA.length)), campsDoc(l)));
    else lista = lerIndice().mapas.map(itemDoJogador);
    if (App.mapa && App.papel === 'mestre') {
      const cs = campsDoMapa(App.mapa.id);
      const i = lista.findIndex(x => x.id === App.mapa.id), r = comCamps({ id: App.mapa.id, nome: App.mapa.nome, oculto: App.mapa.oculto }, cs);
      if (i >= 0) lista[i] = r; else if (naVista(cs)) lista.push(r);
    }
    if (App.papel === 'mestre') lista.sort(porNome);
    const mudou = j(lista) !== j(App.mapas);
    App.mapas = lista;
    return mudou;
  }
  function carregarMapa(id) {
    if (modo === 'local') {
      if (pendentes.has(id)) return N.copia(pendentes.get(id));                    // a versão daqui, que ainda não coube
      const est = lerLocal();
      return est.mapas[id] ? N.normalizarMapa(Object.assign({}, est.mapas[id], { id })) : null;
    }
    return App.papel === 'mestre' ? docMapa(id) : docPub(id);
  }
  // (o último mapa aberto é lembrado por mesa e por campanha em vista: cada campanha reabre no mapa dela)
  const chaveAtual = () => 'tinycats:mundo:atual:' + App.mesa.id + (camp ? '@' + camp : '');
  function lembrarAtual(id) {
    if (App.papel !== 'mestre') return;
    if (modo === 'mesa') { guarda.gravar(chaveAtual(), id); return; }
    const est = lerLocal();
    if (est.atual === id || !est.mapas[id]) return;
    est.atual = id;
    gravarEstado(est);
  }

  /* ---------------- trocar, criar, apagar ---------------- */
  function trocarMapa(id) {
    if (App.mapa && App.mapa.id === id) return true;
    salvarJa();
    // (um atalho pode apontar para um mapa de outra campanha: quem mestra o abre na campanha dele)
    if (id && modo === 'mesa' && App.papel === 'mestre' && D.pegar(PRE_MAPA + id) && !naVista(campsDoMapa(id))) {
      App.toast('Este mapa é ' + deQuais(campsDoMapa(id)) + ': para abri-lo, troque de campanha no menu da mesa.');
      return false;
    }
    const m = id ? carregarMapa(id) : null;
    if (!m) {
      App.toast(App.papel === 'mestre' ? 'Este mapa não existe mais.' : 'Este mapa ainda não chegou. Tente de novo em instantes.');
      if (atualizarLista()) App.emit('mapas', App.mapas);
      return false;
    }
    abrir(m);
    return true;
  }
  /* Põe um mapa novo na coleção (navegador ou mesa) e abre. Na mesa, o que entra (criado, importado, duplicado) começa
     escondido dos jogadores: só vai para eles com o clique em "Mostrar aos jogadores". O "Desfazer" de um mapa
     apagado (esconder = false) devolve o mapa como ele era. */
  /* camps: as campanhas do mapa que entra. Sem dizer, ele nasce do mundo — compartilhado com todas as campanhas (lote 27:
     antes, nascia na campanha em vista). O mestre auxiliar, que não passa mapas de uma campanha para outra, continua
     criando na campanha em vista. A cópia de um mapa fica nas do original, e o mapa que volta de um "Apagar", nas que
     tinha. */
  function adicionarMapa(m, esconder = true, camps) {
    salvarJa();
    if (modo === 'mesa' && esconder) m.oculto = true;
    let gravou = true;
    if (modo === 'local') {
      const est = lerLocal();
      est.mapas[m.id] = m; est.atual = m.id;
      gravou = gravarEstado(est);
      if (!gravou) pendentes.set(m.id, m);                                      // fica na tela; o aviso de espaço já saiu
    } else {
      gravarDocMesa(PRE_MAPA + m.id, comColuna({ dados: N.copia(m), vis: 'mestre' }, camps || (organiza || !camp ? [] : [camp]), PRE_MAPA + m.id));
      sombraDoc.set(m.id, j(m));
      tirarOferta();
    }
    abrir(m);
    if (modo === 'mesa') { sincronizarPub(m.id); sincronizarIndice(); }
    if (gravou) marcarSalvo('ok', modo === 'local' ? 'Salvo neste navegador' : 'Salvo na mesa');
    return m;
  }
  const avisoEscondido = () => (modo === 'mesa' ? ' Está escondido dos jogadores até você mostrar.' : '');
  function criarMapa(nome, o) {
    if (App.papel !== 'mestre') return null;
    o = o || {};
    return adicionarMapa(N.mapaNovo(nome, { larg: o.larg, alt: o.alt }));
  }
  function duplicarMapa(id) {
    if (App.papel !== 'mestre') return null;
    salvarJa();
    const m = carregarMapa(id || (App.mapa && App.mapa.id));
    if (!m) return null;
    const c = N.normalizarMapa(Object.assign(N.copia(m), { id: N.novoId('mp'), nome: m.nome + ' (cópia)' }));
    adicionarMapa(c, true, modo === 'mesa' ? campsDoMapa(m.id) : undefined);
    App.toast('Mapa duplicado: ' + c.nome + '.' + avisoEscondido());
    return c;
  }
  function renomearMapa(nome) {
    const n = String(nome == null ? '' : nome).trim();
    if (!n) return false;
    return App.mudar('renomear o mapa', m => { m.nome = n; });
  }
  // A confirmação é do painel; aqui o mapa sai e o aviso oferece desfazer (traz de volta igual).
  function apagarMapa(id) {
    if (App.papel !== 'mestre') return false;
    id = id || (App.mapa && App.mapa.id);
    if (!id) return false;
    salvarJa();
    const m = carregarMapa(id), cs = campsDoMapa(id);
    if (!m) return false;
    if (modo === 'local') {
      const est = lerLocal();
      delete est.mapas[id]; pendentes.delete(id);
      if (est.atual === id) est.atual = null;
      gravarEstado(est);
    } else {
      apagarDocMesa(PRE_MAPA + id);
      apagarDocMesa(PRE_HEXM + id);
      apagarDocMesa(PRE_PINM + id);                                     // (lote 203)
      sombraDoc.delete(id);
      if (App.mostrado === id) App.mostrado = null;
    }
    if (App.mapa && App.mapa.id === id) {
      App.mapa = null; jAtual = null;
      atualizarLista();
      const prox = App.mapas[0] ? carregarMapa(App.mapas[0].id) : null;
      abrir(prox);
    } else if (atualizarLista()) App.emit('mapas', App.mapas);
    if (modo === 'mesa') { sincronizarPub(id); sincronizarIndice(); soltarImagemDepois(m); }
    App.toast('Mapa apagado: ' + m.nome, 'Desfazer', () => restaurarMapa(m, cs), 10000);
    return true;
  }
  function restaurarMapa(m, cs) {
    if (carregarMapa(m.id)) { trocarMapa(m.id); return; }
    restaurados.add(m.id);
    adicionarMapa(N.copia(m), false, modo === 'mesa' ? cs : undefined);
    App.toast('Mapa de volta: ' + m.nome);
  }

  /* ---------------- gravação ---------------- */
  let tLocal = 0, sombraLocal = null, avisouEspaco = false;
  const pendentes = new Map();                       // sem mesa: mapas que não couberam no navegador (id → Mapa)
  function marcarSalvo(estado, texto) {
    App.salvo = { estado, texto };
    const el = $('salvo');
    if (el) {
      el.textContent = texto;
      el.classList.toggle('ruim', estado === 'erro');
      el.title = estado === 'erro' ? 'O que está na tela continua aqui. Exporte uma cópia (.json) para não perder nada.' : '';
    }
    App.emit('salvo', App.salvo);
  }
  /* Sem mesa, grava no navegador um pouco depois (várias mudanças seguidas viram uma gravação só). Na mesa, o mapa e
     a projeção vão para a casca na hora: ela mesma junta as escritas de cada documento e esvazia a fila quando a
     página sai. Esperar aqui perderia a última mudança ao recarregar ou fechar a aba (a casca sai junto com esta
     moldura e não recebe mais nada) — inclusive um "Esconder dos jogadores" recém-marcado. */
  function agendarGravacao() {
    if (App.papel !== 'mestre' || !App.mapa) return;
    marcarSalvo('salvando', 'Salvando…');
    if (modo === 'local') { clearTimeout(tLocal); tLocal = setTimeout(gravarLocal, ESPERA.local); return; }
    gravarDoc();
    publicar();
    tropasParaFichas(App.mapa);                          // (lote 41) as tropas das fichas ligadas acompanham
  }
  // Manda agora o que estava esperando (antes de trocar de mapa, ao sair da página…). Sem espaço no navegador,
  // tenta de novo: pode ter sobrado espaço.
  function salvarJa() {
    if (tLocal || (modo === 'local' && pendentes.size)) { clearTimeout(tLocal); gravarLocal(); }
  }

  /* ---- sem mesa: no navegador ---- */
  function lerLocal() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { v = null; }
    const mapas = v && v.mapas && typeof v.mapas === 'object' && !Array.isArray(v.mapas) ? v.mapas : {};
    let atual = v && typeof v.atual === 'string' ? v.atual : null;
    for (const k of Object.keys(mapas)) {
      if (!mapas[k] || typeof mapas[k] !== 'object') { delete mapas[k]; continue; }
      if (idValido(k)) continue;
      // chave que não serve de id (dado antigo, lixo): ganha um id derivado dela, sempre o mesmo — assim o mapa não
      // aparece em dobro nem ganha uma cópia nova a cada gravação, e "Apagar" o encontra (a próxima gravação conserta)
      let h = 0;
      for (const c of k) h = (h * 31 + c.codePointAt(0)) >>> 0;
      let nk = 'mp_' + h.toString(36);
      while (mapas[nk] || !idValido(nk)) nk += '_';
      mapas[nk] = mapas[k]; delete mapas[k];
      if (atual === k) atual = nk;
    }
    return { atual, mapas };
  }
  function gravarEstado(est) {
    for (const [id, m] of pendentes) est.mapas[id] = m;                         // o que não coube antes tenta junto
    try {
      localStorage.setItem(CHAVE, j(est));
      avisouEspaco = false;
      pendentes.clear();
      return true;
    } catch (e) {
      marcarSalvo('erro', 'Sem espaço no navegador');
      if (!avisouEspaco) {
        avisouEspaco = true;
        App.toast('O navegador ficou sem espaço para guardar o mapa. O que está na tela continua aqui; exporte uma cópia (.json) para não perder nada.', 'Exportar', () => App.exportar(), 12000);
      }
      return false;
    }
  }
  // Relê o que está guardado e troca só o mapa aberto: outra aba pode ter mexido em outro mapa nesse meio-tempo.
  // E se mexeu neste (ou o apagou), não grava por cima às cegas: junta as duas mudanças (ou deixa apagado).
  function gravarLocal() {
    tLocal = 0;
    if (!App.mapa || App.papel !== 'mestre') return;
    const est = lerLocal(), id = App.mapa.id, cru = est.mapas[id];
    if (!cru && sombraLocal != null && !pendentes.has(id)) { sumiuOAtual('Este mapa foi apagado em outra aba. A última mudança daqui não foi gravada.'); return; }
    if (cru && sombraLocal != null) {
      const deles = N.normalizarMapa(Object.assign({}, cru, { id })), jd = j(deles);
      if (jd !== sombraLocal && jd !== jAtual) juntarDeFora(sombraLocal, deles, 'O mapa mudou em outra aba enquanto você mexia aqui. As duas mudanças foram juntadas; o desfazer recomeça daqui.');
      sombraLocal = jd;
    }
    pendentes.set(id, App.mapa); est.atual = id;                               // sem espaço, fica aqui na memória até caber
    if (gravarEstado(est)) { sombraLocal = jAtual; marcarSalvo('ok', 'Salvo neste navegador'); }
  }

  /* ---- na mesa ---- */
  const sombraDoc = new Map(), sombraPub = new Map(), restaurados = new Set();
  let sombraIndice = null;
  // O jogador nunca grava nada na mesa: as duas portas de escrita conferem o papel.
  function gravarDocMesa(id, campos, opt) { if (modo === 'mesa' && App.papel === 'mestre' && D) D.gravar(id, semPint(id, semHex(id, campos, opt), opt), undefined, opt); }
  // (o banco devolve as chaves em outra ordem: comparar o texto diria que mudou)
  function mesmaGrade(a, b) {
    const ka = Object.keys(a);
    if (ka.length !== Object.keys(b).length) return false;
    for (const k of ka) { const x = a[k], y = b[k]; if (x !== y && j(x) !== j(y)) return false; }
    return true;
  }
  // (quem sabe a revisão é a casca: a cópia desta moldura não acompanha a volta das próprias gravações)
  function hexNoBanco(idHex) {
    let l = null;
    try { const c = window.parent !== window && window.parent.TC && window.parent.TC.dados && window.parent.TC.dados.col('documentos'); l = c && c.pegar ? c.pegar(idHex) : null; } catch (e) { /* sem casca */ }
    if (!l && D) l = D.pegar(idHex);
    return !!l && !l.apagado && l.rev > 0;
  }
  // grava a grade separada, se mudou (e a campanha, que acompanha a do mapa)
  function gravarGrade(idHex, hexes, vis, cs, opt) {
    const atual = hexesDe(idHex);
    if (!D.pegar(idHex) || !atual || !mesmaGrade(atual, hexes) || !mesmas(campsDoc(D.pegar(idHex)), cs)) D.gravar(idHex, Object.assign({ dados: { hexes }, vis }, cs.length || campsDoc(D.pegar(idHex)).length ? { campanhas: cs.slice() } : {}), undefined, opt);
  }
  /* Tira a grade de uma cópia do mapa que vai para a mesa. Ela só sai depois que a separada está no banco: até lá a cópia
     vai inteira, e uma falha de rede no meio do caminho nunca deixa um mapa sem grade. A projeção de uma data com grade
     diferente da dos jogadores fica com a dela. */
  function semHex(id, campos, opt) {
    if (!campos || !campos.dados || typeof campos.dados !== 'object' || !campos.dados.hexes || typeof campos.dados.hexes !== 'object') return campos;
    let idHex = null;
    if (id.startsWith(PRE_MAPA)) { const mid = id.slice(PRE_MAPA.length); idHex = PRE_HEXM + mid; gravarGrade(idHex, campos.dados.hexes, 'mestre', campsDoMapa(mid), opt); }
    else if (id.startsWith(PRE_PUB)) { const mid = id.slice(PRE_PUB.length); idHex = PRE_HEXP + mid; gravarGrade(idHex, campos.dados.hexes, 'mesa', campsDoMapa(mid)); }
    else if (id.startsWith(PRE_PUBC)) { idHex = PRE_HEXP + id.slice(PRE_PUBC.length).split('@')[0]; const h = hexesDe(idHex); if (!h || !mesmaGrade(h, campos.dados.hexes)) return campos; }
    else return campos;
    if (!hexNoBanco(idHex)) return campos;
    const dados = Object.assign({}, campos.dados); delete dados.hexes;
    return Object.assign({}, campos, { dados });
  }
  // a cópia que está na mesa ainda leva a grade, que já está no banco em separado: vale regravar sem ela
  const gradeSobrando = (l, idHex) => temHex(dadosDoc(l)) && hexNoBanco(idHex);
  /* ---- (lote 203) a pintura separada ---- */
  const temPint = d => !!d && !!d.pintura && typeof d.pintura === 'object' && Array.isArray(d.pintura.ops) && d.pintura.ops.length > 0;
  const pintDe = idDoc => { const d = D ? dadosDoc(D.pegar(idDoc)) : null; return d && d.pintura && typeof d.pintura === 'object' && !Array.isArray(d.pintura) ? d.pintura : null; };
  // (o banco devolve as chaves em outra ordem: compara com as chaves em ordem)
  const emOrdem = x => (Array.isArray(x) ? x.map(emOrdem) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { o[k] = emOrdem(x[k]); return o; }, {}) : x);
  const mesmaPint = (a, b) => a === b || j(emOrdem(a)) === j(emOrdem(b));
  function gravarPint(idP, pintura, vis, cs, opt) {
    const atual = pintDe(idP), l = D.pegar(idP);
    if (!dadosDoc(l) || !atual || !mesmaPint(atual, pintura) || !mesmas(campsDoc(l), cs)) D.gravar(idP, Object.assign({ dados: { pintura }, vis }, cs.length || campsDoc(l).length ? { campanhas: cs.slice() } : {}), undefined, opt);
  }
  /* Tira a pintura de uma cópia do mapa que vai para a mesa, depois que a separada está no banco (até lá vai inteira).
     Sem traços, ela fica dentro (é pequena) — e a separada, se existir, acompanha (vazia), para não voltar a valer. */
  function semPint(id, campos, opt) {
    if (!campos || !campos.dados || typeof campos.dados !== 'object' || !('pintura' in campos.dados)) return campos;
    let idP = null, vis = 'mesa', cs = [];
    if (id.startsWith(PRE_MAPA)) { const mid = id.slice(PRE_MAPA.length); idP = PRE_PINM + mid; vis = 'mestre'; cs = campsDoMapa(mid); }
    else if (id.startsWith(PRE_PUB)) { const mid = id.slice(PRE_PUB.length); idP = PRE_PINP + mid; cs = campsDoMapa(mid); }
    else if (id.startsWith(PRE_PUBC)) {
      if (!temPint(campos.dados)) return campos;
      idP = PRE_PINP + id.slice(PRE_PUBC.length).split('@')[0];
      const p = pintDe(idP);
      if (!p || !mesmaPint(p, campos.dados.pintura) || !hexNoBanco(idP)) return campos;
      const dados = Object.assign({}, campos.dados); delete dados.pintura;
      return Object.assign({}, campos, { dados });
    } else return campos;
    if (!temPint(campos.dados)) { if (temPint({ pintura: pintDe(idP) })) gravarPint(idP, campos.dados.pintura || { alfa: 1, ops: [] }, vis, cs, opt); return campos; }
    gravarPint(idP, campos.dados.pintura, vis, cs, opt);
    if (!hexNoBanco(idP)) return campos;
    const dados = Object.assign({}, campos.dados); delete dados.pintura;
    return Object.assign({}, campos, { dados });
  }
  function comPint(d, idP) {
    if (!d || temPint(d)) return d;
    const p = pintDe(idP);
    return p && temPint({ pintura: p }) ? Object.assign({}, d, { pintura: p }) : d;
  }
  const pintSobrando = (l, idP) => temPint(dadosDoc(l)) && hexNoBanco(idP);
  function apagarDocMesa(id) { if (modo === 'mesa' && App.papel === 'mestre' && D && D.pegar(id)) D.apagar(id); }
  const dadosDoc = l => (l && !l.apagado && l.dados && typeof l.dados === 'object' && !Array.isArray(l.dados) ? l.dados : null);
  /* As cenas da mesa, como a aba Cenas as guarda nos documentos da mesa: [{ id, nome }], na ordem do mestre.
     Devolve null fora de uma mesa (aí vale a lista que a aba Cenas deixa neste navegador). O jogador não recebe
     as cenas do mestre, então para ele a lista vem vazia. Com campanhas: as cenas da campanha em vista e as do mundo. */
  App.cenasDaMesa = () => {
    if (modo !== 'mesa' || !D) return null;
    const idx = dadosDoc(D.pegar('cenas:indice')), ordem = idx && Array.isArray(idx.ordem) ? idx.ordem : [], cenas = [];
    for (const l of D.todas()) {
      const m = /^cena:([A-Za-z0-9_-]{1,60}):m$/.exec(l.id || ''), d = dadosDoc(l);
      if (m && d && m[1] !== 'pub' && m[1] !== 'pedido' && naVista(campsDoc(l))) cenas.push({ id: m[1], nome: String(d.name || 'Cena') });
    }
    return cenas.sort((a, b) => (ordem.indexOf(a.id) + 1 || 1e9) - (ordem.indexOf(b.id) + 1 || 1e9));
  };
  function docsMapas() { return D ? D.todas().filter(l => typeof l.id === 'string' && l.id.startsWith(PRE_MAPA) && idValido(l.id.slice(PRE_MAPA.length)) && dadosDoc(l)) : []; }
  const hexesDe = idDoc => { const d = D ? dadosDoc(D.pegar(idDoc)) : null; return d && d.hexes && typeof d.hexes === 'object' && !Array.isArray(d.hexes) ? d.hexes : null; };
  const temHex = d => !!d && !!d.hexes && typeof d.hexes === 'object' && !Array.isArray(d.hexes) && Object.keys(d.hexes).length > 0;
  /* A cópia com a grade. Na projeção, a que veio com grade dentro vale como está (pode ser a de outra data). No mapa do mestre,
     soma-se a separada: um aparelho ainda na versão antiga, que não recebeu a grade, grava só o que mexeu, e nada se perde. */
  function comHex(d, idHex, somar) {
    const h = hexesDe(idHex);
    if (!h) return d;
    if (!temHex(d)) return Object.assign({}, d, { hexes: h });
    return somar ? Object.assign({}, d, { hexes: Object.assign({}, h, d.hexes) }) : d;
  }
  function docMapa(id) { const d = D ? dadosDoc(D.pegar(PRE_MAPA + id)) : null; return d ? N.normalizarMapa(Object.assign({}, comPint(comHex(d, PRE_HEXM + id, true), PRE_PINM + id), { id })) : null; }
  function docPub(id) {
    const dc = D && camp && App.papel !== 'mestre' ? dadosDoc(D.pegar(PRE_PUBC + id + '@' + camp)) : null;      // (lote 20) a da data da campanha dele
    const d = dc || (D ? dadosDoc(D.pegar(PRE_PUB + id)) : null);
    return d ? N.normalizarMapa(Object.assign({}, comPint(comHex(d, PRE_HEXP + id), PRE_PINP + id), { id })) : null;
  }
  /* O índice: os mapas do mundo que os jogadores podem abrir (com o nome) e o mapa que está sendo mostrado — que, numa
     mesa com campanhas, pode ser um mapa de campanha, que não está na lista do índice. */
  function normIndice(d) {
    const ok = typeof d === 'object' && d && Array.isArray(d.mapas) ? d.mapas : [];
    const mapas = ok.filter(m => m && idValido(m.id)).map(m => ({ id: m.id, nome: typeof m.nome === 'string' && m.nome.trim() ? m.nome : 'Mapa sem nome' }));
    const mostrado = d && idValido(d.mostrado) ? d.mostrado : null;
    return { mapas, mostrado };
  }
  /* O que o jogador pode abrir: os mapas do mundo (pelo índice) e os da campanha em vista (pelas projeções que ele
     recebe: o banco só entrega as das campanhas de que ele participa). O mapa mostrado só vale se for um desses. */
  function lerIndice() {
    const idx = normIndice(D ? dadosDoc(D.pegar(INDICE)) : null), mapas = idx.mapas.map(m => ({ id: m.id, nome: m.nome, camps: [] }));
    let deCampanha = false;
    if (D) for (const l of D.todas()) {
      if (typeof l.id !== 'string' || !l.id.startsWith(PRE_PUB)) continue;
      const id = l.id.slice(PRE_PUB.length), d = dadosDoc(l), cs = campsDoc(l);
      if (!d || !cs.length || !naVista(cs) || !idValido(id) || mapas.some(m => m.id === id)) continue;
      mapas.push({ id, nome: resumo(d, id).nome, camps: cs });
      deCampanha = true;
    }
    if (deCampanha) mapas.sort(porNome);
    return { mapas, mostrado: mapas.some(m => m.id === idx.mostrado) ? idx.mostrado : null };
  }

  /* Antes de gravar, confere se outro aparelho mexeu neste mapa desde a última vez (a mudança de fora fica esperando
     enquanto alguém digita ou arrasta aqui). Gravar por cima às cegas desfaria o que foi feito lá — um "Esconder dos
     jogadores" voltaria atrás, um mapa apagado voltaria à mesa. Então junta as duas mudanças, ou deixa apagado. */
  function gravarDoc() {
    const m = App.mapa;
    if (!m || App.papel !== 'mestre' || modo !== 'mesa') return;
    const id = m.id, base = sombraDoc.get(id), cru = dadosDoc(D.pegar(PRE_MAPA + id));
    if (!cru && base !== undefined) { sombraDoc.delete(id); sumiuOAtual('Este mapa foi apagado em outro aparelho. A última mudança daqui não foi gravada.'); return; }
    if (cru && j(cru) !== base) {
      const deles = docMapa(id), jd = j(deles);
      if (jd !== base && jd !== jAtual) juntarDeFora(base, deles, 'O mapa mudou em outro aparelho enquanto você mexia aqui. As duas mudanças foram juntadas; o desfazer recomeça daqui.');
      sombraDoc.set(id, jd);
    }
    if (sombraDoc.get(id) !== jAtual) {
      gravarDocMesa(PRE_MAPA + id, { dados: JSON.parse(jAtual), vis: 'mestre' }, { cas: true });     // (lote 66: conferindo a versão também na casca)
      sombraDoc.set(id, jAtual);
    }
    marcarSalvo('ok', 'Salvo na mesa');
  }
  function publicar() {
    if (App.papel !== 'mestre') return;
    if (App.mapa) sincronizarPub(App.mapa.id);
    sincronizarIndice();
  }
  // Escondido no que está gravado na mesa (outro aparelho pode ter escondido agora há pouco): esconder vence.
  function escondidoNaMesa(id) { const d = D ? dadosDoc(D.pegar(PRE_MAPA + id)) : null; return !!d && resumo(d, id).oculto; }
  /* (lote 8) As bandeiras dos clãs ligados às facções: facção → brasão. Os clãs inteiros (cla:c:, de quem mestra o Clã)
     valem primeiro; depois, o que a mesa vê de cada um (cla:pub:). A imagem só vai quando é do banco (https). */
  let brasoesVer = 0, viuClas = false;
  function brasoesDosClas() {
    const out = new Map();
    if (modo !== 'mesa' || !D) return out;
    const docs = D.todas().filter(l => typeof l.id === 'string' && (l.id.startsWith('cla:c:') || l.id.startsWith('cla:pub:')));
    if (docs.some(l => l.id.startsWith('cla:c:'))) viuClas = true;              // (este aparelho lê os clãs inteiros)
    for (const pre of ['cla:c:', 'cla:pub:']) {
      const lista = docs.filter(l => l.id.startsWith(pre)).map(l => dadosDoc(l)).filter(d => d && !d.oculto && d.faccao && typeof d.faccao.id === 'string' && d.brasao);
      lista.sort((a, b) => (b.jogadores ? 1 : 0) - (a.jogadores ? 1 : 0) || (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
      for (const d of lista) {
        if (out.has(d.faccao.id)) continue;
        const C = window.ClaNucleo, b = C && C.normBrasao ? C.normBrasao(d.brasao) : d.brasao, br = N.normBr ? N.normBr(Object.assign({}, b, { img: b && typeof b.img === 'string' && /^https:/.test(b.img) ? b.img : null })) : null;
        if (br) out.set(d.faccao.id, br);
      }
    }
    return out;
  }
  // (lote 10, parte 3) os clãs que este aparelho lê (ver App.clas)
  const CLA_LOCAL = 'tinycats:cla:local';
  function clasLidos() {
    const out = new Map(), C = window.ClaNucleo;
    let docs = [];
    if (modo === 'mesa') { if (D) docs = D.todas().filter(l => typeof l.id === 'string' && l.id.startsWith('cla:c:')).map(l => [l.id.slice(6), dadosDoc(l)]); }
    else {
      let loc = null;
      try { loc = JSON.parse(localStorage.getItem(CLA_LOCAL) || 'null'); } catch (e) { loc = null; }
      if (loc && typeof loc === 'object' && !Array.isArray(loc)) docs = Object.keys(loc).filter(k => k.startsWith('cla:c:')).map(k => [k.slice(6), loc[k]]);
    }
    for (const [id, d] of docs) {
      if (!d || typeof d !== 'object' || !/^[A-Za-z0-9_:.-]{1,80}$/.test(id)) continue;
      const cons = C && typeof C.normConstrucoes === 'function' ? C.normConstrucoes(d.construcoes) : [];
      out.set(id, { id, nome: String(d.nome || 'Clã').slice(0, 60), fac: d.faccao && typeof d.faccao.id === 'string' ? d.faccao.id : null,
        cons: cons.map(k => ({ id: k.id, nome: k.nome, ico: k.ico, nivel: k.nivel, efeito: k.efeito })), jog: !!d.jogadores });
    }
    return new Map([...out].sort((a, b) => (b[1].jog ? 1 : 0) - (a[1].jog ? 1 : 0) || a[1].nome.localeCompare(b[1].nome, 'pt-BR')));
  }
  function lerClas() {
    const novo = clasLidos();
    if (j([...novo]) === j([...App.clas])) return false;
    App.clas = novo;
    return true;
  }
  // (lote 10, parte 6) para a projeção: os clãs, para a produção das sedes na economia da facção dos jogadores
  const projOpts = () => ({ clas: id => App.infoDoCla(id) });
  /* (lote 10, parte 6) O rascunho do Jornal (a página Jornal), para o resumo da semana: fn mexe numa cópia (normalizada
     pelo núcleo do Jornal; false desiste). Sem o documento do rascunho, ele começa do jornal publicado, como na página
     Jornal. Na mesa, o documento jornal:rascunho; sem mesa, o deste navegador. Só quem mestra. → true se gravou */
  const J_RAS = 'jornal:rascunho', J_PUB = 'jornal:pub', J_RAS_L = 'tinycats:jornal:rascunho', J_PUB_L = 'tinycats:jornal:pub';
  function mudarRascunhoJornal(fn) {
    const JN = window.JornalNucleo;
    if (!JN || App.papel !== 'mestre' || typeof fn !== 'function' || (modo === 'mesa' && !D)) return false;
    const lerL = k => { try { return JSON.parse(guarda.ler(k) || 'null'); } catch (e) { return null; } };
    const r0 = modo === 'mesa' ? dadosDoc(D.pegar(J_RAS)) : lerL(J_RAS_L), p0 = JN.normPub(modo === 'mesa' ? dadosDoc(D.pegar(J_PUB)) : lerL(J_PUB_L));
    const antes = JN.normJornal(r0 || (JN.vazioPub(p0) ? null : p0)), rasc = JSON.parse(j(antes));
    if (fn(rasc) === false) return false;
    const novo = JN.normJornal(rasc);
    if (j(novo) === j(antes)) return false;
    if (modo === 'mesa') gravarDocMesa(J_RAS, { dados: novo, vis: 'mestre' });
    else if (!guarda.gravar(J_RAS_L, j(novo))) return false;
    return true;
  }
  App.mudarRascunhoJornal = mudarRascunhoJornal;
  App.temJornal = () => !!window.JornalNucleo && App.papel === 'mestre' && (modo !== 'mesa' || !!D);
  function lerBrasoes() {
    const novo = brasoesDosClas();
    if (j([...novo]) === j([...App.brasoes])) return false;
    App.brasoes = novo; brasoesVer++;
    return true;
  }
  /* (lote 9) As missões do grupo das Fichas (fichas:missoes, a do mundo, e fichas:missoes@<campanha>; as ainda escondidas
     dos jogadores ficam com o mestre, em fichas:segredos: mis.g e mis.gc[campanha]) → id → { t, e, oculta, camp } */
  let misVer = 0, misFichas = new Map();
  const SIT = ['ativa', 'feita', 'falhou'];
  function missoesDasFichas() {
    const out = new Map();
    if (modo !== 'mesa' || !D) return out;
    const poe = (mapa, oculta, cp) => {
      if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) return;
      for (const id of Object.keys(mapa)) {
        const x = mapa[id];
        if (!x || typeof x !== 'object' || out.has(id)) continue;
        out.set(id, { t: String(x.t == null ? '' : x.t).trim().slice(0, 120), e: SIT.includes(x.e) ? x.e : 'ativa', oculta, camp: cp });
      }
    };
    for (const l of D.todas()) {
      if (!l || typeof l.id !== 'string' || !(l.id === 'fichas:missoes' || l.id.startsWith('fichas:missoes@'))) continue;
      const d = dadosDoc(l);
      poe(d && d.v, false, l.id.includes('@') ? l.id.slice(l.id.indexOf('@') + 1) : null);
    }
    const seg = dadosDoc(D.pegar('fichas:segredos')), mis = seg && seg.v && seg.v.mis;
    if (mis && typeof mis === 'object') {
      poe(mis.g, true, null);
      if (mis.gc && typeof mis.gc === 'object') for (const c of Object.keys(mis.gc)) poe(mis.gc[c], true, c);
    }
    /* (lote 129) as da aba Missões (fichas:mis:rasc, fichas:mis:quadro[@campanha], fichas:mis:pc:<personagem>): também o
       tipo (principal ou secundária) e os objetivos opcionais, com o feito de cada um. As dos rascunhos ficam escondidas. */
    const MM = window.TC && window.TC.missoes;
    if (MM) {
      const linhas = D.todas().filter(l => l && !l.apagado && typeof l.id === 'string' && l.id.startsWith('fichas:mis:'));
      for (const l of linhas) {
        const d = l.dados; if (!d || typeof d !== 'object' || !d.ms || typeof d.ms !== 'object') continue;
        const cp = l.id.includes('@') ? l.id.slice(l.id.indexOf('@') + 1) : null;
        for (const id of Object.keys(d.ms)) {
          if (out.has(id)) continue;
          const a = MM.acharEmDocs([l], id); if (!a) continue;
          const k = MM.marcador(a), sit = k.e === 'feita' || k.e === 'falhou' ? k.e : 'ativa';
          const ops = MM.objs(a.m).filter(o => o.op).map(o => { const ko = MM.marcador(a, o.id); return { id: o.id, t: String(o.t || '').slice(0, 120), e: ko.e === 'feita' || ko.e === 'falhou' ? ko.e : 'ativa' }; });
          out.set(id, { t: String(a.m.t || '').trim().slice(0, 120), e: sit, oculta: k.e === 'oculta', camp: cp, tp: a.m.tp, ops });
        }
      }
    }
    return out;
  }
  function lerMissoes() {
    const novo = missoesDasFichas();
    if (j([...novo]) === j([...misFichas])) return false;
    misFichas = novo; misVer++;
    return true;
  }
  /* a missão ligada vai para os jogadores com o nome e a situação das Fichas (a que ainda está escondida lá, ou que
     saiu de lá, não vai); a ligação fica com o mestre */
  function comMissoes(p) {
    if (!p || !Array.isArray(p.objs)) return p;
    for (const o of p.objs) {
      if (!o.mis || !o.mis.ref) continue;
      const f = App.missaoDaFicha(o.mis.ref, o.mis.oid);
      if (!f || f.oculta) delete o.mis;
      else { o.mis = { t: f.t || o.mis.t || 'Missão', ref: null, ver: true, e: f.e }; if (f.tp) o.mis.tp = f.tp; if (f.op) { o.mis.op = true; o.mis.de = f.de; } }      // (lote 129) o tipo e o opcional
    }
    return p;
  }
  /* a projeção leva a bandeira de cada facção (os jogadores a veem mesmo com o clã escondido deles); a facção cujo clã
     este aparelho não lê (o auxiliar sem a aba Clã) fica com a que a projeção já tinha — quem lê os clãs (o mestre da
     mesa, ou quem já recebeu um clã inteiro) sabe quando o clã saiu da facção: aí a bandeira sai */
  function comBrasoes(p, id) {
    if (!p || !Array.isArray(p.faccoes)) return p;
    const antes = id && D ? dadosDoc(D.pegar(PRE_PUB + id)) : null, velhas = new Map(((antes && antes.faccoes) || []).filter(f => f && f.br).map(f => [f.id, f.br]));
    const leOsClas = organiza || viuClas;
    for (const f of p.faccoes) { const b = App.brasoes.get(f.id) || (leOsClas ? null : velhas.get(f.id)); if (b) f.br = b; else delete f.br; }
    return p;
  }
  // A projeção de um mapa: só quando mudou desde a última vez; mapa escondido não tem projeção nenhuma.
  // A projeção leva as campanhas do mapa: é por elas que o banco decide a quem entregar.
  function sincronizarPub(id) {
    if (modo !== 'mesa' || App.papel !== 'mestre') return;
    const m = App.mapa && App.mapa.id === id ? App.mapa : docMapa(id);
    const lp = D.pegar(PRE_PUB + id), tem = !!dadosDoc(lp);
    if (!m || m.oculto || escondidoNaMesa(id)) { if (tem) apagarDocMesa(PRE_PUB + id); apagarDocMesa(PRE_HEXP + id); apagarDocMesa(PRE_PINP + id); sombraPub.delete(id); if (D) for (const l of D.todas()) if (typeof l.id === 'string' && l.id.startsWith(PRE_PUBC + id + '@') && dadosDoc(l)) apagarDocMesa(l.id); return; }
    const p = comMissoes(comBrasoes(N.projetar(m, projOpts()), id)), cs = campsDoMapa(id);
    /* atalhos que os jogadores recebem: para mapa escondido, nenhum (nem o nome dele); para um mapa que nem todos os
       que veem este podem ver (é de outra campanha), também nenhum; para cena, sem o nome dela */
    const todos = todosOsMapas();
    const abertoParaQuemVe = alvo => {
      const a = todos.find(x => x.id === alvo);
      return !!a && !a.oculto && (!a.camps.length || (cs.length > 0 && cs.every(c => a.camps.includes(c))));
    };
    for (const o of p.objs) {
      if (!o.liga) continue;
      if (o.liga.t === 'mapa' && !abertoParaQuemVe(o.liga.id)) o.liga = null;
      else if (o.liga.t === 'cena') o.liga = { t: 'cena', id: o.liga.id, nome: '' };
    }
    const jp = j(p);
    gravarGrade(PRE_HEXP + id, p.hexes || {}, 'mesa', cs);     // (lote 87: antes das projeções das datas, que comparam com ela)
    if (temPint(p)) gravarPint(PRE_PINP + id, p.pintura, 'mesa', cs);     // (lote 203: idem, a pintura)
    pubsDasCampanhas(m, p, cs);
    if (tem && sombraPub.get(id) === jp && mesmas(campsDoc(lp), cs) && !gradeSobrando(lp, PRE_HEXP + id) && !pintSobrando(lp, PRE_PINP + id)) return;
    gravarDocMesa(PRE_PUB + id, comColuna({ dados: p, vis: 'mesa' }, cs, PRE_PUB + id));
    sombraPub.set(id, jp);
  }
  /* (lote 20) as projeções nas datas das campanhas: uma para cada campanha com a linha do tempo dela neste mapa (que a
     campanha vê: o mapa do mundo, ou um dela) — a de sempre, com o calendário daquela linha (os eventos, o clima e a hora
     daquela data). A que não vale mais (a linha saiu, o mapa escondido) sai. base: a projeção de agora (com os atalhos
     já conferidos), para copiar o que não muda com a data. */
  const sombraPubC = new Map();
  function pubsDasCampanhas(m, base, cs) {
    const datas = m && !m.oculto ? N.datasDasCampanhas(m) : {}, quer = new Set();
    for (const c of Object.keys(datas)) {
      if (cs.length && !cs.includes(c)) continue;
      const k = PRE_PUBC + m.id + '@' + c, nm = N.naDataDe(m, c);
      if (!nm) continue;
      quer.add(k);
      const p = comMissoes(comBrasoes(N.projetar(nm, projOpts()), m.id));
      p.objs.forEach((o, i) => { const b = base.objs.find(x => x.id === o.id); if (b && 'liga' in b) o.liga = b.liga; else if (o.liga) o.liga = null; });
      const jp = j(p);
      if (sombraPubC.get(k) === jp && dadosDoc(D.pegar(k)) && !gradeSobrando(D.pegar(k), PRE_HEXP + m.id) && !pintSobrando(D.pegar(k), PRE_PINP + m.id)) continue;
      gravarDocMesa(k, { dados: p, vis: 'mesa' });
      sombraPubC.set(k, jp);
    }
    if (D) for (const l of D.todas()) if (typeof l.id === 'string' && l.id.startsWith(PRE_PUBC + (m ? m.id : '') + '@') && !quer.has(l.id) && dadosDoc(l)) { apagarDocMesa(l.id); sombraPubC.delete(l.id); }
  }
  /* No índice (que a mesa inteira recebe) só entram os nomes dos mapas do mundo. O mapa mostrado pode ser de uma
     campanha: quem não o recebe continua com o que tem aberto. */
  function indiceAgora() {
    atualizarLista();
    const abertos = todosOsMapas().filter(m => !m.oculto);
    return { mapas: abertos.filter(m => !m.camps.length).map(m => ({ id: m.id, nome: m.nome })), mostrado: abertos.some(m => m.id === App.mostrado) ? App.mostrado : null };
  }
  // O índice que está na mesa mudou em outro aparelho desde a última vez (o mapa mostrado, por exemplo): vale o de lá.
  function adotarIndice() {
    const d = D ? dadosDoc(D.pegar(INDICE)) : null;
    if (!d) return;
    const idx = normIndice(d), ji = j(idx);
    if (ji === sombraIndice) return;
    sombraIndice = ji;
    if (idx.mostrado !== App.mostrado) { App.mostrado = idx.mostrado; App.emit('mapas', App.mapas); }
  }
  // Compara com o índice que está na mesa, não só com o que este aparelho gravou por último.
  function sincronizarIndice() {
    if (modo !== 'mesa' || App.papel !== 'mestre') return;
    adotarIndice();
    const idx = indiceAgora(), ji = j(idx), d = dadosDoc(D.pegar(INDICE));
    if (d && j(normIndice(d)) === ji) { sombraIndice = ji; return; }
    if (!d && !idx.mapas.length && !idx.mostrado) return;                // mesa sem mapas públicos e sem índice: nada a dizer
    gravarDocMesa(INDICE, { dados: idx, vis: 'mesa' });
    sombraIndice = ji;
  }
  // Imagem de um mapa apagado: sai da pasta da mesa depois que o "Desfazer" passou e se nenhum outro mapa a usa.
  function soltarImagemDepois(m) {
    const url = m.img && m.img.url;
    if (!url || !/^https?:/.test(url) || !window.TC || !TC.arquivos) return;
    restaurados.delete(m.id);
    setTimeout(() => {
      if (restaurados.has(m.id) || docMapa(m.id)) return;
      if (docsMapas().some(l => l.dados.img && l.dados.img.url === url)) return;
      try { TC.arquivos.apagar(url); } catch (e) { /* fica ocupando espaço; tudo bem */ }
    }, 20000);
  }

  /* ---------------- mostrar e esconder (mesa) ---------------- */
  function esconderMapa(id, oculto = true) {
    if (App.papel !== 'mestre') return false;
    id = id || (App.mapa && App.mapa.id);
    oculto = !!oculto;
    if (!id) return false;
    if (App.mapa && App.mapa.id === id) {
      if (App.mapa.oculto !== oculto) mudarMapa(oculto ? 'esconder o mapa dos jogadores' : 'mostrar o mapa aos jogadores', m => { m.oculto = oculto; });
    } else {
      const m = carregarMapa(id);
      if (!m) return false;
      if (m.oculto !== oculto) {
        m.oculto = oculto;
        if (modo === 'local') { if (pendentes.has(id)) pendentes.set(id, m); const est = lerLocal(); est.mapas[id] = m; gravarEstado(est); }
        else { gravarDocMesa(PRE_MAPA + id, { dados: m, vis: 'mestre' }); sombraDoc.set(id, j(m)); }
      }
    }
    if (oculto && App.mostrado === id) App.mostrado = null;
    atualizarLista();
    // esconder vale na hora, sem esperar. Os outros mapas (os de todas as campanhas) também conferem a projeção: um
    // atalho para este mapa aparece ou some para os jogadores junto com ele.
    if (modo === 'mesa') { salvarJa(); for (const x of todosOsMapas()) sincronizarPub(x.id); sincronizarIndice(); }
    atualizarLista();
    App.emit('mapas', App.mapas);
    return true;
  }
  // id null = parar de mostrar. Mostrar um mapa escondido também o tira do esconderijo (é o clique explícito do mestre).
  function mostrarAosJogadores(id) {
    if (App.papel !== 'mestre' || modo !== 'mesa') return false;
    if (id === undefined) id = App.mapa && App.mapa.id;
    if (id) {
      const item = App.mapas.find(m => m.id === id);
      if (!item) return false;
      if (item.oculto) esconderMapa(id, false);
    }
    adotarIndice();                                                       // o que outro aparelho mostrou fica para trás
    const antes = App.mostrado;
    App.mostrado = id || null;
    if (id) sincronizarPub(id);
    sincronizarIndice();
    App.emit('mapas', App.mapas);
    const item = id && App.mapas.find(m => m.id === id);
    // (numa mesa com campanhas, quem vê um mapa de campanha são os jogadores dela)
    if (item) App.toast((campsDoMapa(id).length ? 'Os jogadores ' + deQuais(campsDoMapa(id)) : 'Os jogadores') + ' agora veem: ' + item.nome);
    else {
      // parar de mostrar não esconde: quem já está com o mapa aberto continua vendo (e recebendo o que mudar nele)
      const aberto = antes && App.mapas.find(m => m.id === antes && !m.oculto);
      if (aberto) App.toast('Nenhum mapa está sendo mostrado. "' + aberto.nome + '" continua aberto para os jogadores; para tirar da vista deles, esconda.', 'Esconder', () => esconderMapa(aberto.id, true), 12000);
      else App.toast('Nenhum mapa está sendo mostrado aos jogadores.');
    }
    return true;
  }
  /* De que campanhas é um mapa (só quem mestra, numa mesa com campanhas). Lista vazia = do mundo: aparece em todas.
     A projeção passa a ir para os jogadores das campanhas novas — e os atalhos dos outros mapas para este aparecem ou
     somem junto. Se o mapa aberto deixa de ser da campanha em vista, sai da lista daqui (abre-se outro, ou nenhum).
     Devolve true se mudou. */
  function definirCampanhas(id, lista) {
    if (modo !== 'mesa' || App.papel !== 'mestre' || !organiza || !campsMesa.length) return false;
    id = id || (App.mapa && App.mapa.id);
    const l = id ? D.pegar(PRE_MAPA + id) : null;
    if (!l || !dadosDoc(l)) return false;
    const validas = new Set(campsMesa.map(c => c.id));
    const nova = [...new Set((Array.isArray(lista) ? lista : []).filter(c => validas.has(c)))], antes = campsDoc(l);
    if (mesmas(antes, nova)) return false;
    gravarDocMesa(PRE_MAPA + id, { campanhas: nova });
    if (D.pegar(PRE_HEXM + id)) D.gravar(PRE_HEXM + id, { campanhas: nova });
    if (D.pegar(PRE_PINM + id)) D.gravar(PRE_PINM + id, { campanhas: nova });          // (lote 203)
    for (const x of todosOsMapas()) sincronizarPub(x.id);
    sincronizarIndice();
    if (App.mapa && App.mapa.id === id && !naVista(nova)) {
      App.mapa = null; jAtual = null;
      atualizarLista();
      abrir(App.mapas[0] ? carregarMapa(App.mapas[0].id) : null);
    } else {
      atualizarLista();
      App.emit('mapas', App.mapas);
    }
    return true;
  }
  function publicarNaMesa(titulo, resumo, secreta) {
    if (!App.naMesa || !window.TC || !TC.ponte) return false;
    TC.ponte.publicar('mundo', { titulo: String(titulo || 'Mapa-múndi').slice(0, 120), resumo: String(resumo || '').slice(0, 600), secreta: !!secreta });
    return true;
  }

  /* ---------------- juntar duas mudanças no mesmo mapa ---------------- */
  /* Três vias: base = o que este aparelho viu guardado por último; meu = o mapa daqui; deles = o que está guardado
     agora. Campo que só um lado mudou fica com a mudança desse lado; os dois mudaram: fica o daqui, mas "esconder"
     de qualquer lado vence. Objeto ou facção apagado de um lado sai; os novos dos dois lados ficam. Pinceladas de
     névoa dos dois lados ficam todas (as de lá por último). */
  const igual = (a, b) => j(a) === j(b);
  function tresVias(b, m, d, k) {
    if (igual(m, d)) return m;
    if (b !== undefined && igual(m, b)) return d;
    if (b !== undefined && igual(d, b)) return m;
    return k === 'oculto' || k === 'oculta' ? !!(m || d) : m;
  }
  function juntarCampos(b, m, d) {
    const r = {};
    for (const k of new Set(Object.keys(m).concat(Object.keys(d)))) r[k] = tresVias(b ? b[k] : undefined, m[k], d[k], k);
    return r;
  }
  function juntarLista(lb, lm, ld) {
    const B = new Map((lb || []).map(x => [x.id, x])), Dl = new Map(ld.map(x => [x.id, x])), M = new Set(lm.map(x => x.id)), r = [];
    for (const x of lm) {
      const b = B.get(x.id), d = Dl.get(x.id);
      if (b && !d) continue;                                              // apagado lá
      r.push(d ? juntarCampos(b, x, d) : x);
    }
    for (const d of ld) if (!M.has(d.id) && !B.has(d.id)) r.push(d);     // novo de lá (o que saiu daqui fica fora)
    return r;
  }
  function juntarOps(b, m, d) {
    if (igual(m, d)) return m;
    b = b || [];
    const resto = x => (x.length >= b.length && igual(x.slice(0, b.length), b) ? x.slice(b.length) : null);
    const rm = resto(m), rd = resto(d);
    if (rm && rd) return b.concat(rm, rd);
    if (rd) return m.concat(rd);
    if (rm) return d.concat(rm);
    return m;
  }
  function juntar(base, meu, deles) {
    const r = juntarCampos(base, meu, deles);
    r.objs = juntarLista(base && base.objs, meu.objs, deles.objs);
    r.faccoes = juntarLista(base && base.faccoes, meu.faccoes, deles.faccoes);
    const nb = base && base.nevoa;
    r.nevoa = { on: tresVias(nb ? nb.on : undefined, meu.nevoa.on, deles.nevoa.on, 'on'), ops: juntarOps(nb && nb.ops, meu.nevoa.ops, deles.nevoa.ops) };
    return N.normalizarMapa(r);
  }

  /* ---------------- mudança de fora ---------------- */
  /* Outra aba, outro aparelho do mestre ou (para o jogador) o mestre. Nunca no meio de um gesto nem com um campo de
     texto em foco: adia e tenta de novo. Ao aplicar, relê o estado mais novo (não o que chegou primeiro). */
  let adiado = 0;
  function ocupado() {
    if (App.gesto) return true;
    const a = document.activeElement;
    if (!a || a === document.body) return false;
    if (a.isContentEditable || a.tagName === 'TEXTAREA') return true;
    return a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range)$/i.test(a.type || '');
  }
  function deFora(ms = 60) { clearTimeout(adiado); adiado = setTimeout(verDeFora, ms); }
  function verDeFora() {
    adiado = 0;
    if (ocupado()) { adiado = setTimeout(verDeFora, ESPERA.fora); return; }
    if (modo === 'local') conferirLocal();
    else if (App.papel === 'mestre') conferirMestre();
    else conferirJogador();
  }
  function aplicarDeFora(novo, jn, aviso) {
    const perdeu = pilhaDesfazer.length > 0;
    pilhaDesfazer = []; pilhaRefazer = [];
    trocarConteudo(novo, jn, { origem: 'fora' });
    if (aviso && perdeu) App.toast(aviso + ' O desfazer recomeça daqui.');
  }
  // Mudança de fora com mudança daqui ainda por gravar: junta as duas no mapa aberto (o desfazer recomeça).
  function juntarDeFora(base, deles, aviso) {
    const junto = juntar(base ? JSON.parse(base) : null, App.mapa, deles);
    junto.id = App.mapa.id;
    pilhaDesfazer = []; pilhaRefazer = [];
    trocarConteudo(junto, j(junto), { origem: 'fora' });
    App.toast(aviso);
  }
  function sumiuOAtual(aviso) {
    clearTimeout(tLocal); tLocal = 0;                                     // o que esperava para subir era do mapa que sumiu
    if (App.mapa) pendentes.delete(App.mapa.id);
    App.mapa = null; jAtual = null;
    atualizarLista();
    abrir(App.mapas[0] ? carregarMapa(App.mapas[0].id) : null);
    App.toast(aviso);
  }
  function conferirLocal() {
    const mudouLista = atualizarLista();
    if (!App.mapa) {
      if (App.mapas.length) abrir(carregarMapa(App.mapas[0].id));
      else if (mudouLista) App.emit('mapas', App.mapas);
      return;
    }
    const est = lerLocal(), cru = est.mapas[App.mapa.id];
    if (!cru) { if (sombraLocal != null) sumiuOAtual('Este mapa foi apagado em outra aba.'); return; }   // sem sombra: ainda não coube aqui
    if (mudouLista) App.emit('mapas', App.mapas);
    const m = N.normalizarMapa(Object.assign({}, cru, { id: App.mapa.id })), jm = j(m);
    if (jm === sombraLocal || jm === jAtual) { sombraLocal = jm; return; }
    if (tLocal || pendentes.has(App.mapa.id)) { clearTimeout(tLocal); gravarLocal(); return; }   // há mudança daqui por gravar: junta
    sombraLocal = jm;
    aplicarDeFora(m, jm, 'O mapa mudou em outra aba.');
    marcarSalvo('ok', 'Salvo neste navegador');
  }
  function conferirMestre() {
    adotarIndice();
    if (docsMapas().length) tirarOferta();
    // em outro aparelho, o mapa aberto passou para outra campanha: sai da lista daqui
    if (App.mapa && D.pegar(PRE_MAPA + App.mapa.id) && !naVista(campsDoMapa(App.mapa.id))) {
      const nome = App.mapa.nome, cs = campsDoMapa(App.mapa.id);
      App.mapa = null; jAtual = null;
      atualizarLista();
      abrir(App.mapas[0] ? carregarMapa(App.mapas[0].id) : null);
      App.toast('"' + nome + '" agora é ' + deQuais(cs) + ': saiu desta lista.');
      return;
    }
    const mudouLista = atualizarLista();
    if (!App.mapa) {
      if (App.mapas.length) abrir(carregarMapa(App.mapas[0].id));
      else if (mudouLista) App.emit('mapas', App.mapas);
      return;
    }
    const id = App.mapa.id, m = docMapa(id);
    if (!m) {
      if (sombraDoc.has(id)) { sombraDoc.delete(id); sumiuOAtual('Este mapa foi apagado em outro aparelho.'); }
      return;                                                             // ainda não subiu: é novo daqui
    }
    if (mudouLista) App.emit('mapas', App.mapas);
    const jm = j(m);
    if (jm === sombraDoc.get(id) || jm === jAtual) { sombraDoc.set(id, jm); return; }
    sombraDoc.set(id, jm);                                                // o daqui já foi gravado na hora: o de lá é o mais novo
    aplicarDeFora(m, jm, 'O mapa mudou em outro aparelho.');
    marcarSalvo('ok', 'Salvo na mesa');
  }
  // O jogador segue o índice: se o mestre mostra outro mapa, troca e avisa; o conteúdo chega pela projeção.
  function conferirJogador() {
    const idx = lerIndice();
    const lista = idx.mapas.map(itemDoJogador);
    let alvo = App.mapa ? App.mapa.id : null, aviso = null;
    if (idx.mostrado && idx.mostrado !== App.mostrado) {
      alvo = idx.mostrado;
      if (!App.mapa || App.mapa.id !== alvo) aviso = 'O mestre mostrou: ' + (lista.find(m => m.id === alvo) || {}).nome;
    }
    if (!alvo || !lista.some(m => m.id === alvo)) alvo = idx.mostrado || (lista[0] && lista[0].id) || null;
    const pub = alvo ? docPub(alvo) : null;
    if (alvo && !pub) {
      // o índice chegou antes da projeção: espera por ela sem fechar o que está aberto (a troca e o aviso vêm junto com ela)
      if (j(lista) !== j(App.mapas)) { App.mapas = lista; App.emit('mapas', App.mapas); }
      if (App.mapa && !lista.some(m => m.id === App.mapa.id)) abrir(null);
      return;
    }
    const mudouLista = j(lista) !== j(App.mapas) || idx.mostrado !== App.mostrado;
    App.mapas = lista; App.mostrado = idx.mostrado;
    if (mudouLista) App.emit('mapas', App.mapas);
    if (!pub) { if (App.mapa) abrir(null); return; }
    const jp = j(pub);
    if (App.mapa && App.mapa.id === alvo) { if (jp !== jAtual) aplicarDeFora(pub, jp, null); return; }
    abrir(pub);
    if (aviso) App.toast(aviso);
  }

  /* ---------------- mesa sem mapas: trazer os deste navegador ---------------- */
  let oferta = null;
  function tirarOferta() { if (oferta) { oferta.remove(); oferta = null; } }
  function oferecerLocais() {
    const est = lerLocal(), ids = Object.keys(est.mapas), n = ids.length, chave = 'tinycats:mundo:oferta:' + App.mesa.id;
    if (!n || guarda.ler(chave)) return;
    const recusar = () => { tirarOferta(); guarda.gravar(chave, '1'); };
    const sim = h('button', { type: 'button', class: 'btn pri sm', text: n === 1 ? 'Trazer o mapa deste navegador para a mesa' : 'Trazer os ' + n + ' mapas deste navegador para a mesa' });
    const nao = h('button', { type: 'button', class: 'btn sm', text: 'Começar do zero', onclick: recusar });
    const txt = h('span', { text: 'Esta mesa ainda não tem mapas. Neste navegador há ' + (n === 1 ? '1 mapa guardado.' : n + ' mapas guardados.') + ' Na mesa, chegam escondidos dos jogadores.' });
    sim.addEventListener('click', async () => {
      sim.disabled = nao.disabled = true;
      try {
        await trazerLocais(est, (i, total) => { sim.textContent = 'Trazendo… (' + i + ' de ' + total + ')'; });
        tirarOferta();
        App.toast(n === 1 ? 'O mapa deste navegador agora é da mesa, escondido dos jogadores até você mostrar.' : 'Os ' + n + ' mapas deste navegador agora são da mesa, escondidos dos jogadores até você mostrar.');
      } catch (e) {
        console.warn(e);
        sim.disabled = nao.disabled = false;
        sim.textContent = n === 1 ? 'Tentar de novo' : 'Tentar trazer de novo';
        App.toast((e && e.message) || 'Não deu para trazer os mapas agora. Nada foi mudado na mesa.');
      }
    });
    oferta = h('div', { class: 'oferta', role: 'region', 'aria-label': 'Mapas deste navegador',
      style: 'flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 12px;background:var(--lamp-soft);border-bottom:1px solid var(--line);color:var(--fg);font-size:13.5px' }, txt, sim, nao);
    const work = document.querySelector('.work');
    if (work && work.parentNode) work.parentNode.insertBefore(oferta, work); else document.body.prepend(oferta);
  }
  // Sobe as imagens guardadas no navegador primeiro; só se todas subirem os mapas entram na mesa (tudo ou nada).
  async function trazerLocais(est, progresso) {
    const ids = Object.keys(est.mapas), prontos = [];
    for (let i = 0; i < ids.length; i++) {
      progresso(i + 1, ids.length);
      const m = N.normalizarMapa(Object.assign({}, est.mapas[ids[i]], { id: ids[i] }));
      if (m.img && m.img.url.startsWith('idb:')) {
        const blob = await idb.ler(m.img.url.slice(4)).catch(() => null);
        if (blob) m.img.url = await TC.arquivos.subir(blob).catch(e => { throw new Error('Não deu para enviar a imagem de "' + m.nome + '": ' + e.message + ' Nada foi trazido.'); });
        else m.img = null;                                                // a imagem já não estava neste navegador
      }
      m.oculto = true;                                                    // na mesa, nada vai para os jogadores sem "Mostrar"
      prontos.push(N.normalizarMapa(m));
    }
    if (docsMapas().length) throw new Error('A mesa ganhou mapas enquanto isso. Nada foi trazido.');
    // (numa mesa com campanhas, os mapas trazidos entram do mundo, como os criados — lote 27)
    for (const m of prontos) { gravarDocMesa(PRE_MAPA + m.id, comColuna({ dados: m, vis: 'mestre' }, organiza || !camp ? [] : [camp], PRE_MAPA + m.id)); sombraDoc.set(m.id, j(m)); }
    const primeiro = prontos.find(m => m.id === est.atual) || prontos[0];
    abrir(primeiro);
    for (const m of prontos) sincronizarPub(m.id);
    sincronizarIndice();
    marcarSalvo('ok', 'Salvo na mesa');
  }

  /* ---------------- imagens ---------------- */
  // Sem mesa, as imagens ficam no IndexedDB (o localStorage não comporta); o mapa guarda só "idb:<id>".
  const idb = (() => {
    let db = null;
    function abrirBanco() {
      if (!db) {
        db = new Promise((ok, falha) => {
          if (!window.indexedDB) { falha(new Error('Este navegador não deixa guardar imagens aqui.')); return; }
          const r = indexedDB.open('tinycats-mundo', 1);
          r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('imagens')) r.result.createObjectStore('imagens'); };
          r.onsuccess = () => ok(r.result);
          r.onerror = () => falha(r.error || new Error('Este navegador não deixa guardar imagens aqui.'));
        });
        db.catch(() => { db = null; });                                   // falhou: a próxima vez tenta de novo
      }
      return db;
    }
    async function op(modoTx, fn) {
      const d = await abrirBanco();
      return new Promise((ok, falha) => {
        const tx = d.transaction('imagens', modoTx), r = fn(tx.objectStore('imagens'));
        tx.oncomplete = () => ok(r ? r.result : undefined);
        tx.onerror = tx.onabort = () => falha(tx.error || new Error('Não deu para guardar a imagem neste navegador.'));
      });
    }
    return {
      gravar: (id, blob) => op('readwrite', s => s.put(blob, id)),
      ler: id => op('readonly', s => s.get(id)),
      apagar: id => op('readwrite', s => s.delete(id)),
      chaves: () => op('readonly', s => s.getAllKeys()),
    };
  })();
  const urls = new Map();                                                 // 'idb:…' → Promise<object URL>
  function urlImagem(img) {
    const u = img && typeof img === 'object' ? img.url : typeof img === 'string' ? img : '';
    if (!u) return Promise.resolve('');
    if (!u.startsWith('idb:')) return Promise.resolve(u);
    if (!urls.has(u)) {
      const p = idb.ler(u.slice(4)).then(b => (b ? URL.createObjectURL(b) : ''), () => '');
      urls.set(u, p);
      p.then(x => { if (!x) urls.delete(u); });                           // não achou: pode aparecer depois (outra aba)
    }
    return urls.get(u);
  }
  async function guardarImagem(blob) {
    if (modo === 'mesa') return TC.arquivos.subir(blob);
    const id = N.novoId('img');
    try { await idb.gravar(id, blob); }
    catch (e) { throw new Error(/quota/i.test(String(e && (e.name + e.message))) ? 'O navegador ficou sem espaço para guardar a imagem.' : 'Não deu para guardar a imagem neste navegador.'); }
    urls.set('idb:' + id, Promise.resolve(URL.createObjectURL(blob)));
    return 'idb:' + id;
  }
  async function dimensoes(blob) {
    if (typeof createImageBitmap === 'function') {
      try { const b = await createImageBitmap(blob); return { w: b.width, h: b.height, fonte: b, fechar: () => b.close && b.close() }; }
      catch (e) { /* alguns navegadores não leem certos formatos assim: tenta pela <img> */ }
    }
    return new Promise((ok, falha) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight, fonte: im, fechar: () => URL.revokeObjectURL(u) });
      im.onerror = () => { URL.revokeObjectURL(u); falha(new Error('Não deu para ler esta imagem.')); };
      im.src = u;
    });
  }
  // Lado até 8192 px e arquivo até 15 MB; passou disso, redesenha menor em JPEG (90%).
  async function prepararImagem(arq) {
    const LADO = 8192, TAM = 15 * 1024 * 1024, d = await dimensoes(arq);
    try {
      if (!d.w || !d.h) throw new Error('Não deu para ler esta imagem.');
      if (Math.max(d.w, d.h) <= LADO && arq.size <= TAM) return { blob: arq, w: d.w, h: d.h };
      let k = Math.min(1, LADO / Math.max(d.w, d.h));
      for (let tent = 0; tent < 6; tent++, k *= 0.75) {
        const w = Math.max(1, Math.round(d.w * k)), hh = Math.max(1, Math.round(d.h * k));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = hh;
        const cx = cv.getContext('2d');
        if (!cx) continue;
        cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, hh);                 // o que era transparente não fica preto no JPEG
        cx.drawImage(d.fonte, 0, 0, w, hh);
        const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.9));
        cv.width = cv.height = 0;
        if (b && b.size <= TAM) return { blob: b, w, h: hh };
      }
      throw new Error('Não deu para diminuir esta imagem. Tente uma menor.');
    } finally { try { d.fechar(); } catch (e) { /* já fechada */ } }
  }
  async function definirImagem(arquivo) {
    if (!App.podeEditar()) return false;
    if (!arquivo || !/^image\/(png|jpeg|webp)$/.test(arquivo.type || '')) { App.toast('Escolha uma imagem PNG, JPG ou WebP.'); return false; }
    const idMapa = App.mapa.id, salvoAntes = App.salvo;
    marcarSalvo('salvando', modo === 'mesa' ? 'Enviando a imagem…' : 'Preparando a imagem…');
    try {
      const pr = await prepararImagem(arquivo);
      const url = await guardarImagem(pr.blob);
      if (!App.mapa || App.mapa.id !== idMapa) { marcarSalvo(salvoAntes.estado, salvoAntes.texto); return false; }    // trocou de mapa no meio
      const ant = App.mapa, sx = pr.w / ant.larg, sy = pr.h / ant.alt;
      // o que já estava desenhado acompanha a imagem nova (fica no mesmo lugar relativo; as distâncias em km também)
      const mudou = mudarMapa(ant.img ? 'trocar a imagem' : 'pôr a imagem', m => {
        Object.assign(m, N.escalarMapa(m, sx, sy), { img: { url, w: pr.w, h: pr.h }, larg: pr.w, alt: pr.h });
      });
      if (!mudou) marcarSalvo(salvoAntes.estado, salvoAntes.texto);
      return true;
    } catch (e) {
      console.warn(e);
      marcarSalvo(salvoAntes.estado, salvoAntes.texto);
      App.toast((e && e.message) || 'Não deu para usar esta imagem.');
      return false;
    }
  }
  // Sem mesa: apaga do IndexedDB as imagens que nenhum mapa usa mais (com folga de 10 min para outra aba que acabou de pôr uma).
  async function limparImagensSoltas() {
    if (modo !== 'local') return;
    try {
      const usadas = new Set(), anotar = s => { for (const m of String(s).matchAll(/"url":"idb:([^"]+)"/g)) usadas.add(m[1]); };
      anotar(j(lerLocal()));
      anotar(jAtual || '');
      for (const p of pilhaDesfazer.concat(pilhaRefazer)) anotar(p.json);
      const agora = Date.now();
      for (const k of await idb.chaves()) {
        if (typeof k !== 'string' || usadas.has(k)) continue;
        const t = parseInt((/^img_([a-z0-9]{8})/.exec(k) || [])[1], 36);
        if (Number.isFinite(t) && agora - t > 10 * 60 * 1000) await idb.apagar(k);
      }
    } catch (e) { /* sem IndexedDB: nada a limpar */ }
  }

  /* ---------------- exportar e importar ---------------- */
  const blobParaDataUrl = blob => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => falha(r.error); r.readAsDataURL(blob); });
  function baixar(blob, nome) {
    const u = URL.createObjectURL(blob), a = h('a', { href: u, download: nome, style: 'display:none' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  // O mapa inteiro num .json (a imagem do navegador vai embutida, para abrir em outro lugar).
  async function exportar() {
    if (!App.mapa) return false;
    salvarJa();
    const m = N.copia(App.mapa);
    if (m.img && m.img.url.startsWith('idb:')) {
      const b = await idb.ler(m.img.url.slice(4)).catch(() => null);
      if (b) m.img.url = await blobParaDataUrl(b); else m.img = null;
    }
    const nome = (m.nome.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'mapa').slice(0, 80);
    baixar(new Blob([JSON.stringify({ formato: 'tinycats-mundo', v: 1, mapa: m })], { type: 'application/json' }), nome + '.json');
    return true;
  }
  async function importar(arquivo) {
    if (App.papel !== 'mestre' || !arquivo) return null;
    let dados = null;
    try { dados = JSON.parse(await arquivo.text()); } catch (e) { dados = null; }
    const cru = dados && typeof dados === 'object' && dados.formato === 'tinycats-mundo' && dados.mapa ? dados.mapa : dados;
    if (!cru || typeof cru !== 'object' || Array.isArray(cru) || !(Array.isArray(cru.objs) || (cru.cal && typeof cru.cal === 'object') || (cru.nevoa && typeof cru.nevoa === 'object'))) {
      App.toast('Este arquivo não é um mapa do Mapa-múndi.');
      return null;
    }
    let img = null, ci = null;
    try {
      ci = cru.img && typeof cru.img === 'object' && typeof cru.img.url === 'string' ? cru.img : null;
      if (ci && /^data:image\/(png|jpeg|webp);/.test(ci.url)) {
        const pr = await prepararImagem(await (await fetch(ci.url)).blob());
        img = { url: await guardarImagem(pr.blob), w: pr.w, h: pr.h };
      } else if (ci && /^https?:\/\//.test(ci.url)) img = ci;
      else if (ci && ci.url.startsWith('idb:') && await idb.ler(ci.url.slice(4)).catch(() => null)) {
        img = modo === 'mesa' ? Object.assign({}, ci, { url: await TC.arquivos.subir(await idb.ler(ci.url.slice(4))) }) : ci;
      }
    } catch (e) {
      console.warn(e);
      App.toast('A imagem do mapa não veio junto: ' + ((e && e.message) || 'não deu para guardá-la.'));
      img = null;
    }
    let m = N.normalizarMapa(Object.assign({}, cru, { id: N.novoId('mp'), img }));
    // imagem que precisou diminuir: o desenhado acompanha
    const w0 = Number(ci && ci.w), h0 = Number(ci && ci.h);
    if (img && w0 > 0 && h0 > 0 && (w0 !== img.w || h0 !== img.h)) m = N.escalarMapa(m, img.w / w0, img.h / h0);
    if (App.mapas.some(x => x.nome === m.nome)) m.nome = m.nome + ' (importado)';
    adicionarMapa(m);
    App.toast('Mapa importado: ' + m.nome + '.' + avisoEscondido());
    return m;
  }

  /* ---------------- (lote 17) a caneta: o desenho de agora, que todos veem ----------------
     Cada pessoa tem um documento só dela, "mundo:rabisco:<usuário>" (ela é a dona; a mesa inteira lê), com os traços:
     { v: 1, t: [{ id, mp (o mapa), c (a cor), s (1: some sozinho), em (quando, no relógio de quem desenhou), p (os pontos) }] }.
     O traço que some fica à vista alguns segundos depois da última mudança dele (contados aqui, quando ele chega) e
     depois sai do documento de quem o desenhou; o que fica, só sai com "Limpar" (o mestre limpa o de todos; cada um, o
     seu). Sem mesa, os traços ficam neste navegador. Nada disso mexe no mapa (nem no desfazer dele). */
  const PRE_RAB = 'mundo:rabisco:', RAB_LOCAL = 'tinycats:mundo:rabiscos', CANETA = 'tinycats:mundo:caneta';
  const TEMPO_SOME = 8000, VELHO = 60000, MAX_TRACOS = 300, MAX_PTS_TRACO = 600, MAX_PTS_DOC = 20000;
  const CORES_CANETA = ['#e6ab4f', '#f0786e', '#7fbf7a', '#7fb7e0', '#b39cf0', '#f2c14e', '#f3ead2', '#2a2118'];
  const vistoRab = new Map();                        // id do traço → { n (quantos pontos), t (quando mudou, aqui) }
  let rabLocal = null, tLimpaRab = 0;
  const lerJ = k => { try { return JSON.parse(guarda.ler(k) || 'null'); } catch (e) { return null; } };
  const corOk = c => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : null);
  function normTracos(v) {
    const out = [], vistos = new Set();
    let pts = 0;
    for (const x of v && Array.isArray(v.t) ? v.t.slice(-MAX_TRACOS) : []) {
      if (!x || typeof x !== 'object' || !idValido(x.id) || vistos.has(x.id) || !idValido(x.mp) || !Array.isArray(x.p)) continue;
      const p = x.p.slice(0, MAX_PTS_TRACO).filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]);
      if (!p.length || pts + p.length > MAX_PTS_DOC) continue;
      vistos.add(x.id); pts += p.length;
      out.push({ id: x.id, mp: x.mp, c: corOk(x.c) || CORES_CANETA[0], s: x.s ? 1 : 0, em: Number.isFinite(x.em) ? x.em : 0, p });
    }
    return out;
  }
  const meuRab = () => (modo === 'mesa' ? (App.eu ? PRE_RAB + App.eu : null) : 'local');
  // os documentos de traços: [{ dono, doc, t }]
  function docsRab() {
    if (modo !== 'mesa') { if (!rabLocal) rabLocal = { t: normTracos(lerJ(RAB_LOCAL)) }; return [{ dono: 'local', doc: 'local', t: rabLocal.t }]; }
    if (!D) return [];
    return D.todas().filter(l => typeof l.id === 'string' && l.id.startsWith(PRE_RAB) && idValido(l.id.slice(PRE_RAB.length))).map(l => ({ dono: l.id.slice(PRE_RAB.length), doc: l.id, t: tracosDoDoc(dadosDoc(l)) }));
  }
  // (os traços de um documento, guardados pelo objeto dele: o desenho de cada quadro não refaz a conta)
  const cacheTracos = new WeakMap();
  function tracosDoDoc(d) {
    if (!d || typeof d !== 'object') return [];
    if (!cacheTracos.has(d)) cacheTracos.set(d, normTracos(d));
    return cacheTracos.get(d);
  }
  function tracosMeus() { const id = meuRab(); const d = id ? docsRab().find(x => x.doc === id) : null; return d ? d.t.slice() : []; }
  function gravarMeus(t) {
    const id = meuRab();
    if (!id) return;
    if (modo !== 'mesa') {
      rabLocal = { t };
      guarda.gravar(RAB_LOCAL, j({ v: 1, t: t.filter(x => !x.s) }));      // (o que some não fica guardado)
    } else D.gravar(id, { dados: { v: 1, t }, vis: 'mesa', dono_id: App.eu }, undefined, { cas: true });     // (lote 66: o Mapa-múndi e as Cenas gravam o mesmo documento)
    App.emit('rabiscos');
  }
  // o traço que some sai do documento de quem desenhou depois do tempo dele
  function agendarLimpeza() {
    clearTimeout(tLimpaRab);
    const t = tracosMeus().filter(x => x.s);
    if (!t.length) return;
    const prox = Math.min(...t.map(x => (x.em || 0) + TEMPO_SOME + 1500)) - Date.now();
    tLimpaRab = setTimeout(() => {
      const agora = Date.now(), meus = tracosMeus(), fica = meus.filter(x => !x.s || (x.em || 0) + TEMPO_SOME + 1000 > agora);
      if (fica.length !== meus.length) gravarMeus(fica);
      agendarLimpeza();
    }, Math.max(500, prox));
  }
  const caneta = () => { const v = lerJ(CANETA); return v && typeof v === 'object' ? v : {}; };
  Object.assign(App, {
    TEMPO_SOME,
    // a caneta: com um mapa aberto (numa mesa, com quem usa conhecido)
    podeRabiscar() { return !!App.mapa && (modo !== 'mesa' || !!App.eu); },
    rabModo(v) {
      if (v === 'some' || v === 'fica') { guarda.gravar(CANETA, j(Object.assign(caneta(), { modo: v }))); App.emit('rabiscos'); return v; }
      return caneta().modo === 'fica' ? 'fica' : 'some';
    },
    coresCaneta: () => CORES_CANETA.slice(),
    // a cor de quem desenha: a escolhida neste aparelho, senão a de quem participa da mesa, senão uma da lista
    minhaCor() {
      const c = corOk(caneta().cor);
      if (c) return c;
      const st = window.TC && TC.ponte ? TC.ponte.estado : null, eu = App.eu, mb = st && eu && Array.isArray(st.membros) ? st.membros.find(x => x && x.id === eu) : null;
      if (mb && corOk(mb.cor)) return mb.cor;
      let h0 = 0;
      for (const ch of String(eu || 'local')) h0 = (h0 * 31 + ch.charCodeAt(0)) >>> 0;
      return App.papel === 'mestre' && !eu ? CORES_CANETA[0] : CORES_CANETA[h0 % (CORES_CANETA.length - 2)];
    },
    mudarCor(c) { if (corOk(c)) { guarda.gravar(CANETA, j(Object.assign(caneta(), { cor: c }))); App.emit('rabiscos'); } },
    /* um traço: novo, ou o mesmo crescendo (parcial: ainda sendo desenhado) — sempre no mapa aberto */
    rabiscar(tr, parcial) {
      if (!App.podeRabiscar() || !tr || !idValido(tr.id) || !Array.isArray(tr.p) || !tr.p.length) return;
      const t = tracosMeus().filter(x => x.id !== tr.id), novo = { id: tr.id, mp: App.mapa.id, c: corOk(tr.c) || App.minhaCor(), s: tr.s ? 1 : 0, em: Date.now(), p: tr.p.slice(0, MAX_PTS_TRACO) };
      t.push(novo);
      while (t.length > MAX_TRACOS) t.shift();
      vistoRab.set(novo.id, { n: novo.p.length, t: Date.now() });
      gravarMeus(t);
      if (!parcial && novo.s) agendarLimpeza();
    },
    tirarRabisco(id) { const t = tracosMeus(), f = t.filter(x => x.id !== id); if (f.length !== t.length) gravarMeus(f); },
    rabiscosMeus(mp) { return tracosMeus().filter(x => x.mp === mp).length; },
    desfazerRabisco(mp) { const t = tracosMeus(); for (let i = t.length - 1; i >= 0; i--) if (t[i].mp === mp) { t.splice(i, 1); gravarMeus(t); return true; } return false; },
    /* limpar: os meus traços neste mapa, ou (quem mestra) os de todos — o aviso deixa desfazer */
    limparRabiscos(mp, todos) {
      const mestra = App.papel === 'mestre' && !comoJog, antes = [];
      for (const d of docsRab()) {
        const mine = d.doc === meuRab();
        if (!mine && !(todos && mestra)) continue;
        const fica = d.t.filter(x => x.mp !== mp);
        if (fica.length === d.t.length) continue;
        antes.push({ doc: d.doc, dono: d.dono, t: d.t });
        if (mine) gravarMeus(fica);
        else D.gravar(d.doc, { dados: { v: 1, t: fica } }, undefined, { cas: true });      // (lote 66: o traço que chegou agora não é apagado)
      }
      if (!antes.length) return false;
      App.emit('rabiscos');
      App.toast(todos && mestra ? 'Os desenhos deste mapa foram limpos (de todos).' : 'Os seus traços neste mapa saíram.', 'Desfazer', () => {
        for (const a of antes) {
          if (a.doc === meuRab()) { const atual = tracosMeus(), ids = new Set(atual.map(x => x.id)); gravarMeus(atual.concat(a.t.filter(x => x.mp === mp && !ids.has(x.id) && !x.s))); }
          else if (modo === 'mesa' && D) { const l = D.pegar(a.doc), atual = normTracos(dadosDoc(l)), ids = new Set(atual.map(x => x.id)); D.gravar(a.doc, { dados: { v: 1, t: atual.concat(a.t.filter(x => x.mp === mp && !ids.has(x.id) && !x.s)) } }, undefined, { cas: true }); }
        }
        App.emit('rabiscos');
      }, 12000);
      return true;
    },
    /* os traços de um mapa para desenhar: [{ id, c, s, p, idade, resta }] — o que some, só enquanto ainda está no tempo */
    rabiscosDe(mp) {
      const agora = Date.now(), out = [];
      for (const d of docsRab()) for (const x of d.t) {
        if (x.mp !== mp) continue;
        let v = vistoRab.get(x.id);
        if (!v || v.n !== x.p.length) { v = { n: x.p.length, t: v && v.n === x.p.length ? v.t : agora }; vistoRab.set(x.id, v); }
        if (x.s) {
          const idade = agora - v.t;
          if (idade >= TEMPO_SOME || (x.em && x.em < agora - VELHO)) continue;
          out.push({ id: x.id, c: x.c, s: 1, p: x.p, idade, resta: TEMPO_SOME - idade });
        } else out.push({ id: x.id, c: x.c, s: 0, p: x.p });
      }
      if (vistoRab.size > 4000) { const ids = new Set(); for (const d of docsRab()) for (const x of d.t) ids.add(x.id); for (const k of [...vistoRab.keys()]) if (!ids.has(k)) vistoRab.delete(k); }
      return out;
    },
  });
  /* (lote 523) as marcações do editor de fronteiras: o documento "mundo:frt:<mapa>", só do mestre (nunca vai no mapa nem na
     cópia dos jogadores): { v: 1, m: [{ id, x, y (a bandeirinha) ou p (os pontos do risco), c (a cor), n (o texto) }] }. */
  const PRE_FRT = 'mundo:frt:', FRT_LOCAL = 'tinycats:mundo:frt:';
  function normFrt(v) {
    const out = [], ids = new Set(), num = x => Math.round(x * 10) / 10;
    for (const x of v && Array.isArray(v.m) ? v.m.slice(0, 300) : []) {
      if (!x || typeof x !== 'object' || !idValido(x.id) || ids.has(x.id)) continue;
      const o = { id: x.id, c: corOk(x.c) || '#ffd166', n: String(x.n || '').slice(0, 60) };
      if (Array.isArray(x.p)) { o.p = x.p.slice(0, 400).filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map(q => [num(q[0]), num(q[1])]); if (o.p.length < 2) continue; }
      else if (Number.isFinite(x.x) && Number.isFinite(x.y)) { o.x = num(x.x); o.y = num(x.y); } else continue;
      ids.add(o.id); out.push(o);
    }
    return out;
  }
  Object.assign(App, {
    frtMarcas(mp) { return App.papel !== 'mestre' ? [] : normFrt(modo === 'mesa' ? (D ? dadosDoc(D.pegar(PRE_FRT + mp)) : null) : lerJ(FRT_LOCAL + mp)); },
    // muda(lista de agora) → a lista nova
    frtMudar(mp, muda) {
      if (App.papel !== 'mestre' || !idValido(mp)) return;
      const d = { v: 1, m: normFrt({ m: muda(App.frtMarcas(mp)) }) };
      if (modo === 'mesa') gravarDocMesa(PRE_FRT + mp, { dados: d, vis: 'mestre' }); else guarda.gravar(FRT_LOCAL + mp, j(d));
      App.emit('frtmarcas');
    },
  });
  // sem mesa: os traços que outra aba deste navegador deixou
  window.addEventListener('storage', ev => { if (modo === 'local' && (ev.key === RAB_LOCAL || ev.key === null)) { rabLocal = null; App.emit('rabiscos'); } });

  /* ---------------- partida ---------------- */
  async function lerPapel() {
    const TC = window.TC;
    if (!TC || !TC.ponte) return;                                          // página sem a ponte: sem mesa
    const st = await TC.ponte.pronta;
    if (TC.ponte.naCasca) document.documentElement.classList.add('na-casca');
    if (!TC.dados || !TC.dados.disponivel()) return;
    modo = 'mesa';
    App.naMesa = true;
    App.mesa = { id: st.mesa.id, nome: st.mesa.nome };
    App.eu = st.eu || null;
    App.papel = st.papel === 'mestre' ? 'mestre' : 'jogador';
    if (App.papel === 'jogador') document.documentElement.classList.add('jogador');
    campsMesa = Array.isArray(st.campanhas) ? st.campanhas.filter(c => c && typeof c.id === 'string').map(c => ({ id: c.id, nome: String(c.nome || 'Campanha'), encerrada: !!c.encerrada })) : [];
    camp = st.campanha && campsMesa.some(c => c.id === st.campanha.id) ? st.campanha.id : null;
    organiza = App.papel === 'mestre' && (!st.cargo || st.cargo === 'mestre');
    D = TC.dados.col('documentos');
    await D.pronta;
  }

  /* ---------------- (lote 41) as tropas das Fichas ligadas aos exércitos ----------------
     Um exército (g.exe.tropa = o id do personagem) é a mesma tropa que a da ficha (o documento fichas:tropas:<id>): o
     que muda num lado muda no outro (o que é comum: ver tc/tropas.js). Quem faz isso é este Mapa-múndi, de quem mestra:
       · o mapa mudou aqui (uma mudança, o desfazer, uma batalha, o dia que passou) → a ficha recebe (tropasParaFichas);
       · a ficha mudou (o mestre nas Fichas, as escolhas do dono, as listas das tabelas base) ou o mapa abriu → os
         exércitos recebem (fichasParaTropas): no mapa aberto, como uma mudança de fora (o desfazer recomeça); nos
         outros, direto no documento; e a projeção dos jogadores acompanha.
     Quem não mestra as Fichas não grava a tropa (o banco não deixa): aí só o mapa acompanha a ficha. */
  const PRE_TROPA = 'fichas:tropas:';
  const TT = () => (window.TC && window.TC.tropas) || null;
  const mestraFichas = () => !!(window.TC && TC.ponte && (typeof TC.ponte.mestra !== 'function' || TC.ponte.mestra('fichas')));
  const comTropas = () => modo === 'mesa' && App.papel === 'mestre' && !!D && !!TT();
  const cfgFichas = () => { const d = D ? dadosDoc(D.pegar('fichas:cfg')) : null; return d && d.v && typeof d.v === 'object' ? d.v : null; };
  const tropaCrua = pc => (D && pc ? dadosDoc(D.pegar(PRE_TROPA + pc)) : null);
  const personagensDaMesa = () => { try { const P = TC.dados.col('personagens'); return P && typeof P.todas === 'function' ? P : null; } catch (e) { return null; } };
  // o dono da tropa: o do documento (as Fichas cuidam dele) ou, para uma tropa nova, o do personagem
  function donoDaTropa(pc) {
    const l = D.pegar(PRE_TROPA + pc);
    if (l && !l.apagado && l.dono_id !== undefined) return l.dono_id || null;
    const P = personagensDaMesa(), x = P ? P.pegar(pc) : null;
    return x && !x.apagado ? x.dono_id || null : null;
  }
  function gravarTropa(pc, dados) {
    if (!comTropas() || !mestraFichas()) return false;
    D.gravar(PRE_TROPA + pc, { dados, vis: 'mestre', dono_id: donoDaTropa(pc) }, null, { cas: true });
    return true;
  }
  // a ligação que a ficha guarda (para mostrar "No Mapa-múndi: …" e o comandante)
  const ligDe = (m, g) => ({ mapa: m.id, mn: m.nome || '', g: g.id, nome: g.nome || 'Exército', cmd: g.exe.cmd.ficha || undefined, auto: g.exe.cmd.auto === true || undefined });
  const ligados = m => (m && Array.isArray(m.objs) ? m.objs.filter(o => o && o.k === 'g' && o.exe && !o.exe.pub && o.exe.tropa) : []);
  // o mapa mudou aqui: cada tropa ligada nele recebe o que mudou (quando mudou de fato)
  function tropasParaFichas(m) {
    if (!comTropas() || !mestraFichas() || !m) return;
    const T = TT(), cfg = cfgFichas();
    for (const g of ligados(m)) {
      const pc = g.exe.tropa, cru = tropaCrua(pc), lig = T.normLig(ligDe(m, g));
      const atual = T.norm(cru);
      if (atual && T.mesmaTropa(cru, g, cfg) && j(atual.lig || null) === j(lig)) continue;
      const novo = T.tropaComExe(cru, g, lig, cfg);
      if (!atual) novo.diario = T.normDiario([{ k: 'form', t: 'A tropa foi formada a partir de ' + (g.nome || 'um exército') + ', no Mapa-múndi.', em: new Date().toISOString() }]);
      gravarTropa(pc, novo);
    }
  }
  // a ficha mudou (ou o mapa abriu): os exércitos ligados recebem
  let tropasAdiadas = 0;
  function fichasParaTropasDepois(ms = 250) { clearTimeout(tropasAdiadas); tropasAdiadas = setTimeout(fichasParaTropas, ms); }
  function fichasParaTropas() {
    tropasAdiadas = 0;
    if (!comTropas()) return;
    if (ocupado()) { fichasParaTropasDepois(ESPERA.fora); return; }
    const T = TT(), cfg = cfgFichas();
    for (const l of docsMapas()) {
      const id = l.id.slice(PRE_MAPA.length), aberto = !!App.mapa && App.mapa.id === id, cru = dadosDoc(l);
      if (!aberto && !(cru && Array.isArray(cru.objs) && cru.objs.some(o => o && o.exe && o.exe.tropa))) continue;      // (sem tropa ligada: nem abre o mapa)
      const base = aberto ? App.mapa : docMapa(id);
      if (!base || !ligados(base).length) continue;
      const rasc = N.copia(base);
      let mudou = false, saiu = [];
      rasc.objs = rasc.objs.map(g => {
        if (!g || g.k !== 'g' || !g.exe || g.exe.pub || !g.exe.tropa) return g;
        const cru = tropaCrua(g.exe.tropa);
        // a tropa saiu da ficha (dispensada): o exército fica, sem a ligação
        if (!cru) { if (D.pegar(PRE_TROPA + g.exe.tropa) || personagensDaMesa()) { mudou = true; saiu.push(g.nome || 'Exército'); const x = N.copia(g); delete x.exe.tropa; return x; } return g; }
        if (T.mesmaTropa(cru, g, cfg)) return g;
        mudou = true;
        return T.exeComTropa(g, cru, cfg);
      });
      if (!mudou) continue;
      const nm = N.normalizarMapa(rasc);
      nm.id = id;
      const jn = j(nm);
      if (jn === j(base)) continue;                                      // (o que a ficha mudou o mapa não guarda: um tipo que saiu, por exemplo)
      if (aberto) {
        if (jn === jAtual) continue;
        aplicarDeFora(nm, jn, 'Uma tropa mudou nas Fichas: o exército dela acompanhou.');
        gravarDoc(); publicar();
      } else {
        gravarDocMesa(PRE_MAPA + id, comColuna({ dados: nm, vis: 'mestre' }, campsDoMapa(id), PRE_MAPA + id));
        sombraDoc.set(id, jn);
        sincronizarPub(id);
      }
      if (saiu.length) App.toast((saiu.length === 1 ? saiu[0] + ' deixou' : saiu.join(', ') + ' deixaram') + ' de ser a tropa de uma ficha (a tropa saiu das Fichas).');
    }
  }
  /* (lote 231) Os lugares que um livro revelou (as Fichas pedem em fichas:revelar): o marcador deixa de ser escondido,
     a névoa abre em volta dele, o mapa publica para os jogadores e o pedido sai da fila. Só no aparelho do mestre. */
  const DOC_REVELAR = 'fichas:revelar', RAIO_REVELAR = 60;
  let revelarAdiado = 0;
  function revelarDepois(ms = 300) { clearTimeout(revelarAdiado); revelarAdiado = setTimeout(revelarPedidos, ms); }
  function revelarPedidos() {
    revelarAdiado = 0;
    if (App.papel !== 'mestre' || modo !== 'mesa' || !D) return;
    const l = D.pegar(DOC_REVELAR), d = dadosDoc(l), ps = d && Array.isArray(d.pedidos) ? d.pedidos.filter(p => p && typeof p.mapa === 'string' && typeof p.obj === 'string') : [];
    if (!ps.length) return;
    if (ocupado()) { revelarDepois(ESPERA.fora); return; }
    const nomes = [];
    for (const id of [...new Set(ps.map(p => p.mapa))]) {
      const aberto = !!App.mapa && App.mapa.id === id, base = aberto ? App.mapa : docMapa(id);
      if (!base) continue;
      const rasc = N.copia(base);
      let mudou = false;
      for (const p of ps.filter(x => x.mapa === id)) {
        const o = (rasc.objs || []).find(x => x && x.id === p.obj);
        if (!o) continue;
        if (o.oculto) { o.oculto = false; mudou = true; nomes.push(o.nome || 'um lugar'); }
        const x = Number(o.x), y = Number(o.y);
        if (rasc.nevoa && rasc.nevoa.on && Number.isFinite(x) && Number.isFinite(y) && N.nevoaCobre && N.nevoaCobre(rasc, x, y)) {
          rasc.nevoa.ops = (rasc.nevoa.ops || []).concat([{ t: '+', x, y, r: RAIO_REVELAR }]); mudou = true;     // ('+' revela, '-' cobre)
        }
      }
      if (!mudou) continue;
      const nm = N.normalizarMapa(rasc); nm.id = id;
      const jn = j(nm);
      if (aberto) { aplicarDeFora(nm, jn, null); gravarDoc(); publicar(); }
      else { gravarDocMesa(PRE_MAPA + id, comColuna({ dados: nm, vis: 'mestre' }, campsDoMapa(id), PRE_MAPA + id)); sombraDoc.set(id, jn); sincronizarPub(id); }
    }
    gravarDocMesa(DOC_REVELAR, { dados: { pedidos: [] }, vis: 'mestre' });
    if (nomes.length) App.toast('Um livro revelou no mapa: ' + nomes.join(', ') + '.');
  }
  /* (lote 233) Os veículos (a aba Veículos: mundo:veic:<id>). O grupo que está a bordo (o veículo diz: grupo { mapa, g })
     guarda uma cópia do que muda a viagem — a velocidade, os terrenos, se gasta —, que o Mapa-múndi acerta aqui, no
     aparelho do mestre, quando um veículo muda. E o gasto: cada dia de viagem a bordo tira do combustível (ou dos
     suprimentos) o que o veículo diz, se o Bruno ligou o gasto. */
  const PRE_VEIC = 'mundo:veic:', PRE_VEICPOS = 'mundo:veicpos:';
  let veicAdiado = 0;
  /* (lote 236) Quem joga pede a rota do veículo dele (e descansar, seguir viagem, apagar a rota dele) no documento dos
     bonecos (mundo:veicpos:<conta>, campo rota); o mapa do mestre lê e faz (App.pedidoDeRota, no painel). */
  let pedAdiado = 0;
  function pedidosDepois(ms = 300) { clearTimeout(pedAdiado); pedAdiado = setTimeout(lerPedidos, ms); }
  function lerPedidos() {
    pedAdiado = 0;
    if (App.papel !== 'mestre' || modo !== 'mesa' || !D || !App.mapa || !App.pedidoDeRota) return;
    if (ocupado()) { pedidosDepois(ESPERA.fora); return; }
    for (const l of D.todas()) {
      const d = dadosDoc(l);
      if (d && d.rota && l.id.startsWith(PRE_VEICPOS)) { try { App.pedidoDeRota(d.rota, l.id.slice(PRE_VEICPOS.length)); } catch (e) { console.warn('pedido de rota', e); } }
    }
  }
  App.pedidosDepois = pedidosDepois;   // (o painel chama quando os personagens chegam: dá para conferir quem está a bordo)
  App.pedirRota = (acao, gid, p) => {
    if (modo !== 'mesa' || !D || !App.eu || !App.mapa) return false;
    const l = D.pegar(PRE_VEICPOS + App.eu), velho = dadosDoc(l) || {};
    const rota = { acao, mapa: App.mapa.id, g: gid, n: Date.now() };
    if (p) { rota.x = Math.round(p.x * 10) / 10; rota.y = Math.round(p.y * 10) / 10; }
    D.gravar(PRE_VEICPOS + App.eu, { dados: Object.assign({}, velho, { rota }), vis: 'mesa', dono_id: App.eu });
    return true;
  };
  function veiculosDepois(ms = 300) { clearTimeout(veicAdiado); veicAdiado = setTimeout(veiculosParaGrupos, ms); }
  function veiculosDaMesa() {
    const out = [];
    if (!D) return out;
    for (const l of D.todas()) { const d = dadosDoc(l); if (d && l.id.startsWith(PRE_VEIC)) out.push(Object.assign({}, d, { id: l.id.slice(PRE_VEIC.length) })); }
    return out;
  }
  function veiculosParaGrupos() {
    veicAdiado = 0;
    if (App.papel !== 'mestre' || modo !== 'mesa' || !D) return;
    if (ocupado()) { veiculosDepois(ESPERA.fora); return; }
    const vs = veiculosDaMesa(), porGrupo = new Map();
    for (const v of vs) if (v.grupo && typeof v.grupo.mapa === 'string' && typeof v.grupo.g === 'string') porGrupo.set(v.grupo.mapa + '|' + v.grupo.g, v);
    for (const l of docsMapas()) {
      const id = l.id.slice(PRE_MAPA.length), aberto = !!App.mapa && App.mapa.id === id, cru = dadosDoc(l);
      const temAlgum = cru && Array.isArray(cru.objs) && cru.objs.some(o => o && o.k === 'g' && (o.veic || porGrupo.has(id + '|' + o.id)));
      if (!aberto && !temAlgum) continue;
      const base = aberto ? App.mapa : docMapa(id);
      if (!base) continue;
      const rasc = N.copia(base);
      let mudou = false;
      for (const g of rasc.objs) {
        if (!g || g.k !== 'g') continue;
        const v = porGrupo.get(id + '|' + g.id);
        const bg = v && v.gasta === true && Array.isArray(v.barras) ? v.barras.find(b => b && b.id === v.gb) : null;
        const quer = v ? N.normVeicDoGrupo({ id: v.id, nome: v.nome, tipo: v.tipo, pt: v.vel, ter: v.ter, gasta: v.gasta === true, cor: v.cor, vazio: bg && !(Number(bg.val) > 0) ? (bg.nome || 'Combustível') : '' }) : null;
        if (j(quer) === j(g.veic || null)) continue;
        if (quer) g.veic = quer; else delete g.veic;
        mudou = true;
      }
      if (!mudou) continue;
      const nm = N.normalizarMapa(rasc); nm.id = id;
      const jn = j(nm);
      if (aberto) { if (jn === jAtual) continue; aplicarDeFora(nm, jn, null); gravarDoc(); publicar(); }
      else { gravarDocMesa(PRE_MAPA + id, comColuna({ dados: nm, vis: 'mestre' }, campsDoMapa(id), PRE_MAPA + id)); sombraDoc.set(id, jn); sincronizarPub(id); }
    }
  }
  /* O gasto da viagem: o grupo a bordo andou `cubos` (no passo do veículo); dias = os tempos andados ÷ os tempos do dia.
     → o aviso (ou null). */
  function gastarVeiculo(g, cubos) {
    if (App.papel !== 'mestre' || modo !== 'mesa' || !D || !g || !g.veic || !g.veic.gasta || !(cubos > 0)) return null;
    const l = D.pegar(PRE_VEIC + g.veic.id), v = dadosDoc(l);
    if (!v || v.gasta !== true || !Array.isArray(v.barras)) return null;
    const tpd = Math.max(1, (App.mapa && App.mapa.cal && App.mapa.cal.tpd) || 10), pt = Math.max(0.5, Number(v.vel) || g.veic.pt || 3);
    const dias = (cubos / pt) / tpd, b = v.barras.find(x => x && x.id === v.gb);
    if (!b) return null;
    const antes = Number(b.val) || 0, gasto = (Number(v.gd) || 0) * dias, depois = Math.max(0, Math.round((antes - gasto) * 10) / 10);
    if (depois === antes) return null;
    const novo = Object.assign({}, v, { barras: v.barras.map(x => (x === b ? Object.assign({}, x, { val: depois }) : x)) });
    delete novo.id;
    gravarDocMesa(PRE_VEIC + g.veic.id, { dados: Object.assign(novo, { id: g.veic.id }), vis: l.vis || 'mesa' });
    const nome = v.nome || 'O veículo', bn = b.nome || 'a barra';
    if (depois <= 0) return nome + ': acabou ' + bn.toLowerCase() + '!';
    if (depois <= (Number(b.max) || 1) * 0.2) return nome + ': ' + bn.toLowerCase() + ' no fim (' + String(depois).replace('.', ',') + ').';
    return null;
  }
  App.veiculos = { gastar: gastarVeiculo };
  // o bônus da veterania nas batalhas: o das tabelas base das Fichas
  function lerVeterania() { const G = window.MundoGuerra, T = TT(); if (G && G.usarVeterania && T) G.usarVeterania(T.normCfg(cfgFichas()).vet); }
  /* O que o painel usa: as fichas que dá para ligar, a tropa de uma, desligar e a batalha que entra no diário. */
  App.tropas = {
    disponivel: () => comTropas(),
    gravaFichas: () => mestraFichas(),
    cfg: () => cfgFichas(),
    crua: pc => tropaCrua(pc),
    // [{ id, nome, tem (tem tropa), lig ({ mapa, g, nome } | null: a que ela guarda) }] — os personagens da mesa (sem os pets)
    fichas() {
      const P = personagensDaMesa();
      if (!comTropas() || !P) return [];
      const T = TT();
      return P.todas().filter(x => x && !x.apagado && !(x.ficha && x.ficha.petDe) && T.pcDoDoc(PRE_TROPA + x.id))
        .map(x => { const cru = tropaCrua(x.id), n = cru ? T.norm(cru) : null; return { id: x.id, nome: x.nome || 'Sem nome', tem: !!n, unid: n ? n.unid.length : 0, lig: n && n.lig ? n.lig : null }; })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },
    // a ficha deixou de ser a tropa deste exército: tira a ligação dela (os números ficam como estão)
    desligar(pc) {
      const cru = tropaCrua(pc), T = TT();
      if (!cru || !T || !cru.lig) return;
      const x = T.norm(cru); delete x.lig;
      gravarTropa(pc, x);
    },
    /* (lote 41) Uma batalha aplicada (reg: o registro; prev: o depois, com as tropas de cada unidade antes e depois): a
       tropa de cada lado que é de uma ficha ganha a linha no diário, as batalhas e as baixas. → { desfazer, refazer }
       (o Desfazer da batalha leva junto) ou null */
    depoisDaBatalha(reg, prev) {
      if (!comTropas() || !mestraFichas() || !reg || !prev) return null;
      const T = TT(), m = App.mapa, feitas = [];
      for (const q of ['a', 'b']) {
        const L = prev.lados && prev.lados[q], g = L && m ? m.objs.find(o => o.id === L.g) : null, pc = g && g.exe && !g.exe.pub ? g.exe.tropa : null;
        if (!pc || !tropaCrua(pc)) continue;
        const lutaram = L.unid.filter(u => u.tropas0 > 0).map(u => u.id), perdas = {};
        for (const u of L.unid) if (u.tropas0 > u.tropas1) perdas[u.id] = u.tropas0 - u.tropas1;
        const r = reg.fim && reg.fim.vence ? (reg.fim.vence === q ? 'v' : 'd') : 'e';
        const b = { id: ('dr_' + reg.id + '_' + q).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64), t: reg.nome, r, lutaram, perdas, acabaram: L.unid.filter(u => u.acaba).map(u => u.nome) };
        const fazer = () => { const cru = tropaCrua(pc); if (!cru || (T.norm(cru).diario || []).some(e => e.id === b.id)) return; gravarTropa(pc, T.comBatalhaDoMapa(cru, b, new Date().toISOString(), dataDoMapa(m))); };
        const desfazer = () => {
          const cru = tropaCrua(pc); if (!cru) return;
          const x = T.norm(cru), n0 = x.diario.length;
          x.diario = x.diario.filter(e => e.id !== b.id);
          if (x.diario.length === n0) return;
          for (const u of x.unid) if (lutaram.includes(u.id)) { u.bat = Math.max(0, u.bat - 1); u.baixas = Math.max(0, u.baixas - (perdas[u.id] || 0)); }
          gravarTropa(pc, x);
        };
        fazer();
        feitas.push({ fazer, desfazer });
      }
      return feitas.length ? { desfazer: () => feitas.forEach(f => f.desfazer()), refazer: () => feitas.forEach(f => f.fazer()) } : null;
    },
  };
  // a data do mapa, no diário da tropa ("3 de Brumas, ano 412")
  function dataDoMapa(m) { try { return m && m.cal && N.textoData ? N.textoData(m.cal, m.cal.dia) : ''; } catch (e) { return ''; } }
  function carregar() {
    if (modo === 'local') {
      const est = lerLocal();
      atualizarLista();
      const id = est.atual && est.mapas[est.atual] ? est.atual : App.mapas[0] && App.mapas[0].id;
      if (id) abrir(carregarMapa(id), false);
      sombraLocal = jAtual;
      marcarSalvo('ok', 'Salvo neste navegador');
      window.addEventListener('storage', ev => { if (ev.key === CHAVE || ev.key === null) deFora(); });
      lerClas();                                          // (lote 10, parte 3) os clãs deste navegador (a sede do clã)
      window.addEventListener('storage', ev => { if ((ev.key === CLA_LOCAL || ev.key === null) && lerClas()) App.emit('muda', { origem: 'fora' }); });
      setTimeout(limparImagensSoltas, 5000);
      return;
    }
    lerBrasoes();                                         // (lote 8) as bandeiras dos clãs, antes da primeira projeção
    lerClas();                                            // (lote 10, parte 3) os clãs (a sede do clã num assentamento)
    lerMissoes();                                         // (lote 9) as missões do grupo das Fichas (a missão ligada no mapa)
    if (App.papel === 'mestre') {
      for (const l of docsMapas()) {
        const id = l.id.slice(PRE_MAPA.length), pub = docPub(id);
        sombraDoc.set(id, j(docMapa(id)));
        if (pub) sombraPub.set(id, j(pub));
      }
      const idxDoc = dadosDoc(D.pegar(INDICE));
      if (idxDoc) { const idx = normIndice(idxDoc); sombraIndice = j(idx); App.mostrado = idx.mostrado; }
      atualizarLista();
      const pref = guarda.ler(chaveAtual());
      const id = [pref, App.mostrado, App.mapas[0] && App.mapas[0].id].find(x => x && App.mapas.some(m => m.id === x));
      if (id) abrir(carregarMapa(id), false);
      // a projeção que está na mesa acompanha os mapas como estão — os de todas as campanhas — (e some a de mapa que já não existe)
      for (const m of todosOsMapas()) sincronizarPub(m.id);
      for (const l of D.todas()) if (typeof l.id === 'string' && l.id.startsWith(PRE_PUB) && dadosDoc(l) && !docMapa(l.id.slice(PRE_PUB.length))) apagarDocMesa(l.id);
      for (const l of D.todas()) if (typeof l.id === 'string' && l.id.startsWith(PRE_PUBC) && dadosDoc(l) && !docMapa(l.id.slice(PRE_PUBC.length).split('@')[0])) apagarDocMesa(l.id);     // (lote 20)
      for (const l of D.todas()) if (typeof l.id === 'string' && dadosDoc(l) && (l.id.startsWith(PRE_HEXM) || l.id.startsWith(PRE_HEXP)) && !docMapa(l.id.slice(PRE_HEXM.length))) apagarDocMesa(l.id);     // (lote 87)
      for (const l of D.todas()) if (typeof l.id === 'string' && dadosDoc(l) && (l.id.startsWith(PRE_PINM) || l.id.startsWith(PRE_PINP)) && !docMapa(l.id.slice(PRE_PINM.length))) apagarDocMesa(l.id);     // (lote 203)
      sincronizarIndice();
      marcarSalvo('ok', 'Salvo na mesa');
      if (!docsMapas().length) oferecerLocais();
      lerVeterania();                                                    // (lote 41) o bônus da veterania das Fichas
      revelarDepois(900);                                                // (lote 231) os lugares que os livros revelaram
      veiculosDepois(1000);                                              // (lote 233) os grupos a bordo dos veículos
      pedidosDepois(1400);                                               // (lote 236) as rotas que os jogadores pediram
      fichasParaTropasDepois(600);                                       // (lote 41) os exércitos ligados acompanham as fichas                         // (a mesa não tem mapa nenhum, em campanha nenhuma)
    } else {
      const idx = lerIndice();
      App.mapas = idx.mapas.map(itemDoJogador);
      App.mostrado = idx.mostrado;
      const id = idx.mostrado || (idx.mapas[0] && idx.mapas[0].id);
      const pub = id ? docPub(id) : null;
      if (pub) { App.mapa = pub; jAtual = j(pub); }
      marcarSalvo('ok', '');
    }
    D.aoMudar(l => {
      // (lote 8) um clã mudou (o brasão, a facção dele): as bandeiras do mapa acompanham — e quem mestra publica de novo
      if (l && typeof l.id === 'string' && l.id.startsWith('cla:')) {
        // (lote 10, parte 3) a sede do clã: as construções dele — e (parte 6) a produção da sede, na economia que os
        // jogadores recebem: quem mestra publica de novo também quando só os clãs mudaram
        const clas = lerClas(), br = lerBrasoes();
        if (br || clas) {
          if (App.papel === 'mestre') for (const d of docsMapas()) sincronizarPub(d.id.slice(PRE_MAPA.length));
          App.emit('muda', { origem: 'fora' });
        }
        return;
      }
      // (lote 9) as missões do grupo mudaram nas Fichas (o nome, a situação, revelada): as missões ligadas acompanham
      if (l && typeof l.id === 'string' && (l.id === 'fichas:segredos' || l.id === 'fichas:missoes' || l.id.startsWith('fichas:missoes@') || l.id.startsWith('fichas:mis:'))) {      // (lote 129: e as da aba Missões)
        if (lerMissoes()) {
          if (App.papel === 'mestre') for (const d of docsMapas()) sincronizarPub(d.id.slice(PRE_MAPA.length));
          App.emit('muda', { origem: 'fora' });
        }
        return;
      }
      // (lote 41) uma tropa das Fichas mudou (ou as listas das tabelas base): os exércitos ligados acompanham
      if (l && typeof l.id === 'string' && (l.id.startsWith(PRE_TROPA) || l.id === 'fichas:cfg')) {
        if (l.id === 'fichas:cfg') lerVeterania();
        if (App.papel === 'mestre') fichasParaTropasDepois();
        return;
      }
      if (l && l.id === DOC_REVELAR) { if (App.papel === 'mestre') revelarDepois(); return; }      // (lote 231)
      if (l && typeof l.id === 'string' && l.id.startsWith(PRE_VEICPOS)) { if (App.papel === 'mestre') pedidosDepois(); return; }   // (lote 233) os bonecos; (lote 236) e os pedidos de rota
      if (l && typeof l.id === 'string' && l.id.startsWith(PRE_VEIC)) { if (App.papel === 'mestre') veiculosDepois(); return; }
      if (!l || typeof l.id !== 'string' || !l.id.startsWith('mundo:')) return;
      if (l.id === 'mundo:modelos') { App.emit('modelos'); App.emit('muda', { origem: 'fora' }); return; }      // (lote 63)
      if (l.id.startsWith(PRE_FRT)) { App.emit('frtmarcas'); return; }         // (lote 523) as marcações do editor de fronteiras
      if (l.id.startsWith(PRE_RAB)) { App.emit('rabiscos'); return; }          // (lote 17) a caneta: só redesenha (o mapa não mudou)
      if (App.papel === 'mestre' && l.id.startsWith(PRE_PUBC)) { const d = dadosDoc(l); if (d) { const mid = l.id.slice(PRE_PUBC.length).split('@')[0]; sombraPubC.set(l.id, j(comPint(comHex(d, PRE_HEXP + mid), PRE_PINP + mid))); } else sombraPubC.delete(l.id); return; }     // (lote 20)
      if (App.papel === 'mestre' && l.id.startsWith(PRE_PUB)) {           // outro aparelho do mestre publicou
        const id = l.id.slice(PRE_PUB.length), d = dadosDoc(l);
        if (d) sombraPub.set(id, j(N.normalizarMapa(Object.assign({}, comPint(comHex(d, PRE_HEXP + id), PRE_PINP + id), { id })))); else sombraPub.delete(id);
        return;
      }
      deFora();
    });
  }
  function falhou(e) {
    console.error(e);
    const v = $('vazio');
    if (!v) return;
    v.replaceChildren(h('div', null,
      h('h2', { text: 'Não deu para abrir os mapas da mesa' }),
      h('p', { text: ((e && e.message) || 'A conexão falhou.') + ' Nada foi perdido.' }),
      h('button', { type: 'button', class: 'btn pri', text: 'Tentar de novo', onclick: () => location.reload() })));
    v.hidden = false;
  }
  function iniciarModulos() {
    for (const [nome, mod] of [['MundoTela', window.MundoTela], ['MundoPainel', window.MundoPainel], ['MundoFronteiras', window.MundoFronteiras]]) {
      if (mod && typeof mod.iniciar === 'function') { try { mod.iniciar(App); } catch (e) { console.error(nome + '.iniciar falhou', e); } }
      else console.error(nome + ' não carregou.');
    }
    App.pronto = true;
    App.emit('papel', App.papel);
    App.emit('mapas', App.mapas);
    App.emit('salvo', App.salvo);
    App.emit('muda', { origem: 'inicio' });
    try { if (window.MundoTela && typeof MundoTela.caber === 'function') MundoTela.caber(); } catch (e) { console.error(e); }
  }
  async function partida() {
    try { await lerPapel(); carregar(); }
    catch (e) { falhou(e); return; }
    iniciarModulos();
    if (window.TC && TC.ponte && TC.ponte.aoIr) TC.ponte.aoIr(irAlvo);
  }
  /* (lote 7, parte 6) Outro lugar do site (a busca rápida) pediu um mapa, uma coisa dele ({ mapa, obj }) ou uma facção
     ({ mapa, fac }): abre o mapa e mostra. */
  function irAlvo(a) {
    if (a && a.lembretes) { passoAPasso(a.lembretes); return; }                  // (lote 217) os lembretes do mestre
    if (!a || typeof a.mapa !== 'string' || !App.pronto) return;
    if ((!App.mapa || App.mapa.id !== a.mapa) && !trocarMapa(a.mapa)) return;
    const P = window.MundoPainel;
    if (!P) return;
    if (a.data && typeof a.data === 'object' && P.saltarPara) { P.saltarPara(a.data); return; }                  // (lote 575) o salto do Time Skip
    if (typeof a.obj === 'string' && P.mostrar) P.mostrar(a.obj);
    else if (typeof a.fac === 'string' && P.mostrarFaccao) P.mostrarFaccao(a.fac);
    // (lote 18) o campo de batalha das Cenas mandou a leitura dele: a batalha abre com os bônus sugeridos
    else if (a.campo && typeof a.campo === 'object' && App.podeEditar() && window.MundoGuerraPainel && MundoGuerraPainel.doCampo) MundoGuerraPainel.doCampo(a.campo);
  }


  /* ---------------- (lote 217) os passos "Tempo e luas" e "Clima e eventos" dos lembretes do mestre ----------------
     No mapa aberto (o que quem mestra está vendo): a data de hoje, "Próximo dia" e "Passar N dias" (os grupos com rota
     andam, as luas de horda sobem — o de sempre), e as luas desta noite; depois, o clima de agora (trocar à mão vale
     para hoje) e os eventos de hoje, com mostrar/esconder dos jogadores. Tudo pelo App.mudar: um Desfazer por mudança. */
  function passoAPasso(pedido) {
    if (!window.TC || !TC.lembretesPassos) return;
    const rodar = () => TC.lembretesPassos.rodar(pedido, { passo: (p, corpo, api) => (p === 'tempo' ? passoTempo(corpo, api) : p === 'clima' ? passoClima(corpo, api) : false) });
    if (App.pronto) rodar(); else { const t = setInterval(() => { if (App.pronto) { clearInterval(t); rodar(); } }, 300); setTimeout(() => clearInterval(t), 20000); }
  }
  const pede = (corpo, api) => {
    if (!App.mapa || !App.mapa.cal) { corpo.append(api.el('p', { class: 'lbp-vazio', text: 'Nenhum mapa do mundo aberto ainda: crie ou abra um no Mapa-múndi.' })); return false; }
    if (!App.podeEditar()) { corpo.append(api.el('p', { class: 'lbp-vazio', text: 'O Mapa-múndi é de quem mestra.' })); return false; }
    return true;
  };
  function passoTempo(corpo, api) {
    if (!pede(corpo, api)) return true;
    const el = api.el, m = App.mapa, N_ = N, P = window.MundoPainel, dia = m.cal.dia;
    const luas = N_.luasDoDia ? N_.luasDoDia(m.cal, dia) : [];
    const n = el('input', { type: 'number', min: '1', max: '365', value: '1', style: 'width:64px', 'aria-label': 'Quantos dias passar' });
    const depois = () => setTimeout(() => api.repintar(), 80);
    corpo.append(
      el('p', { style: 'margin-top:0' }, 'Hoje no mundo (', el('b', { text: m.nome || 'o mapa' }), '): ', el('b', { text: N_.textoData(m.cal, dia) }), '.'),
      el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
        el('button', { type: 'button', class: 'lbp-mini pri', text: 'Próximo dia', title: 'Os grupos com rota andam o que falta do dia', onclick: () => { P.passarTempoMundo('dia'); depois(); } }),
        el('span', { class: 'lbp-dica', text: 'ou' }), el('span', { text: 'passar ' }), n, el('span', { text: ' dias' }),
        el('button', { type: 'button', class: 'lbp-mini', text: 'Passar', title: 'Só o calendário anda (os grupos ficam onde estão)', onclick: () => { const k = Math.max(1, Math.min(365, Math.round(+n.value) || 1)); P.passarDias(k); depois(); } })),
      el('p', { class: 'lbp-dica', text: '"Próximo dia" anda com os grupos que têm rota; "Passar N dias" só muda a data. Os dois têm o Desfazer de sempre.' }),
      el('h3', { style: 'margin:14px 0 6px;font-size:15px', text: 'As luas desta noite' }),
      luas.length ? el('div', {}, ...luas.map(l => el('div', { style: 'display:flex;gap:8px;align-items:center;margin:3px 0' },
        el('i', { style: 'width:12px;height:12px;border-radius:50%;background:' + (l.cor || '#ccc') + ';display:inline-block' }),
        el('b', { text: l.nome || 'Lua' }),
        el('span', { text: (l.ceu ? 'no céu' : 'fora do céu') + (l.fase ? ' · ' + l.fase.nome + ' (' + l.fase.luz + '% iluminada)' : '') + (l.horda && l.ceu ? ' · traz horda!' : '') }))))
        : el('p', { class: 'lbp-vazio', text: 'O mapa não tem luas.' }),
      window.MundoLuas && MundoLuas.editar ? el('button', { type: 'button', class: 'lbp-mini', style: 'margin-top:6px', text: 'Editar as luas…', onclick: () => MundoLuas.editar() }) : null);
    return true;
  }
  function passoClima(corpo, api) {
    if (!pede(corpo, api)) return true;
    const el = api.el, m = App.mapa, N_ = N, dia = m.cal.dia, ch = N_.climaDoDia(m, dia, null), C = N_.CLIMAS || {};
    const sel = el('select', { 'aria-label': 'O clima de agora no mundo' }, ...Object.keys(C).map(k => { const o = el('option', { value: k, text: C[k].nome }); if (k === ch.k) o.selected = true; return o; }));
    sel.onchange = () => {
      const k = sel.value, tr = N_.trechoAgora ? N_.trechoAgora(m) : 0;
      App.mudar('trocar o clima de agora', mm => { mm.clima = mm.clima && typeof mm.clima === 'object' ? mm.clima : {}; const v = tr > 0 ? { d: mm.cal.dia, t: tr, k } : { d: mm.cal.dia, k }; if (JSON.stringify(mm.clima.mao) === JSON.stringify(v)) return false; mm.clima.mao = v; });
      setTimeout(() => api.repintar(), 80);
    };
    const evs = N_.eventosDoDia ? N_.eventosDoDia(m, dia) : [];
    const mexerEv = (id, oculto) => { App.mudar(oculto ? 'esconder o evento' : 'mostrar o evento', mm => { const o = mm.objs.find(x => x.id === id); if (!o || !!o.oculto === oculto) return false; if (oculto) o.oculto = true; else delete o.oculto; }); setTimeout(() => api.repintar(), 80); };
    corpo.append(
      el('p', { style: 'margin-top:0' }, 'O clima de agora no mundo: ', el('b', { text: (C[ch.k] || {}).nome || ch.k }), ch.mao ? ' (escolhido à mão)' : ' (sorteado)', '.'),
      el('label', { style: 'display:flex;gap:8px;align-items:center' }, el('span', { text: 'Manter ou trocar:' }), sel),
      el('p', { class: 'lbp-dica', text: 'Trocar vale para agora (o resto do dia segue a partir daí). O clima de cada região se troca no mapa.' }),
      el('h3', { style: 'margin:14px 0 6px;font-size:15px', text: 'Os eventos de hoje' }),
      evs.length ? el('div', {}, ...evs.map(o => el('div', { style: 'display:flex;gap:8px;align-items:center;margin:4px 0;flex-wrap:wrap' },
        el('b', { text: N_.nomeEvento(o) }), el('span', { class: 'lbp-dica', text: (o.oculto ? 'escondido dos jogadores' : 'os jogadores veem') + (o.fim != null && o.fim !== '' ? ' · até ' + N_.textoData(m.cal, o.fim) : '') }),
        el('span', { style: 'flex:1' }),
        el('button', { type: 'button', class: 'lbp-mini', text: 'Ver no mapa', onclick: () => { if (window.MundoPainel && MundoPainel.mostrar) MundoPainel.mostrar(o.id); } }),
        el('button', { type: 'button', class: 'lbp-mini' + (o.oculto ? ' pri' : ''), text: o.oculto ? 'Mostrar aos jogadores' : 'Esconder', onclick: () => mexerEv(o.id, !o.oculto) }),
        o.txt ? el('div', { class: 'lbp-dica', style: 'flex-basis:100%', text: o.txt }) : null)))
        : el('p', { class: 'lbp-vazio', text: 'Nenhum evento acontecendo hoje.' }));
    return true;
  }
  /* ---------------- atalhos e saída ---------------- */
  const campoDeTexto = el => !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' ||
    (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range|color)$/i.test(el.type || '')));
  document.addEventListener('keydown', ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || campoDeTexto(ev.target)) return;
    const k = (ev.key || '').toLowerCase();
    if (k === 'z' && !ev.shiftKey) { if (App.podeEditar()) { ev.preventDefault(); App.desfazer(); } }
    else if ((k === 'z' && ev.shiftKey) || k === 'y') { if (App.podeEditar()) { ev.preventDefault(); App.refazer(); } }
  });
  window.addEventListener('pagehide', salvarJa);
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvarJa(); });

  partida();
})();
