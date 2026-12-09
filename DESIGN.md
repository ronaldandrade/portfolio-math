# DESIGN.md · Rams.Log (Portfólio de Ronald Andrade)

> Se este arquivo e o código discordarem, o código vence até que a pessoa decida. Registre o conflito em Open questions.

## Product
Portfólio pessoal e vitrine técnica de Ronald Andrade — profissional em transição para Data Science, Inteligência Artificial e Visão Computacional, com base forte em matemática e computação. O site reúne portfólio (nova Home `/`), artigos técnicos (`/blog`), laboratório interativo de visão computacional (`/laboratorio`), vídeos (`/conteudos`), materiais (`/materiais`) e trajetória (`/sobre`).

- **Visitante principal da Home:** recrutadores e lideranças técnicas, acessando tanto em desktop quanto em mobile.
- **Trabalho nº 1 da Home:** permitir entender rapidamente quem é Ronald, comprovar domínio técnico por meio de projetos e demonstrações práticas, e levar ao contato.

## Audience and voice
Recrutadores (técnicos e de RH) e lideranças de engenharia/dados/IA.

- **Tom:** direto, claro e técnico sem jargão desnecessário — em primeira pessoa, focado em problemas resolvidos e prática.
- **Idioma e formatos:** Português do Brasil (`pt-BR`), datas no formato brasileiro (`06 dez 2026` ou `06/12/2026`).

## Mood
- **Palavras:** preciso / rigoroso, prático / demonstrativo, sofisticado / minimalista (com presença e personalidade — sem ficar minimalista demais ou sem graça).
- **Nunca parecer com:** portfólio "dev genérico" com fundo escuro neon, gradientes roxos/azuis ou glow/glassmorphism; nada futurístico; landing page de curso/SaaS cheia de badges e CTAs agressivos; currículo estático ou lista fria de links sem mostrar trabalho na prática; excesso de animações, 3D pesado ou efeitos que distraiam do conteúdo.

## Brand
- **Design system source:** `src/app/laboratorio/lab.css` e `src/app/laboratorio/layout.tsx` (referência principal para a nova Home), coexistindo com o sistema atual do blog em `src/app/globals.css`, `tailwind.config.ts` e `src/app/layout.tsx` (17 tokens semânticos em modo claro/escuro, `lucide-react` para ícones, 14+ componentes em `src/app/components/`).
- **Direção visual da nova Home:** aproximada da identidade de bancada técnica do Laboratório — superfícies neutras de bancada, painéis claros com bordas definidas, azul técnico como cor primária, marcas pontuais de visor (amarelo) sem exageros e cantos retos (`--radius: 0rem`) — mas com diferenciação clara para que a Home seja lida como **portfólio profissional** e não confundida com a página de experimentos do `/laboratorio`.
- **Tipografia (do Laboratório):** `Archivo` (display, `font-stretch: 112%`, bold), `IBM Plex Sans` (texto) e `IBM Plex Mono` (rótulos técnicos e números tabulares).
- **Marca / Favicon:** monograma geométrico `R.` em `src/app/icon.svg`; assinatura `Ronald — Matemática • Dados • IA` na navbar e `Rams.Log` no rodapé.
- **Foto pessoal:** ainda não há foto em `public/` (em aberto).

## References
- **Próprio `/laboratorio` do Rams.Log** — aproveitar: elemento demonstrativo/interativo sutil logo na abertura ou nos projetos, combinando rigor técnico com prática; evitar: ficar igual demais ao `/laboratorio` (confundindo portfólio com o laboratório de experimentos) ou criar interações pesadas que exijam esforço do recrutador.
- **Publicações técnicas interativas (estilo *Distill.pub* / *Bartosz Ciechanowski*)** — aproveitar: demonstração visual que comprova domínio técnico na prática; evitar: cara de "aula" ou página de curso, com blocos longos de teoria antes de mostrar quem é o autor e o que construiu.
- **Ficha técnica / design industrial (estilo *Dieter Rams / Braun*)** — aproveitar: clareza estrutural e precisão sem estética futurística; evitar: excesso de frieza ou cara de currículo estático sem personalidade.

