/* ======================================================================
   TESTE-COELUM — ANEL DAS CONSTELAÇÕES NO MAPA ASTRAL (window.CoelumRing)
   Um anel além do anel dos 12 signos, com o SÍMBOLO de cada constelação da aba "Estrelas":
     · modo "35": as 35 figuras desenhadas na esfera (CONSTELLATIONS, ouranos-data.js);
     · modo "88": as 88 constelações do catálogo de símbolos (SYMBOL_CATALOG).
   Posição: longitude eclíptica do CENTRO da constelação, já com a precessão da data
   (a mesma 1,3969713°/século que o mapa usa nas estrelas fixas) — ou seja, no mesmo
   referencial do zodíaco, do Sol, da Lua e dos planetas. Constelações longe da eclíptica
   (Ursa Maior, Cruzeiro do Sul…) aparecem na longitude em que a sua "projeção" cai.
   Cada símbolo traz um traço fino ligando-o à sua longitude exata na borda dos signos.
   Símbolos caligráficos: Denis Moskowitz (suberic.net), carregados do site de origem como
   na aba Estrelas do Calendarium. Se a imagem não carrega (sem internet), aparece a sigla IAU.
   ====================================================================== */
(function () {
  'use strict';

  /* De onde vêm as imagens dos símbolos. Para usar offline, baixe os PNGs do suberic.net para uma
     pasta "simbolos" ao lado do index.html (um arquivo por constelação, ex.: simbolos/Andromeda.png)
     e troque para 'simbolos/'. (Verifique a licença com o autor antes de redistribuir as imagens.) */
  var SIMBOLOS_BASE = 'https://www.suberic.net/~dmm/astro/img/calli/';

  var D2R = Math.PI / 180, EPS = 23.4392911 * D2R, PREC = 1.3969713;
  var R_BASE = 460;             /* borda externa do anel dos signos (círculo decorativo do mapa) */
  var IM = 26;                  /* lado da imagem quadrada do símbolo */
  var RD = IM * Math.SQRT1_2;   /* raio do disco = meia diagonal do quadrado: as 4 pontas da imagem encostam na borda do círculo */
  var GAP = 2 * RD + 4;         /* distância entre as fileiras */
  var cfg = { on: true, mode: '35' };

  /* Centros aproximados (AR em horas, Dec em graus) das constelações que NÃO têm figura na esfera.
     São posições de referência (centro visual da constelação), boas a alguns graus — suficientes para um símbolo. */
  var EXTRA = {
    Ant: [10.27, -32], Aps: [16.0, -75], Ara: [17.4, -56], Cae: [4.7, -37], Cam: [6.0, 70], CVn: [13.1, 40], Cep: [22.0, 70],
    Cet: [1.4, -10], Cha: [10.7, -79], Cir: [14.6, -63], Col: [5.9, -35], Com: [13.2, 23], CrA: [18.6, -41], CrB: [15.85, 32],
    Crt: [11.4, -15], Del: [20.7, 14], Dor: [5.2, -59], Equ: [21.2, 8], Eri: [3.3, -28], For: [3.2, -32], Hor: [3.2, -53],
    Hya: [10.4, -14], Hyi: [2.3, -70], Ind: [21.9, -60], Lac: [22.4, 45], LMi: [10.1, 33], Lep: [5.5, -19], Lup: [15.2, -42],
    Lyn: [8.4, 48], Men: [5.4, -77], Mic: [20.9, -36], Mon: [7.0, -3], Mus: [12.6, -70], Nor: [15.9, -52], Oct: [22.0, -83],
    Phe: [0.9, -49], Pic: [5.7, -53], PsA: [22.0, -30], Pup: [7.7, -31], Pyx: [8.9, -27], Ret: [3.9, -63], Sge: [19.7, 18],
    Scl: [0.5, -32], Sct: [18.7, -10], Ser: [16.9, 1], Sex: [10.2, -2], Tel: [18.4, -51], Tri: [2.2, 33], TrA: [16.0, -65],
    Tuc: [23.8, -65], Vel: [9.5, -48], Vol: [7.9, -70], Vul: [20.2, 24]
  };

  var norm = function (a) { return ((a % 360) + 360) % 360; };
  function sep180(a, b) { var d = norm(a - b); return d > 180 ? 360 - d : d; }
  function eclLon(raH, decD) {
    var a = raH * 15 * D2R, d = decD * D2R;
    return norm(Math.atan2(Math.sin(a) * Math.cos(EPS) + Math.tan(d) * Math.sin(EPS), Math.cos(a)) / D2R);
  }
  function eclLat(raH, decD) {
    var a = raH * 15 * D2R, d = decD * D2R;
    return Math.asin(Math.sin(d) * Math.cos(EPS) - Math.cos(d) * Math.sin(EPS) * Math.sin(a)) / D2R;
  }

  /* ----- catálogo: uma entrada por constelação do SYMBOL_CATALOG, com posição ----- */
  var ALL = null;
  function build() {
    if (ALL) return ALL;
    var CAT = (typeof SYMBOL_CATALOG !== 'undefined') ? SYMBOL_CATALOG : [];
    var FIG = (typeof CONSTELLATIONS !== 'undefined') ? CONSTELLATIONS : [];
    var fig = {}; FIG.forEach(function (c) { fig[c.abbr] = c; });
    ALL = [];
    CAT.forEach(function (c) {
      var ra, dec, fg = false, f = fig[c.a];
      if (f && f.stars && f.stars.length) {
        /* centro da figura = média dos vetores unitários das estrelas (funciona na virada das 24 h) */
        var x = 0, y = 0, z = 0;
        f.stars.forEach(function (s) {
          var a = s.ra * 15 * D2R, d = s.dec * D2R;
          x += Math.cos(d) * Math.cos(a); y += Math.cos(d) * Math.sin(a); z += Math.sin(d);
        });
        var n = Math.sqrt(x * x + y * y + z * z) || 1;
        ra = norm(Math.atan2(y, x) / D2R) / 15; dec = Math.asin(z / n) / D2R; fg = true;
      } else if (EXTRA[c.a]) { ra = EXTRA[c.a][0]; dec = EXTRA[c.a][1]; }
      else return;
      ALL.push({ a: c.a, n: c.n, p: c.p, f: c.f, ra: ra, dec: dec, fig: fg, lon0: eclLon(ra, dec), lat: eclLat(ra, dec) });
    });
    return ALL;
  }
  function list() { return build().filter(function (c) { return cfg.mode === '88' || c.fig; }); }

  /* ----- disposição em fileiras (guloso): o símbolo vai para a primeira fileira onde não bate em vizinho.
     Como a precessão desloca TODAS as longitudes por igual, a disposição vale para qualquer data. ----- */
  var LAY = {};
  function layout() {
    var key = cfg.mode;
    if (LAY[key]) return LAY[key];
    var items = list().slice().sort(function (p, q) { return p.lon0 - q.lon0; });
    var rows = [];                                   /* rows[k] = lista de longitudes já ocupadas */
    var placed = items.map(function (it) {
      var k = 0;
      for (;; k++) {
        var r = R_BASE + RD + 8 + k * GAP, min = 2 * Math.asin(Math.min(1, (2 * RD + 3) / (2 * r))) / D2R;
        rows[k] = rows[k] || [];
        var ok = rows[k].every(function (l) { return sep180(l, it.lon0) >= min; });
        if (ok) { rows[k].push(it.lon0); break; }
      }
      return { c: it, row: k };
    });
    var nRows = rows.length;
    LAY[key] = { placed: placed, rows: nRows, outer: R_BASE + RD + 8 + (nRows - 1) * GAP + RD + 8 };
    return LAY[key];
  }

  /* ----- imagens: só entram no mapa depois de carregadas; senão, a sigla ----- */
  var IMG = {};
  function imgState(c) {
    var s = IMG[c.f];
    if (s) return s.st;
    s = IMG[c.f] = { st: 'load' };
    try {
      var im = new Image();
      im.onload = function () { s.st = 'ok'; refresh(); };
      im.onerror = function () { s.st = 'fail'; };
      im.src = SIMBOLOS_BASE + encodeURIComponent(c.f) + '.png';
    } catch (e) { s.st = 'fail'; }
    return s.st;
  }
  var refreshT = null;
  function refresh() {                               /* agrupa as cargas de várias imagens num só redesenho */
    if (refreshT) return;
    refreshT = setTimeout(function () {
      refreshT = null;
      try { if (typeof Ouranos !== 'undefined' && Ouranos.astralRefresh) Ouranos.astralRefresh(); } catch (e) { /* ignora */ }
    }, 120);
  }

  function hm(h) { var t = Math.round(h * 60), m = ((t % 1440) + 1440) % 1440; return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); }

  /* Desenho do anel. G = { ang, P, f, ha, esc, zText } vindos de buildAstralSVG (ouranos-calc.js). */
  function svg(A, G) {
    var L = layout(), T = (A.date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5 / 36525;
    var f = G.f, ha = G.ha, esc = G.esc, out = '';
    var UI = "font-family:'Inter',system-ui,sans-serif";
    /* faixa do anel */
    out += '<path d="M500 ' + (500 - L.outer) + 'A' + L.outer + ' ' + L.outer + ' 0 1 1 499.9 ' + (500 - L.outer) + 'Z' +
      'M500 ' + (500 - R_BASE) + 'A' + R_BASE + ' ' + R_BASE + ' 0 1 0 499.9 ' + (500 - R_BASE) + 'Z" fill-rule="evenodd" fill="' + ha('#4a7dd8', .05) + '"/>' +
      '<circle cx="500" cy="500" r="' + L.outer + '" fill="none" stroke="' + ha('#c9a84c', .4) + '" stroke-width="1.2"/>';
    var marks = '', discs = '';
    L.placed.forEach(function (pl) {
      var c = pl.c, lon = norm(c.lon0 + PREC * T), a = G.ang(lon), r = R_BASE + RD + 8 + pl.row * GAP;
      var t1 = G.P(G.rS1 || 452, a), t2 = G.P(R_BASE, a), ctr = G.P(r, a);
      var near = sep180(lon, A.sunLon) <= 4;
      marks += '<line x1="' + f(t1[0]) + '" y1="' + f(t1[1]) + '" x2="' + f(ctr[0]) + '" y2="' + f(ctr[1]) + '" stroke="' + ha('#c9a84c', pl.row ? .28 : .4) + '" stroke-width="1"/>' +
        '<line x1="' + f(t1[0]) + '" y1="' + f(t1[1]) + '" x2="' + f(t2[0]) + '" y2="' + f(t2[1]) + '" stroke="' + ha('#e8dcc0', .85) + '" stroke-width="1.8" stroke-linecap="round"/>';
      var info = c.p + ' (' + c.n + ' · ' + c.a + ') — centro em ' + G.zText(lon) + ' (longitude eclíptica de hoje) · AR ' + hm(c.ra) + ' · Dec ' +
        (c.dec < 0 ? '−' : '+') + Math.abs(c.dec).toFixed(0) + '°' + (c.fig ? '' : ' (posição aproximada)') + (near ? ' · o Sol passa por aqui' : '');
      var st = imgState(c);
      discs += '<g data-info="' + esc(info) + '"><circle cx="' + f(ctr[0]) + '" cy="' + f(ctr[1]) + '" r="' + RD + '" fill="#f2ece0" stroke="' +
        (near ? '#f3d08a' : ha('#c9a84c', .85)) + '" stroke-width="' + (near ? 3 : 1.2) + '"' + (near ? ' filter="url(#aGlow)"' : '') + '/>' +
        (st === 'ok'
          ? '<image href="' + esc(SIMBOLOS_BASE + encodeURIComponent(c.f) + '.png') + '" x="' + f(ctr[0] - IM / 2) + '" y="' + f(ctr[1] - IM / 2) + '" width="' + IM + '" height="' + IM + '" preserveAspectRatio="xMidYMid meet" style="mix-blend-mode:multiply"/>'
          : '<text x="' + f(ctr[0]) + '" y="' + f(ctr[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#3b3426" style="' + UI + '">' + esc(c.a) + '</text>') +
        '</g>';
    });
    return out + marks + discs;
  }

  window.CoelumRing = {
    enabled: function () { return !!cfg.on; },
    outer: function () { return layout().outer; },
    rows: function () { return layout().rows; },
    count: function () { return layout().placed.length; },
    config: function () { return { on: cfg.on, mode: cfg.mode }; },
    set: function (o) {
      if (o && 'on' in o) cfg.on = !!o.on;
      if (o && (o.mode === '35' || o.mode === '88')) cfg.mode = o.mode;
      try { if (typeof Ouranos !== 'undefined' && Ouranos.astralRefresh) Ouranos.astralRefresh(); } catch (e) { /* ignora */ }
    },
    list: list,
    svg: svg,
    R_BASE: R_BASE
  };
})();
