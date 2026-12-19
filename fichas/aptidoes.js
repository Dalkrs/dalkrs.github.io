/* Tiny Cats · Fichas · as aptidões (lote 131).
   A aba "Aptidões" da ficha: o que o personagem faz cada vez melhor com a prática (Furtividade, Rastreio, Pescar…).
   Só quem mestra cria, uma a uma, e cada uma tem a barrinha secreta de XP: +1/+5 ou "+15 -4" (Enter). Cheia, o botão
   "Subir de nível" acende. O mestre também escreve o que cada nível dá e pode deixar uma aptidão secreta.
   Quem joga vê o nome, a descrição e o nível das que não são secretas — sem a barra e sem o texto do nível.
   Na aba Mesa (só do mestre), o quadro "Aptidões dos personagens" junta as de todos os personagens de jogador, para dar
   XP sem abrir ficha por ficha.
   A conta é de TC.aptidoes; a lista inteira fica com o mestre (FichasMesa.aptSegDe / porAptSeg, em fichas:segredos).
   (lote 171) A biblioteca: toda aptidão criada vira um molde guardado (fichas:segredos, aptBib; fora de uma mesa, neste
   navegador). "+ Nova aptidão" abre a biblioteca: pôr uma que já existe em outra ficha (nível 1, barra vazia) ou criar
   uma nova. As cópias ficam ligadas: mudar o texto numa ficha muda em todas (o nível e a barra de cada uma ficam). */
const ICONE_APT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16M7 16l3-8 4 5 3-9"/></svg>';
/* (lote 175) A mesma tela serve às Desvantagens (o inverso: o que atrapalha o personagem e pode piorar). C diz os nomes,
   onde cada lista mora e o prefixo dos data-*: 'apt' (as aptidões) ou 'dsv' (as desvantagens). */
