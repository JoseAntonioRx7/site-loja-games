# Design system — Model Gaming

Estúdio escuro do início ao fim. O produto é a única fonte de cor; o âmbar marca estado (seleção, foco, drop), nunca decora.

## Cores (`src/styles/tokens.css`)

| Token | Hex | Uso | Contraste sobre Obsidian |
| --- | --- | --- | --- |
| `--obsidian` | #080A0D | fundo | — |
| `--graphite` | #15191F | superfícies, campos, imagens | — |
| `--gunmetal` | #282E35 | bordas de campo | — |
| `--titanium` | #8C959D | texto secundário | 6.6:1 |
| `--warm` | #F1F0EB | texto, botão primário | 18:1 |
| `--amber` | #D77B35 | sinal: ativo, foco, drop | 6.3:1 |
| `--error` | #EF8A6D | erros de formulário | 7.2:1 |

Sem neon, sem gradientes decorativos. O único gradiente é o fundo da seção de drop, quase imperceptível.

## Tipografia

- **Space Grotesk** (variável): títulos em caixa alta, espaçamento −0,035 em, entrelinha 0,98. Os títulos de capítulo e de seção seguem o briefing em inglês ("PRECISION IN EVERY MOVEMENT.", "THE COLLECTION."). Todo o restante da interface é em pt-BR.
- **Manrope** (variável): texto e interface.
- **IBM Plex Mono**: só dados técnicos, como preços, especificações, contagem, códigos de modelo e números de capítulo.
- Escala: `--fs-xs` 0,75 rem até `--fs-hero` (clamp até 7,2 rem).

## Componentes

| Componente | Regra |
| --- | --- |
| Botão primário | fundo Warm White, texto Obsidian, 48 px de altura |
| Botão fantasma | borda `--line-strong`, vira Warm White no hover |
| Botão sinal (âmbar) | só para ação de drop |
| Chip | pílula com borda; selecionado = preenchido em Warm White |
| Peça do catálogo | imagem 4:5 sobre grafite, sem borda de cartão; o cartão inteiro é o link; favorito por cima |
| Opção do montador | linha com miniatura; selecionada = borda âmbar |
| Hotspot | ponto com anel; etiqueta com número em mono; nos capítulos de especificação, o valor aparece sempre |
| Formulário | rótulo visível, erro abaixo do campo, aviso honesto quando não há endpoint |
| Toast | um aviso por vez, embaixo, some em 2,6 s |

## Layout

- Container de 1360 px, margem fluida (`--gutter`), seções com `--section-y`.
- Filme: palco fixo com painel de texto à esquerda ou à direita (véu escuro atrás do texto). O produto ocupa o lado oposto. No celular, o produto fica em cima e o texto embaixo.
- Trilho de capítulos no rodapé do palco: 01 Teclado, 02 Headset, 03 Cadeira, 04 Setup. Cada grupo tem um traço por capítulo.

## Movimento

- Interface: 150, 200 e 300 ms, com `ease-out` na entrada e `ease-in` na saída; apenas `transform` e `opacity`.
- Revelação de seção: uma vez, 600 ms.
- Filme: ligado ao scroll (sem loop automático); amortecimento no Rig.
- `prefers-reduced-motion`: versão estática sem canvas; revelações desligadas.
