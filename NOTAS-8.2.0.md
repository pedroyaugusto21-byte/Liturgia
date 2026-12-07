# Calendarium 8.2.0 — Esfera Armilar com as 88 constelações e camadas (de 8.1.2)

Service worker: `calendarium-93cb2b2aa1` (266 arquivos). Aprovado no simulador; implementado como no prompt.

## O que muda (aba Urano — Esfera Armilar)
- **A) Estrelas:** as 88 constelações aparecem como **diagramas** (`diagramas/`) sobre a esfera, na posição do centro (AR/Dec), no lugar da abreviação de 3 letras. O fundo escuro do PNG vira transparência (mesma conta do filtro `cmSkyKey` do anel: alfa = 1,4·(R+G+B) − 0,62).
- **B) Dupla:** botão **Diagramas / Símbolos** (`simbolos/`) para as 88. Símbolos: disco escuro com contorno dourado.
- **C) Anéis:** botões para retirar/mostrar **Anéis — Esfera Interior** (Trópicos, Círculos polares, Horizonte, Coluros) e **Anéis — Esfera Exterior** (Equador Celeste, Meridiano).
- **D) Camadas independentes da aba:** `Ouranos.camadas()` = `{const, inner, outer, view}`. Cada aba só define o ponto de partida ao clicar: Estrelas = constelações ligadas, anéis desligados; Dupla (padrão) = tudo ligado; Anéis e Timeu = constelações desligadas, anéis ligados; Mapa Astral = não altera. Os botões valem em todas as abas (inclusive Timeu); Diagramas/Símbolos **não** é resetado ao trocar de aba; vista padrão = diagramas. No Mapa Astral o bloco `.ou-layers` fica oculto (`ou-sky-only`).
- Legenda segue as camadas; o catálogo segue a vista escolhida (título e imagens) e usa `CoelumRing.arquivo` (em Scorpius, Capricornus e Hydra o `f` antigo diferia do arquivo). Passar o mouse numa constelação mostra o nome.

## Preservado
Mapa Astral (anel de constelações, local/fuso, Mansões) e Timeu (Faixa do Diferente/do Mesmo, nota do Timeu) intactos. Captura do Mapa Astral 8.2.0 × 8.1.2: **idêntica pixel a pixel**. Identidade Bordado/Comercial não tocada; `gerar-identidade.py` regenerou `identidade-bordado-cores.css` **igual** ao da 8.1.2.

## Arquivos
Alterados: `coelum-constelacoes.js` (+`todas`, `arquivo`), `ouranos.js`, `index.html` (bloco de camadas, id do título do catálogo, crédito, meta 8.2.0), `calendarium.css`, `package.json` (+`teste-urano-camadas` antes de `teste-redimensionar`), `package-lock.json`, `sw.js` (regenerado), `tests/teste-simbolos.js` (checa o novo modo de montar o nome do arquivo).
Novos: `NOTAS-8.2.0.md`, `tests/teste-urano-camadas.js` (63 verificações). Nenhum arquivo novo no site.
Não alterados: simulador `coelum-teste/` (continua fora do app e do cache).

## Testes (rodados um a um)
Passam: urano-camadas 63, simbolos 7, hemisferio 29, disco 22, fases 8, monograma 15, identidade 22, mapa-fuso 18, arco-fantasma 10, compartilhar-mapa 14, tour 20, ano-liturgico 18, redimensionar 44, importar 65, importar-e2e 39, cripto, nuvem-cripto, sw em dia.
**Falhas que já existem na 8.1.2** (mesmas contagens rodando a 8.1.2 original; não são da 8.2.0):
- etapa1 78/79: "#mystLocal fica entre .myst-list e .myst-ritual" (o `#lembretesBox` fica entre os dois; o teste não o prevê).
- etapa2 83/90: as 5 conhecidas + 2 "xss" (o monograma de assinatura da aba Teúrgica é um `<img>` que o teste conta).
- amanhecer 59/60: "sem localização: relógio, Mistérios e litDay idênticos" difere nas capturas do relógio/Mistérios (golden NÃO regenerado).
- imprimir 20/23: roda mensal como SVG, PDF A4 com 13 luas em 2 folhas, e checagem do sw.js (abaixo).
- lembretes: o teste quebra porque o `sw.js` da 8.1.2 não tem o tratamento de lembretes.
- cofre-ui e regras Firestore: dependem de rede/emulador, não rodam no sandbox.

## Atenção: `sw.js` da 8.1.2 perdeu itens da 8.1.0
O `sw.js` que veio na 8.1.2 não tem: (1) `lembretes-agenda` preservado na atualização (hoje o cache da agenda é apagado a cada versão nova do app), `periodicsync` e `notificationclick`; (2) cópia de navegação própria para `imprimir.html` (offline, essa página cai no `index.html`). Não mexi, por não estar no escopo; é a causa das falhas de lembretes e da checagem do sw em imprimir. Posso restaurar numa próxima versão.
