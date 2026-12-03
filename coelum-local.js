/* ======================================================================
   LOCAL E FUSO DO MAPA — painel do Mapa Astral (aba Urano)   window.CoelumLocal
   Escolhe um lugar e um fuso horário para o Mapa Astral, sem mexer no resto do app:
     · cidades prontas, latitude/longitude digitadas, clique no mapa-múndi ou o GPS real do aparelho;
     · "Sem localização" reproduz o aparelho que negou o GPS (só a longitude do fuso, sem latitude);
     · fuso: automático (cidade mais próxima ou fuso nominal pela longitude) ou à escolha;
     · atalhos de solstício e equinócio e o botão Agora (usam o controle de tempo do Mapa Astral);
     · anel das constelações: ligar/desligar, símbolos ou diagramas, 35 ou 88.
   Aplicar = Ouranos.setLocation(lat, lon, rótulo, simulada=true), que NÃO avisa a Liturgia. O fuso simulado
   (CoelumTz) só fica ativo enquanto o Mapa Astral está aberto: quem decide é Ouranos.tzSync(), que pergunta
   aqui qual é o fuso (CoelumLocal.fuso()). Liturgia, Diário, Lunar e o GPS real nunca são afetados.
   API: { sincronizar, estado, cidades, escolherCidade, aplicar, fuso }
   ====================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('clMapa') || typeof Ouranos === 'undefined' || !window.CoelumTz) return;   /* Ouranos é const de topo de script (não é propriedade de window) */

  /* nome, latitude, longitude, fuso IANA */
  var GRUPOS = [
    ['Brasil', [
      ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'], ['Rio de Janeiro', -22.91, -43.17, 'America/Sao_Paulo'],
      ['Brasília', -15.79, -47.88, 'America/Sao_Paulo'], ['Porto Alegre', -30.03, -51.23, 'America/Sao_Paulo'],
      ['Salvador', -12.97, -38.51, 'America/Bahia'], ['Fortaleza', -3.73, -38.52, 'America/Fortaleza'],
      ['Belém', -1.46, -48.49, 'America/Belem'], ['Manaus', -3.12, -60.02, 'America/Manaus'],
      ['Rio Branco', -9.97, -67.81, 'America/Rio_Branco'], ['Fernando de Noronha', -3.85, -32.42, 'America/Noronha']]],
    ['Américas', [
      ['Ushuaia (Argentina)', -54.80, -68.30, 'America/Argentina/Ushuaia'], ['Buenos Aires', -34.60, -58.38, 'America/Argentina/Buenos_Aires'],
      ['Santiago', -33.45, -70.67, 'America/Santiago'], ['Lima', -12.05, -77.04, 'America/Lima'],
      ['Quito (equador)', -0.18, -78.47, 'America/Guayaquil'], ['Bogotá', 4.71, -74.07, 'America/Bogota'],
      ['Cidade do México', 19.43, -99.13, 'America/Mexico_City'], ['Nova York', 40.71, -74.01, 'America/New_York'],
      ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'], ['Honolulu', 21.31, -157.86, 'Pacific/Honolulu'],
      ['Anchorage', 61.22, -149.90, 'America/Anchorage'], ['Qaanaaq (Groenlândia)', 77.47, -69.23, 'America/Thule']]],
    ['Europa', [
      ['Lisboa', 38.72, -9.14, 'Europe/Lisbon'], ['Londres', 51.51, -0.13, 'Europe/London'], ['Roma', 41.90, 12.50, 'Europe/Rome'],
      ['Atenas', 37.98, 23.73, 'Europe/Athens'], ['Istambul', 41.01, 28.98, 'Europe/Istanbul'], ['Moscou', 55.76, 37.62, 'Europe/Moscow'],
      ['Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'], ['Tromsø (Círculo Polar)', 69.65, 18.96, 'Europe/Oslo'],
      ['Longyearbyen (Svalbard)', 78.22, 15.65, 'Arctic/Longyearbyen']]],
    ['África e Oriente Médio', [
      ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Jerusalém', 31.77, 35.21, 'Asia/Jerusalem'], ['Dubai', 25.20, 55.27, 'Asia/Dubai'],
      ['Nairóbi (equador)', -1.29, 36.82, 'Africa/Nairobi'], ['Lagos', 6.52, 3.38, 'Africa/Lagos'], ['Joanesburgo', -26.20, 28.05, 'Africa/Johannesburg'],
      ['Cidade do Cabo', -33.92, 18.42, 'Africa/Johannesburg']]],
    ['Ásia e Oceania', [
      ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Katmandu', 27.72, 85.32, 'Asia/Kathmandu'], ['Bangkok', 13.76, 100.50, 'Asia/Bangkok'],
      ['Singapura (equador)', 1.35, 103.82, 'Asia/Singapore'], ['Pequim', 39.90, 116.41, 'Asia/Shanghai'], ['Tóquio', 35.68, 139.69, 'Asia/Tokyo'],
      ['Perth', -31.95, 115.86, 'Australia/Perth'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'], ['Hobart', -42.88, 147.33, 'Australia/Hobart'],
      ['Auckland', -36.85, 174.76, 'Pacific/Auckland'], ['Tiksi (Sibéria, Círculo Polar)', 71.64, 128.87, 'Asia/Yakutsk']]],
    ['Polos', [
      ['Polo Norte', 90, 0, 'Etc/GMT'], ['Polo Sul', -90, 0, 'Etc/GMT'], ['McMurdo (Antártida)', -77.85, 166.67, 'Antarctica/McMurdo'],
      ['Base Esperanza (Antártida)', -63.40, -57.00, 'America/Argentina/Ushuaia']]]
  ];
  var CIDADES = [];
  GRUPOS.forEach(function (g) { g[1].forEach(function (c) { CIDADES.push({ n: c[0], lat: c[1], lon: c[2], tz: c[3] }); }); });

  /* modo: 'aparelho' (sem simulação), 'gps' (GPS real), 'cidade', 'custom' (coordenadas/mapa), 'nenhuma' (sem localização) */
  var S = { modo: 'aparelho', lat: -23.55, lon: -46.63, tz: 'auto', cidade: 0, tzCidade: 'America/Sao_Paulo', rotulo: '' };

  /* ---------- utilidades ---------- */
  function fmt(v, n) { return v.toFixed(n).replace('.', ',').replace('-', '−'); }
  function lerNum(txt) {
    var t = String(txt == null ? '' : txt).trim().replace(/−/g, '-').replace(',', '.');
    if (t === '' || !/^[+-]?\d+(\.\d+)?$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function dist(lat1, lon1, lat2, lon2) {
    var R = 6371, r = Math.PI / 180, dLa = (lat2 - lat1) * r, dLo = (lon2 - lon1) * r;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  /* fuso automático para um ponto qualquer: a cidade da lista a menos de 600 km, senão o fuso nominal da longitude */
  function tzAutomatico(lat, lon) {
    var best = null, bd = 1e9;
    CIDADES.forEach(function (c) { var d = dist(lat, lon, c.lat, c.lon); if (d < bd) { bd = d; best = c; } });
    return best && bd <= 600 ? best.tz : CoelumTz.pelaLongitude(lon);
  }
  /* fuso a simular (IANA) ou null = fuso do aparelho */
  function tzEfetivo() {
    if (S.tz !== 'auto') return S.tz;
    if (S.modo === 'cidade') return S.tzCidade;
    if (S.modo === 'custom') return tzAutomatico(S.lat, S.lon);
    return null;                                           /* aparelho, GPS real e sem localização: fuso do aparelho */
  }
  function simulando() { return S.modo === 'cidade' || S.modo === 'custom'; }

  /* ---------- aplicar ---------- */
  function aplicar() {
    if (S.modo === 'nenhuma') Ouranos.clearLocation();
    else if (simulando()) Ouranos.setLocation(S.lat, S.lon, S.rotulo ? 'Simulada · ' + S.rotulo : 'Simulada', true);
    Ouranos.tzSync();                                      /* liga/desliga o fuso simulado (só vale no Mapa Astral) */
    Ouranos.astralRefresh();
    desenharCampos(); desenharMapa(); leitura();
  }

  /* ---------- campos ---------- */
  function desenharCampos() {
    var sel = $('clCidade');
    sel.value = S.modo === 'cidade' ? String(S.cidade) : (S.modo === 'custom' ? 'custom' : (S.modo === 'nenhuma' ? 'nenhuma' : 'aparelho'));
    if (document.activeElement !== $('clLat')) $('clLat').value = (S.modo === 'nenhuma' || S.modo === 'aparelho') ? '' : fmt(S.lat, 2);
    if (document.activeElement !== $('clLon')) $('clLon').value = (S.modo === 'nenhuma' || S.modo === 'aparelho') ? '' : fmt(S.lon, 2);
    $('clFuso').value = S.tz;
  }
  function leitura() {
    var z = CoelumTz.get(), ms = Date.now();
    var fuso = z ? z + ' (' + CoelumTz.rotulo(ms) + ')' : 'fuso do aparelho ' + CoelumTz.device + ' (' + CoelumTz.rotulo(ms) + ')';
    var h = new Date(ms), p = function (n) { return String(n).padStart(2, '0'); };
    var txt;
    if (S.modo === 'nenhuma') txt = '<b>Sem localização</b> — Mapa Astral só com a longitude do fuso (sem latitude, sem Ascendente).';
    else if (S.modo === 'aparelho') txt = '<b>Local do aparelho</b> — nenhuma simulação ativa. Use as cidades, as coordenadas ou o mapa para simular outro lugar.';
    else txt = '<b>' + (S.rotulo || 'Ponto escolhido') + '</b><br>' + fmt(Math.abs(S.lat), 2) + '° ' + (S.lat >= 0 ? 'N' : 'S') + ' · ' + fmt(Math.abs(S.lon), 2) + '° ' + (S.lon >= 0 ? 'L' : 'O');
    txt += '<br>Fuso: ' + fuso + '<br>Agora aí: ' + p(h.getDate()) + '/' + p(h.getMonth() + 1) + ' ' + p(h.getHours()) + ':' + p(h.getMinutes());
    var el = $('clLeitura'); if (el.innerHTML !== txt) el.innerHTML = txt;
  }

  function aplicarCoordenadas() {
    var la = lerNum($('clLat').value), lo = lerNum($('clLon').value);
    if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) {
      var el = $('clLeitura'); el.innerHTML = '<b class="cl-erro">Coordenadas inválidas.</b> Latitude entre −90 e 90 e longitude entre −180 e 180 (ex.: −23,55 e −46,63).';
      return;
    }
    S.modo = 'custom'; S.lat = la; S.lon = lo; S.rotulo = ''; aplicar();
  }
  function escolherCidade(i) {
    var c = CIDADES[i]; if (!c) return;
    S.modo = 'cidade'; S.cidade = i; S.lat = c.lat; S.lon = c.lon; S.tzCidade = c.tz; S.rotulo = c.n; aplicar();
  }
  /* volta ao aparelho: sem simulação; o GPS real é pedido de novo (o aparelho pode já ter dado a permissão) */
  function usarAparelho() {
    S.modo = 'aparelho'; S.rotulo = '';
    Ouranos.clearLocation();
    Ouranos.tzSync();
    $('clLeitura').textContent = 'Obtendo o GPS do aparelho…';
    Ouranos.requestLocation(true);
    desenharCampos(); desenharMapa(); leitura();
  }

  /* ---------- seletor de fuso ---------- */
  function montarFusos() {
    var zs = [];
    try { zs = Intl.supportedValuesOf('timeZone'); } catch (e) { zs = []; }
    if (!zs.length) { var set = {}; CIDADES.forEach(function (c) { set[c.tz] = 1; }); zs = Object.keys(set).sort(); }
    var base = Date.UTC(new Date().getUTCFullYear(), 0, 15, 12);
    var h = '<option value="auto">Automático (cidade ou longitude)</option>';
    zs.forEach(function (z) {
      var lab = z;
      try {
        var f = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(base)), n = {};
        f.forEach(function (x) { if (x.type !== 'literal') n[x.type] = +x.value; });
        var o = Math.round((Date.UTC(n.year, n.month - 1, n.day, n.hour % 24, n.minute, n.second) - base) / 60000), a = Math.abs(o);
        lab = z.replace(/_/g, ' ') + '  (UTC' + (o < 0 ? '−' : '+') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0') + ')';
      } catch (e) { /* mantém o nome */ }
      h += '<option value="' + z + '">' + lab + '</option>';
    });
    $('clFuso').innerHTML = h;
  }

  /* ---------- mapa-múndi ---------- */
  function montarMapa() {
    var svg = $('clMapa'), g = '';
    g += '<rect width="360" height="180" fill="#0b1220"/>';
    for (var lo = -150; lo <= 150; lo += 30) g += '<line x1="' + (lo + 180) + '" y1="0" x2="' + (lo + 180) + '" y2="180" stroke="rgba(120,150,200,.13)" stroke-width=".4"/>';
    for (var la = -60; la <= 60; la += 30) g += '<line x1="0" y1="' + (90 - la) + '" x2="360" y2="' + (90 - la) + '" stroke="rgba(120,150,200,' + (la === 0 ? '.35' : '.13') + ')" stroke-width="' + (la === 0 ? .5 : .4) + '"/>';
    [23.44, -23.44].forEach(function (t) { g += '<line x1="0" y1="' + (90 - t) + '" x2="360" y2="' + (90 - t) + '" stroke="rgba(201,168,76,.28)" stroke-width=".4" stroke-dasharray="2 2"/>'; });
    [66.56, -66.56].forEach(function (t) { g += '<line x1="0" y1="' + (90 - t) + '" x2="360" y2="' + (90 - t) + '" stroke="rgba(79,201,201,.3)" stroke-width=".4" stroke-dasharray="2 2"/>'; });
    g += '<path d="' + (window.COELUM_MAPA || '') + '" fill="#1d2b45" stroke="#3a5078" stroke-width=".25" stroke-linejoin="round"/>';
    CIDADES.forEach(function (c) { g += '<circle cx="' + (c.lon + 180) + '" cy="' + (90 - c.lat) + '" r="1" fill="rgba(239,230,210,.5)"/>'; });
    g += '<g id="clMarca"></g>';
    svg.innerHTML = g;
    function pontoDe(e) {
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 360, y = (e.clientY - r.top) / r.height * 180;
      return { lon: Math.round((x - 180) * 100) / 100, lat: Math.round((90 - y) * 100) / 100 };
    }
    var arrastando = false;
    function escolher(e) {
      var p = pontoDe(e);
      p.lat = Math.max(-90, Math.min(90, p.lat)); p.lon = Math.max(-180, Math.min(180, p.lon));
      S.modo = 'custom'; S.lat = p.lat; S.lon = p.lon; S.rotulo = ''; aplicar();
    }
    svg.addEventListener('pointerdown', function (e) { arrastando = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ignora */ } escolher(e); });
    svg.addEventListener('pointermove', function (e) { if (arrastando) escolher(e); });
    svg.addEventListener('pointerup', function () { arrastando = false; });
    svg.addEventListener('pointercancel', function () { arrastando = false; });
    svg.addEventListener('keydown', function (e) {
      var st = e.shiftKey ? 10 : 1, d = { ArrowUp: [st, 0], ArrowDown: [-st, 0], ArrowLeft: [0, -st], ArrowRight: [0, st] }[e.key];
      if (!d) return;
      e.preventDefault();
      if (S.modo === 'nenhuma' || S.modo === 'aparelho') { S.lat = 0; S.lon = 0; }
      S.modo = 'custom'; S.rotulo = '';
      S.lat = Math.max(-90, Math.min(90, Math.round((S.lat + d[0]) * 100) / 100));
      S.lon = Math.max(-180, Math.min(180, Math.round((S.lon + d[1]) * 100) / 100));
      aplicar();
    });
  }
  function desenharMapa() {
    var m = $('clMarca'); if (!m) return;
    if (S.modo === 'nenhuma' || S.modo === 'aparelho') { m.innerHTML = ''; return; }
    var x = S.lon + 180, y = 90 - S.lat;
    m.innerHTML = '<line x1="' + x + '" y1="0" x2="' + x + '" y2="180" stroke="rgba(243,208,138,.45)" stroke-width=".35"/>' +
      '<line x1="0" y1="' + y + '" x2="360" y2="' + y + '" stroke="rgba(243,208,138,.45)" stroke-width=".35"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="3.2" fill="rgba(243,208,138,.25)"/><circle cx="' + x + '" cy="' + y + '" r="1.6" fill="#f3d08a" stroke="#0b1120" stroke-width=".4"/>';
  }

  /* ---------- tempo: atalhos de solstício e equinócio (usam o controle de tempo do Mapa Astral) ---------- */
  function evento(nome) {
    var ref = window.AstralClock ? AstralClock.date() : new Date(), ano = ref.getFullYear();
    var m = { 'solsticio-jun': [5, 21], 'solsticio-dez': [11, 21], 'equinocio-mar': [2, 20], 'equinocio-set': [8, 22] }[nome];
    if (m && window.AstralClock) AstralClock.setTime(CoelumTz.make(ano, m[0], m[1], 12, 0, 0));
  }

  /* ---------- sincronizar com o Ouranos (ao abrir o Mapa Astral e quando chega o GPS real) ---------- */
  function sincronizar() {
    var l = Ouranos.location();
    if (l.src === 'gps' && !l.simulada && l.acc != null) {
      S.modo = 'gps'; S.lat = l.lat; S.lon = l.lon; S.rotulo = 'Seu GPS';
    } else if (S.modo === 'gps') { S.modo = 'aparelho'; S.rotulo = ''; }
    desenharCampos(); desenharMapa(); leitura();
  }

  /* ---------- anel das constelações ---------- */
  function marcar(grupo, b) {
    Array.prototype.forEach.call($(grupo).querySelectorAll('button'), function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
  }

  function boot() {
    var h = '<option value="aparelho">— Local do aparelho (padrão) —</option><option value="nenhuma">— Sem localização —</option><option value="custom" disabled>✎ Coordenadas digitadas / mapa</option>';
    var i = 0;
    GRUPOS.forEach(function (g) {
      h += '<optgroup label="' + g[0] + '">';
      g[1].forEach(function (c) { h += '<option value="' + i + '">' + c[0] + '</option>'; i++; });
      h += '</optgroup>';
    });
    $('clCidade').innerHTML = h;
    montarFusos(); montarMapa();

    $('clCidade').onchange = function () {
      var v = this.value;
      if (v === 'aparelho') usarAparelho();
      else if (v === 'nenhuma') { S.modo = 'nenhuma'; S.rotulo = ''; aplicar(); }
      else if (/^\d+$/.test(v)) escolherCidade(+v);
    };
    $('clAplicar').onclick = aplicarCoordenadas;
    ['clLat', 'clLon'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); aplicarCoordenadas(); } }); });
    $('clNenhuma').onclick = function () { S.modo = 'nenhuma'; S.rotulo = ''; aplicar(); };
    $('clGps').onclick = usarAparelho;
    $('clFuso').onchange = function () { S.tz = this.value; aplicar(); };

    /* GPS real chegou (a simulação não emite este evento) */
    document.addEventListener('calendarium:localizacao', function (e) {
      var d = e && e.detail;
      if (!d || d.acc == null) return;
      S.modo = 'gps'; S.lat = d.lat; S.lon = d.lon; S.rotulo = 'Seu GPS';
      Ouranos.tzSync(); Ouranos.astralRefresh(); desenharCampos(); desenharMapa(); leitura();
    });
    document.addEventListener('calendarium:localizacao-erro', function (e) {
      var d = (e && e.detail) || {};
      if (S.modo === 'aparelho') $('clLeitura').innerHTML = '<b class="cl-erro">GPS ' + (d.negado ? 'não autorizado' : 'indisponível') + '.</b> Use as cidades, as coordenadas ou o mapa para escolher um lugar.';
    });

    $('clAgora').onclick = function () { var b = $('ou-ast-now'); if (b) b.click(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-ev]'), function (b) { b.onclick = function () { evento(b.getAttribute('data-ev')); }; });

    /* anel das constelações */
    $('clAnel').onchange = function () {
      CoelumRing.set({ on: this.checked });
      $('clAnelModo').style.opacity = $('clAnelVista').style.opacity = this.checked ? '1' : '.45';
      Ouranos.rebuildLegend(); Ouranos.astralRefresh();
    };
    Array.prototype.forEach.call($('clAnelVista').querySelectorAll('button'), function (b) {
      b.onclick = function () { CoelumRing.set({ view: b.getAttribute('data-v') }); marcar('clAnelVista', b); Ouranos.astralRefresh(); };
    });
    Array.prototype.forEach.call($('clAnelModo').querySelectorAll('button'), function (b) {
      b.onclick = function () { CoelumRing.set({ mode: b.getAttribute('data-m') }); marcar('clAnelModo', b); Ouranos.astralRefresh(); };
    });

    desenharCampos(); desenharMapa(); leitura();
    setInterval(function () { var v = $('ouranosView'); if (v && v.classList.contains('astral-on') && !document.hidden) leitura(); }, 1000);
  }
  boot();

  window.CoelumLocal = {
    sincronizar: sincronizar,
    estado: function () { return JSON.parse(JSON.stringify(S)); },
    cidades: CIDADES,
    escolherCidade: escolherCidade,
    aplicar: function (o) { for (var k in o) S[k] = o[k]; aplicar(); },
    fuso: tzEfetivo
  };
})();
