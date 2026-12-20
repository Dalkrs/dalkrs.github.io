/* Tiny Cats · Fichas na mesa.
   Com a página aberta dentro do site e uma mesa aberta, as fichas deixam de morar só neste navegador:
     · cada personagem é uma linha da mesa (ficha, skills e estado atual), com dono (jogador) e visibilidade;
     · tabelas base, grupos, situações e tabelas de eventos são documentos da mesa;
     · as missões do grupo são um documento que todos leem (fichas:missoes); o que o mestre guarda só para ele —
       valores de relacionamento escondidos, relacionamentos dos NPCs, missões ainda não reveladas — é outro, que
       só ele recebe (fichas:segredos).
   A calculadora continua trabalhando com o mesmo "estado inteiro" de sempre (a variável S). Este arquivo traduz
   esse estado para as linhas da mesa e de volta, pelo gancho de armazenamento que ela já tinha (window.storage).
   Sem mesa (ou com a página aberta sozinha) nada daqui age: vale o que está salvo no navegador. */
const FichasMesa = (() => {
  'use strict';
  const LOCAL = 'urgm_calc_atributos_v1';            // onde a calculadora guarda as fichas sem mesa
  const DOCS = { cfg: 'fichas:cfg', grupos: 'fichas:grupos', situacoes: 'fichas:situacoes', tabelas: 'fichas:tabelas', missoes: 'fichas:missoes', segredos: 'fichas:segredos' };
  const VIS = { cfg: 'mesa', grupos: 'mesa', situacoes: 'mestre', tabelas: 'mestre', missoes: 'mesa', segredos: 'mestre' };
  const MAPAS = { missoes: true, segredos: true };     // estes dois são mapas ({}); os outros, listas
  const vazioDe = k => (MAPAS[k] ? {} : []);
  // um mapa sem nada dentro (nem em nenhum nível): não vale criar o documento só para guardar isso
  const oco = v => !v || typeof v !== 'object' || Object.keys(v).every(k => v[k] && typeof v[k] === 'object' && oco(v[k]));
  const j = JSON.stringify;
  let st = null, P = null, D = null, ativo = false, renderPendente = false;
  let sombra = { pcs: new Map(), docs: {} };          // o que a mesa já tem, para mandar só o que mudou

  const mestre = () => !!st && st.papel === 'mestre';
  /* As campanhas da mesa (as que quem usa vê) e a que está em vista neste aparelho. Cada ficha é de uma campanha, ou de
     nenhuma ("do mundo": aparece em todas); a campanha vem da linha da mesa e fica em pc._camp. Numa campanha
     encerrada, as fichas são só para consulta — para todos, o mestre também. Sem mesa, ou numa mesa sem campanhas,
     nada disto aparece. */
  const campanhas = () => (ativo && st && Array.isArray(st.campanhas) ? st.campanhas : []);
  const campEmVista = () => (ativo && st && st.campanha ? st.campanha.id : null);
  const encerrada = id => !!id && campanhas().some(c => c.id === id && c.encerrada);
  const nomeDaCampanha = id => { const c = campanhas().find(x => x.id === id); return c ? c.nome : id ? 'Outra campanha' : 'Do mundo'; };
  /* (lote 162) O arquivo: a ficha arquivada (pc.arquivo = { em, camp, junto }) sai da lista e das outras abas e fica só
     para consulta, na seção Arquivo do elenco. Quem arquiva, desarquiva e usa como base é o mestre (sem mesa, quem usa);
     o jogador vê no Arquivo as fichas dele. "junto": foi arquivada com a campanha (ao encerrar), e volta ao reabrir. */
  const arquivada = pc => !!(pc && pc.arquivo && typeof pc.arquivo === 'object');
  /* (lote 164) A cor do final da campanha (o mestre escolhe ao encerrar; documento final:campanhas): o selinho nas fichas
     dela, no Arquivo e no aviso da ficha. */
  const finalDaCampanha = camp => { try { if (!ativo || !D || !camp || !window.TC || !TC.bonus) return null; const l = D.pegar(TC.bonus.DOC_FINAIS); return l && !l.apagado ? TC.bonus.finalDe(l.dados, camp) : null; } catch (e) { return null; } };
  const campDaFicha = pc => (pc && arquivada(pc) && pc.arquivo.camp) || (pc && pc._camp) || null;
  const finalDaFicha = pc => finalDaCampanha(campDaFicha(pc));
  const selinhoFinal = fin => { const c = fin && TC.bonus.corDoFinal(fin.cor, fin.forca); return c ? '<span class="fin-selo" style="--fin:' + c + '" title="Final: ' + TC.bonus.textoFinal(fin) + '" aria-label="Final ' + TC.bonus.textoFinal(fin) + '"></span>' : ''; };
  const podeArquivar = () => !ativo || mestre();
  const verNoArquivo = pc => arquivada(pc) && (!ativo || mestre() || (!!pc && pc._dono === st.eu));
  const podeEditar = pc => !arquivada(pc) && (!ativo || (!encerrada(pc && pc._camp) && (mestre() || (!!pc && pc._dono === st.eu))));
  /* Passar uma ficha (ou um grupo) de uma campanha para outra é organizar as campanhas: só o mestre da mesa. O mestre
     auxiliar, mesmo mestrando as Fichas, trabalha dentro das campanhas que existem. (Uma casca de antes do mestre
     auxiliar não diz o cargo: vale o papel.) */
  const organiza = () => ativo && mestre() && (!st.cargo || st.cargo === 'mestre');
  /* Quem pode ser dono de ficha: os participantes da mesa, menos o mestre. O mestre auxiliar conta — a ficha dele é
     de jogador, esteja ele mestrando ou jogando. (Uma casca de antes do mestre auxiliar não diz o cargo: vale o papel.) */
  const jogadorDaMesa = m => !!m && (m.cargo ? m.cargo !== 'mestre' : m.papel === 'jogador');
  const ehJogador = id => !!id && (st.membros || []).some(m => m.id === id && jogadorDaMesa(m));
  /* Pet (lote 6): a ficha suplementar de um personagem (ficha.petDe: o id dele). Quem controla o dono controla o pet;
     o pet fica na campanha do dono. É como a ficha de um NPC — atributos à mão, barras, habilidades —, sem bolsa e sem
     o que a ficha de jogador liga sozinha (Sanidade, corpo, fadiga, relacionamentos). */
  const ehPet = pc => !!(pc && pc.petDe);
  // ficha de jogador: controlada por alguém da mesa que não é o mestre (o pet de um jogador não conta: é suplementar)
  const deJogador = pc => ativo && !!pc && !ehPet(pc) && ehJogador(pc._dono);

  /* personagem da calculadora ⇄ linha da mesa */
  // A biblioteca de árvores vem da mesa: para quem mestra a aba Árvore, a original; para os outros, o pacote publicado.
  // (O mestre auxiliar pode mestrar as Fichas sem a Árvore: aí a original não chega a ele, e vale o pacote.)
  const mestraArvore = () => { const T = window.TC && window.TC.ponte; return T && typeof T.mestra === 'function' ? T.mestra('arvore') : mestre(); };
  const bibDaMesa = () => { const d = D.pegar(mestraArvore() ? 'arvore:biblioteca' : 'arvore:pacote'), b = d && d.dados; return b && Array.isArray(b.arvores) ? b : null; };

  function daLinha(l, antigo, manter) {
    // personagem criado em outra aba (na Árvore) ainda não tem ficha: nasce com a ficha padrão
    // (a de jogador, já em distribuição livre, com os pontos por distribuir)
    const semFicha = !(l.ficha && Object.keys(l.ficha).length);
    /* …mas uma linha que chega sem a ficha nunca apaga a ficha que esta tela já tem (manter): fica a daqui. Sem isso,
       a ficha aberta apareceria em branco, e a primeira coisa digitada nela iria por cima da de verdade. */
    const daqui = semFicha && manter && antigo ? partes(antigo).ficha : null, tem = !!daqui && Object.keys(daqui).length > 3;
    const pc = !semFicha ? Object.assign({}, l.ficha) : tem ? daqui : personagemPadrao(l.nome);
    if (semFicha && !tem && ehJogador(l.dono_id)) FichasExtras.tornarLivre(pc, true);
    pc.id = l.id;
    pc.nome = l.nome || pc.nome || 'Sem nome';
    pc.skills = l.skills && Array.isArray(l.skills.arvores) ? l.skills : { arvores: [], pontos: {}, alocados: {} };
    pc.estado = l.estado && typeof l.estado === 'object' && !Array.isArray(l.estado) ? l.estado : {};
    pc._dono = l.dono_id || null;
    pc._vis = l.vis === 'mesa' ? 'mesa' : 'mestre';
    pc._camp = l.campanha || null;
    // (lote 184) os prêmios das conquistas do jogador (pontos de árvore e títulos): o banco calcula; a ficha só lê
    pc._conq = l.conq && typeof l.conq === 'object' && !Array.isArray(l.conq) ? l.conq : {};
    pc.ultRol = antigo ? antigo.ultRol || null : null;     // a última rolagem mostrada na ficha é só desta tela
    if (pc.estaqueOculto && mestre()) pc.estaque = estaqueGuardado(pc.id, manter ? antigo : null);
    return pc;
  }
  /* (lote 15) O Estaque escondido do jogador (ficha.estaqueOculto): o texto não vai na ficha — que o jogador recebe —,
     mas com o mestre, no documento dos segredos (fichas:segredos, em est: { id: { a, b } }). A ficha leva o campo vazio.
     Na tela do mestre, o Estaque volta para a ficha: o que esta tela já tem (uma mudança que chegou da mesa não apaga o
     que está aqui) ou, ao abrir, o que está guardado. */
  const estaqueVazio = () => ({ a: '', b: '' });
  const comTexto = e => !!e && typeof e === 'object' && (!!e.a || !!e.b);
  function estaqueGuardado(id, daTela) {
    if (daTela && comTexto(daTela.estaque)) return { a: String(daTela.estaque.a || ''), b: String(daTela.estaque.b || '') };
    const sg = doc('segredos'), e = sg && sg.est && sg.est[id];
    return comTexto(e) ? { a: String(e.a || ''), b: String(e.b || '') } : estaqueVazio();
  }
  // os Estaques escondidos, para o documento dos segredos (só na tela do mestre): o que está nas fichas desta tela
  function acertarEstaques(s) {
    const seg = s.segredos && typeof s.segredos === 'object' && !Array.isArray(s.segredos) ? s.segredos : (s.segredos = {}), est = {};
    for (const pc of s.personagens) if (pc && pc.estaqueOculto && comTexto(pc.estaque)) est[pc.id] = { a: String(pc.estaque.a || ''), b: String(pc.estaque.b || '') };
    if (Object.keys(est).length) seg.est = est; else delete seg.est;
    if (S && S !== s) { if (!S.segredos || typeof S.segredos !== 'object' || Array.isArray(S.segredos)) S.segredos = {}; if (seg.est) S.segredos.est = JSON.parse(j(seg.est)); else delete S.segredos.est; }
  }
  function partes(pc) {
    const ficha = Object.assign({}, pc);
    for (const k of ['id', 'skills', 'estado', '_dono', '_vis', '_camp', '_conq', 'ultRol']) delete ficha[k];
    // (lote 40) a corrupção e a tropa de uma ficha de fora da mesa não vão para a linha do personagem (que outros podem
    // ver): numa mesa, elas moram nos documentos delas, que só o dono e quem mestra recebem
    delete ficha.corr; delete ficha.tropas;
    if (ficha.estaqueOculto) ficha.estaque = estaqueVazio();          // (lote 15) o texto fica com o mestre
    return { nome: String(pc.nome || '').slice(0, 120), ficha, skills: pc.skills || {}, estado: pc.estado || {}, dono_id: pc._dono || null, vis: pc._vis === 'mesa' ? 'mesa' : 'mestre', campanha: pc._camp || null, conq: pc._conq || {} };
  }
  const retrato = (p, ordem) => ({ nome: p.nome, ficha: j(p.ficha), skills: j(p.skills), estado: j(p.estado), dono: p.dono_id, vis: p.vis, camp: p.campanha || null, ordem, arq: !!(p.ficha && p.ficha.arquivo), cq: j(p.conq || {}) });
  const lerLocal = chave => { try { const v = JSON.parse(localStorage.getItem(chave) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  /* Os documentos "um por campanha": a ordem dos grupos e as missões do grupo de cada campanha ficam em
     fichas:grupos@<campanha> e fichas:missoes@<campanha> (os sem "@" são os do mundo). */
  const POR_CAMPANHA = ['grupos', 'missoes'];
  const doc = (k, camp) => { const d = D.pegar(DOCS[k] + (camp ? '@' + camp : '')); return d && d.dados && 'v' in d.dados ? d.dados.v : undefined; };
  const noEstado = k => (k === 'grupos' ? 'gruposCamp' : 'missoesCamp');      // onde ficam, no estado da calculadora: { campanha: valor }

  /* Monta o estado inteiro a partir da mesa (mais o que é só desta tela, guardado neste navegador). */
  function montar() {
    const tela = lerLocal(KEY) || {};
    const velhos = new Map((tela.personagens || []).map(p => [p.id, p]));
    const linhas = P.todas({ arquivo: true }).sort((a, b) => (a.ordem - b.ordem) || (a.id < b.id ? -1 : 1));
    const s = {
      v: 1,
      cfg: doc('cfg') || estadoPadrao().cfg,
      personagens: linhas.map(l => daLinha(l, velhos.get(l.id))),
      grupos: doc('grupos') || [],
      situacoes: doc('situacoes') || [],
      tabelas: doc('tabelas') || [],
      missoes: doc('missoes') || {},
      gruposCamp: {}, missoesCamp: {},                         // os de cada campanha: { campanha: valor }
      segredos: (mestre() && doc('segredos')) || {},
      log: Array.isArray(tela.log) ? tela.log : [],
      bib: bibDaMesa() || tela.bib || null,
      sel: tela.sel || null, selSit: tela.selSit || null, aba: tela.aba || 'fichas',
      alvos: tela.alvos, ultimoAlvo: tela.ultimoAlvo,          // memória dos alvos de disputa: é desta tela
      abaFicha: tela.abaFicha, abaAtr: tela.abaAtr, abaBolsa: tela.abaBolsa, skillsUI: tela.skillsUI, fechados: tela.fechados, abertos: tela.abertos, abaElenco: tela.abaElenco, petsMin: tela.petsMin, filtroTags: tela.filtroTags, ultimaExpr: tela.ultimaExpr,
    };
    sombra = { pcs: new Map(), docs: {} };
    linhas.forEach(l => sombra.pcs.set(l.id, retrato({ nome: l.nome || '', ficha: l.ficha || {}, skills: l.skills || {}, estado: l.estado || {}, dono_id: l.dono_id || null, vis: l.vis || 'mestre', campanha: l.campanha || null, conq: l.conq || {} }, l.ordem)));
    // o retrato guarda a ficha como a calculadora a escreveria: assim a primeira gravação não reenvia tudo à toa
    s.personagens.forEach((pc, i) => { const p = partes(pc), r = sombra.pcs.get(pc.id); r.ficha = j(p.ficha); r.skills = j(p.skills); r.estado = j(p.estado); r.nome = p.nome; if (mestre()) r.ordem = linhas[i].ordem; });
    for (const k in DOCS) { const v = doc(k); sombra.docs[k] = v === undefined ? undefined : j(v); }
    for (const c of campanhas()) for (const k of POR_CAMPANHA) {
      const v = doc(k, c.id);
      sombra.docs[k + '@' + c.id] = v === undefined ? undefined : j(v);
      if (v !== undefined) s[noEstado(k)][c.id] = v;
    }
    sombra.bib = bibDaMesa() ? j(bibDaMesa()) : null;
    return s;
  }

  /* A ficha que acabou de nascer nesta tela: de quem é e de que campanha. O jogador só cria personagem dele. A ficha
     nova nasce na campanha em vista (a cópia de uma ficha, na da original). Numa campanha encerrada não nasce ficha:
     a cópia de uma ficha de lá vai para a campanha em vista — ou para o mundo, se essa é a encerrada.
     Vale já para o personagem que está na tela (quem cria chama; e a gravação confere): a ficha aparece logo no
     bloco certo da lista, e o que se fizer com ela em seguida — mudar de grupo, desfazer — parte do lugar certo. */
  function nascer(pc) {
    if (!ativo || !pc || sombra.pcs.has(pc.id)) return pc;
    if (!mestre()) pc._dono = st.eu;
    if (pc._camp === undefined || encerrada(pc._camp) || (!mestre() && pc._camp && !campanhas().some(c => c.id === pc._camp))) pc._camp = encerrada(campEmVista()) ? null : campEmVista();
    return pc;
  }

  /* Compara o estado inteiro com o que a mesa já tem e manda só as diferenças. */
  function gravar(s) {
    if (!ativo || !s || !Array.isArray(s.personagens)) return;
    const vistos = new Set();
    // (`s` costuma ser uma cópia do estado: o que se decide aqui para a ficha nova fica valendo também na da tela)
    const naTela = s !== S && S && Array.isArray(S.personagens) ? new Map(S.personagens.map(p => [p.id, p])) : null;
    // os pets vão com o dono: quem controla o dono controla o pet (o mestre muda o dono), e o pet fica na campanha dele
    const porId = new Map(s.personagens.map(p => [p.id, p]));
    for (const pet of s.personagens) {
      const dono = ehPet(pet) ? porId.get(pet.petDe) : null;
      if (!dono || ehPet(dono)) continue;
      const t = naTela && naTela.get(pet.id), acertar = (k, v) => { pet[k] = v; if (t) t[k] = v; };
      if (mestre() && (pet._dono || null) !== (dono._dono || null)) acertar('_dono', dono._dono || null);
      if (organiza() && (pet._camp || null) !== (dono._camp || null) && !encerrada(dono._camp)) acertar('_camp', dono._camp || null);
    }
    s.personagens.forEach((pc, i) => {
      vistos.add(pc.id);
      const ant = sombra.pcs.get(pc.id), novo = !ant;
      if (novo) { nascer(pc); const t = naTela && naTela.get(pc.id); if (t) { if (pc._dono !== undefined) t._dono = pc._dono; t._camp = pc._camp; } }
      if (!novo && !mestre() && ant.dono !== st.eu) return;          // ficha de outra pessoa: só consulta
      /* (lote 162) Arquivar e desarquivar (só o mestre) mudam só a marca na ficha — também numa campanha encerrada. Fora
         disso, a ficha arquivada não muda (nem a ordem). */
      if (!novo && ant.arq !== arquivada(pc)) {
        if (!mestre()) { pc.arquivo = undefined; return; }
        const fa = JSON.parse(ant.ficha); if (arquivada(pc)) fa.arquivo = JSON.parse(j(pc.arquivo)); else delete fa.arquivo;
        P.gravar(pc.id, { ficha: fa }, { ficha: JSON.parse(ant.ficha) });
        sombra.pcs.set(pc.id, Object.assign({}, ant, { ficha: j(fa), arq: arquivada(pc) }));
        return;
      }
      if (!novo && ant.arq) return;                                  // ficha arquivada: só consulta
      if (!novo && encerrada(ant.camp)) return;                      // ficha de campanha encerrada: só consulta (nem a ordem dela muda)
      if (!novo && (!organiza() || encerrada(pc._camp))) pc._camp = ant.camp;      // (só o mestre da mesa muda a campanha de uma ficha, e nunca para uma encerrada)
      const p = partes(pc), campos = {}, r = retrato(p, mestre() ? i : (ant ? ant.ordem : i));
      if (novo || ant.nome !== r.nome) campos.nome = p.nome;
      if (novo || ant.ficha !== r.ficha) campos.ficha = p.ficha;
      if (novo || ant.skills !== r.skills) campos.skills = p.skills;
      if (novo || ant.estado !== r.estado) campos.estado = p.estado;
      if (novo || (mestre() && ant.dono !== r.dono)) campos.dono_id = p.dono_id;
      if (novo || (mestre() && ant.vis !== r.vis)) campos.vis = p.vis;
      if (novo ? !!p.campanha : ant.camp !== r.camp) campos.campanha = p.campanha;      // (numa mesa sem campanhas, nem vai)
      if (novo || (mestre() && ant.ordem !== i)) campos.ordem = i;
      /* O estado e as skills vão como "o que mudou desde o que esta tela tinha" (a sombra): se outra pessoa mexeu em
         outra barra deste personagem nesse meio-tempo — ou o mestre deu pontos enquanto o jogador gastava os dele —,
         as duas mudanças ficam valendo. */
      const base = {};
      if (!novo && campos.estado !== undefined) base.estado = JSON.parse(ant.estado);
      if (!novo && campos.skills !== undefined) base.skills = JSON.parse(ant.skills);
      if (!novo && campos.ficha !== undefined) base.ficha = JSON.parse(ant.ficha);       // (lote 66: a ficha também, quando a casca a junta)
      if (Object.keys(campos).length) P.gravar(pc.id, campos, novo ? undefined : base);
      sombra.pcs.set(pc.id, r);
    });
    if (mestre()) {
      acertarEstaques(s);
      for (const id of [...sombra.pcs.keys()]) if (!vistos.has(id)) { P.apagar(id); sombra.pcs.delete(id); }
      for (const k in DOCS) {
        const v = k === 'cfg' ? s.cfg : (s[k] || vazioDe(k)), jv = j(v);
        if (MAPAS[k] && sombra.docs[k] === undefined && oco(v)) continue;      // (ainda não existe e não há o que guardar)
        if (sombra.docs[k] !== jv) { D.gravar(DOCS[k], { dados: { v }, vis: VIS[k] }); sombra.docs[k] = jv; }
      }
      // a ordem dos grupos e as missões do grupo de cada campanha (as de uma campanha encerrada não mudam)
      for (const c of campanhas()) {
        if (encerrada(c.id)) continue;
        for (const k of POR_CAMPANHA) {
          const ks = k + '@' + c.id, v = (s[noEstado(k)] || {})[c.id] || vazioDe(k), jv = j(v);
          if (sombra.docs[ks] === undefined && (MAPAS[k] ? oco(v) : !v.length)) continue;
          if (sombra.docs[ks] !== jv) { D.gravar(DOCS[k] + '@' + c.id, { dados: { v }, vis: VIS[k] }); sombra.docs[ks] = jv; }
        }
      }
    }
  }

  /* Uma mudança que veio da mesa (outra pessoa, outra aba, outro aparelho). */
  function remoto(tipo, l0) {
    if (!ativo) return;
    gravar(S);                                   // primeiro sobe o que acabou de ser digitado aqui
    if (tipo === 'pc') {
      const l = l0.apagado ? l0 : (P.pegar(l0.id) || l0);
      const i = S.personagens.findIndex(p => p.id === l.id);
      if (l.apagado) {
        if (i < 0) return;
        S.personagens.splice(i, 1); sombra.pcs.delete(l.id);
        if (S.sel === l.id) S.sel = S.personagens[0] ? S.personagens[0].id : null;
      } else {
        const pc = daLinha(l, i >= 0 ? S.personagens[i] : null, true), p = partes(pc);
        const r = retrato(p, l.ordem), ant = sombra.pcs.get(l.id);
        if (ant && i >= 0 && ant.nome === r.nome && ant.ficha === r.ficha && ant.skills === r.skills && ant.estado === r.estado && ant.dono === r.dono && ant.vis === r.vis && ant.camp === r.camp && ant.ordem === r.ordem && ant.cq === r.cq) return;   // eco do que já está aqui
        /* O personagem que já está na tela é atualizado no lugar (o mesmo objeto): quem está digitando na ficha dele
           continua digitando no personagem de verdade, e o que digitar depois deste aviso não se perde. */
        if (i >= 0) { const alvo = S.personagens[i]; for (const k of Object.keys(alvo)) delete alvo[k]; Object.assign(alvo, pc); }
        else S.personagens.push(pc);
        sombra.pcs.set(l.id, r);
        if (mestre() && (!ant || ant.ordem !== l.ordem)) {
          const ord = id => { const x = sombra.pcs.get(id); return x ? x.ordem : 1e9; };
          S.personagens.sort((a, b) => ord(a.id) - ord(b.id));
        }
        if (!S.sel) S.sel = pc.id;
        if (garantirRelacoes()) save();           // entrou ou mudou de nome um personagem de jogador
      }
    } else {
      if (l0.id === 'arvore:biblioteca' || l0.id === 'arvore:pacote') {       // as árvores mudaram na aba Árvore
        const b = bibDaMesa();
        if (!b || j(b) === sombra.bib) return;
        sombra.bib = j(b); S.bib = JSON.parse(sombra.bib);
        migrar(); guardarTela(); redesenhar();
        return;
      }
      // a ordem dos grupos ou as missões do grupo de uma campanha (fichas:grupos@<campanha>, fichas:missoes@<campanha>)
      const pc = /^fichas:(grupos|missoes)@(.+)$/.exec(l0.id || '');
      if (pc) {
        const kc = pc[1], c = pc[2], ks = kc + '@' + c, v = l0.apagado || !l0.dados ? undefined : l0.dados.v, jv = v === undefined ? undefined : j(v);
        if (sombra.docs[ks] === jv) return;
        sombra.docs[ks] = jv;
        const onde = S[noEstado(kc)] && typeof S[noEstado(kc)] === 'object' ? S[noEstado(kc)] : (S[noEstado(kc)] = {});
        if (v === undefined) delete onde[c]; else onde[c] = v;
        guardarTela(); redesenhar();
        return;
      }
      // (lote 37) a corrupção de um personagem (fichas:corr:<id>): só chega ao dono dele e a quem mestra
      if (/^fichas:corr:/.test(l0.id || '')) {
        const jv = l0.apagado || !l0.dados ? undefined : j(l0.dados);
        if ((sombra.corr || (sombra.corr = {}))[l0.id] === jv) return;
        sombra.corr[l0.id] = jv;
        redesenhar();
        return;
      }
      // (lote 40) a tropa de um personagem (fichas:tropas:<id>): só chega ao dono dele e a quem mestra
      if (/^fichas:tropas:/.test(l0.id || '')) {
        const jv = l0.apagado || !l0.dados ? undefined : j(l0.dados);
        if ((sombra.tropas || (sombra.tropas = {}))[l0.id] === jv) return;
        sombra.tropas[l0.id] = jv;
        redesenhar();
        return;
      }
      // (lote 16) a caixinha dos grupos (do mundo ou de uma campanha): quem escreve é o banco; aqui, só se mostra
      if (/^fichas:caixa(@|$)/.test(l0.id || '')) {
        const jv = l0.apagado || !l0.dados ? undefined : j(l0.dados);
        if ((sombra.caixas || (sombra.caixas = {}))[l0.id] === jv) return;
        sombra.caixas[l0.id] = jv;
        redesenhar();
        return;
      }
      // (lote 175) um mapa do Mapa-múndi mudou (o dia pode ter passado): os vícios sobem pelos dias (só quem mestra grava)
      if (/^mundo:mapa:/.test(l0.id || '')) { if (mestre() && typeof FichasVic !== 'undefined') setTimeout(() => FichasVic.avancarTudo(), 0); return; }
      const k = Object.keys(DOCS).find(x => DOCS[x] === l0.id);
      if (!k) return;
      const v = l0.apagado || !l0.dados ? undefined : l0.dados.v, jv = v === undefined ? undefined : j(v);
      if (sombra.docs[k] === jv) return;
      sombra.docs[k] = jv;
      if (k === 'segredos' && !mestre()) return;                  // (só o mestre recebe; por garantia)
      if (k === 'cfg') S.cfg = v || estadoPadrao().cfg; else S[k] = v || vazioDe(k);
      // (lote 15) os Estaques escondidos, mudados na outra tela do mestre
      if (k === 'segredos') for (const pc of S.personagens) if (pc.estaqueOculto) { const e = v && v.est && v.est[pc.id]; pc.estaque = comTexto(e) ? { a: String(e.a || ''), b: String(e.b || '') } : estaqueVazio(); }
    }
    guardarTela();
    redesenhar();
  }
  /* Não tira o campo de quem está digitando: o redesenho espera a pessoa sair do campo.
     "Digitando" é ter o cursor num campo em que algo foi escrito desde que ele foi desenhado, ou numa lista que a
     pessoa acabou de abrir. Com o cursor só parado num campo (nada escrito ali desde o último desenho), a ficha é
     redesenhada e o cursor volta para o mesmo campo — senão quem deixa o cursor num campo deixaria de ver o que os
     outros fazem até clicar fora. */
  let listaAberta = null;                    // a lista (select) em que a pessoa clicou ou teclou, e ainda não escolheu nem saiu
  /* O gesto em andamento. Um clique começa quando o botão desce e só termina quando ele sobe; trocar o desenho nesse
     meio faz o clique cair num botão que já não existe — ele "não pega", e a pessoa precisa clicar de novo. Então
     quem redesenha (por uma mudança que veio da mesa, ou por uma que a própria pessoa fez ao sair de um campo) espera
     o gesto acabar. `apertado` guarda quando o botão desceu (0 = solto); um aperto de mais de alguns segundos não é
     um clique, e deixa de valer — assim um "soltar" que nunca chegou não segura o desenho para sempre. */
  let apertado = 0, tGesto = 0, ultimoTab = 0;
  const filaGesto = [];
  const noGesto = () => !!apertado && Date.now() - apertado < 4000;
  function fimDoGesto() {
    clearTimeout(tGesto); tGesto = 0; apertado = 0;
    filaGesto.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
  }
  function soltou() {                        // (o que esperava roda logo depois do clique, que vem atrás do "soltar")
    apertado = 0;
    if (filaGesto.length) { clearTimeout(tGesto); tGesto = setTimeout(fimDoGesto, 0); }
  }
  // devolve true se há um gesto em andamento — e então `fn` fica para logo depois dele
  function depoisDoGesto(fn) {
    if (!noGesto()) return false;
    if (!filaGesto.includes(fn)) filaGesto.push(fn);
    if (!tGesto) tGesto = setTimeout(fimDoGesto, 1500);
    return true;
  }
  document.addEventListener('pointerdown', e => { apertado = Date.now(); listaAberta = e.target && e.target.closest ? e.target.closest('select') : null; }, true);
  for (const ev of ['pointerup', 'pointercancel', 'contextmenu', 'dragstart']) document.addEventListener(ev, soltou, true);
  window.addEventListener('blur', soltou);
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab') ultimoTab = Date.now();
    if (!e.repeat && !/^(Shift|Control|Alt|Meta)$/.test(e.key)) soltou();
    if (e.target && e.target.tagName === 'SELECT' && !/^(Tab|Shift|Control|Alt|Meta|Escape)$/.test(e.key)) listaAberta = e.target;
  }, true);
  document.addEventListener('change', e => {
    if (e.target === listaAberta) listaAberta = null;
    if (e.target && e.target.tagName === 'SELECT') soltou();       // (a lista aberta pode ter ficado com o "soltar" do clique que a abriu)
  }, true);
  document.addEventListener('focusout', e => { if (e.target === listaAberta) listaAberta = null; }, true);
  const listaEmUso = () => (listaAberta && listaAberta.isConnected && document.activeElement === listaAberta ? listaAberta : null);
  const emCampo = () => { const a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'button' && a.closest('#ficha, #mesa, #eventos') ? a : null; };
  const mexido = a => (a.tagName === 'SELECT' ? a === listaAberta || Array.from(a.options).some(o => o.selected !== o.defaultSelected) : a.value !== a.defaultValue);
  /* Por onde reencontrar um campo (ou botão) depois de redesenhar: o id dele, ou os data-… que ele tem. Devolve uma
     função que acha o equivalente no desenho novo, ou null se não há por onde. */
  function ancorar(a) {
    const onde = a && a.closest ? a.closest('#ficha, #mesa, #eventos') : null;
    if (!onde || typeof CSS === 'undefined' || !CSS.escape) return null;
    const base = '#' + onde.id + ' ';
    if (a.id) { const s = base + '#' + CSS.escape(a.id); return () => document.querySelector(s); }
    const ds = Array.from(a.attributes).filter(at => at.name.indexOf('data-') === 0);
    if (!ds.length) return null;
    const par = at => '[' + at.name + '="' + CSS.escape(at.value) + '"]', tag = a.tagName.toLowerCase();
    const todos = base + tag + ds.map(par).join(''), um = base + tag + par(ds[0]);
    const i = Array.prototype.indexOf.call(document.querySelectorAll(todos), a);       // (se houver mais de um igual: o mesmo da fila)
    return () => { const l = document.querySelectorAll(todos); return l[i] || l[0] || document.querySelector(um); };
  }
  /* Desenha e devolve o cursor ao lugar em que ele estava: o mesmo campo, com a mesma seleção. Num campo de número o
     navegador não diz onde o cursor está; ali, o conteúdo volta selecionado se estava (é como o Tab deixa), e senão o
     cursor vai para o fim — nunca para o começo, onde o próximo dígito entraria na frente do número. */
  function comCursor(fn) {
    const a = document.activeElement, achar = a && a !== document.body ? ancorar(a) : null;
    let ini = null, fim = null, tudo = false;
    if (achar && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) {
      try { ini = a.selectionStart; fim = a.selectionEnd; } catch (e) { /* campo sem cursor de texto */ }
      if (ini == null) { try { tudo = Date.now() - ultimoTab < 400 || String(window.getSelection()).length > 0; } catch (e) { /* fica no fim */ } }
    }
    fn();
    const n = achar ? achar() : null;
    if (!n || n.disabled || n === document.activeElement) return;
    n.focus({ preventScroll: true });
    if (n.tagName !== 'INPUT' && n.tagName !== 'TEXTAREA') return;
    if (ini != null) { try { n.setSelectionRange(ini, fim); } catch (e) { /* campo de outro tipo */ } }
    else if (n.type === 'number') { try { if (tudo) n.select(); else { const v = n.value; n.value = ''; n.value = v; } } catch (e) { /* fica como o navegador deixar */ } }
  }
  const digitando = () => { const a = emCampo(); return !!a && (mexido(a) || !ancorar(a)); };
  function redesenhar() {
    if (depoisDoGesto(redesenhar)) return;   // no meio de um clique: logo depois dele
    if (digitando()) {                       // a ficha espera; o elenco, que fica ao lado, já pode se atualizar
      renderPendente = true;
      try { renderLista(); } catch (e) { /* ainda abrindo */ }
      try { pintarAoVivo(); } catch (e) { /* ainda abrindo */ }      // (e o que dá para atualizar no lugar, onde a pessoa não está)
      return;
    }
    renderPendente = false;
    comCursor(render);                       // o cursor parado num campo volta para o mesmo campo, no mesmo ponto
  }
  document.addEventListener('focusout', () => { if (renderPendente) setTimeout(() => { if (renderPendente && !digitando()) redesenhar(); }, 60); });
  function guardarTela() { try { localStorage.setItem(KEY, j(S)); } catch (e) { /* sem espaço: a mesa continua valendo */ } }

  /* Chamado pela calculadora antes de ler os dados. Devolve true se as fichas vêm da mesa. */
  async function preparar() {
    if (!window.TC || !TC.ponte) return false;
    st = await TC.ponte.pronta;
    if (!TC.dados.disponivel()) return false;
    P = TC.dados.col('personagens'); D = TC.dados.col('documentos');
    await Promise.all([P.pronta, D.pronta]);
    ativo = true;
    KEY = 'tinycats:fichas:' + st.mesa.id;       // cópia desta mesa neste navegador (estado de tela e reserva)
    window.storage = { get: async () => ({ value: j(montar()) }), set: async (k, texto) => { gravar(JSON.parse(texto)); } };
    P.aoMudar(l => remoto('pc', l));
    D.aoMudar(l => remoto('doc', l));
    const membrosMudaram = () => { try { if (digitando()) { renderPendente = true; pintarDono(); renderLista(); } else redesenhar(); } catch (x) { /* ainda abrindo */ } };
    // (os participantes, quem participa de cada campanha e os nomes das campanhas: a tela acompanha)
    const doEstado = e => j([e && e.membros, e && e.campanhas]);
    TC.ponte.aoMudar(e => {
      const antes = doEstado(st); st = e;
      if (antes === doEstado(e)) return;
      if (!depoisDoGesto(membrosMudaram)) membrosMudaram();
    });
    document.documentElement.classList.add('na-mesa', mestre() ? 'papel-mestre' : 'papel-jogador');
    return true;
  }
  function falhou(e) {
    document.body.insertAdjacentHTML('afterbegin', '<div class="mesa-falha" role="alert"><strong>Não deu para abrir as fichas da mesa.</strong> <span></span> <button type="button">Tentar de novo</button></div>');
    const box = document.querySelector('.mesa-falha');
    box.querySelector('span').textContent = (e && e.message) || '';
    box.querySelector('button').onclick = () => location.reload();
  }

  /* Depois que a calculadora abriu: avisos e limites de quem não é o mestre. */
  function depoisDeAbrir() {
    if (!ativo) return;
    const alvo = document.getElementById('ficha');
    if (alvo) new MutationObserver(limitar).observe(alvo, { childList: true });
    limitar();
    oferecerLocal();
    if (mestre()) {
      // fichas de jogador não seguem a tabela de tiers: as que ainda seguiam passam para a distribuição livre,
      // com os valores que tinham (nada muda de número; daqui em diante é o jogador quem distribui)
      const viradas = S.personagens.filter(pc => deJogador(pc) && pc.modoAtr === undefined && !encerrada(pc._camp));
      viradas.forEach(pc => FichasExtras.tornarLivre(pc, false));
      const rel = garantirRelacoes();
      if (viradas.length || rel) { save(); render(); }
      if (viradas.length) toast(viradas.length === 1 ? 'A ficha de ' + viradas[0].nome + ' passou para a distribuição livre de atributos (os valores foram mantidos).' : viradas.length + ' fichas de jogador passaram para a distribuição livre de atributos (os valores foram mantidos).');
    }
  }
  /* O que o mestre guarda de um personagem fora da ficha (valores de relacionamento escondidos, relacionamentos de
     um NPC). Para quem não é o mestre, null: ele só mexe no que está na ficha. */
  const R = () => (window.TC && TC.rules && TC.rules.mexerRelacao ? TC.rules : null);
  const ehNpc = pc => !pc._dono;
  const segDe = pc => (ativo && mestre() ? ((S.segredos && S.segredos.rel && S.segredos.rel[pc.id]) || {}) : null);
  function porSeg(pc, seg) {
    if (!ativo || !mestre()) return;
    const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
    const rel = s.rel && typeof s.rel === 'object' ? s.rel : (s.rel = {});
    if (seg && Object.keys(seg).length) rel[pc.id] = seg; else delete rel[pc.id];
  }
  /* (lote 126) A reputação com as facções (TC.reputacao): os valores escondidos do jogador ficam com o mestre, em
     fichas:segredos, rep[personagem]. Para quem não é o mestre (ou fora da mesa), null. */
  const repSegDe = pc => (ativo && mestre() ? ((S.segredos && S.segredos.rep && S.segredos.rep[pc.id]) || {}) : null);
  function porRepSeg(pc, seg) {
    if (!ativo || !mestre()) return;
    const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
    const rep = s.rep && typeof s.rep === 'object' ? s.rep : (s.rep = {});
    if (seg && Object.keys(seg).length) rep[pc.id] = seg; else delete rep[pc.id];
    if (!Object.keys(rep).length) delete s.rep;
  }
  /* (lote 131) As aptidões (TC.aptidoes): a lista inteira (com a barra, o texto de cada nível e as secretas) fica com o
     mestre, em fichas:segredos, apt[personagem]; a ficha leva só o que o jogador vê. Para quem não é o mestre (ou fora
     da mesa), null. */
  const aptSegDe = pc => (ativo && mestre() ? ((S.segredos && S.segredos.apt && S.segredos.apt[pc.id]) || null) : null);
  function porAptSeg(pc, lista) {
    if (!ativo || !mestre()) return;
    const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
    const apt = s.apt && typeof s.apt === 'object' && !Array.isArray(s.apt) ? s.apt : (s.apt = {});
    if (Array.isArray(lista) && lista.length) apt[pc.id] = lista; else delete apt[pc.id];
    if (!Object.keys(apt).length) delete s.apt;
  }
  /* (lote 175) O mesmo, para qualquer lista por personagem em fichas:segredos: 'apt' (as aptidões), 'desv' (as
     desvantagens), 'vic' (os vícios). */
  const LISTAS_SEG = ['apt', 'desv', 'vic', 'unq'];      // (lote 373) unq: os Únicos (só do mestre)
  const listaSegDe = (pc, k) => (ativo && mestre() && LISTAS_SEG.includes(k) ? ((S.segredos && S.segredos[k] && S.segredos[k][pc.id]) || null) : null);
  function porListaSeg(pc, k, lista) {
    if (!ativo || !mestre() || !LISTAS_SEG.includes(k)) return;
    const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
    const o = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? s[k] : (s[k] = {});
    if (Array.isArray(lista) && lista.length) o[pc.id] = lista; else delete o[pc.id];
    if (!Object.keys(o).length) delete s[k];
  }
  /* As facções dos mapas do Mapa-múndi: quem mestra, as dos mapas (com as escondidas); quem joga, as que o mapa mostra a
     ele. [{ id, nome, cor, oculta }], uma vez cada, em ordem de nome. Fora de uma mesa: as dos mapas deste navegador. */
  function faccoesDaMesa() {
    const out = [], pega = (fs, comOcultas) => {
      for (const f of Array.isArray(fs) ? fs : []) {
        if (!f || typeof f !== 'object' || typeof f.id !== 'string' || !/^[A-Za-z0-9_:.-]{1,60}$/.test(f.id) || out.some(x => x.id === f.id)) continue;
        if (f.oculta && !comOcultas) continue;
        out.push({ id: f.id, nome: String(f.nome || '').trim().slice(0, 60) || 'Facção', cor: /^#[0-9a-fA-F]{6}$/.test(f.cor || '') ? f.cor.toLowerCase() : null, oculta: !!f.oculta });
      }
    };
    if (ativo && D) {
      const pre = mestre() ? 'mundo:mapa:' : 'mundo:pub:';
      for (const l of D.todas()) if (l && typeof l.id === 'string' && l.id.startsWith(pre) && !l.apagado && l.dados) pega(l.dados.faccoes, mestre());
    } else {
      const m = lerLocal('tinycats:mundo:v1');
      if (m && m.mapas && typeof m.mapas === 'object') for (const k of Object.keys(m.mapas)) pega(m.mapas[k] && m.mapas[k].faccoes, true);
    }
    return out.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  // uma mudança nos relacionamentos do personagem (ver TC.rules.mexerRelacao); devolve true se algo mudou
  function mexerRel(pc, op) {
    const regras = R(); if (!regras) return false;
    const seg = segDe(pc), r = regras.mexerRelacao(pc.estado || {}, seg, Object.assign({ npc: ehNpc(pc) }, op));
    if (!r.mudou) return false;
    pc.estado = r.estado;
    if (seg) porSeg(pc, r.seg);
    return true;
  }
  // as linhas que quem está olhando pode ver, cada uma com o `modo` (aberta, valor escondido, só do mestre)
  function relsDe(pc) {
    const regras = R(); if (!regras) return [];
    const seg = segDe(pc);
    return seg ? regras.relacoesDoMestre(pc.estado, seg, ehNpc(pc)) : regras.relacoes(pc.estado).map(e => Object.assign(e, { modo: e.oc ? 'valor' : 'aberta' }));
  }
  /* Cada personagem de jogador tem a própria barra de Relacionamento para cada outro personagem de jogador.
     Só o mestre enxerga todas as fichas, então é a tela dele que cria as que faltam (e acerta o nome se mudou).
     E os relacionamentos de um NPC são do mestre: se a ficha de um está aberta aos jogadores e ainda os guarda no
     formato antigo (dentro da ficha), eles passam para o mestre.
     Com campanhas, a barra nasce entre personagens que jogam juntos: os da mesma campanha (e os do mundo, que
     aparecem em todas). Nas fichas de uma campanha encerrada nada é criado nem acertado. */
  const jogamJuntos = (a, b) => !a._camp || !b._camp || a._camp === b._camp;
  function garantirRelacoes() {
    const regras = R();
    if (!ativo || !mestre() || !regras) return false;
    const dj = S.personagens.filter(deJogador);
    let mudou = false;
    for (const a of dj) {
      if (encerrada(a._camp)) continue;
      for (const b of dj) {
        if (b.id === a.id) continue;
        const e = regras.relacaoCom(a.estado, segDe(a), b.id, false);
        if (!e) { if (jogamJuntos(a, b)) mudou = mexerRel(a, { t: 'nova', id: uid(), alvo: b.id, nome: b.nome }) || mudou; }
        else if (e.nome !== b.nome) mudou = mexerRel(a, { t: 'nome', id: e.id, nome: b.nome }) || mudou;
      }
    }
    for (const pc of S.personagens) if (ehNpc(pc) && pc._vis === 'mesa' && !encerrada(pc._camp)) mudou = mexerRel(pc, { t: 'guardar-legado' }) || mudou;
    return mudou;
  }
  /* O mestre apaga um personagem: o que ele guardava dele (fora da ficha) vai junto. Devolve o que saiu, para um
     eventual "desfazer". */
  function esquecer(id) {
    const s = S.segredos, fora = {};
    if (!s || typeof s !== 'object') return fora;
    if (s.rel && s.rel[id]) { fora.rel = s.rel[id]; delete s.rel[id]; }
    if (s.mis && s.mis.p && s.mis.p[id]) { fora.mis = s.mis.p[id]; delete s.mis.p[id]; }
    if (s.rep && s.rep[id]) { fora.rep = s.rep[id]; delete s.rep[id]; }
    for (const k of LISTAS_SEG) if (s[k] && s[k][id]) { fora[k] = s[k][id]; delete s[k][id]; }
    return fora;
  }
  function limitar() {
    const alvo = document.getElementById('ficha'), pc = S.personagens.find(p => p.id === S.sel);
    if (!alvo || !pc || (!ativo && !arquivada(pc))) return;          // (sem mesa, só a ficha arquivada é só consulta)
    if (ativo && !mestre()) alvo.querySelectorAll('[data-act="del"]').forEach(b => { b.disabled = true; b.title = 'Só o mestre exclui personagens da mesa'; });
    if (podeEditar(pc)) return;
    /* Só consulta: nada se edita — mas dá para andar pela ficha. As abas de dentro dela (Atributos e Defesas; itens,
       poderes, missões…; as bolsas) continuam valendo: sem elas, "consultar" seria ver só a parte que estava aberta. */
    // (lote 7) os filtros, a busca e as seções dos equipamentos também: só mudam o que aparece nesta tela
    // (lote 27) e o Ativo · Inativo · Toldo, que só aparece na ficha do grupo de quem joga (quem confere é o banco)
    alvo.querySelectorAll('input, select, textarea, button').forEach(el => { if (!el.matches('[data-abaficha], [data-irpara], [data-abaatr], [data-ababolsa], [data-itfil], [data-itbusca], [data-itsecbt], #lugarFicha [data-lugar], [data-arq]')) el.disabled = true; });
    const fechada = encerrada(pc._camp);
    if (arquivada(pc)) return;                       // (a ficha arquivada traz o aviso dela, com os botões do mestre)
    if (!alvo.querySelector('.so-consulta')) alvo.insertAdjacentHTML('afterbegin', '<div class="so-consulta">' + (fechada && finalDaFicha(pc) ? selinhoFinal(finalDaFicha(pc)) : '') + (fechada ? 'Campanha encerrada: esta ficha é só para consulta.' + (st.cargo === 'mestre' ? ' Para mexer nela, reabra a campanha em Campanhas…, no menu da mesa.' : '') : 'Ficha de outra pessoa: só para consulta.') + '</div>');
  }

  /* ---------------- campanhas ---------------- */
  /* A lista de fichas em blocos: o da campanha em vista (aberto), o do mundo e os das outras campanhas (recolhidos).
     Numa mesa sem campanhas — e fora de uma mesa — é um bloco só, sem nome: a lista de sempre.
     { camp: id ('' = do mundo; '?' = de uma campanha que quem usa não vê), nome, vista, encerrada } */
  function blocos() {
    const cs = campanhas();
    if (!cs.length) return [{ camp: '', nome: '', vista: true, unico: true }];
    const v = campEmVista(), em = cs.find(c => c.id === v), out = [];
    if (em) out.push({ camp: em.id, nome: em.nome, vista: true, encerrada: !!em.encerrada });
    out.push({ camp: '', nome: 'Do mundo', vista: !em });
    for (const c of cs) if (c !== em) out.push({ camp: c.id, nome: c.nome, vista: false, encerrada: !!c.encerrada });
    if (S.personagens.some(p => blocoDe(p) === '?')) out.push({ camp: '?', nome: 'Outra campanha', vista: false });
    return out;
  }
  // em que bloco a ficha aparece
  const blocoDe = pc => { const c = (pc && pc._camp) || '', cs = campanhas(); return !cs.length ? '' : !c || cs.some(x => x.id === c) ? c : '?'; };
  /* "Campanha em evidência" onde se escolhe um personagem: os da campanha em vista primeiro, depois os do mundo e os
     das outras. As opções de um <select>, já em grupos (rotulo: como escrever cada um; sel: o id marcado). */
  const emGrupos = pcs => (ativo && TC.ponte.porCampanha ? TC.ponte.porCampanha(pcs, p => p._camp) : (pcs.length ? [{ id: '', nome: '', vista: true, itens: pcs.slice() }] : []));
  const emOrdem = pcs => emGrupos(pcs).reduce((l, g) => l.concat(g.itens), []);
  function opcoesDePcs(pcs, sel, rotulo) {
    pcs = pcs.filter(p => !arquivada(p) || p.id === sel);           // (lote 162) as arquivadas não se escolhem
    const op = p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(rotulo ? rotulo(p) : p.nome)}</option>`;
    const gs = emGrupos(pcs);
    return gs.length === 1 && !gs[0].nome ? gs[0].itens.map(op).join('') : gs.map(g => `<optgroup label="${esc(g.nome)}">${g.itens.map(op).join('')}</optgroup>`).join('');
  }
  /* Uma ficha de uma campanha ficou com alguém que não participa dela (o mestre deu a ficha, ou passou o grupo para
     outra campanha): a casca pergunta ao mestre se é para incluir essa pessoa. Sem participar, ela só vê a própria ficha. */
  function avisarDeFora(pcs) {
    if (!ativo || !mestre() || !TC.ponte.incluirNaCampanha) return;
    const por = new Map();                                   // campanha → { usuarios, ficha }
    for (const pc of pcs) {
      const m = pc._dono && (st.membros || []).find(x => x.id === pc._dono);
      if (!m || !pc._camp || !campanhas().some(c => c.id === pc._camp) || (m.campanhas || []).includes(pc._camp)) continue;
      const o = por.get(pc._camp) || { usuarios: [], ficha: pc.nome };
      if (!o.usuarios.includes(m.id)) o.usuarios.push(m.id);
      por.set(pc._camp, o);
    }
    for (const [campanha, o] of por) TC.ponte.incluirNaCampanha({ usuarios: o.usuarios, campanha, ficha: o.usuarios.length === 1 ? o.ficha : '' });
  }

  /* O que aparece na ficha só para o mestre, dentro de uma mesa: de quem é a ficha e quem a vê. */
  function htmlDono(pc) {
    if (!ativo || !mestre()) return '';
    // o pet: quem o controla é quem controla o dono (não há o que escolher aqui); quem o vê e se está ativo, sim
    if (ehPet(pc)) return `<div class="idmesa">
      <div class="f"><span class="eyebrow">Jogador que controla</span><span class="hint petcontrola">quem controla ${esc(nomeDoPetDe(pc))}${nomeDoDono(pc) ? ' (' + esc(nomeDoDono(pc)) + ')' : ' (só o mestre)'}</span></div>
      <label class="chk" title="Desmarcada, a ficha fica escondida dos outros jogadores. Quem a controla sempre vê a dela."><input type="checkbox" id="f_vis" ${pc._vis === 'mesa' ? 'checked' : ''}> <span>Os outros jogadores veem esta ficha <span class="hint">(o dono sempre vê a dele)</span></span></label>
    </div>`;
    const jog = (st.membros || []).filter(jogadorDaMesa);
    // (quem não participa da campanha da ficha aparece marcado: se receber a ficha, só vê essa ficha da campanha)
    const fora = m => !!pc._camp && campanhas().some(c => c.id === pc._camp) && !(m.campanhas || []).includes(pc._camp);
    return `<div class="idmesa">
      <label class="f"><span class="eyebrow">Jogador que controla</span><select id="f_dono">
        <option value="">Ninguém (só o mestre)</option>
        ${jog.map(m => `<option value="${esc(m.id)}" ${pc._dono === m.id ? 'selected' : ''}>${esc(m.nome)}${m.cargo === 'auxiliar' ? ' (mestre auxiliar)' : ''}${fora(m) ? ' — fora desta campanha' : ''}</option>`).join('')}
        ${pc._dono && !jog.some(m => m.id === pc._dono) ? `<option value="${esc(pc._dono)}" selected>(jogador que saiu da mesa)</option>` : ''}
      </select></label>
      <label class="chk" title="Desmarcada, a ficha fica escondida dos outros jogadores. Quem a controla sempre vê a dele."><input type="checkbox" id="f_vis" ${pc._vis === 'mesa' ? 'checked' : ''}> <span>Os outros jogadores veem esta ficha <span class="hint">(o dono sempre vê a dele)</span></span></label>
    </div>`;
  }
  /* "Personagem ativo": o mestre marca quem está jogando agora (os suportes que ficam no acampamento, não). Só pesa em
     "Puxar o grupo", nas Cenas: os ativos já vêm marcados. Fica no estado da ficha (estado.ativo: false para quem não é),
     que se junta campo a campo — o que o jogador grava na ficha dele não desfaz a marca do mestre. */
  const ativoNaFicha = pc => !(pc && pc.estado && pc.estado.ativo === false);
  // (lote 23) onde a ficha está: 'ativo', 'inativo' ou 'toldo' (estado.toldo, com estado.ativo=false)
  const lugarNaFicha = pc => (pc && pc.estado && pc.estado.toldo ? 'toldo' : ativoNaFicha(pc) ? 'ativo' : 'inativo');
  // Entrou ou saiu alguém da mesa enquanto o mestre digita na ficha: a lista de jogadores se atualiza no lugar.
  function pintarDono() {
    const d = document.querySelector('#f_dono'), pc = S.personagens.find(p => p.id === S.sel);
    if (!d || !pc) return;
    const tmp = document.createElement('div'); tmp.innerHTML = htmlDono(pc);
    const novo = tmp.querySelector('#f_dono');
    if (novo) { d.innerHTML = novo.innerHTML; d.value = pc._dono || ''; }
  }
  function ligarDono(host, pc) {
    const d = host.querySelector('#f_dono'), v = host.querySelector('#f_vis');
    if (d) d.onchange = e => {
      pc._dono = e.target.value || null;
      const pets = petsDe(pc);
      for (const pet of pets) pet._dono = pc._dono;                  // (quem controla o dono controla os pets dele)
      passarAoDono([pc].concat(pets));
      // ficha entregue a um jogador: os atributos passam a ser distribuídos por ele (os valores de agora ficam como ponto de partida)
      const virou = deJogador(pc) && pc.modoAtr === undefined;
      if (virou) FichasExtras.tornarLivre(pc, false);
      garantirRelacoes();
      save(); render();
      toast((pc._dono ? 'Agora ' + ((st.membros.find(m => m.id === pc._dono) || {}).nome || 'o jogador') + ' vê e controla esta ficha.' + (virou ? ' Os atributos ficaram em distribuição livre.' : '') : 'Só o mestre vê esta ficha.')
        + (pets.length ? (pets.length === 1 ? ' O pet dele vai junto.' : ' Os ' + pets.length + ' pets dele vão junto.') : ''));
      avisarDeFora([pc]);
    };
    if (v) v.onchange = e => { pc._vis = e.target.checked ? 'mesa' : 'mestre'; const g = garantirRelacoes(); save(); if (g) render(); else renderLista(); toast(avisoVis(pc)); };
  }
  /* No elenco, o mestre escolhe com um clique quais fichas os jogadores podem ver. */
  const OLHO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.6-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.6 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
  const OLHO_FECHADO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c2.2 2.6 5.3 4 9 4s6.8-1.4 9-4"/><path d="M6.5 15.2 5 17.5M12 16v2.7M17.5 15.2 19 17.5"/></svg>';
  function htmlOlho(pc) {
    if (!ativo || !mestre()) return '';
    const aberta = pc._vis === 'mesa';
    const dono = nomeDoDono(pc);
    const txt = aberta ? (dono ? 'Todos os jogadores veem esta ficha. Clique para esconder dos outros: ' + dono + ', que a controla, continua vendo.' : 'Todos os jogadores veem esta ficha. Clique para esconder.')
      : (dono ? 'Só você e ' + dono + ' (que a controla) veem esta ficha. Clique para mostrar aos outros jogadores.' : 'Só você vê esta ficha. Clique para mostrar aos jogadores.');
    return `<button type="button" class="olho" data-olho="${esc(pc.id)}" aria-pressed="${aberta}" title="${esc(txt)}" aria-label="${esc(pc.nome + ': ' + txt)}">${aberta ? OLHO : OLHO_FECHADO}</button>`;
  }
  function ligarOlhos(ul) {
    if (!ativo || !mestre()) return;
    ul.querySelectorAll('[data-olho]').forEach(b => b.onclick = () => {
      const pc = S.personagens.find(p => p.id === b.dataset.olho); if (!pc) return;
      pc._vis = pc._vis === 'mesa' ? 'mestre' : 'mesa';
      const g = garantirRelacoes();
      save(); if (g && S.sel === pc.id) render(); else renderLista();
      const v = document.querySelector('#f_vis'); if (v && S.sel === pc.id) v.checked = pc._vis === 'mesa';
      toast(avisoVis(pc));
    });
  }
  // o aviso de quando o mestre mostra ou esconde uma ficha: deixa claro que o dono continua vendo a dele
  function avisoVis(pc) {
    const dono = nomeDoDono(pc);
    if (pc._vis === 'mesa') return (dono ? 'Os outros jogadores agora veem a ficha de ' : 'Os jogadores agora veem a ficha de ') + pc.nome + '.';
    return dono ? 'A ficha de ' + pc.nome + ' ficou escondida dos outros jogadores. ' + dono + ', que a controla, continua vendo.' : 'A ficha de ' + pc.nome + ' voltou a ficar escondida dos jogadores.';
  }
  /* (lote 16) O calendário do mundo, para o aniversário: o do mapa do Mapa-múndi de onde o Jornal tira a data (o
     publicado; para o mestre, também o rascunho), senão o primeiro mapa desta campanha (ou do mundo), senão o de começo.
     → { meses: [{ nome, dias }], hoje: { a, m, d } | null, mapa: o nome do mapa | null } */
  const MESES_PADRAO = ['Alvorada', 'Degelo', 'Semeadura', 'Florada', 'Verdor', 'Solar', 'Colheita', 'Âmbar', 'Brumas', 'Geada', 'Vigília', 'Noite Longa'].map(nome => ({ nome, dias: 30 }));
  function calendario() {
    const padrao = { meses: MESES_PADRAO, hoje: null, mapa: null };
    if (!ativo || !D || typeof D.todas !== 'function') return padrao;
    /* os mapas da mesa: o mestre lê os mapas (mundo:mapa:<id>); quem joga, o que eles veem de cada um (a projeção,
       mundo:pub:<id>, que também tem o calendário) */
    const mapas = [];
    for (const l of D.todas()) {
      if (l.apagado || typeof l.id !== 'string' || !l.dados || typeof l.dados !== 'object') continue;
      const pub = l.id.startsWith('mundo:pub:');
      if (!pub && !l.id.startsWith('mundo:mapa:')) continue;
      const d = l.dados, id = typeof d.id === 'string' && d.id ? d.id : l.id.slice(pub ? 10 : 11);
      if (!d.cal || typeof d.cal !== 'object' || !id) continue;
      const x = { id, nome: String(d.nome || 'Mapa'), cal: d.cal, camps: Array.isArray(l.campanhas) ? l.campanhas : [] }, i = mapas.findIndex(y => y.id === id);
      if (i < 0) mapas.push(Object.assign(x, { pub })); else if (mapas[i].pub && !pub) mapas[i] = Object.assign(x, { pub });      // (o mapa vale mais que a projeção dele)
    }
    if (!mapas.length) return padrao;
    const jr = id => { const d = D.pegar(id); return d && !d.apagado && d.dados && typeof d.dados.mapa === 'string' ? d.dados.mapa : null; };
    const cv = campEmVista(), daqui = m => !cv || !m.camps.length || m.camps.includes(cv);
    const m = mapas.find(x => x.id === jr('jornal:pub')) || (mestre() ? mapas.find(x => x.id === jr('jornal:rascunho')) : null) || mapas.filter(daqui).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))[0] || mapas[0];
    const meses = (Array.isArray(m.cal.meses) && m.cal.meses.length ? m.cal.meses : MESES_PADRAO).map((x, i) => ({ nome: String((x && x.nome) || 'Mês ' + (i + 1)), dias: Math.max(1, Math.min(99, Math.round(+(x && x.dias) || 30))) }));
    const total = meses.reduce((s, x) => s + x.dias, 0), dia = Math.max(0, Math.floor(+m.cal.dia || 0)), ano0 = Number.isFinite(+m.cal.ano0) ? Math.round(+m.cal.ano0) : 1;
    let r = dia % total, mes = 0;
    while (mes < meses.length - 1 && r >= meses[mes].dias) { r -= meses[mes].dias; mes++; }
    return { meses, hoje: { a: ano0 + Math.floor(dia / total), m: mes, d: r + 1 }, mapa: m.nome, dia, mapaId: m.id };      // (lote 175) dia: os dias desde o começo (os vícios contam por ele)
  }
  function nomeDoDono(pc) {
    if (!ativo || !pc._dono) return '';
    const m = (st.membros || []).find(x => x.id === pc._dono);
    return m ? m.nome : '';
  }
  // o nome do personagem de quem este é o pet (ou um aviso, se ele saiu da mesa ou não chega aqui)
  const nomeDoPetDe = pc => { const d = ehPet(pc) ? S.personagens.find(p => p.id === pc.petDe) : null; return d ? d.nome || 'Sem nome' : 'um personagem que não está aqui'; };
  const petsDe = pc => (pc && !ehPet(pc) ? S.personagens.filter(p => p.petDe === pc.id) : []);

  /* Trazer para a mesa o que está num arquivo ou neste navegador. Só acrescenta; nada da mesa é apagado. */
  function trazer(d, deOnde) {
    if (!ativo) return false;
    if (!mestre()) { toast('Só o mestre traz fichas de um arquivo para a mesa.'); return true; }
    const ids = new Set(S.personagens.map(p => p.id));
    let n = 0;
    for (const p0 of d.personagens || []) {
      const pc = JSON.parse(j(p0));
      if (!pc || typeof pc !== 'object') continue;
      if (!pc.id || ids.has(pc.id)) pc.id = uid();
      ids.add(pc.id); delete pc._dono; delete pc._vis; delete pc._camp;      // (entra na campanha em vista)
      S.personagens.push(nascer(pc)); n++;
    }
    for (const g of d.grupos || []) if (typeof g === 'string' && !(S.grupos || []).includes(g)) (S.grupos = S.grupos || []).push(g);
    const junta = (campo) => { const tem = new Set((S[campo] || []).map(x => x.id)); for (const x of d[campo] || []) { if (!x || typeof x !== 'object') continue; const c = JSON.parse(j(x)); if (!c.id || tem.has(c.id)) c.id = uid(); tem.add(c.id); (S[campo] = S[campo] || []).push(c); } };
    junta('situacoes'); junta('tabelas');
    if (d.cfg && sombra.docs.cfg === undefined) S.cfg = d.cfg;      // tabelas base só vêm junto se a mesa ainda não tem as dela
    if (d.bib && !S.bib) S.bib = d.bib;
    migrar();
    if (!S.sel && S.personagens[0]) S.sel = S.personagens[0].id;
    save(); render();
    toast(n + (n === 1 ? ' ficha trazida ' : ' fichas trazidas ') + (deOnde || 'do arquivo') + ' para a mesa.');
    return true;
  }
  function oferecerLocal() {
    if (!mestre() || S.personagens.length) return;
    const local = lerLocal(LOCAL), chave = 'tinycats:fichas:oferta:' + st.mesa.id;
    if (!local || !Array.isArray(local.personagens) || !local.personagens.length) return;
    try { if (localStorage.getItem(chave)) return; } catch (e) { /* segue */ }
    const lista = document.getElementById('lista');
    if (!lista) return;
    const n = local.personagens.length;
    const box = document.createElement('div');
    box.className = 'mesa-oferta';
    box.innerHTML = '<p></p><div><button type="button" class="primary" id="ofertaSim"></button> <button type="button" id="ofertaNao">Começar vazia</button></div>';
    box.querySelector('p').textContent = 'Esta mesa ainda não tem fichas. Neste navegador há ' + n + (n === 1 ? ' ficha guardada.' : ' fichas guardadas.');
    box.querySelector('#ofertaSim').textContent = n === 1 ? 'Trazer a ficha para a mesa' : 'Trazer as ' + n + ' fichas para a mesa';
    const fechar = () => { box.remove(); try { localStorage.setItem(chave, '1'); } catch (e) { /* tudo bem */ } };
    box.querySelector('#ofertaSim').onclick = () => { fechar(); trazer(local, 'deste navegador'); };
    box.querySelector('#ofertaNao').onclick = fechar;
    lista.parentNode.insertBefore(box, lista);
  }

  /* (lote 16) A caixinha do grupo: os lapros que o grupo guarda junto — uma por grupo de cada bloco (o mundo ou uma
     campanha). Na mesa, ficam em fichas:caixa (os grupos do mundo) e fichas:caixa@<campanha>, que só o banco escreve
     (TC.ponte.caixa: as duas pontas, a ficha e a caixinha, mudam juntas). Sem mesa, ficam nesta tela (S.caixas).
     Cada uma: { q: lapros, ext: [{ em, quem, pc, q, saldo, nota, m }] } (o extrato, do mais novo para o mais velho). */
  const nomeDoGrupo = g => String(g || '').trim().replace(/\s+/g, ' ');
  function caixaDoGrupo(camp, g) {
    g = nomeDoGrupo(g);
    if (!g) return null;
    let x = null;
    if (ativo) { const d = D && D.pegar('fichas:caixa' + (camp ? '@' + camp : '')); x = d && !d.apagado && d.dados && d.dados.v && d.dados.v.g ? d.dados.v.g[g] : null; }
    else x = S.caixas && S.caixas.g ? S.caixas.g[g] : null;
    return { q: x && Number.isFinite(+x.q) ? Math.max(0, Math.floor(+x.q)) : 0, ext: x && Array.isArray(x.ext) ? x.ext : [] };
  }
  // quem pode pôr e pegar com esta ficha (e quem mexe na caixinha sem ficha nenhuma: só quem mestra)
  const mexeNaCaixa = pc => !!pc && !!nomeDoGrupo(pc.grupo) && podeEditar(pc);
  const caixaSemFicha = () => !ativo || mestre();
  /* q > 0: põe na caixinha (sai da ficha); q < 0: pega dela (vai para a ficha). pc nulo: só a caixinha (quem mestra).
     Devolve uma promessa: { caixa, lapros }. Sem mesa, a mesma conta do banco, aqui. */
  function moverCaixa(pc, camp, g, q, nota) {
    g = nomeDoGrupo(g); q = Math.trunc(+q) || 0;
    if (ativo) return TC.ponte.caixa('mover', { camp: camp || null, grupo: g, pc: pc ? pc.id : null, q, nota: nota || '' });
    return new Promise((ok, falha) => {
      if (!g) return falha(new Error('A caixinha é de um grupo: ponha a ficha num grupo primeiro.'));
      if (!q || Math.abs(q) > 1e9) return falha(new Error('Diga quantos lapros (um número inteiro).'));
      const cx = caixaDoGrupo(null, g), lap = pc ? FichasExtras.laprosDe(pc) : null;
      if (pc && q > 0 && lap < q) return falha(new Error((pc.nome || 'A ficha') + ' tem só ' + lap + ' lapros.'));
      if (q < 0 && cx.q < -q) return falha(new Error('A caixinha do grupo tem só ' + cx.q + ' lapros.'));
      const saldo = cx.q + q, linha = { em: new Date().toISOString(), quem: pc ? String(pc.nome || 'Sem nome').slice(0, 60) : '', q, saldo };
      if (pc) linha.pc = pc.id;
      if (nota) linha.nota = String(nota).trim().replace(/\s+/g, ' ').slice(0, 120);
      if (!pc) linha.m = true;
      const raiz = S.caixas && typeof S.caixas === 'object' && S.caixas.g && typeof S.caixas.g === 'object' ? S.caixas : (S.caixas = { g: {} });
      raiz.g[g] = { q: saldo, ext: [linha].concat(cx.ext).slice(0, 100) };
      if (pc) (pc.estado || (pc.estado = {})).lapros = lap - q;
      save();
      ok({ ok: true, caixa: saldo, lapros: pc ? lap - q : null });
    });
  }
  // o grupo mudou de nome (ou de campanha): a caixinha vai junto, somada ao que já houver lá
  function levarCaixa(camp, g, paraCamp, paraG) {
    g = nomeDoGrupo(g); paraG = nomeDoGrupo(paraG);
    const cx = caixaDoGrupo(camp, g);
    if (!g || !paraG || !cx || (!cx.q && !cx.ext.length) || ((camp || null) === (paraCamp || null) && g === paraG)) return Promise.resolve(null);
    if (ativo) return TC.ponte.caixa('levar', { camp: camp || null, grupo: g, paraCamp: paraCamp || null, paraGrupo: paraG });
    const dest = caixaDoGrupo(null, paraG);
    S.caixas.g[paraG] = { q: cx.q + dest.q, ext: cx.ext.concat(dest.ext).sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 100) };
    delete S.caixas.g[g];
    save();
    return Promise.resolve({ ok: true });
  }
  /* (lote 37) A corrupção do personagem: numa mesa, o documento fichas:corr:<id> — só quem mestra escreve; o dono do
     personagem é o dono do documento, e por isso só ele e quem mestra o recebem (ver tc/corrupcao.js); fora de uma
     mesa, na própria ficha (pc.corr). */
  function corrDe(pc) {
    if (!pc) return null;
    if (!ativo) return pc.corr && typeof pc.corr === 'object' ? pc.corr : null;
    const l = D.pegar('fichas:corr:' + pc.id);
    return l && !l.apagado && l.dados && typeof l.dados === 'object' ? l.dados : null;
  }
  function gravarCorr(pc, conf) {
    if (!pc) return;
    if (!ativo) { if (conf) pc.corr = conf; else delete pc.corr; return; }
    const id = 'fichas:corr:' + pc.id, l = D.pegar(id);
    if (!conf) { if (l && !l.apagado) D.apagar(id); return; }
    D.gravar(id, { dados: conf, vis: 'mestre', dono_id: pc._dono || null });
  }
  /* (lote 40) A tropa do personagem: numa mesa, o documento fichas:tropas:<id> — quem mestra cria e muda tudo; o dono
     do personagem é o dono do documento (só ele e quem mestra o recebem) e muda só as escolhas dele (o banco confere:
     ver tc/tropas.js). Fora de uma mesa, na própria ficha (pc.tropas). A gravação confere a versão: o que o mestre e o
     jogador mudarem ao mesmo tempo se junta (unidade por unidade). */
  function tropasDe(pc) {
    if (!pc) return null;
    if (!ativo) return pc.tropas && typeof pc.tropas === 'object' ? pc.tropas : null;
    const l = D.pegar('fichas:tropas:' + pc.id);
    return l && !l.apagado && l.dados && typeof l.dados === 'object' ? l.dados : null;
  }
  function gravarTropas(pc, dados) {
    if (!pc) return;
    if (!ativo) { if (dados) pc.tropas = dados; else delete pc.tropas; return; }
    const id = 'fichas:tropas:' + pc.id, l = D.pegar(id);
    if (!dados) { if (l && !l.apagado) D.apagar(id); return; }
    if (mestre()) D.gravar(id, { dados, vis: 'mestre', dono_id: pc._dono || null }, null, { cas: true });
    else if (l && !l.apagado) D.gravar(id, { dados }, null, { cas: true });      // (o dono: só as escolhas dele — e só o documento)
  }
  /* (lote 40) A ficha mudou de dono: a corrupção e a tropa (que têm o dono do personagem como dono) passam ao novo */
  function passarAoDono(pcs) {
    if (!ativo || !mestre()) return;
    for (const pc of pcs) for (const pre of ['fichas:corr:', 'fichas:tropas:']) {
      const l = D.pegar(pre + pc.id);
      if (l && !l.apagado && (l.dono_id || null) !== (pc._dono || null)) D.gravar(pre + pc.id, { dono_id: pc._dono || null });
    }
  }
  /* (lote 226) Gravar a biblioteca de árvores (as raças e as classes criadas na Oficina de habilidades): só quem mestra a
     Árvore; conferindo a versão (o que mudou em outro aparelho não é desfeito). O pacote dos jogadores é montado pela
     aba Árvore quando ela vê a biblioteca nova. → true se gravou. */
  function gravarArvores(b) {
    if (!ativo || !mestraArvore() || !b || !Array.isArray(b.arvores)) return false;
    const l = D.pegar('arvore:biblioteca'), base = l && !l.apagado && Number.isFinite(l.rev) ? { rev: l.rev, dados: l.dados } : undefined;
    // o pacote estava em dia com a biblioteca? (se não estava, a aba Árvore ainda tem o que montar: ela monta tudo)
    const lp0 = D.pegar('arvore:pacote'), emDia = !!(lp0 && !lp0.apagado && l && (lp0.rev || 0) >= (l.rev || 0));
    D.gravar('arvore:biblioteca', { dados: JSON.parse(JSON.stringify(b)), vis: 'mestre' }, base, { cas: true });
    if (emDia) publicarSimples(b);
    return true;
  }
  /* (lote 227) As raças e as classes da Oficina chegam aos jogadores na hora: entram (ou mudam) no pacote deles. Elas não
     têm nós nem segredos, então vão como estão. O resto do pacote fica como a aba Árvore montou. */
  function publicarSimples(b) {
    const lp = D.pegar('arvore:pacote'), pac = lp && !lp.apagado && lp.dados && Array.isArray(lp.dados.arvores) ? lp.dados : null;
    const novas = (b.arvores || []).filter(a => a && a.barraDef && a.barraDef.simples);
    if (!novas.length) return false;
    const out = pac ? JSON.parse(JSON.stringify(pac)) : { nome: b.nome || 'Biblioteca', arvores: [] };
    let mudou = false;
    for (const a of novas) {
      const limpa = JSON.parse(JSON.stringify(a)); delete limpa.senha; delete limpa.secreta;
      const i = out.arvores.findIndex(x => x && x.id === a.id);
      if (i < 0) { out.arvores.push(limpa); mudou = true; }
      else if (JSON.stringify(out.arvores[i]) !== JSON.stringify(limpa)) { out.arvores[i] = limpa; mudou = true; }
    }
    if (mudou) D.gravar('arvore:pacote', { dados: out, vis: 'mesa' });
    return mudou;
  }
  /* (lote 231) Os lugares escondidos dos mapas da mesa (os marcadores ocultos), para o prêmio "Lugar no mapa" de um
     livro: [{ mapa, mapaNome, id, nome }], em ordem de nome. Só quem mestra (é quem lê os mapas). */
  function lugaresOcultos() {
    const out = [];
    if (!ativo || !D || !mestre()) return out;
    for (const l of D.todas()) {
      if (!l || l.apagado || typeof l.id !== 'string' || !l.id.startsWith('mundo:mapa:') || !l.dados || !Array.isArray(l.dados.objs)) continue;
      const mapa = l.id.slice(11), mapaNome = String(l.dados.nome || 'Mapa');
      for (const o of l.dados.objs) if (o && o.oculto && o.k === 'm' && typeof o.id === 'string') out.push({ mapa, mapaNome, id: o.id, nome: String(o.nome || '').trim() || 'Lugar sem nome' });
    }
    return out.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  /* O pedido para revelar um lugar: vai para fichas:revelar (só o mestre), e o Mapa-múndi (no aparelho do mestre) tira o
     "escondido" do marcador, abre a névoa em volta e publica para os jogadores. Um pedido por prêmio (o id). */
  function pedirRevelar(p) {
    if (!ativo || !D || !mestre() || !p || !p.mapa || !p.obj) return false;
    const l = D.pegar('fichas:revelar'), ps = l && !l.apagado && l.dados && Array.isArray(l.dados.pedidos) ? l.dados.pedidos.slice() : [];
    if (ps.some(x => x && x.id === p.id)) return false;
    ps.push({ id: p.id, mapa: p.mapa, obj: p.obj, por: String(p.por || '').slice(0, 120), t: Date.now() });
    D.gravar('fichas:revelar', { dados: { pedidos: ps.slice(-100) }, vis: 'mestre' });
    return true;
  }
  /* (lote 378) Dar um equipamento para outra ficha da mesma campanha. Na mesa, passa pelo banco (as duas fichas mudam
     juntas, e a ficha que recebe pode ser de outra pessoa); sem mesa, aqui mesmo. O item chega guardado (não equipado).
     → promessa: { item (o id na ficha nova), nome, de, para }. */
  const podeDar = pc => !!pc && podeEditar(pc) && !arquivada(pc) && !(ativo && encerrada(pc._camp));
  function alvosDeDar(pc) {
    const c = pc ? (pc._camp || null) : null;
    return emOrdem((S.personagens || []).filter(x => x && pc && x.id !== pc.id && (x._camp || null) === c && !arquivada(x)));
  }
  function darItem(pc, alvo, it) {
    if (!pc || !alvo || !it) return Promise.reject(new Error('Escolha para quem dar.'));
    if (ativo) { gravar(S); return TC.ponte.darItem('dar', { de: pc.id, para: alvo.id, item: it.id }); }
    const i = (pc.itens || []).indexOf(it);
    if (i < 0) return Promise.reject(new Error('Este item não está mais na ficha.'));
    pc.itens.splice(i, 1);
    if (!Array.isArray(alvo.itens)) alvo.itens = [];
    let id = it.id; while (alvo.itens.some(x => x && x.id === id)) id = Math.random().toString(36).slice(2, 10);
    alvo.itens.push(Object.assign({}, it, { id, equipado: false, dado: { de: pc.id, idAnt: it.id, local: true } }));
    return Promise.resolve({ item: id, nome: it.nome || '', de: pc.nome, para: alvo.nome });
  }
  function desfazerDar(alvoId, itemId) {
    if (ativo) { gravar(S); return TC.ponte.darItem('desfazer', { para: alvoId, item: itemId }); }
    const alvo = (S.personagens || []).find(x => x.id === alvoId), it = alvo && (alvo.itens || []).find(x => x && x.id === itemId);
    const de = it && it.dado && (S.personagens || []).find(x => x.id === it.dado.de);
    if (!alvo || !it || !de) return Promise.reject(new Error('O item não está mais na outra ficha.'));
    alvo.itens = alvo.itens.filter(x => x !== it);
    const volta = Object.assign({}, it, { id: (it.dado && it.dado.idAnt) || it.id }); delete volta.dado; volta.equipado = false;
    if ((de.itens || []).some(x => x && x.id === volta.id)) volta.id = Math.random().toString(36).slice(2, 10);
    (de.itens = de.itens || []).push(volta);
    return Promise.resolve({ item: volta.id, de: de.id });
  }
  return { lugaresOcultos, pedirRevelar, gravarArvores, corrDe, gravarCorr, tropasDe, gravarTropas, caixaDoGrupo, mexeNaCaixa, caixaSemFicha, moverCaixa, levarCaixa, nomeDoGrupo,
    preparar, falhou, depoisDeAbrir, htmlDono, ligarDono, nomeDoDono, calendario, trazer, podeEditar, ativo: () => ativo, mestre, deJogador, htmlOlho, ligarOlhos, garantirRelacoes, ativoNaFicha, lugarNaFicha,
    ehNpc, segDe, porSeg, mexerRel, relsDe, repSegDe, porRepSeg, aptSegDe, porAptSeg, listaSegDe, porListaSeg, faccoesDaMesa, esquecer, OLHO, OLHO_FECHADO, ancorar, comCursor, depoisDoGesto, listaEmUso,
    campanhas, campEmVista, encerrada, nomeDaCampanha, blocos, blocoDe, emOrdem, opcoesDePcs, avisarDeFora, nascer, organiza,
    ehPet, petsDe, nomeDoPetDe, limitar, finalDaCampanha, finalDaFicha, selinhoFinal, arquivada, podeArquivar, verNoArquivo, podeDar, alvosDeDar, darItem, desfazerDar };
})();
