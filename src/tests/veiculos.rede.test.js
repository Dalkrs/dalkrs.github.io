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
  const M = (await t.device({ name: 'mestre', w: 1366, h: 800, seed })).page, J = (await t.device({ name: 'dalmo', w: 1366, h: 800, seed })).page;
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
        m.objs.push(Object.assign(N.objNovo('g', { x: 200, y: 400, rota: 'rt', pt: 3, sigla: 'HER' }), { id: 'gher', nome: 'Os Heróis' }));
        out.mapa = m.id;
      });
      return out;
    });
    // a nave, com o grupo a bordo e o gasto ligado
    const nave = V.norm(Object.assign(V.novo('nave', 'Andorinha'), { id: 'vcand', gasta: true, gd: 10, grupo: { mapa: ids.mapa, g: 'gher' }, trip: ['pc_dain'] }));
    await M.evaluate(v => TC.dados.col('documentos').gravar('mundo:veic:' + v.id, { dados: v, vis: 'mesa' }), nave);
    ok(await ate(() => W.evaluate(() => { const g = __mundo.App.mapa.objs.find(o => o.id === 'gher'); return !!(g && g.veic && g.veic.pt === 9 && g.veic.gasta); })), 'o grupo embarca: no mapa, ele leva a nave (passo 9, gasto ligado)');
    await W.locator('#tempoMais').click(); await M.waitForTimeout(800);
    const g = await W.evaluate(() => __mundo.App.mapa.objs.find(o => o.id === 'gher'));
    ok(g.prog === 9, '+1 tempo: o grupo anda no passo da nave (9 cubos)');
    ok(await ate(async () => { const v = await doc(M, 'mundo:veic:vcand'); return v && v.barras[0].val === 99; }), 'e gasta: 1 tempo = um décimo do dia = 1 de combustível (100 → 99)');
    // quem joga
    await J.locator('#modo-mundo').click().catch(() => {}); await J.waitForTimeout(300);
    ok(await ate(async () => !(await J.locator('#tab-veiculos').isHidden())), 'quem joga vê a aba Veículos');
    await J.locator('#tab-veiculos').click(); let F = null;
    ok(await ate(async () => { F = quadro(J, /\/veiculos\//); return F && /ANDORINHA/i.test(await F.locator('#painel').innerText()); }), 'e a Andorinha, com as barras');
    ok(await F.locator('#acoes').isHidden() && await F.locator('[data-mexe], [data-cfg], [data-ferr]').count() === 0, 'sem criar, sem mexer nas barras, sem pintar');
    ok(await F.locator('[data-bon="pc_dain"] img').getAttribute('src') === 'https://exemplo.invalid/dain.png', '(lote 234) o boneco herda o retrato da ficha');
    // (lote 234) arrastar o boneco até o lugar
    const b0 = await F.locator('[data-bon="pc_dain"]').boundingBox(), c0 = await F.locator('.cel[data-x="10"][data-y="3"]').boundingBox();
    await J.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await J.mouse.down(); await J.mouse.move(c0.x + c0.width / 2, c0.y + c0.height / 2, { steps: 8 }); await J.mouse.up(); await J.waitForTimeout(600);
    ok(await ate(async () => { const d = await doc(J, 'mundo:veicpos:' + jog); return d && d.pos && d.pos.vcand && d.pos.vcand.pc_dain && d.pos.vcand.pc_dain[0] === 10; }), 'o Dalmo arrasta o boneco do Dain (no documento dele, mundo:veicpos)');
    await foto(J, 'l233-jogador');
    await M.locator('#tab-veiculos').click(); let FM = null;
    ok(await ate(async () => { FM = quadro(M, /\/veiculos\//); if (!FM) return false; const st = await FM.locator('[data-bon="pc_dain"]').getAttribute('style'); void st; return await FM.evaluate(() => { const b = document.querySelector('[data-bon="pc_dain"]'), cel = parseFloat(getComputedStyle(document.querySelector('[data-planta]')).getPropertyValue('--cel')); return !!b && Math.round(parseFloat(b.style.left) / cel) === 10; }); }), 'o mestre vê o boneco onde o Dalmo deixou');
    await foto(M, 'l233-mestre');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
