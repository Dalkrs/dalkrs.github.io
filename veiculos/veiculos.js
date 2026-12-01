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
  // (lote 234) a planta: o andar à vista, o quadradinho, o objeto e o cômodo escolhidos, o zoom e o desfazer
  let andarSel = null, tile = 'piso', objSel = 'cama', comodoSel = null, zoom = 1, arrasto = null;
  const hist = new Map();             // id do veículo → { antes: [fotos], depois: [fotos] }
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
    return P.todas().filter(l => l && !l.apagado && !(l.ficha && l.ficha.petDe)).map(l => ({ id: l.id, nome: l.nome || (l.ficha && l.ficha.nome) || 'Sem nome', dono: l.dono_id || null,
      cor: (l.ficha && /^#[0-9a-f]{6}$/i.test(l.ficha.cor || '') ? l.ficha.cor : null), img: (l.ficha && typeof l.ficha.img === 'string' && /^https:\/\//.test(l.ficha.img) ? l.ficha.img : null), l }));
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
  function moverBoneco(v, id, x, y, andar) {
    const an = V.andarDe(v, andar || andarSel);
    if (!an || !podeMover(id) || !V.anda(v, x, y, an.id)) return false;
    const agora = Date.now();
    if (mestre) { const n = V.norm(v); n.pos[id] = [x, y, agora, an.id]; gravar(n); return true; }
    // quem joga: no documento dele
    const l = D.pegar(PRE_POS + eu), pos = Object.assign({}, (l && l.dados && l.dados.pos) || {});
    pos[v.id] = Object.assign({}, pos[v.id] || {}, { [id]: [x, y, agora, an.id] });
    D.gravar(PRE_POS + eu, { dados: Object.assign({}, (l && l.dados) || {}, { pos }), vis: 'mesa', dono_id: eu });   // (lote 236: o pedido de rota do Mapa-múndi fica)
    pintar(); return true;
  }
  // (lote 234) a Vida de um personagem (como no Acampamento): { atual, max } ou null
  const R = () => window.TC && TC.rules;
  function vidaDe(p) {
    if (!p || !p.l || !R()) return null;
    try {
      const d = naMesa ? D.pegar('fichas:cfg') : null, cfg = (d && d.dados && d.dados.v) || R().cfgPadrao();
      const b = naMesa ? (D.pegar('arvore:biblioteca') || D.pegar('arvore:pacote')) : null, bib = b && b.dados && Array.isArray(b.dados.arvores) ? b.dados : null;
      const pc = Object.assign({}, p.l.ficha || {}, { id: p.id, nome: p.nome });
      const rs = R().resumo(pc, cfg, { arvore: R().bonusDaArvore(p.l.skills, bib) }, p.l.estado || {});
      const hp = rs.recursos.find(r => /^(hp|vida)$/i.test(r.id) || /^(hp|vida)$/i.test(String(r.nome || '').trim()));
      return hp && hp.max > 0 ? { atual: Math.round(hp.atual), max: Math.round(hp.max) } : null;
    } catch (_) { return null; }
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
  /* ---------------- (lote 234) a planta ---------------- */
  const FERR = [['mover', 'Mover', 'Arrastar os bonecos'], ['pincel', 'Pincel', 'Pintar quadradinho por quadradinho'], ['sala', 'Sala', 'Arrastar um retângulo: parede em volta e piso dentro'],
    ['balde', 'Balde', 'Pintar a área inteira de uma vez'], ['objeto', 'Objeto', 'Pôr cama, mesa, baú…'], ['comodo', 'Cômodo', 'Pintar a área de um cômodo'], ['apagar', 'Apagar', 'Tirar quadradinho, objeto e cômodo']];
  const COR_OBJ = V.COR_OBJ;
  function spriteObj(id) {
    const o = V.OBJS.find(x => x[0] === id); if (!o) return '';
    let r = ''; o[2].forEach((ln, y) => [...ln].forEach((c, x) => { if (COR_OBJ[c]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${COR_OBJ[c]}"/>`; }));
    return `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  const andarAtual = v => { const a = V.andarDe(v, andarSel); andarSel = a ? a.id : null; return a; };
  function tamCel(v, an) {
    const caixa = document.querySelector('.aba-corpo'), largura = Math.max(300, (caixa ? caixa.clientWidth : 900) - 90);
    return Math.max(12, Math.min(64, Math.floor(Math.min(largura / an.w, 46) * zoom)));
  }
  function planta(v) {
    const an = andarAtual(v), pos = posicoes(v), cel = tamCel(v, an), h0 = hist.get(v.id) || { antes: [], depois: [] };
    const paleta = ferr === 'pincel' || ferr === 'balde' ? `<div class="paleta">${V.CELS.map(c => `<button type="button" class="px-bt${tile === c[0] ? ' on' : ''}" data-tile="${c[0]}" style="--t:${c[2]}"><i class="amostra"></i>${c[1]}</button>`).join('')}</div>`
      : ferr === 'objeto' ? `<div class="paleta">${V.OBJS.map(o => `<button type="button" class="px-bt obj-bt${objSel === o[0] ? ' on' : ''}" data-objsel="${o[0]}" title="${e(o[1])}">${spriteObj(o[0])}<span>${e(o[1])}</span></button>`).join('')}</div>`
      : ferr === 'comodo' ? `<div class="paleta">${v.comodos.map(c => `<button type="button" class="px-bt${comodoSel === c.id ? ' on' : ''}" data-comsel="${e(c.id)}" style="--t:${c.cor}"><i class="amostra"></i>${e(c.nome)}</button>`).join('')}<button type="button" class="px-bt" data-comnovo>+ Cômodo</button><span class="dica">Escolha o cômodo e clique dentro da sala: a área até as paredes fica dele. Clique de novo para tirar.</span></div>`
      : ferr === 'sala' ? '<div class="paleta"><span class="dica">Arraste na grade de um canto ao outro da sala. Depois, ponha portas com o Pincel.</span></div>'
      : ferr === 'apagar' ? '<div class="paleta"><span class="dica">Clique ou arraste: tira o objeto; clicando de novo, o quadradinho.</span></div>' : '';
    const barra = mestre ? `<div class="ferr">${FERR.map(([k, n, t]) => `<button type="button" class="px-bt${ferr === k ? ' on' : ''}" data-ferr="${k}" title="${e(t)}">${n}</button>`).join('')}
        <span class="esp"></span><button type="button" class="px-bt" data-desfaz title="Desfazer (Ctrl+Z)"${h0.antes.length ? '' : ' disabled'}>↶</button><button type="button" class="px-bt" data-refaz title="Refazer (Ctrl+Y)"${h0.depois.length ? '' : ' disabled'}>↷</button>
        <button type="button" class="px-bt" data-zoom="-1" title="Menos zoom">−</button><span class="tam">${Math.round(zoom * 100)}%</span><button type="button" class="px-bt" data-zoom="1" title="Mais zoom">+</button></div>${paleta}`
      : `<div class="ferr"><span class="dica">Arraste o seu boneco até onde ele vai.</span><span class="esp"></span><button type="button" class="px-bt" data-zoom="-1">−</button><span class="tam">${Math.round(zoom * 100)}%</span><button type="button" class="px-bt" data-zoom="1">+</button></div>`;
    const andares = `<div class="andares">${v.andares.map(a => `<button type="button" class="andar${a.id === an.id ? ' on' : ''}" data-andar="${e(a.id)}">${e(a.nome)}</button>`).join('')}
      ${mestre ? `<button type="button" class="andar novo" data-andarnovo title="Um andar novo, do mesmo tamanho">+ Andar</button><span class="esp"></span>
        <input class="andar-nome" data-andarnome value="${e(an.nome)}" maxlength="30" aria-label="Nome deste andar">
        ${v.andares.length > 1 ? '<button type="button" class="px-bt danger" data-andarx>Tirar andar</button>' : ''}
        <select data-modelo aria-label="Começar de uma planta pronta"><option value="">Planta pronta…</option>${V.MODELOS.map(m => `<option value="${m[0]}">${e(m[1])}</option>`).join('')}</select>` : ''}</div>`;
    let grade = '';
    for (let y = 0; y < an.h; y++) for (let x = 0; x < an.w; x++) {
      const k = x + ',' + y, t = an.cel[k], o = an.obj[k], ar = an.area[k], c = ar ? v.comodos.find(z => z.id === ar) : null;
      grade += `<div class="cel ${t || 'vz'}" data-x="${x}" data-y="${y}"${c ? ` style="--area:${c.cor}"` : ''}>${o ? spriteObj(o) : ''}</div>`;
    }
    // o nome de cada cômodo, no meio da área dele
    const rot = v.comodos.map(c => {
      const cs = Object.keys(an.area).filter(k => an.area[k] === c.id).map(k => k.split(',').map(Number));
      if (!cs.length) return '';
      const mx = cs.reduce((s2, p) => s2 + p[0], 0) / cs.length, my = cs.reduce((s2, p) => s2 + p[1], 0) / cs.length;
      return `<div class="rot-com" style="left:${(mx + 0.5) * cel}px;top:${(my + 0.5) * cel}px;--t:${c.cor}">${e(c.nome)}</div>`;
    }).join('');
    const bon = v.trip.filter(id => pos[id] && pos[id][3] === an.id).map(id => {
      const p = pcDe(id), q = pos[id], nome = p ? p.nome : 'Alguém', vd = vidaDe(p), f = vd ? vd.atual / vd.max : null;
      const dot = f == null ? '' : `<i class="vd ${f > 0.6 ? 'bem' : f > 0.3 ? 'meio' : 'mal'}"></i>`;
      const tip = nome + (vd ? ' · Vida ' + vd.atual + '/' + vd.max : '');
      return `<button type="button" class="bon${bonecoSel === id ? ' sel' : ''}${podeMover(id) ? '' : ' fixo'}" data-bon="${e(id)}" data-tip="${e(tip)}" aria-label="${e(tip)}"
        style="left:${q[0] * cel}px;top:${q[1] * cel}px;width:${cel}px;height:${cel}px;--b:${(p && p.cor) || corDe(id)}">${p && p.img ? `<img src="${e(p.img)}" alt="" draggable="false" data-ini="${e(nome.slice(0, 2).toUpperCase())}">` : `<span>${e(nome.slice(0, 2).toUpperCase())}</span>`}${dot}</button>`;
    }).join('');
    const borda = (lado, rot2) => mestre ? `<div class="borda b-${lado}"><button type="button" data-tam="${lado}+" title="Mais uma ${rot2}">+</button><button type="button" data-tam="${lado}-" title="Uma ${rot2} a menos">−</button></div>` : '';
    const trip = v.trip.map(id => { const p = pcDe(id), q = pos[id], a = q ? V.andarDe(v, q[3]) : null;
      return `<span class="trip-p" style="--b:${(p && p.cor) || corDe(id)}">${p && p.img ? `<img src="${e(p.img)}" alt="">` : '<i></i>'}${e(p ? p.nome : 'Alguém')}${v.andares.length > 1 && a ? ` <small>· ${e(a.nome)}</small>` : ''}${mestre ? `<button type="button" class="x" data-tiratrip="${e(id)}" aria-label="Tirar do veículo">×</button>` : ''}</span>`; }).join('');
    const fora = pcs().filter(p => !v.trip.includes(p.id));
    return `${barra}${andares}
      <div class="planta-caixa"><div class="planta-moldura">${borda('c', 'linha em cima')}${borda('e', 'coluna à esquerda')}
        <div class="planta" style="--cel:${cel}px;grid-template-columns:repeat(${an.w}, ${cel}px);width:${an.w * cel}px" data-planta>${grade}${rot}${bon}<div class="ret" data-ret hidden></div></div>
        ${borda('d', 'coluna à direita')}${borda('b', 'linha embaixo')}</div></div>
      <p class="dica">${an.w} × ${an.h} quadradinhos${mestre ? ' · os botões + e − em volta da grade aumentam ou diminuem cada lado' : ''}${bonecoSel ? ' · boneco escolhido: clique onde ele vai (pode ser em outro andar)' : ''}</p>
      <div class="trip"><span class="eyebrow">A bordo</span>${trip || '<span class="dica">Ninguém.</span>'}
        ${mestre && fora.length ? `<select data-addtrip aria-label="Pôr alguém a bordo"><option value="">+ Pôr a bordo…</option>${fora.map(p => `<option value="${e(p.id)}">${e(p.nome)}</option>`).join('')}</select>` : ''}</div>`;
  }
  const corDe = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 70% 60%)`; };
  function comodos(v) {
    return `<div class="coms">${v.comodos.map(c => `<div class="com" data-com="${e(c.id)}">
        ${mestre ? `<div class="com-topo"><input type="color" data-comcor value="${e(c.cor)}" aria-label="Cor do cômodo"><input class="px-in" data-comnome value="${e(c.nome)}" maxlength="40" aria-label="Nome do cômodo"></div>` : `<b style="color:${c.cor}">${e(c.nome)}</b>`}
        ${mestre ? `<textarea data-comnota rows="2" maxlength="400" placeholder="Anotações deste cômodo">${e(c.nota)}</textarea><button type="button" class="px-bt danger" data-comx>Tirar</button>` : (c.nota ? `<p>${e(c.nota)}</p>` : '')}
      </div>`).join('') || '<div class="dica">Nenhum cômodo.</div>'}</div>
      ${mestre ? '<button type="button" class="px-bt" data-comnovo>+ Cômodo</button> <span class="dica">Na Planta, a ferramenta “Cômodo” pinta a área de cada um; o nome aparece no meio dela.</span>' : ''}`;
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
    // a planta (lote 234)
    ligarPlanta(v, el);
    const at = q('[data-addtrip]'); if (at) at.onchange = () => { if (!at.value) return; const n = pegar(v.id); n.trip.push(at.value); gravar(n, true); };
    qa('[data-tiratrip]').forEach(b => b.onclick = () => { const n = pegar(v.id); n.trip = n.trip.filter(x => x !== b.dataset.tiratrip); delete n.pos[b.dataset.tiratrip]; gravar(n, true); });
    // os cômodos
    qa('[data-com]').forEach(box => {
      const id = box.dataset.com, nm = box.querySelector('[data-comnome]'), nt = box.querySelector('[data-comnota]'), x = box.querySelector('[data-comx]');
      const muda = f => { const n = pegar(v.id), c = n.comodos.find(y => y.id === id); if (c) { f(c); sujos.set(n.id, V.norm(n)); clearTimeout(tGravar); tGravar = setTimeout(() => { gravarAgora(); }, 900); } };
      if (nm) nm.oninput = () => muda(c => { c.nome = nm.value; });
      const cc = box.querySelector('[data-comcor]'); if (cc) cc.onchange = () => { const n = pegar(v.id), c = n.comodos.find(y => y.id === id); if (c) { c.cor = cc.value; gravar(n, true); } };
      if (nt) nt.oninput = () => muda(c => { c.nota = nt.value; });
      if (x) x.onclick = () => { const n = pegar(v.id); foto(n); n.comodos = n.comodos.filter(c => c.id !== id); for (const an of n.andares) for (const k of Object.keys(an.area)) if (an.area[k] === id) delete an.area[k]; gravar(n, true); };
    });
    qa('[data-comnovo]').forEach(cn => cn.onclick = () => { const n = pegar(v.id), id = 'cm' + Math.random().toString(36).slice(2, 8); n.comodos.push({ id, nome: 'Cômodo ' + (n.comodos.length + 1), cor: V.CORES_COMODO[n.comodos.length % V.CORES_COMODO.length], nota: '' }); comodoSel = id; gravar(n, true); });
    // o diário
    const dk = q('[data-diaok]'); if (dk) dk.onclick = () => { const t = q('[data-dianovo]').value.trim(); if (!t) return; const n = pegar(v.id); n.dia.push({ t: Date.now(), txt: t, q: 'mestre' }); if (n.dia.length > V.LIM.dia) n.dia.shift(); gravar(n, true); };
    qa('[data-diax]').forEach(b => b.onclick = () => { const n = pegar(v.id); n.dia.splice(+b.dataset.diax, 1); gravar(n, true); });
  }
  /* (lote 234) o desfazer: uma foto da planta (os andares e os cômodos) antes de cada mudança */
  function foto(v) {
    const h = hist.get(v.id) || { antes: [], depois: [] };
    h.antes.push(JSON.stringify({ andares: v.andares, comodos: v.comodos })); if (h.antes.length > 60) h.antes.shift();
    h.depois = []; hist.set(v.id, h);
  }
  function voltar(id, para) {
    const h = hist.get(id), v = pegar(id); if (!h || !v) return;
    const de = para === 'desfaz' ? h.antes : h.depois, vai = para === 'desfaz' ? h.depois : h.antes;
    if (!de.length) return;
    vai.push(JSON.stringify({ andares: v.andares, comodos: v.comodos }));
    const f = JSON.parse(de.pop()); v.andares = f.andares; v.comodos = f.comodos;
    gravar(v, true);
  }
  // um toque de ferramenta num quadradinho (o pincel e o apagar vão pintando enquanto arrasta; o desenho fica para o fim)
  function pintar1(v, an, c) {
    const k = c.dataset.x + ',' + c.dataset.y;
    if (ferr === 'pincel') { if (an.cel[k] === tile) return; an.cel[k] = tile; c.className = 'cel ' + tile; }
    else if (ferr === 'apagar') {
      if (an.obj[k]) { delete an.obj[k]; const s2 = c.querySelector('svg'); if (s2) s2.remove(); return; }
      if (!an.cel[k] && !an.area[k]) return;
      delete an.cel[k]; delete an.area[k]; c.className = 'cel vz'; c.style.removeProperty('--area');
    }
  }
  function ligarPlanta(v0, el) {
    const q = s2 => el.querySelector(s2), qa = s2 => [...el.querySelectorAll(s2)];
    qa('[data-ferr]').forEach(b => b.onclick = () => { ferr = b.dataset.ferr; bonecoSel = null; if (ferr === 'comodo' && !comodoSel && v0.comodos[0]) comodoSel = v0.comodos[0].id; painel(); });
    qa('[data-tile]').forEach(b => b.onclick = () => { tile = b.dataset.tile; painel(); });
    qa('[data-objsel]').forEach(b => b.onclick = () => { objSel = b.dataset.objsel; painel(); });
    qa('[data-comsel]').forEach(b => b.onclick = () => { comodoSel = b.dataset.comsel; painel(); });
    qa('[data-zoom]').forEach(b => b.onclick = () => { zoom = Math.max(0.5, Math.min(2, Math.round((zoom + 0.25 * +b.dataset.zoom) * 100) / 100)); painel(); });
    const dz = q('[data-desfaz]'); if (dz) dz.onclick = () => voltar(v0.id, 'desfaz');
    const rz = q('[data-refaz]'); if (rz) rz.onclick = () => voltar(v0.id, 'refaz');
    qa('[data-andar]').forEach(b => b.onclick = () => { andarSel = b.dataset.andar; painel(); });
    const an0 = q('[data-andarnovo]'); if (an0) an0.onclick = () => {
      const v = pegar(v0.id), base = V.andarDe(v, andarSel); foto(v);
      const id = 'a' + Math.random().toString(36).slice(2, 7), novo = V.sala({ id, nome: 'Andar ' + (v.andares.length + 1), w: base.w, h: base.h, cel: {}, obj: {}, area: {} }, 0, 0, base.w - 1, base.h - 1);
      v.andares.push(novo); andarSel = id; gravar(v, true);
    };
    const nm = q('[data-andarnome]'); if (nm) nm.onchange = () => { const v = pegar(v0.id), a = V.andarDe(v, andarSel); if (a) { foto(v); a.nome = nm.value; gravar(v, true); } };
    const ax = q('[data-andarx]'); if (ax) ax.onclick = () => {
      if (ax.dataset.certeza !== '1') { ax.dataset.certeza = '1'; ax.textContent = 'Clique de novo: tira o andar'; return; }
      const v = pegar(v0.id); foto(v); v.andares = v.andares.filter(a => a.id !== andarSel); andarSel = v.andares[0].id; gravar(v, true); toast('O andar saiu (↶ desfaz).');
    };
    const md = q('[data-modelo]'); if (md) md.onchange = () => {
      if (!md.value) return;
      const v = pegar(v0.id), m = V.modelo(md.value), nomeM = (V.MODELOS.find(x => x[0] === md.value) || [])[1];
      foto(v); v.andares = m.andares; v.comodos = m.comodos; v.pos = {}; andarSel = m.andares[0].id; gravar(v, true);
      toast('A planta virou “' + nomeM + '”. Os bonecos voltaram ao começo (↶ desfaz).');
    };
    qa('[data-tam]').forEach(b => b.onclick = () => { const v = pegar(v0.id), k = b.dataset.tam; foto(v); gravar(V.redimensionar(v, andarSel, k[0], k[1] === '+' ? 1 : -1), true); });
    // o retrato que não abre (o endereço caiu): volta às iniciais
    qa('.bon img[data-ini]').forEach(im => { const troca = () => { const sp = document.createElement('span'); sp.textContent = im.dataset.ini; im.replaceWith(sp); }; if (im.complete && !im.naturalWidth) troca(); else im.onerror = troca; });
    const pl = q('[data-planta]'); if (!pl) return;
    const celDe = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest ? t.closest('.cel') : null; };
    const ret = q('[data-ret]'), cel = parseFloat(pl.style.getPropertyValue('--cel')) || 24;
    let v = null, an = null, ini = null;
    pl.onpointerdown = ev => {
      const bon = ev.target.closest('[data-bon]');
      // o boneco: arrastar (ou clicar e depois clicar onde ele vai)
      if (bon && (ferr === 'mover' || !mestre)) {
        if (!podeMover(bon.dataset.bon)) return;
        arrasto = { id: bon.dataset.bon, el: bon, x0: ev.clientX, y0: ev.clientY, mexeu: false };
        try { pl.setPointerCapture(ev.pointerId); } catch (_) { /* */ }
        ev.preventDefault(); return;
      }
      const c = ev.target.closest('.cel'); if (!c || !mestre || ferr === 'mover') return;
      v = pegar(v0.id); an = V.andarDe(v, andarSel); foto(v);
      const x = +c.dataset.x, y = +c.dataset.y;
      if (ferr === 'balde') { V.balde(an, x, y, tile); gravar(v, true); v = null; return; }
      if (ferr === 'objeto') { const k = x + ',' + y; if (an.obj[k] === objSel) delete an.obj[k]; else an.obj[k] = objSel; gravar(v, true); v = null; return; }
      if (ferr === 'comodo') {
        if (!comodoSel) { toast('Crie um cômodo primeiro (+ Cômodo).'); v = null; return; }
        const k = x + ',' + y; V.areaDoComodo(an, x, y, an.area[k] === comodoSel ? null : comodoSel); gravar(v, true); v = null; return;
      }
      if (ferr === 'sala') { ini = [x, y]; ret.hidden = false; Object.assign(ret.style, { left: x * cel + 'px', top: y * cel + 'px', width: cel + 'px', height: cel + 'px' }); }
      else { pintando = true; pintar1(v, an, c); }
      try { pl.setPointerCapture(ev.pointerId); } catch (_) { /* */ }
      ev.preventDefault();
    };
    pl.onpointermove = ev => {
      if (arrasto) {
        const dx = ev.clientX - arrasto.x0, dy = ev.clientY - arrasto.y0;
        if (!arrasto.mexeu && Math.abs(dx) + Math.abs(dy) < 5) return;
        arrasto.mexeu = true; arrasto.el.classList.add('arrastando'); arrasto.el.style.transform = `translate(${dx}px, ${dy}px)`; return;
      }
      if (ini) { const c = celDe(ev); if (!c) return; const x = +c.dataset.x, y = +c.dataset.y; Object.assign(ret.style, { left: Math.min(ini[0], x) * cel + 'px', top: Math.min(ini[1], y) * cel + 'px', width: (Math.abs(x - ini[0]) + 1) * cel + 'px', height: (Math.abs(y - ini[1]) + 1) * cel + 'px' }); return; }
      if (pintando) { const c = celDe(ev); if (c) pintar1(v, an, c); }
    };
    pl.onpointerup = ev => {
      if (arrasto) {
        const a = arrasto; arrasto = null; a.el.style.transform = ''; a.el.classList.remove('arrastando');
        if (!a.mexeu) { bonecoSel = bonecoSel === a.id ? null : a.id; pl.querySelectorAll('.bon').forEach(b => b.classList.toggle('sel', b.dataset.bon === bonecoSel)); return; }
        const c = celDe(ev); if (!c) return;
        if (!moverBoneco(pegar(v0.id), a.id, +c.dataset.x, +c.dataset.y, andarSel)) toast('Ali não dá para ficar (parede, janela ou motor).');
        bonecoSel = null; return;
      }
      if (ini) { const c = celDe(ev) || null, x = c ? +c.dataset.x : ini[0], y = c ? +c.dataset.y : ini[1]; ret.hidden = true; V.sala(an, ini[0], ini[1], x, y); ini = null; gravar(v, true); v = null; return; }
      if (pintando) { pintando = false; gravar(v, true); v = null; return; }
      // clicou num quadradinho com um boneco escolhido: ele vai para lá (pode ser em outro andar)
      if (bonecoSel && (ferr === 'mover' || !mestre)) {
        const c = celDe(ev); if (!c) return;
        if (!moverBoneco(pegar(v0.id), bonecoSel, +c.dataset.x, +c.dataset.y, andarSel)) { toast('Ali não dá para ficar (parede, janela ou motor).'); return; }
        bonecoSel = null;
      }
    };
  }
  document.addEventListener('keydown', ev => {
    if (!mestre || !sel || aba !== 'planta' || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return;
    const z = (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z', y = (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y';
    if (z && !ev.shiftKey) { ev.preventDefault(); voltar(sel, 'desfaz'); } else if ((z && ev.shiftKey) || y) { ev.preventDefault(); voltar(sel, 'refaz'); }
  });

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
  $('lista').addEventListener('click', ev => { const b = ev.target.closest('[data-sel]'); if (b) { sel = b.dataset.sel; bonecoSel = null; andarSel = null; pintar(); } });
  $('btNave').onclick = () => { const v = V.novo('nave'); sel = v.id; andarSel = null; gravar(v, true); ajustes(v.id); };
  $('btCarroca').onclick = () => { const v = V.novo('carroca'); sel = v.id; andarSel = null; gravar(v, true); ajustes(v.id); };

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
        const depois = () => { clearTimeout(t); t = setTimeout(() => { if (!pintando && !arrasto && !document.activeElement.closest('[data-com], .dia-novo, [data-andarnome]')) pintar(); }, 120); };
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
