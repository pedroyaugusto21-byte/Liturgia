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
  ok('sem erros de página', errs.length === 0, errs);
  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
