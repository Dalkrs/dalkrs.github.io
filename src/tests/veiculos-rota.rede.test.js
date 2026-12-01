// Lote 236: quem joga cria a rota do veículo dele no Mapa-múndi (dois cliques), descansa e apaga a rota dele.
// Veículos (lote 233), numa mesa (TC_LOCAL=… no banco local):
//   · o grupo do Mapa-múndi embarca (o veículo diz qual grupo): o Mapa-múndi do mestre põe o veículo no grupo;
//   · com o gasto ligado, andar gasta o combustível;
//   · quem joga vê o veículo, sem os botões do mestre, e move o boneco do próprio personagem (no documento dele).
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const V = require('../../tc/veiculos.js');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const seed = { 'tinycats:aba': 'jornal', 'tinycats-tour': '1' };
  const M = (await t.device({ name: 'mestre236', w: 1366, h: 800, seed })).page, J = (await t.device({ name: 'dalmo236', w: 1366, h: 800, seed })).page;
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const quadro = (P, re) => P.frames().find(f => re.test(f.url())) || null;
  const doc = (P, id) => P.evaluate(id => { const l = TC.dados.col('documentos').pegar(id); return l && !l.apagado ? l.dados : null; }, id);
  const foto = async (P, nome) => { if (process.env.TC_SCRATCH) { const pa = require('path'); require('fs').mkdirSync(pa.join(process.env.TC_SCRATCH, 'fotos'), { recursive: true }); await P.screenshot({ path: pa.join(process.env.TC_SCRATCH, 'fotos', nome + '.png') }); } };
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(M, c.mestre, c.senha);
  const nome = 'Veículos ' + Date.now().toString(36), cod = await criarMesaTela(M, nome);
  let apagada = false;
  try {
    await J.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, cod, 'Dalmo');
    const jog = await J.evaluate(() => TC.conta.usuario.id);
    await M.evaluate(id => TC.dados.col('personagens').gravar('pc_dain', { nome: 'Dain', ficha: { nome: 'Dain', img: 'https://exemplo.invalid/dain.png' }, skills: { arvores: [], pontos: {}, alocados: {} }, estado: {}, dono_id: id, vis: 'mesa', ordem: 0 }), jog);
    // o mapa, com o grupo numa estrada
    await M.locator('#modo-mundo').click().catch(() => {}); await M.waitForTimeout(300);
    await M.locator('#tab-mundo').click(); let W = null;
    ok(await ate(async () => { W = quadro(M, /\/mundo\//); return W && await W.evaluate(() => !!window.__mundo && __mundo.App.pronto && __mundo.App.papel === 'mestre'); }), '(o mestre abre o Mapa-múndi)');
    const ids = await W.evaluate(() => {
      const { App, N } = __mundo, out = {};
      App.criarMapa('Ilha');
      App.mudar('montar', m => {
        m.grade.tam = 40;
        m.objs.push(Object.assign(N.objNovo('t', { pts: [[200, 400], [1200, 400]] }), { id: 'rt', nome: 'Estrada' }));
        m.objs.push(Object.assign(N.objNovo('g', { x: 200, y: 400, rota: 'rt', pt: 3, sigla: 'HER' }), { id: 'gher', nome: 'Os Heróis', pcs: ['pc_dain'] }));
        out.mapa = m.id;
      });
      App.mostrarAosJogadores(App.mapa.id);
      return out;
    });
    const nave = V.norm(Object.assign(V.novo('nave', 'Andorinha'), { id: 'vcand', grupo: { mapa: ids.mapa, g: 'gher' } }));
    await M.evaluate(v => TC.dados.col('documentos').gravar('mundo:veic:' + v.id, { dados: v, vis: 'mesa' }), nave);
    ok(await ate(() => W.evaluate(() => { const g = __mundo.App.mapa.objs.find(o => o.id === 'gher'); return !!(g && g.veic); })), '(o grupo embarca na nave)');
    await M.waitForTimeout(1500);
    // quem joga abre o Mapa-múndi e escolhe o grupo
    await J.locator('#modo-mundo').click().catch(() => {}); await J.waitForTimeout(300);
    await J.locator('#tab-mundo').click(); let WJ = null;
    ok(await ate(async () => { WJ = quadro(J, /\/mundo\//); return WJ && await WJ.evaluate(() => !!window.__mundo && __mundo.App.pronto && !!__mundo.App.mapa && __mundo.App.mapa.objs.some(o => o.id === 'gher' && o.veic)); }, 30000), 'o Dalmo vê o grupo com a nave no mapa');
    await WJ.evaluate(() => __mundo.App.selecionar(['gher'])); await J.waitForTimeout(500);
    ok(await ate(async () => /a bordo/i.test(await WJ.locator('#pane').innerText())), 'no painel: "Você está a bordo"');
    ok(/duas vezes/.test(await WJ.evaluate(() => (document.querySelector('#dica') || {}).textContent || '')), 'a dica fala dos dois cliques');
    const pt = await WJ.evaluate(() => { const T = window.MundoTela, z = T.zoom, r = document.querySelector('#mundo').getBoundingClientRect(), pa = document.querySelector('#mundo').parentElement.getBoundingClientRect(); const g = __mundo.App.mapa.objs.find(o => o.id === 'gher'); const x = Math.min(r.left + (g.x + 300) * z, pa.right - 40), y = Math.min(r.top + (g.y + 250) * z, pa.bottom - 40); return [x, y]; });
    const fr = await J.evaluate(() => { const f = [...document.querySelectorAll('iframe')].find(x => /\/mundo\//.test(x.src) && x.offsetParent); const r = f.getBoundingClientRect(); return [r.left, r.top]; });
    await J.mouse.click(fr[0] + pt[0], fr[1] + pt[1]); await J.waitForTimeout(150); await J.mouse.click(fr[0] + pt[0], fr[1] + pt[1]);
    ok(await ate(() => W.evaluate(j => { const m = __mundo.App.mapa, g = m.objs.find(o => o.id === 'gher'), r = g && g.rota ? m.objs.find(o => o.id === g.rota) : null; return !!(r && r.auto && r.por === j); }, jog)), 'dois cliques do Dalmo: o mapa do mestre cria a rota, marcada como dele');
    ok(await ate(() => WJ.evaluate(() => { const m = __mundo.App.mapa, g = m.objs.find(o => o.id === 'gher'); return !!(g && g.rota && m.objs.some(o => o.id === g.rota)); })), 'e o Dalmo vê a rota');
    await foto(J, 'l236-jogador-rota');
    ok(await ate(async () => (await WJ.locator('#pane [data-k="ler:acampa"]').count()) === 1), 'o botão Descansar aparece para o Dalmo');
    await WJ.locator('#pane [data-k="ler:acampa"]').click();
    ok(await ate(() => W.evaluate(() => { const g = __mundo.App.mapa.objs.find(o => o.id === 'gher'); return !!(g.pausado && g.acampado); })), 'Descansar: o grupo acampa no mapa do mestre');
    ok(await ate(async () => { await WJ.evaluate(() => __mundo.App.selecionar(['gher'])); return (await WJ.locator('#pane [data-k="ler:apagar-rota"]').count()) === 1; }), 'o botão "Apagar minha rota"');
    await WJ.locator('#pane [data-k="ler:apagar-rota"]').click();
    ok(await ate(() => W.evaluate(() => { const m = __mundo.App.mapa, g = m.objs.find(o => o.id === 'gher'); return !g.rota && !m.objs.some(o => o.k === 't' && o.auto); })), 'apagou: a rota do Dalmo sumiu');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
