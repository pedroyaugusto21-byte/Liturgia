/* ======================================================================
   TESTE-COELUM — NÚCLEO DO MAPA ASTRAL (window.Ouranos, versão enxuta)
   Derivado de ouranos.js do Calendarium: mantém SÓ o que o Mapa Astral usa (localização, cartões do
   momento, redesenho do SVG, legenda, texto de apoio ao passar o mouse). Sem a esfera armilar em canvas.
   Contrato igual ao original, para que astral*.js e liturgy.js funcionem sem alteração:
     Ouranos.astral(d, l) · astralSVG · setLocation(lat, lon) · location() · requestLocation(force)
     Ouranos.activate() / deactivate() · astralRefresh()
   e os eventos calendarium:localizacao / calendarium:localizacao-erro.
   Extras do TESTE-COELUM: clearLocation() (volta a "sem localização") e a legenda do anel de constelações.
   ====================================================================== */
const Ouranos = (function () {
const { D2R, ZODIAC, PLANETS_DEF, SYMF, esc, zText, dd, sgn, fmtH, phaseName, computeAstral, buildAstralSVG } = window.OuranosCalc;

const infoBar = document.getElementById('ou-info-bar');
const legendEl = document.getElementById('ou-legend');
const view = document.getElementById('ouranosView');
let active = false;

/* localização em uso: src 'gps' = latitude conhecida; 'fuso' = só a longitude aproximada pelo fuso (sem latitude) */
const fusoLon = () => -new Date().getTimezoneOffset() / 4;
const loc = { lat: null, lon: fusoLon(), src: 'fuso', acc: null, pending: false, asked: false, rotulo: '' };
let astralHover = false, astralInfoText = '';

function buildAstralCards(A) {
  const card = (label, val, sub, col) => `<div class="ou-ai"${col ? ` style="border-left:3px solid ${esc(col)}"` : ''}><b${col ? ` style="color:${esc(col)}"` : ''}>${esc(label)}</b><span>${esc(val)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const hemi = (v, p, n) => `${dd(Math.abs(v), 2)}° ${v >= 0 ? p : n}`;
  let locVal, locSub;
  if (loc.src === 'gps') { locVal = `${hemi(loc.lat, 'N', 'S')}, ${hemi(loc.lon, 'L', 'O')}`; locSub = loc.rotulo ? `${loc.rotulo}${loc.acc ? ` · ±${Math.round(loc.acc)} m` : ''}` : `GPS do navegador${loc.acc ? ` · ±${Math.round(loc.acc)} m` : ''}`; }
  else { locVal = `${hemi(loc.lon, 'L', 'O')} (fuso)`; locSub = loc.pending ? 'Obtendo localização…' : 'Aproximado pelo fuso horário · latitude indisponível'; }
  let sunVal, sunSub;
  if (A.polar === 'dia') { sunVal = 'Sol da meia-noite'; sunSub = 'O Sol não se põe hoje neste local'; }
  else if (A.polar === 'noite') { sunVal = 'Noite polar'; sunSub = 'O Sol não nasce hoje neste local'; }
  else { sunVal = `${fmtH(A.rise + A.off)} · ${fmtH(A.set + A.off)}`; sunSub = `Hora solar ${fmtH(A.rise)} · ${fmtH(A.set)}${A.known ? '' : ' (aprox., sem latitude)'}`; }
  const lit = Math.round((1 - Math.cos(A.elong * D2R)) / 2 * 100);
  let h = card('Hora civil', fmtH(A.civilH, true), A.date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })) +
    card('Hora solar verdadeira', fmtH(A.solarH, true), `Equação do tempo ${sgn(A.eot)} min`) +
    card('Localização', locVal, locSub) +
    card('Nascer · Pôr do Sol', sunVal, sunSub) +
    card('Altura do Sol', A.known ? `${sgn(A.alt)}°` : '—', A.known ? (A.alt >= 0 ? 'acima do horizonte' : 'abaixo do horizonte') : 'requer a latitude') +
    card('☽ Lua', phaseName(A.elong), `${lit}% iluminada`);
  A.bodies.forEach((b) => { h += card(`${b.sym}${SYMF} ${b.name}`, `${zText(b.lon)}${b.retro ? ' ℞' : ''}`, b.retro ? 'movimento retrógrado' : '', b.col); });
  return h;
}

/* O SVG e a grade só são reconstruídos quando o instante (em segundos), a localização ou o anel mudam. */
let astralKey = '';
function renderAstral(force) {
  const host = document.getElementById('ou-astral-svg'); if (!host) return;
  const A = computeAstral(window.AstralClock ? AstralClock.date() : new Date(), loc);
  const rc = window.CoelumRing ? window.CoelumRing.config() : null;
  const key = Math.floor(A.date.getTime() / 1000) + '|' + loc.src + '|' + loc.lat + '|' + loc.lon + '|' + loc.acc + '|' + loc.pending + '|' + (rc ? rc.on + rc.mode : '') + '|' + (window.CoelumTz ? CoelumTz.get() : '');
  if (force || key !== astralKey) {
    astralKey = key;
    host.innerHTML = buildAstralSVG(A);
    document.getElementById('ou-astral-grid').innerHTML = buildAstralCards(A);
    if (window.MansoesLunares) { try { MansoesLunares.setAstral(A.date, A.bodies[0].lon); } catch (e) { /* ignora */ } }
    astralInfoText = `✦ Mapa astral · ${fmtH(A.civilH)} (hora solar ${fmtH(A.solarH)}) · ☉ ${zText(A.sunLon)}`;
  }
  if (!astralHover && infoBar.textContent !== astralInfoText) infoBar.textContent = astralInfoText;
  if (window.AstralPanel) { try { AstralPanel.frame(A, !!force); } catch (e) { /* ignora */ } }
}

/* eventos para outras abas (a Liturgia usa a mesma localização para o amanhecer) */
function emite(nome, detail) { try { document.dispatchEvent(new CustomEvent(nome, { detail })); } catch (e) { /* ignora */ } }
function emitErro(err) { const code = (err && err.code) || 2; emite('calendarium:localizacao-erro', { code, negado: code === 1, indisponivel: code !== 1 }); }
function requestLocation(force) {
  if (loc.pending || (loc.asked && !force)) return;
  loc.asked = true;
  if (!navigator.geolocation) { emitErro({ code: 2 }); return; }
  loc.pending = true;
  navigator.geolocation.getCurrentPosition((p) => {
    loc.lat = p.coords.latitude; loc.lon = p.coords.longitude; loc.acc = p.coords.accuracy; loc.src = 'gps'; loc.pending = false; loc.rotulo = '';
    emite('calendarium:localizacao', { lat: loc.lat, lon: loc.lon, acc: loc.acc });
    if (active) renderAstral(true);
  }, (err) => {
    loc.pending = false; emitErro(err);
    if (active) renderAstral(true);
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  if (active) renderAstral(true);
}

function buildLegend() {
  legendEl.innerHTML = '';
  const sec = (title, html) => { const d = document.createElement('div'); d.className = 'leg-section'; d.innerHTML = `<div class="leg-title">${title}</div><div class="leg-items">${html}</div>`; legendEl.appendChild(d); };
  const item = (html) => `<span class="leg-item">${html}</span>`;
  sec('Signos — sentido anti-horário', ZODIAC.map((z) => item(`<span class="leg-sym" style="color:${esc(z.col)}">${esc(z.sym)}${SYMF}</span>${esc(z.name)}`)).join(''));
  sec('Órbitas (do centro para fora)', PLANETS_DEF.map((p) => item(`<span class="leg-sym">${esc(p.sym)}${SYMF}</span><span class="leg-dot" style="background:${esc(p.col)}"></span>${esc(p.name)}`)).join(''));
  const n = document.createElement('p'); n.className = 'ou-note';
  n.textContent = 'O mostrador central marca a hora solar verdadeira do local (meio-dia no topo, meia-noite embaixo) e a haste dourada é o Sol. O mapa inteiro gira para manter o Sol na posição dessa hora; os demais astros ficam nas suas longitudes eclípticas reais. Os raios das órbitas são simbólicos.';
  legendEl.appendChild(n);
  if (window.CoelumRing) {
    const n2 = document.createElement('p'); n2.className = 'ou-note';
    n2.textContent = 'Anel das constelações (além do anel dos signos): o símbolo de cada constelação fica na longitude eclíptica do seu centro, já com a precessão da data. O traço liga o símbolo à sua longitude exata; o contorno dourado marca a constelação por onde o Sol passa. No modo Diagramas, o anel vira um disco de céu noturno e cada constelação aparece como a sua figura de estrelas ligadas por linhas (as estrelas miúdas ao fundo são só ambientação).';
    legendEl.appendChild(n2);
  }
}

function init() {
  if (init.done) return; init.done = true;
  view.classList.add('astral-on');
  buildLegend();
  const aw = document.getElementById('ou-astral-wrap');
  const aShow = (e) => { const t = e.target.closest && e.target.closest('[data-info]'); if (t) { astralHover = true; infoBar.textContent = t.getAttribute('data-info'); } };
  aw.addEventListener('mouseover', aShow); aw.addEventListener('touchstart', aShow, { passive: true });
  aw.addEventListener('mouseleave', () => { astralHover = false; infoBar.textContent = astralInfoText; });
  document.getElementById('ou-loc-btn').onclick = () => requestLocation(true);
  (function loop() {
    requestAnimationFrame(loop);
    if (!active) return;
    const t = performance.now();
    if (t - (loop.last || 0) >= (window.AstralClock ? AstralClock.interval() : 1000)) { loop.last = t; renderAstral(); }
  })();
}

return {
  astral: (d, l) => computeAstral(d || new Date(), l || loc),
  astralSVG: (d, l) => buildAstralSVG(computeAstral(d || new Date(), l || loc)),
  setLocation(lat, lon, rotulo) {
    loc.lat = lat; loc.lon = lon; loc.src = 'gps'; loc.asked = true; loc.acc = null; loc.pending = false; loc.rotulo = rotulo || '';
    emite('calendarium:localizacao', { lat, lon, acc: null });
    if (active) renderAstral(true);
  },
  /* TESTE-COELUM: volta ao estado "sem localização" (só o fuso), como num aparelho que negou o GPS */
  clearLocation() {
    loc.lat = null; loc.lon = fusoLon(); loc.src = 'fuso'; loc.acc = null; loc.pending = false; loc.rotulo = '';
    if (active) renderAstral(true);
  },
  location() { return { lat: loc.lat, lon: loc.lon, acc: loc.acc, src: loc.src, pending: loc.pending }; },
  requestLocation,
  activate() { init(); active = true; renderAstral(true); },
  deactivate() { active = false; },
  astralRefresh() { if (active) renderAstral(true); },
  rebuildLegend: buildLegend,
};
})();
