/* Service worker do Calendarium: guarda os arquivos do app para abrir offline e permitir a instalação.
   VERSAO e ARQUIVOS são GERADOS por scripts/gerar-sw.js (npm run gerar-sw). Para publicar uma atualização,
   rode o script depois de editar o site: a versão muda sozinha quando qualquer arquivo do cache muda.
   Fluxo de atualização: ver atualizacao.js (aviso "Há uma atualização disponível. Recarregar"). */
/* @gerado-inicio — não edite à mão; rode: npm run gerar-sw */
const VERSAO = 'calendarium-5f23f8ccb8';
const ARQUIVOS = ['./', 'app.js', 'assets/img/bordado/canto.png', 'assets/img/bordado/lira.png', 'assets/img/bordado/monograma.png', 'assets/img/bordado/roma.png', 'assets/img/bordado/tecido.jpg', 'assets/img/monograma-dourado-1x-50px.png', 'assets/img/monograma-dourado-2x-100px.png', 'assets/img/monograma-dourado-3x-150px.png', 'astral-calc.js', 'astral-vista.js', 'astral-zoom.js', 'astral.css', 'astral.js', 'atualizacao.css', 'atualizacao.js', 'calendarium.css', 'coelum-constelacoes.js', 'coelum-local.js', 'coelum-mapa.js', 'coelum-tz.js', 'coelum.css', 'cofre-ui.js', 'compartilhar-mapa.js', 'conta.js', 'cripto.js', 'diagramas/Andromeda.png', 'diagramas/Antlia.png', 'diagramas/Apus.png', 'diagramas/Aquarius.png', 'diagramas/Aquila.png', 'diagramas/Ara.png', 'diagramas/Aries.png', 'diagramas/Auriga.png', 'diagramas/Bootes.png', 'diagramas/Caelum.png', 'diagramas/Camelopardalis.png', 'diagramas/Cancer.png', 'diagramas/CanesVenatici.png', 'diagramas/CanisMajor.png', 'diagramas/CanisMinor.png', 'diagramas/Capricornus.png', 'diagramas/Carina.png', 'diagramas/Cassiopeia.png', 'diagramas/Centaurus.png', 'diagramas/Cepheus.png', 'diagramas/Cetus.png', 'diagramas/Chamaeleon.png', 'diagramas/Circinus.png', 'diagramas/Columba.png', 'diagramas/ComaBerenices.png', 'diagramas/CoronaAustralis.png', 'diagramas/CoronaBorealis.png', 'diagramas/Corvus.png', 'diagramas/Crater.png', 'diagramas/Crux.png', 'diagramas/Cygnus.png', 'diagramas/Delphinus.png', 'diagramas/Dorado.png', 'diagramas/Draco.png', 'diagramas/Equuleus.png', 'diagramas/Eridanus.png', 'diagramas/Fornax.png', 'diagramas/Gemini.png', 'diagramas/Grus.png', 'diagramas/Hercules.png', 'diagramas/Horologium.png', 'diagramas/Hydra.png', 'diagramas/Hydrus.png', 'diagramas/Indus.png', 'diagramas/Lacerta.png', 'diagramas/Leo.png', 'diagramas/LeoMinor.png', 'diagramas/Lepus.png', 'diagramas/Libra.png', 'diagramas/Lupus.png', 'diagramas/Lynx.png', 'diagramas/Lyra.png', 'diagramas/Mensa.png', 'diagramas/Microscopium.png', 'diagramas/Monoceros.png', 'diagramas/Musca.png', 'diagramas/Norma.png', 'diagramas/Octans.png', 'diagramas/Ophiuchus.png', 'diagramas/Orion.png', 'diagramas/Pavo.png', 'diagramas/Pegasus.png', 'diagramas/Perseus.png', 'diagramas/Phoenix.png', 'diagramas/Pictor.png', 'diagramas/Pisces.png', 'diagramas/PiscisAustrinus.png', 'diagramas/Puppis.png', 'diagramas/Pyxis.png', 'diagramas/Reticulum.png', 'diagramas/Sagitta.png', 'diagramas/Sagittarius.png', 'diagramas/Scorpius.png', 'diagramas/Sculptor.png', 'diagramas/Scutum.png', 'diagramas/Serpens.png', 'diagramas/Sextans.png', 'diagramas/Taurus.png', 'diagramas/Telescopium.png', 'diagramas/Triangulum.png', 'diagramas/TriangulumAustrale.png', 'diagramas/Tucana.png', 'diagramas/UrsaMajor.png', 'diagramas/UrsaMinor.png', 'diagramas/Vela.png', 'diagramas/Virgo.png', 'diagramas/Volans.png', 'diagramas/Vulpecula.png', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'favicon.ico', 'festas.js', 'firebase-config.js', 'fonts.css', 'fonts/cinzel-latin-400-normal.woff2', 'fonts/cinzel-latin-600-normal.woff2', 'fonts/cormorant-garamond-latin-400-normal.woff2', 'fonts/cormorant-garamond-latin-500-normal.woff2', 'fonts/cormorant-garamond-latin-600-normal.woff2', 'fonts/inter-latin-300-normal.woff2', 'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-500-normal.woff2', 'fonts/inter-latin-600-normal.woff2', 'fonts/jost-latin-300-normal.woff2', 'fonts/jost-latin-400-normal.woff2', 'fonts/jost-latin-500-normal.woff2', 'fonts/noto-sans-symbols-2-latin-400-normal.woff2', 'fonts/noto-sans-symbols-2-math-400-normal.woff2', 'fonts/noto-sans-symbols-2-symbols-400-normal.woff2', 'fonts/noto-sans-symbols-latin-400-normal.woff2', 'fonts/noto-sans-symbols-symbols-400-normal.woff2', 'fonts/raleway-latin-300-normal.woff2', 'fonts/raleway-latin-400-normal.woff2', 'fonts/raleway-latin-500-normal.woff2', 'fonts/space-grotesk-latin-400-normal.woff2', 'fonts/space-grotesk-latin-500-normal.woff2', 'fonts/space-grotesk-latin-600-normal.woff2', 'fonts/space-grotesk-latin-700-normal.woff2', 'hinos-orficos.js', 'icone-lira-180.png', 'icone-lira-192.png', 'icone-lira-512.png', 'icone-lira-maskable-512.png', 'identidade-bordado-cores.css', 'identidade-bordado.css', 'identidade.js', 'importar.js', 'imprimir.css', 'imprimir.html', 'imprimir.js', 'index.html', 'lembretes.css', 'lembretes.js', 'liturgy.js', 'lunar.js', 'manifest.webmanifest', 'mansoes-dados.js', 'mansoes-lunares.js', 'mansoes.css', 'nuvem.js', 'ouranos-calc.js', 'ouranos-data.js', 'ouranos.js', 'redimensionar.js', 'simbolos/Andromeda.png', 'simbolos/Antlia.png', 'simbolos/Apus.png', 'simbolos/Aquarius.png', 'simbolos/Aquila.png', 'simbolos/Ara.png', 'simbolos/Aries.png', 'simbolos/Auriga.png', 'simbolos/Bootes.png', 'simbolos/Caelum.png', 'simbolos/Camelopardalis.png', 'simbolos/Cancer.png', 'simbolos/Canes_Venatici.png', 'simbolos/Canis_Major.png', 'simbolos/Canis_Minor.png', 'simbolos/Capricornus.png', 'simbolos/Carina.png', 'simbolos/Cassiopeia.png', 'simbolos/Centaurus.png', 'simbolos/Cepheus.png', 'simbolos/Cetus.png', 'simbolos/Chamaeleon.png', 'simbolos/Circinus.png', 'simbolos/Columba.png', 'simbolos/Coma_Berenices.png', 'simbolos/Corona_Australis.png', 'simbolos/Corona_Borealis.png', 'simbolos/Corvus.png', 'simbolos/Crater.png', 'simbolos/Crux.png', 'simbolos/Cygnus.png', 'simbolos/Delphinus.png', 'simbolos/Dorado.png', 'simbolos/Draco.png', 'simbolos/Equuleus.png', 'simbolos/Eridanus.png', 'simbolos/Fornax.png', 'simbolos/Gemini.png', 'simbolos/Grus.png', 'simbolos/Hercules.png', 'simbolos/Horologium.png', 'simbolos/Hydra.png', 'simbolos/Hydrus.png', 'simbolos/Indus.png', 'simbolos/Lacerta.png', 'simbolos/Leo.png', 'simbolos/Leo_Minor.png', 'simbolos/Lepus.png', 'simbolos/Libra.png', 'simbolos/Lupus.png', 'simbolos/Lynx.png', 'simbolos/Lyra.png', 'simbolos/Mensa.png', 'simbolos/Microscopium.png', 'simbolos/Monoceros.png', 'simbolos/Musca.png', 'simbolos/Norma.png', 'simbolos/Octans.png', 'simbolos/Ophiuchus.png', 'simbolos/Orion.png', 'simbolos/Pavo.png', 'simbolos/Pegasus.png', 'simbolos/Perseus.png', 'simbolos/Phoenix.png', 'simbolos/Pictor.png', 'simbolos/Pisces.png', 'simbolos/Piscis_Austrinus.png', 'simbolos/Puppis.png', 'simbolos/Pyxis.png', 'simbolos/Reticulum.png', 'simbolos/Sagitta.png', 'simbolos/Sagittarius.png', 'simbolos/Scorpius.png', 'simbolos/Sculptor.png', 'simbolos/Scutum.png', 'simbolos/Serpens.png', 'simbolos/Sextans.png', 'simbolos/Taurus.png', 'simbolos/Telescopium.png', 'simbolos/Triangulum.png', 'simbolos/Triangulum_Australe.png', 'simbolos/Tucana.png', 'simbolos/Ursa_Major.png', 'simbolos/Ursa_Minor.png', 'simbolos/Vela.png', 'simbolos/Virgo.png', 'simbolos/Volans.png', 'simbolos/Vulpecula.png', 'store.js', 'teurgica-dados.js', 'teurgica-relatorio-calc.js', 'teurgica.css', 'teurgica.js', 'tour.css', 'tour.js', 'versos-aureos.js'];
/* @gerado-fim */

