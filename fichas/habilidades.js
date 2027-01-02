/* Tiny Cats · Fichas · o editor de habilidades (lote 224). A aba "Passivas e habilidades".
   · Cada habilidade é escrita no editor: o básico (nome, tipo, categoria, a raça ou a classe a que pertence), o custo (a
     barra e quanto), a mira e a área no mapa (com um desenho de hexágonos), os efeitos (Dano e Cura em tier, condições,
     mover, zona no chão, invocar token ou cópias), os graus (Básico → Avançado → Supremo → Absoluto: os pontos de
     uso de cada um e o que melhora) e o Overdrive (abre no Absoluto: a barra, quanto enche por uso e no descanso, e o que faz).
   · A biblioteca (só quem mestra; numa mesa, fichas:segredos habBib): filtros por raça, classe, efeito e autor (mestre ou
     jogador). "Dar a…" põe a habilidade na ficha (ligada: mudar na biblioteca muda em todas as fichas; os pontos de uso de
     cada personagem ficam).
   · Quem joga escreve as próprias habilidades, e elas valem na hora. No aparelho de quem mestra, elas entram sozinhas na
     biblioteca, com a etiqueta "jogador".
   · Na ficha de quem mestra, as habilidades da biblioteca ligadas à raça ou à classe do personagem aparecem para dar.
   · Os pontos de uso e o Overdrive ficam no estado (estado.hab); as Cenas somam a cada uso; quem mestra dá bônus à mão
     ("+5", "-2", Enter).
   As contas são de TC.habilidades (tc/habilidades.js). Usa da página: S, save, render, renderFicha, toast, uid;
   FichasMesa, FichasExtras. */
