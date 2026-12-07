/* Calendário impresso (8.1.0): página imprimir.html — prévia, papel A4/A3, roda circular mensal, mês de ajuste, festas pessoais,
   cabe em UMA folha ao imprimir (PDF), link no app, funciona sem rede.  Chromium (Playwright).  Uso:  node tests/teste-imprimir.js [pasta-do-site] */
const path = require('path'), fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/home/claude/.npm-global/lib/node_modules/playwright').chromium; }
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const { execFileSync } = require('child_process');
const paginasPdf = (b) => {   /* pdfinfo (poppler) quando existe; senão conta os objetos /Type /Page */
  try { const f = path.join(require('os').tmpdir(), 'cal-' + process.pid + '.pdf'); fs.writeFileSync(f, b); const o = execFileSync('pdfinfo', [f]).toString(); fs.unlinkSync(f); return +/Pages:\s+(\d+)/.exec(o)[1]; }
  catch (e) { return (b.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; }
};
const url = (q) => 'file://' + dir + '/imprimir.html' + (q || '');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = [], externas = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/^https?:/, (r) => { externas.push(r.request().url()); return r.abort(); });

  /* ---- 12 luas: 2026 ---- */
  await page.goto(url('?ano=2026&papel=a4&pessoais=0')); await sleep(500);
  const g = await page.evaluate(() => ({
    h2: document.querySelector('.cab h2').textContent, linhas: document.querySelectorAll('.grade tbody tr').length, cab: document.querySelectorAll('.grade thead th').length,
    celulas: document.querySelectorAll('.grade td.d').length, vazias: document.querySelectorAll('.grade td.vazio').length,
    festas: document.querySelectorAll('.festas li').length, fest: document.querySelectorAll('td.fest').length, novas: document.querySelectorAll('td.f-nova').length, cheias: document.querySelectorAll('td.f-cheia').length,
    m13: !!document.querySelector('.m13'), pagina: document.getElementById('estiloPagina').textContent, papel: document.getElementById('folha').dataset.papel, estado: document.getElementById('estado').textContent }));
  ok('2026: título "Ano Litúrgico 2026–2027", 12 linhas de lua, 31 cabeçalhos (rótulo + 30 dias)', g.h2 === 'Ano Litúrgico 2026–2027' && g.linhas === 12 && g.cab === 31, g);
  ok('cada linha tem 30 células (dias + vazias) e não há símbolo do 13º mês em ano de 12 luas', g.celulas + g.vazias === 12 * 30 && !g.m13, g);
  ok('12 Luas Novas, 12 Luas Cheias marcadas; 8 festas na legenda e 8 células destacadas', g.novas === 12 && g.cheias === 12 && g.festas === 8 && g.fest === 8, g);
  ok('@page = A4 paisagem, sem margem do navegador (a folha tem a própria)', /size:\s*A4 landscape/.test(g.pagina) && g.papel === 'a4', g.pagina);
  ok('região aria-live informa a prévia pronta', /Prévia pronta: 12 luas/.test(g.estado), g.estado);
  ok('roda circular mensal é gerada como imagem SVG e pode ser trocada pelo mês escolhido', await page.evaluate(() => { const r=document.querySelector('.roda-pagina .roda-impressa svg'); const m=document.getElementById('mesCircular'); m.value='10'; m.dispatchEvent(new Event('change')); return !!r && r.getAttribute('viewBox')==='0 0 620 620' && /novembro/i.test(document.querySelector('.roda-pagina h3').textContent); }));
  const a11y = await page.evaluate(() => ({ cap: !!document.querySelector('.grade caption'), scopeRow: document.querySelectorAll('tbody th[scope="row"]').length, scopeCol: document.querySelectorAll('thead th[scope="col"]').length, lang: document.documentElement.lang, h1: document.querySelectorAll('h1').length,
    rotulos: [...document.querySelectorAll('.painel label, .painel legend')].length, srFesta: !![...document.querySelectorAll('td.fest .sr')].find((e) => /festa:/.test(e.textContent)), tt: !![...document.querySelectorAll('td.fest')].find((e) => /\d{4}/.test(e.title)) }));
  ok('acessível: caption, th scope=row/col, lang pt-BR, um h1, rótulos nos controles, texto para leitor de tela nas festas', a11y.cap && a11y.scopeRow === 12 && a11y.scopeCol === 31 && a11y.lang === 'pt-BR' && a11y.h1 === 1 && a11y.rotulos >= 6 && a11y.srFesta && a11y.tt, a11y);

  /* ---- PDF ---- */
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  ok('PDF A4 2026: duas folhas, e o painel de controles não é impresso', paginasPdf(pdf) === 2, paginasPdf(pdf));
  ok('na impressão o painel some (display:none)', await page.evaluate(() => { document.documentElement.setAttribute('x', ''); return true; }) && (await page.emulateMedia({ media: 'print' }), await page.evaluate(() => getComputedStyle(document.getElementById('painel')).display)) === 'none');
  await page.emulateMedia({ media: null });

  /* ---- A3 + escuro ---- */
  await page.check('input[name="papel"][value="a3"]'); const esc = await page.evaluate(() => ({ papel: document.getElementById('folha').dataset.papel, tema: document.body.dataset.tema, fundo: getComputedStyle(document.getElementById('folha')).backgroundColor, pag: document.getElementById('estiloPagina').textContent, ls: localStorage.getItem('calendarium.imprimir.papel') }));
  ok('A3: @page A3 e preferência do papel em calendarium.imprimir.*; não existe seletor de tema claro/escuro', esc.papel === 'a3' && esc.tema === undefined && /A3 landscape/.test(esc.pag) && esc.ls === 'a3', esc);
  const pdf3 = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  ok('PDF A3 com a roda circular: duas folhas (calendário anual + roda mensal)', paginasPdf(pdf3) === 2, paginasPdf(pdf3));
  if (process.argv[3]) { fs.writeFileSync(path.join(process.argv[3], 'calendario-2026-a3-escuro.pdf'), pdf3); fs.writeFileSync(path.join(process.argv[3], 'calendario-2026-a4-claro.pdf'), pdf); }

  /* ---- 13 luas: 2025 ---- */
  await page.goto(url('?ano=2025&papel=a4&pessoais=0')); await sleep(400);
  const t = await page.evaluate(() => ({ linhas: document.querySelectorAll('.grade tbody tr').length, m13: !!document.querySelector('tr.treze .m13'), nome: document.querySelector('tr.treze .rt b').textContent, lab: document.querySelector('.m13').getAttribute('aria-label'), nota: /Mês de ajuste/.test(document.querySelector('.leg').textContent), cab: document.querySelector('.cab p').textContent, txt13: document.querySelector('.m13 text').textContent }));
  ok('2025 (13 luas): linha extra com o símbolo de lua crescente voltada para baixo e "13", nome "Mês de ajuste", nota na legenda', t.linhas === 13 && t.m13 && t.nome === 'Mês de ajuste' && t.txt13 === '13' && /mês de ajuste/i.test(t.lab) && t.nota && /13 luas/.test(t.cab), t);
  const geo = await page.evaluate(() => { const m = document.querySelector('.m13 mask circle'), c = document.querySelector('.m13 > circle'); return { cyInterno: +m.getAttribute('cy'), cyExterno: +c.getAttribute('cy') }; });
  ok('a lua do 13º mês é crescente "para baixo": o recorte está abaixo do centro, ficando as pontas voltadas para baixo', geo.cyInterno > geo.cyExterno, geo);
  const pdf13 = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  ok('PDF A4 com 13 luas: ainda uma única folha', paginasPdf(pdf13) === 1, paginasPdf(pdf13));

  /* ---- hemisfério Norte ---- */
  await page.goto(url('?ano=2026&h=norte&pessoais=0')); await sleep(300);
  const nort = await page.evaluate(() => ({ nome: document.querySelector('tbody tr th .rt b').textContent, cab: document.querySelector('.cab p').textContent, hemiApp: localStorage.getItem('calendarium.hemisferio'), festas: [...document.querySelectorAll('.festas li')].map((l) => l.textContent) }));
  ok('Norte: 1ª lua "Primeiro d/ Primavera", cabeçalho diz Hemisfério Norte, festas nas datas do Norte; a escolha do app não muda', nort.nome === 'Primeiro d/ Primavera' && /Hemisfério Norte/.test(nort.cab) && nort.hemiApp === null && nort.festas.some((x) => /Candelária.*01\/02\/2027/.test(x)), nort);

  /* ---- festas pessoais ---- */
  await page.goto(url('?ano=2026&h=sul&pessoais=0')); await sleep(300);
  await page.evaluate(async () => { try { await Festas.add({ data: '2026-10-12', nome: 'Aniversário de teste', descricao: '' }); } catch (e) { window.__erroAdd = String(e); } });
  await sleep(300);
  await page.check('#pessoais'); await sleep(200);
  const pe = await page.evaluate(() => ({ cels: document.querySelectorAll('td.pess').length, leg: document.querySelector('.pessoais') ? document.querySelector('.pessoais').textContent : '', ls: localStorage.getItem('calendarium.imprimir.pessoais'), erro: window.__erroAdd || '' }));
  ok('festas pessoais: ligadas pela caixa, marcam a célula e entram na legenda (e a escolha fica em calendarium.imprimir.pessoais)', pe.cels === 1 && /Aniversário de teste/.test(pe.leg) && pe.ls === '1', pe);
  await page.uncheck('#pessoais'); await sleep(150);
  ok('desligadas: somem da folha', await page.evaluate(() => document.querySelectorAll('td.pess').length === 0 && !document.querySelector('.pessoais')));

  /* ---- teclado e prévia ---- */
  await page.focus('#ano'); await page.fill('#ano', '2030'); await page.keyboard.press('Enter'); await page.dispatchEvent('#ano', 'change'); await sleep(200);
  ok('mudar o ano refaz a folha (2030–2031)', (await page.evaluate(() => document.querySelector('.cab h2').textContent)) === 'Ano Litúrgico 2030–2031');
  await page.click('#anoMais'); await page.click('#anoMais'); await sleep(100);
  ok('botões ‹ › mudam o ano', (await page.evaluate(() => document.getElementById('ano').value)) === '2032');
  await page.setViewportSize({ width: 390, height: 800 }); await sleep(200);
  const cel = await page.evaluate(() => ({ zoom: document.getElementById('folha').style.zoom, scrollX: document.documentElement.scrollWidth <= window.innerWidth + 2 }));
  ok('no celular a prévia é reduzida para caber na largura (sem rolagem lateral da página)', +cel.zoom > 0 && +cel.zoom < 1 && cel.scrollX, cel);
  ok('nenhuma requisição externa (fontes locais) e sem erros de página', externas.length === 0 && errs.length === 0, { externas, errs });

  /* ---- link no app ---- */
  const app = await ctx.newPage();
  await app.route(/^https?:/, (r) => r.abort());
  await app.goto('file://' + dir + '/index.html'); await app.evaluate(() => sessionStorage.setItem('calendarium.intro.visto', '1')); await app.reload(); await sleep(300);
  await app.evaluate(() => Calendarium.show('sun')); await sleep(200);
  ok('Liturgia tem o link "Calendário impresso" para imprimir.html', await app.evaluate(() => { const a = document.getElementById('btnImprimir'); return !!a && a.tagName === 'A' && a.getAttribute('href') === 'imprimir.html' && /impresso/i.test(a.textContent); }));
  /* ---- sw ---- */
  const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  ok('sw.js guarda imprimir.html, imprimir.js, imprimir.css e as fontes locais, e cada página navegada tem a própria cópia', ['imprimir.html', 'imprimir.js', 'imprimir.css', 'fonts.css', 'fonts/inter-latin-400-normal.woff2'].every((f) => sw.includes("'" + f + "'")) && /imprimir\\\.html/.test(sw));
  await browser.close();
  console.log(R.join('\n'));
  const f = R.filter((l) => l.startsWith('FALHOU')).length;
  console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
  process.exit(f ? 1 : 0);
})();
