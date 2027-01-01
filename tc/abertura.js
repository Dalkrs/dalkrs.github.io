/* Tiny Cats · a Abertura (lote 576): a tela cheia que abre uma campanha, um salto no tempo ou um final.
   A ordem: a data correndo → 1 a 5 quadros (imagem + frase) → os personagens, um por um, todos do mesmo tamanho → o nome da
   campanha → a primeira cena. O mestre avança cada tela; todos veem a mesma.
     escudo:aberturas          as que o mestre montou (só dele)
     escudo:abre[@campanha]    a que está na tela agora (a mesa lê): { id, on, p (a tela), em, c (o que aparece), fim }
   TC.abertura: as contas (Node e navegador), tela(el, c, o) (a tela em si) e iniciar(kit) (a casca). */
(function (root) {
  'use strict';
  const DOC = 'escudo:aberturas', agora = camp => 'escudo:abre' + (camp ? '@' + camp : ''), MAXQ = 5, MAXG = 16;
  const ehObj = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null), linha = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n), texto = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').slice(0, n);
  let seq = 0; const novoId = p => p + Date.now().toString(36).slice(-6) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 5), idOk = v => (typeof v === 'string' && /^[\w:-]{1,60}$/.test(v) ? v : null);
  const urlOk = v => (typeof v === 'string' && v.length <= 900000 && (/^https:\/\/[^\s"'<>()\\]+$/.test(v) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) ? v : null);
  const data = v => (ehObj(v) && num(v.a) != null ? { a: Math.round(num(v.a)), m: Math.max(0, Math.min(98, Math.round(num(v.m) || 0))), d: Math.max(1, Math.min(99, Math.round(num(v.d) || 1))) } : null);
  const quadro = x => ({ id: idOk(x.id) || novoId('qd'), url: urlOk(x.url), t: texto(x.t, 400) }), pessoa = x => ({ id: idOk(x.id) || novoId('gt'), n: linha(x.n, 60) || 'Sem nome', url: urlOk(x.url) });
  function norm(x) {
    x = ehObj(x) ? x : {}; const L = (v, n, f) => (Array.isArray(v) ? v : []).filter(ehObj).slice(0, n).map(f);
    return { id: idOk(x.id) || novoId('ab'), n: linha(x.n, 60) || 'Abertura', data: x.data !== false, de: data(x.de), para: data(x.para), quadros: L(x.quadros, MAXQ, quadro), gente: L(x.gente, MAXG, pessoa), nome: linha(x.nome, 60), sub: linha(x.sub, 120), cena: idOk(x.cena) };
  }
  const normTodas = d => ({ v: 1, l: (ehObj(d) && Array.isArray(d.l) ? d.l : []).filter(ehObj).slice(0, 30).map(norm) });
  // o que a mesa recebe: só o que aparece (as datas já em palavras; dia(d) → "3 de Brumas")
  function paraMesa(a, dia) { a = norm(a); const D = d => (d ? { a: d.a, t: linha(dia(d), 60) } : null); return { data: a.data && a.para ? { de: D(a.de), para: D(a.para) } : null, quadros: a.quadros.filter(q => q.url || q.t.trim()).map(q => ({ url: q.url, t: q.t.trim() })), gente: a.gente.map(g => ({ n: g.n, url: g.url })), nome: a.nome, sub: a.sub }; }
  function normMesa(c) { c = ehObj(c) ? c : {}; const D = d => (ehObj(d) && num(d.a) != null ? { a: Math.round(num(d.a)), t: linha(d.t, 60) } : null), dt = ehObj(c.data) && D(c.data.para) ? { de: D(c.data.de), para: D(c.data.para) } : null; return { data: dt, quadros: (Array.isArray(c.quadros) ? c.quadros : []).filter(ehObj).slice(0, MAXQ).map(q => ({ url: urlOk(q.url), t: texto(q.t, 400) })), gente: (Array.isArray(c.gente) ? c.gente : []).filter(ehObj).slice(0, MAXG).map(g => ({ n: linha(g.n, 60), url: urlOk(g.url) })), nome: linha(c.nome, 60), sub: linha(c.sub, 120) }; }
  const telas = c => [].concat(c.data ? [{ k: 'data' }] : [], c.quadros.map((q, i) => ({ k: 'q', i })), c.gente.length ? [{ k: 'gente' }] : [], c.nome ? [{ k: 'nome' }] : []);
  const rotulo = (t, c) => (!t ? '' : t.k === 'data' ? 'A data' : t.k === 'q' ? (c.quadros.length > 1 ? `Quadro ${t.i + 1} de ${c.quadros.length}` : 'O quadro') : t.k === 'gente' ? 'Os personagens' : 'O nome');
  const normAgora = d => (ehObj(d) ? { id: idOk(d.id) || '', on: d.on === true, p: Math.max(0, Math.min(30, Math.round(num(d.p) || 0))), em: num(d.em) || 0, c: normMesa(d.c), fim: ehObj(d.fim) ? { cena: idOk(d.fim.cena) } : null } : null);

  const CSS = `
.abt{position:fixed;inset:0;z-index:2147483000;background:#000;color:#f4efe2;overflow:hidden;font-family:var(--ui,"Atkinson Hyperlegible Next",system-ui,sans-serif);user-select:none}
.abt-t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;animation:abt-entra 1.1s ease-out forwards}.abt-t.sai{animation:abt-sai .7s ease-in forwards}
@keyframes abt-entra{to{opacity:1}}@keyframes abt-sai{from{opacity:1}to{opacity:0}}
.abt-ano{font-size:clamp(90px,17vw,230px);font-weight:700;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:.02em}.abt-pal{font-size:clamp(22px,2.6vw,36px);color:#e6ab4f;min-height:1.4em}
.abt-fd,.abt-im{position:absolute;inset:-4%;background-size:cover;background-position:center}.abt-fd{filter:blur(26px) brightness(.45);inset:-8%}.abt-im.cabe{background-size:contain;background-repeat:no-repeat;inset:3% 3% 22%}
.abt-im.m0{animation:abt-c0 26s ease-out forwards}.abt-im.m1{animation:abt-c1 26s ease-out forwards}.abt-im.m2{animation:abt-c2 26s ease-out forwards}
@keyframes abt-c0{from{transform:scale(1.02)}to{transform:scale(1.16)}}@keyframes abt-c1{from{transform:scale(1.14) translateX(2.6%)}to{transform:scale(1.14) translateX(-2.6%)}}@keyframes abt-c2{from{transform:scale(1.18) translateY(-2.4%)}to{transform:scale(1.04)}}
.abt-fr{position:absolute;left:0;right:0;bottom:0;padding:110px 6vw 48px;background:linear-gradient(transparent,rgba(0,0,0,.86) 46%);display:flex;justify-content:center}.abt-fr p{margin:0;max-width:30em;text-align:center;font-size:clamp(23px,2.9vw,40px);line-height:1.38;white-space:pre-line;text-wrap:balance;opacity:0;animation:abt-entra 1.4s 1s ease-out forwards}
.abt-so{padding:0 8vw}.abt-so p{margin:0;max-width:26em;text-align:center;font-size:clamp(28px,3.6vw,52px);line-height:1.35;white-space:pre-line;text-wrap:balance}
.abt-ge{display:grid;grid-template-columns:repeat(var(--n),var(--l));gap:26px var(--v);justify-content:center}.abt-p{display:flex;flex-direction:column;align-items:center;gap:12px;opacity:0;animation:abt-pes .8s cubic-bezier(.2,.8,.3,1) forwards}
@keyframes abt-pes{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}
.abt-ft{width:var(--l);height:calc(var(--l) * 1.22);background:#1b2030 center 18%/cover no-repeat;border:3px solid #e6ab4f;display:flex;align-items:center;justify-content:center;font-size:calc(var(--l) * .36);font-weight:700;color:#e6ab4f}.abt-p b{font-size:clamp(18px,1.9vw,27px);line-height:1.2;text-align:center;max-width:calc(var(--l) + 12px);overflow-wrap:anywhere}
.abt-nm{font-family:var(--display,"Pixelify Sans",serif);font-size:clamp(52px,9vw,132px);line-height:1.04;text-align:center;padding:0 5vw;margin:0;font-weight:600;color:#f3d9a4;text-wrap:balance;animation:abt-nm 1.6s steps(12) both}.abt-sb{font-size:clamp(21px,2.5vw,34px);margin:18px 6vw 0;text-align:center;opacity:0;animation:abt-entra 1.4s 1.5s forwards}
@keyframes abt-nm{from{clip-path:inset(0 50% 0 50%)}to{clip-path:inset(0 0 0 0)}}
.abt.mestre .abt-t{bottom:86px}.abt-bar{position:absolute;left:0;right:0;bottom:0;height:86px;display:flex;align-items:center;justify-content:center;gap:12px;padding:0 20px;background:#10131c;border-top:1px solid #2b3243}.abt-bar span{min-width:190px;text-align:center;font-size:20px}
.abt-b{font:inherit;font-size:20px;font-weight:700;min-height:56px;padding:0 24px;border-radius:8px;border:1px solid #40495f;background:#1f2431;color:#e8eaf0;cursor:pointer}.abt-b:disabled{opacity:.35;cursor:default}.abt-b.pri{background:#e6ab4f;border-color:#e6ab4f;color:#1d1503;min-width:330px}.abt-b.fr{background:none}.abt-b:focus-visible{outline:3px solid #fff;outline-offset:2px}
.abt-x{position:absolute;right:16px;top:14px;font:inherit;font-size:16px;min-height:40px;padding:0 14px;border-radius:8px;border:1px solid #ffffff44;background:#000a;color:#fff;opacity:.55;cursor:pointer}.abt-x:hover,.abt-x:focus-visible{opacity:1}
@media (max-width:760px){.abt-bar{gap:8px;padding:0 8px}.abt-bar span{display:none}.abt-b{font-size:17px;padding:0 12px}.abt-b.pri{min-width:0;flex:1}.abt-fr{padding-bottom:34px}}
@media (prefers-reduced-motion:reduce){.abt *{animation-duration:.01s!important;animation-delay:0s!important}}`;
  const calmo = () => { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const base = (() => { try { return new URL('../sons/', document.currentScript.src).href; } catch (e) { return 'sons/'; } })();
  function som(id, vol) { try { const p = root.TinySom && root.TinySom.pref ? root.TinySom.pref() : { on: true, vol: 0.25 }; if (!p.on || !(p.vol > 0)) return; const a = new Audio(base + id + '.mp3?v=1'); a.volume = Math.min(1, p.vol * (vol || 1)); a.play().catch(() => {}); } catch (e) { /* sem som */ } }

  /* A tela. o: { mestre, p (a tela de começo), aoPasso(p), aoFim(acabou), aoSair(), ultimo (o que diz o botão da última) } → { ir(p), fecha(), el } */
  function tela(dentro, c, o) {
    o = o || {}; c = normMesa(c); const T = telas(c), doc = dentro.ownerDocument; if (!doc.getElementById('abt-css')) { const s = doc.createElement('style'); s.id = 'abt-css'; s.textContent = CSS; doc.head.append(s); }
    const h = (t, cl, tx) => { const e = doc.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; }, el = h('div', 'abt' + (o.mestre ? ' mestre' : '')); el.id = 'abertura'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Abertura'); el.tabIndex = -1;
    let p = -1, viva = null, raf = 0, tms = []; const fundo = (e, u) => { e.style.backgroundImage = 'url("' + u + '")'; }, depois = (f, ms) => tms.push(setTimeout(f, ms));
    for (const q of c.quadros.concat(c.gente)) if (q.url) { const i = new Image(); i.src = q.url; }
    const faz = {
      data(t) {
        const pa = h('div', 'abt-pal'), an = h('div', 'abt-ano'), { de, para } = c.data; t.append(h('div', 'abt-pal', 'Ano'), an, pa); if (!de || de.a === para.a) { an.textContent = para.a; pa.textContent = para.t; som('tambor1', 1.4); return; }
        an.textContent = de.a; pa.textContent = de.t; som('vento1', 1.6); const fim = () => { an.textContent = para.a; pa.textContent = para.t; som('tambor1', 2); }; if (calmo()) return fim();
        depois(() => { pa.textContent = ''; const t0 = performance.now(), D = 3600; const passo = n => { const u = Math.min(1, (n - t0) / D), q = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; an.textContent = Math.round(de.a + (para.a - de.a) * q); if (u < 1) raf = root.requestAnimationFrame(passo); else fim(); }; raf = root.requestAnimationFrame(passo); }, 1700);
      },
      q(t, x) {
        const q = c.quadros[x.i]; som(x.i % 2 ? 'ressoa1' : 'tambor1', 1.2); if (!q.url) { t.classList.add('abt-so'); t.append(h('p', '', q.t)); return; }
        const f = h('div', 'abt-fd'), i = h('div', 'abt-im m' + x.i % 3), im = new Image(); fundo(f, q.url); fundo(i, q.url); im.onload = () => { if (im.naturalWidth / im.naturalHeight < 1.2) i.className = 'abt-im cabe'; }; im.src = q.url; t.append(f, i); if (q.t) { const r = h('div', 'abt-fr'); r.append(h('p', '', q.t)); t.append(r); }
      },
      gente(t) {
        // todos do mesmo tamanho: o maior que cabe
        const n = c.gente.length, r = el.getBoundingClientRect(), W = (r.width || 1366) * 0.94, H = (r.height || 768) - (o.mestre ? 86 : 0) - 50; let bom = [1, 60]; for (let col = 1; col <= Math.min(n, 8); col++) { const lin = Math.ceil(n / col), L = Math.min(300, (W - (col - 1) * 30) / col, ((H - (lin - 1) * 26) / lin - 78) / 1.22); if (L > bom[1]) bom = [col, L]; }
        const g = h('div', 'abt-ge'); g.style.setProperty('--n', bom[0]); g.style.setProperty('--l', Math.floor(bom[1]) + 'px'); g.style.setProperty('--v', '30px');
        c.gente.forEach((x, i) => { const e = h('div', 'abt-p'), ft = h('div', 'abt-ft', x.url ? null : x.n.slice(0, 2).toUpperCase()), ms = 400 + i * 1100; if (x.url) fundo(ft, x.url); e.style.animationDelay = ms + 'ms'; e.append(ft, h('b', '', x.n)); g.append(e); if (!calmo()) depois(() => som('ressoa1', 0.9), ms); }); t.append(g);
      },
      nome(t) { som('trompa1', 1.6); t.append(h('h1', 'abt-nm', c.nome)); if (c.sub) t.append(h('p', 'abt-sb', c.sub)); },
    };
    const volta = h('button', 'abt-b', 'Voltar'), onde = h('span'), vai = h('button', 'abt-b pri'), acaba = h('button', 'abt-b fr', o.ensaio ? 'Fechar' : 'Parar');
    function pinta() { onde.textContent = rotulo(T[p], c); volta.disabled = p <= 0; vai.textContent = p >= T.length - 1 ? o.ultimo || 'Terminar' : 'Avançar: ' + rotulo(T[p + 1], c).toLowerCase(); }
    function ir(n) { n = Math.max(0, Math.min(T.length - 1, n)); if (n === p || !T[n]) return; p = n; root.cancelAnimationFrame(raf); tms.forEach(clearTimeout); tms = []; const ant = viva; if (ant) { ant.classList.add('sai'); setTimeout(() => ant.remove(), 720); } const t = viva = h('div', 'abt-t'); t.dataset.tela = T[n].k; el.insertBefore(t, el.firstChild); faz[T[n].k](t, T[n]); if (o.mestre) pinta(); }
    const avanca = () => { if (p >= T.length - 1) { if (o.aoFim) o.aoFim(true); } else { ir(p + 1); if (o.aoPasso) o.aoPasso(p); } }, recua = () => { if (p > 0) { ir(p - 1); if (o.aoPasso) o.aoPasso(p); } };
    const tecla = e => { if (!o.mestre) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (o.aoSair) o.aoSair(); } return; } if (/^(ArrowRight|PageDown)$/.test(e.key) || ((e.key === ' ' || e.key === 'Enter') && doc.activeElement === el)) { e.preventDefault(); e.stopPropagation(); avanca(); } else if (/^(ArrowLeft|PageUp)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); recua(); } };
    if (o.mestre) { const b = h('div', 'abt-bar'); for (const [e, i, f] of [[volta, 'abt-volta', recua], [vai, 'abt-vai', avanca], [acaba, 'abt-para', () => { if (o.aoFim) o.aoFim(false); }]]) { e.type = 'button'; e.id = i; e.onclick = f; } b.append(volta, onde, vai, acaba); el.append(b); } else { const x = h('button', 'abt-x', 'Sair da abertura'); x.type = 'button'; x.id = 'abt-x'; x.onclick = () => { if (o.aoSair) o.aoSair(); }; el.append(x); }
    doc.addEventListener('keydown', tecla, true); dentro.append(el); try { el.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } ir(o.p || 0);
    return { ir, el, get p() { return p; }, telas: T, fecha() { doc.removeEventListener('keydown', tecla, true); root.cancelAnimationFrame(raf); tms.forEach(clearTimeout); el.remove(); } };
  }

  /* A casca: mostra a que está na tela, em qualquer aba. kit: { mesas, dados, irPara, toast } */
  function iniciar(k) {
    const { mesas, dados } = k, VALE = 6 * 3600e3; let viva = null, qual = '', saiu = '', ouve = null;
    const col = () => { try { return mesas.atual ? dados.col('documentos') : null; } catch (e) { return null; } }, mestre = () => !!mesas.atual && mesas.atual.papel === 'mestre' && !mesas.atual.auditoria, camp = () => { const c = mesas.campanha && mesas.campanha(); return c ? c.id : null; };
    const fecha = () => { if (viva) viva.fecha(); viva = null; qual = ''; };
    const linhaDe = () => { const D = col(); if (!D) return null; for (const id of [agora(camp()), agora(null)]) { const l = D.pegar(id), a = l && !l.apagado ? normAgora(l.dados) : null; if (a && a.on && Date.now() - a.em < VALE && telas(a.c).length) return { id, a }; } return null; };
    function grava(id, mud) { const D = col(), l = D && D.pegar(id); if (l && !l.apagado) D.gravar(id, { dados: Object.assign({}, l.dados, mud) }); }
    function confere() {
      const x = linhaDe(); if (!x) { if (viva) { const D = col(), l = D && D.pegar(qual.split('|')[0]), f = l && !l.apagado && normAgora(l.dados), era = mestre(); fecha(); if (f && f.fim && f.fim.cena && !era) k.irPara('cenas'); } return; }
      const chave = x.id + '|' + x.a.id + '|' + x.a.em; if (viva && qual === chave) { viva.ir(x.a.p); return; } if (saiu === chave) return; fecha(); qual = chave;
      viva = tela(document.body, x.a.c, mestre() ? { mestre: true, p: x.a.p, ultimo: x.a.fim && x.a.fim.cena ? 'Abrir a primeira cena' : 'Terminar', aoPasso: p => grava(x.id, { p }), aoFim: ok => { const cena = ok && x.a.fim ? x.a.fim.cena : null; grava(x.id, { on: false, fim: cena ? { cena } : null }); if (cena) k.irPara('cenas', { abreCena: cena }); } } : { p: x.a.p, aoSair: () => { saiu = chave; fecha(); } });
    }
    dados.on('muda', (c, l) => { if (c === 'documentos' && l && typeof l.id === 'string' && l.id.startsWith('escudo:abre')) confere(); });
    const liga = () => { const D = col(); if (!D || ouve === D) return; ouve = D; D.pronta.then(confere, () => {}); };
    mesas.on('muda', () => { saiu = ''; fecha(); ouve = null; liga(); }); liga(); return { confere, get viva() { return viva; } };
  }
  const API = { DOC, agora, MAXQ, MAXG, norm, normTodas, paraMesa, normMesa, normAgora, telas, rotulo, novoId, urlOk, tela, iniciar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else { root.TC = root.TC || {}; root.TC.abertura = API; }
})(typeof window !== 'undefined' ? window : globalThis);