/* Lembretes (lembretes.js): a página guarda a agenda pronta neste cache (que NÃO é apagado nas atualizações) e, onde o navegador
   tem Periodic Background Sync, o service worker avisa mesmo com o app fechado. Sem permissão de notificação, não faz nada. */
const CACHE_LEMBRETES = 'lembretes-agenda';

/* Atualização com aviso: o install NÃO chama skipWaiting(). Uma versão nova fica "em espera" até a pessoa
   aceitar o aviso (atualizacao.js envia SKIP_WAITING) ou até todas as janelas do app serem fechadas.
   Na primeira instalação (sem versão anterior) não há espera: o worker ativa sozinho. */
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => Promise.all(ARQUIVOS.map((u) => c.add(u).catch(() => {})))));
});
/* mensagens vindas da página:
   · {type:'SKIP_WAITING'} → ativa já esta versão (a página recarrega quando o controllerchange chegar)
   · {type:'VERSAO'}       → responde com a VERSAO pela porta enviada (usado só nos testes e para diagnóstico) */
self.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  else if (d.type === 'VERSAO' && e.ports && e.ports[0]) e.ports[0].postMessage(VERSAO);
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== CACHE_LEMBRETES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmaOrigem = url.origin === self.location.origin;
  const fonte = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!mesmaOrigem && !fonte) return;
  if (req.mode === 'navigate') {            /* páginas: rede primeiro (pega atualizações), cache se estiver offline */
    const chave = /\/imprimir\.html$/.test(url.pathname) ? 'imprimir.html' : 'index.html';   /* cada página guarda a sua própria cópia */
    e.respondWith(fetch(req).then((r) => { if (r && r.ok) { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(chave, cp)); } return r; })
      .catch(() => caches.match(chave).then((r) => r || caches.match('index.html')).then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {   /* resto: cache primeiro e atualiza em segundo plano */
    const rede = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || rede;
  }));
});

