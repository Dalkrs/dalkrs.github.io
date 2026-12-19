/* Tiny Cats · o bloco de notas do mestre (lote 22).
   Só O mestre da mesa vê e escreve (nem o mestre auxiliar): cada capítulo (ou assunto) é um documento da mesa
   "notas:<id>", com vis 'mestre' — e o id fora dos prefixos das abas faz o banco entregá-lo só ao mestre (a regra
   privado.mestra(m, null): sem aba, só o mestre). Os capítulos têm título, tags e a campanha (ou "do mundo"); a lista
   filtra pela busca, pela tag e pela campanha, e mostra primeiro os da campanha em vista. O texto tem o básico
   (negrito, itálico, listas e títulos) e salva sozinho. Apagar um capítulo pergunta antes e tem o Desfazer.
   Usa TC.dados (a coleção documentos) e TC.mesas; a casca liga o botão e o painel.
   (lote 27) @ e #: digitar @ abre a lista das fichas e dos NPCs; # abre a de lugares e coisas (as cenas, o que tem nome
   no Mapa-múndi, as habilidades, as tags, os outros capítulos…) — o índice da busca rápida (tc/busca.js). Escolher
   põe no texto um link (<a data-aba data-alvo data-k>) que guarda para onde ir, não o nome: ao abrir o capítulo, o
   nome é o de agora (se mudou, acompanha); o que não existe mais fica cinza, com o nome antigo. Clicar leva até lá, e
   o bloco de notas continua aberto do lado.
   (lote 52) Os cadernos. O bloco agora tem três: "Meu caderno" — o do mestre continua "notas:<id>" (só ele vê); o de
   quem joga é "notasj:<uid>:<id>", com ele como dono (ele e o mestre da mesa leem: o banco entrega ao mestre, não ao
   auxiliar) —, "Do grupo" — "notasg:<id>[@campanha]", vis 'mesa': todos da campanha (ou da mesa, sem campanha) leem e
   escrevem, e o mestre também — e, só para o mestre, "Dos jogadores": o caderno de cada jogador, para ler. Cada
   capítulo pode ter um personagem (o filtro "Personagem"). Quem joga não apaga a linha no banco (só quem mestra apaga):
   o capítulo apagado por ele fica marcado (dados.apagada) e some da lista; o Desfazer o traz de volta.
   O SQL 0032 deixa o jogador criar esses documentos e escrever no caderno do grupo.
   (lote 124) A auditoria. O administrador do site, auditando a mesa (nos dois modos, "só olhando" e "como mestre"), lê
   tudo e não escreve nada: os cadernos se chamam "Do mestre", "Do grupo" e "Dos jogadores" (com os auxiliares, e com
   ele mesmo, se também participa da mesa), e aparecem também os capítulos apagados, marcados e no fim da lista — os
   que quem mestra apagou (o banco guarda a linha, com o texto: dados.notasApagadas os busca) e os que quem joga marcou
   como apagados (daqui em diante o texto fica guardado junto da marca; os de antes não têm mais o texto).
   (lote 218) O Caderno do mestre (no lugar do txt do PC): abre em tela cheia ou pequena (⤢, lembrado neste aparelho);
   "+ Seções" põe as quatro partes (Plano da próxima sessão, Durante o jogo, Estado dos personagens, Segredos do
   mundo); "Versões" guarda o texto de antes (a cada 10 minutos de escrita, até 20, no documento "notasv:<id>", só do
   mestre) e a cópia deste aparelho (a última de cada capítulo, para a internet que cai); "Colar txt" separa um texto
   em capítulos pelas linhas que parecem título e mostra antes de criar; anotar(texto) põe uma linha com a hora no
   capítulo da sessão do dia ("Sessão de 30/11", criado sozinho); abrirPlano(faixa) abre o capítulo "Próxima sessão"
   (com as seções, se ainda não existe), com a faixa do passo a passo dos lembretes em cima. */
