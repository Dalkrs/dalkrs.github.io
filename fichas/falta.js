/* O QUE FALTA (lote 533) — a lista do mestre, uma pendência por vez, com o botão que resolve:
     · quem subiu de nível e não foi conferido; a peça equipada que ficou para trás; o lugar do corpo vazio (só jogadores);
     · a habilidade da Oficina com alguma coisa faltando (TC.habilidades.faltas): abre o criador já no lugar certo.
   "Pular" passa para a próxima; "Não precisa" tira da lista para sempre (segredos.flt), com Desfazer.
   Abre pelo Arsenal e pela Oficina de habilidades. */
window.FichasFalta = (() => {
  'use strict';
  const A = () => window.TC && TC.arsenal, H = () => window.TC && TC.habilidades, R = () => TC.rules, M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null), X = () => FichasExtras;
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const naMesa = () => !!(M() && M().ativo()), mestra = () => !naMesa() || M().mestre(), K = 'tc:flt';
  const nome = pc => String(pc.nome || '').trim() || 'Sem nome', LUGAR = { arma: 'arma', armadura: 'armadura', bota: 'botas' };
  const fora = () => { if (naMesa()) return (S.segredos && S.segredos.flt) || {}; try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (_) { return {}; } };
  function porFora(o) { if (naMesa()) { const s = S.segredos && typeof S.segredos === 'object' ? S.segredos : (S.segredos = {}); if (Object.keys(o).length) s.flt = o; else delete s.flt; save(); } else try { localStorage.setItem(K, JSON.stringify(o)); } catch (_) { /* sem espaço */ } }
  function lista() {
    if (!mestra() || !A() || !H() || !window.FichasArsenal || !window.FichasHabs) return [];
    const o = [], F = FichasArsenal, pend = new Set(F.pendentes().map(p => p.pc.id)), sai = fora();
    for (const p of F.pendentes()) o.push({ k: 'nv:' + p.pc.id + ':' + p.para, t: nome(p.pc) + ' subiu para o nível ' + p.para, d: 'Falta conferir os equipamentos.', b: 'Ver os equipamentos', f: volta => F.janelaNivel(volta) });
    for (const pc of F.jogadores()) {
      if (pend.has(pc.id)) continue;
      for (const x of A().atrasadas(pc)) o.push({ k: 'it:' + pc.id + ':' + x.id + ':' + x.para, t: x.nome + ', de ' + nome(pc) + ', ficou para trás', d: x.muda.join(', ') + '.', b: 'Evoluir', f: volta => { F.evoluir(pc, x.id); volta(); } });
      for (const l of A().faltam(pc)) o.push({ k: 'lg:' + pc.id + ':' + l, t: nome(pc) + ' está sem ' + LUGAR[l], d: 'Dá para forjar uma agora.', b: 'Forjar', f: volta => F.forja({ pc, dar: true, peca: l, depois: volta }) });
    }
    for (const h of FichasHabs.bibDe()) { const f = H().faltas(h); if (f.length) o.push({ k: 'hb:' + h.id + ':' + f.map(x => x[0]).join(), t: h.nome || 'Uma habilidade sem nome', d: f.map(x => x[1]).join('. ') + '.', b: 'Arrumar', f: volta => FichasHabs.abrirEm(null, h.id, f[0][0], volta) }); }
    return o.filter(x => !sai[x.k]);
  }
  let i = 0;
  function abrir(depois) {
    const l0 = lista(), { m, fechar } = X().janela('O que falta', '<div class="flt"></div>', 640), q = s => m.querySelector(s);
    const pinta = () => {
      const l = lista(); if (i >= l.length) i = 0; const x = l[i];
      q('.flt').innerHTML = !x ? `<p class="flt-ok">${l0.length ? 'Pronto. Não falta mais nada.' : 'Não falta nada.'}</p><div class="modalacts"><span style="margin-left:auto"><button type="button" class="primary" data-fx>Fechar</button></span></div>`
        : `<p class="flt-n">${i + 1} de ${l.length}</p><h2>${e(x.t)}</h2><p class="flt-d">${e(x.d)}</p><button type="button" class="primary flt-b" data-ff>${e(x.b)}</button><div class="modalacts"><button type="button" data-fn>Não precisa</button><span style="margin-left:auto"><button type="button" data-fp>Pular</button></span></div>`;
      const cl = (s, f) => { const b = q(s); if (b) b.onclick = f; };
      cl('[data-fx]', () => { fechar(); if (depois) depois(); }); cl('[data-fp]', () => { i++; pinta(); });
      cl('[data-ff]', () => { fechar(); x.f(() => setTimeout(() => { if (!document.querySelector('.modal')) abrir(depois); }, 80)); });
      cl('[data-fn]', () => { const a = fora(); porFora(Object.assign({}, a, { [x.k]: 1 })); X().aviso('Tirado da lista: ' + x.t + '.', 'Desfazer', () => { porFora(a); if (m.isConnected) pinta(); }, 9000); pinta(); });
    };
    pinta();
  }
  const botao = () => { const n = lista().length; return n ? `<button type="button" class="flt-abre" data-fltabre>O que falta <b>${n}</b></button>` : ''; };
  const ligar = (el, depois) => el.querySelectorAll('[data-fltabre]').forEach(b => { b.onclick = () => abrir(depois); });
  return { lista, abrir, botao, ligar };
})();
