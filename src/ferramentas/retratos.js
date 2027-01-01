// Faz as imagens retratos/r_*.png a partir de tc/retratos.js (o token que chega sem imagem usa o retrato da carta dele).
// Rodar quando um retrato mudar:  node src/ferramentas/retratos.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), R = require('../../tc/retratos.js'), D = path.join(__dirname, '../../retratos'), K = 8, N = 40;
const FUNDO = { Silk: ['#103a34', '#4ab09a'], Humano: ['#2a2434', '#7a6a9a'], Kitsune: ['#3a1030', '#b04a80'], 'Anão': ['#2e1c12', '#a0643a'], Orc: ['#2a1a14', '#8a5a3a'], Draconato: ['#1c1a2e', '#5a5a9a'], Konaito: ['#1a1030', '#5a3a8a'], Gato: ['#1e2a4a', '#4a7ac0'], Raposa: ['#3a1a1a', '#b05a3a'], Coelho: ['#1e3a3a', '#4a9a8a'], Lobo: ['#1a2232', '#5a7090'], Cachorro: ['#2e2414', '#a07a3a'], Rato: ['#26301a', '#6a8a3a'], 'Pássaro': ['#10304a', '#3a90b8'] };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }, bloco = (t, d) => { const a = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + d.length + 4); o.writeUInt32BE(d.length, 0); a.copy(o, 4); o.writeUInt32BE(crc(a), 8 + d.length); return o; };
fs.mkdirSync(D, { recursive: true }); let soma = 0;
for (const [id, , g] of R.lista) {
  const p = R.pinta(id), [a, b] = (FUNDO[g] || FUNDO.Gato).map(hex), W = N * K, pal = [], de = new Map(), px = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let c = p.d[y * p.w + x]; if (!c) { const v = Math.max(0, 1 - Math.hypot(x - 19.5, y - 18) / 26) * 4, k = Math.floor(v + B4[(y % 4) * 4 + x % 4] / 16) / 4; c = '#' + a.map((q, i) => Math.round(q + (b[i] - q) * k).toString(16).padStart(2, '0')).join(''); } if (!de.has(c)) { de.set(c, pal.length); pal.push(c); } px[y * N + x] = de.get(c); }
  const L = Buffer.alloc((W + 1) * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) L[y * (W + 1) + 1 + x] = px[Math.floor(y / K) * N + Math.floor(x / K)];
  const H = Buffer.alloc(13); H.writeUInt32BE(W, 0); H.writeUInt32BE(W, 4); H[8] = 8; H[9] = 3; const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', H), bloco('PLTE', Buffer.from(pal.flatMap(hex))), bloco('IDAT', zlib.deflateSync(L, { level: 9 })), bloco('IEND', Buffer.alloc(0))]); if (pal.length > 256) throw new Error(id + ': cores demais'); fs.writeFileSync(path.join(D, id + '.png'), out); soma += out.length;
}
console.log(R.lista.length + ' retratos, ' + Math.round(soma / 1024) + ' KB');
