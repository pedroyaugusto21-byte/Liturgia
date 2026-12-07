/* ======================================================================
   ANEL DAS CONSTELAÇÕES NO MAPA ASTRAL (window.CoelumRing)
   Um anel além do anel dos 12 signos, com o SÍMBOLO de cada constelação da aba "Estrelas":
     · modo "35": as 35 figuras desenhadas na esfera (CONSTELLATIONS, ouranos-data.js);
     · modo "88": as 88 constelações do catálogo de símbolos (SYMBOL_CATALOG).
   Posição: longitude eclíptica do CENTRO da constelação, já com a precessão da data
   (a mesma 1,3969713°/século que o mapa usa nas estrelas fixas) — ou seja, no mesmo
   referencial do zodíaco, do Sol, da Lua e dos planetas. Constelações longe da eclíptica
   (Ursa Maior, Cruzeiro do Sul…) aparecem na longitude em que a sua "projeção" cai.
   Cada símbolo traz um traço fino ligando-o à sua longitude exata na borda dos signos.
   Duas vistas (botão "Símbolos / Diagramas" acima do mapa):
     · "simbolos": o símbolo caligráfico de cada constelação num pequeno disco (vista original);
     · "diagramas": o DIAGRAMA de cada constelação (as estrelas ligadas por linhas), em tamanho maior, sobre um
       disco de céu noturno com estrelas de fundo — o anel das estrelas fixas vira uma representação do céu.
       Os PNGs ficam em diagramas/ (um por constelação, ex.: Orion.png, UrsaMajor.png).
   Símbolos caligráficos: Denis Moskowitz (suberic.net), PNGs locais em simbolos/ (entram no cache do sw.js,
   então funcionam offline). Se a imagem não carrega, aparece a sigla IAU.
   ====================================================================== */
