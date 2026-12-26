/* ---------------------------------------------------------------
   10c. LUTA — as telas de combate (as contas ficam em 07e-combate.js)
   - F ........ a janelinha de atributos do token: rola com a regra da fixa e mostra o resultado;
   - a iniciativa de cada turno de quem joga mais de uma vez por rodada (painel do token);
   - C ........ a disputa entre dois tokens (ou contra um valor avulso);
   - o grupo .. cria de uma vez os tokens de um grupo de personagens das Fichas;
   - o ataque . dano com defesa: o mestre escolhe a defesa que desconta, quem defende pode rolar,
                a janela mostra o que vai acontecer e nada muda antes de "Aplicar";
   - o painel de uma área de terreno.
   Nada aqui age sozinho: toda mudança na cena passa por um botão e vira um passo de desfazer.
   --------------------------------------------------------------- */
const Luta = (() => {
  const K = UI.kit;
  const { field, inNum, inSelect, toggle, seg, btn, iconBtn, sec, note, tokenAvatar } = K;
  const toast = (t, o) => UI.toast(t, o);
  const ponte = () => (window.TC && window.TC.ponte) || null;
  /* A casca do site (a página de fora) pode ser de antes desta atualização — se a pessoa ainda não a recarregou e só
     agora abriu as Cenas. Aí ela não conhece a disputa nem a defesa: a rolagem aparece aqui, mas não chega à mesa
     ao vivo. Avisamos uma vez, dizendo o que fazer. */
  let avisouVelha = false;
  function mesaEntende() {
    const P = ponte();
    if (!P || !P.estado || !P.estado.mesa || P.estado.v >= 2) return true;
    if (!avisouVelha) { avisouVelha = true; UI.toast('O resultado apareceu aqui, mas não foi para a mesa ao vivo: o site foi atualizado. Recarregue a página quando puder.', { long: true }); }
    return false;
  }
  const int = (v, pad) => { const n = Math.round(parseFloat(String(v == null ? '' : v).replace(',', '.'))); return isFinite(n) ? n : pad; };
  // o rótulo curto de um atributo, como na ficha ("FOR", "DEF F")
  const rot = k => { const R = window.TC && window.TC.rules, d = R && R.DEFESAS ? R.DEFESAS.find(x => x.k === k) : null; return (d && d.rot) || k; };

  /* ================= A fixa de agora =================
     Para cada token, a fixa que os campos "Fixando" mostram: a que o mestre digitou por último (lembrada enquanto a
     página está aberta); sem isso, a da ficha. */
  const fixaMem = new Map();
  function fixaAtual(t) {
    if (fixaMem.has(t.id)) return fixaMem.get(t.id);
    return Fichas.ligado(t) ? Fichas.fixaPadrao(t) : 0;
  }
  function guardarFixa(t, v) {
    if (fixaMem.size > 400) fixaMem.clear();
    fixaMem.set(t.id, clamp(int(v, 0), 0, 99999));
  }

  /* No painel do token (seção Turnos): a iniciativa de cada turno, para quem joga mais de uma vez por rodada — um
     chefe com 1d20 + 6 no primeiro turno, 1d20 + 4 no segundo, 1d20 + 0 no terceiro. Vazio: a iniciativa de sempre. */
  function inisBox(t) {
    const n = clampTurns(t.turns);
    if (n < 2) return null;
    const cur = cleanInis(t.inis), base = clampIni(t.ini);
    const set = (i, v) => {
      const f = [];
      for (let k = 0; k < Math.max(n, cur.length); k++) f.push(k === i ? v : cur[k] == null ? null : cur[k]);
      Store.tx('Iniciativa de cada turno', () => Store.upd('tokens', t.id, { inis: cleanInis(f) }));
    };
    return [
      h('div', { class: 'field stack', id: 'tk-inis' }, h('span', { class: 'lb', text: 'Iniciativa de cada turno (1d20 + …)' }),
        h('div', { class: 'fixas' }, Array.from({ length: n }, (_, i) => h('label', { class: 'fixa-t' }, h('span', { text: `${i + 1}º` }),
          h('input', { id: `tk-ini-${i + 1}`, type: 'number', class: 'in num cnt', min: -99, max: 99, step: 1, value: cur[i] == null ? '' : cur[i], placeholder: String(base),
            'aria-label': `Iniciativa do ${i + 1}º turno`, title: `Bônus de iniciativa do ${i + 1}º turno da rodada: rola 1d20 + este valor. Vazio: o de sempre (${base}).`,
            onchange: e => { const raw = String(e.target.value).trim(); set(i, raw === '' ? null : clampIni(int(raw, 0))); } }))))),
      note(`Cada turno rola a própria iniciativa: 1d20 + o valor dele. Vazio: a iniciativa de sempre (${base >= 0 ? '+' : ''}${base}).`),
    ];
  }

  /* ================= F: a janelinha de atributos =================
     Abre ao lado do token (o que está sob o cursor; senão, o único selecionado) e fica aberta até fechar: Esc, F de
     novo, o × ou um clique fora. Com ficha: um botão por atributo, com o valor de agora. Sem ficha: um valor
     digitado. Tudo com a regra da fixa; a rolagem vai para a mesa ao vivo como as outras. */
  let pop = null;                        // { el, tokId, res, grid, fx, chips, out, valor }
  /* (lote 140) As caixinhas de Vantagem e Desvantagem. (lote 349) Cada uma marca sozinha; as duas marcadas se anulam
     (o valor fica 2 e a rolagem sai normal). mudar(1 | -1 | 2 | 0). travado: só mostra. */
  function vantBox(idp, v, mudar, curto, travado) {
    const tem = k => v === k || v === 2;
    const mk = (k, rotulo, rc) => h('label', { class: 'vant-c' + (tem(k) ? ' on' : '') + (v === 2 ? ' anula' : ''), title: k > 0 ? 'Vantagem: rola duas vezes e fica com o maior' : 'Desvantagem: rola duas vezes e fica com o menor' },
      h('input', { type: 'checkbox', class: 'ck', id: `${idp}-${k > 0 ? 'vant' : 'desv'}`, checked: tem(k), disabled: !!travado, 'aria-label': rotulo,
        onchange: e => { const va = k > 0 ? e.target.checked : tem(1), de = k < 0 ? e.target.checked : tem(-1); mudar(va && de ? 2 : va ? 1 : de ? -1 : 0); } }), h('span', { text: curto ? rc : rotulo }));
    return h('div', { class: 'vant' + (curto ? ' curto' : ''), id: idp + '-vd', role: 'group', 'aria-label': 'Vantagem ou desvantagem' }, mk(1, 'Vantagem', 'Vant.'), mk(-1, 'Desvantagem', 'Desv.'),
      v === 2 ? h('span', { class: 'vant-anula', text: curto ? 'se anulam' : 'as duas se anulam: rola normal' }) : null);
  }
  const valorMem = new Map();            // token sem ficha: o último valor rolado por ele
  function modoDoF(t) {
    if (!t) return null;
    if (Fichas.ligado(t)) return Fichas.podeRolar(t) ? 'ficha' : null;      // (lote 29: ou o inimigo do Bestiário)
    if (isGM()) return 'avulso';
    return ownsTok(t) && !t.char ? 'avulso' : null;
  }
  const podeAtributos = t => !!modoDoF(t);
  function alvoDoF() {
    const hit = App.mouse.inside ? Tools.hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null;
    if (hit) return Store.get('tokens', hit.id) || null;
    const sel = selOf('tokens');
    return sel.length === 1 ? sel[0] : null;
  }
  function fecharPop() { if (pop) { pop.el.remove(); pop = null; } }
  function atributos(tokArg) {
    const t = tokArg || alvoDoF();
    if (pop && !tokArg && (!t || t.id === pop.tokId)) { fecharPop(); return; }       // F de novo fecha
    if (!t) { toast('Para rolar um atributo, passe o mouse sobre um token (ou selecione um) e aperte F.'); return; }
    if (!tokShown(t, Store.scene())) return;
    if (!modoDoF(t)) { toast(isGM() ? 'Não dá para rolar por este token.' : 'Você rola pelos tokens do seu personagem.'); return; }
    abrirPop(t);
  }
  function lerFixaDoPop() { return clamp(int(pop.fx.value, 0), 0, 99999); }
  // os bônus "só nesta rolagem": no atributo (antes de rolar: muda o dado) e no resultado. Voltam a zero depois de rolar.
  const lerMaisDoPop = () => ({ atr: clamp(int(pop.ma.value, 0), -999, 999), res: clamp(int(pop.mr.value, 0), -999, 999) });
  const sinalN = n => (n < 0 ? '−' : '+') + Math.abs(n);
  const maisDet = r => (r.ma ? ' · ' + sinalN(r.ma) + ' no atributo' : '') + (r.mr ? ' · ' + sinalN(r.mr) + ' no resultado' : '');
  function rolarDoPop(k) {
    const t = pop ? Store.get('tokens', pop.tokId) : null;
    if (!t) { fecharPop(); return; }
    const fixa = lerFixaDoPop(), mais = lerMaisDoPop(), vant = vantDe(t.id);
    let r, nome;
    if (k === '@valor') {
      const v = clamp(int(pop.valor.value, 0), 0, 100000);
      valorMem.set(t.id, v);
      r = Combate.rolarFixa(v + mais.atr, fixa, vant); nome = 'Valor ' + v;
      if (typeof Especial !== 'undefined') r = Especial.noDado(t.id, r);      // (lote 322) a premonição
      if (r.ok) r = Object.assign({}, r, { base: v, ma: mais.atr, mr: mais.res, total: r.total + mais.res });
      if (r.ok && Ext.roll) { try { Ext.roll({ kind: 'atributo', name: t.name, tokenId: t.id, attr: '', attrNome: 'valor avulso', atributo: r.atributo, fixa: r.fixa, d: r.dieValue, total: r.total, base: r.base, ma: r.ma, mr: r.mr, ...vantDaMesa(r) }); } catch (e) { console.error(e); } }
    } else { r = Fichas.rolar(t, k, fixa, mais, null, vant); nome = r.nome || k; }
    pop.res = r.ok ? { ok: true, total: r.total, txt: nome, det: Combate.comoSaiu(r) + maisDet(r) } : { ok: false, txt: r.error };
    if (r.ok) { pop.ma.value = ''; pop.mr.value = ''; pop.relSomado = false; }
    pintarPop();
  }
  /* ================= (lote 28) Atacar com mana (Imbuído de Mana) =================
     Com mana na barra que o mestre escolheu: rola a Canalização Mágica e gasta o custo fixo (a barra muda num passo de
     desfazer; a rolagem vai para a mesa como as outras). Sem mana: rola com o atributo normal do ataque e avisa. Num
     token sem ficha, os dois valores são os digitados na janela da condição. → { r, tem, custo, barra } ou null */
  const MANA_ATR = [['FOR', 'Força'], ['DES', 'Destreza'], ['AGI', 'Agilidade'], ['VIT', 'Vitalidade'], ['CAN', 'Canalização Mágica']];
  const nomeAtrMana = k => (MANA_ATR.find(x => x[0] === k) || MANA_ATR[0])[1];
  function manaDe(t) {
    const ci = (t && t.cinfo && t.cinfo.imbuidoMana) || {};
    const custo = Math.max(1, Math.round(Number(ci.custo) || 1)), atr = MANA_ATR.some(x => x[0] === ci.atr) ? ci.atr : 'FOR';
    const i = t ? t.bars.findIndex(b => b.on && b.n === ci.barra) : -1;
    return { custo, atr, barra: ci.barra || '', i, b: i >= 0 ? t.bars[i] : null, can: Math.round(Number(ci.can) || 0), val: Math.round(Number(ci.val) || 0) };
  }
  const podeMana = t => !!t && t.conds.includes('imbuidoMana') && !!modoDoF(t);
  function rolarAvulso(t, v, nome, fixa) {
    const r0 = Combate.rolarFixa(v, fixa);
    if (!r0.ok) return r0;
    const r = Object.assign({}, r0, { base: v, nome });
    if (Ext.roll) { try { Ext.roll({ kind: 'atributo', name: t.name, tokenId: t.id, attr: '', attrNome: nome, atributo: r.atributo, fixa: r.fixa, d: r.dieValue, total: r.total, base: r.base }); } catch (e) { console.error(e); } }
    return r;
  }
  function atacarComMana(t0) {
    const t = t0 && Store.get('tokens', t0.id);
    if (!t || !t.conds.includes('imbuidoMana')) return null;
    const modo = modoDoF(t);
    if (!modo) { toast(isGM() ? 'Não dá para rolar por este token.' : 'Você ataca pelos tokens do seu personagem.'); return null; }
    const m = manaDe(t);
    if (!m.b) { toast(`A barra que paga a mana${m.barra ? ' (' + m.barra + ')' : ''} não está em ${tokName(t)}: escolha outra em Imbuído de Mana.`, { long: true, key: 'mana-' + t.id }); return null; }
    const tem = m.b.v >= m.custo, fixa = fixaAtual(t), k = tem ? 'CAN' : m.atr;
    let r;
    if (modo === 'ficha') { r = Fichas.rolar(t, k, fixa); if (r.ok) r.nome = r.nome || nomeAtrMana(k); }
    else {
      const v = tem ? m.can : m.val;
      if (!(v > 0)) { toast(`Falta o valor de ${tem ? 'Canalização Mágica' : nomeAtrMana(m.atr)} de ${tokName(t)} (o token não tem ficha): ponha em Imbuído de Mana.`, { long: true, key: 'mana-' + t.id }); return null; }
      r = rolarAvulso(t, v, nomeAtrMana(k), fixa);
    }
    if (!r.ok) { toast(r.error, { key: 'mana-' + t.id }); return null; }
    mesaEntende();
    const como = r.nome + ' · ' + Combate.comoSaiu(r);
    if (tem) {
      const fica = m.b.v - m.custo;
      Act.barSet(t, m.i, String(fica));
      toast(`${tokName(t)} atacou com mana: ${r.total} (${como}). Gastou ${fmt(m.custo)} de ${m.b.n}: fica ${fmtV(fica)}.`, { action: 'Desfazer', run: Tools.undo, long: true, key: 'mana-' + t.id });
    } else toast(`Sem mana: ${m.b.n} está em ${fmtV(m.b.v)} e o ataque custa ${fmt(m.custo)}. ${tokName(t)} rolou com ${nomeAtrMana(m.atr)}: ${r.total} (${Combate.comoSaiu(r)}).`, { long: true, key: 'mana-' + t.id });
    if (pop && pop.tokId === t.id) { pop.res = { ok: true, total: r.total, txt: tem ? 'Ataque com mana' : 'Sem mana: ' + nomeAtrMana(m.atr), det: como }; pintarPop(); }
    return { r, tem, custo: m.custo, barra: m.b.n };
  }
  // o botão (no painel do token e na janelinha F): "Atacar com mana · 2 de Mana", ou o aviso de que não há mana
  function botaoMana(t, id) {
    if (!podeMana(t)) return null;
    const m = manaDe(t), tem = !!m.b && m.b.v >= m.custo;
    return h('button', { type: 'button', class: 'btn mana-b' + (tem ? ' primary' : ' sem'), id: id || 'tk-mana',
      title: !m.b ? 'Escolha a barra que paga a mana em Imbuído de Mana' : tem ? `Rola Canalização Mágica e gasta ${fmt(m.custo)} de ${m.b.n} (tem ${fmtV(m.b.v)})` : `Sem mana (${m.b.n} em ${fmtV(m.b.v)}, custa ${fmt(m.custo)}): rola com ${nomeAtrMana(m.atr)} e avisa`,
      onclick: () => atacarComMana(t) },
    icon('c_imbuidoMana', 15), h('span', { text: 'Atacar com mana' }), h('small', { class: 'mana-c', text: m.b ? `${fmt(m.custo)} de ${m.b.n}` + (tem ? '' : ' · sem mana') : 'sem barra' }));
  }
  function pintarPop() {
    if (!pop) return;
    const sc = Store.scene(), t = Store.get('tokens', pop.tokId), modo = t ? modoDoF(t) : null;
    if (!t || !modo || !tokShown(t, sc)) { fecharPop(); return; }
    const a = document.activeElement, fid = a && a.id && pop.el.contains(a) ? a.id : null;
    pop.nome.textContent = tokName(t);
    pintarRelevo(t, sc);
    const bm = botaoMana(t, 'fp-mana');
    pop.mana.replaceChildren(...(bm ? [bm] : [])); pop.mana.hidden = !bm;
    // (lote 161) as armas à distância equipadas: Disparar (gasta 1, o dano fixo vai para a mesa) e Recarregar
    { const ad = modo === 'ficha' && Fichas.armasDist ? Fichas.armasDist(t) : [];
      pop.dist.hidden = !ad.length;
      pop.dist.replaceChildren(...ad.map(a => { const T = a.d.tipo, vazio = !a.d.bal;
        return h('div', { class: 'pop-dist-l', 'data-arma': a.id },
          h('span', { class: 'pop-dist-n', title: T.nome + ' · dano fixo ' + a.tiro.texto }, h('b', { text: a.nome }), h('small', { text: T.tiro + ' ' + a.d.bal + '/' + a.d.cap + ' · ' + T.pente + ' ' + a.d.pen })),
          h('button', { type: 'button', class: 'btn small primary', id: 'fp-tiro-' + a.id, disabled: vazio, title: vazio ? (a.d.pen ? 'Sem ' + T.tiro.toLowerCase() + ': recarregue.' : 'Acabou a munição.') : 'Gasta 1 e manda o dano (' + a.tiro.texto + ') para a mesa', onclick: () => { if (typeof Ataque !== 'undefined') { const ar = Ataque.armasDe(t).find(x => x.id === a.id); if (ar) { fecharPop(); Ataque.escolher(t, ar); return; } } usarMunicao(t, a.id, 'disparar'); } }, h('span', { text: 'Disparar · ' + a.tiro.texto })),
          h('button', { type: 'button', class: 'btn small', id: 'fp-recarga-' + a.id, disabled: !a.d.pen || a.d.bal >= a.d.cap, title: a.d.bal >= a.d.cap ? 'Já está cheia.' : !a.d.pen ? 'Não há ' + T.umPente + '.' : 'Gasta 1 ' + T.umPente + ' e enche (' + a.d.cap + ')', onclick: () => usarMunicao(t, a.id, 'recarregar') }, h('span', { text: 'Recarregar' })));
      })); }
    if (document.activeElement !== pop.fx) pop.fx.value = fixaAtual(t);
    { const vd = vantBox('fp', vantDe(t.id), v => { guardarVant(t.id, v); pintarPop(); }); pop.vt.replaceChildren(...vd.childNodes); pop.vt.classList.toggle('tem', !!vantDe(t.id)); }      // (lote 140)
    const fixa = lerFixaDoPop(), mais = lerMaisDoPop();
    pop.ma.classList.toggle('tem', !!mais.atr); pop.mr.classList.toggle('tem', !!mais.res);
    const com = v => Math.max(0, v + mais.atr), res = mais.res ? ' ' + sinalN(mais.res).replace(/^([+−])/, '$1 ') : '';
    const como = v0 => { const v = com(v0), f = Math.min(fixa, v); return v < 1 ? 'nada a rolar' : f >= v ? 'fixa total: ' + v + res : '1d' + (v - f) + (f ? ' + ' + f : '') + res; };
    if (modo === 'ficha') {
      pop.grid.className = 'pop-g';
      pop.grid.replaceChildren(...Fichas.rolaveis(t).map(([k, nome, v]) => h('button', { type: 'button', class: 'pop-b', id: 'fp-' + k, 'data-k': k, disabled: com(v) < 1, title: `${nome} ${v}: ${como(v)}`, 'aria-label': `Rolar ${nome}, ${v}: ${como(v)}`, onclick: () => rolarDoPop(k) },
        h('small', { text: rot(k) }), h('b', { text: String(v) }))));
    } else {
      // (o campo do valor é feito uma vez só: redesenhar tiraria o foco de quem está digitando)
      if (!pop.valor) {
        pop.valor = h('input', { id: 'fp-valor', type: 'number', class: 'in num', min: 1, max: 100000, step: 1, value: valorMem.has(t.id) ? valorMem.get(t.id) : 40, 'aria-label': 'Valor a rolar',
          oninput: () => pintarPop(), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); rolarDoPop('@valor'); } } });
        pop.grid.className = 'pop-v';
        pop.grid.replaceChildren(h('label', { class: 'pop-l', for: 'fp-valor', text: 'Valor' }), pop.valor, btn('Rolar', () => rolarDoPop('@valor'), { icon: 'die', kind: 'primary', id: 'fp-rolar' }));
      }
      const v = clamp(int(pop.valor.value, 0), 0, 100000);
      const b = pop.grid.querySelector('#fp-rolar');
      b.title = 'Rola ' + como(v); b.disabled = com(v) < 1;
    }
    const r = pop.res;
    pop.out.hidden = !r;
    pop.out.className = 'pop-r' + (r && !r.ok ? ' erro' : '');
    pop.out.replaceChildren(...(r ? (r.ok ? [h('b', { class: 'pop-tot', id: 'fp-total', text: String(r.total) }), h('span', { text: r.txt }), h('small', { text: r.det })] : [h('span', { text: r.txt })]) : []));
    if (fid && fid !== 'fp-fixa' && fid !== 'fp-valor' && fid !== 'fp-ma' && fid !== 'fp-mr') { const n = document.getElementById(fid); if (n && !n.disabled) n.focus({ preventScroll: true }); else pop.el.focus({ preventScroll: true }); }
  }
  // (lote 161) disparar ou recarregar pela janelinha F
  function usarMunicao(t, id, op) {
    const r = Fichas.municao(t, id, op);
    if (!r.ok) { toast(r.error, { key: 'tiro-' + t.id }); return; }
    const T = r.d.tipo, resta = r.d.bal ? 'restam ' + r.d.bal + ' ' + (r.d.bal === 1 ? T.um : T.tiro.toLowerCase()) : r.d.pen ? 'vazia: recarregue' : 'acabou a munição';
    if (op === 'recarregar' && pop && pop.tokId === t.id) pop.res = null;
    if (op === 'recarregar' && typeof Ataque !== 'undefined') Ataque.recarregou(t, r.d);      // (lote 318) o pente enchendo
    if (op === 'recarregar') toast(`${r.nome} recarregada: ${T.tiro.toLowerCase()} ${r.d.bal}/${r.d.cap}, ${T.pente.toLowerCase()} ${r.d.pen}.`, { action: 'Desfazer', run: () => { r.desfazer(); if (pop) pintarPop(); }, key: 'tiro-' + t.id });
    else {
      toast(`${tokName(t)} disparou ${r.nome}: dano ${r.tiro.texto} (${resta}).`, { action: 'Desfazer', run: () => { r.desfazer(); if (pop) pintarPop(); }, long: true, key: 'tiro-' + t.id });
      if (pop && pop.tokId === t.id) pop.res = { ok: true, total: r.tiro.dp, txt: 'Disparo · ' + r.nome, det: 'Dano fixo ' + r.tiro.texto + ' · ' + resta };
    }
    if (pop) pintarPop();
  }
  /* (lote 18) De cima ou de baixo: com o alvo da mira de quem está olhando (o primeiro), a janelinha diz a vantagem da
     altura e oferece somar o bônus no atributo, só nesta rolagem. Nada entra sozinho. */
  function alvoDaMira(t, sc) {
    const eu = isGM() ? 'gm' : App.viewer, ids = (sc.targets || []).filter(x => x && x.by === eu && x.t !== t.id).map(x => x.t);
    for (const id of ids) { const a = Store.get('tokens', id); if (a && tokShown(a, sc)) return a; }
    return null;
  }
  function pintarRelevo(t, sc) {
    if (!pop || !pop.rel) return;
    const alvo = alvoDaMira(t, sc), v = alvo ? Relevo.vantagem(sc, t, alvo) : null;
    pop.rel.hidden = !v;
    if (!v) { pop.rel.replaceChildren(); return; }
    const txt = 'Mirando ' + tokName(alvo) + (v.lado === 'cima' ? ', de cima: ' : ', de baixo: ') + sinalN(v.v) + ' no atributo';
    pop.rel.replaceChildren(h('span', { text: txt }), btn(pop.relSomado ? 'Somado' : 'Somar', () => {
      if (!pop || pop.relSomado) return;
      pop.ma.value = String(clamp(int(pop.ma.value, 0) + v.v, -999, 999)); pop.relSomado = true; pintarPop();
    }, { id: 'fp-rel-somar', disabled: pop.relSomado, title: 'Soma ' + sinalN(v.v) + ' no campo “+ atrib.”, só nesta rolagem (a regra do relevo)' }));
  }
  function abrirPop(t) {
    fecharPop(); fecharEquip(); UI.closeMenus();
    const fx = h('input', { id: 'fp-fixa', type: 'number', class: 'in num', min: 0, max: 99999, step: 1, value: fixaAtual(t), 'aria-label': 'Quanto fixar', title: 'Regra da fixa: rola um dado de (atributo − fixa) lados e soma a fixa',
      oninput: () => { const cur = pop && Store.get('tokens', pop.tokId); if (cur) { guardarFixa(cur, fx.value); pintarPop(); } },
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); fx.blur(); pop.el.focus({ preventScroll: true }); } } });
    const nome = h('strong', { class: 'pop-n' }), grid = h('div', { class: 'pop-g' }), out = h('div', { class: 'pop-r', id: 'fp-res', role: 'status', hidden: true });
    // os bônus só desta rolagem (vazios; voltam a ficar vazios depois de rolar)
    const campoMais = (id, rotulo, dica) => h('input', { id, type: 'number', class: 'in num', min: -999, max: 999, step: 1, placeholder: '0', 'aria-label': rotulo, title: dica,
      oninput: () => pintarPop(), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); pop.el.focus({ preventScroll: true }); } } });
    const ma = campoMais('fp-ma', 'Bônus no atributo, só nesta rolagem', 'Soma no atributo antes de rolar (muda o dado: atributo 40 com +5, fixando 15, rola 1d30 + 15)');
    const mr = campoMais('fp-mr', 'Bônus no resultado, só nesta rolagem', 'Soma no resultado, depois de rolar');
    // (lote 18) o relevo: mirando alguém mais baixo (ou mais alto), a sugestão de somar o bônus da tabela
    const rel = h('div', { class: 'pop-rel', id: 'fp-rel', hidden: true });
    const mana = h('div', { class: 'pop-mana', id: 'fp-mana-w', hidden: true });        // (lote 28) Imbuído de Mana
    const dist = h('div', { class: 'pop-dist', id: 'fp-dist', hidden: true });          // (lote 161) as armas à distância
    const vt = h('div', { class: 'vant pop-vt', id: 'fp-vd', role: 'group', 'aria-label': 'Vantagem ou desvantagem (fica marcada neste token até desmarcar)' });      // (lote 140)
    const el = h('div', { class: 'pop', id: 'fpop', role: 'dialog', 'aria-label': 'Rolar atributo de ' + tokName(t), tabindex: '-1' },
      h('div', { class: 'pop-h' }, tokenAvatar(t, 26), nome, iconBtn('x', 'Fechar (Esc ou F)', fecharPop, { size: 15, id: 'fp-x' })),
      h('div', { class: 'pop-f' }, h('label', { class: 'pop-l', for: 'fp-fixa', text: 'Fixando' }), fx),
      h('div', { class: 'pop-m', role: 'group', 'aria-label': 'Bônus só nesta rolagem', title: 'Valem só para a próxima rolagem' },
        h('span', { class: 'pop-l', text: 'Só nesta' }), h('label', { class: 'pop-l', for: 'fp-ma', text: '+ atrib.' }), ma, h('label', { class: 'pop-l', for: 'fp-mr', text: '+ result.' }), mr),
      vt, rel, mana, dist, grid, out);
    K.layer.append(el);
    pop = { el, tokId: t.id, res: null, grid, fx, out, nome, valor: null, ma, mr, rel, mana, dist, vt, relSomado: false };
    pintarPop();
    if (!pop) return;
    // ao lado do token (à direita; se não couber, à esquerda), sem sair da tela — e ali fica, mesmo que o mapa ande
    const sc = Store.scene(), r = Render.cv.getBoundingClientRect(), [sx, sy] = Render.toScreen(t.x, t.y), lado = t.size * sc.cell * App.view.z;
    const w = el.offsetWidth, hh = el.offsetHeight;
    let left = r.left + sx + lado + 14;
    if (left + w > window.innerWidth - 8) left = r.left + sx - w - 14;
    el.style.left = clamp(left, 8, Math.max(8, window.innerWidth - w - 8)) + 'px';
    el.style.top = clamp(r.top + sy - 6, 8, Math.max(8, window.innerHeight - hh - 8)) + 'px';
    el.focus({ preventScroll: true });
  }
  /* ================= E: os equipamentos do token (lote 6) =================
     Abre ao lado do token (o sob o cursor; senão, o único selecionado), como o F: um cartão por item da ficha, com a
     chave de equipado, o nome e só o que o item soma. Um clique equipa ou guarda; dos itens do mesmo grupo de troca,
     um só fica equipado (equipar um guarda os outros). Grava na ficha, com Desfazer. Fecha com Esc, E de novo, o × ou
     um clique fora. O mestre mexe em qualquer token ligado a uma ficha; o jogador, no token do personagem dele. */
  let epop = null;                       // { el, tokId, lista, nome }
  function fecharEquip() { if (epop) { epop.el.remove(); epop = null; } }
  function equipamentos(tokArg) {
    const t = tokArg || alvoDoF();
    if (epop && !tokArg && (!t || t.id === epop.tokId)) { fecharEquip(); return; }       // E de novo fecha
    if (!t) { toast('Para ver os equipamentos, passe o mouse sobre um token (ou selecione um) e aperte E.'); return; }
    if (!tokShown(t, Store.scene())) return;
    if (!isGM() && !ownsTok(t)) { toast('Você mexe nos equipamentos do seu personagem.'); return; }
    if (!t.char) { toast('Este token não está ligado a uma ficha: os equipamentos moram na ficha.'); return; }
    if (!Fichas.podeEquipar(t)) { toast(isGM() ? 'A ficha deste token não está aqui.' : 'Você mexe nos equipamentos do seu personagem.'); return; }
    abrirEquip(t);
  }
  const TROCA_I = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>';
  const LIGA_I = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>';
  const GEMA_I = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11l3.5 5.5-9 11.5L3 9z"/><path d="M3 9h18"/></svg>';
  const svgEl = s => { const d = document.createElement('span'); d.className = 'eq-i'; d.innerHTML = s; return d; };
  function pintarEquip() {
    if (!epop) return;
    const t = Store.get('tokens', epop.tokId);
    if (!t || !tokShown(t, Store.scene()) || !Fichas.podeEquipar(t)) { fecharEquip(); return; }
    const a = document.activeElement, fid = a && a.id && epop.el.contains(a) ? a.id : null;
    epop.nome.textContent = tokName(t);
    const lista = Fichas.itens(t);
    // (lote 7) por tipo, como na ficha: um título a cada seção (só quando há mais de uma) e o nível dos itens com níveis
    const variasSecoes = new Set(lista.map(it => it.tipo)).size > 1;
    const botaoDe = it => h('button', { type: 'button', class: 'eq-c' + (it.on ? ' on' : '') + (it.reliquia ? ' rel' : ''), id: 'eq-' + it.id, 'aria-pressed': String(it.on),
      title: (it.on ? 'Equipado: clique para guardar' : 'Guardado: clique para equipar') + (it.troca ? ' (grupo de troca: ' + it.troca + ')' : ''), onclick: () => trocarItem(it) },
      h('span', { class: 'eq-sw', 'aria-hidden': 'true' }),
      h('span', { class: 'eq-t' },
        h('span', { class: 'eq-n' }, h('b', { text: it.nome }), it.nv ? h('span', { class: 'eq-nv', title: 'Nível de agora: ' + it.nv + ' de ' + it.nvs, text: 'Nv ' + it.nv }) : null, it.reliquia ? svgEl(GEMA_I) : null, it.troca ? h('span', { class: 'eq-g' }, svgEl(TROCA_I), h('span', { text: it.troca })) : null),
        h('span', { class: 'eq-b', text: it.bon.length ? it.bon.map(b => b.rot + ' ' + (b.v > 0 ? '+' : '−') + Math.abs(b.v)).join(' · ') : 'sem bônus' }),
        // o complementar, numa linha só dele: "com Espada do Gelo de Selene" (ou "sem efeito", equipado sem o que ele precisa)
        it.req ? h('span', { class: 'eq-req' + (it.on && !it.ativo ? ' falta' : ''), title: (it.on && !it.ativo ? 'Sem efeito: só vale com ' : 'Só funciona com ') + it.req }, svgEl(LIGA_I), h('span', { text: (it.on && !it.ativo ? 'sem efeito · precisa de ' : 'com ') + it.req })) : null));
    const linhas = [];
    lista.forEach((it, i) => {
      if (variasSecoes && (i === 0 || lista[i - 1].tipo !== it.tipo)) linhas.push(h('div', { class: 'eq-sec', role: 'presentation', text: it.sec }));
      linhas.push(botaoDe(it));
    });
    epop.lista.replaceChildren(...(lista.length ? linhas : [h('p', { class: 'muted', text: 'A ficha deste personagem não tem equipamentos.' })]));
    if (fid) { const n = document.getElementById(fid); if (n) n.focus({ preventScroll: true }); }
  }
  function trocarItem(it) {
    const t = epop && Store.get('tokens', epop.tokId);
    if (!t) return;
    const r = Fichas.equipar(t, it.id, !it.on);
    if (!r.ok) { toast(r.error); return; }
    const e = n => (n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]);
    toast(r.texto || (it.on ? `Guardou ${r.item}.` : `Equipou ${r.item}` + (r.guardados.length ? ` no lugar de ${e(r.guardados)}` : '') + '.'),
      { action: 'Desfazer', run: () => { if (r.desfazer()) pintarEquip(); } });
    pintarEquip();
  }
  function abrirEquip(t) {
    fecharEquip(); fecharPop(); UI.closeMenus();
    const nome = h('strong', { class: 'pop-n' }), lista = h('div', { class: 'eq-l', id: 'eq-lista' });
    const el = h('div', { class: 'pop eqpop', id: 'epop', role: 'dialog', 'aria-label': 'Equipamentos de ' + tokName(t), tabindex: '-1' },
      h('div', { class: 'pop-h' }, tokenAvatar(t, 26), nome, iconBtn('x', 'Fechar (Esc ou E)', fecharEquip, { size: 15, id: 'eq-x' })),
      lista, h('p', { class: 'eq-nota', text: 'Um clique equipa ou guarda. Do mesmo grupo de troca, um só fica equipado.' }));
    K.layer.append(el);
    epop = { el, tokId: t.id, lista, nome };
    pintarEquip();
    if (!epop) return;
    const sc = Store.scene(), r = Render.cv.getBoundingClientRect(), [sx, sy] = Render.toScreen(t.x, t.y), lado = t.size * sc.cell * App.view.z;
    const w = el.offsetWidth, hh = el.offsetHeight;
    let left = r.left + sx + lado + 14;
    if (left + w > window.innerWidth - 8) left = r.left + sx - w - 14;
    el.style.left = clamp(left, 8, Math.max(8, window.innerWidth - w - 8)) + 'px';
    el.style.top = clamp(r.top + sy - 6, 8, Math.max(8, window.innerHeight - hh - 8)) + 'px';
    el.focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', e => { if (epop && !epop.el.contains(e.target) && !(e.target.closest && e.target.closest('.toast'))) fecharEquip(); }, true);
  document.addEventListener('keydown', e => {
    if (!epop || e.key !== 'Escape' || UI.modalOpen()) return;
    fecharEquip(); e.stopPropagation(); e.preventDefault();
  }, true);
  // o botão da faixa do token (para quem não usa o teclado): abre e, de novo, fecha
  function alternar(t) { if (pop && t && pop.tokId === t.id) fecharPop(); else atributos(t); }
  document.addEventListener('pointerdown', e => { if (pop && !pop.el.contains(e.target) && !(e.target.closest && e.target.closest('#hud-rolar'))) fecharPop(); }, true);
  document.addEventListener('keydown', e => {
    if (!pop || e.key !== 'Escape' || UI.modalOpen()) return;
    fecharPop(); e.stopPropagation(); e.preventDefault();
  }, true);

  /* ================= C: a disputa =================
     Dois lados, cada um com um token da cena (ou um valor avulso, sem token). Lado com ficha: escolhe o atributo;
     sem ficha: digita o valor. Cada lado rola com a regra da fixa; quem tirar mais vence. O resultado aparece na
     janela e vai para a mesa ao vivo (em segredo, se um dos tokens está oculto ou com o nome escondido). */
  const atrMem = new Map();              // o último atributo usado por cada token numa disputa
  function ladoDe(t) {
    if (!t) return { tok: '', nome: 'NPC', valor: 40, fixa: 0, atr: '', vant: 0 };
    const comFicha = !!(Fichas.ligado(t) && Fichas.podeRolar(t));
    const itens = comFicha ? Fichas.rolaveis(t) : [];
    const atr = comFicha ? (itens.some(x => x[0] === atrMem.get(t.id)) ? atrMem.get(t.id) : itens[0][0]) : '';
    return { tok: t.id, nome: t.name, valor: valorMem.has(t.id) ? valorMem.get(t.id) : 40, fixa: fixaAtual(t), atr, vant: vantDe(t.id) };
  }
  /* (lote 185) o: { aoFechar(res, st) } — a janela Resolver de uma habilidade abre a disputa e volta com o resultado */
  function disputa(toksArg, o = {}) {
    if (!isGM()) { toast('A disputa pelo mapa é do mestre. Na sua ficha, o botão "Disputar" faz o mesmo.'); return; }
    fecharPop();
    const sc = Store.scene(), sel = (toksArg && toksArg.length ? toksArg : selOf('tokens')).slice();
    const hit = App.mouse.inside ? Tools.hitTest(App.mouse, { tokensOnly: true, noProps: true }) : null, sob = hit ? Store.get('tokens', hit.id) : null;
    const a0 = sel[0] || sob || null;
    let b0 = sel.find(t => a0 && t.id !== a0.id) || null;
    if (!b0) { const mira = sc.targets.find(x => x.by === App.viewer && (!a0 || x.t !== a0.id)); if (mira) b0 = Store.get('tokens', mira.t) || null; }
    if (!b0 && sob && a0 && sob.id !== a0.id) b0 = sob;
    // (lote 355) com os dois tokens: a tela nova do confronto (a janela antiga fica para escolher quem disputa)
    if (a0 && b0 && !o.antiga && !o.aoFechar && !App.opt.disputaAntiga && typeof Ataque !== 'undefined' && Ataque.disputar) { Ataque.disputar(a0, b0); return; }
    const st = { a: ladoDe(a0), b: ladoDe(b0), res: null };
    const corpo = h('div', { class: 'dis' });
    const tokDe = L => (L.tok ? Store.get('tokens', L.tok) : null);
    const comFicha = t => !!(t && Fichas.ligado(t) && Fichas.podeRolar(t));
    // o que cada lado vai rolar agora: { nome, rotulo, valor, fixa, tok }
    const conta = L => {
      const t = tokDe(L);
      if (comFicha(t)) { const it = Fichas.rolaveis(t).find(x => x[0] === L.atr) || Fichas.rolaveis(t)[0]; return { t, nome: t.name, rotulo: rot(it[0]), valor: it[2], fixa: Math.min(L.fixa, it[2]) }; }
      const v = clamp(int(L.valor, 0), 0, 100000);
      return { t, nome: (t ? t.name : String(L.nome || '').trim()) || 'NPC', rotulo: 'valor', valor: v, fixa: Math.min(L.fixa, v) };
    };
    const opcoes = [['', 'Avulso (sem token)']].concat(sc.tokens.map(t => [t.id, t.name + (t.hidden ? ' (oculto)' : '')]));
    const lado = (L, p, titulo) => {
      const t = tokDe(L), ficha = comFicha(t);
      const trocar = v => { const novo = ladoDe(v ? Store.get('tokens', v) : null); Object.assign(L, novo); st.res = null; paint(); };
      return h('div', { class: 'dis-l' }, h('div', { class: 'dis-t', text: titulo }),
        field('Quem', inSelect(`dis-${p}-tok`, L.tok, opcoes, trocar), 'stack'),
        ficha ? field('Atributo', inSelect(`dis-${p}-atr`, L.atr, Fichas.rolaveis(t).map(x => [x[0], `${x[1]} · ${x[2]}`]), v => { L.atr = v; atrMem.set(t.id, v); st.res = null; paint(); }), 'stack')
          : [t ? null : field('Nome', h('input', { id: `dis-${p}-nome`, class: 'in', type: 'text', maxlength: 40, value: L.nome, autocomplete: 'off', oninput: e => { L.nome = e.target.value; } }), 'stack'),
            field('Valor', h('input', { id: `dis-${p}-valor`, class: 'in num', type: 'number', min: 1, max: 100000, step: 1, value: L.valor, oninput: e => { L.valor = clamp(int(e.target.value, 0), 0, 100000); if (t) valorMem.set(t.id, L.valor); } }), 'stack')],
        field('Fixando', h('input', { id: `dis-${p}-fixa`, class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: L.fixa, oninput: e => { L.fixa = clamp(int(e.target.value, 0), 0, 99999); if (t) guardarFixa(t, L.fixa); } }), 'stack'),
        vantBox(`dis-${p}`, L.vant, v => { L.vant = v; if (t) guardarVant(t.id, v); st.res = null; paint(); }));      // (lote 140) lembrada no token
    };
    const paint = () => {
      const a = document.activeElement, fid = a && a.id && corpo.contains(a) ? a.id : null;
      const r = st.res;
      corpo.replaceChildren(...[
        h('div', { class: 'dis-2' }, lado(st.a, 'a', 'Um lado'), h('div', { class: 'dis-x', 'aria-hidden': 'true', text: '×' }), lado(st.b, 'b', 'O outro')),
        r ? h('div', { class: 'dis-r', id: 'dis-res', role: 'status' },
          h('div', { class: 'dis-n' }, h('span', { class: r.a.total > r.b.total ? 'v' : '', text: `${r.na} ${r.a.total}` }), h('span', { class: 'dis-x', text: '×' }), h('span', { class: r.b.total > r.a.total ? 'v' : '', text: `${r.b.total} ${r.nb}` })),
          h('div', { class: 'dis-v', id: 'dis-veredito', text: r.veredito }),
          h('div', { class: 'dis-d', text: `${Combate.comoSaiu(r.a)}  ·  ${Combate.comoSaiu(r.b)}` })) : null].filter(Boolean));
      if (fid) { const n = document.getElementById(fid); if (n) n.focus({ preventScroll: true }); }
      const b = K.card() && K.card().querySelector('.btn.primary span'); if (b) b.textContent = st.res ? 'Rolar de novo' : 'Rolar disputa';
    };
    const rolar = () => {
      const ca = conta(st.a), cb = conta(st.b);
      if (ca.t && cb.t && ca.t.id === cb.t.id) { toast('Os dois lados são o mesmo token. Escolha outro num deles.'); return false; }
      let ra = Combate.rolarFixa(ca.valor, ca.fixa, st.a.vant), rb = Combate.rolarFixa(cb.valor, cb.fixa, st.b.vant);
      if (typeof Especial !== 'undefined') { if (ca.t) ra = Especial.noDado(ca.t.id, ra); if (cb.t) rb = Especial.noDado(cb.t.id, rb); }      // (lote 322) a premonição
      if (!ra.ok || !rb.ok) { toast((!ra.ok ? ca.nome : cb.nome) + ': ' + (!ra.ok ? ra.error : rb.error)); return false; }
      const empate = ra.total === rb.total, venceuA = ra.total > rb.total;
      const veredito = empate ? 'Empate em ' + ra.total
        : `${venceuA ? ca.nome : cb.nome} venceu ${venceuA ? cb.nome : ca.nome} por ${Math.abs(ra.total - rb.total)} (${Math.max(ra.total, rb.total)} × ${Math.min(ra.total, rb.total)})`;
      st.res = { a: ra, b: rb, na: ca.nome, nb: cb.nome, veredito };
      if (Ext.roll) {
        const esconde = t => !!(t && (t.hidden || t.showName === false));
        // na mesa ao vivo, o veredito sai verde ou vermelho só quando um dos lados (e só um) é de jogador: é a vitória ou a derrota dele
        const deJog = t => !!(t && t.owner && (t.owner === '*' || playerById(t.owner)));
        const passou = empate || deJog(ca.t) === deJog(cb.t) ? null : deJog(ca.t) ? venceuA : !venceuA;
        mesaEntende();
        try {
          Ext.roll({ kind: 'disputa', titulo: `Disputa · ${ca.nome} × ${cb.nome}`, tokenId: ca.t ? ca.t.id : null, oculto: esconde(ca.t) || esconde(cb.t),
            resumo: `${ca.nome}: ${ca.rotulo} ${ca.valor} (${Combate.comoFoi(ra)}) = ${ra.total}  ·  ${cb.nome}: ${cb.rotulo} ${cb.valor} (${Combate.comoFoi(rb)}) = ${rb.total}`,
            veredito, passou, dd: Combate.dadosDe(ra).concat(Combate.dadosDe(rb)) });
        } catch (e) { console.error(e); }
      }
      paint();
      return false;                        // a janela fica aberta: dá para rolar de novo
    };
    const volta = () => { if (o.aoFechar) setTimeout(() => o.aoFechar(st.res, st), 0); };
    UI.modal({ title: o.titulo || 'Disputa', wide: true, body: corpo, focusPrimary: true, onCancel: volta,
      actions: [{ label: o.aoFechar ? 'Voltar à habilidade' : 'Fechar', run: volta }, { label: 'Rolar disputa', kind: 'primary', run: rolar }] });
    paint();
  }

  /* ================= (lote 15) O Descanso curto do grupo =================
     Pelo Acampamento: abre a aba Acampamento já na janela do Descanso curto, com quem está nesta cena marcado — os
     tokens escolhidos (os ligados a uma ficha) ou, sem escolha, os personagens dos jogadores e os aliados à vista na
     cena. Lá o mestre confere quem descansa e as rações, e confirma (e lá também se desfaz). */
  function quemDescansa(toks) {
    const escolhidos = Array.isArray(toks) && toks.length ? toks : null, ids = [];
    for (const t of escolhidos || Store.scene().tokens.filter(k => !k.hidden)) {
      if (!t || !t.char || t.clone || t.prop || ids.includes(t.char)) continue;
      const l = Fichas.get(t.char);
      if (!l || l.ficha == null) continue;
      if (escolhidos || Fichas.donoDe(l) || String(l.ficha.lado || 'Aliado') === 'Aliado') ids.push(t.char);
    }
    return ids;
  }
  const podeDescanso = () => isGM() && Fichas.on() && !!(window.TC && window.TC.ponte && window.TC.ponte.naCasca);
  function descansoCurto(toks) {
    if (!podeDescanso()) { toast('O descanso curto do grupo é feito pelo Acampamento, dentro do site, com uma mesa aberta.'); return false; }
    const ids = quemDescansa(toks);
    if (!ids.length) { toast(toks && toks.length ? 'Nenhum dos tokens escolhidos está ligado a uma ficha.' : 'Ninguém nesta cena está ligado a uma ficha. Puxe o grupo, ou ligue os tokens às fichas.'); return false; }
    return !!window.TC.ponte.ir('acampamento', { descanso: 'curto', marcar: ids });
  }

  /* ================= Puxar o grupo =================
     Cria de uma vez os tokens de vários personagens das Fichas, já ligados a elas (nome, barras, iniciativa,
     imagem e dono). O mestre vê a lista antes e marca quem vem; quem já tem token nesta cena fica de fora. */
  function grupo(onde) {
    if (!isGM() || !Fichas.on()) { toast('Puxar o grupo funciona dentro do site, com uma mesa aberta.'); return; }
    fecharPop();
    const sc = Store.scene(), lista = Combate.elenco(sc);
    if (!lista.length) { toast('Esta mesa ainda não tem fichas. Crie na aba Fichas.'); return; }
    const conjuntos = [];
    /* Numa mesa com campanhas, a campanha em vista fica em evidência: os conjuntos dela vêm primeiro (os personagens
       dos jogadores dela, os grupos dela); depois os do mundo e, por fim, cada uma das outras campanhas. */
    const vista = Fichas.vista(), comCamp = !!vista && Nuvem.comCampanhas();
    const base = comCamp ? lista.filter(x => x.camp === vista) : lista, ids = l => l.map(x => x.id);
    const grupos = (l, prefixo, rotulo) => {
      const nomes = [...new Set(l.map(x => x.grupo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
      for (const g of nomes) conjuntos.push({ id: prefixo + g, n: rotulo + 'Grupo: ' + g, ids: ids(l.filter(x => x.grupo === g)) });
      return nomes.length;
    };
    const jog = base.filter(x => x.dono);
    if (jog.length) conjuntos.push({ id: '@jog', n: 'Personagens dos jogadores', ids: ids(jog) });
    const nGrupos = grupos(base, 'g:', '');
    const soltos = base.filter(x => !x.grupo);
    if (nGrupos && soltos.length) conjuntos.push({ id: '@sem', n: 'Sem grupo', ids: ids(soltos) });
    if (comCamp) {
      if (base.length) conjuntos.push({ id: '@camp', n: 'Toda a campanha ' + Fichas.nomeDaCampanha(vista), ids: ids(base) });
      const mundo = lista.filter(x => !x.camp);
      grupos(mundo, 'm:', 'Do mundo · ');
      if (mundo.length) conjuntos.push({ id: '@mundo', n: 'Todas as fichas do mundo', ids: ids(mundo) });
      for (const c of Nuvem.campanhas()) { const dela = c.id === vista ? [] : lista.filter(x => x.camp === c.id); if (dela.length) conjuntos.push({ id: 'c:' + c.id, n: 'Outra campanha: ' + c.nome, ids: ids(dela) }); }
    }
    conjuntos.push({ id: '@todos', n: 'Todas as fichas da mesa', ids: ids(lista) });
    const st = { cj: App.opt.grupoCj && conjuntos.some(c => c.id === App.opt.grupoCj) ? App.opt.grupoCj : conjuntos[0].id, marcados: new Set(), oculto: false };
    const porId = new Map(lista.map(x => [x.id, x]));
    const doConjunto = () => conjuntos.find(c => c.id === st.cj).ids.map(id => porId.get(id));
    const marcarTodos = on => { st.marcados = new Set(on ? doConjunto().filter(x => !x.aqui).map(x => x.id) : []); };
    // de começo (e ao trocar o conjunto), só os personagens ativos vêm marcados; "Todos" marca também os outros
    const marcarAtivos = () => { st.marcados = new Set(doConjunto().filter(x => !x.aqui && x.ativo).map(x => x.id)); };
    marcarAtivos();
    const ul = h('ul', { class: 'area-list', id: 'gr-lista' }), conta = h('span', { class: 'area-count', id: 'gr-conta' });
    const paint = () => {
      const a = document.activeElement, fid = a && a.id && ul.contains(a) ? a.id : null;
      const itens = doConjunto(), livres = itens.filter(x => !x.aqui).length;
      conta.textContent = livres ? `${st.marcados.size} de ${livres} marcados` : 'Todos já estão nesta cena';
      ul.replaceChildren(...itens.map((x, k) => {
        const l = Fichas.get(x.id), img = l ? Fichas.imagemDe(l) : null, on = st.marcados.has(x.id);
        const sub = (x.dono ? 'de ' + x.dono.name : 'NPC') + (x.grupo ? ' · ' + x.grupo : '') + (x.ativo ? '' : ' · inativo');
        return h('li', { class: 'area-row' + (on ? '' : ' off') },
          h('label', { class: 'area-who' },
            h('input', { type: 'checkbox', class: 'ck', id: `gr-on-${k}`, checked: on, disabled: x.aqui, 'aria-label': 'Trazer ' + x.nome, onchange: e => { if (e.target.checked) st.marcados.add(x.id); else st.marcados.delete(x.id); paint(); } }),
            h('span', { class: 'av', 'aria-hidden': 'true', style: Object.assign({ width: '26px', height: '26px', fontSize: '10px', backgroundColor: 'var(--hover)', color: 'var(--fg-2)', borderColor: x.dono ? x.dono.color : 'var(--line-strong)' }, img ? { backgroundImage: `url("${img}")` } : {}) }, img ? null : initials(x.nome)),
            h('span', { class: 'area-n', text: x.nome })),
          h('span', { class: 'area-res', text: x.aqui ? 'já está na cena' : sub }));
      }));
      if (fid) { const n = document.getElementById(fid); if (n) n.focus({ preventScroll: true }); }
    };
    paint();
    const sel = inSelect('gr-cj', st.cj, conjuntos.map(c => [c.id, `${c.n} (${c.ids.length})`]), v => { st.cj = v; App.opt.grupoCj = v; marcarAtivos(); paint(); });
    UI.modal({
      title: 'Puxar o grupo', wide: true, focusPrimary: true,
      text: 'Cria um token para cada personagem marcado, já ligado à ficha dele: nome, barras, iniciativa, imagem e dono.',
      body: h('div', { class: 'area' },
        field('De onde', sel, 'stack'),
        h('div', { class: 'area-bar' }, conta, h('span', { class: 'spacer' }), btn('Só os ativos', () => { marcarAtivos(); paint(); }, { kind: 'small', id: 'gr-ativos', title: 'Marca só os personagens ativos (na ficha, o mestre diz quem é ativo)' }), btn('Todos', () => { marcarTodos(true); paint(); }, { kind: 'small', id: 'gr-todos' }), btn('Nenhum', () => { marcarTodos(false); paint(); }, { kind: 'small', id: 'gr-nenhum' })),
        ul,
        toggle('gr-oculto', st.oculto, v => { st.oculto = v; }, 'Criar ocultos dos jogadores'),
        note('Vêm marcados só os personagens ativos (na ficha, o mestre desmarca “Personagem ativo” de quem fica de fora, como os suportes). Os tokens entram em quadrados livres, a partir ' + (onde ? 'do ponto clicado' : 'do meio da tela') + '. Quem já tem token nesta cena fica de fora. Um Desfazer tira todos de uma vez.')),
      actions: [{ label: 'Cancelar' }, {
        label: 'Trazer', kind: 'primary', run: () => {
          const ids = doConjunto().filter(x => !x.aqui && st.marcados.has(x.id)).map(x => x.id);
          if (!ids.length) { toast('Marque pelo menos um personagem.'); return false; }
          const [cw, ch] = Render.size();
          const cx = onde ? onde.x : App.view.x + cw / (2 * App.view.z), cy = onde ? onde.y : App.view.y + ch / (2 * App.view.z);
          const feitos = Combate.trazer(ids, cx, cy, st.oculto ? { hidden: true } : null);
          if (!feitos.length) { toast('Nenhum token foi criado: as fichas marcadas saíram da mesa.'); return; }
          setSel(feitos.map(id => ({ c: 'tokens', id })));
          if (App.tool !== 'select') Tools.set('select');
          toast(feitos.length === 1 ? 'Um token criado, ligado à ficha.' : `${feitos.length} tokens criados, ligados às fichas.`, { action: 'Desfazer', run: Tools.undo });
        },
      }],
    });
  }

  /* ================= Painel de uma área de terreno ================= */
  function terrainPanel(shapes) {
    const sc = Store.scene(), s = shapes[0], many = shapes.length > 1, u = String(sc.grid.unitName || '').trim(), passo = sc.grid.unit || 1;
    const all = (fn, label) => Store.tx(label, () => shapes.forEach(x => { const cur = Store.get('shapes', x.id); if (cur && isTer(cur)) Store.upd('shapes', cur.id, fn(cur)); }));
    const tipo = shapes.every(x => x.ter.t === s.ter.t) ? s.ter.t : '', alt = shapes.every(x => x.ter.h === s.ter.h) ? s.ter.h : '';
    const ids = shapes.map(x => x.id);
    return [
      h('div', { class: 'p-head' }, h('span', { class: 'av', style: { width: '44px', height: '44px', backgroundColor: tipo ? TERRENO_POR_ID[tipo].c : 'var(--hover)', color: '#fff', borderColor: 'var(--line-strong)' } }, icon('terrain', 22)),
        h('div', { class: 'p-head-t' }, h('h3', { class: 'p-title', text: many ? `${shapes.length} áreas de terreno` : Combate.terDef(s).n }), h('div', { class: 'p-sub', text: many ? 'O que você mudar aqui vale para todas.' : 'Arraste para mover; puxe as alças para esticar.' }))),
      sec('s-ter', 'Terreno', true,
        field('Tipo', inSelect('tr-tipo', tipo, (tipo ? [] : [['', 'Vários']]).concat(TERRENOS.map(x => [x.id, x.n])), v => { if (v) all(x => Combate.terPatch(x, v), 'Tipo de terreno'); })),
        field('Altura' + (u ? ` (${u})` : ''), h('input', { id: 'tr-alt', type: 'number', class: 'in num', step: passo, min: -9999, max: 9999, value: alt, placeholder: alt === '' ? 'várias' : '',
          onchange: e => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (isFinite(v)) all(x => Combate.terPatch(x, x.ter.t, v), 'Altura do terreno'); else e.target.value = alt; } })),
        !many && s.k === 'free' ? field('Largura (q)', inNum('tr-larg', Math.round(s.sw / sc.cell * 100) / 100, v => all(() => ({ sw: v * sc.cell }), 'Largura da faixa'), { min: 0.25, max: 12, step: 0.25 })) : null,
        note('O token que estiver em cima mostra a altura (▲). Negativa é um buraco, e mostra ▼. Com zero, a área só tem o nome (água rasa, mata). Passando o mouse, o mapa diz o que é.')),
      h('div', { class: 'row' },
        btn('Duplicar', Act.duplicateSel, { icon: 'copy' }),
        btn('Frente', () => Act.toFront('shapes', ids, true), { icon: 'front', title: 'Onde duas áreas se cruzam, vale a que está na frente' }),
        btn('Trás', () => Act.toFront('shapes', ids, false), { icon: 'back' }),
        btn('Apagar', K.deleteSelToast, { icon: 'trash', kind: 'danger', id: 'tr-apagar' })),
    ];
  }

  /* ================= Ataque com defesa =================
     O mestre diz o dano, a barra e quais defesas descontam (uma ou mais: elas se somam; nenhuma: o dano entra
     inteiro). Para cada alvo com ficha a janela mostra a defesa e o que vai sobrar na barra. Quem defende pode
     rolar a defesa com a regra da fixa: os jogadores recebem o pedido na mesa ao vivo e rolam de lá; o mestre vê
     quem já rolou, pode rolar por quem demorar (ou valer a defesa inteira) e só então aplica. O mínimo e o máximo
     valem depois do desconto. Token sem ficha: o mestre diz quanto de dano ele tomou. */
  let atq = null, atqRelogio = 0;
  const podeAtaque = () => isGM() && Fichas.on() && Combate.listaDefesas().length > 0;
  function encerrarPedido(fim) {
    const p = atq && atq.pedido;
    if (!p || p.fim) return;
    p.fim = fim;
    try { const P = ponte(); if (P && P.registro && P.registro.encerrar) P.registro.encerrar(p.id, fim); } catch (e) { console.error(e); }
  }
  function fecharAtaque(fim) {
    if (!atq) return;
    encerrarPedido(fim || 'cancelado');
    atq = null;
    clearInterval(atqRelogio); atqRelogio = 0;
  }
  function ataque(toks, pre) {
    if (!podeAtaque()) { toast('O ataque com defesa funciona dentro do site, com uma mesa aberta (ele usa as defesas das fichas).'); return; }
    const alvos = (toks || []).filter(Boolean);
    if (!alvos.length) { toast('Selecione no mapa quem recebe o ataque.'); return; }
    fecharPop(); fecharAtaque('cancelado');
    const o = pre || {}, P = ponte();
    const names = [];
    for (const t of alvos) for (const b of t.bars) if (b.on && !names.includes(b.n)) names.push(b.n);
    if (!names.length) { toast('Nenhum destes tokens tem uma barra em uso.'); return; }
    const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
    const barra0 = names.includes(o.barra) ? o.barra : names.find(n => norm(n) === 'hp') || names.find(n => norm(n) === 'vida') || names[0];
    const fora = new Set(o.fora || []);
    const defs = Combate.listaDefesas();
    const st = atq = {
      rows: alvos.map(t => ({ id: t.id, on: !fora.has(t.id), st: '', r: null, manual: null, vant: vantDe(t.id) })),      // (lote 349) vant: a da defesa
      defs: new Set((App.opt.atqDefs || []).filter(k => defs.some(d => d.k === k))),
      modo: App.opt.atqModo === 'rolam' ? 'rolam' : 'nao',
      avisar: App.opt.atqAvisar == null ? !(P && P.estado && P.estado.segredo) : !!App.opt.atqAvisar,
      pedido: null, pedindo: false, card: null, cena: Store.S.current, ef: o.ef || '', efR: o.efR || 0.55,      // (lote 436) o efeito do golpe
    };
    const dano0 = String(o.dano == null ? '' : o.dano).replace(/^[+-]/, '').trim();
    const inNome = h('input', { id: 'at-nome', class: 'in', type: 'text', maxlength: 40, placeholder: 'Ataque', autocomplete: 'off', 'aria-label': 'Nome do ataque (opcional)', value: o.nome ? String(o.nome).slice(0, 40) : '' });
    // (lote 299) o elemento da arma: a marca dele fica no chão, no alvo (sem elemento: só o sangue)
    const ELN = { FOGO: 'Fogo', TROVAO: 'Trovão', GELO: 'Gelo', AGUA: 'Água', PLANTA: 'Planta', VENTO: 'Vento', LUZ: 'Luz', SOMBRAS: 'Sombras', PSI: 'Psicológico', PEDRA: 'Pedra' };
    const selEl = h('select', { id: 'at-el', class: 'in', 'aria-label': 'Elemento do ataque (a marca no chão)' }, h('option', { value: '', text: 'Nenhum (só o sangue)' }), Object.entries(ELN).map(([k, n]) => h('option', { value: k, text: n, selected: (o.el != null ? o.el === k : App.opt.atqEl === k) ? true : null })));
    const inDano = h('input', { id: 'at-dano', class: 'in bar-v', type: 'text', inputmode: 'decimal', placeholder: '30', autocomplete: 'off', 'data-focus': '', value: /^\d+([.,]\d+)?$/.test(dano0) ? dano0 : '', 'aria-label': 'Dano do ataque' });
    const selBar = h('select', { id: 'at-barra', class: 'in' }, names.map(n => h('option', { value: n, text: n })));
    selBar.value = barra0;
    const inMin = h('input', { id: 'at-min', class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: App.opt.atqMin > 0 ? App.opt.atqMin : 0, 'aria-label': 'Dano mínimo, depois do desconto', title: 'Mesmo com a defesa alta, passa pelo menos isto' });
    const inMax = h('input', { id: 'at-max', class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: '', placeholder: '–', 'aria-label': 'Dano máximo, depois do desconto', title: 'Nunca passa mais que isto. Vazio: sem teto' });
    const chips = h('div', { class: 'chips atq-defs', id: 'at-defs', role: 'group', 'aria-label': 'Defesas que descontam' });
    const linhaModo = h('div', { class: 'atq-modo' }), lista = h('ul', { class: 'area-list atq-list', id: 'at-lista' }), conta = h('span', { class: 'area-count', id: 'at-conta' }), pedidoEl = h('div', { class: 'atq-ped', id: 'at-pedido' });
    const num = el => { const s = String(el.value || '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; };
    const dano = () => num(inDano);
    const minimo = () => Math.max(0, num(inMin) || 0);
    const maximo = () => { const v = num(inMax); return v == null ? null : Math.max(minimo(), v); };
    const chaves = () => defs.filter(d => st.defs.has(d.k)).map(d => d.k);
    const rolando = () => st.modo === 'rolam' && st.defs.size > 0;
    // tudo o que a janela precisa saber de uma linha, com a cena como está agora
    const ver = r => {
      const t = Store.get('tokens', r.id);
      if (!t) return null;
      const i = Combate.barraDe(t, selBar.value), b = i >= 0 ? t.bars[i] : null, def = Combate.defesaDe(t, chaves()), comFicha = def != null, d = dano();
      const dono = comFicha ? Fichas.donoQueJoga(t) : null;        // (quem rola a defesa: o jogador dono — se não está mestrando)
      let usada = 0, falta = false, como = '';
      if (comFicha && st.defs.size) {
        if (!rolando()) { usada = def; como = 'defesa ' + def; }
        else if (r.st === 'rolou') { usada = Math.max(0, r.r.total); como = `rolou ${r.r.total} de ${def}` + (r.r.det ? ` (${r.r.det})` : '') + (r.r.por ? ` · ${r.r.por}` : ''); }
        else if (r.st === 'inteira') { usada = def; como = 'defesa inteira: ' + def; }
        else { falta = true; como = (st.pedido && !st.pedido.fim && dono && st.pedido.chars.has(t.char) ? `esperando ${dono.name}` : 'falta rolar') + ` · defesa ${def}`; }
      } else if (comFicha) como = 'sem desconto';
      const final = !comFicha ? (r.manual != null ? r.manual : d == null ? null : Combate.danoFinal(d, 0, minimo(), maximo())) : d == null || falta ? null : Combate.danoFinal(d, usada, minimo(), maximo());
      return { t, b, def, comFicha, dono, usada, falta, como, final };
    };
    const fixaDaDefesa = (t, def) => Math.min(fixaAtual(t), def);
    // o mestre rola a defesa de um alvo (dele mesmo, ou por um jogador que demorou)
    const rolarPor = r => {
      const v = ver(r);
      if (!v || !v.comFicha || !st.defs.size) return;
      const nomeDef = Combate.nomeDasDefesas(chaves());
      let res = { ok: true, atributo: 0, fixa: 0, die: 0, dieValue: 0, total: 0 };
      if (v.def >= 1) res = Combate.rolarFixa(v.def, fixaDaDefesa(v.t, v.def), r.vant || 0);      // (lote 349)
      if (!res.ok) { toast(res.error); return; }
      r.st = 'rolou'; r.r = { total: res.total, det: v.def >= 1 ? Combate.comoSaiu(res) : '', por: v.dono ? 'pelo mestre' : '' };
      if (Ext.roll && v.def >= 1) {
        try { Ext.roll({ kind: 'defesa', name: v.t.name, tokenId: v.t.id, defNome: nomeDef, atributo: res.atributo, fixa: res.fixa, d: res.dieValue, total: res.total, ...vantDaMesa(res), pedido: st.pedido && !st.pedido.fim && v.dono ? st.pedido.id : null, alvo: v.t.char || null }); }
        catch (e) { console.error(e); }
      }
    };
    const zerarRolagens = () => { for (const r of st.rows) { r.st = ''; r.r = null; } };
    const paint = () => {
      if (atq !== st) return;
      const a = document.activeElement, card = K.card(), fid = a && a.id && card && card.contains(a) && (lista.contains(a) || chips.contains(a) || linhaModo.contains(a) || pedidoEl.contains(a)) ? a.id : null;
      const travado = !!(st.pedido && !st.pedido.fim);
      const cs = [];
      defs.forEach((d, k) => {
        if (k > 0 && defs[k - 1].g !== d.g) cs.push(h('span', { class: 'atq-sep', 'aria-hidden': 'true' }));
        cs.push(h('button', { type: 'button', class: 'chip' + (st.defs.has(d.k) ? ' on' : ''), id: 'at-d-' + d.k, 'aria-pressed': String(st.defs.has(d.k)), disabled: travado, title: travado ? 'O pedido aos jogadores já foi feito com estas defesas' : (d.g === 'geral' ? 'Defesa ' : 'Defesa contra ') + d.n,
          onclick: () => { if (st.defs.has(d.k)) st.defs.delete(d.k); else st.defs.add(d.k); App.opt.atqDefs = [...st.defs]; zerarRolagens(); paint(); } }, d.n));
      });
      chips.replaceChildren(...cs);
      linhaModo.replaceChildren(...[
        h('span', { class: 'lb', text: 'Quem defende rola?' }),
        seg('at-modo', st.modo, [['nao', 'Não', null, 'Desconta a defesa inteira'], ['rolam', 'Rola a defesa', null, 'Cada um rola a defesa com a regra da fixa: desconta o que sair']], v => { if (travado) { toast('Há um pedido em aberto. Cancele o pedido para mudar.'); return; } st.modo = v; App.opt.atqModo = v; zerarRolagens(); paint(); }),
        !st.defs.size ? h('span', { class: 'note', text: 'Sem defesa marcada, o dano entra inteiro.' }) : null].filter(Boolean));
      const vs = st.rows.map(r => ({ r, v: ver(r) })).filter(x => x.v);
      const dentro = vs.filter(x => x.r.on);
      conta.textContent = `${dentro.length} de ${vs.length} marcados`;
      const faltam = dentro.filter(x => x.v.falta && x.v.b);
      const deJogador = faltam.filter(x => x.v.dono);
      // o pedido aos jogadores e os atalhos de quem falta
      const filhos = [];
      if (rolando()) {
        if (!st.pedido || st.pedido.fim) {
          filhos.push(btn(st.pedindo ? 'Pedindo…' : 'Pedir aos jogadores que rolem', pedir, { icon: 'users', kind: 'small', id: 'at-pedir', disabled: st.pedindo || !deJogador.length,
            title: deJogador.length ? 'Manda o pedido para a mesa ao vivo: cada jogador rola a defesa do personagem dele' : 'Nenhum dos alvos que faltam é de jogador: role você mesmo' }));
        } else {
          filhos.push(h('span', { class: 'note', text: deJogador.length ? 'Pedido feito: os jogadores rolam pela mesa ao vivo.' : 'Pedido feito.' }),
            btn('Cancelar o pedido', () => { encerrarPedido('cancelado'); zerarRolagens(); paint(); }, { kind: 'small', id: 'at-despedir', title: 'Encerra o pedido na mesa ao vivo (para mudar as defesas, por exemplo). As rolagens já feitas deixam de valer.' }));
        }
        if (faltam.length) filhos.push(btn('Rolar por quem falta', () => { for (const x of faltam) rolarPor(x.r); paint(); }, { icon: 'die', kind: 'small', id: 'at-rolar-todos', title: 'Você rola agora a defesa de todos os que ainda não rolaram' }));
      }
      pedidoEl.hidden = !filhos.length;
      pedidoEl.replaceChildren(...filhos);
      lista.replaceChildren(...vs.map(({ r, v }, k) => {
        const t = v.t, b = v.b;
        let res = '';
        if (!r.on) res = 'fica de fora';
        else if (!b) res = 'sem ' + selBar.value;
        else if (v.final == null) res = `${fmtV(b.v)}/${fmt(b.m)}`;
        else { const q = barAfter(b, -v.final); res = `−${fmt(v.final)} · ${fmtV(b.v)} → ${fmtV(q.v)}` + (q.x !== undefined ? ` · sobrevida ${fmt(barX(b))} → ${fmt(q.x)}` : ''); }
        const acoes = [];
        if (r.on && b && v.comFicha && rolando()) {
          if (v.falta) acoes.push(vantBox(`at-v-${k}`, r.vant || 0, nv => { r.vant = nv; guardarVant(t.id, nv); paint(); }, true, !!(st.pedido && !st.pedido.fim && v.dono && st.pedido.chars.has(t.char))),      // (lote 349) a vantagem da defesa (vai junto no pedido)
            btn(v.dono ? 'Rolar por ele' : 'Rolar', () => { rolarPor(r); paint(); document.getElementById(`at-de-novo-${k}`) && document.getElementById(`at-de-novo-${k}`).focus(); }, { icon: 'die', kind: 'small', id: `at-rolar-${k}` }),
            btn('Inteira', () => { r.st = 'inteira'; r.r = null; paint(); }, { kind: 'small', id: `at-inteira-${k}`, title: 'Não rola: desconta a defesa inteira' }));
          else acoes.push(btn(r.st === 'rolou' ? 'Descartar' : 'Voltar', () => { r.st = ''; r.r = null; paint(); }, { kind: 'small', id: `at-de-novo-${k}`, title: r.st === 'rolou' ? 'Descarta esta rolagem: o alvo volta a ficar sem defesa decidida' : 'Volta atrás: o alvo fica de novo sem defesa decidida' }));
        }
        const manual = r.on && b && !v.comFicha ? h('label', { class: 'atq-man' }, h('span', { text: 'tomou' }),
          h('input', { id: `at-man-${k}`, class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: v.final == null ? '' : v.final, placeholder: '–', 'aria-label': `Dano que ${t.name} tomou`, title: 'Este token não tem ficha: diga quanto de dano ele tomou',
            onchange: e => { const n = String(e.target.value).trim() === '' ? null : Math.max(0, Number(String(e.target.value).replace(',', '.')) || 0); r.manual = n; paint(); } })) : null;
        return h('li', { class: 'area-row atq-row' + (r.on ? '' : ' off') },
          h('div', { class: 'atq-1' },
            h('label', { class: 'area-who' },
              h('input', { type: 'checkbox', class: 'ck', id: `at-on-${k}`, checked: r.on, 'aria-label': 'Incluir ' + t.name, onchange: e => { r.on = e.target.checked; paint(); } }),
              tokenAvatar(t, 26), h('span', { class: 'area-n', text: t.name + (t.hidden ? ' (oculto)' : '') })),
            h('span', { class: 'area-res', id: `at-res-${k}`, text: res })),
          r.on && b ? h('div', { class: 'atq-2' }, h('span', { class: 'atq-como' + (v.falta ? ' falta' : ''), id: `at-como-${k}`, text: v.comFicha ? v.como : 'sem ficha' }), manual, acoes) : null);
      }));
      if (fid) { const n = document.getElementById(fid); if (n && !n.disabled) n.focus({ preventScroll: true }); }
    };
    function pedir() {
      const Pt = ponte();
      if (!Pt || !Pt.registro || !Pt.registro.pedir) { toast('Esta mesa ainda não recebe pedidos. Recarregue a página e tente de novo.'); return; }
      const vistos = new Set(), lst = [];
      for (const r of st.rows) {
        const v = ver(r);
        if (!v || !r.on || !v.b || !v.comFicha || !v.dono || !v.falta || vistos.has(v.t.char)) continue;
        vistos.add(v.t.char); lst.push(Object.assign({ c: v.t.char, n: String((Fichas.get(v.t.char) || {}).nome || v.t.name).slice(0, 60) }, r.vant ? { v: r.vant } : {}));      // (lote 349) v: a vantagem marcada
      }
      if (!lst.length) return;
      st.pedindo = true; paint();
      Pt.registro.pedir({ rot: inNome.value.trim().slice(0, 40), defs: chaves(), alvos: lst }).then(res => {
        st.pedindo = false;
        if (atq !== st) { try { Pt.registro.encerrar(res.id, 'cancelado'); } catch (e) { /* a janela já fechou */ } return; }
        st.pedido = { id: res.id, fim: null, chars: new Set(lst.map(x => x.c)) };
        toast(lst.length === 1 ? `Pedido enviado: ${lst[0].n} rola a defesa pela mesa ao vivo.` : `Pedido enviado: ${lst.length} personagens rolam a defesa pela mesa ao vivo.`);
        paint();
      }, err => { st.pedindo = false; if (atq === st) { toast((err && err.message) || 'O pedido não chegou à mesa. Tente de novo.'); paint(); } });
    }
    /* a defesa que um jogador rolou pela mesa ao vivo, a pedido (ver daMesa). Com os bônus só desta defesa (lote 6:
       s.ma no atributo, s.mr no resultado), o que foi rolado (o total sem o + resultado) tem de caber na defesa com o
       + atributo; a conta aparece na linha do alvo. */
    st.chegou = (l, s) => {
      if (!st.pedido || st.pedido.fim || s.p !== st.pedido.id || !l.nova || typeof s.c !== 'string') return;
      const Pt = ponte(), eu = Pt ? Pt.estado.eu : null, ficha = Fichas.get(s.c);
      if (!ficha || !(l.autor_id === eu || (ficha.dono_id && ficha.dono_id === l.autor_id))) return;
      if (s.t === 'rt' || ehTeste()) {      // (lote 371) o teste de dados: quantos passaram e quantos falharam
        if (s.t !== 'rt' || !ehTeste()) return;
        const p = Math.round(Number(s.v)), f = Math.round(Number(s.f));
        if (!isFinite(p) || p < 0) return;
        let mudouT = false;
        for (const r of st.rows) { if (r.char !== s.c || r.st === 'rolou') continue; r.st = 'rolou'; r.r = { total: p, det: `${p} ${p === 1 ? 'passou' : 'passaram'}` + (isFinite(f) && f >= 0 ? `, ${f} ${f === 1 ? 'falhou' : 'falharam'}` : ''), por: l.autor_id === eu ? 'pelo mestre' : '' }; mudouT = true; }
        if (mudouT) paint();
        return;
      }
      const total = Math.round(Number(s.v));
      const bm = n => { const x = Math.round(Number(n)); return isFinite(x) ? Math.max(-999, Math.min(999, x)) : 0; };
      const ma = bm(s.ma), mr = bm(s.mr), rolado = total - mr;
      const sinal = n => (n < 0 ? '−' : '+') + Math.abs(n);
      let mudou = false;
      for (const r of st.rows) {
        const v = ver(r);
        if (!v || v.t.char !== s.c || !v.comFicha || r.st === 'rolou' || r.st === 'inteira') continue;
        const teto = Math.max(0, v.def + ma);
        if (!isFinite(total) || rolado < 0 || rolado > teto) { toast(`A rolagem de ${v.t.name} (${isFinite(total) ? total : '?'}) não cabe na defesa dele agora (${v.def}${ma ? ' ' + sinal(ma) : ''}${mr ? ', ' + sinal(mr) + ' no resultado' : ''}). Role por ele, ou use a defesa inteira.`); continue; }
        const dado = Math.round(Number(s.d)), fx = Math.round(Number(s.f)), at = Math.round(Number(s.a));
        const conta = at === teto && dado >= 1 && fx >= 0 && fx + dado === rolado ? `${dado} no d${at - fx}${fx ? ' + ' + fx : ''}` : '';
        const t2 = Math.round(Number(s.t2)), vt = s.vt === 1 || s.vt === -1 ? (isFinite(t2) ? `${s.vt > 0 ? 'vantagem' : 'desvantagem'}: ${total} e ${riscado(t2)}` : (s.vt > 0 ? 'com vantagem' : 'com desvantagem')) : s.vt === 2 ? 'vantagem e desvantagem se anularam' : '';      // (lote 349)
        const bonus = [ma ? `${sinal(ma)} no atributo` : '', mr ? `${sinal(mr)} no resultado` : '', vt].filter(Boolean).join(' · ');
        r.st = 'rolou'; r.r = { total, det: [conta, bonus].filter(Boolean).join(' · '), por: l.autor_id === eu ? 'pelo mestre' : '' };
        mudou = true;
      }
      if (mudou) paint();
    };
    const aplicar = () => {
      const d = dano();
      if (d == null || !(d >= 0)) { toast('Em "Dano", digite um número (0 vale: o golpe não fez dano).'); inDano.focus(); return false; }      // (lote 355) o dano 0
      const vs = st.rows.map(r => ({ r, v: ver(r) })).filter(x => x.v && x.r.on && x.v.b);
      if (!vs.length) { toast('Marque pelo menos um token que tenha a barra escolhida.'); return false; }
      const falta = vs.filter(x => x.v.falta);
      if (falta.length) { toast(falta.length === 1 ? `Falta a defesa de ${falta[0].v.t.name}: role por ele ou use a defesa inteira.` : `Faltam ${falta.length} defesas: role por eles ou use a defesa inteira.`); return false; }
      // (lote 407) quem tem sobrevida: o mestre escolhe onde desconta (uma vez); a escolha vale até o dano entrar
      if (st.soVida == null) {
        const casos = vs.filter(x => x.v.final > 0).map(x => ({ nome: tokName(x.v.t), x: barX(x.v.b), d: x.v.final }));
        if (casos.some(c => c.x > 0) && isGM()) { pedirSobrevida(casos, sv => { st.soVida = !!sv; aplicar(); }); return false; }
        st.soVida = false;
      }
      App.opt.atqMin = minimo(); App.opt.atqAvisar = st.avisar;
      // (lote 318) o golpe sai no mapa primeiro (o tiro voa); o dano entra quando ele chega
      if (st.ef && EfeitosMestre.de(st.ef) && !st.animou) {      // (lote 436) o efeito escolhido sai no lugar do golpe comum e marca o chão no alvo
        st.animou = true; const ts = vs.filter(x => x.v.final > 0).map(x => x.v.t), dt = o.de ? Store.get('tokens', o.de) : null, ms = EfeitosMestre.nosAlvos(st.ef, ts.length ? ts : vs.map(x => x.v.t), st.efR, dt); setTimeout(() => { try { aplicar(); } catch (e) { console.error(e); } }, ms); return;
      }
      if (o.animar && !st.animou) { st.animou = true; const ms = o.animar(); setTimeout(() => { try { aplicar(); } catch (e) { console.error(e); } }, ms || 0); return; }
      const nome = inNome.value.trim().slice(0, 40), rotulo = 'Ataque' + (nome ? ': ' + nome : ''), barra = selBar.value, nomeDef = Combate.nomeDasDefesas(chaves());
      const linhas = vs.map(x => ({ t: x.v.t, final: x.v.final, v: x.v, r: x.r }));
      const feitos = comSoVida(st.soVida, () => Combate.aplicarAtaque(linhas, barra, rotulo));
      App.opt.atqEl = selEl.value;
      try { if (typeof Marcas !== 'undefined') { const sc = Store.scene(), ts = linhas.filter(l => l.final > 0).map(l => Store.get('tokens', l.t.id)).filter(Boolean); if (ts.length) Marcas.doAtaque(sc, ts, st.ef && EfeitosMestre.de(st.ef) ? '' : selEl.value); } } catch (e) { console.error(e); }
      fecharAtaque('aplicado');
      // o resultado, para a mesa: só de quem os jogadores podem ver com números (nunca de um token oculto)
      let avisou = false;
      const titulo = rotulo.replace(':', ' ·');
      if (st.avisar && Ext.roll) {
        const partes = [];
        for (const l of linhas) {
          const t = l.t, i = Combate.barraDe(t, barra);
          if (i < 0 || !Combate.barraAberta(t, t.bars[i])) continue;
          const quem = t.showName === false ? '???' : t.name;
          const def = l.v.comFicha && st.defs.size ? ` (defesa ${l.v.usada}${l.r.st === 'rolou' ? ', rolada' : ''})` : '';
          partes.push(l.final > 0 ? `${quem} −${fmt(l.final)} ${barra}${def}` : `${quem}: nada passou${def}`);
        }
        if (partes.length) {
          const regra = [`Dano ${fmt(d)}`, nomeDef ? 'defesa: ' + nomeDef : 'sem defesa', minimo() > 0 ? 'mínimo ' + fmt(minimo()) : '', maximo() != null ? 'máximo ' + fmt(maximo()) : ''].filter(Boolean).join(' · ');
          try { Ext.roll({ kind: 'aviso', titulo, resumo: regra + '. ' + partes.join('; ') + '.' }); avisou = true; } catch (e) { console.error(e); }
        }
      }
      const desfazer = () => {
        const e = Store.undo();
        if (!e) return;
        pruneSel();
        toast('Desfeito' + (e.label ? ': ' + e.label.toLowerCase() : '') + '.');
        if (avisou && e.label === rotulo && Ext.roll) { try { Ext.roll({ kind: 'aviso', titulo, resumo: 'Desfeito: as barras voltaram ao que eram antes deste ataque.' }); } catch (err) { console.error(err); } }
      };
      if (feitos.length) toast(`${rotulo}: aplicado em ${feitos.length} ${feitos.length === 1 ? 'token' : 'tokens'}.`, { action: 'Desfazer', run: desfazer });
      else toast('Nada mudou: nenhum dano passou.');
      if (o.depois) try { o.depois(linhas, barra); } catch (e) { console.error(e); }      // (lote 318) o golpe final, o fim do confronto
    };
    for (const el of [inDano, inMin, inMax]) el.addEventListener('input', paint);
    selBar.addEventListener('change', paint);
    const todos = on => { st.rows.forEach(r => { r.on = on; }); paint(); };
    // (lote 349) a vantagem no dano da arma
    const danoVd = { v: o.rolarDano && o.rolarDano.vant ? o.rolarDano.vant : 0, el: h('span', { class: 'atq-rd-vd' }) };
    const pintarDanoVd = () => danoVd.el.replaceChildren(vantBox('at-dano', danoVd.v, nv => { danoVd.v = nv; pintarDanoVd(); }, true));
    if (o.rolarDano) pintarDanoVd();
    /* (lote 383) o atributo do dano: um botão para cada um dos 5 de ataque (com o valor), e "Base" para o valor só da
       ficha, sem os itens. Vem marcado o da arma. */
    const rd = o.rolarDano, rdEscolha = h('div', { class: 'atq-rd-atr', role: 'group', 'aria-label': 'Atributo do dano' });
    const rotRolar = () => `🎲 Rolar o dano (${rd.rot} ${rd.valor}${rd.valor - rd.fixa > 0 ? ' · 1d' + (rd.valor - rd.fixa) + (rd.fixa ? ' + ' + rd.fixa : '') : ''})`;
    const btRolarDano = rd ? btn(rotRolar(), () => { const r = rd.rolar(danoVd.v); if (r && r.ok) { inDano.value = String(r.total); paint(); } }, { kind: 'small', id: 'at-rolar-dano' }) : null;
    const pintarAtr = () => {
      if (!rd || !Array.isArray(rd.opcoes) || !rd.escolher) return;
      rdEscolha.replaceChildren(...rd.opcoes.map(x => {
        const b = h('button', { type: 'button', class: 'atq-atr' + (x.k === rd.k ? ' on' : ''), 'aria-pressed': x.k === rd.k ? 'true' : 'false', 'data-atr': x.k, title: x.rot + ': ' + x.total + ' com tudo · ' + x.base + ' sem os itens' });
        b.append(h('b', { text: x.rot }), h('span', { text: ' ' + (rd.base ? x.base : x.total) }));
        b.onclick = () => { rd.escolher(x.k, rd.base); pintarAtr(); };
        return b;
      }), (() => { const l = h('label', { class: 'atq-atr-base', title: 'O valor só da ficha, sem somar equipamento e bônus' }); const c = h('input', { type: 'checkbox', id: 'at-dano-base' }); c.checked = !!rd.base; c.onchange = () => { rd.escolher(rd.k, c.checked); pintarAtr(); }; l.append(c, document.createTextNode(' Base (sem itens)')); return l; })());
      if (btRolarDano) PxIcones.por(btRolarDano, rotRolar());
    };
    pintarAtr();
    const campoEl = field('Elemento (a marca no chão)', selEl, 'stack'); campoEl.hidden = !!st.ef;
    const card = UI.modal({
      title: o.titulo ? 'Ataque com defesa · ' + String(o.titulo).replace(/^Aplicar a /, '') : 'Ataque com defesa', wide: true,
      onCancel: () => { fecharAtaque('cancelado'); if (o.aoCancelar) o.aoCancelar(); },
      body: h('div', { class: 'area atq' },
        h('div', { class: 'atq-top' }, field('Dano', inDano, 'stack'), field('Barra', selBar, 'stack'), field('Nome (opcional)', inNome, 'stack')),
        o.rolarDano ? h('div', { class: 'atq-rd' }, rdEscolha, btRolarDano, danoVd.el, note('Os dados rolam na tela de todos.')) : null,      // (lote 318; lote 349: com vantagem; lote 383: escolher o atributo)
        o.semEf ? null : EfeitosMestre.aba(st, 'at', () => { campoEl.hidden = !!st.ef; }),      // (lote 436) a aba Efeitos (com um efeito escolhido, o elemento some)
        campoEl,
        h('div', { class: 'field stack' }, h('span', { class: 'lb', text: 'Defesa que desconta' }), chips,
          note('Marque uma ou mais: elas se somam. Vale para os alvos com ficha.')),
        linhaModo,
        h('div', { class: 'atq-mm' }, field('Mínimo', inMin, 'stack'), field('Máximo', inMax, 'stack'), h('span', { class: 'note', text: 'O mínimo e o máximo valem depois do desconto.' })),
        pedidoEl,
        h('div', { class: 'area-bar' }, conta, h('span', { class: 'spacer' }), btn('Todos', () => todos(true), { kind: 'small' }), btn('Nenhum', () => todos(false), { kind: 'small' })),
        lista,
        toggle('at-avisar', st.avisar, v => { st.avisar = v; }, 'Avisar a mesa do resultado'),
        note('O aviso lista só quem os jogadores podem ver com números; token oculto nunca entra. Nada muda antes de "Aplicar", e dá para desfazer.')),
      actions: [{ label: 'Cancelar', run: () => { fecharAtaque('cancelado'); if (o.aoCancelar) o.aoCancelar(); } }, { label: o.animar ? 'Aplicar e atacar' : 'Aplicar', kind: 'primary', run: aplicar }],
    });
    st.card = card;
    K.live(paint);
    paint();
    // se a janela sumir por outro caminho (outra janela por cima, a página trocando de cena), o pedido não fica aberto
    atqRelogio = setInterval(() => { if (atq === st && !document.body.contains(card)) fecharAtaque('cancelado'); }, 1500);
  }

  /* ================= Shift+F: a rolagem geral (lote 6) =================
     O mesmo atributo para vários tokens de uma vez (a Percepção do grupo todo, por exemplo). O mestre escolhe na hora:
     pede aos jogadores (cada um rola pela mesa ao vivo, escolhendo a fixa; a janela mostra quem já rolou e o mestre
     rola os NPCs ali) ou rola por todos (cada linha com a fixa dela; um botão rola tudo). Cada rolagem vai para a mesa
     ao vivo como as outras (em segredo, a de um token oculto), e a janela diz quem tirou mais. Nada muda na cena. */
  let ger = null, gerRelogio = 0;
  const ATR_GERAL = ['FOR', 'DES', 'VIT', 'CAN', 'AGI', 'ESQ', 'FUR', 'PER', 'DFF', 'DFM', 'BLQ'];
  const nomeAtr = k => { const R = window.TC && window.TC.rules; return (R && R.NOMES && R.NOMES[k]) || k; };
  function encerrarGeral(fim) {
    const p = ger && ger.pedido;
    if (!p || p.fim) return;
    p.fim = fim;
    try { const P = ponte(); if (P && P.registro && P.registro.encerrar) P.registro.encerrar(p.id, fim); } catch (e) { console.error(e); }
  }
  function fecharGeral() {
    if (!ger) return;
    const faltava = ger.rows.some(r => r.on && r.st !== 'rolou' && ger.pedido && ger.pedido.chars.has(r.char));
    encerrarGeral(faltava ? 'cancelado' : 'aplicado');
    ger = null;
    clearInterval(gerRelogio); gerRelogio = 0;
  }
  // (lote 371) a rolagem geral também pede um teste de dados (o /t da mesa): cada dado é um teste, e conta quantos passaram
  const TESTE = '#T';
  const lerTesteGeral = txt => { const D = window.TC && TC.dice; if (!D) return { erro: 'Os dados da mesa ainda estão carregando.' }; const c = D.command('/t ' + String(txt || '')); return c.type === 'conta' ? { c } : { erro: String(c.message || 'Escreva o teste, como 4d20 > 10.').replace(/\/t /g, '') }; };
  function rolagemGeral() {
    if (!isGM()) { toast('A rolagem geral é do mestre.'); return; }
    fecharPop(); fecharEquip(); fecharGeral();
    const sc = Store.scene(), sel = selOf('tokens').filter(x => !x.prop && tokShown(x, sc));
    const todos = () => Store.scene().tokens.filter(x => !x.prop);
    const comFicha = t => !!(t && Fichas.ligado(t) && Fichas.podeRolar(t));
    const deJogador = () => todos().filter(t => comFicha(t) && Fichas.donoQueJoga(t));
    const conjuntos = [sel.length ? ['sel', `Os selecionados (${sel.length})`] : null, ['jog', `Os personagens dos jogadores (${deJogador().length})`], ['todos', `Todos os tokens da cena (${todos().length})`]].filter(Boolean);
    const P = ponte();
    const st = ger = {
      quem: sel.length ? 'sel' : deJogador().length ? 'jog' : 'todos',
      atr: ATR_GERAL.includes(App.opt.gerAtr) || App.opt.gerAtr === TESTE ? App.opt.gerAtr : App.opt.gerAtr === 'EMB' ? 'BLQ' : 'PER',
      rows: [], pedido: null, pedindo: false, cena: Store.S.current, card: null,
    };
    const linhasDe = quem => (quem === 'sel' ? sel.map(t => Store.get('tokens', t.id)).filter(Boolean) : quem === 'jog' ? deJogador() : todos())
      .map(t => ({ id: t.id, char: t.char || null, on: true, st: '', r: null, fixa: String(fixaAtual(t)), valor: String(valorMem.has(t.id) ? valorMem.get(t.id) : 40), vant: vantDe(t.id) }));
    st.rows = linhasDe(st.quem);
    const inTeste = h('input', { id: 'ger-teste', class: 'in', type: 'text', maxlength: 120, value: typeof App.opt.gerTeste === 'string' && App.opt.gerTeste ? App.opt.gerTeste : '4d20 > 10', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'O teste: os dados, o sinal e o alvo',
      title: 'Cada dado é um teste. Ex.: 4d20 > 10 · com bônus em cada dado: 4d20+2 > 10 · vários grupos: 5d20 > 10, 6d20 > 8',
      oninput: () => { App.opt.gerTeste = inTeste.value; zerar(); paint(); } });
    const ehTeste = () => st.atr === TESTE;
    const inNome = h('input', { id: 'ger-nome', class: 'in', type: 'text', maxlength: 40, placeholder: 'Percepção na floresta', autocomplete: 'off', 'aria-label': 'Nome da rolagem (opcional)' });
    const selQuem = inSelect('ger-quem', st.quem, conjuntos, v => { if (st.pedido && !st.pedido.fim) { toast('Há um pedido em aberto. Cancele o pedido para mudar.'); selQuem.value = st.quem; return; } st.quem = v; st.rows = linhasDe(v); paint(); });
    const chips = h('div', { class: 'chips ger-atr', id: 'ger-atr', role: 'group', 'aria-label': 'O que rolar' });
    const lista = h('ul', { class: 'area-list ger-list', id: 'ger-lista' }), conta = h('span', { class: 'area-count', id: 'ger-conta' });
    const testeEl = h('div', { class: 'field stack', id: 'ger-teste-campo' }, h('span', { class: 'lb', text: 'O teste (cada dado é um teste)' }), inTeste, h('small', { class: 'note', text: 'Ex.: 4d20 > 10 · com bônus em cada dado: 4d20+2 > 10 · vários grupos: 5d20 > 10, 6d20 > 8' }));
    const acoesEl = h('div', { class: 'atq-ped', id: 'ger-acoes' }), resumoEl = h('p', { class: 'ger-res', id: 'ger-resumo', role: 'status' });
    // tudo o que uma linha precisa, com a cena e a ficha de agora
    const ver = r => {
      const t = Store.get('tokens', r.id);
      if (!t) return null;
      if (ehTeste()) { const ficha = comFicha(t); return { t, ficha, dono: ficha ? Fichas.donoQueJoga(t) : null, valor: 0 }; }      // (lote 371)
      const ficha = comFicha(t), item = ficha ? Fichas.rolaveis(t).find(x => x[0] === st.atr) : null;
      const dono = ficha ? Fichas.donoQueJoga(t) : null;
      const valor = item ? item[2] : clamp(int(r.valor, 0), 0, 100000);
      return { t, ficha, dono, valor };
    };
    const lerFixa = (r, v) => Math.min(clamp(int(r.fixa, 0), 0, 99999), v.valor);
    const rolarPor = r => {
      const v = ver(r);
      if (!v || r.st === 'rolou') return false;
      if (ehTeste()) {      // (lote 371) o teste de dados: cada dado é um teste
        const lt = lerTesteGeral(inTeste.value);
        if (lt.erro) { toast(lt.erro); return false; }
        const res = TC.dice.rollConta(lt.c.grupos);
        if (!res.ok) { toast(v.t.name + ': ' + res.error); return false; }
        const noLugarT = !!(v.dono && st.pedido && !st.pedido.fim && st.pedido.chars.has(r.char));
        if (Ext.roll) { try { Ext.roll(Object.assign({ kind: 'conta', name: v.t.name, tokenId: v.t.id, ct: inTeste.value, rot: inNome.value.trim().slice(0, 40), grupos: res.grupos, passaram: res.passaram, falharam: res.falharam }, noLugarT ? { pedido: st.pedido.id, alvo: r.char } : {})); } catch (e) { console.error(e); } }
        r.st = 'rolou'; r.r = { total: res.passaram, det: TC.dice.contaVeredito(res), por: noLugarT ? 'pelo mestre' : '' };
        return true;
      }
      const fixa = lerFixa(r, v);
      // (no lugar de um jogador, com o pedido em aberto: a rolagem vale como a resposta dele, e o cartão dele mostra)
      const noLugar = !!(v.dono && st.pedido && !st.pedido.fim && st.pedido.chars.has(r.char));
      let res;
      if (v.ficha) res = Fichas.rolar(v.t, st.atr, fixa, null, noLugar ? { pedido: st.pedido.id, alvo: r.char } : null, r.vant);
      else {
        valorMem.set(v.t.id, v.valor);
        res = Combate.rolarFixa(v.valor, fixa, r.vant);
        if (typeof Especial !== 'undefined') res = Especial.noDado(v.t.id, res);      // (lote 322)
        if (res.ok && Ext.roll) { try { Ext.roll({ kind: 'atributo', name: v.t.name, tokenId: v.t.id, attr: '', attrNome: nomeAtr(st.atr) + ' (valor avulso)', atributo: res.atributo, fixa: res.fixa, d: res.dieValue, total: res.total, ...vantDaMesa(res) }); } catch (e) { console.error(e); } }
      }
      if (!res.ok) { toast(v.t.name + ': ' + res.error); return false; }
      if (v.ficha) guardarFixa(v.t, fixa);
      r.st = 'rolou'; r.r = { total: res.total, det: Combate.comoSaiu(res), por: noLugar ? 'pelo mestre' : '' };
      return true;
    };
    const zerar = () => { for (const r of st.rows) { r.st = ''; r.r = null; } };
    const paint = () => {
      if (ger !== st) return;
      const a = document.activeElement, card = K.card(), fid = a && a.id && card && card.contains(a) ? a.id : null;
      const travado = !!(st.pedido && !st.pedido.fim);
      chips.replaceChildren(...ATR_GERAL.map(k => h('button', { type: 'button', class: 'chip' + (st.atr === k ? ' on' : ''), id: 'ger-a-' + k, 'aria-pressed': String(st.atr === k), disabled: travado && st.atr !== k,
        title: travado ? 'O pedido aos jogadores já foi feito com este atributo' : nomeAtr(k), onclick: () => { if (st.atr === k) return; st.atr = k; App.opt.gerAtr = k; zerar(); paint(); } }, rot(k))),
        h('button', { type: 'button', class: 'chip' + (ehTeste() ? ' on' : ''), id: 'ger-a-teste', 'aria-pressed': String(ehTeste()), disabled: travado && !ehTeste(),
          title: 'Teste de dados: cada dado é um teste, e conta quantos passaram (como o /t da mesa)', onclick: () => { if (ehTeste()) return; st.atr = TESTE; App.opt.gerAtr = TESTE; zerar(); paint(); } }, 'Teste de dados'));      // (lote 371)
      inTeste.disabled = travado; testeEl.hidden = !ehTeste();
      selQuem.disabled = travado;
      const vs = st.rows.map(r => ({ r, v: ver(r) })).filter(x => x.v);
      const dentro = vs.filter(x => x.r.on), faltam = dentro.filter(x => x.r.st !== 'rolou');
      const jogFaltam = faltam.filter(x => x.v.dono), npcFaltam = faltam.filter(x => !x.v.dono || !(st.pedido && !st.pedido.fim && st.pedido.chars.has(x.r.char)));
      conta.textContent = `${dentro.length} de ${vs.length} marcados`;
      // pedir aos jogadores, ou rolar por todos
      const filhos = [];
      if (!travado) {
        if (P && P.registro && P.registro.pedir && jogFaltam.length) filhos.push(btn(st.pedindo ? 'Pedindo…' : 'Pedir aos jogadores', pedir, { icon: 'users', kind: 'small', id: 'ger-pedir', disabled: st.pedindo, title: 'Manda o pedido para a mesa ao vivo: cada jogador rola pelo personagem dele, escolhendo a fixa' }));
        if (faltam.length) filhos.push(btn(faltam.length === dentro.length ? 'Rolar tudo' : 'Rolar por quem falta', () => { for (const x of faltam) rolarPor(x.r); paint(); }, { icon: 'die', kind: 'small', id: 'ger-tudo', title: 'Você rola agora por todos os que faltam, cada um com a fixa da linha dele' }));
      } else {
        filhos.push(h('span', { class: 'note', text: jogFaltam.length ? 'Pedido feito: os jogadores rolam pela mesa ao vivo.' : 'Todos os jogadores já rolaram.' }),
          btn('Cancelar o pedido', () => { encerrarGeral('cancelado'); paint(); }, { kind: 'small', id: 'ger-despedir', title: 'Encerra o pedido na mesa ao vivo. O que já foi rolado continua valendo.' }));
        if (npcFaltam.length) filhos.push(btn('Rolar pelos NPCs', () => { for (const x of npcFaltam) rolarPor(x.r); paint(); }, { icon: 'die', kind: 'small', id: 'ger-npcs', title: 'Você rola agora pelos tokens que não são de jogador' }));
      }
      acoesEl.hidden = !filhos.length;
      acoesEl.replaceChildren(...filhos);
      lista.replaceChildren(...vs.map(({ r, v }, k) => {
        const t = v.t, esperando = !!(r.on && r.st !== 'rolou' && v.dono && st.pedido && !st.pedido.fim && st.pedido.chars.has(r.char));
        const como = !r.on ? 'fica de fora' : r.st === 'rolou' ? `rolou ${r.r.total}` + (r.r.det ? ` (${r.r.det})` : '') + (r.r.por ? ` · ${r.r.por}` : '') : esperando ? `esperando ${v.dono.name}` : 'falta rolar';
        const valor = ehTeste() ? null : v.ficha ? h('span', { class: 'ger-v', id: `ger-v-${k}`, title: nomeAtr(st.atr) + ' da ficha', text: `${rot(st.atr)} ${v.valor}` })
          : h('label', { class: 'atq-man' }, h('span', { text: rot(st.atr) }), h('input', { id: `ger-val-${k}`, class: 'in num', type: 'number', min: 1, max: 100000, step: 1, value: r.valor, disabled: r.st === 'rolou', 'aria-label': `Valor de ${t.name}`, title: 'Este token não tem ficha: o valor a rolar',
            onchange: e => { r.valor = String(e.target.value); paint(); } }));
        const fx = h('label', { class: 'atq-man' }, h('span', { text: 'fixando' }), h('input', { id: `ger-fx-${k}`, class: 'in num', type: 'number', min: 0, max: 99999, step: 1, value: r.fixa, disabled: r.st === 'rolou', 'aria-label': `Quanto fixar na rolagem de ${t.name}`,
          title: 'Regra da fixa: rola um dado de (valor − fixa) lados e soma a fixa', onchange: e => { r.fixa = String(e.target.value); paint(); } }));
        const acao = !r.on ? null : r.st === 'rolou' ? btn('Descartar', () => { r.st = ''; r.r = null; paint(); }, { kind: 'small', id: `ger-de-novo-${k}`, title: 'Descarta esta rolagem: a linha volta a esperar' })
          : btn(esperando ? 'Rolar por ele' : 'Rolar', () => { rolarPor(r); paint(); }, { icon: 'die', kind: 'small', id: `ger-rolar-${k}` });
        return h('li', { class: 'area-row atq-row' + (r.on ? '' : ' off') },
          h('div', { class: 'atq-1' },
            h('label', { class: 'area-who' },
              h('input', { type: 'checkbox', class: 'ck', id: `ger-on-${k}`, checked: r.on, disabled: esperando || r.st === 'rolou', 'aria-label': 'Incluir ' + t.name, onchange: e => { r.on = e.target.checked; paint(); } }),
              tokenAvatar(t, 26), h('span', { class: 'area-n', text: t.name + (t.hidden ? ' (oculto)' : '') })),
            h('span', { class: 'area-res' + (r.st === 'rolou' ? ' ger-tot' : ''), id: `ger-res-${k}`, text: r.st === 'rolou' ? String(r.r.total) : '' })),
          r.on ? h('div', { class: 'atq-2' }, h('span', { class: 'atq-como' + (r.st === 'rolou' ? '' : ' falta'), id: `ger-como-${k}`, text: como }), valor, r.st === 'rolou' || ehTeste() ? null : fx,
            r.st === 'rolou' || esperando || ehTeste() ? null : vantBox(`ger-${k}`, r.vant, nv => { r.vant = nv; guardarVant(t.id, nv); paint(); }, true), acao) : null);      // (lote 140)
      }));
      // quem tirou mais (do maior para o menor; empate fica na ordem da lista)
      const feitos = dentro.filter(x => x.r.st === 'rolou').slice().sort((p, q) => q.r.r.total - p.r.r.total);
      resumoEl.hidden = !feitos.length;
      resumoEl.textContent = feitos.length ? (ehTeste() ? 'Quantos passaram (do maior para o menor): ' : 'Do maior para o menor: ') + feitos.map(x => `${x.v.t.name} ${x.r.r.total}`).join(' · ') + (faltam.length ? ` (faltam ${faltam.length})` : '') : '';
      if (fid) { const n = document.getElementById(fid); if (n && !n.disabled) n.focus({ preventScroll: true }); }
    };
    function pedir() {
      const Pt = ponte();
      if (!Pt || !Pt.registro || !Pt.registro.pedir) { toast('Esta mesa ainda não recebe pedidos. Recarregue a página e tente de novo.'); return; }
      const vistos = new Set(), lst = [];
      for (const r of st.rows) {
        const v = ver(r);
        if (!v || !r.on || r.st === 'rolou' || !v.ficha || !v.dono || vistos.has(v.t.char)) continue;
        vistos.add(v.t.char); lst.push({ c: v.t.char, n: String((Fichas.get(v.t.char) || {}).nome || v.t.name).slice(0, 60) });
      }
      if (!lst.length) return;
      const teste = ehTeste(), lt = teste ? lerTesteGeral(inTeste.value) : null;
      if (lt && lt.erro) { toast(lt.erro); return; }
      st.pedindo = true; paint();
      Pt.registro.pedir(Object.assign({ rot: inNome.value.trim().slice(0, 40), alvos: lst }, teste ? { ct: inTeste.value.trim() } : { atr: st.atr })).then(res => {
        st.pedindo = false;
        if (ger !== st) { try { Pt.registro.encerrar(res.id, 'cancelado'); } catch (e) { /* a janela já fechou */ } return; }
        st.pedido = { id: res.id, fim: null, chars: new Set(lst.map(x => x.c)) };
        const oq = teste ? 'o teste ' + inTeste.value.trim() : nomeAtr(st.atr);
        toast(lst.length === 1 ? `Pedido enviado: ${lst[0].n} rola ${oq} pela mesa ao vivo.` : `Pedido enviado: ${lst.length} personagens rolam ${oq} pela mesa ao vivo.`);
        paint();
      }, err => { st.pedindo = false; if (ger === st) { toast((err && err.message) || 'O pedido não chegou à mesa. Tente de novo.'); paint(); } });
    }
    // o que um jogador rolou pela mesa ao vivo, a pedido (ver daMesa): confere se o personagem está no pedido, de quem
    // é a rolagem e se cabe no atributo dele
    st.chegou = (l, s) => {
      if (!st.pedido || st.pedido.fim || s.p !== st.pedido.id || !l.nova || typeof s.c !== 'string' || !st.pedido.chars.has(s.c)) return;
      const Pt = ponte(), eu = Pt ? Pt.estado.eu : null, ficha = Fichas.get(s.c);
      if (!ficha || !(l.autor_id === eu || (ficha.dono_id && ficha.dono_id === l.autor_id))) return;
      const total = Math.round(Number(s.v));
      const bm = n => { const x = Math.round(Number(n)); return isFinite(x) ? Math.max(-999, Math.min(999, x)) : 0; };
      const ma = bm(s.ma), mr = bm(s.mr), rolado = total - mr, sinal = n => (n < 0 ? '−' : '+') + Math.abs(n);
      let mudou = false;
      for (const r of st.rows) {
        const v = ver(r);
        if (!v || r.char !== s.c || !v.ficha || r.st === 'rolou') continue;
        const teto = Math.max(0, v.valor + ma);
        if (!isFinite(total) || rolado < 0 || rolado > teto) { toast(`A rolagem de ${v.t.name} (${isFinite(total) ? total : '?'}) não cabe em ${nomeAtr(st.atr)} dele agora (${v.valor}). Role por ele, se quiser.`); continue; }
        const dado = Math.round(Number(s.d)), fx = Math.round(Number(s.f)), at = Math.round(Number(s.a));
        const contaTxt = at === teto && dado >= 1 && fx >= 0 && fx + dado === rolado ? `${dado} no d${at - fx}${fx ? ' + ' + fx : ''}` : '';
        const bonus = [ma ? `${sinal(ma)} no atributo` : '', mr ? `${sinal(mr)} no resultado` : ''].filter(Boolean).join(' · ');
        r.st = 'rolou'; r.r = { total, det: [contaTxt, bonus].filter(Boolean).join(' · '), por: l.autor_id === eu ? 'pelo mestre' : '' };
        mudou = true;
      }
      if (mudou) paint();
    };
    const todosMarcados = on => { for (const r of st.rows) if (r.st !== 'rolou') r.on = on; paint(); };
    const card = UI.modal({
      title: 'Rolagem geral', wide: true,
      onCancel: fecharGeral,
      body: h('div', { class: 'area atq ger' },
        h('div', { class: 'atq-top' }, field('Quem rola', selQuem, 'stack'), field('Nome (opcional)', inNome, 'stack')),
        h('div', { class: 'field stack' }, h('span', { class: 'lb', text: 'O que rolar' }), chips),
        testeEl,
        acoesEl,
        h('div', { class: 'area-bar' }, conta, h('span', { class: 'spacer' }), btn('Todos', () => todosMarcados(true), { kind: 'small' }), btn('Nenhum', () => todosMarcados(false), { kind: 'small' })),
        lista, resumoEl,
        note('Cada rolagem vai para a mesa ao vivo, como as outras (a de um token oculto, em segredo). Nada muda na cena.')),
      actions: [{ label: 'Fechar', kind: 'primary', run: fecharGeral }],
    });
    st.card = card;
    K.live(paint);
    paint();
    // se a janela sumir por outro caminho (outra janela por cima, a página trocando de cena), o pedido não fica aberto
    gerRelogio = setInterval(() => { if (ger === st && !document.body.contains(card)) fecharGeral(); }, 1500);
  }
  // Chegou da mesa ao vivo uma linha com recado para as Cenas (ver 11-boot.js): a defesa rolada a pedido, ou o
  // atributo da rolagem geral.
  function daMesa(l) {
    const s = l && l.dados && l.dados.sis;
    if (!s || typeof s !== 'object' || !isGM()) return;
    if (s.t === 'rd' && atq) { try { atq.chegou(l, s); } catch (e) { console.error(e); } }
    if ((s.t === 'ra' || s.t === 'rt') && ger) { try { ger.chegou(l, s); } catch (e) { console.error(e); } }      // (lote 371: rt, o teste de dados)
  }
  window.addEventListener('pagehide', () => { if (atq) encerrarPedido('cancelado'); if (ger) encerrarGeral('cancelado'); });
  // a cena aberta passou a ser outra: os alvos eram da cena de antes, então a janela do ataque fecha (e o pedido, se havia, é cancelado)
  Store.on('scene', () => {
    if (atq && atq.cena !== Store.S.current) { const c = atq.card; fecharAtaque('cancelado'); if (c && K.card() && K.card().contains(c)) UI.closeModal(); }
    if (ger && ger.cena !== Store.S.current) { const c = ger.card; fecharGeral(); if (c && K.card() && K.card().contains(c)) UI.closeModal(); }
    if (pop) { try { pintarPop(); } catch (e) { fecharPop(); } }
  });

  // A cada redesenho geral: a janelinha de atributos acompanha (valores da ficha, turno, token que saiu).
  function refresh() {
    if (pop) { try { pintarPop(); } catch (e) { console.error(e); fecharPop(); } }
    if (epop) { try { pintarEquip(); } catch (e) { console.error(e); fecharEquip(); } }
  }

  return { vantBox, atacarComMana, botaoMana, manaDe, podeMana, MANA_ATR, nomeAtrMana, atributos, alternar, podeAtributos, disputa, grupo, ataque, podeAtaque, terrainPanel, inisBox, fixaAtual, guardarFixa, daMesa, refresh, fechar: fecharPop, aberto: () => !!pop,
    equipamentos, fecharEquip, equipAberto: () => !!epop, rolagemGeral, quemDescansa, podeDescanso, descansoCurto };
})();
