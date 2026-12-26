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
    'fantasma', 'invisivel', 'petrificar', 'polimorfo', 'levitar', 'elo', 'marca',
    // (lote 341)
    'laco', 'roubar', 'trocarVez', 'adiado', 'rejuvenescer', 'visao', 'paradoxo', 'pular', 'sorte', 'azar', 'destino', 'sina', 'moeda', 'certeiro',
    'grito', 'ninar', 'ventriloquo', 'pegadas', 'sugar', 'sangria', 'marionete', 'rastro', 'raizes', 'clarao', 'farol', 'sombraViva']);
  const ZONAS = { loucura: 'esporos', fenda: 'vortice', buraco: 'gravidade', ancora: 'selos',
    bolha: 'tempo', ampulheta: 'areia', pararTiros: 'barreira', silencio: 'silencio', espinhos: 'espinhos', nevoa: 'nevoa', mato: 'jardim', chuva: 'tempestade', escuridao: 'escuridao' };
  const NOME_ZONA = { loucura: 'Reino da loucura', fenda: 'Fenda dimensional', buraco: 'Buraco negro', ancora: 'Âncora dimensional',
    bolha: 'Bolha do tempo', ampulheta: 'Ampulheta lenta', pararTiros: 'A zona que para os tiros', silencio: 'Silêncio', espinhos: 'Espinhos', nevoa: 'Névoa', mato: 'Mato fechado', chuva: 'Chuva', escuridao: 'Escuridão' };
  const precisaAlvo = sp => !!(sp && sp.ex && NOS_ALVOS.has(sp.ex.k));
  const doisCliques = sp => !!(sp && sp.ex && (sp.ex.k === 'portal' || sp.ex.k === 'muralha'));
  const SIMPLES = { cegueira: ['cego', 'ficou cego: enxerga só 1 quadrado'], confusao: ['confuso', 'ficou confuso'], encolher: ['encolhido', 'encolheu'],
    crescer: ['agigantado', 'cresceu'], fantasma: ['etereo', 'virou fantasma: atravessa paredes'], invisivel: ['invisReal', 'sumiu da vista dos outros'],
    petrificar: ['petrificado', 'virou pedra'], levitar: ['voando', 'flutua'], marca: ['cacado', 'foi marcado: todos o veem'],
    sussurros: ['sussurros', 'começou a ouvir sussurros'], banimento: ['banido', 'foi banido para outro plano'], espelho: ['espelho', 'está com um espelho: o próximo dano volta'],
    // (lote 341) [condição, texto, turnos fixos (0 = até usar)]
    pular: ['banido', 'pulou a rodada: volta na seguinte'], raizes: ['enraizado', 'foi preso por raízes'], clarao: ['cego', 'ficou cego com o clarão'],
    farol: ['farol', 'brilha como um farol: todos o veem'], pegadas: ['pegadas', 'começou a deixar pegadas'], rastro: ['rastroSangue', 'começou a deixar um rastro de sangue'],
    visao: ['previsto', 'tem o futuro à mostra: cada passo deixa uma seta'], sangria: ['sangria', 'começou a sangrar'], sombraViva: ['sombraViva', 'ganhou uma sombra viva'],
    laco: ['lacoTempo', 'está num laço temporal'], adiado: ['adiado', 'vai levar o dano depois'],
    sorte: ['sorte', 'está com sorte: o próximo dado rola duas vezes e fica o maior', 0], azar: ['azar', 'está com azar: o próximo dado rola duas vezes e fica o menor', 0],
    destino: ['destinoSelado', 'tem o destino selado: o próximo dado sai no máximo', 0], sina: ['sina', 'tem uma sina: o próximo dado sai no mínimo', 0],
    certeiro: ['certeiro', 'vai acertar em cheio: o próximo acerto vira crítico', 0] };
  const dentroDe = (e, sc, x, y) => FX.pontoEm(FX.geom(e, sc).path, x, y);      // (lote 426: a zona tem a forma que o mestre der)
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
    const avisosNovos = aplicar341(sc, de, pl, esc, vez, condEm, alvos, info, nome);
    if (avisosNovos === null) return avisos;            // (o efeito novo já cuidou de tudo)
    avisos.push(...avisosNovos);
    for (const t of alvos) {
      if (SIMPLES[ex.k]) {
        const [cid, txt, fixo] = SIMPLES[ex.k]; condEm(t, cid, fixo != null ? fixo : (ex.t || 1), 0);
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
    if (ex.k === 'sugar') {
      let tot = 0; for (const id of pl.alvos) { const e = esc.alvos[id]; if (e && e.on && pl.sp.d) tot += Math.max(0, Math.round(Number(String(e.n).replace(',', '.')) || 0)); }
      const cura = Math.floor(tot / 2), t = Store.get('tokens', de.id), v = t && vidaDe(t.bars);
      if (cura > 0 && v) { Store.upd('tokens', t.id, { bars: comVida(t.bars, Math.min(Number(v.m) || 9999, (Number(v.v) || 0) + cura)) }); avisos.push(`${nome(de)} sugou ${cura} de Vida.`); }
      else avisos.push(`Sugar a vida: ${pl.sp.d ? 'nenhum dano foi feito' : 'a habilidade precisa ter Dano'}, então ${nome(de)} não se curou.`);
    }
    if (ex.k === 'eco') {
      if (!sc.turn || !sc.turn.on) avisos.push('Eco temporal: só funciona com o combate andando (Turnos).');
      else ecos.push({ cena: sc.id, r: round + 1, at: vez ? vez.id : sc.turn.cur, pl: JSON.parse(JSON.stringify(pl)), esc: JSON.parse(JSON.stringify(esc)), nome: pl.hab.nome });
    }
    return avisos;
  }

  /* ---------- (lote 341) os 40 efeitos novos: o que acontece na hora ---------- */
  function apagarFogo(sc, zona) {
    const g = FX.geom(zona, sc), av = [];
    for (const e of (sc.effects || []).slice()) {
      if (e.id === zona.id || !/^(fogo|brasas|lava|chamasNegras)$/.test(e.fx) || e.exk) continue;
      const ge = FX.geom(e, sc); if (FX.pontoEm(g.path, ge.cx, ge.cy)) { Store.del('effects', e.id); av.push('fogo'); }
    }
    for (const t of sc.tokens) {
      if (!t.conds || !t.conds.includes('fogo')) continue;
      const [cx, cy] = centro(t, sc); if (Math.hypot(cx - g.x, cy - g.y) > g.R) continue;
      const i = Object.assign({}, t.cinfo); delete i.fogo; Store.upd('tokens', t.id, { conds: t.conds.filter(c => c !== 'fogo'), cinfo: i }); av.push(t.name);
    }
    return av;
  }
  function aplicar341(sc, de, pl, esc, vez, condEm, alvos, info, nome) {
    const ex = pl.sp.ex, av = [], cell = sc.cell, d = clamp(ex.t || 2, 1, 20), quem = de.owner && de.owner !== '*' ? de.owner : null;
    const perto = (t, n) => { const t0 = Store.get('tokens', t.id) || t, s = Math.max(1, t0.size || 1), out = []; for (let i = 0; i < n; i++) { const ang = (i / Math.max(1, n)) * Math.PI * 2 + 0.4; const [x, y] = snapPt(sc, t0.x + Math.cos(ang) * cell * (s + 0.2), t0.y + Math.sin(ang) * cell * (s + 0.2), false, 1); out.push([clamp(x, 0, sc.cols * cell - cell), clamp(y, 0, sc.rows * cell - cell)]); } return out; };
    if (ex.k === 'chuva') { const z = (sc.effects || []).filter(e => e.exk === 'chuva').pop(); if (z) { const ap = apagarFogo(Store.scene(), z); if (ap.length) av.push('A chuva apagou o fogo.'); } }
    if (ex.k === 'passoSombra') {
      const t = Store.get('tokens', de.id) || de, [cx, cy] = centro(t, sc), s = Math.max(1, t.size || 1);
      if (ancorado(sc, cx, cy) || ancorado(sc, pl.x, pl.y)) av.push('A âncora dimensional segura: não dá para passar pelas sombras daqui.');
      else {
        const [px, py] = snapPt(sc, pl.x - s * cell / 2, pl.y - s * cell / 2, false, 1);
        Store.upd('tokens', t.id, { x: clamp(px, 0, sc.cols * cell - s * cell), y: clamp(py, 0, sc.rows * cell - s * cell) });
        condEm(Store.get('tokens', t.id), 'escondido', d, 0);
        av.push(`${nome(t)} passou pelas sombras e está escondido.`);
      }
    }
    if (ex.k === 'clonePassado') {
      const t = Store.get('tokens', de.id) || de, [[x, y]] = perto(t, 1);
      const c = newToken(sc, x, y, { name: String(t.name || 'Cópia').slice(0, 32) + ' (passado)', color: t.color, img: t.img || null, imgChar: !!t.imgChar, size: Math.max(1, t.size || 1), owner: quem,
        bars: JSON.parse(JSON.stringify(t.bars || [])), barVis: t.barVis, inv: { d, at: vez ? vez.id : null, de: de.id }, passado: 1 });
      Store.add('tokens', c); av.push(`Uma cópia do passado de ${nome(t)} apareceu por ${d} turnos.`);
    }
    if (ex.k === 'animais') {
      const n = 1 + Math.floor(Math.random() * 3), t = Store.get('tokens', de.id) || de, lugares = perto(t, n);
      for (const [x, y] of lugares) {
        const bars = barDefaults().map((b, j) => (j === 0 ? Object.assign({}, b, { v: 12, m: 12, on: true }) : Object.assign({}, b, { on: false })));
        Store.add('tokens', newToken(sc, x, y, { name: 'Lobo', color: '#7d7f86', size: 1, owner: quem, bars, barVis: 'bar', inv: { d, at: vez ? vez.id : null, de: de.id, dn: 1 }, notes: 'Ataque: Dano tier I' }));
      }
      av.push(`${n === 1 ? 'Chegou 1 lobo' : 'Chegaram ' + n + ' lobos'} para ajudar ${nome(t)} (${d} turnos).`);
    }
    if (ex.k === 'imagens') {
      const t = Store.get('tokens', de.id) || de;
      if (t.clone) av.push('As imagens espelhadas: ' + nome(t) + ' já tem cópias.');
      else setTimeout(() => { try { const t2 = Store.get('tokens', de.id); if (!t2 || typeof Act === 'undefined' || !Act.cloneCriar) return; const r = Act.cloneCriar(t2, 3, 3, false); const t3 = Store.get('tokens', de.id); if (r && r.n && t3) Act.condSet(t3, 'clone', { d }, 'Imagens espelhadas'); if (!(r && r.n)) UI.toast(`Não há lugar livre perto de ${nome(t2)} para as imagens.`); } catch (e) { console.error(e); } }, 60);
      av.push(`Imagens espelhadas de ${nome(t)}: 3 cópias por ${d} turnos.`);
    }
    if (ex.k === 'grito') {
      const l = alvos.filter(t => t.id !== de.id).map(t => t.id), org = centro(de, sc);      // (lote 459) o mestre escolhe quem, quanto e para onde
      if (l.length) setTimeout(() => Empurrao.abrir({ ids: l, q: 1, org }), 80); else av.push('O grito não pegou ninguém.');
      return av;
    }
    const tn = sc.turn && sc.turn.on ? JSON.parse(JSON.stringify(sc.turn)) : null;
    for (const t of alvos) {
      if (ex.k === 'trocarVez') {
        if (!tn) { av.push('Trocar a vez: só funciona com o combate andando (Turnos).'); continue; }
        const ia = tn.list.findIndex(e => e.token === de.id), ib = tn.list.findIndex(e => e.token === t.id);
        if (ia < 0 || ib < 0 || ia === ib) { av.push('Trocar a vez: os dois precisam estar na fila.'); continue; }
        const x = tn.list[ia]; tn.list[ia] = tn.list[ib]; tn.list[ib] = x;
        Store.scn({ turn: tn }); av.push(`${nome(de)} e ${nome(t)} trocaram de lugar na fila.`);
      } else if (ex.k === 'roubar') {
        condEm(t, 'tempoRoubado', 1, 0); condEm(Store.get('tokens', de.id) || de, 'acelerado', 1, 0);
        av.push(`${nome(de)} roubou o tempo de ${nome(t)}: ${nome(t)} perde a próxima vez e ${nome(de)} joga duas vezes.`);
      } else if (ex.k === 'rejuvenescer') {
        const round = (sc.turn && sc.turn.round) || 1, l = fotos.get(sc.id + ':' + t.id) || [], f = l.filter(x => x.r < round).pop() || l.filter(x => x.r === round)[0];
        const vf = f && vidaDe(f.bars), t2 = Store.get('tokens', t.id);
        if (!vf || !t2) { av.push(`${nome(t)}: não há rodada guardada para voltar.`); continue; }
        Store.upd('tokens', t.id, { bars: comVida(t2.bars, vf.v) }); av.push(`A Vida de ${nome(t)} voltou para ${vf.v} (rodada ${f.r}).`);
      } else if (ex.k === 'paradoxo') {
        if (t.id === de.id) { av.push('O paradoxo precisa de outro alvo.'); continue; }
        condEm(t, 'paradoxo', d, 0); info(t, 'paradoxo', { com: de.id }); condEm(Store.get('tokens', de.id) || de, 'paradoxo', d, 0); info(de, 'paradoxo', { com: t.id });
        av.push(`${nome(de)} e ${nome(t)} estão num paradoxo: trocam de lugar a cada rodada.`);
      } else if (ex.k === 'moeda') {
        const cara = Math.random() < 0.5, e = esc.alvos[t.id] || {}, cs = (e.conds || []).filter(c => c);
        if (!cara && cs.length) {
          const t2 = Store.get('tokens', t.id), i2 = Object.assign({}, t2.cinfo); for (const c of cs) delete i2[c];
          Store.upd('tokens', t.id, { conds: t2.conds.filter(c => !cs.includes(c)), cinfo: i2 });
          for (const c of cs) { const cc = (pl.sp.c || []).find(x => x[0] === c); condEm(Store.get('tokens', de.id) || de, c, cc ? cc[1] : 1, 0); }
        }
        const txt = cara ? `Moeda do destino: CARA. O efeito pega ${nome(t)}.` : `Moeda do destino: COROA. ${cs.length ? 'As condições voltam para ' + nome(de) + '.' : 'O efeito volta para ' + nome(de) + '.'}${pl.sp.d ? ' O dano: o mestre decide.' : ''}`;
        av.push(txt); try { if (typeof Ext !== 'undefined' && Ext.roll) Ext.roll({ kind: 'aviso', titulo: 'Moeda do destino', resumo: txt }); } catch (er) { /* sem a mesa */ }
      } else if (ex.k === 'marionete') {
        const t2 = Store.get('tokens', t.id) || t;
        condEm(t2, 'enfeiticado', d, 0);
        const t3 = Store.get('tokens', t.id); Store.upd('tokens', t.id, Object.assign({ owner: quem }, t3.ctl ? {} : { ctl: { o: t2.owner || null } }));
        av.push(`${nome(de)} move ${nome(t)} como marionete por ${d} ${d === 1 ? 'turno' : 'turnos'}.`);
      } else if (ex.k === 'ninar') {
        condEm(t, 'adormecido', d, 0); info(t, 'adormecido', { ninar: 1 }); av.push(`${nome(t)} dormiu: perde a vez até levar dano.`);
      } else if (ex.k === 'ventriloquo') {
        condEm(t, 'falaFalsa', d, 0); info(t, 'falaFalsa', { txt: String(ex.txt || '').slice(0, 120) });
        if (!ex.txt && isGM()) { const id = t.id; setTimeout(() => escreverFala(id), 80); }
        av.push(`Um balão aparece em cima de ${nome(t)}.`);
      }
    }
    if (ex.k === 'pacto') { condEm(Store.get('tokens', de.id) || de, 'pactoSangue', 0, 0); av.push(`${nome(de)} fez um pacto de sangue: o próximo dado ganha metade a mais.`); }
    return av;
  }
  // o mestre escreve a fala do ventríloquo na hora
  function escreverFala(id) {
    const t = Store.get('tokens', id); if (!t || !UI.modal) return;
    const inp = h('input', { id: 'vent-txt', class: 'in', type: 'text', maxlength: 120, placeholder: 'ex.: Eu me rendo!', 'data-focus': '' });
    UI.modal({ title: 'O que o balão diz?', body: h('div', {}, h('p', { text: `A fala aparece em cima de ${t.name}, para todos.` }), inp),
      actions: [{ label: 'Sem fala' }, { label: 'Mostrar', kind: 'primary', run: () => { const t2 = Store.get('tokens', id); if (!t2) return; const i = Object.assign({}, t2.cinfo); i.falaFalsa = Object.assign({}, i.falaFalsa, { txt: String(inp.value || '').slice(0, 120) }); Store.tx('A fala do ventríloquo', () => Store.upd('tokens', id, { cinfo: i })); } }] });
  }
  // zonas de agora com este efeito, e se um ponto está dentro de alguma
  const naZona = (sc, k, x, y) => zonas(sc, k).some(e => dentroDe(e, sc, x, y));
  // (lote 341) o silêncio: quem está dentro não lança magia (Canalização) — o painel chama antes de usar
  function silenciado(t, hab) {
    const sc = Store.scene(); if (!sc || !t || !hab || hab.td !== 'canal' || !zonas(sc, 'silencio').length) return false;
    const [cx, cy] = centro(t, sc); return naZona(sc, 'silencio', cx, cy);
  }
  // (lote 341) parar os tiros: o tiro cruza uma zona que para os tiros?
  function tiroParado(sc, x0, y0, x1, y1) {
    for (const e of zonas(sc, 'pararTiros')) {
      // (lote 426) a zona pode ter qualquer forma: anda pelo caminho do tiro e para no primeiro ponto dentro dela
      const g = FX.geom(e, sc), n = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (sc.cell * 0.2)));
      for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, py = y0 + (y1 - y0) * i / n; if (FX.pontoEm(g.path, px, py)) return [px, py]; }
    }
    return null;
  }
  // (lote 341) o golpe certeiro: o próximo acerto vira crítico (o Atacar pergunta)
  function certeiro(tokId) {
    const t = tokId && Store.get('tokens', tokId); if (!t || !t.conds.includes('certeiro')) return false;
    const i = Object.assign({}, t.cinfo); delete i.certeiro;
    Store.tx('Golpe certeiro', () => Store.upd('tokens', t.id, { conds: t.conds.filter(c => c !== 'certeiro'), cinfo: i }));
    return true;
  }
  // (lote 341) a névoa e a escuridão: o token dentro some para quem olha de fora (o dono e quem tem token dentro veem)
  function escondidoNaZona(t, sc) {
    if (!sc || !(zonas(sc, 'nevoa').length || zonas(sc, 'escuridao').length)) return false;
    const [cx, cy] = centro(t, sc), Z = zonas(sc, 'nevoa').concat(zonas(sc, 'escuridao')).filter(e => dentroDe(e, sc, cx, cy));
    if (!Z.length) return false;
    const meus = sc.tokens.filter(k => !k.prop && typeof ownsTok === 'function' && ownsTok(k));
    return !meus.some(k => { const [mx, my] = centro(k, sc); return Z.some(e => dentroDe(e, sc, mx, my)); });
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
      // (lote 341) também: o tempo roubado, quem dorme pela canção de ninar e quem está dentro da bolha do tempo
      const [tcx, tcy] = centro(t, sc), naBolha = naZona(sc, 'bolha', tcx, tcy);
      const ninando = t.conds.includes('adormecido') && t.cinfo && t.cinfo.adormecido && t.cinfo.adormecido.ninar;
      if (t.conds.includes('tempoParado') || t.conds.includes('banido') || t.conds.includes('tempoRoubado') || ninando || naBolha) {
        const cid = t.conds.includes('tempoParado') ? 'tempoParado' : t.conds.includes('banido') ? 'banido' : t.conds.includes('tempoRoubado') ? 'tempoRoubado' : ninando ? 'adormecido' : null;
        av.push(cid === 'banido' ? `${t.name} está banido: a vez passa.` : cid === 'tempoRoubado' ? `O tempo de ${t.name} foi roubado: a vez passa.` : cid === 'adormecido' ? `${t.name} está dormindo: a vez passa.` : !cid ? `${t.name} está na bolha do tempo: a vez passa.` : `${t.name} está parado no tempo: a vez passa.`);
        if (cid) pulados.push([t.id, cid]);
        if (i + 1 >= tn.list.length) { tn.round++; tn.cur = tn.list[0].id; fotografar(sc, tn.round); } else tn.cur = tn.list[i + 1].id;
        continue;
      }
      if ((t.conds.includes('lento') || naZona(sc, 'ampulheta', tcx, tcy)) && e.lento !== tn.round && i < tn.list.length - 1) {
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
    vezDe341(sc, tn, virou, t);
    if (!muros.length && !puxar.length && !medo && !(t && t.conds.includes('confuso'))) return;
    Store.tx('Efeitos especiais da vez', () => {
      for (const w of muros) { if (w.exm.d - 1 <= 0) { Store.del('walls', w.id); av.push('A muralha caiu.'); } else Store.upd('walls', w.id, { exm: Object.assign({}, w.exm, { d: w.exm.d - 1 }) }); }
      if (medo) { const org = centro(medo, sc); setTimeout(() => Empurrao.abrir({ ids: [t.id], q: 2, org, k: 'anda', tit: `${tokName(t)} foge de medo` }), 500); }
      for (const f of puxar) {
        const g = FX.geom(f, sc), vao = []; setTimeout(() => { if (vao.length) Empurrao.abrir({ ids: vao, q: 1, org: [g.x, g.y], puxa: true, tit: f.exk === 'buraco' ? 'O buraco negro puxa' : 'A fenda puxa' }); }, 600);      // (lote 459) o mestre escolhe quem
        for (const k of sc.tokens) {
          if (k.prop || k.conds.includes('voando') || k.conds.includes('banido')) continue;
          const [cx, cy] = centro(k, sc), dd = Math.hypot(cx - g.x, cy - g.y);
          if (dd > g.R + sc.cell * 0.5) continue;
          if (dd > sc.cell * 0.75) {
            vao.push(k.id);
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
  /* (lote 341) a vez: o laço volta quem acabou a vez; o dano adiado cai; a sangria e a sombra viva avisam; o paradoxo troca
     os dois e a chuva apaga o fogo quando a rodada vira */
  let ultimaVez = null, aplicandoAdiado = false;          // { cena, tok, x, y }: onde estava quem começou a vez de agora
  function vezDe341(sc, tn, virou, t) {
    const av = [], ops = [];
    if (ultimaVez && ultimaVez.cena === sc.id && (!t || ultimaVez.tok !== t.id)) {
      const a = sc.tokens.find(x => x.id === ultimaVez.tok);
      if (a && a.conds.includes('lacoTempo') && (a.x !== ultimaVez.x || a.y !== ultimaVez.y)) { const u = ultimaVez; ops.push(() => Store.upd('tokens', a.id, { x: u.x, y: u.y })); av.push(`O laço temporal puxou ${a.name} de volta.`); }
    }
    ultimaVez = t ? { cena: sc.id, tok: t.id, x: t.x, y: t.y } : null;
    if (t && t.exAdi > 0) {
      const v = vidaDe(t.bars), n = t.exAdi;
      ops.push(() => { const t2 = Store.get('tokens', t.id), v2 = vidaDe(t2.bars); Store.upd('tokens', t.id, Object.assign({ exAdi: 0 }, v2 ? { bars: comVida(t2.bars, (Number(v2.v) || 0) - n) } : {})); });
      av.push(`O dano adiado caiu em ${t.name}: −${n}${v ? '' : ' (sem barra de Vida: o mestre aplica)'}.`);
    }
    if (t && t.conds.includes('sangria')) av.push(`${t.name} sangra: o mestre dá o dano.`);
    if (t && t.conds.includes('sombraViva')) av.push(`A sombra viva ataca ${t.name}: o mestre dá o dano.`);
    if (virou) {
      for (const a of sc.tokens) {
        const com = a.conds && a.conds.includes('paradoxo') && a.cinfo && a.cinfo.paradoxo && a.cinfo.paradoxo.com;
        const b = com && a.id < com ? sc.tokens.find(x => x.id === com) : null;
        if (b) { const pa = { x: a.x, y: a.y }, pb = { x: b.x, y: b.y }; ops.push(() => { Store.upd('tokens', a.id, pb); Store.upd('tokens', b.id, pa); }); av.push(`Paradoxo: ${a.name} e ${b.name} trocaram de lugar.`); }
      }
      if (zonas(sc, 'chuva').length) ops.push(() => { for (const z of zonas(Store.scene(), 'chuva')) apagarFogo(Store.scene(), z); });
    }
    if (ops.length) { aplicandoAdiado = true; try { Store.tx('Efeitos especiais da vez', () => { for (const f of ops) f(); }); } finally { aplicandoAdiado = false; } }
    if (av.length) setTimeout(() => UI.toast(av.join(' '), { key: 'turno-ex3', long: true }), 160);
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
    r = noDado341(tokId, r);
    const t = Store.get('tokens', tokId), inf = t && t.cinfo && t.cinfo.premonicao;
    if (!t || !t.conds.includes('premonicao') || !inf || !(inf.p > 0)) return r;
    const d = Math.max(1, Math.min(r.die, Math.ceil(inf.p / 100 * r.die)));
    const out = Object.assign({}, r, { total: r.total - r.dieValue + d, dieValue: d, premonicao: inf.p });
    const info = Object.assign({}, t.cinfo); delete info.premonicao;
    Store.tx('Premonição: o dado que já se sabia', () => Store.upd('tokens', t.id, { conds: t.conds.filter(c => c !== 'premonicao'), cinfo: info }));
    UI.toast(`Premonição: o dado de ${t.name} saiu como previsto (${d} no d${r.die}).`, { key: 'premo' });
    return out;
  }

  // (lote 341) a sorte, o azar, o destino, a sina e o pacto: o próximo dado do token
  const DADO341 = ['sorte', 'azar', 'destinoSelado', 'sina', 'pactoSangue'];
  function noDado341(tokId, r) {
    const t = Store.get('tokens', tokId), k = t && DADO341.find(c => t.conds.includes(c));
    if (!k) return r;
    const die = r.die, d0 = r.dieValue;
    let d = d0, txt = '';
    if (k === 'sorte' || k === 'azar') { const d2 = 1 + Math.floor(Math.random() * die); d = k === 'sorte' ? Math.max(d0, d2) : Math.min(d0, d2); txt = `${k === 'sorte' ? 'Sorte' : 'Azar'}: o dado de ${t.name} rolou ${d0} e ${d2}; ficou o ${k === 'sorte' ? 'maior' : 'menor'} (${d}).`; }
    else if (k === 'destinoSelado') { d = die; txt = `Destino selado: o dado de ${t.name} saiu no máximo (${d}).`; }
    else if (k === 'sina') { d = 1; txt = `Sina: o dado de ${t.name} saiu no mínimo (1).`; }
    else { d = Math.min(die, Math.ceil(d0 * 1.5)); txt = `Pacto de sangue: o dado de ${t.name} ganhou metade a mais (${d0} → ${d}).`; }
    const info = Object.assign({}, t.cinfo); delete info[k];
    Store.tx('O próximo dado', () => Store.upd('tokens', t.id, { conds: t.conds.filter(c => c !== k), cinfo: info }));
    UI.toast(txt, { key: 'dado341', long: true });
    return Object.assign({}, r, { total: r.total - d0 + d, dieValue: d, ex341: k });
  }

  /* ---------- o desenho: cinza no parado, sépia no velho, o rastro no acelerado, o olho na premonição ---------- */
  function desenhar(ctx, px, sc) {
    desenhar2(ctx, sc);
    try { desenhar341(ctx, sc); } catch (e) { /* o enfeite não pode quebrar o mapa */ }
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

  /* ---------- (lote 341) o desenho dos efeitos novos ---------- */
  function desenhar341(ctx, sc) {
    const cell = sc.cell, gm = isGM(), agora = performance.now();
    const ve = t => typeof tokShown !== 'function' || tokShown(t, sc);
    for (const t of sc.tokens) {
      if (t.prop || !ve(t)) continue;
      const c = id => t.conds && t.conds.includes(id), [cx, cy] = centro(t, sc), R = (t.size || 1) * cell / 2;
      if (t.passado) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#9fc4ff'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      if (!t.conds || !t.conds.length) continue;
      ctx.save();
      // os caminhos: as setas da visão, as pegadas, o sangue
      for (const [cid, cor] of [['previsto', '#b48cff'], ['pegadas', '#c8bca8'], ['rastroSangue', '#a3121c']]) {
        const pts = c(cid) && t.cinfo && t.cinfo[cid] && t.cinfo[cid].pts; if (!pts || !pts.length) continue;
        ctx.globalAlpha = 0.85; ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = Math.max(2, cell * 0.06);
        for (const [x0, y0, x1, y1] of pts) {
          const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) continue;
          const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
          if (cid === 'previsto') {
            ctx.setLineDash([cell * 0.15, cell * 0.1]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * R * 0.6, y1 - uy * R * 0.6); ctx.stroke(); ctx.setLineDash([]);
            const hx = x1 - ux * R * 0.6, hy = y1 - uy * R * 0.6, w = cell * 0.18; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - ux * w - uy * w * 0.6, hy - uy * w + ux * w * 0.6); ctx.lineTo(hx - ux * w + uy * w * 0.6, hy - uy * w - ux * w * 0.6); ctx.closePath(); ctx.fill();
          } else {
            const passo = cell * 0.45, n = Math.max(1, Math.floor(L / passo));
            for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, lado = k % 2 ? 1 : -1, x = x0 + (x1 - x0) * f - uy * lado * cell * 0.1, y = y0 + (y1 - y0) * f + ux * lado * cell * 0.1;
              ctx.beginPath(); if (cid === 'pegadas') ctx.ellipse(x, y, cell * 0.07, cell * 0.11, Math.atan2(uy, ux) + Math.PI / 2, 0, Math.PI * 2); else ctx.arc(x, y, cell * (0.05 + (k % 3) * 0.02), 0, Math.PI * 2); ctx.fill(); }
          }
        }
      }
      if (c('farol')) { const g = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 3.2); g.addColorStop(0, 'rgba(255,232,150,0.45)'); g.addColorStop(1, 'rgba(255,232,150,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 3.2, 0, Math.PI * 2); ctx.fill(); }
      if (c('sombraViva')) { const o = Math.sin(agora / 600) * R * 0.08; ctx.globalAlpha = 0.55; ctx.fillStyle = '#0d0a18'; ctx.beginPath(); ctx.ellipse(cx + R * 0.55, cy + R * 0.5 + o, R * 0.75, R * 0.9, -0.4, 0, Math.PI * 2); ctx.fill(); }
      if (c('lacoTempo')) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#9fb7ff'; ctx.lineWidth = Math.max(2, R * 0.07); ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0.3, Math.PI * 1.85); ctx.stroke(); const a2 = Math.PI * 1.85; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a2) * R * 1.12, cy + Math.sin(a2) * R * 1.12); ctx.lineTo(cx + Math.cos(a2 - 0.25) * R * 1.32, cy + Math.sin(a2 - 0.25) * R * 1.32); ctx.stroke(); }
      if (c('tempoRoubado')) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#6f7a93'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2); ctx.fill(); }
      if (c('adiado') || t.exAdi > 0) { ctx.globalAlpha = 0.95; ctx.font = `700 ${Math.round(cell * 0.28)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#d7c6ff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; const tx = t.exAdi > 0 ? String(t.exAdi) : '', ia = Math.round(cell * 0.3), lt = tx ? ctx.measureText(tx).width + cell * 0.06 : 0, sv = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(PxIcones.tela('⌛'), cx - (ia + lt) / 2, cy - R * 1.15 - ia * 0.85, ia, ia); ctx.imageSmoothingEnabled = sv; if (tx) { ctx.textAlign = 'left'; const xx = cx - (ia + lt) / 2 + ia + cell * 0.06; ctx.strokeText(tx, xx, cy - R * 1.15); ctx.fillText(tx, xx, cy - R * 1.15); ctx.textAlign = 'center'; } }
      if (c('adormecido') && t.cinfo && t.cinfo.adormecido && t.cinfo.adormecido.ninar) { ctx.globalAlpha = 0.9; ctx.font = `700 ${Math.round(cell * 0.3)}px system-ui`; ctx.fillStyle = '#c9d6ff'; const b = (agora / 900) % 1; ctx.fillText('z', cx + R * 0.7, cy - R * (0.8 + b * 0.4)); ctx.fillText('Z', cx + R * 0.95, cy - R * (1.1 + b * 0.4)); }
      const anel = { sorte: '#4fae5a', azar: '#6b6b4a', destinoSelado: '#ffd447', sina: '#5a5a66', pactoSangue: '#c0303a', certeiro: '#ff5a3a' };
      let k2 = 0; for (const [cid, cor] of Object.entries(anel)) if (c(cid)) { ctx.globalAlpha = 0.9; ctx.strokeStyle = cor; ctx.lineWidth = Math.max(2, R * 0.06); ctx.beginPath(); ctx.arc(cx, cy, R * (1.06 + k2 * 0.1), 0, Math.PI * 2); ctx.stroke(); k2++; }
      if (c('sangria')) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#c0101c'; for (let k = 0; k < 3; k++) { const y = cy + R * 0.2 + ((agora / 700 + k / 3) % 1) * R; ctx.beginPath(); ctx.arc(cx - R * 0.3 + k * R * 0.3, y, R * 0.07, 0, Math.PI * 2); ctx.fill(); } }
      if (c('paradoxo') && t.cinfo && t.cinfo.paradoxo && t.cinfo.paradoxo.com && t.id < t.cinfo.paradoxo.com) { const o = sc.tokens.find(x => x.id === t.cinfo.paradoxo.com); if (o && ve(o)) { const [ox, oy] = centro(o, sc); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#8f7bff'; ctx.setLineDash([3, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ox, oy); ctx.stroke(); ctx.setLineDash([]); } }
      if (c('falaFalsa')) {
        const txt = String((t.cinfo && t.cinfo.falaFalsa && t.cinfo.falaFalsa.txt) || '…'), fs = Math.max(11, Math.round(cell * 0.26));
        ctx.globalAlpha = 1; ctx.font = `600 ${fs}px system-ui`; const w = Math.min(cell * 5, ctx.measureText(txt).width + fs), hgt = fs * 1.6, bx = cx - w / 2, by = cy - R - hgt - fs * 0.8;
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, hgt, fs * 0.5); else ctx.rect(bx, by, w, hgt); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - fs * 0.3, by + hgt); ctx.lineTo(cx, by + hgt + fs * 0.6); ctx.lineTo(cx + fs * 0.3, by + hgt); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1a1a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, by + hgt / 2, w - fs * 0.6); ctx.textBaseline = 'alphabetic';
      }
      ctx.restore();
    }
    void gm;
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
    // (lote 341) o dano adiado guarda; a canção de ninar acorda com dano; as setas, as pegadas e o sangue marcam o caminho;
    // os espinhos e o mato avisam quem entra (no mestre); as raízes seguram o token (no aparelho de quem moveu)
    if (isGM()) for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || !t.conds || !t.conds.length || t.prop) continue;
      const a = antesDoToken(tx.inv, id, ['bars', 'x', 'y']);
      if (Array.isArray(a.bars) && (t.conds.includes('adiado') || t.conds.includes('adormecido'))) {
        const d = vidaDe(t.bars), av = vidaDe(a.bars);
        if (d && av && av.v > d.v) {
          const perda = av.v - d.v;
          if (t.conds.includes('adiado') && !aplicandoAdiado) { Store.upd('tokens', id, { bars: comVida(t.bars, av.v), exAdi: (Number(t.exAdi) || 0) + perda }); setTimeout(() => UI.toast(`Dano adiado: ${perda} de dano em ${t.name} vai cair na vez seguinte dele.`, { key: 'adiado' }), 30); }
          else if (t.cinfo && t.cinfo.adormecido && t.cinfo.adormecido.ninar) { const t2 = Store.get('tokens', id), i = Object.assign({}, t2.cinfo); delete i.adormecido; Store.upd('tokens', id, { conds: t2.conds.filter(c => c !== 'adormecido'), cinfo: i }); setTimeout(() => UI.toast(`${t.name} acordou com o golpe.`, { key: 'ninar' }), 30); }
        }
      }
      if (!('x' in a || 'y' in a)) continue;
      const ax = a.x == null ? t.x : a.x, ay = a.y == null ? t.y : a.y, hh = (t.size || 1) * sc.cell / 2;
      if (ax === t.x && ay === t.y) continue;
      for (const cid of ['previsto', 'pegadas', 'rastroSangue']) {
        if (!t.conds.includes(cid)) continue;
        const t2 = Store.get('tokens', id), i = Object.assign({}, t2.cinfo), pts = ((i[cid] && i[cid].pts) || []).concat([[Math.round(ax + hh), Math.round(ay + hh), Math.round(t.x + hh), Math.round(t.y + hh)]]).slice(-14);
        i[cid] = Object.assign({}, i[cid], { pts }); Store.upd('tokens', id, { cinfo: i });
      }
    }
    if (isGM() && (zonas(sc, 'espinhos').length || zonas(sc, 'mato').length)) for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || t.prop) continue;
      const a = antesDoToken(tx.inv, id, ['x', 'y']); if (!('x' in a || 'y' in a)) continue;
      const [cx, cy] = centro(t, sc), msg = [];
      if (naZona(sc, 'espinhos', cx, cy)) msg.push(`${t.name} andou nos espinhos: o mestre dá o dano.`);
      const hh = (t.size || 1) * sc.cell / 2, antesNoMato = naZona(sc, 'mato', (a.x == null ? t.x : a.x) + hh, (a.y == null ? t.y : a.y) + hh);
      if (!antesNoMato && naZona(sc, 'mato', cx, cy)) msg.push(`${t.name} entrou no mato fechado: terreno difícil, anda metade.`);
      if (msg.length) setTimeout(() => UI.toast(msg.join(' '), { key: 'zona341', long: true }), 40);
    }
    if (!isGM()) for (const id of ids) {
      const t = Store.get('tokens', id); if (!t || t.prop || !t.conds || !t.conds.includes('enraizado') || typeof ownsTok !== 'function' || !ownsTok(t)) continue;
      const a = antesDoToken(tx.inv, id, ['x', 'y']); if (!('x' in a || 'y' in a)) continue;
      Store.upd('tokens', id, { x: a.x == null ? t.x : a.x, y: a.y == null ? t.y : a.y });
      setTimeout(() => UI.toast('As raízes seguram: o token não sai do lugar.', { key: 'raizes' }), 30);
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

  return { silenciado, tiroParado, certeiro, escondidoNaZona, noDado341, aplicar341: null, precisaAlvo, doisCliques, aplicar, vezDe, ancorado, sussurro, segura, ajeita, depois, comecou, passa, viaPortal, noDado, desenhar, _fotos: fotos, _ecos: ecos };
})();
