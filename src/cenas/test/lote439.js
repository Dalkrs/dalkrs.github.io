// (lote 437) O impacto dos golpes do chefe: cada mecânica cai com o efeito e a marca na forma da área; o cenário só reage
// dentro da forma; o roteiro com efeito; a entrada, a fase e a fúria; o editor; o que não vaza para os jogadores.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t, ev = (f, a) => page.evaluate(f, a), w = ms => page.waitForTimeout(ms || 250);
  const foto = x => (process.env.FOTOS ? page.screenshot({ path: process.env.FOTOS + '/l439-' + x + '.png' }) : 0);
  const id = await ev(() => {
    const T = __tc, S = T.Store; let sc = S.scene();
    S.tx('limpa', () => { for (const c of ['tokens', 'effects', 'walls', 'shapes', 'lights']) for (const k of (S.scene()[c] || []).slice()) S.del(c, k.id); S.scn({ turn: { on: false, round: 1, cur: null, list: [] } }); });
    sc = S.scene(); const c = sc.cell, mk = (nm, x, y, o) => { const k = T.newToken(sc, c * x, c * y, Object.assign({ name: nm }, o)); S.tx('a', () => S.add('tokens', k)); return k.id; };
    const b = mk('Rei', 9, 7, { size: 2 }), a = mk('Dain', 14, 7, { owner: 'u1' }), d = mk('Astie', 15, 9, { owner: 'u2' }); S.tx('c', () => S.upd('tokens', b, { chefe: { seg: 10 } }));
    T.Act.turnAdd([S.get('tokens', b), S.get('tokens', a), S.get('tokens', d)]); T.Act.turnStep(1); T.App.view.z = 0.75; T.Render.centerOn(12 * c, 8 * c); return { b, a, d };
  });
  const limpa = () => ev(() => { const S = __tc.Store; S.tx('l', () => { for (const s of S.scene().shapes.slice()) S.del('shapes', s.id); for (const s of S.scene().lights.slice()) S.del('lights', s.id); }); });
  // solta a mecânica, roda até a vez do chefe, espera, → as marcas
  const cai = async (m, pt, nomeFoto) => {
    await limpa();
    await ev(([id, m, pt]) => { const T = __tc, S = T.Store, c = S.scene().cell, k = S.get('tokens', id.b); T.ChefeMec.soltar(k, T.ChefeMec.limpaMec(m)); for (const p of pt || []) T.Chefe.clique({ x: c * p[0], y: c * p[1] }); for (let i = 0; i < 4 * (m.av || 1); i++) { T.Act.turnStep(1); if (!S.scene().effects.some(e => e.mec)) break; } }, [id, m, pt]);
    await w(1450); if (nomeFoto) await foto(nomeFoto + '-cai'); await w(1000);
    const r = await ev(() => __tc.Store.scene().shapes.filter(s => s.k === 'marca' && s.m !== 'cenario').map(s => ({ m: s.m, g: s.g && s.g.k, w: s.w / __tc.Store.scene().cell })));
    return r;
  };
  const fecha = async rot => { const b = page.locator('.modal button', { hasText: rot || /Ninguém leva|Fechar/ }); if (await b.count()) await b.first().click(); await w(350); };
  let r = await cai({ k: 'circulo', r: 2, av: 1 }, [[14.5, 7.5]], 'circulo'); ok(r.length === 1 && r[0].m === 'cratera' && r[0].w === 4, 'o círculo: cratera do tamanho dele — ' + JSON.stringify(r)); ok(await page.locator('.modal .cm-pegos').count() === 1, 'a janela vem depois do efeito'); await fecha();
  await foto('circulo');
  r = await cai({ k: 'linha', r: 8, w: 2, av: 1, fxi: 'fogo' }, [[14.5, 7.9]], 'linha'); ok(r.length === 1 && r[0].m === 'queimado' && r[0].g === 'line', 'a linha de fogo: queima na forma da linha — ' + JSON.stringify(r)); await fecha(); await foto('linha');
  r = await cai({ k: 'linha', r: 20, w: 2, av: 1, fxi: 'gelo' }, [[14.5, 7.9]]); ok(r.length === 3 && r.every(x => x.m === 'gelo'), 'a linha comprida, em pedaços — ' + JSON.stringify(r)); await fecha();
  r = await cai({ k: 'cone', r: 5, ang: 90, av: 1 }, [[14.5, 8]], 'cone'); ok(r.length === 1 && r[0].m === 'corte' && r[0].g === 'cone', 'o cone: garras — ' + JSON.stringify(r)); await fecha();
  r = await cai({ k: 'rosca', r: 6, rin: 2, av: 1, fxi: 'fogo' }); ok(r.length === 1 && r[0].g === 'anel', 'o anel: o meio fica inteiro — ' + JSON.stringify(r)); await fecha(); await foto('rosca');
  r = await cai({ k: 'espalhar', r: 2, av: 1 }); ok(r.length === 2 && r.every(x => x.m === 'explosao'), 'espalhar: um em cada marcado — ' + JSON.stringify(r)); await fecha();
  r = await cai({ k: 'corrente', r: 6, av: 1 }, [[14.5, 7.5], [15.5, 9.5]]); ok(!r.length, 'a corrente que não arrebentou não faz nada — ' + JSON.stringify(r)); await fecha();
  r = await cai({ k: 'olhar', av: 1 }); ok(!r.length, 'o olhar espera a janela'); await page.check('#cm-on-0'); await fecha('Aplicar'); await w(700); ok(await ev(() => __tc.Store.scene().shapes.filter(s => s.m === 'psi').length) === 1, 'o olhar marca só quem olhou');
  r = await cai({ k: 'circulo', r: 2, av: 1, fxi: 'nada' }, [[14.5, 7.5]]); ok(!r.length, 'sem efeito: nada no chão'); await fecha();
  r = await cai({ k: 'mare', r: 2, av: 1 }, [[4, 4]]); ok(r.length === 1 && r[0].m === 'queimado', 'a lava queima onde nasce — ' + JSON.stringify(r)); await ev(() => __tc.Store.tx('x', () => { for (const e of __tc.Store.scene().effects.slice()) __tc.Store.del('effects', e.id); }));
  // o efeito de todos os golpes; o desligado
  await ev(id => __tc.Store.tx('x', () => __tc.Store.upd('tokens', id.b, { chefe: { seg: 10, fxp: 'gelo' } })), id); r = await cai({ k: 'cone', r: 5, ang: 90, av: 1 }, [[14.5, 8]]); ok(r[0] && r[0].m === 'gelo', 'o efeito de todos os golpes — ' + JSON.stringify(r)); await fecha();
  await ev(id => __tc.Store.tx('x', () => __tc.Store.upd('tokens', id.b, { chefe: { seg: 10, semImp: 1 } })), id); r = await cai({ k: 'cone', r: 5, ang: 90, av: 1 }, [[14.5, 8]]); ok(!r.length, 'desligado no chefe'); await fecha();
  // o golpe avisado cai com efeito e sem janela
  await ev(id => __tc.Store.tx('x', () => __tc.Store.upd('tokens', id.b, { chefe: { seg: 10, rot: ['Meteoro', 'Rugido'], rfx: { Meteoro: ['fogo', 2.5] }, entk: 'ceu', fu: { r: 99, txt: '' }, mec: [{ id: 'm1', k: 'circulo', r: 2, av: 1 }] } })), id); await limpa();
  await ev(id => { const T = __tc, S = T.Store, c = S.scene().cell; T.Chefe.marcar(S.get('tokens', id.b), 2); T.Chefe.clique({ x: 14 * c, y: 5 * c }); for (let i = 0; i < 4; i++) { T.Act.turnStep(1); if (!S.scene().effects.length) break; } }, id); await w(2400);
  ok(await ev(() => __tc.Store.scene().shapes.filter(s => s.m === 'cratera').length) === 1 && !await page.locator('.modal').count(), 'o golpe avisado cai com o efeito, sem janela');
  // o roteiro: com efeito, um clique
  await limpa(); await ev(id => { const T = __tc, c = T.Store.scene().cell; T.Chefe.proximoGolpe(T.Store.get('tokens', id.b)); T.Chefe.clique({ x: 14 * c, y: 5 * c }); }, id); await w(900); ok(await ev(() => __tc.Store.scene().shapes.some(s => s.m === 'queimado' && s.w === 5 * __tc.Store.scene().cell)), 'Próximo golpe: o clique solta o fogo 5 x 5');
  await ev(id => __tc.Chefe.proximoGolpe(__tc.Store.get('tokens', id.b)), id); ok(!await ev(() => __tc.ChefeMec.mirando()), 'o golpe sem efeito só mostra o texto');
  // a entrada, a fúria
  await limpa(); await ev(id => __tc.Store.tx('x', () => __tc.Store.upd('tokens', id.b, { hidden: true })), id); await ev(id => { const T = __tc; T.setSel ? T.setSel([{ c: 'tokens', id: id.b }]) : 0; }, id);
  const cx = await ev(id => { const T = __tc, k = T.Store.get('tokens', id.b), ch = T.ChefeFx.chegada(k); T.Store.tx('e', () => T.Store.upd('tokens', k.id, { hidden: false, ch })); T.ChefeFx.entrou(k.id); return ch.k; }, id); await w(1200); ok(cx === 'ceu' && await ev(() => __tc.Store.scene().shapes.some(s => s.m === 'cratera')), 'cai do céu e o chão racha');
  await limpa(); await ev(id => __tc.Chefe.furia(__tc.Store.get('tokens', id.b)), id); await w(900); ok(await ev(() => __tc.Store.scene().shapes.some(s => s.m === 'cratera')), 'a fúria racha o chão em volta');
  await limpa(); await ev(id => __tc.ChefeFx.magia(id.b, ''), id); await w(900); ok(await ev(() => __tc.Store.scene().shapes.filter(s => s.m === 'circulo').length) === 2, 'a magia que saiu cai em cada jogador');
  ok(await ev(id => { const p = __tc.Chefe.publico(__tc.Store.get('tokens', id.b)); return !('rfx' in p) && !('fxp' in p) && !('entk' in p) && !('mec' in p); }, id), 'os jogadores não recebem os efeitos do roteiro');
  // o cenário só reage dentro da forma
  const cen = await ev(async id => { const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell; const P = (x, y) => { const k = T.Props.novo(sc, 'caixote', x * c, y * c, 1, false); S.tx('p', () => S.add('tokens', k)); return k.id; }; const a = P(14, 8), b = P(14, 12); T.EfeitosMestre.lancar('fogo', 10 * c, 8.5 * c, { r: 8, f: 'line', w: 2, dir: 0 }); await new Promise(z => setTimeout(z, 900)); return [!!S.get('tokens', a).queimado, !!S.get('tokens', b).queimado]; }, id);
  ok(cen[0] && !cen[1], 'a caixa na linha queima; a de fora, não — ' + cen);
  const n0 = await ev(() => __tc.Marcas.restaurar(__tc.Store.scene())); ok(n0 >= 1, 'o Restaurar o cenário vale');
  // o editor
  await ev(id => __tc.ChefeMec.editor(__tc.Store.get('tokens', id.b)), id); await w(); await page.click('#cmp-golpes'); await w(200); await foto('ed-golpes'); await page.click('#cfx-r1'); await w(150); await page.locator('.cfx-g [data-ef="sombra"]').click(); await w(200);
  ok(await ev(id => JSON.stringify(__tc.Store.get('tokens', id.b).chefe.rfx.Rugido), id) === '["sombra",1.5]', 'o efeito no golpe do roteiro');
  await page.click('#cmp-mec'); await w(200); await page.click('#cfx-geral-bt'); await w(150); await page.locator('#cfx-geral [data-ef="fogo"]').click(); await w(200); await page.click('#cmi-ab-m1'); await w(200); ok(/Automático: Bola de fogo/.test(await page.locator('#cfx-m1-bt').innerText()), 'o automático segue o do chefe');
  await page.click('#cfx-m1-bt'); await w(150); await foto('ed-mec'); await page.locator('#cfx-m1 [data-ef="raio"]').click(); await w(200); ok(await ev(id => __tc.Store.get('tokens', id.b).chefe.mec[0].fxi, id) === 'raio', 'o efeito da mecânica');
  ok(await ev(() => { const m = document.querySelector('.modal'); return m.scrollWidth <= m.clientWidth + 1; }), 'a janela não estoura para os lados');
  const er = t.errs.filter(x => !/\[warning\]/.test(x)); ok(!er.length, 'sem erros: ' + er.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
