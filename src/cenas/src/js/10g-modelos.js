/* ---------------------------------------------------------------
   10g-modelos. OS MODELOS DE PLANTA (lote 539) — como os prédios de verdade se organizam por dentro
   A regra que vale em todos: ninguém atravessa um quarto para chegar a outro cômodo. O público fica na frente; o
   particular e o serviço, atrás ou dos lados, sempre com porta para um salão, um corredor ou um pátio. Só passa por
   dentro de um cômodo o que pertence a ele: o banheiro do quarto, a despensa da cozinha, o cofre do escritório.
   Os partidos (as famílias de planta), tirados de plantas reais:
     · frente:  o salão na frente e, atrás dele, um corredor com as portas (o lupanar de Pompeia, a loja com moradia)
     · direto:  o salão na frente e poucos cômodos atrás, todos com porta para ele (a casa pequena)
     · passagem: um corredor da porta até o fundo, com cômodos dos dois lados (a "screens passage" inglesa, a cocheira,
                a cadeia, o sobrado)
     · patio:   os cômodos em volta de um pátio aberto (a estalagem com galeria, o claustro, a domus, o palácio)
   A conta é feita com u (da porta para o fundo) e v (ao longo da frente); no fim vira x e y, conforme o lado da porta.
   monta(...) devolve { salas, ligas (quem abre para quem), vaos (onde não há parede), escada, modelo } — ou null quando
   nenhum modelo cabe (aí vale a divisão de antes).
   Um cômodo pode ser 'quarto+banheiro': o segundo só abre para o primeiro.
   --------------------------------------------------------------- */
