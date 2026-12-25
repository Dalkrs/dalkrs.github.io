/* =======================================================================
   TC.terror — o Fita Preta, o RPG de terror (lote 444). Lógica pura (Node e navegador): as regras, as listas de
   sugestões e os geradores (a cena e o mapa). Quem desenha é terror/arte.js; quem mostra, terror/app.js.

   A mesa é de terror quando mesas.config.tema = 'terror'. Os documentos (todos com o começo "terror:"):
     terror:cfg          (mesa)    { epoca, quem, perigo, nome }
     terror:camp         (mestre)  a campanha inteira: { v, nome, ideia, agora: { c, s }, casos: [...] }
     terror:cena:<id>    (mestre)  uma cena montada (o plano: ver gerarCena)
     terror:ar           (mesa)    a cena no ar, só com o que os jogadores podem ver, e os efeitos
     terror:grav         (mesa)    as cenas já jogadas: { v, itens: [{ id, caso, nome, dec, res, img }] }
     terror:mapa:<id>    (mestre)  um mapa; terror:mapapub (mesa) o que está à mostra dele
     terror:jog:<conta>  (mesa, dono = o jogador)    a ficha, o boneco e o que ele acabou de fazer
     terror:so:<conta>   (mestre, dono = o jogador)  o recado que só ele recebe
   ======================================================================= */
