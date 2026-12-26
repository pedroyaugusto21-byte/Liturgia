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

## Ajuste posterior 2 (sem mudar de versão): linhas douradas dos salvamentos no mostrador 24h do Diário
Cada vez que o Diário é salvo, o mostrador circular de 24 h (aba Teúrgica › Diário) ganha uma linha dourada do centro até a posição do Sol na hora do salvamento (a mesma posição da ponta-sol naquele horário). As linhas ficam gravadas: usam a hora já guardada em cada registro de `diario_log` (`horas`), então nenhum formato de dado mudou, e salvamentos antigos também aparecem. Cada dia mostra as linhas dos seus próprios salvamentos; no relatório semanal, o mostrador de cada dia também mostra todas as linhas desse dia.
- `liturgy.js`: `dialSVG(horas, { marcas: [horas…] })` desenha as linhas (valores inválidos são ignorados; sem `marcas` o SVG fica idêntico ao anterior).
- `teurgica.js`: guarda as horas dos salvamentos do dia selecionado e redesenha o mostrador ao salvar, trocar de dia ou recarregar.
- Novo `tests/teste-diario-marcas.js` (9 verificações; incluído em `npm test`): sem salvamento sem linhas; 09:00 e 15:30 em posições exatas; as duas permanecem; douradas; persistem após recarregar; outro dia sem linhas; dialSVG sem marcas inalterado; sem erros de página.
- Suíte: mesmas falhas antigas, nenhuma nova (etapa1 78/79, etapa2 83/90, amanhecer 59/60, imprimir 21/23). sw: `calendarium-5f23f8ccb8`.
Alterados neste ajuste: `liturgy.js`, `teurgica.js`, `package.json`, `sw.js`, `NOTAS-8.3.0.md`; novo: `tests/teste-diario-marcas.js`.

## Ajuste posterior 3 (sem mudar de versão): marcos na barra de notificações do aparelho
- Os avisos dos marcos (5 min antes do Nascer do Sol, Meio-Dia celeste e Pôr do Sol) saem pelo service worker (`showNotification`), portanto aparecem na barra de notificações do aparelho, como os lembretes de datas.
- Novo: agendamento nativo pelo navegador (Notification Triggers / `TimestampTrigger`) quando houver suporte: os marcos de hoje e amanhã são agendados no aparelho e saem na hora certa mesmo com o app fechado; a lista é refeita sem duplicar (mesma `tag`). Sem suporte (a maioria dos navegadores), seguem o temporizador da página e a sincronização periódica do service worker.
- Novo botão "Enviar aviso de teste" no painel (aparece só com os lembretes ativos) para conferir se a notificação chega à barra do aparelho.
- Nota do painel reescrita com o limite honesto: com o app totalmente fechado, sem agendamento nativo, o horário exato só é garantido com servidor de push.
- Testes: `teste-lembretes.js` 48 → 52 (botão escondido/visível, agendamento nativo com `TimestampTrigger` simulado, envio do teste). Suíte: mesmas falhas antigas, nenhuma nova. sw `calendarium-49f0557740`.
Alterados neste ajuste: `lembretes.js`, `lembretes.css`, `sw.js`, `tests/teste-lembretes.js`, `NOTAS-8.3.0.md`.

## Ajuste posterior 4 (sem mudar de versão): alarmes do sistema (.ics)
Com o app fechado o navegador não acorda o Calendarium no minuto certo (sincronização periódica: no máximo a cada ~12 h, a critério do navegador). Alternativa que não depende dele: botão "Alarmes no calendário do aparelho (30 dias)" gera `calendarium-marcos-do-dia.ics` com Nascer do Sol, Meio-Dia celeste e Pôr do Sol dos próximos 30 dias (horários do lugar do aparelho, em UTC), cada evento com alarme `TRIGGER:-PT5M` (5 min antes). Ao abrir o arquivo, o aparelho adiciona ao Calendário e dispara os alarmes sozinho. Sem lugar conhecido não gera (nunca com horário aproximado); refazer a cada ~30 dias (ou ao mudar de cidade). `Lembretes.ics(dias)` exposto.
Testes: `teste-lembretes.js` 52 → 58. Suíte: mesmas falhas antigas, nenhuma nova. sw `calendarium-1573c09c6e`.
Alterados: `lembretes.js`, `sw.js`, `tests/teste-lembretes.js`, `NOTAS-8.3.0.md`.

