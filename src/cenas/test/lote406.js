// lote 406: as situações novas do encontro (emboscada, carroça destruída, acampamento saqueado, campo de batalha) e a
// masmorra sem telhado
const { open } = require('./lib');
(async () => {
  const t = await open({ w: 1366, h: 768 }); const { page } = t; let ok = 0; const falha = m => { console.error('FALHOU: ' + m); process.exitCode = 1; };
  for (const sit of ['emboscada', 'destruida', 'saqueado', 'batalha']) {
    const r = await page.evaluate(async sit => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'encontro'); T.App.opt.genAlturas = 'nenhum';
      const st = Object.assign(L.padrao(), { terreno: 'estrada', situacao: sit, caminho: 'estrada', tamanho: 'medio' });
      const p = L.gerar(st, { seed: 12, estilo: 'comum' });
      const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id);
      const props = {}; for (const tk of sc.tokens) if (tk.prop) props[tk.prop] = (props[tk.prop] || 0) + 1;
      const inim = sc.tokens.filter(tk => !tk.prop && tk.hidden).map(tk => tk.name);
      T.App.view.z = 0.9; const f = p.foco || [sc.cols / 2, sc.rows / 2]; T.Render.centerOn(f[0] * sc.cell, f[1] * sc.cell); T.Render.request();
      return { sit: p.sit, props, inim };
    }, sit);
    console.log(JSON.stringify(r));
    const quer = { emboscada: r.inim.length >= 3, destruida: r.props.carrocaQuebrada && r.props.cavaloMorto, saqueado: r.props.barracaRasgada && r.props.bauAberto, batalha: r.props.corpoCaido && r.props.armasCaidas }[sit];
    if (r.sit === sit && quer) ok++; else falha('situação ' + sit + ' incompleta');
    await page.waitForTimeout(1300); await page.screenshot({ path: `/tmp/scr/l406-${sit}.png`, clip: { x: 60, y: 60, width: 1000, height: 640 } });
  }
  // a masmorra: debaixo da terra (sem telhado), as salas especiais, as armadilhas e os olhos ocultos
  for (const tipo of ['pedra', 'cripta', 'caverna']) {
    const m = await page.evaluate(async tipo => {
      const T = __tc, L = T.Gerador.LUGARES.find(l => l.id === 'masmorra'), st = Object.assign(L.padrao(), { tipo });
      const p = L.gerar(st, { seed: 5, estilo: 'comum' }); const sc = await L.criar(p, 'x', { pixel: true, hora: 'dia', o: st }); T.UI.switchScene(sc.id);
      await new Promise(r => setTimeout(r, 300)); const cv = T.PixelMapa.canvasDe(T.Store.scene());
      return { sub: sc.px.sub, tetos: (cv._tetos || []).length, esp: Object.keys(p.especiais || {}), ocultos: sc.tokens.filter(t => t.hidden && /placaPressao|dardos|fossoEspetos|olhosEscuro/.test(t.prop || '')).length };
    }, tipo);
    console.log(tipo, JSON.stringify(m));
    if (m.sub && m.tetos === 0 && m.esp.includes('chefe') && m.ocultos >= 1) ok++; else falha('masmorra ' + tipo);
  }
  const errs = t.errs.filter(e => !/willReadFrequently/.test(e)); if (errs.length) falha('erros: ' + errs.slice(0, 3).join(' | '));
  console.log(ok + ' verificações passaram'); await t.close();
})();
