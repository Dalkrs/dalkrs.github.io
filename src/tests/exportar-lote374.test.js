// Lote 374: o título com dois-pontos nas rolagens (/r, /f, /t e a rápida) e exportar rolagens para o caderno do mestre.
const { start, checker } = require('./lib');
const { ok, end } = checker();
(async () => {
  const t = await start();
  const { page: P } = await t.device({ name: 'exp374', w: 1300, h: 850 });
  const w = ms => P.waitForTimeout(ms);
  const E = (fn, a) => P.evaluate(fn, a);
  await P.goto(t.base + 'versao.json'); await w(100);
  await E(() => { document.documentElement.innerHTML = '<head></head><body><button id="bt">Notas</button><aside id="painel" hidden style="width:420px;height:700px;display:flex;flex-direction:column"></aside></body>'; });
  await P.addScriptTag({ url: t.base + 'tc/notas.js' });
  const mk = cargo => E(c => {
    const ouv = {}, emit = (ev, ...a) => (ouv[ev] || []).forEach(f => f(...a));
    const docs = new Map(); window.__docs = docs;
    const dados = { on: (ev, f) => (ouv[ev] = ouv[ev] || []).push(f), col: () => ({ pronta: Promise.resolve(), todas: () => [...docs.values()], pegar: id => docs.get(id) || null,
      gravar: (id, x) => { docs.set(id, Object.assign({ id }, docs.get(id) || {}, x)); emit('muda', 'documentos', docs.get(id), 'local'); }, apagar: id => docs.delete(id) }) };
    const mesas = { atual: { id: 'm1', cargo: c, papel: c, campanhas: [] }, on: () => {}, campanha: () => null };
    window.__api = TC.notas.iniciar({ mesas, dados, toast: () => {}, confirmar: () => {}, botao: document.getElementById('bt'), painel: document.getElementById('painel'),
      guarda: { ler: () => null, gravar: () => {} }, ir: () => {}, indice: () => Promise.resolve([]), buscar: () => [] });
  }, cargo);
  await mk('mestre'); await w(100);
  const r = await E(() => {
    const a = window.__api;
    const id = a.exportar([{ hora: '14:05', texto: 'Gêmeos — Bruno: 11 · 2d6+3: 4, 4 +3' }, { hora: '14:06', texto: '<b>x</b>' }], { novo: 'Linhagens' });
    const caps = a.capitulosMeus();
    const id2 = a.exportar([{ hora: '14:10', texto: 'Linhagem — Bruno: 3' }], id);
    const doc = window.__docs.get(id);
    return { id, id2, caps, html: doc && doc.dados ? doc.dados.html : (doc && doc.html), t: doc && doc.dados ? doc.dados.t : null };
  });
  ok(r.id && r.id === r.id2, 'cria o capítulo novo e depois exporta no mesmo: ' + JSON.stringify([r.id, r.id2]));
  ok(r.caps.some(c => c.id === r.id && c.t === 'Linhagens'), 'o capítulo aparece na lista para escolher');
  ok(/Gêmeos/.test(r.html) && /Linhagem — Bruno: 3/.test(r.html) && (r.html.match(/<h4>Rolagens/g) || []).length === 2, 'as rolagens vão para o fim, com o título da data: ' + r.html);
  ok((r.html.match(/<hr>/g) || []).length === 2, 'um risco entre as rolagens e um antes da exportação seguinte: ' + (r.html.match(/<hr>/g) || []).length);
  ok(await E(() => TC.notas.limpar('<p>a</p><hr><p>b</p>') === '<p>a</p><hr><p>b</p>'), 'o risco passa pelo limpar');
  ok(!/<b>x<\/b>/.test(r.html) && /&lt;b&gt;x/.test(r.html), 'o texto da rolagem é escapado');
  ok(await E(() => window.__api.exportar([], { novo: 'x' }) === null), 'sem linhas: nada');
  const r3 = await E(() => { const id = window.__api.exportar([{ hora: '1', texto: 'R1', rol: true }, { hora: '2', texto: 'T1', rol: false }, { hora: '3', texto: 'T2', rol: false }, { hora: '4', texto: 'R2', rol: true }, { hora: '5', texto: 'T3', rol: false }], { novo: 'Mix' }); const d = window.__docs.get(id); return (d.dados || d).html; });
  ok(/R1<\/p><p><b>2<\/b> T1<\/p><p><b>3<\/b> T2<\/p><hr><p><b>4<\/b> R2<\/p><p><b>5<\/b> T3/.test(r3) && (r3.match(/<hr>/g) || []).length === 1, 'texto sem risco; o risco vem antes da rolagem nova: ' + r3);
  await mk('jogador'); await w(100);
  ok(await E(() => window.__api.exportar([{ texto: 'a' }], { novo: 'x' }) === null && window.__api.capitulosMeus().length === 0), 'quem joga não exporta');

  // o título com dois-pontos (a parte de tc.js que separa o comando do título)
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../tc/tc.js'), 'utf8');
  const m = /function comTitulo\(texto, rapida\) \{[\s\S]*?\n  \}/.exec(src);
  ok(!!m, 'comTitulo existe');
  const comTitulo = new Function('return ' + m[0])();
  const D = require('../../tc/dice.js');
  const casos = [['/r 2d6+3: gêmeos', '/r 2d6+3', 'gêmeos'], ['/f 60 20 : Medo', '/f 60 20 ', 'Medo'], ['/t 4d20 > 10: Linhagem do sangue', '/t 4d20 > 10', 'Linhagem do sangue'], ['oi: tudo bem', 'oi: tudo bem', ''], ['/r 1d20', '/r 1d20', '']];
  for (const [e, c, tt] of casos) { const [a, b] = comTitulo(e); ok(a === c && b === tt, e + ' → ' + JSON.stringify([a, b])); }
  ok(D.command(comTitulo('/r 2d6+3: gêmeos')[0]).type === 'dados' && D.command(comTitulo('/t 4d20 > 10: x')[0]).type === 'conta' && D.command(comTitulo('/f 60 20: x')[0]).type === 'fixa', 'o comando sem o título rola normal');
  ok(JSON.stringify(comTitulo('2d6+3: Gêmeos', true)) === '["2d6+3","Gêmeos"]', 'a rolagem rápida também');
  await t.close(); end();
})();
