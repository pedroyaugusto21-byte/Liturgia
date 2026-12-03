/* ======================================================================
   DADOS ASTRONÔMICOS do módulo Urano (Anima Mundi) — SOMENTE DADOS, sem código.
   Script clássico (sem módulos). As três constantes abaixo são "const" de topo de script: ficam no escopo
   léxico global (NÃO viram propriedades de window) e são lidas por ouranos.js, astral-calc.js e astral.js.
   Nomes e formatos abaixo são contrato com esses arquivos. Carregar antes deles (ver index.html).

   CONVENÇÕES
     ra    ascensão reta, em HORAS decimais (0 ≤ ra < 24; 1 h = 15°)
     dec   declinação, em GRAUS decimais (−90 … +90; negativo = hemisfério sul)
     mag   magnitude aparente visual (sem unidade; MENOR = mais brilhante; Sirius ≈ −1,46)
     Época/equinócio: J2000.0 (é como astral-calc.js trata estes valores, aplicando a precessão a partir dela).
     Precisão gravada: 2 casas decimais em CONSTELLATIONS, 3 em NAMED_STARS.

   CONSTELLATIONS — 35 figuras para o desenho da esfera (não são as 88 oficiais; essas estão em SYMBOL_CATALOG)
     { name:  "Orion"            nome (latim/inglês)
       abbr:  "Ori"             abreviação IAU de 3 letras (liga com SYMBOL_CATALOG[].a)
       stars: [ {ra, dec, mag}, … ]      estrelas do traçado; a posição na lista é o índice usado em "lines"
       lines: [ [i, j], … ] }            segmentos que ligam stars[i] a stars[j]

   NAMED_STARS — 112 estrelas nomeadas
     { n: "Sirius"   nome
       d: "α CMa"     designação (letra de Bayer + constelação)
       ra, dec        como em CONVENÇÕES
       m: -1.46       magnitude aparente visual
       c: "#CFE4FF" } cor "#RRGGBB" (aproximação visual do tipo espectral; astral-calc.js valida e usa "#e8d9b4" se inválida)

   SYMBOL_CATALOG — as 88 constelações oficiais da IAU
     { a: "And"             abreviação IAU
       n: "Andromeda"       nome latino
       p: "Andrômeda"       nome em pt-BR
       f: "Andromeda" }     nome-base do arquivo do símbolo caligráfico
     Regra: f = nome latino (n) com "_" no lugar dos espaços, igual ao arquivo em simbolos/ (ex.: "Canes_Venatici" →
     simbolos/Canes_Venatici.png). Os diagramas (diagramas/) usam o mesmo nome SEM o "_" (CanesVenatici.png).
     O símbolo é o PNG local simbolos/<f>.png (versão recolorida, centralizada no círculo, dos símbolos do site de origem)
     (ouranos.js, buildCatalog). São arquivos da mesma origem: entram no cache do service worker (PASTAS_EXTRAS em
     scripts/gerar-sw.js) e aparecem offline. O teste tests/teste-simbolos.js confere que cada f tem o seu arquivo.

   FONTE E LICENÇA
     · Símbolos caligráficos: Denis Moskowitz, https://www.suberic.net/~dmm/astro/constellations.html
       (crédito exibido no app). Licença não declarada aqui: confirme com o autor antes de redistribuir as imagens.
     · Coordenadas, magnitudes, cores e traçados das figuras: o catálogo de origem NÃO está registrado no repositório.
       PENDENTE (mantenedor): informar a fonte e a licença aqui. Até lá, trate como sem licença declarada.
   ====================================================================== */

