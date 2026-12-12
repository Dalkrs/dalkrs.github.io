/* ---------------------------------------------------------------
   10i4. OS EFEITOS ESPECIAIS DAS HABILIDADES (lote 322)
   O que o "Efeito especial" do editor (sp.ex) faz nas Cenas. Quem aplica é sempre o mestre (o pedido do jogador vai
   para ele), dentro do mesmo passo da habilidade (o mesmo Desfazer).
   · Portal: dois círculos ligados (a entrada onde clicou e a saída no segundo clique), por t turnos. Quem passa: todos ou
     só os aliados de quem abriu; com "tiros e magias", o tiro de quem está junto de um círculo sai pelo outro.
   · Parar o tempo: a condição "Parado no tempo" (o token fica cinza; na ordem, a vez passa por cima).
   · Rebobinar: volta o lugar e as barras do começo da rodada anterior (o mestre guarda isso a cada rodada).
   · Acelerar: "Acelerado" — quando a vez dele acaba, ele joga de novo (uma vez por rodada).
   · Lentidão: "Lento" — quando chega a vez dele, ele vai para o fim da fila da rodada (uma vez por rodada).
   · Eco temporal: na rodada seguinte, na vez de quem usou, a habilidade acontece de novo (o mesmo lugar e os números).
   · Premonição: o site rola agora o próximo dado do alvo (em %); no próximo confronto ou teste dele, o dado sai assim.
   · Envelhecer: "Envelhecido" (o token em sépia) por t turnos.
   (lote 323) A mente, o espaço, o corpo e o campo de batalha:
   · Zonas (Reino da loucura, Fenda, Buraco negro, Âncora): um efeito no chão (e.exk). A loucura ondula a tela de quem
     tem token dentro e inverte o passo dele; a fenda e o buraco puxam 1 quadrado por rodada; a âncora barra portal e piscar.
   · Alucinação (inimigos falsos, pelas ilusões) e Paredes falsas: só o alvo vê. Medo: na vez dele, é empurrado 2
     quadrados para longe de quem lançou. Confusão: na vez dele, o aviso de quem está mais perto. Controle mental: o dono
     do token vira o de quem lançou, até o Enfeitiçado sair. Sussurros: frases na tela do alvo. Cegueira: visão de 1.
   · Piscar (teleporte), Banimento (some e perde a vez), Espelho (o próximo dano volta), Encolher/Crescer, Fantasma
     (atravessa parede), Invisível de verdade, Petrificar, Polimorfo (vira bicho e volta).
   · Muralha (paredes de verdade que somem com os turnos), Levitar, Elo de alma (o dano se divide), Marca de caça.
   --------------------------------------------------------------- */
