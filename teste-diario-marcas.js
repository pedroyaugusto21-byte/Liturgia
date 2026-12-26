/* Linhas douradas no mostrador de 24h do Diário: cada salvamento grava uma linha do centro até a posição do Sol na hora do salvamento.
   Uso:  node tests/teste-diario-marcas.js [pasta-do-site] */
const path = require('path'), http = require('http'), fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const alvo = (h) => { const a = (180 + h * 15) * Math.PI / 180; return [500 + 96 * Math.sin(a), 500 - 96 * Math.cos(a)]; };

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => srv.listen(0, r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', reducedMotion: 'reduce' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  await page.route(/^https?:/, (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  await page.addInitScript(() => { try { sessionStorage.setItem('calendarium.intro.visto', '1'); localStorage.setItem('calendarium.tour.visto', '1'); } catch (e) {} });
  await page.clock.setFixedTime(new Date('2026-06-20T09:00:00-03:00'));
  await page.goto(base + '/index.html'); await sleep(700);
  await page.evaluate(() => Calendarium.show('teurgica')); await sleep(150);
  await page.click('#teuTab-diario'); await sleep(300);
  const linhas = () => page.evaluate(() => [...document.querySelectorAll('#teuDial .dial-marca')].map((l) => [+l.getAttribute('x1'), +l.getAttribute('y1'), +l.getAttribute('x2'), +l.getAttribute('y2')]));
  const perto = (a, b) => Math.abs(a - b) < 0.1;

  ok('sem salvamentos: nenhuma linha dourada', (await linhas()).length === 0);
  await page.fill('#teuTexto', 'primeira anotação'); await page.click('#teuSalvar'); await sleep(500);
  let L = await linhas(); const [x9, y9] = alvo(9);
  ok('1º salvamento (09:00): uma linha do centro (500,500) até a posição do Sol às 09:00', L.length === 1 && perto(L[0][0], 500) && perto(L[0][1], 500) && perto(L[0][2], x9) && perto(L[0][3], y9), L);
  await page.clock.setFixedTime(new Date('2026-06-20T15:30:00-03:00')); await sleep(300);
  await page.fill('#teuTexto', 'primeira anotação, mais uma'); await page.click('#teuSalvar'); await sleep(500);
  L = await linhas(); const [x15, y15] = alvo(15.5);
  ok('2º salvamento (15:30): ficam as duas linhas, a antiga e a nova', L.length === 2 && L.some((l) => perto(l[2], x9) && perto(l[3], y9)) && L.some((l) => perto(l[2], x15) && perto(l[3], y15)), L);
  ok('as linhas são douradas', await page.evaluate(() => [...document.querySelectorAll('#teuDial .dial-marca')].every((l) => /#d4af37/i.test(l.getAttribute('stroke')))));
  await page.reload(); await sleep(700);
  await page.evaluate(() => Calendarium.show('teurgica')); await sleep(150); await page.click('#teuTab-diario'); await sleep(500);
  ok('depois de recarregar, as linhas continuam gravadas', (await linhas()).length === 2, await linhas());
  await page.fill('#teuData', '2026-06-19'); await page.dispatchEvent('#teuData', 'change'); await sleep(500);
  ok('outro dia, sem salvamentos: sem linhas (cada dia mostra as suas)', (await linhas()).length === 0, await linhas());
  await page.fill('#teuData', '2026-06-20'); await page.dispatchEvent('#teuData', 'change'); await sleep(500);
  ok('volta ao dia: as duas linhas reaparecem', (await linhas()).length === 2, await linhas());
  const k = await page.evaluate(() => { const a = LiturgyKit.dialSVG(14.5, { id: 'q' }), b = LiturgyKit.dialSVG(14.5, { id: 'q', marcas: [] }), c = LiturgyKit.dialSVG(14.5, { id: 'q', marcas: [null, 'x', 6] }); return { igual: a === b, uma: (c.match(/dial-marca"/g) || []).length }; });
  ok('dialSVG sem marcas fica idêntico ao de antes; valores inválidos são ignorados', k.igual && k.uma === 1, k);
  /* mostrador adequado ao lugar e à estação (modo "luz", como o centro do Calendário Litúrgico e do Mapa Astral) */
  const polarXY = (a) => { const r = a * Math.PI / 180; return [500 + 110 * Math.sin(r), 500 - 110 * Math.cos(r)]; };
  const horaDe = (x, y) => { let a = Math.atan2(x - 500, -(y - 500)) * 180 / Math.PI; a = ((a % 360) + 360) % 360; return ((a - 180 + 360) % 360) / 15; };
  const bordas = () => page.evaluate(() => [...document.querySelectorAll('#teuDial line[stroke-width="3"]')].map((l) => [+l.getAttribute('x2'), +l.getAttribute('y2')]));
  const horas2 = (b) => b.map(([x, y]) => horaDe(x, y)).sort((u, v) => u - v);
  let hb = horas2(await bordas());
  ok('sem local: amanhecer 06:00 e pôr do Sol 18:00 (padrão), sem perder as linhas douradas', hb.length === 2 && Math.abs(hb[0] - 6) < 0.05 && Math.abs(hb[1] - 18) < 0.05 && (await linhas()).length === 2, hb);
  await page.evaluate(() => Ouranos.setLocation(-23.5, -46.6, 'Teste', false)); await sleep(1500);
  hb = horas2(await bordas());
  const dawnK = await page.evaluate(() => LiturgyKit.amanhecer(new Date('2026-06-20T12:00:00-03:00')).horas);
  ok('inverno no hemisfério sul (20/06, −23,5°): amanhecer ≈ 06:40–07:00 e pôr do Sol ≈ 17:20–17:45', hb.length === 2 && hb[0] > 6.5 && hb[0] < 7.1 && hb[1] > 17.2 && hb[1] < 17.8 && Math.abs(hb[0] - dawnK) < 0.03, { hb, dawnK });
  ok('com local, as linhas douradas dos salvamentos continuam lá', (await linhas()).length === 2, await linhas());
  await page.clock.setFixedTime(new Date('2026-12-20T09:00:00-03:00')); await page.reload(); await sleep(900);
  await page.evaluate(() => Calendarium.show('teurgica')); await sleep(150); await page.click('#teuTab-diario'); await sleep(300);
  await page.evaluate(() => Ouranos.setLocation(-23.5, -46.6, 'Teste', false)); await sleep(1500);
  const hd = horas2(await bordas());
  ok('verão no hemisfério sul (20/12): amanhecer ≈ 05:00–05:30 e pôr do Sol ≈ 18:45–19:10 (dia mais longo que no inverno)', hd.length === 2 && hd[0] > 4.9 && hd[0] < 5.6 && hd[1] > 18.6 && hd[1] < 19.2 && (hd[1] - hd[0]) > (hb[1] - hb[0]) + 2, { hd, hb });
  ok('sem erros de página', errs.length === 0, errs);
  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