## Constraints
- **Temas:** suportar modo claro e modo escuro (padrão claro), via `next-themes`.
- **Acessibilidade:** contraste WCAG AA e respeito rigoroso a `prefers-reduced-motion`.
- **Movimento:** animações bem contidas — apenas transições sutis de hover/foco e feedback imediato na demonstração interativa; zero scroll-jacking ou efeitos pesados.
- **Plataformas:** responsivo para desktop (recrutadores) e mobile (acesso via LinkedIn/YouTube). (assumed: breakpoints padrão do Tailwind, largura máxima 1280–1400 px)
- **Ícones:** `lucide-react` (já instalado no projeto).
- **Regra de demonstração interativa:** deve ser imediata e opcional — o recrutador entende o valor mesmo sem clicar em nada.

## Decisions log
- 2026-12-06 — Briefing inicial criado via `craft-setup` — define público (recrutadores e lideranças técnicas), voz direta/prática, mood não-futurístico e base visual inspirada na bancada técnica do Laboratório antes de desenhar a nova Home.
- 2026-12-06 — Home de portfólio isolada sob `.home-bench` (`src/app/home.css`) aplicada também a `Navbar` e `Footer` apenas em `/` — garante continuidade visual da bancada técnica sem alterar o tema papel quente + verde-musgo do `/blog` e `/sobre`.
- 2026-12-06 — Escopo enxuto em 2 blocos (Abertura tipográfica + Ficha técnica com visor; Projetos em destaque com 2 estudos reais de Visão Computacional) — prioriza leitura rápida por recrutadores e mantém a Home claramente distinta da estrutura didática do `/laboratorio`.
- 2026-12-06 — Hero sem demonstração pesada e sem foto por enquanto; interatividade leve e opcional nos painéis de evidência dos projetos (Fronteira/Tabela FP16↔FP32 no Benchmark e Geometria/Rajadas na Contagem) — entrega valor imediato sem exigir clique e mantém altura fixa (zero layout shift).
- 2026-12-06 — Ação primária única na tela (`Conversar no LinkedIn`) acompanhada de cópia de email com largura fixa (`mendoncapy@gmail.com`) — evita competição visual entre CTAs e respeita estabilidade de layout.
- 2026-12-06 — `Navbar` ajustada para destacar `"Artigos"` apenas em `/blog` (não em `/`) e usar `resolvedTheme` no alternador claro/escuro — corrige estado ativo da Home e confiabilidade do toggle no primeiro clique.
- 2026-12-06 — Primeira dobra simplificada a pedido do autor: removidos o bloco de texto/botões do Hero e a linha `Trajetória` da Ficha técnica, mantendo apenas a Ficha técnica (`Foco`, `Formação`, `Stack` + atalhos) antes dos projetos.
- 2026-12-06 — Rams.Lab (`/laboratorio`) estruturado em múltiplas trilhas (`TRILHAS`), mantendo Visão Computacional como foco principal (Trilha 01) e adicionando a Trilha 02 **Agentes de IA** com 3 experimentos interativos (`ciclo-agente`, `rag` e `mcp`) usando o mesmo sistema visual (`shared.tsx`, `useLabPalette`, KaTeX e glifos 64×64).
- 2026-12-06 — Adicionada a trilha **Machine Learning** como Trilha 01 (ponto de entrada do Rams.Lab, antes de Visão Computacional e Agentes de IA) com 3 experimentos clássicos: `regressao-linear`, `arvore-decisao` e `kmeans`, ligados aos artigos `fundamentos_machine_learning` e `decisiontree`.
- 2026-12-08 — Adicionada a trilha **Deep Learning** como Trilha 02 (entre Machine Learning e Visão Computacional) com 3 experimentos interativos (`backpropagation`, `atencao` e `difusao`), evitando duplicar `gradiente`/`rede-neural` e conectando aos artigos `redes_neurais_profundas`, `calculo_deep_learning` e `como_ia_cria_imagens_e_videos`.

## Open questions
- Adicionar foto pessoal no Hero no futuro? (atualmente sem foto, usando composição tipográfica + ficha técnica com marcas de visor).
- Incluir links diretos de repositório GitHub por projeto em `src/lib/projects.ts` (`repoHref`) além do link do estudo completo no blog?
- Expandir a vitrine para 3 ou 4 projetos futuros (ex.: `Rams.Lab`, widget de tokens ou agente editorial) aproveitando a estrutura modular de `FEATURED_PROJECTS`?
- Conferir visualmente no navegador (1280 px, 390 px e modo escuro): o self-check automatizado via Chrome DevTools não pôde conectar porque o debug remoto não estava ativo no Chrome local.