const dois = (n) => String(n).padStart(2, '0');
async function avisarAgenda() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const c = await caches.open(CACHE_LEMBRETES);
  const r = await c.match('agenda.json');
  if (!r) return;
  let ag = null;
  try { ag = await r.json(); } catch (e) { return; }
  if (!ag || !Array.isArray(ag.eventos)) return;
  const d = new Date(), hoje = d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  let ja = {};
  try { const j = await c.match('enviados.json'); if (j) ja = await j.json(); } catch (e) { ja = {}; }
  const agora = new Date().getTime();
  for (const ev of ag.eventos) {
    if (!ev || ja[ev.chave]) continue;
    if (ev.quando != null) {            /* marco do dia (nascer/meio-dia/pôr): vale da hora do aviso (5 min antes) até a hora do marco */
      if (!(agora >= ev.quando && agora < ev.ate)) continue;
    } else if (ev.avisar !== hoje) continue;
    await self.registration.showNotification(String(ev.titulo || 'Calendarium'), { body: String(ev.corpo || ''), tag: String(ev.chave), lang: 'pt-BR', icon: 'assets/img/monograma-dourado-3x-150px.png', data: { url: './' } });
    ja[ev.chave] = hoje;
  }
  Object.keys(ja).forEach((k) => { if (ja[k] < hoje.slice(0, 8) + '00') delete ja[k]; });
  await c.put('enviados.json', new Response(JSON.stringify(ja), { headers: { 'Content-Type': 'application/json' } }));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'calendarium-lembretes') e.waitUntil(avisarAgenda().catch(() => {})); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow('./') : undefined;
  }));
});
