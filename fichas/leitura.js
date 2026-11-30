/* Tiny Cats · Fichas · a aba Leitura (lote 215).
   Os livros que o personagem está lendo — de jogador ou NPC. Cada livro tem uma barra (100 de 500, 0 de 300…) que
   enche a cada leitura: um dado (o normal é 1d100) mais um bônus fixo, se o livro tiver. Em cada meta da barra o
   personagem ganha alguma coisa: uma skill (vira passiva/habilidade, na aba Passivas e habilidades), uma aptidão (na aba Aptidões) ou
   um conhecimento (fica nesta aba).
     · A estante (só quem mestra): os livros, com o total, o dado, o bônus, as metas e os prêmios, e a escolha de
       esconder ou mostrar os prêmios ao jogador antes de ele chegar lá. Numa mesa, em fichas:segredos (leituraBib);
       fora dela, neste navegador.
     · "+ Dar livro": põe um livro da estante na ficha (a barra começa em 0). Mudar o livro na estante muda em todas as
       fichas que o leem (os pontos de cada uma ficam).
     · Ler: o dono da ficha e quem mestra. A rolagem vai para a mesa ao vivo. Quem mestra pode mudar os pontos à mão e
       dar a um personagem outro dado ou outro bônus (o ajuste).
     · (lote 216) A skill do livro vira uma passiva/habilidade escrita à mão (aba Passivas e habilidades).
     · O prêmio entra sozinho, no aparelho de quem mestra, quando a barra passa da meta; se a barra voltar para trás
       dela, o prêmio sai.
   As contas são de TC.leitura (tc/leitura.js). Usa da página: S, save, render, renderFicha, rolarExpressao, logar,
   toast; e FichasMesa, FichasExtras, FichasApt. */