const fazerListaDeNivel = C => {
  'use strict';
  const P = C.p;
  const A = () => window.TC && TC.aptidoes;
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null);
  const X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const naMesa = () => !!(M() && M().ativo());
  const mestra = () => !naMesa() || M().mestre();
  const usa = pc => !!pc && !pc.petDe;
  const pcDe = id => (typeof S !== 'undefined' ? (S.personagens || []).find(p => p.id === id) : null) || null;
  const novoId = () => 'ap_' + Math.random().toString(36).slice(2, 10);
  const novoMoldeId = () => 'am_' + Math.random().toString(36).slice(2, 10);
  const CHAVE_LOCAL = C.local;
  const ICONE = C.icone;

  /* ---------- (lote 171) a biblioteca de moldes ---------- */
  function bibDe() {
    if (!A()) return [];
    if (naMesa()) return A().normBib(M().mestre() && S.segredos && S.segredos[C.bib]);
    try { return A().normBib(JSON.parse(localStorage.getItem(CHAVE_LOCAL) || '[]')); } catch (_) { return []; }
  }
  function porBib(lista) {
    const b = A().normBib(lista);
    if (naMesa()) {
      if (!M().mestre()) return;
      const s = S.segredos && typeof S.segredos === 'object' && !Array.isArray(S.segredos) ? S.segredos : (S.segredos = {});
      if (b.length) s[C.bib] = b; else delete s[C.bib];
    } else { try { if (b.length) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(b)); else localStorage.removeItem(CHAVE_LOCAL); } catch (_) { /* sem espaço */ } }
  }
  const fichasComApt = () => (typeof S !== 'undefined' ? (S.personagens || []) : []).filter(usa);
  const todasListas = () => { const o = {}; for (const pc of fichasComApt()) o[pc.id] = listaDe(pc); return o; };
  // guarda na biblioteca o que ainda não está nela (as aptidões que já existiam antes do lote 171, por exemplo)
  function semearTudo() {
    if (!A() || !mestra()) return false;
    const r = A().semear(bibDe(), todasListas(), novoMoldeId);
    if (!r.mudou) return false;
    for (const pid of Object.keys(r.listas)) { const pc = pcDe(pid); if (pc) gravar(pc, r.listas[pid], true); }
    porBib(r.bib);
    if (typeof save === 'function') save();
    return true;
  }
  let semeado = '';
  const semearUmaVez = () => { const k = naMesa() ? 'mesa' : 'local'; if (semeado === k) return; semeado = k; semearTudo(); };
  // uma foto de tudo (para o Desfazer de uma mudança que passou por várias fichas)
  const foto = () => ({ bib: bibDe(), listas: todasListas() });
  function voltarFoto(f) {
    for (const pid of Object.keys(f.listas)) { const pc = pcDe(pid); if (pc) gravar(pc, f.listas[pid], true); }
    porBib(f.bib);
    if (typeof save === 'function') save();
    for (const pid of Object.keys(f.listas)) { const pc = pcDe(pid); if (pc) repintar(pc); }
  }
  /* depois de criar ou editar: o molde guarda o texto mais novo, e as outras fichas ligadas a ele recebem o mesmo texto
     → quantas outras fichas mudaram */
  function espalhar(pc, a) {
    if (!a || !a.m) return 0;
    const mo = A().moldeDaAptidao(a, a.m), b = bibDe().filter(x => x.id !== a.m);
    b.push(mo); porBib(b);
    let n = 0;
    for (const outro of fichasComApt()) {
      if (outro.id === pc.id) continue;
      const r = A().aplicarMolde(listaDe(outro), mo);
      if (r.mudou) { gravar(outro, r.lista, true); n++; }
    }
    return n;
  }

  // a lista inteira (quem mestra) ou a que o jogador vê
  function listaDe(pc) {
    if (!A() || !pc) return [];
    if (!mestra()) return C.soMestre ? [] : A().doJogador(pc.estado, C.est);
    const seg = naMesa() ? M().listaSegDe(pc, C.seg) : null;
    return A().norm(seg || (pc.estado && pc.estado[C.est]) || []);
  }
  const prontasDe = pc => (mestra() && A() ? A().prontas(listaDe(pc)).length : 0);
  function gravar(pc, lista, semSalvar) {
    const est = Object.assign({}, pc.estado || {});
    if (naMesa()) { M().porListaSeg(pc, C.seg, lista); const pub = C.soMestre ? [] : A().publica(lista); if (pub.length) est[C.est] = pub; else delete est[C.est]; }      // (lote 373) soMestre: o jogador nunca recebe
    else if (lista.length) est[C.est] = lista; else delete est[C.est];
    pc.estado = est;
    if (!semSalvar && typeof save === 'function') save();
  }
  // uma mudança (com "Desfazer"); avisa quando a barra acabou de encher
  function mexer(pc, op, avisar, focar) {
    if (!A() || !mestra()) return;
    const molde = op && (op.t === 'nova' || op.t === 'editar'), f0 = molde ? foto() : null;
    if (op && op.t === 'nova' && !op.m) op = Object.assign({}, op, { m: novoMoldeId() });   // (lote 171) a nova já nasce na biblioteca
    const antes = listaDe(pc), r = A().mudar(antes, op);
    if (!r.mudou) return;
    gravar(pc, r.lista, molde);
    const outras = molde ? espalhar(pc, r.a) : 0;
    if (molde && typeof save === 'function') save();
    repintar(pc, focar);
    if (outras) for (const o of fichasComApt()) if (o.id !== pc.id) repintar(o);
    const ex = X(); if (!ex) return;
    const nome = pc.nome || 'O personagem';
    if (molde) { ex.aviso(avisar + (outras ? ' O texto também mudou em ' + (outras === 1 ? 'outra ficha' : outras + ' outras fichas') + '.' : ''), 'Desfazer', () => voltarFoto(f0)); return; }
    if (r.pronta && r.a) ex.aviso(r.a.n + ' de ' + nome + ' ' + C.pode + '.', C.sobeJa, () => mexer(pc, { t: 'subir', id: r.a.id }, 'subiu'), 10000);
    else if (avisar === 'subiu' && r.a) ex.aviso(r.a.n + ' de ' + nome + ' ' + C.subiu + ' ' + r.a.nv + '.', 'Desfazer', () => { gravar(pc, antes); repintar(pc); });
    else if (avisar) ex.aviso(avisar, 'Desfazer', () => { gravar(pc, antes); repintar(pc); });
  }

  /* ---------- o desenho ---------- */
  function barra(a) {
    if (a.ct) {      // (lote 373) o contador: agora de máximo, na cor que o mestre escolheu (e quadradinhos, se o máximo for pequeno)
      const cor = a.cor ? ` style="--ct:${a.cor}"` : '';
      const pontos = a.max <= 20 ? `<span class="ctpontos"${cor} aria-hidden="true">${Array.from({ length: a.max }, (_, i) => `<i class="${i < a.xp ? 'on' : ''}"></i>`).join('')}</span>` : `<div class="aptbar ctbar"${cor}><i style="width:${Math.round(A().fracao(a) * 100)}%"></i></div>`;
      return `<span class="ctlinha" role="img" aria-label="${e(a.n + ': ' + a.xp + ' de ' + a.max)}">${pontos}</span><span class="aptxp ctnum"><b>${a.xp}</b> de ${a.max}</span>`;
    }
    const pct = Math.round(A().fracao(a) * 100), teto = A().noTeto(a);
    return `<div class="aptbar${A().pronta(a) ? ' cheia' : ''}" role="img" aria-label="${e(teto ? 'Nível máximo' : 'XP ' + a.xp + ' de ' + a.max)}"><i style="width:${pct}%"></i></div>
      <span class="aptxp">${teto ? 'nível máximo' : a.xp + ' / ' + a.max + ' XP'}</span>`;
  }
  // um cartão (quem mestra); `chave` = "personagem|aptidão"
  function cartaoMestre(pc, a, curto) {
    const k = e(pc.id + '|' + a.id), pr = A().pronta(a), tx = A().textoDoNivel(a);
    if (a.ct) {      // (lote 373) o cartão do contador: −1 e +1 grandes e a conta (+2 −1)
      return `<div class="aptcard ctcard" data-${P}c="${k}">
        <div class="apttopo"><b class="aptnome">${e(a.n)}</b><span class="aptnv">Contador</span>
          <span class="aptacoes"><button type="button" class="mini" data-${P}ed="${k}">Editar</button></span></div>
        ${!curto && a.d ? `<p class="aptd">${e(a.d)}</p>` : ''}
        <div class="aptlinha">${barra(a)}</div>
        <div class="aptmais"><button type="button" class="mini ctbt" data-${P}xp="${k}|-1" ${a.xp <= 0 ? 'disabled' : ''} aria-label="${e('Tirar 1 de ' + a.n)}">−1</button><button type="button" class="mini ctbt" data-${P}xp="${k}|1" ${a.xp >= a.max ? 'disabled' : ''} aria-label="${e('Somar 1 em ' + a.n)}">+1</button>
          <input type="text" inputmode="numeric" data-${P}conta="${k}" placeholder="+2 −1" aria-label="${e(a.n + ': escreva +2, −1 ou +2 −1 e aperte Enter')}" autocomplete="off"></div>
      </div>`;
    }
    const olho = naMesa() && !C.soMestre ? `<button type="button" class="olho" data-${P}olho="${k}" aria-pressed="${!a.oc}" title="${a.oc ? `Secreta: o jogador não vê esta ${C.n}. Clique para mostrar.` : 'O jogador vê o nome, a descrição e o nível. Clique para deixar secreta.'}" aria-label="${e(a.n + ': ' + (a.oc ? 'secreta' : 'o jogador vê'))}">${a.oc ? M().OLHO_FECHADO : M().OLHO}</button>` : '';
    return `<div class="aptcard${a.oc ? ' guardada' : ''}${pr ? ' pronta' : ''}" data-${P}c="${k}">
      <div class="apttopo"><b class="aptnome">${e(a.n)}</b><span class="aptnv">Nível ${a.nv}<small> de ${a.teto}</small></span>
 ${a.oc && naMesa() && !C.soMestre ? `<span class="tagseg" title="Só você vê esta ${C.n}">secreta</span>` : ''}
        <span class="aptacoes">${olho}<button type="button" class="mini" data-${P}ed="${k}">Editar</button></span></div>
      ${!curto && a.d ? `<p class="aptd">${e(a.d)}</p>` : ''}
      ${!curto && tx ? `<p class="apttx"><span class="eyebrow">Nível ${a.nv}</span> ${e(tx)}</p>` : ''}
      <div class="aptlinha">${barra(a)}</div>
      ${A().noTeto(a) ? '' : `<div class="aptmais">
        <button type="button" class="mini" data-${P}xp="${k}|1">+1</button><button type="button" class="mini" data-${P}xp="${k}|5">+5</button>
        <input type="text" inputmode="numeric" data-${P}conta="${k}" placeholder="+15 −4" aria-label="${e('XP para ' + a.n + ': escreva +15, −4 ou +15 −4 e aperte Enter')}" autocomplete="off">
        ${pr ? `<button type="button" class="primary mini aptsobe" data-${P}sobe="${k}">${C.sobe}</button>` : ''}
      </div>`}
    </div>`;
  }
  function cartaoJogador(a) {
    return `<div class="aptcard"><div class="apttopo"><b class="aptnome">${e(a.n)}</b><span class="aptnv">Nível ${a.nv}</span></div>${a.d ? `<p class="aptd">${e(a.d)}</p>` : ''}</div>`;
  }
  function painel(pc) {
    if (!A() || !usa(pc)) return '';
    if (C.soMestre && !mestra()) return '';      // (lote 373) a aba toda é só de quem mestra
    const ls = listaDe(pc), M_ = mestra();
    const vazio = M_ ? C.vazioM : C.vazioJ;
    return `<div class="panel" id="${C.idPainel}" data-${P}pc="${e(pc.id)}">
      <div class="hd"><span class="eyebrow">${ICONE} ${C.Ns}</span>
        <span class="hint" style="margin-left:auto">${C.soMestre ? C.hint : M_ ? (naMesa() ? 'só você vê a barra e o texto de cada nível' : C.hint) : C.hint}</span>
        ${M_ ? `<button type="button" class="mini primary" data-${P}nova>+ Nova ${C.n}</button>` : ''}</div>
      <div class="bd"><div class="apts">${ls.map(a => (M_ ? cartaoMestre(pc, a) : cartaoJogador(a))).join('') || `<div class="hint">${vazio}</div>`}</div></div>
    </div>`;
  }
  // o quadro da aba Mesa: os personagens de jogador (da campanha em vista) e as aptidões deles
  function quadroMesa() {
    if (!A() || !mestra() || typeof S === 'undefined') return '';
    const camp = naMesa() ? M().campEmVista() : null;
    const pcs = (S.personagens || []).filter(pc => usa(pc) && (naMesa() ? M().deJogador(pc) && !M().encerrada(pc._camp) && (!camp || !pc._camp || pc._camp === camp) : true));
    const blocos = pcs.map(pc => {
      const ls = listaDe(pc), n = A().prontas(ls).length;
      return `<div class="aptpc"><div class="aptpchd"><b>${e(pc.nome || 'Sem nome')}</b>${n ? `<span class="aptpronto">${n === 1 ? '1 ' + C.pronta1 : n + ' ' + C.prontas}</span>` : ''}
        <button type="button" class="mini" data-${P}novapc="${e(pc.id)}" style="margin-left:auto">+ ${C.N}</button></div>
        <div class="apts curto">${ls.map(a => cartaoMestre(pc, a, true)).join('') || `<div class="hint">Nenhuma ${C.n}.</div>`}</div></div>`;
    }).join('');
    return `<div class="panel" id="${C.idMesa}" style="margin-top:18px">
      <div class="hd"><span class="eyebrow">${ICONE} ${C.Ns} dos personagens</span><span class="hint" style="margin-left:auto">${C.dicaMesa}</span></div>
      <div class="bd">${blocos || '<div class="hint">Nenhum personagem de jogador ainda.</div>'}</div></div>`;
  }

  /* ---------- o editor ---------- */
  function editor(pc, aid) {
    const ex = X(); if (!ex || !A() || !mestra()) return;
    const a = aid ? listaDe(pc).find(x => x.id === aid) : null, PD = A().PADRAO, L = A().LIM;
    const v = a || { n: '', d: '', nv: 1, teto: PD.teto, xp: 0, max: C.contador ? 9 : PD.max, tx: {}, oc: false, ct: !!C.contador };
    const ligadas = a && a.m ? (A().usos(todasListas())[a.m] || []).filter(id => id !== pc.id).map(id => (pcDe(id) || {}).nome || 'sem nome') : [];
    const niveis = t => Array.from({ length: t }, (_, i) => i + 1).map(i => `<label class="f aptnvtx"><span class="eyebrow">Nível ${i}</span><textarea rows="1" data-${P}tx="${i}" maxlength="${L.texto}" placeholder="${C.exTx(i)}">${e((v.tx || {})[i] || '')}</textarea></label>`).join('');
    const { m, fechar, guardar } = ex.janela(a ? `${C.N} de ` + (pc.nome || 'personagem') : `Nova ${C.n} para ` + (pc.nome || 'o personagem'), `
      ${ligadas.length ? `<p class="hint" style="margin:0 0 8px">Esta ${C.n} também está ${ligadas.length === 1 ? 'na ficha de ' + e(ligadas[0]) : 'em ' + ligadas.length + ' outras fichas (' + e(ligadas.join(', ')) + ')'}. Mudar o nome, a descrição, o nível máximo, o XP para ${C.verbo} ou o texto dos níveis muda em todas. O nível e a barra de cada ficha não mudam.</p>` : ''}
      <label class="f"><span class="eyebrow">Nome</span><input data-${P}n maxlength="${L.nome}" value="${e(v.n)}" placeholder="${C.ex1}" autocomplete="off"></label>
      ${C.contador ? `<div class="f"><span class="eyebrow">Tipo de barra</span><div class="cttipos" role="radiogroup" aria-label="Tipo de barra">
        <label class="cttipo"><input type="radio" name="${P}tipo" value="ct" ${v.ct ? 'checked' : ''}><b>Contador</b><small>Agora de máximo, sobe e desce (ex.: Caudas 3 de 9)</small></label>
        <label class="cttipo"><input type="radio" name="${P}tipo" value="nv" ${v.ct ? '' : 'checked'}><b>De nível</b><small>Enche com XP e sobe de nível, com o texto de cada nível (como a aptidão)</small></label></div></div>
        <label class="f"><span class="eyebrow">Cor da barra</span><input type="color" data-${P}cor value="${e(v.cor || '#e6ab4f')}"></label>` : ''}
      <label class="f"><span class="eyebrow">${C.soMestre ? 'Descrição curta (só você vê)' : 'Descrição curta (o jogador vê)'}</span><textarea rows="2" data-${P}d maxlength="${L.desc}" placeholder="${C.exD}">${e(v.d)}</textarea></label>
      ${C.contador ? `<div class="aptnums" data-${P}ctnums ${v.ct ? '' : 'hidden'}>
        <label class="f"><span class="eyebrow">Agora</span><input type="number" min="0" max="${L.max}" data-${P}ctv value="${v.ct ? v.xp : 0}"></label>
        <label class="f"><span class="eyebrow">Máximo</span><input type="number" min="1" max="${L.max}" data-${P}ctmax value="${v.ct ? v.max : 9}"></label></div>` : ''}
      <div class="aptnums" data-${P}nvnums ${v.ct ? 'hidden' : ''}>
        <label class="f"><span class="eyebrow">Nível agora</span><input type="number" min="1" max="${L.teto}" data-${P}nv value="${v.nv}"></label>
        <label class="f"><span class="eyebrow">Nível máximo</span><input type="number" min="1" max="${L.teto}" data-${P}teto value="${v.teto}"></label>
        <label class="f"><span class="eyebrow">XP para ${C.verbo}</span><input type="number" min="1" max="${L.max}" data-${P}max value="${v.max}"></label>
        <label class="f"><span class="eyebrow">XP na barra</span><input type="number" min="0" data-${P}xpv value="${v.xp}"></label>
      </div>
      ${naMesa() && !C.soMestre ? `<label class="chk" style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" data-${P}oc ${v.oc ? 'checked' : ''}> Secreta (o jogador não vê esta ${C.n})</label>` : ''}
      <div data-${P}nvtx ${v.ct ? 'hidden' : ''}><span class="eyebrow" style="display:block;margin-top:10px">O que cada nível dá (só você vê)</span>
      <div data-${P}niveis>${niveis(v.teto)}</div></div>
      <p class="hint itjerro" data-${P}erro hidden></p>
      <div class="modalacts">${a ? `<button type="button" class="danger" data-${P}tira>Tirar ${C.n}</button>` : ''}<span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-${P}ok>${a ? 'Salvar' : 'Criar'}</button></span></div>`, 560);
    const nome = q(m, `[data-${P}n]`), erro = q(m, `[data-${P}erro]`), teto = q(m, `[data-${P}teto]`), caixa = q(m, `[data-${P}niveis]`);
    const txs = () => { const o = {}; qa(m, `[data-${P}tx]`).forEach(t => { if (t.value.trim()) o[t.dataset[P + 'tx']] = t.value; }); return o; };
    teto.oninput = () => { const t = Math.max(1, Math.min(L.teto, Math.round(+teto.value) || 1)), guardado = Object.assign({}, v.tx, txs()); v.tx = guardado; caixa.innerHTML = niveis(t); };
    nome.focus();
    // (lote 373) trocar o tipo mostra os campos certos
    const tipoCt = () => { const r = q(m, `input[name="${P}tipo"]:checked`); return !!r && r.value === 'ct'; };
    qa(m, `input[name="${P}tipo"]`).forEach(r => r.onchange = () => { const c = tipoCt(); const a1 = q(m, `[data-${P}ctnums]`), a2 = q(m, `[data-${P}nvnums]`), a3 = q(m, `[data-${P}nvtx]`); if (a1) a1.hidden = !c; if (a2) a2.hidden = c; if (a3) a3.hidden = c; });
    q(m, `[data-${P}ok]`).onclick = () => {
      const n = nome.value.trim();
      if (!n) { erro.textContent = `Escreva o nome da ${C.n}.`; erro.hidden = false; nome.focus(); return; }
      const oc = q(m, `[data-${P}oc]`);
      let campos = { n, d: q(m, `[data-${P}d]`).value, nv: +q(m, `[data-${P}nv]`).value, teto: +teto.value, max: +q(m, `[data-${P}max]`).value, xp: +q(m, `[data-${P}xpv]`).value, tx: txs(), oc: oc ? oc.checked : false };
      if (C.contador) {      // (lote 373) o tipo e a cor
        const cor = q(m, `[data-${P}cor]`);
        campos.cor = cor ? cor.value : '';
        campos.ct = tipoCt();
        if (campos.ct) { campos.max = Math.max(1, Math.round(+q(m, `[data-${P}ctmax]`).value) || 1); campos.xp = Math.max(0, Math.min(campos.max, Math.round(+q(m, `[data-${P}ctv]`).value) || 0)); campos.nv = 1; campos.teto = 1; campos.tx = {}; }
      }
      fechar();
      if (a) mexer(pc, Object.assign({ t: 'editar', id: a.id }, campos), `A ${C.n} ` + n + ' foi salva.');
      else mexer(pc, Object.assign({ t: 'nova', id: novoId() }, campos), `A ${C.n} ` + n + ' foi criada para ' + (pc.nome || 'o personagem') + '.');
    };
    // (lote 241) "Salvar e fechar" ao clicar fora: sem nome, ganha um ("… sem nome") para não perder o que foi escrito
    if (guardar) guardar({ salvar: () => { if (!nome.value.trim()) nome.value = `${C.N} sem nome`; q(m, `[data-${P}ok]`).click(); } });
    const tira = q(m, `[data-${P}tira]`);
    if (tira) tira.onclick = () => {
      if (tira.dataset.certeza !== '1') { tira.dataset.certeza = '1'; tira.textContent = 'Clique de novo para tirar'; return; }
      fechar(); mexer(pc, { t: 'tirar', id: a.id }, `A ${C.n} ` + a.n + ' saiu da ficha de ' + (pc.nome || 'o personagem') + '.');
    };
  }

  /* ---------- (lote 171) "+ Nova aptidão": a biblioteca ---------- */
  function escolher(pc) {
    const ex = X(); if (!ex || !A() || !mestra()) return;
    semearTudo();
    const corpo = () => {
      const bib = bibDe(), us = A().usos(todasListas()), tem = new Set(listaDe(pc).map(a => a.m).filter(Boolean));
      const linha = mo => {
        const quem = us[mo.id] || [], ja = tem.has(mo.id);
        return `<div class="aptbib" data-${P}bib="${e(mo.id)}" data-busca="${e(A().chave(mo.n + ' ' + mo.d))}">
          <div class="aptbibt"><b>${e(mo.n)}</b><span class="hint">${mo.ct ? 'contador até ' + mo.max : 'nível máximo ' + mo.teto + ' · ' + mo.max + ' XP para ' + C.verbo} · ${quem.length === 1 ? 'em 1 ficha' : 'em ' + quem.length + ' fichas'}</span>
            ${mo.d ? `<span class="aptd">${e(mo.d)}</span>` : ''}</div>
          <span class="aptbiba">${ja ? '<span class="hint">já está nesta ficha</span>' : `<button type="button" class="mini primary" data-${P}por="${e(mo.id)}">Pôr na ficha</button>`}
            ${quem.length ? '' : `<button type="button" class="mini danger" data-${P}tirabib="${e(mo.id)}" title="Nenhuma ficha usa: pode tirar da biblioteca">Tirar</button>`}</span>
        </div>`;
      };
      return `<p class="hint" style="margin:0 0 8px">Toda ${C.n} que você cria fica guardada aqui. Puxe uma para ${e(pc.nome || 'esta ficha')}: ela começa ${C.contador ? 'vazia (o contador em 0, a de nível no nível 1)' : 'no nível 1, com a barra vazia'}.</p>
        ${bib.length > 6 ? `<input class="inm" data-${P}busca placeholder="Procurar (${C.ex1})" aria-label="Procurar na biblioteca de ${C.ns}" autocomplete="off" style="width:100%;margin-bottom:8px">` : ''}
        <div class="aptbibl">${bib.map(linha).join('') || `<p class="hint" style="margin:0">A biblioteca ainda está vazia. A primeira ${C.n} que você criar entra nela.</p>`}</div>
        <div class="modalacts"><span style="margin-left:auto;display:flex;gap:8px"><button type="button" data-jcancela>Cancelar</button><button type="button" class="primary" data-${P}criar>+ Criar uma nova</button></span></div>`;
    };
    const { m, fechar } = ex.janela(`${C.N} para ` + (pc.nome || 'o personagem'), corpo(), 600);
    const ligarJ = () => {
      q(m, `[data-${P}criar]`).onclick = () => { fechar(); editor(pc, null); };
      const busca = q(m, `[data-${P}busca]`);
      if (busca) { busca.focus(); busca.oninput = () => { const t = A().chave(busca.value); qa(m, `[data-${P}bib]`).forEach(l => { l.hidden = !!t && !l.dataset.busca.includes(t); }); }; }
      qa(m, `[data-${P}por]`).forEach(b => b.onclick = () => {
        const mo = bibDe().find(x => x.id === b.dataset[P + 'por']), a = mo && A().doMolde(mo, novoId());
        if (!a) return;
        fechar();
        mexer(pc, Object.assign({ t: 'nova' }, a), `A ${C.n} ` + a.n + ' foi posta na ficha de ' + (pc.nome || 'o personagem') + '.');
      });
      qa(m, `[data-${P}tirabib]`).forEach(b => b.onclick = () => {
        if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Clique de novo'; return; }
        const antes = bibDe(), mo = antes.find(x => x.id === b.dataset[P + 'tirabib']);
        porBib(antes.filter(x => x.id !== b.dataset[P + 'tirabib']));
        if (typeof save === 'function') save();
        const bd = q(m, '.bd'); bd.innerHTML = corpo(); qa(m, '[data-jcancela]').forEach(x => x.onclick = fechar); ligarJ();
        if (mo) ex.aviso(`A ${C.n} ` + mo.n + ' saiu da biblioteca.', 'Desfazer', () => { porBib(antes); if (typeof save === 'function') save(); });
      });
    };
    ligarJ();
  }

  /* ---------- os cliques ---------- */
  const partes = k => { const i = k.indexOf('|'); return [pcDe(k.slice(0, i)), k.slice(i + 1)]; };
  function ligar(host, pcFicha) {
    if (!host || !mestra()) return;
    semearUmaVez();
    const nova = q(host, `[data-${P}nova]`); if (nova && pcFicha) nova.onclick = () => escolher(pcFicha);
    qa(host, `[data-${P}novapc]`).forEach(b => b.onclick = () => { const pc = pcDe(b.dataset[P + 'novapc']); if (pc) escolher(pc); });
    qa(host, `[data-${P}ed]`).forEach(b => b.onclick = () => { const [pc, id] = partes(b.dataset[P + 'ed']); if (pc) editor(pc, id); });
    qa(host, `[data-${P}xp]`).forEach(b => b.onclick = () => { const k = b.dataset[P + 'xp'], j = k.lastIndexOf('|'), [pc, id] = partes(k.slice(0, j)); if (pc) mexer(pc, { t: 'xp', id, d: +k.slice(j + 1) }, null, `[data-${P}xp="` + k + '"]'); });
    qa(host, `[data-${P}sobe]`).forEach(b => b.onclick = () => { const [pc, id] = partes(b.dataset[P + 'sobe']); if (pc) mexer(pc, { t: 'subir', id }, 'subiu'); });
    qa(host, `[data-${P}olho]`).forEach(b => b.onclick = () => {
      const [pc, id] = partes(b.dataset[P + 'olho']), a = pc && listaDe(pc).find(x => x.id === id); if (!a) return;
      const dono = (M().nomeDoDono && M().nomeDoDono(pc)) || 'O jogador';
      mexer(pc, { t: 'oc', id, v: !a.oc }, a.oc ? dono + ` agora vê a ${C.n} ` + a.n + '.' : `A ${C.n} ` + a.n + ' ficou secreta.', `[data-${P}olho="` + b.dataset[P + 'olho'] + '"]');
    });
    qa(host, `[data-${P}conta]`).forEach(i => i.onkeydown = ev => {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      const d = A().conta(i.value), [pc, id] = partes(i.dataset[P + 'conta']);
      if (d == null) { i.setCustomValidity('Escreva só números com sinal: +15, −4 ou +15 −4.'); i.reportValidity(); return; }
      i.setCustomValidity('');
      if (pc && d) mexer(pc, { t: 'xp', id, d }, null, `[data-${P}conta="` + i.dataset[P + 'conta'] + '"]');
    });
  }
  // depois de uma mudança: a ficha aberta e o quadro da aba Mesa, sem redesenhar a página
  function repintar(pc, focar) {
    const troca = (el, html, pcF) => {
      if (!el) return;
      const t = document.createElement('div'); t.innerHTML = html; const novo = t.firstElementChild;
      if (!novo) { el.remove(); return; }
      el.replaceWith(novo); ligar(novo, pcF);
      if (focar) { const f = novo.querySelector(focar); if (f) f.focus(); }
    };
    const pf = document.getElementById(C.idPainel);
    if (pf && pf.dataset[P + 'pc'] === pc.id) troca(pf, painel(pc), pc);
    troca(document.getElementById(C.idMesa), quadroMesa(), null);
    if (typeof atualizarMarcaAptidoes === 'function') atualizarMarcaAptidoes(pc);     // (lote 175) a marca da aba junta aptidões, desvantagens e vícios
  }
  /* (lote 215) O prêmio de um livro (a aba Leitura): a aptidão entra no nível 1, com a barra vazia (o id vem do
     livro, para saber tirar depois); se o personagem já tem uma com o mesmo nome, nada muda. tirarDeFora tira só a que
     o livro deu. Sem Desfazer (quem volta é a barra do livro). → true se mudou. */
  function darDeFora(pc, x) {
    if (!A() || !mestra() || !usa(pc) || !x || !x.id) return false;
    const l = listaDe(pc), n = String(x.n || '').trim().toLowerCase();
    if (l.some(a => a.id === x.id || (n && a.n.trim().toLowerCase() === n))) return false;
    const r = A().mudar(l, { t: 'nova', id: x.id, n: x.n, d: x.d || '' });
    if (!r.mudou) return false;
    gravar(pc, r.lista, true); return true;
  }
  function tirarDeFora(pc, id) {
    if (!A() || !mestra() || !usa(pc)) return false;
    const l = listaDe(pc);
    if (!l.some(a => a.id === id)) return false;
    const r = A().mudar(l, { t: 'tirar', id });
    if (!r.mudou) return false;
    gravar(pc, r.lista, true); return true;
  }
  return { painel, ligar, quadroMesa, listaDe, prontasDe, usa, editor, escolher, bibDe, semearTudo, darDeFora, tirarDeFora, C };
};

