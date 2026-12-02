// (lote 246) A barra de turnos: o cartão grande de quem joga (nome, Vida, condições com as rodadas), quem já jogou
// apagado, a caveira de quem caiu, a divisória do fim da rodada, e clicar no retrato leva até o token.
const { open } = require('./lib');
(async () => {
  const t = await open(); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a); const w = ms => page.waitForTimeout(ms);
  let ok = 0, fail = 0; const chk = (c, m) => { if (c) ok++; else { fail++; console.log('FALHOU: ' + m); } };
  page.on('pageerror', e => console.log('PERR', e.message));
  const ids = await ev(() => {
    const { Store, newToken } = __tc, sc = Store.scene(), c = sc.cell;
    const mk = (n, x, v) => { const k = newToken(sc, c * x, c * 4, { name: n }); k.bars[0] = Object.assign({}, k.bars[0], { n: 'Vida', v, m: 40, on: true }); return k; };
    const a = mk('Ana', 3, 40), b = mk('Beto', 6, 0), d = mk('Caio', 30, 20);
    d.conds = ['fogo']; d.cinfo = { fogo: { d: 2 } };
    Store.tx('Criar', () => { Store.add('tokens', a); Store.add('tokens', b); Store.add('tokens', d); });
    return { a: a.id, b: b.id, d: d.id };
  });
  await ev(ids => { const { Act, Store } = __tc; Act.turnAdd([Store.get('tokens', ids.a), Store.get('tokens', ids.b), Store.get('tokens', ids.d)]); const tn = JSON.parse(JSON.stringify(Store.scene().turn));
    tn.list = tn.list.filter(e => [ids.a, ids.b, ids.d].includes(e.token)); tn.on = true; tn.round = 3; tn.cur = tn.list.find(e => e.token === ids.d).id; Store.tx('T', () => Store.scn({ turn: tn })); __tc.UI.refresh && __tc.UI.refresh(); }, ids);
  await w(400);
  const f = await ev(() => { const b = document.querySelector('#fila'); return { card: (b.querySelector('.fila-card') || {}).innerText || '', jogou: b.querySelectorAll('.fila-p.jogou').length, cav: b.querySelectorAll('.fila-cav').length, fim: (b.querySelector('.fila-fim') || {}).innerText || '', cb: (b.querySelector('.fila-c b') || {}).textContent }; });
  chk(/Caio/.test(f.card) && /20\/40/.test(f.card), 'o cartão grande da vez: nome e Vida: ' + JSON.stringify(f.card));
  chk(f.cb === '2', 'a condição mostra as rodadas que faltam (2)');
  chk(f.jogou === 2, 'quem já jogou nesta rodada fica apagado');
  chk(f.cav === 1, 'quem caiu (Vida 0) tem a caveira');
  chk(/Fim da rodada/i.test(f.fim) && /R4/.test(f.fim), 'a divisória: Fim da rodada → R4');
  if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/l246-fila.png', clip: { x: 0, y: 40, width: 900, height: 140 } });
  await page.locator('#fila .fila-p').first().click(); await w(300);
  chk((await ev(() => (__tc.App.sel || []).map(x => x.id).join())) === ids.a, 'clicar no retrato seleciona o token');
  // (lote 248) o lado: o do token (o mestre escolhe) e o da ficha, que vai ao jogador mesmo sem a ficha
  await ev(ids => { const { Store } = __tc; Store.tx('Lado', () => { Store.upd('tokens', ids.a, { lado: 'Aliado' }); Store.upd('tokens', ids.b, { lado: 'Neutro' }); }); __tc.UI.refresh && __tc.UI.refresh(); }, ids); await w(300);
  const cls = await ev(() => [...document.querySelectorAll('#fila .fila-p')].map(x => x.className));
  chk(/ali/.test(cls[0]) && /neu/.test(cls[1]), '(lote 248) o lado que o mestre põe: Aliado azul, Neutro cinza: ' + JSON.stringify(cls));
  const pub = await ev(id => { const { Store, Fichas, Proj } = __tc; Fichas.get = c => (c === 'cx' ? { ficha: { lado: 'Aliado' } } : null); const t = Object.assign({}, Store.get('tokens', id), { char: 'cx', lado: undefined }); const o = Proj.tokenPublico ? Proj.tokenPublico(t, new Set()) : null; return o && { lado: o.lado, char: o.char }; }, ids.d);
  chk(pub && pub.lado === 'Aliado' && pub.char === null, '(lote 248) para o jogador, o token do mestre leva o lado da ficha (sem a ficha): ' + JSON.stringify(pub));
  console.log(ok + ' verificações passaram' + (fail ? ', ' + fail + ' falharam' : ''));
  await t.close(); process.exit(fail ? 1 : 0);
})();
