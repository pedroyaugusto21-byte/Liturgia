/* Disco do dia claro/escuro (7.3.0), disco sem palavras (7.3.1), Mistérios iguais à Liturgia (8.0.1),
   pôr do Sol (sunsetNear) e fuso simulado (CoelumTz). Node puro:  node tests/teste-disco.js */
const path = require('path');
const { carregar } = require('./_ambiente');
process.env.TZ = 'America/Sao_Paulo';
const R = [];
const ok = (n, c, d) => R.push((c ? 'OK      ' : 'FALHOU  ') + n + (!c && d !== undefined ? '  [' + JSON.stringify(d) + ']' : ''));
const SCRIPTS = ['ouranos-data.js', 'ouranos-calc.js', 'liturgy.js'];
const PALAVRAS = /Amanhecer|Entardecer|Noite/;
/* o texto do disco = tudo que está dentro de <text>…</text> do SVG (o painel de informações fica em outro elemento) */
const textos = (svg) => (svg.match(/<text[^>]*>[^<]*<\/text>/g) || []).join('|');
const SP = { lat: -23.55, lon: -46.63 };
const hm = (ms) => { const d = new Date(ms); return d.getHours() + d.getMinutes() / 60; };

/* ---------- sunsetNear / sunriseNear ---------- */
{
  const amb = carregar(['ouranos-data.js', 'ouranos-calc.js']); const C = amb.ctx.OuranosCalc;
  const ref = new Date('2026-12-21T12:00:00-03:00').getTime();
  const por = C.sunsetNear(ref, SP.lat, SP.lon), nas = C.sunriseNear(ref, SP.lat, SP.lon);
  ok('sunsetNear de São Paulo em ~21/dez ≈ 18:50 (±10 min)', por && por.ms != null && Math.abs(hm(por.ms) - (18 + 50 / 60)) <= 10 / 60, por && hm(por.ms));
  ok('sunriseNear de São Paulo em ~21/dez ≈ 05:15 (±10 min)', nas && nas.ms != null && Math.abs(hm(nas.ms) - (5 + 15 / 60)) <= 10 / 60, nas && hm(nas.ms));
  ok('sunEventNear exportado; sunriseNear = sunEventNear(-1)', typeof C.sunEventNear === 'function' && C.sunriseNear(ref, SP.lat, SP.lon).ms === C.sunEventNear(ref, SP.lat, SP.lon, -1).ms && C.sunsetNear(ref, SP.lat, SP.lon).ms === C.sunEventNear(ref, SP.lat, SP.lon, 1).ms);
  ok('o pôr do Sol vem depois do nascer (mesmo dia)', por.ms > nas.ms && por.ms - nas.ms > 12 * 3600e3 && por.ms - nas.ms < 15 * 3600e3);
  ok('polar: noite polar e sol da meia-noite', C.sunsetNear(new Date('2026-12-21T12:00:00Z').getTime(), 78, 15).polar === 'noite' && C.sunsetNear(new Date('2026-06-21T12:00:00Z').getTime(), 78, 15).polar === 'dia');
}