const CONSTELLATIONS = [
  {name:"Ursa Major",abbr:"UMa",stars:[{ra:11.06,dec:61.75,mag:1.79},{ra:11.03,dec:56.38,mag:2.37},{ra:11.90,dec:53.69,mag:2.44},{ra:12.26,dec:57.03,mag:3.31},{ra:12.90,dec:55.96,mag:1.77},{ra:13.40,dec:54.93,mag:2.27},{ra:13.79,dec:49.31,mag:1.86}],lines:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]},
  {name:"Ursa Minor",abbr:"UMi",stars:[{ra:2.53,dec:89.26,mag:1.98},{ra:14.85,dec:74.16,mag:2.08},{ra:15.35,dec:71.83,mag:3.00},{ra:16.77,dec:82.04,mag:4.23},{ra:17.54,dec:86.59,mag:4.36},{ra:15.73,dec:77.79,mag:4.32},{ra:16.29,dec:75.76,mag:4.95}],lines:[[0,4],[4,3],[3,5],[5,6],[6,2],[2,1]]},
  {name:"Orion",abbr:"Ori",stars:[{ra:5.92,dec:7.41,mag:0.50},{ra:5.24,dec:-8.20,mag:0.13},{ra:5.42,dec:6.35,mag:1.64},{ra:5.53,dec:-0.30,mag:2.23},{ra:5.60,dec:-1.20,mag:1.69},{ra:5.68,dec:-1.94,mag:1.77},{ra:5.80,dec:-9.67,mag:2.09}],lines:[[0,2],[2,3],[3,4],[4,5],[5,6],[6,1],[1,3],[0,4]]},
  {name:"Scorpius",abbr:"Sco",stars:[{ra:16.49,dec:-26.43,mag:0.96},{ra:17.56,dec:-37.10,mag:1.63},{ra:17.62,dec:-43.00,mag:1.87},{ra:16.01,dec:-22.62,mag:2.32},{ra:16.09,dec:-19.81,mag:2.62},{ra:16.84,dec:-34.29,mag:2.29},{ra:16.60,dec:-28.22,mag:2.82},{ra:17.71,dec:-37.04,mag:1.63}],lines:[[4,3],[3,0],[0,6],[6,5],[5,1],[1,7],[7,2]]},
  {name:"Leo",abbr:"Leo",stars:[{ra:10.14,dec:11.97,mag:1.35},{ra:11.82,dec:14.57,mag:2.14},{ra:10.33,dec:19.84,mag:2.28},{ra:11.24,dec:20.52,mag:2.56},{ra:10.00,dec:23.77,mag:2.98},{ra:11.24,dec:15.43,mag:3.34},{ra:9.76,dec:23.77,mag:2.98}],lines:[[0,2],[2,4],[4,6],[2,3],[3,1],[0,5],[5,1]]},
  {name:"Cassiopeia",abbr:"Cas",stars:[{ra:0.68,dec:56.54,mag:2.23},{ra:0.15,dec:59.15,mag:2.27},{ra:0.95,dec:60.72,mag:2.47},{ra:1.43,dec:60.24,mag:2.68},{ra:1.91,dec:63.67,mag:3.38}],lines:[[1,0],[0,2],[2,3],[3,4]]},
  {name:"Crux",abbr:"Cru",stars:[{ra:12.44,dec:-63.10,mag:0.76},{ra:12.80,dec:-59.69,mag:1.25},{ra:12.52,dec:-57.11,mag:1.64},{ra:12.25,dec:-58.75,mag:2.80}],lines:[[0,2],[3,1]]},
  {name:"Canis Major",abbr:"CMa",stars:[{ra:6.75,dec:-16.72,mag:-1.46},{ra:6.98,dec:-28.97,mag:1.50},{ra:7.14,dec:-26.39,mag:1.84},{ra:6.38,dec:-17.96,mag:1.98},{ra:7.40,dec:-29.30,mag:2.45},{ra:6.34,dec:-30.06,mag:3.02}],lines:[[3,0],[0,2],[2,1],[2,4],[3,5],[5,1]]},
  {name:"Cygnus",abbr:"Cyg",stars:[{ra:20.69,dec:45.28,mag:1.25},{ra:20.37,dec:40.26,mag:2.20},{ra:20.77,dec:33.97,mag:2.46},{ra:19.51,dec:27.96,mag:3.08},{ra:19.75,dec:45.13,mag:2.87}],lines:[[0,1],[1,2],[1,3],[4,1]]},
  {name:"Lyra",abbr:"Lyr",stars:[{ra:18.62,dec:38.78,mag:0.03},{ra:18.83,dec:33.36,mag:3.45},{ra:18.98,dec:32.69,mag:3.24},{ra:18.91,dec:36.90,mag:4.30}],lines:[[0,1],[0,3],[3,2],[1,2]]},
  {name:"Aquila",abbr:"Aql",stars:[{ra:19.85,dec:8.87,mag:0.77},{ra:19.77,dec:10.61,mag:2.72},{ra:19.92,dec:6.41,mag:3.71},{ra:19.43,dec:3.11,mag:3.36},{ra:19.10,dec:-4.88,mag:3.44}],lines:[[1,0],[0,2],[2,3],[3,4]]},
  {name:"Taurus",abbr:"Tau",stars:[{ra:4.60,dec:16.51,mag:0.85},{ra:5.44,dec:28.61,mag:1.65},{ra:3.79,dec:24.11,mag:2.87},{ra:5.63,dec:21.14,mag:3.03},{ra:4.48,dec:15.87,mag:3.40}],lines:[[0,4],[0,1],[1,3],[2,0]]},
  {name:"Gemini",abbr:"Gem",stars:[{ra:7.76,dec:28.03,mag:1.14},{ra:7.58,dec:31.89,mag:1.58},{ra:6.63,dec:16.40,mag:1.93},{ra:6.38,dec:22.51,mag:2.88},{ra:6.73,dec:25.13,mag:3.06}],lines:[[1,0],[1,3],[3,4],[4,2],[0,2]]},
  {name:"Virgo",abbr:"Vir",stars:[{ra:13.42,dec:-11.16,mag:0.97},{ra:12.69,dec:-1.45,mag:2.74},{ra:13.04,dec:10.96,mag:2.83},{ra:12.93,dec:3.40,mag:3.38}],lines:[[0,1],[1,3],[3,2]]},
  {name:"Sagittarius",abbr:"Sgr",stars:[{ra:18.40,dec:-34.38,mag:1.85},{ra:18.92,dec:-26.30,mag:2.02},{ra:19.04,dec:-29.88,mag:2.59},{ra:18.35,dec:-29.83,mag:2.70},{ra:18.47,dec:-25.42,mag:2.81},{ra:18.10,dec:-30.42,mag:2.99},{ra:19.12,dec:-27.67,mag:3.32}],lines:[[5,3],[3,0],[0,4],[4,1],[1,2],[2,6],[3,4]]},
  {name:"Centaurus",abbr:"Cen",stars:[{ra:14.66,dec:-60.84,mag:-0.27},{ra:14.06,dec:-60.37,mag:0.61},{ra:14.11,dec:-36.37,mag:2.06},{ra:13.67,dec:-53.47,mag:2.31},{ra:14.59,dec:-42.16,mag:2.35}],lines:[[0,1],[1,3],[3,2],[2,4],[4,0]]},
  {name:"Perseus",abbr:"Per",stars:[{ra:3.41,dec:49.86,mag:1.79},{ra:3.14,dec:40.96,mag:2.12},{ra:3.72,dec:47.79,mag:3.01},{ra:3.96,dec:40.01,mag:2.88},{ra:3.90,dec:31.88,mag:2.85}],lines:[[0,1],[0,2],[2,3],[3,4]]},
  {name:"Andromeda",abbr:"And",stars:[{ra:0.14,dec:29.09,mag:2.06},{ra:1.16,dec:35.62,mag:2.05},{ra:2.07,dec:42.33,mag:2.17},{ra:0.66,dec:30.86,mag:3.27}],lines:[[0,3],[3,1],[1,2]]},
  /* Boötes: o índice 3 era cópia do índice 2 (η Boo) e não tinha linha. Agora é δ Boo (Princeps), J2000/ICRS:
     RA 15h15m30,16s = 15,2584 h · Dec +33°18′53,4″ = +33,3148° · V 3,48 (Wikipédia "Delta Boötis", dados SIMBAD/Gaia;
     conferido com theskylive.com: V 3,47, mesma posição). Ligada a ε Boo (índice 1): aresta real do "papagaio". */
  {name:"Boötes",abbr:"Boo",stars:[{ra:14.26,dec:19.18,mag:-0.05},{ra:14.75,dec:27.07,mag:2.37},{ra:13.91,dec:18.40,mag:2.68},{ra:15.26,dec:33.31,mag:3.48},{ra:14.53,dec:38.31,mag:3.03}],lines:[[2,0],[0,1],[1,4],[1,3]]},
  {name:"Auriga",abbr:"Aur",stars:[{ra:5.28,dec:46.00,mag:0.08},{ra:5.99,dec:44.95,mag:1.90},{ra:5.99,dec:37.21,mag:2.62},{ra:4.95,dec:33.17,mag:2.69}],lines:[[0,1],[1,2],[2,3],[3,0]]},
  {name:"Draco",abbr:"Dra",stars:[{ra:17.94,dec:51.49,mag:2.23},{ra:17.51,dec:52.30,mag:2.79},{ra:14.07,dec:64.38,mag:3.65},{ra:16.40,dec:61.51,mag:2.74},{ra:17.15,dec:65.71,mag:3.17}],lines:[[0,1],[1,4],[4,3],[3,2]]},
  {name:"Ophiuchus",abbr:"Oph",stars:[{ra:17.58,dec:12.56,mag:2.07},{ra:17.17,dec:-15.72,mag:2.43},{ra:16.62,dec:-10.57,mag:2.56},{ra:16.24,dec:-3.69,mag:2.74}],lines:[[0,3],[3,2],[2,1]]},
  {name:"Hercules",abbr:"Her",stars:[{ra:16.50,dec:21.49,mag:2.77},{ra:17.24,dec:14.39,mag:2.81},{ra:17.25,dec:24.84,mag:3.14},{ra:17.25,dec:36.81,mag:3.16},{ra:17.00,dec:30.93,mag:3.92}],lines:[[0,2],[2,4],[4,3],[0,1]]},
  {name:"Canis Minor",abbr:"CMi",stars:[{ra:7.65,dec:5.22,mag:0.34},{ra:7.45,dec:8.29,mag:2.90}],lines:[[0,1]]},
  {name:"Corvus",abbr:"Crv",stars:[{ra:12.26,dec:-17.54,mag:2.59},{ra:12.57,dec:-23.40,mag:2.65},{ra:12.50,dec:-16.52,mag:2.95},{ra:12.17,dec:-22.62,mag:3.00}],lines:[[0,2],[2,1],[1,3],[3,0]]},
  {name:"Aquarius",abbr:"Aqr",stars:[{ra:21.53,dec:-5.57,mag:2.91},{ra:22.10,dec:-0.32,mag:2.96},{ra:22.91,dec:-15.82,mag:3.27},{ra:20.79,dec:-9.50,mag:3.77}],lines:[[3,0],[0,1],[1,2]]},
  {name:"Capricornus",abbr:"Cap",stars:[{ra:21.78,dec:-16.13,mag:2.87},{ra:20.35,dec:-14.78,mag:3.08},{ra:21.67,dec:-16.66,mag:3.68},{ra:20.30,dec:-12.51,mag:3.57}],lines:[[3,1],[1,2],[2,0],[0,3]]},
  {name:"Pisces",abbr:"Psc",stars:[{ra:1.52,dec:15.35,mag:3.62},{ra:2.03,dec:2.76,mag:3.79},{ra:23.29,dec:3.28,mag:3.69},{ra:23.99,dec:6.86,mag:4.01}],lines:[[0,1],[1,2],[2,3]]},
  {name:"Aries",abbr:"Ari",stars:[{ra:2.12,dec:23.46,mag:2.00},{ra:1.91,dec:20.81,mag:2.64},{ra:1.90,dec:19.29,mag:3.88}],lines:[[0,1],[1,2]]},
  {name:"Libra",abbr:"Lib",stars:[{ra:15.28,dec:-9.38,mag:2.61},{ra:14.85,dec:-16.04,mag:2.75},{ra:15.07,dec:-25.28,mag:3.29},{ra:15.62,dec:-28.14,mag:3.58}],lines:[[0,1],[1,2],[2,3],[3,0]]},
  {name:"Cancer",abbr:"Cnc",stars:[{ra:8.28,dec:9.19,mag:3.52},{ra:8.97,dec:11.86,mag:4.25},{ra:8.75,dec:18.15,mag:3.94},{ra:8.72,dec:21.47,mag:4.66}],lines:[[0,2],[2,3],[2,1]]},
  {name:"Pegasus",abbr:"Peg",stars:[{ra:23.08,dec:15.21,mag:2.49},{ra:23.06,dec:28.08,mag:2.42},{ra:0.22,dec:15.18,mag:2.83},{ra:21.74,dec:9.87,mag:2.39}],lines:[[0,1],[1,2],[2,0],[0,3]]},
  {name:"Carina",abbr:"Car",stars:[{ra:6.40,dec:-52.70,mag:-0.74},{ra:8.38,dec:-59.51,mag:1.86},{ra:9.22,dec:-69.72,mag:1.68},{ra:10.23,dec:-70.04,mag:3.32}],lines:[[0,1],[1,2],[2,3]]},
  {name:"Pavo",abbr:"Pav",stars:[{ra:20.43,dec:-56.74,mag:1.94},{ra:20.75,dec:-66.20,mag:3.42},{ra:20.15,dec:-66.18,mag:3.56}],lines:[[0,1],[1,2],[2,0]]},
  {name:"Grus",abbr:"Gru",stars:[{ra:22.14,dec:-46.96,mag:1.74},{ra:22.71,dec:-46.88,mag:2.11},{ra:21.90,dec:-37.36,mag:3.01}],lines:[[2,0],[0,1]]},
];

