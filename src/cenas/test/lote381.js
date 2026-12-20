// Lote 381 (as Cenas): a invocação com as imagens dos bonecos — o 1º usa a 1ª imagem, o 2º a 2ª, e volta ao começo.
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t;
  let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
  const r = await page.evaluate(async () => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const a = T.newToken(sc, c * 20, c * 12, { name: 'Marionetista' }); S.tx('a', () => S.add('tokens', a));
    const I1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', I2 = I1.replace('AAAADUlEQVR42mP8', 'AAAADUlEQVR42mN8');
    const pl = { de: a.id, hab: { id: 'ed:bon', nome: 'Bonecos' }, sp: { m: 'ponto', inv: { nome: 'Boneco', cor: '#553388', vida: 10, tam: 1, n: 3, t: 3, imgs: [I1, I2] } }, x: c * 26, y: c * 12, area: null, alvos: [] };
    T.HabAcao.aplicar(pl, T.HabAcao.padrao(pl));
    const b = S.scene().tokens.filter(k => k.name === 'Boneco');
    const id1 = T.Assets.register(I1, 0, 0, 'token', 'Boneco').id, id2 = T.Assets.register(I2, 0, 0, 'token', 'Boneco').id, url = k => (k.img === id1 ? I1 : k.img === id2 ? I2 : '');
    const q = T.newToken(sc, c * 30, c * 12, { name: 'Mão' }); S.tx('q', () => S.add('tokens', q));
    const pq = { de: q.id, hab: { id: 'ed:ext', nome: 'Extra' }, sp: { m: 'ponto', inv: { nome: 'Extra', cor: '#553388', vida: 12, tam: 0.25, n: 1, t: 3 } }, x: c * 32, y: c * 12, area: null, alvos: [] }; T.HabAcao.aplicar(pq, T.HabAcao.padrao(pq));
    const ex = S.scene().tokens.find(k => k.name === 'Extra');
    // (lote 386) duas invocações de 1, com 3 imagens: cada uma sai com a seguinte
    const p2 = { de: q.id, hab: { id: 'ed:ext2', nome: 'Extra' }, sp: { m: 'ponto', inv: { nome: 'Ex2', cor: '#553388', vida: 12, tam: 1, n: 1, t: 3, imgs: [I1, I2, I1.replace('AAAADUlEQVR42mP8', 'AAAADUlEQVR42mM8')] } }, x: c * 34, y: c * 12, area: null, alvos: [] };
    T.HabAcao.aplicar(p2, T.HabAcao.padrao(p2)); T.HabAcao.aplicar(Object.assign({}, p2, { x: c * 36 }), T.HabAcao.padrao(p2));
    const e2 = S.scene().tokens.filter(k => k.name === 'Ex2').map(k => k.img);
    window.__e2 = e2.length === 2 && e2[0] !== e2[1];
    window.__hp = S.scene().tokens.find(k => k.name === 'Ex2').bars[0].n;
    return { quarto: ex && ex.size, n: b.length, ids: b.map(k => /^img_/.test(k.img || '')), imgs: b.map(k => (url(k) === I1 ? 1 : url(k) === I2 ? 2 : 0)) };
  });
  console.log(JSON.stringify(r));
  // o pedido do jogador: o mestre aceita a invocação com o endereço da imagem do Storage da mesa (e a Vida grande)
  const r2 = await page.evaluate(() => {
    const T = __tc, S = T.Store, sc = S.scene(), c = sc.cell;
    const d = T.newToken(sc, c * 5, c * 5, { name: 'Dono', owner: 'u_jog' }); S.tx('d', () => S.add('tokens', d));
    const url = 'https://kzvhiuhbnsfkmhhgvqlm.supabase.co/storage/v1/object/public/mesas/0d1b335c-449a-42db-977f-181efc38f3f9/img_abc123.webp';
    const v = { id: 'tk_inv1', name: 'Aragoto', x: c * 6, y: c * 5, size: 2, color: '#8a6fd1', img: 'img_xx', imgUrl: url, bars: [{ on: true, v: 52, m: 52 }], inv: { d: 5, de: d.id, dn: 2 }, notes: 'Ataque: Dano tier II' };
    const op = T.Proj.validar({ t: 'add', c: 'tokens', v }, 'u_jog', S.scene());
    const ruim = T.Proj.validar({ t: 'add', c: 'tokens', v: Object.assign({}, v, { id: 'tk_inv2', imgUrl: 'https://outro.site/x.webp' }) }, 'u_jog', S.scene());
    const id = T.Assets.register(url, 0, 0, 'token', 'Aragoto').id;
    return { img: op && op.v.img === id, vida: op && op.v.bars[0].m, tam: op && op.v.size, dn: op && op.v.inv.dn, ruim: ruim && ruim.v.img };
  });
  console.log(JSON.stringify(r2));
  ok(r2.img && r2.vida === 52 && r2.tam === 2 && r2.dn === 2, 'o mestre aceita o boneco do jogador com a imagem, a Vida e o dano');
  ok(!r2.ruim, 'endereço de fora da mesa não vira imagem');
  ok(await page.evaluate(() => window.__e2), 'duas invocações seguidas: cada uma com a imagem seguinte');
  ok(await page.evaluate(() => window.__hp) === 'HP', 'a barra do boneco se chama HP');
  ok(r.quarto === 0.25, 'o boneco de ¼ de tamanho: ' + r.quarto);
  ok(r.ids.every(Boolean), 'o token guarda o id da imagem (como as outras)');
  ok(r.n === 3 && JSON.stringify(r.imgs) === '[1,2,1]', 'cada boneco com a sua imagem (1, 2, e de novo a 1)');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
