# CLAUDE.md — modelo-gamer

Website modelo para loja de equipamentos gamer (marca fictícia Model Gaming). Leia também o `CLAUDE.md` e o `PLAYBOOK-SITES-3D.md` da pasta pai.

## Regras
- Interface em pt-BR; títulos de capítulo e seção em inglês, como no briefing.
- Marca fictícia: sem logotipos, empresas ou avaliações reais. Preços, especificações, datas e lotes são ilustrativos e assim sinalizados.
- Não inventar movimentos que a cadeira não tem. Hoje existem: reclinação, pistão e braços (altura e profundidade).
- Formulários honestos (`utils/forms.ts`) e nenhuma simulação de pagamento. A sacola termina no atendimento.
- "Desenvolvido por TIentrega." e o aviso de site demonstrativo só no rodapé.
- Âmbar só como sinal. Sem neon nem RGB.

## Onde mexer
- Planos de câmera e estados do filme: `src/animations/timelines/experienceTimeline.ts` (BEATS).
- Textos, hotspots e `staticText` da versão estática: `src/data/experience.ts`.
- Partes nomeadas e âncoras: `three/*/` (`registerAnchor`). Renomear uma parte exige atualizar âncoras e o Rig.
- Cadeira e figura: `blender/build_chair.py` → `npm run models` → `public/models/chair.glb`.
- Imagens: `npm run posters` com o dev rodando em 5177.

## Testes
- Dev em 5177, preview em 4177 (`.claude/launch.json` da pasta pai).
- O painel do app reporta "reduzir movimento": use `?motion=full`.
- Playwright com `channel: 'msedge'`. O gancho `window.__xp.chapterY(i)` leva a rolagem ao capítulo i.
- Depois de gravar arquivos no OneDrive, se o Vite servir um arquivo vazio, rode `touch` nos arquivos alterados.