(function () {
  'use strict';

  /* Imagens dos símbolos: PNGs locais da pasta simbolos/ (um por constelação, ex.: Andromeda.png), já centralizados
     e ajustados ao círculo — dourado sobre transparente, para o disco escuro do mapa. Funcionam offline (cache do sw.js). */
  var SIMBOLOS_BASE = 'simbolos/';
  /* Diagramas: PNGs 512×512 (figura dourada sobre fundo #0a0e14) em diagramas/. O nome do arquivo é o do símbolo sem o
     sublinhado (Canes_Venatici.png → CanesVenatici.png). O fundo escuro é removido por um filtro SVG, para o céu aparecer por baixo. */
  var DIAGRAMAS_BASE = 'diagramas/';

  var D2R = Math.PI / 180, EPS = 23.4392911 * D2R, PREC = 1.3969713;
  var R_BASE = 460;             /* borda externa do anel dos signos (círculo decorativo do mapa) */
  var RD = 16;                  /* raio do disco de cada símbolo */
  var IM = 2 * RD;              /* a imagem (quadrada, já centralizada no PNG) cobre o disco inteiro */
  var GAP = 2 * RD + 4;         /* distância entre as fileiras */
  var cfg = { on: true, mode: '35', view: 'simbolos' };
  var DIAG_IM = 92;             /* lado da imagem de cada diagrama (a figura quase enche o quadrado) */
  var DIAG_FOOT = 0.84;         /* fração do lado usada como "pegada" na disposição: os cantos vazios podem se sobrepor */
  /* Geometria por vista: raio do disco, lado da imagem, raio de colisão e distância entre as fileiras. */
  function dims() {
    if (cfg.view === 'diagramas') return { rd: DIAG_IM * DIAG_FOOT / 2, im: DIAG_IM, gap: DIAG_IM * DIAG_FOOT, pad: 6 };
    return { rd: RD, im: IM, gap: GAP, pad: 8 };
  }
  var diag = function () { return cfg.view === 'diagramas'; };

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
    var key = cfg.mode + '|' + cfg.view, D = dims();
    if (LAY[key]) return LAY[key];
    var items = list().slice().sort(function (p, q) { return p.lon0 - q.lon0; });
    var rows = [];                                   /* rows[k] = lista de longitudes já ocupadas */
    var r0 = R_BASE + D.rd + D.pad;
    var placed = items.map(function (it) {
      var k = 0;
      for (;; k++) {
        var r = r0 + k * D.gap, min = 2 * Math.asin(Math.min(1, (2 * D.rd + 3) / (2 * r))) / D2R;
        rows[k] = rows[k] || [];
        var ok = rows[k].every(function (l) { return sep180(l, it.lon0) >= min; });
        if (ok) { rows[k].push(it.lon0); break; }
      }
      return { c: it, row: k };
    });
    var nRows = rows.length;
    LAY[key] = { placed: placed, rows: nRows, r0: r0, outer: r0 + (nRows - 1) * D.gap + D.rd + D.pad };
    return LAY[key];
  }

  /* ----- imagens: só entram no mapa depois de carregadas; senão, a sigla ----- */
  var IMG = {};
  /* Nome do arquivo a partir do nome latino (Canis Major → Canis_Major.png; Boötes → Bootes.png). O campo "f" do catálogo
     não serve: em 3 constelações (Scorpius, Capricornus, Hydra) ele difere do nome do arquivo. */
  function arq(c) { return String(c.n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '_'); }
  function imgUrl(c) {
    return diag() ? DIAGRAMAS_BASE + encodeURIComponent(arq(c).replace(/_/g, '')) + '.png' : SIMBOLOS_BASE + encodeURIComponent(arq(c)) + '.png';
  }
  function imgState(c) {
    var url = imgUrl(c), s = IMG[url];
    if (s) return s.st;
    s = IMG[url] = { st: 'load' };
    try {
      var im = new Image();
      im.onload = function () { s.st = 'ok'; refresh(); };
      im.onerror = function () { s.st = 'fail'; };
      im.src = url;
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

  /* Estrelas de fundo do disco de céu (vista dos diagramas): posições fixas (longitude, fração do raio, tamanho, brilho),
     sorteadas com uma semente — ficam sempre no mesmo lugar e giram junto com o anel. */
  var SKY = null;
  function skyStars() {
    if (SKY) return SKY;
    var seed = 20260101;
    var rnd = function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    SKY = [];
    for (var i = 0; i < 420; i++) {
      var m = rnd(), b = rnd();
      SKY.push({ lon: rnd() * 360, u: rnd(), r: m > .97 ? 1.7 : m > .8 ? 1.15 : .65, o: .25 + .6 * b * b });
    }
    return SKY;
  }

  /* Desenho do anel. G = { ang, P, f, ha, esc, zText } vindos de buildAstralSVG (ouranos-calc.js). */
  function svg(A, G) {
    var L = layout(), D = dims(), dg = diag(), T = (A.date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5 / 36525;
    var f = G.f, ha = G.ha, esc = G.esc, out = '';
    var UI = "font-family:'Inter',system-ui,sans-serif";
    /* Dois círculos (anel externo e interno) como DUAS MEIAS-VOLTAS cada, de 180° (sweep igual), que não têm a ambiguidade de
       um arco quase fechado (antes: ponto final a 0,1 do ponto de partida, que em alguns navegadores deslocava o centro e riscava uma faixa azul no topo). */
    var circ = function (r, sweep) { return 'M500 ' + (500 - r) + 'A' + r + ' ' + r + ' 0 0 ' + sweep + ' 500 ' + (500 + r) + 'A' + r + ' ' + r + ' 0 0 ' + sweep + ' 500 ' + (500 - r) + 'Z'; };
    var bandPath = circ(L.outer, 1) + circ(R_BASE, 0);   /* sentidos opostos + fill-rule evenodd: o miolo fica vazado */
    /* faixa do anel — na vista dos diagramas é um disco de céu noturno (degradê + estrelas de fundo) */
    if (dg) {
      out += '<defs><radialGradient id="cmSky" gradientUnits="userSpaceOnUse" cx="500" cy="500" r="' + L.outer + '">' +
        '<stop offset="' + (R_BASE / L.outer).toFixed(3) + '" stop-color="#12203a"/><stop offset=".6" stop-color="#0b1426"/><stop offset="1" stop-color="#060a14"/></radialGradient>' +
        /* tira o fundo escuro (#0a0e14) dos PNG: o brilho vira transparência, e fica só a figura dourada */
        '<filter id="cmSkyKey" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.4 1.4 1.4 0 -0.62"/></filter></defs>' +
        '<path d="' + bandPath + '" fill-rule="evenodd" fill="url(#cmSky)"/>';
      var stars = '', span = L.outer - R_BASE - 6;
      skyStars().forEach(function (s) {
        var p = G.P(R_BASE + 3 + s.u * span, G.ang(s.lon));
        stars += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + s.r + '" fill="' + ha('#dfe9ff', s.o) + '"/>';
      });
      out += stars + '<circle cx="500" cy="500" r="' + L.outer + '" fill="none" stroke="' + ha('#c9a84c', .5) + '" stroke-width="1.4"/>';
    } else {
      out += '<path d="' + bandPath + '" fill-rule="evenodd" fill="' + ha('#4a7dd8', .05) + '"/>' +
        '<circle cx="500" cy="500" r="' + L.outer + '" fill="none" stroke="' + ha('#c9a84c', .4) + '" stroke-width="1.2"/>';
    }
    var marks = '', discs = '', imgs = '', sun = '', fb = '';
    L.placed.forEach(function (pl) {
      var c = pl.c, lon = norm(c.lon0 + PREC * T), a = G.ang(lon), r = L.r0 + pl.row * D.gap;
      var t1 = G.P(G.rS1 || 452, a), t2 = G.P(R_BASE, a), ctr = G.P(r, a);
      var near = sep180(lon, A.sunLon) <= 4;
      marks += '<line x1="' + f(t1[0]) + '" y1="' + f(t1[1]) + '" x2="' + f(ctr[0]) + '" y2="' + f(ctr[1]) + '" stroke="' + ha('#c9a84c', dg ? (pl.row ? .16 : .3) : (pl.row ? .28 : .4)) + '" stroke-width="1"/>' +
        '<line x1="' + f(t1[0]) + '" y1="' + f(t1[1]) + '" x2="' + f(t2[0]) + '" y2="' + f(t2[1]) + '" stroke="' + ha('#e8dcc0', .85) + '" stroke-width="1.8" stroke-linecap="round"/>';
      var info = c.p + ' (' + c.n + ' · ' + c.a + ') — centro em ' + G.zText(lon) + ' (longitude eclíptica de hoje) · AR ' + hm(c.ra) + ' · Dec ' +
        (c.dec < 0 ? '−' : '+') + Math.abs(c.dec).toFixed(0) + '°' + (c.fig ? '' : ' (posição aproximada)') + (near ? ' · o Sol passa por aqui' : '');
      var st = imgState(c), ok = st === 'ok';
      if (dg) {
        var h = D.im / 2;
        if (near) sun += '<circle cx="' + f(ctr[0]) + '" cy="' + f(ctr[1]) + '" r="' + f(h * .9) + '" fill="' + ha('#f3d08a', .1) + '" stroke="#f3d08a" stroke-width="2.4" filter="url(#aGlow)"/>';
        if (ok) imgs += '<image class="cm-diag" href="' + esc(imgUrl(c)) + '" x="' + f(ctr[0] - h) + '" y="' + f(ctr[1] - h) + '" width="' + D.im + '" height="' + D.im + '" preserveAspectRatio="xMidYMid meet" pointer-events="none"/>';
        else fb += '<text x="' + f(ctr[0]) + '" y="' + f(ctr[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="#c9a84c" style="' + UI + '">' + esc(c.a) + '</text>';
        /* alvo do mouse/toque (transparente) */
        discs += '<g data-info="' + esc(info) + '"><circle cx="' + f(ctr[0]) + '" cy="' + f(ctr[1]) + '" r="' + f(D.rd) + '" fill="rgba(0,0,0,0)"/></g>';
      } else {
        discs += '<g data-info="' + esc(info) + '"><circle cx="' + f(ctr[0]) + '" cy="' + f(ctr[1]) + '" r="' + RD + '" fill="#0a0e14" stroke="' +
          (near ? '#f3d08a' : ha('#c9a84c', .85)) + '" stroke-width="' + (near ? 3 : 1.2) + '"' + (near ? ' filter="url(#aGlow)"' : '') + '/>' +
          (ok
            ? '<image href="' + esc(imgUrl(c)) + '" x="' + f(ctr[0] - IM / 2) + '" y="' + f(ctr[1] - IM / 2) + '" width="' + IM + '" height="' + IM + '" preserveAspectRatio="xMidYMid meet"/>'
            : '<text x="' + f(ctr[0]) + '" y="' + f(ctr[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#c9a84c" style="' + UI + '">' + esc(c.a) + '</text>') +
          '</g>';
      }
    });
    /* diagramas: todos passam juntos por um único filtro (tira o fundo escuro), por cima das linhas e sob os alvos */
    if (dg) imgs = sun + '<g filter="url(#cmSkyKey)">' + imgs + '</g>' + fb;
    return out + marks + imgs + discs;
  }

  window.CoelumRing = {
    enabled: function () { return !!cfg.on; },
    outer: function () { return layout().outer; },
    rows: function () { return layout().rows; },
    count: function () { return layout().placed.length; },
    config: function () { return { on: cfg.on, mode: cfg.mode, view: cfg.view }; },
    set: function (o) {
      if (o && 'on' in o) cfg.on = !!o.on;
      if (o && (o.mode === '35' || o.mode === '88')) cfg.mode = o.mode;
      if (o && (o.view === 'simbolos' || o.view === 'diagramas')) cfg.view = o.view;
      try { if (typeof Ouranos !== 'undefined' && Ouranos.astralRefresh) Ouranos.astralRefresh(); } catch (e) { /* ignora */ }
    },
    list: list,
    todas: function () { return build(); },   /* as 88 com ra/dec (centro) — usado pela esfera armilar (aba Urano) */
    arquivo: arq,                              /* nome do arquivo a partir do nome latino (Canis Major → Canis_Major) */
    svg: svg,
    R_BASE: R_BASE
  };
})();
