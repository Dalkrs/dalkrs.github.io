/* Tiny Cats · o Time Skip (lote 575): as contas, sem página e sem DOM (navegador: TC.timeskip; Node: testes).
   Três coisas, todas só do mestre (documentos do Escudo):
     escudo:skip   os planos do mundo (curto, médio e longo prazo, com quantos anos levam), o que lembrar num salto e os saltos dados
     escudo:gen    a Genealogia: as fileiras de dados que o mestre monta (cada dado com o que cada número quer dizer) e o que saiu
   Nada rola nem acontece sozinho: o mestre rola no F2, e o site lê a regra que ele escreveu. */
(function (root) {
  'use strict';
  const DOC = { skip: 'escudo:skip', gen: 'escudo:gen' };
  const ehObj = v => !!v && typeof v === 'object' && !Array.isArray(v), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, p) => { const n = Number(v); return v !== null && v !== '' && Number.isFinite(n) ? n : p; };
  const linha = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n), texto = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').slice(0, n);
  let seq = 0; const novoId = p => p + Date.now().toString(36).slice(-6) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 5), idOk = v => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : null);
  const data = v => (ehObj(v) && num(v.a) != null ? { a: Math.round(num(v.a)), m: clamp(Math.round(num(v.m, 0)), 0, 98), d: clamp(Math.round(num(v.d, 1)), 1, 99) } : null);

  /* ---------------- os planos ---------------- */
  const PRAZO = { curto: ['Curto prazo', 3, 'até uns 5 anos'], medio: ['Médio prazo', 10, 'de 5 a 20 anos'], longo: ['Longo prazo', 30, 'mais de 20 anos'] };
  const ESTADO = { anda: 'Em andamento', feito: 'Aconteceu', parou: 'Não deu certo' };
  const LEMBRAR = ['Quem envelheceu? Quem morreu?', 'Quem teve filhos? (Genealogia)', 'O que os filhos receberam: item, habilidade, ouro', 'O que aconteceu no meio tempo?', 'Quem manda em cada lugar agora?', 'O que o grupo antigo deixou para trás?'];
  function normPlano(x) { const p = PRAZO[x.prazo] ? x.prazo : 'curto'; return { id: idOk(x.id) || novoId('pl'), n: linha(x.n, 90) || 'Plano sem nome', quem: linha(x.quem, 60), prazo: p, ini: Math.round(num(x.ini, 0)), anos: clamp(Math.round(num(x.anos, PRAZO[p][1])), 0, 5000), fim: texto(x.fim, 400), st: ESTADO[x.st] ? x.st : 'anda' }; }
  function normSkip(d) {
    d = ehObj(d) ? d : {}; const L = Array.isArray(d.lembrar) ? d.lembrar : LEMBRAR.map((t, i) => ({ id: 'lb' + i, t }));
    return { v: 1, planos: (Array.isArray(d.planos) ? d.planos : []).filter(ehObj).slice(0, 150).map(normPlano), lembrar: L.filter(x => ehObj(x) && linha(x.t, 120)).slice(0, 30).map(x => ({ id: idOk(x.id) || novoId('lb'), t: linha(x.t, 120), ok: x.ok === true })),
      saltos: (Array.isArray(d.saltos) ? d.saltos : []).filter(x => ehObj(x) && data(x.de) && data(x.para)).slice(-60).map(x => ({ id: idOk(x.id) || novoId('sl'), de: data(x.de), para: data(x.para), nota: texto(x.nota, 3000) })) };
  }
  // onde o plano está: o ano em que fica pronto, quanto falta (negativo: já passou) e quanto já andou (0 a 1)
  const andamento = (p, ano) => { const fim = p.ini + p.anos; return { fim, falta: fim - ano, v: p.anos ? clamp((ano - p.ini) / p.anos, 0, 1) : ano >= p.ini ? 1 : 0 }; };
  // num salto: os que ficam prontos no caminho (ou já estavam prontos, sem resposta) e os que continuam
  function noSalto(planos, ano0, ano1) { const l = planos.filter(p => p.st === 'anda'); return { prontos: l.filter(p => p.ini + p.anos <= ano1).sort((a, b) => a.ini + a.anos - b.ini - b.anos), andam: l.filter(p => p.ini + p.anos > ano1).sort((a, b) => a.ini + a.anos - b.ini - b.anos) }; }

  /* ---------------- as datas ---------------- */
  const anosEntre = (de, para) => { let n = para.a - de.a; if (n > 0 && (para.m < de.m || (para.m === de.m && para.d < de.d))) n--; else if (n < 0 && (para.m > de.m || (para.m === de.m && para.d > de.d))) n++; return n; };
  const depois = (a, b) => b.a > a.a || (b.a === a.a && (b.m > a.m || (b.m === a.m && b.d > a.d)));
  // "24 anos", "3 meses", "12 dias"
  function distancia(de, para, meses) { const n = Math.abs(anosEntre(de, para)); if (n) return n === 1 ? '1 ano' : n + ' anos'; const tot = meses.reduce((s, x) => s + x.dias, 0), dia = x => x.a * tot + meses.slice(0, x.m).reduce((s, y) => s + y.dias, 0) + x.d, k = Math.abs(dia(para) - dia(de)); if (!k) return 'o mesmo dia'; const med = tot / meses.length, q = Math.floor(k / med); return q ? (q === 1 ? '1 mês' : q + ' meses') : k === 1 ? '1 dia' : k + ' dias'; }

  /* ---------------- a genealogia: as fileiras de dados ---------------- */
  // o menor e o maior número que um dado dá ("d100", "2d6+3"); null se não der para saber (o atributo com a fixa vai de 1 ao atributo)
  function faixaDoDado(t) { t = String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(); let m = /^(\d*)d(\d+)\s*(?:([+-])\s*(\d+))?$/.exec(t); if (m) { const n = +(m[1] || 1), f = +m[2], k = m[4] ? (m[3] === '-' ? -1 : 1) * m[4] : 0; return n >= 1 && f >= 1 ? [n + k, n * f + k] : null; } m = /^(\d+)(?: (\d+))?$/.exec(t); return m ? [Math.min(+m[1], m[2] ? +m[2] + 1 : 1), +m[1]] : null; }
  /* uma regra por linha: "1-40: não teve filho", "1 a 40 não", "41+: teve", "até 10: …", "20: gêmeos". → { l: [{ a, b, t }], ruins: [as linhas que não deu para ler] } */
  function lerRegras(s) {
    const l = [], ruins = []; for (const bruta of String(s || '').split('\n')) { const x = bruta.trim(); if (!x) continue; let m, r = null;
      if ((m = /^(?:at[ée]|menos de)\s+(-?\d+)\s*[:=.)–-]?\s*(.+)$/i.exec(x))) r = [-Infinity, /^menos/i.test(x) ? +m[1] - 1 : +m[1], m[2]];
      else if ((m = /^(?:acima de|mais de|a partir de)\s+(-?\d+)\s*[:=.)–-]?\s*(.+)$/i.exec(x))) r = [/^a partir/i.test(x) ? +m[1] : +m[1] + 1, Infinity, m[2]];
      else if ((m = /^(-?\d+)\s*(?:\+|ou mais)\s*[:=.)–-]?\s*(.+)$/i.exec(x))) r = [+m[1], Infinity, m[2]];
      else if ((m = /^(-?\d+)\s*(?:-|–|—|a|at[ée])\s*(-?\d+)\s*[:=.)–-]?\s*(.+)$/i.exec(x))) r = [Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2]), m[3]];
      else if ((m = /^(-?\d+)\s*[:=.)–-]?\s*(.+)$/.exec(x))) r = [+m[1], +m[1], m[2]];
      if (r && r[2].trim()) l.push({ a: r[0], b: r[1], t: linha(r[2], 200) }); else ruins.push(linha(x, 60)); }
    return { l, ruins };
  }
  const querDizer = (regras, v) => { const q = lerRegras(regras).l.find(x => v >= x.a && v <= x.b); return q ? q.t : ''; };
  // o que falta: os números sem regra e as linhas que não deu para ler (em português, uma frase cada)
  function faltas(dado, regras) {
    const { l, ruins } = lerRegras(regras), F = faixaDoDado(dado), out = []; if (ruins.length) out.push('Não entendi: “' + ruins[0] + '”. Escreva assim: 1-40: não teve.'); if (!l.length) return out; if (!F) return out;
    let de = null; const b = []; for (let v = F[0]; v <= Math.min(F[1], F[0] + 2000); v++) { const tem = l.some(x => v >= x.a && v <= x.b); if (!tem && de == null) de = v; if (de != null && (tem || v === F[1])) { const ate = tem ? v - 1 : v; b.push(de === ate ? String(de) : de + ' a ' + ate); de = null; } } if (b.length) out.push('Falta dizer o que é ' + b.slice(0, 3).join(', ') + '.'); return out;
  }
  const EXEMPLO = { n: 'Filhos (exemplo: mude tudo)', passos: [{ n: 'Teve filho?', d: 'd100', r: '1-40: não teve\n41-100: teve' }, { n: 'Quantos?', d: 'd6', r: '1-4: um\n5: dois\n6: três' }, { n: 'Puxou a quem?', d: 'd100', r: '1-50: à mãe\n51-100: ao pai' }, { n: 'O que herdou?', d: 'd6', r: '1-2: um item\n3-4: uma habilidade\n5: parte do ouro\n6: uma dívida' }] };
  const normPasso = x => ({ id: idOk(x.id) || novoId('ps'), n: linha(x.n, 60), d: linha(x.d, 40) || 'd100', r: texto(x.r, 1500) });
  const normFila = x => ({ id: idOk(x.id) || novoId('fl'), n: linha(x.n, 60) || 'Fileira sem nome', passos: (Array.isArray(x.passos) ? x.passos : []).filter(ehObj).slice(0, 24).map(normPasso) });
  const normReg = x => ({ id: idOk(x.id) || novoId('rg'), quem: linha(x.quem, 80), f: linha(x.f, 60), em: data(x.em), res: (Array.isArray(x.res) ? x.res : []).filter(ehObj).slice(0, 40).map(q => ({ n: linha(q.n, 60), v: Math.round(num(q.v, 0)), t: linha(q.t, 200) })), nota: texto(x.nota, 2000) });
  function normGen(d) { d = ehObj(d) ? d : {}; return { v: 1, filas: (Array.isArray(d.filas) ? d.filas : []).filter(ehObj).slice(0, 30).map(normFila), regs: (Array.isArray(d.regs) ? d.regs : []).filter(ehObj).slice(-400).map(normReg) }; }

  const api = { DOC, PRAZO, ESTADO, LEMBRAR, EXEMPLO, novoId, data, normPlano, normSkip, andamento, noSalto, anosEntre, depois, distancia, faixaDoDado, lerRegras, querDizer, faltas, normPasso, normFila, normReg, normGen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.TC = root.TC || {}).timeskip = api;
})(typeof window !== 'undefined' ? window : globalThis);
