// (lote 341) Os 40 efeitos novos: tempo (bolha, ampulheta, laço, roubar, trocar a vez, dano adiado, rejuvenescer, clone do
// passado, visão, paradoxo, parar os tiros, pular), sorte e destino, som, sangue, natureza e luz e sombra.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 820 }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  const erros = []; page.on('pageerror', e => { erros.push(e.message); console.log('PERR', e.message); });
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene();
    const mk = (n, x, y, lado, dono) => { const a = newToken(sc, x * sc.cell, y * sc.cell, { name: n }); a.lado = lado; a.owner = dono || null; a.bars = [{ n: 'Vida', v: 30, m: 30, c: '#d9534f', k: 'bar', on: true, vis: '' }]; return a; };
    const A = mk('Maga', 3, 6, 'Aliado', 'jog1'), B = mk('Ogro', 12, 6, 'Inimigo'), C = mk('Ladino', 5, 10, 'Aliado');
    Store.tx('Criar', () => { Store.add('tokens', A); Store.add('tokens', B); Store.add('tokens', C); });
    return [A.id, B.id, C.id];
  });
  const T = id => ev(id => __tc.Store.get('tokens', id), id);
  const usa = async (sp, cliques, alvo, de) => {
    await ev(([id, sp]) => { const T = __tc, t = T.Store.get('tokens', id); T.HabAcao.comecar({ tok: id, barras: [] }, t, { v: 99 }, { id: 'ed:x', nome: 'Teste', custo: 0, td: sp.td, sp }, () => {}); }, [de || ids[0], sp]);
    for (const [x, y] of cliques) await ev(([x, y]) => { const c = __tc.Store.scene().cell; __tc.HabAcao.clique({ x: x * c, y: y * c }); }, [x, y]);
    if (alvo) await ev(id => { const T = __tc, t = T.Store.get('tokens', id), c = T.Store.scene().cell; T.HabAcao.clique({ x: t.x + t.size * c / 2, y: t.y + t.size * c / 2 }); }, alvo);
    await w(180);
  };
  const tem = async (id, c) => (await T(id)).conds.includes(c);
  const limpa = () => ev(ids => { const S = __tc.Store; S.tx('x', () => { for (const id of ids) S.upd('tokens', id, { conds: [], cinfo: {}, exAdi: 0 }); for (const e of (S.scene().effects || []).slice()) S.del('effects', e.id); }); }, ids);
  const anda = (id, x, y) => ev(([id, x, y]) => { const S = __tc.Store, c = S.scene().cell; S.tx('mover', () => S.upd('tokens', id, { x: x * c, y: y * c })); }, [id, x, y]);
  const vida = async id => (await T(id)).bars[0].v;
  const dano = (id, n) => ev(([id, n]) => { const S = __tc.Store, t = S.get('tokens', id); S.tx('dano', () => S.upd('tokens', id, { bars: [Object.assign({}, t.bars[0], { v: t.bars[0].v - n })] })); }, [id, n]);
  const combate = () => ev(ids => { const { Act, Store } = __tc; Act.turnPatch(x => { x.list = []; x.on = false; x.round = 1; x.cur = null; }, 'Limpar'); Act.turnAdd(ids.map(id => Store.get('tokens', id))); Act.turnStep(1); }, ids);
  const passo = async () => { await ev(() => __tc.Act.turnStep(1)); await w(120); };
  const vez = () => ev(() => { const sc = __tc.Store.scene(), e = sc.turn.list.find(x => x.id === sc.turn.cur); return (sc.tokens.find(t => t.id === e.token) || {}).name; });

  // ---- sorte e destino: o próximo dado ----
  for (const [k, cid, teste] of [['sorte', 'sorte', r => r.ex341 === 'sorte'], ['azar', 'azar', r => r.ex341 === 'azar'], ['destino', 'destinoSelado', r => r.dieValue === r.die], ['sina', 'sina', r => r.dieValue === 1]]) {
    await usa({ m: 'alvo', al: 30, ex: { k, t: 1 } }, [], ids[1]);
    chk(await tem(ids[1], cid), k + ': a condição');
    const r = await ev(id => __tc.Especial.noDado(id, __tc.Combate.rolarFixa(50, 10)), ids[1]);
    chk(teste(r) && !(await tem(ids[1], cid)), k + ': o próximo dado (' + r.dieValue + ' no d' + r.die + ') e a condição sai');
  }
  await usa({ m: 'si', ex: { k: 'pacto', t: 1 } }, []);
  const rp = await ev(id => __tc.Especial.noDado(id, __tc.Combate.rolarFixa(50, 10)), ids[0]);
  chk(rp.ex341 === 'pactoSangue', 'pacto de sangue: o próximo dado de quem usou ganha metade a mais');
  // ---- som ----
  await usa({ m: 'alvo', al: 30, ex: { k: 'ventriloquo', t: 1, txt: 'Eu me rendo!' } }, [], ids[1]);
  chk((await T(ids[1])).cinfo.falaFalsa.txt === 'Eu me rendo!', 'ventríloquo: o balão com a fala');
  await usa({ m: 'alvo', al: 30, ex: { k: 'ninar', t: 3 } }, [], ids[1]);
  chk(await tem(ids[1], 'adormecido'), 'canção de ninar: dorme');
  await dano(ids[1], 2); await w(100);
  chk(!(await tem(ids[1], 'adormecido')), 'ninar: acorda com o dano');
  await limpa();
  // silêncio: a magia não sai
  await usa({ m: 'ponto', al: 30, r: 2, f: 'circ', ex: { k: 'silencio', t: 3 } }, [[3.5, 6.5]]);
  chk(await ev(() => __tc.Store.scene().effects.some(e => e.exk === 'silencio')), 'silêncio: a zona');
  chk(await ev(id => __tc.Especial.silenciado(__tc.Store.get('tokens', id), { td: 'canal' }), ids[0]) === true, 'silêncio: quem está dentro não lança magia');
  chk(await ev(id => __tc.Especial.silenciado(__tc.Store.get('tokens', id), { td: 'forca' }), ids[0]) === false, 'silêncio: golpe de força pode');
  await limpa();
  // ---- natureza / luz e sombra ----
  await usa({ m: 'ponto', al: 30, r: 2, f: 'circ', ex: { k: 'nevoa', t: 3 } }, [[12.5, 6.5]]);
  chk(await ev(id => __tc.Especial.escondidoNaZona(__tc.Store.get('tokens', id), __tc.Store.scene()), ids[1]) === true, 'névoa: o Ogro dentro some para quem olha de fora');
  await limpa();
  await usa({ m: 'alvo', al: 30, ex: { k: 'raizes', t: 2 } }, [], ids[1]);
  chk(await tem(ids[1], 'enraizado'), 'raízes: Enraizado');
  await usa({ m: 'alvo', al: 30, ex: { k: 'farol', t: 2 } }, [], ids[1]);
  chk(await tem(ids[1], 'farol'), 'farol');
  const n0 = await ev(() => __tc.Store.scene().tokens.length);
  await usa({ m: 'si', ex: { k: 'animais', t: 2 } }, []);
  const lobos = await ev(() => __tc.Store.scene().tokens.filter(t => t.name === 'Lobo' && t.inv).length);
  chk(lobos >= 1 && lobos <= 3, 'chamar animais: ' + lobos + ' lobos, que somem com os turnos');
  await usa({ m: 'si', ex: { k: 'clonePassado', t: 2 } }, []);
  chk(await ev(() => __tc.Store.scene().tokens.some(t => t.passado && t.inv && /passado/.test(t.name))), 'clone do passado: a cópia');
  await usa({ m: 'ponto', al: 30, ex: { k: 'passoSombra', t: 2 } }, [[8.5, 8.5]]);
  chk(await tem(ids[0], 'escondido'), 'passo das sombras: aparece escondido');
  await limpa();
  // ---- os caminhos ----
  await usa({ m: 'alvo', al: 30, ex: { k: 'rastro', t: 3 } }, [], ids[2]);
  await anda(ids[2], 6, 10); await w(100);
  chk(((await T(ids[2])).cinfo.rastroSangue.pts || []).length === 1, 'rastro de sangue: o passo fica marcado');
  await limpa();
  // ---- parar os tiros ----
  await usa({ m: 'ponto', al: 30, r: 1, f: 'circ', ex: { k: 'pararTiros', t: 3 } }, [[8.5, 6.5]]);
  chk(await ev(ids => { const S = __tc.Store, sc = S.scene(), c = sc.cell, b = S.get('tokens', ids[1]); return !!__tc.Especial.tiroParado(sc, 3.5 * c, 6.5 * c, b.x + c / 2, b.y + c / 2) && !__tc.Especial.tiroParado(sc, 3.5 * c, 9.5 * c, 12.5 * c, 9.5 * c); }, ids), 'parar os tiros: o tiro que cruza a zona para');
  await limpa();
  // ---- o combate: bolha, roubar, trocar a vez, dano adiado, laço, paradoxo ----
  await combate(); await w(150);
  chk(await vez() === 'Maga', 'o combate começa na Maga');
  await usa({ m: 'alvo', al: 30, ex: { k: 'roubar', t: 1 } }, [], ids[1]);
  chk(await tem(ids[1], 'tempoRoubado') && await tem(ids[0], 'acelerado'), 'roubar o tempo: o Ogro perde a vez, a Maga acelera');
  await usa({ m: 'alvo', al: 30, ex: { k: 'adiado', t: 3 } }, [], ids[2]);
  await dano(ids[2], 5); await w(120);
  chk(await vida(ids[2]) === 30 && (await T(ids[2])).exAdi === 5, 'dano adiado: guardado (Vida ' + await vida(ids[2]) + ')');
  const seq = []; for (let i = 0; i < 4; i++) { await passo(); seq.push(await vez()); }
  chk(!seq.slice(0, 3).includes('Ogro'), 'o Ogro perdeu a vez: ' + seq.join(' → '));
  chk(await vida(ids[2]) === 25, 'dano adiado: caiu na vez do Ladino (Vida ' + await vida(ids[2]) + ')');
  await limpa();
  const orden0 = await ev(() => __tc.Store.scene().turn.list.map(e => e.token));
  await usa({ m: 'alvo', al: 30, ex: { k: 'trocarVez', t: 1 } }, [], ids[2]);
  const orden1 = await ev(() => __tc.Store.scene().turn.list.map(e => e.token));
  chk(orden0.indexOf(ids[0]) === orden1.indexOf(ids[2]) && orden0.indexOf(ids[2]) === orden1.indexOf(ids[0]), 'trocar a vez: a Maga e o Ladino trocaram na fila');
  await usa({ m: 'alvo', al: 30, ex: { k: 'paradoxo', t: 3 } }, [], ids[1]);
  const pA = await T(ids[0]), pB = await T(ids[1]);
  for (let i = 0; i < 3; i++) await passo();
  const qA = await T(ids[0]);
  chk(qA.x === pB.x && qA.y === pB.y, 'paradoxo: na rodada nova, trocaram de lugar');
  void pA;
  await limpa();
  // bolha: o token dentro perde a vez
  const atual = await vez();
  await usa({ m: 'ponto', al: 30, r: 1, f: 'circ', ex: { k: 'bolha', t: 3 } }, [[5.5, 10.5]]);
  const s2 = []; for (let i = 0; i < 3; i++) { await passo(); s2.push(await vez()); }
  chk(!s2.includes('Ladino'), 'bolha do tempo: o Ladino, dentro, perde a vez — ' + s2.join(' → ') + ' (antes: ' + atual + ')');
  // ---- o editor: os 72 efeitos ----
  chk(await ev(() => window.TC.habilidades.ESPECIAIS.length) === 72, 'o editor tem 72 efeitos');
  chk(!erros.length, 'sem erros: ' + erros.join(' | '));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
