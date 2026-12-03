/* IDENTIDADE POR LOGIN (8.1.0) — a interface "Bordado" aparece só quando o dono entra com o e-mail dele.
   Sem login, ou com qualquer outra conta: visão Comercial (visual original). É só aparência: não dá nem tira acesso a nada. */
(function () {
  'use strict';
  var DONO = 'pedroyaugusto21@gmail.com', CHAVE = 'calendarium.identidade';
  var html = document.documentElement;

  function lembrado() { try { return window.localStorage.getItem(CHAVE) === 'bordado'; } catch (e) { return false; } }
  function lembrar(v) { try { if (v) window.localStorage.setItem(CHAVE, 'bordado'); else window.localStorage.removeItem(CHAVE); } catch (e) { /* ignora */ } }
  function aplicar(bordado) {
    if (bordado) html.setAttribute('data-identidade', 'bordado'); else html.removeAttribute('data-identidade');
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', bordado ? '#082826' : '#0a0e14');
  }
  function ehDono(s) { return !!(s && s.fase === 'logado' && s.usuario && typeof s.usuario.email === 'string' && s.usuario.email.trim().toLowerCase() === DONO); }
  function aoMudar(s) {
    if (!s || s.fase === 'carregando' || s.fase === 'sem-config' || s.fase === 'indisponivel') return;   /* estado desconhecido: mantém o que já está na tela */
    var d = ehDono(s); aplicar(d); lembrar(d);
  }

  aplicar(lembrado());                                   /* antes da primeira pintura: sem "piscada" do visual errado */

  function moldura() {
    if (document.getElementById('bordado')) return;
    var d = document.createElement('div'); d.id = 'bordado'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<span class="fio"></span><span class="cn nw"></span><span class="cn ne"></span><span class="cn sw"></span><span class="cn se"></span><span class="mono"></span>';
    document.body.appendChild(d);
  }
  function ligar() {
    moldura();
    var n = window.CalendariumNuvem;
    if (n && typeof n.onEstado === 'function') { n.onEstado(aoMudar); aoMudar(n.estado()); }
  }
  if (document.readyState === 'complete') ligar(); else window.addEventListener('load', ligar, { once: true });
  window.Identidade = { dono: DONO, atual: function () { return html.getAttribute('data-identidade') || 'comercial'; } };
})();
