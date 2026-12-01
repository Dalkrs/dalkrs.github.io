/* Tiny Cats · a Leitura (lote 215): as contas, sem tela.
   Os livros que um personagem (de jogador ou NPC) está lendo. Cada leitura rola um dado (o normal é 1d100; o mestre
   muda no livro, e pode somar um bônus fixo: d100 + 10) e enche a barra do livro: 100 de 500, 0 de 300… Em cada
   marco (a meta) o personagem ganha alguma coisa: uma skill (vira skill única), uma aptidão ou um conhecimento.

   Onde mora:
     · a estante (os livros, com as metas e os prêmios): com quem mestra — numa mesa, em fichas:segredos (leituraBib),
       porque o prêmio pode ser segredo; fora dela, neste navegador;
     · a leitura de cada personagem (pc.leitura, na ficha): a cópia do livro que o jogador pode ver — o nome, o texto,
       o total, o dado, as metas (o prêmio só aparece quando o livro não esconde, ou quando a meta já foi alcançada) —,
       os pontos, o ajuste deste personagem (outro dado, outro bônus) e as últimas leituras.
   Quem rola: o dono da ficha e quem mestra. Quem dá o prêmio: o aparelho de quem mestra (é ele que tem a estante e as
   aptidões), assim que vê a barra passar da meta; se a barra voltar para trás da meta, o prêmio sai. */
