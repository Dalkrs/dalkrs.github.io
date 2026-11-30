/* Tiny Cats · a força do grupo (lote 219): quem está atrasado para o nível.
   Duas comparações para cada personagem, contra o esperado para o nível dele:
     · só atributo           os cinco atributos do nível (sem a árvore) × os pontos que o nível dá (com o tier);
     · atributo + equipamento o mesmo, mais o número principal de cada peça equipada × o da faixa que o nível pede
                              (F1 1–5, F2 6–10, F3 11–20, F4 21–30), sem melhoria.
   As peças que contam: a arma, a armadura e a bota (a que falta conta zero) e, se estiver equipado, o escudo e o
   acessório. Quem não usa equipamento na regra (nem arma nem armadura equipadas) fica só com a comparação de atributo.
   A cor: 10% ou mais acima do esperado = verde ('forte'); 10% ou mais abaixo = vermelho ('fraco'); no meio = branco.
   "Subir para a faixa X": a faixa nova, o material e a melhoria que o mestre escolher; os números sobem até o da faixa
   (nenhum desce). Tudo aqui é conta (sem tela): fichas/forca.js desenha. */
(function (root) {
  'use strict';
  let rNode = null;
  const R = () => (root.TC && root.TC.rules) || rNode || (typeof module !== 'undefined' && module.exports && typeof require === 'function' ? (rNode = require('./rules.js')) : null);
  const PECAS = ['arma', 'armadura', 'bota', 'escudo', 'acessorio'];
  const SEMPRE = ['arma', 'armadura', 'bota'];
  const NOME_PECA = { arma: 'Arma', armadura: 'Armadura', bota: 'Bota', escudo: 'Escudo', acessorio: 'Acessório' };
  const LIMITE = 0.10;
  const num = v => { const n = +v; return Number.isFinite(n) ? n : 0; };

  // a cor de uma comparação: { tem, quer } → 'forte' | 'fraco' | 'normal' (sem esperado: 'normal')
  function cor(tem, quer) {
    if (!(quer > 0)) return 'normal';
    const d = (tem - quer) / quer;
    return d >= LIMITE - 1e-9 ? 'forte' : d <= -LIMITE + 1e-9 ? 'fraco' : 'normal';
  }
  const pct = (tem, quer) => (quer > 0 ? Math.round((tem - quer) / quer * 100) : 0);
  const comp = (tem, quer) => ({ tem: Math.round(tem), quer: Math.round(quer), pct: pct(tem, quer), cor: cor(tem, quer) });

  /* As peças equipadas de um personagem na regra: a melhor de cada tipo (pelo número principal). → [{ peca, it, r }] */
  function pecasDe(pc) {
    const Rr = R(); if (!Rr) return [];
    const itens = pc && Array.isArray(pc.itens) ? pc.itens : [], melhor = {};
    for (const it of itens) {
      if (!Rr.itemAtivo(it, itens)) continue;
      const peca = Rr.pecaDoItem(it); if (!PECAS.includes(peca)) continue;
      const r = Rr.itemNaRegra(it, pc.level);
      if (!melhor[peca] || r.valor > melhor[peca].r.valor) melhor[peca] = { peca, it, r };
    }
    return PECAS.filter(p => melhor[p]).map(p => melhor[p]);
  }

  /* A força de um personagem. cfg: a configuração das fichas (os níveis e os tiers).
     → { nivel, faixa (a que o nível pede), atr: comp, total: comp | null, usaEq, pecas: [{ peca, nome, id, tem (o
        número), quer (o da faixa do nível), faixaItem (a etiqueta, ou null), atrasada, falta }] , atrasadas: n } */
  function forcaDe(pc, cfg) {
    const Rr = R(); if (!Rr || !pc) return null;
    const nivel = Math.max(1, Math.round(num(pc.level) || 1)), f = Rr.faixaDoNivel(nivel);
    let c; try { c = Rr.calcular(pc, cfg); } catch (e) { return null; }
    const atrTem = ['FOR', 'DES', 'VIT', 'CAN', 'AGI'].reduce((s, k) => s + num(c.nat && c.nat[k]), 0), atrQuer = num(c.total);
    const tem = pecasDe(pc), porPeca = new Map(tem.map(x => [x.peca, x]));
    const usaEq = porPeca.has('arma') || porPeca.has('armadura');
    const pecas = [];
    if (usaEq) for (const p of PECAS) {
      const x = porPeca.get(p);
      if (!x && !SEMPRE.includes(p)) continue;
      const quer = num(Rr.valorDaFaixa(f, p, 0));
      if (!x) { pecas.push({ peca: p, nomePeca: NOME_PECA[p], nome: null, id: null, tem: 0, quer, faixaItem: null, atrasada: true, falta: true }); continue; }
      const fi = Rr.etiquetasEq(x.it).faixa, temN = num(x.r.valor);
      // atrasada: a etiqueta é de uma faixa menor que a do nível, ou o número não chega ao da faixa (o acessório: só a etiqueta)
      const atrasada = (fi != null && fi < f) || (p !== 'acessorio' && !Rr.temNiveis(x.it) && temN < quer);
      pecas.push({ peca: p, nomePeca: NOME_PECA[p], nome: String(x.it.nome || '').trim() || 'Item sem nome', id: x.it.id, tem: temN, quer, faixaItem: fi, mat: Rr.etiquetasEq(x.it).mat, melhoria: Rr.etiquetasEq(x.it).melhoria, atrasada, falta: false });
    }
    const eqTem = pecas.reduce((s, x) => s + x.tem, 0), eqQuer = pecas.reduce((s, x) => s + x.quer, 0);
    return { nivel, faixa: f, atr: comp(atrTem, atrQuer), total: usaEq ? comp(atrTem + eqTem, atrQuer + eqQuer) : null, usaEq, pecas, atrasadas: pecas.filter(x => x.atrasada).length };
  }

  /* "Subir para a faixa X": o item novo (não muda o que recebeu). mat 1–3 ou null (fica o de agora); melhoria 0–5
     (até o que o material deixa). → { it, muda: [textos] } | { erro } */
  function subirFaixa(it, nivelPc, f, mat, melhoria) {
    const Rr = R(); if (!Rr || !it) return { erro: 'Sem as regras.' };
    f = Math.max(1, Math.min(4, Math.round(num(f) || 1)));
    const e0 = Rr.etiquetasEq(it), m = mat == null || mat === '' ? e0.mat : Math.max(1, Math.min(3, Math.round(num(mat))));
    let q = Math.max(0, Math.min(5, Math.round(num(melhoria))));
    if (q && !m) return { erro: 'Escolha o material para dar melhoria.' };
    if (m && q > Rr.MAT_MAX[m]) return { erro: 'Q' + m + ' sobe até +' + Rr.MAT_MAX[m] + '.' };
    const novo = JSON.parse(JSON.stringify(it)), muda = [];
    if (e0.faixa !== f) muda.push('faixa ' + (e0.faixa ? 'F' + e0.faixa : 'sem faixa') + ' → F' + f);
    novo.faixa = f;
    if (m) { if (m !== e0.mat) muda.push('material Q' + m); novo.mat = m; }
    if (q !== e0.melhoria) muda.push(q ? 'melhoria +' + q : 'sem melhoria');
    if (q) novo.melhoria = q; else delete novo.melhoria;
    const a = Rr.ajusteDoItem(novo, nivelPc);
    const out = a ? a.it : novo;
    if (a) for (const t of a.muda) if (!/^faixa /.test(t) && !muda.includes(t)) muda.push(t);
    if (!muda.length) return { erro: 'Nada muda: o item já está assim.' };
    return { it: out, muda };
  }

  const API = { PECAS, NOME_PECA, LIMITE, cor, forcaDe, pecasDe, subirFaixa };
  (root.TC || (root.TC = {})).forca = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
