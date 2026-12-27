// Lote 500: a habilidade sai com uma das bombas.
const L = require('./lib');
(async () => {
  const t = await L.open({ w: 1366, h: 768 }), p = t.page; let falhas = 0; const ok = (n, c, x) => { console.log((c ? 'ok      ' : 'FALHOU  ') + n + (c ? '' : '  ' + JSON.stringify(x))); if (!c) falhas++; };
  const r = await p.evaluate(async () => { const T = __tc, H = TC.habilidades, h = H.norm({ id: 'z', nome: 'Granada', el: 'FOGO', an: 'bmbgelo', sp: { m: 'ponto', al: 9, f: 'circ', r: 2, q: 't', d: 1 } }), sc = T.Store.scene(), c = sc.cell, tk = sc.tokens.find(k => !k.prop);
    const falta = T.Explosoes.ids.filter(i => !H.ANIMS.some(a => a[0] === i && a[1] === T.Explosoes.L[i][0])); T.HabAcao.comecar({}, tk, { v: 1e9 }, Object.assign({ custo: 0, desc: '' }, h), () => {}); T.HabAcao.clique({ x: tk.x + c * 5, y: tk.y + c * 4 }); await new Promise(r => setTimeout(r, 700)); const viu = T.App.habFx.map(f => f.an); const bt = [...document.querySelectorAll('.ha-janela button')].find(b => /Aplicar/.test(b.textContent)); if (bt) bt.click(); await new Promise(r => setTimeout(r, 1500)); return { an: h.an, falta, viu, m: sc.shapes.filter(s => s.k === 'marca').map(s => s.m) }; });
  ok('as 20 estão na lista das habilidades', r.an === 'bmbgelo' && !r.falta.length, r); ok('a habilidade solta a bomba', r.viu.includes('bmbgelo'), r); ok('a marca no chão é a da bomba', r.m.includes('gelo'), r);
  const errs = [...new Set(t.errs || [])]; ok('sem erros', !errs.length, errs.slice(0, 2)); console.log(falhas ? falhas + ' falhas' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('FALHOU  ' + e.stack); process.exit(1); });
