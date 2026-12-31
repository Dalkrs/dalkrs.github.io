/* =======================================================================
   TC.pedidos (lote 546) — o jogador pede, e o mestre atualiza a ficha. Pedido do Dalmo (30/12): nada mais abre sozinho na tela
   do Bruno quando alguém sobe de nível.

   O PEDIDO fica no estado da ficha (estado.ped), que o dono e o mestre gravam:
     { id, q: ['equip' | 'habs' | 'atr' | 'outro'], t: o recado, em: quando, b: a foto da ficha na hora do pedido,
       n: { d: o dia, m: o motivo } — "Agora não": o selo volta no dia seguinte,
       f: { em, m: [o que mudou] } — feito }.
   · Quem joga: o botão "Pedir atualização" na barra de cima (em qualquer aba) e na ficha.
   · Quem mestra: um aviso grande, uma vez por pedido (com a luta andando, espera ela acabar), e o selo que fica até resolver.
     "Marcar como feito" só acende depois que algo mudou na ficha (a foto diz o quê).
   · O dia vira às 6 da manhã: a sessão que passa da meia-noite ainda é a mesma.
   As contas (de cima) rodam no Node; a tela (iniciar) é da casca.
   ======================================================================= */
(function (root) {
  'use strict';
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x), txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const QUE = Object.freeze([['equip', 'Equipamento', 'bolsas'], ['habs', 'Habilidade', 'habs'], ['atr', 'Atributos', 'atributos'], ['outro', 'Outra coisa', 'atributos']]);
  const nomeDe = q => (QUE.find(x => x[0] === q) || QUE[3])[1];
  const textoQ = q => q.map((k, i) => (i ? nomeDe(k).toLowerCase() : nomeDe(k))).join(', ').replace(/, ([^,]*)$/, ' e $1');
  function dia(ms) { const d = new Date((ms || Date.now()) - 6 * 36e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  /* a foto: um resumo curto de cada parte. A ordem dos campos e o que está vazio não contam (o banco e a página gravam diferente) */
  function resumo(v) {
    const c = x => { if (Array.isArray(x)) { const l = x.map(c).filter(y => y !== undefined); return l.length ? l : undefined; } if (eh(x)) { const o = {}; for (const k of Object.keys(x).sort()) { const y = c(x[k]); if (y !== undefined) o[k] = y; } return Object.keys(o).length ? o : undefined; } return x === null || x === '' || x === false || x === 0 || x === undefined ? undefined : typeof x === 'string' && x.trim() !== '' && isFinite(x) ? Number(x) : x; };
    const s = JSON.stringify(c(v)) || ''; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36);
  }
  const sem = (o, ks) => { const r = Object.assign({}, o); for (const k of ks) delete r[k]; return r; };
  // o que muda jogando (equipar, gastar, a posição) não é atualização
  const SEM_IT = ['equipado', 'qtd', 'q', 'usos', 'carga', 'cargas', 'fav', 'ordem'], lista = (l, fora) => { const o = {}; for (const x of Array.isArray(l) ? l : []) if (eh(x) && x.id != null) o[x.id] = [resumo(sem(x, fora)), txt(x.nome, 40) || 'Sem nome']; return o; };
  function foto(linha) {
    const f = (linha && linha.ficha) || {}, s = (linha && linha.skills) || {};
    return { i: lista(f.itens, SEM_IT), h: lista(f.habilidades, ['fav', 'ordem']), a: resumo([f.tiers, f.pctProprio, f.defesas, f.attrs, f.atributos]), b: resumo([(Array.isArray(f.recursos) ? f.recursos : []).map(x => eh(x) && [x.id, x.nome, x.fml]), (Array.isArray(f.poderes) ? f.poderes : []).map(x => eh(x) && [x.id, x.nome, x.max])]), s: resumo(s), n: Number(f.level) || 0, p: resumo(f.aptidoes) };
  }
  // o que mudou desde a foto → frases curtas
  function mudou(b, linha) {
    if (!eh(b)) return []; const n = foto(linha), o = [], par = (de, para, novo, mud, saiu) => { de = eh(de) ? de : {}; for (const k in para) { if (!de[k]) o.push(novo + para[k][1]); else if (de[k][0] !== para[k][0]) o.push(mud + para[k][1]); } for (const k in de) if (!para[k]) o.push(saiu + de[k][1]); };
    par(b.i, n.i, 'Item novo: ', 'Item mudou: ', 'Saiu o item: '); par(b.h, n.h, 'Habilidade nova: ', 'Habilidade mudou: ', 'Saiu a habilidade: ');
    if (b.a !== n.a) o.push('Atributos'); if (b.b !== n.b) o.push('Barras'); if (b.s !== n.s) o.push('Raça, classe ou pontos'); if (b.p !== n.p) o.push('Aptidões'); if (b.n !== n.n) o.push('Nível ' + b.n + ' para ' + n.n); return o;
  }
  function ler(estado) {
    const p = eh(estado) && estado.ped; if (!eh(p) || !p.id) return null; const q = (Array.isArray(p.q) ? p.q : []).filter(k => QUE.some(x => x[0] === k));
    return { id: String(p.id).slice(0, 30), q: q.length ? q : ['outro'], t: txt(p.t, 160), em: Number(p.em) || 0, b: eh(p.b) ? p.b : null, n: eh(p.n) ? { d: String(p.n.d || ''), m: txt(p.n.m, 160) } : null, f: eh(p.f) ? { em: Number(p.f.em) || 0, m: (Array.isArray(p.f.m) ? p.f.m : []).slice(0, 12).map(x => txt(x, 80)) } : null };
  }
  const novo = (linha, q, t, ms) => ({ id: 'pd' + (ms || Date.now()).toString(36) + Math.random().toString(36).slice(2, 6), q, t: txt(t, 160), em: ms || Date.now(), b: foto(linha) });
  // 'feito' | 'espera' (disse agora não; volta no outro dia) | 'aberto'
  const situacao = (p, hoje) => (p.f ? 'feito' : p.n && p.n.d >= hoje ? 'espera' : 'aberto');

  /* ================= a tela (a casca) ================= */
  function iniciar(o) {
    const { h, $, mesas, dados, eu, toast, irPara, abrirJanela, fecharJanela, dlg, ler: lerK, gravar: gravarK, emLuta } = o, P = () => dados.col('personagens');
    const todos = () => { try { return mesas.atual ? P().todas().filter(l => l && !l.apagado && l.ficha) : []; } catch (e) { return []; } };
    const meus = () => { const id = eu(); return id ? todos().filter(l => l.dono_id === id && !(l.ficha.criacao && l.ficha.criacao.pendente) && !l.ficha.petDe) : []; };
    const grava = (id, ped) => { const l = P().pegar(id); if (!l) return false; const e = Object.assign({}, l.estado || {}); if (ped) e.ped = ped; else delete e.ped; P().gravar(id, { estado: e }); return true; };
    const curto = n => String(n || 'Personagem').trim().split(/\s+/).slice(0, 3).join(' '), chave = (l, p, k) => 'tinycats:ped:' + k + ':' + l.id + ':' + p.id;
    const abertos = () => { if (!mesas.atual || mesas.atual.auditoria || !mesas.mestra('fichas')) return []; const hoje = dia(); return todos().map(l => ({ l, p: ler(l.estado) })).filter(x => x.p && situacao(x.p, hoje) === 'aberto').sort((a, b) => a.p.em - b.p.em); };

    /* ---- quem joga ---- */
    let sel = null;
    function pedir(id) {
      const L = meus(); if (!L.length) return toast('Você ainda não tem um personagem nesta mesa.');
      const ult = lerK('tinycats:ped:ultimo'); sel = L.some(l => l.id === id) ? id : L.some(l => l.id === sel) ? sel : L.some(l => l.id === ult) ? ult : L.slice().sort((a, b) => String(b.atualizado_em || '').localeCompare(String(a.atualizado_em || '')))[0].id;
      const l = L.find(x => x.id === sel), p = ler(l.estado), s = p && situacao(p, dia()), q = new Set(p && s !== 'feito' ? p.q : ['equip']); gravarK('tinycats:ped:ultimo', sel); if (p && (p.f || p.n)) { gravarK(chave(l, p, p.f ? 'f' : 'n' + p.n.d), '1'); pintar(); }
      const rec = h('input', { type: 'text', maxlength: 160, id: 'ped-t', placeholder: 'Ex.: estou com o ferreiro (opcional)', autocomplete: 'off', value: p && s !== 'feito' ? p.t : '', 'aria-label': 'Recado para o mestre' }), manda = h('button', { type: 'button', class: 'btn pri', id: 'ped-vai', text: p && s !== 'feito' ? 'Pedir de novo' : 'Pedir' });
      const bts = QUE.map(([k, n]) => { const b = h('button', { type: 'button', class: 'ped-op', 'data-pedq': k, 'aria-pressed': String(q.has(k)), text: n, onclick: () => { if (q.has(k)) q.delete(k); else q.add(k); b.setAttribute('aria-pressed', String(q.has(k))); manda.disabled = !q.size; } }); return b; });
      const aviso = !p ? null : s === 'feito' ? h('div', { class: 'ped-res ok' }, h('b', { text: 'Atualizado' }), h('span', { text: p.f.m.length ? p.f.m.join('. ') + '.' : 'O mestre marcou como feito.' })) : s === 'espera' ? h('div', { class: 'ped-res' }, h('b', { text: 'O mestre respondeu: agora não' }), h('span', { text: (p.n.m ? p.n.m.replace(/[.!?]*$/, '') + '. ' : '') + 'O pedido volta para ele na próxima sessão.' })) : h('div', { class: 'ped-res' }, h('b', { text: 'Pedido enviado' }), h('span', { text: 'O selo fica na tela do mestre até ele resolver.' }));
      manda.onclick = () => { if (!q.size) return; const l2 = P().pegar(l.id); if (!l2 || !grava(l.id, novo(l2, QUE.map(x => x[0]).filter(k => q.has(k)), rec.value))) return; gravarK('tinycats:ped:nivel:' + l.id, String(Number(l2.ficha.level) || 0)); fecharJanela(); toast('Pedido enviado ao mestre.', 'Desfazer', () => { grava(l.id, p && l.estado ? l.estado.ped : null); pintar(); }); pintar(); };
      abrirJanela(h('div', { class: 'dl ped', id: 'f-ped' }, h('h2', { text: 'Pedir atualização' }),
        L.length > 1 ? h('div', { class: 'ped-l' }, L.slice(0, 12).map(x => h('button', { type: 'button', class: 'ped-op p', 'data-pedp': x.id, 'aria-pressed': String(x.id === sel), text: curto(x.nome), onclick: () => pedir(x.id) }))) : h('p', { text: curto(l.nome) }), aviso,
        h('b', { class: 'ped-r', text: 'O que precisa mudar?' }), h('div', { class: 'ped-l' }, bts), rec,
        h('div', { class: 'pe' }, p && s !== 'feito' ? h('button', { type: 'button', class: 'lkn', id: 'ped-tira', text: 'Cancelar o pedido', onclick: () => { grava(l.id, null); fecharJanela(); toast('Pedido cancelado.', 'Desfazer', () => { grava(l.id, l.estado.ped); pintar(); }); pintar(); } }) : null, h('button', { type: 'button', class: 'btn', text: 'Fechar', onclick: fecharJanela }), manda)));
    }

    /* ---- quem mestra ---- */
    let naTela = null;
    function ver(id) {
      const L = abertos(); if (!L.length) { if (naTela) { naTela = null; fecharJanela(); } return pintar(); } let i = L.findIndex(x => x.l.id === id); if (i < 0) i = 0; const { l, p } = L[i], m = mudou(p.b, l); naTela = l.id; gravarK(chave(l, p, 'v'), '1');
      const vai = () => { naTela = null; fecharJanela(); irPara('fichas', { pc: l.id, sub: (QUE.find(x => x[0] === p.q[0]) || QUE[3])[2] }); };
      const pe = h('div', { class: 'pe' });
      const agoraNao = () => { const mot = h('input', { type: 'text', maxlength: 160, id: 'ped-m', placeholder: 'Por quê? O jogador vê (opcional)', autocomplete: 'off', 'aria-label': 'Motivo' }); const sim = () => { const l2 = P().pegar(l.id), at = l2 && l2.estado && l2.estado.ped; if (!at || at.id !== p.id) return ver(); grava(l.id, Object.assign({}, at, { n: { d: dia(), m: txt(mot.value, 160) } })); naTela = null; fecharJanela(); toast('Certo. O selo volta na próxima sessão.', 'Desfazer', () => { grava(l.id, at); pintar(); }); pintar(); }; mot.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); sim(); } }); pe.replaceChildren(mot, h('button', { type: 'button', class: 'btn', text: 'Voltar', onclick: () => ver(l.id) }), h('button', { type: 'button', class: 'btn pri', id: 'ped-nao-sim', text: 'Deixar para depois', onclick: sim })); mot.focus(); };
      const feito = h('button', { type: 'button', class: 'btn' + (m.length ? ' pri' : ''), id: 'ped-feito', disabled: m.length ? null : true, title: m.length ? null : 'Acende quando algo mudar na ficha', text: 'Marcar como feito', onclick: () => { const l2 = P().pegar(l.id), at = l2 && l2.estado && l2.estado.ped; if (!at || at.id !== p.id) return ver(); grava(l.id, { id: at.id, q: at.q, t: at.t, em: at.em, f: { em: Date.now(), m: mudou(at.b, l2).slice(0, 12) } }); toast(curto(l.nome) + ' foi avisado.', 'Desfazer', () => { grava(l.id, at); pintar(); }); if (abertos().length) ver(); else { naTela = null; fecharJanela(); } pintar(); } });
      pe.append(h('button', { type: 'button', class: 'btn', id: 'ped-nao', text: 'Agora não', onclick: agoraNao }), feito, h('button', { type: 'button', class: 'btn' + (m.length ? '' : ' pri'), id: 'ped-abre', text: 'Abrir a ficha', onclick: vai }));
      abrirJanela(h('div', { class: 'dl ped m', id: 'f-pedm' }, h('div', { class: 'ped-de', text: curto(l.nome) + ' pede' }), h('div', { class: 'ped-g', text: textoQ(p.q) }), p.t ? h('p', { class: 'ped-rec', text: p.t }) : null,
        h('div', { class: 'ped-res' + (m.length ? ' ok' : '') }, h('b', { text: m.length ? 'Já mudou' : 'Ainda não mudou nada' }), m.length ? h('span', { text: m.slice(0, 6).join('. ') + (m.length > 6 ? ' e mais ' + (m.length - 6) : '') + '.' }) : null),
        L.length > 1 ? h('button', { type: 'button', class: 'lkn', id: 'ped-prox', text: `Ver o próximo (${i + 1} de ${L.length})`, onclick: () => ver(L[(i + 1) % L.length].l.id) }) : null, pe));
    }

    /* ---- o botão, o selo e o aviso ---- */
    let espera = 0;
    function pintar() {
      const L = meus(), bt = $('btnPedir'), se = $('seloEq'); let t = 'Pedir atualização', k = '';
      for (const l of L) { const p = ler(l.estado), nv = Number(l.ficha.level) || 0, kn = 'tinycats:ped:nivel:' + l.id, nv0 = lerK(kn); if (nv0 == null) gravarK(kn, String(nv));
        if (p && (p.f || p.n) && !lerK(chave(l, p, p.f ? 'f' : 'n' + p.n.d))) { k = p.f ? 'ok' : 'nao'; t = p.f ? 'Ficha atualizada' : 'O mestre respondeu'; sel = l.id; break; }
        if (p && !p.f && !k) { k = 'env'; t = 'Pedido enviado'; } else if (nv0 != null && nv > Number(nv0) && k !== 'env') { k = 'sobe'; t = 'Subiu: pedir atualização'; sel = l.id; } }
      const mostra = !!mesas.atual && !mesas.atual.auditoria && L.length > 0; if (bt.hidden === mostra) bt.hidden = !mostra; if (bt.dataset.k !== k) bt.dataset.k = k; const s = bt.querySelector('span'); if (s.textContent !== t) { s.textContent = t; bt.title = t; bt.setAttribute('aria-label', t); }
      const A = abertos(), x = A[0], pr = A.find(y => mudou(y.p.b, y.l).length), ts = !A.length ? '' : pr ? curto(pr.l.nome) + ': concluir' : A.length === 1 ? curto(x.l.nome) + ' pede' : A.length + ' pedidos'; if (se.textContent !== ts) { se.textContent = ts; se.title = pr ? 'A ficha mudou: marcar o pedido como feito' : x ? 'Pede: ' + textoQ(x.p.q).toLowerCase() : ''; se.hidden = !ts; if (o.setas) o.setas(); } se.classList.toggle('ok', !!pr); se.dataset.pc = pr ? pr.l.id : x ? x.l.id : '';
      if (naTela && dlg.open && $('f-pedm') && !$('ped-m')) { const y = A.find(z => z.l.id === naTela), m0 = $('f-pedm').dataset.m, m1 = y ? mudou(y.p.b, y.l).join('|') : 'x'; if (m0 !== undefined && m0 !== m1) ver(naTela); else $('f-pedm').dataset.m = m1; }
      avisar();
    }
    // o aviso grande: uma vez por pedido; com a luta andando ou outra janela aberta, espera
    function avisar() {
      clearTimeout(espera); const x = abertos().find(y => !lerK(chave(y.l, y.p, 'v')) && !y.p.n); if (!x) return; if (emLuta() || dlg.open || document.hidden) { espera = setTimeout(avisar, 3000); return; } ver(x.l.id);
    }
    $('btnPedir').addEventListener('click', () => pedir()); $('seloEq').addEventListener('click', () => ver($('seloEq').dataset.pc)); dlg.addEventListener('close', () => { if (!dlg.open) naTela = null; });
    let tm = 0; const logo = () => { clearTimeout(tm); tm = setTimeout(pintar, 300); };
    dados.on('muda', col => { if (col === 'personagens') logo(); }); mesas.on('muda', () => { logo(); try { P().pronta.then(logo, () => {}); } catch (e) { /* sem mesa */ } }); setInterval(() => { if (!document.hidden) pintar(); }, 60000); logo();
    return { pedir, ver, pintar, abertos };
  }
  const api = { QUE, dia, resumo, foto, mudou, ler, novo, situacao, textoQ, iniciar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.TC = root.TC || {}).pedidos = api;
})(typeof window !== 'undefined' ? window : globalThis);
