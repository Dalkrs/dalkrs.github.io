// Lote 424: o pulso (migração 0054) e as regras de leitura leves (0053).
//   · com a mesa parada, o site faz uma pergunta só (rpc/pulso) e não lê mais as tabelas a cada volta;
//   · o que muda continua chegando: uma ficha, uma fala, o nome da mesa, um membro novo, o que o mestre esconde e apaga;
//   · num banco sem a função, tudo segue como antes (as leituras de sempre);
//   · a carga inteira não traz o conteúdo do que foi apagado, e lê todas as páginas (mais de mil documentos).
const { start, checker } = require('./lib');
const { contas, entrar, loginTela, criarMesaTela, entrarMesaTela, apagarMesaTela } = require('./contas');
const { ok, end } = checker();
(async () => {
  const t = await start({ net: true });
  const c = contas();
  { const d = await t.device({ name: 'prep' }); await d.page.goto(t.base + 'src/tests/vazio.html'); await entrar(d.page, c.mestre, c.senha, 'Bruno'); await entrar(d.page, c.jog1, c.senha, 'Dalmo'); await d.ctx.close(); }
  const M = (await t.device({ name: 'mestre' })).page, J = (await t.device({ name: 'jogador' })).page;
  const w = (ms, p) => (p || M).waitForTimeout(ms);
  const ate = async (fn, ms = 25000) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return true; } catch (e) { /* recarregando */ } if (Date.now() - t0 > ms) return false; await M.waitForTimeout(300); } };
  let ped = [];
  J.on('request', r => { if (/\/rest\/v1\//.test(r.url()) && r.method() !== 'OPTIONS') ped.push(r.method() + ' ' + r.url().split('/rest/v1/')[1].slice(0, 70)); });
  await M.goto(t.base, { waitUntil: 'load' }); await w(1500); await loginTela(M, c.mestre, c.senha);
  const nome = 'Pulso L424 ' + Date.now().toString(36), codigo = await criarMesaTela(M, nome, { semCodigo: false });
  let apagada = false;
  try {
    await J.goto(t.base, { waitUntil: 'load' }); await w(1500, J); await loginTela(J, c.jog1, c.senha); await entrarMesaTela(J, codigo, 'Dalmo');
    await J.evaluate(() => { TC.dados.col('documentos'); TC.dados.col('personagens'); });
    const pc = (vis, n) => ({ skills: { arvores: [], pontos: {}, alocados: {} }, estado: {}, nome: n, ficha: { nome: n }, vis, dono_id: null, ordem: 0 });
    await M.evaluate(p => TC.dados.col('personagens').gravar('pc_a', p), pc('mesa', 'Aberta'));
    ok(await ate(() => J.evaluate(() => !!TC.dados.col('personagens').pegar('pc_a'))), 'uma ficha nova chega ao jogador');
    // parada: só o pulso (e a presença)
    await w(16000); ped = []; await w(15000);
    const leituras = ped.filter(x => x.startsWith('GET')), pulsos = ped.filter(x => /rpc\/pulso/.test(x)).length, conf = ped.filter(x => /conferir_vivos/.test(x)).length;
    ok(pulsos >= 3, 'com a mesa parada, o pulso vai (' + pulsos + ')');
    ok(leituras.length === 0, 'e nenhuma tabela é lida (' + leituras.length + ': ' + leituras.slice(0, 3).join(' | ') + ')');
    ok(conf === 0, 'nem a conferência do que ainda se vê (' + conf + ')');
    // o que muda chega
    await M.evaluate(() => TC.aoVivo.fala('oi do mestre'));
    ok(await ate(() => J.evaluate(() => TC.aoVivo.itens.some(i => JSON.stringify(i.dados).includes('oi do mestre')))), 'uma fala chega');
    await M.evaluate(n => TC.mesas.renomear(n + ' B'), nome);
    ok(await ate(() => J.evaluate(() => / B$/.test(TC.mesas.atual.nome))), 'o nome novo da mesa chega');
    await M.evaluate(async () => { const m = TC.mesas.atual.membros.find(x => x.cargo === 'jogador'); await TC.mesas.definirAuxiliar(m.usuario_id, true, ['cenas']); });
    ok(await ate(() => J.evaluate(() => TC.mesas.atual && TC.mesas.atual.cargo === 'auxiliar'), 40000), 'o cargo novo chega');
    await M.evaluate(async () => { const m = TC.mesas.atual.membros.find(x => x.cargo === 'auxiliar'); await TC.mesas.definirAuxiliar(m.usuario_id, false); });
    ok(await ate(() => J.evaluate(() => TC.mesas.atual && TC.mesas.atual.cargo === 'jogador'), 40000), 'e volta a jogador');
    await J.evaluate(() => { TC.dados.col('documentos'); TC.dados.col('personagens'); });
    ok(await ate(() => J.evaluate(() => !!TC.dados.col('personagens').pegar('pc_a'))), 'a ficha continua lá');
    await M.evaluate(() => { const P = TC.dados.col('personagens'); P.gravar('pc_a', Object.assign({}, P.pegar('pc_a'), { vis: 'mestre' })); });
    ok(await ate(() => J.evaluate(() => !TC.dados.col('personagens').pegar('pc_a')), 40000), 'a ficha escondida some da tela do jogador');
    // mais de mil documentos, um apagado com conteúdo: a carga inteira lê tudo e não traz o que foi apagado
    const r = await M.evaluate(async () => {
      const m = TC.mesas.atual.id, sb = supabase.createClient(TC_CONFIG.url, TC_CONFIG.chave);
      const l = []; for (let i = 0; i < 1100; i++) l.push({ mesa_id: m, id: 'notas:z' + i, vis: 'mesa', dados: { i } });
      for (let i = 0; i < l.length; i += 275) { const e = await sb.from('documentos').insert(l.slice(i, i + 275)); if (e.error) return { erro: e.error.message }; }
      const e2 = await sb.from('documentos').update({ apagado: true, dados: { segredo: 'conteudo-apagado' } }).eq('mesa_id', m).eq('id', 'notas:z7'); return { erro: e2.error && e2.error.message };
    });
    {
      ok(!r.erro, 'os 1100 documentos entraram ' + (r.erro || ''));
      const N = (await t.device({ name: 'novo' })).page; let corpo = 0;
      N.on('response', async x => { if (/\/rest\/v1\/documentos/.test(x.url())) { try { if ((await x.text()).includes('conteudo-apagado')) corpo++; } catch (e) { /* */ } } });
      await N.goto(t.base, { waitUntil: 'load' }); await w(1500, N); await loginTela(N, c.jog1, c.senha);
      ok(await ate(() => N.evaluate(async n => { if (!TC.mesas.atual) { const l = await TC.mesas.lista(); const x = l.find(y => y.nome.startsWith(n)); if (x) await TC.mesas.abrir(x.id); } const D = TC.dados.col('documentos'); await D.pronta; return D.todas().filter(d => d.id.startsWith('notas:z')).length === 1099; }, nome), 40000), 'a carga inteira traz os 1099 que restaram');
      ok(corpo === 0, 'sem baixar o conteúdo do apagado (' + corpo + ')');
      await N.context().close();
    }
    // um banco sem a função: as leituras de sempre
    const A = (await t.device({ name: 'antigo' })).page; let velhas = 0;
    await A.context().route('**/rest/v1/rpc/pulso*', q => q.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.pulso(p_mesa) in the schema cache' }) }));
    A.on('request', q => { if (/rev=gt/.test(q.url())) velhas++; });
    await A.goto(t.base, { waitUntil: 'load' }); await w(1500, A); await loginTela(A, c.jog1, c.senha);
    await ate(() => A.evaluate(async n => { if (!TC.mesas.atual) { const l = await TC.mesas.lista(); const x = l.find(y => y.nome.startsWith(n)); if (x) await TC.mesas.abrir(x.id); } return !!TC.mesas.atual; }, nome));
    velhas = 0; ok(await ate(async () => velhas >= 3, 20000), 'num banco sem o pulso, as leituras de sempre continuam');
    await A.context().close();
    // sair da mesa: quem foi tirado percebe
    await M.evaluate(async () => { const m = TC.mesas.atual.membros.find(x => x.cargo === 'jogador'); await TC.mesas.tirar(m.usuario_id); });
    ok(await ate(() => J.evaluate(() => !TC.mesas.atual), 40000), 'quem o mestre tira da mesa sai dela');
    await M.evaluate(async () => { await TC.mesas.apagar(); }); apagada = true;
  } finally { if (!apagada) { try { await M.evaluate(async () => { if (TC.mesas.atual) await TC.mesas.apagar(); }); } catch (e) { console.log('(a mesa de teste não pôde ser apagada)'); } } }
  const er = t.errs.filter(e => !/Multiple GoTrueClient|WebSocket|realtime|ERR_|Failed to load resource/i.test(e));
  if (er.length) console.log(er.slice(0, 8).join('\n'));
  ok(er.length === 0, 'sem erros inesperados no console');
  await t.close(); end();
})().catch(e => { console.error(e); process.exit(1); });
