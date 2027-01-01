/* Tiny Cats · Baralho (lote 526; antes, lote 105): a página da Cartomante.
   A coleção (as cartas que o mestre deu: habilidades da ficha com ct), o deck que o jogador monta (ficha.deck.d), as
   combinações que ele conhece e a leitura fora da luta. A mão e as jogadas ficam nas Cenas. As regras são de tc/cartas.js;
   o significado de cada arcano, para a leitura, vem de tc/baralho.js. */
(() => {
  'use strict';
  const C = window.TC.cartas, Hb = window.TC.habilidades, B = window.TC.baralho, { h, trocar, avisos } = window.TC.dom, $ = id => document.getElementById(id), toast = avisos($('toasts'));
  let P = null, naMesa = false, mestre = false, eu = null, pcSel = null, leitura = null;
  const K = 'tinycats:baralho-pc', nomeDe = l => String(l.nome || '').trim() || 'Sem nome';
  const cartomante = l => !!l && ((l.skills && Array.isArray(l.skills.arvores) && l.skills.arvores.some(C.ehCartomante)) || C.cartasDe(l.ficha).length > 0);
  const lista = () => (P ? P.todas() : []).filter(l => l && !l.apagado && l.ficha && (mestre || l.dono_id === eu) && cartomante(l)).sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR'));
  const atual = () => (pcSel && P ? P.pegar(pcSel) : null);
  function gravarDeck(deck, texto) {
    const l = atual(); if (!l) return; const antes = l.ficha.deck, id = l.id; P.gravar(id, { ficha: Object.assign({}, l.ficha, { deck }) });
    if (texto) toast(texto, 'Desfazer', () => { const a = P.pegar(id); if (!a) return; const f = Object.assign({}, a.ficha); if (antes) f.deck = antes; else delete f.deck; P.gravar(id, { ficha: f }); pintar(); }); pintar();
  }
  function carta(l, x) {
    const f = l.ficha, n0 = Hb.norm(x), p = Hb.prog(l.estado, x.id), g = Hb.grauDe(n0, p.u), n = C.naRaridade(n0, g), px = Hb.proximo(n, p.u), tem = C.copias(f, x.id), q = C.deck(f)[x.id] || 0, custo = n.custo ? Hb.custoTxt(n.custo) : 'sem custo', melhora = n.graus ? n.graus.slice(0, g).map(y => y.txt).filter(Boolean).pop() : '';
    return h('div', { class: 'cc' + (q ? ' dentro' : ''), 'data-c': x.id }, C.el(n.ct, { g, px: 120, nome: n.nome, custo: n.custo }), h('b', { text: n.nome }), h('span', { class: 'rr', style: 'color:' + C.RAR_COR[g], text: C.RAR[g] }),
      h('p', { text: n.desc || Hb.resumo(n, g) || '' }), melhora ? h('p', { text: melhora }) : null, h('small', { text: C.nomeTipo(n.ct.tp) + ' · ' + C.naipe(n.ct.np)[1] + ' · ' + custo }), C.regras(n.ct).map(r => h('small', { text: r })), n.ct.inv ? h('small', { text: 'Pode sair invertida (' + n.ct.inv.ch + '%)' + (n.ct.inv.ef && n.ct.inv.ef.desc ? ': ' + n.ct.inv.ef.desc : n.ct.inv.txt ? ': ' + n.ct.inv.txt : '') }) : null,
      px ? h('div', { style: 'width:100%' }, h('div', { class: 'barrinha' }, h('i', { style: 'width:' + Math.round(Math.max(0, Math.min(1, (p.u - px.de) / Math.max(1, px.ate - px.de))) * 100) + '%' })), h('small', { text: p.u + ' de ' + px.ate + ' usos para ' + C.RAR[Math.min(3, g + 1)] })) : null,
      h('div', { class: 'qt' }, h('button', { type: 'button', class: 'btn', 'data-k': 'menos', 'aria-label': 'Tirar ' + n.nome + ' do deck', disabled: !q, text: '−', onclick: () => gravarDeck(C.porNoDeck(f, x.id, -1)) }), h('span', { text: 'No deck: ' + q + ' de ' + tem }), h('button', { type: 'button', class: 'btn', 'data-k': 'mais', 'aria-label': 'Pôr ' + n.nome + ' no deck', disabled: q >= tem, text: '+', onclick: () => gravarDeck(C.porNoDeck(f, x.id, 1)) })), h('button', { type: 'button', class: 'btn sm per', 'data-k': 'fora', text: 'Tirar para sempre', onclick: () => perguntaTirar(x.id, n.nome, tem) }));
  }
  /* (lote 527) tirar a carta do deck para sempre: uma cópia ou todas, com a certeza antes. Fica guardada em "Cartas que saíram" */
  function gravarFicha(novo, texto) {
    const l = atual(); if (!l || !novo) return; const id = l.id, antes = l.ficha; P.gravar(id, { ficha: Object.assign({}, l.ficha, novo) });
    toast(texto, 'Desfazer', () => { const a = P.pegar(id); if (!a) return; const f = Object.assign({}, a.ficha, { habilidades: antes.habilidades }); if (antes.deck) f.deck = antes.deck; else delete f.deck; P.gravar(id, { ficha: f }); pintar(); }); pintar();
  }
  function perguntaTirar(id, nome, tem) {
    const D = $('dlg'), fecha = () => D.close(), vai = q => () => { fecha(); const l = atual(); if (l) gravarFicha(C.tirar(l.ficha, id, q), tem > q ? 'Saiu 1 cópia de ' + nome + '.' : nome + ' saiu do seu deck.'); };
    trocar(D, [h('h2', { style: 'margin:0 0 8px;font:600 22px/1.2 var(--display)', text: 'Tirar ' + nome + ' para sempre?' }), h('p', { style: 'font-size:16px;margin:0 0 6px', text: tem > 1 ? 'Você tem ' + tem + ' cópias. Quantas saem?' : 'É a única que você tem. Ela sai do deck e da ficha.' }), h('p', { class: 'ajuda', text: 'Ela fica guardada no fim desta página, em “Cartas que saíram”.' }),
      h('div', { class: 'pe' }, h('button', { type: 'button', class: 'btn', 'data-k': 'nao', text: 'Não tirar', onclick: fecha }), tem > 1 ? h('button', { type: 'button', class: 'btn', 'data-k': 'tira1', text: 'Tirar 1', onclick: vai(1) }) : null, h('button', { type: 'button', class: 'btn pri', 'data-k': 'tiratudo', text: tem > 1 ? 'Tirar as ' + tem : 'Tirar', onclick: vai(tem) }))]); D.showModal();
  }
  function ler(n) {
    const l = atual(), d = C.deck(l.ficha), cs = C.cartasDe(l.ficha).filter(x => d[x.id]); if (!cs.length) return; const m = cs.slice(); leitura = [];
    while (leitura.length < n && m.length) { const x = m.splice(Math.floor(Math.random() * m.length), 1)[0]; leitura.push({ x, inv: !!x.ct.inv && Math.random() < 0.5 }); }
    if (window.TC.ponte && naMesa) window.TC.ponte.publicar('baralho', { titulo: nomeDe(l) + ' fez uma leitura', resumo: leitura.map(y => y.x.nome + (y.inv ? ' (ao contrário)' : '')).join(', ') + '. O mestre interpreta.', pc: l.id }); pintar();
  }
  const significado = x => { const a = B.PADRAO.find(y => y.id === x.ct.sb); return a ? a.leitura : 'O mestre diz o que ela quer contar.'; };
  function pintar() {
    const l0 = lista(), sel = $('pc'); if (!l0.some(l => l.id === pcSel)) { let g = null; try { g = localStorage.getItem(K); } catch (e) { /* sem guardar */ } pcSel = l0.some(l => l.id === g) ? g : l0.length ? l0[0].id : null; }
    trocar(sel, l0.map(l => h('option', { value: l.id, text: nomeDe(l) }))); sel.value = pcSel || ''; sel.hidden = l0.length < 2;
    const l = atual(), M = $('meio'); if (!naMesa) { trocar(M, h('div', { class: 'vazio' }, h('p', { class: 'tit', text: 'O baralho mora na mesa' }), h('p', { text: 'Abra uma mesa com uma Cartomante para montar o deck.' }))); return; }
    if (!l) { trocar(M, h('div', { class: 'vazio' }, h('p', { class: 'tit', text: 'Nenhuma Cartomante' }), h('p', { text: 'Quando um personagem tiver a classe Cartomante do passado, o baralho dele aparece aqui.' }))); return; }
    const f = l.ficha, cs = C.cartasDe(f), d = C.deck(f), n = C.total(d), it = C.naMao(f), av = cs.length ? C.avisoDeck(f) : '', est = l.estado || {};
    const topo = h('section', { class: 'painel' }, h('h2', { text: 'O deck de ' + nomeDe(l) }), h('div', { class: 'cb' }, C.el(null, { verso: true, px: 44 }), h('span', null, h('b', { class: 'g', text: String(n) }), n === 1 ? ' carta no deck' : ' cartas no deck'), av ? h('span', { class: 'avisa', text: av }) : cs.length ? h('span', { class: 'bom', text: 'Pronto para a luta.' }) : null,
      C.montado(f) ? h('button', { type: 'button', class: 'btn sm', 'data-k': 'todas', text: 'Pôr todas', onclick: () => { const k = Object.assign({}, f.deck); delete k.d; gravarDeck(k, 'O deck leva todas as cartas.'); } }) : null, cs.length && n ? h('button', { type: 'button', class: 'btn sm', 'data-k': 'zera', text: 'Esvaziar', onclick: () => gravarDeck(Object.assign({}, f.deck, { d: {} }), 'O deck está vazio.') }) : null),
      h('p', { class: 'ajuda', style: 'font-size:14px', text: it ? (it.nome || 'Baralho') + '. ' + C.textoBar(it.bar) : 'Ainda sem baralho: valem as regras de começo. ' + C.textoBar(C.PADRAO) + ' O mestre dá o baralho.' }), h('p', { class: 'ajuda', text: 'O deck novo vale a partir da próxima luta. A mão aparece nas Cenas, no pé da tela.' }));
    const col = h('section', { class: 'painel' }, h('h2', { text: 'As cartas' }), cs.length ? h('div', { class: 'cartas' }, cs.map(x => carta(l, x))) : h('div', { class: 'vazio', style: 'margin:16px auto' }, h('p', { class: 'tit', text: 'Ainda sem cartas' }), h('p', { text: mestre ? 'Crie e dê as cartas em Preparar, Habilidades, aba Cartas.' : 'Quem cria e entrega as cartas é o mestre.' })));
    const cj = C.combosDe(f), ab = cj.filter(x => mestre || !C.secreta(x, Hb.prog(est, x.id).u)), esc = cj.length - ab.length;
    const comb = cj.length ? h('section', { class: 'painel' }, h('h2', { text: 'Combinações' }), ab.map(x => h('div', { class: 'kk' }, h('span', { class: 'l' }, x.cj.l.map(y => C.el(y, { px: 48, nome: y.n }))), h('div', { class: 't' }, h('b', { text: x.nome }), h('p', { text: x.cj.l.map(y => y.n).join(x.cj.o ? ', depois ' : ' + ') + (x.cj.sg && mestre ? ' (secreta)' : '') }), h('p', { text: x.desc || Hb.resumo(Hb.norm(x), 0) || '' })))), esc ? h('p', { class: 'ajuda', style: 'font-size:14px', text: esc === 1 ? 'Há uma combinação secreta entre as suas cartas. Ela aparece quando acender.' : 'Há ' + esc + ' combinações secretas entre as suas cartas. Elas aparecem quando acenderem.' }) : null) : null;
    const lei = cs.length ? h('section', { class: 'painel' }, h('h2', { text: 'Leitura, fora da luta' }), h('div', { class: 'linha' }, h('button', { type: 'button', class: 'btn', 'data-k': 'l1', disabled: !n, text: 'Tirar 1 carta', onclick: () => ler(1) }), h('button', { type: 'button', class: 'btn', 'data-k': 'l3', disabled: Object.keys(d).length < 3, text: 'Tirar 3 cartas', onclick: () => ler(3) })),
      leitura ? h('div', { class: 'leit' }, leitura.map((y, i) => h('div', null, leitura.length === 3 ? h('p', { class: 'ajuda', text: ['Passado', 'Presente', 'Futuro'][i] }) : null, C.el(y.x.ct, { px: 110, inv: y.inv, nome: y.x.nome }), h('b', { text: y.x.nome + (y.inv ? ' (ao contrário)' : '') }), h('p', { text: significado(y.x) })))) : null, h('p', { class: 'ajuda', text: 'O mestre interpreta e dá a pista. Karvevas às vezes mente.' })) : null;
    const saiu = C.deFora(f), fora = saiu.length ? h('section', { class: 'painel' }, h('h2', { text: 'Cartas que saíram' }), h('div', { class: 'leit' }, saiu.map((y, i) => h('div', null, C.el(y.h.ct, { px: 72, nome: y.h.nome }), h('b', { text: y.h.nome + (y.q > 1 ? ' ×' + y.q : '') }), h('button', { type: 'button', class: 'btn sm', 'data-k': 'volta' + i, text: 'Trazer de volta', onclick: () => gravarFicha(C.devolver(f, i), y.h.nome + ' voltou.') }))))) : null;
    const foco = document.activeElement, kf = foco && foco.dataset && foco.dataset.k, cf = foco && foco.closest && foco.closest('[data-c]'), idf = cf && cf.dataset.c; trocar(M, [topo, col, comb, lei, fora]);
    if (kf) { const x = M.querySelector((idf ? '[data-c="' + CSS.escape(idf) + '"] ' : '') + '[data-k="' + kf + '"]'); if (x && !x.disabled) x.focus({ preventScroll: true }); }
  }
  $('pc').onchange = ev => { pcSel = ev.target.value; leitura = null; try { localStorage.setItem(K, pcSel); } catch (e) { /* sem guardar */ } pintar(); };
  let tP = 0; const depois = () => { clearTimeout(tP); tP = setTimeout(pintar, 80); };
  async function partida() {
    const T = window.TC; if (T.ponte) {
      const st = await T.ponte.pronta; if (T.ponte.naCasca) document.documentElement.classList.add('na-casca');
      if (T.dados && T.dados.disponivel()) { naMesa = true; P = T.dados.col('personagens'); await P.pronta; P.aoMudar(depois); }
      const le = s => { eu = s && s.eu; mestre = !!(s && s.mesa && (s.papel === 'mestre' || (T.ponte.mestra && T.ponte.mestra('fichas')))); }; le(st); T.ponte.aoMudar(s => { le(s); depois(); });
    }
    pintar();
  }
  partida().catch(e => { console.error(e); trocar($('meio'), h('div', { class: 'vazio' }, h('strong', { text: 'Não deu para abrir o Baralho. ' }), (e && e.message) || '')); });
})();
