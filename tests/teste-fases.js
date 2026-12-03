/* Nomes e faixas das 8 fases da Lua iguais em TODAS as abas (Liturgia, Lunar, Urano/Mapa Astral).
   Node puro:  node tests/teste-fases.js */
const fs = require('fs');
const path = require('path');
const { carregar } = require('./_ambiente');
process.env.TZ = 'America/Sao_Paulo';
const RAIZ = path.join(__dirname, '..');
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const NOMES = ['Lua Nova', 'Crescente Côncava', 'Quarto Crescente', 'Crescente Convexa', 'Lua Cheia', 'Minguante Convexa', 'Quarto Minguante', 'Minguante Côncava'];
const lista = (arq, re) => { const m = re.exec(fs.readFileSync(path.join(RAIZ, arq), 'utf8')); return m ? eval(m[1]) : null; };
ok('liturgy.js: PHASES = os 8 nomes padrão', JSON.stringify(lista('liturgy.js', /const PHASES = (\[[^\]]*\])/)) === JSON.stringify(NOMES));
ok('lunar.js: PHASE_NAMES = os 8 nomes padrão', JSON.stringify(lista('lunar.js', /const PHASE_NAMES\s*= (\[[^\]]*\])/)) === JSON.stringify(NOMES));
ok('astral-calc.js: PHASES = os 8 nomes padrão', JSON.stringify(lista('astral-calc.js', /var PHASES = (\[[^\]]*\])/)) === JSON.stringify(NOMES));
ok('ouranos-calc.js: PHASE_NAMES = os 8 nomes padrão', JSON.stringify(lista('ouranos-calc.js', /const PHASE_NAMES = (\[[^\]]*\])/)) === JSON.stringify(NOMES));

/* faixa do índice da Lunar (centrada): extrai phaseIdx de lunar.js */
const phaseIdx = new Function('return ' + /(function phaseIdx\(age\)\s*\{[^}]*\})/.exec(fs.readFileSync(path.join(RAIZ, 'lunar.js'), 'utf8'))[1])();
const CIC = 29.53058867;
ok('Lunar: faixa centrada — 0° e 359° = Lua Nova; 45° = Crescente Côncava; 270° = Quarto Minguante; 292° ainda Quarto Minguante; 293° = Minguante Côncava',
  [0, 359, 45, 270, 292, 293].map((e) => NOMES[phaseIdx(e / 360 * CIC)]).join('|') === ['Lua Nova', 'Lua Nova', 'Crescente Côncava', 'Quarto Minguante', 'Quarto Minguante', 'Minguante Côncava'].join('|'));

/* Liturgia × Urano/Mapa Astral ao longo de 2 anos (de 6 em 6 h); só pode haver divergência colada a uma fronteira (< 8 h) */
const amb = carregar(['ouranos-data.js', 'ouranos-calc.js', 'mansoes-dados.js', 'mansoes-lunares.js', 'liturgy.js']);
const K = amb.ctx.LiturgyKit, C = amb.ctx.OuranosCalc, M = amb.ctx.MansoesLunares;
const lit = (ms) => K.moonInfo(new Date(ms)).phaseName;
let n = 0, div = 0, longe = 0; const ex = [];
const t0 = Date.UTC(2026, 0, 1);
for (let ms = t0; ms < t0 + 730 * 86400e3; ms += 6 * 3600e3) {
  n++;
  const e = M.elongation(new Date(ms));
  const nome = NOMES[Math.floor((e + 22.5) / 45) % 8];
  if (lit(ms) !== nome) {
    div++;
    const vizinho = lit(ms - 8 * 3600e3) === nome || lit(ms + 8 * 3600e3) === nome;   /* o outro nome aparece a poucas horas: é só a fronteira */
    if (!vizinho) { longe++; if (ex.length < 3) ex.push([new Date(ms).toISOString(), lit(ms), nome]); }
  }
}
ok('Liturgia × elongação (mesma regra do Urano): ' + n + ' instantes, ' + div + ' divergências, todas coladas à fronteira entre fases', longe === 0, ex);
/* Lunar (MansoesLunares) × Urano (ouranos-calc): séries diferentes, mas coladas */
let dmax = 0;
for (let ms = t0; ms < t0 + 730 * 86400e3; ms += 6 * 3600e3) {
  const T = C.centuries(new Date(ms)), e1 = M.elongation(new Date(ms)), e2 = (((C.moonLon(T) - C.sunLon(T)) % 360) + 360) % 360;
  const d = Math.abs(e1 - e2); dmax = Math.max(dmax, Math.min(d, 360 - d));
}
ok('Lunar × Urano: elongação difere menos de 0,5° (≈1 h) em 2 anos — só nomes colados a uma fronteira podem divergir (máx. ' + dmax.toFixed(2) + '°)', dmax < 0.5, dmax);
ok('01/12/2026 (dia do relato): a Liturgia diz o mesmo nome que a faixa centrada da elongação', lit(Date.UTC(2026, 11, 1, 15)) === NOMES[Math.floor((M.elongation(new Date(Date.UTC(2026, 11, 1, 15))) + 22.5) / 45) % 8]);
console.log(R.join('\n'));
const f = R.filter((l) => l.startsWith('FALHOU')).length;
console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
process.exit(f ? 1 : 0);