const FichasApt = fazerListaDeNivel({
  p: 'apt', seg: 'apt', bib: 'aptBib', est: 'apt', local: 'tc:aptBib', icone: ICONE_APT, idPainel: 'painelApt', idMesa: 'aptMesa',
  n: 'aptidão', N: 'Aptidão', ns: 'aptidões', Ns: 'Aptidões', verbo: 'subir',
  vazioM: 'Nenhuma aptidão ainda. Crie uma quando o personagem começar a praticar algo (ex.: Rastreio, Escalada, Pescar).',
  vazioJ: 'O mestre ainda não deu nenhuma aptidão a este personagem.',
  hint: 'o que o personagem faz melhor com a prática', ex1: 'ex.: Rastreio', exD: 'ex.: Seguir pegadas e sinais de passagem.',
  exTx: i => 'O que o nível ' + i + ' dá (ex.: segue um rastro de até ' + i + ' dia' + (i > 1 ? 's' : '') + ')',
  sobe: '▲ Subir de nível', sobeJa: 'Subir agora', pode: 'pode subir de nível', subiu: 'subiu para o nível',
  pronta1: 'pronta para subir', prontas: 'prontas para subir', prontasT: 'Prontas para subir de nível', seta: '▲',
  dicaMesa: 'dê XP a quem praticou · o jogador não vê a barra'
});
/* (lote 175) As desvantagens: o inverso das aptidões. O que atrapalha o personagem (Medo de altura, Manco, Sono pesado…).
   Funcionam igual: nível, o texto do que cada nível tira, a barrinha secreta que enche até piorar, secreta ou à mostra,
   e a biblioteca. Moram em fichas:segredos, desv[personagem] (moldes em desvBib); o jogador vê estado.desv. */