window.FichasLeitura = (() => {
  'use strict';
  const L = () => (window.TC && TC.leitura) || null;
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null);
  const X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CHAVE_LOCAL = 'tc:leituraBib';
  const ICONE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v13.5"/></svg>';
  const rnd = () => Math.random().toString(36).slice(2, 10);
  const naMesa = () => !!(M() && M().ativo());
  const mestra = () => !naMesa() || M().mestre();
  const usa = pc => !!pc && !pc.petDe;
  const podeLer = pc => usa(pc) && (!M() || M().podeEditar(pc));
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null;

  /* ---------- a estante ---------- */
  function bibDe() {
    if (!L()) return [];
    if (naMesa()) return mestra() ? L().normBib(S.segredos && S.segredos.leituraBib) : [];
    try { return L().normBib(JSON.parse(localStorage.getItem(CHAVE_LOCAL) || '[]')); } catch (_) { return []; }
  }
  function porBib(lista) {
    const b = L().normBib(lista);
    if (naMesa()) {
      if (!mestra()) return;
      const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
      if (b.length) s.leituraBib = b; else delete s.leituraBib;
    } else { try { if (b.length) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(b)); else localStorage.removeItem(CHAVE_LOCAL); } catch (_) { /* sem espaço */ } }
  }
  const listaDe = pc => (L() && pc ? L().norm(pc.leitura) : []);
  function gravarLista(pc, lista) { const l = L().norm(lista); if (l.length) pc.leitura = l; else delete pc.leitura; }
  // quem lê cada livro da estante: { idDoLivro: [nomes] }
  function leitores() {
    const o = {};
    for (const pc of S.personagens || []) for (const c of listaDe(pc)) if (c.l) (o[c.l] = o[c.l] || []).push(pc.nome || 'Sem nome');
    return o;
  }

  /* ---------- os prêmios (no aparelho de quem mestra) ---------- */
  function darPremio(pc, c, m) {
    const id = L().idDoPremio(c.id, m.id);
    // (lote 216) a skill vira uma passiva/habilidade escrita à mão (o tipo vem do livro: Ativo, Passivo, Reativo)
    if (m.tipo === 'skill') {
      const l = Array.isArray(pc.habilidades) ? pc.habilidades : (pc.habilidades = []);
      if (l.some(h => h && h.id === id)) return false;
      l.push({ id, nome: (m.nome || 'Habilidade de ' + c.nome).slice(0, 80), desc: ((m.desc ? m.desc + '\n' : '') + '» Do livro “' + c.nome + '”.').slice(0, 2000), tipo: m.uso || 'Ativo' });
      return true;
    }
    if (m.tipo === 'aptidao') return typeof FichasApt !== 'undefined' && FichasApt.darDeFora ? FichasApt.darDeFora(pc, { id, n: m.nome || 'Aptidão de ' + c.nome, d: m.desc || '' }) : false;
    return true;                                         // (o conhecimento fica na própria aba)
  }
  function tirarPremio(pc, c, m) {
    const id = L().idDoPremio(c.id, m.id);
    if (m.tipo === 'skill') {
      let mudou = false;
      if (Array.isArray(pc.habilidades) && pc.habilidades.some(h => h && h.id === id)) { pc.habilidades = pc.habilidades.filter(h => !h || h.id !== id); mudou = true; }
      const sk = pc.skills;                       // (a de antes do lote 216, se ainda for skill única)
      if (sk && Array.isArray(sk.unicas) && sk.unicas.some(u => u && u.id === id)) { sk.unicas = sk.unicas.filter(u => !u || u.id !== id); if (!sk.unicas.length) delete sk.unicas; mudou = true; }
      return mudou;
    }
    if (m.tipo === 'aptidao') return typeof FichasApt !== 'undefined' && FichasApt.tirarDeFora ? FichasApt.tirarDeFora(pc, id) : false;
    return true;
  }
  /* Confere as fichas: as metas que a barra passou ganham o prêmio; as que a barra deixou para trás perdem. Só quem
     mestra (é quem tem a estante e as aptidões). → [{ pc, c, m, dar }] do que mudou (quem chama salva e avisa). */
  function conferirTudo() {
    if (!L() || !mestra() || typeof S === 'undefined') return [];
    const bib = bibDe(), feitos = [];
    for (const pc of S.personagens || []) {
      if (!usa(pc) || (M() && M().arquivada(pc))) continue;
      let lista = listaDe(pc), mudou = false;
      lista = lista.map(c => {
        const livro = c.l ? bib.find(b => b.id === c.l) : null, { dar, tirar } = L().aConferir(c, livro);
        let x = c;
        for (const m of dar) { darPremio(pc, x, m); x = L().marcar(x, m.id, true, m); feitos.push({ pc, c: x, m, dar: true }); mudou = true; }
        for (const m of tirar) { tirarPremio(pc, x, m); x = L().marcar(x, m.id, false, livro && livro.esconder ? null : m); feitos.push({ pc, c: x, m, dar: false }); mudou = true; }
        return x;
      });
      if (mudou) gravarLista(pc, lista);
    }
    return feitos;
  }
  // depois de uma mudança aqui: confere, salva, avisa e redesenha
  function depois(pc, avisoBase, desfazer) {
    const feitos = conferirTudo();
    save(); renderFicha();
    const ex = X(); if (!ex) return;
    const ganhos = feitos.filter(f => f.dar && f.pc === pc), perdas = feitos.filter(f => !f.dar && f.pc === pc);
    let t = avisoBase || '';
    if (ganhos.length) t += (t ? ' ' : '') + (pc.nome || 'O personagem') + ' ganhou ' + ganhos.map(f => L().textoDoPremio(f.m)).join(', ') + '.';
    if (perdas.length) t += (t ? ' ' : '') + 'Saiu: ' + perdas.map(f => L().textoDoPremio(f.m)).join(', ') + '.';
    if (t) { if (desfazer) ex.aviso(t, 'Desfazer', desfazer, 9000); else toast(t); }
  }
  /* Chamado pela página ao desenhar (o que chega da mesa: a leitura de um jogador): confere e, se mudou, salva e avisa. */
  function aoDesenhar() {
    const feitos = conferirTudo();
    if (!feitos.length) return false;
    save();
    const g = feitos.filter(f => f.dar);
    if (g.length) toast(g.map(f => (f.pc.nome || 'Alguém') + ' chegou a ' + f.m.em + ' em “' + f.c.nome + '”: ' + L().textoDoPremio(f.m)).join(' · '));
    return true;
  }

  /* O Desfazer: a leitura volta ao que era (os pontos, o ajuste, as leituras), mas o que já foi dado continua marcado
     como está agora — assim a conferência dá ou tira o que for preciso. O livro que tinha saído volta sem nada dado; o
     que tinha entrado sai, com o que deu. */
  function voltarPara(pc, antes) {
    const agora = listaDe(pc), velha = L().norm(antes), out = [];
    for (const c of velha) {
      const atual = agora.find(x => x.id === c.id);
      if (atual) out.push(L().leituraDe(Object.assign({}, c, { metas: atual.metas })));
      else out.push(L().leituraDe(Object.assign({}, c, { metas: c.metas.map(m => ({ id: m.id, em: m.em, tipo: m.tipo, nome: m.nome, desc: m.desc, uso: m.uso })) })));
    }
    for (const c of agora) if (!velha.some(x => x.id === c.id)) for (const m of c.metas) if (m.ok) tirarPremio(pc, c, m);
    gravarLista(pc, out);
  }

  /* ---------- ler ---------- */
  function ler(pc, cid) {
    if (!podeLer(pc)) return;
    const lista = listaDe(pc), i = lista.findIndex(c => c.id === cid);
    if (i < 0) return;
    const c = lista[i], d = L().dadoDe(c);
    if (L().terminado(c)) { toast('“' + c.nome + '” já foi lido até o fim.'); return; }
    let r;
    try { r = rolarExpressao(d.expr.replace('−', '-')); } catch (err) { toast('Não deu para rolar ' + d.expr + ': ' + err.message); return; }
    const antes = JSON.parse(JSON.stringify(pc.leitura || [])), pts = L().depoisDe(c, r.total);
    const quem = naMesa() && M().mestre() && M().deJogador(pc) ? 'mestre' : (pc.nome || '');
    lista[i] = Object.assign({}, c, { pts, hist: [{ v: r.total, t: Date.now(), r: r.expr + ' ' + r.detalhe, q: quem }].concat(c.hist || []) });
    gravarLista(pc, lista);
    try { logar({ tipo: 'livre', quem: pc.nome, pc: pc.id, det: 'Leitura · ' + c.nome + ' · ' + r.expr + '  ' + r.detalhe + ' → ' + pts + ' de ' + c.total, total: r.total, dd: r.dd }); } catch (err) { /* sem registro */ }
    const base = (pc.nome || 'O personagem') + ' leu “' + c.nome + '”: +' + r.total + ' (' + pts + ' de ' + c.total + ')' + (pts >= c.total ? ' — terminou o livro!' : '.');
    depois(pc, base, mestra() ? () => { voltarPara(pc, antes); depois(pc, 'A leitura foi desfeita.'); } : null);
  }
  // quem mestra muda os pontos à mão, ou o ajuste deste personagem
  function mudarCopia(pc, cid, fn, aviso) {
    if (!mestra() || !podeLer(pc)) return;
    const antes = JSON.parse(JSON.stringify(pc.leitura || [])), lista = listaDe(pc), i = lista.findIndex(c => c.id === cid);
    if (i < 0) return;
    const novo = fn(Object.assign({}, lista[i]));
    if (!novo) return;
    lista[i] = novo; gravarLista(pc, lista);
    if (JSON.stringify(pc.leitura || []) === JSON.stringify(antes)) return;
    depois(pc, aviso, () => { voltarPara(pc, antes); depois(pc, 'Desfeito.'); });
  }
  function tirarCopia(pc, cid) {
    if (!mestra()) return;
    const antes = JSON.parse(JSON.stringify(pc.leitura || [])), c = listaDe(pc).find(x => x.id === cid);
    if (!c) return;
    // os prêmios que o livro deu saem junto
    for (const m of c.metas) if (m.ok) tirarPremio(pc, c, m);
    gravarLista(pc, listaDe(pc).filter(x => x.id !== cid));
    const voltar = () => { voltarPara(pc, antes); depois(pc, '“' + c.nome + '” voltou para a ficha.'); };
    save(); renderFicha();
    const ex = X(); if (ex) ex.aviso('“' + c.nome + '” saiu da ficha de ' + (pc.nome || 'o personagem') + (c.metas.some(m => m.ok) ? ' (com o que o livro deu)' : '') + '.', 'Desfazer', voltar, 9000);
  }
  function darLivro(pc, livro) {
    if (!mestra() || !usa(pc)) return;
    if (listaDe(pc).some(c => c.l === livro.id)) { toast((pc.nome || 'O personagem') + ' já tem “' + livro.nome + '”.'); return; }
    const c = L().copiaDoLivro(livro, 'lc_' + rnd());
    if (!c) return;
    const antes = JSON.parse(JSON.stringify(pc.leitura || []));
    gravarLista(pc, listaDe(pc).concat([c]));
    depois(pc, '“' + livro.nome + '” entrou na ficha de ' + (pc.nome || 'o personagem') + ' (0 de ' + c.total + ').', () => { voltarPara(pc, antes); depois(pc, 'Desfeito.'); });
  }
  // o livro mudou na estante: todas as fichas que o leem recebem o texto novo (os pontos ficam)
  function espalhar(livro) {
    let n = 0;
    for (const pc of S.personagens || []) {
      const l = listaDe(pc);
      if (!l.some(c => c.l === livro.id)) continue;
      gravarLista(pc, l.map(c => (c.l === livro.id ? L().copiaDoLivro(livro, c.id, c) || c : c))); n++;
    }
    return n;
  }

  /* ---------- o desenho ---------- */
  const marca = pc => { const l = listaDe(pc); return l.length ? (l.filter(c => !L().terminado(c)).length || '✓') : ''; };
  function premioHtml(m, comSegredo) {
    if (!m || !m.tipo) return '<span class="lvesc">Prêmio escondido</span>';
    return `<span class="lvtipo lv-${e(m.tipo)}">${e(L().NOME_TIPO[m.tipo])}</span> <b>${e(m.nome || '(sem nome)')}</b>${m.desc ? ` <span class="lvmd">— ${e(m.desc)}</span>` : ''}${comSegredo ? ' <span class="tagseg" title="O jogador só vê este prêmio quando chegar lá">escondido</span>' : ''}`;
  }
  function cartao(pc, c, bib, M_, ed) {
    const livro = c.l ? bib.find(b => b.id === c.l) : null, d = L().dadoDe(c), pct = Math.round(L().fracao(c) * 100), fim = L().terminado(c);
    const metas = c.metas.map(m => {
      const daBib = M_ && livro ? livro.metas.find(x => x.id === m.id) : null, alc = c.pts >= m.em;
      return `<li class="${alc ? 'ok' : ''}"><span class="lvem mono">${alc ? '✓ ' : ''}${m.em}</span> ${premioHtml(daBib || m, !!(M_ && c.esconder && !m.ok))}</li>`;
    }).join('');
    const marcos = c.metas.map(m => `<span class="lvmarco${c.pts >= m.em ? ' ok' : ''}" style="left:${Math.min(100, Math.round(m.em / c.total * 1000) / 10)}%" title="${e(m.em + ' — ' + (m.tipo || (M_ && livro) ? L().textoDoPremio((M_ && livro && livro.metas.find(x => x.id === m.id)) || m) : 'prêmio escondido'))}"></span>`).join('');
    const ult = (c.hist || []).slice(0, 3).map(h => `+${h.v}${h.q && h.q !== pc.nome ? ' (' + e(h.q) + ')' : ''}`).join(' · ');
    const k = e(pc.id + '|' + c.id);
    return `<div class="lvcard${fim ? ' fim' : ''}" data-lvc="${k}">
      <div class="lvtopo"><b class="lvnome">${e(c.nome)}</b>${fim ? '<span class="lvfim">lido até o fim</span>' : ''}
        <span class="lvpts mono">${c.pts} <small>de ${c.total}</small></span>
        ${M_ ? `<button type="button" class="mini" data-lvedit="${k}" title="Muda o livro: o nome, a descrição, o total, o dado e as metas (vale para todos que o leem)">Editar</button>` : ''}
        ${M_ && ed ? `<button type="button" class="mini danger" data-lvtira="${k}" title="Tira o livro desta ficha (o que ele deu sai junto)">Tirar</button>` : ''}</div>
      ${c.desc ? `<p class="lvd">${e(c.desc)}</p>` : ''}
      <div class="lvbarra" role="img" aria-label="${e(c.nome + ': ' + c.pts + ' de ' + c.total)}"><i style="width:${pct}%"></i>${marcos}</div>
      ${metas ? `<ul class="lvmetas">${metas}</ul>` : '<p class="hint" style="margin:0">Este livro não tem metas.</p>'}
      <div class="lvacoes">
        ${ed && !fim ? `<button type="button" class="mini primary" data-lvler="${k}" title="Rola ${e(d.expr)} e soma na barra">Ler · ${e(d.expr)}</button>` : ''}
        ${!ed && !fim ? `<span class="hint">Cada leitura: ${e(d.expr)}</span>` : ''}
        ${M_ && ed ? `<label class="lvcampo" title="Os pontos deste personagem (Enter ou sair do campo grava)">Pontos <input type="number" min="0" max="${c.total}" data-lvpts="${k}" value="${c.pts}"></label>
          <label class="lvcampo" title="Outro dado só para este personagem (em branco: o do livro, ${e(c.dado)})">Dado <input type="text" data-lvajd="${k}" value="${e((c.aj && c.aj.dado) || '')}" placeholder="${e(c.dado)}" autocomplete="off"></label>
          <label class="lvcampo" title="Outro bônus fixo só para este personagem (em branco: o do livro, ${c.fixa})">Bônus <input type="number" data-lvajf="${k}" value="${c.aj && c.aj.fixa !== undefined ? c.aj.fixa : ''}" placeholder="${c.fixa}"></label>` : ''}
        ${d.ajustado ? '<span class="tagseg" title="Este personagem rola diferente do livro">ajuste</span>' : ''}
      </div>
      ${ult ? `<div class="lvhist hint">Últimas leituras: ${ult}</div>` : ''}
    </div>`;
  }
  function painel(pc) {
    if (!L() || !usa(pc)) return '';
    const lista = listaDe(pc), M_ = mestra(), ed = podeLer(pc), bib = M_ ? bibDe() : [];
    const con = L().conhecimentos(lista);
    return `<div class="panel" id="painelLeitura" data-lvpc="${e(pc.id)}">
      <div class="hd"><span class="eyebrow">${ICONE} Leitura</span>
        <span class="hint" style="margin-left:8px">${lista.length ? (lista.length === 1 ? '1 livro' : lista.length + ' livros') : 'nenhum livro'}</span>
        <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
        ${M_ ? `<button type="button" class="mini" data-lvestante="1" title="Os livros da mesa: o total, o dado, as metas e os prêmios">Estante…</button>${ed ? '<button type="button" class="mini primary" data-lvdar="1">+ Dar livro</button>' : ''}` : ''}</span></div>
      <div class="bd">
        <div class="lvs">${lista.map(c => cartao(pc, c, bib, M_, ed)).join('') || `<div class="hint">${M_ ? 'Nenhum livro. “+ Dar livro” põe um livro da estante nesta ficha (a barra começa em 0).' : 'Nenhum livro ainda. Quem mestra dá os livros.'}</div>`}</div>
        ${con.length ? `<div class="lvcon"><span class="eyebrow">Conhecimentos</span><ul>${con.map(x => `<li><b>${e(x.nome)}</b>${x.desc ? ' — ' + e(x.desc) : ''} <span class="hint">(${e(x.livro)})</span></li>`).join('')}</ul></div>` : ''}
      </div>
    </div>`;
  }

  /* ---------- as janelas (quem mestra) ---------- */
  function linhaMeta(m, total) {
    const id = e(m.id);
    return `<div class="lvmeta-ed" data-lvm="${id}">
      <label class="f"><span class="eyebrow">Em</span><input type="number" min="1" max="${total}" data-lvmem value="${m.em}"></label>
      <label class="f"><span class="eyebrow">Ganha</span><select data-lvmtipo>${L().TIPOS.map(([k, n]) => `<option value="${k}"${m.tipo === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="f lvmeta-uso"${m.tipo === 'skill' ? '' : ' hidden'}><span class="eyebrow">Tipo</span><select data-lvmuso>${L().USOS.map(u => `<option${(m.uso || 'Ativo') === u ? ' selected' : ''}>${u}</option>`).join('')}</select></label>
      <label class="f lvmeta-nome"><span class="eyebrow">Nome</span><input data-lvmnome maxlength="${L().LIM.nome}" value="${e(m.nome || '')}" placeholder="ex.: Runas antigas" autocomplete="off"></label>
      <button type="button" class="mini danger" data-lvmx title="Tirar esta meta" aria-label="Tirar esta meta">×</button>
      <label class="f lvmeta-desc"><span class="eyebrow">O que dá</span><textarea rows="1" data-lvmdesc maxlength="${L().LIM.desc}" placeholder="ex.: lê as runas do tempo dos anões">${e(m.desc || '')}</textarea></label>
    </div>`;
  }
  function editorLivro(livroId, aoSalvar) {
    const ex = X(); if (!ex || !mestra()) return;
    const bib = bibDe(), l = livroId ? bib.find(b => b.id === livroId) : null;
    const v = l || { id: 'lv_' + rnd(), nome: '', desc: '', total: 300, dado: L().DADO_PADRAO, fixa: 0, esconder: false, metas: [] };
    const quem = (leitores()[v.id] || []);
    const { m, fechar } = ex.janela(l ? 'Livro: ' + l.nome : 'Novo livro', `
      ${quem.length ? `<p class="hint" style="margin:0 0 8px">Quem lê: ${e(quem.join(', '))}. Mudar aqui muda na ficha de ${quem.length === 1 ? 'quem lê' : 'todos'}; os pontos de cada um ficam.</p>` : ''}
      <label class="f"><span class="eyebrow">Nome</span><input data-lvn maxlength="${L().LIM.nome}" value="${e(v.nome)}" placeholder="ex.: Tratado das Runas" autocomplete="off"></label>
      <label class="f"><span class="eyebrow">Descrição (o jogador vê)</span><textarea rows="2" data-lvd maxlength="${L().LIM.desc}">${e(v.desc)}</textarea></label>
      <div class="lvnums">
        <label class="f"><span class="eyebrow">Total da barra</span><input type="number" min="1" max="${L().LIM.total}" data-lvt value="${v.total}"></label>
        <label class="f"><span class="eyebrow">Dado de cada leitura</span><input data-lvdado value="${e(v.dado)}" placeholder="1d100" autocomplete="off"></label>
        <label class="f"><span class="eyebrow">Bônus fixo</span><input type="number" data-lvfixa value="${v.fixa}"></label>
      </div>
      <label class="chk" style="display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" data-lvesc ${v.esconder ? 'checked' : ''} style="width:auto;flex:none;margin-top:3px"> <span>Esconder os prêmios (o jogador vê as metas, mas o prêmio só quando chegar lá)</span></label>
      <span class="eyebrow" style="display:block;margin-top:6px">Metas (em que ponto da barra, e o que ganha)</span>
      <div data-lvmetas>${v.metas.map(x => linhaMeta(x, v.total)).join('')}</div>
      <button type="button" class="mini" data-lvmmais style="margin-top:6px">+ Meta</button>
      <p class="hint itjerro" data-lverro hidden></p>
      <div class="modalacts"><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-lvok>${l ? 'Salvar' : 'Criar'}</button></span></div>`, 640);
    const caixa = q(m, '[data-lvmetas]'), erro = q(m, '[data-lverro]'), nome = q(m, '[data-lvn]');
    const ligarLinha = row => {
      q(row, '[data-lvmx]').onclick = () => row.remove();
      q(row, '[data-lvmtipo]').onchange = ev => { q(row, '.lvmeta-uso').hidden = ev.target.value !== 'skill'; };
    };
    qa(caixa, '[data-lvm]').forEach(ligarLinha);
    q(m, '[data-lvmmais]').onclick = () => {
      const total = Math.max(1, Math.round(+q(m, '[data-lvt]').value) || 1), ems = qa(caixa, '[data-lvmem]').map(i => +i.value || 0);
      const em = Math.min(total, (ems.length ? Math.max(...ems) : 0) + Math.max(1, Math.round(total / 4)));
      caixa.insertAdjacentHTML('beforeend', linhaMeta({ id: 'mt_' + rnd().slice(0, 6), em, tipo: 'skill', nome: '', desc: '' }, total));
      const row = caixa.lastElementChild; ligarLinha(row); q(row, '[data-lvmnome]').focus();
    };
    nome.focus();
    q(m, '[data-lvok]').onclick = () => {
      const n = nome.value.trim();
      if (!n) { erro.textContent = 'Escreva o nome do livro.'; erro.hidden = false; nome.focus(); return; }
      const dadoTxt = q(m, '[data-lvdado]').value.trim();
      if (dadoTxt && !L().dadoLimpo(dadoTxt)) { erro.textContent = 'O dado precisa ser como 1d100, d20 ou 2d6 (o bônus vai no campo ao lado).'; erro.hidden = false; q(m, '[data-lvdado]').focus(); return; }
      const total = Math.max(1, Math.round(+q(m, '[data-lvt]').value) || 1);
      const metas = qa(caixa, '[data-lvm]').map(r => ({ id: r.dataset.lvm, em: +q(r, '[data-lvmem]').value, tipo: q(r, '[data-lvmtipo]').value, uso: q(r, '[data-lvmuso]').value, nome: q(r, '[data-lvmnome]').value, desc: q(r, '[data-lvmdesc]').value }));
      const fora = metas.find(x => !(x.em >= 1 && x.em <= total));
      if (fora) { erro.textContent = 'Cada meta precisa ficar entre 1 e ' + total + ' (o total da barra).'; erro.hidden = false; return; }
      const novo = L().livroDe({ id: v.id, nome: n, desc: q(m, '[data-lvd]').value, total, dado: dadoTxt || L().DADO_PADRAO, fixa: +q(m, '[data-lvfixa]').value || 0, esconder: q(m, '[data-lvesc]').checked, metas });
      fechar();
      const f0 = foto();
      porBib(bibDe().filter(b => b.id !== novo.id).concat([novo]));
      const n2 = espalhar(novo);
      const feitos = conferirTudo();
      save(); renderFicha();
      const ex2 = X();
      if (ex2) ex2.aviso('“' + novo.nome + '” ' + (l ? 'foi salvo' : 'entrou na estante') + (n2 ? ' (mudou em ' + (n2 === 1 ? '1 ficha' : n2 + ' fichas') + ')' : '') + (feitos.length ? '; ' + feitos.length + ' prêmio(s) conferido(s)' : '') + '.', 'Desfazer', () => voltarFoto(f0), 9000);
      if (aoSalvar) aoSalvar(novo);
    };
  }
  // uma foto da estante e das leituras de todos (para o Desfazer de uma mudança na estante)
  const foto = () => ({ bib: bibDe(), pcs: (S.personagens || []).map(pc => [pc.id, JSON.parse(JSON.stringify(pc.leitura || null)), JSON.parse(JSON.stringify(pc.habilidades || null))]) });
  function voltarFoto(f) {
    porBib(f.bib);
    for (const [id, lt, hb] of f.pcs) { const pc = pcDe(id); if (!pc) continue; if (lt) pc.leitura = lt; else delete pc.leitura; if (hb) pc.habilidades = hb; else delete pc.habilidades; }
    conferirTudo(); save(); renderFicha();
  }
  function estante(pcAtual) {
    const ex = X(); if (!ex || !mestra()) return;
    const corpo = () => {
      const b = bibDe(), quem = leitores();
      return `<p class="hint" style="margin:0 0 8px">Os livros da mesa. ${naMesa() ? 'Só quem mestra vê a estante (os prêmios escondidos ficam só com você).' : ''}</p>
        <div class="lvest">${b.map(l => `<div class="lvestl">
          <div><b>${e(l.nome)}</b> <span class="hint">${l.total} pontos · ${e(l.dado)}${l.fixa ? (l.fixa > 0 ? '+' : '−') + Math.abs(l.fixa) : ''} · ${l.metas.length === 1 ? '1 meta' : l.metas.length + ' metas'}${l.esconder ? ' · prêmios escondidos' : ''}</span>
            ${(quem[l.id] || []).length ? `<div class="hint">Lendo: ${e(quem[l.id].join(', '))}</div>` : ''}</div>
          <span style="margin-left:auto;display:flex;gap:6px">${pcAtual && usa(pcAtual) && !listaDe(pcAtual).some(c => c.l === l.id) ? `<button type="button" class="mini primary" data-lvestdar="${e(l.id)}" title="Dá este livro a ${e(pcAtual.nome || 'este personagem')}">Dar a ${e(pcAtual.nome || 'este')}</button>` : ''}
            <button type="button" class="mini" data-lvested="${e(l.id)}">Editar</button><button type="button" class="mini danger" data-lvestx="${e(l.id)}">Apagar</button></span></div>`).join('') || '<div class="hint">A estante está vazia.</div>'}</div>
        <div class="modalacts"><button type="button" class="primary" data-lvestnovo>+ Novo livro</button><span style="margin-left:auto"><button type="button" data-jcancela>Fechar</button></span></div>`;
    };
    const { m, fechar } = ex.janela('Estante', corpo(), 620);
    const ligar = () => {
      const bd = q(m, '.bd');
      qa(bd, '[data-jcancela]').forEach(b => b.onclick = fechar);
      const novo = q(bd, '[data-lvestnovo]'); if (novo) novo.onclick = () => { fechar(); editorLivro(null, l => { if (pcAtual) estante(pcAtual); }); };
      qa(bd, '[data-lvested]').forEach(b => b.onclick = () => { fechar(); editorLivro(b.dataset.lvested, () => estante(pcAtual)); });
      qa(bd, '[data-lvestdar]').forEach(b => b.onclick = () => { const l = bibDe().find(x => x.id === b.dataset.lvestdar); fechar(); if (l && pcAtual) darLivro(pcAtual, l); });
      qa(bd, '[data-lvestx]').forEach(b => b.onclick = () => {
        const l = bibDe().find(x => x.id === b.dataset.lvestx); if (!l) return;
        const n = (leitores()[l.id] || []).length;
        if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = n ? 'Apagar mesmo? (' + n + ' lendo)' : 'Clique de novo para apagar'; return; }
        const f0 = foto();
        porBib(bibDe().filter(x => x.id !== l.id)); save();
        bd.innerHTML = corpo(); ligar();
        const ex2 = X(); if (ex2) ex2.aviso('“' + l.nome + '” saiu da estante.' + (n ? ' Nas fichas, a leitura continua (sem os prêmios escondidos).' : ''), 'Desfazer', () => voltarFoto(f0), 9000);
      });
    };
    ligar();
  }
  function escolherLivro(pc) {
    const ex = X(); if (!ex || !mestra()) return;
    const b = bibDe().filter(l => !listaDe(pc).some(c => c.l === l.id));
    if (!b.length) { editorLivro(null, l => darLivro(pc, l)); return; }
    const { m, fechar } = ex.janela('Dar um livro a ' + (pc.nome || 'este personagem'), `
      <div class="lvest">${b.map(l => `<button type="button" class="lvescolha" data-lvescolha="${e(l.id)}"><b>${e(l.nome)}</b> <span class="hint">${l.total} pontos · ${l.metas.length === 1 ? '1 meta' : l.metas.length + ' metas'}</span></button>`).join('')}</div>
      <div class="modalacts"><button type="button" data-lvnovo>+ Novo livro…</button><span style="margin-left:auto"><button type="button" data-jcancela>Cancelar</button></span></div>`, 520);
    qa(m, '[data-lvescolha]').forEach(x => x.onclick = () => { const l = bibDe().find(y => y.id === x.dataset.lvescolha); fechar(); if (l) darLivro(pc, l); });
    q(m, '[data-lvnovo]').onclick = () => { fechar(); editorLivro(null, l => darLivro(pc, l)); };
  }

  /* (lote 223) "Editar" no cartão do livro: abre o livro da estante. Se ele não estiver mais na estante (apagado, ou
     dado antes dela), volta para a estante a partir do que a ficha tem, e então abre. */
  function editarDaFicha(pc, cid) {
    if (!mestra() || !L()) return;
    const c = listaDe(pc).find(x => x.id === cid); if (!c) return;
    let id = c.l && bibDe().some(b => b.id === c.l) ? c.l : null;
    if (!id) {
      const livro = L().livroDe({ id: c.l || 'lv_' + rnd(), nome: c.nome, desc: c.desc, total: c.total, dado: c.dado, fixa: c.fixa, esconder: c.esconder, metas: c.metas });
      porBib(bibDe().filter(b => b.id !== livro.id).concat([livro]));
      if (!c.l) gravarLista(pc, listaDe(pc).map(x => (x.id === cid ? Object.assign({}, x, { l: livro.id }) : x)));
      save(); id = livro.id;
    }
    editorLivro(id);
  }

  /* ---------- os toques ---------- */
  const doK = k => { const [pid, cid] = String(k).split('|'); return { pc: pcDe(pid), cid }; };
  function ligar(host) {
    const pn = host.querySelector('#painelLeitura'); if (!pn) return;
    const pc = pcDe(pn.dataset.lvpc); if (!pc) return;
    qa(pn, '[data-lvler]').forEach(b => b.onclick = () => { const x = doK(b.dataset.lvler); if (x.pc) ler(x.pc, x.cid); });
    const est = q(pn, '[data-lvestante]'); if (est) est.onclick = () => estante(pc);
    const dar = q(pn, '[data-lvdar]'); if (dar) dar.onclick = () => escolherLivro(pc);
    qa(pn, '[data-lvedit]').forEach(b => b.onclick = () => { const x = doK(b.dataset.lvedit); if (x.pc) editarDaFicha(x.pc, x.cid); });
    qa(pn, '[data-lvtira]').forEach(b => b.onclick = () => {
      if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Tirar mesmo?'; return; }
      const x = doK(b.dataset.lvtira); if (x.pc) tirarCopia(x.pc, x.cid);
    });
    const grava = (sel, fn) => qa(pn, sel).forEach(i => {
      const ir = () => { const x = doK(i.dataset[Object.keys(i.dataset)[0]]); if (x.pc) fn(x.pc, x.cid, i.value); };
      i.onchange = ir; i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); } };
    });
    grava('[data-lvpts]', (p, cid, v) => mudarCopia(p, cid, c => Object.assign(c, { pts: Math.max(0, Math.min(c.total, Math.round(+v) || 0)) }), 'Os pontos de ' + (p.nome || 'o personagem') + ' mudaram.'));
    grava('[data-lvajd]', (p, cid, v) => {
      const d = String(v || '').trim();
      if (d && !L().dadoLimpo(d)) { toast('O dado precisa ser como 1d100, d20 ou 2d6.'); renderFicha(); return; }
      mudarCopia(p, cid, c => { const aj = Object.assign({}, c.aj || {}); if (d) aj.dado = L().dadoLimpo(d); else delete aj.dado; c.aj = aj; return c; }, 'O dado de ' + (p.nome || 'o personagem') + ' neste livro mudou.');
    });
    grava('[data-lvajf]', (p, cid, v) => mudarCopia(p, cid, c => { const aj = Object.assign({}, c.aj || {}); if (String(v).trim() === '') delete aj.fixa; else aj.fixa = Math.round(+v) || 0; c.aj = aj; return c; }, 'O bônus de ' + (p.nome || 'o personagem') + ' neste livro mudou.'));
  }

  return { painel, ligar, marca, listaDe, bibDe, conferirTudo, aoDesenhar, ler, darLivro, estante, editorLivro };
})();
