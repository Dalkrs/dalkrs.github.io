// (lote 431) Poucos bichos, nunca dentro de casa nem de barraca; a barraca é um objeto só (nem desenho, nem em dobro), também ao
// continuar o mapa; e a aba Cena escolhe Todos, Poucos ou Nenhum bicho.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ arredores: true, w: 1366, h: 768 }); const { page } = t; const errs = []; page.on('pageerror', e => errs.push(e.message)); const ev = (f, a) => page.evaluate(f, a);
  await ev(() => { window.__semPixelTeste = false; __tc.App.opt.genArr = 'nenhum'; window.__ce = async (id, seed, op) => { const L = __tc.Gerador.LUGARES.find(l => l.id === id), st = Object.assign(L.padrao(), op || {}), p = L.gerar(st, { estilo: 'comum', seed, trava: null, base: null }); return { p, sc: await L.criar(p, 'C', { pixel: true, hora: 'dia', op: st, o: L.opcoesDe(st) }) }; }; });
  const casos = [['cidade', {}, 3], ['vila', {}, 4], ['tribo', {}, 4], ['porto', {}, 4], ['regiao', {}, 4], ['regiao', { bioma: 'campo' }, 4], ['regiao', { bioma: 'floresta', sozinha: 'acampamento' }, 2], ['regiao', { bioma: 'campo', sozinha: 'casa' }, 4], ['encontro', { terreno: 'floresta', situacao: 'acampamento' }, 3], ['masmorra', {}, 2], ['acampamento', {}, 4], ['mansao', {}, 4], ['castelo', {}, 4]];
  let soma = 0;
  for (const [id, op, max] of casos) for (const seed of [1, 2, 3, 4]) {
    const r = await ev(async ([id, op, seed]) => { const { p, sc } = await window.__ce(id, seed, op), c = sc.cell, B = sc.px.o.filter(q => q[0] === 'bicho');
      const tendas = sc.tokens.filter(k => /^barraca/.test(k.prop || '')).map(k => [k.x / c, k.y / c, k.x / c + (k.size || 2), k.y / c + (k.size || 2)]), mx = tendas.map(q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]);
      const cob = (id === 'masmorra' ? [] : tendas.concat([].concat(p.predios || [], p.casas || [], p.salas || []).filter(k => k.w).map(k => [k.x, k.y, k.x + k.w, k.y + k.h])));
      return { n: B.length, dentro: B.filter(b => cob.some(q => b[1] > q[0] && b[1] < q[2] && b[2] > q[1] && b[2] < q[3])).map(b => b[3]), s: sc.px.o.filter(q => q[0] === 's').length, dobro: mx.some((a, i) => mx.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.8)), tendas: tendas.length }; }, [id, op, seed]);
    soma += r.n; const tag = id + ' ' + JSON.stringify(op) + ' ' + seed + ': ' + JSON.stringify(r);
    ok(r.n <= max, 'poucos bichos — ' + tag); ok(!r.dentro.length, 'nenhum bicho dentro — ' + tag); ok(!r.s && !r.dobro, 'barraca é um objeto só — ' + tag);
    if (op.sozinha === 'acampamento') ok(r.tendas >= 2 && r.tendas <= 3, 'o acampamento tem as barracas dele — ' + tag);
  }
  ok(soma > 15, 'mas ainda há bichos — ' + soma);
  // continuar o mapa com um acampamento, a partir de uma cena antiga com a barraca em dobro
  const co = await ev(async () => { const { sc } = await window.__ce('regiao', 7, { bioma: 'floresta', sozinha: 'acampamento' }), c = sc.cell; const b = sc.tokens.filter(k => k.prop === 'barraca'); sc.px.o.push(['s', b[0].x / c, b[0].y / c + 0.3, 2, 1.4, 1]); const G = __tc.Gerador; const out = G ? await G.preparar(sc, 'l', { conteudo: 'acampamento', seed: 5 }) : null; return out ? { antes: b.length, s: out.px.o.filter(q => q[0] === 's').length, depois: out.tokens.filter(k => /^barraca/.test(k.prop || '')).length } : 'sem Continuar: ' + Object.keys(__tc).filter(k => /ontinu|mend/.test(k)); });
  ok(co.s === 0 && co.depois >= co.antes + 2 && co.depois <= co.antes + 3, 'o mapa ampliado: cada barraca uma vez, como objeto — ' + JSON.stringify(co));
  // o que aparece: Todos, Poucos, Nenhum; o cavalo na barraca some, o posto à mão fica
  const de = await ev(async () => { const { sc } = await window.__ce('regiao', 7, { bioma: 'campo' }), c = sc.cell; sc.tokens.push(__tc.Props.novo(sc, 'barraca', 10 * c, 10 * c, 2, false)); const conta = (lista, bic) => { let k = 0; const ctx = { imageSmoothingEnabled: true, beginPath() {}, ellipse() {}, fill() {}, drawImage() { k++; } }; __tc.Bichos.desenhar(ctx, { bichos: lista, S: 16 }, 1, 0, () => true, Object.assign({}, sc, { px: Object.assign({}, sc.px, { bic }) }), []); return k; };
    const L = Array.from({ length: 8 }, (_, i) => [20 * 16 + i * 40, 20 * 16, ['bicho', 20 + i * 2.5, 20, 'ovelha', 0, 0]]), na = [[11 * 16, 11 * 16, ['bicho', 11, 11, 'cavalo', 0, 0]]], mao = [[11 * 16, 11 * 16, ['bicho', 11, 11, 'cavalo', 0, 0, null, 1]]]; return [conta(L), conta(L, 'poucos'), conta(L, 'nenhum'), conta(na), conta(mao, 'nenhum')]; });
  ok(JSON.stringify(de) === '[8,2,0,0,1]', 'Todos 8, Poucos 2, Nenhum 0; na barraca 0; o posto à mão 1 — ' + JSON.stringify(de));
  ok(!errs.length, errs.slice(0, 3).join(' | ')); console.log(fails ? `${fails} de ${n} falharam` : `tudo certo (${n})`); await t.close(); process.exit(fails ? 1 : 0);
})();
