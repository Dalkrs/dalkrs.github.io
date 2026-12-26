// (lote 495) Quem tem mais de um turno por rodada: só o turno puxado vai para a faixa; os outros seguem na ordem.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 200);
  await ev(() => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; for (const k of ['tokens', 'walls', 'effects', 'lights']) sc[k] = []; sc.turn = { on: false, round: 1, cur: null, list: [] }; T.setSel([]); window.S = S; window.A = T.Act;
    S.tx('c', () => { [['Den', 1], ['Yanarai', 1], ['Boss', 2], ['Rei', 3]].forEach(([nm, q], i) => S.add('tokens', T.newToken(sc, (3 + i * 2) * c, 5 * c, { name: nm, turns: q }))); });
    window.tk = q => S.scene().tokens.find(k => k.name === q); window.id = q => tk(q).id; A.turnAdd(['Den', 'Yanarai', 'Boss'].map(tk));
    A.turnPatch(x => { const v = { Den1: 18, Boss1: 15, Yanarai1: 12, Boss2: 7 }; for (const e of x.list) e.init = v[S.get('tokens', e.token).name + e.k]; x.list.sort((a, b) => b.init - a.init); x.on = true; x.andou = true; x.cur = x.list[0].id; });
    window.nm = i => S.get('tokens', i).name; window.L = () => S.scene().turn.list.map(e => (e.token ? nm(e.token) + e.k : '[' + e.toks.map(x => nm(x) + (e.ks && e.ks[x] ? '#' + e.ks[x].join('') : '')).join('+') + ']') + ':' + e.init + (e.id === S.scene().turn.cur ? '*' : '')).join(' ');
    window.ln = (q, k) => S.scene().turn.list.find(e => e.token === id(q) && e.k === k).id; window.F = () => S.scene().turn.list.find(e => e.toks); T.UI.openTab('turn'); });
  const L = () => ev(() => L()), des = async k => { for (let i = 0; i < (k || 1); i++) await ev(() => __tc.Tools.undo()); await w(120); }, P = 'Den1:18* Boss1:15 Yanarai1:12 Boss2:7'; await w(300); ok(await L() === P, 'a partida: ' + await L());
  // puxando de verdade: o 2º turno do Boss em cima da Yanarai
  const cx = async i => { const b = await page.locator('#tl-' + i).boundingBox(); return [b.x + 24, b.y + b.height / 2]; };
  { const a = await cx(await ev(() => ln('Boss', 2))), b = await cx(await ev(() => ln('Yanarai', 1))); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(a[0] + 9, a[1] - 9, { steps: 2 }); await page.mouse.move(...b, { steps: 6 }); await page.mouse.up(); await w(300); }
  ok(await L() === 'Den1:18* Boss1:15 [Yanarai+Boss#2]:12' || await L() === 'Den1:18* Boss1:15 [Boss#2+Yanarai]:12', 'só o 2º turno entrou: ' + await L()); ok(await page.locator('.band-k').innerText() === '2º', 'a foto diz qual turno é'); if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l495.png' });
  // salvar e abrir: fica igual; e o jogador recebe o mesmo
  ok(await ev(() => { const a = L(), sc = __tc.normalizeScene ? __tc.normalizeScene(JSON.parse(JSON.stringify(S.scene()))) : null; return !sc || JSON.stringify(sc.turn.list.map(e => [e.token, e.k, e.toks, e.ks])) === JSON.stringify(S.scene().turn.list.map(e => [e.token, e.k, e.toks, e.ks])); }), 'abrir de novo não tira a linha de fora');
  ok(await ev(() => { const p = __tc.Proj.projetar(S.scene(), S.S.assets, new Set()), tn = (p.m || p).turn || (p.v || p).turn, e = tn.list.find(q => q.toks); return !!e && !!e.ks && e.ks[id('Boss')][0] === 2 && !e.mem && tn.list.some(q => q.token === id('Boss')); }), 'o jogador vê a linha e a faixa');
  // a duração da condição conta uma vez por rodada, no 1º turno
  await ev(() => S.tx('c', () => S.upd('tokens', id('Boss'), { conds: ['envenenado'], cinfo: { envenenado: { d: 5 } } }))); const d = () => ev(() => (tk('Boss').cinfo.envenenado || {}).d), passa = () => ev(() => A.turnStep(1)); await passa(); const d0 = await d(); await passa(); const d1 = await d(); await passa(); const d2 = await d(); ok(d0 === 5 && d1 === 4 && d2 === 4, 'desconta só ao sair do 1º turno: ' + [d0, d1, d2]); await des(4);
  // o número de turnos: subir e descer com um na faixa
  await ev(() => A.tokenTurns(tk('Boss'), 3)); ok(/Boss3:null/.test(await L()) && /Boss#2/.test(await L()), 'subir para 3: ' + await L()); await des(); await ev(() => A.tokenTurns(tk('Boss'), 1)); ok(!/Boss1/.test(await L()) && /Boss#1\b/.test(await L()) || /Boss1:15/.test(await L()) && !/Boss#/.test(await L()), 'descer para 1 deixa um só: ' + await L()); await des();
  await ev(() => A.turnAdd([tk('Boss')])); ok((await L()).split('Boss').length === 3, 'adicionar de novo não duplica: ' + await L());
  await ev(() => A.turnRemove(ln('Boss', 1))); ok(await ev(() => tk('Boss').turns === 1) && /Boss#1/.test(await L()), 'tirar a linha de fora: sobra o da faixa: ' + await L()); await des();
  await ev(() => A.turnRemove(F().id)); ok(await ev(() => tk('Boss').turns === 1) && await L() === 'Den1:18* Boss1:15', 'tirar a faixa leva só o turno dela: ' + await L()); await des();
  // separar: volta com a iniciativa e o número dele
  await ev(() => __tc.FaixaPuxar.tira(F().id, F().toks.slice())); ok(await L() === P, 'separou: ' + await L()); await des();
  // o outro turno em outra faixa; e o mesmo dos dois lados
  await ev(() => __tc.FaixaPuxar.une([ln('Boss', 1)], ln('Den', 1))); ok(/\[Den\+Boss#1\]:18\*/.test(await L()) && /Boss#2/.test(await L()), 'cada turno numa faixa: ' + await L()); ok(await ev(() => { const sc = __tc.normalizeScene ? __tc.normalizeScene(JSON.parse(JSON.stringify(S.scene()))) : S.scene(); return sc.turn.list.filter(e => e.toks && e.toks.includes(id('Boss'))).length === 2; }), 'e continua nas duas ao abrir'); await des();
  await des(); ok(await L() === P, 'desfazer tudo: ' + await L()); ok(await ev(() => { const a = L(); __tc.FaixaPuxar.une([ln('Boss', 1)], ln('Boss', 2)); return a === L(); }), 'os dois turnos do mesmo não se juntam');
  // a janela Faixa de grupo segue pegando o token inteiro
  await ev(() => A.turnBand('Dupla', 0, [id('Den'), id('Boss')])); ok(!/Boss[12]:/.test(await L()) && !/#/.test(await L()), 'a janela pega todos os turnos: ' + await L()); await ev(() => __tc.FaixaPuxar.tira(F().id, F().toks.slice())); ok((await L()).replace('*', '') === P.replace('*', ''), 'e devolve: ' + await L());
  ok(!t.errs.length, 'erros: ' + [...new Set(t.errs)].slice(0, 4).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `lote495: ${n} ok`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
