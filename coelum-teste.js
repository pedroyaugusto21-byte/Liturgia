/* Coelum teste: abre o simulador (coelum-teste/index.html) numa tela por cima do app, a partir da aba Urano.
   O simulador roda num iframe, carregado só na primeira abertura: ele troca o fuso do próprio documento
   para simular outros lugares, e isso não pode vazar para a Liturgia, a Teúrgica e os registros do app. */
(function () {
  'use strict';
  var PAGINA = 'coelum-teste/index.html';
  var btn = document.getElementById('ou-coelum-btn'), tela = document.getElementById('coelumTesteView'),
    voltar = document.getElementById('ct-voltar'), frame = document.getElementById('ct-frame');
  if (!btn || !tela || !voltar || !frame) return;

  function abrir() {
    if (!frame.getAttribute('src')) frame.setAttribute('src', PAGINA);   /* primeira vez */
    tela.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    try { voltar.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
  }
  function fechar() {
    if (tela.hidden) return;
    tela.hidden = true;
    document.documentElement.style.overflow = '';
    try { btn.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
  }
  btn.addEventListener('click', abrir);
  voltar.addEventListener('click', fechar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tela.hidden) { e.preventDefault(); fechar(); } });
  window.addEventListener('message', function (e) {      /* Esc dentro do simulador */
    if (e.origin === location.origin && e.data && e.data.tipo === 'coelum-teste-fechar') fechar();
  });
})();