window.FichasHabs = (() => {
  'use strict';
  const H = () => (window.TC && TC.habilidades) || null;
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null);
  const X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CHAVE_LOCAL = 'tc:habBib';
  const naMesa = () => !!(M() && M().ativo());
  const mestra = () => !naMesa() || M().mestre();
  const podeEd = pc => !!pc && (!M() || M().podeEditar(pc));
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null;
  const rnd = () => Math.random().toString(36).slice(2, 10);
  const aviso = (t, f) => { const x = X(); if (x && x.aviso) x.aviso(t, f ? 'Desfazer' : null, f || null, 9000); else toast(t); };
  const lista = pc => (H() ? H().lista(pc && pc.habilidades) : []);
  const gravarLista = (pc, l) => { pc.habilidades = H().lista(l); };
  const prog = (pc, id) => H().prog(pc && pc.estado, id);
  function gravarProg(pc, id, p) {
    const est = pc.estado && typeof pc.estado === 'object' ? pc.estado : (pc.estado = {});
    const hb = est.hab && typeof est.hab === 'object' ? est.hab : (est.hab = {});
    if (p.u || p.o) hb[id] = { u: p.u, o: p.o }; else delete hb[id];
  }

  /* ---------- a biblioteca ---------- */
  function bibDe() {
    if (!H()) return [];
    if (naMesa()) return mestra() ? H().normBib(S.segredos && S.segredos.habBib) : [];
    try { return H().normBib(JSON.parse(localStorage.getItem(CHAVE_LOCAL) || '[]')); } catch (_) { return []; }
  }
  function porBib(l) {
    const b = H().normBib(l);
    if (naMesa()) {
      if (!mestra()) return;
      const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
      if (b.length) s.habBib = b; else delete s.habBib;
    } else { try { if (b.length) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(b)); else localStorage.removeItem(CHAVE_LOCAL); } catch (_) { /* sem espaço */ } }
  }
  // mudar um molde muda as cópias de todas as fichas (o id de cada cópia fica, e com ele os pontos de uso)
  // (lote 526) as combinações guardam o nome e o desenho das cartas delas: a carta mudou, elas acompanham
  function acertarCombos(mo) {
    if (!mo.ct) return; const nova = c => { let mexeu = false; const l = c.cj.l.map(y => { if (y.m !== mo.id) return y; const z = Object.assign({ m: mo.id, n: mo.nome, sb: mo.ct.sb, np: mo.ct.np }, mo.ct.img ? { img: mo.ct.img } : null); if (JSON.stringify(z) !== JSON.stringify(y)) mexeu = true; return z; }); return mexeu ? Object.assign({}, c, { cj: Object.assign({}, c.cj, { l }) }) : c; };
    const b = bibDe(), b2 = b.map(h => (h.cj ? nova(h) : h)); if (b2.some((h, i) => h !== b[i])) porBib(b2);
    for (const pc of S.personagens || []) { const l = lista(pc), l2 = l.map(h => (h.cj ? nova(h) : h)); if (l2.some((h, i) => h !== l[i])) gravarLista(pc, l2); }
  }
  function espalhar(mo) {
    let n = 0; acertarCombos(mo);
    for (const pc of S.personagens || []) {
      const l = lista(pc); if (!l.some(h => h.m === mo.id)) continue;
      gravarLista(pc, l.map(h => (h.m === mo.id ? Object.assign(H().copia(mo, h.id), { tipo: h.tipo === 'Inativo' ? 'Inativo' : mo.tipo }) : h))); n++;
    }
    // (lote 432) e muda onde ela é ação de uma invocação (nas fichas e na própria biblioteca)
    const nasAcoes = h => { const l = h.sp && h.sp.inv && h.sp.inv.acoes; if (!l || !l.some(y => y.h.m === mo.id)) return null; const c = JSON.parse(JSON.stringify(h)); c.sp.inv.acoes = l.map(y => (y.h.m === mo.id ? { g: y.g, h: H().copia(mo, y.h.id) } : y)); return c; };
    for (const pc of S.personagens || []) { const l = lista(pc), l2 = l.map(h => nasAcoes(h) || h); if (l2.some((h, i) => h !== l[i])) { gravarLista(pc, l2); n++; } }
    { const b = bibDe(), b2 = b.map(h => nasAcoes(h) || h); if (b2.some((h, i) => h !== b[i])) porBib(b2); }
    return n;
  }
  // (lote 480) a raça que traz uma classe por natureza: Kitsune (a comum, a Ayto…) → Mushishi. Só a Nirus não é (regra do Dalmo)
  const MUSHI = { classe: 'Mushishi', hab: 'hm_mushatrv' };
  const kitsune = pc => { const ids = new Set(((pc && pc.skills && pc.skills.arvores) || [])); return ((S.bib && S.bib.arvores) || []).some(a => a && a.categoria === 'raca' && ids.has(a.id) && /^kitsune\b/i.test(String(a.nome || '').trim()) && !/\bnirus\b/i.test(a.nome)); };
  const porNatureza = pc => (kitsune(pc) ? [MUSHI.classe] : []);
  /* no aparelho de quem mestra: as habilidades escritas por jogadores entram na biblioteca (ou a atualizam) sozinhas */
  function conferir() {
    if (!H() || !mestra()) return false;
    const bib = bibDe(); let mudou = false;
    for (const pc of S.personagens || []) {
      const l = lista(pc); let mexeu = false;
      for (const h of l) {
        if (h.autor !== 'jogador' || !String(h.nome || '').trim()) continue;
        if (!h.m) { h.m = 'hm_' + rnd(); mexeu = true; }
        const mo = H().molde(h), i = bib.findIndex(b => b.id === h.m);
        if (i < 0) { bib.push(mo); mudou = true; }
        else if (JSON.stringify(bib[i]) !== JSON.stringify(mo)) { bib[i] = mo; mudou = true; }
      }
      if (mexeu) { gravarLista(pc, l); mudou = true; }
    }
    // (lote 480) quem é Kitsune nasce Mushishi: a Atravessar entra na ficha uma vez só (se o mestre tirar, não volta)
    const mu = bib.find(b => b.id === MUSHI.hab);
    if (mu) for (const pc of S.personagens || []) {
      if (!podeEd(pc) || !kitsune(pc)) continue; const est = pc.estado && typeof pc.estado === 'object' ? pc.estado : (pc.estado = {}); if (est.mushi) continue;
      est.mushi = 1; mudou = true; const l = lista(pc); if (!l.some(h => h.m === mu.id)) { l.push(H().copia(mu)); gravarLista(pc, l); }
    }
    if (mudou) { porBib(bib); save(); }
    return mudou;
  }

  /* ---------- as raças e as classes (da biblioteca de árvores) ---------- */
  const arvores = () => ((S.bib && S.bib.arvores) || []).filter(a => a && (a.categoria === 'raca' || a.categoria === 'classe'));
  const nomesDe = cat => [...new Set(arvores().filter(a => a.categoria === cat).map(a => String(a.nome || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  function vinculosDe(pc) {
    const ids = new Set(((pc && pc.skills && pc.skills.arvores) || []));
    return [...new Set(arvores().filter(a => ids.has(a.id)).map(a => String(a.nome || '').trim()).filter(Boolean).concat(porNatureza(pc)))];
  }
  // (lote 226) as árvores com habilidades (para copiar) e o que uma habilidade de árvore vira no editor
  const arvoresComNos = () => ((S.bib && S.bib.arvores) || []).filter(a => a && Array.isArray(a.nodes) && a.nodes.some(n => n && n.nome)).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  function daArvore(a, n) {
    const gs = Array.isArray(n.graus) ? n.graus.filter(Boolean) : [], g0 = gs[0] || {};
    const u = Array.isArray(g0.uso) && g0.uso.length ? g0.uso[0] : null;
    const bd = window.TC && TC.barras && TC.barras.defDaArvore ? TC.barras.defDaArvore(a) : null;
    let sp = null;
    try { sp = (TC.habsAcoes && TC.habsAcoes.de(n.id, 1)) || (TC.habsLer && (TC.habsLer.doNo(n) || [])[0]) || null; } catch (_) { sp = null; }
    const tipo = /passiv/i.test(String(n.tipo || '') + ' ' + String(n.forma || '')) || !u ? 'Passivo' : /rea[çc]/i.test(String(n.tipo || '')) ? 'Reativo' : 'Ativo';
    const desc = [String(g0.texto || '').trim(), String(n.desc || '').replace(/^[^\n]*\n/, '').trim()].filter(Boolean).join('\n');
    return { nome: n.nome, desc, tipo, cat: a.categoria === 'raca' ? 'raca' : a.categoria === 'classe' ? 'classe' : 'especial', vin: a.categoria === 'raca' || a.categoria === 'classe' ? a.nome : '',
      custo: u ? { b: String(u.b || (bd && bd.nome) || '').trim(), v: Math.abs(parseInt(String(u.v), 10)) || 0 } : null, sp,
      graus: gs.length > 1 ? [1, 2, 3, 4].map(i => ({ txt: gs[i] ? String(gs[i].texto || '').slice(0, 400) : '' })) : undefined };
  }
  const barrasDe = pc => [...new Set(['Mana'].concat(((pc && pc.recursos) || []).map(r => String((r && r.nome) || '').trim()).filter(Boolean), ['Vida']))];   // (lote 238: a Mana, de todas as classes, sempre)
  // (lote 238) a natureza da habilidade: o desenho do elemento e a cor do tipo de dano (a Proibida, roxa, por cima)
  const R_ = () => (window.TC && TC.rules) || null;
  function elemSvg(k, px) { const R = R_(); return R && R.svgElem && R.ELEM_INFO && R.ELEM_INFO[k] ? `<span class="hb-el" style="color:${R.ELEM_INFO[k].cor}" title="${e(R.ELEM_INFO[k].nome)}">${R.svgElem(k, px || 14)}</span>` : ''; }
  // (lote 243) a régua do mestre (cfg.regua; sem ela, a aprovada) e o atributo da prévia (o da ficha; sem ficha, 16)
  const reguaAtual = () => (S.cfg && Array.isArray(S.cfg.regua) ? S.cfg.regua : null);
  function atribDe(pc, td) {
    let t = null; try { if (pc && typeof calcular === 'function') t = calcular(pc).tot; } catch (er) { t = null; }
    if (!t) return { v: 16, de: 'um personagem médio de nível 5' };
    const v = td === 'forca' ? t.FOR : td === 'canal' ? t.CAN : td === 'hib' ? Math.round((t.FOR + t.CAN) / 2) : Math.max(t.FOR, t.CAN);
    return { v: Number(v) || 0, de: (pc.nome || 'o personagem') + ' (' + (td === 'forca' ? 'FOR' : td === 'canal' ? 'CAN' : td === 'hib' ? 'média de FOR e CAN' : 'o maior entre FOR e CAN') + ' ' + v + ')' };
  }
  const corIc = h => { const R = R_(); return (h.el && R && R.ELEM_INFO && R.ELEM_INFO[h.el] && R.ELEM_INFO[h.el].cor) || corDaHab(h) || '#e6ab4f'; };
  const icHtml = (h, px) => { const Hh = H(); return h && h.ic && Hh && Hh.iconeSvg ? `<span class="hb-ic">${Hh.iconeSvg(h.ic, corIc(h), px || 18)}</span>` : ''; };
  function corDaHab(h) { const H = window.TC && TC.habilidades; if (!H || !h) return ''; if (h.proib) return H.COR_PROIBIDA; const t = (H.TDS || []).find(x => x[0] === h.td); return t ? t[2] : ''; }

  /* ---------- o desenho ---------- */
  const NOME_CAT = { classe: 'Classe', raca: 'Raça', especial: 'Especial' };
  function chips(h) {
    const H = window.TC && TC.habilidades, td = H && (H.TDS || []).find(x => x[0] === h.td);
    return `<span class="hb-chip t-${e((h.tipo || 'Ativo').toLowerCase())}">${e(h.tipo)}</span><span class="hb-chip">${e(NOME_CAT[h.cat] || 'Especial')}${h.vin ? ' · ' + e(h.vin) : ''}</span>`
      + (h.ct ? '<span class="hb-chip hb-carta">Carta</span>' : h.cj ? '<span class="hb-chip hb-carta">Combinação de cartas</span>' : '') + (h.nt && window.TC.musica ? (window.TC.musica.estilo(document), window.TC.musica.linha(h.nt, 14)) : '') + (h.rasc ? '<span class="hb-chip hb-rasc">Rascunho</span>' : '') + (h.rec && H && H.textoRecarga ? `<span class="hb-chip">${e(H.textoRecarga(h.rec))}</span>` : '')
      + (h.gat && H && H.GATILHOS ? `<span class="hb-chip">${e((H.GATILHOS.find(g => g[0] === h.gat) || [, ''])[1])}</span>` : '')
      + (td ? `<span class="hb-chip hb-td" style="--hc:${td[2]}">${e(td[1])}</span>` : '') + (h.proib ? `<span class="hb-chip hb-td" style="--hc:${H.COR_PROIBIDA}">Proibida</span>` : '') + (h.el ? elemSvg(h.el) : '')
      + (h.autor ? `<span class="hb-chip hb-${h.autor}" title="Escrita por ${h.autor === 'mestre' ? 'quem mestra' : 'um jogador'}">${h.autor === 'mestre' ? 'Mestre' : 'Jogador'}</span>` : '');
  }
  /* (lote 346) quase subindo: a habilidade que já fez 80% do caminho até o próximo grau */
  const QUASE = 0.8;
  function quase(pc, h) { const Hh = H(), p = prog(pc, h.id), px = Hh && h.graus ? Hh.proximo(h, p.u) : null; return px && px.ate > px.de && (p.u - px.de) >= QUASE * (px.ate - px.de) ? Object.assign({ u: p.u }, px) : null; }
  const quaseSubindo = pc => (pc && Array.isArray(pc.habilidades) ? lista(pc).filter(h => h.tipo !== 'Inativo' && quase(pc, h)) : []);
  let soQuase = false;
  const SETA = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  function cartao(pc, h, ed, M_) {
    if (h.cj && !M_ && window.TC.cartas.secreta(h, prog(pc, h.id).u)) return `<div class="hb-card"><div class="hb-topo"><b>Uma combinação secreta</b> <span class="hb-chip hb-carta">Combinação de cartas</span></div><p class="hb-d">Alguma sequência das suas cartas acende algo. Descubra jogando.</p></div>`;      // (lote 526)
    const Hh = H(), p = prog(pc, h.id), g = Hh.grauDe(h, p.u), px = Hh.proximo(h, p.u), k = e(pc.id + '|' + h.id);
    const barra = h.graus ? (px ? `<div class="hb-uso" title="${p.u} pontos de uso; ${px.prox} em ${px.ate}"><i style="width:${Math.round(Math.max(0, Math.min(1, (p.u - px.de) / Math.max(1, px.ate - px.de))) * 100)}%"></i></div><span class="hint">${p.u} de ${px.ate} para ${e(px.prox)}</span>`
      : `<span class="hint">${p.u} pontos de uso</span>`) : `<span class="hint">${p.u} pontos de uso</span>`;
    const od = Hh.temOd(h, p.u) ? `<div class="hb-od"><b>Overdrive</b> <div class="hb-uso od" title="${p.o} de ${h.od.max}"><i style="width:${Math.round(p.o / h.od.max * 100)}%"></i></div> <span class="hint">${p.o} de ${h.od.max}${Hh.odCheio(h, p) ? ' · pronto' : ''}</span>${ed ? `<span class="hb-odbtn" title="Mexer na barra à mão (outra atividade encheu, ou o mestre decidiu)"><button type="button" class="mini" data-hbod="${k}" data-v="-1" aria-label="Menos 1">−1</button><button type="button" class="mini" data-hbod="${k}" data-v="1" aria-label="Mais 1">+1</button><button type="button" class="mini" data-hbod="${k}" data-v="cheio">Encher</button><button type="button" class="mini" data-hbod="${k}" data-v="vazio">Esvaziar</button></span>` : ''}${h.od.txt ? `<div class="hint">${e(h.od.txt)}</div>` : ''}</div>` : '';
    // (lote 346) o histórico dos graus: o que cada grau alcançado deu, do Avançado até o de agora
    const gtxt = h.graus && g > 0 ? `<ul class="hb-hist">${h.graus.slice(0, g).map((gr, i) => { const dif = Hh.resumo(h, i + 1) !== Hh.resumo(h, i) ? Hh.resumo(h, i + 1) : ''; return gr.txt || dif ? `<li class="${i + 1 === g ? 'atual' : ''}"><span class="hb-grau g${i + 1}">${e(Hh.GRAUS[i + 1])}</span> ${e(gr.txt || '')}${dif && !gr.txt ? `<span class="hint">${e(dif)}</span>` : ''}</li>` : ''; }).join('')}</ul>` : '';
    const qs = quase(pc, h);
    const rs = Hh.resumo(h, g);
    return `<div class="hb-card${h.tipo === 'Inativo' ? ' off' : ''}${qs ? ' hb-quase' : ''}" data-hbc="${k}" ${Hh.hfAttrs ? Hh.hfAttrs(h) : ''}>
      <div class="hb-topo">${Hh.hfEstrela ? Hh.hfEstrela(h) : ''}<b>${e((h.ct && window.TC.cartas ? window.TC.cartas.naRaridade(h, g).nome : h.nome) || 'Sem nome')}</b> <span class="hb-grau g${g}">${e((h.ct ? window.TC.cartas.RAR : Hh.GRAUS)[g])}</span>${qs ? ` <span class="hb-quasechip" title="${qs.u} de ${qs.ate} usos: quase ${e(qs.prox)}">${SETA} quase ${e(qs.prox)}</span>` : ''} ${chips(h)}
        <span style="margin-left:auto;display:flex;gap:6px">${ed ? `<button type="button" class="mini" data-hbed="${k}">Editar</button><button type="button" class="mini danger" data-hbx="${k}" title="Tira esta habilidade da ficha">×</button>` : ''}</span></div>
      ${rs ? `<div class="hb-rs">${e(rs)}</div>` : ''}
      ${h.desc ? `<p class="hb-d">${e(h.desc)}</p>` : ''}
      ${gtxt}
      <div class="hb-prog">${barra}${M_ && ed ? `<label class="hb-bonus" title="Bônus à mão (treino, fora do combate): +5, -2… Enter grava">Bônus <input type="text" data-hbbonus="${k}" placeholder="+5" autocomplete="off"></label>` : ''}</div>
      ${od}
    </div>`;
  }
  // (lote 340) a busca, os favoritos e os filtros da lista da ficha (um filtro só, neste aparelho)
  const F_FICHA = { q: '', tp: '', el: '', g: '', o: '', fav: false };
  function painel(pc) {
    if (!H() || !pc) return '';
    const l = lista(pc), ed = podeEd(pc), M_ = mestra(), bib = M_ ? bibDe() : [];
    const vins = vinculosDe(pc), ja = new Set(l.map(h => h.m).filter(Boolean));
    const disp = M_ && ed ? bib.filter(b => b.vin && vins.includes(b.vin) && !ja.has(b.id)) : [];
    const n = l.filter(h => h.tipo !== 'Inativo').length, nq = quaseSubindo(pc).length;
    if (!nq) soQuase = false;
    return `<div class="panel${soQuase ? ' so-quase' : ''}" style="margin-bottom:18px" id="painelHabs" data-hbpc="${e(pc.id)}">
      <div class="hd"><span class="eyebrow">Passivas e habilidades</span><span class="hint" style="margin-left:8px">${n ? (n === 1 ? '1 habilidade' : n + ' habilidades') : 'nenhuma'}</span>
        <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          ${nq ? `<button type="button" class="mini hb-quasebt" data-hbquase="1" aria-pressed="${soQuase}" title="${soQuase ? 'Mostrar todas de novo' : 'Mostrar só as que estão quase subindo de grau (80% do caminho)'}">${SETA} ${nq === 1 ? '1 quase subindo' : nq + ' quase subindo'}</button>` : ''}
          ${window.FichasBalanca && (ed || M_) && l.some(h => h.tipo === 'Ativo' || h.tipo === 'Reativo') ? '<button type="button" class="mini" data-hbbal="1" title="A força e o custo de cada habilidade, lado a lado">Balança</button>' : ''}
          ${M_ ? '<button type="button" class="mini" data-hbbib="1" title="A Oficina de habilidades: todas as habilidades da mesa (com filtros), as raças e as classes">Oficina…</button>' : ''}
          ${ed ? '<button type="button" class="mini primary" data-hbnova="1">+ Habilidade</button>' : ''}</span></div>
      <div class="bd">
        ${disp.length ? `<div class="hb-disp"><span class="eyebrow">Disponíveis de ${e(vins.join(' e '))}</span><div class="hb-disp-l">${disp.map(b => `<button type="button" class="mini" data-hbdar="${e(b.id)}" title="${e(H().resumo(b, 0) || b.desc || '')}">+ ${e(b.nome)}</button>`).join('')}</div></div>` : ''}
        ${l.length > 1 && H().filtroHTML ? H().filtroHTML(F_FICHA) : ''}
        ${l.length ? l.map(h => cartao(pc, h, ed, M_)).join('') : `<div class="hint">Nenhuma habilidade ainda. ${ed ? '“+ Habilidade” abre o editor.' : ''}</div>`}
        ${FichasExtras.htmlEfeitosEquipados(pc)}
      </div></div>`;
  }

  /* ---------- o desenho de hexágonos da área ---------- */
  // (lote 228) cor: 'i' o que pega inimigos (vermelho), 'a' aliados (azul), 't' os dois (roxo); quem usa é dourado
  const HEX_COR = { i: ['rgba(224,85,85,.85)', 'rgba(224,85,85,.4)'], a: ['rgba(79,143,230,.85)', 'rgba(79,143,230,.4)'], t: ['rgba(167,116,224,.85)', 'rgba(167,116,224,.4)'] };
  function hexSvg(sp, cor) {
    const C = HEX_COR[cor] || HEX_COR[(typeof corDe === 'function' ? corDe(sp) : 'i')] || HEX_COR.i;
    const R = 5, s = 9, cel = [], w = Math.sqrt(3) * s;
    const px = (qq, rr) => [w * (qq + rr / 2) + 120, 1.5 * s * rr + 80];
    const dist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[0] + a[1] - b[0] - b[1]) + Math.abs(a[1] - b[1])) / 2;
    const quem = [0, 0];
    let alvo = [0, 0];
    if (sp && (sp.m === 'alvo' || sp.m === 'ponto')) alvo = [Math.min(R - 1, Math.max(1, Math.min(sp.al || 1, 4))), 0];
    const r = sp ? (sp.m === 'volta' ? sp.r || 1 : sp.f ? sp.r || 1 : 0) : 0;
    const pega = c => {
      if (!sp) return false;
      if (sp.m === 'volta') return dist(c, quem) <= r && dist(c, quem) > 0;
      if (!sp.f) return (sp.m === 'alvo' || sp.m === 'ponto') && dist(c, alvo) === 0;
      if (sp.f === 'circ') return dist(c, alvo) <= r - 1 + (sp.m === 'si' ? 1 : 0);
      if (sp.f === 'line') return c[1] === 0 && c[0] >= 1 && c[0] <= r;
      if (sp.f === 'cone') { const d = dist(c, quem); if (d < 1 || d > r) return false; const [x, y] = px(c[0], c[1]); const a = Math.atan2(y - 80, x - 120) * 180 / Math.PI; return Math.abs(a) <= 31; }
      if (sp.f) {      // (lote 426) as formas novas, em volta do lugar (viradas para longe de quem usa)
        const [x, y] = px(c[0], c[1]), [ax, ay] = px(alvo[0], alvo[1]), R = Math.max(1, r) * w, X = (x - ax) / R, Y = (y - ay) / R, d = Math.hypot(X, Y), a = Math.atan2(Y, X), f = 0.35 / Math.max(1, r);
        if (d < 0.01) return !['anel', 'lua'].includes(sp.f) || r < 2;
        const gomo = n => Math.cos(Math.PI / n) / Math.cos(((a % (2 * Math.PI / n)) + 2 * Math.PI / n) % (2 * Math.PI / n) - Math.PI / n);
        return { quad: Math.max(Math.abs(X), Math.abs(Y)) <= 1 + f, anel: d <= 1 + f && d >= 0.55, oval: X * X + Y * Y / 0.36 <= 1 + f * 2, tri: d <= gomo(3) + f, hex: d <= gomo(6) + f, estrela: d <= 0.46 + 0.54 * Math.pow(Math.abs(Math.cos(a * 2.5)), 2) + f, cruz: (Math.abs(X) <= 1 + f && Math.abs(Y) <= 0.33 + f) || (Math.abs(Y) <= 1 + f && Math.abs(X) <= 0.33 + f), lua: d <= 1 + f && Math.hypot(X - 0.52, Y) > 0.62, mancha: d <= 0.8 + 0.2 * Math.sin(a * 3 + 1) + f }[sp.f] || false;
      }
      return false;
    };
    for (let qq = -R; qq <= R; qq++) for (let rr = -R; rr <= R; rr++) {
      if (dist([qq, rr], [0, 0]) > R) continue;
      const [x, y] = px(qq, rr), pts = [0, 1, 2, 3, 4, 5].map(i => { const a = (60 * i - 30) * Math.PI / 180; return (x + s * Math.cos(a)).toFixed(1) + ',' + (y + s * Math.sin(a)).toFixed(1); }).join(' ');
      const eu = qq === 0 && rr === 0, al = (sp && (sp.m === 'alvo' || sp.m === 'ponto') && qq === alvo[0] && rr === alvo[1]);
      cel.push(`<polygon points="${pts}" fill="${eu ? '#e8c27a' : pega([qq, rr]) ? C[0] : al ? C[1] : 'rgba(255,255,255,.05)'}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`);
    }
    return `<svg class="hb-hex" viewBox="0 0 240 160" role="img" aria-label="A área no mapa: dourado é quem usa; vermelho pega inimigos, azul pega aliados, roxo pega todos">${cel.join('')}</svg>`;
  }

  /* ---------- o editor ---------- */
  const opts = (l, v) => l.map(([k, n]) => `<option value="${e(k)}"${String(v) === String(k) ? ' selected' : ''}>${e(n)}</option>`).join('');
  const tiers = v => `<option value="0">—</option>` + [1, 2, 3, 4, 5].map(i => `<option value="${i}"${+v === i ? ' selected' : ''}>tier ${H().ROM[i]}</option>`).join('');
  /* ---------- (lote 228) o editor em passo a passo ----------
     Uma pergunta por tela, com botões grandes: 1 Nome → 2 De quem é → 3 O que faz → 4 Onde pega → 5 Custo → 6 Graus → 7 Pronto.
     As pílulas no alto dizem em que passo está (e levam a qualquer um); o cartão da habilidade vai se montando ao lado.
     Os graus se abrem um por vez (Avançado, depois Supremo…), e o Overdrive só depois do Absoluto. No desenho, o vermelho é o
     que pega inimigos, o azul o que pega aliados, o roxo os dois; o dourado é quem usa. O que sai é o mesmo formato de antes. */
  // (lote 426) o seletor de cor: as prontas ([nome, cor, saturação, brilho]) e a livre
  const CORES_FX = [['Vermelho', '#ff3a3a'], ['Laranja', '#ff8a2a'], ['Dourado', '#ffd24a'], ['Verde', '#4ad85a'], ['Verde-água', '#3ae0c0'], ['Azul', '#4a8aff'], ['Roxo', '#a05aff'], ['Rosa', '#ff6ac8'], ['Branco', '#e8f0ff', 20, 135], ['Sombrio', '#7a4ab0', 70, 60]];
  const coresHtml = (g, v, nome0) => { const cor = v.cor || '', sat = v.sat == null ? 100 : v.sat, bri = v.bri == null ? 100 : v.bri; return `<div class="wz-cores" role="group"><button type="button" class="wz-cor sempre${cor ? '' : ' on'}" data-wz="${g}" data-v="">${e(nome0)}</button>${CORES_FX.map(c => `<button type="button" class="wz-cor${cor === c[1] && (g !== 'zcor' || (sat === (c[2] || 100) && bri === (c[3] || 100))) ? ' on' : ''}" data-wz="${g}" data-v="${c[1]}|${c[2] || 100}|${c[3] || 100}" title="${c[0]}" aria-label="${c[0]}" style="background:${c[0] === 'Sombrio' ? '#33204a' : c[1]}"></button>`).join('')}<label class="wz-cor livre" title="Escolher qualquer cor"><span>Outra</span><input type="color" data-corlivre="${g}" value="${cor || '#a05aff'}" aria-label="Escolher qualquer cor"></label></div>`; };
  const reguaHtml = (k, nome, v, a, b, p0, p1) => `<label class="wz-regua"><b>${nome}</b><span>${p0}</span><input type="range" min="${a}" max="${b}" step="5" value="${v == null ? 100 : v}" data-zregua="${k}"><span>${p1}</span></label>`;
  const optsGrupos = (l, v) => { const gs = [...new Set(l.map(z => z[2] || ''))]; return gs.map(g => { const o = opts(l.filter(z => (z[2] || '') === g).map(z => [z[0], z[1]]), v); return `<optgroup label="${e(g || 'De sempre')}">${o}</optgroup>`; }).join(''); };
  const PASSOS = [['nome', 'Nome'], ['dono', 'De quem é'], ['faz', 'O que faz'], ['onde', 'Onde pega'], ['custo', 'Custo'], ['graus', 'Graus'], ['pronto', 'Pronto']];
  const TIPO_TXT = { Ativo: 'Você usa quando quer, no seu turno.', Reativo: 'Dispara em resposta a algo (um ataque, um aliado caindo…).', Passivo: 'Está sempre ligada, sem precisar usar.', Inativo: 'Guardada: não aparece nas Cenas.' };
  const CAT_TXT = { classe: 'Vem da classe do personagem (ou de nenhuma: “Nenhuma”, embaixo).', raca: 'Vem da raça do personagem.', especial: '' };
  const EF = [['dano', 'Dano', 'Machuca quem pega.'], ['cura', 'Cura', 'Devolve vida.'], ['cond', 'Condição', 'Envenena, atordoa, protege…'], ['mover', 'Mover', 'Empurra, puxa, salta, troca.'], ['zona', 'Zona no chão', 'Deixa fogo, gelo, névoa… por uns turnos.'], ['arm', 'Armadilha', 'Fica armada no chão. Dispara quando alguém pisa.'], ['arr', 'Arremessar', 'Arranca uma árvore, um pilar, uma pedra ou alguém e joga longe.'], ['ge', 'Golpe especial', 'Blaster, domínio, corte que divide a cena… (os do Shift+S).'], ['sv', 'Sobrevida', 'Uma vida extra por cima da Vida.'], ['inv', 'Invocar', 'Chama um bicho ou cópias suas.'], ['tf', 'Transformação', 'Vira outra forma por uns turnos.'], ['esp', 'Efeito especial', 'Portal, parar o tempo, acelerar…']];
  const MIRA_TXT = { si: 'Só em quem usa.', volta: 'Um anel em volta de quem usa.', alvo: 'Em alguém, até uma distância.', ponto: 'Num lugar do mapa, até uma distância.' };
  const MAIS_ROT = { cn: '+ Pulos', cc: '+ Pulos com dano cheio', zr: '+ Zona', d: '+ Dano (tier)', cu: '+ Cura (tier)', al: '+ Alcance', r: '+ Área', custo: '− Custo', n: '+ Invocados', iv: '+ Vida (invocação/forma)', id: '+ Dano da invocação (tier)', it: '+ Tamanho (invocação/forma)', sv: '+ Sobrevida', ap: '+ % dos atributos herdados (invocação)', av: '+ Atributos próprios (invocação)', ke: '+ Escolhidas (tabela)', kr: '+ No dado (tabela)' };
  const MAIS_MAX = { cn: 12, cc: 12, d: 5, cu: 5, n: 9, iv: 9999, id: 5, it: 3, zr: 10, sv: 9999, ap: 500, av: 9999, ke: 6, kr: 6 }, MAIS_MIN = { ap: -500 };   // (lote 412)   // (lote 301)
  const PTS0 = [10, 25, 50];   // (lote 244) Avançado, Supremo, Absoluto
  // (lote 230) o que cada tier quer dizer, nos botões; as condições mais usadas viram botões (as outras, em "Outra…")
  const TIER_NOME = ['', 'fraco', 'médio', 'forte', 'muito forte', 'devastador'];
  const CONDS_COMUNS = ['bencao', 'veneno', 'fogo', 'gelo', 'sangue', 'atordoado', 'caido', 'lento', 'cego', 'medo', 'provocado', 'protegido', 'inspirado'];
  const BUFFS = ['protegido', 'escudado', 'bencao', 'inspirado', 'regen', 'acelerado', 'determinado', 'invisivel', 'oculto', 'escondido', 'voando', 'agigantado', 'defendendo', 'foco', 'refletindo'];

  // a cor do que a habilidade pega: 'i' inimigos (vermelho), 'a' aliados (azul), 't' os dois (roxo)
  function corDe(sp) {
    if (!sp) return 'i';
    if (sp.m === 'volta' || sp.f) return sp.q || 'i';
    if (sp.d) return 'i';
    if (sp.cu) return 'a';
    if (sp.c && sp.c.length && !sp.d) return sp.c.every(c => BUFFS.includes(c[0])) ? 'a' : 'i';
    return 'i';
  }

  /* o5.acao (lote 432): a habilidade é a ação de uma invocação ou de um monstro — sem dono, custo nem graus */
  /* (lote 525) O criador ocupa a tela inteira: a janela sem margem e, dentro do site, a moldura das Fichas por cima do menu
     (classe .tela-toda no iframe, tirada quando a última janela fecha). O botão "Tela cheia" esconde também o navegador; quem
     usa uma vez já abre assim da próxima (guardado no aparelho). */
  const K_CHEIA = 'tc:criadorCheia'; let cheiaMinha = false;
  const molduras = () => { const l = []; try { for (let w = window; w !== w.parent && w.frameElement; w = w.parent) l.push(w.frameElement); } catch (_) { /* outro site */ } return l; };
  const docCheia = () => { const l = molduras(); return l.length ? l[l.length - 1].ownerDocument : document; };
  function telaToda(m) {
    m.classList.add('wz-tela'); molduras().forEach(f => f.classList.add('tela-toda'));
    const D = docCheia(), R = D.documentElement, pode = !!(D.fullscreenEnabled && R.requestFullscreen), lembrar = v => { try { if (v) localStorage.setItem(K_CHEIA, '1'); else localStorage.removeItem(K_CHEIA); } catch (_) { /* sem guardar */ } };
    const b = document.createElement('button'), x = q(m, '[data-jx]'); b.type = 'button'; b.className = 'mini'; b.dataset.cheia = '1'; b.style.marginLeft = 'auto'; b.hidden = !pode; x.style.marginLeft = pode ? '0' : 'auto'; x.before(b);
    const rot = () => { b.textContent = D.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; b.title = D.fullscreenElement ? 'Mostra o navegador de novo' : 'Esconde também as abas e a barra do navegador'; };
    const entra = () => R.requestFullscreen().then(() => { cheiaMinha = true; }).catch(() => { /* o navegador não deixou */ });
    b.onclick = () => { if (D.fullscreenElement) { lembrar(false); cheiaMinha = false; D.exitFullscreen().catch(() => {}); } else { lembrar(true); entra(); } };
    rot(); D.addEventListener('fullscreenchange', rot);
    try { if (pode && !D.fullscreenElement && localStorage.getItem(K_CHEIA)) entra(); } catch (_) { /* sem guardar */ }
    const ob = new MutationObserver(() => {
      if (m.isConnected) return; ob.disconnect(); D.removeEventListener('fullscreenchange', rot); if (document.querySelector('.wz-tela')) return;
      molduras().forEach(f => f.classList.remove('tela-toda')); if (cheiaMinha && D.fullscreenElement) D.exitFullscreen().catch(() => {}); cheiaMinha = false;
    }); ob.observe(document.body, { childList: true });
  }
  function editor(pc, h0, aoSalvar, naBib, o5) {
    const ex = X(), Hh = H(); if (!ex || !Hh) return;
    const ACAO = !!(o5 && o5.acao), PS0 = ACAO ? PASSOS.filter(x => !['dono', 'custo', 'graus'].includes(x[0])) : PASSOS;
    // (lote 506) quem invoca um ser ganha duas telas: os atributos dele e as habilidades dele
    const PS_INV = [['inva', 'Atributos da invocação'], ['invh', 'Habilidades da invocação']];
    let PS = PS0; const temInv = () => !ACAO && st.ef.has('inv') && !st.inv.clone;
    const passosDeAgora = () => {
      const l = temInv() ? PS0.flatMap(x => (x[0] === 'faz' ? [x].concat(PS_INV) : [x])) : PS0; if (ACAO || (!st.ct && !st.cj)) return l;      // (lote 526) a carta e a combinação ganham uma tela
      return l.flatMap(x => (x[0] === 'dono' ? [x, st.ct ? ['carta', 'A carta'] : ['combo', 'As cartas dela']] : x[0] === 'custo' && st.ct ? [['truques', 'Truques'], ['invertida', 'Invertida'], x] : x[0] === 'graus' && st.ct ? [['graus', 'Raridade']] : [x])).filter(x => x[0] !== 'dono' || !(o5 && (o5.carta || o5.combo)));
    };
    const h = Hh.norm(h0 || { nome: '', tipo: 'Ativo', cat: 'classe' });
    const sp0 = h.sp || {};
    const barras = pc ? barrasDe(pc) : [...new Set((S.personagens || []).flatMap(barrasDe).concat(['Vida']))];
    const vins = { classe: nomesDe('classe'), raca: nomesDe('raca') };
    const gs0 = h.graus || [];
    // o estado do editor (tudo o que a pessoa escolhe; o "ler" monta a habilidade no formato de sempre)
    const st = {
      nome: h.nome, desc: h.desc, tipo: h.tipo, cat: h.cat === 'especial' ? 'classe' : h.cat, vin: h.vin || '',      // (lote 381) sem o Especial: a que era especial abre como de classe
      el: h.el || '', td: h.td || '', proib: !!h.proib, man: h.man || 0,
      rec: h.rec ? Object.assign({}, h.rec) : null, gat: h.gat || '', nt: (h.nt || []).slice(), nf: h.nf || 0, kv: h.kv || '', ct: h.ct ? JSON.parse(JSON.stringify(h.ct)) : null, cj: h.cj ? JSON.parse(JSON.stringify(h.cj)) : null, req: h.req || '', combo: h.combo ? Object.assign({}, h.combo) : null, se: h.se ? JSON.parse(JSON.stringify(h.se)) : [], ic: h.ic || '', an: h.an || '', cor: h.cor || '', ut: h.ut || 0, mk: h.mk || '', forma: h.forma || '', rasc: !!h.rasc,   // (lote 243; an: lote 246)
      custo: h.custo ? JSON.parse(JSON.stringify(h.custo)) : null,      // (lote 329: o %, e as outras barras)
      ef: new Set(Hh.efeitos(h).map(x => ({ dano: 'dano', cura: 'cura', condicao: 'cond', invocacao: 'inv', transformacao: 'tf', zona: 'zona', mover: 'mover', especial: 'esp', sobrevida: 'sv', armadilha: 'arm', arremesso: 'arr', golpe: 'ge' }[x])).filter(Boolean)),
      m: sp0.m || 'si', al: sp0.al || 6, f: sp0.f || '', r: sp0.r || 1, q: sp0.q || 'i', mx: sp0.mx || 0,
      d: sp0.d || 1, cu: sp0.cu || 1, c: (sp0.c || []).map(c => c.slice()),
      dd: sp0.dd ? Object.assign({}, sp0.dd) : null,      // (lote 533)
      cad: sp0.cad ? Object.assign({}, sp0.cad) : null,      // (lote 434)
      mv: sp0.mv ? { k: sp0.mv.k, d: sp0.mv.d } : { k: 'empurra', d: 2 },
      z: sp0.z ? JSON.parse(JSON.stringify(sp0.z)) : { fx: 'fogo', t: 3 },      // (lote 331: o raio e o crescer)
      inv: sp0.inv ? Object.assign({ dn: 0 }, JSON.parse(JSON.stringify(sp0.inv))) : { nome: '', cor: '#8a6fd1', tam: 1, vida: 10, n: 1, t: 3, dn: 0 },
      tf: sp0.tf ? Object.assign({}, sp0.tf) : { t: 3, tam: 1, vida: 0 }, forma: h.forma || '',
      arr: sp0.arr ? Object.assign({ v: 0 }, sp0.arr) : { o: 'q', md: 'e', pg: 3, v: 0 },      // (lote 441)
      ge: sp0.ge ? JSON.parse(JSON.stringify(sp0.ge)) : { g: 'blaster', r: 3, n: 5, cin: 0 }, tg: sp0.tg || '', tc: sp0.tc || '',      // (lote 461)
      arm: sp0.arm ? Object.assign({ jt: 0 }, sp0.arm) : { k: 'urso', q: 'i', t: 0, mx: 3, pt: 1, jt: 0 },      // (lote 432)
      sv: sp0.sv ? Object.assign({}, sp0.sv) : { k: 'n', v: 10, em: 'si', dur: 0 },      // (lote 412)
      ex: sp0.ex ? Object.assign({ q: 'todos', tr: 0 }, sp0.ex) : { k: 'portal', t: 3, q: 'todos', tr: 0 },   // (lote 322) o efeito especial   // (lote 302)
      graus: [0, 1, 2].map(i => { const g = gs0[i] || {}; return { pts: g.pts || PTS0[i], txt: g.txt || '', nome: g.nome || '', ct: g.ct ? Object.assign({}, g.ct) : null, mais: Object.assign({}, g.mais || {}), sp: Object.assign({}, g.sp || {}), c: (g.c || []).map(y => y.slice()), tira: (g.tira || []).slice() }; }),
      od: h.od ? { txt: h.od.txt, max: h.od.max, uso: h.od.uso, curto: h.od.curto, longo: h.od.longo, mais: Object.assign({}, h.od.mais || {}), sp: Object.assign({}, h.od.sp || {}), c: (h.od.c || []).map(y => y.slice()), tira: (h.od.tira || []).slice() } : { txt: '', max: 10, uso: 1, curto: 0, longo: 2, mais: {}, sp: {}, c: [], tira: [] },
    };
    // (lote 526) aberto pela aba Cartas: já nasce carta ou combinação, da Cartomante, sem custo
    const Ca = window.TC.cartas; if (o5 && (o5.carta || o5.combo)) { st.cat = 'classe'; if (!Ca.ehCartomante(st.vin)) st.vin = (vins.classe || []).find(Ca.ehCartomante) || 'Cartomante'; if (o5.carta && !st.ct) st.ct = { sb: 'estrela', np: 'arcano' }; if (o5.combo && !st.cj) st.cj = { l: [] }; }
    // (lote 230) a mira começa certa sozinha (dano → um alvo) até a pessoa escolher; numa habilidade que já existe, fica a dela
    let notasAbertas = false;      // (lote 505) as notas da música
    let miraTocada = !!(h0 && h.sp);
    // quantos graus já estão abertos (os que têm algo escrito ou números fora do padrão) e se o Overdrive está aberto
    let gAbertos = 0; st.graus.forEach((g, i) => { if (g.txt.trim() || g.nome || g.ct || Object.keys(g.mais).length || Object.keys(g.sp).length || g.c.length || g.tira.length || g.pts !== PTS0[i]) gAbertos = i + 1; });
    let odAberto = !!h.od; if (odAberto) gAbertos = Hh.NG;
    let passo = 0; const vistos = new Set(['nome']);

    function ler() {
      const s = { m: st.m, al: st.al, f: st.m === 'volta' ? '' : st.f, r: st.r, q: st.q, mx: st.mx };
      if (st.dd) s.dd = { d: st.dd.d, n: st.dd.n };      // (lote 533) a sorte
      if (st.ef.has('dano')) s.d = st.d;
      if (st.ef.has('cura')) s.cu = st.cu;
      if (st.ef.has('cond')) s.c = st.c.filter(c => c[0]).map(c => [c[0], c[1], c[2] || null, c[3]].concat(c[5] > 1 ? ['', c[5]] : []));
      if (st.ef.has('mover')) s.mv = { k: st.mv.k, d: st.mv.d };
      if (st.ef.has('zona')) s.z = Object.assign({ fx: st.z.fx, t: st.z.t }, st.z.r > 0 ? { r: st.z.r } : null, st.z.cor ? { cor: st.z.cor } : null, st.z.sat != null ? { sat: st.z.sat } : null, st.z.bri != null ? { bri: st.z.bri } : null, st.z.f ? { f: st.z.f } : null, st.z.cr && st.z.cr.k ? { cr: { k: st.z.cr.k, d: st.z.cr.d || 1, ate: st.z.cr.ate || 0 } } : null);
      if (st.ef.has('inv')) s.inv = st.inv.clone ? { clone: true, n: st.inv.n, t: st.inv.t } : { nome: st.inv.nome || 'Invocação', cor: st.inv.cor, tam: st.inv.tam, vida: st.inv.vida, n: st.inv.n, t: st.inv.t, sf: st.inv.sf || undefined, dn: st.inv.dn || undefined, imgs: st.inv.imgs && st.inv.imgs.length ? st.inv.imgs.slice(0, 9) : undefined, res: st.inv.res && st.inv.res !== 'sangue' ? st.inv.res : undefined, ch: st.inv.ch || undefined, kit: st.inv.kit && (st.inv.kit.tab || []).some(x => String(x).trim()) ? { n: st.inv.kit.n || 'Itens', tab: st.inv.kit.tab.map(x => String(x).trim()).filter(Boolean).slice(0, 12), r: +st.inv.kit.r || 0, e: +st.inv.kit.e || 0 } : undefined };
      if (st.ef.has('inv') && s.inv && !s.inv.clone) { if (st.inv.atr) s.inv.atr = st.inv.atr; if ((st.inv.atk || []).length) s.inv.atk = st.inv.atk; if ((st.inv.acoes || []).length) s.inv.acoes = st.inv.acoes; }      // (lote 412; lote 432: as ações)
      if (st.cad && st.m === 'alvo' && !st.f && !st.ef.has('arm')) s.cad = Object.assign({}, st.cad);      // (lote 434) a corrente
      if (st.ef.has('arm')) { s.arm = Object.assign({}, st.arm); s.m = 'ponto'; }
      if (st.ef.has('ge')) { s.ge = Object.assign({}, st.ge); s.m = (Hh.golpeDe(st.ge) || [])[4] || 'si'; } else if (st.m === 'alvo' && st.tg) { s.tg = st.tg; if (st.tc) s.tc = st.tc; }      // (lote 461)
      if (st.ef.has('arr')) { s.arr = Object.assign({}, st.arr); s.m = 'ponto'; }      // (lote 441)
      if (st.ef.has('sv')) s.sv = { k: st.sv.k, v: st.sv.v, em: st.sv.em, dur: st.sv.dur };      // (lote 412)
      if (st.ef.has('tf')) s.tf = { t: st.tf.t, tam: st.tf.tam, vida: st.tf.vida };   // (lote 302)
      if (st.ef.has('esp')) s.ex = Object.assign({ k: st.ex.k, t: st.ex.t }, st.ex.k === 'portal' ? { q: st.ex.q, tr: st.ex.tr ? 1 : 0 } : null, st.ex.k === 'polimorfo' ? { nome: st.ex.nome || 'Sapo' } : null, (st.ex.k === 'sussurros' || st.ex.k === 'ventriloquo') && st.ex.txt ? { txt: st.ex.txt } : null);   // (lote 322)
      return { id: h.id, m: h.m, autor: h.autor, nome: st.nome.trim(), desc: st.desc, tipo: st.tipo, cat: st.cat, vin: st.cat === 'especial' ? '' : st.vin, el: st.el || undefined, td: st.td || undefined, proib: st.proib || undefined,
        custo: st.custo && st.custo.b ? H().normCusto(st.custo) : null, sp: s, man: st.custo && st.custo.b && st.man > 0 ? st.man : undefined,
        kv: st.kv && !st.ct && !st.cj ? st.kv : undefined, nt: st.nt.length && !st.ct && !st.cj ? st.nt.slice() : undefined, ct: st.ct || undefined, cj: st.cj || undefined, nf: st.nf || undefined, ut: st.ut || undefined, rec: st.rec || undefined, gat: st.tipo === 'Reativo' && st.gat ? st.gat : undefined, req: st.req || undefined, combo: st.combo && (st.combo.c || st.combo.el) ? st.combo : undefined, se: !st.ct && st.se && st.se.length ? st.se : undefined, an: st.an || undefined, cor: st.cor || undefined, mk: st.mk || undefined, forma: !st.ef.has('tf') && st.forma ? st.forma : undefined, ic: st.ic || undefined, rasc: st.rasc || undefined,
        graus: st.graus.map(g => ({ pts: g.pts, txt: g.txt, nome: st.ct ? g.nome : undefined, ct: st.ct ? g.ct : undefined, mais: g.mais, sp: g.sp, c: g.c, tira: g.tira })),
        od: odAberto && (st.od.txt.trim() || Object.keys(st.od.mais).length || Object.keys(st.od.sp).length || st.od.c.length || st.od.tira.length) ? st.od : null };
    }

    /* os pedacinhos de tela */

    /* (lote 324) O guia dos efeitos especiais, para o Bruno: blocos curtos — como criar (o que escolher no editor) e o
       que acontece nas Cenas. [k] → [como criar, nas Cenas, cuidado (opcional)] */
    const GUIA_ESP = {
      portal: ['Mira: Ponto. Escolha os turnos, quem passa e se os tiros passam.', 'Clique na entrada e depois na saída. Quem pisa num círculo sai no outro.', 'Para mudar quem passa num grau, use "Mudar onde pega" no grau.'],
      parar: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica cinza com um relógio. Na ordem, a vez dele passa por cima.'],
      rebobinar: ['Mira: Alvo. Não tem turnos.', 'O alvo volta para o lugar e para a Vida do começo da rodada anterior.', 'Precisa de uma rodada já passada no combate. Fica guardado só no aparelho do mestre.'],
      acelerar: ['Mira: Alvo. Escolha os turnos.', 'Quando a vez do alvo acaba, ele joga de novo (uma vez por rodada).'],
      lentidao: ['Mira: Alvo. Escolha os turnos.', 'Quando chega a vez do alvo, ele vai para o fim da fila da rodada.'],
      eco: ['Combine com dano, cura ou zona. Não tem turnos.', 'Na rodada seguinte, na vez de quem usou, a habilidade acontece de novo, no mesmo lugar.', 'Só funciona com o combate andando.'],
      premonicao: ['Mira: Alvo. Não tem turnos.', 'O site rola agora o próximo dado do alvo e mostra. No próximo confronto, o dado sai assim.', 'Não vale na rolagem pela ficha.'],
      envelhecer: ['Mira: Alvo. Escolha os turnos.', 'O token fica em sépia. Use junto com uma condição (Fraco, Lento) se quiser regra.'],
      loucura: ['Mira: Ponto. Em "Onde pega", escolha Círculo e o tamanho.', 'Nasce uma zona roxa. A tela de quem tem token dentro ondula e muda de cor, e o passo dele sai ao contrário.', 'O mestre anda normal.'],
      alucinacao: ['Mira: Alvo. Escolha os turnos.', 'Dois inimigos falsos aparecem perto do alvo. Só o dono do alvo vê. Somem com os turnos.'],
      paredes: ['Mira: Alvo. Escolha os turnos.', 'O dono do alvo vê paredes em volta dele. Elas não seguram ninguém. O mestre vê tracejado.'],
      medo: ['Mira: Alvo. Escolha os turnos.', 'Na vez do alvo, ele é empurrado 2 quadrados para longe de quem lançou.'],
      confusao: ['Mira: Alvo. Escolha os turnos.', 'Na vez do alvo, aparece o aviso de quem está mais perto. É quem ele ataca.'],
      controle: ['Mira: Alvo. Escolha os turnos.', 'O alvo passa a ser de quem lançou: ele move e usa. Quando o Enfeitiçado sai, o dono volta.'],
      sussurros: ['Mira: Alvo. Escolha os turnos. Se quiser, escreva uma frase.', 'Frases estranhas aparecem e somem na tela do dono do alvo, a cada poucos segundos.'],
      cegueira: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica Cego: a visão dele fecha para 1 quadrado.'],
      piscar: ['Mira: Ponto. Escolha o alcance.', 'Quem usa some e aparece no lugar clicado.', 'Não funciona dentro nem para dentro de uma Âncora.'],
      fenda: ['Mira: Ponto. Em "Onde pega", escolha Círculo e o tamanho.', 'A cada rodada, todos dentro (e na beira) são puxados 1 quadrado para o centro.'],
      banimento: ['Mira: Alvo. Escolha os turnos.', 'O alvo some da tela dos jogadores e perde a vez. Volta no mesmo lugar.'],
      ancora: ['Mira: Ponto. Em "Onde pega", escolha Círculo e o tamanho.', 'Dentro da zona, ninguém pisca e o portal não leva ninguém.'],
      espelho: ['Mira: Si mesmo. Escolha os turnos.', 'O próximo dano que o token levar volta para quem está na vez.', 'Fora do combate, o dano só é parado.'],
      buraco: ['Mira: Ponto. Em "Onde pega", escolha Círculo e o tamanho.', 'Puxa como a fenda. Quem fica no centro gera um aviso: o mestre dá o dano.'],
      encolher: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica com metade do tamanho e volta sozinho.'],
      crescer: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica com o dobro do tamanho e volta sozinho.'],
      fantasma: ['Mira: Si mesmo. Escolha os turnos.', 'O token fica meio transparente e atravessa paredes ao ser arrastado.'],
      invisivel: ['Mira: Si mesmo. Escolha os turnos.', 'Só o dono e o mestre veem o token. Os outros jogadores, não.'],
      petrificar: ['Mira: Alvo. Escolha os turnos.', 'O token vira estátua cinza (Petrificado). O lembrete da vez avisa que ele não age.'],
      polimorfo: ['Mira: Alvo. Escolha os turnos e escreva o bicho (o padrão é Sapo).', 'O token troca de nome e cor e fica pequeno. No fim, volta a ser quem era.'],
      muralha: ['Mira: Ponto. Escolha os turnos.', 'Clique no começo e no fim. Nasce uma parede de pedra de verdade: bloqueia passagem e visão. Cai com os turnos.'],
      levitar: ['Mira: Alvo. Escolha os turnos.', 'O token flutua com uma sombra embaixo. Não pisa em runas nem cai de penhasco.'],
      elo: ['Mira: Alvo (outro token). Escolha os turnos.', 'Quem usa e o alvo ficam ligados por uma linha dourada. O dano de um é dividido com o outro.', 'Vale para o dano dado nas Cenas.'],
      marca: ['Mira: Alvo. Escolha os turnos.', 'O alvo ganha uma mira vermelha e aparece para todos, mesmo na névoa.'],
      // (lote 341) os 40 novos
      bolha: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Nasce uma zona de relógio. Quem está dentro quando chega a vez perde a vez.'],
      ampulheta: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Nasce uma zona de areia. Quem começa a vez dentro vai para o fim da fila (uma vez por rodada).'],
      laco: ['Mira: Alvo. Escolha os turnos.', 'Quando a vez do alvo acaba, o token volta para onde estava no começo da vez.', 'Só funciona com o combate andando.'],
      roubar: ['Mira: Alvo. Não tem turnos.', 'O alvo perde a próxima vez. Quem usou fica Acelerado por 1 turno (joga duas vezes).'],
      trocarVez: ['Mira: Alvo. Não tem turnos.', 'Quem usa e o alvo trocam de lugar na fila da rodada.', 'Só funciona com o combate andando.'],
      adiado: ['Mira: Alvo. Escolha os turnos.', 'O dano que o alvo leva não cai na hora: fica guardado. Na vez seguinte dele, cai tudo de uma vez.'],
      rejuvenescer: ['Mira: Alvo. Não tem turnos.', 'A Vida do alvo volta para a do começo da rodada anterior. O lugar não muda.', 'Precisa de uma rodada já passada no combate.'],
      clonePassado: ['Mira: Si mesmo. Escolha os turnos.', 'Uma cópia transparente de quem usou aparece ao lado, com o mesmo dono. Some com os turnos.'],
      visao: ['Mira: Alvo. Escolha os turnos.', 'Cada vez que o alvo anda, fica uma seta roxa de onde ele saiu até onde chegou. Todos veem.'],
      paradoxo: ['Mira: Alvo (outro token). Escolha os turnos.', 'No começo de cada rodada, quem usou e o alvo trocam de lugar.'],
      pararTiros: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Quem atira com arma de fogo, arco ou faca através da zona: o tiro para no ar e não acerta.'],
      pular: ['Mira: Alvo. Escolha os turnos (1 = só a próxima rodada).', 'O alvo some da tela dos jogadores e perde a vez. Volta no mesmo lugar.'],
      sorte: ['Mira: Alvo. Não tem turnos.', 'No próximo dado do alvo (Atacar, Disputa, rolagem do token), o site rola dois e fica com o maior.', 'Não vale na rolagem pela ficha.'],
      azar: ['Mira: Alvo. Não tem turnos.', 'No próximo dado do alvo, o site rola dois e fica com o menor.', 'Não vale na rolagem pela ficha.'],
      destino: ['Mira: Alvo. Não tem turnos.', 'O próximo dado do alvo sai no máximo.', 'Não vale na rolagem pela ficha.'],
      sina: ['Mira: Alvo. Não tem turnos.', 'O próximo dado do alvo sai no mínimo.', 'Não vale na rolagem pela ficha.'],
      moeda: ['Mira: Alvo. Combine com condições.', 'O site joga a moeda e mostra. Na coroa, as condições que a habilidade pôs no alvo vão para quem usou.', 'O dano não volta sozinho: o mestre decide.'],
      certeiro: ['Mira: Alvo (pode ser você). Não tem turnos.', 'No próximo Atacar do alvo, se acertar, vira crítico.'],
      silencio: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Quem está dentro não consegue usar habilidade de Canalização (magia) no mapa. O site avisa.'],
      grito: ['Mira: Em volta de você. Escolha o tamanho em "Onde pega".', 'Todos em volta de quem usou são empurrados 1 quadrado para longe.'],
      ninar: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica Adormecido e perde a vez. Acorda quando leva dano ou quando os turnos acabam.'],
      ventriloquo: ['Mira: Alvo. Escolha os turnos. Escreva a fala (ou o mestre escreve na hora).', 'Um balão com a fala aparece em cima do alvo, para todos. Parece que foi ele quem falou.'],
      pegadas: ['Mira: Alvo. Escolha os turnos.', 'Por onde o alvo anda ficam pegadas, que todos veem.'],
      sugar: ['Mira: Alvo. Use junto com Dano. Não tem turnos.', 'Quem usou se cura com metade do dano que a habilidade fez nos alvos.'],
      sangria: ['Mira: Alvo. Escolha os turnos.', 'No começo de cada vez do alvo, o site avisa: ele sangra. O mestre dá o dano.'],
      marionete: ['Mira: Alvo. Escolha os turnos.', 'Quem usou passa a mover o token do alvo. Quando acaba, o dono volta.'],
      pacto: ['Mira: Si mesmo. Não tem turnos. Use com custo em Vida, se quiser.', 'O próximo dado de quem usou ganha metade a mais (sem passar do máximo).'],
      rastro: ['Mira: Alvo. Escolha os turnos.', 'Por onde o alvo anda fica uma trilha de sangue, que todos veem.'],
      raizes: ['Mira: Alvo. Escolha os turnos.', 'O alvo fica Enraizado. Se o jogador arrasta o token, ele volta para o lugar.', 'O mestre ainda pode mover.'],
      espinhos: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Quem anda dentro da zona gera um aviso para o mestre: ele dá o dano.'],
      nevoa: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Quem está dentro some da tela dos jogadores que estão fora. Quem está dentro se vê.'],
      mato: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Quem entra na zona recebe o aviso: terreno difícil, anda metade.'],
      chuva: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Apaga o fogo do chão dentro da zona e quem está Pegando fogo. A cada rodada, de novo.'],
      animais: ['Mira: Si mesmo. Escolha os turnos.', 'Chegam 1 a 3 lobos (o site rola) do lado de quem usou, com o mesmo dono. Somem com os turnos.'],
      clarao: ['Mira: Alvo ou área (cone, círculo). Escolha os turnos.', 'Quem é pego fica Cego: a visão fecha para 1 quadrado.'],
      escuridao: ['Mira: Ponto. Escolha os turnos e o tamanho da área.', 'Uma zona escura. Quem está dentro some da tela dos jogadores que estão fora.'],
      passoSombra: ['Mira: Ponto. Escolha o alcance.', 'Quem usa some e aparece no lugar clicado, já Escondido.', 'Não funciona dentro nem para dentro de uma Âncora.'],
      farol: ['Mira: Alvo. Escolha os turnos.', 'Uma luz forte em volta do alvo. Todos o veem, mesmo na névoa e na escuridão.'],
      sombraViva: ['Mira: Alvo. Escolha os turnos.', 'Uma sombra escura fica colada no alvo. No começo da vez dele, o site avisa: a sombra ataca. O mestre dá o dano.'],
      imagens: ['Mira: Si mesmo. Escolha os turnos.', 'Aparecem 3 cópias de quem usou (o sistema de Clone). Quem ataca pode pegar uma cópia.'],
    };
    function guiaEsp(ESP, atual) {
      const grupos = [...new Set(ESP.map(x => x[2]))];
      return `<div class="wz-guia" data-wzguiabox>
        <div class="wz-guia-top"><b>Como funcionam os efeitos especiais</b><button type="button" class="wz-card wz-guia-x" data-wz="guia" data-v="0">Fechar o guia</button></div>
        <ol class="wz-guia-passos"><li>Escolha um efeito aqui embaixo.</li><li>Acerte os turnos e a mira (o editor já sugere a mira certa).</li><li>Nas Cenas, use a habilidade como sempre. O mestre confirma.</li></ol>`
        + grupos.map(gp => `<section class="wz-guia-g"><span class="eyebrow">${e(gp)}</span>` + ESP.filter(x => x[2] === gp).map(([k, n, , o]) => {
          const g = GUIA_ESP[k] || [];
          return `<article class="wz-guia-i${k === atual ? ' on' : ''}"><div class="wz-guia-h"><b>${e(n)}</b><button type="button" class="wz-card wz-guia-usa" data-wz="exk" data-v="${e(k)}">${k === atual ? '✓ Escolhido' : 'Usar este'}</button></div>
            <p><span>O que faz</span>${e(o)}</p>${g[0] ? `<p><span>Como criar</span>${e(g[0])}</p>` : ''}${g[1] ? `<p><span>Nas Cenas</span>${e(g[1])}</p>` : ''}${g[2] ? `<p class="wz-guia-c"><span>Atenção</span>${e(g[2])}</p>` : ''}</article>`;
        }).join('') + `</section>`).join('') + `</div>`;
    }
    const card = (grupo, val, titulo, txt, on, extra) => `<button type="button" class="wz-card${on ? ' on' : ''}${extra ? ' ' + extra : ''}" data-wz="${grupo}" data-v="${e(val)}" aria-pressed="${on}"><b>${e(titulo)}</b>${txt ? `<span>${e(txt)}</span>` : ''}</button>`;
    const passoNum = (k, val, lo, hi, rot, vazio) => `<div class="wz-num"><span class="wz-rot">${e(rot)}</span><button type="button" class="wz-mm" data-num="${k}" data-d="-1" aria-label="Menos">−</button><input class="wz-numin" data-numv="${k}" data-numin="${k}" inputmode="numeric" autocomplete="off" value="${val || !vazio ? val : ''}" placeholder="${vazio ? e(vazio) : ''}" aria-label="${e(rot)}" title="Digite o número, ou use o − e o +"><button type="button" class="wz-mm" data-num="${k}" data-d="1" aria-label="Mais">+</button></div>`;
    const tierBtns = (k, v) => `<div class="wz-tiers">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="wz-tier${v === i ? ' on' : ''}" data-tier="${k}" data-v="${i}" aria-pressed="${v === i}">${Hh.ROM[i]}<small>${TIER_NOME[i]}</small></button>`).join('')}</div>`;
    const pergunta = (t, ajuda) => `<h3 class="wz-q">${t}</h3>${ajuda ? `<p class="wz-ajuda">${ajuda}</p>` : ''}`;
    const temArea = () => st.m === 'volta' || !!st.f;
    /* (lote 412) Os atributos da invocação (nenhum, os próprios dela, ou herdados de quem invoca: cada atributo dela vem
       de um atributo do jogador, com uma % a mais ou a menos) e os ataques dela (até 4). */
    const A5 = Hh.ATR5 || ['FOR', 'DES', 'VIT', 'CAN', 'AGI'], A5N = { FOR: 'Força', DES: 'Destreza', VIT: 'Vitalidade', CAN: 'Canalização', AGI: 'Agilidade', ESQ: 'Esquiva', FUR: 'Furtividade', PER: 'Percepção', DFF: 'Defesa Física', DFM: 'Defesa Mágica', BLQ: 'Bloqueio' };
    const A6 = ['ESQ', 'FUR', 'PER', 'DFF', 'DFM', 'BLQ'];      // (lote 510)
    const cabInv = t => `<div class="wz-invcab">${(st.inv.imgs || [])[0] ? `<img src="${e(st.inv.imgs[0])}" alt="">` : `<i style="background:${e(st.inv.cor || '#8a6fd1')}"></i>`}<b>${e(st.inv.nome || 'A invocação')}</b><span class="hint">${t}</span></div>`;
    /* (lote 524) comparar com uma ficha (jogador ou NPC): quanto a invocação teria se fosse ela quem invoca, ou, com atributos
       próprios, os números das duas lado a lado. A ficha escolhida fica lembrada neste aparelho. */
    const K_COMP = 'tc:invComp', A11 = A5.concat(A6), dizFicha = p => String(p.nome || '').trim() || 'Sem nome';
    const fichasComp = () => (S.personagens || []).filter(p => p && p.id && !p.arquivo).slice().sort((a, b) => dizFicha(a).localeCompare(dizFicha(b), 'pt'));
    let compId = (() => { try { return localStorage.getItem(K_COMP) || ''; } catch (_) { return ''; } })(); if (pc) compId = pc.id; else { let g0 = null; try { g0 = localStorage.getItem(K_COMP); } catch (_) { /* sem guardar */ } if (!compId && g0 == null) { const l = fichasComp(); compId = ((l.find(p => p._dono) || l[0]) || {}).id || ''; } }      // (lote 590) já abre com a ficha de um jogador; (lote 594) na ficha de alguém, sempre com a dele: a última escolha podia ser de outro personagem
    const fichaComp = () => fichasComp().find(p => p.id === compId) || null;
    function contaComp() { const p = fichaComp(); if (!p) return null; try { const c = calcular(p), v = f => Object.fromEntries(A11.map(k => [k, Hh.valorAtr(c, k, f)])); return { p, t: v('total'), b: v('base') }; } catch (_) { return null; } }
    const seletorComp = () => { const l = fichasComp(), g = (nome, x) => (x.length ? `<optgroup label="${nome}">${x.map(p => `<option value="${e(p.id)}"${p.id === compId ? ' selected' : ''}>${e(dizFicha(p))}</option>`).join('')}</optgroup>` : ''); return `<label class="wz-compsel"><b>Comparar com a ficha de</b><select data-invcomp><option value="">Ninguém</option>${g('Jogadores', l.filter(p => p._dono))}${g(l.some(p => p._dono) ? 'NPCs' : 'Fichas', l.filter(p => !p._dono))}</select></label>`; };
    function tabelaComp() {
      const a = st.inv.atr, c = contaComp(); if (!a || !c) return ''; const nm = e(dizFicha(c.p)), inv = e(st.inv.nome || 'A invocação'), fo = a.fo || '';
      const linha = (rot, v, cls) => `<tr class="${cls || ''}"><th scope="row">${rot}</th>${A11.map(k => `<td>${v[k] ? v[k] : '—'}</td>`).join('')}</tr>`;
      const invs = a.k === 'proprio' ? [[inv, a.v || {}]] : [['t', 'com equipamento', c.t], ['b', 'só o base', c.b]].filter(x => !fo || x[0] === fo).map(x => [inv + (fo ? '' : `<small>${x[1]}</small>`), Hh.herdados(a, k => x[2][k])]);
      const fic = [['t', 'com equipamento', c.t], ['b', 'só o base', c.b]].filter(x => !fo || a.k === 'proprio' || x[0] === fo);
      return `<div class="wz-rolx"><table class="wz-comp"><thead><tr><td></td>${A11.map(k => `<th scope="col" title="${e(A5N[k])}">${k}</th>`).join('')}</tr></thead><tbody>${fic.map(x => linha(`${nm}<small>${x[1]}</small>`, x[2])).join('')}${invs.map(x => linha(x[0], x[1], 'inv')).join('')}</tbody></table></div>`;
    }
    // o resultado ao lado de cada atributo: "25 → 30"
    function resComp(x, a0) {
      const a = a0 || st.inv.atr, m = a && a.k === 'jogador' && a.m && a.m[x], c = m ? contaComp() : null; if (!c) return ''; const v = t => Math.round(t[m[0]] * (1 + (m[1] || 0) / 100)), um = (t, r) => `<b>${Math.max(0, v(t))}</b>${r}`;
      return `${e(dizFicha(c.p))}: ` + (a.fo === 't' ? um(c.t, '') : a.fo === 'b' ? um(c.b, '') : um(c.t, ' com equipamento') + ' · ' + um(c.b, ' só o base'));
    }
    const resHtml = x => `<span class="wz-res" data-invres1="${x}">${resComp(x)}</span>`;
    function pintarComp(corpo) { const t = q(corpo, '[data-invtab]'); if (t) t.innerHTML = tabelaComp(); qa(corpo, '[data-invres1]').forEach(z => { z.innerHTML = resComp(z.dataset.invres1); }); qa(corpo, '[data-nvtab]').forEach(z => { z.innerHTML = tabelaNivel(+z.dataset.nvtab); }); qa(corpo, '[data-nvres]').forEach(z => { const [i, x] = z.dataset.nvres.split('|'), iv = (st.ct.ev[+i] || {}).iv; z.innerHTML = iv && iv.atr ? resComp(x, iv.atr) : ''; }); }
    /* (lote 590) "vem de… + tanto por cento", igual em todo lugar: a: { m, fo }; P: os nomes dos botões; res(x): o resultado ao lado */
    const herdaHtml = (a, P, res) => { const fila = (L, curto) => `<div class="wz-herda">${L.map(x => { const m = a.m && a.m[x]; return `<div class="wz-herda-l"><b title="${e(A5N[x])}">${curto ? x + ' da invocação' : e(A5N[x])}</b><span class="wz-rot">vem de</span><span class="wz-chips">${card(P.f, x + ':', '—', '', !m)}${(curto ? A5 : [x].concat(A5)).map(y => card(P.f, x + ':' + y, !curto && y === x ? 'a do jogador' : y, '', !!m && m[0] === y)).join('')}</span>${m ? passoNum(P.n + x, m[1] || 0, -100, 500, '% a mais (ou a menos)') + res(x) : ''}</div>`; }).join('')}</div>`; return fila(A5, 1) + '<span class="wz-rot">Defesas e sentidos <small class="hint">(“—” é o que ela não tem)</small></span>' + fila(A6, 0); };
    const herdaQual = (a, k) => `<span class="wz-rot">Herda qual valor?</span><div class="wz-chips">${card(k, 't', 'Com o equipamento', 'o atributo com tudo o que ele veste', a.fo === 't')}${card(k, 'b', 'Só o atributo base', 'sem equipamento nem bônus passageiro', a.fo === 'b')}${card(k, '', 'Perguntar na hora', 'o site pergunta ao invocar', !a.fo)}</div>`;
    // quem invoca, e a invocação em cada nível até este (i: o nível i + 2)
    function tabelaNivel(i) {
      const c = contaComp(), base = { vida: st.inv.vida || 0, atr: st.inv.atr || null }, linha = (rot, vida, v, cls) => `<tr class="${cls || ''}"><th scope="row">${rot}</th><td>${vida || '—'}</td>${A11.map(k => `<td>${v[k] ? v[k] : '—'}</td>`).join('')}</tr>`, L = [], usa = new Set();
      for (let d = 0; d <= i + 1; d++) { const v = d ? Ca.crescer(st.ct, { inv: base }, d).inv : base, a = v.atr; let t = {}, n = ''; if (a && a.k === 'proprio') t = a.v || {}; else if (a && a.m) { const f = a.fo === 'b' ? 'b' : 't'; usa.add(f); if (c) t = Hh.herdados(a, k => c[f][k]); else n = '<small>escolha uma ficha acima</small>'; } L.push(linha('Nível ' + (d + 1) + n, v.vida, t, d === i + 1 ? 'inv' : '')); }
      const fic = c ? (usa.size ? [...usa] : ['t']).map(f => linha(`${e(dizFicha(c.p))}<small>${f === 't' ? 'com equipamento' : 'só o base'}</small>`, 0, c[f])).join('') : '';
      return `<div class="wz-rolx"><table class="wz-comp"><thead><tr><td></td><th scope="col">Vida</th>${A11.map(k => `<th scope="col" title="${e(A5N[k])}">${k}</th>`).join('')}</tr></thead><tbody>${fic}${L.join('')}</tbody></table></div>`;
    }
    function invAtrHtml() {
      const a = st.inv.atr, k = a ? a.k : '';
      let h0 = `<div class="wz-chips">${card('iak', '', 'Nenhum', 'o mestre rola à mão', !k)}${card('iak', 'proprio', 'Próprios', 'você escolhe os números', k === 'proprio')}${card('iak', 'jogador', 'Herdados de quem invoca', 'vêm dos atributos do jogador', k === 'jogador')}</div>`;
      if (k === 'jogador') h0 += herdaQual(a, 'iafo');
      if (k) h0 += `<div class="wz-compbox">${seletorComp()}<div data-invtab>${tabelaComp()}</div></div>`;
      if (k === 'proprio') h0 += `<div class="wz-linha wz-atr5">${A5.map(x => passoNum('iap' + x, (a.v && a.v[x]) || 0, 0, 9999, x)).join('')}</div>
        <span class="wz-rot">Defesas e sentidos <small class="hint">(deixe em 0 o que ela não tem)</small></span><div class="wz-linha wz-atr6">${A6.map(x => passoNum('iap' + x, (a.v && a.v[x]) || 0, 0, 9999, A5N[x])).join('')}</div>`;
      if (k === 'jogador') h0 += herdaHtml(a, { f: 'iaf', n: 'iaj' }, resHtml) + `<p class="hint">Ex.: a Força da marionete vem da Canalização do jogador, +20%. Os botões vão de 5 em 5; para outro número, digite.</p>`;
      return h0;
    }
    function invAtkHtml() {
      const atk = st.inv.atk || [];
      return atk.map((t, i) => `<div class="wz-atk">
          <label class="f" style="max-width:180px"><span class="eyebrow">Nome</span><input data-wzt="ikn${i}" maxlength="30" value="${e(t.n || '')}" placeholder="ex.: Lâmina"></label>
          <span class="wz-chips">${(Hh.ATK_TIPOS || [['corpo', 'Corpo a corpo'], ['dist', 'À distância'], ['magia', 'Mágico']]).map(([v2, n2]) => card('ikk', i + ':' + v2, n2, '', t.k === v2)).join('')}</span>
          <span class="wz-rot">rola</span><span class="wz-chips">${A5.map(y => card('ika', i + ':' + y, y, '', t.a === y)).join('')}</span>
          ${passoNum('ikdn' + i, t.dn || 1, 1, 5, 'dano (tier)')}${t.k !== 'corpo' ? passoNum('ikal' + i, t.al || 6, 1, 30, 'alcance') : ''}
          <button type="button" class="mini danger" data-wz="ikx" data-v="${i}" title="Tirar este ataque">×</button></div>`).join('')
        + (atk.length < 4 ? `<div class="wz-chips">${card('ikadd', '1', '+ Ataque', 'corpo a corpo, à distância ou mágico', false)}</div>` : '');
    }
    /* (lote 432) as ações da invocação: armadilhas e habilidades dela, cada uma com o grau em que abre */
    function acoesHtml() {
      const l = st.inv.acoes || [], bib = mestra() ? bibDe().filter(b => b.tipo !== 'Passivo' && b.tipo !== 'Inativo' && !(b.sp && b.sp.inv && !b.sp.inv.clone) && !l.some(y => y.h.m === b.id)) : [];
      const armas = bib.filter(b => Hh.tipoAcao(b) === 'armadilha'), outras = bib.filter(b => Hh.tipoAcao(b) !== 'armadilha'), op = x => `<option value="${e(x.id)}">${e(x.nome)}</option>`;
      return `<div class="wz-acoes">`
        + l.map((y, i) => `<div class="wz-acao"><div class="wz-acao-t"><span class="wz-acao-k ${Hh.tipoAcao(y.h)}">${Hh.tipoAcao(y.h) === 'armadilha' ? 'Armadilha' : 'Habilidade'}</span><b>${e(y.h.nome)}</b><span class="wz-acao-b"><button type="button" class="mini" data-aced="${i}">Editar</button>${mestra() && !y.h.m ? `<button type="button" class="mini" data-acbib="${i}" title="Guarda na Oficina, para usar em outras invocações">Guardar na Oficina</button>` : ''}<button type="button" class="mini danger" data-acx="${i}" aria-label="Tirar ${e(y.h.nome)}">×</button></span></div>
            <div class="hint">${e(Hh.resumo(Object.assign({}, y.h, { custo: null }), 0) || y.h.desc.slice(0, 120))}</div>
            <div class="wz-acao-g"><span class="wz-rot">Abre no grau</span><span class="wz-chips">${Hh.GRAUS.map((n, g) => card('acg', i + ':' + g, n, '', (y.g || 0) === g)).join('')}</span></div></div>`).join('')
        + (l.length < Hh.LIM_ACOES ? `<div class="wz-chips">${card('acnova', '1', '+ Criar do zero', 'uma habilidade ou armadilha dela', false)}</div>
          ${bib.length ? `<label class="f" style="max-width:320px"><span class="eyebrow">Trazer da Oficina</span><select data-acof><option value="">— escolha —</option>${armas.length ? `<optgroup label="Armadilhas">${armas.map(op).join('')}</optgroup>` : ''}<optgroup label="Habilidades">${outras.map(op).join('')}</optgroup></select></label>` : ''}
          <details class="wz-det"><summary>Armadilhas prontas</summary><div class="wz-chips">${Hh.MODELOS.map((mo, i) => (mo.sp && mo.sp.arm ? card('acmod', String(i), '+ ' + mo.nome, mo.desc, false) : '')).join('')}</div></details>` : '<p class="hint">Já tem 8, o máximo.</p>') + '</div>';
    }
    const arrHtml = () => { const a = st.arr; return `<span class="wz-rot">O que ele arremessa?</span><div class="wz-chips">${Hh.ARREMESSOS.map(([k, n, t]) => card('arro', k, n, t, a.o === k)).join('')}</div>
      ${a.o === 'pessoa' ? '' : `<span class="wz-rot">Como vai?</span><div class="wz-chips">${card('arrmd', 'e', 'O mestre escolhe', 'na hora', a.md === 'e')}${card('arrmd', 'v', 'Voando', 'só quem está onde cai leva', a.md === 'v')}${card('arrmd', 'r', 'Rolando', 'leva todos no caminho', a.md === 'r')}</div>`}
      <div class="wz-linha">${passoNum('arrpg', a.pg, 1, 20, 'quadrados para alcançar e pegar')}</div>
      ${a.o === 'pessoa' ? '' : `<div class="wz-chips">${card('arrv', a.v ? '0' : '1', 'Se não tiver nada perto, surge na mão', 'serve para mapas sem árvore nem pilar', !!a.v)}</div>`}
      <p class="hint">Marque também Dano ou Condição: é o que acontece com quem leva. O chão fica raspado.</p>`; };
    // (lote 461) o golpe especial: qual, e só as opções que servem para ele
    const geHtml = () => { const g = st.ge, G = Hh.golpeDe(g) || Hh.GOLPES[0], d = g.dom || {}; return `<span class="wz-rot">Qual golpe?</span>${[...new Set(Hh.GOLPES.map(x => x[3]))].map(gp => `<div class="wz-exg"><span class="eyebrow">${e(gp)}</span><div class="wz-chips">${Hh.GOLPES.filter(x => x[3] === gp).map(([k, n, t]) => card('geg', k, n, t, g.g === k)).join('')}</div></div>`).join('')}
      ${G[5] === 'b' ? `<span class="wz-rot">Qual explosão?</span><div class="wz-chips">${Hh.ANIMS.filter(z => /^bmb/.test(z[0])).map(z => card('gebm', z[0], z[1], '', (g.bm || 'bmbpolvora') === z[0])).join('')}</div>` : ''}
      ${G[5] === 'r' || G[5] === 'b' ? `<span class="wz-rot">Tamanho</span><div class="wz-chips">${[[2, 'Pequeno'], [3, 'Médio'], [5, 'Grande']].map(([v, n]) => card('ger', String(v), n, '', (g.r || 3) === v)).join('')}</div>` : ''}
      ${G[5] === 'n' ? `<div class="wz-linha">${passoNum('gen', g.n || 5, 1, 12, 'esferas')}</div>` : ''}
      ${G[5] === 'd' ? `<span class="wz-rot">O cenário do domínio</span><div class="wz-chips">${Hh.TEMAS_DOM.map(([k, n]) => card('gedt', k, n, '', (d.t || 'sombra') === k)).join('')}</div>
        <span class="wz-rot">Tamanho</span><div class="wz-chips">${[[3, 'Pequeno'], [5, 'Médio'], [8, 'Grande'], [12, 'Enorme'], [99, 'A cena toda']].map(([v, n]) => card('gedr', String(v), n, '', (d.r || 5) === v)).join('')}</div>
        <label class="f"><span class="eyebrow">A regra: o que vale lá dentro (opcional)</span><textarea data-wzt="gerg" rows="2" maxlength="300" placeholder="ex.: Ninguém foge. Quem tentar sair volta e leva dano tier I.">${e(d.rg || '')}</textarea></label>
        <div class="wz-chips">${card('gedf', d.fios ? '0' : '1', 'Fios do céu em todo mundo', '', !!d.fios)}${card('gedg', d.gig ? '0' : '1', 'Marionetes gigantes no fundo', '', !!d.gig)}</div>` : ''}
      <div class="wz-chips">${card('gecin', g.cin ? '0' : '1', 'Mostrar o retrato antes', 'a tela para e aparece o nome da habilidade', !!g.cin)}</div>
      <p class="hint">Marque também Dano ou Condição: vale em quem o golpe acertar. A cor é a da animação (mais abaixo) ou a do elemento.</p>`; };
    const armHtml = () => { const a = st.arm; return `<span class="wz-rot">O desenho da armadilha</span><div class="wz-chips">${Hh.ARMADILHAS.map(([k, n, , t]) => card('armk', k, n, t, a.k === k)).join('')}</div>
      <span class="wz-rot">Quem faz disparar?</span><div class="wz-chips">${card('armq', 'i', 'Só inimigos', 'de quem pôs a armadilha', a.q !== 't', 'q-i')}${card('armq', 't', 'Qualquer um', 'até os aliados', a.q === 't', 'q-t')}</div>
      <div class="wz-linha">${passoNum('armpt', a.pt, 0, 5, 'por turno (0 = sem limite)')}${passoNum('armmx', a.mx, 0, 9, 'no mapa ao mesmo tempo (0 = sem limite)')}${passoNum('armt', a.t, 0, 20, 'turnos (0 = até disparar)')}</div>
      <div class="wz-chips">${card('armjt', a.jt ? '0' : '1', 'Some junto com quem pôs', 'se a invocação sair do mapa, ela sai também', !!a.jt)}</div>
      <p class="hint">Marque também o que ela faz ao disparar: Dano, Condição, Zona… Só quem pôs e o mestre veem a armadilha armada. Quando dispara, todos veem, e o mestre confirma o dano.</p>`; };
    const maisCampos = () => [['d', st.ef.has('dano')], ['cu', st.ef.has('cura')], ['al', st.m === 'alvo' || st.m === 'ponto'], ['r', temArea()], ['custo', !!(st.custo && st.custo.b)], ['n', st.ef.has('inv')], ['iv', (st.ef.has('inv') && !st.inv.clone) || st.ef.has('tf')], ['id', st.ef.has('inv') && !st.inv.clone], ['it', (st.ef.has('inv') && !st.inv.clone) || st.ef.has('tf')], ['zr', st.ef.has('zona')], ['cn', !!st.cad && st.m === 'alvo' && !st.f], ['cc', !!st.cad && st.cad.p > 0 && st.m === 'alvo' && !st.f], ['sv', st.ef.has('sv')], ['ap', st.ef.has('inv') && !st.inv.clone && !!st.inv.atr && st.inv.atr.k === 'jogador'], ['av', st.ef.has('inv') && !st.inv.clone && !!st.inv.atr && st.inv.atr.k === 'proprio'], ...['ke', 'kr'].map(k => [k, st.ef.has('inv') && !st.inv.clone && !!st.inv.kit && (st.inv.kit.tab || []).some(x => String(x).trim())])].filter(x => x[1]).map(x => x[0]);
    // os números que melhoram ficam fechados (abrem sozinhos se já tiverem algo): primeiro, só a frase
    const maisHtmlWz = (mais, pre) => { const l = maisCampos(); return l.length ? `<details class="wz-det"${l.some(k => mais[k]) ? ' open' : ''}><summary>Números (opcional): ${l.map(k => MAIS_ROT[k].replace(/^[+−] /, '').toLowerCase()).join(', ')}</summary><div class="wz-mais">${l.map(k => passoNum(pre + k, mais[k] || 0, MAIS_MIN[k] || 0, MAIS_MAX[k] || 99, MAIS_ROT[k])).join('')}</div></details>` : ''; };

    /* (lote 229 / 244) o Overdrive — e agora cada grau — pode mudar a natureza: onde pega, a área, o tamanho e quem pega
       ("Igual" = como estava antes dele), e as condições: as que entram (ou trocam a de mesmo nome) e as que saem.
       pre: 'od' (o Overdrive) ou 'gs0', 'gs1', 'gs2' (os graus Avançado, Supremo e Absoluto) */
    const passoDe = pre => (pre === 'od' ? st.od : st.graus[+pre.slice(2)]);
    const ordemPassos = () => [...st.graus.slice(0, gAbertos).map((g, i) => 'gs' + i), ...(odAberto ? ['od'] : [])];
    function spAntes(pre) {
      let sp = ler().sp; const c0 = () => (Array.isArray(sp.c) ? sp.c.slice() : []);
      for (const k of ordemPassos()) {
        if (k === pre) break;
        const p = passoDe(k); sp = Hh.spDoOd(sp, Object.keys(p.sp).length ? p.sp : null);
        let c = c0(); if (p.tira.length) c = c.filter(y => !p.tira.includes(y[0])); for (const y of p.c) { c = c.filter(z => z[0] !== y[0]); c.push(y); }
        sp = Object.assign({}, sp, { c });
      }
      return sp;
    }
    const spDepois = pre => Hh.spDoOd(spAntes(pre), Object.keys(passoDe(pre).sp).length ? passoDe(pre).sp : null);
    const nomeC = id => (Hh.CONDS.find(x => x[0] === id) || [])[1] || id;
    function natureza(pre, rotulo) {
      const P = passoDe(pre), o = P.sp, x = spDepois(pre), tem = Object.keys(o).length, areaX = x.m === 'volta' || !!x.f;
      const igual = (g, on) => card(g, '=', 'Igual', '', on);
      return `<details class="wz-det"${tem ? ' open' : ''}><summary>Mudar onde pega e a área (opcional)</summary><div class="wz-odsp">
        <span class="wz-rot">Onde pega ${e(rotulo)}?</span><div class="wz-chips">${igual(pre + 'm', o.m === undefined)}${Hh.MIRAS.map(([v, n]) => card(pre + 'm', v, n, '', o.m === v)).join('')}</div>
        ${x.m === 'alvo' || x.m === 'ponto' ? `<div class="wz-linha">${passoNum(pre + 'al', x.al || 6, 1, 30, 'até quantos hexágonos')}</div>` : ''}
        ${x.m !== 'volta' ? `<span class="wz-rot">Que área?</span><div class="wz-chips">${igual(pre + 'f', o.f === undefined)}${Hh.FORMAS.map(([v, n]) => card(pre + 'f', v, v ? n : 'Só um', '', o.f === v)).join('')}</div>` : ''}
        ${areaX ? `<div class="wz-linha">${passoNum(pre + 'r', x.r || 1, 1, 10, 'tamanho da área')}</div><span class="wz-rot">Quem a área pega?</span><div class="wz-chips">${igual(pre + 'q', o.q === undefined)}${Hh.QUEM.map(([v, n]) => card(pre + 'q', v, n, '', o.q === v, 'q-' + v)).join('')}</div>` : ''}
        ${st.ef.has('esp') && st.ex.k === 'portal' ? `<span class="wz-rot">O portal ${e(rotulo)}: quem passa?</span><div class="wz-chips">${igual(pre + 'exq', o.exq === undefined)}${card(pre + 'exq', 'todos', 'Qualquer token', '', o.exq === 'todos')}${card(pre + 'exq', 'aliados', 'Só os aliados', '', o.exq === 'aliados')}</div>
          <span class="wz-rot">Tiros e magias passam?</span><div class="wz-chips">${igual(pre + 'extr', o.extr === undefined)}${card(pre + 'extr', '1', 'Passam', '', o.extr === 1)}${card(pre + 'extr', '0', 'Não passam', '', o.extr === 0)}</div>` : ''}
        ${tem ? `<button type="button" class="mini" data-spigual="${pre}">Voltar tudo para igual</button>` : ''}</div></details>`;
    }
    // as condições do grau: as que já vêm de antes (dá para tirar) e as novas (entram ou trocam a de mesmo nome)
    function condsDoPasso(pre) {
      const P = passoDe(pre), antes = spAntes(pre).c || [], tem = P.c.length || P.tira.length;
      const jaTem = new Set([...antes.map(y => y[0]).filter(id => !P.tira.includes(id)), ...P.c.map(y => y[0])]);
      return `<details class="wz-det"${tem ? ' open' : ''}><summary>Condições e buffs (opcional): pôr, trocar ou tirar</summary><div class="wz-gconds">
        ${antes.length ? `<span class="wz-rot">Já vêm de antes — clique para tirar:</span><div class="wz-chips">${antes.map(y => `<button type="button" class="wz-card${P.tira.includes(y[0]) ? ' off' : ' on'}" data-gtira="${pre}" data-v="${e(y[0])}" aria-pressed="${!P.tira.includes(y[0])}"><b>${P.tira.includes(y[0]) ? '✕ ' : ''}${e(nomeC(y[0]))}</b><span>${P.tira.includes(y[0]) ? 'sai neste grau' : 'continua'}</span></button>`).join('')}</div>` : ''}
        ${P.c.map((y, j) => `<div class="wz-cond"><b>+ ${e(nomeC(y[0]))}</b>${passoNum('gc' + pre + '_' + j, y[1] == null ? 1 : y[1], 0, 20, 'turnos (0 = até tirar)')}
          <select data-gcq="${pre}" data-j="${j}">${opts([['a', 'em quem a habilidade pega'], ['s', 'em quem usa']], y[3] || 'a')}</select>
          <button type="button" class="mini" data-gcx="${pre}" data-j="${j}" aria-label="Tirar">✕</button></div>`).join('')}
        <label class="f" style="max-width:300px"><span class="eyebrow">Pôr uma condição ou buff</span><select data-gcadd="${pre}"><option value="">— escolha —</option>${opts(Hh.CONDS.filter(x => !jaTem.has(x[0])), '')}</select></label>
        <p class="hint">Se escolher uma que já existe (ex.: Lento → Congelado: tire o Lento e ponha o Congelado), ela troca.</p></div></details>`;
    }
    /* (lote 507) a Balança, no passo Custo: esta habilidade contra as outras da mesma classe (as da Oficina e as da ficha).
       Com menos de 2 para comparar, fica o semáforo da régua. */
    function balancaDaClasse() {
      const Ba = window.TC.balanca; if (!Ba || ACAO || !st.vin) return '';
      const x = Hh.norm(ler()), vistas = new Set(), l = (mestra() ? bibDe() : []).concat(pc ? lista(pc) : []).filter(y => { const k = y.m || y.id; if (y.vin !== st.vin || vistas.has(k)) return false; vistas.add(k); return true; });
      let t = null; try { if (pc && typeof calcular === 'function') t = calcular(pc).tot; } catch (_) { t = null; }
      const c = Ba.compara(x, l, { atr: t ? Math.max(t.FOR || 0, t.CAN || 0) : 16, atrs: t, regua: reguaAtual() });
      if (c.k === 'so') return ''; if (c.k === 'falta') return x.sp && x.sp.inv ? `<div class="wz-bal barata"><b>A Balança ainda não sabe a força dela</b><span class="wz-sem">▲ ${e(c.falta)} Veja a tela “Atributos da invocação”.</span></div>` : '';
      const msg = c.k === 'ok' ? `● Custo parecido com o das outras de ${st.vin}.` : c.k === 'sug' ? `● Pelas outras de ${st.vin}, custaria ${c.sug} de Mana.` : `▲ Está ${c.k}. Pelas outras de ${st.vin}, custaria ${c.sug} de Mana.`;
      return `<div class="wz-bal ${c.k === 'sug' ? 'ok' : c.k}"><b>Força ${c.f} · a do meio em ${e(st.vin)} é ${c.meio}</b><span class="hint">${c.conta.map(e).join(' · ')}</span><span class="wz-sem">${e(msg)}</span>${/^mana$/i.test((st.custo && st.custo.b) || '') && !st.custo.p && c.sug !== st.custo.v && c.k !== 'ok' ? `<button type="button" class="mini primary" data-wzsug="${c.sug}">Usar ${c.sug} de Mana</button>` : ''}</div>`;
    }
    // (lote 243) o semáforo do custo e a prévia do dano, pela régua
    function balanca() {
      const bal = balancaDaClasse(); if (bal) return bal;
      const x = ler(), sm = Hh.semaforo ? Hh.semaforo(x, reguaAtual()) : null, t = x.sp && (x.sp.d || x.sp.cu);
      if (!t) return '';
      const at = atribDe(pc, st.td), n = Hh.danoPrevisto(t, at.v, reguaAtual()), R = Hh.normRegua(reguaAtual())[t];
      const msg = !sm ? '' : sm.k === 'barata' ? 'Barata para esse tier: a régua pede de ' + sm.cmin + ' a ' + sm.cmax + ' de ' + x.custo.b + (sm.area ? ' (área: um pouco mais)' : '') + '.'
        : sm.k === 'cara' ? 'Cara para esse tier: a régua pede de ' + sm.cmin + ' a ' + sm.cmax + '.' : 'Custo certo para esse tier (' + sm.cmin + ' a ' + sm.cmax + ').';
      return `<div class="wz-bal${sm ? ' ' + sm.k : ''}"><b>${x.sp.cu && !x.sp.d ? 'Cura' : 'Dano'} tier ${Hh.ROM[t]} (${e(R.n)}): ~${n}</b><span class="hint">Com ${e(at.de)}. Um inimigo comum do mesmo nível aguenta uns 5 golpes.</span>${msg ? `<span class="wz-sem">${sm.k === 'ok' ? '●' : '▲'} ${e(msg)}</span>` : ''}</div>`;
    }
    function regrasExtras() {
      const nomes = bibDe().map(b => b.nome).filter(n => n && n !== st.nome).sort((a, c) => a.localeCompare(c, 'pt'));
      const R = R_(), cb = st.combo || {};
      return `<details class="wz-det"${st.req || st.combo ? ' open' : ''}><summary>Regras extras (opcional): pré-requisito e combo</summary>
        <label class="f"><span class="eyebrow">Precisa ter antes (pré-requisito)</span><input data-wzt="req" list="wz-req-l" maxlength="80" value="${e(st.req)}" placeholder="ex.: Faísca" autocomplete="off"><datalist id="wz-req-l">${nomes.map(n => `<option value="${e(n)}">`).join('')}</datalist></label>
        <span class="wz-rot">Combo: fica mais forte se o alvo estiver…</span>
        <div class="wz-linha"><select data-wzs="comboc"><option value="">— condição —</option>${Hh.CONDS.map(([c, n]) => `<option value="${c}"${cb.c === c ? ' selected' : ''}>${e(n)}</option>`).join('')}</select>
          ${R && R.ELEM_INFO ? `<select data-wzs="comboel"><option value="">— ou com o elemento —</option>${(Hh.ELEMS || []).filter(k => R.ELEM_INFO[k]).map(k => `<option value="${k}"${cb.el === k ? ' selected' : ''}>${e(R.ELEM_INFO[k].nome)}</option>`).join('')}</select>` : ''}
          <select data-wzs="combot">${[1, 2, 3].map(i => `<option value="${i}"${(cb.t || 1) === i ? ' selected' : ''}>+${i} tier</option>`).join('')}</select></div>
        <input data-wzt="combotxt" maxlength="160" value="${e(cb.txt || '')}" placeholder="O que acontece no combo (opcional), ex.: o raio pula para outro alvo" autocomplete="off">
      </details>`;
    }
    // (lote 246) a animação no mapa: por grupo; "Automática" escolhe pelo que a habilidade faz
    // (lote 594) a lista das animações, com busca: g o botão; val a escolhida; auto o nome da automática
    function animLista(g, val, auto) { const gr = [...new Set(Hh.ANIMS.map(a => a[2]))]; return `<input type="search" class="pk-q" data-anq placeholder="Procurar: explosão, fogo, gelo…" autocomplete="off" aria-label="Procurar uma animação"><div class="wz-chips">${card(g, '', 'Automática', auto, !val)}</div>` + gr.map(z => `<div class="wz-ang"><span class="wz-rot">${e(z)}</span><div class="wz-chips">${Hh.ANIMS.filter(a => a[2] === z).map(([k2, n]) => card(g, k2, n, '', val === k2)).join('')}</div></div>`).join(''); }
    function animHtml() {
      if (!Hh.ANIMS) return '';
      const auto = Hh.animAuto(ler()), nomeA = k2 => (Hh.ANIMS.find(a => a[0] === k2) || [, k2])[1];
      return `<details class="wz-det"${st.an || st.cor ? ' open' : ''}><summary>Animação no mapa: ${e(st.an ? nomeA(st.an) : 'automática (' + nomeA(auto) + ')')}</summary><div class="wz-anims">
        ${animLista('an', st.an, nomeA(auto))}
        <span class="wz-rot">A cor da animação</span>${coresHtml('ancor', { cor: st.cor }, 'A do elemento')}
        <p class="hint">Aparece no mapa das Cenas para todos quando a habilidade é usada.</p></div></details>`;
    }
    // (lote 434) a corrente: do primeiro alvo para os próximos
    function cadHtml() {
      if (st.ef.has('ge') || st.tg === 'c') return '';
      if (st.m !== 'alvo' || st.f || st.ef.has('arm') || st.ef.has('arr')) return '';
      const k = st.cad;
      return pergunta('Pula para outros alvos?', 'Como a corrente elétrica: acerta um e salta para quem está perto dele.') + `<div class="wz-chips">${card('cad', '0', 'Não, só um', '', !k, 'cad-nao')}${card('cad', '1', 'Sim, pula', 'de alvo em alvo', !!k, 'cad-sim')}</div>`
        + (k ? `<div class="wz-linha">${passoNum('cadn', k.n, 1, 12, 'quantos pulos')}${passoNum('cadd', k.d, 1, 10, 'distância de cada pulo', k.d === 1 ? 'ao lado' : '')}</div>
          <span class="wz-rot">O dano nos outros</span><div class="wz-chips">${card('cadp', '0', 'Igual', '', k.p === 0)}${card('cadp', '1', 'Menor', '1 tier a menos', k.p === 1)}${card('cadp', '2', 'Vai caindo', '1 tier a cada pulo', k.p === 2)}</div>
          ${k.p ? `<div class="wz-linha">${passoNum('cadch', k.ch || 0, 0, 12, 'pulos com o dano cheio')}</div>` : ''}
          <span class="wz-rot">Pula para quem?</span><div class="wz-chips">${card('cadq', 'i', 'Inimigos', '', k.q === 'i')}${card('cadq', 'a', 'Aliados', '', k.q === 'a')}${card('cadq', 't', 'Qualquer um', '', k.q === 't')}</div>
          <span class="wz-rot">Se alguém se esquivar</span><div class="wz-chips">${card('cadpa', '0', 'Continua', '', !k.pa)}${card('cadpa', '1', 'Para ali', 'não pula mais', !!k.pa)}</div>` : '');
    }
    // (lote 299) o toque no mundo: a marca no chão e o que ela faz em volta. Automático vem do elemento.
    function toqueHtml() {
      if (!Hh.TOQUES) return '';
      const auto = Hh.toqueAuto(ler()), nomeT = k2 => k2 === 'nada' ? 'Nenhum' : (Hh.TOQUES.find(a => a[0] === k2) || [, 'nenhum'])[1];
      return `<details class="wz-det"${st.mk ? ' open' : ''}><summary>Marca no mapa: ${e(st.mk ? nomeT(st.mk) : 'automática (' + (auto ? nomeT(auto) : 'nenhuma') + ')')}</summary><div class="wz-anims">
        <div class="wz-chips">${card('mk', '', 'Automática', auto ? nomeT(auto) : 'pelo elemento', !st.mk)}${card('mk', 'nada', 'Nenhuma', 'não mexe no mapa', st.mk === 'nada')}</div>
        <div class="wz-chips">${Hh.TOQUES.map(([k2, n, sub]) => card('mk', k2, n, sub, st.mk === k2)).join('')}</div>
        <p class="hint">Quando a habilidade é usada nas Cenas, a marca fica no chão e mexe no que está em volta.</p></div></details>`;
    }
    // (lote 302) a habilidade que só se usa transformado: o nome da transformação (as do personagem viram botões)
    function formaHtml() {
      if (st.ef.has('tf')) return '';
      const nomes = [...new Set((pc ? lista(pc) : []).filter(x => x && x.sp && x.sp.tf && x.id !== (h0 && h0.id)).map(x => x.nome))];
      return `<details class="wz-det"${st.forma ? ' open' : ''}><summary>Só transformado: ${e(st.forma || 'não (sempre pode usar)')}</summary><div class="wz-anims">
        <div class="wz-chips">${card('tforma', '', 'Sempre', 'em qualquer forma', !st.forma)}${nomes.map(n => card('tforma', n, n, 'só nesta forma', st.forma === n)).join('')}</div>
        <label class="f"><span class="eyebrow">Ou escreva o nome da transformação</span><input data-wzt="forma" maxlength="80" value="${e(st.forma || '')}" placeholder="ex.: Forma de Urso" autocomplete="off"></label>
        <p class="hint">Nas Cenas, ela só aparece para usar enquanto o personagem está nessa forma.</p></div></details>`;
    }
    /* (lote 526) A CARTA: o desenho, a cor, quantas cartas ela puxa e o lado invertido */
    const TIERS_D = [[-2, 'Bem mais fraca'], [-1, 'Mais fraca'], [0, 'Igual'], [1, 'Mais forte'], [2, 'Bem mais forte']];
    const puxaHtml = o => pergunta('Ela também puxa cartas?') + `<div class="wz-chips">${[0, 1, 2, 3].map(n => card('ctpx', String(n), n ? '+' + n : 'Não', '', (o.px || 0) === n)).join('')}</div>`;
    /* (lote 534) A REGIÃO: em grupos; as que a mesa criou vêm primeiro; "Criar outra" pede só um nome e uma cor */
    let regAberta = '', regNome = '', regCor = '#7a4fb0';
    const daMesa = extra => [...new Set(bibDe().flatMap(b => [b.ct && b.ct.np].concat((b.graus || []).map(g => g.ct && g.ct.np))).concat(extra || []).filter(k => typeof k === 'string' && k.startsWith('c:') && Ca.naipe(k)[0] === k))];
    const btReg = (gr, k, on) => { const n = Ca.naipe(k); return `<button type="button" class="wz-card ct-np${on ? ' on' : ''}" data-wz="${gr}" data-v="${e(k)}" aria-pressed="${on}"><i style="background:${n[3]}"></i><b>${e(n[1])}</b></button>`; };
    function regioesHtml(gr, atual) {
      const minhas = daMesa([atual]);
      return (minhas.length ? `<span class="wz-rot">Da mesa</span><div class="wz-chips">${minhas.map(k => btReg(gr, k, k === atual)).join('')}</div>` : '')
        + Ca.REGIOES.map(([n, l]) => `<span class="wz-rot">${n}</span><div class="wz-chips">${l.map(k => btReg(gr, k, k === atual)).join('')}</div>`).join('')
        + (regAberta === gr ? `<div class="wz-sub ct-reg"><label class="wz-rot">Como se chama?<input data-regn maxlength="24" value="${e(regNome)}" placeholder="ex.: Karvevas" autocomplete="off"></label><label class="wz-rot">De que cor?<input type="color" data-regc value="${regCor}"></label><button type="button" class="mini primary" data-regok="${gr}">Usar esta região</button></div>`
          : `<button type="button" class="mini" data-regab="${gr}">Criar outra região</button>`);
    }
    function cartaHtml() {
      const c = st.ct, G = Ca.GRUPOS.includes(st.ctg) ? st.ctg : (Ca.simbolo(c.sb) || [])[2] || Ca.GRUPOS[0], tp = Ca.tipoDe(ler());
      return pergunta('Qual é o desenho dela?', 'Escolha um grupo e clique num símbolo. Ou ponha uma imagem sua: ela vira pixel art sozinha.')
        + `<div class="wz-linha"><label class="mini primary ct-up">${c.img ? 'Trocar a imagem' : 'Usar uma imagem minha'}<input type="file" accept="image/png,image/jpeg,image/webp" data-ctimg hidden></label>${c.img ? '<button type="button" class="mini danger" data-ctimgx>Tirar a imagem</button>' : ''}</div>`
        + `<div class="wz-chips ct-grs">${Ca.GRUPOS.map(g => card('ctg', g, g, '', g === G)).join('')}</div>`
        + `<div class="ct-simbs"><div class="ct-grade">${Ca.SIMBOLOS.filter(s => s[2] === G).map(s => `<button type="button" class="ct-sb${!c.img && c.sb === s[0] ? ' on' : ''}" data-wz="ctsb" data-v="${s[0]}" aria-pressed="${!c.img && c.sb === s[0]}" title="${e(s[1])}" aria-label="${e(s[1])}">${Ca.html(null, { sb: s[0], px: 48 })}</button>`).join('')}</div></div>`
        + pergunta('De que região ela é?', 'A região dá a cor da carta.') + regioesHtml('ctnp', Ca.naipe(c.np)[0])
        + pergunta('Que tipo de carta é?', 'Cada tipo tem a sua borda.') + `<div class="ct-tps">${Ca.TIPOS.map(([k, n, d]) => `<button type="button" class="ct-mod${tp === k ? ' on' : ''}" data-wz="cttp" data-v="${k}" aria-pressed="${tp === k}">${Ca.html(Object.assign({}, c, { tp: k }), { px: 64 })}<b>${n}</b><span>${d}</span></button>`).join('')}</div>`
        + puxaHtml(c);
    }
    /* (lote 527) OS TRUQUES: tudo opcional. Liga um, e só então aparecem as perguntas dele */
    /* (lote 550) "FICA MELHOR SE…": a mesma lista da carta, da habilidade e do item. Primeiro o assunto, depois a condição, e só então
       o que melhora. Uma pergunta de cada vez */
    /* (lote 564) ESCOLHER CARTAS: o mesmo seletor em todo lugar (a história entre cartas, a busca, a fusão). pref diz de quem é:
       se0…se4, bu, ulb, fu. Primeiro "uma carta certa, uma cor ou um tipo", depois a escolha */
    const pkAb = new Set(), pkModo = {}, pkLe = p => (/^se/.test(p) ? (y => (y.gp ? [y.gp] : y.l || []))(seL()[+p[2]] || {}) : p === 'fu' ? st.ct.fu || [] : (b => (b && (b.m || b.k) ? [b] : []))(p === 'bu' ? st.ct.bu : st.ct.ul.bu)), pkMax = p => (/^se|^fu/.test(p) ? 3 : 1);
    function pkPoe(p, l) { if (/^se/.test(p)) { const y = seL()[+p[2]]; delete y.l; delete y.gp; if (l[0] && l[0].k) y.gp = l[l.length - 1].k ? l[l.length - 1] : l[0]; else y.l = l; } else if (p === 'fu') st.ct.fu = l; else { const b = p === 'bu' ? st.ct.bu : st.ct.ul.bu; for (const k of ['m', 'n', 'k', 'np', 'tp', 'sb', 'img']) delete b[k]; Object.assign(b, l[0] || {}); } }
    function pkHtml(p) {
      const l = pkLe(p), mx = pkMax(p), md = pkModo[p] || (l[0] && l[0].k) || 'm', cheio = l.length >= mx && mx > 1 && !l[0].k, cs = bibDe().filter(b => b.ct && !b.rasc && (p !== 'fu' && !/^se/.test(p) || !/^se/.test(p) || !/^h(caiu|saiu|campo)$/.test((seL()[+p[2]] || {}).s) || Ca.tipoDe(b) === 'npc') && (p !== 'fu' || Ca.tipoDe(b) === 'npc')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      return (l.length ? `<div class="wz-chips">${l.map((c, i) => `<button type="button" class="mini" data-wz="pkx" data-v="${p}|${i}" title="Tirar">${e(c.k ? Ca.nomeCasa(c) : c.n)} ×</button>`).join('')}</div>` : '')
        + (l.length && !pkAb.has(p) ? `<div class="wz-linha"><button type="button" class="mini primary" data-wz="pkab" data-v="${p}">${mx > 1 && !cheio && !l[0].k ? 'Pôr outra, ou trocar' : 'Trocar'}</button></div>` : `<div class="pk-cx">${pkLista(p, l, md, cheio, cs)}${l.length ? `<div class="wz-linha"><button type="button" class="mini" data-wz="pkab" data-v="${p}">Fechar a lista</button></div>` : ''}</div>`);
    }
    // (lote 590) a lista curta: figura pequena e nome na mesma linha, com busca e altura fixa
    function pkLista(p, l, md, cheio, cs) {
      const item = (on, v, c, n, off) => `<button type="button" class="pk-i${on ? ' on' : ''}" data-wz="pka" data-v="${e(v)}" aria-pressed="${!!on}"${off ? ' disabled' : ''}>${Ca.html(c, { px: 22 })}<b>${e(n)}</b></button>`;
      const L = md === 'n' ? daMesa().concat(Ca.REGIOES.flatMap(r => r[1])).map(Ca.naipe).map(n => item(l.some(c => c.np === n[0] && c.k), p + '|n|' + n[0], { sb: 'qualquer', np: n[0] }, n[1])) : md === 't' ? Ca.TIPOS.map(([k, n]) => item(l.some(c => c.k === 't' && (c.tp || '') === k), p + '|t|' + k, { sb: 'qualquer', np: 'arcano', tp: k }, n)) : cs.map(b => { const on = l.some(c => c.m === b.id); return item(on, p + '|m|' + b.id, b.ct, b.nome.replace(/^Invocação: */i, ''), cheio && !on); });
      return `<div class="wz-chips">${card('pkm', p + '|m', 'Uma carta certa', '', md === 'm')}${card('pkm', p + '|n', 'De uma cor', 'ex.: Herói', md === 'n')}${card('pkm', p + '|t', 'De um tipo', 'ex.: Equipamento', md === 't')}</div>` + (L.length > 12 ? `<input type="search" class="pk-q" data-pkq placeholder="Procurar pelo nome" autocomplete="off" aria-label="Procurar pelo nome">` : '') + (L.length ? `<div class="pk-l">${L.join('')}</div>` : '<p class="hint">Ainda não há cartas assim na mesa.</p>');
    }
    function pkEscolhe(v) {
      const [p, k, ...r] = v.split('|'), id = r.join('|'), l = pkLe(p).filter(c => (k === 'm') === !c.k || p === 'fu'); let c = null;
      if (k === 'm') { const b = bibDe().find(x => x.id === id); if (!b) return; if (l.some(x => x.m === id)) return pkPoe(p, l.filter(x => x.m !== id)); c = Ca.normCasa(Object.assign({}, b.ct, { m: b.id, n: b.nome })); } else c = Ca.normCasa(k === 'n' ? { k, np: id } : { k, tp: id });
      if (k !== 'm' && /^se/.test(p)) { c = { k: c.k, np: c.np, tp: c.tp, n: k === 'n' ? Ca.naipe(c.np)[1] : Ca.nomeTipo(c.tp) }; if (k === 'n') delete c.tp; else delete c.np; return pkPoe(p, [c]); }
      pkPoe(p, pkMax(p) === 1 ? [c] : l.concat([c]).slice(0, 3));
    }
    const buNova = () => ({ pa: 'mao', q: 1, es: 1 });
    const buHtml = (p, b) => `<span class="wz-rot">O que ela procura?</span>${pkHtml(p)}<span class="wz-rot">Quantas?</span><div class="wz-chips">${[1, 2, 3].map(n => card(p + 'q', String(n), String(n), '', (b.q || 1) === n)).join('')}${b.pa === 'topo' ? card(p + 'q', '9', 'Todas', '', b.q === 9) : ''}</div>
      <span class="wz-rot">Para onde vai?</span><div class="wz-chips">${card(p + 'pa', 'mao', 'Para a mão', '', b.pa !== 'topo')}${card(p + 'pa', 'topo', 'Para a frente do deck', 'sai nas próximas puxadas', b.pa === 'topo')}</div>
      ${b.q === 9 || b.m ? '' : `<span class="wz-rot">Quem decide qual?</span><div class="wz-chips">${card(p + 'es', '1', 'Quem joga escolhe', '', !!b.es)}${card(p + 'es', '', 'Vem a primeira', 'sem escolher', !b.es)}</div>`}
      <span class="wz-rot">Procura no descarte também?</span><div class="wz-chips">${card(p + 'ds', '', 'Não', 'só no deck', !b.ds)}${card(p + 'ds', '1', 'Sim', '', !!b.ds)}</div>`;
    const buMuda = (b, c, val) => { if (c === 'q') b.q = +val; else if (c === 'pa') { b.pa = val; if (val === 'mao' && b.q === 9) b.q = 1; } else if (val) b[c] = 1; else delete b[c]; };
    const Cd = window.TC.condicoes; let seGr = '';
    const seL = () => (st.ct ? st.ct.se || [] : st.se || []), sePoe = l => { if (st.ct) { if (l.length || st.ct.se) st.ct.se = l; } else st.se = l; }, seTp = () => (st.ct ? 'carta' : 'hab');
    const seCabe = (s, l) => l.filter(y => y.s === s).length < (s === 'equip' ? 2 : 3) && (s !== 'equip' || (st.ct && st.ct.eq));
    const seGanhos = y => Cd.GANHOS.filter(([k]) => y.k === k || (Cd.serve(y.s, k, seTp()) && (k !== 'sacr' || (st.ct && st.ct.sc)) && (k !== 'uso' || (st.ct ? st.ct.eq && st.ct.eq.us : st.rec))));
    const selCond = (attr, v, vazio) => `<select class="inm" ${attr}><option value="">${vazio}</option>${Hh.CONDS.map(([c, n]) => `<option value="${c}"${v === c ? ' selected' : ''}>${e(n)}</option>`).join('')}</select>`;
    function seHtml() {
      const l = seL(), T = seTp(), UN = { tier: 'tier a mais', puxa: 'cartas', custo: 'a menos', caro: 'a mais', alvo: 'a mais', dura: 'rodadas a mais' };
      return l.map((y, i) => `<div class="wz-cond se-l"><b>${e((Cd.SES.find(z => z[0] === y.s) || [])[1])}</b><button type="button" class="mini danger" data-wz="sex" data-v="${i}" aria-label="Tirar">×</button>
          ${y.s === 'vidab' || y.s === 'alvob' ? `<div class="wz-chips">${[25, 50, 75].map(n => card('sep' + i, String(n), n + '% ou menos', '', (y.p || 50) === n)).join('')}</div>` : ''}${y.s === 'perto' ? `<div class="wz-chips">${[2, 3, 4, 5].map(n => card('sem' + i, String(n), n + ' ou mais', '', (y.m || 3) === n)).join('')}</div>` : ''}
          ${y.s === 'alvoc' ? `<label class="wz-rot">Qual condição?${selCond(`data-sec="${i}"`, y.c || '', 'Qualquer uma')}</label>` : ''}${y.s === 'livre' ? `<input data-seq="${i}" maxlength="80" value="${e(y.q || '')}" placeholder="Se… (ex.: o alvo mentiu para você)" autocomplete="off">` : ''}${Cd.GENTE.test(y.s) ? `<label class="wz-rot">Quem? (um nome, ou vários com vírgula)<input data-senm="${i}" maxlength="120" value="${e(y.nm || '')}" placeholder="Ex.: Hedmund, Kamagoto" autocomplete="off"></label>` : ''}${Cd.HIST.test(y.s) ? `<span class="wz-rot">Qual?</span>${pkHtml('se' + i)}` + (y.gp && !y.cd ? `<div class="wz-linha">${passoNum('seh' + i, y.m || 1, 1, 9, 'cartas dela, pelo menos')}</div>` : '') : ''}
          <span class="wz-rot">Então ela…</span><div class="wz-chips">${seGanhos(y).map(([k, n]) => card('sek' + i, k, n, '', y.k === k)).join('')}</div>${UN[y.k] ? `<div class="wz-linha">${passoNum('sen' + i, y.n || 1, 1, 3, UN[y.k])}</div>` : ''}
          ${Cd.HIST.test(y.s) ? (['tier', 'puxa', 'custo', 'caro'].includes(y.k) ? `<span class="wz-rot">Soma a cada vez?</span><div class="wz-chips">${card('secd' + i, '', 'Não', 'vale uma vez só', !y.cd)}${card('secd' + i, '1', 'Sim', 'cada vez que acontece, soma mais', !!y.cd)}</div>${y.cd ? `<div class="wz-linha">${passoNum('sex' + i, y.mx || 3, 1, 5, 'vezes, no máximo')}</div>` : ''}` : '') + `<span class="wz-rot">O jogador sabe?</span><div class="wz-chips">${card('sesg' + i, '', 'Sabe', 'está escrito na carta', !y.sg)}${card('sesg' + i, '1', 'É segredo', 'só aparece quando acontecer', !!y.sg)}</div>` : ''}
          ${y.k === 'cond' ? `<div class="wz-linha"><label class="wz-rot">Qual ela põe?${selCond(`data-seg="${i}"`, y.g || '', 'Escolha…')}</label>${passoNum('ser' + i, y.r == null ? 1 : y.r, 0, 20, 'rodadas (0 = até tirar)')}</div>` : ''}
          <input data-ctse="${i}" maxlength="160" value="${e(y.txt || '')}" placeholder="${y.k === 'txt' ? 'O que acontece?' : 'Mais alguma coisa? (opcional)'}" autocomplete="off"></div>`).join('')
        + (l.length < Cd.maxDe(T) ? `<span class="wz-rot">${l.length ? 'Mais um caso' : 'Depende do quê?'}</span><div class="wz-chips">${Cd.GRUPOS.filter(([g]) => Cd.ses(T).some(z => z[2] === g)).map(([g, n]) => card('segr', g, n, '', seGr === g)).join('')}</div>${seGr ? `<div class="wz-chips se-op">${Cd.ses(T).filter(z => z[2] === seGr && seCabe(z[0], l)).map(([k, n, , d]) => card('seadd', k, n, d, false)).join('') || '<p class="hint">Aqui não há mais nada que sirva para ela.</p>'}</div>` : ''}` : `<p class="hint">Já são ${Cd.maxDe(T)}. Tire uma para pôr outra.</p>`);
    }
    let evAb = -1;      // (lote 567) o nível com os desenhos prontos abertos
    /* (lote 586) a invocação em cada nível: os números e a imagem do token */
    const ehInv = () => st.ef.has('inv') && !st.inv.clone;
    function nivelHtml(y, i) {
      if (!ehInv()) return ''; const iv = y.iv, k = iv && iv.k !== 'pc' ? iv.k : 'pc', v = (iv && iv.v) || {}, op = (w, t, x) => card('evk' + i, w, t, x, k === w), B = Ca.baseNivel(st.ct.ev.map((z, j) => (j === i ? { iv: null } : z)), i + 1), pct = iv && iv.k === 'pc' ? iv.p : Math.round((B.f - 1) * 100);
      const extra = () => `<div class="wz-linha">${passoNum('lv' + i + 'vida', iv.vida || 0, 0, 9999, 'Vida', 'igual')}${passoNum('lv' + i + 'dn', iv.dn || 0, 0, 5, 'Dano dos ataques (tier)', 'igual')}</div>`;
      return `<div class="ct-nivel"><span class="wz-rot">A invocação no nível ${i + 2}</span><div class="wz-chips">${op('pc', 'Cresce', 'uma % em cima do que já existe')}${op('j', 'Herda de quem invoca', 'vem dos atributos do jogador, mais uma %')}${op('n', 'Escrevo os números', 'valores fixos')}</div>`
        + (k === 'pc' ? `<div class="wz-linha">${passoNum('lv' + i + 'pc', pct, -90, 900, `% a mais do que no nível ${B.L + 1}`)}</div>${st.inv.atr || B.L ? '' : '<p class="hint">No nível 1 ela só tem Vida, então só a Vida cresce. Para ter atributos, escolha “Herda” ou “Escrevo os números”.</p>'}` : '')
        + (k === 'j' ? herdaQual(iv.atr, 'evo' + i) : '')
        + `<div class="wz-compbox ct-nvc">${seletorComp()}<div data-nvtab="${i}">${tabelaNivel(i)}</div></div>`
        + (k === 'j' ? extra() + herdaHtml(iv.atr, { f: 'evf' + i, n: 'lj' + i }, x => `<span class="wz-res" data-nvres="${i}|${x}">${resComp(x, iv.atr)}</span>`) : '')
        + (k === 'n' ? extra() + `<div class="wz-linha wz-atr5">${A5.map(x => passoNum('lv' + i + x, v[x] || 0, 0, 9999, x)).join('')}</div><span class="wz-rot">Defesas e sentidos</span><div class="wz-linha wz-atr6">${A6.map(x => passoNum('lv' + i + x, v[x] || 0, 0, 9999, A5N[x])).join('')}</div>` : '') + '</div>';
    }
    // trocar o jeito: começa pelo que o nível já era, para o mestre só mudar o que quer
    function nivelNovo(i, k) {
      const y = st.ct.ev[i], r = (Ca.crescer(st.ct, { inv: { vida: st.inv.vida || 0, atr: st.inv.atr || null } }, i + 1) || {}).inv || {}, c = contaComp(); if (k === 'pc') { delete y.iv; return; }
      if (k === 'j') { const m = {}; if (r.atr && r.atr.m) for (const x in r.atr.m) m[x] = r.atr.m[x].slice(); else for (const x of A5) m[x] = [x, 25 * (i + 1)]; y.iv = { k: 'j', vida: r.vida || 0, atr: Object.assign({ k: 'jogador', m }, r.atr && r.atr.fo ? { fo: r.atr.fo } : null) }; return; }
      const v = {}; if (r.atr && r.atr.v) Object.assign(v, r.atr.v); else if (r.atr && r.atr.m) { const h1 = c ? Hh.herdados(r.atr, q1 => c[r.atr.fo === 'b' ? 'b' : 't'][q1]) : {}; for (const x in r.atr.m) v[x] = h1[x] || 10; } else for (const x of A5) v[x] = 10; y.iv = { k: 'n', vida: r.vida || 20, v };
    }
    // a imagem do token em cada nível (o que faltar vem do de baixo): a frente da carta é sempre a mesma
    const tokEv = (c, d) => { const v = d > 0 && Ca.evoluida(c, d); return (v && (v.img || retratoDe(v.sb))) || (st.inv.imgs || [])[0] || retratoDe(c.sb) || ''; }, retratoDe = sb => (sb && window.TC.retratos && window.TC.retratos.url ? window.TC.retratos.url(sb) : '');
    const bola = (u, px) => (u ? `<img src="${e(u)}" alt="" class="ct-tokimg" style="width:${px}px;height:${px}px">` : `<i class="ct-tokimg" style="width:${px}px;height:${px}px;background:${e(st.inv.cor || '#8a6fd1')}"></i>`);
    const TRUQUES = [['sc', 'Sacrifica cartas', 'joga fora uma carta da mão ao sair'], ['dz', 'Faz algo se for descartada', ''], ['se', 'Fica melhor se…', 'pouca Vida, alvo sozinho, outra carta que caiu…'], ['bu', 'Busca no deck', 'traz uma carta certa, uma cor ou um tipo'], ['ev', 'Evolui', 'a invocação muda em cada nível: a imagem do token, a Vida, os atributos'], ['ul', 'Último suspiro', 'algo acontece quando a invocação cai'], ['fu', 'Fusão', 'invocações saem do campo, e ela chega'], ['eq', 'Dá atributos', 'como um equipamento, por um tempo'], ['eco', 'Eco', 'repete a carta de antes, mais fraca'], ['sq', 'Segura equipamentos', 'uma invocação que usa as cartas de equipamento']];
    // só os retratos servem de imagem do token (71, por povo)
    const retratosHtml = (wz, v) => { const Rt = window.TC.retratos, gs = Rt.grupos, G = gs.includes(st.rtg) ? st.rtg : ((Rt.lista.find(x => x[0] === v) || [])[2] || gs[0]); return `<div class="wz-sub"><div class="wz-chips ct-grs">${gs.map(x => card('rtg', x, x, '', x === G)).join('')}</div><div class="ct-rts">${Rt.lista.filter(x => x[2] === G).map(x => `<button type="button" class="ct-rt${v === x[0] ? ' on' : ''}" data-wz="${wz}" data-v="${x[0]}" aria-pressed="${v === x[0]}" title="${e(x[1])}"><img src="../retratos/${x[0]}.png" alt="${e(x[1])}" loading="lazy"></button>`).join('')}</div></div>`; };
    const desenhosHtml = (wz, v) => { const G = Ca.GRUPOS.includes(st.ctg) ? st.ctg : (Ca.simbolo(v || st.ct.sb) || [])[2] || Ca.GRUPOS[0]; return `<div class="wz-sub"><div class="wz-chips ct-grs">${Ca.GRUPOS.map(x => card('ctg', x, x, '', x === G)).join('')}</div><div class="ct-simbs"><div class="ct-grade">${Ca.SIMBOLOS.filter(s => s[2] === G).map(s => `<button type="button" class="ct-sb${v === s[0] ? ' on' : ''}" data-wz="${wz}" data-v="${s[0]}" aria-pressed="${v === s[0]}" title="${e(s[1])}" aria-label="${e(s[1])}">${Ca.html(null, { sb: s[0], px: 48 })}</button>`).join('')}</div></div></div>`; };
    function truque(k) { const c = st.ct; if (c[k]) delete c[k]; else c[k] = { sc: 1, dz: { px: 1 }, se: [], ev: [{}], bu: buNova(), ul: { px: 1 }, fu: [], eq: { a: { FOR: 1 }, t: 0 }, eco: 1, gu: 1, sq: { d: 1 } }[k]; }
    function truquesHtml() {
      const c = st.ct, sub = (k, h) => (c[k] ? `<div class="wz-sub" data-truque="${k}">${h}</div>` : '');
      return pergunta('Em alguém, tem teste?', 'O teste é o confronto: quem lança contra o alvo.') + `<div class="wz-chips">${card('cttt', '', 'Pergunta na hora', 'quem joga escolhe', !c.tt)}${card('cttt', 's', 'Sempre com teste', '', c.tt === 's')}${card('cttt', 'n', 'Acerta direto', 'sem teste', c.tt === 'n')}</div>`
        + pergunta('Ela tem algum truque?', 'Pode pular. Clique só no que ela faz.') + `<div class="wz-chips">${TRUQUES.map(([k, n, d]) => card('cttq', k, n, d, !!c[k])).join('')}</div>`
        + sub('sq', `<span class="wz-rot">Quanto a menos custa o equipamento posto nela?</span><div class="wz-chips">${[0, 1, 2, 3].map(n => card('ctsqd', String(n), n ? n + ' a menos' : 'O mesmo', '', (c.sq || {}).d === n)).join('')}</div><span class="wz-rot">E se o equipamento sacrifica cartas?</span><div class="wz-chips">${card('ctsqs', '', 'Sacrifica igual', '', !(c.sq || {}).ss)}${card('ctsqs', '1', 'Nela, não sacrifica', '', !!(c.sq || {}).ss)}</div><p class="hint">Quando ela é invocada, quem joga escolhe quais equipamentos da mão ela recebe.</p>`)
        + sub('sc', `<span class="wz-rot">Quantas cartas da mão ela sacrifica?</span><div class="wz-chips">${[1, 2, 3].map(n => card('ctsc', String(n), String(n), '', c.sc === n)).join('')}</div><p class="hint">Quem joga escolhe qual vai.</p>`)
        + sub('dz', `<span class="wz-rot">Quando é descartada, ela…</span><div class="wz-chips">${[0, 1, 2, 3].map(n => card('dzpx', String(n), n ? 'Puxa ' + n : 'Não puxa', '', ((c.dz || {}).px || 0) === n)).join('')}</div><div class="wz-linha">${passoNum('dzmn', (c.dz || {}).mn || 0, 0, 20, 'de Mana que volta', 'nada')}</div>
            <textarea class="wz-desc" rows="2" data-ctdz maxlength="200" placeholder="Outra coisa, com as suas palavras (opcional)">${e((c.dz || {}).txt || '')}</textarea>`)
        + sub('se', seHtml())
        + sub('ev', c.ev ? `<p class="hint">A carta na mão é sempre a mesma. O que muda em cada nível é a invocação que chega no mapa. Cada tier a mais do “Fica melhor se…” sobe um nível.${(c.se || []).some(y => y.k === 'tier') ? '' : ' <b>Falta dizer quando ela fica mais forte: ligue “Fica melhor se…”.</b>'}</p>`
            + (ehInv() ? `<div class="ct-cara"><div class="ct-par">${bola(tokEv(c, 0), 72)}</div><div class="ct-cara-t"><span class="eyebrow">Nível 1: a invocação como ela é</span><div class="wz-linha"><label class="mini primary ct-up">${(st.inv.imgs || [])[0] ? 'Trocar a imagem do token' : 'Pôr a imagem do token'}<input type="file" accept="image/png,image/jpeg,image/webp" data-evt1 hidden></label></div></div></div>` : '')
            + c.ev.map((y, i) => `<div class="ct-cara"><div class="ct-par">${bola(tokEv(c, i + 1), 72)}</div><div class="ct-cara-t"><label class="f"><span class="eyebrow">Nível ${i + 2}: muda de nome? (opcional)</span><input data-evn="${i}" maxlength="80" value="${e(y.n || '')}" placeholder="${e(st.nome || 'O mesmo nome')}" autocomplete="off"></label>
              <div class="wz-linha"><label class="mini primary ct-up">${y.img ? 'Trocar a imagem do token' : 'Pôr a imagem do token'}<input type="file" accept="image/png,image/jpeg,image/webp" data-evi="${i}" hidden></label><button type="button" class="mini" data-wz="evab" data-v="${i}" aria-expanded="${evAb === i}">${evAb === i ? 'Fechar os retratos' : 'Escolher um retrato'}</button>${y.img || y.sb ? `<button type="button" class="mini danger" data-wz="evix" data-v="${i}">Tirar a imagem</button>` : ''}${i === c.ev.length - 1 && i ? `<button type="button" class="mini danger" data-wz="evx" data-v="${i}">Tirar o nível ${i + 2}</button>` : ''}</div></div></div>${nivelHtml(y, i)}${evAb === i ? retratosHtml('evsb' + i, y.sb) : ''}`).join('')
            + (c.ev.length < 4 ? `<button type="button" class="mini" data-wz="eva" data-v="1">+ Nível ${c.ev.length + 2}</button>` : '') + '' : '')
        + sub('bu', c.bu ? buHtml('bu', c.bu) : '')
        + sub('ul', c.ul ? `<span class="wz-rot">Quando ela cai, você…</span><div class="wz-chips">${[0, 1, 2, 3].map(n => card('ulpx', String(n), n ? 'Puxa ' + n : 'Não puxa', '', (c.ul.px || 0) === n)).join('')}</div><div class="wz-linha">${passoNum('ulmn', c.ul.mn || 0, 0, 20, 'de Mana que volta', 'nada')}</div>
            <span class="wz-rot">E busca uma carta?</span><div class="wz-chips">${card('ulb', '', 'Não', '', !c.ul.bu)}${card('ulb', '1', 'Sim', '', !!c.ul.bu)}</div>${c.ul.bu ? buHtml('ulb', c.ul.bu) : ''}
            <textarea class="wz-desc" rows="2" data-ctul maxlength="200" placeholder="Outra coisa, com as suas palavras (opcional)">${e(c.ul.txt || '')}</textarea><p class="hint">Vale quando a Vida dela chega a zero, no combate. Se o tempo dela acabar, não vale.</p>` : '')
        + sub('fu', c.fu ? `<span class="wz-rot">Quais invocações se juntam? (2 ou 3)</span>${pkHtml('fu')}<p class="hint">${c.fu.length < 2 ? 'Escolha pelo menos duas.' : 'Com elas em campo, a carta pode ser jogada. Elas saem, e esta chega.'}</p>` : '')
        + sub('eq', `<div class="wz-chips">${card('cteqp', '', 'Número fixo', 'ex.: +3 de Força', !(c.eq || {}).p)}${card('cteqp', '1', 'Porcentagem', 'ex.: 20% a mais do que a pessoa já tem', !!(c.eq || {}).p)}</div><span class="wz-rot">${(c.eq || {}).p ? 'Quantos % de cada atributo?' : 'Quanto de cada atributo?'}</span><div class="ct-eq">${Ca.ATRS.map(([k, n]) => passoNum('eq' + k, ((c.eq || {}).a || {})[k] || 0, -99, 999, n + ((c.eq || {}).p ? ' (%)' : ''))).join('')}</div>${(c.eq || {}).p && Object.keys(c.eq.a).length ? `<span class="wz-rot">E se a pessoa não tiver o atributo? Dá um número fixo. (Em branco, o mestre é avisado na hora.)</span><div class="ct-eq">${Ca.ATRS.filter(([k]) => c.eq.a[k]).map(([k, n]) => passoNum('ef' + k, (c.eq.f || {})[k] || 0, -99, 999, n, '0')).join('')}</div>` : ''}<div class="wz-linha">${passoNum('eqt', (c.eq || {}).t || 0, 0, 20, 'Quantas rodadas dura? (0 = até o combate ou a invocação acabar)')}</div>
            <span class="wz-rot">Ela quebra depois de usar?</span><div class="wz-chips">${[['0', 'Não', 'fica até acabar o tempo'], ['1', '1 uso', 'usou, quebrou'], ['2', '2 usos', ''], ['3', '3 usos', '']].map(([v, n, d]) => card('cteus', v, n, d, String((c.eq || {}).us || 0) === v)).join('')}</div>
            ${(c.eq || {}).us ? `<span class="wz-rot">O que gasta um uso?</span><p class="hint">Se a arma tem habilidades, escreva aqui: usar uma delas gasta um uso. Sem nenhuma, gasta quando a pessoa ataca com uma arma.</p>` + (c.eq.hb || []).map((y, i) => `<div class="wz-cond"><b>Habilidade ${i + 1}</b><button type="button" class="mini danger" data-wz="ehx" data-v="${i}" aria-label="Tirar">×</button>
              <input data-ehn="${i}" maxlength="40" value="${e(y.n)}" placeholder="O nome" autocomplete="off"><textarea class="wz-desc" rows="2" data-ehd="${i}" maxlength="300" placeholder="O que ela faz">${e(y.d || '')}</textarea>
              <button type="button" class="mini primary" data-wz="ehm" data-v="${i}">${y.sp ? 'Mudar o efeito no mapa' : 'Montar o efeito no mapa'}</button></div>`).join('') + ((c.eq.hb || []).length < 4 ? `<button type="button" class="mini" data-wz="eha" data-v="1">+ Habilidade da arma</button>` : '') : ''}
            <p class="hint">Vale em quem a carta pega: o próprio, um aliado ou uma invocação. Some com o que já tem e sai sozinho no fim.</p>`);
    }
    // o lado invertido: só a força muda, ou ele faz outra coisa (montado no próprio criador, numa janela por cima)
    let invAn = false;
    function montarInv() { const i = st.ct.inv, nm = (st.nome || 'Carta') + ' (invertida)'; editor(null, Hh.norm({ nome: nm, desc: (i.ef && i.ef.desc) || i.txt || '', sp: (i.ef && i.ef.sp) || ler().sp, an: (i.fx || {}).an, cor: (i.fx || {}).cor, mk: (i.fx || {}).mk, el: i.fx ? i.fx.el : st.el || undefined }), novo => { i.ef = { sp: novo.sp || { m: 'si' }, desc: novo.desc || '' }; i.fx = { an: novo.an, cor: novo.cor, mk: novo.mk, el: novo.el, ja: 1 }; pintar(); }, false, { acao: true }); }
    function montarEq(i) { const y = st.ct.eq.hb[i]; editor(null, Hh.norm({ nome: y.n || 'Habilidade da arma', desc: y.d || '', sp: y.sp || { m: 'alvo', al: 6, q: 'i' } }), novo => { y.sp = novo.sp || undefined; if (novo.nome) y.n = novo.nome.slice(0, 40); if (novo.desc) y.d = novo.desc.slice(0, 300); pintar(); }, false, { acao: true }); }      // (lote 543) a habilidade que vem na arma
    function invertidaHtml() {
      const c = st.ct, i = c.inv;
      return pergunta('Ela pode sair invertida?', 'De cabeça para baixo, com a borda vermelha, a carta faz algo diferente. Nem sempre é pior.') + `<div class="wz-chips">${card('ctinv', '0', 'Não', 'sai sempre normal', !i)}${card('ctinv', '1', 'Sim', 'na sorte, ao puxar', !!i)}</div>`
        + (i ? `<div class="wz-sub"><div class="ct-par">${Ca.html(c, { px: 80 })}${Ca.html(c, { px: 80, inv: 1 })}</div><div class="wz-linha">${passoNum('ctch', i.ch || 25, 5, 100, '% de chance de sair invertida')}${c.ev || (c.se || []).some(y => y.k === 'tier') ? passoNum('ctiev', i.ev || 1, 1, 5, 'o nível em que a invertida chega (1 = o normal)') : ''}</div>
            <span class="wz-rot">Quanto custa, invertida?</span><div class="wz-chips">${card('ctcu', '', 'O mesmo', '', i.cu == null)}${[0, 1, 2, 3, 4, 5].map(n => card('ctcu', String(n), n ? String(n) : 'De graça', '', i.cu === n)).join('')}</div>
            <span class="wz-rot">O que muda nela?</span><div class="wz-chips">${card('ctief', '0', 'A mesma coisa', 'com outra força ou outro alvo', !i.ef)}${card('ctief', '1', 'Faz outra coisa', 'você monta o efeito', !!i.ef)}</div>
            ${i.ef ? `<p class="ct-efr">${e(i.ef.desc || Hh.resumo(Hh.norm({ nome: 'x', sp: i.ef.sp }), 0) || 'Sem efeito no mapa.')}</p><button type="button" class="mini primary" data-wz="ctiefm" data-v="1">Mudar o efeito invertido</button>`
              : `<span class="wz-rot">O dano ou a cura, invertida</span><div class="wz-chips">${TIERS_D.map(([n, t]) => card('ctd', String(n), t, '', (i.d || 0) === n)).join('')}</div>
            <span class="wz-rot">Quem a área pega, invertida</span><div class="wz-chips">${card('ctq', '', 'Os mesmos', '', !i.q)}${card('ctq', 'i', 'Inimigos', '', i.q === 'i')}${card('ctq', 'a', 'Aliados', '', i.q === 'a')}${card('ctq', 't', 'Todos', '', i.q === 't')}</div>
            <span class="wz-rot">O que muda, com as suas palavras</span><textarea class="wz-desc" rows="2" data-ctinvt maxlength="300" placeholder="ex.: a torre cai para todos os lados">${e(i.txt || '')}</textarea>`}
            ${Hh.ANIMS ? (() => { const f = i.fx || {}, a = (Hh.ANIMS.find(z => z[0] === f.an) || [])[1]; return `<details class="wz-det"${invAn ? ' open' : ''} data-invan><summary>Animação dela no mapa, invertida: ${e(a || (i.ef ? 'automática' : 'a mesma de sempre'))}</summary><div class="wz-anims">${animLista('ctian', f.an || '', i.ef ? 'pelo que ela faz' : 'a mesma de sempre')}</div></details>`; })() : ''}</div>` : '');
    }
    /* A COMBINAÇÃO: de 2 a 4 cartas da mesa */
    function comboHtml() {
      const c = st.cj, l = bibDe().filter(b => b.ct && !b.rasc).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      return pergunta('Quais cartas acendem ela?', 'De 2 a 4. Quando o jogador joga essas cartas, a combinação acende e pode ser usada.')
        + `<div class="ct-seq">${[0, 1, 2, 3].map(i => (c.l[i] ? `<button type="button" class="ct-lug" data-wz="cjx" data-v="${i}" title="Tirar ${e(c.l[i].n)}">${Ca.html(c.l[i], { px: 72 })}<b>${e(c.l[i].n)}</b><small>tirar ×</small></button>` : `<span class="ct-lug vazio">${i < 2 ? 'escolha' : 'opcional'}</span>`)).join(c.o ? '<i class="ct-seta">▸</i>' : '<i class="ct-seta">+</i>')}</div>`
        + `<div class="wz-chips">${card('cjv', 'm', 'Uma carta certa', '', !/[nt]/.test(st.cjv || ''))}${card('cjv', 'n', 'Qualquer uma de uma região', '', st.cjv === 'n')}${card('cjv', 't', 'Qualquer uma de um tipo', '', st.cjv === 't')}</div>`
        + (st.cjv === 'n' ? `<div class="ct-mods">${daMesa().concat(Ca.REGIOES.flatMap(r => r[1])).map(Ca.naipe).map(n => `<button type="button" class="ct-mod" data-wz="cjn" data-v="${e(n[0])}"${c.l.length > 3 ? ' disabled' : ''}>${Ca.html({ sb: 'qualquer', np: n[0] }, { px: 58 })}<b>${e(n[1])}</b></button>`).join('')}</div>`
          : st.cjv === 't' ? `<div class="ct-mods">${Ca.TIPOS.map(([k, n]) => `<button type="button" class="ct-mod" data-wz="cjt" data-v="${k}"${c.l.length > 3 ? ' disabled' : ''}>${Ca.html({ sb: 'qualquer', np: 'arcano', tp: k }, { px: 58 })}<b>${n}</b></button>`).join('')}</div>` : (l.length ? `<span class="wz-rot">As cartas da mesa</span><div class="ct-mods">${l.map(b => `<button type="button" class="ct-mod" data-wz="cjm" data-v="${e(b.id)}"${c.l.length > 3 ? ' disabled' : ''}>${Ca.html(b.ct, { px: 58 })}<b>${e(b.nome)}</b></button>`).join('')}</div>` : '<p class="hint">Ainda não há cartas na mesa. Crie as cartas primeiro, na aba Cartas.</p>'))
        + pergunta('A ordem importa?') + `<div class="wz-chips">${card('cjo', '', 'Não', 'em qualquer ordem', !c.o)}${card('cjo', '1', 'Sim', 'só nessa sequência', !!c.o)}</div>`
        + pergunta('O jogador sabe que ela existe?') + `<div class="wz-chips">${card('cjsg', '', 'Sabe', 'vê quais cartas faltam', !c.sg)}${card('cjsg', '1', 'É secreta', 'só descobre quando acender', !!c.sg)}</div>` + puxaHtml(c);
    }
    /* (lote 530) cada raridade pode trocar o nome e o desenho da carta */
    let rAberta = -1;
    const caraAte = i => Ca.naRaridade({ nome: st.nome, ct: st.ct, graus: st.graus.map(g => ({ nome: g.nome.trim(), ct: g.ct })) }, i + 1);
    function caraHtml(i) {
      const g = st.graus[i], v0 = caraAte(i - 1), v1 = caraAte(i), c = v1.ct, G = Ca.GRUPOS.includes(st.ctg) ? st.ctg : (Ca.simbolo(c.sb) || [])[2] || Ca.GRUPOS[0], ab = rAberta === i;
      return `<div class="ct-cara"><div class="ct-par">${Ca.html(v0.ct, { px: 64, g: i })}<i class="ct-seta" aria-hidden="true">▸</i>${Ca.html(c, { px: 64, g: i + 1 })}</div><div class="ct-cara-t"><label class="f"><span class="eyebrow">Muda de nome? (opcional)</span><input data-rnome="${i}" maxlength="80" value="${e(g.nome)}" placeholder="${e(v0.nome || 'O mesmo nome')}" autocomplete="off"></label>
        <div class="wz-linha"><button type="button" class="mini" data-rabre="${i}" aria-expanded="${ab}">${ab ? 'Fechar o desenho' : 'Trocar o desenho'}</button>${g.ct ? `<button type="button" class="mini danger" data-rvolta="${i}">Voltar ao desenho de antes</button>` : ''}</div></div></div>`
        + (ab ? `<div class="wz-sub"><div class="wz-linha"><label class="mini primary ct-up">Usar uma imagem minha<input type="file" accept="image/png,image/jpeg,image/webp" data-rimg="${i}" hidden></label></div>
          <div class="wz-chips ct-grs">${Ca.GRUPOS.map(x => card('ctg', x, x, '', x === G)).join('')}</div>
          <div class="ct-simbs"><div class="ct-grade">${Ca.SIMBOLOS.filter(s => s[2] === G).map(s => `<button type="button" class="ct-sb${!c.img && c.sb === s[0] ? ' on' : ''}" data-wz="rsb${i}" data-v="${s[0]}" aria-pressed="${!c.img && c.sb === s[0]}" title="${e(s[1])}" aria-label="${e(s[1])}">${Ca.html(null, { sb: s[0], px: 48 })}</button>`).join('')}</div></div>
          <b class="wz-rot">A região (a cor)</b>${regioesHtml('rnp' + i, Ca.naipe(c.np)[0])}</div>` : '');
    }
    function ligarCarta(corpo) {
      qa(corpo, '[data-regab]').forEach(b => { b.onclick = () => { regAberta = b.dataset.regab; pintar('[data-regn]'); }; });
      qa(corpo, '[data-regn]').forEach(i => { i.oninput = () => { regNome = i.value; }; }); qa(corpo, '[data-regc]').forEach(i => { i.oninput = () => { regCor = i.value; }; });
      qa(corpo, '[data-regok]').forEach(b => { b.onclick = () => { const k = Ca.regiaoNova(regNome, regCor), gr = b.dataset.regok; if (!k) { const i = q(corpo, '[data-regn]'); if (i) i.focus(); return; } if (gr === 'ctnp') st.ct.np = k; else { const y = st.graus[+gr[3]]; y.ct = Object.assign({}, y.ct, { np: k }); } regAberta = ''; regNome = ''; pintar(); }; });
      qa(corpo, '[data-rnome]').forEach(i => { i.oninput = () => { st.graus[+i.dataset.rnome].nome = i.value; }; });
      qa(corpo, '[data-rabre]').forEach(b => { b.onclick = () => { const i = +b.dataset.rabre; rAberta = rAberta === i ? -1 : i; pintar(`[data-rabre="${i}"]`); }; });
      qa(corpo, '[data-rvolta]').forEach(b => { b.onclick = () => { st.graus[+b.dataset.rvolta].ct = null; pintar(`[data-rabre="${b.dataset.rvolta}"]`); }; });
      qa(corpo, '[data-rimg]').forEach(im => { im.onchange = async () => {
        const a = im.files && im.files[0]; if (!a) return; if (!/^image\/(png|jpeg|webp)$/.test(a.type || '')) { aviso('Escolha uma imagem PNG, JPG ou WebP.'); return; }
        im.parentElement.firstChild.textContent = 'Enviando…'; const g = st.graus[+im.dataset.rimg]; try { g.ct = Object.assign({}, g.ct, { img: await FichasExtras.guardarImagem(a) }); } catch (er) { aviso((er && er.message) || 'Não deu para usar esta imagem.'); } pintar();
      }; });
      Ca.hidratar(corpo);
      qa(corpo, '[data-evn]').forEach(i => { i.oninput = () => { st.ct.ev[+i.dataset.evn].n = i.value; }; });      // (lote 566) a evolução
      { const im = q(corpo, '[data-evt1]'); if (im) im.onchange = async () => { const a = im.files && im.files[0]; if (!a) return; if (!/^image\/(png|jpeg|webp)$/.test(a.type || '')) { aviso('Escolha uma imagem PNG, JPG ou WebP.'); return; } im.parentElement.firstChild.textContent = 'Enviando…'; try { st.inv.imgs = [await FichasExtras.guardarImagem(a)].concat((st.inv.imgs || []).slice(1)); } catch (er) { aviso((er && er.message) || 'Não deu para usar esta imagem.'); } pintar(); }; }      // (lote 586)
      qa(corpo, '[data-evi]').forEach(im => { im.onchange = async () => { const a = im.files && im.files[0]; if (!a) return; if (!/^image\/(png|jpeg|webp)$/.test(a.type || '')) { aviso('Escolha uma imagem PNG, JPG ou WebP.'); return; } im.parentElement.firstChild.textContent = 'Enviando…'; const y = st.ct.ev[+im.dataset.evi]; try { y.img = await FichasExtras.guardarImagem(a); delete y.sb; } catch (er) { aviso((er && er.message) || 'Não deu para usar esta imagem.'); } pintar(); }; });
      const t = q(corpo, '[data-ctinvt]'); if (t) t.oninput = () => { st.ct.inv.txt = t.value; }; const ul = q(corpo, '[data-ctul]'); if (ul) ul.oninput = () => { st.ct.ul.txt = ul.value; }; const dz = q(corpo, '[data-ctdz]'); if (dz) dz.oninput = () => { st.ct.dz.txt = dz.value; }; qa(corpo, '[data-ehn]').forEach(i => { i.oninput = () => { st.ct.eq.hb[+i.dataset.ehn].n = i.value; }; }); qa(corpo, '[data-ehd]').forEach(i => { i.oninput = () => { st.ct.eq.hb[+i.dataset.ehd].d = i.value; }; }); const x = q(corpo, '[data-ctimgx]'); if (x) x.onclick = () => { delete st.ct.img; pintar(); };
      const im = q(corpo, '[data-ctimg]'); if (im) im.onchange = async () => {
        const a = im.files && im.files[0]; if (!a) return; if (!/^image\/(png|jpeg|webp)$/.test(a.type || '')) { aviso('Escolha uma imagem PNG, JPG ou WebP.'); return; }
        im.parentElement.firstChild.textContent = 'Enviando…'; try { st.ct.img = await FichasExtras.guardarImagem(a); } catch (er) { aviso((er && er.message) || 'Não deu para usar esta imagem.'); } pintar();
      };
      qa(corpo, '[data-ctmod]').forEach(b => b.onclick = () => { const mo = Ca.ARCANOS[+b.dataset.ctmod]; fechar(); editor(null, Hh.norm(Object.assign(JSON.parse(JSON.stringify(mo)), { vin: st.vin })), aoSalvar, naBib, Object.assign({}, o5, { carta: 1, nova: 1 })); });
    }
    function telaDe(k) {
      if (k === 'carta') return cartaHtml(); if (k === 'truques') return truquesHtml(); if (k === 'invertida') return invertidaHtml();
      if (k === 'combo') return comboHtml();
      if (k === 'nome') return (st.ct && !h0 ? `<div class="wz-modelos"><span class="wz-rot">Começar de um arcano pronto (opcional): ele preenche tudo, e você muda o que quiser.</span><div class="ct-mods">${Ca.ARCANOS.map((a, i) => `<button type="button" class="ct-mod" data-ctmod="${i}" title="${e(a.desc)}">${Ca.html(a.ct, { px: 58 })}<b>${e(a.nome)}</b></button>`).join('')}</div></div>` : !h0 && Hh.MODELOS && !st.cj ? `<div class="wz-modelos"><span class="wz-rot">Começar de um modelo (opcional):</span><div class="wz-chips">${Hh.MODELOS.map((mo, i) => `<button type="button" class="wz-card wz-mod" data-wzmod="${i}">${Hh.iconeSvg(mo.ic, corIc(mo), 16)}<b>${e(mo.nome)}</b></button>`).join('')}</div></div>` : '')
        + pergunta(st.ct ? 'Como a carta se chama?' : st.cj ? 'Como a combinação se chama?' : 'Como ela se chama?', 'O nome e, se quiser, uma frase do que ela faz. Dá para mudar depois.')
        + `<input class="wz-nome" data-wzt="nome" maxlength="80" value="${e(st.nome)}" placeholder="ex.: Lança de Gelo" autocomplete="off">
          <textarea class="wz-desc" rows="3" data-wzt="desc" maxlength="2000" placeholder="O que ela faz, com as suas palavras (opcional)">${e(st.desc)}</textarea>
          <div class="wz-auto"><button type="button" class="mini" data-wzauto title="Escreve a frase a partir do que você marcou nos passos (o efeito, onde pega, o custo…)">✎ Escrever sozinho</button><span class="hint">Monta o texto pelo que foi marcado; depois é só ajustar.</span></div>
          ${st.ct ? '<div hidden>' : ''}${pergunta('Ícone (opcional)')}<div class="wz-chips wz-ics">${card('ic', '', 'Nenhum', '', !st.ic)}${Object.keys(Hh.ICONES || {}).map(k2 => `<button type="button" class="wz-card wz-icc${st.ic === k2 ? ' on' : ''}" data-wz="ic" data-v="${k2}" aria-pressed="${st.ic === k2}" title="${e(Hh.ICONE_NOME[k2])}">${Hh.iconeSvg(k2, corIc(st), 22)}</button>`).join('')}</div>${st.ct ? '</div>' : ''}
          ${pergunta('Como ela funciona?')}
          <div class="wz-cards">${Hh.TIPOS.filter(t => t !== 'Inativo' || h0 || st.tipo === 'Inativo').map(t => card('tipo', t, t === 'Ativo' ? 'Ativa' : t === 'Reativo' ? 'Reativa' : t === 'Passivo' ? 'Passiva' : 'Inativa', TIPO_TXT[t], st.tipo === t)).join('')}</div>
          ${st.tipo === 'Reativo' && Hh.GATILHOS ? pergunta('Quando ela dispara?', 'Nas Cenas, na hora certa, aparece a pergunta "Usar a reação?" para o dono do token.') + `<div class="wz-chips">${card('gat', '', 'Só quando eu usar', '', !st.gat)}${Hh.GATILHOS.map(([g, n]) => card('gat', g, n, '', st.gat === g)).join('')}</div>` : ''}
          ${arvoresComNos().length ? '<div class="hb-copiar"><button type="button" class="mini" data-hcopiar>Copiar de uma árvore…</button> <span class="hint">Traz uma habilidade pronta de uma árvore antiga.</span><div data-hcopiar-box hidden></div></div>' : ''}`;
      if (k === 'dono') {
        const l = st.cat === 'especial' ? [] : vins[st.cat] || [];
        return pergunta('De quem é essa habilidade?')
          + `<div class="wz-cards">${Hh.CATS.filter(([c]) => c !== 'especial').map(([c, n]) => card('cat', c, n, CAT_TXT[c], st.cat === c, '')).join('')}</div>
          ${st.cat === 'especial' ? '' : pergunta(st.cat === 'raca' ? 'De qual raça?' : 'De qual classe?', l.length ? 'Ela aparece para dar na ficha de quem for dessa ' + (st.cat === 'raca' ? 'raça' : 'classe') + '.' : 'Ainda não há ' + (st.cat === 'raca' ? 'raças' : 'classes') + '. Dá para criar na Oficina (aba Raças e classes) e voltar aqui.')
            + `<div class="wz-chips">${card('vin', '', 'Nenhuma', '', !st.vin)}${l.concat(st.vin && !l.includes(st.vin) ? [st.vin] : []).map(n => card('vin', n, n, '', st.vin === n)).join('')}</div>`}` + (st.cat === 'classe' && Ca.ehCartomante(st.vin) && !ACAO ? pergunta('O que ela é?', 'A Cartomante luta com cartas.') + `<div class="wz-cards">${card('ctk', 'carta', 'Uma carta', 'Entra no baralho. O jogador puxa e joga.', !!st.ct)}${card('ctk', 'combo', 'Uma combinação', 'Acende quando certas cartas são jogadas.', !!st.cj)}${card('ctk', '', 'Habilidade comum', 'Sempre à mão, sem carta.', !st.ct && !st.cj)}</div>` : '');
      }
      if (k === 'faz') {
        const bloco = (x, html) => st.ef.has(x) ? `<div class="wz-sub" data-sub="${x}">${html}</div>` : '';
        const R = R_(), TDS = Hh.TDS || [];
        const natureza = pergunta('Que tipo de dano ela dá?', 'A cor ajuda a reconhecer a habilidade nas Cenas.')
          + `<div class="wz-chips wz-td">${card('td', '', 'Nenhum', '', !st.td)}${TDS.map(([x, n, c]) => card('td', x, n, '', st.td === x, 'td-cor" style="--hc:' + c)).join('')}`
          + `${card('proib', st.proib ? '0' : '1', 'Proibida', '', st.proib, 'td-cor" style="--hc:' + (Hh.COR_PROIBIDA || '#b48cf0'))}</div>`
          + (R && R.ELEM_INFO ? pergunta('Tem elemento?') + `<div class="wz-chips wz-els">${card('el', '', 'Nenhum', '', !st.el)}${(Hh.ELEMS || []).filter(k => R.ELEM_INFO[k]).map(k => `<button type="button" class="wz-card wz-elc${st.el === k ? ' on' : ''}" data-wz="el" data-v="${k}" aria-pressed="${st.el === k}">${elemSvg(k, 16)}<b>${e(R.ELEM_INFO[k].nome)}</b></button>`).join('')}</div>` : '');
        return natureza + pergunta('O que ela faz no mapa?', 'Clique em quantos quiser. Se ela só existe no texto, não clique em nada e siga.')
          + `<div class="wz-cards wz-ef">${EF.map(([x, n, t]) => card('ef', x, n, t, st.ef.has(x), 'ef-' + x)).join('')}</div>`
          + bloco('dano', `<span class="wz-rot">Quanto dano? (tier)</span>${tierBtns('d', st.d)}`)
          + bloco('cura', `<span class="wz-rot">Quanta cura? (tier)</span>${tierBtns('cu', st.cu)}`)
          // (lote 412) a sobrevida: quanto, em quem e quanto dura
          + bloco('sv', `<span class="wz-rot">Quanta sobrevida?</span><div class="wz-chips">${card('svk', 'n', 'Um número', 'ex.: 15 de sobrevida', st.sv.k !== 'p')}${card('svk', 'p', '% da Vida máxima', 'de quem recebe', st.sv.k === 'p')}</div>
              <div class="wz-linha">${passoNum('svv', st.sv.v || 10, 1, st.sv.k === 'p' ? 100 : 9999, st.sv.k === 'p' ? '% da Vida máxima' : 'de sobrevida')}</div>
              <span class="wz-rot">Em quem?</span><div class="wz-chips">${card('svem', 'si', 'Em quem usa', '', st.sv.em === 'si')}${card('svem', 'alvos', 'Nos alvos', '', st.sv.em === 'alvos')}${card('svem', 'ambos', 'Nos dois', '', st.sv.em === 'ambos')}</div>
              <span class="wz-rot">Quanto dura?</span><div class="wz-chips">${card('svdur', '0', 'Até acabar', 'some quando levar o dano', st.sv.dur === 0)}${card('svdur', '-1', 'Até o fim do combate', '', st.sv.dur < 0)}${card('svdur', 'r', 'Algumas rodadas', '', st.sv.dur > 0)}</div>
              ${st.sv.dur > 0 ? `<div class="wz-linha">${passoNum('svd', st.sv.dur, 1, 20, 'rodadas')}</div>` : ''}
              <p class="hint">Nas Cenas: se quem recebe já tiver sobrevida, o mestre escolhe na hora se soma ou se fica a maior. Para crescer com o grau, abra "Números" em cada grau.</p>`)
          + bloco('cond', `<span class="wz-rot">Quais condições? (clique para marcar)</span>
              <div class="wz-chips">${CONDS_COMUNS.map(k => card('cond', k, (Hh.CONDS.find(x => x[0] === k) || [])[1] || k, '', st.c.some(c => c[0] === k), BUFFS.includes(k) ? 'q-a' : 'q-i')).join('')}</div>
              <label class="f" style="max-width:280px"><span class="eyebrow">Outra…</span><select data-coutra><option value="">— escolha uma outra —</option>${opts(Hh.CONDS.filter(x => !CONDS_COMUNS.includes(x[0]) && !st.c.some(c => c[0] === x[0])), '')}</select></label>
              ${st.c.map((c, i) => `<div class="wz-cond" data-ci="${i}"><b>${e((Hh.CONDS.find(x => x[0] === c[0]) || [])[1] || c[0])}</b>${passoNum('ct' + i, c[1] == null ? 1 : c[1], 0, 20, 'turnos (0 = até tirar)')}${passoNum('cs' + i, c[5] || 1, 1, 99, 'quantos acúmulos')}
                <button type="button" class="mini danger" data-cx="${i}" aria-label="Tirar">×</button>
                <details class="wz-det"${c[2] || c[3] === 's' ? ' open' : ''}><summary>Mais detalhes (opcional): teste para escapar, em quem fica</summary><div class="wz-linha">
                  <label class="f"><span class="eyebrow">Teste para escapar</span><select data-ce="${i}">${opts(Hh.TESTES, c[2] || '')}</select></label>
                  <label class="f"><span class="eyebrow">Em quem fica</span><select data-cq="${i}">${opts([['a', 'em quem a habilidade pega'], ['s', 'em quem usa']], c[3] || 'a')}</select></label></div></details></div>`).join('')}`)
          + bloco('mover', `<span class="wz-rot">Mover como?</span><div class="wz-chips">${Hh.MOVER.filter(x => x[0]).map(([x, n]) => card('mvk', x, n, '', st.mv.k === x)).join('')}</div>${passoNum('mvd', st.mv.d, 1, 30, 'cédulas')}`)
          + bloco('zona', `<span class="wz-rot">Que zona fica no chão?</span><select data-zfx>${optsGrupos(Hh.ZONAS, st.z.fx)}</select>${passoNum('zt', st.z.t, 1, 20, 'turnos')}
              <div class="wz-linha">${passoNum('zr', st.z.r || 0, 0, 10, 'raio da zona (quadrados)', 'igual à área')}</div>
              <p class="hint">Sem número, a zona fica do tamanho da área do "Onde pega" (ou de 1 quadrado, numa skill de Alvo ou de Si mesmo).</p>
              ${/^a[A-Z]/.test(st.z.fx) ? '<p class="hint">Esta é uma aura: ela não fica no chão, vai junto com o personagem. Com "Em você", em quem usa; com "Um alvo", no alvo.</p>' : `<span class="wz-rot">A forma da zona</span><div class="wz-chips">${card('zf', '', 'Igual à área', '', !st.z.f)}${Hh.FORMAS.filter(f => f[0] && f[0] !== 'cone' && f[0] !== 'line').map(([k2, n]) => card('zf', k2, n, '', st.z.f === k2)).join('')}</div>`}
              <span class="wz-rot">A cor</span>${coresHtml('zcor', st.z, 'A de sempre')}${reguaHtml('sat', 'Saturação', st.z.sat, 0, 200, 'Cinza', 'Viva')}${reguaHtml('bri', 'Brilho', st.z.bri, 40, 160, 'Escuro', 'Claro')}
              <span class="wz-rot">Na vez de quem lançou, a zona…</span>
              <div class="wz-chips">${card('zck', '', 'Fica igual', '', !(st.z.cr && st.z.cr.k))}${card('zck', 'cresce', 'Cresce', '+ a cada vez, até o máximo', !!st.z.cr && st.z.cr.k === 'cresce')}${card('zck', 'diminui', 'Diminui', '− a cada vez; no 0, some', !!st.z.cr && st.z.cr.k === 'diminui')}${card('zck', 'pulsa', 'Pulsa', 'Cresce e volta, ida e volta', !!st.z.cr && st.z.cr.k === 'pulsa')}</div>
              ${st.z.cr && st.z.cr.k ? `<div class="wz-linha">${passoNum('zd', st.z.cr.d || 1, 1, 5, 'quanto por vez')}${passoNum('za', st.z.cr.ate || 0, 0, 20, st.z.cr.k === 'diminui' ? 'até (o mínimo; 0 = some)' : 'até (o máximo)')}</div>` : ''}`)
          + bloco('arr', arrHtml())
          + bloco('ge', geHtml())
          + bloco('arm', armHtml())
          + bloco('inv', `<span class="wz-rot">Invocar o quê?</span><div class="wz-chips">${ACAO ? '' : card('invk', 'tok', 'Um bicho ou ser', '', !st.inv.clone)}${card('invk', 'clone', 'Cópias de quem usa', '', !!st.inv.clone)}</div>
              ${st.inv.clone ? '' : `<div class="hb-l"><label class="f"><span class="eyebrow">Nome</span><input data-wzt="invnome" maxlength="40" value="${e(st.inv.nome || '')}" placeholder="ex.: Lobo de Sombra"></label>
                <label class="f" style="max-width:80px"><span class="eyebrow">Cor</span><input type="color" data-wzt="invcor" value="${e(st.inv.cor || '#8a6fd1')}"></label></div>
                <div class="wz-imgs"><span class="wz-rot">Imagens dos bonecos <span class="hint">(o 1º que sai usa a 1ª, o 2º a 2ª… Sem imagem, usa a cor.)</span></span>
                  <div class="wz-imgs-l">${(st.inv.imgs || []).map((u, i) => `<span class="wz-img"><img src="${e(u)}" alt="Boneco ${i + 1}"><b>${i + 1}</b><button type="button" class="mini danger" data-wzimgx="${i}" title="Tirar esta imagem" aria-label="Tirar a imagem ${i + 1}">×</button></span>`).join('')}
                    ${(st.inv.imgs || []).length < 9 ? `<label class="mini wz-img-mais" title="PNG, JPG ou WebP">+ Imagem<input type="file" accept="image/png,image/jpeg,image/webp" data-wzimg hidden multiple></label>` : ''}</div></div>`}
              <div class="wz-linha">${passoNum('invn', st.inv.n || 1, 1, 9, 'quantos')}${st.inv.sf ? '' : passoNum('invt', st.inv.t || 3, 1, 20, 'rodadas em campo')}</div>
              ${st.inv.clone ? '' : `<span class="wz-rot">Quanto tempo ela fica?</span><div class="wz-chips">${card('invsf', '', 'Algumas rodadas', 'você diz quantas', !st.inv.sf)}${card('invsf', '1', 'Até cair', 'só sai quando a Vida acaba', !!st.inv.sf)}</div>`}
              ${st.inv.clone ? '' : '<p class="hint">As próximas duas telas são só dela: os atributos e as habilidades.</p>'}`)
          + bloco('tf', `<span class="wz-rot">A forma</span>
              <div class="wz-linha">${passoNum('tft', st.tf.t, 0, 20, 'turnos (0 = até tirar)')}${passoNum('tfvida', st.tf.vida || 0, 0, 9999, 'Vida da forma (0 = nenhuma)')}</div>
              <span class="wz-rot">O tamanho da forma</span><div class="wz-chips">${[[0, 'Não muda', 'fica do tamanho de sempre'], [0.5, '½', 'menor (cobra, rato, pássaro)'], [1, '1', 'um quadrado'], [2, '2', 'grande'], [3, '3', 'enorme'], [4, '4', 'gigante']].map(([v, n, t]) => card('tftam', String(v), n, t, (st.tf.tam == null ? 1 : st.tf.tam) === v)).join('')}</div>
              <p class="hint">A imagem da forma: quem joga põe na ficha, na aba das habilidades. Nas Cenas, o token troca de imagem e de tamanho; com Vida da forma, ganha essa barra e volta ao normal quando ela acaba.</p>`)
          + bloco('esp', (() => {      // (lote 322) o efeito especial: um card para cada, com o desenho e o que faz
            const ESP = Hh.ESPECIAIS || [], grupos = [...new Set(ESP.map(x => x[2]))], ex = st.ex;
            const semTurno = Hh.SEM_TURNOS ? Hh.SEM_TURNOS.has(ex.k) : ['rebobinar', 'eco', 'premonicao', 'piscar', 'espelho'].includes(ex.k);
            return `<div class="wz-linha" style="align-items:center"><span class="wz-rot">Qual efeito?</span><button type="button" class="wz-card wz-guia-abre" data-wz="guia" data-v="${st.guia ? 0 : 1}" style="margin-left:auto">${st.guia ? 'Fechar o guia' : '❔ Como funciona?'}</button></div>` + (st.guia ? guiaEsp(ESP, ex.k) : '') + grupos.map(gp => `<div class="wz-exg"><span class="eyebrow">${e(gp)}</span><div class="wz-cards wz-ex">${ESP.filter(x => x[2] === gp).map(([k, n, , t]) => card('exk', k, n, t, ex.k === k, 'ex-' + k)).join('')}</div></div>`).join('')
              + (semTurno ? '' : `<div class="wz-linha">${passoNum('ext', ex.t || 2, 1, 20, ex.k === 'portal' ? 'turnos aberto' : 'turnos')}</div>`)
              + (ex.k === 'portal' ? `<span class="wz-rot">Quem passa pelo portal?</span><div class="wz-chips">${card('exq', 'todos', 'Qualquer token', '', ex.q !== 'aliados')}${card('exq', 'aliados', 'Só os aliados de quem abriu', '', ex.q === 'aliados')}</div>
                  <div class="wz-chips">${card('extr', ex.tr ? '0' : '1', 'Tiros e magias também passam', 'um tiro que entra num círculo sai pelo outro', !!ex.tr)}</div>
                  <p class="hint">Nas Cenas: quem usa clica onde fica a entrada e depois onde fica a saída. Para mudar quem passa num grau, abra "Mudar onde pega" no grau.</p>` : '')
              + (ex.k === 'polimorfo' ? `<label class="f" style="max-width:260px"><span class="eyebrow">Vira que bicho?</span><input data-wzt="exnome" maxlength="30" value="${e(ex.nome || 'Sapo')}" placeholder="ex.: Sapo, Galinha, Rato"></label>` : '')
              + (ex.k === 'sussurros' ? `<label class="f"><span class="eyebrow">Uma frase sua (opcional; sem ela, o site sorteia)</span><input data-wzt="extxt" maxlength="120" value="${e(ex.txt || '')}" placeholder="ex.: ele sabe o que você fez"></label>` : '')
              + (ex.k === 'ventriloquo' ? `<label class="f"><span class="eyebrow">O que o balão diz? (opcional; sem ela, o mestre escreve na hora)</span><input data-wzt="extxt" maxlength="120" value="${e(ex.txt || '')}" placeholder="ex.: Eu me rendo!"></label>` : '')
              + (ex.k === 'muralha' ? `<p class="hint">Nas Cenas: quem usa clica no começo e no fim da muralha. Ela some quando os turnos acabam.</p>` : '')
              + (['loucura', 'fenda', 'buraco', 'ancora', 'bolha', 'ampulheta', 'pararTiros', 'silencio', 'espinhos', 'nevoa', 'mato', 'chuva', 'escuridao'].includes(ex.k) ? `<p class="hint">A zona usa o tamanho da área (em "Onde pega", escolha Círculo e o tamanho). Sem área, fica com 2 de raio.</p>` : '')
              + (ex.k === 'eco' ? `<p class="hint">Na rodada seguinte, na vez de quem usou, a habilidade acontece de novo no mesmo lugar, com os mesmos números.</p>` : '')
              + (ex.k === 'premonicao' ? `<p class="hint">O site rola o próximo dado do alvo agora e mostra ao jogador: no próximo confronto ou teste, o dado sai assim.</p>` : '');
          })());
      }
      // (lote 506) as duas telas da invocação
      if (k === 'inva') return cabInv('os números dela') + pergunta('Quanta vida e que tamanho?') + `<div class="wz-linha">${passoNum('invvida', st.inv.vida || 10, 1, 9999, 'vida')}<span class="wz-inv-tam"><span class="wz-rot">Tamanho</span><span class="wz-chips">${[[0.25, '¼', 'um quarto de quadrado'], [0.5, '½', 'meio quadrado'], [1, '1', 'um quadrado'], [2, '2', ''], [3, '3', ''], [4, '4', '']].map(([v, n, t]) => card('invtam', String(v), n, t, (st.inv.tam || 1) === v)).join('')}</span></span>${passoNum('invdn', st.inv.dn || 0, 0, 5, 'dano (tier; 0 = não ataca)')}</div>`
        + pergunta('Que atributos ela tem?', 'Sem atributos, o mestre rola à mão.') + invAtrHtml()
        + `<details class="wz-det"${st.inv.ch || (st.inv.res && st.inv.res !== 'sangue') ? ' open' : ''}><summary>Aparência (opcional): como ela chega e o tipo de sangramento</summary><div class="wz-res"><span class="wz-rot">Como ela aparece?</span><div class="wz-chips">${Hh.CHEGADAS.filter(q => !/^p:/.test(q[0])).map(([v, n, t]) => card('invch', v, n, t, (st.inv.ch || '') === v)).join('')}</div>
                  <details class="wz-kit"${/^p:/.test(st.inv.ch || '') ? ' open' : ''}><summary><b>Por uma fenda${/^p:/.test(st.inv.ch || '') ? ': ' + e((Hh.CHEGADAS.find(q => q[0] === st.inv.ch) || ['', ''])[1]) : ''}</b> <span class="hint">(26 lugares; a fenda abre, ela sai e se fecha sozinha. O mestre pode trocar na hora)</span></summary><div class="wz-chips">${Hh.CHEGADAS.filter(q => /^p:/.test(q[0])).map(([v, n, t]) => card('invch', v, n, t, st.inv.ch === v)).join('')}</div></details></div>
                <div class="wz-res"><span class="wz-rot">Tipo de sangramento</span><div class="wz-chips">${TC.ferimentos.LISTA.map(([v, n, t]) => card('invres', v, n, t, (st.inv.res || 'sangue') === v)).join('')}</div></div></details>
          <p class="hint">Para ela crescer com o uso, abra “Números” em cada grau, no passo Graus.</p>`;
      if (k === 'invh') return cabInv('o que ela sabe fazer') + pergunta('Como ela ataca?', 'Até 4 ataques.') + invAtkHtml()
        + pergunta('Que habilidades ela tem?', 'Nas Cenas: selecione a invocação e aperte A. As habilidades dela não gastam barra.') + acoesHtml()
        + `<details class="wz-kit"${st.inv.kit && (st.inv.kit.tab || []).length ? ' open' : ''}><summary><b>Carrega uma tabela</b> <span class="hint">(poções, cartas, frascos… o token mostra o que ele tem e o que já usou)</span></summary>
                  <div class="wz-kit-c"><label class="f"><span class="eyebrow">Nome</span><input type="text" data-wzt="kitn" maxlength="30" placeholder="Poções" value="${e((st.inv.kit && st.inv.kit.n) || '')}"></label>
                    <label class="f"><span class="eyebrow">Os itens, um por linha (até 12; o número da linha é o do dado)</span><textarea data-wzt="kittab" rows="5" placeholder="Veneno&#10;Cura&#10;Loucura">${e(((st.inv.kit && st.inv.kit.tab) || []).join('\n'))}</textarea></label>
                    <div class="row" style="gap:12px"><label class="f" style="max-width:150px"><span class="eyebrow">Ao preparar, rola</span><input type="number" min="0" max="6" data-wzt="kitr" value="${(st.inv.kit && st.inv.kit.r) || 0}"></label>
                    <label class="f" style="max-width:150px"><span class="eyebrow">E escolhe</span><input type="number" min="0" max="6" data-wzt="kite" value="${(st.inv.kit && st.inv.kit.e) || 0}"></label></div></div></details>`;
      if (k === 'onde' && st.ef.has('ge')) { const G = Hh.golpeDe(st.ge) || []; return (G[4] === 'si' ? pergunta('Ela sai de quem usa.', 'Não precisa de alvo. Pode seguir.') : pergunta('Até onde ela alcança?', G[4] === 'alvo' ? 'Nas Cenas, a pessoa clica no alvo.' : 'Nas Cenas, a pessoa clica no lugar.') + `<div class="wz-linha">${passoNum('al', st.al, 1, 30, 'até quantos quadrados')}</div>`) + `<details class="wz-det"${st.cor ? ' open' : ''}><summary>A cor do golpe</summary><div class="wz-anims">${coresHtml('ancor', { cor: st.cor }, 'A do elemento')}</div></details>` + formaHtml(); }      // (lote 461)
      if (k === 'onde') return (st.ef.has('arr') ? pergunta('Até onde ele joga?') : st.ef.has('arm') ? pergunta('Onde dá para pôr a armadilha?', 'E, mais abaixo, quem ela pega quando dispara: só quem pisou, ou uma área em volta.') : pergunta('Onde ela pega?'))
        + (st.ef.has('arm') || st.ef.has('arr') ? '' : `<div class="wz-cards">${Hh.MIRAS.map(([x, n]) => card('mira', x, n, MIRA_TXT[x], st.m === x)).join('')}</div>`)
        + (st.m === 'alvo' || st.m === 'ponto' ? `<div class="wz-linha">${passoNum('al', st.al, 1, 30, 'até quantos hexágonos')}</div>` : '')
        // (lote 461) o que ela pode mirar: gente, o cenário, ou os dois
        + (st.m === 'alvo' && !st.ef.has('arm') && !st.ef.has('arr') ? pergunta('O que ela pode acertar?') + `<div class="wz-chips">${card('tg', '', 'Só personagens', '', !st.tg)}${card('tg', 'c', 'Só o cenário', 'árvore, pilar, pedra, objeto, parede, casa', st.tg === 'c')}${card('tg', 'd', 'Os dois', 'quem usa escolhe no clique', st.tg === 'd')}${card('tg', 'l', 'Qualquer ponto', 'mira livre: gente, coisa ou o chão', st.tg === 'l')}</div>` + (st.tg ? `<span class="wz-rot">O que faz no cenário?</span><div class="wz-chips">${card('tc', '', 'Quebra', 'a árvore cai, a parede abre', !st.tc)}${card('tc', 'm', 'Só deixa a marca', 'queima, congela, racha…', st.tc === 'm')}</div>` : '') : '')
        + (st.m !== 'volta' && !st.ef.has('arr') ? pergunta('Pega uma área?') + `<div class="wz-chips">${Hh.FORMAS.map(([x, n]) => card('forma', x, x ? n : 'Não, só um', '', st.f === x)).join('')}</div>` : '')
        + (temArea() ? `<div class="wz-linha">${passoNum('r', st.r, 1, 10, 'tamanho da área')}${passoNum('mx', st.mx, 0, 20, 'até quantos alvos', 'todos')}</div>`
          + pergunta('Quem a área pega?') + `<div class="wz-chips">${Hh.QUEM.map(([x, n]) => card('quem', x, n, '', st.q === x, 'q-' + x)).join('')}</div>` : '')
        + cadHtml() + animHtml() + toqueHtml() + formaHtml();
      if (k === 'custo') return (st.ct || st.cj ? `<p class="wz-ajuda">${st.ct ? 'Sem custo, a carta só gasta uma jogada do turno.' : 'Sem custo, ela só gasta as cartas que a acenderam.'} Se for forte, cobre Mana.</p>` : window.TC.musica && (/bardo|m[úu]sic/i.test(st.vin) || st.nt.length || notasAbertas) ? pergunta('Que notas ela pede?', 'Clique nas notas, na ordem. Nas Cenas, ela só sai quando a partitura for igual. Sem notas, não é uma música.') + '<div data-wznt></div>' : window.TC.musica ? '<button type="button" class="mini" data-wzntabre>+ É uma música (pede notas)</button>' : '')
        + (!st.ct && !st.cj && window.TC.vento && (/kar[eê].{0,2}m[aã]/i.test(st.vin) || st.kv) ? pergunta('Que forma do caminho ela pede?', 'Nas Cenas, a Karê’mã desenha o caminho. Quando a forma bate, esta habilidade pode sair no lugar do golpe simples. Quem ela acerta vem do desenho.') + `<div class="wz-chips">${card('kv', '', 'Nenhuma', 'Funciona como as outras', !st.kv)}${window.TC.vento.FORMAS.map(f => card('kv', f[0], f[1], '', st.kv === f[0])).join('')}</div>` : '')
        + pergunta('Quanto ela custa para usar?', 'Escolha a barra que ela gasta. Se for de graça, clique em “Sem custo”.')
        + `<div class="wz-chips">${card('cb', '', 'Sem custo', '', !(st.custo && st.custo.b))}${barras.map(b => card('cb', b, b, '', !!st.custo && st.custo.b === b)).join('')}</div>
          <label class="f" style="max-width:260px;margin-top:8px"><span class="eyebrow">Outra barra (escreva)</span><input data-wzt="cbx" maxlength="40" value="${st.custo && st.custo.b && !barras.includes(st.custo.b) ? e(st.custo.b) : ''}" placeholder="ex.: Chi" autocomplete="off"></label>`
        + (st.custo && st.custo.b ? `<div class="wz-chips" style="margin-top:10px">${card('cfx', 'fixo', 'Fixo', 'Sempre o mesmo número', !(st.custo.ate > 0))}${card('cfx', 'faixa', 'Faixa (de … a …)', 'O mestre escolhe quanto, na hora do pedido', st.custo.ate > 0)}</div>`
          // (lote 329) em valor ou em %, e o % de quê
          + `<div class="wz-chips" style="margin-top:8px">${card('cun', 'v', 'Valor', 'Um número de pontos', !st.custo.p)}${card('cun', 'p', 'Porcentagem (%)', 'Uma parte da barra', !!st.custo.p)}</div>`
          + (st.custo.p ? `<div class="wz-chips" style="margin-top:6px">${card('cpb', 'max', '% do máximo', 'Sempre o mesmo: 10% de 80 = 8', st.custo.pb !== 'atual')}${card('cpb', 'atual', '% do que tem agora', 'Fica mais barato com a barra baixa', st.custo.pb === 'atual')}</div>` : '')
          + `<div class="wz-linha">${(() => { const u = st.custo.p ? '%' : '', hi = st.custo.p ? 100 : 999; return st.custo.ate > 0 ? passoNum('cv', st.custo.v, 0, hi, 'de (o mínimo)' + (u ? ' em %' : '')) + passoNum('cva', st.custo.ate, 1, hi, 'até (o máximo)' + (u ? ' em %' : '')) : passoNum('cv', st.custo.v, 0, hi, st.custo.p ? 'quantos %' : 'quanto gasta'); })()}</div>`
          // (lote 329) com qual barra paga: só esta, uma OU outra (quem usa escolhe na hora), ou as duas juntas
          + pergunta('Paga com mais de uma barra?', 'Ex.: Mana OU Vida (quem usa escolhe na hora), ou Mana E Vida (gasta as duas). Cada barra tem o seu número.')
          + `<div class="wz-chips">${card('ck', 'um', 'Só com essa', '', !st.custo.k)}${card('ck', 'ou', 'Uma OU outra', 'Quem usa escolhe na hora', st.custo.k === 'ou')}${card('ck', 'e', 'Todas juntas', 'Gasta de cada uma', st.custo.k === 'e')}</div>`
          + (st.custo.k ? (st.custo.mais || []).map((m, i) => `<div class="wz-cmais"><span class="wz-rot">${st.custo.k === 'ou' ? 'ou' : 'e'}</span>
              <select data-cmb="${i}" aria-label="A outra barra">${barras.filter(b => b !== st.custo.b).concat(barras.includes(m.b) || m.b === st.custo.b ? [] : [m.b]).map(b => `<option${b === m.b ? ' selected' : ''}>${e(b)}</option>`).join('')}</select>
              <span class="wz-chips">${card('cmf' + i, 'fixo', 'Fixo', '', !(m.ate > 0))}${card('cmf' + i, 'faixa', 'Faixa', '', m.ate > 0)}</span>
              ${m.ate > 0 ? passoNum('cm' + i, m.v, 0, m.p ? 100 : 999, 'de') + passoNum('cn' + i, m.ate, 1, m.p ? 100 : 999, 'até') : passoNum('cm' + i, m.v, 0, m.p ? 100 : 999, m.p ? 'quantos %' : 'quanto')}
              <span class="wz-chips">${card('cmu' + i, 'v', 'Valor', '', !m.p)}${card('cmu' + i, 'p', '%', '', !!m.p)}${m.p ? card('cmp' + i, 'max', 'do máximo', '', m.pb !== 'atual') + card('cmp' + i, 'atual', 'do que tem', '', m.pb === 'atual') : ''}</span>
              <button type="button" class="mini" data-wz="cmx" data-v="${i}" title="Tirar esta barra">✕</button></div>`).join('')
              + ((st.custo.mais || []).length < 2 ? `<div class="wz-chips" style="margin-top:6px">${card('cma', '1', '+ Mais uma barra', '', false)}</div>` : '')
              + `<p class="hint">${e(H().custoTxt(H().normCusto(st.custo)) || '')}${st.custo.k === 'ou' ? ' — quem usa escolhe na hora.' : '.'}${st.custo.ate > 0 || (st.custo.mais || []).some(m => m.ate > 0) ? ' Na faixa, o mestre escolhe quanto, barra por barra.' : ''}</p>` : '')
          // (lote 241) o encantamento que se mantém: as condições dela não acabam sozinhas; a cada turno, quem lançou paga para manter
          + pergunta('Ela se mantém?', 'Um encantamento (como a Estática das Sombras) fica ativo enquanto quem lançou pagar, a cada turno, o custo de manter. As condições dela não acabam sozinhas.')
          + `<div class="wz-chips">${card('man', '0', 'Não, acaba sozinha', '', !(st.man > 0))}${card('man', '1', 'Sim, se mantém', '', st.man > 0)}</div>`
          + (st.man > 0 ? `<div class="wz-linha">${passoNum('mn', st.man, 1, 5, 'por turno, para manter')}</div>` : '') : '')
          + balanca()
          // (lote 243) a recarga: o limite de usos
          + pergunta('Tem limite de usos?', 'Nas Cenas, depois do limite, o botão dela fica travado e mostra quanto falta.')
          + `<div class="wz-chips">${card('rec', '', 'Sem limite', '', !st.rec)}${(Hh.RECARGAS || []).map(([r, n]) => card('rec', r, n, '', !!st.rec && st.rec.k === r)).join('')}</div>`
          + (st.rec ? `<div class="wz-linha">${passoNum('recn', st.rec.n, 1, 20, st.rec.k === 'turnos' ? 'turnos de espera' : 'vezes')}</div>`
            + (st.rec.k === 'descanso' ? `<div class="wz-chips">${card('recd', 'curto', 'Volta no descanso curto', '', st.rec.d === 'curto')}${card('recd', 'longo', 'Volta no descanso longo', '', st.rec.d !== 'curto')}</div>` : '') : '')
          + (st.ct ? '' : `<details class="wz-det" data-sedet${st.se.length || seGr ? ' open' : ''}><summary>Fica melhor se… (opcional)</summary><p class="hint">Ex.: se o alvo estiver com pouca Vida, ela fica mais forte. O site confere sozinho.</p>${seHtml()}</details>`)
          + regrasExtras();
      if (k === 'graus') {
        const GR = st.ct ? Ca.RAR : Hh.GRAUS;      // (lote 526) a carta sobe de raridade
        let html = pergunta(st.ct ? 'Como a carta fica mais rara?' : 'Como ela evolui?', st.ct ? 'Cada vez que o jogador joga a carta, ela ganha 1 ponto. Com pontos suficientes, sobe de raridade e melhora. Você também pode dar pontos na ficha, por um feito.' : 'Cada uso nas Cenas soma 1 ponto. Com pontos suficientes, ela sobe de grau. Preencha um grau por vez: quando terminar, clique no próximo. A ordem: Básico → Avançado → Supremo → Absoluto, e o Overdrive.')
          + `<div class="wz-grau feito"><span class="hb-grau g0">${GR[0]}</span> <span class="hint">é ${st.ct ? 'a carta' : 'a habilidade'} como você montou nos passos anteriores.</span></div>`;
        for (let i = 0; i < Hh.NG; i++) {
          const g = st.graus[i];
          if (i < gAbertos) html += `<div class="wz-grau aberto" data-gi="${i}"><div class="wz-grau-hd"><span class="hb-grau g${i + 1}">${GR[i + 1]}</span>${passoNum('gp' + i, g.pts, 1, 100000, 'com quantos usos')}${i === gAbertos - 1 && !odAberto ? `<button type="button" class="mini" data-gfecha="${i}" title="Fecha este grau (o que foi escrito nele some)">Fechar</button>` : ''}</div>
              <input data-gtxt="${i}" maxlength="400" value="${e(g.txt)}" placeholder="O que melhora neste grau? (ex.: a lança atravessa dois inimigos)">
              ${st.ct ? caraHtml(i) : ''}${maisHtmlWz(g.mais, 'g' + i)}${natureza('gs' + i, 'no ' + GR[i + 1])}${condsDoPasso('gs' + i)}</div>`;
          else if (i === gAbertos) html += `<button type="button" class="wz-abrir" data-gabre="${i}">+ ${st.ct ? 'Criar a versão' : 'Liberar o grau'} <b>${GR[i + 1]}</b></button>`;
          else html += `<div class="wz-grau trancado"><span class="hb-grau">${GR[i + 1]}</span> <span class="hint">🔒 abre depois do ${GR[i]}</span></div>`;
        }
        if (gAbertos >= Hh.NG) html += odAberto
          ? `<div class="wz-grau aberto od"><div class="wz-grau-hd"><span class="hb-grau g4">Overdrive</span><span class="hint">abre no Absoluto: a barra enche com o uso (e o mestre ou o dono pode encher à mão)</span><button type="button" class="mini" data-odfecha title="Sem Overdrive">Fechar</button></div>
              <input data-wzt="odtxt" maxlength="400" value="${e(st.od.txt)}" placeholder="O que o Overdrive faz? (ex.: a lança vira uma chuva de gelo)">
              <div class="wz-linha">${passoNum('odmax', st.od.max, 1, 100, 'tamanho da barra')}${passoNum('oduso', st.od.uso, 0, 100, 'enche por uso')}</div>
              <div class="wz-linha">${passoNum('odcurto', st.od.curto, 0, 100, 'descanso curto')}${passoNum('odlongo', st.od.longo, 0, 100, 'descanso longo')}</div>
              ${maisHtmlWz(st.od.mais, 'o')}${natureza('od', 'no Overdrive')}${condsDoPasso('od')}</div>`
          : `<button type="button" class="wz-abrir od" data-odabre>+ Liberar o <b>Overdrive</b></button>`;
        return html;
      }
      // pronto (lote 230: os graus, o Overdrive e os avisos do que parece errado)
      const x = Hh.norm(ler());
      const avisos = [], sp = x.sp || {}, area = sp.m === 'volta' || !!sp.f;
      if (sp.arm && !sp.d && !sp.cu && !(sp.c || []).length && !sp.z && !sp.mv && !sp.ex) avisos.push('A armadilha ainda não faz nada ao disparar. Em “O que faz”, marque Dano, Condição ou outro efeito.');
      if (sp.d && sp.m === 'si' && !area) avisos.push('Ela dá dano em quem usa. Se era para acertar outro, mude em “Onde pega”.');
      if (sp.d && area && sp.q === 'a') avisos.push('A área dá dano nos aliados. Se era nos inimigos, mude em “Onde pega”.');
      if (sp.cu && area && sp.q === 'i' && !sp.d) avisos.push('A área cura os inimigos. Se era nos aliados, mude em “Onde pega”.');
      if (st.ef.has('cond') && !(sp.c || []).length) avisos.push('“Condição” está marcada, mas nenhuma condição foi escolhida.');
      if (area && !st.ef.size) avisos.push('Ela pega uma área, mas não faz nada no mapa (nenhum efeito marcado em “O que faz”).');
      if (x.custo && !x.custo.v) avisos.push('O custo está em 0 de ' + x.custo.b + '. Se for de graça, escolha “Sem custo”.');
      if (odAberto && !x.od) avisos.push('O Overdrive foi aberto, mas está vazio: escreva o que ele faz, ou ele não entra.');
      const grausTxt = (x.graus || []).map((g, i) => i < gAbertos && (g.txt || g.mais) ? `<li><span class="hb-grau g${i + 1}">${Hh.GRAUS[i + 1]}</span> com ${g.pts} usos${g.txt ? ': ' + e(g.txt) : ''}${Hh.resumo(x, i + 1) !== Hh.resumo(x, i) ? ` <span class="hint">(${e(Hh.resumo(x, i + 1))})</span>` : ''}</li>` : '').join('');
      const odTxt = x.od ? `<li><span class="hb-grau g4">Overdrive</span> ${e(x.od.txt || '')} <span class="hint">(${e(Hh.resumo(x, Hh.NG, true))})</span></li>` : '';
      const extra = (grausTxt || odTxt ? `<ul class="wz-gl">${grausTxt}${odTxt}</ul>` : '<p class="hint">Sem graus escritos: ela sobe de grau com o uso, sem melhorar.</p>')
        + (avisos.length ? `<div class="wz-avisos"><b>Confira antes de criar:</b><ul>${avisos.map(a => '<li>' + e(a) + '</li>').join('')}</ul></div>` : '');
      return pergunta(x.nome ? 'Tudo certo com “' + e(x.nome) + '”?' : 'Falta o nome', x.nome ? 'Confira o cartão. Para mudar algo, clique no passo lá em cima.' : 'Volte ao passo 1 e escreva o nome.')
        + `<div class="wz-final">${pc ? cartao(pc, Object.assign({}, x, { id: '__previa' }), false, false) : `<div class="hb-card"><div class="hb-topo"><b>${e(x.nome || 'Sem nome')}</b> ${chips(x)}</div>${Hh.resumo(x, 0) ? `<div class="hb-rs">${e(Hh.resumo(x, 0))}</div>` : ''}${x.desc ? `<p class="hb-d">${e(x.desc)}</p>` : ''}</div>`}${extra}</div>`;
    }

    const { m, fechar, guardar } = ex.janela((ACAO ? 'Ação da invocação — ' : '') + (h0 ? 'Editar: ' + (h.nome || 'habilidade') : ACAO ? 'nova armadilha ou habilidade' : 'Nova habilidade'), `
      <div class="wz">
        <ol class="wz-passos" role="tablist" aria-label="Os passos"></ol>
        <div class="wz-meio"><nav class="wz-lista" data-wzl hidden aria-label="Tudo dela"></nav><div class="wz-corpo" data-wzcorpo></div>
          <aside class="wz-lado" aria-label="Como ela está ficando"><span class="eyebrow">Como está ficando</span><div data-wzprev></div><div data-hex></div>
            <div class="wz-leg"><i class="eu"></i>quem usa <i class="ini"></i>inimigos <i class="ali"></i>aliados <i class="tod"></i>todos</div></aside></div>
        <p class="hint itjerro" data-herro hidden></p>
        <div class="modalacts wz-pe"><button type="button" data-wzvolta>← Voltar</button><span style="margin-left:auto;display:flex;gap:8px">
          ${h0 ? '<button type="button" data-hok2>Salvar já</button>' : ''}<button type="button" class="primary" data-wzvai>Próximo →</button></span></div>
      </div>`, 860);
    telaToda(m);      // (lote 525)
    const v = s => q(m, s), bModo = document.createElement('button'); bModo.type = 'button'; bModo.className = 'mini'; bModo.dataset.wzmodo = '1'; bModo.style.marginLeft = 'auto'; { const y = q(m, '[data-cheia]') || q(m, '[data-jx]'); if (y) { y.style.marginLeft = '0'; y.before(bModo); } }

    function pintarLado() {
      const x = Hh.norm(ler()); if (emLista) pintarLista();
      v('[data-wzprev]').innerHTML = (st.ct ? `<div class="ct-prev">${Ca.html(st.ct, { px: 120 })}</div>` : st.cj && st.cj.l.length ? `<div class="ct-prev">${st.cj.l.map(y => Ca.html(y, { px: 56 })).join('')}</div>` : '') + `<div class="wz-mini"><b>${e(x.nome || 'Sem nome')}</b><div>${chips(x)}</div><div class="hb-rs">${e(Hh.resumo(x, 0) || 'só o texto, nada no mapa')}</div></div>`;
      Ca.hidratar(v('[data-wzprev]'));
      const ods = odAberto && Object.keys(st.od.sp).length ? Hh.efetiva(x, 4, true).sp : null;
      v('[data-hex]').innerHTML = hexSvg(x.sp, corDe(x.sp)) + (ods ? `<span class="eyebrow" style="display:block;margin-top:6px">No Overdrive</span>${hexSvg(ods, corDe(ods))}` : '');
    }
    /* (lote 533) TUDO NUMA TELA: à esquerda, a lista de tudo o que ela tem, com o que já foi escolhido; no meio,
       a parte clicada; à direita, como está ficando. O que falta fica amarelo. "Um passo por vez" volta ao jeito de antes (lembrado no aparelho). */
    const K_LISTA = 'tinycats:hab-lista', deTeste = (() => { try { return localStorage.getItem('tinycats:testes-ficha-editar') === '1'; } catch (_) { return false; } })();
    let emLista = (() => { try { const l = localStorage.getItem(K_LISTA); return l ? l === '1' : !deTeste; } catch (_) { return !deTeste; } })();
    const sorteHtml = () => (ACAO ? '' : pergunta('Precisa de sorte para acontecer?', 'Na hora, o mestre rola o dado antes de aplicar.') + `<div class="wz-chips">${card('dd', '0', 'Não', '', !st.dd)}${card('dd', '1', 'Sim, rola um dado', '', !!st.dd)}</div>` + (st.dd ? `<div class="wz-chips">${[6, 10, 12, 20, 100].map(n => card('ddd', String(n), '1d' + n, '', st.dd.d === n)).join('')}</div><div class="wz-linha">${passoNum('ddn', st.dd.n, 2, st.dd.d, 'ou mais: dá certo')}</div>` : ''));
    function resumoDoPasso(k, x) {
      const sp = x.sp || {}, R = R_(), T = Hh.resumo(x, 0);
      if (k === 'nome') return [x.nome, x.tipo !== 'Ativo' ? x.tipo : '', (Hh.TDS.find(t => t[0] === x.td) || [])[1], x.el && R && R.ELEM_INFO[x.el] && R.ELEM_INFO[x.el].nome].filter(Boolean).join(' · ');
      if (k === 'dono') return x.vin || (x.cat === 'livre' ? 'De ninguém' : '');
      if (k === 'faz') return [sp.d ? 'Dano tier ' + Hh.ROM[sp.d] : '', sp.cu ? 'Cura tier ' + Hh.ROM[sp.cu] : '', ...(sp.c || []).map(c => (Hh.CONDS.find(y => y[0] === c[0]) || [])[1]), sp.sv ? 'Sobrevida' : '', sp.z ? 'Zona' : '', sp.inv ? 'Invocação' : '', sp.tf ? 'Transformação' : '', sp.mv ? 'Move' : '', sp.ex ? 'Efeito especial' : '', sp.arm ? 'Armadilha' : '', sp.arr ? 'Arremesso' : '', sp.ge ? 'Golpe especial' : ''].filter(Boolean).join(' · ') || (x.desc ? 'Só o texto' : '');
      if (k === 'onde') return T.split(' · ').filter(y => /^(Em você|Você|Um alvo|Alvo|Ponto|Um lugar|Em volta|O cenário|Personagem|Qualquer|Círculo|Linha|Cone|Quadrado|Cruz|Anel)/i.test(y)).slice(0, 2).join(' · ') || ((Hh.MIRAS || []).find(y => y[0] === sp.m) || [])[1] || '';
      if (k === 'custo') return [x.custo ? T.split(' · ')[x.nt ? 1 : 0] : 'Sem custo', sp.dd ? '1d' + sp.dd.d + ': ' + sp.dd.n + ' ou mais' : ''].filter(Boolean).join(' · ');
      if (k === 'graus') { const n = (x.graus || []).filter(g => g.txt || g.mais || g.sp).length; return n || x.od ? [n ? n + (n === 1 ? ' grau escrito' : ' graus escritos') : '', x.od ? 'Overdrive' : ''].filter(Boolean).join(' · ') : 'Nenhum (opcional)'; }
      return '';
    }
    function pintarLista() {
      const x = Hh.norm(ler()), F = Hh.faltas(Object.assign({}, x, { rasc: false })), h1 = PS.map(([pk, n], i) => {
        const f = F.filter(y => y[0] === pk && !(ACAO && pk === 'dono')), on = i === passo, novo = !vistos.has(pk) && !h0;
        return `<button type="button" class="wz-sech${on ? ' on' : ''}${f.length && !novo ? ' falta' : ''}" data-ir="${i}" aria-current="${on ? 'step' : 'false'}"><b>${n}</b><span>${f.length && !novo ? e(f[0][1]) : e(novo && pk !== 'graus' ? '' : resumoDoPasso(pk, x))}</span></button>`;
      }).join('');
      v('[data-wzl]').innerHTML = h1;
    }
    function pintar(focar) {
      { const agora = PS[passo][0]; PS = passosDeAgora(); passo = Math.max(0, PS.findIndex(x => x[0] === agora)); }
      const k = PS[passo][0];
      v('.wz-passos').innerHTML = PS.map(([pk, n], i) => `<li><button type="button" role="tab" class="wz-p${i === passo ? ' on' : ''}${vistos.has(pk) && i !== passo ? ' visto' : ''}" data-ir="${i}" aria-selected="${i === passo}"><i>${vistos.has(pk) && i < passo ? '✓' : i + 1}</i><span>${n}</span></button></li>`).join('');
      v('.wz').classList.toggle('lista', emLista); if (bModo) bModo.textContent = emLista ? 'Um passo por vez' : 'Tudo numa tela';
      v('[data-wzl]').hidden = !emLista; v('[data-wzcorpo]').innerHTML = telaDe(k) + (k === 'custo' ? sorteHtml() : '');
      v('[data-wzvolta]').hidden = passo === 0;
      const ult = passo === PS.length - 1;
      v('[data-wzvai]').textContent = ult ? (h0 && !(o5 && o5.nova) ? 'Salvar' : st.ct ? 'Criar a carta' : st.cj ? 'Criar a combinação' : 'Criar a habilidade') : 'Próximo →';
      v('[data-herro]').hidden = true;
      pintarLado();
      ligarTela();
      const f = focar && v(focar); if (f) f.focus(); else if (k === 'nome') { const n = v('[data-wzt="nome"]'); if (n && !focar) n.focus(); }
    }
    function irPasso(i) {
      if (i > 0 && !st.nome.trim()) { passo = 0; pintar(); const er = v('[data-herro]'); er.textContent = 'Primeiro, escreva o nome da habilidade.'; er.hidden = false; return; }
      passo = Math.max(0, Math.min(PS.length - 1, i));
      if (PS[passo][0] === 'onde' && !miraTocada) {   // (lote 230) dano (ou condição ruim) → um alvo; só cura ou proteção → em você
        const ruim = st.ef.has('dano') || st.ef.has('mover') || (st.ef.has('cond') && st.c.some(c => !BUFFS.includes(c[0])));
        st.m = ruim ? 'alvo' : 'si'; if (st.m === 'si' && (st.f === 'line' || st.f === 'cone')) st.f = '';
      }
      vistos.add(PS[passo][0]); pintar(); v('[data-wzcorpo]').scrollTop = 0; v('.wz-meio').scrollTop = 0; { const o = v('.wz-p.on'); if (o) o.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    const NUM = {
      ctch: [() => (st.ct && st.ct.inv && st.ct.inv.ch) || 25, n => { if (st.ct && st.ct.inv) st.ct.inv.ch = n; }, 5, 100],
      al: [() => st.al, n => { st.al = n; }, 1, 30], r: [() => st.r, n => { st.r = n; }, 1, 10], mx: [() => st.mx, n => { st.mx = n; }, 0, 20],
      mvd: [() => st.mv.d, n => { st.mv.d = n; }, 1, 30], zt: [() => st.z.t, n => { st.z.t = n; }, 1, 20],
      zr: [() => st.z.r || 0, n => { if (n) st.z.r = n; else delete st.z.r; }, 0, 10],      // (lote 331) o raio da zona e o crescer
      zd: [() => (st.z.cr && st.z.cr.d) || 1, n => { if (st.z.cr) st.z.cr.d = n; }, 1, 5],
      za: [() => (st.z.cr && st.z.cr.ate) || 0, n => { if (st.z.cr) st.z.cr.ate = n; }, 0, 20],
      invvida: [() => st.inv.vida || 10, n => { st.inv.vida = n; }, 1, 9999], invtam: [() => st.inv.tam || 1, n => { st.inv.tam = n; }, 1, 4],
      invn: [() => st.inv.n || 1, n => { st.inv.n = n; }, 1, 9], invt: [() => st.inv.t || 3, n => { st.inv.t = n; }, 1, 20],
      cadn: [() => st.cad ? st.cad.n : 1, n => { if (st.cad) st.cad.n = n; }, 1, 12], cadd: [() => st.cad ? st.cad.d : 1, n => { if (st.cad) st.cad.d = n; }, 1, 10], cadch: [() => (st.cad && st.cad.ch) || 0, n => { if (st.cad) st.cad.ch = n; }, 0, 12],      // (lote 434)
      gen: [() => st.ge.n || 5, n => { st.ge.n = n; }, 1, 12],
      arrpg: [() => st.arr.pg, n => { st.arr.pg = n; }, 1, 20],
      armt: [() => st.arm.t, n => { st.arm.t = n; }, 0, 20], armmx: [() => st.arm.mx, n => { st.arm.mx = n; }, 0, 9], armpt: [() => st.arm.pt, n => { st.arm.pt = n; }, 0, 5],      // (lote 432)
      invdn: [() => st.inv.dn || 0, n => { st.inv.dn = n; }, 0, 5],   // (lote 301)
      svv: [() => st.sv.v, n => { st.sv.v = n; }, 1, 9999], svd: [() => st.sv.dur > 0 ? st.sv.dur : 1, n => { st.sv.dur = n; }, 1, 20],      // (lote 412)
      tft: [() => st.tf.t, n => { st.tf.t = n; }, 0, 20], tfvida: [() => st.tf.vida || 0, n => { st.tf.vida = n; }, 0, 9999],   // (lote 302)
      cv: [() => st.custo ? st.custo.v : 0, n => { if (st.custo) { st.custo.v = n; if (st.custo.ate > 0 && st.custo.ate <= n) st.custo.ate = n + 1; } }, 0, 999],
      ext: [() => st.ex.t || 2, n => { st.ex.t = n; }, 1, 20],      // (lote 322)
      cva: [() => st.custo && st.custo.ate ? st.custo.ate : 0, n => { if (st.custo) st.custo.ate = Math.max(n, (st.custo.v || 0) + 1); }, 1, 999],
      cm0: [() => st.custo && st.custo.mais && st.custo.mais[0] ? st.custo.mais[0].v : 0, n => { if (st.custo && st.custo.mais && st.custo.mais[0]) st.custo.mais[0].v = n; }, 0, 999],      // (lote 329)
      cm1: [() => st.custo && st.custo.mais && st.custo.mais[1] ? st.custo.mais[1].v : 0, n => { if (st.custo && st.custo.mais && st.custo.mais[1]) st.custo.mais[1].v = n; }, 0, 999],
      cn0: [() => st.custo && st.custo.mais && st.custo.mais[0] ? st.custo.mais[0].ate || 0 : 0, n => { const m = st.custo && st.custo.mais && st.custo.mais[0]; if (m) m.ate = Math.max(n, (m.v || 0) + 1); }, 1, 999],      // (lote 330) a faixa das outras barras
      cn1: [() => st.custo && st.custo.mais && st.custo.mais[1] ? st.custo.mais[1].ate || 0 : 0, n => { const m = st.custo && st.custo.mais && st.custo.mais[1]; if (m) m.ate = Math.max(n, (m.v || 0) + 1); }, 1, 999],      // (lote 317) a faixa: o máximo
      ddn: [() => (st.dd ? st.dd.n : 11), n => { if (st.dd) st.dd.n = Math.min(n, st.dd.d); }, 2, 100],
      mn: [() => st.man || 1, n => { st.man = n; }, 1, 5],
      recn: [() => (st.rec ? st.rec.n : 1), n => { if (st.rec) st.rec.n = n; }, 1, 20],
      odmax: [() => st.od.max, n => { st.od.max = n; }, 1, 100], oduso: [() => st.od.uso, n => { st.od.uso = n; }, 0, 100],
      odcurto: [() => st.od.curto, n => { st.od.curto = n; }, 0, 100], odlongo: [() => st.od.longo, n => { st.od.longo = n; }, 0, 100],
    };
    function num(k) {
      // (lote 329) o custo em %: no máximo 100
      if (NUM[k] && /^(cv|cva)$/.test(k) && st.custo && st.custo.p) return [NUM[k][0], NUM[k][1], NUM[k][2], 100];
      if (NUM[k] && /^cn\d$/.test(k)) { const m = st.custo && st.custo.mais && st.custo.mais[+k.slice(2)]; return m && m.p ? [NUM[k][0], NUM[k][1], 1, 100] : NUM[k]; }
      if (NUM[k] && /^cm\d$/.test(k)) { const m = st.custo && st.custo.mais && st.custo.mais[+k.slice(2)]; return m && m.p ? [NUM[k][0], NUM[k][1], 0, 100] : NUM[k]; }
      if (k === 'svv' && st.sv.k === 'p') return [NUM.svv[0], NUM.svv[1], 1, 100];      // (lote 412) a sobrevida em %: até 100
      if (NUM[k]) return NUM[k];
      let mt;
      if ((mt = /^(od|gs\d)(al|r)$/.exec(k))) { const pre = mt[1], c = mt[2]; return [() => spDepois(pre)[c] || (c === 'al' ? 6 : 1), n => { passoDe(pre).sp[c] = n; }, 1, c === 'al' ? 30 : 10]; }
      if ((mt = /^gc(od|gs\d)_(\d+)$/.exec(k))) { const y = passoDe(mt[1]).c[+mt[2]]; return [() => (y[1] == null ? 1 : y[1]), n => { y[1] = n; }, 0, 20]; }
      if ((mt = /^ct(\d+)$/.exec(k))) { const i = +mt[1]; return [() => (st.c[i][1] == null ? 1 : st.c[i][1]), n => { st.c[i][1] = n; }, 0, 20]; }
      if ((mt = /^cs(\d+)$/.exec(k))) { const i = +mt[1]; return [() => st.c[i][5] || 1, n => { st.c[i][4] = ''; st.c[i][5] = n; }, 1, 99]; }      // (lote 527) os acúmulos
      if ((mt = /^eq(FOR|DES|VIT|CAN|AGI|ESQ|FUR|PER|DFF|DFM)$/.exec(k))) return [() => (st.ct.eq && st.ct.eq.a[mt[1]]) || 0, n => { const a = (st.ct.eq = st.ct.eq || { a: {}, t: 0 }).a; if (n) a[mt[1]] = n; else delete a[mt[1]]; }, -99, 999];
      if ((mt = /^ef(FOR|DES|VIT|CAN|AGI|ESQ|FUR|PER|DFF|DFM)$/.exec(k))) return [() => ((st.ct.eq || {}).f || {})[mt[1]] || 0, n => { const f = (st.ct.eq.f = st.ct.eq.f || {}); if (n) f[mt[1]] = n; else delete f[mt[1]]; }, -99, 999];
      if (k === 'eqt') return [() => (st.ct.eq && st.ct.eq.t) || 0, n => { (st.ct.eq = st.ct.eq || { a: {}, t: 0 }).t = n; }, 0, 20];
      if (k === 'dzmn') return [() => (st.ct.dz && st.ct.dz.mn) || 0, n => { st.ct.dz.mn = n; }, 0, 20];
      if ((mt = /^lj(\d)([A-Z]{3})$/.exec(k))) { const m = ((st.ct.ev[+mt[1]] || {}).iv || { atr: { m: {} } }).atr.m, x = mt[2]; return [() => (m[x] ? m[x][1] : 0), n => { if (m[x]) m[x][1] = n; }, -100, 500]; }
      if ((mt = /^lv(\d)(pc|vida|dn|[A-Z]{3})$/.exec(k))) { const i = +mt[1], c = mt[2], y = st.ct.ev[i] || {}, iv = y.iv || {}; if (c === 'pc') return [() => (y.iv && y.iv.k === 'pc' ? y.iv.p : Math.round((Ca.baseNivel(st.ct.ev.map((z, j) => (j === i ? { iv: null } : z)), i + 1).f - 1) * 100)), n => { y.iv = { k: 'pc', p: n }; }, -90, 900]; if (c === 'vida' || c === 'dn') return [() => iv[c] || 0, n => { if (n) iv[c] = n; else delete iv[c]; }, 0, c === 'dn' ? 5 : 9999]; return [() => (iv.v && iv.v[c]) || 0, n => { iv.v = iv.v || {}; if (n) iv.v[c] = n; else delete iv.v[c]; }, 0, 9999]; }      // (lote 586)
      if (k === 'ctiev') return [() => st.ct.inv.ev || 1, n => { if (n > 1) st.ct.inv.ev = n; else delete st.ct.inv.ev; }, 1, 5];
      if (k === 'ulmn') return [() => (st.ct.ul && st.ct.ul.mn) || 0, n => { st.ct.ul.mn = n; }, 0, 20];
      if ((mt = /^seh(\d)$/.exec(k))) return [() => (seL()[+mt[1]] || {}).m || 1, n => { seL()[+mt[1]].m = n; }, 1, 9];
      if ((mt = /^sex(\d)$/.exec(k))) return [() => (seL()[+mt[1]] || {}).mx || 3, n => { seL()[+mt[1]].mx = n; }, 1, 5];
      if ((mt = /^sen(\d)$/.exec(k))) return [() => (seL()[+mt[1]] || {}).n || 1, n => { seL()[+mt[1]].n = n; }, 1, 3];
      if ((mt = /^ser(\d)$/.exec(k))) return [() => { const y = seL()[+mt[1]]; return y && y.r != null ? y.r : 1; }, n => { seL()[+mt[1]].r = n; }, 0, 20];
      if ((mt = /^gp(\d)$/.exec(k))) { const i = +mt[1]; return [() => st.graus[i].pts, n => { st.graus[i].pts = n; }, i ? st.graus[i - 1].pts + 1 : 1, 100000]; }
      if ((mt = /^g(\d)(d|cu|al|r|custo|n|iv|id|it|zr|sv|ap|av|ke|kr)$/.exec(k))) { const g = st.graus[+mt[1]].mais, c = mt[2]; return [() => g[c] || 0, n => { if (n) g[c] = n; else delete g[c]; }, MAIS_MIN[c] || 0, MAIS_MAX[c] || 99]; }
      if ((mt = /^o(d|cu|al|r|custo|n|iv|id|it|zr|sv|ap|av|ke|kr)$/.exec(k))) { const g = st.od.mais, c = mt[1]; return [() => g[c] || 0, n => { if (n) g[c] = n; else delete g[c]; }, MAIS_MIN[c] || 0, MAIS_MAX[c] || 99]; }
      // (lote 412) os atributos e os ataques da invocação
      if ((mt = /^iap(FOR|DES|VIT|CAN|AGI|ESQ|FUR|PER|DFF|DFM|BLQ)$/.exec(k))) { const a = st.inv.atr; return [() => (a && a.v && a.v[mt[1]]) || 0, n => { if (st.inv.atr && st.inv.atr.v) { if (n) st.inv.atr.v[mt[1]] = n; else delete st.inv.atr.v[mt[1]]; } }, 0, 9999]; }
      if ((mt = /^iaj(FOR|DES|VIT|CAN|AGI|ESQ|FUR|PER|DFF|DFM|BLQ)$/.exec(k))) { const c = mt[1]; return [() => { const a = st.inv.atr; return a && a.m && a.m[c] ? a.m[c][1] : 0; }, n => { const a = st.inv.atr; if (a && a.m && a.m[c]) a.m[c][1] = n; }, -100, 500]; }
      if ((mt = /^ik(dn|al)(\d)$/.exec(k))) { const y = (st.inv.atk || [])[+mt[2]], c = mt[1]; return [() => (y && y[c]) || (c === 'al' ? 6 : 1), n => { if (y) y[c] = n; }, 1, c === 'al' ? 30 : 5]; }
      return null;
    }
    function ligarTela() {
      const corpo = v('[data-wzcorpo]');
      ligarCarta(corpo);
      qa(corpo, '[data-ctse]').forEach(i => { i.oninput = () => { seL()[+i.dataset.ctse].txt = i.value; pintarLado(); }; }); qa(corpo, '[data-seq]').forEach(i => { i.oninput = () => { seL()[+i.dataset.seq].q = i.value; pintarLado(); }; });      // (lote 550)
      qa(corpo, '[data-senm]').forEach(i => { i.oninput = () => { seL()[+i.dataset.senm].nm = i.value; pintarLado(); }; });      // (lote 567)
      qa(corpo, '[data-sec]').forEach(i => { i.onchange = () => { seL()[+i.dataset.sec].c = i.value; pintar(); }; }); qa(corpo, '[data-seg]').forEach(i => { i.onchange = () => { seL()[+i.dataset.seg].g = i.value; pintar(); }; });
      qa(corpo, '[data-wz]').forEach(b => b.onclick = () => {
        const g = b.dataset.wz, val = b.dataset.v, sel = `[data-wz="${g}"][data-v="${CSS.escape(val)}"]`;
        if (g === 'pkab') { if (pkAb.has(val)) pkAb.delete(val); else pkAb.add(val); } else if (g === 'pkm') { const [p, m] = val.split('|'); pkModo[p] = m; } else if (g === 'pka') { const p0 = val.split('|')[0]; pkEscolhe(val); if (pkMax(p0) === 1 || (pkLe(p0)[0] || {}).k || pkLe(p0).length >= pkMax(p0)) pkAb.delete(p0); else pkAb.add(p0); } else if (g === 'pkx') { const [p, i] = val.split('|'); pkPoe(p, pkLe(p).filter((c, j) => j !== +i)); }      // (lote 564)
        else if (/^(bu|ulb)(q|pa|es|ds)$/.test(g)) { const x = /^(bu|ulb)(q|pa|es|ds)$/.exec(g); buMuda(x[1] === 'bu' ? st.ct.bu : st.ct.ul.bu, x[2], val); }
        else if (g === 'eva') st.ct.ev.push({}); else if (g === 'evx') st.ct.ev.splice(+val, 1); else if (g === 'evix') { delete st.ct.ev[+val].img; delete st.ct.ev[+val].sb; } else if (g === 'rtg') st.rtg = val; else if (/^evk\d$/.test(g)) nivelNovo(+g[3], val); else if (/^evo\d$/.test(g)) { const a = st.ct.ev[+g[3]].iv.atr; if (val) a.fo = val; else delete a.fo; } else if (/^evf\d$/.test(g)) { const a = st.ct.ev[+g[3]].iv.atr, [x, y] = val.split(':'); if (y) a.m[x] = [y, (a.m[x] || [])[1] || 0]; else delete a.m[x]; } else if (g === 'evab') evAb = evAb === +val ? -1 : +val; else if (/^evsb\d$/.test(g)) { const y = st.ct.ev[+g[4]]; y.sb = val; delete y.img; } else if (g === 'ctcu') { if (val === '') delete st.ct.inv.cu; else st.ct.inv.cu = +val; }      // (lote 566)
        else if (g === 'ulpx') st.ct.ul.px = +val; else if (g === 'ulb') { if (val) st.ct.ul.bu = st.ct.ul.bu || buNova(); else delete st.ct.ul.bu; } else if (g === 'invsf') { if (val) st.inv.sf = 1; else delete st.inv.sf; }
        else if (/^secd\d$/.test(g)) { const y = seL()[+g[4]]; if (val) { y.cd = 1; y.mx = y.mx || 3; } else delete y.cd; } else if (/^sesg\d$/.test(g)) { const y = seL()[+g[4]]; if (val) y.sg = 1; else delete y.sg; }
        else if (g === 'ctsqd') st.ct.sq.d = +val; else if (g === 'ctsqs') { if (val) st.ct.sq.ss = 1; else delete st.ct.sq.ss; }      // (lote 544)
        else if (g === 'tipo') st.tipo = val;
        else if (g === 'cat') { st.cat = val; if (val === 'especial' || !(vins[val] || []).includes(st.vin)) st.vin = ''; }
        else if (g === 'vin') { st.vin = val; if (!Ca.ehCartomante(val)) { st.ct = null; st.cj = null; } }
        else if (g === 'ctk') { st.ct = val === 'carta' ? st.ct || { sb: 'estrela', np: 'arcano' } : null; st.cj = val === 'combo' ? st.cj || { l: [] } : null; }      // (lote 526)
        else if (/^rsb\d$/.test(g)) { const y = st.graus[+g[3]]; y.ct = Object.assign({}, y.ct, { sb: val }); delete y.ct.img; } else if (/^rnp\d$/.test(g)) { const y = st.graus[+g[3]]; y.ct = Object.assign({}, y.ct, { np: val }); }
        else if (g === 'cteus') { const q = (st.ct.eq = st.ct.eq || { a: {}, t: 0 }); if (+val) q.us = +val; else { delete q.us; delete q.hb; } } else if (g === 'eha') (st.ct.eq.hb = st.ct.eq.hb || []).push({ n: '' }); else if (g === 'ehx') st.ct.eq.hb.splice(+val, 1); else if (g === 'ehm') return montarEq(+val);      // (lote 543)
        else if (g === 'cteqp') { const q = st.ct.eq; if (!!q.p !== (val === '1')) { for (const k in q.a) q.a[k] = val === '1' ? Math.max(-90, Math.min(500, q.a[k] * 10)) : Math.sign(q.a[k]) * Math.max(1, Math.round(Math.abs(q.a[k]) / 10)); if (val === '1') q.p = 1; else { delete q.p; delete q.f; } } }
        else if (g === 'ctsb') { st.ct.sb = val; delete st.ct.img; } else if (g === 'ctnp') st.ct.np = val; else if (g === 'ctpx') (st.ct || st.cj).px = +val;
        else if (g === 'ctinv') { if (val === '1') st.ct.inv = st.ct.inv || { ch: 25, d: 0 }; else delete st.ct.inv; } else if (g === 'cttp') { if (val) st.ct.tp = val; else delete st.ct.tp; } else if (g === 'ctg') st.ctg = val; else if (g === 'cttt') { if (val) st.ct.tt = val; else delete st.ct.tt; } else if (g === 'cttq') truque(val);      // (lote 527)
        else if (g === 'ctsc') st.ct.sc = +val; else if (g === 'dzpx') st.ct.dz.px = +val; else if (g === 'segr') seGr = seGr === val ? '' : val; else if (g === 'seadd') { sePoe(seL().concat([{ s: val, k: ['tier', 'custo', 'txt'].find(k => Cd.serve(val, k, seTp())), n: 1 }]).slice(0, Cd.maxDe(seTp()))); seGr = ''; } else if (g === 'sex') { const l = seL().slice(); l.splice(+val, 1); sePoe(l); } else if (/^sek\d$/.test(g)) { const y = seL()[+g[3]]; y.k = val; if (!y.n) y.n = 1; } else if (/^sep\d$/.test(g)) seL()[+g[3]].p = +val; else if (/^sem\d$/.test(g)) seL()[+g[3]].m = +val;
        else if (g === 'ctief') { if (val === '1') { if (!st.ct.inv.ef) return montarInv(); } else delete st.ct.inv.ef; } else if (g === 'ctiefm') return montarInv();
        else if (g === 'cjv') st.cjv = val; else if (g === 'cjn' && st.cj.l.length < 4) st.cj.l.push(Ca.normCasa({ k: 'n', np: val })); else if (g === 'cjt' && st.cj.l.length < 4) st.cj.l.push(Ca.normCasa({ k: 't', tp: val }));
        else if (g === 'ctd') st.ct.inv.d = +val; else if (g === 'ctq') { if (val) st.ct.inv.q = val; else delete st.ct.inv.q; }
        else if (g === 'cjo') { if (val) st.cj.o = 1; else delete st.cj.o; } else if (g === 'cjsg') { if (val) st.cj.sg = 1; else delete st.cj.sg; } else if (g === 'cjx') st.cj.l.splice(+val, 1);
        else if (g === 'cjm') { const mo = bibDe().find(b => b.id === val); if (mo && st.cj.l.length < 4) st.cj.l.push({ m: mo.id, n: mo.nome, sb: mo.ct.sb, np: mo.ct.np, img: mo.ct.img, tp: Ca.tipoDe(mo) || undefined }); }
        else if (g === 'ef') { if (st.ef.has(val)) st.ef.delete(val); else st.ef.add(val); if (val === 'cura' && st.ef.has('cura') && !st.ef.has('dano') && !temArea()) st.q = 'a'; if (val === 'inv' && ACAO) st.inv.clone = true;
          if (val === 'arm' && st.ef.has('arm')) { st.m = 'ponto'; miraTocada = true; st.ef.delete('inv'); if (st.f === 'line' || st.f === 'cone') st.f = ''; } if (val === 'inv' && st.ef.has('inv')) { st.ef.delete('arm'); st.ef.delete('arr'); } if (val === 'arr' && st.ef.has('arr')) { st.m = 'ponto'; st.f = ''; miraTocada = true; st.ef.delete('inv'); st.ef.delete('arm'); } if (val === 'arm') st.ef.delete('arr');
          if (val === 'ge' && st.ef.has('ge')) { for (const x of ['arr', 'arm', 'inv']) st.ef.delete(x); st.f = ''; miraTocada = true; if (st.al < 10) st.al = 10; } if (val !== 'ge' && ['arr', 'arm', 'inv'].includes(val) && st.ef.has(val)) st.ef.delete('ge'); }
        else if (g === 'mvk') st.mv.k = val;
        else if (g === 'td') st.td = val;                       // (lote 238)
        else if (g === 'el') st.el = val;
        else if (g === 'tftam') st.tf.tam = Number(val);
        else if (g === 'invtam') st.inv.tam = Number(val);
        else if (g === 'invch') st.inv.ch = val;      // (lote 435)
        else if (g === 'invres') st.inv.res = val;      // (lote 385) o resíduo do boneco      // (lote 384) o tamanho do boneco: ¼, ½, 1 a 4      // (lote 360) o tamanho da forma, ½ incluso
        else if (g === 'proib') st.proib = val === '1';
        else if (g === 'man') st.man = val === '1' ? (st.man > 0 ? st.man : 1) : 0;   // (lote 241)
        else if (g === 'ic') st.ic = val;
        else if (g === 'guia') st.guia = val === '1';      // (lote 324) o guia dos efeitos
        else if (g === 'exk') { if (b.closest('[data-wzguiabox]')) st.guia = false; st.ex.k = val; const mz = ((Hh.ESPECIAIS || []).find(x => x[0] === val) || [])[4]; if (mz && !miraTocada) st.m = mz; if ((val === 'portal' || val === 'muralha' || val === 'piscar') && st.m !== 'ponto') st.m = 'ponto'; }   // (lote 322)
        else if (g === 'exq') st.ex.q = val;
        else if (g === 'extr') st.ex.tr = val === '1' ? 1 : 0;
        else if (g === 'tforma') st.forma = val;                // (lote 302; lote 321: 'tforma' — o 'forma' é a área, e o clique no Círculo caía aqui)
        else if (g === 'mk') st.mk = val;                       // (lote 299)
        else if (g === 'ctian') { const i = st.ct.inv; invAn = true; i.fx = Object.assign({}, i.fx || {}); if (val) i.fx.an = val; else delete i.fx.an; }
        else if (g === 'an') st.an = val;                       // (lote 246)                       // (lote 243)
        else if (g === 'gat') st.gat = val;
        else if (g === 'rec') st.rec = val ? { k: val, n: st.rec && st.rec.n ? st.rec.n : 1, d: st.rec && st.rec.d ? st.rec.d : 'longo' } : null;
        else if (g === 'recd') { if (st.rec) st.rec.d = val; }
        else if (g === 'invk') st.inv.clone = val === 'clone';
        // (lote 412) a sobrevida e os atributos e ataques da invocação
        else if (g === 'svk') { st.sv.k = val; if (val === 'p') st.sv.v = Math.min(st.sv.v || 10, 100); }
        else if (g === 'svem') st.sv.em = val;
        else if (g === 'svdur') st.sv.dur = val === 'r' ? (st.sv.dur > 0 ? st.sv.dur : 3) : Number(val);
        else if (g === 'iak') st.inv.atr = val === 'proprio' ? { k: 'proprio', v: { FOR: 10, DES: 10, VIT: 10, CAN: 10, AGI: 10 } } : val === 'jogador' ? { k: 'jogador', m: { FOR: ['FOR', 0], DES: ['DES', 0], VIT: ['VIT', 0], CAN: ['CAN', 0], AGI: ['AGI', 0] } } : null;
        else if (g === 'iafo' && st.inv.atr) { if (val) st.inv.atr.fo = val; else delete st.inv.atr.fo; }      // (lote 524)
        else if (g === 'iaf' && st.inv.atr && st.inv.atr.m) { const [x, y] = val.split(':'); if (y) st.inv.atr.m[x] = [y, (st.inv.atr.m[x] || [])[1] || 0]; else delete st.inv.atr.m[x]; }
        else if (g === 'ikadd') st.inv.atk = (st.inv.atk || []).concat([{ n: '', k: 'corpo', a: 'FOR', dn: st.inv.dn || 1 }]).slice(0, 4);
        else if (g === 'ikx') { (st.inv.atk = (st.inv.atk || []).slice()).splice(+val, 1); }
        else if (g === 'ikk' || g === 'ika') { const [i, y] = val.split(':'), t = (st.inv.atk || [])[+i]; if (t) { if (g === 'ikk') { t.k = y; if (y === 'magia' && t.a === 'FOR') t.a = 'CAN'; if (y === 'dist' && t.a === 'FOR') t.a = 'DES'; if (y !== 'corpo' && !t.al) t.al = 6; } else t.a = y; } }
        // (lote 432) a armadilha e as ações da invocação
        else if (g === 'cad') st.cad = val === '1' ? st.cad || { n: 1, d: 1, p: 1, q: st.ef.has('cura') && !st.ef.has('dano') ? 'a' : 'i' } : null; else if (g === 'cadp') st.cad.p = +val; else if (g === 'cadq') st.cad.q = val; else if (g === 'cadpa') st.cad.pa = +val;      // (lote 434)
        else if (g === 'geg') { st.ge.g = val; if (/^(dominio|regiao)$/.test(val) && !st.ge.dom) st.ge.dom = { t: 'sombra', r: 5 }; } else if (g === 'ger') st.ge.r = +val; else if (g === 'gebm') st.ge.bm = val; else if (g === 'gecin') st.ge.cin = +val; else if (g === 'gedt') { const d = st.ge.dom = st.ge.dom || { r: 5 }; d.t = val; if (val === 'palco') d.fios = d.gig = 1; if (val === 'lua') d.r = 99; } else if (g === 'gedr') (st.ge.dom = st.ge.dom || { t: 'sombra' }).r = +val; else if (g === 'gedf') st.ge.dom.fios = +val; else if (g === 'gedg') st.ge.dom.gig = +val; else if (g === 'tg') st.tg = val; else if (g === 'tc') st.tc = val;      // (lote 461)
        else if (g === 'arro') st.arr.o = val; else if (g === 'arrmd') st.arr.md = val; else if (g === 'arrv') st.arr.v = +val;
        else if (g === 'armk') st.arm.k = val; else if (g === 'armq') st.arm.q = val; else if (g === 'armjt') st.arm.jt = +val;
        else if (g === 'acg') { const [i, y] = val.split(':'); if (st.inv.acoes && st.inv.acoes[+i]) st.inv.acoes[+i].g = +y; }
        else if (g === 'acmod') { const h2 = Hh.norm(Object.assign(JSON.parse(JSON.stringify(Hh.MODELOS[+val])), { custo: null })); st.inv.acoes = (st.inv.acoes || []).concat([{ g: 0, h: h2 }]).slice(0, Hh.LIM_ACOES); }
        else if (g === 'acnova') { editor(null, null, novo => { st.inv.acoes = (st.inv.acoes || []).concat([{ g: 0, h: novo }]).slice(0, Hh.LIM_ACOES); pintar(); }, false, { acao: true }); return; }
        else if (g === 'cond') { const i = st.c.findIndex(c => c[0] === val); if (i >= 0) st.c.splice(i, 1); else st.c.push([val, 1, '', 'a']); }
        else if (g === 'mira') { miraTocada = true; st.m = val; if (val === 'volta') st.f = ''; if (val === 'si') st.f = st.f === 'line' || st.f === 'cone' ? '' : st.f; }
        else if (g === 'forma') st.f = val;
        else if (g === 'zf') { if (val) st.z.f = val; else delete st.z.f; }      // (lote 426)
        else if (g === 'zcor') { const [c, sa, br] = String(val || '').split('|'); delete st.z.cor; delete st.z.sat; delete st.z.bri; if (c) st.z.cor = c; if (sa && +sa !== 100) st.z.sat = +sa; if (br && +br !== 100) st.z.bri = +br; }
        else if (g === 'ancor') st.cor = String(val || '').split('|')[0];
        else if (g === 'quem') st.q = val;
        else if (/^(od|gs\d)(exq|extr)$/.test(g)) { const m = g.match(/^(od|gs\d)(exq|extr)$/), P = passoDe(m[1]); if (val === '=') delete P.sp[m[2]]; else P.sp[m[2]] = m[2] === 'extr' ? Number(val) : val; }   // (lote 322) o portal no grau
        else if (/^(od|gs\d)[mfq]$/.test(g)) { const P = passoDe(g.slice(0, -1)), k = g.slice(-1); if (val === '=') delete P.sp[k]; else P.sp[k] = val; }
        else if (g === 'kv') st.kv = val;
        else if (g === 'cb') st.custo = val ? Object.assign({ b: val, v: st.custo && st.custo.v ? st.custo.v : 1 }, st.custo && st.custo.ate ? { ate: st.custo.ate } : null) : null;
        // (lote 329) o custo em %, e as outras barras
        else if (g === 'cun' && st.custo) { if (val === 'p') { st.custo.p = 1; st.custo.pb = st.custo.pb || 'max'; st.custo.v = Math.min(st.custo.v || 10, 100); if (st.custo.ate) st.custo.ate = Math.min(st.custo.ate, 100); } else { delete st.custo.p; delete st.custo.pb; } }
        else if (g === 'dd') { st.dd = val === '1' ? st.dd || { d: 20, n: 11 } : null; } else if (g === 'ddd') st.dd = { d: +val, n: Math.ceil(+val / 2) + 1 };      // (lote 533)
        else if (g === 'cpb' && st.custo) st.custo.pb = val;
        else if (g === 'ck' && st.custo) {
          if (val === 'um') { delete st.custo.k; delete st.custo.mais; }
          else { st.custo.k = val; if (!(st.custo.mais || []).length) { const outra = barras.find(b => b !== st.custo.b && b.toLowerCase() === 'vida') || barras.find(b => b !== st.custo.b) || 'Vida'; st.custo.mais = [{ b: outra, v: 1 }]; } }
        }
        else if (g === 'cma' && st.custo && st.custo.k) { const usadas = [st.custo.b].concat((st.custo.mais || []).map(m => m.b)), outra = barras.find(b => !usadas.includes(b)); if (outra) st.custo.mais = (st.custo.mais || []).concat([{ b: outra, v: 1 }]); }
        else if (g === 'cmx' && st.custo && st.custo.mais) { st.custo.mais.splice(+val, 1); if (!st.custo.mais.length) { delete st.custo.k; delete st.custo.mais; } }
        else if (/^cmu\d$/.test(g) && st.custo && st.custo.mais) { const m = st.custo.mais[+g.slice(3)]; if (m) { if (val === 'p') { m.p = 1; m.pb = m.pb || 'max'; m.v = Math.min(m.v || 10, 100); } else { delete m.p; delete m.pb; } } }
        else if (/^cmp\d$/.test(g) && st.custo && st.custo.mais) { const m = st.custo.mais[+g.slice(3)]; if (m) m.pb = val; }
        else if (/^cmf\d$/.test(g) && st.custo && st.custo.mais) { const m = st.custo.mais[+g.slice(3)]; if (m) { if (val === 'faixa') { if (!(m.ate > m.v)) m.ate = Math.min(m.p ? 100 : 999, (m.v || 1) + 4); } else delete m.ate; } }      // (lote 330)
        else if (g === 'zck') { if (val) { const r0 = st.z.r || 1; st.z.cr = Object.assign({ d: 1, ate: val === 'diminui' ? 0 : r0 + 3 }, st.z.cr, { k: val }); if (val === 'diminui' && st.z.cr.ate >= r0) st.z.cr.ate = 0; if (val !== 'diminui' && st.z.cr.ate <= r0) st.z.cr.ate = r0 + 3; } else delete st.z.cr; }      // (lote 331)
        else if (g === 'cfx' && st.custo) { if (val === 'faixa') { if (!(st.custo.ate > st.custo.v)) st.custo.ate = (st.custo.v || 1) + 4; } else delete st.custo.ate; }      // (lote 317)
        pintar(sel);
      });
      qa(corpo, '[data-tier]').forEach(b => b.onclick = () => { st[b.dataset.tier] = +b.dataset.v; pintar(`[data-tier="${b.dataset.tier}"][data-v="${b.dataset.v}"]`); });
      qa(corpo, '[data-num]').forEach(b => b.onclick = () => {
        const k = b.dataset.num, n = num(k); if (!n) return;
        const [get, set, lo, hi] = n, novo = Math.max(lo, Math.min(hi, (+get() || 0) + (+b.dataset.d) * (k.startsWith('gp') || k.startsWith('iaj') ? 5 : 1)));
        set(novo); const o = q(corpo, `[data-numv="${k}"]`); if (o) o.value = novo || (k === 'mx' ? '' : novo);
        // subir os pontos de um grau empurra os de cima (cada grau pede mais que o anterior)
        if (/^eq[A-Z]{3}$/.test(k) && st.ct.eq.p) { pintar(`[data-num="${k}"][data-d="${b.dataset.d}"]`); return; }      // (lote 530) a pergunta de quem não tem o atributo
        if (k.startsWith('gp')) { for (let i = 1; i < st.graus.length; i++) if (st.graus[i].pts <= st.graus[i - 1].pts) st.graus[i].pts = st.graus[i - 1].pts + 1; pintar(`[data-num="${k}"][data-d="${b.dataset.d}"]`); return; }
        if (/^(cv|cva|cm\d|cn\d)$/.test(k)) { pintar(`[data-num="${k}"][data-d="${b.dataset.d}"]`); return; }      // (lote 329) a frase do custo
        if (/^(ia[jp]|l[jv]\d)/.test(k)) pintarComp(corpo);
        pintarLado();
      });
      // (lote 524) a ficha para comparar
      qa(corpo, '[data-pkq]').forEach(z => { z.oninput = () => { const n = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), t = n(z.value); qa(z.closest('.pk-cx'), '.pk-i').forEach(b => { b.hidden = !!t && !n(b.textContent).includes(t); }); }; });
      qa(corpo, '[data-anq]').forEach(z => { z.oninput = () => { const n = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/oes\b/g, 'ao').replace(/s\b/g, ''), t = n(z.value).trim(); qa(z.parentNode, '.wz-ang').forEach(b => { const todo = t && n(q(b, '.wz-rot').textContent).includes(t); let tem = 0; qa(b, '[data-v]').forEach(x => { x.hidden = !!t && !todo && !n(x.textContent).includes(t); if (!x.hidden) tem++; }); b.hidden = !tem; }); }; });
      qa(corpo, '[data-invcomp]').forEach(z => z.onchange = () => { compId = z.value; qa(corpo, '[data-invcomp]').forEach(w => { w.value = compId; }); try { localStorage.setItem(K_COMP, compId); } catch (_) { /* sem guardar */ } pintarComp(corpo); });
      // (lote 329) o número digitado à mão: vale ao sair da caixinha (ou no Enter), dentro do mínimo e do máximo
      qa(corpo, '[data-numin]').forEach(i => {
        i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); } };
        i.onchange = () => {
          const k = i.dataset.numin, n = num(k); if (!n) return;
          const [get, set, lo, hi] = n, d = parseInt(String(i.value).replace(/[^\d-]/g, ''), 10), novo = Math.max(lo, Math.min(hi, Number.isFinite(d) ? d : lo));
          set(novo); i.value = novo || (k === 'mx' ? '' : novo);
          if (/^eq[A-Z]{3}$/.test(k) && st.ct.eq.p) { pintar(`[data-numin="${k}"]`); return; }
          if (k.startsWith('gp')) { for (let j = 1; j < st.graus.length; j++) if (st.graus[j].pts <= st.graus[j - 1].pts) st.graus[j].pts = st.graus[j - 1].pts + 1; pintar(`[data-numin="${k}"]`); return; }
          if (/^(ia[jp]|l[jv]\d)/.test(k)) pintarComp(corpo);
          if (/^(cv|cva|cm\d|cn\d)$/.test(k)) { pintar(`[data-numin="${k}"]`); return; }
          pintarLado();
        };
      });
      qa(corpo, '[data-wzt]').forEach(i => i.oninput = () => {
        const k = i.dataset.wzt, val = i.value;
        if (k === 'nome') st.nome = val; else if (k === 'desc') st.desc = val;
        else if (k === 'forma') st.forma = val.trim();
        else if (k === 'exnome') st.ex.nome = val.trim();      // (lote 323)
        else if (k === 'extxt') st.ex.txt = val.trim();
        else if (k === 'gerg') { if (st.ge.dom) st.ge.dom.rg = val.trim(); }      // (lote 461)
        else if (k === 'invnome') st.inv.nome = val; else if (k === 'invcor') st.inv.cor = val;
        else if (/^ikn\d$/.test(k)) { const t = (st.inv.atk || [])[+k.slice(3)]; if (t) t.n = val; }      // (lote 412)
        else if (/^kit[ntre]$/.test(k)) { const kt = st.inv.kit = Object.assign({ n: '', tab: [], r: 0, e: 0 }, st.inv.kit); if (k === 'kitn') kt.n = val.trim(); else if (k === 'kittab') kt.tab = val.split('\n'); else kt[k.slice(3)] = Math.max(0, Math.min(6, Math.round(+val || 0))); }      // (lote 387)
        else if (k === 'odtxt') st.od.txt = val;
        else if (k === 'req') st.req = val.trim();
        else if (k === 'combotxt') { st.combo = Object.assign({}, st.combo || { t: 1 }); st.combo.txt = val; }
        else if (k === 'cbx') { st.custo = val.trim() ? { b: val.trim(), v: st.custo && st.custo.v ? st.custo.v : 1 } : null; qa(corpo, '[data-wz="cb"]').forEach(b => { const on = b.dataset.v === (st.custo ? st.custo.b : ''); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
        pintarLado();
      });
      // (lote 381) as imagens dos bonecos da invocação
      qa(corpo, '[data-wzimgx]').forEach(b => b.onclick = () => { (st.inv.imgs = (st.inv.imgs || []).slice()).splice(+b.dataset.wzimgx, 1); pintar(); });
      qa(corpo, '[data-wzimg]').forEach(inp => inp.onchange = async () => {
        const arqs = [...(inp.files || [])].slice(0, 9 - (st.inv.imgs || []).length); inp.value = '';
        const rot = inp.parentElement; if (rot) rot.firstChild.textContent = 'Enviando…';
        try {
          for (const a of arqs) {
            if (!/^image\/(png|jpeg|webp)$/.test(a.type || '')) { aviso('Escolha imagens PNG, JPG ou WebP.'); continue; }
            const url = await FichasExtras.guardarImagem(a);
            st.inv.imgs = (st.inv.imgs || []).concat([url]).slice(0, 9);
          }
        } catch (er) { aviso((er && er.message) || 'Não deu para usar esta imagem.'); }
        pintar();
      });
      const nome = q(corpo, '[data-wzt="nome"]'); if (nome) nome.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); irPasso(1); } };
      qa(corpo, '[data-gtxt]').forEach(i => i.oninput = () => { st.graus[+i.dataset.gtxt].txt = i.value; });
      // (lote 243) o combo, o modelo e o "Escrever sozinho"
      qa(corpo, '[data-wzs]').forEach(sl => sl.onchange = () => { const k2 = sl.dataset.wzs; st.combo = Object.assign({ t: 1 }, st.combo || {}); if (k2 === 'comboc') st.combo.c = sl.value; else if (k2 === 'comboel') st.combo.el = sl.value; else st.combo.t = +sl.value; if (!st.combo.c && !st.combo.el) st.combo = st.combo.txt ? st.combo : null; pintarLado(); });
      qa(corpo, '[data-wzmod]').forEach(b => b.onclick = () => {
        const mo = Hh.norm(JSON.parse(JSON.stringify(Hh.MODELOS[+b.dataset.wzmod]))), sp = mo.sp || {};
        Object.assign(st, { nome: mo.nome, desc: mo.desc || '', tipo: mo.tipo, el: mo.el || '', td: mo.td || '', ic: mo.ic || '', man: mo.man || 0, gat: mo.gat || '', rec: mo.rec ? Object.assign({}, mo.rec) : null,
          custo: mo.custo ? Object.assign({}, mo.custo) : null, m: sp.m || 'si', al: sp.al || 6, f: sp.f || '', r: sp.r || 1, q: sp.q || 'i', d: sp.d || 1, cu: sp.cu || 1, c: (sp.c || []).map(c => c.slice()),
          cad: sp.cad ? Object.assign({}, sp.cad) : null, z: sp.z ? Object.assign({}, sp.z) : st.z, mv: sp.mv ? Object.assign({}, sp.mv) : st.mv, arm: sp.arm ? Object.assign({ jt: 0 }, sp.arm) : st.arm, arr: sp.arr ? Object.assign({ v: 0 }, sp.arr) : st.arr, ge: sp.ge ? JSON.parse(JSON.stringify(sp.ge)) : st.ge, tg: sp.tg || '', tc: sp.tc || '' });
        st.ef = new Set(Hh.efeitos(mo).map(x => ({ dano: 'dano', cura: 'cura', condicao: 'cond', invocacao: 'inv', transformacao: 'tf', zona: 'zona', mover: 'mover', especial: 'esp', sobrevida: 'sv', armadilha: 'arm', arremesso: 'arr', golpe: 'ge' }[x])).filter(Boolean));
        miraTocada = true; pintar('[data-wzt="nome"]');
      });
      const au = q(corpo, '[data-wzauto]'); if (au) au.onclick = () => { st.desc = Hh.descAuto(ler(), R_()); const d = q(corpo, '[data-wzt="desc"]'); if (d) d.value = st.desc; pintarLado(); };
      qa(corpo, '[data-ce]').forEach(s => s.onchange = () => { st.c[+s.dataset.ce][2] = s.value; pintarLado(); });
      qa(corpo, '[data-cq]').forEach(s => s.onchange = () => { st.c[+s.dataset.cq][3] = s.value; pintarLado(); });
      qa(corpo, '[data-cx]').forEach(b => b.onclick = () => { st.c.splice(+b.dataset.cx, 1); pintar('[data-coutra]'); });
      const co = q(corpo, '[data-coutra]'); if (co) co.onchange = () => { if (co.value) { st.c.push([co.value, 1, '', BUFFS.includes(co.value) ? 's' : 'a']); pintar('[data-coutra]'); } };
      qa(corpo, '[data-cmb]').forEach(sl => sl.onchange = () => { const m = st.custo && st.custo.mais && st.custo.mais[+sl.dataset.cmb]; if (m) { m.b = sl.value; pintar(`[data-cmb="${sl.dataset.cmb}"]`); } });      // (lote 329)
      // (lote 432) as ações da invocação: editar (uma janela por cima), guardar na Oficina, tirar, trazer
      const AC = () => st.inv.acoes || [];
      qa(corpo, '[data-acx]').forEach(b => b.onclick = () => { st.inv.acoes = AC().filter((y, i) => i !== +b.dataset.acx); pintar(); });
      qa(corpo, '[data-aced]').forEach(b => b.onclick = () => { const i = +b.dataset.aced, y = AC()[i]; if (!y) return; editor(null, y.h, novo => { const c = Object.assign({}, novo); delete c.m; st.inv.acoes = AC().map((z, j) => (j === i ? { g: z.g, h: c } : z)); pintar(); }, false, { acao: true }); });
      qa(corpo, '[data-acbib]').forEach(b => b.onclick = () => { const y = AC()[+b.dataset.acbib]; if (!y) return; y.h.m = 'hm_' + rnd(); y.h.autor = 'mestre'; porBib(bibDe().concat([Hh.molde(y.h)])); save(); pintar(); aviso('“' + y.h.nome + '” está na Oficina.'); });
      const acof = q(corpo, '[data-acof]'); if (acof) acof.onchange = () => { const mo = bibDe().find(b => b.id === acof.value); if (mo) { st.inv.acoes = AC().concat([{ g: 0, h: Object.assign(Hh.copia(mo), { custo: undefined }) }]).slice(0, Hh.LIM_ACOES); pintar(); } };
      { const cx = q(corpo, '[data-wznt]'); if (cx) window.TC.musica.editorSeq(cx, st, r => { st.nt = r.nt; st.nf = r.nf; pintarLado(); }); const ab = q(corpo, '[data-wzntabre]'); if (ab) ab.onclick = () => { notasAbertas = true; pintar('[data-mus="pb"]'); }; }
      { const sg = q(corpo, '[data-wzsug]'); if (sg) sg.onclick = () => { st.custo.v = +sg.dataset.wzsug; if (st.custo.ate && st.custo.ate <= st.custo.v) delete st.custo.ate; pintar(); }; }
      const zf = q(corpo, '[data-zfx]'); if (zf) zf.onchange = () => { st.z.fx = zf.value; pintar('[data-zfx]'); };
      corpo.querySelectorAll('[data-corlivre]').forEach(i => { i.onchange = () => { if (i.dataset.corlivre === 'zcor') st.z.cor = i.value; else st.cor = i.value; pintar(); }; });      // (lote 426)
      corpo.querySelectorAll('[data-zregua]').forEach(i => { i.oninput = () => { const v = +i.value; if (v === 100) delete st.z[i.dataset.zregua]; else st.z[i.dataset.zregua] = v; }; i.onchange = () => pintarLado(); });
      qa(corpo, '[data-gabre]').forEach(b => b.onclick = () => { gAbertos = +b.dataset.gabre + 1; pintar(`[data-gtxt="${gAbertos - 1}"]`); });
      qa(corpo, '[data-gfecha]').forEach(b => b.onclick = () => { const i = +b.dataset.gfecha; st.graus[i] = { pts: Math.max(PTS0[i], i ? st.graus[i - 1].pts + 1 : 1), txt: '', nome: '', ct: null, mais: {}, sp: {}, c: [], tira: [] }; gAbertos = i; pintar(`[data-gabre="${i}"]`); });
      const oa = q(corpo, '[data-odabre]'); if (oa) oa.onclick = () => { odAberto = true; pintar('[data-wzt="odtxt"]'); };
      qa(corpo, '[data-spigual]').forEach(b => b.onclick = () => { passoDe(b.dataset.spigual).sp = {}; pintar(); });
      // (lote 244) as condições de cada grau
      qa(corpo, '[data-gtira]').forEach(b => b.onclick = () => { const P = passoDe(b.dataset.gtira), v = b.dataset.v; P.tira = P.tira.includes(v) ? P.tira.filter(x => x !== v) : [...P.tira, v]; pintar(); });
      qa(corpo, '[data-gcadd]').forEach(sl => sl.onchange = () => { if (!sl.value) return; const P = passoDe(sl.dataset.gcadd); P.c.push([sl.value, 1, null, BUFFS.includes(sl.value) ? 's' : 'a']); pintar(); });
      qa(corpo, '[data-gcq]').forEach(sl => sl.onchange = () => { passoDe(sl.dataset.gcq).c[+sl.dataset.j][3] = sl.value; });
      qa(corpo, '[data-gcx]').forEach(b => b.onclick = () => { passoDe(b.dataset.gcx).c.splice(+b.dataset.j, 1); pintar(); });
      const of = q(corpo, '[data-odfecha]'); if (of) of.onclick = () => { odAberto = false; pintar('[data-odabre]'); };
      // (lote 226) copiar de uma árvore: o editor se preenche (e dá para mudar tudo antes de salvar)
      const bc = q(corpo, '[data-hcopiar]');
      if (bc) bc.onclick = () => {
        const box = q(corpo, '[data-hcopiar-box]'); box.hidden = !box.hidden; if (box.hidden) return;
        const arvs = arvoresComNos();
        box.innerHTML = `<div class="hb-l" style="margin-top:6px"><label class="f"><span class="eyebrow">Árvore</span><select data-ca>${arvs.map(a => `<option value="${e(a.id)}">${e(a.nome)} (${e(NOME_CAT[a.categoria] || a.categoria)})</option>`).join('')}</select></label>
          <label class="f"><span class="eyebrow">Habilidade</span><select data-cn></select></label><span style="align-self:end"><button type="button" class="mini primary" data-cok>Copiar</button></span></div>`;
        const nos = () => { const a = arvs.find(x => x.id === q(box, '[data-ca]').value); q(box, '[data-cn]').innerHTML = (a ? a.nodes : []).filter(n => n && n.nome).map(n => `<option value="${e(n.id)}">${e(n.nome)}</option>`).join(''); };
        q(box, '[data-ca]').onchange = nos; nos();
        q(box, '[data-cok]').onclick = () => {
          const a = arvs.find(x => x.id === q(box, '[data-ca]').value), n = a && a.nodes.find(x => x.id === q(box, '[data-cn]').value); if (!n) return;
          const c = daArvore(a, n); fechar();
          editor(pc, Object.assign(c, { id: h.id, m: h.m, autor: h.autor }), aoSalvar, naBib);
        };
      };
    }
    function salvar(rascunho) {
      if (rascunho !== true) st.rasc = false;            // (lote 243) terminar pelo "Criar" tira a marca de rascunho
      const x = ler();
      if (!x.nome) { irPasso(0); return; }
      // (lote 550) uma condição pela metade não some calada
      // (lote 564) a busca e a fusão pela metade
      { const c = st.ct, f = !st.rasc && c && (c.bu && !Ca.normBu(c.bu) ? 'Escolha o que ela busca no deck, ou desligue o truque “Busca no deck”.' : c.ul && c.ul.bu && !Ca.normBu(c.ul.bu) ? 'Escolha o que o último suspiro busca, ou marque “Não”.' : c.fu && c.fu.length < 2 ? 'A fusão precisa de duas invocações, ou desligue o truque “Fusão”.' : ''); if (f) { const p = PS.findIndex(y => y[0] === 'truques'); if (p >= 0) irPasso(p); const er = v('[data-herro]'); er.textContent = f; er.hidden = false; return; } }
      if (!st.rasc && seL().some(y => !Cd.linha(y, seTp()))) { const p = PS.findIndex(y => y[0] === (st.ct ? 'truques' : 'custo')); if (p >= 0) irPasso(p); const er = v('[data-herro]'); er.textContent = 'Falta completar uma condição do “Fica melhor se…”, ou tire ela no ×.'; er.hidden = false; return; }
      if (x.cj && x.cj.l.length < 2 && !st.rasc) { irPasso(PS.findIndex(y => y[0] === 'combo')); const er = v('[data-herro]'); er.textContent = 'Escolha pelo menos 2 cartas.'; er.hidden = false; return; }
      if (!x.autor) x.autor = mestra() ? 'mestre' : 'jogador';
      const novo = Hh.norm(x);
      fechar();
      aoSalvar(novo);
    }
    v('.wz').addEventListener('click', ev => { const b = ev.target.closest('.wz-passos [data-ir], .wz-sech[data-ir]'); if (b) irPasso(+b.dataset.ir); });
    bModo.onclick = () => { emLista = !emLista; try { localStorage.setItem(K_LISTA, emLista ? '1' : '0'); } catch (_) { /* só nesta janela */ } pintar(); };
    v('[data-wzvolta]').onclick = () => irPasso(passo - 1);
    v('[data-wzvai]').onclick = () => (passo === PS.length - 1 ? salvar() : irPasso(passo + 1));
    const s2 = v('[data-hok2]'); if (s2) s2.onclick = salvar;
    pintar();
    if (o5 && o5.passo) { const i = PS.findIndex(x => x[0] === o5.passo); if (i > 0) irPasso(i); }      // (lote 507) aberto pela Balança
    // (lote 241) clicar fora pergunta antes de fechar; "Salvar e fechar" guarda até onde foi (sem nome, vira "Rascunho")
    const ini = JSON.stringify(ler());
    if (typeof guardar === 'function') guardar({ sujo: () => JSON.stringify(ler()) !== ini, salvar: () => { if (!String(st.nome || '').trim()) st.nome = 'Rascunho'; st.rasc = true; salvar(true); } });
  }

  /* ---------- gravar ---------- */
  const foto = () => ({ bib: bibDe(), pcs: (S.personagens || []).map(pc => [pc.id, JSON.parse(JSON.stringify(pc.habilidades || null)), JSON.parse(JSON.stringify((pc.estado && pc.estado.hab) || null))]) });
  function voltarFoto(f) {
    if (mestra()) porBib(f.bib);
    for (const [id, hb, pg] of f.pcs) { const pc = pcDe(id); if (!pc) continue; pc.habilidades = hb || []; if (pc.estado) { if (pg) pc.estado.hab = pg; else delete pc.estado.hab; } }
    save(); renderFicha();
  }
  // salvar uma habilidade da ficha (nova ou editada); a da biblioteca (m) muda em todas as fichas, se quem mestra edita
  function salvarNaFicha(pc, novo) {
    const f0 = foto(), l = lista(pc), i = l.findIndex(x => x.id === novo.id);
    let n = 0;
    if (mestra() && novo.m && novo.autor !== 'jogador') {
      const mo = H().molde(novo); porBib(bibDe().filter(b => b.id !== mo.id).concat([mo]));
      if (i < 0) l.push(novo); else l[i] = novo; gravarLista(pc, l);
      n = espalhar(mo);
    } else {
      if (i < 0) l.push(novo); else l[i] = novo; gravarLista(pc, l);
      if (mestra() && !novo.m && novo.autor === 'mestre') {      // a habilidade nova de quem mestra entra na biblioteca
        const c = lista(pc), j = c.findIndex(x => x.id === novo.id); c[j].m = 'hm_' + rnd(); gravarLista(pc, c);
        porBib(bibDe().concat([H().molde(c[j])]));
      }
    }
    conferir(); save(); renderFicha();
    aviso('“' + novo.nome + '” ' + (i < 0 ? 'entrou na ficha' : 'foi salva') + (n > 1 ? ' (mudou em ' + n + ' fichas)' : '') + '.', () => voltarFoto(f0));
  }
  function dar(pc, mo) {
    const f0 = foto(), l = lista(pc); if (l.some(h => h.m === mo.id)) return;
    l.push(H().copia(mo)); gravarLista(pc, l); save(); renderFicha();
    aviso('“' + mo.nome + '” entrou na ficha de ' + (pc.nome || 'o personagem') + '.', () => voltarFoto(f0));
  }

  /* (lote 507) a Balança: troca uma habilidade (na ficha, ou na Oficina sem ficha), com Desfazer, e abre o criador numa tela */
  function trocar(pc, nova, texto, depois) {
    const f0 = foto(); let n = 0;
    if (pc) { const l = lista(pc), i = l.findIndex(x => x.id === nova.id); if (i < 0) return; l[i] = nova; gravarLista(pc, l); }
    const mid = pc ? nova.m : nova.id;
    if (mestra() && mid && bibDe().some(b => b.id === mid) && nova.autor !== 'jogador') { const mo = H().molde(Object.assign({}, nova, { m: mid })); porBib(bibDe().map(b => (b.id === mid ? mo : b))); n = espalhar(mo); }
    save(); renderFicha(); aviso(texto + (n > 1 ? ' (em ' + n + ' fichas)' : ''), () => { voltarFoto(f0); if (depois) depois(); });
  }
  function abrirEm(pc, hid, passo, depois) {
    const h = pc ? lista(pc).find(x => x.id === hid) : bibDe().find(x => x.id === hid); if (!h) return;
    editor(pc, pc ? h : Object.assign({}, h, { m: h.id }), novo => { if (pc) salvarNaFicha(pc, novo); else trocar(null, H().molde(Object.assign(novo, { m: h.id })), '“' + novo.nome + '” foi salva.'); if (depois) depois(); }, null, { passo });
  }
  /* ---------- a biblioteca (janela) ---------- */
  function biblioteca(pcAtual) {
    const ex = X(), Hh = H(); if (!ex || !Hh || !mestra()) return;
    conferir();
    const filtro = pagHost ? filtroPag : filtroJan;
    const vinsT = [...new Set(nomesDe('raca').concat(nomesDe('classe')).concat(bibDe().map(b => b.vin).filter(Boolean)))];
    const corpo = `
      <div class="hb-abas" role="tablist"><button type="button" role="tab" class="hb-aba on" data-oaba="h" aria-selected="true">Habilidades</button><button type="button" role="tab" class="hb-aba" data-oaba="rc" aria-selected="false">Raças e classes</button>${window.FichasCartas ? '<button type="button" role="tab" class="hb-aba" data-oaba="ct" aria-selected="false">Cartas</button>' : ''}${window.FichasBalanca ? '<button type="button" role="tab" class="hb-aba" data-oaba="bal" aria-selected="false">Balança</button>' : ''}</div>
      <div data-opainel="ct" hidden></div>
      <div data-opainel="bal" hidden></div>
      <div data-opainel="rc" hidden></div>
      <div data-opainel="h">
      <div class="hb-filtros">
        <input type="search" data-fq placeholder="Procurar pelo nome" autocomplete="off">
        <select data-fvin><option value="">Raça ou classe: todas</option><option value="-">Especiais (sem raça nem classe)</option>${vinsT.map(n => `<option>${e(n)}</option>`).join('')}</select>
        <select data-fef><option value="">Efeito: todos</option>${opts(Hh.EFEITOS, '')}</select>
        <select data-fau><option value="">Autor: todos</option><option value="mestre">Mestre</option><option value="jogador">Jogador</option></select>
        <select data-fras><option value="">Todas</option><option value="1">Só os rascunhos</option></select>
        ${Hh.HF_TIPOS ? `<select data-ftp><option value="">Tipo: todos</option>${Hh.HF_TIPOS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <select data-fel><option value="">Elemento: todos</option>${Hh.ELEMS.map(k => `<option value="${k}">${e((R_() && R_().ELEM_INFO && R_().ELEM_INFO[k] && R_().ELEM_INFO[k].nome) || k)}</option>`).join('')}</select>
        <select data-fg><option value="">Efeito especial: todos</option>${Hh.HF_GRUPOS().map(g => `<option>${e(g)}</option>`).join('')}</select>
        <select data-fo><option value="">Origem: todas</option>${Hh.HF_ORIGENS.filter(x => x[0] !== 'arvore').map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <button type="button" class="mini hf-fav" data-ffav aria-pressed="false" title="Mostrar só as favoritas">★ Favoritas</button>` : ''}
        <button type="button" class="mini" data-bregua title="Os números da régua: o dano e o custo de cada tier (o semáforo e a prévia do editor usam)">Régua…</button>
      </div>
      <div data-blista class="hb-bib"></div>
      <div class="modalacts"><button type="button" class="primary" data-bnova>+ Nova habilidade</button><span data-bfalta>${window.FichasFalta ? FichasFalta.botao() : ''}</span></div></div>
      ${pagHost ? '' : '<div class="modalacts"><span style="margin-left:auto"><button type="button" data-jcancela>Fechar</button></span></div>'}`;
    // (lote 228) no Preparar → Habilidades, a Oficina é a página inteira (e não uma janela)
    const { m, fechar } = pagHost ? (() => { pagHost.innerHTML = `<div class="panel hb-pagina"><div class="hd"><span class="eyebrow">Oficina de habilidades</span><span class="hint" style="margin-left:8px">crie as habilidades e dê aos personagens; as raças e as classes ficam na segunda aba</span></div><div class="bd">${corpo}</div></div>`; return { m: pagHost, fechar: () => {} }; })()
      : ex.janela('Oficina de habilidades', corpo, 800);
    qa(m, '[data-oaba]').forEach(b => b.onclick = () => {
      qa(m, '[data-oaba]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
      qa(m, '[data-opainel]').forEach(p => { p.hidden = p.dataset.opainel !== b.dataset.oaba; });
      abaOf = b.dataset.oaba; if (abaOf === 'ct') window.FichasCartas.mostrar(q(m, '[data-opainel="ct"]'), pcAtual, () => { fechar(); });      // (lote 526)
      if (b.dataset.oaba === 'bal') window.FichasBalanca.mostrar(q(m, '[data-opainel="bal"]'), pcAtual);      // (lote 507)
      if (b.dataset.oaba === 'rc') racasEClasses(q(m, '[data-opainel="rc"]'), nome => { q(m, '[data-oaba="h"]').click(); q(m, '[data-fvin]').value = nome; filtro.vin = nome; pintar(); });
    });
    const pintar = () => {
      if (window.FichasFalta) { const z = q(m, '[data-bfalta]'); if (z) { z.innerHTML = FichasFalta.botao(); FichasFalta.ligar(z, () => pintar()); } }
      const quem = {}; for (const pc of S.personagens || []) for (const h of lista(pc)) if (h.m) (quem[h.m] = quem[h.m] || []).push(pc.nome || '?');
      const favs = Hh.hfFavs ? Hh.hfFavs() : new Set();
      const b = bibDe().filter(x => (!filtro.q || Hh.hfDados({ nome: x.nome, desc: x.desc, vin: x.vin }).n.includes(String(filtro.q).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()))
        && (!filtro.vin || (filtro.vin === '-' ? !x.vin : x.vin === filtro.vin)) && (!filtro.ef || Hh.efeitos(x).includes(filtro.ef)) && (!filtro.autor || x.autor === filtro.autor) && (!filtro.ras || x.rasc)
        && (!Hh.hfPassa || Hh.hfPassa(Object.assign(Hh.hfDados(Object.assign({}, x, { m: x.id })), { n: '' }), { tp: filtro.tp, el: filtro.el, g: filtro.g, o: filtro.o, fav: filtro.fav }, favs)))
        .sort((a, c) => a.nome.localeCompare(c.nome, 'pt'));
      q(m, '[data-blista]').innerHTML = b.map(x => `<div class="hb-bl"><div>${Hh.hfEstrela ? Hh.hfEstrela({ m: x.id }) : ''}${icHtml(x)}<b>${e(x.nome)}</b> ${chips(x)}<div class="hint">${e(Hh.resumo(x, 0) || x.desc.slice(0, 120))}</div>${quem[x.id] ? `<div class="hint">Com: ${e(quem[x.id].join(', '))}</div>` : ''}</div>
        <span class="hb-bacts">${pcAtual && podeEd(pcAtual) && !lista(pcAtual).some(h => h.m === x.id) ? `<button type="button" class="mini primary" data-bdar="${e(x.id)}">Dar a ${e(pcAtual.nome || 'este')}</button>` : ''}
        <button type="button" class="mini" data-bed="${e(x.id)}">Editar</button><button type="button" class="mini" data-bdup="${e(x.id)}" title="Faz uma cópia para virar outra (ex.: Bola de Fogo → Bola de Gelo)">Duplicar</button><button type="button" class="mini danger" data-bx="${e(x.id)}">Apagar</button></span></div>`).join('')
        || '<div class="hint">Nenhuma habilidade com esses filtros.</div>';
      qa(m, '[data-blista] [data-hfav]').forEach(st => st.onclick = ev => { ev.preventDefault(); Hh.hfAlternar(st.dataset.hfav); pintar(); });   // (lote 340) favoritar
      qa(m, '[data-bdar]').forEach(bt => bt.onclick = () => { const x = bibDe().find(y => y.id === bt.dataset.bdar); if (x) { dar(pcAtual, x); pintar(); } });
      qa(m, '[data-bed]').forEach(bt => bt.onclick = () => { const x = bibDe().find(y => y.id === bt.dataset.bed); if (!x) return; fechar();
        editor(null, Object.assign({}, x, { m: x.id }), novo => { const f0 = foto(), mo = Hh.molde(Object.assign(novo, { m: x.id })); porBib(bibDe().map(y => (y.id === mo.id ? mo : y))); const n = espalhar(mo); save(); renderFicha();
          aviso('“' + mo.nome + '” foi salva' + (n ? ' (mudou em ' + (n === 1 ? '1 ficha' : n + ' fichas') + ')' : '') + '.', () => voltarFoto(f0)); biblioteca(pcAtual); }); });
      // (lote 243) duplicar: a cópia entra na biblioteca e abre no editor
      qa(m, '[data-bdup]').forEach(bt => bt.onclick = () => {
        const x = bibDe().find(y => y.id === bt.dataset.bdup); if (!x) return;
        const f0 = foto(), c = Hh.molde(Object.assign(JSON.parse(JSON.stringify(x)), { id: 'hb_' + rnd(), nome: (x.nome + ' (cópia)').slice(0, 80) }));
        porBib(bibDe().concat(c)); save(); pintar();
        aviso('“' + c.nome + '” foi criada. Clique em Editar para mudar o que quiser.', () => voltarFoto(f0));
      });
      qa(m, '[data-bx]').forEach(bt => bt.onclick = () => {
        const x = bibDe().find(y => y.id === bt.dataset.bx); if (!x) return;
        const n = (quem[x.id] || []).length;
        if (bt.dataset.certeza !== '1') { bt.dataset.certeza = '1'; bt.textContent = n ? 'Apagar mesmo? (fica nas ' + n + ' fichas)' : 'Clique de novo para apagar'; return; }
        const f0 = foto(); porBib(bibDe().filter(y => y.id !== x.id)); save(); pintar();
        aviso('“' + x.nome + '” saiu da biblioteca.' + (n ? ' Nas fichas, ela continua.' : ''), () => voltarFoto(f0));
      });
    };
    q(m, '[data-fq]').oninput = ev => { filtro.q = ev.target.value; pintar(); };
    q(m, '[data-fvin]').onchange = ev => { filtro.vin = ev.target.value; pintar(); };
    q(m, '[data-fef]').onchange = ev => { filtro.ef = ev.target.value; pintar(); };
    q(m, '[data-fau]').onchange = ev => { filtro.autor = ev.target.value; pintar(); };
    q(m, '[data-fras]').onchange = ev => { filtro.ras = ev.target.value === '1'; pintar(); };   // (lote 243)
    // (lote 340) tipo, elemento, efeito especial, origem e só as favoritas
    for (const [sel, k] of [['[data-ftp]', 'tp'], ['[data-fel]', 'el'], ['[data-fg]', 'g'], ['[data-fo]', 'o']]) { const el = q(m, sel); if (el) { el.value = filtro[k] || ''; el.onchange = ev => { filtro[k] = ev.target.value; pintar(); }; } }
    { const bf = q(m, '[data-ffav]'); if (bf) { const pinta = () => { bf.classList.toggle('on', !!filtro.fav); bf.setAttribute('aria-pressed', String(!!filtro.fav)); }; pinta(); bf.onclick = () => { filtro.fav = !filtro.fav; pinta(); pintar(); }; } }
    q(m, '[data-bregua]').onclick = () => editarRegua();
    q(m, '[data-bnova]').onclick = () => { fechar(); editor(null, null, novo => { const f0 = foto(); novo.autor = 'mestre'; const mo = Hh.molde(novo); porBib(bibDe().concat([mo])); save(); renderFicha(); aviso('“' + mo.nome + '” entrou na biblioteca.', () => voltarFoto(f0)); biblioteca(pcAtual); }); };
    pintar();
    if (abaOf === 'ct' && window.FichasCartas) q(m, '[data-oaba="ct"]').click(); else abaOf = 'h';
    if (pagHost) { q(m, '[data-fq]').value = filtro.q; q(m, '[data-fvin]').value = filtro.vin; q(m, '[data-fef]').value = filtro.ef; q(m, '[data-fau]').value = filtro.autor; }
  }
  const filtroJan = { q: '', vin: '', ef: '', autor: '', tp: '', el: '', g: '', o: '', fav: false };          // (lote 340: lembrado entre aberturas)
  /* (lote 228) a página da Oficina (fichas/?habilidades, a aba Habilidades do Preparar) */
  let pagHost = null, abaOf = 'h';      // (lote 526) a aba Cartas fica aberta depois de salvar
  const filtroPag = { q: '', vin: '', ef: '', autor: '', tp: '', el: '', g: '', o: '', fav: false };
  /* (lote 243) A régua: o dano (atributo × multiplicador + soma) e o custo (de–até) de cada tier. O mestre muda; vale para o
     semáforo e a prévia do editor, em todas as fichas (cfg.regua). "Voltar à aprovada" põe os números de antes. */
  function editarRegua() {
    const ex = X(), Hh = H(); if (!ex || !Hh || !mestra()) return;
    const r = Hh.normRegua(reguaAtual());
    const linha = i => `<tr><th>${Hh.ROM[i]} <small>${e(r[i].n)}</small></th><td><input type="number" step="0.1" min="0" max="10" data-rg="${i}a" value="${r[i].a}"></td><td><input type="number" min="-50" max="99" data-rg="${i}b" value="${r[i].b}"></td>
      <td><input type="number" min="0" max="99" data-rg="${i}cmin" value="${r[i].cmin}"></td><td><input type="number" min="0" max="99" data-rg="${i}cmax" value="${r[i].cmax}"></td></tr>`;
    const { m, fechar } = ex.janela('Régua das habilidades', `<p class="hint" style="margin-top:0">Dano = atributo × multiplicador + soma. O custo é de quanto a quanto (na Mana). Numa área, a régua pede um pouco mais.</p>
      <table class="hb-regua"><thead><tr><th>Tier</th><th>× atributo</th><th>+ soma</th><th>Custo de</th><th>até</th></tr></thead><tbody>${[1, 2, 3, 4, 5].map(linha).join('')}</tbody></table>
      <div class="modalacts"><button type="button" data-rgvolta>Voltar à aprovada</button><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-rgok>Salvar</button></span></div>`, 560);
    q(m, '[data-rgvolta]').onclick = () => { const a = Hh.normRegua(null); for (let i = 1; i <= 5; i++) for (const k of ['a', 'b', 'cmin', 'cmax']) q(m, `[data-rg="${i}${k}"]`).value = a[i][k]; };
    q(m, '[data-rgok]').onclick = () => {
      const nova = [null]; for (let i = 1; i <= 5; i++) { const o = {}; for (const k of ['a', 'b', 'cmin', 'cmax']) o[k] = Number(q(m, `[data-rg="${i}${k}"]`).value); nova.push(o); }
      const antes = S.cfg && S.cfg.regua ? JSON.parse(JSON.stringify(S.cfg.regua)) : null;
      S.cfg = Object.assign({}, S.cfg, { regua: Hh.normRegua(nova) }); save(); fechar();
      aviso('A régua foi salva.', () => { if (antes) S.cfg.regua = antes; else delete S.cfg.regua; save(); });
    };
  }
  function pagina(host) {
    if (!host) return;
    if (!mestra()) { pagHost = null; host.innerHTML = '<div class="panel"><div class="bd"><p class="hint">A Oficina de habilidades é de quem mestra.</p></div></div>'; return; }
    const ocupado = host.firstChild && (host.contains(document.activeElement) || document.querySelector('.modal'));
    pagHost = host; if (ocupado) return;
    biblioteca(null);
  }

  /* ---------- (lote 226) as raças e as classes, na Oficina ----------
     Todas as raças e classes da biblioteca de árvores, com a barra e quantas habilidades da Oficina são delas. "+ Classe"
     e "+ Raça" criam uma nova do zero, com um painel simples nas Cenas (a barra, o teto e os botões "como enche"). As
     de antes têm painel próprio (feito à mão); delas, só a lista. */
  function gravarArvores(b) {
    S.bib = b;
    if (naMesa()) { if (M().gravarArvores) M().gravarArvores(b); }
    save(); renderFicha();
  }
  function racasEClasses(host, verHabs) {
    const bib = S.bib && Array.isArray(S.bib.arvores) ? S.bib : { arvores: [] };
    const contas = {}; for (const b of bibDe()) if (b.vin) contas[b.vin] = (contas[b.vin] || 0) + 1;
    const lista = bib.arvores.filter(a => a && (a.categoria === 'raca' || a.categoria === 'classe')).sort((a, b) => (a.categoria === b.categoria ? 0 : a.categoria === 'classe' ? -1 : 1) || String(a.nome).localeCompare(String(b.nome), 'pt'));
    const barra = a => { try { const d = TC.barras && TC.barras.defDaArvore(a); return d ? d.nome + ' (' + (d.min || 0) + ' a ' + d.max + (d.inicio != null ? ', começa em ' + d.inicio : '') + ')' : 'sem barra'; } catch (_) { return ''; } };
    const linha = a => `<div class="hb-bl"><div><b>${e(a.nome)}</b> <span class="hb-chip">${a.categoria === 'classe' ? 'Classe' : 'Raça'}</span>${a.especial ? ' <span class="hb-chip hb-rara" title="Classe especial: rara na história">✦ Especial</span>' : ''}${a.barraDef && a.barraDef.simples ? ' <span class="hb-chip hb-mestre">Nova (Oficina)</span>' : ''}
        <div class="hint">Barra: ${e(barra(a))}${a.barraDef && a.barraDef.simples ? '' : ' · painel próprio'}</div></div>
      <span class="hb-bacts"><button type="button" class="mini" data-rcver="${e(a.nome)}">Habilidades (${contas[a.nome] || 0})</button><button type="button" class="mini" data-rced="${e(a.id)}">Editar</button>${contas[a.nome] ? `<button type="button" class="mini" data-rctr="${e(a.id)}" title="Passar todas as habilidades desta para outra raça ou classe">Transferir tudo…</button>` : ''}</span></div>`;
    host.innerHTML = `<p class="hint" style="margin-top:0">Todas podem ser editadas (nas de antes, a barra fica como está). Uma nova, criada aqui, já aparece para equipar na ficha (Skills → Árvores equipadas), cria a barra dela e tem um painel simples nas Cenas. Mecânica especial (cartas, caudas, posturas) é pedida ao Claude.</p>
      <div class="hb-bib">${lista.map(linha).join('') || '<div class="hint">Nenhuma raça ou classe.</div>'}</div>
      <div class="modalacts"><button type="button" class="primary" data-rcnova="classe">+ Classe</button><button type="button" data-rcnova="raca">+ Raça</button></div>`;
    qa(host, '[data-rcver]').forEach(b => b.onclick = () => verHabs(b.dataset.rcver));
    qa(host, '[data-rcnova]').forEach(b => b.onclick = () => formRC(host, null, b.dataset.rcnova, verHabs));
    qa(host, '[data-rced]').forEach(b => b.onclick = () => formRC(host, bib.arvores.find(a => a.id === b.dataset.rced), null, verHabs));
    qa(host, '[data-rctr]').forEach(b => b.onclick = () => transferirTudo(host, bib.arvores.find(a => a.id === b.dataset.rctr), lista, verHabs));
  }
  /* (lote 247) Passar as habilidades de uma raça ou classe para outra: na biblioteca e em todas as fichas, o "De quem é"
     (vin) troca, e a categoria segue a do destino. Os pontos de uso ficam (o id de cada habilidade não muda). */
  function trocarVin(de, para, cat) {
    let n = 0; const mexe = h => { if (h && h.vin === de) { h.vin = para; if (cat) h.cat = cat; n++; return true; } return false; };
    const b = bibDe(); if (b.some(mexe)) porBib(b);
    for (const pc of S.personagens || []) { const l = lista(pc); let m = false; for (const h of l) m = mexe(h) || m; if (m) gravarLista(pc, l); }
    return n;
  }
  function transferirTudo(host, a0, todas, verHabs) {
    if (!a0) return;
    const n = bibDe().filter(h => h.vin === a0.nome).length, outros = todas.filter(a => a.id !== a0.id);
    host.innerHTML = `<div class="hb-ed"><fieldset><legend>Transferir tudo de ${e(a0.nome)}</legend>
      <p>As <b>${n}</b> habilidades de <b>${e(a0.nome)}</b> passam a ser da raça ou classe que você escolher, na biblioteca e em todas as fichas. ${e(a0.nome)} fica sem habilidades (e continua existindo).</p>
      <label class="f"><span class="eyebrow">Passar para</span><select data-trpara><option value="">— escolha —</option>${outros.map(a => `<option value="${e(a.id)}">${e(a.nome)} (${a.categoria === 'classe' ? 'Classe' : 'Raça'})</option>`).join('')}</select></label>
      </fieldset><p class="hint itjerro" data-rerro hidden></p>
      <div class="modalacts"><button type="button" data-rvolta>Voltar</button><span style="margin-left:auto"><button type="button" class="primary" data-trok>Transferir</button></span></div></div>`;
    q(host, '[data-rvolta]').onclick = () => racasEClasses(host, verHabs);
    q(host, '[data-trok]').onclick = () => {
      const d = outros.find(a => a.id === q(host, '[data-trpara]').value), err = q(host, '[data-rerro]');
      if (!d) { err.textContent = 'Escolha para onde vão as habilidades.'; err.hidden = false; return; }
      const f0 = foto(), k = trocarVin(a0.nome, d.nome, d.categoria === 'raca' ? 'raca' : 'classe');
      save(); renderFicha();
      aviso(`${k} ${k === 1 ? 'habilidade passou' : 'habilidades passaram'} de ${a0.nome} para ${d.nome}.`, () => voltarFoto(f0));
      racasEClasses(host, verHabs);
    };
  }
  function formRC(host, a0, cat, verHabs) {
    const antiga = !!(a0 && !(a0.barraDef && a0.barraDef.simples));   // (lote 247) as de antes: o nome, a cor e a Vida; a barra é feita à mão
    const bd = (a0 && a0.barraDef) || { nome: '', max: cat === 'raca' ? 5 : 20, inicio: cat === 'raca' ? 5 : 4, teto: cat === 'raca' ? '' : '6', comb: cat === 'raca' ? 'fica' : 'inicio', ganhos: [] };
    const c = a0 ? a0.categoria : cat, gs = (bd.ganhos || []).concat([{}, {}, {}, {}]).slice(0, Math.max(4, (bd.ganhos || []).length + 1));
    host.innerHTML = `<div class="hb-ed"><fieldset><legend>${a0 ? 'Editar: ' + e(a0.nome) : c === 'classe' ? 'Classe nova' : 'Raça nova'}</legend>
      <div class="hb-l"><label class="f"><span class="eyebrow">Nome</span><input data-rn maxlength="40" value="${e(a0 ? a0.nome : '')}" placeholder="${c === 'classe' ? 'ex.: Pistoleiro' : 'ex.: Antro Raposa'}"></label>
        <label class="f"><span class="eyebrow">Cor</span><input type="color" data-rcor value="${e(bd.cor || '#9fb4c8')}"></label></div>
      ${c === 'raca' ? `<div class="hb-l"><label class="f"><span class="eyebrow">Vida inicial (a base da raça)</span><input type="number" min="1" max="200" data-rvida value="${a0 && a0.vidaBase ? a0.vidaBase : 30}"></label>
        <span class="hint" style="align-self:end">A ficha soma a Vida que vem da VIT a esta base (referência: Roedor 20, Humano 30, Bovino 40).</span></div>` : `<p class="hint">A classe usa a Mana (0 a 20), igual a todas. Aqui você escolhe só onde ela começa no combate.</p>
        <label class="hb-l" style="align-items:center;gap:8px"><input type="checkbox" data-resp ${a0 && a0.especial ? 'checked' : ''}> <span><b>Classe especial</b> <span class="hint">(rara na história: aparece com o selo ✦ Especial)</span></span></label>`}
      ${antiga ? `<p class="hint">Esta ${c === 'raca' ? 'raça' : 'classe'} é das de antes: a barra e o painel dela são feitos à mão e ficam como estão. Aqui muda o nome${c === 'raca' ? ' e a Vida inicial' : ''}. Mudar o nome leva junto as habilidades ligadas a ela.</p><div hidden>` : ''}
      <span class="eyebrow">${c === 'raca' ? 'A barra da raça' : 'A Mana'}</span>
      <div class="hb-l"${c === 'raca' ? '' : ' hidden'}><label class="f"><span class="eyebrow">Nome da barra</span><input data-rb maxlength="30" value="${e(bd.nome || '')}" placeholder="ex.: Pólvora"></label>
        <label class="f"><span class="eyebrow">Máximo</span><input type="number" min="1" max="99" data-rmax value="${bd.max || 20}"></label></div>
      <div class="hb-l"><label class="f"><span class="eyebrow">Começa em</span><input type="number" min="0" max="99" data-rini value="${bd.inicio == null ? 0 : bd.inicio}"></label></div>
      <div class="hb-l"${c === 'raca' ? '' : ' hidden'}>
        <label class="f"><span class="eyebrow">Teto por rodada</span><input data-rteto maxlength="10" value="${e(bd.teto == null ? '' : bd.teto)}" placeholder="sem teto"></label>
        <label class="f"><span class="eyebrow">No fim do combate</span><select data-rcomb>${opts([['inicio', 'Volta ao começo'], ['fica', 'Fica como está']], bd.comb || 'inicio')}</select></label></div>
      <span class="eyebrow">Como enche (os botões do painel nas Cenas)</span>
      <div data-rgs>${gs.map(g => `<div class="hb-l hb-rg"><input data-rgt maxlength="60" value="${e(g.t || '')}" placeholder="ex.: acertou um tiro" style="flex:3"><label class="f" style="flex:1;min-width:80px"><span class="eyebrow">Quanto</span><input type="number" min="-20" max="20" data-rgv value="${g.v || ''}" placeholder="+2"></label></div>`).join('')}</div>
      <label class="f"><span class="eyebrow">Observação (o que o mestre quer lembrar)</span><input data-robs maxlength="300" value="${e(bd.obs || '')}"></label>
      ${antiga ? '</div>' : ''}</fieldset><p class="hint itjerro" data-rerro hidden></p>
      <div class="modalacts"><button type="button" data-rvolta>Voltar</button><span style="margin-left:auto"><button type="button" class="primary" data-rok>${a0 ? 'Salvar' : 'Criar'}</button></span></div></div>`;
    q(host, '[data-rvolta]').onclick = () => racasEClasses(host, verHabs);
    q(host, '[data-rok]').onclick = () => {
      const nome = q(host, '[data-rn]').value.trim(), bn = q(host, '[data-rb]').value.trim(), err = q(host, '[data-rerro]');
      const bib = S.bib && Array.isArray(S.bib.arvores) ? JSON.parse(JSON.stringify(S.bib)) : { nome: 'Biblioteca', arvores: [] };
      const ehRaca = (a0 ? a0.categoria : cat) === 'raca';
      if (!nome || (ehRaca && !bn && !antiga)) { err.textContent = ehRaca ? 'Escreva o nome e o nome da barra.' : 'Escreva o nome da classe.'; err.hidden = false; return; }
      if (bib.arvores.some(a => a && a.id !== (a0 && a0.id) && String(a.nome).trim().toLowerCase() === nome.toLowerCase())) { err.textContent = 'Já existe uma raça ou classe com esse nome.'; err.hidden = false; return; }
      const max = ehRaca ? Math.max(1, Math.min(99, +q(host, '[data-rmax]').value || 20)) : 20;
      const vida = ehRaca ? Math.max(1, Math.min(200, Math.round(+q(host, '[data-rvida]').value || 30))) : 0;   // (lote 243) a Vida inicial da raça
      const def = { simples: true, nome: ehRaca ? bn : 'Mana', cor: q(host, '[data-rcor]').value, min: 0, max, inicio: Math.max(0, Math.min(max, +q(host, '[data-rini]').value || 0)), teto: q(host, '[data-rteto]').value.trim(),
        comb: q(host, '[data-rcomb]').value === 'fica' ? 'fica' : 'inicio', fim: q(host, '[data-rcomb]').value === 'fica' ? 'Fica como está no fim do combate.' : 'Volta ao começo no fim do combate.',
        ganhos: qa(host, '.hb-rg').map(r => ({ t: q(r, '[data-rgt]').value.trim(), v: Math.round(+q(r, '[data-rgv]').value || 0) })).filter(g => g.t && g.v), obs: q(host, '[data-robs]').value.trim() };
      def.enche = def.ganhos.map(g => (g.v > 0 ? '+' : '') + g.v + ' ' + g.t).join('. ');
      const antes = S.bib ? JSON.parse(JSON.stringify(S.bib)) : null;
      const f0 = foto();
      if (a0) {
        const a = bib.arvores.find(x => x.id === a0.id); a.nome = nome;
        if (!antiga) a.barraDef = def;
        if (vida) a.vidaBase = vida; else if (!antiga) delete a.vidaBase;
        if (!ehRaca) { if (q(host, '[data-resp]') && q(host, '[data-resp]').checked) a.especial = true; else delete a.especial; }      // (lote 381)
        if (a0.nome !== nome) trocarVin(a0.nome, nome);   // (lote 247) o novo nome leva as habilidades junto
      }
      else bib.arvores.push(Object.assign({ id: 'a' + rnd(), nome, categoria: cat, nodes: [], barraDef: def }, vida ? { vidaBase: vida } : null, !ehRaca && q(host, '[data-resp]') && q(host, '[data-resp]').checked ? { especial: true } : null));
      gravarArvores(bib);
      aviso((a0 ? '“' + nome + '” foi salva.' : (cat === 'classe' ? 'A classe' : 'A raça') + ' “' + nome + '” foi criada.') + ' Ela já aparece para equipar nas fichas.', antes ? () => { gravarArvores(antes); voltarFoto(f0); } : null);
      racasEClasses(host, verHabs);
    };
    q(host, '[data-rn]').focus();
  }

  /* ---------- os toques ---------- */
  const doK = k => { const [pid, hid] = String(k).split('|'); return { pc: pcDe(pid), hid }; };
  function ligar(host) {
    const pn = host.querySelector('#painelHabs'); if (!pn || !pn.dataset.hbpc) return;
    const pc = pcDe(pn.dataset.hbpc); if (!pc) return;
    if (H().hfLigar && pn.querySelector('[data-hfbarra]')) H().hfLigar(pn, F_FICHA);          // (lote 340)
    const bq = q(pn, '[data-hbquase]'); if (bq) bq.onclick = () => { soQuase = !soQuase; pn.classList.toggle('so-quase', soQuase); bq.setAttribute('aria-pressed', String(soQuase)); bq.title = soQuase ? 'Mostrar todas de novo' : 'Mostrar só as que estão quase subindo de grau (80% do caminho)'; };
    const nova = q(pn, '[data-hbnova]'); if (nova) nova.onclick = () => editor(pc, null, novo => salvarNaFicha(pc, novo));
    const bal = q(pn, '[data-hbbal]'); if (bal) bal.onclick = () => window.FichasBalanca.janela(pc);
    const bib = q(pn, '[data-hbbib]'); if (bib) bib.onclick = () => biblioteca(pc);
    qa(pn, '[data-hbdar]').forEach(b => b.onclick = () => { const x = bibDe().find(y => y.id === b.dataset.hbdar); if (x) dar(pc, x); });
    qa(pn, '[data-hbed]').forEach(b => b.onclick = () => { const x = doK(b.dataset.hbed), h = lista(x.pc).find(y => y.id === x.hid); if (h) editor(x.pc, h, novo => salvarNaFicha(x.pc, novo)); });
    qa(pn, '[data-hbx]').forEach(b => b.onclick = () => {
      const x = doK(b.dataset.hbx), h = lista(x.pc).find(y => y.id === x.hid); if (!h) return;
      const tira = () => { const f0 = foto(); gravarLista(x.pc, lista(x.pc).filter(y => y.id !== h.id)); save(); renderFicha(); aviso('“' + (h.nome || 'A habilidade') + '” saiu da ficha.', () => voltarFoto(f0)); };
      const ex = X(); if (ex && ex.confirmarApagar) ex.confirmarApagar({ nome: h.nome || 'esta habilidade', texto: 'A habilidade sai da ficha de ' + (x.pc.nome || 'quem é') + (h.m ? ' (na biblioteca, ela fica).' : '.'), volta: b }, tira); else tira();
    });
    // (lote 244) a barra do Overdrive à mão: o mestre ou o dono enche, esvazia ou mexe de 1 em 1
    qa(pn, '[data-hbod]').forEach(b => b.onclick = () => {
      const x = doK(b.dataset.hbod), h = lista(x.pc).find(y => y.id === x.hid); if (!h || !h.od) return;
      const p0 = prog(x.pc, h.id), v = b.dataset.v, alvo = v === 'cheio' ? h.od.max : v === 'vazio' ? 0 : p0.o + Number(v);
      const f0 = foto(), p1 = H().odPor(h, p0, alvo); if (p1.o === p0.o) return;
      gravarProg(x.pc, h.id, p1); save(); renderFicha();
      try { const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) S0.tocar(p1.o >= h.od.max ? 'critico' : 'clique'); } catch (er) { /* sem som */ }
      aviso((h.nome || 'A habilidade') + ': Overdrive em ' + p1.o + ' de ' + h.od.max + (p1.o >= h.od.max ? ' (pronto)' : '') + '.', () => voltarFoto(f0));
    });
    qa(pn, '[data-hbbonus]').forEach(i => i.onkeydown = ev => {
      if (ev.key !== 'Enter') return; ev.preventDefault();
      const x = doK(i.dataset.hbbonus), h = lista(x.pc).find(y => y.id === x.hid), n = Math.round(Number(String(i.value).replace(/\s|\+/g, '').replace('−', '-')));
      if (!h || !Number.isFinite(n) || !n) { toast('Escreva o bônus como +5 ou -2.'); return; }
      const f0 = foto(), p0 = prog(x.pc, h.id), g0 = H().grauDe(h, p0.u), p1 = H().bonus(h, p0, n), g1 = H().grauDe(h, p1.u);
      gravarProg(x.pc, h.id, p1); save(); renderFicha();
      aviso((h.nome || 'A habilidade') + ': ' + (n > 0 ? '+' : '') + n + ' pontos de uso (' + p1.u + ')' + (g1 !== g0 ? ', agora ' + H().GRAUS[g1] : '') + '.', () => voltarFoto(f0));
    });
  }

  /* (lote 526) o que a aba Cartas (fichas/cartas.js) usa: criar (do zero, de um pronto ou uma combinação), editar, dar e tirar */
  function novaDeCarta(o, modelo, depois) {
    const vin = nomesDe('classe').find(TC.cartas.ehCartomante) || 'Cartomante';
    editor(null, modelo ? H().norm(Object.assign(JSON.parse(JSON.stringify(modelo)), { vin })) : null, novo => { const f0 = foto(); novo.autor = 'mestre'; const mo = H().molde(novo); porBib(bibDe().concat([mo])); save(); renderFicha(); aviso('“' + mo.nome + '” foi criada.', () => voltarFoto(f0)); if (depois) depois(mo); }, null, Object.assign({ nova: modelo ? 1 : 0 }, o));
  }
  function mudar(texto, fn) { const f0 = foto(), dk = (S.personagens || []).map(p => [p, p.deck ? JSON.parse(JSON.stringify(p.deck)) : undefined, (p.itens || []).slice()]); fn({ bibDe, porBib, lista, gravarLista, copia: x => H().copia(x), molde: x => H().molde(x) }); save(); renderFicha(); aviso(texto, () => { dk.forEach(([p, d, it]) => { if (d) p.deck = d; else delete p.deck; p.itens = it; }); voltarFoto(f0); }); }
  function abrirCartas() { abaOf = 'ct'; const b = document.querySelector('.hb-pagina [data-oaba="ct"]'); if (b) b.click(); else if (pagHost) biblioteca(null); else if (mestra() && !document.documentElement.classList.contains('modo-hab')) biblioteca(null); }
  return { novaDeCarta, mudar, abrirCartas, mestra, porNatureza, quaseSubindo, telaToda, mostrarSoQuase: v => { soQuase = !!v; }, SETA, painel, ligar, conferir, bibDe, biblioteca, pagina, editor, lista, prog, gravarProg, hexSvg, trocar, abrirEm };
})();
