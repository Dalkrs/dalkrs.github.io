/* ---------------------------------------------------------------
   10e3. O TAMBOR DA TENSÃO (lote 529, pedido do Dalmo: "deixa a batidinha de tambores durando até ser definido se quem vai receber
   o dano ou não"). O tambor bate, cada vez mais perto, e se cala na hora em que a mesa fica sabendo.
   · Sozinho, em cada aparelho: enquanto um golpe em aberto está na cena (o duelo final, um só corte, o choque, o rebater e o blaster
     que alguém segura). Nada a mandar: a cena já diz.
   · Tensao.abre() / fecha(id): a pergunta da disputa, antes de um golpe com retrato ou do último suspiro. Só o mestre sabe dela, então
     ele avisa a mesa (g: 'tensao', n: 1 ou 0) e repete a cada 6 s; sem notícia por 15 s, o tambor para sozinho.
   · O veredito dos dados na tela cala o tambor. Se ainda falta decidir (outra pessoa, o choque que segue), ele volta.
   --------------------------------------------------------------- */
const Tensao = (() => {
  const ABERTO = { duelo: 1, umcorte: 1, choque: 1, rebate: 1 }, meus = new Map(), fora = new Map(), LIM = 300000; let desde = 0, prox = 0, forte = 0, cena = '';
  const avisa = (id, n) => { try { Nuvem.golpeEsp({ g: 'tensao', nm: id, n }); } catch (e) { /* sem mesa */ } };
  const naTela = () => UI.modalOpen() || !!(Ataque.conf && Ataque.conf());
  function abre() { const id = uid('tn'), t = Date.now(); meus.set(id, { cena: Store.S.current, t, av: t, viu: t }); avisa(id, 1); return id; }
  function fecha(id) { if (meus.delete(id)) avisa(id, 0); }
  function chegou(p) { const id = String(p.nm || '').slice(0, 40); if (!id) return; if (p.n) { if (fora.size < 20) fora.set(id, Date.now()); } else fora.delete(id); }
  const naCena = () => GolpeEsp.gps().some(g => ABERTO[g.k] || (g.k === 'blaster' && g.d));
  function aberto() {
    const t = Date.now();
    for (const [id, m] of meus) { if (naTela()) m.viu = t; if (m.cena !== Store.S.current || t - m.viu > 4000 || t - m.t > LIM) fecha(id); else if (t - m.av > 6000) { m.av = t; avisa(id, 1); } }
    for (const [id, v] of fora) if (t - v > 15000) fora.delete(id);
    return meus.size > 0 || fora.size > 0 || naCena();
  }
  /* (lote 530) o raio que não para: enquanto o blaster ou o choque estão na cena, em todos os aparelhos */
  function raios() {
    const l = GolpeEsp.gps().filter(g => g.k === 'blaster' || g.k === 'choque').slice(0, 2), tor = (Store.scene().tors || []).slice(0, 1), on = new Set(l.map(g => 'raio' + g.id).concat(tor.map(v => 'tor' + v.id))), acu = Store.scene().tokens.filter(t => t.acu && (isGM() || !t.hidden)).slice(0, 1); for (const t of acu) { on.add('acu' + t.id); Sons.segue('acu' + t.id, 'ventolaco', { vol: 0.16 + t.acu.f * 0.1, vel: 0.62 + t.acu.f * 0.1 }); }      // (lote 568)
    for (const v of tor) Sons.segue('tor' + v.id, 'ventolaco', { vol: 0.55, vel: { fogo: 0.82, gelo: 1.12, raio: 1.05 }[v.el] || 0.94 });      // (lote 531)
    for (const g of l) Sons.segue('raio' + g.id, 'raiolaco', { vol: g.k === 'choque' || g.d ? 0.7 : 0.55, vel: g.k === 'choque' ? 1.12 : g.r >= 5 ? 0.84 : 0.96 }); for (const k of [...Sons.lacos.keys()]) if (!on.has(k)) Sons.para(k);
  }
  function passo() {
    if (!Store.S || !Store.scene()) return; const t = performance.now(); if (cena !== Store.S.current) { cena = Store.S.current; fora.clear(); desde = 0; }
    if (!aberto()) { desde = 0; return; }
    if (Ataque.decidido()) { prox = t + 1100; return; }      // saiu nos dados: silêncio
    if (!desde) { desde = t; prox = Math.max(prox, t + 500); forte = 0; } if (t < prox - 120) return;
    const s = (t - desde) / 1000, k = Math.min(1, s / 22), em = Math.max(0, prox - t), passoMs = 1500 - 650 * k, v = s > 60 ? 0.35 : 0.5 + 0.4 * k;      // depois de um minuto, baixinho, para dar para conversar
    Sons.tocar('tambor', { em, vol: v, vel: 0.86 }); Sons.tocar('tambor', { em: em + 230, vol: v * 0.45, vel: 0.98 }); if (forte++ % 4 === 3) Sons.tocar('coracao', { em: em + passoMs * 0.55, vol: v * 0.8 });
    prox = Math.max(t, prox) + passoMs;
  }
  setInterval(() => { try { if (Store.S && Store.scene()) raios(); passo(); } catch (e) { /* a cena ainda não abriu */ } }, 100);
  return { abre, fecha, chegou, aberto };
})();
