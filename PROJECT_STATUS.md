# Status — Model Gaming

Entregue em 17/12/2026.

## Pronto

- Filme 3D com 13 capítulos: teclado, headset e cadeira com apresentação, detalhes, mecanismo desmontável e especificações, mais o setup final. Reversível e contínuo entre produtos.
- Interações: girar o produto em foco (arrastar), hover e clique nas teclas, teclado físico espelhado no 3D, troca de acabamento em tempo real, hotspots com estado de hover e seleção.
- Cadeira com figura adulta sentada (manequim estilizado), que se dissolve para mostrar a estrutura. Só ajustes reais são animados: reclinação, pistão, braços em altura e profundidade.
- Coleção, drop com contagem regressiva para data configurada, montador de setup, filosofia e comunidade.
- Loja com busca, filtros e ordenação; página de produto com galeria e visualizador 3D sob demanda; sacola com quantidade e remoção; favoritos; políticas; 404.
- Imagens de produto e quadros da versão estática gerados dos próprios modelos 3D.
- Testado em 1440×900, 1280×720, 820×1180 e 390×844, no build de produção e com movimento reduzido.

## Limitações conhecidas

- A figura humana é estilizada (manequim), não fotorrealista.
- Os modelos são simplificados; não representam produtos comerciais existentes.
- Formulários e envio do pedido dependem de configuração (`src/config/site.ts`). Sem ela, avisam que nada foi enviado.
- Sacola e favoritos ficam no `localStorage` do navegador, sem conta.
- As skills da Vercel e `webapp-testing` citadas no briefing não estavam instaladas; os testes foram feitos com Playwright direto.

## Próximos passos sugeridos para uma loja real

1. Preencher canais e endpoints em `src/config/site.ts`.
2. Trocar catálogo, preços e drop por dados reais.
3. Se houver modelos 3D licenciados, substituir os procedurais mantendo os nomes das partes (as âncoras e animações dependem deles).
4. Revisar as políticas com a operação da loja.
