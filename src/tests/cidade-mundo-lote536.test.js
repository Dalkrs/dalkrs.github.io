// Lote 536: o marcador do Mapa-múndi vira uma cidade planejada (o terreno, o rio e o mar do hexágono), de ponta a ponta.
const { start, checker } = require('./lib');
const { ok, end } = checker();
const j = JSON.stringify;
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const t = await start();
  const d = await t.device({ name: 'moldura', w: 1360, h: 880 });
  const P = d.page;
  P.setDefaultTimeout(8000);
  await P.goto(t.base + 'src/tests/vazio.html', { waitUntil: 'load' });
  // a "casca": responde ao olá sem mesa e guarda os pedidos de abrir outra aba
  await P.evaluate(() => {
    window.__irs = [];
    addEventListener('message', e => {
      const m = e.data && e.data.tinycats;
      if (!m) return;
      if (m.t === 'ola') e.source.postMessage({ tinycats: { t: 'estado', v: 4, mesa: null, papel: null, cargo: null, jogando: false, mestra: null, segredo: false, eu: null, campanha: null, campanhas: [], temCampanhas: false, membros: [] } }, location.origin);
      if (m.t === 'ir') window.__irs.push({ aba: m.aba, alvo: m.alvo });
    });
    const f = document.createElement('iframe'); f.src = '/mundo/?debug'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'; document.body.append(f);
  });
  let F = null;
  for (let i = 0; i < 80 && !F; i++) { F = P.frames().find(f => f !== P.mainFrame() && /\/mundo\//.test(f.url())) || null; if (!F) await espera(100); }
  await F.waitForFunction(() => window.__mundo && __mundo.App.pronto, null, { timeout: 15000 });
  ok(await F.evaluate(() => TC.ponte.naCasca && !__mundo.App.naMesa), '(o Mapa-múndi está na moldura, sem mesa)');
  if (await F.locator('#vazio [data-k="vz:nome"]').count()) { await F.fill('#vazio [data-k="vz:nome"]', 'Urgm'); await F.click('#vazio [data-k="vz:papel"]'); await espera(300); }

  const ids = await F.evaluate(() => {
    const { App, N } = __mundo, out = {}; if (!App.mapa) App.criarMapa('Teste da cidade');
    App.mudar('montar', m => {
      m.grade.tam = 40; m.cal.dia = 10; for (let q = 0; q < 14; q++) for (let r = -8; r < 16; r++) m.hexes[q + ',' + r] = q > 9 ? 'ag' : q > 6 ? 'de' : 'pl'; const c = (q, r) => N.centroHex(m, q, r);
      const mk = (nome, q, ic) => { const p = c(q, 4), o = { id: 'm' + q + ic, k: 'm', x: p.x != null ? p.x : p[0], y: p.y != null ? p.y : p[1], ic, nome }; m.objs.push(o); out[nome] = o.id; }; mk('Porto do Sal', 9, 'porto'); mk('Pedraclara', 3, 'cidade'); mk('Vila Fria', 1, 'vila');
      const p = q => { const z = c(3, q); return z.x != null ? [z.x, z.y] : z; }, a = p(4); m.objs.push({ id: 'rio1', k: 'l', estilo: 'rio', pts: [[a[0] - 200, a[1]], [a[0] + 200, a[1]]] });
    }); return out;
  });
  const pane = sel => F.locator('#pane ' + sel), selecionar = async id => { await F.evaluate(id => { __mundo.App.selecionar([]); __mundo.App.selecionar([id]); }, id); await espera(250); if (await F.locator('#tab-selecao').count()) { await F.click('#tab-selecao'); await espera(150); } }, pedidos = () => P.evaluate(() => window.__irs.splice(0));
  await selecionar(ids['Vila Fria']); ok(!(await pane('[data-k$=":planeja"]').count()), 'a vila não oferece a cidade grande');
  await selecionar(ids['Porto do Sal']); await pane('[data-k$=":planeja"]').click(); await espera(250); let l = await pedidos(); const A = l[0] && l[0].alvo; ok(A && A.cidade && A.cidade.te === 'areia' && A.cidade.mar === 'l' && A.cidade.nome === 'Porto do Sal' && /^cena_mundo_/.test(A.cena), 'o porto no deserto, com o mar a leste: ' + j(A));
  await selecionar(ids.Pedraclara); await pane('[data-k$=":planeja"]').click(); await espera(250); l = await pedidos(); const C = l[0] && l[0].alvo; ok(C && C.cidade.te === 'campo' && C.cidade.rio === 'lo' && !C.cidade.mar, 'no campo, com o rio que passa ali: ' + j(C));
  ok(await F.evaluate(id => { const o = __mundo.App.mapa.objs.find(z => z.id === id); return o.liga && o.liga.t === 'cena' && o.liga.id; }, ids.Pedraclara) === C.cena, 'o marcador ficou ligado'); ok(await pane('[data-k$=":planeja"]').count() === 1, 'fechou sem criar? O botão continua lá');
  // nas Cenas
  await P.evaluate(() => { const f = document.createElement('iframe'); f.id = 'cenasF'; f.src = '/cenas/?debug'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2'; document.body.append(f); }); let K = null; for (let i = 0; i < 100 && !K; i++) { K = P.frames().find(f => /\/cenas\//.test(f.url())) || null; if (!K) await espera(100); }
  await K.waitForFunction(() => window.__tc && __tc.Store && __tc.Store.S, null, { timeout: 20000 }); await espera(900); const manda = alvo => P.evaluate(alvo => document.getElementById('cenasF').contentWindow.postMessage({ tinycats: { t: 'alvo', alvo } }, location.origin), alvo);
  await manda(A); await K.locator('#cdd').waitFor({ timeout: 15000 }); let p = await K.evaluate(() => { const p = CidadeUI._p(); return [p.n, p.te, p.mar, p.W]; }); ok(j(p) === j(['Porto do Sal', 'areia', 'l', 12]), 'a janela abre preenchida: ' + j(p)); if (process.env.FOTOS) await P.screenshot({ path: process.env.FOTOS + '/mc-1.png' });
  await K.locator('#cdd-t-pequena').click(); await K.locator('#cdd-p4').click(); await K.locator('#cdd-criar').click(); await K.waitForFunction(id => __tc.Store.S.current === id && !!__tc.Store.scene().gm, A.cena, { timeout: 90000 }); ok(true, 'a cena nasceu com o id do marcador');
  await K.evaluate(() => { const o = __tc.Store.S.order.find(id => !__tc.Store.S.scenes[id].gm); __tc.UI.switchScene(o); }); await manda(A); await K.waitForFunction(id => __tc.Store.S.current === id, A.cena, { timeout: 9000 }); ok(!(await K.locator('.modal').count()), 'da próxima vez, o marcador só abre a cidade');
  end(); await t.stop();
})().catch(e => { console.error(e); process.exit(1); });
