/* =======================================================================
   TC.balanca (lote 507) — a Balança: o que cada habilidade rende, o que está fora do lugar e o que dá para pagar.
   Lógica pura (Node e navegador). A tela é fichas/balanca.js.

   A FORÇA é uma conta simples, em pontos de Vida: o dano que tira, o que cura ou segura, e um valor fixo para o que não é
   número (uma condição, um empurrão, uma zona). Serve para comparar uma habilidade com as outras da mesma classe; não é
   uma regra do jogo. O que a conta não alcança (o texto) quem mestra ajusta em "utilidade" (h.ut: 1 pouca, 2 média, 3 muita).
   ======================================================================= */
; (function (root) {
  'use strict';
  const HB = () => (typeof window !== 'undefined' && window.TC && window.TC.habilidades) || (typeof require === 'function' ? require('./habilidades.js') : null);
  const TETO = 5;                                   // a luta que a conta imagina: 5 turnos
  const FORTES = new Set(['atordoado', 'paralisia', 'adormecido', 'congelado', 'petrificado', 'enfeiticado', 'preso', 'confuso', 'caido']);
  const UT = [0, 10, 25, 50];
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r0 = Math.round;
  const semAc = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const mediana = l => { const s = l.slice().sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
  // os atributos com que a invocação bate (a Vitalidade não bate)
  const BATE = ['FOR', 'DES', 'CAN', 'AGI'];

  /* o que UMA habilidade rende no grau g. o = { atr: o atributo de quem usa (16 sem ficha), atrs: { FOR… } de quem usa,
     regua } → { f: a força, turno (o que rende por turno), vida, turnos, conta: [linhas em português], falta (o que
     impede de medir) , nmax } */
  function forca(h, g, o) {
    const H = HB(); o = o || {};
    const A = num(o.atr) || 16, conta = [], ef = H.efetiva(h, g || 0), sp = ef.sp;
    let f = 0, turno = 0, vida = 0, turnos = 1, falta = '';
    const dano = (t, a) => H.danoPrevisto(t, a, o.regua);
    if (sp) {
      const area = sp.m === 'volta' || !!sp.f, al = area ? clamp(1 + (sp.r || 1) * 0.5, 1.5, 4) : 1, nAl = area ? `, em uns ${String(al).replace('.', ',')} alvos` : '';
      if (sp.d) { const v = dano(sp.d, A) * al * (sp.cad ? 1 + Math.min(4, sp.cad.n) * 0.5 : 1); f += v; conta.push(`Dano: ${r0(v)}${nAl}`); }
      if (sp.cu) { const v = dano(sp.cu, A) * al; f += v; conta.push(`Cura: ${r0(v)}${nAl}`); }
      if (sp.sv) { const v = sp.sv.k === 'p' ? sp.sv.v / 100 * 60 : sp.sv.v; f += v; conta.push(`Sobrevida: ${r0(v)}`); }
      for (const c of sp.c || []) { const v = (FORTES.has(c[0]) ? 14 : 7) * clamp(c[1] || 1, 1, 4) * (c[2] ? 0.6 : 1) * (c[3] === 's' ? 1 : al); f += v; conta.push(`${(H.CONDS.find(k => k[0] === c[0]) || [0, c[0]])[1]}: ${r0(v)}`); }
      if (sp.z) { const v = 6 * Math.min(TETO, sp.z.t || 1) * al; f += v; conta.push(`Zona por ${sp.z.t} turnos: ${r0(v)}`); }
      if (sp.mv) { f += 6; conta.push('Mover: 6'); }
      if (sp.ex) { f += 14; conta.push('Efeito especial: 14'); }
      if (sp.ge) { f += 20; conta.push('Golpe especial: 20'); }
      if (sp.arr) { f += 8; conta.push('Arremesso: 8'); }
      if (sp.tf) { const v = (sp.tf.vida || 0) + 8 * Math.min(TETO, sp.tf.t || TETO); f += v; conta.push(`Transformação: ${r0(v)}`); }
      if (sp.inv && sp.inv.clone) { const v = 12 * sp.inv.n * Math.min(3, sp.inv.t); f += v; conta.push(`Cópias: ${r0(v)}`); }
      else if (sp.inv) {
        const i = sp.inv, n = i.n || 1; turnos = Math.min(TETO, i.t || 1); vida = i.vida || 0;
        let at = null, de = '';
        if (i.atr && i.atr.k === 'proprio') at = i.atr.v;
        else if (i.atr && i.atr.k === 'jogador') { const os = (i.atr.fo === 'b' && o.atrsB) || o.atrs; at = {}; for (const k of Object.keys(i.atr.m)) at[k] = r0((num(os && os[i.atr.m[k][0]]) || A) * (1 + i.atr.m[k][1] / 100)); }
        const melhor = at ? BATE.reduce((a, k) => (num(at[k]) > num(at[a]) ? k : a), 'FOR') : null;
        for (const t of i.atk || []) { const v = dano(t.dn || 1, at ? num(at[t.a]) || A : A); if (v > turno) { turno = v; de = t.n; } }
        if (!turno && i.dn) { turno = dano(i.dn, at ? num(at[melhor]) : A); de = 'Dano tier ' + H.ROM[i.dn]; }
        if (!turno && at && num(at[melhor]) > 0) { turno = dano(1, num(at[melhor])); de = melhor + ' ' + at[melhor]; }
        if (i.kit && (i.kit.r || i.kit.e)) { const v = 12; if (v > turno) { turno = v; de = i.kit.n; } }
        for (const y of i.acoes || []) { const v = forca(y.h, 0, Object.assign({}, o, { atr: at ? num(at[melhor]) || A : A })).f; if (v > turno) { turno = v; de = y.h.nome; } }
        turno = turno * n; vida = vida * n;
        if (!turno) falta = 'Não tem atributos, ataques nem habilidades.';
        else conta.push(`${de}: ${r0(turno)} por turno, por ${turnos} turnos = ${r0(turno * turnos)}`);
        conta.push(`Vida que segura: ${r0(vida)}`);
        f += turno * turnos + vida;
      }
      if (sp.arm) { f *= 0.9; }
    }
    if (h.ut) { f += UT[h.ut] || 0; conta.push(`Utilidade ${['', 'pouca', 'média', 'muita'][h.ut]}: ${UT[h.ut]}`); }
    if (!f && !falta) falta = 'Só tem texto. O site não sabe a força dela.';
    const mx = /m[aá]x(?:imo)?\.?\s*:?\s*(\d)\s*ativ/i.exec(h.desc || '');
    return { f: r0(f), turno: r0(turno), vida: r0(vida), turnos, conta, falta, nmax: mx ? clamp(+mx[1], 1, 4) : 1, inv: !!(sp && sp.inv) };
  }
  // o custo em Mana (null: não gasta Mana) e o outro jeito de pagar (HP ou Vida)
  function custos(h, g) {
    const c = HB().efetiva(h, g || 0).custo; if (!c) return { mana: 0, hp: null, livre: true };
    const l = [c].concat(c.mais || []), de = re => { const x = l.find(y => re.test(semAc(y.b)) && !y.p); return x ? (x.ate > x.v ? (x.v + x.ate) / 2 : x.v) : null; };
    return { mana: de(/^mana$/), hp: de(/^(hp|vida|pv)$/), livre: false, k: c.k || '' };
  }
  /* A lista medida: [{ h, g, u, ...forca, mana, hp }], só as que se usa (ativas e reativas). usos = id → pontos de uso */
  function medir(lista, o) {
    o = o || {};
    return (lista || []).filter(h => h && (h.tipo === 'Ativo' || h.tipo === 'Reativo')).map(h => {
      const u = num(o.usos && o.usos[h.id]), g = o.usos ? HB().grauDe(h, u) : 0;
      return Object.assign({ h, g, u }, forca(h, g, o), custos(h, g));
    });
  }

  /* ---------- a mana ---------- ini: onde começa; tur: quanto ganha no começo de cada turno (o 1º também); max */
  const ECO = { ini: 4, tur: 2, max: 20, t: TETO };
  const eco = e => { e = e || {}; const n = (k, a, b) => (Number.isFinite(Number(e[k])) && e[k] !== '' && e[k] != null ? clamp(r0(Number(e[k])), a, b) : ECO[k]); return { ini: n('ini', 0, 99), tur: n('tur', 0, 20), max: n('max', 1, 999), t: n('t', 1, 8), fios: e.fios ? clamp(r0(Number(e.fios)), 1, 12) : 0, f: e.f || {} }; };
  // em que turno dá para pagar, guardando tudo (0: nunca)
  function turnoDe(custo, E) { E = eco(E); let m = E.ini; for (let t = 1; t <= 20; t++) { m = Math.min(E.max, m + E.tur); if (custo <= m) return t; } return 0; }
  // quantos fios cada uma ocupa (a proposta): o mais forte, 4; os outros, na proporção
  function fiosDe(L) { const mx = Math.max(1, ...L.filter(x => x.inv).map(x => x.f)), o = {}; for (const x of L) if (x.inv) o[x.h.id] = clamp(Math.floor(4 * x.f / mx), 1, 4); return o; }
  /* O melhor jeito de gastar E.t turnos: 1 habilidade por turno. Devolve { total, plano: [id | null], mana: [quanto sobra] }.
     A invocação rende enquanto está no mapa; não chama de novo a que já tem o máximo no mapa; com fios, todas cabem no limite. */
  function melhorPlano(L, E, travada) {
    E = eco(E);
    const ops = L.filter(x => x.f > 0 && x.mana != null && x.h.id !== travada).sort((a, b) => b.f - a.f).slice(0, 9), fio = E.fios ? Object.assign(fiosDe(L), E.f) : {};
    let best = { total: -1, plano: [], mana: [] };
    const valor = (x, t) => (x.inv ? x.vida + x.turno * Math.min(x.turnos, E.t - t + 1) : x.f);
    (function vai(t, mana, vivos, total, plano, sobra) {
      if (t > E.t) { if (total > best.total) best = { total, plano: plano.slice(), mana: sobra.slice() }; return; }
      if (best.total >= 0 && total + (E.t - t + 1) * (ops[0] ? ops[0].f : 0) <= best.total) return;
      const m = Math.min(E.max, mana + E.tur), v = vivos.filter(y => y.ate >= t), usados = v.reduce((a, y) => a + (fio[y.id] || 0), 0);
      for (const x of ops) {
        if (x.mana > m) continue;
        if (x.inv && v.filter(y => y.id === x.h.id).length >= x.nmax) continue;
        if (x.inv && E.fios && usados + (fio[x.h.id] || 1) > E.fios) continue;
        plano.push(x.h.id); sobra.push(m - x.mana);
        vai(t + 1, m - x.mana, x.inv ? v.concat([{ id: x.h.id, ate: t + x.turnos - 1 }]) : v, total + valor(x, t), plano, sobra);
        plano.pop(); sobra.pop();
      }
      plano.push(null); sobra.push(m); vai(t + 1, m, v, total, plano, sobra); plano.pop(); sobra.pop();
    })(1, E.ini, [], 0, [], []);
    return best;
  }

  /* ---------- os problemas ---------- um por vez, na ordem em que vale a pena arrumar
     → [{ k, id, nome, titulo, texto, fix: { t: 'mana'|'hp'|'grau'|'abrir'|'ut', … rot } }] */
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  function problemas(L, E) {
    E = eco(E); const P = [], nome = x => x.h.nome.replace(/^Marionete:\s*/i, ''), med = L.filter(x => !x.falta && x.mana != null && !x.livre);
    for (const x of L) if (x.falta) P.push({ k: 'falta', id: x.h.id, nome: nome(x), titulo: `Falta contar o que ${nome(x)} faz`, texto: x.falta + (x.inv ? '' : ' Diga se a utilidade dela é pouca, média ou muita.'), fix: x.inv ? { t: 'abrir', rot: 'Abrir os atributos' } : { t: 'ut', rot: 'Utilidade' } });
    const ord = med.slice().sort((a, b) => b.f - a.f), topo = ord[0], seg = ord[1];
    // 1. a mais forte sai cedo demais
    if (topo && seg && med.length >= 3 && topo.f >= seg.f * 1.25) {
      const t = turnoDe(topo.mana, E);
      const novo = E.ini + 2 * E.tur;                  // só no 2º turno, e guardando toda a Mana do 1º
      if (t === 1 && topo.mana < novo && novo <= E.max) P.push({ k: 'topo', id: topo.h.id, nome: nome(topo), titulo: `${nome(topo)} já sai no 1º turno`, texto: `É a mais forte (${topo.f}, e a segunda é ${nome(seg)}, com ${seg.f}) e custa só ${topo.mana} de Mana. Não tem por que começar com outra. Com ${novo} de Mana, ela só sai no 2º turno, e quem quiser precisa guardar.`, fix: { t: 'mana', v: novo, rot: `Usar ${novo} de Mana` } });
    }
    // 2. quanto cada ponto de Mana rende, contra a do meio
    if (med.length >= 3) for (const x of med) {
      if (!x.mana || (topo === x && P.some(p => p.k === 'topo'))) continue;
      const m = mediana(med.filter(y => y !== x && y.mana > 0).map(y => y.f / y.mana)); if (!m) continue;
      const q = x.f / x.mana / m, v = clamp(r0(x.f / m), 1, 20); if (v === x.mana) continue;
      if (q >= 1.7) P.push({ k: 'barata', id: x.h.id, nome: nome(x), titulo: `${nome(x)} está barata`, texto: `Cada ponto de Mana rende ${r0(x.f / x.mana)}. Nas outras da classe, rende ${r0(m)}. O custo parecido com o das outras seria ${v}.`, peso: q, fix: { t: 'mana', v, rot: `Usar ${v} de Mana` } });
      else if (q <= 0.6) P.push({ k: 'cara', id: x.h.id, nome: nome(x), titulo: `${nome(x)} está cara`, texto: `Cada ponto de Mana rende ${r0(x.f / x.mana)}. Nas outras da classe, rende ${r0(m)}. O custo parecido com o das outras seria ${v}.`, peso: 1 / q, fix: { t: 'mana', v, rot: `Usar ${v} de Mana` } });
    }
    // 3. o HP ao contrário: a mais forte custa menos HP que uma bem mais fraca
    const hp = med.filter(x => x.hp > 0);
    for (const x of hp) { const y = hp.filter(z => z !== x && z.hp > x.hp && z.f * 1.25 <= x.f).sort((a, b) => b.hp - a.hp)[0]; if (y) { const v = Math.max(y.hp + 1, r0(y.hp * Math.min(2, x.f / y.f))); P.push({ k: 'hp', id: x.h.id, nome: nome(x), titulo: `O HP de ${nome(x)} está ao contrário`, texto: `Ela é mais forte (${x.f}) e custa ${x.hp} de HP. ${nome(y)} é mais fraca (${y.f}) e custa ${y.hp}.`, fix: { t: 'hp', v, rot: `Usar ${v} de HP` } }); } }
    // 4. o grau promete no texto e não dá nos números
    for (const x of L) (x.h.graus || []).forEach((g, i) => {
      const inv = x.h.sp && x.h.sp.inv && !x.h.sp.inv.clone; if (!inv) return;
      const m = /ganha\s+(?:mais\s+)?(\d+)\s*(?:de|pontos de)?\s*(?:hp|vida)/i.exec(g.txt || ''), tem = num(g.mais && g.mais.iv);
      if (m && +m[1] !== tem) P.push({ k: 'grau', id: x.h.id, nome: nome(x), titulo: `Um grau de ${nome(x)} promete e não dá`, texto: `O texto do grau ${HB().GRAUS[i + 1]} diz +${m[1]} de HP. A mecânica dá ${tem ? '+' + tem : 'nada'}.`, fix: { t: 'grau', i, c: 'iv', v: +m[1], rot: `Dar os ${m[1]} de HP` } });
      if (/invocar mais um/i.test(g.txt || '') && !num(g.mais && g.mais.n)) P.push({ k: 'grau', id: x.h.id, nome: nome(x), titulo: `Um grau de ${nome(x)} promete e não dá`, texto: `O texto do grau ${HB().GRAUS[i + 1]} diz "invocar mais um". A mecânica não aumenta quantos saem. Se for só o limite no mapa, deixe assim.`, fix: { t: 'abrir', passo: 'graus', rot: 'Abrir os graus' } });
    });
    const peso = { falta: 0, topo: 1, hp: 2, barata: 3, cara: 4, grau: 5 };
    return P.sort((a, b) => peso[a.k] - peso[b.k] || (b.peso || 0) - (a.peso || 0)).map(p => Object.assign(p, { ch: [p.k, p.id, p.fix.v || '', p.fix.i == null ? '' : p.fix.i].join(':') }));
  }
  // a habilidade com o conserto (uma cópia)
  function consertar(h, fix) {
    const c = JSON.parse(JSON.stringify(h));
    const barra = re => [c.custo].concat((c.custo && c.custo.mais) || []).find(y => y && re.test(semAc(y.b)) && !y.p);
    if (fix.t === 'mana' || fix.t === 'hp') { const b = barra(fix.t === 'mana' ? /^mana$/ : /^(hp|vida|pv)$/); if (!b) return null; b.v = fix.v; if (b.ate && b.ate <= fix.v) delete b.ate; }
    else if (fix.t === 'grau') { const g = c.graus && c.graus[fix.i]; if (!g) return null; g.mais = Object.assign({}, g.mais, { [fix.c]: fix.v }); }
    else if (fix.t === 'ut') c.ut = clamp(r0(num(fix.v)), 0, 3);
    else return null;
    return HB().norm(c);
  }
  /* No criador: a habilidade x contra as outras da classe (sem ela). → { f, meio, sug, k: 'barata'|'ok'|'cara'|'falta'|'so' } */
  function compara(x, outras, o) {
    const m = Object.assign({}, forca(x, 0, o), custos(x, 0)), L = medir(outras.filter(h => h.id !== x.id && !(x.m && (h.id === x.m || h.m === x.m))), Object.assign({}, o, { usos: null })).filter(y => !y.falta && y.mana > 0);
    if (m.falta) return { f: 0, k: 'falta', falta: m.falta, conta: m.conta };
    if (L.length < 2) return { f: m.f, k: 'so', conta: m.conta };
    const meio = mediana(L.map(y => y.f / y.mana)), sug = clamp(r0(m.f / meio), 1, 20), q = m.mana > 0 ? m.f / m.mana / meio : 0;
    return { f: m.f, meio: r0(mediana(L.map(y => y.f))), sug, n: L.length, mana: m.mana, conta: m.conta, k: m.mana == null || m.livre ? 'sug' : sug === m.mana ? 'ok' : q >= 1.4 ? 'barata' : q <= 0.7 ? 'cara' : 'ok' };
  }

  /* ---------- depois da sessão ----------
     linhas = o registro da mesa; quem = o nome do personagem. → [{ dia, h: { nome: { n, mana, hp } }, t (turnos com +Mana) }], do mais novo.
     O dia da sessão vira às 9h (a sessão que passa da meia-noite é uma só). */
  const diaDe = (quando, tz) => { const d = new Date(new Date(quando).getTime() - (9 * 60 + (tz == null ? new Date(quando).getTimezoneOffset() : tz)) * 60000); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };
  function sessoes(linhas, quem, tz) {
    const por = new Map(), q = semAc(quem);
    for (const l of linhas || []) {
      const tx = String((l && (l.titulo || (l.dados && l.dados.titulo))) || ''), sx = semAc(tx); if (!sx.startsWith(q)) continue;
      const dia = diaDe(l.criado_em || l.em, tz); if (!dia) continue;
      const s = por.get(dia) || { dia, h: {}, t: 0 }, resto = tx.slice(String(quem).trim().length).trim(), de = n => (s.h[n] = s.h[n] || { n: 0, mana: 0, hp: 0 });
      let m;
      if (/^: \+\d+ Mana \(começo/.test(resto)) s.t++;
      else if ((m = /^usou (.+?)(?: · (?:Avançado|Supremo|Absoluto|Overdrive))?(?: \(−(\d+) Mana\))?\.$/.exec(resto))) { const x = de(m[1].replace(/^⚡ /, '')); x.n++; x.mana += num(m[2]); }
      else if ((m = /^pagou ([\d.,]+) de (?:HP|Vida)(?: \([^)]*\))? \((.+)\)\.$/.exec(resto))) de(m[2]).hp += num(m[1].replace(',', '.'));
      else continue;
      por.set(dia, s);
    }
    return [...por.values()].sort((a, b) => (a.dia < b.dia ? 1 : -1));
  }
  // o documento dos golpes (fichas:balanca): { v: 1, p: { pc: { dia: { hid: [dano, cura, golpes, abates] } } } }
  const DIAS = 20;
  function somaGolpe(doc, x, tz) {
    const d = doc && doc.p ? JSON.parse(JSON.stringify(doc)) : { v: 1, p: {} }, dia = diaDe(x.em, tz), p = d.p[x.pc] = d.p[x.pc] || {}, s = p[dia] = p[dia] || {}, l = s[x.h] = s[x.h] || [0, 0, 0, 0];
    l[0] += r0(num(x.d)); l[1] += r0(num(x.c)); l[2] += 1; l[3] += x.k ? 1 : 0;
    const ds = Object.keys(p).sort(); while (ds.length > DIAS) delete p[ds.shift()];
    return d;
  }

  const API = { TETO, UT, ECO, eco, forca, custos, medir, turnoDe, fiosDe, melhorPlano, problemas, consertar, compara, sessoes, diaDe, somaGolpe, mediana };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') { window.TC = window.TC || {}; window.TC.balanca = API; }
})(typeof window !== 'undefined' ? window : this);
