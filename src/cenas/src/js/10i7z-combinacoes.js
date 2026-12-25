/* ---------------------------------------------------------------
   10i7z. AS COMBINAÇÕES DE ELEMENTOS (lote 462). Uma tabela só, usada pelo Combinar poderes, pelo choque de dois blasters e pela
   tela de efeitos do mestre (Shift+E). Cada par tem um resultado, ou mais de um: [nome, o desenho (10i9e, resultado), as marcas no
   chão (sem elas, as dos dois elementos)]. Luz + Sombra = Consciência (Dalmo, 25/12), com o Eclipse como segunda opção.
   --------------------------------------------------------------- */
const ELEMENTOS = { fogo: ['Fogo', '#ff7a2a', 'queimado'], agua: ['Água', '#3f8fe8', 'poca'], raio: ['Raio', '#ffe45c', 'raio'], vento: ['Vento', '#a8f0d0', 'vento'], gelo: ['Gelo', '#9fe0ff', 'gelo'], terra: ['Terra', '#c08a50', 'cratera'], luz: ['Luz', '#fff2b0', 'luz'], sombra: ['Sombra', '#8a5ad8', 'sombra'], planta: ['Planta', '#6fd06a', 'raizes'], psi: ['Mente', '#e58bd8', 'psi'] };
const Combos = (() => {
  // o desenho: 0 explosão, 1 tornado, 2 raios, 3 consciência, 4 eclipse, 5 vapor, 6 erupção, 7 espinhos, 8 flores, 9 chamas, 10 sol, 11 mente, 12 onda, 13 aurora, 14 redemoinho
  const PARES = {
    'agua+fogo': [['Explosão de vapor', 5]], 'agua+gelo': [['Avalanche', 7]], 'agua+luz': [['Arco-íris', 13]], 'agua+planta': [['Selva viva', 8]], 'agua+psi': [['Maré dos sonhos', 11]], 'agua+raio': [['Tempestade elétrica', 2]], 'agua+sombra': [['Abismo', 14]], 'agua+terra': [['Mar de lama', 12, ['poca', 'cratera']]], 'agua+vento': [['Tufão', 1]],
    'fogo+gelo': [['Choque térmico', 5, ['raio', 'poca']]], 'fogo+luz': [['Sol nascente', 10]], 'fogo+planta': [['Floresta em chamas', 9]], 'fogo+psi': [['Delírio em chamas', 11]], 'fogo+raio': [['Plasma', 2]], 'fogo+sombra': [['Chama negra', 9]], 'fogo+terra': [['Erupção', 6, ['cratera', 'queimado']]], 'fogo+vento': [['Tornado de fogo', 1]],
    'gelo+luz': [['Aurora', 13]], 'gelo+planta': [['Jardim congelado', 7]], 'gelo+psi': [['Mente gelada', 11]], 'gelo+raio': [['Cristal elétrico', 7]], 'gelo+sombra': [['Noite eterna', 14]], 'gelo+terra': [['Era do gelo', 7]], 'gelo+vento': [['Nevasca cortante', 1]],
    'luz+planta': [['Primavera', 8]], 'luz+psi': [['Revelação', 10]], 'luz+raio': [['Julgamento', 2]], 'luz+sombra': [['Consciência', 3, ['consciencia']], ['Eclipse', 4]], 'luz+terra': [['Cristal sagrado', 7]], 'luz+vento': [['Vento sagrado', 1]],
    'planta+psi': [['Esporos do sonho', 11, ['esporos', 'psi']]], 'planta+raio': [['Espinhos elétricos', 7]], 'planta+sombra': [['Jardim morto', 8, ['ossos', 'sombra']]], 'planta+terra': [['Floresta ancestral', 8]], 'planta+vento': [['Tempestade de folhas', 1]],
    'psi+raio': [['Curto na mente', 2]], 'psi+sombra': [['Pesadelo', 14]], 'psi+terra': [['Peso do mundo', 14, ['cratera', 'psi']]], 'psi+vento': [['Sussurros', 1]],
    'raio+sombra': [['Raio negro', 2]], 'raio+terra': [['Terremoto elétrico', 2]], 'raio+vento': [['Ciclone de raios', 1]], 'sombra+terra': [['Buraco sem fundo', 14, ['cratera', 'sombra']]], 'sombra+vento': [['Vendaval sombrio', 1]], 'terra+vento': [['Tempestade de areia', 1]],
  };
  const DOBRO = { fogo: 9, agua: 12, raio: 2, vento: 1, gelo: 7, terra: 6, luz: 10, sombra: 14, planta: 8, psi: 11 }, DO_SITE = { FOGO: 'fogo', AGUA: 'agua', PEDRA: 'terra', GELO: 'gelo', TROVAO: 'raio', PLANTA: 'planta', VENTO: 'vento', LUZ: 'luz', SOMBRAS: 'sombra', PSI: 'psi' };
  // os resultados do par, prontos: { id, n, k, a, b, c, c2, mks, i }
  function de(a, b) {
    if (!ELEMENTOS[a] || !ELEMENTOS[b]) return []; const [x, y] = [a, b].sort(), l = x === y ? [[ELEMENTOS[x][0] + ' em dobro', DOBRO[x]]] : PARES[x + '+' + y] || [];
    return l.map(([n, k, m], i) => ({ id: 'u:' + x + '+' + y + (i ? ':' + i : ''), n, k, i, a: x, b: y, c: ELEMENTOS[a][1], c2: x === y ? clareada(ELEMENTOS[b][1]) : ELEMENTOS[b][1], mks: m || [...new Set([ELEMENTOS[x][2], ELEMENTOS[y][2]])] }));
  }
  const clareada = c => '#' + [1, 3, 5].map(i => Math.round((parseInt(c.slice(i, i + 2), 16) + 255) / 2).toString(16).padStart(2, '0')).join('');
  const um = (a, b, i) => { const l = de(a, b); return l[i] || l[0] || null; };
  const TODOS = Object.keys(PARES).flatMap(k => de(...k.split('+')));
  // o efeito no lugar: a animação para todos e as marcas dos dois elementos no chão
  const solta = (x, y, a, b, i, r) => { const q = um(a, b, i); if (q) EfeitosMestre.lancar(q.id, x, y, { r: r || 2.5, f: 'circ', semUso: true, semRevelar: true }, null); return q; };
  return { PARES, TODOS, DO_SITE, de, um, solta };
})();
