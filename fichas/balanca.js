/* Tiny Cats · Fichas · a Balança (lote 507): a tela. As contas são de TC.balanca (tc/balanca.js).
   Três partes: "O que arrumar" (um problema por vez, com o botão que arruma, e a força de cada habilidade), "5 turnos" (o
   que a Mana paga e o melhor jeito de gastar) e "Depois da sessão" (o que foi usado e quanto dano cada uma fez).
   Quem mestra arruma; quem joga vê a própria ficha e copia o texto para mandar. */
window.FichasBalanca = (() => {
  'use strict';
  const B = () => window.TC.balanca, H = () => window.TC.habilidades, FH = () => window.FichasHabs, X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null), naMesa = () => !!(M() && M().ativo()), mestra = () => !naMesa() || M().mestre();
  const CH = 'tc:balanca', ler = () => { try { return JSON.parse(localStorage.getItem(CH) || '{}') || {}; } catch (_) { return {}; } }, por = o => { try { localStorage.setItem(CH, JSON.stringify(Object.assign(ler(), o))); } catch (_) { /* sem espaço */ } };
  const curto = n => String(n || 'Sem nome').replace(/^Marionete:\s*/i, '');
  const st = { alvo: '', vin: '', aba: 'x', i: 0, sel: '', E: null, hist: null, histErro: '', dia: 0 };

  const ESTILO = `.bal{display:grid;gap:14px}.bal-topo{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.bal-topo label{display:grid;gap:3px;font-size:13px}.bal-topo select{font-size:16px;min-height:42px}
.bal-abas{display:flex;flex-wrap:wrap;gap:8px}.bal-abas button{font:inherit;font-size:16px;font-weight:700;min-height:44px;padding:6px 16px;color:inherit;background:transparent;border:2px solid var(--line-2,#3a4150);cursor:pointer}.bal-abas button[aria-selected=true]{border-color:var(--accent,#e6ab4f);background:color-mix(in srgb,var(--accent,#e6ab4f) 18%,transparent)}
.bal button:focus-visible,.bal select:focus-visible{outline:3px solid #4fc3d6;outline-offset:2px}
.bal-prob{border:3px solid var(--pc,#e6ab4f);padding:16px 18px;display:grid;gap:10px}.bal-prob h3{margin:0;font-size:26px;line-height:1.15;text-wrap:balance}.bal-prob p{margin:0;font-size:17px;line-height:1.45;max-width:62ch}.bal-prob .n{font-size:14px;opacity:.8}
.bal-bts{display:flex;flex-wrap:wrap;gap:8px}.bal-bts button{font-size:16px;min-height:46px;padding:8px 18px}
.bal-l{display:grid;gap:6px}.bal-r{display:grid;grid-template-columns:minmax(110px,170px) 1fr 128px;gap:12px;align-items:center;width:100%;text-align:left;font:inherit;color:inherit;background:transparent;border:2px solid transparent;padding:7px 8px;cursor:pointer}.bal-r:hover{background:#8881}.bal-r.on{border-color:var(--accent,#e6ab4f)}.bal-r b{font-size:16px}.bal-r small{display:block;opacity:.8;font-size:13px}
.bal-b{display:flex;height:24px;background:#8882}.bal-b i{display:block;height:100%}.bal-b .d{background:#d9694a}.bal-b .v{background:#5a9e6b;margin-left:2px}.bal-b .o{background:#6f8fd0}.bal-num{font-variant-numeric:tabular-nums;font-size:15px}.bal-num b{font-size:18px}
.bal-leg{display:flex;flex-wrap:wrap;gap:14px;font-size:13px}.bal-leg i{display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-1px}
.bal-conta{margin:0 8px 6px;padding:8px 12px;border-left:3px solid var(--accent,#e6ab4f);font-size:14px;line-height:1.5}
.bal-tab{border-collapse:collapse;width:100%;font-size:15px}.bal-tab th,.bal-tab td{padding:7px 8px;text-align:center;border-bottom:1px solid var(--line-2,#3a4150);font-variant-numeric:tabular-nums}.bal-tab th:first-child,.bal-tab td:first-child{text-align:left}.bal-tab .sim{background:color-mix(in srgb,#5a9e6b 34%,transparent);font-weight:700}.bal-tab .nao{opacity:.45}.bal-rol{overflow-x:auto}
.bal-pl{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}.bal-pl>div{border:2px solid var(--line-2,#3a4150);padding:9px 10px;display:grid;gap:2px}.bal-pl b{font-size:16px}.bal-pl small{opacity:.8}
.bal-st{display:inline-flex;align-items:center;gap:6px;font-size:15px}.bal-st button{min-width:36px;min-height:36px;font-size:18px}.bal-st b{min-width:1.6em;text-align:center;font-size:17px;font-variant-numeric:tabular-nums}
.bal-ctl{display:flex;flex-wrap:wrap;gap:16px;align-items:center}.bal-dito{font-size:17px;line-height:1.45;margin:0;max-width:64ch}.bal h4{margin:4px 0 0;font-size:18px}@media(max-width:640px){.bal-r{grid-template-columns:1fr 96px}.bal-r .bal-b{grid-column:1/-1;grid-row:2}}`;
  function estilo() { if (document.getElementById('bal-css')) return; const s = document.createElement('style'); s.id = 'bal-css'; s.textContent = ESTILO; document.head.appendChild(s); }

  /* ---------- de onde vem ---------- */
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null;
  const manaDe = pc => { const r = ((pc && pc.recursos) || []).find(x => /^mana$/i.test(String((x && x.nome) || '').trim())); const n = r ? Number(r.comeca) : NaN; return Number.isFinite(n) ? n : 4; };
  function fonte() {
    if (st.alvo.startsWith('p:')) { const pc = pcDe(st.alvo.slice(2)); if (pc) return { pc, l: FH().lista(pc), nome: pc.nome || 'Personagem' }; }
    return { pc: null, l: mestra() ? FH().bibDe() : [], nome: 'A Oficina' };
  }
  function dados() {
    const f = fonte(), vs = {}; for (const h of f.l) if (h.tipo === 'Ativo' || h.tipo === 'Reativo') { const v = h.vin || 'Sem classe'; vs[v] = (vs[v] || 0) + 1; }
    const vins = Object.keys(vs).sort((a, b) => vs[b] - vs[a]); if (!vins.includes(st.vin)) st.vin = vins[0] || '';
    let t = null, tb = null; try { if (f.pc) { const c = calcular(f.pc); t = Object.assign({}, c.tot, c.der, c.def); tb = Object.fromEntries(Object.keys(t).map(k => [k, TC.habilidades.valorAtr(c, k, 'base')])); } } catch (_) { t = null; }
    const usos = f.pc ? Object.fromEntries(f.l.map(h => [h.id, FH().prog(f.pc, h.id).u])) : null;
    const o = { usos, regua: S.cfg && Array.isArray(S.cfg.regua) ? S.cfg.regua : null, atrs: t, atrsB: tb, atr: t ? Math.max(t.FOR || 0, t.CAN || 0) : 16 };
    const l = f.l.filter(h => (h.vin || 'Sem classe') === st.vin), L = B().medir(l, o).sort((a, b) => b.f - a.f);
    const E = Object.assign({ ini: manaDe(f.pc), tur: 2, fios: 0, f: {} }, st.E || {});
    return Object.assign(f, { vins, L, E, todos: B().problemas(L, E) });
  }
  // quem joga vê e copia; quem mestra arruma (o mestre auxiliar, na própria ficha, também só vê)
  const soVe = f => !mestra() || !!(f.pc && naMesa() && f.pc._dono && window.TC.ponte && TC.ponte.estado && f.pc._dono === TC.ponte.estado.eu);
  const deixei = () => new Set(ler().ok || []);
  const chave = (f, p) => (f.pc ? f.pc.id : 'bib') + '|' + p.ch;

  /* ---------- as três telas ---------- */
  const custoTxt = x => (x.livre ? 'sem custo' : [x.mana != null ? x.mana + ' Mana' : '', x.hp ? x.hp + ' HP' : ''].filter(Boolean).join(x.k === 'e' ? ' e ' : ' ou ') || 'outra barra');
  const COR = { falta: '#6f8fd0', topo: '#d9694a', barata: '#e6ab4f', cara: '#e6ab4f', hp: '#e6ab4f', grau: '#9a7ad8' };
  function telaX(d) {
    const ok = deixei(), P = d.todos.filter(p => !ok.has(chave(d, p))), quietos = d.todos.length - P.length; st.i = P.length ? ((st.i % P.length) + P.length) % P.length : 0;
    const p = P[st.i], ve = soVe(d), mx = Math.max(1, ...d.L.map(x => x.f)), med = d.L.filter(x => !x.falta);
    const cartaoP = p ? `<div class="bal-prob" style="--pc:${COR[p.k]}" role="status"><span class="n">${P.length === 1 ? 'Só falta 1 coisa' : `Coisa ${st.i + 1} de ${P.length}`}</span><h3>${e(p.titulo)}</h3><p>${e(p.texto)}</p>
        <div class="bal-bts">${ve ? `<button type="button" class="primary" data-bcopia>Copiar para mandar ao mestre</button>` : p.fix.t === 'ut' ? ['Pouca', 'Média', 'Muita'].map((n, i) => `<button type="button" class="primary" data-bfix="${i + 1}">${n}</button>`).join('') : `<button type="button" class="primary" data-bfix>${e(p.fix.rot)}</button>`}
          ${ve ? '' : '<button type="button" data-bok>Deixar assim</button>'}${P.length > 1 ? '<button type="button" data-bprox>Próxima →</button>' : ''}</div></div>`
      : `<div class="bal-prob" style="--pc:#5a9e6b" role="status"><h3>${med.length < 3 ? 'Ainda dá para comparar pouco' : 'Nada fora do lugar'}</h3><p>${med.length < 3 ? 'A Balança compara as habilidades da mesma classe. Com 3 ou mais, ela começa a avisar.' : 'Nenhum custo destoa dos outros desta classe.'}</p></div>`;
    return cartaoP + (quietos ? `<div class="bal-bts"><button type="button" class="mini" data-bvolta>Mostrar de novo o que ficou "assim mesmo" (${quietos})</button></div>` : '')
      + `<h4>A força de cada uma</h4><div class="bal-leg"><span><i style="background:#d9694a"></i>dano por turno × turnos</span><span><i style="background:#5a9e6b"></i>vida que segura</span><span><i style="background:#6f8fd0"></i>o resto</span></div><div class="bal-l">`
      + d.L.map(x => { const dn = x.inv ? x.turno * Math.min(5, x.turnos) : 0, v = x.inv ? x.vida : 0, o = Math.max(0, x.f - dn - v), w = n => (n / mx * 100).toFixed(1) + '%', on = p && p.id === x.h.id;
        return `<button type="button" class="bal-r${on ? ' on' : ''}" data-bsel="${e(x.h.id)}" aria-expanded="${st.sel === x.h.id}"><span><b>${e(curto(x.h.nome))}</b><small>${e(custoTxt(x))}${d.pc && x.u ? ` · ${x.u} usos` : ''}</small></span>${x.falta ? '<span class="bal-b" title="sem medida"></span>' : `<span class="bal-b" title="força ${x.f}"><i class="d" style="width:${w(dn)}"></i><i class="v" style="width:${w(v)}"></i><i class="o" style="width:${w(o)}"></i></span>`}<span class="bal-num">${x.falta ? 'sem medida' : `<b>${x.f}</b>${x.mana ? `<small>${Math.round(x.f / x.mana)} por Mana</small>` : ''}`}</span></button>`
          + (st.sel === x.h.id ? `<div class="bal-conta">${(x.falta ? [x.falta] : x.conta).map(e).join('<br>')}</div>` : ''); }).join('')
      + `</div><details class="wz-det"><summary>Como a conta é feita</summary><p class="hint">A força é em pontos de Vida, numa luta de 5 turnos: o dano que ela tira, o que cura e a vida que a invocação segura. Condição forte vale 14 por turno; fraca, 7. A conta não vê o que só está no texto. Ela serve para comparar, não para mandar: quem decide é o mestre. As outras classes do site não entram.</p></details>`;
  }
  const passo = (k, v, rot) => `<span class="bal-st">${e(rot)}<button type="button" data-bst="${k}" data-d="-1" aria-label="Menos ${e(rot)}">−</button><b>${v}</b><button type="button" data-bst="${k}" data-d="1" aria-label="Mais ${e(rot)}">+</button></span>`;
  function telaT(d) {
    const E = B().eco(d.E), L = d.L.filter(x => !x.falta && x.mana != null), pl = B().melhorPlano(L, E), nm = id => { const x = L.find(y => y.h.id === id); return x ? curto(x.h.nome) : ''; };
    const fio = E.fios ? Object.assign(B().fiosDe(L), E.f) : null, dif = new Set(pl.plano.filter(Boolean)), cont = {}; pl.plano.forEach(id => { if (id) cont[id] = (cont[id] || 0) + 1; });
    const perde = [...dif].map(id => ({ id, p: pl.total > 0 ? Math.round((1 - Math.max(0, B().melhorPlano(L, E, id).total) / pl.total) * 100) : 0 })).sort((a, b) => b.p - a.p), fora = L.filter(x => !dif.has(x.h.id));
    let m = E.ini; const manas = Array.from({ length: E.t }, () => (m = Math.min(E.max, m + E.tur)));
    const dito = !L.length ? 'Falta medir as habilidades desta classe.' : perde[0] && perde[0].p >= 35 ? `Sem ${nm(perde[0].id)}, o melhor plano perde ${perde[0].p}%. A classe depende demais dela.` : dif.size <= 1 && L.length >= 3 ? 'O melhor plano repete sempre a mesma. As outras não valem o que custam.' : `O melhor plano usa ${dif.size} habilidades diferentes. Nenhuma manda sozinha: sem ${nm(perde[0] && perde[0].id)}, ele perde ${perde[0] ? perde[0].p : 0}%.`;
    return `<div class="bal-ctl">${passo('ini', E.ini, 'Mana no começo')}${passo('tur', E.tur, 'Mana por turno')}</div>
      <p class="bal-dito">${e(dito)}</p>${fora.length && L.length > 2 ? `<p class="bal-dito">Ficam de fora: ${e(fora.map(x => curto(x.h.nome)).join(', '))}.</p>` : ''}
      <h4>O melhor jeito de gastar ${E.t} turnos</h4><div class="bal-pl">${pl.plano.map((id, i) => `<div><small>${i + 1}º turno</small><b>${id ? e(nm(id)) : 'guarda a Mana'}</b><small>sobra ${pl.mana[i]} de Mana</small></div>`).join('')}</div>
      <h4>Quando dá para pagar, guardando tudo</h4><div class="bal-rol"><table class="bal-tab"><thead><tr><th>Habilidade</th><th>Custo</th>${manas.map((n, i) => `<th>${i + 1}º<br><small>${n} Mana</small></th>`).join('')}</tr></thead><tbody>${L.map(x => `<tr><td>${e(curto(x.h.nome))}</td><td>${x.mana}</td>${manas.map(n => (n >= x.mana ? '<td class="sim">sim</td>' : '<td class="nao">não</td>')).join('')}</tr>`).join('')}</tbody></table></div>
      ${L.some(x => x.inv) ? `<h4>E se cada boneco ocupasse fios?</h4><p class="hint" style="margin:0">Só um teste. Não muda nada nas habilidades nem nas Cenas.</p><div class="bal-ctl"><button type="button" data-bfios aria-pressed="${!!E.fios}">${E.fios ? 'Desligar os fios' : 'Testar com fios'}</button>${E.fios ? passo('fios', E.fios, 'Fios no total') : ''}</div>
        ${E.fios ? `<div class="bal-ctl">${L.filter(x => x.inv).map(x => passo('f:' + x.h.id, fio[x.h.id], curto(x.h.nome))).join('')}</div>${(() => { const s = B().melhorPlano(L, Object.assign({}, E, { fios: 0 })); return `<p class="bal-dito">Com ${E.fios} fios, o melhor plano rende ${pl.total}. Sem fios, rende ${s.total}.</p>`; })()}` : ''}` : ''}`;
  }
  const diaBr = s => s.split('-').reverse().slice(0, 2).join('/');
  function golpes(pc) { try { const D = TC.dados.col('documentos'), l = D && D.pegar('fichas:balanca'); return (l && !l.apagado && l.dados && l.dados.p && l.dados.p[pc.id]) || {}; } catch (_) { return {}; } }
  function telaS(d) {
    if (!d.pc) return '<p class="bal-dito">Escolha um personagem lá em cima.</p>';
    const G = golpes(d.pc), l = d.L.filter(x => !x.livre || x.u), nomeOk = (h, n) => String(h.nome).trim() === String(n).trim();
    const dias = [...new Set((st.hist || []).map(s => s.dia).concat(Object.keys(G)))].sort().reverse(), dia = st.dia && dias.includes(st.dia) ? st.dia : 'tudo';
    const soma = x => { let n = 0, mana = 0, hp = 0; for (const s of st.hist || []) if (dia === 'tudo' || s.dia === dia) for (const k of Object.keys(s.h)) if (nomeOk(x.h, k)) { n += s.h[k].n; mana += s.h[k].mana; hp += s.h[k].hp; } const g = [0, 0, 0, 0]; for (const k of Object.keys(G)) if (dia === 'tudo' || k === dia) (G[k][x.h.id] || []).forEach((v, i) => { g[i] += v; }); return { x, n: st.hist ? n : x.u, mana, hp, g }; };
    const R = l.map(soma).sort((a, b) => b.n - a.n), tot = R.reduce((a, r) => a + r.n, 0), mx = Math.max(1, ...R.map(r => r.n)), ult = (st.hist || []).slice(0, 3), sum = l.filter(x => ult.length === 3 && !ult.some(s => Object.keys(s.h).some(k => nomeOk(x.h, k)))).map(x => curto(x.h.nome));
    const sempre = st.hist && st.hist.length >= 3 ? l.filter(x => st.hist.every(s => Object.keys(s.h).some(k => nomeOk(x.h, k)))).map(x => curto(x.h.nome)) : [], temG = R.some(r => r.g[2]);
    const ditos = [tot ? `${curto(R[0].x.h.nome)} foi a mais usada: ${R[0].n} de ${tot} usos.` : 'Nenhum uso ainda.', sempre.length ? `Em todas as ${st.hist.length} sessões: ${sempre.join(', ')}.` : '', sum.length ? `Paradas nas últimas 3 sessões: ${sum.join(', ')}.` : ''].filter(Boolean);
    return (st.hist ? `<div class="bal-abas" role="group" aria-label="A sessão"><button type="button" data-bdia="tudo" aria-selected="${dia === 'tudo'}">Tudo</button>${dias.slice(0, 7).map(x => `<button type="button" data-bdia="${x}" aria-selected="${dia === x}">${diaBr(x)}</button>`).join('')}</div>`
      : `<p class="bal-dito">${st.histErro ? e(st.histErro) + ' ' : ''}Aqui estão os totais da ficha.</p>${!st.histErro && naMesa() && mestra() ? '<div class="bal-bts"><button type="button" class="primary" data-bhist>Ver sessão por sessão</button></div>' : ''}`)
      + ditos.map(t => `<p class="bal-dito">${e(t)}</p>`).join('')
      + `<div class="bal-rol"><table class="bal-tab"><thead><tr><th>Habilidade</th><th style="width:30%">Usos</th>${st.hist ? '<th>Mana gasta</th><th>HP gasto</th>' : ''}<th>Dano</th><th>Cura</th><th>Abates</th></tr></thead><tbody>${R.map(r => `<tr><td>${e(curto(r.x.h.nome))}</td><td><span class="bal-b" style="height:18px" title="${r.n}"><i class="o" style="width:${(r.n / mx * 80).toFixed(1)}%"></i><b style="margin-left:6px">${r.n}</b></span></td>${st.hist ? `<td>${r.mana || '—'}</td><td>${Math.round(r.hp) || '—'}</td>` : ''}<td>${r.g[0] || '—'}</td><td>${r.g[1] || '—'}</td><td>${r.g[3] || '—'}</td></tr>`).join('')}</tbody></table></div>
        ${temG ? '' : '<p class="hint">O dano começa a ser contado agora. Conta o que passa pela janela de resolver a habilidade e pelo Atacar, nas Cenas. Vida mexida à mão não dá para saber de quem veio.</p>'}`;
  }

  function relatorio(d) {
    const ok = deixei(), P = d.todos.filter(p => !ok.has(chave(d, p)));
    return `Balança — ${d.nome}, ${st.vin}\n\n` + d.L.map(x => `${curto(x.h.nome)}: ${custoTxt(x)}, ${x.falta ? 'sem medida' : 'força ' + x.f}${d.pc && x.u ? ', ' + x.u + ' usos' : ''}`).join('\n') + (P.length ? '\n\nO que arrumar:\n' + P.map((p, i) => `${i + 1}. ${p.titulo}. ${p.texto}${p.fix.v != null ? ' (sugestão: ' + p.fix.rot.toLowerCase() + ')' : ''}`).join('\n') : '\n\nNada fora do lugar.');
  }
  async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado. É só colar na conversa.'); } catch (_) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('Copiado. É só colar na conversa.'); } catch (er) { toast('Não deu para copiar.'); } a.remove(); } }

  function pintar(host, focar) {
    estilo(); const d = dados(), pcs = (S.personagens || []).filter(pc => FH().lista(pc).some(h => h.tipo === 'Ativo' || h.tipo === 'Reativo') && (mestra() || !M() || M().podeEditar(pc)));
    const abas = [['x', 'O que arrumar'], ['t', '5 turnos'], ['s', 'Depois da sessão']];
    host.innerHTML = `<div class="bal"><div class="bal-topo"><label>De quem<select data-balvo>${mestra() ? `<option value="bib"${!d.pc ? ' selected' : ''}>As da Oficina</option>` : ''}${pcs.map(pc => `<option value="p:${e(pc.id)}"${d.pc === pc ? ' selected' : ''}>${e(pc.nome || 'Sem nome')}</option>`).join('')}</select></label>
        <label>Classe ou raça<select data-bvin>${d.vins.map(v => `<option${v === st.vin ? ' selected' : ''}>${e(v)}</option>`).join('')}</select></label><button type="button" data-brel style="min-height:42px">Copiar o resumo</button></div>
      ${!d.L.length ? '<p class="bal-dito">Nenhuma habilidade ativa aqui.</p>' : `<div class="bal-abas" role="tablist">${abas.map(([k, n]) => `<button type="button" role="tab" data-baba="${k}" aria-selected="${st.aba === k}">${n}</button>`).join('')}</div>${st.aba === 'x' ? telaX(d) : st.aba === 't' ? telaT(d) : telaS(d)}`}</div>`;
    const q = s => host.querySelector(s), qa = s => [...host.querySelectorAll(s)], de = f => { const r = () => pintar(host, f); return r; };
    q('[data-balvo]').onchange = ev => { st.alvo = ev.target.value; st.vin = ''; st.i = 0; st.sel = ''; st.E = null; st.hist = null; st.histErro = ''; st.dia = 0; pintar(host, '[data-balvo]'); };
    q('[data-bvin]').onchange = ev => { st.vin = ev.target.value; st.i = 0; st.sel = ''; pintar(host, '[data-bvin]'); };
    q('[data-brel]').onclick = () => copiar(relatorio(d));
    qa('[data-baba]').forEach(b => b.onclick = () => { st.aba = b.dataset.baba; pintar(host, `[data-baba="${st.aba}"]`); });
    qa('[data-bsel]').forEach(b => b.onclick = () => { st.sel = st.sel === b.dataset.bsel ? '' : b.dataset.bsel; pintar(host, `[data-bsel="${CSS.escape(b.dataset.bsel)}"]`); });
    const ok = deixei(), P = d.todos.filter(p => !ok.has(chave(d, p))), p = P[st.i];
    const px = q('[data-bprox]'); if (px) px.onclick = () => { st.i++; pintar(host, '[data-bprox]'); };
    const bk = q('[data-bok]'); if (bk) bk.onclick = () => { por({ ok: [...ok, chave(d, p)].slice(-300) }); pintar(host, '[data-bok]'); };
    const bv = q('[data-bvolta]'); if (bv) bv.onclick = () => { const pre = (d.pc ? d.pc.id : 'bib') + '|'; por({ ok: [...ok].filter(x => !x.startsWith(pre)) }); st.i = 0; pintar(host); };
    const cp = q('[data-bcopia]'); if (cp) cp.onclick = () => copiar(`${d.nome} · ${p.titulo}\n${p.texto}${p.fix.v != null ? '\nSugestão: ' + p.fix.rot + '.' : ''}`);
    qa('[data-bfix]').forEach(b => b.onclick = () => {
      const h = d.l.find(x => x.id === p.id); if (!h) return;
      if (p.fix.t === 'abrir') { FH().abrirEm(d.pc, h.id, p.fix.passo || 'inva', () => pintar(host)); return; }
      const c = B().consertar(h, p.fix.t === 'ut' ? { t: 'ut', v: +b.dataset.bfix } : p.fix); if (!c) { toast('Não deu para arrumar sozinho. Abra a habilidade.'); return; }
      FH().trocar(d.pc, c, `${curto(h.nome)}: ${p.fix.t === 'ut' ? 'utilidade marcada' : p.fix.rot.replace(/^Usar /, 'agora custa ').replace(/^Dar os /, 'o grau agora dá ')}.`, () => pintar(host)); pintar(host, '[data-bfix]');
    });
    // os 5 turnos
    const muda = o => { st.E = Object.assign({}, d.E, o); };
    qa('[data-bst]').forEach(b => b.onclick = () => { const k = b.dataset.bst, n = +b.dataset.d, E = B().eco(d.E); if (k.startsWith('f:')) { const id = k.slice(2), f = Object.assign(B().fiosDe(d.L.filter(x => !x.falta && x.mana != null)), E.f); f[id] = Math.max(1, Math.min(12, f[id] + n)); muda({ f }); } else muda({ [k]: Math.max(k === 'fios' ? 1 : 0, E[k] + n) }); pintar(host, `[data-bst="${CSS.escape(k)}"][data-d="${b.dataset.d}"]`); });
    const bf = q('[data-bfios]'); if (bf) bf.onclick = () => { muda({ fios: d.E.fios ? 0 : 6 }); pintar(host, '[data-bfios]'); };
    qa('[data-bdia]').forEach(b => b.onclick = () => { st.dia = b.dataset.bdia; pintar(host, `[data-bdia="${b.dataset.bdia}"]`); });
    const bh = q('[data-bhist]'); if (bh) bh.onclick = async () => { bh.disabled = true; bh.textContent = 'Lendo a mesa…'; try { const l = await TC.ponte.registro.ler({ k: 'ficha', dias: 30 }); st.hist = B().sessoes(l, d.pc.nome); if (!st.hist.length) { st.hist = null; st.histErro = 'Nenhum uso nos últimos 30 dias.'; } } catch (er) { st.histErro = (er && er.message) || 'Não deu para ler a mesa agora.'; } if (host.isConnected) pintar(host); };
    if (focar) { const n = q(focar); if (n) n.focus({ preventScroll: true }); }
  }
  // na Oficina (uma aba) ou numa janela, a partir da ficha
  function mostrar(host, pc) { if (pc) st.alvo = 'p:' + pc.id; else if (!st.alvo) { const l = (S.personagens || []).filter(x => FH().lista(x).length); st.alvo = l.length && !mestra() ? 'p:' + l[0].id : 'bib'; } st.i = 0; pintar(host); }
  function janela(pc) { const x = X(); if (!x) return; const { m } = x.janela('Balança', '<div data-balhost></div>', 940); const b = m.querySelector('[data-jx]'); if (b) b.textContent = 'Fechar'; if (st.alvo !== 'p:' + pc.id) { st.vin = ''; st.sel = ''; st.E = null; st.hist = null; st.histErro = ''; } mostrar(m.querySelector('[data-balhost]'), pc); }
  return { mostrar, janela, _st: st, relatorio: () => relatorio(dados()) };
})();
