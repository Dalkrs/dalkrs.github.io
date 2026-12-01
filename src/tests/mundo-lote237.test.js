// Mapa-múndi, lote 237 (o mapa vivo): os lugares e os grupos em pixel, as pernas que trocam em viagem, a névoa que abre
// devagar (com o som) e o som de jogo ligado por padrão.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
async function passo(nome, fn) { try { await fn(); } catch (e) { ok(false, nome + ' — parou: ' + String((e && e.message) || e).split('\n')[0]); } }
(async () => {
  const t = await start();
  const dl = await t.device({ name: 'mundo-l237', w: 1400, h: 900 });
  dl.page.setDefaultTimeout(8000);
  const P = dl.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  await passo('o mapa', async () => {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Urgm'); await F.click('#vazio [data-k="vz:papel"]'); await espera(300);
    await A(() => {
      const { App, N } = __mundo;
      App.mudar('montar', m => {
        m.grade = Object.assign({}, m.grade, { tam: 50, x: 25, y: 25, on: true });
        Object.keys(N.ICONES).forEach((ic, i) => m.objs.push(Object.assign(N.objNovo('m', { x: 120 + (i % 7) * 110, y: 120 + Math.floor(i / 7) * 120, ic }), { id: 'm' + i, nome: N.ICONES[ic].nome })));
        m.objs.push(Object.assign(N.objNovo('t', { pts: [[150, 700], [700, 700]] }), { id: 'rt' }));
        m.objs.push(Object.assign(N.objNovo('g', { x: 150, y: 700, pt: 3, rota: 'rt' }), { id: 'g1', nome: 'Os Heróis', cor: '#5aa2ff' }));
        m.objs.push(Object.assign(N.objNovo('g', { x: 450, y: 820, pt: 3 }), { id: 'g2', nome: 'A patrulha', tipo: 'patrulha' }));
        m.objs.push(Object.assign(N.objNovo('g', { x: 650, y: 820, pt: 3 }), { id: 'g3', nome: 'A caravana', tipo: 'caravana', cor: '#3f9a5c' }));
      });
    });
    await espera(500);
  });
  await passo('os desenhos em pixel', async () => {
    const r = await A(() => ({ lugares: document.querySelectorAll('.mar-px .px-lugar').length, total: Object.keys(__mundo.N.ICONES).length, grupos: document.querySelectorAll('.gru-px').length, viaja: !!document.querySelector('[data-id="g1"].gru-px.em-viagem'), parado: !document.querySelector('[data-id="g2"].em-viagem'), caravana: !!document.querySelector('[data-id="g3"].gpx-caravana') }));
    ok(r.lugares === r.total, 'todos os lugares em pixel: ' + r.lugares + ' de ' + r.total);
    ok(r.grupos === 3 && r.caravana, 'os três grupos em pixel (o bando, a patrulha, a caravana)');
    ok(r.viaja && r.parado, 'o grupo com rota anda (as pernas trocam); o sem rota fica parado');
    const cor = await A(() => [...document.querySelectorAll('[data-id="g1"] .qa path')].map(p => p.getAttribute('fill')));
    ok(cor.includes('#5aa2ff'), 'o bando veste a cor do grupo');
    await foto('l237-pixel');
  });
  await passo('a névoa abre devagar', async () => {
    await A(() => { window.__sons = []; const t0 = TinySom.tocar; TinySom.tocar = q => { __sons.push(q); return t0(q); }; });
    await A(() => __mundo.App.mudar('névoa', m => { m.nevoa = { on: true, ops: [] }; })); await espera(300);
    await A(() => __mundo.App.mudar('abre', m => { m.nevoa.ops = m.nevoa.ops.concat([{ t: '+', x: 400, y: 400, r: 150 }]); })); await espera(200);
    const r = await A(() => ({ abre: document.querySelectorAll('.nev-abre').length, som: __sons.includes('revela') }));
    ok(r.abre === 1 && r.som, 'a clareira nova cresce (animada) e toca o som de mágica: ' + JSON.stringify(r));
    await espera(1700); await foto('l237-nevoa');
  });
  await passo('o som de jogo', async () => {
    const p = await A(() => TinySom.pref());
    ok(p.on === true && p.vol > 0 && p.vol <= 0.3, 'começa ligado, em volume baixo: ' + JSON.stringify(p));
    await A(() => TinySom.definir({ on: false }));
    ok(await A(() => TinySom.tocar('trofeu') === false), 'desligado, não toca');
    await A(() => TinySom.definir({ on: true }));
  });
  await t.close(); end();
})();
