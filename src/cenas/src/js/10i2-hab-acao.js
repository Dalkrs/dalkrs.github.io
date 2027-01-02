/* ---------------------------------------------------------------
   10i2. AS HABILIDADES AGEM NO MAPA (lote 185)
   Quando alguém usa uma habilidade no painel de barras, o que ela faz vem de TC.habsAcoes (gerado do texto das
   árvores, por nível — tc/habs-acoes.js) e acontece no mapa:
     · a mira: a habilidade de alvo ou de lugar põe o mapa em modo de mira (o alcance em volta de quem usa e o desenho
       da área no cursor); clicar escolhe, Esc ou o botão direito cancelam (e a barra não é gasta);
     · a de área em volta e a "em você" agem na hora, sem mira;
     · o que ela faz: a zona no chão (com os turnos), as invocações (as cópias do personagem, nos clones), mover
       (empurrar, puxar, saltar, trocar de lugar), as condições (com os turnos) e o Dano ou a Cura;
     · o teste ("escapa quem passar num teste de Vigor"): a janela Resolver, do mestre, mostra cada alvo com os botões
       de rolar o atributo pela ficha e Passou / Falhou; a condição só entra em quem falhou;
     · o Dano e a Cura: a janela tem um campo para cada alvo, com o tier escrito ("Dano tier III"): quem mestra
       decide o número (a régua de quanto vale o tier ainda é com o Bruno);
     · no aparelho do jogador: o que é só dele (a zona, a invocação comum, a condição e o salto do próprio token) vale
       na hora; o resto (os alvos, os clones, o dano) vai como pedido ao mestre, que vê a mesma janela e aplica.
   Sem regra para a habilidade (o texto que o gerador não leu), ela continua como antes (gasta a barra e conta na mesa).
   --------------------------------------------------------------- */
