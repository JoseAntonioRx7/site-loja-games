# Documentação técnica — Model Gaming

## Stack

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Base | React 19, TypeScript estrito, Vite 8 | Mesmo padrão dos outros sites modelo |
| 3D | three 0.187, @react-three/fiber 9, @react-three/drei 10 | Um único canvas persistente para o filme |
| Scroll | GSAP + ScrollTrigger (scrub), Lenis | Timeline reversível ligada à rolagem |
| Modelos | Procedurais em three (teclado, headset, mouse, acessórios); Blender 5.3 headless para cadeira e figura | Sem modelos comerciais; partes nomeadas e substituíveis |
| Testes | Playwright com o Microsoft Edge instalado | Capturas em resolução real |

**Motion (Framer Motion) não foi adicionado.** O GSAP já cobre o filme e as transições ligadas ao scroll; as micro-animações da interface (hover, toast, revelação) são CSS com tokens de 150/200/300 ms. Uma segunda biblioteca de animação só duplicaria peso e regras.

**Skills.** A skill `frontend-design` foi usada na direção visual. As skills da Vercel (`react-best-practices`, `web-design-guidelines`, `composition-patterns`) e `webapp-testing` citadas no briefing **não estão instaladas** neste ambiente e não foram usadas. Os testes foram feitos com scripts Playwright próprios (ver "Testes").

## Estrutura

```
src/
  config/site.ts            marca, canais, endpoints, redes
  data/                     products, drops, finishes, experience (textos e hotspots do filme)
  animations/timelines/     experienceTimeline.ts: planos de câmera e estados do filme
  three/
    keyboard/ headset/ mouse/ accessories/   modelos procedurais
    chair/Chair.tsx         carrega public/models/chair.glb e troca materiais por nome
    desk/Desk.tsx           mesa do setup final (com o mouse)
    scenes/ExperienceScene.tsx   canvas único, Rig (câmera, produtos, luzes, névoa)
    core/                   palco, ambiente, âncoras de hotspots, texturas normais
  components/
    experience/             Experience (scroll + painéis), Hotspots, versão estática
    home/                   Collection, Drops, SetupBuilder, Philosophy, Community
    shop/                   ProductTile, FavButton, ProductViewer (3D sob demanda)
    ui/ layout/             formulários, contagem, toast, cabeçalho, rodapé
  pages/                    Home, Loja, Produto, Sacola, Favoritos, Políticas, 404
  state/                    acabamento escolhido, sacola/favoritos (localStorage), toast
  render/RenderStudio.tsx   estúdio de captura (?render=lab&p=kb|hs|ch|ms|pad|cable|caps|stand)
blender/                    build_chair.py (cadeira + figura), human_sdf.py (campo de distância)
scripts/                    capture-posters.mjs, build-models.mjs
```

## O filme

- Um estado mutável (`ExpState`: câmera, rotações, explosões, montagem do headset, figura, ajustes da cadeira, mesa) é animado por uma timeline GSAP pausada. O ScrollTrigger controla a timeline com `scrub`.
- O `Rig` (useFrame, prioridade −1) amortece o estado, posiciona câmera e produtos e alimenta os *drivers* de cada modelo. Depois projeta as âncoras dos hotspots para a tela.
- Cada capítulo é um *beat*: plano de câmera em órbita (sujeito, azimute, elevação, distância, deslocamento na tela) mais os valores que mudam. Na troca de produto, a câmera viaja por mais tempo.
- Sequência: teclado (desmonta em camadas, da keycap ao gabinete) → headset suspenso (desmonta ao longo do eixo do ouvido) → o headset voa até a cabeça da figura sentada → a figura se dissolve e o headset sobe → a cadeira desmonta → ajustes reais (reclinação, altura do pistão, braços em altura e profundidade) → setup final com mesa, teclado, mouse e a figura de volta.
- Tudo é reversível: rolar para cima remonta as peças.
- Montagem progressiva: o teclado entra primeiro; o headset entra ao chegar ao capítulo dele (ou 2,5 s depois da abertura); cadeira e mesa entram a partir do capítulo do headset. O GLB da cadeira é pré-carregado nesse momento.

### Hotspots

`three/core/anchors.ts` registra pontos em objetos nomeados. A cada frame eles são projetados para a tela. A camada DOM (`Hotspots.tsx`) move os marcadores via `transform` em `requestAnimationFrame`, sem re-render do React. Nos capítulos de especificação, os valores vêm de `products.ts` (`specOf`). No celular, capítulos com mais de cinco peças mostram só o número; o nome aparece ao tocar.

## Modelos 3D

- **Teclado** (`three/keyboard`): 82 keycaps esculpidas por fileira (loft com concavidade), legendas em textura, switches, plate, gaxetas, PCB, espumas, gabinete e parafusos. As teclas respondem a hover, clique e ao teclado físico.
- **Headset** (`three/headset`): arco, suspensão, garfos, conchas, driver, tela acústica, defletor, almofadas e microfone. Driver `wear` abre as conchas para vestir a figura.
- **Cadeira e figura** (`blender/build_chair.py`): superfícies com Solidify e Subsurf, UVs por projeção, materiais nomeados. A figura é um manequim estilizado, gerado por campo de distância (cones arredondados e elipsoides com união suave) e malha por *surface nets*. Exportada com Draco: cerca de 158 mil triângulos, 576 KB. O decodificador Draco é servido localmente (`public/draco/`).
- **Mouse e acessórios**: procedurais. A casca do mouse é uma esfera deformada por funções analíticas; as divisões dos botões seguem a mesma superfície.

Os modelos são simplificados e estilizados: representam a categoria e não são produtos oficiais.

## Desempenho e acessibilidade

- three, React e GSAP ficam em chunks separados; páginas, estúdio de captura e visualizador 3D são carregados sob demanda.
- Qualidade adaptativa (`utils/device.ts`): o reflexo no chão e a resolução mais alta só entram em máquinas capazes.
- Geometrias, materiais e texturas são liberados com `dispose` ao desmontar.
- Sem WebGL ou com `prefers-reduced-motion`: versão estática com imagens geradas dos próprios modelos e textos sem instruções de interação (`staticText`). `?motion=full` força o 3D.
- Foco visível em âmbar, link para pular ao conteúdo, rótulos em todos os campos, erros ligados aos campos (`aria-describedby`), toast em `role="status"`.

## Testes

Feitos com Playwright e o Edge instalado, em resolução real:

- Filme: 13 capítulos em 1440×900, 1280×720, 820×1180 e 390×844, mais quadros no meio das transições. Sem erros no console.
- Loja: catálogo, filtro por categoria e disponibilidade, busca sem acento, ordenação, estado vazio.
- Produto: troca de acabamento, quantidade, sacola, favoritos, visualizador 3D (teclado, headset, cadeira, mouse).
- Sacola: quantidade, remoção, total, estado vazio, aviso de canal não configurado.
- Formulários com dados de teste (`teste@exemplo.com`): erros de validação e aviso de endpoint não configurado.
- Montador de setup: total e adição de cinco peças à sacola.
- Build de produção em 4177 e versão com movimento reduzido (sem canvas, sem rolagem horizontal).
