# Model Gaming — website modelo

Website modelo para lojas de equipamentos gamer. Marca fictícia **MODEL GAMING**, conceito *Exclusive by design. Engineered for performance.*

A página inicial é um filme 3D em tempo real guiado pelo scroll: teclado, headset e cadeira, cada um com quatro capítulos (apresentação, detalhes, mecanismo desmontável e especificações). O filme termina no setup completo. Depois dele vêm a coleção, o drop exclusivo, o montador de setup, a filosofia da marca e a comunidade. A loja tem catálogo com busca e filtros, página de produto com visualizador 3D, sacola e favoritos.

> Website modelo demonstrativo. Produtos, preços, especificações, datas de drop e benefícios são ilustrativos.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5177  (?motion=full força o 3D com "reduzir movimento" ligado)
npm run build      # gera dist/ (com 404.html para hospedagem estática)
npm run preview    # http://localhost:4177
```

Scripts opcionais:

```bash
npm run posters    # regenera public/products/*.webp e public/posters/*.webp a partir dos modelos 3D (dev rodando em 5177; usa Edge/Chrome instalado)
npm run models     # regenera public/models/chair.glb com o Blender (precisa do Blender instalado; testado no 5.3)
```

## Adaptar para uma loja

| O quê | Onde |
| --- | --- |
| Nome, conceito, canais de atendimento, endpoints dos formulários, redes sociais | `src/config/site.ts` |
| Produtos, preços, especificações, disponibilidade | `src/data/products.ts` |
| Drop: data, lote, produtos | `src/data/drops.ts` |
| Acabamentos (cores dos modelos 3D) | `src/data/finishes.ts` |
| Textos e hotspots do filme | `src/data/experience.ts` |
| Políticas | `src/pages/PoliciesPage.tsx` |

Sem endpoint configurado, os formulários validam os campos e avisam que nada foi enviado. Sem e-mail ou WhatsApp configurado, o botão de enviar o pedido da sacola fica desativado, com o aviso. Não há checkout nem simulação de pagamento.

## Documentação

- `DOCUMENTATION.md`: arquitetura, filme, modelos 3D, desempenho e testes.
- `DESIGN_SYSTEM.md`: cores, tipografia, componentes e regras de movimento.
- `PROJECT_STATUS.md`: o que está pronto, limitações e próximos passos.
- `CLAUDE.md`: regras para quem continuar o projeto com o Claude.

Desenvolvido por TIentrega.
