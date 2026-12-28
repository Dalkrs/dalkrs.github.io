// Lote 514: a prévia de todos os geradores, no modo em pixel do site (window.__semPixelTeste = false): nada de só grama, nada de erro escondido.
// TUDO=1 clica também em cada opção de cada gerador (demora). SO=fortaleza,arena escolhe alguns.
const { open } = require('./lib'); let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }), { page } = t, erros = () => { const e = t.errs.filter(x => !/\[warning\]/.test(x)).map(x => x.split('\n').slice(0, 3).join(' ')); t.errs.length = 0; return e; };
  await page.evaluate(() => { window.__semPixelTeste = false; const P = __tc.Pixelizar, f = P.planoSeguro; P.planoSeguro = (p, q) => { const x = f(p, q); if (x.falhou) window.__falhou = (window.__falhou || 0) + 1; return x; }; });
  const med = () => page.evaluate(() => { const cv = [...document.querySelector('.modal').querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, s = new Set(); for (let i = 0; i < d.length; i += 28) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); const r = { cores: s.size, f: window.__falhou || 0 }; window.__falhou = 0; return r; });
  const ver = async nm => { const m = await med(), e = erros(); ok(m.cores >= 25 && !m.f && !e.length, `${nm}: ${JSON.stringify(m)} ${e.slice(0, 1)}`); };
  const ids = (await page.evaluate(() => __tc.Gerador.LUGARES.map(l => l.id))).filter(i => !process.env.SO || process.env.SO.split(',').includes(i)), OPS = '.modal .seg button, .modal .seg-b, .modal [role=radio], .modal [role=switch], .modal input[type=checkbox]';
  for (const id of ids) {
    await page.evaluate(async i => { __tc.UI.closeModal(); __tc.Gerador.abrir(i); await new Promise(z => setTimeout(z, 200)); }, id); await ver(id); await page.click('#ger-outro'); await page.waitForTimeout(80); await ver(id + ' (outro)');
    if (!process.env.TUDO) continue; console.log('·', id); const q = Math.min(150, await page.locator(OPS).count());
    for (let i = 0; i < q; i++) { let tx = ''; try { tx = await page.locator(OPS).nth(i).evaluate(e => { const s = (e.innerText || e.id || '').slice(0, 30); e.click(); return s; }, null, { timeout: 1500 }); await page.waitForTimeout(30); if (!(await page.locator('#ger-semente').count())) break; await ver(`${id} > ${tx}`); } catch (e) { /* a opção sumiu com a escolha anterior */ } }
  }
  // as marcas: a fortaleza mostra os guardas (vermelho) e as portas (azul)
  if (!process.env.SO) { await page.evaluate(async () => { __tc.UI.closeModal(); __tc.Gerador.abrir('fortaleza'); await new Promise(z => setTimeout(z, 200)); }); const m = await page.evaluate(() => { const cv = [...document.querySelector('.modal').querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let g = 0, p = 0; for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - 240) < 4 && Math.abs(d[i + 1] - 92) < 4 && Math.abs(d[i + 2] - 78) < 4) g++; if (Math.abs(d[i] - 127) < 4 && Math.abs(d[i + 1] - 209) < 4 && d[i + 2] > 250) p++; } return [g, p]; }); ok(m[0] > 30 && m[1] > 30, 'os guardas e as portas aparecem: ' + m); }
  console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
