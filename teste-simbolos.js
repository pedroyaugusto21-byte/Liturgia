/* Cada entrada do SYMBOL_CATALOG (ouranos-data.js) precisa do arquivo simbolos/<f>.png (a aba Estrelas usa f);
   e o anel das constelações (coelum-constelacoes.js) monta o nome a partir de n: simbolos/<n com "_">.png e diagramas/<n sem espaço>.png.
   Node puro:  node tests/teste-simbolos.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(RAIZ, 'ouranos-data.js'), 'utf8') + ';this.CAT = SYMBOL_CATALOG;', ctx);
const CAT = ctx.CAT;
const sem = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '');
const arqSim = fs.readdirSync(path.join(RAIZ, 'simbolos')), arqDiag = fs.readdirSync(path.join(RAIZ, 'diagramas'));
ok('o catálogo tem 88 constelações', CAT.length === 88, CAT.length);
ok('há 88 arquivos em simbolos/ e 88 em diagramas/', arqSim.length === 88 && arqDiag.length === 88, [arqSim.length, arqDiag.length]);
const semArq = CAT.filter((c) => !arqSim.some((f) => path.parse(f).name === c.f)).map((c) => c.a + ':' + c.f);
ok('cada SYMBOL_CATALOG[].f tem o arquivo simbolos/<f>.*', semArq.length === 0, semArq);
ok('f = nome latino com "_" no lugar dos espaços', CAT.every((c) => c.f === sem(c.n).replace(/ /g, '_')), CAT.filter((c) => c.f !== sem(c.n).replace(/ /g, '_')).map((c) => c.f));
const srcOu = fs.readFileSync(path.join(RAIZ, 'ouranos.js'), 'utf8');
/* 8.2.0: o catálogo (e a esfera) montam o nome pelo CoelumRing.arquivo (nome latino com "_"), não por c.f — em Scorpius, Capricornus e Hydra f difere do arquivo */
ok('ouranos.js monta simbolos/<arquivo>.png e diagramas/<arquivo sem _>.png via CoelumRing.arquivo (arquivos reais são .png)', /'simbolos\/'\+encodeURIComponent\(arq\)\+'\.png'/.test(srcOu) && /'diagramas\/'\+encodeURIComponent\(arq\.replace\(\/_\/g,''\)\)\+'\.png'/.test(srcOu) && arqSim.every((f) => f.endsWith('.png')) && arqDiag.every((f) => f.endsWith('.png')));
const semAnel = CAT.filter((c) => !arqSim.includes(sem(c.n).replace(/ /g, '_') + '.png')).map((c) => c.n);
ok('anel (símbolos): simbolos/<n com "_">.png existe para as 88', semAnel.length === 0, semAnel);
const semDiag = CAT.filter((c) => !arqDiag.includes(sem(c.n).replace(/ /g, '') + '.png')).map((c) => c.n);
ok('anel (diagramas): diagramas/<n sem espaço>.png existe para as 88', semDiag.length === 0, semDiag);
console.log(R.join('\n'));
const f = R.filter((l) => l.startsWith('FALHOU')).length;
console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
process.exit(f ? 1 : 0);