const ICONE_DESV = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16M7 8l3 8 4-5 3 9"/></svg>';
const FichasDesv = fazerListaDeNivel({
  p: 'dsv', seg: 'desv', bib: 'desvBib', est: 'desv', local: 'tc:desvBib', icone: ICONE_DESV, idPainel: 'painelDesv', idMesa: 'desvMesa',
  n: 'desvantagem', N: 'Desvantagem', ns: 'desvantagens', Ns: 'Desvantagens', verbo: 'piorar',
  vazioM: 'Nenhuma desvantagem. Crie uma quando algo atrapalhar o personagem (ex.: Medo de altura, Manco, Sono pesado).',
  vazioJ: 'O personagem não tem desvantagens à mostra.',
  hint: 'o que atrapalha o personagem e pode piorar', ex1: 'ex.: Medo de altura', exD: 'ex.: Trava perto de beiradas e precipícios.',
  exTx: i => 'O que o nível ' + i + ' tira (ex.: −' + i + ' em testes perto de altura)',
  sobe: '▼ Piorar', sobeJa: 'Piorar agora', pode: 'pode piorar', subiu: 'piorou para o nível',
  pronta1: 'pronta para piorar', prontas: 'prontas para piorar', prontasT: 'Prontas para piorar', seta: '▼',
  dicaMesa: 'a barra enche até piorar · o jogador não vê a barra'
});

