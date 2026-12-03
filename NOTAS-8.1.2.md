# Calendarium 8.1.2 — protótipo compatibilizado

Base oficial: 8.1.1 (`Liturgia-main.zip`). Integra alterações da versão de testes enviada como 8.1.0, tratada aqui como a sucessora 8.1.2.

## Compatibilizações
- Mantida a identidade oficial da 8.1.1, incluindo a interface Bordado por login.
- Integrados os itens da versão de testes: calendário anual impresso, roda circular mensal, compartilhamento do mapa astral como imagem, tour, lembretes, correção do arco fantasma e cálculo do ano litúrgico/hemisfério.
- Removida a funcionalidade de tema claro: não há `tema.js`, `tema.css`, `tema-claro.css`, seletor de tema ou preferência de tema no protótipo.
- O calendário impresso permite escolher um mês civil e acrescenta, em uma segunda folha de impressão, o mesmo disco do Liturgia usado na aba Mistérios, sem ponteiros; a referência do disco é o 1º dia do mês escolhido.
- A impressão da Carta Natal usa a mesma geração de imagem do compartilhamento, incorporando fontes e imagens de `simbolos/` e `diagramas/` antes de abrir a janela de impressão. Isso evita que símbolos ou diagramas desapareçam no papel/PDF.
- Service worker regenerado a partir da árvore final, incluindo fontes locais e os novos recursos.

## Observação
A roda circular mensal é uma representação de impressão baseada na mesma idade lunar/visualização circular usada pelo calendário lunar do app; o mês escolhido é o mês civil do ano selecionado na folha de impressão.

- Ajuste final: o disco circular da impressão agora usa linhas e símbolos em paleta escura para maior contraste no papel claro.
- Acrescentado o monograma dourado centralizado como assinatura no fim de cada uma das cinco abas principais.

## Correção final do ano litúrgico
- O ano litúrgico impresso começa na **Lua Nova imediatamente anterior à Lua Nova do equinócio de março**; o dia litúrgico de início é o seguinte ao instante da Lua Nova, conforme a regra de `monthStartDay()`.
- Isso desloca a janela do ano para incluir a lua anterior ao equinócio e mantém a numeração anual I, II, III... alinhada com o disco Liturgia.
- Exemplo de 2026: início em 18/02/2026; 03/12/2026 pertence ao mês **X — Primeiro d/ Verão**.
