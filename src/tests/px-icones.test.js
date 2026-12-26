// (lote 486) Nenhum emoji sem desenho em pixel. Se este teste falhar, desenhe o que falta em tc/px-icones.js.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'); global.window = global; require(path.join(R, 'tc/px-icones.js')); const P = global.PxIcones; let f = 0;
const EMO = /(?:[\u{1F000}-\u{1F1E5}\u{1F200}-\u{1FAFF}\u23E9-\u23F3\u231A\u231B\u26A1\u26AA\u26AB\u2694\u26A0\u2696\u26D3\u26D4\u2B1B\u2B1C\u2B50\u270A\u270B\u2728\u2753-\u2757\u2795-\u2797\u2604\u262F\u2668\u265F]|[\u2190-\u2BFF]\uFE0F)/gu;
const js = fs.readdirSync(path.join(R, 'src/cenas/src/js')).map(x => 'src/cenas/src/js/' + x).concat(fs.readdirSync(path.join(R, 'tc')).filter(x => x.endsWith('.js') && x !== 'supabase.js').map(x => 'tc/' + x), ['index.html', 'fichas/index.html', 'escudo/index.html']);
for (const a of js) for (const m of new Set(fs.readFileSync(path.join(R, a), 'utf8').match(EMO) || [])) if (!P.tem(m)) { f++; console.log('sem desenho:', m, a); }
for (const k in P.D) { const g = P.grade(P.D[k]), n = g.filter(Boolean).length; if (n < 40 || g.some(c => c && !P.COR[c])) { f++; console.log('desenho ruim:', k, n); } }
console.log(f ? f + ' falharam' : `px-icones: ${Object.keys(P.D).length} ok`); process.exit(f ? 1 : 0);