const Especial = (() => {
  const NOS_ALVOS = new Set(['parar', 'rebobinar', 'acelerar', 'lentidao', 'premonicao', 'envelhecer',
    'alucinacao', 'paredes', 'medo', 'confusao', 'controle', 'sussurros', 'cegueira', 'banimento', 'espelho', 'encolher', 'crescer',
    'fantasma', 'invisivel', 'petrificar', 'polimorfo', 'levitar', 'elo', 'marca']);
  const ZONAS = { loucura: 'esporos', fenda: 'vortice', buraco: 'gravidade', ancora: 'selos' };
  const NOME_ZONA = { loucura: 'Reino da loucura', fenda: 'Fenda dimensional', buraco: 'Buraco negro', ancora: 'Âncora dimensional' };
  const precisaAlvo = sp => !!(sp && sp.ex && NOS_ALVOS.has(sp.ex.k));
  const doisCliques = sp => !!(sp && sp.ex && (sp.ex.k === 'portal' || sp.ex.k === 'muralha'));
  const SIMPLES = { cegueira: ['cego', 'ficou cego: enxerga só 1 quadrado'], confusao: ['confuso', 'ficou confuso'], encolher: ['encolhido', 'encolheu'],
    crescer: ['agigantado', 'cresceu'], fantasma: ['etereo', 'virou fantasma: atravessa paredes'], invisivel: ['invisReal', 'sumiu da vista dos outros'],
    petrificar: ['petrificado', 'virou pedra'], levitar: ['voando', 'flutua'], marca: ['cacado', 'foi marcado: todos o veem'],
    sussurros: ['sussurros', 'começou a ouvir sussurros'], banimento: ['banido', 'foi banido para outro plano'], espelho: ['espelho', 'está com um espelho: o próximo dano volta'] };
  const dentroDe = (e, sc, x, y) => { const g = FX.geom(e, sc); return Math.hypot(x - g.x, y - g.y) <= g.R; };
  const zonas = (sc, k) => (sc.effects || []).filter(e => e.exk === k);
  const ancorado = (sc, x, y) => zonas(sc, 'ancora').some(e => dentroDe(e, sc, x, y));
  const centro = (t, sc) => tokC(t, sc);

  /* ---------- a memória das rodadas (para o Rebobinar): o lugar e as barras de cada token no começo de cada rodada ---------- */
  const fotos = new Map();          // `${cena}:${token}` → [{ r, x, y, bars }]
  function fotografar(sc, r) {
    for (const t of sc.tokens) {
      if (t.prop) continue;
      const k = sc.id + ':' + t.id, l = (fotos.get(k) || []).filter(f => f.r !== r);
      l.push({ r, x: t.x, y: t.y, bars: JSON.parse(JSON.stringify(t.bars || [])) });
      while (l.length > 3) l.shift();
      fotos.set(k, l);
    }
  }

  /* ---------- o eco: a habilidade que volta na rodada seguinte ---------- */
  const ecos = [];                  // { cena, r, at, pl, esc }

  /* ---------- aplicar (dentro do passo da habilidade, em HabAcao.aplicar) ---------- */
  function aplicar(sc, de, pl, esc, vez, condEm) {
    const ex = pl.sp && pl.sp.ex; if (!ex || esc.ex === false) return [];
    const avisos = [], round = (sc.turn && sc.turn.round) || 1;
    let alvos = pl.alvos.filter(id => esc.alvos[id] && esc.alvos[id].on).map(id => Store.get('tokens', id)).filter(Boolean);
    if (!alvos.length && pl.sp.m === 'si') alvos = [Store.get('tokens', de.id) || de];
    const nome = t => (t.showName === false ? 'o alvo' : t.name);
    if (ex.k === 'portal') {
      const cell = sc.cell, r = Math.max(0.5, Number(pl.sp.r) || 1);
      let x2 = Number(pl.x2), y2 = Number(pl.y2);
      if (!Number.isFinite(x2) || !Number.isFinite(y2)) { const o = saidaDoPortal({ x: pl.x, y: pl.y, r }, sc); x2 = o.x2; y2 = o.y2; }
      const quem = de.owner && de.owner !== '*' ? de.owner : undefined;
      Store.add('effects', { id: uid('fx'), fx: 'portal', k: 'circ', x: pl.x, y: pl.y, r, x2, y2, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8, token: null, gm: false, by: quem, pb: true,
        seed: Math.floor(Math.random() * 99998) + 1, dur: clamp(ex.t || 3, 1, 20), dur0: clamp(ex.t || 3, 1, 20), at: vez ? vez.id : null, apply: null,
        pq: ex.q === 'aliados' ? 'aliados' : 'todos', ptr: ex.tr ? 1 : 0, pde: de.id });
      avisos.push(`Portal aberto por ${ex.t || 3} turnos${ex.q === 'aliados' ? ' (só os aliados passam)' : ''}${ex.tr ? '; tiros e magias passam' : ''}.`);
      void cell;
    }
    if (ZONAS[ex.k]) {
      const r = Math.max(1, Number(pl.sp.r) || 2), d = clamp(ex.t || 3, 1, 20);
      Store.add('effects', { id: uid('fx'), fx: ZONAS[ex.k], exk: ex.k, k: 'circ', x: pl.x, y: pl.y, r, w: 1, rw: 3, rh: 2, ang: 60, dir: 0, pow: 0.8, token: null, gm: false,
        by: de.owner && de.owner !== '*' ? de.owner : undefined, pb: true, seed: Math.floor(Math.random() * 99998) + 1, dur: d, dur0: d, at: vez ? vez.id : null, apply: null, pde: de.id });
      avisos.push(`${NOME_ZONA[ex.k]} aberto por ${d} turnos.`);
    }
    if (ex.k === 'muralha') {
      let x2 = Number(pl.x2), y2 = Number(pl.y2);
      if (!Number.isFinite(x2) || !Number.isFinite(y2)) { x2 = pl.x + sc.cell * 3; y2 = pl.y; }
      const sn = v => Math.round(v / (sc.cell / 2)) * (sc.cell / 2), d = clamp(ex.t || 3, 1, 20);
      const w = { id: uid('wl'), x1: sn(pl.x), y1: sn(pl.y), x2: sn(x2), y2: sn(y2), open: false, locked: false, k: 'wall', secret: false, exm: { d, at: vez ? vez.id : null } };
      if (Math.hypot(w.x2 - w.x1, w.y2 - w.y1) >= sc.cell / 2) { Store.add('walls', w); avisos.push(`A muralha se ergueu por ${d} turnos.`); }
    }
    if (ex.k === 'piscar') {
      const t = Store.get('tokens', de.id) || de, [cx, cy] = centro(t, sc), s = Math.max(1, t.size || 1);
      if (ancorado(sc, cx, cy) || ancorado(sc, pl.x, pl.y)) avisos.push('A âncora dimensional segura: não dá para piscar daqui.');
      else {
        const [px, py] = snapPt(sc, pl.x - s * sc.cell / 2, pl.y - s * sc.cell / 2, false, 1);
        Store.upd('tokens', t.id, { x: clamp(px, 0, sc.cols * sc.cell - s * sc.cell), y: clamp(py, 0, sc.rows * sc.cell - s * sc.cell) });
        avisos.push(`${nome(t)} piscou.`);
      }
    }
    const info = (t, k, o) => { const t2 = Store.get('tokens', t.id); if (!t2) return; const i = Object.assign({}, t2.cinfo); i[k] = Object.assign({}, i[k], o); Store.upd('tokens', t.id, { cinfo: i }); };
    for (const t of alvos) {
      if (SIMPLES[ex.k]) {
        const [cid, txt] = SIMPLES[ex.k]; condEm(t, cid, ex.t || 1, 0);
        if (cid === 'sussurros' && ex.txt) info(t, 'sussurros', { txt: ex.txt });
        avisos.push(`${nome(t)} ${txt}.`);
        continue;
      }
      if (ex.k === 'medo') { condEm(t, 'medo', ex.t || 1, 0); info(t, 'medo', { de: de.id }); avisos.push(`${nome(t)} ficou com medo de ${nome(de)}.`); continue; }
      if (ex.k === 'alucinacao' || ex.k === 'paredes') {
        condEm(t, 'alucinando', ex.t || 2, 0);
        const [cx, cy] = centro(Store.get('tokens', t.id) || t, sc);
        info(t, 'alucinando', ex.k === 'paredes' ? { k: 'paredes', x: cx, y: cy } : { k: 'inimigos' });
        if (ex.k === 'alucinacao' && HabAcao.ilusaoEm) HabAcao.ilusaoEm(sc, de, Store.get('tokens', t.id) || t, { n: 2, nome: 'Inimigo', cor: '#8a2a3a', t: ex.t || 2 }, vez);
        avisos.push(ex.k === 'paredes' ? `${nome(t)} vê paredes que não existem.` : `${nome(t)} vê inimigos que não existem.`);
        continue;
      }
      if (ex.k === 'controle') {
        const t2 = Store.get('tokens', t.id) || t, dono = de.owner && de.owner !== '*' ? de.owner : null;
        condEm(t2, 'enfeiticado', ex.t || 1, 0);
        const t3 = Store.get('tokens', t.id);
        Store.upd('tokens', t.id, Object.assign({ owner: dono }, t3.ctl ? {} : { ctl: { o: t2.owner || null } }));
        avisos.push(`${nome(t)} está sob o controle de ${nome(de)}.`);
        continue;
      }
      if (ex.k === 'polimorfo') {
        const t2 = Store.get('tokens', t.id) || t;
        condEm(t2, 'polimorfo', ex.t || 2, 0);
        const p = { name: String(ex.nome || 'Sapo').slice(0, 40), img: null, color: '#5e8f3a' };
        if (!Store.get('tokens', t.id).pm) p.pm = { name: t2.name, img: t2.img || null, color: t2.color, size: t2.size, imgChar: !!t2.imgChar };
        if ((t2.size || 1) > 1) { const [x, y] = snapTok(sc, t2.x, t2.y, 1, false); Object.assign(p, { size: 1, x, y }); }
        Store.upd('tokens', t.id, p);
        avisos.push(`${nome(t2)} virou ${p.name}.`);
        continue;
      }
      if (ex.k === 'elo') {
        if (t.id === de.id) { avisos.push('O elo precisa de outro alvo.'); continue; }
        condEm(t, 'eloAlma', ex.t || 2, 0); info(t, 'eloAlma', { com: de.id });
        condEm(de, 'eloAlma', ex.t || 2, 0); info(de, 'eloAlma', { com: t.id });
        avisos.push(`${nome(de)} e ${nome(t)} estão ligados: o dano se divide.`);
        continue;
      }
      if (ex.k === 'parar') { condEm(t, 'tempoParado', ex.t || 1, 0); avisos.push(`${nome(t)} parou no tempo.`); }
      else if (ex.k === 'acelerar') { condEm(t, 'acelerado', ex.t || 1, 0); avisos.push(`${nome(t)} acelerou: age duas vezes por rodada.`); }
      else if (ex.k === 'lentidao') { condEm(t, 'lento', ex.t || 1, 0); avisos.push(`${nome(t)} ficou lento: vai para o fim da fila.`); }
      else if (ex.k === 'envelhecer') { condEm(t, 'envelhecido', ex.t || 2, 0); avisos.push(`${nome(t)} envelheceu.`); }
      else if (ex.k === 'premonicao') {
        const p = 1 + Math.floor(Math.random() * 100);
        condEm(t, 'premonicao', 0, 0);
        const t2 = Store.get('tokens', t.id), info = Object.assign({}, t2.cinfo); info.premonicao = Object.assign({}, info.premonicao, { p });
        Store.upd('tokens', t.id, { cinfo: info });
        avisos.push(`Premonição de ${nome(t)}: o próximo dado sai em ${p}% (${p >= 75 ? 'alto' : p <= 25 ? 'baixo' : 'no meio'}).`);
        try { if (typeof Ext !== 'undefined' && Ext.roll) Ext.roll({ kind: 'aviso', titulo: 'Premonição · ' + nome(t), resumo: `O próximo dado de ${nome(t)} já está escrito: ${p}% do dado (${p >= 75 ? 'alto' : p <= 25 ? 'baixo' : 'no meio'}).` }); } catch (e) { /* sem a mesa */ }
      } else if (ex.k === 'rebobinar') {
        const l = fotos.get(sc.id + ':' + t.id) || [], f = l.filter(x => x.r < round).pop() || l.filter(x => x.r === round)[0];
        if (!f) { avisos.push(`${nome(t)}: não há rodada guardada para voltar (o combate precisa ter passado uma rodada).`); continue; }
        Store.upd('tokens', t.id, { x: f.x, y: f.y, bars: f.bars });
        avisos.push(`${nome(t)} voltou no tempo (rodada ${f.r}).`);
      }
    }
    if (ex.k === 'eco') {
      if (!sc.turn || !sc.turn.on) avisos.push('Eco temporal: só funciona com o combate andando (Turnos).');
      else ecos.push({ cena: sc.id, r: round + 1, at: vez ? vez.id : sc.turn.cur, pl: JSON.parse(JSON.stringify(pl)), esc: JSON.parse(JSON.stringify(esc)), nome: pl.hab.nome });
    }
    return avisos;
  }

  /* ---------- a ordem da rodada (Act.turnStep chama) ---------- */
  // antes de andar: o Acelerado joga de novo (uma vez por rodada) → true se a vez fica com ele
  function segura(sc, tn, leaving) {
    if (!leaving || !leaving.token) return false;
    const t = sc.tokens.find(x => x.id === leaving.token);
    if (!t || !t.conds.includes('acelerado') || t.conds.includes('tempoParado') || leaving.bis === tn.round) return false;
    leaving.bis = tn.round;
    return true;
  }
  // depois de andar: o Parado no tempo é pulado; o Lento vai para o fim (uma vez por rodada) → avisos
  const pulados = [];      // quem foi pulado (parado no tempo): a condição conta na vez que ele perdeu
  function ajeita(sc, tn) {
    const av = [];
    for (let n = 0; n < tn.list.length * 2; n++) {
      const i = tn.list.findIndex(e => e.id === tn.cur), e = tn.list[i], t = e && e.token ? sc.tokens.find(x => x.id === e.token) : null;
      if (!t) break;
      if (t.conds.includes('tempoParado') || t.conds.includes('banido')) {
        const cid = t.conds.includes('tempoParado') ? 'tempoParado' : 'banido';
        av.push(cid === 'banido' ? `${t.name} está banido: a vez passa.` : `${t.name} está parado no tempo: a vez passa.`);
        pulados.push([t.id, cid]);
        if (i + 1 >= tn.list.length) { tn.round++; tn.cur = tn.list[0].id; fotografar(sc, tn.round); } else tn.cur = tn.list[i + 1].id;
        continue;
      }
      if (t.conds.includes('lento') && e.lento !== tn.round && i < tn.list.length - 1) {
        e.lento = tn.round;
        tn.list.splice(i, 1); tn.list.push(e);
        tn.cur = tn.list[i].id;
        av.push(`${t.name} está lento: vai para o fim da rodada.`);
        continue;
      }
      break;
    }
    return av;
  }
  // a rodada virou: a foto; e o eco que chegou na vez certa
  function depois(sc, tn, virou) {
    if (virou) fotografar(sc, tn.round);
    if (pulados.length) {
      const ids = pulados.splice(0);
      Store.tx('A vez passou', () => { for (const [id, cid] of ids) {
        const t = Store.get('tokens', id), c = t && t.cinfo && t.cinfo[cid]; if (!t || !c) continue;
        const info = Object.assign({}, t.cinfo);
        if (c.d > 0 && c.d - 1 <= 0) { delete info[cid]; Store.upd('tokens', id, { cinfo: info, conds: t.conds.filter(x => x !== cid) }); }
        else if (c.d > 0) { info[cid] = Object.assign({}, c, { d: c.d - 1 }); Store.upd('tokens', id, { cinfo: info }); }
      } });
    }
    for (let i = ecos.length - 1; i >= 0; i--) {
      const e = ecos[i];
      if (e.cena !== sc.id) continue;
      if (tn.round > e.r || (tn.round === e.r && (!e.at || e.at === tn.cur))) {
        ecos.splice(i, 1);
        if (tn.round > e.r) continue;
        const pl = Object.assign({}, e.pl, { sp: Object.assign({}, e.pl.sp, { ex: undefined }) });     // (o eco não ecoa de novo)
        setTimeout(() => { try { HabAcao.efeitoDe && HabAcao.efeitoDe(pl); HabAcao.aplicarPlano(pl, e.esc); UI.toast(`Eco temporal: ${e.nome} acontece de novo.`, { key: 'eco' }); } catch (er) { console.error(er); } }, 250);
      }
    }
    vezDe(Store.scene(), tn, virou);
  }
  /* (lote 323) a vez chegou: o medo empurra, a confusão avisa, a muralha conta; a rodada virou: a fenda e o buraco puxam */
  function vezDe(sc, tn, virou) {
    if (!sc || !tn) return;
    const e = tn.list.find(x => x.id === tn.cur), t = e && e.token ? sc.tokens.find(x => x.id === e.token) : null, av = [];
    const muros = (sc.walls || []).filter(w => w.exm && (w.exm.at ? w.exm.at === tn.cur : virou));
    const puxar = virou ? (sc.effects || []).filter(f => f.exk === 'fenda' || f.exk === 'buraco') : [];
    const medo = t && t.conds.includes('medo') && t.cinfo && t.cinfo.medo && t.cinfo.medo.de ? sc.tokens.find(x => x.id === t.cinfo.medo.de) : null;
    if (!muros.length && !puxar.length && !medo && !(t && t.conds.includes('confuso'))) return;
    Store.tx('Efeitos especiais da vez', () => {
      for (const w of muros) { if (w.exm.d - 1 <= 0) { Store.del('walls', w.id); av.push('A muralha caiu.'); } else Store.upd('walls', w.id, { exm: Object.assign({}, w.exm, { d: w.exm.d - 1 }) }); }
      if (medo && HabAcao.empurrar) { HabAcao.empurrar(sc, medo, t, 2); av.push(`${t.name} foge de medo.`); }
      for (const f of puxar) {
        const g = FX.geom(f, sc);
        for (const k of sc.tokens) {
          if (k.prop || k.conds.includes('voando') || k.conds.includes('banido')) continue;
          const [cx, cy] = centro(k, sc), dd = Math.hypot(cx - g.x, cy - g.y);
          if (dd > g.R + sc.cell * 0.5) continue;
          if (dd > sc.cell * 0.75) {
            const s = Math.max(1, k.size || 1), nx = cx + (g.x - cx) / dd * sc.cell, ny = cy + (g.y - cy) / dd * sc.cell;
            if (Walls.blocksMove(sc, cx, cy, nx, ny)) continue;
            const [px, py] = snapPt(sc, nx - s * sc.cell / 2, ny - s * sc.cell / 2, false, 1);
            Store.upd('tokens', k.id, { x: px, y: py });
          } else if (f.exk === 'buraco') av.push(`${k.name} está no centro do buraco negro: o mestre dá o dano.`);
        }
      }
    });
    if (t && t.conds.includes('confuso')) {
      const [cx, cy] = centro(t, sc);
      const perto = sc.tokens.filter(k => k.id !== t.id && !k.prop && !k.il && !k.conds.includes('morto') && !k.conds.includes('banido')).sort((a, b) => { const [ax, ay] = centro(a, sc), [bx, by] = centro(b, sc); return Math.hypot(ax - cx, ay - cy) - Math.hypot(bx - cx, by - cy); })[0];
      av.push(perto ? `${t.name} está confuso: ataca quem está mais perto — ${perto.name}.` : `${t.name} está confuso.`);
    }
    if (av.length) setTimeout(() => UI.toast(av.join(' '), { key: 'turno-ex2' }), 120);
  }
  function comecou(sc) { fotografar(sc, (sc.turn && sc.turn.round) || 1); }

  /* ---------- o portal ---------- */
  // o lado do token (como o do painel: o que o mestre pôs; o da ficha; sem dono e sem ficha = inimigo)
  function lado(t) {
    if (!t) return 'a';
    if (['Aliado', 'Inimigo', 'Neutro'].includes(t.lado)) return t.lado === 'Inimigo' ? 'i' : 'a';
    const l = t.char && typeof Fichas !== 'undefined' && Fichas.get ? Fichas.get(t.char) : null, ld = l && l.ficha ? String(l.ficha.lado || '') : '';
    if (ld) return ld === 'Inimigo' ? 'i' : 'a';
    return !t.owner && !t.char ? 'i' : 'a';
  }
  // pode passar por este portal?
  function passa(e, t, sc) {
    if (e && e.fx === 'portal') { const g = FX.geom(e, sc); if (ancorado(sc, g.x, g.y) || (Number.isFinite(g.x2) && ancorado(sc, g.x2, g.y2))) return false; }
    if (!e || e.pq !== 'aliados') return true;
    const dono = e.pde && sc.tokens.find(x => x.id === e.pde);
    if (!dono) return true;
    return t.id === dono.id || lado(t) === lado(dono);
  }
  /* o tiro pelo portal: quem atira está junto de um círculo (até 1,5 cédula da borda) de um portal com "tiros e magias"
     e o alvo fica mais perto pelo outro lado → { a: [x, y] (a boca de entrada), b: [x, y] (a de saída) } ou null */
  function viaPortal(sc, x0, y0, x1, y1) {
    let melhor = null, dmin = Math.hypot(x1 - x0, y1 - y0);
    for (const e of sc.effects || []) {
      if (e.fx !== 'portal' || !e.ptr || !Number.isFinite(e.x2)) continue;
      const g = FX.geom(e, sc), folga = g.R + sc.cell * 1.5;
      for (const [ax, ay, bx, by] of [[g.x, g.y, g.x2, g.y2], [g.x2, g.y2, g.x, g.y]]) {
        if (Math.hypot(ax - x0, ay - y0) > folga) continue;
        const d = Math.hypot(ax - x0, ay - y0) + Math.hypot(x1 - bx, y1 - by);
        if (d < dmin) { dmin = d; melhor = { a: [ax, ay], b: [bx, by] }; }
      }
    }
    return melhor;
  }

  /* ---------- a premonição no dado: o próximo dado do token sai no % guardado ---------- */
  function noDado(tokId, r) {
    if (!tokId || !r || !r.ok || !(r.die > 1)) return r;
    const t = Store.get('tokens', tokId), inf = t && t.cinfo && t.cinfo.premonicao;
    if (!t || !t.conds.includes('premonicao') || !inf || !(inf.p > 0)) return r;
    const d = Math.max(1, Math.min(r.die, Math.ceil(inf.p / 100 * r.die)));
    const out = Object.assign({}, r, { total: r.total - r.dieValue + d, dieValue: d, premonicao: inf.p });
    const info = Object.assign({}, t.cinfo); delete info.premonicao;
    Store.tx('Premonição: o dado que já se sabia', () => Store.upd('tokens', t.id, { conds: t.conds.filter(c => c !== 'premonicao'), cinfo: info }));
    UI.toast(`Premonição: o dado de ${t.name} saiu como previsto (${d} no d${r.die}).`, { key: 'premo' });
    return out;
  }

  /* ---------- o desenho: cinza no parado, sépia no velho, o rastro no acelerado, o olho na premonição ---------- */
  function desenhar(ctx, px, sc) {
    desenhar2(ctx, sc);
    for (const t of sc.tokens) {
      if (t.prop || !t.conds || !t.conds.length || (typeof tokShown === 'function' && !tokShown(t, sc))) continue;
      const p = t.conds.includes('tempoParado'), v = t.conds.includes('envelhecido'), a = t.conds.includes('acelerado'), pr = t.conds.includes('premonicao');
      if (!p && !v && !a && !pr) continue;
      const [cx, cy] = centro(t, sc), R = (t.size || 1) * sc.cell / 2;
      ctx.save();
      if (a) { for (let k = 1; k <= 2; k++) { ctx.globalAlpha = 0.18 / k; ctx.fillStyle = '#2ea6c9'; ctx.beginPath(); ctx.arc(cx - k * R * 0.35, cy, R * 0.92, 0, Math.PI * 2); ctx.fill(); } }
      if (v) { ctx.globalAlpha = 0.42; ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2); ctx.fill(); }
      if (p) {
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#7d8aa3'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.strokeStyle = '#eef3ff'; ctx.lineWidth = Math.max(2, R * 0.08); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.45, 0, Math.PI * 2); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - R * 0.32); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * 0.22, cy + R * 0.1); ctx.stroke();
      }
      if (pr) {
        const ex = cx, ey = cy - R * 1.2, w = R * 0.5;
        ctx.globalAlpha = 0.95; ctx.fillStyle = 'rgba(20,14,34,0.7)'; ctx.beginPath(); ctx.ellipse(ex, ey, w, w * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c9a8ff'; ctx.lineWidth = Math.max(1.5, R * 0.06); ctx.stroke();
        ctx.fillStyle = '#c9a8ff'; ctx.beginPath(); ctx.arc(ex, ey, w * 0.28, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ---------- (lote 323) o desenho das etapas 2 a 4 ---------- */
  function desenhar2(ctx, sc) {
    const gm = isGM(), cell = sc.cell;
    // a muralha: pedra por cima da parede
    for (const w of sc.walls || []) {
      if (!w.exm) continue;
      ctx.save(); ctx.lineCap = 'butt';
      ctx.strokeStyle = '#6b5a45'; ctx.lineWidth = cell * 0.34; ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
      ctx.setLineDash([cell * 0.22, cell * 0.08]); ctx.strokeStyle = '#a8916f'; ctx.lineWidth = cell * 0.2; ctx.stroke();
      ctx.restore();
    }
    for (const t of sc.tokens) {
      if (t.prop || !t.conds || !t.conds.length) continue;
      const c = id => t.conds.includes(id);
      if (!(c('banido') || c('invisReal') || c('etereo') || c('petrificado') || c('voando') || c('cacado') || c('alucinando') || c('eloAlma') || c('espelho') || c('enfeiticado'))) continue;
      const [cx, cy] = centro(t, sc), R = (t.size || 1) * cell / 2;
      ctx.save();
      if (c('voando')) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, cy + R * 1.05, R * 0.7, R * 0.22, 0, 0, Math.PI * 2); ctx.fill(); }
      if (c('banido') && gm) { ctx.globalAlpha = 0.6; ctx.strokeStyle = '#c9a8ff'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R * 1.05, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      if ((c('invisReal') || c('etereo')) && (typeof tokShown !== 'function' || tokShown(t, sc))) { ctx.globalAlpha = 0.45; ctx.fillStyle = c('etereo') ? '#bfe8ff' : '#e8e8f0'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.fill(); }
      if (c('petrificado')) {
        ctx.globalAlpha = 0.62; ctx.fillStyle = '#8b8b86'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = '#4e4e4a'; ctx.lineWidth = Math.max(1, R * 0.05); ctx.beginPath(); ctx.moveTo(cx - R * 0.5, cy - R * 0.3); ctx.lineTo(cx - R * 0.1, cy); ctx.lineTo(cx - R * 0.25, cy + R * 0.45); ctx.moveTo(cx + R * 0.2, cy - R * 0.6); ctx.lineTo(cx + R * 0.35, cy - R * 0.1); ctx.stroke();
      }
      if (c('cacado')) {
        ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = Math.max(2, R * 0.07);
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + dx * R * 0.9, cy + dy * R * 0.9); ctx.lineTo(cx + dx * R * 1.35, cy + dy * R * 1.35); }
        ctx.stroke();
      }
      if (c('espelho')) { ctx.globalAlpha = 0.8; ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = Math.max(2, R * 0.08); ctx.beginPath(); ctx.arc(cx, cy, R * 1.08, -2.4, -0.7); ctx.stroke(); }
      if (c('enfeiticado') && t.ctl) { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#e07ad8'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(cx - R * 0.4 + k * R * 0.4, cy - R * 1.5); ctx.lineTo(cx - R * 0.4 + k * R * 0.4, cy - R * 1.05); } ctx.stroke(); }
      if (c('eloAlma') && t.cinfo && t.cinfo.eloAlma && t.cinfo.eloAlma.com && t.id < t.cinfo.eloAlma.com) {
        const o = sc.tokens.find(x => x.id === t.cinfo.eloAlma.com);
        if (o && (typeof tokShown !== 'function' || tokShown(o, sc))) { const [ox, oy] = centro(o, sc); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffd36a'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ox, oy); ctx.stroke(); ctx.setLineDash([]); }
      }
      // as paredes falsas: só quem está iludido (o mestre vê tracejado)
      const al = t.cinfo && t.cinfo.alucinando;
      if (c('alucinando') && al && al.k === 'paredes' && (gm || (typeof ownsTok === 'function' && ownsTok(t)))) {
        ctx.globalAlpha = gm ? 0.45 : 1; ctx.strokeStyle = '#3a3530'; ctx.lineWidth = cell * 0.22; if (gm) ctx.setLineDash([8, 6]);
        const r = cell * 1.6; ctx.beginPath(); ctx.rect(al.x - r, al.y - r, r * 2, r * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  /* ---------- (lote 323) o que vale no fim de cada passo: o elo divide o dano, o espelho devolve, a loucura inverte o passo ---------- */
  const vidaDe = bs => (typeof barraDaVida === 'function' ? barraDaVida(bs || []) : null);
  const comVida = (bs, v) => { const d = vidaDe(bs); return (bs || []).map(b => b === d ? Object.assign({}, b, { v }) : b); };
  Store.aoFechar(tx => {
    const sc = Store.scene(); if (!sc) return;
    const ids = [...new Set(tx.fwd.filter(op => op.t === 'upd' && op.c === 'tokens').map(op => op.id))];
    if (isGM()) for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || !t.conds || !(t.conds.includes('eloAlma') || t.conds.includes('espelho'))) continue;
      const a = antesDoToken(tx.inv, id, ['bars']); if (!Array.isArray(a.bars)) continue;
      const d = vidaDe(t.bars), av = vidaDe(a.bars); if (!d || !av || !(av.v > d.v)) continue;
      const perda = av.v - d.v;
      if (t.conds.includes('espelho')) {
        const info = Object.assign({}, t.cinfo); delete info.espelho;
        Store.upd('tokens', id, { bars: comVida(t.bars, av.v), conds: t.conds.filter(x => x !== 'espelho'), cinfo: info });
        const vz = sc.turn && sc.turn.on ? (sc.turn.list.find(e => e.id === sc.turn.cur) || {}).token : null, o = vz && vz !== id ? Store.get('tokens', vz) : null, ov = o && vidaDe(o.bars);
        if (ov) Store.upd('tokens', o.id, { bars: comVida(o.bars, ov.v - perda) });
        setTimeout(() => UI.toast(o ? `O espelho de ${t.name} devolveu ${perda} de dano para ${o.name}.` : `O espelho de ${t.name} parou ${perda} de dano.`, { key: 'espelho' }), 30);
        continue;
      }
      const com = t.cinfo && t.cinfo.eloAlma && t.cinfo.eloAlma.com, o = com && Store.get('tokens', com), ov = o && vidaDe(o.bars);
      if (!o || !ov || ids.includes(com)) continue;            // (os dois mudaram no mesmo passo: já é a divisão)
      const metade = Math.floor(perda / 2); if (!metade) continue;
      Store.upd('tokens', id, { bars: comVida(t.bars, d.v + metade) });
      Store.upd('tokens', o.id, { bars: comVida(o.bars, ov.v - metade) });
      setTimeout(() => UI.toast(`Elo de alma: ${o.name} levou ${metade} do dano de ${t.name}.`, { key: 'elo' }), 30);
    }
    // a loucura: o passo de quem começou dentro dela sai ao contrário (no aparelho de quem moveu, sem ser o mestre)
    if (!isGM() && zonas(sc, 'loucura').length) for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || t.prop || typeof ownsTok !== 'function' || !ownsTok(t)) continue;
      const a = antesDoToken(tx.inv, id, ['x', 'y']); if (!('x' in a || 'y' in a)) continue;
      const ax = a.x == null ? t.x : a.x, ay = a.y == null ? t.y : a.y, h = (t.size || 1) * sc.cell / 2;
      if (!zonas(sc, 'loucura').some(e => dentroDe(e, sc, ax + h, ay + h))) continue;
      const nx = clamp(2 * ax - t.x, 0, sc.cols * sc.cell - h * 2), ny = clamp(2 * ay - t.y, 0, sc.rows * sc.cell - h * 2);
      if (Walls.blocksMove(sc, ax + h, ay + h, nx + h, ny + h)) { Store.upd('tokens', id, { x: ax, y: ay }); continue; }
      Store.upd('tokens', id, { x: nx, y: ny });
      setTimeout(() => UI.toast('A loucura: o passo saiu ao contrário.', { key: 'loucura' }), 30);
    }
  });

  /* ---------- (lote 323) a tela de quem está iludido: a loucura ondula, os sussurros aparecem ---------- */
  const FRASES = ['ele sabe', 'não olhe para trás', 'você já esteve aqui', 'eles mentem para você', 'conte os passos', 'a porta não é uma porta',
    'quem está atrás de você?', 'não confie no mestre', 'falta pouco', 'você ouviu isso?', 'o chão respira', 'volte'];
  let ultimoSuss = 0;
  function tela() {
    try {
      const sc = Store.scene(); if (!sc || isGM() || typeof ownsTok !== 'function') { document.body.classList.remove('tc-loucura'); return; }
      const meus = sc.tokens.filter(t => !t.prop && ownsTok(t));
      const louco = zonas(sc, 'loucura').length && meus.some(t => { const [cx, cy] = centro(t, sc); return zonas(sc, 'loucura').some(e => dentroDe(e, sc, cx, cy)); });
      document.body.classList.toggle('tc-loucura', !!louco);
      const ouve = meus.find(t => t.conds && t.conds.includes('sussurros'));
      if (ouve && Date.now() - ultimoSuss > 5500) { ultimoSuss = Date.now(); sussurro(ouve.cinfo && ouve.cinfo.sussurros && ouve.cinfo.sussurros.txt); }
    } catch (e) { /* a tela não pode quebrar o resto */ }
  }
  function sussurro(txt) {
    const f = Math.random() < 0.4 && txt ? txt : FRASES[Math.floor(Math.random() * FRASES.length)];
    const d = document.createElement('div'); d.className = 'tc-sussurro'; d.textContent = f;
    d.style.left = (10 + Math.random() * 70) + '%'; d.style.top = (15 + Math.random() * 60) + '%';
    document.body.appendChild(d); setTimeout(() => d.remove(), 4200);
  }
  if (typeof document !== 'undefined') {
    const st = document.createElement('style');
    st.textContent = `@keyframes tcLouca{0%{filter:hue-rotate(0deg) saturate(1.4)}50%{filter:hue-rotate(180deg) saturate(2) blur(.6px)}100%{filter:hue-rotate(360deg) saturate(1.4)}}
@keyframes tcOnda{0%,100%{transform:skewX(0deg)}25%{transform:skewX(1.2deg)}75%{transform:skewX(-1.2deg)}}
body.tc-loucura canvas{animation:tcLouca 6s linear infinite, tcOnda 3.2s ease-in-out infinite}
.tc-sussurro{position:fixed;z-index:9999;pointer-events:none;font-family:inherit;font-size:20px;color:#d9c2ff;letter-spacing:.06em;text-shadow:0 0 8px #000,0 0 2px #000;opacity:0;animation:tcSuss 4.2s ease-in-out forwards}
@keyframes tcSuss{0%{opacity:0;transform:translateY(6px)}20%{opacity:.9}80%{opacity:.7}100%{opacity:0;transform:translateY(-14px)}}`;
    document.head.appendChild(st);
    setInterval(tela, 800);
  }

  return { precisaAlvo, doisCliques, aplicar, vezDe, ancorado, sussurro, segura, ajeita, depois, comecou, passa, viaPortal, noDado, desenhar, _fotos: fotos, _ecos: ecos };
})();
