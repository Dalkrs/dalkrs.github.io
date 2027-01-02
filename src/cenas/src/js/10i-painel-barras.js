/* ---------------------------------------------------------------
   10i. PAINEL DE BARRAS — a barra especial de classe, raça e linhagem, no canto da cena (lote 44; o guia "Painel de
   barras nas Cenas", versão 2). As barras, os desenhos e as regras estão em tc/barras-painel.js (TC.painelBarras);
   aqui elas encontram os tokens, as fichas, a ordem de turnos e a mesa ao vivo.

   Quem vê:
     · o jogador, o painel do personagem dele (token dele, ligado à ficha dele): aberto no turno dele e moeda fora do
       turno (uma moeda para cada personagem dele que tem barra; tocar abre). Ele pode esconder o painel neste
       aparelho (o olho no cabeçalho; o painel do token dele mostra de novo);
     · o mestre, o painel do NPC (token sem jogador, com ficha ou com a barra que o mestre escolheu): abre sozinho no
       turno do NPC; fora dele, tocar no selo do token (ou "Abrir o painel", no painel do token) abre; o ✕ fecha.
       O mestre não vê o painel dos jogadores: só o selo, em todo token com barra.
   O número de cada barra é o da ficha (o recurso da raça, da classe ou da linhagem: estado.rec) — ou, no NPC sem ficha,
   o de uma barra do token. O resto (a postura, o juramento, as flechas, as pílulas marcadas, o teto da rodada) fica em
   estado.pb da ficha, ou em t.pb no token. O que muda vai para a mesa ao vivo numa linha curta, na voz do personagem.
   Os ganchos de turno (o começo e o fim do turno de cada um) rodam no aparelho de quem passa a vez; o "Encerrar"
   do combate faz o fim de cada barra (com Desfazer). O mestre liga e desliga tudo na aba Turnos (vale para a mesa).
   --------------------------------------------------------------- */
