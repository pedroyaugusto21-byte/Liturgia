/* Zoom do Mapa Astral (8.2.1): faixa só no modo Mapa Astral; botões, slider, Ctrl+rolagem, toque/clique duplo, arrastar, Centralizar;
   enquadramento persiste nos redesenhos ao vivo; Compartilhar/Imprimir levam o mapa inteiro; nada é gravado.
   Uso:  node tests/teste-astral-zoom.js [pasta-do-site] */
const path = require('path'), http = require('http'), fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 1300 }, timezoneId: 'America/Bahia', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/^https?:/, (r) => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await page.goto(base + '/index.html');
  await page.evaluate(() => { sessionStorage.setItem('calendarium.intro.visto', '1'); localStorage.setItem('calendarium.tour.visto', '1'); });
  await page.reload(); await sleep(300);

  const barra = () => page.evaluate(() => { const b = document.querySelector('#ouranosView .az-bar'), d = document.querySelector('#ouranosView .az-dica'); const vis = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; return { barra: vis(b), dica: vis(d) }; });
  const aba = async (m) => { await page.evaluate((x) => document.querySelector('#ou-mode-group [data-mode="' + x + '"]').click(), m); await sleep(700); };
  const vb = () => page.evaluate(() => document.querySelector('#ou-astral-svg svg').getAttribute('viewBox'));
  const vb0 = () => page.evaluate(() => document.querySelector('#ou-astral-svg svg').getAttribute('data-vb'));
  const z = () => page.evaluate(() => AstralZoom.zoom());

  /* 1. visibilidade */
  ok('0. a faixa não aparece fora da aba Urano', !(await barra()).barra);
  await page.evaluate(() => Calendarium.show('uranus')); await sleep(1200);
  for (const m of ['stars', 'both', 'rings', 'timeu']) { await aba(m); const b = await barra(); ok('1. modo ' + m + ': faixa e dica ocultas', !b.barra && !b.dica, b); }
  await aba('astral'); await page.waitForSelector('#ou-astral-svg svg'); await sleep(500);
  const b1 = await barra();
  ok('1. modo Mapa Astral: faixa e dica visíveis', b1.barra && b1.dica, b1);
  ok('1. AstralZoom.zoom() === 1 no início, slider 100 e leitura "100%"', (await z()) === 1 && (await page.evaluate(() => [document.getElementById('az-zoom').value, document.getElementById('az-pct').textContent])).join() === '100,100%');
  ok('1. acessibilidade: grupo rotulado, slider e botões com aria-label, saída ligada ao slider', await page.evaluate(() => { const g = document.querySelector('.az-bar'); return g.getAttribute('role') === 'group' && !!g.getAttribute('aria-label') && ['az-zoom', 'az-menos', 'az-mais'].every((i) => !!document.getElementById(i).getAttribute('aria-label')) && document.getElementById('az-pct').getAttribute('for') === 'az-zoom' && !!document.querySelector('label[for="az-zoom"]'); }));
  ok('1. em 100% o botão − está desabilitado e + habilitado', await page.evaluate(() => document.getElementById('az-menos').disabled && !document.getElementById('az-mais').disabled));
  const orig = await vb0();
  ok('1. o SVG guarda o viewBox original em data-vb e em 100% viewBox = data-vb', !!orig && Math.abs(+(await vb()).split(' ')[2] - +orig.split(' ')[2]) < 1e-6, [orig, await vb()]);

  /* 2. + e persistência ao vivo */
  await page.click('#az-mais'); await sleep(200);
  const v1 = await vb();
  ok('2. clicar + aproxima: zoom > 1 e viewBox menor', (await z()) > 1 && +v1.split(' ')[2] < +orig.split(' ')[2], [await z(), v1]);
  await page.evaluate(() => { document.querySelector('#ou-astral-svg svg').__marca = 1; });
  await sleep(2600);
  const vivo = await page.evaluate(() => { const s = document.querySelector('#ou-astral-svg svg'); return { novo: !s.__marca, vb: s.getAttribute('viewBox') }; });
  ok('2. depois de ~2,5 s o enquadramento continua o mesmo' + (vivo.novo ? ' (o SVG foi refeito)' : ' (o SVG não foi refeito neste modo)'), vivo.vb === v1, [vivo, v1]);
  ok('2. o texto "Mapa inteiro por baixo": o novo SVG também tem data-vb original', (await vb0()) === orig, await vb0());

  /* 3. slider, leitura e limites */
  await page.evaluate(() => { const r = document.getElementById('az-zoom'); r.value = 400; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok('3. slider 400 → zoom 4 e leitura "400%"', Math.abs((await z()) - 4) < 1e-6 && (await page.textContent('#az-pct')) === '400%', [await z(), await page.textContent('#az-pct')]);
  await page.evaluate(() => { const r = document.getElementById('az-zoom'); r.value = 600; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok('3. em 600% o botão + fica desabilitado', await page.evaluate(() => document.getElementById('az-mais').disabled && !document.getElementById('az-menos').disabled));
  await page.evaluate(() => { const r = document.getElementById('az-zoom'); r.value = 100; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok('3. em 100% o botão − fica desabilitado', await page.evaluate(() => document.getElementById('az-menos').disabled));
  await page.click('#az-mais'); await page.click('#az-menos');
  ok('3. + seguido de − volta a 100%', Math.abs((await z()) - 1) < 1e-6, await z());

  /* 4. arrastar e Centralizar */
  await page.evaluate(() => AstralZoom.set(3)); await sleep(200);
  const c0 = await page.evaluate(() => AstralZoom.centro());
  const r = await page.evaluate(() => { const b = document.getElementById('ou-astral-wrap').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.move(r.x, r.y); await page.mouse.down(); await page.mouse.move(r.x + 80, r.y + 50, { steps: 6 }); await page.mouse.up(); await sleep(150);
  const c1 = await page.evaluate(() => AstralZoom.centro());
  ok('4. arrastar com zoom move o centro', Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 5, [c0, c1]);
  await page.click('#az-reset'); await sleep(150);
  ok('4. Centralizar: zoom 1 e viewBox = data-vb', (await z()) === 1 && (await vb()) === (await vb0()), [await z(), await vb(), await vb0()]);
  const c2 = await page.evaluate(() => AstralZoom.centro());
  await page.mouse.move(r.x, r.y); await page.mouse.down(); await page.mouse.move(r.x + 80, r.y + 50, { steps: 4 }); await page.mouse.up();
  ok('4. arrastar em 100% não move nada', (await vb()) === (await vb0()), await vb());

  /* 5. Ctrl+rolagem, clique duplo, rolagem comum */
  await page.mouse.move(r.x, r.y); await page.mouse.wheel(0, -300); await sleep(150);
  ok('5. rolagem SEM Ctrl não altera o zoom', (await z()) === 1, await z());
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.keyboard.up('Control'); await sleep(150);
  ok('5. Ctrl+rolagem aproxima', (await z()) > 1.2, await z());
  await page.click('#az-reset');
  await page.dblclick('#ou-astral-wrap', { position: { x: 250, y: 250 } }); await sleep(150);
  ok('5. clique duplo aproxima 2,5×', Math.abs((await z()) - 2.5) < 1e-6, await z());
  await page.dblclick('#ou-astral-wrap', { position: { x: 250, y: 250 } }); await sleep(150);
  ok('5. clique duplo de novo volta ao mapa inteiro (zoom 1)', (await z()) === 1, await z());
  ok('5. os controles da faixa recebem foco de teclado (slider e botões)', await page.evaluate(() => ['az-zoom', 'az-mais', 'az-reset'].every((i) => { const e = document.getElementById(i); e.focus(); return document.activeElement === e; })));

  /* 6. Compartilhar / Imprimir levam o mapa inteiro */
  const dims = () => page.evaluate(async () => {
    const r = await CompartilharMapa.blob(); const im = new Image(), u = URL.createObjectURL(r.blob);
    await new Promise((a, b) => { im.onload = a; im.onerror = b; im.src = u; }); URL.revokeObjectURL(u);
    const s = document.querySelector('#ou-astral-svg svg');
    return { w: im.naturalWidth, h: im.naturalHeight, vbVivo: s.getAttribute('viewBox'), dataVb: s.getAttribute('data-vb') };
  });
  const d1 = await dims();
  await page.evaluate(() => AstralZoom.set(3)); await sleep(200);
  const vbAntes = await vb(), d3 = await dims();
  ok('6. com zoom 3: a imagem tem largura 2400', d3.w === 2400, d3);
  ok('6. com zoom 3: mesma altura/proporção da imagem em zoom 1 (mapa inteiro)', d3.h === d1.h, [d1, d3]);
  ok('6. gerar a imagem não mexe no zoom do mapa na tela (viewBox vivo intacto)', (await vb()) === vbAntes && d3.vbVivo === vbAntes, [vbAntes, d3]);
  /* o conteúdo é o mapa inteiro: a imagem em zoom 3 é igual (±) à de zoom 1 */
  const dif = await page.evaluate(async () => {
    async function px(b) { const im = new Image(), u = URL.createObjectURL(b); await new Promise((a, e) => { im.onload = a; im.onerror = e; im.src = u; }); const c = document.createElement('canvas'); c.width = 300; c.height = Math.round(300 * im.naturalHeight / im.naturalWidth); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }
    const a = await px((await CompartilharMapa.blob()).blob); AstralZoom.reset(); await new Promise((r) => setTimeout(r, 300)); const b = await px((await CompartilharMapa.blob()).blob);
    let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++;
    return n / (a.length / 4);
  });
  ok('6. a imagem com zoom 3 é praticamente idêntica à de zoom 1 (<2% de pixels diferentes)', dif < 0.02, dif);

  /* 7. nada gravado, trocar de aba e voltar, recarregar */
  await page.evaluate(() => AstralZoom.set(2)); await sleep(100);
  const guardado = await page.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter((k) => /zoom/i.test(k)));
  ok('7. o zoom não é gravado em localStorage/sessionStorage', guardado.length === 0, guardado);
  await aba('both'); await aba('astral'); await sleep(500);
  ok('7. voltar ao Mapa Astral: faixa visível e o zoom continua coerente', (await barra()).barra && (await z()) === 2, [await barra(), await z()]);
  await page.reload(); await sleep(400);
  await page.evaluate(() => { Calendarium.show('uranus'); document.querySelector('#ou-mode-group [data-mode="astral"]').click(); }); await sleep(1200);
  ok('7. ao recarregar o zoom volta a 100%', (await z()) === 1, await z());
  ok('7. nenhum erro de console/pageerror', errs.length === 0, errs);

  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