const HabAcao = (() => {
  const A = () => (window.TC && window.TC.habsAcoes) || null;
  const COR = '#e6ab4f';
  const NOME_TESTE = { vigor: 'Vigor (FOR ou VIT)', candes: 'CAN ou DES', CAN: 'CAN', DES: 'DES', VIT: 'VIT', FOR: 'FOR', AGI: 'AGI' };
  const ATR_TESTE = { vigor: ['FOR', 'VIT'], candes: ['CAN', 'DES'], CAN: ['CAN'], DES: ['DES'], VIT: ['VIT'], FOR: ['FOR'], AGI: ['AGI'] };
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
  let mira = null;                     // { ator, tok, h, sp, fazer, p (o cursor) }
  const fila = [];                     // os pedidos dos jogadores esperando a janela
  let janelaAberta = false;

  const tirarAviso = () => { Passos.tira('hab'); for (const x of document.querySelectorAll('.toast[data-k="hab-mira"]')) x.remove(); };
  const specDe = h => { if (h && h.sp) return h.sp;                        // (lote 225) a habilidade do editor
    const a = A(); return a && h && h.id ? formaGrande(h, a.de(h.id, h.grau || 1)) : null; };
  /* (lote 193) a forma grande (TC.formas.grande): Transformado e Agigantado em quem usa, pelos mesmos turnos (sem número,
     até alguém tirar). Quando o texto ("Vira urso: … garras de Dano tier III") virou um golpe num alvo, ele vira a forma
     em você: as garras são da forma, não um ataque na hora de vestir. fg marca as duas condições como da forma. */
  function formaGrande(h, sp) {
    const fm = window.TC && window.TC.formas;
    if (!fm || !fm.grande || !fm.grande(h.id)) return sp;
    const o = Object.assign({}, sp || {}), c = (o.c || []).slice(), tf = c.find(x => x[0] === 'transformado');
    if (!tf && (o.m === 'alvo' || !o.m)) { delete o.d; delete o.q; delete o.al; delete o.mx; o.m = 'si'; }
    const tur = tf ? tf[1] : fm.turnosDe(h.desc || '');
    if (!tf) c.push(['transformado', tur, null, 's']);
    if (!c.some(x => x[0] === 'agigantado')) c.push(['agigantado', tur, null, 's']);
    o.c = c; o.fg = 1;
    return o;
  }
  const temAcao = h => !!specDe(h);
  const centro = (t, sc) => { const [x, y] = tokC(t, sc); return [x, y]; };
  const meio = (t, sc) => (Math.max(1, t.size || 1) * sc.cell) / 2;
  const nomeDe = t => (t ? tokName(t) : '?');
  const ladoDe = t => (typeof PainelBarras !== 'undefined' && PainelBarras.deJogador ? PainelBarras.deJogador(t) : !!(t && t.owner));

  /* ---------------- a geometria: a área do efeito (o mesmo objeto da zona, para usar FX.geom) ---------------- */
  function areaDe(sp, de, x, y, sc) {
    const [cx, cy] = centro(de, sc), r = Math.max(0.5, Number(sp.r) || 1), dir = Math.atan2(y - cy, x - cx) * 180 / Math.PI;
    if (sp.m === 'volta') return { k: 'circ', x: cx, y: cy, r: r + (Math.max(1, de.size || 1) - 1) / 2, w: 1, ang: 60, dir: 0 };
    if (sp.f === 'cone') return { k: 'cone', x: cx, y: cy, r, w: 1, ang: 60, dir };
    if (sp.f === 'line') {
      if (sp.al > 0) {   // a parede: atravessada no lugar clicado
        const d2 = dir + 90, rr = d2 * Math.PI / 180, L = r * sc.cell / 2;
        return { k: 'line', x: x - Math.cos(rr) * L, y: y - Math.sin(rr) * L, r, w: 1, ang: 60, dir: d2 };
      }
      return { k: 'line', x: cx, y: cy, r, w: 1, ang: 60, dir };
    }
    if (sp.f === 'circ') return { k: 'circ', x, y, r, w: 1, ang: 60, dir: 0 };
    // (lote 426) as formas novas: no lugar clicado, viradas para longe de quem usa
    if (sp.f && FX.FORMAS.some(k => k[0] === sp.f)) return Object.assign({ k: sp.f, x, y, r, w: 1, ang: 60, dir: sp.f === 'quad' || sp.f === 'cruz' ? 0 : Math.round(dir), rw: r * 2, rh: r * 1.2 }, sp.f === 'mancha' ? { fs: 1 + ((Math.round(x) * 31 + Math.round(y) * 17) % 9973 + 9973) % 9973 } : null, sp.f === 'anel' ? { furo: 0.55 } : null);
    return null;
  }
  function dentro(area, sc, de, sp) {
    if (!area) return [];
    const g = FX.geom(Object.assign({ token: null }, area), sc);
    let l = tokensIn(g.path, sc).filter(t => (!t.hidden || isGM()) && !Espiritual.naoAlcanca(de, t, sc));
    const meuLado = ladoDe(de);
    if (sp.q === 'i') l = l.filter(t => t.id !== de.id && ladoDe(t) !== meuLado);
    else if (sp.q === 'a') l = l.filter(t => ladoDe(t) === meuLado);
    else l = l.filter(t => t.id !== de.id || sp.m === 'volta' && sp.q === 'a');
    l = l.filter(t => !t.clone || t.id === de.id);
    if (sp.mx > 0) { const [cx, cy] = centro(de, sc); l.sort((a, b) => Math.hypot(...centro(a, sc).map((v, i) => v - [cx, cy][i])) - Math.hypot(...centro(b, sc).map((v, i) => v - [cx, cy][i]))); l = l.slice(0, sp.mx); }
    return l;
  }
  /* (lote 461) O cenário como alvo (sp.tg: 'c' só ele, 'd' ele ou gente): a árvore, o pilar, a pedra, o objeto, a parede ou a casa
     no lugar do clique → { tipo, nome, x, y, r } */
  function cenarioEm(sc, p) {
    const pc = Arremesso.pecaEm(sc, p, 'arremessar'); if (pc) return pc; const c = sc.cell; let m = null;
    for (const w of sc.walls) { if (!/^(wall|mureta|door|window)$/.test(w.k) || w.inv) continue; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, k = clamp(((p.x - w.x1) * dx + (p.y - w.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1), x = w.x1 + dx * k, y = w.y1 + dy * k, d = Math.hypot(x - p.x, y - p.y); if (d < c * 0.45 && (!m || d < m.d)) m = { d, tipo: 'parede', nome: w.k === 'door' ? 'Porta' : w.k === 'window' ? 'Janela' : 'Parede', x, y, r: c * 0.5 }; }
    if (m) return m; const k = Arremesso.casaEm(sc, p); return k ? { tipo: 'casa', nome: 'Casa', x: p.x, y: p.y, r: c * 0.6, q: k.q.map(v => v * c) } : null;
  }
  const planoCen = (de, h, sp, pc) => ({ de: de.id, hab: Object.assign({ id: h.id, nome: h.nome, grau: h.grau || 1, texto: String(h.desc || h.texto || '').split('\n')[0] }, extrasHab(h)), sp: Object.assign({}, sp, { d: undefined, cu: undefined, mv: undefined, lp: undefined, c: (sp.c || []).filter(c => c[3] === 's') }), x: Math.round(pc.x), y: Math.round(pc.y), area: null, alvos: [] });
  // (o mestre) a animação chega, a marca fica e a coisa quebra; quem estava embaixo leva o dano da habilidade
  function acertaCenario(de, h, sp, pc, p, quem) {
    const sc = Store.scene(), pl = planoCen(de, h, sp, pc), cena = Store.S.current; efeito(de, pl, sc, quem); aplicar(pl, padrao(pl)); if (sp.tc === 'm') return;
    setTimeout(() => {
      const s2 = Store.scene(), d2 = Store.get('tokens', de.id); if (Store.S.current !== cena || !d2) return; const c = s2.cell, [cx, cy] = centro(d2, s2), L = Math.hypot(pc.x - cx, pc.y - cy) || 1, ux = (pc.x - cx) / L, uy = (pc.y - cy) / L;
      const fim = l => { const a = l.filter(t => t.id !== de.id).slice(0, 12); if (!a.length) return; const q = JSON.parse(JSON.stringify(sp)); delete q.tg; delete q.tc; delete q.cad; const mvOff = !q.mv; if (mvOff) q.mv = { k: 'empurra', d: 2 }; if (!(q.d || q.cu || (q.c || []).length)) return ChefeMec.janela([{ mec: { k: 'arremesso', n: h.nome, dn: 2, c: 'caido', de: de.id, org: [pc.x, pc.y] } }], null, a.map(t => ({ t: Store.get('tokens', t.id) || t, nota: 'estava embaixo' }))); decidir({ de: de.id, hab: Object.assign({}, pl.hab, { mk: 'nada' }), sp: q, mvOff, org: [pc.x, pc.y], fxFeito: true, x: pl.x, y: pl.y, area: null, alvos: a.map(t => t.id) }, null); };
      if (pc.tipo === 'parede') { if (Arremesso.kit.abreParede(s2, pc.x, pc.y, c * 1.6)) { Arremesso.kit.poeira(pc.x, pc.y, 1.3, 'explosao'); Arremesso.kit.treme(); } return; }
      if (pc.tipo === 'casa') {
        const q = pc.q, bx = clamp(cx, q[0], q[2]), by = clamp(cy, q[1], q[3]), dentro = cx > q[0] && cx < q[2] && cy > q[1] && cy < q[3];      // a parede mais perto de quem usou
        return UI.modal({ title: `${h.nome}: a casa`, text: 'O que acontece com a casa?', actions: [{ label: 'Nada' }, { label: 'Cai inteira', run: () => Arremesso.fazer({ modo: 'ruir', x: pc.x, y: pc.y, de: de.id, r: 3, fim }) }, { label: 'Abre um buraco', kind: 'primary', run: () => { const l = [[q[0], pc.y], [q[2], pc.y], [pc.x, q[1]], [pc.x, q[3]]].sort((a, b) => Math.hypot(a[0] - pc.x, a[1] - pc.y) - Math.hypot(b[0] - pc.x, b[1] - pc.y)); if ((!dentro && Arremesso.kit.abreParede(Store.scene(), bx, by, c * 1.6)) || l.some(z => Arremesso.kit.abreParede(Store.scene(), z[0], z[1], c * 1.6))) Arremesso.kit.treme(); } }] });
      }
      // a árvore e o pilar caem para longe de quem usou; a pedra e o objeto saem rolando
      const at = Arremesso.pecaEm(s2, p, 'arremessar') || pc, cai = at.tipo === 'arvore' || at.tipo === 'pilar', q = cai ? 2 : 3; Arremesso.fazer({ modo: cai ? 'derrubar' : 'arremessar', pc: at, x: at.x + ux * c * q, y: at.y + uy * c * q, md: 'r', de: de.id, r: 1, par: 'r', fim });
    }, 420);
  }
  function noCenario(de, h, sp, pc, p) {
    if (isGM()) return acertaCenario(de, h, sp, pc, p);
    const ok = typeof Nuvem !== 'undefined' && Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: de.id, hab: planoCen(de, h, sp, pc).hab, x: p.x, y: p.y, alvos: [], cen: 1, fx: h.faixa });
    UI.toast(ok ? `${h.nome}: o pedido foi para o mestre.` : `${h.nome}: a mesa precisa estar no ar.`, { key: 'hab-ped' });
  }
  const alcancePx = (sp, de, sc) => (sp.al >= 30 ? Infinity : (Math.max(1, sp.al || 1) + 0.5) * sc.cell + meio(de, sc));

  /* ---------------- começar: com mira ou na hora ---------------- */
  /* ator, t (o token de quem usa), h (a habilidade: { id, nome, grau, custo, desc }), fazer() gasta a barra e conta na
     mesa. → true se a habilidade é desta regra (quem chamou não faz mais nada). */
  function comecar(ator, t, b, h, fazer) {
    const sp = specDe(h), sc = Store.scene();
    if (!sp || !t || !sc) return false;
    if (sp.ge && sp.ge.g === 'alma' && Mundo.par(t)) { if (isGM()) Mundo.alma(t.id); else Nuvem.pedirArr({ t: 'gol', g: 'alma', de: t.id, b: '', al: '' }); if (mira) cancelar(true); return true; }
    if (sp.ge && sp.ge.g === 'espirito' && Espiritual.voltar(t.id)) { if (mira) cancelar(true); return true; }      // (lote 478) já está do outro lado: volta, sem gastar
    if (h.patamar && b.v < h.patamar) return false;                     // o painel avisa (exige o patamar)
    if (!h.inverso && h.custo > b.v) return false;                     // o painel avisa (falta barra)
    if (typeof Especial !== 'undefined' && Especial.silenciado && Especial.silenciado(t, h)) { UI.toast(`Silêncio: ${t.name} está numa zona de silêncio e não consegue lançar ${h.nome}.`, { key: 'hab-mira' }); return true; }   // (lote 341)
    if (h.se && h.se.length) { if (Condic.pergunta(t, h, h2 => { if (!comecar(ator, t, b, h2, fazer)) fazer(); })) { cancelar(true); return true; } Condic.prepara(t, h, b); }      // (lote 550) "Fica melhor se…"
    { const kv = Vento.daHab(t, h); if (kv === 'falta') return true; if (kv) { cancelar(true); fazer(); planejar({ de: t, h, sp: forteDe(sp, kv.kf), x: kv.x, y: kv.y, alvo: null, fixo: kv }); return true; } }      // (lote 542) a habilidade que pede uma forma: quem ela pega vem do caminho
    if (sp.ge && GolpeEsp.daFicha(t, h, sp, fazer)) { if (mira) cancelar(true); return true; }      // (lote 461) solta um golpe especial
    if (sp.arr) { cancelar(true); return Arremesso.daFicha(t, h, sp, fazer); }      // (lote 441) arranca algo do cenário e arremessa
    if (sp.m === 'alvo' || sp.m === 'ponto') {
      cancelar(true);
      mira = { ator, tok: t.id, h, sp, fazer, p: null, b };
passos();
      Render.request();
      return true;
    }
    const [x, y] = centro(t, sc), vai = h2 => { const q = Condic.aplica(t, h2, sp, h2.se ? dentro(areaDe(sp, t, x, y, sc), sc, t, sp) : [], b); fazer(); planejar({ de: t, h: q.h, sp: q.sp, x, y, alvo: null }); };
    comTeste(h, sp, h.ctt ? dentro(areaDe(sp, t, x, y, sc), sc, t, sp) : [], t, vai);
    return true;
  }
  /* (lote 527) A carta usada em alguém: sempre com teste, sempre direto, ou pergunta na hora (o que o mestre marcou nela). quem: os
     alvos; segue(h) continua com a escolha em h.tt */
  const UIh = (...a) => h(...a);
  function comTeste(h, sp, alvos, de, segue) {
    if (!h.ctt || !hostil(sp) || !alvos.some(t => t && t.id !== de.id && ladoDe(t) !== ladoDe(de))) return segue(h);
    if (h.ctt !== '?') return segue(Object.assign({}, h, { tt: h.ctt }));
    UI.modal({ title: h.nome, body: UIh('p', { text: 'Em ' + alvos.map(nomeDe).join(', ') + '. Vai com teste, ou acerta direto?' }), actions: [{ label: 'Acerta direto', run: () => segue(Object.assign({}, h, { tt: 'n' })) }, { label: 'Com teste', kind: 'primary', run: () => segue(Object.assign({}, h, { tt: 's' })) }] });
  }
  // (lote 463) o passo a passo na tela
  function passos() {
    const { h, sp } = mira, dois = typeof Especial !== 'undefined' && Especial.doisCliques(sp), mur = dois && sp.ex.k === 'muralha', um = sp.m === 'alvo' ? { n: 'O alvo', d: { c: 'Clique no que vai acertar: árvore, pilar, pedra, objeto, parede ou casa.', d: 'Clique num personagem ou em algo do cenário.', l: 'Clique em qualquer ponto: uma pessoa, uma coisa ou o chão.' }[sp.tg] || 'Clique em quem vai receber.' } : dois ? { n: mur ? 'O começo' : 'A entrada', d: mur ? 'Clique onde a muralha começa.' : 'Clique onde fica a entrada do portal.', ok: mira.p1 ? (mur ? 'Começo marcado' : 'Entrada marcada') : '' } : { n: 'Onde', d: 'Clique no lugar.' };
    Passos.mostra('hab', { tit: h.nome, i: mira.p1 ? 1 : 0, passos: dois ? [um, { n: mur ? 'O fim' : 'A saída', d: mur ? 'Agora clique onde a muralha termina.' : 'Agora clique onde fica a saída do portal.' }] : [um], nota: sp.al && sp.al < 30 ? `Alcança até ${sp.al} quadrado${sp.al === 1 ? '' : 's'}.` : '', volta: mira.p1 ? () => { mira.p1 = null; passos(); Render.request(); } : null, cancela: () => cancelar() });
  }
  function cancelar(quieto) {
    if (!mira) return false;
    mira = null; Render.request(); tirarAviso();
    if (!quieto) UI.toast('Habilidade cancelada: a barra não foi gasta.', { key: 'hab-mira' });
    return true;
  }
  // o clique no mapa, com a mira ligada → true (o clique é da mira)
  function clique(p) {
    if (!mira) return false;
    const sc = Store.scene(), de = Store.get('tokens', mira.tok);
    if (!sc || !de) { cancelar(); return true; }
    const { sp, h } = mira, [cx, cy] = centro(de, sc);
    let x = p.x, y = p.y, alvo = null;
    if (sp.m === 'alvo') {
      const ht = Tools.hitTest(p, { tokensOnly: true, noProps: true });
      alvo = ht && sp.tg !== 'c' ? Store.get('tokens', ht.id) : null;
      if (!alvo && sp.tg) {      // (lote 461) o alvo é o cenário
        const pc = cenarioEm(sc, p) || (sp.tg === 'l' ? { chao: true, x: p.x, y: p.y, r: 0 } : null); if (!pc) { UI.toast('Aqui não há nada para acertar. Clique numa árvore, pilar, pedra, objeto, parede ou casa.', { key: 'hab-mira' }); return true; }
        if (sp.al > 0 && Math.hypot(pc.x - cx, pc.y - cy) > alcancePx(sp, de, sc) + pc.r) { UI.toast(`Longe demais: ${h.nome} alcança ${sp.al} cédula${sp.al === 1 ? '' : 's'}.`, { key: 'hab-mira' }); return true; }
        const m = mira; mira = null; Render.request(); tirarAviso(); const q0 = Condic.aplica(de, m.h, sp, [], m.b); m.fazer(); if (pc.chao) planejar({ de, h: q0.h, sp: q0.sp, x: p.x, y: p.y, alvo: null }); else noCenario(de, q0.h, q0.sp, pc, p); return true;      // (lote 527) o chão: o tiro vai até lá e marca
      }
      if (!alvo) { UI.toast('Clique num token (ou Esc para cancelar).', { key: 'hab-mira' }); return true; }
      { const m = mira; if (!m.forca && Espiritual.segura(de, alvo, () => { if (mira === m) { m.forca = true; clique(p); } })) return true; }      // (lote 480)
      [x, y] = centro(alvo, sc);
      const lim = alcancePx(sp, de, sc) + meio(alvo, sc);
      const via = typeof Especial !== 'undefined' ? Especial.viaPortal(sc, cx, cy, x, y) : null;      // (lote 322) pelo portal: o alcance conta pelo outro lado
      const dist = via ? Math.hypot(via.a[0] - cx, via.a[1] - cy) + Math.hypot(x - via.b[0], y - via.b[1]) : Math.hypot(x - cx, y - cy);
      if (dist > lim) { UI.toast(`Longe demais: ${h.nome} alcança ${sp.al} cédula${sp.al === 1 ? '' : 's'}.`, { key: 'hab-mira' }); return true; }
    } else if (sp.al > 0 && Math.hypot(x - cx, y - cy) > alcancePx(sp, de, sc)) {
      UI.toast(`Longe demais: ${h.nome} alcança ${sp.al} cédula${sp.al === 1 ? '' : 's'}.`, { key: 'hab-mira' }); return true;
    }
    // (lote 322) o portal: o primeiro clique é a entrada; o segundo, a saída
    if (typeof Especial !== 'undefined' && Especial.doisCliques(sp) && !mira.p1) {
      mira.p1 = { x, y };
passos();
      Render.request(); return true;
    }
    const m = mira; mira = null; Render.request(); tirarAviso();
    comTeste(m.h, m.sp, !m.h.ctt ? [] : alvo ? [alvo] : m.sp.f ? dentro(areaDe(m.sp, de, x, y, sc), sc, de, m.sp) : [], de, h2 => {
      const q = Condic.aplica(de, h2, m.sp, !h2.se ? [] : alvo ? [alvo] : m.sp.f ? dentro(areaDe(m.sp, de, x, y, sc), sc, de, m.sp) : [], m.b); m.fazer();
      if (m.p1) planejar({ de, h: q.h, sp: q.sp, x: m.p1.x, y: m.p1.y, alvo, x2: x, y2: y });
      else planejar({ de, h: q.h, sp: q.sp, x, y, alvo });
    });
    return true;
  }
  function mover(p) { if (mira) { mira.p = { x: p.x, y: p.y }; Render.request(); } }
  document.addEventListener('keydown', e => { if (mira && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelar(); } }, true);

  // o desenho da mira: o alcance em volta de quem usa, a área no cursor e quem ela pega
  function desenhar(ctx, px, sc) {
    if (!mira) return;
    const de = sc.tokens.find(t => t.id === mira.tok);
    if (!de) { mira = null; return; }
    const { sp } = mira, [cx, cy] = centro(de, sc);
    ctx.save();
    const R = alcancePx(sp, de, sc);
    if (isFinite(R)) {
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
      ctx.fillStyle = hexA(COR, 0.07); ctx.fill();
      ctx.strokeStyle = hexA(COR, 0.85); ctx.lineWidth = 2 * px; ctx.setLineDash([8 * px, 6 * px]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (sp.m === 'alvo' && sp.tg) for (const q of Passos.naTela(sc.tokens.filter(t => t.prop).map(t => { const [w, hh] = tokWH(t); return { x: t.x + w * sc.cell / 2, y: t.y + hh * sc.cell / 2, r: Math.max(w, hh) * sc.cell / 2, id: t.id }; }).filter(q => { const k = Arremesso.pecaEm(sc, q, 'arremessar'); return k && k.id === q.id; }).concat(sc.px ? (PixelMapa.planoVivo(sc) || { o: [] }).o.filter(o => /^[TRe]$/.test(o[0])).map(o => ({ x: o[1] * sc.cell, y: o[2] * sc.cell, r: (o[3] || 0.9) * sc.cell })) : [], /[dl]/.test(sp.tg) ? Passos.pessoas(sc, [de.id]) : []).filter(q => Math.hypot(q.x - cx, q.y - cy) <= R + q.r), mira.p)) Passos.canto(ctx, px, q.x, q.y, q.r, null, 2);      // (lote 463)
    const p = mira.p;
    if (mira.p1) {      // (lote 322) a entrada do portal já marcada: o círculo dela e a linha até a saída
      const rr = Math.max(0.5, Number(sp.r) || 1) * sc.cell;
      ctx.beginPath(); ctx.arc(mira.p1.x, mira.p1.y, rr, 0, TAU); ctx.fillStyle = 'rgba(160,110,255,0.25)'; ctx.fill(); ctx.strokeStyle = '#d7a6ff'; ctx.lineWidth = 2.5 * px; ctx.stroke();
      if (p) { ctx.setLineDash([6 * px, 6 * px]); ctx.beginPath(); ctx.moveTo(mira.p1.x, mira.p1.y); ctx.lineTo(p.x, p.y); ctx.strokeStyle = 'rgba(215,166,255,0.8)'; ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.strokeStyle = '#d7a6ff'; ctx.stroke(); }
      ctx.restore(); return;
    }
    if (p) {
      const fora = sp.al > 0 && Math.hypot(p.x - cx, p.y - cy) > R;
      if (sp.m === 'alvo') {
        const ht = Tools.hitTest(p, { tokensOnly: true, noProps: true }), t = ht && sp.tg !== 'c' ? sc.tokens.find(x => x.id === ht.id) : null, pc = !t && sp.tg ? cenarioEm(sc, p) : null;
        if (pc) { ctx.strokeStyle = fora ? '#ff6b5b' : COR; ctx.fillStyle = hexA(fora ? '#ff6b5b' : COR, 0.2); ctx.lineWidth = 3 * px; ctx.beginPath(); if (pc.q) ctx.rect(pc.q[0], pc.q[1], pc.q[2] - pc.q[0], pc.q[3] - pc.q[1]); else ctx.arc(pc.x, pc.y, pc.r + 3 * px, 0, TAU); ctx.fill(); ctx.stroke(); }      // (lote 461)
        if (t) { const [tx, ty] = centro(t, sc); ctx.beginPath(); ctx.arc(tx, ty, meio(t, sc) + 4 * px, 0, TAU); ctx.strokeStyle = fora ? '#ff6b5b' : COR; ctx.lineWidth = 3 * px; ctx.stroke();
          // (lote 434) a corrente: para quem ela vai pular
          if (sp.cad && !fora) { const l = cadeia(sc, de, t, sp); ctx.setLineDash([5 * px, 4 * px]); for (let i = 1; i < l.length; i++) { const [ax, ay] = centro(l[i - 1], sc), [bx, by] = centro(l[i], sc); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.beginPath(); ctx.arc(bx, by, meio(l[i], sc) + 3 * px, 0, TAU); ctx.stroke(); } ctx.setLineDash([]); } }
        if (sp.tg === 'l' && !t && !pc) { const q = sc.cell * 0.5; ctx.strokeStyle = fora ? '#ff6b5b' : COR; ctx.lineWidth = 3 * px; ctx.strokeRect(p.x - q / 2, p.y - q / 2, q, q); }      // (lote 527) a mira no chão
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.strokeStyle = hexA(fora ? '#ff6b5b' : COR, 0.7); ctx.lineWidth = 1.5 * px; ctx.stroke();
      } else {
        const area = areaDe(sp, de, p.x, p.y, sc);
        if (area) {
          const g = FX.geom(Object.assign({ token: null }, area), sc);
          ctx.fillStyle = hexA(fora ? '#ff6b5b' : COR, 0.22); ctx.fill(g.path);
          ctx.strokeStyle = fora ? '#ff6b5b' : COR; ctx.lineWidth = 2 * px; ctx.stroke(g.path);
          for (const t of dentro(area, sc, de, sp)) { const [tx, ty] = centro(t, sc); ctx.beginPath(); ctx.arc(tx, ty, meio(t, sc) + 3 * px, 0, TAU); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * px; ctx.stroke(); }
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, sc.cell * 0.45, 0, TAU); ctx.strokeStyle = fora ? '#ff6b5b' : COR; ctx.lineWidth = 2.5 * px; ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /* (lote 434) A corrente (sp.cad): acertou o primeiro alvo, pula para o mais perto dele, e daí para o mais perto desse…
     { n: quantos pulos; d: a distância de cada pulo (1 = ao lado); p: o dano nos outros (0 igual, 1 um tier a menos, 2 cai um
     tier a cada pulo); ch: os primeiros pulos com o dano cheio; q: quem ('i' os inimigos, 'a' os aliados, 't' todos);
     pa: para em quem se esquivar }. A parede barra; ninguém leva duas vezes. */
  function cadeia(sc, de, alvo, sp) {
    const k = sp && sp.cad, out = [alvo]; if (!k || !alvo) return out;
    const lado = ladoDe(de), visto = new Set([alvo.id, de.id]); let a = alvo;
    for (let i = 0; i < k.n; i++) {
      const [ax, ay] = centro(a, sc); let b = null, md = 1e9;
      for (const t of sc.tokens) {
        if (t.prop || t.clone || visto.has(t.id) || (t.hidden && !isGM()) || (t.conds || []).includes('banido') || Espiritual.longe(t, sc) || Espiritual.naoAlcanca(de, t, sc)) continue;
        if (k.q !== 't' && (ladoDe(t) === lado) !== (k.q === 'a')) continue;
        const [bx, by] = centro(t, sc), vao = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) / sc.cell - (Math.max(1, a.size || 1) + Math.max(1, t.size || 1)) / 2, dd = Math.hypot(ax - bx, ay - by);
        if (vao > k.d - 1 + 0.45 || dd >= md || Walls.blocksMove(sc, ax, ay, bx, by)) continue;
        b = t; md = dd;
      }
      if (!b) break; out.push(b); visto.add(b.id); a = b;
    }
    return out;
  }
  // o tier do dano (ou da cura) neste alvo: na corrente, os outros podem levar menos
  function tierEm(pl, id) {
    const sp = pl.sp || {}, b = sp.d || sp.cu || 0, k = sp.cad, i = (pl.alvos || []).indexOf(id); if (!k || !b || i <= (k.ch || 0)) return b;
    return Math.max(1, b - (k.p === 2 ? i - (k.ch || 0) : k.p === 1 ? 1 : 0));
  }
  // (lote 550) os tiers a mais neste alvo, pelo "Fica melhor se…"
  const maisSe = (pl, de, t) => (pl.hab.se && de && t ? Condic.tiers(de, pl.hab.se, t) : 0);
  /* ---------------- o plano: quem pega, o que faz ---------------- */
  /* (lote 243) a cor do efeito (o elemento, o tipo de dano ou o dourado) e o combo da habilidade, para o plano e o pedido */
  const HEX = /^#[0-9a-f]{6}$/i;
  const COR_EL = { FOGO: '#f08a3c', AGUA: '#4d9be8', PEDRA: '#b08a63', GELO: '#9fe0f0', TROVAO: '#f2d64b', PLANTA: '#6fbf5a', VENTO: '#b8e6d0', LUZ: '#fff1b0', SOMBRAS: '#8a6fd1', PSI: '#e07ad8' };   // (sem o rules.js)
  function corDaHab(h) {
    if (HEX.test(h.cor || '')) return h.cor;                 // (lote 426) a cor que o mestre escolheu para a animação
    const R = window.TC && window.TC.rules, Hb = window.TC && window.TC.habilidades;
    if (h.el && R && R.ELEM_INFO && R.ELEM_INFO[h.el]) return R.ELEM_INFO[h.el].cor;
    if (h.el && COR_EL[h.el]) return COR_EL[h.el];
    if (h.proib && Hb) return Hb.COR_PROIBIDA;
    const td = Hb && (Hb.TDS || []).find(x => x[0] === h.td);
    return td ? td[2] : '#ffd27a';
  }
  function normCombo(c) {
    if (!c || typeof c !== 'object') return null;
    const o = { t: clamp(Math.round(Number(c.t) || 1), 1, 3) };
    if (typeof c.c === 'string' && COND_BY_ID[c.c]) o.c = c.c;
    if (typeof c.el === 'string' && /^[A-Z]{2,10}$/.test(c.el)) o.el = c.el;
    if (typeof c.txt === 'string' && c.txt.trim()) o.txt = c.txt.trim().slice(0, 160);
    return o.c || o.el ? o : null;
  }
  const ANIM_OK = /^[a-z]{3,10}$/;
  const extrasHab = h => { const o = { cor: corDaHab(h) }; if (typeof h.el === 'string') o.el = h.el; if (typeof h.td === 'string') o.td = h.td; if (typeof h.mk === 'string' && h.mk) o.mk = h.mk; const cb = normCombo(h.combo); if (cb) o.combo = cb; if (ANIM_OK.test(h.an || '')) o.an = h.an; if (h.cv) o.cv = h.cv; if (/^[sn]$/.test(h.tt || '')) o.tt = h.tt; if (h.se && h.se.length) { o.se = h.se; if (h.on) o.on = h.on; } return o; };
  /* (lote 399) A magia contra alguém (dano, condição com teste, empurrão, ilusão) espera o confronto: a animação sai
     quando o dado decide. Acertou: a magia chega no alvo. Errou: passa de raspão e "Desviou". Na área, uma vez só, quando
     o último dado sair, e a área cresce. Sem confronto (cura, bênção, zona sem dado): na hora, como sempre. */
  const hostil = sp => !!(sp && (sp.d || (sp.c || []).some(c => c[3] === 'a') || (sp.mv && sp.mv.k !== 'salta') || sp.lp || sp.il));
  const adiaFx = pl => !!(pl && pl.alvos && pl.alvos.length && hostil(pl.sp) && typeof Ataque !== 'undefined' && Ataque.disputar);
  function efeitoFinal(pl, esc) {
    const sc = Store.scene(), de = sc && sc.tokens.find(t => t.id === pl.de); if (!de || pl.fxFeito) return;
    pl.fxFeito = true;
    const res = (esc && esc.fxRes) || {}, ids = Object.keys(res);
    if (pl.area) efeito(de, pl, sc, null, { cs: 1 });
    else if (pl.sp && pl.sp.cad && ids.some(id => res[id])) efeito(de, pl, sc, null, { fora: ids.filter(id => !res[id]) });      // (lote 434)
    else if (ids.length === 1) efeito(de, pl, sc, null, res[ids[0]] ? {} : { er: 1 });
    else efeito(de, pl, sc, null, {});
    // quem resistiu: "Desviou" em cima dele (no aparelho do mestre)
    for (const id of ids) if (!res[id]) { const t = sc.tokens.find(x => x.id === id); if (t && App.floats) App.floats.push({ id: t.id, text: 'Desviou', c: '#cfe0ff', t0: performance.now() + 700, big: false, neg: false }); }
  }
  function efeito(de, pl, sc, quem, ex) {
    try {
      if (!sc || !de || !App.habFx) return;
      const [x0, y0] = centro(de, sc), cor = HEX.test(pl.hab.cor || '') ? pl.hab.cor : '#ffd27a';
      const alvo = pl.alvos.length === 1 && !pl.area ? sc.tokens.find(t => t.id === pl.alvos[0]) : null;
      const [x1, y1] = alvo ? centro(alvo, sc) : [pl.x, pl.y];
      const longe = Math.hypot(x1 - x0, y1 - y0) > sc.cell * 0.6;
      const Hb = window.TC && window.TC.habilidades;
      const an = ANIM_OK.test(pl.hab.an || '') ? pl.hab.an : Hb && Hb.animAuto ? Hb.animAuto({ sp: pl.sp }) : 'tiro', notas = OndasMusica.notasDe(de, pl.hab);
      const f = { x0, y0, x1: longe ? x1 : null, y1: longe ? y1 : null, r: pl.area && pl.sp && pl.sp.r ? Math.min(6, pl.sp.r) : 0, c: cor, an: notas && !pl.hab.an ? 'ondas' : an }; if (notas) f.nt = notas;      // (lote 518) a música sai em ondas, nas cores das notas
      if (pl.hab.cv && !ex && !pl.fxNoConf) f.dl = CartaFx.ESPERA;      // (lote 528) a carta aparece primeiro; o golpe dela vem logo depois
      if (ex && ex.cs) f.cs = 1;      // (lote 399) a área cresce
      if (ex && ex.er) {              // (lote 399) errou: a magia passa de raspão, um pouco para o lado do alvo
        const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, d = sc.cell * 0.95, lado = Math.random() < 0.5 ? 1 : -1;
        f.er = 1; f.x1 = x1 + Math.cos(ang) * d * lado; f.y1 = y1 + Math.sin(ang) * d * lado;
      }
      // (lote 434) a corrente: o primeiro golpe e, dele, o salto de alvo em alvo (no Trovão, cai o raio do céu no primeiro)
      if (pl.sp && pl.sp.cad && pl.alvos.length) {
        const l = pl.alvos.filter(id => !(ex && ex.fora && ex.fora.includes(id))).map(id => sc.tokens.find(t => t.id === id)).filter(Boolean).map(t => centro(t, sc).map(Math.round));
        if (l.length) { f.x1 = l[0][0]; f.y1 = l[0][1]; if (pl.hab.el === 'TROVAO') f.an = 'raioceu'; if (l.length > 1) f.cad = l.slice(1); }
      }
      // (lote 435) quem sai do chão (ou cai do céu) e a construção que sobe: a terra voa ali; na muralha, ao longo dela
      if (!pl.hab.an && pl.sp && pl.sp.inv && pl.sp.inv.ch && !Entradas.ehP(pl.sp.inv.ch)) { f.an = ChaoAberto.ANIM[pl.sp.inv.ch] || an; f.r = Math.max(1, (pl.sp.inv.tam || 1) * 0.75); if (f.x1 == null) { f.x1 = pl.x; f.y1 = pl.y; } }
      const obra = !pl.hab.an && ChaoAberto.obraDe(pl.sp);
      if (obra && obra !== 'domo') {
        f.an = 'erguer'; f.r = 0; f.c = { gelo: '#9fd8f4', sombra: '#5a3a7a', ossos: '#d8c8a0' }[obra] || '#a8845a'; let l = [[pl.x, pl.y]];
        if (Number.isFinite(pl.x2)) l = [0.1, 0.37, 0.63, 0.9].map(u => [pl.x + (pl.x2 - pl.x) * u, pl.y + (pl.y2 - pl.y) * u]); else if (pl.area && pl.area.k === 'line') { const d = pl.area.dir * Math.PI / 180, L = pl.area.r * sc.cell; l = [0.1, 0.37, 0.63, 0.9].map(u => [pl.area.x + Math.cos(d) * L * u, pl.area.y + Math.sin(d) * L * u]); } else if (pl.area) f.r = Math.min(4, pl.area.r);
        for (const [x, y] of l) { const q = Object.assign({}, f, { x1: Math.round(x), y1: Math.round(y) }); App.habFx.push(Object.assign({ t0: performance.now(), seed: Math.random() * 6 }, q)); if (isGM() && !de.hidden && typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(q, quem); }
        while (App.habFx.length > 48) App.habFx.shift(); Render.request(); return;
      }
      if (hostil(pl.sp) && f.x1 != null) { const se = Escudos.entre([x0, y0], [f.x1, f.y1]); if (se) { f.x1 = Math.round(se.x); f.y1 = Math.round(se.y); f.tk = undefined; } }      // (lote 510) o escudo no caminho: o efeito para na borda
      if (/^[A-Z]{3,8}$/.test(pl.hab.el || '')) f.el = pl.hab.el; if (pl.hab.td === 'forca') f.td = 'forca';      // (lote 304) o elemento muda a animação
      // (lote 322) a magia pelo portal (com "tiros e magias"): entra num círculo e sai pelo outro
      const via = longe && /^(tiro|flecha|faca|bola|pedra|raio|lanca|corrente|caveira|feixe|agulhas)$/.test(an) && typeof Especial !== 'undefined' ? Especial.viaPortal(sc, x0, y0, x1, y1) : null;
      if (via) {
        const f1 = Object.assign({}, f, { x1: via.a[0], y1: via.a[1], np: 1 }), f2 = Object.assign({}, f, { x0: via.b[0], y0: via.b[1] });
        App.habFx.push(Object.assign({ t0: performance.now(), seed: Math.random() * 6 }, f1));
        setTimeout(() => { App.habFx.push(Object.assign({ t0: performance.now(), seed: Math.random() * 6 }, f2)); if (isGM() && !de.hidden && typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f2, quem); Render.request(); }, 220);
        if (isGM() && !de.hidden && typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f1, quem);
        if (App.habFx.length > 48) App.habFx.shift(); Render.request(); return;
      }
      App.habFx.push(Object.assign({ t0: performance.now() + (f.dl || 0), seed: Math.random() * 6 }, f));
      // (lote 246) os jogadores também veem: o mestre põe no que publica (como os sinais); o token escondido não
      if (isGM() && !de.hidden && typeof Nuvem !== 'undefined' && Nuvem.fxHab) Nuvem.fxHab(f, quem);
      if (App.habFx.length > 48) App.habFx.shift();
      Render.request();
    } catch (e) { /* sem o efeito: segue */ }
  }
  // o alvo tem o combo? (a condição está nele; o elemento, o mestre confere)
  const temCombo = (cb, t) => !!(cb && cb.c && t && Array.isArray(t.conds) && t.conds.includes(cb.c));

  // (lote 542) kf: 1, cruzou o próprio rastro (um tier a mais); 2, o puxão é para o meio do círculo
  const forteDe = (sp, kf) => (sp && kf & 1 && (sp.d || sp.cu) ? Object.assign({}, sp, sp.d ? { d: Math.min(5, sp.d + 1) } : { cu: Math.min(5, sp.cu + 1) }) : sp);
  function planejar({ de, h, sp, x, y, alvo, x2, y2, fixo }) {
    const sc = Store.scene();
    const area = !fixo && sp.m === 'volta' || sp.f ? areaDe(sp, de, x, y, sc) : null;
    let alvos = [];
    if (fixo) alvos = sp.m === 'si' ? [] : fixo.alvos.map(id => Store.get('tokens', id)).filter(Boolean);
    else if (sp.m === 'alvo' && alvo) alvos = sp.cad ? cadeia(sc, de, alvo, sp) : [alvo];
    else if (area && (sp.d || sp.cu || (sp.sv && sp.sv.em !== 'si') || (sp.c || []).some(c => c[3] === 'a') || (sp.mv && sp.mv.k !== 'salta') || sp.lp || sp.il || (sp.tira || []).length || (typeof Especial !== 'undefined' && Especial.precisaAlvo(sp)))) alvos = dentro(area, sc, de, sp);
    if (sp.arm) alvos = [];      // (lote 432) a armadilha: nada acontece agora
    if (sp.arm && !(h.faixa && !isGM())) { Armadilhas.usar(de, h, sp, x, y); return; }
    const plano = { de: de.id, hab: Object.assign({ id: h.id, nome: h.nome, grau: h.grau || 1, texto: String(h.desc || '').split('\n')[0] }, h.man > 0 ? { man: h.man, hid: h.hid || h.id } : null, extrasHab(h)), sp, tt: h.tt, semConf: h.tt === 'n', x: Math.round(x), y: Math.round(y), area, alvos: alvos.map(t => t.id) };
    if (fixo && fixo.kf) { plano.hab.kf = fixo.kf; if (fixo.kf & 2) plano.org = [plano.x, plano.y]; }
    if (Number.isFinite(x2) && Number.isFinite(y2)) { plano.x2 = Math.round(x2); plano.y2 = Math.round(y2); }      // (lote 322) a saída do portal
    if (!(h.faixa && !isGM()) && !adiaFx(plano)) efeito(de, plano, sc);   // (lote 243) o tiro e o estouro no mapa (lote 317: com a faixa, quando o mestre aceitar; lote 399: contra alguém, depois do confronto)
    if (isGM()) return decidir(plano, null);
    // (lote 317) a faixa de custo: nada vale agora; tudo vai ao mestre, que escolhe o custo e aplica
    if (h.faixa) {
      const ok = typeof Nuvem !== 'undefined' && Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: de.id, hab: plano.hab, x: plano.x, y: plano.y, x2: plano.x2, y2: plano.y2, ex: sp.ex, alvos: plano.alvos, fx: h.faixa });
      UI.toast(ok ? `${h.nome}: o pedido foi ao mestre. Ele escolhe quanto custa (de ${h.faixa.min} a ${h.faixa.max} de ${h.faixa.b}).` : `${h.nome}: a mesa precisa estar no ar para pedir ao mestre.`, { key: 'hab-ped', long: true });
      if (!ok && typeof PainelBarras !== 'undefined' && PainelBarras.pendFaixa) PainelBarras.pendFaixa.delete(h.faixa.pid);
      return;
    }
    // o jogador: o que é só dele vale agora; o resto vai ao mestre
    const local = soMeu(plano, de);
    if (local) aplicar(plano, padrao(plano), { soLocal: true });
    // (lote 436) a que não pega ninguém (a zona, o gelo no lago…): o mestre só recebe para marcar o chão e mostrar a todos, sem janela
    if (!precisaMestre(plano) && !sp.inv && typeof Nuvem !== 'undefined' && Nuvem.usarHab) Nuvem.usarHab({ t: 'hab', de: de.id, hab: plano.hab, x: plano.x, y: plano.y, x2: plano.x2, y2: plano.y2, ex: sp.ex, alvos: [], so: 1 });
    if (precisaMestre(plano)) {
      const ok = typeof Nuvem !== 'undefined' && Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: de.id, hab: plano.hab, x: plano.x, y: plano.y, x2: plano.x2, y2: plano.y2, ex: sp.ex, alvos: plano.alvos });
      UI.toast(ok ? `${h.nome}: o pedido foi para o mestre.` : `${h.nome}: o mestre aplica na mesa (a cena precisa estar no ar).`, { key: 'hab-ped' });
    }
  }
  const soMeu = (pl, de) => !!(pl.sp.z || (pl.sp.inv && !pl.sp.inv.clone) || (pl.sp.c || []).some(c => c[3] === 's') || (pl.sp.mv && pl.sp.mv.k === 'salta'));
  const precisaMestre = pl => !!(pl.alvos.length || (pl.sp.inv && pl.sp.inv.clone) || pl.sp.ex || pl.sp.sv || pl.sp.eq);      // (lote 412: a sobrevida, o mestre dá)      // (lote 322: o efeito especial é do mestre)
  // precisa da janela: teste, dano ou cura em alguém, ou um pedido de jogador
  const precisaJanela = pl => !!(pl.alvos.length && (pl.sp.d || pl.sp.cu || (pl.sp.c || []).some(c => c[2] && c[3] === 'a') || pl.sp.lp || pl.sp.il || (pl.sp.tira || []).length || escolhas(pl.sp).length));
  /* (lote 195) a escolha: as condições marcadas com 'e' (o 5º campo) são opções, e o alvo leva só sp.um delas (1, se não
     disser) — a agulha cravada "num ponto à escolha". A janela traz marcadas as primeiras; marcar outra desmarca a mais antiga. */
  const escolhas = sp => (sp && sp.c || []).filter(c => c[3] === 'a' && c[4] === 'e').map(c => c[0]);
  const condsPadrao = sp => { const es = escolhas(sp), lim = Math.max(1, sp.pad || sp.um || 1);   // pad: quantas vêm marcadas (o Ponto Vital 2 deixa 2, mas começa com 1)
    return (sp.c || []).filter(c => c[3] === 'a' && (c[4] !== 'e' || es.indexOf(c[0]) < lim)).map(c => c[0]); };

  // o que vem marcado na janela
  function padrao(pl) {
    const sp = pl.sp, sc = Store.scene(), o = { zona: !!sp.z, inv: !!sp.inv, il: !!sp.il, mv: !!sp.mv && !pl.mvOff, ex: !!sp.ex, si: (sp.c || []).filter(c => c[3] === 's').map(c => c[0]), alvos: {} };
    for (const id of pl.alvos) {
      const t = sc.tokens.find(x => x.id === id);
      if (!t) continue;
      o.alvos[id] = { on: true, falhou: true, n: '', conds: condsPadrao(sp), lp: !!sp.lp };
    }
    return o;
  }

  /* ---------------- a janela Resolver (do mestre) ---------------- */
  // (lote 533) a sorte da habilidade (sp.dd): o dado decide antes de qualquer coisa. Não deu: nada acontece (o custo já foi)
  function sorte(pl, quem) {
    const dd = pl.sp.dd, de = Store.get('tokens', pl.de), nm = de ? nomeDe(de) : 'Alguém', segue = () => { pl.ddOk = true; decidir(pl, quem); }, regra = `tirar ${dd.n} ou mais em 1d${dd.d}`;
    if (document.querySelector('.scrim .modal')) { setTimeout(() => sorte(pl, quem), 600); return; }
    const fim = (n, deu) => { const tx = n == null ? (deu ? 'deu certo.' : 'não deu.') : `tirou ${n} em 1d${dd.d}, precisava de ${dd.n}: ${deu ? 'deu certo.' : 'não deu.'}`; try { if (Ext.roll) Ext.roll({ kind: 'aviso', titulo: pl.hab.nome, resumo: nm + ' ' + tx, tokenId: pl.de }); } catch (e) { console.error(e); } UI.toast(`${pl.hab.nome}: ${nm} ${tx}`, { key: 'sorte' }); if (deu) setTimeout(segue, 60); };
    UI.modal({ title: `${pl.hab.nome}: precisa de sorte`, focusPrimary: true, body: h('p', { class: 'modal-p', text: `${nm} precisa ${regra}.` }),
      actions: [{ label: 'Já rolou: não deu', run: () => fim(null, false) }, { label: 'Já rolou: deu certo', run: () => fim(null, true) }, { label: 'Rolar 1d' + dd.d, kind: 'primary', run: () => { const n = 1 + Math.floor(Math.random() * dd.d); fim(n, n >= dd.n); } }] });
  }
  function decidir(pl, quem) {
    if (pl && pl.sp && pl.sp.dd && !pl.ddOk && isGM()) return sorte(pl, quem);
    if (!precisaJanela(pl) && !quem) return aplicar(pl, padrao(pl));
    if (quem) return pedidoGrande(pl, quem);   // (lote 245) o pedido do jogador: grande, na cara do mestre
    if (janelaAberta) { fila.push({ pl, quem }); UI.toast(`Mais uma habilidade esperando: ${pl.hab.nome}.`, { key: 'hab-fila' }); return; }
    abrirJanela(pl, quem);
  }
  /* (lote 245) O pedido do jogador, GRANDE: uma faixa no meio da tela, como a da vez — o retrato, "Dain pede", o nome
     da habilidade bem grande, o texto, e dois botões enormes: Aceitar (abre a janela de resolver, ou aplica) e Recusar.
     Fica até o mestre decidir (não some sozinha), com som. Mais de um pedido: um de cada vez. */
  const filaGrande = [];
  let grandeAberto = null;
  function pedidoGrande(pl, quem) {
    if (grandeAberto || janelaAberta) { filaGrande.push({ pl, quem }); return; }
    const sc = Store.scene(), de = sc && sc.tokens.find(t => t.id === pl.de);
    if (!de) return proximoGrande();
    const jog = (Store.S.players || []).find(p => p.id === quem), quemN = nomeDe(de) + (jog && jog.name && jog.name !== nomeDe(de) ? ' (' + jog.name + ')' : '');
    const fim = () => { if (grandeAberto) grandeAberto.remove(); grandeAberto = null; document.removeEventListener('keydown', tecla, true); };
    // (lote 317) a faixa de custo: a barrinha (e o número) para o mestre escolher quanto custa
    const cf = pl.fx ? campoCusto(pl.fx, capDe(de, pl.fx)) : null;
    const cfs = pl.fx && Array.isArray(pl.fx.mais) ? pl.fx.mais.map(f => campoCusto(f, capDe(de, f))) : [];      // (lote 330) a faixa de cada outra barra
    const responde = ok => { if (pl.fx && typeof Nuvem !== 'undefined' && Nuvem.custoHab) Nuvem.custoHab({ para: quem, pid: pl.fx.pid, ok, v: ok && cf ? cf.valor() : 0, vs: ok ? cfs.map(c => c.valor()) : [] }); };
    const aceitar = () => {
      if (cf && cf.falta) return;
      responde(true);
      if (cf && !pl.soTexto && !adiaFx(pl)) try { efeito(de, pl, sc); } catch (e) { /* sem o efeito */ }
      if (cf) try { if (typeof Chat !== 'undefined' && Chat.sistema) Chat.sistema(`${quemN} usa ${pl.hab.nome}: custa ${[cf.valor() + ' de ' + pl.fx.b].concat(cfs.map((c, k) => c.valor() + ' de ' + pl.fx.mais[k].b)).join(' e ')}.`); } catch (e) { /* sem chat */ }
      fim();
      if (pl.aoAceitar) { try { pl.aoAceitar(); } catch (e) { console.error(e); } proximoGrande(); return; }      // (lote 441)
      if (pl.soTexto) { UI.toast(`${pl.hab.nome}: aceito. Faça à mão o que ela pede.`, { key: 'hab-ped' }); try { if (typeof Chat !== 'undefined' && Chat.sistema) Chat.sistema(`O mestre aceitou: ${quemN} usa ${pl.hab.nome}.`); } catch (e) { /* sem chat */ } proximoGrande(); return; }
      if (precisaJanela(pl)) abrirJanela(pl, quem); else { aplicar(pl, padrao(pl)); proximoGrande(); }
    };
    const recusar = () => { responde(false); fim(); UI.toast(`${pl.hab.nome}: recusado.`, { key: 'hab-ped' }); proximoGrande(); };
    const tecla = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); recusar(); } };
    const kit = UI.kit || {}, av = kit.tokenAvatar ? kit.tokenAvatar(de, 96) : null;
    const box = h('div', { class: 'pedg', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': `${quemN} pede para usar ${pl.hab.nome}` },
      h('div', { class: 'pedg-f', style: { '--pedg-c': HEX.test(pl.hab.cor || '') ? pl.hab.cor : '#ffd27a' } },
        av ? h('span', { class: 'pedg-av' }, av) : null,
        h('div', { class: 'pedg-tx' },
          h('span', { class: 'pedg-k', text: quemN + ' pede para usar' }),
          h('span', { class: 'pedg-n', text: pl.hab.nome }),
          pl.hab.texto ? h('span', { class: 'pedg-d', text: pl.hab.texto.length > 220 ? pl.hab.texto.slice(0, 217) + '…' : pl.hab.texto }) : null,
          pl.alvos && pl.alvos.length ? h('span', { class: 'pedg-d', text: 'Em: ' + pl.alvos.map(id => nomeDe(sc.tokens.find(t => t.id === id))).join(', ') }) : null,
          filaGrande.length ? h('span', { class: 'pedg-q', text: `+${filaGrande.length} esperando` }) : null,
          pl.extra || null, cf ? cf.el : null, ...cfs.map(c => c.el),
          h('div', { class: 'pedg-b' },
            h('button', { type: 'button', class: 'pedg-sim', onclick: aceitar, disabled: !!((cf && cf.falta) || cfs.some(c => c.falta)), text: (cf && cf.falta) || cfs.some(c => c.falta) ? 'Falta ' + (cf && cf.falta ? pl.fx.b : pl.fx.mais[cfs.findIndex(c => c.falta)].b) : pl.soTexto ? '✔ Aceitar' : '✔ Aceitar e resolver' }),
            h('button', { type: 'button', class: 'pedg-nao', onclick: recusar, text: '✖ Recusar' })))));
    (document.querySelector('#stage') || document.body).appendChild(box);
    grandeAberto = box;
    document.addEventListener('keydown', tecla, true);
    try { box.querySelector('.pedg-sim').focus(); } catch (e) { /* sem foco */ }
    try { if (typeof Som !== 'undefined' && Som.tocar) Som.tocar('sua'); const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) S0.tocar('revela'); } catch (e) { /* sem som */ }
  }
  /* (lote 317) a faixa de custo: quanto da barra o token tem agora, e o campo (a barrinha de arrastar e o número para
     digitar; acima do que ele tem fica bloqueado) → { el, valor(), falta } */
  function capDe(t, fx) {
    const nm = String(fx.b || '').trim().toLowerCase(), b = (t.bars || []).find(x => x && String(x.n || '').trim().toLowerCase() === nm);
    return b ? Math.max(0, Math.floor(Number(b.v) || 0)) : fx.max;
  }
  function campoCusto(fx, tem) {
    const cap = Math.min(fx.max, tem), falta = cap < fx.min;
    const sug = fx.sug == null ? null : Math.max(fx.min, Math.min(fx.max, fx.sug));      // (lote 567) o que a carta sugere
    let v = falta ? fx.min : sug != null ? Math.min(sug, cap) : Math.round((fx.min + cap) / 2);
    const num = h('input', { type: 'number', class: 'in num pedg-cn', min: fx.min, max: falta ? fx.min : cap, step: 1, value: v, disabled: falta, 'aria-label': 'Custo em ' + fx.b });
    const bar = h('input', { type: 'range', class: 'pedg-cr', min: fx.min, max: fx.max, step: 1, value: v, disabled: falta, 'aria-label': 'Custo em ' + fx.b + ', de ' + fx.min + ' a ' + fx.max });
    const pinta = () => { const p = fx.max > fx.min ? (Math.min(cap, fx.max) - fx.min) / (fx.max - fx.min) * 100 : 100; bar.style.setProperty('--ok', Math.max(0, p) + '%'); };
    const por = n => { n = Math.round(Number(n)); if (!isFinite(n)) n = v; v = Math.max(fx.min, Math.min(falta ? fx.min : cap, n)); num.value = v; bar.value = v; };
    bar.oninput = () => por(bar.value); num.oninput = () => { if (num.value !== '') por(num.value); }; num.onchange = () => por(num.value);
    pinta();
    const el = h('div', { class: 'pedg-custo' },
      h('span', { class: 'pedg-ck', text: `Quanto custa? De ${fx.min} a ${fx.max} de ${fx.b}` }), sug == null ? null : h('span', { class: 'pedg-sug', text: `Sugerido pela carta: ${sug}` }),
      h('div', { class: 'pedg-cl' }, h('span', { text: String(fx.min) }), bar, h('span', { text: String(fx.max) }), num),
      cap < fx.max ? h('span', { class: 'pedg-cx', text: falta ? `Tem só ${tem} de ${fx.b}: não dá nem o mínimo.` : `Acima de ${cap} fica bloqueado: tem só ${tem} de ${fx.b}.` }) : null);
    return { el, valor: () => v, falta };
  }
  function proximoGrande() { const p = filaGrande.shift(); if (p) setTimeout(() => pedidoGrande(p.pl, p.quem), 120); }
  function fimJanela() { janelaAberta = false; const prox = fila.shift(); if (prox) setTimeout(() => abrirJanela(prox.pl, prox.quem), 60); else proximoGrande(); }
  /* (lote 355) A habilidade em um alvo pela tela do confronto. O resultado aplica direto:
     - venceu: o alvo falhou (sofre as condições, o empurrão…). O dano tier, se não foi escrito, vem pela janela do dano;
     - perdeu: o alvo resistiu (nada nele).
     O que é da habilidade inteira (a zona, a invocação, as condições em quem usou) entra uma vez, quando acaba o último alvo. */
  function confrontoHab(pl, quem, esc, id) {
    const sc = Store.scene(), de = sc.tokens.find(t => t.id === pl.de), t = sc.tokens.find(x => x.id === id), e = esc.alvos[id];
    if (!de || !t || !e) return;
    const voltar = () => abrirJanela(pl, quem, esc);
    const sp = pl.sp, anim = sp.d ? 'impacto' : null;
    const ok = Ataque.disputar(de, t, { modo: 'hab', nome: pl.hab.nome, an: anim, aoCancelar: voltar, aoFim: r => {
      e.disp = `${r.venceu ? nomeDe(de) : nomeDe(t)} venceu (${r.a} × ${r.b})`;
      e.falhou = !!r.venceu; e.feito = true; if (!r.venceu && t.id !== de.id) setTimeout(() => Empurrao.esquivou([t.id], tokC(de, Store.scene())), 300);      // (lote 459)
      // (lote 434) a corrente que para em quem se esquiva: os próximos ficam de fora
      if (sp.cad && sp.cad.pa && !r.venceu) for (const x of pl.alvos.slice(pl.alvos.indexOf(id) + 1)) if (esc.alvos[x] && !esc.alvos[x].feito) { esc.alvos[x].on = false; esc.alvos[x].disp = 'A corrente parou antes'; }
      const resto = pl.alvos.filter(x => x !== id && esc.alvos[x] && esc.alvos[x].on && !esc.alvos[x].feito);
      const ultimo = !resto.length;
      // (lote 399) a animação sai agora, com o dado decidido (na área: quando o último dado sair)
      pl.fxNoConf = true; esc.fxRes = esc.fxRes || {}; esc.fxRes[id] = !!r.venceu;
      if (adiaFx(pl) && ultimo) setTimeout(() => efeitoFinal(pl, esc), 250);
      const so = Object.assign({}, esc, { alvos: {} });
      for (const k of pl.alvos) if (esc.alvos[k]) so.alvos[k] = Object.assign({}, esc.alvos[k], { on: false });
      if (!ultimo) Object.assign(so, { zona: false, inv: false, il: false, si: [], svSi: false });
      const aplicarAgora = n => {
        if (r.venceu) so.alvos[id] = Object.assign({}, e, { on: true, n: n != null ? n : e.n });
        if (r.venceu || ultimo) aplicar(pl, so);
        e.on = false;
        if (ultimo) fimJanela(); else voltar();
      };
      // o dano tier que não foi escrito: a janela do dano (a mesma das armas), com as defesas do alvo
      if (r.venceu && sp.d && !(Number(String(e.n).replace(',', '.')) > 0) && typeof Luta !== 'undefined' && Luta.ataque) {
        Luta.ataque([t], { dano: '', semEf: true, nome: pl.hab.nome, titulo: `${nomeDe(de)} → ${nomeDe(t)} · Dano tier ${ROM[Math.min(5, tierEm(pl, id) + maisSe(pl, de, t))]}`,
          depois: () => aplicarAgora(''), aoCancelar: () => aplicarAgora('') });
      } else aplicarAgora(null);
    } });
    if (!ok) voltar();
  }
  function abrirJanela(pl, quem, esc0) {
    const sc = Store.scene(), de = sc.tokens.find(t => t.id === pl.de), sp = pl.sp, esc = esc0 || padrao(pl);
    if (!de) return;
    janelaAberta = true;
    if (!esc0 && pl.tt === 's' && isGM() && pl.alvos.length === 1 && Ataque.disputar && pl.alvos[0] !== de.id) return confrontoHab(pl, quem, esc, pl.alvos[0]);      // (lote 527) a carta com teste: direto no confronto
    const linhas = [], tierTxt = sp.d ? 'Dano tier ' + ROM[sp.d] : sp.cu ? 'Cura tier ' + ROM[sp.cu] : '';
    const condTxt = id => (COND_BY_ID[id] || {}).n || id;
    const temTeste = (sp.c || []).find(c => c[2] && c[3] === 'a');
    for (const id of pl.alvos) {
      const t = sc.tokens.find(x => x.id === id), e = esc.alvos[id];
      if (!t || !e) continue;
      const ms = maisSe(pl, de, t), cbOk = temCombo(pl.hab.combo, t), tierT = (cbOk || ms) && (sp.d || sp.cu) ? (sp.d ? 'Dano tier ' : 'Cura tier ') + ROM[Math.min(5, tierEm(pl, id) + ms + (cbOk ? pl.hab.combo.t : 0))] + (cbOk ? ' (combo)' : ' (melhor)') : sp.cad && tierTxt ? (sp.d ? 'Dano tier ' : 'Cura tier ') + ROM[tierEm(pl, id)] : tierTxt;
      const nIn = tierTxt ? h('input', { class: 'in num ha-n', type: 'number', min: 0, max: 999, step: 1, placeholder: tierT, value: e.n || '', 'aria-label': tierTxt + ' em ' + nomeDe(t), oninput: ev => { e.n = ev.target.value; } }) : null;
      const res = h('span', { class: 'ha-res', text: e.disp || '' });
      // (lote 355) o Confronto: a mesma tela nova das armas (quem usou × o alvo). Venceu: aplica direto neste alvo
      // (com o dano: a janela do dano, se não estiver escrito); perdeu: o alvo resistiu. Volta para a janela se faltar alvo.
      const disp = !pl.semConf && typeof Ataque !== 'undefined' && Ataque.disputar ? h('button', { type: 'button', class: 'btn sm ha-disp', id: 'ha-conf-' + id, text: e.feito ? 'Feito' : 'Confronto', disabled: !!e.feito,
        title: `Abre o confronto: ${nomeDe(de)} × ${nomeDe(t)}`, onclick: () => confrontoHab(pl, quem, esc, id) }) : null;
      const teste = temTeste ? h('div', { class: 'ha-teste' },
        h('span', { class: 'ha-tl', text: 'Teste de ' + NOME_TESTE[temTeste[2]] + ':' }),
        ...(ATR_TESTE[temTeste[2]] || []).map(k => (Fichas.podeRolar && Fichas.podeRolar(t) ? h('button', { type: 'button', class: 'btn ghost sm', text: 'Rolar ' + k, onclick: () => {
          const r = Fichas.rolar(t, k, Fichas.fixaPadrao(t));
          res.textContent = r && r.ok !== false && r.total != null ? `${k}: ${r.total}` : (r && r.error) || 'Não deu para rolar.';
        } }) : null)),
        res,
        h('label', { class: 'cl-op' }, h('input', { type: 'radio', name: 'ha-t-' + id, checked: e.falhou, onchange: () => { e.falhou = true; } }), h('span', { text: 'Falhou' })),
        h('label', { class: 'cl-op' }, h('input', { type: 'radio', name: 'ha-t-' + id, checked: !e.falhou, onchange: () => { e.falhou = false; } }), h('span', { text: 'Passou' }))) : null;
      const todasC = (sp.c || []).filter(c => c[3] === 'a').map(c => c[0]);
      const cs = todasC.length ? h('div', { class: 'ha-conds' }, ...todasC.map(cid => h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: e.conds.includes(cid), onchange: ev => {
        e.conds = ev.target.checked ? e.conds.concat(cid) : e.conds.filter(x => x !== cid);
        // (lote 195) a escolha: passou do limite, a mais antiga sai (e a caixa dela desmarca)
        const es = escolhas(sp);
        if (ev.target.checked && es.includes(cid)) {
          const lim = Math.max(1, sp.um || 1), marcadas = e.conds.filter(x => es.includes(x));
          if (marcadas.length > lim) { const sai = marcadas[0]; e.conds = e.conds.filter(x => x !== sai); const cx = ev.target.closest('.ha-conds').querySelector(`input[data-cid="${sai}"]`); if (cx) cx.checked = false; }
        }
      }, 'data-cid': cid }), h('span', { text: (escolhas(sp).includes(cid) ? '◇ ' : '') + condTxt(cid) + ((sp.c.find(c => c[0] === cid) || [])[1] ? ' (' + sp.c.find(c => c[0] === cid)[1] + ' t)' : '') })))) : null;
      linhas.push(h('div', { class: 'ha-alvo' },
        h('label', { class: 'cl-op ha-nome' }, h('input', { type: 'checkbox', checked: e.on, onchange: ev => { e.on = ev.target.checked; } }), h('b', { text: nomeDe(t) })),
        cbOk ? h('span', { class: 'ha-combo', text: '✦ Combo! +' + pl.hab.combo.t + ' tier' + (pl.hab.combo.txt ? ' — ' + pl.hab.combo.txt : ''), title: 'O alvo tem ' + ((COND_BY_ID[pl.hab.combo.c] || {}).n || pl.hab.combo.c) }) : null,
        ms ? h('span', { class: 'ha-combo', 'data-se': ms, text: 'Fica melhor: +' + ms + ' tier' + (sp.d || sp.cu ? ' (tier ' + ROM[Math.min(5, tierEm(pl, id) + ms + (cbOk ? pl.hab.combo.t : 0))] + ')' : '') }) : null,
        disp, temTeste ? null : (e.disp ? h('span', { class: 'ha-res', text: e.disp }) : null), nIn, teste, cs,
        sp.lp ? h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: e.lp, onchange: ev => { e.lp = ev.target.checked; } }), h('span', { text: 'Tirar as condições ruins' })) : null));
    }
    const extra = [];
    if (hostil(sp) && isGM()) for (const s of Escudos.protege(centro(de, sc), pl.alvos.map(id => sc.tokens.find(t => t.id === id)).filter(Boolean))) extra.push(h('button', { type: 'button', class: 'btn ha-esc', 'data-esc': s.e.id, title: 'Você decide o dano da batida e o que acontece com o escudo', onclick: () => Escudos.bateu({ e: s.e.id, x: s.x, y: s.y, an: s.an, tp: /explos|pancada/.test(pl.hab.an || '') ? 3 : /corte|lamina/.test(pl.hab.an || '') ? 2 : 1, c: /^#[0-9a-f]{6}$/i.test(pl.hab.cor || '') ? pl.hab.cor : '#5ab8ff', el: pl.hab.el || '', nome: pl.hab.nome || 'A habilidade', de: de.id, ids: s.ids }) }, `Bater em: ${Escudos.nome(s.e)} (protege ${s.ids.map(id => nomeDe(sc.tokens.find(t => t.id === id))).join(', ')})`));      // (lote 510)
    if (sp.z) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: esc.zona, onchange: ev => { esc.zona = ev.target.checked; } }), h('span', { text: `Pôr a zona ${(FX.P[sp.z.fx] || {}).n || sp.z.fx} (${sp.z.t} turno${sp.z.t === 1 ? '' : 's'})` })));
    if (sp.sv) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', id: 'ha-sv', checked: esc.sv !== false, onchange: ev => { esc.sv = ev.target.checked; } }), h('span', { text: 'Dar a sobrevida: ' + (sp.sv.k === 'p' ? sp.sv.v + '% da Vida máxima' : sp.sv.v) + ({ si: ' em ' + nomeDe(de), alvos: ' nos alvos marcados', ambos: ' em ' + nomeDe(de) + ' e nos alvos marcados' }[sp.sv.em] || '') + (sp.sv.dur > 0 ? ' (' + sp.sv.dur + ' rodadas)' : sp.sv.dur < 0 ? ' (até o fim do combate)' : '') })));      // (lote 412)
    if (sp.inv) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: esc.inv, onchange: ev => { esc.inv = ev.target.checked; } }), h('span', { text: sp.inv.clone ? `Pôr ${sp.inv.n} clone${sp.inv.n === 1 ? '' : 's'} de ${nomeDe(de)} (${sp.inv.t} turnos)` : `Pôr ${sp.inv.n} × ${sp.inv.nome} (${sp.inv.sf ? 'até cair' : sp.inv.t + ' turnos'})` })));
    if (sp.inv && !sp.inv.clone && isGM()) extra.push(Entradas.campo('ha-ent', 'Por onde ela entra (só desta vez)', esc.invCh === undefined ? sp.inv.ch || '' : esc.invCh, k => { esc.invCh = k; }));      // (lote 470)
    // (lote 199) a ilusão do Feiticeiro: um token ao lado de quem falhou, que só ele (o dono dele) e o mestre veem
    if (sp.il) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: esc.il, onchange: ev => { esc.il = ev.target.checked; } }), h('span', { text: `Pôr a ilusão: ${sp.il.copia ? (sp.il.n || 1) + ' cópia' + ((sp.il.n || 1) === 1 ? '' : 's') + ' de ' + nomeDe(de) : sp.il.nome} ao lado de quem falhou (só ele vê, ${sp.il.t || 1} turno${(sp.il.t || 1) === 1 ? '' : 's'})` })));
    if ((sp.tira || []).length) extra.push(h('div', { class: 'ha-nota', text: `Sai dos alvos: ${sp.tira.map(condTxt).join(', ')}.` }));
    // (lote 459) o que empurra ou puxa: o painel sempre pergunta quem, quanto e para onde, logo depois de aplicar
    if (sp.mv && pl.mvOff) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', id: 'ha-mv', checked: !!esc.mv, onchange: ev => { esc.mv = ev.target.checked; } }), h('span', { text: 'Arremessar quem levou (você escolhe quanto e para onde)' })));
    if (sp.mv && !pl.mvOff) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', id: 'ha-mv', checked: esc.mv, onchange: ev => { esc.mv = ev.target.checked; } }), h('span', { text: { empurra: 'Empurrar (você escolhe quem, quanto e para onde)', puxa: 'Puxar (você escolhe quem, quanto e para onde)', salta: `${nomeDe(de)} vai até o lugar`, troca: 'Trocar de lugar' }[sp.mv.k] })));
    for (const cid of (sp.c || []).filter(c => c[3] === 's').map(c => c[0])) extra.push(h('label', { class: 'cl-op' }, h('input', { type: 'checkbox', checked: esc.si.includes(cid), onchange: ev => { esc.si = ev.target.checked ? esc.si.concat(cid) : esc.si.filter(x => x !== cid); } }), h('span', { text: `${condTxt(cid)} em ${nomeDe(de)}` })));
    const fechar = fimJanela;
    UI.modal({
      title: `${pl.hab.nome}${pl.hab.grau > 1 ? ' (nível ' + pl.hab.grau + ')' : ''}${/^arm:/.test(pl.hab.id || '') ? '' : ' — ' + nomeDe(de)}`,
      cls: 'ha-janela',
      body: h('div', { class: 'ha-box' },
        quem ? h('p', { class: 'ha-ped', text: `Pedido de ${(playerById(quem) || {}).name || 'um jogador'}.` }) : null,
        pl.hab.texto ? h('p', { class: 'ha-txt', text: pl.hab.texto }) : null,
        pl.hab.se && pl.hab.on && pl.hab.on.length ? h('div', { class: 'ha-se' }, h('b', { text: 'Fica melhor agora' }), ...Condic.textos(pl.hab.se, pl.hab.on).map(x => h('p', { text: x }))) : null,
        pl.hab.combo && pl.hab.combo.el ? h('p', { class: 'ha-nota', text: `Combo: +${pl.hab.combo.t} tier se o alvo estiver com ${(((window.TC && TC.rules && TC.rules.ELEM_INFO) || {})[pl.hab.combo.el] || {}).nome || pl.hab.combo.el} (confira e some na mão)${pl.hab.combo.txt ? ' — ' + pl.hab.combo.txt : ''}.` }) : null,
        linhas.length ? h('div', { class: 'ha-alvos' }, ...linhas) : h('p', { class: 'ha-vazio', text: 'Nenhum alvo na área.' }),
        extra.length ? h('div', { class: 'ha-extra' }, ...extra) : null,
        tierTxt ? h('p', { class: 'ha-nota', text: `${tierTxt}: escreva quanto foi em cada alvo (vazio não muda a Vida).` }) : null),
      actions: [{ label: quem ? 'Recusar' : 'Cancelar', run: () => { fechar(); } }, { label: 'Aplicar', kind: 'primary', run: () => { aplicar(pl, esc); fechar(); } }],
      onCancel: fechar,
    });
  }

  /* (lote 199) A ilusão: n tokens colados em quem foi iludido, que somem com os turnos (inv) e que só ele vê (il: o id
     dele). A cópia (Dois de Você) tem o nome, a cor e a imagem de quem usou; a criatura (Miragem), o nome da habilidade,
     sem o nome à mostra. Fica do mestre (sem dono): o iludido não a mexe. */
  function ilusaoEm(sc, de, alvo, il, vez) {
    const n = clamp(il.n || 1, 1, 4), cell = sc.cell, tam = il.copia ? Math.max(0.5, Math.min(2, de.size || 1)) : (il.tam || 1), [ax, ay] = centro(alvo, sc);
    const dist = meio(alvo, sc) + tam * cell / 2 + cell * 0.1;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU - Math.PI / 4;
      const [sx, sy] = snapPt(sc, ax + Math.cos(ang) * dist - tam * cell / 2, ay + Math.sin(ang) * dist - tam * cell / 2, false, 1);
      const o = il.copia ? { name: tokName(de).slice(0, 40), color: de.color, img: de.img || null, shape: de.shape, showName: de.showName !== false } : { name: String(il.nome || 'Ilusão').slice(0, 40), color: il.cor || '#B07FD8', showName: false };
      Store.add('tokens', newToken(sc, clamp(sx, 0, sc.cols * cell - tam * cell), clamp(sy, 0, sc.rows * cell - tam * cell), Object.assign(o, { size: tam, owner: null,
        bars: barDefaults().map(b => Object.assign({}, b, { on: false })), barVis: 'none', vis: { on: false, range: 0, dark: 0 }, il: alvo.id, inv: { d: clamp(il.t || 1, 1, 20), at: vez ? vez.id : null, de: de.id } })));
    }
  }

  /* ---------------- aplicar: um passo de desfazer ---------------- */
  /* (lote 296) As marcas da batalha que a habilidade deixa no chão (desenhos travados, k 'marca'): o fogo e o trovão
     queimam; o gelo congela; a pedra e o golpe de Força abrem cratera; o dano de Força ou Híbrido em alguém deixa sangue
     embaixo dele. O mestre limpa pelo botão direito no mapa ("Limpar as marcas da batalha"). */
  function marcasDaHab(sc, pl, esc) { if (typeof Marcas !== 'undefined') Marcas.daHab(sc, pl, esc); }      // (lote 299: o toque no mundo, em 10i3-marcas.js)
  // (lote 412) quem ganha a sobrevida da habilidade: quem usa (si, ambos) e os alvos marcados (alvos, ambos)
  function quemGanhaSv(pl, esc) {
    const sv = pl.sp && pl.sp.sv, out = [];
    if (!sv || esc.sv === false) return out;
    if (sv.em !== 'alvos' && esc.svSi !== false) out.push(pl.de);
    if (sv.em !== 'si') for (const id of pl.alvos || []) { const e = esc.alvos && esc.alvos[id]; if (e && e.on && !out.includes(id)) out.push(id); }
    return out;
  }
  function darSobrevida(id, sv, modo) {
    const t = Store.get('tokens', id), vida = t && barraDaVida(t.bars);
    if (!vida) return;
    const val = sv.k === 'p' ? Math.max(1, Math.round((Number(vida.m) || 0) * sv.v / 100)) : sv.v, x0 = barX(vida), x = modo === 'maior' ? Math.max(x0, val) : x0 + val;
    Store.upd('tokens', id, { bars: t.bars.map(b => (b === vida ? barWith(b, { x }) : b)), svd: sv.dur > 0 ? { r: sv.dur } : sv.dur < 0 ? { c: 1 } : undefined });
  }
  // (lote 412) os atributos da invocação: os próprios, ou os de quem invoca (cada um de um atributo dele, com a %)
  function atrDaInvocacao(inv, de, fonte) {
    const a = inv && inv.atr; if (!a) return null;
    let out = {};
    if (a.k === 'proprio') out = Object.assign({}, a.v);
    else {
      const l = (typeof Fichas !== 'undefined' && Fichas.atributosTodos && Fichas.atributosTodos(de)) || [], col = fonte === 'base' ? 3 : 2;
      out = window.TC.habilidades.herdados(a, k => { const r = l.find(x => x[0] === k); return r ? r[col] : 0; });
    }
    return Object.keys(out).length ? out : null;
  }
  /* (lote 594) Os atributos herdados, de novo: a invocação já em campo fica com os números de quando chegou. O mestre refaz com a ficha
     de agora (e com a habilidade de agora), contando ou não o equipamento. → true se refez */
  const linhaAtr = a => 'Atributos: ' + Object.keys(a).map(k => k + ' ' + a[k]).join(', ');
  function herdaDe(t) {
    const v = t && t.inv, l = v && v.h && v.pc && Fichas.get(v.pc), Hb = window.TC.habilidades, C = window.TC.cartas; if (!l) return null;
    const x = Hb.norm((Array.isArray(l.ficha && l.ficha.habilidades) ? l.ficha.habilidades : []).find(y => y && y.id === v.h)), de = Store.get('tokens', v.de) || Store.scene().tokens.find(k => k.char === v.pc && !k.inv); let sp = x && x.sp; if (!sp || !de) return null;
    if (v.lv && x.ct && C) sp = C.crescer(x.ct, JSON.parse(JSON.stringify(sp)), v.lv); return sp.inv && sp.inv.atr && sp.inv.atr.k === 'jogador' ? { inv: sp.inv, de } : null;
  }
  function refazAtr(id, af) {
    const t = Store.get('tokens', id), o = isGM() && herdaDe(t), a = o && atrDaInvocacao(o.inv, o.de, af === 'b' ? 'base' : 'total'); if (!a) return false;
    const n = String(t.notes || ''), nl = /^Atributos: .*$/m.test(n) ? n.replace(/^Atributos: .*$/m, linhaAtr(a)) : n;
    Store.tx('Atributos da invocação', () => Store.upd('tokens', id, { atr: a, notes: nl, inv: Object.assign({}, t.inv, { af }) })); return true;
  }
  const TIPO_ATK = { corpo: 'corpo a corpo', dist: 'à distância', magia: 'mágico' };
  const atkTxt = l => (l || []).map(t => `${t.n} (${TIPO_ATK[t.k] || t.k}, ${t.a}, Dano tier ${ROM[t.dn]}${t.al ? ', até ' + t.al : ''})`).join(' · ');
  function aplicar(pl, esc, o = {}) {
    if (pl && pl.sp && pl.sp.arm) { const d0 = Store.get('tokens', pl.de); if (d0) Armadilhas.por(d0, pl.hab, pl.sp, pl.x, pl.y); return; }      // (lote 432)
    // (lote 407) o dano da habilidade em quem tem sobrevida: o mestre escolhe onde desconta (uma vez, para todos)
    if (!o.sobreOk && !o.soLocal && isGM() && pl && pl.sp && pl.sp.d && esc && esc.alvos) {
      const casos = [];
      for (const id of pl.alvos || []) { const e = esc.alvos[id], t = Store.get('tokens', id), n = e && e.on ? Math.round(Number(String(e.n).replace(',', '.')) || 0) : 0, vida = t && barraDaVida(t.bars); if (vida && n > 0 && barX(vida) > 0) casos.push({ nome: tokName(t), x: barX(vida), d: n }); }
      if (casos.length) { pedirSobrevida(casos, () => aplicar(pl, esc, Object.assign({}, o, { sobreOk: true })), (pl.hab && pl.hab.nome ? pl.hab.nome + ': ' : '') + 'descontar onde?'); return; }
    }
    // (lote 524) o criador já disse se conta o equipamento: não pergunta
    { const a = pl && pl.sp && pl.sp.inv && pl.sp.inv.atr; if (a && a.k === 'jogador' && a.fo && !pl.atrF) pl.atrF = a.fo === 'b' ? 'base' : 'total'; }
    // (lote 412) a invocação com atributos herdados: com o equipamento ou só a ficha? (pergunta a quem aplica, uma vez)
    if (esc && esc.inv !== false && pl && pl.sp && pl.sp.inv && pl.sp.inv.atr && pl.sp.inv.atr.k === 'jogador' && !pl.atrF) {
      const d0 = Store.get('tokens', pl.de);
      if (d0 && typeof Fichas !== 'undefined' && Fichas.atributosDeDano && Fichas.atributosDeDano(d0).length) {
        UI.modal({ title: `${pl.hab.nome}: os atributos de ${nomeDe(d0)}`, body: h('div', null, h('p', { text: `${pl.sp.inv.nome || 'A invocação'} herda os atributos de quem invoca. Quais valem agora?` }), ...[['Só os da ficha', 'base'], ['Com o equipamento', 'total']].map(([n, f]) => h('p', { class: 'note' }, h('b', { text: n + ': ' }), Object.entries(atrDaInvocacao(pl.sp.inv, d0, f) || {}).map(([k, v]) => k + ' ' + v).join(', ')))),
          actions: [{ label: 'Só os da ficha (sem equipamento)', run: () => { pl.atrF = 'base'; setTimeout(() => aplicar(pl, esc, o), 0); } }, { label: 'Com o equipamento', kind: 'primary', run: () => { pl.atrF = 'total'; setTimeout(() => aplicar(pl, esc, o), 0); } }] });
        return;
      }
    }
    // (lote 412) a sobrevida em quem já tem: o mestre escolhe se soma ou se fica a maior (uma vez, para todos)
    if (!o.soLocal && isGM() && pl && pl.sp && pl.sp.sv && esc && !pl.svModo) {
      const ja = quemGanhaSv(pl, esc).map(id => Store.get('tokens', id)).filter(t => t && barX(barraDaVida(t.bars)) > 0);
      if (ja.length) {
        UI.modal({ title: `${pl.hab.nome}: sobrevida`, body: h('div', null, h('p', { text: `Já tem sobrevida: ${ja.map(t => nomeDe(t) + ' (' + barX(barraDaVida(t.bars)) + ')').join(', ')}.` }), h('p', { text: 'A nova soma com a que já tem, ou fica só a maior?' })),
          actions: [{ label: 'Fica a maior', run: () => { pl.svModo = 'maior'; setTimeout(() => aplicar(pl, esc, o), 0); } }, { label: 'Somar', kind: 'primary', run: () => { pl.svModo = 'soma'; setTimeout(() => aplicar(pl, esc, o), 0); } }] });
        return;
      }
    }
    const sc = Store.scene(), de = sc && sc.tokens.find(t => t.id === pl.de);
    if (!sc || !de) return;
    // (lote 399) o mestre aplicou sem o confronto: a animação que esperava sai agora (uma vez)
    if (!o.soLocal && adiaFx(pl) && !pl.fxNoConf && !pl.fxFeito) { pl.fxFeito = true; try { efeito(de, pl, sc, null); } catch (e) { /* sem o efeito */ } }
    if (!o.soLocal) ItensFx.habilidade(pl);      // (lote 532) o item que responde à habilidade do inimigo
    const sp = pl.sp, cell = sc.cell, vez = sc.turn && Array.isArray(sc.turn.list) ? sc.turn.list.find(e => e.token === de.id) : null;
    const quem = de.owner && de.owner !== '*' ? de.owner : null, local = !!o.soLocal;
    let clones = 0;
    // (lote 240) a construção com vida (a muralha, o domo, a gaiola): nasce com a vida dela, como pela aba Efeitos
    // (lote 331) a zona que muda de tamanho: guarda como (cresce, diminui, pulsa), quanto por vez e até quanto
    const zcDe = (z, r) => (z && z.cr && z.cr.k ? { zc: { k: z.cr.k, d: z.cr.d || 1, ate: Number(z.cr.ate) || 0, r0: r, dir: 1 } } : null);
    const comVida = e => { const pr = FX.P[e.fx]; if (pr && pr.pv > 0) { e.pv = pr.pv; e.pvm = pr.pv; } return e; };
    const limites = [];                                     // (lote 195) contadores que chegaram ao máximo
    let paraEscolher = [], avisosEx = [];
    Store.tx(pl.hab.nome, () => {
      // a zona no chão
      // (lote 426) a zona com a cor e a forma do editor; a aura no corpo vai presa a quem a recebe
      if (esc.zona && sp.z) {
        const pr = FX.P[sp.z.fx] || {}, fx = FX.P[sp.z.fx] ? sp.z.fx : 'fogo', d = clamp(sp.z.t || 1, 1, 20), extra = {};
        for (const k of ['cor', 'sat', 'bri']) if (sp.z[k] != null) extra[k] = sp.z[k];
        const base = { fx, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8, token: null, gm: false, by: quem || undefined, pb: true, dur: d, dur0: d, at: vez ? vez.id : null, apply: null };
        const nova = o => Store.add('effects', FX.arruma(comVida(Object.assign({ id: uid('fx') }, base, { seed: Math.floor(Math.random() * 99998) + 1 }, extra, o))));
        if (pr.corpo) {
          const quais = pl.alvos.length ? pl.alvos.filter(id => local || !esc.alvos[id] || esc.alvos[id].on) : [de.id];
          for (const id of quais.length ? quais : [de.id]) { const t = sc.tokens.find(x => x.id === id); if (t && !(local && t.id !== de.id)) nova({ k: 'circ', x: t.x, y: t.y, r: sp.z.r > 0 ? sp.z.r : pr.rr || 0.4, token: t.id }); }
        } else {
          const a = pl.area, umaCel = !a && pr.k === 'quad';      // (lote 240) a Gaiola, o Pilar, a Torre: uma cédula no lugar (ou em volta do alvo)
          const rz = sp.z.r > 0 ? sp.z.r : a ? a.r : umaCel ? 0.5 : Math.max(0.5, Number(sp.r) || 1);      // (lote 331) o raio da zona: o dela, ou o da área
          const o = a ? { k: a.k, x: a.x, y: a.y, r: rz, w: a.w || 1, ang: a.ang || 60, dir: a.dir || 0, rw: rz * 2, rh: rz * 1.2, fs: a.fs, furo: a.furo } : { k: umaCel && !(sp.z.r > 0) ? 'quad' : 'circ', x: pl.x, y: pl.y, r: rz };
          if (sp.z.f && (!a || a.k !== 'line')) { o.k = sp.z.f; if (o.k === 'mancha') o.fs = Math.floor(Math.random() * 99998) + 1; if (o.k === 'anel') o.furo = 0.55; else delete o.furo; o.rw = rz * 2; o.rh = rz * 1.2; }
          nova(Object.assign(o, zcDe(sp.z, rz)));
        }
      }
      // a invocação comum: no lugar clicado (ou em volta de quem usa)
      if (esc.inv && sp.inv && !sp.inv.clone) {
        const n = clamp(sp.inv.n || 1, 1, 9), tam = [0.25, 0.5, 1, 2, 3, 4].includes(sp.inv.tam) ? sp.inv.tam : 1;      // (lote 384: e ¼)      // (lote 301: até 9 e até 4 quadrados, pelos graus)
        const [bx, by] = sp.m === 'ponto' ? [pl.x, pl.y] : centro(de, sc);
        let ja0 = 0, invAtr0 = null;
        const kitsNovos = [];
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * TAU + 0.6, dist = n > 1 ? cell * (0.8 + tam / 2) : 0;
          const bars = barDefaults().map((b, j) => (j === 0 && sp.inv.vida > 0 ? Object.assign({}, b, { v: sp.inv.vida, m: sp.inv.vida, on: true }) : Object.assign({}, b, { on: false })));
          const [sx, sy] = snapPt(sc, bx + Math.cos(ang) * dist - tam * cell / 2, by + Math.sin(ang) * dist - tam * cell / 2, false, 1);
          // (lote 386) a imagem anda pela lista entre uma invocação e outra: conta os bonecos iguais deste dono que já estão na cena
          const ja = i === 0 ? sc.tokens.filter(k => k.inv && k.inv.de === de.id && k.name === String(sp.inv.nome).slice(0, 40)).length : ja0; ja0 = ja;
          const url = Array.isArray(sp.inv.imgs) && sp.inv.imgs.length ? sp.inv.imgs[(ja + i) % sp.inv.imgs.length] : null;      // (lote 381) a imagem de cada boneco
          // (lote 382) o token guarda o id da imagem (Assets), não o endereço: registra o endereço e usa o id
          const img = url && /^(https:\/\/|data:image\/)/.test(url) && typeof Assets !== 'undefined' ? Assets.register(url, 0, 0, 'token', String(sp.inv.nome || '')).id : null;
          const atrT = i === 0 ? (invAtr0 = atrDaInvocacao(sp.inv, de, pl.atrF)) : invAtr0;      // (lote 412)
          const tokNovo = newToken(sc, sx, sy, { name: String(sp.inv.nome).slice(0, 40), color: sp.inv.cor, atr: atrT || undefined, atk: sp.inv.atk ? sp.inv.atk.map(t => Object.assign({}, t)) : undefined, acoes: sp.inv.acoes ? JSON.parse(JSON.stringify(sp.inv.acoes)) : undefined, ch: ChaoAberto.chegada(pl.hab, esc.invCh === undefined ? sp : Object.assign({}, sp, { inv: Object.assign({}, sp.inv, { ch: esc.invCh }) })), img, imgUrl: img && /^https:\/\//.test(url) ? url : undefined, res: sp.inv.res && sp.inv.res !== 'sangue' ? sp.inv.res : undefined, size: tam, owner: quem, bars, barVis: sp.inv.vida > 0 ? 'bar' : 'none',
            inv: Object.assign({ d: clamp(sp.inv.t || 3, 1, 20), at: vez ? vez.id : null, de: de.id }, sp.inv.dn > 0 ? { dn: clamp(sp.inv.dn, 1, 5) } : null, /^(ed|od):/.test((pl.hab && pl.hab.id) || '') && de.char ? { h: pl.hab.id.slice(3), pc: de.char } : null, sp.inv.sf ? { sf: 1 } : null, atrT && sp.inv.atr.k === 'jogador' ? { af: pl.atrF === 'base' ? 'b' : 't' } : null, pl.hab.cv && pl.hab.cv.d > 0 ? { lv: pl.hab.cv.d } : null),      // (lote 507) de qual habilidade ela veio
            notes: [sp.inv.atk ? 'Ataques: ' + atkTxt(sp.inv.atk) : sp.inv.dn > 0 ? 'Ataque: Dano tier ' + ROM[clamp(sp.inv.dn, 1, 5)] : '', atrT ? linhaAtr(atrT) : ''].filter(Boolean).join('\n'),
            kit: sp.inv.kit ? { n: sp.inv.kit.n, tab: sp.inv.kit.tab, l: [], r: sp.inv.kit.r, e: sp.inv.kit.e } : undefined });      // (lote 387)
          if (Array.isArray(sp.inv.cd) && sp.inv.cd.length) { const l = sp.inv.cd.filter(c => COND_BY_ID[c[0]]); tokNovo.conds = l.map(c => c[0]); tokNovo.cinfo = {}; for (const c of l) if (c[1] > 0) tokNovo.cinfo[c[0]] = { d: c[1], d0: c[1] }; }      // (lote 564)
          Store.add('tokens', tokNovo);
          if (sp.inv.kit) kitsNovos.push(tokNovo.id);
        }
        // (lote 387) as poções: rola e abre a escolha logo depois que o boneco entrou na cena
        if (kitsNovos.length) setTimeout(() => kitsNovos.forEach(id => KitTok.preparar(id, true)), 120);
      }
      // você: as condições em quem usou
      const mant = pl.hab && pl.hab.man > 0 ? String(pl.hab.hid || pl.hab.id || pl.hab.nome).slice(0, 60) : '';   // (lote 241) o encantamento que se mantém
      const condEm = (t, cid, tur, n, forma) => {
        const t0 = Store.get('tokens', t.id) || t, conds = t0.conds.includes(cid) ? t0.conds : t0.conds.concat(cid), info = Object.assign({}, t0.cinfo);
        const cur = Object.assign({}, info[cid]);
        if (mant) { delete cur.d; delete cur.d0; Object.assign(cur, { enc: mant, encDe: de.id, encR: (Store.scene().turn && Store.scene().turn.round) || 1, encC: pl.hab.man, encN: String(pl.hab.nome || '').replace(/ · .*$/, '').slice(0, 60) }); tur = 0; }   // dura até soltar (ou faltar barra)
        if (tur > 0) { cur.d = tur; cur.d0 = tur; } else if (!mant) { delete cur.d; delete cur.d0; }      // (lote 531) 0 turnos: fica até alguém tirar
        if (forma) cur.f = 1;                              // (lote 193) da forma: sai com ela
        const cd = COND_BY_ID[cid];
        if (n > 0) cur.n = cd && cd.max ? Math.min(cd.max, (cur.n || 0) + n) : (cur.n || 0) + n;
        if (n > 0 && cd && cd.max && cd.lim && cd.lim.em === 'max' && cur.n >= cd.max) limites.push([t0.id, cd]);   // (lote 195)
        if (Object.keys(cur).length) info[cid] = cur;
        Store.upd('tokens', t0.id, { conds, cinfo: info });
      };
      for (const cid of esc.si || []) { const c = (sp.c || []).find(x => x[0] === cid); condEm(de, cid, c ? c[1] : 1, (COND_BY_ID[cid] || {}).max || (c && c[5] > 1) ? Math.max(1, (c && c[5]) || (sp.nq && sp.nq[cid]) || 1) : 0, !!sp.fg && (cid === 'transformado' || cid === 'agigantado')); }   // (lote 205) o contador em você também sobe (Costelas, Placas, Calor)
      // mover quem usou (o salto, o bote: para perto do alvo)
      if (esc.mv && sp.mv && sp.mv.k === 'salta') {
        const s = Math.max(1, de.size || 1), [cx, cy] = centro(de, sc);
        let tx = pl.x, ty = pl.y;
        const alvo = pl.alvos.length === 1 && sp.m === 'alvo' ? sc.tokens.find(t => t.id === pl.alvos[0]) : null;
        if (alvo) { const [ax, ay] = centro(alvo, sc), d = Math.hypot(ax - cx, ay - cy) || 1, perto = meio(alvo, sc) + s * cell / 2; tx = ax - (ax - cx) / d * perto; ty = ay - (ay - cy) / d * perto; }
        const [nx, ny] = snapPt(sc, tx - s * cell / 2, ty - s * cell / 2, false, 1);
        Store.upd('tokens', de.id, { x: clamp(nx, 0, sc.cols * cell - s * cell), y: clamp(ny, 0, sc.rows * cell - s * cell) });
      }
      // (lote 412) a sobrevida (só no aparelho do mestre: ele escolhe se soma)
      if (!local && sp.sv) for (const id of quemGanhaSv(pl, esc)) darSobrevida(id, sp.sv, pl.svModo || 'soma');
      if (local) return;
      // (lote 527) a carta de equipamento: nos alvos (ou em quem usou)
      if (sp.eq && isGM()) for (const id of pl.alvos.length ? pl.alvos.filter(k => esc.alvos[k] && esc.alvos[k].on) : sp.m === 'alvo' ? [] : [de.id]) { const r = Fichas.equiparCarta(id, String(pl.hab.nome).replace(/ · .*$/, ''), sp.eq, de.char); if (r && r.txt) avisosEx.push(`${nomeDe(Store.get('tokens', id))}: ${r.txt}.`); }
      // os alvos
      for (const id of pl.alvos) {
        const e = esc.alvos[id], t = Store.get('tokens', id);
        if (!e || !e.on || !t) continue;
        // o Dano e a Cura: o número que o mestre escreveu
        const n = Math.round(Number(String(e.n).replace(',', '.')) || 0);
        if (n > 0 && (sp.d || sp.cu)) {
          const vida = barraDaVida(t.bars), i = vida ? t.bars.indexOf(vida) : -1;
          if (i >= 0) { const v0 = Number(t.bars[i].v), q = barAfter(t.bars[i], sp.cu && !sp.d ? n : -n); Store.upd('tokens', t.id, { bars: t.bars.map((x, j) => (j === i ? barWith(x, q) : x)) }); ContaGolpe.conta(de, pl.hab && pl.hab.id, sp.cu && !sp.d ? 0 : n, sp.cu && !sp.d ? n : 0, !(sp.cu && !sp.d) && v0 > 0 && Number(q.v) <= 0); if (sp.d) ItensFx.acertou(de, t.id, null); }
        }
        if (e.lp) {
          const t2 = Store.get('tokens', id), ruins = new Set(['veneno', 'sangue', 'hemorragia', 'fogo', 'gelo', 'cego', 'medo', 'abalado', 'histeria', 'maldicao', 'confuso', 'enfeiticado', 'preso', 'lento', 'fraco', 'vulneravel', 'atordoado', 'paralisia', 'sonolento', 'adormecido', 'silencio', 'doente']);
          const info = Object.assign({}, t2.cinfo); for (const k of Object.keys(info)) if (ruins.has(k)) delete info[k];
          Store.upd('tokens', id, { conds: t2.conds.filter(c => !ruins.has(c)), cinfo: info });
        }
        // (lote 199) o que a habilidade tira do alvo (Cobrar: as Assinaturas; o Último Abraço: o Fundido), com ou sem teste
        if ((sp.tira || []).length) { const t2 = Store.get('tokens', id), info = Object.assign({}, t2.cinfo); for (const k of sp.tira) delete info[k]; Store.upd('tokens', id, { conds: t2.conds.filter(c => !sp.tira.includes(c)), cinfo: info }); }
        const testa = (sp.c || []).some(c => c[2] && c[3] === 'a');
        if (testa && !e.falhou) continue;                   // passou no teste: nem a condição nem o empurrão
        // (lote 199) nq: quanto o contador sobe (a Crise põe +2 de Loucura)
        for (const cid of e.conds || []) { const c = (sp.c || []).find(x => x[0] === cid); condEm(t, cid, c ? c[1] : 1, cid === 'sangue' || (COND_BY_ID[cid] || {}).max || (c && c[5] > 1) ? Math.max(1, (c && c[5]) || (sp.nq && sp.nq[cid]) || 1) : 0); }
        if (esc.il && sp.il) ilusaoEm(sc, de, Store.get('tokens', id) || t, sp.il, vez);
        if (esc.mv && sp.mv && (sp.mv.k === 'empurra' || sp.mv.k === 'puxa')) paraEscolher.push(id);
        if (esc.mv && sp.mv && sp.mv.k === 'troca') { const a = Store.get('tokens', de.id), b = Store.get('tokens', id); Store.upd('tokens', a.id, { x: b.x, y: b.y }); Store.upd('tokens', b.id, { x: a.x, y: a.y }); }
      }
      // (lote 322) o efeito especial: o portal, o tempo…
      if (sp.ex && typeof Especial !== 'undefined') avisosEx = avisosEx.concat(Especial.aplicar(sc, de, pl, esc, vez, condEm) || []);
    });
    if (paraEscolher.length) { const org = pl.org || centro(de, sc); setTimeout(() => Empurrao.abrir({ ids: paraEscolher, q: sp.mv.d, org, puxa: sp.mv.k === 'puxa' }), 60); }
    if (avisosEx.length) UI.toast(avisosEx.join(' '), { key: 'hab-ex', long: true });
    for (const [tid, cd] of limites) setTimeout(() => { if (UI.sugerirLimite) UI.sugerirLimite(tid, cd); }, 80);   // (lote 195) Agulhas no Corpo chegou a 3: o teste e o Corpo Travado
    if (!local) try { marcasDaHab(sc, pl, esc); } catch (e) { /* a marca é enfeite */ }
    // (lote 302) a transformação: quem usa vira a forma (a imagem da ficha, o tamanho, a Vida da forma)
    if (sp.tf && !local && isGM()) { const t2 = Store.get('tokens', de.id) || de; vestir(t2, pl.hab, urlDaForma(t2, pl.hab), sp.tf); }      // (o do jogador: pelo pedido, em pedidoDe)
    // os clones: as cópias do personagem (o sistema de Clone), com a condição durando os turnos da habilidade
    if (!local && esc.inv && sp.inv && sp.inv.clone) {
      const t = Store.get('tokens', de.id);
      if (t && !t.clone) {
        const r = Act.cloneCriar(t, clamp(sp.inv.n || 1, 1, MAX_CLONES), Math.max(2, Math.min(10, sp.al || 3)), false);
        clones = r.n || 0;
        const t2 = Store.get('tokens', de.id);
        if (clones && t2) Act.condSet(t2, 'clone', { d: clamp(sp.inv.t || 2, 1, 20) }, 'Clone: a duração');
        if (!clones) UI.toast(`Não há lugar livre perto de ${nomeDe(de)} para os clones.`);
      }
    }
    Render.request();
  }
  // empurra (d > 0) ou puxa (d < 0) o token na linha de quem usou, de cédula em cédula, sem atravessar parede
  function empurrar(sc, de, t, d) {
    if (!t || !d) return;
    const cell = sc.cell, [cx, cy] = centro(de, sc), [tx, ty] = centro(t, sc), L = Math.hypot(tx - cx, ty - cy) || 1;
    const ux = (tx - cx) / L, uy = (ty - cy) / L, s = Math.max(1, t.size || 1), passos = Math.abs(d), sinal = Math.sign(d);
    let x = tx, y = ty;
    for (let k = 0; k < passos; k++) {
      const nx = x + ux * cell * sinal, ny = y + uy * cell * sinal;
      if (sinal < 0 && Math.hypot(nx - cx, ny - cy) < meio(de, sc) + s * cell / 2) break;          // puxar: para colado
      if (Walls.blocksMove(sc, x, y, nx, ny)) break;
      x = nx; y = ny;
    }
    const [px0, py0] = snapPt(sc, x - s * cell / 2, y - s * cell / 2, false, 1);
    Store.upd('tokens', t.id, { x: clamp(px0, 0, sc.cols * cell - s * cell), y: clamp(py0, 0, sc.rows * cell - s * cell) });
  }

  /* ---------------- (lote 188) as formas: a imagem do token na transformação ----------------
     A ficha guarda a imagem de cada habilidade de transformação (ficha.formas[id]). Usou a habilidade: o token troca de
     imagem e fica Transformado (pelos turnos do texto; sem número, até alguém tirar). Quando a condição sai (o prazo, à
     mão, ou o Encerrar do combate), acertarCondicoes devolve a imagem de antes (t.tf). */
  const F = () => (window.TC && window.TC.formas) || null;
  function urlDaForma(t, h) {
    if (!t || !t.char || !h || !h.id || typeof Fichas === 'undefined') return null;
    const l = Fichas.get(t.char), fm = l && l.ficha && F() ? F().normFormas(l.ficha.formas) : {};
    return fm[h.id] || fm[String(h.id).replace(/^(ed|od):/, '')] || null;      // (lote 302: as do editor de habilidades)
  }
  // (lote 302) a transformação do editor (sp.tf) da habilidade do personagem
  function tfDe(t, hid) {
    if (!t || !t.char || typeof Fichas === 'undefined' || !Fichas.habilidades || !/^(ed|od):/.test(hid || '')) return null;
    const x = (Fichas.habilidades(t.char) || []).find(y => y && y.id === hid.slice(3));
    const sp = x && (hid.startsWith('od:') ? x.od && x.od.sp : x.sp);
    return sp && sp.tf ? sp.tf : null;
  }
  const temForma = (t, h) => !!urlDaForma(t, h);
  function turnosDaForma(h) {
    const sp = specDe(h), c = sp && (sp.c || []).find(x => x[0] === 'transformado');
    if (c && c[1] > 0 && c[1] < 10) return c[1];
    return F() ? F().turnosDe(h.desc || '') : 0;
  }
  function forma(tokId, h) {
    const sc = Store.scene(), t = sc && sc.tokens.find(x => x.id === tokId), url = urlDaForma(t, h);
    if (!t || !url) return false;
    if (!isGM()) {
      if (typeof Nuvem !== 'undefined' && Nuvem.usarHab) Nuvem.usarHab({ t: 'hab', de: t.id, hab: { id: h.id, nome: h.nome, grau: h.grau || 1, texto: String(h.desc || '').split('\n')[0] }, forma: 1, alvos: [] });
      return true;
    }
    vestir(t, h, url);
    return true;
  }
  function vestir(t, h, url, tfx) {
    tfx = tfx || tfDe(t, h.id);
    if (!url && !tfx) return;
    const a = url ? Assets.register(url, 0, 0, 'token', h.nome || 'Forma') : null, tur = tfx ? tfx.t || 0 : turnosDaForma(h);
    const tf = t.tf && typeof t.tf === 'object' ? t.tf : { img: t.img || null, imgChar: !!t.imgChar, size0: t.size };
    const info = Object.assign({}, t.cinfo), cur = Object.assign({}, info.transformado);
    if (tur > 0) { cur.d = tur; cur.d0 = tur; } else { delete cur.d; delete cur.d0; }
    if (Object.keys(cur).length) info.transformado = cur; else delete info.transformado;
    // (lote 302) o tamanho da forma e a Vida da forma (uma barra a mais, que some quando a forma acaba)
    const extra = {};
    if (tfx && tfx.tam > 0 && tfx.tam !== t.size) { const [x, y] = snapTok(Store.scene(), t.x, t.y, tfx.tam, false); Object.assign(extra, { size: tfx.tam, x, y }); }
    if (tfx && tfx.vida > 0) extra.bars = t.bars.filter(b => b.ref !== 'forma').concat([cleanBar({ n: 'Vida da forma', c: '#c0503c', v: tfx.vida, m: tfx.vida, k: 'bar', on: true, vis: '', ref: 'forma' })]);
    Store.tx('Forma: ' + (h.nome || ''), () => Store.upd('tokens', t.id, Object.assign(a ? { img: a.id, imgChar: false } : {}, extra, { tf: Object.assign({}, tf, { h: h.id }), conds: t.conds.includes('transformado') ? t.conds : t.conds.concat('transformado'), cinfo: info })));
  }

  /* ---------------- o pedido de um jogador, no aparelho do mestre ---------------- */
  // op = { t: 'hab', de: token, hab: { id, nome, grau, texto }, x, y, alvos }
  // (lote 434) o elemento, o tipo de dano e a marca do pedido do jogador (sem eles, a magia dele não deixava marca no mapa)
  const tocaDe = h => Object.assign({}, /^[A-Z]{2,10}$/.test(h.el || '') ? { el: h.el } : null, /^(forca|canal|hib)$/.test(h.td || '') ? { td: h.td } : null, /^[a-z]{2,12}$/.test(h.mk || '') ? { mk: h.mk } : null);
  // (lote 441) a habilidade do editor (ou a ação) que o token tem, no aparelho do mestre → { h, sp } ou null
  function daFicha(de, id, grau) {
    if (/^kv:/.test(id)) return window.TC.vento.golpe(id);      // (lote 542)
    if (/^eq:/.test(id)) { const a = Fichas.hbDaArma(de, id); return a && a.y.sp ? { h: { id, nome: a.y.n, desc: a.y.d || '', sp: a.y.sp, custo: 0, grau: 1 }, sp: a.y.sp } : null; }      // (lote 543) a habilidade da arma que uma carta deu
    if (/^ac:/.test(id)) { const y = Armadilhas.acaoDe(de, id); return y ? { h: Object.assign({}, y.h, { nome: y.h.nome }), sp: y.h.sp } : null; }
    if (/^(ed|od):/.test(id) && de.char && typeof Fichas !== 'undefined' && Fichas.habilidades) { const x = (Fichas.habilidades(de.char) || []).find(y => y && y.id === id.slice(3)); if (x) return { h: Object.assign({}, x, { grau: clamp(Math.floor(Number(grau) || 1), 1, 9) }), sp: id.startsWith('od:') ? x.od && x.od.sp : x.sp }; }
    return null;
  }
  // (lote 317, lote 461: vale também para o arremesso e o golpe especial) a faixa de custo que veio no pedido
  const faixaDe = op => (op.fx && typeof op.fx === 'object' && typeof op.fx.pid === 'string' ? (() => { const mn = clamp(Math.round(Number(op.fx.min) || 0), 0, 999), mx = clamp(Math.round(Number(op.fx.max) || 0), 0, 999); if (!(mx > mn)) return null;
      const o = { pid: op.fx.pid.slice(0, 40), b: String(op.fx.b || 'Mana').slice(0, 40), min: mn, max: mx }; if (op.fx.sug != null && isFinite(op.fx.sug)) o.sug = clamp(Math.round(Number(op.fx.sug)), mn, mx);
      // (lote 330) as faixas das outras barras
      if (Array.isArray(op.fx.mais)) { const m = op.fx.mais.filter(f => f && typeof f === 'object').slice(0, 2).map(f => ({ b: String(f.b || '').slice(0, 40), min: clamp(Math.round(Number(f.min) || 0), 0, 999), max: clamp(Math.round(Number(f.max) || 0), 0, 999) })).filter(f => f.b && f.max > f.min); if (m.length) o.mais = m; }
      return o; })() : null);
  const forcaDe = hab => (hab && hab.cv && typeof hab.cv === 'object' && /^(ed|od):/.test(hab.id || '') ? { [hab.id.slice(3)]: hab.cv } : null);      // (lote 527) como a carta saiu no aparelho do jogador
  function pedidoDe(quem, op, sc) {
    if (!op || typeof op.de !== 'string' || !op.hab || typeof op.hab.id !== 'string') return false;
    const de = sc.tokens.find(t => t.id === op.de);
    if (!de || !(de.owner === quem || de.owner === '*')) return false;              // só o token dele
    // (lote 317) a faixa de custo: o mestre escolhe quanto na janela do pedido
    const fx = faixaDe(op);
    // (lote 188) a forma: a imagem da ficha dele, na hora (sem janela)
    if (op.forma) { const u = urlDaForma(de, { id: op.hab.id }); if (u || tfDe(de, op.hab.id)) setTimeout(() => vestir(Store.get('tokens', de.id) || de, { id: op.hab.id, nome: String(op.hab.nome || 'Forma').slice(0, 60), desc: String(op.hab.texto || '') }, u), 0); return !!(u || tfDe(de, op.hab.id)); }
    const grau = clamp(Math.floor(Number(op.hab.grau) || 1), 1, 9);
    // (lote 245) a habilidade do editor ('ed:' / 'od:'): o que ela faz vem da ficha do personagem (não das árvores)
    let sp = null, xs = null;
    if (/^(ed|od):/.test(op.hab.id) && de.char && typeof Fichas !== 'undefined' && Fichas.habilidades) {
      const hid = op.hab.id.slice(3), x = (Fichas.habilidades(de.char, forcaDe(op.hab)) || []).find(y => y && y.id === hid);
      if (x) { sp = op.hab.id.startsWith('od:') ? (x.od && x.od.sp) : x.sp; xs = x.se || (x.ct && x.ct.se) || null; if (!xs || !xs.length) xs = null; else xs = { l: xs, ct: !!x.ct }; }
    }
    if (/^ac:/.test(op.hab.id)) { const y = Armadilhas.acaoDe(de, op.hab.id); if (!y || !y.h.sp) return false; sp = y.h.sp; }      // (lote 432) a ação da invocação
    if (/^kv:/.test(op.hab.id)) { const g = Fichas.vento(de.char) && window.TC.vento.golpe(op.hab.id); if (!g) return false; sp = g.sp; }      // (lote 542) o golpe da forma
    if (/^eq:/.test(op.hab.id)) { const a = Fichas.hbDaArma(de, op.hab.id); if (!a) return false; sp = a.y.sp || null; }      // (lote 543)
    const kf = Math.round(Number(op.hab.kf)) & 3; if (kf & 1) sp = forteDe(sp, 1);
    if (!sp) sp = A() && A().de(op.hab.id, grau);
    if (sp && sp.arm && !fx) { const px = Number(op.x), py = Number(op.y); if (!isFinite(px) || !isFinite(py)) return false; const hb = { id: op.hab.id, nome: String(op.hab.nome || 'Armadilha').slice(0, 60), texto: String(op.hab.texto || '').slice(0, 400), el: op.hab.el, td: op.hab.td, an: ANIM_OK.test(op.hab.an || '') ? op.hab.an : undefined }; setTimeout(() => Armadilhas.por(de, hb, sp, px, py), 0); return true; }
    // (lote 322) o portal no grau do jogador: quem passa e os tiros (o resto do efeito é o da ficha)
    if (sp && sp.ex && op.ex && typeof op.ex === 'object' && op.ex.k === sp.ex.k && sp.ex.k === 'portal') sp = Object.assign({}, sp, { ex: Object.assign({}, sp.ex, { q: op.ex.q === 'aliados' ? 'aliados' : 'todos', tr: op.ex.tr ? 1 : 0 }) });
    // (lote 302) a transformação do jogador: o mestre veste a forma na hora; só ela, e o pedido acaba aqui
    if (sp && sp.tf) { setTimeout(() => vestir(Store.get('tokens', de.id) || de, { id: op.hab.id, nome: String(op.hab.nome || 'Forma').slice(0, 60) }, urlDaForma(de, { id: op.hab.id }), sp.tf), 0); if (!(sp.d || sp.cu || (sp.c || []).length || sp.z || sp.inv || sp.mv)) return true; }
    // (lote 461) o alvo é o cenário: o mestre aceita e a coisa quebra
    if (sp && sp.tg && op.cen) { const p = { x: Number(op.x), y: Number(op.y) }; if (!isFinite(p.x) || !isFinite(p.y)) return false; const pc = cenarioEm(sc, p); if (!pc) return false; const h = Object.assign({}, op.hab, { nome: String(op.hab.nome || 'Habilidade').slice(0, 60), desc: String(op.hab.texto || '').slice(0, 400), grau }); setTimeout(() => pedidoGrande(Object.assign({ de: de.id, hab: { nome: h.nome, texto: `Em: ${pc.nome}. ${h.desc}`, cor: op.hab.cor }, alvos: [], sp: {}, soTexto: true, ver: [...centro(de, sc), pc.x, pc.y], aoAceitar: () => { const d2 = Store.get('tokens', de.id); if (d2) acertaCenario(d2, h, sp, pc, p, quem); } }, fx ? { fx } : null), quem), 0); return true; }
    // sem o que fazer no mapa (ou sem achar): o pedido ainda chega ao mestre, grande, para ele decidir à mão
    if (!sp) { const nome0 = String(op.hab.nome || 'Habilidade').slice(0, 60); setTimeout(() => pedidoGrande(Object.assign({ de: de.id, hab: { nome: nome0, texto: String(op.hab.texto || '').slice(0, 400) }, alvos: [], sp: {}, soTexto: true }, fx ? { fx } : null), quem), 0); return true; }
    const x = typeof op.x === 'number' && isFinite(op.x) ? op.x : centro(de, sc)[0], y = typeof op.y === 'number' && isFinite(op.y) ? op.y : centro(de, sc)[1];
    const alvos = (Array.isArray(op.alvos) ? op.alvos : []).filter(id => typeof id === 'string' && sc.tokens.some(t => t.id === id && !t.hidden)).slice(0, 12);
    const seOn = xs && Condic.doPedido(de, xs.l, op.hab.on, alvos.map(id => sc.tokens.find(t => t.id === id))); if (seOn) sp = Condic.mudar(sp, xs.l, seOn, xs.ct);      // (lote 550)
    const nome = String(op.hab.nome || 'Habilidade').slice(0, 60), texto = String(op.hab.texto || '').slice(0, 400);
    const area = sp.m === 'volta' || sp.f ? areaDe(sp, de, x, y, sc) : null;
    // o que já valeu no aparelho do jogador (a zona, a invocação comum, o que é dele) não se repete
    const sp2 = Object.assign({}, sp); if (!fx) { delete sp2.z; if (sp2.inv && !sp2.inv.clone) delete sp2.inv; if (sp2.mv && sp2.mv.k === 'salta') delete sp2.mv; sp2.c = (sp.c || []).filter(c => c[3] === 'a'); }   // (com a faixa, nada valeu no jogador: vai tudo)
    const man = Math.round(Number(op.hab.man)), hid = typeof op.hab.hid === 'string' ? op.hab.hid.slice(0, 60) : '';   // (lote 241) o encantamento que se mantém
    const pl = { de: de.id, hab: Object.assign({ id: op.hab.id, nome, grau, texto }, man >= 1 && man <= 5 ? { man, hid: hid || String(op.hab.id || nome) } : null, HEX.test(op.hab.cor || '') ? { cor: op.hab.cor } : null, ANIM_OK.test(op.hab.an || '') ? { an: op.hab.an } : null, tocaDe(op.hab), normCombo(op.hab.combo) ? { combo: normCombo(op.hab.combo) } : null, xs ? { se: xs.l, on: seOn } : null), sp: sp2, x, y, area, alvos };
    if (kf) { pl.hab.kf = kf; pl.area = null; if (kf & 2) pl.org = [x, y]; }
    if (op.hab.cv) pl.hab.cv = op.hab.cv;      // (lote 528) veio de uma carta: o golpe espera ela aparecer
    if (/^[sn]$/.test(op.hab.tt || '')) { pl.tt = op.hab.tt; pl.semConf = pl.tt === 'n'; }
    if (typeof op.x2 === 'number' && isFinite(op.x2) && typeof op.y2 === 'number' && isFinite(op.y2)) { pl.x2 = op.x2; pl.y2 = op.y2; }      // (lote 322) a saída do portal
    if (op.so) { pl.sp = sp; if (!pl.sp.inv) { efeito(de, pl, sc, quem); setTimeout(() => { try { marcasDaHab(Store.scene(), pl); } catch (e) { console.error(e); } }, 250); } return true; }      // (lote 436)
    if (fx) { pl.fx = fx; setTimeout(() => pedidoGrande(pl, quem), 0); return true; }
    if (!pl.alvos.length && !(sp2.inv && sp2.inv.clone) && !sp2.ex && !sp2.sv && !sp2.eq) { setTimeout(() => pedidoGrande(Object.assign({}, pl, { soTexto: true }), quem), 0); return true; }
    if (!adiaFx(pl)) efeito(de, pl, sc, quem);      // (lote 399: contra alguém, a animação sai depois do confronto)
    setTimeout(() => decidir(pl, quem), 0);
    return true;
  }

  // as formas com imagem que o personagem do token tem (para virar pelo menu: a Pele de Raposa, que não gasta barra)
  function formasDoToken(t) {
    if (!t || !t.char || typeof Fichas === 'undefined' || !F()) return [];
    const l = Fichas.get(t.char), fm = l && l.ficha ? F().normFormas(l.ficha.formas) : {}, ids = Object.keys(fm), out = [];
    if (!ids.length) return out;
    const arvs = l.skills && Array.isArray(l.skills.arvores) ? l.skills.arvores : [];
    for (const aid of arvs) {
      const a = Fichas.arvore ? Fichas.arvore(aid) : null;
      for (const n of (a && a.nodes) || []) if (ids.includes(n.id)) {
        const tx = (n.graus || []).map(g => (g && g.texto) || '').join(' ');
        out.push({ id: n.id, nome: /_o$/.test(n.id) ? ((/^([^:]{3,40}):/.exec(tx) || [, n.nome])[1]) : n.nome, desc: tx });
      }
    }
    return out;
  }
  return { herdaDe, refazAtr, ocupada: () => !!(grandeAberto || janelaAberta || fila.length || filaGrande.length), faixaDe, cenarioEm, acertaCenario, vestir, daFicha, pedidoGrande, cadeia, tierEm, areaDe, extrasHab, resolver: pl => decidir(pl, null), ilusaoEm, empurrar, aplicarPlano: (pl, esc) => aplicar(pl, esc || padrao(pl)), efeitoDe: pl => { const sc = Store.scene(), de = sc && sc.tokens.find(t => t.id === pl.de); if (de) efeito(de, pl, sc); }, campoCusto, formasDoToken, forma, temForma, comecar, planejar, cancelar, clique, mover, desenhar, ativa: () => !!mira, temAcao, specDe, pedidoDe, pedidoGrande, aplicar, padrao, planejar, _plano: o => planejar(o), _confronto: confrontoHab, _efeitoFinal: efeitoFinal, _adiaFx: adiaFx };
})();
