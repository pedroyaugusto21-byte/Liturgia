/* ZOOM DO MAPA ASTRAL (8.2.1) — aproxima/afasta o mapa SVG como o zoom da esfera armilar.
   · Controles: faixa de zoom (100–600 %), botões − e +, "Centralizar"; Ctrl/⌘ + rolagem (ou pinça no trackpad), pinça com dois dedos,
     toque/clique duplo (2,5× no ponto, ou volta ao inteiro) e arrastar para mover quando aproximado.
   · Só muda o `viewBox` do SVG já desenhado (o mapa continua inteiro por baixo): o mapa é redesenhado a cada segundo no modo ao vivo,
     então um MutationObserver reaplica o enquadramento a cada novo SVG, sem piscar.
   · O SVG ganha data-vb (viewBox original); compartilhar-mapa.js usa esse valor, então a imagem compartilhada/impressa é sempre o mapa inteiro.
   · Nada é gravado: ao recarregar a página o zoom volta a 100 %.  Script clássico; global window.AstralZoom. */
(function () {
  'use strict';
  var host = document.getElementById('ou-astral-svg'), wrap = document.getElementById('ou-astral-wrap');
  if (!host || !wrap) return;
  var MIN = 1, MAX = 6;
  var Z = { z: 1, cx: null, cy: null };
  var el = function (id) { return document.getElementById(id); };
  var rng = el('az-zoom'), pct = el('az-pct');

  function svgEl() { return host.querySelector('svg'); }
  function orig(s) {
    var o = s.getAttribute('data-vb');
    if (!o) { o = s.getAttribute('viewBox') || '0 0 1000 1000'; s.setAttribute('data-vb', o); }
    return o.split(/\s+/).map(Number);
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  /* correspondência pixel ↔ unidades do SVG (preserveAspectRatio "meet": o mapa fica centrado, com folga se a altura limitar) */
  function geo(s) {
    var r = s.getBoundingClientRect(), vb = s.viewBox.baseVal;
    var sc = Math.min(r.width / vb.width, r.height / vb.height) || 1;
    return { r: r, vb: vb, sc: sc, ox: (r.width - vb.width * sc) / 2, oy: (r.height - vb.height * sc) / 2 };
  }
  function paraSvg(s, px, py) { var g = geo(s); return [g.vb.x + (px - g.r.left - g.ox) / g.sc, g.vb.y + (py - g.r.top - g.oy) / g.sc]; }

  function aplicar() {
    var s = svgEl(); if (!s) return;
    var o = orig(s), w = o[2] / Z.z, h = o[3] / Z.z;
    if (Z.cx == null) { Z.cx = o[0] + o[2] / 2; Z.cy = o[1] + o[3] / 2; }
    Z.cx = clamp(Z.cx, o[0] + w / 2, o[0] + o[2] - w / 2);
    Z.cy = clamp(Z.cy, o[1] + h / 2, o[1] + o[3] - h / 2);
    s.setAttribute('viewBox', (Z.cx - w / 2) + ' ' + (Z.cy - h / 2) + ' ' + w + ' ' + h);
    wrap.classList.toggle('az-zoomed', Z.z > 1.001);
    sincUI();
  }
  function sincUI() {
    var p = Math.round(Z.z * 100);
    if (rng && +rng.value !== p) rng.value = p;
    if (pct) pct.textContent = p + '%';
    var m = el('az-menos'), a = el('az-mais');
    if (m) m.disabled = Z.z <= MIN + 0.001;
    if (a) a.disabled = Z.z >= MAX - 0.001;
  }
  /* aproxima mantendo fixo o ponto (px,py) da tela; sem ponto, zoom em torno do centro da vista */
  function zoomPara(nz, px, py) {
    var s = svgEl(); nz = clamp(nz, MIN, MAX);
    if (!s) { Z.z = nz; sincUI(); return; }
    var antes = null;
    if (px != null) antes = paraSvg(s, px, py);
    Z.z = nz; aplicar();
    if (antes) {
      var dep = paraSvg(s, px, py);
      Z.cx += antes[0] - dep[0]; Z.cy += antes[1] - dep[1]; aplicar();
    }
  }
  function centralizar() { Z.cx = Z.cy = null; Z.z = 1; aplicar(); }

  /* ---- controles ---- */
  if (rng) rng.addEventListener('input', function () { zoomPara(+rng.value / 100); });
  var bm = el('az-menos'), ba = el('az-mais'), br = el('az-reset');
  if (bm) bm.addEventListener('click', function () { zoomPara(Z.z / 1.35); });
  if (ba) ba.addEventListener('click', function () { zoomPara(Z.z * 1.35); });
  if (br) br.addEventListener('click', centralizar);

  wrap.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;              /* rolagem comum continua rolando a página */
    e.preventDefault();
    zoomPara(Z.z * Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
  }, { passive: false });
  wrap.addEventListener('dblclick', function (e) {
    zoomPara(Z.z > 1.001 ? 1 : 2.5, e.clientX, e.clientY);
  });

  /* arrastar (1 ponteiro, só aproximado) e pinça (2 ponteiros) */
  var pts = {}, ult = null, dist0 = 0, z0 = 1;
  function ids() { return Object.keys(pts); }
  wrap.addEventListener('pointerdown', function (e) {
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { wrap.setPointerCapture(e.pointerId); } catch (x) { /* ignora */ }
    var k = ids();
    if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; dist0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; z0 = Z.z; }
    ult = { x: e.clientX, y: e.clientY };
  });
  wrap.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var k = ids(), s = svgEl(); if (!s) return;
    if (k.length >= 2) {
      var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      zoomPara(z0 * d / dist0, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (Z.z > 1.001 && ult) {
      var g = geo(s);
      Z.cx -= (e.clientX - ult.x) / g.sc; Z.cy -= (e.clientY - ult.y) / g.sc;
      aplicar();
    }
    ult = { x: e.clientX, y: e.clientY };
  });
  function soltar(e) { delete pts[e.pointerId]; ult = null; if (ids().length === 1) { var q = pts[ids()[0]]; ult = { x: q.x, y: q.y }; } }
  wrap.addEventListener('pointerup', soltar); wrap.addEventListener('pointercancel', soltar);

  /* cada redesenho do mapa troca o <svg>: reaplica o enquadramento antes da pintura */
  new MutationObserver(function () { var s = svgEl(); if (s && !s.hasAttribute('data-vb')) aplicar(); }).observe(host, { childList: true });
  aplicar();

  window.AstralZoom = {
    zoom: function () { return Z.z; },
    set: function (v) { zoomPara(v); },
    centro: function () { return [Z.cx, Z.cy]; },
    reset: centralizar
  };
})();
