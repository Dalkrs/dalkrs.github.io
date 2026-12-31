/* ---------------------------------------------------------------
   10g-plantas. A BIBLIOTECA DE PLANTAS (lote 556) — casas, lojas, oficinas, armazéns, estábulos e prédios de moradia
   Cada planta é um desenho pequeno, em letras: as linhas vão da rua para o fundo, as colunas vão ao longo da frente. As
   medidas de cada linha e coluna se esticam com o tamanho do prédio (e com a semente), e a planta sai às vezes espelhada.
     u, v: as linhas e as colunas. 'c' = corredor (2 quadrados); um número = o peso; 'peso:mínimo:máximo'
     g:    o desenho; a letra na primeira linha, no lugar da porta, é o cômodo da entrada
     s:    o cômodo de cada letra. 'a/b' sorteia um dos dois; 'a+b' = b só abre para a; '*a,b|c' = uma ala: a, b e depois
           vários c, todos com a porta para quem a letra liga
     l:    as portas ('S-Q' = porta de S para Q; 'S=C' = aberto, sem parede)
   q: p (pobre), c (comum), r (rica). De onde vem cada tipo está no texto dele e no documento do lote.
   O CONTORNO: a planta pode ser em L, T, U, Z ou com os cantos da frente recuados. O corpo do prédio recebe uma planta
   inteira; os braços saem de um cômodo de passagem dele. */
