/* Tiny Cats · Veículos (lote 233): as naves e as carroças do grupo, com cara de jogo.
   Cada veículo: o desenho, as barras grossas (combustível e casco, ou suprimentos e estrutura), a velocidade, o gasto
   (ligado ou não), o grupo do Mapa-múndi que está a bordo, a planta de dentro (uma grade de quadradinhos, onde os
   bonecos dos personagens andam), os cômodos com anotações e o diário de bordo.
   Quem mestra o Mundo monta e mexe em tudo. Quem joga vê e move só o boneco do próprio personagem.
   Numa mesa: mundo:veic:<id> (o veículo; escondido = vis mestre) e mundo:veicpos:<conta> (os bonecos de quem joga).
   Sem mesa: neste navegador (tc:veiculos). As contas são de TC.veiculos (tc/veiculos.js). */
(() => {
  'use strict';
  const V = window.TC.veiculos;
  const $ = id => document.getElementById(id);
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DEBUG = /[?&]debug\b/.test(location.search);
  const PRE = 'mundo:veic:', PRE_POS = 'mundo:veicpos:', LOCAL = 'tc:veiculos';
  const TERRENOS = [['pl', 'Planície', 5], ['fl', 'Floresta', 10], ['co', 'Colina', 8], ['mo', 'Montanha', 15], ['pa', 'Pântano', 15], ['de', 'Deserto', 10], ['ne', 'Neve', 15]];
  let st = null, naMesa = false, mestre = true, eu = null, D = null, P = null;
  let sel = null, ferr = 'mover', bonecoSel = null, pintando = false, aba = 'planta';
  const sujos = new Map();            // id → veículo por gravar (as mudanças viram uma gravação só, um pouco depois)
  let tGravar = 0;

  /* ---------------- os dados ---------------- */
  function lerLocal() { try { return (JSON.parse(localStorage.getItem(LOCAL) || '[]') || []).map(V.norm).filter(Boolean); } catch (_) { return []; } }
  function veiculos() {
    let l;
    if (naMesa) l = D.todas().filter(x => x && !x.apagado && typeof x.id === 'string' && x.id.startsWith(PRE) && x.dados).map(x => V.norm(Object.assign({}, x.dados, { id: x.id.slice(PRE.length) }))).filter(Boolean);
    else l = lerLocal();
    for (const [id, v] of sujos) { const i = l.findIndex(x => x.id === id); if (i >= 0) l[i] = v; else l.push(v); }
    return l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  const pegar = id => veiculos().find(v => v.id === id) || null;
  function gravar(v, ja) {
    v = V.norm(v); if (!v) return;
    sujos.set(v.id, v);
    clearTimeout(tGravar);
    if (ja) gravarAgora(); else tGravar = setTimeout(gravarAgora, 700);
    pintar();
  }
  function gravarAgora() {
    tGravar = 0;
    if (!sujos.size) return;
    if (naMesa) { for (const v of sujos.values()) D.gravar(PRE + v.id, { dados: v, vis: v.oc ? 'mestre' : 'mesa' }, null, { cas: true }); }
    else { const l = lerLocal(); for (const v of sujos.values()) { const i = l.findIndex(x => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); } try { localStorage.setItem(LOCAL, JSON.stringify(l)); } catch (_) { /* sem espaço */ } }
    sujos.clear();
  }
  function apagar(id) {
    sujos.delete(id);
    if (naMesa) D.apagar(PRE + id);
    else try { localStorage.setItem(LOCAL, JSON.stringify(lerLocal().filter(v => v.id !== id))); } catch (_) { /* */ }
    if (sel === id) sel = null;
    pintar();
  }
  // os personagens: { id, nome, dono, cor }
  function pcs() {
    if (!P) return [];
    return P.todas().filter(l => l && !l.apagado && !(l.ficha && l.ficha.petDe)).map(l => ({ id: l.id, nome: l.nome || (l.ficha && l.ficha.nome) || 'Sem nome', dono: l.dono_id || null, cor: (l.ficha && /^#[0-9a-f]{6}$/i.test(l.ficha.cor || '') ? l.ficha.cor : null) }));
  }
  const pcDe = id => pcs().find(p => p.id === id) || null;
  const meu = id => { const p = pcDe(id); return !!p && !!eu && p.dono === eu; };
  const podeMover = id => mestre || meu(id);
  // as posições que quem joga gravou (os documentos deles)
  function docsJog() {
    if (!naMesa) return [];
    return D.todas().filter(l => l && !l.apagado && typeof l.id === 'string' && l.id.startsWith(PRE_POS) && l.dados).map(l => ({ conta: l.id.slice(PRE_POS.length), pos: l.dados.pos }));
  }
  const posicoes = v => V.posicoes(v, docsJog(), id => { const p = pcDe(id); return p ? p.dono : null; });
  function moverBoneco(v, id, x, y) {
    if (!podeMover(id) || !V.anda(v, x, y)) return false;
    const agora = Date.now();
    if (mestre) { const n = V.norm(v); n.pos[id] = [x, y, agora]; gravar(n); return true; }
    // quem joga: no documento dele
    const l = D.pegar(PRE_POS + eu), pos = Object.assign({}, (l && l.dados && l.dados.pos) || {});
    pos[v.id] = Object.assign({}, pos[v.id] || {}, { [id]: [x, y, agora] });
    D.gravar(PRE_POS + eu, { dados: { pos }, vis: 'mesa', dono_id: eu });
    pintar(); return true;
  }
  // os grupos dos mapas da mesa (para "embarcar"): [{ mapa, mapaNome, g, nome }]
  function grupos() {
    if (!naMesa) return [];
    const out = [];
    for (const l of D.todas()) {
      if (!l || l.apagado || typeof l.id !== 'string' || !l.id.startsWith('mundo:mapa:') || !l.dados || !Array.isArray(l.dados.objs)) continue;
      const mapa = l.id.slice(11);
      for (const o of l.dados.objs) if (o && o.k === 'g' && typeof o.id === 'string') out.push({ mapa, mapaNome: String(l.dados.nome || 'Mapa'), g: o.id, nome: String(o.nome || o.sigla || 'Grupo') });
    }
    return out;
  }

  /* ---------------- o desenho ---------------- */
  // os sprites, em "pixels" (cada letra é uma cor: a = a cor do veículo, b = mais escura, w = janela, k = contorno, r = rodas, f = fogo)
  const SPRITES = {
    nave: ['.........kkkk.........', '.......kkwwwwkk........', '....kkkaawwaaakkk......', '..kkaaaaaaaaaaaaaakk...', 'kkaaaabbbbbbbbbbaaaakf.',
      'kbbbbbbbbbbbbbbbbbbbkff', '.kkkbbbbbbbbbbbbbkkk.f.', '....kkk.......kkk......'],
    carroca: ['....kkkkkkkkkk....', '...kccccccccccck..', '..kcccdcccdcccck..', '..kccccccccccccck.', '.kbbbbbbbbbbbbbbk.',
      '.kaaaaaaaaaaaaaak.', '.kkkkkkkkkkkkkkkk.', '..krrrk....krrrk..', '..krkrk....krkrk..', '...kkk......kkk...'],
  };
  function escurecer(c, f) { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return '#' + [r, g, b].map(x => Math.round(x * f).toString(16).padStart(2, '0')).join(''); }
  function sprite(v, px) {
    const s = SPRITES[v.tipo] || SPRITES.carroca, cor = { a: v.cor, b: escurecer(v.cor, 0.62), w: '#bfe9ff', k: '#0b0d14', r: '#5a4a3a', f: '#ff9b3d', c: '#efe3c4', d: '#cdbf9c' };
    const w = Math.max(...s.map(x => x.length)), h = s.length; let r = '';
    s.forEach((linha, y) => [...linha].forEach((c, x) => { if (cor[c]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${cor[c]}"/>`; }));
    return `<svg class="spr" viewBox="0 0 ${w} ${h}" width="${w * px}" height="${h * px}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  // a barra em blocos (20), com o número grande
  function barraHtml(v, b, grande) {
    const n = 20, cheios = Math.round(b.val / b.max * n), pouco = b.val <= b.max * 0.2;
    return `<div class="hud-barra${pouco ? ' pouco' : ''}${grande ? ' grande' : ''}" style="--c:${b.cor}" data-barra="${e(b.id)}">
      <div class="hud-rot"><span>${e(b.nome)}</span><b class="px">${fmt(b.val)}<small>/${fmt(b.max)}</small></b></div>
      <div class="blocos" role="img" aria-label="${e(b.nome + ': ' + fmt(b.val) + ' de ' + fmt(b.max))}">${Array.from({ length: n }, (_, i) => `<i class="${i < cheios ? 'on' : ''}"></i>`).join('')}</div>
      ${grande && mestre ? `<div class="hud-bt">${[-10, -1, 1, 10].map(d => `<button type="button" class="px-bt" data-mexe="${e(b.id)}" data-d="${d}">${d > 0 ? '+' + d : '−' + (-d)}</button>`).join('')}</div>` : ''}
    </div>`;
  }
  const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');
  function cartao(v) {
    return `<button type="button" class="cart${v.id === sel ? ' on' : ''}" data-sel="${e(v.id)}" style="--c:${v.cor}">
      <div class="cart-spr">${sprite(v, 4)}</div>
      <div class="cart-nome px">${e(v.nome)}</div>
      <div class="cart-tipo">${v.tipo === 'nave' ? 'NAVE' : 'CARROÇA'}${v.oc ? ' · escondida' : ''}</div>
      ${v.barras.slice(0, 2).map(b => barraHtml(v, b, false)).join('')}
    </button>`;
  }
  function lista() {
    const l = veiculos();
    $('lista').innerHTML = l.map(cartao).join('') || `<div class="vazio">${mestre ? 'Nenhum veículo ainda. Crie uma nave ou uma carroça.' : 'O grupo ainda não tem veículos.'}</div>`;
  }
  function painel() {
    const v = sel ? pegar(sel) : null, el = $('painel');
    if (!v) { el.innerHTML = `<div class="vazio grande">${veiculos().length ? 'Escolha um veículo.' : ''}</div>`; return; }
    const gr = v.grupo ? grupos().find(g => g.mapa === v.grupo.mapa && g.g === v.grupo.g) : null, gb = V.barra(v, v.gb);
    el.innerHTML = `
      <div class="hud" style="--c:${v.cor}">
        <div class="hud-topo">
          <div class="hud-spr">${sprite(v, 9)}</div>
          <div class="hud-tit"><div class="hud-tipo">${v.tipo === 'nave' ? 'NAVE' : 'CARROÇA'}</div><h2 class="px">${e(v.nome)}</h2>
            <div class="chips">
              <span class="chip px" title="Cubos por tempo de marcha no Mapa-múndi (a pé: 3)">VEL ${fmt(v.vel)}</span>
              ${gb ? `<span class="chip px ${v.gasta ? 'on' : 'off'}" title="${v.gasta ? 'Cada dia de viagem gasta ' + fmt(v.gd) + ' de ' + gb.nome : 'A viagem não gasta nada (o Bruno liga quando quiser)'}">${v.gasta ? 'GASTO ON · −' + fmt(v.gd) + '/dia' : 'GASTO OFF'}</span>` : ''}
              <span class="chip">${gr ? '🧭 ' + e(gr.nome) + ' a bordo (' + e(gr.mapaNome) + ')' : v.grupo ? '🧭 grupo do mapa' : 'Ninguém do mapa a bordo'}</span>
            </div></div>
          ${mestre ? `<div class="hud-acoes"><button type="button" class="px-bt" data-gasto>${v.gasta ? 'Desligar gasto' : 'Ligar gasto'}</button><button type="button" class="px-bt" data-cfg>Ajustes</button></div>` : ''}
        </div>
        <div class="hud-barras">${v.barras.map(b => barraHtml(v, b, true)).join('')}</div>
      </div>
      <div class="abas" role="tablist">${[['planta', 'Planta'], ['comodos', 'Cômodos'], ['diario', 'Diário de bordo']].map(([k, n]) => `<button type="button" role="tab" class="aba${aba === k ? ' on' : ''}" data-aba="${k}" aria-selected="${aba === k}">${n}</button>`).join('')}</div>
      <div class="aba-corpo">${aba === 'planta' ? planta(v) : aba === 'comodos' ? comodos(v) : diario(v)}</div>`;
    ligarPainel(v);
  }
  function planta(v) {
    const pos = posicoes(v), cel = Math.max(18, Math.min(38, Math.floor(Math.min(760 / v.w, 420 / v.h))));
    const ferramentas = mestre ? `<div class="ferr">${[['mover', 'Mover'], ...V.CELS.map(c => [c[0], c[1]]), ['vazio', 'Apagar']].map(([k, n]) =>
      `<button type="button" class="px-bt${ferr === k ? ' on' : ''}" data-ferr="${k}"${V.COR_CEL[k] ? ` style="--t:${V.COR_CEL[k]}"` : ''}>${V.COR_CEL[k] ? '<i class="amostra"></i>' : ''}${n}</button>`).join('')}
      <span class="sep"></span><button type="button" class="px-bt" data-tam="w-">◀</button><span class="px tam">${v.w}×${v.h}</span><button type="button" class="px-bt" data-tam="w+">▶</button><button type="button" class="px-bt" data-tam="h-">▲</button><button type="button" class="px-bt" data-tam="h+">▼</button></div>` : '';
    let grade = '';
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const t = v.cel[x + ',' + y]; grade += `<div class="cel ${t || 'vz'}" data-x="${x}" data-y="${y}"></div>`; }
    const rot = v.comodos.map(c => `<div class="rot-com" style="left:${c.x * cel}px;top:${c.y * cel}px">${e(c.nome)}</div>`).join('');
    const bon = v.trip.map(id => {
      const p = pcDe(id), q = pos[id], nome = p ? p.nome : 'Alguém';
      return `<button type="button" class="bon${bonecoSel === id ? ' sel' : ''}${podeMover(id) ? '' : ' fixo'}" data-bon="${e(id)}" style="left:${q[0] * cel}px;top:${q[1] * cel}px;width:${cel}px;height:${cel}px;--b:${(p && p.cor) || corDe(id)}" title="${e(nome)}${podeMover(id) ? ' — clique e depois clique onde ele vai' : ''}">${e(nome.slice(0, 2).toUpperCase())}</button>`;
    }).join('');
    const trip = v.trip.map(id => { const p = pcDe(id); return `<span class="trip-p" style="--b:${(p && p.cor) || corDe(id)}"><i></i>${e(p ? p.nome : 'Alguém')}${mestre ? `<button type="button" class="x" data-tiratrip="${e(id)}" aria-label="Tirar do veículo">×</button>` : ''}</span>`; }).join('');
    const fora = pcs().filter(p => !v.trip.includes(p.id));
    return `${ferramentas}
      <div class="planta-caixa"><div class="planta" style="--cel:${cel}px;grid-template-columns:repeat(${v.w}, ${cel}px);width:${v.w * cel}px" data-planta>${grade}${rot}${bon}</div></div>
      <p class="dica">${mestre ? (ferr === 'mover' ? 'Clique num boneco e depois onde ele vai. Para desenhar, escolha Piso, Parede, Porta… e clique ou arraste na grade.' : 'Clique ou arraste para pintar. “Mover” volta a mexer os bonecos.') : 'Clique no seu boneco e depois onde ele vai.'}</p>
      <div class="trip"><span class="eyebrow">A bordo</span>${trip || '<span class="dica">Ninguém.</span>'}
        ${mestre && fora.length ? `<select data-addtrip aria-label="Pôr alguém a bordo"><option value="">+ Pôr a bordo…</option>${fora.map(p => `<option value="${e(p.id)}">${e(p.nome)}</option>`).join('')}</select>` : ''}</div>`;
  }
  const corDe = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 70% 60%)`; };
  function comodos(v) {
    return `<div class="coms">${v.comodos.map(c => `<div class="com" data-com="${e(c.id)}">
        ${mestre ? `<input class="px-in" data-comnome value="${e(c.nome)}" maxlength="40" aria-label="Nome do cômodo">` : `<b class="px">${e(c.nome)}</b>`}
        ${mestre ? `<textarea data-comnota rows="2" maxlength="400" placeholder="Anotações deste cômodo">${e(c.nota)}</textarea><button type="button" class="px-bt danger" data-comx>Tirar</button>` : (c.nota ? `<p>${e(c.nota)}</p>` : '')}
      </div>`).join('') || '<div class="dica">Nenhum cômodo.</div>'}</div>
      ${mestre ? '<button type="button" class="px-bt" data-comnovo>+ Cômodo</button> <span class="dica">O nome do cômodo aparece na planta, no quadradinho de cima à esquerda dele (mude em Ajustes → posição).</span>' : ''}`;
  }
  function diario(v) {
    const fmtD = t => { try { return new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
    return `${mestre ? '<div class="dia-novo"><textarea data-dianovo rows="2" maxlength="600" placeholder="O que aconteceu a bordo? (ex.: o motor engasgou na tempestade)"></textarea><button type="button" class="px-bt" data-diaok>Anotar</button></div>' : ''}
      <ul class="dia">${v.dia.slice().reverse().map((d, i) => `<li><span class="px quando">${e(fmtD(d.t))}</span> ${e(d.txt)}${mestre ? ` <button type="button" class="x" data-diax="${v.dia.length - 1 - i}" aria-label="Tirar">×</button>` : ''}</li>`).join('') || '<li class="dica">Nada anotado.</li>'}</ul>`;
  }

  /* ---------------- os toques ---------------- */
  function ligarPainel(v) {
    const el = $('painel'), q = s => el.querySelector(s), qa = s => [...el.querySelectorAll(s)];
    qa('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; painel(); });
    qa('[data-mexe]').forEach(b => b.onclick = () => gravar(V.mexerBarra(pegar(v.id), b.dataset.mexe, +b.dataset.d)));
    const gs = q('[data-gasto]'); if (gs) gs.onclick = () => { const n = pegar(v.id); n.gasta = !n.gasta; gravar(n, true); toast(n.gasta ? 'Gasto ligado: cada dia de viagem gasta ' + fmt(n.gd) + '.' : 'Gasto desligado: a viagem não gasta nada.'); };
    const cf = q('[data-cfg]'); if (cf) cf.onclick = () => ajustes(v.id);
    // a planta
    qa('[data-ferr]').forEach(b => b.onclick = () => { ferr = b.dataset.ferr; bonecoSel = null; painel(); });
    qa('[data-tam]').forEach(b => b.onclick = () => {
      const n = pegar(v.id), k = b.dataset.tam;
      if (k === 'w+') n.w++; if (k === 'w-') n.w--; if (k === 'h+') n.h++; if (k === 'h-') n.h--;
      gravar(n);
    });
    const pl = q('[data-planta]');
    if (pl) {
      const celDe = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest ? t.closest('.cel') : null; };
      pl.onpointerdown = ev => {
        const bon = ev.target.closest('[data-bon]');
        if (bon && ferr === 'mover') { if (podeMover(bon.dataset.bon)) { bonecoSel = bon.dataset.bon; pl.querySelectorAll('.bon').forEach(b => b.classList.toggle('sel', b === bon)); } return; }
        const c = ev.target.closest('.cel'); if (!c) return;
        if (ferr !== 'mover' && mestre) { pintando = true; pintar1(v.id, c); try { pl.setPointerCapture(ev.pointerId); } catch (_) { /* */ } ev.preventDefault(); }
      };
      pl.onpointermove = ev => { if (pintando) { const c = celDe(ev); if (c) pintar1(v.id, c); } };
      pl.onpointerup = ev => {
        if (pintando) { pintando = false; gravar(pegar(v.id)); return; }
        if (ferr !== 'mover' || !bonecoSel) return;
        const c = celDe(ev); if (!c) return;
        const x = +c.dataset.x, y = +c.dataset.y, quem = bonecoSel;
        if (ev.target.closest('[data-bon]') && ev.target.closest('[data-bon]').dataset.bon === quem) return;      // (só escolheu)
        if (!V.anda(pegar(v.id), x, y)) { toast('Ali não dá para ficar (parede, janela ou motor).'); return; }
        bonecoSel = null; moverBoneco(pegar(v.id), quem, x, y);
      };
    }
    const at = q('[data-addtrip]'); if (at) at.onchange = () => { if (!at.value) return; const n = pegar(v.id); n.trip.push(at.value); gravar(n, true); };
    qa('[data-tiratrip]').forEach(b => b.onclick = () => { const n = pegar(v.id); n.trip = n.trip.filter(x => x !== b.dataset.tiratrip); delete n.pos[b.dataset.tiratrip]; gravar(n, true); });
    // os cômodos
    qa('[data-com]').forEach(box => {
      const id = box.dataset.com, nm = box.querySelector('[data-comnome]'), nt = box.querySelector('[data-comnota]'), x = box.querySelector('[data-comx]');
      const muda = f => { const n = pegar(v.id), c = n.comodos.find(y => y.id === id); if (c) { f(c); sujos.set(n.id, V.norm(n)); clearTimeout(tGravar); tGravar = setTimeout(() => { gravarAgora(); }, 900); } };
      if (nm) nm.oninput = () => muda(c => { c.nome = nm.value; });
      if (nt) nt.oninput = () => muda(c => { c.nota = nt.value; });
      if (x) x.onclick = () => { const n = pegar(v.id); n.comodos = n.comodos.filter(c => c.id !== id); gravar(n, true); };
    });
    const cn = q('[data-comnovo]'); if (cn) cn.onclick = () => { const n = pegar(v.id), p = V.livre(n, []); n.comodos.push({ id: 'cm' + Math.random().toString(36).slice(2, 8), nome: 'Cômodo', x: p[0], y: p[1], nota: '' }); gravar(n, true); };
    // o diário
    const dk = q('[data-diaok]'); if (dk) dk.onclick = () => { const t = q('[data-dianovo]').value.trim(); if (!t) return; const n = pegar(v.id); n.dia.push({ t: Date.now(), txt: t, q: 'mestre' }); if (n.dia.length > V.LIM.dia) n.dia.shift(); gravar(n, true); };
    qa('[data-diax]').forEach(b => b.onclick = () => { const n = pegar(v.id); n.dia.splice(+b.dataset.diax, 1); gravar(n, true); });
  }
  function pintar1(id, c) {
    const v = sujos.get(id) || pegar(id), k = c.dataset.x + ',' + c.dataset.y;
    if (ferr === 'vazio') delete v.cel[k]; else v.cel[k] = ferr;
    sujos.set(id, v);
    c.className = 'cel ' + (ferr === 'vazio' ? 'vz' : ferr);
  }

  /* os ajustes: o nome, o tipo, a cor, a velocidade, os terrenos, o gasto, o grupo a bordo, as barras, a posição dos
     cômodos, esconder, apagar */
  function ajustes(id) {
    const v = pegar(id); if (!v) return;
    const dlg = $('dlg'), gs = grupos();
    dlg.innerHTML = `<form method="dialog" class="ajustes">
      <h3 class="px">Ajustes · ${e(v.nome)}</h3>
      <div class="lin"><label>Nome<input data-a="nome" value="${e(v.nome)}" maxlength="60"></label><label>Cor<input type="color" data-a="cor" value="${e(v.cor)}"></label></div>
      <div class="lin"><label>Velocidade (cubos por tempo; a pé: 3)<input type="number" step="0.5" min="0.5" max="100" data-a="vel" value="${v.vel}"></label>
        <label>Gasta de<select data-a="gb">${v.barras.map(b => `<option value="${e(b.id)}"${b.id === v.gb ? ' selected' : ''}>${e(b.nome)}</option>`).join('')}</select></label>
        <label>Quanto por dia de viagem<input type="number" step="0.5" min="0" data-a="gd" value="${v.gd}"></label></div>
      <fieldset><legend>Terrenos (quanto custa cada hexágono para este veículo; em branco = o normal do mapa)</legend>
        <div class="ters">${TERRENOS.map(([k, n, c]) => `<label>${n} <small>(normal ${c})</small><input type="number" min="0" step="1" data-ter="${k}" value="${v.ter[k] != null ? v.ter[k] : ''}" placeholder="${c}"></label>`).join('')}</div></fieldset>
      <label>Grupo do Mapa-múndi a bordo<select data-a="grupo"><option value="">Ninguém</option>${gs.map(g => `<option value="${e(g.mapa + '|' + g.g)}"${v.grupo && v.grupo.mapa === g.mapa && v.grupo.g === g.g ? ' selected' : ''}>${e(g.nome)} (${e(g.mapaNome)})</option>`).join('')}</select></label>
      ${!naMesa ? '<p class="dica">Fora de uma mesa, não há grupos do mapa para embarcar.</p>' : ''}
      <fieldset><legend>Barras</legend>${v.barras.map(b => `<div class="lin barra-ed" data-b="${e(b.id)}"><label>Nome<input data-bn value="${e(b.nome)}" maxlength="30"></label><label>Máximo<input type="number" min="1" data-bm value="${b.max}"></label><label>Cor<input type="color" data-bc value="${e(b.cor)}"></label><button type="button" class="px-bt danger" data-bx>Tirar</button></div>`).join('')}
        <button type="button" class="px-bt" data-bmais>+ Barra</button></fieldset>
      ${v.comodos.length ? `<fieldset><legend>Onde fica o nome de cada cômodo na planta</legend>${v.comodos.map(c => `<div class="lin" data-cp="${e(c.id)}"><span>${e(c.nome)}</span><label>Coluna<input type="number" min="1" max="${v.w}" data-cx value="${c.x + 1}"></label><label>Linha<input type="number" min="1" max="${v.h}" data-cy value="${c.y + 1}"></label></div>`).join('')}</fieldset>` : ''}
      <label class="chk"><input type="checkbox" data-a="oc"${v.oc ? ' checked' : ''}> Esconder dos jogadores</label>
      <div class="pe"><button type="button" class="px-bt danger" data-apagar>Apagar o veículo</button><span class="esp"></span><button value="cancel" class="px-bt">Cancelar</button><button type="button" class="px-bt pri" data-ok>Salvar</button></div>
    </form>`;
    const q = s => dlg.querySelector(s), qa = s => [...dlg.querySelectorAll(s)];
    q('[data-bmais]').onclick = () => {
      const n = V.norm(pegar(id)); n.barras.push({ id: 'b' + Math.random().toString(36).slice(2, 7), nome: 'Nova barra', val: 10, max: 10, cor: '#9b7be0' });
      gravar(n, true); dlg.close(); ajustes(id);
    };
    qa('[data-bx]').forEach(b => b.onclick = () => b.closest('.barra-ed').remove());
    q('[data-apagar]').onclick = () => {
      const b = q('[data-apagar]');
      if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Clique de novo: apaga para sempre'; return; }
      dlg.close(); apagar(id); toast('“' + v.nome + '” foi apagado.');
    };
    q('[data-ok]').onclick = () => {
      const n = V.norm(pegar(id)), a = k => q('[data-a="' + k + '"]');
      n.nome = a('nome').value; n.cor = a('cor').value; n.vel = +a('vel').value; n.gb = a('gb') ? a('gb').value : n.gb; n.gd = +a('gd').value; n.oc = a('oc').checked;
      n.ter = {}; qa('[data-ter]').forEach(i => { if (i.value !== '') n.ter[i.dataset.ter] = +i.value; });
      const g = a('grupo').value; if (g) { const [mapa, gid] = g.split('|'); n.grupo = { mapa, g: gid }; } else delete n.grupo;
      const fica = new Set(qa('.barra-ed').map(r => r.dataset.b));
      n.barras = n.barras.filter(b => fica.has(b.id)).map(b => { const r = q('.barra-ed[data-b="' + CSS.escape(b.id) + '"]'); return Object.assign({}, b, { nome: r.querySelector('[data-bn]').value, max: +r.querySelector('[data-bm]').value, cor: r.querySelector('[data-bc]').value }); });
      qa('[data-cp]').forEach(r => { const c = n.comodos.find(x => x.id === r.dataset.cp); if (c) { c.x = (+r.querySelector('[data-cx]').value || 1) - 1; c.y = (+r.querySelector('[data-cy]').value || 1) - 1; } });
      dlg.close(); gravar(n, true); toast('Ajustes salvos.');
    };
    dlg.showModal();
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 4200); }

  function pintar() {
    if (sel && !pegar(sel)) sel = null;
    if (!sel) { const l = veiculos(); if (l.length) sel = l[0].id; }
    $('acoes').hidden = !mestre;
    lista();
    if (!$('dlg').open) painel();
  }
  $('lista').addEventListener('click', ev => { const b = ev.target.closest('[data-sel]'); if (b) { sel = b.dataset.sel; bonecoSel = null; pintar(); } });
  $('btNave').onclick = () => { const v = V.novo('nave'); sel = v.id; gravar(v, true); ajustes(v.id); };
  $('btCarroca').onclick = () => { const v = V.novo('carroca'); sel = v.id; gravar(v, true); ajustes(v.id); };

  async function partida() {
    const TCx = window.TC;
    if (TCx.ponte) {
      st = await TCx.ponte.pronta;
      if (TCx.ponte.naCasca) document.documentElement.classList.add('na-casca');
      if (TCx.dados && TCx.dados.disponivel()) {
        naMesa = true; eu = st.eu || null;
        mestre = TCx.ponte.mestra ? !!TCx.ponte.mestra('mundo') : st.papel === 'mestre';
        D = TCx.dados.col('documentos'); P = TCx.dados.col('personagens');
        await Promise.all([D.pronta, P.pronta]);
        let t = 0;
        const depois = () => { clearTimeout(t); t = setTimeout(() => { if (!pintando && !document.activeElement.closest('[data-com], .dia-novo')) pintar(); }, 120); };
        D.aoMudar(l => { if (l && typeof l.id === 'string' && (l.id.startsWith(PRE) || l.id.startsWith(PRE_POS) || l.id.startsWith('mundo:mapa:'))) depois(); });
        P.aoMudar(depois);
      }
      TCx.ponte.aoMudar(e2 => { st = e2; if (naMesa) mestre = TCx.ponte.mestra ? !!TCx.ponte.mestra('mundo') : st.papel === 'mestre'; pintar(); });
      if (TCx.ponte.aoFechar) TCx.ponte.aoFechar(gravarAgora);
    }
    if (!naMesa && /[?&]jogador\b/.test(location.search)) mestre = false;
    window.addEventListener('pagehide', gravarAgora);
    pintar();
  }
  if (DEBUG) window.__veic = { V, veiculos, pegar, gravar, gravarAgora, moverBoneco, posicoes, get mestre() { return mestre; } };
  partida().catch(err => { console.error(err); $('painel').innerHTML = '<div class="vazio">Não deu para abrir os veículos.</div>'; });
})();