/* ---------- Liturgia e Mistérios: disco de luz, sem palavras ---------- */
function relogios(amb) { amb.run('window.mystRender()'); return { lit: amb.el('clockdiv').innerHTML, mis: amb.el('mystClockdiv').innerHTML }; }
{
  const amb = carregar(SCRIPTS); const K = amb.ctx.LiturgyKit;
  amb.irPara('2026-12-21T10:00');
  let r = relogios(amb); const padrao = r;
  ok('sem localização: Liturgia e Mistérios usam o gradiente radial url(#luz', /url\(#luz\)/.test(r.lit) && /url\(#luz-myst\)/.test(r.mis));
  ok('sem localização: nenhum texto "Amanhecer/Entardecer/Noite" dentro do disco (Liturgia e Mistérios)', !PALAVRAS.test(textos(r.lit)) && !PALAVRAS.test(textos(r.mis)), [textos(r.lit).slice(0, 200)]);
  ok('Liturgia e Mistérios têm o MESMO disco (trecho do núcleo igual, ids de gradiente distintos: luz e luz-myst)', (() => { const n = (h) => (h.match(/<defs><radialGradient id="luz(?:-myst)?"[\s\S]*?stroke="rgba\(201,164,92,0\.85\)" stroke-width="1\.5"\/>/) || [''])[0]; return n(r.lit).length > 200 && n(r.lit) === n(r.mis).replace(/luz-myst/g, 'luz'); })());
  ok('não sobra o gradiente legado de amanhecer/entardecer na Liturgia nem nos Mistérios', !/id="dawn"/.test(r.lit) && !/id="dusk"/.test(r.lit) && !/id="dawn"/.test(r.mis));
  ok('cunha de luz padrão: nascer 06h → pôr 18h (arco de 180°, base escura #0b1220)', /fill="#0b1220"/.test(r.lit) && new RegExp('<path d="M[^"]*" fill="url\\(#luz\\)"').test(r.lit));
  ok('duas marcas douradas (nascer e pôr) na Liturgia', (r.lit.match(/stroke="#f3d08a" stroke-width="3" stroke-linecap="round"/g) || []).length === 2);
  /* mostradores pequenos (dialSVG): modo legado, também sem palavras */
  const d = K.dialSVG(14.5, { id: 'x' });
  ok('dialSVG (legado): sem palavras e ainda com o gradiente dawn-x', !PALAVRAS.test(textos(d)) && /id="dawn-x"/.test(d) && /aria-label="Mostrador de 24 horas, 14:30"/.test(d));

  /* com localização (São Paulo): pôr do Sol real */
  K.setLocal(SP.lat, SP.lon); amb.irPara('2026-12-21T10:00');
  const a = K.amanhecer(new Date('2026-12-21T10:00:00-03:00'));
  r = relogios(amb);
  ok('com GPS (São Paulo): amanhecer ≈ 05:15 e disco de luz (a cunha acompanha o Sol)', a && Math.abs(a.horas - (5 + 15 / 60)) <= 10 / 60 && /url\(#luz\)/.test(r.lit) && r.lit !== padrao.lit, a);
  const antes = r.lit; K.setLocal(SP.lat, SP.lon + 20); amb.irPara('2026-12-21T10:01'); amb.irPara('2026-12-21T10:00');
  ok('mudar o local muda a cunha (o memo é recalculado)', relogios(amb).lit !== antes);
  K.limparMemo(); ok('LiturgyKit.limparMemo existe e não quebra', typeof K.limparMemo === 'function');

  /* polar */
  K.setLocal(78, 15); amb.irPara('2026-06-21T10:00'); r = relogios(amb);
  ok('latitude polar, dia polar (Sol da meia-noite): disco todo claro (círculo com url(#luz)), uma só marca', /<circle cx="500" cy="500" r="110" fill="url\(#luz\)"\/>/.test(r.lit) && /<circle cx="500" cy="500" r="110" fill="url\(#luz-myst\)"\/>/.test(r.mis) && (r.lit.match(/stroke="#f3d08a" stroke-width="3" stroke-linecap="round"/g) || []).length === 1);
  amb.irPara('2026-12-21T10:00'); r = relogios(amb);
  ok('latitude polar, noite polar: disco todo escuro (nenhum preenchimento url(#luz))', !/fill="url\(#luz\)"/.test(r.lit) && /fill="#0b1220"/.test(r.lit));
  ok('polar: também sem palavras', !PALAVRAS.test(textos(r.lit)) && !PALAVRAS.test(textos(r.mis)));
}

/* ---------- CoelumTz: igual ao Date do aparelho quando inativo ---------- */
{
  const amb = carregar(['coelum-tz.js']); const T = amb.ctx.CoelumTz;
  const ms = new Date('2026-12-21T15:30:00Z').getTime(), d0 = new Date(ms);
  const nativo = [d0.getHours(), d0.getMinutes(), d0.getDate(), d0.getTimezoneOffset()];
  ok('inativo: getters = Date do aparelho', T.get() === null && nativo[0] === 12 && nativo[3] === 180, nativo);
  ok('inativo: make e parseLocal = new Date(...) do aparelho', T.make(2026, 11, 21, 12, 0, 0) === new Date(2026, 11, 21, 12, 0, 0).getTime() && T.parseLocal('2026-12-21T12:00') === new Date('2026-12-21T12:00').getTime() && T.make(2026, 8, 6, 0, 30, 0) === new Date(2026, 8, 6, 0, 30, 0).getTime());
  T.set('Asia/Tokyo');
  ok('ativo (Tóquio): getHours muda, getTime não', new Date(ms).getHours() === 0 && new Date(ms).getTime() === ms && new Date(ms).getTimezoneOffset() === -540, [new Date(ms).getHours()]);
  T.set(null);
  const d1 = new Date(ms);
  ok('voltou a null: tudo como antes', d1.getHours() === nativo[0] && d1.getMinutes() === nativo[1] && d1.getDate() === nativo[2] && d1.getTimezoneOffset() === nativo[3]);
}

console.log(R.join('\n'));
const f = R.filter((l) => l.startsWith('FALHOU')).length;
console.log('\n' + (f ? f + ' FALHA(S) de ' + R.length : 'TUDO OK — ' + R.length + ' verificações'));
process.exit(f ? 1 : 0);
