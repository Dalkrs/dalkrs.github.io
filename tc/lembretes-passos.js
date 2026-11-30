/* Tiny Cats · o passo a passo dos lembretes do mestre, dentro de um sistema (lote 217).
   A casca abre a aba com o alvo { lembretes: { passos: [{ id, p, t, n }], de, total, so } }; o sistema chama
     TC.lembretesPassos.rodar(alvo.lembretes, { passo(p, corpo, api) { ...preenche o corpo... } })
   e cada passo aparece numa janelinha: "Lembretes · passo 3 de 12", o nome e o corpo (os campos do passo, que agem na
   hora, cada um com o seu Desfazer). Embaixo: Parar, "Deixar para depois" (pula) e "Feito · próximo". No fim do
   pedaço, a casca recebe como foi (TC.ponte.lembretes) e segue para a próxima aba.
   api: { repintar() (desenha o corpo de novo), fechar (para o passo a passo: termina o pedaço como "parar") }.
   passo() devolve false quando não tem o que mostrar (o passo vira "nada a fazer hoje", com o Feito). */
(function () {
  'use strict';
  const TC = (window.TC = window.TC || {});
  let aberto = null;
  const CSS = `
  .lbp-veu{position:fixed;inset:0;background:#0009;z-index:990}
  body.lbp-on .toast,body.lbp-on .toasts{z-index:1001!important}
  body.lbp-on .modal{z-index:1002!important}
  dialog.lbp{position:fixed;inset:0;margin:auto;z-index:995;border:1px solid var(--line-2,#3a3f4b);border-radius:14px;padding:0;width:min(860px,96vw);max-height:92vh;background:var(--panel,var(--bg-2,#1c1f26));color:var(--ink,var(--fg,#e8e6e3));box-shadow:0 18px 60px #0008}
  .lbp-c{display:flex;flex-direction:column;max-height:92vh}
  .lbp-h{padding:14px 18px 10px;border-bottom:1px solid var(--line-2,#3a3f4b)}
  .lbp-k{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft,var(--fg-3,#9aa0aa))}
  .lbp-h h2{margin:2px 0 0;font-size:20px}
  .lbp-t{margin:4px 0 0;font-size:13px;color:var(--ink-soft,var(--fg-3,#9aa0aa))}
  .lbp-trilho{display:flex;gap:3px;margin-top:8px}.lbp-trilho i{flex:1;height:4px;border-radius:2px;background:var(--line-2,#3a3f4b)}.lbp-trilho i.f{background:var(--teal,#4fb3a1)}.lbp-trilho i.a{background:var(--brass,#d9a441)}
  .lbp-b{padding:12px 18px;overflow:auto;flex:1;font-size:14px}
  .lbp-f{display:flex;gap:8px;align-items:center;padding:10px 18px 14px;border-top:1px solid var(--line-2,#3a3f4b)}
  .lbp-f .esp{flex:1}
  .lbp-f button{font:inherit;font-weight:600;border-radius:999px;padding:7px 16px;cursor:pointer;border:1px solid var(--line-2,#3a3f4b);background:transparent;color:inherit}
  .lbp-f button.pri{background:var(--brass,#d9a441);border-color:var(--brass,#d9a441);color:#1b1408}
  .lbp-vazio{color:var(--ink-soft,var(--fg-3,#9aa0aa));margin:6px 0}
  .lbp table{width:100%;border-collapse:collapse}.lbp th{text-align:left;font-size:12px;font-weight:600;color:var(--ink-soft,var(--fg-3,#9aa0aa));padding:4px 6px;border-bottom:1px solid var(--line-2,#3a3f4b)}
  .lbp td{padding:6px;border-bottom:1px solid var(--line,#2c313b);vertical-align:top}
  .lbp input[type=number],.lbp input[type=text],.lbp select{font:inherit;padding:4px 7px;border-radius:7px;border:1px solid var(--line-2,#3a3f4b);background:var(--campo,#0003);color:inherit}
  .lbp .lbp-mini{font:inherit;font-size:12.5px;font-weight:600;border-radius:999px;padding:3px 10px;cursor:pointer;border:1px solid var(--line-2,#3a3f4b);background:transparent;color:inherit}
  .lbp .lbp-mini.pri{border-color:var(--brass,#d9a441);color:var(--brass,#e8c27a)}
  .lbp .lbp-dica{font-size:12.5px;color:var(--ink-soft,var(--fg-3,#9aa0aa))}
  .lbp .lbp-bloco{border:1px solid var(--line-2,#3a3f4b);border-radius:10px;padding:8px 10px;margin:0 0 10px}
  .lbp .lbp-bloco h3{margin:0 0 6px;font-size:15px}
  @media (max-width:620px){.lbp-f{flex-wrap:wrap}}`;
  function estilo() { if (document.getElementById('lbp-css')) return; const st = document.createElement('style'); st.id = 'lbp-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = (tag, at, ...filhos) => { const x = document.createElement(tag); for (const k in at || {}) { if (at[k] == null) continue; if (k === 'text') x.textContent = at[k]; else if (k.startsWith('on')) x.addEventListener(k.slice(2), at[k]); else x.setAttribute(k, at[k]); } for (const f of filhos) if (f) x.append(f); return x; };

  function rodar(pedido, o) {
    if (!pedido || !Array.isArray(pedido.passos) || !pedido.passos.length) return;
    if (aberto) { try { aberto.sumir(); } catch (e) { /* já fechou */ } aberto = null; }
    estilo();
    const passos = pedido.passos, de = +pedido.de || 0, total = Math.max(+pedido.total || passos.length, de + passos.length);
    const feitos = [], pulados = [];
    let i = 0, terminou = false;
    const dl = el('dialog', { class: 'lbp', 'aria-label': 'Lembretes do dia' });
    const k = el('div', { class: 'lbp-k' }), h2 = el('h2'), t = el('p', { class: 'lbp-t' }), trilho = el('div', { class: 'lbp-trilho', 'aria-hidden': 'true' });
    const corpo = el('div', { class: 'lbp-b' });
    const bParar = el('button', { type: 'button', text: 'Parar', title: 'Fecha o passo a passo (o que já foi feito fica marcado)' });
    const bPular = el('button', { type: 'button', text: 'Deixar para depois' });
    const bFeito = el('button', { type: 'button', class: 'pri', text: 'Feito · próximo' });
    dl.append(el('div', { class: 'lbp-c' }, el('div', { class: 'lbp-h' }, k, h2, t, trilho), corpo, el('div', { class: 'lbp-f' }, bParar, el('span', { class: 'esp' }), bPular, bFeito)));
    // (não é modal: os avisos com Desfazer do sistema ficam por cima e dá para clicar neles; as janelas do sistema
    // que abrem daqui, modais, ficam por cima de tudo)
    const veu = el('div', { class: 'lbp-veu' });
    document.body.append(veu, dl);
    document.body.classList.add('lbp-on');
    const fim = parar => {
      if (terminou) return; terminou = true; aberto = null;
      try { dl.close(); } catch (e) { /* já fechou */ }
      dl.remove(); veu.remove(); document.body.classList.remove('lbp-on');
      if (!pedido.local && TC.ponte && TC.ponte.lembretes) TC.ponte.lembretes({ feitos, pulados, parar: !!parar });   // (lote 219) local: aberto pelo próprio sistema, sem a casca
      if (o.aoFim) try { o.aoFim({ feitos, pulados, parar }); } catch (e) { console.error(e); }
    };
    const api = { repintar: () => pintar(), fechar: () => fim(true), el };
    function pintar() {
      const ps = passos[i], n = de + i + 1;
      k.textContent = pedido.so ? 'Lembrete' : 'Lembretes do dia · passo ' + n + ' de ' + total;
      h2.textContent = ps.n || ps.t;
      t.textContent = ps.t && ps.t !== ps.n ? ps.t : '';
      trilho.replaceChildren(...Array.from({ length: pedido.so ? 0 : total }, (_, j) => el('i', { class: j < de + i ? 'f' : j === de + i ? 'a' : null })));
      bFeito.textContent = i === passos.length - 1 && (pedido.so || de + passos.length >= total) ? 'Feito · fechar' : 'Feito · próximo';
      const rolagem = corpo.scrollTop;
      corpo.replaceChildren();
      let r;
      try { r = o.passo(ps.p, corpo, api); } catch (e) { console.error(e); r = false; corpo.replaceChildren(el('p', { class: 'lbp-vazio', text: 'Este passo não abriu aqui: ' + (e && e.message ? e.message : 'erro') + '. Dá para pular.' })); }
      if (r === false && !corpo.childNodes.length) corpo.append(el('p', { class: 'lbp-vazio', text: 'Nada a fazer neste passo hoje.' }));
      corpo.scrollTop = rolagem;
    }
    const seguir = () => { i++; if (i >= passos.length) fim(false); else { corpo.scrollTop = 0; pintar(); } };
    bFeito.onclick = () => { feitos.push(passos[i].id); seguir(); };
    bPular.onclick = () => { pulados.push(passos[i].id); seguir(); };
    bParar.onclick = () => fim(true);
    dl.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !ev.defaultPrevented) { ev.preventDefault(); fim(true); } });
    aberto = { dl, api, sumir: () => { terminou = true; try { dl.close(); } catch (e) { /* */ } dl.remove(); veu.remove(); document.body.classList.remove('lbp-on'); } };
    pintar();
    dl.show();
    bFeito.focus({ preventScroll: true });
  }
  // o corpo do passo aberto, desenhado de novo (depois de uma mudança que veio de fora: um Desfazer)
  function repintar() { if (aberto) aberto.api.repintar(); }
  const ativo = () => !!aberto;
  TC.lembretesPassos = { rodar, repintar, ativo };
})();