const PainelBarras = (() => {
  const PB = () => (window.TC && window.TC.painelBarras) || null;
  const K = UI.kit;
  const toast = (t, o) => UI.toast(t, o);
  const CHAVE_ESC = 'tinycats:painel-barras:esconder';
  const PRE = 'pb:';                                         // a barra do token que guarda o número de um NPC sem ficha
  const mem = new Map();                                     // chave do ator → { aberto, aba } (só nesta tela)
  const hist = new Map();                                    // chave do ator → os últimos passos, para o Desfazer
  const els = new Map();                                     // chave do ator → o elemento do painel (ou da moeda)
  let host = null, focoNpc = null, ultCur = undefined, selos = new Map(), hits = [];

  /* ---------------- ligado, escondido ---------------- */
  // (o mestre decide pela mesa; o jogador recebe a escolha com a cena que está no ar)
  const ligado = () => {
    if (!PB()) return false;
    if (typeof Nuvem !== 'undefined' && Nuvem.jogador()) { const sc = Store.scene(); return !(sc && sc.pbOff); }
    return Store.S.prefs.painelBarras !== false;
  };
  const escondido = () => { try { return localStorage.getItem(CHAVE_ESC) === '1'; } catch (e) { return false; } };
  const esconder = sim => { try { if (sim) localStorage.setItem(CHAVE_ESC, '1'); else localStorage.removeItem(CHAVE_ESC); } catch (e) { /* sem armazenamento: vale até recarregar */ } };
  let escondidoMem = null;
  const estaEscondido = () => (escondidoMem != null ? escondidoMem : escondido());

  /* ---------------- as barras de um token ---------------- */
  // de jogador: o token de um jogador, ou ligado à ficha de um jogador
  function deJogador(t) {
    if (!t) return false;
    if (t.owner && (t.owner === '*' || playerById(t.owner))) return true;
    const l = t.char && typeof Fichas !== 'undefined' ? Fichas.get(t.char) : null;
    return !!(l && l.dono_id);
  }
  /* As barras do painel de um token: [{ id (da barra no guia), ref (a barra do token: o recurso da ficha, ou
     "pb:<id>"), v, min, max, inicio, guard (o que se guardou: { s, c, u, g }), bencao }]. */
  function barrasDoToken(t) {
    const P0 = PB();
    if (!P0 || !t || t.prop || t.clone) return [];
    if (t.char) {
      if (typeof Fichas === 'undefined' || !Fichas.barrasDeArvore) return [];
      const l = Fichas.get(t.char);
      if (!l || l.ficha == null) return [];
      const est = l.estado || {}, guard = est.pb && typeof est.pb === 'object' ? est.pb : {}, rec = est.rec && typeof est.rec === 'object' ? est.rec : {};
      const arvs = (l.skills && Array.isArray(l.skills.arvores)) ? l.skills.arvores : [];
      const out = [], vistos = new Set();
      let lista = [];
      try { lista = Fichas.barrasDeArvore(t); } catch (e) { lista = []; }
      for (const x of lista) {
        let id = null;
        for (const aid of x.arvs) { id = P0.barraDaArvore(Fichas.arvore(aid) || aid); if (id) break; }
        if (!id || vistos.has(id)) continue;
        vistos.add(id);
        const v = isFinite(Number(rec[x.ref])) && rec[x.ref] !== null ? Number(rec[x.ref]) : x.v;
        out.push({ id, ref: x.ref, v, min: x.min, max: x.max, inicio: x.inicio, guard: guard[id] || null, arvs: x.arvs });
      }
      return out;
    }
    // o NPC sem ficha: a barra que o mestre escolheu (só nos tokens sem jogador)
    if (!t.pb || typeof t.pb !== 'object' || deJogador(t)) return [];
    const out = [];
    for (const id of Object.keys(t.pb)) {
      const def = P0.BARRA[id], b = (t.bars || []).find(x => x && x.ref === PRE + id);
      if (!def || !b) continue;
      out.push({ id, ref: PRE + id, v: Number(b.v) || 0, min: -barLo(b), max: b.m, inicio: Number.isFinite(b.st) ? b.st : def.inicio, guard: t.pb[id] || null, arvs: null });
    }
    return out;
  }
  /* (lote 107) As habilidades que gastam a barra: as que o personagem tem na ficha (o grau comprado), ou, no NPC sem
     ficha, todas as da árvore. [{ id, nome, custo, inverso (a barra que sobe, como a Toxicidade), patamar, desc, usos }] */
  /* (lote 225) As habilidades do editor que gastam esta barra (pelo nome da barra no custo). As das árvores saíram das
     Cenas: as árvores agora são para coisas bem específicas; as habilidades nascem no editor. */
  const mesmaBarra = (nome, def, h) => {
    const n = String(nome || '').trim().toLowerCase();
    if (!n) return false;
    if (n === String(def.barra || '').toLowerCase() || n === String(def.id || '').toLowerCase()) return true;
    // (lote 238) a Mana: a habilidade de classe, ou a que ainda diz a barra de classe de antes (Foco, Almas, Graça…)
    if (def.id === 'mana') { if (h && h.cat === 'classe' && n !== 'vida') return true; const P0 = PB(); return !!P0 && P0.BARRAS.some(x => x.cat === 'classe' && String(x.barra || '').toLowerCase() === n); }
    return false;
  };
  /* (lote 243) o momento, para a recarga: o combate de agora (null fora dele), a rodada e o dia do mundo */
  function ctxRec() {
    const sc = Store.scene(), tn = sc && sc.turn;
    if (tn && !tn.on && Array.isArray(tn.lt)) return { cb: tn.lt[0], r: tn.lt[1], dia: Fichas.diaDeHoje ? Fichas.diaDeHoje() : null };
    return { cb: tn && tn.on ? (tn.cid || 'cb') : null, r: (tn && tn.round) || 1, dia: Fichas.diaDeHoje ? Fichas.diaDeHoje() : null };
  }
  // o que trava a habilidade agora: o pré-requisito que falta, ou a recarga
  function travaDe(h, ctx, char) {
    if ((h.ct || h.cj) && char && Fichas.cartas) { const m = Fichas.cartas(char, ctx), C = window.TC.cartas, q = m && (h.ct ? C.trava(m.f, m.s, h.id) : C.travaCombo(h.cj, m.s, m.f)); if (q) return q; }      // (lote 526)
    if (h.nt && char && Fichas.musica) { const m = Fichas.musica(char, ctx), q = m && window.TC.musica.trava(h.nt, m.s.l); if (q) return q; }      // (lote 505) a música pede as notas na partitura
    if (h.req && h.reqOk === false) return 'Precisa ter antes: ' + h.req + '.';
    const Hb = window.TC && window.TC.habilidades;
    if (h.rec && Hb && Hb.recLivre) { const r = Hb.recLivre(h, h.rc, ctx); if (!r.ok) return r.falta; }
    return '';
  }
  /* (lote 247) a habilidade de raça vai para a barra da raça dela (pelo "De quem é"), mesmo sem custo ou com o custo
     noutra barra que o token não tem; os nomes das raças desta barra vêm das árvores (arvs) */
  function daRaca(h, def, arvs) {
    if (!h || h.cat !== 'raca' || !h.vin || def.cat !== 'raca' || !Array.isArray(arvs)) return false;
    const v = String(h.vin).trim().toLowerCase();
    return arvs.some(aid => { const a = Fichas.arvore ? Fichas.arvore(aid) : null; return a && String(a.nome || '').trim().toLowerCase() === v; });
  }
  function habsDoEditor(t, def, arvs) {
    if (!t.char || typeof Fichas === 'undefined' || !Fichas.habilidades) return [];
    let L = []; try { L = Fichas.habilidades(t.char); } catch (e) { L = []; }
    const out = [], ctx = ctxRec();
    const norma = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    const fh = t.tf && t.conds && t.conds.includes('transformado') ? String(t.tf.h || '').replace(/^(ed|od):/, '') : '', fx = fh ? L.find(y => y && y.id === fh) : null;
    const formaAgora = fx ? norma(fx.nome) : null;
    const doOutroLado = Espiritual.doDono(t.id).length > 0;
    for (const h of L) {
      const raca = daRaca(h, def, arvs);
      const semCusto = def.id === 'mana' && h.cat === 'classe' && !!h.vin && !h.custo;      // (lote 479) a de classe sem custo também fica na Mana, na aba da classe dela
      if (h.tipo === 'Passivo' || (!raca && !semCusto && (!h.custo || !mesmaBarra(h.custo.b, def, h)))) continue;
      if (raca && h.custo && h.custo.b && String(h.custo.b).toLowerCase() === 'mana') continue;   // (a de raça que gasta Mana fica na Mana)
      // (lote 302) a habilidade da forma: só aparece com o personagem transformado nela
      if (h.forma && norma(h.forma) !== formaAgora) continue;
      const marcas = { tipo: h.tipo, cat: h.cat, m: h.m, exk: h.sp && h.sp.ex ? h.sp.ex.k : '', vin: h.vin, mk: h.mk, classe: h.cat === 'classe' && h.vin ? h.vin : (def.id === 'mana' ? 'Outras' : undefined), el: h.el, td: h.td, proib: !!h.proib, man: h.man || 0, an: h.an, ic: h.ic, gat: h.gat, combo: h.combo, rec: h.rec, rc: h.rc, req: h.req, reqOk: h.reqOk, se: h.se || (h.ct && h.ct.se) || undefined }; if (h.ct || h.cj) marcas.oculta = true; if (h.ct) { marcas.ctt = h.ct.tt || '?'; if (h.cv) marcas.cv = h.cv; }      // (lote 526) as cartas ficam na mão, não na lista
      if (doOutroLado && h.sp && h.sp.ge && h.sp.ge.g === 'espirito') { out.push(Object.assign({ id: 'ed:' + h.id, hid: h.id, ed: true, nome: 'Voltar · ' + h.nome, custo: 0, custoAte: 0, inverso: false, patamar: 0, desc: 'Volta do mundo espiritual. Não gasta nada.', sp: h.sp, usos: [] }, marcas)); continue; }      // (lote 478)
      const trava = travaDe(h, ctx, t.char); if (trava) marcas.bloq = trava;   // (lote 238; lote 241: man, o encantamento que se mantém)
      if (h.custo && (h.custo.p || h.custo.k)) marcas.cm = h.custo;      // (lote 329) o custo em %, ou com mais barras: resolvido na barra
      out.push(Object.assign({ id: 'ed:' + h.id, hid: h.id, ed: true, nome: h.nome + (h.grau ? ' · ' + h.nomeGrau : ''), custo: (h.custo && h.custo.v) || 0, custoAte: (h.custo && h.custo.ate) || 0, custoSug: h.custo && h.custo.sug, inverso: false, patamar: 0, desc: h.desc, sp: h.sp, usos: [] }, marcas));
      if (h.od) out.push(Object.assign({ id: 'od:' + h.id, hid: h.id, ed: true, od: true, nome: '⚡ ' + h.nome + ' · Overdrive', custo: (h.od.custo && h.od.custo.v) || 0, custoAte: (h.od.custo && h.od.custo.ate) || 0, inverso: false, patamar: 0,
        desc: (h.od.txt || '') + '\n' + h.desc, sp: h.od.sp, bloq: h.od.cheio ? trava : 'O Overdrive enche com o uso (' + h.od.v + ' de ' + h.od.max + ')', usos: [] }, marcas, { odv: h.od.v, odmax: h.od.max }));
    }
    return out;
  }
  // (os testes antigos, e quem quiser voltar atrás neste aparelho, ligam as árvores de novo: tinycats:skills-de-arvore = 1)
  const arvoresLigadas = () => { try { return localStorage.getItem('tinycats:skills-de-arvore') === '1'; } catch (e) { return false; } };
  function habsDe(t, arvs, def) {
    return (arvoresLigadas() ? habsDeArvore(t, arvs, def) : []).concat(habsDoEditor(t, def, arvs));
  }
  function habsDeArvore(t, arvs, def) {
    const out = [], al = (() => { if (!t.char) return null; const l = Fichas.get(t.char); return l && l.skills && l.skills.alocados && typeof l.skills.alocados === 'object' ? l.skills.alocados : {}; })();
    const ids = arvs && arvs.length ? arvs : ((PB().ARVORES || {})[def.id] || []);
    for (const aid of ids) {
      const a = typeof Fichas !== 'undefined' && Fichas.arvore ? Fichas.arvore(aid) : null;
      if (!a || !Array.isArray(a.nodes)) continue;
      for (const n of a.nodes) {
        if (!n || !Array.isArray(n.graus) || !n.graus.length) continue;
        const g = al ? Math.floor(Number(al[n.id]) || 0) : 1;
        if (g <= 0) continue;
        const gr = n.graus[Math.min(g, n.graus.length) - 1] || n.graus[0];
        const u = Array.isArray(gr.uso) ? gr.uso.find(x => x && String(x.b || '').trim().toLowerCase() === String(def.barra).toLowerCase()) || gr.uso[0] : null;
        if (!u) continue;
        const v = String(u.v == null ? '' : u.v).trim(), custo = Math.abs(parseInt(v, 10)) || 0;
        const pm = /Exige (?:o patamar|a Mão cheia) \(?(\d+)/i.exec(String(n.desc || '') + ' ' + String(gr.texto || ''));
        out.push({ arv: true, id: n.id, nome: n.nome, grau: Math.min(Math.max(1, g), n.graus.length), custo, inverso: v.startsWith('+'), patamar: pm ? +pm[1] : (/Exige a Mão cheia/i.test(n.desc || '') ? 7 : 0),
          desc: String(gr.texto || '') + (n.desc ? '\n' + String(n.desc).replace(/^[^\n]*\n/, '') : ''), usos: n.usos || [] });
      }
    }
    return out;
  }
  /* (lote 182) As passivas que o personagem já comprou, de todas as árvores da ficha (o NPC sem ficha não tem):
     [{ arv, cat, itens: [{ nome, grau, desc, tipo }] }] — a descrição junta o texto de cada nível comprado. */
  function passivasDe(t) {
    if (arvoresLigadas()) return passivasDeArvore(t);               // (lote 225) as passivas das árvores saíram das Cenas; as do editor vêm no bloco Habilidades
  }
  function passivasDeArvore(t) {
    if (!t.char || typeof Fichas === 'undefined' || !Fichas.arvore) return [];
    const l = Fichas.get(t.char), sk = l && l.skills && typeof l.skills === 'object' ? l.skills : null;
    if (!sk) return [];
    const al = sk.alocados && typeof sk.alocados === 'object' ? sk.alocados : {}, out = [];
    for (const aid of Array.isArray(sk.arvores) ? sk.arvores : []) {
      const a = Fichas.arvore(aid);
      if (!a || !Array.isArray(a.nodes)) continue;
      const itens = [];
      for (const n of a.nodes) {
        const g = Math.floor(Number(al[n && n.id]) || 0);
        if (!n || g <= 0 || !Array.isArray(n.graus) || !n.graus.length) continue;
        const us = Array.isArray(n.usos) ? n.usos : [], tipo = us.includes('passiva') ? 'passiva' : us.includes('melhoria') ? 'melhoria' : '';
        if (!tipo) continue;
        const txt = n.graus.slice(0, Math.min(g, n.graus.length)).map((gr, i) => (i ? 'No nível ' + (i + 1) + ': ' : '') + String(gr && gr.texto || '').trim()).filter(x => x && !/: $/.test(x)).join('\n');
        const narr = /» (.*)$/m.exec(String(n.desc || ''));
        itens.push({ nome: String(n.nome || 'Passiva'), grau: g, tipo, desc: (txt || String(n.desc || '').replace(/^[^\n]*\n/, '')) + (narr ? '\n» ' + narr[1] : '') });
      }
      if (itens.length) out.push({ arv: String(a.nome || ''), cat: String(a.categoria || ''), itens });
    }
    return out;
  }
  /* (lote 216) As passivas e habilidades da ficha (as escritas à mão), para o bloco "Habilidades" do painel, ao lado da
     raça e da classe: [{ id, nome, desc, tipo, usar }]. As ativas e as reativas têm "Usar", que só avisa na mesa (o
     custo, se houver, quem joga desconta à mão); as passivas só aparecem. Só de quem tem ficha. */
  function unicasDoTok(t) {
    if (!t.char || typeof Fichas === 'undefined' || !Fichas.habilidades) return [];
    let L = [];
    try { L = Fichas.habilidades(t.char); } catch (e) { L = []; }
    // (lote 225) as que gastam uma barra que o token tem ficam na aba dessa barra; aqui, as outras (as especiais, as sem custo, as de Vida)
    let nomes = [];
    try { nomes = barrasDoToken(t).map(x => { const d = PB().BARRA[x.id] || {}; return [String(d.barra || '').toLowerCase(), String(x.id || '').toLowerCase()]; }).flat(); } catch (e) { nomes = []; }
    const out = [];
    for (const h of L) {
      if (h.tipo !== 'Passivo' && h.cat === 'classe' && h.vin && !h.custo && nomes.includes('mana')) continue;      // (lote 479)
      if (h.tipo !== 'Passivo' && h.custo && nomes.includes(String(h.custo.b || '').trim().toLowerCase())) continue;
      const Hb = window.TC && window.TC.habilidades, custo = h.custo && (h.custo.v || h.custo.mais) ? (Hb && Hb.custoTxt ? Hb.custoTxt(h.custo) : h.custo.v + ' de ' + h.custo.b) : '';
      // (lote 330) o personagem não tem NENHUMA das barras do custo: aparece travada, com o aviso
      const doTok = (t.bars || []).map(x => String((x && x.n) || '').trim().toLowerCase()), tem = n => { n = String(n || '').trim().toLowerCase(); return nomes.includes(n) || doTok.includes(n); };
      const precisa = h.custo && h.custo.b && (h.custo.v || h.custo.mais) ? [h.custo.b].concat((h.custo.mais || []).map(m => m.b)) : [];
      const semBarra = h.tipo !== 'Passivo' && precisa.length && !precisa.some(tem) ? 'Falta a barra ' + precisa.join(' ou ') : h.nt || h.ct || h.cj ? travaDe({ nt: h.nt, ct: h.ct, cj: h.cj, id: h.id }, ctxRec(), t.char) : '';
      out.push({ oculta: h.tipo !== 'Passivo' && !!(h.ct || h.cj), m: h.m, cat: h.cat, el: h.el, vin: h.vin, exk: h.sp && h.sp.ex ? h.sp.ex.k : '', id: h.id, nome: h.nome + (h.grau ? ' · ' + h.nomeGrau : ''), desc: h.desc, tipo: h.tipo === 'Reativo' ? 'Reação' : h.tipo === 'Passivo' ? 'Passiva' : 'Ativa', custo, usar: h.tipo !== 'Passivo' && !semBarra, falta: semBarra, sp: h.sp, hid: h.id, ed: !!h.sp || h.grau != null, se: h.se || (h.ct && h.ct.se) || undefined, ...(h.ct ? { ctt: h.ct.tt || '?', cv: h.cv } : null) });
      if (h.od) out.push({ id: 'od:' + h.id, nome: '⚡ ' + h.nome + ' · Overdrive', desc: (h.od.txt || '') + (h.od.cheio ? '' : ' (enche com o uso: ' + h.od.v + ' de ' + h.od.max + ')'), tipo: 'Ativa',
        custo: h.od.custo && h.od.custo.v ? h.od.custo.v + ' de ' + h.od.custo.b : '', usar: h.od.cheio && !semBarra, falta: h.od.cheio ? semBarra : 'enchendo', sp: h.od.sp, hid: h.id, ed: true, od: true });
    }
    return out;
  }
  function usarUnica(ator, id) {
    const t = Store.get('tokens', ator.tok), u = (ator.unicas || []).find(x => x.id === id);
    ator.avisoBom = false;
    if (!t || !u || !u.usar) return;
    const l = ator.char ? Fichas.get(ator.char) : null;
    if (Fichas.papel && Fichas.papel() !== 'mestre' && !(l && Fichas.eu && l.dono_id === Fichas.eu())) { ator.avisoU = 'Esta ficha não é sua.'; return; }
    // (lote 225) a habilidade do editor que age no mapa: a mira e a janela Resolver, como as da barra
    const fazer = () => {
      ator.logar(`${ator.nome} usou ${u.nome}${u.custo ? ' (' + u.custo + ')' : ''}.`);
      if (u.ed) ator.depoisDeHab(u);
      publicarLinhas(ator, t);
    };
    if (u.sp && typeof HabAcao !== 'undefined' && HabAcao.comecar(ator, t, { v: 1e9 }, { id: 'ed:' + u.hid, nome: u.nome, desc: u.desc, sp: u.sp, custo: 0, ctt: u.ctt, cv: u.cv, se: u.se }, fazer)) {
      ator.avisoU = u.sp.m === 'alvo' || u.sp.m === 'ponto' ? `${u.nome}: escolha no mapa.` : `${u.nome}: feito no mapa.`; ator.avisoBom = true; return;
    }
    if (u.se) Condic.prepara(t, { id: u.hid, se: u.se });
    fazer();
    ator.avisoU = `${u.nome}: avisado na mesa.${u.custo ? ' Desconte ' + u.custo + ' à mão.' : ''}`; ator.avisoBom = true;
  }
  // os outros tokens da cena, para escolher o Escolhido, o Protegido, o Distraído
  function alvosDe(t) {
    const sc = Store.scene(), out = { alvos: [], aliados: [] };
    if (!sc) return out;
    for (const x of sc.tokens) {
      if (x.id === t.id || x.prop || (x.hidden && !isGM())) continue;
      const nome = tokName(x); if (!nome) continue;
      (deJogador(x) === deJogador(t) ? out.aliados : out.alvos).push({ id: x.id, nome });
    }
    return out;
  }
  const chaveDe = t => (t.char ? 'c:' + t.char : 't:' + t.id);
  function atorDe(t) {
    const bs = barrasDoToken(t);
    if (!bs.length) return null;
    const P0 = PB(), chave = chaveDe(t), m = mem.get(chave) || { aberto: false, aba: 0 };
    const barras = bs.map(x => {
      const b = P0.instancia(x.id, x.v, x.guard, { min: x.min, max: x.max });
      b.ref = x.ref; b.inicioFicha = x.inicio;
      try { b.habs = habsDe(t, x.arvs, P0.BARRA[x.id]); if (typeof HabAcao !== 'undefined') for (const h of b.habs) h.acao = HabAcao.temAcao(h); } catch (e) { b.habs = []; }
      // (lote 329) o custo em %: vira número pela barra (do máximo ou do que tem agora)
      for (const h of b.habs) if (h.cm && h.cm.p) { const r = valorCusto(h.cm, b); h.custo = r.v; h.custoAte = r.ate; }
      return b;
    });
    const ator = { chave, tok: t.id, char: t.char || null, nome: tokName(t), dono: deJogador(t) ? 'jogador' : 'mestre', barras,
      aba: m.aba === 'u' ? 'u' : Math.max(0, Math.min(m.aba || 0, barras.length - 1)), aberto: !!m.aberto, linhas: [],
      rodada: () => (Store.scene() && Store.scene().turn.round) || 1,
      conds: () => ((Store.get('tokens', t.id) || t).conds || []) };          // (lote 195) o Fluxo das agulhas
    ator.logar = texto => { ator.linhas.push(texto); };
    try { ator.passivas = passivasDe(t); } catch (e) { ator.passivas = []; }      // (lote 182) o botão ◆ das passivas
    try { ator.unicas = unicasDoTok(t); } catch (e) { ator.unicas = []; }          // (lote 216) o bloco Habilidades
    if (ator.aba === 'u' && !ator.unicas.some(u => !u.oculta)) ator.aba = 0;
    ator.passAberto = !!m.passAberto;
    Object.assign(ator, alvosDe(t));
    ator.fila = [];
    // (lote 225) cada uso de uma habilidade do editor soma 1 ponto de uso (e enche o Overdrive); subir de grau avisa na mesa
    ator.depoisDeHab = h => {
      // (lote 329) as outras barras do custo (a escolhida no "ou", ou as do "e"): descem agora, junto
      if (h && Array.isArray(h._extra)) {
        for (const x of h._extra) {
          if (x.tn) {      // a barra do token (a Vida): desce no token
            const tk = Store.get('tokens', ator.tok); if (!tk) continue;
            const k = (tk.bars || []).findIndex(y => y && y.n === x.tn); if (k < 0) continue;
            // (lote 407) com sobrevida, o mestre escolhe: paga da sobrevida primeiro ou direto da Vida
            const paga = () => {
              const tk2 = Store.get('tokens', ator.tok); if (!tk2) return; const k2 = (tk2.bars || []).findIndex(y => y && y.n === x.tn); if (k2 < 0) return;
              const bars = tk2.bars.slice(), b0 = bars[k2], antes = Number(b0.v) || 0, x0 = barX(b0), q = barAfter(b0, -x.v); q.v = Math.max(0, q.v); bars[k2] = barWith(b0, q);
              Store.tx('Custo: ' + x.tn, () => Store.upd('tokens', tk2.id, { bars }));
              const daSobre = x0 - barX(bars[k2]);
              ator.logar(`${ator.nome} pagou ${Math.round((antes - bars[k2].v + daSobre) * 10) / 10} de ${x.tn}${daSobre > 0 ? ` (${Math.round(daSobre * 10) / 10} da sobrevida)` : ''} (${String(h.nome).replace(/ · .*$/, '')}).`);
            };
            if (barX(tk.bars[k]) > 0) pedirSobrevida([{ nome: tk.name, x: barX(tk.bars[k]), d: x.v }], paga, `Custo de ${String(h.nome).replace(/ · .*$/, '')}: pagar de onde?`); else paga();
            continue;
          }
          const bb = ator.barras.find(y => y.ref === x.ref); if (!bb) continue; const lo = bb.min != null ? bb.min : bb.def.min; const antes = bb.v; bb.v = Math.max(lo, bb.v - x.v); ator.logar(`${ator.nome} pagou ${antes - bb.v} de ${bb.def.barra} (${String(h.nome).replace(/ · .*$/, '')}).`); }
        delete h._extra;
      }
      if (h) delete h._pago;
      if (!h || !h.ed || !h.hid || !ator.char || !Fichas.usoHab) return;
      const r = Fichas.usoHab(ator.char, h.hid, !!h.od, ctxRec());   // (lote 243: a recarga)
      if (r && r.vale && r.vale.length) ator.logar(`${String(h.nome).replace(/^⚡ /, '').replace(/ · .*$/, '')}, melhor desta vez: ${r.vale.join('; ')}.`);      // (lote 550)
      if (r && r.subiu) { ator.logar(`${ator.nome}: ${String(h.nome).replace(/^⚡ /, '').replace(/ · .*$/, '')} subiu para ${r.subiu}!`); try { const tk = Store.get('tokens', ator.tok); if (tk) publicarLinhas(ator, tk); } catch (e) { /* sem a mesa */ } }
    };
    // (lote 244) a barra do Overdrive à mão (o mestre ou o dono): '+1', '-1', 'cheio', 'vazio'
    if (ator.char && Fichas.odAjustar) ator.odPor = (hid, v) => {
      const n = Fichas.odAjustar(ator.char, hid, v);
      if (n == null) return false;
      try { const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) S0.tocar(v === 'cheio' ? 'critico' : 'clique'); } catch (e) { /* sem som */ }
      setTimeout(render, 60);
      return true;
    };
    ator.pedirMapa = (sp, h) => { if (!ator.pulaMapa) ator.fila.push({ sp, h }); };
    // (lote 241) os encantamentos que este token mantém (as condições marcadas com enc nos tokens da cena)
    ator.encs = encsDe(t);
    const pelaNuvem = (id, como) => typeof Nuvem !== 'undefined' && Nuvem.jogador && Nuvem.jogador() && Nuvem.pedirEnc && Nuvem.pedirEnc(t.id, id, como);
    ator.manterEnc = id => { if (!pelaNuvem(id, 'manter')) mexerEnc(t.id, id, 'manter'); };
    ator.soltarEnc = id => { if (!pelaNuvem(id, 'soltar')) mexerEnc(t.id, id, 'soltar'); };
    // (lote 185) a habilidade que age no mapa (TC.habsAcoes): a mira, e o que ela faz; o mapa antigo por nome fica de fora
    ator.antesDeHab = (b, i, fazer) => {
      const h = (b.habs || [])[i], tok = Store.get('tokens', ator.tok); if (h && tok && h.se) Condic.prepara(tok, h, b);      // (lote 550)
      if (typeof HabAcao === 'undefined' || !h || !tok || h.bloq) return false;      // (travada: o painel diz por quê)
      // (lote 329) o custo com mais de uma barra: "ou" (quem usa escolhe agora) e "e" (todas descem juntas)
      if (h.cm && h.cm.k && Array.isArray(h.cm.mais) && !h._pago) {
        // a outra barra: uma do painel, ou uma barra do token (a Vida fica no token)
        const de = nome => {
          const pb = ator.barras.find(x => x !== b && mesmaBarra(nome, x.def)); if (pb) return pb;
          const n = String(nome || '').trim().toLowerCase(), tb = (tok.bars || []).find(x => x && String(x.n || '').trim().toLowerCase() === n);
          return tb ? { tn: tb.n, v: Number(tb.v) || 0, max: Number(tb.m) || 0, min: 0, def: { barra: tb.n, max: Number(tb.m) || 0, min: 0 } } : null;
        };
        const outras = h.cm.mais.map(m => { const bb = de(m.b), r = bb ? valorCusto(m, bb) : { v: 0, ate: 0 }; return { m, bb, v: r.v, ate: r.ate }; });
        // (lote 330) cada barra pode ter a sua faixa: a fixa paga direto; a de faixa vai para o mestre escolher
        const alvoDe = o => (o.bb.tn ? { tn: o.bb.tn } : { ref: o.bb.ref }), poe = o => {
          if (o.ate > o.v) h._fx = (h._fx || []).concat([Object.assign({ b: o.bb.def.barra, min: o.v, max: o.ate }, alvoDe(o))]);
          else h._extra = (h._extra || []).concat([Object.assign({ v: o.v }, alvoDe(o))]);
        };
        const seguir = () => { h._pago = true; if (!ator.antesDeHab(b, i, fazer)) fazer(); render(); };
        if (h.cm.k === 'e') {
          const falta = outras.find(o => !o.bb || o.v > o.bb.v);
          if (falta) { toast(`${h.nome}: ${falta.bb ? 'falta ' + falta.m.b + ' (custa ' + falta.v + ')' : 'este personagem não tem a barra ' + falta.m.b}.`, { key: 'hab-ped' }); return true; }
          delete h._extra; delete h._fx; outras.forEach(poe);
          seguir(); return true;
        }
        const ops = [{ bb: b, v: h.custo, ate: h.custoAte, prim: true }].concat(outras);
        const rot = o => (o.ate > o.v ? o.v + ' a ' + o.ate : o.v) + ' de ' + (o.bb ? o.bb.def.barra : o.m.b) + (o.bb ? ` (tem ${o.bb.v})` : ' (não tem esta barra)');
        UI.modal({ title: String(h.nome).replace(/ · .*$/, '') + ': pagar com qual?', body: elH('p', { class: 'hint', text: 'Esta habilidade aceita mais de uma barra. Escolha de qual sai o custo.' }),
          actions: [{ label: 'Cancelar' }].concat(ops.map(o => {
            const pode = !!o.bb && o.v <= o.bb.v;
            return { label: (pode ? '' : '✕ ') + rot(o), kind: pode ? 'primary' : undefined, disabled: !pode, run: () => {
              if (!pode) { toast(`Não dá: ${rot(o)}.`, { key: 'hab-ped' }); return; }
              delete h._extra; delete h._fx; if (!o.prim) { poe(o); h.custo = 0; h.custoAte = 0; }
              seguir();
            } };
          })) });
        return true;
      }
      // (lote 317) a faixa de custo: o mestre escolhe quanto (de … a …). O jogador não paga nada agora: o pedido vai ao
      // mestre, e a barra só desce quando ele aceitar, no valor que ele escolher. O mestre, no NPC dele, escolhe antes.
      // (lote 330) e a faixa das outras barras (h._fx): o mestre escolhe cada uma, separado
      const faixas = (h.custoAte > h.custo && !h.inverso ? [{ b: b.def.barra, min: h.custo, max: h.custoAte, sug: h.custoSug, prim: true }] : []).concat(h._fx || []);
      if (faixas.length) {
        if (h.custoAte > h.custo && h.custo > b.v) return false;                             // (o painel avisa: falta barra)
        const temDe = f => (f.prim ? b.v : f.tn ? Number(((tok.bars || []).find(x => x && x.n === f.tn) || {}).v) || 0 : ((ator.barras.find(x => x.ref === f.ref) || {}).v || 0));
        const falta = faixas.find(f => !f.prim && f.min > temDe(f));
        if (falta) { toast(`${h.nome}: falta ${falta.b} (o mínimo é ${falta.min}).`, { key: 'hab-ped' }); delete h._fx; delete h._pago; return true; }
        const aplicar = vals => { faixas.forEach((f, k) => { const v = vals[k]; if (f.prim) h.custo = v; else h._extra = (h._extra || []).concat([Object.assign({ v }, f.tn ? { tn: f.tn } : { ref: f.ref })]); }); h.custoAte = 0; delete h._fx; };
        const fx = { b: faixas[0].b, min: faixas[0].min, max: faixas[0].max }; if (faixas[0].sug != null) fx.sug = faixas[0].sug; if (faixas.length > 1) fx.mais = faixas.slice(1).map(f => ({ b: f.b, min: f.min, max: f.max }));
        if (isGM() || !deJogador(tok)) {
          escolherCustos(h.nome, faixas, faixas.map(temDe), vals => { aplicar(vals); if (!ator.antesDeHab(b, i, fazer)) fazer(); render(); });
          return true;
        }
        const pid = uid('fx'); pendFaixa.set(pid, { tok: tok.id, hid: h.id, b: b.def.id, nome: h.nome, t0: Date.now(), extra: h._extra || null, faixas: faixas.map(f => (f.prim ? { prim: true } : f.tn ? { tn: f.tn } : { ref: f.ref })) });
        const hh = Object.assign({}, h, { faixa: Object.assign({ pid }, fx) });
        if (!HabAcao.comecar(ator, tok, b, hh, () => {})) {
          const ok = typeof Nuvem !== 'undefined' && Nuvem.usarHab && Nuvem.usarHab({ t: 'hab', de: tok.id, hab: { id: h.id, nome: String(h.nome).replace(/ · .*$/, ''), grau: h.grau || 1, texto: String(h.desc || '').split('\n')[0] }, fx: hh.faixa, alvos: [] });
          toast(ok ? `${h.nome}: o pedido foi ao mestre. Ele escolhe quanto custa (de ${fx.min} a ${fx.max} de ${fx.b}).` : `${h.nome}: a mesa precisa estar no ar para pedir ao mestre.`, { key: 'hab-ped', long: true });
          if (!ok) pendFaixa.delete(pid);
        }
        return true;
      }
      // (lote 188) a habilidade de transformação com imagem na ficha: o token veste a forma depois de gastar a barra
      const veste = () => { if (HabAcao.temForma(tok, h)) HabAcao.forma(tok.id, h); };
      if (HabAcao.comecar(ator, tok, b, h, () => { ator.pulaMapa = true; try { fazer(); } finally { ator.pulaMapa = false; } veste(); })) return true;
      if (HabAcao.temForma(tok, h) && !(h.patamar && b.v < h.patamar) && !(!h.inverso && h.custo > b.v)) { fazer(); veste(); return true; }
      return false;
    };
    return ator;
  }

  /* ---------------- gravar ---------------- */
  const P0g = () => PB().guardar;
  function gravar(ator, rotulo) {
    const t = Store.get('tokens', ator.tok);
    if (!t) return;
    if (ator.char) {
      const rec = {}, pb = {};
      for (const b of ator.barras) { rec[b.ref] = b.v; pb[b.def.id] = P0g()(b); }
      if (!Fichas.gravarPainel(ator.char, rec, pb)) toast('Não deu para gravar: esta ficha não é sua.');
    } else {
      const bars = t.bars.slice(), pb = Object.assign({}, t.pb || {});
      for (const b of ator.barras) {
        const i = bars.findIndex(x => x && x.ref === b.ref);
        if (i >= 0 && bars[i].v !== b.v) bars[i] = barWith(bars[i], { v: b.v });
        pb[b.def.id] = P0g()(b);
      }
      Store.tx(rotulo || 'Painel de barras', () => Store.upd('tokens', t.id, { bars, pb }));
    }
    publicarLinhas(ator, t);
    if (ator.fila && ator.fila.length) porNoMapa(ator, t, ator.fila.splice(0));
  }
  // as linhas vão para a mesa ao vivo (token escondido, ou sem o nome à mostra: só o mestre vê); fora da mesa, um aviso
  function publicarLinhas(ator, t) {
    const l = ator.linhas.splice(0);
    if (!l.length) return;
    const T = window.TC && window.TC.ponte, naMesa = T && T.estado && T.estado.mesa && typeof T.publicar === 'function';
    for (const texto of l) {
      if (naMesa) { try { T.publicar('cena', { kind: 'uso', titulo: String(texto).slice(0, 120), resumo: '', total: null, char: t.char || null, oculto: !!(t.hidden || t.showName === false), dd: [] }); } catch (e) { /* sem a casca */ } }
    }
    if (!naMesa) toast(l[l.length - 1], { key: 'painel-barras' });
  }

  /* (lote 107) O que as habilidades põem no mapa: os tokens (o esqueleto, a torreta, os lobos…) e as áreas (a Corrente, a
     fumaça, o muro…), perto de quem usou, com a duração em turnos (contada na vez de quem usou). O jogador arrasta para o
     lugar certo. No aparelho do jogador, vira pedido ao mestre (ver Proj.validar: só o que vem do painel, e com limite). */
  const MAX_INV = 8;
  function porNoMapa(ator, t, fila) {
    const sc = Store.scene();
    if (!sc || !Store.get('tokens', t.id)) return;
    const cell = sc.cell, cx = t.x + t.size * cell / 2, cy = t.y + t.size * cell / 2;
    const vez = sc.turn && Array.isArray(sc.turn.list) ? sc.turn.list.find(e => e.token === t.id) : null;
    const quem = deJogador(t) ? (t.owner && t.owner !== '*' ? t.owner : (App.viewer || null)) : null;
    const novos = [], areas = [];
    for (const { sp } of fila) {
      const n = Math.max(1, Math.min(6, sp.n || 1));
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + 0.6, dist = (t.size / 2 + 0.9 + (sp.tam || 1) / 2) * cell;
        if (sp.k === 'token') {
          const tam = [0.5, 1, 2].includes(sp.tam) ? sp.tam : 1;
          const bars = barDefaults().map((b, j) => (j === 0 && sp.vida > 0 ? Object.assign({}, b, { v: sp.vida, m: sp.vida, on: true }) : Object.assign({}, b, { on: false })));
          novos.push(newToken(sc, Math.round(cx + Math.cos(ang) * dist - tam * cell / 2), Math.round(cy + Math.sin(ang) * dist - tam * cell / 2), {
            name: String(sp.nome).slice(0, 40), color: sp.cor, size: tam, owner: quem, bars, barVis: sp.vida > 0 ? 'bar' : 'none',
            inv: { d: Math.max(1, Math.min(20, sp.turnos || 3)), at: vez ? vez.id : null, de: t.id } }));
        } else if (sp.k === 'area') {
          const linha = sp.forma === 'line';
          const x = linha ? cx : cx + (n > 1 ? Math.cos(ang) * cell * 1.5 : 0), y = linha ? cy : cy + (n > 1 ? Math.sin(ang) * cell * 1.5 : 0);
          areas.push({ id: uid('fx'), fx: FX.P[sp.fx] ? sp.fx : 'fogo', k: linha ? 'line' : 'circ', x, y, r: Math.max(0.5, Math.min(12, linha ? sp.r * 2 : sp.r)), w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8,
            token: null, gm: false, by: quem || undefined, pb: true, seed: Math.floor(Math.random() * 99998) + 1, dur: Math.max(1, Math.min(20, sp.turnos || 1)), dur0: Math.max(1, Math.min(20, sp.turnos || 1)), at: vez ? vez.id : null, apply: null });
        }
      }
    }
    const dele = sc.tokens.filter(x => x.inv && x.inv.de === t.id).length;
    const cabe = Math.max(0, MAX_INV - dele), cortados = novos.length - cabe;
    if (!novos.length && !areas.length) return;
    Store.tx('Painel: pôr no mapa', () => { novos.slice(0, cabe).forEach(x => Store.add('tokens', x)); areas.forEach(e => Store.add('effects', e)); });
    if (cortados > 0) toast(`Só cabem ${MAX_INV} invocações de ${ator.nome} no mapa ao mesmo tempo.`);
  }

  /* ---------------- desfazer (os últimos toques neste aparelho) ---------------- */
  const foto = ator => ator.barras.map(b => ({ id: b.def.id, v: b.v, g: P0g()(b) }));
  function antesDeMexer(ator) {
    const l = hist.get(ator.chave) || [];
    l.push(foto(ator));
    if (l.length > 12) l.shift();
    hist.set(ator.chave, l);
  }
  function desfazer(ator) {
    const l = hist.get(ator.chave) || [], f = l.pop();
    if (!f) return;
    const P0 = PB();
    for (const x of f) {
      const i = ator.barras.findIndex(b => b.def.id === x.id);
      if (i < 0) continue;
      const b = ator.barras[i], antes = b.v, nb = P0.instancia(x.id, x.v, x.g, { min: b.min, max: b.max });
      nb.ref = b.ref; nb.inicioFicha = b.inicioFicha;
      ator.barras[i] = nb;
      if (antes !== nb.v) ator.logar(`${ator.nome}: ${b.def.barra} volta a ${P0.mostra(nb)} (desfeito).`);
    }
    gravar(ator, 'Painel de barras: desfazer');
  }

  /* ---------------- quem aparece ---------------- */
  // os tokens da cena com barra, e os da vez
  const daVez = sc => { const tn = sc.turn; if (!tn || !tn.on) return []; const e = tn.list.find(x => x.id === tn.cur); return e ? vezToks(e, sc) : []; };
  function meus(sc) {
    if (isGM()) return [];
    return sc.tokens.filter(t => ownsTok(t) && t.char && !t.prop && (() => { const l = Fichas.get(t.char); return !!(l && (l.dono_id === App.viewer || (typeof Fichas.eu === 'function' && Fichas.eu() && l.dono_id === Fichas.eu()))); })());
  }
  // a vez mudou: o painel de quem joga agora abre (o do jogador, no aparelho dele; o do NPC, no do mestre)
  function acompanharVez(sc) {
    const tn = sc.turn, cur = tn && tn.on ? tn.cur : null;
    if (cur === ultCur) return;
    const primeira = ultCur === undefined;
    ultCur = cur;
    const vez = daVez(sc);
    if (!primeira && cur) for (const t of vez) perguntar(t, 'turno', 'começou o turno');   // (lote 243) a reação do começo do turno
    if (isGM()) {
      const npc = vez.find(t => !deJogador(t) && barrasDoToken(t).length);
      if (npc) { focoNpc = npc.id; const k = chaveDe(npc); mem.set(k, Object.assign({}, mem.get(k), { aberto: true })); }
      else if (!primeira) focoNpc = null;
      return;
    }
    for (const t of meus(sc)) {
      const k = chaveDe(t), naVez = vez.some(x => x.id === t.id);
      mem.set(k, Object.assign({ aba: 0 }, mem.get(k), { aberto: naVez }));
    }
  }

  /* ---------------- (lote 243) as reações ----------------
     As habilidades Reativas do editor têm um gatilho (h.gat): 'dano' (o token perdeu Vida — pelo ataque ou à mão),
     'aliado' (um aliado caiu a 0), 'turno' (começou a vez dele) e 'perto' (um inimigo chegou a 1 cédula). Na hora, o
     aparelho do dono do token (o do jogador; o do mestre, para os NPCs ou fora de uma mesa) pergunta "Usar reação?",
     com as reações que dá para pagar agora. Escolher uma usa a habilidade como pelo painel (a mira, se tiver). */
  const NOME_GAT = { dano: 'perdeu Vida', aliado: 'viu um aliado cair', turno: 'começou o turno', perto: 'tem um inimigo perto' };
  function pergunto(t) {
    if (!t || !t.char || t.prop || !ligado()) return false;
    const sc = Store.scene(); if (!sc) return false;
    if (isGM()) return !deJogador(t) || !(typeof Nuvem !== 'undefined' && Nuvem.on && Nuvem.on());
    return meus(sc).some(x => x.id === t.id);
  }
  function reacoesDe(t, gat) {
    const a = atorDe(t), out = [];
    if (!a) return out;
    a.barras.forEach((b, bi) => (b.habs || []).forEach((h, i) => {
      if (!h.ed || h.gat !== gat || h.bloq) return;
      if (!h.inverso && h.custo > b.v) return;
      if (h.patamar && b.v < h.patamar) return;
      out.push({ bi, i, h, b });
    }));
    return out;
  }
  const filaReac = [], vistos = new Map();
  let reacAberta = false;
  function perguntar(t, gat, motivo) {
    if (!pergunto(t)) return false;
    const k = t.id + ':' + gat, agora = Date.now();
    if (vistos.has(k) && agora - vistos.get(k) < 1500) return false;     // (o mesmo golpe não pergunta duas vezes)
    if (!reacoesDe(t, gat).length) return false;
    vistos.set(k, agora);
    filaReac.push({ tok: t.id, gat, motivo });
    setTimeout(proximaReac, 120);   // (depois que a janela que mudou a Vida fechar)
    return true;
  }
  function proximaReac() {
    if (reacAberta || !filaReac.length) return;
    if (document.querySelector('.scrim .modal')) { setTimeout(proximaReac, 700); return; }   // outra janela aberta: espera
    const p = filaReac.shift(), t = Store.get('tokens', p.tok), L = t ? reacoesDe(t, p.gat) : [];
    if (!t || !L.length) return proximaReac();
    reacAberta = true;
    try { const S0 = window.TinySom || (window.top && window.top.TinySom); if (S0) S0.tocar('revela'); } catch (e) { /* sem som */ }
    const fim = () => { reacAberta = false; setTimeout(proximaReac, 80); };
    const Hb = window.TC && window.TC.habilidades;
    const card = UI.modal({
      title: 'Usar reação?', cls: 'rq-janela',
      body: h('div', {},
        h('p', { class: 'modal-p', text: `${tokName(t)} ${p.motivo || NOME_GAT[p.gat] || ''}.` }),
        h('div', { class: 'rq-hab' }, ...L.map(r => h('button', { type: 'button', class: 'btn', 'data-reac': r.bi + ':' + r.i,
          onclick: () => { UI.closeModal ? UI.closeModal() : (card && card.closest('.scrim') && card.closest('.scrim').remove()); fim(); usarReacao(t.id, r.bi, r.i); } },
          h('b', { text: String(r.h.nome) }), h('span', { text: ` · ${r.h.custo ? r.h.custo + ' de ' + r.b.def.barra : 'sem custo'}` + (r.h.rec && Hb ? ' · ' + Hb.textoRecarga(r.h.rec) : '') }))))),
      actions: [{ label: 'Não usar', run: () => { fim(); } }],
      onCancel: fim,
    });
    return card;
  }
  function usarReacao(tokId, bi, i) {
    const t = Store.get('tokens', tokId), a = t && atorDe(t);
    if (!a || !a.barras[bi]) return false;
    const b = a.barras[bi], o = opcoes(a);
    const fazer = () => { o.aoAntes(a, b); PB().usarHab(a, b, i); o.aoMexer(a); render(); };
    if (a.antesDeHab && a.antesDeHab(b, i, fazer)) { render(); return true; }
    fazer();
    return true;
  }
  // (lote 527) devolve Mana (o descarte de uma carta) → quanto entrou
  function devolveMana(tokId, n) { const t = Store.get('tokens', tokId), a = t && atorDe(t), b = a && a.barras.find(x => x.def.id === 'mana'); if (!b) return 0; const v0 = b.v; antesDeMexer(a); b.v = Math.min(b.max, b.v + n); gravar(a); render(); return b.v - v0; }
  // (lote 544) paga direto (o equipamento posto numa invocação) → true se deu
  const barraDoCusto = (a, c) => a && a.barras.find(x => x.def.barra === c.b || x.def.id === c.b) || (a && a.barras.find(x => x.def.id === 'mana'));
  function temMana(tokId, c) { if (!c || !(c.v > 0)) return true; const t = Store.get('tokens', tokId), b = barraDoCusto(t && atorDe(t), c); return !!b && b.v >= c.v; }
  function pagar(tokId, c) { if (!c || !(c.v > 0)) return true; const t = Store.get('tokens', tokId), a = t && atorDe(t), b = barraDoCusto(a, c); if (!b || b.v < c.v) return false; antesDeMexer(a); b.v -= c.v; gravar(a); render(); return true; }
  // (lote 505) a música lançada pela partitura: o mesmo caminho do painel
  function lancarHab(tokId, hid) {
    const t = Store.get('tokens', tokId), a = t && atorDe(t); if (!a) return false;
    for (let bi = 0; bi < a.barras.length; bi++) { const i = (a.barras[bi].habs || []).findIndex(h => h.hid === hid && !h.od); if (i >= 0) { const r = usarReacao(tokId, bi, i); if (a.aviso) toast(a.aviso, { key: 'partitura' }); return r; } }
    if (!(a.unicas || []).some(u => u.hid === hid && !u.od)) return false;
    usarUnica(a, hid); if (a.avisoU) toast(a.avisoU, { key: 'partitura' }); render(); return true;
  }
  const pertoDe = (sc, a, b) => { const c = sc.cell, ax = a.x + a.size * c / 2, ay = a.y + a.size * c / 2, bx = b.x + b.size * c / 2, by = b.y + b.size * c / 2;
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= ((a.size + b.size) / 2 + 1) * c + 1; };
  // o que muda no mapa (Store 'live', com o estado de antes): a Vida que desce, o aliado que cai, o inimigo que chega
  function aoLive(op, inv) {
    try {
      if (!inv || op.t !== 'upd' || op.c !== 'tokens' || !inv.p || !ligado()) return;
      const sc = Store.scene(), t = Store.get('tokens', op.id);
      if (!sc || !t) return;
      if (op.p.bars && inv.p.bars && op.p.bars.length === inv.p.bars.length) {
        let caiu = false, perdeu = 0;
        op.p.bars.forEach((b, i) => { const a = inv.p.bars[i]; if (!a || !b || !ehVida(b) || a.n !== b.n) return; if (b.v < a.v) perdeu += a.v - b.v; if (a.v > 0 && b.v <= 0) caiu = true; });
        if (perdeu > 0 && !caiu) perguntar(t, 'dano', `perdeu ${Math.round(perdeu * 10) / 10} de Vida`);
        if (caiu) for (const x of sc.tokens) if (x.id !== t.id && !x.prop && deJogador(x) === deJogador(t)) perguntar(x, 'aliado', `viu ${tokName(t)} cair`);
      }
      if (('x' in op.p || 'y' in op.p) && 'x' in inv.p && !t.prop) {
        const antes = Object.assign({}, t, { x: inv.p.x, y: inv.p.y != null ? inv.p.y : t.y });
        for (const x of sc.tokens) {
          if (x.id === t.id || x.prop || deJogador(x) === deJogador(t) || (x.hidden && !isGM())) continue;
          if (pertoDe(sc, t, x) && !pertoDe(sc, antes, x)) perguntar(x, 'perto', `viu ${tokName(t)} chegar perto`);
        }
      }
    } catch (e) { /* a reação é um extra: nunca quebra o mapa */ }
  }

  /* ---------------- desenhar ---------------- */
  function garantirHost() {
    if (host && host.isConnected) return host;
    const stage = document.getElementById('stage');
    if (!stage) return null;
    host = h('div', { class: 'pb-host', id: 'pbHost' });
    stage.appendChild(host);
    return host;
  }
  function elDe(chave) {
    let el = els.get(chave);
    if (el && el.isConnected) return el;
    el = h('section', { class: 'pb', 'data-ator': chave });
    PB().ligarPainel(el);
    els.set(chave, el);
    return el;
  }
  const assinatura = (ator, o) => JSON.stringify([ator.char && Fichas.musica ? ((Fichas.musica(ator.char, ctxRec()) || {}).s || {}).l : 0, ator.nome, ator.aberto, ator.aba, ator.passAberto, (ator.passivas || []).map(g => g.itens.length), (ator.unicas || []).map(u => [u.id, u.nome, u.desc, u.custo, u.falta]), ator.barras.map(b => [b.def.id, b.v, b.min, b.max, P0g()(b), (b.habs || []).filter(h => /^Voltar · /.test(h.nome)).length]), o.papel, o.desfazer, o.esconder]);
  function opcoes(ator) {
    const gm = isGM();
    return {
      papel: gm ? 'mestre' : 'jogador', desfazer: (hist.get(ator.chave) || []).length > 0, esconder: !gm,
      aoAntes: a => antesDeMexer(a),
      aoMexer: a => { gravar(a); mem.set(a.chave, { aberto: a.aberto, aba: a.aba, passAberto: !!a.passAberto }); },
      aoPassivas: a => { mem.set(a.chave, Object.assign({}, mem.get(a.chave), { aberto: a.aberto, aba: a.aba, passAberto: !!a.passAberto })); },
      aoDesfazer: a => desfazer(a),
      aoUnica: (a, id) => { usarUnica(a, id); mem.set(a.chave, { aberto: a.aberto, aba: a.aba, passAberto: !!a.passAberto }); },
      aoAbrir: a => { mem.set(a.chave, { aberto: true, aba: a.aba, passAberto: !!a.passAberto }); if (gm) focoNpc = a.tok; },
      aoFechar: a => { a.aberto = false; a.passAberto = false; mem.set(a.chave, { aberto: false, aba: a.aba, passAberto: false }); if (gm) { focoNpc = null; render(); } },
      aoEsconder: () => { esconder(true); escondidoMem = true; render(); toast('Painel de barras escondido neste aparelho. Para mostrar de novo: selecione o seu token → Painel de barras.', { long: true, action: 'Mostrar', run: () => { esconder(false); escondidoMem = false; render(); } }); },
      aoDesenhar: () => {}
    };
  }
  function render() {
    const sc = Store.scene();
    calcularSelos(sc);
    const hst = garantirHost();
    if (!hst) return;
    const ativos = [];
    if (sc && ligado()) {
      acompanharVez(sc);
      if (isGM()) {
        const t = focoNpc ? Store.get('tokens', focoNpc) : null;
        const a = t && !deJogador(t) ? atorDe(t) : null;
        if (a) { a.aberto = true; ativos.push(a); } else if (focoNpc && !t) focoNpc = null;
      } else if (!estaEscondido()) {
        for (const t of meus(sc)) { const a = atorDe(t); if (a) ativos.push(a); }
      }
    }
    Partitura.render(sc);      // (lote 505)
    MaoCartas.render(sc);      // (lote 526)
    Vento.render(sc);      // (lote 542)
    // o aberto primeiro (embaixo, no canto); as moedas em cima dele
    ativos.sort((a, b) => (a.aberto === b.aberto ? 0 : a.aberto ? 1 : -1));
    const ficam = new Set(), ordem = [];
    for (const a of ativos) {
      const el = elDe(a.chave), o = opcoes(a), ass = assinatura(a, o);
      // (os toques do painel mexem no ator do elemento: um ator novo só entra quando os dados mudaram)
      if (el._ass !== ass || !el.isConnected) { el._ator = a; el._opts = o; el._ass = ass; PB().desenharPainel(el); }
      else el._opts = o;
      ordem.push(el); ficam.add(a.chave);
    }
    for (const [k, el] of els) if (!ficam.has(k)) { el.remove(); els.delete(k); }
    // (só reordena quando a ordem mudou: mexer no elemento tira o foco de quem está nele)
    if (ordem.some((el, i) => hst.children[i] !== el)) for (const el of ordem) hst.appendChild(el);
    hst.hidden = !ativos.length;
    hst.classList.toggle('com-aberto', ativos.some(a => a.aberto));
    // (a base do mapa — os avisos, a faixa do token — encolhe para não ficar embaixo do painel)
    const st = document.getElementById('stage');
    if (st) { st.classList.toggle('pb-on', ativos.length > 0); st.classList.toggle('pb-aberto', ativos.some(a => a.aberto)); if (ativos.length) st.style.setProperty('--pb-w', (hst.offsetWidth + 20) + 'px'); }
  }

  /* ---------------- o selo do mestre (no mapa) ---------------- */
  function calcularSelos(sc) {
    selos = new Map();
    if (!sc || !isGM() || !ligado()) return;
    for (const t of sc.tokens) {
      if (t.prop) continue;
      const a = atorDe(t);
      if (a) selos.set(t.id, { partes: PB().seloDe(a), npc: !deJogador(t), titulo: `${a.nome}: ${a.barras.map(b => b.def.barra + ' ' + PB().mostra(b)).join(', ')}` });
    }
    Render.request();
  }
  const imgs = new Map();
  function imgIcone(id, cor) {
    const k = id + cor;
    let im = imgs.get(k);
    if (im) return im.complete && im.naturalWidth ? im : null;
    im = new Image();
    im.onload = () => Render.request();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PB().iconeSolto(id, cor, 48));
    imgs.set(k, im);
    return null;
  }
  // desenha o selo do token no canto de cima, à direita (chamado pelo desenho do mapa, só para o mestre)
  function desenharSelo(c, t, sc, px) {
    if (!selos.size) return;
    const sl = selos.get(t.id);
    if (!sl) return;
    const s = t.size * sc.cell;
    if (s / px < 18) return;          // (o token pequeno demais na tela: sem selo)
    // (o tamanho acompanha o do token, entre 13 e 18 pontos na tela, como os outros selos: de longe, ele encolhe e não
    // cobre o vizinho)
    const hh = clamp(s * 0.3, 13 * px, 18 * px), u = hh / 18, ic = 12.5 * u, pad = 5 * u, gap = 3 * u;
    c.save();
    c.font = `800 ${11.5 * u}px ${FONT_UI}`; c.textBaseline = 'middle';
    // (lote 172) a marca pode ser um desenho (p.simb, de TC.simbolos) com um número ao lado
    const larg = sl.partes.map(p => pad + (p.simb ? ic + (p.marca ? c.measureText(p.marca).width + 1.5 * u : 0) : p.marca ? c.measureText(p.marca).width : ic) + gap + c.measureText(p.n).width + pad);
    const total = larg.reduce((a, b) => a + b, 0);
    const x0 = t.x + s * 0.68, y0 = t.y - hh * 0.55;
    let x = x0;
    sl.partes.forEach((p, i) => {
      const w = larg[i], r = hh / 2, esq = i === 0, dir = i === sl.partes.length - 1;
      c.beginPath();
      c.moveTo(x + (esq ? r : 0), y0); c.lineTo(x + w - (dir ? r : 0), y0);
      if (dir) c.arc(x + w - r, y0 + r, r, -Math.PI / 2, Math.PI / 2); else c.lineTo(x + w, y0 + hh);
      c.lineTo(x + (esq ? r : 0), y0 + hh);
      if (esq) c.arc(x + r, y0 + r, r, Math.PI / 2, Math.PI * 1.5); else c.lineTo(x, y0);
      c.closePath();
      c.fillStyle = '#16191F'; c.fill();
      c.strokeStyle = p.cor; c.lineWidth = 1.5 * u; c.stroke();
      let cx = x + pad;
      if (p.simb) {
        c.save(); c.translate(cx, y0 + (hh - ic) / 2); c.scale(ic / 24, ic / 24);
        c.strokeStyle = p.cor; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(p.simb.d)); c.restore();
        cx += ic;
        if (p.marca) { c.fillStyle = p.cor; c.textAlign = 'left'; cx += 1.5 * u; c.fillText(p.marca, cx, y0 + hh / 2 + 0.5 * u); cx += c.measureText(p.marca).width; }
      } else if (p.marca) { c.fillStyle = p.cor; c.textAlign = 'left'; c.font = `700 ${12 * u}px ${FONT_UI}`; c.fillText(p.marca, cx, y0 + hh / 2 + 0.5 * u); cx += c.measureText(p.marca).width; c.font = `800 ${11.5 * u}px ${FONT_UI}`; }
      else { const im = imgIcone(p.id, p.cor); if (im) c.drawImage(im, cx, y0 + (hh - ic) / 2, ic, ic); cx += ic; }
      c.fillStyle = '#ECE7DC'; c.textAlign = 'left'; c.fillText(p.n, cx + gap, y0 + hh / 2 + 0.5 * u);
      x += w;
    });
    c.restore();
    hits.push({ tok: t.id, x: x0, y: y0, w: total, h: hh });
  }
  // (o desenho do mapa recomeça os alvos a cada quadro)
  const novoQuadro = () => { hits = []; };
  // o clique no mapa caiu num selo? (do NPC: abre o painel dele; do jogador: diz o que tem)
  function cliqueNoSelo(p) {
    if (!hits.length || !isGM() || !ligado()) return false;
    const hit = hits.slice().reverse().find(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (!hit) return false;
    const sl = selos.get(hit.tok);
    if (!sl) return false;
    if (sl.npc) abrirNpc(hit.tok);
    else toast(sl.titulo, { key: 'painel-selo' });
    return true;
  }
  // (lote 246) abrir o painel do token clicado na barra de turnos: o NPC (mestre) ou um token do próprio jogador
  function abrirDe(id) {
    const t = Store.get('tokens', id), sc = Store.scene();
    if (!t || !sc || !ligado()) return;
    if (!deJogador(t)) { if (isGM()) abrirNpc(id); return; }
    if (!meus(sc).some(x => x.id === id)) return;
    const k = chaveDe(t); mem.set(k, Object.assign({ aba: 0 }, mem.get(k), { aberto: true })); render();
  }
  function abrirNpc(id) {
    const t = Store.get('tokens', id);
    if (!t || deJogador(t)) return;
    focoNpc = id;
    const k = chaveDe(t);
    mem.set(k, Object.assign({ aba: 0 }, mem.get(k), { aberto: true }));
    render();
    const el = els.get(k); if (el) { const b = el.querySelector('.pb-x[data-a="__recolher"]'); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------------- turno e fim do combate (no aparelho de quem passa a vez) ---------------- */
  /* (lote 241) Os encantamentos mantidos: cada condição posta por um encantamento guarda enc (a habilidade), encDe (o
     token de quem lançou), encR (a rodada paga), encC (o custo) e encN (o nome). → [{ id, nome, c, pago, alvos }] */
  function encsDe(t) {
    const sc = Store.scene(); if (!sc) return [];
    const r = (sc.turn && sc.turn.round) || 1, por = new Map();
    for (const x of sc.tokens) for (const [cid, i] of Object.entries(x.cinfo || {})) {
      if (!i || !i.enc || i.encDe !== t.id || !(x.conds || []).includes(cid)) continue;
      const e = por.get(i.enc) || { id: i.enc, nome: i.encN || 'Encantamento', c: i.encC || 1, pago: true, alvos: [], conds: [] };
      if (!(i.encR >= r)) e.pago = false;
      const nm = tokName(x); if (nm && !e.alvos.includes(nm)) e.alvos.push(nm);
      e.conds.push([x.id, cid]);
      por.set(i.enc, e);
    }
    return [...por.values()];
  }
  function mexerEnc(deId, encId, como, semTx) {
    const sc = Store.scene(); if (!sc) return;
    const r = (sc.turn && sc.turn.round) || 1;
    const faz = () => {
      for (const x of sc.tokens) {
        const info = Object.assign({}, x.cinfo || {}); let mudou = false, conds = (x.conds || []).slice();
        for (const [cid, i] of Object.entries(info)) {
          if (!i || i.enc !== encId || i.encDe !== deId) continue;
          if (como === 'manter') info[cid] = Object.assign({}, i, { encR: r });
          else { delete info[cid]; conds = conds.filter(c => c !== cid); }
          mudou = true;
        }
        if (mudou) Store.upd('tokens', x.id, { conds, cinfo: info });
      }
    };
    if (semTx) faz(); else Store.tx(como === 'manter' ? 'Manter o encantamento' : 'Soltar o encantamento', faz);
  }
  /* No fim do turno de quem lançou, o encantamento que não foi pago nesta rodada acaba; no começo, o que não dá para
     pagar (falta barra) acaba também. */
  function encsNaVez(toks, momento) {
    for (const t of toks) {
      const L = encsDe(t); if (!L.length) continue;
      const a = atorDe(t), b = a && (a.barras.find(x => x.def.id === 'mana') || a.barras[0]);
      for (const e of L) {
        const acaba = momento === 'fim' ? !e.pago : (!e.pago && (!b || b.v < e.c));
        if (!acaba) continue;
        mexerEnc(t.id, e.id, 'soltar');
        try { if (typeof toast === 'function') toast(`${e.nome} acabou: ${momento === 'fim' ? 'não foi mantido nesta rodada' : 'falta ' + (b ? b.def.barra : 'barra') + ' para manter'}.`); } catch (er) { /* sem aviso */ }
      }
    }
  }
  function rodarEm(toks, fn, rotulo) {
    const P0 = PB();
    for (const t of toks) {
      const a = atorDe(t);
      if (!a) continue;
      const antes = JSON.stringify(foto(a));
      fn(P0, a);
      if (JSON.stringify(foto(a)) !== antes || a.linhas.length) gravar(a, rotulo);
    }
  }
  /* (lote 565) O GANHO DE MANA: o mestre escolhe, na aba Turnos, quando ela entra (q: 'vez' no turno de cada um, 'rodada' para todos de uma
     vez no começo da rodada, 'nao' só à mão), quanto (n) e se entra na primeira rodada (p). Vale para a mesa; muda até no meio da luta.
     d: a última rodada em que todos ganharam (quem muda a regra no meio dela não faz ninguém ganhar duas vezes) */
  const manaCfg = () => { const m = Store.S.prefs.mana, x = m && typeof m === 'object' ? m : {}; return { q: ['rodada', 'nao'].includes(x.q) ? x.q : 'vez', n: x.n == null ? 2 : Math.max(0, Math.min(20, Math.round(Number(x.n)) || 0)), p: x.p === 0 ? 0 : 1, d: x.d || '' }; };
  function poeMana(p) { Store.S.prefs.mana = Object.assign(manaCfg(), p); Persist.meta({ pub: false }); }
  const daLuta = sc => { const v = new Set(); return sc.turn.list.flatMap(e => vezToks(e, sc)).filter(t => t && !v.has(t.id) && v.add(t.id)); };
  const manaTxt = c => (c.q === 'nao' || !c.n ? 'só à mão' : '+' + c.n + (c.q === 'rodada' ? ' no começo da rodada' : ' no turno de cada um'));
  function manaATodos(motivo) { const sc = Store.scene(), c = manaCfg(), l = daLuta(sc).filter(t => barrasDoToken(t).some(x => x.id === 'mana')); rodarEm(l, (P0, a) => P0.ganharMana(a, c.n, motivo), 'Mana para todos'); return l.length; }
  function janelaMana() {
    const corpo = h('div', { class: 'mn-j' }), esc = (id, on, tit, sub, fn) => h('button', { type: 'button', class: 'ctr-l esc', 'data-mana': id, 'aria-pressed': String(on), onclick: () => { fn(); pinta(id); UI.refresh(); } }, h('span', { class: 'ctr-t' }, h('b', { text: tit }), sub ? h('small', { text: sub }) : null));
    const pinta = foco => {
      const c = manaCfg(), tn = Store.scene().turn, L = [h('b', { class: 'mn-p', text: 'Quando a Mana entra?' }), h('div', { class: 'ctr' }, esc('vez', c.q === 'vez', 'No turno de cada um', 'Chegou a vez, ganhou.', () => poeMana({ q: 'vez' })), esc('rodada', c.q === 'rodada', 'No começo da rodada', 'Todos ganham juntos, antes do primeiro turno.', () => poeMana({ q: 'rodada' })), esc('nao', c.q === 'nao', 'Não entra sozinha', 'Cada um põe à mão.', () => poeMana({ q: 'nao' })))];
      if (c.q !== 'nao') L.push(h('b', { class: 'mn-p', text: 'Quanto?' }), h('div', { class: 'mn-n' }, [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', class: 'btn' + (c.n === n ? ' primary' : ''), 'data-mana': 'n' + n, 'aria-pressed': String(c.n === n), onclick: () => { poeMana({ n }); pinta('n' + n); UI.refresh(); } }, '+' + n)), h('input', { type: 'number', class: 'in num', min: 0, max: 20, value: c.n, 'aria-label': 'Outro valor de Mana', onchange: e => { poeMana({ n: Math.max(0, Math.min(20, Math.round(Number(e.target.value)) || 0)) }); pinta(); UI.refresh(); } })),
        h('b', { class: 'mn-p', text: 'E na primeira rodada?' }), h('div', { class: 'mn-2' }, esc('p1', c.p === 1, 'Também ganha', '', () => poeMana({ p: 1 })), esc('p0', c.p === 0, 'Só da segunda em diante', '', () => poeMana({ p: 0 }))));
      if (tn.on && c.n) L.push(h('div', { class: 'mn-ja' }, h('button', { type: 'button', class: 'btn', 'data-mana': 'ja', onclick: () => { const n = manaATodos('o mestre deu'); toast(n ? `+${c.n} de Mana para ${n === 1 ? '1 personagem' : n + ' personagens'}.` : 'Ninguém na ordem tem Mana.', { key: 'mana-ja' }); } }, `Dar +${c.n} a todos agora`)));
      corpo.replaceChildren(...L); if (foco) { const b = corpo.querySelector(`[data-mana="${foco}"]`); if (b) b.focus(); }
    };
    pinta(); UI.modal({ title: 'Ganho de Mana', body: corpo, actions: [{ label: 'Pronto', kind: 'primary' }] });
  }
  /* antes: { on, round, cur } da ordem antes de passar a vez. O fim do turno de quem jogava e o começo do turno de
     quem joga agora (o teto da rodada zera; cada barra faz o que faz no começo do turno). */
  function depoisDaVez(antes) {
    if (!isGM() || !ligado()) return;
    const sc = Store.scene(), tn = sc.turn;
    // (lote 409) a mesma vez numa rodada nova (o token fantasma sozinho, ou um só na ordem) e o começo do combate também contam
    if (!tn.on || (tn.cur === antes.cur && antes.on && (tn.round || 1) === (antes.round || 1))) return;
    if (antes.on && antes.cur) {
      const e = tn.list.find(x => x.id === antes.cur);
      if (e) { const qs = vezToks(e, sc); rodarEm(qs, (P0, a) => P0.terminarTurno(a), 'Fim do turno: painel de barras'); encsNaVez(qs, 'fim'); }
    }
    { const c = manaCfg(), r = tn.round || 1, rod = (tn.cid || 'cb') + '|' + r, nova = !antes.on || r !== (antes.round || 1), vale = c.p === 1 || r > 1;      // (lote 565)
      if (c.q === 'rodada' && nova && vale && c.d !== rod) { manaATodos('começo da rodada'); poeMana({ d: rod }); }
      rodarEm(daVez(sc), (P0, a) => P0.comecarTurno(a, { mana: c.q === 'vez' && vale && c.d !== rod ? c.n : 0 }), 'Começo do turno: painel de barras'); }
    encsNaVez(daVez(sc), 'comeco');
  }
  // a tela das barrinhas não abre na vez de quem tem painel (o painel já está lá)
  const temPainel = t => ligado() && barrasDoToken(t).length > 0;
  /* O combate acabou: cada barra faz o fim dela (as classes zeram, as raças voltam ao início, a Fome do Vampiro fica…),
     num aviso com Desfazer. */
  function fimDoCombate(toks, manter) {      // (lote 425) manter: acaba o que era do combate, e o número da barra fica
    if (!isGM() || !ligado()) return;
    const P0 = PB(), feitos = [];
    for (const t of toks) {
      const a = atorDe(t);
      if (!a) continue;
      feitos.push({ a, f: foto(a) });
      a.barras.forEach(b => { const v = b.v; P0.fimDoCombate(a, b, manter ? v : b.inicioFicha); if (manter) b.v = v; });
      if (manter) a.linhas.length = 0;
      gravar(a, 'Fim do combate: painel de barras');
    }
    if (!feitos.length || manter) return;
    toast(`Fim do combate no painel de barras: ${feitos.length === 1 ? feitos[0].a.nome : feitos.length + ' personagens'}.`, { key: 'painel-fim', long: true, action: 'Desfazer', run: () => {
      for (const { a, f } of feitos) {
        const t = Store.get('tokens', a.tok); if (!t) continue;
        const b2 = atorDe(t); if (!b2) continue;
        for (const x of f) { const i = b2.barras.findIndex(b => b.def.id === x.id); if (i >= 0) { const nb = P0.instancia(x.id, x.v, x.g, { min: b2.barras[i].min, max: b2.barras[i].max }); nb.ref = b2.barras[i].ref; nb.inicioFicha = b2.barras[i].inicioFicha; b2.barras[i] = nb; } }
        gravar(b2, 'Desfazer o fim do combate');
      }
      render();
    } });
  }
  // (lote 425) a barra especial do NPC sem ficha (a Mana do inimigo): onde ela está no token e onde começa
  const barrasDoNpc = t => (!t || t.char || !ligado() ? [] : barrasDoToken(t).map(x => ({ i: (t.bars || []).findIndex(b => b && b.ref === x.ref), v: x.v, inicio: x.inicio })).filter(x => x.i >= 0));
  // as barras que o painel cuida (o "Restaurar energias" não mexe nelas)
  const cuida = (t, b) => ligado() && !!b && barrasDoToken(t).some(x => x.ref === b.ref);
  // (lote 47) é uma barra do painel, ligado ou não (o cadeado "Só à mão" vem trancado nelas)
  const doPainel = (t, b) => !!b && !!b.ref && barrasDoToken(t).some(x => x.ref === b.ref);

  /* ---------------- no painel do token e na aba Turnos ---------------- */
  // o mestre: o que o token tem (e, no NPC sem ficha, a barra escolhida); o jogador: mostrar/esconder o dele
  function secaoToken(t) {
    if (!PB() || !t || t.prop) return null;
    const { sec, field, inSelect, btn, note, toggle } = K;
    const bs = barrasDoToken(t), nomes = bs.map(x => PB().BARRA[x.id].barra).join(', ');
    if (!isGM()) {
      if (!bs.length || !ownsTok(t) || !ligado()) return null;
      return sec('s-pbar', 'Painel de barras', true,
        toggle('pb-mostrar', !estaEscondido(), v => { esconder(!v); escondidoMem = !v; render(); UI.refresh(); }, 'Mostrar o painel neste aparelho'),
        note(`${nomes}: o painel abre no seu turno e vira uma moeda fora dele (toque para abrir).`));
    }
    if (!ligado()) return null;
    const npc = !deJogador(t);
    const filhos = [];
    if (t.char) {
      filhos.push(note(bs.length ? `Da ficha: ${nomes}. ${npc ? 'É um NPC: o painel abre no turno dele, ou pelo botão.' : 'É de um jogador: só ele vê o painel; você vê o selo no token.'}` : 'A ficha não tem árvore de classe, raça ou linhagem com barra no painel (nem a escola Yanato).'));
    } else if (npc) {
      const atual = t.pb && typeof t.pb === 'object' ? Object.keys(t.pb)[0] || '' : '';
      const ops = [['', 'Nenhuma']].concat(PB().lista().map(d => [d.id, `${d.arvore} · ${d.barra}${d.npc ? ' (NPC)' : ''}`]));
      filhos.push(field('Barra especial', inSelect('pb-escolher', atual, ops, v => escolherBarra(t, v)), 'stack'),
        note('Um NPC sem ficha: a barra escolhida ganha uma barra no token (o número) e o painel com as regras dela.'));
    } else return null;
    if (bs.length && npc) filhos.push(h('div', { class: 'row' }, btn('Abrir o painel', () => abrirNpc(t.id), { icon: 'sliders', id: 'pb-abrir' })));
    return sec('s-pbar', 'Painel de barras', bs.length > 0 || !t.char, ...filhos);
  }
  // o mestre escolhe a barra do NPC sem ficha: uma barra no token (o número) e o estado do painel
  /* (lote 298) O inimigo RP nasce com a Mana (a barra do painel: +2 no começo de cada turno, até 20), começando no que o
     mestre pôs na criação. Mexe no token antes de ele entrar na cena. */
  function manaNoToken(t, ini) {
    const P0 = PB(), d = P0 && P0.BARRA.mana; if (!d) return false;
    const v = Math.max(0, Math.min(d.max, Math.round(Number(ini) || 0)));
    t.bars = (t.bars || []).filter(b => !(b && b.ref === PRE + 'mana')).concat([cleanBar({ n: d.barra, c: d.cor, v, m: d.max, k: 'bar', on: true, vis: '', ref: PRE + 'mana', st: v })]);
    t.pb = { mana: P0.guardar(P0.instancia('mana', v)) };
    return true;
  }
  function escolherBarra(t, id) {
    const P0 = PB(), t0 = Store.get('tokens', t.id); if (!t0) return;
    const antes = t0.pb && typeof t0.pb === 'object' ? Object.keys(t0.pb) : [];
    let bars = (t0.bars || []).filter(b => !(b && typeof b.ref === 'string' && b.ref.startsWith(PRE) && b.ref !== PRE + id));
    const pb = {};
    if (id && P0.BARRA[id]) {
      const d = P0.BARRA[id];
      if (!bars.some(b => b && b.ref === PRE + id)) bars = bars.concat([cleanBar({ n: d.barra, c: d.cor, v: d.inicio, m: d.max, k: 'bar', on: true, vis: '', ref: PRE + id, lo: d.min < 0 ? -d.min : 0, st: d.inicio })]);
      pb[id] = (t0.pb && t0.pb[id]) || P0.guardar(P0.instancia(id, d.inicio));
    }
    Store.tx(id ? 'Barra especial do NPC' : 'Tirar a barra especial', () => Store.upd('tokens', t0.id, { bars, pb: id ? pb : null }));
    toast(id ? `${tokName(t0)}: ${P0.BARRA[id].barra} (${P0.BARRA[id].arvore}). O painel abre no turno dele.` : (antes.length ? `${tokName(t0)} ficou sem barra especial.` : 'Nada mudou.'), { action: 'Desfazer', run: Tools.undo });
  }
  // a aba Turnos (do mestre): o interruptor da mesa
  function secaoTurnos() {
    if (!PB() || !isGM()) return null;
    const { sec, toggle, note } = K, on = Store.S.prefs.painelBarras !== false;
    return sec('t-painel', 'Painel de barras', true,
      toggle('pb-ligado', on, v => {
        Store.S.prefs.painelBarras = v ? true : false; Persist.meta({ pub: true });
        if (!v) focoNpc = null;
        render(); UI.refresh();
        toast(v ? 'Painel de barras ligado para a mesa: os jogadores veem o deles; você, os NPCs e os selos.' : 'Painel de barras desligado para a mesa.', { key: 'painel-ligado' });
      }, 'Ligado (vale para a mesa toda)'),
      note(on ? 'Cada personagem com barra de classe, raça ou linhagem tem um painel: o jogador vê o dele no turno dele; você vê o dos NPCs e um selo em cada token com barra. Desligado, nada disso aparece.' : 'Desligado: sem painéis, sem selos, e a passagem de turno não mexe nas barras.'));
  }

  // as Cenas avisam quando mudam (o desenho geral e o mapa)
  /* (lote 317) a faixa de custo ---------------------------------------------------------------
     pendFaixa: os pedidos deste jogador esperando o mestre (pid → o token, a habilidade, a barra). */
  const pendFaixa = new Map();
  // a janelinha do mestre para escolher o custo (no NPC dele, antes de usar): a barrinha e o número
  const elH = h;      // (lote 329) o h() de montar a tela (dentro das funções, "h" é a habilidade)
  /* (lote 329) quanto custa numa barra: o número, ou o % (do máximo dela ou do que tem agora; arredonda para cima, no
     mínimo 1) */
  function valorCusto(c, bb) {
    if (!c) return { v: 0, ate: 0 };
    if (!c.p) return { v: c.v || 0, ate: c.ate || 0 };
    const base = c.pb === 'atual' ? bb.v : (bb.max != null ? bb.max : bb.def.max), pc = n => (n ? Math.max(1, Math.ceil(n * Math.max(0, base) / 100)) : 0);
    return { v: pc(c.v), ate: c.ate > c.v ? pc(c.ate) : 0 };
  }
  // (lote 330) várias faixas (uma por barra), numa janela só: o mestre escolhe cada uma
  function escolherCustos(nome, faixas, tems, ok) {
    if (faixas.length === 1) return escolherCusto(nome, faixas[0], tems[0], v => ok([v]));
    const campos = faixas.map((f, k) => HabAcao.campoCusto(f, Math.min(f.max, Math.max(0, Math.floor(tems[k])))));
    const falta = campos.some(c => c.falta);
    UI.modal({ title: String(nome).replace(/ · .*$/, '') + ': quanto custa?', body: elH('div', { class: 'pedg-solo' }, ...campos.map(c => c.el)), actions: [{ label: 'Cancelar' }, falta ? null : { label: 'Usar', kind: 'primary', run: () => ok(campos.map(c => c.valor())) }].filter(Boolean) });
  }
  function escolherCusto(nome, fx, tem, ok) {
    const cap = Math.min(fx.max, Math.max(0, Math.floor(tem)));
    const corpo = HabAcao.campoCusto(fx, cap);
    UI.modal({ title: String(nome).replace(/ · .*$/, '') + ': quanto custa?', body: h('div', { class: 'pedg-solo' }, corpo.el), actions: [{ label: 'Cancelar' }, corpo.falta ? null : { label: 'Usar', kind: 'primary', run: () => ok(corpo.valor()) }] });
  }
  // a resposta do mestre chegou (no aparelho do jogador): paga o que ele escolheu, ou avisa que recusou
  function pagouFaixa(p) {
    const pend = pendFaixa.get(p.pid); if (!pend) return;
    pendFaixa.delete(p.pid);
    if (pend.troca) { Partitura.pegou(pend, p.ok, Math.max(0, Math.min(999, Math.round(Number(p.v) || 0)))); return; }      // (lote 505) a troca de instrumento
    if (!p.ok) { toast(`O mestre recusou ${String(pend.nome).replace(/ · .*$/, '')}: nada foi gasto.`, { key: 'hab-ped' }); return; }
    const t = Store.get('tokens', pend.tok), P0 = PB(); if (!t || !P0) return;
    const ator = atorDe(t), b = ator && ator.barras.find(x => x.def.id === pend.b), i = b ? (b.habs || []).findIndex(x => x.id === pend.hid) : -1;
    if (i < 0) return;
    const h = b.habs[i], v = Math.max(0, Math.min(999, Math.round(Number(p.v) || 0)));
    h.custo = v; h.custoAte = 0;
    if (pend.extra) { h._extra = pend.extra.slice(); h._pago = true; }      // (lote 329) as outras barras do "e"
    // (lote 330) a faixa de cada barra: os números que o mestre escolheu, na ordem
    if (Array.isArray(pend.faixas)) {
      const vals = [v].concat(Array.isArray(p.vs) ? p.vs.map(x => Math.max(0, Math.min(999, Math.round(Number(x) || 0)))) : []);
      h.custo = 0; h._pago = true;
      pend.faixas.forEach((f, k) => { const val = vals[k] || 0; if (f.prim) h.custo = val; else h._extra = (h._extra || []).concat([Object.assign({ v: val }, f.tn ? { tn: f.tn } : { ref: f.ref })]); });
    }
    ator.pulaMapa = true;
    try { P0.usarHab(ator, b, i); } finally { ator.pulaMapa = false; }
    gravar(ator, 'Habilidade');
    toast(`O mestre aceitou ${String(pend.nome).replace(/ · .*$/, '')}: custou ${v} de ${b.def.barra}.`, { key: 'hab-ped' });
    render();
  }
  return { manaCfg, manaTxt, janelaMana, lancarHab, devolveMana, temMana, pagar, atorDe, ctxRec, meus, daVez, gravar, publicarLinhas, garantirHost, manaNoToken, render, pagouFaixa, pendFaixa, escolherCusto, ligado, abrirDe, aoLive, perguntar, usarReacao, _reacoesDe: reacoesDe, desenharSelo, novoQuadro, cliqueNoSelo, depoisDaVez, barrasDoNpc, fimDoCombate, temPainel, cuida, doPainel, secaoToken, secaoTurnos, abrirNpc,
    // para os testes
    deJogador, _atorDe: atorDe, _barrasDoToken: barrasDoToken, _selos: () => selos, _hits: () => hits, _porNoMapa: porNoMapa, _gravar: gravar, _encsDe: encsDe, _encsNaVez: encsNaVez, mexerEnc };
})();
