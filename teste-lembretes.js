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
  ok('sem permissão do sistema: aparece o aviso "Hoje: Noumênia" dentro do app (role=status, botão Entendi)', toast && !toast.oculto && toast.role === 'status' && /Hoje: Noumênia/.test(toast.txt) && /Terceiro d\/ Outono/.test(toast.txt) && toast.fecha, toast);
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

  /* ---- 4b) marcos do dia (8.3.0): nascer, meio-dia celeste e pôr do sol, 5 min antes ---- */
  ({ ctx, page } = await abrir({}, '2026-06-20T10:00:00-03:00', () => {
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    window.__notif = [];
    ServiceWorkerRegistration.prototype.showNotification = function (t, o) { window.__notif.push({ t, tag: o.tag, corpo: o.body }); return Promise.resolve(); };
  }));
  await irMist(page); await sleep(300);
  const API = await page.evaluate(() => ['marcos', 'proximosMarcos', 'reagendar', '_deslocar', '_zerar', '_timer'].every((k) => typeof Lembretes[k] === 'function'));
  ok('Lembretes expõe marcos, proximosMarcos, reagendar e os ganchos de teste', API);
  const lugares = [['sul −23,5° (São Paulo)', -23.5, -46.6], ['equador 0°', 0, -48], ['norte +40°', 40, -3.7]];
  for (const [nome, lat, lon] of lugares) {
    const r = await page.evaluate(({ lat, lon }) => {
      const C = OuranosCalc, c = '2026-06-20', ms0 = (h) => new Date(2026, 5, 20, h).getTime();
      const m = Lembretes.marcos(c, { lat, lon }), por = {}; m.forEach((x) => { por[x.id] = x; });
      /* referência independente: varredura minuto a minuto do instante em que a hora solar verdadeira cruza 12:00 */
      let ref = null; const ini = ms0(0);
      for (let t = ini; t < ini + 86400000; t += 60000) {
        const d = new Date(t), h = (d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15 + C.equationOfTime(C.centuries(d)) / 60 + 48) % 24;
        const hp = (((d.getUTCHours() + d.getUTCMinutes() / 60 - 1 / 60) + lon / 15 + C.equationOfTime(C.centuries(new Date(t - 60000))) / 60 + 48) % 24);
        if (hp < 12 && h >= 12) { ref = t; break; }
      }
      const sr = C.sunriseNear(ms0(6), lat, lon), ss = C.sunsetNear(ms0(18), lat, lon);
      return { ids: m.map((x) => x.id).join(), aprox: m.some((x) => x.aprox), nascer: por.nascer && por.nascer.ms, meio: por.meio && por.meio.ms, por: por.por && por.por.ms, sr: sr.ms, ss: ss.ms, ref, aviso: por.meio && por.meio.aviso - por.meio.ms };
    }, { lat, lon });
    const min = (a, b) => Math.abs(a - b) / 60000;
    ok('marcos (' + nome + '): nascer, meio-dia e pôr, em ordem, sem aproximação', r.ids === 'nascer,meio,por' && !r.aprox, r);
    ok('marcos (' + nome + '): nascer e pôr coincidem com OuranosCalc (±1 min)', r.nascer && r.por && min(r.nascer, r.sr) <= 1 && min(r.por, r.ss) <= 1, r);
    ok('marcos (' + nome + '): meio-dia celeste coincide com a hora solar 12:00 (±1 min) e o aviso é 5 min antes', r.ref && min(r.meio, r.ref) <= 1 && r.aviso === -300000, r);
  }
  /* sem local conhecido: horários aproximados 06/12/18 */
  const ap = await page.evaluate(() => Lembretes.marcos('2026-06-20', null).map((x) => ({ id: x.id, h: new Date(x.ms).getHours(), aprox: x.aprox })));
  ok('sem local: cai em 06:00 / 12:00 / 18:00 marcados como aproximados', ap.length === 3 && ap.map((x) => x.h).join() === '6,12,18' && ap.every((x) => x.aprox), ap);
  /* ativa com local e dispara 5 min antes */
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); localStorage.setItem('calendarium.lembretes.ativo', '1'); localStorage.setItem('calendarium.lembretes.noumenia', '0'); localStorage.setItem('calendarium.lembretes.festas', '0'); });
  await page.reload(); await sleep(600);
  await page.evaluate(() => Lembretes.ativar && 0);
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); return Lembretes.verificar(); }); await sleep(500);
  const L = await page.evaluate(() => ({ loc: localStorage.getItem('calendarium.lembretes.local'), t: Lembretes._timer(), linha: (document.getElementById('lembMarcos') || {}).textContent, vis: document.getElementById('lembMarcos') && !document.getElementById('lembMarcos').hidden, nota: !!document.getElementById('lembNota') && /servidor|push/i.test(document.getElementById('lembNota').textContent) }));
  ok('local guardado só enquanto ativo, com 2 casas decimais', L.loc && JSON.parse(L.loc).lat === -23.5 && JSON.parse(L.loc).lon === -46.6, L);
  ok('um único temporizador ativo', L.t === 1, L);
  ok('painel mostra "Hoje: Nascer do Sol … · Meio-Dia celeste … · Pôr do Sol …" e a nota de honestidade', L.vis && /Nascer do Sol \d\d:\d\d · Meio-Dia celeste \d\d:\d\d · Pôr do Sol \d\d:\d\d/.test(L.linha) && L.nota, L);
  const ev = await page.evaluate(async () => {
    Lembretes._zerar();
    const p = Lembretes.proximosMarcos()[0]; const falta = p.aviso - Date.now();
    await Lembretes._deslocar(falta - 60000);               /* 1 min antes do aviso: nada ainda */
    await new Promise((r) => setTimeout(r, 300)); const antes = window.__notif.length;
    await Lembretes._deslocar(61000);                       /* passa do aviso: dispara */
    await new Promise((r) => setTimeout(r, 900));
    return { prim: p.id, chave: p.chave, antes, n: window.__notif.length, notif: window.__notif.slice(), t: Lembretes._timer() };
  });
  const TIT = { nascer: 'Nascer do Sol em 5 minutos', meio: 'Meio-Dia celeste em 5 minutos', por: 'Pôr do Sol em 5 minutos' };
  ok('1 min antes do aviso nada dispara; ao passar do aviso sai 1 notificação 5 min antes, com título e hora', ev.antes === 0 && ev.n === 1 && ev.notif[0].t === TIT[ev.prim] && /\d\d:\d\d/.test(ev.notif[0].corpo) && ev.notif[0].tag === ev.chave, ev);
  ok('chave de deduplicação marco-AAAA-MM-DD-id e reagendamento (1 só timer)', /^marco-\d{4}-\d\d-\d\d-(nascer|meio|por)$/.test(ev.chave) && ev.t === 1, ev);
  const agc = await page.evaluate(async () => { await Lembretes.reagendar(); await new Promise((r) => setTimeout(r, 400)); const ch = await caches.open('lembretes-agenda'); const m = await ch.match('agenda.json'); const j = m ? await m.json() : null; return (j ? j.eventos : []).filter((e) => e.tipo === 'marco').map((e) => ({ chave: e.chave, q: typeof e.quando, a: typeof e.ate, ok: e.ate - e.quando === 300000 })); });
  ok('a agenda do service worker inclui os marcos de hoje/amanhã (quando = aviso, ate = marco, 5 min de janela)', agc.length >= 1 && agc.every((e) => e.q === 'number' && e.a === 'number' && e.ok && /^marco-/.test(e.chave)), agc);
  await page.evaluate(() => Lembretes.reagendar()); await sleep(300);
  const window_ok = (e) => e.n === 1;
  const dup = await page.evaluate(async () => { await Lembretes._deslocar(1000); await new Promise((r) => setTimeout(r, 500)); return window.__notif.length; });
  ok('não repete o mesmo marco (continua 1 notificação para a chave)', dup === 1 && window_ok(ev), dup);
  await page.evaluate(() => Lembretes.desativar()); await sleep(400);
  const dz = await page.evaluate(() => ({ t: Lembretes._timer(), loc: localStorage.getItem('calendarium.lembretes.local') }));
  ok('desativar limpa o temporizador e apaga calendarium.lembretes.local', dz.t === 0 && dz.loc === null, dz);
  ok('marcos: sem erros de página', page.errs.length === 0, page.errs);
  await ctx.close();

  /* botão de teste e agendamento nativo (Notification Triggers) */
  ({ ctx, page } = await abrir({}, '2026-06-20T10:00:00-03:00', () => {
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    window.__notif = [];
    window.TimestampTrigger = function (t) { this.timestamp = t; };
    Notification.prototype.showTrigger = null;
    ServiceWorkerRegistration.prototype.showNotification = function (t, o) { window.__notif.push({ t, tag: o.tag, corpo: o.body, trig: o.showTrigger ? o.showTrigger.timestamp : null }); return Promise.resolve(); };
  }));
  await irMist(page); await sleep(300);
  const btn0 = await page.evaluate(() => { const b = document.getElementById('lembTeste'); return b ? b.hidden : null; });
  ok('botão "Enviar aviso de teste" existe e fica escondido enquanto os lembretes estão desativados', btn0 === true, btn0);
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); localStorage.setItem('calendarium.lembretes.ativo', '1'); localStorage.setItem('calendarium.lembretes.noumenia', '0'); localStorage.setItem('calendarium.lembretes.festas', '0'); });
  await page.reload(); await sleep(800);
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); return Lembretes.verificar(); }); await sleep(800);
  const trg = await page.evaluate(() => window.__notif.filter((n) => n.trig).map((n) => ({ tag: n.tag, trig: n.trig })));
  ok('com suporte a Notification Triggers, os marcos de hoje/amanhã são agendados no aparelho (5 min antes de cada um)', trg.length >= 1 && trg.every((n) => /^marco-/.test(n.tag) && typeof n.trig === 'number'), trg);
  await irMist(page); await sleep(300);
  const vis = await page.evaluate(() => !document.getElementById('lembTeste').hidden);
  await page.evaluate(() => { window.__notif.length = 0; });
  await page.click('#lembTeste'); await sleep(600);
  const tst = await page.evaluate(() => ({ n: window.__notif.slice(), est: document.getElementById('lembEstado').textContent }));
  ok('ativo: o botão de teste aparece e envia uma notificação ao aparelho', vis && tst.n.length === 1 && /teste/i.test(tst.n[0].t) && /barra de notifica/i.test(tst.est), tst);
  ok('teste/agendamento nativo: sem erros de página', page.errs.length === 0, page.errs);
  await ctx.close();

  /* alarmes do sistema: arquivo .ics com os marcos dos próximos dias */
  ({ ctx, page } = await abrir({ acceptDownloads: true }, '2026-06-20T04:00:00-03:00'));
  await irMist(page); await sleep(300);
  const ics0 = await page.evaluate(() => Lembretes.ics(30));
  ok('.ics: sem local conhecido não gera arquivo (evita alarmes em horário aproximado)', ics0 === null, ics0);
  await page.evaluate(() => Ouranos.setLocation(-23.5, -46.6, 'Teste', false)); await sleep(300);
  const ic = await page.evaluate(() => { const t = Lembretes.ics(30); const m = Lembretes.marcos('2026-06-20', { lat: -23.5, lon: -46.6 }); return { t, ms: m.map((x) => x.ms) }; });
  const nev = (ic.t.match(/BEGIN:VEVENT/g) || []).length, al = (ic.t.match(/TRIGGER:-PT5M/g) || []).length;
  ok('.ics: 3 marcos por dia por 30 dias, cada um com alarme de 5 min antes, CRLF e calendário válido', /^BEGIN:VCALENDAR\r\n/.test(ic.t) && /END:VCALENDAR\r\n$/.test(ic.t) && nev >= 88 && nev <= 90 && al === nev, { nev, al });
  ok('.ics: horários em UTC batem com os marcos do dia (hoje)', ic.ms.every((ms) => ic.t.includes('DTSTART:' + new Date(ms).toISOString().slice(0, 16).replace(/[-:]/g, '') + '00Z')), ic.ms);
  ok('.ics: títulos "Nascer do Sol / Meio-Dia celeste / Pôr do Sol — Calendarium"', /SUMMARY:Nascer do Sol — Calendarium/.test(ic.t) && /SUMMARY:Meio-Dia celeste — Calendarium/.test(ic.t) && /SUMMARY:Pôr do Sol — Calendarium/.test(ic.t));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#lembIcs')]);
  ok('botão de alarmes baixa calendarium-marcos-do-dia.ics', dl.suggestedFilename() === 'calendarium-marcos-do-dia.ics', dl.suggestedFilename());
  ok('.ics: sem erros de página', page.errs.length === 0, page.errs);
  await ctx.close();

  /* sem permissão: aviso dentro do app */
  ({ ctx, page } = await abrir({ permissions: [] }, '2026-06-20T10:00:00-03:00', () => { Object.defineProperty(Notification, 'permission', { get: () => 'denied' }); }));
  await irMist(page); await sleep(300);
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); localStorage.setItem('calendarium.lembretes.ativo', '1'); localStorage.setItem('calendarium.lembretes.noumenia', '0'); localStorage.setItem('calendarium.lembretes.festas', '0'); });
  await page.reload(); await sleep(600);
  await page.evaluate(() => { Ouranos.setLocation(-23.5, -46.6, 'Teste', false); return Lembretes.verificar(); }); await sleep(300);
  const sp = await page.evaluate(async () => {
    Lembretes._zerar(); const p = Lembretes.proximosMarcos()[0];
    await Lembretes._deslocar(p.aviso - Date.now() + 1000); await new Promise((r) => setTimeout(r, 3500));
    const t = document.getElementById('lembreteAviso'); return { vis: t && !t.hidden, txt: t && t.textContent, nome: p.nome };
  });
  ok('sem permissão: o marco aparece como aviso dentro do app (#lembreteAviso)', sp.vis && new RegExp(sp.nome + ' em 5 minutos').test(sp.txt), sp);
  ok('sem permissão: sem erros de página', page.errs.length === 0, page.errs);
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
  /* marcos do dia pelo service worker (app fechado): vale do aviso (5 min antes) até a hora do marco */
  const t0 = new Date('2026-06-20T11:53:00-03:00').getTime();
  const agMarco = { eventos: [{ chave: 'marco-2026-06-20-meio', tipo: 'marco', titulo: 'Meio-Dia celeste em 5 minutos', corpo: 'Ápice do dia (⛢): o Sol no meridiano às 11:58.', quando: t0 + 0, ate: t0 + 300000 }, { chave: 'marco-2026-06-20-por', tipo: 'marco', titulo: 'Pôr do Sol em 5 minutos', corpo: 'z', quando: t0 + 6 * 3600000, ate: t0 + 6 * 3600000 + 300000 }] };
  s = rodarSw('2026-06-20T11:54:00-03:00', 'granted', agMarco);
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: marco dentro da janela (aviso passou, marco ainda não) é notificado; o de mais tarde não', s.mostradas.length === 1 && s.mostradas[0].t === 'Meio-Dia celeste em 5 minutos' && s.mostradas[0].o.tag === 'marco-2026-06-20-meio' && /marco-2026-06-20-meio/.test(s.store['enviados.json']), s.mostradas);
  s = rodarSw('2026-06-20T11:59:00-03:00', 'granted', agMarco);
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: marco que já passou não é avisado', s.mostradas.length === 0, s.mostradas);
  s = rodarSw('2026-06-20T11:54:00-03:00', 'granted', agMarco, { 'marco-2026-06-20-meio': '2026-06-20' });
  await new Promise((res) => s.handlers.periodicsync({ tag: 'calendarium-lembretes', waitUntil: (p) => p.then(res) }));
  ok('sw: marco já enviado não se repete', s.mostradas.length === 0, s.mostradas);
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