const ModelosPlanta = (() => {
  const PEQ = /^(banheiro|despensa|cofre|escritorio|escritorioMadame|sacristia|vestiario|arsenal)$/;

  /* ================= as peças da conta ================= */
  function obra(U, V, d, r) {
    const S = [], ligas = [], vaos = [];
    const sala = (u, v, du, dv, papel) => { S.push({ u, v, du, dv, papel }); return S.length - 1; };
    const liga = (a, b) => ligas.push([a, b]), abre = (a, b) => vaos.push([a, b]);
    /* a vista de uma área a partir do lado por onde se chega: a = a distância desse lado, b = ao longo dele */
    const vista = (u0, u1, v0, v1, lado) => (lado === 'u-' ? { A: u1 - u0, B: v1 - v0, r: (a, b, da, db) => [u0 + a, v0 + b, da, db] }
      : lado === 'u+' ? { A: u1 - u0, B: v1 - v0, r: (a, b, da, db) => [u1 - a - da, v0 + b, da, db] }
        : lado === 'v-' ? { A: v1 - v0, B: u1 - u0, r: (a, b, da, db) => [u0 + b, v0 + a, db, da] }
          : { A: v1 - v0, B: u1 - u0, r: (a, b, da, db) => [u0 + b, v1 - a - da, db, da] });
    const poe = (vw, a, b, da, db, papel) => sala(...vw.r(a, b, da, db), papel);
    // um cômodo (ou dois, 'a+b'), com a porta para `de`
    function comodo(vw, a, b, da, db, spec, de) {
      const [p1, p2] = spec.split('+');
      if (p2 && da >= 6) { const f = PEQ.test(p2) || p2 === 'deposito' ? clamp(Math.round(da * 0.35), 3, 5) : Math.floor(da / 2), i = poe(vw, a, b, da - f, db, p1), j = poe(vw, a + da - f, b, f, db, p2); liga(de, i); liga(i, j); return i; }
      if (p2 && db >= 6) { const f = clamp(Math.round(db * 0.35), 3, 5), i = poe(vw, a, b, da, db - f, p1), j = poe(vw, a, b + db - f, da, f, p2); liga(de, i); liga(i, j); return i; }
      const i = poe(vw, a, b, da, db, p1); liga(de, i); return i;
    }
    /* uma fila de cômodos ao longo de b, todos com a porta para `de`. L: a lista (a ordem é a importância; '>' na frente
       manda para o fim da fila, longe da entrada); mais: os que se repetem quando sobra lugar */
    function fila(vw, a, da, b0, b1, L, mais, de, op) {
      op = op || {}; const comp = b1 - b0; if (comp < 3 || da < 2) { if (comp > 0 && da > 0) poe(vw, a, b0, da, comp, '?'); return []; }
      const min = 3, alvo = op.alvo || (comp > 24 ? 5.5 : 4.5), pri = op.primeiro || min, ultm = op.ultimo || min, k = clamp(Math.round(comp / alvo), 1, comp < pri + ultm ? 1 : Math.max(1, Math.floor((comp - pri - ultm) / min) + 2));      // (primeiro, ultimo: o tamanho mínimo das pontas, para a do canto alcançar o pátio)
      const esc = []; while (esc.length < k) { const x = L.length ? L.shift() : mais.length ? mais[(L.n = (L.n || 0) + 1, L.n - 1) % mais.length] : 'deposito'; esc.push(x); }
      const ord = esc.filter(x => x[0] !== '>').concat(esc.filter(x => x[0] === '>').map(x => x.slice(1)));
      const peso = x => (x.includes('+') ? 1.25 : PEQ.test(x) ? 0.75 : 1), soma = ord.reduce((s, x) => s + peso(x), 0), out = [];
      let ini = b0, ac = 0;
      ord.forEach((x, j) => { ac += peso(x); const fim = j === k - 1 ? b1 : clamp(b0 + Math.round(comp * ac / soma), ini + (j ? min : pri), b1 - min * (k - j - 2) - ultm); out.push(comodo(vw, a, ini, da, Math.max(1, fim - ini), x, de)); ini = fim; });
      return out;
    }
    /* uma ala inteira: rasa, uma fila só; funda, corredores que entram nela, com cômodos dos dois lados. trav: antes de
       tudo, um corredor de través (quando se chega de um salão) */
    function ala(vw, L, mais, de, op) {
      op = op || {}; let a0 = 0; const { A, B } = vw, cor = op.cor || 'corredor';
      if (op.trav && A >= 5) { const c = poe(vw, 0, 0, 2, B, cor); if (op.portaTrav) liga(de, c); else abre(de, c); de = c; a0 = 2; }
      const f = A - a0; if (f <= 0) return de;
      if (f <= 9 || B < 5) { fila(vw, a0, f, 0, B, L, mais, de, op); return de; }
      const k = Math.max(1, Math.round(B / 15));
      for (let m = 0; m < k; m++) {
        const b0 = Math.round(B * m / k), b1 = Math.round(B * (m + 1) / k), w = b1 - b0, umLado = w < 8, cb = umLado ? b0 : b0 + Math.floor((w - 2) / 2), c = poe(vw, a0, cb, f, 2, cor);
        abre(de, c);
        const dentro = (lo, hi, dir) => { if (hi - lo < 1) return; const v2 = { A: hi - lo, B: f, r: (aa, bb, da, db) => vw.r(a0 + bb, dir < 0 ? hi - aa - da : lo + aa, db, da) }; fila(v2, 0, hi - lo, 0, f, L, mais, c, op); };
        if (!umLado) dentro(b0, cb, -1); dentro(cb + 2, b1, 1);
      }
      return de;
    }
    return { S, ligas, vaos, sala, liga, abre, vista, poe, comodo, fila, ala, U, V, d, r };
  }

  /* ================= os partidos ================= */
  // o salão na frente (com cômodos nas pontas, se pedir) e a ala atrás. g: a parte da frente; dir: sem corredor se for raso
  function frente(K, o) {
    const { U, V, d } = K, menor = o.gMin || 3; let g = clamp(Math.round(U * (o.g || 0.45) * (K.r ? 0.86 + K.r() * 0.3 : 1)), menor, Math.max(menor, U - 3));
    if (o.gMax) g = Math.min(g, Math.max(menor, o.gMax));
    const raso = U - g < 6 || (o.dir && U - g <= 7);
    let v0 = 0, v1 = V; const pontas = (o.pontas || []).slice();
    if (pontas.length && V >= (pontas.length > 1 ? 11 : 9)) { const w = clamp(Math.round(V * (o.wp || 0.25)), 3, 9); if (pontas[1]) { v1 = Math.max(d + 3, V - w); if (V - v1 < 3) v1 = V; } v0 = Math.min(d - 1, w); if (v0 < 3) v0 = 0; }
    const hub = K.sala(0, v0, g, v1 - v0, o.hub);
    if (v0) { const i = K.sala(0, 0, g, v0, pontas[0]); (o.pontasAbertas ? K.abre : K.liga)(hub, i); } if (v1 < V) { const i = K.sala(0, v1, g, V - v1, pontas[1] || pontas[0]); (o.pontasAbertas ? K.abre : K.liga)(hub, i); }
    const vw = K.vista(g, U, 0, V, 'u-');
    if (raso && (v0 || v1 < V)) return null;                                                // (raso com pontas: o fundo precisaria do corredor)
    const lis = (raso && o.poucos ? o.poucos : o.lista).slice(); if (K.r) for (let i = Math.min(lis.length, 5) - 1; i > 0; i--) { const j = Math.floor(K.r() * (i + 1)); if (lis[i][0] !== '>' && lis[j][0] !== '>' && Math.abs(i - j) < 3) [lis[i], lis[j]] = [lis[j], lis[i]]; }      // (lote 556) a ordem dos cômodos também muda
    K.ala(vw, lis, o.mais, hub, { trav: !raso, portaTrav: !o.livre, alvo: o.alvo });
    return { hub, escada: hub };
  }
  // o corredor da porta ao fundo; de um lado e do outro, cada um com a sua lista
  function passagem(K, o) {
    const { U, V, d } = K, w = V >= 20 ? 3 : 2, v0 = clamp(d - (w === 3 ? 1 : 0), 3, V - 3 - w); if (d < v0 || d >= v0 + w) return null;
    const c = K.sala(0, v0, U, w, o.hub || 'corredor');
    const lado = (vw, l) => { if (l.grande) {      // um cômodo grande na frente deste lado; o resto da lista, depois dele
        const n = vw.B >= 12 ? clamp(Math.round(vw.B * (l.gr || 0.5)), 5, vw.B - 3) : vw.B >= 9 ? vw.B - 4 : vw.B, i = K.poe(vw, 0, 0, vw.A, n, l.grande); (l.aberto ? K.abre : K.liga)(c, i);
        if (n < vw.B) { const v2 = { A: vw.A, B: vw.B - n, r: (a, b, da, db) => vw.r(a, b + n, da, db) }; K.ala(v2, l.lista.slice(), l.mais, c, { cor: o.cor }); } return; }
      if (l.abertos) { const n = Math.max(1, Math.round(vw.B / 9)); for (let j = 0, b = 0; j < n; j++) { const e = Math.round(vw.B * (j + 1) / n); K.abre(c, K.poe(vw, 0, b, vw.A, e - b, l.lista[j % l.lista.length])); b = e; } return; }
      K.ala(vw, l.lista.slice(), l.mais, c, { alvo: o.alvo, cor: o.cor }); };
    lado(K.vista(0, U, 0, v0, 'v+'), o.a); lado(K.vista(0, U, v0 + w, V, 'v-'), o.b || o.a);
    return { hub: c, escada: c };
  }
  // as medidas do pátio (as mesmas em todos os andares): a frente, a grossura das alas e o vão do meio
  const medePatio = (U, V) => { const g = clamp(Math.round(U * 0.3), 4, 9), e = clamp(Math.round(Math.min(V, U - g) * 0.28), 3, 9); return { g, e, u0: g, u1: U - e, v0: e, v1: V - e }; };
  function emVolta(K, m, L, mais, de) {      // os cômodos em volta: os dois lados e o fundo
    const A1 = K.U - m.g; const e2 = [de[1], de[2], de[3]];
    K.fila(K.vista(m.g, K.U, 0, m.v0, 'v+'), 0, m.e, 0, A1, L, mais, e2[0], { ultimo: m.e + 2 });
    K.fila(K.vista(m.g, K.U, m.v1, K.V, 'v-'), 0, m.e, 0, A1, L, mais, e2[1], { ultimo: m.e + 2 });
    K.fila(K.vista(m.u1, K.U, m.v0, m.v1, 'u-'), 0, m.e, 0, m.v1 - m.v0, L, mais, e2[2]);
  }
  function patio(K, o) {
    const m = medePatio(K.U, K.V); if (m.u1 - m.u0 < 4 || m.v1 - m.v0 < 4) return null;
    const hub = K.sala(0, 0, m.g, K.V, o.hub), p = K.sala(m.u0, m.v0, m.u1 - m.u0, m.v1 - m.v0, o.patio || 'patio'); K.liga(hub, p);
    emVolta(K, m, o.lista.slice(), o.mais, [p, p, p, p]);
    return { hub, escada: p };
  }
  /* o andar de cima do prédio com pátio: a varanda (a galeria) em volta do vão, e os quartos com a porta para ela. Vão
     pequeno demais: um salão coberto no meio */
  function patioCima(K, lista) {
    const m = medePatio(K.U, K.V), du = m.u1 - m.u0, dv = m.v1 - m.v0; if (du < 4 || dv < 4) return null;
    const mais = lista.length ? lista : ['quarto'], L = lista.slice(); let de, varanda;
    if (du >= 7 && dv >= 7) {
      const f = K.sala(m.u0, m.v0, 2, dv, 'corredor'), t = K.sala(m.u1 - 2, m.v0, 2, dv, 'corredor'), a = K.sala(m.u0 + 2, m.v0, du - 4, 2, 'corredor'), b = K.sala(m.u0 + 2, m.v1 - 2, du - 4, 2, 'corredor');
      K.sala(m.u0 + 2, m.v0 + 2, du - 4, dv - 4, 'vao'); K.abre(f, a); K.abre(f, b); K.abre(a, t); K.abre(b, t); de = [f, a, b, t]; varanda = [f, t, a, b];
    } else { const c = K.sala(m.u0, m.v0, du, dv, 'galeria'); de = [c, c, c, c]; varanda = [c]; }
    // (os cômodos do canto só encostam na varanda da frente ou na do fundo: a porta procura a que encosta)
    K.fila(K.vista(0, m.g, 0, K.V, 'u+'), 0, m.g, 0, K.V, L, mais, varanda, { primeiro: m.v0 + 2, ultimo: m.v0 + 2 });
    emVolta(K, m, L, mais, [0, varanda, varanda, varanda]);
    return { hub: varanda[0], varanda, escada: varanda[0] };
  }
  // o templo com as capelas dos lados, abertas para a nave
  function capelas(K, o) {
    const { U, V } = K, g = clamp(Math.round(U * 0.74), 5, U - 3), e = clamp(Math.round(V * 0.2), 3, 6), nav = K.sala(0, e, g, V - 2 * e, 'nave');
    for (const [v0, v1] of [[0, e], [V - e, V]]) { const k = Math.max(1, Math.round(g / 5)); for (let j = 0, u = 0; j < k; j++) { const u2 = Math.round(g * (j + 1) / k); K.abre(nav, K.sala(u, v0, u2 - u, v1 - v0, 'capela')); u = u2; } }
    // atrás do altar: a sacristia no meio; as pontas saem dela
    const s = K.sala(g, e, U - g, V - 2 * e, 'sacristia'), a = K.sala(g, 0, U - g, e, o.a), b = K.sala(g, V - e, U - g, e, o.b); K.liga(nav, s); K.liga(s, a); K.liga(s, b);
    return { hub: nav, escada: nav };
  }
  // os banhos à romana: o vestiário na entrada, depois a sala fria e a quente, em sequência (aqui se passa de uma a outra)
  function termas(K) {
    const { U, V, d } = K, g = clamp(Math.round(U * 0.25), 3, 6), x = Math.round((U - g) * 0.5), w = V >= 14 ? clamp(Math.round(V * 0.22), 3, 6) : 0;
    const v = K.sala(0, 0, g, V, 'vestiario'), f = K.sala(g, 0, x, V - w, 'banhos'), q = K.sala(g + x, 0, U - g - x, V - w, 'banhos'); K.liga(v, f); K.liga(f, q);
    if (w) { K.fila(K.vista(g, U, V - w, V, 'v-'), 0, w, 0, U - g, ['banheiro'], ['deposito'], [v, f, q]); }
    return { hub: v, escada: v };
  }

  /* ================= os modelos de cada prédio =================
     n: o nome no gerador; tx: de onde vem; min: o fundo e a largura mínimos; est: os estilos que puxam mais este modelo.
     moradia: o que só entra no térreo quando não há andar de cima (com andar, o dono mora lá) */
  const M = (id, n, tx, min, f, est) => ({ id, n, tx, min, f, est: est || {} });
  const lar = (K, l) => (K.cima ? [] : l);      // o dono dorme embaixo só quando o prédio é térreo
  const PATIO = { oriental: 3, desertico: 3, elfico: 2 }, RUSTICO = { nordico: 2, anao: 2 };
  const MODELOS = {
    casa: [
      M('direto', 'Sala com cômodos atrás', 'A casa simples: a sala na frente e os cômodos abrindo para ela', [6, 6], K => frente(K, { hub: 'sala', g: 0.5, gMax: 9, dir: 1, lista: ['quarto', 'cozinha', '>banheiro'].concat(lar(K, ['quarto'])), mais: ['quarto', 'quarto', 'escritorio'] }), RUSTICO),
      M('passagem', 'Corredor da porta ao fundo', 'De um lado a sala e a cozinha; do outro, os quartos', [8, 9], K => passagem(K, { a: { grande: 'sala', aberto: 1, lista: ['cozinha+despensa'], mais: ['deposito'] }, b: { lista: ['quarto', '>banheiro'], mais: ['quarto', 'quarto', 'escritorio'] } }), { comum: 2 }),
      M('patio', 'Em volta de um pátio', 'A casa romana e a casa árabe: tudo abre para o pátio', [12, 12], K => patio(K, { hub: 'sala', lista: ['cozinha+despensa', 'quarto', 'banheiro', 'quarto'], mais: ['quarto', 'escritorio', 'quarto'] }), PATIO),
    ],
    loja: [
      M('direto', 'Balcão e fundos', 'A loja na frente; o depósito e a moradia atrás do balcão', [6, 6], K => frente(K, { hub: 'loja', g: 0.52, gMax: 12, dir: 1, lista: ['deposito'].concat(lar(K, ['quarto', 'cozinha'])).concat(['escritorio', '>banheiro']), mais: ['deposito'] }), RUSTICO),
      M('corredor', 'Loja e corredor de serviço', 'Um corredor atrás da loja separa o freguês da moradia', [10, 9], K => frente(K, { hub: 'loja', g: 0.42, gMax: 12, lista: ['deposito', 'escritorio'].concat(lar(K, ['cozinha', 'quarto'])).concat(['>banheiro']), mais: K.cima ? ['deposito'] : ['deposito', 'quarto'] }), { comum: 2 }),
      M('patio', 'Loja com pátio de carga', 'A loja na rua e os depósitos em volta do pátio', [12, 12], K => patio(K, { hub: 'loja', patio: 'patioServico', lista: ['deposito', 'escritorio', 'deposito'].concat(lar(K, ['cozinha', 'quarto+banheiro'])), mais: ['deposito'] }), PATIO),
    ],
    taverna: [
      M('direto', 'Salão com a cozinha atrás', 'O salão ocupa quase tudo; a cozinha fica logo atrás do balcão', [6, 6], K => frente(K, { hub: 'salao', g: 0.6, gMax: 14, dir: 1, lista: ['cozinha+despensa'].concat(lar(K, ['quarto'])).concat(['despensa', '>banheiro']), mais: K.cima ? ['deposito'] : ['quarto'] }), RUSTICO),
      M('corredor', 'Salão e corredor dos quartos', 'Os hóspedes dormem num corredor longe do barulho', [11, 10], K => frente(K, { hub: 'salao', g: 0.45, gMax: 14, lista: ['cozinha+despensa'].concat(lar(K, ['quarto', 'quarto'])).concat(['>banheiro']), mais: K.cima ? ['deposito', 'escritorio'] : ['quarto'] }), { comum: 2 }),
      M('passagem', 'Passagem inglesa', 'Um corredor da porta ao fundo: de um lado o salão, do outro a cozinha e a despensa', [10, 12], K => passagem(K, { a: { grande: 'salao', aberto: 1, gr: 0.7, lista: lar(K, ['quarto']).concat(['escritorio']), mais: ['quarto'] }, b: { lista: ['cozinha', 'despensa', '>banheiro'], mais: K.cima ? ['deposito'] : ['quarto'] } }), { comum: 2, anao: 2 }),
      M('patio', 'Estalagem com pátio', 'O salão na rua e os quartos em volta do pátio, com a baia dos cavalos', [13, 13], K => patio(K, { hub: 'salao', lista: ['cozinha+despensa', '>baia', 'banheiro'], mais: ['quarto'] }), PATIO),
    ],
    ferraria: [
      M('direto', 'Forja aberta e fundos', 'A forja na frente, o depósito e a moradia atrás', [6, 6], K => frente(K, { hub: 'forja', g: 0.6, gMax: 12, dir: 1, lista: ['deposito'].concat(lar(K, ['quarto', 'cozinha'])).concat(['arsenal']), mais: ['deposito'] }), RUSTICO),
      M('loja', 'Loja na frente, forja no fundo', 'O freguês compra na frente; o fogo fica longe da rua', [10, 9], K => { const g = clamp(Math.round(K.U * 0.3), 3, 7), l = K.sala(0, 0, g, K.V, 'loja'), w = clamp(Math.round(K.V * 0.32), 3, 9), f = K.sala(g, 0, K.U - g, K.V - w, 'forja'); K.liga(l, f); K.fila(K.vista(g, K.U, K.V - w, K.V, 'v-'), 0, w, 0, K.U - g, ['deposito'].concat(lar(K, ['quarto', 'cozinha'])), ['deposito', 'arsenal'], [f, l]); return { hub: l, escada: l }; }, { comum: 2 }),
      M('patio', 'Pátio de trabalho', 'A forja e as oficinas em volta de um pátio com a lenha e o carvão', [12, 12], K => patio(K, { hub: 'forja', patio: 'patioServico', lista: ['deposito', 'arsenal', 'deposito'].concat(lar(K, ['cozinha', 'quarto+banheiro'])), mais: ['deposito', 'arsenal'] }), PATIO),
    ],
    armazem: [
      M('direto', 'Vão livre', 'Um galpão só, com o escritório e um depósito trancado no fundo', [6, 6], K => frente(K, { hub: 'armazem', g: 0.72, dir: 1, lista: ['escritorio', 'deposito'], mais: ['deposito'], alvo: 6 }), { comum: 2 }),
      M('passagem', 'Corredor de carga', 'Um corredor no meio e os depósitos dos dois lados', [9, 9], K => passagem(K, { hub: 'passagem', cor: 'passagem', a: { lista: ['escritorio', 'deposito'], mais: ['deposito'] }, b: { lista: ['deposito'], mais: ['deposito'] }, alvo: 6 })),
      M('patio', 'Pátio de carga', 'Os depósitos em volta do pátio, como os armazéns romanos', [12, 12], K => patio(K, { hub: 'armazem', patio: 'patioServico', lista: ['escritorio', 'deposito'], mais: ['deposito'] }), PATIO),
    ],
    templo: [
      M('direto', 'Nave e sacristia', 'A nave até o altar; a sacristia atrás dele', [6, 6], K => frente(K, { hub: 'nave', g: 0.74, dir: 1, lista: ['sacristia', 'quarto'], mais: ['deposito', 'biblioteca'], alvo: 6 }), { comum: 2 }),
      M('capelas', 'Nave com capelas', 'Capelas dos dois lados, abertas para a nave', [12, 13], K => capelas(K, { a: 'quarto', b: 'deposito' }), { comum: 2, anao: 2 }),
      M('claustro', 'Mosteiro com claustro', 'A nave na frente e, atrás, o claustro com as celas dos monges', [14, 13], K => patio(K, { hub: 'nave', lista: ['sacristia', 'biblioteca', 'refeitorio', 'cozinha+despensa'], mais: ['quarto'] }), PATIO),
    ],
    senhor: [
      M('direto', 'Salão nobre e aposentos', 'O salão na frente e os aposentos logo atrás', [6, 6], K => frente(K, { hub: 'nobre', g: 0.5, gMax: 12, dir: 1, lista: ['quarto', 'cozinha', 'banheiro', 'biblioteca'], mais: ['quarto'] })),
      M('solar', 'Solar', 'O corredor da entrada: de um lado o salão nobre, do outro o serviço; os quartos no fundo', [11, 13], K => passagem(K, { a: { grande: 'nobre', aberto: 1, lista: ['biblioteca', 'escritorio'], mais: ['quarto+banheiro'] }, b: { lista: ['cozinha', 'despensa', 'galeria', '>banheiro'], mais: ['quarto+banheiro', 'quarto'] } }), { comum: 3, nordico: 2, anao: 2 }),
      M('corredor', 'Salão e ala particular', 'Um corredor atrás do salão separa a festa da família', [11, 10], K => frente(K, { hub: 'nobre', g: 0.4, gMax: 13, lista: ['cozinha+despensa', 'biblioteca', 'quarto+banheiro', '>escritorio+cofre'], mais: ['quarto+banheiro', 'quarto', 'galeria'] })),
      M('patio', 'Palácio com pátio', 'As alas em volta do pátio', [13, 13], K => patio(K, { hub: 'nobre', lista: ['cozinha+despensa', 'biblioteca', 'quarto+banheiro', 'escritorio+cofre', 'galeria'], mais: ['quarto', 'quarto', 'banheiro'] }), PATIO),
    ],
    quartel: [
      M('direto', 'Refeitório e alojamentos', 'Tudo abre para o refeitório', [6, 6], K => frente(K, { hub: 'refeitorio', g: 0.45, gMax: 9, dir: 1, lista: ['dormitorio', 'arsenal'], mais: ['dormitorio'], alvo: 6 })),
      M('passagem', 'Corredor dos alojamentos', 'A guarda na porta e os alojamentos dos dois lados', [10, 11], K => passagem(K, { a: { lista: ['guarda', 'arsenal', '>banheiro'], mais: ['dormitorio'] }, b: { grande: 'refeitorio', lista: ['cozinha', 'dormitorio'], mais: ['dormitorio', 'dormitorio', 'escritorio'] }, alvo: 6 }), { comum: 2, anao: 2 }),
      M('patio', 'Praça de armas', 'O treino no meio e os alojamentos em volta', [13, 13], K => patio(K, { hub: 'guarda', patio: 'patioTreino', lista: ['arsenal', 'refeitorio', 'cozinha+despensa', 'escritorio', 'banheiro'], mais: ['dormitorio'] }), PATIO),
    ],
    apotecario: [
      M('direto', 'Botica e fundos', 'O balcão na frente; o laboratório e o estoque atrás dele', [6, 6], K => frente(K, { hub: 'botica', g: 0.5, gMax: 9, dir: 1, lista: ['laboratorio', 'deposito'].concat(lar(K, ['quarto', 'cozinha'])), mais: ['deposito'] }), RUSTICO),
      M('corredor', 'Botica e corredor', 'O freguês só vê a botica; o laboratório, o estoque e a moradia ficam no corredor', [10, 9], K => frente(K, { hub: 'botica', g: 0.38, gMax: 9, lista: ['laboratorio', 'deposito'].concat(lar(K, ['cozinha', 'quarto'])).concat(['>escritorio', '>banheiro']), mais: K.cima ? ['deposito', 'laboratorio'] : ['quarto', 'deposito'] }), { comum: 3 }),
      M('horto', 'Horto de ervas', 'As ervas crescem no pátio, e tudo se prepara em volta dele', [12, 12], K => patio(K, { hub: 'botica', patio: 'horto', lista: ['laboratorio+deposito', 'deposito', 'escritorio'].concat(lar(K, ['cozinha', 'quarto+banheiro'])), mais: K.cima ? ['deposito', 'laboratorio'] : ['quarto', 'deposito'] }), PATIO),
    ],
    bordel: [
      M('direto', 'Salão e alcovas', 'A casa pequena: poucas alcovas, todas com porta para o salão', [6, 6], K => frente(K, { hub: 'salaoNoturno', g: 0.5, gMax: 9, dir: 1, lista: ['alcova', 'alcova', 'escritorioMadame'], mais: ['alcova'] }), RUSTICO),
      M('corredor', 'Salão e corredor das alcovas', 'Como o lupanar de Pompeia: cada alcova tem a porta dela no corredor', [10, 9], K => frente(K, { hub: 'salaoNoturno', g: 0.42, gMax: 14, lista: ['escritorioMadame', 'alcova', 'alcova', '>cozinha'].concat(K.V >= 16 ? ['camarim', '>alcovaFundos', '>banheiro'] : []), mais: ['alcova', 'alcova', 'alcova', 'alcovaFundos'] }), { comum: 2, anao: 2 }),
      M('casarao', 'Casarão com vestíbulo', 'Quem chega espera no vestíbulo: de um lado o salão, do outro a sala reservada; as alcovas ficam no corredor de trás', [11, 13], K => frente(K, { hub: 'vestibulo', g: 0.42, gMax: 12, wp: 0.36, pontas: ['salaoNoturno', 'salaReservada'], lista: ['escritorioMadame+cofre', 'camarim', 'alcova', 'alcova', '>cozinha', '>banheiro'], mais: ['alcova', 'alcova+banheiro'] }), { comum: 2, elfico: 2 }),
      M('patio', 'Pátio das lanternas', 'As alcovas em volta de um jardim interno, como nas casas de chá e nos palacetes do deserto', [13, 13], K => patio(K, { hub: 'salaoNoturno', lista: ['escritorioMadame', 'camarim', 'cozinha', 'banheiro', 'salaReservada'], mais: ['alcova'] }), { oriental: 5, desertico: 5, elfico: 2 }),
    ],
    biblioteca: [
      M('direto', 'Acervo e leitura', 'O acervo na frente; a leitura e o escritório abrem para ele', [6, 6], K => frente(K, { hub: 'biblioteca', g: 0.58, dir: 1, livre: 1, lista: ['leitura', 'escritorio', 'deposito'], mais: ['leitura'], alvo: 6 }), RUSTICO),
      M('balcao', 'Balcão, acervo e leitura', 'Quem entra passa pelo balcão; o acervo e a leitura são abertos, e só os funcionários vão ao fundo', [11, 11], K => { const { U, V } = K, g = clamp(Math.round(U * 0.25), 3, 6), f = clamp(Math.round(U * 0.2), 3, 6), w = clamp(Math.round(V * 0.32), 4, 12), h = K.sala(0, 0, g, V, 'atendimento'), a = K.sala(g, 0, U - g - f, V - w, 'biblioteca'), l = K.sala(g, V - w, U - g - f, w, 'leitura'); K.abre(h, a); K.abre(h, l); K.abre(a, l); K.fila(K.vista(U - f, U, 0, V, 'u-'), 0, f, 0, V, ['escritorio', 'deposito', 'oficina'], ['deposito', 'escritorio'], [a, l], { alvo: 6 }); return { hub: h, escada: a }; }, { comum: 3 }),
      M('alas', 'Corredor central e alas', 'Um corredor largo no meio e as alas de estantes abertas dos dois lados', [11, 13], K => passagem(K, { hub: 'galeria', a: { abertos: 1, lista: ['biblioteca'] }, b: { abertos: 1, lista: ['leitura', 'biblioteca'] } }), { comum: 2, anao: 2 }),
      M('claustro', 'Biblioteca de mosteiro', 'As salas de livros em volta de um pátio quieto', [13, 13], K => patio(K, { hub: 'atendimento', lista: ['biblioteca', 'leitura', 'escritorio', 'biblioteca', 'deposito'], mais: ['leitura', 'biblioteca'] }), PATIO),
    ],
    magoTorre: [
      M('direto', 'Estudo e salas', 'O estudo na entrada; o laboratório e o quarto abrem para ele', [6, 6], K => frente(K, { hub: 'biblioteca', g: 0.45, gMax: 9, dir: 1, lista: ['laboratorio', 'quarto', 'observatorio'], mais: ['laboratorio', 'deposito'] })),
      M('corredor', 'Estudo e corredor', 'O laboratório longe da porta, por causa das explosões', [10, 9], K => frente(K, { hub: 'biblioteca', g: 0.38, gMax: 10, lista: ['escritorio', 'observatorio', 'quarto+banheiro', '>laboratorio+deposito'], mais: ['laboratorio', 'biblioteca', 'quarto'] }), { comum: 2 }),
      M('patio', 'Em volta do círculo', 'As salas em volta de um pátio aberto para as estrelas', [13, 13], K => patio(K, { hub: 'biblioteca', lista: ['laboratorio+deposito', 'observatorio', 'quarto+banheiro', 'escritorio'], mais: ['laboratorio', 'biblioteca', 'quarto'] }), PATIO),
    ],
    cadeia: [
      M('direto', 'Guarda e celas', 'O guarda vê todas as celas da mesa dele', [6, 6], K => frente(K, { hub: 'guarda', g: 0.5, gMax: 8, dir: 1, lista: ['cela', 'cela'], mais: ['cela'] }), RUSTICO),
      M('corredor', 'Corredor das celas', 'A guarda na frente; depois, o corredor com as celas dos dois lados', [11, 9], K => { const g = clamp(Math.round(K.U * 0.3), 4, 7), s = K.V >= 14 ? clamp(Math.round(K.V * 0.28), 3, 7) : 0, h = K.sala(0, 0, g, K.V - s, 'guarda'); if (s) K.liga(h, K.sala(0, K.V - s, g, s, 'arsenal')); const cel = K.V < 20; const v = K.vista(g, K.U, 0, K.V, 'u-'); if (cel) { const cb = Math.floor((K.V - 2) / 2), c = K.sala(g, cb, K.U - g, 2, 'corredor'); K.liga(h, c); K.fila(K.vista(g, K.U, 0, cb, 'v+'), 0, cb, 0, K.U - g, [], ['cela'], c, { alvo: 3.5 }); K.fila(K.vista(g, K.U, cb + 2, K.V, 'v-'), 0, K.V - cb - 2, 0, K.U - g, [], ['cela'], c, { alvo: 3.5 }); } else K.ala(v, [], ['cela'], h, { trav: 1, portaTrav: 1, alvo: 3.8 }); return { hub: h, escada: h }; }, { comum: 3, anao: 3 }),
      M('patio', 'Pátio do sol', 'As celas em volta do pátio onde os presos tomam sol', [13, 13], K => patio(K, { hub: 'guarda', patio: 'patioServico', lista: ['arsenal'], mais: ['cela'] }), PATIO),
    ],
    estabulo: [
      M('direto', 'Corredor na frente e baias', 'Uma fila de baias', [6, 6], K => frente(K, { hub: 'passagem', g: 0.4, gMax: 4, dir: 1, lista: ['baia', 'selaria'], mais: ['baia'], alvo: 3.6 })),
      M('passagem', 'Corredor no meio', 'Um corredor de ponta a ponta e as baias dos dois lados: o cavalo entra por um lado e sai pelo outro', [8, 8], K => passagem(K, { hub: 'passagem', cor: 'passagem', a: { lista: ['selaria', 'baia'], mais: ['baia'] }, b: { lista: ['baia'], mais: ['baia'] }, alvo: 3.6 }), { comum: 4, nordico: 3, anao: 3 }),
      M('patio', 'Cocheira com pátio', 'As baias em volta do pátio', [13, 13], K => patio(K, { hub: 'passagem', patio: 'patioServico', lista: ['selaria'], mais: ['baia'] }), PATIO),
    ],
    banhos: [
      M('direto', 'Piscina e apoio', 'A piscina na frente; o vestiário e o banheiro abrem para ela', [6, 6], K => frente(K, { hub: 'banhos', g: 0.6, dir: 1, lista: ['vestiario', 'banheiro'], mais: ['deposito'], alvo: 6 })),
      M('termas', 'Termas romanas', 'O vestiário, depois a sala fria, depois a quente', [11, 9], K => termas(K), { comum: 3 }),
      M('patio', 'Pátio das águas', 'As salas de banho em volta do pátio', [13, 13], K => patio(K, { hub: 'vestiario', lista: ['banhos', 'banheiro', 'banhos'], mais: ['banhos', 'deposito'] }), PATIO),
    ],
    enfermaria: [
      M('direto', 'Enfermaria e botica', 'Os leitos na frente; a botica e o quarto do curandeiro atrás', [6, 6], K => frente(K, { hub: 'enfermaria', g: 0.6, dir: 1, lista: ['botica', 'quarto', '>banheiro'], mais: ['deposito'], alvo: 5 }), RUSTICO),
      M('ala', 'Atendimento e corredor', 'Quem chega é atendido na frente; os leitos ficam no corredor, longe da rua', [10, 10], K => frente(K, { hub: 'atendimento', g: 0.28, gMax: 6, pontas: ['botica'], lista: ['enfermaria', 'enfermaria', '>banheiro', 'quarto'], mais: ['enfermaria', 'deposito'], alvo: 6 }), { comum: 3 }),
      M('claustro', 'Hospital de mosteiro', 'As enfermarias em volta do horto de ervas', [13, 13], K => patio(K, { hub: 'atendimento', patio: 'horto', lista: ['botica', 'enfermaria', 'banheiro', 'capela'], mais: ['enfermaria', 'quarto'] }), PATIO),
    ],
    guilda: [
      M('direto', 'Salão e salas', 'O salão na frente e as salas abrindo para ele', [6, 6], K => frente(K, { hub: 'salao', g: 0.5, gMax: 12, dir: 1, lista: ['escritorio', 'reuniao', 'arsenal'], mais: ['deposito'] })),
      M('corredor', 'Salão e ala dos membros', 'O público fica no salão; os membros, no corredor de trás', [11, 10], K => frente(K, { hub: 'salao', g: 0.42, gMax: 13, lista: ['reuniao', 'escritorio+cofre', 'arsenal', 'cozinha', '>banheiro'], mais: ['quarto', 'deposito'] }), { comum: 3, anao: 2 }),
      M('patio', 'Pátio dos ofícios', 'As oficinas e as salas em volta do pátio', [13, 13], K => patio(K, { hub: 'salao', lista: ['reuniao', 'escritorio+cofre', 'oficina', 'arsenal', 'cozinha+despensa'], mais: ['oficina', 'deposito', 'quarto'] }), PATIO),
    ],
  };

  /* ================= do modelo à planta ================= */
  const gira = (q, U, lado) => (lado === 's' ? { x: q.v, y: U - q.u - q.du, w: q.dv, h: q.du } : lado === 'n' ? { x: q.v, y: q.u, w: q.dv, h: q.du } : lado === 'o' ? { x: q.u, y: q.v, w: q.du, h: q.dv } : { x: U - q.u - q.du, y: q.v, w: q.du, h: q.dv });
  const trecho = (a, b) => { if (a.x + a.w === b.x || b.x + b.w === a.x) return Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (a.y + a.h === b.y || b.y + b.h === a.y) return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x); return 0; };
  // a conta fecha: cobre o prédio inteiro, sem sobra nem cômodo solto
  function fecha(K, res, W, H, lado, vaz) {
    if (!res) return null;
    const salas = K.S.map(q => Object.assign(gira(q, K.U, lado), { papel: q.papel, moveis: [] })), cel = new Uint8Array(W * H); for (const [x, y, w, h] of vaz || []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) cel[j * W + i] = 1;
    for (const q of salas) { if (q.papel === '?' || q.w < 2 || q.h < 2 || q.x < 0 || q.y < 0 || q.x + q.w > W || q.y + q.h > H) return null; for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) { if (cel[j * W + i]) return null; cel[j * W + i] = 1; } }
    if (cel.some(c => !c)) return null;
    const pares = l => { const out = []; for (const [a, b] of l) { const de = Array.isArray(a) ? a.slice().sort((x, y) => trecho(salas[y], salas[b]) - trecho(salas[x], salas[b]))[0] : a; if (trecho(salas[de], salas[b]) < 1) return null; out.push([de, b]); } return out; };
    const ligas = pares(K.ligas), vaos = pares(K.vaos); if (!ligas || !vaos) return null;
    const viz = salas.map(() => []); for (const [a, b] of ligas.concat(vaos)) { viz[a].push(b); viz[b].push(a); }
    const vis = new Set([res.hub]), f = [res.hub]; while (f.length) for (const b of viz[f.pop()]) if (!vis.has(b)) { vis.add(b); f.push(b); }
    if (salas.some((q, i) => q.papel !== 'vao' && !vis.has(i))) return null;
    return { salas, ligas, vaos, hub: res.hub, escada: res.escada };
  }
  // põe a sala h em primeiro lugar (a da entrada) e acerta os números
  function primeiro(p, h) { const ord = [h].concat(p.salas.map((_, i) => i).filter(i => i !== h)), n = []; ord.forEach((v, k) => { n[v] = k; }); return { salas: ord.map(i => p.salas[i]), ligas: p.ligas.map(([a, b]) => [n[a], n[b]]), vaos: p.vaos.map(([a, b]) => [n[a], n[b]]), escada: n[p.escada] }; }
  const medidas = (W, H, lado) => (lado === 'n' || lado === 's' ? [H, W] : [W, H]);
  const cabe = (m, W, H, lado) => { const [U, V] = medidas(W, H, lado); return U >= m.min[0] && V >= m.min[1]; };
  const lista = (tipo, W, H, lado) => (MODELOS[tipo] || []).filter(m => cabe(m, W, H, lado || 's'));
  // (lote 556) a riqueza dos modelos de antes: o simples é de pobre e de comum; o pátio, de rico
  const RIQ = m => m.q || (m.id === 'direto' ? 'pc' : /patio|claustro|horto/.test(m.id) ? 'cr' : 'cr');
  // (lote 556) a planta boa: nenhum quarto do tamanho de um salão, nenhum banheiro que vira corredor
  const FIXO = /^(quarto|banheiro|cozinha|despensa|escritorio|cofre|deposito|selaria|guarda|camarim|oficina|vestibulo|casebre|lar|baia|quartoSenhor|criados|reservado|scriptorium|interrogatorio|cirurgia|isolamento|morgue|massagem|sauna|camarim|alcova|cela|comandante|adega|enfermaria|laboratorio)$/, folgada = p => p.salas.some(q => { const a = q.w * q.h, c = Math.min(q.w, q.h), l = Math.max(q.w, q.h); return FIXO.test(q.papel) && (a > (/banheiro|despensa|cofre/.test(q.papel) ? 34 : /quarto|cela|alcova/.test(q.papel) ? 56 : 84) || (c <= 3 && l > 11)); });
  const COBRE = { atendimento: 'sala', loja: 'quarto', refeitorio: 'dormitorio', cozinha: 'quarto', despensa: 'banheiro', passagem: 'corredor', patioServico: 'corredor', capela: 'sala' };      // o que há em cima de cada cômodo do térreo, nos prédios de andares iguais
  const nome = (tipo, id) => { const m = (MODELOS[tipo] || []).find(x => x.id === id); return m ? m.n : ''; };
  // o: { tipo, W, H, lado, d (a porta, ao longo da frente), seed, estilo, modelo (id, ou vazio: sorteia), cima (há andar de cima) }
  function monta(o) {
    const serve = lista(o.tipo, o.W, o.H, o.lado); if (!serve.length) return null;
    const rnd = mulberry((((Number(o.seed) || 1) ^ 0x51ed270b) >>> 0) || 1), [U, V] = medidas(o.W, o.H, o.lado);
    /* o sorteio: o estilo puxa os modelos dele; onde cabe coisa melhor, a planta simples quase não sai. (lote 556) A riqueza (o.q)
       tira os modelos que não são dela; cada tentativa sai às vezes espelhada; o.livre: a porta pode ir para onde a planta
       pede; o.aceita: quem chama confere a planta (os braços do contorno); o.nivel: a mesma planta, num andar de cima */
    const peso = m => (m.est[o.estilo] || 1) * (m.id === 'direto' && serve.length > 1 ? 0.5 : 1), daQ = o.q ? serve.filter(m => RIQ(m).includes(o.q)) : serve, ordem = [];
    const sorteia = l => { const resto = l.slice(); while (resto.length) { let t = rnd() * resto.reduce((s, m) => s + peso(m), 0), k = 0; while (k < resto.length - 1 && (t -= peso(resto[k])) > 0) k++; ordem.push(resto.splice(k, 1)[0]); } };
    sorteia(daQ); sorteia(serve.filter(m => !daQ.includes(m)));
    const quer = serve.find(m => m.id === o.modelo); if (quer) { ordem.splice(ordem.indexOf(quer), 1); ordem.unshift(quer); if (o.so) ordem.length = 1; }
    const reserva = [];
    for (let vez = 0; vez < (o.aceita ? 6 : 2); vez++) for (const m of ordem) {
      const s2 = mulberry((((Number(o.seed) || 1) ^ Math.imul(serve.indexOf(m) + 1, 0x9e3779b1) ^ Math.imul(vez + 1, 0x85ebca6b)) >>> 0) || 1), esp = s2() < 0.5, K = obra(U, V, esp ? V - 1 - o.d : o.d, s2);
      K.cima = !!o.cima; K.livre = !!o.livre; K.q = o.q || 'c'; K.nivel = o.nivel || 0; let p = null;
      try { const res = m.f(K); if (res) { if (esp) for (const q of K.S) q.v = V - q.v - q.dv; p = fecha(K, res, o.W, o.H, o.lado); } } catch (e) { console.error(m.id, e); }
      if (!p) continue;
      p = Object.assign(primeiro(p, p.hub), { modelo: m.id, d: esp ? V - 1 - K.d : K.d });
      if (o.nivel) p.salas.forEach((q, i) => { if (i !== p.escada || !/corredor/.test(q.papel)) if (o.tipo === 'quartos' || q.papel !== 'cozinha') q.papel = COBRE[q.papel] || q.papel; });
      if (m !== quer && !m.rep && (folgada(p) || (o.cima && m.des && m.des.pat))) { reserva.push(p); continue; }
      if (!o.aceita || o.aceita(p)) return p;
    }
    return reserva.find(p => !o.aceita || o.aceita(p)) || null;
  }
  // o andar de cima do prédio com pátio. entra: a casa da escada (tem de cair na varanda)
  function cima(o) {
    const [U, V] = medidas(o.W, o.H, o.lado), K = obra(U, V, 0, null), p = fecha(K, patioCima(K, (o.lista || []).filter(x => x !== 'corredor')), o.W, o.H, o.lado); if (!p) return null;
    const h = p.salas.findIndex(q => /^(corredor|galeria)$/.test(q.papel) && o.entra[0] >= q.x && o.entra[0] < q.x + q.w && o.entra[1] >= q.y && o.entra[1] < q.y + q.h); if (h < 0) return null;
    return Object.assign(primeiro(p, h), { modelo: 'patio' });
  }
  /* o andar de corredor (os de cima, o porão, a base): o corredor passa pela escada, de ponta a ponta, e os cômodos abrem para
     ele; no andar fundo, outros corredores entram nas alas. o.lista: os papéis (os primeiros são os mais importantes) */
  function andar(o) {
    const L0 = (o.lista || []).filter(x => x !== 'corredor'); if (!L0.length) return null;
    const rep = L0.filter(x => !/^(sala|cozinha|banheiro|guarda|salao|escritorio|refeitorio|camarim|cofre|tunel|reuniao)$/.test(x)), mais = rep.length ? rep : L0;
    for (const hz of o.W >= o.H ? [true, false] : [false, true]) {
      const U = hz ? o.H : o.W, V = hz ? o.W : o.H, e = hz ? o.entra[1] : o.entra[0];
      for (const c0 of [e - 1, e]) { const a = c0, b = U - c0 - 2; if (a < 0 || b < 0 || (a && a < 3) || (b && b < 3) || (!a && !b)) continue;
        const K = obra(U, V, 0, null), c = K.sala(c0, 0, 2, V, 'corredor'), L = L0.slice(), alvo = clamp(V * ((a ? 1 : 0) + (b ? 1 : 0)) / L0.length, 3, 5);
        if (b >= a) { if (b) K.ala(K.vista(c0 + 2, U, 0, V, 'u-'), L, mais, c, { alvo }); if (a) K.ala(K.vista(0, c0, 0, V, 'u+'), L, mais, c, { alvo }); }
        else { K.ala(K.vista(0, c0, 0, V, 'u+'), L, mais, c, { alvo }); if (b) K.ala(K.vista(c0 + 2, U, 0, V, 'u-'), L, mais, c, { alvo }); }
        const p = fecha(K, { hub: c, escada: c }, o.W, o.H, hz ? 'n' : 'o'); if (p) return Object.assign(primeiro(p, p.hub), { modelo: null }); }
    }
    return null;
  }
  const temPatio = p => !!p && p.salas.some(q => /^(patio|patioServico|patioTreino|horto)$/.test(q.papel));
  /* a porta dos fundos, onde faz sentido (serviço e fuga). O cômodo por onde ela sai, do melhor para o pior */
  const FUNDOS = { casa: 0, taverna: 1, tavernaInn: 1, hospedaria: 1, bordel: 1, loja: 1, apotecario: 1, senhor: 1, armazem: 1, guilda: 1, estabulo: 1 };
  const SAI = ['cozinha', 'passagem', 'corredor', 'deposito', 'despensa', 'armazem', 'baia', 'laboratorio', 'escritorioMadame', 'escritorio', 'oficina', 'arsenal', 'palheiro', 'carvoaria', 'secagem', 'eira', 'padaria', 'patioServico', 'patio', 'horto', 'patioMesas', 'adega', 'cocheira', 'cervejaria', 'lar', 'galeria', 'camarim', 'banheiro', 'refeitorio', 'reservado'];
  function fundos(tipo, salas, W, H, lado, corte) {
    if (!FUNDOS[tipo]) return null; const op = { n: 's', s: 'n', o: 'l', l: 'o' }[lado], lat = lado === 'n' || lado === 's' ? ['o', 'l'] : ['n', 's']; let m = null;
    salas.forEach((q, i) => { const k = SAI.indexOf(q.papel); if (k < 0 || (i === 0 && !/passagem|corredor/.test(q.papel) && salas.length > 1)) return;
      for (const l of [op].concat(lat)) { const toca = l === 'n' ? q.y === 0 : l === 's' ? q.y + q.h === H : l === 'o' ? q.x === 0 : q.x + q.w === W; if (!toca) continue;
        const hz = l === 'n' || l === 's', a = hz ? q.x : q.y, n = hz ? q.w : q.h, lim = (hz ? W : H) - 1 - (corte ? corte + 1 : 0), p = clamp(a + Math.floor((n - 1) / 2), corte ? corte + 1 : 0, lim); if (p < a || p >= a + n) continue;
        const nota = k + (l === op ? 0 : 30); if (!m || nota < m.nota) m = { nota, l, p, hz }; } });
    if (!m) return null; const c = m.l === 'n' || m.l === 'o' ? 0 : m.l === 's' ? H : W;
    return m.hz ? { lado: m.l, x1: m.p, y1: c, x2: m.p + 1, y2: c } : { lado: m.l, x1: c, y1: m.p, x2: c, y2: m.p + 1 };
  }
  /* (lote 591, pedido do Dalmo) O TÉRREO QUE O MESTRE PEDIU: a planta de verdade continua a mesma, e os cômodos viram os da
     lista. Primeiro fica quem já está certo; depois, os que sobram trocam de papel; sobrando ainda, juntam-se ao vizinho;
     faltando, o maior se divide. O corredor e o pátio são da planta. Devolve { p, faltou: [papéis que não couberam] } */
  const DAPLANTA = /^(corredor|passagem|vao|patio|patioServico|patioTreino|horto)$/, PARTICULAR = /^(quarto|quartoSenhor|criados|banheiro|alcova|alcovaFundos|cela|dormitorio|escritorioMadame|laboratorio|cofre|cofreForte|despensa|adega|deposito|baia|enfermaria|escritorio|cozinha|arsenal|camarim|secagem|carvoaria|selaria|palheiro|rouparia|lavanderia|oficina)$/, SAIDE = { banheiro: /^(quarto|quartoSenhor|alcova|enfermaria)$/, despensa: /^(cozinha|padaria)$/, adega: /^(cozinha|despensa)$/, cofre: /^escritorio/, deposito: /^laboratorio$/ }, MIUDO = /^(banheiro|despensa|cofre|cofreForte|escritorio|escritorioMadame|sacristia|vestiario|camarim|rouparia)$/;
  function pedir(p0, pedido) {
    const p = Object.assign({}, p0, { salas: p0.salas.map(q => Object.assign({}, q)), ligas: p0.ligas.map(x => x.slice()), vaos: p0.vaos.map(x => x.slice()) }), S = p.salas, falta = pedido.filter(x => !DAPLANTA.test(x)), ok = new Set(), area = q => q.w * q.h;
    const tira = x => { const k = falta.indexOf(x); if (k < 0) return false; falta.splice(k, 1); return true; }, viz = i => p.ligas.concat(p.vaos).filter(l => l.includes(i)).map(l => (l[0] === i ? l[1] : l[0])), daPl = i => DAPLANTA.test(S[i].papel), sobram = () => S.map((_, i) => i).filter(i => !daPl(i) && !ok.has(i));
    // a sala da entrada: a que já era, se foi pedida; senão, a primeira da lista que seja do público
    if (!daPl(0)) { if (!tira(S[0].papel)) { const pub = falta.find(x => !PARTICULAR.test(x)) || falta[0]; S[0].papel = pub; tira(pub); } ok.add(0); }
    for (let i = 1; i < S.length; i++) if (!daPl(i) && tira(S[i].papel)) ok.add(i);
    // quem sobra troca de papel: o miúdo no menor cômodo; o do público, onde outros passam por dentro
    falta.sort((a, b) => PARTICULAR.test(a) - PARTICULAR.test(b) || MIUDO.test(a) - MIUDO.test(b));
    for (let l = sobram(); l.length && falta.length; l = sobram()) { const x = falta.shift(), prv = PARTICULAR.test(x), nota = i => { const v = viz(i), dono = SAIDE[x] && v.some(k => SAIDE[x].test(S[k].papel)); return (MIUDO.test(x) ? area(S[i]) : -area(S[i])) / 10 + (prv ? v.length * 6 : -v.length * 6) + (v.some(k => k === 0 || daPl(k)) || dono ? 0 : 20); }; const i = l.sort((a, b) => nota(a) - nota(b) || a - b)[0]; S[i].papel = x; ok.add(i); }
    // some o cômodo k: o vizinho n (que encosta nele de ponta a ponta) fica com o lugar
    const some = (k, n) => { const a = S[k], b = S[n], x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); Object.assign(b, { w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y, x, y }); const de = i => { i = i === k ? n : i; return i > k ? i - 1 : i; }; const limpa = l => { const vi = new Set(); return l.map(z => z.map(de)).filter(([u, v]) => { const c = Math.min(u, v) + ',' + Math.max(u, v); if (u === v || vi.has(c)) return false; vi.add(c); return true; }); }; p.vaos = limpa(p.vaos); const jv = new Set(p.vaos.map(([u, v]) => Math.min(u, v) + ',' + Math.max(u, v))); p.ligas = limpa(p.ligas).filter(([u, v]) => !jv.has(Math.min(u, v) + ',' + Math.max(u, v))); p.escada = de(p.escada); S.splice(k, 1); const o2 = [...ok].filter(i => i !== k).map(i => (i > k ? i - 1 : i)); ok.clear(); o2.forEach(i => ok.add(i)); };
    const inteiro = (a, b) => ((a.x + a.w === b.x || b.x + b.w === a.x) && a.y === b.y && a.h === b.h) || ((a.y + a.h === b.y || b.y + b.h === a.y) && a.x === b.x && a.w === b.w);
    for (let l = sobram().sort((a, b) => area(S[a]) - area(S[b])), v = 0; l.length && v < 60; l = sobram().sort((a, b) => area(S[a]) - area(S[b])), v++) {
      let par = null; for (const k of l) for (let n = 0; n < S.length; n++) if (n !== k && !daPl(n) && inteiro(S[k], S[n])) { const no = (n === 0 ? -30 : 0) + (ok.has(n) ? 0 : -60) + (MIUDO.test(S[n].papel) ? 60 : 0) + area(S[n]) / 4 + Math.max(S[k].w + S[n].w, S[k].h + S[n].h) / 2; if (!par || no < par.no) par = { k, n, no }; }
      if (par) { some(par.k, par.n); continue; }
      // ninguém encosta de ponta a ponta: abre a parede para um vizinho, e os dois viram uma sala só
      const k = l[0], n = S.map((_, i) => i).filter(i => i !== k && ok.has(i) && !daPl(i) && trecho(S[i], S[k]) >= 2).sort((a, b) => MIUDO.test(S[a].papel) - MIUDO.test(S[b].papel) || PARTICULAR.test(S[a].papel) - PARTICULAR.test(S[b].papel) || trecho(S[b], S[k]) - trecho(S[a], S[k]))[0];
      if (n == null) S[k].papel = 'corredor'; else { S[k].papel = S[n].papel; const e = z => z.includes(k) && z.includes(n); p.ligas = p.ligas.filter(z => !e(z)); if (!p.vaos.some(e)) p.vaos.push([n, k]); } ok.add(k);
    }
    // falta lugar: divide o maior cômodo que dá, com a porta do novo para um corredor, um pátio ou uma sala
    const passa = i => daPl(i) ? S[i].papel !== 'vao' : !PARTICULAR.test(S[i].papel), faltou = [];
    for (const x of falta) {
      let m = null; for (let i = 0; i < S.length; i++) { if (daPl(i)) continue; const q = S[i];
        for (const pe of [true, false]) { const L = pe ? q.w : q.h, O = pe ? q.h : q.w; if (L < 6 || O < 3) continue;
          for (const t of new Set([3, Math.floor(L / 2), L - Math.floor(L / 2), L - 3, MIUDO.test(x) ? 3 : Math.round(L * 0.4), L - (MIUDO.test(x) ? 3 : Math.round(L * 0.4))])) for (const fim of [0, 1]) { if (t < 3 || L - t < 3) continue;
            const novo = pe ? { x: fim ? q.x + L - t : q.x, y: q.y, w: t, h: q.h } : { x: q.x, y: fim ? q.y + L - t : q.y, w: q.w, h: t }, fica = pe ? { x: fim ? q.x : q.x + t, y: q.y, w: L - t, h: q.h } : { x: q.x, y: fim ? q.y : q.y + t, w: q.w, h: L - t };
            if (i === 0 && p.entra0 && !(p.entra0[0] >= fica.x && p.entra0[0] < fica.x + fica.w && p.entra0[1] >= fica.y && p.entra0[1] < fica.y + fica.h)) continue;
            if (p.ligas.some(l => l.includes(i) && trecho(fica, S[l[0] === i ? l[1] : l[0]]) < 1) || p.vaos.some(l => l.includes(i) && trecho(fica, S[l[0] === i ? l[1] : l[0]]) < 2)) continue;
            let pai = -1, mt = 0; for (let k = 0; k < S.length; k++) { const c = k === i ? fica : S[k], tr = trecho(novo, c); if (tr < 2 || !(passa(k) || (SAIDE[x] && SAIDE[x].test(S[k].papel)))) continue; const v = tr + (daPl(k) ? 20 : 0) + (SAIDE[x] && SAIDE[x].test(S[k].papel) ? 10 : 0); if (v > mt) { mt = v; pai = k; } } if (pai < 0) continue;
            const a = t * O, b = (L - t) * O, feio = r => Math.max(r.w, r.h) / Math.min(r.w, r.h), no = area(q) * (i === 0 ? 0.45 : 1) * (MIUDO.test(q.papel) ? 0.5 : 1) - Math.abs(a - (MIUDO.test(x) ? 12 : 24)) * 0.8 - Math.max(0, 9 - b) * 9 - (feio(novo) > 3 ? 20 : 0) - (feio(fica) > 3 ? 14 : 0) + (daPl(pai) ? 8 : 0); if (!m || no > m.no) m = { no, i, novo, fica, pai }; } } }
      if (!m) { faltou.push(x); continue; }
      Object.assign(S[m.i], m.fica); S.push(Object.assign(m.novo, { papel: x, moveis: [] })); p.ligas.push([m.pai, S.length - 1]);
    }
    // ninguém atravessa um quarto: quem só se alcança por dentro de um cômodo particular ganha a porta dele para um vizinho de passagem
    for (let v = 0; v < 30; v++) {
      const vis = new Set([0]), f = [0]; while (f.length) { const a = f.pop(); for (const b of viz(a)) if (!vis.has(b) && (a === 0 || passa(a) || (SAIDE[S[b].papel] && SAIDE[S[b].papel].test(S[a].papel)) || S[a].papel === S[b].papel)) { vis.add(b); f.push(b); } }
      const solto = S.map((_, i) => i).filter(i => !vis.has(i) && S[i].papel !== 'vao'); if (!solto.length) break; let m = null;
      for (const i of solto) for (const k of vis) if (k === 0 || passa(k) || (SAIDE[S[i].papel] && SAIDE[S[i].papel].test(S[k].papel))) { const tr = trecho(S[i], S[k]); if (tr >= 1 && (!m || tr > m.tr)) m = { i, k, tr }; }
      if (m) { p.ligas = p.ligas.filter(l => !(l.includes(m.i) && vis.has(l[0] === m.i ? l[1] : l[0]))); p.ligas.push([m.k, m.i]); continue; }
      // sem parede com a passagem: troca de papel com um cômodo do meio do caminho que seja do público, ou aceita
      const i = solto.find(q => viz(q).some(k => vis.has(k))), k = i == null ? -1 : viz(i).find(q => vis.has(q)), j = k < 0 ? -1 : S.findIndex((q, z) => z > 0 && z !== k && !daPl(z) && !PARTICULAR.test(q.papel) && viz(z).length === 1); if (j < 0) return { p, faltou, mal: solto.length }; [S[k].papel, S[j].papel] = [S[j].papel, S[k].papel];
    }
    return { p, faltou, mal: 0 };
  }
  return { pedir, DAPLANTA, _k: { obra, fecha, primeiro, frente, patio, clampa: clamp }, RIQ, MODELOS, monta, cima, andar, lista, nome, temPatio, fundos };
})();
