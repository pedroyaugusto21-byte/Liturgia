/* Calendário impresso do ano litúrgico (8.1.2) — monta a folha a partir de LiturgyKit.anoLiturgico (liturgy.js).
   Preferências só neste aparelho (localStorage "calendarium.imprimir.*"); o hemisfério padrão vem de "calendarium.hemisferio".
   Nada vai à nuvem. Script clássico. */
(function () {
  'use strict';
  var Kit = window.LiturgyKit;
  var DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var FASE_NOME = { nova: 'Lua Nova (Noumênia)', quartoCrescente: 'Quarto Crescente', cheia: 'Lua Cheia', quartoMinguante: 'Quarto Minguante' };
  var FASE_ICO = { nova: 'i-nova', quartoCrescente: 'i-qc', cheia: 'i-cheia', quartoMinguante: 'i-qm' };
  var el = function (id) { return document.getElementById(id); };
  var estado = { ano: null, hemi: 'sul', papel: 'a4', pessoais: false };

  function ler(k, padrao) { try { var v = localStorage.getItem('calendarium.imprimir.' + k); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravar(k, v) { try { localStorage.setItem('calendarium.imprimir.' + k, String(v)); } catch (e) { /* ignora */ } }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function partes(c) { return { y: +c.slice(0, 4), m: +c.slice(5, 7) - 1, d: +c.slice(8, 10) }; }
  function diaSemana(c) { var p = partes(c); return new Date(Date.UTC(p.y, p.m, p.d)).getUTCDay(); }
  function br(c) { return c.slice(8, 10) + '/' + c.slice(5, 7) + '/' + c.slice(0, 4); }
  function longa(c) { var p = partes(c); return DIAS[diaSemana(c)] + ', ' + p.d + ' de ' + MESES[p.m] + ' de ' + p.y; }

  function anoPadrao() {
    var hoje = new Date(), y = hoje.getFullYear();
    var a = Kit.anoLiturgico(y, estado.hemi), c = y + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
    return a && c < a.inicio ? y - 1 : y;
  }

  var SIMBOLO_13 = '<svg class="m13" viewBox="0 0 30 30" role="img" aria-label="Décimo terceiro mês (mês de ajuste)"><mask id="mk13"><rect width="30" height="30" fill="#fff"/><circle cx="15" cy="19" r="10" fill="#000"/></mask><circle cx="15" cy="13" r="11.5" fill="currentColor" mask="url(#mk13)"/><text x="15" y="21.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor" font-family="Inter, system-ui, sans-serif">13</text></svg>';
  function selo(m) {
    return m.treze ? SIMBOLO_13 : '<span class="num" aria-hidden="true">' + m.numero + '</span>';
  }

  /* Símbolo de festa: usa exatamente o mesmo traço/ícone do disco da aba Liturgia.
     LiturgyKit expõe ICON_PATHS e anoLiturgico() informa a chave em f.icone.
     A impressão apenas troca a cor para a tinta escura do papel; a geometria do símbolo não muda. */
  function iconeFesta(f, classe) {
    var paths = Kit && Kit.ICON_PATHS, path = paths && f && paths[f.icone];
    if (!path) return '<svg class="ic ' + (classe || '') + '" aria-hidden="true"><use href="#i-festa"/></svg>';
    return '<svg class="ic festa-liturgia ' + (classe || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function pessoaisDoAno(a) {
    if (!estado.pessoais || !window.Festas || !Festas.list) return [];
    return Festas.list().filter(function (f) { return f && f.data >= a.inicio && f.data <= a.fim; })
      .sort(function (x, y) { return x.data < y.data ? -1 : x.data > y.data ? 1 : 0; });
  }

  function montar() {
    var a = Kit.anoLiturgico(estado.ano, estado.hemi), folha = el('folha');
    if (!a) { folha.innerHTML = '<p>Escolha um ano entre 1900 e 2200.</p>'; return null; }
    var festaPorData = {}; a.festas.forEach(function (f, i) { (festaPorData[f.data] = festaPorData[f.data] || []).push({ n: i + 1, f: f }); });
    var pess = pessoaisDoAno(a), pessPorData = {}; pess.forEach(function (f, i) { (pessPorData[f.data] = pessPorData[f.data] || []).push({ n: String.fromCharCode(97 + (i % 26)), f: f }); });
    var h = '';
    h += '<header class="cab"><div class="marca"><img src="assets/img/monograma-dourado-2x-100px.png" alt="" width="40" height="42"><span>CALENDARIUM</span></div>' +
      '<div class="tit"><h2>Ano Litúrgico ' + a.ano + '–' + (a.ano + 1) + '</h2>' +
      '<p>' + br(a.inicio) + ' a ' + br(a.fim) + ' · ' + a.luas + ' luas' + (a.treze ? ' (com mês de ajuste)' : '') + ' · Hemisfério ' + (a.hemisferio === 'sul' ? 'Sul' : 'Norte') + ' · começa na Lua Nova imediatamente anterior à Lua Nova do equinócio de março (' + br(a.equinocio[0]) + ')</p></div></header>';
    h += '<table class="grade"><caption class="sr">Calendário do ano litúrgico ' + a.ano + '–' + (a.ano + 1) + ': uma linha por lua, uma coluna por dia da lua. Cada célula traz o dia do mês civil.</caption><thead><tr><th class="rot" scope="col">Lua</th>';
    for (var d = 1; d <= 30; d++) h += '<th scope="col">' + d + '</th>';
    h += '</tr></thead><tbody>';
    a.meses.forEach(function (m) {
      var p0 = partes(m.inicio);
      h += '<tr class="' + (m.treze ? 'treze' : '') + '"><th class="rot" scope="row"><span class="selo">' + selo(m) + '</span><span class="rt"><b>' + esc(m.nome) + '</b>' +
        '<small>' + DIAS_C[diaSemana(m.inicio)] + ' ' + p0.d + '/' + (p0.m + 1) + ' · ' + m.dias + ' dias</small></span></th>';
      for (var i = 0; i < 30; i++) {
        if (i >= m.dias) { h += '<td class="vazio" aria-hidden="true"></td>'; continue; }
        var c = m.dates[i], p = partes(c), cl = ['d'], extra = '', sr = [];
        if (p.d === 1) { cl.push('mes1'); extra += '<span class="mm">' + MESES[p.m].slice(0, 3) + '</span>'; }
        var fase = m.fases[i];
        if (fase) { cl.push('f-' + fase); extra += '<svg class="ic fase" aria-hidden="true"><use href="#' + FASE_ICO[fase] + '"/></svg>'; sr.push(FASE_NOME[fase]); }
        var fs = festaPorData[c];
        if (fs) { cl.push('fest'); extra += '<span class="fn" aria-hidden="true">' + iconeFesta(fs[0].f, '') + fs.map(function (x) { return x.n; }).join(',') + '</span>';  fs.forEach(function (x) { sr.push('festa: ' + x.f.nome); }); }
        var ps = pessPorData[c];
        if (ps) { cl.push('pess'); extra += '<span class="pn" aria-hidden="true"><svg class="ic"><use href="#i-pessoal"/></svg>' + ps.map(function (x) { return x.n; }).join(',') + '</span>'; ps.forEach(function (x) { sr.push('festa pessoal: ' + x.f.nome); }); }
        h += '<td class="' + cl.join(' ') + '" title="' + esc(longa(c) + (sr.length ? ' — ' + sr.join('; ') : '')) + '"><span class="n">' + p.d + '</span>' + extra + (sr.length ? '<span class="sr">' + esc(longa(c) + ': ' + sr.join('; ')) + '</span>' : '') + '</td>';
      }
      h += '</tr>';
    });
    h += '</tbody></table>';
    h += '<section class="leg" aria-label="Legenda"><div class="col"><h3>Fases</h3><ul class="fases">' +
      ['nova', 'quartoCrescente', 'cheia', 'quartoMinguante'].map(function (k) { return '<li><svg class="ic" aria-hidden="true"><use href="#' + FASE_ICO[k] + '"/></svg> ' + FASE_NOME[k] + '</li>'; }).join('') + '</ul>' +
      '<p class="nota">O mês começa no dia litúrgico seguinte à Lua Nova. O número em cada célula é o dia do mês civil; “abr”, “mai”… marcam o dia 1º.</p></div>';
    h += '<div class="col fest-col"><h3>Festas do ano</h3><ol class="festas">' + a.festas.map(function (f) {
      return '<li value="' + (a.festas.indexOf(f) + 1) + '">' + iconeFesta(f, '') + '<b>' + esc(f.nome) + '</b> — ' + DIAS_C[diaSemana(f.data)] + ' ' + br(f.data) + '<small> · ' + esc(f.rotulo) + '</small></li>'; 
    }).join('') + '</ol></div>';
    h += '<div class="col">' + (pess.length ? '<h3>Festas pessoais</h3><ul class="pessoais">' + pess.map(function (f, i) {
      return '<li><svg class="ic" aria-hidden="true"><use href="#i-pessoal"/></svg><b>' + String.fromCharCode(97 + (i % 26)) + '</b> ' + esc(f.nome) + ' — ' + DIAS_C[diaSemana(f.data)] + ' ' + br(f.data) + '</li>';
    }).join('') + '</ul>' : '') +
      (a.treze ? '<p class="nota"><b>Mês de ajuste:</b> este ano tem 13 luas; a 13ª (símbolo de lua crescente voltada para baixo com “13”) acerta o calendário com as estações. Ela existe só nesta folha: o relógio do app continua com 12 meses.</p>' : '<p class="nota">Este ano tem 12 luas.</p>') +
      '</div></section>';
    h += '<footer class="rod">O dia litúrgico começa ao amanhecer (06:00 por padrão). Datas civis no fuso deste aparelho · equinócios e solstícios calculados a partir da longitude do Sol · Calendarium</footer>';
    folha.innerHTML = h;
    folha.style.setProperty('--linhas', String(a.luas));
    return a;
  }

  function idadeLunar(d) {
    try {
      if (window.MansoesLunares && MansoesLunares.elongation) {
        var e = MansoesLunares.elongation(d);
        if (e !== null && isFinite(e)) return (e / 360) * 29.53058867;
      }
    } catch (e) { /* usa a média abaixo */ }
    var ref = new Date(Date.UTC(2000, 0, 6, 18, 14, 0));
    var diff = (d - ref) / 86400000, c = 29.53058867;
    return ((diff % c) + c) % c;
  }
  function fasePrincipal(age) {
    if (age < 1.5 || age > 28.2) return 'nova';
    if (Math.abs(age - 7.38) < 1.1) return 'cres';
    if (Math.abs(age - 14.77) < 1.1) return 'cheia';
    if (Math.abs(age - 22.15) < 1.1) return 'min';
    return '';
  }
  function luaSvg(cx, cy, r, age) {
    var frac = age / 29.53058867, illum = frac < .5 ? frac * 2 : (1 - frac) * 2, wax = frac < .5;
    var out = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#0a0e14" stroke="#c9a84c" stroke-width="1"/>';
    if (age < 1.2 || age > 28.3) return out;
    if (Math.abs(age - 14.77) < 1.5) return out + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#e8d5a3"/>';
    var side = wax ? [90, -90] : [-90, 90], ex = r * Math.abs(1 - illum * 2);
    var path = 'M ' + cx + ' ' + (cy-r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy+r) + ' A ' + ex + ' ' + r + ' 0 0 ' + (wax ? 0 : 1) + ' ' + cx + ' ' + (cy-r) + ' Z';
    return out + '<path d="' + path + '" fill="#e8d5a3"/>';
  }
  function montarRodaMes(ano, mes) {
    var folha = el('folha'), antiga = document.querySelector('.roda-pagina');
    if (antiga) antiga.remove();

    /*
     * O "calendário circular" impresso é o mesmo disco da aba Mistérios:
     * mesmos anéis, símbolos, proporções e núcleo de luz do Liturgia.
     * A única diferença é que buildMystSVG é deliberadamente a variante
     * sem ponteiros/pontas. Para a escolha de um mês civil, usamos o meio
     * do primeiro dia às 12h como instante de referência, de forma
     * determinística e sem depender do horário atual do aparelho.
     */
    var dataRef = new Date(ano, mes, 1, 12, 0, 0, 0);
    var svg = window.liturgyMystSVGForDate
      ? window.liturgyMystSVGForDate(dataRef)
      : '';
    /* Na folha clara, o desenho do disco precisa usar traços/símbolos escuros.
       O disco permanece estruturalmente idêntico ao de Mistérios; apenas a paleta
       desta cópia destinada à impressão é convertida para tinta escura. */
    svg = svg
      .replace(/#f3d08a/gi, '#2b2418')
      .replace(/#e8dcc0/gi, '#3a3126')
      .replace(/#efe6d2/gi, '#2b2418')
      .replace(/#b9c6db/gi, '#3a3126')
      .replace(/#e0906a/gi, '#4b382c')
      .replace(/#a9c4a4/gi, '#354a3a')
      .replace(/#c9a45c/gi, '#5a4722')
      .replace(/rgba\(201,164,92,0\.35\)/gi, 'rgba(43,36,24,0.55)')
      .replace(/rgba\(201,164,92,0\.15\)/gi, 'rgba(43,36,24,0.35)');
    var nome = MESES[mes];
    var h = '<section class="roda-impressa" aria-label="Disco litúrgico de ' + esc(nome) + ' de ' + ano + '"><h3>Disco litúrgico · ' + esc(nome) + ' de ' + ano + '</h3>' +
      '<p class="roda-sub">Disco do Liturgia como na aba Mistérios, sem ponteiros.</p><div class="roda-wrap">' + svg + '</div>' +
      '<div class="roda-legenda"><span>Mesmo disco da aba Mistérios</span><span>Sem ponteiros</span><span>Referência: 1º dia do mês escolhido</span></div></section>';
    folha.insertAdjacentHTML('afterend', '<section class="roda-pagina">' + h + '</section>');
  }
  function phaseNamePrint(age) {
    var n = Math.floor((age / 29.53058867) * 8 + .5) % 8;
    return ['Lua Nova','Crescente Côncava','Quarto Crescente','Crescente Convexa','Lua Cheia','Minguante Convexa','Quarto Minguante','Minguante Côncava'][n];
  }

  function aplicarPapel() {
    el('folha').setAttribute('data-papel', estado.papel);
    var st = el('estiloPagina');
    if (!st) { st = document.createElement('style'); st.id = 'estiloPagina'; document.head.appendChild(st); }
    st.textContent = '@page { size: ' + (estado.papel === 'a3' ? 'A3' : 'A4') + ' landscape; margin: 0; }';
    escalar();
  }
  function escalar() {
    var prev = el('prev'), folha = el('folha');
    folha.style.zoom = '';
    var disponivel = prev.clientWidth - 8, real = folha.offsetWidth;
    if (real > disponivel && disponivel > 0) folha.style.zoom = String(disponivel / real);
  }

  function desenhar() {
    var a = montar();
    var mc = parseInt(el('mesCircular').value, 10);
    if (isFinite(mc) && mc >= 0 && mc <= 11) montarRodaMes(estado.ano, mc);
    el('ano').value = estado.ano;
    el('estado').textContent = a ? 'Prévia pronta: ' + a.luas + ' luas, de ' + br(a.inicio) + ' a ' + br(a.fim) + '.' : 'Ano fora do intervalo 1900–2200.';
    document.title = a ? 'Calendário litúrgico ' + a.ano + '–' + (a.ano + 1) + ' — Calendarium' : 'Calendário impresso — Calendarium';
    escalar();
  }
  function marcarRadios() {
    ['hemi', 'papel'].forEach(function (n) {
      Array.prototype.forEach.call(document.getElementsByName(n), function (r) { r.checked = r.value === estado[n]; });
    });
    el('pessoais').checked = estado.pessoais;
  }

  function iniciar() {
    if (!Kit || !Kit.anoLiturgico) { el('estado').textContent = 'Não foi possível carregar o cálculo do calendário.'; return; }
    var q = new URLSearchParams(location.search);
    var h0 = q.get('h') || ler('hemi', null) || Kit.hemisferio();
    try { h0 = h0 || localStorage.getItem('calendarium.hemisferio'); } catch (e) { /* ignora */ }
    estado.hemi = h0 === 'norte' ? 'norte' : 'sul';
    estado.papel = (q.get('papel') || ler('papel', 'a4')) === 'a3' ? 'a3' : 'a4';
    estado.pessoais = (q.get('pessoais') || ler('pessoais', '0')) === '1';
    var an = parseInt(q.get('ano'), 10);
    estado.ano = an >= 1900 && an <= 2200 ? an : anoPadrao();
    marcarRadios(); aplicarPapel(); desenhar();

    function mudaAno(v) { v = parseInt(v, 10); if (v >= 1900 && v <= 2200) { estado.ano = v; desenhar(); } }
    el('ano').addEventListener('change', function () { mudaAno(el('ano').value); });
    el('anoMenos').addEventListener('click', function () { mudaAno(estado.ano - 1); });
    el('anoMais').addEventListener('click', function () { mudaAno(estado.ano + 1); });
    ['hemi', 'papel'].forEach(function (n) {
      Array.prototype.forEach.call(document.getElementsByName(n), function (r) {
        r.addEventListener('change', function () {
          if (!r.checked) return;
          estado[n] = r.value; if (n !== 'hemi') gravar(n, r.value);
          if (n === 'hemi') desenhar();
          if (n === 'papel') { aplicarPapel(); }
        });
      });
    });
    el('pessoais').addEventListener('change', function () { estado.pessoais = el('pessoais').checked; gravar('pessoais', estado.pessoais ? '1' : '0'); desenhar(); });
    el('mesCircular').addEventListener('change', function () { montarRodaMes(estado.ano, parseInt(el('mesCircular').value, 10)); });
    el('imprimir').addEventListener('click', function () { window.print(); });
    window.addEventListener('resize', escalar);
    window.addEventListener('beforeprint', function () { el('folha').style.zoom = ''; });
    window.addEventListener('afterprint', escalar);
    document.addEventListener('calendarium:amanhecer-mudou', desenhar);
    if (window.Festas && Festas.onChange) { try { Festas.onChange(function () { if (estado.pessoais) desenhar(); }); } catch (e) { /* ignora */ } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.ImprimirCalendario = { estado: estado, desenhar: desenhar };
})();
