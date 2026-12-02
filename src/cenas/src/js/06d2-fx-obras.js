/* ---------------------------------------------------------------
   6d2. AS CONSTRUÇÕES (lote 240)
   O que uma habilidade levanta no mapa, no grupo Construções da aba Efeitos (e na lista de zonas do editor de
   habilidades): as Estacas, o Domo de Proteção, a Barricada, a Muralha de Fogo, a Gaiola, as Muralhas de Ossos e de
   Sombras, a Torre de Vigia, as Pontes de Gelo e de Pedra e o Espelho Mágico. A Muralha de pedra (Muralha de Natu) e o
   Pilar de Pedra são do lote 20 (grupo Classes) e também entram aqui (g2).
   Como as outras zonas: o desenho, a regra escrita e o aviso do começo da vez (lembra) — quem aplica o dano é o mestre.
   As que têm vida (pv) caem quando ela zera. barra: ninguém atravessa; bloqueia: ninguém vê através.
   --------------------------------------------------------------- */
(() => {
  const { hsh, blob } = FX;
  const cnt = (g, per, min, max, pow) => clamp(Math.round(g.area * per * pow), min, max);
  const lw = (g, k) => Math.max(0.7, g.cell * k);
  // uma fileira de coisas ao longo da linha (u de 0 a 1), em cada cédula
  const porLinha = (g, fn) => { const n = Math.max(2, Math.round(g.R / g.cell * 2)); for (let k = 0; k <= n; k++) { const [x, y] = g.sample(k / n, 0.5); fn(x, y, k, n); } };
  const obras = {
    estacas: {
      n: 'Estacas', r: 'Construção', tint: '#2a2016', base: 0.26, edge: '#c8a878', g: 'obras', sug: 'sangue', lembra: true, rr: 1.5, dur: 3,
      regra: 'estacas pontudas no chão: terreno difícil (anda a metade); quem entra ou começa o turno aqui sofre dano (uma vez por turno); não barram a visão; duram 3 rodadas',
      draw(c, g, t, pow) {
        const n = cnt(g, 5, 5, 70, pow);
        for (let i = 0; i < n; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), s = g.cell * (0.16 + hsh(i, 3, g.seed) * 0.1), inc = (hsh(i, 4, g.seed) - 0.5) * 0.5;
          c.globalAlpha = 0.95 * pow; c.fillStyle = '#7a5a3a'; c.beginPath(); c.moveTo(x - s * 0.35, y + s * 0.4); c.lineTo(x + inc * s, y - s * 1.1); c.lineTo(x + s * 0.35, y + s * 0.4); c.closePath(); c.fill();
          c.strokeStyle = '#2a1a0e'; c.lineWidth = lw(g, 0.02); c.stroke();
          c.fillStyle = '#e8d8b8'; c.beginPath(); c.moveTo(x + inc * s * 0.8 - s * 0.1, y - s * 0.7); c.lineTo(x + inc * s, y - s * 1.1); c.lineTo(x + inc * s * 0.8 + s * 0.1, y - s * 0.7); c.closePath(); c.fill();
        }
      },
    },
    domo: {
      n: 'Domo de Proteção', r: 'Construção', tint: '#2a4a7a', base: 0.18, edge: '#bfe3ff', glow: true, g: 'obras', barra: true, pv: 40, rr: 2, dur: 3, fimPv: 'O domo se quebrou',
      regra: 'cúpula de luz em volta de quem usa: ninguém entra nem sai; os ataques de fora param na cúpula (o dano vai para a vida dela); quem está dentro fica protegido; 40 de vida; dura 3 rodadas',
      draw(c, g, t, pow) {
        const r = g.inR * 0.97;
        c.save(); c.translate(g.cx, g.cy);
        c.globalAlpha = (0.5 + 0.2 * Math.sin(t * 1.6)) * pow; c.strokeStyle = '#bfe3ff'; c.lineWidth = lw(g, 0.06); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
        // a malha de hexágonos que brilha devagar
        c.lineWidth = lw(g, 0.015); c.strokeStyle = '#8fd0ff';
        const hx = g.cell * 0.45;
        for (let y = -r; y <= r; y += hx * 0.87) for (let x = -r + ((Math.round(y / (hx * 0.87)) & 1) ? hx / 2 : 0); x <= r; x += hx) {
          if (x * x + y * y > r * r * 0.92) continue;
          c.globalAlpha = (0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2 + x * 0.05 + y * 0.07))) * pow;
          c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * hx * 0.5, y + Math.sin(a) * hx * 0.5); } c.closePath(); c.stroke();
        }
        c.globalCompositeOperation = 'lighter'; blob(c, -r * 0.35, -r * 0.4, r * 0.35, '#dff3ff', 0.25 * pow);
        c.restore();
      },
    },
    barricada: {
      n: 'Barricada de Madeira', r: 'Construção', tint: '#3a2a18', base: 0.55, edge: '#b08a5a', g: 'obras', barra: true, pv: 24, k: 'line', rr: 3, w: 1, dur: 0, fimPv: 'A barricada foi derrubada',
      regra: 'barricada baixa: ninguém atravessa, mas dá para ver e atirar por cima; quem está atrás dela tem meia cobertura (+1 tier de Defesa contra ataques à distância); 8 de vida por cédula (24 na linha de 3); fica até cair',
      draw(c, g, t, pow) {
        porLinha(g, (x, y, k) => {
          const s = g.cell * 0.42;
          c.globalAlpha = 0.95 * pow; c.fillStyle = k % 2 ? '#8a6a42' : '#9a7a4e'; c.save(); c.translate(x, y); c.rotate(Math.atan2(g.sn, g.cs));
          c.fillRect(-s, -s * 0.28, s * 2, s * 0.56); c.strokeStyle = '#2a1a0e'; c.lineWidth = lw(g, 0.025); c.strokeRect(-s, -s * 0.28, s * 2, s * 0.56);
          c.beginPath(); c.moveTo(-s * 0.7, -s * 0.5); c.lineTo(s * 0.7, s * 0.5); c.moveTo(-s * 0.7, s * 0.5); c.lineTo(s * 0.7, -s * 0.5); c.stroke(); c.restore();
        });
      },
    },
    muralhaFogo: {
      n: 'Muralha de Fogo', r: 'Construção', tint: '#3a1208', base: 0.3, edge: '#ff8a3a', glow: true, g: 'obras', sug: 'fogo', lembra: true, k: 'line', rr: 4, w: 1, dur: 2,
      regra: 'parede de chamas: dá para atravessar, mas quem passa por ela ou começa o turno nela sofre dano de fogo e fica Queimando por 1 rodada; dura 2 rodadas; apaga com água grande',
      draw(c, g, t, pow) {
        c.globalCompositeOperation = 'lighter';
        const n = cnt(g, 10, 8, 90, pow);
        for (let i = 0; i < n; i++) {
          const ph = t * (0.7 + hsh(i, 3, g.seed) * 0.6) + hsh(i, 4, g.seed), life = ph % 1, cyc = Math.floor(ph);
          const [x, y] = g.sample(hsh(i + cyc * 13, 1, g.seed), 0.3 + hsh(i + cyc * 13, 2, g.seed) * 0.4);
          blob(c, x, y - life * g.cell * 0.6, g.cell * (0.25 + hsh(i, 5, g.seed) * 0.2) * (1 - life * 0.4), life < 0.35 ? '#fff0a0' : life < 0.7 ? '#ff9a2a' : '#c0300a', Math.sin(life * Math.PI) * 0.6 * pow);
        }
        c.globalCompositeOperation = 'source-over';
      },
    },
    gaiola: {
      n: 'Gaiola', r: 'Construção', tint: '#20242c', base: 0.2, edge: '#c9ced8', g: 'obras', sug: 'preso', barra: true, pv: 20, k: 'quad', rr: 0.5, dur: 3, fimPv: 'A gaiola se partiu',
      regra: 'grades em volta de um alvo: ele não sai e ninguém entra até a gaiola cair (20 de vida) ou o tempo passar (3 rodadas); dá para ver e atacar entre as barras',
      draw(c, g, t, pow) {
        const s = g.inR * 0.95, n = 6;
        c.globalAlpha = 0.95 * pow; c.strokeStyle = '#c9ced8'; c.lineWidth = lw(g, 0.05);
        c.strokeRect(g.cx - s, g.cy - s, s * 2, s * 2);
        c.lineWidth = lw(g, 0.035); c.beginPath();
        for (let k = 1; k < n; k++) { const x = g.cx - s + (2 * s * k) / n; c.moveTo(x, g.cy - s); c.lineTo(x, g.cy + s); }
        c.stroke(); c.strokeStyle = '#4a505c'; c.lineWidth = lw(g, 0.015); c.strokeRect(g.cx - s * 0.98, g.cy - s * 0.98, s * 1.96, s * 1.96);
      },
    },
    muralhaOssos: {
      n: 'Muralha de Ossos', r: 'Construção', tint: '#2a2620', base: 0.72, edge: '#e8dcc0', g: 'obras', bloqueia: true, barra: true, pv: 30, k: 'line', rr: 3, w: 1, dur: 3, fimPv: 'A muralha de ossos desabou',
      regra: 'parede de ossos e crânios: ninguém vê nem passa; 10 de vida por cédula (30 na linha de 3); dura 3 rodadas; cai mais rápido com dano de luz (dobro)',
      draw(c, g, t, pow) {
        const m = cnt(g, 14, 10, 120, pow);
        for (let i = 0; i < m; i++) {
          const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)), s = g.cell * (0.07 + hsh(i, 3, g.seed) * 0.06), a = hsh(i, 4, g.seed) * TAU;
          c.globalAlpha = 0.9 * pow; c.strokeStyle = '#efe3c4'; c.lineWidth = s * 0.8; c.lineCap = 'round';
          if (i % 5 === 0) { c.fillStyle = '#efe3c4'; c.beginPath(); c.arc(x, y, s * 1.4, 0, TAU); c.fill(); c.fillStyle = '#1a1612'; c.beginPath(); c.arc(x - s * 0.5, y - s * 0.1, s * 0.35, 0, TAU); c.arc(x + s * 0.5, y - s * 0.1, s * 0.35, 0, TAU); c.fill(); }
          else { c.beginPath(); c.moveTo(x - Math.cos(a) * s * 2, y - Math.sin(a) * s * 2); c.lineTo(x + Math.cos(a) * s * 2, y + Math.sin(a) * s * 2); c.stroke(); }
        }
      },
    },
    muralhaSombras: {
      n: 'Muralha de Sombras', r: 'Construção', tint: '#0c0a14', base: 0.8, edge: '#7a5ab8', g: 'obras', bloqueia: true, barra: true, pv: 24, k: 'line', rr: 3, w: 1, dur: 2, fimPv: 'A muralha de sombras se desfez',
      regra: 'parede de sombra sólida: ninguém vê nem passa; 8 de vida por cédula (24 na linha de 3); dura 2 rodadas; a luz forte (Luz sagrada) a desfaz na hora',
      draw(c, g, t, pow) {
        const n = cnt(g, 8, 6, 60, pow);
        for (let i = 0; i < n; i++) { const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)); blob(c, x + Math.sin(t * 0.6 + i) * g.cell * 0.15, y + Math.cos(t * 0.5 + i) * g.cell * 0.12, g.cell * (0.4 + hsh(i, 3, g.seed) * 0.3), i % 3 ? '#140c24' : '#3a2266', 0.5 * pow); }
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { const [x, y] = g.sample((t * 0.07 + i / 4) % 1, 0.5); blob(c, x, y, g.cell * 0.12, '#b48cf0', 0.3 * pow); }
        c.globalCompositeOperation = 'source-over';
      },
    },
    torreVigia: {
      n: 'Torre de Vigia', r: 'Construção', tint: '#3a2e22', base: 0.7, edge: '#c8a878', g: 'obras', pv: 20, k: 'quad', rr: 0.5, dur: 0, fimPv: 'A torre caiu', lembra: true,
      regra: 'torre de uma cédula: subir custa 2 de movimento; lá em cima, vê o dobro de longe e tem cobertura (+1 tier de Defesa contra ataques à distância); 20 de vida; se cair com alguém em cima, ele cai e sofre dano leve',
      draw(c, g, t, pow) {
        const s = g.inR * 0.85;
        c.globalAlpha = 0.95 * pow; c.fillStyle = '#7a6044'; c.fillRect(g.cx - s, g.cy - s, s * 2, s * 2);
        c.strokeStyle = '#2a1a0e'; c.lineWidth = lw(g, 0.04); c.strokeRect(g.cx - s, g.cy - s, s * 2, s * 2);
        c.beginPath(); c.moveTo(g.cx - s, g.cy - s); c.lineTo(g.cx + s, g.cy + s); c.moveTo(g.cx + s, g.cy - s); c.lineTo(g.cx - s, g.cy + s); c.stroke();
        c.fillStyle = '#9a7a52'; c.fillRect(g.cx - s * 0.55, g.cy - s * 0.55, s * 1.1, s * 1.1); c.strokeRect(g.cx - s * 0.55, g.cy - s * 0.55, s * 1.1, s * 1.1);
        c.fillStyle = '#c0503a'; c.beginPath(); c.moveTo(g.cx, g.cy - s * 0.5); c.lineTo(g.cx + s * 0.45, g.cy - s * 0.35 + Math.sin(t * 3) * s * 0.05); c.lineTo(g.cx, g.cy - s * 0.2); c.closePath(); c.fill();
      },
    },
    ponteGelo: {
      n: 'Ponte de Gelo', r: 'Construção', tint: '#9fd8ff', base: 0.45, edge: '#effaff', glow: true, g: 'obras', k: 'line', rr: 4, w: 1, dur: 3,
      regra: 'ponte por cima de água, buraco ou lava: anda-se nela como no chão; é escorregadia (quem corre testa AGI ou cai); dura 3 rodadas; derrete com fogo grande',
      draw(c, g, t, pow) {
        porLinha(g, (x, y) => { c.globalAlpha = 0.5 * pow; blob(c, x, y, g.cell * 0.4, '#dff3ff', 0.4 * pow); });
        c.strokeStyle = '#ffffff'; c.lineWidth = lw(g, 0.02); c.globalAlpha = 0.6 * pow;
        const n = cnt(g, 3, 3, 30, pow);
        for (let i = 0; i < n; i++) { const [x, y] = g.sample(hsh(i, 1, g.seed), hsh(i, 2, g.seed)); c.beginPath(); c.moveTo(x - g.cell * 0.15, y); c.lineTo(x + g.cell * 0.1, y - g.cell * 0.1); c.stroke(); }
      },
    },
    pontePedra: {
      n: 'Ponte de Pedra', r: 'Construção', tint: '#5a5046', base: 0.75, edge: '#b8a898', g: 'obras', k: 'line', rr: 4, w: 1, dur: 0,
      regra: 'ponte de pedra por cima de água, buraco ou lava: anda-se nela como no chão; fica até o fim do combate',
      draw(c, g, t, pow) {
        porLinha(g, (x, y, k) => {
          const s = g.cell * 0.45; c.save(); c.translate(x, y); c.rotate(Math.atan2(g.sn, g.cs));
          c.globalAlpha = 0.95 * pow; c.fillStyle = k % 2 ? '#8a7e70' : '#9a8e80'; c.fillRect(-s * 0.55, -s, s * 1.1, s * 2);
          c.strokeStyle = '#2a241e'; c.lineWidth = lw(g, 0.025); c.strokeRect(-s * 0.55, -s, s * 1.1, s * 2); c.restore();
        });
      },
    },
    espelho: {
      n: 'Espelho Mágico', r: 'Construção', tint: '#a8c8e8', base: 0.5, edge: '#ffffff', glow: true, g: 'obras', barra: true, pv: 15, k: 'line', rr: 1, w: 0.5, dur: 2, fimPv: 'O espelho se partiu', lembra: true,
      regra: 'painel mágico: um ataque à distância ou feitiço que bate nele volta para quem lançou (uma vez por rodada); ninguém atravessa; 15 de vida; dura 2 rodadas',
      draw(c, g, t, pow) {
        const [x0, y0] = g.sample(0, 0.5), [x1, y1] = g.sample(1, 0.5);
        c.globalAlpha = 0.9 * pow; c.strokeStyle = '#dff3ff'; c.lineWidth = lw(g, 0.18); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = '#6a8ab0'; c.lineWidth = lw(g, 0.04); c.stroke();
        const u = (t * 0.4) % 1, [bx, by] = g.sample(u, 0.5);
        c.globalCompositeOperation = 'lighter'; blob(c, bx, by, g.cell * 0.25, '#ffffff', 0.5 * pow); c.globalCompositeOperation = 'source-over';
      },
    },
  };
  for (const [id, d] of Object.entries(obras)) { FX.P[id] = d; FX.ORDER.push(id); }
  FX.TAGS.push({ id: 'obras', n: 'Construções' });
  // a Muralha de pedra e o Pilar de Pedra (lote 20) também aparecem nas Construções
  for (const id of ['muralhaNatu', 'pilarPedra', 'cristais']) if (FX.P[id]) FX.P[id].g2 = FX.P[id].g2 || 'obras';
})();
