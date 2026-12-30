/* ---------------------------------------------------------------
   Os ícones em pixel art do site (lote 486, Dalmo 26/12: "ícones em pixel art ao invés de emote").
   Cada um tem 16 × 16 pontos e é descrito por poucas formas; o contorno escuro sai sozinho. Quem escreve a tela continua
   escrevendo o emoji no texto: nas Cenas, o h() troca pelo desenho; nas outras páginas, PxIcones.html('🎂') ou PxIcones.por(el, texto).
   Emoji sem desenho aqui é erro: src/tests/px-icones.test.js procura no site inteiro.
   Formas (coordenadas de 0 a 15; deixe a borda livre para o contorno):
     r x y l a cor   retângulo         d x y raio cor   disco          o x y raio cor   anel
     l x y x y cor   linha             t x y x y cor    linha grossa   p cor x,y x,y …  polígono cheio
     . cor x,y …     pontos            m                espelha a metade esquerda na direita
   --------------------------------------------------------------- */
(function (raiz) {
  'use strict';
  const COR = { k: '#1a1420', w: '#f8f4e8', g: '#b8bfcc', G: '#7a8294', D: '#464e60', r: '#e0404c', R: '#8e1f33', o: '#f08a2c', y: '#ffd24a', Y: '#c8892a', n: '#a86c3a', N: '#64401f', e: '#62c454', E: '#2b7a3c', c: '#6ae0f4', C: '#2a9cc0', b: '#4a8cf0', B: '#2a4ca4', p: '#b478f4', P: '#6434a4', m: '#f498c4', s: '#f4c8a0', S: '#c88a64' };
  const D = {
    // dados, luta e corpo
    '🎲': 'r 2 2 12 12 w; r 2 12 12 2 g; r 12 2 2 12 g; r 4 4 2 2 r; r 9 4 2 2 r; r 4 9 2 2 r; r 9 9 2 2 r; r 7 7 1 1 r',
    '💀': 'd 7.5 6 5 w; r 5 10 6 4 w; r 4 5 3 3 k; r 9 5 3 3 k; r 7 9 2 1 k; . k 6,13 9,13 6,12 9,12; . r 5,6 10,6',
    '⚔': 't 2 2 10 10 g; t 13 2 5 10 w; l 8 12 12 8 y; l 3 8 7 12 y; . n 12,12 13,13 3,12 2,13',
    '🗡': 't 12 2 6 8 w; l 13 2 7 8 g; l 3 7 8 12 y; l 4 7 8 11 Y; t 2 12 4 10 n',
    '🔪': 'p g 5,2 9,2 9,9 6,9; r 8 2 2 7 w; r 6 9 4 1 D; r 7 10 3 4 n; . y 8,11 8,13',
    '🪓': 't 4 13 10 3 n; p g 6,2 11,1 14,5 13,9 9,6; l 12 2 14 5 w; l 14 5 13 9 w; l 13 2 14 4 w',
    // (lote 532) as peças do Arsenal
    '👢': 'r 5 2 5 8 n; r 5 2 5 2 y; r 5 9 8 4 n; r 5 12 9 2 N; r 6 4 1 6 N; . y 11,10',
    '🦺': 'p g 2,3 5,2 10,2 13,3 13,7 11,8 11,13 4,13 4,8 2,7; r 6 2 3 2 k; l 7 5 7 12 G; r 5 6 2 4 w; r 9 6 1 4 G; r 4 12 8 1 y',
    '💍': 'o 7.5 10 4 y; . Y 5,13 6,14 9,14 10,13; p c 7.5,1 11,4 7.5,7 4,4; . w 6,3 7,3',
    '🧰': 'r 2 6 12 8 r; r 2 9 12 1 R; r 6 3 4 1 G; r 5 4 1 2 G; r 10 4 1 2 G; r 6 8 4 3 y; r 7 9 2 1 Y',
    '🛡': 'p b 2,2 13,2 13,8 7.5,14 2,8; p c 4,4 7,4 7,11 4,8; r 7 3 1 10 w; r 3 6 10 1 w',
    '👊': 'r 3 5 10 6 s; r 3 5 2 3 S; r 6 5 1 3 S; r 9 5 1 3 S; r 5 11 6 3 r; r 3 8 6 2 s; r 3 10 8 1 S; . y 1,3 7,2 13,3',
    '✊': 'r 4 4 9 7 s; r 6 3 1 5 S; r 9 3 1 5 S; r 12 5 1 4 S; r 3 7 6 2 s; r 3 9 7 1 S; r 5 11 6 3 b; r 5 3 7 1 s',
    '🤛': 'r 2 4 7 7 s; r 2 6 5 1 S; r 2 8 5 1 S; r 7 4 3 3 s; r 9 5 4 5 r; r 12 5 1 5 R; . y 1,2 1,12',
    '✋': 'r 4 7 8 6 s; r 4 3 1 5 s; r 6 2 1 6 s; r 8 2 1 6 s; r 10 3 1 5 s; r 2 7 2 3 s; r 5 13 6 1 S; r 6 10 4 1 S',
    '🖐': 'r 4 7 8 6 c; r 3 2 2 6 c; r 6 1 2 7 c; r 9 2 2 6 c; r 12 4 2 5 c; r 1 7 3 3 c; r 5 12 6 1 C; r 6 9 4 1 w',
    '🫳': 'r 2 3 9 4 s; r 10 4 4 2 n; r 2 7 1 5 s; r 4 7 1 6 s; r 6 7 1 6 s; r 8 7 1 5 s; r 3 6 7 1 S',
    '🫰': 'r 5 7 6 5 s; r 5 11 6 1 S; r 3 3 2 6 s; r 6 4 2 3 s; r 6 12 4 2 b; . y 1,1 3,1 5,1 1,4; l 10 3 12 1 c; l 11 5 13 5 c',
    '🤝': 'r 1 5 4 5 b; r 11 5 4 5 r; r 5 6 6 4 s; l 6 9 9 6 S; r 6 10 1 1 s; r 8 10 1 1 S; r 5 5 3 1 s',
    '🦾': 'p g 2,3 6,2 7,5 6,9 9,10 9,13 4,13 1,9; t 7 10 12 8 g; r 11 3 3 6 g; r 11 3 1 2 w; r 13 3 1 2 w; r 12 3 1 2 0; l 3 4 4 8 w; . D 5,10 8,11 12,7; r 5 11 1 2 r; . c 4,10 12,6',
    '🦍': 'd 7.5 6 4.5 D; r 2 9 12 4 D; r 5 5 6 5 G; r 5 6 2 1 y; r 9 6 2 1 y; r 6 9 4 1 k; r 2 12 3 2 G; r 11 12 3 2 G',
    '🧘': 'd 7.5 4 2 s; r 6 6 4 4 c; r 3 11 10 2 c; r 4 9 2 2 s; r 10 9 2 2 s; . w 2,3 13,3 1,7 14,7; r 5 13 6 1 C',
    '🚶': 'd 8 3 1.5 s; r 7 5 3 5 b; l 7 6 5 9 s; l 10 6 12 8 s; t 7 10 5 13 D; t 9 10 11 13 D',
    '🤾': 'd 6 4 1.5 s; r 5 6 3 4 r; l 8 6 11 4 s; l 4 7 2 9 s; t 5 10 3 13 D; t 7 10 10 12 D; d 12 3 1.6 y',
    '👥': 'd 10.5 4.5 2.3 b; p b 8,8 13,8 14,13 7,13; d 5.5 5.5 2.4 c; p c 3,9 8,9 9,14 2,14; . w 4,5 3,10',
    '👣': 'r 3 4 3 4 w; r 3 9 3 2 w; . w 3,2 5,2; r 10 7 3 4 c; r 10 12 3 2 c; . c 10,5 12,5',
    '👁': 'p w 1,8 5,4 10,4 14,8 10,11 5,11; d 7.5 7.5 2.6 b; d 7.5 7.5 1 k; . w 9,6',
    '👄': 'p r 1,7 5,4 7,5 8,5 10,4 14,7 11,11 4,11; r 4 7 8 1 k; r 5 8 6 1 w; r 4 5 2 1 m',
    '🤫': 'd 7.5 7 5.5 y; . k 5,5 10,5 5,6 10,6; r 6 9 4 1 k; r 7 7 2 6 s; r 7 12 3 2 s; r 8 8 1 5 S',
    '😡': 'd 7.5 7.5 5.8 r; l 3 4 6 6 k; l 12 4 9 6 k; . w 5,7 10,7; . k 6,7 9,7; r 5 10 6 1 k; . k 4,11 11,11; r 6 3 3 1 o',
    '😈': 'p P 2,1 5,4 3,6; p P 13,1 10,4 12,6; d 7.5 8 5.2 p; . y 5,7 10,7 6,7 9,7; r 5 10 6 2 k; . w 5,10 10,10 7,10',
    '👹': 'p w 2,1 4,4 5,2; p w 13,1 11,4 10,2; d 7.5 8 5.4 r; r 4 6 3 2 y; r 9 6 3 2 y; . k 5,7 10,7; r 5 10 6 2 k; . w 5,11 10,11 5,12 10,12; r 7 8 2 1 R',
    '👻': 'd 7.5 6 4.5 w; r 3 6 10 7 w; . w 3,13 6,13 7,13 8,13 11,13 12,13; r 5 5 2 3 k; r 9 5 2 3 k; r 12 6 1 6 c; r 7 9 2 1 k',
    '🩸': 'p r 8,1 12,8 12,11 9,14 6,14 3,11 3,8; r 5 9 1 3 m; r 6 12 1 1 m; r 11 9 1 3 R',
    '💔': 'd 4.8 5.5 3 r; d 10.2 5.5 3 r; p r 2,7 13,7 7.5,13; l 8 3 6 6 k; l 6 6 9 8 k; l 9 8 7 12 k; . m 4,4',
    '💚': 'd 4.8 5.5 3 e; d 10.2 5.5 3 e; p e 2,7 13,7 7.5,13; r 7 5 2 6 w; r 5 7 6 2 w; . w 3,4',
    '🩹': 't 3 11 11 3 s; t 4 12 12 4 s; t 5 12 12 5 S; r 6 6 4 4 w; . S 7,7 9,7 8,8 7,9 9,9; . n 4,11 11,4',
    '🩻': 'p P 2,13 5,7 9,5 14,1 11,7 7,10; p p 3,12 6,8 10,5 13,2 10,7 6,10; l 3 12 13 2 w; . r 4,4 5,3 11,11 12,10 2,6 9,13; . m 6,6 10,9',
    '🧬': 'l 4 1 11 5 c; l 11 5 4 9 c; l 4 9 11 13 c; l 11 1 4 5 m; l 4 5 11 9 m; l 11 9 4 13 m; r 6 7 4 1 w; r 5 3 5 1 w; r 6 11 4 1 w',
    // energia
    '⚡': 'p y 9,1 3,8 7,8 5,14 12,6 8,6 11,1; l 9 2 5 7 w',
    '🔥': 'p o 8,1 12,6 12,11 9,14 6,14 3,11 3,7 5,5 6,7; p y 8,6 10,9 10,12 8,13 6,13 5,10; r 7 11 2 2 w',
    '💥': 'p r 7.5,0 9,4 13,2 11,6 15,8 11,9 13,13 9,11 7.5,15 6,11 2,13 4,9 0,8 4,6 2,2 6,4; d 7.5 7.5 3 o; d 7.5 7.5 1.6 y',
    '✨': 'p y 6,2 7.5,6 11,7.5 7.5,9 6,13 4.5,9 1,7.5 4.5,6; . w 6,7 6,8 5,7 7,7; . y 12,2 12,4 11,3 13,3 12,12 12,14 11,13 13,13; . w 12,3 12,13',
    '☄': 'l 14 1 8 7 o; l 14 3 9 8 y; l 12 1 7 6 y; l 13 2 8 7 w; l 10 1 6 5 r; l 14 5 10 9 r; d 5.5 9.5 4 N; d 5 9 2.4 n; . o 3,11 7,11 7,8; . y 5,10',
    '🌑': 'd 7.5 7.5 5.6 p; d 7.5 7.5 4 k; o 7.5 7.5 5.6 m; . w 1,2 13,3 2,13; r 5 5 2 1 P',
    '🌕': 'd 7.5 7.5 5.8 y; r 4 5 2 2 Y; r 9 4 1 1 Y; r 8 9 3 2 Y; r 5 11 1 1 Y; r 4 3 2 1 w',
    '🌙': 'd 7 7.5 5.6 y; d 10 5.5 4.6 0; . w 3,6 3,7 4,5; . w 12,4 11,8',
    '🔵': 'd 7.5 7.5 5.4 b; d 6.5 6.5 3 c; d 5.8 5.8 1.2 w; . c 1,2 13,2 14,12 2,13',
    '🟣': 'd 7.5 8 5.6 P; d 6.5 7 3.4 p; . e 5,3 10,5 11,10 5,11; r 4 5 2 1 w; . p 2,2 13,3',
    '🔴': 'o 7.5 7.5 6 r; d 7.5 7.5 4 r; d 6.5 6.5 1.3 m',
    '🛟': 'd 7.5 7.5 6 r; d 7.5 7.5 3.6 e; d 7.5 7.5 1.4 w',
    '◯': 'o 7.5 7.5 6 r; o 7.5 7.5 5 r; r 7 7 2 2 y',
    '◣': 'p r 1,8 13,2 14,8 13,13; p o 1,8 9,5 10,8 9,10; . y 1,8 2,8',
    '✳': 'l 7 2 7 13 r; l 8 2 8 13 r; r 2 7 12 2 r; l 3 3 12 12 o; l 12 3 3 12 o; r 6 6 4 4 y',
    '💠': 'p b 7.5,1 14,7.5 7.5,14 1,7.5; p c 7.5,4 11,7.5 7.5,11 4,7.5; r 7 7 2 2 w; . w 5,5',
    '🔮': 'd 7.5 6.5 5 p; r 4 11 8 1 Y; r 3 12 10 2 y; r 5 4 2 2 w; . m 9,8 10,6; . w 8,9',
    '🪐': 'd 7.5 7.5 4 o; r 4 6 7 1 y; r 5 9 6 1 Y; l 1 11 14 4 c; l 1 10 4 9 c; l 11 5 14 3 c; . w 2,3 13,11',
    '💎': 'p c 4,3 11,3 14,7 7.5,14 1,7; p w 4,3 7,3 5,6 2,6; l 1 7 13 7 b; l 5 7 7 12 b; l 10 7 8 12 C',
    '🧲': 'r 2 2 3 8 r; r 10 2 3 8 r; r 3 9 9 4 r; r 5 8 5 2 0; r 2 2 3 3 w; r 10 2 3 3 w; r 5 12 5 1 R; r 6 3 1 1 y; r 8 4 1 1 y',
    '🌀': 'd 7.5 7.5 6 P; o 7.5 7.5 4.8 p; d 7.5 7.5 3.2 P; o 7.5 7.5 2.2 c; . w 7,7 8,8 8,7; . p 11,5 4,10 5,3',
    '🔯': 'p p 7.5,1 14,11 1,11; p c 7.5,14 1,4 14,4; p w 7.5,4 11,6 11,9 7.5,11 4,9 4,6; r 7 7 2 2 p',
    '♨': 'r 3 12 10 2 r; r 4 11 8 1 o; l 4 9 5 6 w; l 5 6 4 3 w; l 7 9 8 6 w; l 8 6 7 3 w; l 10 9 11 6 w; l 11 6 10 3 w',
    // natureza e lugar
    '🌊': 'p b 1,13 1,8 4,3 9,2 12,5 11,7 9,5 7,7 9,10 14,11 14,13; l 2 7 5 3 c; l 5 3 9 2 w; . w 11,6 10,3; r 2 12 12 1 c',
    '🌬': 'l 1 4 10 4 w; . w 11,3 10,2 9,2; l 1 7 13 7 c; . c 14,6 14,5 13,4 12,4; l 2 10 9 10 w; . w 10,11 10,12 9,13; l 1 13 6 13 c',
    '💨': 'r 5 3 8 1 w; r 1 5 11 1 g; r 4 7 10 1 w; r 1 9 10 1 g; r 6 11 7 1 w; . w 13,2 14,8 12,12; . g 12,6 11,10',
    '🌪': 'r 2 2 12 2 w; r 3 5 10 1 o; r 3 6 9 1 g; r 5 8 6 1 o; r 5 9 5 1 w; r 7 11 3 1 o; r 7 12 2 2 g',
    '🌫': 'r 3 3 9 2 g; r 1 6 11 2 w; r 4 9 10 2 g; r 2 12 8 2 w',
    '🕳': 'p N 1,8 4,5 11,5 14,8 11,12 4,12; p k 3,8 5,6 10,6 12,8 10,11 5,11; r 4 5 7 1 n; . n 1,3 13,3 3,13',
    '🪨': 'p G 2,12 3,7 6,4 10,3 13,7 14,12; p g 4,7 6,5 9,4 8,8; r 3 12 11 1 D; l 9 8 11 11 D',
// (lote 492) os lugares, os grupos e os efeitos do Planejar a região
    '⛵': 'p w 7,1 7,10 2,10; p c 9,3 13,10 9,10; r 7 1 2 11 N; p n 1,11 14,11 12,14 3,14; l 2 12 13 12 y',
    '⚓': 'o 7.5 3.5 2 g; t 7 5 7 13 g; r 4 6 8 2 G; t 2 9 6 13 g; t 13 9 9 13 g; . w 7,6 7,8; r 1 8 2 2 G; r 13 8 2 2 G',
    '🏟': 'r 1 5 14 8 S; d 7.5 8 5 Y; d 7.5 8 3 y; r 1 5 14 2 s; r 2 10 2 3 N; r 6 10 3 3 N; r 11 10 2 3 N; r 3 2 1 3 r; r 11 2 1 3 r; r 4 2 2 1 r; r 12 2 2 1 r',
    '📚': 'r 2 2 3 12 r; r 5 3 3 11 b; r 8 2 3 12 e; t 12 4 13 13 y; r 2 4 3 1 y; r 5 5 3 1 w; r 8 4 3 1 w; r 2 11 3 1 y; r 5 11 3 1 w; r 8 11 3 1 w',
    '⚗': 'r 6 1 4 2 g; r 7 3 2 4 c; p c 7,6 9,6 13,13 3,13; p p 5,9 11,9 13,13 3,13; . w 6,11 9,10 8,12; r 3 13 10 1 P',
    '🍺': 'r 3 5 8 9 y; r 3 5 2 9 Y; o 11.5 9.5 2.5 g; r 2 2 10 4 w; r 3 1 3 1 w; r 8 1 3 1 w; r 6 7 1 5 w; r 9 7 1 5 w',
    '🍇': 'd 5 7 2 p; d 10 7 2 p; d 7.5 8 2 P; d 5.5 10 2 P; d 9.5 10 2 p; d 7.5 13 1.6 P; t 7 2 7 5 n; p e 8,2 13,1 12,5; . m 5,6 10,6 9,9',
    '⛰': 'p G 7,1 14,14 0,14; p g 7,1 9,5 6,8 4,7; p w 7,1 9,5 7,4 5,6; p D 11,7 15,14 8,14; l 5 9 3 14 D',
    '🌋': 'p D 5,5 10,5 15,14 0,14; p G 5,5 8,5 6,14 1,14; r 5 4 6 2 r; d 7.5 2.5 2 o; . y 7,1 8,2 4,2 11,1; t 7 6 6 10 o; t 9 6 11 11 r; l 6 10 5 13 y',
    '🔭': 't 2 9 11 4 b; t 11 2 13 6 y; r 1 8 2 4 B; t 7 9 4 14 n; t 7 9 11 14 n; r 6 8 3 2 g; . w 5,7 8,5; . y 2,2 5,1 14,11',
    '🕷': 'd 7.5 9 3 D; d 7.5 5 2 D; t 5 8 1 5 G; t 10 8 14 5 G; t 5 10 1 13 G; t 10 10 14 13 G; l 5 7 2 2 G; l 10 7 13 2 G; . r 6,5 9,5; r 7 9 2 2 r',
    '🐝': 'd 5 4 2.4 c; d 10 4 2.4 c; d 7.5 9 4 y; r 4 8 8 1 k; r 4 11 8 1 k; r 6 13 3 1 k; . w 4,3 9,3; r 6 5 3 2 k; . w 6,5 8,5',
    '⚙': 'd 7.5 7.5 5 g; r 6 1 3 3 g; r 6 11 3 3 g; r 1 6 3 3 g; r 11 6 3 3 g; r 3 3 2 2 G; r 10 3 2 2 G; r 3 10 2 2 G; r 10 10 2 2 G; d 7.5 7.5 2 D; . w 4,5 5,4 6,3',
    '🎪': 'p r 7.5,2 14,8 1,8; p w 7.5,2 9,8 6,8; r 2 8 12 6 w; r 2 8 2 6 r; r 6 8 1 6 r; r 9 8 1 6 r; r 12 8 2 6 r; r 7 10 2 4 k; r 7 0 1 2 N; r 8 0 3 1 y',
    '🤖': 'r 3 4 10 8 g; r 3 4 10 1 w; r 5 6 2 3 c; r 9 6 2 3 c; r 5 10 6 1 D; r 7 1 2 3 G; . r 7,1 8,1; r 1 6 2 4 G; r 13 6 2 4 G; r 5 12 6 2 G',
    '🐉': 'p e 2,5 8,3 12,6 9,9 3,8; p E 8,7 14,12 9,14 6,10; p r 7,3 13,1 11,5; r 1 6 3 2 E; . k 5,5; . w 2,8 4,8; p R 10,7 15,4 14,9; t 5 11 2 14 E; . y 8,12 10,12',
    '☠': 'd 7.5 5 4 w; r 5 8 6 3 w; r 5 4 2 2 k; r 9 4 2 2 k; r 7 7 1 1 k; t 1 9 13 14 g; t 13 9 1 14 g; . k 6,10 8,10',
    '🏹': 'o 5 7.5 6 n; l 5 2 5 13 w; t 2 7 13 7 Y; p g 12,5 15,7.5 12,10; . r 2,6 2,9 3,6 3,9',
    '🐴': 'p n 4,2 9,2 13,8 12,11 8,9 9,14 3,14; p N 4,2 2,6 2,14 5,14 5,5; . k 8,5; r 5 0 2 3 n; r 10 9 3 2 S; . k 12,9; r 8 0 1 2 n',
    '🔑': 'o 4.5 7.5 3 y; r 7 7 8 2 y; r 11 9 2 3 y; r 14 9 1 2 Y; r 7 8 8 1 Y; . w 3,5 4,4',
    '✉': 'r 1 3 14 10 w; r 1 12 14 1 g; l 1 3 7 9 G; l 14 3 8 9 G; l 1 12 5 8 g; l 14 12 10 8 g; d 7.5 9 1.6 r; . R 8,10',
    '🐾': 'd 7.5 10.5 3 n; d 3 6.5 1.6 n; d 6 3.5 1.7 n; d 10 3.5 1.7 n; d 13 6.5 1.6 n; . S 7,9 6,10; r 5 12 6 1 N',
    '❄': 'r 7 1 2 14 c; r 1 7 14 2 c; t 3 3 12 12 w; t 12 3 3 12 w; r 6 6 4 4 w; . C 7,1 8,14 1,8 14,7; r 5 2 2 1 c; r 9 2 2 1 c; r 5 13 2 1 c; r 9 13 2 1 c',
    '🌧': 'd 5 5 3 g; d 10 4 3.4 g; r 2 5 12 3 g; r 3 7 10 1 G; t 4 10 3 13 b; t 8 10 7 14 c; t 12 10 11 13 b; . w 9,2 4,3',
    '🎵': 'r 6 2 2 9 p; r 12 1 2 8 p; r 6 1 8 3 p; r 6 4 8 1 P; d 5 11.5 2.2 p; d 11 10 2.2 p; . w 4,11 10,9',
    '📷': 'r 1 4 14 9 D; r 5 2 6 3 D; r 1 4 14 2 g; d 7.5 9 3.4 g; d 7.5 9 2 b; . w 6,8; r 12 4 2 1 r; r 2 12 12 1 k',
        '🌲': 'p e 7.5,1 12,6 3,6; p E 7.5,4 13,11 2,11; p e 7.5,5 10,9 3,9; r 7 11 2 3 n',
    '🪵': 'r 4 5 10 6 n; r 5 7 9 1 N; r 7 9 6 1 N; d 4 8 2.8 s; o 4 8 1.4 n; r 9 3 2 2 e',
    '🌸': 'd 7.5 3.8 2 m; d 3.8 6.8 2 m; d 11.2 6.8 2 m; d 5 11 2 m; d 10 11 2 m; d 7.5 7.5 1.6 y; . w 7,3 3,6 11,6 5,11',
    '🌺': 'd 7.5 3.5 2 c; d 4 7 2 c; d 11 7 2 c; d 7.5 9 2 b; d 7.5 6.5 1.4 w; r 7 11 1 3 E; r 8 12 3 1 e',
    '🌍': 'd 7.5 7.5 5.8 b; p e 3,4 7,3 8,6 5,8 6,11 4,10; p e 10,6 13,7 12,10 10,11 9,8; . w 5,2 10,2',
    '🌌': 'r 1 2 14 12 B; l 3 11 12 4 P; l 4 11 12 5 p; l 3 10 11 4 p; . w 3,4 6,5 11,9 8,12 13,12 5,8 12,3; . c 9,6 7,8',
    '🗺': 'p s 1,4 5,2 10,4 14,2 14,12 10,14 5,12 1,14; l 5 2 5 12 S; l 10 4 10 13 S; . e 3,6 3,7 2,6; l 6 9 9 7 r; . r 12,5 12,6; . b 7,4 8,5',
    '📍': 'd 7.5 5 4 r; p r 4,7 11,7 7.5,14; d 7.5 5 1.4 w; . m 5,3',
    '📌': 'r 4 2 8 2 r; r 5 4 6 4 r; r 3 8 10 2 R; r 7 10 2 4 g; r 6 4 1 4 m',
    '🏛': 'p w 7.5,1 14,5 1,5; r 2 5 12 1 g; r 3 6 2 6 w; r 7 6 2 6 w; r 11 6 2 6 w; r 1 12 14 2 g; . Y 7,3 8,3',
    '🏙': 'r 2 6 4 9 D; r 2 6 4 1 g; r 7 2 5 13 G; r 7 2 5 1 w; r 12 8 2 7 D; . c 3,8 5,10 3,12 8,4 10,6 8,8; . o 10,10 13,11 4,13 9,12; r 8 13 2 2 k',
    '🏚': 'p R 7,2 13,7 1,7; r 3 7 10 7 n; r 6 10 3 4 k; l 10 7 9 10 k; l 9 10 11 12 k; r 4 8 2 2 D; . 0 10,3 11,4 11,5 12,6',
    '🌉': 'r 1 7 5 2 n; r 10 7 5 2 n; r 2 9 2 5 G; r 12 9 2 5 G; l 6 8 7 10 n; l 9 8 9 11 n; r 1 5 1 2 N; r 4 5 1 2 N; r 11 5 1 2 N; r 14 5 1 2 N; . y 7,5 8,4',
    '🗼': 'r 5 2 6 3 g; r 5 1 1 1 g; r 7 1 2 1 g; r 10 1 1 1 g; r 6 5 4 8 G; r 4 12 8 2 D; r 7 6 2 3 y; r 6 5 1 7 g',
    '🧱': 'r 1 3 14 10 r; r 1 6 14 1 k; r 1 9 14 1 k; r 5 3 1 3 k; r 10 3 1 3 k; r 3 7 1 2 k; r 8 7 1 2 k; r 12 7 1 2 k; r 5 10 1 3 k; r 10 10 1 3 k; r 1 3 4 1 o; r 6 3 4 1 o',
    '🗿': 'p G 4,2 11,2 12,13 4,13; r 4 2 6 1 g; r 4 5 8 1 D; r 5 6 2 1 k; r 9 6 2 1 k; r 7 6 2 4 g; r 6 11 4 1 k',
    // bichos
    '🦊': 'p o 1,1 5,4 10,4 14,1 14,8 7.5,14 1,8; p w 1,8 5,8 7,13; p w 14,8 10,8 8,13; r 4 6 2 2 k; r 10 6 2 2 k; r 7 12 2 2 k; . n 2,3 13,3',
    '🐗': 'd 7.5 8 5 n; p N 2,2 5,3 3,6; p N 13,2 10,3 12,6; r 5 9 6 4 S; . k 6,11 9,11; . k 5,6 10,6; r 3 10 1 3 w; r 11 10 1 3 w; r 7 2 2 3 N',
    '🦘': 'p e 7.5,1 13,7 10,7 10,10 5,10 5,7 2,7; r 5 11 6 1 w; r 3 13 10 1 g',
    '🕊': 'p w 1,2 6,5 7,9 3,7; p w 14,2 9,5 8,9 12,7; r 6 6 4 6 w; r 7 4 2 2 w; . y 7,3 8,3; . k 7,4; p g 5,13 7,11 8,11 10,13; l 2 4 5 7 g; l 13 4 10 7 g',
    '🥚': 'd 7.5 9 4.5 s; d 7.5 6 3.4 s; l 5 8 7 6 N; l 7 6 9 9 N; l 9 9 11 7 N; . w 5,5 5,6; . e 7,8 8,9',
    // objetos
    '🎛': 'r 1 2 14 12 D; r 1 2 14 1 G; r 4 4 1 8 k; r 8 4 1 8 k; r 12 4 1 8 k; r 3 9 3 2 r; r 7 5 3 2 y; r 11 7 3 2 c',
    '💣': 'd 6.5 9 4.6 D; d 5 7.5 1.4 g; r 9 4 2 2 G; l 11 3 12 2 n; . y 13,1 14,3 12,0; . o 13,2',
    '⛓': 'o 4 4 2.4 g; o 7.5 7.5 2.4 w; o 11 11 2.4 g',
    '🔗': 'o 4.5 10.5 3 c; o 10.5 4.5 3 c; t 6 9 9 6 w',
    '🔣': 'r 2 2 5 5 r; d 11.5 4.5 2.4 b; p y 4.5,9 7,14 2,14; r 9 9 5 5 e; r 11 9 1 5 k; r 9 11 5 1 k',
    '🔢': 'r 1 4 4 8 r; r 6 4 4 8 b; r 11 4 4 8 e; r 3 6 1 4 w; . w 2,7; r 7 6 2 1 w; . w 8,7 7,8; r 7 9 2 1 w; r 12 6 2 1 w; . w 13,7 12,8 13,8; r 12 9 2 1 w',
    '🔓': 'o 6.5 4.5 3 g; r 7 5 5 3 0; r 3 7 9 7 y; r 3 13 9 1 Y; r 7 9 1 3 k; r 11 7 1 6 Y',
    '🔒': 'o 7.5 5 3.4 g; r 3 7 10 7 y; r 3 13 10 1 Y; r 7 9 2 3 k; r 12 7 1 6 Y',
    '🕹': 'r 2 11 12 3 G; r 2 11 12 1 g; r 7 5 2 6 n; d 7.5 4 2.4 r; . m 6,3; . y 11,12',
    '🎯': 'd 7.5 7.5 6 r; d 7.5 7.5 4.4 w; d 7.5 7.5 2.8 r; d 7.5 7.5 1 w; l 8 7 13 2 N; . y 13,1 14,2',
    '💬': 'r 2 2 12 8 w; r 1 3 14 6 w; p w 4,10 8,10 4,14; . k 4,6 7,6 8,6 11,6 5,6 10,6',
    '🎬': 'r 1 6 14 8 D; r 1 2 14 3 w; . k 2,2 3,3 4,4 6,2 7,3 8,4 10,2 11,3 12,4 3,2 4,3 7,2 8,3 11,2 12,3; r 3 9 10 1 G; r 3 11 6 1 G',
    '⬛': 'r 2 2 12 12 k; r 3 3 10 10 D; r 4 4 8 8 k; . g 3,3 4,3 3,4',
    '♟': 'd 7.5 4 2.4 w; r 6 6 4 1 g; p w 7.5,5 10,11 5,11; r 3 11 10 1 g; r 3 12 10 2 w',
    '🔔': 'd 7.5 6 4 y; r 4 6 8 5 y; r 2 11 12 1 Y; r 7 1 2 1 Y; r 6 12 4 2 n; r 5 5 1 4 w',
    '📏': 't 2 11 11 2 y; t 4 13 13 4 y; t 3 12 12 3 y; . k 5,9 7,7 9,5 6,10 10,6 11,3',
    '🧹': 'l 13 1 7 7 n; l 13 2 8 7 N; p y 5,6 9,10 6,14 1,10; l 5 7 8 10 r; l 3 10 5 12 Y; l 5 9 7 11 Y',
    '⏩': 'p c 2,2 8,7.5 2,13; p b 8,2 14,7.5 8,13',
    '⏭': 'p y 1,3 6,7.5 1,12; p y 6,3 11,7.5 6,12; r 12 3 2 10 y',
    '⚠': 'p y 7.5,1 14,13 1,13; r 7 5 2 4 k; r 7 10 2 2 k; r 2 13 12 1 Y',
    '⏳': 'r 3 1 10 2 Y; r 3 12 10 2 Y; p c 4,3 11,3 8,7 8,8 11,12 4,12 7,8 7,7; r 5 4 6 1 w; p b 5,12 10,12 7.5,9; . w 7,7',
    '⌛': 'r 3 1 10 2 Y; r 3 12 10 2 Y; p w 4,3 11,3 8,7 8,8 11,12 4,12 7,8 7,7; p o 5,12 10,12 7.5,9; r 6 5 3 1 o',
    '⏱': 'r 6 0 4 2 Y; d 7.5 8.5 5.2 g; d 7.5 8.5 4 w; r 7 5 1 4 k; r 8 8 3 1 r; . Y 12,3 13,4',
    '📦': 'r 2 5 12 9 n; p s 2,5 5,2 11,2 14,5; r 7 3 2 11 y; r 2 5 12 1 N; r 3 11 3 1 N',
    '📜': 'r 3 3 9 10 s; r 2 2 11 2 S; r 4 12 10 2 S; r 5 6 6 1 N; r 5 8 5 1 N; r 5 10 6 1 N; . w 3,2 13,12',
    '🪝': 'l 9 1 9 9 g; l 10 1 10 10 G; r 5 12 4 1 g; r 6 13 3 1 G; . g 4,11 3,10 3,9 9,11 4,8 9,10; . r 3,8 2,9; r 8 1 4 1 n',
    '🕯': 'r 6 7 4 7 w; r 9 7 1 7 g; . w 5,9 5,10; r 4 13 8 1 Y; p c 7.5,1 9,4 7.5,6 6,4; . w 7,4',
    '🧵': 'r 3 1 10 2 n; r 3 12 10 2 n; r 4 3 8 9 c; r 4 5 8 1 C; r 4 7 8 1 C; r 4 9 8 1 C; l 12 9 14 12 w',
    '🪡': 'l 13 1 4 10 g; l 12 1 3 10 w; . 0 12,2; l 12 3 14 6 r; l 14 6 11 10 r; l 11 10 13 13 r; l 13 13 6 13 r',
    '🪟': 'r 2 1 12 13 n; r 3 2 10 11 c; r 7 2 1 11 n; r 3 7 10 1 n; . w 4,4 5,3 9,5 10,4; r 3 10 4 3 e; r 8 11 5 2 e; r 1 14 14 1 N',
    '🧩': 'r 2 6 9 8 e; r 5 3 3 3 e; r 11 8 3 3 e; r 2 13 9 1 E; r 2 9 2 2 0; r 3 7 3 1 w; r 5 3 1 1 w; r 13 9 1 2 E',
    '☯': 'd 7.5 7.5 6.4 w; p k 8,2 12,4 13,8 12,12 8,13; d 7.5 4.5 2.2 w; d 7.5 10.5 2.2 k; r 7 4 1 1 k; r 7 10 1 1 w',
    '🔄': 'l 3 5 11 5 c; l 3 4 11 4 c; p c 10,1 14,4.5 10,8; l 4 11 12 11 p; l 4 10 12 10 p; p p 5,7 1,10.5 5,14',
    '⬆': 'p y 7.5,1 14,8 10,8 10,14 5,14 5,8 1,8; r 6 8 1 5 w',
    '⬇': 'p y 7.5,14 14,7 10,7 10,1 5,1 5,7 1,7; r 6 2 1 5 w',
    '➖': 'd 7.5 7.5 5.6 g; r 0 7 16 2 r; r 1 7 14 1 w',
    '｜': 'd 7.5 7.5 5.6 g; r 7 0 2 16 r; r 7 1 1 14 w',
    '╲': 'd 7.5 7.5 5.6 g; l 1 0 15 14 r; l 0 1 14 15 r; l 0 0 15 15 w',
    '╱': 'd 7.5 7.5 5.6 g; l 14 0 0 14 r; l 15 1 1 15 r; l 15 0 0 15 w',
    '🎂': 'r 2 8 12 6 m; r 2 11 12 1 w; p w 2,8 14,8 13,10 11,9 9,10 7,9 5,10 3,9; r 4 4 1 4 c; r 7 4 1 4 y; r 10 4 1 4 c; . o 4,2 7,2 10,2 4,3 7,3 10,3; r 1 14 14 1 g',
    '⚖': 'r 7 1 2 12 Y; r 2 3 12 1 y; r 4 13 8 1 Y; l 3 4 1 9 g; l 3 4 5 9 g; l 12 4 10 9 g; l 12 4 14 9 g; r 1 9 5 2 y; r 10 9 5 2 y',
  };
  const limpo = e => String(e).replace(/\ufe0f/g, ''), N = 16;
  // desenha as formas numa grade 16 × 16 de letras (null: vazio)
  function grade(txt) {
    const g = new Array(N * N).fill(null), poe = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = c === '0' ? null : c; };
    const linha = (x0, y0, x1, y1, f) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) f(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); };
    for (const passo of txt.split(';')) {
      const q = passo.trim().split(/\s+/), k = q[0], a = q.slice(1);
      if (k === 'r') { for (let y = 0; y < +a[3]; y++) for (let x = 0; x < +a[2]; x++) poe(+a[0] + x, +a[1] + y, a[4]); }
      else if (k === 'd' || k === 'o') { const [X, Y, r] = a.map(Number); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - X, y - Y); if (d <= r + 0.12 && (k === 'd' || d > r - 0.9)) poe(x, y, a[3]); } }
      else if (k === 'l') linha(+a[0], +a[1], +a[2], +a[3], (x, y) => poe(x, y, a[4]));
      else if (k === 't') linha(+a[0], +a[1], +a[2], +a[3], (x, y) => { x = Math.round(x); y = Math.round(y); poe(x, y, a[4]); poe(x + 1, y, a[4]); poe(x, y + 1, a[4]); });
      else if (k === '.') a.slice(1).forEach(p => { const [x, y] = p.split(',').map(Number); poe(x, y, a[0]); });
      else if (k === 'p') { const l = a.slice(1).map(p => p.split(',').map(Number)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [xi, yi] = l[i], [xj, yj] = l[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi + 0.01) d = !d; } if (d) poe(x, y, a[0]); } l.forEach((p, i) => { const s = l[(i + 1) % l.length]; linha(p[0], p[1], s[0], s[1], (x, y) => poe(x, y, a[0])); }); }
    }
    const s = g.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y * N + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => x + i >= 0 && y + j >= 0 && x + i < N && y + j < N && g[(y + j) * N + x + i])) s[y * N + x] = 'k';
    return s;
  }
  const telas = {}, urls = {}, tem = e => Object.prototype.hasOwnProperty.call(D, limpo(e));
  function tela(e) { e = limpo(e); if (!tem(e)) return null; if (!telas[e]) { const cv = telas[e] = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); grade(D[e]).forEach((l, i) => { if (l) { c.fillStyle = COR[l]; c.fillRect(i % N, Math.floor(i / N), 1, 1); } }); } return telas[e]; }
  const url = e => { e = limpo(e); return urls[e] || (urls[e] = tela(e) ? tela(e).toDataURL('image/png') : ''); };
  const RE = new RegExp('(' + Object.keys(D).sort((a, b) => b.length - a.length).join('|') + ')\ufe0f?', 'gu'), TEM = new RegExp(RE.source, 'u');
  let css = false; function estilo() { if (css || typeof document === 'undefined') return; css = true; const s = document.createElement('style'); s.textContent = '.pxi{display:inline-block;width:16px;height:16px;flex:none;vertical-align:-3px;background-size:100% 100%;background-repeat:no-repeat;image-rendering:pixelated;font-size:0}'; (document.head || document.documentElement).append(s); }
  function el(e) { estilo(); const s = document.createElement('i'); s.className = 'pxi'; s.setAttribute('aria-hidden', 'true'); s.style.backgroundImage = `url(${url(e)})`; s.dataset.pxi = limpo(e); return s; }
  // o texto em pedaços: palavras e desenhos
  function nos(txt) { txt = String(txt); const out = []; let u = 0; for (const m of txt.matchAll(RE)) { if (m.index > u) out.push(document.createTextNode(txt.slice(u, m.index))); out.push(el(m[1])); u = m.index + m[0].length; } if (u < txt.length) out.push(document.createTextNode(txt.slice(u))); return out; }
  const temAlgum = txt => TEM.test(txt), por = (alvo, txt) => { if (temAlgum(txt)) alvo.replaceChildren(...nos(txt)); else alvo.textContent = txt; }, sem = txt => String(txt).replace(RE, '').replace(/^\s+/, '');
  const html = e => { estilo(); return tem(e) ? `<i class="pxi" aria-hidden="true" data-pxi="${limpo(e)}" style="background-image:url(${url(e)})"></i>` : e; };
  // na marcação parada das páginas: <i data-px="🎲"></i>
  const varre = () => document.querySelectorAll('i[data-px]').forEach(x => { if (tem(x.dataset.px)) x.replaceWith(el(x.dataset.px)); });
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', varre); else varre(); }
  raiz.PxIcones = { D, COR, grade, tem, tela, url, el, nos, por, sem, html, temAlgum };
})(typeof window !== 'undefined' ? window : globalThis);
