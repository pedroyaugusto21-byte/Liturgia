# Calendarium 8.3.0 — Lembretes dos marcos do dia

Base: 8.2.2. Nada foi removido (Mapa Astral, Timeu, zoom, camadas, Especificidades, Bordado/Comercial, cofre e nuvem intactos).

## O que mudou

### 1. service worker (sw.js) — restauração dos lembretes (2.1)
O `sw.js` da 8.2.x tinha perdido o tratamento dos lembretes. Restaurado, mantendo SKIP_WAITING e a mensagem de versão da 8.2.1:
- cache `lembretes-agenda` (constante `CACHE_LEMBRETES`) preservado na limpeza de caches antigos (`activate`);
- listener `periodicsync` (tag `calendarium-lembretes`) → `avisarAgenda()`;
- `notificationclick` (fecha, foca a janela aberta ou abre `./`);
- cache de navegação por página (`index.html` / `imprimir.html`), com fallback offline.

### 2. Lembretes dos marcos do dia (lembretes.js / lembretes.css)
- Aviso **5 minutos antes** do Nascer do Sol, do Meio-Dia celeste e do Pôr do Sol, com `OuranosCalc` (`sunriseNear`, `sunsetNear`, `centuries`, `equationOfTime`). Meio-Dia celeste = instante em que a hora solar verdadeira é 12:00.
- Lugar: o do aparelho (`Ouranos.location()`), a mesma fonte do Mapa Astral. Um lugar **simulado** em "Local e fuso do mapa" não vale para lembretes.
- Sem lugar conhecido: 06:00 / 12:00 / 18:00, marcados "(horário aproximado — informe seu local)".
- `calendarium.lembretes.local`: lat/lon arredondados a 2 casas, gravado só enquanto os lembretes estão ativos e apagado ao desativar.
- `proximosMarcos()`, `reagendar()` (um único `setTimeout`, para o aviso mais próximo ou a virada do dia), `disparar()` → `notificar()` → reagenda. Reagenda ao voltar à aba (visibilitychange), ao mudar o local e na virada do dia.
- Chave de deduplicação `marco-AAAA-MM-DD-nascer|meio|por`; marcada antes de avisar, então nunca duplica.
- Títulos: "Nascer do Sol em 5 minutos", "Meio-Dia celeste em 5 minutos", "Pôr do Sol em 5 minutos"; texto com a hora real (ex.: "Ápice do dia (⛢): o Sol no meridiano às 11:58.").
- Sem permissão de notificação: aviso dentro do app (`#lembreteAviso`). `notificar` espera no máximo 2,5 s pelo service worker.
- Painel: linha `#lembMarcos` ("Hoje: Nascer do Sol 05:12 · Meio-Dia celeste 11:58 · Pôr do Sol 18:45. Horários do seu lugar, pelo Calendário Litúrgico e o Mapa Astral.") e nota discreta de honestidade: na web, aviso em horário exato com o app totalmente fechado exige um servidor de push; sem ele os avisos funcionam com o app aberto ou em segundo plano. Sem caixas novas: segue o botão geral "Ativar lembretes".
- Ganchos de teste (não documentados ao usuário): `Lembretes._deslocar(ms)`, `Lembretes._zerar()`, `Lembretes._timer()`.

### 3. Versão
index.html (meta), package.json, package-lock.json → 8.3.0. `sw.js` regenerado (`calendarium-7bf210673c`, 267 arquivos).

## Testes (`npm test`, cada comando rodado separadamente)

Novos (tests/teste-lembretes.js, 23 → 48 verificações): marcos × OuranosCalc (±1 min) em −23,5°, 0° e +40°; meio-dia contra varredura independente minuto a minuto; aviso 5 min antes via `_deslocar`; fallback aproximado sem local; sem permissão → aviso no app; um único timer; não repete; desativar limpa timer e `calendarium.lembretes.local`; linha `#lembMarcos` e nota; sem erros de página.

Ajuste de teste: `teste-lembretes.js` esperava "Primeiro d/ Outono" para 18/04/2026; desde a 8.1.2 a numeração dos meses é outra e o nome correto é "Terceiro d/ Outono" (categoria **a**: atualizar a verificação; nenhuma checagem enfraquecida).

Bug encontrado pelos testes novos e corrigido: `Ouranos` é `const` global (não `window.Ouranos`), então o lugar do aparelho não era lido.

Passam: hemisferio 29, disco 22, simbolos 7, fases 8, monograma 15, mapa-fuso 18, arco-fantasma 10, compartilhar-mapa 14, astral-zoom 33, tour 20, ano-liturgico 18, lembretes 48, urano-camadas 76, redimensionar 44, importar 65, importar-e2e 39, cripto, nuvem-cripto, sw `--verificar`.

**Falhas antigas** (já existiam na 8.1.2, tratadas na 8.3.1): etapa1 78/79 (#mystLocal fora de ordem por causa de #lembretesBox); etapa2 83/90 (5 antigas + 2 "xss" por causa do `<img>` do monograma); amanhecer 59/60 (golden não regenerado); imprimir 2/23 ("roda circular mensal… SVG" e "PDF A4 com 13 luas: uma única folha"; eram 3, uma sumiu com o sw restaurado).
**Falhas novas:** nenhuma.
Não executáveis no sandbox (sem rede/emulador): cofre-ui e regras Firestore.

## Arquivos alterados em relação à 8.2.2
Alterados: index.html, lembretes.js, lembretes.css, sw.js, package.json, package-lock.json, tests/teste-lembretes.js.
Novos: NOTAS-8.3.0.md. Removidos: nenhum.

## Ajuste posterior (sem mudar de versão): marcos também com o app fechado
Os marcos agora entram na mesma agenda do service worker que já leva os lembretes de datas (`agenda.json` no cache `lembretes-agenda`), com `quando` (hora do aviso, 5 min antes) e `ate` (hora do marco). O `sw.js` (periodicsync) avisa se agora está entre os dois e a chave ainda não está em `enviados.json`; a página, por sua vez, não repete o que o service worker já enviou. A agenda é renovada a cada reagendamento (local novo, virada do dia, volta à aba).
Limite honesto: como nas datas, quem decide quando o periodicsync roda é o navegador (intervalo mínimo de 12 h, só em navegadores que suportam); sem servidor de push não há garantia de horário exato com o app fechado.
Testes novos: janela do marco no sw (dentro / já passou / já enviado) e marcos presentes na agenda em cache. Alterados neste ajuste: `lembretes.js`, `sw.js`, `tests/teste-lembretes.js`, `NOTAS-8.3.0.md`.
