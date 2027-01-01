/* ---------------------------------------------------------------
   10i9x2. O CENÁRIO QUE MUDA (lote 569, pedido do Dalmo): o que as marcas novas do Pincel (Shift+D) fazem.
   · Teto que cai: as pedras caem na tela de todos; o mestre vê quem está embaixo e dá o dano.
   · Buraco: quem está em cima, o mestre decide: machuca, cai no andar de baixo ou se segura. Chão trincado: vira buraco quando o mestre quiser.
   · Muro de pedra e de gelo: barram o caminho de verdade (s.vs: tapam a visão também). A borracha abre passagem.
   · Plataforma e chão afundado têm altura, com as regras do Relevo (custo, queda, vantagem).
   · As nuvens ficam por cima dos tokens. · s.sp: a marca se espalha; a cada rodada o site pergunta.
   · As reações: o que é novo no chão e encosta em outra coisa (fogo no óleo, água na lava, faísca no gás…). O site avisa, o mestre confirma,
     e uma reação pode puxar outra. Vale para o Pincel, as habilidades, os golpes e as cartas.
   --------------------------------------------------------------- */
const Destruicao = (() => {
  const sc0 = () => Store.scene(), T = id => Store.get('tokens', id), S = id => Store.get('shapes', id), marca = s => s && s.k === 'marca', tipo = s => s.m, toast = (x, o) => UI.toast(x, o), { h1, quad } = GolpeArte;
  const NUVEM = /^n(fumaca|vapor|veneno|gas|trovao|nevoa)$/, MURO = /^muro(gelo)?$/, ALTURA = { elevado: 1.5, fosso: -1.5, buraco: -3 };
  const dentro = (s, x, y) => Pincel.dentro(s, x, y), solido = t => !t.prop && !t.conds.includes('morto') && !t.conds.includes('voando') && !t.flu && !Tornado.preso(t.id), noChao = s => sc0().tokens.filter(t => solido(t) && dentro(s, ...tokC(t, sc0()))), perna = l => (l.length < 3 ? l.join(' e ') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
  const bate = (x, y, r, c) => GolpeEsp.manda({ g: 'impacto', a: '', b: '', c: c || '#ff9a3a', r, ms: 900, pts: [[Math.round(x), Math.round(y)]], bat: [[0, 'treme']] });
  const janela = (l, n, nota, d, c) => ChefeMec.janela([{ mec: { k: 'arremesso', n, dn: d, c: c || '', de: '', jv: 1, sd: 1 } }], null, l.map(t => ({ t: T(t.id) || t, nota })));

  /* ---------------- os muros: as paredes que andam com a marca ---------------- */
  function paredes(s, pts) {
    const c = sc0().cell, L = pts.length > 1 ? pts : [[pts[0][0] - c * 0.45, pts[0][1]], [pts[0][0] + c * 0.45, pts[0][1]]]; let a = L[0], n = 0;
    for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - a[0], L[i][1] - a[1]); if (d < c * 0.4 && i < L.length - 1) continue; const k = Math.max(1, Math.ceil(d / (c * 0.8))); for (let u = 0; u < k && n < 160; u++, n++) Store.add('walls', { id: uid('w'), k: s.vs ? 'wall' : 'mureta', inv: true, mrc: s.id, x1: a[0] + (L[i][0] - a[0]) * u / k, y1: a[1] + (L[i][1] - a[1]) * u / k, x2: a[0] + (L[i][0] - a[0]) * (u + 1) / k, y2: a[1] + (L[i][1] - a[1]) * (u + 1) / k }); a = L[i]; }
  }
  // a marca saiu (ou a borracha passou): a parede dela sai junto
  Store.aoFechar(tx => { if (!isGM() || !(tx.fwd || []).some(o => o.c === 'shapes' && o.t !== 'add')) return; const sc = sc0(); if (!sc) return; for (const w of sc.walls.slice()) if (w.mrc) { const s = S(w.mrc); if (!s || !MURO.test(s.m) || !dentro(s, (w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2)) Store.del('walls', w.id); } });

  /* ---------------- depois da pincelada (dentro da mesma gravação) ---------------- */
  function pintou(novas, pts) { for (const s of novas) if (MURO.test(s.m)) paredes(s, pts); }
  // e logo depois dela: o que cai, e quem está embaixo
  function depois(novas) {
    const c = sc0().cell, te = novas.filter(s => s.m === 'teto'); if (!te.length) return;
    const P = []; for (const s of te) P.push([s.x + s.w / 2, s.y + s.h / 2]); GolpeEsp.manda({ g: 'tetocai', a: '', b: '', c: '#b8a488', r: te[0].w / c / 2, ms: 1500, pts: P.slice(0, 12).map(q => q.map(Math.round)), bat: [[380, 'treme'], [700, 'treme']] });
    const l = [...new Set(te.flatMap(noChao))]; if (l.length) setTimeout(() => toast(`O teto caiu em cima de ${perna(l.map(tokName))}.`, { key: 'des-teto', long: true, action: 'Dar o dano', run: () => janela(l, 'O teto desabou', 'estava embaixo', 3, 'caido') }), 900);
  }
  GolpeArteMais.passa.tetocai = (x, { s, T0, P, c }) => { P.forEach((p, n) => { const R = c * Math.max(0.6, s.r || 1); for (let i = 0; i < 7; i++) { const e = h1(i, n + 3) * 420, u = (T0 - e) / 380, a = h1(i, n) * TAU, d = R * Math.sqrt(h1(n, i)) * 0.9, X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d * 0.9, z = c * (0.22 + h1(i, 7 + n) * 0.3); if (u < 0) continue; if (u < 1) { quad(x, X, Y, z * (0.5 + u * 0.8), '#000000', 0.25 + u * 0.3); const al = (1 - u * u) * c * 6; quad(x, X, Y - al, z * 1.25, '#2c2422', 1); quad(x, X - z * 0.08, Y - al - z * 0.1, z, '#8f7f6c', 1); quad(x, X - z * 0.25, Y - al - z * 0.3, z * 0.4, '#c4b69e', 1); } else GolpeArte.poeira(x, X, Y, (u - 1) / 1.8, c * 0.9, i + n); } }); };

  /* ---------------- o buraco e o chão trincado ---------------- */
  const noBuraco = new Set(); let cena = null, tm = 0;
  function embaixo() { const sc = sc0(), n = Andares.nivelDe(sc.id); return [...new Set(sc.tokens.filter(Andares.ehPassagem).map(t => t.cena))].filter(id => Store.S.scenes[id] && Andares.nivelDe(id) < n).slice(0, 3); }
  function cai(ids) {
    const B = sc0().shapes.filter(s => marca(s) && s.m === 'buraco'), l = ids.map(T).filter(t => t && B.some(s => dentro(s, ...tokC(t, sc0())))); if (!l.length) return toast('Ninguém está em cima do buraco agora.'); const nomes = perna(l.map(tokName)), A = embaixo(), va = (para, dn) => { UI.closeModal(); if (para) { Nuvem.levarParaAndar(l.map(t => t.id), para); toast(nomes + (l.length > 1 ? ' caíram' : ' caiu') + ' no andar de baixo.'); } else janela(l, 'A queda', 'caiu no buraco', dn, 'caido'); };
    UI.modal({ title: nomes + (l.length > 1 ? ' estão no buraco' : ' está no buraco'), body: h('div', { class: 'des-cai' }, h('p', { text: 'O que acontece?' }), h('button', { type: 'button', class: 'btn primary', id: 'des-fundo', onclick: () => va('', 3) }, 'Cai e se machuca'), A.map(id => h('button', { type: 'button', class: 'btn', 'data-andar': id, onclick: () => va(id) }, 'Cai no andar de baixo: ' + (Store.S.scenes[id].name || 'sem nome'))), h('button', { type: 'button', class: 'btn', onclick: () => UI.closeModal() }, 'Se segura na beira')) });
  }
  function olhaBuraco() {
    const sc = sc0(); if (!sc || !isGM()) return; const nova = cena !== sc.id; if (nova) { noBuraco.clear(); cena = sc.id; } const B = sc.shapes.filter(s => marca(s) && s.m === 'buraco'); if (!B.length) { noBuraco.clear(); return; }
    const novos = []; for (const t of sc.tokens) { const on = solido(t) && !t.hidden && B.some(s => dentro(s, ...tokC(t, sc))); if (on && !noBuraco.has(t.id) && !nova) novos.push(t.id); if (on) noBuraco.add(t.id); else noBuraco.delete(t.id); }
    if (novos.length) toast(`${perna(novos.map(i => tokName(T(i))))} ${novos.length > 1 ? 'estão' : 'está'} em cima do buraco.`, { key: 'des-buraco', long: true, action: 'Cair', run: () => cai(novos) });
  }
  const trincas = () => sc0().shapes.filter(s => marca(s) && s.m === 'trinca');
  function cede() { const l = trincas(); if (!l.length) return; for (const s of l.slice(0, 4)) bate(s.x + s.w / 2, s.y + s.h / 2, 1.4, '#b8a488'); Store.tx('O chão cede', () => l.forEach(s => Store.upd('shapes', s.id, { m: 'buraco', f: undefined, nt: Date.now() }))); }

  /* ---------------- o que se espalha ---------------- */
  const PODE = new Set(['chamas', 'acido', 'lavap', 'fel', 'iroma', 'poca', 'gosma', 'geada', 'gelo', 'trevas', 'mata', 'neve', 'areia', 'podridao', 'carne', 'teias', 'cogumelo', 'cristais', 'raizes', 'trinca', 'lama', 'nfumaca', 'nveneno', 'ngas', 'nnevoa', 'oleo', 'sangue']), quem = () => sc0().shapes.filter(s => marca(s) && s.sp);
  function maior(s, q) {
    const c = sc0().cell, tz = s.tz ? s.tz.map(z => [z[0]].concat(z.slice(1).map((v, i) => v + (i % 2 ? s.y : s.x)))) : [[Math.min(s.w, s.h), s.x + s.w / 2, s.y + s.h / 2]], w = Math.max(...tz.map(z => z[0])); if (w > c * 14) return null;
    const n = Pincel.monta(s.m, tz.map(z => [z[0] + c * q].concat(z.slice(1))), null), o = { x: n.x, y: n.y, w: n.w, h: n.h, tz: n.tz }; if (s.bo) o.bo = s.bo.map(z => z.map((v, i) => (i ? v + (i % 2 ? s.x - n.x : s.y - n.y) : v))); return o;
  }
  function espalha(ids) { const l = ids.map(S).filter(marca), ok = []; Store.tx('O chão se espalha', () => { for (const s of l) { const o = maior(s, 1); if (o) { Store.upd('shapes', s.id, o); ok.push(s.id); } } }); if (ok.length) verifica(ok); else toast('Já se espalhou o máximo.'); }
  let vez = null;
  function rodada() {
    const sc = sc0(), t = sc && sc.turn, r = t && t.on ? t.round || 1 : 0, k = sc ? sc.id + ':' + r : ''; if (!sc || !isGM()) return; if (vez === null || vez.split(':')[0] !== sc.id || !r) { vez = k; return; } if (vez === k) return; const subiu = r > Number(vez.split(':')[1]); vez = k; if (!subiu) return;
    const l = quem(), nomes = [...new Set(l.map(s => Marcas.TIPOS[s.m].n.toLowerCase()))]; if (l.length) toast(`Quer se espalhar: ${perna(nomes.slice(0, 4))}.`, { key: 'des-esp', long: true, action: 'Espalhar', run: () => espalha(l.map(s => s.id)) });
    if (trincas().length) toast('O chão trincado está por um fio.', { key: 'des-tri', long: true, action: 'O chão cede', run: cede });
  }

  /* ---------------- as reações ---------------- */
  const fresca = s => Math.abs(horaMesa() - (s.nt || 0)) < 9000, G = {
    lava: s => s.m === 'lavap', chama: s => s.m === 'chamas' || s.m === 'sfogo' || (s.m === 'queimado' && !s.pin && fresca(s)), faisca: s => s.m === 'eletrica' || s.m === 'ntrovao' || !!s.ele || (/^(raio|faiscas)$/.test(s.m) && !s.pin && fresca(s)),
    agua: s => s.m === 'poca', frio: s => /^(gelo|geada|sgelo|neve|murogelo)$/.test(s.m), oleo: s => s.m === 'oleo', planta: s => /^(raizes|mata|teias|folhas|lascas|petalas|flores|serragem|papel)$/.test(s.m), gas: s => /^n(gas|veneno)$/.test(s.m), nuvem: s => NUVEM.test(s.m) && s.m !== 'ntrovao',
    vento: s => s.m === 'ventania' || (s.m === 'vento' && fresca(s)), acido: s => s.m === 'acido', luz: s => s.m === 'luz' && fresca(s), mal: s => /^(trevas|podridao|carne|sombra)$/.test(s.m), areia: s => s.m === 'areia', podre: s => s.m === 'podridao', verde: s => /^(mata|flores|raizes)$/.test(s.m) };
  const C_DE = { chamas: 'fogo', poca: 'molhado', gelo: 'resfriado', obsidiana: '', nvapor: 'cego', podridao: 'veneno', vidro: '' }, vira = (s, m, ex) => Store.upd('shapes', s.id, Object.assign({ m, nt: Date.now(), ele: undefined, sp: PODE.has(m) ? s.sp : undefined }, s.f ? { f: m in C_DE && !C_DE[m] ? undefined : Object.assign({}, s.f, { c: C_DE[m] || '' }) } : null, ex));
  const meio = s => { const d = Pincel.discos(s), q = d[Math.floor(d.length / 2)]; return [q[0], q[1]]; };
  function explode(gas) {
    const c = sc0().cell, D = Pincel.discos(gas), P = [], gente = noChao(gas).concat(sc0().tokens.filter(t => !t.prop && !solido(t) && !t.conds.includes('morto') && dentro(gas, ...tokC(t, sc0())))); for (const [x, y, r] of D) if (P.length < 6 && !P.some(q => Math.hypot(q[0] - x, q[1] - y) < c * 1.8)) P.push([x, y, clamp(r, c * 0.7, c * 2)]);
    Store.del('shapes', gas.id); P.forEach((q, i) => setTimeout(() => bate(q[0], q[1], q[2] / c + 0.8), i * 120)); const cena0 = Store.S.current; setTimeout(() => { if (Store.S.current !== cena0) return; Marcas.aplicar(sc0(), P.map(q => ['explosao', q[0], q[1], q[2]]), 'A explosão marca o chão'); if (gente.length) janela(gente, 'O gás explodiu', 'estava no gás', 3, 'fogo'); }, 750);
  }
  // [um, outro, o que se lê, o que acontece]
  const REGRAS = [
    ['chama', 'gas', 'O fogo encostou no gás: explode!', (a, b) => explode(b)], ['lava', 'gas', 'A lava encostou no gás: explode!', (a, b) => explode(b)], ['faisca', 'gas', 'A faísca encostou no gás: explode!', (a, b) => explode(b)],
    ['lava', 'agua', 'Água na lava: a lava vira pedra e sobe vapor.', (a, b) => { vira(a, 'obsidiana'); vira(b, 'nvapor'); }], ['lava', 'frio', 'Gelo na lava: a lava vira pedra e o gelo derrete.', (a, b) => { vira(a, 'obsidiana'); vira(b, 'poca'); }],
    ['chama', 'oleo', 'O fogo encostou no óleo: incendeia!', (a, b) => vira(b, 'chamas')], ['lava', 'oleo', 'A lava encostou no óleo: incendeia!', (a, b) => vira(b, 'chamas')], ['faisca', 'oleo', 'A faísca encostou no óleo: incendeia!', (a, b) => vira(b, 'chamas')],
    ['chama', 'agua', 'A água apaga o fogo e sobe vapor.', (a, b) => { vira(a, a.m === 'chamas' ? 'nvapor' : 'queimado'); void b; }], ['chama', 'frio', 'O fogo derrete o gelo.', (a, b) => vira(b, 'poca')],
    ['chama', 'planta', 'O fogo encostou no que queima: pega fogo!', (a, b) => vira(b, 'chamas')], ['lava', 'planta', 'A lava encostou no que queima: pega fogo!', (a, b) => vira(b, 'chamas')],
    ['faisca', 'agua', 'A corrente passa para a água.', (a, b) => Store.upd('shapes', b.id, Object.assign({ ele: 1 }, b.f || a.f ? { f: Object.assign({ d: 2 }, b.f, { c: 'eletrizado' }) } : null))], ['faisca', 'areia', 'O raio na areia: vira vidro.', (a, b) => vira(b, 'vidro')],
    ['frio', 'agua', 'A água congela.', (a, b) => vira(b, 'gelo')], ['vento', 'nuvem', 'O vento leva a nuvem embora.', (a, b) => Store.del('shapes', b.id)], ['vento', 'chama', 'O vento sopra o fogo: ele se espalha.', (a, b) => { const o = maior(b, 1.6); if (o) Store.upd('shapes', b.id, o); }],
    ['agua', 'acido', 'A água dilui o ácido.', (a, b) => vira(b, 'poca')], ['luz', 'mal', 'A luz limpa a maldição.', (a, b) => Store.del('shapes', b.id)], ['podre', 'verde', 'A podridão apodrece as plantas.', (a, b) => vira(b, 'podridao')],
  ];
  const vale = (r, a, b) => !(r[0] === 'faisca' && r[1] === 'agua' && (b.ele || a.m === 'poca')) && !(r[0] === 'faisca' && a.m === 'poca' && b.m === 'poca');
  let fila = [], tf = 0; const feitas = new Set();
  // as tochas e fogueiras acesas também contam como fogo
  const fogos = () => sc0().tokens.filter(t => t.prop && !t.hidden && (Props.P[t.prop] || {}).fogo && !(t.light && t.light.on === false));
  function verifica(ids) {
    const sc = sc0(); if (!sc || !isGM()) return; const todas = sc.shapes.filter(s => marca(s) && s.m !== 'cenario'); let n = 0;
    for (const id of ids) { const s = S(id); if (!marca(s)) continue; for (const o of todas) { if (o.id === s.id || !Pincel.tocam(s, o)) continue; for (const r of REGRAS) { const par = G[r[0]](s) && G[r[1]](o) ? [s, o] : G[r[0]](o) && G[r[1]](s) ? [o, s] : null; if (!par || !vale(r, ...par)) continue; const k = par[0].id + par[0].m + '|' + par[1].id + par[1].m + (par[1].w | 0); if (feitas.has(k) || fila.some(f => f.k === k)) break; fila.push({ k, r, a: par[0].id, b: par[1].id, ma: par[0].m, mb: par[1].m }); n++; break; } }
      if (G.oleo(s) || G.gas(s)) { const f = fogos().find(t => dentro(s, ...tokC(t, sc))); if (f) { const k = f.id + '|' + s.id; if (!feitas.has(k) && !fila.some(q => q.k === k)) { const r = REGRAS[G.gas(s) ? 0 : 5]; fila.push({ k, r, a: '', b: s.id, mb: s.m, tx: `${tokName(f)}: ${r[2].replace(/^O fogo/, 'o fogo')}` }); n++; } } } }
    if (n) { clearTimeout(tf); tf = setTimeout(avisa, 140); }
  }
  function avisa() {
    fila = fila.filter(f => (!f.a || (S(f.a) && S(f.a).m === f.ma)) && S(f.b) && S(f.b).m === f.mb); if (!fila.length) return; const um = fila[0].tx || fila[0].r[2], outras = new Set(fila.map(f => f.r)).size - 1;
    toast(um + (outras > 0 ? ` E mais ${outras === 1 ? 'uma reação' : outras + ' reações'}.` : ''), { key: 'des-reage', long: true, action: 'Reagir', run: reage });
  }
  function reage() {
    const l = fila; fila = []; const mex = new Set(), cena0 = Store.S.current; if (!l.length) return; if (feitas.size > 400) feitas.clear();
    Store.tx('As coisas reagem', () => { for (const f of l.slice(0, 24)) { const a = f.a ? S(f.a) : null, b = S(f.b); if ((f.a && (!a || a.m !== f.ma)) || !b || b.m !== f.mb) continue; feitas.add(f.k); const [x, y] = meio(b); f.r[3](a, b); mex.add(f.b); if (f.a) mex.add(f.a); if (mex.size < 8 && !/explode/.test(f.r[2])) GolpeEsp.manda({ g: 'reacao', a: '', b: '', c: /vapor|água|gelo|congela|dilui/i.test(f.r[2]) ? '#d8ecf8' : /luz/.test(f.r[2]) ? '#fff2b0' : '#ff9a3a', r: 1, ms: 800, pts: [[Math.round(x), Math.round(y)]], bat: [[0, 'som']] }); } });
    setTimeout(() => { if (Store.S.current === cena0) verifica([...mex].filter(S)); }, 500);      // uma reação puxa a outra
  }
  GolpeArteMais.passa.reacao = (x, { s, T0, P, c }) => { const u = T0 / s.ms; for (let i = 0; i < 26; i++) { const a = h1(i, s.seed) * TAU, d = c * (0.3 + u * 1.6) * h1(s.seed, i); quad(x, P[0][0] + Math.cos(a) * d, P[0][1] + Math.sin(a) * d * 0.7 - u * c * (0.8 + h1(i, 2)), c * 0.2 * (1 - u * 0.6), i % 3 ? s.c : '#ffffff', 1 - u); } };
  Store.on('commit', e => { if (!isGM()) return; clearTimeout(tm); tm = setTimeout(() => { olhaBuraco(); rodada(); }, 350); if (!e || e.undo || e.remote) return; const ids = [...new Set((e.ops || []).filter(o => o.c === 'shapes' && o.t === 'add' && o.v && marca(o.v) && o.v.m !== 'cenario').map(o => o.v.id))]; if (ids.length && ids.length < 60) setTimeout(() => verifica(ids), 60); });
  Store.on('scene', () => { fila = []; feitas.clear(); vez = null; clearTimeout(tm); tm = setTimeout(() => { olhaBuraco(); rodada(); }, 600); });

  /* ---------------- as nuvens, por cima de todos ---------------- */
  const COR_N = { nfumaca: ['#2e2c34', '#54515c', '#85818c'], nvapor: ['#a8bccb', '#d4e2ec', '#ffffff'], nveneno: ['#3c1f58', '#7436a0', '#b978e0'], ngas: ['#5c6a1e', '#a0b436', '#e0ee84'], ntrovao: ['#1c2036', '#3a4266', '#6c769e'], nnevoa: ['#8c98a4', '#bcc6ce', '#e8eef2'] }, FORCA = { nfumaca: 0.62, nvapor: 0.5, nveneno: 0.55, ngas: 0.42, ntrovao: 0.66, nnevoa: 0.46 }, memo = new Map();
  function tufos(s, c) { const k = [s.x, s.y, s.w, s.h, s.tz ? s.tz.length + ':' + s.tz[0][0] : '', s.bo ? s.bo.length : 0].join(), m = memo.get(s.id); if (m && m.k === k) return m.l; const l = [], D = Pincel.discos(s); let v = 0; const area = D.reduce((n, d) => n + Math.min(d[2] / c, 4) ** 2, 0), N = clamp(Math.round(area * 3.2), 7, 90); while (l.length < N && v++ < N * 12) { const d = D[Math.floor(h1(v, 1 + s.seed % 97) * D.length)], a = h1(v, 2) * TAU, r = d[2] * Math.sqrt(h1(v, 3)), x = d[0] + Math.cos(a) * r, y = d[1] + Math.sin(a) * r; if (dentro(s, x, y) && !l.some(q => Math.hypot(q[0] - x, q[1] - y) < c * 0.34)) l.push([x, y, c * (0.48 + h1(v, 4) * 0.42), v]); } l.sort((a, b) => a[1] - b[1]); if (memo.size > 80) memo.clear(); memo.set(s.id, { k, l }); return l; }
  // o jogador só vê os tufos que estão no campo de visão dele (confere a cada meio segundo)
  const vistos = new Map(); function aVista(s, L) { if (isGM()) return L; const n = performance.now(), m = vistos.get(s.id); if (m && n - m.t < 500 && m.de === L) return m.l; const l = L.filter(p => Vision.canSee(p[0], p[1])); if (vistos.size > 80) vistos.clear(); vistos.set(s.id, { t: n, de: L, l }); return l; }
  const nuvens = sc => sc.shapes.filter(s => marca(s) && NUVEM.test(s.m)), tem = sc => !!sc && sc.shapes.some(s => marca(s) && NUVEM.test(s.m));
  function ceu(x, sc, c, t) {
    for (const s of nuvens(sc)) {
      const L = aVista(s, tufos(s, c)), P = COR_N[s.m], q = Math.max(2, c * 0.1), al = FORCA[s.m] * (s.ateR != null || s.ateT != null ? 0.5 + 0.5 * Marcas.resta(s) : 1), pos = ([X, Y, r, v]) => [X + Math.sin(t * 0.5 + v) * c * 0.22, Y + Math.cos(t * 0.37 + v * 1.7) * c * 0.12 - c * 0.22, r * (1 + 0.08 * Math.sin(t * 0.9 + v * 2.3))];
      const raio = s.m === 'ntrovao' && h1(Math.floor(t * 7), s.seed % 50) > 0.9; for (const [k, dx, dy, e, a] of [[0, 0, 0.14, 1, al], [1, 0, 0, 0.84, al], [2, -0.16, -0.2, 0.5, al * 0.9]]) { x.fillStyle = raio && k ? '#d4e2ff' : P[k]; x.globalAlpha = a; x.beginPath(); for (const T of L) { const [X, Y, r] = pos(T), R = r * e, v = T[3]; for (let b = 0; b < 5; b++) { const g = b * 1.257 + v + t * 0.12 * (v % 2 ? 1 : -1), z = b ? R * (0.42 + h1(v, b) * 0.26) : R * 0.72, px = X + dx * r + (b ? Math.cos(g) * R * 0.62 : 0), py = Y + dy * r + (b ? Math.sin(g) * R * 0.5 : 0); x.moveTo(px + z, py); x.arc(px, py, z, 0, TAU); } } x.fill(); }
      if (raio) { const [X, Y] = pos(L[Math.floor(h1(Math.floor(t * 7), 3) * L.length)] || [0, 0, 1, 1]); GolpeArte.raios(x, X, Y, c * 1.1, 3, '#ffffff', t, c * 0.06); }
      if (s.m === 'ngas' || s.m === 'nveneno') for (let i = 0; i < Math.min(26, L.length); i++) { const u = (t * (0.18 + h1(i, 5) * 0.2) + h1(i, 9)) % 1, [X, Y] = pos(L[i]); quad(x, X + Math.sin(u * 6 + i) * c * 0.3, Y + c * 0.3 - u * c, q * (1.3 - Math.abs(u - 0.5)), s.m === 'ngas' ? '#f4ffb0' : '#e0b0ff', Math.sin(u * Math.PI)); }
    }
  }
  { const f0 = GolpeArteMais.frenteExtra; GolpeArteMais.frenteExtra = (x, sc, c, t, gm) => { if (tem(sc)) ceu(x, sc, c, t); if (f0) f0(x, sc, c, t, gm); }; }

  /* ---------------- a altura da plataforma e do chão afundado ---------------- */
  const altas = sc => sc.shapes.filter(s => marca(s) && ALTURA[s.m]), altura = (sc, x, y) => { const s = altas(sc).reverse().find(q => dentro(q, x, y)); return s ? ALTURA[s.m] : 0; };
  const figura = (g, id, w, hh) => { const P = COR_N[id]; P.forEach((cor, k) => { g.fillStyle = cor; for (let i = 0; i < 9; i++) { const X = w * (0.14 + 0.72 * (i / 8)), Y = hh * (0.55 + (h1(i, 3) - 0.5) * 0.4) - k * 2, r = hh * (0.2 + h1(i, 5) * 0.12) * (1 - k * 0.3); for (let j = -Math.ceil(r); j <= r; j++) for (let q = -Math.ceil(r); q <= r; q++) if (q * q + j * j <= r * r) g.fillRect(Math.round(X + q), Math.round(Y + j), 1, 1); } }); if (id === 'ntrovao') { g.fillStyle = '#fff27a'; for (const [a, b] of [[24, 12], [23, 14], [22, 16], [24, 16], [25, 17], [24, 19], [23, 21], [22, 23]]) g.fillRect(a, b, 2, 2); } };
  return { figura, pintou, depois, verifica, reage, cede, cai, espalha, trincas, quem, PODE, NUVEM, MURO, REGRAS, tem, altura, temAltura: sc => altas(sc).length > 0, get fila() { return fila; } };
})();
