// (lote 428) SÓ PIXEL ART, provado: passa por TODOS os lugares do gerador e por todas as opções de cada um (clica em cada
// botão dos controles), gera, cria a cena e confere que o chão é em pixel e que nenhuma imagem pintada foi feita.
// PARTE=i/n divide os lugares; LUGAR=id testa um só.
const { open } = require('./lib');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALHOU:', m); } };
(async () => {
  const t = await open({ arredores: true }); const { page } = t; const ev = (fn, a) => page.evaluate(fn, a);
  const reservas = {}; page.on('console', m => { const x = m.text(); if (x.startsWith('Pixelizar (')) { const k = x.slice(0, 160); reservas[k] = (reservas[k] || 0) + 1; } });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await ev(() => {
    window.__semPixelTeste = false; const A = __tc.Assets; window.__pintadas = [];
    const f = A.fromCanvas; A.fromCanvas = function (cv, k, nome) { if (k === 'bg') window.__pintadas.push(String(nome)); return f.apply(this, arguments); };
    __tc.App.opt.genArr = 'nenhum';
    window.__umaCena = async (L, st, seed, ex) => {
      const p = L.gerar(st, { estilo: 'comum', seed, trava: null, base: null });
      const vale = __tc.Pixelizar.vale(L, p), ant = window.__pintadas.length, tem = new Set(__tc.Store.S.order);
      const sc = await L.criar(p, 'Prova', Object.assign({ hora: 'dia', clima: '', relevo: true, op: st, o: L.opcoesDe(st) }, ex));
      const novas = __tc.Store.S.order.filter(id => !tem.has(id)), ruins = [];
      for (const id of novas) { const s = __tc.Store.S.scenes[id]; if (!s.px || !__tc.PixelMapa.valido(s.px)) ruins.push('sem pixel'); if (s.bg && s.bg.asset) ruins.push('com imagem de fundo'); }
      if (!novas.length) ruins.push('nenhuma cena');
      if (!vale) ruins.push('prévia antiga'); if (window.__pintadas.length > ant) ruins.push('pintou uma imagem');
      const cores = sc && sc.px ? new Set(sc.px.c.replace(/[0-9]/g, '')).size : 0;
      for (const id of novas) __tc.Store.removeScene(id);
      return { ruins, cores, bairros: p.bairros ? 1 : 0 };
    };
  });
  let ids = await ev(() => __tc.Gerador.LUGARES.map(l => l.id));
  if (process.env.LUGAR) ids = ids.filter(i => i === process.env.LUGAR);
  if (process.env.PARTE) { const [i, k] = process.env.PARTE.split('/').map(Number); ids = ids.filter((_, x) => x % k === i); }
  let cenas = 0;
  for (const id of ids) {
    const r = await ev(async id => {
      const L = __tc.Gerador.LUGARES.find(l => l.id === id), st = L.padrao(), out = { feitas: 0, ruins: [], opcoes: 0 };
      const K = __tc.UI.kit, cx = document.createElement('div'); cx.style.display = 'none'; document.body.append(cx);
      let seed = 1234;
      const prova = async (nome, ex) => { try { const x = await window.__umaCena(L, st, seed++, ex || { pixel: true }); out.feitas++; if (x.ruins.length) out.ruins.push(nome + ': ' + x.ruins.join(', ')); } catch (e) { out.ruins.push(nome + ': parou, ' + e.message); } };
      await prova('padrão'); await prova('padrão, sem pedir pixel', {}); await prova('à noite', { pixel: true, hora: 'noite' }); await prova('no breu', { pixel: true, hora: 'breu' });
      const monta = () => { try { cx.replaceChildren(L.controles(st, K, () => { }, {})); } catch (e) { out.ruins.push('controles: ' + e.message); } };
      monta();
      const chave = b => { const s = b.closest('.seg,[role=group]'); return (s && s.id || '') + '|' + (b.dataset.k || b.textContent); };
      const feitos = new Set();
      for (let volta = 0; volta < 400; volta++) {
        const b = [...cx.querySelectorAll('.seg button, button.tgl, [role=switch], input[type=checkbox]')].find(b => !feitos.has(chave(b) + (b.id || '')));
        if (!b) break; feitos.add(chave(b) + (b.id || '')); if (b.disabled) continue;
        const antes = JSON.stringify(st); try { b.click(); } catch (e) { continue; }
        if (JSON.stringify(st) === antes) { continue; }
        out.opcoes++; await prova(chave(b)); monta();
      }
      cx.remove(); return out;
    }, id);
    cenas += r.feitas;
    ok(!r.ruins.length, id + ': ' + r.ruins.slice(0, 6).join(' · ') + (r.ruins.length > 6 ? ' (+' + (r.ruins.length - 6) + ')' : ''));
    if (process.env.VERB) console.log(id, r.feitas, 'cenas,', r.opcoes, 'opções');
  }
  if (!process.env.PARTE && !process.env.LUGAR || process.env.EXTRA) {
    // com os arredores, em todos os lugares que aceitam
    const arr = await ev(async () => {
      const ruins = []; let feitas = 0; const antes = __tc.App.opt.genArr; __tc.App.opt.genArr = 'medio';
      for (const L of __tc.Gerador.LUGARES) { try { const r = await window.__umaCena(L, L.padrao(), 77, { pixel: true }); feitas++; if (r.ruins.length) ruins.push(L.id + ': ' + r.ruins.join(', ')); } catch (e) { ruins.push(L.id + ': ' + e.message); } }
      __tc.App.opt.genArr = antes; return { ruins, feitas };
    });
    ok(!arr.ruins.length, 'com arredores: ' + arr.ruins.join(' · ')); cenas += arr.feitas;
    // o mapa de bairros e a cena de cada bairro
    const ba = await ev(async () => {
      const C = __tc.Cidade, L = __tc.Gerador.LUGARES.find(l => l.id === 'cidade'), st = L.padrao(), ruins = []; st.modo = 'bairros'; st.tamanho = 'grande'; st.mar = true; st.rio = true;
      __tc.App.opt.genArr = 'nenhum';
      const p = L.gerar(st, { estilo: 'comum', seed: 5, trava: null, base: null }), sc = await L.criar(p, 'Bairros', { hora: 'dia', pixel: true, op: st, o: L.opcoesDe(st) });
      if (!sc.px || sc.bg.asset) ruins.push('o mapa'); if (sc.shapes.filter(s => s.k === 'poly').length < 3) ruins.push('sem os tons');
      const ts = sc.tokens.filter(t => t.gera && t.gera.b); let b = 0;
      for (const t of ts) { const n = await C.criarBairro(sc, t); const s = n && n.sc; b++; if (!s || !s.px || s.bg.asset) ruins.push('bairro ' + t.gera.b); }
      return { ruins, b, cols: sc.cols, pint: window.__pintadas.length };
    });
    ok(!ba.ruins.length && ba.b >= 3 && !ba.pint, 'o mapa de bairros e cada bairro: ' + JSON.stringify(ba)); cenas += ba.b + 1;
  }
  // a sede do clã (a cena de fora e a de cada andar) e a cena de exemplo
  if (!process.env.LUGAR && !process.env.PARTE || process.env.EXTRA) {
    const S = require('../../../tc/sede.js'), sede = S.sedeNova(); for (const [tp, nv, x, y] of [['salao', 3, 13, 3], ['forja', 2, 2, 4], ['torre', 2, 30, 18]]) { const q = S.predioNovo(tp, nv, 7); q.x = x; q.y = y; sede.predios.push(q); }
    const site = await open({ arredores: true, root: require('path').join(__dirname, '..', '..', '..'), file: 'cenas/index.html' });
    const r = await site.page.evaluate(async sede => {
      window.__semPixelTeste = false; const T = __tc, X = T.SedeCena || T.Sede || T.SedeCenas; await X.aplicar({ cla: 'cla1', nome: 'Lobos', sede, ir: 'fora' });
      const l = T.Store.S.order.map(id => T.Store.S.scenes[id]); return { n: l.length, ruins: l.filter(s => !s.px || !T.PixelMapa.valido(s.px) || (s.bg && s.bg.asset) || (/andar|Térreo|Porão/.test(s.name) && /g/.test(s.px.c))).map(s => s.name) };
    }, sede);
    ok(r.n >= 8 && !r.ruins.length, 'a sede e a cena de exemplo: ' + JSON.stringify(r)); await site.close();
  }
  const rk = Object.entries(reservas); if (rk.length) console.log('AVISO, usou a reserva:', rk.map(([k, v]) => v + '× ' + k).join('\n  '));
  console.log((fails ? fails + ' de ' + n + ' falharam' : n + ' verificações passaram') + ' · ' + cenas + ' cenas criadas' + (errs.length ? ' · ERROS: ' + [...new Set(errs)].slice(0, 5).join(' | ') : ''));
  await t.close(); process.exit(fails ? 1 : 0);
})();
