/* Tiny Cats · a rolagem rápida do mestre (lote 351).
   Para as rolagens em off e do mundo, sem token e sem sair do que está fazendo:
   - um dado grande no canto da tela (só para quem mestra a mesa aberta) e a tecla F2, de qualquer aba;
   - uma caixa de uma linha: "60 10" (atributo e fixa), "60", "d100", "2d6+3", "60 10 > 40" (compara). Enter rola;
   - em segredo por padrão (só o mestre vê). O botão grande troca para "a mesa vê"; Shift+Enter rola aberto;
   - o resultado aparece grande no meio da caixa. Espaço rola de novo a mesma coisa; cada rolagem fica no histórico
     (clicar numa repete; as secretas têm "Mostrar à mesa");
   - botões prontos: os dados soltos, as rolagens guardadas pelo mestre, os jogadores (os números da ficha, rolados
     em segredo), as fileiras da Genealogia (lote 575: Preparar → Time Skip) e as tabelas de eventos do Rolador.
   TC.rapida.iniciar({ aoVivo, mesas, toast, contasDe, guarda: { ler, gravar } }) → { abrir, fechar } */
(() => {
  'use strict';
  const TC = (window.TC = window.TC || {});
  if (TC.rapida) return;

  const CSS = `
.rr-fab { position: fixed; left: 14px; bottom: 14px; z-index: 900; width: 58px; height: 58px; border-radius: 16px; border: 2px solid var(--lamp);
  background: var(--raised); color: var(--lamp-ink); display: grid; place-items: center; cursor: pointer; box-shadow: var(--shadow); }
.rr-fab:hover { background: var(--hover); } .rr-fab { touch-action: none; } .rr-fab.arrastando { cursor: grabbing; opacity: .85; } .rr-fab:focus-visible { outline: 3px solid var(--lamp); outline-offset: 2px; }
.rr-fab svg { width: 34px; height: 34px; } .rr-fab .rr-k { position: absolute; right: -6px; top: -8px; font: 700 11px/1 var(--mono); background: var(--lamp); color: var(--on-lamp); padding: 3px 5px; border-radius: 6px; }
.rr-dlg { width: min(760px, 96vw); max-height: 94vh; padding: 0; border: 1px solid var(--line-strong); border-radius: 16px; background: var(--surface); color: var(--fg); box-shadow: var(--shadow); font-family: var(--ui); }
.rr-dlg::backdrop { background: var(--scrim); }
.rr-in { display: flex; flex-direction: column; gap: 12px; padding: 16px 18px 18px; max-height: 94vh; overflow: auto; box-sizing: border-box; }
.rr-top { display: flex; align-items: center; gap: 10px; }
.rr-top h2 { margin: 0; font: 600 22px/1.2 var(--display); flex: 1; }
.rr-vis { font: 700 16px/1 var(--ui); padding: 10px 14px; border-radius: 10px; border: 2px solid var(--secret); background: var(--secret-soft); color: var(--fg); cursor: pointer; }
.rr-vis.aberta { border-color: var(--ok); background: rgba(111, 191, 143, .16); }
.rr-x { font: 600 15px/1 var(--ui); padding: 10px 12px; border-radius: 10px; border: 1px solid var(--line); background: transparent; color: var(--fg-2); cursor: pointer; }
.rr-linha { display: flex; gap: 8px; }
.rr-txt { flex: 1; min-width: 0; font: 600 28px/1.2 var(--mono); padding: 10px 14px; border-radius: 12px; border: 2px solid var(--line-strong); background: var(--table); color: var(--fg); }
.rr-txt:focus { outline: none; border-color: var(--lamp); }
.rr-tit { width: 34%; font: 16px/1.2 var(--ui); padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--table); color: var(--fg); }
.rr-go { font: 700 20px/1 var(--ui); padding: 0 20px; border-radius: 12px; border: 0; background: var(--lamp); color: var(--on-lamp); cursor: pointer; }
.rr-ajuda { margin: -4px 0 0; font-size: 14px; color: var(--fg-3); }
.rr-ajuda b { color: var(--fg-2); font-family: var(--mono); }
.rr-erro { margin: 0; font: 600 17px/1.3 var(--ui); color: var(--danger); }
.rr-res { border-radius: 14px; border: 2px solid var(--line-strong); background: var(--raised); padding: 14px 16px; text-align: center; outline: none; }
.rr-res:focus-visible { border-color: var(--lamp); }
.rr-res.vazio { color: var(--fg-3); font-size: 16px; padding: 18px; }
.rr-res .rr-tt { font: 600 18px/1.25 var(--ui); color: var(--fg-2); }
.rr-res .rr-num { font: 700 84px/1 var(--mono); color: var(--fg); margin: 6px 0; }
.rr-res .rr-item { font: 700 30px/1.25 var(--ui); color: var(--fg); margin: 8px 0; }
.rr-res .rr-ver { display: inline-block; font: 800 22px/1 var(--ui); padding: 8px 14px; border-radius: 10px; margin-bottom: 6px; }
.rr-res .rr-ver.passou { background: rgba(111, 191, 143, .22); color: #9fe0b9; } .rr-res .rr-ver.falhou { background: rgba(240, 120, 110, .2); color: #ffb0a8; }
.rr-res .rr-det { font: 16px/1.3 var(--mono); color: var(--fg-2); }
.rr-res .rr-quem { margin-top: 8px; font: 600 15px/1.2 var(--ui); color: var(--secret); } .rr-res .rr-quem.aberta { color: var(--ok); }
.rr-res .rr-dica { margin-top: 6px; font-size: 14px; color: var(--fg-3); }
.rr-sec { display: flex; flex-direction: column; gap: 6px; }
.rr-sec h3 { margin: 0; font: 700 14px/1.2 var(--ui); color: var(--fg-3); text-transform: uppercase; letter-spacing: .04em; }
.rr-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rr-chip { font: 600 16px/1 var(--ui); padding: 9px 12px; border-radius: 10px; border: 1px solid var(--line-strong); background: var(--raised); color: var(--fg); cursor: pointer; }
.rr-chip:hover { background: var(--hover); }
.rr-fxl { align-items: center; } .rr-fx-l { font: 700 15px/1 var(--ui); color: var(--fg-2); }
.rr-fx { width: 86px; font: 700 20px/1.1 var(--mono); padding: 6px 8px; border-radius: 10px; border: 2px solid var(--lamp); background: var(--table); color: var(--fg); } .rr-chip.on { border-color: var(--lamp); background: var(--lamp-soft); }
.rr-chip small { color: var(--fg-3); font-weight: 500; margin-left: 4px; }
.rr-chip.quieto { color: var(--fg-2); border-style: dashed; }
.rr-chip .rr-del { margin-left: 8px; color: var(--fg-3); }
.rr-dlg.gen :is(.rr-ajuda, .rr-dica) { display: none; } .rr-dlg.gen .rr-res { padding: 8px 14px; } .rr-dlg.gen .rr-res .rr-num { font-size: 54px; margin: 2px 0; } .rr-dlg.gen .rr-res .rr-item { margin: 2px 0; }
.rr-gen { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 8px; } .rr-gp { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; padding: 10px 12px; text-align: left; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--raised); color: var(--fg); font: 17px/1.3 var(--ui); cursor: pointer; } .rr-gp:hover { background: var(--hover); } .rr-gp small { font-family: var(--mono); color: var(--fg-2); font-size: 15px; } .rr-gp span { grid-column: 1 / -1; color: var(--fg-2); } .rr-gp.feito { border-color: var(--lamp); } .rr-gp.feito span { color: var(--lamp-ink); font-weight: 700; } .rr-gq { width: 100%; box-sizing: border-box; } .rr-gg { min-height: 42px; font-size: 17px; }
.rr-nada { font-size: 14px; color: var(--fg-3); }
.rr-hist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.rr-hist li { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 10px; background: var(--table); font-size: 16px; }
.rr-hist .rr-h-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
.rr-hist .rr-h-n { font: 700 20px/1 var(--mono); min-width: 54px; text-align: right; }
.rr-hist .rr-h-v.passou { color: var(--ok); } .rr-hist .rr-h-v.falhou { color: var(--danger); }
.rr-hist .rr-h-s { font-size: 13px; color: var(--secret); white-space: nowrap; }
.rr-hist button { font: 600 13px/1 var(--ui); padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--fg-2); cursor: pointer; }`;

  const DADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/><circle cx="12" cy="7" r="1" fill="currentColor"/><circle cx="7.5" cy="13" r="1" fill="currentColor"/><circle cx="16.5" cy="13" r="1" fill="currentColor"/></svg>';
  const SOLTOS = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100', '2d6', '3d6'];
  const MAX_HIST = 40, MAX_PRONTOS = 40;

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'text') { if (window.PxIcones) PxIcones.por(el, String(v)); else el.textContent = v; }
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
    return el;
  }

  TC.rapida = {
    iniciar(deps) {
      const { aoVivo, mesas, toast } = deps;
      const guarda = deps.guarda || { ler: () => null, gravar: () => {} };
      const st = { secreta: true, ult: null, hist: [], pc: '', aba: 'prontos', ocupado: false, comFixa: true, fixaPc: {} };      // (lote 357) fixaPc: a fixa escrita pelo mestre, por personagem      // (lote 356) comFixa: rolar os personagens fixando ou não
      document.head.append(h('style', { text: CSS }));

      const souMestre = () => !!(mesas.atual && mesas.atual.papel === 'mestre' && mesas.atual.tema !== 'terror');      // (lote 444: o Fita Preta tem os dados dele)
      const chaveProntos = () => 'tinycats:rapida:prontos:' + (mesas.atual ? mesas.atual.id : '');
      const lerProntos = () => { try { const v = JSON.parse(guarda.ler(chaveProntos()) || '[]'); return Array.isArray(v) ? v.filter(x => x && typeof x.n === 'string' && typeof x.t === 'string').slice(0, MAX_PRONTOS) : []; } catch (e) { return []; } };
      const gravarProntos = l => guarda.gravar(chaveProntos(), l.length ? JSON.stringify(l.slice(0, MAX_PRONTOS)) : null);
      // as tabelas de eventos do Rolador (guardadas neste navegador)
      const tabelas = () => { try { const s = JSON.parse(localStorage.getItem('rolador-urgm:dados:v1') || '{}'); return Array.isArray(s.tables) ? s.tables.filter(t => t && t.name && typeof t.text === 'string' && t.text.trim()) : []; } catch (e) { return []; } };
      const jogadores = () => { try { return (aoVivo.personagens ? aoVivo.personagens() : []).filter(p => deps.contasDe && deps.contasDe(p.id)); } catch (e) { return []; } };

      // ---- o dado no canto ----
      const fab = h('button', { type: 'button', class: 'rr-fab', id: 'rrFab', title: 'Rolagem rápida (F2). Arraste para mudar de lugar.', 'aria-label': 'Rolagem rápida (F2)', hidden: true, html: DADO + '<span class="rr-k">F2</span>', onclick: () => { if (arrastou) { arrastou = false; return; } abrir(); } });
      document.body.append(fab);
      /* (lote 353) o dado se arrasta para qualquer canto da tela e fica lá (guardado neste aparelho). Clicar sem
         arrastar abre; arrastar mais de 6 px só muda o lugar. Se a janela encolher, ele volta para dentro. */
      const CH_POS = 'tinycats:rapida:pos';
      let arrastou = false;
      const dentro = (x, y) => { const w = fab.offsetWidth || 58, hh = fab.offsetHeight || 58; return [Math.max(4, Math.min(window.innerWidth - w - 4, x)), Math.max(4, Math.min(window.innerHeight - hh - 4, y))]; };
      const porEm = (x, y) => { const [a, b] = dentro(x, y); fab.style.left = a + 'px'; fab.style.top = b + 'px'; fab.style.right = 'auto'; fab.style.bottom = 'auto'; return [a, b]; };
      const posGuardada = () => { try { const v = JSON.parse(guarda.ler(CH_POS) || 'null'); return Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v : null; } catch (e) { return null; } };
      const aplicarPos = () => { const v = posGuardada(); if (v) porEm(v[0], v[1]); };
      aplicarPos();
      window.addEventListener('resize', aplicarPos);
      fab.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        const r = fab.getBoundingClientRect(), ox = ev.clientX - r.left, oy = ev.clientY - r.top, x0 = ev.clientX, y0 = ev.clientY;
        let movendo = false;
        arrastou = false;
        try { fab.setPointerCapture(ev.pointerId); } catch (e) { /* segue */ }
        const mover = e => {
          if (!movendo && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
          movendo = true; fab.classList.add('arrastando');
          porEm(e.clientX - ox, e.clientY - oy);
        };
        const soltar = () => {
          fab.removeEventListener('pointermove', mover); fab.removeEventListener('pointerup', soltar); fab.removeEventListener('pointercancel', soltar);
          fab.classList.remove('arrastando');
          if (movendo) { arrastou = true; const r2 = fab.getBoundingClientRect(); guarda.gravar(CH_POS, JSON.stringify([Math.round(r2.left), Math.round(r2.top)])); }
        };
        fab.addEventListener('pointermove', mover); fab.addEventListener('pointerup', soltar); fab.addEventListener('pointercancel', soltar);
      });
      // botão direito no dado: volta para o canto de começo
      fab.addEventListener('contextmenu', ev => { ev.preventDefault(); guarda.gravar(CH_POS, ''); fab.style.left = fab.style.top = fab.style.right = fab.style.bottom = ''; toast('O dado voltou para o canto.'); });
      const pintarFab = () => { const v = souMestre(); if (fab.hidden === v) fab.hidden = !v; };
      setInterval(pintarFab, 1500); pintarFab();

      // ---- a caixa ----
      const txt = h('input', { class: 'rr-txt', id: 'rrTxt', type: 'text', maxlength: 120, autocomplete: 'off', spellcheck: 'false', placeholder: '60 10   ·   d100   ·   t 4d20 > 10', 'aria-label': 'O que rolar' });
      const tit = h('input', { class: 'rr-tit', id: 'rrTit', type: 'text', maxlength: 120, autocomplete: 'off', placeholder: 'Do quê? (opcional)', 'aria-label': 'Nome da rolagem (opcional)' });
      const vis = h('button', { type: 'button', class: 'rr-vis', id: 'rrVis', onclick: () => { st.secreta = !st.secreta; pintarVis(); txt.focus(); } });
      const erro = h('p', { class: 'rr-erro', id: 'rrErro', role: 'alert', hidden: true });
      const res = h('div', { class: 'rr-res vazio', id: 'rrRes', tabindex: '-1', 'aria-live': 'polite', text: 'O resultado aparece aqui, grande.' });
      const abas = h('div', { class: 'rr-chips', role: 'tablist' });
      const corpoAba = h('div', { class: 'rr-sec', id: 'rrAba' });
      const hist = h('ol', { class: 'rr-hist', id: 'rrHist' });
      const dlg = h('dialog', { class: 'rr-dlg', id: 'rrDlg', 'aria-label': 'Rolagem rápida' },
        h('div', { class: 'rr-in' },
          h('div', { class: 'rr-top' }, h('h2', { text: 'Rolagem rápida' }), vis, h('button', { type: 'button', class: 'rr-x', text: 'Fechar (Esc)', onclick: () => fechar() })),
          h('div', { class: 'rr-linha' }, txt, tit, h('button', { type: 'button', class: 'rr-go', id: 'rrGo', text: 'Rolar', onclick: () => rolarTexto(st.secreta) })),
          h('p', { class: 'rr-ajuda', html: '<b>t 4d20 &gt; 10</b> conta quantos dados passaram (vírgula separa grupos: <b>t 5d20 &gt; 10, 6d20 &gt; 8</b>) · <b>Enter</b> rola · <b>Shift+Enter</b> rola para a mesa ver · <b>Espaço</b> (fora da caixa) rola de novo · <b>Esc</b> fecha' }),
          erro, res,
          h('div', { class: 'rr-sec' }, abas, corpoAba),
          h('div', { class: 'rr-sec' }, h('h3', { text: 'Histórico desta sessão' }), hist)));
      document.body.append(dlg);

      function pintarVis() {
        vis.classList.toggle('aberta', !st.secreta);
        { const tv = st.secreta ? '🔒 Só você vê' : '👁 A mesa vê'; if (window.PxIcones) PxIcones.por(vis, tv); else vis.textContent = tv; }
        vis.title = st.secreta ? 'Em segredo: na mesa, só você vê. Clique para a mesa ver.' : 'A mesa vê. Clique para rolar em segredo.';
      }
      const mostrarErro = m => { erro.textContent = m || ''; erro.hidden = !m; };

      // ---- rolar ----
      async function executar(acao) {
        if (st.ocupado) return;
        st.ocupado = true; mostrarErro('');
        let r;
        try { r = await acao.rolar(acao.secreta); }
        catch (e) { r = { erro: e && e.message ? e.message : 'A rolagem não foi.' }; }
        finally { st.ocupado = false; }
        if (!r || r.erro) { mostrarErro(r ? r.erro : 'A rolagem não foi.'); txt.focus(); return; }
        st.ult = acao;
        const item = { hora: new Date(), titulo: acao.nome(r), total: r.total, item: r.item || null, veredito: r.veredito || null, passou: r.passou, resumo: r.resumo || '', secreta: !!acao.secreta && !!mesas.atual, linha: r.linha && r.linha.id ? r.linha.id : null, acao, diz: acao.diz ? acao.diz(r) : '' };
        st.hist.unshift(item); if (st.hist.length > MAX_HIST) st.hist.length = MAX_HIST;
        pintarRes(item); pintarHist();
        res.focus();      // fora da caixa de texto: o Espaço rola de novo
      }
      function rolarTexto(secreta) {
        const t = txt.value.trim();
        if (!t) { mostrarErro('Escreva o que rolar. Ex.: 60 10 ou d100.'); txt.focus(); return; }
        const titulo = tit.value.trim();
        executar({ secreta, rolar: s => aoVivo.rolarRapida(t, { titulo, secreta: s }), nome: () => titulo || t });
        tit.value = '';      // o nome vale para esta rolagem (o Espaço repete com ele); a próxima começa sem nome
      }
      const rolarSolto = (t, n) => executar({ secreta: st.secreta, rolar: s => aoVivo.rolarRapida(t, { titulo: n || '', secreta: s }), nome: () => n || t });
      // (lote 357) a fixa usada: a escrita pelo mestre para este personagem, ou a da ficha; "Sem fixa" é 0
      const fixaDe = (pcId, ct) => (Object.prototype.hasOwnProperty.call(st.fixaPc, pcId) ? st.fixaPc[pcId] : (ct ? ct.fixa : 0)) || 0;
      function rolarJogador(pcId, it) {
        const pc = aoVivo.personagem ? aoVivo.personagem(pcId) : null, ct = deps.contasDe(pcId);
        if (!pc || !ct) { mostrarErro('A ficha desse personagem não chegou.'); return; }
        const nomePc = ct.nome || pc.nome || 'Jogador';
        executar({ secreta: st.secreta, nome: () => { const f = fixaDe(pcId, deps.contasDe(pcId) || ct); return nomePc + ' · ' + it.nome + (f ? ' (fixando ' + f + ')' : ' (sem fixa)'); },
          rolar: async s => {
            const c2 = deps.contasDe(pcId), it2 = (c2 && c2.itens.find(x => x.k === it.k)) || it;      // o número de agora (a ficha pode ter mudado)
            const fx = fixaDe(pcId, c2 || ct);
            const r = await aoVivo.rolarAtributo(pc, it2.nome, it2.valor, fx, { secreta: s, el: it2.el });
            if (!r || !r.ok) return { erro: (r && (r.error || r.erro)) || 'A rolagem não foi.' };
            return { total: r.total, resumo: (r.die ? r.dieValue + ' no d' + r.die + (r.fixa ? ' + ' + r.fixa : '') : 'fixa total') + ' · ' + it2.nome + ' ' + it2.valor, linha: r.linha };
          } });
      }
      const rolarTabela = tb => executar({ secreta: st.secreta, rolar: s => aoVivo.rolarTabelaRapida(tb, { secreta: s }), nome: () => tb.name });
      function repetir() { if (st.ult) executar(Object.assign({}, st.ult)); else txt.focus(); }

      // ---- pintar ----
      function pintarRes(it) {
        res.classList.remove('vazio');
        const kids = [h('div', { class: 'rr-tt', text: it.titulo })];
        if (it.item != null) kids.push(h('div', { class: 'rr-item', id: 'rrNum', text: it.item }));
        else kids.push(h('div', { class: 'rr-num', id: 'rrNum', text: String(it.total) }));
        if (it.diz) kids.push(h('div', { class: 'rr-item', id: 'rrDiz', text: it.diz }));
        if (it.veredito) kids.push(h('div', { class: 'rr-ver ' + (it.passou ? 'passou' : 'falhou'), text: (it.passou ? 'PASSOU' : 'FALHOU') + ' · ' + it.veredito.split(',')[0] }));
        if (it.resumo && it.item == null) kids.push(h('div', { class: 'rr-det', text: String(it.resumo).replace(/^[-−]?\d+ · /, '') }));
        if (mesas.atual) kids.push(h('div', { class: 'rr-quem' + (it.secreta ? '' : ' aberta'), text: it.secreta ? '🔒 Só você viu' : '👁 A mesa viu' }));
        kids.push(h('div', { class: 'rr-dica', text: 'Espaço: rolar de novo · digite para uma rolagem nova' }));
        res.replaceChildren(...kids);
      }
      function pintarHist() {
        if (!st.hist.length) { hist.replaceChildren(h('li', { class: 'rr-nada', text: 'Nenhuma rolagem ainda.' })); return; }
        hist.replaceChildren(...st.hist.map((it, i) => h('li', {},
          h('span', { class: 'rr-h-t', title: 'Clique para rolar de novo', text: it.hora.toTimeString().slice(0, 5) + '  ' + it.titulo + (it.item ? ' → ' + it.item : ''), onclick: () => executar(Object.assign({}, it.acao)) }),
          it.veredito ? h('span', { class: 'rr-h-v ' + (it.passou ? 'passou' : 'falhou'), text: it.passou ? 'passou' : 'falhou' }) : null,
          it.item == null ? h('span', { class: 'rr-h-n', text: String(it.total) }) : null,
          it.secreta ? h('span', { class: 'rr-h-s', text: '🔒' }) : null,
          it.secreta && it.linha && aoVivo.revelar ? h('button', { type: 'button', text: 'Mostrar à mesa', onclick: async () => { try { await aoVivo.revelar(it.linha); it.secreta = false; pintarHist(); if (i === 0) pintarRes(it); } catch (e) { toast(e.message); } } }) : null)));
      }
      function pintarAbas() {
        dlg.classList.toggle('gen', st.aba === 'gen');      // (lote 575) na Genealogia, menos texto em cima: a fileira cabe na tela
        const ABAS = [['prontos', 'Prontos'], ['jogadores', 'Personagens'], ['gen', 'Genealogia'], ['tabelas', 'Tabelas']];
        abas.replaceChildren(...ABAS.map(([k, n]) => h('button', { type: 'button', role: 'tab', class: 'rr-chip' + (st.aba === k ? ' on' : ''), 'aria-selected': st.aba === k ? 'true' : 'false', id: 'rrAba-' + k, text: n, onclick: () => { st.aba = k; pintarAbas(); } })));
        if (st.aba === 'gen') { pintarGen(); return; }
        if (st.aba === 'prontos') {
          const pr = lerProntos();
          corpoAba.replaceChildren(
            h('div', { class: 'rr-chips' }, ...SOLTOS.map(d => h('button', { type: 'button', class: 'rr-chip', text: d, onclick: () => rolarSolto(d) }))),
            h('div', { class: 'rr-chips', id: 'rrProntos' },
              ...pr.map((p, i) => h('button', { type: 'button', class: 'rr-chip', title: 'Rolar: ' + p.t, onclick: e => { if (e.target.classList.contains('rr-del')) return; rolarSolto(p.t, p.n); } },
                p.n, h('small', { text: p.t }), h('span', { class: 'rr-del', role: 'button', title: 'Tirar dos prontos', text: '×', onclick: () => { const l = lerProntos(); l.splice(i, 1); gravarProntos(l); pintarAbas(); } }))),
              h('button', { type: 'button', class: 'rr-chip quieto', id: 'rrGuardar', text: '＋ Guardar a de agora', title: 'Guarda o que está escrito na caixa, com o nome do campo "Do quê?"', onclick: guardarPronto })));
        } else if (st.aba === 'jogadores') {
          const js = jogadores();
          if (!js.length) { corpoAba.replaceChildren(h('p', { class: 'rr-nada', text: mesas.atual ? 'Nenhum personagem com ficha nesta mesa.' : 'Abra uma mesa para rolar pelos personagens.' })); return; }
          if (!js.some(p => p.id === st.pc)) st.pc = js[0].id;
          const ct = deps.contasDe(st.pc);
          // (lote 356) os jogadores e os NPCs (as fichas do próprio mestre), separados; e rolar fixando ou não
          const chipPc = p => h('button', { type: 'button', class: 'rr-chip' + (p.id === st.pc ? ' on' : ''), 'data-pc': p.id, text: p.nome || 'Sem nome', onclick: () => { st.pc = p.id; pintarAbas(); } });
          const jog = js.filter(p => !p.meu), npc = js.filter(p => p.meu);
          // a fixa: o número que o mestre quiser (começa na da ficha); "Sem fixa" põe 0, "Da ficha" volta
          const fxIn = ct ? h('input', { class: 'rr-fx', id: 'rrFixa', type: 'number', min: 0, max: 100000, step: 1, value: String(fixaDe(st.pc, ct)), 'aria-label': 'Fixando', title: 'Quanto fixar (Enter confirma)' }) : null;
          if (fxIn) {
            const pegar = () => { const v = Math.max(0, Math.round(Number(fxIn.value) || 0)); st.fixaPc[st.pc] = v; fxIn.value = String(v); pintarFixaTxt(); };
            fxIn.addEventListener('input', () => { const v = Math.max(0, Math.round(Number(fxIn.value) || 0)); st.fixaPc[st.pc] = v; pintarFixaTxt(); });
            fxIn.addEventListener('change', pegar);
            fxIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pegar(); } e.stopPropagation(); });
          }
          const fixaTxt = h('p', { class: 'rr-nada', id: 'rrFixaTxt' });
          function pintarFixaTxt() { if (!ct) return; const f = fixaDe(st.pc, ct); fixaTxt.textContent = (f ? 'Rola fixando ' + f + (f === ct.fixa && !Object.prototype.hasOwnProperty.call(st.fixaPc, st.pc) ? ' (a da ficha).' : '.') : 'Rola sem fixa: o dado do atributo inteiro.') + ' O jogador não fica sabendo enquanto estiver "Só você vê".'; }
          pintarFixaTxt();
          const kids = [
            jog.length ? h('h3', { text: 'Jogadores' }) : null, jog.length ? h('div', { class: 'rr-chips' }, ...jog.map(chipPc)) : null,
            npc.length ? h('h3', { text: 'NPCs' }) : null, npc.length ? h('div', { class: 'rr-chips', id: 'rrNpcs' }, ...npc.map(chipPc)) : null,
            ct ? h('div', { class: 'rr-chips rr-fxl', role: 'group', 'aria-label': 'Fixando' },
              h('label', { class: 'rr-fx-l', for: 'rrFixa', text: 'Fixando' }), fxIn,
              h('button', { type: 'button', class: 'rr-chip', id: 'rrSemFixa', text: 'Sem fixa', onclick: () => { st.fixaPc[st.pc] = 0; pintarAbas(); } }),
              h('button', { type: 'button', class: 'rr-chip', id: 'rrFixaFicha', text: 'Da ficha (' + ct.fixa + ')', onclick: () => { delete st.fixaPc[st.pc]; pintarAbas(); } })) : null,
            ct ? h('div', { class: 'rr-chips', id: 'rrAtrs' }, ...ct.itens.map(it => h('button', { type: 'button', class: 'rr-chip', 'data-k': it.k, text: it.nome, onclick: () => rolarJogador(st.pc, it) }, h('small', { text: String(it.valor) })))) : null,
            ct ? fixaTxt : null];
          corpoAba.replaceChildren(...kids.filter(Boolean));      // (lote 357) sem os vazios (eles apareciam como "null")
        } else {
          const tb = tabelas();
          corpoAba.replaceChildren(tb.length ? h('div', { class: 'rr-chips' }, ...tb.map(t => h('button', { type: 'button', class: 'rr-chip', text: t.name, onclick: () => rolarTabela(t) })))
            : h('p', { class: 'rr-nada', text: 'Nenhuma tabela ainda. Elas são criadas no Rolador (Escudo do mestre → Rolador → Tabela).' }));
        }
      }
      /* ---- (lote 575) a Genealogia: a fileira do mestre, na ordem dele. Ele clica em cada dado; o site lê a regra que ele escreveu
         e anota ao lado. Nada rola sozinho, e ele pode pular ou repetir qualquer um. */
      const SK = () => window.TC.timeskip || null, docs = () => { try { return mesas.atual && TC.dados ? TC.dados.col('documentos') : null; } catch (e) { return null; } };
      const lerGen = () => { const D = docs(), l = D && D.pegar(SK().DOC.gen); return SK().normGen(l && !l.apagado ? l.dados : null); };
      const gg = { fila: '', quem: '', res: {} };
      function rolarPasso(f, p) {
        executar({ secreta: st.secreta, rolar: s => aoVivo.rolarRapida(p.d, { titulo: [p.n || f.n, gg.quem].filter(Boolean).join(' · '), secreta: s }), nome: () => [p.n || f.n, gg.quem].filter(Boolean).join(' · '),
          diz: r => { const t = SK().querDizer(p.r, r.total); gg.res[p.id] = { n: p.n || f.n, v: r.total, t }; setTimeout(pintarAbas, 0); return t; } });
      }
      function guardarGen(f) {
        const D = docs(), l = f.passos.filter(p => gg.res[p.id]).map(p => gg.res[p.id]); if (!D || !l.length) { mostrarErro('Role pelo menos um dado da fileira.'); return; }
        const g = lerGen(), cal = TC.calendario ? TC.calendario.doMundo(D.todas(), { pegar: id => D.pegar(id), mestre: true }) : null; g.regs.push(SK().normReg({ quem: gg.quem, f: f.n, em: cal && cal.hoje, res: l }));
        const a = D.pegar(SK().DOC.gen); D.gravar(SK().DOC.gen, a && !a.apagado ? { dados: g } : { dados: g, vis: 'mestre' }); gg.res = {}; gg.quem = ''; mostrarErro(''); pintarAbas(); toast('Guardado na Genealogia.');
      }
      // a fileira mudou na outra aba: a caixa aberta acompanha (sem tirar o campo de quem está escrevendo)
      let ouvindo = null; const ouvir = D => { if (ouvindo === D || !D.aoMudar) return; ouvindo = D; D.aoMudar(l => { if (l && l.id === SK().DOC.gen && dlg.open && st.aba === 'gen' && (document.activeElement || {}).id !== 'rrGenQuem') pintarAbas(); }); };
      function pintarGen() {
        if (SK() && docs()) ouvir(docs());
        if (!SK() || !docs()) { corpoAba.replaceChildren(h('p', { class: 'rr-nada', text: 'Abra uma mesa para usar a Genealogia.' })); return; }
        const g = lerGen(); if (!g.filas.length) { corpoAba.replaceChildren(h('p', { class: 'rr-nada', text: 'Nenhuma fileira ainda. Monte a sua em Preparar, Time Skip, Genealogia.' })); return; }
        const f = g.filas.find(x => x.id === gg.fila) || g.filas[0]; gg.fila = f.id; const quem = h('input', { class: 'rr-tit rr-gq', id: 'rrGenQuem', type: 'text', maxlength: 80, autocomplete: 'off', placeholder: 'Para quem?', 'aria-label': 'Para quem é a fileira', value: gg.quem }); quem.value = gg.quem; quem.addEventListener('input', () => { gg.quem = quem.value.trim(); }); quem.addEventListener('keydown', e => e.stopPropagation());
        corpoAba.replaceChildren(...[g.filas.length > 1 ? h('div', { class: 'rr-chips' }, ...g.filas.map(x => h('button', { type: 'button', class: 'rr-chip' + (x.id === f.id ? ' on' : ''), text: x.n, onclick: () => { gg.fila = x.id; gg.res = {}; pintarAbas(); } }))) : h('h3', { text: f.n }), quem,
          h('div', { class: 'rr-gen', id: 'rrGen' }, ...f.passos.map((p, i) => { const r = gg.res[p.id]; return h('button', { type: 'button', class: 'rr-gp' + (r ? ' feito' : ''), 'data-passo': p.id, title: p.r || 'Sem regra escrita', onclick: () => rolarPasso(f, p) }, h('b', { text: (i + 1) + '. ' + (p.n || 'Dado') }), h('small', { text: p.d }), h('span', { text: r ? r.v + (r.t ? ': ' + r.t : '') : 'Rolar' })); })),
          h('div', { class: 'rr-chips' }, h('button', { type: 'button', class: 'rr-go rr-gg', id: 'rrGenGuarda', text: 'Guardar', onclick: () => guardarGen(f) }), h('button', { type: 'button', class: 'rr-chip', id: 'rrGenLimpa', text: 'Começar de novo', onclick: () => { gg.res = {}; pintarAbas(); } }))].filter(Boolean));
      }
      function guardarPronto() {
        const t = txt.value.trim();
        if (!t) { mostrarErro('Escreva na caixa o que guardar. Ex.: 40 10 (Percepção dos guardas).'); txt.focus(); return; }
        const c = aoVivo.lerRapida(aoVivo.comTitulo ? aoVivo.comTitulo(t, true)[0] : t);
        if (c.type === 'erro') { mostrarErro(c.message); return; }
        const l = lerProntos().filter(p => p.t !== t);
        l.push({ n: (tit.value.trim() || t).slice(0, 40), t });
        gravarProntos(l); mostrarErro(''); pintarAbas();
        toast('Guardada nos prontos.');
      }

      // ---- teclado ----
      txt.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); rolarTexto(ev.shiftKey ? false : st.secreta); } });
      tit.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); rolarTexto(ev.shiftKey ? false : st.secreta); } });
      dlg.addEventListener('keydown', ev => {
        const naCaixa = ev.target === txt || ev.target === tit;
        if (ev.key === 'F2') { ev.preventDefault(); txt.focus(); txt.select(); return; }
        if (naCaixa) return;
        if (ev.key === ' ' && !ev.repeat) { ev.preventDefault(); repetir(); return; }
        // uma letra ou número fora da caixa: começa uma rolagem nova (a tecla vai para a caixa)
        if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.target.tagName !== 'INPUT') { txt.value = ''; txt.focus(); }
      });
      dlg.addEventListener('close', () => { if (document.activeElement === document.body) { /* volta ao que estava */ } });

      function abrir() {
        if (!souMestre()) { if (mesas.atual) toast('A rolagem rápida é de quem mestra a mesa.'); else toast('Abra uma mesa para usar a rolagem rápida.'); return; }
        if (dlg.open) { txt.focus(); txt.select(); return; }
        st.secreta = true; pintarVis(); mostrarErro(''); pintarAbas(); pintarHist();
        try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
        txt.focus(); txt.select();
      }
      function fechar() { if (dlg.open) dlg.close(); }
      document.addEventListener('keydown', ev => { if (ev.key === 'F2' && !ev.repeat && !dlg.open) { ev.preventDefault(); abrir(); } });
      return { abrir, fechar };
    },
  };
})();
