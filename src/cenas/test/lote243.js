// (lote 243) As habilidades nas Cenas: a pergunta "Usar reação?" (perdeu Vida — também à mão —, o aliado caiu, o começo
// do turno, o inimigo chegou perto), a recarga e o pré-requisito que travam o botão, o ícone, o combo na janela Resolver
// e o efeito no mapa.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = await ev(() => {
    const { Store, newToken, Fichas } = __tc, sc = Store.scene();
    // a ficha de mentira: uma Mana de classe e as habilidades do editor
    window.__habs = {
      c1: [
        { id: 'rev', nome: 'Revide', tipo: 'Reativo', gat: 'dano', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 2 }, desc: 'revida', sp: { m: 'si', c: [['abencoado', 1, '', 's']] }, ic: 'punho', td: 'forca' },
        { id: 'esc', nome: 'Escudo Rápido', tipo: 'Reativo', gat: 'perto', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'escudo', sp: { m: 'si' } },
        { id: 'esp', nome: 'Espera', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', rec: { k: 'turnos', n: 2 }, rc: { cb: 'cbT', r: 1 } },
        { id: 'lg', nome: 'Lança', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', od: { v: 2, max: 6, cheio: false, txt: 'chuva' } },
        { id: 'pre', nome: 'Raio Duplo', tipo: 'Ativo', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', req: 'Raio', reqOk: false },
      ],
      c2: [{ id: 'vin', nome: 'Vingança', tipo: 'Reativo', gat: 'aliado', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', sp: { m: 'si' } },
           { id: 'alr', nome: 'Alerta', tipo: 'Reativo', gat: 'turno', cat: 'classe', vin: 'Mago', custo: { b: 'Mana', v: 1 }, desc: 'x', sp: { m: 'si' } }],
    };
    window.__usos = [];
    Fichas.get = c => (window.__habs[c] ? { id: c, ficha: {}, estado: {}, skills: {} } : null);
    Fichas.barrasDeArvore = () => [{ ref: 'r_mana', v: 10, min: 0, max: 20, inicio: 0, arvs: ['aMago'] }];
    Fichas.arvore = () => ({ id: 'aMago', nome: 'Mago', categoria: 'classe', barraDef: { simples: true, nome: 'Mana', max: 20 } });
    Fichas.habilidades = c => (window.__habs[c] || []).map(h => Object.assign({ grau: 0 }, h));
    Fichas.usoHab = (c, hid, od, ctx) => { window.__usos.push([c, hid, ctx && ctx.cb]); return null; };
    Fichas.gravarPainel = () => true;
    window.__od = []; Fichas.odAjustar = (c, hid, v) => { window.__od.push([hid, v]); return 6; };
    Fichas.diaDeHoje = () => '1-0-1';
    if (!Store.S.players.some(p => p.id === 'pl_d')) Store.S.players.push({ id: 'pl_d', name: 'Dalmo', color: '#4fb8e0' });
    const vida = tk => { tk.bars[0] = Object.assign({}, tk.bars[0], { n: 'Vida', v: 30, m: 30, on: true }); return tk; };
    const a = vida(newToken(sc, 8 * sc.cell, 6 * sc.cell, { name: 'Dain', char: 'c1', owner: 'pl_d' }));
    const b = vida(newToken(sc, 14 * sc.cell, 6 * sc.cell, { name: 'Bandido' }));
    const c = vida(newToken(sc, 8 * sc.cell, 10 * sc.cell, { name: 'Lira', char: 'c2', owner: 'pl_d' }));
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); Store.add('tokens', c); });
    return { a: a.id, b: b.id, c: c.id };
  });
  const vida = (id, v) => ev(([id, v]) => { const { Store } = __tc, tk = Store.get('tokens', id), bars = tk.bars.slice(); bars[0] = Object.assign({}, bars[0], { v }); Store.tx('Vida', () => Store.upd('tokens', id, { bars })); }, [id, v]);
  const janela = () => page.locator('.rq-janela');
  // 1. a Vida desce à mão: a pergunta
  await vida(ids.a, 24); await w(400);
  chk(await janela().count() === 1 && /Dain perdeu 6 de Vida/.test(await janela().innerText()) && await janela().locator('[data-reac]').count() === 1, 'a Vida descontada à mão pergunta "Usar reação?" (só a de perder Vida)');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l243-reacao.png' });
  await janela().locator('[data-reac]').click(); await w(400);
  chk(JSON.stringify(await ev(() => window.__usos)).includes('"rev"'), 'Usar: a reação é usada (conta o uso)');
  // 2. o inimigo chega perto
  await ev(([b, a]) => { const { Store } = __tc, sc = Store.scene(), A = Store.get('tokens', a); Store.tx('Anda', () => Store.upd('tokens', b, { x: A.x + sc.cell, y: A.y })); }, [ids.b, ids.a]); await w(400);
  chk(await janela().count() === 1 && /Escudo Rápido/.test(await janela().innerText()), 'o inimigo chega a 1 cédula: pergunta a reação de "perto"');
  await page.locator('.rq-janela .modal-a button', { hasText: 'Não usar' }).click(); await w(300);
  // 3. o aliado cai
  await vida(ids.a, 0); await w(500);
  const txt = await janela().count() ? await janela().innerText() : '';
  chk(/Lira viu Dain cair/.test(txt) && /Vingança/.test(txt), 'o aliado cai: Lira é perguntada: ' + txt.replace(/\n/g, ' | '));
  if (await janela().count()) await page.locator('.rq-janela .modal-a button', { hasText: 'Não usar' }).click(); await w(300);
  // 4. o começo do turno
  await ev(([a, c]) => { const { Store } = __tc, sc = Store.scene(); const tn = { on: true, cid: 'cbT', round: 1, cur: 'e1', list: [{ id: 'e1', token: a, name: 'Dain', init: 10 }, { id: 'e2', token: c, name: 'Lira', init: 5 }] }; Store.tx('T', () => Store.scn({ turn: tn })); __tc.PainelBarras.render(); }, [ids.a, ids.c]); await w(200);
  await ev(() => { const { Store } = __tc, tn = JSON.parse(JSON.stringify(Store.scene().turn)); tn.cur = 'e2'; Store.tx('Vez', () => Store.scn({ turn: tn })); __tc.PainelBarras.render(); }); await w(400);
  const t4 = await janela().count() ? await janela().innerText() : '';
  chk(/Alerta/.test(t4), 'o começo do turno de Lira: a reação Alerta: ' + t4.replace(/\n/g, ' | '));
  if (await janela().count()) await page.locator('.rq-janela .modal-a button', { hasText: 'Não usar' }).click(); await w(200);
  // 5. a recarga e o pré-requisito travam
  const tr = await ev(a => { const at = __tc.PainelBarras._atorDe(__tc.Store.get('tokens', a)); const hs = at.barras[0].habs; return Object.fromEntries(hs.map(h => [h.hid, h.bloq || ''])); }, ids.a);
  chk(/Espere 2 turnos/.test(tr.esp) && /Precisa ter antes: Raio/.test(tr.pre) && !tr.rev, 'a recarga e o pré-requisito travam: ' + JSON.stringify(tr));
  // 6. o ícone e o aviso no botão do painel
  await ev(a => { const { Store } = __tc; Store.tx('NPC', () => Store.upd('tokens', a, { owner: null })); __tc.PainelBarras.abrirNpc(a); }, ids.a); await w(300);
  const chip = await ev(() => { const r = document.querySelector('.pb-hab .pb-hab-ic svg'), tv = [...document.querySelectorAll('.pb-hab-trava')].map(x => x.textContent); return { ic: !!r, tv }; });
  chk(chip.ic && chip.tv.some(x => /Espere/.test(x)), 'no painel: o ícone de pixel e o porquê do botão travado: ' + JSON.stringify(chip));
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l243-painel.png' });
  // (lote 244) a barra do Overdrive no painel, com os botões à mão
  const od = await ev(() => ({ n: document.querySelectorAll('.pb-od').length, bl: document.querySelectorAll('.pb-od-bl i.on').length }));
  chk(od.n === 1 && od.bl === 2, '(lote 244) o painel mostra a barra do Overdrive (2 de 6): ' + JSON.stringify(od));
  await page.locator('.pb-od-b', { hasText: 'Encher' }).click(); await w(200);
  chk(JSON.stringify(await ev(() => window.__od)) === '[["lg","cheio"]]', '(lote 244) Encher no painel enche a barra');
  // 7. o combo na janela Resolver, e o efeito no mapa
  await ev(b => { const { Store } = __tc; Store.tx('Óleo', () => Store.upd('tokens', b, { conds: ['oleo'] })); }, ids.b);
  await ev(a => { const { Store, HabAcao } = __tc; return HabAcao.comecar({}, Store.get('tokens', a), { v: 1e9 }, { id: 'ed:bf', nome: 'Faísca', custo: 0, desc: 'Faísca', el: 'FOGO', combo: { c: 'oleo', t: 1 }, sp: { m: 'alvo', al: 10, d: 2 } }, () => {}); }, ids.a);
  const pb = await ev(b => { const { Store } = __tc, sc = Store.scene(), t = Store.get('tokens', b); return { x: t.x + t.size * sc.cell / 2, y: t.y + t.size * sc.cell / 2 }; }, ids.b);
  await ev(p => __tc.HabAcao.clique(p), pb); await w(150);
  const fx = await ev(() => JSON.stringify(__tc.App.habFx.map(f => f.c)));
  // (lote 399) contra um alvo, o tiro espera o confronto: aqui ainda não sai; sai com a cor do Fogo quando o dado decidir
  chk(fx === '[]', 'o tiro espera o confronto (lote 399): ' + fx);
  await w(300);
  const hj = page.locator('.ha-janela');
  chk(await hj.count() === 1 && /Combo! \+1 tier/.test(await hj.innerText()) && (await hj.locator('.ha-n').getAttribute('placeholder')) === 'Dano tier III (combo)', 'a janela Resolver mostra o combo (o alvo está com Óleo) e o tier a mais');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l243-combo.png' });
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
