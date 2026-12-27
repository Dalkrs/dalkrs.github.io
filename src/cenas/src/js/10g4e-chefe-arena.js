/* ---------------------------------------------------------------
   10g4e. CHEFE — a arena viva (lotes 415 a 418)
   Os objetos da arena (tokens com t.arena { k, de: o chefe }): o mestre põe com um clique no mapa, e o site cuida do
   resto na vez do chefe e na volta da rodada:
     · cristal de escudo: enquanto houver um de pé, o chefe tem escudo (sobrevida que volta na vez dele); quebrou o
       último, o escudo cai (o aviso grande);
     · cristal de cura: na volta da rodada, cada um de pé cura o chefe;
     · cristal de elemento: quebrou, a fraqueza do chefe vira aquele elemento (aparece na barra);
     · totem: enquanto de pé, o chefe tem +1 tier (aparece na barra);
     · casulo: conta as rodadas; se ninguém quebrar, eclode a cria;
     · acorrentado (o add): enquanto houver um vivo, o chefe não toma dano (aparece na barra; as correntes no mapa);
     · prisioneiro: a corrente tem Vida; quebrou, ele está livre (e o que isso dá, escrito pelo mestre);
     · parte do chefe (braço, cabeça, cauda): cada uma com a Vida e o golpe dela; caiu, o golpe some;
     · alavanca ou runa: o mestre aciona quando alguém usa (o efeito escrito, e o dano no chefe, se tiver);
     · arma da arena (balista, canhão, sino): dispara no chefe, com cargas.
   E o tempo: a magia que o chefe prepara (a barra de conjuração; Interromper), a contagem da destruição, a fase de
   intervalo (o chefe intocável) e as falas do chefe (o balão para todos).
   --------------------------------------------------------------- */
