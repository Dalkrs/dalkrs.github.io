/* =======================================================================
   TC.vento (lote 542) — a dança da Karê'mã: o caminho desenhado no mapa vira um golpe. Lógica pura, sem tela.

   O caminho é uma lista de quadrados [x, y], um encostado no outro (na diagonal também vale). O tamanho dele é o quanto ela anda.
   A forma sai do desenho:
     reta    — quase sem desvio: corta quem está no caminho
     curva   — vira para um lado só: ela fica difícil de acertar
     circulo — fecha em volta de alguém: um redemoinho que puxa quem está dentro
     zigue   — vira para um lado e para o outro: um corte fraco em cada virada
   O rastro fica até o próximo turno dela. Cruzar o próprio rastro deixa o golpe mais forte.
   Na habilidade, kv é a forma que ela pede.
   ======================================================================= */
; (function (root) {
  'use strict';
  // [id, nome, o que faz sozinha, com o rastro, cor, o desenho do ícone (viewBox 24), o nome do golpe]
  const FORMAS = Object.freeze([
    ['reta', 'Reta', 'corta quem está no caminho', 'o corte sai mais forte', '#8fe0d0', 'M3 20L20 4M13 4h7v7', 'Corte do Vento'],
    ['curva', 'Curva', 'fica difícil de acertar até o próximo turno', 'dura um turno a mais', '#a9d0ff', 'M4 20C4 9 11 4 20 5M15 1l5 4-4 5', 'Passo da Brisa'],
    ['circulo', 'Círculo', 'puxa para o meio quem está dentro', 'puxa mais longe', '#d8c4ff', 'M20 12a8 8 0 1 1-4-7M16 1v5h-5', 'Redemoinho'],
    ['zigue', 'Ziguezague', 'um corte fraco em cada virada', 'os cortes saem mais fortes', '#ffe08a', 'M4 21l5-7H4l8-6H7l10-6M12 2h5v5', 'Mil Folhas'],
  ]);
  const PASSOS = 6, MAX = 40, info = k => FORMAS.find(f => f[0] === k) || null, eh = k => !!info(k), nome = k => (info(k) || [, ''])[1];
  const passos = p => Math.max(0, (Array.isArray(p) ? p.length : 0) - 1);
  const limitePassos = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.max(1, Math.min(MAX, n)) : PASSOS; };

  // estica o caminho até o quadrado (x, y), um passo de cada vez; voltar por cima do último passo apaga. barra(a, b): há parede?
  function estica(p, x, y, max, barra) {
    const l = p.map(q => q.slice()), [x0, y0] = l[l.length - 1], N = Math.min(200, Math.max(Math.abs(x - x0), Math.abs(y - y0)));      // (em linha reta até lá, não na diagonal primeiro)
    for (let g = 1; g <= N; g++) {
      const [a, b] = l[l.length - 1], n = [x0 + Math.round((x - x0) * g / N), y0 + Math.round((y - y0) * g / N)], v = l[l.length - 2];
      if (v && v[0] === n[0] && v[1] === n[1]) { l.pop(); continue; }
      if (passos(l) >= max || (barra && barra([a, b], n))) break; l.push(n);
    }
    return l;
  }
  const dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
  // os cantos do desenho (sem o tremido da grade)
  function cantos(p, tol) { if (p.length < 3) return p.slice(); let m = 0, k = 0; const a = p[0], b = p[p.length - 1]; for (let i = 1; i < p.length - 1; i++) { const d = dist(p[i], a, b); if (d > m) { m = d; k = i; } } return m <= tol ? [a, b] : cantos(p.slice(0, k + 1), tol).slice(0, -1).concat(cantos(p.slice(k), tol)); }
  const area = l => Math.abs(l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + x * v - u * y; }, 0)) / 2;
  // a volta que se fecha: o fim encosta (ou quase) num ponto de antes, e sobra chão no meio
  function volta(p) { const f = p[p.length - 1]; let m = null; for (let i = 0; i < p.length - 3; i++) if (Math.max(Math.abs(p[i][0] - f[0]), Math.abs(p[i][1] - f[1])) <= 1) { const l = p.slice(i), a = area(l); if (a >= 2 && (!m || a > m.a)) m = { a, l }; } return m && m.l; }
  function virada(a, b, c) { const g = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.atan2(Math.sin(g), Math.cos(g)) * 180 / Math.PI; }
  /* a forma do caminho → { f, n (passos), volta (os cantos do círculo), viradas (do ziguezague) } ou null (curto demais) */
  function ler(p) {
    const n = passos(p); if (n < 2) return null; const l = volta(p); if (l) return { f: 'circulo', n, volta: l };
    const c = cantos(p, 0.72); if (c.length < 3) return { f: 'reta', n };
    const v = []; for (let i = 1; i < c.length - 1; i++) { const g = virada(c[i - 1], c[i], c[i + 1]); if (Math.abs(g) >= 40) v.push([c[i], Math.sign(g)]); }
    const troca = v.filter((x, i) => i && x[1] !== v[i - 1][1]).length; return troca ? { f: 'zigue', n, viradas: v.map(x => x[0]) } : { f: 'curva', n };
  }
  // cruza o rastro? (o fim do rastro é de onde ela sai: esse pedaço não conta)
  function cruza(p, r) { if (!Array.isArray(r) || r.length < 3) return false; const f = r[r.length - 1], v = new Set(r.filter(q => Math.max(Math.abs(q[0] - f[0]), Math.abs(q[1] - f[1])) > 1).map(q => q.join())); return p.some((q, i) => i && (v.has(q.join()) || (r.some((s, j) => j && v.has(s.join()) && v.has(r[j - 1].join()) && Math.abs(q[0] - p[i - 1][0]) === 1 && Math.abs(q[1] - p[i - 1][1]) === 1 && Math.abs(s[0] - r[j - 1][0]) === 1 && Math.abs(s[1] - r[j - 1][1]) === 1 && q[0] + p[i - 1][0] === s[0] + r[j - 1][0] && q[1] + p[i - 1][1] === s[1] + r[j - 1][1])))); }
  const dentro = (x, y, l) => { let d = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, e] = l[j]; if ((b > y) !== (e > y) && x < (c - a) * (y - b) / (e - b) + a) d = !d; } return d; };
  /* quem o golpe pega. l: [{ id, x, y (o centro), s (o tamanho) }] em quadrados; m: quanto somar para ir do canto ao centro do token
     dela. → [{ id, n (quantos cortes) }], na ordem do caminho */
  function pega(p, r, l, m) {
    if (!r) return []; const c = p.map(q => [q[0] + m, q[1] + m]), out = [];
    for (const t of l) {
      const q = [t.x, t.y], s = (t.s || 1) / 2; let d = Infinity, k = 0; for (let i = 1; i < c.length; i++) { const e = dist(q, c[i - 1], c[i]); if (e < d - 1e-6) { d = e; k = i; } }
      if (r.f === 'reta' && d <= s + 0.25) out.push({ id: t.id, n: 1, k });
      if (r.f === 'circulo' && d > 0.01 && dentro(q[0], q[1], r.volta.map(v => [v[0] + m, v[1] + m]))) out.push({ id: t.id, n: 1, k });
      if (r.f === 'zigue') { const n = r.viradas.filter(v => Math.hypot(v[0] + m - q[0], v[1] + m - q[1]) <= s + 1.05).length; if (n) out.push({ id: t.id, n, k }); }
    }
    return out.sort((a, b) => a.k - b.k).map(({ id, n }) => ({ id, n }));
  }
  const meio = l => [l.reduce((s, q) => s + q[0], 0) / l.length, l.reduce((s, q) => s + q[1], 0) / l.length];
  /* o golpe de cada forma sozinha, no formato das habilidades (o mestre resolve na janela de sempre). id: 'kv:reta', 'kv:reta2' (com o rastro) */
  function golpe(id) {
    const x = /^kv:(reta|curva|circulo|zigue)(2)?$/.exec(String(id || '')); if (!x) return null; const f = info(x[1]), z = !!x[2];
    const sp = { reta: { m: 'alvo', q: 'i', al: 30, d: z ? 2 : 1 }, zigue: { m: 'alvo', q: 'i', al: 30, d: z ? 2 : 1 }, curva: { m: 'si', c: [['passoLeve', z ? 2 : 1, null, 's']] }, circulo: { m: 'alvo', q: 'i', al: 30, mv: { k: 'puxa', d: z ? 3 : 2 } } }[x[1]];
    return { h: { id, nome: f[6], grau: 1, desc: f[1] + ': ' + f[2] + (z ? '. Cruzou o próprio rastro: ' + f[3] : '') + '.', el: 'VENTO', td: 'forca', an: { reta: 'corte', zigue: 'milcortes', circulo: 'tornado', curva: 'florada' }[x[1]] }, sp };
  }
  const guarda = p => p.map(q => q.join(',')).join(';'), abre = s => (typeof s === 'string' ? s.split(';').map(q => q.split(',').map(Number)).filter(q => q.length === 2 && q.every(Number.isFinite)) : []);
  const icone = (k, px) => { const f = info(k); return f ? `<svg viewBox="0 0 24 24" width="${px || 22}" height="${px || 22}" fill="none" stroke="${f[4]}" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="${f[5]}"/></svg>` : ''; };
  const API = { FORMAS, PASSOS, MAX, info, eh, nome, passos, limitePassos, estica, ler, cruza, pega, golpe, guarda, abre, icone, meio };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) { root.TC = root.TC || {}; root.TC.vento = API; }
})(typeof window !== 'undefined' ? window : null);
