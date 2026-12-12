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
   --------------------------------------------------------------- */
const Especial = (() => {
  const NOS_ALVOS = new Set(['parar', 'rebobinar', 'acelerar', 'lentidao', 'premonicao', 'envelhecer']);
  const precisaAlvo = sp => !!(sp && sp.ex && NOS_ALVOS.has(sp.ex.k));
  const doisCliques = sp => !!(sp && sp.ex && sp.ex.k === 'portal');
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
    for (const t of alvos) {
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
      if (t.conds.includes('tempoParado')) {
        av.push(`${t.name} está parado no tempo: a vez passa.`);
        pulados.push(t.id);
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
      Store.tx('Parado no tempo: a vez passou', () => { for (const id of ids) {
        const t = Store.get('tokens', id), c = t && t.cinfo && t.cinfo.tempoParado; if (!t || !c) continue;
        const info = Object.assign({}, t.cinfo);
        if (c.d > 0 && c.d - 1 <= 0) { delete info.tempoParado; Store.upd('tokens', id, { cinfo: info, conds: t.conds.filter(x => x !== 'tempoParado') }); }
        else if (c.d > 0) { info.tempoParado = Object.assign({}, c, { d: c.d - 1 }); Store.upd('tokens', id, { cinfo: info }); }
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

  return { precisaAlvo, doisCliques, aplicar, segura, ajeita, depois, comecou, passa, viaPortal, noDado, desenhar, _fotos: fotos, _ecos: ecos };
})();
