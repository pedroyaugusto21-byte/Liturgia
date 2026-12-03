/* Compartilhar a Carta Natal (8.1.0): painel, aviso de privacidade, geração do PNG (fontes e símbolos embutidos),
   entrega por navigator.share e por download, nada sai do aparelho. Chromium (Playwright) com o site servido por http local
   (arquivos file:// contaminam o canvas).  Uso:  node tests/teste-compartilhar-mapa.js [pasta-do-site] [pasta-para-salvar-o-png] */
const path = require('path'), http = require('http'), fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const saida = process.argv[3] ? path.resolve(process.argv[3]) : null;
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
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Bahia', reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true });
  const page = await ctx.newPage(); const errs = [], externas = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/^https?:/, (r) => { if (r.request().url().startsWith(base)) return r.continue(); externas.push(r.request().url()); return r.abort(); });
  await page.goto(base + '/index.html');
  await page.evaluate(() => sessionStorage.setItem('calendarium.intro.visto', '1'));
  await page.reload(); await sleep(300);
  await page.evaluate(() => { Calendarium.show('uranus'); document.querySelector('#ou-mode-group [data-mode="astral"]').click(); }); await sleep(700);

  const ini = await page.evaluate(() => { const b = document.getElementById('ou-share-btn'), a = document.getElementById('ou-share-aviso'); return { btn: !!b, hidden: a && a.hidden, exp: b && b.getAttribute('aria-expanded'), texto: b && b.textContent.trim(), noPainel: !!document.querySelector('#ou-astral-panel #ou-share-box') }; });
  ok('botão existe no painel do Mapa Astral, aviso escondido e aria-expanded=false', ini.btn && ini.hidden === true && ini.exp === 'false' && ini.noPainel, ini);

  const dados = await page.evaluate(() => Ouranos.astralAtual());
  ok('Ouranos.astralAtual(): data, hora, lugar e 7 astros com posição', dados && /^\d\d\/\d\d\/\d{4}$/.test(dados.data) && /^\d\d:\d\d$/.test(dados.hora) && dados.astros.length === 7 && /°\d\d′ /.test(dados.astros[0].pos), dados);

  await page.click('#ou-share-btn');
  const av = await page.evaluate(() => ({ vis: !document.getElementById('ou-share-aviso').hidden, exp: document.getElementById('ou-share-btn').getAttribute('aria-expanded'), foco: document.activeElement.id, txt: document.getElementById('ou-share-aviso').textContent }));
  ok('clicar abre o aviso (aria-expanded=true), foco vai para "Gerar e compartilhar"', av.vis && av.exp === 'true' && av.foco === 'ou-share-ok', av);
  ok('o aviso diz que a imagem mostra data, hora e local e que nada é enviado', /data, a hora e o local/.test(av.txt) && /nenhum servidor/.test(av.txt));
  await page.keyboard.press('Escape');
  const esc = await page.evaluate(() => ({ hidden: document.getElementById('ou-share-aviso').hidden, foco: document.activeElement.id }));
  ok('Esc fecha o aviso e devolve o foco ao botão', esc.hidden && esc.foco === 'ou-share-btn', esc);

  /* --- caminho do download (Chromium de mesa não tem canShare com arquivos) --- */
  await page.click('#ou-share-btn'); await sleep(1500); const antesExt = externas.slice();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#ou-share-ok')]);
  const arq = path.join(saida || require('os').tmpdir(), dl.suggestedFilename());
  await dl.saveAs(arq);
  const buf = fs.readFileSync(arq);
  const larg = buf.readUInt32BE(16), alt = buf.readUInt32BE(20);
  ok('download: PNG válido, nome mapa-astral-AAAA-MM-DD-HHMM.png', buf.slice(1, 4).toString() === 'PNG' && /^mapa-astral-\d{4}-\d\d-\d\d-\d{4}\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  ok('imagem com 2400 px de largura e rodapé (altura > 2400)', larg === 2400 && alt > 2400, { larg, alt });
  ok('imagem tem tamanho razoável (60 KB – 6 MB)', buf.length > 60000 && buf.length < 6e6, buf.length);
  await sleep(200);
  const pos = await page.evaluate(() => ({ estado: document.getElementById('ou-share-estado').textContent, fechado: document.getElementById('ou-share-aviso').hidden }));
  ok('depois de gerar: aviso fecha e o status (aria-live) informa', pos.fechado && /salva/.test(pos.estado), pos);

  /* --- caminho navigator.share (simulado) --- */
  await page.evaluate(() => {
    window.__sh = null;
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = (d) => { window.__sh = { nome: d.files[0].name, tipo: d.files[0].type, tam: d.files[0].size, titulo: d.title }; return Promise.resolve(); };
  });
  await page.click('#ou-share-btn'); await page.click('#ou-share-ok'); await page.waitForFunction(() => window.__sh, null, { timeout: 30000 });
  const sh = await page.evaluate(() => window.__sh);
  ok('navigator.share recebe o arquivo PNG (image/png, > 60 KB)', sh.tipo === 'image/png' && sh.tam > 60000 && /\.png$/.test(sh.nome), sh);
  await sleep(150);
  ok('status confirma a entrega ao menu do aparelho', /menu de compartilhar/.test(await page.evaluate(() => document.getElementById('ou-share-estado').textContent)));
  await page.evaluate(() => { window.__sh = null; navigator.share = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); });
  await page.click('#ou-share-btn'); await page.click('#ou-share-ok'); await sleep(2500);
  ok('cancelar no menu do sistema: sem download nem erro, status "cancelado"', /cancelado/.test(await page.evaluate(() => document.getElementById('ou-share-estado').textContent)));

  ok('nada saiu do aparelho: nenhuma requisição externa causada pela geração (o SDK Firebase do login carrega por conta própria, antes)', externas.length === antesExt.length, externas.slice(antesExt.length));
  ok('sem erros de console/página', errs.length === 0, errs);
  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
