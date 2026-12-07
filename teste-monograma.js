/* Monograma "PA" no menu inicial (8.0.2). Chromium (Playwright).  Uso: node tests/teste-monograma.js [pasta-do-site] */
const path = require('path'), fs = require('fs');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const R = []; const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
(async () => {
  const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  ['1x-50px', '2x-100px', '3x-150px'].forEach((v) => ok('sw.js guarda monograma-dourado-' + v + '.png', sw.includes('assets/img/monograma-dourado-' + v + '.png') && fs.existsSync(path.join(dir, 'assets/img/monograma-dourado-' + v + '.png'))));
  const browser = await chromium.launch();
  for (const [larg, dpr] of [[1280, 1], [390, 3]]) {
    const ctx = await browser.newContext({ viewport: { width: larg, height: 844 }, deviceScaleFactor: dpr, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.route(/^https?:/, (r) => r.abort());
    await page.goto('file://' + dir + '/index.html'); await page.evaluate(() => sessionStorage.setItem('calendarium.intro.visto', '1')); await page.reload();
    await page.evaluate(() => { document.getElementById('intro') && document.getElementById('intro').remove(); Calendarium.menu(); }); await page.waitForTimeout(1200);
    const m = await page.evaluate(() => {
      const i = document.querySelector('.choice-monograma'), t = document.getElementById('choiceTitle'), b = document.querySelector('.choice-btns'), c = document.getElementById('choice');
      const ri = i.getBoundingClientRect(), rt = t.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const cx = (r) => r.left + r.width / 2;
      return { alt: i.getAttribute('alt'), aria: i.getAttribute('aria-hidden'), w: i.getAttribute('width'), h: i.getAttribute('height'), altura: ri.height, larg: ri.width, srcset: i.getAttribute('srcset'),
        gap: rt.top - ri.bottom, cxI: cx(ri), cxT: cx(rt), cxB: cx(rb), vw: document.documentElement.clientWidth, atual: i.currentSrc.replace(/^.*\//, ''), natural: i.naturalWidth, rolagem: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        pai: i.parentElement.className, filtro: getComputedStyle(i).filter, botoes: [...document.querySelectorAll('.choice-btn')].map((e) => Math.round(e.getBoundingClientRect().width)) };
    });
    const rot = larg + 'px@' + dpr + 'x';
    ok(rot + ' decorativo (alt vazio, aria-hidden), width/height declarados 47×50', m.alt === '' && m.aria === 'true' && m.w === '47' && m.h === '50', m);
    ok(rot + ' altura 50px, largura automática (~47px), 20px até o título', Math.round(m.altura) === 50 && Math.abs(m.larg - 47) < 1 && Math.abs(m.gap - 20) < 1, [m.altura, m.larg, m.gap]);
    ok(rot + ' monograma, título e botões centralizados no mesmo eixo; sem rolagem horizontal', Math.abs(m.cxI - m.vw / 2) < 1.5 && Math.abs(m.cxT - m.vw / 2) < 1.5 && Math.abs(m.cxB - m.vw / 2) < 1.5 && !m.rolagem, m);
    ok(rot + ' botões do menu com o tamanho de antes (' + (larg > 560 ? 132 : 104) + 'px)', m.botoes.length === 5 && m.botoes.every((w) => Math.abs(w - (larg > 560 ? 132 : 104)) <= 1), m.botoes);
    ok(rot + ' imagem escolhida pelo srcset: ' + m.atual, dpr === 1 ? /1x-50px/.test(m.atual) : /3x-150px/.test(m.atual), m.atual);
    ok(rot + ' brilho dourado sutil e sem erros de JavaScript', /drop-shadow/.test(m.filtro) && errs.length === 0, [m.filtro, errs]);
    if (larg === 390) await page.screenshot({ path: process.env.CAPTURA || '/tmp/menu-mobile.png' });
    await ctx.close();
  }
  await browser.close();
  console.log(R.join('\n')); const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações')); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
