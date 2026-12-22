/* ---------------------------------------------------------------
   10f1b. OS BIOMAS NOVOS (lote 423): as paletas do manguezal, da floresta de cogumelos, do deserto de sal e da geleira
   (no desenho antigo; no pixel, o chão de cada um sai do Pixelizar).
   --------------------------------------------------------------- */
(() => {
  const P = Paisagem.PAL, F = Paisagem.FIOS;
  P.manguezal = Object.assign({}, P.pantano, { base: '#4a4a36', manchas: ['#42422f', '#54543c', '#3a3a2a', '#5e5c42', '#3e3e2c'] });
  P.cogumelos = Object.assign({}, P.floresta || P.campo, { base: '#4a4058', manchas: ['#42384e', '#544a62', '#3a3046', '#5e546c', '#463c52'], copa: ['#6a3a7a', '#8a4a9a', '#a86ab8'] });
  P.sal = Object.assign({}, P.areia || P.campo, { base: '#e8e2dc', manchas: ['#e0d8d0', '#f0ece6', '#d8d0c6', '#f6f2ee', '#d0c8be'], fios: ['#ffffff', '#c8beb4'] });
  P.geleira = Object.assign({}, P.neve || P.campo, { base: '#c8dcea', manchas: ['#bcd2e2', '#d6e6f0', '#b0c8da', '#e2eef6', '#a8c0d4'] });
  Object.assign(F, { manguezal: 'capim', cogumelos: 'capim', sal: 'racha', geleira: 'neve' });
})();
