/* Esfera Armilar com as 88 constelações e camadas (8.2.0, aba Urano): pontos de partida por aba, botões de camadas valendo em todas
   as abas, Diagramas/Símbolos persistente, catálogo e legenda acompanhando, Mapa Astral/Timeu preservados.
   Chromium (Playwright) com o site servido por http local.  Uso:  node tests/teste-urano-camadas.js [pasta-do-site] */
const path = require('path'), http = require('http'), fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const IGUAL = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Bahia', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/^https?:/, (r) => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await page.goto(base + '/index.html');
  await page.evaluate(() => { sessionStorage.setItem('calendarium.intro.visto', '1'); localStorage.setItem('calendarium.tour.visto', '1'); });
  await page.reload(); await sleep(300);

  const cam = () => page.evaluate(() => Ouranos.camadas());
  const aba = async (m) => { await page.evaluate((x) => document.querySelector('#ou-mode-group [data-mode="' + x + '"]').click(), m); await sleep(500); };
  const titulos = () => page.evaluate(() => [...document.querySelectorAll('#ou-legend .leg-title')].map((e) => e.textContent));
  const estado = (id) => page.evaluate((i) => { const b = document.getElementById(i); return { p: b.getAttribute('aria-pressed'), t: b.textContent.trim() }; }, id);
  const clicar = async (id) => { await page.evaluate((i) => document.getElementById(i).click(), id); await sleep(400); };

  /* 1. abrir a aba Urano (Dupla) */
  await page.evaluate(() => Calendarium.show('uranus')); await sleep(1800);
  ok('1. ao abrir Urano (Dupla): camadas = tudo ligado, vista diagramas', IGUAL(await cam(), { const: true, inner: true, outer: true, view: 'diagramas' }), await cam());
  const n0 = await page.evaluate(() => Ouranos.info().cons);
  ok('1. Ouranos.info().cons > 0 depois de alguns quadros', n0 > 0, n0);

  /* 2. pontos de partida por aba */
  const partida = { stars: { const: true, inner: false, outer: false }, rings: { const: false, inner: true, outer: true }, timeu: { const: false, inner: true, outer: true }, both: { const: true, inner: true, outer: true } };
  for (const m of ['stars', 'rings', 'timeu', 'both']) {
    await aba(m); const c = await cam();
    ok('2. aba ' + m + ': ponto de partida das camadas', c.const === partida[m].const && c.inner === partida[m].inner && c.outer === partida[m].outer, c);
  }

  /* 3. botões em cada aba */
  for (const m of ['stars', 'both', 'rings', 'timeu']) {
    await aba(m);
    for (const [id, tit, nome] of [['ou-lyr-inner', 'Anéis — Esfera Interior', 'Anéis — Esfera Interior'], ['ou-lyr-outer', 'Anéis — Esfera Exterior', 'Anéis — Esfera Exterior']]) {
      const a = await estado(id), ta = (await titulos()).includes(tit);
      await clicar(id);
      const d = await estado(id), td = (await titulos()).includes(tit);
      ok('3. ' + m + ' / ' + id + ': aria-pressed inverte', a.p !== d.p, [a, d]);
      ok('3. ' + m + ' / ' + id + ': texto passa a ' + (d.p === 'true' ? 'Retirar' : 'Mostrar') + ': …', d.p === 'true' ? d.t === 'Retirar: ' + nome : d.t === 'Mostrar: ' + nome, d);
      ok('3. ' + m + ' / ' + id + ': a legenda ' + (d.p === 'true' ? 'ganha' : 'perde') + ' a seção "' + tit + '"', ta !== td && td === (d.p === 'true'), [ta, td]);
      await clicar(id);   /* desfaz */
    }
    const a = await estado('ou-lyr-const'), consLig = a.p === 'true';
    await clicar('ou-lyr-const');
    const d = await estado('ou-lyr-const'); await sleep(300);
    const cons = await page.evaluate(() => Ouranos.info().cons);
    ok('3. ' + m + ' / ou-lyr-const: aria-pressed inverte e o texto muda', a.p !== d.p && d.t === (consLig ? 'Mostrar as constelações' : 'Retirar as constelações'), [a, d]);
    if (consLig) ok('3. ' + m + ' / constelações retiradas: info().cons = 0', cons === 0, cons);
    else { await sleep(500); ok('3. ' + m + ' / constelações mostradas: info().cons > 0', (await page.evaluate(() => Ouranos.info().cons)) > 0); }
    const tc = (await titulos()).some((t) => /^Constelações \(/.test(t));
    ok('3. ' + m + ': legenda "Constelações (N)" — sempre em Estrelas/Dupla; nas demais, só com a camada ligada', tc === (m === 'stars' || m === 'both' || d.p === 'true'), [tc, d]);
    await clicar('ou-lyr-const');
  }

  /* 4. Diagramas/Símbolos, catálogo e persistência entre abas */
  await aba('both');
  const srcs = () => page.evaluate(() => [...document.querySelectorAll('#ou-cat-grid img')].map((i) => i.getAttribute('src')));
  const tit0 = await page.evaluate(() => document.getElementById('ou-cat-title').textContent);
  let s0 = await srcs();
  ok('4. catálogo inicial: título de diagramas e 88 imagens em diagramas/', /diagramas/.test(tit0) && s0.length === 88 && s0.every((s) => s.startsWith('diagramas/')), [tit0, s0.length]);
  await page.evaluate(() => document.querySelector('#ou-lyr-view [data-v="simbolos"]').click()); await sleep(400);
  const c1 = await cam(), tit1 = await page.evaluate(() => document.getElementById('ou-cat-title').textContent), s1 = await srcs();
  ok('4. Símbolos: camadas().view = simbolos', c1.view === 'simbolos', c1);
  ok('4. Símbolos: título do catálogo muda', /símbolos/.test(tit1) && tit1 !== tit0, tit1);
  ok('4. Símbolos: src das 88 imagens passa a simbolos/', s1.length === 88 && s1.every((s) => s.startsWith('simbolos/')), s1.slice(0, 2));
  const pr = await page.evaluate(() => [...document.querySelectorAll('#ou-lyr-view .ou-pill')].map((b) => b.getAttribute('aria-pressed')));
  ok('4. Símbolos: aria-pressed dos dois botões', IGUAL(pr, ['false', 'true']), pr);
  for (const m of ['stars', 'rings', 'timeu', 'both']) { await aba(m); }
  ok('4. a escolha Símbolos NÃO é resetada ao trocar de aba', (await cam()).view === 'simbolos', await cam());
  await sleep(800);
  ok('4. com Símbolos as constelações continuam desenhadas', (await page.evaluate(() => Ouranos.info().cons)) > 0);
  await page.evaluate(() => document.querySelector('#ou-lyr-view [data-v="diagramas"]').click()); await sleep(300);
  ok('4. voltar a Diagramas restaura título e src', (await cam()).view === 'diagramas' && (await srcs()).every((s) => s.startsWith('diagramas/')));

  /* 5. as 88 imagens (diagrama e símbolo) existem */
  const falt = await page.evaluate(async () => {
    const lista = SYMBOL_CATALOG.map((c) => CoelumRing.arquivo({ n: c.n })), f = [];
    for (const a of lista) {
      const d = 'diagramas/' + encodeURIComponent(a.replace(/_/g, '')) + '.png', s = 'simbolos/' + encodeURIComponent(a) + '.png';
      for (const u of [d, s]) { const r = await fetch(u); if (r.status !== 200) f.push(u + ' → ' + r.status); }
    }
    return { n: lista.length, f };
  });
  ok('5. as 88 entradas do catálogo têm diagrama E símbolo (HTTP 200)', falt.n === 88 && falt.f.length === 0, falt);
  const todas = await page.evaluate(() => ({ n: CoelumRing.todas().length, comRaDec: CoelumRing.todas().every((c) => typeof c.ra === 'number' && typeof c.dec === 'number') }));
  ok('5. CoelumRing.todas() devolve as 88 com ra/dec', todas.n === 88 && todas.comRaDec, todas);
  const carregou = await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 2500)); return [...document.querySelectorAll('#ou-cat-grid img')].filter((i) => i.complete && i.naturalWidth > 0).length; });
  ok('5. as imagens do catálogo carregam (não só respondem 200)', carregou >= 80, carregou);

  /* 6. Mapa Astral oculta o bloco; Timeu preservado */
  const vis = () => page.evaluate(() => getComputedStyle(document.querySelector('#ouranosView .ou-layers')).display);
  ok('6. fora do Mapa Astral o bloco .ou-layers aparece', (await vis()) !== 'none', await vis());
  const antes = await cam(); await aba('astral');
  ok('6. no Mapa Astral o bloco .ou-layers fica oculto', (await vis()) === 'none', await vis());
  ok('6. o Mapa Astral não altera as camadas', IGUAL(await cam(), antes), [antes, await cam()]);
  await aba('both'); ok('6. ao voltar a outra aba o bloco reaparece', (await vis()) !== 'none');
  await aba('timeu'); const tt = await titulos();
  ok('6. Timeu: legenda com "Faixa do Diferente" e sem "Faixa do Zodíaco"', tt.some((t) => /Faixa do Diferente/.test(t)) && !tt.includes('Faixa do Zodíaco'), tt);
  const nota = await page.evaluate(() => /Faixa do Mesmo/.test(document.querySelector('#ou-legend .ou-note') ? document.querySelector('#ou-legend .ou-note').textContent : '') && /Λ Lambda/.test(document.querySelector('#ou-legend .ou-note').textContent));
  ok('6. Timeu: a nota do Timeu continua na legenda', nota);
  const mesmo = await page.evaluate(() => [...document.querySelectorAll('#ou-legend .leg-section')].some((s) => /Faixa do Mesmo/.test(s.textContent)));
  ok('6. Timeu: Equador Celeste mantém o sufixo "— Faixa do Mesmo"', mesmo);
  await aba('both'); const tb = await titulos();
  ok('6. Dupla: legenda com zodíaco, anéis, órbitas e constelações', ['Faixa do Zodíaco', 'Anéis — Esfera Interior', 'Anéis — Esfera Exterior', 'Órbitas Planetárias'].every((t) => tb.includes(t)) && tb.some((t) => /^Constelações \(/.test(t)), tb);

  /* 8. Especificidades recolhíveis (8.2.2): o bloco de camadas fica dentro de <details id="ou-espec"> */
  await aba('both');
  const esp = () => page.evaluate(() => { const d = document.getElementById('ou-espec'); return d ? { open: d.open, vis: getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().width > 0, sum: d.querySelector('summary').textContent.trim() } : null; });
  const e0 = await esp();
  ok('8. a aba Urano abre com "⚙ Especificidades" visível e FECHADO', !!e0 && e0.vis && !e0.open && e0.sum === '⚙ Especificidades', e0);
  ok('8. os botões de camada estão dentro do painel (mesmos ids)', await page.evaluate(() => ['ou-lyr-const', 'ou-lyr-inner', 'ou-lyr-outer', 'ou-lyr-view'].every((i) => document.getElementById('ou-espec').contains(document.getElementById(i)))));
  ok('8. fechado, os botões não aparecem na tela (não ocupam espaço)', await page.evaluate(() => !document.getElementById('ou-lyr-inner').checkVisibility()));
  await page.click('#ou-espec > summary'); await sleep(200);
  ok('8. clicar no summary ABRE o painel e os botões ficam visíveis', (await esp()).open && await page.evaluate(() => document.getElementById('ou-lyr-inner').checkVisibility()));
  const aInner = (await estado('ou-lyr-inner')).p;
  await page.click('#ou-lyr-inner'); await sleep(300);
  ok('8. com o painel aberto, clicar (mouse real) no botão de camada atua', (await estado('ou-lyr-inner')).p !== aInner && (await cam()).inner === (aInner !== 'true'), [aInner, await cam()]);
  await page.click('#ou-lyr-inner'); await sleep(300);
  await page.click('#ou-espec > summary'); await sleep(200);
  ok('8. clicar de novo no summary FECHA o painel', !(await esp()).open);
  const camFech = await cam();
  await clicar('ou-lyr-outer'); const camFech2 = await cam(); await clicar('ou-lyr-outer');
  ok('8. com o painel fechado o estado das camadas se mantém e continua atuando', IGUAL(camFech, await cam()) && camFech2.outer !== camFech.outer, [camFech, camFech2]);
  await aba('rings'); await aba('stars');
  ok('8. trocar de aba com o painel fechado aplica o ponto de partida normalmente', IGUAL(await cam(), { const: true, inner: false, outer: false, view: (await cam()).view }), await cam());
  /* teclado: Enter e Espaço no summary */
  await page.focus('#ou-espec > summary'); await page.keyboard.press('Enter'); await sleep(200);
  const k1 = (await esp()).open;
  await page.keyboard.press('Enter'); await sleep(200);
  const k2 = (await esp()).open;
  await page.keyboard.press('Space'); await sleep(200);
  const k3 = (await esp()).open;
  await page.keyboard.press('Space'); await sleep(200);
  const k4 = (await esp()).open;
  ok('8. teclado: Enter e Espaço no summary abrem e fecham', k1 === true && k2 === false && k3 === true && k4 === false, [k1, k2, k3, k4]);
  ok('8. o summary tem foco visível por teclado (outline)', await page.evaluate(() => { const sm = document.querySelector('#ou-espec > summary'); sm.focus(); return getComputedStyle(sm).outlineStyle !== 'none' || sm.matches(':focus-visible'); }));
  await aba('timeu'); const et = await esp();
  ok('8. no Timeu continua visível (como as camadas já eram)', et && et.vis, et);
  await aba('astral'); const ea = await esp();
  ok('8. no Mapa Astral o painel some', ea && !ea.vis, ea);
  await aba('both'); ok('8. ao voltar a outra aba reaparece (fechado)', (await esp()).vis && !(await esp()).open, await esp());

  /* 7. Resetar e erros */
  await aba('stars'); await page.evaluate(() => document.querySelector('#ou-lyr-view [data-v="simbolos"]').click()); await clicar('ou-lyr-outer');
  await clicar('ou-reset-btn'); await sleep(900);
  const cr = await cam(), modo = await page.evaluate(() => Ouranos.info().mode);
  ok('7. Resetar volta ao modo Dupla com tudo ligado', modo === 'both' && cr.const && cr.inner && cr.outer, [modo, cr]);
  ok('7. nenhum erro de console/pageerror no percurso', errs.length === 0, errs);

  await browser.close(); srv.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
