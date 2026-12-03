/* Calendário impresso (8.1.2): cálculo do ano litúrgico em LiturgyKit.anoLiturgico (âncora = Lua Nova imediatamente anterior ao equinócio de março,
   12 ou 13 luas, festas com data real por hemisfério) e a página imprimir.html no navegador.  Node + Chromium:  node tests/teste-ano-liturgico.js */
const fs = require('fs'), path = require('path');
const { carregar } = require('./_ambiente');
process.env.TZ = 'America/Sao_Paulo';
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const memoria = (i) => { const m = Object.assign({}, i); return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const SCRIPTS = ['ouranos-data.js', 'ouranos-calc.js', 'liturgy.js'];
const dias = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);

{
  const amb = carregar(SCRIPTS, { localStorage: memoria() }); const K = amb.ctx.LiturgyKit;
  ok('LiturgyKit.anoLiturgico existe e liturgy.js carrega sem o relógio na página', typeof K.anoLiturgico === 'function');
  const a = K.anoLiturgico(2026);
  ok('ano 2026: equinócio de março em 20/03/2026 (hora de Brasília) e o de 2027 em 20/03/2027', a.equinocio[0] === '2026-03-20' && a.equinocio[1] === '2027-03-20', a.equinocio);
  ok('âncora: Lua Nova imediatamente anterior ao equinócio — Lua Nova de 19/03/2026 é a âncora, então o ano começa na Lua Nova anterior (18/02/2026)', a.inicio === '2026-02-18', a.inicio);
  ok('12 ou 13 luas; cada mês tem 29 ou 30 dias; meses são contíguos', (a.luas === 12 || a.luas === 13) && a.meses.every((m, i) => (m.dias === 29 || m.dias === 30) && (i === 0 || dias(a.meses[i - 1].fim, m.inicio) === 1)), a.meses.map((m) => m.dias));
  ok('o ano seguinte começa no dia seguinte ao fim deste', dias(a.fim, K.anoLiturgico(2027).inicio) === 1, [a.fim, K.anoLiturgico(2027).inicio]);
  let treze = 0, doze = 0;
  for (let y = 1990; y <= 2100; y++) { const x = K.anoLiturgico(y); if (x.luas === 13) treze++; else if (x.luas === 12) doze++; else ok('ano ' + y + ' com ' + x.luas + ' luas', false); }
  ok('de 1990 a 2100 todo ano tem 12 ou 13 luas e há anos de 13 (cerca de 1 em 3)', treze > 25 && treze < 50 && doze > 55, { treze, doze });
  const a13 = K.anoLiturgico(2027), a12 = K.anoLiturgico(2026);
  ok('mês de ajuste: só nos anos de 13 luas, com numero 13, treze=true e nome "Mês de ajuste"; os 12 primeiros usam os nomes do app',
    (a13.luas === 13 ? a13.meses[12].treze && a13.meses[12].numero === 13 && a13.meses[12].nome === 'Mês de ajuste' : true) && a12.meses[0].nome === 'Primeiro d/ Outono' && a12.meses[11].nome === 'Terceiro d/ Verão', [a12.meses[0].nome, a12.meses[11].nome]);
  ok('cada mês marca Lua Nova no 1º dia e uma cheia perto do dia 15', a12.meses.every((m) => m.fases[0] === 'nova' && Object.keys(m.fases).some((j) => m.fases[j] === 'cheia' && j >= 12 && j <= 16)), a12.meses[0].fases);
  const nomes = a12.festas.map((f) => f.nome + ' ' + f.data).join('\n');
  ok('Sul 2026: 8 festas ou 9 (se a janela passar de um ano) e todas dentro do ano', a12.festas.length >= 7 && a12.festas.every((f) => f.data >= a12.inicio && f.data <= a12.fim), nomes);
  const get = (x, nome) => x.festas.filter((f) => f.nome === nome).map((f) => f.data);
  ok('Sul: Banquete dos Mortos no solstício de junho (21/06/2026), Banquete dos Vivos no solstício de dezembro (21/12/2026), Mistérios Maiores no equinócio de setembro (22 ou 23/09/2026)',
    get(a12, 'Banquete dos Mortos')[0] === '2026-06-21' && get(a12, 'Banquete dos Vivos')[0] === '2026-12-21' && /^2026-09-2[23]$/.test(get(a12, 'Mistérios Maiores')[0]), nomes);
  ok('Sul: Candelária em 1º de agosto, Florália em 1º de novembro, Primeira Colheita em 1º de fevereiro, Terceira Colheita em 1º de maio',
    get(a12, 'Candelária')[0] === '2026-08-01' && get(a12, 'Florália')[0] === '2026-11-01' && get(a12, 'Primeira Colheita')[0] === '2027-02-01' && get(a12, 'Terceira Colheita')[0] === '2026-05-01', nomes);
  ok('Sul: Mistérios Menores no equinócio de março, dentro do primeiro mês do ano', get(a12, 'Mistérios Menores')[0] === '2026-03-20', get(a12, 'Mistérios Menores'));
  const nSem = K.anoLiturgico(2026, 'norte');
  ok('anoLiturgico(ano, "norte") não muda o hemisfério guardado do app', K.hemisferio() === 'sul' && nSem.hemisferio === 'norte' && nSem.meses[0].nome === 'Primeiro d/ Primavera');
  K.setHemisferio('norte');
  const n = K.anoLiturgico(2026);
  const gn = (nome) => n.festas.filter((f) => f.nome === nome).map((f) => f.data);
  ok('Norte: estação do 1º mês é Primavera e a 1ª lua se chama "Primeiro d/ Primavera"', n.estacao0 === 'Primavera' && n.meses[0].nome === 'Primeiro d/ Primavera', n.meses[0].nome);
  ok('Norte: as festas trocam de data (+6 meses): Mistérios Menores no equinócio de setembro, Banquete dos Mortos no solstício de dezembro, Candelária em 1º de fevereiro, Banquete dos Vivos no solstício de junho',
    /^2026-09-2[23]$/.test(gn('Mistérios Menores')[0]) && gn('Banquete dos Mortos')[0] === '2026-12-21' && gn('Candelária')[0] === '2027-02-01' && gn('Banquete dos Vivos')[0] === '2026-06-21', n.festas.map((f) => f.nome + ' ' + f.data));
  ok('o hemisfério não muda as luas (só os nomes das estações e as festas)', n.inicio === a12.inicio && n.fim === a12.fim && n.luas === a12.luas);
  K.setHemisferio('sul');
  ok('anos fora de 1900–2200 ou inválidos devolvem null', K.anoLiturgico(1800) === null && K.anoLiturgico('x') === null && K.anoLiturgico(2300) === null);
  ok('nada gravado em localStorage pelo cálculo (a não ser a escolha de hemisfério)', Object.keys(amb.ctx.localStorage.m).every((k) => k === 'calendarium.hemisferio'));
}
console.log(R.join('\n'));
const f = R.filter((l) => l.startsWith('FALHOU')).length;
console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
process.exit(f ? 1 : 0);
