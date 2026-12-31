// Lote 541: o volume dos efeitos — para mestre e jogador, baixa o som de verdade (depois do compressor), guarda no aparelho e não mexe nos avisos.
const { start, checker } = require('./lib'), { ok, end } = checker(), F = process.env.FOTOS;
(async () => {
  const t = await start(), d = await t.device({ name: 'som', w: 1366, h: 768, seed: { 'tinycats-tour': '1' } }), P = d.page, w = ms => P.waitForTimeout(ms), E = (f, a) => P.evaluate(f, a); const erros = []; P.on('pageerror', e => erros.push(e.message));
  await P.goto(t.base + 'cenas/?debug&fora', { waitUntil: 'load' }); await P.waitForFunction(() => window.__tc && __tc.Store.scene());
  ok(await E(() => VolEf.valor() === 100 && VolEf.ganho() === 1), 'começa como era antes');
  await P.locator('#somEfBtn').click(); await w(200); ok(await P.locator('#somef').isVisible(), 'o alto-falante abre o volume'); await P.locator('#somef-25').click(); await w(400);
  const v = await E(() => [VolEf.valor(), document.getElementById('somef-n').textContent, document.getElementById('somef-vol').value, +VolEf.ganho().toFixed(3), Som.volumeAvisos()]); ok(v[0] === 25 && v[1] === '25%' && v[2] === '25' && v[3] < 0.12 && v[4] === 70, 'Baixo: ' + JSON.stringify(v)); if (F) await P.screenshot({ path: F + '/som541.png' });
  // o som medido no fim do caminho: baixo é bem mais baixo que alto; mudo é silêncio
  const mede = n => E(async n => { VolEf.define(n); const a = new OfflineAudioContext(1, 22050, 44100), o = a.createOscillator(); o.connect(VolEf.saida(a)); o.start(); const b = (await a.startRendering()).getChannelData(0); let s = 0; for (let i = 8000; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / (b.length - 8000)); }, n);
  const m = [await mede(100), await mede(50), await mede(25), await mede(0)]; ok(m[0] > 0.6 && m[1] < m[0] * 0.4 && m[2] < m[0] * 0.15 && m[3] === 0, 'medido: ' + m.map(x => x.toFixed(3)));
  await P.locator('#somef-0').click(); await P.mouse.click(600, 500); await w(200); ok(!(await P.locator('#somef').count()), 'clicar fora fecha'); await P.reload({ waitUntil: 'load' }); await P.waitForFunction(() => window.__tc && __tc.Store.scene()); ok(await E(() => VolEf.valor() === 0), 'fica guardado');
  ok(await E(() => { Som.momento('tremor'); Som.momento('estalo'); Ataque.som && Ataque.som('corte'); return true; }) && !erros.length, 'sem erros: ' + erros.slice(0, 2)); end(); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
