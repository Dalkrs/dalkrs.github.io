/* Tiny Cats · ponte entre um sistema (Cenas, Fichas, Árvore, Rolador) e a casca do site.
   A casca cuida da conta, da mesa e do banco; o sistema fala com ela por aqui:
     TC.ponte.estado / aoMudar   — qual mesa está aberta, o papel de quem usa, quem participa
     TC.ponte.mestra(aba)        — quem usa mestra essa aba? (o mestre, todas; o auxiliar, as que o mestre liberou)
     TC.ponte.barrasDaFicha(id, rec, sob, pd) — leva à ficha as barras de um token cuja ficha não chega a quem mexeu
     TC.ponte.usarItemEm(o)      — promessa: um item da bolsa de um personagem usado em outro, cuja ficha quem usa não grava
                                   (o = { de, item, alvo, mudas, volta }); a casca manda por um caminho próprio do banco
     TC.ponte.estado.campanha    — a campanha em vista: { id, nome, encerrada } | null (mesa sem campanhas, ou a pessoa em nenhuma)
     TC.ponte.porCampanha(itens, campDe) — "campanha em evidência": os itens agrupados, os da campanha em vista primeiro
     TC.ponte.incluirNaCampanha(o) — pede à casca que pergunte ao mestre se inclui alguém numa campanha
     TC.ponte.pronta             — promessa: resolve quando o estado chegou (ou logo, se não há casca)
     TC.ponte.publicar           — "rolei isto": a casca decide se e como vai para a mesa ao vivo
     TC.dados.col(nome)          — personagens e documentos da mesa aberta (só dentro da casca, com mesa)
     TC.ponte.ir(aba, alvo)      — abre outro sistema do site (ex.: ir('cenas', { cena: id })); só dentro da casca
     TC.ponte.aoIr(fn)           — este sistema foi aberto por outro, com um alvo: fn(alvo)
     TC.ponte.lembretes(o)       — (lote 217) o pedaço do passo a passo dos lembretes acabou: { feitos, pulados, parar }
                                   (Ctrl+K / ⌘K aqui dentro abre a busca rápida da casca, que leva a um alvo assim)
     TC.ponte.aoFechar(fn)       — a página vai fechar (ou a mesa, trocar): fn() entrega agora o que o sistema ainda segurava
     TC.ponte.registro.ler()     — promessa: todas as rolagens da mesa (só o mestre; é o que o auditor dos dados lê)
     TC.ponte.registro.aoChegar(fn) — chegou à mesa ao vivo uma linha com recado para os sistemas (dados.sis): fn(linha)
     TC.ponte.registro.pedir(d)  — promessa: o mestre pede aos jogadores que rolem a defesa → { id } (a linha do pedido)
     TC.ponte.registro.encerrar(id, fim) — o pedido acabou: 'aplicado' ou 'cancelado'
     TC.ponte.meditacao(op, args) — promessa: a Meditação pede ao banco (op 'entrar' | 'liberar' | 'tentar')
     TC.ponte.cla(op, args)       — promessa: o líder de um clã pede ao banco (op 'cargos': { cla, mudar, txt })
     TC.ponte.escudo(op, args)    — promessa: (lote 31) o Escudo pede ao banco: 'versao' (o banco tem o Escudo?) e 'jogar' (um
                                   lance num puzzle entregue: { id, op: 'jogar' | 'errar' | 'acertar', mudas, prova })
     TC.ponte.itens(op, args)     — promessa: (lote 29) a loja pede ao banco (op 'comprar': { loja, item, qtd, pc };
                                   op 'desfazer': { compra })
     TC.ponte.caixa(op, args)     — promessa: a caixinha do grupo (op 'mover': { camp, grupo, pc, q, nota } | 'levar')
     TC.ponte.lugar(pc, lugar)    — promessa: (lote 27) quem joga muda o lugar ('ativo' | 'inativo' | 'toldo') de uma ficha do grupo dele
     TC.ponte.aoMostrar(fn)       — o guia da casca vai destacar um lugar deste sistema: fn({ sel, sub }) prepara (abre a
                                   parte certa — nas Fichas, a aba da ficha); depois a ponte destaca o lugar, se está à vista
   Sem a casca (página do sistema aberta sozinha) ou sem mesa, nada disso age: o sistema funciona como sempre. */
