# Calendarium 8.2.1 — Zoom do Mapa Astral (de 8.2.0)

Service worker: `calendarium-a3065616e1` (267 arquivos; passa a listar `astral-zoom.js`).

## O que muda (aba Urano → Mapa Astral)
Acima do mapa aparece a faixa **Zoom** (só no modo Mapa Astral; some em Estrelas/Dupla/Anéis/Timeu e fora da aba Urano):
- faixa de 100 % a 600 %, botões − e +, leitura em % e botão **Centralizar** (volta a 100 % e ao centro);
- **Ctrl (ou ⌘) + rolagem** (inclui a pinça do trackpad), **pinça** com dois dedos, **toque/clique duplo** (2,5× no ponto; se já aproximado, volta ao inteiro);
- **arrastar** move o mapa quando aproximado; a rolagem comum continua rolando a página;
- o enquadramento **persiste** quando o mapa é redesenhado (no modo ao vivo o SVG é refeito a cada segundo) — um MutationObserver reaplica o viewBox;
- **Compartilhar / Imprimir Carta Natal** sempre levam o **mapa inteiro** (o SVG guarda o viewBox original em `data-vb`; `compartilhar-mapa.js` o usa);
- o zoom **não é gravado** em lugar nenhum: ao recarregar volta a 100 %.
Só muda o `viewBox` do SVG; nada do cálculo/desenho do mapa, da esfera armilar, Timeu, anel, local/fuso, Mansões ou da identidade Bordado/Comercial foi alterado (`gerar-identidade.py` saiu igual).

## Arquivos
Novos: `astral-zoom.js`, `tests/teste-astral-zoom.js` (33 verificações), `NOTAS-8.2.1.md`.
Alterados: `index.html` (faixa + dica antes de `#ou-astral-wrap`, `<script src="astral-zoom.js">` depois de compartilhar-mapa.js, meta 8.2.1), `calendarium.css` (regras `.az-*` junto das de `#ouranosView`, sem CSS novo), `compartilhar-mapa.js` (blob() usa `data-vb`), `package.json` (+teste no "test", logo após compartilhar-mapa), `package-lock.json`, `sw.js` (regenerado).
Removidos: nenhum.

## Testes
Passam: astral-zoom 33, compartilhar-mapa 14, mapa-fuso 18 (coelum-tz.js segue o 1º script), urano-camadas 63, simbolos 7, hemisferio 29, disco 22, fases 8, monograma 15, identidade 22, arco-fantasma 10, tour 20, ano-liturgico 18, redimensionar 44, importar 65, importar-e2e 39, cripto, nuvem-cripto; sw em dia.
Falhas **idênticas às da 8.2.0/8.1.2** (não vêm desta mudança): etapa1 1 ("#mystLocal entre .myst-list e .myst-ritual", por causa do #lembretesBox); etapa2 7 (as 5 conhecidas + 2 "xss", o monograma da Teúrgica conta como <img>); amanhecer 1 (golden não regenerado); imprimir 3; lembretes (quebra por causa do sw.js, abaixo). cofre-ui e regras Firestore não rodam no sandbox. Todos os arquivos citados no "test" do package.json existem.

## Conferência visual
Mapa Astral a 100 %: mesmo desenho da 8.2.0 (só diferença de meio pixel nas bordas, pois a faixa de zoom empurra o mapa para baixo); a 400 % o relógio central e os astros ficam nítidos (vetorial); faixa legível no Comercial e no Bordado.

## Pendência (já avisada na 8.2.0)
O `sw.js` da 8.1.2 não tem o tratamento dos lembretes (cache `lembretes-agenda` preservado, periodicsync, notificationclick) nem a cópia própria de `imprimir.html` offline. Segue como veio; posso restaurar quando você quiser.
