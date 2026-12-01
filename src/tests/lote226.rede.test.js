// Lote 226, numa mesa (TC_LOCAL=… no banco local): o aviso vermelho para quem mestra (as habilidades mudaram).
//   · o mestre vê o aviso grande ao abrir o site; "Li e entendi" fecha e não volta (neste aparelho);
//   · quem joga não vê.
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const { page: M } = await t.device({ name: 'mestre', w: 1300, h: 850, avisoMestre: true, lembretes: true, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1' } });
  const { page: A } = await t.device({ name: 'dalmo', w: 1200, h: 800, avisoMestre: true, lembretes: true, seed: { 'tinycats:aba': 'jornal', 'tinycats-tour': '1' } });
  const ate = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* */ } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 300)); } };
  const K = 'tinycats:aviso-mestre:habilidades-226';
  await M.goto(t.base + '?debug', { waitUntil: 'load' }); await M.evaluate(k => localStorage.setItem(k, '1'), K); await loginTela(M, c.mestre, c.senha);
  const nome = 'Aviso 226 ' + Date.now().toString(36), cod = await criarMesaTela(M, nome);
  await M.evaluate(k => localStorage.removeItem(k), K); await M.reload({ waitUntil: 'load' });
  let apagada = false;
  try {
    ok(await ate(() => M.locator('#aviso-mestre').isVisible()), 'o mestre vê o aviso vermelho');
    ok(/as habilidades mudaram/i.test(await M.locator('#aviso-mestre').innerText()) && await M.locator('#aviso-mestre li').count() >= 5, 'com o título e os pontos');
    if (process.env.TC_SCRATCH) await M.screenshot({ path: process.env.TC_SCRATCH + '/l226-aviso.png' });
    await M.locator('#aviso-mestre-ok').click(); await M.waitForTimeout(300);
    ok(await M.locator('#aviso-mestre').count() === 0, '"Li e entendi" fecha');
    await M.reload({ waitUntil: 'load' }); await M.waitForTimeout(4000);
    ok(await M.locator('#aviso-mestre').count() === 0, 'e não volta neste aparelho');
    await A.goto(t.base + '?debug', { waitUntil: 'load' }); await loginTela(A, c.jog1, c.senha); await entrarMesaTela(A, cod, 'Dalmo'); await A.waitForTimeout(3000);
    ok(await A.locator('#aviso-mestre').count() === 0, 'quem joga não vê');
    await apagarMesaTela(M, nome); apagada = true;
  } finally { if (!apagada) { try { await apagarMesaTela(M, nome); } catch (e) { /* */ } } }
  await t.close(); end();
})();