(() => {
  'use strict';
  const TC = (window.TC = window.TC || {});
  const naCasca = window.parent !== window;
  let canal = null;
  try { canal = new BroadcastChannel('tinycats'); } catch (e) { /* navegador sem BroadcastChannel: só funciona dentro da casca */ }
  const ouvintes = [], ouvintesIr = [], ouvintesFechar = [], ouvintesRegistro = [], ouvintesMostrar = [];
  let avisar, alvoGuardado = null;        // um alvo que chegou antes de o sistema estar pronto para ouvir
  /* "Campanha em evidência": onde se escolhe um personagem (ou uma cena, um mapa), o que é da campanha em vista vem
     primeiro, depois o que é do mundo (sem campanha) e por fim o das outras campanhas. Devolve os grupos que têm
     alguém, nessa ordem: [{ id, nome, vista, itens }] (id '' = do mundo; vista: é o grupo em evidência). Numa mesa sem
     campanhas, um grupo só, sem nome. (A mesma conta está em tc/tc.js, para a casca.) */
  function agruparPorCampanha(itens, campDe, vista, lista) {
    itens = itens || []; lista = lista || [];
    if (!lista.length && !itens.some(x => campDe(x))) return itens.length ? [{ id: '', nome: '', vista: true, itens: itens.slice() }] : [];
    const por = new Map(), out = [];
    for (const x of itens) { const c = campDe(x) || ''; if (!por.has(c)) por.set(c, []); por.get(c).push(x); }
    const nomeDe = id => { const c = lista.find(y => y.id === id); return c ? c.nome + (c.encerrada ? ' (encerrada)' : '') : 'Outra campanha'; };
    const poe = (id, nome, v) => { if (por.has(id)) { out.push({ id, nome, vista: v, itens: por.get(id) }); por.delete(id); } };
    if (vista) poe(vista, nomeDe(vista), true);
    poe('', 'Do mundo', !vista);
    for (const c of lista) poe(c.id, nomeDe(c.id), false);
    for (const id of [...por.keys()]) poe(id, nomeDe(id), false);
    return out;
  }
  TC.agruparPorCampanha = agruparPorCampanha;
  const ponte = {
    /* mesa: { id, nome } | null · eu: id do usuário · membros: [{ id, nome, papel, cargo, cor }]
       papel: 'mestre' | 'jogador' | null — o de quem usa, NESTA aba: 'mestre' se ele a mestra (o mestre da mesa, ou o
         mestre auxiliar com esta aba liberada, enquanto está mestrando); 'jogador' se não.
       cargo: 'mestre' | 'auxiliar' | 'jogador' — o que a pessoa é na mesa · jogando: o auxiliar está jogando como jogador
       mestra: { cenas, mundo, acampamento, fichas, arvore, rolador } — o que ela mestra, aba por aba (null numa casca antiga) */
    /* campanha: a campanha em vista neste aparelho ({ id, nome, encerrada }), ou null · campanhas: as que a pessoa vê, na
         ordem do mestre ([{ id, nome, encerrada }]) · temCampanhas: a mesa tem campanhas (mesmo que a pessoa não esteja
         em nenhuma) · de cada participante, `campanhas`: as de que ele participa (ids). Quando a campanha em vista
         muda, a casca abre o sistema de novo: dá para ler isto uma vez só, na partida. */
    estado: { mesa: null, papel: null, cargo: null, jogando: false, mestra: null, segredo: false, eu: null, membros: [], campanha: null, campanhas: [], temCampanhas: false, v: 1 },
    naCasca,
    porCampanha(itens, campDe) { const e = ponte.estado; return agruparPorCampanha(itens, campDe, e.campanha ? e.campanha.id : null, e.campanhas || []); },
    /* Uma ficha de uma campanha ficou com alguém que não participa dela: a casca pergunta ao mestre se é para incluir
       essa pessoa (só o mestre da mesa organiza as campanhas). o = { usuarios: [ids], campanha, ficha: nome da ficha } */
    incluirNaCampanha(o) {
      if (!naCasca || !ponte.estado.mesa || !o || !o.campanha) return false;
      const usuarios = (Array.isArray(o.usuarios) ? o.usuarios : o.usuario ? [o.usuario] : []).filter(x => typeof x === 'string');
      if (!usuarios.length) return false;
      enviar({ t: 'campanha.incluir', usuarios, campanha: o.campanha, ficha: o.ficha || '', mesa: ponte.estado.mesa.id });
      return true;
    },
    /* Quem usa mestra a aba tal? Serve para um sistema que mexe no que é de outra aba (o Acampamento e os segredos
       das fichas, por exemplo). Uma casca de antes do mestre auxiliar não diz aba por aba: lá, quem é mestre mestra tudo. */
    mestra(aba) { const e = ponte.estado; return e.mestra && typeof e.mestra === 'object' ? !!e.mestra[aba] : e.papel === 'mestre'; },
    publicar(origem, dados) { enviar({ t: 'rolagem', origem, dados }); },
    /* O valor atual (rec) e a sobrevida (sob) das barras de uma ficha, por id da barra — para quem mestra as Cenas sem
       receber a ficha (escondida dos jogadores, e ele sem a aba Fichas). A casca manda por um caminho próprio do banco. */
    barrasDaFicha(id, rec, sob, pd) { if (!naCasca || !ponte.estado.mesa) return false; enviar({ t: 'ficha.barras', id, rec: rec || {}, sob: sob || null, pd: pd || null, mesa: ponte.estado.mesa.id }); return true; },
    pedir(id) { if (!naCasca) return false; enviar({ t: 'pedir', id }); return true; },      // (lote 546) pedir a atualização da ficha
    ir(aba, alvo) { if (!naCasca) return false; enviar({ t: 'ir', aba, alvo: alvo || null }); return true; },
    usarItemEm(o) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('Usar um item em outro personagem só funciona dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'item.usar', n, mesa: ponte.estado.mesa.id, de: o.de, item: o.item, alvo: o.alvo, mudas: o.mudas || {}, volta: !!o.volta });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    /* A Meditação: entrar e sair da meditação, liberar uma tentativa nos pilares, tentar uma combinação. Passa pelo
       banco, que é quem confere (as receitas, o jogador não lê). args = { pc, entrar } | { pc, mais } | { pc, seq }. */
    meditacao(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('A meditação só passa pela mesa dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'medit', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    /* O Clã: o líder do clã dos jogadores mexe nos cargos (o banco confere que ele é o líder). args = { cla, mudar, txt }:
       mudar = { <id do cargo>: cargo | null }, só o que mudou; txt = o que vai para o histórico do clã. */
    cla(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('Os cargos do clã só passam pela mesa dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'cla', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    /* (lote 29) A loja: comprar e desfazer a compra. Passa pelo banco, que confere quem compra (o dono do personagem),
       se ele está perto da loja (no hexágono dela, no Mapa-múndi), o estoque e os lapros, e muda tudo junto. */
    /* (lote 31) O Escudo do mestre e as Pistas: a versão do Escudo no banco e os lances dos puzzles (quem confere se a
       pessoa recebeu o puzzle, e a resposta, é o banco). */
    escudo(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('Os puzzles só funcionam dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'escudo', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    itens(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('A loja só funciona dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'itens', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    /* (lote 16) A caixinha do grupo: pôr lapros da ficha nela, ou pegar dela para a ficha; levar a de um grupo que mudou
       de nome. Passa pelo banco, que muda as duas pontas juntas. */
    /* (lote 378) Dar um equipamento para outra ficha (op 'dar': { de, para, item } | 'desfazer': { para, item }). */
    darItem(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('Dar um item só passa pela mesa dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'dar', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    caixa(op, args) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('A caixinha do grupo só passa pela mesa dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'caixa', n, mesa: ponte.estado.mesa.id, op, args: args || {} });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    lugar(pc, lugar) {
      if (!naCasca || !ponte.estado.mesa) return Promise.reject(new Error('Isso só passa pela mesa dentro do site, com uma mesa aberta.'));
      const n = ++seq;
      const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
      enviar({ t: 'lugar', n, mesa: ponte.estado.mesa.id, args: { pc, lugar } });
      setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
      return p;
    },
    aoMostrar(fn) { ouvintesMostrar.push(fn); },
    /* (lote 217) o passo a passo dos lembretes: o sistema conta à casca como foi o pedaço que ela pediu
       ({ feitos: [ids], pulados: [ids], parar: true se o mestre parou ali }) */
    lembretes(o) { enviar(Object.assign({}, o || {}, { t: 'lembretes' })); },
    aoIr(fn) { ouvintesIr.push(fn); if (alvoGuardado) { const a = alvoGuardado; alvoGuardado = null; try { fn(a); } catch (e) { console.error(e); } } },
    aoMudar(fn) { ouvintes.push(fn); try { fn(ponte.estado); } catch (e) { console.error(e); } },
    aoFechar(fn) { ouvintesFechar.push(fn); },
    /* A casca chama isto (direto, não por mensagem) quando a página vai fechar ou a mesa vai trocar: cada sistema
       entrega agora o que ainda segurava. */
    fechando() { for (const f of ouvintesFechar.slice()) { try { f(); } catch (e) { console.error(e); } } },
    /* A mesa ao vivo, para os sistemas. `ler` pede à casca todas as rolagens da mesa (ela só entrega ao mestre).
       `aoChegar` avisa de cada linha nova que traz um recado para os sistemas — a iniciativa que um jogador rolou
       pela telinha de dados, a defesa que ele rolou a pedido do mestre. Quem escreve a linha é o aparelho de quem
       rolou: quem recebe confere o que vier (de quem é, se o valor faz sentido) antes de usar. */
    registro: {
      ler(opt) {      // (lote 507) opt: { k: o tipo da linha, dias: só os últimos } — a Balança lê só o que usa
        if (!naCasca) return Promise.reject(new Error('O auditor só funciona dentro do site, com uma mesa aberta.'));
        const n = ++seq;
        const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
        enviar({ t: 'registro.ler', n, opt: opt && typeof opt === 'object' ? { k: String(opt.k || '').slice(0, 20), dias: Math.max(0, Math.min(400, Number(opt.dias) || 0)) } : undefined });
        // (uma casca de antes desta função não responde: em vez de esperar para sempre, diz o que fazer)
        setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e abra o auditor de novo.')); } }, 45000);
        return p;
      },
      aoChegar(fn) { ouvintesRegistro.push(fn); },
      /* O ataque com defesa das Cenas: o mestre pede que os jogadores rolem a defesa dos personagens deles.
         d = { rot: nome do ataque, defs: [chaves das defesas que se somam], alvos: [{ c: id do personagem, n: nome }] }.
         A casca escreve o pedido na mesa ao vivo e devolve o id da linha; as respostas chegam por aoChegar. */
      pedir(d) {
        if (!naCasca) return Promise.reject(new Error('O pedido de defesa só funciona dentro do site, com uma mesa aberta.'));
        const n = ++seq;
        const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; });
        enviar({ t: 'registro.pedir', n, dados: d });
        setTimeout(() => { const e = esperas[n]; if (e) { delete esperas[n]; e.falha(new Error('A mesa não respondeu. Se o site foi atualizado há pouco, recarregue a página e tente de novo.')); } }, 20000);
        return p;
      },
      encerrar(id, fim) { if (naCasca && typeof id === 'string' && id) enviar({ t: 'registro.encerrar', id, fim: fim === 'aplicado' ? 'aplicado' : 'cancelado' }); },
    },
  };
  ponte.pronta = new Promise(ok => { avisar = ok; });
  // Dentro da casca a resposta sempre vem; o prazo é só para a página não ficar presa se algo der errado.
  setTimeout(() => avisar(ponte.estado), naCasca ? 5000 : 350);

  function enviar(msg) {
    /* O que é gravado vai para a casca na hora, por chamada direta (a casca e os sistemas são páginas do mesmo
       site). Por mensagem, uma gravação feita no instante em que a página fecha não chegaria: a casca sairia antes. */
    if (naCasca && msg.t === 'dados.gravar') {
      try { const d = window.parent.TC && window.parent.TC.daPonteDireto; if (d) { d(msg, window); return; } } catch (e) { /* segue por mensagem */ }
    }
    try {
      if (naCasca) window.parent.postMessage({ tinycats: msg }, location.origin);
      else if (canal) canal.postMessage(msg);
    } catch (e) { /* a mesa é opcional */ }
  }

  /* ---- dados da mesa ---- */
  const cols = {}, esperas = {};
  let seq = 0;
  // as contas de "o que mudou" são as da casca (a página de fora, do mesmo site)
  const remendo = () => { try { const d = naCasca && window.parent.TC && window.parent.TC.dados; return (d && d.remendo) || null; } catch (e) { return null; } };
  const dados = {
    disponivel: () => naCasca && !!ponte.estado.mesa,
    col(nome) {
      if (cols[nome]) return cols[nome].api;
      // (a mesa de quando a coleção foi aberta vai em cada gravação: se a casca já estiver em outra mesa, ela não aceita)
      const c = cols[nome] = { linhas: new Map(), ouvintes: [], mesa: ponte.estado.mesa ? ponte.estado.mesa.id : null };
      const n = ++seq;
      const pronta = new Promise((ok, falha) => { esperas[n] = { ok, falha, c }; });
      enviar({ t: 'dados.abrir', col: nome, n });
      c.api = {
        pronta,
        // (lote 162) as fichas arquivadas ficam de fora; todas({ arquivo: true }) traz também (a aba Fichas)
        todas: o => { const l = [...c.linhas.values()]; return nome === 'personagens' && !(o && o.arquivo) ? l.filter(x => !(x && x.ficha && typeof x.ficha === 'object' && x.ficha.arquivo)) : l; },
        pegar: id => c.linhas.get(id) || null,
        /* O estado e as skills de um personagem não vão inteiros: vai só o que mudou, contado a partir do que este
           sistema tinha em mãos — a cópia daqui ou, se quem grava trabalhava sobre outra, a que ele passar em
           `base.estado` / `base.skills`. Assim o que outra pessoa mexeu no mesmo personagem nesse meio-tempo (outra
           barra, as moedas, os pontos que o mestre deu) não é desfeito.
           (Quais colunas vão assim é a casca que diz: uma casca mais antiga só junta o estado, e recebe as skills inteiras.)
           opt.cas (documentos): gravar conferindo a versão. Se outra pessoa gravou o mesmo documento nesse meio-tempo,
           a casca junta as duas mudanças em vez de pôr a daqui por cima, e devolve o documento juntado como uma
           mudança que veio de fora (aoMudar). Serve para o que duas pessoas mexem ao mesmo tempo: as cenas. */
        gravar(id, campos, base, opt) {
          const atual = c.linhas.get(id), R = remendo();
          const cols = nome === 'personagens' && atual && campos && R ? (R.colunas || ['estado']).filter(k => campos[k] !== undefined) : [];
          if (cols.length) {
            const resto = Object.assign({}, campos), mudas = {};
            for (const k of cols) { delete resto[k]; const muda = R.diferenca(base && base[k] !== undefined ? base[k] : atual[k], campos[k]); if (muda) mudas[k] = muda; }
            const l = Object.assign({}, atual, resto);
            for (const k in mudas) l[k] = R.aplicar(atual[k], mudas[k]);
            c.linhas.set(id, l);
            if (Object.keys(mudas).length || Object.keys(resto).length) enviar({ t: 'dados.gravar', col: nome, id, campos: resto, mudas, muda: mudas.estado || null, mesa: c.mesa });
            return l;
          }
          const l = Object.assign({}, atual || { id }, campos), base0 = atual; c.linhas.set(id, l);
          const msg = { t: 'dados.gravar', col: nome, id, campos, mesa: c.mesa, cas: !!(opt && opt.cas) };
          /* (lote 66) Conferindo a versão, a base é o documento em que esta mudança se baseou: o que o sistema passar em
             `base` ({ rev, dados }: o que ele tinha aplicado — um sistema que adia o que vem de fora, enquanto alguém
             digita, passa o de antes), senão a cópia daqui. A casca confere contra ela, e não contra a dela, que pode já
             ter a mudança de outra pessoa: assim essa mudança não é desfeita. */
          if (msg.cas && nome === 'documentos') {
            const b = base && Number.isFinite(base.rev) ? base : base0 && Number.isFinite(base0.rev) ? { rev: base0.rev, dados: base0.dados } : null;
            if (b) msg.base = { rev: b.rev, dados: b.dados };
          }
          if (opt && typeof opt.pressa === 'number') msg.pressa = opt.pressa;     // (opt.pressa: sobe quase em seguida — ver dadosGravar, na casca)
          enviar(msg); return l;
        },
        apagar(id) { c.linhas.delete(id); enviar({ t: 'dados.gravar', col: nome, id, campos: { apagado: true }, mesa: c.mesa }); },
        aoMudar(fn) { c.ouvintes.push(fn); },
      };
      return c.api;
    },
  };

  /* ---- imagens da mesa ---- */
  const arquivos = {
    subir(blob) { const n = ++seq; const p = new Promise((ok, falha) => { esperas[n] = { ok, falha }; }); enviar({ t: 'arquivo.subir', n, blob }); return p; },
    apagar(url) { enviar({ t: 'arquivo.apagar', url }); },
  };

  /* (lote 16) O guia da casca: "Mostrar onde fica". O sistema prepara (aoMostrar), e o lugar ganha um contorno por uns
     instantes, depois de rolar até ele. Responde à casca se achou (à vista: existe e aparece na tela). */
  const reduzido = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function destacar(el) {
    try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduzido() ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(); }
    const anel = document.createElement('div');
    anel.className = 'tc-guia-anel';
    anel.setAttribute('aria-hidden', 'true');
    Object.assign(anel.style, { position: 'fixed', zIndex: 2147483000, pointerEvents: 'none', borderRadius: '10px', border: '3px solid #e2b23e', boxShadow: '0 0 0 4px rgba(226,178,62,.28), 0 0 24px rgba(226,178,62,.45)', transition: reduzido() ? 'none' : 'opacity .4s', opacity: '0' });
    const pos = () => { const r = el.getBoundingClientRect(); Object.assign(anel.style, { left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px' }); };
    document.querySelectorAll('.tc-guia-anel').forEach(x => x.remove());
    document.body.append(anel);
    let n = 0;
    const seguir = () => { pos(); if (++n < 40) requestAnimationFrame(seguir); };      // (acompanha a rolagem suave)
    pos(); requestAnimationFrame(() => { anel.style.opacity = '1'; seguir(); });
    setTimeout(() => { anel.style.opacity = '0'; setTimeout(() => anel.remove(), 450); }, 2600);
    if (el.matches('button, a, input, select, textarea, [tabindex]')) { try { el.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }
  }
  function mostrarParaOGuia(m) {
    for (const f of ouvintesMostrar.slice()) { try { f({ sel: m.sel, sub: m.sub || null }); } catch (e) { console.error(e); } }
    setTimeout(() => {
      let el = null;
      try { el = m.sel ? document.querySelector(m.sel) : null; } catch (e) { el = null; }
      const ok = !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
      if (ok) destacar(el);
      enviar({ t: 'guia.res', n: m.n, ok });
    }, 80);
  }
  function receber(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'guia.mostrar') { mostrarParaOGuia(m); return; }
    if ((m.t === 'arquivo.ok' || m.t === 'arquivo.erro') && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      if (m.t === 'arquivo.ok') e.ok(m.url); else e.falha(new Error(m.erro || 'Não deu para enviar a imagem.'));
      return;
    }
    if ((m.t === 'registro.tudo' || m.t === 'registro.erro') && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      if (m.t === 'registro.tudo') e.ok(Array.isArray(m.linhas) ? m.linhas : []); else e.falha(new Error(m.erro || 'Não deu para ler as rolagens da mesa.'));
      return;
    }
    if ((m.t === 'item.ok' || m.t === 'item.erro') && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      if (m.t === 'item.ok') e.ok(m.r || null); else e.falha(new Error(m.erro || 'Não deu para usar o item agora.'));
      return;
    }
    if ((m.t === 'medit.ok' || m.t === 'medit.erro' || m.t === 'cla.ok' || m.t === 'cla.erro' || m.t === 'caixa.ok' || m.t === 'caixa.erro' || m.t === 'dar.ok' || m.t === 'dar.erro' || m.t === 'lugar.ok' || m.t === 'lugar.erro' || m.t === 'itens.ok' || m.t === 'itens.erro' || m.t === 'escudo.ok' || m.t === 'escudo.erro') && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      if (m.t === 'medit.ok' || m.t === 'cla.ok' || m.t === 'caixa.ok' || m.t === 'dar.ok' || m.t === 'lugar.ok' || m.t === 'itens.ok' || m.t === 'escudo.ok') e.ok(m.r == null ? null : m.r); else e.falha(new Error(m.erro || 'Não deu certo agora. Tente de novo.'));
      return;
    }
    if (m.t === 'registro.pedido' && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      if (typeof m.id === 'string' && m.id) e.ok({ id: m.id }); else e.falha(new Error('O pedido não chegou à mesa.'));
      return;
    }
    if (m.t === 'registro.item') {
      if (m.linha && typeof m.linha === 'object') for (const f of ouvintesRegistro.slice()) { try { f(m.linha); } catch (e) { console.error(e); } }
      return;
    }
    if (m.t === 'alvo') {
      if (!m.alvo) return;
      if (!ouvintesIr.length) { alvoGuardado = m.alvo; return; }
      for (const f of ouvintesIr.slice()) { try { f(m.alvo); } catch (e) { console.error(e); } }
      return;
    }
    if (m.t === 'estado') {
      // v: a versão da conversa com a casca (2: ela entende a disputa e a defesa das Cenas e o pedido de defesa;
      //    3: diz o cargo de cada um e o que quem usa mestra, aba por aba; 4: diz a campanha em vista e as campanhas)
      const camps = Array.isArray(m.campanhas) ? m.campanhas.filter(c => c && typeof c.id === 'string').map(c => ({ id: c.id, nome: String(c.nome || ''), encerrada: !!c.encerrada })) : [];
      ponte.estado = { tema: m.tema || null, mesa: m.mesa || null, papel: m.papel || null, cargo: m.cargo || (m.papel || null), jogando: !!m.jogando, mestra: m.mestra && typeof m.mestra === 'object' ? m.mestra : null,
        segredo: !!m.segredo, eu: m.eu || null, membros: m.membros || [],
        campanha: (m.campanha && camps.find(c => c.id === m.campanha.id)) || null, campanhas: camps, temCampanhas: !!m.temCampanhas || camps.length > 0, v: Number(m.v) || 1 };
      avisar(ponte.estado);
      for (const f of ouvintes.slice()) { try { f(ponte.estado); } catch (e) { console.error(e); } }
    } else if (m.t === 'dados.tudo' && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      for (const l of m.linhas || []) e.c.linhas.set(l.id, l);
      e.ok(true);
    } else if (m.t === 'dados.erro' && esperas[m.n]) {
      const e = esperas[m.n]; delete esperas[m.n];
      e.falha(new Error(m.erro || 'Não deu para ler os dados da mesa.'));
    } else if (m.t === 'dado' && cols[m.col]) {
      const c = cols[m.col], l = m.linha;
      if (!l || !l.id) return;
      if (l.apagado) c.linhas.delete(l.id); else c.linhas.set(l.id, l);
      for (const f of c.ouvintes.slice()) { try { f(l); } catch (e) { console.error(e); } }
    }
  }
  window.addEventListener('message', ev => { if (ev.origin === location.origin && ev.source === window.parent && ev.data && ev.data.tinycats) receber(ev.data.tinycats); });
  /* (lote 7, parte 6) Ctrl+K (⌘K no Mac) abre a busca rápida da casca, de dentro de qualquer sistema. Num campo de
     texto do Mac, o Ctrl+K continua sendo o do próprio Mac (apagar até o fim da linha): lá vale só o ⌘K. */
  if (naCasca) {
    const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    const campoDeTexto = el => !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range|color)$/i.test(el.type || '')));
    document.addEventListener('keydown', ev => {
      if (ev.altKey || ev.shiftKey || !(ev.ctrlKey || ev.metaKey) || !((ev.key || '').toLowerCase() === 'k' || ev.code === 'KeyK')) return;
      if (MAC && ev.ctrlKey && !ev.metaKey && campoDeTexto(ev.target)) return;
      ev.preventDefault();
      enviar({ t: 'busca' });
    });
    // (lote 351) F2: a rolagem rápida do mestre, de dentro de qualquer sistema (na fase de captura: o mapa não segura a tecla)
    document.addEventListener('keydown', ev => { if (ev.key === 'F2' && !ev.repeat && !ev.ctrlKey && !ev.altKey && !ev.metaKey) { ev.preventDefault(); enviar({ t: 'rapida' }); } }, true);
  }
  if (canal) canal.onmessage = ev => { if (!naCasca) receber(ev.data); };
  TC.ponte = ponte; TC.dados = dados; TC.arquivos = arquivos;
  enviar({ t: 'ola' });
})();
