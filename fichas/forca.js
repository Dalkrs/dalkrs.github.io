/* Tiny Cats · Fichas · a força do grupo (lote 219): quem está atrasado para o nível.
   · tabela do grupo (os personagens de jogador e os NPCs que andam com eles): o nível e a faixa que ele pede, as duas
     comparações (só atributo; atributo + equipamento) em verde (10% acima ou mais), vermelho (10% abaixo ou mais) ou
     branco, e as peças atrasadas, cada uma com "Subir para a F2" (pergunta o material e a melhoria antes);
   · o passo "Equipamentos e força do grupo" dos lembretes do mestre (fichas/lembretes.js chama passoEquip);
   · o aviso grande no alto da ficha, para quem mestra, quando alguma peça está atrasada ("Ver o grupo" abre a tabela).
   As contas são de tc/forca.js. Cada "Subir" grava na hora e tem Desfazer. */
window.FichasForca = (() => {
  'use strict';
  const F = () => (window.TC && TC.forca) || null;
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null);
  const X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const L = () => (typeof FichasLembretes !== 'undefined' ? FichasLembretes : null);
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const naMesa = () => !!(M() && M().ativo());
  const mestra = () => !naMesa() || M().mestre();
  const aviso = (t, f) => { const x = X(); if (x && x.aviso) x.aviso(t, f ? 'Desfazer' : null, f || null, 9000); else toast(t); };
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null;
  const CORES = { forte: 'Forte para o nível', fraco: 'Em déficit', normal: 'Normal' };
  const CSS = `
  .fz-tab td{vertical-align:middle}
  .fz-c{display:inline-block;min-width:118px;padding:4px 8px;border-radius:8px;border:1px solid var(--line-2,#3a3f4b);font-variant-numeric:tabular-nums}
  .fz-c small{display:block;font-size:11.5px;opacity:.85}
  .fz-forte{background:rgba(79,179,161,.16);border-color:rgba(79,179,161,.7);color:#8fe0cb}
  .fz-fraco{background:rgba(224,92,92,.16);border-color:rgba(224,92,92,.75);color:#f3a0a0}
  .fz-normal{background:rgba(255,255,255,.04);color:inherit}
  .fz-pecas{margin:4px 0 0;padding:0;list-style:none;display:grid;gap:4px}
  .fz-pecas li{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px}
  .fz-pecas li.ok{opacity:.7}
  .fz-tag{font-size:11.5px;font-weight:700;border-radius:999px;padding:0 7px;border:1px solid currentColor}
  .fz-form{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 6px;padding:8px 10px;border:1px dashed var(--brass,#d9a441);border-radius:9px}
  .fz-form select{font:inherit;padding:3px 6px;border-radius:7px;border:1px solid var(--line-2,#3a3f4b);background:var(--campo,#0003);color:inherit}
  .fz-leg{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 8px;font-size:12.5px}
  .fz-aviso{display:flex;gap:14px;align-items:center;margin:0 0 14px;padding:14px 18px;border-radius:12px;border:2px solid #e05c5c;background:rgba(224,92,92,.14)}
  .fz-aviso .fz-ic{font-size:30px;line-height:1}
  .fz-aviso b{display:block;font-size:17px;margin-bottom:2px}
  .fz-aviso p{margin:0;font-size:13.5px}
  .fz-aviso button{margin-left:auto;white-space:nowrap}`;
  function estilo() { if (document.getElementById('fz-css')) return; const st = document.createElement('style'); st.id = 'fz-css'; st.textContent = CSS; document.head.appendChild(st); }

  // quem entra na tabela: os personagens de jogador e os NPCs que andam com eles
  const doGrupo = () => (L() ? L().jogadores().concat(L().companheiros()) : (S.personagens || []).filter(p => !p.petDe));
  const forca = pc => (F() ? F().forcaDe(pc, S.cfg) : null);
  const caixa = (c, rot) => !c ? '<span class="lbp-dica">sem equipamento na regra</span>'
    : `<span class="fz-c fz-${c.cor}" title="${e(rot + ': ' + CORES[c.cor])}">${c.tem} / ${c.quer}<small>${c.pct > 0 ? '+' : c.pct < 0 ? '−' : ''}${Math.abs(c.pct)}% · ${CORES[c.cor]}</small></span>`;
  const textoPeca = (x, f) => x.falta ? `<span><b>${e(x.nomePeca)}</b>: falta (a F${f} pede ${x.quer})</span>`
    : `<b>${e(x.nome)}</b> <span class="lbp-dica">(${e(x.nomePeca.toLowerCase())})</span> ${x.faixaItem ? 'F' + x.faixaItem : 'sem faixa'} · ${x.tem}${x.peca === 'acessorio' ? '' : ' / ' + x.quer}`;

  /* a tabela do grupo, num elemento; repintar(): desenha de novo (o passo dos lembretes, ou ela mesma) */
  function tabela(host, repintar) {
    estilo();
    const pcs = doGrupo();
    if (!pcs.length) { host.innerHTML = '<p class="lbp-vazio">Ninguém no grupo ainda.</p>'; return false; }
    const linhas = pcs.map(pc => {
      const r = forca(pc); if (!r) return '';
      const pecas = r.pecas.map(x => `<li class="${x.atrasada ? '' : 'ok'}" data-fzpeca="${e(pc.id)}|${e(x.id || x.peca)}">${x.atrasada ? '<span class="fz-tag" style="color:#f3a0a0">atrasada</span>' : '<span class="fz-tag" style="color:#8fe0cb">ok</span>'} ${textoPeca(x, r.faixa)}
        ${x.atrasada && !x.falta ? `<button type="button" class="lbp-mini pri" data-fzsubir="${e(pc.id)}|${e(x.id)}">Subir para a F${r.faixa}</button>` : ''}</li>`).join('');
      return `<tr data-fzpc="${e(pc.id)}"><td><b>${e(pc.nome || 'Sem nome')}</b><div class="lbp-dica">nível ${r.nivel} · pede F${r.faixa}</div></td>
        <td>${caixa(r.atr, 'Só atributo')}</td><td>${caixa(r.total, 'Atributo + equipamento')}</td>
        <td>${r.usaEq ? `<ul class="fz-pecas">${pecas}</ul>` : '<span class="lbp-dica">Não usa arma nem armadura.</span>'}</td></tr>`;
    }).join('');
    host.innerHTML = `<p class="lbp-dica" style="margin-top:0">O esperado é o do nível: os pontos de atributo do nível e, no equipamento, o número da faixa que o nível pede (F1 até o 5, F2 do 6 ao 10, F3 do 11 ao 20, F4 do 21 ao 30). A árvore não conta.</p>
      <div class="fz-leg"><span class="fz-c fz-forte">Verde<small>10% acima ou mais</small></span><span class="fz-c fz-normal">Branco<small>no meio</small></span><span class="fz-c fz-fraco">Vermelho<small>10% abaixo ou mais</small></span></div>
      <table class="fz-tab"><thead><tr><th>Personagem</th><th>Só atributo</th><th>Atributo + equipamento</th><th>Peças (a faixa que tem × a do nível)</th></tr></thead><tbody>${linhas}</tbody></table>`;
    host.querySelectorAll('[data-fzsubir]').forEach(b => b.onclick = () => formSubir(host, b, repintar));
    return true;
  }

  // "Subir para a F2": pergunta o material e a melhoria (já com os de agora), e só então grava
  function formSubir(host, b, repintar) {
    host.querySelectorAll('.fz-form').forEach(x => x.remove());
    const [pid, iid] = b.dataset.fzsubir.split('|'), pc = pcDe(pid), it = pc && (pc.itens || []).find(x => x && x.id === iid);
    const r = pc && forca(pc); if (!it || !r) return;
    const Rr = TC.rules, e0 = Rr.etiquetasEq(it), semMelh = Rr.pecaDoItem(it) === 'acessorio';
    const li = b.closest('li'), f = document.createElement('div');
    f.className = 'fz-form';
    f.innerHTML = `<span>Subir <b>${e(it.nome || 'o item')}</b> para a F${r.faixa}.</span>
      <label>Material <select data-fzmat><option value="">${e0.mat ? 'Q' + e0.mat + ' (o de agora)' : 'sem material'}</option>${[1, 2, 3].filter(q => q !== e0.mat).map(q => `<option value="${q}">Q${q} (até +${Rr.MAT_MAX[q]})</option>`).join('')}</select></label>
      ${semMelh ? '' : `<label>Melhoria <select data-fzmelh>${[0, 1, 2, 3, 4, 5].map(q => `<option value="${q}" ${q === e0.melhoria ? 'selected' : ''}>${q ? '+' + q : 'nenhuma'}${q === e0.melhoria ? ' (a de agora)' : ''}</option>`).join('')}</select></label>`}
      <button type="button" class="lbp-mini pri" data-fzok>Subir</button><button type="button" class="lbp-mini" data-fznao>Cancelar</button>
      <span class="lbp-dica" data-fzmsg></span>`;
    li.after(f);
    f.querySelector('[data-fznao]').onclick = () => f.remove();
    f.querySelector('[data-fzok]').onclick = () => {
      const mat = f.querySelector('[data-fzmat]').value, mel = f.querySelector('[data-fzmelh]');
      const s = F().subirFaixa(it, pc.level, r.faixa, mat === '' ? null : +mat, mel ? +mel.value : e0.melhoria);
      if (s.erro) { f.querySelector('[data-fzmsg]').textContent = s.erro; return; }
      const i = pc.itens.indexOf(it), antes = JSON.parse(JSON.stringify(it));
      pc.itens[i] = s.it; save(); repintar();
      aviso((it.nome || 'O item') + ' de ' + (pc.nome || '') + ': ' + s.muda.join(', ') + '.', () => {
        const j = pc.itens.findIndex(x => x && x.id === antes.id); if (j >= 0) pc.itens[j] = antes; save(); repintar();
      });
    };
    f.querySelector('select').focus();
  }

  /* o passo dos lembretes */
  function passoEquip(corpo, api) { return tabela(corpo, () => api.repintar()); }

  /* o aviso grande no alto da ficha (só para quem mestra) */
  function htmlAvisoFicha(pc) {
    if (!pc || pc.petDe || !mestra() || !F()) return '';
    const r = forca(pc); if (!r || !r.atrasadas) return '';
    estilo();
    const ps = r.pecas.filter(x => x.atrasada).map(x => x.falta ? 'falta ' + x.nomePeca.toLowerCase() : x.nome + ' (' + (x.faixaItem ? 'F' + x.faixaItem : 'sem faixa') + ')');
    return `<div class="fz-aviso" role="alert"><span class="fz-ic" aria-hidden="true">⚠</span><div><b>Equipamento atrasado para o nível ${r.nivel} (pede F${r.faixa})</b>
      <p>${e(ps.join(' · '))}${r.total ? ' — com o equipamento, ' + (r.total.pct > 0 ? '+' : r.total.pct < 0 ? '−' : '') + Math.abs(r.total.pct) + '% do esperado' : ''}.</p></div>
      <button type="button" class="btn" data-fzgrupo="1">Ver o grupo e subir</button></div>`;
  }
  function abrirGrupo() {
    if (!window.TC || !TC.lembretesPassos) return;
    TC.lembretesPassos.rodar({ passos: [{ id: 'equip', p: 'equip', t: 'Equipamentos e força do grupo', n: 'Equipamentos e força do grupo' }], de: 0, total: 1, so: true, local: true },
      { passo: (p, corpo, api) => passoEquip(corpo, api), aoFim: () => { if (typeof render === 'function') render(); } });
  }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-fzgrupo]'); if (b) abrirGrupo(); });
  return { tabela, passoEquip, htmlAvisoFicha, abrirGrupo };
})();
