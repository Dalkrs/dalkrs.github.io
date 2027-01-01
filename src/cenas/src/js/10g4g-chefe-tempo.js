/* ---------------------------------------------------------------
   10g4g. A LINHA DO TEMPO DO CHEFE (lote 471)
   Cada chefe tem as fases dele, em fila (chefe.lt = { i: a de agora, r: a rodada em que começou, f: [fases], ant: para voltar }):
     fase = { id, n (nome), hp (a Vida dela; 0 = segue com a que tem), q: { k: 'zero' | 'pct' | 'rod' | 'mao', v } (quando ela começa),
              modo: 'auto' | 'aviso', fx: [o que acontece ao passar], rot: [os golpes], m: [momentos] }
     momento = { id, n, k: 'pct' | 'rod', v, modo, fx, ok (já foi) }: uma coisa que acontece no meio da fase.
     ato (o que está em fx) = { k, v, b, j, i, t }: um dos ATOS, com os números dele. Saem um depois do outro.
   Só o mestre recebe a linha (Chefe.publico tira). As fases da arena (sc.fases) entram aqui: a linha nasce delas na primeira mudança,
   e as mudanças do cenário viram o ato 'arena'.
   --------------------------------------------------------------- */
const ChefeTempo = (() => {
  const T = id => (id ? Store.get('tokens', id) : null), MAXF = 8, MAXM = 12, MAXA = 10, feitos = new Set(), agendado = new Set();
  const vidaDe = t => (t && Array.isArray(t.bars) ? barraDaVida(t.bars) : null), nid = () => uid('ft').slice(0, 20);
  const nova = (n, ex) => Object.assign({ id: nid(), n, hp: 0, q: { k: 'zero', v: 0 }, modo: 'aviso', fx: [], rot: [], m: [] }, ex);
  // a linha deste chefe: a dele ou, sem ela, a que a arena sugere (ainda não guardada)
  function linha(t, sc) {
    if (t.chefe.lt) return t.chefe.lt; sc = sc || Store.scene(); const fs = Array.isArray(sc.fases) ? sc.fases : [], l = [nova('Fase 1', { id: 'f1', rot: (t.chefe.rot || []).slice() })];
    fs.forEach((f, i) => l.push(nova(String(f.nome || 'Fase ' + (i + 2)).slice(0, 40), { id: 'fa' + i, q: f.gat ? { k: 'pct', v: f.gat.pct } : { k: 'mao', v: 0 }, modo: f.gat ? f.gat.modo : 'aviso', rot: (f.rot || []).slice(), fx: [{ k: 'arena', v: i }] })));
    let i = 0; fs.forEach((f, k) => { if (f.feita) i = k + 1; }); return { i, r: 1, f: l };
  }
  const poe = (id, fn, rot) => Store.tx(rot || 'Linha do tempo', () => { const t = T(id); if (!t || !t.chefe) return; const lt = JSON.parse(JSON.stringify(linha(t))); fn(lt); Store.upd('tokens', id, { chefe: Object.assign({}, t.chefe, { lt: ltLimpo(lt) }) }); const sc = Store.scene(); if (Array.isArray(sc.fases) && sc.fases.some(f => f && f.gat)) Store.scn({ fases: sc.fases.map(f => { const g = Object.assign({}, f); delete g.gat; return g; }) }); });
  const fase = t => { const l = linha(t); return l.f[l.i] || l.f[0]; }, proxima = t => { const l = linha(t); return l.f[l.i + 1] || null; }, numero = t => linha(t).i + 1;
  const pct = t => { const b = vidaDe(t); return b && b.m > 0 ? b.v / b.m * 100 : null; }, rodada = sc => (sc.turn && sc.turn.on ? sc.turn.round || 1 : 0);
  // caiu, mas ainda tem uma fase que começa no zero: não é o fim da luta
  const levanta = t => !!(t && t.chefe && (() => { const p = proxima(t); return p && p.q.k === 'zero'; })());
  const quandoTxt = (q, ant) => (q.k === 'zero' ? `quando a Vida ${ant ? 'da ' + ant : ''} zerar` : q.k === 'pct' ? `quando a Vida chegar em ${q.v}%` : q.k === 'rod' ? `depois de ${q.v} ${q.v === 1 ? 'rodada' : 'rodadas'} desta fase` : 'quando você apertar');
  const momTxt = m => (m.k === 'rod' ? `${m.v} ${m.v === 1 ? 'rodada' : 'rodadas'} depois do começo` : `em ${m.v}% da Vida`);

  /* ---------------- os atos: o que pode acontecer ---------------- */
  // k: [nome, o que faz, figura, grupo, os campos, começo]. Campos: n(úmero), txt, j (a entrada), ef(eito), cond, zona, tom, obj, mec, som, dom, tok, rea, arena
  const ATOS = {
    fala: ['Falar', 'Um balão com a frase dele, para todos.', '💬', 'Cena', [['txt', 't', 'O que ele diz']], {}],
    reacao: ['Reagir', 'Ri, ruge, cambaleia… com o balão na cabeça.', '😈', 'Cena', [['rea', 'b', 'Qual reação']], { b: 'rugir' }],
    cartela: ['Texto grande', 'Uma frase enorme na tela de todos.', '🎬', 'Cena', [['txt', 't', 'O texto']], {}],
    apagao: ['Apagar tudo', 'A tela fica preta por um instante.', '⬛', 'Cena', [], {}],
    som: ['Tocar um som', 'Trovão, sino, tambores…', '🔔', 'Cena', [['som', 'b', 'Qual som']], { b: 'sino' }],
    escurece: ['Mudar a hora', 'A luz da cena muda para todos.', '🌙', 'Cena', [['tom', 'b', 'Que hora fica']], { b: 'noite' }],
    lembrete: ['Lembrete para mim', 'Um aviso que só você vê.', '📌', 'Cena', [['txt', 't', 'O lembrete']], {}],
    cura: ['Recuperar Vida', 'A barra dele sobe.', '💚', 'Corpo', [['n', 'v', 'Quanto (%)', 5, 100, 5]], { v: 25 }],
    escudo: ['Ganhar escudo', 'Sobrevida por cima da Vida.', '🛡️', 'Corpo', [['n', 'v', 'Quanto', 5, 9999, 5]], { v: 30 }],
    forma: ['Virar outra forma', 'Fica com a imagem, o nome e o tamanho de outro token da cena (pode estar escondido).', '🧬', 'Corpo', [['tok', 'i', 'Igual a quem']], {}],
    tam: ['Mudar de tamanho', 'Cresce ou encolhe.', '📏', 'Corpo', [['n', 'v', 'Quadrados', 1, 6, 1]], { v: 3 }],
    cond: ['Ganhar uma condição', 'Voando, Fúria, Etéreo…', '✨', 'Corpo', [['cond', 'b', 'Qual condição']], { b: 'voando' }],
    limpa: ['Livrar-se de tudo', 'Todas as condições dele saem.', '🧹', 'Corpo', [], {}],
    turnos: ['Mudar os turnos', 'Quantas vezes ele joga por rodada.', '⏩', 'Corpo', [['n', 'v', 'Turnos por rodada', 1, 4, 1]], { v: 2 }],
    fraq: ['Mudar a fraqueza', 'Aparece na barra para todos.', '🎯', 'Corpo', [['txt', 't', 'Fraco a quê']], {}],
    furia: ['Entrar em fúria', 'A barra pulsa e ele ganha a Fúria.', '😡', 'Corpo', [], {}],
    postura: ['Refazer a postura', 'A barra de postura volta ao zero.', '🧱', 'Corpo', [], {}],
    some: ['Sumir e voltar', 'Some por uma fenda e sai por outra.', '🌀', 'Lugar', [['j', 'j', 'Por onde']], { j: 'p:vazio' }],
    itv: ['Ficar fora de alcance', 'Ninguém acerta. Aperte de novo no painel para descer.', '🕊️', 'Lugar', [], {}],
    centro: ['Saltar para o meio', 'Vai para o centro do mapa.', '🦘', 'Lugar', [], {}],
    copias: ['Dividir-se em cópias', 'Quatro cópias. Só você sabe qual é o verdadeiro.', '👥', 'Lugar', [], {}],
    empurra: ['Empurrar todos', 'Quem está perto voa para longe.', '💨', 'Arena', [['n', 'v', 'Quadrados', 1, 8, 1]], { v: 3 }],
    efeito: ['Efeito em volta', 'Fogo, gelo, raio… e o chão sofre.', '💥', 'Arena', [['ef', 'b', 'Qual efeito'], ['n', 'v', 'Tamanho', 1, 10, 1]], { b: 'explosao', v: 4 }],
    zona: ['Zona no chão', 'Lava, gelo, veneno… em volta dele.', '🟣', 'Arena', [['zona', 'b', 'De quê'], ['n', 'v', 'Tamanho', 1, 12, 1]], { b: 'lava', v: 4 }],
    portal: ['Abrir um portal', 'Fica aberto e a terra vai se corrompendo.', '🕳️', 'Arena', [['j', 'j', 'Qual portal', 1], ['n', 'v', 'Tamanho', 1, 5, 1]], { j: 'p:infernal', v: 2 }],
    dom: ['Abrir um domínio', 'O cenário em volta vira outro lugar.', '🗺️', 'Arena', [['dom', 'b', 'Qual lugar'], ['n', 'v', 'Tamanho', 3, 14, 1], ['txt', 't', 'A regra lá dentro (opcional)']], { b: 'sangue', v: 7 }],
    objetos: ['Pôr objetos da arena', 'Cristais, totens, casulos em volta.', '💎', 'Arena', [['obj', 'b', 'Qual objeto'], ['n', 'v', 'Quantos', 1, 6, 1]], { b: 'escudo', v: 3 }],
    arena: ['Mudança da arena', 'O que a arena gerada preparou: chão que cai, portão que fecha…', '🏛️', 'Arena', [['arena', 'v', 'Qual mudança']], { v: 0 }],
    regra: ['O mapa da fase', 'O chão muda, como foi planejado para esta fase.', '🗺️', 'Arena', [['regra', 'v', 'Qual mudança']], { v: 0 }],      // (lote 582)
    lacaios: ['Lacaios pela fenda', 'Uma fenda para cada um, em volta do chefe.', '👹', 'Ataque', [['tok', 'i', 'Cópias de quem (vazio: um lacaio simples)'], ['n', 'v', 'Quantos', 1, 8, 1], ['j', 'j', 'Por onde saem']], { v: 3, j: 'p:infernal' }],
    mec: ['Soltar uma mecânica', 'Uma das mecânicas deste chefe.', '⚠️', 'Ataque', [['mec', 'i', 'Qual mecânica']], {}],
    golpe: ['Golpe especial', 'Blaster, corte, pancada… você clica onde acerta.', '⚡', 'Ataque', [['ge', 'b', 'Qual golpe']], { b: 'blaster' }],
    conta: ['Contagem final', 'Se ele não cair a tempo, vem o golpe final.', '⏳', 'Ataque', [['n', 'v', 'Rodadas', 1, 20, 1], ['txt', 't', 'O que é o golpe final']], { v: 5 }],
  };
  const GRUPOS = ['Cena', 'Corpo', 'Lugar', 'Arena', 'Ataque'], ZONAS = ['lava', 'fogo', 'gelado', 'veneno', 'agua', 'raio', 'espinhos', 'nevoa', 'escuridao', 'lama'];
  const zonas = () => ZONAS.filter(z => FX.P[z]).concat(Object.keys(FX.P).filter(z => !ZONAS.includes(z) && /^(infernal|estelar|gravidade|vortice|nevasca|pantano|runas|luaSangue|tempestade)$/.test(z)));
  const listaDe = (tipo, t, sc) => ({ regra: () => ((sc.arg && sc.arg.fa) || []).map((p, i) => [i, p.t]), rea: () => ChefePainel.reacoes(t).map(r => [r.id, r.n]), som: () => SONS_MOMENTO.map(s => [s.id, s.n]), tom: () => TONES.map(s => [s.id, s.n]), cond: () => CONDS.filter(c => c.g !== 'classes' && c.g !== 'racas').map(c => [c.id, c.n]).sort((a, b) => a[1].localeCompare(b[1])), zona: () => zonas().map(z => [z, FX.P[z].n]), dom: () => Object.entries(DOMINIOS).map(([k, d]) => [k, d[0]]), obj: () => ['escudo', 'cura', 'elem', 'totem', 'casulo', 'add'].map(k => [k, ChefeArena.OBJ[k].n]), mec: () => (t.chefe.mec || []).map(m => [m.id, m.n]), tok: () => [['', '—']].concat(sc.tokens.filter(k => !k.prop && k.id !== t.id && !k.arena).map(k => [k.id, tokName(k) + (k.hidden ? ' (escondido)' : '')])), arena: () => (sc.fases || []).map((f, i) => [String(i), f.nome || 'Fase ' + (i + 2)]), ge: () => GolpeEsp.LISTA.filter(g => g[0] !== 'suspiro').map(g => [g[0], g[1]]) }[tipo] || (() => []))();
  function atoTxt(a, t) { const A = ATOS[a.k]; if (!A) return a.k; const p = A[4].map(([tp, c, , ]) => { const v = a[c]; if (v == null || v === '') return ''; if (tp === 'n') return String(v); if (tp === 'txt') return '“' + v + '”'; if (tp === 'j') return Entradas.nomeDe(v); if (tp === 'ef') return (EfeitosMestre.de(v) || { n: '' }).n; const q = listaDe(tp, t, Store.scene()).find(x => String(x[0]) === String(v)); return q ? q[1] : ''; }).filter(Boolean); return A[0] + (p.length ? ': ' + p.join(', ') : ''); }

  const comC = (id, p, rot) => Store.tx(rot || 'Chefe', () => { const t = T(id); if (t && t.chefe) Store.upd('tokens', id, { chefe: Object.assign({}, t.chefe, p) }); }), cen = t => tokC(t, Store.scene()), perto = (sc, t, r) => { const [x, y] = tokC(t, sc); return sc.tokens.filter(k => !k.prop && k.id !== t.id && !k.arena && !k.chefe && (!k.hidden) && Math.hypot(tokC(k, sc)[0] - x, tokC(k, sc)[1] - y) <= r * sc.cell); };
  // as criaturas saem de fendas em volta do chefe (também a mecânica "Lacaios pela fenda"). pts: onde; sem eles, em volta
  function lacaios(t, mod, n, k, pts) {
    const sc = Store.scene(), c = sc.cell, m = T(mod), ids = []; n = clamp(Math.round(n) || 1, 1, 12); const [X, Y] = tokC(t, sc), R = ((t.size || 1) / 2 + 2.2) * c;
    Store.tx('Lacaios', () => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.4, base = m ? Reforco.foto(m) : { name: 'Lacaio', color: '#a04858', owner: null, lado: 'Inimigo', barVis: 'bar' }, s = Math.max(1, Math.round(base.size || 1)), P = pts && pts[i] ? pts[i] : [X + Math.cos(a) * R, Y + Math.sin(a) * R], alvo = { x: clamp(P[0], c, (sc.cols - 1) * c) - s * c / 2, y: clamp(P[1], c, (sc.rows - 1) * c) - s * c / 2 }, ocup = Store.scene().tokens.some(z => !z.prop && !z.hidden && Math.abs(z.x - alvo.x) < c * 0.9 && Math.abs(z.y - alvo.y) < c * 0.9), [x, y] = ocup ? Reforco.lugares(Store.scene(), alvo, 1, s)[0] : snapTok(sc, alvo.x, alvo.y, s, false);
      delete base.char; delete base.chefe; delete base.ch; delete base.vo; if (!m) base.bars = barDefaults().map((b, j) => (j ? Object.assign({}, b, { on: false }) : Object.assign({}, b, { v: 20, m: 20, on: true }))); const tk = newToken(sc, x, y, Object.assign(base, { id: uid('tk'), name: `${m ? m.name : 'Lacaio'} ${i + 1}`, hidden: true })); Store.add('tokens', tk); ids.push(tk.id); }
      const tn = Store.scene().turn; if (tn.on || tn.list.length) { const antes = new Set(tn.list.map(e => e.id)); Act.turnAdd(ids.map(T)); const q = Store.scene().turn.list.filter(e => !antes.has(e.id)).map(e => e.id); if (q.length) Act.turnRoll(q); } });
    ids.forEach((i, j) => setTimeout(() => { if (T(i)) Entradas.entrar(i, k); }, j * 160)); return ids;
  }
  const FAZ = {      // cada um devolve quanto o próximo espera (ms)
    fala: (t, a) => { if (!a.t) return 0; comC(t.id, Chefe.novoAviso(t, 'fala', tokName(t), a.t), 'Fala do chefe'); return 2600; },
    reacao: (t, a) => (ChefePainel.reagir(t.id, a.b), 1500),
    cartela: (t, a) => { if (!a.t) return 0; comC(t.id, Chefe.novoAviso(t, 'cena', a.t.slice(0, 60)), 'Texto grande'); return 2800; },
    apagao: t => (comC(t.id, Chefe.novoAviso(t, 'apagao', ''), 'Apagar tudo'), 1300),
    som: (t, a) => { Store.tx('Som', () => Store.scn({ momSom: { k: a.b, n: Date.now() } })); return 500; },
    escurece: (t, a) => { const q = TONES.find(x => x.id === a.b); if (q) Store.tx('A hora muda', () => Store.scn({ tone: q.id, light: q.light })); return 700; },
    lembrete: (t, a) => { if (a.t) UI.toast('📌 ' + a.t, { long: true, key: 'ct-lem' }); return 100; },
    cura: (t, a) => { const b = vidaDe(t); if (b) Store.tx('O chefe recupera Vida', () => Store.upd('tokens', t.id, { bars: t.bars.map(x => (x === b ? barWith(x, { v: Math.min(b.m, b.v + Math.round(b.m * a.v / 100)) }) : x)) })); EfeitosMestre.lancar('cura', ...cen(t), { r: 1.5, f: 'circ', semUso: true, semRevelar: true }, null); return 900; },
    escudo: (t, a) => { const b = vidaDe(t); if (b) Store.tx('O chefe ganha escudo', () => Store.upd('tokens', t.id, { bars: t.bars.map(x => (x === b ? barWith(x, { x: barX(x) + a.v }) : x)) })); return 500; },
    forma: (t, a) => { const m = T(a.i); if (!m) return 0; GolpeEsp.kit.manda({ g: 'transforma', a: t.id, c: '#ffffff', ms: 2500, pts: [cen(t)], bat: [[300, 'som'], [1000, 'clarao'], [1050, 'treme']] }); const id = t.id; setTimeout(() => { const k = T(id); if (k) { const c = Store.scene().cell, d = ((m.size || 1) - (k.size || 1)) * c / 2; Store.tx('Outra forma', () => Store.upd('tokens', id, { img: m.img, imgUrl: m.imgUrl, color: m.color, name: m.name, size: m.size, shape: m.shape, x: Math.max(0, k.x - d), y: Math.max(0, k.y - d) })); } }, 1000); return 2300; },
    tam: (t, a) => { const c = Store.scene().cell, d = (a.v - (t.size || 1)) * c / 2; Store.tx('Tamanho do chefe', () => Store.upd('tokens', t.id, { size: a.v, x: Math.max(0, t.x - d), y: Math.max(0, t.y - d) })); return 500; },
    cond: (t, a) => { if (COND_BY_ID[a.b] && !t.conds.includes(a.b)) Store.tx('Condição do chefe', () => Store.upd('tokens', t.id, { conds: t.conds.concat(a.b) })); return 400; },
    limpa: t => (Store.tx('O chefe se livra de tudo', () => Store.upd('tokens', t.id, { conds: [], cinfo: {} })), 400),
    turnos: (t, a) => { Store.tx('Turnos do chefe', () => Store.upd('tokens', t.id, { turns: a.v })); const sc = Store.scene(); if (sc.turn.list.some(e => e.token === t.id)) { if (sc.turn.list.filter(e => e.token === t.id).length < a.v) { const antes = new Set(sc.turn.list.map(e => e.id)); Act.turnAdd([T(t.id)]); const q = Store.scene().turn.list.filter(e => !antes.has(e.id)).map(e => e.id); if (q.length) Act.turnRoll(q); } } return 200; },
    fraq: (t, a) => (comC(t.id, Object.assign({ fraq: a.t || undefined }, a.t ? Chefe.novoAviso(t, 'fraq', 'FRAQUEZA: ' + a.t.toUpperCase()) : null), 'Fraqueza do chefe'), a.t ? 2200 : 100),
    furia: t => { if (!t.chefe.fu) comC(t.id, { fu: { r: 99, txt: '' } }); Chefe.furia(T(t.id)); return 2600; },
    postura: t => { if (t.chefe.po) comC(t.id, { po: Object.assign({}, t.chefe.po, { v: 0, on: undefined }) }); return 100; },
    some: (t, a) => { const id = t.id, D = Entradas.sair(id, a.j || 'p:vazio'); setTimeout(() => { if (T(id)) Entradas.entrar(id, a.j || 'p:vazio'); }, D + 500); return D * 2 + 700; },
    itv: t => { if (!t.chefe.itv) ChefeArena.intervalo(t); return 2200; },
    centro: t => { const sc = Store.scene(), k = GolpeEsp.kit, [x, y] = cen(t); Store.tx('O chefe salta', () => k.anda(t, sc.cols * sc.cell / 2, sc.rows * sc.cell / 2, { x: Math.round(x), y: Math.round(y), nt: Date.now(), k: 'voa', d: 700 })); setTimeout(() => { Marcas.tela('treme'); if (Nuvem.fxTela) Nuvem.fxTela('treme'); }, 700); return 1100; },
    copias: t => (GolpeEsp.fazer({ g: 'copias', a: t.id, c: '#8a5ad8' }), 1200),
    empurra: (t, a) => { const sc = Store.scene(), l = perto(sc, t, (t.size || 1) / 2 + 6), p = cen(t); EfeitosMestre.lancar('onda', ...p, { r: 4, f: 'circ', semUso: true, semRevelar: true }, null); if (l.length) Empurrao.mover(l.map(k => k.id), { q: a.v, dir: null }, p); return 1200; },
    efeito: (t, a) => { if (EfeitosMestre.de(a.b)) EfeitosMestre.lancar(a.b, ...cen(t), { r: a.v, f: 'circ', semUso: true, semRevelar: true }, null); return 1200; },
    zona: (t, a) => { if (!FX.P[a.b]) return 0; const [x, y] = cen(t); Store.tx('Zona do chefe', () => Store.add('effects', { id: uid('fx'), fx: a.b, k: 'circ', x, y, r: a.v, w: 1, rw: 2, rh: 2, ang: 0, dir: 0, pow: 0.8, token: null, leve: true, gm: false, by: null, seed: 1 + Math.floor(Math.random() * 997), dur: 0, dur0: 0, at: null, apply: null })); return 700; },
    portal: (t, a) => { const j = String(a.j || '').replace(/^p:/, ''), o = Portais.op, g = Object.assign({}, o); if (!PORTAIS[j]) return 0; Object.assign(o, { j, r: a.v, mj: 1, co: true }); const [x, y] = cen(t); Portais.abrirEm(x, y, a.v); Object.assign(o, g); return 1500; },
    dom: (t, a) => { const D = DOMINIOS[a.b]; if (!D) return 0; const id = t.id; GolpeEsp.kit.manda({ g: 'cinema', n: 9, a: id, nm: D[0], c: D[1], cin: true, ms: 100, bat: [[0, 'treme']] }); setTimeout(() => { const k = T(id); if (!k) return; const [x, y] = cen(k); Store.tx('Abrir o domínio', () => Store.scn(GolpeEsp.mais.poeDom({ id: uid('do'), a: id, x: Math.round(x), y: Math.round(y), r: a.v, t: a.b, nm: D[0], rg: a.t || '', nt: Date.now() }))); }, 1500); return 2600; },
    objetos: (t, a) => { const sc = Store.scene(), [x, y] = cen(t), R = ((t.size || 1) / 2 + 3.2) * sc.cell; for (let i = 0; i < a.v; i++) { const g = i / a.v * TAU - Math.PI / 2; ChefeArena.porEm(T(t.id), a.b, { x: clamp(x + Math.cos(g) * R, sc.cell, (sc.cols - 1) * sc.cell), y: clamp(y + Math.sin(g) * R, sc.cell, (sc.rows - 1) * sc.cell) }); } return 600; },
    regra: (t, a) => { ArenaRegra.daFase(Number(a.v) || 0); return 1400; },
    arena: (t, a) => { Pacotes.ger(() => Arena.acionarJa(Number(a.v) || 0, true)); return 900; },
    lacaios: (t, a) => { lacaios(t, a.i, a.v, a.j || 'p:infernal'); return 1800; },
    mec: (t, a) => { const m = (t.chefe.mec || []).find(x => x.id === a.i); if (m) ChefeMec.soltar(T(t.id), m); return 400; },
    golpe: (t, a) => { GolpeEsp.comecar({ g: a.b, a: t.id, nm: '', c: '#ff5a5a' }); return 400; },
    conta: (t, a) => (comC(t.id, { cd: { r: rodada(Store.scene()) + a.v, txt: a.t || '' } }, 'Contagem final'), 300),
  };
  const correndo = new Map();
  // os atos, um depois do outro
  function rodar(id, l, i) { i = i || 0; const t = T(id), a = l[i], cena = Store.S.current; if (!t || !t.chefe || !a || !isGM()) { correndo.delete(id); return; } correndo.set(id, l.length - i); let ms = 100; try { ms = FAZ[a.k] ? FAZ[a.k](t, a) || 100 : 0; } catch (e) { console.warn('ato', a.k, e); } setTimeout(() => { if (Store.S.current === cena) rodar(id, l, i + 1); }, ms); }

  /* ---------------- passar de fase, fazer um momento ---------------- */
  function passar(id, para, jaVoltou) {
    const t = T(id); if (!t || !t.chefe || !isGM()) return false; const l0 = linha(t), i = para == null ? l0.i + 1 : para, f = l0.f[i], b = vidaDe(t); if (!f) return false;
    if (f.rn && !jaVoltou) return Mortes.renascer(id, f.rn, () => passar(id, i, true));      // (lote 511) ele cai e se refaz antes de a fase entrar
    Store.tx('Passar para a ' + f.n, () => { poe(id, lt => { lt.ant = { i: lt.i, v: b ? b.v : 0, m: b ? b.m : 0 }; lt.i = i; lt.r = rodada(Store.scene()) || 1; for (const m of lt.f[i].m) delete m.ok; }); const k = T(id), p = { chefe: Object.assign({}, k.chefe, { ri: 0 }, Chefe.novoAviso(k, 'fase', 'FASE ' + (i + 1), f.n !== 'Fase ' + (i + 1) ? f.n : '')) }, vb = vidaDe(k); if (vb && (f.hp > 0 || vb.v <= 0)) { const m = f.hp > 0 ? f.hp : vb.m; p.bars = k.bars.map(x => (x === vb ? Object.assign({}, x, { m, v: m, on: true }) : x)); p.conds = k.conds.filter(c => c !== 'morto' && !FERIDOS.includes(c)); } Store.upd('tokens', id, p); });
    ChefeFx.pulso(id); const cena = Store.S.current; if (f.fx.length) setTimeout(() => { if (Store.S.current === cena) rodar(id, f.fx); }, 2300); UI.toast(`${tokName(t)}: ${f.n}.`, { action: 'Desfazer', run: () => voltar(id), key: 'ct-fase' }); return true;
  }
  function voltar(id) { const t = T(id), l = t && linha(t); if (!l || l.i < 1) return; const a = l.ant && l.ant.i === l.i - 1 ? l.ant : null; Store.tx('Voltar uma fase', () => { poe(id, lt => { lt.i -= 1; delete lt.ant; }); const k = T(id), b = vidaDe(k); if (a && b && a.m > 0) Store.upd('tokens', id, { bars: k.bars.map(x => (x === b ? Object.assign({}, x, { m: a.m, v: Math.max(1, a.v) }) : x)) }); }); const n = T(id), f = fase(n); feitos.add(chave(n, f.id + '>')); UI.toast(`${tokName(t)} voltou para a ${f.n}.`, { key: 'ct-fase' }); }
  function momento(id, mid) { const t = T(id), m = t && fase(t).m.find(x => x.id === mid); if (!m) return; poe(id, lt => { const q = lt.f[lt.i].m.find(x => x.id === mid); if (q) q.ok = 1; }, m.n || 'Momento do chefe'); rodar(id, m.fx); }
  const chave = (t, x) => Store.S.current + ':' + t.id + ':' + linha(t).i + ':' + x;
  // o que está na hora e espera o mestre: [{ k: 'fase' | 'mom', f | m }]
  function pendentes(t, sc) {
    if (!t || !t.chefe) return []; sc = sc || Store.scene(); const l = linha(t, sc), f = l.f[l.i], p = pct(t), b = vidaDe(t), rd = rodada(sc), pas = rd ? rd - (l.r || 1) : 0, out = [], hora = (k, v) => (k === 'zero' ? b && b.m > 0 && b.v <= 0 : k === 'pct' ? p != null && p <= v : k === 'rod' ? rd > 0 && pas >= v : false); if (!f) return out;
    for (const m of f.m) if (!m.ok && hora(m.k, m.v)) out.push({ k: 'mom', m, modo: m.modo }); const px = l.f[l.i + 1]; if (px && hora(px.q.k, px.q.v)) out.push({ k: 'fase', f: px, modo: px.modo }); return out;
  }
  function vigiar(sc) {
    for (const t of sc.tokens) {
      if (!t.chefe || t.prop) continue; const l = pendentes(t, sc); if (!l.length) continue;
      for (const q of l) {
        const k = chave(t, q.k === 'fase' ? fase(t).id + '>' : q.m.id), id = t.id; if (feitos.has(k)) { if (!agendado.has(k) && q.modo === 'auto' && q.k === 'fase' && !correndo.has(id)) { /* voltou de propósito: espera o mestre */ } continue; } feitos.add(k);
        if (q.modo === 'auto') { agendado.add(k); setTimeout(() => { const n = T(id); if (!n || !n.chefe || chave(n, q.k === 'fase' ? fase(n).id + '>' : q.m.id) !== k) return; if (q.k === 'fase') passar(id); else momento(id, q.m.id); }, q.k === 'fase' && q.f.q.k === 'zero' ? 1500 : 200); }
        else UI.toast(q.k === 'fase' ? `${tokName(t)}: está na hora da ${q.f.n}.` : `${tokName(t)}: ${q.m.n || 'momento ' + momTxt(q.m)}.`, { action: q.k === 'fase' ? 'Passar de fase' : 'Fazer', run: () => (q.k === 'fase' ? passar(id) : momento(id, q.m.id)), long: true, key: 'ct-' + (q.k === 'fase' ? 'fase' : q.m.id) });
      }
    }
  }
  // a Vida subiu acima do ponto: ele pode acontecer de novo
  function solta(sc) { for (const t of sc.tokens) if (t.chefe && !t.prop) { const l = linha(t, sc), vivos = new Set(pendentes(t, sc).map(q => chave(t, q.k === 'fase' ? l.f[l.i].id + '>' : q.m.id))), pre = chave(t, ''); for (const k of [...feitos]) if (k.startsWith(pre) && !vivos.has(k)) { feitos.delete(k); agendado.delete(k); } } }
  const marcas = t => { const l = linha(t), f = l.f[l.i], out = f ? f.m.filter(m => m.k === 'pct' && !m.ok).map(m => ({ v: m.v, k: 'm', n: m.n || 'Momento' })) : []; for (let k = l.i + 1; k < l.f.length && l.f[k].q.k === 'pct'; k++) { out.push({ v: l.f[k].q.v, k: 'f', n: l.f[k].n }); if (l.f[k].hp > 0) break; } return out; };

  /* ---------------- o passo "Linha do tempo" do editor ---------------- */
  const est = { id: '', f: 0, m: '', cat: '' };
  function passo(t, K, pintar) {
    const sc = Store.scene(), l = linha(t, sc); if (est.id !== t.id) Object.assign(est, { id: t.id, f: 0, m: '', cat: '' }); est.f = clamp(est.f, 0, l.f.length - 1); const F = l.f[est.f], M = F.m.find(x => x.id === est.m) || null; if (!M) est.m = '';
    const id = t.id, muda = (fn, rot) => { poe(id, fn, rot); pintar(); }, naF = (fn, rot) => muda(lt => fn(lt.f[est.f]), rot), noAlvo = (fn, rot) => naF(f => fn(M ? f.m.find(x => x.id === est.m) : f), rot), vb = vidaDe(t), hpDe = i => { for (let k = i; k >= 0; k--) if (l.f[k].hp > 0) return l.f[k].hp; return vb ? Math.round(vb.m) : 0; };
    const novoMom = (i, v) => { const m = { id: nid(), n: '', k: 'pct', v: clamp(Math.round(v / 5) * 5, 5, 95), modo: 'auto', fx: [] }; est.f = i; est.m = m.id; est.cat = ''; muda(lt => { if (lt.f[i].m.length < MAXM) lt.f[i].m.push(m); }, 'Novo momento'); };
    const pino = (i, o, trilho) => { const pr = l.f[i + 1], eh = o === 'fase', v = eh ? pr.q.v : o.v, on = !eh && est.f === i && est.m === o.id; const b = h('button', { type: 'button', class: 'lt-pino' + (eh ? ' fase' : '') + (on ? ' on' : ''), style: { left: v + '%' }, 'data-pino': eh ? 'fase' : o.id, title: eh ? `${pr.n} começa em ${v}%` : `${o.n || 'Momento'} · ${v}%. Arraste para mudar.`, 'aria-label': (eh ? pr.n : o.n || 'Momento') + ' em ' + v + '%' }, h('span', { text: v + '%' }));
      b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); const r = trilho.getBoundingClientRect(); let n = v, mexeu = false; const mv = x => { n = clamp(Math.round(v + (x.clientX - e.clientX) / r.width * 100), 1, 99); if (Math.abs(x.clientX - e.clientX) > 3) mexeu = true; if (mexeu) { b.style.left = n + '%'; b.firstChild.textContent = n + '%'; } }, up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (eh) { est.f = i + 1; est.m = ''; } else { est.f = i; est.m = o.id; } if (mexeu && n !== v) muda(lt => { if (eh) lt.f[i + 1].q.v = n; else { const q = lt.f[i].m.find(z => z.id === o.id); if (q) q.v = n; } }, 'Linha do tempo'); else pintar(); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); };
      b.onclick = e => { if (e.detail === 0) { if (eh) { est.f = i + 1; est.m = ''; } else { est.f = i; est.m = o.id; } pintar(); } }; return b; };
    const blocos = h('div', { class: 'lt-fila' }, l.f.map((f, i) => { const pr = l.f[i + 1], tr = h('div', { class: 'lt-vida', title: 'Clique na barra para pôr um momento ali' }); tr.onclick = e => { if (e.target !== tr) return; const r = tr.getBoundingClientRect(); novoMom(i, (e.clientX - r.left) / r.width * 100); }; f.m.filter(m => m.k === 'pct').forEach(m => tr.append(pino(i, m, tr))); if (pr && pr.q.k === 'pct') tr.append(pino(i, 'fase', tr));
      return h('div', { class: 'lt-bloco' + (est.f === i && !est.m ? ' on' : '') + (l.i === i ? ' agora' : ''), 'data-fase': i }, i ? h('div', { class: 'lt-seta', text: '→ ' + quandoTxt(f.q).replace('quando a Vida  zerar', 'quando a Vida zerar') }) : h('div', { class: 'lt-seta', text: 'A luta começa' }), h('button', { type: 'button', class: 'lt-nome', id: 'lt-f' + i, onclick: () => { est.f = i; est.m = ''; est.cat = ''; pintar(); } }, h('b', { text: f.n }), h('span', { text: i && !f.hp ? (f.q.k === 'pct' || f.q.k === 'rod' || f.q.k === 'mao' ? 'segue com a mesma Vida' : `Vida ${hpDe(i)}`) : `Vida ${i ? f.hp : hpDe(0)}` }), f.fx.length ? h('i', { text: f.fx.map(a => (ATOS[a.k] || [])[2]).join(' ') }) : null), tr, h('div', { class: 'lt-regua', 'aria-hidden': 'true' }, h('span', { text: '0%' }), h('span', { text: 'cheia' })),
        f.m.filter(m => m.k === 'rod').map(m => h('button', { type: 'button', class: 'lt-rod' + (est.m === m.id ? ' on' : ''), onclick: () => { est.f = i; est.m = m.id; est.cat = ''; pintar(); } }, `⏱ ${m.n || 'Momento'}: ${momTxt(m)}`))); }),
      l.f.length < MAXF ? h('button', { type: 'button', class: 'lt-mais', id: 'lt-mais', onclick: () => { est.f = l.f.length; est.m = ''; est.cat = ''; muda(lt => lt.f.push(nova('Fase ' + (lt.f.length + 1), { hp: hpDe(lt.f.length - 1) || 100 })), 'Nova fase'); } }, '+ Fase') : null);
    // o quadro de baixo: a fase ou o momento escolhido
    const alvo = M || F, num = (pre, v, a, b, s, fn) => h('input', { type: 'number', class: 'in num', id: pre, min: a, max: b, step: s, value: v, onchange: e => fn(clamp(Math.round(Number(e.target.value)) || a, a, b)) });
    const campoAto = (a, i) => { const A = ATOS[a.k], poeA = (c, v) => noAlvo(x => { x.fx[i][c] = v; }, 'O que acontece'); return A[4].map(([tp, c, rot, mn, mx, st]) => { const pre = `lt-a${i}-${c}`; if (tp === 'n') return h('label', { class: 'lt-c' }, h('span', { text: rot }), num(pre, a[c], mn, mx, st, v => poeA(c, v))); if (tp === 'txt') return h('label', { class: 'lt-c larga' }, h('span', { text: rot }), h('input', { class: 'in', id: pre, maxlength: 160, value: a[c] || '', onchange: e => poeA(c, e.target.value.trim()) })); if (tp === 'j') return Entradas.campo(pre, rot, a[c] || '', v => poeA(c, mn && !Entradas.ehP(v) ? 'p:infernal' : v)); if (tp === 'ef') { let ab = false; const cx = h('div', { class: 'efm-aba' }), pi = () => { const e = EfeitosMestre.de(a[c]); cx.replaceChildren(...[h('span', { class: 'lb', text: rot }), h('button', { type: 'button', class: 'btn efm-abre on', id: pre, style: e ? `--ec:${e.cor}` : null, onclick: () => { ab = !ab; pi(); } }, h('span', { class: 'efm-i' }), h('span', { text: e ? e.n : 'Escolher' })), ab ? EfeitosMestre.grade({ pre, sel: () => a[c], aoEscolher: v => poeA(c, v) }) : null].filter(Boolean)); }; pi(); return cx; } const ops = listaDe(tp, t, sc); return h('label', { class: 'lt-c' }, h('span', { text: rot }), ops.length ? K.inSelect(pre, String(a[c] == null ? '' : a[c]), ops, v => poeA(c, tp === 'arena' ? Number(v) : v)) : h('small', { text: tp === 'mec' ? 'Ponha uma mecânica no passo Mecânicas.' : 'Nada para escolher aqui.' })); }); };
    const atos = h('div', { class: 'lt-atos' }, h('b', { class: 'ge-rot', text: M ? 'O que acontece nesse momento' : est.f ? 'O que acontece quando ele passa para esta fase' : 'O que acontece no começo da luta (na Entrada de cinema)' }),
      alvo.fx.length ? alvo.fx.map((a, i) => h('div', { class: 'lt-ato', 'data-ato': a.k }, h('span', { class: 'lt-n', text: String(i + 1) }), h('div', { class: 'lt-ac' }, h('b', { text: `${ATOS[a.k][2]} ${ATOS[a.k][0]}` }), h('div', { class: 'lt-cs' }, campoAto(a, i))), h('div', { class: 'lt-bt' }, i ? h('button', { type: 'button', class: 'btn small ghost', 'aria-label': 'Fazer antes', title: 'Fazer antes', onclick: () => noAlvo(x => { x.fx.splice(i - 1, 0, x.fx.splice(i, 1)[0]); }, 'Ordem') }, '↑') : null, h('button', { type: 'button', class: 'btn small ghost danger', 'aria-label': 'Tirar ' + ATOS[a.k][0], title: 'Tirar', onclick: () => noAlvo(x => { x.fx.splice(i, 1); }, 'Tirar') }, '×')))) : h('p', { class: 'note', text: 'Nada ainda. Escolha embaixo: cada coisa sai depois da outra.' }),
      alvo.fx.length < MAXA ? h('div', { class: 'lt-cat' }, h('div', { class: 'ge-abas' }, GRUPOS.map(g => h('button', { type: 'button', class: 'ge-aba' + (est.cat === g ? ' on' : ''), 'data-lt-g': g, 'aria-expanded': String(est.cat === g), text: '+ ' + g, onclick: () => { est.cat = est.cat === g ? '' : g; pintar(); } }))), est.cat ? h('div', { class: 'cm-cat' }, Object.entries(ATOS).filter(([, A]) => A[3] === est.cat).map(([k, A]) => h('button', { type: 'button', class: 'cm-card', 'data-lt-ato': k, onclick: () => { est.cat = ''; noAlvo(x => x.fx.push(Object.assign({ k }, A[5])), 'O que acontece'); } }, h('span', { class: 'cm-ic', text: A[2] }), h('b', { text: A[0] }), h('small', { text: A[1] })))) : null) : null);
    const modo = K.field('E aí o site…', K.seg('lt-modo', alvo.modo, [['aviso', 'Me pergunta antes'], ['auto', 'Faz sozinho']], v => noAlvo(x => { x.modo = v; }, 'Sozinho ou pergunta')), 'stack');
    const det = M ? [
      h('div', { class: 'lt-tit' }, h('b', { text: 'Momento da ' + F.n }), h('button', { type: 'button', class: 'btn small ghost danger', id: 'lt-tira-m', text: 'Tirar este momento', onclick: () => { const m = est.m; est.m = ''; naF(f => { f.m = f.m.filter(x => x.id !== m); }, 'Tirar momento'); } })),
      h('div', { class: 'cm-linha2' }, K.field('Nome (opcional)', h('input', { class: 'in', id: 'lt-m-n', maxlength: 40, value: M.n || '', placeholder: 'ex.: Ele chama os lobos', onchange: e => noAlvo(x => { x.n = e.target.value.trim(); }, 'Nome do momento') }), 'stack'), K.field('Quando?', K.seg('lt-m-k', M.k, [['pct', 'Na Vida em %'], ['rod', 'Depois de rodadas']], v => noAlvo(x => { x.k = v; x.v = v === 'pct' ? 50 : 2; }, 'Quando')), 'stack'), K.field(M.k === 'pct' ? 'Vida (%)' : 'Rodadas', num('lt-m-v', M.v, 1, 99, 1, v => noAlvo(x => { x.v = v; }, 'Quando')), 'stack')), modo, atos] : [
      h('div', { class: 'lt-tit' }, h('b', { text: F.n }), est.f && l.f.length > 1 && l.i < est.f ? h('button', { type: 'button', class: 'btn small ghost danger', id: 'lt-tira-f', text: 'Tirar esta fase', onclick: () => { const i = est.f; est.f = i - 1; muda(lt => { lt.f.splice(i, 1); }, 'Tirar fase'); } }) : null),
      h('div', { class: 'cm-linha2' }, K.field('Nome', h('input', { class: 'in', id: 'lt-f-n', maxlength: 40, value: F.n, onchange: e => naF(f => { f.n = e.target.value.trim() || 'Fase ' + (est.f + 1); }, 'Nome da fase') }), 'stack'),
        est.f ? K.field('Vida desta fase', h('div', { class: 'row' }, K.seg('lt-f-hpk', F.hp ? 'n' : 'm', [['n', 'Barra nova'], ['m', 'A mesma']], v => naF(f => { f.hp = v === 'n' ? hpDe(est.f - 1) || 100 : 0; }, 'Vida da fase')), F.hp ? num('lt-f-hp', F.hp, 1, 99999, 1, v => naF(f => { f.hp = v; }, 'Vida da fase')) : null), 'stack')
          : K.field('Vida desta fase', num('lt-f-hp', hpDe(0) || 200, 1, 99999, 1, v => { Store.tx('Vida do chefe', () => { const k = T(id), b = vidaDe(k); if (b) Store.upd('tokens', id, { bars: k.bars.map(x => (x === b ? Object.assign({}, x, { m: v, v: b.v >= b.m ? v : Math.min(b.v, v), on: true }) : x)) }); }); pintar(); }), 'stack')),
      est.f ? K.field('Quando esta fase começa?', K.seg('lt-f-q', F.q.k, [['zero', 'Quando a Vida zerar'], ['pct', 'Quando a Vida chegar em…'], ['rod', 'Depois de rodadas'], ['mao', 'Quando eu apertar']], v => naF(f => { f.q = { k: v, v: v === 'pct' ? 50 : v === 'rod' ? 3 : 0 }; if (v === 'pct' && f.hp) f.hp = 0; }, 'Quando a fase começa')), 'stack') : null,
      est.f ? Mortes.campoVolta(t, F, v => naF(f => { f.rn = v || undefined; }, 'Como ele volta')) : null,
      est.f && (F.q.k === 'pct' || F.q.k === 'rod') ? K.field(F.q.k === 'pct' ? `Vida da ${l.f[est.f - 1].n} em (%)` : 'Quantas rodadas', num('lt-f-v', F.q.v, 1, 99, 1, v => naF(f => { f.q.v = v; }, 'Quando a fase começa'))) : null, est.f ? modo : null, atos,
      K.field('Golpes desta fase (um por linha)', h('textarea', { class: 'in', id: 'lt-f-r', rows: 3, placeholder: 'Garras em quem estiver perto\nRugido', text: F.rot.join('\n'), onchange: e => naF(f => { f.rot = e.target.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12); }, 'Golpes da fase') }), 'stack')];
    return [h('p', { class: 'cm-ajuda', text: 'A luta, da esquerda para a direita. Cada caixa é uma fase. Clique na barra vermelha para pôr um momento naquele ponto da Vida. Arraste o pino para mudar.' }), blocos, h('div', { class: 'lt-det', id: 'lt-det' }, det.filter(Boolean)), K.toggle('lt-vf', !!t.chefe.vf, x => { comC(id, { vf: x ? 1 : undefined }); pintar(); }, 'Os jogadores veem quantas fases ele tem')];
  }
  return { ATOS, linha, fase, proxima, numero, levanta, pct, poe, passar, voltar, momento, pendentes, vigiar, solta, marcas, rodar, lacaios, passo, quandoTxt, momTxt, atoTxt, est, FAZ, correndo };
})();
