/* ---------------------------------------------------------------
   00. OS PEDAÇOS DAS CENAS (lote 532) — a página do site vem em arquivos separados (build.sh):
     · a base: o que toda pessoa precisa para ver e jogar uma cena;
     · o gerador (cenas/js/gerador.js): as cidades, as ruínas, as masmorras, as arenas e as regiões. Só desce quando
       alguém vai gerar um lugar; no aparelho de quem mestra, desce sozinho depois que a cena já abriu.
   Os arquivos dividem o mesmo escopo (são scripts comuns): um módulo do gerador é o mesmo nome de sempre, só que
   antes de descer ele ainda não existe. Por isso, fora do gerador:
     · numa ação de quem clica:       Pacotes.ger(() => Gerador.abrir())
     · num desenho ou numa conta:     Pacotes.tem() ? Arena.secao(…) : null
   build.sh confere (src/cenas/pedacos.js) que ninguém de fora chama o gerador sem passar por aqui.
   No fragmento de uma página só (test/page.html), o gerador já está junto e tem() é sempre verdade.
   --------------------------------------------------------------- */
const Pacotes = (() => {
  // os lugares de furtividade (o Furtividade.IDS mora no gerador; quem só confere um nome não precisa dele)
  const FURTIVOS = ['mansao', 'casarao', 'fortaleza', 'guilda', 'acampamento', 'ruas', 'torre'];
  const tem = () => typeof Gerador !== 'undefined' && typeof LugaresPx !== 'undefined';
  let vindo = null;
  function baixar() {
    if (tem()) return Promise.resolve();
    if (!vindo) vindo = new Promise((ok, no) => {
      const src = document.documentElement.dataset.gerador;
      if (!src) { no(new Error('sem o endereço do gerador')); return; }
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => (tem() ? ok() : no(new Error('o gerador veio pela metade')));
      s.onerror = () => { s.remove(); no(new Error('o gerador não desceu')); };
      document.head.append(s);
    }).then(() => { try { UI.refresh(); } catch (e) { /* a tela ainda não abriu */ } }, e => { vindo = null; throw e; });
    return vindo;
  }
  // com o gerador pronto, faz já (sem esperar um instante); sem ele, avisa, baixa e faz
  function ger(fn) {
    if (tem()) return fn ? fn() : Promise.resolve();
    let av = fn ? setTimeout(() => { av = null; UI.toast('Abrindo o gerador…', { key: 'pacote' }); }, 250) : null;
    return baixar().then(() => { clearTimeout(av); return fn ? fn() : undefined; }, e => {
      clearTimeout(av); console.error(e);
      if (fn) UI.toast('O gerador não carregou. Confira a internet e clique de novo.', { key: 'pacote' });
      else throw e;
    });
  }
  // depois que a cena abriu: quem mestra já fica com ele na mão
  function adiantar() {
    if (tem()) return;
    const vai = () => baixar().catch(() => { /* baixa quando for preciso */ });
    if (window.requestIdleCallback) window.requestIdleCallback(vai, { timeout: 6000 }); else setTimeout(vai, 2500);
  }
  return { tem, ger, adiantar, FURTIVOS };
})();
