/* Item 50 (8.1.0): nenhum círculo do Mapa Astral é desenhado como arco quase fechado (ponto final 499.9).
   Node puro:  node tests/teste-arco-fantasma.js */
const fs = require('fs');
const path = require('path');
const { carregar } = require('./_ambiente');
process.env.TZ = 'America/Sao_Paulo';
const RAIZ = path.join(__dirname, '..');
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const fontes = fs.readdirSync(RAIZ).filter((f) => /\.js$/.test(f) && !/^teste-/.test(f));
ok('nenhum .js do app contém "499.9"', fontes.every((f) => !/499\.9/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8'))), fontes.filter((f) => /499\.9/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8'))));
const amb = carregar(['ouranos-data.js', 'ouranos-calc.js', 'coelum-constelacoes.js']);
const C = amb.ctx.OuranosCalc, Ring = amb.ctx.CoelumRing;
const A = C.computeAstral(new Date('2026-12-21T12:00:00-03:00'), { lat: -23.55, lon: -46.63, src: 'gps' });
for (const [vista, modo] of [['simbolos', '35'], ['diagramas', '35'], ['simbolos', '88'], ['diagramas', '88']]) {
  Ring.set({ on: true, view: vista, mode: modo });
  const svg = C.buildAstralSVG(A);
  ok(`anel ${vista}/${modo}: o SVG não tem arco com diferença 499.9`, !/499\.9/.test(svg));
  const faixa = (svg.match(/<path d="(M500 [^"]*)" fill-rule="evenodd"/) || [])[1];
  ok(`anel ${vista}/${modo}: a faixa é feita de meias-voltas (4 arcos de 180°, cada um terminando no ponto oposto)`, !!faixa && (faixa.match(/A[\d.]+ [\d.]+ 0 0 [01] 500 /g) || []).length === 4 && !/ 0 1 [01] /.test(faixa), faixa);
}
Ring.set({ on: false }); ok('anel desligado: SVG original, também sem 499.9', !/499\.9/.test(C.buildAstralSVG(A)));
console.log(R.join('\n'));
const f = R.filter((l) => l.startsWith('FALHOU')).length;
console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
process.exit(f ? 1 : 0);
