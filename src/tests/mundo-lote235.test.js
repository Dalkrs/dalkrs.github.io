// Mapa-múndi, lote 235: o grupo a bordo vira o desenho do veículo (a nave com sombra), o clique no mapa com o grupo
// escolhido cria a rota mais rápida, "Descansar aqui" acampa, e na chegada da rota de clique o mestre pode apagá-la.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
async function passo(nome, fn) { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } }
(async () => {
  const t = await start();
  const dl = await t.device({ name: 'mundo-l235', w: 1400, h: 900 });
  dl.page.setDefaultTimeout(8000);
  const P = dl.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  const naTela = (x, y) => A(([x, y]) => { const T = window.MundoTela, z = T.zoom, r = document.querySelector('#mundo').getBoundingClientRect(); return [r.left + x * z, r.top + y * z]; }, [x, y]);
  await passo('o mapa', async () => {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Urgm'); await F.click('#vazio [data-k="vz:papel"]'); await espera(300);
    await A(() => {
      const { App, N } = __mundo;
      App.mudar('montar', m => {
        m.grade = Object.assign({}, m.grade, { tam: 50, x: 25, y: 25, on: true });
        for (let x = 600; x <= 700; x += 10) for (let y = 0; y <= 900; y += 10) { const h = N.hexDe(m, x, y); m.hexes[h.q + ',' + h.r] = 'mo'; }
        m.objs.push(Object.assign(N.objNovo('g', { x: 300, y: 400, pt: 3 }), { id: 'gc', nome: 'Den', veic: { id: 'v1', nome: 'Ventania', tipo: 'carroca', pt: 5, ter: { mo: 40 } } }));
        m.objs.push(Object.assign(N.objNovo('g', { x: 300, y: 1100, pt: 3 }), { id: 'gn', nome: 'Céu', veic: { id: 'v2', nome: 'Andorinha', tipo: 'nave', pt: 9, ter: { mo: 5 } } }));
      });
    });
    await espera(500);
  });
  await passo('o ícone do veículo', async () => {
    const r = await A(() => ({ car: !!document.querySelector('[data-id="gc"].veic-carroca .veic-spr rect, .veic-carroca .veic-spr rect'), nave: !!document.querySelector('.veic-nave .veic-sombra'), base: document.querySelectorAll('.gru-veic .grupo-base').length }));
    ok(r.car && r.nave && r.base === 0, 'a carroça e a nave aparecem desenhadas (a nave com a sombra), sem o token redondo: ' + JSON.stringify(r));
    await foto('l235-icones');
  });
  await passo('a rota de clique', async () => {
    await A(() => __mundo.App.selecionar(['gc'])); await espera(200);
    const dica = await A(() => (document.querySelector('#dica') || {}).textContent || '');
    ok(/criar a rota/.test(dica), 'a dica diz que o clique cria a rota: ' + dica);
    const [x, y] = await naTela(1100, 400);
    await P.mouse.click(x, y); await espera(500);
    const g = await A(() => { const m = __mundo.App.mapa, g = m.objs.find(o => o.id === 'gc'), r = m.objs.find(o => o.id === g.rota); return { rota: !!r, auto: r && r.auto, pts: r && r.pts.length, sobe: r && r.pts.some(p => p[1] > 900) }; });
    ok(g.rota && g.auto && g.pts >= 2, 'a rota nasceu, marcada como de clique: ' + JSON.stringify(g));
    ok(g.sobe, 'de carroça (montanha custa 40), a rota dá a volta pela brecha');
    await foto('l235-rota');
    await A(() => __mundo.App.selecionar(['gn'])); await espera(200);
    const [x2, y2] = await naTela(1100, 1100);
    await P.mouse.click(x2, y2); await espera(500);
    const n = await A(() => { const m = __mundo.App.mapa, g = m.objs.find(o => o.id === 'gn'); return { rota: !!g.rota, viaja: !!document.querySelector('.veic-nave.em-viagem') }; });
    ok(n.rota && n.viaja, 'a nave também ganha rota e fica "em viagem" (anima): ' + JSON.stringify(n));
  });
  await passo('descansar', async () => {
    await A(() => __mundo.App.selecionar(['gc'])); await espera(300);
    const b = F.locator('#pane [data-k="o:gc:acampa"]');
    ok(await b.count() === 1 && /Descansar/.test(await b.textContent()), 'o botão "Descansar aqui" no painel do grupo');
    await b.click(); await espera(300);
    const a = await A(() => { const g = __mundo.App.mapa.objs.find(o => o.id === 'gc'); return { p: g.pausado, a: g.acampado, ico: !!document.querySelector('.acampa') }; });
    ok(a.p && a.a && a.ico, 'acampou: parado, com a barraca no ícone: ' + JSON.stringify(a));
    await foto('l235-acampa');
    await F.locator('#pane [data-k="o:gc:acampa"]').click(); await espera(300);
    const s = await A(() => { const g = __mundo.App.mapa.objs.find(o => o.id === 'gc'); return !g.pausado && !g.acampado; });
    ok(s, '"Seguir viagem" desmonta o acampamento');
  });
  await passo('sem combustível', async () => {
    await A(() => __mundo.App.mudar('vazio', m => { m.objs.find(o => o.id === 'gn').veic.vazio = 'Combustível'; })); await espera(300);
    ok(await A(() => !!document.querySelector('.veic-vazio') && !document.querySelector('.veic-nave.em-viagem')), 'sem combustível: o aviso "!" e a nave parada');
  });
  await t.close(); end();
})();
