// (lote 443) "Sem caminho" é sem caminho nenhum: nem os do hexágono do Mapa-múndi, nem os da rosa, nem os da situação.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; const errs = []; page.on('pageerror', e => errs.push(e.message));
  const HEX = { k: '0,0', q: 0, r: 0, orient: 'pe', ter: 'floresta', nome: 'Floresta', viz: { l: 'floresta', o: 'campo' }, rios: [], caminhos: [{ t: 'estrada', pts: [[0.3, 1], [0.45, 0.6], [0.75, 0]], ini: true, fim: true }] };
  const r = await page.evaluate(HEX => {
    const u = __tc, L = u.Gerador.LUGARES, E = u.Encontro, out = { ruins: [], erros: [], com: 0, vale: !!u.HexCena.valida(HEX) };
    const conta = (id, o, c) => { const l = L.find(x => x.id === id), st = Object.assign(l.padrao(), o); return l.gerar(st, Object.assign({ estilo: 'comum', trava: null }, c)); };
    for (const T of E.TERRENOS.concat(E.TERRENOS_LUGARES || [])) { if (T.id === 'estrada') continue;
      for (const s of T.sit) for (const seed of [1, 7]) for (const [nome, extra, c] of [['só', {}, {}], ['rosa', { t: Object.assign(u.Tracado.padrao(), { portoes: ['n', 's'] }) }, {}], ['hex', {}, { hex: HEX }], ['casa', { sozinha: 'casa' }, {}]]) {
        try { const p = E.gerar(Object.assign({}, { terreno: T.id, situacao: s[0], caminho: 'nenhum', tamanho: 'medio', chao: 2, mistura: 'muita', seed, estilo: 'comum' }, extra.t ? { portoes: ['n', 's'] } : null, extra.sozinha ? { sozinha: 'casa' } : null, c));
          if (p.caminhos.length) out.ruins.push([T.id, s[0], nome, seed].join('.'));
          if (!p.marcas || !p.marcas.chegada) { const q = E.gerar({ terreno: T.id, situacao: s[0], caminho: 'nenhum', seed, estilo: 'comum', chao: 2, marcas: true }); if (!q.marcas || !q.marcas.chegada) out.erros.push('sem chegada ' + T.id + '.' + s[0]); }
        } catch (e) { out.erros.push(T.id + '.' + s[0] + '.' + nome + ': ' + e.message); } } }
    const cam = c => E.gerar({ terreno: 'floresta', situacao: 'lagoa', caminho: c, tamanho: 'medio', chao: 2, mistura: 'muita', seed: 3, estilo: 'comum', hex: HEX });
    out.trilha = cam('trilha').caminhos.length; const s = cam('nenhum'); out.hexSem = [s.caminhos.length, s.hex && s.hex.camDoMapa, s.hex && s.hex.caminhos];
    const reg = c => u.Regiao.gerar({ bioma: 'floresta', agua: 'nenhuma', caminho: c, seed: 3, estilo: 'comum', hex: HEX }).caminhos.length; out.reg = [reg('estrada'), reg('nenhum')];
    return out;
  }, HEX);
  ok(r.vale, 'o hexágono do teste vale'); ok(!r.ruins.length, 'sem caminho em todas as situações: ' + r.ruins.join(' ')); ok(!r.erros.length, 'sem erro: ' + r.erros.slice(0, 5).join(' | '));
  ok(r.trilha > 0, 'com Trilha, os caminhos do mapa entram: ' + r.trilha); ok(JSON.stringify(r.hexSem) === '[0,false,0]', 'com o hexágono, sem caminho: ' + JSON.stringify(r.hexSem));
  ok(r.reg[0] > 0 && r.reg[1] === 0, 'a Região livre também: ' + r.reg);
  // a janela, como o Bruno usa: com o hexágono, a estrada; "Sem caminho", nada
  const w = ms => page.waitForTimeout(ms), G = () => page.evaluate(() => { const v = __tc.Gerador.vivo(), g = v && v.estado; return g && g.plano ? g.plano.caminhos.length : -1; });
  await page.evaluate(HEX => __tc.Gerador.abrir('encontro', { op: { terreno: 'floresta', situacao: 'lagoa', caminho: 'estrada' }, hex: HEX }), HEX); await w(1500);
  const bt = async x => { await page.locator('#enc-cam button, #enc-cam [role=radio]').filter({ hasText: x }).first().click(); await w(1200); };
  const a = await G(); if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/cam-com.png' });
  await bt('Sem caminho'); const b = await G(); if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/cam-sem.png' });
  ok(a > 0 && b === 0, 'na janela: com estrada ' + a + ', sem caminho ' + b); ok(await page.locator('#enc-sem-cam').count() === 1, 'o Traçado avisa que não entra estrada');
  ok(!errs.length, 'sem erros: ' + errs.join(' | '));
  console.log(fails ? fails + ' falharam de ' + n : n + ' verificações passaram'); await (t.close ? t.close() : t.browser && t.browser.close()); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