(function (raiz) {
  'use strict';
  const LIM = Object.freeze({ livros: 200, leituras: 40, metas: 20, nome: 80, desc: 1500, hist: 12, total: 100000, fixa: 1000 });
  /* (lote 231) Livros e treinos: o treino é igual ao livro (o dado, a barra, as metas), só que mora noutra prateleira
     da estante (k: 'treino') e "treina" em vez de "ler". Os prêmios agora:
       hab           uma habilidade da biblioteca (a Oficina): ref = o id do molde
       aptidao/desv  uma aptidão ou desvantagem (ref, se veio da biblioteca; nome e texto sempre)
       vicio         um vício da biblioteca (ref)
       conhecimento  fica na própria aba
       local         (só livro) revela um lugar escondido no Mapa-múndi: mapa = o id do mapa, ref = o do marcador
       atrib         (só treino) pontos num atributo: ch = FOR, AGI, ESQ…; v = quanto
       skill         a de antes (uma habilidade escrita à mão): continua valendo, mas não se cria mais */
  const TIPOS = Object.freeze([['hab', 'Habilidade'], ['aptidao', 'Aptidão'], ['desv', 'Desvantagem'], ['vicio', 'Vício'], ['conhecimento', 'Conhecimento'], ['local', 'Lugar no mapa'], ['atrib', 'Ponto de atributo']]);
  const TIPOS_DE = Object.freeze({ livro: Object.freeze(['hab', 'aptidao', 'desv', 'vicio', 'conhecimento', 'local']), treino: Object.freeze(['hab', 'aptidao', 'desv', 'vicio', 'conhecimento', 'atrib']) });
  const NOME_TIPO = Object.freeze({ skill: 'Skill', hab: 'Habilidade', aptidao: 'Aptidão', desv: 'Desvantagem', vicio: 'Vício', conhecimento: 'Conhecimento', local: 'Lugar no mapa', atrib: 'Ponto de atributo' });
  const ATRIB = Object.freeze([['FOR', 'Força'], ['DES', 'Destreza'], ['VIT', 'Vitalidade'], ['CAN', 'Canalização'], ['AGI', 'Agilidade'], ['ESQ', 'Esquiva'], ['FUR', 'Furtividade'], ['PER', 'Percepção'], ['DFF', 'Defesa Física'], ['DFM', 'Defesa Mágica'], ['BLQ', 'Bloqueio']]);
  const kindDe = x => (x === 'treino' ? 'treino' : 'livro');
  // o que cada prêmio guarda além do nome e do texto
  function extras(x, tipo) {
    const o = {};
    if (['hab', 'aptidao', 'desv', 'vicio', 'local'].includes(tipo) && typeof x.ref === 'string' && /^[A-Za-z0-9_:.-]{1,60}$/.test(x.ref)) o.ref = x.ref;
    if (tipo === 'local' && typeof x.mapa === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(x.mapa)) o.mapa = x.mapa;
    if (tipo === 'atrib') { o.ch = ATRIB.some(a => a[0] === x.ch) ? x.ch : 'FOR'; o.v = int(x.v, -50, 50, 1) || 1; }
    return o;
  }
  const USOS = Object.freeze(['Ativo', 'Passivo', 'Reativo']);
  const DADO_PADRAO = '1d100';
  const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
  const txt = (x, n) => String(x == null ? '' : x).replace(/\r/g, '').trim().slice(0, n);
  const linha = (x, n) => txt(x, n).replace(/\s+/g, ' ');
  const int = (x, lo, hi, d) => { const v = Math.round(Number(x)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  // o dado: "1d100", "d20", "2d6" (sem o bônus: ele vem à parte). Fora disso, nada (vale o do livro, ou o padrão).
  function dadoLimpo(x) {
    const s = String(x == null ? '' : x).replace(/\s+/g, '').toLowerCase();
    const m = /^(\d{0,2})d(\d{1,5})$/.exec(s);
    if (!m) return '';
    const q = m[1] === '' ? 1 : +m[1], f = +m[2];
    if (q < 1 || q > 20 || f < 2 || f > 10000) return '';
    return q + 'd' + f;
  }

  /* ---------- a estante ---------- */
  function metaDe(x, total) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const tipo = NOME_TIPO[x.tipo] ? x.tipo : 'conhecimento';
    const m = Object.assign({ id: x.id, em: int(x.em, 1, total, total), tipo, nome: linha(x.nome, LIM.nome), desc: txt(x.desc, LIM.desc) }, extras(x, tipo));
    if (tipo === 'skill' && USOS.includes(x.uso)) m.uso = x.uso;
    return m;
  }
  const porMarco = (a, b) => a.em - b.em || String(a.id).localeCompare(String(b.id));
  function livroDe(x) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const total = int(x.total, 1, LIM.total, 100);
    const k = kindDe(x.k);
    const l = { id: x.id, nome: linha(x.nome, LIM.nome) || (k === 'treino' ? 'Treino sem nome' : 'Livro sem nome'), desc: txt(x.desc, LIM.desc), total, dado: dadoLimpo(x.dado) || DADO_PADRAO,
      fixa: int(x.fixa, -LIM.fixa, LIM.fixa, 0), esconder: !!x.esconder, metas: [] };
    if (k === 'treino') l.k = 'treino';
    const vistos = new Set();
    for (const y of Array.isArray(x.metas) ? x.metas : []) {
      const m = metaDe(y, total);
      if (!m || vistos.has(m.id) || l.metas.length >= LIM.metas) continue;
      vistos.add(m.id); l.metas.push(m);
    }
    l.metas.sort(porMarco);
    return l;
  }
  function normBib(lista) {
    const out = [], vistos = new Set();
    for (const x of Array.isArray(lista) ? lista : []) {
      const l = livroDe(x);
      if (!l || vistos.has(l.id) || out.length >= LIM.livros) continue;
      vistos.add(l.id); out.push(l);
    }
    return out;
  }

  /* ---------- a leitura de um personagem (a cópia, na ficha) ---------- */
  function metaDaCopia(x, total, esconder) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const m = { id: x.id, em: int(x.em, 1, total, total) };
    if (x.ok) m.ok = true;
    // o prêmio vai junto quando o livro não esconde, ou quando a meta já foi alcançada
    if ((!esconder || m.ok) && NOME_TIPO[x.tipo]) {
      m.tipo = x.tipo; m.nome = linha(x.nome, LIM.nome); m.desc = txt(x.desc, LIM.desc);
      if (x.tipo === 'skill' && USOS.includes(x.uso)) m.uso = x.uso;
      Object.assign(m, extras(x, x.tipo));
    }
    return m;
  }
  function leituraDe(x) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const total = int(x.total, 1, LIM.total, 100), esconder = !!x.esconder;
    const k = kindDe(x.k);
    const c = { id: x.id, nome: linha(x.nome, LIM.nome) || (k === 'treino' ? 'Treino sem nome' : 'Livro sem nome'), desc: txt(x.desc, LIM.desc), total, dado: dadoLimpo(x.dado) || DADO_PADRAO,
      fixa: int(x.fixa, -LIM.fixa, LIM.fixa, 0), esconder, pts: int(x.pts, 0, total, 0), metas: [] };
    if (idOk(x.l)) c.l = x.l;
    if (k === 'treino') c.k = 'treino';
    if (ehObj(x.aj)) {
      const aj = {}, d = dadoLimpo(x.aj.dado);
      if (d) aj.dado = d;
      if (x.aj.fixa !== undefined && x.aj.fixa !== null && x.aj.fixa !== '' && Number.isFinite(Number(x.aj.fixa))) aj.fixa = int(x.aj.fixa, -LIM.fixa, LIM.fixa, 0);
      if (Object.keys(aj).length) c.aj = aj;
    }
    const vistos = new Set();
    for (const y of Array.isArray(x.metas) ? x.metas : []) {
      const m = metaDaCopia(y, total, esconder);
      if (!m || vistos.has(m.id) || c.metas.length >= LIM.metas) continue;
      vistos.add(m.id); c.metas.push(m);
    }
    c.metas.sort(porMarco);
    const h = [];
    for (const r of Array.isArray(x.hist) ? x.hist : []) {
      if (!ehObj(r) || h.length >= LIM.hist) continue;
      const v = Math.round(Number(r.v)), t = Math.round(Number(r.t));
      if (!Number.isFinite(v)) continue;
      h.push({ v, t: Number.isFinite(t) ? t : 0, r: linha(r.r, 80), q: linha(r.q, 40) });
    }
    if (h.length) c.hist = h;
    return c;
  }
  function norm(lista) {
    const out = [], vistos = new Set();
    for (const x of Array.isArray(lista) ? lista : []) {
      const c = leituraDe(x);
      if (!c || vistos.has(c.id) || out.length >= LIM.leituras) continue;
      vistos.add(c.id); out.push(c);
    }
    return out;
  }
  /* A cópia de um livro da estante para a ficha. Com a cópia de antes (antiga), ficam os pontos, o ajuste, as leituras
     e as metas já alcançadas (com o prêmio à mostra). */
  function copiaDoLivro(livro, id, antiga) {
    const l = livroDe(livro);
    if (!l || !idOk(id)) return null;
    const a = antiga ? leituraDe(antiga) : null, oks = new Map(((a && a.metas) || []).filter(m => m.ok).map(m => [m.id, m]));
    return leituraDe({ id, l: l.id, k: l.k, nome: l.nome, desc: l.desc, total: l.total, dado: l.dado, fixa: l.fixa, esconder: l.esconder,
      pts: a ? a.pts : 0, aj: a && a.aj, hist: a && a.hist,
      metas: l.metas.map(m => Object.assign({}, m, oks.has(m.id) ? { ok: true } : {})) });
  }
  // o dado que vale para este personagem: { dado, fixa, expr ("1d100+10") }
  function dadoDe(c) {
    const aj = (c && c.aj) || {}, dado = aj.dado || (c && c.dado) || DADO_PADRAO, fixa = aj.fixa !== undefined ? aj.fixa : ((c && c.fixa) || 0);
    return { dado, fixa, expr: dado + (fixa > 0 ? '+' + fixa : fixa < 0 ? '−' + (-fixa) : ''), ajustado: !!(c && c.aj) };
  }
  // os pontos depois de uma leitura que deu v (presos entre 0 e o total)
  const depoisDe = (c, v) => Math.max(0, Math.min(c.total, (c.pts || 0) + Math.round(Number(v) || 0)));
  const terminado = c => !!c && c.pts >= c.total;
  const fracao = c => (c && c.total ? Math.max(0, Math.min(1, c.pts / c.total)) : 0);
  // a próxima meta ainda não alcançada (ou null)
  const proxima = c => (c && c.metas.find(m => c.pts < m.em)) || null;

  /* O que falta fazer na ficha: as metas que a barra passou e ainda não deram o prêmio (dar), e as que deram o prêmio
     mas a barra voltou para trás delas (tirar). livro: o da estante (com os prêmios escondidos), se houver. */
  function aConferir(c, livro) {
    const l = livro ? livroDe(livro) : null, dar = [], tirar = [];
    for (const m of c.metas) {
      const alc = c.pts >= m.em;
      const premio = (l && l.metas.find(x => x.id === m.id)) || (m.tipo ? m : null);
      if (alc && !m.ok && premio) dar.push(Object.assign({}, premio, { em: m.em }));
      if (!alc && m.ok) tirar.push(Object.assign({}, premio || m, { em: m.em }));
    }
    return { dar, tirar };
  }
  // marca a meta como alcançada (com o prêmio à mostra) ou não → a cópia nova
  function marcar(c, metaId, ok, premio) {
    const x = leituraDe(c);
    if (!x) return c;
    x.metas = x.metas.map(m => {
      if (m.id !== metaId) return m;
      const n = { id: m.id, em: m.em };
      if (ok) n.ok = true;
      const p = premio || m;
      if ((ok || !x.esconder) && NOME_TIPO[p.tipo]) { n.tipo = p.tipo; n.nome = p.nome || ''; n.desc = p.desc || ''; if (p.uso) n.uso = p.uso; Object.assign(n, extras(p, p.tipo)); }
      return n;
    });
    return leituraDe(x);
  }
  // o id do prêmio na ficha (a skill única, a aptidão): fica o mesmo, para saber tirar depois
  const idDoPremio = (copiaId, metaId) => ('lv' + String(copiaId).replace(/^lc_?/, '') + '_' + String(metaId).replace(/^mt_?/, '')).slice(0, 40);
  // os conhecimentos que o personagem já tem, de todos os livros: [{ nome, desc, livro }]
  function conhecimentos(lista) {
    const out = [];
    for (const c of norm(lista)) for (const m of c.metas) if (m.ok && m.tipo === 'conhecimento') out.push({ nome: m.nome || 'Conhecimento', desc: m.desc || '', livro: c.nome });
    return out;
  }
  const nomeAtrib = ch => (ATRIB.find(a => a[0] === ch) || [ch, ch])[1];
  // o nome que aparece: o do ponto de atributo é a conta (+2 em Agilidade)
  const nomeDoPremio = m => (m && m.tipo === 'atrib' ? (m.v > 0 ? '+' : '−') + Math.abs(m.v || 1) + ' em ' + nomeAtrib(m.ch) : (m && m.nome) || '');
  const textoDoPremio = m => (m && m.tipo ? NOME_TIPO[m.tipo] + (nomeDoPremio(m) ? ': ' + nomeDoPremio(m) : '') : 'Prêmio escondido');
  // (lote 231) os lugares que os livros revelaram: [{ nome, desc, livro }]
  function lugares(lista) {
    const out = [];
    for (const c of norm(lista)) for (const m of c.metas) if (m.ok && m.tipo === 'local') out.push({ nome: m.nome || 'Um lugar', desc: m.desc || '', livro: c.nome });
    return out;
  }

  const api = { TIPOS_DE, ATRIB, kindDe, nomeAtrib, nomeDoPremio, lugares, LIM, TIPOS, NOME_TIPO, USOS, DADO_PADRAO, dadoLimpo, livroDe, normBib, leituraDe, norm, copiaDoLivro, dadoDe, depoisDe, terminado, fracao, proxima,
    aConferir, marcar, idDoPremio, conhecimentos, textoDoPremio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.TC = raiz.TC || {}; raiz.TC.leitura = api; }
})(typeof window !== 'undefined' ? window : globalThis);
