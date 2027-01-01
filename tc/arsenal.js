/* =======================================================================
   TC.arsenal — os equipamentos da mesa (lote 532), sem DOM: o modelo (o "pai"), a cópia na ficha, os efeitos que o item
   faz e o que ficou para trás quando alguém sobe de nível. As contas de número são da régua (TC.rules.FAIXAS_EQ).

   O MODELO (fichas:segredos, itBib — só quem mestra) é um item da ficha, sem o que é de quem usa:
     { id, nome, tipo, peca, faixa, mat, melhoria, atr, dp, dist, bonus, def, dano, barra, bar, inst, efeito, ef, reliquia, cl: [classes] }
   A CÓPIA (ficha.itens) leva md (o id do modelo) e mb, o carimbo de como veio: { s: assinatura, g: 'faixa.mat.melhoria', t }.
   Ninguém precisa avisar que mexeu na peça: compara-se com o carimbo.
     · igual ao carimbo          → segue o modelo (mudou no Arsenal, muda nela);
     · subiu faixa, material ou melhoria, com o mesmo nome e o mesmo efeito → Melhorada;
     · mudou o nome, o efeito ou os números à mão → Reforjada.
   As duas últimas valem sozinhas: o modelo não mexe mais nelas.

   OS EFEITOS (it.ef, até 4) — quando + o que faz + limite:
     { id, q, n, ti, f: { k, v, el, c, r, em, t }, lim }
     q:   acertar | atingido | cada (a cada n ataques que acertam, em quem for) | mesmo (lote 534: no n-ésimo acerto NO MESMO
          alvo; g: 1 — quem mudou de alvo e voltou continua de onde parou; sem g, mudou de alvo, a conta recomeça) | luta (começou a luta) | vida (a Vida desceu a n%) |
          zerar (a Vida chegou a zero) | inimigo (um inimigo usou habilidade do tipo ti) | turno (começou a vez)
     f.k: dano | cura | sob | cond | texto;  em: alvo | eu
     lim: '' | rodada | luta
     te (opcional): o que precisa dar certo antes — { k: 'dado', d, n } (1d20: tirar n ou mais) | { k: 'teste', a, n } (quem
     usa rola o atributo a e precisa de n ou mais) | { k: 'disputa', a } (quem usa contra o alvo, na tela do confronto)
     se (opcional, lote 550): uma linha de TC.condicoes (tipo 'item'): só acontece assim, ou soma mais, ou dura mais
   O mesmo formato serve para item, carta, habilidade e armadilha: quem dispara é avaliar(); quem aplica são as Cenas.
   ======================================================================= */
