/* Lembretes de Noumênia, fases da Lua, festas e marcos do dia (8.1.0; marcos na 8.3.0) — avisos da Lua Nova (Noumênia), do Quarto Crescente, da Lua Cheia e do Quarto Minguante, das 8 festas do ano litúrgico,
   das festas pessoais e, 5 minutos antes, do Nascer do Sol, do Meio-Dia celeste e do Pôr do Sol.
   · Tudo neste aparelho: preferências em localStorage "calendarium.lembretes.*" (não vão para a nuvem); sem conta e sem internet.
   · A permissão de notificação só é pedida quando a pessoa toca em "Ativar lembretes".
   · Verifica ao abrir o app e quando a aba volta a ficar visível. Se houver permissão, usa notificação do sistema
     (registration.showNotification); senão, mostra um aviso dentro do app (#lembreteAviso).
   · Em navegadores que têm Periodic Background Sync (Chrome/Edge com o app instalado) a página guarda a agenda pronta no Cache Storage
     ("lembretes-agenda") e o sw.js avisa mesmo com o app fechado. Onde não houver, nada disso aparece e o app segue igual.
   · MARCOS DO DIA (8.3.0): sem nenhuma seleção, junto com "Ativar lembretes". Os horários são os calculados pelo próprio app
     (OuranosCalc: nascer/pôr do Sol e a equação do tempo, as mesmas fórmulas do Mapa Astral/Calendário Litúrgico) para o lugar da pessoa
     (Ouranos.location(), a mesma fonte do Mapa Astral). O Meio-Dia celeste é o instante em que a hora solar verdadeira é 12:00 (o
     "Ápice do dia ⛢" do Mapa Astral). Um local simulado no painel "Local e fuso do mapa" NÃO vale aqui (só o lugar real da pessoa).
     Sem local conhecido: 06:00 / 12:00 / 18:00 aproximados, ditos como tais. Um único setTimeout agenda o próximo aviso.
   · Na web, notificação em horário exato com o app totalmente fechado só é possível com servidor de push; sem ele, os avisos dos
     marcos funcionam com o app aberto ou em segundo plano.
   · Não usa Notification Triggers nem o aviso de atualização, a intro ou o Diário como lugar de aviso.
   API: window.Lembretes { agenda(hoje?), verificar(), ativar(), desativar(), prefs(), marcos(civil?), proximosMarcos(), reagendar() }
        (+ ganchos de teste _deslocar(ms), _zerar(), _timer()).  Script clássico. */
