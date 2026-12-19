/* =======================================================================
   TC.lembretes — a checklist do mestre (lote 131). Lógica pura (Node e navegador).

   Uma vez por dia (o dia de verdade, no relógio de quem usa), na primeira vez que quem mestra entra na mesa, aparece a
   lista do que vale conferir: as fichas, as aptidões, os relacionamentos, o descanso longo, as cenas… Cada item tem um
   atalho para a aba certa, e alguns mostram o que está pendente ("2 aptidões prontas para subir").
   O mestre marca o que fez (as marcas valem para aquele dia) e pode mudar a lista: renomear, tirar, criar itens e
   voltar à lista de costume.

   Onde fica: o documento escudo:lembretes (só quem mestra), { itens: [{ id, t, ir, k, p }], feitos: { dia, ids: [] } }.
   Sem `itens`, vale a lista de costume (PADRAO).

   (lote 217) O passo a passo: o item com `p` (o passo) tem uma janelinha de preencher, que o sistema dele abre
   sozinho (PASSOS: em que aba, e o nome). "Começar" vai de passo em passo, na ordem da lista; os itens sem passo
   (as cenas, o planejamento, o Jornal) continuam só com o atalho. A lista guardada antes do lote 217 ganha os passos
   novos no fim (`pv`).

     navegador   <script src="tc/lembretes.js"></script> → window.TC.lembretes
     Node        const L = require('./tc/lembretes.js')
   ======================================================================= */
