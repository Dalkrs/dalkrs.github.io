// Lote 365-366: a magia em pixel (as auras e as que brilham também) e a caravana do grupo no Encontro.
const { open } = require('./lib.js');
(async () => {
  const { page, close, errs } = await open({});
  const ev = (f, a) => page.evaluate(f, a);
  let ok = 0, falhou = 0;
  const conf = (c, m) => { if (c) ok++; else { falhou++; console.log('FALHOU:', m); } };
  // 365: um efeito que brilha e uma aura desenham sem erro
  await ev(() => { const { Store } = __tc; const sc = Store.scene(); Store.add('effects', { id: 'ef1', fx: 'fogo', k: 'circ', x: sc.cell * 4, y: sc.cell * 4, r: 2, dir: 0, pow: 1, seed: 2 }); const t = sc.tokens.find(x => !x.prop); if (t) Store.upd('tokens', t.id, { auras: [{ r: 2, c: '#ffcc33', a: 0.2, pub: true }] }); });
  await page.waitForTimeout(500);
  conf(!errs.some(e => /pageerror/.test(e)), 'erro ao desenhar a magia em pixel: ' + errs.join(' | '));
  // 366: a caravana
  await ev(() => { const sc = __tc.Store.scene(); const ow = (sc.tokens.find(t => t.owner && t.owner !== '*') || {}).owner; sc.tokens.filter(t => !t.prop && /Dain|Astie|Kairo/.test(t.name)).forEach((t, i) => { t.char = 'pc' + i; t.owner = ow; }); });
  for (const modo of ['andando', 'parada']) {
    const r = await ev(async modo => {
      const { Encontro } = __tc;
      const p = Encontro.gerar({ terreno: 'estrada', situacao: 'curva', caminho: 'estrada', tamanho: 'medio', seed: 11, chao: 2, caravana: modo });
      const sc = await Encontro.criar(p, 'Caravana ' + modo, { pixel: true });
      const car = sc.tokens.find(t => t.prop === 'caravana' || t.prop === 'carrocaToldo');
      const grupo = sc.tokens.filter(t => t.char);
      const dentro = car ? grupo.filter(t => { const [w, h] = __tc.tokWH ? __tc.tokWH(car) : [car.fw, car.fh]; return t.x + sc.cell / 2 >= car.x && t.x + sc.cell / 2 <= car.x + w * sc.cell && t.y + sc.cell / 2 >= car.y && t.y + sc.cell / 2 <= car.y + h * sc.cell; }).length : 0;
      return { modo: p.caravana && p.caravana.modo, car: car && car.prop, grupo: grupo.length, dentro, fog: sc.tokens.some(t => t.prop === 'fogueira'), prev: Encontro.LUGAR.objetosPrevia(p).length };
    }, modo);
    conf(r.modo === modo, modo + ': o plano tem a caravana');
    conf(r.car === (modo === 'parada' ? 'carrocaToldo' : 'caravana'), modo + ': a carroça certa na cena');
    conf(r.grupo === 3, modo + ': o grupo (3) entrou: ' + r.grupo);
    if (modo === 'andando') conf(r.dentro === 3, 'andando: o grupo dentro da carroça: ' + r.dentro);
    else conf(r.fog, 'parada: a fogueira do acampamento');
    conf(r.prev >= 1, modo + ': a prévia mostra a caravana');
  }
  // sem caravana: nada muda
  const sem = await ev(() => { const p = __tc.Encontro.gerar({ terreno: 'estrada', situacao: 'curva', caminho: 'estrada', tamanho: 'medio', seed: 11, chao: 2 }); return !p.caravana; });
  conf(sem, 'sem caravana, o plano fica como era');
  conf(!errs.some(e => /pageerror/.test(e)), 'sem erros: ' + errs.join(' | '));
  console.log(`lote366: ${ok} ok, ${falhou} falhou`);
  await close();
  process.exit(falhou ? 1 : 0);
})();
