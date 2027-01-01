/* O ARSENAL E A FORJA (lote 532) — Preparar → Arsenal (fichas/?arsenal), e o "+ Item" da ficha.
   · Arsenal: à esquerda, as pessoas; no meio, o que ela veste, por lugar do corpo; à direita, as sugestões e os modelos.
     Arrastar um modelo para a pessoa (ou o botão Dar) põe uma cópia; arrastar uma peça para outra pessoa passa a peça.
   · Quem joga abre o próprio Arsenal pela ficha: vê o que tem, equipa e guarda. Não muda números.
   · Forja: cinco telas curtas (a peça, o nível, os números, o que faz, o nome), com o cartão sempre à vista.
   · O modelo é o pai: mudou, muda em quem o segue. A peça Melhorada ou Reforjada vale sozinha (TC.arsenal.estado).
   · Subiu de nível: o aviso para o mestre, que volta até ele marcar "Eu atualizei" (segredos.eqNv).
   As contas são de TC.arsenal (tc/arsenal.js) e TC.rules. Usa da página: S, save, render; FichasMesa, FichasExtras. */
window.FichasArsenal = (() => {
  'use strict';
  const A = () => window.TC && TC.arsenal, R = () => window.TC && TC.rules;
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null), X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const copia = x => JSON.parse(JSON.stringify(x)), rnd = () => Math.random().toString(36).slice(2, 10);
  const naMesa = () => !!(M() && M().ativo()), mestra = () => !naMesa() || M().mestre(), podeEd = pc => !!pc && (!M() || M().podeEditar(pc));
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null, nomePc = pc => String((pc && pc.nome) || '').trim() || 'Sem nome';
  const nomeIt = it => String((it && it.nome) || '').trim() || 'Item sem nome';
  const aviso = (t, f) => { const x = X(); if (x && x.aviso) x.aviso(t, f ? 'Desfazer' : null, f || null, 9000); else toast(t); };
  const ICO = { arma: '⚔', armadura: '🦺', bota: '👢', escudo: '🛡', acessorio: '💍', fora: '🧰' };
  const ico = (p, n) => (window.PxIcones && PxIcones.html ? PxIcones.html(ICO[p] || ICO.fora, n || 24) : '');
  const LUGARES = [['arma', 'Armas'], ['armadura', 'Armadura'], ['bota', 'Botas'], ['escudo', 'Escudo'], ['acessorio', 'Acessórios'], ['fora', 'Outros']];

  /* ---------- a biblioteca e o Desfazer ---------- */
  const CHAVE_LOCAL = 'tc:itBib', CHAVE_NV = 'tc:eqNv';
  const lerLocal = (k, p) => { try { return JSON.parse(localStorage.getItem(k) || p); } catch (_) { return JSON.parse(p); } };
  const porLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sem espaço */ } };
  const seg = () => (S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {}));
  const bibDe = () => (!A() || (naMesa() && !mestra()) ? [] : A().normBib(naMesa() ? S.segredos && S.segredos.itBib : lerLocal(CHAVE_LOCAL, '[]')));
  function porBib(l) { const b = A().normBib(l); if (!naMesa()) return porLocal(CHAVE_LOCAL, b); if (!mestra()) return; if (b.length) seg().itBib = b; else delete seg().itBib; }
  const vistos = () => (naMesa() ? (S.segredos && S.segredos.eqNv) || {} : lerLocal(CHAVE_NV, '{}'));
  const porVistos = v => { if (naMesa()) { if (mestra()) seg().eqNv = v; } else porLocal(CHAVE_NV, v); };
  const foto = () => ({ b: mestra() ? bibDe() : null, v: mestra() ? copia(vistos()) : null, p: (S.personagens || []).map(pc => [pc.id, copia(pc.itens || [])]) });
  function voltar(f, ids) { if (f.b) porBib(f.b); if (f.v) porVistos(f.v); for (const [id, l] of f.p) { if (ids && !ids.includes(id)) continue; const pc = pcDe(id); if (pc) pc.itens = l; } salvar(); }
  function salvar() { save(); pintarTudo(); }
  // um modelo mudou: quem o segue acompanha → { n: quantas peças, fora: as que valem sozinhas }
  function espalhar(mo) {
    let n = 0; const fora = [];
    for (const pc of S.personagens || []) pc.itens = (pc.itens || []).map(it => { if (!it || it.md !== mo.id) return it; const x = A().acompanhar(it, mo); if (!x) { fora.push(nomeIt(it) + ' (' + nomePc(pc) + ', ' + A().NOME_ESTADO[A().estado(it)].toLowerCase() + ')'); return it; } n++; return x; });
    return { n, fora };
  }
  function guardarModelo(mo) {
    const f0 = foto(), b = bibDe(), i = b.findIndex(x => x.id === mo.id); if (i < 0) b.push(mo); else b[i] = mo;
    porBib(b); const r = i < 0 ? { n: 0, fora: [] } : espalhar(mo); salvar();
    aviso('“' + mo.nome + '” ' + (i < 0 ? 'entrou no Arsenal' : 'foi salva') + (r.n ? ' e mudou em ' + (r.n === 1 ? '1 ficha' : r.n + ' fichas') : '') + '.' + (r.fora.length ? ' Não mudou: ' + r.fora.join('; ') + '.' : ''), () => voltar(f0));
  }
  function dar(pc, mo, equipado) {
    if (!pc || !podeEd(pc)) return; const f0 = foto(), it = A().deModelo(mo, { equipado: false }); pc.itens = (pc.itens || []).concat([it]);
    if (equipado) equipar(pc, it.id, true);
    salvar(); aviso('“' + mo.nome + '” foi para ' + nomePc(pc) + '.', () => voltar(f0, [pc.id]));
  }
  function equipar(pc, id, on) { const r = R().equiparItem ? R().equiparItem(pc.itens, id, on) : null; if (r) pc.itens = r.itens; else pc.itens = pc.itens.map(it => (it.id === id ? Object.assign({}, it, { equipado: on }) : it)); }
  function trocarPeca(pc, id, novo, texto) { const f0 = foto(); pc.itens = pc.itens.map(it => (it && it.id === id ? novo : it)); salvar(); aviso(texto, () => voltar(f0, [pc.id])); }
  function passar(de, id, para) {
    const it = (de.itens || []).find(x => x && x.id === id); if (!it || de === para || !podeEd(de) || !podeEd(para)) return;
    const f0 = foto(); de.itens = de.itens.filter(x => x !== it); let nid = it.id; if ((para.itens || []).some(x => x && x.id === nid)) nid = 'it' + rnd();
    para.itens = (para.itens || []).concat([Object.assign({}, it, { id: nid, equipado: false })]); salvar();
    aviso('“' + nomeIt(it) + '” passou de ' + nomePc(de) + ' para ' + nomePc(para) + '.', () => voltar(f0, [de.id, para.id]));
  }

  /* ---------- pedaços de tela ---------- */
  const CHAVES = () => R().CHAVES_BONUS || [];
  const selo = it => { const s = A().estado(it); return s === 'melhorada' || s === 'reforjada' ? `<span class="ar-selo ${s}" title="Esta peça vale sozinha: mudar o modelo não mexe nela">${s === 'melhorada' ? 'Melhorada' : 'Reforjada'}</span>` : ''; };
  const numerosHtml = it => {
    const b = it.bonus || {}, l = CHAVES().filter(k => +b[k]).map(k => `<span><b>${+b[k] > 0 ? '+' : ''}${+b[k]}</b> ${e(k)}</span>`);
    if (+it.dp) l.unshift(`<span><b>${+it.dp}</b> dano fixo</span>`);
    for (const x of R().barrasDoItem ? R().barrasDoItem(it) : []) l.push(`<span><b>${x.v > 0 ? '+' : ''}${x.v}</b> ${e(x.n)}</span>`);      // (lote 555)
    for (const d of R().DEFESAS_ESP || []) if (+(it.def || {})[d.k]) l.push(`<span><b>${+it.def[d.k] > 0 ? '+' : ''}${+it.def[d.k]}</b> Def. ${e(d.nome)}</span>`);
    for (const [k, v] of Object.entries(R().danoDoItem ? R().danoDoItem(it) : {})) l.push(`<span><b>+${v}</b> ${e((R().ELEM_INFO[k] || {}).nome || k)}</span>`);
    return l.length ? `<div class="ar-nums">${l.join('')}</div>` : '';
  };
  const efeitosHtml = it => { const l = A().efeitos(it.ef); return (l.length ? `<ul class="ar-efs">${l.map(x => `<li>${e(A().texto(x))}</li>`).join('')}</ul>` : '') + (String(it.efeito || '').trim() ? `<p class="ar-txt">${e(it.efeito)}</p>` : ''); };
  function cartao(it, nivel, extra, attrs) {
    const p = R().pecaDoItem(it), s = A().semaforo(it, nivel), et = R().textoEtiquetas(it);
    return `<article class="ar-peca s-${s.s}" ${attrs || ''}><div class="ar-ic">${ico(p, 32)}</div><div class="ar-meio"><div class="ar-nome"><b>${e(nomeIt(it))}</b>${et ? `<span class="ar-et">${e(et)}</span>` : ''}${selo(it)}${it.reliquia ? '<span class="ar-selo rel">Relíquia</span>' : ''}</div>
      ${numerosHtml(it)}${efeitosHtml(it)}${s.s === 'fraco' || s.s === 'forte' ? `<div class="ar-luz">${e(s.t)}</div>` : ''}</div>${extra ? `<div class="ar-acoes">${extra}</div>` : ''}</article>`;
  }

  /* ---------- a página ---------- */
  let host = null, sel = null, filtro = { q: '', p: '' }, todos = false, jan = null;
  const vins = pc => { const ids = new Set((pc.skills && pc.skills.arvores) || []); return ((S.bib && S.bib.arvores) || []).filter(a => a && ids.has(a.id)).map(a => a.nome); };
  function pessoas() {
    const l = (S.personagens || []).filter(pc => podeEd(pc) && !(M() && M().arquivada && M().arquivada(pc)));
    const jog = l.filter(pc => !naMesa() || M().deJogador(pc)), outros = l.filter(pc => !jog.includes(pc));
    return { jog, outros };
  }
  const luzDe = pc => { let r = 'certo'; for (const it of pc.itens || []) if (it && it.equipado !== false) { const s = A().semaforo(it, pc.level).s; const x = A().evoluir(it, pc.level); if (s === 'fraco' || (x && !x.soEtiqueta)) return 'fraco'; if (s === 'forte') r = 'forte'; } return r; };
  function pagina(h) {
    if (!h) return; host = h;
    if (h.firstChild && (document.querySelector('.modal') || (h.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)))) return;
    pintar();
  }
  function pintarTudo() { if (host && host.isConnected && document.documentElement.classList.contains('modo-arsenal')) pintar(); else render(); if (jan) jan(); conferirNivel(); }
  function htmlMeio(pc) {
    const gm = mestra(), l = (pc.itens || []).filter(Boolean), eq = l.filter(it => it.equipado !== false), gu = l.filter(it => it.equipado === false);
    const botoes = (it, on) => `<button type="button" class="${on ? '' : 'primary'}" data-areq="${e(it.id)}" data-on="${on ? 0 : 1}">${on ? 'Guardar' : 'Equipar'}</button>`
      + (gm ? `${A().evoluir(it, pc.level) ? `<button type="button" class="ar-evo" data-arevo="${e(it.id)}">Evoluir</button>` : ''}<button type="button" data-ared="${e(it.id)}">Mudar</button><button type="button" data-armais="${e(it.id)}" aria-label="Mais sobre ${e(nomeIt(it))}">Mais</button>` : '');
    const um = (it, on) => cartao(it, pc.level, botoes(it, on), `data-arit="${e(it.id)}"${gm ? ' draggable="true"' : ''}`);
    return `<header class="ar-cab"><h2>${e(nomePc(pc))}</h2><span>Nível ${e(pc.level)} · F${R().faixaDoNivel(pc.level)}</span>${gm ? '<button type="button" class="primary" data-arforja="pc">+ Forjar para ' + e(nomePc(pc).split(' ')[0]) + '</button>' : ''}</header>
      <div class="ar-lugares">${LUGARES.map(([k, n]) => { const x = eq.filter(it => R().pecaDoItem(it) === k); if (!x.length && (k === 'fora' || k === 'escudo')) return ''; return `<section class="ar-lugar"><h3>${ico(k, 20)}${n}</h3>${x.map(it => um(it, true)).join('') || `<p class="ar-vazio">Nada aqui.</p>`}</section>`; }).join('')}
      ${gu.length ? `<section class="ar-lugar"><h3>Guardados</h3>${gu.map(it => um(it, false)).join('')}</section>` : ''}</div>`;
  }
  function htmlBib(pc) {
    const b = bibDe(), N = A().norm, quem = {}; for (const p of S.personagens || []) for (const it of p.itens || []) if (it && it.md) (quem[it.md] = quem[it.md] || new Set()).add(nomePc(p));
    const passa = m => (!filtro.q || N(m.nome).includes(N(filtro.q))) && (!filtro.p || R().pecaDoItem(m) === filtro.p);
    const linha = (m, por) => `<div class="ar-mod" draggable="true" data-armod="${e(m.id)}"><span class="ar-ic">${ico(R().pecaDoItem(m), 24)}</span><button type="button" class="ar-modn" data-arver="${e(m.id)}"><b>${e(m.nome)}</b><small>${e([R().textoEtiquetas(m), por ? por.join(', ') : quem[m.id] ? 'com ' + [...quem[m.id]].join(', ') : ''].filter(Boolean).join(' · '))}</small></button>${pc ? `<button type="button" class="primary" data-ardar="${e(m.id)}">Dar</button>` : ''}</div>`;
    const sug = pc && !filtro.q && !filtro.p ? A().sugerir(b, pc, vins(pc)) : [], l = b.filter(passa).sort((x, y) => x.nome.localeCompare(y.nome, 'pt'));
    return `<button type="button" class="primary ar-forjar" data-arforja="bib">+ Forjar uma peça</button>
      ${sug.length ? `<h3>Sugestões para ${e(nomePc(pc))}</h3>${sug.map(s => linha(s.m, s.por)).join('')}` : ''}
      <h3>Modelos <span>${b.length}</span></h3>
      ${b.length ? `<input type="search" class="inm" data-arq placeholder="Procurar pelo nome" value="${e(filtro.q)}" autocomplete="off" aria-label="Procurar modelo">
      <div class="ar-filp" role="group" aria-label="Tipo de peça">${LUGARES.map(([k, n]) => `<button type="button" class="${filtro.p === k ? 'on' : ''}" data-arp="${k}" aria-pressed="${filtro.p === k}" title="${n}" aria-label="${n}">${ico(k, 24)}</button>`).join('')}</div>` : ''}
      <div data-arlista>${l.map(m => linha(m)).join('') || (b.length ? '<p class="ar-vazio">Nenhum modelo assim.</p>' : '<p class="ar-vazio">Nenhum modelo ainda. O que você forjar fica guardado aqui, para dar a qualquer um.</p>')}</div>`;
  }
  function pintar() {
    if (!host || !A() || !R()) return;
    const gm = mestra(), P = pessoas(), l = P.jog.concat(P.outros); if (!l.some(pc => pc.id === sel)) sel = l.length ? l[0].id : null;
    const pc = pcDe(sel), pes = p => `<button type="button" class="ar-pes ${p.id === sel ? 'on' : ''}" data-arpes="${e(p.id)}" aria-pressed="${p.id === sel}"><i class="luz ${luzDe(p)}"></i><span>${e(nomePc(p))}</span><small>Nv ${e(p.level)}</small></button>`;
    const y = q(host, '.ar-bib') ? q(host, '.ar-bib').scrollTop : 0, ym = q(host, '.ar-corpo') ? q(host, '.ar-corpo').scrollTop : 0;
    const aberto = todos || (pc && P.outros.includes(pc));
    host.innerHTML = `<div class="ar ${gm ? '' : 'so'}"><nav class="ar-gente" aria-label="Personagens">${gm && window.FichasFalta ? FichasFalta.botao() : ''}${gm && jpend().length ? `<button type="button" class="ar-pend" data-arpend>${jpend().length === 1 ? '1 subiu de nível' : jpend().length + ' subiram de nível'}</button>` : ''}${P.jog.map(pes).join('')}
      ${P.outros.length ? `<button type="button" class="ar-tod" data-artod aria-expanded="${aberto}">${aberto ? '▾' : '▸'} NPCs (${P.outros.length})</button>${aberto ? P.outros.map(pes).join('') : ''}` : ''}</nav>
      <main class="ar-corpo">${pc ? htmlMeio(pc) : '<p class="ar-vazio">Nenhum personagem ainda.</p>'}</main>${gm ? `<aside class="ar-bib">${htmlBib(pc)}</aside>` : ''}</div>`;
    if (q(host, '.ar-bib')) q(host, '.ar-bib').scrollTop = y; if (q(host, '.ar-corpo')) q(host, '.ar-corpo').scrollTop = ym;
    ligar();
  }
  function ligar() {
    const h = host, on = (s, f) => qa(h, s).forEach(b => { b.onclick = ev => f(b, ev); }), eu = () => pcDe(sel);
    if (window.FichasFalta) FichasFalta.ligar(h, () => pintar());
    on('[data-arpes]', b => { sel = b.dataset.arpes; pintar(); }); on('[data-artod]', () => { todos = !todos; pintar(); }); on('[data-arpend]', () => janelaNivel(true));
    on('[data-areq]', b => { const pc = eu(), f0 = foto(), it = pc.itens.find(x => x.id === b.dataset.areq), liga = b.dataset.on === '1'; equipar(pc, it.id, liga); salvar(); aviso(nomeIt(it) + (liga ? ' equipado.' : ' guardado.'), () => voltar(f0, [pc.id])); });
    on('[data-arevo]', b => evoluirJa(eu(), b.dataset.arevo));
    on('[data-ared]', b => { const pc = eu(); forja({ pc, it: pc.itens.find(x => x.id === b.dataset.ared) }); });
    on('[data-armais]', b => mais(eu(), b.dataset.armais));
    on('[data-arforja]', b => forja({ pc: b.dataset.arforja === 'pc' ? eu() : null, dar: b.dataset.arforja === 'pc' }));
    on('[data-ardar]', b => { const m = bibDe().find(x => x.id === b.dataset.ardar); if (m) dar(eu(), m, true); });
    on('[data-arver]', b => verModelo(b.dataset.arver));
    on('[data-arp]', b => { filtro.p = filtro.p === b.dataset.arp ? '' : b.dataset.arp; pintar(); });
    const i = q(h, '[data-arq]'); if (i) i.oninput = () => { filtro.q = i.value; const p = i.selectionStart; pintar(); const j = q(host, '[data-arq]'); if (j) { j.focus(); j.setSelectionRange(p, p); } };
    // arrastar: o modelo ou a peça, para o meio (quem está aberto) ou para o nome de alguém
    qa(h, '[draggable]').forEach(n => { n.ondragstart = ev => { ev.dataTransfer.setData('text/plain', n.dataset.armod ? 'm:' + n.dataset.armod : 'i:' + n.dataset.arit); ev.dataTransfer.effectAllowed = 'copyMove'; q(h, '.ar').classList.add('arrasta'); }; n.ondragend = () => { const a = q(h, '.ar'); if (a) a.classList.remove('arrasta'); }; });
    const solta = (n, quem) => { n.ondragover = ev => { ev.preventDefault(); n.classList.add('cai'); }; n.ondragleave = ev => { if (!n.contains(ev.relatedTarget)) n.classList.remove('cai'); }; n.ondrop = ev => { ev.preventDefault(); n.classList.remove('cai'); const [k, id] = String(ev.dataTransfer.getData('text/plain')).split(/:(.*)/), pc = quem(); if (!pc || !id) return; if (k === 'm') { const m = bibDe().find(x => x.id === id); if (m) dar(pc, m, true); } else if (k === 'i' && pc !== eu()) passar(eu(), id, pc); }; };
    if (mestra()) { qa(h, '[data-arpes]').forEach(n => solta(n, () => pcDe(n.dataset.arpes))); const c = q(h, '.ar-corpo'); if (c) solta(c, eu); }
  }
  function evoluirJa(pc, id) {
    const it = (pc.itens || []).find(x => x && x.id === id), x = it && A().evoluir(it, pc.level); if (!x) return;
    trocarPeca(pc, id, x.it, nomeIt(it) + ' evoluiu para a F' + x.para + ': ' + x.muda.join(', ') + '.');
  }
  // as ações menos usadas de uma peça
  function mais(pc, id) {
    const it = pc.itens.find(x => x.id === id), est = A().estado(it), mo = bibDe().find(m => m.id === it.md), outros = pessoas().jog.concat(pessoas().outros).filter(p => p !== pc);
    const { m, fechar } = X().janela(nomeIt(it), `${cartao(it, pc.level)}
      <p class="wz-ajuda">${est === 'segue' ? 'Segue o modelo do Arsenal: mudar o modelo muda esta peça.' : est === 'unica' ? 'Peça única: não veio de um modelo.' : 'Vale sozinha: ' + (est === 'melhorada' ? 'foi melhorada.' : 'foi reforjada.') + ' Mudar o modelo não mexe nela.'}</p>
      <div class="ar-mais">${mo && est !== 'segue' ? `<button type="button" data-mv>Voltar ao modelo “${e(mo.nome)}”</button>` : ''}${est !== 'segue' ? '<button type="button" data-mn>Guardar no Arsenal como modelo novo</button>' : ''}
      ${outros.length ? `<label class="wz-rot">Dar para outra pessoa<select class="inm" data-mp><option value="">Escolha…</option>${outros.map(p => `<option value="${e(p.id)}">${e(nomePc(p))}</option>`).join('')}</select></label>` : ''}
      <button type="button" class="danger" data-mx>Tirar da ficha</button></div><div class="modalacts"><span style="margin-left:auto"><button type="button" data-jcancela>Fechar</button></span></div>`, 520);
    const cl = (s, f) => { const b = q(m, s); if (b) b.onclick = () => { fechar(); f(); }; }; q(m, '[data-jcancela]').onclick = fechar;
    cl('[data-mv]', () => { const n = A().deModelo(mo, { id: it.id, equipado: it.equipado !== false }); if (it.troca) n.troca = it.troca; trocarPeca(pc, it.id, n, '“' + mo.nome + '” voltou a seguir o modelo.'); });
    cl('[data-mn]', () => { const f0 = foto(), v = A().virarModelo(it); if (!v) return aviso('Dê um nome à peça primeiro.'); porBib(bibDe().concat([v.mo])); pc.itens = pc.itens.map(x => (x.id === it.id ? v.it : x)); salvar(); aviso('“' + v.mo.nome + '” entrou no Arsenal.', () => voltar(f0)); });
    cl('[data-mx]', () => { const f0 = foto(); pc.itens = pc.itens.filter(x => x.id !== it.id); salvar(); aviso('“' + nomeIt(it) + '” saiu da ficha de ' + nomePc(pc) + '.', () => voltar(f0, [pc.id])); });
    const s = q(m, '[data-mp]'); if (s) s.onchange = () => { const p = pcDe(s.value); if (p) { fechar(); passar(pc, it.id, p); } };
  }
  function verModelo(id) {
    const mo = bibDe().find(x => x.id === id); if (!mo) return;
    const quem = []; for (const p of S.personagens || []) for (const it of p.itens || []) if (it && it.md === id) quem.push(nomePc(p) + (A().estado(it) === 'segue' ? '' : ' (' + A().NOME_ESTADO[A().estado(it)].toLowerCase() + ')'));
    const { m, fechar } = X().janela(mo.nome, `${cartao(mo)}<p class="wz-ajuda">${quem.length ? 'Com: ' + e(quem.join(', ')) + '.' : 'Ninguém tem esta peça ainda.'}${(mo.cl || []).length ? ' Feita para: ' + e(mo.cl.join(', ')) + '.' : ''}</p>
      <div class="modalacts"><button type="button" class="danger" data-vx>Apagar</button><button type="button" data-vd>Duplicar</button><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Fechar</button><button type="button" class="primary" data-ve>Mudar</button></span></div>`, 560);
    q(m, '[data-jcancela]').onclick = fechar; q(m, '[data-ve]').onclick = () => { fechar(); forja({ mo }); };
    q(m, '[data-vd]').onclick = () => { fechar(); guardarModelo(A().modelo(Object.assign(copia(mo), { id: null, nome: (mo.nome + ' (cópia)').slice(0, 80) }))); };
    q(m, '[data-vx]').onclick = ev => { const b = ev.currentTarget; if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = quem.length ? 'Apagar mesmo? As peças ficam nas fichas' : 'Clique de novo para apagar'; return; } const f0 = foto(); fechar(); porBib(bibDe().filter(x => x.id !== id)); salvar(); aviso('“' + mo.nome + '” saiu do Arsenal.', () => voltar(f0)); };
  }

  /* ---------- a Forja ----------
     o: { pc, it } muda a peça de uma ficha · { mo } muda um modelo · { pc, dar } forja e dá · {} só guarda no Arsenal */
  const PASSOS = [['peca', 'A peça'], ['nivel', 'O nível'], ['nums', 'Os números'], ['faz', 'O que faz'], ['nome', 'O nome']];
  function forja(o) {
    o = o || {}; const base = o.it || o.mo || null, Rr = R(), Aa = A(); if (!Aa || !Rr || !X()) return;
    const st = base ? copia(base) : { nome: '', bonus: {} };
    st.peca = base ? Rr.pecaDoItem(base) : ''; st.bonus = st.bonus || {}; st.ef = Aa.efeitos(st.ef); st.cl = (o.mo && o.mo.cl) || [];
    if (!st.faixa) st.faixa = Rr.faixaDoNivel(o.pc ? o.pc.level : 1);
    let passo = 0, estilo = 'eq', dano = base && +base.dp ? 'dp' : st.atr || (base ? Rr.chavesDaPeca(base, st.peca)[0] : '') || 'FOR', auto = !base, noArs = !base, ed = null;
    if (dano === 'DP') dano = 'dp';
    // (lote 555) o que ela dá além dos atributos: as barras (pelo nome), a defesa contra um tipo e o dano de elemento
    st.barra = Object.assign({}, st.barra); st.def = Object.assign({}, st.def); st.dano = Object.assign({}, st.dano);
    if (o.it && o.pc && st.rec && !(Rr.temNiveis && Rr.temNiveis(st))) { for (const r of o.pc.recursos || []) if (+st.rec[r.id]) { st.barra[r.nome] = (+st.barra[r.nome] || 0) + +st.rec[r.id]; delete st.rec[r.id]; } if (!Object.keys(st.rec).length) delete st.rec; }
    const achaBarra = n => Object.keys(st.barra).find(x => Aa.norm(x) === Aa.norm(n)), nomesBarra = () => { const v = new Map(); for (const n of ['HP', 'Mana'].concat(Object.keys(st.barra), ...(o.pc ? [o.pc] : S.personagens || []).map(p => (p.recursos || []).concat(p.poderes || []).map(r => String((r && r.nome) || '').trim())))) if (n && !v.has(Aa.norm(n))) v.set(Aa.norm(n), n); return [...v.values()]; };
    const PORX = { barra: { n: k => k, os: nomesBarra }, def: { n: k => 'Def. ' + ((Rr.DEFESAS_ESP.find(d => d.k === k) || {}).nome || k), os: () => Rr.DEFESAS_ESP.map(d => d.k) }, dano: { n: k => 'Dano de ' + ((Rr.ELEM_INFO[k] || {}).nome || k), os: () => Rr.ELEM_DANO } }, vistoX = { barra: new Set(['HP', 'Mana']), def: new Set(), dano: new Set() };
    const chaveX = (t, k) => (t === 'barra' ? achaBarra(k) || k : k), porX = (t, k, v) => { k = chaveX(t, k); vistoX[t].add(k); if (v) st[t][k] = v; else delete st[t][k]; };
    function camposMais() {
      const cx = (t, k) => { const n = PORX[t].n(k), v = +st[t][chaveX(t, k)] || 0; return `<label class="fj-n fj-x"><span>${e(n)}</span><button type="button" data-fjxm="${t}" data-k="${e(k)}" data-d="-1" aria-label="Menos ${e(n)}">−</button><input type="number" class="inm" data-fjx="${t}" data-k="${e(k)}" value="${v}" aria-label="${e(n)}"><button type="button" data-fjxm="${t}" data-k="${e(k)}" data-d="1" aria-label="Mais ${e(n)}">+</button></label>`; };
      const tem = {}, sai = t => { const v = new Map(); for (const k of [...vistoX[t], ...Object.keys(st[t]).filter(k => +st[t][k])]) { const n = t === 'barra' ? Aa.norm(k) : k; if (!v.has(n)) v.set(n, k); } tem[t] = v; return [...v.values()].map(k => cx(t, k)).join(''); }, corpo = ['barra', 'def', 'dano'].map(sai).join('');
      const op = (t, rot) => { const l = PORX[t].os().filter(k => !tem[t].has(t === 'barra' ? Aa.norm(k) : k)); return l.length ? `<optgroup label="${rot}">${l.map(k => `<option value="${t}:${e(k)}">${e(PORX[t].n(k))}</option>`).join('')}</optgroup>` : ''; };
      return perg('Dá mais Vida, Mana ou outra coisa?', 'Vida e Mana somam no máximo da barra enquanto a peça está em uso, e não contam na régua. Deixe 0 se não dá.') + `<div class="fj-ns">${corpo}</div><label class="wz-rot">Dar outra coisa <select class="inm" data-fjxn><option value="">Escolha…</option>${op('barra', 'Barra')}${op('def', 'Defesa contra')}${op('dano', 'Dano de elemento')}</select></label>`;
    }
    const { m, fechar, guardar } = X().janela(o.it || o.mo ? 'Forja: ' + nomeIt(base) : 'Forja', `<div class="wz fj"><ol class="wz-passos"></ol><div class="wz-meio"><aside class="wz-lado fj-lado"></aside><div class="wz-corpo"></div></div>
      <div class="modalacts wz-pe"><button type="button" data-fv>Voltar</button><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-fg>Guardar</button><button type="button" class="primary" data-fa>Avançar</button></span></div></div>`, 1000);
    if (window.FichasHabs && FichasHabs.telaToda) FichasHabs.telaToda(m); else m.classList.add('wz-tela');
    const tipoDe = p => (Aa.PECAS.find(x => x[0] === p) || ['', '', ''])[2];
    const recontar = () => { if (!auto || !st.peca) return; const x = Aa.numeros({ peca: st.peca, faixa: st.faixa, mat: st.mat, melhoria: st.melhoria, atr: dano, estilo }); st.bonus = x.bonus; if (x.dp) st.dp = x.dp; else delete st.dp; };
    const pronta = () => { const it = Object.assign({}, st); if (st.peca === 'arma') { if (dano === 'dp') delete it.atr; else { it.atr = dano; delete it.dp; } } for (const k of ['faixa', 'mat', 'melhoria']) if (!it[k]) delete it[k]; if (st.peca === 'fora') delete it.faixa; if (!it.ef.length) delete it.ef; for (const t of ['barra', 'def', 'dano']) { it[t] = Object.assign({}, it[t]); for (const k in it[t]) if (!+it[t][k]) delete it[t][k]; if (!Object.keys(it[t]).length) delete it[t]; } if (!base || !base.tipo) it.tipo = tipoDe(st.peca); return it; };
    const falta = () => (!st.peca ? ['peca', 'Escolha a peça'] : !String(st.nome || '').trim() ? ['nome', 'Falta o nome'] : null);
    const card = (g, v, t, d, on) => `<button type="button" class="wz-card${on ? ' on' : ''}" data-fj="${g}" data-v="${e(v)}" aria-pressed="${!!on}"><b>${t}</b>${d ? `<span>${d}</span>` : ''}</button>`;
    const perg = (t, a) => `<h3 class="wz-q">${t}</h3>${a ? `<p class="wz-ajuda">${a}</p>` : ''}`;
    const T = {
      peca: () => perg('Que peça é?') + `<div class="wz-cards fj-pecas">${Aa.PECAS.map(([k, n]) => card('peca', k, ico(k, 48) + n, '', st.peca === k)).join('')}</div>`,
      nivel: () => perg('Para quem está em qual nível?', o.pc ? e(nomePc(o.pc)) + ' está no nível ' + e(o.pc.level) + '.' : '') + `<div class="wz-cards">${Rr.FAIXAS_EQ.map(f => card('faixa', f.f, 'Níveis ' + f.de + ' a ' + f.ate, 'F' + f.f + (o.pc && Rr.faixaDoNivel(o.pc.level) === f.f ? ', a de agora' : ''), st.faixa === f.f)).join('')}</div>`
        + (['arma', 'armadura', 'bota', 'escudo'].includes(st.peca) ? perg('Qual é o material?', 'Ele diz até onde a peça melhora depois. Pode deixar para escolher outro dia.') + `<div class="wz-cards">${card('mat', '', 'Não sei ainda', '', !st.mat)}${[[1, 'Comum', 'melhora até +2'], [2, 'Bom', 'melhora até +4'], [3, 'Raro', 'melhora até +5']].map(([v, n, d]) => card('mat', v, n + ' (Q' + v + ')', d, +st.mat === v)).join('')}</div>` : ''),
      nums: () => {
        if (st.peca === 'fora') return perg('Soma alguma coisa?', 'Ferramentas quase nunca somam. Pode avançar.') + campos() + camposMais();
        const es = Aa.ESTILOS[st.peca], sem = Aa.semaforo(pronta());
        return (st.peca === 'arma' ? perg('O dano sai de onde?') + `<div class="wz-chips">${[['FOR', 'Força'], ['CAN', 'Canalização'], ['DES', 'Destreza'], ['AGI', 'Agilidade'], ['dp', 'Da própria arma']].map(([k, n]) => card('dano', k, n, '', dano === k)).join('')}</div>` : '')
          + (st.peca === 'acessorio' ? perg('Soma em quê?') + `<div class="wz-chips">${['FOR', 'DES', 'VIT', 'CAN', 'AGI', 'PER', 'FUR', 'ESQ'].map(k => card('dano', k, k, '', dano === k)).join('')}</div>` : '')
          + (es ? perg('Que jeito ela tem?') + `<div class="wz-chips">${es.map(([k, n]) => card('estilo', k, n, '', auto && estilo === k)).join('')}</div>` : '')
          + perg('Os números', 'O site já pôs os da régua. Mude se quiser.') + `<div class="fj-luz s-${sem.s}">${e(sem.t)}</div>` + campos() + (auto ? '' : '<button type="button" class="mini" data-fjauto>Usar os números da régua</button>') + camposMais();
      },
      faz: () => perg('Ela faz alguma coisa na luta?', 'Quando acontecer, o site mostra um aviso com “Aplicar”. Pode não ter nada.')
        + st.ef.map((x, i) => `<div class="fj-ef"><span>${e(Aa.texto(x))}</span><button type="button" data-fjed="${i}">Mudar</button><button type="button" data-fjtira="${i}" aria-label="Tirar este efeito">Tirar</button></div>`).join('')
        + (ed ? editorEf() : st.ef.length < Aa.MAX_EF ? `<button type="button" class="wz-abrir" data-fjnovo>+ ${st.ef.length ? 'Outro efeito' : 'Pôr um efeito'}</button>` : '')
        + (ed ? '' : `<label class="wz-rot">Mais alguma coisa? (texto livre, só para ler)<textarea class="wz-desc inm" rows="3" data-fjtxt maxlength="600">${e(st.efeito || '')}</textarea></label>`),
      nome: () => perg('Como ela se chama?') + `<input class="wz-nome inm" data-fjnome maxlength="80" value="${e(st.nome || '')}" placeholder="Ex.: Lâmina da Cinza" autocomplete="off">
        <div class="wz-chips">${card('rel', 1, 'É uma relíquia', '', !!st.reliquia)}</div>`
        + (o.it ? '' : perg('É de uma classe ou raça?', 'Com isso o site sugere a peça para a pessoa certa. Sem nada, serve para todos.') + `<div class="wz-chips">${((S.bib && S.bib.arvores) || []).filter(a => a && (a.categoria === 'classe' || a.categoria === 'raca')).map(a => a.nome).sort((a, b) => a.localeCompare(b, 'pt')).map(n => card('cl', n, e(n), '', st.cl.includes(n))).join('')}</div>`)
        + (o.pc && !base ? perg('Guardar no Arsenal também?') + `<div class="wz-chips">${card('ars', 1, 'Sim', 'dá para usar de novo', noArs)}${card('ars', 0, 'Não', 'peça única', !noArs)}</div>` : ''),
    };
    const campos = () => { const pri = { arma: ['FOR', 'DES', 'CAN', 'AGI', 'VIT'], armadura: ['DFF', 'DFM', 'ESQ', 'VIT'], bota: ['ESQ', 'AGI', 'FUR'], escudo: ['BLQ', 'DFF', 'DFM'] }[st.peca] || ['FOR', 'DES', 'CAN', 'AGI', 'VIT'], ks = CHAVES().filter(k => pri.includes(k) || +st.bonus[k]).concat(dano === 'dp' && st.peca === 'arma' ? ['DP'] : []);
      const cx = k => `<label class="fj-n"><span>${k === 'DP' ? 'Dano fixo' : e(k)}</span><button type="button" data-fjm="${k}" data-d="-1" aria-label="Menos ${k}">−</button><input type="number" class="inm" data-fjb="${k}" value="${k === 'DP' ? +st.dp || 0 : +st.bonus[k] || 0}"><button type="button" data-fjm="${k}" data-d="1" aria-label="Mais ${k}">+</button></label>`, outros = CHAVES().filter(k => !ks.includes(k));
      return `<div class="fj-ns">${ks.map(cx).join('')}</div>${outros.length ? `<label class="wz-rot">Somar em outra coisa <select class="inm" data-fjout><option value="">Escolha…</option>${outros.map(k => `<option>${e(k)}</option>`).join('')}</select></label>` : ''}`; };
    /* (lote 550) "Fica melhor se…": a mesma lista das cartas e das habilidades. (lote 567) Até 4 por efeito: ed.se é uma lista enquanto edita */
    let seGr = ''; const seLe = () => { if (ed.se && !Array.isArray(ed.se)) ed.se = [ed.se]; return ed.se || []; }, pronto = () => { const x = Aa.efeito(ed); return !!x && seLe().length === Aa.sesDe(x).length; };
    function seEf(ch) {
      const D = TC.condicoes, L = seLe(), f = ed.f, mx = D.maxDe('item'), g = (k, i) => k + (i || ''), sel = (v, i) => `<select class="inm" data-fjsc="${i}"><option value="">Qualquer uma</option>${(Rr.CONDICOES || []).map(c => `<option value="${e(c.id)}"${v === c.id ? ' selected' : ''}>${e(c.n)}</option>`).join('')}</select>`;
      return L.map((y, i) => `<div class="wz-cond se-l"><b>${e((D.SES.find(z => z[0] === y.s) || [])[1])}</b><button type="button" class="mini danger" data-fj="${g('esx', i)}" data-v="1" aria-label="Tirar">×</button>
        ${y.s === 'vidab' || y.s === 'alvob' ? `<div class="wz-chips">${[25, 50, 75].map(n => ch(g('esp', i), n, n + '% ou menos', '', y.p === n)).join('')}</div>` : ''}${y.s === 'perto' ? `<div class="wz-chips">${[2, 3, 4, 5].map(n => ch(g('esm', i), n, n + ' ou mais', '', y.m === n)).join('')}</div>` : ''}${y.s === 'alvoc' ? `<label class="wz-rot">Qual condição?${sel(y.c || '', i)}</label>` : ''}${y.s === 'livre' ? `<input class="inm wz-nome" data-fjsq="${i}" maxlength="80" value="${e(y.q || '')}" placeholder="Se…">` : ''}${D.GENTE.test(y.s) ? `<label class="wz-rot">Quem? (um nome, ou vários com vírgula)<input class="inm wz-nome" data-fjsnm="${i}" maxlength="120" value="${e(y.nm || '')}" placeholder="Ex.: Hedmund, Kamagoto"></label>` : ''}
        <span class="wz-rot">Então…</span><div class="wz-chips">${D.GANHOS_ITEM.filter(([k]) => (k !== 'mais' || ['dano', 'cura', 'sob'].includes(f.k)) && (k !== 'dura' || (f.k === 'cond' && +f.r > 0))).map(([k, n]) => ch(g('esk', i), k, n, '', y.k === k)).join('')}</div>
        ${y.k === 'mais' ? `<label class="wz-rot">Soma mais quanto?<input class="inm" data-fjsv="${i}" maxlength="12" value="${e(y.v || '')}" placeholder="2 ou 1d6"></label>` : ''}${y.k === 'dura' ? `<div class="wz-chips">${[1, 2, 3].map(n => ch(g('esn', i), n, '+' + n + (n === 1 ? ' rodada' : ' rodadas'), '', (y.n || 1) === n)).join('')}</div>` : ''}${y.k === 'txt' ? `<label class="wz-rot">O que acontece?<input class="inm wz-nome" data-fjst="${i}" maxlength="160" value="${e(y.txt || '')}"></label>` : ''}</div>`).join('')
        + (L.length < mx ? `<span class="wz-rot">${L.length ? 'Mais uma condição? (opcional)' : 'Depende de mais alguma coisa? (opcional)'}</span><div class="wz-chips">${D.GRUPOS.filter(([q]) => D.ses('item').some(z => z[2] === q)).map(([q, n]) => ch('esg', q, n, '', seGr === q)).join('')}</div>${seGr ? `<div class="wz-chips se-op">${D.ses('item').filter(z => z[2] === seGr).map(([k, n, , d]) => ch('esa', k, n, d, false)).join('')}</div>` : ''}` : `<p class="hint">Já são ${mx}. Tire uma para pôr outra.</p>`);
    }
    function editorEf() {
      const f = ed.f, el = Object.entries(Rr.ELEM_INFO).filter(([k]) => Rr.ELEM_DANO.includes(k)), ch = (g, v, n, d, on) => card(g, v, n, d, on);
      return `<div class="fj-novo">${perg('Quando acontece?')}<div class="wz-cards">${Aa.QUANDO.map(([k, n, d]) => ch('eq', k, n, d, ed.q === k)).join('')}</div>
        ${ed.q === 'cada' ? `<div class="wz-chips">${[2, 3, 4, 5].map(n => ch('en', n, 'A cada ' + n, '', ed.n === n)).join('')}</div>` : ''}${ed.q === 'mesmo' ? `<div class="wz-chips">${[2, 3, 4, 5].map(n => ch('en', n, 'No ' + n + 'º golpe', '', ed.n === n)).join('')}</div><span class="wz-rot">Bateu em outro no meio?</span><div class="wz-chips">${ch('eg', '', 'A conta recomeça', 'precisam ser seguidos', !ed.g)}${ch('eg', '1', 'A conta espera', 'volta de onde parou', !!ed.g)}</div>` : ''}${ed.q === 'vida' ? `<div class="wz-chips">${[10, 25, 50, 75].map(n => ch('en', n, n + '% da Vida', '', ed.n === n)).join('')}</div>` : ''}
        ${ed.q === 'inimigo' ? `<span class="wz-rot">Habilidade de que tipo?</span><div class="wz-chips">${ch('eti', '', 'Qualquer uma', '', !ed.ti)}${Aa.TIPOS_HAB.map(([k, n]) => ch('eti', k, n, '', ed.ti === k)).join('')}${el.map(([k, x]) => ch('eti', k, e(x.nome), '', ed.ti === k)).join('')}</div>` : ''}
        ${ed.q ? perg('O que ela faz?') + `<div class="wz-chips">${Aa.FAZ.map(([k, n]) => ch('ek', k, n, '', f.k === k)).join('')}</div>` : ''}
        ${['dano', 'cura', 'sob'].includes(f.k) ? `<div class="wz-linha"><label class="wz-rot">Quanto?<input class="inm" data-fjv value="${e(f.v || '')}" placeholder="4 ou 2d6" maxlength="12"></label></div>` : ''}
        ${f.k === 'dano' ? `<div class="wz-chips">${ch('eel', '', 'Sem elemento', '', !f.el)}${el.map(([k, x]) => ch('eel', k, e(x.nome), '', f.el === k)).join('')}</div>` : ''}
        ${f.k === 'cond' ? `<div class="wz-linha"><label class="wz-rot">Qual?<select class="inm" data-fjc><option value="">Escolha…</option>${(Rr.CONDICOES || []).map(c => `<option value="${e(c.id)}"${f.c === c.id ? ' selected' : ''}>${e(c.n)}</option>`).join('')}</select></label><label class="wz-rot">Por quantas rodadas? (0: até tirar)<input type="number" min="0" max="99" class="inm" data-fjr value="${+f.r || 0}"></label></div>` : ''}
        ${f.k === 'texto' ? `<label class="wz-rot">O que acontece?<input class="inm wz-nome" data-fjt maxlength="200" value="${e(f.t || '')}" placeholder="Ex.: a lâmina brilha e mostra quem está escondido"></label>` : ''}
        ${f.k ? `<span class="wz-rot">Em quem?</span><div class="wz-chips">${ch('eem', 'alvo', 'No inimigo', '', (f.em || Aa.ALVOS[f.k][0]) === 'alvo')}${ch('eem', 'eu', 'Em quem usa', '', (f.em || Aa.ALVOS[f.k][0]) === 'eu')}</div>
          <span class="wz-rot">Precisa rolar alguma coisa antes?</span><div class="wz-chips">${Aa.TESTE.filter(([k]) => k !== 'disputa' || (f.em || Aa.ALVOS[f.k][0]) === 'alvo').map(([k, n]) => ch('ete', k, n, '', ((ed.te || {}).k || '') === k)).join('')}</div>
          ${ed.te && ed.te.k === 'dado' ? `<div class="wz-chips">${[6, 10, 12, 20, 100].map(n => ch('etd', n, '1d' + n, '', ed.te.d === n)).join('')}</div>` : ''}${ed.te && ed.te.k !== 'dado' ? `<div class="wz-chips">${Aa.ATR_TE.map(a => ch('eta', a, a, '', ed.te.a === a)).join('')}</div>` : ''}${ed.te && ed.te.k !== 'disputa' ? `<label class="wz-rot">Dá certo tirando quanto, ou mais?<input type="number" class="inm" min="1" max="9999" data-fjtn value="${ed.te.n}"></label>` : ''}
          <span class="wz-rot">Quantas vezes?</span><div class="wz-chips">${Aa.LIM.map(([k, n]) => ch('elim', k, n, '', (ed.lim || '') === k)).join('')}</div>` : ''}
        ${f.k ? seEf(ch) : ''}
        <div class="modalacts"><button type="button" data-fjenao>Desistir</button><button type="button" class="primary" data-fjesim ${pronto() ? '' : 'disabled'}>Pôr este efeito</button></div></div>`;
    }
    function lado() { const it = pronta(), x = falta(); q(m, '.fj-lado').innerHTML = (st.peca ? cartao(Object.assign({}, it, { nome: st.nome || 'Sem nome ainda' })) : '<p class="wz-ajuda">A peça aparece aqui.</p>') + (x ? `<button type="button" class="fj-falta" data-fjir="${x[0]}">${x[1]}</button>` : '<div class="fj-ok">Pronta para guardar</div>'); const b = q(m, '[data-fjir]'); if (b) b.onclick = () => { passo = PASSOS.findIndex(p => p[0] === b.dataset.fjir); tela(); }; q(m, '[data-fg]').disabled = !!x; }
    function tela(manter) {
      const c = q(m, '.wz-corpo'), y = c.scrollTop; q(m, '.wz-passos').innerHTML = PASSOS.map(([k, n], i) => `<li><button type="button" class="wz-p${i === passo ? ' on' : i < passo ? ' visto' : ''}" data-fjp="${i}"${i && !st.peca ? ' disabled' : ''}><i>${i + 1}</i>${n}</button></li>`).join('');
      c.innerHTML = T[PASSOS[passo][0]](); c.scrollTop = manter ? y : 0; q(m, '[data-fv]').disabled = !passo; const ult = passo === PASSOS.length - 1; q(m, '[data-fa]').textContent = ult ? (o.dar ? 'Guardar e dar a ' + nomePc(o.pc).split(' ')[0] : 'Guardar') : 'Avançar'; q(m, '[data-fg]').hidden = ult; lado();
      if (PASSOS[passo][0] === 'nome' && !manter) { const n = q(m, '[data-fjnome]'); if (n) n.focus(); }
    }
    const conf = () => { const b = q(m, '[data-fjesim]'); if (b) b.disabled = !pronto(); };
    m.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b || !m.contains(b)) return; const d = b.dataset, v = d.v;
      if (d.fjp != null) { passo = +d.fjp; ed = null; return tela(); }
      if (d.fv != null) { passo = Math.max(0, passo - 1); ed = null; return tela(); }
      if (d.fa != null) { if (passo === PASSOS.length - 1) return fim(); if (!st.peca) return lado(); if (ed && Aa.efeito(ed)) porEf(); ed = null; passo++; return tela(); }
      if (d.fg != null) return fim();
      if (d.fj) {
        if (d.fj === 'peca') { if (st.peca !== v) { st.peca = v; auto = true; estilo = 'eq'; dano = v === 'acessorio' ? 'CAN' : 'FOR'; delete st.dp; delete st.dist; st.tipo = tipoDe(v); recontar(); } passo = v === 'fora' ? 2 : 1; return tela(); }
        if (d.fj === 'faixa') { st.faixa = +v; recontar(); } if (d.fj === 'mat') { if (v) st.mat = +v; else delete st.mat; } if (d.fj === 'dano') { dano = v; auto = true; recontar(); } if (d.fj === 'estilo') { estilo = v; auto = true; recontar(); }
        if (d.fj === 'rel') { if (st.reliquia) delete st.reliquia; else st.reliquia = true; } if (d.fj === 'cl') st.cl = st.cl.includes(v) ? st.cl.filter(x => x !== v) : st.cl.concat([v]); if (d.fj === 'ars') noArs = v === '1';
        if (d.fj === 'eq') { ed.q = v; if (v !== 'mesmo') delete ed.g; if (v === 'cada' || v === 'mesmo') ed.n = 3; else if (v === 'vida') ed.n = 25; else delete ed.n; if (v !== 'inimigo') delete ed.ti; } if (d.fj === 'en') ed.n = +v; if (d.fj === 'eg') { if (v) ed.g = 1; else delete ed.g; } if (d.fj === 'eti') ed.ti = v; if (d.fj === 'ek') ed.f = { k: v, v: ed.f.v, em: null }; if (d.fj === 'eel') ed.f.el = v; if (d.fj === 'eem') ed.f.em = v; if (d.fj === 'elim') ed.lim = v; if (d.fj === 'ete') ed.te = v === 'dado' ? { k: v, d: 20, n: 13 } : v ? { k: v, a: (ed.te && ed.te.a) || 'CAN', n: 15 } : null; if (d.fj === 'etd') { ed.te.d = +v; ed.te.n = Math.ceil(+v / 2) + 1; } if (d.fj === 'eta') ed.te.a = v;
        if (d.fj === 'esg') seGr = seGr === v ? '' : v; if (d.fj === 'esa') { ed.se = seLe().concat([{ s: v, k: 'so', p: 50, m: 3, n: 1 }]).slice(0, TC.condicoes.maxDe('item')); seGr = ''; }
        { const z = /^es([xpmkn])(\d?)$/.exec(d.fj), y = z && seLe()[+z[2] || 0]; if (y) { if (z[1] === 'x') { ed.se = seLe().filter(w => w !== y); if (!ed.se.length) delete ed.se; } else if (z[1] === 'k') y.k = v; else y[z[1]] = +v; } }      // (lote 550)
        return tela(true);
      }
      if (d.fjm) { auto = false; if (d.fjm === 'DP') st.dp = Math.max(0, (+st.dp || 0) + +d.d); else st.bonus[d.fjm] = (+st.bonus[d.fjm] || 0) + +d.d; return tela(true); }
      if (d.fjxm) { porX(d.fjxm, d.k, (+st[d.fjxm][chaveX(d.fjxm, d.k)] || 0) + +d.d); return tela(true); }
      if (d.fjauto != null) { auto = true; recontar(); return tela(true); }
      if (d.fjnovo != null) { ed = { q: '', f: {} }; return tela(true); }
      if (d.fjed != null) { ed = copia(st.ef[+d.fjed]); ed._i = +d.fjed; return tela(true); }
      if (d.fjtira != null) { st.ef.splice(+d.fjtira, 1); return tela(true); }
      if (d.fjenao != null) { ed = null; return tela(true); } if (d.fjesim != null) { porEf(); return tela(true); }
    });
    function porEf() { const x = Aa.efeito(ed); if (!x) return; if (ed._i != null) st.ef[ed._i] = x; else st.ef.push(x); ed = null; }
    m.addEventListener('input', ev => {
      const t = ev.target, d = t.dataset; if (d.fjnome != null) st.nome = t.value; if (d.fjtxt != null) st.efeito = t.value; if (d.fjv != null) ed.f.v = t.value; if (d.fjr != null) ed.f.r = +t.value; if (d.fjtn != null) ed.te.n = +t.value; if (d.fjt != null) ed.f.t = t.value; { const L = ed ? seLe() : []; if (d.fjsq != null) L[+d.fjsq].q = t.value; if (d.fjsv != null) L[+d.fjsv].v = t.value; if (d.fjst != null) L[+d.fjst].txt = t.value; if (d.fjsnm != null) L[+d.fjsnm].nm = t.value; }
      if (d.fjx) porX(d.fjx, d.k, Math.round(+t.value || 0));
      if (d.fjb) { auto = false; if (d.fjb === 'DP') st.dp = +t.value || 0; else st.bonus[d.fjb] = +t.value || 0; const s = Aa.semaforo(pronta()), z = q(m, '.fj-luz'); if (z) { z.className = 'fj-luz s-' + s.s; z.textContent = s.t; } } conf(); lado();
    });
    m.addEventListener('change', ev => { const t = ev.target, d = t.dataset; if (d.fjc != null) { ed.f.c = t.value; conf(); } if (d.fjsc != null) { seLe()[+d.fjsc].c = t.value; conf(); } if (d.fjxn != null && t.value) { const i = t.value.indexOf(':'), tp = t.value.slice(0, i), k = t.value.slice(i + 1); vistoX[tp].add(k); tela(true); const c = [...m.querySelectorAll('[data-fjx]')].find(x => x.dataset.fjx === tp && x.dataset.k === k); if (c) { c.focus(); c.select(); } } if (d.fjout != null && t.value) { auto = false; st.bonus[t.value] = 1; tela(true); } });
    function fim() {
      const x = falta(); if (x) { passo = PASSOS.findIndex(p => p[0] === x[0]); return tela(); }
      const it = pronta(); fechar();
      if (o.it) { delete it.cl; const antes = Aa.estado(o.it), n = Object.assign({}, it); trocarPeca(o.pc, o.it.id, n, '“' + nomeIt(it) + '” foi salva.' + (antes === 'segue' && Aa.estado(n) !== 'segue' ? ' Agora ela vale sozinha: o modelo não mexe mais nela.' : '')); return; }
      const mo = Aa.modelo(Object.assign({}, it, { id: o.mo ? o.mo.id : null })); if (!mo) return;
      if (o.pc && o.dar) { const f0 = foto(), novo = Aa.deModelo(mo, { equipado: false }); if (noArs) porBib(bibDe().concat([mo])); else { delete novo.md; delete novo.mb; } o.pc.itens = (o.pc.itens || []).concat([novo]); equipar(o.pc, novo.id, true); salvar(); aviso('“' + mo.nome + '” foi para ' + nomePc(o.pc) + (noArs ? ' e ficou no Arsenal' : '') + '.', () => voltar(f0)); if (o.depois) o.depois(novo.id); return; }
      guardarModelo(mo);
    }
    if (o.peca && !base) { st.peca = o.peca; st.tipo = tipoDe(o.peca); passo = 1; }
    recontar(); tela(); const ini = JSON.stringify([st, dano]); if (guardar) guardar({ sujo: () => JSON.stringify([st, dano]) !== ini, salvar: fim });
  }

  /* ---------- subiu de nível ---------- */
  // (lote 546) nada abre sozinho: quem joga pede (tc/pedidos.js). Aqui fica só a marca "subiu de nível" no Arsenal
  const jpend = () => (mestra() && A() ? A().pendentes(pessoas().jog, vistos()).pend : []);
  function conferirNivel() {
    if (!A() || !mestra() || (naMesa() && !(S.segredos && typeof S.segredos === 'object'))) return;
    const r = A().pendentes(pessoas().jog, vistos());
    if (Object.keys(r.novos).length) { porVistos(Object.assign({}, vistos(), r.novos)); save(); }
  }
  function janelaNivel(volta) {
    if (typeof volta !== 'function') volta = null; if (document.querySelector('.ar-nivel')) return; const l = jpend(); if (!l.length || !X()) return; let i = 0;
    const { m, fechar } = X().janela('Subiu de nível', '<div class="ar-nivel"></div>', 760);
    const fim = () => { jan = null; fechar(); if (volta) volta(); };
    const pinta = () => {
      if (!m.isConnected) { jan = null; return; } const p = jpend(); if (!p.length) return fim(); i = Math.min(i, p.length - 1); const x = p[i], pc = x.pc;
      q(m, '.ar-nivel').innerHTML = `<h2>${e(nomePc(pc))} foi do nível ${x.de} para o ${x.para}</h2>
        ${x.pecas.length ? `<p class="wz-ajuda">Estas peças ficaram para trás:</p>${x.pecas.map(y => `<div class="ar-sobe"><span class="ar-ic">${ico(R().pecaDoItem(y.antes), 32)}</span><div><b>${e(y.nome)}</b><span>${e(y.muda.join(', '))}</span></div><button type="button" class="primary" data-nevo="${e(y.id)}">Evoluir</button></div>`).join('')}${x.pecas.length > 1 ? '<button type="button" data-ntodas>Evoluir todas</button>' : ''}` : '<p class="ar-certo">O que está equipado já serve para este nível.</p>'}
        ${A().faltam(pc).map(p => `<div class="ar-sobe"><span class="ar-ic">${ico(p, 32)}</span><div><b>${{ arma: 'Sem arma', armadura: 'Sem armadura', bota: 'Sem botas' }[p]}</b></div><button type="button" data-nfaz="${p}">Forjar</button></div>`).join('')}
        <label class="ar-check"><input type="checkbox" data-nok> <span>Eu atualizei os equipamentos de ${e(nomePc(pc))}</span></label>
        <div class="modalacts"><button type="button" data-ndep>Ver depois</button>${p.length > 1 ? `<span style="margin-left:auto">${i + 1} de ${p.length}</span><button type="button" data-nprox>Próximo</button>` : ''}</div>`;
      qa(m, '[data-nevo]').forEach(b => { b.onclick = () => evoluirJa(pc, b.dataset.nevo); });
      qa(m, '[data-nfaz]').forEach(b => { b.onclick = () => { fim(); forja({ pc, dar: true, peca: b.dataset.nfaz, depois: () => janelaNivel(true) }); }; });
      const t = q(m, '[data-ntodas]'); if (t) t.onclick = () => { const f0 = foto(); for (const y of x.pecas) pc.itens = pc.itens.map(it => (it.id === y.id ? y.it : it)); salvar(); aviso('Os equipamentos de ' + nomePc(pc) + ' evoluíram.', () => voltar(f0, [pc.id])); };
      q(m, '[data-ndep]').onclick = fim; const n = q(m, '[data-nprox]'); if (n) n.onclick = () => { i = (i + 1) % p.length; pinta(); };
      q(m, '[data-nok]').onchange = () => { const f0 = foto(); porVistos(Object.assign({}, vistos(), { [pc.id]: +pc.level })); save(); aviso('Equipamentos de ' + nomePc(pc) + ' conferidos no nível ' + pc.level + '.', () => { porVistos(f0.v); salvar(); }); if (jpend().length) pinta(); else fim(); if (host && host.isConnected) pintar(); conferirNivel(); };
    };
    jan = pinta; pinta(); const x = q(m, '[data-jx]'); if (x) x.addEventListener('click', () => { jan = null; });
  }

  // quem joga: o próprio Arsenal, numa janela da ficha
  function abrir(pc) {
    const { m } = X().janela('Arsenal', '<div class="ar-jan"></div>', 1100); const h0 = host, s0 = sel; host = q(m, '.ar-jan'); sel = pc.id; pintar();
    jan = () => { if (m.isConnected) pintar(); else { host = h0; sel = s0; jan = null; } };
  }
  return { pendentes: jpend, jogadores: () => pessoas().jog, evoluir: evoluirJa, pagina, forja, abrir, selo, conferirNivel, janelaNivel, bibDe, efeitosHtml, _estado: () => ({ sel, vistos: vistos() }) };
})();
