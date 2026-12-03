/* Tela de primeiro uso (8.1.0) — um passeio curto (6 passos) pelo Calendarium, mostrado uma única vez.
   · Só aparece no menu, depois da intro (ou sem intro) e depois que o aviso de atualização sair da tela.
   · Caixa de diálogo acessível: foco preso dentro dela, Esc/“Pular” fecham, setas do teclado também navegam.
   · A escolha de já ter visto fica só neste aparelho (localStorage "calendarium.tour.visto"); nada vai para a nuvem.
   · Pode ser reaberto pelo link “Como usar” no menu.  API: window.CalendariumTour { abrir(), jaViu(), zerar() }. Script clássico. */
(function () {
  'use strict';
  var CHAVE = 'calendarium.tour.visto';
  var PASSOS = [
    { t: 'Bem-vindo ao Calendarium', alvo: null,
      p: 'Um calendário que acompanha o tempo pelos astros: o dia, a semana, a Lua, os meses, as estações e o zodíaco, tudo em círculos. São seis passos rápidos — você pode pular quando quiser.' },
    { t: 'Cinco portas', alvo: '.choice-btns',
      p: 'Liturgia (☉), Lunar (☽), Urano (♅), Mistérios e Festas e Teúrgica. Toque em um símbolo para entrar; dentro de cada aba, os botões redondos no canto levam às outras.' },
    { t: 'Os seis círculos do tempo', alvo: '#chooseSun',
      p: 'Na Liturgia, o relógio circular mostra o dia, a semana, a lua, os meses, as estações e o zodíaco juntos. O dia litúrgico começa ao amanhecer; use “Controle do tempo” para viajar a outra data.' },
    { t: 'Festas e festas pessoais', alvo: '#chooseLyra',
      p: 'Em Mistérios e Festas estão as oito festas do ano. Na Liturgia, o botão “Personalizar” cria festas suas (aniversários, datas que importam), que aparecem no círculo lunar e na lista “Festas Locais”.' },
    { t: 'Diário e Teúrgica', alvo: '#chooseTeurgica',
      p: 'Na Teúrgica fica o Diário: um registro por dia com texto, clima e a Photagogia, além dos relatórios semanal e mensal. Seus dados ficam neste aparelho; entrar com uma conta é opcional.' },
    { t: 'Voltar ao menu', alvo: null,
      p: 'Dentro de qualquer aba, o botão de menu (canto da tela) traz você de volta a esta tela. Para rever este passeio, use o link “Como usar” aqui no menu.' }
  ];
  var el = null, i = 0, alvoAtual = null, voltarFoco = null;

  function ler() { try { return localStorage.getItem(CHAVE) === '1'; } catch (e) { return false; } }
  function gravar() { try { localStorage.setItem(CHAVE, '1'); } catch (e) { /* ignora */ } }
  function limparAlvo() { if (alvoAtual) { alvoAtual.classList.remove('tour-alvo'); alvoAtual = null; } }

  function focaveis() { return Array.prototype.slice.call(el.querySelectorAll('button:not([disabled])')); }

  function desenhar() {
    var s = PASSOS[i], ult = i === PASSOS.length - 1;
    el.querySelector('.tour-n').textContent = 'Passo ' + (i + 1) + ' de ' + PASSOS.length;
    el.querySelector('.tour-tit').textContent = s.t;
    el.querySelector('.tour-txt').textContent = s.p;
    el.querySelector('.tour-ant').hidden = i === 0;
    el.querySelector('.tour-prox').textContent = ult ? 'Concluir' : 'Próximo';
    el.querySelector('.tour-pular').hidden = ult;
    var pts = el.querySelectorAll('.tour-pt');
    for (var k = 0; k < pts.length; k++) pts[k].classList.toggle('on', k === i);
    limparAlvo();
    var a = s.alvo ? document.querySelector(s.alvo) : null;
    if (a && a.offsetParent !== null) { a.classList.add('tour-alvo'); alvoAtual = a; }
    var foco = el.querySelector('.tour-prox'); if (foco) foco.focus();
  }

  function fechar(marcar) {
    if (!el) return;
    if (marcar !== false) gravar();
    limparAlvo();
    document.removeEventListener('keydown', teclas, true);
    el.parentNode.removeChild(el); el = null;
    var ch = document.getElementById('choice'); if (ch) ch.removeAttribute('aria-hidden');
    if (voltarFoco && voltarFoco.focus) { try { voltarFoco.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
  }

  function teclas(e) {
    if (!el) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); fechar(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); if (i < PASSOS.length - 1) { i++; desenhar(); } return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (i > 0) { i--; desenhar(); } return; }
    if (e.key === 'Tab') {
      var f = focaveis(); if (!f.length) return;
      var p = f[0], u = f[f.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); p.focus(); }
      else if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus(); }
      else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); }
    }
  }

  function abrir() {
    if (el) return;
    voltarFoco = document.activeElement;
    i = 0;
    el = document.createElement('div');
    el.className = 'tour'; el.id = 'tour';
    var pts = ''; for (var k = 0; k < PASSOS.length; k++) pts += '<span class="tour-pt" aria-hidden="true"></span>';
    el.innerHTML =
      '<div class="tour-caixa" role="dialog" aria-modal="true" aria-labelledby="tourTit" aria-describedby="tourTxt">' +
        '<p class="tour-n" aria-live="polite"></p>' +
        '<h2 class="tour-tit" id="tourTit"></h2>' +
        '<p class="tour-txt" id="tourTxt"></p>' +
        '<div class="tour-pts">' + pts + '</div>' +
        '<div class="tour-acoes">' +
          '<button type="button" class="tour-btn tour-ant">Anterior</button>' +
          '<button type="button" class="tour-btn tour-btn-ok tour-prox">Próximo</button>' +
          '<button type="button" class="tour-btn tour-pular">Pular</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    var ch = document.getElementById('choice'); if (ch) ch.setAttribute('aria-hidden', 'true');
    el.querySelector('.tour-ant').addEventListener('click', function () { if (i > 0) { i--; desenhar(); } });
    el.querySelector('.tour-prox').addEventListener('click', function () { if (i < PASSOS.length - 1) { i++; desenhar(); } else fechar(); });
    el.querySelector('.tour-pular').addEventListener('click', function () { fechar(); });
    document.addEventListener('keydown', teclas, true);
    desenhar();
  }

  /* ---- quando mostrar sozinho ---- */
  function introAcabou() { var n = document.getElementById('intro'); return !n || n.style.display === 'none'; }
  function avisoAberto() { var b = document.getElementById('atualizacao'); return !!(b && !b.hidden); }
  function menuVisivel() { var c = document.getElementById('choice'); return !!(c && c.style.display !== 'none' && !c.classList.contains('hide')); }
  var tentando = false;
  function tentar() {
    if (el || ler()) return;
    if (!introAcabou() || !menuVisivel()) return;
    if (avisoAberto()) { esperarAviso(); return; }
    abrir();
  }
  function esperarAviso() {
    if (tentando) return; tentando = true;
    var b = document.getElementById('atualizacao');
    var obs = new MutationObserver(function () { if (!avisoAberto()) { obs.disconnect(); tentando = false; setTimeout(tentar, 400); } });
    obs.observe(b, { attributes: true, attributeFilter: ['hidden'] });
  }

  function ajuda() {
    var c = document.querySelector('#choice .choice-btns');
    if (!c || document.getElementById('tourAjuda')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'tourAjuda'; b.className = 'choice-ajuda'; b.textContent = 'Como usar';
    b.addEventListener('click', abrir);
    c.parentNode.appendChild(b);
  }

  function iniciar() {
    ajuda();
    document.addEventListener('calendarium:intro-fim', function () { setTimeout(tentar, 600); });
    if (introAcabou()) setTimeout(tentar, 900);
  }
  window.CalendariumTour = { abrir: abrir, jaViu: ler, zerar: function () { try { localStorage.removeItem(CHAVE); } catch (e) { /* ignora */ } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