(function (root) {
  'use strict';
  const R = () => (root.TC && root.TC.rules) || (typeof require === 'function' ? require('./rules.js') : null);
  const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const copia = x => JSON.parse(JSON.stringify(x));
  const num = (v, p) => { const n = Number(typeof v === 'string' ? v.replace(',', '.') : v); return Number.isFinite(n) ? n : p; };
  const int = (v, a, b, p) => Math.max(a, Math.min(b, Math.round(num(v, p))));
  const txt = (v, m) => String(v == null ? '' : v).trim().slice(0, m);
  const rnd = () => Math.random().toString(36).slice(2, 10);
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const Cd = () => (root.TC && root.TC.condicoes) || (typeof require === 'function' ? require('./condicoes.js') : null);
  const MAX = 300, MAX_EF = 4;

  /* ---------- os efeitos ---------- */
  const QUANDO = [
    ['acertar', 'Ao acertar', 'A cada golpe que acerta'], ['cada', 'A cada tantos acertos', 'Soma todos os golpes, em quem for'], ['mesmo', 'No mesmo alvo', 'Ex.: no 3º golpe no mesmo inimigo'],
    ['atingido', 'Ao ser atingido', 'Quando quem usa leva dano'], ['luta', 'No começo da luta', 'Uma vez, quando a luta começa'],
    ['turno', 'No começo da vez', 'Toda vez que chega a vez de quem usa'], ['vida', 'Com pouca Vida', 'Quando a Vida desce a 25%, por exemplo'],
    ['zerar', 'Quando a Vida zerar', 'Na hora em que cai'], ['inimigo', 'Quando o inimigo usa…', 'Uma habilidade de um tipo ou elemento'],
  ].map(x => Object.freeze(x));
  const FAZ = [['dano', 'Causa dano'], ['cond', 'Põe uma condição'], ['cura', 'Cura'], ['sob', 'Dá sobrevida'], ['texto', 'Outra coisa']].map(x => Object.freeze(x));
  const LIM = [['', 'Sempre'], ['rodada', '1 vez por rodada'], ['luta', '1 vez por luta']].map(x => Object.freeze(x));
  const ALVOS = { dano: ['alvo', 'eu'], cond: ['alvo', 'eu'], cura: ['eu', 'alvo'], sob: ['eu', 'alvo'], texto: ['alvo', 'eu'] };
  const TESTE = [['', 'Sempre dá certo'], ['dado', 'Rola um dado'], ['teste', 'Quem usa faz um teste'], ['disputa', 'Disputa com o inimigo']].map(x => Object.freeze(x));
  const ATR_TE = ['FOR', 'DES', 'VIT', 'CAN', 'AGI', 'PER', 'FUR', 'ESQ'];
  function teste(x, em) {
    if (!ehObj(x)) return null;
    if (x.k === 'dado') { const d = [4, 6, 8, 10, 12, 20, 100].includes(+x.d) ? +x.d : 20; return { k: 'dado', d, n: int(x.n, 2, d, Math.ceil(d / 2) + 1) }; }
    if (!ATR_TE.includes(x.a)) return null;
    if (x.k === 'teste') return { k: 'teste', a: x.a, n: int(x.n, 1, 9999, 15) };
    return x.k === 'disputa' && em === 'alvo' ? { k: 'disputa', a: x.a } : null;
  }
  const textoTeste = t => (t.k === 'dado' ? 'se tirar ' + t.n + ' ou mais em 1d' + t.d : t.k === 'teste' ? 'se passar num teste de ' + t.a + ' (' + t.n + ' ou mais)' : 'se vencer a disputa (' + t.a + ')');
  const nomeQ = q => (QUANDO.find(x => x[0] === q) || ['', '?'])[1];
  // "2d6+3" ou "4" — a quantia de um efeito
  const quantia = v => { const s = txt(v, 20).replace(/\s+/g, '').replace(/D/g, 'd'); return /^(\d{1,2}d\d{1,3}|\d{1,4})([+-]\d{1,3})?$/.test(s) ? s : ''; };
  function rolar(v, rng) {
    const m = quantia(v).match(/^(?:(\d+)d(\d+)|(\d+))([+-]\d+)?$/); if (!m) return 0;
    let t = m[3] ? +m[3] : 0; if (m[1]) for (let i = 0; i < +m[1]; i++) t += 1 + Math.floor((rng || Math.random)() * +m[2]);
    return Math.max(0, t + (m[4] ? +m[4] : 0));
  }
  const sesDe = e => (Array.isArray(e && e.se) ? e.se : e && ehObj(e.se) ? [e.se] : []).filter(ehObj);
  function efeito(x) {
    if (!ehObj(x) || !QUANDO.some(y => y[0] === x.q)) return null;
    const f = ehObj(x.f) ? x.f : {}, k = FAZ.some(y => y[0] === f.k) ? f.k : null; if (!k) return null;
    const Rr = R(), o = { id: typeof x.id === 'string' && /^[\w-]{1,20}$/.test(x.id) ? x.id : 'e' + rnd(), q: x.q, f: { k } };
    if (x.q === 'cada' || x.q === 'mesmo') o.n = int(x.n, 2, 20, 3);
    if (x.q === 'mesmo' && x.g) o.g = 1;
    if (x.q === 'vida') o.n = int(x.n, 1, 99, 25);
    if (x.q === 'inimigo') o.ti = txt(x.ti, 20);
    if (['dano', 'cura', 'sob'].includes(k)) { o.f.v = quantia(f.v); if (!o.f.v) return null; }
    if (k === 'dano' && Rr && Rr.ELEM_DANO.includes(f.el)) o.f.el = f.el;
    if (k === 'cond') { if (!Rr || !(Rr.CONDICOES || []).some(c => c.id === f.c)) return null; o.f.c = f.c; o.f.r = int(f.r, 0, 99, 0); }
    if (txt(f.t, 200)) o.f.t = txt(f.t, 200); else if (k === 'texto') return null;
    o.f.em = ALVOS[k].includes(f.em) ? f.em : ALVOS[k][0];
    const te = teste(x.te, o.f.em); if (te) o.te = te;
    if (x.lim === 'rodada' || x.lim === 'luta') o.lim = x.lim;
    // (lote 567) até 4 condições por efeito. Uma só continua um objeto, como era; duas ou mais, uma lista
    { const l = sesDe(x).map(y => (Cd() ? Cd().linha(y, 'item') : y)).filter(se => se && !(se.k === 'mais' && !o.f.v) && !(se.k === 'dura' && !(o.f.r > 0))).slice(0, 4); if (l.length) o.se = l.length > 1 ? l : l[0]; }
    return o;
  }
  const efeitos = l => (Array.isArray(l) ? l : []).map(efeito).filter(Boolean).slice(0, MAX_EF);
  const TIPOS_HAB = [['forca', 'Força'], ['canal', 'Canalização'], ['hib', 'Híbrida']];
  const elNome = k => { const tp = TIPOS_HAB.find(x => x[0] === k); if (tp) return tp[1]; const Rr = R(); return (Rr && Rr.ELEM_INFO[k] && Rr.ELEM_INFO[k].nome) || k; };
  // as habilidades do inimigo que o gatilho reconhece: o tipo de dano (Físico, Mágico…) ou o elemento
  function textoQuando(e) {
    if (e.q === 'cada') return 'A cada ' + e.n + ' acertos';
    if (e.q === 'mesmo') return 'No ' + e.n + 'º acerto no mesmo alvo' + (e.g ? '' : ', em seguida');
    if (e.q === 'vida') return 'Com ' + e.n + '% da Vida ou menos';
    if (e.q === 'inimigo') return e.ti ? 'Quando um inimigo usa habilidade de ' + elNome(e.ti) : 'Quando um inimigo usa uma habilidade';
    return nomeQ(e.q);
  }
  function textoFaz(e) {
    const f = e.f, Rr = R(), quem = f.em === 'eu' ? 'em quem usa' : 'no alvo';
    if (f.k === 'dano') return 'causa ' + f.v + ' de dano' + (f.el ? ' de ' + elNome(f.el) : '') + (f.em === 'eu' ? ' em quem usa' : '');
    if (f.k === 'cura') return 'cura ' + f.v + (f.em === 'alvo' ? ' do alvo' : '');
    if (f.k === 'sob') return 'dá ' + f.v + ' de sobrevida' + (f.em === 'alvo' ? ' ao alvo' : '');
    if (f.k === 'cond') { const c = Rr && (Rr.CONDICOES || []).find(y => y.id === f.c); return 'põe ' + (c ? c.n : f.c) + (f.r ? ' por ' + f.r + (f.r === 1 ? ' rodada' : ' rodadas') : '') + ' ' + quem; }
    return f.t;
  }
  const texto = e => textoQuando(e) + ': ' + textoFaz(e) + (e.te ? ', ' + textoTeste(e.te) : '') + (e.lim === 'luta' ? ' (1 vez por luta)' : e.lim === 'rodada' ? ' (1 vez por rodada)' : '') + '.' + (Cd() ? sesDe(e).map(y => ' ' + (y.k === 'so' ? 'Só se ' + Cd().quando(y) + (y.txt ? ': ' + y.txt : '') + '.' : Cd().texto(y))).join('') : '');

  /* O MOTOR: um acontecimento, os itens de quem o viveu e a memória da luta → o que disparou, e a memória nova.
     ev: { q: 'acertar' | 'atingido' | 'luta' | 'turno' | 'vida' | 'inimigo', rodada, de, para (Vida em %, no 'vida'), tipos: […],
       alvo (em quem acertou), golpe (o mesmo número para todos os alvos de um golpe em área) }
     mem: { 'item|efeito': { c: acertos, a: { alvo: acertos nele }, p: a conta antes deste golpe, g: o golpe, l: usou nesta luta, r: rodada em que usou } }  — nunca muda a que recebe. */
  function avaliar(ev, itens, mem) {
    const m = Object.assign({}, mem), out = [];
    for (const it of itens || []) for (const e of efeitos(it && it.ef)) {
      const k = it.id + '|' + e.id, a = Object.assign({}, m[k]); let vale = false;
      if (ev.q === 'acertar') {
        if (e.q === 'acertar') vale = true;
        else if (e.q === 'cada') { a.c = (a.c || 0) + 1; if (a.c >= e.n) { a.c = 0; vale = true; } m[k] = a; }
        else if (e.q === 'mesmo' && ev.alvo != null) {
          // um golpe em área conta 1 em cada um que pegou; o golpe seguinte só continua a conta de quem ele pegar de novo
          const novo = ev.golpe == null || a.g !== ev.golpe; if (novo) { a.p = a.a || {}; a.a = e.g ? Object.assign({}, a.p) : {}; a.g = ev.golpe == null ? null : ev.golpe; } else a.a = Object.assign({}, a.a);
          const n = (a.p[ev.alvo] || 0) + 1; if (n >= e.n) { a.a[ev.alvo] = 0; vale = true; } else a.a[ev.alvo] = n; m[k] = a;
        }
      } else if (ev.q === 'vida') {
        if (e.q === 'vida') vale = ev.de > e.n && ev.para <= e.n && ev.para > 0;        // cruza a linha descendo; curar e cair de novo dispara outra vez
        if (e.q === 'zerar') vale = ev.de > 0 && ev.para <= 0;
      } else if (ev.q === 'inimigo') vale = e.q === 'inimigo' && (!e.ti || (ev.tipos || []).includes(e.ti));
      else vale = e.q === ev.q;
      const L = sesDe(e), on = L.length && ev.se ? L.map(y => !!ev.se(y)) : null, se = on ? on.some(Boolean) : null; if (vale && on && L.some((y, i) => y.k === 'so' && !on[i])) continue;      // (todas as "só acontece assim" precisam valer)
      if (!vale || (e.lim === 'luta' && a.l) || (e.lim === 'rodada' && a.r != null && a.r === ev.rodada)) continue;
      out.push(se == null ? { k, it, e } : { k, it, e, se, on });
    }
    return { sai: out, mem: m };
  }
  // o mestre clicou em Aplicar: aí sim o limite conta
  const usou = (mem, k, rodada) => Object.assign({}, mem, { [k]: Object.assign({}, (mem || {})[k], { l: 1, r: rodada == null ? null : rodada }) });
  // a contagem do "a cada 3 acertos", para mostrar na peça
  const contagem = (mem, it, e, alvo) => { const x = (mem || {})[it.id + '|' + e.id] || {}; return e.q === 'cada' ? x.c || 0 : e.q === 'mesmo' ? (x.a || {})[alvo] || 0 : null; };

  /* ---------- o modelo e a cópia ---------- */
  const CAMPOS = ['nome', 'tipo', 'peca', 'faixa', 'mat', 'melhoria', 'atr', 'dp', 'bonus', 'def', 'dano', 'barra', 'bar', 'inst', 'efeito', 'reliquia', 'niveis', 'troca', 'pilha'];
  const semZero = o => { const r = {}; for (const k of Object.keys(ehObj(o) ? o : {}).sort()) { const v = num(o[k], 0); if (v) r[k] = v; } return r; };
  const cheio = v => v !== undefined && v !== null && v !== '' && v !== false && !(typeof v === 'number' && !v);
  function limpo(it) {
    const o = {}; it = ehObj(it) ? it : {};
    for (const c of CAMPOS) {
      if (c === 'bonus' || c === 'def' || c === 'dano' || c === 'barra') { const x = semZero(it[c]); if (Object.keys(x).length || c === 'bonus') o[c] = x; }
      else if (cheio(it[c])) o[c] = typeof it[c] === 'object' ? copia(it[c]) : typeof it[c] === 'string' ? it[c].trim() : it[c];
    }
    if (ehObj(it.dist) && it.dist.k) { o.dist = { k: it.dist.k }; if (it.dist.cap) o.dist.cap = it.dist.cap; }      // (quantos tiros restam é de quem usa)
    const ef = efeitos(it.ef); if (ef.length) o.ef = ef;
    return o;
  }
  function modelo(x) {
    if (!ehObj(x) || !txt(x.nome, 80)) return null;
    const o = Object.assign({ id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : 'eq_' + rnd() }, limpo(x));
    o.nome = txt(x.nome, 80); delete o.pilha; if (num(x.pilha, 0) > 0) o.pilha = int(x.pilha, 1, 999, 1);
    const cl = (Array.isArray(x.cl) ? x.cl : []).map(c => txt(c, 60)).filter(Boolean).slice(0, 8); if (cl.length) o.cl = cl;
    return o;
  }
  const normBib = l => { const v = new Set(); return (Array.isArray(l) ? l : []).map(modelo).filter(m => m && !v.has(m.id) && v.add(m.id)).slice(0, MAX); };
  const estavel = v => (Array.isArray(v) ? v.map(estavel) : ehObj(v) ? Object.keys(v).sort().reduce((o, k) => { o[k] = estavel(v[k]); return o; }, {}) : v);
  function hash(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (Math.imul(a, 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; } return a.toString(36) + b.toString(36); }
  const GRAU = ['faixa', 'mat', 'melhoria'];
  const grau = it => GRAU.map(k => int((it || {})[k], 0, 9, 0)).join('.');
  // a assinatura da peça inteira, e a do que ela é (nome, efeito, tipo: o que a melhoria não muda)
  const assina = it => { const o = limpo(it); delete o.pilha; delete o.troca; return hash(JSON.stringify(estavel(o))); };
  const assinaSer = it => { const o = limpo(it); return hash(JSON.stringify(estavel({ n: o.nome, t: o.tipo, e: o.efeito, ef: (o.ef || []).map(x => Object.assign({}, x, { id: 0 })), d: o.dano, b: o.bar, i: o.inst }))); };
  const carimbo = it => ({ s: assina(it), g: grau(it), t: assinaSer(it) });
  function deModelo(mo, o = {}) {
    const m = limpo(mo), Rr = R(), it = Object.assign({ id: o.id || 'it' + rnd() }, m), b = {};
    for (const k of (Rr ? Rr.CHAVES_BONUS : [])) b[k] = 0;
    it.bonus = Object.assign(b, m.bonus); it.equipado = !!o.equipado; it.md = mo.id; it.mb = carimbo(it);
    return it;
  }
  function estado(it) {
    if (!it || !it.md || !ehObj(it.mb)) return 'unica';
    if (assina(it) === it.mb.s) return 'segue';
    return assinaSer(it) === it.mb.t && grau(it) !== it.mb.g ? 'melhorada' : 'reforjada';
  }
  const NOME_ESTADO = { segue: 'Segue o modelo', melhorada: 'Melhorada', reforjada: 'Reforjada', unica: '' };
  // o modelo mudou: a cópia que o segue fica igual a ele (o id, o equipado, a munição e o grupo de troca são de quem usa)
  function acompanhar(it, mo) {
    if (it.md !== mo.id || estado(it) !== 'segue') return null;
    const n = deModelo(mo, { id: it.id, equipado: it.equipado !== false });
    for (const k of ['uso', 'req', 'volta', 'troca', 'pilha']) if (it[k] !== undefined) n[k] = it[k];
    if (n.dist && it.dist) n.dist = Object.assign({}, it.dist, n.dist);
    return n;
  }
  // a peça da ficha vira um modelo novo (e passa a segui-lo) / volta ao modelo dela
  const virarModelo = (it, id) => { const mo = modelo(Object.assign({}, it, { id: id || 'eq_' + rnd() })); return mo && { mo, it: Object.assign({}, it, { md: mo.id, mb: carimbo(it) }) }; };

  /* ---------- a forja: os números pela régua ---------- */
  const PECAS = [['arma', 'Arma', 'arma'], ['armadura', 'Armadura', 'armadura'], ['bota', 'Bota', 'vestimenta'], ['escudo', 'Escudo', 'escudo'], ['acessorio', 'Acessório', 'acessorio'], ['fora', 'Ferramenta ou outro', 'ferramenta']];
  /* st: { peca, faixa, mat, melhoria, atr (o que rola o dano), estilo } → os números de saída
     o estilo reparte: a arma equilibrada (AGI e DES), precisa (DES), rápida (AGI); a armadura igual, física ou mágica */
  const ESTILOS = { arma: [['eq', 'Equilibrada'], ['pre', 'Precisa'], ['rap', 'Rápida'], ['so', 'Só o dano']], armadura: [['eq', 'Igual'], ['fis', 'Contra golpes'], ['mag', 'Contra magia']] };
  function numeros(st) {
    const Rr = R(), F = Rr.faixaEq(st.faixa), q = int(st.melhoria, 0, 5, 0), v = Rr.valorDaFaixa ? Rr.valorDaFaixa(F.f, st.peca, q) : { arma: F.arma + q * F.passo, armadura: 2 * F.def + q * F.passo, bota: F.esq + q * F.passo, escudo: F.blq + q * F.passo, acessorio: F.acess }[st.peca];
    if (st.peca === 'arma') {
      const o = {}, k = st.atr === 'dp' ? null : st.atr || 'FOR', base = { bonus: o }; if (k) o[k] = v; else base.dp = v;
      const livre = ['DES', 'AGI', 'FOR'].filter(x => x !== k), tot = F.outros;
      if (st.estilo === 'pre') { o[livre[0]] = Math.round(tot * 0.7); o[livre[1]] = tot - o[livre[0]]; }
      else if (st.estilo === 'rap') { o.AGI = (o.AGI || 0) + (k === 'AGI' ? 0 : Math.round(tot * 0.7)); const y = livre.find(x => x !== 'AGI'); o[y] = tot - (k === 'AGI' ? 0 : Math.round(tot * 0.7)); }
      else if (st.estilo !== 'so') { o[livre[0]] = Math.ceil(tot / 2); o[livre[1]] = Math.floor(tot / 2); }
      return base;
    }
    if (st.peca === 'armadura') { const t = Rr.tetoArmadura(F.f, q), [a, b] = st.estilo === 'fis' ? [t, v - t] : st.estilo === 'mag' ? [v - t, t] : [Math.ceil(v / 2), Math.floor(v / 2)]; return { bonus: { DFF: a, DFM: b } }; }
    if (st.peca === 'bota') return { bonus: { ESQ: v } };
    if (st.peca === 'escudo') return { bonus: { BLQ: v } };
    if (st.peca === 'acessorio') return { bonus: { [st.atr && st.atr !== 'dp' ? st.atr : 'CAN']: v } };
    return { bonus: {} };
  }
  /* o semáforo: 'fraco' | 'certo' | 'forte' | 'nada' (fora da régua), com a frase curta */
  function semaforo(it, nivel) {
    const Rr = R(), r = Rr.itemNaRegra(it, nivel || Rr.faixaEq(it.faixa).de);
    if (r.peca === 'fora' || !r.ref) return { s: 'nada', t: 'Fora da régua' };
    const alem = r.outros && r.outros.acima;
    if (r.estado === 'abaixo') return { s: 'fraco', t: 'Fraco: tem ' + r.valor + ', a régua pede ' + r.ref, r };
    if (r.estado === 'acima' || alem) return { s: 'forte', t: r.estado === 'acima' ? 'Forte: tem ' + r.valor + ', a régua pede ' + r.ref : 'Forte: passou ' + (r.outros.soma - r.outros.max) + ' nos outros atributos', r };
    return { s: 'certo', t: 'No valor certo para a F' + r.faixa, r };
  }
  // a peça na faixa do nível de agora → { it, muda: ['FOR 14 → 22'] } ou null (não ficou para trás)
  function evoluir(it, nivel) {
    const Rr = R(), f = Rr.faixaDoNivel(nivel), peca = Rr.pecaDoItem(it);
    if (peca === 'fora' || (Rr.temNiveis && Rr.temNiveis(it))) return null;
    const de = Rr.etiquetasEq(it).faixa || Rr.faixaDoNivel(1), r = Rr.itemNaRegra(it, nivel);
    const novo = copia(it), muda = []; novo.bonus = Object.assign({}, it.bonus); const F = Rr.faixaEq(f);
    if (de >= f && r.faixa >= f && r.estado !== 'abaixo') return null;
    const q = 0, alvo = peca === 'acessorio' ? F.acess : { arma: F.arma, armadura: 2 * F.def, bota: F.esq, escudo: F.blq }[peca] + q;
    const por = (k, v) => { const a = k === 'DP' ? num(it.dp, 0) : num((it.bonus || {})[k], 0); if (v <= a) return; if (k === 'DP') novo.dp = v; else novo.bonus[k] = v; muda.push((k === 'DP' ? 'Dano fixo' : k) + ' ' + a + ' → ' + v); };
    if (peca === 'armadura') {
      const a = Math.max(0, num((it.bonus || {}).DFF, 0)), b = Math.max(0, num((it.bonus || {}).DFM, 0)), e = Math.max(0, num((it.bonus || {}).ESQ, 0));
      if (a + b + e < alvo) { const p = Rr.repartirArmadura(a, b, alvo - e, Rr.tetoArmadura(f, 0)); por('DFF', p.DFF); por('DFM', p.DFM); }
    } else {
      const ks = Rr.chavesDaPeca(it, peca); for (const k of ks) por(k, alvo);
      // a arma cresce inteira: os outros atributos sobem na mesma proporção, até o teto da faixa nova
      if (peca === 'arma' && de < f) {
        const topo = it.atr || num(it.dp, 0) > 0 ? 9999 : alvo;      // sem o atributo do dano escolhido, ele é o maior número: os outros não passam dele
        const O = Rr.outrosDaArma ? Rr.outrosDaArma(it, ks[0], de) : null, ch = O ? O.chaves : ['FOR', 'DES', 'AGI', 'CAN', 'VIT'].filter(k => k !== ks[0]);
        const soma = ch.reduce((t, k) => t + Math.max(0, num((it.bonus || {})[k], 0)), 0), teto = F.outros, quer = Math.min(teto, Math.round(soma * teto / Rr.faixaEq(de).outros));
        if (soma > 0 && quer > soma) { let falta = quer - soma; const l = ch.filter(k => num((it.bonus || {})[k], 0) > 0).sort((x, y) => num(it.bonus[y], 0) - num(it.bonus[x], 0)); l.forEach((k, i) => { const v = num(it.bonus[k], 0), m = i === l.length - 1 ? falta : Math.min(falta, Math.round((quer - soma) * v / soma)); falta -= m; if (m > 0) por(k, Math.max(v, Math.min(topo, v + m))); }); }
      }
    }
    if (de < f || !Rr.etiquetasEq(it).faixa) { novo.faixa = f; delete novo.melhoria; if (num(it.melhoria, 0)) muda.push('a melhoria +' + it.melhoria + ' recomeça na faixa nova'); }
    if (!muda.length && de >= f) return null;
    const soEtiqueta = !muda.length; if (soEtiqueta) muda.push('só a etiqueta: F' + de + ' → F' + f + ' (os números já servem)');
    return { it: novo, de, para: f, muda, soEtiqueta };
  }
  // o lugar vazio de quem já luta equipado (uma arma ou uma armadura)
  const faltam = pc => { const Rr = R(), t = new Set((pc && Array.isArray(pc.itens) ? pc.itens : []).filter(it => it && it.equipado !== false).map(it => Rr.pecaDoItem(it))); return t.has('arma') || t.has('armadura') ? ['arma', 'armadura', 'bota'].filter(p => !t.has(p)) : []; };
  const atrasadas = pc => (pc && Array.isArray(pc.itens) ? pc.itens : []).filter(it => it && it.equipado !== false).map(it => { const x = evoluir(it, pc.level); return x && !x.soEtiqueta && Object.assign({ id: it.id, nome: txt(it.nome, 80) || 'Item sem nome', antes: it }, x); }).filter(Boolean);
  /* Quem subiu e ainda não foi conferido. vistos: { idDaFicha: último nível conferido } (segredos.eqNv).
     → { pend: [{ pc, de, para, pecas }], novos: { id: nível } (a primeira vez que o site vê a ficha: não cobra) } */
  function pendentes(pcs, vistos) {
    const v = ehObj(vistos) ? vistos : {}, pend = [], novos = {};
    for (const pc of pcs || []) {
      if (!pc || !pc.id) continue; const n = int(pc.level, 1, 999, 1);
      if (!(num(v[pc.id], 0) > 0)) { novos[pc.id] = n; continue; }
      if (n < v[pc.id]) { novos[pc.id] = n; continue; }          // voltou o nível (o Desfazer): nada a cobrar
      if (n > v[pc.id]) pend.push({ pc, de: v[pc.id], para: n, pecas: atrasadas(pc) });
    }
    return { pend, novos };
  }
  /* as sugestões para uma ficha: da faixa dela, da classe ou raça dela, e das peças que faltam primeiro */
  function sugerir(bib, pc, vins) {
    const Rr = R(), f = Rr.faixaDoNivel(pc.level), eq = (pc.itens || []).filter(it => it && it.equipado !== false), tem = new Set(eq.map(it => Rr.pecaDoItem(it))), V = (vins || []).map(norm);
    const ja = new Set((pc.itens || []).map(it => it && it.md).filter(Boolean));
    return (bib || []).filter(m => !ja.has(m.id)).map(m => {
      const p = Rr.pecaDoItem(m), fm = Rr.etiquetasEq(m).faixa || 1, por = []; let n = 0;
      const daClasse = (m.cl || []).some(c => V.includes(norm(c))); if ((m.cl || []).length && !daClasse) return null;
      if (daClasse) { n += 3; por.push('é da classe'); }
      if (p !== 'fora' && !tem.has(p)) { n += 3; por.push('falta ' + (PECAS.find(x => x[0] === p) || ['', p])[1].toLowerCase()); }
      if (fm === f) { n += 2; por.push('é do nível'); } else if (Math.abs(fm - f) > 1 || fm > f) n -= 3;
      return n > 2 ? { m, n, por } : null;
    }).filter(Boolean).sort((a, b) => b.n - a.n || a.m.nome.localeCompare(b.m.nome, 'pt')).slice(0, 6);
  }

  const api = { TESTE, ATR_TE, textoTeste, TIPOS_HAB, QUANDO, FAZ, LIM, ALVOS, MAX_EF, PECAS, ESTILOS, NOME_ESTADO, quantia, rolar, efeito, efeitos, textoQuando, textoFaz, texto, sesDe, avaliar, usou, contagem,
    limpo, modelo, normBib, assina, carimbo, deModelo, estado, acompanhar, virarModelo, numeros, semaforo, evoluir, atrasadas, faltam, pendentes, sugerir, norm };
  root.TC = root.TC || {}; root.TC.arsenal = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
