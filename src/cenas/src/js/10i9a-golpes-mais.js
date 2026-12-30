/* ---------------------------------------------------------------
   10i9a. OS GOLPES ESPECIAIS, SEGUNDA LEVA (lote 455): os 12 do Dalmo de 25/12. O GolpeEsp (10i9b) chama GolpeMais(k) com as
   ferramentas dele (k) e recebe: fazer (um por golpe), linhas (o painel), estado (o que o painel olha), vigia e tela (as cartelas).
   · Na cena: sc.gps (correntes, duelo, laminas, punho), sc.doms (os domínios, um por pessoa; com f, w e h, uma região do mapa) e sc.quedas (os golpes do céu, que caem na rodada seguinte).
   · No token: t.sus (o último suspiro liberado pelo mestre), t.brilho (a aura da transformação) e t.cop (o verdadeiro entre as
     cópias: só o mestre recebe). As cópias são o Clone (lote 8); a transformação é a condição Transformado (lote 188).
   --------------------------------------------------------------- */
const DOMINIOS = {
  // [nome, cor, chão, chão 2]; o desenho de cada um: 10i9e
  sombra: ['Sombras', '#8a5ad8', '#17122a', '#251c42'], sangue: ['Sangue', '#e04848', '#2c0d12', '#4a141c'], fogo: ['Fogo', '#ff8a3a', '#2a1410', '#52220f'], gelo: ['Gelo', '#8fd8ff', '#1c3a58', '#2f5f86'],
  estrelas: ['Estrelas', '#9fb4ff', '#0b1030', '#161f52'], laminas: ['Cemitério de lâminas', '#d8c08a', '#4a3a26', '#604c32'], jardim: ['Jardim', '#7fe08a', '#17381f', '#24552d'], templo: ['Templo dourado', '#ffd76a', '#3a2f16', '#57471f'],
  // (lote 460)
  palco: ['Palco de marionetes', '#e84a5a', '#5a3820', '#6e4628'], desenho: ['Desenho animado', '#ffcf2e', '#ffe98a', '#ffb52e'], inferno: ['Inferno', '#ff5a1a', '#1c0a08', '#3a120a'], oceano: ['Fundo do mar', '#4ad8e8', '#0c2c4c', '#124068'],
  ceu: ['Acima das nuvens', '#bfe4ff', '#6fb0e8', '#8cc4f2'], relogio: ['Relógio do tempo', '#22d8ee', '#0c1e28', '#143240'], xadrez: ['Tabuleiro de xadrez', '#f0e8d8', '#2a2630', '#d8ccb4'], teia: ['Ninho de aranha', '#d8d8e8', '#1a1620', '#262030'],
  neon: ['Cidade de neon', '#ff3ad8', '#0e0a1e', '#16102e'], ossos: ['Vale dos ossos', '#e8dcc0', '#3a322c', '#4c4238'], cerejeira: ['Cerejeiras', '#ff9ac8', '#4a6a44', '#587c50'], tempestade: ['Olho da tempestade', '#8ab8ff', '#20283a', '#2c3850'],
  cristal: ['Caverna de cristal', '#c08aff', '#241a3a', '#33264e'], areia: ['Mar de areia', '#ffd08a', '#c89a5c', '#d8ac6c'], lua: ['Lua de sangue', '#e04848', '#30060c', '#4a0a12'],
};
// ideias de regra para o Bruno se inspirar: [nome, tema, regra]
const REGRAS_DOMINIO = [
  ['Ninguém foge', 'sombra', 'Quem tentar sair volta para dentro e leva dano tier I.'], ['Golpe certo', 'laminas', 'Os golpes de quem abriu o domínio sempre acertam.'], ['Só no braço', 'sangue', 'Ninguém usa magia aqui dentro. Só golpe de arma.'],
  ['Um contra um', 'templo', 'Só quem abriu o domínio e o alvo podem se atacar. Os outros assistem.'], ['Nada de mentira', 'templo', 'Quem mentir aqui dentro leva dano tier II.'], ['Dor dividida', 'sangue', 'Quem causa dano também leva metade dele.'],
  ['Corpo pesado', 'gelo', 'Todos andam só 1 quadrado por turno, menos quem abriu o domínio.'], ['Breu', 'sombra', 'Ninguém enxerga além de 2 quadrados, menos quem abriu o domínio.'], ['Pagar com sangue', 'sangue', 'Toda habilidade custa Vida no lugar da barra.'],
  ['Ferida aberta', 'fogo', 'Nenhuma cura funciona aqui dentro.'], ['Jogo da sorte', 'estrelas', 'No começo do turno, cada um rola 1d6. Com 1, perde a vez. Com 6, age duas vezes.'], ['Contagem final', 'estrelas', 'Depois de 3 rodadas, todos os inimigos aqui dentro levam dano tier V.'],
  ['Raízes', 'jardim', 'Quem terminar o turno sem andar fica preso.'], ['Chão em brasa', 'fogo', 'Quem começar o turno no chão leva dano tier I.'],
];
const GolpeMais = k => {
  const setTimeout = (fn, ms) => window.setTimeout(Previa.prende(fn), ms);      // (lote 467) cada relógio lembra de qual golpe ele é
  const { T, cen, raio, manda, poe, leva, anda, vo, joga, pousa, marcas, junto, toast, comecar, gp, encerrar } = k, K = () => Arremesso.kit, num = v => typeof v === 'number' && isFinite(v), HEX = /^#[0-9a-f]{6}$/i;
  const sc0 = () => Store.scene(), aqui = fn => { const c = Store.S.current; return () => { if (Store.S.current === c) fn(); }; }, daqui = (ms, fn) => setTimeout(aqui(fn), ms), perna = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /* ---------------- o que é guardado ---------------- */
  const limpaEx = e => (e && typeof e === 'object' && (e.fios || e.gig || e.hol) ? { ex: { fios: e.fios ? 1 : 0, gig: e.gig ? 1 : 0, hol: String(e.hol || '').slice(0, 40) } } : null);
  const limpaDom = v => (v && typeof v === 'object' && num(v.x) && num(v.y) && DOMINIOS[v.t] ? Object.assign({ id: String(v.id || 'd').slice(0, 30), a: String(v.a || '').slice(0, 40), x: v.x, y: v.y, r: v.r > 14 ? 99 : clamp(Number(v.r) || 5, 2, 14), t: v.t, nm: String(v.nm || 'Domínio').slice(0, 40), rg: String(v.rg || '').slice(0, 300), mr: v.mr === 0 ? 0 : 1, nt: Number(v.nt) || 0 }, limpaEx(v.ex), num(v.w) && num(v.h) && v.w > 0 && v.h > 0 ? { f: v.f === 'oval' ? 'oval' : 'ret', w: clamp(Math.round(v.w), 2, 200), h: clamp(Math.round(v.h), 2, 200), r: 5 } : null) : null);
  const limpaDoms = l => { l = [].concat(l || []).map(limpaDom).filter(Boolean).slice(-6); return l.length ? l : null; }, doms = () => (sc0() && sc0().doms) || [];
  const poeDom = d => { d = limpaDom(d); const l = doms(); return { doms: limpaDoms(l.some(q => q.id === d.id) ? l.map(q => (q.id === d.id ? d : q)) : l.filter(q => q.a !== d.a).concat(d)) }; };      // (lote 467) um domínio por pessoa; o novo dela troca o antigo
  // a caixa entre dois cliques, em quadrados inteiros, de no mínimo 2 por 2
  function caixaDe(x0, y0, x1, y1) { const sc = sc0(), c = sc.cell, um = (a, b, m) => { let p = clamp(Math.floor(Math.min(a, b) / c + 0.001), 0, m - 2), q = clamp(Math.ceil(Math.max(a, b) / c - 0.001), 2, m); if (q - p < 2) q = p + 2; return [p, q - p]; }, [X, w] = um(x0, x1, sc.cols), [Y, hh] = um(y0, y1, sc.rows); return { x: (X + w / 2) * c, y: (Y + hh / 2) * c, w, h: hh }; }
  const limpaCeu = v => (v && typeof v === 'object' && num(v.x) && num(v.y) ? { id: String(v.id || 'c').slice(0, 30), a: String(v.a || '').slice(0, 40), x: v.x, y: v.y, r: clamp(Number(v.r) || 3, 1, 8), c: HEX.test(v.c || '') ? v.c : '#ff8a3a', nm: String(v.nm || '').slice(0, 40), rd: Math.max(0, Math.round(Number(v.rd) || 0)), mj: v.mj ? 1 : 0, nt: Number(v.nt) || 0 } : null);      // mj: os jogadores veem a sombra (lote 466)

  /* ---------------- a tela (as cartelas de DOM, em cada aparelho) ---------------- */
  function tela(s) {
    const st = document.getElementById('stage') || document.body;
    if (s.g === 'chuva') {      // o contador de acertos
      for (const e of document.querySelectorAll('.gc-conta')) e.remove(); const b = h('b', { text: '0' }), e = h('div', { class: 'gc-conta', role: 'status', style: { '--gc': s.c } }, b, h('span', { text: 'ACERTOS' })), t0 = performance.now() + 220, D = 2350; st.append(e);
      const f = () => { if (!e.isConnected) return; const u = clamp((performance.now() - t0) / D, 0, 1); b.textContent = String(Math.max(1, Math.round(s.n * u))); if (u < 1) setTimeout(f, 60); }; f(); setTimeout(() => { e.classList.add('sai'); setTimeout(() => e.remove(), 300); }, 3600);
    }
    if (s.g === 'duelo') {      // a tela dividida, com os dois rostos
      const a = T(s.a), b = T(s.b); if (!a || !b) return; for (const e of document.querySelectorAll('.gc-duelo')) e.remove();
      const lado = (t, cl, c) => h('div', { class: 'gd-l ' + cl, style: { '--gc': c } }, h('div', { class: 'gc-riscos', 'aria-hidden': 'true' }), h('div', { class: 'gc-cara' }, UI.kit.tokenAvatar(t, 210)), h('b', { text: tokName(t) }));
      const e = h('div', { class: 'gc-duelo', role: 'status', onclick: () => e.remove() }, lado(a, 'e', s.c), lado(b, 'd', s.c2), h('div', { class: 'gd-v', text: s.nm || 'Duelo final' })); st.append(e); setTimeout(() => { e.classList.add('sai'); setTimeout(() => e.remove(), 300); }, 2500);
    }
  }

  /* ---------------- fazer: { pl, sc, a, b, c, base, nome, cor, D, depois, ax, ay, bx, by } ---------------- */
  const longe = (b, x, y, ox, oy, q, emp) => { if (emp && emp.q != null) return Empurrao.destino(b, x, y, emp, [ox, oy]); const sc = sc0(), c = sc.cell, L = Math.hypot(x - ox, y - oy) || 1, s = raio(b); return K().atePara(sc, x, y, clamp(x + (x - ox) / L * q * c, s, sc.cols * c - s), clamp(y + (y - oy) / L * q * c, s, sc.rows * c - s)); };
  const inicia = (o, v, extra) => { const id = uid('gp'); Previa.foca(id); if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema', cin: true })); o.depois(0, () => { if (!T(o.a.id) || (o.b && !T(o.b.id))) return; poe(o.nome, Object.assign({ id, k: o.pl.g, a: o.a.id, b: o.b ? o.b.id : '', n: 0, c: o.cor, c2: o.base.c2, nm: o.pl.nm }, v)); if (extra) extra(); }); return o.D + 600; };
  const fazer = {
    chuva(o) {
      const { a, b, D, bx, by } = o, n = 30 + Math.floor(Math.random() * 40), [x, y] = junto(a, b), f = longe(b, bx, by, o.ax, o.ay, 3, o.pl.emp);
      manda(Object.assign(o.base, { n, ms: 3300, pts: [[bx, by]], bat: [[220, 'treme'], [600, 'som'], [1000, 'treme'], [1400, 'som'], [1800, 'treme'], [2200, 'som'], [2600, 'clarao'], [2680, 'treme']] }));
      Store.tx(o.nome, () => { anda(a, x, y, vo(o.ax, o.ay, 'reto', D + 220, { e: D })); anda(b, f.x, f.y, vo(bx, by, o.pl.emp && o.pl.emp.q === 0 ? 'reto' : 'rola', D + 3050, { e: D + 2600 })); });
      o.depois(3050, () => { pousa(T(b.id), Object.assign(f, { x0: bx, y0: by })); leva(o.nome, a.id, 4, [b], { [b.id]: `${n} acertos` }, undefined, { jv: 1 }); }); return D + 3050;
    },
    contra(o) {      // a defende e devolve; b ataca, para a um dedo do rosto e volta voando
      const { a, b, D, ax, ay, bx, by } = o, [x, y] = junto(b, a), f = longe(b, x, y, ax, ay, 5, o.pl.emp), T1 = 180, T2 = 1300, T3 = 1900;
      manda(Object.assign(o.base, { ms: 2500, pts: [[bx, by], [x, y], [f.x, f.y], [ax, ay]], bat: [[180, 'som'], [1300, 'clarao'], [1340, 'treme'], [1900, 'treme']] }));
      Store.tx(o.nome, () => anda(b, f.x, f.y, vo(bx, by, 'reto', D + T3, { e: D, m: [Math.round(x), Math.round(y), T1 / T3, T2 / T3] })));
      o.depois(T3, () => { pousa(T(b.id), Object.assign(f, { x0: x, y0: y })); leva(o.nome, a.id, 4, [b], { [b.id]: 'leva o próprio golpe de volta' }, undefined, { jv: 1 }); }); return D + T3;
    },
    duelo(o) { if (o.pl.cin) o.pl.cin = false; manda(Object.assign({}, o.base, { g: 'duelo', cin: false, ms: 100 })); Previa.foca(''); daqui(2500, () => { if (T(o.a.id) && T(o.b.id)) poe(o.nome, { id: uid('gp'), k: 'duelo', a: o.a.id, b: o.b.id, c: o.cor, c2: o.base.c2, nm: o.pl.nm }); }); return 2500; },
    correntes(o) { const tem = o.b.conds.includes('preso'); return inicia(o, { p: tem ? 0 : 1, l: [] }, () => { if (!tem) Store.tx('Preso nas correntes', () => { const b = T(o.b.id); Store.upd('tokens', b.id, { conds: b.conds.concat('preso') }); }); K().treme(); }); },
    laminas(o) { return inicia(o, { n: 8, h: {} }); },
    punho(o) {
      if (o.b && o.b.id !== o.a.id) return inicia(o, {});
      const { pl, c, sc, a, D } = o, r = clamp(Number(pl.r) || 3, 1, 6) * 0.8, l = K().noCirculo(sc, pl.x, pl.y, r * c, [a.id]);
      manda(Object.assign(o.base, { r, ms: 1700, pts: [[pl.x, pl.y]], bat: [[520, 'treme'], [700, 'treme']] })); o.depois(620, () => marcas([['cratera', pl.x, pl.y, r * c * 0.85]], 'O punho marca o chão')); o.depois(1000, () => leva(o.nome, a.id, 4, l, null, undefined, { org: [pl.x, pl.y] })); return D + 1000;
    },
    esfera(o) {
      const { pl, sc, c, a, D } = o, r = clamp(Number(pl.r) || 3, 2, 6) + 1, X = pl.x, Y = pl.y, l = K().noCirculo(sc, X, Y, r * c, [a.id]), T1 = 1300, T2 = 1750, T3 = 2300;
      const leves = sc.tokens.filter(t => t.prop && Marcas.LEVE.has(t.prop) && !t.armd && !t.locked && Math.hypot(...[0, 1].map(i => cen(t)[i] - [X, Y][i])) <= r * c).slice(0, 14);
      manda(Object.assign(o.base, { r, ms: 2700, pts: [[X, Y]], bat: [[300, 'som'], [1750, 'clarao'], [1790, 'treme'], [2050, 'treme']] }));
      if (leves.length) Store.tx(o.nome, () => Marcas.registrar(sc, X, Y, { vol: { t: leves.map(t => [t.id, t.x, t.y, t.rot || 0]) } }));      // (para o Restaurar)
      Store.tx(o.nome, () => l.filter(t => !pl.emp || !pl.emp.ids || pl.emp.ids.includes(t.id)).concat(leves).forEach((t, i) => { const [x, y] = cen(t), g = Math.atan2(y - Y, x - X) + 0.6, m = [X + Math.cos(g) * c * 0.45, Y + Math.sin(g) * c * 0.45], f = longe(t, m[0], m[1], X, Y, r * 0.8 + (i % 3) * 0.4, t.prop ? null : pl.emp); anda(t, f.x, f.y, vo(x, y, 'reto', D + T3, { e: D, m: [Math.round(m[0]), Math.round(m[1]), T1 / T3, T2 / T3] })); }));
      o.depois(T3, () => { marcas([['cratera', X, Y, c * Math.max(1.4, r * 0.55)]], 'A esfera marca o chão'); leva(o.nome, a.id, 4, l, null, undefined, { jv: 1 }); }); return D + T3;
    },
    ceu(o) { const { pl, a } = o; if (pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' })); const tn = o.sc.turn; o.depois(0, () => { Store.tx(o.nome, () => Store.scn({ quedas: limpaQuedas((Store.scene().quedas || []).concat({ id: uid('cu'), a: a.id, x: Math.round(pl.x), y: Math.round(pl.y), r: clamp(Number(pl.r) || 3, 1, 6), c: o.cor, nm: pl.nm, mj: pl.mj === 0 ? 0 : 1, rd: tn && tn.on ? tn.round || 1 : 0, nt: Date.now() })) })); toast(tn && tn.on ? `Cai sozinho na próxima vez de ${tokName(a)}, ou quando você mandar.` : 'Cai quando você mandar, na faixa embaixo do mapa.', { long: true }); }); return o.D + 300; },
    copias(o) {
      const { a, ax, ay, D } = o; if (a.clone || sc0().tokens.some(t => t.clone === a.id)) { toast(`${tokName(a)} já tem cópias.`); return 0; } if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' }));
      o.depois(0, () => { const q = Act.cloneCriar(T(a.id), 4, 2, true); if (!q.n) return toast('Não há espaço livre em volta para as cópias.'); manda({ g: 'copias', a: '', c: o.cor, ms: 1000, pts: [[ax, ay]], bat: [[0, 'som']] }); Store.tx('As cópias se espalham', () => { for (const t of sc0().tokens) if (t.id === a.id || t.clone === a.id) { const p = { vo: vo(ax, ay, 'reto', 420) }; if (t.id === a.id) p.cop = 1; Store.upd('tokens', t.id, p); } }); toast('Só você vê a coroa em cima do verdadeiro.', { long: true }); }); return D + 500;
    },
    espirito(o) { if (Espiritual.voltar(o.a.id)) return 400; o.paga(); if (o.pl.cin) manda(Object.assign({}, o.base, { g: 'cinema' })); o.depois(0, () => { if (T(o.a.id)) Espiritual.abrir(o.a.id, o.pl.r); }); return o.D + 900; },      // (lote 475)
    alma(o) { if (!Mundo.par(o.a)) o.paga(); Mundo.alma(o.a.id); return 600; },      // (lote 481)
    puxaesp(o) { Mundo.puxar(o.b.id, 3); return 900; },
    transforma(o) { telaForma(o.a, x => { o.paga(); manda(Object.assign(o.base, { ms: 2500, pts: [[o.ax, o.ay]], bat: [[300, 'som'], [1000, 'clarao'], [1050, 'treme']] })); o.depois(1000, () => { const t = T(o.a.id); if (!t) return; HabAcao.vestir(t, { id: 'ge', nome: o.pl.nm || 'Transformação' }, x.url, { t: 0, tam: x.tam || t.size }); Store.tx('A aura da forma', () => Store.upd('tokens', t.id, { brilho: o.cor })); }); }); return 0; },
    dominio(o) { const dm = o.pl.dom; telaDominio(o.a, o.pl.nm, null, v => { o.paga(); manda(Object.assign({}, o.base, { g: 'cinema', n: 9, cin: true, nm: v.nm, c: DOMINIOS[v.t][1], bat: [[0, 'treme']] })); daqui(1500, () => { if (!T(o.a.id)) return; const [x, y] = cen(T(o.a.id)); Store.tx('Abrir o domínio', () => Store.scn(poeDom(Object.assign({ id: uid('do'), a: o.a.id, x: Math.round(x), y: Math.round(y), nt: Date.now() }, v)))); }); }, dm && dm.t, dm); return 0; },
    // (lote 467) o domínio numa região do mapa, longe de quem faz: os dois cliques são os cantos
    regiao(o) { const dm = o.pl.dom, pl = o.pl; if (!num(pl.x0) || !num(pl.y0)) return 0; const q = caixaDe(pl.x0, pl.y0, pl.x, pl.y); telaDominio(o.a, pl.nm, null, v => { o.paga(); manda(Object.assign({}, o.base, { g: 'cinema', n: 9, cin: true, nm: v.nm, c: DOMINIOS[v.t][1], bat: [[0, 'treme']] })); daqui(1500, () => { if (!T(o.a.id)) return; manda({ g: 'impacto', a: '', b: '', c: DOMINIOS[v.t][1], r: Math.min(5, Math.min(q.w, q.h) / 2 + 0.6), ms: 1200, pts: [[q.x, q.y]], bat: [[0, 'clarao'], [40, 'treme']] }); Store.tx('Abrir o domínio', () => Store.scn(poeDom(Object.assign({ id: uid('do'), a: o.a.id, nt: Date.now() }, v, q)))); }); }, dm && dm.t, dm, q); return 0; },
    suspiro(o) { libera(o.a.id); return 1; },
    golpefinal(o) {
      const { a, b, ax, ay, bx, by, c } = o, E = k.CIN, L = Math.hypot(bx - ax, by - ay) || 1, m = raio(a) + raio(b) + c * 0.3, f = K().atePara(o.sc, bx, by, bx + (bx - ax) / L * m, by + (by - ay) / L * m);
      manda(Object.assign(o.base, { cin: true, nm: o.pl.nm || 'Último suspiro', ms: 2600, pts: [[ax, ay], [f.x, f.y], [bx, by]], bat: [[0, 'som'], [450, 'som'], [900, 'som'], [1300, 'clarao'], [1340, 'treme']] }));
      Store.tx('Último suspiro', () => { Store.upd('tokens', a.id, { sus: undefined }); anda(a, f.x, f.y, vo(ax, ay, 'reto', E + 1300, { e: E + 1130 })); });
      daqui(E + 2300, () => { const t = T(a.id); if (t && !t.conds.includes('caido')) Store.tx('Cai depois do golpe', () => Store.upd('tokens', t.id, { conds: t.conds.concat('caido') })); leva(o.pl.nm || 'Último suspiro', a.id, 5, [b]); }); return E + 2300;
    },
  };

  /* ---------------- o último suspiro ---------------- */
  function libera(id) { const t = T(id); if (!t || !isGM()) return; Store.tx('Liberar o último suspiro', () => Store.upd('tokens', id, { sus: 1 })); toast(`Último suspiro liberado para ${tokName(t)}.`, { action: 'Desfazer', run: Tools.undo }); }
  const vidas = new Map();
  function vigia(e) {
    const sc = sc0(); if (!sc || !isGM() || (e && e.undo)) return; const tn = sc.turn, cur = tn && tn.on ? tn.list.find(x => x.id === tn.cur) : null;
    for (const t of sc.tokens) { if (t.prop || !t.owner || t.clone) continue; const b = barraDaVida(t.bars || []), v = b ? Number(b.v) : null, ant = vidas.get(t.id); vidas.set(t.id, v); if (ant > 0 && v != null && v <= 0 && !t.sus) toast(`${tokName(t)} caiu.`, { key: 'gesp-sus', long: true, action: 'Liberar o último suspiro', run: () => libera(t.id) }); }
    for (const u of sc.quedas || []) if (cur && (cur.token === u.a || (cur.toks || []).includes(u.a)) && u.rd > 0 && (tn.round || 1) > u.rd && !indo.has(u.id)) { const id = u.id; indo.add(id); daqui(900, () => { indo.delete(id); if (acha(id)) decideCai(id); }); }
  }

  /* ---------------- o que acontece durante ---------------- */
  const indo = new Set(), limpaQuedas = l => { l = [].concat(l || []).map(limpaCeu).filter(Boolean).slice(-10); return l.length ? l : null; }, acha = id => { const l = sc0().quedas || []; return id ? l.find(q => q.id === id) : l[l.length - 1]; }, tiraQueda = id => Store.scn({ quedas: limpaQuedas((sc0().quedas || []).filter(q => q.id !== id)) });
  function cai(id) {
    const u = acha(id), c = sc0().cell; if (!u || !isGM()) return; const a = T(u.a), l = K().noCirculo(sc0(), u.x, u.y, u.r * c, a ? [a.id] : []);
    manda({ g: 'ceu', a: '', c: u.c, r: u.r, ms: 1900, pts: [[u.x, u.y]], bat: [[620, 'clarao'], [660, 'treme'], [950, 'treme']] }); daqui(620, () => { if (!acha(u.id)) return; Store.tx('O golpe do céu cai', () => tiraQueda(u.id)); marcas([['cratera', u.x, u.y, u.r * c * 0.85]], 'O golpe do céu marca o chão'); }); daqui(1200, () => leva(u.nm || 'Golpe do céu', u.a, 5, l, null, undefined, { org: [u.x, u.y] }));
  }
  function fimDuelo(ven) {
    const g = gp(); if (!g || g.k !== 'duelo' || !isGM()) return; const a = T(g.a), b = T(g.b), v = ven === 'a' ? a : b, p = ven === 'a' ? b : a, [ax, ay] = cen(a), [bx, by] = cen(b), c = sc0().cell, L = Math.hypot(bx - ax, by - ay) || 1, m = c * 0.6, ux = (bx - ax) / L, uy = (by - ay) / L, fa = K().atePara(sc0(), ax, ay, bx + ux * m, by + uy * m), fb = K().atePara(sc0(), bx, by, ax - ux * m, ay - uy * m), P = ven === 'a' ? [[ax, ay], [fa.x, fa.y], [fb.x, fb.y]] : [[bx, by], [fb.x, fb.y], [fa.x, fa.y]];
    manda({ g: 'duelofim', a: v.id, b: p.id, c: ven === 'a' ? g.c : g.c2, c2: ven === 'a' ? g.c2 : g.c, ms: 2500, pts: P, bat: [[120, 'som'], [1500, 'clarao'], [1540, 'treme']] });
    Store.tx('O duelo termina', () => { Store.scn(k.semGp()); anda(a, fa.x, fa.y, vo(ax, ay, 'reto', 240)); anda(b, fb.x, fb.y, vo(bx, by, 'reto', 240)); }); daqui(2000, () => leva(g.nm || 'Duelo final', v.id, 5, [p], { [p.id]: `${tokName(v)} fica de pé` }, undefined, { sd: 1 }));
  }
  function puxa(id) { const g = gp(); if (!g || g.k !== 'correntes' || !isGM() || id === g.b || g.l.includes(id)) return; if (g.l.length >= 4) return toast('Já são 4 puxando.'); const b = T(g.b); poe('Puxar a corrente', Object.assign({}, g, { l: g.l.concat(id), n: g.n + 1 })); manda({ g: 'pulso', a: b.id, c: g.c, n: 2, ms: 500, bat: [[0, 'treme']] }); }
  function soltaCorrente(arranca) {
    const g = gp(); if (!g || g.k !== 'correntes' || !isGM()) return; const b = T(g.b), [x, y] = cen(b);
    Store.tx(arranca ? 'Arrancar as correntes' : 'Soltar as correntes', () => { Store.scn(k.semGp()); if (g.p) Store.upd('tokens', b.id, { conds: b.conds.filter(q => q !== 'preso') }); }); if (!arranca) return;
    manda({ g: 'impacto', a: g.a, b: b.id, c: g.c, r: 1.4 + g.l.length * 0.25, ms: 1000, pts: [[x, y]], bat: [[0, 'clarao'], [60, 'treme']] }); daqui(400, () => leva(g.nm || 'Correntes do chão', g.a, 1 + g.l.length, [b], { [b.id]: g.l.length ? perna(g.l.length, 'aliado puxou', 'aliados puxaram') : '' }));
  }
  // (lote 467) a disputa antes: na queda do golpe do céu, e na primeira lâmina que vai em cada um
  function decideCai(id) { const u = acha(id); if (!u || !isGM()) return; const l = K().noCirculo(sc0(), u.x, u.y, u.r * sc0().cell, T(u.a) ? [u.a] : []); Previa.pede({ nome: u.nm || 'Golpe do céu', de: u.a, ids: l.map(t => t.id), cancela: () => {}, ok: r => { Previa.desvia(r.fora, [u.x, u.y], 500); cai(u.id); } }); }
  function decideLamina(x, y) { const g = gp(), sc = sc0(); if (!g || g.k !== 'laminas') return; Previa.umaVez(g.id, { nome: g.nm || 'Mil lâminas', de: g.a, ids: K().noCirculo(sc, x, y, sc.cell * 0.35, [g.a]).slice(0, 1).map(t => t.id), ok: (r, f) => { Previa.desvia(f, T(g.a) ? cen(T(g.a)) : null, 330); lamina(x, y); } }); }
  function lamina(x, y) {
    const g = gp(), sc = sc0(); if (!g || g.k !== 'laminas' || !isGM() || !(g.n > 0)) return; const a = T(g.a), [ax, ay] = cen(a), se = Escudos.entre([ax, ay], [x, y]); if (se) { x = se.x; y = se.y; daqui(330, () => Escudos.bateu({ e: se.e.id, x, y, an: se.an, tp: 2, c: g.c, nome: 'A lâmina', de: a.id, dn: 2 })); } const q = se ? null : K().noCirculo(sc, x, y, sc.cell * 0.35, [a.id])[0], hs = Object.assign({}, g.h); if (q) hs[q.id] = (hs[q.id] || 0) + 1;
    manda({ g: 'lamina', a: a.id, c: g.c, n: g.n, ms: 1500, pts: [[ax, ay], [x, y]], bat: [[330, q ? 'treme' : 'som']] }); poe('Lançar uma lâmina', Object.assign({}, g, { n: g.n - 1, h: hs })); if (g.n - 1 <= 0) daqui(900, fimLaminas);
  }
  function fimLaminas() { const g = gp(); if (!g || g.k !== 'laminas' || !isGM()) return; Store.tx('Acabam as lâminas', () => Store.scn(k.semGp())); const l = Object.keys(g.h || {}).map(T).filter(Boolean); if (l.length) leva(g.nm || 'Mil lâminas', g.a, 2 + Math.max(...l.map(t => g.h[t.id])) / 2, l, Object.fromEntries(l.map(t => [t.id, perna(g.h[t.id], 'lâmina', 'lâminas')])), '', { sd: 1 }); }
  function aperta() { const g = gp(); if (!g || g.k !== 'punho' || !isGM()) return; poe('Apertar', Object.assign({}, g, { n: g.n + 1 })); manda({ g: 'pulso', a: g.b, c: g.c, n: 3, ms: 500, bat: [[80, 'treme']] }); leva(g.nm || 'Punho gigante', g.a, 2, [T(g.b)], { [g.b]: 'esmagado na mão' }, ''); }
  function jogaPunho(x, y) {
    const g = gp(); if (!g || g.k !== 'punho' || !isGM()) return; const b = T(g.b), [bx, by] = cen(b), q = Math.hypot(x - bx, y - by) / sc0().cell; let f; Store.tx('A mão arremessa', () => { Store.scn(k.semGp()); f = joga(b, bx * 2 - x, by * 2 - y, Math.max(1, q), 0); });
    daqui(f.ms, () => { K().treme(); pousa(T(b.id), f); leva(g.nm || 'Punho gigante', g.a, 3 + (f.bate ? 1 : 0), [b], { [b.id]: f.bate ? 'bate na parede' : 'arremessado' }, undefined, { jv: 1 }); });
  }
  function acertaCopia(id) {
    const t = T(id); if (!t || !isGM()) return; const rid = t.clone || t.id, sc = sc0(), cs = sc.tokens.filter(x => x.clone === rid); if (!cs.length) return toast('Esse não faz parte das cópias.');
    if (t.clone) { manda({ g: 'fumaca', a: '', ms: 700, pts: [cen(t)], bat: [[0, 'som']] }); if (cs.length === 1) return somem(rid, true); Store.tx('A cópia some', () => tirarTokens(sc, [t.id])); return toast('Era uma cópia!', { action: 'Desfazer', run: Tools.undo }); }
    somem(rid); toast('Era o verdadeiro!'); leva('Cópias de sombra', '', 3, [t], { [t.id]: 'acharam o verdadeiro' });
  }
  function somem(rid, quieto) { const l = sc0().tokens.filter(x => x.clone === rid); if (!quieto) manda({ g: 'fumaca', a: '', ms: 800, pts: l.slice(0, 8).map(cen), bat: [[0, 'som']] }); Store.tx('As cópias somem', () => { Act.cloneDesfazer(rid); if (T(rid)) Store.upd('tokens', rid, { cop: undefined }); }); }
  function volta(id) { const t = T(id); if (!t) return; const info = Object.assign({}, t.cinfo); delete info.transformado; Store.tx('Voltar ao normal', () => Store.upd('tokens', id, { brilho: undefined, conds: t.conds.filter(c => c !== 'transformado'), cinfo: info })); manda({ g: 'fumaca', a: '', ms: 700, pts: [cen(t)] }); }
  function rolar(g) {
    const id = g.id, vale = fn => r => { const q = gp(); if (q && q.id === id) fn(r.venceu); };
    if (g.k === 'duelo') Ataque.disputar(T(g.a), T(g.b), { nome: g.nm || 'Duelo final', aoFim: vale(v => fimDuelo(v ? 'a' : 'b')) }); if (g.k === 'correntes') Ataque.disputar(T(g.b), T(g.a), { nome: g.st === 'maos' ? 'Escapar das mãos' : 'Escapar das correntes', aoFim: vale(v => { if (v) { soltaCorrente(false); toast('Escapou.'); } else toast('Continua preso.'); }) });
  }

  /* ---------------- o painel ---------------- */
  const estado = sc => (sc ? [sc.doms, sc.quedas, sc.tokens.filter(t => t.sus || t.brilho || t.cop).map(t => [t.id, tokName(t), t.sus, t.brilho, t.conds.includes('transformado'), t.cop && sc.tokens.filter(x => x.clone === t.id).length, ownsTok(t)]), (sc.gps || []).map(g => (g.l || []).map(i => T(i) && tokName(T(i))))] : null);
  function linhas(bt, gm) {
    const sc = sc0(), g = gp(sc), out = [], bs = (...l) => h('div', { class: 'ge-bs' }, ...l), tit = (a, b) => h('div', { class: 'ge-tit' }, h('b', { text: a }), b ? h('span', { text: b }) : null); if (!sc) return out;
    if (g) {
      const A = tokName(T(g.a)), B = g.b ? tokName(T(g.b)) : '';
      if (g.k === 'duelo') out.push(tit(g.nm || 'Duelo final', `${A} contra ${B}`), gm ? bs(bt('ge-rola', 'Rolar a disputa', () => rolar(g), 'prim'), bt('ge-va', `${A} vence`, () => fimDuelo('a')), bt('ge-vb', `${B} vence`, () => fimDuelo('b')), bt('ge-fim', 'Parar', () => encerrar(), 'fraco')) : null);
      if (g.k === 'correntes') out.push(tit(g.st === 'maos' ? `As mãos infernais seguram ${B}` : `${B} está preso nas correntes`, g.l.length ? (g.st === 'maos' ? 'Ajudando: ' : 'Puxando: ') + g.l.map(T).filter(Boolean).map(t => tokName(t)).join(', ') : ''), gm ? bs(bt('ge-puxa', g.st === 'maos' ? 'Mais alguém ajuda…' : 'Alguém puxa…', () => comecar({ g: 'puxa', passos: ['a'] })), bt('ge-arranca', g.st === 'maos' ? 'Esmagar' : 'Arrancar tudo', () => soltaCorrente(true), 'prim'), bt('ge-rola', 'Tentar escapar', () => rolar(g)), bt('ge-fim', 'Soltar', () => soltaCorrente(false), 'fraco')) : null);
      if (g.k === 'laminas') { const meu = gm || ownsTok(T(g.a)); out.push(tit(g.nm || 'Mil lâminas', perna(g.n, 'lâmina no ar', 'lâminas no ar')), meu ? bs(bt('ge-lanca', 'Lançar uma a uma…', () => comecar({ g: 'lamina', a: g.a, passos: ['p'], c: g.c }), 'prim'), gm ? bt('ge-fim', 'Acabar', fimLaminas) : null) : null); }
      if (g.k === 'punho') out.push(tit(`A mão segura ${B}`), gm ? bs(bt('ge-aperta', 'Apertar', aperta, 'prim'), bt('ge-joga', 'Arremessar…', () => comecar({ g: 'jogapunho', a: g.b, passos: ['p'], c: g.c })), bt('ge-fim', 'Soltar', () => encerrar(true), 'fraco')) : null);
    }
    for (const u of sc.quedas || []) out.push(h('div', { class: 'ge-carga', 'data-queda': u.id }, h('b', { text: gm ? (u.nm || 'Algo') + ' vai cair do céu' : 'Uma sombra cresce no chão…' }), gm ? h('span', { class: 'ge-rot', text: u.mj ? '👁 Os jogadores veem' : '🤫 Surpresa' }) : null, ...(gm ? [bt('ge-cai-ceu', 'Cair agora', () => decideCai(u.id), 'prim'), bt('ge-mj', u.mj ? 'Esconder' : 'Mostrar', () => Store.tx('Quem vê o golpe do céu', () => Store.scn({ quedas: Store.scene().quedas.map(q => (q.id === u.id ? Object.assign({}, q, { mj: u.mj ? 0 : 1, nt: Date.now() }) : q)) }))), bt('ge-nao-cai', 'Cancelar', () => Store.tx('Cancelar o golpe do céu', () => tiraQueda(u.id)), 'fraco')] : [])));
    for (const t of sc.tokens) {
      if (t.sus && (gm || ownsTok(t))) out.push(h('div', { class: 'ge-carga ge-sus' }, h('b', { text: `Último suspiro de ${tokName(t)}` }), bt('', 'Golpear…', () => comecar({ g: 'golpefinal', a: t.id, passos: ['b'], c: '#f4f4ff' }), 'prim'), gm ? bt('', 'Tirar', () => Store.tx('Tirar o último suspiro', () => Store.upd('tokens', t.id, { sus: undefined })), 'fraco') : null));
      if (gm && t.cop) { const n = sc.tokens.filter(x => x.clone === t.id).length; if (n) out.push(h('div', { class: 'ge-carga' }, h('b', { text: `${tokName(t)}: ${perna(n, 'cópia', 'cópias')}` }), bt('', 'Alguém acertou…', () => comecar({ g: 'acertacopia', passos: ['b'] }), 'prim'), bt('', 'Sumir todas', () => somem(t.id), 'fraco'))); }
      if (gm && t.brilho && t.conds.includes('transformado')) out.push(h('div', { class: 'ge-carga' }, h('b', { text: `${tokName(t)} está transformado` }), bt('', 'Voltar ao normal', () => volta(t.id))));
    }
    for (const d of sc.doms || []) out.push(h('div', { class: 'ge-dom', 'data-dom': d.id, style: { '--gd': DOMINIOS[d.t][1] } }, h('b', { text: d.nm + (sc.doms.length > 1 && T(d.a) ? ' · ' + tokName(T(d.a)) : '') }), d.rg ? h('span', { text: d.rg + (gm && !d.mr ? ' (só você vê esta regra)' : '') }) : null, gm ? bs(bt('ge-dom-muda', 'Mudar…', () => telaDominio(T(d.a), '', d, v => Store.tx('Mudar o domínio', () => Store.scn(poeDom(Object.assign({}, doms().find(q => q.id === d.id) || d, v)))), '', null, d.w ? d : null)), bt('ge-dom-fim', 'Fechar o domínio', () => { Store.tx('Fechar o domínio', () => Store.scn({ doms: limpaDoms(doms().filter(q => q.id !== d.id)) })); toast('O domínio se desfez.', { action: 'Desfazer', run: Tools.undo }); }, 'fraco')) : null));
    return out.filter(Boolean);
  }

  /* ---------------- as janelas do domínio e da transformação (o mestre) ---------------- */
  function telaDominio(a, nm, v0, ok, tema, ini, reg) {      // reg: a região (w por h); sem ela, em volta de quem faz
    const U = UI.kit, v = v0 ? { nm: v0.nm, t: v0.t, r: v0.r, rg: v0.rg, mr: v0.mr, f: v0.f || 'ret', ex: Object.assign({}, v0.ex) } : { nm: nm || '', t: tema || 'sombra', r: (ini && ini.r) || (tema === 'lua' ? 99 : 5), rg: (ini && ini.rg) || '', mr: 1, f: 'ret', ex: ini ? { fios: ini.fios ? 1 : 0, gig: ini.gig ? 1 : 0 } : {} }, corpo = h('div', { class: 'arr-tela ge-tela' }); let ideias = !v0 && !ini;
    const pinta = () => corpo.replaceChildren(...[
      h('div', { class: 'ge-ops ge-dom-ops' }, U.field('Nome do domínio', h('input', { type: 'text', class: 'in', id: 'gd-nm', maxlength: 40, value: v.nm, placeholder: 'Ex.: Santuário das Sombras', oninput: e => { v.nm = e.target.value; } }), 'stack'), reg ? U.field(`Forma (${reg.w} por ${reg.h} quadrados)`, U.seg('gd-f', v.f, [['ret', 'Retangular'], ['oval', 'Redonda']], x => { v.f = x; pinta(); }), 'stack') : U.field('Tamanho', U.seg('gd-r', String(v.r), [['3', 'Pequeno'], ['5', 'Médio'], ['8', 'Grande'], ['12', 'Enorme'], ['99', 'A cena toda']], x => { v.r = Number(x); pinta(); }), 'stack'), U.field('Os jogadores leem a regra', U.seg('gd-mr', v.mr ? 's' : 'n', [['s', 'Sim'], ['n', 'Não']], x => { v.mr = x === 's' ? 1 : 0; pinta(); }), 'stack')),
      U.field('A regra: o que vale aqui dentro', h('textarea', { class: 'in', id: 'gd-rg', rows: 3, maxlength: 300, placeholder: 'Escreva a sua, ou pegue uma ideia embaixo e mude.', oninput: e => { v.rg = e.target.value; } }, v.rg), 'stack'),
      U.field('Aparência', h('div', { class: 'gd-temas' }, Object.entries(DOMINIOS).map(([id, d]) => h('button', { type: 'button', class: 'gd-t' + (v.t === id ? ' on' : ''), 'data-tema': id, 'aria-pressed': v.t === id ? 'true' : 'false', style: { '--gd': d[1], background: `linear-gradient(135deg, ${d[2]} 50%, ${d[3]} 50%)` }, onclick: () => { if (id === 'palco' && v.t !== 'palco') v.ex = Object.assign(v.ex, { fios: 1, gig: 1 }); if (id !== 'palco' && v.t === 'palco') v.ex = Object.assign(v.ex, { fios: 0, gig: 0 }); if (id === 'lua') v.r = 99; v.t = id; pinta(); } }, d[0]))), 'stack'),
      U.field('Enfeites', h('div', { class: 'ge-bs gd-ex' }, [['fios', 'Fios do céu em todo mundo'], ['gig', 'Marionetes gigantes no fundo']].map(([q, n]) => h('button', { type: 'button', class: 'emp-p' + (v.ex[q] ? ' on' : ''), id: 'gd-ex-' + q, 'aria-pressed': v.ex[q] ? 'true' : 'false', text: (v.ex[q] ? '✓ ' : '') + n, onclick: () => { v.ex[q] = v.ex[q] ? 0 : 1; pinta(); } }))), 'stack'),
      h('button', { type: 'button', class: 'ge-b', id: 'gd-ideias', 'aria-expanded': ideias ? 'true' : 'false', text: ideias ? 'Esconder as ideias' : 'Ver ideias de regra', onclick: () => { ideias = !ideias; pinta(); } }),
      ideias ? h('div', { class: 'arr-modos' }, REGRAS_DOMINIO.map(([n, t, r]) => h('button', { type: 'button', class: 'cm-card arr-m', 'data-ideia': n, onclick: () => { v.rg = r; v.t = t; if (!v.nm.trim() || REGRAS_DOMINIO.some(q => q[0] === v.nm)) v.nm = n; pinta(); const x = corpo.closest('.modal'); if (x) x.scrollTop = 0; corpo.scrollIntoView({ block: 'start' }); } }, h('b', { text: n }), h('small', { text: r })))) : null,
    ].filter(Boolean));
    pinta(); UI.modal({ title: v0 ? 'Mudar o domínio' : `O domínio de ${a ? tokName(a) : ''}`, wide: true, cls: 'arr-modal ge-modal', body: corpo, actions: [{ label: 'Cancelar' }, { label: v0 ? 'Guardar' : 'Abrir o domínio', kind: 'primary', run: () => ok(Object.assign({}, v, { nm: v.nm.trim() || 'Domínio', rg: v.rg.trim() })) }] });
  }
  function telaForma(t, ok) {
    const U = UI.kit, v = { url: '', tam: t.size }, corpo = h('div', { class: 'arr-tela' }), us = [...new Map(Object.values(Store.S.assets).filter(x => x.kind === 'token' && x.id !== t.img && x.url).map(x => [x.url, x])).values()].slice(0, 24), maior = Math.min(4, Math.max(1, t.size) + 1);
    const pinta = () => corpo.replaceChildren(
      U.field('A imagem da forma', h('div', { class: 'gf-l' }, h('button', { type: 'button', class: 'gf-i' + (v.url ? '' : ' on'), id: 'gf-mesma', onclick: () => { v.url = ''; pinta(); } }, UI.kit.tokenAvatar(t, 64), h('small', { text: 'A mesma' })), us.map(x => h('button', { type: 'button', class: 'gf-i' + (v.url === x.url ? ' on' : ''), 'aria-label': 'Usar ' + (x.name || 'esta imagem'), onclick: () => { v.url = x.url; pinta(); } }, h('i', { style: { backgroundImage: `url("${x.url}")` } }), h('small', { text: (x.name || 'Imagem').slice(0, 14) })))), 'stack'),
      h('button', { type: 'button', class: 'ge-b', id: 'gf-nova', text: 'Trazer uma imagem do computador…', onclick: () => UI.pickImage(async f => { try { const a = await Assets.fromFile(f[0], 'token'); if (!us.some(x => x.url === a.url)) us.unshift(a); v.url = a.url; pinta(); } catch (e) { toast(e.message || 'Não consegui abrir essa imagem.'); } }) }),
      U.field('Tamanho', U.seg('gf-t', String(v.tam), [[String(t.size), 'O mesmo'], [String(maior), 'Maior']], x => { v.tam = Number(x); pinta(); }), 'stack'));
    pinta(); UI.modal({ title: `${tokName(t)} se transforma`, wide: true, body: corpo, actions: [{ label: 'Cancelar' }, { label: 'Transformar', kind: 'primary', run: () => ok(v) }] });
  }
  // os cliques que não são um golpe da lista
  const cliques = { puxa: m => puxa(m.a), acertacopia: m => acertaCopia(m.b), jogapunho: m => jogaPunho(m.x, m.y) };
  return { telaDominio, fazer, linhas, estado, vigia, tela, cliques, lamina, decideLamina, decideCai, limpaDom, limpaDoms, poeDom, doms, caixaDe, limpaCeu, limpaQuedas, cai, fimDuelo, puxa, soltaCorrente, fimLaminas, aperta, jogaPunho, acertaCopia, somem, volta, libera, vidas };
};
