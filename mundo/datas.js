/* (lote 345) O aviso das datas no Mapa-múndi: quando um aniversário (de nascimento ou de casamento) das fichas da mesa
   cai em até 3 dias do dia do mundo deste mapa, aparece um aviso para quem abre o mapa — uma vez por dia do mundo, por
   aparelho. As contas são as das fichas (TC.rules.datasProximas). */
(function () {
  'use strict';
  const DIAS = 3, L = 'tinycats:mundo:datasVisto';
  const MESES_PADRAO = ['Alvorada', 'Degelo', 'Semeadura', 'Florada', 'Verdor', 'Solar', 'Colheita', 'Âmbar', 'Brumas', 'Geada', 'Vigília', 'Noite Longa'].map(nome => ({ nome, dias: 30 }));
  let ultimo = '';
  function checar() {
    const App = window.Mundo, TC = window.TC, N = window.MundoNucleo;
    if (!App || !App.pronto || !App.mapa || !App.mapa.cal || !TC || !TC.rules || !TC.rules.datasProximas || !N || !N.dataDe) return;
    if (!TC.dados || !TC.dados.disponivel || !TC.dados.disponivel()) return;
    const cal = App.mapa.cal, dia = Math.max(0, Math.floor(+cal.dia || 0)), chave = App.mapa.id + ':' + dia;
    if (chave === ultimo) return; ultimo = chave;
    let visto = ''; try { visto = localStorage.getItem(L) || ''; } catch (e) { /* sem armazenamento */ }
    if (visto === chave) return;
    const meses = Array.isArray(cal.meses) && cal.meses.some(m => m && typeof m === 'object') ? cal.meses.filter(m => m && typeof m === 'object').map(m => ({ nome: String(m.nome || ''), dias: Math.max(1, Math.round(+m.dias || 30)) })) : MESES_PADRAO;
    const d = N.dataDe(cal, dia), hoje = { d: d.diaMes, m: d.mes, a: d.ano };
    const P = TC.dados.col('personagens'), fichas = (P && P.todas ? P.todas() : []).filter(l => l && !l.apagado && l.ficha).map(l => ({ id: l.id, nome: l.nome, ficha: l.ficha }));
    const evs = TC.rules.datasProximas(fichas, hoje, meses, DIAS);
    if (!evs.length) return;
    try { localStorage.setItem(L, chave); } catch (e) { /* sem armazenamento */ }
    const txt = evs.map(ev => (ev.tipo === 'nasc' ? '🎂 ' : '💍 ') + TC.rules.textoData(ev)).join(' · ');
    if (App.toast) App.toast(txt, null, null, 12000);
  }
  setInterval(checar, 4000);
  window.MundoDatas = { checar };
})();
