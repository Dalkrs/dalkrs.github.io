/* ---------------------------------------------------------------
   10g4d. CHEFE — as mecânicas e o editor (lote 414)
   As mecânicas do chefe, como nos raids: o mestre solta com um clique, todos veem a área vermelha (o aviso) e, na próxima
   vez do chefe (ou depois das vezes marcadas), a área "cai": o site mostra quem foi pego e o mestre confirma.
   Ficam no chefe (t.chefe.mec: [{ id, k, n, dn, r, av, c, ... }]). Tipos deste lote:
     círculo · linha · cone · dentro é seguro (o anel) · longe é seguro · juntar · espalhar · bomba relógio ·
     corrente entre dois · olhar mortal · batata quente.
   O editor ("Montar o chefe"): uma janela em passos, para o Bruno — quem é, golpes, mecânicas, fases, fúria.
   --------------------------------------------------------------- */
const ChefeMec = (() => {
  // o catálogo: n (nome), d (o que faz, curto), alvo ('ponto' | 'dir' | 'tok' | 'dois' | 'chefe' | 'todos'), os números
  const TIPOS = {
    circulo: { n: 'Área redonda', d: 'Um círculo cai onde você clicar. Quem estiver dentro na hora leva o golpe.', alvo: 'ponto', r: 2, ic: '◯' },
    linha: { n: 'Golpe em linha', d: 'Uma faixa reta sai do chefe para o lado que você clicar.', alvo: 'dir', r: 8, w: 2, ic: '━' },
    cone: { n: 'Golpe em cone', d: 'Um leque sai do chefe para o lado que você clicar.', alvo: 'dir', r: 5, ang: 90, ic: '◣' },
    rosca: { n: 'Dentro é seguro', d: 'Um anel em volta do chefe. Colado nele é seguro; o anel machuca.', alvo: 'chefe', r: 6, rin: 2, ic: '🛟' },
    perto: { n: 'Longe é seguro', d: 'Um círculo em volta do chefe. Quem estiver perto dele leva.', alvo: 'chefe', r: 3, ic: '🔴' },
    juntar: { n: 'Juntar', d: 'Marca alguém do grupo. Quem ficar junto dele divide o dano (quanto mais gente, menos cada um leva).', alvo: 'tok', r: 2, ic: '⇲' },
    espalhar: { n: 'Espalhar', d: 'Marca o grupo todo, jogadores e NPCs. Quem ficar perto de outro marcado leva o golpe.', alvo: 'todos', r: 2, ic: '✳' },
    bomba: { n: 'Bomba relógio', d: 'Uma contagem em cima de alguém do grupo. Quando zera, explode em volta dele: afaste-se!', alvo: 'tok', r: 2, av: 2, ic: '💣' },
    corrente: { n: 'Corrente entre dois', d: 'Liga duas pessoas do grupo. Se ficarem mais longe que a corrente, os dois levam.', alvo: 'dois', r: 6, ic: '⛓' },
    olhar: { n: 'Olhar mortal', d: 'O chefe vai abrir o olho. Quem estiver virado para ele fica atordoado. Você marca quem olhou.', alvo: 'todos', r: 0, c: 'atordoado', ic: '👁' },
    // (lote 415-418) a arena e o tempo
    teto: { n: 'Cristais caindo do teto', d: 'Áreas avisadas caem perto do grupo. Onde caem, fica um cristal no chão (serve de cobertura).', alvo: 'todos', r: 1.5, ic: '💎' },
    pilar: { n: 'Pilar que cai', d: 'Um pilar tomba onde você clicar: esmaga quem estiver embaixo e vira uma parede.', alvo: 'ponto', r: 1.5, ic: '🏛' },
    despenca: { n: 'Chão que despenca', d: 'Um pedaço da plataforma racha. Na hora, quem estiver em cima cai, e ali vira buraco.', alvo: 'ponto', r: 2, ic: '🕳' },
    mare: { n: 'Lava ou água que sobe', d: 'Uma poça que cresce 1 quadrado a cada vez do chefe, até alguém resolver (você tira a zona).', alvo: 'ponto', r: 2, ic: '🌊' },
    vento: { n: 'Vento que empurra', d: 'Uma ventania para o lado que você clicar: na hora, todos são empurrados.', alvo: 'dir', r: 3, ic: '🌬' },
    torre: { n: 'Torres para pisar', d: 'Círculos que precisam de alguém dentro. Se uma torre ficar vazia, todos levam.', alvo: 'todos', r: 1, ic: '🗼' },
    conjura: { n: 'Magia para interromper', d: 'O chefe começa uma magia (todos veem a barra). Se ninguém cortar antes de acabar, ela sai.', alvo: 'chefe', r: 0, av: 2, ic: '✨' },
    sequencia: { n: 'Sequência para decorar', d: 'O chefe mostra símbolos por uns segundos. Depois ataca na mesma ordem: você marca quem errou.', alvo: 'todos', r: 0, av: 1, c: 'atordoado', ic: '🔣' },
    batata: { n: 'Batata quente', d: 'Uma maldição em alguém do grupo. Ela passa para quem ele tocar. Quem estiver com ela no fim leva.', alvo: 'tok', r: 0.7, av: 2, ic: '♨' },
    // (lote 441) pega a árvore, o pilar ou a pedra mais perto e arremessa
    arremesso: { n: 'Arremessar algo', d: 'O chefe arranca a árvore, o pilar ou a pedra mais perto e joga. O mapa fica raspado.', alvo: 'ponto', r: 2, av: 1, c: 'caido', ic: '🪵' },
    // (lote 437) o golpe do roteiro com efeito: um clique e ele acerta ali, na hora (não aparece no catálogo)
    golpe: { n: 'Golpe', d: 'O golpe do roteiro, com o efeito dele.', alvo: 'ponto', r: 1.5, ic: '⚔' },
  };
  const ORDEM = ['circulo', 'linha', 'cone', 'rosca', 'perto', 'juntar', 'espalhar', 'bomba', 'corrente', 'olhar', 'batata', 'teto', 'pilar', 'arremesso', 'despenca', 'mare', 'vento', 'torre', 'conjura', 'sequencia'];
  // (lote 473) o catálogo em quatro assuntos
  const GRUPOS_MEC = [['Áreas', ['circulo', 'linha', 'cone', 'rosca', 'perto']], ['O grupo', ['juntar', 'espalhar', 'corrente', 'bomba', 'batata', 'torre', 'olhar', 'sequencia']], ['O chefe', ['conjura', 'arremesso', 'vento']], ['O chão', ['teto', 'pilar', 'despenca', 'mare']]];
  const SIMBOLOS = ['▲', '●', '■', '★', '✚', '◆'];
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
  let mira = null;
  const fim = [];
  const listaDe = t => (t && t.chefe && Array.isArray(t.chefe.mec) ? t.chefe.mec : []);
  /* (lote 515, regra do Dalmo) as mecânicas valem para o grupo inteiro: os jogadores e os NPCs que estão com eles. Ficam de fora os
     inimigos (os lacaios do chefe), o NPC já morto, as peças da arena e as invocações (que as áreas acertam do mesmo jeito). O lado é o do token
     ou o da ficha; o token do mestre sem ficha e sem lado conta como inimigo: para entrar, marque "Aliado" ou "Neutro" nele. */
  const ehJogador = t => !!(t.owner || (typeof PainelBarras !== 'undefined' && PainelBarras.deJogador && PainelBarras.deJogador(t)));
  const jogadores = sc => { const l = sc.tokens.filter(t => !t.prop && !t.hidden && !t.chefe && !t.inv && !t.arena && (ehJogador(t) || (!UI.tokInimigo(t) && !(t.conds || []).includes('morto')))); return l.filter(ehJogador).concat(l.filter(t => !ehJogador(t))); };
  const centroTk = (t, sc) => [t.x + (t.size || 1) * sc.cell / 2, t.y + (t.size || 1) * sc.cell / 2];
  function limpaMec(m) {
    const T = TIPOS[m && m.k]; if (!T) return null;
    const o = { id: String(m.id || uid('mc')).slice(0, 30), k: m.k, n: String(m.n || T.n).slice(0, 40), dn: clamp(Math.round(Number(m.dn) || 2), 0, 5), r: clamp(Number(m.r) || T.r || 2, 0.5, 30), av: clamp(Math.round(Number(m.av) || T.av || 1), 1, 5) };
    if (m.k === 'linha') o.w = clamp(Number(m.w) || T.w, 1, 6);
    if (m.k === 'cone') o.ang = clamp(Number(m.ang) || T.ang, 30, 180);
    if (m.k === 'rosca') o.rin = clamp(Number(m.rin) || T.rin, 0.5, o.r - 0.5);
    const c = typeof m.c === 'string' ? m.c : T.c; if (c && COND_BY_ID[c]) o.c = c;
    if (typeof m.txt === 'string' && m.txt.trim()) o.txt = m.txt.slice(0, 160);
    if (m.fa > 0) o.fa = clamp(Math.round(m.fa), 1, 9);       // só a partir desta fase (1 = desde o começo)
    if (m.k === 'teto' || m.k === 'torre') o.q = clamp(Math.round(Number(m.q) || 3), 1, 8);      // quantos cristais / torres
    if (m.k === 'sequencia') o.q = clamp(Math.round(Number(m.q) || 4), 2, 6);                   // quantos símbolos
    if (m.k === 'arremesso') { o.ob = /^(arvore|pilar|pedra)$/.test(m.ob || '') ? m.ob : 'q'; o.md = m.md === 'r' ? 'r' : 'v'; }
    if (m.k === 'mare') o.fx = m.fx === 'agua' ? 'agua' : 'lava';
    if (m.fxi === 'nada' || EfeitosMestre.de(m.fxi)) o.fxi = m.fxi; if (/^#[0-9a-f]{6}$/i.test(m.cor || '')) o.cor = m.cor; if (/^(nada|marca|tudo)$/.test(m.ds || '')) o.ds = m.ds;                            // (lote 437; lote 509: a cor e o quanto destrói) o efeito no mapa ('': o automático)
    if (m.k === 'conjura') o.ef = String(m.ef || '').slice(0, 160);                            // o que acontece se sair
    return ChefeMais.limpa(m, o);
  }
  const vezDo = (sc, t) => (sc.turn && Array.isArray(sc.turn.list) ? sc.turn.list.find(e => e.token === t.id) : null);

  /* ---------------- soltar ---------------- */
  const alvoDe = m => (TIPOS[m.k] ? ChefeMais.alvoDe(m) : '');
  // (lote 509) ja: cai na hora, sem esperar a vez dele
  function soltar(t, m, ja) {
    const T = TIPOS[m.k]; if (!T || !isGM()) return;
    const al = alvoDe(m); if (al === 'chefe' || al === 'todos') return criar(t, m, { ja });
    mira = { de: t.id, m, pts: [], ja };
    const dica = { ponto: 'Clique onde a área vai cair.', dir: 'Mova o mouse: o golpe gira em volta do chefe. Clique para soltar.', tok: 'Clique em quem vai ser marcado (jogador ou NPC).', dois: 'Clique nas duas pessoas da corrente (jogador ou NPC).' }[al];
    if (!m.quieto) UI.toast(`${m.n}: ${dica} (Botão direito cancela.)`, { key: 'chefe-mira', long: true });
    if (App.mouse && App.mouse.inside) mira.p = { x: App.mouse.x, y: App.mouse.y };
  }
  const mirando = () => !!mira;
  const cancelar = () => { mira = null; Render.request(); };
  // (lote 420) a mira segue o mouse: o golpe em linha ou em cone gira em volta do chefe; a área redonda vai junto do mouse
  function mover(p) { if (mira) { mira.p = p; Render.request(); } }
  // a prévia da mira (o desenho tracejado, antes do clique)
  function previa(c, sc) {
    if (!mira || !mira.p) return;
    const t = sc.tokens.find(x => x.id === mira.de); if (!t) return;
    const m = mira.m, T = TIPOS[m.k]; al = alvoDe(m), fo = ChefeMais.formaDe(m); if (!T || (al !== 'dir' && al !== 'ponto')) return;
    const cl = sc.cell, [cx, cy] = centroTk(t, sc), p = mira.p, raio = (t.size || 1) / 2;
    const e = al === 'ponto' ? { k: 'circ', x: p.x, y: p.y, r: m.r, token: null }
      : m.k === 'vento' ? { k: 'line', x: cx, y: cy, r: Math.max(sc.cols, sc.rows), w: 2, dir: Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI, token: null }
      : fo ? Object.assign({ k: fo, x: cx, y: cy, r: m.r + raio, dir: Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI, token: null }, fo === 'line' ? { w: m.w || 1 } : { ang: m.ang || 64 })
      : Object.assign({ k: m.k === 'linha' ? 'line' : 'cone', x: cx, y: cy, r: m.r + raio, dir: Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI, token: null }, m.k === 'linha' ? { w: m.w } : { ang: m.ang });
    const g = FX.geom(e, sc), T0 = performance.now() / 1000;
    c.save();
    c.fillStyle = 'rgba(255,40,40,0.18)'; c.fill(g.path);
    c.setLineDash([cl * 0.25, cl * 0.18]); c.lineDashOffset = -T0 * cl; c.lineWidth = Math.max(2, cl * 0.06); c.strokeStyle = 'rgba(255,90,90,0.95)'; c.stroke(g.path);
    if (al === 'dir') { c.setLineDash([]); c.beginPath(); c.arc(cx, cy, cl * (raio + 0.3), 0, TAU); c.strokeStyle = 'rgba(255,210,80,0.8)'; c.stroke(); }
    c.restore();
  }
  function clique(p) {
    if (!mira) return false;
    const sc = Store.scene(), t = sc.tokens.find(x => x.id === mira.de), m = mira.m, al = alvoDe(m), ja = mira.ja;
    if (!t) { mira = null; return true; }
    if (al === 'ponto' || al === 'dir') { mira = null; criar(t, m, { p, ja }); return true; }
    // um jogador: o do clique (ou o mais perto do clique)
    const js = jogadores(sc); if (!js.length) { mira = null; UI.toast('Não há ninguém do grupo na cena para marcar.', { key: 'chefe-mira' }); return true; }
    let alvo = js.find(k => { const s = (k.size || 1) * sc.cell; return p.x >= k.x && p.x <= k.x + s && p.y >= k.y && p.y <= k.y + s; });
    if (!alvo) alvo = js.slice().sort((a, b) => Math.hypot(...centroTk(a, sc).map((v, i) => v - [p.x, p.y][i])) - Math.hypot(...centroTk(b, sc).map((v, i) => v - [p.x, p.y][i])))[0];
    if (al === 'dois') {
      if (!mira.pts.includes(alvo.id)) mira.pts.push(alvo.id);
      if (mira.pts.length < 2) { UI.toast(`${tokName(alvo)} marcado. Agora o segundo.`, { key: 'chefe-mira' }); return true; }
      const pts = mira.pts; mira = null; criar(t, m, { a: pts[0], b: pts[1], ja }); return true;
    }
    mira = null; criar(t, m, { a: alvo.id, ja }); return true;
  }
  // as áreas vermelhas: o aviso, até a(s) próxima(s) vez(es) do chefe
  function criar(t, m, o) {
    const sc = Store.scene(), c = sc.cell, [cx, cy] = centroTk(t, sc), vez = vezDo(sc, t), g = uid('mg');
    if (m.k === 'golpe') { ChefeFx.golpe(t, m, o.p); return; }
    const base = { fx: 'perigo', w: 1, rw: 2, rh: 2, ang: 60, dir: 0, pow: 0.9, gm: false, seed: Math.floor(Math.random() * 99998) + 1, dur: m.av, dur0: m.av, at: vez ? vez.id : null, apply: null };
    const mec = { id: m.id, k: m.k, n: m.n, dn: m.dn, c: m.c || '', de: t.id, g, r: m.r, fxi: m.fxi || '', cor: m.cor || '', ds: m.ds || '' };
    const efs = [];
    const raioChefe = (t.size || 1) / 2;
    const nova = ChefeMais.criar(t, m, o, sc); if (nova) for (const e of nova) { efs.push(e); }      // (lote 473)
    else if (m.k === 'circulo') efs.push({ k: 'circ', x: o.p.x, y: o.p.y, r: m.r, token: null });
    else if (m.k === 'linha' || m.k === 'cone') { const dir = Math.atan2(o.p.y - cy, o.p.x - cx) * 180 / Math.PI; efs.push(Object.assign({ k: m.k === 'linha' ? 'line' : 'cone', x: cx, y: cy, r: m.r + raioChefe, dir, token: null }, m.k === 'linha' ? { w: m.w } : { ang: m.ang })); }
    else if (m.k === 'rosca') efs.push({ k: 'circ', x: cx, y: cy, r: m.r, token: t.id, furo: clamp((m.rin + raioChefe) / (m.r + raioChefe), 0.05, 0.95) });
    else if (m.k === 'perto') efs.push({ k: 'circ', x: cx, y: cy, r: m.r, token: t.id });
    else if (m.k === 'juntar' || m.k === 'bomba' || m.k === 'batata') efs.push({ k: 'circ', x: 0, y: 0, r: m.r, token: o.a });
    else if (m.k === 'espalhar') for (const j of jogadores(sc)) efs.push({ k: 'circ', x: 0, y: 0, r: m.r, token: j.id });
    else if (m.k === 'corrente') { efs.push({ k: 'circ', x: 0, y: 0, r: 0.6, token: o.a }); efs.push({ k: 'circ', x: 0, y: 0, r: 0.6, token: o.b }); mec.t2 = o.b; }
    else if (m.k === 'olhar') efs.push({ k: 'circ', x: cx, y: cy, r: 1.2 + raioChefe, token: t.id });
    else if (m.k === 'arremesso' && m.md === 'r') { const d = Math.hypot(o.p.x - cx, o.p.y - cy); mec.ob = m.ob; efs.push({ k: 'line', x: cx, y: cy, r: Math.max(2, d / c), w: 2, dir: Math.atan2(o.p.y - cy, o.p.x - cx) * 180 / Math.PI, token: null }); }
    else if (m.k === 'arremesso') { mec.ob = m.ob; efs.push({ k: 'circ', x: o.p.x, y: o.p.y, r: m.r, token: null }); }
    else if (m.k === 'pilar' || m.k === 'despenca') efs.push({ k: 'circ', x: o.p.x, y: o.p.y, r: m.r, token: null });
    else if (m.k === 'vento') { const dir = Math.atan2(o.p.y - cy, o.p.x - cx) * 180 / Math.PI; efs.push({ k: 'line', x: cx, y: cy, r: Math.max(sc.cols, sc.rows), w: Math.max(sc.cols, sc.rows), dir, token: null }); mec.r = m.r; }
    else if (m.k === 'teto' || m.k === 'torre') {
      const js = jogadores(sc), pts = [];
      for (let i = 0; i < m.q; i++) {
        const j = js.length ? js[i % js.length] : t, [jx, jy] = centroTk(j, sc), a = Math.random() * TAU, d = (m.k === 'teto' ? 0.5 + Math.random() * 1.5 : 3 + Math.random() * 3) * c;
        pts.push([clamp(jx + Math.cos(a) * d, c, (sc.cols - 1) * c), clamp(jy + Math.sin(a) * d, c, (sc.rows - 1) * c)]);
      }
      for (const [x, y] of pts) efs.push(Object.assign({ k: 'circ', x, y, r: m.r, token: null }, m.k === 'torre' ? { fx: 'runas' } : null));
    }
    else if (m.k === 'mare') {
      // a poça que cresce: uma zona de lava ou água, que cresce na vez do chefe (o crescer das zonas, lote 331)
      Store.tx('Mecânica: ' + m.n, () => Store.add('effects', { id: uid('fx'), fx: m.fx || 'lava', k: 'circ', x: o.p.x, y: o.p.y, r: m.r, w: 1, rw: 2, rh: 2, ang: 60, dir: 0, pow: 0.9, token: null, gm: false, seed: Math.floor(Math.random() * 99998) + 1, dur: 20, dur0: 20, at: vez ? vez.id : null, apply: null, zc: { k: 'cresce', d: 1, ate: Math.max(sc.cols, sc.rows), r0: m.r, dir: 1 } }));
      ChefeFx.mare(t, m, o.p);
      UI.toast(`${m.n}: a poça cresce 1 quadrado a cada vez do chefe. Para parar, apague a zona (ou use uma alavanca).`, { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-mec' });
      return;
    }
    else if (m.k === 'conjura') { if (typeof ChefeArena !== 'undefined') { if (o.ja) ChefeFx.magia(t.id, m.fxi, m.cor); else ChefeArena.conjurar(t, m); } return; }
    else if (m.k === 'sequencia') {
      const seq = Array.from({ length: m.q }, () => SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)]);
      efs.push({ k: 'circ', x: cx, y: cy, r: 1 + raioChefe, token: t.id });
      mec.t2 = seq.join('');
      Store.tx('Sequência do chefe', () => { const t0 = Store.get('tokens', t.id); Store.upd('tokens', t.id, { chefe: Object.assign({}, t0.chefe, { seq: seq.join(''), av: { n: Date.now(), k: 'seq', t: seq.join('  '), s: 'Decorem a ordem!' } }) }); });
    }
    if (!efs.length) { UI.toast('Esta mecânica não achou em quem cair.', { key: 'chefe-mira' }); return; }
    const antes = new Set(sc.effects.map(e => e.id));
    Store.tx('Mecânica: ' + m.n, () => {
      for (const e of efs) Store.add('effects', Object.assign({ id: uid('fx') }, base, Object.assign({}, e, { mx: undefined }), { mec: Object.assign({}, mec, e.mx, m.k === 'corrente' && e.token === o.b ? { t2: o.a } : null) }));
      if (m.k === 'olhar') { const t0 = Store.get('tokens', t.id); Store.upd('tokens', t.id, { chefe: Object.assign({}, t0.chefe, { av: { n: Date.now(), k: 'fase', t: 'O OLHO VAI ABRIR', s: 'Vire de costas para o chefe!' } }) }); }
    });
    // a área aparece por um instante, para todos verem de onde veio, e cai
    if (o.ja) { const gs = [...new Set(Store.scene().effects.filter(e => e.mec && !antes.has(e.id)).map(e => e.mec.g))], cena = Store.S.current; Render.request(); setTimeout(() => { if (Store.S.current === cena) gs.forEach(cairJa); }, 480); return; }
    if (o.quieto) { Render.request(); return; }
    const quando = m.av === 1 ? 'na próxima vez do chefe' : `daqui a ${m.av} vezes do chefe`;
    UI.toast(`${m.n}: o aviso está no mapa. Cai ${quando}.` + (m.txt ? ' ' + m.txt : ''), { action: 'Desfazer', run: Tools.undo, long: true, key: 'chefe-mec' });
    Render.request();
  }

  // (lote 472) cai agora, sem esperar a vez dele
  function cairJa(g) { const l = Store.scene().effects.filter(e => e.mec && e.mec.g === g); if (!l.length) return; for (const e of l) quandoAcaba(e); Store.tx('A mecânica cai', () => l.forEach(e => Store.del('effects', e.id))); }

  /* ---------------- quando a contagem acaba: quem foi pego ---------------- */
  function quandoAcaba(e) {
    fim.push(JSON.parse(JSON.stringify(e)));
    clearTimeout(quandoAcaba.t); quandoAcaba.t = setTimeout(resolverTudo, 120);
  }
  function resolverTudo() {
    const grupos = new Map();
    for (const e of fim.splice(0)) { const k = e.mec.g || e.id; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(e); }
    const fila = [...grupos.values()];
    const prox = () => {
      const g = fila.shift(); if (!g) return;
      // (lote 437) primeiro o golpe cai no mapa, à vista de todos; a janela de quem foi pego vem logo depois
      const m = g[0].mec, l0 = m.k === 'golpe' ? [] : pegos(g), cai = l => { const nv = ChefeMais.cair(m, g, l); if (nv && nv.fim) { ChefeMais.fim(m, g, []); return prox(); } const ms = nv ? nv.ms : ChefeFx.cair(m, g, l); if (m.k === 'golpe') return prox(); if (ms) setTimeout(() => janela(g, prox, l), ms); else janela(g, prox, l); };
      // (lote 467) a disputa vem antes de o golpe cair
      if (!l0.length || m.sd || /^(golpe|olhar|sequencia|torre)$/.test(m.k)) return cai(l0);
      Previa.pede({ nome: m.n, de: m.de || '', ids: l0.map(x => x.t.id), naoCancela: true, ok: r => { m.sd = 1; const e = g[0]; Previa.desvia(r.fora, e.x != null ? [e.x, e.y] : null, 500); cai(l0.filter(x => !r.fora.includes(x.t.id)).map(x => Object.assign(x, { nota: [x.nota, r.res[x.t.id]].filter(Boolean).join(' · ') }))); } });
    };
    // com a faixa "Vez de…" na tela, o golpe espera um instante (dá para ler) e ela sai quando ele cai
    if (UI.faixaNaTela() && fila.some(g => ChefeFx.temEfeito(g[0].mec))) setTimeout(prox, 900); else prox();
  }
  function pegos(es) {
    const sc = Store.scene(), m = es[0].mec, chefe = Store.get('tokens', m.de), js = jogadores(sc).filter(k => !Espiritual.naoAlcanca(chefe, k, sc));
    const dentroDe = e => { const g = FX.geom(e, sc); return tokensIn(g.path, sc).filter(k => !k.prop && k.id !== m.de && !k.chefe && (!k.hidden || isGM()) && !Espiritual.naoAlcanca(chefe, k, sc)); };
    const c = sc.cell, dist = (a, b) => { const [ax, ay] = centroTk(a, sc), [bx, by] = centroTk(b, sc); return Math.hypot(ax - bx, ay - by) / c; };
    { const q = ChefeMais.pegos(es, m, sc, js, dentroDe); if (q) return q; }      // (lote 473)
    if (m.k === 'espalhar') {
      const marcados = es.map(e => Store.get('tokens', e.token)).filter(Boolean), out = [];
      for (const a of marcados) if (marcados.some(b => b !== a && dist(a, b) <= m.r + 0.5)) out.push({ t: a, nota: 'perto de outro marcado' });
      return out;
    }
    if (m.k === 'corrente') {
      const a = Store.get('tokens', es[0].token), b = Store.get('tokens', m.t2 || (es[1] && es[1].token));
      if (!a || !b) return [];
      const d = dist(a, b);
      return d > m.r ? [a, b].map(t => ({ t, nota: `a corrente arrebentou (${d.toFixed(1)} de ${m.r} quadrados)` })) : [];
    }
    if (m.k === 'olhar') return js.map(t => ({ t, nota: 'olhou para o chefe?', off: true }));
    if (m.k === 'batata') { const t = Store.get('tokens', es[0].token); return t ? [{ t, nota: 'ficou com a batata quente' }] : []; }
    if (m.k === 'sequencia') return js.map(t => ({ t, nota: 'errou a ordem? (' + (m.t2 || '') + ')', off: true }));
    if (m.k === 'vento') return js.map(t => ({ t, nota: `empurrado ${m.r} quadrados` }));
    if (m.k === 'torre') {
      const vazias = es.filter(e => !dentroDe(e).some(k => js.includes(k)));
      return vazias.length ? js.map(t => ({ t, nota: `${vazias.length} ${vazias.length === 1 ? 'torre ficou vazia' : 'torres ficaram vazias'}` })) : [];
    }
    if (m.k === 'teto') { const out = new Map(); for (const e of es) for (const t of dentroDe(e)) out.set(t.id, { t }); return [...out.values()]; }
    const l = dentroDe(es[0]);
    if (m.k === 'juntar') { const n = Math.max(1, l.length); return l.map(t => ({ t, nota: `dividido entre ${n}`, div: n })); }
    return l.map(t => ({ t }));
  }
  /* (lote 463) A disputa opcional: o mestre diz se vai ter e quem pode disputar. Cada um passa pela tela de disputa de sempre (quem
     atacou × quem foi pego), um depois do outro, e a janela volta com o resultado: quem vence a disputa fica desmarcado. */
  function janela(es, depois, lst0, est) {
    if (!isGM()) { depois && depois(); return; }
    const m = es[0].mec, lst = lst0 || pegos(es), sc = Store.scene(), chefe = Store.get('tokens', m.de);
    // (lote 510) quem está atrás de um escudo vem desmarcado; o botão abre a batida nele
    const escs = !est && !m.esc && chefe && !/^(olhar|vento|sequencia|engolir|mare|despenca)$/.test(m.k) ? Escudos.protege(tokC(chefe, sc).slice(0, 2), lst.map(x => x.t)) : (est && est.escs) || []; for (const s of est ? [] : escs) for (const x of lst) if (s.ids.includes(x.t.id)) { x.off = true; x.nota = [x.nota, 'atrás de: ' + Escudos.nome(s.e)].filter(Boolean).join(' · '); }
    const linhas = (est && est.linhas) || lst.map(x => ({ t: x.t, on: !x.off, n: '', nota: x.nota || '', div: x.div || 1, dp: true, res: '' })), dq = est || { d: 'n', de: m.de || '', linhas, escs };
    const tierTxt = m.dn ? 'Dano tier ' + ROM[m.dn] : '';
    // (lote 459) quem leva pode ser arremessado, e quem escapa pode desviar: o mestre escolhe quanto e para onde
    const move = m.k !== 'vento' && m.k !== 'olhar' && m.k !== 'engolir', org = m.org || (es[0].x != null ? [es[0].x, es[0].y] : chefe ? tokC(chefe, sc) : null), acaba = (on, joga) => { if (!move) return; const fora = linhas.filter(x => !on.includes(x)).map(x => x.t.id); if (joga) Empurrao.abrir({ ids: on.map(x => x.t.id), q: 3, org }); if (fora.length) Empurrao.esquivou(fora, org); };
    const aplica = joga => { const on = linhas.filter(x => x.on); aplicarPegos(m, linhas); posFim(m, es, on); setTimeout(() => { acaba(on, joga); if (depois) depois(); }, 0); };
    const temD = linhas.length > 0 && !m.sd && m.k !== 'olhar' && m.k !== 'sequencia' && typeof Ataque !== 'undefined' && Ataque.disputar, volta = () => janela(es, depois, lst0 || lst, dq);
    const vao = () => linhas.filter(x => x.on && x.dp && !x.res && x.t.id !== dq.de);
    // rola as disputas, uma por vez; cancelou no meio: volta com o que já saiu
    function rola() {
      const x = vao()[0], a = Store.get('tokens', dq.de), t = x && Store.get('tokens', x.t.id); if (!a) { UI.toast('Escolha contra quem é a disputa.', { key: 'disp-de' }); return; } if (!x) return volta(); if (!t) { x.on = false; return rola(); }
      const cena = Store.S.current; if (!Ataque.disputar(a, t, { nome: m.n, aoCancelar: () => setTimeout(volta, 0), aoFim: r => { x.res = `${tokName(r.venceu ? a : t)} venceu (${r.a} × ${r.b})`; x.on = !!r.venceu; setTimeout(() => { if (Store.S.current === cena) { if (vao().length) rola(); else volta(); } }, 250); } })) volta();
    }
    const caixa = h('div', { class: 'cm-disp' });
    function pintaD() {
      if (!temD) return; const K = UI.kit, n = vao().length, sim = dq.d === 's', outros = sc.tokens.filter(k => !k.prop && !(linhas.length === 1 && linhas[0].t.id === k.id));
      caixa.replaceChildren(...[K.field('Vai ter disputa de dados?', K.seg('cm-dq', dq.d, [['n', 'Não'], ['s', linhas.length > 1 ? 'Sim, escolho quem' : 'Sim']], v => { dq.d = v; pintaD(); }), 'stack'),
        sim && !m.de ? K.field('Disputa contra quem?', K.inSelect('cm-dde', dq.de, [['', 'Escolha…']].concat(outros.map(k => [k.id, tokName(k)])), v => { dq.de = v; pintaD(); }), 'stack') : null,
        sim && n ? h('button', { type: 'button', class: 'btn primary cm-rola', id: 'cm-rola', disabled: !dq.de, text: linhas.length > 1 ? `🎲 Rolar ${n === 1 ? 'a disputa' : 'as ' + n + ' disputas'}` : '🎲 Rolar a disputa', onclick: rola }) : null].filter(Boolean));
      linhas.forEach((x, i) => { const b = botoesD[i]; if (!b) return; const eu = x.t.id === dq.de; b.hidden = !sim || !x.on || eu; b.textContent = x.res ? 'Rolar de novo' : x.dp ? '✓ Pode disputar' : 'Não disputa'; b.classList.toggle('on', x.dp && !x.res); b.setAttribute('aria-pressed', x.dp && !x.res ? 'true' : 'false'); });
    }
    const botoesD = linhas.map((x, i) => (temD ? h('button', { type: 'button', class: 'cm-dp', id: 'cm-dp-' + i, onclick: () => { if (x.res) { x.res = ''; x.dp = true; const r = document.getElementById('cm-res-' + i); if (r) r.textContent = ''; } else x.dp = !x.dp; pintaD(); } }) : null)); pintaD();
    UI.modal({
      title: `${m.n}${chefe ? ' — ' + tokName(chefe) : ''}`,
      cls: 'ha-janela',
      body: h('div', { class: 'ha-box cm-pegos' },
        h('p', { class: 'ha-txt', text: linhas.length ? (m.k === 'olhar' ? 'Marque quem estava virado para o chefe.' : 'Quem foi pego. Desmarque quem escapou e escreva o dano.') : 'Ninguém foi pego. Todos escaparam!' }),
        ...escs.map(s => h('button', { type: 'button', class: 'btn ha-esc', 'data-esc': s.e.id, onclick: () => Escudos.bateu({ e: s.e.id, x: s.x, y: s.y, an: s.an, tp: 3, c: ChefePoder.corDe(chefe, m) || '#ff5a4a', nome: m.n, de: m.de, ids: s.ids, dn: m.dn || 3 }) }, `Bater em: ${Escudos.nome(s.e)}`)),
        temD ? caixa : null,
        ...linhas.map((x, i) => h('div', { class: 'ha-alvo' },
          h('label', { class: 'cl-op ha-nome' }, h('input', { type: 'checkbox', id: 'cm-on-' + i, checked: x.on, onchange: ev => { x.on = ev.target.checked; pintaD(); } }), h('b', { text: tokName(x.t) })),
          x.res ? h('span', { class: 'ha-res cm-res', id: 'cm-res-' + i, text: x.res }) : null, botoesD[i],
          x.nota ? h('span', { class: 'ha-res', text: x.nota }) : null,
          m.dn ? h('input', { class: 'in num ha-n', type: 'number', min: 0, max: 9999, id: 'cm-n-' + i, value: x.n, placeholder: tierTxt + (x.div > 1 ? ' ÷ ' + x.div : ''), oninput: ev => { x.n = ev.target.value; } }) : null)),
        m.c && linhas.length ? h('p', { class: 'ha-nota', text: 'Quem estiver marcado também fica ' + ((COND_BY_ID[m.c] || {}).n || m.c).toLowerCase() + '.' }) : null),
      actions: [{ label: linhas.length ? 'Ninguém leva' : 'Fechar', run: () => { posFim(m, es, []); setTimeout(() => { if (!m.jv) acaba([]); if (depois) depois(); }, 0); } }].concat(linhas.length ? (move && !m.jv ? [{ label: 'Aplicar e arremessar…', run: () => aplica(true) }] : []).concat([{ label: 'Aplicar', kind: 'primary', run: () => aplica(false) }]) : []),
      onCancel: () => { posFim(m, es, []); setTimeout(() => depois && depois(), 0); },
    });
  }
  /* (lote 416) o que fica depois que a mecânica cai: o cristal no chão, o pilar (parede), o buraco, o empurrão */
  // (lote 512) o buraco do chão que despenca: redondo e quebrado, cobrindo o círculo do aviso
  function buracoPts(x, y, r) { const n = 26, p = []; let k = Math.random(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k = k * 0.45 + Math.random() * 0.55; const d = r * (0.98 + 0.2 * k); p.push(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d)); } return p; }
  function posFim(m, es, pegos) {
    ChefeFx.nosPegos(m, pegos); if (ChefeMais.NOVAS[m.k]) setTimeout(() => ChefeMais.fim(m, es, pegos), 0);
    const sc = Store.scene(), c = sc.cell;
    if (m.k === 'teto') Store.tx('Cristais no chão', () => { for (const e of es) { const s = typeof Props !== 'undefined' && Props.novo ? Props.novo(sc, 'cristal', e.x - c / 2, e.y - c / 2, 1, false) : null; if (s) Store.add('tokens', s); } });
    else if (m.k === 'pilar') Store.tx('O pilar caiu', () => {
      const e = es[0], h2 = Math.max(0.5, m.r * 0.6) * c, x1 = e.x - h2, y1 = e.y - h2, x2 = e.x + h2, y2 = e.y + h2;
      for (const [a, b, d, f] of [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]]) Store.add('walls', { id: uid('wl'), x1: a, y1: b, x2: d, y2: f, open: false, locked: false, k: 'wall', secret: false });
      if (typeof Props !== 'undefined' && Props.novo) { const s = Props.novo(sc, 'coluna', e.x - c / 2, e.y - c / 2, 1, false); if (s) Store.add('tokens', s); }
    });
    else if (m.k === 'despenca' && typeof Combate !== 'undefined') Store.tx('O chão despencou', () => { const e = es[0], r = m.r * c; Store.add('shapes', Combate.newTerrain({ k: 'poly', pts: buracoPts(e.x, e.y, r) }, 'fosso', -6)); });
    else if (m.k === 'vento' && pegos.length) setTimeout(() => Empurrao.abrir({ ids: pegos.map(x => x.t.id), q: m.r, dir: es[0].dir || 0, tit: 'O vento empurra' }), 60);      // (lote 459)
    if (m.k === 'sequencia') { const b = Store.get('tokens', m.de); if (b && b.chefe) Store.tx('Fim da sequência', () => Store.upd('tokens', b.id, { chefe: Object.assign({}, b.chefe, { seq: undefined }) })); }
  }
  function aplicarPegos(m, linhas) {
    if (m.k === 'vento') return;      // o vento não machuca: empurra (no posFim)
    const quem = linhas.filter(x => x.on);
    if (!quem.length) return;
    Store.tx('Mecânica: ' + m.n, () => {
      for (const x of quem) {
        const t = Store.get('tokens', x.t.id); if (!t) continue;
        const n = Math.round(Number(String(x.n).replace(',', '.')) || 0), p = {};
        if (n > 0) { const vida = barraDaVida(t.bars), i = vida ? t.bars.indexOf(vida) : -1; if (i >= 0) { const q = barAfter(t.bars[i], -n); p.bars = t.bars.map((b, j) => (j === i ? barWith(b, q) : b)); } }
        if (m.c && COND_BY_ID[m.c] && !t.conds.includes(m.c)) { p.conds = t.conds.concat(m.c); p.cinfo = Object.assign({}, t.cinfo, { [m.c]: Object.assign({}, (t.cinfo || {})[m.c], { d: 1, d0: 1 }) }); }
        if (Object.keys(p).length) Store.upd('tokens', t.id, p);
      }
    });
    UI.toast(`${m.n}: ${quem.map(x => tokName(x.t)).join(', ')}.`, { action: 'Desfazer', run: Tools.undo, key: 'chefe-mec' });
  }
  // a batata quente passa para o token escolhido (o mestre seleciona quem foi tocado)
  function passarBatata(t) {
    const sc = Store.scene(), e = sc.effects.find(x => x.mec && x.mec.k === 'batata' && x.mec.de === t.id);
    const sel = typeof selOf === 'function' ? selOf('tokens').filter(k => !k.chefe) : [];
    if (!e) { UI.toast('A batata quente não está com ninguém.', { key: 'chefe-mec' }); return; }
    if (sel.length !== 1) { UI.toast('Selecione quem foi tocado e aperte de novo.', { key: 'chefe-mec' }); return; }
    Store.tx('Passar a batata quente', () => Store.upd('effects', e.id, { token: sel[0].id }));
    UI.toast(`A batata quente passou para ${tokName(sel[0])}.`, { action: 'Desfazer', run: Tools.undo, key: 'chefe-mec' });
  }

  /* ---------------- o painel: os botões de 1 clique ---------------- */
  function botoes(t, K) {
    const l = listaDe(t), sc = Store.scene();
    const faseAgora = ChefeTempo.numero(t);
    const vale = l.filter(m => !(m.fa > faseAgora));
    const temBatata = sc.effects.some(x => x.mec && x.mec.k === 'batata' && x.mec.de === t.id);
    return h('div', { class: 'cm-btns' },
      h('b', { text: 'Mecânicas' + (vale.length < l.length ? ' (desta fase)' : '') }),
      K.btn('Soltar um poder…', () => ChefePoder.abrir(t.id), { kind: 'primary', id: 'cm-poder', title: 'Escolha o poder, o efeito, a cor e se ele cai agora' }),
      vale.length ? h('div', { class: 'cm-grade' }, ...vale.map(m => h('button', { type: 'button', class: 'btn small cm-b', id: 'cm-' + m.id, title: TIPOS[m.k].d + (m.txt ? ' — ' + m.txt : ''), onclick: () => soltar(Store.get('tokens', t.id) || t, m) },
        h('span', { class: 'cm-ic', text: TIPOS[m.k].ic }), h('span', { text: m.n })))) : K.note('Nenhuma ainda. Abra "Montar o chefe" para escolher.'),
      temBatata ? h('div', { class: 'row' }, K.btn('Passar a batata para o selecionado', () => passarBatata(t), { kind: 'small', id: 'cm-batata' })) : null);
  }

  /* ---------------- o editor: Montar o chefe ---------------- */
  const PASSOS = [['quem', 'Quem é'], ['ficha', 'A ficha'], ['golpes', 'Golpes'], ['mec', 'Mecânicas'], ['arena', 'Arena'], ['fases', 'Linha do tempo'], ['morte', 'Como ele morre'], ['furia', 'Fúria'], ['tempo', 'Tempo e falas'], ['confere', 'Conferir']];
  function editor(t0, em) {
    let passo = em || 'quem', aberta = null;
    const st = () => Store.get('tokens', t0.id);
    const mudaC = (p, rot) => { const t = st(); if (!t) return; Store.tx(rot || 'Montar o chefe', () => Store.upd('tokens', t.id, { chefe: Object.assign({}, t.chefe || { seg: 10 }, p) })); pintar(); };
    const corpo = h('div', { class: 'cm-ed', id: 'cmEd' });
    const K = UI.kit;
    function pintar() {
      const t = st(); if (!t) return;
      const c = t.chefe || { seg: 10 }, sc = Store.scene();
      const abas = h('div', { class: 'cm-passos', role: 'tablist' }, ...PASSOS.map(([k, n], i) => h('button', { type: 'button', role: 'tab', class: 'cm-passo' + (k === passo ? ' on' : ''), 'aria-selected': String(k === passo), id: 'cmp-' + k, onclick: () => { passo = k; pintar(); } }, h('b', { text: String(i + 1) }), h('span', { text: n }))));
      let conteudo = [];
      if (passo === 'quem') conteudo = [
        ChefeProntos.campo(t, pintar), h('p', { class: 'cm-ajuda', text: 'O nome e o título aparecem grandes na entrada e na barra embaixo do mapa.' }),
        K.field('Nome do chefe', h('input', { class: 'in', id: 'cme-nome', maxlength: 40, value: t.name || '', onchange: e => { Store.tx('Nome do chefe', () => Store.upd('tokens', t.id, { name: e.target.value.trim() || t.name })); pintar(); } }), 'stack'),
        h('div', { class: 'cm-linha2' },
          K.field('Vida máxima', K.stepper('cme-vida', Math.round((barraDaVida(t.bars) || {}).m || 200), 1, 99999, x => { const t1 = st(), v = barraDaVida(t1.bars); if (!v) return; Store.tx('Vida do chefe', () => Store.upd('tokens', t1.id, { bars: t1.bars.map(b => (b === v ? Object.assign({}, b, { m: x, v: v.v >= v.m ? x : Math.min(v.v, x), on: true }) : b)) })); pintar(); }, 'Vida máxima')),
          K.field('Tamanho', K.seg('cme-tam', String(t.size || 1), [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], x => { Store.tx('Tamanho do chefe', () => Store.upd('tokens', t.id, { size: Number(x) })); pintar(); }), 'stack')),
        K.toggle('cme-esc', !!t.hidden, x => { Store.tx(x ? 'Esconder o chefe' : 'Mostrar o chefe', () => Store.upd('tokens', t.id, { hidden: x })); pintar(); }, 'Escondido dos jogadores (aparece na entrada de cinema)'),
        K.field('Título', h('input', { class: 'in', id: 'cme-tit', maxlength: 60, value: c.tit || '', placeholder: 'ex.: O Devorador de Estrelas', onchange: e => mudaC({ tit: e.target.value.trim() || undefined }, 'Título do chefe') }), 'stack'),
        K.field('A barra em gomos de', K.seg('cme-seg', String(c.seg || 10), [['5', '20%'], ['10', '10%'], ['20', '5%']], x => mudaC({ seg: Number(x) }, 'Gomos da barra')), 'stack'),
        Entradas.campo('cme-entk', 'Por onde ele entra (na Entrada de cinema)', c.entk || '', x => mudaC({ entk: x || undefined }, 'Entrada do chefe')),
        K.toggle('cme-num', !!c.num, x => mudaC({ num: x ? 1 : undefined }, 'Números do chefe'), 'Os jogadores veem os números da Vida'),
        K.field('Som da entrada', K.seg('cme-som', c.som || 'tambores', SONS_MOMENTO.map(x => [x.id, x.n]), x => mudaC({ som: x }, 'Som da entrada')), 'stack'),
      ];
      if (passo === 'ficha') conteudo = ChefeFicha.passoFicha(t, K, pintar);      // (lote 579)
      if (passo === 'confere') conteudo = ChefeFicha.passoConfere(t, K, pintar, p => { passo = p; pintar(); });
      if (passo === 'golpes') conteudo = [
        h('p', { class: 'cm-ajuda', text: 'Os golpes comuns do chefe, na ordem. Na luta, o botão "Próximo golpe" mostra o que vem. Cada fase pode ter os golpes dela (no passo Fases).' }),
        K.field('Golpes da fase 1 (um por linha)', h('textarea', { class: 'in', id: 'cme-rot', rows: 6, placeholder: 'Garras em quem estiver perto\nRugido: todos testam medo\nVoa para o alto', text: (c.rot || []).join('\n'), onchange: e => mudaC({ rot: e.target.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12), ri: 0 }, 'Golpes do chefe') }), 'stack'),
        ChefeFx.campoRoteiro(t, sc, K, mudaC),
      ];
      if (passo === 'mec') {
        const l = listaDe(t);
        const mudaM = (id, p) => mudaC({ mec: listaDe(st()).map(m => (m.id === id ? limpaMec(Object.assign({}, m, p)) : m)).filter(Boolean) }, 'Mecânica do chefe');
        conteudo = [
          h('p', { class: 'cm-ajuda', text: 'Clique numa mecânica para pôr no chefe. Na luta, cada uma vira um botão: você aperta, todos veem a área vermelha, e na próxima vez do chefe o site mostra quem foi pego para você confirmar.' }),
          ChefeFx.campoGeral(t, K, mudaC),
          ...GRUPOS_MEC.map(([g, ks]) => h('div', {}, h('b', { class: 'ge-rot', text: g }), h('div', { class: 'cm-cat' }, ...ORDEM.filter(k => (TIPOS[k].g || ks) === g || ks.includes(k)).map(k => h('button', { type: 'button', class: 'cm-card', id: 'cmc-' + k, onclick: () => { const m = limpaMec({ k, id: uid('mc') }); aberta = m.id; mudaC({ mec: listaDe(st()).concat(m).slice(0, 16) }, 'Nova mecânica'); } },
            h('span', { class: 'cm-ic', text: TIPOS[k].ic }), h('b', { text: TIPOS[k].n }), h('small', { text: TIPOS[k].d })))))),
          l.length ? h('div', { class: 'cm-lista' }, h('b', { text: 'As mecânicas deste chefe' }), ...l.map(m => {
            const T = TIPOS[m.k], ab = aberta === m.id;
            return h('div', { class: 'cm-item' + (ab ? ' aberta' : ''), 'data-mec': m.id },
              h('div', { class: 'cm-item-t' }, h('span', { class: 'cm-ic', text: T.ic }), h('b', { text: m.n }), h('small', { text: `${m.dn ? 'Dano tier ' + ROM[m.dn] : 'sem dano'} · cai ${m.av === 1 ? 'na próxima vez' : 'em ' + m.av + ' vezes'}${m.fa > 1 ? ' · a partir da fase ' + m.fa : ''}` }),
                h('button', { type: 'button', class: 'btn small ghost', id: 'cmi-ab-' + m.id, text: ab ? 'Fechar' : 'Ajustar', onclick: () => { aberta = ab ? null : m.id; pintar(); } }),
                h('button', { type: 'button', class: 'btn small ghost danger', id: 'cmi-x-' + m.id, text: 'Tirar', onclick: () => mudaC({ mec: listaDe(st()).filter(x => x.id !== m.id) }, 'Tirar mecânica') })),
              ab ? h('div', { class: 'cm-item-c' },
                h('p', { class: 'cm-ajuda', text: T.d }),
                K.field('Nome na luta', h('input', { class: 'in', id: 'cmi-n-' + m.id, maxlength: 40, value: m.n, onchange: e => mudaM(m.id, { n: e.target.value.trim() || T.n }) }), 'stack'),
                K.field('Dano (tier)', K.seg('cmi-dn-' + m.id, String(m.dn), [['0', 'Nenhum'], ['1', 'I'], ['2', 'II'], ['3', 'III'], ['4', 'IV'], ['5', 'V']], x => mudaM(m.id, { dn: Number(x) })), 'stack'),
                /^(olhar|batata|encolhe|esconda|fendas)$/.test(m.k) ? null : K.field(m.k === 'corrente' ? 'Tamanho da corrente (quadrados)' : /^(linha|cone|giro|investida|engolir)$/.test(m.k) || (m.k === 'esp' && ChefeMais.formaDe(m) !== 'circ') ? 'Comprimento (quadrados)' : 'Raio (quadrados)', K.stepper('cmi-r-' + m.id, m.r, 1, 30, x => mudaM(m.id, { r: x }), 'Tamanho')),
                m.k === 'linha' ? K.field('Largura (quadrados)', K.stepper('cmi-w-' + m.id, m.w, 1, 6, x => mudaM(m.id, { w: x }), 'Largura')) : null,
                m.k === 'cone' ? K.field('Abertura', K.seg('cmi-a-' + m.id, String(m.ang), [['45', 'Fino'], ['90', 'Médio'], ['150', 'Largo']], x => mudaM(m.id, { ang: Number(x) })), 'stack') : null,
                m.k === 'rosca' ? K.field('Pedaço seguro perto do chefe (quadrados)', K.stepper('cmi-ri-' + m.id, m.rin, 1, Math.max(1, m.r - 1), x => mudaM(m.id, { rin: x }), 'Seguro')) : null,
                m.k === 'arremesso' ? K.field('O que ele arremessa', K.seg('cmi-ob-' + m.id, m.ob, [['q', 'O que estiver perto'], ['arvore', 'Árvore'], ['pilar', 'Pilar'], ['pedra', 'Pedra']], x => mudaM(m.id, { ob: x })), 'stack') : null,
                m.k === 'arremesso' ? K.field('Como vai', K.seg('cmi-md-' + m.id, m.md, [['v', 'Voando'], ['r', 'Rolando (todos na linha)']], x => mudaM(m.id, { md: x })), 'stack') : null,
                ...ChefeMais.campos(m, K, mudaM, sc),
                /^(arremesso|esp|fendas|tabuleiro|encolhe|polos)$/.test(m.k) ? null : ChefeFx.campoMec(t, m, K, x => mudaM(m.id, { fxi: x || undefined })),
                (t.chefe || {}).semImp || /^(arremesso|fendas|conjura|realidade)$/.test(m.k) ? null : ChefePoder.campoCor('cmi-cor-' + m.id, m.cor || '', x => mudaM(m.id, { cor: x || undefined })),
                (t.chefe || {}).semImp || /^(arremesso|esp|fendas|conjura|olhar|sequencia|realidade)$/.test(m.k) ? null : ChefePoder.campoDs('cmi-ds-' + m.id, m.ds || '', x => mudaM(m.id, { ds: x || undefined }), true),
                K.field('Cai depois de quantas vezes do chefe', K.stepper('cmi-av-' + m.id, m.av, 1, 5, x => mudaM(m.id, { av: x }), 'Vezes')),
                K.field('Condição em quem for pego', K.seg('cmi-c-' + m.id, m.c || '', [['', 'Nenhuma'], ['atordoado', 'Atordoado'], ['caido', 'Caído'], ['fogo', 'Queimando'], ['veneno', 'Envenenado'], ['lento', 'Lento'], ['medo', 'Amedrontado'], ['petrificado', 'Petrificado']], x => mudaM(m.id, { c: x })), 'stack'),
                K.field('Só a partir da fase', K.stepper('cmi-fa-' + m.id, m.fa || 1, 1, 9, x => mudaM(m.id, { fa: x > 1 ? x : undefined }), 'Fase')),
                K.field('Lembrete (opcional)', h('input', { class: 'in', id: 'cmi-t-' + m.id, maxlength: 160, value: m.txt || '', placeholder: 'ex.: quem for pego é empurrado 2 quadrados', onchange: e => mudaM(m.id, { txt: e.target.value.trim() || undefined }) }), 'stack')) : null);
          })) : null,
        ];
      }
      if (passo === 'fases') conteudo = ChefeTempo.passo(t, K, pintar);
      if (passo === 'morte') conteudo = Mortes.passo(t, K, pintar);
      if (passo === 'furia') conteudo = [
        h('p', { class: 'cm-ajuda', text: 'Na rodada marcada, o chefe perde o controle: todos veem FÚRIA na tela e ele ganha a condição Fúria. Escreva o que muda nele.' }),
        K.field('Fúria na rodada (0 = sem)', K.stepper('cme-fur', (c.fu && c.fu.r) || 0, 0, 30, x => mudaC({ fu: x > 0 ? Object.assign({}, c.fu, { r: x }) : undefined }, 'Fúria do chefe'), 'Rodada')),
        c.fu ? K.field('O que muda', h('input', { class: 'in', id: 'cme-furtxt', maxlength: 160, value: c.fu.txt || '', placeholder: 'ex.: +1 tier de dano e age duas vezes', onchange: e => mudaC({ fu: Object.assign({}, st().chefe.fu, { txt: e.target.value.trim() }) }, 'Fúria do chefe') }), 'stack') : null,
      ];
      if (passo === 'furia') conteudo.push(K.toggle('cme-pulso', !c.semFase, x => mudaC({ semFase: x ? undefined : 1 }, 'Impacto do chefe'), 'Na fúria e na troca de fase, o chão em volta dele sofre'));
      if (passo === 'arena' && typeof ChefeArena !== 'undefined') conteudo = ChefeArena.passoArena(t, K, pintar);
      if (passo === 'tempo' && typeof ChefeArena !== 'undefined') conteudo = ChefeArena.passoTempo(t, K, mudaC);
      const i = PASSOS.findIndex(x => x[0] === passo);
      corpo.replaceChildren(abas, h('div', { class: 'cm-conteudo', id: 'cmConteudo' }, ...conteudo.filter(Boolean)),
        h('div', { class: 'cm-nav' }, i > 0 ? h('button', { type: 'button', class: 'btn ghost', id: 'cm-volta', text: '← ' + PASSOS[i - 1][1], onclick: () => { passo = PASSOS[i - 1][0]; pintar(); } }) : h('span'),
          i < PASSOS.length - 1 ? h('button', { type: 'button', class: 'btn primary', id: 'cm-vai', text: PASSOS[i + 1][1] + ' →', onclick: () => { passo = PASSOS[i + 1][0]; pintar(); } }) : null));
    }
    if (!t0.chefe) Store.tx('É um chefe', () => Store.upd('tokens', t0.id, { chefe: { seg: 10 } }));
    pintar();
    UI.modal({ title: 'Montar o chefe', cls: 'cm-janela', body: corpo, actions: [{ label: 'Pronto', kind: 'primary' }] });
  }

  // o chefe recebe as funções novas (a limpeza das mecânicas fica junto da do chefe)
  return { TIPOS, ORDEM, janela, jogadores, limpaMec, soltar, mirando, cancelar, mover, previa, clique, criar, quandoAcaba, cairJa, pegos, aplicarPegos, passarBatata, botoes, editor, _fim: () => fim };
})();
