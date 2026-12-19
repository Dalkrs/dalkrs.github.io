/* Tiny Cats · Fichas · os passos dos lembretes do mestre (lote 217).
   A casca abre as Fichas com { lembretes: { passos, de, total } } e cada passo aparece numa janelinha
   (TC.lembretesPassos), já com os campos de todos os personagens da campanha:
     · fichas       (lote 220: e embaixo do nome, os pontos parados — atributo para distribuir, no livre, ou onde o
                    automático pôs; os de árvore que faltam dar ou estão sem gastar — só aviso)
                    a Vida e o XP de cada personagem de jogador (o "+XP" soma, com o histórico; com a barra cheia,
                    "Subir de nível"); os NPCs que andam com o grupo não ganham XP: o nível deles segue os
                    personagens, e a régua (o guia de níveis) pergunta "está no nível certo?" (−1, +1, igualar);
     · aptidoes     o quadro das aptidões dos personagens (o mesmo da aba Mesa);
     · leitura      os livros de cada um, com o "Ler" (a aba Leitura);
     · extras       os pontos extraordinários: o tipo, quantos e o motivo;
     · lapros       os ganhos e gastos ("+30", "−50") com a anotação;
     · ferimentos   os ferimentos abertos (Curado) e os bônus temporários (Acabou);
     · relacoes     a reputação com as facções (−5 −1 +1 +5) e os relacionamentos (−10 −1 +1 +10);
     · equip        (lote 219) equipamentos e força do grupo: a tabela com as cores e o "Subir para a F2" (fichas/forca.js);
     · conferencia  o que entrou sozinho: os prêmios dos livros (habilidade, aptidão, conhecimento) e as aptidões
                    prontas para subir.
   Cada mudança age na hora e tem o Desfazer de sempre (o aviso embaixo da tela). */
