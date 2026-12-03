/* ======================================================================
   TESTE-COELUM — FUSO HORÁRIO SIMULADO (window.CoelumTz)
   Os módulos do Calendarium leem a hora LOCAL do aparelho (getHours, getTimezoneOffset…).
   Para simular outro lugar do mundo, este arquivo faz esses métodos de Date responderem no fuso
   escolhido (IANA, ex.: "Asia/Tokyo"). Com o fuso = null, tudo volta ao do aparelho.
   Só afeta a hora LOCAL: getUTC*, getTime e Date.now seguem iguais.
   Carregar ANTES de qualquer outro script. Só fica ativo enquanto o Mapa Astral está aberto (Ouranos.tzSync);
   com o fuso = null, make/parseLocal e os getters são idênticos ao Date do aparelho.
   ====================================================================== */
(function () {
  'use strict';
  var P = Date.prototype, O = {};
  ['getFullYear', 'getMonth', 'getDate', 'getDay', 'getHours', 'getMinutes', 'getSeconds', 'getMilliseconds',
    'getTimezoneOffset', 'toLocaleTimeString', 'toLocaleDateString', 'toLocaleString'].forEach(function (k) { O[k] = P[k]; });

  var iana = null, dtf = null, cache = Object.create(null), cacheN = 0;
  var DEVICE = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();

  function makeFmt(z) {
    return new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  }
  /* deslocamento do fuso em minutos a LESTE de UTC (São Paulo = −180). Cache por blocos de 15 min (as mudanças de horário caem em múltiplos de 15 min). */
  function offsetMin(ms) {
    if (!iana) return -O.getTimezoneOffset.call(new Date(ms));
    var k = Math.floor(ms / 900000), v = cache[k];
    if (v !== undefined) return v;
    var p = dtf.formatToParts(new Date(k * 900000)), n = {};
    for (var i = 0; i < p.length; i++) if (p[i].type !== 'literal') n[p[i].type] = +p[i].value;
    v = Math.round((Date.UTC(n.year, n.month - 1, n.day, n.hour % 24, n.minute, n.second) - k * 900000) / 60000);
    if (cacheN > 5000) { cache = Object.create(null); cacheN = 0; }
    cache[k] = v; cacheN++;
    return v;
  }
  function shifted(d) { var t = d.getTime(); return isNaN(t) ? null : new Date(t + offsetMin(t) * 60000); }

  P.getFullYear = function () { if (!iana) return O.getFullYear.call(this); var s = shifted(this); return s ? s.getUTCFullYear() : NaN; };
  P.getMonth = function () { if (!iana) return O.getMonth.call(this); var s = shifted(this); return s ? s.getUTCMonth() : NaN; };
  P.getDate = function () { if (!iana) return O.getDate.call(this); var s = shifted(this); return s ? s.getUTCDate() : NaN; };
  P.getDay = function () { if (!iana) return O.getDay.call(this); var s = shifted(this); return s ? s.getUTCDay() : NaN; };
  P.getHours = function () { if (!iana) return O.getHours.call(this); var s = shifted(this); return s ? s.getUTCHours() : NaN; };
  P.getMinutes = function () { if (!iana) return O.getMinutes.call(this); var s = shifted(this); return s ? s.getUTCMinutes() : NaN; };
  P.getSeconds = function () { if (!iana) return O.getSeconds.call(this); var s = shifted(this); return s ? s.getUTCSeconds() : NaN; };
  P.getMilliseconds = function () { if (!iana) return O.getMilliseconds.call(this); var t = this.getTime(); return isNaN(t) ? NaN : ((t % 1000) + 1000) % 1000; };
  P.getTimezoneOffset = function () { if (!iana) return O.getTimezoneOffset.call(this); var t = this.getTime(); return isNaN(t) ? NaN : -offsetMin(t); };
  ['toLocaleTimeString', 'toLocaleDateString', 'toLocaleString'].forEach(function (k) {
    P[k] = function (loc, opt) {
      if (!iana) return O[k].call(this, loc, opt);
      var o = {}; if (opt) for (var x in opt) o[x] = opt[x];
      if (!o.timeZone) o.timeZone = iana;
      return O[k].call(this, loc, o);
    };
  });

  /* data/hora de parede NO FUSO ESCOLHIDO → instante (ms). Mês 0–11, como em new Date(a, m, d, h…). */
  function make(y, m, d, h, mi, s) {
    if (!iana) return new Date(y, m || 0, d == null ? 1 : d, h || 0, mi || 0, s || 0).getTime();   /* sem simulação: exatamente o Date do aparelho */
    var wall = Date.UTC(y, m || 0, d == null ? 1 : d, h || 0, mi || 0, s || 0);
    var t = wall - offsetMin(wall) * 60000;
    t = wall - offsetMin(t) * 60000;      /* 2ª passada: corrige quando o deslocamento muda perto da hora pedida */
    return t;
  }
  /* "AAAA-MM-DDTHH:mm[:ss]" (valor de <input type="datetime-local">) → instante (ms) ou NaN */
  function parseLocal(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(str || ''));
    return m ? make(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : NaN;
  }
  function set(z) {
    if (!z) { iana = null; dtf = null; cache = Object.create(null); cacheN = 0; return true; }
    try { var f = makeFmt(z); f.format(0); dtf = f; iana = z; cache = Object.create(null); cacheN = 0; return true; } catch (e) { return false; }
  }
  /* fuso nominal pela longitude (UTC±N, N = lon/15 arredondado): Etc/GMT tem o sinal invertido */
  function pelaLongitude(lon) {
    var n = Math.max(-12, Math.min(12, Math.round(lon / 15)));
    return n === 0 ? 'Etc/GMT' : 'Etc/GMT' + (n > 0 ? '-' : '+') + Math.abs(n);
  }
  function rotulo(ms) {
    var o = offsetMin(ms == null ? Date.now() : ms), a = Math.abs(o), s = o < 0 ? '−' : '+';
    return 'UTC' + s + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
  }
  window.CoelumTz = { set: set, get: function () { return iana; }, device: DEVICE, make: make, parseLocal: parseLocal, offsetMin: offsetMin, pelaLongitude: pelaLongitude, rotulo: rotulo };
})();