(() => {
  'use strict';
  const PRE = 'notas:', PRE_J = 'notasj:', PRE_G = 'notasg:';
  const PERMITIDAS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'H3', 'H4', 'P', 'BR', 'DIV', 'HR']);
  const MAX_HTML = 60000, MAX_TIT = 80, MAX_TAGS = 8;
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  }
  // o HTML do texto só com as marcas permitidas, sem atributo nenhum (o que vem de fora — colar de outro lugar — também)
  function limpar(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html || '').slice(0, MAX_HTML * 2);
    const passar = (de, para) => {
      for (const n of [...de.childNodes]) {
        if (n.nodeType === 3) para.append(document.createTextNode(n.textContent));
        else if (n.nodeType === 1) {
          if (n.tagName === 'A' && refValida(n)) para.append(refDe(n.getAttribute('data-k'), n.getAttribute('data-aba'), JSON.parse(n.getAttribute('data-alvo')), n.textContent));
          else if (PERMITIDAS.has(n.tagName)) { const e = document.createElement(n.tagName === 'DIV' ? 'p' : n.tagName.toLowerCase()); passar(n, e); para.append(e); }
          else passar(n, para);
        }
      }
    };
    const out = document.createElement('div');
    passar(t.content, out);
    return out.innerHTML.slice(0, MAX_HTML);
  }
  // (lote 27) os links do @ e do #: para onde vão (a aba e o alvo, como na busca rápida)
  function refValida(n) {
    const aba = n.getAttribute('data-aba') || '', k = n.getAttribute('data-k') || '';
    if (!/^[a-z]{3,20}$/.test(aba) || (k !== '@' && k !== '#')) return false;
    try { const a = JSON.parse(n.getAttribute('data-alvo') || ''); return !!a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length <= 4 && Object.values(a).every(v => (typeof v === 'string' && v.length <= 120) || typeof v === 'boolean'); } catch (e) { return false; }
  }
  const chaveAlvo = (aba, alvo) => aba + '|' + JSON.stringify(Object.keys(alvo).sort().map(k => [k, alvo[k]]));
  function refDe(k, aba, alvo, nome) {
    const a = document.createElement('a');
    a.className = 'nt-ref'; a.setAttribute('contenteditable', 'false');
    a.setAttribute('data-k', k); a.setAttribute('data-aba', aba); a.setAttribute('data-alvo', JSON.stringify(alvo));
    a.textContent = String(nome || '').slice(0, 90);
    return a;
  }
  const textoDe = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const lerTags = t => [...new Set(String(t || '').split(/[,;]+/).map(x => x.trim().replace(/\s+/g, ' ').slice(0, 30)).filter(Boolean))].slice(0, MAX_TAGS);
  const quando = ms => { try { return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  const novoId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function iniciar(o) {
    const { mesas, dados, toast, confirmar, botao, painel, guarda } = o, botaoAnotar = o.botaoAnotar || null;
    const ir = typeof o.ir === 'function' ? o.ir : () => {};
    const eu = typeof o.eu === 'function' ? o.eu : () => null;
    let atual = null, filtro = { q: '', tag: '', camp: '*', pc: '' }, tSalvar = 0, pendente = null;
    const basesEd = new Map();                  // (lote 66) capítulo → { rev, dados }: o que o editor abriu (a base da conferência de versão)
    let cad = 'meu', jogSel = null, ultimaTecla = 0;          // (lote 52) o caderno aberto: 'meu', 'grupo' ou 'jog' (o mestre lendo o de um jogador)
    const D = () => { try { return mesas.atual ? dados.col('documentos') : null; } catch (e) { return null; } };
    const eMestre = () => !!(mesas.atual && mesas.atual.cargo === 'mestre');
    const aud = () => !!(mesas.atual && mesas.atual.auditoria);          // (lote 124) o administrador auditando: só lê
    let apagadasBanco = [], tApag = 0;                                    // (lote 124) os capítulos que quem mestra apagou (só na auditoria)
    const chaveUi = () => 'tinycats:notas:' + (mesas.atual ? mesas.atual.id : '');
    const lerUi = () => { try { return JSON.parse(guarda.ler(chaveUi()) || '{}') || {}; } catch (e) { return {}; } };
    const gravarUi = () => guarda.gravar(chaveUi(), JSON.stringify({ atual, filtro, cad, jogSel }));
    const dadosDe = l => (l && !l.apagado && l.dados && typeof l.dados === 'object' && !l.dados.apagada ? l.dados : null);
    const preMeu = () => (eMestre() ? PRE : PRE_J + eu() + ':');
    const preDe = () => (cad === 'grupo' ? PRE_G : cad === 'jog' ? PRE_J + jogSel + ':' : preMeu());
    const soLer = () => cad === 'jog' || aud();
    // os jogadores da mesa (para o mestre ler o caderno de cada um)
    const jogadores = () => (mesas.atual && Array.isArray(mesas.atual.membros) ? mesas.atual.membros : []).filter(x => x.cargo !== 'mestre' && (aud() || x.usuario_id !== eu()));
    // os personagens que um capítulo pode ter: os seus (quem joga), os dos jogadores (o mestre e o caderno do grupo)
    function personagens() {
      let P = null; try { P = dados.col('personagens').todas(); } catch (e) { return []; }
      const quem = cad === 'jog' ? jogSel : cad === 'meu' && !eMestre() ? eu() : null;
      return P.filter(l => l && !l.apagado && l.dono_id && (!quem || l.dono_id === quem) && !(l.ficha && l.ficha.petDe))
        .map(l => ({ id: l.id, nome: String(l.nome || (l.ficha && l.ficha.nome) || 'Personagem') })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    }
    function capitulos() {
      const d = D();
      if (!d) return [];
      const pre = preDe();
      // apag: 'marca' (quem joga marcou como apagado) · 'linha' (quem mestra apagou a linha) · null; apagEm: quando
      const cap = (l, x, apag, apagEm) => {
        const campId = l.id.includes('@') ? l.id.split('@')[1] : null;
        return { id: l.id, dono: l.dono_id || null, pc: typeof x.pc === 'string' && x.pc ? x.pc : null, t: String(x.t || 'Sem título').slice(0, MAX_TIT), tags: Array.isArray(x.tags) ? x.tags.map(String).slice(0, MAX_TAGS) : [],
          sessao: typeof x.sessao === 'string' ? x.sessao : null, plano: !!x.plano,
          camp: cad === 'grupo' ? campId : typeof x.camp === 'string' && x.camp ? x.camp : null, html: String(x.html || ''), ord: Number(x.ord) || 0, em: Number(x.em) || 0, apag, apagEm };
      };
      const marcada = l => !!(aud() && l && !l.apagado && l.dados && typeof l.dados === 'object' && l.dados.apagada);
      const out = d.todas().filter(l => typeof l.id === 'string' && l.id.startsWith(pre) && (dadosDe(l) || marcada(l)))
        .map(l => (marcada(l) ? cap(l, l.dados, 'marca', Number(l.dados.em) || 0) : cap(l, l.dados, null, 0)));
      // (lote 124) na auditoria, os apagados por quem mestra (vêm do banco; a coleção não os carrega)
      if (aud()) for (const l of apagadasBanco) {
        if (!l || typeof l.id !== 'string' || !l.id.startsWith(pre) || out.some(c => c.id === l.id)) continue;
        out.push(cap(l, l.dados && typeof l.dados === 'object' ? l.dados : {}, 'linha', Date.parse(l.atualizado_em) || 0));
      }
      return out;
    }
    const campDaVista = () => { const c = mesas.campanha ? mesas.campanha() : null; return c ? c.id : null; };
    const campanhas = () => (mesas.atual && Array.isArray(mesas.atual.campanhas) ? mesas.atual.campanhas : []);
    const nomeCamp = id => { const c = campanhas().find(x => x.id === id); return c ? c.nome : 'outra campanha'; };
    function visiveis() {
      const q = norm(filtro.q), cv = campDaVista();
      return capitulos().filter(c => {
        if (filtro.tag && !c.tags.includes(filtro.tag)) return false;
        if (filtro.pc && c.pc !== filtro.pc) return false;
        if (filtro.camp === 'mundo' && c.camp) return false;
        if (filtro.camp !== '*' && filtro.camp !== 'mundo' && c.camp !== filtro.camp) return false;
        return !q || norm(c.t + ' ' + c.tags.join(' ') + ' ' + textoDe(c.html)).includes(q);
      }).sort((a, b) => ((!!a.apag) - (!!b.apag)) || ((b.camp && b.camp === cv) - (a.camp && a.camp === cv)) || (a.ord - b.ord) || a.t.localeCompare(b.t, 'pt-BR'));
    }
    function gravar(id, x, novo) {
      const d = D();
      if (!d || soLer()) return;
      const dd = { v: 1, t: x.t, tags: x.tags, camp: id.startsWith(PRE_G) ? null : x.camp || null, html: x.html, ord: x.ord || 0, pc: x.pc || null, em: Date.now() };
      if (x.sessao) dd.sessao = x.sessao;
      if (x.plano) dd.plano = 1;
      if (id.startsWith(PRE)) { if (eMestre()) { d.gravar(id, { dados: dd, vis: 'mestre' }); guardarCopia(id, dd); guardarVersao(id, dd); } }
      else if (id.startsWith(PRE_J)) { if (id.startsWith(PRE_J + eu() + ':')) d.gravar(id, { dados: dd, vis: 'mestre', dono_id: eu() }); }
      else if (id.startsWith(PRE_G)) {
        const l = d.pegar(id);
        // (o capítulo do grupo nasce com quem o criou como dono; depois, cada um muda só o texto — o dono e a visibilidade ficam)
        if (novo || !l || l.apagado) d.gravar(id, eMestre() ? { dados: dd, vis: 'mesa' } : { dados: dd, vis: 'mesa', dono_id: eu() });
        else {
          /* (lote 66) Conferindo a versão, a partir do capítulo que este editor abriu. Se outra pessoa mudou o texto
             nesse meio-tempo, o texto dela não some: vira um capítulo ao lado ("… (a versão de outra pessoa)"). */
          const b = basesEd.get(id), deles = l.dados || {};
          if (b && (l.rev || 0) > b.rev && b.dados && deles.html !== b.dados.html && dd.html !== b.dados.html && dd.html !== deles.html) {
            const copia = Object.assign({}, deles, { t: String(deles.t || 'Capítulo') + ' (a versão de outra pessoa)', em: Date.now(), ord: (deles.ord || 0) + 0.5 });
            d.gravar(PRE_G + novoId() + (id.indexOf('@') > 0 ? id.slice(id.indexOf('@')) : ''), eMestre() ? { dados: copia, vis: 'mesa' } : { dados: copia, vis: 'mesa', dono_id: eu() });
            toast('Outra pessoa mudou este capítulo enquanto você escrevia. O texto dela ficou num capítulo ao lado.');
          }
          d.gravar(id, { dados: dd }, null, null, { cas: true, base: b && { rev: b.rev, dados: b.dados } });
          basesEd.set(id, { rev: Math.max(l.rev || 0, b ? b.rev : 0), dados: dd });
        }
      }
    }
    // o que está escrito no editor e ainda não subiu: sobe já
    function salvarJa() {
      clearTimeout(tSalvar);
      if (!pendente) return;
      const p = pendente; pendente = null;
      const c = capitulos().find(x => x.id === p.id);
      if (c) gravar(p.id, Object.assign(c, p.campos));
    }
    function agendar(id, campos) {
      pendente = { id, campos: Object.assign(pendente && pendente.id === id ? pendente.campos : {}, campos) };
      clearTimeout(tSalvar); tSalvar = setTimeout(salvarJa, 700);
    }
    function novo() {
      salvarJa();
      if (soLer()) return;
      const cs = capitulos();
      const camp = filtro.camp !== '*' && filtro.camp !== 'mundo' ? filtro.camp : filtro.camp === 'mundo' ? null : campDaVista();
      const id = cad === 'grupo' ? PRE_G + novoId() + (camp ? '@' + camp : '') : preMeu() + novoId();
      const pcs = personagens();
      gravar(id, { t: 'Capítulo ' + (cs.length + 1), tags: filtro.tag ? [filtro.tag] : [], camp, html: '', pc: filtro.pc || (cad === 'meu' && !eMestre() && pcs.length === 1 ? pcs[0].id : null), ord: cs.reduce((m, c) => Math.max(m, c.ord), 0) + 1 }, true);
      atual = id; gravarUi(); pintar();
      const t = painel.querySelector('#nt-tit'); if (t) { t.focus(); t.select(); }
    }
    function apagar(c) {
      salvarJa();
      confirmar('Apagar o capítulo “' + c.t + '”?', 'O texto dele sai do bloco de notas. Dá para desfazer logo depois.', 'Apagar', () => apagarJa(c));
    }
    function apagarJa(c) {
      const copia = Object.assign({}, c), d = D();
      if (!d) return;
      // (quem joga não apaga a linha no banco: o capítulo fica marcado como apagado, sem o texto, e some da lista)
      // (lote 124) a marca de apagado guarda o texto junto (a auditoria do site lê o que foi apagado)
      if (eMestre()) d.apagar(c.id);
      else { const l = d.pegar(c.id); d.gravar(c.id, { dados: Object.assign({}, l && l.dados && typeof l.dados === 'object' ? l.dados : {}, { v: 1, apagada: true, em: Date.now() }) }); }
      if (atual === c.id) atual = null;
      gravarUi(); pintar();
      toast('O capítulo “' + c.t + '” saiu do bloco de notas.', 'Desfazer', () => { gravar(copia.id, copia); atual = copia.id; gravarUi(); pintar(); });
    }
    function cmd(nome, arg) {
      const ed = painel.querySelector('#nt-texto');
      if (!ed) return;
      ed.focus();
      try { document.execCommand(nome, false, arg || null); } catch (e) { /* o navegador sem o comando */ }
      ed.dispatchEvent(new Event('input'));
    }
    function pintar() {
      if (painel.hidden) return;
      const ed0 = painel.querySelector('#nt-texto'), focoNoTexto = ed0 && document.activeElement === ed0;
      const vistos = visiveis(), todas = capitulos();       // (não "lista": esse nome é o da lista do @ e do #, que o blur do texto confere)
      if (atual && !todas.some(c => c.id === atual)) atual = null;
      if (!atual && vistos.length) atual = vistos[0].id;
      const c = todas.find(x => x.id === atual) || null;
      const tags = [...new Set(todas.flatMap(x => x.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
      const camps = campanhas(), pcs = personagens(), ler = soLer(), jogs = jogadores();
      assPcs = JSON.stringify(pcs);
      if (filtro.pc && !pcs.some(x => x.id === filtro.pc)) filtro.pc = '';
      const nomePc = id => { const x = pcs.find(y => y.id === id); return x ? x.nome : null; };
      // (lote 52) os cadernos
      const abaCad = (k, txt) => h('button', { type: 'button', class: 'nt-cad' + (cad === k ? ' on' : ''), 'data-cad': k, 'aria-pressed': String(cad === k), text: txt, onclick: () => trocarCad(k) });
      const cads = h('div', { class: 'nt-cads', role: 'group', 'aria-label': 'Cadernos' }, abaCad('meu', aud() ? 'Do mestre' : 'Meu caderno'), abaCad('grupo', 'Do grupo'), eMestre() ? abaCad('jog', 'Dos jogadores') : null);
      const so = painel.querySelector('#nt-so');
      if (so) so.textContent = aud() ? 'auditoria · só leitura' : cad === 'grupo' ? 'o grupo todo vê e escreve' : cad === 'jog' ? 'só para ler' : eMestre() ? 'só você vê' : 'você e o mestre veem';
      // a lista e os filtros (o editor só é refeito quando o capítulo troca ou quando ninguém está escrevendo nele)
      const topo = h('div', { class: 'nt-topo' }, cads,
        cad === 'jog' ? h('div', { class: 'nt-l' }, jogs.length ? h('select', { id: 'nt-jog', 'aria-label': 'O caderno de qual jogador', onchange: e => { jogSel = e.target.value; atual = null; filtro.pc = ''; gravarUi(); pintar(); } },
          jogs.map(x => h('option', { value: x.usuario_id, text: (x.nome || 'Jogador') + (x.cargo === 'auxiliar' ? ' (auxiliar)' : '') + (aud() && x.usuario_id === eu() ? ' (você)' : '') }))) : h('span', { class: 'nt-so', text: 'Ainda não há jogadores nesta mesa.' })) : null,
        h('div', { class: 'nt-l' },
          h('input', { type: 'search', class: 'nt-busca', id: 'nt-busca', placeholder: 'Buscar nas notas…', value: filtro.q, 'aria-label': 'Buscar nas notas', oninput: e => { filtro.q = e.target.value; gravarUi(); pintarLista(); } }),
          camps.length ? h('select', { id: 'nt-camp', 'aria-label': 'Filtrar por campanha', onchange: e => { filtro.camp = e.target.value; gravarUi(); pintar(); } },
            h('option', { value: '*', text: 'Todas' }), h('option', { value: 'mundo', text: 'Do mundo' }), camps.map(x => h('option', { value: x.id, text: x.nome }))) : null,
          pcs.length ? h('select', { id: 'nt-pc', 'aria-label': 'Filtrar por personagem', onchange: e => { filtro.pc = e.target.value; gravarUi(); pintar(); } },
            h('option', { value: '', text: 'Todos os personagens' }), pcs.map(x => h('option', { value: x.id, text: x.nome }))) : null,
          ler ? null : h('button', { type: 'button', class: 'btn pri sm', id: 'nt-novo', text: '+ Capítulo', onclick: novo }),
          !ler && eMestre() && cad === 'meu' ? h('button', { type: 'button', class: 'btn sm', id: 'nt-colar', title: 'Cole o seu txt: o site separa em capítulos e mostra antes de criar', text: 'Colar txt', onclick: janelaColar }) : null),
        tags.length ? h('div', { class: 'nt-tags', role: 'group', 'aria-label': 'Filtrar por tag' }, tags.map(t => h('button', { type: 'button', class: 'nt-tag' + (filtro.tag === t ? ' on' : ''), 'aria-pressed': String(filtro.tag === t), text: t, onclick: () => { filtro.tag = filtro.tag === t ? '' : t; gravarUi(); pintar(); } }))) : null,
        h('ul', { class: 'nt-lista', id: 'nt-lista' }));
      const corpo = c ? h('div', { class: 'nt-ed', 'data-cap': c.id },
        c.apag ? h('p', { class: 'nt-apag', id: 'nt-apag', text: (c.apag === 'linha' ? 'Capítulo apagado' : 'Capítulo apagado por quem escreveu') + (c.apagEm ? ' em ' + quando(c.apagEm) : '') + '.'
          + (c.apag === 'marca' && !c.html && !c.tags.length && c.t === 'Sem título' ? ' Foi apagado antes de o site guardar o texto dos apagados: não há o que mostrar.' : '') }) : null,
        h('input', { class: 'nt-tit', id: 'nt-tit', value: c.t, maxlength: String(MAX_TIT), readonly: ler, 'aria-label': 'Título do capítulo', oninput: e => { agendar(c.id, { t: e.target.value.trim() || 'Sem título' }); pintarLista(); } }),
        h('div', { class: 'nt-l' },
          h('input', { class: 'nt-tagsin', id: 'nt-tagsin', value: c.tags.join(', '), readonly: ler, placeholder: 'tags, separadas por vírgula', 'aria-label': 'Tags do capítulo', onchange: e => { agendar(c.id, { tags: lerTags(e.target.value) }); salvarJa(); pintar(); } }),
          camps.length && cad !== 'grupo' ? h('select', { id: 'nt-capcamp', disabled: ler, 'aria-label': 'Campanha do capítulo', onchange: e => { agendar(c.id, { camp: e.target.value || null }); salvarJa(); pintar(); } },
            h('option', { value: '', text: 'Do mundo' }), camps.map(x => h('option', { value: x.id, text: x.nome }))) : null,
          camps.length && cad === 'grupo' ? h('span', { class: 'nt-so', id: 'nt-capcampg', title: 'O caderno do grupo fica na campanha em que nasceu', text: c.camp ? nomeCamp(c.camp) : 'do mundo' }) : null,
          pcs.length ? h('select', { id: 'nt-cappc', disabled: ler, 'aria-label': 'Personagem do capítulo', onchange: e => { agendar(c.id, { pc: e.target.value || null }); salvarJa(); pintar(); } },
            h('option', { value: '', text: 'Sem personagem' }), pcs.map(x => h('option', { value: x.id, text: x.nome }))) : null),
        ler ? null : h('div', { class: 'nt-bar', role: 'toolbar', 'aria-label': 'Formatação' },
          [['bold', null, 'N', 'Negrito'], ['italic', null, 'I', 'Itálico'], ['formatBlock', 'h3', 'T', 'Título'], ['formatBlock', 'p', '¶', 'Texto'], ['insertUnorderedList', null, '•', 'Lista'], ['insertOrderedList', null, '1.', 'Lista numerada']]
            .map(([k, a, txt, nome]) => h('button', { type: 'button', class: 'nt-b nt-b-' + k + (a ? '-' + a : ''), title: nome, 'aria-label': nome, text: txt, onmousedown: e => e.preventDefault(), onclick: () => cmd(k, a) })),
          eMestre() && cad === 'meu' ? h('button', { type: 'button', class: 'nt-b nt-b-txt', id: 'nt-secoes', title: 'Põe as quatro partes: Plano da próxima sessão, Durante o jogo, Estado dos personagens, Segredos do mundo', text: '+ Seções', onmousedown: e => e.preventDefault(), onclick: () => inserirSecoes() }) : null,
          eMestre() && cad === 'meu' ? h('button', { type: 'button', class: 'nt-b nt-b-txt', id: 'nt-versoes', title: 'O texto de antes: as versões guardadas e a cópia deste aparelho', text: 'Versões', onclick: () => janelaVersoes(c) }) : null,
          h('span', { class: 'nt-letra', role: 'group', 'aria-label': 'Tamanho da letra' },
            h('button', { type: 'button', class: 'nt-b nt-b-txt', id: 'nt-menos', title: 'Letra menor', 'aria-label': 'Letra menor', text: 'A−', onmousedown: e => e.preventDefault(), onclick: () => letra(-1) }),
            h('button', { type: 'button', class: 'nt-b nt-b-txt nt-letra-v', id: 'nt-letra', title: 'Voltar ao tamanho normal', 'aria-label': 'Voltar a letra ao tamanho normal', text: '100%', onmousedown: e => e.preventDefault(), onclick: () => letra(0) }),
            h('button', { type: 'button', class: 'nt-b nt-b-txt', id: 'nt-mais', title: 'Letra maior', 'aria-label': 'Letra maior', text: 'A+', onmousedown: e => e.preventDefault(), onclick: () => letra(1) })),
          h('span', { class: 'nt-salvo', id: 'nt-salvo', text: 'salva sozinho' }),
          h('button', { type: 'button', class: 'nt-b nt-x', id: 'nt-apagar', title: 'Apagar este capítulo', 'aria-label': 'Apagar este capítulo', text: 'Apagar', onclick: () => apagar(c) })),
        h('div', { class: 'nt-texto', id: 'nt-texto', contenteditable: ler ? 'false' : 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Texto do capítulo',
          oninput: e => { ultimaTecla = Date.now(); agendar(c.id, { html: limpar(e.target.innerHTML) }); conferirGatilho(e.target); },
          onkeydown: teclaLista, onclick: e => { const a = e.target.closest && e.target.closest('a.nt-ref'); if (a) { e.preventDefault(); seguir(a); } else fecharLista(); },
          onpaste: e => { const t = e.clipboardData && e.clipboardData.getData('text/html'); if (t) { e.preventDefault(); document.execCommand('insertHTML', false, limpar(t)); } },
          onblur: () => { salvarJa(); setTimeout(() => { if (!lista || !lista.contains(document.activeElement)) fecharLista(); }, 150); } }))
        : h('div', { class: 'nt-vazio' }, h('p', { text: todas.length ? 'Nenhum capítulo com este filtro.'
          : cad === 'grupo' ? 'O caderno do grupo está vazio. O que for escrito aqui, todos do grupo leem e mudam: as pistas, os nomes dos NPCs, o que falta fazer…'
          : cad === 'jog' ? (jogSel ? 'Este jogador ainda não escreveu nada no caderno dele.' : 'Escolha um jogador.')
          : aud() ? 'O mestre ainda não escreveu nada no caderno dele.'
          : eMestre() ? 'O bloco de notas está vazio. Crie o primeiro capítulo (ou assunto): os planos da sessão, os segredos, os NPCs…'
          : 'O seu caderno está vazio. Anote o que o seu personagem descobriu, as suspeitas, os nomes e os planos. Você e o mestre leem.' }));
      const mesmo = ed0 && painel.querySelector('.nt-ed') && painel.querySelector('.nt-ed').dataset.cap === (c && c.id);
      const corpoVelho = painel.querySelector('#nt-corpo');
      painel.querySelector('#nt-filtros').replaceChildren(topo);
      // (lote 52) no caderno do grupo, o que outro escreveu entra mesmo com o cursor no texto, se você parou de digitar
      const trocarFocado = mesmo && focoNoTexto && cad === 'grupo' && !pendente && Date.now() - ultimaTecla > 2500 && c && limpar(ed0.innerHTML) !== limpar(c.html);
      if (!(mesmo && focoNoTexto) || trocarFocado) {
        corpoVelho.replaceChildren(corpo);
        const ed = corpoVelho.querySelector('#nt-texto');
        if (ed && c) { ed.innerHTML = limpar(c.html); const lc = D() && D().pegar(c.id); if (lc && !lc.apagado) basesEd.set(c.id, { rev: lc.rev || 0, dados: lc.dados }); }
        const sc = corpoVelho.querySelector('#nt-capcamp'); if (sc && c) sc.value = c.camp || '';
        const sp = corpoVelho.querySelector('#nt-cappc'); if (sp && c) sp.value = c.pc || '';
        if (trocarFocado && ed) { ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r); }
      }
      const fc = painel.querySelector('#nt-camp'); if (fc) fc.value = filtro.camp;
      const fp = painel.querySelector('#nt-pc'); if (fp) fp.value = filtro.pc;
      const fj = painel.querySelector('#nt-jog'); if (fj && jogSel) fj.value = jogSel;
      const edAgora = painel.querySelector('#nt-texto'); if (edAgora) renomearRefs(edAgora);      // (lote 27) os nomes de agora nos links
      aplicarLetra();      // (lote 377)
      pintarLista();
    }
    function pintarLista() {
      const ul = painel.querySelector('#nt-lista');
      if (!ul) return;
      const pcs = personagens(), nomePc = id => { const x = pcs.find(y => y.id === id); return x ? x.nome : null; };
      const autor = id => { if (!id) return 'por quem mestra'; if (id === eu()) return 'por você'; const m = (mesas.atual && mesas.atual.membros || []).find(x => x.usuario_id === id); return m ? 'por ' + m.nome : null; };
      const cv = campDaVista(), lista = visiveis();
      ul.replaceChildren(...lista.map(c => {
        const t = pendente && pendente.id === c.id && pendente.campos.t ? pendente.campos.t : c.t;
        return h('li', null, h('button', { type: 'button', class: 'nt-cap' + (c.id === atual ? ' on' : '') + (c.apag ? ' apag' : ''), 'data-cap': c.id, 'aria-current': c.id === atual ? 'true' : null, onclick: () => { salvarJa(); atual = c.id; gravarUi(); pintar(); } },
          h('b', { text: t }), h('small', { text: [c.apag ? 'apagado' : null, c.camp ? (c.camp === cv ? nomeCamp(c.camp) + ' (em vista)' : nomeCamp(c.camp)) : 'do mundo', c.pc ? nomePc(c.pc) : null, cad === 'grupo' ? autor(c.dono) : null, c.tags.join(' · ')].filter(Boolean).join(' · ') })));
      }));
    }
    /* ---- (lote 27) o @ e o # ---- */
    let ind = null, pedidoInd = null, lista = null, gat = null;      // gat: { no, ini, fim, k, q, res, sel }
    function obterIndice() {
      if (ind) return Promise.resolve(ind);
      if (!pedidoInd) pedidoInd = Promise.resolve(typeof o.indice === 'function' ? o.indice() : []).then(l => { ind = Array.isArray(l) ? l : []; pedidoInd = null; return ind; }, () => { pedidoInd = null; return []; });
      return pedidoInd;
    }
    let tInd = 0;
    dados.on('muda', () => { clearTimeout(tInd); tInd = setTimeout(() => { ind = null; }, 300); });
    // o nome de agora em cada link do texto (o que não existe mais fica cinza, com o nome antigo)
    function renomearRefs(ed) {
      if (!ed.querySelector('a.nt-ref')) return;
      obterIndice().then(l => {
        const por = new Map(l.map(it => [chaveAlvo(it.aba, it.alvo), it]));
        for (const a of ed.querySelectorAll('a.nt-ref')) {
          let alvo = null; try { alvo = JSON.parse(a.getAttribute('data-alvo')); } catch (e) { /* inválido */ }
          const it = alvo && por.get(chaveAlvo(a.getAttribute('data-aba'), alvo)), k = a.getAttribute('data-k');
          a.classList.toggle('morta', !it);
          a.title = it ? 'Ir para ' + it.nome + ' (' + it.sub + ')' : 'Não existe mais (ou não dá para abrir daqui)';
          if (it && a.textContent !== k + it.nome) a.textContent = k + it.nome;
        }
      });
    }
    function seguir(a) {
      if (a.classList.contains('morta')) { toast('Isso não existe mais (ou não dá para abrir daqui).'); return; }
      let alvo = null; try { alvo = JSON.parse(a.getAttribute('data-alvo')); } catch (e) { return; }
      salvarJa();
      ir(a.getAttribute('data-aba'), alvo);
    }
    // o @ ou o # logo antes do cursor (no começo ou depois de um espaço), com o que veio depois dele
    function conferirGatilho(ed) {
      const s = window.getSelection();
      if (!s || !s.rangeCount || !s.isCollapsed) { fecharLista(); return; }
      const no = s.anchorNode, off = s.anchorOffset;
      if (!no || no.nodeType !== 3 || !ed.contains(no)) { fecharLista(); return; }
      const antes = no.nodeValue.slice(0, off), m = /(^|[\s(\u00a0])([@#])([^@#\n]{0,40})$/u.exec(antes);
      if (!m || /\s{2}|^\s/.test(m[3])) { fecharLista(); return; }
      const ini = m.index + m[1].length;
      gat = { no, ini, fim: off, k: m[2], q: m[3], res: [], sel: 0 };
      obterIndice().then(l => {
        if (!gat || gat.no !== no) return;
        const doTipo = it => (gat.k === '@' ? it.tipo === 'ficha' : it.tipo !== 'ficha' && it.tipo !== 'item' && !(it.tipo === 'nota' && it.alvo.cap === atual));
        const base = l.filter(doTipo);
        gat.res = gat.q.trim() ? (typeof o.buscar === 'function' ? o.buscar(base, gat.q, 8) : []) : base.slice(0, 8);
        if (!gat.res.length && /\s$/.test(gat.q)) { fecharLista(); return; }
        gat.sel = 0; pintarListaRef();
      });
    }
    function pintarListaRef() {
      if (!gat) return;
      if (!lista) { lista = h('div', { class: 'nt-sug', role: 'listbox', 'aria-label': 'Ligar a…' }); document.body.append(lista); }
      lista.replaceChildren(...(gat.res.length ? gat.res.map((it, i) => h('button', { type: 'button', class: 'nt-sug-i' + (i === gat.sel ? ' on' : ''), role: 'option', 'aria-selected': String(i === gat.sel),
        onmousedown: e => e.preventDefault(), onclick: () => escolher(i) }, h('b', { text: it.nome }), h('small', { text: it.sub })))
        : [h('p', { class: 'nt-sug-v', text: gat.k === '@' ? 'Nenhuma ficha com esse nome.' : 'Nada com esse nome.' })]),
        h('p', { class: 'nt-sug-p', text: gat.k === '@' ? '@ fichas e NPCs · ↑↓ e Enter' : '# cenas, lugares, habilidades, tags, capítulos · ↑↓ e Enter' }));
      const r = document.createRange(); r.setStart(gat.no, gat.ini); r.setEnd(gat.no, gat.fim);
      const q = r.getBoundingClientRect(), alt = lista.offsetHeight;
      lista.style.left = Math.max(8, Math.min(innerWidth - lista.offsetWidth - 8, q.left)) + 'px';
      lista.style.top = (q.bottom + 6 + alt > innerHeight ? Math.max(8, q.top - alt - 6) : q.bottom + 6) + 'px';
    }
    function fecharLista() { gat = null; if (lista) { lista.remove(); lista = null; } }
    function teclaLista(e) {
      if (!gat || !lista) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (gat.res.length) { gat.sel = (gat.sel + (e.key === 'ArrowDown' ? 1 : gat.res.length - 1)) % gat.res.length; pintarListaRef(); } }
      else if ((e.key === 'Enter' || e.key === 'Tab') && gat.res.length) { e.preventDefault(); escolher(gat.sel); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharLista(); }
    }
    function escolher(i) {
      const g = gat, it = g && g.res[i], ed = painel.querySelector('#nt-texto');
      if (!it || !ed || !g.no.isConnected) { fecharLista(); return; }
      const r = document.createRange(); r.setStart(g.no, g.ini); r.setEnd(g.no, Math.min(g.fim, g.no.nodeValue.length));
      r.deleteContents();
      const a = refDe(g.k, it.aba, it.alvo, g.k + it.nome), esp = document.createTextNode('\u00a0');
      a.title = 'Ir para ' + it.nome + ' (' + it.sub + ')';
      r.insertNode(esp); r.insertNode(a);
      const s = window.getSelection(), c = document.createRange(); c.setStart(esp, 1); c.collapse(true); s.removeAllRanges(); s.addRange(c);
      fecharLista();
      ed.focus();
      ed.dispatchEvent(new Event('input'));
    }
    // (lote 52) trocar de caderno
    function trocarCad(k) {
      salvarJa();
      if (k === 'jog' && !eMestre()) k = 'meu';
      cad = k; atual = null; filtro = { q: '', tag: '', camp: '*', pc: '' };
      if (k === 'jog' && !jogadores().some(x => x.usuario_id === jogSel)) jogSel = jogadores().length ? jogadores()[0].usuario_id : null;
      gravarUi(); pintar();
    }
    const cadDe = id => (id.startsWith(PRE_G) ? ['grupo', null] : id.startsWith(PRE) || id.startsWith(PRE_J + eu() + ':') ? ['meu', null] : id.startsWith(PRE_J) ? ['jog', id.slice(PRE_J.length).split(':')[0]] : ['meu', null]);
    // (lote 27) a busca rápida e os links levam a um capítulo
    function abrirCap(id) {
      if (!mesas.atual) return;
      salvarJa();
      const [k, j] = cadDe(id);
      if (k === 'jog' && !eMestre()) return;
      cad = k; if (j) jogSel = j;
      if (!capitulos().some(c => c.id === id)) { toast('Esse capítulo não existe mais.'); return; }
      atual = id;
      if (!visiveis().some(c => c.id === id)) filtro = { q: '', tag: '', camp: '*', pc: '' };
      gravarUi();
      if (painel.hidden) abrir(true); else pintar();
      const ed = painel.querySelector('#nt-texto'); if (ed) ed.focus();
    }
    function abrir(v) {
      if (v && !mesas.atual) return;
      if (!v) salvarJa();
      painel.hidden = !v;
      botao.setAttribute('aria-pressed', String(!painel.hidden));
      guarda.gravar('tinycats:notas-aberto', v ? '1' : '0');
      if (v) buscarApagadas();
      if (v) { const u = lerUi(); atual = u.atual || null; filtro = Object.assign({ q: '', tag: '', camp: '*', pc: '' }, u.filtro || {}); cad = u.cad === 'grupo' || (u.cad === 'jog' && eMestre()) ? u.cad : 'meu'; jogSel = u.jogSel || null; if (cad === 'jog' && !jogadores().some(x => x.usuario_id === jogSel)) jogSel = jogadores().length ? jogadores()[0].usuario_id : null; pintar(); }
    }
    // (lote 124) os capítulos que quem mestra apagou: só na auditoria, direto do banco
    function buscarApagadas() {
      clearTimeout(tApag);
      if (!aud() || typeof dados.notasApagadas !== 'function') { apagadasBanco = []; return; }
      const mesa = mesas.atual.id;
      dados.notasApagadas().then(l => { if (!mesas.atual || mesas.atual.id !== mesa || !aud()) return; apagadasBanco = Array.isArray(l) ? l : []; if (!painel.hidden) pintar(); },
        e => { console.error(e); toast('Não deu para ler os capítulos apagados agora.'); });
    }
    function mesaMudou() {
      salvarJa();
      apagadasBanco = [];
      botao.hidden = !mesas.atual;                 // (lote 52) numa mesa, todos têm o bloco (quem joga, o caderno dele e o do grupo)
      // (lote 218) para quem mestra, o botão diz "Caderno" e ao lado vem o "Anotar"
      const m = !!mesas.atual && eMestre(), rot = botao.querySelector('.nt-rot');
      botao.classList.toggle('rotulado', m); if (rot) rot.hidden = !m;
      botao.title = m ? 'O Caderno do mestre' : 'Bloco de notas';
      if (botaoAnotar) botaoAnotar.hidden = !m;
      if (!mesas.atual) { painel.hidden = true; botao.setAttribute('aria-pressed', 'false'); return; }
      if (cad === 'jog' && !eMestre()) cad = 'meu';
      const d = D();
      if (d) d.pronta.then(() => { if (!painel.hidden) pintar(); }, () => {});
      if (guarda.ler('tinycats:notas-aberto') === '1') abrir(true);
    }

    /* ---- (lote 218) o Caderno do mestre ---- */
    const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // tela cheia ou pequena (lembrado neste aparelho)
    function tela(cheia) {
      painel.classList.toggle('cheia', !!cheia);
      const b = painel.querySelector('#nt-cheia');
      if (b) { b.setAttribute('aria-pressed', String(!!cheia)); b.title = cheia ? 'Tela pequena' : 'Tela cheia'; b.setAttribute('aria-label', b.title); b.textContent = cheia ? '⤡ Tela pequena' : '⤢ Tela cheia'; }
      const n = painel.querySelector('#nt-nome'); if (n) n.textContent = eMestre() ? 'Caderno' : 'Bloco de notas';
      guarda.gravar('tinycats:notas-cheia', cheia ? '1' : '0');
    }
    /* (lote 377) o tamanho da letra do texto (A− e A+), lembrado neste aparelho: de 14 até o dobro */
    const LETRAS = [14, 16, 18, 21, 24, 28];
    const letraAgora = () => { const n = Number(guarda.ler('tinycats:notas-letra')); return LETRAS.includes(n) && n !== 14 ? n : 0; };
    function letra(passo) {
      const at = letraAgora() || 14, i = LETRAS.indexOf(at);
      const n = passo === 0 ? 0 : LETRAS[Math.max(0, Math.min(LETRAS.length - 1, i + passo))];
      guarda.gravar('tinycats:notas-letra', n && n !== 14 ? String(n) : '');
      aplicarLetra();
    }
    function aplicarLetra() {
      const n = letraAgora();
      if (n) painel.style.setProperty('--nt-fs', n + 'px'); else painel.style.removeProperty('--nt-fs');
      const m = painel.querySelector('#nt-menos'), M = painel.querySelector('#nt-mais'), v = painel.querySelector('#nt-letra');
      if (m) m.disabled = !n;
      if (M) M.disabled = n === LETRAS[LETRAS.length - 1];
      if (v) v.textContent = Math.round((n || 14) / 14 * 100) + '%';
    }
    const SECOES = ['Plano da próxima sessão', 'Durante o jogo', 'Estado dos personagens', 'Segredos do mundo'];
    const htmlSecoes = () => SECOES.map(t => '<h3>' + t + '</h3><p><br></p>').join('');
    function inserirSecoes() {
      const ed = painel.querySelector('#nt-texto'); if (!ed) return;
      ed.focus();
      const vazio = !textoDe(ed.innerHTML);
      if (vazio) { ed.innerHTML = htmlSecoes(); ed.dispatchEvent(new Event('input')); }
      else { try { document.execCommand('insertHTML', false, htmlSecoes()); } catch (e) { ed.innerHTML += htmlSecoes(); } ed.dispatchEvent(new Event('input')); }
    }
    // a cópia deste aparelho: a última de cada capítulo do mestre (os 30 mais recentes), para a internet que cai
    const chaveCopia = () => 'tinycats:caderno-copia:' + (mesas.atual ? mesas.atual.id : '');
    function lerCopias() { try { return JSON.parse(guarda.ler(chaveCopia()) || '{}') || {}; } catch (e) { return {}; } }
    function guardarCopia(id, dd) {
      try {
        const c = lerCopias(); c[id] = { t: dd.t, html: dd.html, em: dd.em };
        const ids = Object.keys(c).sort((a, b) => (c[b].em || 0) - (c[a].em || 0));
        for (const k of ids.slice(30)) delete c[k];
        guarda.gravar(chaveCopia(), JSON.stringify(c));
      } catch (e) { /* sem espaço neste aparelho */ }
    }
    // as versões: o texto como estava, a cada 10 minutos de escrita (até 20), no documento notasv:<id> (só o mestre)
    const idVersoes = id => 'notasv:' + id.slice(PRE.length);
    const versoesDe = id => { const d = D(), l = d && d.pegar(idVersoes(id)); return l && !l.apagado && l.dados && Array.isArray(l.dados.l) ? l.dados.l : []; };
    const ultimoGuardado = new Map();               // capítulo → o html que entrou na última versão (nesta sessão)
    function guardarVersao(id, dd, forcar) {
      const d = D(); if (!d || !eMestre()) return;
      const l = versoesDe(id), u = l[0];
      if (!dd.html || (u && u.html === dd.html) || ultimoGuardado.get(id) === dd.html) return;
      if (!forcar && u && Date.now() - (u.em || 0) < 10 * 60 * 1000) return;
      ultimoGuardado.set(id, dd.html);
      d.gravar(idVersoes(id), { dados: { v: 1, l: [{ em: Date.now(), t: dd.t, html: dd.html }].concat(l).slice(0, 20) }, vis: 'mestre' });
    }
    // uma janelinha por cima do caderno
    function sobre(titulo, ...conteudo) {
      fecharSobre();
      const fechar = h('button', { type: 'button', class: 'ib', 'aria-label': 'Fechar', text: '×', onclick: fecharSobre });
      const caixa = h('div', { class: 'nt-sobre', id: 'nt-sobre', role: 'dialog', 'aria-label': titulo }, h('div', { class: 'nt-sobre-c' }, h('div', { class: 'nt-sobre-h' }, h('strong', { text: titulo }), fechar), h('div', { class: 'nt-sobre-b' }, ...conteudo)));
      caixa.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharSobre(); } });
      painel.append(caixa); fechar.focus();
      return caixa;
    }
    function fecharSobre() { const x = painel.querySelector('#nt-sobre'); if (x) x.remove(); }
    function janelaVersoes(c) {
      salvarJa();
      const vs = versoesDe(c.id), cp = lerCopias()[c.id];
      const voltar = (html, rotulo) => {
        const agora = capitulos().find(x => x.id === c.id); if (!agora) return;
        guardarVersao(c.id, { t: agora.t, html: agora.html }, true);
        gravar(c.id, Object.assign({}, agora, { html }));
        fecharSobre(); pintar();
        toast('O capítulo voltou para ' + rotulo + '. O texto de antes ficou nas versões.');
      };
      const linha = (rotulo, html) => h('li', { class: 'nt-ver' }, h('div', {}, h('b', { text: rotulo }), h('small', { text: textoDe(html).slice(0, 140) || '(vazio)' })),
        h('button', { type: 'button', class: 'btn sm', text: 'Voltar para esta', onclick: () => voltar(html, rotulo) }));
      sobre('Versões de “' + c.t + '”',
        h('p', { class: 'nt-dica', text: 'O caderno guarda o texto como estava a cada 10 minutos de escrita (as 20 últimas) e, neste aparelho, a última cópia. Voltar guarda o de agora antes.' }),
        h('ul', { class: 'nt-vers' },
          cp && cp.html !== c.html ? linha('Cópia deste aparelho (' + quando(cp.em) + ')', cp.html) : null,
          vs.map(v => linha(quando(v.em), v.html))),
        !vs.length && !(cp && cp.html !== c.html) ? h('p', { class: 'nt-dica', text: 'Ainda não há versões deste capítulo. A primeira entra depois de 10 minutos de escrita.' }) : null);
    }
    /* "Colar txt": separa o texto em capítulos. É título a linha curta que está em MAIÚSCULAS, termina com ":",
       começa com "#" ou tem embaixo uma linha só de "=" ou "-". O resto vira o texto do capítulo de cima. */
    function separarTxt(txt) {
      const ls = String(txt || '').replace(/\r/g, '').split('\n'), out = [];
      const ehTitulo = (l, prox) => {
        const t = l.trim();
        if (!t || t.length > 70) return false;
        if (/^#{1,4}\s*\S/.test(t)) return true;
        if (prox != null && /^\s*(=){3,}\s*$|^\s*(-){3,}\s*$/.test(prox) && t.length <= 70) return true;
        if (/:$/.test(t) && t.split(/\s+/).length <= 8) return true;
        const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
        return letras.length >= 3 && letras === letras.toUpperCase() && t.split(/\s+/).length <= 8;
      };
      let cur = null;
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i], prox = ls[i + 1];
        if (/^\s*(=){3,}\s*$|^\s*(-){3,}\s*$/.test(l) && cur && !cur.corpo.length) continue;
        if (ehTitulo(l, prox)) {
          const t = l.trim().replace(/^#{1,4}\s*/, '').replace(/:$/, '').trim();
          cur = { t: t.charAt(0) + t.slice(1).toLowerCase() === t || t !== t.toUpperCase() ? t : t.charAt(0) + t.slice(1).toLowerCase(), corpo: [] };
          out.push(cur); continue;
        }
        if (!cur) { cur = { t: 'Do txt', corpo: [] }; out.push(cur); }
        cur.corpo.push(l);
      }
      return out.map(c => ({ t: c.t.slice(0, MAX_TIT) || 'Sem título', corpo: c.corpo.join('\n').replace(/^\n+|\n+$/g, '') })).filter(c => c.t || c.corpo);
    }
    const htmlDoTxt = corpo => String(corpo || '').split(/\n\s*\n/).map(par => '<p>' + par.split('\n').map(esc).join('<br>') + '</p>').join('') || '<p><br></p>';
    function janelaColar() {
      salvarJa();
      const area = h('textarea', { class: 'nt-colar', rows: '12', placeholder: 'Cole aqui o seu txt…', 'aria-label': 'O texto do txt' });
      const prev = h('div', { class: 'nt-prev' });
      let partes = [];
      const pintarPrev = () => {
        prev.replaceChildren(partes.length ? h('p', { class: 'nt-dica', text: 'O site achou ' + (partes.length === 1 ? '1 capítulo' : partes.length + ' capítulos') + '. Mude os títulos ou junte um capítulo com o de cima antes de criar.' }) : null,
          ...partes.map((pt, i) => h('div', { class: 'nt-prev-i' },
            h('input', { value: pt.t, maxlength: String(MAX_TIT), 'aria-label': 'Título do capítulo ' + (i + 1), oninput: e => { pt.t = e.target.value; } }),
            i ? h('button', { type: 'button', class: 'btn sm', text: 'Juntar com o de cima', onclick: () => { partes[i - 1].corpo += '\n\n' + pt.t + '\n' + pt.corpo; partes.splice(i, 1); pintarPrev(); } }) : null,
            h('small', { text: (pt.corpo.split('\n').filter(x => x.trim()).length) + ' linha(s): ' + pt.corpo.replace(/\s+/g, ' ').slice(0, 90) }))),
          partes.length ? h('div', { class: 'nt-l', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn pri sm', id: 'nt-colar-ok', text: 'Criar ' + (partes.length === 1 ? '1 capítulo' : partes.length + ' capítulos'), onclick: criar })) : null);
      };
      const criar = () => {
        const cs = capitulos(), camp = campDaVista(), ids = [];
        let ord = cs.reduce((m, c) => Math.max(m, c.ord), 0);
        for (const pt of partes) { const id = PRE + novoId(); ids.push(id); gravar(id, { t: (pt.t || 'Sem título').trim(), tags: ['txt'], camp, html: htmlDoTxt(pt.corpo), ord: ++ord, pc: null }, true); }
        fecharSobre();
        if (ids.length) { atual = ids[0]; filtro = { q: '', tag: '', camp: '*', pc: '' }; gravarUi(); pintar(); }
        toast((ids.length === 1 ? '1 capítulo criado' : ids.length + ' capítulos criados') + ' do seu txt (com a tag "txt").', 'Desfazer', () => { const d = D(); if (d) for (const id of ids) d.apagar(id); atual = null; gravarUi(); pintar(); });
      };
      sobre('Colar o meu txt', h('p', { class: 'nt-dica', text: 'Cole o texto inteiro. É título a linha curta em MAIÚSCULAS, que termina com ":" ou começa com "#". O resto vira o texto do capítulo.' }), area,
        h('div', { class: 'nt-l', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn sm', id: 'nt-separar', text: 'Separar em capítulos', onclick: () => { partes = separarTxt(area.value); pintarPrev(); } })), prev);
      area.focus();
    }
    // o dia de hoje (do relógio) e o capítulo da sessão de hoje
    const hojeK = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    /* anotar: uma linha com a hora no capítulo da sessão do dia ("Sessão de 30/11", criado sozinho). → o id. */
    function anotar(texto) {
      const t = String(texto || '').trim().slice(0, 1000);
      if (!t || !eMestre() || !D()) return null;
      salvarJa();
      const k = hojeK(), d = new Date(), hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      const cad0 = cad; cad = 'meu';
      let c = capitulos().find(x => x.sessao === k);
      const linha = '<p><b>' + hora + '</b> ' + esc(t) + '</p>';
      if (c) gravar(c.id, Object.assign({}, c, { html: (textoDe(c.html) ? c.html : '') + linha }));
      else {
        const id = PRE + novoId(), cs = capitulos();
        gravar(id, { t: 'Sessão de ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'), tags: ['sessão'], camp: campDaVista(), html: linha, ord: cs.reduce((m, x) => Math.max(m, x.ord), 0) + 1, pc: null, sessao: k }, true);
        c = { id };
      }
      cad = cad0;
      if (!painel.hidden && atual === c.id && cad === 'meu') { const ed = painel.querySelector('#nt-texto'); if (ed && document.activeElement !== ed) pintar(); }
      else if (!painel.hidden) pintarLista();
      return c.id;
    }
    /* (lote 374) Exportar rolagens do chat para o caderno do mestre.
       capitulosMeus(): [{ id, t }] do "Meu caderno" (o da sessão e o do plano também), na ordem da lista.
       exportar(linhas, alvo): linhas = [{ hora, texto, rol }] (rol: false = um texto do chat, sem risco antes); alvo = o id de um capítulo, ou { novo: 'Título' }.
       Põe um título pequeno com a data e uma linha por rolagem, no fim do capítulo. → o id (ou null). */
    function capitulosMeus() {
      if (!eMestre() || !D()) return [];
      const cad0 = cad; cad = 'meu';
      const l = capitulos().filter(c => !c.apag).sort((a, b) => a.ord - b.ord).map(c => ({ id: c.id, t: c.t }));
      cad = cad0;
      return l;
    }
    function exportar(linhas, alvo) {
      const ls = (Array.isArray(linhas) ? linhas : []).filter(x => x && String(x.texto || '').trim()).slice(0, 200);
      if (!ls.length || !eMestre() || !D() || !alvo) return null;
      salvarJa();
      const d = new Date(), dd = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
      const html = '<h4>Rolagens · ' + dd + '</h4>' + ls.map((x, i) => (i > 0 && x.rol !== false ? '<hr>' : '') + '<p>' + (x.hora ? '<b>' + esc(x.hora) + '</b> ' : '') + esc(String(x.texto).trim().slice(0, 600)) + '</p>').join('');      // (lote 375/376) um risco antes de cada rolagem nova; os textos (rol: false) ficam junto da rolagem de cima
      const cad0 = cad; cad = 'meu';
      let id = null;
      try {
        const cs = capitulos();
        if (typeof alvo === 'object' && alvo.novo != null) {
          const t = String(alvo.novo || '').trim().slice(0, MAX_TIT) || 'Rolagens';
          id = PRE + novoId();
          gravar(id, { t, tags: ['rolagens'], camp: campDaVista(), html, ord: cs.reduce((m, x) => Math.max(m, x.ord), 0) + 1, pc: null }, true);
        } else {
          const c = cs.find(x => x.id === alvo && !x.apag);
          if (!c) return null;
          id = c.id;
          gravar(c.id, Object.assign({}, c, { html: (textoDe(c.html) ? c.html + '<hr>' : '') + html }));
        }
      } finally { cad = cad0; }
      if (!painel.hidden && atual === id && cad === 'meu') { const ed = painel.querySelector('#nt-texto'); if (ed && document.activeElement !== ed) pintar(); }
      else if (!painel.hidden) pintarLista();
      return id;
    }
    /* abrirPlano(faixa): o capítulo "Próxima sessão" (o marcado como plano; criado com as seções, se não existe), em tela
       cheia; faixa: { texto, botoes: [{ texto, pri, acao }] } em cima do caderno (o passo a passo dos lembretes). */
    function abrirPlano(faixa) {
      if (!mesas.atual || !eMestre()) return false;
      salvarJa();
      cad = 'meu';
      let c = capitulos().find(x => x.plano);
      if (!c) {
        const id = PRE + novoId(), cs = capitulos();
        gravar(id, { t: 'Próxima sessão', tags: ['plano'], camp: campDaVista(), html: htmlSecoes(), ord: -1, pc: null, plano: 1 }, true);
        c = { id };
      }
      atual = c.id; filtro = { q: '', tag: '', camp: '*', pc: '' }; gravarUi();
      if (painel.hidden) abrir(true); else pintar();
      tela(true);
      mostrarFaixa(faixa);
      return true;
    }
    function mostrarFaixa(faixa) {
      const f = painel.querySelector('#nt-faixa'); if (!f) return;
      if (!faixa) { f.hidden = true; f.replaceChildren(); return; }
      f.replaceChildren(h('span', { text: faixa.texto || '' }), ...(faixa.botoes || []).map(b => h('button', { type: 'button', class: 'btn sm' + (b.pri ? ' pri' : ''), text: b.texto, onclick: () => { salvarJa(); mostrarFaixa(null); b.acao(); } })));
      f.hidden = false;
    }
    painel.append(h('div', { class: 'nt-h' }, h('strong', { id: 'nt-nome', text: 'Bloco de notas' }), h('span', { class: 'nt-so', id: 'nt-so', text: 'só você vê' }),
      h('button', { type: 'button', class: 'btn sm nt-cheia', id: 'nt-cheia', title: 'Tela cheia', 'aria-label': 'Tela cheia', 'aria-pressed': 'false', text: '⤢ Tela cheia', onclick: () => tela(!painel.classList.contains('cheia')) }),
      h('button', { type: 'button', class: 'ib nt-fechar', id: 'nt-fechar', title: 'Fechar o bloco de notas', 'aria-label': 'Fechar o bloco de notas', text: '×', onclick: () => { abrir(false); botao.focus(); } })),
      h('div', { class: 'nt-faixa', id: 'nt-faixa', hidden: true }), h('div', { id: 'nt-filtros' }), h('div', { class: 'nt-corpo', id: 'nt-corpo' }));
    botao.addEventListener('click', () => abrir(painel.hidden));
    mesas.on('muda', mesaMudou);
    let tPcs = 0, assPcs = '';
    dados.on('muda', (col, l, origem) => {
      // (lote 52) os personagens do filtro: só redesenha quando a lista de nomes muda (o HP do combate não mexe no bloco)
      if (col === 'personagens') { if (!painel.hidden) { clearTimeout(tPcs); tPcs = setTimeout(() => { const ass = JSON.stringify(personagens()); if (ass !== assPcs) { assPcs = ass; pintar(); } }, 400); } return; }
      if (col !== 'documentos' || !l || typeof l.id !== 'string' || !l.id.startsWith('notas') || painel.hidden) return;
      if (l.id.startsWith('notasv:')) return;                  // (lote 218) as versões não mudam a tela
      if (aud() && l.apagado) { clearTimeout(tApag); tApag = setTimeout(buscarApagadas, 1500); }      // (lote 124) alguém apagou um capítulo
      if (origem === 'local') { const s = painel.querySelector('#nt-salvo'); if (s) s.textContent = 'salvando…'; return; }
      pintar();                                                // (outro aparelho, ou alguém do grupo, mexeu)
    });
    dados.on('pendentes', n => { const s = painel.querySelector('#nt-salvo'); if (s && !n) s.textContent = 'salvo'; });
    window.addEventListener('pagehide', salvarJa);
    document.addEventListener('visibilitychange', () => { if (document.hidden) salvarJa(); });
    // (lote 218) "Anotar": uma linha com a hora no capítulo da sessão de hoje, sem abrir o caderno
    function popAnotar() {
      const velho = document.getElementById('anotar-pop'); if (velho) { velho.remove(); return; }
      const r = botaoAnotar.getBoundingClientRect();
      const inp = h('input', { type: 'text', maxlength: '1000', placeholder: 'O que aconteceu? (Enter guarda)', 'aria-label': 'Anotar no caderno' });
      const pop = h('div', { class: 'anotar-pop', id: 'anotar-pop', role: 'dialog', 'aria-label': 'Anotar no caderno' }, inp,
        h('small', { text: 'Vai para o capítulo "Sessão de ' + new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + '", com a hora. Esc fecha.' }));
      pop.style.top = Math.round(r.bottom + 6) + 'px';
      pop.style.left = Math.max(10, Math.min(window.innerWidth - 430, Math.round(r.left - 200))) + 'px';
      const fechar = () => { pop.remove(); document.removeEventListener('mousedown', fora, true); };
      const fora = e => { if (!pop.contains(e.target) && e.target !== botaoAnotar && !botaoAnotar.contains(e.target)) fechar(); };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); fechar(); botaoAnotar.focus(); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const t = inp.value.trim(); if (!t) return;
          if (anotar(t)) { inp.value = ''; toast('Anotado no caderno da sessão de hoje.'); }
          else toast('Não deu para anotar agora.');
        }
      });
      document.body.append(pop);
      document.addEventListener('mousedown', fora, true);
      inp.focus();
    }
    if (botaoAnotar) botaoAnotar.addEventListener('click', popAnotar);
    mesaMudou();
    tela(guarda.ler('tinycats:notas-cheia') === '1');
    mesas.on('muda', () => tela(painel.classList.contains('cheia')));
    return { abrir, salvarJa, limpar, abrirCap, anotar, abrirPlano, mostrarFaixa, tela, separarTxt, eMestre, capitulosMeus, exportar };
  }
  (window.TC || (window.TC = {})).notas = { iniciar, limpar };
})();
