/* ---------------------------------------------------------------
   10i5c. O SOM E AS ONDAS DA MÚSICA DO BARDO (lote 518, Dalmo 28/12)
   Quem toca ouve na hora. Os outros aparelhos percebem pelo token: a partitura dele (t.nt.l) ganhou uma nota, ou a última música
   lançada (t.nt.i) mudou. Assim nada novo viaja pela mesa. Os sons são de TC.musica; o desenho, de 06f-golpes (nota, musica, ondas).
   --------------------------------------------------------------- */
const OndasMusica = (() => {
  const Mu = () => window.TC && window.TC.musica;
  const visto = new Map(), meus = new Map(), feitas = new Set(); let cena = null;
  const deNt = t => (t.nt ? { l: t.nt.l || '', cb: t.nt.cb || '', i: t.nt.i || '' } : { l: '', cb: '', i: '' });
  function abre(t, an, nt) {
    if (!App.anim) return; const sc = Store.scene(), [x, y] = tokC(t, sc); App.habFx.push({ x0: Math.round(x), y0: Math.round(y), x1: null, y1: null, r: 0, c: '#ffd27a', an, nt, t0: performance.now(), seed: Math.random() * 6 }); while (App.habFx.length > 48) App.habFx.shift(); Render.request();
  }
  // todos ouvem; as ondas, o jogador só vê se vê o bardo (ou se é o dele)
  function percebe(t) { if (isGM()) return true; const [x, y] = tokC(t, Store.scene()); return PainelBarras.meus(Store.scene()).some(q => q.id === t.id) || Vision.canSee(x, y); }
  // tocou neste aparelho: já, sem esperar a mesa. l: a partitura com a nota nova
  function nota(t, k, l) { meus.set(t.id + '|' + l, Date.now()); if (meus.size > 60) meus.delete(meus.keys().next().value); Mu().som([k]); abre(t, 'nota', k); }
  function lancou(char, m, i) { feitas.add(i); const l = Store.scene().tokens.filter(t => t.char === char); if (!l.length) return; Mu().som([...m]); for (const t of l) abre(t, 'musica', m); }
  // o que entrou na partitura desde a última vez: as notas do fim, ou a que foi trocada
  function novas(a, b) { const v = a.cb === b.cb ? a.l : ''; if (b.l === v) return ''; if (b.l.startsWith(v)) return b.l.slice(v.length); return b.l.length === v.length ? [...b.l].filter((k, i) => k !== v[i]).join('') : ''; }
  function vigia(e) {
    const sc = Store.scene(); if (!sc || !Mu()) return; const nova = sc.id !== cena; if (nova) { cena = sc.id; visto.clear(); } const ouvidas = new Set();
    for (const t of sc.tokens) {
      if (!t.nt && !visto.has(t.id)) continue; const b = deNt(t), a = visto.get(t.id) || { l: '', cb: '', i: '' }; visto.set(t.id, b);
      if (nova || !e || e.undo || document.hidden || (a.l === b.l && a.i === b.i && a.cb === b.cb) || (t.hidden && !isGM())) continue; const ve = percebe(t);
      const q = (t.char || t.id) + '|';
      if (b.i && b.i !== a.i) { if (feitas.has(b.i)) continue; if (!ouvidas.has(q + b.i)) { ouvidas.add(q + b.i); Mu().som([...t.nt.m]); } if (ve) abre(t, 'musica', t.nt.m); continue; }
      const k = novas(a, b); if (!k) continue; const eu = meus.get(t.id + '|' + b.l); if (eu && Date.now() - eu < 9000) continue;
      if (!ouvidas.has(q + b.l)) { ouvidas.add(q + b.l); Mu().som([...k]); } if (ve) [...k].forEach((x, i) => setTimeout(() => { const tk = Store.get('tokens', t.id); if (tk && Store.S.current === sc.id) abre(tk, 'nota', x); }, i * Mu().PASSO * 1000));
    }
  }
  Store.on('commit', vigia); Store.on('scene', (id, a) => vigia(a || null));      // (lote 521) a: a mesma cena, mudada pelo outro mestre
  // o navegador só deixa tocar depois de um clique: o primeiro já deixa o som pronto
  addEventListener('pointerdown', () => { try { Mu().acordar(); } catch (e) { /* sem som */ } }, { once: true, capture: true });
  // as notas de uma habilidade que está sendo usada (a da ficha de quem usa)
  function notasDe(t, hab) {
    if (!t || !t.char || !hab) return ''; let l = []; try { l = Fichas.habilidades(t.char) || []; } catch (e) { return ''; } const id = String(hab.hid || hab.id || '').replace(/^(ed|od):/, ''), h = l.find(x => x.id === id && x.nt);
    if (!h) return ''; const f = Fichas.get(t.char), m = (f && f.estado && f.estado.nt && f.estado.nt.m) || ''; return m && Mu().situacao(h.nt, [...m]).bate ? m : h.nt.join('');      // (com a dourada e a coringa que ele tocou)
  }
  return { nota, lancou, notasDe, vigia, novas };
})();