const NAMED_STARS = [
  {n:'Sirius',d:'α CMa',ra:6.752,dec:-16.716,m:-1.46,c:'#CFE4FF'},
  {n:'Canopus',d:'α Car',ra:6.399,dec:-52.696,m:-0.74,c:'#F4F1E4'},
  {n:'Rigil Kentaurus',d:'α Cen',ra:14.660,dec:-60.835,m:-0.27,c:'#FFE9C4'},
  {n:'Arcturus',d:'α Boo',ra:14.261,dec:19.182,m:-0.05,c:'#FFD9A0'},
  {n:'Vega',d:'α Lyr',ra:18.615,dec:38.784,m:0.03,c:'#CFE0FF'},
  {n:'Capella',d:'α Aur',ra:5.278,dec:45.998,m:0.08,c:'#FFF4D6'},
  {n:'Rigel',d:'β Ori',ra:5.242,dec:-8.202,m:0.13,c:'#CFE4FF'},
  {n:'Procyon',d:'α CMi',ra:7.655,dec:5.225,m:0.34,c:'#F6F2E8'},
  {n:'Achernar',d:'α Eri',ra:1.629,dec:-57.237,m:0.46,c:'#CFE4FF'},
  {n:'Betelgeuse',d:'α Ori',ra:5.919,dec:7.407,m:0.50,c:'#FFB08A'},
  {n:'Hadar',d:'β Cen',ra:14.064,dec:-60.373,m:0.61,c:'#CFE4FF'},
  {n:'Altair',d:'α Aql',ra:19.846,dec:8.868,m:0.77,c:'#EEF3FF'},
  {n:'Acrux',d:'α Cru',ra:12.443,dec:-63.099,m:0.77,c:'#CFE4FF'},
  {n:'Aldebaran',d:'α Tau',ra:4.599,dec:16.509,m:0.85,c:'#FFC08A'},
  {n:'Antares',d:'α Sco',ra:16.490,dec:-26.432,m:0.96,c:'#FF9C72'},
  {n:'Spica',d:'α Vir',ra:13.420,dec:-11.161,m:0.97,c:'#CFE0FF'},
  {n:'Pollux',d:'β Gem',ra:7.755,dec:28.026,m:1.14,c:'#FFD9A0'},
  {n:'Fomalhaut',d:'α PsA',ra:22.961,dec:-29.622,m:1.16,c:'#F4F1E4'},
  {n:'Deneb',d:'α Cyg',ra:20.690,dec:45.280,m:1.25,c:'#E8F0FF'},
  {n:'Mimosa',d:'β Cru',ra:12.795,dec:-59.689,m:1.25,c:'#CFE4FF'},
  {n:'Regulus',d:'α Leo',ra:10.139,dec:11.967,m:1.35,c:'#CFE4FF'},
  {n:'Adhara',d:'ε CMa',ra:6.977,dec:-28.972,m:1.50,c:'#CFE4FF'},
  {n:'Castor',d:'α Gem',ra:7.577,dec:31.888,m:1.58,c:'#EAF2FF'},
  {n:'Gacrux',d:'γ Cru',ra:12.519,dec:-57.113,m:1.63,c:'#FFB08A'},
  {n:'Shaula',d:'λ Sco',ra:17.560,dec:-37.104,m:1.63,c:'#CFE4FF'},
  {n:'Bellatrix',d:'γ Ori',ra:5.418,dec:6.350,m:1.64,c:'#CFE4FF'},
  {n:'Elnath',d:'β Tau',ra:5.438,dec:28.608,m:1.65,c:'#CFE4FF'},
  {n:'Miaplacidus',d:'β Car',ra:9.220,dec:-69.717,m:1.68,c:'#F4F1E4'},
  {n:'Alnilam',d:'ε Ori',ra:5.604,dec:-1.202,m:1.69,c:'#CFE4FF'},
  {n:'Alnair',d:'α Gru',ra:22.137,dec:-46.961,m:1.74,c:'#CFE4FF'},
  {n:'Alioth',d:'ε UMa',ra:12.900,dec:55.960,m:1.77,c:'#EEF3FF'},
  {n:'Alnitak',d:'ζ Ori',ra:5.679,dec:-1.943,m:1.77,c:'#CFE4FF'},
  {n:'Mirfak',d:'α Per',ra:3.405,dec:49.861,m:1.79,c:'#FFF4D6'},
  {n:'Dubhe',d:'α UMa',ra:11.062,dec:61.751,m:1.79,c:'#FFD9A0'},
  {n:'Wezen',d:'δ CMa',ra:7.140,dec:-26.393,m:1.83,c:'#FFF4D6'},
  {n:'Kaus Australis',d:'ε Sgr',ra:18.403,dec:-34.385,m:1.85,c:'#CFE4FF'},
  {n:'Avior',d:'ε Car',ra:8.375,dec:-59.510,m:1.86,c:'#FFD9A0'},
  {n:'Alkaid',d:'η UMa',ra:13.792,dec:49.313,m:1.86,c:'#CFE4FF'},
  {n:'Sargas',d:'θ Sco',ra:17.622,dec:-42.998,m:1.86,c:'#FFF4D6'},
  {n:'Menkalinan',d:'β Aur',ra:5.992,dec:44.947,m:1.90,c:'#CFE4FF'},
  {n:'Atria',d:'α TrA',ra:16.811,dec:-69.028,m:1.91,c:'#FFD9A0'},
  {n:'Alhena',d:'γ Gem',ra:6.629,dec:16.399,m:1.93,c:'#EEF3FF'},
  {n:'Peacock',d:'α Pav',ra:20.427,dec:-56.735,m:1.94,c:'#CFE4FF'},
  {n:'Alsephina',d:'δ Vel',ra:8.745,dec:-54.709,m:1.96,c:'#EEF3FF'},
  {n:'Mirzam',d:'β CMa',ra:6.378,dec:-17.956,m:1.98,c:'#CFE4FF'},
  {n:'Polaris',d:'α UMi',ra:2.530,dec:89.264,m:1.98,c:'#FFF4D6'},
  {n:'Hamal',d:'α Ari',ra:2.119,dec:23.462,m:2.00,c:'#FFD9A0'},
  {n:'Alphard',d:'α Hya',ra:9.460,dec:-8.659,m:2.00,c:'#FFC08A'},
  {n:'Nunki',d:'σ Sgr',ra:18.921,dec:-26.297,m:2.02,c:'#CFE4FF'},
  {n:'Diphda',d:'β Cet',ra:0.726,dec:-17.987,m:2.04,c:'#FFD9A0'},
  {n:'Mirach',d:'β And',ra:1.162,dec:35.621,m:2.05,c:'#FFC08A'},
  {n:'Alpheratz',d:'α And',ra:0.139,dec:29.091,m:2.06,c:'#CFE4FF'},
  {n:'Menkent',d:'θ Cen',ra:14.111,dec:-36.370,m:2.06,c:'#FFD9A0'},
  {n:'Saiph',d:'κ Ori',ra:5.796,dec:-9.670,m:2.09,c:'#CFE4FF'},
  {n:'Algieba',d:'γ Leo',ra:10.333,dec:19.841,m:2.08,c:'#FFD9A0'},
  {n:'Kochab',d:'β UMi',ra:14.845,dec:74.156,m:2.08,c:'#FFC08A'},
  {n:'Algol',d:'β Per',ra:3.136,dec:40.957,m:2.12,c:'#CFE4FF'},
  {n:'Denebola',d:'β Leo',ra:11.818,dec:14.572,m:2.14,c:'#EEF3FF'},
  {n:'Almach',d:'γ And',ra:2.065,dec:42.330,m:2.17,c:'#FFD9A0'},
  {n:'Sadr',d:'γ Cyg',ra:20.370,dec:40.257,m:2.20,c:'#FFF4D6'},
  {n:'Naos',d:'ζ Pup',ra:8.060,dec:-40.003,m:2.21,c:'#CFE4FF'},
  {n:'Suhail',d:'λ Vel',ra:9.133,dec:-43.433,m:2.21,c:'#FFC08A'},
  {n:'Alphecca',d:'α CrB',ra:15.578,dec:26.715,m:2.23,c:'#CFE4FF'},
  {n:'Mintaka',d:'δ Ori',ra:5.533,dec:-0.299,m:2.23,c:'#CFE4FF'},
  {n:'Schedar',d:'α Cas',ra:0.675,dec:56.537,m:2.23,c:'#FFC08A'},
  {n:'Eltanin',d:'γ Dra',ra:17.943,dec:51.489,m:2.23,c:'#FFD9A0'},
  {n:'Caph',d:'β Cas',ra:0.153,dec:59.150,m:2.27,c:'#FFF4D6'},
  {n:'Izar',d:'ε Boo',ra:14.749,dec:27.074,m:2.37,c:'#FFC08A'},
  {n:'Enif',d:'ε Peg',ra:21.736,dec:9.875,m:2.39,c:'#FFD9A0'},
  {n:'Ankaa',d:'α Phe',ra:0.438,dec:-42.306,m:2.40,c:'#FFC08A'},
  {n:'Scheat',d:'β Peg',ra:23.063,dec:28.083,m:2.42,c:'#FFC08A'},
  {n:'Sabik',d:'η Oph',ra:17.173,dec:-15.725,m:2.43,c:'#FFD9A0'},
  {n:'Aludra',d:'η CMa',ra:7.402,dec:-29.303,m:2.45,c:'#CFE4FF'},
  {n:'Alderamin',d:'α Cep',ra:21.310,dec:62.586,m:2.45,c:'#EEF3FF'},
  {n:'Markab',d:'α Peg',ra:23.079,dec:15.205,m:2.49,c:'#CFE4FF'},
  {n:'Menkar',d:'α Cet',ra:3.038,dec:4.090,m:2.53,c:'#FFC08A'},
  {n:'Zosma',d:'δ Leo',ra:11.235,dec:20.524,m:2.56,c:'#CFE4FF'},
  {n:'Acrab',d:'β Sco',ra:16.090,dec:-19.805,m:2.56,c:'#CFE4FF'},
  {n:'Gienah',d:'γ Crv',ra:12.263,dec:-17.542,m:2.58,c:'#EEF3FF'},
  {n:'Dschubba',d:'δ Sco',ra:16.005,dec:-22.622,m:2.29,c:'#CFE4FF'},
  {n:'Ascella',d:'ζ Sgr',ra:19.044,dec:-29.880,m:2.60,c:'#EEF3FF'},
  {n:'Zubeneschamali',d:'β Lib',ra:15.283,dec:-9.383,m:2.61,c:'#CFE4FF'},
  {n:'Unukalhai',d:'α Ser',ra:15.738,dec:6.426,m:2.63,c:'#FFD9A0'},
  {n:'Ruchbah',d:'δ Cas',ra:1.430,dec:60.235,m:2.68,c:'#CFE4FF'},
  {n:'Muphrid',d:'η Boo',ra:13.911,dec:18.398,m:2.68,c:'#EEF3FF'},
  {n:'Tarazed',d:'γ Aql',ra:19.771,dec:10.613,m:2.72,c:'#FFD9A0'},
  {n:'Porrima',d:'γ Vir',ra:12.694,dec:-1.449,m:2.74,c:'#EEF3FF'},
  {n:'Zubenelgenubi',d:'α Lib',ra:14.848,dec:-16.042,m:2.75,c:'#EEF3FF'},
  {n:'Rastaban',d:'β Dra',ra:17.507,dec:52.301,m:2.79,c:'#FFD9A0'},
  {n:'Kornephoros',d:'β Her',ra:16.503,dec:21.490,m:2.77,c:'#FFF4D6'},
  {n:'Rasalgethi',d:'α Her',ra:17.244,dec:14.390,m:2.78,c:'#FFB08A'},
  {n:'Vindemiatrix',d:'ε Vir',ra:13.036,dec:10.959,m:2.83,c:'#FFD9A0'},
  {n:'Deneb Algedi',d:'δ Cap',ra:21.784,dec:-16.127,m:2.85,c:'#EEF3FF'},
  {n:'Alcyone',d:'η Tau',ra:3.791,dec:24.105,m:2.87,c:'#CFE4FF'},
  {n:'Tejat',d:'μ Gem',ra:6.383,dec:22.514,m:2.87,c:'#FFB08A'},
  {n:'Gomeisa',d:'β CMi',ra:7.452,dec:8.289,m:2.89,c:'#CFE4FF'},
  {n:'Sadalsuud',d:'β Aqr',ra:21.526,dec:-5.571,m:2.91,c:'#FFD9A0'},
  {n:'Algenib',d:'γ Peg',ra:0.221,dec:15.184,m:2.83,c:'#CFE4FF'},
  {n:'Sadalmelik',d:'α Aqr',ra:22.096,dec:-0.320,m:2.96,c:'#FFD9A0'},
  {n:'Mebsuta',d:'ε Gem',ra:6.732,dec:25.131,m:2.98,c:'#FFD9A0'},
  {n:'Algenubi',d:'ε Leo',ra:9.764,dec:23.774,m:2.98,c:'#FFC08A'},
  {n:'Pherkad',d:'γ UMi',ra:15.345,dec:71.834,m:3.00,c:'#CFE4FF'},
  {n:'Furud',d:'ζ CMa',ra:6.338,dec:-30.063,m:3.02,c:'#CFE4FF'},
  {n:'Seginus',d:'γ Boo',ra:14.535,dec:38.308,m:3.03,c:'#CFE4FF'},
  {n:'Albireo',d:'β Cyg',ra:19.512,dec:27.960,m:3.05,c:'#FFD9A0'},
  {n:'Skat',d:'δ Aqr',ra:20.795,dec:-9.495,m:3.27,c:'#CFE4FF'},
  {n:'Sulafat',d:'γ Lyr',ra:18.982,dec:32.690,m:3.25,c:'#CFE4FF'},
  {n:'Chertan',d:'θ Leo',ra:11.237,dec:15.430,m:3.32,c:'#CFE4FF'},
  {n:'Segin',d:'ε Cas',ra:1.907,dec:63.670,m:3.38,c:'#CFE4FF'},
  {n:'Thuban',d:'α Dra',ra:14.073,dec:64.376,m:3.65,c:'#EEF3FF'},
  {n:'Zaniah',d:'η Vir',ra:12.333,dec:-0.667,m:3.89,c:'#CFE4FF'},
  {n:'Alcor',d:'g UMa',ra:13.421,dec:54.988,m:3.99,c:'#CFE4FF'},
];

