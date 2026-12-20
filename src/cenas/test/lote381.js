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
    return { n: b.length, ids: b.map(k => /^img_/.test(k.img || '')), imgs: b.map(k => (url(k) === I1 ? 1 : url(k) === I2 ? 2 : 0)) };
  });
  console.log(JSON.stringify(r));
  ok(r.ids.every(Boolean), 'o token guarda o id da imagem (como as outras)');
  ok(r.n === 3 && JSON.stringify(r.imgs) === '[1,2,1]', 'cada boneco com a sua imagem (1, 2, e de novo a 1)');
  { const er = t.errs.filter(x => !/\[warning\]/.test(x)); if (er.length) { fails += er.length; console.log(er.join('\n')); } }
  await t.close(); console.log(fails ? fails + ' de ' + n + ' FALHARAM' : n + ' verificações passaram'); process.exit(fails ? 1 : 0);
})();
