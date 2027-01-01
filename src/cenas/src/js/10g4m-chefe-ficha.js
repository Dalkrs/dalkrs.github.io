/* ---------------------------------------------------------------
   10g4m. A FICHA E O CONFERIDOR DO CHEFE (lote 579, pedidos do Dalmo). Dois passos de "Montar o chefe".
   A ficha: os atributos dele, quase como a de um jogador, com o equipamento já somado (t.atr, o que os dados das Cenas usam); o golpe
   comum (t.atk) e quantas vezes age por rodada. Os secundários se preenchem pela regra da ficha; o que o mestre escreve à mão fica.
   Conferir: o site joga a luta 400 vezes, com os números de quem vai jogar, e mostra se o chefe é maçante (esponja de dano), injusto,
   fácil demais, difícil de acertar, ou se tem mecânicas demais. Só avisa: nada trava, e cada aviso traz um botão que arruma.
   A conta é uma estimativa: não sabe das habilidades, das cartas nem das invocações dos jogadores.
   --------------------------------------------------------------- */
const ChefeFicha = (() => {
  const BASE = [['FOR', 'Força'], ['DES', 'Destreza'], ['VIT', 'Vitalidade'], ['CAN', 'Canalização'], ['AGI', 'Agilidade']], SEG = [['ESQ', 'Esquiva'], ['PER', 'Percepção'], ['FUR', 'Furtividade'], ['DFF', 'Defesa física'], ['DFM', 'Defesa mágica'], ['BLQ', 'Bloqueio']], ROM = ['', 'I', 'II', 'III', 'IV', 'V'], T = id => Store.get('tokens', id), num = v => Math.max(0, Math.round(Number(v) || 0)), vidaDe = t => barraDaVida((t && t.bars) || []);
  // os secundários, pela regra da ficha (Esquiva = Agilidade; Furtividade = Agilidade + metade da Destreza…)
  function secundarios(a) { const b = Object.assign({ FOR: 0, DES: 0, VIT: 0, CAN: 0, AGI: 0 }, a), R = window.TC && TC.rules, o = {}; for (const d of (R && R.DERIV) || []) o[d.k] = d.calc(b); o.BLQ = Math.floor(b.VIT / 2); return o; }
  function poeAtr(id, k, v) { const t = T(id); if (!t) return; const a = Object.assign({}, t.atr, { [k]: num(v) }), c = t.chefe || { seg: 10 }, mao = Object.assign({}, c.am); if (SEG.some(s => s[0] === k)) { if (num(v) > 0) mao[k] = 1; else delete mao[k]; } const s = secundarios(a); for (const [q] of SEG) if (!mao[q] && s[q] != null) a[q] = s[q]; for (const q of Object.keys(a)) if (!(a[q] > 0)) delete a[q]; Store.tx('Atributo do chefe', () => Store.upd('tokens', id, { atr: Object.keys(a).length ? a : undefined, chefe: Object.assign({}, c, { am: Object.keys(mao).length ? mao : undefined }) })); }
  const TIPO = { FOR: 'corpo', AGI: 'corpo', VIT: 'corpo', DES: 'dist', CAN: 'magia' }, golpe = t => (Array.isArray(t.atk) && t.atk[0]) || { n: 'Golpe', k: 'corpo', a: 'FOR', dn: 2 };
  const poeGolpe = (id, p) => { const t = T(id), g = Object.assign({}, golpe(t), p); if (p.a) g.k = TIPO[p.a]; Store.tx('O golpe comum do chefe', () => Store.upd('tokens', id, { atk: [g].concat((t.atk || []).slice(1)) })); };
  function passoFicha(t, K, pintar) {
    const a = t.atr || {}, am = (t.chefe || {}).am || {}, g = golpe(t), campo = ([k, n], seg) => h('label', { class: 'cf-a' + (seg && !am[k] ? ' auto' : '') }, h('span', { text: n }), h('input', { type: 'number', class: 'in', id: 'cf-' + k, min: 0, max: 99999, inputmode: 'numeric', value: a[k] || '', placeholder: '0', onchange: e => { poeAtr(t.id, k, e.target.value); pintar(); } }));
    return [h('p', { class: 'cm-ajuda', text: 'Escreva o número final, com o equipamento já somado. Ex.: 50 de Força.' }), h('div', { class: 'cf-g' }, BASE.map(x => campo(x))), h('b', { class: 'ge-rot', text: 'Os outros (o site preenche; escreva por cima se quiser)' }), h('div', { class: 'cf-g seis' }, SEG.map(x => campo(x, 1))),
      h('div', { class: 'cm-linha2' }, K.field('O golpe comum usa', K.seg('cf-gk', g.a, BASE.map(x => [x[0], x[1]]), v => { poeGolpe(t.id, { a: v }); pintar(); }), 'stack'), K.field('Dano dele (tier)', K.seg('cf-gd', String(g.dn), [1, 2, 3, 4, 5].map(i => [String(i), ROM[i]]), v => { poeGolpe(t.id, { dn: Number(v) }); pintar(); }), 'stack')),
      K.field('Quantas vezes ele age por rodada', K.seg('cf-tn', String(t.turns || 1), [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], v => { Store.tx('Turnos do chefe', () => Store.upd('tokens', t.id, { turns: Number(v) })); pintar(); }), 'stack'),
      h('div', { class: 'cf-sug' }, h('p', { class: 'cm-ajuda', text: 'Não sabe por onde começar? O site lê as fichas do grupo inteiro e faz a conta.' }), typeof EncontroBase !== 'undefined' && EncontroBase.pessoas ? painelGrupo(pintar) : (Pacotes.ger(() => { if (!chegou) { chegou = 1; pintar(); } }), null), h('div', { class: 'ge-bs' }, [['2', 'Luta normal'], ['3', 'Luta difícil'], ['4', 'Luta cruel']].map(([d, n]) => h('button', { type: 'button', class: 'btn', id: 'cf-s' + d, text: n, onclick: () => sugere(t.id, Number(d), pintar) }))), pqs.has(t.id) ? [h('b', { class: 'ge-rot', text: 'Como o site chegou nisso' }), porque(pqs.get(t.id))] : null),
      Object.keys(a).length ? null : h('p', { class: 'cm-ajuda', text: 'Sem atributos, o site ainda funciona: você rola do seu jeito.' })];
  }

  /* ---------------- as contas ---------------- */
  /* (lote 583) os dois rolam o atributo com fixa, como na mesa (ex.: d12 + 19): uns 55% do número são garantidos. Por isso poucos
     pontos de diferença decidem quase sempre, e o ataque do chefe tem de ficar perto da Esquiva do grupo, e não da Vida dele. */
  const FIXA = 0.55, ganha = (a, b) => { a = Math.max(1, a); b = Math.max(1, b); const x0 = a * FIXA, y0 = b * FIXA, dx = a - x0, dy = b - y0; let s = 0; for (let i = 0; i < 24; i++) s += clamp((x0 + dx * (i + 0.5) / 24 - y0) / dy, 0, 1); return s / 24; }, prev = (d, a) => { const H = window.TC && TC.habilidades; return d > 0 ? H && H.danoPrevisto ? H.danoPrevisto(d, a) : a * [0, 0.57, 1.07, 1.5, 2, 2.5][d] : 0; }, media = l => l.reduce((x, y) => x + y, 0) / Math.max(1, l.length), arred = v => (v < 30 ? Math.max(1, Math.round(v)) : v < 200 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10);
  // o dano que passa, em média: a defesa desconta inteira, como na tela de ataque
  const dano = (d, a, df) => Math.max(1, prev(d, a) * 0.85 - (df || 0));
  const lista = G => { const l = (G.l || []).filter(x => x.vida > 0 && x.at > 0); return l.length ? l : Array.from({ length: G.n }, () => ({ vida: G.vida, at: G.at, df: G.df, es: G.es, per: G.per })); };
  // o menor ataque que acerta o grupo nesta proporção; a maior Esquiva que ainda deixa o grupo acertar
  const ataquePara = (L, x) => { let a = 1; while (a < 9999 && media(L.map(p => ganha(a, p.es || a * 0.6))) < x) a++; return a; }, esquivaPara = (L, x) => { let e = 1; while (e < 9999 && media(L.map(p => ganha(p.at, e + 1))) >= x) e++; return e; };
  // o que a conta usa do chefe
  function numeros(t) {
    const a = t.atr || {}, c = t.chefe || {}, g = golpe(t), b = vidaDe(t), lt = c.lt && Array.isArray(c.lt.f) ? c.lt.f : [], sc = Store.scene(), fases = lt.length || 1 + ((sc && sc.fases) || []).length, mec = Array.isArray(c.mec) ? c.mec : []; const extra = lt.slice(1).reduce((s, f) => s + num(f.hp), 0);
    return { vida: (b ? b.m : 200) + extra, base: b ? b.m : 200, extra, at: a[g.a] || 0, k: g.a, dn: g.dn, maior: Math.max(a.FOR || 0, a.DES || 0, a.CAN || 0, a.AGI || 0), esq: a.ESQ || 0, df: ((a.DFF || 0) + (a.DFM || 0)) / 2, tn: t.turns || 1, fases, mec: mec.map(m => ({ k: m.k, n: m.n, dn: m.dn, c: m.c || '', fa: m.fa || 1, r: m.r })), tem: !!(a[g.a] > 0) };
  }
  const SOLO = /^(olhar|batata|bomba|corrente|marca)$/;
  function simula(C, G, vezes) {
    const r = mulberry(4242), N = vezes || 400, gente = lista(G), hist = new Array(21).fill(0); let vit = 0, rod = 0, caem = 0;
    const meu = gente.map(p => ({ p: ganha(p.at, C.esq || p.at * 0.6), d: dano(2, p.at, C.df) })), dele = gente.map(p => ({ p: ganha(C.at, p.es || C.at * 0.6), d: dano(C.dn, C.at, p.df) })), DM = C.mec.filter(m => m.dn > 0);
    for (let n = 0; n < N; n++) {
      let hp = C.vida; const v = gente.map(p => p.vida), viva = () => v.map((x, i) => i).filter(i => v[i] > 0); let k = 0; for (k = 1; k <= 20; k++) {
        for (const i of viva()) if (r() < 0.88 && r() < meu[i].p) hp -= meu[i].d * (0.7 + r() * 0.6); if (hp <= 0) break;
        for (let j = 0; j < C.tn; j++) { const l = viva(); if (!l.length) break; const i = l[Math.floor(r() * l.length)]; if (r() < dele[i].p) v[i] -= dele[i].d * (0.7 + r() * 0.6); }
        const fase = 1 + Math.floor((1 - hp / C.vida) * C.fases), ativas = DM.filter(m => m.fa <= fase); if (ativas.length) { const m = ativas[(k + n) % ativas.length], d = prev(m.dn, C.maior || C.at); for (const i of viva()) if (r() < (SOLO.test(m.k) ? 1 / gente.length : 0.34)) v[i] -= Math.max(1, d * 0.85 - gente[i].df) * (0.7 + r() * 0.6); } if (!viva().length) break;
      }
      if (hp <= 0 || viva().length) vit++;   // na vigésima rodada ainda há gente de pé: cansou, mas não perdeu
      k = Math.min(20, k); rod += k; hist[k]++; caem += v.filter(x => x <= 0).length;
    }
    return { vit: vit / N, rod: rod / N, caem: caem / N, hist, n: gente.length, um: dele.length ? Math.max(...dele.map((d, i) => d.d / gente[i].vida)) : 0, umM: DM.length ? Math.max(...DM.map(m => Math.max(...gente.map(p => dano(m.dn, C.maior || C.at, p.df) / p.vida)))) : 0, acerta: media(meu.map(x => x.p)), leva: media(dele.map(x => x.p)), fraco: gente.slice().sort((a, b) => a.vida - b.vida)[0] };
  }
  const PARA = /^(atordoado|petrificado|paralisia|preso|adormecido|emaranhado)$/;
  /* → { s (a simulação), q: [os quatro mostradores { id, n, v (0 a 1), cor, t }], av: [{ id, cor, t (o que é), d (por quê), bt, faz }] } */
  function confere(t, G) {
    const C = numeros(t), av = []; if (!C.tem) return { C, falta: 1, q: [], av: [] }; const s = simula(C, G), lim = 8 + Math.min(3, (C.fases - 1) * 1.5), cor = (ruim, meio) => (ruim ? 'r' : meio ? 'a' : 'v'), id = t.id, poeVida = x => () => { const t1 = T(id), b = vidaDe(t1); if (b) Store.tx('A Vida do chefe', () => Store.upd('tokens', id, { bars: t1.bars.map(z => (z === b ? Object.assign({}, z, { m: x, v: z.v >= z.m ? x : Math.min(z.v, x) }) : z)) })); };
    // a duração
    const alvo = Math.min(7, 5 + (C.fases - 1)), novaVida = Math.max(10, arred(C.vida * alvo / s.rod) - C.extra), esponja = s.rod > lim && s.vit > 0.4; if (s.rod > lim) { const d = `Ele aguenta umas ${Math.round(s.rod)} rodadas${C.fases < 2 ? ', sempre do mesmo jeito' : ''}. O bom para um chefe é de 5 a 7.`; av.push({ id: 'esponja', cor: s.rod > lim + 3 ? 'r' : 'a', t: 'Está maçante: esponja de dano', d, bt: novaVida < C.base ? `Vida ${C.base} → ${novaVida}` : '', faz: poeVida(novaVida) }); } else if (s.rod < 3 && s.vit > 0.5) av.push({ id: 'curta', cor: 'a', t: 'Acaba rápido demais', d: `Ele cai em umas ${Math.max(1, Math.round(s.rod))} rodadas. Quase não dá tempo de ver as mecânicas.`, bt: `Vida ${C.base} → ${novaVida}`, faz: poeVida(novaVida) }); void esponja;
    // a justiça
    const acha = (de, ate) => { for (const f of de) { const x = Object.assign({}, C, { at: Math.round(C.at * f), maior: Math.round(C.maior * f) }), v = simula(x, G, 140).vit; if (ate(v)) return x.at; } return 0; }, NK = (BASE.find(b => b[0] === C.k) || [])[1], poeAt = x => () => poeAtr(id, C.k, x);
    if (s.vit < 0.72) { const x = acha([0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58, 0.5, 0.42, 0.34], v => v > 0.82); av.push({ id: 'injusto', cor: s.vit < 0.45 ? 'r' : 'a', t: s.vit < 0.45 ? 'Está injusto para este grupo' : 'Está muito difícil', d: `O grupo vence ${Math.round(s.vit * 10)} em cada 10 lutas.`, bt: x ? `${NK} ${C.at} → ${x}` : '', faz: poeAt(x) }); }
    else if (s.vit > 0.985 && s.caem < 0.25) { const x = acha([1.1, 1.2, 1.3, 1.4, 1.55, 1.7, 1.9, 2.2, 2.6], v => v < 0.95); av.push({ id: 'facil', cor: 'a', t: 'Não assusta ninguém', d: 'O grupo vence sempre, e quase ninguém cai.', bt: x ? `${NK} ${C.at} → ${x}` : '', faz: poeAt(x) }); }
    if (s.um >= 0.95) av.push({ id: 'umgolpe', cor: 'r', t: 'Um golpe comum derruba alguém', d: `${s.fraco && s.fraco.nome ? s.fraco.nome + ' tem' : 'O mais fraco tem'} ${Math.round(s.fraco.vida)} de Vida, e um golpe tira quase tudo.`, bt: C.dn > 1 ? `Dano tier ${ROM[C.dn]} → ${ROM[C.dn - 1]}` : '', faz: () => poeGolpe(id, { dn: C.dn - 1 }) }); else if (s.umM >= 1) av.push({ id: 'ummec', cor: 'a', t: 'Uma mecânica derruba de uma vez', d: 'Quem errar cai na hora. Se for de propósito, deixe o aviso bem claro.', bt: C.mec.some(m => m.dn > tierMax(G, C.maior || C.at)) ? 'Baixar o dano das mecânicas' : '', faz: () => { const x = tierMax(G, C.maior || C.at); Store.tx('O dano das mecânicas', () => Store.upd('tokens', id, { chefe: Object.assign({}, T(id).chefe, { mec: T(id).chefe.mec.map(m => (m.dn > x ? Object.assign({}, m, { dn: x }) : m)) }) })); } });
    if (s.acerta < 0.45) { const x = esquivaPara(lista(G), 0.58); av.push({ id: 'esquiva', cor: s.acerta < 0.32 ? 'r' : 'a', t: 'Ninguém acerta ele', d: `O grupo acerta ${Math.round(s.acerta * 10)} em cada 10 golpes. Errar sempre cansa.`, bt: `Esquiva ${C.esq} → ${x}`, faz: () => poeAtr(id, 'ESQ', x) }); } if (s.leva < 0.28) av.push({ id: 'erra', cor: 'a', t: 'Ele quase nunca acerta', d: `O golpe dele pega ${Math.round(s.leva * 10)} em cada 10 vezes.`, bt: '' });
    // as mecânicas: quantas ao mesmo tempo, na pior fase
    const porFase = Array.from({ length: C.fases }, (_, i) => C.mec.filter(m => m.fa <= i + 1).length), pior = Math.max(0, ...porFase), onde = porFase.indexOf(pior) + 1; if (pior > 4) av.push({ id: 'muitas', cor: pior > 6 ? 'r' : 'a', t: 'Mecânicas demais', d: `São ${pior} ${C.fases > 1 ? `na fase ${onde}` : 'ao mesmo tempo'}. Com mais de 4, ninguém decora. Guarde algumas para outra fase.`, ir: 'mec' }); else if (!C.mec.length) av.push({ id: 'nenhuma', cor: 'a', t: 'Ele só bate', d: 'Sem mecânicas, os jogadores ficam parados trocando golpes. Uma ou duas já mudam a luta.', ir: 'mec' });
    const trava = C.mec.filter(m => PARA.test(m.c)); if (trava.length > 1) av.push({ id: 'trava', cor: 'a', t: 'Tira a vez das pessoas demais', d: `${trava.length} mecânicas deixam alguém sem jogar. Perder a vez é a parte mais chata de uma luta.`, ir: 'mec' }); if (C.fases < 2 && s.rod > 5) av.push({ id: 'fase', cor: 'a', t: 'A luta não muda no meio', d: 'Uma segunda fase deixa a mesma duração mais interessante.', ir: 'fases' });
    const ord = { r: 0, a: 1 }; av.sort((x, y) => ord[x.cor] - ord[y.cor]);
    const q = [{ id: 'dura', n: 'Quanto dura', v: clamp(s.rod / 14, 0.04, 1), cor: cor(s.rod > lim + 3, s.rod > lim || s.rod < 3), t: `${Math.round(s.rod)} rodadas` }, { id: 'perigo', n: 'Perigo', v: clamp(1 - s.vit * 0.8 + s.caem / Math.max(1, s.n) * 0.3 - 0.1, 0.04, 1), cor: cor(s.vit < 0.45, s.vit < 0.72 || (s.vit > 0.985 && s.caem < 0.25)), t: `vencem ${Math.round(s.vit * 10)} em 10` }, { id: 'mec', n: 'Mecânicas', v: clamp(pior / 8, 0.04, 1), cor: cor(pior > 6, pior > 4 || !C.mec.length), t: pior ? `${pior} juntas` : 'nenhuma' }, { id: 'acerta', n: 'O grupo acerta', v: clamp(s.acerta, 0.04, 1), cor: cor(s.acerta < 0.32, s.acerta < 0.45), t: `${Math.round(s.acerta * 10)} em 10` }];
    return { C, s, q, av };
  }
  /* (lote 582; refeita no 583) a ficha pronta para um grupo, sem token: { vida, atr, atk, turns, pq: [[o quê, quanto, por quê]] };
     o: { fases, mec, a (o atributo do golpe) }. Cada número responde a uma pergunta sobre o grupo, pessoa por pessoa:
       ataque: quanto precisa para vencer a Esquiva deles · Esquiva: até onde o grupo ainda acerta · defesas: um quarto do dano do grupo
       tier do golpe: quantos golpes cada um aguenta · vezes por rodada: quantos são · Vida: o dano do grupo × as rodadas */
  // o maior tier que não derruba ninguém de uma vez (uma mecânica pode doer até 60% da Vida de quem errou)
  const tierMax = (G, at) => { const L = lista(G), v = media(L.map(p => p.vida)), d = media(L.map(p => p.df || 0)); let t = 1; while (t < 5 && dano(t + 1, at, d) <= v * 0.6) t++; return t; };
  const META = [null, null, { ac: 0.55, le: 0.64, gp: 5, rod: 5, vit: 0.9, ch: 1, df: 0.22 }, { ac: 0.62, le: 0.58, gp: 4, rod: 6, vit: 0.8, ch: 1.1, df: 0.26 }, { ac: 0.7, le: 0.53, gp: 3.2, rod: 7, vit: 0.62, ch: 1.2, df: 0.3 }];
  function calcula(dif, G, o) {
    o = o || {}; const M = META[clamp(dif || 2, 2, 4)], L = lista(G), k = o.a || 'FOR', fases = o.fases || 1, mec = (o.mec || []).map(m => ({ k: m.k, dn: m.dn, fa: m.fa || 1 })), mAt = media(L.map(p => p.at)), mVida = media(L.map(p => p.vida)), mDf = media(L.map(p => p.df || 0)), mVit = media(L.map(p => p.vit || p.at * 0.5)), r = v => Math.max(1, Math.round(v));
    const AT = Math.max(ataquePara(L, M.ac), r(mAt * M.ch)), ESQ = Math.min(esquivaPara(L, M.le), r(mAt * 1.25)), bruto = media(L.map(p => prev(2, p.at) * 0.85)), DF = r(bruto * M.df), fis = TIPO[k] !== 'magia', base = { FOR: r(AT * 0.75), DES: r(AT * 0.75), VIT: r(Math.max(mVit * 1.1, AT * 0.7)), CAN: r(AT * 0.75), AGI: r(ESQ * 0.9) }; base[k] = AT; if (k === 'FOR') base.DES = r(AT * 0.85); if (k === 'CAN') base.FOR = r(AT * 0.6);
    const per = Math.max(r(media(L.map(p => p.fur || p.at * 0.7)) * 0.95), 1), atr = Object.assign({}, base, secundarios(base), { ESQ, PER: per, DFF: r(DF * (fis ? 1.15 : 0.85)), DFM: r(DF * (fis ? 0.85 : 1.15)) });
    const quer = mVida / M.gp; let dn = 1; for (let d = 2; d <= 4; d++) if (Math.abs(dano(d, AT, mDf) - quer) < Math.abs(dano(dn, AT, mDf) - quer)) dn = d; let tn = L.length < 2 ? 1 : L.length < 5 ? 2 : 3;
    const porRod = () => L.reduce((s, p) => s + ganha(p.at, ESQ) * dano(2, p.at, (atr.DFF + atr.DFM) / 2) * 0.88, 0), F = { vida: arred(porRod() * (M.rod + fases - 1)) }, joga = () => simula({ vida: F.vida, at: atr[k], maior: Math.max(atr.FOR, atr.DES, atr.CAN, atr.AGI), esq: ESQ, df: (atr.DFF + atr.DFM) / 2, dn, tn, fases, mec }, G, 160);
    // afina jogando: primeiro o dano e as vezes; o ataque nunca cai abaixo do grupo (um chefe que não acerta não assusta)
    let s = joga(), pode = true; const piso = r(Math.max(mAt * 0.95, ataquePara(L, 0.45)));
    for (let n = 0; n < 16; n++) {
      const rodOk = clamp((M.rod + fases - 1) / s.rod, 0.7, 1.4);
      if (s.vit < M.vit - 0.1) { if (dn > 1) dn--; else if (tn > 1) tn--; else if (atr[k] > piso) atr[k] = Math.max(piso, r(atr[k] * 0.95)); else if (s.rod > 3.6) F.vida = arred(F.vida * 0.85); else break; s = joga(); }
      else if (pode && s.vit > M.vit + 0.07) { const g0 = [dn, tn, atr[k]]; if (tn < (L.length < 2 ? 2 : L.length < 4 ? 3 : 4)) tn++; else if (dn < 3 && dano(dn + 1, atr[k], mDf) < mVida * 0.6) dn++; else if (atr[k] < mAt * (M.ch + 0.15)) atr[k] = r(atr[k] * 1.05); else { pode = false; continue; } const s1 = joga(); if (s1.vit < M.vit - 0.1) { [dn, tn, atr[k]] = g0; pode = false; } else s = s1; }
      else if (Math.abs(rodOk - 1) > 0.12 && (s.vit > M.vit || rodOk < 1)) { const v0 = F.vida; F.vida = arred(F.vida * rodOk); const s1 = joga(); if (s1.vit < M.vit - 0.1) { F.vida = v0; break; } s = s1; pode = false; } else break;
    }
    const nk = BASE.find(b => b[0] === k)[1], cem = v => Math.round(v * 10), um = dano(dn, atr[k], mDf);
    F.atr = atr; F.atk = { n: 'Golpe', k: TIPO[k], a: k, dn }; F.turns = tn; F.pq = [
      [nk, atr[k], `O grupo tem ${Math.round(media(L.map(p => p.es || 0)))} de Esquiva, em média. Assim ele acerta ${cem(media(L.map(p => ganha(atr[k], p.es || 1))))} em cada 10 golpes.`],
      ['Esquiva', ESQ, `O grupo ataca com ${Math.round(mAt)}, em média. Assim eles acertam ${cem(media(L.map(p => ganha(p.at, ESQ))))} em cada 10.`],
      ['Defesas', `${atr.DFF} e ${atr.DFM}`, `Seguram uns ${Math.round(DF / Math.max(1, bruto) * 100)}% do dano do grupo.`],
      ['Dano do golpe', 'tier ' + ROM[dn], `Passa uns ${Math.round(um)} de dano. Cada um tem ${Math.round(mVida)} de Vida, em média.`],
      ['Por rodada', tn + (tn > 1 ? ' vezes' : ' vez'), L.length < 2 ? 'Porque é uma pessoa só.' : tn < 2 ? 'As mecânicas já machucam bastante.' : `Porque são ${L.length} contra um.`],
      ['Vida', F.vida, `O grupo tira uns ${Math.round(porRod())} por rodada. Dá ${Math.round(joga().rod)} rodadas.`]];
    return F;
  }
  /* ---------------- na tela ---------------- */
  let quem = null, chegou = 0; const grupoDe = () => { const l = EncontroBase.pessoas(); if (!quem || !quem.every(i => l.some(p => p.id === i))) quem = EncontroBase.sugeridos(); return EncontroBase.grupo(quem); };
  const pqs = new Map();      // como o site chegou nos números, por chefe (só enquanto a página está aberta)
  // quem vai jogar, com os números que a conta leu
  function painelGrupo(pintar) {
    const l = EncontroBase.pessoas(), G = grupoDe(), L = (G.l || []).filter(x => x.vida > 0); if (!l.length) return [h('p', { class: 'cm-ajuda', text: 'Não achei fichas de jogadores. A conta usa um grupo de 4, com números comuns.' })];
    return [h('b', { class: 'ge-rot', text: 'Quem vai lutar (clique para pôr ou tirar)' }), h('div', { class: 'cf-q' }, l.map(p => h('button', { type: 'button', class: 'cf-p', 'aria-pressed': String(quem.includes(p.id)), 'data-p': p.id, text: p.nome, onclick: () => { quem = quem.includes(p.id) ? quem.filter(i => i !== p.id) : quem.concat(p.id); pintar(); } }))), tabela(L)];
  }
  const tabela = L => (L.length ? h('table', { class: 'cf-t' }, h('thead', {}, h('tr', {}, ['', 'Vida', 'Ataque', 'Esquiva', 'Defesa'].map(x => h('th', { text: x })))), h('tbody', {}, L.map(p => h('tr', {}, h('th', { text: p.nome }), [p.vida, p.at, p.es, p.df].map(v => h('td', { text: String(Math.round(v)) })))))) : null);
  const porque = pq => (pq ? h('dl', { class: 'cf-pq' }, pq.map(([a, b, c]) => h('div', {}, h('dt', {}, h('span', { text: a }), h('b', { text: String(b) })), h('dd', { text: c })))) : null);
  function sugere(id, dif, pintar) {
    Pacotes.ger(() => {
      const t = T(id); if (!t) return; const C = numeros(t), g = golpe(t), F = calcula(dif, grupoDe(), { fases: C.fases, mec: C.mec, a: g.a }), x = C.extra > 0 ? C.base / C.vida : 1, v1 = Math.max(10, arred(F.vida * x));
      Store.tx('A ficha do chefe', () => { const b = vidaDe(t), c = t.chefe || { seg: 10 }, lt = C.extra > 0 && c.lt ? Object.assign({}, c.lt, { f: c.lt.f.map((f, i) => (i && num(f.hp) ? Object.assign({}, f, { hp: Math.max(5, arred(num(f.hp) * F.vida / C.vida)) }) : f)) }) : c.lt; Store.upd('tokens', id, { atr: F.atr, atk: [Object.assign({}, F.atk, { n: g.n || 'Golpe' })].concat((t.atk || []).slice(1)), turns: F.turns, chefe: Object.assign({}, c, { am: { ESQ: 1, PER: 1, DFF: 1, DFM: 1 } }, lt ? { lt } : null), bars: b ? t.bars.map(z => (z === b ? Object.assign({}, z, { m: v1, v: v1 }) : z)) : t.bars }); });
      pqs.set(id, F.pq); pintar(); UI.toast('A ficha foi preenchida. Confira no último passo.', { key: 'cf', action: 'Desfazer', run: () => { Tools.undo(); pqs.delete(id); pintar(); } });
    });
  }
  function passoConfere(t, K, pintar, ir) {
    if (typeof EncontroBase === 'undefined' || !EncontroBase.pessoas) { Pacotes.ger(() => { if (!chegou) { chegou = 1; pintar(); } }); return [h('p', { class: 'cm-ajuda', text: 'Abrindo as fichas…' })]; }
    const G = grupoDe(), R = confere(t, G), out = [h('p', { class: 'cm-ajuda', text: 'O site joga esta luta 400 vezes, com os números das fichas, e mostra como ela costuma ser. Ele só avisa. Quem decide é você.' })].concat(painelGrupo(pintar));
    if (R.falta) return out.concat(h('div', { class: 'cf-av a' }, h('div', {}, h('b', { text: 'Falta a ficha do chefe' }), h('p', { text: 'Escreva os atributos dele, ou deixe o site preencher.' })), h('button', { type: 'button', class: 'btn primary', id: 'cf-ir', text: 'Ir para a ficha', onclick: () => ir('ficha') })));
    const s = R.s, mx = Math.max(...s.hist), graves = R.av.filter(x => x.cor === 'r').length; out.push(h('h3', { class: 'cf-v ' + (graves ? 'r' : R.av.length ? 'a' : 'v'), id: 'cf-v', text: graves ? 'Precisa de ajuste' : R.av.length ? 'Está bom. Dá para melhorar' : 'Está ótimo' }), h('div', { class: 'cf-m' }, R.q.map(q => h('div', { class: 'cf-mo ' + q.cor, 'data-m': q.id }, h('span', { text: q.n }), h('b', { text: q.t }), h('div', { class: 'cf-b', role: 'img', 'aria-label': `${q.n}: ${q.t}` }, Array.from({ length: 12 }, (_, i) => h('i', { class: i < Math.round(q.v * 12) ? 'on' : '' })))))));
    out.push(...R.av.map(x => h('div', { class: 'cf-av ' + x.cor, 'data-av': x.id }, h('div', {}, h('b', { text: x.t }), h('p', { text: x.d })), x.bt ? h('button', { type: 'button', class: 'btn', 'data-arruma': x.id, text: x.bt, onclick: () => { x.faz(); pintar(); UI.toast('Mudado.', { key: 'cf', action: 'Desfazer', run: () => { Tools.undo(); pintar(); } }); } }) : x.ir ? h('button', { type: 'button', class: 'btn', text: x.ir === 'mec' ? 'Ver as mecânicas' : 'Ver as fases', onclick: () => ir(x.ir) }) : null)));
    out.push(h('div', { class: 'cf-h' }, h('span', { text: 'Em que rodada a luta acaba' }), h('div', { class: 'cf-hb', role: 'img', 'aria-label': `Em média, na rodada ${Math.round(s.rod)}` }, s.hist.slice(1, 16).map((v, i) => h('div', {}, h('i', { style: { height: Math.round(v / mx * 84) + 'px' }, class: i + 1 >= 5 && i + 1 <= 7 ? 'bom' : '' }), h('small', { text: String(i + 1) }))))), h('p', { class: 'cm-ajuda', text: `Em média, ${s.caem < 0.5 ? 'ninguém cai' : s.caem < 1.5 ? 'uma pessoa cai' : Math.round(s.caem) + ' pessoas caem'}. A conta não sabe das habilidades, das cartas nem das invocações: se o grupo usa muitas, deixe o chefe um pouco acima.` })); return out;
  }
  return { BASE, SEG, secundarios, poeAtr, numeros, simula, calcula, confere, sugere, passoFicha, passoConfere, ganha, tabela, porque, tierMax };
})();
