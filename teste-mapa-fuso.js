/* Mapa Astral com o anel de constelações e o painel "Local e fuso do mapa" (7.2.2), símbolos de Urano (8.0.0) e
   isolamento do fuso simulado. Chromium (Playwright).  Uso:  node tests/teste-mapa-fuso.js [pasta-do-site] */
const path = require('path');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Bahia', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = [], falhas = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => { if (r.url().startsWith('file:')) falhas.push(r.url().replace(/^.*Liturgia-main\//, '')); });
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + dir + '/index.html');
  await page.evaluate(() => { sessionStorage.setItem('calendarium.intro.visto', '1'); });
  await page.reload(); await sleep(300);

  /* ---- o Coelum teste saiu do app ---- */
  const sai = await page.evaluate(() => ({ btn: !!document.getElementById('ou-coelum-btn'), tela: !!document.getElementById('coelumTesteView'), frame: !!document.getElementById('ct-frame'), scripts: [...document.scripts].map((s) => s.getAttribute('src')).filter((s) => /coelum-teste/.test(s || '')), links: [...document.querySelectorAll('link')].map((l) => l.getAttribute('href')).filter((s) => /coelum-teste/.test(s || '')) }));
  ok('o botão, a tela e o iframe "Coelum teste" não existem mais; nenhum script/css de coelum-teste', !sai.btn && !sai.tela && !sai.frame && sai.scripts.length === 0 && sai.links.length === 0, sai);
  ok('coelum-tz.js é o primeiro script do app', await page.evaluate(() => /coelum-tz\.js$/.test(document.scripts[0].getAttribute('src'))));

  /* ---- Mistérios: o gradiente do disco tem id próprio (senão o disco ficaria todo escuro) ---- */
  await page.evaluate(() => Calendarium.show('lyra')); await sleep(300);
  const ids = await page.evaluate(() => { const l = [...document.querySelectorAll('[id^="luz"]')].map((e) => e.id); return { l, unicos: new Set(l).size === l.length }; });
  ok('Liturgia e Mistérios: ids de gradiente do disco únicos no documento (luz, luz-myst)', ids.unicos && ids.l.includes('luz') && ids.l.includes('luz-myst'), ids);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/71bdac4d-0843-5155-bed7-b1d172acbdf1/scratchpad/myst.png' });
  /* ---- símbolos de Urano: nenhum 404 em simbolos/ ---- */
  await page.evaluate(() => { Calendarium.show('uranus'); document.querySelector('#ou-mode-group [data-mode="stars"]').click(); });
  await sleep(300);
  const cat = await page.evaluate(async () => {
    const d = document.querySelector('.ou-catalog'); if (d) d.open = true;
    const imgs = [...document.querySelectorAll('#ou-cat-grid img')]; imgs.forEach((i) => { i.loading = 'eager'; });
    await new Promise((r) => setTimeout(r, 1500));
    return { n: imgs.length, quebradas: imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')) };
  });
  ok('Estrelas: as 88 imagens do catálogo de símbolos carregam (nenhuma quebrada)', cat.n === 88 && cat.quebradas.length === 0, cat);

  /* ---- Mapa Astral: anel e painel ---- */
  let eventosLoc = 0;
  await page.evaluate(() => { window.__loc = 0; document.addEventListener('calendarium:localizacao', () => { window.__loc++; }); });
  await page.evaluate(() => document.querySelector('#ou-mode-group [data-mode="astral"]').click());
  await sleep(500);
  const m1 = await page.evaluate(() => ({
    barra: getComputedStyle(document.querySelector('.cl-ring-bar')).display !== 'none',
    painel: !!document.getElementById('clLocalBox'), aberto: document.getElementById('clLocalBox').open,
    anel: document.getElementById('ou-astral-svg').innerHTML.length, imgs: document.querySelectorAll('#ou-astral-svg image').length,
    tz: CoelumTz.get(), cidades: CoelumLocal.cidades.length,
  }));
  ok('Mapa Astral: barra do anel visível e painel "Local e fuso do mapa" começa FECHADO', m1.barra && m1.painel && m1.aberto === false, m1);
  ok('Mapa Astral: o SVG traz o anel das constelações (imagens dos símbolos) e há cidades prontas', m1.imgs >= 30 && m1.cidades > 30, m1);
  ok('sem simulação, o fuso é o do aparelho (CoelumTz inativo)', m1.tz === null);

  /* ---- fuso simulado: só dentro do Mapa Astral ---- */
  const horaAparelho = await page.evaluate(() => new Date().getHours());
  const tq = await page.evaluate(() => { const i = CoelumLocal.cidades.findIndex((c) => /Tóquio/.test(c.n)); CoelumLocal.escolherCidade(i); return { tz: CoelumTz.get(), h: new Date().getHours(), est: CoelumLocal.estado(), loc: Ouranos.location() }; });
  await sleep(200);
  ok('Tóquio: o fuso simulado liga (Asia/Tokyo) e a hora local do Date muda só enquanto o mapa está aberto', tq.tz === 'Asia/Tokyo' && tq.h !== horaAparelho, [tq, horaAparelho]);
  ok('Tóquio: local simulado com rótulo, e a Liturgia NÃO foi avisada (nenhum calendarium:localizacao)', tq.loc.simulada === true && /Tóquio/.test(tq.loc.rotulo) && (await page.evaluate(() => window.__loc)) === 0, tq.loc);
  const cards = await page.evaluate(() => document.getElementById('ou-astral-grid').innerText);
  ok('os cartões mostram o lugar simulado', /Simulada · Tóquio/.test(cards) && /35,68° N/.test(cards), cards.slice(0, 200));
  /* sair do Mapa Astral → Esfera: fuso volta ao do aparelho */
  await page.evaluate(() => document.querySelector('#ou-mode-group [data-mode="both"]').click()); await sleep(150);
  ok('trocar de modo (Dupla): fuso simulado desligado e hora do aparelho de volta', await page.evaluate((h) => CoelumTz.get() === null && new Date().getHours() === h, horaAparelho));
  await page.evaluate(() => document.querySelector('#ou-mode-group [data-mode="astral"]').click()); await sleep(200);
  ok('voltar ao Mapa Astral: a simulação é reaplicada', await page.evaluate(() => CoelumTz.get() === 'Asia/Tokyo'));
  /* ir à Liturgia: nunca afetada */
  const lit = await page.evaluate(() => { Calendarium.show('sun'); return { tz: CoelumTz.get(), h: new Date().getHours(), loc: window.__loc }; });
  await sleep(1200);
  const litHora = await page.evaluate(() => document.getElementById('info').innerText);
  ok('Liturgia: fuso simulado desligado, hora = a do aparelho, sem eventos de localização', lit.tz === null && lit.h === horaAparelho && lit.loc === 0, lit);
  const hh = String(horaAparelho).padStart(2, '0');
  ok('Liturgia: o painel mostra a hora do aparelho (HORA ' + hh + ':…)', new RegExp('\\b' + hh + ':\\d\\d:\\d\\d').test(litHora), litHora.slice(0, 160));
  await page.evaluate(() => Calendarium.show('uranus')); await sleep(300);
  ok('voltar à aba Urano: simulação reativada; Menu (deactivate) desliga de novo', await page.evaluate(() => { const a = CoelumTz.get(); Calendarium.show('moon'); return a === 'Asia/Tokyo' && CoelumTz.get() === null; }));
  /* anel: vista diagramas e 88 */
  await page.evaluate(() => { Calendarium.show('uranus'); }); await sleep(300);
  const an = await page.evaluate(async () => {
    document.querySelector('#clAnelVista [data-v="diagramas"]').click(); document.querySelector('#clAnelModo [data-m="88"]').click();
    await new Promise((r) => setTimeout(r, 600));
    const n88 = document.querySelectorAll('#ou-astral-svg image').length;
    document.getElementById('clAnel').click(); await new Promise((r) => setTimeout(r, 300));
    const off = document.querySelectorAll('#ou-astral-svg image').length;
    return { n88, off, vb: document.querySelector('#ou-astral-svg svg').getAttribute('viewBox') };
  });
  ok('anel: diagramas + todas as 88 desenham; desligar o anel remove as imagens e volta ao viewBox 0 0 1000 1000', an.n88 >= 80 && an.off === 0 && an.vb === '0 0 1000 1000', an);
  ok('nenhum arquivo local falhou ao carregar (simbolos/, diagramas/, scripts)', falhas.length === 0, falhas.slice(0, 5));
  ok('nenhum erro de JavaScript na página', errs.length === 0, errs.slice(0, 5));
  await browser.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