(function (root) {
  'use strict';
  const EPOCAS = Object.freeze([
    { k: 'fita', n: 'Anos 80 e 90', d: 'Fita cassete, orelhão, sem celular' },
    { k: 'hoje', n: 'Hoje', d: 'Celular, internet, câmeras' },
    { k: 'futuro', n: 'Futuro', d: 'Estações, laboratórios, sistemas que falam' }]);
  const QUEM = Object.freeze([
    { k: 'comuns', n: 'Pessoas comuns', d: 'No lugar errado, na hora errada' },
    { k: 'investigadores', n: 'Investigadores', d: 'Vão atrás do caso' },
    { k: 'organizacao', n: 'Gente de uma organização', d: 'Recebem missões e cobranças' },
    { k: 'marcados', n: 'Pessoas marcadas', d: 'Têm um dom, e ele cobra' }]);
  const PERIGOS = Object.freeze([
    { k: 'mortal', n: 'Mortal', fer: 3, d: '3 ferimentos. Encheu, morre.' },
    { k: 'desgaste', n: 'Desgaste', fer: 5, d: '5 ferimentos. Encheu, cai e fica com uma sequela.' },
    { k: 'raro', n: 'Raro', fer: 7, d: '7 ferimentos. Encheu, cai; só morre se o mestre confirmar.' }]);
  const ATRIBUTOS = Object.freeze([
    { k: 'corpo', n: 'Corpo', ps: ['Atletismo', 'Briga', 'Armas brancas', 'Força bruta', 'Resistência'] },
    { k: 'reflexo', n: 'Reflexo', ps: ['Furtividade', 'Pontaria', 'Esquiva', 'Mãos leves', 'Condução'] },
    { k: 'mente', n: 'Mente', ps: ['Investigação', 'Ocultismo', 'Medicina', 'Técnica', 'Conhecimento'] },
    { k: 'presenca', n: 'Presença', ps: ['Convencer', 'Enganar', 'Intimidar', 'Ler pessoas', 'Sangue-frio'] }]);
  const chave = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const PERICIAS = Object.freeze(ATRIBUTOS.flatMap(a => a.ps.map(n => ({ k: chave(n), n, a: a.k }))));
  const MEDO_MAX = 5, MARCA_MAX = 10, CRISE_TURNOS = 3;
  const TRAUMAS = Object.freeze([
    { k: 'paranoia', n: 'Paranoia', ef: { fita: 'Um vulto parado no chiado da TV.', hoje: 'Alguém atrás dele na câmera do celular.', futuro: 'O sensor acusa uma vida a mais.' },
      txt: { fita: ['TV: (chiado) ...tem alguém atrás de você.'], hoje: ['Câmera: 1 rosto novo reconhecido.'], futuro: ['SENSOR: formas de vida na sala: +1.'] } },
    { k: 'escuro', n: 'Escuro', ef: { fita: 'As pilhas da lanterna acabam antes da hora.', hoje: 'O celular cai para 1% de bateria.', futuro: 'O setor dele entra em energia de emergência.' },
      txt: { fita: ['A lanterna pisca. Uma, duas vezes.'], hoje: ['Bateria: 1%.'], futuro: ['SETOR: energia de emergência.'] } },
    { k: 'vozes', n: 'Vozes', ef: { fita: 'O rádio desligado chama por ele.', hoje: 'Chegam áudios de um número sem dono.', futuro: 'O sistema o chama pelo apelido de infância.' },
      txt: { fita: ['RÁDIO: {nome}. Sou eu, {nome}. Responde.'], hoje: ['Número desconhecido: áudio de 0:07. É a sua voz.'], futuro: ['SISTEMA: {nome}, por que você voltou?'] } },
    { k: 'culpa', n: 'Culpa', ef: { fita: 'O rosto de quem ele perdeu, numa foto revelada.', hoje: 'O perfil de quem morreu fica online.', futuro: 'O tripulante morto consta como ativo.' },
      txt: { fita: ['Na foto, alguém que não devia estar ali.'], hoje: ['{perdido} está online.'], futuro: ['REGISTRO: {perdido}: ativo.'] } },
    { k: 'sangue', n: 'Sangue', ef: { fita: 'Manchas na ficha de papel, que voltam depois de limpas.', hoje: 'A tela trincada, com marcas de dedo.', futuro: 'O visor do capacete manchado por dentro.' },
      txt: { fita: ['A mancha voltou.'], hoje: ['Há uma digital que não é sua.'], futuro: ['VISOR: obstrução interna.'] } },
    { k: 'tempo', n: 'Perda de tempo', ef: { fita: 'A fita rebobina, e o relógio pulou.', hoje: 'Fotos que ele não lembra de ter tirado.', futuro: 'Faltam horas no registro de bordo.' },
      txt: { fita: ['REBOBINANDO'], hoje: ['12 fotos novas, às 03:33.'], futuro: ['REGISTRO: lacuna de 4 h.'] } }]);
  // (lote 453) o mesmo texto, dito para quem joga
  const paraVoce = s => [['atrás dele', 'atrás de você'], ['setor dele', 'seu setor'], ['chama por ele', 'chama por você'], ['sistema o chama', 'sistema chama você'], ['quem ele perdeu', 'quem você perdeu'], ['ele não lembra', 'você não lembra']].reduce((t, [a, b]) => t.replace(a, b), String(s || ''));
  const REACOES = Object.freeze(['Grita', 'Trava no lugar', 'Derruba o que tem na mão', 'Corre para o lado errado', 'Empurra quem está perto', 'Começa a rir baixinho', 'Se esconde e não sai',
    'Responde à voz', 'Apaga a luz', 'Segura a mão de alguém e não solta', 'Esquece onde está', 'Fala o nome de quem perdeu']);
  const REACOES_CRISE = Object.freeze(['Grita sem parar (barulho 3)', 'Corre sozinho para o escuro', 'Não reconhece os amigos', 'Fecha os olhos e não anda', 'Responde à voz (barulho 3)', 'Tranca a porta com alguém do lado de fora', 'Ataca quem encostar nele']);

  /* ---------------- contas ---------------- */
  const lim = (n, a, b) => Math.max(a, Math.min(b, Number.isFinite(+n) ? Math.round(+n) : a));
  const txt = (s, n) => String(s == null ? '' : s).slice(0, n || 400);
  const novoId = p => (p || 't') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function sorte(seed) { let a = (seed >>> 0) || 1; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = (x, y) => x + Math.floor(f() * (y - x + 1)); f.um = l => l[Math.floor(f() * l.length)]; f.mist = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; return f; }
  const perigo = cfg => PERIGOS.find(p => p.k === (cfg && cfg.perigo)) || PERIGOS[1];
  const epoca = cfg => EPOCAS.find(p => p.k === (cfg && cfg.epoca)) || EPOCAS[0];
  function normCfg(c) { c = c && typeof c === 'object' ? c : {}; return { epoca: epoca(c).k, quem: (QUEM.find(q => q.k === c.quem) || QUEM[0]).k, perigo: perigo(c).k, nome: txt(c.nome, 80) }; }
  /* As armas (lote 446). v: como a munição aparece (tambor, pente, cartuchos ou célula); cap: quantos tiros cabem; g: o
     barulho do tiro. mun = o que está na arma; res = o que a pessoa carrega fora dela. */
  const ARMAS = Object.freeze({
    fita: [{ k: 'rev38', n: 'Revólver .38', v: 'tambor', cap: 6, g: 3 }, { k: 'pist380', n: 'Pistola .380', v: 'pente', cap: 8, g: 3 }, { k: 'esp2', n: 'Espingarda de dois canos', v: 'cartuchos', cap: 2, g: 3, gr: 1, dano: 2 }, { k: 'rifle', n: 'Rifle de caça', v: 'pente', cap: 5, g: 3, gr: 1 },
      { k: 'chamas', n: 'Lança-chamas caseiro', v: 'tanque', cap: 3, g: 2, gr: 1, el: 'fogo', comb: 'alcool', luz: 1 }, { k: 'machado', n: 'Machado de bombeiro', v: 'corpo', cap: 1, g: 2, gr: 1, el: 'corte', dano: 2, arromba: 1 }, { k: 'faca_f', n: 'Faca de cozinha', v: 'corpo', cap: 1, g: 0, el: 'corte' }],
    hoje: [{ k: 'pist9', n: 'Pistola 9 mm', v: 'pente', cap: 15, g: 3 }, { k: 'rev357', n: 'Revólver .357', v: 'tambor', cap: 6, g: 3 }, { k: 'esp12', n: 'Espingarda calibre 12', v: 'cartuchos', cap: 5, g: 3, gr: 1, dano: 2 }, { k: 'choque', n: 'Arma de choque', v: 'celula', cap: 2, g: 1, el: 'choque' },
      { k: 'fuzil', n: 'Fuzil', v: 'pente', cap: 20, g: 4, gr: 1 }, { k: 'besta', n: 'Besta', v: 'flecha', cap: 1, g: 0, gr: 1, volta: 1 }, { k: 'faca_h', n: 'Faca de caça', v: 'corpo', cap: 1, g: 0, el: 'corte' }],
    futuro: [{ k: 'pulso', n: 'Pistola de pulso', v: 'celula', cap: 10, g: 2 }, { k: 'corte', n: 'Cortador de solda', v: 'celula', cap: 6, g: 2, el: 'corte' }, { k: 'rebite', n: 'Pistola de rebites', v: 'pente', cap: 12, g: 3 }, { k: 'magn', n: 'Espingarda magnética', v: 'celula', cap: 4, g: 3, gr: 1, dano: 2 },
      { k: 'arpao', n: 'Lança-arpão', v: 'flecha', cap: 1, g: 1, gr: 1, prende: 1 }, { k: 'espuma', n: 'Canhão de espuma', v: 'tanque', cap: 4, g: 1, gr: 1, el: 'frio', fecha: 3 }, { k: 'lamina', n: 'Lâmina de corte', v: 'corpo', cap: 1, g: 0, el: 'corte' }] });
  const POLVORA = ['tambor', 'pente', 'cartuchos', 'celula'];
  /* O que ocupa espaço (lote 448). Cada unidade ocupa um; a munição de um mesmo tipo, um só. */
  const INV = Object.freeze([{ t: 'curativo', n: 'Curativo', d: 'Tira 1 ferimento.', usa: 1 }, { t: 'kit', n: 'Kit médico', d: 'Tira 2 ferimentos.', usa: 1 }, { t: 'pilhas', n: 'Pilhas', d: 'Enchem a lanterna.', usa: 1 }, { t: 'isca', n: 'Isca sonora', d: 'Apita em outro cômodo e chama a criatura para lá.', usa: 1 },
    { t: 'coquetel', n: 'Garrafa incendiária', d: 'Fogo. Jogue numa criatura perto.', contra: 1 }, { t: 'sal', n: 'Sal', d: 'Algumas coisas não suportam.', contra: 1 },
    { t: 'pano', n: 'Pano limpo', d: 'Junta com álcool.' }, { t: 'alcool', n: 'Álcool', d: 'Junta com pano ou pólvora. Abastece o lança-chamas.' }, { t: 'polvora', n: 'Pólvora', d: 'Duas viram munição. Com álcool, uma garrafa incendiária.' }, { t: 'sucata', n: 'Sucata', d: 'Junta com pilhas.' }]);
  const ESPACOS = 6, ESPACOS_MOCHILA = 2;
  const RECEITAS = Object.freeze([{ k: 'kit', n: 'Kit médico', de: ['curativo', 'curativo'], da: 'kit' }, { k: 'curativo', n: 'Curativo', de: ['pano', 'alcool'], da: 'curativo' }, { k: 'mun', n: 'Dois tiros', de: ['polvora', 'polvora'], da: 'mun', q: 2 }, { k: 'isca', n: 'Isca sonora', de: ['sucata', 'pilhas'], da: 'isca' }, { k: 'coquetel', n: 'Garrafa incendiária', de: ['alcool', 'polvora'], da: 'coquetel' }]);
  const armaPor = k => ARMAS.fita.concat(ARMAS.hoje, ARMAS.futuro).find(a => a.k === k) || null;
  const PILHA_MAX = 10;
  function normArma(a) { const cap = lim(a.cap || 1, 1, 30); return { id: txt(a.id, 24) || novoId('w'), k: txt(a.k, 20), n: txt(a.n, 60) || 'Arma', v: ['tambor', 'pente', 'cartuchos', 'celula', 'flecha', 'tanque', 'corpo'].includes(a.v) ? a.v : 'pente', cap, mun: lim(a.mun || 0, 0, cap), res: lim(a.res || 0, 0, 199), g: lim(a.g == null ? 3 : a.g, 0, 4) }; }
  const mexeArma = (f, id, fn) => { const g = normFicha(f), a = g.armas.find(x => x.id === id); return { f: g, a, r: a ? fn(a, g) : 0 }; };
  // um tiro gasta uma bala; sem bala, só o clique. Recarregar passa da reserva para a arma o que couber
  const atirar = (f, id) => { const o = mexeArma(f, id, a => (a.mun > 0 ? (a.mun--, 1) : 0)); return { f: o.f, arma: o.a, saiu: !!o.r }; };
  const recarregar = (f, id) => { const o = mexeArma(f, id, (a, g) => { const cb = (armaPor(a.k) || {}).comb; if (cb) { const n = Math.min(a.cap - a.mun, g.inv[cb]); a.mun += n; g.inv[cb] -= n; return n; } const n = Math.min(a.cap - a.mun, a.res); a.mun += n; a.res -= n; return n; }); return { f: o.f, arma: o.a, n: o.r }; };
  /* O que se acha e se carrega (lote 447). it: { id, t, k?, n?, txt? }; t: mun (k = de que arma, n tiros), arma, pilhas,
     curativo, kit, objeto (txt), pista (txt) ou susto (txt: não é coisa, é a tela de quem abriu). */
  const ITENS = Object.freeze([{ t: 'mun', n: 'Munição' }, ...INV.map(x => ({ t: x.t, n: x.n })), { t: 'mochila', n: 'Mochila (mais 2 espaços)' }, { t: 'objeto', n: 'Um objeto' }, { t: 'pista', n: 'Uma pista' }, { t: 'chave', n: 'Uma chave' }, { t: 'arma', n: 'Uma arma' }, { t: 'susto', n: 'Um susto' }]);
  const nomeItem = it => (it.t === 'mun' ? (armaPor(it.k) ? it.n + (it.n === 1 ? ' tiro' : ' tiros') + ' de ' + armaPor(it.k).n : it.n + ' tiros') : it.t === 'arma' ? (armaPor(it.k) || { n: 'Arma' }).n + ((armaPor(it.k) || {}).v === 'corpo' ? '' : ' com ' + (it.n || 0)) : it.t === 'mochila' ? 'Mochila' : it.t === 'objeto' || it.t === 'pista' || it.t === 'chave' ? it.txt || 'Alguma coisa' : (ITENS.find(x => x.t === it.t) || { n: 'Nada' }).n);
  const guardaMun = (g, k, n) => { const a = g.armas.find(x => x.k === k); if (a) a.res = lim(a.res + n, 0, 199); else g.muni[k] = (g.muni[k] || 0) + n; };
  function ganharArma(f, k, mun) { const g = normFicha(f), A = armaPor(k); if (!A || g.armas.length >= 5) return g; const ja = g.armas.some(a => a.k === k); g.armas.push(normArma(Object.assign({}, A, { id: novoId('w'), mun, res: ja ? 0 : g.muni[k] || 0 }))); if (!ja) delete g.muni[k]; return g; }
  function pegarItem(f, it) {
    let g = normFicha(f); if (it.t === 'mun') { if (armaPor(it.k)) guardaMun(g, it.k, lim(it.n || 1, 1, 99)); } else if (it.t === 'arma') g = ganharArma(g, it.k, it.n || 0); else if (g.inv[it.t] != null) g.inv[it.t] = lim(g.inv[it.t] + 1, 0, 9); else if (it.t === 'objeto') g.coisas.push({ id: novoId('g'), txt: txt(it.txt, 120) || 'Um objeto' }); else if (it.t === 'mochila') g.mochila = 1; else if (it.t === 'chave' && !g.chaves.some(x => x.ck === it.ck)) g.chaves.push({ ck: it.ck, n: it.txt, c: it.c });
    return g;
  }
  const espacos = f => ESPACOS + (f.mochila ? ESPACOS_MOCHILA : 0);
  const pilhasDeMun = f => new Set(f.armas.filter(a => a.res > 0).map(a => a.k).concat(Object.keys(f.muni)));
  const tamanho = k => ((armaPor(k) || {}).gr ? 2 : 1);              // (lote 449) a arma grande ocupa dois
  const ocupa = f => f.armas.reduce((s, a) => s + tamanho(a.k), 0) + INV.reduce((s, x) => s + f.inv[x.t], 0) + pilhasDeMun(f).size + f.coisas.length;
  function cabe(f, it) { const g = normFicha(f); if (it.t === 'mochila') return !g.mochila; if (['pista', 'susto', 'chave'].includes(it.t)) return true; if (it.t === 'mun' && pilhasDeMun(g).has(it.k)) return true; return ocupa(g) + (it.t === 'arma' ? tamanho(it.k) : 1) <= espacos(g); }
  // tirar da ficha uma coisa: 'curativo', 'mun:rev38', 'arma:<id>', 'coisa:<id>' ou 'chave:<ck>'. Devolve o item, para o chão ou para um colega
  function tirarItem(f, o) {
    const g = normFicha(f), i = o.indexOf(':'), t = i < 0 ? o : o.slice(0, i), k = i < 0 ? '' : o.slice(i + 1); let it = null;
    if (t === 'mun') { const w = g.armas.find(x => x.k === k && x.res > 0), n = w ? w.res : g.muni[k] || 0; if (n) { if (w) w.res = 0; else delete g.muni[k]; it = { t: 'mun', k, n }; } }
    else if (t === 'arma') { const w = g.armas.find(x => x.id === k); if (w) { g.armas = g.armas.filter(x => x !== w); if (w.res) guardaMun(g, w.k, w.res); it = { t: 'arma', k: w.k, n: w.mun }; } }
    else if (t === 'coisa') { const c = g.coisas.find(x => x.id === k); if (c) { g.coisas = g.coisas.filter(x => x !== c); it = { t: 'objeto', txt: c.txt }; } }
    else if (t === 'chave') { const c = g.chaves.find(x => x.ck === k); if (c) { g.chaves = g.chaves.filter(x => x !== c); it = { t: 'chave', ck: c.ck, txt: c.n, c: c.c }; } }
    else if (g.inv[t]) { g.inv[t]--; it = { t }; }
    return { f: g, it };
  }
  // o que dá para juntar agora com o que a pessoa tem
  const temPara = (f, r) => INV.every(x => f.inv[x.t] >= r.de.filter(t => t === x.t).length) && (r.da !== 'mun' || f.armas.some(a => POLVORA.includes(a.v)));
  const receitasDe = (f, t) => { const g = normFicha(f); return RECEITAS.filter(r => (!t || r.de.includes(t)) && temPara(g, r)); };
  function juntarItens(f, k, arma) { const g = normFicha(f), r = RECEITAS.find(x => x.k === k); if (!r || !temPara(g, r)) return { f: g, ok: false }; for (const t of r.de) g.inv[t]--; if (r.da === 'mun') guardaMun(g, g.armas.some(a => a.k === arma && POLVORA.includes(a.v)) ? arma : g.armas.find(a => POLVORA.includes(a.v)).k, r.q); else g.inv[r.da]++; return { f: g, ok: true, n: r.n }; }
  // usar: o curativo tira 1 ferimento; o kit, 2; as pilhas enchem a lanterna. devolve ok = false se não faz sentido usar
  function usarItem(f, t, em) { const g = normFicha(f), a = em ? normFicha(em) : g; if (!g.inv[t]) return { f: g, em: a, ok: false }; if (t === 'pilhas') { if (a.pilha >= PILHA_MAX) return { f: g, em: a, ok: false }; a.pilha = PILHA_MAX; } else { if (!a.fer) return { f: g, em: a, ok: false }; a.fer = Math.max(0, a.fer - (t === 'kit' ? 2 : 1)); } g.inv[t]--; return { f: g, em: a, ok: true }; }
  // passar para um colega: um item, ou a munição guardada de uma arma ('mun:rev38')
  function passarItem(de, para, o, n) {
    const a = normFicha(de), b = normFicha(para); { const x = tirarItem(a, o); if (x.it && !cabe(b, x.it)) return { de: a, para: b, n: 0, cheio: true }; if (!o.startsWith('mun:')) return x.it ? { de: x.f, para: pegarItem(b, x.it), n: 1 } : { de: a, para: b, n: 0 }; }
    if (o.startsWith('mun:')) { const k = o.slice(4), w = a.armas.find(x => x.k === k), tem = w ? w.res : a.muni[k] || 0, q = Math.min(tem, n || tem); if (!q) return { de: a, para: b, n: 0 }; if (w) w.res -= q; else { a.muni[k] -= q; if (!a.muni[k]) delete a.muni[k]; } guardaMun(b, k, q); return { de: a, para: b, n: q }; }
  }
  // quanto a lanterna gasta para explorar um cômodo: 1 no pequeno, 2 no médio, 3 no grande. Um móvel gasta 1
  const custoLuz = q => { const a = q.w * q.h; return a < 12 ? 1 : a < 26 ? 2 : 3; };
  // a vida: do ferimento ao estado, e o coração (o medo também o acelera)
  const vida = (fer, max) => { const q = fer / max; return { k: q >= 1 ? 'caido' : q > 0.5 ? 'perigo' : q > 0 ? 'cuidado' : 'bem', n: q >= 1 ? 'Sem pulso' : q > 0.5 ? 'Perigo' : q > 0 ? 'Cuidado' : 'Bem' }; };
  const bpm = (fer, max, medo) => (fer >= max ? 0 : Math.round(68 + medo * 14 + (fer / max) * 38));
  /* O Medo que sobe sozinho (lote 446): +1 ao ver a criatura pela primeira vez na cena, +1 a cada ferimento e +1 quando um
     colega entra em crise. O susto do colega não derruba ninguém: por ele, o Medo para em 4. gente: [{ id, f, naCena, viu, ferV, crV }]. */
  function medoAuto(gente, cena, vista) {
    const crise = gente.filter(j => j.f.crise).map(j => j.id), out = [];
    for (const j of gente) {
      const por = [], viu = j.viu || '', ferV = j.ferV || 0, crV = Array.isArray(j.crV) ? j.crV : [], n = { viu, ferV: j.f.fer, crV: crise }; let f = j.f;
      if (vista && j.naCena && viu !== cena) { n.viu = cena; if (!f.crise) { f = mudarMedo(f, 1); por.push('viu a criatura'); } }
      if (j.f.fer > ferV && !f.crise) { f = mudarMedo(f, j.f.fer - ferV); por.push('se feriu'); }
      if (j.naCena && crise.some(c => c !== j.id && !crV.includes(c)) && !f.crise && f.medo < MEDO_MAX - 1) { f = mudarMedo(f, 1); por.push('viu um colega perder o controle'); }
      if (por.length || n.viu !== viu || n.ferV !== ferV || n.crV.join() !== crV.join()) out.push(Object.assign({ id: j.id, f, por }, n));
    }
    return out;
  }
  /* O segredo de um jogador (o impostor, ou só um objetivo escondido). Tudo passa pelo mestre: o jogador pede, ele deixa ou não. */
  const PODERES = Object.freeze([
    { k: 'barulho', n: 'Fazer barulho perto de alguém', d: 'Algo cai onde a outra pessoa está. Ninguém sabe que foi você.', alvo: 1 },
    { k: 'luz', n: 'Apagar as luzes', d: 'A cena inteira fica no escuro.' },
    { k: 'sussurro', n: 'Sussurrar no ouvido de alguém', d: 'A frase aparece só na tela da pessoa, sem o seu nome.', alvo: 1, txt: 1 },
    { k: 'chamar', n: 'Chamar a criatura', d: 'Ela anda um cômodo na direção de quem você escolher.', alvo: 1 },
    { k: 'trancar', n: 'Trancar a porta mais perto', d: 'A porta tranca sozinha.' },
    { k: 'ileso', n: 'Ela não ataca você', d: 'Vale o tempo todo. Disfarce.', sempre: 1 }]);
  const OBJETIVOS = Object.freeze(['Não deixe ninguém sair com a prova.', 'Garanta que alguém fique para trás.', 'Leve o grupo até ela.', 'Faça com que confiem em você acima dos outros.', 'Destrua uma pista antes que alguém a leia.', 'Descubra o segredo de um colega e use.', 'Impeça que a energia volte.', 'Convença o grupo a se separar.', 'Proteja a criatura até o fim do caso.', 'Pegue de volta o que é seu, sem que notem.', 'Ninguém pode lembrar do seu nome verdadeiro.', 'Saia vivo, mesmo que sozinho.']);
  function normFicha(f) {
    f = f && typeof f === 'object' ? f : {};
    const at = {}, pe = {}, tr = {};
    for (const a of ATRIBUTOS) at[a.k] = lim((f.at || {})[a.k] == null ? 2 : f.at[a.k], 1, 4);
    for (const p of PERICIAS) pe[p.k] = lim((f.pe || {})[p.k] || 0, 0, 3);
    for (const t of TRAUMAS) { const g = lim((f.tr || {})[t.k] || 0, 0, 3); if (g) tr[t.k] = g; }
    return { nome: txt(f.nome, 60), oque: txt(f.oque, 120), gancho: txt(f.gancho, 300), perdido: txt(f.perdido, 60), img: /^(https?:\/\/|img\/)/.test(f.img || '') ? txt(f.img, 600) : '', cor: /^#[0-9a-f]{6}$/i.test(f.cor || '') ? f.cor : '#8d3227',
      at, pe, tr, medo: lim(f.medo || 0, 0, MEDO_MAX), fer: lim(f.fer || 0, 0, 7), crise: lim(f.crise || 0, 0, CRISE_TURNOS), marca: lim(f.marca || 0, 0, MARCA_MAX), dom: txt(f.dom, 300), itens: txt(f.itens, 1500), seq: txt(f.seq, 600), notas: txt(f.notas, 3000),
      armas: Array.isArray(f.armas) ? f.armas.filter(x => x && typeof x === 'object').slice(0, 5).map(normArma) : [],
      pilha: lim(f.pilha == null ? PILHA_MAX : f.pilha, 0, PILHA_MAX), inv: Object.fromEntries(INV.map(x => [x.t, lim((f.inv || {})[x.t] || 0, 0, 9)])), mochila: f.mochila ? 1 : 0,
      coisas: (Array.isArray(f.coisas) ? f.coisas : []).filter(x => x && x.txt).slice(0, 12).map(x => ({ id: txt(x.id, 24) || novoId('g'), txt: txt(x.txt, 120) })), chaves: (Array.isArray(f.chaves) ? f.chaves : []).filter(x => x && x.ck).slice(0, 12).map(x => ({ ck: txt(x.ck, 24), n: txt(x.n, 60) || 'Chave', c: /^#[0-9a-f]{6}$/i.test(x.c || '') ? x.c : '#b08a3c' })),
      muni: Object.fromEntries(Object.entries(f.muni && typeof f.muni === 'object' ? f.muni : {}).filter(([k, n]) => armaPor(k) && n > 0).map(([k, n]) => [k, lim(n, 0, 199)])),
      uso: Array.isArray(f.uso) ? f.uso.filter(k => PERICIAS.some(p => p.k === k)).slice(0, 20) : [] };
  }
  // pontos da criação: 10 nos atributos (de 1 a 4) e 14 nas perícias (até 3)
  const CRIACAO = Object.freeze({ at: 10, pe: 14 });
  const gastos = f => ({ at: ATRIBUTOS.reduce((s, a) => s + f.at[a.k], 0), pe: PERICIAS.reduce((s, p) => s + f.pe[p.k], 0) });
  /* Uma rolagem: os dados do atributo e da perícia e, junto, os de Medo. 5 ou 6 é sucesso; um 1 no Medo descontrola. */
  function rolar(f, per, rnd, opt) {
    rnd = rnd || Math.random; opt = opt || {};
    const p = PERICIAS.find(x => x.k === per), a = p ? p.a : per, d6 = () => 1 + Math.floor(rnd() * 6);
    const n = Math.max(1, (f.at[a] || 1) + (p ? f.pe[p.k] || 0 : 0) + (opt.mod || 0));
    const d = Array.from({ length: n }, d6), m = Array.from({ length: f.medo }, d6), um = m.includes(1);
    // (lote 458) cada 1 no Medo apaga um sucesso
    const bruto = d.concat(m).filter(x => x >= 5).length, apaga = Math.min(bruto, m.filter(x => x === 1).length), suc = bruto - apaga;
    const alvo = Math.max(1, opt.alvo || 1);
    return { alvo, ok: suc >= alvo, per, nome: p ? p.n : (ATRIBUTOS.find(x => x.k === a) || {}).n, d, m, suc, apaga, um, reacao: um ? REACOES[Math.floor(rnd() * REACOES.length)] : '' };
  }
  const fraseApaga = r => (r && r.apaga ? ' O 1 no Medo apagou ' + r.apaga + (r.apaga === 1 ? ' sucesso.' : ' sucessos.') : '');
  const passou = (r, alvo) => r.suc >= Math.max(1, alvo || 1);
  /* O Medo sobe e desce; não desce abaixo da Tensão da cena. No 5, crise. */
  function mudarMedo(f, n, tensao) {
    const g = normFicha(f), antes = g.medo; g.medo = lim(g.medo + n, n < 0 ? Math.min(antes, lim(tensao || 0, 0, 3)) : 0, MEDO_MAX);
    if (g.medo >= MEDO_MAX && !g.crise) g.crise = CRISE_TURNOS;
    return g;
  }
  // (lote 457) o trauma aparece sozinho conforme o grau: o 1 com Medo 3, o 2 com Medo 2, o 3 com qualquer Medo
  const MEDO_DO_GRAU = Object.freeze([9, 3, 2, 0]), traumasQueVem = f => Object.keys(f.tr || {}).filter(k => f.medo >= MEDO_DO_GRAU[f.tr[k]]);
  const chanceTrauma = f => (traumasQueVem(f).length ? 0.16 * Math.max(1, f.medo / 3) : 0);
  /* Um turno de crise sem ajuda. No fim, o Medo cai para 3 e fica um trauma: novo, ou um que já existe sobe de grau. */
  function turnoDeCrise(f, rnd) {
    rnd = rnd || Math.random; const g = normFicha(f); if (!g.crise) return { f: g, fim: false, reacao: '' };
    const reacao = REACOES_CRISE[Math.floor(rnd() * REACOES_CRISE.length)]; g.crise--;
    if (g.crise > 0) return { f: g, fim: false, reacao };
    g.medo = 3; const sobe = TRAUMAS.filter(t => (g.tr[t.k] || 0) < 3), t = sobe[Math.floor(rnd() * sobe.length)];
    if (t) g.tr[t.k] = (g.tr[t.k] || 0) + 1;
    return { f: g, fim: true, reacao, trauma: t ? t.k : null };
  }
  /* (lote 453) O mestre encerra a crise na hora: sem trauma, e com o Medo em 3 no máximo (quem já desceu, fica onde está). */
  function tirarCrise(f) { const g = normFicha(f); g.crise = 0; g.medo = Math.min(g.medo, 3); return g; }
  /* Acalmar: quem ajuda rola com o próprio Medo e ganha +1 (se conseguiu, para em 4: só quem falha pode entrar em crise também). Passou: o outro sai da crise com Medo 3, sem trauma.
     Falhou: a crise continua e faz barulho 2. Calar à força (Força bruta): o barulho para, mas o outro leva 1 ferimento. */
  function acalmar(quem, outro, modo, rnd) {
    const a = normFicha(quem), b = normFicha(outro), r = rolar(a, modo === 'calar' ? 'forca_bruta' : modo === 'ler_pessoas' ? 'ler_pessoas' : 'sangue_frio', rnd), ok = passou(r, 1);
    if (modo === 'calar') { if (ok) b.fer = lim(b.fer + 1, 0, 7); return { quem: a, outro: b, r, ok, barulho: ok ? 0 : 2 }; }
    if (ok) { b.crise = 0; b.medo = 3; }
    return { quem: ok && a.medo >= MEDO_MAX - 1 ? a : mudarMedo(a, 1), outro: b, r, ok, barulho: ok ? 0 : 2 };
  }
  // fim do caso: uma perícia usada em perigo pode subir (rola o que falta: 1d6 acima do nível dela) e o trauma pode baixar um grau, nunca a zero
  function fimDoCaso(f, rnd) {
    rnd = rnd || Math.random; const g = normFicha(f), subiu = [], baixou = [];
    for (const k of g.uso) if (g.pe[k] < 3 && 1 + Math.floor(rnd() * 6) > g.pe[k] + 2) { g.pe[k]++; subiu.push(k); }
    for (const k in g.tr) if (g.tr[k] > 1 && rnd() < 0.5) { g.tr[k]--; baixou.push(k); }
    g.uso = []; g.medo = 0; g.crise = 0; return { f: g, subiu, baixou };
  }

  /* ---------------- o barulho ---------------- */
  const GRAUS = Object.freeze(['andar devagar, sussurrar', 'gaveta, porta leve', 'correr, torneira, vidro', 'arrastar móvel, tiro, grito']);
  // (lote 446) três erros grandes (grau 3) e ela vem: 3 desconfia, 6 procura, 9 vem. Depois que aparece, volta para 3
  const ESCUTA_MAX = 9, ESCUTA_VOLTA = 3;
  const nivel = v => (v >= 9 ? 'vem' : v >= 6 ? 'procura' : v >= 3 ? 'desconfia' : 'longe');
  const NIVEL_TXT = Object.freeze({ longe: 'Está longe.', desconfia: 'Desconfiou.', procura: 'Está procurando.', vem: 'Está vindo.' });
  // a distância em cômodos, pelas portas (as trancadas contam 1 a mais)
  function distancia(cena, a, b) {
    if (a === b) return 0; if (!a || !b) return 2;
    const D = { [a]: 0 }, f = [a];
    while (f.length) { f.sort((x, y) => D[x] - D[y]); const q = f.shift(); if (q === b) return D[q];
      for (const p of cena.portas) { const o = p.a === q ? p.b : p.b === q ? p.a : null; if (!o) continue; const n = D[q] + 1 + (p.tr ? 1 : 0); if (D[o] == null || n < D[o]) { D[o] = n; if (!f.includes(o)) f.push(o); } } }
    return 9;
  }
  const comodoEm = (cena, x, y) => (cena.comodos.find(q => x >= q.x * 64 && x < (q.x + q.w) * 64 && y >= q.y * 64 && y < (q.y + q.h) * 64) || {}).id || null;
  /* Um barulho de grau g num ponto: chega à criatura com 1 a menos por cômodo além do vizinho. Devolve a cena e o aviso. */
  function barulho(cena, g, x, y, oque, quem) {
    const c = Object.assign({}, cena), q = comodoEm(c, x, y), ou = ouvinte(c, x, y), onde = ou ? comodoEm(c, ou.x, ou.y) : null;
    const d = ou ? distancia(c, q, onde) : 9, ef = ou ? Math.max(0, lim(g, 0, 4) - Math.max(0, d - 1)) : 0;
    c.escuta = lim((c.escuta || 0) + ef, 0, ESCUTA_MAX);
    const av = { id: novoId('a'), cr: ou ? ou.id : '', g: lim(g, 0, 4), ef, x, y, oque: txt(oque, 80), quem: txt(quem, 60), q, niv: nivel(c.escuta) };
    c.log = [{ t: Date.now(), s: (av.quem ? av.quem + ': ' : '') + av.oque + '. +' + ef }].concat(c.log || []).slice(0, 30);
    if (ou && c.escuta >= 3 && ef > 0) c.aviso = av;
    return { cena: c, aviso: av };
  }
  const silencio = cena => Object.assign({}, cena, { escuta: Math.max(0, (cena.escuta || 0) - 1) });
  /* ---------------- as criaturas (lote 450) ----------------
     A principal é cena.cr (a que ouve o medidor); as menores, cena.ms: [{ id, k, n, img, h, x, y, vis, tam, vida, dano, st, fraco,
     apos, preco }]. Nas funções daqui a principal tem o id 'cr'. A que pode morrer (as menores, sempre; a principal, se mortal) cai
     com `vida` acertos, fica caída uns turnos e levanta. Só morre caída, e do jeito certo: o ponto fraco; nas menores, também o corte. */
  const FRACOS = Object.freeze([{ k: 'fogo', n: 'Fogo', d: 'Lança-chamas ou garrafa incendiária.', p: 'As paredes estão queimadas só até a altura do joelho. Alguém escreveu com carvão: "elas não voltaram".' }, { k: 'luz', n: 'Luz forte', d: 'A lanterna de perto, e gasta 3 de pilha.', p: 'Todas as lâmpadas foram trocadas por mais fortes. Um bilhete: "nunca deixe apagar enquanto ela estiver no chão".' },
    { k: 'corte', n: 'Corte', d: 'Machado, faca ou lâmina.', p: 'Um desenho a lápis de um corpo, com um traço no pescoço. Embaixo: "separar, senão levanta".' }, { k: 'choque', n: 'Eletricidade', d: 'Arma de choque, ou o que houver na cena.', p: 'Um fio descascado sai da parede até uma mancha no chão. "Funcionou. Custou a luz do prédio."' },
    { k: 'frio', n: 'Frio', d: 'Canhão de espuma, ou o que houver na cena.', p: 'O registro do extintor: esvaziado onze vezes, no mesmo lugar, na mesma semana.' }, { k: 'sal', n: 'Sal', d: 'Um punhado de sal.', p: 'Uma linha branca atravessa a porta. Deste lado, marcas de unha. Do outro, nada.' },
    { k: 'nome', n: 'Ouvir o próprio nome', d: 'Alguém tem que dizer em voz alta. O mestre decide se foi.', p: 'Uma etiqueta de identificação com o nome riscado e, por cima: "NÃO DIGA PERTO DELA. ou diga."' }, { k: 'espelho', n: 'Ver o próprio reflexo', d: 'Com um espelho. O mestre decide se foi.', p: 'Todos os espelhos deste andar foram virados para fora, para o corredor.' }]);
  const APOS = Object.freeze([{ k: 'some', n: 'Some' }, { k: 'fica', n: 'O corpo fica' }, { k: 'levanta', n: 'Levanta de novo, se não queimarem ou trancarem' }]);
  const PRECOS = Object.freeze([{ k: 'nada', n: 'Nada' }, { k: 'barulho', n: 'Grita: barulho 3, chama a grande' }, { k: 'medo', n: 'Quem matou ganha 1 de Medo' }, { k: 'luz', n: 'As luzes se apagam' }, { k: 'racha', n: 'Parte-se em duas menores' }]);
  const BICHOS = Object.freeze([{ k: 'rastejante', n: 'Rastejante', h: 50, vida: 2, fraco: 'fogo', apos: 'levanta', preco: 'nada', d: 'Só a metade de cima. Vem pelo chão.' }, { k: 'paciente', n: 'Paciente', h: 82, vida: 3, fraco: 'nome', apos: 'levanta', preco: 'medo', d: 'Enfaixado, de camisola. Fica parado até alguém passar.' }, { k: 'cao', n: 'Cão sem pele', h: 58, vida: 2, fraco: 'fogo', apos: 'fica', preco: 'barulho', d: 'Rápido. Caça pelo cheiro.' },
    { k: 'cabeca', n: 'Cabeça', h: 48, vida: 2, fraco: 'luz', apos: 'some', preco: 'nada', d: 'Anda nos próprios dedos. Sobe pelas paredes.' }, { k: 'manequim', n: 'Manequim', h: 80, vida: 3, fraco: 'espelho', apos: 'fica', preco: 'luz', d: 'Só se mexe quando ninguém olha.' }, { k: 'pedaco', n: 'Pedaço', h: 46, vida: 3, fraco: 'sal', apos: 'some', preco: 'racha', d: 'Caiu de uma coisa maior e ainda quer voltar.' },
    { k: 'enxame', n: 'Enxame', h: 66, vida: 2, fraco: 'fogo', apos: 'some', preco: 'nada', d: 'Milhares de bichos no formato de um rosto.' }, { k: 'vulto', n: 'Vulto', h: 88, vida: 3, fraco: 'luz', apos: 'some', preco: 'medo', d: 'Mais escuro que o escuro. Só os olhos aparecem.' }]);
  const MS_MAX = 12, TURNOS_CAIDA = 2, TURNOS_VOLTA = 3;
  const bichos = cena => (cena.cr ? [Object.assign({ st: 'viva', dano: 0 }, cena.cr, { id: 'cr', grande: 1 })] : []).concat(cena.ms || []);
  const bicho = (cena, id) => bichos(cena).find(b => b.id === (id || 'cr')) || null;
  const poeBicho = (cena, id, x) => (id === 'cr' || !id ? Object.assign({}, cena, { cr: x ? Object.assign({}, cena.cr, x) : null }) : Object.assign({}, cena, { ms: (cena.ms || []).map(b => (b.id === id ? (x ? Object.assign({}, b, x) : null) : b)).filter(Boolean) }));
  /* (lote 457) os tokens do mestre moram junto das menores: p = pessoa; fig = só cenário (não se fere, não ouve, não assusta). */
  const morre = b => !b.fig && (!b.grande || !!b.mortal), hostil = b => !b.p && !b.fig;
  const GENTE = Object.freeze([['p_homem', 'Homem'], ['p_mulher', 'Mulher'], ['p_idosa', 'Senhora'], ['p_zelador', 'Zelador'], ['p_enfermeira', 'Enfermeira'], ['p_medico', 'Médico'], ['p_policial', 'Policial'], ['p_padre', 'Padre'], ['p_tripulante', 'Tripulante']].map(([k, n]) => Object.freeze({ k, n })));
  // o modelo que o mestre guarda (terror:tokens). Pessoa: a vida é de ferimentos. Criatura: as mesmas regras das menores
  function normToken(x) {
    x = x || {}; const p = x.p ? 1 : 0, tem = (l, k, z) => (l.some(i => i.k === k) ? k : z);
    return { id: txt(x.id, 40) || novoId('t'), n: txt(x.n, 40).trim() || (p ? 'Pessoa' : 'Criatura'), img: txt(x.img, 500) || (p ? 'img/p_homem.png' : 'img/paciente.png'), p, fig: x.fig ? 1 : 0, nv: x.nv ? 1 : 0, vida: lim(x.vida || 3, p ? 1 : 2, 6), tam: [0.7, 1, 1.4].includes(x.tam) ? x.tam : 1, h: lim(x.h || 82, 30, 140), fraco: tem(FRACOS, x.fraco, 'fogo'), apos: p ? 'fica' : tem(APOS, x.apos, 'fica'), preco: p ? 'nada' : tem(PRECOS, x.preco, 'nada') };
  }
  function porToken(cena, modelo, qid, n) {
    const t = normToken(modelo), q = cena.comodos.find(z => z.id === qid) || cena.comodos[0], ms = (cena.ms || []).slice(), k = 't:' + t.id, ja = ms.filter(b => b.k === k).length; let i = 0;
    for (; i < n && ms.length < MS_MAX; i++) { const b = Object.assign({}, t, { id: novoId('b'), k, n: t.n + (ja + i ? ' ' + (ja + i + 1) : ''), x: Math.round((q.x + 0.7 + (q.w - 1.4) * ((i + 0.5) / n)) * 64), y: Math.round((q.y + q.h * 0.62) * 64), vis: 0, dano: 0, st: 'viva' }); for (let z = 0; z < 12 && ms.some(o => Math.abs(o.x - b.x) < 40 && Math.abs(o.y - b.y) < 40); z++) { b.x += 48; if (b.x > (q.x + q.w - 0.5) * 64) { b.x = Math.round((q.x + 0.7) * 64); b.y = Math.min(b.y + 44, Math.round((q.y + q.h - 0.3) * 64)); } } ms.push(b); }
    return Object.assign({}, cena, { ms });
  }
  function novoBicho(cena, k, x, y, extra) { const B = BICHOS.find(z => z.k === k) || BICHOS[0], n = (cena.ms || []).filter(m => m.k === B.k).length + 1; return Object.assign({ id: novoId('b'), k: B.k, n: B.n + ' ' + n, img: 'img/' + B.k + '.png', h: B.h, x: Math.round(x), y: Math.round(y), vis: 0, tam: 1, vida: B.vida, dano: 0, st: 'viva', fraco: B.fraco, apos: B.apos, preco: B.preco }, extra || {}); }
  // põe n de um tipo num cômodo, espalhadas
  function porBichos(cena, k, qid, n, rnd) { const R = rnd || Math.random, q = cena.comodos.find(z => z.id === qid) || cena.comodos[0]; let c = Object.assign({}, cena, { ms: (cena.ms || []).slice() }); for (let i = 0; i < n && c.ms.length < MS_MAX; i++) c.ms = c.ms.concat([novoBicho(c, k, (q.x + 0.7 + (q.w - 1.4) * ((i + 0.5) / n)) * 64 + (R() - 0.5) * 20, (q.y + 1.3 + R() * Math.max(0.1, q.h - 1.8)) * 64)]); return c; }
  /* Um acerto. g: { dano, el }. ev: nada (não morre assim), feriu, reagiu (é o ponto fraco, e deu para ver), caiu, matou, resiste (caída,
     mas não é assim que se mata), queimou (o corpo). Ninguém morre com um acerto só. */
  function golpe(cena, id, g) {
    const b = bicho(cena, id); if (!b) return { cena, ev: 'nada' }; const el = (g && g.el) || '', certo = !!el && el === b.fraco; if (!morre(b)) return { cena, ev: 'nada', b };
    if (b.p && ['sal', 'luz', 'espelho', 'nome'].includes(el)) return { cena, ev: 'nada', b };
    if (b.p && b.st !== 'morta') { const d = Math.min(b.vida, (b.dano || 0) + Math.max(1, (g && g.dano) || 1)); return { cena: poeBicho(cena, b.id, d >= b.vida ? { dano: d, st: 'morta' } : { dano: d }), ev: d >= b.vida ? 'matou' : 'feriu', b }; }
    if (b.st === 'morta') return el === 'fogo' ? { cena: poeBicho(cena, b.id, null), ev: 'queimou', b } : { cena, ev: 'resiste', b };
    if (b.st === 'caida') { if (!certo && !(el === 'corte' && !b.grande)) return { cena, ev: 'resiste', b }; return { cena: b.apos === 'some' ? poeBicho(cena, b.id, null) : poeBicho(cena, b.id, { st: 'morta', caiu: 0, preso: 0, volta: b.apos === 'levanta' ? TURNOS_VOLTA : 0 }), ev: 'matou', b }; }
    const dano = (b.dano || 0) + Math.max(1, (g && g.dano) || 1) + (certo ? 1 : 0); if (dano >= (b.vida || 2)) return { cena: poeBicho(cena, b.id, { st: 'caida', dano, caiu: b.grande ? 1 : TURNOS_CAIDA }), ev: 'caiu', b, certo };
    return { cena: poeBicho(cena, b.id, { dano }), ev: certo ? 'reagiu' : 'feriu', b, certo };
  }
  // um turno para elas, para as portas com espuma e para a luz que dura pouco. avisos: o que o mestre precisa saber
  function turnoDosBichos(cena) {
    let c = cena; const avisos = [];
    for (const b of bichos(cena)) { const x = {}; if (b.preso) x.preso = b.preso - 1; if (b.st === 'caida') { x.caiu = (b.caiu || 1) - 1; if (x.caiu <= 0) { x.st = 'viva'; x.dano = 0; avisos.push((b.n || 'A criatura') + ' levantou.'); } } if (b.st === 'morta' && b.volta) { x.volta = b.volta - 1; if (!x.volta) x.quer = 1; } if (Object.keys(x).length) c = poeBicho(c, b.id, x); }
    if (c.portas.some(p => p.esp)) c = Object.assign({}, c, { portas: c.portas.map(p => { if (!p.esp) return p; const q = Object.assign({}, p, { esp: p.esp - 1 }); if (!q.esp) { q.tr = p.tr0 || 0; delete q.tr0; delete q.esp; avisos.push('A espuma de uma porta se desfez.'); } return q; }) });
    if (c.luz.some(l => l.tmp)) c = Object.assign({}, c, { luz: c.luz.map(l => (l.tmp ? Object.assign({}, l, { tmp: l.tmp - 1 }) : l)).filter(l => l.tmp !== 0) });
    return { cena: c, avisos };
  }
  // quem ouve: a principal, se está de pé; sem ela, a menor viva mais perto
  function ouvinte(cena, x, y) { const l = bichos(cena).filter(b => hostil(b) && b.st !== 'morta' && b.st !== 'caida'), g = l.find(b => b.grande); if (g) return g; const q = comodoEm(cena, x, y); return l.map(b => ({ b, d: distancia(cena, q, comodoEm(cena, b.x, b.y)) * 1000 + Math.hypot(b.x - x, b.y - y) })).sort((a, z) => a.d - z.d).map(z => z.b)[0] || null; }
  const centroDe = q => ({ x: Math.round((q.x + q.w / 2) * 64), y: Math.round((q.y + q.h / 2) * 64) + 16 });
  /* O tiro que acerta faz a principal recuar para o cômodo vizinho mais longe de quem atirou. Se não há, fica encurralada. */
  function recuar(cena, x, y, id) {
    const b = bicho(cena, id); if (!b) return { cena, foi: false }; const de = comodoEm(cena, b.x, b.y), eu = comodoEm(cena, x, y); let m = null, md = distancia(cena, eu, de); if (md > 1) return { cena, foi: false, longe: true };
    if (!b.preso) for (const p of cena.portas) { if (p.tr) continue; const o = p.a === de ? p.b : p.b === de ? p.a : null; if (o) { const d = distancia(cena, eu, o); if (d > md) { md = d; m = o; } } }
    const q = cena.comodos.find(k => k.id === m); if (!q) return { cena, foi: false }; return { foi: true, q, cena: poeBicho(cena, b.id, Object.assign(centroDe(q), { vis: q.visto ? b.vis : 0 })) };
  }
  // anda um cômodo na direção do ponto (a espuma e o arpão seguram)
  function aproximar(cena, x, y, id) {
    const b = bicho(cena, id); if (!b || b.preso || b.st === 'caida' || b.st === 'morta') return cena; const de = comodoEm(cena, b.x, b.y), para = comodoEm(cena, x, y);
    if (!de || !para || de === para) return poeBicho(cena, b.id, { x, y });
    let m = null, md = 99; for (const p of cena.portas) { if (p.esp) continue; const o = p.a === de ? p.b : p.b === de ? p.a : null; if (o) { const d = distancia(cena, o, para); if (d < md) { md = d; m = o; } } }
    const q = cena.comodos.find(k => k.id === m); if (!q) return cena; const z = centroDe(q), n = (cena.ms || []).filter(k => k.id !== b.id && comodoEm(cena, k.x, k.y) === q.id).length; return poeBicho(cena, b.id, b.grande ? z : { x: Math.max((q.x + 0.5) * 64, Math.min((q.x + q.w - 0.5) * 64, z.x + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 44)), y: z.y });
  }
  const publicaBicho = b => ({ id: b.id, x: b.x, y: b.y, img: b.img || '', tam: b.tam || 1, h: b.h || 0, st: b.st || 'viva', fer: b.dano ? 1 : 0, preso: b.preso ? 1 : 0, vis: 1, p: b.p ? 1 : 0, fig: b.fig ? 1 : 0, n: b.nv ? b.n : '' });

  /* ---------------- a cena: o que cada cômodo tem ----------------
     OBJ: nome, largura e altura (em pixels; 64 = uma casa), o grau do barulho, e = dá para se esconder, p = encosta na parede. */
  const o = (n, w, h, g, x) => Object.assign({ n, w, h, g }, x || {});
  const OBJ = Object.freeze({
    cama: o('Cama', 38, 84, 2, { p: 1, e: 1 }), cama_casal: o('Cama de casal', 74, 84, 2, { p: 1, e: 1 }), maca: o('Maca', 92, 42, 3), cadeira_rodas: o('Cadeira de rodas', 42, 40, 2), soro: o('Suporte de soro', 16, 42, 2),
    armario: o('Armário de remédios', 58, 48, 1, { p: 1 }), guarda_roupa: o('Guarda-roupa', 62, 64, 2, { p: 1, e: 1 }), arquivo: o('Arquivo de aço', 40, 60, 2, { p: 1 }), mesa: o('Mesa', 110, 44, 3, { e: 1 }), mesa_tel: o('Mesa com telefone', 110, 44, 3, { e: 1 }),
    cadeira: o('Cadeira', 26, 28, 1), carteira: o('Carteira escolar', 40, 34, 2), quadro: o('Quadro-negro', 110, 30, 0, { f: 1 }), pia: o('Torneira', 34, 26, 2, { p: 1 }), vaso: o('Descarga', 28, 46, 3, { p: 1 }), banheira: o('Banheira', 100, 56, 1, { e: 1 }),
    box: o('Box', 60, 60, 1, { p: 1, e: 1 }), espelho: o('Espelho', 92, 28, 3, { f: 1 }), estante: o('Prateleira', 78, 60, 1, { p: 1 }), caixas: o('Caixas', 52, 44, 2, { e: 1 }), sofa: o('Sofá', 92, 38, 1, { e: 1 }), tv: o('Televisão', 40, 38, 2, { p: 1 }),
    banco: o('Banco de espera', 92, 27, 1, { p: 1 }), mesa_cir: o('Mesa de cirurgia', 110, 44, 3), bandeja: o('Bandeja de aço', 44, 28, 3), gavetas: o('Gavetas do necrotério', 138, 40, 3, { f: 1, e: 1 }), fogao: o('Fogão', 40, 44, 2, { p: 1 }), geladeira: o('Geladeira', 40, 62, 2, { p: 1 }),
    maquina: o('Máquina', 104, 56, 3), caldeira: o('Caldeira', 72, 72, 3, { p: 1 }), altar: o('Altar', 90, 44, 1), grade: o('Cela', 70, 64, 3, { p: 1 }), balcao: o('Balcão', 140, 38, 2, { e: 1 }), carro: o('Carro', 74, 128, 3, { e: 1 }), roupa: o('Pilha de roupa', 58, 48, 0, { e: 1 }),
    console: o('Console', 96, 42, 2), capsula: o('Cápsula', 42, 84, 2, { p: 1, e: 1 }), servidor: o('Servidores', 60, 60, 1, { p: 1 }), tanque: o('Tanque', 52, 66, 2, { p: 1 }), macaco: o('Braço mecânico', 60, 56, 3), eclusa: o('Trava da eclusa', 36, 40, 3, { p: 1 }), traje: o('Traje', 34, 56, 2, { p: 1, e: 1 }),
    computador: o('Mesa com computador', 100, 44, 2, { e: 1 }), monitor: o('Monitores de câmera', 104, 40, 1, { p: 1 }), planta: o('Vaso de planta', 26, 30, 2), extintor: o('Extintor', 14, 26, 2, { p: 1 }), vela: o('Velas', 18, 18, 0), boneca: o('Boneca', 20, 24, 1), berco: o('Berço', 46, 56, 1), ralo: o('Ralo', 28, 16, 1),
    largado: o('Coisas no chão', 34, 26, 0), papel: o('Papéis', 22, 18, 0), sangue: o('Mancha de sangue', 70, 50, 0, { c: 1 }), arrasto: o('Rastro de sangue', 200, 30, 0, { c: 1 }), maos: o('Marcas de mão', 40, 30, 0, { f: 1 }), janela: o('Janela', 40, 32, 0, { f: 1 }), aviso: o('Placa de saída', 26, 18, 0, { f: 1 }), relogio: o('Relógio', 20, 20, 0, { f: 1 }) });
  /* O que dá para revistar (lote 447), e como isso aparece de perto: ver terror/gaveta.js. */
  const ABRE = Object.freeze({ mesa: 'gaveta', mesa_tel: 'gaveta', computador: 'gaveta', carteira: 'gaveta', balcao: 'gaveta', altar: 'gaveta', carro: 'gaveta', arquivo: 'metal', gavetas: 'metal', bandeja: 'metal', console: 'metal', armario: 'prateleira', estante: 'prateleira', guarda_roupa: 'prateleira', fogao: 'frio', geladeira: 'frio', caixas: 'caixa', roupa: 'pano', cama: 'pano', cama_casal: 'pano', maca: 'pano', sofa: 'pano', berco: 'pano', capsula: 'pano', traje: 'pano', largado: 'chao' });
  const FARTURA = Object.freeze([{ k: 0, n: 'Nada', p: 0 }, { k: 1, n: 'Muito pouco', p: 0.24 }, { k: 2, n: 'Pouco', p: 0.42 }, { k: 3, n: 'Bastante', p: 0.7 }]);
  const ACHADOS = Object.freeze(['Um isqueiro que ainda acende', 'Um dente embrulhado em papel', 'Uma aliança pequena demais', 'Uma chave sem etiqueta', 'Um relógio parado às 3:12', 'Um crachá com a foto raspada', 'Uma fita com um nome apagado', 'Um rádio de bolso, mudo', 'Um espelho de mão rachado', 'Uma moeda furada', 'Um apito de cachorro', 'Uma mecha de cabelo com laço']);
  // espalha coisas pelos móveis. k vazio na munição: o tipo é decidido na hora de abrir, pelas armas que o grupo tem
  function espalhar(cena, fart, rnd) {
    const R = rnd || Math.random, p = (FARTURA.find(x => x.k === fart) || FARTURA[1]).p, n = JSON.parse(JSON.stringify(cena)), um = l => l[Math.floor(R() * l.length)];
    const sai = () => { const r = R(); return r < 0.18 ? { t: 'mun', k: '', n: 1 + Math.floor(R() * 3) } : r < 0.36 ? { t: 'pilhas' } : r < 0.48 ? { t: 'curativo' } : r < 0.51 ? { t: 'kit' } : r < 0.61 ? { t: 'pano' } : r < 0.71 ? { t: 'alcool' } : r < 0.79 ? { t: 'polvora' } : r < 0.86 ? { t: 'sucata' } : r < 0.9 ? { t: 'sal' } : r < 0.92 ? { t: 'mochila' } : { t: 'objeto', txt: um(ACHADOS) }; };
    for (const x of n.objs) if (ABRE[x.k] && x.k !== 'largado' && !x.ab) { const fica = (x.tem || []).filter(i => i.meu), novos = []; if (R() < p) { novos.push(sai()); if (R() < 0.15) novos.push(sai()); } x.tem = fica.concat(novos.map(i => Object.assign({ id: novoId('x') }, i))).slice(0, 3); }
    return n;
  }
  /* As chaves (lote 448). Um móvel trancado tem tr = { ck, n, c, so }; uma porta, ck/cn/cc. A chave é um item { t: 'chave', ck,
     txt, c } dentro de um móvel de outro cômodo, sempre num lugar a que dá para chegar sem ela. so = só a chave abre. */
  const CHAVES = Object.freeze({ fita: [['Chave de latão', '#b08a3c'], ['Chave enferrujada', '#8a4e2c'], ['Chave de fita vermelha', '#a8322a'], ['Chave de fita azul', '#33568f'], ['Chave pequena de ferro', '#7b8286']], futuro: [['Cartão vermelho', '#b5352b'], ['Cartão azul', '#3a6fb0'], ['Cartão amarelo', '#c29a2e'], ['Cartão branco', '#c4c7bd'], ['Cartão verde', '#3f8a5a']] });
  const locksDe = cena => cena.objs.filter(x => x.tr).map(x => Object.assign({ obj: x.id }, x.tr)).concat(cena.portas.filter(p => p.tr && p.ck).map(p => ({ porta: p.id, ck: p.ck, n: p.cn, c: p.cc })));
  function alcance(cena, semPorta) { const ini = (cena.comodos.find(q => q.visto) || cena.comodos[0]).id, v = new Set([ini]), f = [ini]; while (f.length) { const q = f.pop(); for (const p of cena.portas) { if (p.tr || p.id === semPorta) continue; const o = p.a === q ? p.b : p.b === q ? p.a : null; if (o && !v.has(o)) { v.add(o); f.push(o); } } } return v; }
  // o móvel onde a chave pode ficar: fechado, sem tranca, com lugar, onde dá para chegar; de preferência, em outro cômodo
  function lugarDaChave(cena, foraDe, semPorta, R) { const al = alcance(cena, semPorta), l = cena.objs.filter(x => ABRE[x.k] && x.k !== 'largado' && !x.tr && !x.ab && (x.tem || []).length < 3 && al.has(x.q) && x.id !== foraDe.id), o = l.filter(x => x.q !== foraDe.q); const m = o.length ? o : l; return m.length ? m[Math.floor(R() * m.length)] : null; }
  function novaChave(cena, R) { const usados = locksDe(cena).map(x => x.n), L = CHAVES[cena.epoca === 'futuro' ? 'futuro' : 'fita'], l = L.filter(x => !usados.includes(x[0])), x = (l.length ? l : L)[Math.floor(R() * (l.length || L.length))]; return { ck: novoId('ch'), n: x[0], c: x[1] }; }
  const itemChave = t => ({ id: novoId('x'), t: 'chave', ck: t.ck, txt: t.n, c: t.c, meu: 1 });
  // alvo: { obj } ou { porta }. Devolve { cena, onde } ou { erro }
  function trancar(cena, alvo, rnd) {
    const R = rnd || Math.random, n = JSON.parse(JSON.stringify(cena)), t = novaChave(n, R); let onde = null;
    if (alvo.obj) { const o = n.objs.find(x => x.id === alvo.obj); if (!o || !ABRE[o.k] || o.ab) return { erro: 'Esse móvel já foi aberto.' }; if ((o.tem || []).some(i => i.t === 'chave')) return { erro: 'Há uma chave dentro dele. Tire a chave antes.' }; onde = lugarDaChave(n, o, '', R); if (onde) o.tr = Object.assign(t, { so: 0 }); }
    else { const p = n.portas.find(x => x.id === alvo.porta); if (!p) return { erro: 'Essa porta não existe.' }; onde = lugarDaChave(n, { id: '', q: '' }, p.id, R); if (onde) { p.tr = 1; p.ck = t.ck; p.cn = t.n; p.cc = t.c; } }
    if (!onde) return { erro: 'Não há outro móvel fechado para guardar a chave.' }; onde.tem = (onde.tem || []).concat([itemChave(t)]); return { cena: n, onde, chave: t };
  }
  function destrancar(cena, alvo) { const n = JSON.parse(JSON.stringify(cena)); let ck = ''; if (alvo.obj) { const o = n.objs.find(x => x.id === alvo.obj); if (o && o.tr) { ck = o.tr.ck; o.tr = null; } } else { const p = n.portas.find(x => x.id === alvo.porta); if (p) { ck = p.ck || ''; p.tr = 0; delete p.ck; delete p.cn; delete p.cc; } } return { cena: n, ck }; }
  // trancas cuja chave não está em nenhum móvel nem com ninguém (com = as chaves que os jogadores têm)
  const chavesPerdidas = (cena, com) => locksDe(cena).filter(t => !(com || []).includes(t.ck) && !cena.objs.some(x => (x.tem || []).some(i => i.t === 'chave' && i.ck === t.ck)));
  function reporChave(cena, t, rnd) { const n = JSON.parse(JSON.stringify(cena)), o = lugarDaChave(n, n.objs.find(x => x.id === t.obj) || { id: '', q: '' }, t.porta || '', rnd || Math.random); if (!o) return { erro: 'Não há outro móvel fechado para guardar a chave.' }; o.tem = (o.tem || []).concat([itemChave(t)]); return { cena: n, onde: o }; }
  // uma gaveta trancada com coisa boa dentro, e a chave em outro cômodo
  function sortearTranca(cena, rnd) {
    const R = rnd || Math.random, l = cena.objs.filter(x => ABRE[x.k] && !['largado', 'pano'].includes(ABRE[x.k]) && x.k !== 'largado' && !x.tr && !x.ab && !(x.tem || []).some(i => i.t === 'chave') && alcance(cena).has(x.q)); if (!l.length) return { erro: 'Não sobrou móvel fechado para trancar.' };
    const o = l[Math.floor(R() * l.length)], r = trancar(cena, { obj: o.id }, R); if (r.erro) return r; const z = r.cena.objs.find(x => x.id === o.id), s = R(), bom = s < 0.4 ? { t: 'mun', k: '', n: 3 + Math.floor(R() * 3) } : s < 0.7 ? { t: 'kit' } : s < 0.85 ? { t: 'mochila' } : { t: 'pilhas' }; z.tem = (z.tem || []).slice(0, 2).concat([Object.assign({ id: novoId('x'), meu: 1 }, bom)]); r.obj = z; return r;
  }
  // os pisos: ver terror/arte.js. cada tipo de cômodo: nome, piso, o que encosta na parede, o que fica no chão, a sujeira
  const c = (n, piso, par, chao, x) => Object.assign({ n, piso, par, chao }, x || {});
  const COMODO = Object.freeze({
    corredor: c('Corredor', 'xadrez', ['banco', 'aviso', 'extintor', 'relogio', 'banco'], ['maca', 'papel', 'cadeira_rodas'], { luz: 'verm' }), enfermaria: c('Enfermaria', 'lino', ['cama', 'cama', 'cama', 'cama', 'cama', 'janela'], ['soro', 'cadeira_rodas', 'papel'], { luz: 'frio' }),
    posto: c('Posto de enfermagem', 'taco', ['armario', 'armario', 'arquivo'], ['mesa_tel', 'cadeira', 'papel'], { luz: 'tela' }), banheiro: c('Banheiro', 'azulejo', ['espelho', 'pia', 'pia', 'vaso', 'vaso'], ['banheira', 'ralo'], { luz: 'frio' }), cirurgia: c('Sala de cirurgia', 'verde', ['pia', 'armario'], ['mesa_cir', 'bandeja', 'soro'], { luz: 'forte' }),
    necroterio: c('Necrotério', 'cimento', ['gavetas'], ['maca', 'ralo'], {}), rouparia: c('Rouparia', 'madeira', ['estante', 'estante'], ['roupa', 'caixas'], {}), recepcao: c('Recepção', 'xadrez', ['arquivo', 'relogio', 'banco'], ['balcao', 'planta', 'papel'], { luz: 'quente' }),
    sala_aula: c('Sala de aula', 'taco', ['quadro', 'janela'], ['carteira', 'carteira', 'carteira', 'carteira', 'mesa'], { luz: 'frio' }), biblioteca: c('Biblioteca', 'madeira', ['estante', 'estante', 'estante', 'estante'], ['mesa', 'cadeira', 'papel'], {}), refeitorio: c('Refeitório', 'xadrez', ['pia', 'fogao', 'geladeira'], ['mesa', 'mesa', 'cadeira'], { luz: 'frio' }), vestiario: c('Vestiário', 'azulejo', ['armario', 'armario', 'guarda_roupa', 'pia'], ['banco', 'roupa'], {}),
    quarto: c('Quarto', 'carpete', ['cama_casal', 'guarda_roupa', 'janela'], ['cadeira', 'papel'], { luz: 'quente' }), quarto_crianca: c('Quarto de criança', 'madeira', ['cama', 'estante', 'janela'], ['berco', 'boneca'], { luz: 'quente' }), sala: c('Sala', 'carpete', ['tv', 'estante', 'janela'], ['sofa', 'mesa_tel'], { luz: 'tela' }), cozinha: c('Cozinha', 'xadrez', ['fogao', 'geladeira', 'pia'], ['mesa', 'cadeira'], { luz: 'quente' }),
    porao: c('Porão', 'cimento', ['estante', 'caldeira'], ['caixas', 'caixas', 'vela'], {}), capela: c('Capela', 'madeira', ['janela', 'janela'], ['altar', 'banco', 'banco', 'vela', 'vela'], { luz: 'quente' }), garagem: c('Garagem', 'cimento', ['estante', 'extintor'], ['carro', 'caixas'], {}), oficina: c('Sala das máquinas', 'cimento', ['caldeira', 'extintor'], ['maquina', 'maquina', 'caixas'], { luz: 'verm' }),
    cela: c('Celas', 'cimento', ['grade', 'grade', 'grade'], ['cadeira'], {}), escritorio: c('Escritório', 'carpete', ['arquivo', 'estante', 'janela'], ['computador', 'cadeira', 'planta'], { luz: 'tela' }), cameras: c('Sala das câmeras', 'cimento', ['monitor', 'servidor'], ['cadeira', 'papel'], { luz: 'tela' }), loja: c('Loja', 'xadrez', ['estante', 'estante', 'estante'], ['balcao', 'caixas'], { luz: 'frio' }), plataforma: c('Plataforma', 'cimento', ['banco', 'aviso', 'banco'], ['caixas', 'papel'], { luz: 'forte' }),
    ponte: c('Ponte de comando', 'metal', ['monitor', 'servidor'], ['console', 'console', 'cadeira'], { luz: 'tela' }), dormitorio: c('Dormitório', 'metal', ['capsula', 'capsula', 'capsula', 'capsula'], ['caixas'], { luz: 'frio' }), laboratorio: c('Laboratório', 'placa', ['tanque', 'tanque', 'servidor'], ['mesa_cir', 'bandeja', 'macaco'], { luz: 'tela' }), carga: c('Porão de carga', 'metal', ['extintor'], ['caixas', 'caixas', 'caixas', 'macaco'], { luz: 'verm' }), medico: c('Baia médica', 'placa', ['capsula', 'pia'], ['mesa_cir', 'soro'], { luz: 'forte' }), eclusa: c('Eclusa', 'metal', ['traje', 'traje', 'eclusa'], ['caixas'], { luz: 'verm' }), motores: c('Motores', 'metal', ['caldeira', 'tanque', 'caldeira'], ['maquina'], { luz: 'verm' }), tunel: c('Corredor', 'metal', ['aviso', 'extintor', 'aviso'], ['caixas'], { luz: 'verm' }) });
  const l = (n, cor, q, ep) => ({ n, cor, q, ep });
  const LUGARES = Object.freeze({
    hospital: l('Hospital', 'corredor', ['enfermaria', 'posto', 'banheiro', 'cirurgia', 'necroterio', 'rouparia', 'recepcao'], ['fita', 'hoje']), escola: l('Escola', 'corredor', ['sala_aula', 'biblioteca', 'refeitorio', 'vestiario', 'banheiro', 'sala_aula', 'porao'], ['fita', 'hoje']),
    motel: l('Motel de estrada', 'corredor', ['quarto', 'quarto', 'recepcao', 'banheiro', 'quarto', 'garagem', 'rouparia'], ['fita', 'hoje']), casarao: l('Casarão', 'corredor', ['sala', 'cozinha', 'quarto', 'quarto_crianca', 'biblioteca', 'porao', 'capela'], ['fita', 'hoje']),
    delegacia: l('Delegacia', 'corredor', ['recepcao', 'cela', 'escritorio', 'banheiro', 'vestiario', 'garagem'], ['fita', 'hoje']), fabrica: l('Fábrica', 'corredor', ['oficina', 'oficina', 'vestiario', 'escritorio', 'porao', 'garagem'], ['fita', 'hoje']),
    predio: l('Prédio de apartamentos', 'corredor', ['sala', 'quarto', 'cozinha', 'banheiro', 'garagem', 'cameras', 'quarto_crianca'], ['hoje', 'fita']), shopping: l('Shopping fechado', 'corredor', ['loja', 'loja', 'cameras', 'banheiro', 'refeitorio', 'garagem'], ['hoje']), metro: l('Estação de metrô', 'corredor', ['plataforma', 'plataforma', 'cameras', 'banheiro', 'loja', 'oficina'], ['hoje']), clinica: l('Clínica do sono', 'corredor', ['recepcao', 'enfermaria', 'cameras', 'escritorio', 'banheiro', 'cirurgia'], ['hoje', 'fita']),
    estacao: l('Estação espacial', 'tunel', ['ponte', 'dormitorio', 'laboratorio', 'carga', 'medico', 'eclusa', 'motores'], ['futuro']), lab: l('Laboratório subterrâneo', 'tunel', ['laboratorio', 'medico', 'ponte', 'carga', 'laboratorio', 'dormitorio'], ['futuro']), colonia: l('Colônia', 'tunel', ['dormitorio', 'dormitorio', 'refeitorio', 'medico', 'eclusa', 'motores'], ['futuro']) });
  const lugaresDe = ep => Object.keys(LUGARES).filter(k => LUGARES[k].ep.includes(ep));
  const FORMAS = Object.freeze([{ k: 'corredor', n: 'Corredor', d: 'Cômodos dos dois lados' }, { k: 'fila', n: 'Em fila', d: 'Um cômodo leva ao outro' }, { k: 'salao', n: 'Salão', d: 'Um espaço grande e cômodos em volta' }]);
  const LIN = 16, ALT = 10, F = 46;                  // a cena: 16 x 10 casas de 64 pixels; F = a altura da parede do fundo

  function partir(R, x0, x1, n, min) {               // n cômodos lado a lado entre x0 e x1
    const vao = 0.2, tot = x1 - x0 - vao * (n - 1), ps = Array.from({ length: n }, () => 1 + R() * 0.8), s = ps.reduce((a, b) => a + b, 0); let ws = ps.map(p => Math.max(min, tot * p / s)); const k = tot / ws.reduce((a, b) => a + b, 0); ws = ws.map(w => w * k);
    let x = x0; return ws.map(w => { const r = [x, w]; x += w + vao; return r.map(v => Math.round(v * 16) / 16); });
  }
  const porta = (a, b, x, y, v) => ({ id: novoId('p'), a: a.id, b: b.id, x: Math.round(x), y: Math.round(y), v: v ? 1 : 0, tr: 0 });
  /* Monta uma cena: { lugar, forma, n (3 a 7 cômodos, fora o corredor), epoca, seed, tipos? (na ordem) } */
  function gerarCena(op) {
    op = op || {}; const ep = EPOCAS.some(e => e.k === op.epoca) ? op.epoca : 'fita', lug = LUGARES[op.lugar] ? op.lugar : lugaresDe(ep)[0], L = LUGARES[lug], forma = FORMAS.some(f => f.k === op.forma) ? op.forma : 'corredor';
    const seed = (op.seed >>> 0) || 1 + Math.floor(Math.random() * 1e9), R = sorte(seed), n = lim(op.n || 6, 3, 6);
    const ts = (Array.isArray(op.tipos) && op.tipos.length ? op.tipos.filter(t => COMODO[t]) : R.mist(L.q)).slice(0, n); while (ts.length < n) ts.push(R.um(L.q));
    const cs = [], ps = [], add = (t, x, y, w, h) => { const k = { id: 'q' + (cs.length + 1), t, n: COMODO[t].n, x, y, w, h, visto: 0 }; cs.push(k); return k; };
    if (forma === 'corredor') {
      const cor = add(L.cor, 0.25, 4.8, 15.5, 2.2), cima = Math.ceil(n / 2);
      partir(R, 0.25, 15.75, cima, 3.6).forEach(([x, w], i) => { const q = add(ts[i], x, 0.25, w, 4.35); ps.push(porta(q, cor, (x + 0.6 + R() * (w - 1.9)) * 64, 4.6 * 64 - 2)); });
      partir(R, 0.25, 15.75, n - cima, 3.6).forEach(([x, w], i) => { const q = add(ts[cima + i], x, 7.2, w, 2.55); ps.push(porta(cor, q, (x + w - 1.25) * 64, 7 * 64 - 2)); });
    } else if (forma === 'fila') {
      const cima = Math.ceil(n / 2), a = partir(R, 0.25, 15.75, cima, 3.6).map(([x, w], i) => add(ts[i], x, 0.25, w, 4.65)), b = partir(R, 0.25, 15.75, n - cima, 3.6).map(([x, w], i) => add(ts[cima + i], x, 5.1, w, 4.65));
      for (const f of [a, b]) for (let i = 1; i < f.length; i++) ps.push(porta(f[i - 1], f[i], f[i].x * 64 - 14, (f[i].y + 1.6 + R() * 1.6) * 64, true));
      const A = a[a.length - 1], B = b[b.length - 1], x0 = Math.max(A.x, B.x), x1 = Math.min(A.x + A.w, B.x + B.w); ps.push(porta(A, B, (x0 + (x1 - x0) * 0.55) * 64 - 22, 4.9 * 64 - 2));
    } else {
      const gr = add(ts[0], 4.7, 0.25, 6.6, 9.5), esq = Math.ceil((n - 1) / 2), dir = n - 1 - esq;
      const lado = (x, w, qt, de, dirt) => { const h = (9.5 - 0.2 * (qt - 1)) / Math.max(1, qt); for (let i = 0; i < qt; i++) { const q = add(ts[de + i], x, 0.25 + i * (h + 0.2), w, h); ps.push(porta(dirt ? gr : q, dirt ? q : gr, (dirt ? 11.5 : 4.7) * 64 - 14, (q.y + Math.min(h - 1.1, 1.3 + R() * Math.max(0.1, h - 2.6))) * 64, true)); } };
      lado(0.25, 4.25, esq, 1, false); lado(11.5, 4.25, dir, 1 + esq, true);
    }
    const cena = { v: 1, id: op.id || novoId('c'), nome: txt(op.nome || L.n, 80), epoca: ep, lugar: lug, forma, seed, n, comodos: cs, portas: ps, objs: [], luz: [], tk: {}, cr: null, tensao: lim(op.tensao || 0, 0, 3), escuta: 0, log: [], pistas: [], aviso: null, mob: 1 };
    for (const q of cs) mobiliar(cena, q, R);
    // o rastro, no maior corredor ou salão
    const G = cs.slice().sort((a, b) => b.w - a.w)[0]; if (op.sangue !== false && G.w > 6) cena.objs.unshift({ id: novoId('o'), k: 'arrasto', x: Math.round((G.x + 1.5) * 64), y: Math.round((G.y + G.h) * 64 - 58), w: Math.round((G.w - 2.6) * 64), h: 30, g: 0, q: G.id });
    return espalhar(cena, op.fart == null ? 1 : op.fart, R);
  }
  const bate = (a, b, m) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
  // as portas ocupam um pedaço do chão dos dois lados
  const vaos = cena => cena.portas.map(p => (p.v ? { x: p.x - 50, y: p.y - 6, w: 114, h: 56 } : { x: p.x - 16, y: p.y - 44, w: 66, h: 166 }));
  function mobiliar(cena, q, R) {
    const C = COMODO[q.t]; if (!C) return; const X = q.x * 64, Y = q.y * 64, W = q.w * 64, H = q.h * 64, V = vaos(cena), meus = [];
    const livre = (r, m) => r.x >= X + 6 && r.x + r.w <= X + W - 6 && r.y + r.h <= Y + H - 6 && !V.some(v => bate(r, v, 0)) && !meus.some(k => !OBJ[k.k].f && !OBJ[k.k].c && bate(r, k, m));
    const poe = (k, x, y, g) => { const O = OBJ[k], ob = { id: novoId('o'), k, x: Math.round(x), y: Math.round(y), w: O.w, h: O.h, g: g == null ? O.g : g, q: q.id }; meus.push(ob); return ob; };
    // na parede do fundo: da esquerda para a direita, com folga
    let x = X + 12 + R.int(0, 10);
    for (const k of C.par) { const O = OBJ[k]; if (x + O.w > X + W - 8) continue; let t = 0; const y = O.f ? Y + (k === 'gavetas' ? 3 : 8) : Y + F - Math.min(38, Math.round(O.h * 0.35)); let r = { x, y, w: O.w, h: O.h };
      while (t++ < 40 && (V.some(v => bate(r, v, 0)) || !(r.x + r.w <= X + W - 6))) r.x += 14; if (r.x + r.w > X + W - 6 || r.y + r.h > Y + H - 4) continue; poe(k, r.x, r.y); x = r.x + r.w + R.int(8, Math.max(10, Math.round((W - C.par.length * 50) / (C.par.length + 1)))); }
    for (const k of C.chao) { const O = OBJ[k]; for (let t = 0; t < 60; t++) { const r = { x: X + 10 + R() * (W - O.w - 20), y: Y + F + 14 + R() * Math.max(1, H - F - O.h - 24), w: O.w, h: O.h }; if (livre(r, O.w > 60 ? 12 : 8)) { poe(k, r.x, r.y); break; } } }
    if (R() < 0.45) poe('sangue', X + 20 + R() * Math.max(1, W - 110), Y + F + 20 + R() * Math.max(1, H - F - 90));
    if (R() < 0.35) poe('maos', X + 20 + R() * Math.max(1, W - 70), Y + 8);
    // a mancha fica por baixo, o que é da parede também
    meus.sort((a, b) => (OBJ[a.k].c ? 0 : OBJ[a.k].f ? 1 : 2) - (OBJ[b.k].c ? 0 : OBJ[b.k].f ? 1 : 2) || a.y + a.h - b.y - b.h);
    cena.objs.push(...meus);
    if (C.luz) cena.luz.push({ id: novoId('l'), q: q.id, k: C.luz, x: Math.round(X + W * (0.35 + R() * 0.3)), y: Math.round(Y + F + 6), on: 1, pisca: R() < 0.4 ? 1 : 0 });
  }
  function trocarComodo(cena, qid, tipo) {
    const n = JSON.parse(JSON.stringify(cena)), q = n.comodos.find(k => k.id === qid); if (!q) return cena; if (tipo && COMODO[tipo]) { q.t = tipo; q.n = COMODO[tipo].n; }
    n.objs = n.objs.filter(x => x.q !== qid || x.k === 'arrasto'); n.luz = n.luz.filter(x => x.q !== qid); mobiliar(n, q, sorte(Math.floor(Math.random() * 1e9))); const e = espalhar(Object.assign({}, n, { objs: n.objs.filter(x => x.q === qid) }), 1); n.objs = n.objs.filter(x => x.q !== qid).concat(e.objs); return n;
  }
  // o que os jogadores recebem: só os cômodos já vistos, sem o que é do mestre
  function publicar(cena, extra) {
    const vis = new Set(cena.comodos.filter(q => q.visto).map(q => q.id));
    return Object.assign({ v: 1, id: cena.id, nome: cena.nome, epoca: cena.epoca, lugar: cena.lugar, seed: cena.seed, tensao: cena.tensao, mob: cena.mob,
      comodos: cena.comodos.filter(q => vis.has(q.id)), portas: cena.portas.filter(p => vis.has(p.a) || vis.has(p.b)).map(p => ({ id: p.id, a: p.a, b: p.b, x: p.x, y: p.y, v: p.v, tr: p.tr, ck: p.ck || '', cn: p.cn || '' })), objs: cena.objs.filter(x => vis.has(x.q)).map(x => ({ id: x.id, k: x.k, x: x.x, y: x.y, w: x.w, h: x.h, q: x.q, n: x.n, tr: x.tr || null, ab: x.ab ? 1 : 0, tem: x.ab ? (x.tem || []).map(i => ({ id: i.id, t: i.t, k: i.k || '', n: i.n || 0, txt: i.txt || '', ck: i.ck || '', c: i.c || '' })) : null })), luz: cena.luz.filter(x => vis.has(x.q)),
      pistas: cena.pistas.filter(p => p.achada && vis.has(p.q)).map(p => ({ id: p.id, x: p.x, y: p.y, q: p.q, t: p.t })), tk: cena.tk, cr: cena.cr && cena.cr.vis ? { x: cena.cr.x, y: cena.cr.y, img: cena.cr.img || '', tam: cena.cr.tam || 1, id: 'cr', vis: 1, st: cena.cr.st || 'viva', fer: cena.cr.dano ? 1 : 0, preso: cena.cr.preso ? 1 : 0 } : null, ms: (cena.ms || []).filter(b => b.vis).map(publicaBicho) }, extra || {});
  }

  /* ---------------- as listas do facilitador ----------------
     Para acrescentar ideias, é só pôr mais linhas aqui. O mestre também guarda as dele (terror:camp.minhas). */
  const PERCEBE = Object.freeze([
    { k: 'som', t: 'Pelo som', d: 'O medidor conta cada barulho. Lanterna acesa não chama.' }, { k: 'luz', t: 'Pela luz', d: 'Lanterna acesa no mesmo cômodo conta como barulho 2 por turno.' }, { k: 'medo', t: 'Pelo medo', d: 'Medo 4 ou mais por perto conta como barulho 1 por turno.' }, { k: 'sangue', t: 'Pelo cheiro de sangue', d: 'Cada ferimento aberto conta como barulho 1 ao entrar no cômodo.' }, { k: 'olhar', t: 'Pelo olhar', d: 'Só percebe quem olha para ela. Quem desvia o rosto não faz barulho.' }, { k: 'mentira', t: 'Pela mentira', d: 'O mestre marca quem mentiu, e o medidor sobe 2.' }]);
  const LISTAS = Object.freeze({
    aparece: ['Chama com a voz de um deles', 'Mãos por baixo da porta', 'Alguém do grupo, de costas', 'A luz apaga em sequência', 'Passos de muita gente, descalça', 'A TV mostra a sala vazia, mas eles estão nela', 'Um telefone toca no cômodo vazio', 'As portas já estão abertas', 'Uma cantiga, do lado errado da parede', 'O cheiro chega antes', 'Uma sombra a mais no chão', 'Silêncio. Até o relógio para'],
    ataca: ['Rola e prensa', 'Agarra e puxa para dentro', 'Fecha a saída e espera', 'Separa o grupo', 'Troca de lugar com alguém', 'Arranca a luz primeiro', 'Imita um ferido', 'Derruba o teto', 'Segura pelo tornozelo', 'Fala um segredo em voz alta', 'Deixa um deles ir, para seguir', 'Tira a voz de quem grita'],
    alvo: ['Quem ficou sozinho', 'Quem fez o último barulho', 'Quem tem mais medo', 'Quem mentiu', 'Quem está ferido', 'Quem carrega a luz', 'Quem respondeu', 'Quem já foi marcado', 'O mais calmo do grupo'],
    regra: ['Parar de fugir', 'Alguém aceitar ficar', 'Terminar o que ficou pela metade', 'Devolver o que foi tirado', 'Dizer a verdade em voz alta', 'Não olhar para ela', 'Chamar pelo nome de verdade', 'Apagar todas as luzes', 'Levar de volta ao lugar', 'Tocar a fita até o fim', 'Trancar por dentro', 'Fazer alguém perdoar'],
    preco: ['Alguém fica no lugar', 'Um trauma no grau 3', 'A Marca sobe para 5', 'Uma lembrança se perde', 'Um inocente paga', 'O caso não pode ser contado a ninguém', 'Um deles troca de rosto', 'Ela aprende o nome deles', 'A próxima vítima é conhecida', 'Ninguém dorme até o próximo caso'],
    segura: ['Porta fechada, 1 turno', 'Escada estreita, 2 turnos', 'Barulho em outro cômodo a desvia', 'Água corrente', 'Um espelho', 'Luz forte, 1 turno', 'Sal na porta', 'Uma música da infância'],
    verdade: ['O lugar não deixa ninguém ir embora', 'Uma tragédia que a cidade combinou esconder', 'Uma promessa feita no escuro', 'Alguém nunca foi embora daqui', 'Eles já estiveram aqui antes', 'Um experimento que deu certo', 'A vítima é quem está chamando', 'O culpado é quem pediu ajuda', 'Uma família que alimenta aquilo', 'O monstro está protegendo alguma coisa', 'A morte de alguém foi trocada por outra', 'Ninguém aqui está vivo há anos'],
    chamado: ['Um telefonema de um lugar fechado', 'Uma fita sem remetente', 'Alguém sumiu e continua mandando recado', 'Uma herança que ninguém quer', 'Um convite com a data de ontem', 'Uma foto deles num lugar onde nunca estiveram', 'Um pedido de socorro no rádio', 'O carro quebra na estrada errada', 'Um enterro sem corpo', 'Uma criança diz o nome deles'],
    pista: ['O nome deles num livro antigo', 'Uma gravação com a própria voz', 'Uma foto com alguém a mais', 'Um crachá raspado', 'Uma chave que não abre nada daqui', 'Um bilhete com a letra de um deles', 'Um prontuário com a data de amanhã', 'Marcas de unha por dentro da porta', 'Um relógio parado na mesma hora', 'Um brinquedo limpo no meio da poeira', 'Um mapa com um cômodo que não existe', 'Uma lista de nomes, com um espaço em branco', 'Uma carta que nunca foi enviada', 'Um dente num envelope', 'Um jornal com a morte de um deles', 'O diário parou no meio da frase'],
    rescaldo: ['Lá fora está amanhecendo, mas é o dia errado', 'O carro está coberto de poeira', 'Uma pessoa a mais no banco de trás', 'Ninguém na cidade se lembra do lugar', 'O telefone toca de novo', 'A fita seguinte já chegou', 'Um deles não faz mais sombra', 'O sangue na roupa não é de ninguém'],
    decide: ['Seguem juntos, ou se separam', 'Levam o objeto, ou deixam onde está', 'Contam a verdade, ou escondem', 'Ajudam quem está preso, ou passam reto', 'Voltam agora, ou vão até o fim', 'Apagam a luz, ou correm'],
    som: ['Telefone antigo, um toque só', 'Monitor de batimento, lento', 'Passos descalços, muitos', 'Chuva do lado de fora', 'Rádio entre estações', 'Metal arrastado, longe', 'Respiração perto do microfone', 'Três segundos de nada', 'Uma porta que fecha devagar', 'Água pingando, fora do ritmo'],
  });
  const MOMENTOS = Object.freeze([{ k: 'chamado', n: 'Chamado', t: 0 }, { k: 'investigacao', n: 'Investigação', t: 1 }, { k: 'virada', n: 'Virada', t: 2 }, { k: 'confronto', n: 'Confronto', t: 3 }, { k: 'rescaldo', n: 'Rescaldo', t: 0 }]);
  const sugerir = (lista, n, fora, rnd) => { const L = (Array.isArray(lista) ? lista : LISTAS[lista] || []).filter(x => !(fora || []).includes(x)), R = sorte(Math.floor((rnd || Math.random)() * 1e9)); return R.mist(L).slice(0, n || 3); };
  const cenaVazia = (m, nome) => ({ id: novoId('s'), m, n: txt(nome, 80) || 'Cena sem nome', d: '', tensao: (MOMENTOS.find(x => x.k === m) || MOMENTOS[0]).t, pista: '', extra: '', saidas: '', som: '', cena: null, mapa: null, dec: '', res: '', jogada: 0 });
  const casoVazio = nome => ({ id: novoId('k'), n: txt(nome, 80) || 'Caso novo', verdade: '', chamado: '', criatura: { n: '', d: '', percebe: 'som', aparece: '', ataca: '', alvo: '', regra: '', preco: '', segura: '', img: '', cresce: 0, invencivel: 1 }, pistas: [], cenas: [] });
  /* O caso inteiro, amarrado: a criatura, três pistas da regra e as seis cenas, cada uma no lugar certo. */
  function montarCaso(base, rnd) {
    rnd = rnd || Math.random; const um = (k, v) => v || sugerir(k, 1, [], rnd)[0], K = Object.assign(casoVazio('Caso novo'), base || {}), C = K.criatura = Object.assign(casoVazio('').criatura, K.criatura || {});
    K.verdade = um('verdade', K.verdade); K.chamado = um('chamado', K.chamado); C.n = C.n || 'Sem nome ainda';
    for (const k of ['aparece', 'ataca', 'alvo', 'regra', 'preco', 'segura']) C[k] = um(k, C[k]);
    if (K.pistas.length < 5) { const ja = K.pistas.map(p => p.t), nv = sugerir('pista', 5 - K.pistas.length, ja, rnd); nv.forEach(t => K.pistas.push({ id: novoId('i'), t, regra: K.pistas.filter(p => p.regra).length < 3 ? 1 : 0 })); }
    if (!K.cenas.length) {
      const P = K.pistas.map(p => p.t), mk = (m, n, x) => Object.assign(cenaVazia(m, n), { som: sugerir('som', 1, [], rnd)[0] }, x);
      K.cenas = [mk('chamado', 'O chamado', { d: K.chamado, pista: P[3] || '', saidas: 'Vão ao lugar, ou perguntam antes. As duas levam à cena 2.' }), mk('investigacao', 'A chegada', { pista: P[0], saidas: sugerir('decide', 1, [], rnd)[0] + '. As duas levam à cena 3.' }), mk('investigacao', 'O primeiro sinal', { d: C.aparece + '.', pista: P[1] }),
        mk('virada', 'A verdade aparece', { d: K.verdade + '.', pista: P[2] }), mk('confronto', 'Ela vem', { d: C.ataca + '. ' + (C.invencivel ? 'Não dá para lutar.' : 'Arma machuca, mas chama atenção.'), pista: 'Uma chance de usar a regra: ' + C.regra.toLowerCase() + '.', saidas: 'Usam a regra e pagam o preço, ou fogem.' }), mk('rescaldo', 'Depois', { d: um('rescaldo') + '.', pista: P[4] || '' })];
    }
    return K;
  }
  // o que ficou solto num caso: [{ t, op }] (op = o que o botão faz)
  function conferir(K, cenas) {
    const out = [], C = K.criatura || {}, nr = (K.pistas || []).filter(p => p.regra).length; cenas = cenas || {};
    if (!K.verdade) out.push({ t: 'Falta a verdade: o que aconteceu de fato?', op: 'verdade' });
    if (!C.n) out.push({ t: 'A criatura ainda não tem nome.', op: 'nome' });
    if (!C.regra) out.push({ t: 'Falta a regra que vence a criatura.', op: 'regra' });
    else if (nr < 3) out.push({ t: 'A regra só aparece em ' + nr + (nr === 1 ? ' pista' : ' pistas') + '. Se passarem batido, o caso trava.', op: 'pistas' });
    for (const m of MOMENTOS) if (!(K.cenas || []).some(s => s.m === m.k)) out.push({ t: 'Falta uma cena de ' + m.n.toLowerCase() + '.', op: 'cena:' + m.k });
    (K.cenas || []).forEach((s, i) => { if (!s.pista) out.push({ t: 'A cena ' + (i + 1) + ', "' + s.n + '", não tem pista.', op: 'pista:' + s.id });
      const p = s.cena && cenas[s.cena]; if (s.m === 'confronto' && !s.cena) out.push({ t: 'O confronto ainda não tem um lugar montado.', op: 'lugar:' + s.id }); else if (s.m === 'confronto' && p && !p.objs.some(x => (OBJ[x.k] || {}).e)) out.push({ t: 'O confronto não tem esconderijo, e ela persegue.', op: 'esconderijo:' + s.id }); });
    return out;
  }

  /* ---------------- os mapas ----------------
     tipo: 'cidade' | 'bairro' | 'local' (a planta de um lugar, com andares). Só o plano: quem desenha é terror/arte.js. */
  const NOMES = Object.freeze({ cid: ['Ribeirão das Almas', 'Santa Luzia do Fundo', 'Porto Velho de Dentro', 'Vale do Sereno', 'Pedra Calada', 'Alto do Cruzeiro Só', 'São Bento da Mata Fria', 'Lagoa Turva'], bai: ['Vila Operária', 'Jardim das Acácias', 'Morro do Sino', 'Beira-Linha', 'Conjunto Esperança', 'Baixada', 'Parque Velho'], fut: ['Colônia Aurora 4', 'Setor Cinza', 'Anel Habitacional', 'Base Vésper', 'Domo Leste'],
    pt: { fita: ['Hospital', 'Igreja', 'Cemitério', 'Cartório', 'Escola', 'Posto de gasolina', 'Rodoviária', 'Delegacia', 'Rádio local', 'Fábrica fechada'], hoje: ['Hospital', 'Condomínio', 'Terreno baldio', 'Torre de celular', 'Shopping fechado', 'Metrô', 'Delegacia', 'Galpão', 'Escola', 'Mercado 24 horas'], futuro: ['Reator', 'Baia médica', 'Doca', 'Antena', 'Estufa', 'Alojamento', 'Mina', 'Laboratório', 'Arquivo', 'Eclusa norte'] } });
  function gerarMapa(op) {
    op = op || {}; const ep = EPOCAS.some(e => e.k === op.epoca) ? op.epoca : 'fita', tipo = ['cidade', 'bairro', 'local'].includes(op.tipo) ? op.tipo : 'cidade', seed = (op.seed >>> 0) || 1 + Math.floor(Math.random() * 1e9), R = sorte(seed), W = 1024, H = 768;
    const m = { v: 1, id: op.id || novoId('m'), tipo, epoca: ep, seed, W, H, nome: '', pinos: [], linhas: [], pub: 0 };
    if (tipo === 'local') {
      const lug = LUGARES[op.lugar] ? op.lugar : R.um(lugaresDe(ep)), L = LUGARES[lug], na = lim(op.andares || 2, 1, 4); m.lugar = lug; m.nome = txt(op.nome || L.n, 80); m.andares = [];
      for (let a = 0; a < na; a++) {
        const c2 = gerarCena({ lugar: lug, epoca: ep, n: 6, seed: seed + a * 977, forma: a % 2 ? R.um(['fila', 'salao']) : 'corredor', sangue: false }), un = (id) => 'a' + a + id;
        m.andares.push({ n: a === 0 ? 'Térreo' : a === na - 1 && na > 2 ? 'Subsolo' : a + 'º andar', q: c2.comodos.map(q => ({ id: un(q.id), t: q.t, n: q.n, x: q.x, y: q.y, w: q.w, h: q.h, st: 'nao', o: c2.objs.filter(k => k.q === q.id && !OBJ[k.k].f && !OBJ[k.k].c && k.w > 24).map(k => [k.x, k.y, k.w, k.h]) })), p: c2.portas.map((p, i) => ({ id: un('p' + i), a: un(p.a), b: un(p.b), x: p.x, y: p.y, v: p.v, tr: R() < 0.22 ? R.um(['Chave', 'Trancada por dentro', 'Emperrada', 'Falta energia']) : '' })) });
        // a escada, no maior cômodo; e alguns pontos de interesse
        const A = m.andares[a], g = A.q.slice().sort((x, y) => y.w * y.h - x.w * x.h)[0]; if (na > 1) g.esc = 1;
        R.mist(A.q).slice(0, 2).forEach(q => { q.it = R.um(['Documento', 'Item', 'Lugar seguro', 'Quebra-cabeça']); });
      }
      return m;
    }
    const futuro = ep === 'futuro', cid = tipo === 'cidade'; m.nome = txt(op.nome || R.um(futuro ? NOMES.fut : cid ? NOMES.cid : NOMES.bai), 80);
    // as ruas: uma malha torta; na cidade, um rio e uma estrada que sai dela; no bairro, quadras maiores
    const passo = cid ? 118 : 190, ruas = [], torto = cid ? 9 : 6, vs = [], hs = []; for (let x = R.int(40, 90); x < W; x += passo * (0.8 + R() * 0.5)) vs.push(Math.round(x)); for (let y = R.int(50, 100); y < H; y += passo * (0.75 + R() * 0.45)) hs.push(Math.round(y));
    const borda = cid && !futuro; const x1 = borda ? W * (0.62 + R() * 0.12) : W + 30;
    vs.forEach((x, i) => { if (x > x1) return; const y0 = R() < 0.7 ? -20 : R.int(60, 200), y9 = R() < 0.7 ? H + 20 : H - R.int(80, 220), p = []; for (let y = y0; y <= y9 + 1; y += (y9 - y0) / 5) p.push([x + R.int(-torto, torto), Math.round(y)]); ruas.push({ w: i % 3 === 1 ? 20 : 15, p }); });
    hs.forEach((y, i) => { const xf = i === 1 ? W + 20 : Math.min(x1, W + 20), p = []; for (let x = -20; x <= xf + 1; x += (xf + 20) / 6) p.push([Math.round(x), y + R.int(-torto, torto)]); ruas.push({ w: i % 3 === 1 ? 20 : 15, p }); });
    m.ruas = ruas; m.rio = cid && !futuro ? (() => { const p = [], bx = x1 + 20 + R() * 50; for (let y = -30; y <= H + 30; y += 92) p.push([Math.round(bx + Math.sin(y / 130 + R()) * 46), y]); return p; })() : null;
    m.mata = []; const nm = cid ? (futuro ? 0 : 10) : 4; for (let i = 0; i < nm; i++) m.mata.push([Math.round(cid ? (R() < 0.7 ? x1 + R() * (W - x1) : R() * x1) : R() * W), Math.round(R() * H), R.int(50, 120)]);
    // os lugares que importam: longe uns dos outros; o primeiro (o do caso) fica sozinho, no canto
    const nomes = R.mist(NOMES.pt[ep]), pts = []; const alvo = LUGARES[op.lugar] ? LUGARES[op.lugar].n : null; if (alvo) { const i = nomes.findIndex(n => chave(n).startsWith(chave(alvo).slice(0, 5))); if (i >= 0) nomes.splice(i, 1); nomes.unshift(alvo); }
    pts.push({ n: nomes[0], x: Math.round(borda ? W - R.int(80, 130) : W - R.int(120, 220)), y: R.int(150, H - 200), pr: 1 });
    const naRua = p => ruas.some(u => u.p.some((a, i) => { const b = u.p[i + 1]; if (!b) return false; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t) < 42; }));
    for (let t = 0; t < 40 && naRua(pts[0]); t++) pts[0].y = R.int(150, H - 200);
    for (let t = 0; t < 1600 && pts.length < (cid ? 6 : 5); t++) { const p = { n: nomes[pts.length], x: R.int(70, Math.round(Math.min(x1, W) - 60)), y: R.int(130, H - 80) }; if ((t > 1200 || !naRua(p)) && pts.every(q => Math.hypot(q.x - p.x, q.y - p.y) > (t > 800 ? 110 : 170))) pts.push(p); }
    m.lug = pts; m.pinos = pts.slice(0, 4).map((p, i) => ({ id: novoId('n'), n: p.n, x: p.x, y: p.y, cor: i ? 'azul' : 'verm', d: '', img: '', vis: 0 })); m.linhas = m.pinos.slice(1, 3).map((p, i) => ({ a: m.pinos[i].id, b: p.id, vis: 0 }));
    return m;
  }
  const ESTADOS_COMODO = Object.freeze({ nao: 'Não explorado', falta: 'Falta alguma coisa', limpo: 'Nada mais aqui' });
  function publicarMapa(m) {
    if (!m) return null; const n = JSON.parse(JSON.stringify(m)); n.pinos = n.pinos.filter(p => p.vis); const ids = new Set(n.pinos.map(p => p.id)); n.linhas = n.linhas.filter(x => x.vis && ids.has(x.a) && ids.has(x.b));
    if (n.andares) n.andares = n.andares.filter(a => a.q.some(q => q.vis)).map(a => { const v = new Set(a.q.filter(q => q.vis).map(q => q.id)); return { n: a.n, q: a.q.filter(q => q.vis), p: a.p.filter(p => v.has(p.a) || v.has(p.b)).map(p => Object.assign({}, p, p.vista ? {} : { tr: p.tr ? '?' : '' })) }; });
    else n.lug = (n.lug || []).map(p => ({ x: p.x, y: p.y, pr: p.pr, n: '' }));
    return n;
  }

  const API = { EPOCAS, QUEM, PERIGOS, ATRIBUTOS, PERICIAS, TRAUMAS, REACOES, REACOES_CRISE, MEDO_MAX, MARCA_MAX, CRISE_TURNOS, CRIACAO, GRAUS, NIVEL_TXT, OBJ, COMODO, LUGARES, FORMAS, PERCEBE, LISTAS, MOMENTOS, ESTADOS_COMODO, LIN, ALT, FACE: F, FRACOS, APOS, PRECOS, BICHOS, MS_MAX, POLVORA, bichos, bicho, poeBicho, morre, hostil, GENTE, normToken, porToken, traumasQueVem, chanceTrauma, novoBicho, porBichos, golpe, turnoDosBichos, ouvinte, INV, RECEITAS, espacos, ocupa, tamanho, cabe, tirarItem, receitasDe, juntarItens, CHAVES, locksDe, alcance, trancar, destrancar, chavesPerdidas, reporChave, sortearTranca, ARMAS, ABRE, FARTURA, ACHADOS, ITENS, PILHA_MAX, armaPor, nomeItem, ganharArma, pegarItem, usarItem, passarItem, custoLuz, recuar, espalhar, PODERES, OBJETIVOS, ESCUTA_MAX, ESCUTA_VOLTA, normArma, atirar, recarregar, vida, bpm, medoAuto,
    chave, lim, txt, novoId, sorte, perigo, epoca, normCfg, normFicha, gastos, rolar, passou, mudarMedo, turnoDeCrise, tirarCrise, fraseApaga, paraVoce, acalmar, fimDoCaso, nivel, distancia, comodoEm, barulho, silencio, aproximar, lugaresDe, gerarCena, trocarComodo, publicar, sugerir, cenaVazia, casoVazio, montarCaso, conferir, gerarMapa, publicarMapa };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else (root.TC = root.TC || {}).terror = API;
})(typeof window !== 'undefined' ? window : globalThis);
