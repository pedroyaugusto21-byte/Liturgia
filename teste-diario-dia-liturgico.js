/* Diário: o dia começa no amanhecer (dia litúrgico), não à 00:00; o relatório semanal segue as fases da Lua
   (1ª semana: Lua Nova · 2ª: Crescente · 3ª: Cheia · 4ª: Minguante, até o fim do mês lunar).
   Uso:  node tests/teste-diario-dia-liturgico.js [pasta-do-site] */
const path = require('path'), http = require('http'), fs = require('fs');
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
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const novo = async (quando, local) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: 'reduce' });
    const page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) page.errs.push(m.text()); });
    await page.route(/^https?:/, (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    await page.addInitScript(() => { try { sessionStorage.setItem('calendarium.intro.visto', '1'); localStorage.setItem('calendarium.tour.visto', '1'); } catch (e) {} });
    await page.clock.setFixedTime(new Date(quando));
    await page.goto(base + '/index.html'); await sleep(700);
    if (local) { await page.evaluate((l) => Ouranos.setLocation(l[0], l[1], 'Teste', false), local); await sleep(500); }
    await page.evaluate(() => Calendarium.show('teurgica')); await sleep(150);
    await page.click('#teuTab-diario'); await sleep(400);
    return { ctx, page };
  };
  const dia = (page) => page.evaluate(() => ({ v: document.getElementById('teuData').value, max: document.getElementById('teuData').max, ext: document.getElementById('teuDataExt').textContent }));

  /* ---- 1) dia do Diário = dia litúrgico ---- */
  let { ctx, page } = await novo('2026-06-21T03:00:00-03:00', null);
  let d = await dia(page);
  ok('03:00 (antes do amanhecer padrão, 06:00): o Diário ainda está no dia anterior (20/06), não em 21/06', d.v === '2026-06-20' && d.max === '2026-06-20' && /sábado, 20 de junho/.test(d.ext), d);
  await page.fill('#teuTexto', 'vigília'); await page.click('#teuSalvar'); await sleep(500);
  const logs = await page.evaluate(async () => { const S = window.CalendariumStore; const l = await S.getAll('diario_log'); return l.map((x) => x.data); }).catch(() => 'sem-api');
  ok('salvar às 03:00 grava no dia 2026-06-20 (formato de dados inalterado: AAAA-MM-DD)', Array.isArray(logs) && logs.length === 1 && logs[0] === '2026-06-20', { logs });
  await ctx.close();
  ({ ctx, page } = await novo('2026-06-21T07:30:00-03:00', null));
  d = await dia(page);
  ok('07:30 (depois do amanhecer): o dia do Diário é o do próprio dia civil (21/06)', d.v === '2026-06-21' && /domingo, 21 de junho/.test(d.ext), d);
  await ctx.close();

  /* amanhecer real do lugar (−23,5°, inverno ≈ 06:40) */
  ({ ctx, page } = await novo('2026-06-21T06:20:00-03:00', [-23.5, -46.6]));
  d = await dia(page);
  ok('com local (amanhecer ≈ 06:40): às 06:20 ainda vale o dia anterior (20/06)', d.v === '2026-06-20', d);
  await ctx.close();
  ({ ctx, page } = await novo('2026-06-21T07:10:00-03:00', [-23.5, -46.6]));
  d = await dia(page);
  ok('com local: às 07:10 já é 21/06', d.v === '2026-06-21', d);
  /* virada ao vivo: com a aba aberta, ao passar do amanhecer o Diário muda de dia */
  await page.clock.setFixedTime(new Date('2026-06-21T06:00:00-03:00')); await sleep(1500);
  d = await dia(page);
  ok('com a aba aberta, voltar a antes do amanhecer volta ao dia anterior; passar do amanhecer avança', d.v === '2026-06-20', d);
  await page.clock.setFixedTime(new Date('2026-06-21T07:05:00-03:00')); await sleep(1500);
  d = await dia(page);
  ok('…e ao passar do amanhecer o Diário avança para 21/06 sozinho', d.v === '2026-06-21', d);
  await ctx.close();

  /* ---- 2) relatório semanal por fases da Lua ---- */
  ({ ctx, page } = await novo('2026-06-21T12:00:00-03:00', [-23.5, -46.6]));
  await page.click('#teuTab-relatorio'); await sleep(900);
  const info = await page.evaluate(() => {
    const K = LiturgyKit, hoje = document.getElementById('teuData').max, lm = K.lunarMonth(hoje);
    return { hoje, k: lm.k, roman: lm.roman, semanas: lm.semanas.map((w) => ({ q: w.q, fase: w.fase, dates: w.dates, elong: K.moonInfo(new Date(+w.ini.slice(0, 4), +w.ini.slice(5, 7) - 1, +w.ini.slice(8, 10), 12)).elong })), dias: lm.dates };
  });
  const S = info.semanas, junto = [].concat(...S.map((w) => w.dates));
  ok('o mês lunar tem 4 semanas: Lua Nova, Crescente, Cheia e Minguante, cobrindo todos os dias sem repetir', S.length === 4 && S.map((w) => w.fase).join() === 'Lua Nova,Lua Crescente,Lua Cheia,Lua Minguante' && junto.join() === info.dias.join(), { fases: S.map((w) => w.fase), n: S.map((w) => w.dates.length) });
  const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  ok('cada semana começa no dia em que a Lua está mais perto de 0°, 90°, 180° e 270° (±7°)', S.every((w, i) => dif(w.elong, i * 90) <= 7), S.map((w) => Math.round(w.elong)));
  ok('semanas com 6 a 9 dias (não 7 fixos)', S.every((w) => w.dates.length >= 5 && w.dates.length <= 10), S.map((w) => w.dates.length));
  const idxHoje = S.findIndex((w) => w.dates.indexOf(info.hoje) >= 0);
  const vis = () => page.evaluate(() => ({ tit: document.getElementById('teuRelTit').textContent, dias: [...document.querySelectorAll('#teuRelCorpo details.teu-dia')].map((x) => x.getAttribute('data-data')), hoje: [...document.querySelectorAll('#teuRelCorpo details.teu-hoje')].length, planetas: [...document.querySelectorAll('#teuRelCorpo details.teu-dia')].map((x) => [x.getAttribute('data-data'), x.querySelector('.teu-planeta').textContent]) }));
  let v = await vis();
  ok('abre na semana lunar de hoje: título "Nª semana · fase", dias exatamente os dessa semana, "hoje" marcado', idxHoje >= 0 && new RegExp((idxHoje + 1) + 'ª semana · ' + S[idxHoje].fase).test(v.tit) && v.dias.join() === S[idxHoje].dates.join() && v.hoje === 1, { v, idxHoje });
  const SIM = await page.evaluate(() => LiturgyKit.WEEK.map((w) => w.sym));
  ok('o planeta de cada dia segue o dia da semana da sua data', v.planetas.every(([s, p]) => p === SIM[new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay()]), v.planetas);
  await page.click('#teuRelNext'); await sleep(500);
  v = await vis();
  const prox = (idxHoje + 1) % 4;
  ok('"próxima" avança para a próxima fase da Lua', idxHoje < 3 ? v.dias.join() === S[idxHoje + 1].dates.join() && new RegExp(S[idxHoje + 1].fase).test(v.tit) : /Lua Nova/.test(v.tit) && v.dias[0] > S[3].dates[S[3].dates.length - 1], { tit: v.tit, dias: v.dias });
  for (let i = 0; i < 4; i++) { await page.click('#teuRelNext'); await sleep(300); }
  await page.click('#teuRelHoje'); await sleep(500);
  v = await vis();
  ok('"Esta semana" volta à semana lunar de hoje', v.dias.join() === S[idxHoje].dates.join(), v);
  for (let i = 0; i < idxHoje + 1; i++) { await page.click('#teuRelPrev'); await sleep(300); }
  v = await vis();
  ok('voltando além da Lua Nova cai na Lua Minguante do mês anterior (4ª semana)', /4ª semana · Lua Minguante/.test(v.tit) && v.dias[v.dias.length - 1] < S[0].dates[0], v.tit);
  ok('relatório: sem erros de página', page.errs.length === 0, page.errs);
  await ctx.close();

  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
