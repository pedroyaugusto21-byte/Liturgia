/* Lembretes de Noumênia e festas (8.1.0): painel na aba Mistérios, permissão só ao tocar, agenda, notificação do sistema,
   aviso dentro do app, deduplicação, preferências locais, e o tratamento de periodicsync do sw.js.
   Chromium (Playwright) com o site em http local (service worker precisa de contexto seguro).  Uso:  node tests/teste-lembretes.js [pasta-do-site] */
const path = require('path'), http = require('http'), fs = require('fs'), vm = require('vm');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => srv.listen(0, r));
  const base = 'http://localhost:' + srv.address().port;
  const browser = await chromium.launch();

  async function abrir(opts, dataFixa, simular) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo', reducedMotion: 'reduce' }, opts));
    const page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
    await page.route(/^https?:/, (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    await page.addInitScript(() => { try { localStorage.setItem('calendarium.tour.visto', '1'); } catch (e) {} window.__pedidos = 0; if (window.Notification) { const o = Notification.requestPermission.bind(Notification); Notification.requestPermission = function () { window.__pedidos++; return o.apply(this, arguments); }; } });
    if (simular) await page.addInitScript(simular);
    if (dataFixa) await page.clock.setFixedTime(new Date(dataFixa));
    await page.goto(base + '/index.html'); await sleep(900);
    return { ctx, page };
  }
  const irMist = (page) => page.evaluate(() => Calendarium.show('lyra'));

  /* ---- 1) painel, posição e permissão só ao tocar ---- */
  let { ctx, page } = await abrir({}, '2026-06-20T10:00:00-03:00', () => {
    /* permissão "default" simulada: só vira "denied" depois que a pessoa toca e o app pede */
    let estado = 'default';
    Object.defineProperty(Notification, 'permission', { get: () => estado });
    Notification.requestPermission = () => { window.__pedidos++; estado = 'denied'; return Promise.resolve('denied'); };
  });
  await irMist(page); await sleep(300);
  const pos = await page.evaluate(() => { const v = document.getElementById('mysteriesView'), f = [...v.querySelectorAll('#mystLocal, #lembretesBox, .myst-ritual')].map((e) => e.id || e.className); return { ordem: f, h2: document.querySelector('#lembretesBox h2').textContent, btn: document.getElementById('lembAtivar').textContent, pressed: document.getElementById('lembAtivar').getAttribute('aria-pressed'), pedidos: window.__pedidos, perm: Notification.permission,
    grupos: [...document.querySelectorAll('#lembretesBox fieldset legend')].map((l) => l.textContent), alvo: document.getElementById('lembAtivar').getBoundingClientRect().height }; });
  ok('painel "Lembretes" na aba Mistérios, no fim e ANTES da descrição do ritual', pos.ordem.join() === 'mystLocal,lembretesBox,myst-ritual' && pos.h2 === 'Lembretes', pos);
  ok('botão "Ativar lembretes" (aria-pressed=false), grupos rotulados, alvo de toque ≥ 44 px', pos.btn === 'Ativar lembretes' && pos.pressed === 'false' && pos.grupos.length === 2 && pos.alvo >= 44, pos);
  ok('a permissão de notificação NÃO é pedida ao abrir o app nem a aba', pos.pedidos === 0 && pos.perm === 'default', pos);
  const ag = await page.evaluate(() => { const p = Lembretes.prefs(); return { p, n: Lembretes.agenda('2026-06-20').length }; });
  ok('padrão: desligado; Noumênia, festas e pessoais marcadas; no próprio dia', ag.p.ativo === false && ag.p.noumenia && ag.p.festas && ag.p.pessoais && ag.p.antecedencia === 0 && ag.n > 20, ag);
  ok('nada gravado em localStorage só por abrir', await page.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith('calendarium.lembretes.'))));
  /* ---- negada: aviso dentro do app ---- */
  await page.click('#lembAtivar'); await sleep(600);
  const neg = await page.evaluate(() => ({ pedidos: window.__pedidos, perm: Notification.permission, estado: document.getElementById('lembEstado').textContent, btn: document.getElementById('lembAtivar').textContent, ls: localStorage.getItem('calendarium.lembretes.ativo') }));
  ok('ao tocar: pede a permissão uma vez; sem permissão o estado explica que o aviso será dentro do app', neg.pedidos === 1 && neg.perm !== 'granted' && /dentro do app/.test(neg.estado) && neg.btn === 'Desativar lembretes' && neg.ls === '1', neg);
  /* dia da Noumênia 2026-04-18, no próprio dia */
  await ctx.close();

  /* ---- 2) Noumênia hoje, sem permissão: aviso no app ---- */
  ({ ctx, page } = await abrir({ permissions: [] }, '2026-04-18T09:00:00-03:00'));
  await page.evaluate(() => { localStorage.setItem('calendarium.lembretes.ativo', '1'); }); await page.reload(); await sleep(2800);
  const toast = await page.evaluate(() => { const t = document.getElementById('lembreteAviso'); return t ? { oculto: t.hidden, role: t.getAttribute('role'), txt: t.textContent, fecha: !!t.querySelector('button') } : null; });
  ok('sem permissão do sistema: aparece o aviso "Hoje: Noumênia" dentro do app (role=status, botão Entendi)', toast && !toast.oculto && toast.role === 'status' && /Hoje: Noumênia/.test(toast.txt) && /Primeiro d\/ Outono/.test(toast.txt) && toast.fecha, toast);
  await page.click('.lembrete-fechar'); await sleep(100);
  ok('"Entendi" fecha o aviso', await page.evaluate(() => document.getElementById('lembreteAviso').hidden));
  await page.evaluate(() => Lembretes.verificar()); await sleep(400);
  ok('não repete no mesmo dia (deduplicado em calendarium.lembretes.avisados)', await page.evaluate(() => document.getElementById('lembreteAviso').hidden && /noumenia\|2026-04-18\|0/.test(localStorage.getItem('calendarium.lembretes.avisados'))));
  ok('o aviso não usa a barra de atualização nem a intro', await page.evaluate(() => !document.getElementById('atualizacao') || !document.getElementById('atualizacao').contains(document.getElementById('lembreteAviso'))));
  ok('sem erros de página', page.errs.length === 0, page.errs);
  await ctx.close();

  /* ---- 3) festa um dia antes, COM permissão: notificação do sistema ---- */
  ({ ctx, page } = await abrir({}, '2026-06-20T10:00:00-03:00', () => {
    /* o Chromium sem tela não concede notificações de verdade: simulamos a permissão e registramos as chamadas a showNotification */
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    window.__notif = [];
    ServiceWorkerRegistration.prototype.showNotification = function (t, o) { window.__notif.push({ t, tag: o.tag, lang: o.lang, corpo: o.body }); return Promise.resolve(); };
  }));
  await irMist(page); await sleep(300);
  await page.evaluate(() => { localStorage.setItem('calendarium.lembretes.ativo', '1'); localStorage.setItem('calendarium.lembretes.antecedencia', '1'); localStorage.setItem('calendarium.lembretes.noumenia', '0'); });
  await page.reload(); await sleep(500);
  await page.evaluate(() => navigator.serviceWorker.ready); await sleep(800);
  const evs = await page.evaluate(() => Lembretes.agenda('2026-06-20').filter((e) => e.avisar === '2026-06-20'));
  ok('agenda: "Amanhã: Banquete dos Mortos" (21/06/2026) vence em 20/06 e nenhuma Noumênia (desmarcada)', evs.length === 1 && evs[0].titulo === 'Amanhã: Banquete dos Mortos' && evs[0].data === '2026-06-21' && /Solstício de Junho/.test(evs[0].corpo), evs);
  const r = await page.evaluate(async () => { const f = await Lembretes.verificar(); return { f: f.length, ns: window.__notif.map((n) => ({ t: n.t, tag: n.tag, lang: n.lang, corpo: n.corpo })), toast: !!document.getElementById('lembreteAviso') && !document.getElementById('lembreteAviso').hidden }; });
  ok('com permissão: notificação do sistema com título, texto, tag e idioma pt-BR; e nenhum aviso duplicado dentro do app', r.ns.length === 1 && r.ns[0].t === 'Amanhã: Banquete dos Mortos' && r.ns[0].lang === 'pt-BR' && /^festa\|2026-06-21\|1$/.test(r.ns[0].tag) && !r.toast, r);
  const c = await page.evaluate(async () => { const ch = await caches.open('lembretes-agenda'); const m = await ch.match('agenda.json'); const j = m ? await m.json() : null; return { n: j && j.eventos.length, ex: j && j.eventos[0] && Object.keys(j.eventos[0]).sort().join() }; });
  ok('a agenda pronta fica no Cache Storage "lembretes-agenda" para o service worker', c.n > 5 && c.ex === 'avisar,chave,corpo,data,tipo,titulo', c);
  await page.evaluate(() => Lembretes.desativar()); await sleep(400);
  const des = await page.evaluate(async () => ({ ativo: localStorage.getItem('calendarium.lembretes.ativo'), tem: await caches.has('lembretes-agenda'), btn: document.getElementById('lembAtivar') && document.getElementById('lembAtivar').textContent }));
  ok('desativar: preferência 0, agenda apagada do cache, botão volta a "Ativar lembretes"', des.ativo === '0' && des.tem === false && des.btn === 'Ativar lembretes', des);
  const chaves = await page.evaluate(() => Object.keys(localStorage).filter((k) => /lembret/i.test(k)));
  ok('todas as preferências usam o prefixo calendarium.lembretes.', chaves.length > 0 && chaves.every((k) => k.startsWith('calendarium.lembretes.')), chaves);
  const cache = await page.evaluate(async () => (await caches.keys()));
  await ctx.close();

  /* ---- 4) festa pessoal ---- */
  ({ ctx, page } = await abrir({ permissions: [] }, '2026-10-12T08:00:00-03:00'));
  await page.evaluate(async () => { await Festas.add({ data: '2026-10-12', nome: 'Aniversário de teste', descricao: '' }); localStorage.setItem('calendarium.lembretes.ativo', '1'); localStorage.setItem('calendarium.lembretes.noumenia', '0'); localStorage.setItem('calendarium.lembretes.festas', '0'); });
  await sleep(300); await page.evaluate(() => Lembretes.verificar()); await sleep(500);
  const pe = await page.evaluate(() => { const t = document.getElementById('lembreteAviso'); return t && !t.hidden ? t.textContent : null; });
  ok('festa pessoal entra nos lembretes ("Hoje: Aniversário de teste")', pe && /Hoje: Aniversário de teste/.test(pe) && !/Noumênia/.test(pe), pe);
  await ctx.close();

  /* ---- 5) service worker: periodicsync e cache preservado ---- */
  const swCodigo = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  function rodarSw(hoje, permissao, agenda, enviados) {
    const store = {}; if (agenda) store['agenda.json'] = JSON.stringify(agenda); if (enviados) store['enviados.json'] = JSON.stringify(enviados);
    const mostradas = [], handlers = {}, apagados = [];
    const cacheObj = { match: async (k) => (k in store ? new Response(store[k]) : undefined), put: async (k, r) => { store[k] = await r.text(); } };
    const RealDate = Date;
    class DataFixa extends RealDate { constructor(...a) { if (a.length) super(...a); else super(hoje); } }
    const ctx = { self: { addEventListener: (n, f) => { handlers[n] = f; }, registration: { showNotification: async (t, o) => { mostradas.push({ t, o }); } }, location: { origin: 'http://x' }, clients: { claim() {}, matchAll: async () => [], openWindow: async () => {} }, skipWaiting() {} },
      caches: { open: async () => cacheObj, keys: async () => ['calendarium-velho', 'lembretes-agenda', (swCodigo.match(/const VERSAO = '([^']+)'/) || [])[1]], delete: async (k) => { apagados.push(k); } }, Notification: { permission: permissao }, Response, URL, Date: DataFixa, fetch: async () => new Response(''), Promise, JSON, Object, Array, String, console };
    vm.createContext(ctx); vm.runInContext(swCodigo, ctx);
    return { handlers, mostradas, store, apagados };
  }
  const agSw = { eventos: [{ chave: 'festa|2026-06-21|1', tipo: 'festa', data: '2026-06-21', avisar: '2026-06-20', titulo: 'Amanhã: Banquete dos Mortos', corpo: 'x' }, { chave: 'noumenia|2026-07-14|0', tipo: 'noumenia', data: '2026-07-14', avisar: '2026-07-14', titulo: 'Hoje: Noumênia', corpo: 'y' }] };
  let s = rodarSw('2026-06-20T12:00:00-03:00', 'granted', agSw);
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw periodicsync: avisa só o evento que vence hoje (tag = chave) e registra em enviados.json', s.mostradas.length === 1 && s.mostradas[0].t === 'Amanhã: Banquete dos Mortos' && s.mostradas[0].o.tag === 'festa|2026-06-21|1' && /festa\|2026-06-21\|1/.test(s.store['enviados.json']), s.mostradas);
  s = rodarSw('2026-06-20T12:00:00-03:00', 'granted', agSw, { 'festa|2026-06-21|1': '2026-06-20' });
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: não repete o que já foi enviado', s.mostradas.length === 0);
  s = rodarSw('2026-06-20T12:00:00-03:00', 'denied', agSw);
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: sem permissão de notificação não faz nada', s.mostradas.length === 0);
  s = rodarSw('2026-06-20T12:00:00-03:00', 'granted', null);
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: sem agenda guardada não faz nada e não dá erro', s.mostradas.length === 0);
  s = rodarSw('2026-06-20T12:00:00-03:00', 'granted', agSw);
  await new Promise((res) => s.handlers.activate({ waitUntil: (p) => p.then(res) }));
  ok('sw activate: apaga caches de versões antigas mas PRESERVA "lembretes-agenda"', s.apagados.join() === 'calendarium-velho', s.apagados);
  ok('sw: tem notificationclick e não usa skipWaiting automático nem Notification Triggers', typeof s.handlers.notificationclick === 'function' && !/showTrigger|TimestampTrigger/.test(swCodigo) && !/self\.skipWaiting\(\);\s*\n\s*\}\);\s*\nself\.addEventListener\('message'/.test(swCodigo));
  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
