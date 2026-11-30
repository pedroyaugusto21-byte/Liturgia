/* Service worker do Calendarium: guarda os arquivos do app para abrir offline e permitir a instalação.
   VERSAO e ARQUIVOS são GERADOS por scripts/gerar-sw.js (npm run gerar-sw). Para publicar uma atualização,
   rode o script depois de editar o site: a versão muda sozinha quando qualquer arquivo do cache muda.
   Fluxo de atualização: ver atualizacao.js (aviso "Há uma atualização disponível. Recarregar"). */
/* @gerado-inicio — não edite à mão; rode: npm run gerar-sw */
const VERSAO = 'calendarium-3dab41e41c';
const ARQUIVOS = ['./', 'app.js', 'astral-calc.js', 'astral-vista.js', 'astral.css', 'astral.js', 'atualizacao.css', 'atualizacao.js', 'calendarium.css', 'coelum-teste.css', 'coelum-teste.js', 'coelum-teste/astral.js', 'coelum-teste/coelum-astral.js', 'coelum-teste/coelum-constelacoes.js', 'coelum-teste/coelum-local.js', 'coelum-teste/coelum-mapa.js', 'coelum-teste/coelum-tz.js', 'coelum-teste/coelum.css', 'coelum-teste/index.html', 'coelum-teste/liturgy.js', 'coelum-teste/ouranos-calc.js', 'cofre-ui.js', 'conta.js', 'cripto.js', 'diagramas/Andromeda.png', 'diagramas/Antlia.png', 'diagramas/Apus.png', 'diagramas/Aquarius.png', 'diagramas/Aquila.png', 'diagramas/Ara.png', 'diagramas/Aries.png', 'diagramas/Auriga.png', 'diagramas/Bootes.png', 'diagramas/Caelum.png', 'diagramas/Camelopardalis.png', 'diagramas/Cancer.png', 'diagramas/CanesVenatici.png', 'diagramas/CanisMajor.png', 'diagramas/CanisMinor.png', 'diagramas/Capricornus.png', 'diagramas/Carina.png', 'diagramas/Cassiopeia.png', 'diagramas/Centaurus.png', 'diagramas/Cepheus.png', 'diagramas/Cetus.png', 'diagramas/Chamaeleon.png', 'diagramas/Circinus.png', 'diagramas/Columba.png', 'diagramas/ComaBerenices.png', 'diagramas/CoronaAustralis.png', 'diagramas/CoronaBorealis.png', 'diagramas/Corvus.png', 'diagramas/Crater.png', 'diagramas/Crux.png', 'diagramas/Cygnus.png', 'diagramas/Delphinus.png', 'diagramas/Dorado.png', 'diagramas/Draco.png', 'diagramas/Equuleus.png', 'diagramas/Eridanus.png', 'diagramas/Fornax.png', 'diagramas/Gemini.png', 'diagramas/Grus.png', 'diagramas/Hercules.png', 'diagramas/Horologium.png', 'diagramas/Hydra.png', 'diagramas/Hydrus.png', 'diagramas/Indus.png', 'diagramas/Lacerta.png', 'diagramas/Leo.png', 'diagramas/LeoMinor.png', 'diagramas/Lepus.png', 'diagramas/Libra.png', 'diagramas/Lupus.png', 'diagramas/Lynx.png', 'diagramas/Lyra.png', 'diagramas/Mensa.png', 'diagramas/Microscopium.png', 'diagramas/Monoceros.png', 'diagramas/Musca.png', 'diagramas/Norma.png', 'diagramas/Octans.png', 'diagramas/Ophiuchus.png', 'diagramas/Orion.png', 'diagramas/Pavo.png', 'diagramas/Pegasus.png', 'diagramas/Perseus.png', 'diagramas/Phoenix.png', 'diagramas/Pictor.png', 'diagramas/Pisces.png', 'diagramas/PiscisAustrinus.png', 'diagramas/Puppis.png', 'diagramas/Pyxis.png', 'diagramas/Reticulum.png', 'diagramas/Sagitta.png', 'diagramas/Sagittarius.png', 'diagramas/Scorpius.png', 'diagramas/Sculptor.png', 'diagramas/Scutum.png', 'diagramas/Serpens.png', 'diagramas/Sextans.png', 'diagramas/Taurus.png', 'diagramas/Telescopium.png', 'diagramas/Triangulum.png', 'diagramas/TriangulumAustrale.png', 'diagramas/Tucana.png', 'diagramas/UrsaMajor.png', 'diagramas/UrsaMinor.png', 'diagramas/Vela.png', 'diagramas/Virgo.png', 'diagramas/Volans.png', 'diagramas/Vulpecula.png', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'favicon.ico', 'festas.js', 'firebase-config.js', 'hinos-orficos.js', 'icone-lira-180.png', 'icone-lira-192.png', 'icone-lira-512.png', 'icone-lira-maskable-512.png', 'importar.js', 'index.html', 'liturgy.js', 'lunar.js', 'manifest.webmanifest', 'mansoes-dados.js', 'mansoes-lunares.js', 'mansoes.css', 'nuvem.js', 'ouranos-calc.js', 'ouranos-data.js', 'ouranos.js', 'redimensionar.js', 'simbolos/Andromeda.png', 'simbolos/Antlia.png', 'simbolos/Apus.png', 'simbolos/Aquarius.png', 'simbolos/Aquila.png', 'simbolos/Ara.png', 'simbolos/Aries.png', 'simbolos/Auriga.png', 'simbolos/Bootes.png', 'simbolos/Caelum.png', 'simbolos/Camelopardalis.png', 'simbolos/Cancer.png', 'simbolos/Canes_Venatici.png', 'simbolos/Canis_Major.png', 'simbolos/Canis_Minor.png', 'simbolos/Capricornus.png', 'simbolos/Carina.png', 'simbolos/Cassiopeia.png', 'simbolos/Centaurus.png', 'simbolos/Cepheus.png', 'simbolos/Cetus.png', 'simbolos/Chamaeleon.png', 'simbolos/Circinus.png', 'simbolos/Columba.png', 'simbolos/Coma_Berenices.png', 'simbolos/Corona_Australis.png', 'simbolos/Corona_Borealis.png', 'simbolos/Corvus.png', 'simbolos/Crater.png', 'simbolos/Crux.png', 'simbolos/Cygnus.png', 'simbolos/Delphinus.png', 'simbolos/Dorado.png', 'simbolos/Draco.png', 'simbolos/Equuleus.png', 'simbolos/Eridanus.png', 'simbolos/Fornax.png', 'simbolos/Gemini.png', 'simbolos/Grus.png', 'simbolos/Hercules.png', 'simbolos/Horologium.png', 'simbolos/Hydra.png', 'simbolos/Hydrus.png', 'simbolos/Indus.png', 'simbolos/Lacerta.png', 'simbolos/Leo.png', 'simbolos/Leo_Minor.png', 'simbolos/Lepus.png', 'simbolos/Libra.png', 'simbolos/Lupus.png', 'simbolos/Lynx.png', 'simbolos/Lyra.png', 'simbolos/Mensa.png', 'simbolos/Microscopium.png', 'simbolos/Monoceros.png', 'simbolos/Musca.png', 'simbolos/Norma.png', 'simbolos/Octans.png', 'simbolos/Ophiuchus.png', 'simbolos/Orion.png', 'simbolos/Pavo.png', 'simbolos/Pegasus.png', 'simbolos/Perseus.png', 'simbolos/Phoenix.png', 'simbolos/Pictor.png', 'simbolos/Pisces.png', 'simbolos/Piscis_Austrinus.png', 'simbolos/Puppis.png', 'simbolos/Pyxis.png', 'simbolos/Reticulum.png', 'simbolos/Sagitta.png', 'simbolos/Sagittarius.png', 'simbolos/Scorpius.png', 'simbolos/Sculptor.png', 'simbolos/Scutum.png', 'simbolos/Serpens.png', 'simbolos/Sextans.png', 'simbolos/Taurus.png', 'simbolos/Telescopium.png', 'simbolos/Triangulum.png', 'simbolos/Triangulum_Australe.png', 'simbolos/Tucana.png', 'simbolos/Ursa_Major.png', 'simbolos/Ursa_Minor.png', 'simbolos/Vela.png', 'simbolos/Virgo.png', 'simbolos/Volans.png', 'simbolos/Vulpecula.png', 'store.js', 'teurgica-dados.js', 'teurgica-relatorio-calc.js', 'teurgica.css', 'teurgica.js', 'versos-aureos.js'];
/* @gerado-fim */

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
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmaOrigem = url.origin === self.location.origin;
  const fonte = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!mesmaOrigem && !fonte) return;
  if (req.mode === 'navigate' && /\/coelum-teste\/(index\.html)?$/.test(url.pathname)) {   /* tela Coelum teste (iframe): guarda a própria página, sem tocar no index.html do app */
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); if (r.ok) caches.open(VERSAO).then((c) => c.put('coelum-teste/index.html', cp)); return r; })
      .catch(() => caches.match('coelum-teste/index.html').then((r) => r || caches.match('index.html'))));
    return;
  }
  if (req.mode === 'navigate') {            /* páginas: rede primeiro (pega atualizações), cache se estiver offline */
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put('index.html', cp)); return r; })
      .catch(() => caches.match('index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {   /* resto: cache primeiro e atualiza em segundo plano */
    const rede = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || rede;
  }));
});
