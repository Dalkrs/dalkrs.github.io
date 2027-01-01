/* =======================================================================
   TC.condicoes — "Fica melhor se…" (lote 550), sem DOM: uma lista só de condições para as cartas, as habilidades e os equipamentos.
   UMA LINHA: { s: a condição, k: o ganho, n: quanto, txt }  e, conforme a condição: p (a Vida, em %), c (qual condição do token),
     m (quantos inimigos), q (a condição escrita à mão, em "livre"); conforme o ganho: g (a condição que ele põe), r (por quantas rodadas), v ("2d6", nos itens).
   Onde mora: na carta, ct.se; na habilidade, se; no efeito do item, ef[i].se (uma só, com os ganhos GANHOS_ITEM).
   Quem confere é a tela das Cenas (Condic): aqui só o modelo e as palavras. "livre" o site não sabe conferir: ele pergunta.
   ======================================================================= */
(function (root) {
  'use strict';
  const eh = x => !!x && typeof x === 'object' && !Array.isArray(x), txt = (v, m) => String(v == null ? '' : v).trim().slice(0, m), int = (v, a, b, p) => { const n = Math.round(Number(v)); return Math.max(a, Math.min(b, Number.isFinite(n) ? n : p)); };
  const conds = () => { const R = root.TC && root.TC.rules, H = root.TC && root.TC.habilidades; return (R && R.CONDICOES ? R.CONDICOES.map(c => [c.id, c.n]) : (H && H.CONDS) || []); };
  const nomeCond = id => (conds().find(c => c[0] === id) || [, id])[1];
  const GRUPOS = Object.freeze([['eu', 'Você'], ['alvo', 'O alvo'], ['campo', 'O campo'], ['hist', 'Outras cartas'], ['carta', 'Esta carta'], ['outra', 'Outra coisa']]);
  // [chave, no botão, grupo, explicação curta]
  const SES = Object.freeze([
    ['vidab', 'Você está com pouca Vida', 'eu', ''], ['vidach', 'Você está com a Vida cheia', 'eu', ''], ['mana0', 'Ela gasta o fim da sua barra', 'eu', 'a Mana fica em zero'], ['parado', 'Você não andou neste turno', 'eu', 'só na luta'],
    ['alvob', 'O alvo está com pouca Vida', 'alvo', ''], ['alvoc', 'O alvo tem uma condição', 'alvo', 'Lento, Preso, Marcado…'], ['alvoso', 'O alvo está sozinho', 'alvo', 'sem aliado dele a 2 quadrados'], ['alvoja', 'O alvo já apanhou nesta rodada', 'alvo', 'só na luta'], ['alvoini', 'O alvo é um velho inimigo', 'alvo', 'pelo nome'],
    ['colado', 'Há um aliado colado em você', 'campo', ''], ['perto', 'Há vários inimigos perto', 'campo', 'a até 2 quadrados'], ['inv', 'Há uma invocação sua em campo', 'campo', ''], ['caiu', 'Uma invocação sua caiu nesta luta', 'campo', ''], ['amigo', 'Um velho amigo está no mapa', 'campo', 'pelo nome'], ['inimigo', 'Um velho inimigo está no mapa', 'campo', 'pelo nome'], ['noite', 'É noite', 'campo', 'a hora da cena'], ['chuva', 'Está chovendo', 'campo', 'o clima da cena'],
    ['ultima', 'É a última carta da mão', 'carta', ''], ['naipe', 'É da mesma região da carta anterior', 'carta', ''], ['terceira', 'É a terceira carta da rodada', 'carta', 'ou a quarta…'], ['invertida', 'Ela saiu invertida', 'carta', ''], ['descarte', 'Ela veio do descarte', 'carta', 'foi resgatada'], ['equip', 'É equipada numa invocação sua', 'carta', ''],
    // (lote 564) a história entre as cartas: outra carta pelo nome (até 3), ou qualquer uma de uma cor ou de um tipo
    ['hcaiu', 'Outra invocação caiu', 'hist', 'foi derrotada nesta luta'], ['hsaiu', 'Outra invocação foi desconjurada', 'hist', 'foi embora de pé, sem cair'], ['hcampo', 'Outra invocação está em campo', 'hist', ''], ['hjogou', 'Outra carta já foi jogada', 'hist', 'antes dela, nesta luta'], ['hdesc', 'Outra carta está no descarte', 'hist', ''],
    ['livre', 'Eu escrevo a condição', 'outra', 'o site pergunta na hora'],
  ].map(x => Object.freeze(x)));
  const GANHOS = Object.freeze([['tier', 'Fica mais forte'], ['puxa', 'Puxa cartas'], ['custo', 'Custa menos'], ['caro', 'Custa mais'], ['sacr', 'Não sacrifica cartas'], ['alvo', 'Acerta mais alguém'], ['cond', 'Põe uma condição'], ['dura', 'Dura mais'], ['volta', 'Volta para a mão'], ['uso', 'Não gasta o uso'], ['txt', 'Outra coisa']]);
  const GANHOS_ITEM = Object.freeze([['so', 'Só acontece assim'], ['mais', 'Fica mais forte'], ['dura', 'Dura mais'], ['txt', 'Outra coisa']]);
  const MAX = 6, maxDe = tipo => (tipo === 'carta' ? 8 : tipo === 'item' ? 4 : 6), GENTE = /^(amigo|inimigo|alvoini)$/, HIST = /^h(caiu|saiu|campo|jogou|desc)$/, doAlvo = s => /^alvo(b|c|so|ja|ini)$/.test(s), deCarta = s => ['carta', 'hist'].includes((SES.find(x => x[0] === s) || [])[2]);
  const antiga = s => /^(ultima|naipe|inv|equip)$/.test(s);
  /* o que serve para quê. tipo: 'carta' | 'hab' | 'item'; o: { us (a arma quebra, ou a habilidade tem recarga), sc (sacrifica) } */
  const ses = tipo => SES.filter(x => tipo === 'carta' || (!deCarta(x[0]) && !(tipo === 'item' && x[0] === 'mana0')));
  function serve(s, k, tipo) {
    if (tipo === 'item') return GANHOS_ITEM.some(g => g[0] === k); if (!GANHOS.some(g => g[0] === k)) return false;
    if (k === 'caro' && (tipo !== 'carta' || !deCarta(s) || s === 'equip')) return false;
    if (tipo === 'hab' && (k === 'puxa' || k === 'sacr' || k === 'volta')) return false;
    if (s === 'equip') return ['custo', 'sacr', 'puxa', 'txt'].includes(k);
    if ((doAlvo(s) || s === 'livre' || s === 'mana0') && (k === 'custo' || k === 'sacr')) return false;      // o custo sai antes de saber quem é o alvo
    return true;
  }
  const dado = v => { const s = txt(v, 12).replace(/\s+/g, '').toLowerCase(); return /^(\d{1,2}d\d{1,3}|\d{1,4})([+-]\d{1,3})?$/.test(s) ? s : ''; };
  const nomes = v => txt(v, 200).split(/[,;\n]/).map(x => x.trim()).filter(Boolean).slice(0, 6), chave = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // o nome do token é o de alguém da lista? "Hedmund" também reconhece "Cavaleiro Hedmund" (palavras inteiras)
  const ehDaLista = (nm, nome) => { const a = ' ' + chave(nome) + ' '; return a.trim().length > 0 && nomes(nm).some(x => { const k = chave(x); return k && a.includes(' ' + k + ' '); }); };
  const ou = v => { const l = nomes(v); return l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' ou ' + l[l.length - 1]; };
  function linha(y, tipo) {
    if (!eh(y) || !ses(tipo).some(z => z[0] === y.s)) return null; const G = tipo === 'item' ? 'so' : 'tier', k = serve(y.s, y.k, tipo) ? y.k : serve(y.s, G, tipo) ? G : 'txt', z = { s: y.s, k }, t = txt(y.txt, 160);
    if (y.s === 'vidab' || y.s === 'alvob') z.p = int(y.p, 1, 99, 50); if (y.s === 'alvoc') { const c = txt(y.c, 40); if (/^[\w-]+$/.test(c)) z.c = c; } if (y.s === 'perto') z.m = int(y.m, 2, 9, 3); if (y.s === 'livre') { z.q = txt(y.q, 80); if (!z.q) return null; }
    if (GENTE.test(y.s)) { z.nm = nomes(y.nm).join(', ').slice(0, 120); if (!z.nm) return null; }      // (lote 567) os nomes, separados por vírgula
    if (HIST.test(y.s)) {
      // l: as cartas certas; gp: uma cor (np) ou um tipo (tp), e m quantas dela; cd: o ganho vale uma vez por carta (até mx vezes); sg: segredo, o jogador só vê quando acontece
      const g = eh(y.gp) ? (y.gp.k === 'n' && txt(y.gp.np, 60) ? { k: 'n', np: txt(y.gp.np, 60) } : y.gp.k === 't' ? { k: 't', tp: txt(y.gp.tp, 10) } : null) : null, l = (Array.isArray(y.l) ? y.l : []).filter(x => eh(x) && typeof x.m === 'string' && x.m).slice(0, 3).map(x => ({ m: x.m.slice(0, 40), n: txt(x.n, 80) || 'Carta' }));
      if (g) { g.n = txt(y.gp.n, 40) || 'cartas'; z.gp = g; z.m = int(y.m, 1, 9, 1); } else if (l.length) z.l = l; else return null;
      if (y.cd && ['tier', 'puxa', 'custo', 'caro'].includes(k)) { z.cd = 1; z.mx = int(y.mx, 1, 5, 3); } if (y.sg) z.sg = 1;
    }
    if (['tier', 'puxa', 'custo', 'caro', 'alvo', 'dura'].includes(k)) z.n = int(y.n, 1, 3, 1); if (k === 'cond') { const g = txt(y.g, 40); if (!/^[\w-]+$/.test(g)) return null; z.g = g; z.r = int(y.r, 0, 20, 1); } if (k === 'mais') { z.v = dado(y.v); if (!z.v) return null; }
    if (t) z.txt = t; return k === 'txt' && !t ? null : z;
  }
  const norm = (l, tipo) => (Array.isArray(l) ? l : []).map(y => linha(y, tipo)).filter(Boolean).slice(0, maxDe(tipo));
  const cs = n => n + (n === 1 ? ' carta' : ' cartas');
  const junta = l => l.map(x => x.n.replace(/^Invocação: */i, '')).reduce((a, n, i, t) => a + (i ? (i === t.length - 1 ? ' e ' : ', ') : '') + n, '');
  function quandoHist(y) {
    const g = y.gp, n = g ? y.m || 1 : y.l.length, pl = n > 1, q = g ? n + (pl ? ' cartas ou mais' : ' carta') + (g.k === 't' ? ' do tipo ' : ' de ') + g.n : junta(y.l);
    if (y.s === 'hsaiu') return q + (pl ? ' tiverem saído de campo sem cair' : ' tiver saído de campo sem cair');
    return y.s === 'hcaiu' ? q + (pl ? ' tiverem caído' : ' tiver caído') + ' nesta luta' : y.s === 'hcampo' ? q + (pl ? ' estiverem' : ' estiver') + ' em campo' : y.s === 'hdesc' ? q + (pl ? ' estiverem' : ' estiver') + ' no descarte' : g ? (pl ? 'já tiverem saído ' : 'já tiver saído ') + q : q + (pl ? ' já tiverem sido jogados' : ' já tiver sido jogado');
  }
  // "para cada uma": o ganho se soma, uma vez por carta
  const cadaHist = y => { const o = { hcaiu: 'caiu', hsaiu: 'saiu de campo sem cair', hcampo: 'está em campo', hjogou: 'foi jogado antes dela', hdesc: 'está no descarte' }[y.s], q = y.gp ? 'uma carta' + (y.gp.k === 't' ? ' do tipo ' : ' de ') + y.gp.n : y.l.map(x => x.n.replace(/^Invocação: */i, '')).join(' ou '); return 'Cada vez que ' + q + ' ' + o + ' (até ' + y.mx + (y.mx === 1 ? ' vez)' : ' vezes)'); };
  function quando(y) {
    if (HIST.test(y.s)) return quandoHist(y);
    return { vidab: () => 'estiver com ' + y.p + '% da Vida ou menos', vidach: () => 'estiver com a Vida cheia', mana0: () => 'gastar o fim da barra', parado: () => 'não tiver andado neste turno', alvob: () => 'o alvo estiver com ' + y.p + '% da Vida ou menos', alvoc: () => 'o alvo estiver ' + (y.c ? 'com ' + nomeCond(y.c) : 'com alguma condição'), alvoso: () => 'o alvo estiver sozinho', alvoja: () => 'o alvo já tiver apanhado nesta rodada',
      amigo: () => 'um velho amigo estiver no mapa (' + ou(y.nm) + ')', inimigo: () => 'um velho inimigo estiver no mapa (' + ou(y.nm) + ')', alvoini: () => 'o alvo for um velho inimigo (' + ou(y.nm) + ')', colado: () => 'houver um aliado colado em você', perto: () => 'houver ' + y.m + ' ou mais inimigos perto', inv: () => 'houver uma invocação sua em campo', caiu: () => 'uma invocação sua tiver caído nesta luta', noite: () => 'for noite', chuva: () => 'estiver chovendo',
      ultima: () => 'for a última carta da mão', naipe: () => 'for da mesma região da carta anterior', terceira: () => 'for a terceira carta da rodada', invertida: () => 'sair invertida', descarte: () => 'tiver vindo do descarte', equip: () => 'for equipada numa invocação sua', livre: () => y.q }[y.s]();
  }
  const NG = { tier: y => 'fica ' + y.n + ' tier mais forte', puxa: y => 'puxa ' + cs(y.n), custo: y => 'custa ' + y.n + ' a menos', caro: y => 'custa ' + y.n + ' a mais', sacr: () => 'não sacrifica cartas', alvo: y => 'acerta mais ' + (y.n === 1 ? 'uma pessoa' : y.n + ' pessoas'), cond: y => 'põe ' + nomeCond(y.g) + (y.r ? ' por ' + y.r + (y.r === 1 ? ' rodada' : ' rodadas') : ''), dura: y => 'dura mais ' + y.n + (y.n === 1 ? ' rodada' : ' rodadas'), volta: () => 'volta para a mão', uso: () => 'não gasta o uso', so: () => 'só assim acontece', mais: y => 'soma mais ' + y.v, txt: () => '' };
  const ganho = y => [NG[y.k](y), y.txt || ''].filter(Boolean).join('. '), texto = y => y.cd ? cadaHist(y) + ': ' + ganho(y) + '.' : 'Se ' + quando(y) + ': ' + ganho(y) + '.';
  const api = { GRUPOS, SES, GANHOS, GANHOS_ITEM, MAX, maxDe, HIST, GENTE, ehDaLista, conds, nomeCond, ses, serve, doAlvo, deCarta, antiga, norm, linha, quando, ganho, texto, dado };
  root.TC = root.TC || {}; root.TC.condicoes = api; if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