(() => {
  const MP = ModelosPlanta, { frente, patio, clampa } = MP._k, OD = { oriental: 4, desertico: 3 }, N = { nordico: 4, anao: 2 }, O = { oriental: 6 }, D = { desertico: 6 };
  const faixa = t => { if (t === 'c') return [0, 2, 2]; const [p, a, b] = t.split(':').map(Number); return [p, a || 3, b || 99]; };
  // reparte n quadrados pelas faixas (null se não couber)
  function reparte(T, n, r) {
    const s = T.map(t => t[1]); let falta = n - s.reduce((a, b) => a + b, 0); if (falta < 0) return null;
    const w = T.map(t => t[0] * (0.62 + r() * 0.95)), q = s.slice();
    while (falta > 0) { let m = -1, mv = -1e9; for (let i = 0; i < T.length; i++) { if (!w[i] || q[i] >= T[i][2]) continue; const v = w[i] / (q[i] + 0.5); if (v > mv) { mv = v; m = i; } } if (m < 0) return null; q[m]++; falta--; }
    return q;
  }
  const minimo = l => l.reduce((s, t) => s + faixa(t)[1], 0);
  function monta(K, p) {
    const G = p.g, R = p.u.split(' ').map(faixa), C = p.v.split(' ').map(faixa), us = reparte(R, K.U, K.r); if (!us) return null;
    let vs = reparte(C, K.V, K.r); if (!vs) return null; if (p.sem) K.livre = true; const ac = a => { const o = [0]; for (const x of a) o.push(o[o.length - 1] + x); return o; };
    // a porta: no meio da letra da entrada; se ela não pode sair do lugar, as colunas é que se ajeitam
    const ent = p.e || p.l[0], i0 = G[0].indexOf(ent), i1 = G[0].lastIndexOf(ent) + 1; let V = ac(vs);
    const serve = () => K.d >= V[i0] && K.d < V[i1];
    if (!p.sem && !serve()) {
      if (K.livre) K.d = V[i0] + Math.floor((V[i1] - V[i0] - 1) / 2);
      else { const mn = l => l.reduce((a, t) => a + t[1], 0), E = C.slice(0, i0), M = C.slice(i0, i1), Q = C.slice(i1), mE = mn(E), mQ = mn(Q); let ok = null;
        for (let k = 0; k < K.V * 3 && !ok; k++) { const e = i0 ? clampa(V[i0] + (k % 2 ? 1 : -1) * Math.ceil(k / 2), mE, K.V) : 0; for (let w = K.V - e - mQ; w >= mn(M) && !ok; w--) { if (!(K.d >= e + (i0 && w > 2 ? 1 : 0) && K.d < e + w - (Q.length && w > 2 ? 1 : 0))) continue; const quer = i1 < C.length ? Math.abs(w - (V[i1] - V[i0])) : 0; if (quer > 2 && w > mn(M) && k < K.V) continue; const a = reparte(E, e, K.r), b = reparte(M, w, K.r), c = reparte(Q, K.V - e - w, K.r); if (a && b && c) ok = a.concat(b, c); } }
        if (!ok) return null; vs = ok; V = ac(vs); if (!(K.d >= V[i0] && K.d < V[i1])) return null; }
    }
    const U = ac(us), ret = {}; G.forEach((l, i) => [...l].forEach((ch, j) => { const q = ret[ch] || (ret[ch] = { u0: 99, u1: 0, v0: 99, v1: 0 }); q.u0 = Math.min(q.u0, U[i]); q.u1 = Math.max(q.u1, U[i + 1]); q.v0 = Math.min(q.v0, V[j]); q.v1 = Math.max(q.v1, V[j + 1]); }));
    const papel = {}, id = {}; for (const ch of Object.keys(ret)) { const op = p.s[ch].split('/'); papel[ch] = op[Math.floor(K.r() * op.length) % op.length]; if (K.cima && !p.casa) papel[ch] = papel[ch].replace(/quarto\+banheiro/g, 'escritorio').replace(/quarto/g, 'deposito'); }
    const poe = (ch, de) => {      // cria o cômodo da letra ch, que se abre para de (null: a entrada)
      const q = ret[ch], pp = papel[ch], du = q.u1 - q.u0, dv = q.v1 - q.v0;
      if (de == null || !/[*+]/.test(pp)) { id[ch] = K.sala(q.u0, q.v0, du, dv, pp); return true; }
      const a = K.S[id[de]], lado = a.u + a.du === q.u0 ? 'u-' : a.u === q.u1 ? 'u+' : a.v + a.dv === q.v0 ? 'v-' : a.v === q.v1 ? 'v+' : null; if (!lado) return false;
      const vw = K.vista(q.u0, q.u1, q.v0, q.v1, lado);
      if (pp[0] !== '*') { id[ch] = K.comodo(vw, 0, 0, vw.A, vw.B, pp, id[de]); return true; }
      const [l, m] = pp.slice(1).split('|'); K.ala(vw, l.split(','), (m || 'deposito').split(','), id[de], { cor: p.cor }); id[ch] = -1; return true;
    };
    poe(ent, null);
    for (const x of p.l.split(' ').filter(Boolean)) { const a = x[0], b = x[2]; if (id[a] == null) return null; if (id[b] == null) { const comp = /[*+]/.test(papel[b]); if (!poe(b, a)) return null; if (comp) continue; } if (x[1] !== '.') (x[1] === '=' ? K.abre : K.liga)(id[a], id[b]); }
    if (Object.keys(ret).some(ch => id[ch] == null)) return null;
    const e = p.esc && id[p.esc] != null ? id[p.esc] : id[ent]; return { hub: id[ent], escada: e };
  }
  const P = (id, n, q, tx, p, est) => ({ id, n, tx, q, est: est || {}, des: p, min: p.min || [minimo(p.u.split(' ')), Math.max(6, minimo(p.v.split(' ')))], f: K => monta(K, p) });
  const casa = l => l.map(m => { m.des.casa = 1; return m; }), mais = (t, l) => MP.MODELOS[t].push(...l);

  mais('casa', casa([
    P('casebre', 'Casa de um cômodo', 'p', 'A família inteira numa sala só: come, cozinha e dorme em volta do fogo', { u: '1:6', v: '4 1.4:3:4', g: ['SD'], s: { S: 'casebre', D: 'deposito/despensa/baia' }, l: 'S-D' }, N),
    P('salacamara', 'Sala e câmara', 'pc', 'A casa inglesa de dois cômodos: a sala do fogo, onde se vive, e a câmara, onde se dorme', { u: '1:6', v: '4 3', g: ['SQ'], s: { S: 'lar', Q: 'quarto' }, l: 'S-Q' }),
    P('chamine', 'Chaminé no meio', 'c', 'A porta dá num vestíbulo pequeno, de frente para a chaminé; ela esquenta os dois lados da casa', { u: '1:3:3 2 3', v: '4 1:3:3 4', g: ['SVC', 'SXC', 'QBC'], s: { V: 'corredor', S: 'sala', C: 'cozinha', X: 'despensa', Q: 'quarto', B: 'banheiro' }, l: 'V-S V-C C-X S-Q Q-B', e: 'V' }, { comum: 2, nordico: 2 }),
    P('tresunidades', 'Passagem cruzada', 'c', 'A casa rural medieval: o serviço de um lado da passagem, a sala no meio e a câmara na outra ponta', { u: '3 3', v: '3 c 4 3', g: ['DPSQ', 'KPSR'], s: { P: 'passagem', D: 'despensa/deposito', K: 'cozinha', S: 'sala/lar', Q: 'quarto', R: 'quarto/banheiro' }, l: 'P=S P-K P-D S-Q S-R', e: 'P' }, { comum: 2 }),
    P('longhouse', 'Casa comprida com os bichos', 'p', 'Gente numa ponta, gado na outra, e a mesma porta para os dois', { u: '1:6', v: '3 c 4 3', g: ['BPSQ'], s: { P: 'passagem', B: '*baia|baia', S: 'lar', Q: 'quarto' }, l: 'P=S P-B S-Q', e: 'P' }, N),
    P('salacomprida', 'Salão com câmaras nas pontas', 'pc', 'O salão nórdico: o fogo no meio e uma câmara em cada ponta', { u: '1:6', v: '3 5:5 3', g: ['QLD'], s: { L: 'lar', Q: 'quarto', D: 'deposito/quarto/despensa' }, l: 'L-Q L-D' }, { nordico: 6 }),
    P('machiya', 'Casa estreita e funda', 'cr', 'A casa de Quioto: um corredor de terra da rua ao fundo e os cômodos em fila, com um jardim no meio', { u: '3 3 2:3:5 3', v: 'c 4', g: ['PS', 'PK', 'PJ', 'PQ'], s: { P: 'passagem', S: 'sala', K: 'cozinha', J: 'patio', Q: 'quarto' }, l: 'P=S P-K P-J P-Q', e: 'P', pat: 1 }, O),
    P('enfiada', 'Cômodos em fila', 'pc', 'O lote estreito: a sala na rua e um corredor de lado até o quarto do fundo', { u: '3 3 3', v: '4 c', g: ['SS', 'KC', 'QC'], s: { S: 'sala', C: 'corredor', K: 'cozinha', Q: 'quarto' }, l: 'S=C C-K C-Q' }),
    P('saguao', 'Corredor de lado com saguão', 'c', 'O lote estreito com um poço de luz no meio, para a cozinha e o quarto terem janela', { u: '3 2:3:4 3 3', v: '4 c', g: ['SS', 'JC', 'KC', 'QC'], s: { S: 'sala', C: 'corredor', J: 'patio/patioServico', K: 'cozinha', Q: 'quarto' }, l: 'S=C C-J C-K C-Q', pat: 1 }),
    P('atrio', 'Casa romana com átrio', 'r', 'A entrada, o átrio com os quartos dos lados e, atrás, o jardim', { u: '1:3:4 3 3 3', v: '3 4:4 3', g: ['GVD', 'QAR', 'KAB', 'KJB'], s: { V: 'vestibulo', G: 'deposito/escritorio', D: 'escritorio/deposito', A: 'sala', Q: 'quarto', R: 'quarto', K: 'cozinha', B: 'quarto+banheiro/biblioteca', J: 'patio' }, l: 'V-G V-D V=A A-Q A-R A-K A-B A-J', e: 'V', pat: 1 }, { desertico: 2, elfico: 2, comum: 1 }),
    P('patiolateral', 'Pátio de um lado', 'cr', 'A casa em volta de um pátio no canto, para a sala e a cozinha olharem para o jardim', { u: '4 4', v: '3 3 3', g: ['SSJ', 'QKJ'], s: { S: 'sala', J: 'patio/horto', Q: 'quarto', K: 'cozinha' }, l: 'S-J S-Q S-K', pat: 1 }, OD),
    P('izba', 'Entrada fria no meio', 'p', 'A casa do norte: um vestíbulo gelado separa a sala quente da despensa', { u: '4 3', v: '3 1:3:3 4', g: ['DPL', 'DPQ'], s: { P: 'passagem', D: 'despensa/deposito', L: 'lar', Q: 'quarto' }, l: 'P-D P-L L-Q', e: 'P' }, { nordico: 5 }),
    P('vestibulocentral', 'Corredor largo no meio', 'r', 'A casa georgiana: um vestíbulo da frente ao fundo e os cômodos aos pares, simétricos', { u: '4 4 4', v: '4 1:3:4 4', g: ['SVN', 'KVB', 'QVR'], s: { V: 'vestibulo', S: 'sala', N: 'biblioteca/escritorio/nobre', K: 'cozinha+despensa', B: 'quarto/leitura', Q: 'quarto+banheiro', R: 'quarto' }, l: 'V-S V-N V-K V-B V-Q V-R', e: 'V' }, { comum: 3 }),
    P('wealden', 'Salão com alas nas pontas', 'r', 'A casa do lavrador rico: o salão alto no meio, o serviço numa ponta e a família na outra', { u: '3 3', v: '3 5:5 3', g: ['ESQ', 'KSR'], s: { S: 'nobre/sala', K: 'cozinha', E: 'despensa/escritorio', Q: 'quarto', R: 'biblioteca/quarto' }, l: 'S-K S-E S-Q S-R' }, { comum: 2, elfico: 2 }),
    P('cozinhafora', 'Cozinha do outro lado do pátio', 'cr', 'A cozinha fica separada por causa do fogo; entre ela e a casa, o pátio do poço', { u: '4 3 3', v: '4 3', g: ['SQ', 'JJ', 'KD'], s: { S: 'sala', Q: 'quarto', J: 'patioServico', K: 'cozinha', D: 'deposito/banheiro/baia' }, l: 'S-Q S-J J-K J-D', pat: 1 }, OD),
    P('varanda', 'Varanda na frente', 'pc', 'Quem chega senta na varanda; dentro, tudo abre para a sala', { u: '1:3:3 3 3', v: '3 4 3', g: ['VVV', 'QSR', 'KSB'], s: { V: 'varanda', S: 'sala', Q: 'quarto', R: 'quarto', K: 'cozinha', B: 'banheiro' }, l: 'V-S S-Q S-R S-K S-B' }, { desertico: 2, oriental: 2, elfico: 3 }),
    P('salacercada', 'Sala no meio de tudo', 'c', 'A sala fica no centro, sem janela, e todos os cômodos dão para ela', { u: '1:3:4 4 3', v: '3 4 3', g: ['TVE', 'QSR', 'KSB'], s: { V: 'corredor', T: 'escritorio/oficina', E: 'deposito', S: 'sala', Q: 'quarto', R: 'quarto', K: 'cozinha', B: 'banheiro' }, l: 'V-T V-E V-S S-Q S-R S-K S-B', e: 'V' }, { anao: 2, desertico: 2 }),
    P('artesao', 'Casa do artesão', 'c', 'A oficina na rua, do lado do corredor; a família vive atrás', { u: '4 3 3', v: '4 c 3', g: ['OPD', 'KPS', 'QPR'], s: { P: 'corredor', O: 'oficina/atelie', D: 'deposito', K: 'cozinha', S: 'sala', Q: 'quarto', R: 'quarto/banheiro' }, l: 'P-O P-D P-K P-S P-Q P-R', e: 'P' }, { anao: 2, comum: 2 }),
    P('casarao', 'Frente nobre e corredor de través', 'r', 'As visitas ficam na frente; atrás do corredor, a família e o serviço', { u: '4 c 4', v: '3 3:4 3 3', g: ['NVEE', 'CCCC', 'KQRB'], s: { V: 'vestibulo', N: 'nobre/sala', E: 'escritorio/biblioteca', C: 'corredor', K: 'cozinha+despensa', Q: 'quarto+banheiro', R: 'quarto', B: 'biblioteca/quarto' }, l: 'V-N V-E V-C C-K C-Q C-R C-B', e: 'V' }, { comum: 2 }),
    P('hashti', 'Entrada em cotovelo', 'cr', 'Da rua não se vê nada: a entrada vira antes de chegar ao pátio', { u: '1:3:4 4 4', v: '3 3 3', g: ['GVK', 'JJK', 'JJQ'], s: { V: 'vestibulo', G: 'sala', K: 'cozinha', J: 'patio', Q: 'quarto+banheiro' }, l: 'V-G V-J J-K J-Q', e: 'V', pat: 1 }, D),
    P('duasfamilias', 'Duas famílias na mesma porta', 'p', 'Um corredor no meio, e uma família de cada lado', { u: '4 3', v: '4 c 4', g: ['LPM', 'QPR'], s: { P: 'corredor', L: 'lar', M: 'lar', Q: 'quarto', R: 'quarto' }, l: 'P-L P-M L-Q M-R', e: 'P' }),
    P('murada', 'Quintal murado na frente', 'pc', 'O portão da rua dá no quintal, e a casa fica no fundo dele', { u: '3 4 3', v: '4 3', g: ['JJ', 'SQ', 'KB'], s: { J: 'patioServico', S: 'sala', Q: 'quarto', K: 'cozinha', B: 'despensa' }, l: 'J-S S-Q S-K K-B', pat: 1 }, { desertico: 5 }),
    P('cozinhagrande', 'Cozinha grande no fundo', 'c', 'Duas salas na frente e, atrás, a cozinha comprida onde a casa toda se encontra', { u: '4 3 3', v: '3 1:3:3 3', g: ['SVN', 'LLL', 'QDB'], s: { V: 'corredor', S: 'sala', N: 'escritorio/quarto', L: 'lar', Q: 'quarto', D: 'despensa', B: 'quarto/banheiro' }, l: 'V-S V-N V-L L-Q L-D L-B', e: 'V' }, { comum: 2, nordico: 2 }),
  ]));

  mais('loja', [
    P('taberna', 'Uma porta e um quarto atrás', 'p', 'A taberna de Pompeia: o balcão na rua e um quartinho nos fundos', { u: '5:4 3', v: '1:6', g: ['L', 'Q'], s: { L: 'loja', Q: 'quarto/deposito' }, l: 'L-Q' }),
    P('estreita', 'Loja com corredor de terra', 'cr', 'A loja na rua, um corredor de terra ao lado e, no fundo, o jardim e o depósito à prova de fogo', { u: '4 3 2:3:5 3', v: '4 c', g: ['LP', 'EP', 'JP', 'AP'], s: { P: 'passagem', L: 'loja', E: 'escritorio/quarto', J: 'patio', A: 'armazem/deposito' }, l: 'P=L P-E P-J P-A', e: 'P', pat: 1 }, O),
    P('duaslojas', 'Duas lojas ligadas', 'c', 'Uma vende, a outra mostra; cada uma com o depósito dela', { u: '4 3', v: '4 4', g: ['LM', 'DO'], s: { L: 'loja', M: 'loja/atelie', D: 'deposito', O: 'oficina/escritorio' }, l: 'L=M L-D M-O', e: 'L' }),
    P('sobreloja', 'Lojinhas e casa atrás', 'cr', 'O lote medieval: duas lojinhas na rua, com um corredor entre elas que leva à casa do dono', { u: '3 4 3', v: '4 c 4', g: ['LPM', 'SSS', 'KQD'], s: { P: 'corredor', L: 'loja', M: 'loja/oficina', S: 'sala', K: 'cozinha', Q: 'quarto', D: 'deposito' }, l: 'P-L P-M P-S S-K S-Q S-D', e: 'P' }, { comum: 3 }),
    P('padaria', 'Padaria', 'pc', 'O balcão na frente e, atrás, o forno e a masseira, com a farinha ao lado', { u: '3 4', v: '4 3', g: ['LQ', 'FE'], s: { L: 'loja', Q: 'quarto/deposito', F: 'padaria', E: 'despensa' }, l: 'L-Q L-F F-E' }),
    P('balcaocomprido', 'Loja comprida e salas de lado', 'cr', 'O balcão vai até o fundo; de um lado, a prova, o ateliê e o escritório', { u: '3 3 3', v: '4 3', g: ['LP', 'LO', 'LE'], s: { L: 'loja', P: 'camarim/deposito', O: 'atelie/oficina', E: 'escritorio+cofre' }, l: 'L-P L-O L-E' }),
    P('galeria', 'Galeria de lojas', 'r', 'Um corredor coberto no meio e as lojas dos dois lados, como nos mercados romanos', { u: '1:9', v: '4 2:3:4 4', g: ['XPY'], s: { P: 'galeria', X: '*loja,loja,atelie|loja', Y: '*loja,escritorio+cofre|loja,oficina' }, l: 'P-X P-Y', e: 'P', cor: 'galeria' }, { desertico: 4, comum: 2 }),
    P('calcada', 'Varanda na rua e poço de luz', 'c', 'A frente é uma varanda coberta; atrás da loja, um poço de luz e a casa', { u: '1:3:3 4 2:3:4 3', v: '4 c 3', g: ['VVV', 'LLL', 'JCK', 'QCD'], s: { V: 'varanda', L: 'loja', C: 'corredor', J: 'patio', K: 'cozinha', Q: 'quarto', D: 'deposito' }, l: 'V-L L-C C-J C-K C-Q C-D', pat: 1 }, O),
    P('patioatelie', 'Loja, pátio e ateliê', 'cr', 'O freguês vê o ateliê do outro lado do pátio', { u: '4 3 3', v: '3 4', g: ['LL', 'OJ', 'DJ'], s: { L: 'loja', O: 'atelie/oficina', J: 'patio/patioServico', D: 'deposito' }, l: 'L-J J-O J-D', pat: 1 }, OD),
    P('emporio', 'Empório', 'pc', 'De tudo um pouco: o salão de venda no meio e os estoques dos lados', { u: '3 3', v: '3 5:4 3', g: ['DLE', 'ALQ'], s: { L: 'loja', D: 'deposito', A: 'armazem/deposito', E: 'escritorio', Q: 'quarto/deposito' }, l: 'L-D L-A L-E L-Q' }, { nordico: 2 }),
    P('cambio', 'Casa de câmbio', 'r', 'Ninguém passa do balcão; o cofre só abre para o escritório', { u: '3 3 3', v: '4 3', g: ['AG', 'AE', 'RE'], s: { A: 'atendimento', G: 'guarda', E: 'escritorio+cofre', R: 'reuniao' }, l: 'A-G A-E A-R' }, { comum: 2, anao: 3 }),
  ]);

  mais('ferraria', [
    P('alpendre', 'Forja com alpendre', 'p', 'O alpendre abriga quem espera e o serviço grande; a forja fica escura, para ver a cor do ferro', { u: '1:3:3 5', v: '4 3', g: ['VV', 'FD'], s: { V: 'varanda', F: 'forja', D: 'deposito/carvoaria' }, l: 'V=F F-D' }),
    P('ferrador', 'Forja e ferrador', 'pc', 'De um lado o fogo, do outro o lugar de ferrar os cavalos', { u: '4 3', v: '3:4 5', g: ['BF', 'CF'], s: { F: 'forja', B: 'ferrador', C: 'carvoaria/deposito' }, l: 'F=B F-C', e: 'F' }, { comum: 2 }),
    P('patioforja', 'Loja, forja e pátio do carvão', 'c', 'O carvão e a lenha ficam no pátio, longe da faísca', { u: '4 3 3', v: '4 3 3', g: ['FFL', 'JJJ', 'CDQ'], s: { F: 'forja', L: 'loja', J: 'patioServico', C: 'carvoaria', D: 'deposito', Q: 'quarto' }, l: 'F-L F-J J-C J-D J-Q', e: 'F', pat: 1 }, OD),
    P('duasforjas', 'Duas forjas', 'cr', 'Dois fogos lado a lado, para o mestre e para o aprendiz', { u: '4 3', v: '4 4', g: ['FG', 'AE'], s: { F: 'forja', G: 'forja', A: 'arsenal/deposito', E: 'escritorio/oficina' }, l: 'F=G F-A G-E', e: 'F' }, { anao: 4 }),
    P('armeiro', 'Armeiro', 'r', 'A loja na frente; o corredor separa o freguês do fogo, do arsenal e da oficina', { u: '3 c 4', v: '4 3 3', g: ['LLL', 'CCC', 'FAE'], s: { L: 'loja', C: 'corredor', F: 'forja', A: 'arsenal', E: 'oficina/escritorio' }, l: 'L-C C-F C-A C-E' }, { comum: 2, anao: 2 }),
    P('carros', 'Passagem para as carroças', 'c', 'A carroça entra por uma ponta e sai pela outra; a forja abre para ela', { u: '3 3 3', v: '5 1:3:3 3', g: ['FPL', 'FPD', 'FPQ'], s: { P: 'passagem', F: 'forja', L: 'loja/escritorio', D: 'carvoaria/deposito', Q: 'quarto/deposito' }, l: 'P=F P-L P-D P-Q', e: 'P' }),
    P('casadoferreiro', 'Forja e casa do ferreiro', 'c', 'A casa encosta na forja e aproveita o calor dela', { u: '4 3', v: '5 3 3', g: ['FSQ', 'DKB'], s: { F: 'forja', D: 'carvoaria/deposito', S: 'sala', K: 'cozinha', Q: 'quarto', B: 'banheiro' }, l: 'F-S F-D S-K S-Q Q-B', e: 'F' }),
    P('fundicao', 'Fundição', 'r', 'Um salão alto com o fogo no meio e as oficinas em volta', { u: '3 3 3', v: '3 6:5 3', g: ['OFA', 'CFA', 'DFE'], s: { F: 'forja', O: 'oficina', C: 'carvoaria', D: 'deposito', A: 'arsenal', E: 'escritorio+cofre' }, l: 'F-O F-C F-D F-A F-E' }, { anao: 6 }),
  ]);

  mais('apotecario', [
    P('ervateiro', 'Casa do ervateiro', 'p', 'O balcão e o sótão das ervas no mesmo andar: tudo cheira a remédio', { u: '3 3', v: '4 3', g: ['BH', 'BQ'], s: { B: 'botica', H: 'secagem', Q: 'quarto' }, l: 'B-H B-Q' }, RU()),
    P('hortolado', 'Horto do lado', 'c', 'As ervas crescem do lado do balcão, à vista de quem compra', { u: '4 3', v: '3 3 3', g: ['BBH', 'LQH'], s: { B: 'botica', H: 'horto', L: 'laboratorio', Q: 'quarto/secagem' }, l: 'B-H B-L B-Q', pat: 1 }, OD),
    P('consulta', 'Botica com sala de consulta', 'c', 'A botica vai até o fundo; de um lado quem está doente, do outro o preparo', { u: '3 3 3', v: '3 4 3', g: ['EBS', 'EBL', 'QBD'], s: { B: 'botica', E: 'enfermaria', S: 'secagem', L: 'laboratorio', Q: 'quarto/escritorio', D: 'deposito' }, l: 'B-E B-S B-L B-Q B-D' }, { comum: 2 }),
    P('destilaria', 'Grande laboratório', 'r', 'O laboratório ocupa o fundo inteiro, com o estoque preso a ele', { u: '3 4 3', v: 'c 4 4', g: ['BBB', 'PLL', 'POH'], s: { B: 'botica', P: 'corredor', L: 'laboratorio', O: 'biblioteca/escritorio', H: 'deposito' }, l: 'B-P P-L P-O L-H' }, { elfico: 2, comum: 1 }),
    P('jardimfundos', 'Jardim nos fundos', 'cr', 'Um corredor entre o laboratório e o quarto leva ao jardim das ervas', { u: '4 3 3', v: '3 c 3', g: ['BBB', 'LPQ', 'HHH'], s: { B: 'botica', P: 'corredor', L: 'laboratorio', Q: 'quarto/escritorio', H: 'horto' }, l: 'B-P P-L P-Q P-H', pat: 1 }, { elfico: 3, oriental: 2 }),
    P('estreita', 'Botica estreita e funda', 'c', 'Um corredor de terra do balcão ao laboratório, com as ervas secando no meio', { u: '4 3 3 3', v: '4 c', g: ['BP', 'SP', 'HP', 'LP'], s: { P: 'passagem', B: 'botica', S: 'secagem', H: 'horto', L: 'laboratorio' }, l: 'P=B P-S P-H P-L', e: 'P', pat: 1 }, O),
    P('duasportas', 'Espera e balcão', 'cr', 'Quem está doente espera de um lado; quem só compra vai direto ao balcão', { u: '4 4', v: '4 4', g: ['AB', 'EL'], s: { A: 'atendimento', B: 'botica', E: 'enfermaria', L: 'laboratorio+deposito' }, l: 'A=B A-E B-L', e: 'A' }),
  ]);

  mais('armazem', [
    P('nave', 'Nave com vãos dos lados', 'c', 'O celeiro de três naves: a carga alta no meio, a pequena nos vãos', { u: '1:6', v: '3 5:4 3', g: ['XAY'], s: { A: 'armazem', X: '*deposito,despensa|deposito', Y: '*escritorio,deposito|deposito' }, l: 'A-X A-Y' }, { comum: 2 }),
    P('eira', 'Celeiro com eira', 'pc', 'As portas ficam frente a frente para o vento levar a palha; o grão de um lado, o feno do outro', { u: '1:6', v: '4 2:3:5 4', g: ['FEG'], s: { E: 'eira', F: 'palheiro', G: 'armazem/palheiro' }, l: 'E=F E=G', e: 'E' }, { nordico: 2, comum: 2 }),
    P('celas', 'Corredor de celas', 'cr', 'O armazém romano sem pátio: um corredor largo e as celas trancadas dos dois lados', { u: '1:9', v: '4 2:3:4 4', g: ['XPY'], s: { P: 'passagem', X: '*guarda,deposito|deposito', Y: '*escritorio+cofre,deposito|deposito' }, l: 'P-X P-Y', e: 'P', cor: 'passagem' }, { comum: 2, anao: 3 }),
    P('doca', 'Doca na frente', 'c', 'A carroça para na doca, do comprimento do prédio, e descarrega em qualquer porta', { u: '1:3:4 4', v: '5:6 3', g: ['DD', 'XE'], s: { D: 'passagem', X: '*armazem,deposito|deposito', E: 'escritorio' }, l: 'D-X D-E', cor: 'passagem' }),
    P('doiscorpos', 'Dois galpões e um pátio', 'c', 'Um galpão na rua, outro no fundo, e o pátio de manobra entre eles', { u: '4 3 4', v: '5 3', g: ['AA', 'JJ', 'BC'], s: { A: 'armazem', J: 'patioServico', B: 'armazem', C: 'escritorio/deposito' }, l: 'A-J J-B J-C', pat: 1 }, OD),
    P('quatrocantos', 'Salão com cantos trancados', 'r', 'Um salão de colunas e, nos cantos, a guarda, o escritório e o cofre', { u: '3 3 3', v: '3 5:4 3', g: ['GAE', 'AAA', 'CAD'].map((x, i) => (i === 1 ? 'HAI' : x)), s: { A: 'armazem', G: 'guarda', E: 'escritorio', C: 'cofre', D: 'deposito', H: 'deposito', I: 'deposito' }, l: 'A-G A-E A-C A-D A-H A-I' }, { comum: 1, anao: 2 }),
    P('guarita', 'Galpão com guarita', 'pc', 'O vigia dorme do lado da porta', { u: '3 4', v: '5 3', g: ['AG', 'AD'], s: { A: 'armazem', G: 'guarda', D: 'deposito/escritorio' }, l: 'A-G A-D' }),
    P('vinhos', 'Casa de vinhos', 'r', 'Prova-se na frente; os tonéis envelhecem no fundo fresco', { u: '4 3 4', v: '4 3', g: ['LE', 'CC', 'TT'], s: { L: 'loja', E: 'escritorio', C: 'corredor', T: '*adega,adega|adega,deposito' }, l: 'L-E L-C C-T' }, { elfico: 3, comum: 1 }),
  ]);

  mais('estabulo', [
    P('cocheira', 'Cocheira', 'cr', 'A carruagem fica na frente, junto da selaria; os cavalos, atrás do corredor', { u: '4 c 4', v: '5 3', g: ['CS', 'PP', 'XX'], s: { C: 'cocheira', S: 'selaria', P: 'passagem', X: '*baia,baia|baia' }, l: 'C-S C=P P-X' }, { comum: 2 }),
    P('duasalas', 'Dois corredores de baias', 'cr', 'O estábulo de quartel: quatro fileiras de baias e dois corredores', { u: '1:3:3 6:5', v: '3 c 3 3 c 3', g: ['FFFFFF', 'XPYZQW'], s: { F: 'passagem', P: 'passagem', Q: 'passagem', X: '*selaria,baia|baia', Y: '*baia|baia', Z: '*baia|baia', W: '*palheiro,baia|baia' }, l: 'F=P F=Q P-X P-Y Q-Z Q-W' }, { comum: 2 }),
    P('cavalarico', 'Com a casa do cavalariço', 'c', 'Quem cuida dos cavalos mora do outro lado do corredor', { u: '3 3 3', v: '4 c 3', g: ['XPS', 'XPH', 'XPQ'], s: { P: 'passagem', X: '*baia|baia', S: 'selaria', H: 'palheiro', Q: 'quarto' }, l: 'P-X P-S P-H P-Q', e: 'P' }, { comum: 2, nordico: 2 }),
    P('curral', 'Curral na frente', 'p', 'Os bichos ficam soltos no curral e só entram para dormir', { u: '4 3', v: '1:6', g: ['J', 'X'], s: { J: 'patioServico', X: '*baia,palheiro|baia' }, l: 'J-X', pat: 1 }, { desertico: 3, nordico: 2 }),
    P('picadeiro', 'Picadeiro', 'r', 'O treino no meio, sob o telhado, e as baias em volta', { u: '6:5 3', v: '3 6:5 3', g: ['XJY', 'SJH'], s: { J: 'picadeiro', X: '*baia|baia', Y: '*baia|baia', S: 'selaria', H: 'palheiro' }, l: 'J-X J-Y J-S J-H', e: 'J' }),
    P('celeiro', 'Estábulo e palheiro', 'pc', 'O feno cai do palheiro direto no corredor das baias', { u: '4 3', v: '3 c 4', g: ['HPX', 'SPX'], s: { P: 'passagem', H: 'palheiro', S: 'selaria/deposito', X: '*baia|baia' }, l: 'P=H P-S P-X', e: 'P' }, N),
  ]);
  function RU() { return { nordico: 2, anao: 2 }; }

  /* ================= os prédios de quartos e de apartamentos =================
     O corredor é o mesmo em todos os andares, então a escada cai sempre nele. fundo: até onde vai uma fila de moradias; mais
     fundo que isso, corredores de través entram no meio. */
  function um(K, vw, b, L, de, q, tipo) {      // uma moradia: o retângulo de b a b+L, com a porta para o corredor
    const A = vw.A, poe = (a, bb, da, db, p) => K.poe(vw, a, b + bb, da, db, p), v = K.r() < 0.5, mir = (x, w) => (v ? L - x - w : x);
    if (tipo === 'q') {
      if (q === 'r' && A >= 7 && L >= 4) { const f = Math.round(A * 0.45), s = poe(0, 0, f, L, 'sala'); K.liga(de, s); K.comodo({ A: A - f, B: L, r: (a, bb, da, db) => vw.r(a + f, bb + b, da, db) }, 0, 0, A - f, L, L >= 6 ? 'quarto+banheiro' : 'quarto', s); return; }
      if (A >= 7 && q !== 'p') { const c = poe(0, 0, A - 3, L, 'quarto'), w = poe(A - 3, 0, 3, L, 'banheiro'); K.liga(de, c); K.liga(c, w); return; }
      K.liga(de, poe(0, 0, A, L, 'quarto')); return;
    }
    const op = [];
    if (A >= 6 && L >= 6) op.push(() => { const f = Math.ceil(A / 2), c = clampa(Math.round(L * 0.4), 3, L - 3), s = poe(0, mir(0, L - c), f, L - c, 'sala'), k = poe(0, mir(L - c, c), f, c, 'cozinha'), qq = poe(f, mir(0, L - c), A - f, L - c, 'quarto'), w = poe(f, mir(L - c, c), A - f, c, 'banheiro'); K.liga(de, s); K.liga(s, k); K.liga(s, qq); K.liga(qq, w); });
    if (A >= 7 && L >= 9) op.push(() => { const f = clampa(Math.round(A * 0.42), 3, 5), s = poe(0, 0, f, L, 'sala'); K.liga(de, s); K.fila({ A: A - f, B: L, r: (a, bb, da, db) => vw.r(a + f, bb + b, da, db) }, 0, A - f, 0, L, v ? ['quarto', 'cozinha', 'banheiro'] : ['cozinha', 'quarto', '>banheiro'], ['quarto'], s, { alvo: 3.6 }); });
    if (A >= 9 && L >= 6) op.push(() => { const c = poe(0, mir(0, 2), A, 2, 'corredor'); K.liga(de, c); const x = mir(2, L - 2), v2 = { A: L - 2, B: A, r: (a, bb, da, db) => vw.r(bb, b + (v ? x + L - 2 - a - da : x + a), db, da) }; K.fila(v2, 0, L - 2, 0, A, ['sala', 'cozinha', 'quarto'], ['banheiro', 'quarto'], c, { alvo: 3.3 }); });
    if (A >= 6 && L < 6) op.push(() => { const f = clampa(Math.round(A * 0.45), 3, A - 3), s = poe(0, 0, f, L, 'sala'); K.liga(de, s); K.comodo({ A: A - f, B: L, r: (a, bb, da, db) => vw.r(a + f, bb + b, da, db) }, 0, 0, A - f, L, A - f >= 6 ? 'quarto+banheiro' : 'quarto', s); });
    if (A < 6 && L >= 6 && A >= 5) op.push(() => { const c = clampa(Math.round(L * 0.45), 3, L - 3), s = poe(0, mir(0, L - c), A, L - c, 'sala'), w = poe(0, mir(L - c, c), 2, c, 'banheiro'), qq = poe(2, mir(L - c, c), A - 2, c, 'quarto'); K.liga(de, s); K.liga(s, w); K.liga(s, qq); });
    if (A < 6 && L >= 6 && A < 5) op.push(() => { const c = Math.floor(L / 2), s = poe(0, mir(0, L - c), A, L - c, 'sala'), qq = poe(0, mir(L - c, c), A, c, 'quarto'); K.liga(de, s); K.liga(s, qq); });
    if (!op.length) { K.liga(de, poe(0, 0, A, L, q === 'p' ? 'casebre' : 'quarto')); return; }
    op[Math.floor(K.r() * op.length) % op.length]();
  }
  function linha(K, vw, de, o) {
    const B = vw.B; if (vw.A < 1 || B < 1) return; if (vw.A < 3 || B < 3) { K.poe(vw, 0, 0, vw.A, B, '?'); return; }
    const a = o.t === 'a', alvo = o.alvo || (a ? (vw.A >= 7 ? { p: 4.5, c: 7.5, r: 10 } : { p: 6, c: 7, r: 8 })[o.q] : { p: 3.4, c: 4.2, r: 5.2 }[o.q]), min = a && vw.A < 6 ? 6 : 3, k = clampa(Math.round(B / alvo), 1, Math.max(1, Math.floor(B / min)));
    for (let j = 0, b = 0; j < k; j++) { const e = j === k - 1 ? B : clampa(Math.round(B * (j + 1) / k + (K.r() - 0.5) * 1.4), b + min, B - min * (k - j - 1)); if (o.fim && j === k - 1 && k > 2) K.liga(de, K.poe(vw, 0, b, vw.A, e - b, o.fim)); else um(K, vw, b, e - b, de, o.q, o.t); b = e; }
  }
  function bloco(K, vw, de, o) {
    const lim = o.t === 'a' ? 10 : 8; if (vw.A <= lim || vw.B < 8) return linha(K, vw, de, o);
    const k = Math.max(1, Math.round(vw.B / (o.t === 'a' ? 18 : 13)));
    for (let m = 0; m < k; m++) { const b0 = Math.round(vw.B * m / k), b1 = Math.round(vw.B * (m + 1) / k), c0 = b0 + Math.floor((b1 - b0) / 2) - 1, c = K.poe(vw, 0, c0, vw.A, 2, 'corredor'); K.abre(de, c);
      linha(K, { A: c0 - b0, B: vw.A, r: (a, b, da, db) => vw.r(b, c0 - a - da, db, da) }, c, o); linha(K, { A: b1 - c0 - 2, B: vw.A, r: (a, b, da, db) => vw.r(b, c0 + 2 + a, db, da) }, c, o); }
  }
  const lados = (K, u0, u1, v0, w, c, o, b2) => { bloco(K, K.vista(u0, u1, 0, v0, 'v+'), c, o); bloco(K, K.vista(u0, u1, v0 + w, K.V, 'v-'), c, b2 || o); };
  const meio = (K, w) => clampa(K.d - (w > 2 ? 1 : 0), 3, K.V - 3 - w), quem = K => K.q || 'c', ok = (K, v0, w) => K.d >= v0 && K.d < v0 + w;
  const F = {
    corredor: (K, o) => { const v0 = meio(K, 2); if (!ok(K, v0, 2)) return null; const c = K.sala(0, v0, K.U, 2, 'corredor'); lados(K, 0, K.U, v0, 2, c, o); return { hub: c, escada: c }; },
    // a portaria na frente e o corredor de um lado só: todos os quartos olham para o mesmo lado
    lateral: (K, o) => { const g = clampa(Math.round(K.U * 0.25), 3, 5), h = K.sala(0, 0, g, K.V, o.frente || 'atendimento'), c = K.sala(g, 0, K.U - g, 2, 'corredor'); K.abre(h, c); bloco(K, K.vista(g, K.U, 2, K.V, 'v-'), c, o); return { hub: h, escada: c }; },
    // o corredor em T
    te: (K, o) => { const v0 = meio(K, 2), x = clampa(Math.round(K.U * (0.45 + K.r() * 0.15)), 4, K.U - 6); if (!ok(K, v0, 2)) return null; const c = K.sala(0, v0, x, 2, 'corredor'), t = K.sala(x, 0, 2, K.V, 'corredor'); K.abre(c, t); lados(K, 0, x, v0, 2, c, o); bloco(K, K.vista(x + 2, K.U, 0, K.V, 'u-'), t, o); return { hub: c, escada: t }; },
    // dois corredores e uma ilha no meio, com as moradias de costas umas para as outras
    anel: (K, o) => { const g = 3, U = K.U - g, V = K.V, e = clampa(Math.round((V - 4) * 0.28), 3, 9), m = V - 2 * e - 4; if (m < 6 || U < 6) return null; const h = K.sala(0, 0, g, V, o.frente || 'atendimento'), a = K.sala(g, e, U, 2, 'corredor'), b = K.sala(g, V - e - 2, U, 2, 'corredor'), md = e + 2 + Math.floor(m / 2); K.abre(h, a); K.abre(h, b);
      linha(K, K.vista(g, K.U, 0, e, 'v+'), a, o); linha(K, K.vista(g, K.U, e + 2, md, 'v-'), a, o); linha(K, K.vista(g, K.U, md, V - e - 2, 'v+'), b, o); linha(K, K.vista(g, K.U, V - e, V, 'v-'), b, o); return { hub: h, escada: a }; },
    // a frente com cômodos de todos, e o corredor atrás
    comum: (K, o) => { const w = 2, v0 = meio(K, w), g = clampa(Math.round(K.U * 0.36), 4, 8); if (!ok(K, v0, w) || K.U - g < 4) return null; const c = K.sala(0, v0, K.U, w, 'corredor'), a = K.sala(0, 0, g, v0, o.a), b = K.sala(0, v0 + w, g, K.V - v0 - w, o.b); (o.solta ? K.abre : K.liga)(c, a); K.liga(c, b); lados(K, g, K.U, v0, w, c, o); return { hub: c, escada: c }; },
    // um beco comprido e aberto, com uma porta de cada família
    beco: (K, o) => { const w = clampa(Math.round(K.V * 0.24), 3, 5), v0 = clampa(K.d - Math.floor(w / 2), 3, K.V - 3 - w); if (!ok(K, v0, w)) return null; const c = K.sala(0, v0, K.U, w, 'patioServico'); lados(K, 0, K.U, v0, w, c, o); return { hub: c, escada: c }; },
    dormitorio: K => { const g = clampa(Math.round(K.U * 0.3), 3, 6), h = K.sala(0, 0, g, K.V, 'atendimento'), c = K.sala(g, 0, 2, K.V, 'corredor'); K.liga(h, c); K.ala(K.vista(g + 2, K.U, 0, K.V, 'u-'), ['dormitorio', 'dormitorio', '>banheiro'], ['dormitorio', 'quarto'], c, { alvo: 7 }); return { hub: h, escada: c }; },
    celas: (K, o) => { const v0 = meio(K, 2), z = clampa(Math.round(K.U * 0.25), 3, 6); if (!ok(K, v0, 2) || K.U - z < 6) return null; const c = K.sala(0, v0, K.U - z, 2, 'corredor'), x = K.sala(K.U - z, 0, z, K.V, 'capela'); K.liga(c, x); lados(K, 0, K.U - z, v0, 2, c, o); return { hub: c, escada: c }; },
  };
  const R = (id, n, q, tx, min, f, est) => ({ id, n, q, tx, min, f, est: est || {}, rep: 1 }), A = (q, mais) => Object.assign({ t: 'a', q }, mais), Q = (q, mais) => Object.assign({ t: 'q', q }, mais);
  MP.MODELOS.apartamentos = [
    R('corredor', 'Corredor no meio', 'pcr', 'Um corredor da porta ao fundo e apartamentos dos dois lados', [6, 8], K => F.corredor(K, A(quem(K)))),
    R('lateral', 'Corredor de um lado só', 'cr', 'Todos os apartamentos olham para o mesmo lado, com luz e vento', [9, 8], K => F.lateral(K, A(quem(K)))),
    R('te', 'Corredor em T', 'pcr', 'O corredor bate no de trás e se divide', [13, 12], K => F.te(K, A(quem(K)))),
    R('quatro', 'Quatro por andar', 'pc', 'O cortiço de Nova York: a escada no meio e quatro apartamentos, dois na rua e dois no fundo', [12, 14], K => (K.V > 26 ? null : F.corredor(K, A(quem(K), { alvo: K.U / 2 }))), { comum: 2 }),
    R('insula', 'Lojas embaixo, gente em cima', 'cr', 'A ínsula romana: as lojas na rua, de cada lado da entrada, e os apartamentos atrás e em cima', [12, 12], K => F.comum(K, A(quem(K), { a: 'loja', b: 'loja' })), { comum: 2, desertico: 2 }),
    R('anel', 'Dois corredores', 'cr', 'Dois corredores, com uma ilha de apartamentos no meio', [11, 17], K => F.anel(K, A(quem(K)))),
    R('beco', 'Beco no meio', 'p', 'Um beco aberto com uma porta por família, de um lado e do outro', [9, 11], K => F.beco(K, A('p')), { oriental: 3, desertico: 2 }),
    { id: 'patio', n: 'Em volta do pátio', q: 'cr', tx: 'Os apartamentos em volta de um pátio; em cima, a porta deles dá na varanda', min: [14, 14], est: OD, f: K => patio(K, { hub: 'atendimento', lista: ['sala+quarto', 'sala+quarto', 'cozinha', 'banheiro'], mais: ['sala+quarto'] }) },
  ];
  MP.MODELOS.quartos = [
    R('corredor', 'Corredor no meio', 'pcr', 'Quartos dos dois lados do corredor', [6, 8], K => F.corredor(K, Q(quem(K), { fim: quem(K) === 'r' ? null : 'banheiro' }))),
    R('lateral', 'Portaria e corredor de lado', 'cr', 'A portaria na rua, e todos os quartos olhando para o mesmo lado', [9, 8], K => F.lateral(K, Q(quem(K), { fim: 'banheiro' }))),
    R('te', 'Corredor em T', 'pcr', 'O corredor bate no de trás e se divide', [11, 11], K => F.te(K, Q(quem(K), { fim: quem(K) === 'r' ? null : 'banheiro' }))),
    R('pensao', 'Pensão', 'c', 'Come-se na frente, todo mundo junto; os quartos ficam no corredor de trás', [10, 10], K => F.comum(K, Q('c', { a: 'refeitorio', b: 'cozinha', fim: 'banheiro' })), { comum: 2 }),
    R('hotel', 'Hospedaria fina', 'r', 'Uma sala de estar na entrada e quartos com saleta', [12, 12], K => F.comum(K, Q('r', { a: 'sala', b: 'atendimento' }))),
    R('dormitorio', 'Dormitórios de aluguel', 'p', 'Aluga-se a cama, não o quarto', [9, 8], K => F.dormitorio(K), { nordico: 2 }),
    R('anel', 'Dois corredores', 'cr', 'Dois corredores, com uma ilha de quartos no meio', [11, 16], K => F.anel(K, Q(quem(K), { fim: 'banheiro' }))),
    R('celas', 'Celas e capela', 'pc', 'Quartinhos iguais e, no fim do corredor, a capela', [10, 9], K => F.celas(K, Q('p')), { anao: 2, comum: 1 }),
    { id: 'patio', n: 'Hospedaria com pátio', q: 'cr', tx: 'Os quartos em volta do pátio; em cima, eles dão na varanda', min: [13, 13], est: OD, f: K => patio(K, { hub: 'atendimento', lista: ['cozinha+despensa', 'banheiro'], mais: ['quarto', 'quarto+banheiro'] }) },
  ];

  Object.assign(MP._k, { P, F, monta });

  /* ================= o contorno =================
     O código guarda a letra e as medidas do vão, em quadrados de fora: 'L2.3' (o vão no fundo, à esquerda de quem entra:
     2 de fundo por 3 de largura), com 'm' no fim quando é espelhado. L e F: um canto só (no fundo, na frente) · T e P: os dois
     cantos (do fundo, da frente) · U: o vão no meio do fundo · Z: um na frente e outro no fundo, em cantos opostos. */
  const NOMES_C = { L: 'em L', F: 'com puxado de lado', T: 'em T', P: 'com a frente avançada', U: 'em U', Z: 'em Z' };
  const Contorno = {
    NOMES: NOMES_C, vale: c => typeof c === 'string' && /^[LFTPUZ]\d{1,2}\.\d{1,2}m?$/.test(c), nome: c => (Contorno.vale(c) ? NOMES_C[c[0]] : 'reto'),
    // sorteia um contorno que cabe (medidas de fora; du: o fundo, dv: a frente)
    sorteia(r, du, dv, so) { const op = []; for (const k of so || 'LFTPUZ') for (let a = 1; a <= du - 2; a++) for (let b = 1; b <= dv - 2; b++) { const c = k + a + '.' + b; if (a * b * (/[LF]/.test(k) ? 1 : k === 'U' ? 1 : 2) > du * dv * 0.36 || (a < 2 && b < 2 && du * dv > 24)) continue; if (Contorno.partes(c, du * 2, dv * 2, dv - 1).length) op.push([k, c]); } const ks = [...new Set(op.map(x => x[0]))]; if (!ks.length) return ''; const k = ks[Math.floor(r() * ks.length) % ks.length], l = op.filter(x => x[0] === k); return l[Math.floor(r() * l.length) % l.length][1] + (r() < 0.5 ? 'm' : ''); },
    // os retângulos do vão (u, v, du, dv), nas medidas de dentro
    vaos(c, U, V) { const k = c[0], [a, b] = c.slice(1).replace('m', '').split('.').map(x => Number(x) * 2), m = c.endsWith('m'), es = (u, l) => [u, l ? 0 : V - b, a, b], f = U - a; let o = k === 'L' ? [es(f, 1)] : k === 'F' ? [es(0, 1)] : k === 'T' ? [es(f, 1), es(f, 0)] : k === 'P' ? [es(0, 1), es(0, 0)] : k === 'Z' ? [es(0, 1), es(f, 0)] : [[f, Math.floor((V - b) / 4) * 2, a, b]]; if (m) o = o.map(([u, v, du, dv]) => [u, V - v - dv, du, dv]); return o; },
    // de quantos jeitos dá para separar o corpo (com a porta) e os braços
    partes(c, U, V, d) {
      const k = c[0], [a, b] = c.slice(1).replace('m', '').split('.').map(x => Number(x) * 2), m = c.endsWith('m'), D = m ? V - 1 - d : d, z = U - a, out = [];
      const p = (corpo, ...br) => { if (corpo[2] < 6 || corpo[3] < 6 || corpo[0] !== 0 || D < corpo[1] + (corpo[1] ? 1 : 0) || D >= corpo[1] + corpo[3] - (corpo[1] + corpo[3] < V ? 1 : 0) || br.some(x => x[2] < 4 || x[3] < 4) || a < 2 || b < 2) return; const e = x => (m ? [x[0], V - x[1] - x[3], x[2], x[3]] : x); out.push({ corpo: e(corpo), bracos: br.map(e) }); };
      if (k === 'L') { p([0, 0, z, V], [z, b, a, V - b]); p([0, b, U, V - b], [0, 0, z, b]); }
      if (k === 'F') p([0, b, U, V - b], [a, 0, z, b]);
      if (k === 'T') { p([0, 0, z, V], [z, b, a, V - 2 * b]); p([0, b, U, V - 2 * b], [0, 0, z, b], [0, V - b, z, b]); }
      if (k === 'P') p([0, b, U, V - 2 * b], [a, 0, z, b], [a, V - b, z, b]);
      if (k === 'U') { const e = Math.floor((V - b) / 4) * 2; p([0, 0, z, V], [z, 0, a, e], [z, e + b, a, V - e - b]); }
      if (k === 'Z') p([0, b, U, V - 2 * b], [a, 0, z, b], [0, V - b, z, b]);
      return out;
    },
  };
  MP.Contorno = Contorno;
  // o que há nos braços, por prédio
  const BRACO = { casa: ['quarto', 'deposito', 'oficina', 'quarto', 'escritorio'], loja: ['deposito', 'oficina', 'escritorio'], ferraria: ['deposito', 'carvoaria', 'oficina'], apotecario: ['secagem', 'deposito', 'laboratorio'], armazem: ['deposito', 'deposito', 'escritorio'], estabulo: ['baia', 'baia', 'selaria', 'palheiro'], quartos: ['quarto', 'quarto', 'banheiro'], apartamentos: ['sala+quarto', 'sala+quarto'],
    taverna: ['reservado', 'deposito', 'adega'], tavernaInn: ['quarto', 'quarto', 'banheiro'], hospedaria: ['quarto', 'quarto', 'banheiro'], senhor: ['quarto+banheiro', 'biblioteca', 'galeria', 'quarto'], biblioteca: ['leitura', 'biblioteca', 'escritorio'], guilda: ['oficina', 'reuniao', 'deposito'], enfermaria: ['enfermaria', 'quarto', 'botica'], banhos: ['vestiario', 'banhos', 'deposito'], bordel: ['alcova', 'alcova', 'banheiro'], quartel: ['dormitorio', 'arsenal', 'dormitorio'], magoTorre: ['biblioteca', 'laboratorio', 'quarto'], cadeia: ['cela', 'cela', 'deposito'], templo: ['biblioteca', 'quarto', 'deposito'] };
  const PASSA = /^(corredor|passagem|galeria|sala|lar|casebre|loja|forja|botica|atendimento|vestibulo|armazem|eira|cocheira|picadeiro|varanda|patio|patioServico|patioTreino|horto|salao|nobre|biblioteca|leitura|guarda|refeitorio|salaoNoturno|padaria|ferrador|oficina|nave|banhos|vestiario|reuniao|patioMesas|salaJogos|cervejaria|missoes|treino|portico|colunas|santuario|capela|circulo|estufa|auditorio|scriptorium|arquivo|caldario|vestibulo|salaJantar|musica|comandante|tribunal)$/, DE = { cozinha: 'despensa', quarto: 'banheiro', escritorio: 'cofre', laboratorio: 'deposito' };
  const toque = (a, b) => { const f = (p0, p1, q0, q1) => Math.min(p1, q1) - Math.max(p0, q0); if (a.u + a.du === b.u || b.u + b.du === a.u) return f(a.v, a.v + a.dv, b.v, b.v + b.dv); if (a.v + a.dv === b.v || b.v + b.dv === a.v) return f(a.u, a.u + a.du, b.u, b.u + b.du); return 0; };
  /* liga um braço ao corpo. K está nas medidas da cena (u = x, v = y); q: o retângulo do braço */
  function braco(K, q, tipo, r) {
    const B = { u: q[0], v: q[1], du: q[2], dv: q[3] }, lista = (BRACO[tipo] || BRACO.casa).slice(); for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
    const ladoDe = s => (s.u + s.du === B.u ? 'u-' : s.u === B.u + B.du ? 'u+' : s.v + s.dv === B.v ? 'v-' : 'v+'), n0 = K.S.length, todos = [...Array(n0).keys()];
    const encosta = todos.filter(i => toque(K.S[i], B) >= 1); if (!encosta.length) return false;
    let hosts = encosta.filter(i => PASSA.test(K.S[i].papel)); const lado = ladoDe(K.S[encosta[0]]);
    const poe = de => { const vw = K.vista(B.u, B.u + B.du, B.v, B.v + B.dv, lado), peq = vw.A * vw.B <= 40 && vw.A <= 7 && vw.B <= 9; if (peq) { const x = lista.find(y => !y.includes('+')) || 'deposito'; K.liga(de, K.poe(vw, 0, 0, vw.A, vw.B, x)); return true; } if (vw.A >= 5) K.ala(vw, lista.slice(), lista, de, { trav: 1, portaTrav: 1 }); else if (vw.B <= 7) K.liga(de, K.poe(vw, 0, 0, vw.A, vw.B, lista[0].split('+')[0])); else { const h = de.filter(i => toque(K.S[i], B) >= vw.B); if (h.length) K.fila(vw, 0, vw.A, 0, vw.B, lista.slice(), lista, h[0]); else { const s = K.poe(vw, 0, 0, vw.A, vw.B, tipo === 'casa' ? 'oficina' : lista.find(x => PASSA.test(x)) || 'deposito'); K.liga(de, s); } } return true; };
    if (hosts.length) return poe(hosts);
    // nenhum cômodo de passagem encosta: um corredor de 2 passa ao lado de um quarto
    for (const i of encosta) { const s = K.S[i]; if (K.S.length > n0) break; const pais = K.ligas.filter(([, b]) => b === i).map(([a]) => a).flat(), filhos = K.ligas.filter(([a]) => a === i || (Array.isArray(a) && a.includes(i))); if (filhos.length) continue;
      const hz = lado[0] === 'u', comp = hz ? s.dv : s.du; if (comp < 5) continue;
      for (const pai of pais) { const pr = K.S[pai]; if (!PASSA.test(pr.papel)) continue;
        for (const ini of r() < 0.5 ? [0, 1] : [1, 0]) { const c = hz ? { u: s.u, v: ini ? s.v : s.v + s.dv - 2, du: s.du, dv: 2 } : { u: ini ? s.u : s.u + s.du - 2, v: s.v, du: 2, dv: s.dv }, n = hz ? { u: s.u, v: ini ? s.v + 2 : s.v, du: s.du, dv: s.dv - 2 } : { u: ini ? s.u + 2 : s.u, v: s.v, du: s.du - 2, dv: s.dv };
          if (toque(c, pr) < 1 || toque(c, B) < 1 || toque(n, pr) < 1) continue; Object.assign(s, n); const k = K.sala(c.u, c.v, c.du, c.dv, 'corredor'); (pr.papel === 'corredor' ? K.abre : K.liga)(pai, k); return poe([k]); } } }
    if (B.du * B.dv <= 60) for (const i of encosta) { const x = DE[K.S[i].papel]; if (x && !K.ligas.some(([a, b]) => a === i && K.S[b].papel === x)) { K.liga(i, K.sala(B.u, B.v, B.du, B.dv, x)); return true; } }
    // no aperto, o cômodo que encosta no braço vira a passagem para ele
    for (const i of encosta) { const s = K.S[i], ls = K.ligas.filter(([, b]) => b === i); if (!/^(deposito|quarto|despensa|banheiro|escritorio|oficina|arsenal|secagem|alcova|dormitorio)$/.test(s.papel) || K.ligas.some(([a]) => a === i || (Array.isArray(a) && a.includes(i))) || !ls.some(([a]) => [a].flat().some(k => PASSA.test(K.S[k].papel) && toque(K.S[k], s) >= 1))) continue; s.papel = 'corredor'; return poe([i]); }
    return false;
  }
  const gira = (q, U, lado) => { const [u, v, du, dv] = q; return lado === 's' ? [v, U - u - du, dv, du] : lado === 'n' ? [v, u, dv, du] : lado === 'o' ? [u, v, du, dv] : [U - u - du, v, du, dv]; };
  // junta o corpo (uma planta pronta, com as medidas dele) e os braços
  function junta(corpo, cx, cy, bracos, vaz, W, H, tipo, r, exige) {
    const K = MP._k.obra(W, H, 0, r); corpo.salas.forEach(q => K.sala(q.x + cx, q.y + cy, q.w, q.h, q.papel)); corpo.ligas.forEach(([a, b]) => K.liga(a, b)); corpo.vaos.forEach(([a, b]) => K.abre(a, b)); const fecho = vaz.slice();
    for (const b of bracos) if (!braco(K, b, tipo, r)) { if (exige) return null; fecho.push(b); }
    const p = MP._k.fecha(K, { hub: 0, escada: corpo.escada }, W, H, 'o', fecho); return p && Object.assign(MP._k.primeiro(p, 0), { modelo: corpo.modelo, d: corpo.d, vazios: fecho });
  }
  const reta = MP.monta;
  MP.monta = o => {
    if (!Contorno.vale(o.recorte)) return reta(o);
    const [U, V] = o.lado === 'n' || o.lado === 's' ? [o.H, o.W] : [o.W, o.H], r = mulberry((((Number(o.seed) || 1) ^ 0x2545f491) >>> 0) || 1), ps = Contorno.partes(o.recorte, U, V, o.d); if (r() < 0.5) ps.reverse(); const vaz = Contorno.vaos(o.recorte, U, V).map(q => gira(q, U, o.lado));
    for (const pt of ps) { const c = gira(pt.corpo, U, o.lado), bs = pt.bracos.map(q => gira(q, U, o.lado)); let achou = null;
      reta(Object.assign({}, o, { W: c[2], H: c[3], d: o.d - pt.corpo[1], livre: false, aceita: q => { const s = mulberry((((Number(o.seed) || 1) ^ 0x71f3a) >>> 0) || 1), j = junta(q, c[0], c[1], bs, vaz, o.W, o.H, o.tipo, s, true); if (j) { achou = j; achou.d = o.d; achou.corpo = c; achou.bracos = bs; achou.vaos0 = vaz; } return !!j; } }));
      if (achou) return achou; }
    return null;
  };
  MP.junta = junta;
  // a miniatura de um modelo, para a janela (um SVG pequeno)
  const COR = [[/patio|horto|picadeiro|estufa/, '#6f9a5a'], [/corredor|passagem|vestibulo|galeria|varanda|atendimento|eira/, '#d9c08c'], [/quarto|dormitorio|alcova|criados|enfermaria|isolamento/, '#7f8fc4'], [/banheiro|cozinha|despensa|banho|caldario|sauna|batisterio/, '#6fb0b5'], [/nave|capela|santuario|cripta|cela/, '#b9b2c9'], [/forja|carvoaria|ferrador|padaria/, '#c4704f'], [/baia|palheiro|selaria/, '#a98a55'], [/deposito|armazem|adega|cofre/, '#8f8474']];
  MP.mini = (tipo, m) => { let p = null; for (const k of [0, 1, 2, 4, 6]) { const W = Math.max(10, m.min[1] + k), H = Math.max(8, m.min[0] + k); try { p = reta({ tipo, W, H, lado: 's', d: Math.floor(W / 2), seed: 5, modelo: m.id, livre: true, so: true, q: (m.q || 'c')[0] }); } catch (e) { p = null; } if (p) break; } if (!p) return '';
    const W = Math.max(...p.salas.map(q => q.x + q.w)), H = Math.max(...p.salas.map(q => q.y + q.h)), cor = x => (COR.find(([re]) => re.test(x)) || [0, '#c9a07a'])[1]; return `<svg viewBox="-0.5 -0.5 ${W + 1} ${H + 1}" width="58" height="46" aria-hidden="true" shape-rendering="crispEdges">${p.salas.map(q => `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${cor(q.papel)}" stroke="#1b1612" stroke-width=".5"/>`).join('')}<rect x="${p.d}" y="${H - 0.45}" width="1" height=".9" fill="#7fd1ff"/></svg>`; };
})();
