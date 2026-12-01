/* Tiny Cats · Fichas · o editor de habilidades (lote 224). A aba "Passivas e habilidades".
   · Cada habilidade é escrita no editor: o básico (nome, tipo, categoria, a raça ou a classe a que pertence), o custo (a
     barra e quanto), a mira e a área no mapa (com um desenho de hexágonos), os efeitos (Dano e Cura em tier, condições,
     mover, zona no chão, invocar token ou cópias), os graus (Básico → Avançado → Elite → Absoluto → Supremo: os pontos de
     uso de cada um e o que melhora) e o Overdrive (no Supremo: a barra, quanto enche por uso e no descanso, e o que faz).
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
  function espalhar(mo) {
    let n = 0;
    for (const pc of S.personagens || []) {
      const l = lista(pc); if (!l.some(h => h.m === mo.id)) continue;
      gravarLista(pc, l.map(h => (h.m === mo.id ? Object.assign(H().copia(mo, h.id), { tipo: h.tipo === 'Inativo' ? 'Inativo' : mo.tipo }) : h))); n++;
    }
    return n;
  }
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
    if (mudou) { porBib(bib); save(); }
    return mudou;
  }

  /* ---------- as raças e as classes (da biblioteca de árvores) ---------- */
  const arvores = () => ((S.bib && S.bib.arvores) || []).filter(a => a && (a.categoria === 'raca' || a.categoria === 'classe'));
  const nomesDe = cat => [...new Set(arvores().filter(a => a.categoria === cat).map(a => String(a.nome || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  function vinculosDe(pc) {
    const ids = new Set(((pc && pc.skills && pc.skills.arvores) || []));
    return arvores().filter(a => ids.has(a.id)).map(a => String(a.nome || '').trim()).filter(Boolean);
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
  const barrasDe = pc => [...new Set(((pc && pc.recursos) || []).map(r => String((r && r.nome) || '').trim()).filter(Boolean).concat(['Vida']))];

  /* ---------- o desenho ---------- */
  const NOME_CAT = { classe: 'Classe', raca: 'Raça', especial: 'Especial' };
  function chips(h) {
    return `<span class="hb-chip t-${e((h.tipo || 'Ativo').toLowerCase())}">${e(h.tipo)}</span><span class="hb-chip">${e(NOME_CAT[h.cat] || 'Especial')}${h.vin ? ' · ' + e(h.vin) : ''}</span>`
      + (h.autor ? `<span class="hb-chip hb-${h.autor}" title="Escrita por ${h.autor === 'mestre' ? 'quem mestra' : 'um jogador'}">${h.autor === 'mestre' ? 'Mestre' : 'Jogador'}</span>` : '');
  }
  function cartao(pc, h, ed, M_) {
    const Hh = H(), p = prog(pc, h.id), g = Hh.grauDe(h, p.u), px = Hh.proximo(h, p.u), k = e(pc.id + '|' + h.id);
    const barra = h.graus ? (px ? `<div class="hb-uso" title="${p.u} pontos de uso; ${px.prox} em ${px.ate}"><i style="width:${Math.round(Math.max(0, Math.min(1, (p.u - px.de) / Math.max(1, px.ate - px.de))) * 100)}%"></i></div><span class="hint">${p.u} de ${px.ate} para ${e(px.prox)}</span>`
      : `<span class="hint">${p.u} pontos de uso</span>`) : `<span class="hint">${p.u} pontos de uso</span>`;
    const od = Hh.temOd(h, p.u) ? `<div class="hb-od"><b>Overdrive</b> <div class="hb-uso od" title="${p.o} de ${h.od.max}"><i style="width:${Math.round(p.o / h.od.max * 100)}%"></i></div> <span class="hint">${p.o} de ${h.od.max}${Hh.odCheio(h, p) ? ' · pronto' : ''}</span>${h.od.txt ? `<div class="hint">${e(h.od.txt)}</div>` : ''}</div>` : '';
    const gtxt = h.graus && g > 0 && h.graus[g - 1].txt ? `<div class="hint">${e(Hh.GRAUS[g])}: ${e(h.graus[g - 1].txt)}</div>` : '';
    const rs = Hh.resumo(h, g);
    return `<div class="hb-card${h.tipo === 'Inativo' ? ' off' : ''}" data-hbc="${k}">
      <div class="hb-topo"><b>${e(h.nome || 'Sem nome')}</b> <span class="hb-grau g${g}">${e(Hh.GRAUS[g])}</span> ${chips(h)}
        <span style="margin-left:auto;display:flex;gap:6px">${ed ? `<button type="button" class="mini" data-hbed="${k}">Editar</button><button type="button" class="mini danger" data-hbx="${k}" title="Tira esta habilidade da ficha">×</button>` : ''}</span></div>
      ${rs ? `<div class="hb-rs">${e(rs)}</div>` : ''}
      ${h.desc ? `<p class="hb-d">${e(h.desc)}</p>` : ''}
      ${gtxt}
      <div class="hb-prog">${barra}${M_ && ed ? `<label class="hb-bonus" title="Bônus à mão (treino, fora do combate): +5, -2… Enter grava">Bônus <input type="text" data-hbbonus="${k}" placeholder="+5" autocomplete="off"></label>` : ''}</div>
      ${od}
    </div>`;
  }
  function painel(pc) {
    if (!H() || !pc) return '';
    const l = lista(pc), ed = podeEd(pc), M_ = mestra(), bib = M_ ? bibDe() : [];
    const vins = vinculosDe(pc), ja = new Set(l.map(h => h.m).filter(Boolean));
    const disp = M_ && ed ? bib.filter(b => b.vin && vins.includes(b.vin) && !ja.has(b.id)) : [];
    const n = l.filter(h => h.tipo !== 'Inativo').length;
    return `<div class="panel" style="margin-bottom:18px" id="painelHabs" data-hbpc="${e(pc.id)}">
      <div class="hd"><span class="eyebrow">Passivas e habilidades</span><span class="hint" style="margin-left:8px">${n ? (n === 1 ? '1 habilidade' : n + ' habilidades') : 'nenhuma'}</span>
        <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          ${M_ ? '<button type="button" class="mini" data-hbbib="1" title="A Oficina de habilidades: todas as habilidades da mesa (com filtros), as raças e as classes">Oficina…</button>' : ''}
          ${ed ? '<button type="button" class="mini primary" data-hbnova="1">+ Habilidade</button>' : ''}</span></div>
      <div class="bd">
        ${disp.length ? `<div class="hb-disp"><span class="eyebrow">Disponíveis de ${e(vins.join(' e '))}</span><div class="hb-disp-l">${disp.map(b => `<button type="button" class="mini" data-hbdar="${e(b.id)}" title="${e(H().resumo(b, 0) || b.desc || '')}">+ ${e(b.nome)}</button>`).join('')}</div></div>` : ''}
        ${l.length ? l.map(h => cartao(pc, h, ed, M_)).join('') : `<div class="hint">Nenhuma habilidade ainda. ${ed ? '“+ Habilidade” abre o editor.' : ''}</div>`}
        ${FichasExtras.htmlEfeitosEquipados(pc)}
      </div></div>`;
  }

  /* ---------- o desenho de hexágonos da área ---------- */
  function hexSvg(sp) {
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
      return false;
    };
    for (let qq = -R; qq <= R; qq++) for (let rr = -R; rr <= R; rr++) {
      if (dist([qq, rr], [0, 0]) > R) continue;
      const [x, y] = px(qq, rr), pts = [0, 1, 2, 3, 4, 5].map(i => { const a = (60 * i - 30) * Math.PI / 180; return (x + s * Math.cos(a)).toFixed(1) + ',' + (y + s * Math.sin(a)).toFixed(1); }).join(' ');
      const eu = qq === 0 && rr === 0, al = (sp && (sp.m === 'alvo' || sp.m === 'ponto') && qq === alvo[0] && rr === alvo[1]);
      cel.push(`<polygon points="${pts}" fill="${eu ? '#4a7fd6' : pega([qq, rr]) ? 'rgba(230,171,79,.75)' : al ? 'rgba(230,171,79,.4)' : 'rgba(255,255,255,.05)'}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`);
    }
    return `<svg class="hb-hex" viewBox="0 0 240 160" role="img" aria-label="A área no mapa: azul é quem usa, laranja é o que a habilidade pega">${cel.join('')}</svg>`;
  }

  /* ---------- o editor ---------- */
  const opts = (l, v) => l.map(([k, n]) => `<option value="${e(k)}"${String(v) === String(k) ? ' selected' : ''}>${e(n)}</option>`).join('');
  const tiers = v => `<option value="0">—</option>` + [1, 2, 3, 4, 5].map(i => `<option value="${i}"${+v === i ? ' selected' : ''}>tier ${H().ROM[i]}</option>`).join('');
  const maisHtml = (m, pre) => { m = m || {}; return `<div class="hb-mais">${[['d', '+Dano (tier)'], ['cu', '+Cura (tier)'], ['al', '+Alcance'], ['r', '+Área'], ['custo', '−Custo'], ['n', '+Tokens']].map(([k, n]) => `<label>${n} <input type="number" min="0" max="99" data-${pre}${k} value="${m[k] || ''}" placeholder="0"></label>`).join('')}</div>`; };
  function condLinha(c) {
    c = c || ['', 1, '', 'a'];
    return `<div class="hb-cond" data-hbcond><select data-ccond><option value="">— condição —</option>${opts(H().CONDS, c[0])}</select>
      <label>turnos <input type="number" min="0" max="20" data-cturn value="${c[1] || 1}"></label>
      <select data-cteste>${opts(H().TESTES, c[2] || '')}</select>
      <select data-cquem>${opts([['a', 'no alvo'], ['s', 'em você']], c[3] || 'a')}</select>
      <button type="button" class="mini danger" data-cx aria-label="Tirar a condição">×</button></div>`;
  }
  function editor(pc, h0, aoSalvar, naBib) {
    const ex = X(), Hh = H(); if (!ex || !Hh) return;
    const h = Hh.norm(h0 || { nome: '', tipo: 'Ativo', cat: 'especial' }), sp = h.sp || { m: 'si' }, gs = h.graus || [{}, {}, {}, {}], od = h.od || {};
    const barras = pc ? barrasDe(pc) : [...new Set((S.personagens || []).flatMap(barrasDe))];
    const vins = { classe: nomesDe('classe'), raca: nomesDe('raca') };
    const inv = sp.inv || null;
    const { m, fechar } = ex.janela(h0 ? 'Editar: ' + (h.nome || 'habilidade') : 'Nova habilidade', `
      <div class="hb-ed">
      ${arvoresComNos().length ? '<div class="hb-copiar"><button type="button" class="mini" data-hcopiar>Copiar de uma árvore…</button> <span class="hint">Traz o nome, o texto, o custo, o que faz no mapa e os graus de uma habilidade de árvore.</span><div data-hcopiar-box hidden></div></div>' : ''}
      <fieldset><legend>1. O básico</legend>
        <label class="f"><span class="eyebrow">Nome</span><input data-hn maxlength="80" value="${e(h.nome)}" placeholder="ex.: Lança de Gelo" autocomplete="off"></label>
        <div class="hb-l">
          <label class="f"><span class="eyebrow">Tipo</span><select data-ht>${opts(Hh.TIPOS.map(t => [t, t]), h.tipo)}</select></label>
          <label class="f"><span class="eyebrow">Categoria</span><select data-hcat>${opts(Hh.CATS, h.cat)}</select></label>
          <label class="f"><span class="eyebrow">Pertence a</span><select data-hvin><option value="">— nenhuma —</option></select></label>
        </div>
        <label class="f"><span class="eyebrow">Descrição</span><textarea rows="2" data-hd maxlength="2000" placeholder="O que ela faz, com as palavras do mestre">${e(h.desc)}</textarea></label>
      </fieldset>
      <fieldset><legend>2. O custo</legend><div class="hb-l">
        <label class="f"><span class="eyebrow">Barra</span><input data-hcb list="hb-barras" value="${e(h.custo ? h.custo.b : '')}" placeholder="ex.: Postura, Chi, Vida (em branco: sem custo)" autocomplete="off"><datalist id="hb-barras">${barras.map(b => `<option value="${e(b)}">`).join('')}</datalist></label>
        <label class="f"><span class="eyebrow">Quanto</span><input type="number" min="0" max="999" data-hcv value="${h.custo ? h.custo.v : ''}" placeholder="0"></label></div>
      </fieldset>
      <fieldset><legend>3. No mapa</legend><div class="hb-mapa"><div>
        <div class="hb-l"><label class="f"><span class="eyebrow">Mira</span><select data-sm>${opts(Hh.MIRAS, sp.m)}</select></label>
          <label class="f" data-sal-l><span class="eyebrow">Alcance</span><input type="number" min="1" max="30" data-sal value="${sp.al || 6}"></label></div>
        <div class="hb-l"><label class="f" data-sf-l><span class="eyebrow">Área</span><select data-sf>${opts(Hh.FORMAS, sp.f || '')}</select></label>
          <label class="f" data-sr-l><span class="eyebrow">Tamanho</span><input type="number" min="1" max="10" data-sr value="${sp.r || 1}"></label>
          <label class="f" data-sq-l><span class="eyebrow">Pega</span><select data-sq>${opts(Hh.QUEM, sp.q || 'i')}</select></label>
          <label class="f" data-smx-l><span class="eyebrow">Até (alvos)</span><input type="number" min="0" max="20" data-smx value="${sp.mx || ''}" placeholder="todos"></label></div>
      </div><div data-hex></div></div></fieldset>
      <fieldset><legend>4. Os efeitos</legend>
        <div class="hb-l"><label class="f"><span class="eyebrow">Dano</span><select data-sd>${tiers(sp.d)}</select></label>
          <label class="f"><span class="eyebrow">Cura</span><select data-scu>${tiers(sp.cu)}</select></label>
          <label class="f"><span class="eyebrow">Mover</span><select data-smv>${opts(Hh.MOVER, sp.mv ? sp.mv.k : '')}</select></label>
          <label class="f"><span class="eyebrow">Cédulas</span><input type="number" min="1" max="30" data-smvd value="${sp.mv ? sp.mv.d : 2}"></label></div>
        <span class="eyebrow">Condições</span><div data-conds>${(sp.c || []).map(condLinha).join('')}</div>
        <button type="button" class="mini" data-cmais>+ Condição</button>
        <div class="hb-l" style="margin-top:8px"><label class="f"><span class="eyebrow">Zona no chão</span><select data-sz><option value="">— nenhuma —</option>${opts(Hh.ZONAS, sp.z ? sp.z.fx : '')}</select></label>
          <label class="f"><span class="eyebrow">Turnos</span><input type="number" min="1" max="20" data-szt value="${sp.z ? sp.z.t : 3}"></label></div>
        <div class="hb-l"><label class="f"><span class="eyebrow">Invocar</span><select data-si>${opts([['', 'Nada'], ['tok', 'Um token'], ['clone', 'Cópias de quem usa']], inv ? (inv.clone ? 'clone' : 'tok') : '')}</select></label>
          <label class="f" data-si-t><span class="eyebrow">Nome</span><input data-sin maxlength="40" value="${e(inv && !inv.clone ? inv.nome : '')}" placeholder="ex.: Lobo de Sombra"></label>
          <label class="f" data-si-t><span class="eyebrow">Cor</span><input type="color" data-sic value="${inv && inv.cor ? inv.cor : '#8a6fd1'}"></label>
          <label class="f" data-si-t><span class="eyebrow">Tamanho</span><input type="number" min="1" max="4" data-sit value="${inv && inv.tam ? inv.tam : 1}"></label>
          <label class="f" data-si-t><span class="eyebrow">Vida</span><input type="number" min="1" max="9999" data-siv value="${inv && inv.vida ? inv.vida : 10}"></label>
          <label class="f" data-si-n><span class="eyebrow">Quantos</span><input type="number" min="1" max="9" data-sinn value="${inv ? inv.n : 1}"></label>
          <label class="f" data-si-n><span class="eyebrow">Turnos</span><input type="number" min="1" max="20" data-sitt value="${inv ? inv.t : 3}"></label></div>
      </fieldset>
      <fieldset><legend>5. Os graus (pontos de uso)</legend>
        <p class="hint" style="margin:0 0 6px">Cada uso nas Cenas soma 1 ponto. Escreva quantos pontos cada grau pede e o que melhora.</p>
        ${[1, 2, 3, 4].map(i => { const g = gs[i - 1] || {}; return `<div class="hb-grau-ed" data-g="${i}"><b>${Hh.GRAUS[i]}</b>
          <label>pontos <input type="number" min="1" data-gpts value="${g.pts || [10, 25, 50, 100][i - 1]}"></label>
          <input data-gtxt maxlength="400" value="${e(g.txt || '')}" placeholder="O que melhora (escrito)">${maisHtml(g.mais, 'g')}</div>`; }).join('')}
      </fieldset>
      <fieldset><legend>6. O Overdrive (no Supremo)</legend>
        <label class="f"><span class="eyebrow">O que ele faz</span><input data-otxt maxlength="400" value="${e(od.txt || '')}" placeholder="ex.: a lança vira uma chuva de gelo (em branco: sem Overdrive)"></label>
        <div class="hb-l"><label class="f"><span class="eyebrow">Barra</span><input type="number" min="1" max="100" data-omax value="${od.max || 10}"></label>
          <label class="f"><span class="eyebrow">Enche por uso</span><input type="number" min="0" max="100" data-ouso value="${od.uso == null ? 1 : od.uso}"></label>
          <label class="f"><span class="eyebrow">Descanso curto</span><input type="number" min="0" max="100" data-ocurto value="${od.curto || 0}"></label>
          <label class="f"><span class="eyebrow">Descanso longo</span><input type="number" min="0" max="100" data-olongo value="${od.longo || 0}"></label></div>
        ${maisHtml(od.mais, 'o')}
      </fieldset>
      <div class="hb-prev"><span class="eyebrow">Prévia</span> <span data-prev></span></div>
      <p class="hint itjerro" data-herro hidden></p>
      <div class="modalacts"><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-hok>${h0 ? 'Salvar' : 'Criar'}</button></span></div>
      </div>`, 760);
    const v = s => q(m, s), num = s => +(v(s).value || 0);
    const pintarVin = () => { const c = v('[data-hcat]').value, sel = v('[data-hvin]'), atual = sel.value || h.vin || '';
      const l = c === 'especial' ? [] : vins[c] || []; sel.innerHTML = '<option value="">— nenhuma —</option>' + l.map(n => `<option${n === atual ? ' selected' : ''}>${e(n)}</option>`).join('') + (atual && !l.includes(atual) && c !== 'especial' ? `<option selected>${e(atual)}</option>` : ''); sel.disabled = c === 'especial'; };
    const mais = pre => { const o = {}; for (const k of ['d', 'cu', 'al', 'r', 'custo', 'n']) { const x = q(m, `[data-${pre}${k}]`); if (x && +x.value) o[k] = +x.value; } return o; };
    const maisDe = (el, pre) => { const o = {}; for (const k of ['d', 'cu', 'al', 'r', 'custo', 'n']) { const x = q(el, `[data-${pre}${k}]`); if (x && +x.value) o[k] = +x.value; } return o; };
    function ler() {
      const mi = v('[data-sm]').value, f = v('[data-sf]').value, iv = v('[data-si]').value;
      const s = { m: mi, al: num('[data-sal]'), f, r: num('[data-sr]'), q: v('[data-sq]').value, mx: num('[data-smx]'), d: num('[data-sd]'), cu: num('[data-scu]'),
        c: qa(m, '[data-hbcond]').map(r => [q(r, '[data-ccond]').value, +q(r, '[data-cturn]').value || 0, q(r, '[data-cteste]').value, q(r, '[data-cquem]').value]).filter(c => c[0]) };
      if (v('[data-smv]').value) s.mv = { k: v('[data-smv]').value, d: num('[data-smvd]') };
      if (v('[data-sz]').value) s.z = { fx: v('[data-sz]').value, t: num('[data-szt]') };
      if (iv === 'clone') s.inv = { clone: true, n: num('[data-sinn]'), t: num('[data-sitt]') };
      else if (iv === 'tok') s.inv = { nome: v('[data-sin]').value || 'Invocação', cor: v('[data-sic]').value, tam: num('[data-sit]'), vida: num('[data-siv]'), n: num('[data-sinn]'), t: num('[data-sitt]') };
      const cb = v('[data-hcb]').value.trim();
      return { id: h.id, m: h.m, autor: h.autor, nome: v('[data-hn]').value.trim(), desc: v('[data-hd]').value, tipo: v('[data-ht]').value, cat: v('[data-hcat]').value, vin: v('[data-hcat]').value === 'especial' ? '' : v('[data-hvin]').value,
        custo: cb ? { b: cb, v: num('[data-hcv]') } : null, sp: s,
        graus: qa(m, '[data-g]').map(r => ({ pts: +q(r, '[data-gpts]').value, txt: q(r, '[data-gtxt]').value, mais: maisDe(r, 'g') })),
        od: v('[data-otxt]').value.trim() || Object.keys(mais('o')).length ? { txt: v('[data-otxt]').value, max: num('[data-omax]'), uso: num('[data-ouso]'), curto: num('[data-ocurto]'), longo: num('[data-olongo]'), mais: mais('o') } : null };
    }
    function pintar() {
      const mi = v('[data-sm]').value, f = v('[data-sf]').value, iv = v('[data-si]').value;
      v('[data-sal-l]').hidden = !(mi === 'alvo' || mi === 'ponto');
      v('[data-sf-l]').hidden = mi === 'volta';
      const area = mi === 'volta' || !!f; v('[data-sr-l]').hidden = !area; v('[data-sq-l]').hidden = !area; v('[data-smx-l]').hidden = !area;
      qa(m, '[data-si-t]').forEach(x => { x.hidden = iv !== 'tok'; }); qa(m, '[data-si-n]').forEach(x => { x.hidden = !iv; });
      v('[data-smvd]').closest('label').hidden = !v('[data-smv]').value; v('[data-szt]').closest('label').hidden = !v('[data-sz]').value;
      const x = Hh.norm(ler());
      v('[data-hex]').innerHTML = hexSvg(x && x.sp);
      v('[data-prev]').textContent = (x && Hh.resumo(x, 0)) || 'sem custo e sem efeito no mapa (só a descrição)';
    }
    const ligarCond = r => { q(r, '[data-cx]').onclick = () => { r.remove(); pintar(); }; };
    qa(m, '[data-hbcond]').forEach(ligarCond);
    v('[data-cmais]').onclick = () => { v('[data-conds]').insertAdjacentHTML('beforeend', condLinha()); ligarCond(v('[data-conds]').lastElementChild); pintar(); };
    v('[data-hcat]').onchange = () => { pintarVin(); pintar(); };
    m.addEventListener('input', pintar); m.addEventListener('change', pintar);
    pintarVin(); pintar(); v('[data-hn]').focus();
    // (lote 226) copiar de uma árvore: escolhe a árvore e a habilidade; o editor se preenche (e dá para mudar tudo antes de salvar)
    const bc = v('[data-hcopiar]');
    if (bc) bc.onclick = () => {
      const box = v('[data-hcopiar-box]'); box.hidden = !box.hidden; if (box.hidden) return;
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
    v('[data-hok]').onclick = () => {
      const x = ler(), erro = v('[data-herro]');
      if (!x.nome) { erro.textContent = 'Escreva o nome da habilidade.'; erro.hidden = false; v('[data-hn]').focus(); return; }
      if (!x.autor) x.autor = mestra() ? 'mestre' : 'jogador';
      const novo = Hh.norm(x);
      fechar();
      aoSalvar(novo);
    };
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

  /* ---------- a biblioteca (janela) ---------- */
  function biblioteca(pcAtual) {
    const ex = X(), Hh = H(); if (!ex || !Hh || !mestra()) return;
    conferir();
    const filtro = { q: '', vin: '', ef: '', autor: '' };
    const vinsT = [...new Set(nomesDe('raca').concat(nomesDe('classe')).concat(bibDe().map(b => b.vin).filter(Boolean)))];
    const { m, fechar } = ex.janela('Oficina de habilidades', `
      <div class="hb-abas" role="tablist"><button type="button" role="tab" class="hb-aba on" data-oaba="h" aria-selected="true">Habilidades</button><button type="button" role="tab" class="hb-aba" data-oaba="rc" aria-selected="false">Raças e classes</button></div>
      <div data-opainel="rc" hidden></div>
      <div data-opainel="h">
      <div class="hb-filtros">
        <input type="search" data-fq placeholder="Procurar pelo nome" autocomplete="off">
        <select data-fvin><option value="">Raça ou classe: todas</option><option value="-">Especiais (sem raça nem classe)</option>${vinsT.map(n => `<option>${e(n)}</option>`).join('')}</select>
        <select data-fef><option value="">Efeito: todos</option>${opts(Hh.EFEITOS, '')}</select>
        <select data-fau><option value="">Autor: todos</option><option value="mestre">Mestre</option><option value="jogador">Jogador</option></select>
      </div>
      <div data-blista class="hb-bib"></div>
      <div class="modalacts"><button type="button" class="primary" data-bnova>+ Nova habilidade</button></div></div>
      <div class="modalacts"><span style="margin-left:auto"><button type="button" data-jcancela>Fechar</button></span></div>`, 800);
    qa(m, '[data-oaba]').forEach(b => b.onclick = () => {
      qa(m, '[data-oaba]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
      qa(m, '[data-opainel]').forEach(p => { p.hidden = p.dataset.opainel !== b.dataset.oaba; });
      if (b.dataset.oaba === 'rc') racasEClasses(q(m, '[data-opainel="rc"]'), nome => { q(m, '[data-oaba="h"]').click(); q(m, '[data-fvin]').value = nome; filtro.vin = nome; pintar(); });
    });
    const pintar = () => {
      const quem = {}; for (const pc of S.personagens || []) for (const h of lista(pc)) if (h.m) (quem[h.m] = quem[h.m] || []).push(pc.nome || '?');
      const b = bibDe().filter(x => (!filtro.q || x.nome.toLowerCase().includes(filtro.q.toLowerCase()))
        && (!filtro.vin || (filtro.vin === '-' ? !x.vin : x.vin === filtro.vin)) && (!filtro.ef || Hh.efeitos(x).includes(filtro.ef)) && (!filtro.autor || x.autor === filtro.autor))
        .sort((a, c) => a.nome.localeCompare(c.nome, 'pt'));
      q(m, '[data-blista]').innerHTML = b.map(x => `<div class="hb-bl"><div><b>${e(x.nome)}</b> ${chips(x)}<div class="hint">${e(Hh.resumo(x, 0) || x.desc.slice(0, 120))}</div>${quem[x.id] ? `<div class="hint">Com: ${e(quem[x.id].join(', '))}</div>` : ''}</div>
        <span class="hb-bacts">${pcAtual && podeEd(pcAtual) && !lista(pcAtual).some(h => h.m === x.id) ? `<button type="button" class="mini primary" data-bdar="${e(x.id)}">Dar a ${e(pcAtual.nome || 'este')}</button>` : ''}
        <button type="button" class="mini" data-bed="${e(x.id)}">Editar</button><button type="button" class="mini danger" data-bx="${e(x.id)}">Apagar</button></span></div>`).join('')
        || '<div class="hint">Nenhuma habilidade com esses filtros.</div>';
      qa(m, '[data-bdar]').forEach(bt => bt.onclick = () => { const x = bibDe().find(y => y.id === bt.dataset.bdar); if (x) { dar(pcAtual, x); pintar(); } });
      qa(m, '[data-bed]').forEach(bt => bt.onclick = () => { const x = bibDe().find(y => y.id === bt.dataset.bed); if (!x) return; fechar();
        editor(null, Object.assign({}, x, { m: x.id }), novo => { const f0 = foto(), mo = Hh.molde(Object.assign(novo, { m: x.id })); porBib(bibDe().map(y => (y.id === mo.id ? mo : y))); const n = espalhar(mo); save(); renderFicha();
          aviso('“' + mo.nome + '” foi salva' + (n ? ' (mudou em ' + (n === 1 ? '1 ficha' : n + ' fichas') + ')' : '') + '.', () => voltarFoto(f0)); biblioteca(pcAtual); }); });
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
    q(m, '[data-bnova]').onclick = () => { fechar(); editor(null, null, novo => { const f0 = foto(); novo.autor = 'mestre'; const mo = Hh.molde(novo); porBib(bibDe().concat([mo])); save(); renderFicha(); aviso('“' + mo.nome + '” entrou na biblioteca.', () => voltarFoto(f0)); biblioteca(pcAtual); }); };
    pintar();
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
    const linha = a => `<div class="hb-bl"><div><b>${e(a.nome)}</b> <span class="hb-chip">${a.categoria === 'classe' ? 'Classe' : 'Raça'}</span>${a.barraDef && a.barraDef.simples ? ' <span class="hb-chip hb-mestre">Nova (Oficina)</span>' : ''}
        <div class="hint">Barra: ${e(barra(a))}${a.barraDef && a.barraDef.simples ? '' : ' · painel próprio'}</div></div>
      <span class="hb-bacts"><button type="button" class="mini" data-rcver="${e(a.nome)}">Habilidades (${contas[a.nome] || 0})</button>${a.barraDef && a.barraDef.simples ? `<button type="button" class="mini" data-rced="${e(a.id)}">Editar</button>` : ''}</span></div>`;
    host.innerHTML = `<p class="hint" style="margin-top:0">As raças e as classes de antes continuam iguais. Uma nova, criada aqui, já aparece para equipar na ficha (Skills → Árvores equipadas), cria a barra dela e tem um painel simples nas Cenas. Mecânica especial (cartas, caudas, posturas) é pedida ao Claude.</p>
      <div class="hb-bib">${lista.map(linha).join('') || '<div class="hint">Nenhuma raça ou classe.</div>'}</div>
      <div class="modalacts"><button type="button" class="primary" data-rcnova="classe">+ Classe</button><button type="button" data-rcnova="raca">+ Raça</button></div>`;
    qa(host, '[data-rcver]').forEach(b => b.onclick = () => verHabs(b.dataset.rcver));
    qa(host, '[data-rcnova]').forEach(b => b.onclick = () => formRC(host, null, b.dataset.rcnova, verHabs));
    qa(host, '[data-rced]').forEach(b => b.onclick = () => formRC(host, bib.arvores.find(a => a.id === b.dataset.rced), null, verHabs));
  }
  function formRC(host, a0, cat, verHabs) {
    const bd = (a0 && a0.barraDef) || { nome: '', max: cat === 'raca' ? 5 : 20, inicio: cat === 'raca' ? 5 : 4, teto: cat === 'raca' ? '' : '6', comb: cat === 'raca' ? 'fica' : 'inicio', ganhos: [] };
    const c = a0 ? a0.categoria : cat, gs = (bd.ganhos || []).concat([{}, {}, {}, {}]).slice(0, Math.max(4, (bd.ganhos || []).length + 1));
    host.innerHTML = `<div class="hb-ed"><fieldset><legend>${a0 ? 'Editar: ' + e(a0.nome) : c === 'classe' ? 'Classe nova' : 'Raça nova'}</legend>
      <div class="hb-l"><label class="f"><span class="eyebrow">Nome</span><input data-rn maxlength="40" value="${e(a0 ? a0.nome : '')}" placeholder="${c === 'classe' ? 'ex.: Pistoleiro' : 'ex.: Antro Raposa'}"></label>
        <label class="f"><span class="eyebrow">Cor</span><input type="color" data-rcor value="${e(bd.cor || '#9fb4c8')}"></label></div>
      <span class="eyebrow">A barra</span>
      <div class="hb-l"><label class="f"><span class="eyebrow">Nome da barra</span><input data-rb maxlength="30" value="${e(bd.nome || '')}" placeholder="ex.: Pólvora"></label>
        <label class="f"><span class="eyebrow">Máximo</span><input type="number" min="1" max="99" data-rmax value="${bd.max || 20}"></label>
        <label class="f"><span class="eyebrow">Começa em</span><input type="number" min="0" max="99" data-rini value="${bd.inicio == null ? 0 : bd.inicio}"></label>
        <label class="f"><span class="eyebrow">Teto por rodada</span><input data-rteto maxlength="10" value="${e(bd.teto == null ? '' : bd.teto)}" placeholder="sem teto"></label>
        <label class="f"><span class="eyebrow">No fim do combate</span><select data-rcomb>${opts([['inicio', 'Volta ao começo'], ['fica', 'Fica como está']], bd.comb || 'inicio')}</select></label></div>
      <span class="eyebrow">Como enche (os botões do painel nas Cenas)</span>
      <div data-rgs>${gs.map(g => `<div class="hb-l hb-rg"><input data-rgt maxlength="60" value="${e(g.t || '')}" placeholder="ex.: acertou um tiro" style="flex:3"><label class="f" style="flex:1;min-width:80px"><span class="eyebrow">Quanto</span><input type="number" min="-20" max="20" data-rgv value="${g.v || ''}" placeholder="+2"></label></div>`).join('')}</div>
      <label class="f"><span class="eyebrow">Observação (o que o mestre quer lembrar)</span><input data-robs maxlength="300" value="${e(bd.obs || '')}"></label>
      </fieldset><p class="hint itjerro" data-rerro hidden></p>
      <div class="modalacts"><button type="button" data-rvolta>Voltar</button><span style="margin-left:auto"><button type="button" class="primary" data-rok>${a0 ? 'Salvar' : 'Criar'}</button></span></div></div>`;
    q(host, '[data-rvolta]').onclick = () => racasEClasses(host, verHabs);
    q(host, '[data-rok]').onclick = () => {
      const nome = q(host, '[data-rn]').value.trim(), bn = q(host, '[data-rb]').value.trim(), err = q(host, '[data-rerro]');
      const bib = S.bib && Array.isArray(S.bib.arvores) ? JSON.parse(JSON.stringify(S.bib)) : { nome: 'Biblioteca', arvores: [] };
      if (!nome || !bn) { err.textContent = 'Escreva o nome e o nome da barra.'; err.hidden = false; return; }
      if (bib.arvores.some(a => a && a.id !== (a0 && a0.id) && String(a.nome).trim().toLowerCase() === nome.toLowerCase())) { err.textContent = 'Já existe uma raça ou classe com esse nome.'; err.hidden = false; return; }
      const max = Math.max(1, Math.min(99, +q(host, '[data-rmax]').value || 20));
      const def = { simples: true, nome: bn, cor: q(host, '[data-rcor]').value, min: 0, max, inicio: Math.max(0, Math.min(max, +q(host, '[data-rini]').value || 0)), teto: q(host, '[data-rteto]').value.trim(),
        comb: q(host, '[data-rcomb]').value === 'fica' ? 'fica' : 'inicio', fim: q(host, '[data-rcomb]').value === 'fica' ? 'Fica como está no fim do combate.' : 'Volta ao começo no fim do combate.',
        ganhos: qa(host, '.hb-rg').map(r => ({ t: q(r, '[data-rgt]').value.trim(), v: Math.round(+q(r, '[data-rgv]').value || 0) })).filter(g => g.t && g.v), obs: q(host, '[data-robs]').value.trim() };
      def.enche = def.ganhos.map(g => (g.v > 0 ? '+' : '') + g.v + ' ' + g.t).join('. ');
      const antes = S.bib ? JSON.parse(JSON.stringify(S.bib)) : null;
      if (a0) { const a = bib.arvores.find(x => x.id === a0.id); a.nome = nome; a.barraDef = def; }
      else bib.arvores.push({ id: 'a' + rnd(), nome, categoria: cat, nodes: [], barraDef: def });
      gravarArvores(bib);
      aviso((a0 ? '“' + nome + '” foi salva.' : (cat === 'classe' ? 'A classe' : 'A raça') + ' “' + nome + '” foi criada.') + ' Ela já aparece para equipar nas fichas.', antes ? () => gravarArvores(antes) : null);
      racasEClasses(host, verHabs);
    };
    q(host, '[data-rn]').focus();
  }

  /* ---------- os toques ---------- */
  const doK = k => { const [pid, hid] = String(k).split('|'); return { pc: pcDe(pid), hid }; };
  function ligar(host) {
    const pn = host.querySelector('#painelHabs'); if (!pn || !pn.dataset.hbpc) return;
    const pc = pcDe(pn.dataset.hbpc); if (!pc) return;
    const nova = q(pn, '[data-hbnova]'); if (nova) nova.onclick = () => editor(pc, null, novo => salvarNaFicha(pc, novo));
    const bib = q(pn, '[data-hbbib]'); if (bib) bib.onclick = () => biblioteca(pc);
    qa(pn, '[data-hbdar]').forEach(b => b.onclick = () => { const x = bibDe().find(y => y.id === b.dataset.hbdar); if (x) dar(pc, x); });
    qa(pn, '[data-hbed]').forEach(b => b.onclick = () => { const x = doK(b.dataset.hbed), h = lista(x.pc).find(y => y.id === x.hid); if (h) editor(x.pc, h, novo => salvarNaFicha(x.pc, novo)); });
    qa(pn, '[data-hbx]').forEach(b => b.onclick = () => {
      const x = doK(b.dataset.hbx), h = lista(x.pc).find(y => y.id === x.hid); if (!h) return;
      const tira = () => { const f0 = foto(); gravarLista(x.pc, lista(x.pc).filter(y => y.id !== h.id)); save(); renderFicha(); aviso('“' + (h.nome || 'A habilidade') + '” saiu da ficha.', () => voltarFoto(f0)); };
      const ex = X(); if (ex && ex.confirmarApagar) ex.confirmarApagar({ nome: h.nome || 'esta habilidade', texto: 'A habilidade sai da ficha de ' + (x.pc.nome || 'quem é') + (h.m ? ' (na biblioteca, ela fica).' : '.'), volta: b }, tira); else tira();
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

  return { painel, ligar, conferir, bibDe, biblioteca, editor, lista, prog, gravarProg, hexSvg };
})();
