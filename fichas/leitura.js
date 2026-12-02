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
  // (lote 231) livro ou treino: as palavras de cada um
  const ehTreino = x => !!x && x.k === 'treino';
  const W = x => (ehTreino(x)
    ? { um: 'treino', Um: 'Treino', o: 'o treino', O: 'O treino', novo: 'Novo treino', ler: 'Treinar', leu: 'treinou', fim: 'treinado até o fim', terminou: 'terminou o treino!', dado: 'Dado de cada treino', ex: 'ex.: Corrida na areia', Dar: '+ Dar treino', esse: 'este treino', deste: 'deste treino' }
    : { um: 'livro', Um: 'Livro', o: 'o livro', O: 'O livro', novo: 'Novo livro', ler: 'Ler', leu: 'leu', fim: 'lido até o fim', terminou: 'terminou o livro!', dado: 'Dado de cada leitura', ex: 'ex.: Tratado das Runas', Dar: '+ Dar livro', esse: 'este livro', deste: 'deste livro' });
  const HB = () => (typeof FichasHabs !== 'undefined' ? FichasHabs : null);
  const APT = () => (typeof FichasApt !== 'undefined' ? FichasApt : null);
  const DSV = () => (typeof FichasDesv !== 'undefined' ? FichasDesv : null);
  const VIC = () => (typeof FichasVic !== 'undefined' ? FichasVic : null);
  const bibHab = () => { try { return HB() && HB().bibDe ? HB().bibDe() : []; } catch (_) { return []; } };
  const bibApt = () => { try { return APT() && APT().bibDe ? APT().bibDe() : []; } catch (_) { return []; } };
  const bibDsv = () => { try { return DSV() && DSV().bibDe ? DSV().bibDe() : []; } catch (_) { return []; } };
  const bibVic = () => { try { return VIC() && VIC().bibDe ? VIC().bibDe() : []; } catch (_) { return []; } };
  const lugaresOcultos = () => { try { return M() && M().lugaresOcultos ? M().lugaresOcultos() : []; } catch (_) { return []; } };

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
    // (lote 231) a habilidade da biblioteca (a Oficina): entra pronta (mapa, graus, Overdrive), com o id do prêmio
    if (m.tipo === 'hab') {
      const mo = bibHab().find(b => b.id === m.ref), Hh = window.TC && TC.habilidades;
      if (!mo || !Hh) return false;
      const l = Array.isArray(pc.habilidades) ? pc.habilidades : (pc.habilidades = []);
      if (l.some(h => h && (h.id === id || h.m === mo.id))) return false;
      const nova = Hh.copia(mo); nova.id = id;
      nova.desc = ((nova.desc ? nova.desc + '\n' : '') + '» De ' + (ehTreino(c) ? 'treino' : 'livro') + ': “' + c.nome + '”.').slice(0, 2000);
      l.push(nova); return true;
    }
    const daBib = (lista, f) => { const mo = m.ref ? lista.find(b => b.id === m.ref) : null; return mo ? f(mo) : {}; };
    if (m.tipo === 'aptidao') return APT() && APT().darDeFora ? APT().darDeFora(pc, Object.assign(daBib(bibApt(), mo => Object.assign({}, mo, { id: undefined })), { id, n: m.nome || 'Aptidão de ' + c.nome, d: m.desc || '' })) : false;
    if (m.tipo === 'desv') return DSV() && DSV().darDeFora ? DSV().darDeFora(pc, Object.assign(daBib(bibDsv(), mo => Object.assign({}, mo, { id: undefined })), { id, n: m.nome || 'Desvantagem de ' + c.nome, d: m.desc || '' })) : false;
    if (m.tipo === 'vicio') return VIC() && VIC().darDeFora ? VIC().darDeFora(pc, { id, ref: m.ref, n: m.nome, d: m.desc }) : false;
    // o ponto de atributo do treino: em skills.ganhos (as contas somam como a árvore somava)
    if (m.tipo === 'atrib') {
      const sk = pc.skills && typeof pc.skills === 'object' ? pc.skills : (pc.skills = { arvores: [], pontos: {}, alocados: {} });
      const g = Object.assign({}, sk.ganhos || {});
      if (g[id]) return false;
      g[id] = { k: m.ch, v: m.v || 1, n: c.nome }; sk.ganhos = g; return true;
    }
    // o lugar no mapa: o pedido vai para o Mapa-múndi (que revela, abre a névoa e publica)
    if (m.tipo === 'local') { if (M() && M().pedirRevelar) M().pedirRevelar({ id, mapa: m.mapa, obj: m.ref, por: c.nome + ' — ' + (pc.nome || '') }); return true; }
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
    if (m.tipo === 'hab') {
      if (!Array.isArray(pc.habilidades) || !pc.habilidades.some(h => h && h.id === id)) return false;
      pc.habilidades = pc.habilidades.filter(h => !h || h.id !== id); return true;
    }
    if (m.tipo === 'aptidao') return APT() && APT().tirarDeFora ? APT().tirarDeFora(pc, id) : false;
    if (m.tipo === 'desv') return DSV() && DSV().tirarDeFora ? DSV().tirarDeFora(pc, id) : false;
    if (m.tipo === 'vicio') return VIC() && VIC().tirarDeFora ? VIC().tirarDeFora(pc, id) : false;
    if (m.tipo === 'atrib') {
      const sk = pc.skills; if (!sk || !sk.ganhos || !sk.ganhos[id]) return false;
      const g = Object.assign({}, sk.ganhos); delete g[id]; if (Object.keys(g).length) sk.ganhos = g; else delete sk.ganhos; return true;
    }
    return true;                                         // (o lugar revelado no mapa fica revelado)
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
    if (L().terminado(c)) { toast('“' + c.nome + '” já foi ' + W(c).fim + '.'); return; }
    let r;
    try { r = rolarExpressao(d.expr.replace('−', '-')); } catch (err) { toast('Não deu para rolar ' + d.expr + ': ' + err.message); return; }
    const antes = JSON.parse(JSON.stringify(pc.leitura || [])), pts = L().depoisDe(c, r.total);
    const quem = naMesa() && M().mestre() && M().deJogador(pc) ? 'mestre' : (pc.nome || '');
    lista[i] = Object.assign({}, c, { pts, hist: [{ v: r.total, t: Date.now(), r: r.expr + ' ' + r.detalhe, q: quem }].concat(c.hist || []) });
    gravarLista(pc, lista);
    try { logar({ tipo: 'livre', quem: pc.nome, pc: pc.id, det: (ehTreino(c) ? 'Treino · ' : 'Leitura · ') + c.nome + ' · ' + r.expr + '  ' + r.detalhe + ' → ' + pts + ' de ' + c.total, total: r.total, dd: r.dd }); } catch (err) { /* sem registro */ }
    const base = (pc.nome || 'O personagem') + ' ' + W(c).leu + ' “' + c.nome + '”: +' + r.total + ' (' + pts + ' de ' + c.total + ')' + (pts >= c.total ? ' — ' + W(c).terminou : '.');
    depois(pc, base, mestra() ? () => { voltarPara(pc, antes); depois(pc, 'A leitura foi desfeita.'); } : null);
    efeitoDeLer(pc, c, pts);
  }
  /* (lote 242) Com cara de jogo: o livro abre (ou o haltere sobe, no treino) por cima do cartão, os blocos novos piscam,
     e os sons — a página, a meta alcançada (moeda) e o fim (fanfarra). */
  function efeitoDeLer(pc, c, pts) {
    const meta = (c.metas || []).some(m => c.pts < m.em && pts >= m.em), fim = pts >= c.total;
    try { const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) { S0.tocar(ehTreino(c) ? 'passo' : 'livro'); if (fim) setTimeout(() => S0.tocar('fanfarra'), 500); else if (meta) setTimeout(() => S0.tocar('moeda'), 400); } } catch (e) { /* sem som */ }
    setTimeout(() => {
      const card = document.querySelector('[data-lvc="' + (window.CSS && CSS.escape ? CSS.escape(pc.id + '|' + c.id) : pc.id + '|' + c.id) + '"]');
      if (!card) return;
      const fx = document.createElement('div');
      fx.className = 'lvfx' + (ehTreino(c) ? ' treino' : '') + (fim ? ' fim' : meta ? ' meta' : '');
      fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = ehTreino(c)
        ? '<svg viewBox="0 0 64 40" width="64" height="40"><g class="lvh"><rect x="6" y="10" width="8" height="20" rx="2"/><rect x="50" y="10" width="8" height="20" rx="2"/><rect x="14" y="17" width="36" height="6" rx="2"/></g></svg>'
        : '<svg viewBox="0 0 64 40" width="64" height="40"><path class="lvcapa" d="M32 8 L6 4 V34 L32 38 L58 34 V4 Z"/><path class="lvpag e" d="M32 10 L9 7 V31 L32 35 Z"/><path class="lvpag d" d="M32 10 L55 7 V31 L32 35 Z"/><path class="lvvira" d="M32 10 L55 7 V31 L32 35 Z"/></svg>';
      card.append(fx);
      card.classList.add('lvpulso');
      setTimeout(() => { fx.remove(); card.classList.remove('lvpulso'); }, 1500);
    }, 60);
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
    if (listaDe(pc).some(c => c.l === livro.id)) { toast((pc.nome || 'O personagem') + ' já tem “' + livro.nome + '”.'); return; }      // (livro ou treino)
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
    return `<span class="lvtipo lv-${e(m.tipo)}">${e(L().NOME_TIPO[m.tipo])}</span> <b>${e(L().nomeDoPremio(m) || '(sem nome)')}</b>${m.desc ? ` <span class="lvmd">— ${e(m.desc)}</span>` : ''}${comSegredo ? ' <span class="tagseg" title="O jogador só vê este prêmio quando chegar lá">escondido</span>' : ''}`;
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
      <div class="lvtopo"><b class="lvnome">${e(c.nome)}</b>${fim ? `<span class="lvfim">${W(c).fim}</span>` : ''}
        <span class="lvpts mono">${c.pts} <small>de ${c.total}</small></span>
        ${M_ ? `<button type="button" class="mini" data-lvedit="${k}" title="Muda ${W(c).o}: o nome, a descrição, o total, o dado e as metas (vale para todos)">Editar</button>` : ''}
        ${M_ && ed ? `<button type="button" class="mini danger" data-lvtira="${k}" title="Tira ${W(c).o} desta ficha (o que deu sai junto)">Tirar</button>` : ''}</div>
      ${c.desc ? `<p class="lvd">${e(c.desc)}</p>` : ''}
      <div class="lvbarra" role="img" aria-label="${e(c.nome + ': ' + c.pts + ' de ' + c.total)}"><i style="width:${pct}%"></i>${marcos}</div>
      ${metas ? `<ul class="lvmetas">${metas}</ul>` : `<p class="hint" style="margin:0">${ehTreino(c) ? 'Este treino' : 'Este livro'} não tem metas.</p>`}
      <div class="lvacoes">
        ${ed && !fim ? `<button type="button" class="mini primary" data-lvler="${k}" title="Rola ${e(d.expr)} e soma na barra">${W(c).ler} · ${e(d.expr)}</button>` : ''}
        ${!ed && !fim ? `<span class="hint">Cada ${ehTreino(c) ? 'treino' : 'leitura'}: ${e(d.expr)}</span>` : ''}
        ${M_ && ed ? `<label class="lvcampo" title="Os pontos deste personagem (Enter ou sair do campo grava)">Pontos <input type="number" min="0" max="${c.total}" data-lvpts="${k}" value="${c.pts}"></label>
          <label class="lvcampo" title="Outro dado só para este personagem (em branco: o do livro, ${e(c.dado)})">Dado <input type="text" data-lvajd="${k}" value="${e((c.aj && c.aj.dado) || '')}" placeholder="${e(c.dado)}" autocomplete="off"></label>
          <label class="lvcampo" title="Outro bônus fixo só para este personagem (em branco: o do livro, ${c.fixa})">Bônus <input type="number" data-lvajf="${k}" value="${c.aj && c.aj.fixa !== undefined ? c.aj.fixa : ''}" placeholder="${c.fixa}"></label>` : ''}
        ${d.ajustado ? '<span class="tagseg" title="Este personagem rola diferente do livro">ajuste</span>' : ''}
      </div>
      ${ult ? `<div class="lvhist hint">${ehTreino(c) ? 'Últimos treinos' : 'Últimas leituras'}: ${ult}</div>` : ''}
    </div>`;
  }
  // (lote 231) a aba "Livros e treinos": duas partes, cada uma com o seu "+ Dar"
  function painel(pc) {
    if (!L() || !usa(pc)) return '';
    const lista = listaDe(pc), M_ = mestra(), ed = podeLer(pc), bib = M_ ? bibDe() : [];
    const livros = lista.filter(c => !ehTreino(c)), treinos = lista.filter(ehTreino);
    const con = L().conhecimentos(lista), lug = L().lugares(lista);
    const parte = (k, l, titulo) => `<div class="lvparte" data-lvparte="${k}">
        <div class="lvparte-hd"><span class="eyebrow">${titulo}</span><span class="hint">${l.length ? l.length : 'nenhum'}</span>
          ${M_ && ed ? `<button type="button" class="mini primary" data-lvdar="${k}">${k === 'treino' ? '+ Dar treino' : '+ Dar livro'}</button>` : ''}</div>
        <div class="lvs">${l.map(c => cartao(pc, c, bib, M_, ed)).join('') || `<div class="hint">${M_ ? (k === 'treino' ? 'Nenhum treino. “+ Dar treino” põe um treino da estante nesta ficha.' : 'Nenhum livro. “+ Dar livro” põe um livro da estante nesta ficha.') : (k === 'treino' ? 'Nenhum treino ainda.' : 'Nenhum livro ainda.') + ' Quem mestra dá.'}</div>`}</div>
      </div>`;
    return `<div class="panel" id="painelLeitura" data-lvpc="${e(pc.id)}">
      <div class="hd"><span class="eyebrow">${ICONE} Livros e treinos</span>
        <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
        ${M_ ? '<button type="button" class="mini" data-lvestante="1" title="Os livros e os treinos da mesa: o total, o dado, as metas e os prêmios">Estante…</button>' : ''}</span></div>
      <div class="bd">
        ${parte('livro', livros, 'Livros')}
        ${parte('treino', treinos, 'Treinos')}
        ${con.length ? `<div class="lvcon"><span class="eyebrow">Conhecimentos</span><ul>${con.map(x => `<li><b>${e(x.nome)}</b>${x.desc ? ' — ' + e(x.desc) : ''} <span class="hint">(${e(x.livro)})</span></li>`).join('')}</ul></div>` : ''}
        ${lug.length ? `<div class="lvcon"><span class="eyebrow">Lugares revelados no mapa</span><ul>${lug.map(x => `<li><b>${e(x.nome)}</b>${x.desc ? ' — ' + e(x.desc) : ''} <span class="hint">(${e(x.livro)})</span></li>`).join('')}</ul></div>` : ''}
      </div>
    </div>`;
  }

  /* ---------- as janelas (quem mestra) ---------- */
  /* (lote 231) a linha de uma meta: "em", "ganha" e os campos do tipo de prêmio (a habilidade e o vício vêm da biblioteca;
     a aptidão e a desvantagem podem vir dela ou ser escritas; o lugar vem dos marcadores escondidos do mapa; o ponto de
     atributo é o atributo e quanto). */
  const opcoes = (lista, sel, vazio) => (vazio != null ? `<option value="">${e(vazio)}</option>` : '') + lista.map(([v, n]) => `<option value="${e(v)}"${v === sel ? ' selected' : ''}>${e(n)}</option>`).join('');
  function camposMeta(m) {
    const nomeDesc = (ph, phd) => `<label class="f lvmeta-nome"><span class="eyebrow">Nome</span><input data-lvmnome maxlength="${L().LIM.nome}" value="${e(m.nome || '')}" placeholder="${e(ph)}" autocomplete="off"></label>
      <label class="f lvmeta-desc"><span class="eyebrow">O que dá</span><textarea rows="1" data-lvmdesc maxlength="${L().LIM.desc}" placeholder="${e(phd)}">${e(m.desc || '')}</textarea></label>`;
    if (m.tipo === 'hab') {
      const b = bibHab();
      if (!b.length) return '<p class="hint lvmeta-aviso">A biblioteca de habilidades está vazia. Crie a habilidade em <b>Preparar → Habilidades</b> e volte aqui.</p>';
      return `<label class="f lvmeta-ref"><span class="eyebrow">Habilidade da biblioteca</span><select data-lvmref>${opcoes(b.map(x => [x.id, x.nome + (x.vin ? ' · ' + x.vin : '')]), m.ref, '— escolha —')}</select></label>`;
    }
    if (m.tipo === 'aptidao' || m.tipo === 'desv' || m.tipo === 'vicio') {
      const b = m.tipo === 'aptidao' ? bibApt() : m.tipo === 'desv' ? bibDsv() : bibVic();
      return `<label class="f lvmeta-ref"><span class="eyebrow">Da biblioteca</span><select data-lvmref>${opcoes(b.map(x => [x.id, x.n]), m.ref, m.tipo === 'vicio' ? '— escolha —' : '— escrever à mão —')}</select></label>`
        + (m.tipo === 'vicio' ? '' : nomeDesc(m.tipo === 'aptidao' ? 'ex.: Ouvido afiado' : 'ex.: Medo de altura', m.tipo === 'aptidao' ? 'ex.: ouve passos a 20 metros' : 'ex.: trava perto de beiradas'));
    }
    if (m.tipo === 'local') {
      const l = lugaresOcultos(), sel = m.mapa && m.ref ? m.mapa + '|' + m.ref : '';
      const op = l.map(x => [x.mapa + '|' + x.id, x.nome + (new Set(l.map(y => y.mapa)).size > 1 ? ' (' + x.mapaNome + ')' : '')]);
      if (sel && !op.some(o => o[0] === sel)) op.unshift([sel, (m.nome || 'Lugar') + ' (já revelado ou fora da lista)']);
      if (!op.length) return '<p class="hint lvmeta-aviso">Nenhum lugar escondido nos mapas desta mesa. No Mapa-múndi, marque um marcador como escondido dos jogadores.</p>';
      return `<label class="f lvmeta-ref"><span class="eyebrow">Lugar escondido do mapa</span>${op.length > 12 ? '<input class="lvmeta-busca" data-lvmbusca placeholder="Procurar o lugar…" autocomplete="off">' : ''}<select data-lvmlugar>${opcoes(op, sel, '— escolha —')}</select></label>
        <label class="f lvmeta-desc"><span class="eyebrow">O que o livro conta</span><textarea rows="1" data-lvmdesc maxlength="${L().LIM.desc}" placeholder="ex.: um mapa rasgado aponta a entrada">${e(m.desc || '')}</textarea></label>`;
    }
    if (m.tipo === 'atrib') return `<label class="f lvmeta-ch"><span class="eyebrow">Atributo</span><select data-lvmch>${opcoes(L().ATRIB.map(a => [a[0], a[1] + ' (' + a[0] + ')']), m.ch || 'FOR')}</select></label>
      <label class="f lvmeta-v"><span class="eyebrow">Quanto</span><input type="number" min="-50" max="50" data-lvmv value="${m.v || 1}"></label>`;
    if (m.tipo === 'skill') return `<label class="f lvmeta-uso"><span class="eyebrow">Tipo</span><select data-lvmuso>${L().USOS.map(u => `<option${(m.uso || 'Ativo') === u ? ' selected' : ''}>${u}</option>`).join('')}</select></label>`
      + nomeDesc('ex.: Runas antigas', 'ex.: lê as runas do tempo dos anões') + '<p class="hint lvmeta-aviso">Skill escrita à mão (do jeito antigo). Para ligar à biblioteca, troque “Ganha” para Habilidade.</p>';
    return nomeDesc('ex.: Runas antigas', 'ex.: lê as runas do tempo dos anões');
  }
  function linhaMeta(m, total, kind) {
    const tipos = L().TIPOS_DE[kind].map(k => [k, L().NOME_TIPO[k]]).concat(m.tipo === 'skill' ? [['skill', 'Skill (antiga)']] : []);
    return `<div class="lvmeta-ed" data-lvm="${e(m.id)}">
      <label class="f"><span class="eyebrow">Em</span><input type="number" min="1" max="${total}" data-lvmem value="${m.em}"></label>
      <label class="f"><span class="eyebrow">Ganha</span><select data-lvmtipo>${opcoes(tipos, m.tipo)}</select></label>
      <button type="button" class="mini danger" data-lvmx title="Tirar esta meta" aria-label="Tirar esta meta">×</button>
      <div class="lvmeta-campos" data-lvmcampos>${camposMeta(m)}</div>
    </div>`;
  }
  // o que a linha diz agora
  function lerLinha(r) {
    const v = sel => { const x = q(r, sel); return x ? x.value : undefined; };
    const m = { id: r.dataset.lvm, em: +v('[data-lvmem]'), tipo: v('[data-lvmtipo]'), nome: v('[data-lvmnome]') || '', desc: v('[data-lvmdesc]') || '', uso: v('[data-lvmuso]') };
    const ref = v('[data-lvmref]'); if (ref) m.ref = ref;
    const lug = v('[data-lvmlugar]'); if (lug) { const [mapa, id] = lug.split('|'); m.mapa = mapa; m.ref = id; }
    if (m.tipo === 'atrib') { m.ch = v('[data-lvmch]'); m.v = Math.round(+v('[data-lvmv]')) || 1; }
    // o nome vem da biblioteca (a habilidade, o vício) ou do mapa, quando não foi escrito
    if (m.tipo === 'hab' && m.ref) { const h = bibHab().find(x => x.id === m.ref); if (h) { m.nome = h.nome; if (!m.desc) m.desc = h.desc || ''; } }
    if (m.tipo === 'vicio' && m.ref) { const h = bibVic().find(x => x.id === m.ref); if (h) { m.nome = h.n; m.desc = h.d || ''; } }
    if (m.tipo === 'local' && m.ref) { const h = lugaresOcultos().find(x => x.id === m.ref && x.mapa === m.mapa); if (h) m.nome = h.nome; else if (!m.nome) { const o = q(r, '[data-lvmlugar] option:checked'); m.nome = o ? o.textContent.replace(/ \(.*\)$/, '') : ''; } }
    return m;
  }
  function editorLivro(livroId, aoSalvar, kind0) {
    const ex = X(); if (!ex || !mestra()) return;
    const bib = bibDe(), l = livroId ? bib.find(b => b.id === livroId) : null, kind = l ? (ehTreino(l) ? 'treino' : 'livro') : (kind0 === 'treino' ? 'treino' : 'livro');
    const w = W({ k: kind });
    const v = l || { id: (kind === 'treino' ? 'tr_' : 'lv_') + rnd(), k: kind, nome: '', desc: '', total: 300, dado: L().DADO_PADRAO, fixa: 0, esconder: false, metas: [] };
    const quem = (leitores()[v.id] || []);
    const { m, fechar } = ex.janela(l ? w.Um + ': ' + l.nome : w.novo, `
      ${quem.length ? `<p class="hint" style="margin:0 0 8px">Com ${w.esse}: ${e(quem.join(', '))}. Mudar aqui muda na ficha de ${quem.length === 1 ? 'quem tem' : 'todos'}; os pontos de cada um ficam.</p>` : ''}
      <label class="f"><span class="eyebrow">Nome</span><input data-lvn maxlength="${L().LIM.nome}" value="${e(v.nome)}" placeholder="${e(w.ex)}" autocomplete="off"></label>
      <label class="f"><span class="eyebrow">Descrição (o jogador vê)</span><textarea rows="2" data-lvd maxlength="${L().LIM.desc}">${e(v.desc)}</textarea></label>
      <div class="lvnums">
        <label class="f"><span class="eyebrow">Total da barra</span><input type="number" min="1" max="${L().LIM.total}" data-lvt value="${v.total}"></label>
        <label class="f"><span class="eyebrow">${w.dado}</span><input data-lvdado value="${e(v.dado)}" placeholder="1d100" autocomplete="off"></label>
        <label class="f"><span class="eyebrow">Bônus fixo</span><input type="number" data-lvfixa value="${v.fixa}"></label>
      </div>
      <label class="chk" style="display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" data-lvesc ${v.esconder ? 'checked' : ''} style="width:auto;flex:none;margin-top:3px"> <span>Esconder os prêmios (o jogador vê as metas, mas o prêmio só quando chegar lá)</span></label>
      <span class="eyebrow" style="display:block;margin-top:6px">Metas (em que ponto da barra, e o que ganha)</span>
      <div data-lvmetas>${v.metas.map(x => linhaMeta(x, v.total, kind)).join('')}</div>
      <button type="button" class="mini" data-lvmmais style="margin-top:6px">+ Meta</button>
      <p class="hint itjerro" data-lverro hidden></p>
      <div class="modalacts"><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-lvok>${l ? 'Salvar' : 'Criar'}</button></span></div>`, 680);
    const caixa = q(m, '[data-lvmetas]'), erro = q(m, '[data-lverro]'), nome = q(m, '[data-lvn]');
    const ligarCampos = row => {
      const r = q(row, '[data-lvmref]'), cx = q(row, '[data-lvmcampos]');
      // escolher da biblioteca enche o nome e o texto (a aptidão e a desvantagem: dá para mudar depois)
      if (r) r.onchange = () => {
        const lista = { aptidao: bibApt(), desv: bibDsv() }[q(row, '[data-lvmtipo]').value];
        const mo = lista && lista.find(x => x.id === r.value), n = q(row, '[data-lvmnome]'), d = q(row, '[data-lvmdesc]');
        if (mo && n) n.value = mo.n || ''; if (mo && d) d.value = mo.d || '';
      };
      const b = q(row, '[data-lvmbusca]'), s = q(row, '[data-lvmlugar]');
      if (b && s) b.oninput = () => { const t = b.value.trim().toLowerCase(); qa(s, 'option').forEach(o => { o.hidden = !!t && !!o.value && !o.textContent.toLowerCase().includes(t); }); };
      void cx;
    };
    const ligarLinha = row => {
      q(row, '[data-lvmx]').onclick = () => row.remove();
      q(row, '[data-lvmtipo]').onchange = ev => {
        const x = lerLinha(row); x.tipo = ev.target.value; delete x.ref; delete x.mapa;
        q(row, '[data-lvmcampos]').innerHTML = camposMeta(x); ligarCampos(row);
      };
      ligarCampos(row);
    };
    qa(caixa, '[data-lvm]').forEach(ligarLinha);
    q(m, '[data-lvmmais]').onclick = () => {
      const total = Math.max(1, Math.round(+q(m, '[data-lvt]').value) || 1), ems = qa(caixa, '[data-lvmem]').map(i => +i.value || 0);
      const em = Math.min(total, (ems.length ? Math.max(...ems) : 0) + Math.max(1, Math.round(total / 4)));
      caixa.insertAdjacentHTML('beforeend', linhaMeta({ id: 'mt_' + rnd().slice(0, 6), em, tipo: kind === 'treino' ? 'atrib' : 'hab', nome: '', desc: '', ch: 'FOR', v: 1 }, total, kind));
      const row = caixa.lastElementChild; ligarLinha(row); const f = q(row, 'select[data-lvmref], [data-lvmch], [data-lvmnome]'); if (f) f.focus();
    };
    nome.focus();
    q(m, '[data-lvok]').onclick = () => {
      const n = nome.value.trim();
      if (!n) { erro.textContent = 'Escreva o nome ' + (kind === 'treino' ? 'do treino.' : 'do livro.'); erro.hidden = false; nome.focus(); return; }
      const dadoTxt = q(m, '[data-lvdado]').value.trim();
      if (dadoTxt && !L().dadoLimpo(dadoTxt)) { erro.textContent = 'O dado precisa ser como 1d100, d20 ou 2d6 (o bônus vai no campo ao lado).'; erro.hidden = false; q(m, '[data-lvdado]').focus(); return; }
      const total = Math.max(1, Math.round(+q(m, '[data-lvt]').value) || 1);
      const metas = qa(caixa, '[data-lvm]').map(lerLinha);
      const fora = metas.find(x => !(x.em >= 1 && x.em <= total));
      if (fora) { erro.textContent = 'Cada meta precisa ficar entre 1 e ' + total + ' (o total da barra).'; erro.hidden = false; return; }
      const falta = metas.find(x => (x.tipo === 'hab' || x.tipo === 'vicio' || x.tipo === 'local') && !x.ref);
      if (falta) { erro.textContent = 'A meta em ' + falta.em + ' precisa ' + (falta.tipo === 'hab' ? 'da habilidade da biblioteca.' : falta.tipo === 'vicio' ? 'do vício da biblioteca.' : 'do lugar do mapa.'); erro.hidden = false; return; }
      const novo = L().livroDe({ id: v.id, k: kind, nome: n, desc: q(m, '[data-lvd]').value, total, dado: dadoTxt || L().DADO_PADRAO, fixa: +q(m, '[data-lvfixa]').value || 0, esconder: q(m, '[data-lvesc]').checked, metas });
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
  const foto = () => ({ bib: bibDe(), pcs: (S.personagens || []).map(pc => [pc.id, JSON.parse(JSON.stringify(pc.leitura || null)), JSON.parse(JSON.stringify(pc.habilidades || null)), JSON.parse(JSON.stringify((pc.skills && pc.skills.ganhos) || null))]) });
  function voltarFoto(f) {
    porBib(f.bib);
    for (const [id, lt, hb, gn] of f.pcs) { const pc = pcDe(id); if (!pc) continue; if (lt) pc.leitura = lt; else delete pc.leitura; if (hb) pc.habilidades = hb; else delete pc.habilidades;
      if (pc.skills) { if (gn) pc.skills.ganhos = gn; else delete pc.skills.ganhos; } }
    conferirTudo(); save(); renderFicha();
  }
  // (lote 231) a estante tem duas prateleiras: os livros e os treinos
  function estante(pcAtual) {
    const ex = X(); if (!ex || !mestra()) return;
    const corpo = () => {
      const b = bibDe(), quem = leitores();
      const linha = l => `<div class="lvestl">
          <div><b>${e(l.nome)}</b> <span class="hint">${l.total} pontos · ${e(l.dado)}${l.fixa ? (l.fixa > 0 ? '+' : '−') + Math.abs(l.fixa) : ''} · ${l.metas.length === 1 ? '1 meta' : l.metas.length + ' metas'}${l.esconder ? ' · prêmios escondidos' : ''}</span>
            ${(quem[l.id] || []).length ? `<div class="hint">Com: ${e(quem[l.id].join(', '))}</div>` : ''}</div>
          <span style="margin-left:auto;display:flex;gap:6px">${pcAtual && usa(pcAtual) && !listaDe(pcAtual).some(c => c.l === l.id) ? `<button type="button" class="mini primary" data-lvestdar="${e(l.id)}" title="Dá a ${e(pcAtual.nome || 'este personagem')}">Dar a ${e(pcAtual.nome || 'este')}</button>` : ''}
            <button type="button" class="mini" data-lvested="${e(l.id)}">Editar</button><button type="button" class="mini danger" data-lvestx="${e(l.id)}">Apagar</button></span></div>`;
      const prat = (k, titulo, vazio) => { const l = b.filter(x => (k === 'treino') === ehTreino(x)); return `<div class="lvprat"><div class="lvparte-hd"><span class="eyebrow">${titulo}</span><span class="hint">${l.length}</span>
          <button type="button" class="mini primary" data-lvestnovo="${k}">${k === 'treino' ? '+ Novo treino' : '+ Novo livro'}</button></div>
          <div class="lvest">${l.map(linha).join('') || `<div class="hint">${vazio}</div>`}</div></div>`; };
      return `<p class="hint" style="margin:0 0 8px">Os livros e os treinos da mesa. ${naMesa() ? 'Só quem mestra vê a estante (os prêmios escondidos ficam só com você).' : ''}</p>
        ${prat('livro', 'Livros', 'Nenhum livro ainda.')}${prat('treino', 'Treinos', 'Nenhum treino ainda. Um treino funciona como um livro: rola o dado, a barra sobe e, nas metas, ganha o prêmio.')}
        <div class="modalacts"><span style="margin-left:auto"><button type="button" data-jcancela>Fechar</button></span></div>`;
    };
    const { m, fechar } = ex.janela('Estante', corpo(), 660);
    const ligar = () => {
      const bd = q(m, '.bd');
      qa(bd, '[data-jcancela]').forEach(b => b.onclick = fechar);
      qa(bd, '[data-lvestnovo]').forEach(bt => bt.onclick = () => { fechar(); editorLivro(null, () => { if (pcAtual) estante(pcAtual); }, bt.dataset.lvestnovo); });
      qa(bd, '[data-lvested]').forEach(b => b.onclick = () => { fechar(); editorLivro(b.dataset.lvested, () => estante(pcAtual)); });
      qa(bd, '[data-lvestdar]').forEach(b => b.onclick = () => { const l = bibDe().find(x => x.id === b.dataset.lvestdar); fechar(); if (l && pcAtual) darLivro(pcAtual, l); });
      qa(bd, '[data-lvestx]').forEach(b => b.onclick = () => {
        const l = bibDe().find(x => x.id === b.dataset.lvestx); if (!l) return;
        const n = (leitores()[l.id] || []).length;
        if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = n ? 'Apagar mesmo? (' + n + ' com ele)' : 'Clique de novo para apagar'; return; }
        const f0 = foto();
        porBib(bibDe().filter(x => x.id !== l.id)); save();
        bd.innerHTML = corpo(); ligar();
        const ex2 = X(); if (ex2) ex2.aviso('“' + l.nome + '” saiu da estante.' + (n ? ' Nas fichas, a barra continua (sem os prêmios escondidos).' : ''), 'Desfazer', () => voltarFoto(f0), 9000);
      });
    };
    ligar();
  }
  function escolherLivro(pc, kind) {
    const ex = X(); if (!ex || !mestra()) return;
    const w = W({ k: kind });
    const b = bibDe().filter(l => (kind === 'treino') === ehTreino(l) && !listaDe(pc).some(c => c.l === l.id));
    if (!b.length) { editorLivro(null, l => darLivro(pc, l), kind); return; }
    const { m, fechar } = ex.janela('Dar um ' + w.um + ' a ' + (pc.nome || 'este personagem'), `
      <div class="lvest">${b.map(l => `<button type="button" class="lvescolha" data-lvescolha="${e(l.id)}"><b>${e(l.nome)}</b> <span class="hint">${l.total} pontos · ${l.metas.length === 1 ? '1 meta' : l.metas.length + ' metas'}</span></button>`).join('')}</div>
      <div class="modalacts"><button type="button" data-lvnovo>+ ${w.novo}…</button><span style="margin-left:auto"><button type="button" data-jcancela>Cancelar</button></span></div>`, 520);
    qa(m, '[data-lvescolha]').forEach(x => x.onclick = () => { const l = bibDe().find(y => y.id === x.dataset.lvescolha); fechar(); if (l) darLivro(pc, l); });
    q(m, '[data-lvnovo]').onclick = () => { fechar(); editorLivro(null, l => darLivro(pc, l), kind); };
  }

  /* (lote 223) "Editar" no cartão do livro: abre o livro da estante. Se ele não estiver mais na estante (apagado, ou
     dado antes dela), volta para a estante a partir do que a ficha tem, e então abre. */
  function editarDaFicha(pc, cid) {
    if (!mestra() || !L()) return;
    const c = listaDe(pc).find(x => x.id === cid); if (!c) return;
    let id = c.l && bibDe().some(b => b.id === c.l) ? c.l : null;
    if (!id) {
      const livro = L().livroDe({ id: c.l || 'lv_' + rnd(), k: c.k, nome: c.nome, desc: c.desc, total: c.total, dado: c.dado, fixa: c.fixa, esconder: c.esconder, metas: c.metas });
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
    qa(pn, '[data-lvdar]').forEach(b => b.onclick = () => escolherLivro(pc, b.dataset.lvdar));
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
