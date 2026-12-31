// Lote 542: no criador, a habilidade da Karê'mã pode pedir uma forma do caminho; as outras classes não veem a pergunta.
const { start, checker } = require('./lib'), { ok, end } = checker();
(async () => {
  const t = await start(), d = await t.device({ name: 'v', w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page, errs = []; P.on('pageerror', e => errs.push(e.message));
  const mb = (id, vin) => ({ id, m: id, nome: 'Corte ' + vin, tipo: 'Ativo', cat: 'classe', vin, desc: 'x', td: 'forca', sp: { m: 'alvo', al: 3, d: 1 } });
  await d.ctx.addInitScript(l => { if (!localStorage.getItem('tc:habBib')) localStorage.setItem('tc:habBib', JSON.stringify(l)); }, [mb('hm_a', "Karê'mã"), mb('hm_b', 'Mago')]);
  await P.goto(t.base + 'fichas/?habilidades', { waitUntil: 'load' }); await P.waitForTimeout(1500);
  const abre = async nome => { const l = P.locator('button', { hasText: 'Editar' }); if (!(await l.count())) for (const g of await P.locator('details:not([open]) > summary, [aria-expanded="false"]').all()) await g.click().catch(() => {}); await P.waitForTimeout(300); const t = await P.evaluate(n => { const b = [...document.querySelectorAll('button')].filter(x => /Editar|Mudar/.test(x.textContent)); const k = b.findIndex(x => { let p = x; for (let i = 0; i < 6 && p; i++) { p = p.parentElement; if (p && p.textContent.includes(n) && !p.textContent.includes('Corte Mago')) return true; } return false; }); if (k >= 0) b[k].click(); return [k, b.length, document.body.innerText.slice(0, 700)]; }, nome); if (t[0] < 0) console.log(JSON.stringify(t)); await P.waitForTimeout(500); for (const x of await P.locator('.wz-tela button', { hasText: 'Custo' }).all()) await x.click().catch(() => {}); await P.waitForTimeout(300); };
  await abre("Corte Karê'mã"); const k = P.locator('[data-wz="kv"]'); ok(await k.count() === 5, 'a pergunta da forma: ' + await k.count()); if (process.env.FOTOS) await P.screenshot({ path: process.env.FOTOS + '/fv.png' });
  if (await k.count()) { await P.locator('[data-wz="kv"][data-v="circulo"]').click(); await P.waitForTimeout(200); ok(await P.locator('[data-wz="kv"][data-v="circulo"]').getAttribute('aria-pressed') === 'true', 'escolhe círculo'); }
  ok(!errs.length, 'sem erros: ' + errs.slice(0, 2)); end(); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
