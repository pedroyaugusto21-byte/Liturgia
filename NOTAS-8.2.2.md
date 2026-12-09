# Calendarium 8.2.2 — Especificidades recolhíveis (aba Urano) (de 8.2.1)

Service worker: `calendarium-1b97c6c451` (267 arquivos).

## O que muda
A barra de camadas da aba Urano (Diagramas/Símbolos, retirar/mostrar as constelações, Esfera Interior/Exterior) agora fica dentro de um painel recolhível **"⚙ Especificidades"** (`<details id="ou-espec">`), **fechado por padrão**, igual às seções recolhíveis do Mapa Astral (reaproveita `.cl-box`/`.cl-body`).
- Ids e atributos dos botões e a lógica de `ouranos.js` (`layers`, `layerDefaults`, …) **não mudaram**: o estado vive em `layers`, então as camadas continuam valendo em todas as abas mesmo com o painel fechado.
- Visibilidade como antes (`ou-sky-only`): some no Mapa Astral; no Timeu continua visível, porque as camadas já eram visíveis ali desde a 8.2.0 (o pedido dizia "como hoje").
- Teclado: Enter e Espaço no summary abrem/fecham; foco visível já vem do `.cl-box > summary:focus-visible`.

## Arquivos
Alterados: `index.html` (envolve `.ou-layers` em `<details class="cl-box ou-espec ou-sky-only">`; meta 8.2.2), `calendarium.css` (2 regras antes de `.ou-btn[aria-pressed="false"]`), `tests/teste-urano-camadas.js` (seção 8 acrescentada: 76 verificações), `package.json`, `package-lock.json`, `sw.js` (regenerado), `NOTAS-8.2.2.md` (novo).
Novos: só o NOTAS. Removidos: nenhum.

## Testes (`npm test` rodado um a um)
Passam: urano-camadas 76, hemisferio 29, disco 22, simbolos 7, fases 8, monograma 15, mapa-fuso 18, arco-fantasma 10, compartilhar-mapa 14, astral-zoom 33, tour 20, ano-liturgico 18, redimensionar 44, importar 65, importar-e2e 39, cripto, nuvem-cripto; sw em dia; `gerar-identidade.py` saiu igual.
**Falhas antigas (as mesmas da 8.2.1/8.1.2):** etapa1 1 ("#mystLocal entre .myst-list e .myst-ritual"), etapa2 7 (5 conhecidas + 2 "xss"), amanhecer 1, imprimir 3, lembretes (quebra pelo sw.js — corrigido na 8.3.0).
**Falhas novas:** nenhuma.

## Conferência visual
Capturas (Comercial e Bordado), fechado e aberto: o summary e os botões ficam legíveis nas duas identidades.
