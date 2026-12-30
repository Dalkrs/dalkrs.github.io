/* ---------------------------------------------------------------
   10h5g. OS EFEITOS DA CIDADE (lote 537) — presos a um bairro (as partes vizinhas do mesmo tipo). Quando o grupo entra, o site pergunta
   ao mestre: Ligar, Agora não ou Nunca. Nada liga sozinho, e o que está ligado tem sempre o botão Desligar à vista.
   No plano: P.ef = [{ id, k, c: uma parte do bairro, no, se (só do mestre), tx, sm, qt, nq: nunca, ja: já foi usado, at: { … } o que está
   ligado }] e P.tira: os efeitos do mapa que ficaram em partes guardadas e somem quando elas voltarem.
   Os efeitos da cidade dizem COMO O BAIRRO ESTÁ, e o acerta() deixa o que está à vista desse jeito: a parte que nasce com o motim
   ligado já nasce em motim, e a que volta do cofre depois de desligado volta ao normal. O que mudou fica marcado no próprio token, na
   própria parede (efc: { e: de qual efeito, v: como era, novo: 1 se só existe por causa dele }); o jogador não recebe a marca.
   --------------------------------------------------------------- */
const CidadeEfeitos = (() => {
  const B = CidadeBase;
  // [nome, o que faz (para o mestre), o grupo, uma vez só]
  const EF = {
    recolher: ['Toque de recolher', 'Anoitece, os moradores somem e ficam os guardas', 'Da cidade'], alarme: ['Alarme', 'Toca o sino e os guardas ficam em alerta', 'Da cidade'], batedor: ['Batedor de carteira', 'Um morador é ladrão, e só você sabe qual', 'Da cidade'],
    motim: ['Motim', 'Os moradores viram inimigos', 'Da cidade'], portoes: ['Portões fechados', 'Ninguém entra nem sai do bairro', 'Da cidade'], festa: ['Dia de festa', 'Bandeirolas, músicos e mais gente', 'Da cidade'], doenca: ['Doença', 'Moradores doentes; o grupo faz um teste', 'Da cidade'],
    neblina: ['Neblina', 'A neblina cobre a cidade', 'Clima'], tempestade: ['Tempestade', 'Chuva forte e trovão', 'Clima'],
    tremor: ['O chão treme', 'A tela treme e abrem buracos', 'Perigo', 1], desaba: ['Desabamento', 'Caem pedras no bairro', 'Perigo', 1], incendio: ['Incêndio', 'Fogo e fumaça no bairro', 'Perigo'], enchente: ['Enchente', 'A água cobre as ruas', 'Perigo'], emboscada: ['Emboscada', 'Inimigos aparecem em volta do grupo', 'Perigo', 1],
    espirito: ['Zona espiritual', 'O mundo espiritual aparece', 'Sobrenatural'], corrupcao: ['Corrupção', 'Uma mancha que cresce', 'Sobrenatural'], sombra: ['Sombra enorme', 'Algo grande passa no céu', 'Sobrenatural', 1],
    texto: ['Texto na tela', 'Uma frase para todos lerem', 'Cena', 1], som: ['Som', 'Um som para todos', 'Cena', 1],
  };
  // o que cada tipo de bairro já traz pronto
  const DO_BAIRRO = { pobre: 'batedor', militar: 'alarme', cemiterio: 'espirito', centro: 'festa', prisao: 'motim', nobre: 'portoes', residencial: 'recolher', porto: 'doenca', ruinas: 'desaba', magitec: 'tremor' };
  const nome = e => e.no || (EF[e.k] || [''])[0], P_ = sc => (sc && sc.gm && !sc.gm.pub && sc.gm.f && sc.gm.f.k === 'cidade' ? sc.gm.f.p : null), copia = o => JSON.parse(JSON.stringify(o));
  const parteDe = (g, x, y) => { const a = Math.floor(x / g.P), b = Math.floor(y / g.Q); return a < 0 || b < 0 || a >= g.NX || b >= g.NY ? -1 : b * g.NX + a; }, daCoisa = (sc, x, y) => parteDe(sc.gm, x / sc.cell + sc.gm.x0 * sc.gm.P, y / sc.cell + sc.gm.y0 * sc.gm.Q), meio = (t, sc) => [t.x + (t.size || 1) * sc.cell / 2, t.y + (t.size || 1) * sc.cell / 2];
  // (lote 538) a vida de cada morador no motim (e.hp, o mestre escolhe) e o atributo do teste da doença (e.atr; Vitalidade, se ele não mudar)
  const ATRS = [['VIT', 'Vitalidade'], ['FOR', 'Força'], ['DES', 'Destreza'], ['CAN', 'Canalização'], ['AGI', 'Agilidade'], ['ESQ', 'Esquiva'], ['FUR', 'Furtividade'], ['PER', 'Percepção']], atrDe = e => ATRS.find(a => a[0] === e.atr) || ATRS[0], VIDAS = [5, 10, 20, 30, 50, 100];
  const hpLimpo = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 1 ? Math.min(9999, n) : null; }, hpDe = e => hpLimpo(e.hp) || hpLimpo((barDefaults()[0] || {}).m) || 10, vidaDe = e => { const b = barDefaults()[0], n = hpDe(e); return b ? [Object.assign(b, { m: n, v: n, on: true })] : []; };
  function mudaVida(id, v) {      // com o motim ligado: quem já apanhou continua com o mesmo dano
    const n = hpLimpo(v), sc = Store.scene(); if (!n) return false; const P = muda(R => { achar(R, id).hp = n; }), e = P && achar(P, id); if (!e || !e.at) return !!e; const ops = []; for (const s of [Store.scene()].concat(MundoGrande.irmas(sc))) { const l = s.tokens.filter(t => t.efc && t.efc.e === id && t.bars && t.bars.length).map(t => ({ t: 'upd', c: 'tokens', id: t.id, p: { bars: t.bars.map((b, i) => (i ? b : Object.assign({}, b, { m: n, v: clamp(n - Math.max(0, b.m - b.v), 0, n) }))) } })); if (l.length) Store.remoteIn(s.id, l); ops.push(l.length); } return true;
  }
  const guarda = t => t.name === Gente.T.guarda[0] || Rondas.ehGuarda(t);
  // grava o plano em todas as janelas do mundo, com o que mudar(P) fizer nele
  function muda(mudar) { const sc = Store.scene(), P0 = P_(sc); if (!P0) return null; const P = copia(P0); mudar(P); MundoGrande.plano(sc, P); return P; }
  const achar = (P, id) => (P.ef || []).find(e => e.id === id);

  /* ---- como o bairro está: o que muda em cada token e em cada parede ---- */
  function mudaToken(e, t) {      // → os campos novos, ou null
    if (t.prop || t.owner || t.char) return null;
    if (e.k === 'recolher') return t.pov && !guarda(t) && !t.hidden ? { hidden: true } : null;
    if (e.k === 'alarme') return guarda(t) ? Object.assign({ alerta: 'alerta' }, t.ronda ? null : { ronda: Rondas.novaRonda({ dir: hashStr(t.id) % 360 }) }) : null;
    if (e.k === 'motim') return !t.pov || guarda(t) ? null : t.name === Gente.T.crianca[0] ? { hidden: true } : { lado: 'Inimigo', bars: vidaDe(e), barVis: 'bar' };
    if (e.k === 'doenca') return t.pov && hashStr(t.id + e.id) % 100 < 45 ? { conds: (t.conds || []).filter(c => c !== 'doente').concat('doente') } : null;
    if (e.k === 'batedor') return e.at.tk === t.id ? { notes: ('BATEDOR DE CARTEIRA. ' + (t.notes || '')).slice(0, 2000) } : null;
    return null;
  }
  // o que nasce por causa do efeito numa parte: { walls, tokens } (ids fixos, para não nascer duas vezes)
  function nasce(sc, P, e, i, dentro) {
    const g = sc.gm, c = sc.cell, [cx, cy] = [i % P.W, (i / P.W) | 0], X0 = cx * g.P, Y0 = cy * g.Q, L = (x, y) => [(x - g.x0 * g.P) * c, (y - g.y0 * g.Q) * c], out = { walls: [], tokens: [] }, efc = { e: e.id, v: {}, novo: 1 }, casca = { cell: c, cols: sc.cols, rows: sc.rows, tokens: [] };
    const obj = (id, x, y, s, n) => { if (!Props.P[id]) return; const [a, b] = L(x, y), t = Props.novo(casca, id, a, b, s || 1, false); t.id = 'tk_e' + e.id + '_' + i + n; t.efc = efc; out.tokens.push(t); };
    if (e.k === 'portoes') for (const l of B.LADOS) {
      const j = B.viz(P, i, l), z = B.lado(P, i, l); if (j != null && dentro.has(j)) continue; if (z.k === 'mar' || z.k === 'muro' || (z.k === 'muralha')) continue; const hz = l === 'n' || l === 's', N = hz ? g.P : g.Q, fx = l === 'n' ? 0.5 : l === 's' ? g.Q - 0.5 : l === 'o' ? 0.5 : g.P - 0.5, pt = v => (hz ? [X0 + v, Y0 + fx] : [X0 + fx, Y0 + v]), onde = k => (hz ? B.ruaV(P, cx, k, Y0 + fx) - X0 : B.ruaH(P, cy, k, X0 + fx) - Y0);
      const linha = (a, b, n) => { const [x1, y1] = L(...pt(a)), [x2, y2] = L(...pt(b)); out.walls.push({ id: 'wl_e' + e.id + '_' + i + l + n, k: 'mureta', x1, y1, x2, y2, open: false, locked: false, efc }); };
      if (z.k === 'aberto' || z.k === 'campo') linha(0, N, 0); else z.v.forEach((k, n) => linha(onde(k) - 2.6, onde(k) + 2.6, n));
      for (const k of z.k === 'aberto' ? [0, 1] : z.v) { const m = onde(k), d = l === 'n' || l === 'o' ? 0.6 : -1.6; for (const s of [-2, 0]) { const [x, y] = pt(m + s); obj('barricada', hz ? x : x + (l === 'o' ? 0 : -1), hz ? y + (l === 'n' ? 0 : -1) : y, 2, l + k + (s + 2)); } }
    }
    if (e.k === 'festa') {
      for (const [a, b] of [[0, 0], [1, 1]]) { const y = B.ruaH(P, cy, b, X0 + B.avX(P, cx)[a]), x = B.ruaV(P, cx, a, y); obj('mastroFitas', Math.round(x) + 3, Math.round(y) + 3, 1, 'm' + a); }
      for (let v = 7, n = 0; v < g.P - 5; v += 13, n++) obj('bandeirolas', Math.round(X0 + v), Math.round(B.ruaH(P, cy, 0, X0 + v)) - 2, 3, 'h' + n); for (let v = 6, n = 0; v < g.Q - 5; v += 13, n++) obj('bandeirolas', Math.round(B.ruaV(P, cx, 0, Y0 + v)) - 1, Math.round(Y0 + v), 3, 'v' + n);
      const R = Gente.ruasDe(sc), x0 = (cx - g.x0) * g.P, y0 = (cy - g.y0) * g.Q; let s = hashStr(e.id + ':' + i); const r = () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0; return (s ^ (s >>> 14)) / 4294967296 < 0 ? 0 : ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
      Gente.espalha({ W: g.P, H: g.Q, rua: (x, y) => x >= 0 && y >= 0 && x < g.P && y < g.Q && R.rua(x0 + x, y0 + y), r, n: 7, tipos: ['morador', 'moradora', 'crianca', 'musico', 'moradora', 'mercador'] }).forEach(([x, y, k], n) => { const t = Gente.pessoa(sc, k, x0 + x, y0 + y, 1 + Math.floor(r() * 2147480000)); t.id = 'tk_e' + e.id + '_' + i + 'p' + n; t.efc = efc; out.tokens.push(t); });
    }
    return out;
  }
  // deixa a janela do jeito que os efeitos ligados pedem, e devolve ao normal o que é de um efeito desligado
  function acerta(sc) {
    const P = P_(sc); if (!P) return 0; const lig = new Map((P.ef || []).filter(e => e.at).map(e => [e.id, e])), ops = [], g = sc.gm, tira = new Set(P.tira || []), areas = new Map([...lig.values()].map(e => [e.id, new Set(B.bairroDe(P, e.c))]));
    const volta = (c, o) => ops.push(o.efc.novo ? { t: 'del', c, id: o.id } : { t: 'upd', c, id: o.id, p: Object.assign({}, ...Object.keys(o.efc.v).map(k => ({ [k]: o.efc.v[k] === null ? undefined : o.efc.v[k] })), { efc: undefined }) });
    const como = (o, novo) => { const v = {}; for (const k in novo) v[k] = o[k] === undefined ? null : copia(o[k]); return v; };
    for (const t of sc.tokens) { if (t.efc) { if (!lig.has(t.efc.e)) volta('tokens', t); continue; } if (!lig.size) continue; const i = daCoisa(sc, ...meio(t, sc)); for (const e of lig.values()) { if (!areas.get(e.id).has(i)) continue; const n = mudaToken(e, t); if (n) { ops.push({ t: 'upd', c: 'tokens', id: t.id, p: Object.assign({}, n, { efc: { e: e.id, v: como(t, n) } }) }); break; } } }
    const fecha = [...lig.values()].filter(e => e.k === 'portoes');
    for (const w of sc.walls) {
      if (w.efc) { if (!lig.has(w.efc.e)) volta('walls', w); continue; } if (w.k !== 'door' || !w.open || !fecha.length) continue; const mx = (w.x1 + w.x2) / 2 / sc.cell + g.x0 * g.P, my = (w.y1 + w.y2) / 2 / sc.cell + g.y0 * g.Q;
      // o portão da divisa (na linha entre duas partes) ou o da muralha (8 quadrados para dentro da beira da cidade)
      for (const e of fecha) { const A = areas.get(e.id), D = 0.9, q = [[mx - D, my], [mx + D, my], [mx, my - D], [mx, my + D]].map(p => A.has(parteDe(g, ...p))), divisa = q.some(Boolean) && !q.every(Boolean), i = parteDe(g, mx, my), lx = mx - (i % g.NX) * g.P, ly = my - ((i / g.NX) | 0) * g.Q, mu = A.has(i) && B.LADOS.some(l => B.lado(P, i, l).k === 'muralha' && Math.abs({ n: ly, s: g.Q - ly, o: lx, l: g.P - lx }[l] - 8) < 0.6); if (divisa || mu) { ops.push({ t: 'upd', c: 'walls', id: w.id, p: { open: false, locked: true, efc: { e: e.id, v: { open: true, locked: !!w.locked } } } }); break; } }
    }
    for (const q of sc.effects) if (tira.has(q.id)) ops.push({ t: 'del', c: 'effects', id: q.id });
    if (lig.size) { const temT = new Set(sc.tokens.map(t => t.id)), temW = new Set(sc.walls.map(w => w.id)); for (const e of lig.values()) if (e.k === 'portoes' || e.k === 'festa') for (const i of areas.get(e.id)) { const x = i % g.NX, y = (i / g.NX) | 0; if (x < g.x0 || y < g.y0 || x >= g.x0 + g.w || y >= g.y0 + g.h || (e.at.ps || []).includes(i)) continue; const n = nasce(sc, P, e, i, areas.get(e.id)); for (const w of n.walls) if (!temW.has(w.id)) ops.push({ t: 'add', c: 'walls', v: w }); for (const t of n.tokens) if (!temT.has(t.id)) ops.push({ t: 'add', c: 'tokens', v: t }); feitas.push([e.id, i]); } }
    if (ops.length) Store.remoteIn(sc.id, ops); if (feitas.length) { const f = feitas.splice(0), Q = copia(P); for (const [id, i] of f) { const e = achar(Q, id); if (e && e.at) (e.at.ps = e.at.ps || []).push(i); } MundoGrande.plano(Store.S.scenes[sc.id], Q); } return ops.length;
  }
  const feitas = [];      // (a parte em que a festa e as barreiras já nasceram: o que o mestre tirou à mão não volta)

  /* ---- ligar e desligar ---- */
  const herois = sc => sc.tokens.filter(t => t.owner && !t.prop && !t.hidden);
  const avisa = (sc, txt, som) => { const p = {}; if (txt) Object.assign(p, RegiaoEfeitos.passa({ k: 'texto', t: txt })); if (som) { p.momSom = { k: som, n: Date.now() }; try { Som.momento(som); } catch (e) { /* sem som neste aparelho */ } } Store.remoteIn(sc.id, [{ t: 'scn', p }]); };
  /* o: { hp } a vida, no motim: sem ela, abre o painel para o mestre escolher */
  function liga(id, o) {
    const sc = Store.scene(), P = P_(sc), e = P && achar(P, id); if (!e || e.at) return false; if (e.k === 'motim' && !(o && hpLimpo(o.hp))) { pede = { id, hp: hpDe(e) }; pinta(true); return true; } if (e.k === 'motim') { pede = null; muda(R => { achar(R, id).hp = hpLimpo(o.hp); }); } const js = herois(sc), g = sc.gm, area = B.bairroDe(P, e.c), at = { n: Date.now() }; agora.delete(id);
    if (EF[e.k][2] !== 'Da cidade') {      // os que já existiam no Planejar a região
      const aqui = js.map(t => daCoisa(sc, ...meio(t, sc))).find(i => area.includes(i)), i = aqui != null ? aqui : area.find(i => i % g.NX >= g.x0 && i % g.NX < g.x0 + g.w && ((i / g.NX) | 0) >= g.y0 && ((i / g.NX) | 0) < g.y0 + g.h); if (i == null) { UI.toast('Este bairro está longe do grupo. Leve o grupo até lá e tente de novo.'); return false; }
      const Q = RegiaoGen.Q, jx = js.length && aqui != null ? meio(js.find(t => daCoisa(sc, ...meio(t, sc)) === i), sc).map(v => v / sc.cell) : [(i % g.NX - g.x0 + 0.5) * g.P, (((i / g.NX) | 0) - g.y0 + 0.5) * g.Q], F = { n: 1, seed: P.seed, tempo: 0, ps: [], ox: jx[0] - Q / 2, oy: jx[1] - Q / 2 }, clima = e.k === 'neblina' || e.k === 'tempestade', q = { id: 1 + (hashStr(e.id) % 9000), t: 'e', k: e.k, b: 0, no: e.no || EF[e.k][0], al: clima ? 'cena' : RegiaoEfeitos.EFE[e.k][2] === 'c' ? 'cena' : 'parte', rep: 'sempre', tx: e.tx, sm: e.sm, qt: e.qt || 4, qn: e.qn }; F.ps = [q];
      try { at.r = RegiaoEfeitos.liga(sc, F, q, js) || {}; } catch (er) { console.error(er); UI.toast('Esse efeito não funcionou aqui.'); return false; } muda(R => { const x = achar(R, id); x.ja = 1; if (!EF[e.k][3]) x.at = at; }); pinta(true); return true;
    }
    if (e.k === 'recolher' && sc.tone !== 'noite' && sc.tone !== 'breu') { at.t = { tone: sc.tone, light: sc.light, sol: sc.sol == null ? null : sc.sol }; Store.remoteIn(sc.id, [{ t: 'scn', p: { tone: 'noite', light: 'penumbra', sol: null } }]); }
    if (e.k === 'batedor') { const L = sc.tokens.filter(t => t.pov && !t.efc && !guarda(t) && t.name !== Gente.T.crianca[0] && area.includes(daCoisa(sc, ...meio(t, sc)))), h0 = js.length ? meio(js[0], sc) : [sc.cols * sc.cell / 2, sc.rows * sc.cell / 2]; if (!L.length) { UI.toast('Não há moradores neste bairro. Use “Pôr gente nas ruas”, na aba Cena.'); return false; } L.sort((a, b) => Math.hypot(a.x - h0[0], a.y - h0[1]) - Math.hypot(b.x - h0[0], b.y - h0[1])); at.tk = L[Math.floor(Math.random() * Math.min(3, L.length))].id; }
    muda(R => { const x = achar(R, id); x.ja = 1; x.at = at; }); acerta(Store.scene());
    const fala = { recolher: ['Toque de recolher. As ruas se esvaziam.', 'sino'], alarme: ['O sino de alarme toca.', 'sino'], motim: ['O povo se revolta.', 'tambores'], portoes: ['Os portões se fecham.', 'gongo'], festa: ['É dia de festa.', 'tambores'], doenca: ['Há doentes nas ruas.', 'misterio'] }[e.k]; if (fala) avisa(sc, fala[0], fala[1]); if (e.k === 'doenca') testa.add(id); pinta(true); return true;
  }
  function desliga(id) {
    const sc = Store.scene(), P = P_(sc), e = P && achar(P, id); if (!e || !e.at) return false; const at = e.at; testa.delete(id); if (at.r) { const falta = (at.r.fx || []).filter(f => !Store.get('effects', f)); if (falta.length) muda(R => { R.tira = (R.tira || []).concat(falta).slice(-80); }); RegiaoEfeitos.desliga(Store.scene(), { no: nome(e), k: e.k, at: copia(at.r) }); }
    if (at.t) Store.remoteIn(sc.id, [{ t: 'scn', p: at.t }]); muda(R => { delete achar(R, id).at; }); for (const s of [Store.scene()].concat(MundoGrande.irmas(Store.scene()))) acerta(s); pinta(true); return true;
  }

  /* ---- quem entrou onde ---- */
  const agora = new Set(), estava = new Set(), testa = new Set(); let pede = null, deQue = null, tm = 0, cx = null, sig = '';
  function olha() {
    clearTimeout(tm); tm = 0; const sc = Store.scene(), P = P_(sc); if (!P || !isGM()) { if (cx) { cx.remove(); cx = null; sig = ''; } return; } if (deQue !== sc.gm.m) { deQue = sc.gm.m; agora.clear(); estava.clear(); testa.clear(); pede = null; }
    if (typeof Tools !== 'undefined' && Tools.busy()) return logo(); if (!Nuvem.on() || !Nuvem.noArJunto(sc.id) || Nuvem.transmite()) acerta(sc);
    const js = herois(Store.scene()), onde = new Set(js.map(t => daCoisa(sc, ...meio(t, sc)))); for (const e of P.ef || []) { const la = B.bairroDe(P, e.c).some(i => onde.has(i)); if (!la) { estava.delete(e.id); agora.delete(e.id); } else if (!estava.has(e.id)) { estava.add(e.id); if (!e.nq && !e.ja && !e.at) agora.add(e.id); } } pinta();
  }
  const logo = () => { if (!tm) tm = setTimeout(olha, 260); };
  Store.on('scene', logo); Store.on('commit', logo); Store.on('meta', logo);
  const bt = (t, fn, c, o) => h('button', Object.assign({ type: 'button', class: 'rgv-b ' + (c || ''), onclick: fn }, o), t);
  // a pergunta e o que está ligado, no canto da cena (só o mestre)
  function pinta(forca) {
    const sc = Store.scene(), P = P_(sc), st = document.getElementById('stage'); if (!P || !st || !isGM()) return; const ef = P.ef || [], per = ef.find(e => agora.has(e.id)), on = ef.filter(e => e.at), js = herois(sc), ped = pede && ef.find(e => e.id === pede.id), s = JSON.stringify([sc.id, ped && ped.id, per && per.id, on.map(e => [e.id, e.at.tk && (Store.get('tokens', e.at.tk) || {}).x]), [...testa], js.map(t => [t.id, (t.conds || []).includes('doente')])]); if (!forca && s === sig && cx && cx.isConnected) return; sig = s; if (cx) cx.remove(); cx = null; if (!per && !on.length && !ped) return;
    const T = id => Store.get('tokens', id);
    const campoVida = (v, fn, id) => { const i = h('input', { class: 'in', id, type: 'number', min: 1, max: 9999, value: v, 'aria-label': 'Vida de cada morador', 'data-enter': 'proprio', onchange: ev => { const n = hpLimpo(ev.target.value); if (n) fn(n); } }); return i; };
    cx = h('div', { class: 'cde', id: 'cde' }, ped ? h('div', { class: 'cde-p', id: 'cde-vida', role: 'alertdialog', 'aria-label': 'A vida dos moradores no motim' }, h('small', {}, 'Motim: ' + B.nome(P, ped.c)), h('b', {}, 'Quanta vida?'), h('p', {}, 'A vida de cada morador que virar inimigo.'), h('div', { class: 'cde-hp' }, VIDAS.map(n => bt(String(n), () => { pede.hp = n; pinta(true); }, pede.hp === n ? 'on' : '', { 'data-hp': n, 'aria-pressed': String(pede.hp === n) }))), h('label', { class: 'cde-out' }, h('span', {}, 'Outro número'), campoVida(pede.hp, n => { pede.hp = n; cx.querySelectorAll('[data-hp]').forEach(b => { const on = Number(b.dataset.hp) === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }, 'cde-hp')      /* (sem refazer o painel: o clique logo depois de digitar não se perde) */),
      h('div', { class: 'cde-bs' }, bt('Começar o motim', () => { const i = cx.querySelector('#cde-hp'), n = hpLimpo(i && i.value); if (!n) { UI.toast('Escreva um número de 1 para cima.'); return; } liga(ped.id, { hp: n }); }, 'p', { id: 'cde-comeca' }), bt('Cancelar', () => { pede = null; pinta(true); }, '', { id: 'cde-cancela' }))) : per ? h('div', { class: 'cde-p', id: 'cde-pergunta', role: 'alertdialog', 'aria-label': 'Ligar o efeito?' }, h('small', {}, 'O grupo entrou: ' + B.nome(P, per.c)), h('b', {}, nome(per) + '?'), h('p', {}, per.k === 'texto' && per.tx ? '“' + per.tx + '”' : EF[per.k][1] + '.'), per.se ? h('p', { class: 'cde-se' }, 'Só você: ' + per.se) : null, h('div', { class: 'cde-bs' }, bt('Ligar', () => liga(per.id), 'p', { id: 'cde-liga' }), bt('Agora não', () => { agora.delete(per.id); pinta(true); }, '', { id: 'cde-nao' }), bt('Nunca', () => { agora.delete(per.id); muda(R => { achar(R, per.id).nq = 1; }); pinta(true); }, '', { id: 'cde-nunca' }))) : null,
      on.length ? h('div', { class: 'cde-l', id: 'cde-ligados' }, h('small', {}, 'Ligado agora'), on.map(e => h('div', { class: 'cde-i', 'data-ef': e.id }, h('div', { class: 'cde-n' }, h('b', {}, nome(e)), bt('Desligar', () => desliga(e.id), 'q')),
        e.k === 'batedor' ? (t => (t ? h('div', { class: 'cde-x' }, h('span', {}, 'O ladrão: ' + tokName(t)), bt('Ver', () => { Render.centerOn(...meio(t, sc)); App.sel = [{ c: 'tokens', id: t.id }]; UI.refresh(); }, 'q', { id: 'cde-ver' }), bt('Ele foge', () => { desliga(e.id); Store.tx('O ladrão fugiu', () => Store.del('tokens', t.id)); }, 'q', { id: 'cde-foge' })) : h('p', {}, 'O ladrão não está por perto.')))(T(e.at.tk)) : null,
        e.k === 'motim' ? h('label', { class: 'cde-out' }, h('span', {}, 'Vida de cada um'), campoVida(hpDe(e), n => mudaVida(e.id, n), 'cde-hp2')) : null,
        e.k === 'doenca' ? (testa.has(e.id) && js.length ? h('div', {}, h('label', { class: 'cde-out' }, h('span', {}, 'Teste de'), h('select', { class: 'in', id: 'cde-atr', 'aria-label': 'O atributo do teste', onchange: ev => { const v = ev.target.value; muda(R => { achar(R, e.id).atr = v; }); pinta(true); } }, ATRS.map(a => h('option', { value: a[0], selected: atrDe(e)[0] === a[0] ? true : null }, a[1])))), h('p', {}, 'Quem falhou?'), h('div', { class: 'cde-x' }, js.map(t => bt(tokName(t), () => { const tem = (T(t.id).conds || []).includes('doente'); Store.tx(tem ? 'Sarou' : 'Adoeceu', () => Store.upd('tokens', t.id, { conds: tem ? T(t.id).conds.filter(c => c !== 'doente') : (T(t.id).conds || []).concat('doente') })); }, 'q' + ((t.conds || []).includes('doente') ? ' on' : ''), { 'data-doente': t.id, 'aria-pressed': String((t.conds || []).includes('doente')) }))), bt('Pronto', () => { testa.delete(e.id); pinta(true); }, 'q', { id: 'cde-pronto' })) : bt('Pedir outro teste', () => { testa.add(e.id); pinta(true); }, 'q', { id: 'cde-teste' })) : null))) : null); st.append(cx);
  }
  // o anel vermelho no ladrão: só o mestre desenha
  function desenhar(c, sc) { const P = isGM() && P_(sc); if (!P) return; for (const e of P.ef || []) if (e.k === 'batedor' && e.at) { const t = Store.get('tokens', e.at.tk); if (!t) continue; const [x, y] = meio(t, sc); c.save(); c.strokeStyle = '#ff5a5a'; c.lineWidth = sc.cell * 0.07; c.setLineDash([sc.cell * 0.18, sc.cell * 0.12]); c.beginPath(); c.arc(x, y, sc.cell * 0.68, 0, 6.2832); c.stroke(); c.restore(); } }
  return { EF, DO_BAIRRO, ATRS, atrDe, hpDe, hpLimpo, mudaVida, nome, liga, desliga, acerta, olha, desenhar, _ag: () => [...agora] };
})();
