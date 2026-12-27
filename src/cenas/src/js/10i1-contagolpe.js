/* (lote 507) O QUE CADA HABILIDADE FEZ — para a Balança das Fichas (TC.balanca): o dano, a cura e os abates, somados por
   personagem, por sessão e por habilidade, no documento fichas:balanca. Só o aparelho do mestre conta (é ele que aplica o
   dano), só de quem tem ficha de jogador, e grava de uma vez, uns segundos depois do último golpe. O golpe de uma
   invocação conta para a habilidade que a chamou (t.inv.h e t.inv.pc). */
const ContaGolpe = (() => {
  const DOC = 'fichas:balanca';
  let fila = [], tm = 0;
  // de quem é: → { pc, h } ou null
  function dono(t, hid) {
    if (!t) return null;
    if (t.inv && t.inv.h && t.inv.pc) return { pc: t.inv.pc, h: t.inv.h };
    const m = /^(?:ed|od):(.+)$/.exec(String(hid || '')), l = t.char && typeof Fichas !== 'undefined' && Fichas.get ? Fichas.get(t.char) : null;
    return m && l && l.dono_id ? { pc: t.char, h: m[1] } : null;
  }
  function conta(t, hid, d, c, k) {
    try {
      if (!isGM() || !window.TC || !TC.balanca) return false;
      const q = dono(t, hid); if (!q || !((d || 0) + (c || 0) > 0)) return false;
      fila.push(Object.assign(q, { d: d || 0, c: c || 0, k: !!k, em: Date.now() })); clearTimeout(tm); tm = setTimeout(gravar, 5000); return true;
    } catch (e) { return false; }      // (contar é um extra: nunca atrapalha o golpe)
  }
  function gravar() {
    clearTimeout(tm); if (!fila.length) return false;
    const T = window.TC && TC.ponte, D = T && T.estado && T.estado.mesa && window.TC.dados ? TC.dados.col('documentos') : null; if (!D) { fila = []; return false; }
    const l = D.pegar(DOC); let dados = l && !l.apagado ? l.dados : null; for (const x of fila) dados = TC.balanca.somaGolpe(dados, x); fila = [];
    D.gravar(DOC, { vis: 'mesa', dados }); return true;
  }
  return { conta, dono, gravar, fila: () => fila };
})();
