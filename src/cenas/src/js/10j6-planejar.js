/* ---------------------------------------------------------------
   10j6. PLANEJAR (lote 571) — a porta única. O mestre clica em "Planejar…" e escolhe o quê; cada um abre a janela dele.
   --------------------------------------------------------------- */
const Planejar = (() => {
  // [nome, a frase, cor, o que abre, o rascunho guardado neste navegador]
  const L = {
    encontro: ['Encontro', 'Uma luta ou uma surpresa. Fica pronto em um minuto.', '#c8584a', () => Pacotes.ger(() => EncontroUI.abrir()), 'tinycats:encontro-rascunho'], lugar: ['Lugar', 'Uma taverna, uma casa, um templo, uma vila, uma estrada.', '#6aa84a', () => Pacotes.ger(() => Gerador.abrir())],
    boss: ['Boss', 'O lugar, as fases e as mecânicas. São 150 lugares.', '#e0484a', () => BossPlano.abrir(), 'tinycats:boss-rascunho'],
    guerra: ['Guerra', 'Um front, as missões dentro dele, ou o comando das tropas.', '#c87a2f', () => Pacotes.ger(() => GuerraPlano().abrir()), 'tinycats:guerra-rascunho'],
    ruina: ['Ruína', 'O que era, o que derrubou e o que ainda vai cair.', '#a08a72', () => RuinaPlano.abrir(), 'tinycats:ruina-rascunho'],
    catacumba: ['Catacumba', 'Um lugar debaixo da terra, com armadilhas e enigmas.', '#a878e8', () => Pacotes.ger(() => CatacumbaUI.nova()), 'tinycats:catacumba-rascunho'], cidade: ['Cidade', 'Uma cidade grande, bairro por bairro.', '#5a8ac8', () => CidadeUI.nova()], regiao: ['Região', 'Um pedaço do mundo para explorar em muitas sessões.', '#c89a4a', () => RegiaoUI.abrir()],
  };
  const tem = k => { try { return !!(L[k][4] && localStorage.getItem(L[k][4])); } catch (e) { return false; } };
  const SURPRESA = ['vila', 'tribo', 'porto', 'encontro', 'regiao', 'lago', 'praia', 'penhasco', 'desfiladeiro', 'castelo', 'ruinas', 'cemiterio', 'mundo116', 'rua', 'interior'];
  const vai = fn => { UI.closeModal(); fn(); };
  function abrir() {
    if (!isGM()) return; UI.modal({ title: 'O que você quer planejar?', cls: 'plj', body: h('div', { class: 'plj-l', id: 'plj' }, Object.entries(L).map(([k, v]) => h('button', { type: 'button', class: 'plj-b', id: 'plj-' + k, style: { '--c': v[2] }, onclick: () => vai(v[3]) }, h('b', {}, v[0]), h('span', {}, v[1]), tem(k) ? h('small', {}, 'Tem um começado') : null)),
      h('button', { type: 'button', class: 'plj-b sur', id: 'plj-surpresa', onclick: () => vai(() => Pacotes.ger(() => Gerador.abrir(SURPRESA[Math.floor(Math.random() * SURPRESA.length)], { op: null }))) }, h('b', {}, 'Me surpreenda'), h('span', {}, 'O site sorteia um lugar e já mostra pronto.'))), actions: [{ label: 'Fechar' }] });
  }
  return { abrir, L };
})();