## Ajuste posterior 5 (sem mudar de versão): mostrador do Diário adequado ao lugar e à estação
O mostrador de 24 h do Diário agora usa o mesmo modo "luz" do centro do Calendário Litúrgico e do Mapa Astral: o disco claro vai do amanhecer ao pôr do Sol reais do lugar e do dia (com marcas douradas nas duas bordas); o resto é noite. Sem local conhecido, valem 06:00 e 18:00. As linhas douradas dos salvamentos e o ponteiro-sol continuam.
- `liturgy.js`: `dialSVG(horas, { luzDe: ms })` calcula amanhecer/pôr do Sol com o mesmo cálculo do relógio central (`amanhecerDoDia`); sem `luzDe`, o mostrador legado fica idêntico ao anterior (outros usos não mudam).
- `teurgica.js`: o mostrador ao vivo usa o dia selecionado; o detalhe do relatório usa o dia de cada registro.
- Teste: `tests/teste-diario-marcas.js` 9 → 13 (sem local 06/18; inverno 20/06 a −23,5°: amanhecer ≈06:40–07:00 e pôr ≈17:20–17:45; verão 20/12: ≈05:00–05:30 e ≈18:45–19:10, dia mais longo; linhas douradas preservadas).
- Ajuste de teste (categoria a, checagem atualizada, não enfraquecida): em `teste-etapa2.js`, duas verificações esperavam os gradientes antigos `dawn-teu-dia`/`dusk-teu-dia` e a remoção de `linearGradient`; agora esperam `luz-teu-dia` (radial) e removem os dois tipos.
- Suíte: mesmas falhas antigas, nenhuma nova (etapa1 78/79, etapa2 83/90, amanhecer 59/60, imprimir 21/23). sw `calendarium-f2c773aa22`.
- Base: o zip enviado pelo autor (inclui as edições dele em `hinos-orficos.js`, preservadas).
Alterados: `liturgy.js`, `teurgica.js`, `sw.js`, `teste-etapa2.js`, `tests/teste-diario-marcas.js` (novo no zip dele), `tests/teste-lembretes.js` (versão atualizada, 58 verificações), `NOTAS-8.3.0.md`.

## Ajuste posterior 6 (sem mudar de versão): dia do Diário = dia litúrgico; semana do relatório = fases da Lua
**Dia do Diário.** O dia do Diário agora começa no amanhecer (o mesmo do Calendário Litúrgico: amanhecer real do lugar; 06:00 sem local), não à 00:00. Antes do amanhecer o Diário ainda está no dia anterior; ao passar do amanhecer, com a aba aberta, ele avança sozinho. Vale para o seletor de data, o "hoje", o salvamento, o dia por extenso e o relatório. A chave continua sendo a data civil `AAAA-MM-DD` em que o dia litúrgico começou: nenhum formato de dado mudou. Registros antigos feitos entre 00:00 e o amanhecer continuam na data civil em que foram gravados (não são movidos).
- `teurgica-dados.js`: nova `diaAtual(d)` (usa `LiturgyKit.litDay` e `civilOfLitDay`; sem o kit, 06:00). `dataLocal` continua só formatando a data civil.
**Semana do relatório.** Em vez da semana civil (domingo a sábado), a semana segue a Lua dentro do mês lunar: 1ª semana começa na Lua Nova, 2ª na Lua Crescente (Quarto Crescente), 3ª na Lua Cheia, 4ª na Lua Minguante (Quarto Minguante), até o fim do mês. Cada semana tem de 6 a 9 dias; o planeta de cada dia segue o dia da semana da sua data. ‹ › navegam de fase em fase (da 4ª semana passa para a 1ª do mês seguinte). Título: "3ª semana · Lua Cheia · Mês XI … · 23/12 a 30/12/2026". Sem o `LiturgyKit`, cai na semana civil de antes.
- `liturgy.js`: `lunarMonthK(k)` ganhou `semanas` (mesmo critério de fase de `anoLiturgico`: dia do mês com a Lua mais perto de 0°, 90°, 180° e 270° ao meio-dia; se não reconhecer, divide em 4 partes). Campo novo, nada removido.
- `teurgica-relatorio-calc.js`: `semanaDe`, `semanaDeData`, `semanaVizinha`. `teurgica.js`: relatório semanal reescrito sobre elas.
- Teste novo `tests/teste-diario-dia-liturgico.js` (16 verificações; incluído em `npm test`): 03:00 → dia anterior e salvamento em AAAA-MM-DD anterior; 07:30 → dia civil; com local (amanhecer ≈06:40) 06:20 vs 07:10; virada ao vivo; 4 semanas Nova/Crescente/Cheia/Minguante cobrindo o mês sem repetir; começos perto de 0°/90°/180°/270°; título e dias; planeta por dia; navegação ‹ › e "Esta semana"; sem erros de página.
- Suíte: mesmas falhas antigas, nenhuma nova (etapa1 78/79, etapa2 83/90, amanhecer 59/60, imprimir 21/23). sw `calendarium-37b537a66a`.
Alterados neste ajuste: `liturgy.js`, `teurgica.js`, `teurgica-dados.js`, `teurgica-relatorio-calc.js`, `package.json`, `sw.js`, `NOTAS-8.3.0.md`; novo: `tests/teste-diario-dia-liturgico.js`.
