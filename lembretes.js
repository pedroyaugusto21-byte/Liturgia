/* Lembretes de Noumênia e festas (8.1.0) — avisos da Lua Nova (Noumênia), das 8 festas do ano litúrgico e das festas pessoais.
   · Tudo neste aparelho: preferências em localStorage "calendarium.lembretes.*" (não vão para a nuvem); sem conta e sem internet.
   · A permissão de notificação só é pedida quando a pessoa toca em "Ativar lembretes".
   · Verifica ao abrir o app e quando a aba volta a ficar visível. Se houver permissão, usa notificação do sistema
     (registration.showNotification); senão, mostra um aviso dentro do app (#lembreteAviso).
   · Em navegadores que têm Periodic Background Sync (Chrome/Edge com o app instalado) a página guarda a agenda pronta no Cache Storage
     ("lembretes-agenda") e o sw.js avisa mesmo com o app fechado. Onde não houver, nada disso aparece e o app segue igual.
   · Não usa Notification Triggers nem o aviso de atualização, a intro ou o Diário como lugar de aviso.
   API: window.Lembretes { agenda(hoje?), verificar(), ativar(), desativar(), prefs() }.  Script clássico. */
(function () {
  'use strict';
  var P = 'calendarium.lembretes.';
  var CACHE = 'lembretes-agenda';
  var TAG_SYNC = 'calendarium-lembretes';
  var DIAS_AGENDA = 400;
  var PADRAO = { ativo: '0', noumenia: '1', festas: '1', pessoais: '1', antecedencia: '0' };
  var el = function (id) { return document.getElementById(id); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  function ler(k) { try { var v = localStorage.getItem(P + k); return v == null ? PADRAO[k] : v; } catch (e) { return PADRAO[k]; } }
  function gravar(k, v) { try { localStorage.setItem(P + k, String(v)); } catch (e) { /* sem armazenamento: vale só nesta sessão */ } }
  function prefs() { return { ativo: ler('ativo') === '1', noumenia: ler('noumenia') === '1', festas: ler('festas') === '1', pessoais: ler('pessoais') === '1', antecedencia: ler('antecedencia') === '1' ? 1 : 0 }; }
  function avisados() { try { return JSON.parse(localStorage.getItem(P + 'avisados') || '{}') || {}; } catch (e) { return {}; } }
  function gravarAvisados(o) { try { localStorage.setItem(P + 'avisados', JSON.stringify(o)); } catch (e) { /* ignora */ } }

  function civil(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function somaDias(c, n) { var d = new Date(Date.UTC(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8, 10) + n)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function br(c) { return c.slice(8, 10) + '/' + c.slice(5, 7) + '/' + c.slice(0, 4); }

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
    if (p.pessoais && window.Festas && Festas.list) {
      Festas.list().forEach(function (f) { if (f && f.data) add('pessoal', f.data, f.nome, 'Sua festa pessoal (' + br(f.data) + ').'); });
    }
    return out.sort(function (a, b) { return a.avisar < b.avisar ? -1 : a.avisar > b.avisar ? 1 : 0; });
  }

  /* ---- Cache Storage (agenda para o service worker) ---- */
  function cacheOk() { return typeof caches !== 'undefined' && caches.open; }
  function guardarAgenda() {
    if (!cacheOk()) return Promise.resolve();
    var p = prefs();
    if (!p.ativo) return caches.delete(CACHE).catch(function () {});
    var corpo = JSON.stringify({ gerado: civil(new Date()), eventos: agenda() });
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
    return navigator.serviceWorker.ready.then(function (reg) {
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
    el('lembNoumenia').checked = p.noumenia; el('lembFestas').checked = p.festas; el('lembPessoais').checked = p.pessoais;
    el('lembDia0').checked = p.antecedencia === 0; el('lembDia1').checked = p.antecedencia === 1;
    return estadoTexto().then(dizer);
  }
  function ativar() {
    gravar('ativo', '1');
    var pedir = (typeof Notification !== 'undefined' && Notification.permission === 'default' && Notification.requestPermission) ? Promise.resolve(Notification.requestPermission()).catch(function () {}) : Promise.resolve();
    return pedir.then(function () { return guardarAgenda(); }).then(atualizarPainel).then(verificar);
  }
  function desativar() {
    gravar('ativo', '0');
    return removerSync().then(guardarAgenda).then(atualizarPainel);
  }
  function montar() {
    var host = el('lembretesBox');
    if (!host || el('lembAtivar')) return;
    host.innerHTML =
      '<section class="myst-lembretes" aria-labelledby="lembTit">' +
        '<h2 id="lembTit">Lembretes</h2>' +
        '<p class="lemb-txt">Avisos da Noumênia (Lua Nova), das oito festas do ano litúrgico e das suas festas pessoais. Funcionam neste aparelho, sem conta e sem internet.</p>' +
        '<fieldset class="lemb-g"><legend>Avisar sobre</legend>' +
          '<label><input type="checkbox" id="lembNoumenia"> Noumênia (começo de cada mês lunar)</label>' +
          '<label><input type="checkbox" id="lembFestas"> As oito festas do ano</label>' +
          '<label><input type="checkbox" id="lembPessoais"> Minhas festas pessoais</label></fieldset>' +
        '<fieldset class="lemb-g"><legend>Quando</legend>' +
          '<label><input type="radio" name="lembQuando" id="lembDia0" value="0"> No próprio dia</label>' +
          '<label><input type="radio" name="lembQuando" id="lembDia1" value="1"> Um dia antes</label></fieldset>' +
        '<button type="button" class="lemb-btn" id="lembAtivar" aria-pressed="false">Ativar lembretes</button>' +
        '<p class="lemb-estado" id="lembEstado" role="status" aria-live="polite"></p>' +
      '</section>';
    function mudou() {
      gravar('noumenia', el('lembNoumenia').checked ? '1' : '0'); gravar('festas', el('lembFestas').checked ? '1' : '0'); gravar('pessoais', el('lembPessoais').checked ? '1' : '0');
      gravar('antecedencia', el('lembDia1').checked ? '1' : '0');
      guardarAgenda();
    }
    ['lembNoumenia', 'lembFestas', 'lembPessoais', 'lembDia0', 'lembDia1'].forEach(function (id) { el(id).addEventListener('change', mudou); });
    el('lembAtivar').addEventListener('click', function () { if (prefs().ativo) desativar(); else ativar(); });
    atualizarPainel();
  }

  function iniciar() {
    montar();
    var quando = function () { setTimeout(function () { try { verificar(); } catch (e) { /* ignora */ } }, 1500); };
    var intro = el('intro');
    if (!intro || intro.style.display === 'none') quando(); else document.addEventListener('calendarium:intro-fim', quando, { once: true });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') quando(); });
    document.addEventListener('calendarium:hemisferio-mudou', function () { if (prefs().ativo) guardarAgenda(); });
    if (window.Festas && Festas.onChange) { try { Festas.onChange(function () { if (prefs().ativo) guardarAgenda(); }); } catch (e) { /* ignora */ } }
  }
  window.Lembretes = { agenda: agenda, verificar: verificar, ativar: ativar, desativar: desativar, prefs: prefs };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