(function (root) {
  'use strict';
  const DOC = 'escudo:lembretes';
  const LIM = Object.freeze({ texto: 120, itens: 30 });
  // as abas para onde um item pode levar (o id é o da aba do site)
  const ATALHOS = Object.freeze([
    { id: '', nome: 'Nenhuma' }, { id: 'fichas', nome: 'Fichas' }, { id: 'missoes', nome: 'Missões' }, { id: 'cenas', nome: 'Cenas' },
    { id: 'escudo', nome: 'Escudo do mestre' }, { id: 'mundo', nome: 'Mapa-múndi' }, { id: 'acampamento', nome: 'Bases' },
    { id: 'jornal', nome: 'Jornal' }, { id: 'cla', nome: 'Clã' }, { id: 'bestiario', nome: 'Bestiário' }, { id: 'itens', nome: 'Itens' },
    { id: 'oficina', nome: 'Oficina' }, { id: 'rolador', nome: 'Rolador' }]);
  /* k: o que o item conta (o site sabe calcular): 'aptidoes' (as prontas para subir), 'descanso' (o descanso longo do
     dia do mundo ainda não aconteceu) */
  /* (lote 217) os passos com janelinha: o id, a aba que abre a janela e o nome curto */
  const PASSOS = Object.freeze([
    { p: 'equip', aba: 'fichas', n: 'Equipamentos e força do grupo' },     // (lote 219)
    { p: 'fichas', aba: 'fichas', n: 'Vida, XP e nível' },
    { p: 'aptidoes', aba: 'fichas', n: 'Aptidões' },
    { p: 'unicos', aba: 'fichas', n: 'Barras únicas' },     // (lote 373)
    { p: 'leitura', aba: 'fichas', n: 'Leitura' },
    { p: 'extras', aba: 'fichas', n: 'Pontos extraordinários' },
    { p: 'lapros', aba: 'fichas', n: 'Lapros e pagamentos' },
    { p: 'ferimentos', aba: 'fichas', n: 'Ferimentos e bônus que acabam' },
    { p: 'relacoes', aba: 'fichas', n: 'Reputação e relações' },
    { p: 'conferencia', aba: 'fichas', n: 'O que entrou sozinho' },
    { p: 'missoes', aba: 'missoes', n: 'Missões' },
    { p: 'descanso', aba: 'acampamento', n: 'Descanso longo' },
    { p: 'tempo', aba: 'mundo', n: 'Tempo e luas' },
    { p: 'clima', aba: 'mundo', n: 'Clima e eventos' },
    { p: 'caderno', aba: 'caderno', n: 'Planejar a próxima sessão' }].map(Object.freeze));   // (lote 218) a casca abre o Caderno
  const passoDe = p => PASSOS.find(x => x.p === p) || null;
  const PADRAO = Object.freeze([
    { id: 'fichas', t: 'Atualizar as fichas (Vida, XP e o nível dos NPCs)', ir: 'fichas', p: 'fichas' },
    { id: 'equip', t: 'Conferir os equipamentos e a força do grupo', ir: 'fichas', p: 'equip', desde: 4 },
    { id: 'aptidoes', t: 'Dar XP nas aptidões que foram usadas', ir: 'fichas', k: 'aptidoes', p: 'aptidoes' },
    { id: 'unicos', t: 'Atualizar as barras únicas (uma ficha de cada vez)', ir: 'fichas', p: 'unicos', desde: 5 },
    { id: 'leitura', t: 'Rolar a leitura de quem leu', ir: 'fichas', p: 'leitura' },
    { id: 'extras', t: 'Dar os pontos extraordinários da sessão', ir: 'fichas', p: 'extras' },
    { id: 'lapros', t: 'Lapros: ganhos e gastos', ir: 'fichas', p: 'lapros' },
    { id: 'ferimentos', t: 'Ferimentos que saram e bônus que acabaram', ir: 'fichas', p: 'ferimentos' },
    { id: 'relacoes', t: 'Atualizar relacionamentos e reputação', ir: 'fichas', p: 'relacoes' },
    { id: 'conferencia', t: 'Conferir o que entrou sozinho nas fichas', ir: 'fichas', p: 'conferencia' },
    { id: 'missoes', t: 'Conferir as missões (o que terminou, o que é novo)', ir: 'missoes', p: 'missoes' },
    { id: 'descanso', t: 'Dar descanso longo, se o grupo descansou', ir: 'acampamento', k: 'descanso', p: 'descanso' },
    { id: 'tempo', t: 'Passar o tempo no Mapa-múndi e olhar as luas', ir: 'mundo', p: 'tempo' },
    { id: 'clima', t: 'O clima e os eventos do dia', ir: 'mundo', p: 'clima' },
    { id: 'caderno', t: 'Planejar a próxima sessão no Caderno', ir: 'caderno', p: 'caderno', desde: 3 },
    { id: 'cenas', t: 'Revisar as cenas da próxima sessão', ir: 'cenas' },
    { id: 'plano', t: 'Revisar o planejamento no Escudo do mestre', ir: 'escudo' },
    { id: 'jornal', t: 'Escrever o resumo da última sessão no Jornal', ir: 'jornal' },
  ].map(Object.freeze));
  const KS = ['aptidoes', 'descanso'];
  const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const idOk = k => typeof k === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(k);
  const txt = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, LIM.texto);

  // o dia de hoje no relógio de quem usa: "2026-11-10"
  function hoje(d) {
    const x = d instanceof Date ? d : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function umItem(x) {
    if (!ehObj(x) || !idOk(x.id)) return null;
    const t = txt(x.t);
    if (!t) return null;
    const o = { id: x.id, t, ir: ATALHOS.some(a => a.id === x.ir) ? x.ir : '' };
    if (KS.includes(x.k)) o.k = x.k;
    // o passo: o dado, ou (na lista de antes do lote 217) o do item de costume com o mesmo id; a "luas" de antes
    // virou parte do "tempo"
    const p = passoDe(x.p) ? x.p : passoDe(x.id) && PADRAO.some(y => y.id === x.id && y.p) ? x.id : '';
    if (p) { o.p = p; o.ir = passoDe(p).aba; }
    return o;
  }
  const semDesde = x => { const o = Object.assign({}, x); delete o.desde; return o; };
  const PV = 5;                                   // 2: o passo a passo (lote 217) · 3: o Caderno (lote 218) · 4: a força (lote 219) · 5: os Únicos (lote 373)
  // os itens que valem (os do documento, ou os de costume)
  function itensDe(dados) {
    if (!ehObj(dados) || !Array.isArray(dados.itens)) return PADRAO.map(semDesde);
    const out = [], vistos = new Set();
    for (const x of dados.itens) {
      if ((Number(dados.pv) || 1) < 2 && ehObj(x) && x.id === 'luas' && !x.p) continue;        // (lote 217) as luas foram para o "tempo"
      const i = umItem(x); if (i && !vistos.has(i.id) && out.length < LIM.itens) { vistos.add(i.id); out.push(i); }
    }
    // (lote 217) a lista guardada antes do passo a passo ganha os passos novos no fim
    const pv = Number(dados.pv) || 1;
    // (lote 219) do lote 219 em diante, o passo novo entra logo depois do último item da mesma aba (os de antes, no fim)
    if (pv < PV) for (const x of PADRAO) if (x.p && (x.desde || 2) > pv && !vistos.has(x.id) && !out.some(i => i.p === x.p) && out.length < LIM.itens) {
      vistos.add(x.id);
      let j = -1;
      if ((x.desde || 2) >= 4) for (let k = 0; k < out.length; k++) if (out[k].p && passoDe(out[k].p).aba === passoDe(x.p).aba) j = k;
      if (j >= 0) out.splice(j + 1, 0, semDesde(x)); else out.push(semDesde(x));
    }
    return out;
  }
  // a fila do passo a passo: os itens com passo, na ordem da lista (sem os já feitos hoje, se pedir)
  function fila(dados, dia, semFeitos) {
    const f = new Set(semFeitos ? feitosDe(dados, dia) : []);
    return itensDe(dados).filter(i => i.p && !f.has(i.id)).map(i => ({ id: i.id, p: i.p, aba: passoDe(i.p).aba, t: i.t, n: passoDe(i.p).n }));
  }
  /* A fila em pedaços seguidos da mesma aba (a casca abre cada aba uma vez e o sistema dela faz os passos do pedaço). */
  function pedacos(f) {
    const out = [];
    for (const x of f) { const u = out[out.length - 1]; if (u && u.aba === x.aba) u.itens.push(x); else out.push({ aba: x.aba, itens: [x] }); }
    return out;
  }
  // os ids marcados hoje (as marcas de outro dia não valem)
  function feitosDe(dados, dia) {
    const f = ehObj(dados) && ehObj(dados.feitos) ? dados.feitos : null;
    return f && f.dia === dia && Array.isArray(f.ids) ? f.ids.filter(idOk) : [];
  }
  // marcar / desmarcar um item hoje → os dados novos (não altera o que recebeu)
  function marcar(dados, dia, id, sim) {
    const d = ehObj(dados) ? JSON.parse(JSON.stringify(dados)) : {};
    const ids = new Set(feitosDe(d, dia));
    if (sim) ids.add(id); else ids.delete(id);
    d.feitos = { dia, ids: [...ids].filter(x => itensDe(d).some(i => i.id === x)) };
    return d;
  }
  // várias marcas de uma vez (o fim de um pedaço do passo a passo)
  function marcarVarios(dados, dia, ids) { let d = dados; for (const id of ids || []) d = marcar(d, dia, id, true); return d; }
  // a lista nova (do editor) → os dados novos; null volta à lista de costume
  function comItens(dados, itens) {
    const d = ehObj(dados) ? JSON.parse(JSON.stringify(dados)) : {};
    if (itens == null) { delete d.itens; delete d.pv; }
    else { d.itens = itensDe({ itens, pv: PV }); d.pv = PV; }
    if (d.feitos && Array.isArray(d.feitos.ids)) d.feitos.ids = d.feitos.ids.filter(x => itensDe(d).some(i => i.id === x));
    return d;
  }
  /* O que fica pendente, para o número ao lado do item: { aptidoes: quantas prontas para subir (de fichas:segredos,
     apt[personagem]), descanso: true se o descanso longo do dia do mundo não aconteceu }. A casca calcula o descanso;
     aqui só as aptidões (com TC.aptidoes). */
  function contaAptidoes(segredos, A, vivos) {
    const apt = ehObj(segredos) && ehObj(segredos.apt) ? segredos.apt : {};
    let n = 0;
    for (const pc of Object.keys(apt)) if (!vivos || vivos.has(pc)) n += A && A.prontas ? A.prontas(apt[pc]).length : 0;
    return n;
  }
  function pendente(item, contas) {
    if (!item || !item.k || !contas) return '';
    if (item.k === 'aptidoes') { const n = contas.aptidoes || 0; return n ? (n === 1 ? '1 aptidão pronta para subir' : n + ' aptidões prontas para subir') : ''; }
    if (item.k === 'descanso') return contas.descanso ? 'ainda não houve descanso longo hoje no mundo' : '';
    return '';
  }
  // abre sozinha? só uma vez por dia (o dia de verdade) e por mesa, neste aparelho
  const deveAbrir = (vistoEm, dia) => vistoEm !== dia;

  const API = { DOC, LIM, ATALHOS, PADRAO, PASSOS, passoDe, hoje, itensDe, feitosDe, marcar, marcarVarios, comItens, fila, pedacos, contaAptidoes, pendente, deveAbrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { root.TC = root.TC || {}; root.TC.lembretes = API; }
})(typeof window !== 'undefined' ? window : globalThis);
