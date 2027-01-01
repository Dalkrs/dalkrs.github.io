/* Tiny Cats · a aba Cartas da Oficina de habilidades (lote 526): o mestre cria as cartas e as combinações da Cartomante, e dá
   às fichas. As regras e o desenho são de tc/cartas.js; o criador é o de sempre (fichas/habilidades.js), com telas próprias. */
const FichasCartas = (() => {
  'use strict';
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)], C = () => window.TC.cartas, Hs = () => FichasHabs;
  const dizer = p => String(p.nome || '').trim() || 'Sem nome';
  const cartomante = p => { const ids = (p.skills && p.skills.arvores) || []; return ids.some(id => { const a = ((S.bib && S.bib.arvores) || []).find(x => x.id === id); return C().ehCartomante(id) || (a && C().ehCartomante(a.nome)); }); };
  const pode = p => p && p.id && !p.petDe && FichasMesa.podeEditar(p);
  let paraId = null;
  const fichas = () => (S.personagens || []).filter(pode).sort((a, b) => cartomante(b) - cartomante(a) || dizer(a).localeCompare(dizer(b), 'pt'));
  function mostrar(host, pcAtual, sair) {
    const Ca = C(), todas = Hs().bibDe(), cartas = todas.filter(h => h.ct).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')), combos = todas.filter(h => h.cj).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
    const l = fichas(); if (!l.some(p => p.id === paraId)) paraId = pcAtual && l.some(p => p.id === pcAtual.id) ? pcAtual.id : (l.find(cartomante) || {}).id || null;
    const para = l.find(p => p.id === paraId) || null, tem = m => para && Hs().lista(para).find(h => h.m === m), item = para && Ca.naMao(para);
    const refaz = () => { if (host.isConnected) mostrar(host, pcAtual, sair); else Hs().abrirCartas(); };
    const dar = h => { const t = tem(h.id); return !para ? '' : t ? (h.ct ? `<button type="button" class="mini" data-ctmais="${e(t.id)}" title="Mais uma cópia desta carta">+1 cópia</button>` : '') : `<button type="button" class="mini primary" data-ctdar="${e(h.id)}">Dar</button>`; };
    const acoes = h => `<div class="ct-bt">${dar(h)}<button type="button" class="mini" data-cted="${e(h.id)}">Editar</button><button type="button" class="mini danger" data-ctx="${e(h.id)}">Apagar</button></div>`;
    const nota = h => { const t = tem(h.id); return (t ? 'Com ' + dizer(para) + (h.ct && Ca.copias(para, t.id) > 1 ? ' ×' + Ca.copias(para, t.id) : '') : '') || (h.rasc ? 'Rascunho' : ''); };
    const prontos = Ca.ARCANOS.filter(a => !cartas.some(c => c.nome.trim().toLowerCase() === a.nome.toLowerCase()));
    host.innerHTML = `<div class="ct-topo"><button type="button" class="primary" data-ctnova>+ Nova carta</button><button type="button" data-cjnova${cartas.length < 2 ? ' disabled title="Crie pelo menos 2 cartas antes"' : ''}>+ Nova combinação</button><span class="hint">${cartas.length ? (cartas.length === 1 ? '1 carta' : cartas.length + ' cartas') + ' na mesa' + (combos.length ? ' · ' + combos.length + (combos.length === 1 ? ' combinação' : ' combinações') : '') : ''}</span></div>
      <div class="ct-de"><label><b>Dar cartas para</b> <select data-ctpara><option value="">escolha a ficha</option>${l.map(p => `<option value="${e(p.id)}"${p.id === paraId ? ' selected' : ''}>${e(dizer(p))}${cartomante(p) ? ' (Cartomante)' : ''}</option>`).join('')}</select></label>
        ${para ? `<span>Tem ${Hs().lista(para).filter(h => h.ct).length} cartas.</span><span>${item ? 'Baralho: <b>' + e(item.nome || 'Baralho') + '</b>' : '<b>Ainda sem baralho.</b> Dar um:'}</span>${item ? '' : Ca.PRONTOS.map(([n, b], i) => `<button type="button" class="mini" data-ctbar="${i}" title="${e(Ca.textoBar(b))}">${e(n)}</button>`).join('')}` : ''}</div>
      ${cartas.length ? `<h3 class="wz-q">As cartas</h3><div class="ct-cartas">${cartas.map(h => `<div class="ct-c${tem(h.id) ? ' tem' : ''}" data-ctc="${e(h.id)}">${Ca.html(Ca.face(h), { px: 96, custo: h.custo })}<b>${e(h.nome)}</b><small>${e(TC.habilidades.resumo(h, 0) || h.desc.slice(0, 90))}${h.ct.inv ? ' · pode sair invertida' : ''}</small>${Ca.regras(h.ct, 1).filter(r => !/^Puxa/.test(r)).map(r => `<small>${e(r)}</small>`).join('')}${nota(h) ? `<small><b>${e(nota(h))}</b></small>` : ''}${acoes(h)}</div>`).join('')}</div>`
        : `<div class="ct-vaz"><div class="ct-leque">${['lua', 'torre', 'morte'].map((s, i) => Ca.html({ sb: s, np: ['noite', 'espadas', 'sangue'][i] }, { px: 86, g: i + 1 })).join('')}</div><b style="font-size:20px">Nenhuma carta ainda</b><span>Comece de um arcano pronto, aqui embaixo. É só clicar, mudar o que quiser e salvar.</span></div>`}
      ${combos.length ? `<h3 class="wz-q">As combinações</h3><div class="ct-cartas" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${combos.map(h => `<div class="ct-c${tem(h.id) ? ' tem' : ''}" data-ctc="${e(h.id)}"><div class="ct-prev">${h.cj.l.map(y => Ca.html(y, { px: 48 })).join('')}</div><b>${e(h.nome)}</b><small>${e(h.cj.l.map(y => y.n).join(h.cj.o ? ', depois ' : ' + '))}${h.cj.sg ? ' · secreta' : ''}</small><small>${e(TC.habilidades.resumo(h, 0) || h.desc.slice(0, 90))}</small>${nota(h) ? `<small><b>${e(nota(h))}</b></small>` : ''}${acoes(h)}</div>`).join('')}</div>` : ''}
      ${prontos.length ? `<h3 class="wz-q">Arcanos prontos</h3><p class="wz-ajuda">Clique em um para abrir já preenchido. Os números são só uma sugestão. <button type="button" class="mini" data-cttodos>Criar ${prontos.length === 22 ? 'os 22' : 'os ' + prontos.length + ' que faltam'} de uma vez</button></p><div class="ct-mods">${prontos.map(a => `<button type="button" class="ct-mod" data-ctpronto="${e(a.ct.sb)}" title="${e(a.desc)}">${Ca.html(a.ct, { px: 64 })}<b>${e(a.nome)}</b></button>`).join('')}</div>` : ''}`;
    Ca.hidratar(host);
    const de = id => Hs().bibDe().find(h => h.id === id), abre = f => { sair(); f(); };
    q(host, '[data-ctnova]').onclick = () => abre(() => Hs().novaDeCarta({ carta: 1 }, null, refaz));
    q(host, '[data-cjnova]').onclick = () => abre(() => Hs().novaDeCarta({ combo: 1 }, null, refaz));
    qa(host, '[data-ctpronto]').forEach(b => b.onclick = () => abre(() => Hs().novaDeCarta({ carta: 1 }, Ca.ARCANOS.find(a => a.ct.sb === b.dataset.ctpronto), refaz)));
    qa(host, '[data-cted]').forEach(b => b.onclick = () => { const h = de(b.dataset.cted); abre(() => Hs().abrirEm(null, h.id, null, refaz)); });
    q(host, '[data-ctpara]').onchange = ev => { paraId = ev.target.value || null; refaz(); };
    { const t = q(host, '[data-cttodos]'); if (t) t.onclick = () => { const vin = ((S.bib && S.bib.arvores) || []).filter(a => a && a.categoria === 'classe').map(a => a.nome).find(Ca.ehCartomante) || 'Cartomante'; Hs().mudar(prontos.length + ' cartas criadas. Agora é só editar as que quiser.', x => x.porBib(x.bibDe().concat(prontos.map(a => x.molde(Object.assign(JSON.parse(JSON.stringify(a)), { vin, autor: 'mestre' })))))); refaz(); }; }
    qa(host, '[data-ctdar]').forEach(b => b.onclick = () => { const h = de(b.dataset.ctdar); if (!h || !para) return; Hs().mudar('“' + h.nome + '” foi para ' + dizer(para) + '.', x => x.gravarLista(para, x.lista(para).concat([x.copia(h)]))); refaz(); });
    qa(host, '[data-ctmais]').forEach(b => b.onclick = () => { const id = b.dataset.ctmais; Hs().mudar('Mais uma cópia para ' + dizer(para) + '.', () => { const montou = Ca.montado(para), d = Ca.deck(para); para.deck = Ca.porCopia(para, id, 1); if (!montou) delete para.deck.d; else para.deck.d = d; }); refaz(); });
    qa(host, '[data-ctbar]').forEach(b => b.onclick = () => { const [n, bar] = Ca.PRONTOS[+b.dataset.ctbar]; Hs().mudar(dizer(para) + ' ganhou: ' + n + '. Para mudar as regras, abra a ficha, em Itens.', () => { const bonus = {}; for (const x of TC.rules.ATRIBS || []) bonus[x.k] = 0; para.itens = (para.itens || []).concat([{ id: 'it' + Math.random().toString(36).slice(2, 9), nome: n, tipo: 'baralho', troca: 'Baralho', equipado: true, bonus, bar: Object.assign({}, bar) }]); }); refaz(); });
    qa(host, '[data-ctx]').forEach(b => b.onclick = () => { const h = de(b.dataset.ctx); if (!h) return; if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Apagar mesmo?'; return; } Hs().mudar('“' + h.nome + '” saiu da mesa. Nas fichas, ela continua.', x => x.porBib(x.bibDe().filter(y => y.id !== h.id))); refaz(); });
  }
  return { mostrar, cartomante };
})();
window.FichasCartas = FichasCartas;
