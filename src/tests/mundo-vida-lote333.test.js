// Mapa-múndi, lote 347 (a partir do 333): caravanas de cidade em cidade, patrulhas, viajantes, contrabandistas na estrada esquecida e navios de porto a porto. Lote 333: a vida no mapa — navios no mar, carroças nas estradas, a espuma, a baleia, o calor do deserto, o
// sal, o fogo da guerra, os vaga-lumes e as folhas do outono. TC_SCRATCH=<pasta> guarda fotos.
const path = require('path');
const { start, checker } = require('./lib');
const { ok, end } = checker();
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t = await start();
  const dv = await t.device({ name: 'mundo-vida', w: 1366, h: 768 });
  const P = dv.page, F = P.mainFrame(), A = (fn, arg) => F.evaluate(fn, arg);
  const erros = []; P.on('pageerror', e => erros.push(e.message));
  const foto = async nome => { if (process.env.TC_SCRATCH) { require('fs').mkdirSync(path.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: path.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  try {
    await P.goto(t.base + 'mundo/?debug', { waitUntil: 'load' });
    await F.waitForFunction(() => window.__mundo && window.__mundo.App.pronto, null, { timeout: 15000 }); await espera(250);
    await F.fill('#vazio [data-k="vz:nome"]', 'Vida'); await F.click('#vazio [data-k="vz:papel"]'); await espera(400);
    await A(() => __mundo.App.mudar('pintar', m => {
      m.grade.tam = 40; m.grade.on = false; m.larg = 1400; m.alt = 1000;
      const novos = [['ee', 'Estrada esquecida', 'estradaEsquecida'], ['sa', 'Sal', 'sal'], ['md', 'Mar profundo', 'fundo'], ['ag', 'Água', 'ondas'], ['et', 'Estrada de terra', 'estradaTerra'], ['fl', 'Floresta', 'arvores'], ['de', 'Deserto', 'areia']];
      for (const [id, nome, tex] of novos) if (!m.terrenos.some(x => x.id === id)) m.terrenos.push({ id, nome, cor: '#888888', tex, custo: 10 });
      const hx = {};
      for (let r = 0; r < 24; r++) for (let c = 0; c < 34; c++) {
        const q = c - Math.floor(r / 2); let t0 = 'pl';
        if (c > 23) t0 = c > 27 ? 'md' : 'ag';
        else if (r === 12) t0 = 'et';
        else if (c === 8 && r !== 12) t0 = 'et';
        else if (c === 16 && r > 12 && r < 18) t0 = 'ee';
        else if (r < 6) t0 = 'fl';
        else if (r > 17) t0 = c < 12 ? 'de' : 'sa';
        hx[q + ',' + r] = t0;
      }
      m.hexes = hx;
      const cen = (q, r) => ({ x: m.grade.x + (m.grade.tam / Math.sqrt(3)) * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r), y: m.grade.y + (m.grade.tam / Math.sqrt(3)) * 1.5 * r });
      const mk = (id, ic, q, r) => Object.assign({ k: 'm', id, ic, nome: id, oculto: false }, cen(q, r));
      m.objs.push(mk('c1', 'cidade', 0 - 6, 12), mk('c2', 'cidade', 20 - 6, 12), mk('f1', 'forte', 8 - 2, 4), mk('p1', 'porto', 24 - 3, 6), mk('p2', 'porto', 24 - 10, 20));
      m.guerra = Object.assign({}, m.guerra, { hexes: { '5,8': 'd', '6,8': 'd', '10,9': 'c' } });
    }));
    await F.waitForFunction(() => { const c = document.querySelector('canvas.hex-desenho'); return c && c.dataset.pixel; }, null, { timeout: 20000 });
    await A(() => { const v = JSON.parse(localStorage.getItem('tinycats:mundo:painel') || '{}'); v.animar = true; localStorage.setItem('tinycats:mundo:painel', JSON.stringify(v)); });
    const conta = () => A(() => { const c = document.querySelector('canvas.fx-mundo'); if (!c || c.hidden) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; });
    // de dia
    await A(() => __mundo.App.mudar('dia', m => { m.cal.tempo = 3; })); await espera(1500);
    const vd = await A(() => { const V = window.__mundoFx.vida(); return V ? { pat: V.patrulhas.length, via: V.viajantes.length, con: V.contraband.length, nav: V.navios.length, car: V.carros.length, fundo: V.fundo.length, flo: V.floresta.length, q: V.quente.length, sal: V.sal.length } : null; });
    ok(vd && vd.pat > 0 && vd.con > 0 && vd.nav > 0 && vd.car > 0 && vd.fundo > 0 && vd.flo > 0 && vd.q > 0 && vd.sal > 0, 'acha navios, carroças, mar fundo, florestas, deserto e sal: ' + JSON.stringify(vd));
    const n1 = await conta(); ok(n1 > 0, 'de dia, os efeitos pintam (' + n1 + ' pontos)');
    await foto('l333-dia');
    await A(() => __mundo.App.mudar('noite', m => { m.cal.tempo = 9; })); await espera(1500);
    await foto('l333-noite');
    await P.mouse.move(600, 420); for (let i = 0; i < 2; i++) { await P.mouse.wheel(0, -300); await espera(80); } await espera(1500);
    await foto('l333-perto');
    ok(await conta() > 0, 'à noite pinta (vaga-lumes, fogo)');
    ok(!erros.length, 'sem erros: ' + erros.join(' | '));
  } catch (e) { ok(false, 'erro: ' + e.message); }
  await t.close(); end();
})();
