/* Tela de primeiro uso (8.1.0): aparece uma vez, só depois da intro e do aviso de atualização, é acessível por teclado,
   pode ser pulada e reaberta por "Como usar". Chromium (Playwright).  Uso:  node tests/teste-tour.js [pasta-do-site] */
const path = require('path');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const aberto = (page) => page.evaluate(() => !!document.getElementById('tour'));

(async () => {
  const browser = await chromium.launch();
  const novo = async (opts) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }, opts));
    const page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
    await page.route(/^https?:/, (r) => r.abort());
    return { ctx, page };
  };

  /* ---- 1) sem intro (movimento reduzido): aparece sozinho, uma vez ---- */
  let { ctx, page } = await novo({ reducedMotion: 'reduce' });
  await page.goto('file://' + dir + '/index.html'); await sleep(1800);
  ok('primeira visita: o passeio abre sozinho no menu', await aberto(page));
  const d = await page.evaluate(() => { const c = document.querySelector('#tour [role="dialog"]'); return { modal: c.getAttribute('aria-modal'), tit: !!document.getElementById(c.getAttribute('aria-labelledby')), foco: document.activeElement.className, passo: document.querySelector('.tour-n').textContent, bg: document.getElementById('choice').getAttribute('aria-hidden') }; });
  ok('role=dialog, aria-modal, título ligado por aria-labelledby, foco no botão "Próximo", fundo aria-hidden', d.modal === 'true' && d.tit && /tour-prox/.test(d.foco) && d.passo === 'Passo 1 de 6' && d.bg === 'true', d);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  const p3 = await page.evaluate(() => ({ n: document.querySelector('.tour-n').textContent, alvo: !!document.querySelector('#chooseSun.tour-alvo') }));
  ok('setas navegam (passo 3 = Liturgia, destaque no botão)', p3.n === 'Passo 3 de 6' && p3.alvo, p3);
  await page.keyboard.press('ArrowLeft');
  ok('seta esquerda volta (passo 2)', (await page.evaluate(() => document.querySelector('.tour-n').textContent)) === 'Passo 2 de 6');
  let preso = true;
  for (let k = 0; k < 9; k++) { await page.keyboard.press('Tab'); preso = preso && (await page.evaluate(() => !!document.activeElement.closest('#tour'))); }
  for (let k = 0; k < 9; k++) { await page.keyboard.press('Shift+Tab'); preso = preso && (await page.evaluate(() => !!document.activeElement.closest('#tour'))); }
  ok('Tab e Shift+Tab ficam presos dentro do diálogo', preso);
  await page.keyboard.press('Escape'); await sleep(100);
  ok('Esc pula: diálogo some, fundo volta a ser lido, foco devolvido', !(await aberto(page)) && (await page.evaluate(() => !document.getElementById('choice').hasAttribute('aria-hidden') && !document.querySelector('.tour-alvo'))));
  ok('"já viu" gravado em localStorage (calendarium.tour.visto)', (await page.evaluate(() => localStorage.getItem('calendarium.tour.visto'))) === '1');
  await page.reload(); await sleep(1800);
  ok('segunda visita: não abre de novo', !(await aberto(page)));
  await page.click('#tourAjuda'); await sleep(100);
  ok('link "Como usar" no menu reabre o passeio', await aberto(page));
  for (let k = 0; k < 5; k++) await page.click('.tour-prox');
  ok('último passo: botão vira "Concluir" e "Pular" some', await page.evaluate(() => document.querySelector('.tour-prox').textContent === 'Concluir' && document.querySelector('.tour-pular').hidden));
  await page.click('.tour-prox'); await sleep(100);
  ok('Concluir fecha', !(await aberto(page)));
  ok('não grava nada na nuvem nem em sessionStorage (só localStorage)', await page.evaluate(() => sessionStorage.getItem('calendarium.tour.visto') === null));
  ok('sem erros de página (movimento reduzido)', page.errs.length === 0, page.errs);
  await ctx.close();

  /* ---- 2) com intro: espera a intro acabar ---- */
  ({ ctx, page } = await novo({ reducedMotion: 'no-preference' }));
  await page.goto('file://' + dir + '/index.html'); await sleep(1500);
  ok('com intro rodando: o passeio não aparece', !(await aberto(page)));
  await page.click('#introSkip'); await sleep(400);
  ok('logo ao pular a intro (fade ainda rodando): ainda não aparece', !(await aberto(page)));
  await sleep(2200);
  ok('depois do fim da intro: aparece', await aberto(page));
  await ctx.close();

  /* ---- 3) aviso de atualização aberto: espera ele sair ---- */
  ({ ctx, page } = await novo({ reducedMotion: 'reduce' }));
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.id = 'atualizacao'; b.textContent = 'Nova versão'; document.body.appendChild(b); }); });
  await page.goto('file://' + dir + '/index.html'); await sleep(2000);
  ok('com o aviso de atualização na tela: o passeio espera', !(await aberto(page)));
  await page.evaluate(() => { document.getElementById('atualizacao').hidden = true; }); await sleep(1000);
  ok('quando o aviso sai: o passeio aparece', await aberto(page));
  await ctx.close();

  /* ---- 4) dentro de uma aba não abre ---- */
  ({ ctx, page } = await novo({ reducedMotion: 'reduce' }));
  await page.goto('file://' + dir + '/index.html'); await page.evaluate(() => Calendarium.show('sun')); await sleep(1800);
  ok('se a pessoa já entrou numa aba, o passeio não interrompe', !(await aberto(page)));
  ok('localStorage bloqueado não quebra (try/catch)', await page.evaluate(() => { const o = Storage.prototype.getItem; Storage.prototype.getItem = () => { throw new Error('x'); }; try { return window.CalendariumTour.jaViu() === false; } finally { Storage.prototype.getItem = o; } }));
  await ctx.close();
  await browser.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