window.FichasLembretes = (() => {
  'use strict';
  const M = () => (typeof FichasMesa !== 'undefined' ? FichasMesa : null);
  const X = () => (typeof FichasExtras !== 'undefined' ? FichasExtras : null);
  const RR = () => (window.TC && TC.rules) || null;
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nx = v => String(Math.round(v * 10) / 10).replace('-', '−');
  const sinal = v => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0');
  const naMesa = () => !!(M() && M().ativo());
  const mestra = () => !naMesa() || M().mestre();
  const aviso = (t, f) => { const x = X(); if (x && x.aviso) x.aviso(t, f ? 'Desfazer' : null, f || null, 9000); else toast(t); };
  const pcDe = id => (S.personagens || []).find(p => p.id === id) || null;
  const copia = x => JSON.parse(JSON.stringify(x == null ? null : x));

  /* ---------- quem entra ---------- */
  function daCampanha(pc) {
    if (!naMesa()) return true;
    const camp = M().campEmVista ? M().campEmVista() : null;
    return !(M().encerrada && M().encerrada(pc._camp)) && (!camp || !pc._camp || pc._camp === camp) && !(M().arquivada && M().arquivada(pc));
  }
  // os personagens de jogador da campanha em vista (fora da mesa: todos menos os pets)
  const jogadores = () => (S.personagens || []).filter(pc => !pc.petDe && daCampanha(pc) && (naMesa() ? M().deJogador(pc) : true));
  // os NPCs que andam com o grupo: os que estão num grupo de algum personagem de jogador
  function companheiros() {
    if (!naMesa()) return [];
    const gs = new Set(jogadores().map(p => p.grupo).filter(Boolean));
    return (S.personagens || []).filter(pc => !pc.petDe && !M().deJogador(pc) && daCampanha(pc) && pc.grupo && gs.has(pc.grupo));
  }
  const nome = pc => e(pc.nome || 'Sem nome');

  /* ---------- a régua: o guia de níveis (Guia de níveis 1 a 30, do projeto do mundo novo) ---------- */
  const REGUA = ['',
    'Camponês, criança de vila, aprendiz da guilda. Rato gigante, cão selvagem.',
    'Miliciano de vila, caçador de coelho, ladrãozinho, acólito de templo. Lobo solitário, javali.',
    'Bandido de estrada, guarda de caravana novato. Matilha de lobos, monstro pequeno.',
    'Bandido veterano, contrabandista, druida aprendiz, mago de livro. Monstro comum.',
    'Soldado comum: guarda da cidade, sentinela de forte, caçador experiente, monge.',
    'Soldado de fronteira, caçador de recompensa, mercenário. Troll jovem.',
    'Mago recém-saído da Academia, paladino jurado, xamã. Lagarto grande de guerra.',
    'Sargento, chefe de bando grande, chefe de contrabando. Monstro-chefe de uma caverna.',
    'Veterano de guerra, mago de guilda, sacerdote de cidade. Monstro de cratera pequena.',
    'Soldado de elite: cavaleiro, capitão, caçador de monstros.',
    'Capitão de forte, aventureiro famoso do ranking, arcanista de torre. Troll de guerra, grifo adulto.',
    'Campeão de uma cidade, mestre de guilda local, líder de facção pequena. Monstro-chefe de região.',
    'Comandante de ordem, alto sacerdote, mestre de escola de luta. Criatura rara que pensa.',
    'Topo do ranking de aventureiros, líder de mercenários, chefe de um povo pequeno.',
    'O poder de uma região numa pessoa: líder de facção, vampiro ancião, arquimago de torre.',
    'Líder de facção grande, mestre de uma arte rara. Monstro antigo de cratera.',
    'O melhor espadachim vivo de um povo. Horror da Terra dos Resíduos.',
    'Chefe de um povo inteiro, comandante de exército, vampiro de pacto antigo.',
    'Herói de uma era. Dragão jovem.',
    'Lendário: um nome conhecido na ilha inteira. Dragão adulto.',
    'Anormal: avatar de um deus menor, lich. Monstro que só existe numa cratera.',
    'Guardião de um lugar de fim de jogo, campeão de um deus maior. Dragão adulto velho.',
    'Ser que viu o mundo antigo, horror de cratera grande, general imortal.',
    'Semideus, rei que virou lenda viva. Dragão ancião jovem.',
    'Quase-deus: a força de uma nação numa pessoa só.',
    'Deus de grau 4 (o mais fraco). Dragão ancião.',
    'Deus de grau 4 com muitos fiéis. Monstro que ameaça uma região só de acordar.',
    'Deus de grau 4 no auge. O dragão mais antigo da ilha.',
    'O que está entre a ilha e o fim dela.',
    'O teto. Daqui para cima, só deus.'];
  const regua = n => REGUA[Math.max(1, Math.min(30, Math.round(+n || 1)))] || '';
  const niveisDaTabela = () => (S.cfg && Array.isArray(S.cfg.niveis) ? S.cfg.niveis.map(r => +r.lvl).filter(Number.isFinite) : []);
  const existeNivel = n => niveisDaTabela().includes(n);

  /* ---------- 1. Vida, XP e nível ---------- */
  const vidaDe = pc => {
    let c; try { c = calcular(pc); } catch (err) { return null; }
    const rs = (c.recursos || []).filter(r => !r.err && r.val != null);
    const r = rs.find(x => /^(hp|vida|pv)$/i.test(String(x.nome || '').trim())) || rs[0];
    if (!r) return null;
    const max = Math.round(+r.val), atual = Math.round(+atualDoRecurso(pc, r));
    return { r, max, atual };
  };
  function registrarXp(pc, linha) {
    const est = pc.estado || (pc.estado = {}), h = Array.isArray(est.xpHist) ? est.xpHist : [];
    h.push(Object.assign({ t: Date.now() }, linha)); est.xpHist = h.slice(-100);
  }
  /* (lote 220) Os pontos parados, para o mestre só ver (não mexe na ficha): os de atributo que quem joga ainda não
     distribuiu (no modo livre) ou, no automático, onde o nível pôs os pontos; e os de árvore que faltam dar (abaixo do
     teto do nível) ou que estão sem gastar. → { html, alerta (há o que fazer) } */
  const ATR = [['FOR', 'FOR'], ['DES', 'DES'], ['VIT', 'VIT'], ['CAN', 'CAN'], ['AGI', 'AGI']];
  function pontosDe(pc) {
    let c; try { c = calcular(pc); } catch (err) { return { html: '', alerta: false }; }
    const ls = [], n = +pc.level || 1;
    let alerta = false;
    const manual = pc.atrMan && typeof pc.atrMan === 'object' && Object.keys(pc.atrMan).length;
    if (c.livre) {
      const d = Math.round((c.limite - c.usados) * 10) / 10;
      if (d > 0) { alerta = true; ls.push(`<b class="lbp-pts-a">${nx(d)} ${d === 1 ? 'ponto' : 'pontos'} de atributo para distribuir</b> <span class="lbp-dica">(usou ${nx(c.usados)} de ${nx(c.limite)} no nível ${n})</span>`); }
      else if (d < 0) { alerta = true; ls.push(`<b class="lbp-pts-a">${nx(-d)} ${d === -1 ? 'ponto' : 'pontos'} de atributo acima do nível</b> <span class="lbp-dica">(usou ${nx(c.usados)} de ${nx(c.limite)})</span>`); }
      else ls.push('<span class="lbp-dica">Atributos: todos os pontos do nível distribuídos.</span>');
    } else if (!manual && c.nat && c.ant) {
      const ds = ATR.map(([k, r]) => [r, Math.round(((+c.nat[k] || 0) - (+c.ant[k] || 0)) * 10) / 10]).filter(x => x[1] > 0);
      ls.push(`<span class="lbp-dica">Atributos no automático${n > 1 && ds.length ? ' — no nível ' + n + ' entraram: ' + ds.map(([r, v]) => r + ' +' + nx(v)).join(', ') : ''}.</span>`);
    }
    const tp = typeof FichasQuadros !== 'undefined' && FichasQuadros.pontosParados ? FichasQuadros.pontosParados(pc) : [];
    for (const t of tp) {
      const partes = [];
      if (t.faltam > 0) partes.push((t.faltam === 1 ? 'falta dar 1 ponto' : 'faltam dar ' + t.faltam + ' pontos') + ' de nível (teto ' + t.teto + ')');
      if (t.livre > 0) partes.push(t.livre === 1 ? '1 sem gastar na árvore' : t.livre + ' sem gastar na árvore');
      alerta = true;
      ls.push(`<b class="lbp-pts-a">${e(t.nome)}:</b> ${e(partes.join(' · '))}`);
    }
    return { html: ls.length ? '<div class="lbp-pts">' + ls.map(x => '<div>' + x + '</div>').join('') + '</div>' : '', alerta };
  }
  function estiloPts() {
    if (document.getElementById('lbp-pts-css')) return;
    const st = document.createElement('style'); st.id = 'lbp-pts-css';
    st.textContent = '.lbp .lbp-pts{font-size:13px;display:grid;gap:2px;margin:2px 0 0;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.03)}.lbp .lbp-pts-a{color:var(--brass,#e8c27a)}.lbp tr.lbp-ptsl td{border-top:0;padding-top:0}';
    document.head.appendChild(st);
  }
  function passoFichas(corpo, api) {
    estiloPts();
    const js = jogadores(), ns = companheiros(), R = RR();
    if (!js.length && !ns.length) return false;
    const nivelGrupo = js.length ? Math.max(...js.map(p => +p.level || 1)) : null;
    const linhaJ = pc => {
      const pts = pontosDe(pc);
      const v = vidaDe(pc), x = R && R.xpDe ? R.xpDe(pc.estado, pc.level) : null, prox = (+pc.level || 1) + 1;
      return `<tr data-lbpc="${e(pc.id)}"><td><b>${nome(pc)}</b><div class="lbp-dica">nível ${e(pc.level || 1)}</div></td>
        <td>${v ? `<input type="number" data-lbvida="${e(pc.id)}" value="${v.atual}" style="width:76px" aria-label="${e(v.r.nome + ' de ' + (pc.nome || ''))}"> <span class="lbp-dica">/ ${v.max} ${e(v.r.nome)}</span>` : '<span class="lbp-dica">—</span>'}</td>
        <td>${x ? `<span>${nx(x.v)} / ${nx(x.max)}</span>${x.cheia ? ' <b style="color:var(--teal,#4fb3a1)">cheia</b>' : ` <span class="lbp-dica">faltam ${nx(x.falta)}</span>`}` : '—'}</td>
        <td>${x ? `<input type="text" inputmode="numeric" data-lbxp="${e(pc.id)}" placeholder="+10" style="width:70px" aria-label="${e('XP ganho por ' + (pc.nome || ''))}"> <button type="button" class="lbp-mini" data-lbxpok="${e(pc.id)}">Dar</button>
          ${x.cheia && existeNivel(prox) ? ` <button type="button" class="lbp-mini pri" data-lbsobe="${e(pc.id)}">Subir para o ${prox}</button>` : ''}` : ''}</td></tr>`
        + (pts.html ? `<tr class="lbp-ptsl" data-lbpts="${e(pc.id)}"><td colspan="4">${pts.html}</td></tr>` : '');
    };
    const linhaN = pc => {
      const n = +pc.level || 1, dif = nivelGrupo == null ? 0 : n - nivelGrupo;
      return `<div class="lbp-bloco" data-lbnpc="${e(pc.id)}"><h3>${nome(pc)} <span class="lbp-dica">· nível ${n}${dif ? ' (' + (dif > 0 ? dif + ' acima' : -dif + ' abaixo') + ' do grupo)' : ' (o mesmo do grupo)'}</span></h3>
        <div class="lbp-dica">No nível ${n}, no mundo: ${e(regua(n))}</div>
        ${pontosDe(pc).html}
        <p style="margin:6px 0">Será que ${nome(pc)} está no nível certo?</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${existeNivel(n - 1) ? `<button type="button" class="lbp-mini" data-lbnv="${e(pc.id)}|${n - 1}" title="${e('Nível ' + (n - 1) + ': ' + regua(n - 1))}">Descer para o ${n - 1}</button>` : ''}
          <button type="button" class="lbp-mini" data-lbnvok="${e(pc.id)}">Está certo</button>
          ${existeNivel(n + 1) ? `<button type="button" class="lbp-mini pri" data-lbnv="${e(pc.id)}|${n + 1}" title="${e('Nível ' + (n + 1) + ': ' + regua(n + 1))}">Subir para o ${n + 1}</button>` : ''}
          ${nivelGrupo != null && nivelGrupo !== n && existeNivel(nivelGrupo) ? `<button type="button" class="lbp-mini" data-lbnv="${e(pc.id)}|${nivelGrupo}">Igualar ao grupo (${nivelGrupo})</button>` : ''}
        </div></div>`;
    };
    const parados = js.concat(ns).filter(pc => pontosDe(pc).alerta).map(pc => pc.nome || 'Sem nome');
    corpo.innerHTML = (parados.length ? `<p class="lbp-pts-aviso" style="margin:0 0 8px;padding:7px 10px;border-radius:8px;border:1px solid var(--brass,#d9a441)"><b>Pontos parados:</b> ${e(parados.join(', '))}. Confira embaixo do nome (só aviso: a ficha não muda).</p>` : '')
      + (js.length ? `<p class="lbp-dica" style="margin-top:0">A Vida grava ao sair do campo. No XP, escreva quanto ganhou (+10) ou perdeu (−5) e "Dar".</p>
      <table><thead><tr><th>Personagem</th><th>Vida</th><th>XP</th><th>Ganhou</th></tr></thead><tbody>${js.map(linhaJ).join('')}</tbody></table>` : '')
      + (ns.length ? `<h3 style="margin:16px 0 4px;font-size:15px">NPCs que andam com o grupo</h3>
      <p class="lbp-dica" style="margin:0 0 8px">NPC não ganha XP: o nível segue o grupo${nivelGrupo != null ? ' (os jogadores estão no nível ' + nivelGrupo + ')' : ''}. A régua é a do guia de níveis.</p>${ns.map(linhaN).join('')}` : '');
    corpo.querySelectorAll('[data-lbvida]').forEach(i => i.onchange = () => {
      const pc = pcDe(i.dataset.lbvida), v = pc && vidaDe(pc); if (!v) return;
      const n = Math.round(+i.value); if (!Number.isFinite(n) || n === v.atual) { i.value = v.atual; return; }
      const est = pc.estado || (pc.estado = {}), rec = est.rec && typeof est.rec === 'object' ? est.rec : (est.rec = {}), antes = Object.prototype.hasOwnProperty.call(rec, v.r.id) ? rec[v.r.id] : undefined;
      rec[v.r.id] = n; save(); api.repintar();
      aviso(v.r.nome + ' de ' + (pc.nome || '') + ': ' + v.atual + ' → ' + n + '.', () => { if (antes === undefined) delete pc.estado.rec[v.r.id]; else pc.estado.rec[v.r.id] = antes; save(); api.repintar(); });
    });
    const darXp = id => {
      const pc = pcDe(id), i = corpo.querySelector('[data-lbxp="' + CSS.escape(id) + '"]'); if (!pc || !i || !R) return;
      const t = String(i.value || '').replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(',', '.');
      const m = /^([+-]?)(\d+(?:\.\d+)?)$/.exec(t);
      if (!m) { i.setCustomValidity('Escreva o XP: 10, +10 ou −5.'); i.reportValidity(); return; }
      i.setCustomValidity('');
      const d = (m[1] === '-' ? -1 : 1) * Math.round(+m[2] * 10) / 10, a = R.xpDe(pc.estado, pc.level), est = pc.estado || (pc.estado = {});
      const xp = est.xp && typeof est.xp === 'object' ? est.xp : (est.xp = {}), guardado = xp.v, total = Math.max(a.min, a.v + d);
      if (total === a.v) return;
      xp.v = total; registrarXp(pc, { d: Math.round((total - a.v) * 10) / 10, a: a.v, v: total });
      save(); api.repintar();
      const dd = R.xpDe(pc.estado, pc.level);
      aviso('XP de ' + (pc.nome || '') + ': ' + nx(a.v) + (d < 0 ? ' − ' : ' + ') + nx(Math.abs(total - a.v)) + ' = ' + nx(dd.v) + (dd.cheia ? ' — barra cheia.' : '.'), () => {
        const ag = R.xpDe(pc.estado, pc.level).v; if (guardado === undefined) delete pc.estado.xp.v; else pc.estado.xp.v = guardado;
        const vv = R.xpDe(pc.estado, pc.level).v; registrarXp(pc, { d: Math.round((vv - ag) * 10) / 10, a: ag, v: vv, desf: 1 }); save(); api.repintar();
      });
    };
    corpo.querySelectorAll('[data-lbxpok]').forEach(b => b.onclick = () => darXp(b.dataset.lbxpok));
    corpo.querySelectorAll('[data-lbxp]').forEach(i => i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); darXp(i.dataset.lbxp); } });
    corpo.querySelectorAll('[data-lbsobe]').forEach(b => b.onclick = () => {
      const pc = pcDe(b.dataset.lbsobe); if (!pc || !R) return;
      const x = R.xpDe(pc.estado, pc.level), prox = (+pc.level || 1) + 1;
      if (!x.cheia || !existeNivel(prox)) return;
      const antes = { level: pc.level, xp: copia(pc.estado && pc.estado.xp) };
      pc.estado = R.subirNivelXp(pc.estado || {}, pc.level); pc.level = prox;
      registrarXp(pc, { nv: prox, a: x.v, v: R.xpDe(pc.estado, pc.level).v });
      save(); api.repintar();
      // (lote 220) quantos pontos de atributo novos ficaram para distribuir (no modo livre)
      let novos = '';
      try { const c = calcular(pc); if (c.livre) { const d = Math.round((c.limite - c.usados) * 10) / 10; if (d > 0) novos = ' ' + nx(d) + (d === 1 ? ' ponto novo' : ' pontos novos') + ' de atributo para distribuir.'; } } catch (err) { /* sem conta */ }
      aviso((pc.nome || '') + ' subiu para o nível ' + prox + '.' + novos, () => {
        const ag = R.xpDe(pc.estado, pc.level).v;
        pc.level = antes.level; if (antes.xp) pc.estado.xp = antes.xp; else delete pc.estado.xp;
        registrarXp(pc, { nv: antes.level, a: ag, v: R.xpDe(pc.estado, pc.level).v, desf: 1 }); save(); api.repintar();
      });
    });
    corpo.querySelectorAll('[data-lbnv]').forEach(b => b.onclick = () => {
      const [id, n] = b.dataset.lbnv.split('|'), pc = pcDe(id); if (!pc || !existeNivel(+n)) return;
      const antes = pc.level; pc.level = +n; save(); api.repintar();
      aviso((pc.nome || '') + ': nível ' + antes + ' → ' + n + '.', () => { pc.level = antes; save(); api.repintar(); });
    });
    corpo.querySelectorAll('[data-lbnvok]').forEach(b => b.onclick = () => { const bl = b.closest('[data-lbnpc]'); if (bl) { bl.style.opacity = '.55'; b.textContent = 'Conferido ✓'; } });
    return true;
  }

  /* ---------- 2. aptidões (o quadro da aba Mesa) ---------- */
  function passoAptidoes(corpo, api) {
    if (typeof FichasApt === 'undefined') return false;
    const html = FichasApt.quadroMesa();
    if (!html) return false;
    const wrap = document.createElement('div');
    wrap.innerHTML = html.replace(/id="[^"]*"/, 'id="lbAptMesa"');
    corpo.append(wrap);
    FichasApt.ligar(wrap, null);
    // (cada mudança do quadro redesenha o da aba Mesa, não este: depois de um clique — e da janela que ele abriu,
    // quando abre uma —, este passo se redesenha)
    const depois = () => {
      const t = setInterval(() => {
        if (!wrap.isConnected) { clearInterval(t); return; }
        if (document.querySelector('dialog[open]:not(.lbp), .modal.itjanela')) return;
        clearInterval(t); api.repintar();
      }, 250);
    };
    wrap.addEventListener('click', ev => { if (ev.target.closest('button')) depois(); });
    wrap.addEventListener('keydown', ev => { if (ev.key === 'Enter') depois(); });
    return true;
  }

  /* ---------- 3. leitura ---------- */
  function passoLeitura(corpo, api) {
    if (typeof FichasLeitura === 'undefined' || !window.TC || !TC.leitura) return false;
    const L = TC.leitura, pcs = jogadores().concat(companheiros()).filter(pc => FichasLeitura.listaDe(pc).length);
    if (!pcs.length) { corpo.innerHTML = '<p class="lbp-vazio">Ninguém está lendo um livro agora. Os livros se dão na aba Leitura da ficha (Estante…).</p>'; return true; }
    corpo.innerHTML = `<p class="lbp-dica" style="margin-top:0">"Ler" rola o dado do livro e soma na barra (vai para a mesa ao vivo). O prêmio de uma meta entra sozinho.</p>
      <table><thead><tr><th>Personagem</th><th>Livro</th><th>Barra</th><th></th></tr></thead><tbody>${pcs.map(pc => FichasLeitura.listaDe(pc).map((c, j) => {
        const d = L.dadoDe(c), prox = L.proxima(c), fim = L.terminado(c);
        return `<tr><td>${j ? '' : '<b>' + nome(pc) + '</b>'}</td><td>${e(c.nome)}</td>
          <td>${c.pts} / ${c.total}${prox ? ` <span class="lbp-dica">· próxima meta em ${prox.em}</span>` : ''}${fim ? ' <span class="lbp-dica">· lido até o fim</span>' : ''}</td>
          <td>${fim ? '' : `<button type="button" class="lbp-mini pri" data-lbler="${e(pc.id)}|${e(c.id)}">Ler · ${e(d.expr)}</button>`}</td></tr>`;
      }).join('')).join('')}</tbody></table>`;
    corpo.querySelectorAll('[data-lbler]').forEach(b => b.onclick = () => { const [id, cid] = b.dataset.lbler.split('|'), pc = pcDe(id); if (pc) { FichasLeitura.ler(pc, cid); api.repintar(); } });
    return true;
  }

  /* ---------- 4. pontos extraordinários ---------- */
  const pools = () => (S.bib && Array.isArray(S.bib.pools) ? S.bib.pools.filter(p => p && p.id) : []);
  function passoExtras(corpo, api) {
    const js = jogadores(), ps = pools(), R = RR();
    if (!js.length) return false;
    if (!ps.length || !R || !R.extrasDe) { corpo.innerHTML = '<p class="lbp-vazio">A Árvore desta mesa ainda não tem tipos de ponto.</p>'; return true; }
    const sk = pc => (typeof skillsDe === 'function' ? skillsDe(pc) : (pc.skills || (pc.skills = {})));
    const total = (pc, pid) => R.extraDoTipo(sk(pc), pid);
    corpo.innerHTML = `<p class="lbp-dica" style="margin-top:0">Os pontos que você dá por feitos fora do comum (não contam no teto do nível). O motivo é obrigatório: é o que fica para conferir depois.</p>
      <table><thead><tr><th>Personagem</th><th>Já tem</th><th>Tipo</th><th>Quantos</th><th>Por quê</th><th></th></tr></thead><tbody>${js.map(pc => `<tr>
        <td><b>${nome(pc)}</b></td>
        <td class="lbp-dica">${ps.map(p => total(pc, p.id) ? e(p.nome) + ' ' + sinal(total(pc, p.id)) : '').filter(Boolean).join(' · ') || 'nenhum'}</td>
        <td><select data-lbxtipo="${e(pc.id)}">${ps.map(p => `<option value="${e(p.id)}">${e(p.nome)}</option>`).join('')}</select></td>
        <td><input type="number" step="1" value="1" data-lbxn="${e(pc.id)}" style="width:64px"></td>
        <td><input type="text" maxlength="200" data-lbxm="${e(pc.id)}" placeholder="ex.: salvou a vila" style="width:100%"></td>
        <td><button type="button" class="lbp-mini pri" data-lbxok="${e(pc.id)}">Dar</button></td></tr>`).join('')}</tbody></table>`;
    corpo.querySelectorAll('[data-lbxok]').forEach(b => b.onclick = () => {
      const id = b.dataset.lbxok, pc = pcDe(id); if (!pc) return;
      const q = s => corpo.querySelector('[' + s + '="' + CSS.escape(id) + '"]');
      const pid = q('data-lbxtipo').value, n = Math.trunc(+q('data-lbxn').value || 0), motivo = String(q('data-lbxm').value || '').trim().slice(0, 200);
      if (!n) { q('data-lbxn').focus(); aviso('Diga quantos pontos (pode ser negativo, para corrigir).'); return; }
      if (!motivo) { q('data-lbxm').focus(); aviso('Escreva o motivo.'); return; }
      const linha = { id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pid, n, motivo, em: new Date().toISOString() };
      const s = sk(pc); s.extra = R.extrasDe(s).concat(linha); save(); api.repintar();
      const pl = ps.find(x => x.id === pid);
      aviso((pl ? pl.nome : 'Pontos') + ' de ' + (pc.nome || '') + ': ' + sinal(n) + ' extraordinário (' + motivo + ').', () => { const t = sk(pc); t.extra = R.extrasDe(t).filter(x => x.id !== linha.id); save(); api.repintar(); });
    });
    return true;
  }

  /* ---------- 5. lapros ---------- */
  function passoLapros(corpo, api) {
    const js = jogadores(), x = X();
    if (!js.length || !x || !x.laprosDe) return false;
    corpo.innerHTML = `<p class="lbp-dica" style="margin-top:0">Escreva o ganho (+30) ou o gasto (−50) de cada um, com a anotação, e "Lançar". Um número sem sinal troca o valor.</p>
      <table><thead><tr><th>Personagem</th><th>Tem</th><th>Ganhou / gastou</th><th>De quê</th><th></th></tr></thead><tbody>${js.map(pc => `<tr>
        <td><b>${nome(pc)}</b></td><td>${x.laprosDe(pc)} lapros</td>
        <td><input type="text" inputmode="numeric" data-lblp="${e(pc.id)}" placeholder="+30" style="width:84px"></td>
        <td><input type="text" maxlength="80" data-lblpn="${e(pc.id)}" placeholder="ex.: recompensa da guilda" style="width:100%"></td>
        <td><button type="button" class="lbp-mini pri" data-lblpok="${e(pc.id)}">Lançar</button></td></tr>`).join('')}</tbody></table>`;
    const lancar = id => {
      const pc = pcDe(id), i = corpo.querySelector('[data-lblp="' + CSS.escape(id) + '"]'), nota = (corpo.querySelector('[data-lblpn="' + CSS.escape(id) + '"]') || {}).value || '';
      if (!pc || !i) return;
      const antes = x.laprosDe(pc), r = x.lerLapros(i.value, antes);
      if (!r) { i.setCustomValidity('Escreva +30, −50 ou o valor novo.'); i.reportValidity(); return; }
      i.setCustomValidity('');
      const novo = Math.max(0, Math.round(r.total));
      if (novo === antes) return;
      (pc.estado || (pc.estado = {})).lapros = novo; save(); api.repintar();
      aviso('Lapros de ' + (pc.nome || '') + ': ' + antes + ' → ' + novo + (nota.trim() ? ' (' + nota.trim() + ')' : '') + '.', () => { pc.estado.lapros = antes; save(); api.repintar(); });
    };
    corpo.querySelectorAll('[data-lblpok]').forEach(b => b.onclick = () => lancar(b.dataset.lblpok));
    corpo.querySelectorAll('[data-lblp]').forEach(i => i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); lancar(i.dataset.lblp); } });
    return true;
  }

  /* ---------- 6. ferimentos e bônus temporários ---------- */
  function passoFerimentos(corpo, api) {
    const R = RR(); if (!R) return false;
    const pcs = jogadores().concat(companheiros());
    const blocos = pcs.map(pc => {
      const fer = R.ferimentos(pc.estado && pc.estado.fer).lista, tmp = R.temporarios(pc.estado && pc.estado.tmp).lista;
      if (!fer.length && !tmp.length) return '';
      return `<div class="lbp-bloco"><h3>${nome(pc)}</h3>
        ${fer.map(f => `<div style="display:flex;gap:8px;align-items:center;margin:3px 0"><span style="flex:1">Ferimento: ${e(R.textoDoFerimento(f))}</span><button type="button" class="lbp-mini" data-lbcura="${e(pc.id)}|${e(f.id)}">Curado</button></div>`).join('')}
        ${tmp.map(b => `<div style="display:flex;gap:8px;align-items:center;margin:3px 0"><span style="flex:1">Bônus: ${e(b.n || 'sem nome')} · ${e(b.k || '?')} ${sinal(b.v)}${b.ate ? ' · até o descanso' : b.r != null ? ' · ' + b.r + ' rodadas' : b.d ? ' · ' + e(b.d) : ''}${b.off ? ' (desligado)' : ''}</span><button type="button" class="lbp-mini" data-lbtmp="${e(pc.id)}|${e(b.id)}">Acabou</button></div>`).join('')}
      </div>`;
    }).filter(Boolean);
    corpo.innerHTML = blocos.length ? '<p class="lbp-dica" style="margin-top:0">O que sarou ou passou sai da ficha (com Desfazer). As condições das Cenas ficam no token.</p>' + blocos.join('')
      : '<p class="lbp-vazio">Ninguém tem ferimento aberto nem bônus temporário.</p>';
    corpo.querySelectorAll('[data-lbcura]').forEach(b => b.onclick = () => {
      const [id, fid] = b.dataset.lbcura.split('|'), pc = pcDe(id); if (!pc || !pc.estado || !pc.estado.fer || !pc.estado.fer[fid]) return;
      const fora = pc.estado.fer[fid], txt = R.textoDoFerimento(R.ferimentos({ x: fora }).lista[0] || {});
      delete pc.estado.fer[fid]; save(); api.repintar();
      aviso('Curado: ' + txt + ' (' + (pc.nome || '') + ').', () => { pc.estado.fer[fid] = fora; save(); api.repintar(); });
    });
    corpo.querySelectorAll('[data-lbtmp]').forEach(b => b.onclick = () => {
      const [id, tid] = b.dataset.lbtmp.split('|'), pc = pcDe(id); if (!pc || !pc.estado || !pc.estado.tmp || !pc.estado.tmp[tid]) return;
      const fora = pc.estado.tmp[tid];
      delete pc.estado.tmp[tid]; save(); api.repintar();
      aviso('O bônus "' + (fora.n || 'sem nome') + '" de ' + (pc.nome || '') + ' acabou.', () => { pc.estado.tmp[tid] = fora; save(); api.repintar(); });
    });
    return true;
  }

  /* ---------- 7. reputação e relações ---------- */
  function passoRelacoes(corpo, api) {
    const js = jogadores(), Rp = window.TC && TC.reputacao, Mm = M();
    if (!js.length) return false;
    const facs = Mm && Mm.faccoesDaMesa ? Mm.faccoesDaMesa() : [];
    const seg = pc => (naMesa() && Mm.mestre() ? Mm.repSegDe(pc) : null);
    const blocos = js.map(pc => {
      const reps = Rp ? Rp.linhas(pc.estado || {}, seg(pc), facs, true) : [];
      const rels = Mm && Mm.relsDe ? Mm.relsDe(pc) : [];
      return `<div class="lbp-bloco"><h3>${nome(pc)}</h3>
        ${reps.length ? '<div class="lbp-dica">Reputação (−100 a +100)</div>' + reps.map(l => `<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><span style="flex:1">${e(l.n)}${l.oc ? ' <span class="lbp-dica">(escondida)</span>' : ''}</span><b style="min-width:42px;text-align:right">${sinal(l.v)}</b>
          ${[-5, -1, 1, 5].map(d => `<button type="button" class="lbp-mini" data-lbrep="${e(pc.id)}|${e(l.f)}|${d}">${sinal(d)}</button>`).join('')}</div>`).join('') : '<div class="lbp-dica">Sem facções (vêm do Mapa-múndi).</div>'}
        ${rels.length ? '<div class="lbp-dica" style="margin-top:8px">Relacionamentos (−100 a +100)</div>' + rels.map(r => `<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><span style="flex:1">${e(r.nome || 'sem nome')}</span><b style="min-width:42px;text-align:right">${sinal(r.v)}</b>
          ${[-10, -1, 1, 10].map(d => `<button type="button" class="lbp-mini" data-lbrel="${e(pc.id)}|${e(r.id)}|${d}">${sinal(d)}</button>`).join('')}</div>`).join('') : ''}
      </div>`;
    });
    corpo.innerHTML = '<p class="lbp-dica" style="margin-top:0">Cada clique já grava (com Desfazer).</p>' + blocos.join('');
    corpo.querySelectorAll('[data-lbrep]').forEach(b => b.onclick = () => {
      const [id, f, d] = b.dataset.lbrep.split('|'), pc = pcDe(id); if (!pc || !Rp) return;
      const fac = facs.find(x => x.id === f) || null, l = Rp.linhas(pc.estado || {}, seg(pc), facs, true).find(x => x.f === f);
      const antes = { estado: copia(pc.estado || {}), seg: seg(pc) };
      const r = Rp.mudar(pc.estado || {}, seg(pc), { t: 'mais', f, n: l ? l.n : '', d: +d }, fac);
      if (!r.mudou) return;
      pc.estado = r.estado; if (r.seg && naMesa()) Mm.porRepSeg(pc, r.seg);
      save(); api.repintar();
      aviso('Reputação de ' + (pc.nome || '') + ' com ' + (l ? l.n : 'a facção') + ': ' + sinal(+d) + '.', () => { pc.estado = antes.estado; if (antes.seg && naMesa()) Mm.porRepSeg(pc, antes.seg); save(); api.repintar(); });
    });
    corpo.querySelectorAll('[data-lbrel]').forEach(b => b.onclick = () => {
      const [id, rid, d] = b.dataset.lbrel.split('|'), pc = pcDe(id); if (!pc || !Mm) return;
      const r = (Mm.relsDe(pc) || []).find(x => x.id === rid); if (!r) return;
      const antes = { estado: copia(pc.estado || {}), seg: Mm.segDe ? copia(Mm.segDe(pc)) : null };
      if (!Mm.mexerRel(pc, { t: 'valor', id: rid, v: Math.max(-100, Math.min(100, r.v + (+d))) })) return;
      save(); api.repintar();
      aviso('Relacionamento de ' + (pc.nome || '') + ' com ' + (r.nome || '?') + ': ' + sinal(+d) + '.', () => { pc.estado = antes.estado; if (antes.seg && Mm.porSeg) Mm.porSeg(pc, antes.seg); save(); api.repintar(); });
    });
    return true;
  }

  /* ---------- (lote 373) as barras únicas: um personagem de cada vez ---------- */
  // as fichas de jogador com aba Únicos; o passo mostra uma (com "‹ Anterior" e "Próximo personagem ›")
  let unqI = 0, unqDia = '';
  function passoUnicos(corpo, api) {
    if (typeof FichasUnq === 'undefined') return false;
    const pcs = jogadores().filter(pc => FichasUnq.usa(pc));
    if (!pcs.length) { corpo.innerHTML = '<p class="lbp-vazio">Nenhum personagem de jogador ainda.</p>'; return true; }
    const dia = new Date().toDateString(); if (unqDia !== dia) { unqDia = dia; unqI = 0; }
    unqI = Math.max(0, Math.min(pcs.length - 1, unqI));
    const pc = pcs[unqI];
    const topo = document.createElement('div');
    topo.className = 'lbp-unq-topo';
    topo.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:10px';
    topo.innerHTML = `<button type="button" class="mini" data-lbunq="-1" ${unqI ? '' : 'disabled'}>‹ Anterior</button>
      <b style="font-size:16px;flex:1;text-align:center">${nome(pc)} <span class="hint">(personagem ${unqI + 1} de ${pcs.length})</span></b>
      <button type="button" class="mini${unqI < pcs.length - 1 ? ' primary' : ''}" data-lbunq="1" ${unqI < pcs.length - 1 ? '' : 'disabled'}>Próximo personagem ›</button>`;
    const wrap = document.createElement('div');
    wrap.innerHTML = FichasUnq.painel(pc).replace(/id="painelUnq"/, 'id="lbUnq"');
    corpo.append(topo, wrap);
    FichasUnq.ligar(wrap, pc);
    topo.querySelectorAll('[data-lbunq]').forEach(b => b.onclick = () => { unqI += +b.dataset.lbunq; api.repintar(); });
    // (cada mudança redesenha a ficha aberta, não este passo: depois de um clique — e da janela que ele abriu —, redesenha)
    const depois = () => {
      const t = setInterval(() => {
        if (!wrap.isConnected) { clearInterval(t); return; }
        if (document.querySelector('dialog[open]:not(.lbp), .modal.itjanela')) return;
        clearInterval(t); api.repintar();
      }, 250);
    };
    wrap.addEventListener('click', ev => { if (ev.target.closest('button')) depois(); });
    wrap.addEventListener('keydown', ev => { if (ev.key === 'Enter') depois(); });
    if (pcs.length > 1 && unqI === pcs.length - 1) { const f = document.createElement('p'); f.className = 'lbp-dica'; f.textContent = 'Esse é o último personagem. Siga para o próximo lembrete.'; corpo.append(f); }
    return true;
  }

  /* ---------- 8. o que entrou sozinho ---------- */
  function passoConferencia(corpo) {
    const pcs = jogadores().concat(companheiros()), A = window.TC && TC.aptidoes, linhas = [];
    for (const pc of pcs) {
      const its = [];
      const lt = typeof FichasLeitura !== 'undefined' ? FichasLeitura.listaDe(pc) : [];
      for (const c of lt) for (const m of c.metas) if (m.ok) its.push('Do livro “' + c.nome + '” (meta ' + m.em + '): ' + (window.TC && TC.leitura ? TC.leitura.textoDoPremio(m) : m.nome));
      if (typeof FichasApt !== 'undefined' && A && A.prontas) { const n = A.prontas(FichasApt.listaDe(pc)).length; if (n) its.push(n === 1 ? '1 aptidão pronta para subir de nível (passo Aptidões)' : n + ' aptidões prontas para subir de nível (passo Aptidões)'); }
      const R = RR(), x = R && R.xpDe && (naMesa() ? M().deJogador(pc) : true) ? R.xpDe(pc.estado, pc.level) : null;
      if (x && x.cheia) its.push('A barra de XP está cheia: dá para subir de nível (passo Vida, XP e nível)');
      if (its.length) linhas.push(`<div class="lbp-bloco"><h3>${nome(pc)}</h3><ul style="margin:0;padding-left:18px">${its.map(t => '<li>' + e(t) + '</li>').join('')}</ul></div>`);
    }
    corpo.innerHTML = linhas.length ? '<p class="lbp-dica" style="margin-top:0">O que o site pôs nas fichas sozinho (os prêmios dos livros) e o que está esperando você.</p>' + linhas.join('')
      : '<p class="lbp-vazio">Nada entrou sozinho e nada está esperando.</p>';
    return true;
  }

  const PASSOS = { equip: (corpo, api) => (typeof FichasForca !== 'undefined' ? FichasForca.passoEquip(corpo, api) : false), fichas: passoFichas, aptidoes: passoAptidoes, unicos: passoUnicos, leitura: passoLeitura, extras: passoExtras, lapros: passoLapros, ferimentos: passoFerimentos, relacoes: passoRelacoes, conferencia: passoConferencia };
  function abrir(pedido) {
    if (!window.TC || !TC.lembretesPassos || !pedido) return false;
    if (!mestra()) { toast('Os lembretes são de quem mestra.'); if (TC.ponte && TC.ponte.lembretes) TC.ponte.lembretes({ feitos: [], pulados: (pedido.passos || []).map(p => p.id), parar: false }); return true; }
    TC.lembretesPassos.rodar(pedido, { passo: (p, corpo, api) => (PASSOS[p] ? PASSOS[p](corpo, api) : false) });
    return true;
  }
  return { abrir, jogadores, companheiros, regua };
})();
