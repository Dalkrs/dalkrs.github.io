/* Tiny Cats · núcleo do site: conta, mesas e mesa ao vivo.
   Usado pela casca (index.html). Depende de supabase.js, config.js e dice.js, carregados antes.

   TC.conta   — quem está usando (e-mail e senha no Supabase)
   TC.mesas   — mesas de que a pessoa participa; criar, entrar com código, abrir uma
   TC.aoVivo  — o registro da mesa aberta: rolagens e conversa, na hora

   O tempo real do Supabase (WebSocket) entrega as novidades na hora; como algumas redes bloqueiam WebSocket,
   há também uma leitura periódica que garante que nada se perde (ela só fica mais lenta: alguns segundos). */
(() => {
  'use strict';
  const TC = (window.TC = window.TC || {});
  const CFG = window.TC_CONFIG || {};

  function emissor(obj) {
    const fs = {};
    obj.on = (ev, fn) => { (fs[ev] = fs[ev] || []).push(fn); return () => { fs[ev] = (fs[ev] || []).filter(f => f !== fn); }; };
    obj.emit = (ev, ...a) => { for (const f of (fs[ev] || []).slice()) { try { f(...a); } catch (e) { console.error(e); } } };
    return obj;
  }
  const guarda = {
    ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    gravar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } },
  };
  const novoId = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------------- cliente ---------------- */
  let sb = null;
  const temNuvem = () => !!(window.supabase && CFG.url && CFG.chave);
  function cliente() {
    if (!sb) { sb = window.supabase.createClient(CFG.url, CFG.chave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); vigiarEscrita(sb); }
    return sb;
  }
  /* (lote 27) A auditoria "só olhando": o administrador do site entrou numa mesa para ver, sem mexer. Nada que grave passa
     — nem as tabelas, nem as funções do banco, nem os arquivos: a resposta é um erro que diz isso (o banco deixaria,
     porque a sessão de auditoria vale para os dois modos; quem segura é o site). */
  const soOlhando = () => !!(mesas && mesas.atual && mesas.atual.auditoria === 'ver');
  const MSG_OLHANDO = 'Você está só olhando esta mesa (auditoria): nada é salvo.';
  function negado() {
    const erro = { message: MSG_OLHANDO, code: 'auditoria' };
    const p = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? (ok, nao) => Promise.resolve({ data: null, error: erro, count: 0 }).then(ok, nao) : () => p) });
    return p;
  }
  function vigiarEscrita(c) {
    const from0 = c.from.bind(c), rpc0 = c.rpc.bind(c), st0 = c.storage.from.bind(c.storage);
    c.from = t => {
      const q = from0(t);
      if (!soOlhando()) return q;
      for (const k of ['insert', 'update', 'upsert', 'delete']) q[k] = () => negado();
      return q;
    };
    const SO_LEEM = ['marcar_presenca', 'pulso', 'conferir_vivos'];      // (lote 424: as que só leem passam)
    c.rpc = (fn, args, o) => (soOlhando() && !SO_LEEM.includes(fn) ? negado() : rpc0(fn, args, o));
    c.storage.from = b => { const x = st0(b); if (soOlhando()) { x.upload = () => negado(); x.remove = () => negado(); } return x; };
  }

  /* Erros em português. O que o banco escreve (código errado, mesa cheia…) já chega em português e passa inteiro. */
  function erroPt(e, padrao) {
    const m = String((e && (e.message || e.error_description || e.erro)) || e || '');
    if (/^(Entre na sua conta|Dê um nome|Você |Código |Esta mesa|Esta campanha|Só o mestre|Só a primeira |Só dá para |Já existe|Digite |A senha |Diga |O cadastro |Não foi possível|Essa pessoa |O mestre da mesa )/.test(m)) return m;
    if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/Email not confirmed/i.test(m)) return 'Esta conta ainda não foi confirmada.';
    if (/Failed to fetch|NetworkError|Load failed|ERR_|network/i.test(m)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
    if (/rate limit|too many/i.test(m)) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
    if (/row-level security|permission denied/i.test(m)) return 'Você não tem permissão para fazer isso nesta mesa.';
    if (/duplicate key/i.test(m)) return 'Isso já estava registrado.';
    // (lote 67) o banco recusou o que veio (grande demais, fora das regras): tentar de novo não adianta
    if (/check constraint|octet_length|too large|grande demais|value too long/i.test(m)) return 'O banco não aceitou esta mudança: ficou grande demais. Ela não foi salva na mesa.';
    return padrao || 'Não deu certo agora. Tente de novo.';
  }
  const falha = (e, padrao) => { const x = new Error(erroPt(e, padrao)); x.original = e; return x; };
  /* (lote 67) O que o banco recusou de vez — não foi a rede: as regras de acesso, o tamanho (as checagens da tabela), um
     valor fora do formato, uma guarda das funções (P0001). Tentar de novo para sempre deixava a linha "a subir" (e o
     que os outros faziam nela escondido) até alguém recarregar a página, quando a mudança sumia sem aviso. */
  function recusaDeVez(e) {
    const m = String((e && (e.message || e.details)) || ''), cod = String((e && e.code) || '');
    if (/row-level security|permission denied|Só o mestre/i.test(m)) return true;
    if (/^(22|23|42|P0)/.test(cod) && cod !== '23505') return true;
    return /check constraint|too large|grande demais|value too long|inválid/i.test(m);
  }

  /* ---------------- conta ---------------- */
  const conta = emissor({ usuario: null, pronta: null, disponivel: temNuvem });
  let passe = null, passeAte = 0;   // o passe da sessão de agora e até quando vale (o envio de saída não pode esperar por ele)
  const deSessao = s => {
    const u = s && s.user;
    passe = u && s.access_token ? s.access_token : null;
    passeAte = passe ? Number(s.expires_at) || 0 : 0;
    // (lote 27) trocar: o administrador trocou a senha (ou a pessoa veio pelo e-mail de "Esqueci minha senha"): o site pede uma nova
    return u ? { id: u.id, email: u.email || '', nome: (u.user_metadata && u.user_metadata.nome) || (u.email || '').split('@')[0], trocar: !!(u.user_metadata && u.user_metadata.trocar_senha) || recuperando } : null;
  };
  /* (lote 27) O link do e-mail de "Esqueci minha senha" volta ao site com a sessão no endereço (#access_token=…&type=recovery).
     O site entra com ela, limpa o endereço e pede a senha nova (conta.usuario.trocar). Um link vencido chega como #error=…. */
  let recuperando = false;
  conta.erroDoLink = '';
  function lerLinkDeSenha() {
    const h = String(location.hash || '');
    if (!/(^|[#&])(access_token|error_description)=/.test(h)) return null;
    const q = new URLSearchParams(h.replace(/^#\/?/, ''));
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sem histórico: fica no endereço */ }
    if (q.get('error_description') || q.get('error')) { conta.erroDoLink = 'Esse link de troca de senha venceu ou já foi usado. Peça outro em “Esqueci minha senha”.'; return null; }
    if (q.get('type') !== 'recovery' || !q.get('access_token') || !q.get('refresh_token')) return null;
    return { access_token: q.get('access_token'), refresh_token: q.get('refresh_token') };
  }
  conta.pronta = (async () => {
    if (!temNuvem()) return null;
    const link = lerLinkDeSenha();
    if (link) { try { const r = await cliente().auth.setSession(link); if (!r.error) recuperando = true; } catch (e) { /* o link não serviu: segue sem ele */ } }
    try {
      const { data } = await cliente().auth.getSession();
      conta.usuario = deSessao(data && data.session);
    } catch (e) { conta.usuario = null; }
    cliente().auth.onAuthStateChange((ev, s) => {
      // nada de chamar o Supabase aqui dentro (trava): só anota e avisa depois
      const u = deSessao(s), antes = conta.usuario ? conta.usuario.id : null;
      conta.usuario = u;
      if ((u ? u.id : null) !== antes) setTimeout(() => conta.emit('muda', u), 0);
    });
    return conta.usuario;
  })();
  conta.entrar = async (email, senha) => {
    const { data, error } = await cliente().auth.signInWithPassword({ email: String(email).trim(), password: senha });
    if (error) throw falha(error, 'Não deu para entrar agora. Tente de novo.');
    conta.usuario = deSessao(data && data.session);
    return conta.usuario;
  };
  conta.criar = async (email, senha, nome) => {
    let r, corpo = null;
    try {
      r = await fetch(CFG.url + '/functions/v1/criar-conta', { method: 'POST', headers: { 'content-type': 'application/json', apikey: CFG.chave }, body: JSON.stringify({ email, senha, nome }) });
      corpo = await r.json().catch(() => null);
    } catch (e) { throw falha(e); }
    if (!r.ok) throw falha(corpo && corpo.erro, 'Não foi possível criar a conta agora. Tente de novo.');
    return conta.entrar(email, senha);
  };
  // (lote 27) a senha nova (depois de um reset do administrador ou do e-mail de recuperação): tira a marca de "trocar"
  conta.trocarSenha = async nova => {
    if (String(nova || '').length < 8) throw new Error('A senha precisa ter de 8 a 72 caracteres.');
    const { data, error } = await cliente().auth.updateUser({ password: nova, data: { trocar_senha: false } });
    if (error) throw falha(/same|different/i.test(error.message || '') ? 'A senha nova precisa ser diferente da provisória.' : error, 'Não deu para trocar a senha agora. Tente de novo.');
    recuperando = false;
    if (conta.usuario) conta.usuario.trocar = false;
    return data;
  };
  // (lote 27) "Esqueci minha senha": o e-mail com o link de troca (volta para esta página)
  conta.esqueci = async email => {
    const e = String(email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw new Error('Digite um e-mail válido.');
    const { error } = await cliente().auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname });
    if (error) throw falha(error, 'Não deu para mandar o e-mail agora. Tente de novo.');
  };
  /* (lote 27) A administração do site: conta.ehAdmin() lê a própria linha em public.admins (a regra do banco só deixa ler
     a própria); conta.admin(acao, args) chama a função "admin", que confere de novo e age com a chave de serviço. */
  let adminCache = { id: null, sim: false };
  conta.ehAdmin = async () => {
    const u = conta.usuario; if (!u || !temNuvem()) return false;
    if (adminCache.id === u.id) return adminCache.sim;
    const { data, error } = await cliente().from('admins').select('usuario_id').eq('usuario_id', u.id).maybeSingle();
    adminCache = { id: u.id, sim: !error && !!data };
    return adminCache.sim;
  };
  conta.admin = async (acao, args) => {
    const { data, error } = await cliente().functions.invoke('admin', { body: Object.assign({ acao }, args || {}) });
    if (error) {
      let m = null;
      try { const c = error.context; if (c && typeof c.json === 'function') { const j = await c.json(); m = j && j.erro; } } catch (e) { /* sem corpo */ }
      const x = new Error(m || erroPt(error, 'Não deu certo agora. Tente de novo.')); x.original = error; throw x;
    }
    return data;
  };
  // (lote 504) o que outra pessoa mudou nas fichas desta conta (o banco só deixa ler as próprias) e quem gravou cada uma por último
  conta.mudancasDaFicha = async () => {
    const u = conta.usuario; if (!u) return { mud: [], fichas: [] };
    const [a, b, c] = await Promise.all([cliente().from('ficha_mudancas').select('id, mesa_id, pc_id, pc_nome, por_nome, desde, ate, mud').order('ate', { ascending: false }).limit(200),
      cliente().from('personagens').select('id, mesa_id, nome, atualizado_em, atualizado_por').eq('dono_id', u.id).eq('apagado', false).order('atualizado_em', { ascending: false }), cliente().from('mesa_membros').select('mesa_id, usuario_id, nome')]);
    if (a.error) throw falha(a.error); if (b.error) throw falha(b.error);
    const nome = (m, id) => (id === u.id ? 'você' : ((c.data || []).find(x => x.mesa_id === m && x.usuario_id === id) || {}).nome || 'alguém');
    return { mud: a.data || [], fichas: (b.data || []).map(p => ({ id: p.id, nome: p.nome, em: p.atualizado_em, por: nome(p.mesa_id, p.atualizado_por) })) };
  };
  // (lote 86) opt.local: sai só deste navegador (a saída por inatividade); sem ele, a conta sai de todos os aparelhos
  conta.sair = async opt => {
    mesas.fechar();
    const limpar = copia.apagarTudo();                       // (lote 91: a cópia local da mesa sai junto com a conta)
    try { await cliente().auth.signOut(opt && opt.local ? { scope: 'local' } : undefined); } catch (e) { /* sem rede: a sessão local some do mesmo jeito */ }
    conta.usuario = null; passe = null; passeAte = 0;
    await limpar;
  };

  /* ---------------- mesas ---------------- */
  const CHAVE_MESA = 'tinycats:mesa';
  /* (lote 451) Cada aba do navegador fica na mesa dela: a mesa da aba está no sessionStorage; a última de todas, no localStorage
     (é a que uma aba nova conhece). Um endereço com ?mesa=<id> abre a aba já naquela mesa. */
  const daAba = { ler() { try { return sessionStorage.getItem(CHAVE_MESA); } catch (e) { return null; } }, gravar(v) { try { if (v == null) sessionStorage.removeItem(CHAVE_MESA); else sessionStorage.setItem(CHAVE_MESA, v); } catch (e) { /* sem armazenamento */ } } };
  const gravarMesa = id => { daAba.gravar(id); guarda.gravar(CHAVE_MESA, id); };
  try { const p = new URLSearchParams(location.search), id = p.get('mesa'); if (id && window.top === window) { if (/^[0-9a-f-]{36}$/i.test(id)) daAba.gravar(id); p.delete('mesa'); const q = p.toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } } catch (e) { /* endereço estranho: segue sem ele */ }
  const mesas = emissor({ atual: null });
  const exigir = () => { if (!conta.usuario) throw new Error('Entre na sua conta primeiro.'); return conta.usuario; };

  const temaDe = m => (m && m.config && m.config.tema === 'terror' ? 'terror' : null);       // (lote 444)
  mesas.lista = async () => {
    const u = exigir();
    const { data, error } = await cliente().from('mesa_membros').select('papel, jogando, nome, mesas(id, nome, criada_em, config)').eq('usuario_id', u.id);
    if (error) throw falha(error);
    copia.soDasMesas(u.id, (data || []).filter(x => x.mesas).map(x => x.mesas.id));      // (lote 91: a mesa que saiu da lista perdeu o acesso)
    return (data || []).filter(x => x.mesas).map(x => { const m = membroDe(x); return { id: x.mesas.id, nome: x.mesas.nome, papel: m.papel, cargo: m.cargo, jogando: m.jogando, criada: x.mesas.criada_em, tema: temaDe(x.mesas) }; })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  };
  // (lote 451) para o lobby: quem está agora em cada mesa, e a época das de terror. Se não der, o lobby abre sem isso
  mesas.agora = async () => {
    const [g, e] = await Promise.all([cliente().rpc('presenca_das_mesas').then(r => r.data || {}, () => ({})), cliente().from('documentos').select('mesa_id,dados').eq('id', 'terror:cfg').eq('apagado', false).then(r => r.data || [], () => [])]);
    return { gente: g, epoca: Object.fromEntries(e.map(x => [x.mesa_id, x.dados && x.dados.epoca])) };
  };
  // (lote 456) grupoDe: uma mesa de que sou o mestre; os participantes dela entram na nova. aoTrazer(quantos, erro)
  mesas.criar = async (nome, meuNome, grupoDe, aoTrazer) => {
    const u = exigir();
    const { data, error } = await cliente().rpc('criar_mesa', { p_nome: nome, p_meu_nome: meuNome || u.nome });
    if (error) throw falha(error, 'Não deu para criar a mesa agora.');
    if (grupoDe) { const r = await cliente().rpc('trazer_grupo', { p_de: grupoDe, p_para: data.id }).then(x => x, e => ({ error: e })); if (aoTrazer) aoTrazer(r.data || 0, r.error || null); }
    return mesas.abrir(data.id);
  };
  mesas.entrarComCodigo = async (codigo, meuNome) => {
    const u = exigir();
    const { data, error } = await cliente().rpc('entrar_na_mesa', { p_codigo: codigo, p_meu_nome: meuNome || u.nome });
    if (error) throw falha(error, 'Não deu para entrar na mesa agora.');
    return mesas.abrir(data.id);
  };
  /* Os participantes, como o site os usa. `cargo` é o que o banco guarda: 'mestre', 'auxiliar' ou 'jogador'. `papel` é
     o que a pessoa está fazendo agora: o auxiliar que está mestrando conta como 'mestre'; o que está jogando como
     jogador, como 'jogador'. É pelo `papel` que os sistemas decidem o que mostrar; pelo `cargo`, quem administra.
     `abas`: as abas que o auxiliar mestra (o mestre mestra todas; o jogador, nenhuma). */
  const ABAS_DE_MESTRE = ['cenas', 'mundo', 'acampamento', 'fichas', 'arvore', 'rolador', 'jornal', 'meditacao', 'cla', 'bestiario', 'itens', 'escudo', 'terror', 'terror_hist'];      // (lote 29: o Bestiário e os Itens; lote 31: o Escudo; lote 445: conduzir e a história, nas mesas de terror)
  /* (lote 202) A presença de cada um, como veio na resposta do último aviso (presenca_marcar). O mesa_membros.visto_em
     só é regravado a cada 10 min (para não virar mensagem de tempo real a cada minuto): vale o mais recente dos dois. */
  const vistos = new Map();
  const maisRecente = (a, b) => (!a ? b || null : !b ? a : Date.parse(a) >= Date.parse(b) ? a : b);
  function membroDe(x) {
    const cargo = x.papel === 'mestre' || x.papel === 'auxiliar' ? x.papel : 'jogador', jogando = cargo === 'auxiliar' && !!x.jogando;
    // semVivo: o mestre fechou a mesa ao vivo para esta pessoa (ela só vê as próprias linhas, até ele liberar)
    // acamp: o mestre deixou esta pessoa mexer no acampamento (quase tudo; o descanso, as regras e os momentos, não)
    return { usuario_id: x.usuario_id, nome: x.nome, cor: x.cor, visto_em: maisRecente(x.visto_em, vistos.get(x.usuario_id)), cargo, jogando, semVivo: cargo !== 'mestre' && !!x.sem_vivo, acamp: cargo !== 'mestre' && !!x.acamp,
      abas: cargo === 'auxiliar' && Array.isArray(x.abas) ? ABAS_DE_MESTRE.filter(a => x.abas.includes(a)) : [],
      papel: cargo === 'mestre' || (cargo === 'auxiliar' && !jogando) ? 'mestre' : 'jogador' };
  }
  async function lerMembros(id) {
    const ler = cols => cliente().from('mesa_membros').select(cols).eq('mesa_id', id).order('entrou_em');
    let { data, error } = await ler('usuario_id, papel, nome, cor, visto_em, jogando, abas, sem_vivo, acamp');
    // (num banco de antes do acampamento dos jogadores ou da mesa ao vivo fechada por pessoa, a coluna não existe: lê sem ela)
    if (error && semEsquemaM(error)) ({ data, error } = await ler('usuario_id, papel, nome, cor, visto_em, jogando, abas, sem_vivo'));
    if (error && semEsquemaM(error)) ({ data, error } = await ler('usuario_id, papel, nome, cor, visto_em, jogando, abas'));
    if (error) throw error;
    return (data || []).map(membroDe);
  }
  const semEsquemaM = e => /does not exist|schema cache|Could not find/i.test(String((e && e.message) || '')) || /^(42P01|42703|PGRST20\d)$/.test(String((e && e.code) || ''));
  /* As campanhas da mesa que esta pessoa vê — quem mestra, todas; o jogador, as de que participa —, na ordem do mestre,
     e quem participa de cada uma ({ usuário: [campanhas] }). Num banco de antes das campanhas, não há nenhuma. */
  const semEsquema = e => /does not exist|schema cache|Could not find/i.test(String((e && e.message) || '')) || /^(42P01|42703|PGRST20\d)$/.test(String((e && e.code) || ''));
  const SEM_CAMPANHAS = { lista: [], de: {}, ligadas: false };
  // (ligadas: o banco desta mesa já tem as campanhas — quem diz é a linha da mesa, que nesse caso traz a conta delas)
  async function lerCampanhas(id, ligadas) {
    if (!ligadas) return SEM_CAMPANHAS;
    const [c, p] = await Promise.all([
      cliente().from('campanhas').select('id, nome, ordem, encerrada').eq('mesa_id', id),
      cliente().from('campanha_membros').select('campanha_id, usuario_id').eq('mesa_id', id),
    ]);
    if (c.error || p.error) { if (semEsquema(c.error || p.error)) return SEM_CAMPANHAS; throw c.error || p.error; }
    const lista = (c.data || []).map(x => ({ id: x.id, nome: x.nome, ordem: Number(x.ordem) || 0, encerrada: !!x.encerrada })).sort((a, b) => (a.ordem - b.ordem) || (a.id < b.id ? -1 : 1));
    const de = {};
    for (const x of p.data || []) (de[x.usuario_id] = de[x.usuario_id] || []).push(x.campanha_id);
    return { lista, de, ligadas: true };
  }
  const comCampanhas = (membros, camps) => { for (const x of membros) x.campanhas = (camps.de[x.usuario_id] || []).filter(id => camps.lista.some(c => c.id === id)).sort(); return membros; };
  /* O que decide o que eu posso ver: o cargo, se estou jogando, as abas e — para quem não está mestrando — as campanhas
     de que participo. Quando isso muda, a mesa é aberta de novo. */
  const meuJeito = m => [m.cargo, m.jogando ? 1 : 0, (m.abas || []).join(','), m.papel === 'mestre' ? '' : (m.campanhas || []).join(',')].join('|');
  /* A campanha em vista neste aparelho: a que a pessoa escolheu por último nesta mesa; sem isso (ou se ela já não
     está na lista), a primeira em que ainda se joga; sem nenhuma aberta, a primeira. Mesa sem campanhas: nenhuma. */
  const CHAVE_VISTA = 'tinycats:campanha:';
  function escolherVista(a) {
    const l = a.campanhas || [], salva = guarda.ler(CHAVE_VISTA + a.id);
    const c = l.find(x => x.id === salva) || l.find(x => !x.encerrada) || l[0];
    return c ? c.id : null;
  }
  /* (lote 27) opt.auditoria ('ver' | 'mestre'): o administrador do site abre uma mesa de que não participa, sem aparecer
     (a função "admin" já abriu a sessão de auditoria no banco). Ele entra como mestre, mas não está na lista de
     participantes, não marca presença e a mesa não fica guardada como a última aberta. */
  const euAuditor = u => ({ usuario_id: u.id, nome: u.nome, cor: null, visto_em: null, cargo: 'mestre', jogando: false, semVivo: false, acamp: false, abas: ABAS_DE_MESTRE.slice(), papel: 'mestre', campanhas: [] });
  mesas.abrir = async (id, opt) => {
    const u = exigir();
    const auditoria = opt && (opt.auditoria === 'ver' || opt.auditoria === 'mestre') ? opt.auditoria : null;
    // (a linha inteira: num banco que já tem as campanhas ela traz `campanhas`, a conta de quantas a mesa tem)
    const { data: m, error } = await cliente().from('mesas').select('*').eq('id', id).maybeSingle();
    if (error) throw falha(error);
    if (!m) { copia.apagarMesa(u.id, id); gravarMesa(null); throw new Error('Esta mesa não existe mais, ou você saiu dela.'); }
    const [membros, camps] = await Promise.all([lerMembros(id), lerCampanhas(id, 'campanhas' in m)]).catch(e => { throw falha(e); });
    comCampanhas(membros, camps);
    const eu = auditoria ? euAuditor(u) : membros.find(x => x.usuario_id === u.id);
    if (!eu) { copia.apagarMesa(u.id, id); throw new Error('Você não participa desta mesa.'); }
    let codigo = null;
    if (eu.cargo === 'mestre') {                             // (o código de convite é de quem administra a mesa)
      const cv = await cliente().from('mesa_convites').select('codigo').eq('mesa_id', id).maybeSingle();
      codigo = cv.data ? cv.data.codigo : null;
    }
    aoVivo.parar(); dadosZerar();
    /* campanhas: as que vejo ([{ id, nome, ordem, encerrada }]) · campanha: a em vista (id) · temCampanhas: a mesa tem
       campanhas, mesmo que eu não participe de nenhuma (aí só vejo o que é do mundo) */
    mesas.atual = { id: m.id, nome: m.nome, tema: temaDe(m), dono: m.dono_id === u.id, papel: eu.papel, cargo: eu.cargo, jogando: eu.jogando, abas: eu.abas.slice(), meuNome: eu.nome, minhaCor: eu.cor, codigo, membros, semVivo: eu.papel !== 'mestre' && eu.semVivo,
      campanhas: camps.lista, campanha: null, temCampanhas: camps.lista.length > 0 || (Number(m.campanhas) || 0) > 0, campanhasLigadas: camps.ligadas, jeito: meuJeito(eu), auditoria };      // (campanhasLigadas: o banco desta mesa já tem as campanhas)
    mesas.atual.campanha = escolherVista(mesas.atual);
    if (!auditoria) gravarMesa(id);
    mesas.emit('muda', mesas.atual);
    aoVivo.iniciar(id);      // o registro carrega em segundo plano: a mesa já está aberta e a janela pode fechar
    return mesas.atual;
  };
  /* (lote 410) Os recados com hora marcada (documentos 'aviso:…'): só para quem está em `para`, a partir de
     dados.mostrar_em, uma vez só (dados.visto marca, valendo para todos os aparelhos). */
  const avisosVistos = new Set();                        // (os que esta aba já mostrou: não voltam enquanto o "visto" não chega do banco)
  mesas.avisos = async () => {
    const a = mesas.atual, u = conta.usuario; if (!a || !u || a.auditoria) return [];
    // (lote 424) lidos do que a mesa já carregou: antes era uma leitura do banco a cada volta para a aba (e cara: 0,5 s)
    const c = dados.col('documentos'); await c.pronta;
    if (mesas.atual !== a) return [];
    const data = c.todas().filter(d => typeof d.id === 'string' && d.id.startsWith('aviso:')), agora = Date.now();
    return data.filter(d => d.dados && !d.dados.visto && !avisosVistos.has(d.id) && Array.isArray(d.para) && d.para.includes(u.id) && Date.parse(d.dados.mostrar_em || 0) <= agora).map(d => Object.assign({ id: d.id }, d.dados));
  };
  mesas.avisoVisto = async (id) => {
    const a = mesas.atual; if (!a) return;
    avisosVistos.add(id);
    const { data } = await cliente().from('documentos').select('dados').eq('mesa_id', a.id).eq('id', id).maybeSingle();
    if (!data) return;
    await cliente().from('documentos').update({ dados: Object.assign({}, data.dados, { visto: new Date().toISOString() }) }).eq('mesa_id', a.id).eq('id', id);
  };
  mesas.fechar = () => {
    aoVivo.parar(); dadosZerar();
    if (mesas.atual) { mesas.atual = null; mesas.emit('muda', null); }
  };
  // (lote 27) sair da auditoria: fecha a sessão no banco e volta para a última mesa da pessoa (se houver)
  mesas.sairDaAuditoria = async () => {
    const a = mesas.atual; if (!a || !a.auditoria) return;
    try { await conta.admin('sair', { id: a.id }); } catch (e) { /* a sessão vence sozinha em 12 horas */ }
    mesas.fechar();
    const ultima = mesas.ultima();
    if (ultima) { try { await mesas.abrir(ultima); } catch (e) { /* fica sem mesa */ } }
  };
  // (lote 91) sair da mesa, perder o acesso ou fechá-la neste navegador: a cópia local dela sai também
  mesas.esquecer = () => { if (mesas.atual && conta.usuario) copia.apagarMesa(conta.usuario.id, mesas.atual.id); gravarMesa(null); mesas.fechar(); };
  mesas.ultima = () => daAba.ler() || guarda.ler(CHAVE_MESA);
  mesas.destaAba = () => daAba.ler();
  /* Quem mestra o quê. O mestre mestra todas as abas; o auxiliar, enquanto está mestrando, as que o mestre liberou;
     o jogador (e o auxiliar que está jogando como jogador), nenhuma. Administrar a mesa — o código de convite, tirar
     gente, renomear, nomear auxiliares — é só do mestre. */
  mesas.abasDeMestre = ABAS_DE_MESTRE.slice();
  mesas.mestra = aba => { const a = mesas.atual; return !!a && (a.cargo === 'mestre' || (a.cargo === 'auxiliar' && !a.jogando && a.abas.includes(aba))); };
  mesas.administra = () => !!mesas.atual && mesas.atual.cargo === 'mestre';
  /* O mestre nomeia um mestre auxiliar (ou o devolve a jogador) e diz que abas ele mestra. Sem lista de abas, todas. */
  mesas.definirAuxiliar = async (usuarioId, auxiliar, abas) => {
    const a = mesas.atual; if (!a) return null;
    const args = { p_mesa: a.id, p_usuario: usuarioId, p_auxiliar: !!auxiliar };
    if (auxiliar && Array.isArray(abas)) args.p_abas = abas.filter(x => ABAS_DE_MESTRE.includes(x));
    const { data, error } = await cliente().rpc('definir_auxiliar', args);
    if (error) throw falha(error, 'Não deu para mudar o papel agora. Tente de novo.');
    await recarregarMembros();
    return data ? membroDe(data) : null;
  };
  /* O mestre fecha a mesa ao vivo para um jogador (ou libera de novo): fechada, a pessoa só vê as próprias linhas. */
  mesas.vivoDoJogador = async (usuarioId, fechado) => {
    const a = mesas.atual; if (!a) return null;
    const { data, error } = await cliente().rpc('vivo_do_jogador', { p_mesa: a.id, p_usuario: usuarioId, p_fechado: !!fechado });
    if (error) throw (semEsquemaM(error) ? new Error('O banco desta mesa ainda não tem esta opção: falta aplicar a atualização do banco (o SQL desta versão).') : falha(error, 'Não deu para mudar agora. Tente de novo.'));
    await recarregarMembros();
    return data ? membroDe(data) : null;
  };
  /* O mestre deixa um jogador mexer no acampamento (ou tira): provisões, estrutura, caravana, lugares e diário. */
  mesas.acampDoJogador = async (usuarioId, pode) => {
    const a = mesas.atual; if (!a) return null;
    const { data, error } = await cliente().rpc('acamp_do_jogador', { p_mesa: a.id, p_usuario: usuarioId, p_pode: !!pode });
    if (error) throw (semEsquemaM(error) ? new Error('O banco desta mesa ainda não tem esta opção: falta aplicar a atualização do banco (o SQL desta versão).') : falha(error, 'Não deu para mudar agora. Tente de novo.'));
    await recarregarMembros();
    return data ? membroDe(data) : null;
  };
  /* O auxiliar alterna entre mestrar e jogar como jogador. Vale para a conta dele, em todos os aparelhos: o banco passa
     a tratá-lo como jogador (ou de novo como quem mestra), e a mesa é aberta outra vez, com o que ele pode ver agora. */
  let reabrindo = false;
  mesas.jogar = async jogando => {
    const a = mesas.atual; if (!a) return null;
    if (a.cargo !== 'auxiliar') throw new Error('Você não é mestre auxiliar desta mesa.');
    reabrindo = true;
    try {
      const { error } = await cliente().rpc('auxiliar_jogar', { p_mesa: a.id, p_jogando: !!jogando });
      if (error) throw falha(error, 'Não deu para trocar agora. Tente de novo.');
      return await mesas.abrir(a.id);
    } finally { reabrindo = false; }
  };
  /* A casca diz aqui o que fazer logo antes de a mesa ser aberta de novo por causa de uma mudança de papel (entregar o
     que os sistemas ainda seguravam). */
  mesas.antesDeReabrir = null;

  /* ---- campanhas ----
     A mesa é um mundo; cada campanha tem os jogadores, os grupos de fichas, a conversa, o acampamento, as missões do
     grupo, as cenas e os mapas dela. O que não é de nenhuma campanha é "do mundo" e aparece em todas. Cada aparelho
     tem uma campanha em vista (mesas.atual.campanha): é nela que a pessoa está jogando ou mestrando agora. */
  /* "Campanha em evidência": onde se escolhe um personagem (ou uma cena, um mapa), o que é da campanha em vista vem
     primeiro, depois o que é do mundo (sem campanha) e por fim o das outras campanhas. Devolve os grupos que têm
     alguém, nessa ordem: [{ id, nome, vista, itens }] (id '' = do mundo; vista: é o grupo em evidência). Numa mesa sem
     campanhas, um grupo só, sem nome. (A mesma conta está em tc/ponte.js, para os sistemas.) */
  function agruparPorCampanha(itens, campDe, vista, lista) {
    itens = itens || []; lista = lista || [];
    if (!lista.length && !itens.some(x => campDe(x))) return itens.length ? [{ id: '', nome: '', vista: true, itens: itens.slice() }] : [];
    const por = new Map(), out = [];
    for (const x of itens) { const c = campDe(x) || ''; if (!por.has(c)) por.set(c, []); por.get(c).push(x); }
    const nomeDe = id => { const c = lista.find(y => y.id === id); return c ? c.nome + (c.encerrada ? ' (encerrada)' : '') : 'Outra campanha'; };
    const poe = (id, nome, v) => { if (por.has(id)) { out.push({ id, nome, vista: v, itens: por.get(id) }); por.delete(id); } };
    if (vista) poe(vista, nomeDe(vista), true);
    poe('', 'Do mundo', !vista);
    for (const c of lista) poe(c.id, nomeDe(c.id), false);
    for (const id of [...por.keys()]) poe(id, nomeDe(id), false);
    return out;
  }
  TC.agruparPorCampanha = agruparPorCampanha;
  mesas.porCampanha = (itens, campDe) => { const a = mesas.atual; return agruparPorCampanha(itens, campDe, a ? a.campanha : null, a ? a.campanhas : []); };
  const ENCERRADA = 'Esta campanha está encerrada: só consulta. Para mexer nela, o mestre a reabre no menu da mesa.';
  mesas.campanha = () => { const a = mesas.atual; return (a && a.campanha && a.campanhas.find(c => c.id === a.campanha)) || null; };
  // a campanha tal está encerrada? (a conversa, as fichas, o acampamento e as missões do grupo dela são só para consulta)
  mesas.encerrada = id => { const a = mesas.atual; return !!id && !!a && a.campanhas.some(c => c.id === id && c.encerrada); };
  /* Troca a campanha em vista neste aparelho: a conversa da mesa ao vivo passa a ser a dela, e a casca abre as abas de
     novo (cada sistema mostra o que é dela). */
  mesas.verCampanha = id => {
    const a = mesas.atual; if (!a) return null;
    if (!a.campanhas.some(c => c.id === id)) throw new Error('Esta campanha não existe mais.');
    if (a.campanha !== id) { a.campanha = id; guarda.gravar(CHAVE_VISTA + a.id, id); aoVivo.recarregar(); mesas.emit('muda', a); }
    return mesas.campanha();
  };
  /* Organizar as campanhas — criar, renomear, encerrar ou reabrir, ordenar, dizer quem participa, apagar — é só do
     mestre da mesa (o banco confere). Depois de cada mudança, a lista e o que mudou nos dados da mesa são lidos de novo. */
  async function organizar(funcao, args, padrao) {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    const { data, error } = await cliente().rpc(funcao, Object.assign({ p_mesa: a.id }, args));
    if (error) throw falha(error, semEsquema(error) ? 'As campanhas ainda não estão ligadas no banco desta mesa.' : padrao || 'Não deu para mudar as campanhas agora. Tente de novo.');
    if (mesas.atual === a) { await recarregarMembros(); buscarNovos(); dadosBuscar(); }
    return data;
  }
  /* Com `adotar`, a PRIMEIRA campanha da mesa recebe o que a mesa já tinha: as fichas, a conversa, o acampamento, as
     missões do grupo, as cenas e os mapas; e quem já joga na mesa passa a participar dela. */
  mesas.criarCampanha = (nome, adotar) => organizar('campanha_criar', { p_nome: String(nome || ''), p_adotar: !!adotar }, 'Não deu para criar a campanha agora. Tente de novo.');
  mesas.mudarCampanha = (id, o) => organizar('campanha_mudar', { p_id: id, p_nome: o && o.nome != null ? String(o.nome) : null, p_encerrada: o && o.encerrada != null ? !!o.encerrada : null });
  mesas.ordenarCampanhas = ids => organizar('campanha_ordenar', { p_ids: ids });
  mesas.participar = (id, usuarioId, sim) => organizar('campanha_participa', { p_id: id, p_usuario: usuarioId, p_sim: !!sim });
  mesas.apagarCampanha = id => organizar('campanha_apagar', { p_id: id });                // (só a que não guarda nada)
  mesas.desfazerCampanhas = id => organizar('campanha_desfazer', { p_id: id });           // (só com uma campanha: tudo volta a ser da mesa)
  mesas.novoCodigo = async () => {
    const a = mesas.atual; if (!a) return null;
    const { data, error } = await cliente().rpc('novo_codigo', { p_mesa: a.id });
    if (error) throw falha(error);
    a.codigo = data; mesas.emit('muda', a);
    return data;
  };
  mesas.sair = async () => {            // jogador sai da mesa
    const a = mesas.atual, u = exigir(); if (!a) return;
    const { error } = await cliente().from('mesa_membros').delete().eq('mesa_id', a.id).eq('usuario_id', u.id);
    if (error) throw falha(error);
    mesas.esquecer();
  };
  // Ler de novo quem participa da mesa (e as campanhas): para a janela que vai dizer nomes não ficar um passo atrás.
  mesas.conferirMembros = () => recarregarMembros();
  mesas.tirar = async usuarioId => {    // mestre tira um jogador
    const a = mesas.atual; if (!a) return;
    const { error } = await cliente().from('mesa_membros').delete().eq('mesa_id', a.id).eq('usuario_id', usuarioId);
    if (error) throw falha(error);
    await recarregarMembros();
  };
  /* (lote 444) A temática da mesa: null (a fantasia de sempre) ou 'terror' (o Fita Preta). Fica em mesas.config.tema; só o
     mestre escreve (a regra do banco para a linha da mesa). Escolhe-se ao criar a mesa. */
  mesas.tematica = async tema => {
    const a = mesas.atual; if (!a) return null;
    const { data: antes } = await cliente().from('mesas').select('config').eq('id', a.id).maybeSingle();
    const config = Object.assign({}, (antes && antes.config) || {}, { tema: tema === 'terror' ? 'terror' : null });
    const { data, error } = await cliente().from('mesas').update({ config }).eq('id', a.id).select('config').maybeSingle();
    if (error || !data) throw falha(error, 'Só o mestre escolhe a temática da mesa.');
    if (mesas.atual === a) { a.tema = temaDe(data); mesas.emit('muda', a); }
    return a.tema;
  };
  mesas.renomear = async nome => {       // o mestre troca o nome da mesa; devolve o nome que ficou
    const a = mesas.atual; if (!a) return null;
    const novo = String(nome || '').trim().slice(0, 80);
    if (!novo) throw new Error('Dê um nome à mesa.');
    const { data, error } = await cliente().from('mesas').update({ nome: novo }).eq('id', a.id).select('nome').maybeSingle();
    if (error || !data) throw falha(error, 'Só o mestre pode renomear a mesa.');
    a.nome = data.nome; mesas.emit('muda', a);
    return data.nome;
  };
  // O nome da mesa pode ter sido trocado pelo mestre em outro aparelho: quem está com ela aberta acompanha.
  async function conferirNome() {
    const a = mesas.atual; if (!a) return;
    try {
      const { data, error } = await cliente().from('mesas').select('*').eq('id', a.id).maybeSingle();
      if (!data || mesas.atual !== a) return;
      // (quem não participa de nenhuma campanha fica sabendo por aqui que a mesa passou a ter — ou deixou de ter — campanhas)
      const tem = a.campanhas.length > 0 || (Number(data.campanhas) || 0) > 0, ligadas = 'campanhas' in data;
      if ((data.nome && data.nome !== a.nome) || tem !== a.temCampanhas || ligadas !== a.campanhasLigadas) { if (data.nome) a.nome = data.nome; a.temCampanhas = tem; a.campanhasLigadas = ligadas; mesas.emit('muda', a); }
      return !error;
    } catch (e) { /* sem rede: a próxima volta confere */ }
  }
  /* Os arquivos da mesa (imagens de mapas, tokens e retratos) ficam numa pasta com o id dela. Apagar a mesa leva a
     pasta junto — antes de apagar a mesa, porque depois dela ninguém mais tem permissão sobre a pasta. */
  async function apagarArquivos(id) {
    const balde = cliente().storage.from('mesas');
    const fila = [id], vistas = new Set(fila);            // a pasta da mesa e as de dentro (os retratos dos jogadores: <mesa>/j/<jogador>/)
    while (fila.length) {
      const pasta = fila.shift();
      for (let volta = 0; volta < 100; volta++) {
        const { data, error } = await balde.list(pasta, { limit: 100 });
        if (error || !data || !data.length) break;
        for (const x of data) if (x && x.name && !x.id && !vistas.has(pasta + '/' + x.name)) { vistas.add(pasta + '/' + x.name); fila.push(pasta + '/' + x.name); }     // (pasta não tem id)
        const nomes = data.filter(x => x && x.name && x.id).map(x => pasta + '/' + x.name);
        if (!nomes.length) break;
        const r = await balde.remove(nomes);
        if (r.error || !(r.data || []).length) break;     // nada saiu: não insiste
      }
    }
  }
  mesas.apagar = async () => {          // o dono apaga a mesa inteira
    const a = mesas.atual; if (!a) return;
    if (!a.dono) throw new Error('Só quem criou a mesa pode apagá-la.');
    try { await apagarArquivos(a.id); } catch (e) { /* os arquivos que sobrarem não impedem de apagar a mesa */ }
    const { data, error } = await cliente().from('mesas').delete().eq('id', a.id).select('id');
    if (error || !data || !data.length) throw falha(error, 'Só quem criou a mesa pode apagá-la.');
    mesas.esquecer();
  };
  // (lote 67) a assinatura de um membro sem a presença: a mudança que só traz um visto_em novo não relê ninguém
  const assMembro = new Map();
  const semVisto = r => { const o = Object.assign({}, r); delete o.visto_em; return JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); };
  function presencaSo(r) {
    const a = mesas.atual, ass = semVisto(r), ant = assMembro.get(r.usuario_id);
    assMembro.set(r.usuario_id, ass);
    const m = a && Array.isArray(a.membros) ? a.membros.find(x => x.usuario_id === r.usuario_id) : null;
    if (ant !== ass || !m) return false;
    m.visto_em = r.visto_em; mesas.emit('presenca', m);
    return true;
  }
  async function recarregarMembros() {
    const a = mesas.atual; if (!a) return;
    try {
      const [membros, camps] = await Promise.all([lerMembros(a.id), lerCampanhas(a.id, a.campanhasLigadas)]);
      if (mesas.atual !== a) return;
      comCampanhas(membros, camps);
      const eu = a.auditoria ? euAuditor(conta.usuario) : membros.find(x => x.usuario_id === (conta.usuario && conta.usuario.id));
      if (!eu) { mesas.esquecer(); mesas.emit('removido'); return; }
      /* O meu papel mudou — o mestre me nomeou auxiliar, mexeu nas minhas abas ou me devolveu a jogador; ou eu mesmo
         alternei entre mestrar e jogar em outro aparelho —, ou mudaram as campanhas de que participo. O que posso ver é
         outro: a mesa é aberta de novo. */
      if (meuJeito(eu) !== a.jeito) {
        if (reabrindo) return;
        reabrindo = true;
        const antes = { cargo: a.cargo, jogando: a.jogando, abas: a.abas.slice(), campanhas: a.campanhas.map(c => c.id) };
        try {
          /* A mesa reabre na campanha que a pessoa estava vendo: quem vira auxiliar (e passa a ver todas), ou entra em
             mais uma, não é levado para outra campanha sem pedir. */
          if (a.campanha) guarda.gravar(CHAVE_VISTA + a.id, a.campanha);
          if (typeof mesas.antesDeReabrir === 'function') { try { mesas.antesDeReabrir(); } catch (e) { console.error(e); } }
          const nova = await mesas.abrir(a.id);
          mesas.emit('permissao', antes, { cargo: nova.cargo, jogando: nova.jogando, abas: nova.abas.slice(), campanhas: nova.campanhas.map(c => c.id) });
        } finally { reabrindo = false; }
        return;
      }
      a.membros = membros; mesas.emit('membros', membros);
      /* O mestre fechou (ou abriu de novo) a mesa ao vivo para mim: a conversa é lida outra vez — fechada, o banco só
         devolve as minhas linhas; aberta, tudo de novo. */
      const fechada = eu.papel !== 'mestre' && eu.semVivo;
      if (fechada !== !!a.semVivo) { a.semVivo = fechada; aoVivo.recarregar(); mesas.emit('vivo', fechada); }
      /* As campanhas mudaram (o mestre criou, renomeou, encerrou, reordenou ou apagou uma)? A lista acompanha; se a que
         estava em vista saiu, outra entra no lugar — e a conversa da mesa ao vivo passa a ser a dela. */
      const jAntes = JSON.stringify(a.campanhas), vistaAntes = a.campanha, tinha = a.temCampanhas;
      a.campanhas = camps.lista;
      if (a.papel === 'mestre') a.temCampanhas = camps.lista.length > 0;      // (quem mestra vê todas: a lista diz tudo)
      else if (camps.lista.length) a.temCampanhas = true;
      if (!a.campanhas.some(c => c.id === a.campanha)) a.campanha = escolherVista(a);
      if (JSON.stringify(a.campanhas) !== jAntes || a.campanha !== vistaAntes || a.temCampanhas !== tinha) {
        if (a.campanha !== vistaAntes) aoVivo.recarregar();
        mesas.emit('campanhas', a.campanhas);
        mesas.emit('muda', a);
      }
      return true;
    } catch (e) { /* sem rede: tenta de novo na próxima volta */ }
  }

  /* ---------------- mesa ao vivo ---------------- */
  const LIMITE = 300;          // linhas guardadas na tela
  const aoVivo = emissor({ itens: [], conectado: false, segredo: false });
  let mesaId = null, canal = null, canalCamp = null, relogio = 0, volta = 0, maxRev = 0, folga = 0, buscando = false;

  const online = m => !!(m && m.visto_em && (Date.now() + folga - Date.parse(m.visto_em)) < 130000)   // (lote 86: a presença vai a cada 60 s; cabem duas perdidas por pouco);
  aoVivo.online = online;
  /* Há quanto tempo (ms) uma linha do registro chegou à mesa — foi escrita ou, se era secreta, mostrada —, pelo
     relógio do banco (o do aparelho pode estar errado). */
  aoVivo.idade = l => { const t = l ? Date.parse(l.atualizado_em || l.criado_em || '') : NaN; return isFinite(t) ? Math.max(0, Date.now() + folga - t) : 0; };

  /* Cada campanha tem a sua conversa. O painel mostra as linhas da campanha em vista e as "do mundo" (sem campanha);
     numa mesa sem campanhas, todas são do mundo. Quem mestra recebe do banco as linhas de todas as campanhas: as das
     outras não entram aqui. */
  const vista = () => (mesas.atual && mesas.atual.campanha) || null;
  const daVista = q => { const c = vista(); return c ? q.or('campanha.is.null,campanha.eq.' + c) : q; };
  /* `avulsa`: a linha chegou sozinha — é a volta de uma gravação daqui —, não numa leitura em ordem nem pelo aviso em
     tempo real. Uma linha assim não diz nada sobre as outras: não empurra a marca de "até onde já li" (maxRev). Se
     empurrasse, a leitura seguinte pularia o que os outros escreveram logo antes e este aparelho ainda não leu — quem
     falasse assim que abre a mesa, logo depois de outra pessoa, ficava sem ver a fala dela. */
  function aplicar(linha, silencioso, avulsa) {
    if (!linha || linha.mesa_id !== mesaId) return;
    if (!avulsa && linha.rev > maxRev) maxRev = linha.rev;
    if (linha.campanha && linha.campanha !== vista()) return;
    const i = aoVivo.itens.findIndex(x => x.id === linha.id);
    if (linha.apagado) { if (i >= 0) { aoVivo.itens.splice(i, 1); if (!silencioso) aoVivo.emit('saiu', linha); } return; }
    if (i >= 0) {
      if (aoVivo.itens[i].rev >= linha.rev) return;
      aoVivo.itens[i] = linha; if (!silencioso) aoVivo.emit('item', linha, false);
      return;
    }
    aoVivo.itens.push(linha);
    aoVivo.itens.sort((a, b) => (a.criado_em < b.criado_em ? -1 : a.criado_em > b.criado_em ? 1 : 0));
    if (aoVivo.itens.length > LIMITE) aoVivo.itens.splice(0, aoVivo.itens.length - LIMITE);
    if (!silencioso) aoVivo.emit('item', linha, true);
  }
  /* A leitura periódica pede "o que tem revisão maior que a última que vi". Mas duas linhas escritas no mesmo instante
     podem aparecer no banco fora de ordem: a de revisão menor fica visível depois da de revisão maior, que a leitura
     já passou — e ficaria para trás para sempre (a rolagem de um jogador que nunca aparece no painel de outro).
     Então a faixa da leitura anterior é conferida de novo, só com o nome e a revisão de cada linha, e a que não
     estiver aqui é lida inteira. (Só há o que conferir quando algo chegou na leitura anterior.) */
  let anterior = null;             // até onde ia o registro antes da última leitura
  let leitura = 0;                 // muda quando o painel recomeça (outra mesa, outra campanha em vista): o que estava sendo lido antes não vale mais
  let lidoR = null;                // (lote 424) o pulso do registro na última leitura que deu certo
  async function buscarNovos(topo = null) {
    if (!mesaId || buscando) return;
    buscando = true;
    const id = mesaId, de = maxRev, minhaLeitura = leitura;
    try {
      const { data, error } = await daVista(cliente().from('registro').select('*').eq('mesa_id', id).gt('rev', de)).order('rev').limit(200);
      const vale = () => id === mesaId && leitura === minhaLeitura;            // (a mesa não fechou, e a campanha em vista não mudou no meio)
      if (!error && vale()) for (const l of data || []) aplicar(l);
      if (!error && vale() && anterior != null && anterior < de) {
        const leve = await daVista(cliente().from('registro').select('id,rev,apagado').eq('mesa_id', id).gt('rev', anterior).lte('rev', de)).limit(1000);
        if (!leve.error && vale()) {
          const faltam = (leve.data || []).filter(x => { const l = aoVivo.itens.find(y => y.id === x.id); return l ? (l.rev || 0) < x.rev : !x.apagado; }).map(x => x.id);
          if (faltam.length) {
            const r = await cliente().from('registro').select('*').eq('mesa_id', id).in('id', faltam.slice(0, 200));
            if (!r.error && vale()) for (const l of (r.data || []).sort((a, b) => a.rev - b.rev)) aplicar(l);
          }
        }
      }
      if (!error && vale()) { anterior = de; lidoR = topo; }
    } catch (e) { /* sem rede: a próxima volta tenta de novo */ }
    buscando = false;
  }
  /* (lote 424) O pulso (migração 0054): uma pergunta só — até que revisão cada parte da mesa vai — no lugar das leituras
     periódicas das três tabelas, dos membros e das campanhas, que quase sempre voltavam vazias. Só se lê a parte que andou.
     Uma parte que andou é lida mais uma vez na volta seguinte (a conferência da faixa anterior: ver buscarNovos e
     dadosBuscar), então a linha que aparece fora de ordem continua chegando. Sem a função no banco, ou com ela falhando:
     as leituras de sempre. */
  let semPulso = false, lidoM = null, pulsando = null;
  async function pedirPulso() {
    if (semPulso || !mesaId) return null;
    if (pulsando) return pulsando;
    const id = mesaId;
    pulsando = (async () => {
      try {
        const { data, error } = await cliente().rpc('pulso', { p_mesa: id });
        if (error) { if (/PGRST202|404/.test(String(error.code) + String(error.message)) || /function .*pulso/i.test(String(error.message))) semPulso = true; return null; }
        if (mesaId !== id) return null;
        return data && typeof data === 'object' ? data : { fora: true };      // (null: não participo mais desta mesa)
      } catch (e) { return null; } finally { pulsando = null; }
    })();
    return pulsando;
  }
  // `conferir`: também é hora de ver o que deixou de ser visível para mim (ver dadosConferir)
  async function mudancas(conferir) {
    const p = await pedirPulso();
    if (!mesaId || pausado) return;
    if (!p) { buscarNovos(); dadosBuscar(); if (conferir) dadosConferir(); return; }
    if (p.fora) { recarregarMembros(); return; }                             // (é ela que diz que a pessoa saiu da mesa)
    if (p.m !== lidoM) recarregarTudo(p.m);
    if (p.r !== lidoR || anterior == null || anterior < maxRev) buscarNovos(p.r);
    dadosBuscar(p);
    if (conferir) dadosConferir(p);
  }
  // os membros, as campanhas e o nome da mesa: o resumo só vale como lido se as duas leituras deram certo
  async function recarregarTudo(m) {
    const id = mesaId, certas = await Promise.all([recarregarMembros(), conferirNome()]);
    if (mesaId === id && certas[0] === true && certas[1] === true) lidoM = m == null ? null : m;
  }
  /* (lote 86) A presença vai a cada 60 s e não relê mais os membros e o nome da mesa a cada vez: com o tempo real, as
     mudanças já chegam pelo canal. Fica uma releitura a cada 3 presenças, porque a saída de alguém (um DELETE com filtro)
     não chega por ele. `tudo`: ao abrir a mesa e ao voltar para a aba, relê de qualquer jeito. */
  let contaPresenca = 0, pausado = false, semPresencaLeve = false;
  async function presenca(tudo) {
    if (!mesaId || document.hidden || pausado) return;
    if (mesas.atual && mesas.atual.auditoria) { if (semPulso) { recarregarMembros(); conferirNome(); } return; }     // (lote 27) quem audita não aparece online
    try {
      /* (lote 202) presenca_marcar: o aviso vai para uma tabela fora do tempo real e a resposta traz a presença de todos.
         Num banco sem ela (migração 0050), o aviso de antes. */
      let feito = false;
      if (!semPresencaLeve) {
        const { data, error } = await cliente().rpc('presenca_marcar', { p_mesa: mesaId });
        if (!error && data && data.agora) {
          feito = true;
          folga = Date.parse(data.agora) - Date.now();
          const a = mesas.atual;
          for (const [u, v] of Object.entries(data.vistos || {})) {
            if (!v) continue;
            vistos.set(u, maisRecente(vistos.get(u), v));
            const m = a && a.id === mesaId && Array.isArray(a.membros) ? a.membros.find(x => x.usuario_id === u) : null;
            if (m && m.visto_em !== maisRecente(m.visto_em, v)) { m.visto_em = maisRecente(m.visto_em, v); mesas.emit('presenca', m); }
          }
        } else if (error && /presenca_marcar|PGRST202|404/i.test(String(error.message) + String(error.code))) semPresencaLeve = true;
      }
      if (!feito) {
        const { data } = await cliente().rpc('marcar_presenca', { p_mesa: mesaId });
        if (data) folga = Date.parse(data) - Date.now();
      }
    } catch (e) { /* idem */ }
    // (lote 424) com o pulso, os membros e o nome só são relidos quando mudam
    if (semPulso && (tudo === true || !aoVivo.conectado || ++contaPresenca % 3 === 0)) { recarregarMembros(); conferirNome(); }
  }
  // As últimas linhas do painel, lidas do banco.
  /* A revisão mais alta é lida ANTES das linhas, e é dela que a leitura periódica parte: o que alguém escrever
     enquanto as linhas são lidas tem revisão maior e chega na primeira leitura periódica. (Lida depois, uma linha
     escrita entre uma leitura e a outra ficava com revisão "já vista" sem nunca ter sido lida.) A primeira leitura
     periódica ainda confere de novo a faixa das últimas linhas: uma que estivesse sendo escrita no instante em que
     a mesa abriu pode ter revisão menor que a mais alta. */
  async function carregarItens(id) {
    const minhaLeitura = leitura;
    try {
      const topo = await cliente().from('registro').select('rev').eq('mesa_id', id).order('rev', { ascending: false }).limit(1);
      const { data, error } = await daVista(cliente().from('registro').select('*').eq('mesa_id', id).eq('apagado', false)).order('criado_em', { ascending: false }).limit(200);
      if (error) throw error;
      if (mesaId !== id || leitura !== minhaLeitura) return;
      for (const l of (data || []).reverse()) aplicar(l, true);
      const ate = topo.error ? null : topo.data && topo.data[0] ? topo.data[0].rev : 0;
      if (ate != null) maxRev = ate;                         // (sem a revisão mais alta, vale a maior das linhas lidas)
      const recentes = (data || []).map(l => l.rev).sort((a, b) => b - a);
      anterior = ate != null && recentes.length ? Math.min(ate, recentes[Math.min(recentes.length, 20) - 1]) - 1 : null;
    } catch (e) { /* começa vazio; a leitura periódica completa depois */ }
  }
  /* A campanha em vista mudou: o painel recomeça, com a conversa dela. */
  aoVivo.recarregar = async () => {
    const id = mesaId; if (!id) return;
    const minha = ++leitura;
    maxRev = 0; anterior = null; lidoR = null; aoVivo.itens = [];
    aoVivo.emit('reinicio');
    await carregarItens(id);
    if (mesaId === id && leitura === minha) aoVivo.emit('reinicio');
  };
  /* (lote 92) O movimento leve das Cenas: canais privados do Realtime por onde vai só o que mudou (ver
     supabase/migrations/0038). Quem assina é a moldura das Cenas; a conexão, e o fechar na pausa, são daqui. */
  const leves = new Map();                               // tópico → { fn, canal, ok, aviso }
  /* (lote 200) Canal recusado pelo banco (quem pediu não tem mais o direito: o mestre auxiliar que passou a jogar, por
     exemplo): o canal é fechado e não insiste — antes ele tentava de novo a cada 12 s, a sessão inteira. Volta a tentar
     só quando alguém assina o tópico de novo ou a mesa religa os canais (ao sair da pausa). */
  const RECUSA = /unauthori[sz]ed|permiss/i;
  function ligarLeve(topico, r) {
    if (r.canal || r.negado || !mesaId || pausado || !topico.includes(':' + mesaId)) return;
    try {
      const ch = cliente().channel(topico, { config: { private: true, broadcast: { self: false, ack: false } } });
      ch.on('broadcast', { event: 'm' }, e => { if (r.canal === ch) for (const f of [...r.fns]) { try { f(e.payload); } catch (x) { /* a moldura pode ter saído */ } } });
      r.canal = ch;
      ch.subscribe((st, err) => {
        if (r.canal !== ch) return;
        if (st === 'CHANNEL_ERROR' && err && RECUSA.test(String(err.message || err))) { r.negado = true; fecharLeve(r); }
        const ok = st === 'SUBSCRIBED';
        if (ok !== r.ok || r.negado) { r.ok = ok; for (const a of [...r.avisos]) { try { a(ok); } catch (x) { /* idem */ } } }
      });
    } catch (e) { r.canal = null; r.ok = false; }
  }
  function fecharLeve(r) {
    const ch = r.canal; r.canal = null; r.ok = false;
    if (ch) { try { cliente().removeChannel(ch); } catch (e) { /* já fechado */ } }
  }
  /* (lote 142) Um tópico pode ter mais de um ouvinte (a fechadura do Escudo e a Bancada, no mesmo fechv:<mesa>): o canal
     é um só; cada ouvinte sai com a função que assinar devolve, e o canal fecha quando sai o último. */
  aoVivo.leve = {
    assinar(topico, fn, aviso) {
      let r = leves.get(topico);
      if (!r) { r = { fns: new Set(), avisos: new Set(), canal: null, ok: false }; leves.set(topico, r); }
      r.fns.add(fn); if (aviso) r.avisos.add(aviso);
      r.negado = false;                                  // (lote 200) quem assina agora pode ter o direito que o outro não tinha
      ligarLeve(topico, r);
      if (r.ok && aviso) { try { aviso(true); } catch (x) { /* idem */ } }
      return () => {
        r.fns.delete(fn); if (aviso) r.avisos.delete(aviso);
        if (!r.fns.size && leves.get(topico) === r) { fecharLeve(r); leves.delete(topico); }
      };
    },
    pronto: topico => { const r = leves.get(topico); return !!r && r.ok; },
    // false: não saiu (quem manda grava o documento inteiro, como antes)
    enviar(topico, msg) {
      const r = leves.get(topico);
      if (!r || !r.ok || !r.canal) return false;
      try { r.canal.send({ type: 'broadcast', event: 'm', payload: msg }); return true; } catch (e) { return false; }
    },
  };
  function ligarCanais(id) {
    /* As campanhas e quem participa delas têm um canal só delas: num banco de antes das campanhas essas tabelas não
       existem, e o pedido de avisos delas não pode derrubar os avisos do resto. */
    if (mesas.atual && mesas.atual.campanhasLigadas) try {
      canalCamp = cliente().channel('mesa-camp-' + id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'campanhas', filter: 'mesa_id=eq.' + id }, () => { clearTimeout(aoVivo._m); aoVivo._m = setTimeout(recarregarMembros, 400); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'campanha_membros', filter: 'mesa_id=eq.' + id }, () => { clearTimeout(aoVivo._m); aoVivo._m = setTimeout(recarregarMembros, 400); })
        .subscribe();
    } catch (e) { canalCamp = null; }
    try {
      const este = cliente().channel('mesa-' + id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'registro', filter: 'mesa_id=eq.' + id }, p => {
          if (!p.new || !p.new.id) return;
          // (uma linha grande que só mudou de estado — revelada, desapagada — chega sem o conteúdo: é lida do banco)
          if (!p.new.apagado && (p.new.dados === undefined || (p.errors && p.errors.length))) { buscarNovos(); return; }
          aplicar(p.new);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mesas', filter: 'id=eq.' + id }, () => conferirNome())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'mesa_membros', filter: 'mesa_id=eq.' + id }, p => {
          /* (lote 67) A presença (visto_em) de cada um muda de tempos em tempos, e cada mudança chegava a todos e fazia cada um ler
             os membros de novo. Quando só ela mudou, basta anotar a hora; o resto (papel, nome, cor, abas) relê, como antes. */
          if (p && p.eventType === 'UPDATE' && p.new && presencaSo(p.new)) return;
          clearTimeout(aoVivo._m); aoVivo._m = setTimeout(recarregarMembros, 400);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'personagens', filter: 'mesa_id=eq.' + id }, p => doTempoReal('personagens', p))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'documentos', filter: 'mesa_id=eq.' + id }, p => doTempoReal('documentos', p));
      canal = este;
      // (lote 86: o aviso de um canal que já saiu, ao pausar, não diz nada sobre o de agora)
      este.subscribe(st => { if (canal !== este) return; const c = st === 'SUBSCRIBED'; if (c !== aoVivo.conectado) { aoVivo.conectado = c; aoVivo.emit('estado', c); if (c) { mudancas(); voltouARede(); } } });
    } catch (e) { canal = null; }
    for (const [t, r] of leves) { r.negado = false; ligarLeve(t, r); }
  }
  aoVivo.iniciar = async id => {
    aoVivo.parar();
    mesaId = id; maxRev = 0; anterior = null; lidoR = null; lidoM = null; aoVivo.itens = []; leitura++;
    vistos.clear();                                      // (lote 202) a presença é de cada mesa
    // (o "em segredo" lembrado só vale para quem está mestrando: o auxiliar que passou a jogar como jogador não rola em segredo)
    aoVivo.segredo = guarda.ler('tinycats:segredo:' + id) === '1' && !!mesas.atual && mesas.atual.papel === 'mestre';
    await carregarItens(id);
    if (mesaId !== id) return;
    aoVivo.emit('reinicio');
    ligarCanais(id);
    // Rede de segurança: sem o tempo real, lê a cada 3 s; com ele, confere a cada 30 s. A presença vai a cada 60 s.
    volta = 0; contaPresenca = 0;
    relogio = setInterval(() => {
      // (lote 86) a aba escondida não lê nada: ao voltar, o visibilitychange busca o que chegou. O que está por subir tem
      // relógios próprios e continua subindo.
      if (document.hidden || pausado) return;
      volta++;
      // (lote 35) a conferência do que deixou de ser visível: a cada 45 s com o tempo real, a cada 15 s sem ele
      const conferir = volta % (aoVivo.conectado ? 15 : 5) === 0;
      if (!aoVivo.conectado || volta % 10 === 0 || conferir) mudancas(conferir);      // (lote 424: uma pergunta só; lê o que andou)
      if (volta % 20 === 0) presenca();
      else if (semPulso && !aoVivo.conectado && volta % 2 === 0) recarregarMembros();   // sem tempo real, quem entrou aparece em poucos segundos
    }, 3000);
    presenca(true);
  };
  function fecharCanais() {
    const c1 = canal, c2 = canalCamp; canal = null; canalCamp = null;
    const idas = [];
    if (c1) { try { idas.push(cliente().removeChannel(c1)); } catch (e) { /* já fechado */ } }
    if (c2) { try { idas.push(cliente().removeChannel(c2)); } catch (e) { /* já fechado */ } }
    for (const r of leves.values()) fecharLeve(r);
    return Promise.allSettled(idas);
  }
  /* (lote 86) Em pausa: sem leituras, sem presença e sem o tempo real, que manda a uma aba esquecida tudo o que os outros
     gravam. A mesa continua aberta, com tudo o que já leu: ao retomar, só o que mudou vem do banco. */
  aoVivo.pausar = () => {
    if (!mesaId || pausado) return;
    pausado = true;
    // (sem canais, a conexão ficaria aberta à toa; ela reabre sozinha quando um canal novo se inscreve)
    fecharCanais().then(() => { if (pausado) { try { cliente().realtime.disconnect(); } catch (e) { /* já fechada */ } } });
    if (aoVivo.conectado) { aoVivo.conectado = false; aoVivo.emit('estado', false); }
  };
  aoVivo.retomar = () => {
    if (!pausado) return;
    pausado = false;
    if (!mesaId) return;
    ligarCanais(mesaId);
    mudancas(true); presenca(true);
  };
  aoVivo.parar = () => {
    clearInterval(relogio); relogio = 0; pausado = false;
    fecharCanais();
    mesaId = null; aoVivo.itens = []; leitura++;
    if (aoVivo.conectado) { aoVivo.conectado = false; aoVivo.emit('estado', false); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && mesaId && !pausado) { mudancas(); presenca(true); } });

  async function gravar(tipo, dados, opt = {}) {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    // Quem aparece na linha: o personagem de quem a rolagem é (ficha, token) ou aquele com que a pessoa fala na mesa.
    const quem = opt.quem !== undefined ? opt.quem : aoVivo.como();
    if (quem && (quem.nome || quem.av)) {
      dados = Object.assign({}, dados);
      if (quem.nome) dados.como = String(quem.nome).slice(0, 80);
      if (quem.tit) dados.tit = String(quem.tit).slice(0, 40);              // (lote 184) o título do personagem
      if (aoVivo.imagemValida(quem.av)) dados.av = quem.av;
    }
    const linha = { mesa_id: a.id, id: opt.id || novoId(tipo === 'rolagem' ? 'r' : 'm'), tipo, origem: opt.origem || 'mesa', secreta: !!opt.secreta && a.papel === 'mestre', dados };
    // (lote 6) a linha endereçada: só quem mestra manda, e ela vai em segredo — quem a vê é quem a escreveu e quem a recebe
    if (opt.para) {
      if (a.papel !== 'mestre') throw new Error('Só o mestre manda um aviso para um jogador.');
      linha.para = String(opt.para); linha.secreta = true;
    }
    // a linha é da campanha em vista (numa mesa sem campanhas, de nenhuma); numa campanha encerrada ninguém escreve
    if (mesas.encerrada(a.campanha)) throw new Error(ENCERRADA);
    if (a.campanha) linha.campanha = a.campanha;
    const { data, error } = await cliente().from('registro').insert(linha).select().single();
    if (error && linha.para && (error.code === 'PGRST204' || /\bpara\b/.test(String(error.message || '')))) throw new Error('o banco ainda não tem a mudança que deixa o mestre mandar um aviso só para um jogador (o SQL 0015).');
    if (error) {
      // a mesma rolagem publicada duas vezes (duelo que ganhou outra rodada, ou duas abas abertas): atualiza a que já existe
      if (error.code === '23505' && opt.unico) throw new Error(opt.unico);     // (essa linha só existe uma vez: a primeira vale)
      if (error.code === '23505' && opt.id) {
        const up = await cliente().from('registro').update({ dados }).eq('mesa_id', a.id).eq('id', opt.id).select().maybeSingle();
        if (up.data) aplicar(up.data, false, true);
        return up.data;
      }
      throw falha(error, 'Não deu para enviar agora. Tente de novo.');
    }
    aplicar(data, false, true);
    return data;
  }
  aoVivo.fala = texto => gravar('fala', { texto: String(texto).slice(0, 1500) });
  aoVivo.acao = texto => gravar('acao', { texto: String(texto).slice(0, 1500) });
  aoVivo.rolagem = (dados, opt = {}) => gravar('rolagem', dados, { origem: opt.origem, id: opt.id, quem: opt.quem, unico: opt.unico, para: opt.para, secreta: opt.secreta == null ? aoVivo.segredo : opt.secreta });
  aoVivo.revelar = async id => {
    const a = mesas.atual; if (!a) return;
    const { data, error } = await cliente().from('registro').update({ secreta: false }).eq('mesa_id', a.id).eq('id', id).select().maybeSingle();
    if (error) throw falha(error);
    if (data) aplicar(data, false, true);
  };
  aoVivo.apagar = async id => {
    const a = mesas.atual; if (!a) return;
    const { data, error } = await cliente().from('registro').update({ apagado: true }).eq('mesa_id', a.id).eq('id', id).select().maybeSingle();
    if (error) throw falha(error);
    if (data) aplicar(data, false, true); else aplicar({ mesa_id: a.id, id, apagado: true, rev: 0 }, false, true);
  };
  aoVivo.desfazerApagar = async id => {
    const a = mesas.atual; if (!a) return;
    const { data } = await cliente().from('registro').update({ apagado: false }).eq('mesa_id', a.id).eq('id', id).select().maybeSingle();
    if (data) aplicar(data, false, true);
  };
  /* O mestre limpa o painel inteiro — conversa e rolagens —, para todos. As linhas ficam marcadas como apagadas (as
     antigas também, para não voltarem ao recarregar). Devolve { n, desfazer }: desfazer traz de volta exatamente as
     linhas desta limpeza (todas levam a mesma hora de mudança), e não as que alguém já tinha apagado antes. */
  aoVivo.limpar = async () => {
    const a = mesas.atual;
    if (!a || a.papel !== 'mestre') throw new Error('Só o mestre limpa a mesa ao vivo.');
    if (mesas.encerrada(a.campanha)) throw new Error(ENCERRADA);
    // (com campanhas, sai o que este painel mostra: a conversa da campanha em vista e a que é do mundo)
    /* (a campanha vai entre as colunas devolvidas: o filtro "desta campanha ou de nenhuma" é conferido também sobre o
        que a gravação devolve, e sem a coluna ali o banco recusa o pedido inteiro) */
    const { data, error, count } = await daVista(cliente().from('registro').update({ apagado: true }, { count: 'exact' }).eq('mesa_id', a.id).eq('apagado', false)).select('id,atualizado_em' + (vista() ? ',campanha' : ''));
    if (error) throw falha(error, 'Não deu para limpar agora. Tente de novo.');
    const quando = data && data[0] ? data[0].atualizado_em : null, n = count == null ? (data || []).length : count;
    if (mesaId === a.id) { aoVivo.itens = []; aoVivo.emit('reinicio'); }
    return {
      n,
      desfazer: async () => {
        if (!quando) return 0;
        const r = await cliente().from('registro').update({ apagado: false }, { count: 'exact' }).eq('mesa_id', a.id).eq('apagado', true).eq('atualizado_em', quando);      // (todas as linhas de uma limpeza levam a mesma hora)
        if (r.error) throw falha(r.error, 'Não deu para desfazer agora.');
        if (mesaId === a.id) { await carregarItens(a.id); if (mesaId === a.id) aoVivo.emit('reinicio'); }
        return r.count || 0;
      },
    };
  };
  // quantas linhas à vista a conversa sem campanha tem (é o que a primeira campanha da mesa recebe)
  aoVivo.contarDoMundo = async () => {
    const a = mesas.atual; if (!a) return 0;
    let q = cliente().from('registro').select('id', { count: 'exact', head: true }).eq('mesa_id', a.id).eq('apagado', false);
    if (a.campanhasLigadas) q = q.is('campanha', null);
    const { count, error } = await q;
    if (error) throw falha(error);
    return count || 0;
  };
  aoVivo.definirSegredo = v => {
    aoVivo.segredo = !!v && !!mesas.atual && mesas.atual.papel === 'mestre';
    if (mesas.atual) guarda.gravar('tinycats:segredo:' + mesas.atual.id, aoVivo.segredo ? '1' : null);
    aoVivo.emit('segredo', aoVivo.segredo);
  };

  /* Todas as rolagens da mesa, da mais antiga para a mais nova, para o auditor do mestre: de cada linha, só o que o
     auditor usa. Entram também as que foram limpas do painel (foram roladas do mesmo jeito). */
  aoVivo.historico = async (opt = {}) => {
    const a = mesas.atual;
    if (!a) throw new Error('Abra uma mesa primeiro.');
    if (!mesas.mestra('rolador')) throw new Error('Só o mestre abre o auditor dos dados.');
    const out = [], LIMITE_LINHAS = opt.limite || 20000, PAGINA = 1000;
    for (let de = 0; de < LIMITE_LINHAS; de += PAGINA) {
      let cq = cliente().from('registro')
        .select('id,autor_id,autor_nome,origem,secreta,apagado,criado_em,k:dados->>k,titulo:dados->>titulo,total:dados->total,resumo:dados->>resumo,dd:dados->dd')
        .eq('mesa_id', a.id).eq('tipo', 'rolagem');
      if (typeof opt.k === 'string' && /^[a-z]{1,20}$/.test(opt.k)) cq = cq.eq('dados->>k', opt.k);      // (lote 507) só um tipo de linha, e só os últimos dias
      if (opt.dias > 0) cq = cq.gte('criado_em', new Date(Date.now() - opt.dias * 864e5).toISOString());
      const { data, error } = await cq.order('criado_em').order('id').range(de, de + PAGINA - 1);
      if (error) throw falha(error, 'Não deu para ler as rolagens da mesa agora.');
      for (const l of data || []) out.push(l);
      if (!data || data.length < PAGINA) break;
    }
    return out;
  };

  /* Monta o que a mesa mostra de uma rolagem: total em destaque, uma linha de como saiu e o veredito, se houver. */
  const D = () => TC.dice;
  const semTotal = s => String(s || '').replace(/^[-−]?\d+ · /, '');
  /* Cada rolagem guarda também os dados que sorteou, um a um — dd: [[lados, valor], …] —, para o auditor do mestre
     conferir quantas vezes saiu cada face. Aqui só se confere a forma (pares de inteiros, no máximo 60): se um valor
     não cabe no dado (um defeito de quem sorteou), é o auditor que tem de ver isso — não é para sumir aqui. */
  function limparDd(dd) {
    const out = [];
    if (!Array.isArray(dd)) return out;
    for (const p of dd) {
      if (out.length >= 60) break;
      if (Array.isArray(p) && p.length === 2 && Number.isSafeInteger(p[0]) && Number.isSafeInteger(p[1]) && p[0] >= 1 && p[0] <= 1000000 && p[1] >= 0 && p[1] <= 1000000) out.push([p[0], p[1]]);
    }
    return out;
  }
  const comDd = (dados, dd) => { const l = limparDd(dd); if (l.length) dados.dd = l; return dados; };
  // (lote 90) o dano de elemento que vai junto da rolagem (el: [['FOGO', 3]]): só um selo ao lado do total, fora da conta
  const comEl = (dados, el) => { const R = TC.rules, l = R && R.limparElem ? R.limparElem(el) : []; if (l.length) dados.el = l; return dados; };
  function deResultado(k, titulo, x, check) {
    const v = check ? D().verdict(x.total, check) : null;
    return comDd({ k, titulo: titulo || '', total: x.total, resumo: semTotal(D().summary(x)), veredito: v ? v.text : null, passou: v ? v.passed : null }, D().diceOf(x));
  }
  /* (lote 371) a contagem (/t): cada dado é um teste. O total em destaque é quantos passaram; o veredito diz quantos
     passaram e quantos falharam (na soma de todos os grupos, quando há mais de um); a linha mostra cada dado com ✓ ou ✗. */
  function deConta(titulo, r) {
    // (lote 372) um dado só: o número grande é o que saiu no dado (com o bônus), e o veredito diz se passou
    const g0 = r.grupos.length === 1 && r.grupos[0].count === 1 ? r.grupos[0] : null;
    if (g0) return comDd({ k: 'conta', titulo: titulo || '', total: g0.rolls[0] + g0.bonus, resumo: semTotal(D().summary(r)).slice(0, 600), veredito: (g0.passou[0] ? '✓ Passou' : '✗ Não passou') + ' ' + D().OPS[g0.check.op].sym + ' ' + g0.check.target, passou: !!g0.passou[0] }, D().diceOf(r));
    const v = (r.grupos.length > 1 ? 'No total: ' : '') + D().contaVeredito(r);
    return comDd({ k: 'conta', titulo: titulo || '', total: r.passaram, resumo: semTotal(D().summary(r)).slice(0, 600), veredito: v, passou: null }, D().diceOf(r));
  }
  // (lote 543) várias fixas de uma vez: sem número grande (cada uma é uma rolagem); com alvo em todas, quantas passaram
  function deFixas(titulo, r) { const cs = r.itens.filter(x => x.check), p = cs.filter(x => x.passou).length; return comDd({ k: 'fixa', titulo: titulo || '', total: null, resumo: D().summary(r).slice(0, 600), veredito: cs.length ? D().contaVeredito({ passaram: p, falharam: cs.length - p }) : null, passou: null }, D().diceOf(r)); }
  /* (lote 349) vantagem e desvantagem nas rolagens com fixa: vant 1 rola duas vezes e fica o maior, -1 fica o menor,
     2 (as duas marcadas) se anulam e rola uma vez. → a rolagem que ficou, com { vant, t2: o total que saiu, d2: o dado dele }. */
  const vantOk = v => v === 1 || v === -1 || v === 2;
  function comVant(rolar, vant) {
    const a = rolar();
    if (!a || !a.ok) return a;
    if (vant === 2) return Object.assign({}, a, { vant: 2 });
    if (!(vant === 1 || vant === -1) || !a.die) return a;
    const b = rolar(); if (!b || !b.ok) return a;
    const fica = (vant > 0 ? b.total > a.total : b.total < a.total) ? b : a, sai = fica === a ? b : a;
    return Object.assign({}, fica, { vant, t2: sai.total, d2: sai.dieValue });
  }
  // a vantagem no resumo da linha (a rolagem descartada riscada) e o dado dela na conta do auditor
  function comVantNoResumo(dados, r) {
    if (!r || !dados) return dados;
    if (r.vant === 2) dados.resumo = (String(dados.resumo || '') + ' · vantagem e desvantagem: se anularam').slice(0, 600);
    else if ((r.vant === 1 || r.vant === -1) && r.t2 != null) {
      dados.resumo = (String(dados.resumo || '') + ' · ' + (r.vant > 0 ? 'vantagem' : 'desvantagem') + ': ' + r.total + ' e ' + [...String(r.t2)].map(c => c + '\u0336').join('')).slice(0, 600);
      if (r.die >= 2 && Number.isInteger(r.d2)) comDd(dados, (dados.dd || []).concat([[r.die, r.d2]]));
    }
    return dados;
  }
  /* As rolagens da telinha de dados da mesa ao vivo (sem digitar comando). `pc`: o personagem de quem é a rolagem
     ({ id, nome, av }), que aparece ao lado de quem rolou.
       rolarAtributo  um atributo com a regra da fixa → { ok, total, die, dieValue, fixa } | { ok:false, error }.
                      `mais`: os bônus só desta rolagem — { atr: soma no atributo antes de rolar, res: soma no resultado }
       rolarIniciativa  1d20 + o bônus de iniciativa da ficha (e o `mais.res`, se vier). A linha leva um recado para as
                      Cenas do mestre (sis: { t:'ini', c, v, d, b }): lá, o mestre pode anotar o valor na ordem de turnos. */
  aoVivo.rolarAtributo = async (pc, rotulo, valor, fixa, mais) => {
    const v = Math.max(0, Math.round(Number(valor) || 0));
    const r = comVant(() => D().rollFixaMais(v, fixa, mais), mais && vantOk(mais.vant) ? mais.vant : 0);      // (lote 349) mais.vant
    if (!r.ok) return r;
    const d = deResultado('fixa', ((pc && pc.nome ? pc.nome + ' · ' : '') + String(rotulo || '')).slice(0, 120), { mode: 'fixa', atributo: r.atributo, fixa: r.fixa, dieValue: r.dieValue, total: r.total, base: r.base, ma: r.ma, mr: r.mr });
    comVantNoResumo(d, r);
    comEl(d, mais && mais.el);
    // (lote 351) mais.secreta: a rolagem rápida do mestre pelo jogador, em segredo (r.linha: a linha da mesa, para revelar depois)
    const linha = await aoVivo.rolagem(d, Object.assign({ quem: pc || null }, mais && mais.secreta != null ? { secreta: !!mais.secreta } : {}));
    return Object.assign({}, r, { linha: linha || null });
  };
  /* (lote 351) A rolagem rápida do mestre (F2): uma linha só. "60 10" (atributo e fixa), "60" (sem fixa), "60/10",
     "2d6+3", "d100", "20" com d na frente… e "> 40" no fim compara. opt: { titulo, secreta, quem }.
     Sem mesa aberta, rola e só devolve (não grava). → { ok, total, veredito, passou, resumo, titulo, linha } ou { erro } */
  aoVivo.lerRapida = texto => {
    let t = String(texto == null ? '' : texto).trim().replace(/^\/+/, '');
    if (!t) return { type: 'erro', message: 'Escreva o que rolar. Ex.: 60 10 ou d100.' };
    // (lote 371) "t 4d20 > 10" (ou "teste ..."): a contagem, cada dado é um teste — aqui a vírgula separa os grupos
    if (/^(t|teste|testes)\s/i.test(t)) { const c = D().command('/' + t); return c.type === 'erro' ? { type: 'erro', message: String(c.message).replace(/\/(t|teste|testes) /g, 't ') } : c; }
    // (lote 543) com ord, ou várias fixas: o comando inteiro, como no chat
    if (/(^|\s)ord/i.test(t) || /\d\s*x\s*\d/i.test(t)) { const u = t.replace(/^(r|rolar|roll|f|fixa)\s+/i, ''); return D().command((/(^|[^a-z])\d*d\s*\d/i.test(u.split(/[<>=≥≤]/)[0]) ? '/r ' : '/f ') + u); }
    t = t.replace(/,/g, ' ');
    if (/^[a-z]+\s/i.test(t) && !/^\d*d\d/i.test(t)) t = t.replace(/^[a-z]+\s+/i, '');      // "f 60 10", "r 2d6" (o comando escrito à mão)
    const temD = /\d*d\s*\d/i.test(t.split(/[<>=≥≤]/)[0]);
    const c = temD ? D().command('/r ' + t) : D().command('/f ' + t.replace(/\s*\/\s*/, ' '));
    // as mensagens do chat falam em "/f" e "/r": aqui, o jeito de escrever da caixa
    if (c.type === 'erro') return { type: 'erro', message: String(c.message).replace(/Escreva algo como[^.]*\.?/g, '').replace(/O \/[a-z]+ /g, 'A rolagem ').replace(/\/[a-z]+ ?/g, '').trim() + ' Ex.: 60 10, d100 ou 60 10 > 40.' };
    return c;
  };
  aoVivo.rolarRapida = async (texto, opt = {}) => {
    const [cmd, tit] = comTitulo(texto, true);      // (lote 374) "2d6+3: Gêmeos"
    const c = aoVivo.lerRapida(cmd);
    if (c.type === 'erro') return { erro: c.message };
    let d;
    const titulo = String(opt.titulo || tit || '').trim().slice(0, 120);
    if (c.type === 'dados') {
      const r = D().rollExpr(c.expr, c.ord);
      if (!r.ok) return { erro: r.error };
      d = deResultado('dados', titulo, { mode: 'dados', ord: r.ord, expr: r.expr, terms: r.terms, total: r.total }, c.check);
    } else if (c.type === 'fixas') {      // (lote 543)
      const r = D().rollFixas(c.lista, c.ord);
      if (!r.ok) return { erro: r.error };
      d = deFixas(titulo, r);
    } else if (c.type === 'conta') {      // (lote 371) "t 4d20 > 10": cada dado é um teste
      const r = D().rollConta(c.grupos, c.ord);
      if (!r.ok) return { erro: r.error };
      d = deConta(titulo, r);
    } else if (c.type === 'fixa') {
      const r = D().rollFixa(c.atributo, c.fixa);
      if (!r.ok) return { erro: r.error };
      d = deResultado('fixa', titulo, { mode: 'fixa', atributo: r.atributo, fixa: r.fixa, dieValue: r.dieValue, total: r.total }, c.check);
    } else return { erro: 'Não entendi. Escreva algo como 60 10, d100 ou 2d6+3 > 7.' };
    let linha = null;
    if (mesas.atual) linha = await aoVivo.rolagem(d, { quem: opt.quem || null, secreta: !!opt.secreta });
    return { ok: true, total: d.total, veredito: d.veredito, passou: d.passou, resumo: d.resumo, titulo, linha };
  };
  // (lote 351) uma tabela de eventos do Rolador sorteada pela rolagem rápida: { name, text }
  aoVivo.rolarTabelaRapida = async (tab, opt = {}) => {
    const r = D().rollTable(tab);
    if (!r.ok) return { erro: r.error };
    const d = { k: 'tabela', titulo: String(tab.name || 'Tabela').slice(0, 120), total: null, resumo: String(r.itemText).slice(0, 600), veredito: null, passou: null };
    let linha = null;
    if (mesas.atual) linha = await aoVivo.rolagem(d, { quem: null, secreta: !!opt.secreta });
    return { ok: true, total: null, item: r.itemText, n: r.itemIndex, de: r.itemCount, titulo: d.titulo, resumo: d.resumo, linha };
  };
  aoVivo.rolarIniciativa = async (pc, bonus, mais) => {
    const mr = Math.max(-999, Math.min(999, Math.round(Number(mais && mais.res) || 0)));
    const b = Math.max(-99, Math.min(99, Math.round(Number(bonus) || 0))), dado = D().randInt(20), total = dado + b + mr;
    const d = comDd({ k: 'iniciativa', titulo: ('Iniciativa · ' + ((pc && pc.nome) || '?')).slice(0, 120), total, resumo: '1d20 (' + dado + ')' + (b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : '') + (mr ? ' · ' + (mr > 0 ? '+' : '−') + Math.abs(mr) + ' no resultado' : ''), veredito: null, passou: null }, [[20, dado]]);
    if (pc && pc.id) d.sis = { t: 'ini', c: String(pc.id).slice(0, 64), v: total, d: dado, b: b + mr };
    await aoVivo.rolagem(d, { quem: pc || null });
    return { ok: true, total, d: dado, bonus: b, mr };
  };

  /* ---- o pedido de defesa (o "ataque com defesa" das Cenas) ----
     O mestre pede, pela janela do ataque, que os jogadores rolem a defesa dos personagens deles. O pedido é uma linha
     da mesa ao vivo (dados.k = 'pedido', dados.pd = { rot: nome do ataque, defs: chaves das defesas que se somam,
     alvos: [{ c: id do personagem, n: nome }], fim? }). Cada jogador responde pelo cartão do pedido: a casca dele
     soma as defesas da própria ficha, rola com a regra da fixa e escreve uma rolagem comum com o recado
     sis = { t: 'rd', p: id da linha do pedido, c, v: total, a: defesa, f: fixa, d: dado }. O valor da defesa não
     viaja no pedido: cada um calcula o seu. Quando o mestre aplica ou cancela, o pedido ganha pd.fim; sem isso, ele
     expira sozinho em 10 minutos. Quem confere a resposta (de quem é, se cabe na defesa) é a janela do mestre.
     A rolagem geral das Cenas (lote 6, Shift+F) é o mesmo pedido com um atributo no lugar das defesas:
     pd = { rot, atr: chave do atributo (FOR, PER, DFF…), alvos }, e a resposta leva sis.t = 'ra'. */
  const PEDIDO_MS = 10 * 60 * 1000;
  const chavesDeDefesa = () => { const R = TC.rules; return R && R.DEFESAS && R.CHAVES_ESP ? R.DEFESAS.map(x => x.k).concat(R.CHAVES_ESP) : []; };
  // "Física + Fogo", na ordem da ficha
  aoVivo.nomeDasDefesas = chaves => {
    const R = TC.rules, quer = new Set(Array.isArray(chaves) ? chaves : []);
    if (!R || !R.DEFESAS || !R.DEFESAS_ESP) return '';
    return R.DEFESAS.filter(x => quer.has(x.k)).map(x => String(x.nome).replace(/^Defesa\s+/i, '')).concat(R.DEFESAS_ESP.filter(x => quer.has(x.k)).map(x => x.nome)).join(' + ');
  };
  // o nome do que um pedido pede: "Física + Fogo" (defesa) ou "Percepção" (rolagem geral)
  aoVivo.nomeDoAtributo = k => { const R = TC.rules; return (R && R.NOMES && typeof k === 'string' && R.NOMES[k]) || ''; };
  aoVivo.nomeDoPedido = pd => (pd && typeof pd.ct === 'string' ? 'o teste ' + pd.ct : pd && typeof pd.atr === 'string' ? aoVivo.nomeDoAtributo(pd.atr) : aoVivo.nomeDasDefesas(pd && pd.defs));      // (lote 371: pd.ct, o teste de dados)
  const chavesRolaveis = () => { const R = TC.rules; return R && Array.isArray(R.CHAVES_BONUS) ? R.CHAVES_BONUS : []; };
  const curto = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const alvosLimpos = d => {
    const alvos = [];
    for (const x of (d && Array.isArray(d.alvos) ? d.alvos : [])) {
      if (alvos.length >= 40 || !x || typeof x.c !== 'string' || !x.c || x.c.length > 64 || alvos.some(y => y.c === x.c)) continue;
      alvos.push(Object.assign({ c: x.c, n: curto(x.n, 60) || '?' }, x.v === 1 || x.v === -1 || x.v === 2 ? { v: x.v } : {}));      // (lote 349) v: a vantagem que o mestre marcou
    }
    return alvos;
  };
  // A rolagem geral: o mestre pede que os jogadores rolem o mesmo atributo (cada um pela própria ficha).
  aoVivo.pedirRolagem = async d => {
    const a = mesas.atual;
    if (!a) throw new Error('Abra uma mesa primeiro.');
    if (a.papel !== 'mestre') throw new Error('Só o mestre pede a rolagem.');
    const atr = d && typeof d.atr === 'string' && chavesRolaveis().includes(d.atr) ? d.atr : null, alvos = alvosLimpos(d);
    if (!atr || !alvos.length) throw new Error('O pedido veio vazio: escolha o atributo e quem rola.');
    const rot = curto(d.rot, 40), nome = aoVivo.nomeDoAtributo(atr);
    const dados = { k: 'pedido', titulo: 'Rolem ' + nome + (rot ? ' · ' + rot : ''), total: null, resumo: (nome + '. Para: ' + alvos.map(x => x.n).join(', ') + '.').slice(0, 600), veredito: null, passou: null, pd: { rot, atr, alvos } };
    return gravar('rolagem', dados, { origem: 'cena', quem: null, secreta: false });
  };
  /* (lote 371) O pedido de um teste de dados (o /t): cada jogador rola os mesmos dados, e cada dado é um teste. ct: o texto
     do teste ("4d20 > 10" ou "5d20 > 10, 6d20 > 8"); o jogador só rola (os dados, o bônus e o alvo vêm do mestre). */
  const lerTeste = ct => { const c = D().command('/t ' + String(ct == null ? '' : ct)); return c.type === 'conta' ? c : null; };
  const textoDoTeste = c => c.grupos.map(g => g.expr.replace(/\s+/g, '') + ' ' + g.check.op + ' ' + g.check.target).join(', ');
  aoVivo.pedirTeste = async d => {
    const a = mesas.atual;
    if (!a) throw new Error('Abra uma mesa primeiro.');
    if (a.papel !== 'mestre') throw new Error('Só o mestre pede o teste.');
    const c = lerTeste(d && d.ct), alvos = alvosLimpos(d);
    if (!c) { const e = D().command('/t ' + String((d && d.ct) || '')); throw new Error(e.type === 'erro' ? String(e.message).replace(/\/t /g, '') : 'Escreva o teste, como 4d20 > 10.'); }
    if (!alvos.length) throw new Error('O pedido veio vazio: escolha quem rola.');
    const ct = textoDoTeste(c).slice(0, 200), rot = curto(d.rot, 40);
    const dados = { k: 'pedido', titulo: 'Rolem o teste ' + ct + (rot ? ' · ' + rot : ''), total: null, resumo: ('Teste ' + ct + ' (cada dado é um teste). Para: ' + alvos.map(x => x.n).join(', ') + '.').slice(0, 600), veredito: null, passou: null, pd: { rot, ct, alvos } };
    return gravar('rolagem', dados, { origem: d && d.origem === 'mesa' ? 'mesa' : 'cena', quem: null, secreta: false });
  };
  /* O jogador (ou o mestre, por um personagem) rola o teste pedido: o recado vai com sis.t = 'rt' — v: quantos passaram,
     f: quantos falharam. */
  aoVivo.responderTeste = async (l, charId) => {
    const a = mesas.atual;
    if (!a || !conta.usuario) throw new Error('Abra uma mesa primeiro.');
    const est = aoVivo.estadoDoPedido(l);
    if (est !== 'aberto') throw new Error(est === 'expirado' ? 'Este pedido já expirou.' : 'Este pedido já foi encerrado.');
    const pd = l.dados.pd, alvo = pd.alvos.find(x => x && x.c === charId), pc = linhasPcs().find(x => x.id === charId);
    if (typeof pd.ct !== 'string') throw new Error('Este pedido não é um teste de dados.');
    if (!alvo || !pc) throw new Error('Esse personagem não está neste pedido.');
    if (!(a.papel === 'mestre' || pc.dono_id === conta.usuario.id)) throw new Error('Esse personagem não é seu.');
    const c = lerTeste(pd.ct); if (!c) throw new Error('O teste deste pedido veio errado.');
    const r = D().rollConta(c.grupos); if (!r.ok) throw new Error(r.error);
    const dados = deConta(((pc.nome || alvo.n || '?') + ' · Teste ' + pd.ct + (pd.rot ? ' (' + pd.rot + ')' : '')).slice(0, 120), r);
    dados.sis = { t: 'rt', p: l.id, c: charId, v: r.passaram, f: r.falharam };
    await aoVivo.rolagem(dados, { quem: resumoPc(pc), secreta: false, id: 'rd' + resumoCurto(l.id + '|' + charId + '|' + conta.usuario.id), unico: 'Esse teste já foi rolado.' });
    return r;
  };
  aoVivo.pedirDefesa = async d => {
    const a = mesas.atual;
    if (!a) throw new Error('Abra uma mesa primeiro.');
    if (a.papel !== 'mestre') throw new Error('Só o mestre pede a defesa.');
    const validas = chavesDeDefesa(), defs = [], alvos = alvosLimpos(d);
    for (const k of (d && Array.isArray(d.defs) ? d.defs : [])) if (typeof k === 'string' && validas.includes(k) && !defs.includes(k)) defs.push(k);
    if (!defs.length || !alvos.length) throw new Error('O pedido veio vazio: escolha a defesa e quem defende.');
    const rot = curto(d.rot, 40), nome = aoVivo.nomeDasDefesas(defs);
    // (o título e o resumo servem a quem ainda não recarregou o site: lá o pedido aparece como um aviso comum)
    const dados = { k: 'pedido', titulo: 'Rolem a defesa' + (rot ? ' · ' + rot : ''), total: null, resumo: ('Defesa ' + nome + '. Para: ' + alvos.map(x => x.n).join(', ') + '.').slice(0, 600), veredito: null, passou: null, pd: { rot, defs, alvos } };
    return gravar('rolagem', dados, { origem: 'cena', quem: null, secreta: false });
  };
  // 'aberto' | 'aplicado' | 'cancelado' | 'expirado' (ou null, se a linha não é um pedido)
  aoVivo.estadoDoPedido = l => {
    const pd = l && l.dados && l.dados.k === 'pedido' ? l.dados.pd : null;
    if (!pd || typeof pd !== 'object' || !Array.isArray(pd.alvos) || !(Array.isArray(pd.defs) || (typeof pd.atr === 'string' && pd.atr) || (typeof pd.ct === 'string' && pd.ct))) return null;
    if (pd.fim === 'aplicado' || pd.fim === 'cancelado') return pd.fim;
    const t = Date.parse(l.criado_em || '');
    return isFinite(t) && Date.now() + folga - t > PEDIDO_MS ? 'expirado' : 'aberto';
  };
  /* As respostas que já chegaram a um pedido: { idDoPersonagem: linha } — de cada personagem, a primeira rolagem
     escrita pelo dono dele ou pelo mestre. */
  aoVivo.respostasDoPedido = l => {
    const out = {}, a = mesas.atual;
    if (!a || !l) return out;
    const mestres = new Set((a.membros || []).filter(m => m.papel === 'mestre').map(m => m.usuario_id));
    const donos = new Map(linhasPcs().map(p => [p.id, p.dono_id]));
    for (const x of aoVivo.itens) {
      const s = x.dados && x.dados.sis;
      if (!s || (s.t !== 'rd' && s.t !== 'ra' && s.t !== 'rt') || s.p !== l.id || typeof s.c !== 'string' || out[s.c] || x.secreta) continue;
      if (!(mestres.has(x.autor_id) || (donos.get(s.c) && donos.get(s.c) === x.autor_id))) continue;
      out[s.c] = x;
    }
    return out;
  };
  // um identificador curto e estável para "a resposta deste autor, por este personagem, a este pedido"
  function resumoCurto(texto) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < texto.length; i++) { const c = texto.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  /* O jogador (ou o mestre, por um personagem) rola a defesa pedida — ou, num pedido da rolagem geral, o atributo
     pedido (o recado vai com sis.t = 'ra'). `valor` é a soma das defesas do personagem (ou o atributo),
     calculada por quem chama a partir da ficha; `fixa`, quanto fixar. `mais` (lote 6): os bônus só desta defesa —
     { atr: soma na defesa antes de rolar (muda o dado), res: soma no resultado }; vão no recado (sis.ma, sis.mr, e
     sis.b com a defesa sem o bônus), para o mestre ver a conta. Devolve { ok, total, die, dieValue, fixa }. */
  aoVivo.responderDefesa = async (l, charId, valor, fixa, mais) => {
    const a = mesas.atual;
    if (!a || !conta.usuario) throw new Error('Abra uma mesa primeiro.');
    const est = aoVivo.estadoDoPedido(l);
    if (est !== 'aberto') throw new Error(est === 'expirado' ? 'Este pedido já expirou.' : 'Este pedido já foi encerrado.');
    const pd = l.dados.pd, alvo = pd.alvos.find(x => x && x.c === charId), pc = linhasPcs().find(x => x.id === charId);
    if (!alvo || !pc) throw new Error('Esse personagem não está neste pedido.');
    if (!(a.papel === 'mestre' || pc.dono_id === conta.usuario.id)) throw new Error('Esse personagem não é seu.');
    const bm = n => Math.max(-999, Math.min(999, Math.round(Number(n) || 0)));
    const ma = bm(mais && mais.atr), mr = bm(mais && mais.res);
    const base = Math.max(0, Math.round(Number(valor) || 0)), v = Math.max(0, base + ma), f = Math.min(Math.max(0, Math.round(Number(fixa) || 0)), v);
    let r = { ok: true, atributo: v, fixa: f, die: 0, dieValue: 0, total: 0 };
    const vt = mais && vantOk(mais.vant) ? mais.vant : 0;      // (lote 349) com vantagem ou desvantagem
    if (v >= 1) { r = comVant(() => D().rollFixa(v, f), vt); if (!r.ok) throw new Error(r.error); }
    if (mr) r = Object.assign({}, r, { total: r.total + mr }, r.t2 != null ? { t2: r.t2 + mr } : {});
    const geral = typeof pd.atr === 'string', nome = aoVivo.nomeDoPedido(pd), quem = pc.nome || alvo.n || '?';
    const titulo = (geral ? quem + ' · ' + (nome || pd.atr) + (pd.rot ? ' (' + pd.rot + ')' : '') : quem + ' · Defesa' + (nome ? ' (' + nome + ')' : '')).slice(0, 120);
    const x = { mode: 'fixa', atributo: r.atributo, fixa: r.fixa, dieValue: r.dieValue, total: r.total };
    if (ma || mr) Object.assign(x, { base, ma, mr });
    const dados = v >= 1 ? deResultado('fixa', titulo, x)
      : { k: 'fixa', titulo, total: r.total, resumo: (geral ? (nome || 'O atributo') + ' está em 0: nada a rolar' : 'A defesa está em 0: nada a rolar') + D().maisTexto(x), veredito: null, passou: null };
    if (v >= 1) comVantNoResumo(dados, r);
    dados.sis = { t: geral ? 'ra' : 'rd', p: l.id, c: charId, v: r.total, a: r.atributo, f: r.fixa, d: r.dieValue };
    if (r.vant) { dados.sis.vt = r.vant; if (r.t2 != null) dados.sis.t2 = r.t2; }
    if (ma) { dados.sis.ma = ma; dados.sis.b = base; }
    if (mr) dados.sis.mr = mr;
    await aoVivo.rolagem(dados, { quem: resumoPc(pc), secreta: false, id: 'rd' + resumoCurto(l.id + '|' + charId + '|' + conta.usuario.id), unico: geral ? 'Essa rolagem já foi feita.' : 'Essa defesa já foi rolada.' });
    return r;
  };
  aoVivo.responderPedido = aoVivo.responderDefesa;
  // O mestre encerra o pedido: 'aplicado' (o ataque foi aplicado) ou 'cancelado'.
  aoVivo.encerrarPedido = async (id, fim) => {
    const a = mesas.atual;
    if (!a || a.papel !== 'mestre' || typeof id !== 'string' || !id) return null;
    let l = aoVivo.itens.find(x => x.id === id);
    if (!l) { const r = await cliente().from('registro').select('*').eq('mesa_id', a.id).eq('id', id).maybeSingle(); l = r.data || null; }
    if (!l || aoVivo.estadoDoPedido(l) == null || l.dados.pd.fim) return null;
    const dados = Object.assign({}, l.dados, { pd: Object.assign({}, l.dados.pd, { fim: fim === 'aplicado' ? 'aplicado' : 'cancelado' }) });
    const { data, error } = await cliente().from('registro').update({ dados }).eq('mesa_id', a.id).eq('id', id).select().maybeSingle();
    if (error) throw falha(error, 'Não deu para encerrar o pedido agora.');
    if (data) aplicar(data, false, true);
    return data;
  };

  /* Uma linha digitada no chat: fala, ação ou comando (/r, /fixa, /me, /ajuda). Devolve { ok } | { erro } | { ajuda }. */
  /* (lote 371) "/pedir 4d20 > 10 para Dain e Astie" (sem "para", ou "para todos": os personagens dos jogadores): o
     pedido de um teste de dados, que aparece na mesa com o botão de rolar para cada jogador. */
  async function pedirPeloChat(resto) {
    const a = mesas.atual;
    if (!a || a.papel !== 'mestre') return { erro: 'Só o mestre pede um teste.' };
    const m = /^([\s\S]*?)(?:\s+para\s+([\s\S]+))?$/i.exec(String(resto || '').trim());
    const ct = (m && m[1] || '').trim(), quem = (m && m[2] || '').trim();
    if (!ct) return { erro: 'Escreva o teste e para quem. Ex.: /pedir 4d20 > 10 para Dain.' };
    const mestres = new Set((a.membros || []).filter(x => x.papel === 'mestre').map(x => x.usuario_id));
    const jog = linhasPcs().filter(l => l.dono_id && !mestres.has(l.dono_id) && (!l.campanha || !a.campanha || l.campanha === a.campanha));
    let alvos = jog;
    if (quem && !/^tod[oa]s$/i.test(quem)) {
      const nomes = quem.split(/\s*,\s*|\s+e\s+/i).map(x => D().fold(x).trim()).filter(Boolean), falta = [];
      alvos = [];
      for (const n of nomes) { const l = linhasPcs().find(p => D().fold(p.nome || '').startsWith(n)); if (l) { if (!alvos.includes(l)) alvos.push(l); } else falta.push(n); }
      if (falta.length) return { erro: 'Não achei o personagem “' + falta[0] + '”. Escreva o nome como está na ficha.' };
    }
    if (!alvos.length) return { erro: 'Não há personagens de jogadores para pedir o teste.' };
    try { await aoVivo.pedirTeste({ ct, alvos: alvos.map(l => ({ c: l.id, n: l.nome || '?' })), origem: 'mesa' }); return { ok: true }; } catch (e) { return { erro: e.message }; }
  }
  /* (lote 374) O título da rolagem depois de dois-pontos: "/r 2d6+3: Gêmeos", "/f 60 20: Medo", "/t 4d20 > 10: Linhagem"
     (e na rolagem rápida, "2d6+3: Gêmeos"). → [o comando sem o título, o título] */
  function comTitulo(texto, rapida) {
    const t = String(texto == null ? '' : texto);
    if (!rapida && !/^\s*\/(r|rolar|roll|f|fixa|t|teste|testes)\b/i.test(t)) return [t, ''];
    const i = t.indexOf(':');
    if (i < 0) return [t, ''];
    return [t.slice(0, i), t.slice(i + 1).replace(/\s+/g, ' ').trim().slice(0, 80)];
  }
  aoVivo.comTitulo = comTitulo;
  aoVivo.comando = async texto => {
    const pm = /^\/pedir(?:\s+([\s\S]*))?$/i.exec(String(texto == null ? '' : texto).trim());
    if (pm) return pedirPeloChat(pm[1]);
    const [cmd, tit] = comTitulo(texto);
    const c = D().command(cmd);
    if (c.type === 'chat') { if (!c.text) return { ok: true }; await aoVivo.fala(c.text); return { ok: true }; }
    if (c.type === 'me') { await aoVivo.acao(c.text); return { ok: true }; }
    if (c.type === 'ajuda') return { ajuda: D().HELP };
    if (c.type === 'erro') return { erro: c.message };
    if (c.type === 'dados') {
      const r = D().rollExpr(c.expr, c.ord);
      if (!r.ok) return { erro: r.error };
      await aoVivo.rolagem(deResultado('dados', tit, { mode: 'dados', ord: r.ord, expr: r.expr, terms: r.terms, total: r.total }, c.check));
      return { ok: true };
    }
    if (c.type === 'fixas') {      // (lote 543)
      const r = D().rollFixas(c.lista, c.ord);
      if (!r.ok) return { erro: r.error };
      await aoVivo.rolagem(deFixas(tit, r));
      return { ok: true };
    }
    if (c.type === 'conta') {      // (lote 371)
      const r = D().rollConta(c.grupos, c.ord);
      if (!r.ok) return { erro: r.error };
      await aoVivo.rolagem(deConta(tit, r));
      return { ok: true };
    }
    if (c.type === 'fixa') {
      const r = D().rollFixa(c.atributo, c.fixa);
      if (!r.ok) return { erro: r.error };
      await aoVivo.rolagem(deResultado('fixa', tit, { mode: 'fixa', atributo: r.atributo, fixa: r.fixa, dieValue: r.dieValue, total: r.total }, c.check));
      return { ok: true };
    }
    return { erro: 'Não entendi. Escreva /ajuda para ver os comandos.' };
  };
  /* Uma rolagem que veio de um dos sistemas (pela ponte). Cada um manda do seu jeito; aqui vira a linha da mesa. */
  aoVivo.deSistema = async (origem, d) => {
    if (!mesas.atual || !d || typeof d !== 'object') return null;
    let dados = null, opt = { origem };
    if (origem === 'rolador' && d.type === 'roll') {
      const v = d.check && d.total != null ? D().verdict(d.total, d.check) : null;
      dados = { k: d.mode, titulo: String(d.title || '').slice(0, 120), total: d.total == null ? null : d.total, resumo: semTotal(D().summary(d)).slice(0, 600), veredito: v ? v.text : null, passou: v ? v.passed : null, cor: d.color || null };
      comDd(dados, D().diceOf(d));
      opt.id = String(d.id || '').slice(0, 60) || undefined;
      opt.quem = null;                       // o Rolador é a mesa de dados do mestre: sai sem personagem
    } else if (origem === 'ficha') {
      opt.quem = d.pc ? aoVivo.personagem(d.pc) : null;      // a ficha de onde a rolagem saiu
      // (uma disputa diz quem venceu: o veredito vem pronto da ficha; passou = venceu quem rolou, null = empate)
      const vd = typeof d.veredito === 'string' && d.veredito.trim() ? d.veredito.trim().slice(0, 160) : null;
      dados = { k: 'ficha', titulo: String(d.quem || '').slice(0, 120), total: typeof d.total === 'number' ? d.total : null, resumo: String(d.det || '').slice(0, 600), veredito: vd, passou: vd && typeof d.passou === 'boolean' ? d.passou : null };
      comDd(dados, d.dd);                    // os dados que a ficha sorteou, um a um
      comEl(dados, d.el);                    // (lote 90) o dano de elemento da arma, se o atributo é o dela
      opt.id = d.id ? 'f_' + String(d.id).slice(0, 50) : undefined;
    } else if (origem === 'cena' && d.kind === 'iniciativa') {
      const b = Number(d.bonus) || 0;
      dados = { k: 'iniciativa', titulo: 'Iniciativa · ' + String(d.name || '?').slice(0, 80), total: d.total, resumo: '1d20 (' + d.d + ')' + (b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : ''), veredito: null, passou: null };
      comDd(dados, [[20, d.d]]);
      if (d.oculto) opt.secreta = true;      // token que os jogadores não veem: a iniciativa dele fica só com o mestre
      opt.quem = d.char ? aoVivo.personagem(d.char) : null;
    } else if (origem === 'cena' && d.kind === 'atributo') {
      opt.quem = d.char ? aoVivo.personagem(d.char) : null;
      // (ma, mr: os bônus só desta rolagem — no atributo, antes de rolar, e no resultado; base: o atributo sem o bônus)
      dados = { k: 'fixa', titulo: (String(d.name || '?') + ' · ' + String(d.attrNome || d.attr || '')).slice(0, 120), total: d.total, resumo: semTotal(D().summary({ mode: 'fixa', atributo: d.atributo, fixa: d.fixa, dieValue: d.d, total: d.total, base: d.base, ma: d.ma, mr: d.mr })), veredito: null, passou: null };
      // (lote 143) com vantagem ou desvantagem: a rolagem descartada aparece riscada, e o dado dela entra na conta do auditor
      const vt = (d.vant === 1 || d.vant === -1) && Number.isFinite(Number(d.t2)) ? d.vant : 0;
      if (vt) dados.resumo = (dados.resumo + ' · ' + (vt > 0 ? 'vantagem' : 'desvantagem') + ': ' + d.total + ' e ' + [...String(Math.round(Number(d.t2)))].map(c => c + '\u0336').join('')).slice(0, 600);
      else if (d.vant === 2) dados.resumo = (dados.resumo + ' · vantagem e desvantagem: se anularam').slice(0, 600);      // (lote 349)
      comDd(dados, D().diceOf({ mode: 'fixa', atributo: d.atributo, fixa: d.fixa, dieValue: d.d }).concat(vt && Number.isInteger(Number(d.d2)) && d.atributo - d.fixa >= 2 ? [[d.atributo - d.fixa, Number(d.d2)]] : []));
      comEl(dados, d.el);
      if (d.oculto) opt.secreta = true;
      // a rolagem geral, rolada no lugar de um jogador com o pedido em aberto: vale como a resposta dele
      else if (typeof d.pedido === 'string' && d.pedido && typeof d.alvo === 'string' && d.alvo) {
        dados.sis = { t: 'ra', p: d.pedido.slice(0, 64), c: d.alvo.slice(0, 64), v: d.total, a: d.atributo, f: d.fixa, d: d.d };
        opt.secreta = false;
      }
    } else if (origem === 'cena' && d.kind === 'conta') {
      // (lote 371) o teste de dados rolado pelo mestre na rolagem geral (por um NPC, ou no lugar de um jogador do pedido)
      const c = lerTeste(d.ct);
      const g = c && Array.isArray(d.grupos) && d.grupos.length === c.grupos.length ? d : null;
      if (!g) return null;
      const r = { mode: 'conta', grupos: g.grupos, passaram: g.passaram, falharam: g.falharam, total: g.passaram };
      dados = deConta((String(d.name || '?') + ' · Teste ' + textoDoTeste(c) + (d.rot ? ' (' + String(d.rot).slice(0, 40) + ')' : '')).slice(0, 120), r);
      opt.quem = d.char ? aoVivo.personagem(d.char) : null;
      if (d.oculto) opt.secreta = true;
      else if (typeof d.pedido === 'string' && d.pedido && typeof d.alvo === 'string' && d.alvo) { dados.sis = { t: 'rt', p: d.pedido.slice(0, 64), c: d.alvo.slice(0, 64), v: r.passaram, f: r.falharam }; opt.secreta = false; }
    } else if (origem === 'cena' && d.kind === 'disputa') {
      // disputa entre dois tokens: o título, o resumo e o veredito vêm prontos (passou = venceu o primeiro lado; null = empate)
      const vd = typeof d.veredito === 'string' && d.veredito.trim() ? d.veredito.trim().slice(0, 160) : null;
      dados = { k: 'ficha', titulo: String(d.titulo || 'Disputa').slice(0, 120), total: null, resumo: String(d.resumo || '').slice(0, 600), veredito: vd, passou: vd && typeof d.passou === 'boolean' ? d.passou : null };
      comDd(dados, d.dd);
      opt.quem = null;
      if (d.oculto) opt.secreta = true;      // um dos dois lados é um token que os jogadores não veem
    } else if (origem === 'cena' && d.kind === 'defesa') {
      // a defesa que o mestre rolou por um token, num ataque com defesa
      opt.quem = d.char ? aoVivo.personagem(d.char) : null;
      dados = { k: 'fixa', titulo: (String(d.name || '?') + ' · Defesa' + (d.defNome ? ' (' + String(d.defNome) + ')' : '')).slice(0, 120), total: d.total, resumo: semTotal(D().summary({ mode: 'fixa', atributo: d.atributo, fixa: d.fixa, dieValue: d.d, total: d.total })), veredito: null, passou: null };
      comDd(dados, D().diceOf({ mode: 'fixa', atributo: d.atributo, fixa: d.fixa, dieValue: d.d }));
      comVantNoResumo(dados, { vant: d.vant === 1 || d.vant === -1 || d.vant === 2 ? d.vant : 0, total: d.total, t2: Number.isFinite(Number(d.t2)) ? Math.round(Number(d.t2)) : null, d2: Number.isInteger(Number(d.d2)) ? Number(d.d2) : null, die: d.atributo - d.fixa });      // (lote 349)
      if (d.oculto) opt.secreta = true;
      // rolada no lugar de um jogador, com o pedido em aberto: vale como a resposta dele (e todos veem, como veriam a dele)
      else if (typeof d.pedido === 'string' && d.pedido && typeof d.alvo === 'string' && d.alvo) {
        dados.sis = { t: 'rd', p: d.pedido.slice(0, 64), c: d.alvo.slice(0, 64), v: d.total, a: d.atributo, f: d.fixa, d: d.d };
        opt.secreta = false;
      }
    } else if (origem === 'cena' && d.kind === 'uso') {
      // um item da bolsa usado pelo token (poção, bomba…): o título e o resumo vêm prontos da cena
      opt.quem = d.char ? aoVivo.personagem(d.char) : null;
      dados = { k: 'ficha', titulo: String(d.titulo || 'Bolsa').slice(0, 120), total: typeof d.total === 'number' ? d.total : null, resumo: String(d.resumo || '').slice(0, 600), veredito: null, passou: null };
      comDd(dados, d.dd);                    // (uma poção que rola dados)
      if (d.oculto) opt.secreta = true;
    }
    if (!dados) return null;
    return aoVivo.rolagem(dados, opt);
  };

  /* ---------------- dados compartilhados da mesa ---------------- */
  /* Personagens e documentos da mesa aberta. A casca guarda uma cópia na memória, entrega aos sistemas (pela ponte)
     e manda para o banco só os campos que mudaram. O que ainda não subiu continua valendo aqui até subir;
     se a rede cair, tenta de novo sozinho. Cada linha: { id, ...campos, rev }. */
  const TABELAS = {
    personagens: ['nome', 'dono_id', 'vis', 'ordem', 'ficha', 'skills', 'estado', 'campanha', 'conq'],
    documentos: ['dono_id', 'vis', 'dados', 'campanhas', 'para'],
  };
  /* A campanha de um personagem (uma, ou nenhuma: do mundo) e as de um documento (uma lista; vazia: do mundo). Num banco
     de antes das campanhas essas colunas não existem — a linha que chega sem elas não "chegou incompleta". */
  const OPCIONAIS = ['campanha', 'campanhas'];
  // (lote 184) conq: os prêmios das conquistas do jogador (pontos de árvore e títulos). Quem calcula é o banco (0047);
  // nenhum aparelho escreve nela. Num banco de antes da 0047 a coluna não existe.
  // (lote 31) "para": o documento só para algumas pessoas (o handout do Escudo). Num banco de antes da 0025 a coluna não
  // existe; quem grava com ela é só o Escudo, que pergunta antes ao banco (escudo_versao).
  const SEM_FALTA = OPCIONAIS.concat(['para', 'conq']);
  /* Campanha encerrada: as fichas dela e os documentos "dela" (nome@campanha: o acampamento, as missões do grupo) são só
     para consulta — o banco recusa, do mestre também. Aqui a gravação nem sai: quem pediu recebe um aviso e a linha de
     volta, como está, para a tela dele voltar atrás. */
  function trancada(nome, id, l, campos) {
    if (nome === 'personagens') return mesas.encerrada(l ? l.campanha : null) || (campos.campanha != null && mesas.encerrada(campos.campanha));
    const i = String(id).indexOf('@');
    return i > 0 && mesas.encerrada(String(id).slice(i + 1));
  }
  const dados = emissor({ pendentes: 0, erro: null });
  let cols = {};

  /* ---- o estado atual e as skills de um personagem viajam como diferença ----
     O estado (pontos das barras, sobrevida, bolsas, bônus temporários, moedas…) é mexido por mais de uma pessoa ao
     mesmo tempo: o mestre pelo token, o jogador pela ficha. As skills também: o mestre dá pontos enquanto o jogador
     gasta os dele na árvore. Por isso essas duas colunas não sobem inteiras ("o meu por cima do seu"): sobe só o
     que mudou, e o banco junta. O formato é o "JSON Merge Patch" (RFC 7396): objeto se junta chave por chave, null
     apaga a chave, qualquer outro valor (número, texto, lista) troca o que havia. */
  const JUNTAM = ['estado', 'skills'];                 // as colunas de `personagens` que viajam assim
  /* (lote 66) E a ficha, quando o banco já tem a versão de personagem_juntar que aceita a coluna (0035): ao abrir os
     personagens de uma mesa, uma pergunta só, com uma linha que não existe e nenhuma mudança (não mexe em nada). Até a
     resposta chegar — ou com o banco ainda na versão de antes —, a ficha sobe inteira, como sempre. */
  let fichaJunta = null;
  async function sondarFicha(mesa) {
    if (fichaJunta !== null) return;
    try {
      const e = await cliente().rpc('personagem_juntar', { p_mesa: mesa, p_id: '__sonda_ficha__', p_coluna: 'ficha', p_mudas: [] });
      if (e.error && !/Coluna inválida/i.test(String(e.error.message || ''))) return;        // (outro erro, como a rede: pergunta de novo na próxima vez)
      fichaJunta = !e.error;
      if (fichaJunta && !JUNTAM.includes('ficha')) { JUNTAM.push('ficha'); remendo.colunas.push('ficha'); }
    } catch (e) { /* sem rede: pergunta de novo na próxima mesa */ }
  }
  const RPC_JUNTAR = 'personagem_juntar';              // (p_mesa, p_id, p_coluna, p_mudas) → { rev, rev_ant }
  const ehMapa = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const proprio = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const chavesDe = o => Object.keys(o).filter(k => k !== '__proto__');
  const copiar = x => (x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x);
  function igual(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return a == b;           // (sem valor é sem valor: null e "não veio" são a mesma coisa)
    if (typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => igual(x, b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => proprio(b, k) && igual(a[k], b[k]));
  }
  /* O que muda de `base` para `novo` → a mudança, ou null se nada muda. (Sem valor — null ou ausente — é a mesma coisa.) */
  function diferenca(base, novo) {
    const b = ehMapa(base) ? base : {}, n = ehMapa(novo) ? novo : {}, out = {};
    let tem = false;
    for (const k of chavesDe(n)) {
      const vn = n[k], vb = proprio(b, k) ? b[k] : undefined;
      if (vn == null) continue;
      if (ehMapa(vn) && ehMapa(vb)) { const d = diferenca(vb, vn); if (d) { out[k] = d; tem = true; } }
      else if (!igual(vn, vb)) { out[k] = copiar(vn); tem = true; }
    }
    for (const k of chavesDe(b)) if (b[k] != null && (!proprio(n, k) || n[k] == null)) { out[k] = null; tem = true; }
    return tem ? out : null;
  }
  /* `alvo` com a mudança aplicada (um objeto novo; o que recebeu não é alterado). */
  function juntar(alvo, muda) {
    if (!ehMapa(muda)) return muda;
    const out = {};
    if (ehMapa(alvo)) for (const k of chavesDe(alvo)) out[k] = alvo[k];
    for (const k of chavesDe(muda)) {
      if (muda[k] == null) delete out[k];
      else out[k] = juntar(out[k], muda[k]);
    }
    return out;
  }
  /* Duas mudanças seguidas numa só — quando dá. Não dá quando a segunda põe um objeto onde a primeira tinha apagado
     ou posto um valor simples (juntas, deixariam de apagar o que a primeira apagou): aí vão as duas, em ordem. */
  function compor(a, b) {
    const out = {};
    for (const k of chavesDe(a)) out[k] = a[k];
    for (const k of chavesDe(b)) {
      const va = proprio(a, k) ? a[k] : undefined, vb = b[k];
      if (ehMapa(vb) && va !== undefined && !ehMapa(va)) return null;
      if (ehMapa(vb) && ehMapa(va)) { const j = compor(va, vb); if (!j) return null; out[k] = j; }
      else out[k] = vb;
    }
    return out;
  }
  /* Junta em três vias o que duas pessoas fizeram ao mesmo documento, a partir de onde as duas partiram (`base`):
       · o que só uma delas mudou fica como ela deixou;
       · objetos se juntam chave por chave;
       · listas de objetos com `id` (os tokens, os desenhos, as paredes de uma cena…) se juntam objeto por objeto, e
         listas de nomes sem repetição (a ordem das cenas, as condições de um token), nome por nome; a ordem é a de
         quem mexeu na ordem — se as duas mexeram, a daqui —, e o que a outra incluiu entra logo depois do vizinho
         que tinha lá;
       · no resto (número, texto, lista de números ou de pontos), se as duas mexeram, vale o daqui (`meu`).
     "Sem valor" (a chave que saiu, o objeto que foi apagado) é um valor como os outros: quem apagou, apagou. */
  // Uma lista que dá para juntar item por item: de objetos com `id` ('ids') ou de nomes ('nomes'), sem repetição.
  const tipoDaLista = l => (!Array.isArray(l) ? null : !l.length ? 'vazia'
    : l.every(x => typeof x === 'string' && x !== '') ? (new Set(l).size === l.length ? 'nomes' : null)
    : l.every(x => ehMapa(x) && (typeof x.id === 'string' || typeof x.id === 'number') && x.id !== '') ? (new Set(l.map(x => x.id)).size === l.length ? 'ids' : null) : null);
  const chaveDoItem = x => (typeof x === 'string' ? x : x.id);
  function juntar3(base, meu, deles, fundo = 0) {
    if (igual(meu, deles)) return meu;
    if (igual(meu, base)) return deles;
    if (igual(deles, base)) return meu;
    if (fundo < 16 && ehMapa(meu) && ehMapa(deles)) {
      const b = ehMapa(base) ? base : {}, out = {};
      for (const k of new Set([...chavesDe(deles), ...chavesDe(meu)])) {
        const v = juntar3(proprio(b, k) ? b[k] : undefined, proprio(meu, k) ? meu[k] : undefined, proprio(deles, k) ? deles[k] : undefined, fundo + 1);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    const tm = tipoDaLista(meu), td = tipoDaLista(deles), tb = base == null ? 'vazia' : tipoDaLista(base);
    const tipo = tm && td && tb ? [tm, td, tb].find(x => x !== 'vazia') || null : null;
    if (fundo < 16 && tipo && [tm, td, tb].every(x => x === 'vazia' || x === tipo)) {
      const mapa = l => new Map((l || []).map(x => [chaveDoItem(x), x])), B = mapa(base), M = mapa(meu), T = mapa(deles), fica = new Map();
      for (const k of new Set([...T.keys(), ...M.keys()])) {
        const v = juntar3(B.get(k), M.get(k), T.get(k), fundo + 1);
        if (v != null) fica.set(k, v);
      }
      // a ordem dos que as três versões têm: mexi nela? então vale a daqui; senão, a de lá
      const comuns = l => (l || []).map(chaveDoItem).filter(k => B.has(k) && M.has(k) && T.has(k)).join('\n');
      const guia = comuns(meu) !== comuns(base) || comuns(deles) === comuns(base) ? meu : deles, outra = guia === meu ? deles : meu;
      const ordem = guia.map(chaveDoItem).filter(k => fica.has(k)), tem = new Set(ordem);
      outra.forEach((x, i) => {
        const k = chaveDoItem(x);
        if (!fica.has(k) || tem.has(k)) return;
        let pos = 0;                                          // logo depois do vizinho de antes que ele tinha na outra lista
        for (let n = i - 1; n >= 0; n--) { const q = ordem.indexOf(chaveDoItem(outra[n])); if (q >= 0) { pos = q + 1; break; } }
        ordem.splice(pos, 0, k); tem.add(k);
      });
      return ordem.map(k => fica.get(k));
    }
    return meu;
  }
  const remendo = { diferenca, aplicar: juntar, compor, igual, juntar3, colunas: JUNTAM.slice() };
  /* As filas (c.rems: o que ainda vai subir; c.remsVoo: o que está subindo agora) são por linha e por coluna. */
  const kq = (col, id) => col + '\n' + id;
  const temFila = (c, col, id) => c.rems.has(kq(col, id)) || c.remsVoo.has(kq(col, id));
  const largarFilas = (c, id) => { for (const col of JUNTAM) c.rems.delete(kq(col, id)); };
  // a mudança entra na fila da linha (junta-se à última, quando dá)
  function empilhar(c, id, col, muda) {
    const k = kq(col, id), fila = c.rems.get(k) || [];
    const junto = fila.length ? compor(fila[fila.length - 1], muda) : null;
    if (junto) fila[fila.length - 1] = junto; else fila.push(muda);
    c.rems.set(k, fila);
  }
  // a coluna como veio do banco, com as mudanças daqui que ainda não subiram (as que estão a caminho e as da fila)
  function refazer(c, id, col, doBanco) {
    let e = ehMapa(doBanco) ? doBanco : {};
    for (const m of c.remsVoo.get(kq(col, id)) || []) e = juntar(e, m);
    for (const m of c.rems.get(kq(col, id)) || []) e = juntar(e, m);
    return e;
  }
  /* Os documentos da mesa são escritos pelo mestre e não têm dono. Os documentos com dono que valem: o pedido do
     próprio dono para a cena que está no ar e as cartas dele ao Jornal (é o que o banco deixa um jogador criar), e as
     respostas às cartas dele (escritas por quem mestra o Jornal, com ele como dono, para só ele e o mestre verem). E,
     da Meditação, a prática de um personagem e o que a meditação guardou dele: têm como dono o dono do personagem (o
     banco só deixa o jogador criar a prática de um personagem dele, e o resto é escrito pelas funções da meditação).
     (lote 17) E a caneta do Mapa-múndi: os traços de cada um, com ele como dono, que a mesa inteira vê.
     Qualquer outro documento com dono não é entregue a nenhum sistema. */
  const aceita = (nome, r) => nome !== 'documentos' || r.dono_id == null || r.id === 'cena:pedido:' + r.dono_id
    || (typeof r.id === 'string' && r.id.startsWith('aviso:'))             // (lote 424) os recados com hora marcada (quem escreveu fica de dono)
    || r.id === 'jornal:cartas:' + r.dono_id || r.id === 'jornal:resp:' + r.dono_id
    || r.id === 'mundo:rabisco:' + r.dono_id                       // (lote 17) a caneta de cada um no Mapa-múndi
    || r.id === 'mundo:veicpos:' + r.dono_id                      // (lote 233) onde estão os bonecos de cada um nos veículos
    || r.id === 'terror:jog:' + r.dono_id || r.id === 'terror:so:' + r.dono_id      // (lote 444) o Fita Preta: a ficha de cada jogador e o recado só para ele
    || r.id === 'conq:j:' + r.dono_id                              // (lote 117) as conquistas de cada jogador (só ele e o mestre)
    || r.id === 'bonus:' + r.dono_id                               // (lote 163) os bônus da conta de cada jogador (só ele e o mestre)
    || (typeof r.id === 'string' && (r.id.startsWith('medit:pratica:') || r.id.startsWith('medit:achados:') || r.id.startsWith('medit:palavras:')))     // (lote 45: o dicionário)
    || (typeof r.id === 'string' && r.id.startsWith('fichas:corr:'))       // (lote 37) a corrupção: o dono é o dono do personagem
    || (typeof r.id === 'string' && r.id.startsWith('fichas:tropas:'))     // (lote 40) a tropa: o dono é o dono do personagem
    || (typeof r.id === 'string' && r.id.startsWith('fichas:mis:pc:'))     // (lote 123) as missões da história de um personagem: o dono é o dono dele
    || (typeof r.id === 'string' && r.id.startsWith('acampamento:base:'))   // (lote 125) a casa ou o esconderijo de um personagem: o dono é o jogador dele
    || (typeof r.id === 'string' && r.id.startsWith('fichas:banc:pc:'))     // (lote 142) os minigames que o mestre mandou a um personagem
    || (typeof r.id === 'string' && r.id.startsWith('jogo:') && r.id.endsWith(':' + r.dono_id))   // (lote 167) a parte de cada jogador numa partida dos Jogos de Tabuleiro
    || (typeof r.id === 'string' && r.id.startsWith('quadroj:' + r.dono_id + ':'))   // (lote 143) os quadros de pistas de quem joga (só ele e o mestre)
    || (typeof r.id === 'string' && (r.id.startsWith('notasj:' + r.dono_id + ':') || r.id.startsWith('notasg:')));   // (lote 52) o caderno de quem joga e o do grupo
  function dadosZerar() {
    for (const k in cols) {
      const c = cols[k];
      /* O que ainda não tinha subido sobe agora (a mesa está fechando; o envio segue o caminho dele mesmo assim).
         A linha que já tinha um envio a caminho manda o que mudou depois quando esse envio voltar (uma última volta). */
      c.fechando = true;                                    // (daqui em diante nada é gravado "conferindo a versão": ver enviarComVersao)
      for (const id of [...c.sujos.keys()]) enviarLinha(c, id);
      c.morta = true; for (const t of c.tempo.values()) clearTimeout(t);
    }
    cols = {};
    if (dados.pendentes) { dados.pendentes = 0; dados.emit('pendentes', 0); }
  }
  function contarPendentes() {
    let n = 0;
    for (const k in cols) n += cols[k].sujos.size + cols[k].emVoo.size;
    if (n !== dados.pendentes) { dados.pendentes = n; dados.emit('pendentes', n); }
    if (!n) { clearTimeout(tFila); guardarFila(); }      // (tudo subiu: a fila guardada sai já)
    else agendarFila();
  }
  /* ---- (lote 67) a fila guardada no aparelho ----
     O que ainda não subiu morava só na memória: sem internet, se o celular fechasse a aba (ou o navegador fosse
     encerrado), a mudança se perdia. Agora a fila fica guardada neste navegador (por mesa e por pessoa) enquanto há o
     que subir: cada linha com os campos, o valor deles, a revisão em que a mudança se baseou e, no estado, nas skills e
     na ficha, as mudanças em si. Ao abrir a mesa de novo, o que sobrou volta para a fila — por cima da versão que o
     banco tem agora, sem desfazer o que os outros fizeram: as mudanças do estado se refazem sobre o de lá; um documento
     que confere a versão se junta em três vias; o resto só volta se a linha continua na mesma revisão. */
  /* (Cada aba guarda a fila dela: uma aba não apaga a da outra. A guardada de uma aba que não dá sinal de vida há mais
     de 25 s — fechou — é trazida por quem abrir a mesa e então apagada.) */
  const CHAVE_FILA = 'tinycats:fila:', MAX_FILA = 1500000, ABA = Math.random().toString(36).slice(2, 10);
  let tFila = 0, tVivo = 0;
  const prefixoFila = () => (mesas.atual && conta.usuario ? CHAVE_FILA + mesas.atual.id + ':' + conta.usuario.id + ':' : null);
  const chaveFila = () => { const p = prefixoFila(); return p ? p + ABA : null; };
  function agendarFila() { if (!tFila) tFila = setTimeout(guardarFila, 400); }
  function guardarFila(saindo) {
    tFila = 0;
    const k = chaveFila();
    if (!k) return;
    const fila = {};
    let n = 0;
    for (const nome in cols) {
      const c = cols[nome];
      if (c.morta) continue;
      for (const id of new Set([...c.sujos.keys(), ...c.emVoo.keys()])) {
        if (saindo && c.naSaida.has(id) && !c.sujos.has(id)) continue;     // (foi agora, no envio da saída, com a rede de pé)
        const l = c.linhas.get(id), campos = [...new Set([...(c.sujos.get(id) || []), ...(c.emVoo.get(id) || [])])];
        if (!l && !campos.includes('*')) continue;
        const e = { id, campos, rev: l ? (c.bases.has(id) ? c.bases.get(id).rev : l.rev || 0) : 0, valores: {}, mudas: {} };
        if (l) for (const f of campos.includes('*') ? TABELAS[nome] : campos) if (f in l) e.valores[f] = l[f];
        if (c.bases.has(id) && c.bases.get(id).dados !== undefined) e.base = c.bases.get(id).dados;
        for (const col of JUNTAM) { const f = (c.remsVoo.get(kq(col, id)) || []).concat(c.rems.get(kq(col, id)) || []); if (f.length) e.mudas[col] = f; }
        (fila[nome] = fila[nome] || []).push(e); n++;
      }
    }
    clearTimeout(tVivo);
    if (!n) { guarda.gravar(k, null); return; }
    let txt = '';
    try { txt = JSON.stringify({ v: 1, vivo: Date.now(), fila }); } catch (e) { return; }
    if (txt.length > MAX_FILA) return;                       // (grande demais para guardar: fica só na memória, como antes)
    guarda.gravar(k, txt);
    tVivo = setTimeout(guardarFila, 10000);                  // (o sinal de vida, enquanto há o que subir)
  }
  // ao abrir a coleção: o que tinha ficado sem subir da última vez volta para a fila
  function filasParadas() {
    const p = prefixoFila(), out = [];
    if (!p) return out;
    let ks = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(p) && k !== p + ABA) ks.push(k); } } catch (e) { return out; }
    for (const k of ks) {
      let v = null;
      try { v = JSON.parse(guarda.ler(k) || 'null'); } catch (e) { v = null; }
      if (!v || !v.fila) { guarda.gravar(k, null); continue; }
      if (Date.now() - (Number(v.vivo) || 0) < 25000) continue;         // (a aba ainda está aberta: ela mesma sobe)
      out.push({ k, v });
    }
    return out;
  }
  function restaurarFila(c) {
    let voltou = 0;
    for (const { k, v } of filasParadas()) {
      const lista = Array.isArray(v.fila[c.nome]) ? v.fila[c.nome] : [];
      delete v.fila[c.nome];
      if (Object.keys(v.fila).length) guarda.gravar(k, JSON.stringify(v)); else guarda.gravar(k, null);
      voltou += refazerFila(c, lista);
    }
    if (voltou) dados.emit('voltaram', c.nome, voltou);
    return voltou;
  }
  function refazerFila(c, lista) {
    let voltou = 0;
    for (const e of lista) {
      if (!e || typeof e.id !== 'string' || c.sujos.has(e.id)) continue;
      const l = c.linhas.get(e.id), campos = Array.isArray(e.campos) ? e.campos : [], mesma = l && (l.rev || 0) === (e.rev || 0);
      try {
        if (!l) {
          if (campos.includes('*') && !c.apagadas.has(e.id) && e.valores && Object.keys(e.valores).length) { dadosGravar(c.nome, e.id, e.valores, null); voltou++; }
          continue;
        }
        const campos2 = {}, mudas = {};
        for (const f of campos) {
          if (f === '*' || f === 'apagado') continue;
          if (JUNTAM.includes(f) && e.mudas && Array.isArray(e.mudas[f]) && e.mudas[f].length) { mudas[f] = e.mudas[f].reduce((a, b) => compor(a, b), {}); continue; }
          if (!(f in (e.valores || {}))) continue;
          if (f === 'dados' && c.nome === 'documentos' && !mesma) {
            if (e.base === undefined) continue;               // (sem a base, não dá para juntar sem desfazer o que outro fez)
            campos2.dados = juntar3(e.base, e.valores.dados, l.dados);
            continue;
          }
          if (mesma) campos2[f] = e.valores[f];
        }
        if (campos.includes('apagado') && mesma) { dadosGravar(c.nome, e.id, { apagado: true }, null); voltou++; continue; }
        if (Object.keys(campos2).length || Object.keys(mudas).length) { dadosGravar(c.nome, e.id, campos2, null, Object.keys(mudas).length ? mudas : null, c.nome === 'documentos' ? { cas: true } : null); voltou++; }
      } catch (err) { console.warn('Não deu para trazer de volta uma mudança guardada:', err); }
    }
    return voltou;
  }
  /* Uma linha apagada sai do espelho, e com ela vai a revisão que servia para recusar o que chegasse mais velho. Por
     isso fica anotada a revisão em que ela foi apagada: dali em diante a linha só volta por uma revisão MAIOR que
     essa (alguém a recriou). Uma leitura que saiu do banco antes de a linha ser apagada e chegou depois — a periódica
     que demorou, ou a de uma linha sozinha — não a traz de volta. */
  function enterrar(c, id, rev) { if (rev > (c.apagadas.get(id) || 0)) c.apagadas.set(id, rev); }
  /* ---- (lote 91) a cópia local dos dados da mesa ----
     Abrir ou recarregar o site baixava a mesa inteira (mais de 9 MB na mesa de verdade, dezenas de vezes por dia). Agora
     as linhas ficam guardadas neste navegador (IndexedDB) e a abertura lê só o que mudou. A cópia é só um atalho: o banco
     continua mandando, e qualquer problema com ela cai no download completo, sem aviso nenhum para a pessoa.
       · A chave leva a pessoa, a mesa, a coleção e o "jeito" (cargo, jogando, abas, campanhas: ver meuJeito). Quem muda de
         papel não reaproveita nada. Na auditoria não há cópia.
       · Ao abrir: `carregar` lê o que há depois da revisão guardada e confere a lista inteira do que o banco mostra (só o
         nome e a revisão de cada linha) ANTES de entregar qualquer coisa às telas. O que deixou de ser visível sai, o que
         passou a ser visível ou ficou para trás é lido. Se a conferência falhar, a cópia é descartada e baixa tudo.
       · Só entra na cópia o que é do banco: a linha com mudança daqui ainda por subir (ou que foi mexida aqui e ainda não
         ganhou revisão nova) fica de fora. A fila do que falta subir continua sendo a dela, em localStorage. */
  const COPIA_FORMATO = 1, COPIA_BANCO = 'tinycats-copia', COPIA_PRAZO = 4000, COPIA_MAX_LER = 300;
  const copiaEspera = () => Number(window.TC_COPIA && window.TC_COPIA.espera) || 8000;
  const copia = (() => {
    let conexao = null;
    const faixa = k => IDBKeyRange.bound([k], [k, []]);      // (todas as linhas de uma chave: [k, id])
    const comPrazo = p => { let t = 0; return Promise.race([p, new Promise((_, n) => { t = setTimeout(() => n(new Error('A cópia local não respondeu.')), COPIA_PRAZO); })]).finally(() => clearTimeout(t)); };
    const pedido = r => new Promise((s, n) => { r.onsuccess = () => s(r.result); r.onerror = () => n(r.error); });
    const fim = tx => { const p = new Promise((s, n) => { tx.oncomplete = () => s(); tx.onerror = () => n(tx.error); tx.onabort = () => n(tx.error || new Error('Gravação abortada.')); }); p.catch(() => {}); return p; };
    function abrir() {
      if (conexao) return conexao;
      const p = new Promise((s, n) => {
        const r = indexedDB.open(COPIA_BANCO, 1);            // (sem IndexedDB, ou janela privada: cai no catch de quem chamou)
        r.onupgradeneeded = () => { r.result.createObjectStore('metas', { keyPath: 'chave' }); r.result.createObjectStore('linhas', { keyPath: ['chave', 'id'] }); };
        r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); conexao = null; }; db.onclose = () => { conexao = null; }; s(db); };
        r.onerror = () => n(r.error);
        r.onblocked = () => n(new Error('Cópia local bloqueada.'));
      });
      conexao = p;
      p.catch(() => { if (conexao === p) conexao = null; });
      return p;
    }
    async function db() { return comPrazo(abrir()); }
    // apaga as cópias que `sai(meta)` indicar (sempre as duas partes juntas)
    async function apagarSe(sai) {
      const d = await db(), tx = d.transaction(['metas', 'linhas'], 'readwrite'), acabou = fim(tx);
      const metas = await pedido(tx.objectStore('metas').getAll());
      for (const m of metas) if (sai(m)) { tx.objectStore('metas').delete(m.chave); tx.objectStore('linhas').delete(faixa(m.chave)); }
      await acabou;
    }
    const semErro = p => comPrazo(p).catch(() => { /* sem cópia para apagar, ou sem IndexedDB: nada a fazer */ });
    const api = {
      para(c) {
        const a = mesas.atual, u = conta.usuario;
        if (!a || !u || a.auditoria) return null;
        return { chave: [u.id, c.mesa, c.nome, a.jeito].join('~'), usuario: u.id, cargo: a.cargo, jogando: !!a.jogando, jeito: a.jeito, salvas: new Map(), tocadas: new Map(), tempo: 0, off: false };
      },
      apagarTudo: () => semErro((async () => { const d = await db(), tx = d.transaction(['metas', 'linhas'], 'readwrite'), acabou = fim(tx); tx.objectStore('metas').clear(); tx.objectStore('linhas').clear(); await acabou; })()),
      apagarMesa: (usuario, mesa) => semErro(apagarSe(m => m.usuario === usuario && m.mesa === mesa)),
      soDasMesas: (usuario, mesas_) => semErro(apagarSe(m => m.usuario === usuario && !mesas_.includes(m.mesa))),
      apagar: chave => semErro(apagarSe(m => m.chave === chave)),
      /* Lê a cópia desta coleção, e aproveita para jogar fora o que não pode ficar: a de outra pessoa, e a desta mesa de
         outro cargo ou de outras permissões. (As duas do auxiliar, mestrando e jogando, ficam: ele alterna entre elas.) */
      async ler(q, mesa) {
        const d = await db(), tx = d.transaction(['metas', 'linhas'], 'readwrite'), acabou = fim(tx);
        const metas = await pedido(tx.objectStore('metas').getAll());
        let meta = null, linhas = [];
        for (const m of metas) {
          const fora = m.usuario !== q.usuario || (m.mesa === mesa && m.jeito !== q.jeito && (m.cargo !== q.cargo || m.jogando === q.jogando));
          if (fora) { tx.objectStore('metas').delete(m.chave); tx.objectStore('linhas').delete(faixa(m.chave)); }
          else if (m.chave === q.chave) meta = m;
        }
        if (meta) linhas = await pedido(tx.objectStore('linhas').getAll(faixa(q.chave)));
        await acabou;
        return { meta, linhas };
      },
      /* Tenta abrir a coleção a partir da cópia. Devolve true se ela serviu (c.linhas pronta para as telas); false se é
         para baixar tudo. Nada chega a c.linhas antes de a conferência terminar. */
      async carregar(c) {
        const q = c.copia, nome = c.nome;
        if (!q) return false;
        try {
          const { meta, linhas } = await comPrazo(api.ler(q, c.mesa));
          if (!meta) return false;
          if (meta.formato !== COPIA_FORMATO || !(meta.maxRev > 0) || meta.mesa !== c.mesa || meta.col !== nome || !Array.isArray(linhas)) throw new Error('Cópia de outro formato.');
          const base = new Map(), salvas = new Map(), mortas = new Map();
          for (const x of linhas) {
            if (!x || !x.linha || x.id !== x.linha.id || x.linha.mesa_id !== c.mesa || !(x.linha.rev > 0)) throw new Error('Cópia estragada.');
            base.set(x.id, x.linha); salvas.set(x.id, x.linha.rev);
          }
          const pegar = r => { if (r.apagado) { base.delete(r.id); mortas.set(r.id, r.rev); } else if (aceita(nome, r)) base.set(r.id, r); else base.delete(r.id); };
          // 1) o que mudou depois da revisão guardada (a mesma leitura de dadosBuscar, até o fim)
          let ate = meta.maxRev;
          for (;;) {
            const { data, error } = await cliente().from(nome).select('*').eq('mesa_id', c.mesa).gt('rev', ate).order('rev').limit(1000);
            if (error) throw error;
            for (const r of data) { pegar(r); if (r.rev > ate) ate = r.rev; }
            if (data.length < 1000) break;
          }
          // 2) a conferência: tudo o que o banco me mostra hoje, só o nome e a revisão
          const vistos = new Map();
          let maior = 0;
          for (let ultimo = ''; ;) {                           // (lote 424: em páginas pelo id, e não pela posição: uma linha nova no meio não faz outra ser pulada)
            const { data, error } = await cliente().from(nome).select(nome === 'documentos' ? 'id,rev,apagado,dono_id' : 'id,rev,apagado').eq('mesa_id', c.mesa).gt('id', ultimo).order('id').limit(1000);
            if (error) throw error;
            for (const x of data) { vistos.set(x.id, x); if (x.rev > maior) maior = x.rev; }
            if (data.length < 1000) break;
            ultimo = data[data.length - 1].id;
          }
          if (meta.maxRev > maior) throw new Error('A cópia está à frente do banco.');      // (banco restaurado, ou a última linha que vi sumiu para mim)
          const faltam = [];
          for (const [id, l] of [...base]) {
            const x = vistos.get(id);
            if (!x) { base.delete(id); continue; }             // o mestre escondeu, ou deixou de ser visível: some antes de aparecer
            if (x.apagado) { base.delete(id); mortas.set(id, x.rev); continue; }
            if (x.rev < l.rev) throw new Error('A cópia está à frente do banco.');
            if (x.rev > l.rev) faltam.push(id);
          }
          // 3) o que passou a ser visível, ou que ficou fora de ordem, é lido inteiro. Muita coisa: é mais fácil baixar tudo.
          for (const [id, x] of vistos) {
            if (x.apagado) { if (!mortas.has(id)) mortas.set(id, x.rev); continue; }
            if (!base.has(id) && aceita(nome, x)) faltam.push(id);
          }
          if (faltam.length > COPIA_MAX_LER) throw new Error('Mudou coisa demais.');
          for (let i = 0; i < faltam.length; i += 50) {
            const { data, error } = await cliente().from(nome).select('*').eq('mesa_id', c.mesa).in('id', faltam.slice(i, i + 50));
            if (error) throw error;
            for (const r of data) pegar(r);
          }
          // 4) entrega. O que chegou pelo tempo real durante a abertura, ou foi mexido aqui, vale por cima.
          if (c.morta) return true;
          for (const [id, rev] of mortas) enterrar(c, id, rev);
          for (const [id, l] of base) {
            const enterrada = c.apagadas.get(id);
            if (!c.linhas.has(id) && !(enterrada != null && l.rev <= enterrada) && !c.sujos.has(id) && !c.emVoo.has(id)) c.linhas.set(id, l);
          }
          if (ate > c.maxRev) c.maxRev = ate;
          c.anterior = meta.maxRev;                            // (a primeira busca confere a faixa lida aqui: ver dadosBuscar)
          q.salvas = salvas;
          return true;
        } catch (e) {
          // qualquer falha (sem IndexedDB, janela privada, cópia velha ou estragada, conferência que não deu): baixa tudo
          api.apagar(q.chave);                                 // (sem esperar: com o IndexedDB parado, a pessoa já esperou o prazo)
          q.salvas = new Map();
          return false;
        }
      },
      agendar(c) {
        const q = c.copia;
        if (!q || q.off || q.tempo || c.morta) return;
        q.tempo = setTimeout(() => { q.tempo = 0; api.salvar(c); }, copiaEspera());
      },
      /* Guarda o que mudou desde a última vez. Só o que é do banco; o que está por subir espera a próxima volta. */
      async salvar(c) {
        const q = c.copia;
        if (!q || q.off || c.morta || !conta.usuario || conta.usuario.id !== q.usuario || !mesas.atual || mesas.atual.id !== c.mesa || mesas.atual.jeito !== q.jeito || !c.maxRev) return;
        const ver = () => {
          const poe = [], tira = [];
          let espera = false;
          for (const [id, l] of c.linhas) {
            if (!l.rev || c.sujos.has(id) || c.emVoo.has(id) || c.reler.has(id) || c.relendo.has(id)) { espera = true; continue; }
            if (q.tocadas.has(id)) { if (q.tocadas.get(id) === l.rev) continue; q.tocadas.delete(id); }
            if (q.salvas.get(id) !== l.rev) poe.push(l);
          }
          for (const id of q.salvas.keys()) if (!c.linhas.has(id)) tira.push(id);
          return { poe, tira, espera };
        };
        const antes = ver();
        if (antes.espera) api.agendar(c);
        if (!antes.poe.length && !antes.tira.length && q.gravada === c.maxRev) return;
        try {
          const d = await db();
          if (c.morta || !conta.usuario || conta.usuario.id !== q.usuario) return;
          // (a lista é refeita aqui, sem esperar mais nada: o que ficou por subir nesse meio-tempo não entra)
          const { poe, tira } = ver(), revs = poe.map(l => [l.id, l.rev]), maxRev = c.maxRev;
          const tx = d.transaction(['metas', 'linhas'], 'readwrite'), acabou = fim(tx);
          for (const l of poe) tx.objectStore('linhas').put({ chave: q.chave, id: l.id, linha: l });
          for (const id of tira) tx.objectStore('linhas').delete([q.chave, id]);
          tx.objectStore('metas').put({ chave: q.chave, formato: COPIA_FORMATO, usuario: q.usuario, mesa: c.mesa, col: c.nome, cargo: q.cargo, jogando: q.jogando, jeito: q.jeito, maxRev, salvo: Date.now() });
          await acabou;
          for (const [id, rev] of revs) q.salvas.set(id, rev);
          for (const id of tira) q.salvas.delete(id);
          q.gravada = maxRev;
        } catch (e) {
          // cheio, ou sem IndexedDB: nesta aba não há mais cópia, e a que houver sai (na próxima, baixa tudo)
          q.off = true;
          api.apagar(q.chave);
        }
      },
      salvarTodas() { for (const c of Object.values(cols)) { const q = c.copia; if (q && !c.morta) { clearTimeout(q.tempo); q.tempo = 0; c.pronta.then(() => api.salvar(c), () => {}); } } },
    };
    return api;
  })();
  dados.on('muda', nome => { const c = cols[nome]; if (c) copia.agendar(c); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) copia.salvarTodas(); });
  window.addEventListener('pagehide', () => copia.salvarTodas());
  conta.on('muda', u => { if (!u) copia.apagarTudo(); });      // (a conta saiu em outra aba, ou a sessão acabou)
  conta.pronta.then(u => { if (!u) copia.apagarTudo(); }, () => {});      // (abriu sem conta: a sessão acabou com o site fechado)
  dados.copiaLocal = { formato: COPIA_FORMATO, salvar: () => copia.salvarTodas(), apagarTudo: () => copia.apagarTudo() };
  function abrirCol(nome) {
    if (!TABELAS[nome]) throw new Error('Coleção desconhecida: ' + nome);
    if (!mesas.atual) throw new Error('Abra uma mesa primeiro.');
    if (cols[nome]) return cols[nome];
    // (rems / remsVoo: as mudanças do estado e das skills de cada personagem que ainda vão subir / que estão subindo agora)
    // (reler: as linhas a ler de novo, inteiras, porque outra pessoa mexeu nelas junto com uma gravação daqui)
    // (apagadas: a revisão em que cada linha foi apagada — ver enterrar)
    const c = cols[nome] = { deFora: new Map(), relerRecusada: new Set(), nome, mesa: mesas.atual.id, doMestre: mesas.atual.papel === 'mestre', linhas: new Map(), maxRev: 0, sujos: new Map(), emVoo: new Map(), rems: new Map(), remsVoo: new Map(), reler: new Set(), relendo: new Set(), apagadas: new Map(), naSaida: new Set(), cas: new Set(), bases: new Map(), tempo: new Map(), prazo: new Map(), falhas: 0, morta: false, buscando: false };
    c.copia = copia.para(c);                                           // (lote 91: a cópia local; null na auditoria)
    c.pronta = (async () => {
      if (nome === 'personagens') await sondarFicha(c.mesa);           // (lote 66: antes de qualquer gravação dos personagens)
      if (!(await copia.carregar(c))) {                                 // (sem cópia que sirva: baixa tudo, como sempre)
        /* (lote 424) Em páginas "a partir da última revisão lida", e não "a partir da linha 1000": se alguém grava no meio
           da leitura, a linha vai para o fim da fila e as outras andam uma casa — a que caía bem na emenda não era lida.
           (Passou a importar quando a mesa passou de mil documentos.) As apagadas vêm sem o conteúdo: só se usa a revisão. */
        const ler = async (colunas, apagadas, cada) => {
          for (let ate = -1; ;) {
            const { data, error } = await cliente().from(nome).select(colunas).eq('mesa_id', c.mesa).eq('apagado', apagadas).gt('rev', ate).order('rev').limit(1000);
            if (error) throw falha(error, 'Não deu para ler os dados da mesa.');
            for (const l of data) { if (l.rev > ate) ate = l.rev; cada(l); }
            if (data.length < 1000) return;
          }
        };
        let topo = 0;
        const [mortas] = await Promise.all([
          (async () => { const m = []; await ler('id,rev', true, l => m.push(l)); return m; })(),
          ler('*', false, l => { if (l.rev > topo) topo = l.rev; if (aceita(nome, l) && !c.linhas.has(l.id)) c.linhas.set(l.id, l); }),
        ]);
        /* A marca de "até onde já li" é a das linhas vivas; uma apagada depois disso é lida pela primeira busca. A apagada
           só enterra a linha se for mais nova que a que chegou (apagada e desfeita no meio das duas leituras). */
        for (const l of mortas) { enterrar(c, l.id, l.rev); const v = c.linhas.get(l.id); if (v && !c.sujos.has(l.id) && !c.emVoo.has(l.id) && (v.rev || 0) <= l.rev) c.linhas.delete(l.id); }
        if (topo > c.maxRev) c.maxRev = topo;
      }
      copia.agendar(c);
      // (lote 67) o que tinha ficado sem subir da última vez (a aba fechou sem rede) volta para a fila, um instante depois
      setTimeout(() => { if (cols[nome] === c && !c.morta) restaurarFila(c); }, 0);
      return true;
    })();
    c.pronta.catch(() => { if (cols[nome] === c) delete cols[nome]; });   // falhou: a próxima abertura tenta de novo
    return c;
  }
  /* O aviso em tempo real de uma mudança nem sempre traz a linha inteira: as colunas grandes que NÃO mudaram ficam
     de fora (numa ficha, quem muda só os pontos atuais faz o aviso chegar sem a ficha e sem a árvore), e uma linha
     de mais de 1 MB chega só com as colunas pequenas. Uma linha assim não é aplicada como veio — a ficha apareceria
     em branco na tela, e o que fosse gravado em seguida iria por cima da de verdade: ela é lida inteira do banco.
     (Vale o mesmo, por segurança, se uma coluna que aqui tem conteúdo chegar vazia.) */
  function doTempoReal(nome, p) {
    const r = p && p.new;
    if (!r || !r.id) return;
    const c = cols[nome], l = c ? c.linhas.get(r.id) : null;
    const falta = k => !SEM_FALTA.includes(k) && (r[k] === undefined || (r[k] === null && !!l && l[k] != null));
    if ((p.errors && p.errors.length) || TABELAS[nome].some(falta)) {
      /* (lote 67) As colunas que não vieram são as que não mudaram nesta gravação. Se ela parte da revisão que está
         aqui (rev_ant), o valor delas é o daqui: completa sem ler a linha de novo (cada clique na vida de um personagem
         fazia todos os aparelhos lerem a ficha inteira). */
      const so = !(p.errors && p.errors.length) && l && r.rev_ant != null && Number(r.rev_ant) === (l.rev || 0) && TABELAS[nome].every(k => !falta(k) || (r[k] === undefined && k in l));
      if (!so) { buscarLinha(nome, r.id); return; }
      const n = Object.assign({}, r);
      for (const k of TABELAS[nome]) if (n[k] === undefined && k in l) n[k] = l[k];
      dadosRemoto(nome, n);
      return;
    }
    dadosRemoto(nome, r);
  }
  async function buscarLinha(nome, id) {
    const c = cols[nome];
    if (!c || c.morta) return;
    try {
      const { data, error } = await cliente().from(nome).select('*').eq('mesa_id', c.mesa).eq('id', id).maybeSingle();
      if (!error && data && !c.morta) dadosRemoto(nome, data, 'avulsa');
    } catch (e) { /* sem rede: a leitura periódica traz depois */ }
  }
  /* Uma linha que veio do banco (tempo real ou leitura periódica). `modo`:
       'avulsa'  a linha foi lida sozinha (não numa leitura em ordem de revisão);
       'relida'  idem, e de propósito: vale mesmo estando na revisão que já está aqui (ver relerLinha).
     Uma linha lida sozinha não diz nada sobre as outras: ela não empurra a marca de "até onde já li" (maxRev). Se
     empurrasse, a leitura periódica pularia o que outras linhas ganharam antes dela e este aparelho ainda não leu. */
  function dadosRemoto(nome, r, modo) {
    const c = cols[nome];
    if (!c || c.morta || r.mesa_id !== c.mesa) return;
    if (!modo && r.rev > c.maxRev) c.maxRev = r.rev;
    if (!aceita(nome, r)) return;
    const l = c.linhas.get(r.id), meus = new Set([...(c.sujos.get(r.id) || []), ...(c.emVoo.get(r.id) || [])]);
    if (l && (modo === 'relida' ? l.rev > r.rev : l.rev >= r.rev)) return;
    if (r.apagado) {
      enterrar(c, r.id, r.rev);
      if (meus.has('*')) return;                 // acabei de recriar aqui: a minha versão sobe
      if (l) { c.linhas.delete(r.id); dados.emit('muda', nome, { id: r.id, apagado: true }, 'remota', null); }
      return;
    }
    if (meus.has('apagado')) return;             // apaguei aqui e ainda não subiu
    const foiApagada = c.apagadas.get(r.id);
    if (foiApagada != null) { if (r.rev <= foiApagada) return; c.apagadas.delete(r.id); }      // mais velha que o apagar: não volta
    const n = Object.assign({}, r);
    if (l) for (const k of meus) if (k !== '*' && k in l) n[k] = l[k];
    /* O estado (e as skills) de um personagem não é "o daqui por cima": é o que chegou, com as mudanças daqui que
       ainda não subiram refeitas por cima. Quem mexeu em outra barra, lá, aparece aqui na hora. */
    if (l && nome === 'personagens' && !meus.has('*')) for (const col of JUNTAM) if (meus.has(col) && temFila(c, col, r.id)) n[col] = refazer(c, r.id, col, r[col]);
    c.linhas.set(r.id, n);
    // nada mudou para quem usa a linha (é a volta de algo que já estava aqui): só a revisão anda
    if (l && TABELAS[nome].every(k => igual(n[k], l[k]))) return;
    /* (lote 66) a última revisão desta linha que veio de outra pessoa (ver opt.base). Com uma gravação daqui a caminho, o
       que chega pode ser a volta dela mesma (antes da resposta): não conta. Se era de outra pessoa, a resposta mostra
       (rev_ant) e a linha é relida — aí conta. */
    if (!(c.emVoo.get(r.id) || []).size) c.deFora.set(r.id, n.rev || 0);
    dados.emit('muda', nome, n, 'remota', null);
  }
  /* As duas voltas abaixo esperam a rede no meio do caminho; nesse meio-tempo a mesa pode ser fechada ou trocada
     (e `cols` passa a ser outro). Por isso andam sobre as coleções que existiam quando a volta começou. */
  // (lote 424) `p`: o pulso acabado de ler. A parte que não andou desde a última leitura boa não é lida.
  const PARTE = { documentos: 'd', personagens: 'p' };
  async function dadosBuscar(p) {
    for (const c of Object.values(cols)) {
      const nome = c.nome, topo = p && typeof p === 'object' ? p[PARTE[nome]] : null;
      if (c.morta || c.buscando) continue;
      if (topo != null && topo === c.lido && c.anterior != null && c.anterior >= c.maxRev && !c.reler.size) continue;
      c.buscando = true;
      try {
        await c.pronta;
        const de = c.maxRev;
        const { data, error } = await cliente().from(nome).select('*').eq('mesa_id', c.mesa).gt('rev', de).order('rev').limit(500);
        if (!error && !c.morta) for (const r of data || []) dadosRemoto(nome, r);
        /* Duas gravações feitas no mesmo instante podem aparecer no banco fora de ordem: a de revisão menor fica
           visível depois da de revisão maior, que a leitura anterior já tinha passado. Então a faixa da leitura
           anterior é conferida de novo, só com o nome e a revisão de cada linha; a que estiver à frente da daqui é
           lida inteira. (Só há o que conferir quando algo mudou desde a leitura anterior.) */
        if (!error && !c.morta && c.anterior != null && c.anterior < de) {
          const leve = await cliente().from(nome).select('id,rev,apagado').eq('mesa_id', c.mesa).gt('rev', c.anterior).lte('rev', de).limit(1000);
          if (!leve.error && !c.morta) for (const x of leve.data || []) {
            const l = c.linhas.get(x.id);
            if (l ? (l.rev || 0) < x.rev : !x.apagado && !c.sujos.has(x.id) && !c.emVoo.has(x.id)) buscarLinha(nome, x.id);
          }
        }
        // (500 linhas é o máximo de uma leitura: veio cheia, ainda há o que ler)
        if (!error) { c.anterior = de; if (topo != null && (data || []).length < 500) c.lido = topo; }
        if (!c.morta) for (const id of [...c.reler]) relerLinha(c, id);      // (as que ficaram por reler: sem rede na hora, por exemplo)
      } catch (e) { /* sem rede: a próxima volta tenta de novo */ }
      c.buscando = false;
    }
  }
  /* O que deixou de ser visível para o jogador (o mestre escondeu a ficha, ou passou para outra pessoa) não chega
     como mudança: o banco simplesmente para de mostrar a linha. Então, de tempos em tempos, o jogador confere a lista
     do que ainda pode ver e tira da tela o resto. (O mestre vê tudo: para ele não há o que conferir. O auxiliar, mesmo
     mestrando, pode não ter todas as abas: confere como os jogadores.) */
  let semConferirVivos = false;                          // (lote 201) o banco ainda não tem a função: lista inteira
  async function dadosConferir(p) {
    if (!mesas.atual || mesas.atual.cargo === 'mestre') return;
    for (const c of Object.values(cols)) {
      const nome = c.nome;
      if (c.morta || c.conferindo) continue;
      // (lote 424) esconder uma linha mexe na revisão dela: se nada andou desde a última conferência, não há o que conferir
      const topo = p && typeof p === 'object' ? p[PARTE[nome]] : null;
      if (topo != null && topo === c.conferido) continue;
      c.conferindo = true;
      try {
        await c.pronta;
        const ate = c.maxRev;                                 // o que chegar depois disto ainda não está na lista: fica
        const tirar = id => { c.linhas.delete(id); dados.emit('muda', nome, { id, apagado: true }, 'remota', null); };
        const candidatas = () => [...c.linhas].filter(([id, l]) => !c.sujos.has(id) && !c.emVoo.has(id) && l.rev && l.rev <= ate).map(([id]) => id);
        /* (lote 201) A conferência leve: vão os ids que estão aqui; voltam só os que não são mais visíveis (quase sempre
           nenhum). Num banco sem a função (migração 0049), a lista inteira, como antes. */
        let feito = false;
        if (!semConferirVivos) {
          const ids = candidatas();
          if (!ids.length) feito = true;
          else {
            const { data, error } = await cliente().rpc('conferir_vivos', { p_mesa: c.mesa, p_tabela: nome, p_ids: ids });
            if (!error && Array.isArray(data)) {
              feito = true;
              if (!c.morta) for (const id of data) { const l = c.linhas.get(id); if (l && !c.sujos.has(id) && !c.emVoo.has(id) && l.rev && l.rev <= ate) tirar(id); }
            } else if (error && /conferir_vivos|PGRST202|404/i.test(String(error.message) + String(error.code))) semConferirVivos = true;
          }
        }
        if (!feito) {
          /* (lote 424) em páginas, pelo id: o banco devolve no máximo 1000 linhas por leitura (o limit(5000) não valia), e
             numa mesa com mais de mil documentos os que passavam disso sumiam da tela. Uma página que falha: não tira nada. */
          const vivos = new Set(); let ultimo = '', inteira = false;
          for (;;) {
            const { data, error } = await cliente().from(nome).select('id').eq('mesa_id', c.mesa).eq('apagado', false).gt('id', ultimo).order('id').limit(1000);
            if (error || c.morta) break;
            for (const r of data) vivos.add(r.id);
            if (data.length < 1000) { inteira = true; break; }
            ultimo = data[data.length - 1].id;
          }
          if (inteira && !c.morta) { feito = true; for (const id of candidatas()) if (!vivos.has(id)) tirar(id); }
        }
        if (feito && topo != null) c.conferido = topo;
      } catch (e) { /* sem rede: a próxima volta confere */ }
      c.conferindo = false;
    }
  }
  /* A linha sobe `ms` depois da mudança — ou antes, se já estava marcada para antes. Uma mudança nova nunca adia a
     subida que já estava marcada: com várias pessoas mexendo ao mesmo tempo (as cenas), a espera que recomeçasse a
     cada mudança deixaria a linha parada até todo mundo dar uma pausa. */
  const DOCS_GRANDES = /^arvore:(biblioteca|pacote)(@|$)/;
  // (lote 86) o mapa-múndi e as projeções dele (perto de 300 KB cada, cinco por gesto): no máximo uma gravação a cada 5 s.
  const DOCS_MAPA = /^mundo:(mapa|pub|pubc|hexm|hexp):/;
  function agendar(c, id, ms) {
    const ate = performance.now() + ms, ja = c.prazo.get(id);
    if (c.tempo.has(id) && ja != null && ja <= ate) return;
    clearTimeout(c.tempo.get(id));
    c.prazo.set(id, ate);
    c.tempo.set(id, setTimeout(() => { c.tempo.delete(id); c.prazo.delete(id); enviarLinha(c, id); }, ms));
  }
  /* A linha inteira, como vai para o banco. Um documento escrito pelo mestre vai sempre sem dono: se já existir no
     banco um documento com esse nome e com dono (que nenhum sistema lê), ele volta a ser do mestre. */
  function linhaInteira(c, id, l) {
    const o = { mesa_id: c.mesa, id, apagado: false };
    for (const k of TABELAS[c.nome]) if (l[k] !== undefined) o[k] = l[k];
    if (c.nome === 'documentos' && c.doMestre && o.dono_id === undefined) o.dono_id = null;
    return o;
  }
  /* Uma gravação deu certo e o banco devolveu a revisão nova (rev) e a que a linha tinha logo antes (rev_ant).
     A linha daqui passa a estar na revisão nova (o que chegar de mais antigo que ela já não vale). Mas "tenho tudo
     até aqui" só é verdade se a linha estava, no banco, na revisão que este aparelho conhecia. Se não estava, outra
     pessoa mexeu nela nesse meio-tempo — em outra coluna, ou em outra chave do estado — e o aviso dessa mudança,
     que tem revisão mais antiga que a minha, seria descartado: a linha é lida de novo, inteira. */
  const REV = 'rev,rev_ant';
  const MAX_MUDAS = 200;                       // mudanças de estado num envio só (o banco recusa mais que isso)
  // (certas, em enviarLinha: as respostas que já passaram por aqui — a do estado passa assim que chega)
  function assentar(c, id, d) {
    const agora = c.linhas.get(id);
    if (!agora || !d) return;
    const ant = d.rev_ant == null ? null : Number(d.rev_ant), sabia = agora.rev || 0;
    if (d.rev > sabia) agora.rev = d.rev;
    /* Relê quando: (1) a linha estava em outra revisão quando esta gravação chegou (alguém mexeu antes dela); ou
       (2) já chegou aqui uma revisão mais nova que a desta gravação (alguém mexeu depois dela, enquanto a resposta
       não vinha — e, na tela, o que estava "a caminho" ficou por cima do que o outro fez). */
    if (d.rev < sabia || (ant != null && ant !== sabia)) relerLinha(c, id);
  }
  /* Lê a linha inteira e a aplica mesmo que a revisão seja a que já está aqui (o que está aqui é só o que este
     aparelho gravou; o que veio do banco tem também o que os outros gravaram). Se a leitura sair mais velha que uma
     gravação daqui que chegou depois, lê de novo. Sem rede, fica marcada e a volta periódica tenta outra vez. */
  async function relerLinha(c, id, recusada) {
    if (recusada) c.relerRecusada.add(id);            // (lote 67) a recusada volta ao que o banco tem, mesmo na mesma revisão
    c.reler.add(id);
    if (c.relendo.has(id)) return;                    // (já há uma leitura desta linha a caminho)
    c.relendo.add(id);
    try {
      for (let i = 0; i < 3 && c.reler.has(id) && !c.morta; i++) {
        const r = await cliente().from(c.nome).select('*').eq('mesa_id', c.mesa).eq('id', id).maybeSingle();
        if (r.error) return;
        const l = c.linhas.get(id);
        if (c.relerRecusada.has(id)) {
          c.relerRecusada.delete(id); c.reler.delete(id);
          if (c.morta || c.sujos.has(id) || c.emVoo.has(id)) return;          // (outra mudança daqui já está a caminho)
          if (!r.data) { if (l) { c.linhas.delete(id); dados.emit('muda', c.nome, { id, apagado: true }, 'remota', null); } return; }
          c.linhas.set(id, r.data); dados.emit('muda', c.nome, r.data, 'remota', null); return;
        }
        if (c.morta || !l || !r.data) { c.reler.delete(id); return; }
        if (r.data.rev >= (l.rev || 0)) { c.reler.delete(id); dadosRemoto(c.nome, r.data, 'relida'); return; }
      }
    } catch (e) { /* sem rede: fica marcada para a volta periódica */ } finally { c.relendo.delete(id); }
  }
  async function enviarLinha(c, id, ultima) {
    if ((c.morta && !ultima) || c.emVoo.has(id)) return;
    const campos = c.sujos.get(id);
    if (!campos) return;
    const voando = new Set(campos);                    // os campos que estão a caminho (o que chega do banco não passa por cima deles)
    c.sujos.delete(id); c.emVoo.set(id, voando);
    const l = c.linhas.get(id);
    if (c.nome === 'documentos' && l && !campos.has('*') && campos.has('dados') && c.cas.has(id) && c.bases.has(id) && !c.fechando && !c.morta) { enviarComVersao(c, id, campos, voando, l); return; }
    // as mudanças (do estado, das skills) que vão agora, por coluna (o que passar do limite vai na volta seguinte)
    const indo = {};
    for (const col of JUNTAM) {
      const k = kq(col, id), fila = c.rems.get(k) || [], vai = fila.splice(0, MAX_MUDAS);
      if (fila.length) c.rems.set(k, fila); else c.rems.delete(k);
      if (vai.length) { indo[col] = vai; c.remsVoo.set(k, vai); }
    }
    const tb = () => cliente().from(c.nome), certas = [], subiu = new Set();      // subiu: os campos que já chegaram ao banco
    let r = null;
    try {
      if (!l && campos.has('*')) r = { data: { rev: 0 } };                         // criada e apagada antes de subir: nada a fazer
      else if (!l) r = await tb().update({ apagado: true }).eq('mesa_id', c.mesa).eq('id', id).select(REV).maybeSingle();
      else {
        const inteira = () => linhaInteira(c, id, l);
        if (campos.has('*')) {
          r = await tb().insert(inteira()).select(REV).single();
          if (r.error && r.error.code === '23505') r = await tb().update(inteira()).eq('mesa_id', c.mesa).eq('id', id).select(REV).maybeSingle();
        } else {
          // o estado e as skills vão como mudança (o banco junta), um pedido por coluna; os outros campos, como estão
          const o = {}; for (const k of campos) if (!indo[k]) o[k] = l[k];
          for (const col of JUNTAM) {
            if (!indo[col] || (r && (r.error || !r.data))) continue;       // (um pedido que falhou, ou a linha não existe: para aqui)
            const e = await cliente().rpc(RPC_JUNTAR, { p_mesa: c.mesa, p_id: id, p_coluna: col, p_mudas: indo[col] });
            r = e.error ? { error: e.error } : { data: (Array.isArray(e.data) ? e.data[0] : e.data) || null };
            /* A coluna chegou ao banco. Daqui em diante ela já não está "a caminho": o que vier do banco a traz
               como ficou lá (com o que os outros mexeram), e é essa que vale — mesmo que os outros campos desta
               linha ainda estejam subindo. A linha passa já à revisão dessa gravação. */
            if (!r.error && r.data) { certas.push(r.data); subiu.add(col); c.remsVoo.delete(kq(col, id)); voando.delete(col); if (!c.morta) assentar(c, id, r.data); }
          }
          if ((!r || (!r.error && r.data)) && Object.keys(o).length) r = await tb().update(o).eq('mesa_id', c.mesa).eq('id', id).select(REV).maybeSingle();
          if (!r.error && !r.data) r = await tb().insert(inteira()).select(REV).single();   // a linha não existia no banco
        }
      }
    } catch (e) { r = { error: e }; }
    c.emVoo.delete(id);
    const voltam = {};                                       // por coluna, as mudanças que não chegaram
    for (const col of JUNTAM) { const k = kq(col, id); if (r.error && c.remsVoo.has(k)) voltam[col] = c.remsVoo.get(k); c.remsVoo.delete(k); }
    if (c.morta) { if (!r.error && !ultima && c.sujos.has(id)) enviarLinha(c, id, true); return; }
    if (r.error) {
      // volta para a fila (junto com o que mudou nesse meio-tempo) e tenta de novo, cada vez mais devagar
      const de_novo = c.sujos.get(id) || new Set(); for (const k of campos) if (!subiu.has(k)) de_novo.add(k); c.sujos.set(id, de_novo);
      for (const col in voltam) c.rems.set(kq(col, id), voltam[col].concat(c.rems.get(kq(col, id)) || []));
      const semPermissao = recusaDeVez(r.error);
      dados.erro = erroPt(r.error, 'Não deu para salvar na mesa agora.');
      // não adianta insistir (e não é falha de rede): a linha volta a ser a do banco, e quem usa é avisado
      if (semPermissao) { c.sujos.delete(id); largarFilas(c, id); dados.emit('recusado', c.nome, id, dados.erro); relerLinha(c, id, true); }
      else { c.falhas = Math.min(c.falhas + 1, 6); agendar(c, id, 2000 * Math.pow(2, c.falhas)); }
      dados.emit('erro', dados.erro);
    } else {
      c.falhas = 0; dados.erro = null;
      if (!l && r.data && r.data.rev) enterrar(c, id, r.data.rev);      // (foi um apagar: a linha só volta por uma revisão maior que esta)
      if (!certas.includes(r.data)) assentar(c, id, r.data);
      /* (lote 66) Um documento que confere a versão e mudou de novo enquanto esta gravação ia (a primeira, a que o cria):
         o ponto de partida da próxima é o que acabou de chegar ao banco, não "a revisão de antes, sem conteúdo". */
      { const b = c.bases.get(id); if (l && b && b.dados === undefined && r.data && r.data.rev > b.rev && (campos.has('*') || campos.has('dados'))) c.bases.set(id, { rev: r.data.rev, dados: l.dados }); }
      for (const col of JUNTAM) if (c.rems.has(kq(col, id))) { const s = c.sujos.get(id) || new Set(); s.add(col); c.sujos.set(id, s); }      // sobrou mudança para a volta seguinte
      if (c.sujos.has(id)) agendar(c, id, 300);
    }
    contarPendentes();
  }
  /* Um documento gravado "conferindo a versão": a gravação só vale se ele ainda está, no banco, na revisão de que este
     aparelho partiu. Se outra pessoa gravou antes — o mestre e o mestre auxiliar na mesma cena, no mesmo instante —,
     o que está lá é lido, junta-se a ele o que foi feito aqui (juntar3) e a gravação vai de novo. Sem isso a daqui
     passaria por cima da dela, e o que ela fez sumiria para todos. O sistema recebe o documento juntado como uma
     mudança que veio de fora, e refaz por cima dele o que ainda tiver por salvar. */
  async function enviarComVersao(c, id, campos, voando, l) {
    const tb = () => cliente().from(c.nome), base = c.bases.get(id), o = {};
    for (const k of campos) o[k] = l[k];
    let r = null, erro = null, deles = null;
    try {
      r = await tb().update(o).eq('mesa_id', c.mesa).eq('id', id).eq('rev', base.rev).select(REV).maybeSingle();
      if (r.error) erro = r.error;
      else if (!r.data) {
        // nada mudou no banco: ou o documento não está mais na revisão que este aparelho conhecia, ou não existe
        const la = await tb().select('*').eq('mesa_id', c.mesa).eq('id', id).maybeSingle();
        if (la.error) erro = la.error;
        else if (la.data) deles = la.data;
        else { r = await tb().insert(linhaInteira(c, id, l)).select(REV).single(); if (r.error) erro = r.error; }
      }
    } catch (e) { erro = e; }
    c.emVoo.delete(id);
    if (c.morta) {
      // a mesa fechou enquanto a gravação ia: o que não valeu, e o que mudou depois, vai agora do jeito simples
      if (erro) return;
      if (deles) { const s = c.sujos.get(id) || new Set(); for (const k of campos) s.add(k); c.sujos.set(id, s); }
      if (c.sujos.has(id)) enviarLinha(c, id, true);
      return;
    }
    if (erro) {
      const de_novo = c.sujos.get(id) || new Set(); for (const k of campos) de_novo.add(k); c.sujos.set(id, de_novo);
      const semPermissao = recusaDeVez(erro);
      dados.erro = erroPt(erro, 'Não deu para salvar na mesa agora.');
      if (semPermissao) { c.sujos.delete(id); c.bases.delete(id); dados.emit('recusado', c.nome, id, dados.erro); relerLinha(c, id, true); }
      else { c.falhas = Math.min(c.falhas + 1, 6); agendar(c, id, 2000 * Math.pow(2, c.falhas)); }
      dados.emit('erro', dados.erro);
    } else if (deles) {
      juntarComODeLa(c, id, deles, voando);
    } else {
      c.falhas = 0; dados.erro = null;
      // o que acabou de ser gravado passa a ser o ponto de partida do que este aparelho ainda tem por mandar
      const falta = c.sujos.get(id);
      if (falta && falta.has('dados')) c.bases.set(id, { rev: r.data.rev, dados: o.dados }); else c.bases.delete(id);
      assentar(c, id, r.data);
      if (c.sujos.has(id)) agendar(c, id, 300);
    }
    contarPendentes();
  }
  /* A gravação daqui não valeu: no banco está `deles`, que outra pessoa gravou. O documento daqui passa a ser o dela
     com o que foi feito aqui juntado; se isso muda alguma coisa, é o que vai na gravação seguinte. */
  function juntarComODeLa(c, id, deles, voando) {
    const l = c.linhas.get(id), base = c.bases.get(id), pend = c.sujos.get(id) || new Set();
    if (deles.apagado) {
      // o documento foi apagado por outra pessoa: o que foi feito aqui em cima dele não tem mais onde ficar
      c.sujos.delete(id); c.bases.delete(id); enterrar(c, id, deles.rev);
      if (l) { c.linhas.delete(id); dados.emit('muda', c.nome, { id, apagado: true }, 'remota', null); }
      return;
    }
    if (!l) return;                                          // (apagado aqui nesse meio-tempo: o apagar segue o caminho dele)
    const junto = juntar3(base ? base.dados : undefined, l.dados, deles.dados), n = Object.assign({}, deles, { dados: junto });
    for (const k of new Set([...voando, ...pend])) if (k !== 'dados' && k !== '*' && k !== 'apagado' && k in l) { n[k] = l[k]; pend.add(k); }     // as outras colunas daqui continuam por subir
    c.linhas.set(id, n);
    c.bases.set(id, { rev: deles.rev, dados: deles.dados });
    if (!igual(junto, deles.dados)) pend.add('dados');       // (se o que foi feito aqui já está lá, não há o que regravar)
    if (pend.size) { c.sujos.set(id, pend); agendar(c, id, 60); } else { c.sujos.delete(id); c.bases.delete(id); }
    c.falhas = 0; dados.erro = null;
    dados.juntados = (dados.juntados || 0) + 1;              // (quantas vezes isso aconteceu: para os testes e para quem investigar)
    dados.emit('muda', c.nome, n, 'remota', null);
  }
  /* Grava campos de uma linha (cria se não existir). `de` identifica quem pediu, para não receber o próprio eco.
     O estado e as skills de um personagem entram como mudança: `mudas.estado` / `mudas.skills` (o que quem pediu
     mexeu, contado a partir do que ele tinha em mãos) ou, se a coluna veio inteira em `campos`, o que ela muda na
     que está aqui. */
  function dadosGravar(nome, id, campos, de, mudas, opt) {
    const c = abrirCol(nome);
    let l = c.linhas.get(id);
    if (c.copia) c.copia.tocadas.set(id, l ? l.rev || 0 : 0);   // (lote 91: fica fora da cópia até voltar com revisão nova)
    const suj = c.sujos.get(id) || new Set();
    campos = campos || {};
    // (num banco de antes das campanhas essas colunas não existem: o que viesse nelas faria a gravação inteira falhar)
    if (!mesas.atual.campanhasLigadas && OPCIONAIS.some(k => campos[k] !== undefined)) { campos = Object.assign({}, campos); for (const k of OPCIONAIS) delete campos[k]; }
    if (soOlhando()) {                                       // (lote 27) a auditoria "só olhando": nada é salvo
      dados.emit('recusado', nome, id, MSG_OLHANDO);
      dados.emit('muda', nome, l || { id, apagado: true }, 'remota', null);
      return l || null;
    }
    if (trancada(nome, id, l, campos)) {
      dados.emit('recusado', nome, id, ENCERRADA);
      dados.emit('muda', nome, l || { id, apagado: true }, 'remota', null);
      return l || null;
    }
    /* opt.cas: este documento é gravado conferindo a versão (ver enviarComVersao). O ponto de partida é o documento
       como está aqui antes desta mudança — se já não há outra mudança dele por subir (aí o ponto de partida é o dela). */
    if (nome === 'documentos' && opt && opt.cas && l && !campos.apagado && campos.dados !== undefined) {
      c.cas.add(id);
      const indo = c.emVoo.get(id);
      /* (lote 66) A base que o sistema mandou (o documento em que ele se baseou) vale quando ela é mais velha que a
         última mudança de outra pessoa que chegou aqui: o sistema ainda não tinha aplicado essa mudança (adiou, porque
         alguém digitava ou havia uma janela aberta) e a gravação dele não pode desfazê-la. Senão, como antes: a cópia
         daqui (que só difere da dele pelas gravações dele mesmo). */
      const bs = opt.base && Number.isFinite(opt.base.rev) && opt.base.rev < (c.deFora.get(id) || 0) ? opt.base : null;
      if (bs && (!c.bases.has(id) || c.bases.get(id).rev > bs.rev)) c.bases.set(id, { rev: bs.rev, dados: bs.dados === undefined ? undefined : copiar(bs.dados) });
      if (!c.bases.has(id)) c.bases.set(id, suj.has('dados') || suj.has('*') || (indo && (indo.has('dados') || indo.has('*'))) ? { rev: l.rev || 0, dados: undefined } : { rev: l.rev || 0, dados: l.dados });
    }
    if (campos.apagado) {
      if (!l) return null;
      c.bases.delete(id);
      c.linhas.delete(id); suj.add('apagado'); c.sujos.set(id, suj); largarFilas(c, id);
      dados.emit('muda', nome, { id, apagado: true }, 'local', de);
    } else {
      const nova = !l, comMuda = nome === 'personagens' && !nova;
      if (nova) {
        l = { mesa_id: c.mesa, id, rev: 0, apagado: false }; suj.add('*'); suj.delete('apagado');
        /* O documento novo nasce aqui como vai nascer no banco: de campanha nenhuma — ou, o "nome@campanha", só dela.
           Sem isso a volta da própria gravação (que traz a coluna) pareceria uma mudança feita por outra pessoa. */
        if (nome === 'documentos' && mesas.atual.campanhasLigadas) { const i = String(id).indexOf('@'); l.campanhas = i > 0 ? [String(id).slice(i + 1)] : []; }
      }
      else l = Object.assign({}, l);
      let mudou = nova;
      // (lote 67) o campo igual ao que já está aqui não sobe (nem vira aviso para todos e revisão nova à toa)
      for (const k of TABELAS[nome]) if (campos[k] !== undefined && !(comMuda && JUNTAM.includes(k)) && (nova || suj.has(k) || !igual(l[k], campos[k]))) { l[k] = campos[k]; suj.add(k); mudou = true; }
      if (nome === 'personagens') for (const col of JUNTAM) {
        const m = mudas && ehMapa(mudas[col]) ? copiar(mudas[col]) : comMuda && campos[col] !== undefined ? diferenca(l[col], campos[col]) : null;
        if (m && Object.keys(m).length) {
          l[col] = juntar(l[col], m); suj.add(col); mudou = true;
          if (!suj.has('*')) empilhar(c, id, col, m);       // a linha que ainda vai inteira já leva a coluna como ficou
        }
      }
      if (!mudou) return l;                                 // (igual ao que já estava aqui: nada a gravar)
      c.linhas.set(id, l); c.sujos.set(id, suj);
      dados.emit('muda', nome, l, 'local', de);
    }
    /* opt.pressa: o que os outros esperam ver na hora (a cena no ar, o pedido de um jogador) sobe quase em seguida;
       o resto espera meio segundo, para juntar numa gravação só o que muda em sequência (quem digita, por exemplo). */
    // (lote 35) os documentos grandes (a biblioteca das árvores e o pacote dos jogadores: uns 2,6 MB cada) juntam as
    // mudanças por 2 s: cada gravação deles reescreve a linha inteira no banco e vai para todos
    const grande = nome === 'documentos' && DOCS_GRANDES.test(String(id));
    // (o que nasce ou some vai logo: revelar um mapa aos jogadores, ou esconder, que apaga as projeções)
    const mapa = nome === 'documentos' && DOCS_MAPA.test(String(id)) && !campos.apagado && !suj.has('*');
    const pressa = opt && typeof opt.pressa === 'number' && opt.pressa >= 0 ? Math.min(opt.pressa, 500) : (grande ? 2000 : mapa ? 5000 : 500);
    agendar(c, id, pressa);
    contarPendentes();
    return l;
  }
  const arquivada = l => !!(l && l.ficha && typeof l.ficha === 'object' && l.ficha.arquivo);
  dados.arquivada = arquivada;
  dados.col = nome => {
    const c = abrirCol(nome);
    /* (lote 162) As fichas arquivadas (ficha.arquivo) não entram na lista: nenhum sistema as mostra para escolher, puxar
       ou contar. Quem precisa delas pede (todas({ arquivo: true }): as Fichas, que têm a seção Arquivo, e a ponte, que
       repassa tudo e filtra do lado de lá). Pegar pelo id continua valendo (um token antigo, uma nota). */
    const todas = o => { const l = [...c.linhas.values()]; return nome === 'personagens' && !(o && o.arquivo) ? l.filter(x => !arquivada(x)) : l; };
    return { pronta: c.pronta, todas, pegar: id => c.linhas.get(id) || null, gravar: (id, campos, de, mudas, opt) => dadosGravar(nome, id, campos, de, mudas, opt), apagar: (id, de) => dadosGravar(nome, id, { apagado: true }, de) };
  };
  dados.remendo = remendo;
  /* As barras de uma ficha que não chega a este aparelho: o mestre auxiliar mestrando as Cenas sem a aba Fichas, num
     token ligado a uma ficha escondida dos jogadores. Vão só o valor atual e a sobrevida, por um caminho próprio do
     banco (que confere se quem pede mestra as Cenas e só aceita as barras que a ficha tem). */
  dados.barrasDoToken = async (id, rec, sob, pd) => {
    const a = mesas.atual; if (!a) return null;
    // (as barras especiais — pd — só vão quando há: um banco de antes delas não conhece esse campo)
    const args = { p_mesa: a.id, p_id: String(id), p_rec: rec || {}, p_sob: sob || null };
    if (pd && typeof pd === 'object' && Object.keys(pd).length) args.p_pd = pd;
    const { data, error } = await cliente().rpc('barras_do_token', args);
    if (error) throw falha(error, 'Não deu para levar as barras à ficha agora.');
    return (Array.isArray(data) ? data[0] : data) || null;
  };
  /* Um item da bolsa de um personagem usado em OUTRO, cuja ficha quem usa não pode gravar (a de outro jogador, um NPC à
     mostra): a bolsa perde uma unidade e o outro recebe o efeito, juntos, por um caminho próprio do banco (que confere
     de quem é a bolsa, se o item existe e se o outro está à vista). mudas: { rec, sob, pd, tmp } — ver usar_item_em. */
  dados.usarItemEm = async (de, item, alvo, mudas, volta) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    // (o que esta tela ainda tem para subir dessas duas fichas vai antes: a função do banco parte do que está lá)
    await dados.esvaziar(4000);
    const { data, error } = await cliente().rpc('usar_item_em', { p_mesa: a.id, p_de: String(de), p_item: String(item), p_alvo: String(alvo), p_mudas: mudas || {}, p_volta: !!volta });
    if (error) throw (semEsquemaM(error) ? new Error('O banco desta mesa ainda não tem esta opção: falta aplicar a atualização do banco (o SQL desta versão).') : falha(error, 'Não deu para usar o item agora. Tente de novo.'));
    return data || null;
  };
  /* A Meditação (ver supabase/migrations/0017_meditacao.sql): entrar e sair da meditação, liberar uma tentativa nos
     pilares e tentar uma combinação. Quem confere é o banco (as receitas, o jogador não lê) e é ele que grava quem está
     meditando e o que a meditação guardou do personagem; depois, esses documentos são lidos de novo daqui, para a tela
     não ficar esperando o aviso em tempo real. Os erros que o banco escreve para estas funções já vêm em português. */
  const MEDIT = { entrar: 'meditacao_entrar', liberar: 'meditacao_liberar', tentar: 'meditacao_tentar' };
  dados.meditacao = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    const funcao = MEDIT[op], pc = args && typeof args.pc === 'string' ? args.pc : '';
    if (!funcao || !pc) throw new Error('Pedido desconhecido.');
    const p = { p_mesa: a.id, p_pc: pc };
    if (op === 'entrar') p.p_entrar = !!args.entrar;
    else if (op === 'liberar') p.p_mais = Math.max(-5, Math.min(5, Math.trunc(Number(args.mais)) || 1));
    else p.p_seq = Array.isArray(args.seq) ? args.seq.slice(0, 6).map(String) : [];
    const { data, error } = await cliente().rpc(funcao, p);
    if (error) {
      if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não tem a Meditação: falta aplicar a atualização do banco (o SQL desta versão).');
      // (lote 45) o banco de antes da 0031 não conhece as palavras nos pilares
      if (op === 'tentar' && p.p_seq.some(x => /^w\./.test(x)) && /símbolo que não existe/.test(String(error.message || ''))) throw new Error('O banco desta mesa ainda não aceita palavras nos pilares: falta aplicar a atualização do banco (o SQL 0031).');
      if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
      throw falha(error, 'Não deu certo agora. Tente de novo.');
    }
    // (antes de responder: assim o sistema já tem quem medita e o registro novos quando a resposta chega — sem piscar)
    const reler = [buscarLinha('documentos', 'medit:achados:' + pc)];
    if (op === 'entrar') reler.push(buscarLinha('documentos', 'medit:quem'));
    await Promise.race([Promise.all(reler), new Promise(ok => setTimeout(ok, 3000))]);
    return data || null;
  };
  /* O Clã (ver supabase/migrations/0018_cla.sql): o líder do clã dos jogadores (o dono do personagem no cargo de líder)
     cria, renomeia, move e preenche os outros cargos. Vai ao banco só o que mudou, cargo por cargo
     (args.mudar = { <id>: cargo | null }); quem confere que ele é o líder, e que a árvore continua inteira, é o banco.
     Depois, o que a mesa vê do clã (cla:pub:<id>, montado pelo banco) é lido de novo daqui, antes de responder. */
  dados.cla = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    const cla = args && typeof args.cla === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(args.cla) ? args.cla : '';
    /* (lote 36) As anotações na margem do Bestiário do clã (ver supabase/migrations/0027_livro_do_cla.sql): criar, mudar
       a sua e apagar (a sua; quem mestra o Clã, qualquer uma). Quem assina, e quem pode, é o banco que confere. */
    if (op === 'nota') {
      const pag = args && typeof args.pag === 'string' && /^[A-Za-z0-9_-]{1,61}$/.test(args.pag) ? args.pag : '';
      const qual = args && ['criar', 'mudar', 'apagar'].includes(args.op) ? args.op : '';
      if (!cla || !pag || !qual) throw new Error('Pedido desconhecido.');
      const ok = v => (typeof v === 'string' && v ? v.slice(0, 64) : null);
      const { data, error } = await cliente().rpc('livro_nota', { p_mesa: a.id, p_cla: cla, p_pag: pag, p_op: qual, p_nota: ok(args.nota), p_texto: typeof args.texto === 'string' ? args.texto.slice(0, 500) : null, p_pc: ok(args.pc) });
      if (error) {
        if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não tem o Bestiário do clã: falta aplicar a atualização do banco (o SQL desta versão).');
        if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
        throw falha(error, 'Não deu para anotar agora. Tente de novo.');
      }
      await Promise.race([buscarLinha('documentos', 'cla:lpub:' + cla + ':n:' + pag), new Promise(ok2 => setTimeout(ok2, 3000))]);
      return data || null;
    }
    /* (lote 74) O líder cuida do clã (os recursos, as construções, os membros e o respeito deles: args.partes) e o cofre de
       lapros do clã (args = { pc, qtd, nota }). Quem confere tudo é o banco (ver supabase/migrations/0036). */
    if (op === 'lider' || op === 'cofre') {
      if (!cla) throw new Error('Pedido desconhecido.');
      const r = op === 'lider'
        ? await cliente().rpc('cla_lider', { p_mesa: a.id, p_cla: cla, p_partes: args.partes && typeof args.partes === 'object' ? args.partes : {}, p_txt: String(args.txt || '').slice(0, 200) })
        : await cliente().rpc('cla_cofre_mover', { p_mesa: a.id, p_cla: cla, p_pc: typeof args.pc === 'string' && args.pc ? args.pc.slice(0, 64) : null, p_qtd: Math.trunc(Number(args.qtd) || 0), p_nota: String(args.nota || '').slice(0, 120) });
      if (r.error) {
        if (semEsquemaM(r.error)) throw new Error('O banco desta mesa ainda não tem o cofre do clã: falta aplicar a atualização do banco (o SQL 0036).');
        if (String(r.error.code || '') === 'P0001' && r.error.message) throw new Error(String(r.error.message).slice(0, 300));
        throw falha(r.error, 'Não deu certo agora. Tente de novo.');
      }
      const ler = op === 'lider' ? [buscarLinha('documentos', 'cla:pub:' + cla)] : [buscarLinha('documentos', 'cla:cofre:' + cla), args.pc ? buscarLinha('personagens', String(args.pc)) : null];
      await Promise.race([Promise.all(ler), new Promise(ok => setTimeout(ok, 3000))]);
      return r.data || null;
    }
    const mudar = args && args.mudar && typeof args.mudar === 'object' && !Array.isArray(args.mudar) ? args.mudar : null;
    if (op !== 'cargos' || !cla || !mudar) throw new Error('Pedido desconhecido.');
    const { data, error } = await cliente().rpc('cla_cargos', { p_mesa: a.id, p_cla: cla, p_mudar: mudar, p_txt: String(args.txt || '').slice(0, 200) });
    if (error) {
      if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não tem o Clã: falta aplicar a atualização do banco (o SQL desta versão).');
      if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
      throw falha(error, 'Não deu certo agora. Tente de novo.');
    }
    await Promise.race([buscarLinha('documentos', 'cla:pub:' + cla), new Promise(ok => setTimeout(ok, 3000))]);
    return data || null;
  };
  /* (lote 29) A loja (ver supabase/migrations/0024_bestiario_e_itens.sql): comprar (args = { loja, item, qtd, pc }) e
     desfazer a compra (args = { compra }). Quem confere tudo — o dono, a distância, o estoque, os lapros — é o banco;
     depois, a ficha e a loja são lidas de novo daqui, antes de responder. */
  dados.itens = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    const ok = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(v);
    let r;
    if (op === 'comprar') {
      if (!ok(args.loja) || !ok(args.item) || typeof args.pc !== 'string' || !args.pc) throw new Error('Pedido desconhecido.');
      r = await cliente().rpc('itens_comprar', { p_mesa: a.id, p_loja: args.loja, p_item: args.item, p_qtd: Math.max(1, Math.min(99, Math.round(+args.qtd) || 1)), p_pc: args.pc });
    } else if (op === 'desfazer') {
      if (!ok(args.compra)) throw new Error('Pedido desconhecido.');
      r = await cliente().rpc('itens_desfazer_compra', { p_mesa: a.id, p_compra: args.compra });
    } else throw new Error('Pedido desconhecido.');
    if (r.error) {
      if (semEsquemaM(r.error)) throw new Error('O banco desta mesa ainda não tem a loja: falta aplicar a atualização do banco (o SQL desta versão).');
      if (String(r.error.code || '') === 'P0001' && r.error.message) throw new Error(String(r.error.message).slice(0, 300));
      throw falha(r.error, 'Não deu certo agora. Tente de novo.');
    }
    const reler = [];
    if (args.pc) reler.push(buscarLinha('personagens', args.pc));
    if (args.loja) reler.push(buscarLinha('documentos', 'itens:loja:' + args.loja));
    if (op === 'desfazer') reler.push(buscarLinha('documentos', 'jornal:compras'));
    await Promise.race([Promise.all(reler), new Promise(ok => setTimeout(ok, 3000))]);
    return r.data || null;
  };
  /* (lote 31) O Escudo do mestre (ver supabase/migrations/0025_escudo.sql): 'versao' — o banco tem o Escudo? (1, ou
     o erro de que falta a atualização); 'jogar' — um lance num puzzle entregue (args = { id, op: 'jogar' | 'errar' |
     'acertar', mudas, prova }): quem confere se a pessoa recebeu o puzzle, e a resposta, é o banco. Depois, o
     documento do puzzle é lido de novo daqui (sem esperar o aviso do tempo real). */
  dados.escudo = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    let r;
    if (op === 'versao') r = await cliente().rpc('escudo_versao');
    else if (op === 'jogar') {
      const id = String(args.id || '');
      if (!/^pista:jogo:[A-Za-z0-9_-]{1,40}(@[A-Za-z0-9_-]{1,60})?$/.test(id) || !['jogar', 'errar', 'acertar'].includes(args.op)) throw new Error('Pedido desconhecido.');
      const mudas = args.mudas && typeof args.mudas === 'object' && !Array.isArray(args.mudas) ? args.mudas : {};
      r = await cliente().rpc('pista_jogar', { p_mesa: a.id, p_id: id, p_op: args.op, p_mudas: mudas, p_prova: typeof args.prova === 'string' ? args.prova.slice(0, 600) : null });
      if (!r.error) await Promise.race([buscarLinha('documentos', id), new Promise(ok => setTimeout(ok, 3000))]);
    } else throw new Error('Pedido desconhecido.');
    if (r.error) {
      if (semEsquemaM(r.error)) throw new Error('O banco desta mesa ainda não tem o Escudo do mestre: falta aplicar a atualização do banco (o SQL 0025).');
      if (String(r.error.code || '') === 'P0001' && r.error.message) throw new Error(String(r.error.message).slice(0, 300));
      throw falha(r.error, 'Não deu certo agora. Tente de novo.');
    }
    return r.data == null ? null : r.data;
  };
  /* (lote 27) Onde a ficha está — Ativos, Inativos ou Toldo — mudado por quem joga, nas fichas do grupo dele (ver
     supabase/migrations/0023_lugar_no_grupo.sql: quem confere é o banco). Depois, a ficha é lida de novo daqui. */
  dados.lugar = async (pc, lugar) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    if (typeof pc !== 'string' || !pc || !['ativo', 'inativo', 'toldo'].includes(lugar)) throw new Error('Pedido desconhecido.');
    const { data, error } = await cliente().rpc('lugar_no_grupo', { p_mesa: a.id, p_id: pc, p_lugar: lugar });
    if (error) {
      if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não tem esta opção: falta aplicar a atualização do banco (o SQL desta versão).');
      if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
      throw falha(error, 'Não deu para mudar agora. Tente de novo.');
    }
    await Promise.race([buscarLinha('personagens', pc), new Promise(ok => setTimeout(ok, 3000))]);
    return data || null;
  };
  /* (lote 16) A caixinha do grupo (ver supabase/migrations/0019_caixinha_do_grupo.sql): pôr lapros da ficha na caixinha
     do grupo, ou pegar dela para a ficha — as duas pontas mudam juntas, pelo banco, que confere de quem é a ficha e se
     há lapros que bastem. op 'mover': { camp, grupo, pc, q, nota } (pc nulo: quem mestra, sem ficha); op 'levar':
     { camp, grupo, paraCamp, paraGrupo } (o grupo mudou de nome, ou de campanha). Depois, a caixinha e a ficha são
     lidas de novo daqui, antes de responder. */
  dados.caixa = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    args = args && typeof args === 'object' ? args : {};
    const camp = typeof args.camp === 'string' && args.camp ? args.camp : null, grupo = String(args.grupo || '').slice(0, 120);
    const doc = id => 'fichas:caixa' + (id ? '@' + id : '');
    let res;
    if (op === 'mover') {
      const q = Math.trunc(Number(args.q)), pc = typeof args.pc === 'string' && args.pc ? args.pc : null;
      if (!q) throw new Error('Diga quantos lapros (um número inteiro).');
      await dados.esvaziar(4000);         // (o que esta tela ainda tem para subir da ficha vai antes: o banco parte do que está lá)
      res = await cliente().rpc('caixa_mover', { p_mesa: a.id, p_camp: camp, p_grupo: grupo, p_pc: pc, p_qtd: q, p_nota: String(args.nota || '').slice(0, 120) });
      if (!res.error) await Promise.race([Promise.all([buscarLinha('documentos', doc(camp)), pc ? buscarLinha('personagens', pc) : null]), new Promise(ok => setTimeout(ok, 3000))]);
    } else if (op === 'levar') {
      const para = typeof args.paraCamp === 'string' && args.paraCamp ? args.paraCamp : null;
      res = await cliente().rpc('caixa_levar', { p_mesa: a.id, p_camp: camp, p_grupo: grupo, p_para_camp: para, p_para_grupo: String(args.paraGrupo || '').slice(0, 120) });
      if (!res.error) await Promise.race([Promise.all([buscarLinha('documentos', doc(camp)), para !== camp ? buscarLinha('documentos', doc(para)) : null]), new Promise(ok => setTimeout(ok, 3000))]);
    } else throw new Error('Pedido desconhecido.');
    const { data, error } = res;
    if (error) {
      if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não tem a caixinha do grupo: falta aplicar a atualização do banco (o SQL desta versão).');
      if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
      throw falha(error, 'Não deu certo agora. Tente de novo.');
    }
    return data || null;
  };
  /* (lote 378) Dar um equipamento para outra ficha da mesma campanha (ver supabase/migrations/0052_dar_item.sql). As duas
     fichas mudam juntas, pelo banco; depois são lidas de novo daqui. op 'dar': { de, para, item } → { item, nome, de, para }
     (o id do item na ficha nova e os nomes) · op 'desfazer': { para, item } (só quem deu, em até 10 minutos). */
  dados.darItem = async (op, args) => {
    const a = mesas.atual; if (!a) throw new Error('Abra uma mesa primeiro.');
    args = args && typeof args === 'object' ? args : {};
    const txt = v => String(v == null ? '' : v).slice(0, 80);
    let res, ids;
    await dados.esvaziar(4000);         // (o que esta tela ainda tem para subir das fichas vai antes)
    if (op === 'dar') { ids = [txt(args.de), txt(args.para)]; res = await cliente().rpc('ficha_dar_item', { p_mesa: a.id, p_de: ids[0], p_para: ids[1], p_item: txt(args.item) }); }
    else if (op === 'desfazer') { ids = [txt(args.para)]; res = await cliente().rpc('ficha_desfazer_dar', { p_mesa: a.id, p_para: ids[0], p_item: txt(args.item) }); if (!res.error && res.data && res.data.de) ids.push(String(res.data.de)); }
    else throw new Error('Pedido desconhecido.');
    const { data, error } = res;
    if (error) {
      if (semEsquemaM(error)) throw new Error('O banco desta mesa ainda não sabe dar itens: falta aplicar a atualização do banco (o SQL desta versão).');
      if (String(error.code || '') === 'P0001' && error.message) throw new Error(String(error.message).slice(0, 300));
      throw falha(error, 'Não deu certo agora. Tente de novo.');
    }
    await Promise.race([Promise.all(ids.map(id => buscarLinha('personagens', id))), new Promise(ok => setTimeout(ok, 3000))]);
    // a linha na mesa ao vivo: "✦ Dain Garret deu “Katana de sombras” para Astie" (se a mesa ao vivo não deixa, segue)
    if (op === 'dar' && data && args.avisar !== false) {
      try { await gravar('acao', { texto: 'deu “' + (String(data.nome || '').trim() || 'um item') + '” para ' + (data.para || 'outra ficha') }, { quem: aoVivo.personagem(ids[0]) || { nome: data.de || '' } }); } catch (e) { /* sem aviso */ }
    }
    return data || null;
  };
  /* Manda agora o que está na fila (ao fechar a página, por exemplo). */
  dados.descarregar = () => { for (const k in cols) for (const id of [...cols[k].sujos.keys()]) { clearTimeout(cols[k].tempo.get(id)); cols[k].tempo.delete(id); enviarLinha(cols[k], id); } };
  /* (lote 67) A rede voltou (o navegador avisa, ou o tempo real conectou de novo): o que estava esperando a próxima
     tentativa (até 2 minutos, depois de várias falhas) sobe agora. */
  function voltouARede() { for (const k in cols) cols[k].falhas = 0; dados.descarregar(); }
  window.addEventListener('online', () => { if (mesas.atual) voltouARede(); });
  /* Manda agora e espera subir, até `ms` (antes de fechar ou trocar de mesa, ou de sair da conta). Devolve true se
     subiu tudo. Não trava: se algo não sobe (sem rede, por exemplo), segue depois do prazo. */
  dados.esvaziar = ms => new Promise(ok => {
    const t0 = Date.now();
    dados.descarregar();
    (function olhar() {
      if (!dados.pendentes) return ok(true);
      if (Date.now() - t0 >= (ms || 0)) return ok(false);
      setTimeout(olhar, 80);
    })();
  });
  /* ---- a página está fechando ----
     Um envio comum não sai a tempo: antes de cada um a biblioteca do banco faz uma pequena espera, e a página some
     antes. Aqui o envio é feito à mão, na hora, e marcado para o navegador terminá-lo mesmo depois de a página
     fechar ("keepalive"). O navegador só garante isso para pouco conteúdo (64 KB, somando tudo o que está indo):
     o que não couber segue pelo caminho comum, sem garantia. */
  let pesoNoAr = 0;
  const LIMITE_SAIDA = 60000;
  function enviarNaSaida(c, id) {
    if (c.morta || c.emVoo.has(id) || typeof fetch !== 'function') return false;
    // sem rede, com envios falhando ou com o passe vencido, mandar assim não garante nada: melhor o navegador perguntar
    if (!passe || (passeAte && Date.now() / 1000 > passeAte - 10) || c.falhas > 0 || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
    const campos = c.sujos.get(id);
    if (!campos) return true;
    const l = c.linhas.get(id), filtro = '?mesa_id=eq.' + encodeURIComponent(c.mesa) + '&id=eq.' + encodeURIComponent(id) + '&select=' + REV;
    if (!l && campos.has('*')) { c.sujos.delete(id); largarFilas(c, id); return true; }     // criada e apagada antes de subir: nada a fazer
    const mudas = {};                                                               // por coluna, o que vai como mudança
    for (const col of JUNTAM) { const f = c.rems.get(kq(col, id)); if (f && f.length) mudas[col] = f; }
    if (Object.keys(mudas).some(col => mudas[col].length > MAX_MUDAS)) return false;   // (coisa demais acumulada: segue pelo caminho comum)
    // os pedidos desta linha: um só, ou mais de um quando o estado ou as skills (que vão como mudança) saem com outros campos
    const pedidos = [];
    if (!l) pedidos.push(['PATCH', c.nome + filtro, 'return=representation', { apagado: true }]);
    else if (campos.has('*')) pedidos.push(['POST', c.nome + '?on_conflict=mesa_id,id&select=' + REV, 'resolution=merge-duplicates,return=representation', linhaInteira(c, id, l)]);   // linha nova: cria (ou, se já existir, troca)
    else {
      const o = {}; for (const k of campos) if (!mudas[k]) o[k] = l[k];
      for (const col in mudas) pedidos.push(['POST', 'rpc/' + RPC_JUNTAR, '', { p_mesa: c.mesa, p_id: id, p_coluna: col, p_mudas: mudas[col] }]);
      if (Object.keys(o).length) pedidos.push(['PATCH', c.nome + filtro, 'return=representation', o]);
    }
    let peso = 0;
    try { for (const p of pedidos) { p[3] = JSON.stringify(p[3]); peso += new TextEncoder().encode(p[3]).length; } } catch (e) { return false; }
    if (pesoNoAr + peso > LIMITE_SAIDA) return false;
    let idas;
    try {
      idas = pedidos.map(([metodo, caminho, prefer, texto]) => {
        const headers = { apikey: CFG.chave, Authorization: 'Bearer ' + passe, 'Content-Type': 'application/json' };
        if (prefer) headers.Prefer = prefer;
        return fetch(CFG.url + '/rest/v1/' + caminho, { method: metodo, keepalive: true, body: texto, headers });
      });
    } catch (e) { return false; }
    c.sujos.delete(id); c.emVoo.set(id, campos); c.naSaida.add(id); pesoNoAr += peso;
    for (const col of JUNTAM) { const k = kq(col, id); c.rems.delete(k); if (mudas[col]) c.remsVoo.set(k, mudas[col]); }
    // (o que vem depois só acontece se a página, afinal, não fechou)
    // (null: não chegou · 'ok': chegou, mas a resposta não pôde ser lida · lista: as linhas mudadas, com a revisão)
    Promise.all(idas.map(p => p.then(r => (r.ok ? r.json().then(x => x, () => 'ok') : null), () => null))).then(voltas => {
      pesoNoAr -= peso; c.emVoo.delete(id); c.naSaida.delete(id);
      const iam = {};
      for (const col of JUNTAM) { const k = kq(col, id); if (c.remsVoo.has(k)) iam[col] = c.remsVoo.get(k); c.remsVoo.delete(k); }
      if (c.morta) return;
      if (voltas.some(v => !v)) {
        // algum pedido não chegou: volta tudo para a fila (mandar de novo o que já tinha chegado não muda nada)
        const de_novo = c.sujos.get(id) || new Set(); for (const k of campos) de_novo.add(k); c.sujos.set(id, de_novo);
        for (const col in iam) c.rems.set(kq(col, id), iam[col].concat(c.rems.get(kq(col, id)) || []));
        c.falhas = Math.min(c.falhas + 1, 6); agendar(c, id, 1500);
      } else {
        for (const linhas of voltas) if (Array.isArray(linhas) && linhas[0]) { if (!l) enterrar(c, id, linhas[0].rev); assentar(c, id, linhas[0]); }
        if (voltas.some(v => Array.isArray(v) && !v.length) && l) { const de_novo = c.sujos.get(id) || new Set(); de_novo.add('*'); c.sujos.set(id, de_novo); }   // a linha não existia no banco: vai inteira
        if (c.sujos.has(id)) agendar(c, id, 300);
      }
      contarPendentes();
    });
    return true;
  }
  /* Manda agora tudo o que está na fila, do jeito que sobrevive ao fechamento da página. Devolve quantas linhas
     ficaram sem essa garantia (grandes demais, ou já a caminho pelo envio comum): é quando vale perguntar antes de sair. */
  dados.sair = () => {
    let semGarantia = 0;
    for (const c of Object.values(cols)) {
      for (const id of c.emVoo.keys()) if (!c.naSaida.has(id)) semGarantia++;
      for (const id of [...c.sujos.keys()]) {
        clearTimeout(c.tempo.get(id)); c.tempo.delete(id); c.prazo.delete(id);
        if (c.emVoo.has(id)) continue;                       // (já contada: a parte dela que está indo não tem garantia)
        if (!enviarNaSaida(c, id)) { semGarantia++; enviarLinha(c, id); }
      }
    }
    contarPendentes();
    clearTimeout(tFila); guardarFila(true);                  // (lote 67) a fila guardada fica com o que não foi na saída
    return semGarantia;
  };
  window.addEventListener('pagehide', () => dados.sair());

  /* ---------------- quem fala: o personagem que aparece na mesa ao vivo ---------------- */
  /* Cada pessoa escolhe com que personagem fala (a imagem dele aparece ao lado do nome). O jogador escolhe entre os
     personagens que controla; o mestre, entre todos — ou nenhum (fala como mestre). A escolha fica neste navegador,
     por mesa. Só vale como imagem o que está guardado na pasta desta mesa. */
  const imgBase = () => CFG.url + '/storage/v1/object/public/mesas/';
  aoVivo.imagemValida = u => typeof u === 'string' && u.length < 500 && !!mesas.atual && u.startsWith(imgBase() + mesas.atual.id + '/');
  function linhasPcs() { const c = cols.personagens; return c && !c.morta && mesas.atual && c.mesa === mesas.atual.id ? [...c.linhas.values()] : []; }
  /* (lote 184) o título que o personagem escolheu, entre os que as conquistas do jogador deram (coluna conq) */
  const tituloDe = l => { const t = l && l.ficha && typeof l.ficha.titulo === 'string' ? l.ficha.titulo : ''; const ts = l && l.conq && Array.isArray(l.conq.titulos) ? l.conq.titulos : []; return t && ts.some(x => x && x.v === t) ? t : ''; };
  aoVivo.tituloDe = tituloDe;
  const resumoPc = l => ({ id: l.id, nome: l.nome || 'Sem nome', meu: !!(conta.usuario && l.dono_id === conta.usuario.id), av: l.ficha && aoVivo.imagemValida(l.ficha.img) ? l.ficha.img : null, camp: l.campanha || null, tit: tituloDe(l) || null });
  /* Os personagens com que a pessoa pode falar e rolar: o jogador, os que ele controla; quem mestra, todos. Com
     campanhas, primeiro os da campanha em vista, depois os do mundo, depois os das outras. */
  aoVivo.personagens = () => {
    const a = mesas.atual; if (!a || !conta.usuario) return [];
    const eu = conta.usuario.id, peso = l => (!l.campanha ? 1 : l.campanha === a.campanha ? 0 : 2);
    return linhasPcs().filter(l => a.papel === 'mestre' || l.dono_id === eu).sort((x, y) => (peso(x) - peso(y)) || ((x.ordem || 0) - (y.ordem || 0)) || (x.id < y.id ? -1 : 1)).map(resumoPc);
  };
  aoVivo.personagem = id => { const l = linhasPcs().find(x => x.id === id); return l ? resumoPc(l) : null; };
  // (a escolha é guardada por mesa e por campanha em vista: quem joga em duas campanhas tem um personagem em cada)
  const chaveComo = a => 'tinycats:como:' + a.id + (a.campanha ? '@' + a.campanha : '');
  aoVivo.como = () => {
    const a = mesas.atual; if (!a) return null;
    const esc = guarda.ler(chaveComo(a));
    if (esc === '-') return null;                                   // escolheu falar sem personagem
    const lista = aoVivo.personagens(), p = lista.find(x => x.id === esc);
    if (p) return p;
    return a.papel === 'mestre' ? null : (lista[0] || null);         // o jogador fala com o personagem dele; o mestre, como mestre
  };
  aoVivo.falarComo = id => { const a = mesas.atual; if (!a) return; guarda.gravar(chaveComo(a), id || '-'); aoVivo.emit('como', aoVivo.como()); };
  dados.on('muda', col => { if (col === 'personagens') aoVivo.emit('como', aoVivo.como()); });

  /* ---------------- imagens da mesa ---------------- */
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  const arquivos = {
    /* Envia uma imagem para a pasta da mesa e devolve o endereço público dela. */
    async subir(blob) {
      const a = mesas.atual;
      if (!a) throw new Error('Abra uma mesa primeiro.');
      if (!blob || !EXT[blob.type]) throw new Error('Envie uma imagem JPG, PNG ou WebP.');
      if (blob.size > 40 * 1024 * 1024) throw new Error('A imagem passa de 40 MB. Diminua e tente de novo.');      // (lote 81: antes, 15 MB)
      // o mestre guarda na pasta da mesa; o jogador, na pasta dele dentro dela (o banco só aceita assim)
      const pasta = a.papel === 'mestre' ? a.id : a.id + '/j/' + conta.usuario.id;
      const caminho = pasta + '/' + novoId('img') + '.' + EXT[blob.type];
      const { error } = await cliente().storage.from('mesas').upload(caminho, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
      if (error) throw falha(error, 'Não deu para enviar a imagem agora.');
      return cliente().storage.from('mesas').getPublicUrl(caminho).data.publicUrl;
    },
    /* Apaga uma imagem enviada antes (quando ela é trocada). Se não der, tudo bem: fica só ocupando espaço. */
    async apagar(url) {
      const m = /\/object\/public\/mesas\/(.+)$/.exec(String(url || ''));
      if (!m || !mesas.atual || !m[1].startsWith(mesas.atual.id + '/')) return;
      try { await cliente().storage.from('mesas').remove([decodeURIComponent(m[1])]); } catch (e) { /* fica */ }
    },
  };

  /* Rolagens que vêm do mapa-múndi (encontros sorteados, por exemplo) entram na mesa como as outras. */
  const deSistemaAntes = aoVivo.deSistema;
  aoVivo.deSistema = async (origem, d) => {
    // O Mapa-múndi (encontros sorteados) e o Acampamento (descansos, momentos) mandam um título e um resumo.
    if ((origem === 'mundo' || origem === 'acampamento' || origem === 'escudo' || origem === 'pistas' || origem === 'baralho' || origem === 'jogos' || origem === 'terror') && d && typeof d === 'object' && mesas.atual) {
      const padrao = { mundo: 'Mapa-múndi', acampamento: 'Acampamento', escudo: 'Escudo do mestre', pistas: 'Pistas', baralho: 'Baralho', jogos: 'Jogos de Tabuleiro', terror: 'Fita Preta' }[origem];
      // (o encontro do Mapa-múndi acompanha o "em segredo" do mestre; descanso e momento do Acampamento são da mesa toda)
      const dados = { k: 'tabela', titulo: String(d.titulo || padrao).slice(0, 120), total: null, resumo: String(d.resumo || '').slice(0, 600), veredito: null, passou: null };
      // (lote 457) o Fita Preta manda os dados: os normais e os de Medo, para a mesa ver cada um na sua cor
      if (origem === 'terror' && d.dados && Array.isArray(d.dados.d)) { const um = l => (Array.isArray(l) ? l : []).slice(0, 20).map(v => Math.trunc(+v)).filter(v => v >= 1 && v <= 6); dados.fp = { d: um(d.dados.d), m: um(d.dados.m) }; if (typeof d.dados.ok === 'boolean') dados.fp.ok = d.dados.ok ? 1 : 0; }
      // (lote 29) a bancada: a receita que falhou com condições — quem mestra as Cenas põe no token do personagem
      if (origem === 'acampamento' && typeof d.pc === 'string' && d.pc && Array.isArray(d.conds) && d.conds.length)
        dados.sis = { t: 'bc', c: d.pc.slice(0, 64), cs: d.conds.slice(0, 6).filter(x => x && typeof x.c === 'string').map(x => ({ c: x.c.slice(0, 40), r: Math.max(0, Math.min(99, Math.round(+x.r) || 0)) })) };
      return aoVivo.rolagem(dados, { origem: origem === 'terror' ? 'mesa' : origem, quem: (origem === 'acampamento' || origem === 'baralho' || origem === 'jogos') && typeof d.pc === 'string' && d.pc ? aoVivo.personagem(d.pc) : null, secreta: d.secreta ? true : origem === 'acampamento' || origem === 'pistas' || origem === 'baralho' || origem === 'jogos' || origem === 'terror' ? false : undefined });
    }
    // A Árvore avisa o dono de um personagem que o mestre abriu para ele um caminho trancado (lote 6): uma linha em
    // segredo, endereçada a ele — só os dois a veem.
    if (origem === 'arvore' && d && d.kind === 'abriu' && mesas.atual) {
      const a = mesas.atual;
      if (a.papel !== 'mestre' || !mesas.mestra('arvore') || typeof d.para !== 'string' || !d.para || d.para === conta.usuario.id) return null;
      if (!(a.membros || []).some(m => m.usuario_id === d.para)) return null;
      return aoVivo.rolagem({ k: 'tabela', titulo: String(d.titulo || 'Árvore').slice(0, 120), total: null, resumo: String(d.resumo || '').slice(0, 600), veredito: null, passou: null }, { origem, quem: null, secreta: true, para: d.para });
    }
    // (lote 45) A Meditação avisa o dono de um personagem que o mestre deu a ele uma palavra: uma linha em segredo,
    // endereçada a ele (só os dois a veem). Só o mestre da mesa (a linha endereçada é dele).
    if (origem === 'meditacao' && d && d.kind === 'palavra' && mesas.atual) {
      const a = mesas.atual;
      if (a.papel !== 'mestre' || !mesas.mestra('meditacao') || typeof d.para !== 'string' || !d.para || d.para === conta.usuario.id) return null;
      if (!(a.membros || []).some(m => m.usuario_id === d.para)) return null;
      return aoVivo.rolagem({ k: 'tabela', titulo: String(d.titulo || 'Meditação').slice(0, 120), total: null, resumo: String(d.resumo || '').slice(0, 600), veredito: null, passou: null }, { origem, quem: null, secreta: true, para: d.para });
    }
    // As Cenas também avisam a mesa (o mestre pôs uma cena no ar): só o mestre pode.
    if (origem === 'cena' && d && d.kind === 'aviso' && mesas.atual) {
      if (mesas.atual.papel !== 'mestre') return null;
      return aoVivo.rolagem({ k: 'tabela', titulo: String(d.titulo || 'Cenas').slice(0, 120), total: null, resumo: String(d.resumo || '').slice(0, 600), veredito: null, passou: null }, { origem, quem: null, secreta: false });     // é um aviso para os jogadores: nunca "em segredo"
    }
    return deSistemaAntes(origem, d);
  };

  /* ---------------- (lote 86) o sono: a aba esquecida para de gastar ----------------
     Aba escondida por 10 min: a mesa entra em pausa (aoVivo.pausar) e volta sozinha ao reabrir.
     Aba à vista, sem uso por 1 h: pergunta "Ainda está aí?"; sem resposta em 60 s, entra em pausa.
     Sem uso nenhum por 8 h, em nenhuma aba: sai da conta só neste navegador (a casca, ouvindo 'sair', entrega antes o que
     falta subir; com algo pendente, não sai). O último uso fica no localStorage, comum às abas, e as contas são feitas
     com o relógio de verdade: os temporizadores de uma aba escondida atrasam, e o computador pode ter dormido. */
  const SONO = Object.assign({ oculta: 10 * 60e3, semUso: 60 * 60e3, resposta: 60e3, sair: 8 * 3600e3 }, window.TC_SONO || {});
  const CHAVE_USO = 'tinycats:uso';
  const sono = emissor({ estado: 'acordado', resposta: SONO.resposta });
  let usoAqui = Date.now(), usoGravado = 0, ocultaDesde = document.hidden ? Date.now() : 0, perguntaDesde = 0, saindo = false;
  const ultimoUso = () => Math.max(usoAqui, Number(guarda.ler(CHAVE_USO)) || 0);
  const mudarSono = e => { if (sono.estado !== e) { sono.estado = e; sono.emit('muda', e); } };
  function acordar() { perguntaDesde = 0; const dormia = sono.estado === 'dormindo'; mudarSono('acordado'); if (dormia) aoVivo.retomar(); }
  function dormir() { perguntaDesde = 0; aoVivo.pausar(); mudarSono('dormindo'); }
  sono.usou = () => {
    const t = Date.now(); usoAqui = t;
    if (t - usoGravado > Math.min(5000, SONO.semUso / 4)) { usoGravado = t; guarda.gravar(CHAVE_USO, String(t)); }
    if (sono.estado !== 'acordado') acordar();
  };
  const EVENTOS_USO = ['pointerdown', 'pointermove', 'keydown', 'wheel'];
  function vigiar(alvo) { for (const ev of EVENTOS_USO) alvo.addEventListener(ev, sono.usou, { passive: true, capture: true }); }
  // as molduras dos sistemas (do mesmo endereço): o que se faz dentro delas não chega à janela da casca
  sono.vigiar = f => { try { if (f && f.contentWindow) vigiar(f.contentWindow); } catch (e) { /* moldura de fora: não conta */ } };
  function conferirSono() {
    if (!conta.usuario) return;
    const agora = Date.now(), parado = agora - ultimoUso();
    if (parado >= SONO.sair) {
      if (!saindo) { saindo = true; sono.emit('sair', () => { saindo = false; }); }
      return;
    }
    if (!mesaId || sono.estado === 'dormindo') return;
    if (document.hidden) { if (ocultaDesde && agora - ocultaDesde >= SONO.oculta) dormir(); return; }
    if (sono.estado === 'pergunta') { if (agora - perguntaDesde >= SONO.resposta) dormir(); else if (parado < SONO.semUso) acordar(); return; }
    if (parado >= SONO.semUso) { perguntaDesde = agora; mudarSono('pergunta'); }
  }
  vigiar(window);
  sono.usou();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { ocultaDesde = Date.now(); conferirSono(); return; }
    ocultaDesde = 0;
    // voltar para a aba é usar — menos depois do prazo de sair: aí a conta sai, como se o tempo tivesse corrido à vista
    if (Date.now() - ultimoUso() >= SONO.sair) conferirSono(); else sono.usou();
  });
  // usar outra aba do mesmo navegador: a que está à vista acorda; a escondida segue dormindo até reabrir
  window.addEventListener('storage', e => { if (e.key === CHAVE_USO && !document.hidden && sono.estado !== 'acordado') acordar(); });
  setInterval(conferirSono, Math.max(200, Math.min(30e3, SONO.oculta / 3, SONO.semUso / 3, SONO.resposta / 3, SONO.sair / 3)));
  // a mesa fechou ou trocou: não há mais o que retomar
  mesas.on('muda', a => { if (!a) { perguntaDesde = 0; mudarSono('acordado'); } });

  /* (lote 124) A auditoria lê também os capítulos apagados do bloco de notas. O que quem mestra apaga fica no banco
     (apagado = true, com o texto), mas a coleção não carrega linhas apagadas: só o administrador auditando busca
     essas, aqui, direto (o banco já as entrega a ele: privado.auditando). Leitura só — nada é gravado. */
  dados.notasApagadas = async () => {
    const a = mesas.atual;
    if (!a || !a.auditoria) return [];
    const { data, error } = await cliente().from('documentos').select('id,dono_id,dados,atualizado_em').eq('mesa_id', a.id).eq('apagado', true).like('id', 'notas%').limit(2000);
    if (error) throw falha(error);
    return data || [];
  };

  TC.sono = sono;
  TC.conta = conta; TC.mesas = mesas; TC.aoVivo = aoVivo; TC.dados = dados; TC.arquivos = arquivos; TC.erroPt = erroPt;
})();
