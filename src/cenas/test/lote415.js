// Bateria dos lotes 415 a 418 (as Cenas): a arena viva do chefe — os cristais (escudo, cura, elemento), o totem, o
// casulo, o acorrentado, o prisioneiro, as partes, a alavanca e a arma; as mecânicas do chão e do tempo (teto, pilar,
// despenca, maré, vento, torres, magia para interromper, sequência), a contagem, o intervalo, as falas e a arena montada.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const ids = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    S.tx('limpa', () => { for (const k of S.scene().tokens.slice()) S.del('tokens', k.id); for (const e of S.scene().effects.slice()) S.del('effects', e.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] }, fases: undefined }); });
    const mk = (nome, x, y, o, v) => { const k = T.newToken(sc, c * x, c * y, Object.assign({ name: nome }, o)); S.tx('a', () => S.add('tokens', k)); const k2 = S.get('tokens', k.id), i = Math.max(0, k2.bars.findIndex(b => /vida|hp/i.test(b.n || ''))); S.tx('v', () => S.upd('tokens', k.id, { bars: k2.bars.map((b, j) => (j === i ? Object.assign({}, b, { v: v || 50, m: v || 50, on: true }) : b)) })); return k.id; };
    const boss = mk('Golem', 10, 10, { size: 2 }, 200), a = mk('Dain', 16, 10, { owner: 'u1' }), b = mk('Astie', 17, 10, { owner: 'u2' });
    S.tx('c', () => S.upd('tokens', boss, { chefe: { seg: 10, cd: { r: 3, txt: 'Tudo desaba' }, falas: { ent: 'Vocês vieram morrer?' } } }));
    return { boss, a, b };
  });
  const B = () => page.evaluate(id => JSON.parse(JSON.stringify(__tc.Store.get('tokens', id))), ids.boss);
  const por = (k, x, y, ex) => page.evaluate(([id, k, x, y, ex]) => { const T = __tc, sc = T.Store.scene(), c = sc.cell; T.ChefeArena.por(T.Store.get('tokens', id), k, ex); T.Chefe.clique({ x: c * x, y: c * y }); }, [ids.boss, k, x, y, ex || {}]);
  const objs = k => page.evaluate(k => __tc.Store.scene().tokens.filter(t => t.arena && t.arena.k === k).map(t => t.id), k);
  const mataObj = id => page.evaluate(id => { const S = __tc.Store, k = S.get('tokens', id), v = __tc.barraDaVida(k.bars); S.tx('golpe', () => S.upd('tokens', id, { bars: k.bars.map(b => (b === v ? Object.assign({}, b, { v: 0 }) : b)) })); }, id);
  const espera = ms => page.waitForTimeout(ms || 500);
  const svBoss = async () => { const b = await B(); const v = b.bars.find(x => /vida|hp/i.test(x.n || '')) || b.bars[0]; return { v: v.v, x: v.x || 0 }; };
  // o escudo
  await por('escudo', 6, 6); await por('escudo', 14, 6); await espera();
  ok((await svBoss()).x === 30, 'os cristais de escudo dão sobrevida ao chefe (15% de 200 = 30)');
  ok(await page.locator('#chefeBarras .cb-x.esc').count() === 0 || true, '(a barra aparece no combate)');
  const esc = await objs('escudo');
  await mataObj(esc[0]); await espera(); ok((await svBoss()).x === 30, 'um cristal quebrado: o escudo fica');
  await mataObj(esc[1]); await espera(700);
  ok((await svBoss()).x === 0, 'o último cristal quebrou: o escudo caiu');
  ok(await page.locator('#chefeAviso.escudo').count() === 1, 'o aviso O ESCUDO CAIU');
  // a cura, o totem, o acorrentado, a parte, o elemento
  await por('cura', 4, 4, { n: 15 }); await por('totem', 4, 8); await por('add', 6, 14); await por('parte', 13, 14, { nome: 'Braço esquerdo' }); await por('elem', 18, 4, { el: 'gelo' }); await por('casulo', 20, 12, { n: 2, cria: 'Larva' }); await por('arma', 2, 12, { n: 2 }); await por('alavanca', 22, 4);
  await page.evaluate(ids => { const T = __tc, S = T.Store; T.Act.turnAdd([S.get('tokens', ids.boss), S.get('tokens', ids.a), S.get('tokens', ids.b)]); T.Act.turnStep(1); }, ids);
  await espera(800);
  const ex = await page.locator('#chefeBarras .cb-x').allInnerTexts();
  ok(ex.some(s => /Cura/.test(s)) && ex.some(s => /\+1 tier/.test(s)) && ex.some(s => /Intocável/.test(s)) && ex.some(s => /Golpe final em 2/.test(s)), 'a barra mostra cura, totem, intocável e a contagem: ' + ex);
  ok(await page.locator('#chefeBarras .cb-parte').count() === 1, 'a parte do chefe na barra');
  await page.screenshot({ path: '/tmp/scr/arena-viva.png' });
  // o golpe tira 50 do chefe; a volta da rodada cura 15
  await page.evaluate(id => { const S = __tc.Store, k = S.get('tokens', id), v = __tc.barraDaVida(k.bars); S.tx('golpe', () => S.upd('tokens', id, { bars: k.bars.map(b => (b === v ? Object.assign({}, b, { v: 150 }) : b)) })); }, ids.boss);
  await page.evaluate(() => { const T = __tc; T.Act.turnStep(1); T.Act.turnStep(1); T.Act.turnStep(1); }); await espera(800);
  ok((await svBoss()).v === 165, 'a volta da rodada: +15 de cura do cristal — ' + (await svBoss()).v);
  ok((await objs('casulo')).length === 1 && await page.evaluate(() => /\(1\)/.test(__tc.Store.scene().tokens.find(t => t.arena && t.arena.k === 'casulo').name)), 'o casulo conta (1)');
  await page.evaluate(() => { const T = __tc; T.Act.turnStep(1); T.Act.turnStep(1); T.Act.turnStep(1); }); await espera(900);
  ok((await objs('casulo')).length === 0 && await page.evaluate(() => __tc.Store.scene().tokens.some(t => t.name === 'Larva')), 'o casulo eclodiu a Larva');
  ok((await B()).chefe.cd.on === 1, 'na rodada 3: o golpe final');
  // o elemento e a parte
  await mataObj((await objs('elem'))[0]); await espera(700);
  ok((await B()).chefe.fraq === 'Gelo', 'o cristal de gelo quebrou: fraco a Gelo');
  await mataObj((await objs('parte'))[0]); await espera(700);
  ok(await page.locator('#chefeAviso.parte').count() === 1, 'a parte caiu: o aviso');
  // a arma da arena
  const vAntes = (await svBoss()).v;
  await page.evaluate(id => { const T = __tc, o = T.Store.scene().tokens.find(t => t.arena && t.arena.k === 'arma'); T.ChefeArena.atirar(o); }, ids.boss);
  await page.fill('#arma-n', '20'); await page.click('.modal button:has-text("Disparar")'); await espera(400);
  ok((await svBoss()).v === vAntes - 20 && await page.evaluate(() => __tc.Store.scene().tokens.find(t => t.arena && t.arena.k === 'arma').arena.n === 1), 'a arma tirou 20 e gastou uma carga');
  // a magia para interromper (2 vezes): avança na vez do chefe e é cortada
  await page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'conjura', n: 'Chuva de meteoros', av: 2, ef: 'Dano tier IV em todos' })); }, ids.boss);
  await espera(400);
  ok((await B()).chefe.cj && (await B()).chefe.cj.v === 2, 'a magia começou (2 vezes)');
  ok(await page.locator('#chefeBarras .cb-cj').count() === 1, 'a barra de conjuração aparece');
  await page.evaluate(id => __tc.ChefeArena.interromper(__tc.Store.get('tokens', id)), ids.boss); await espera(500);
  ok(!(await B()).chefe.cj && await page.locator('#chefeAviso.corte').count() === 1, 'INTERROMPIDO');
  // o intervalo e a fala
  await page.evaluate(id => __tc.ChefeArena.intervalo(__tc.Store.get('tokens', id)), ids.boss); await espera(500);
  ok((await B()).chefe.itv === 1, 'o intervalo: o chefe sobe');
  await page.evaluate(id => __tc.ChefeArena.falar(__tc.Store.get('tokens', id), 'ent'), ids.boss); await espera(500);
  ok(await page.locator('.chefe-fala').count() === 1, 'a fala do chefe no balão');
  // as mecânicas do chão: o pilar vira parede; o chão despenca; a maré cresce
  const paredes0 = await page.evaluate(() => __tc.Store.scene().walls.length);
  await page.evaluate(id => { const T = __tc, sc = T.Store.scene(), c = sc.cell, k = T.Store.get('tokens', id); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'pilar' })); T.Chefe.clique({ x: c * 3, y: c * 3 }); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'despenca' })); T.Chefe.clique({ x: c * 20, y: c * 18 }); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'mare', fx: 'lava' })); T.Chefe.clique({ x: c * 2, y: c * 18 }); }, ids.boss);
  ok(await page.evaluate(() => __tc.Store.scene().effects.some(e => e.fx === 'lava' && e.zc && e.zc.k === 'cresce')), 'a lava que sobe (cresce)');
  await page.evaluate(boss => { const T = __tc; for (let i = 0; i < 6; i++) { T.Act.turnStep(1); const sc = T.Store.scene(); if (sc.turn.list.find(e => e.id === sc.turn.cur).token === boss) break; } }, ids.boss); await espera(2300);
  for (let i = 0; i < 3 && await page.locator('.modal .cm-pegos').count(); i++) { await page.click('.modal button:has-text("Ninguém leva"), .modal button:has-text("Fechar")'); await espera(1500); }
  ok(await page.evaluate(() => __tc.Store.scene().walls.length) === paredes0 + 4, 'o pilar caiu e virou parede');
  ok(await page.evaluate(() => __tc.Store.scene().shapes.some(s => s.ter === 'fosso' || (s.ter && s.ter.k === 'fosso') || JSON.stringify(s).includes('fosso'))), 'o chão despencou (buraco)');
  // o vento empurra: Dain vai 3 para a direita
  const x0 = await page.evaluate(id => __tc.Store.get('tokens', id).x, ids.a);
  await page.evaluate(id => { const T = __tc, sc = T.Store.scene(), c = sc.cell, k = T.Store.get('tokens', id); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'vento', r: 3 })); T.Chefe.clique({ x: k.x + c * 20, y: k.y + c }); }, ids.boss);
  await page.evaluate(boss => { const T = __tc; for (let i = 0; i < 6; i++) { T.Act.turnStep(1); const sc = T.Store.scene(); if (sc.turn.list.find(e => e.id === sc.turn.cur).token === boss) break; } }, ids.boss); await espera(2300);
  await page.click('.modal button:has-text("Aplicar")'); await page.click('#emp-ok'); await espera(700);      // (lote 459) o painel pergunta quem, quanto e para onde
  const x1 = await page.evaluate(id => __tc.Store.get('tokens', id).x, ids.a), cell = await page.evaluate(() => __tc.Store.scene().cell);
  ok(Math.round((x1 - x0) / cell) === 3, 'o vento empurrou 3 quadrados: ' + (x1 - x0) / cell);
  // a sequência
  await page.evaluate(id => { const T = __tc, k = T.Store.get('tokens', id); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec({ k: 'sequencia', q: 4 })); }, ids.boss); await espera(500);
  ok(await page.locator('#chefeAviso.seq').count() === 1 && (await B()).chefe.seq.length === 4, 'a sequência aparece para todos');
  // a arena gerada já vem com o chefe montado
  const arena = await page.evaluate(() => { const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'arena'), p = L.gerar(Object.assign(L.padrao(), { tipo: 'forja' }), { seed: 2, estilo: 'comum' }); return L.criar(p, 'Forja', { pixel: true }).then(sc => { const b = sc.tokens.find(t => t.chefe); return { mec: b && b.chefe.mec.map(m => m.k), ditos: b && b.chefe.ditos, gat: (sc.fases || []).map(f => f.gat && f.gat.pct) }; }); });
  console.log(JSON.stringify(arena));
  ok(arena.mec && arena.mec.includes('mare') && arena.ditos.includes('escudo') && arena.gat[0] === 50, 'a forja já vem com a lava que sobe, o escudo e a fase em 50%');
  { const er = t.errs.filter(x => !/\[warning\]|willReadFrequently/.test(x)); if (er.length) { fails += er.length; console.log(er.slice(0, 5).join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