(function () {
  'use strict';
  var P = 'calendarium.lembretes.';
  var CACHE = 'lembretes-agenda';
  var TAG_SYNC = 'calendarium-lembretes';
  var DIAS_AGENDA = 400;
  var PADRAO = { ativo: '0', noumenia: '1', fases: '1', festas: '1', pessoais: '1', antecedencia: '0', aberto: '0' };
  var el = function (id) { return document.getElementById(id); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  function ler(k) { try { var v = localStorage.getItem(P + k); return v == null ? PADRAO[k] : v; } catch (e) { return PADRAO[k]; } }
  function gravar(k, v) { try { localStorage.setItem(P + k, String(v)); } catch (e) { /* sem armazenamento: vale só nesta sessão */ } }
  function prefs() { return { ativo: ler('ativo') === '1', noumenia: ler('noumenia') === '1', fases: ler('fases') === '1', festas: ler('festas') === '1', pessoais: ler('pessoais') === '1', antecedencia: ler('antecedencia') === '1' ? 1 : 0 }; }
  function avisados() { try { return JSON.parse(localStorage.getItem(P + 'avisados') || '{}') || {}; } catch (e) { return {}; } }
  function gravarAvisados(o) { try { localStorage.setItem(P + 'avisados', JSON.stringify(o)); } catch (e) { /* ignora */ } }

  function civil(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function somaDias(c, n) { var d = new Date(Date.UTC(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8, 10) + n)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function br(c) { return c.slice(8, 10) + '/' + c.slice(5, 7) + '/' + c.slice(0, 4); }

  /* ================= MARCOS DO DIA (8.3.0) ================= */
  var ANTES_MS = 5 * 60000;
  var NOMES = { nascer: 'Nascer do Sol', meio: 'Meio-Dia celeste', por: 'Pôr do Sol' };
  var ORDEM = ['nascer', 'meio', 'por'];
  var desloc = 0, tmr = null;                              /* desloc: só para testes (_deslocar) */
  function agora() { return Date.now() + desloc; }
  function ms0(c, h) { return new Date(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8, 10), h || 0, 0, 0).getTime(); }   /* instante local (do aparelho) de c às h horas */
  function fmtHora(ms) {
    try { return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: (window.CoelumTz && CoelumTz.device) || undefined }).format(new Date(ms)); }
    catch (e) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  }
  function civilMs(ms) { var d = new Date(ms); return civil(d); }

  /* Lugar da pessoa: o do aparelho (Ouranos.location(), a fonte do Mapa Astral) quando real; um lugar simulado no painel do Mapa não vale.
     Guardado arredondado a 2 casas em calendarium.lembretes.local só enquanto os lembretes estão ativos. */
  function localGuardado() {
    try { var v = JSON.parse(localStorage.getItem(P + 'local') || 'null'); if (v && isFinite(v.lat) && isFinite(v.lon)) return { lat: +v.lat, lon: +v.lon }; } catch (e) { /* ignora */ }
    return null;
  }
  function localAtual() {
    var O = (typeof Ouranos !== 'undefined') ? Ouranos : null, l = null;   /* const global (não é window.Ouranos) */
    try { l = O && O.location ? O.location() : null; } catch (e) { l = null; }
    if (l && l.lat != null && isFinite(l.lat) && isFinite(l.lon) && !l.simulada) {
      var r = { lat: Math.round(l.lat * 100) / 100, lon: Math.round(l.lon * 100) / 100 };
      if (prefs().ativo) { try { localStorage.setItem(P + 'local', JSON.stringify(r)); } catch (e) { /* ignora */ } }
      return r;
    }
    return localGuardado();
  }
  function apagarLocal() { try { localStorage.removeItem(P + 'local'); } catch (e) { /* ignora */ } }

  /* Meio-Dia celeste: instante mais próximo de refMs em que a hora solar verdadeira = 12:00 (mesma conta de computeAstralRaw) */
  function meioDiaCeleste(refMs, lon) {
    var C = window.OuranosCalc, t = refMs;
    if (!C || !C.centuries || !C.equationOfTime) return null;
    for (var i = 0; i < 4; i++) {
      var d = new Date(t), T = C.centuries(d);
      var utcH = d.getUTCHours() + d.getUTCMinutes() / 60 + (d.getUTCSeconds() + d.getUTCMilliseconds() / 1000) / 3600;
      var solarH = (((utcH + lon / 15 + C.equationOfTime(T) / 60) % 24) + 24) % 24;
      t += ((((12 - solarH + 12) % 24) + 24) % 24 - 12) * 3600000;
    }
    return t;
  }
  /* Marcos do dia civil c (AAAA-MM-DD, do aparelho): [{ id, nome, ms, aprox, chave, aviso }] em ordem de horário.
     loc = { lat, lon } ou null (sem local: 06:00/12:00/18:00 aproximados). */
  function marcos(c, loc) {
    c = c || civil(new Date(agora()));
    if (loc === undefined) loc = localAtual();
    var ini = ms0(c, 0), fim = ms0(somaDias(c, 1), 0), out = [], C = window.OuranosCalc;
    function item(id, ms, aprox) { return { id: id, nome: NOMES[id], ms: ms, aprox: !!aprox, chave: 'marco-' + c + '-' + id, aviso: ms - ANTES_MS }; }
    if (!loc || !C || !C.sunriseNear || !C.sunsetNear) {
      [['nascer', 6], ['meio', 12], ['por', 18]].forEach(function (x) { out.push(item(x[0], ms0(c, x[1]), true)); });
      return out;
    }
    var achados = {};
    [-1, 0, 1].forEach(function (k) {                    /* tenta os dias vizinhos: com fuso distante do lugar o evento cai noutro dia civil */
      var dia = somaDias(c, k);
      var ev = { nascer: C.sunriseNear(ms0(dia, 6), loc.lat, loc.lon), por: C.sunsetNear(ms0(dia, 18), loc.lat, loc.lon), meio: { ms: meioDiaCeleste(ms0(dia, 12), loc.lon) } };
      ORDEM.forEach(function (id) { var e = ev[id]; if (e && e.ms != null && e.ms >= ini && e.ms < fim && !achados[id]) achados[id] = e.ms; });
    });
    ORDEM.forEach(function (id) { if (achados[id] != null) out.push(item(id, achados[id], false)); });
    return out.sort(function (a, b) { return a.ms - b.ms; });
  }
  function textoMarco(m) {
    var h = fmtHora(m.ms), aprox = m.aprox ? ' (horário aproximado — informe seu local)' : '';
    if (m.id === 'meio') return 'Ápice do dia (⛢): o Sol no meridiano às ' + h + '.' + aprox;
    return (m.id === 'nascer' ? 'O Sol nasce às ' : 'O Sol se põe às ') + h + ' no seu lugar.' + aprox;
  }
  function eventoMarco(m) { return { chave: m.chave, tipo: 'marco', titulo: m.nome + ' em 5 minutos', corpo: textoMarco(m) }; }
  /* Próximos marcos ainda não avisados (hoje e amanhã), com o aviso 5 min antes; os que já passaram ficam de fora */
  function proximosMarcos() {
    var n = agora(), hoje = civilMs(n), ja = avisados(), loc = localAtual(), lista = [];
    [hoje, somaDias(hoje, 1)].forEach(function (c) {
      marcos(c, loc).forEach(function (m) { if (m.ms > n && !ja[m.chave]) lista.push(m); });
    });
    return lista.sort(function (a, b) { return a.aviso - b.aviso; });
  }
  /* Marcos de hoje e amanhã que ainda não passaram, no formato da agenda do service worker (quando = hora do aviso; ate = hora do marco) */
  function eventosMarcos() {
    var n = agora(), hoje = civilMs(n), loc = localAtual(), out = [];
    [hoje, somaDias(hoje, 1)].forEach(function (c) {
      marcos(c, loc).forEach(function (m) {
        if (m.ms <= n) return;
        var e = eventoMarco(m); out.push({ chave: e.chave, tipo: 'marco', titulo: e.titulo, corpo: e.corpo, quando: m.aviso, ate: m.ms });
      });
    });
    return out;
  }
  /* Arquivo de calendário (.ics) com os marcos dos próximos dias: o app Calendário do aparelho dispara o alarme 5 min antes,
     sem depender do navegador nem de o Calendarium estar aberto. */
  function icsData(ms) { var d = new Date(ms); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z'; }
  function icsTxt(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function gerarIcs(dias) {
    var loc = localAtual(); if (!loc) return null;
    dias = Math.max(1, Math.min(60, dias || 30));
    var hoje = civilMs(agora()), n = agora(), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calendarium//Marcos do dia//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Calendarium — marcos do dia'];
    for (var i = 0; i < dias; i++) {
      marcos(somaDias(hoje, i), loc).forEach(function (m) {
        if (m.aprox || m.ms + 300000 <= n) return;
        L.push('BEGIN:VEVENT', 'UID:' + m.chave + '@calendarium', 'DTSTAMP:' + icsData(n), 'DTSTART:' + icsData(m.ms), 'DTEND:' + icsData(m.ms + 300000),
          'SUMMARY:' + icsTxt(m.nome + ' — Calendarium'), 'DESCRIPTION:' + icsTxt(textoMarco(m)),
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTxt(m.nome + ' em 5 minutos'), 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT');
      });
    }
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  function baixarIcs() {
    var t = gerarIcs(30);
    if (!t) { dizer('Para gerar os alarmes, informe seu local: permita a localização ou escolha o lugar no Mapa Astral.'); return; }
    try {
      var url = URL.createObjectURL(new Blob([t], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
      a.href = url; a.download = 'calendarium-marcos-do-dia.ics'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      dizer('Arquivo gerado para os próximos 30 dias. Abra-o no aparelho e adicione ao Calendário: os alarmes tocam 5 minutos antes de cada marco.');
    } catch (e) { dizer('Não foi possível gerar o arquivo neste navegador.'); }
  }
  function limparTimer() { if (tmr != null) { clearTimeout(tmr); tmr = null; } }
  /* Um único temporizador: dispara no aviso mais próximo ou na virada do dia (o que vier antes) */
  function reagendar() {
    limparTimer();
    if (!prefs().ativo) return;
    var n = agora(), prox = proximosMarcos(), meiaNoite = ms0(somaDias(civilMs(n), 1), 0) + 1000, alvo = meiaNoite;
    if (prox.length && prox[0].aviso < alvo) alvo = prox[0].aviso;
    var espera = Math.min(Math.max(0, alvo - n), 2147000000);
    tmr = setTimeout(function () { tmr = null; disparar(); }, espera);
    atualizarMarcosLinha();
    guardarAgenda();                                     /* o service worker recebe os marcos já calculados */
  }
  function disparar() {
    if (!prefs().ativo) { limparTimer(); return Promise.resolve([]); }
    return enviadosPeloSw().then(function (sw) {        /* o service worker pode já ter avisado com o app fechado */
    var n = agora(), ja = avisados(), hoje = civilMs(n);
    var devidos = proximosMarcos().filter(function (m) { return m.aviso <= n && !sw[m.chave]; });
    proximosMarcos().forEach(function (m) { if (sw[m.chave]) ja[m.chave] = hoje; });
    devidos.forEach(function (m) { ja[m.chave] = hoje; });   /* marca antes de avisar: nunca duplica */
    gravarAvisados(ja);
    var dentro = [];
    return devidos.reduce(function (acc, m) {
      return acc.then(function () { return notificar(eventoMarco(m)); }).then(function (feito) { if (!feito) dentro.push(eventoMarco(m)); });
    }, Promise.resolve()).then(function () {
      if (dentro.length) mostrarAviso(dentro);
      reagendar();
      return devidos;
    });
    });
  }
  function marcosLinhaTexto() {
    var ms = marcos(civilMs(agora()), localAtual()); if (!ms.length) return '';
    var aprox = ms.some(function (m) { return m.aprox; });
    var partes = ms.map(function (m) { return m.nome + ' ' + fmtHora(m.ms); }).join(' · ');
    return aprox ? 'Hoje (horários aproximados — informe seu local): ' + partes + '.'
                 : 'Hoje: ' + partes + '. Horários do seu lugar, pelo Calendário Litúrgico e o Mapa Astral.';
  }
  function atualizarMarcosLinha() {
    var e = el('lembMarcos'); if (!e) return;
    var ativo = prefs().ativo; e.hidden = !ativo;
    e.textContent = ativo ? marcosLinhaTexto() : '';
  }

  /* Fases da Lua (além da Lua Nova, que é a Noumênia): Quarto Crescente, Lua Cheia e Quarto Minguante, nos instantes exatos de
     MansoesLunares.phaseInstants (mesma conta da aba Lunar). Cada fase cai no dia civil do aparelho em que ocorre. */
  var NOMES_FASE = { cres: 'Quarto Crescente', cheia: 'Lua Cheia', min: 'Quarto Minguante' };
  var cacheFases = { de: '', ate: '', lista: [] };
  function fasesLua(de, ate) {
    if (cacheFases.de === de && cacheFases.ate === ate) return cacheFases.lista;
    var M = window.MansoesLunares, lista = [];
    if (M && M.phaseInstants) {
      try {
        M.phaseInstants(ms0(somaDias(de, -1), 0), ms0(somaDias(ate, 1), 0)).forEach(function (x) {
          if (NOMES_FASE[x.k]) lista.push({ k: x.k, nome: NOMES_FASE[x.k], ms: x.ms, data: civil(new Date(x.ms)) });
        });
      } catch (e) { /* sem fases: segue só com o resto */ }
    }
    cacheFases = { de: de, ate: ate, lista: lista };
    return lista;
  }

  /* Agenda: lista de { chave, tipo, data, avisar, titulo, corpo } dos próximos ~400 dias, já filtrada pelas escolhas da pessoa */
  function agenda(hoje) {
    var p = prefs(), K = window.LiturgyKit, out = [];
    hoje = hoje || civil(new Date());
    var fim = somaDias(hoje, DIAS_AGENDA), quando = p.antecedencia ? 'Amanhã' : 'Hoje';
    function add(tipo, data, titulo, corpo) {
      if (data < somaDias(hoje, -1) || data > fim) return;
      var avisar = somaDias(data, -p.antecedencia);
      out.push({ chave: tipo + '|' + data + '|' + p.antecedencia, tipo: tipo, data: data, avisar: avisar, titulo: quando + ': ' + titulo, corpo: corpo });
    }
    if (K && K.anoLiturgico && (p.noumenia || p.festas)) {
      var y = +hoje.slice(0, 4), vistos = {};
      [y - 1, y, y + 1].forEach(function (ano) {
        var a = K.anoLiturgico(ano); if (!a) return;
        if (p.noumenia) a.meses.forEach(function (m) { if (!vistos['n' + m.inicio]) { vistos['n' + m.inicio] = 1; add('noumenia', m.inicio, 'Noumênia', 'Lua Nova — começa o mês litúrgico ' + m.nome + ' (' + br(m.inicio) + ').'); } });
        if (p.festas) a.festas.forEach(function (f) { if (!vistos['f' + f.k + f.data]) { vistos['f' + f.k + f.data] = 1; add('festa', f.data, f.nome, f.rotulo + ' (' + br(f.data) + ').'); } });
      });
    }
    if (p.fases) fasesLua(hoje, fim).forEach(function (f) { add('fase', f.data, f.nome, f.nome + ' às ' + fmtHora(f.ms) + ' (' + br(f.data) + ').'); });
    if (p.pessoais && window.Festas && Festas.list) {
      Festas.list().forEach(function (f) { if (f && f.data) add('pessoal', f.data, f.nome, 'Sua festa pessoal (' + br(f.data) + ').'); });
    }
    return out.sort(function (a, b) { return a.avisar < b.avisar ? -1 : a.avisar > b.avisar ? 1 : 0; });
  }

  /* ---- Cache Storage (agenda para o service worker) ---- */
  function cacheOk() { return typeof caches !== 'undefined' && caches.open; }
  /* Agendamento nativo no aparelho (Notification Triggers), quando o navegador oferece: o aviso sai na hora certa mesmo com o app fechado.
     Sem esse recurso (a maioria dos navegadores hoje), os avisos seguem pelo temporizador da página e pelo service worker. */
  function gatilhosOk() { return typeof Notification !== 'undefined' && typeof TimestampTrigger !== 'undefined' && 'showTrigger' in Notification.prototype && Notification.permission === 'granted' && 'serviceWorker' in navigator; }
  function agendarNativo() {
    if (!gatilhosOk()) return Promise.resolve(false);
    var ativo = prefs().ativo, lista = ativo ? eventosMarcos() : [];
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.getNotifications({ includeTriggered: false }).then(function (antigas) {
        antigas.forEach(function (n) { if (/^marco-/.test(n.tag || '')) n.close(); });     /* refaz a lista do zero: sem duplicar */
        return Promise.all(lista.map(function (e) {
          return reg.showNotification(e.titulo, { body: e.corpo, tag: e.chave, lang: 'pt-BR', icon: 'assets/img/monograma-dourado-3x-150px.png', data: { url: './' }, showTrigger: new TimestampTrigger(e.quando) });
        }));
      });
    }).then(function () { return true; }).catch(function () { return false; });
  }
  function guardarAgenda() {
    if (!cacheOk()) return Promise.resolve();
    var p = prefs();
    if (!p.ativo) return caches.delete(CACHE).catch(function () {});
    var corpo = JSON.stringify({ gerado: civil(new Date()), eventos: agenda().concat(eventosMarcos()) });
    agendarNativo();
    return caches.open(CACHE).then(function (c) { return c.put('agenda.json', new Response(corpo, { headers: { 'Content-Type': 'application/json' } })); }).catch(function () {});
  }
  function enviadosPeloSw() {
    if (!cacheOk()) return Promise.resolve({});
    return caches.open(CACHE).then(function (c) { return c.match('enviados.json'); }).then(function (r) { return r ? r.json() : {}; }).catch(function () { return {}; });
  }
  function registrarSync() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) {
      if (!reg.periodicSync || !reg.periodicSync.register) return false;
      return reg.periodicSync.register(TAG_SYNC, { minInterval: 12 * 3600 * 1000 }).then(function () { return true; });
    }).catch(function () { return false; });
  }
  function removerSync() {
    if (!('serviceWorker' in navigator)) return Promise.resolve();
    return navigator.serviceWorker.ready.then(function (reg) { if (reg.periodicSync && reg.periodicSync.unregister) return reg.periodicSync.unregister(TAG_SYNC); }).catch(function () {});
  }

  /* ---- aviso dentro do app ---- */
  function podeMostrarAviso() {
    var intro = el('intro');
    if (intro && intro.style.display !== 'none') return false;
    return !el('tour');
  }
  var fila = [];
  function mostrarAviso(itens) {
    fila = fila.concat(itens);
    var caixa = el('lembreteAviso');
    if (!caixa) {
      caixa = document.createElement('div');
      caixa.id = 'lembreteAviso'; caixa.className = 'lembrete-aviso'; caixa.setAttribute('role', 'status'); caixa.setAttribute('aria-live', 'polite'); caixa.hidden = true;
      caixa.innerHTML = '<p class="lembrete-tit">Lembretes</p><ul class="lembrete-lista"></ul><button type="button" class="lembrete-fechar">Entendi</button>';
      document.body.appendChild(caixa);
      caixa.querySelector('.lembrete-fechar').addEventListener('click', function () { caixa.hidden = true; fila = []; });
    }
    if (!podeMostrarAviso()) { setTimeout(function () { if (fila.length) mostrarAviso([]); }, 4000); return; }
    caixa.querySelector('.lembrete-lista').innerHTML = fila.map(function (i) { return '<li><b>' + esc(i.titulo) + '</b><span>' + esc(i.corpo) + '</span></li>'; }).join('');
    caixa.hidden = false;
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function notificar(ev) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return Promise.resolve(false);
    var espera = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('sem-sw')); }, 2500); });   /* sem service worker não trava */
    return Promise.race([navigator.serviceWorker.ready, espera]).then(function (reg) {
      return reg.showNotification(ev.titulo, { body: ev.corpo, tag: ev.chave, lang: 'pt-BR', icon: 'assets/img/monograma-dourado-3x-150px.png', data: { url: './' } });
    }).then(function () { return true; }).catch(function () { return false; });
  }

  /* Vê o que vence hoje e ainda não foi avisado. Devolve uma promessa com a lista de eventos avisados. */
  function verificar() {
    var p = prefs();
    if (!p.ativo) return Promise.resolve([]);
    var hoje = civil(new Date()), ja = avisados(), pendentes = agenda(hoje).filter(function (e) { return e.avisar === hoje && !ja[e.chave]; });
    if (!pendentes.length) return guardarAgenda().then(function () { return []; });
    return enviadosPeloSw().then(function (sw) {
      pendentes = pendentes.filter(function (e) { return !sw[e.chave]; });
      var dentro = [];
      return pendentes.reduce(function (acc, ev) {
        return acc.then(function () { return notificar(ev); }).then(function (feito) { if (!feito) dentro.push(ev); });
      }, Promise.resolve()).then(function () {
        pendentes.forEach(function (e) { ja[e.chave] = hoje; });
        Object.keys(ja).forEach(function (k) { if (ja[k] < somaDias(hoje, -10)) delete ja[k]; });
        gravarAvisados(ja);
        if (dentro.length) mostrarAviso(dentro);
        return guardarAgenda().then(function () { return pendentes; });
      });
    });
  }

  /* ---- painel na aba Mistérios ---- */
  var MSG = {
    desligado: 'Os lembretes estão desligados.',
    granted: 'Lembretes ligados. O aparelho vai avisar quando você abrir o Calendarium.',
    sync: ' Neste navegador, o aviso também pode chegar com o app fechado (o navegador decide a hora).',
    negado: 'As notificações estão bloqueadas neste navegador. Os lembretes aparecerão como um aviso aqui dentro do app, quando você abri-lo.',
    semApi: 'Este navegador não mostra notificações. Os lembretes aparecerão como um aviso aqui dentro do app, quando você abri-lo.',
    padrao: 'Lembretes ligados. O aviso aparecerá aqui dentro do app quando você abri-lo.'
  };
  function dizer(t) { var e = el('lembEstado'); if (e) e.textContent = t; }
  function estadoTexto() {
    var p = prefs();
    if (!p.ativo) return Promise.resolve(MSG.desligado);
    if (typeof Notification === 'undefined') return Promise.resolve(MSG.semApi);
    if (Notification.permission === 'denied') return Promise.resolve(MSG.negado);
    if (Notification.permission === 'granted') return registrarSync().then(function (s) { return MSG.granted + (s ? MSG.sync : ''); });
    return Promise.resolve(MSG.padrao);
  }
  function atualizarPainel() {
    var b = el('lembAtivar'); if (!b) return;
    var p = prefs();
    b.textContent = p.ativo ? 'Desativar lembretes' : 'Ativar lembretes';
    b.setAttribute('aria-pressed', p.ativo ? 'true' : 'false');
    el('lembTeste').hidden = !p.ativo;
    el('lembNoumenia').checked = p.noumenia; el('lembFases').checked = p.fases; el('lembFestas').checked = p.festas; el('lembPessoais').checked = p.pessoais;
    el('lembDia0').checked = p.antecedencia === 0; el('lembDia1').checked = p.antecedencia === 1;
    atualizarMarcosLinha();
    return estadoTexto().then(dizer);
  }
  function ativar() {
    gravar('ativo', '1');
    var pedir = (typeof Notification !== 'undefined' && Notification.permission === 'default' && Notification.requestPermission) ? Promise.resolve(Notification.requestPermission()).catch(function () {}) : Promise.resolve();
    return pedir.then(function () { localAtual(); return guardarAgenda(); }).then(atualizarPainel).then(verificar).then(function (r) { reagendar(); return r; });
  }
  function desativar() {
    gravar('ativo', '0');
    limparTimer(); apagarLocal();
    return removerSync().then(guardarAgenda).then(atualizarPainel);
  }
  function montar() {
    var host = el('lembretesBox');
    if (!host || el('lembAtivar')) return;
    host.innerHTML =
      '<details class="myst-lembretes" id="lembDet"' + (ler('aberto') === '1' ? ' open' : '') + '>' +
        '<summary id="lembTit">Lembretes</summary>' +
        '<p class="lemb-txt">Avisos da Noumênia (Lua Nova), das outras fases da Lua (Quarto Crescente, Lua Cheia e Quarto Minguante), das oito festas do ano litúrgico e das suas festas pessoais, e, 5 minutos antes, do Nascer do Sol, do Meio-Dia celeste e do Pôr do Sol. Funcionam neste aparelho, sem conta e sem internet.</p>' +
        '<fieldset class="lemb-g"><legend>Avisar sobre</legend>' +
          '<label><input type="checkbox" id="lembNoumenia"> Noumênia (começo de cada mês lunar)</label>' +
          '<label><input type="checkbox" id="lembFases"> Fases da Lua (Quarto Crescente, Cheia e Minguante)</label>' +
          '<label><input type="checkbox" id="lembFestas"> As oito festas do ano</label>' +
          '<label><input type="checkbox" id="lembPessoais"> Minhas festas pessoais</label></fieldset>' +
        '<fieldset class="lemb-g"><legend>Quando</legend>' +
          '<label><input type="radio" name="lembQuando" id="lembDia0" value="0"> No próprio dia</label>' +
          '<label><input type="radio" name="lembQuando" id="lembDia1" value="1"> Um dia antes</label></fieldset>' +
        '<button type="button" class="lemb-btn" id="lembAtivar" aria-pressed="false">Ativar lembretes</button>' +
        '<button type="button" class="lemb-btn lemb-btn-2" id="lembIcs">Alarmes no calendário do aparelho (30 dias)</button>' +
        '<button type="button" class="lemb-btn lemb-btn-2" id="lembTeste" hidden>Enviar aviso de teste</button>' +
        '<p class="lemb-estado" id="lembEstado" role="status" aria-live="polite"></p>' +
        '<p class="lemb-marcos" id="lembMarcos" hidden></p>' +
        '<p class="lemb-nota" id="lembNota">Os avisos dos marcos aparecem na barra de notificações do aparelho. Com o app aberto ou em segundo plano saem na hora certa; com o app totalmente fechado dependem do navegador (agendamento nativo ou sincronização periódica), e a garantia de horário exato só existe com um servidor de push. Para alarmes que não dependem do navegador, use "Alarmes no calendário do aparelho"; para conferir as notificações, "Enviar aviso de teste".</p>' +
      '</details>';
    el('lembDet').addEventListener('toggle', function () { gravar('aberto', el('lembDet').open ? '1' : '0'); });
    function mudou() {
      gravar('noumenia', el('lembNoumenia').checked ? '1' : '0'); gravar('fases', el('lembFases').checked ? '1' : '0'); gravar('festas', el('lembFestas').checked ? '1' : '0'); gravar('pessoais', el('lembPessoais').checked ? '1' : '0');
      gravar('antecedencia', el('lembDia1').checked ? '1' : '0');
      guardarAgenda();
    }
    ['lembNoumenia', 'lembFases', 'lembFestas', 'lembPessoais', 'lembDia0', 'lembDia1'].forEach(function (id) { el(id).addEventListener('change', mudou); });
    el('lembIcs').addEventListener('click', baixarIcs);
    el('lembTeste').addEventListener('click', function () {
      dizer('Enviando aviso de teste…');
      notificar({ titulo: 'Aviso de teste — Calendarium', corpo: 'É assim que o aviso dos marcos do dia aparece na barra de notificações do aparelho.', chave: 'teste-lembrete' }).then(function (ok) {
        dizer(ok ? 'Aviso de teste enviado: veja a barra de notificações do aparelho.' : 'Não foi possível enviar: permita as notificações do Calendarium nas configurações do navegador/aparelho (e abra o app por https).');
      });
    });
    el('lembAtivar').addEventListener('click', function () { if (prefs().ativo) desativar(); else ativar(); });
    atualizarPainel();
  }

  function iniciar() {
    montar();
    var quando = function () { setTimeout(function () { try { verificar().then(function () { reagendar(); }, function () { reagendar(); }); } catch (e) { /* ignora */ } }, 1500); };
    var intro = el('intro');
    if (!intro || intro.style.display === 'none') quando(); else document.addEventListener('calendarium:intro-fim', quando, { once: true });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') quando(); });
    document.addEventListener('calendarium:hemisferio-mudou', function () { if (prefs().ativo) guardarAgenda(); });
    /* lugar real mudou (GPS) ou negado: recalcula os marcos e reagenda */
    ['calendarium:localizacao', 'calendarium:localizacao-erro'].forEach(function (ev) { document.addEventListener(ev, function () { if (prefs().ativo) { localAtual(); reagendar(); atualizarPainel(); } }); });
    if (prefs().ativo) reagendar();
    if (window.Festas && Festas.onChange) { try { Festas.onChange(function () { if (prefs().ativo) guardarAgenda(); }); } catch (e) { /* ignora */ } }
  }
  window.Lembretes = {
    agenda: agenda, ics: gerarIcs, verificar: verificar, ativar: ativar, desativar: desativar, prefs: prefs,
    marcos: marcos, proximosMarcos: proximosMarcos, reagendar: reagendar,
    /* ganchos de teste (não documentados): desloca o "agora" interno e reagenda; zera deslocamento, timer, avisados e local guardado */
    _deslocar: function (ms) { desloc += Number(ms) || 0; reagendar(); return agora(); },
    _zerar: function () { desloc = 0; limparTimer(); try { localStorage.removeItem(P + 'avisados'); } catch (e) { /* ignora */ } },
    _timer: function () { return tmr != null ? 1 : 0; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