const ChefeArena = (() => {
  const OBJ = {
    escudo: { n: 'Cristal de escudo', d: 'Enquanto houver um de pé, o chefe tem escudo (volta na vez dele). Quebrou o último, o escudo cai.', cor: '#6fc8ff', vida: 30, ic: '🛡' },
    cura: { n: 'Cristal de cura', d: 'Na volta de cada rodada, cada cristal de pé cura o chefe.', cor: '#7be08a', vida: 25, ic: '💚' },
    elem: { n: 'Cristal de elemento', d: 'Quebrou: a fraqueza do chefe vira o elemento deste cristal.', cor: '#d08aff', vida: 20, ic: '🔮' },
    totem: { n: 'Totem', d: 'Enquanto estiver de pé, o chefe tem +1 tier de dano.', cor: '#c8963a', vida: 40, ic: '🗿' },
    casulo: { n: 'Casulo', d: 'Conta as rodadas. Se ninguém quebrar antes, eclode uma cria forte.', cor: '#9a7a5a', vida: 30, ic: '🥚' },
    add: { n: 'Acorrentado', d: 'Um lacaio preso ao chefe por uma corrente. Enquanto houver um vivo, o chefe não toma dano.', cor: '#b87c7c', vida: 25, ic: '⛓' },
    preso: { n: 'Prisioneiro', d: 'Alguém preso. A corrente tem Vida: quebrou, ele está livre e ajuda o grupo.', cor: '#d8c890', vida: 20, ic: '🔓' },
    parte: { n: 'Parte do chefe', d: 'Um braço, a cabeça, a cauda: cada parte tem a Vida e o golpe dela. Caiu, o golpe some.', cor: '#a04848', vida: 40, ic: '🦾' },
    alavanca: { n: 'Alavanca ou runa', d: 'Alguém usa no turno dele e você aperta "Acionar": acontece o que você escreveu (e o dano no chefe, se tiver).', cor: '#c8b070', vida: 0, ic: '🕹' },
    arma: { n: 'Arma da arena', d: 'Balista, canhão ou sino: os jogadores carregam e disparam no chefe. Tem cargas.', cor: '#8a8a9a', vida: 0, ic: '🎯' },
  };
  const ORDEM = ['escudo', 'cura', 'elem', 'totem', 'casulo', 'add', 'preso', 'parte', 'alavanca', 'arma'];
  const ELEMS = [['fogo', 'Fogo'], ['gelo', 'Gelo'], ['raio', 'Raio'], ['agua', 'Água'], ['terra', 'Terra'], ['vento', 'Vento'], ['luz', 'Luz'], ['sombra', 'Sombra']];
  let mira = null;
  const objsDe = (sc, chefe) => sc.tokens.filter(t => t.arena && t.arena.de === chefe.id);
  const vivo = t => { const b = barraDaVida(t.bars); return !b || !b.on || b.v > 0; };
  const temVida = t => { const b = barraDaVida(t.bars); return !!(b && b.on && b.m > 0); };
  const centroTk = (t, sc) => [t.x + (t.size || 1) * sc.cell / 2, t.y + (t.size || 1) * sc.cell / 2];
  const aviso = (t, k, tt, s) => ({ av: { n: Date.now(), k, t: tt, s: s || '' } });
  const comChefe = (id, p) => { const b = Store.get('tokens', id); if (b && b.chefe) Store.upd('tokens', id, { chefe: Object.assign({}, b.chefe, p) }); };

  /* ---------------- pôr no mapa ---------------- */
  function por(chefe, k, extra) { mira = { de: chefe.id, k, extra: extra || {} }; UI.toast(`${OBJ[k].n}: clique no mapa onde ele fica. (Botão direito cancela.)`, { key: 'chefe-mira', long: true }); }
  const mirando = () => !!mira;
  const cancelar = () => { mira = null; };
  function clique(p) { if (!mira) return false; const m = mira; mira = null; return porEm(Store.scene().tokens.find(x => x.id === m.de), m.k, p, m.extra); }
  function porEm(chefe, k, p, ex) {
    const sc = Store.scene(), O = OBJ[k]; ex = ex || {}; if (!chefe) return true;
    const c = sc.cell, size = k === 'parte' ? 1 : 1, [x, y] = snapTok(sc, p.x - c / 2, p.y - c / 2, size, false);
    const nome = ex.nome || O.n + (k === 'elem' ? ' (' + ((ELEMS.find(e => e[0] === (ex.el || 'fogo')) || [])[1] || '') + ')' : '');
    const tk = newToken(sc, x, y, { name: String(nome).slice(0, 40), color: O.cor, size, owner: null, lado: k === 'preso' ? 'Neutro' : 'Inimigo', barVis: 'bar' });
    const vida = ex.vida != null ? ex.vida : O.vida;
    tk.bars = barDefaults().map((b, j) => (j === 0 && vida > 0 ? Object.assign({}, b, { v: vida, m: vida, on: true }) : Object.assign({}, b, { on: false })));
    tk.arena = { k, de: chefe.id };
    if (k === 'elem') tk.arena.el = ex.el || 'fogo';
    if (k === 'casulo') { tk.arena.n = ex.n || 3; tk.arena.cria = ex.cria || 'Cria'; }
    if (k === 'cura') tk.arena.n = ex.n || 10;
    if (k === 'arma') { tk.arena.n = ex.n || 3; tk.arena.dn = ex.dn || 3; }
    if (k === 'alavanca' || k === 'preso' || k === 'parte') { if (ex.txt) tk.arena.txt = ex.txt; if (ex.dn) tk.arena.dn = ex.dn; }
    if (k === 'alavanca' || k === 'arma') { tk.notes = O.d; }
    Store.tx('Pôr ' + O.n.toLowerCase(), () => {
      Store.add('tokens', tk);
      if (k === 'escudo') { const b = Store.get('tokens', chefe.id); const esc = (b.chefe && b.chefe.esc) || Math.max(10, Math.round(((barraDaVida(b.bars) || {}).m || 100) * 0.15)); Store.upd('tokens', b.id, Object.assign({ chefe: Object.assign({}, b.chefe, { esc }) }, darEscudo(b, esc))); }
    });
    Render.request();
    return true;
  }
  // o escudo: a sobrevida do chefe sobe até o valor do escudo
  function darEscudo(b, esc) { const v = barraDaVida(b.bars); if (!v) return {}; return barX(v) >= esc ? {} : { bars: b.bars.map(x => (x === v ? barWith(x, { x: esc }) : x)) }; }

  /* ---------------- a vez do chefe e a volta da rodada (no mestre) ---------------- */
  function vigiar() {
    if (!isGM()) return;
    const sc = Store.scene(); if (!sc) return;
    const tn = sc.turn, chefes = sc.tokens.filter(t => t.chefe && !t.prop);
    for (const b of chefes) {
      const c = b.chefe, objs = objsDe(sc, b), muda = {}, avs = [];
      // as mortes: o que acontece quando um objeto cai (uma vez)
      for (const o of objs) {
        if (!temVida(o) || vivo(o) || o.arena.morto) continue;
        Store.upd('tokens', o.id, { arena: Object.assign({}, o.arena, { morto: 1 }) });
        const k = o.arena.k;
        if (k === 'escudo' && !objs.some(x => x !== o && x.arena.k === 'escudo' && vivo(x) && !x.arena.morto)) { avs.push(['escudo', 'O ESCUDO CAIU', tokName(b) + ' está exposto!']); Object.assign(muda, { esc: undefined }); const v = barraDaVida(b.bars); if (v && barX(v) > 0) Store.upd('tokens', b.id, { bars: b.bars.map(x => (x === v ? barWith(x, { x: 0 }) : x)) }); }
        if (k === 'elem') { const el = (ELEMS.find(e => e[0] === o.arena.el) || [o.arena.el, o.arena.el])[1]; muda.fraq = el; avs.push(['fraq', 'FRAQUEZA: ' + String(el).toUpperCase(), 'O cristal quebrou. ' + tokName(b) + ' agora sofre mais com ' + String(el).toLowerCase() + '.']); }
        if (k === 'totem') avs.push(['totem', 'O TOTEM CAIU', tokName(b) + ' perdeu a força do totem.']);
        if (k === 'add' && !objs.some(x => x !== o && x.arena.k === 'add' && vivo(x) && !x.arena.morto)) avs.push(['livre', 'AS CORRENTES SE PARTIRAM', tokName(b) + ' já pode ser ferido!']);
        if (k === 'preso') avs.push(['livre', 'PRISIONEIRO LIVRE', o.arena.txt || tokName(o) + ' está livre e ajuda o grupo!']);
        if (k === 'parte') avs.push(['parte', String(tokName(o)).toUpperCase() + ' CAIU', o.arena.txt ? 'Sem o golpe: ' + o.arena.txt : '']);
        if (k === 'casulo') UI.toast(`${tokName(o)} foi quebrado antes de eclodir.`, { key: 'chefe-obj' });
      }
      // a vez do chefe: o escudo volta, a magia que ele prepara avança
      const cur = tn && tn.on ? tn.list.find(e => e.id === tn.cur) : null, chave = tn && tn.on ? (tn.cid || '') + ':' + (tn.round || 1) + ':' + tn.cur : '';
      if (cur && cur.token === b.id && c.pr !== chave) {
        muda.pr = chave;
        const escudos = objs.filter(o => o.arena.k === 'escudo' && vivo(o) && !o.arena.morto);
        if (escudos.length && c.esc) { const p = darEscudo(Store.get('tokens', b.id), c.esc); if (p.bars) Store.upd('tokens', b.id, p); }
        if (c.cj) {
          if (c.cj.v - 1 <= 0) { muda.cj = undefined; ChefeFx.magia(b.id, c.cj.fxi); avs.push(['magia', c.cj.n.toUpperCase(), c.cj.ef || 'A magia saiu!']); UI.toast(`${c.cj.n} saiu: ${c.cj.ef || 'aplique o efeito.'}`, { long: true, key: 'chefe-cj' }); }
          else muda.cj = Object.assign({}, c.cj, { v: c.cj.v - 1 });
        }
      }
      // a volta da rodada: a cura dos cristais, o casulo, a contagem da destruição
      const chaveR = tn && tn.on ? (tn.cid || '') + ':' + (tn.round || 1) : '';
      if (tn && tn.on && (tn.round || 1) > 1 && c.prR !== chaveR) {
        muda.prR = chaveR;
        const curas = objs.filter(o => o.arena.k === 'cura' && vivo(o) && !o.arena.morto), tot = curas.reduce((a, o) => a + (o.arena.n || 10), 0);
        if (tot > 0) { const b2 = Store.get('tokens', b.id), v = barraDaVida(b2.bars); if (v) { Store.upd('tokens', b.id, { bars: b2.bars.map(x => (x === v ? barWith(x, { v: Math.min(v.m, v.v + tot) }) : x)) }); UI.toast(`Os cristais de cura deram +${tot} de Vida a ${tokName(b)}.`, { key: 'chefe-cura' }); } }
        for (const o of objs.filter(o => o.arena.k === 'casulo' && vivo(o) && !o.arena.morto)) {
          const n = (o.arena.n || 3) - 1;
          if (n > 0) { Store.upd('tokens', o.id, { arena: Object.assign({}, o.arena, { n }), name: String(o.name).replace(/ \(\d+\)$/, '') + ' (' + n + ')' }); continue; }
          const cria = newToken(sc, o.x, o.y, { name: o.arena.cria || 'Cria', color: '#8a3a5a', size: Math.max(1, o.size || 1), owner: null, lado: 'Inimigo', barVis: 'bar' });
          cria.bars = barDefaults().map((bb, j) => (j === 0 ? Object.assign({}, bb, { v: 40, m: 40, on: true }) : Object.assign({}, bb, { on: false })));
          Store.del('tokens', o.id); Store.add('tokens', cria);
          avs.push(['casulo', 'O CASULO ECLODIU', (o.arena.cria || 'A cria') + ' saiu!']);
        }
        if (c.cd && !c.cd.on && (tn.round || 1) >= c.cd.r) { muda.cd = Object.assign({}, c.cd, { on: 1 }); ChefeFx.final(b.id); avs.push(['final', 'GOLPE FINAL', c.cd.txt || tokName(b) + ' solta o golpe final!']); }
      }
      if (avs.length) { const a = avs[avs.length - 1]; Object.assign(muda, aviso(b, a[0], a[1], a[2])); }
      if (Object.keys(muda).length) comChefe(b.id, muda);
    }
  }
  let pend = 0;
  const logo = () => { if (pend) return; pend = setTimeout(() => { pend = 0; try { if (isGM()) Store.tx('A arena do chefe', vigiar); } catch (e) { console.warn('arena do chefe', e); } }, 90); };
  Store.on('commit', e => { if (e && e.label === 'A arena do chefe') return; logo(); });

  /* ---------------- o tempo: a magia, a contagem, o intervalo, as falas ---------------- */
  function conjurar(b, m) {
    Store.tx('O chefe prepara: ' + m.n, () => comChefe(b.id, Object.assign({ cj: { n: m.n, v: m.av, max: m.av, ef: m.ef || m.txt || '', fxi: m.fxi || '' } }, aviso(b, 'magia', m.n.toUpperCase(), 'O chefe começou a preparar. Interrompam!'))));
    UI.toast(`${m.n}: a barra de conjuração apareceu para todos. Sai em ${m.av} ${m.av === 1 ? 'vez' : 'vezes'} do chefe. Se alguém cortar, aperte "Interromper".`, { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-cj' });
  }
  function interromper(b) { if (!b.chefe.cj) return; Store.tx('Magia interrompida', () => comChefe(b.id, Object.assign({ cj: undefined }, aviso(b, 'corte', 'INTERROMPIDO', b.chefe.cj.n + ' foi cortada!')))); }
  function intervalo(b) {
    const on = !b.chefe.itv;
    Store.tx(on ? 'Intervalo do chefe' : 'Fim do intervalo', () => comChefe(b.id, Object.assign({ itv: on ? 1 : undefined }, aviso(b, on ? 'intervalo' : 'volta', on ? 'O CHEFE SOBE' : 'O CHEFE VOLTOU', on ? tokName(b) + ' está fora de alcance. Cuidem da arena!' : tokName(b) + ' desceu para a luta.'))));
  }
  function falar(b, k) {
    const txt = (b.chefe.falas || {})[k]; if (!txt) return;
    Store.tx('Fala do chefe', () => comChefe(b.id, aviso(b, 'fala', tokName(b), txt)));
  }
  function atirar(arma) {
    const sc = Store.scene(), b = sc.tokens.find(t => t.id === arma.arena.de); if (!b) return;
    const cargas = arma.arena.n || 0; if (cargas <= 0) { UI.toast(`${tokName(arma)} está sem carga.`, { key: 'chefe-obj' }); return; }
    const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
    let n = '';
    // (lote 509) o projétil sai na tela de todos; o alvo é o chefe, ou quem o mestre clicar
    const proj = { nome: tokName(arma), an: /balista|besta|arco|lan[cç]a|arp/i.test(tokName(arma)) ? 'flecha' : 'bala', el: '' };
    const vai = (d, alvo) => {
      const de = Store.get('tokens', arma.id), al = Store.get('tokens', alvo.id), carga = de && de.arena ? de.arena.n || 0 : 0; if (!al || carga <= 0) return; Ataque.soEfeito(de, proj, al);
      Store.tx('Arma da arena', () => {
        Store.upd('tokens', arma.id, { arena: Object.assign({}, de.arena, { n: carga - 1 }) });
        const v = barraDaVida(al.bars); if (d > 0 && v) Store.upd('tokens', al.id, { bars: al.bars.map(x => (x === v ? barWith(x, barAfter(x, -d)) : x)) });
        comChefe(b.id, aviso(b, 'arma', String(tokName(arma)).toUpperCase(), d > 0 ? `${d} de dano em ${tokName(al)}!` : 'Disparou!'));
      });
    };
    UI.modal({ title: `${tokName(arma)} → ${tokName(b)}`, body: h('div', { class: 'ha-box' }, h('p', { class: 'ha-txt', text: `Quanto de dano? (Dano tier ${ROM[arma.arena.dn || 3]}). Sobram ${cargas - 1} ${cargas - 1 === 1 ? 'carga' : 'cargas'} depois deste tiro.` }),
      h('input', { class: 'in num', id: 'arma-n', type: 'number', min: 0, max: 9999, placeholder: 'Dano tier ' + ROM[arma.arena.dn || 3], oninput: e => { n = e.target.value; } })),
      actions: [{ label: 'Cancelar' }, { label: 'Só o efeito…', run: () => Ataque.mirar(arma, proj, null) }, { label: 'Outro alvo…', run: () => { const d = Math.round(Number(n) || 0); Ataque.mirar(arma, proj, al => vai(d, al)); } }, { label: 'Disparar no chefe', kind: 'primary', run: () => vai(Math.round(Number(n) || 0), b) }] });
  }
  function acionarAlavanca(o) {
    const sc = Store.scene(), b = sc.tokens.find(t => t.id === o.arena.de); if (!b) return;
    Store.tx('Alavanca acionada', () => {
      comChefe(b.id, aviso(b, 'alavanca', String(tokName(o)).toUpperCase(), o.arena.txt || 'A armadilha da arena disparou!'));
      if (o.arena.dn > 0 && COND_BY_ID.vulneravel) { const b2 = Store.get('tokens', b.id); if (!b2.conds.includes('vulneravel')) Store.upd('tokens', b.id, { conds: b2.conds.concat('vulneravel'), cinfo: Object.assign({}, b2.cinfo, { vulneravel: { d: 1, d0: 1 } }) }); }
    });
    UI.toast(`${tokName(o)}: ${o.arena.txt || 'acionada.'}` + (o.arena.dn > 0 ? ` (Dano tier ${['', 'I', 'II', 'III', 'IV', 'V'][o.arena.dn]} no chefe: use "Ataque com defesa")` : ''), { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-obj' });
  }

  /* ---------------- a barra grande: o que a arena dá ao chefe ---------------- */
  function extras(b, sc) {
    const objs = objsDe(sc, b).filter(o => vivo(o) && !o.arena.morto), c = b.chefe, out = [];
    const n = k => objs.filter(o => o.arena.k === k).length;
    if (n('escudo')) out.push(['cb-x esc', 'Escudo · ' + n('escudo') + (n('escudo') === 1 ? ' cristal' : ' cristais')]);
    if (n('cura')) out.push(['cb-x cura', 'Cura · ' + n('cura')]);
    if (n('totem')) out.push(['cb-x totem', 'Totem +' + n('totem') + ' tier']);
    if (n('add')) out.push(['cb-x add', 'Intocável (' + n('add') + ')']);
    if (c.itv) out.push(['cb-x itv', 'Fora de alcance']);
    if (c.fraq) out.push(['cb-x fraq', 'Fraco a ' + c.fraq]);
    if (c.cd && !c.cd.on && sc.turn && sc.turn.on) { const f = c.cd.r - (sc.turn.round || 1); out.push(['cb-x cd', 'Golpe final em ' + Math.max(0, f) + (f === 1 ? ' rodada' : ' rodadas')]); }
    const partes = objsDe(sc, b).filter(o => o.arena.k === 'parte');
    const nodes = out.map(([cl, tx]) => h('span', { class: cl, text: tx }));
    const linha = nodes.length || partes.length ? h('div', { class: 'cb-extras' }, ...nodes, ...partes.map(p => { const v = barraDaVida(p.bars), pc = v && v.m > 0 ? clamp(v.v / v.m, 0, 1) : 0; return h('span', { class: 'cb-parte' + (pc <= 0 ? ' caiu' : '') }, h('span', { text: tokName(p) }), h('i', { style: { '--p': Math.round(pc * 100) + '%' } })); })) : null;
    const cj = c.cj ? h('div', { class: 'cb-cj', role: 'meter', 'aria-label': 'O chefe prepara ' + c.cj.n }, h('span', { text: c.cj.n + ' — sai em ' + c.cj.v + (c.cj.v === 1 ? ' vez' : ' vezes') }), h('i', { style: { '--p': Math.round((1 - (c.cj.v - 1) / c.cj.max) * 100) + '%' } })) : null;
    return [linha, cj].filter(Boolean);
  }
  function chave(b, sc) { const objs = objsDe(sc, b); return [objs.map(o => o.arena.k + (vivo(o) ? 1 : 0) + ((barraDaVida(o.bars) || {}).v || 0)).join(','), JSON.stringify(b.chefe.cj || ''), b.chefe.itv, b.chefe.fraq, JSON.stringify(b.chefe.cd || ''), sc.turn && sc.turn.round].join('|'); }

  /* ---------------- (lote 420) os objetos em pixel art ----------------
     Cada objeto ganha o desenho dele por cima do token (12x12 pontos de arte): os cristais (azul, verde e roxo), o totem
     de olhos acesos, o casulo com as teias, a alavanca e a balista. O acorrentado, o prisioneiro e a parte do chefe são
     criaturas: ganham só o selo pequeno (o elo, o cadeado, a garra) no canto. */
  const CRISTAL = ['.....AB.....', '....AABC....', '...AABBCC...', '..AABBBCCD..', '..ABBBBCCD..', '.AABBBBCCDD.', '.ABBBBBCCDD.', '..ABBBBCCD..', '..AABBBCCD..', '...ABBBCD...', '....ABCD....', '..EEEEEEEE..'];
  const SPR = {
    escudo: { r: CRISTAL, p: { A: '#e4f8ff', B: '#7fd0ff', C: '#3a8ad0', D: '#1d4a80', E: '#3a3836' } },
    cura: { r: CRISTAL, p: { A: '#e8ffe8', B: '#7be08a', C: '#3aa050', D: '#1d5a2a', E: '#3a3836' } },
    elem: { r: CRISTAL, p: { A: '#f6e8ff', B: '#d08aff', C: '#9a4ad8', D: '#4a1d80', E: '#3a3836' } },
    totem: { r: ['....HHHH....', '...HJJJJH...', '...HJKJKH...', '...HJJJJH...', '...HJLLJH...', '....HHHH....', '...HMMMMH...', '...HMNNMH...', '...HMMMMH...', '...HMNNMH...', '..HHMMMMHH..', '..HHHHHHHH..'],
      p: { H: '#3a2414', J: '#b0783a', K: '#ffd23a', L: '#5a2a14', M: '#8a5a2a', N: '#c8963a' } },
    casulo: { r: ['....OOOO....', '...OPPPPO...', '..OPQPPQPO..', '..OPPQQPPO..', '.OPQPPPPQPO.', '.OPPQPPQPPO.', '.OPPPQQPPPO.', '.OPQPPPPQPO.', '..OPPQQPPO..', '..OPQPPQPO..', '...OPPPPO...', '....OOOO....'],
      p: { O: '#4a3a2a', P: '#d8c8a0', Q: '#a89070' } },
    alavanca: { r: ['.........RR.', '........RRR.', '.......SS...', '......SS....', '.....SS.....', '....SS......', '...SS.......', '..TTTTTTTT..', '..TUUUUUUT..', '..TUVVVVUT..', '..TUUUUUUT..', '..TTTTTTTT..'],
      p: { R: '#d04030', S: '#9a9aaa', T: '#2a2a30', U: '#6a6a74', V: '#4a4a54' } },
    arma: { r: ['..W......W..', '..WW....WW..', '...WW..WW...', '....WWWW....', '.XXXXXXXXXX.', '....YYYY....', '....YZZY....', '....YZZY....', '...YYZZYY...', '..YY.ZZ.YY..', '.YY..ZZ..YY.', '.....ZZ.....'],
      p: { W: '#e0d0a0', X: '#8a5a2a', Y: '#5a3a1a', Z: '#c8a060' } },
  };
  const SELO = {
    add: { r: ['.jj.jj.', 'j..j..j', 'j..j..j', '.jj.jj.'], p: { j: '#d8d8e0' } },
    preso: { r: ['..ggg..', '.g...g.', '.g...g.', 'hhhhhhh', 'hiiiiih', 'hii.iih', 'hhhhhhh'], p: { g: '#c8c8d0', h: '#5a4a1a', i: '#d8b040' } },
    parte: { r: ['.k.k.k.', '.k.k.k.', '.k.k.k.', '.kkkkk.', '..kkk..'], p: { k: '#f0e0d0' } },
  };
  function sprite(c, spr, x, y, pt, alpha) {
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha;
    const rows = spr.r, w = rows[0].length, hgt = rows.length, x0 = Math.round(x - w * pt / 2), y0 = Math.round(y - hgt * pt / 2);
    c.fillStyle = 'rgba(10,8,12,0.85)';      // o contorno escuro, um ponto em volta
    for (let j = 0; j < hgt; j++) for (let i = 0; i < w; i++) if (rows[j][i] !== '.') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r2 = rows[j + b], ch = r2 && r2[i + a]; if (!ch || ch === '.') c.fillRect(x0 + (i + a) * pt, y0 + (j + b) * pt, pt, pt); }
    for (let j = 0; j < hgt; j++) for (let i = 0; i < w; i++) { const ch = rows[j][i]; if (ch === '.') continue; c.fillStyle = spr.p[ch] || '#f0f'; c.fillRect(x0 + i * pt, y0 + j * pt, pt + 0.5, pt + 0.5); }
    c.restore();
  }

  /* ---------------- o desenho: as correntes e os ícones dos objetos ---------------- */
  function desenhar(c, sc) {
    const gm = isGM(), T = performance.now() / 1000;
    if (gm && typeof ChefeMec !== 'undefined') ChefeMec.previa(c, sc);      // (lote 420) a mira do golpe, girando em volta do chefe
    for (const o of sc.tokens) {
      if (!o.arena || (o.hidden && !gm)) continue;
      const b = sc.tokens.find(t => t.id === o.arena.de); if (!b) continue;
      const [ox, oy] = centroTk(o, sc), [bx, by] = centroTk(b, sc), k = o.arena.k, s = (o.size || 1) * sc.cell;
      if ((k === 'add' || k === 'parte') && vivo(o) && !o.arena.morto) {
        // a corrente (ou o tendão) até o chefe: elos que balançam
        const d = Math.hypot(bx - ox, by - oy), n = Math.max(3, Math.floor(d / (sc.cell * 0.35)));
        c.save(); c.globalAlpha = 0.85; c.strokeStyle = k === 'add' ? '#c8c8d0' : '#a04848'; c.lineWidth = Math.max(1.5, sc.cell * (k === 'add' ? 0.05 : 0.12));
        c.beginPath(); for (let i = 0; i <= n; i++) { const f = i / n, sag = Math.sin(f * Math.PI) * sc.cell * 0.4 * (1 + 0.1 * Math.sin(T * 2)); const x = ox + (bx - ox) * f, y = oy + (by - oy) * f + sag; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
        if (k === 'add') { c.fillStyle = '#e8e8f0'; for (let i = 1; i < n; i += 2) { const f = i / n, x = ox + (bx - ox) * f, y = oy + (by - oy) * f + Math.sin(f * Math.PI) * sc.cell * 0.4; c.fillRect(x - 2, y - 2, 4, 4); } }
        c.restore();
      }
      // (lote 420) o desenho em pixel art: por cima do token (os objetos) ou o selo no canto (as criaturas)
      const O = OBJ[k]; if (!O) continue;
      const morto = temVida(o) && !vivo(o), al = morto ? 0.35 : 1;
      if (SPR[k]) {
        const pt = s * 0.9 / 12, bob = (k === 'escudo' || k === 'cura' || k === 'elem') ? Math.sin(T * 2 + ox) * s * 0.03 : 0;
        if (!morto && (k === 'escudo' || k === 'cura' || k === 'elem')) { const pul = 0.5 + 0.5 * Math.sin(T * 2 + ox); c.save(); c.globalAlpha = 0.25 + 0.2 * pul; c.fillStyle = O.cor; c.beginPath(); c.ellipse(ox, oy + s * 0.32, s * 0.42, s * 0.14, 0, 0, TAU); c.fill(); c.restore(); }
        if (!morto && k === 'casulo' && (o.arena.n || 3) <= 1) { c.save(); c.globalAlpha = 0.3 + 0.25 * Math.sin(T * 8); c.fillStyle = '#ff6a3a'; c.beginPath(); c.arc(ox, oy, s * 0.5, 0, TAU); c.fill(); c.restore(); }
        sprite(c, SPR[k], ox, oy - bob, pt, al);
      } else if (SELO[k]) {
        const pt = Math.max(1.5, s * 0.07); c.save(); c.fillStyle = 'rgba(20,14,16,0.8)'; c.beginPath(); c.arc(ox + s * 0.36, oy - s * 0.36, pt * 5, 0, TAU); c.fill(); c.restore();
        sprite(c, SELO[k], ox + s * 0.36, oy - s * 0.36, pt, al);
      }
      // os números: a contagem do casulo e as cargas da arma (num selinho)
      const num = k === 'casulo' && o.arena.n ? String(o.arena.n) : k === 'arma' ? String(o.arena.n || 0) : null;
      if (num) { const bx = ox + s * 0.4, by = oy - s * 0.42, bw = s * 0.26; c.save(); c.fillStyle = '#1a1214'; c.fillRect(bx - bw / 2, by - bw / 2, bw, bw); c.fillStyle = k === 'casulo' ? '#ff9a3a' : '#ffd23a'; c.font = `bold ${Math.round(bw * 0.8)}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, bx, by + 1); c.restore(); }
    }
    // o chefe no intervalo: fica clarinho (fora de alcance)
    for (const b of sc.tokens) if (b.chefe && b.chefe.itv && (!b.hidden || gm)) { const [bx, by] = centroTk(b, sc), s = (b.size || 1) * sc.cell; c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(T * 1.5); c.strokeStyle = '#bfe0ff'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(bx, by, s * 0.7, 0, TAU); c.stroke(); c.restore(); }
  }

  /* ---------------- o painel do chefe e o editor ---------------- */
  function painel(b, K) {
    const sc = Store.scene(), objs = objsDe(sc, b), c = b.chefe;
    const usaveis = objs.filter(o => (o.arena.k === 'alavanca' || o.arena.k === 'arma') && !o.arena.morto);
    return h('div', { class: 'cm-btns' },
      h('b', { text: 'Tempo e arena' }),
      h('div', { class: 'row' },
        c.cj ? K.btn('Interromper ' + c.cj.n, () => interromper(b), { kind: 'small primary', id: 'ca-corta' }) : null,
        K.btn(c.itv ? 'Descer o chefe' : 'Intervalo (o chefe sobe)', () => intervalo(b), { kind: 'small', id: 'ca-itv', title: 'O chefe fica fora de alcance enquanto os jogadores cuidam da arena' })),
      Object.keys(c.falas || {}).length ? h('div', { class: 'row cm-falas' }, ...Object.keys(c.falas).map(k => K.btn('💬 ' + ({ ent: 'Entrada', fase: 'Fase', meio: 'Meia Vida', furia: 'Fúria', morte: 'Derrota', golpe: 'Golpe' }[k] || k), () => falar(b, k), { kind: 'small', id: 'ca-fala-' + k, title: c.falas[k] }))) : null,
      (c.ditos || []).filter(k => OBJ[k] && !objs.some(o => o.arena.k === k)).length ? h('div', { class: 'cm-ditos' }, h('span', { class: 'note', text: 'Esta arena pede:' }), ...(c.ditos || []).filter(k => OBJ[k] && !objs.some(o => o.arena.k === k)).map(k => K.btn(OBJ[k].ic + ' Pôr ' + OBJ[k].n.toLowerCase(), () => por(b, k), { kind: 'small primary', id: 'ca-dito-' + k }))) : null,
      usaveis.length ? h('div', { class: 'row' }, ...usaveis.map(o => K.btn((o.arena.k === 'arma' ? '🎯 Disparar ' : '🕹 Acionar ') + tokName(o) + (o.arena.k === 'arma' ? ' (×' + (o.arena.n || 0) + ')' : ''), () => (o.arena.k === 'arma' ? atirar(o) : acionarAlavanca(o)), { kind: 'small', id: 'ca-u-' + o.id }))) : null,
      h('div', { class: 'cm-grade' }, ...ORDEM.map(k => h('button', { type: 'button', class: 'btn small cm-b', id: 'ca-por-' + k, title: OBJ[k].d, onclick: () => por(b, k) }, h('span', { class: 'cm-ic', text: OBJ[k].ic }), h('span', { text: OBJ[k].n })))));
  }
  // o passo "Arena" do editor: os objetos (o que cada um faz e os números de quando põe)
  function passoArena(b, K, pintar) {
    const st = mira;      // (nada a guardar aqui)
    const cfg = passoArena.cfg = passoArena.cfg || { el: 'fogo', casulo: 3, cria: 'Cria', cura: 10, arma: 3, armaDn: 3, txt: '' };
    return [
      h('p', { class: 'cm-ajuda', text: 'Os objetos da arena entram no mapa com um clique. Escolha um, clique em "Pôr no mapa" e depois no lugar. O site cuida do resto: o escudo volta na vez do chefe, a cura entra na volta da rodada, o casulo conta, as correntes aparecem.' }),
      h('div', { class: 'cm-cat' }, ...ORDEM.map(k => h('div', { class: 'cm-card ca-card' },
        h('span', { class: 'cm-ic', text: OBJ[k].ic }), h('b', { text: OBJ[k].n }), h('small', { text: OBJ[k].d }),
        k === 'elem' ? K.seg('ca-el', cfg.el, ELEMS.slice(0, 4), x => { cfg.el = x; pintar(); }) : null,
        k === 'casulo' ? K.stepper('ca-cas', cfg.casulo, 1, 9, x => { cfg.casulo = x; }, 'Rodadas para eclodir') : null,
        k === 'cura' ? K.stepper('ca-cura', cfg.cura, 1, 999, x => { cfg.cura = x; }, 'Cura por rodada') : null,
        k === 'arma' ? K.stepper('ca-arma', cfg.arma, 1, 20, x => { cfg.arma = x; }, 'Cargas') : null,
        h('button', { type: 'button', class: 'btn small', id: 'ca-ed-' + k, text: 'Pôr no mapa', onclick: () => { UI.closeModal && UI.closeModal(); por(Store.get('tokens', b.id) || b, k, { el: cfg.el, n: k === 'casulo' ? cfg.casulo : k === 'cura' ? cfg.cura : k === 'arma' ? cfg.arma : undefined, cria: cfg.cria }); } })))),
      h('p', { class: 'note', text: 'Depois de pôr, selecione o objeto para mudar o nome, a Vida e, nas alavancas e partes, escrever o que acontecem (nas Anotações).' }),
    ];
  }
  function passoTempo(b, K, mudaC) {
    const c = b.chefe, f = c.falas || {};
    const fala = (k, rot, ph) => K.field(rot, h('input', { class: 'in', id: 'ct-f-' + k, maxlength: 200, value: f[k] || '', placeholder: ph, onchange: e => mudaC({ falas: Object.assign({}, (Store.get('tokens', b.id).chefe || {}).falas, { [k]: e.target.value.trim() || undefined }) }, 'Fala do chefe') }), 'stack');
    return [
      h('p', { class: 'cm-ajuda', text: 'A contagem da destruição: se o chefe não cair até a rodada marcada, vem o golpe final (todos veem quanto falta na barra). As falas aparecem num balão para todos: na hora certa, você aperta o botão da fala na seção Chefe.' }),
      K.field('Golpe final na rodada (0 = sem)', K.stepper('ct-cd', (c.cd && c.cd.r) || 0, 0, 40, x => mudaC({ cd: x > 0 ? Object.assign({}, c.cd, { r: x }) : undefined }, 'Contagem da destruição'), 'Rodada')),
      c.cd ? K.field('O que é o golpe final', h('input', { class: 'in', id: 'ct-cdtxt', maxlength: 160, value: c.cd.txt || '', placeholder: 'ex.: a sala inteira desaba (Dano tier V em todos)', onchange: e => mudaC({ cd: Object.assign({}, Store.get('tokens', b.id).chefe.cd, { txt: e.target.value.trim() }) }, 'Contagem da destruição') }), 'stack') : null,
      h('b', { text: 'Falas do chefe' }),
      fala('ent', 'Na entrada', 'ex.: Vocês vieram morrer aqui?'),
      fala('fase', 'Na troca de fase', 'ex.: Agora vocês vão ver meu poder!'),
      fala('meio', 'Com meia Vida', 'ex.: Impossível…'),
      fala('furia', 'Na fúria', 'ex.: CHEGA!'),
      fala('golpe', 'Num golpe forte', 'ex.: Ajoelhem-se!'),
      fala('morte', 'Na derrota', 'ex.: Isto… não acabou…'),
    ];
  }
  // a arena gerada já vem com as mecânicas que combinam (o chefe da arena nasce montado)
  const PRESETS = {
    coliseu: { mec: ['cone', 'juntar', 'pilar'], obj: [] }, trono: { mec: ['linha', 'olhar', 'conjura'], obj: ['totem'] },
    mausoleu: { mec: ['espalhar', 'bomba', 'mare'], obj: ['casulo'] }, covil: { mec: ['cone', 'teto', 'rosca'], obj: ['escudo'] },
    altar: { mec: ['torre', 'conjura', 'perto'], obj: ['cura'] }, ponte: { mec: ['vento', 'despenca', 'linha'], obj: [] },
    topo: { mec: ['vento', 'circulo', 'conjura'], obj: [] }, circulo: { mec: ['torre', 'espalhar', 'rosca'], obj: ['totem'] },
    vampiro: { mec: ['olhar', 'batata', 'juntar'], obj: ['add'] }, clareira: { mec: ['espalhar', 'cone', 'perto'], obj: ['casulo'] },
    fosso: { mec: ['mare', 'despenca', 'circulo'], obj: ['escudo'] }, ratos: { mec: ['espalhar', 'bomba', 'perto'], obj: ['casulo'] },
    lago: { mec: ['despenca', 'rosca', 'sequencia'], obj: ['elem'] }, forja: { mec: ['mare', 'linha', 'bomba'], obj: ['escudo'] },
    fantasma: { mec: ['vento', 'olhar', 'corrente'], obj: ['preso'] }, biblioteca: { mec: ['conjura', 'sequencia', 'batata'], obj: ['elem'] },
    pantano: { mec: ['mare', 'espalhar', 'conjura'], obj: ['cura'] }, espelhos: { mec: ['olhar', 'sequencia', 'cone'], obj: ['add'] },
    mina: { mec: ['teto', 'pilar', 'juntar'], obj: ['escudo'] }, ilhas: { mec: ['vento', 'despenca', 'circulo'], obj: ['arma'] },
    suspensa: { mec: ['despenca', 'corrente', 'linha'], obj: ['alavanca'] }, espaco: { mec: ['rosca', 'teto', 'conjura'], obj: ['escudo'] },
  };
  function chefeDaArena(tipo, nome) {
    const pr = PRESETS[tipo] || { mec: ['circulo', 'cone'], obj: [] };
    const mec = typeof ChefeMec !== 'undefined' ? pr.mec.map(k => ChefeMec.limpaMec({ k, id: uid('mc') })).filter(Boolean) : [];
    return Object.assign({ seg: 10, mec }, pr.obj.length ? { ditos: pr.obj.slice() } : null);
  }
  return { OBJ, ORDEM, porEm, por, mirando, cancelar, clique, vigiar, conjurar, interromper, intervalo, falar, atirar, acionarAlavanca, extras, chave, desenhar, painel, passoArena, passoTempo, PRESETS, chefeDaArena };
})();
