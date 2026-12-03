/* Identidade por login (8.1.0) e Romã nos Mistérios (8.1.1). Chromium (Playwright), SDK falso, sem rede.
   Uso: node tests/teste-identidade.js [pasta-do-site] */
const path = require('path'), fs = require('fs'), http = require('http');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const R = []; const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const SDK = fs.readFileSync(path.join(__dirname, '_sdk-falso.js'), 'utf8') + `
;(function(){ const A = window.SdkFalso; const srv = A.criarServidor(); const dev = { cb: null, appCheckOk: true, ordem: [], user: null };
  window.__DEV = dev; window.FIREBASE_SDK_TESTE = { app: { initializeApp: () => ({}) }, auth: A.authFalso(dev), firestore: A.firestoreFalso(srv, dev), appCheck: null }; })();`;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const URL = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  ['identidade.js', 'identidade-bordado.css', 'identidade-bordado-cores.css', 'assets/img/bordado/lira.png', 'assets/img/bordado/roma.png', 'assets/img/bordado/canto.png', 'assets/img/bordado/monograma.png', 'assets/img/bordado/tecido.jpg']
    .forEach((f) => ok('sw.js guarda ' + f, sw.includes("'" + f + "'") && fs.existsSync(path.join(dir, f))));
  const browser = await chromium.launch();
  const novo = async (opts) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    if (!opts || !opts.semSdk) await ctx.addInitScript(SDK); else await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    if (opts && opts.dica) await ctx.addInitScript("try{localStorage.setItem('calendarium.identidade','bordado')}catch(e){}");
    await ctx.addInitScript("document.addEventListener('DOMContentLoaded',()=>{window.__attrDCL=document.documentElement.getAttribute('data-identidade')})");
    const page = await ctx.newPage(); const erros = []; page.on('pageerror', (e) => erros.push(e.message));
    await page.goto(URL); await page.evaluate(() => { sessionStorage.setItem('calendarium.intro.visto', '1'); }); await page.reload(); await sleep(900);
    return { ctx, page, erros };
  };
  const id = (p) => p.evaluate(() => document.documentElement.getAttribute('data-identidade') || 'comercial');
  const entrar = async (p, email) => { await p.evaluate((e) => window.CalendariumNuvem.entrarEmail(e, 'senha'), email); await sleep(500); };
  const vis = (p) => p.evaluate(() => ({
    mono: getComputedStyle(document.querySelector('.choice-monograma')).display,
    lira: getComputedStyle(document.querySelector('.choice-head'), '::before').content,
    moldura: getComputedStyle(document.getElementById('bordado')).display,
    fundo: getComputedStyle(document.body).backgroundImage.indexOf('tecido.jpg') >= 0,
    cor: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
  }));
  const roma = (p) => p.evaluate(() => { Calendarium.show('lyra'); const c = getComputedStyle(document.querySelector('#mysteriesView .myst-wrap > .eyebrow'), '::before'); const e = document.querySelector('#mysteriesView .myst-wrap > .eyebrow').getBoundingClientRect(), vw = document.documentElement.clientWidth; return { content: c.content, w: c.width, h: c.height, img: c.backgroundImage, m: c.marginLeft === c.marginRight, centro: Math.abs((e.left + e.width / 2) - vw / 2) < 2 }; });

  /* 1) sem login: Comercial */
  { const { ctx, page, erros } = await novo(); const v = await vis(page);
    ok('sem login: visão Comercial (sem data-identidade)', (await id(page)) === 'comercial');
    ok('sem login: monograma PA no menu, sem lira nem moldura, fundo original, theme-color original', v.mono !== 'none' && (v.lira === 'none' || v.lira === 'normal') && v.moldura === 'none' && !v.fundo && v.cor === '#0a0e14', v);
    const r = await roma(page); ok('sem login: sem romã nos Mistérios', r.content === 'none' || r.content === 'normal', r);
    /* 2) outra conta: continua Comercial */
    await entrar(page, 'ana@x.com'); ok('outra conta logada: continua Comercial', (await id(page)) === 'comercial');
    /* 3) o dono (com caixa alta e espaços): Bordado */
    await entrar(page, '  PedroYAugusto21@Gmail.com ');
    ok('dono logado (maiúsculas/espaços): identidade Bordado', (await id(page)) === 'bordado', await id(page));
    await page.evaluate(() => Calendarium.menu()); await sleep(300); const b = await vis(page);
    ok('Bordado: monograma do menu some, lira aparece, moldura e tecido ativos, theme-color verde', b.mono === 'none' && b.lira !== 'none' && b.lira !== 'normal' && b.moldura === 'block' && b.fundo && b.cor === '#082826', b);
    const rb = await roma(page);
    ok('Bordado: romã 62×75 acima de "Calendarium" nos Mistérios, centralizada', rb.content !== 'none' && rb.w === '62px' && rb.h === '75px' && /roma\.png/.test(rb.img) && rb.m && rb.centro, rb);
    ok('dica guardada neste aparelho', await page.evaluate(() => localStorage.getItem('calendarium.identidade') === 'bordado'));
    /* 4) sair volta ao Comercial */
    await page.evaluate(() => window.CalendariumNuvem.sair({ apagar: false })); await sleep(500);
    ok('sair: volta ao Comercial e apaga a dica', (await id(page)) === 'comercial' && await page.evaluate(() => localStorage.getItem('calendarium.identidade') === null));
    ok('sem erros de JavaScript', erros.length === 0, erros); await ctx.close(); }

  /* 5) dica guardada + login indisponível (sem rede): mantém o Bordado, sem piscar */
  { const { ctx, page, erros } = await novo({ semSdk: true, dica: true });
    ok('login indisponível com dica: mantém o Bordado', (await id(page)) === 'bordado', await page.evaluate(() => CalendariumNuvem.estado().fase));
    ok('atributo já presente no DOMContentLoaded (sem piscada)', (await page.evaluate(() => window.__attrDCL)) === 'bordado');
    ok('sem erros de JavaScript', erros.length === 0, erros); await ctx.close(); }
  /* 6) sem dica e sem login disponível: Comercial */
  { const { ctx, page } = await novo({ semSdk: true });
    ok('login indisponível sem dica: Comercial', (await id(page)) === 'comercial'); await ctx.close(); }

  await browser.close(); srv.close();
  console.log(R.join('\n')); const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações')); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