/* (lote 373) Os Únicos: as barras que só o mestre vê, para o que é só daquele personagem — as caudas de uma Kitsune, uma
   habilidade única, uma linhagem de poder. Cada barra é um contador (agora de máximo, que sobe e desce) ou de nível
   (como a aptidão). O jogador não vê nada: nem a aba. Moram em fichas:segredos, unq[personagem] (moldes em unqBib). */
const ICONE_UNQ = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg>';
const FichasUnq = fazerListaDeNivel({
  p: 'unq', seg: 'unq', bib: 'unqBib', est: 'unq', local: 'tc:unqBib', icone: ICONE_UNQ, idPainel: 'painelUnq', idMesa: 'unqMesa',
  soMestre: true, contador: true,
  n: 'barra única', N: 'Barra única', ns: 'barras únicas', Ns: 'Únicos', verbo: 'subir',
  vazioM: 'Nenhuma barra única ainda. Crie uma para o que é só deste personagem (ex.: Caudas da Kitsune, uma linhagem de poder).',
  vazioJ: '',
  hint: 'só você vê esta aba · o jogador não vê nada', ex1: 'ex.: Caudas', exD: 'ex.: As caudas da Kitsune. Enchem com descanso e meditação.',
  exTx: i => 'O que o nível ' + i + ' dá',
  sobe: '▲ Subir de nível', sobeJa: 'Subir agora', pode: 'pode subir de nível', subiu: 'subiu para o nível',
  pronta1: 'pronta para subir', prontas: 'prontas para subir', prontasT: 'Prontas para subir de nível', seta: '▲',
  dicaMesa: 'só você vê · as barras de cada personagem, num lugar só'
});