const SYMBOL_CATALOG = [
  {a:'And',n:'Andromeda',p:'Andrômeda',f:'Andromeda'},{a:'Ant',n:'Antlia',p:'Máquina Pneumática',f:'Antlia'},
  {a:'Aps',n:'Apus',p:'Ave do Paraíso',f:'Apus'},{a:'Aqr',n:'Aquarius',p:'Aquário',f:'Aquarius'},
  {a:'Aql',n:'Aquila',p:'Águia',f:'Aquila'},{a:'Ara',n:'Ara',p:'Altar',f:'Ara'},
  {a:'Ari',n:'Aries',p:'Áries',f:'Aries'},{a:'Aur',n:'Auriga',p:'Cocheiro',f:'Auriga'},
  {a:'Boo',n:'Boötes',p:'Boieiro',f:'Bootes'},{a:'Cae',n:'Caelum',p:'Buril',f:'Caelum'},
  {a:'Cam',n:'Camelopardalis',p:'Girafa',f:'Camelopardalis'},{a:'Cnc',n:'Cancer',p:'Câncer',f:'Cancer'},
  {a:'CVn',n:'Canes Venatici',p:'Cães de Caça',f:'Canes_Venatici'},{a:'CMa',n:'Canis Major',p:'Cão Maior',f:'Canis_Major'},
  {a:'CMi',n:'Canis Minor',p:'Cão Menor',f:'Canis_Minor'},{a:'Cap',n:'Capricornus',p:'Capricórnio',f:'Capricornus'},
  {a:'Car',n:'Carina',p:'Quilha',f:'Carina'},{a:'Cas',n:'Cassiopeia',p:'Cassiopeia',f:'Cassiopeia'},
  {a:'Cen',n:'Centaurus',p:'Centauro',f:'Centaurus'},{a:'Cep',n:'Cepheus',p:'Cefeu',f:'Cepheus'},
  {a:'Cet',n:'Cetus',p:'Baleia',f:'Cetus'},{a:'Cha',n:'Chamaeleon',p:'Camaleão',f:'Chamaeleon'},
  {a:'Cir',n:'Circinus',p:'Compasso',f:'Circinus'},{a:'Col',n:'Columba',p:'Pomba',f:'Columba'},
  {a:'Com',n:'Coma Berenices',p:'Cabeleira de Berenice',f:'Coma_Berenices'},{a:'CrA',n:'Corona Australis',p:'Coroa Austral',f:'Corona_Australis'},
  {a:'CrB',n:'Corona Borealis',p:'Coroa Boreal',f:'Corona_Borealis'},{a:'Crv',n:'Corvus',p:'Corvo',f:'Corvus'},
  {a:'Crt',n:'Crater',p:'Taça',f:'Crater'},{a:'Cru',n:'Crux',p:'Cruzeiro do Sul',f:'Crux'},
  {a:'Cyg',n:'Cygnus',p:'Cisne',f:'Cygnus'},{a:'Del',n:'Delphinus',p:'Golfinho',f:'Delphinus'},
  {a:'Dor',n:'Dorado',p:'Dourado',f:'Dorado'},{a:'Dra',n:'Draco',p:'Dragão',f:'Draco'},
  {a:'Equ',n:'Equuleus',p:'Potro',f:'Equuleus'},{a:'Eri',n:'Eridanus',p:'Eridano',f:'Eridanus'},
  {a:'For',n:'Fornax',p:'Forno',f:'Fornax'},{a:'Gem',n:'Gemini',p:'Gêmeos',f:'Gemini'},
  {a:'Gru',n:'Grus',p:'Grou',f:'Grus'},{a:'Her',n:'Hercules',p:'Hércules',f:'Hercules'},
  {a:'Hor',n:'Horologium',p:'Relógio',f:'Horologium'},{a:'Hya',n:'Hydra',p:'Hidra Fêmea',f:'Hydra'},
  {a:'Hyi',n:'Hydrus',p:'Hidra Macho',f:'Hydrus'},{a:'Ind',n:'Indus',p:'Índio',f:'Indus'},
  {a:'Lac',n:'Lacerta',p:'Lagarto',f:'Lacerta'},{a:'Leo',n:'Leo',p:'Leão',f:'Leo'},
  {a:'LMi',n:'Leo Minor',p:'Leão Menor',f:'Leo_Minor'},{a:'Lep',n:'Lepus',p:'Lebre',f:'Lepus'},
  {a:'Lib',n:'Libra',p:'Balança',f:'Libra'},{a:'Lup',n:'Lupus',p:'Lobo',f:'Lupus'},
  {a:'Lyn',n:'Lynx',p:'Lince',f:'Lynx'},{a:'Lyr',n:'Lyra',p:'Lira',f:'Lyra'},
  {a:'Men',n:'Mensa',p:'Mesa',f:'Mensa'},{a:'Mic',n:'Microscopium',p:'Microscópio',f:'Microscopium'},
  {a:'Mon',n:'Monoceros',p:'Unicórnio',f:'Monoceros'},{a:'Mus',n:'Musca',p:'Mosca',f:'Musca'},
  {a:'Nor',n:'Norma',p:'Esquadro',f:'Norma'},{a:'Oct',n:'Octans',p:'Octante',f:'Octans'},
  {a:'Oph',n:'Ophiuchus',p:'Serpentário',f:'Ophiuchus'},{a:'Ori',n:'Orion',p:'Órion',f:'Orion'},
  {a:'Pav',n:'Pavo',p:'Pavão',f:'Pavo'},{a:'Peg',n:'Pegasus',p:'Pégaso',f:'Pegasus'},
  {a:'Per',n:'Perseus',p:'Perseu',f:'Perseus'},{a:'Phe',n:'Phoenix',p:'Fênix',f:'Phoenix'},
  {a:'Pic',n:'Pictor',p:'Cavalete do Pintor',f:'Pictor'},{a:'Psc',n:'Pisces',p:'Peixes',f:'Pisces'},
  {a:'PsA',n:'Piscis Austrinus',p:'Peixe Austral',f:'Piscis_Austrinus'},{a:'Pup',n:'Puppis',p:'Popa',f:'Puppis'},
  {a:'Pyx',n:'Pyxis',p:'Bússola',f:'Pyxis'},{a:'Ret',n:'Reticulum',p:'Retículo',f:'Reticulum'},
  {a:'Sge',n:'Sagitta',p:'Flecha',f:'Sagitta'},{a:'Sgr',n:'Sagittarius',p:'Sagitário',f:'Sagittarius'},
  {a:'Sco',n:'Scorpius',p:'Escorpião',f:'Scorpius'},{a:'Scl',n:'Sculptor',p:'Escultor',f:'Sculptor'},
  {a:'Sct',n:'Scutum',p:'Escudo',f:'Scutum'},{a:'Ser',n:'Serpens',p:'Serpente',f:'Serpens'},
  {a:'Sex',n:'Sextans',p:'Sextante',f:'Sextans'},{a:'Tau',n:'Taurus',p:'Touro',f:'Taurus'},
  {a:'Tel',n:'Telescopium',p:'Telescópio',f:'Telescopium'},{a:'Tri',n:'Triangulum',p:'Triângulo',f:'Triangulum'},
  {a:'TrA',n:'Triangulum Australe',p:'Triângulo Austral',f:'Triangulum_Australe'},{a:'Tuc',n:'Tucana',p:'Tucano',f:'Tucana'},
  {a:'UMa',n:'Ursa Major',p:'Ursa Maior',f:'Ursa_Major'},{a:'UMi',n:'Ursa Minor',p:'Ursa Menor',f:'Ursa_Minor'},
  {a:'Vel',n:'Vela',p:'Velas',f:'Vela'},{a:'Vir',n:'Virgo',p:'Virgem',f:'Virgo'},
  {a:'Vol',n:'Volans',p:'Peixe Voador',f:'Volans'},{a:'Vul',n:'Vulpecula',p:'Raposa',f:'Vulpecula'},
];