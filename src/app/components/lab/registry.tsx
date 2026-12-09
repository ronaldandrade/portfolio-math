import type { ComponentType, ReactNode } from "react";
import AgentLoopLab from "./AgentLoopLab";
import AttentionLab from "./AttentionLab";
import BackpropLab from "./BackpropLab";
import CameraLab from "./CameraLab";
import ConvolutionLab from "./ConvolutionLab";
import DecisionTreeLab from "./DecisionTreeLab";
import DiffusionLab from "./DiffusionLab";
import GradientLab from "./GradientLab";
import IouLab from "./IouLab";
import KMeansLab from "./KMeansLab";
import LinearRegressionLab from "./LinearRegressionLab";
import McpLab from "./McpLab";
import NeuralLab from "./NeuralLab";
import PcaLab from "./PcaLab";
import RagLab from "./RagLab";

export type TrilhaId = "ml" | "dl" | "visao" | "agentes";

export type EtapaId =
  | "regressao"
  | "arvores"
  | "agrupamento"
  | "backprop"
  | "atencao"
  | "geracao"
  | "captura"
  | "filtros"
  | "representacao"
  | "aprendizado"
  | "deteccao"
  | "ciclo"
  | "recuperacao"
  | "protocolo";

export interface Trilha {
  id: TrilhaId;
  ancora: string;
  nome: string;
  titulo: string;
  resumo: string;
}

/** Etapa dentro de uma trilha do laboratório. */
export interface Etapa {
  id: EtapaId;
  trilha: TrilhaId;
  nome: string;
  resumo: string;
  /** Slugs de artigos do blog que cobrem a teoria desta etapa. */
  posts: string[];
}

/** Experimento interativo do laboratório. */
export interface Experimento {
  slug: string;
  etapa: EtapaId;
  titulo: string;
  /** Pergunta que o experimento responde. */
  pergunta: string;
  resumo: string;
  intro: ReactNode;
  Componente: ComponentType;
}

export const TRILHAS: Trilha[] = [
  {
    id: "ml",
    ancora: "ml",
    nome: "Machine Learning",
    titulo: "Os primeiros algoritmos de ML",
    resumo:
      "O ponto de partida antes das redes profundas: prever um número com uma reta, classificar com cortes ortogonais e encontrar grupos em dados sem rótulo.",
  },
  {
    id: "dl",
    ancora: "deep-learning",
    nome: "Deep Learning",
    titulo: "Como redes profundas aprendem e geram",
    resumo:
      "Os três mecanismos que sustentam as arquiteturas modernas: propagação do erro pela regra da cadeia, autoatenção em Transformers e geração por Difusão e Flow Matching.",
  },
  {
    id: "visao",
    ancora: "caminho",
    nome: "Visão computacional",
    titulo: "O caminho de uma imagem",
    resumo:
      "Da lente à decisão, uma imagem passa por cinco etapas. O laboratório segue essa ordem: em cada etapa há experimentos para mexer e artigos do blog com a teoria.",
  },
  {
    id: "agentes",
    ancora: "agentes",
    nome: "Agentes de IA",
    titulo: "Como um agente trabalha",
    resumo:
      "Como modelos de linguagem operam em ciclo com ferramentas, consultam bases externas (RAG) e conversam com sistemas via MCP.",
  },
];

/** Para incluir uma etapa nova, acrescente aqui; a ordem é a de leitura em cada trilha. */
export const ETAPAS: Etapa[] = [
  {
    id: "regressao",
    trilha: "ml",
    nome: "Regressão",
    resumo: "Ajustar uma reta minimizando os erros ao quadrado.",
    posts: ["fundamentos_machine_learning"],
  },
  {
    id: "arvores",
    trilha: "ml",
    nome: "Árvores de decisão",
    resumo: "Dividir o espaço em regiões puras com entropia ou Gini.",
    posts: ["decisiontree", "fundamentos_machine_learning"],
  },
  {
    id: "agrupamento",
    trilha: "ml",
    nome: "Agrupamento",
    resumo: "Descobrir estrutura em dados sem rótulos por distância.",
    posts: ["fundamentos_machine_learning"],
  },
  {
    id: "backprop",
    trilha: "dl",
    nome: "Backpropagation",
    resumo: "Propaga derivadas locais da perda até cada peso pela regra da cadeia.",
    posts: ["redes_neurais_profundas", "calculo_deep_learning"],
  },
  {
    id: "atencao",
    trilha: "dl",
    nome: "Autoatenção",
    resumo: "Cada token pondera o contexto inteiro via produto escalar QKᵀ e softmax.",
    posts: ["como_ia_cria_imagens_e_videos", "algebralinear"],
  },
  {
    id: "geracao",
    trilha: "dl",
    nome: "Modelos generativos",
    resumo: "Transformar ruído gaussiano em estrutura por caminhos curvos ou retos.",
    posts: ["como_ia_cria_imagens_e_videos"],
  },
  {
    id: "captura",
    trilha: "visao",
    nome: "Captura",
    resumo: "A luz vira uma grade de inteiros.",
    posts: [],
  },
  {
    id: "filtros",
    trilha: "visao",
    nome: "Filtros",
    resumo: "Janelas pequenas realçam bordas e texturas.",
    posts: ["calculo_deep_learning"],
  },
  {
    id: "representacao",
    trilha: "visao",
    nome: "Representação",
    resumo: "Muitos números viram poucos, sem perder o essencial.",
    posts: ["pca_reducao_dimensionalidade", "algebralinear"],
  },
  {
    id: "aprendizado",
    trilha: "visao",
    nome: "Aprendizado",
    resumo: "Os pesos são ajustados descendo o gradiente da perda.",
    posts: ["redes_neurais_profundas", "calculo_deep_learning"],
  },
  {
    id: "deteccao",
    trilha: "visao",
    nome: "Detecção",
    resumo: "A rede diz o que há na imagem e onde.",
    posts: [
      "reconhecimento_objetos_yolo",
      "benchmark_detectores_objetos",
      "contagem_carros_visao_computacional",
    ],
  },
  {
    id: "ciclo",
    trilha: "agentes",
    nome: "Ciclo do agente",
    resumo: "Planejar, chamar ferramenta, observar a saída real e decidir a próxima volta.",
    posts: ["agentes_e_skills_na_pratica", "token_widget_produtividade"],
  },
  {
    id: "recuperacao",
    trilha: "agentes",
    nome: "Recuperação (RAG)",
    resumo: "Encontrar trechos relevantes por similaridade vetorial antes de gerar a resposta.",
    posts: ["algebralinear"],
  },
  {
    id: "protocolo",
    trilha: "agentes",
    nome: "Protocolo (MCP)",
    resumo: "Um contrato único para conectar agentes a arquivos, bancos e APIs sem cola sob medida.",
    posts: ["agentes_e_skills_na_pratica"],
  },
];

/** Para publicar um experimento novo, acrescente aqui; a ordem é a de leitura. */
export const EXPERIMENTOS: Experimento[] = [
  {
    slug: "regressao-linear",
    etapa: "regressao",
    titulo: "Regressão linear",
    pergunta: "Como uma reta aprende a prever um número?",
    resumo: "Adicione ou arraste pontos, veja os quadrados dos resíduos e compare com mínimos quadrados.",
    Componente: LinearRegressionLab,
    intro: (
      <>
        <p>
          O primeiro algoritmo supervisionado de quase todo curso de ML cabe numa equação de reta:{" "}
          <span className="lab-mono text-foreground">ŷ = wx + b</span>. O treino consiste em
          escolher <span className="lab-mono text-foreground">w</span> e{" "}
          <span className="lab-mono text-foreground">b</span> que tornam a soma das áreas dos
          quadrados de erro a menor possível.
        </p>
        <p>
          Arraste qualquer ponto, mexa nos sliders manualmente ou plante um outlier para sentir na
          pele como o erro quadrático reage a pontos fora da curva.
        </p>
      </>
    ),
  },
  {
    slug: "arvore-decisao",
    etapa: "arvores",
    titulo: "Árvore de decisão",
    pergunta: "Como uma árvore divide o espaço em perguntas simples?",
    resumo: "Treine uma CART em 2D por Entropia ou Gini e veja o overfitting crescer com a profundidade.",
    Componente: DecisionTreeLab,
    intro: (
      <>
        <p>
          Em vez de traçar uma única fronteira global, uma árvore faz perguntas sequenciais do tipo{" "}
          <span className="lab-mono text-foreground">x₁ ≤ t</span>, fatiando o plano em retângulos
          cada vez mais puros segundo a entropia de Shannon ou a impureza de Gini.
        </p>
        <p>
          Aumente a profundidade <span className="lab-mono text-foreground">D</span> no conjunto
          com ruído e acompanhe a distância entre o acerto no treino e o acerto no teste.
        </p>
      </>
    ),
  },
  {
    slug: "kmeans",
    etapa: "agrupamento",
    titulo: "Agrupamento K-Means",
    pergunta: "Como encontrar grupos quando os dados não têm rótulo?",
    resumo: "Avance passo a passo entre atribuir pontos e mover centroides até a inércia convergir.",
    Componente: KMeansLab,
    intro: (
      <>
        <p>
          No aprendizado não supervisionado não existe gabarito. O K-Means tenta organizar os
          pontos em <span className="lab-mono text-foreground">K</span> grupos alternando duas
          regras simples: ligar cada ponto ao centroide mais próximo e mover cada centroide para a
          média do seu grupo.
        </p>
        <p>
          Observe a inércia cair a cada passo e teste novas inicializações para ver como o ponto de
          partida pode mudar o resultado final.
        </p>
      </>
    ),
  },
  {
    slug: "backpropagation",
    etapa: "backprop",
    titulo: "Backpropagation e ativação",
    pergunta: "Como o erro volta pelas camadas para corrigir cada peso?",
    resumo: "Inspecione forward, backward, regra da cadeia e saturação da Sigmoide vs. ReLU passo a passo.",
    Componente: BackpropLab,
    intro: (
      <>
        <p>
          Uma rede neural aprende medindo o erro na saída e enviando esse sinal de volta camada por
          camada pela regra da cadeia. Cada peso recebe uma parcela proporcional à derivada local
          do caminho até a perda.
        </p>
        <p>
          Compare Sigmoide, Tanh e ReLU — e clique em testar saturação para ver o gradiente quase
          sumir antes de chegar ao peso <span className="lab-mono text-foreground">w₁</span>.
        </p>
      </>
    ),
  },
  {
    slug: "atencao",
    etapa: "atencao",
    titulo: "Autoatenção (Transformers)",
    pergunta: "Como um Transformer decide quais tokens importam entre si?",
    resumo: "Explore arcos de atenção, a matriz QKᵀ/√dₖ, temperatura e a máscara causal dos LLMs.",
    Componente: AttentionLab,
    intro: (
      <>
        <p>
          No bloco de autoatenção, cada token gera uma consulta (Query) e compara seu produto
          escalar com as chaves (Keys) de toda a frase. O softmax transforma esses scores em pesos
          que somam 100%.
        </p>
        <p>
          Troque entre atenção bidirecional (encoder) e máscara causal (decoder) e clique nos
          tokens para ver como pronomes e palavras ambíguas puxam contexto.
        </p>
      </>
    ),
  },
  {
    slug: "difusao",
    etapa: "geracao",
    titulo: "Difusão vs. Flow Matching",
    pergunta: "Como um modelo transforma ruído puro em estrutura?",
    resumo: "Compare trajetórias curvas (difusão) e retas (Flow Matching) variando os passos de amostragem N.",
    Componente: DiffusionLab,
    intro: (
      <>
        <p>
          Modelos generativos modernos aprendem a reverter a corrupção de dados em ruído gaussiano.
          Na difusão clássica, o caminho do ruído ao dado faz curva; no Flow Matching, a rede
          aprende a seguir linhas retas com velocidade constante.
        </p>
        <p>
          Mantenha <span className="lab-mono text-foreground">N = 4</span> passos e alterne entre
          os dois métodos para ver por que trajetórias retas suportam passos largos sem distorcer a
          forma final.
        </p>
      </>
    ),
  },
  {
    slug: "pixels",
    etapa: "captura",
    titulo: "Da luz ao número",
    pergunta: "O que o computador recebe de uma câmera?",
    resumo: "Amostragem, quantização e o mosaico de Bayer, com a sua própria câmera se quiser.",
    Componente: CameraLab,
    intro: (
      <>
        <p>
          Uma câmera não guarda a cena. Ela divide a luz numa grade de fotossítios, mede a
          intensidade em cada um e arredonda a medida para um inteiro. O que chega ao seu programa
          é só essa tabela de inteiros.
        </p>
        <p>
          Reduza a resolução até o piso xadrez virar um borrão e os bits até o céu virar faixas.
          Dá para apontar a sua câmera também; a imagem não sai do navegador.
        </p>
      </>
    ),
  },
  {
    slug: "convolucao",
    etapa: "filtros",
    titulo: "Convolução",
    pergunta: "Como ele encontra bordas?",
    resumo: "Um kernel 3 × 3 editável desliza sobre a imagem e mostra a conta de cada pixel.",
    Componente: ConvolutionLab,
    intro: (
      <>
        <p>
          O primeiro passo de uma rede convolucional é este: uma janela pequena percorre a imagem
          e, em cada posição, multiplica os pixels pelos pesos do kernel e soma. Pesos diferentes
          detectam coisas diferentes.
        </p>
        <p>
          Compare Sobel X e Sobel Y nas bordas da casa, depois edite os pesos à mão. Numa CNN esses
          nove números são aprendidos, não escolhidos.
        </p>
      </>
    ),
  },
  {
    slug: "pca",
    etapa: "representacao",
    titulo: "Componentes principais",
    pergunta: "Como resumir muitos números em poucos?",
    resumo: "Arraste os pontos e veja os autovetores da covariância girarem.",
    Componente: PcaLab,
    intro: (
      <>
        <p>
          O PCA encontra a direção em que os dados mais variam (PC1) e a direção perpendicular a
          ela (PC2). São os autovetores da matriz de covariância, e os autovalores dizem quanta
          variância cada um carrega.
        </p>
        <p>
          Projetar os pontos no PC1 é reduzir de duas dimensões para uma perdendo o mínimo
          possível. Com imagens a ideia é a mesma, só que em milhares de dimensões.
        </p>
      </>
    ),
  },
  {
    slug: "gradiente",
    etapa: "aprendizado",
    titulo: "Descida de gradiente",
    pergunta: "Como os pesos são ajustados?",
    resumo: "GD, momento e Adam numa superfície 2D; clique para escolher a partida.",
    Componente: GradientLab,
    intro: (
      <>
        <p>
          Treinar um modelo é procurar o ponto mais baixo de uma função. O gradiente aponta para
          onde ela mais cresce; andando no sentido contrário, com passo η, a perda cai.
        </p>
        <p>
          O tamanho do passo decide tudo: pequeno demais e a descida não chega, grande demais e ela
          salta para fora do vale.
        </p>
      </>
    ),
  },
  {
    slug: "rede-neural",
    etapa: "aprendizado",
    titulo: "Rede neural ao vivo",
    pergunta: "Como uma rede aprende uma fronteira?",
    resumo: "Uma MLP treina no navegador enquanto a fronteira de decisão se forma.",
    Componente: NeuralLab,
    intro: (
      <>
        <p>
          Uma rede pequena aprende a separar duas classes de pontos no plano. O treino roda aqui
          mesmo, em lote completo com Adam, e o fundo do gráfico mostra o que a rede prevê para
          cada posição.
        </p>
        <p>
          Mude a arquitetura e observe quando a rede tem capacidade para dobrar a fronteira e
          quando não tem.
        </p>
      </>
    ),
  },
  {
    slug: "iou",
    etapa: "deteccao",
    titulo: "Interseção sobre união",
    pergunta: "Quando uma detecção conta como acerto?",
    resumo: "Mova a caixa prevista sobre a anotada e acompanhe a IoU e o veredito.",
    Componente: IouLab,
    intro: (
      <>
        <p>
          Um detector devolve caixas. Para saber se uma caixa está certa, compara-se com a caixa
          anotada por uma pessoa: a área em comum dividida pela área total coberta pelas duas.
        </p>
        <p>
          Essa única razão está por trás do mAP, da supressão de não máximos e do casamento de
          caixas durante o treino.
        </p>
      </>
    ),
  },
  {
    slug: "ciclo-agente",
    etapa: "ciclo",
    titulo: "Ciclo de um agente",
    pergunta: "Como um agente decide, usa ferramentas e sabe parar?",
    resumo: "Acompanhe o loop pensar → agir → observar → decidir, o crescimento do contexto e a trava max_steps.",
    Componente: AgentLoopLab,
    intro: (
      <>
        <p>
          Um chat comum gera uma resposta de uma vez só. Um agente roda em ciclo: lê o estado
          atual, chama uma ferramenta real (terminal, arquivos, API), lê o que o ambiente devolveu
          e decide se precisa de outra volta.
        </p>
        <p>
          Avance passo a passo nos três cenários e observe por que travas determinísticas e um
          limite de passos (<span className="lab-mono text-foreground">max_steps</span>) evitam
          loops infinitos e estouro de contexto.
        </p>
      </>
    ),
  },
  {
    slug: "rag",
    etapa: "recuperacao",
    titulo: "RAG na prática",
    pergunta: "Como o modelo consulta documentos fora do treino?",
    resumo: "Arraste a consulta no espaço vetorial 2D, ajuste Top-K e limiar τ e veja o prompt aumentado mudar.",
    Componente: RagLab,
    intro: (
      <>
        <p>
          Na geração aumentada por recuperação (RAG), os documentos são quebrados em trechos
          (chunks) e convertidos em vetores numéricos. Quando chega uma pergunta, ela vira vetor no
          mesmo espaço e busca os trechos com menor ângulo.
        </p>
        <p>
          Teste as perguntas ou arraste <span className="lab-mono text-foreground">q</span> no
          círculo unitário — inclusive para a região fora da base — para ver o papel do limiar de
          corte contra alucinações.
        </p>
      </>
    ),
  },
  {
    slug: "mcp",
    etapa: "protocolo",
    titulo: "Protocolo MCP",
    pergunta: "Como um agente fala com várias ferramentas sem código sob medida?",
    resumo: "Inspecione o fluxo JSON-RPC 2.0 (Tools, Resources e Prompts) e compare N×M com N+M.",
    Componente: McpLab,
    intro: (
      <>
        <p>
          O Model Context Protocol (MCP) define uma interface padronizada entre o Host onde o
          agente roda e servidores externos que expõem arquivos, bancos de dados ou APIs.
        </p>
        <p>
          Alterne entre o fluxo JSON-RPC passo a passo e o gráfico de topologia para ver na prática
          como um protocolo comum substitui <span className="lab-mono text-foreground">N × M</span>{" "}
          conectores por <span className="lab-mono text-foreground">N + M</span>.
        </p>
      </>
    ),
  },
];

/** Etapas pertencentes a uma trilha, na ordem de leitura. */
export function etapasDa(trilha: TrilhaId): Etapa[] {
  return ETAPAS.filter((e) => e.trilha === trilha);
}

/** Experimentos de uma etapa, na ordem de leitura. */
export function experimentosDa(etapa: EtapaId): Experimento[] {
  return EXPERIMENTOS.filter((e) => e.etapa === etapa);
}

/** Trilha dona de uma etapa. */
export function trilhaDe(etapaId: EtapaId): Trilha {
  const etapa = ETAPAS.find((e) => e.id === etapaId)!;
  return TRILHAS.find((t) => t.id === etapa.trilha)!;
}

/** Pictograma de um experimento (64 × 64, traço na cor do texto). */
export function Glifo({ slug, className = "" }: { slug: string; className?: string }) {
  const comum = {
    viewBox: "0 0 64 64",
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.5,
    "aria-hidden": true,
  } as const;
  switch (slug) {
    case "regressao-linear":
      return (
        <svg {...comum}>
          <path d="M8 52L56 14" />
          <rect x="20" y="32" width="10" height="10" fill="currentColor" fillOpacity="0.2" strokeWidth="1.5" />
          <rect x="38" y="28" width="9" height="9" fill="currentColor" fillOpacity="0.2" strokeWidth="1.5" />
          {[
            [14, 48],
            [20, 32],
            [32, 34],
            [38, 37],
            [48, 18],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="currentColor" stroke="none" />
          ))}
        </svg>
      );
    case "arvore-decisao":
      return (
        <svg {...comum}>
          <path d="M32 18L18 34M32 18L46 34M18 42L12 52M18 42L24 52M46 42L40 52M46 42L52 52" strokeWidth="1.8" />
          <rect x="23" y="8" width="18" height="10" />
          <rect x="10" y="34" width="16" height="8" />
          <rect x="38" y="34" width="16" height="8" />
          <circle cx="12" cy="54" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="24" cy="54" r="3.5" fill="currentColor" fillOpacity="0.35" stroke="none" />
          <circle cx="40" cy="54" r="3.5" fill="currentColor" fillOpacity="0.35" stroke="none" />
          <circle cx="52" cy="54" r="3.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "kmeans":
      return (
        <svg {...comum}>
          <path d="M32 8v26M32 34L10 52M32 34L54 52" strokeDasharray="4 4" strokeWidth="1.6" />
          <rect x="15" y="17" width="8" height="8" fill="currentColor" fillOpacity="0.25" />
          <rect x="41" y="17" width="8" height="8" fill="currentColor" fillOpacity="0.25" />
          <rect x="28" y="44" width="8" height="8" fill="currentColor" fillOpacity="0.25" />
          {[
            [11, 28],
            [24, 13],
            [44, 11],
            [53, 27],
            [23, 53],
            [41, 52],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="currentColor" stroke="none" />
          ))}
        </svg>
      );
    case "backpropagation":
      return (
        <svg {...comum}>
          <rect x="6" y="20" width="12" height="24" />
          <rect x="26" y="20" width="12" height="24" fill="currentColor" fillOpacity="0.18" />
          <rect x="46" y="20" width="12" height="24" />
          <path d="M18 27h8M38 27h8M41 23l5 4-5 4" strokeWidth="2" />
          <path d="M46 39h-8M26 39h-8M23 35l-5 4 5 4" strokeDasharray="3 2" strokeWidth="2" />
        </svg>
      );
    case "atencao":
      return (
        <svg {...comum}>
          <path d="M14 22Q32 4 50 22" strokeWidth="2.2" />
          <path d="M14 22Q23 12 32 22" strokeWidth="1.6" strokeOpacity="0.6" />
          <rect x="10" y="26" width="44" height="30" />
          <path d="M24 26v30M39 26v30M10 36h44M10 46h44" strokeWidth="1.4" />
          <rect x="39" y="26" width="15" height="10" fill="currentColor" stroke="none" />
          <rect x="24" y="36" width="15" height="10" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <rect x="10" y="46" width="14" height="10" fill="currentColor" fillOpacity="0.25" stroke="none" />
        </svg>
      );
    case "difusao":
      return (
        <svg {...comum}>
          <circle cx="44" cy="32" r="13" />
          <path d="M12 16l22 7M10 32h21M14 48l20-7" strokeWidth="1.8" strokeDasharray="3 3" />
          {[
            [11, 16],
            [9, 32],
            [13, 48],
            [18, 24],
            [17, 40],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="currentColor" stroke="none" />
          ))}
        </svg>
      );
    case "pixels":
      return (
        <svg {...comum}>
          <rect x="8" y="8" width="48" height="48" />
          <path d="M24 8v48M40 8v48M8 24h48M8 40h48" />
          <rect x="24" y="24" width="16" height="16" fill="currentColor" />
          <rect x="40" y="8" width="16" height="16" fill="currentColor" fillOpacity="0.35" stroke="none" />
        </svg>
      );
    case "convolucao":
      return (
        <svg {...comum}>
          <rect x="6" y="14" width="36" height="36" />
          <path d="M18 14v36M30 14v36M6 26h36M6 38h36" />
          <path d="M46 32h12M52 26l6 6-6 6" />
        </svg>
      );
    case "pca":
      return (
        <svg {...comum}>
          <path d="M8 54L56 10" />
          <path d="M24 22l14 16" strokeDasharray="3 4" />
          {[
            [14, 44],
            [22, 42],
            [26, 32],
            [36, 30],
            [40, 20],
            [48, 22],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="currentColor" stroke="none" />
          ))}
        </svg>
      );
    case "gradiente":
      return (
        <svg {...comum}>
          <ellipse cx="32" cy="34" rx="26" ry="18" />
          <ellipse cx="32" cy="34" rx="16" ry="10" />
          <ellipse cx="32" cy="34" rx="6" ry="3.5" />
          <path d="M8 12l10 14 8 2 6 6" />
        </svg>
      );
    case "rede-neural":
      return (
        <svg {...comum}>
          <path d="M12 20l20-8M12 20l20 20M12 44l20-32M12 44l20-4M32 12l20 20M32 40l20-8M32 52l20-20M12 44l20 8M12 20l20 32" strokeWidth="1.2" />
          {[
            [12, 20],
            [12, 44],
            [32, 12],
            [32, 40],
            [32, 52],
            [52, 32],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="hsl(var(--card))" />
          ))}
        </svg>
      );
    case "ciclo-agente":
      return (
        <svg {...comum}>
          <rect x="8" y="8" width="18" height="14" />
          <rect x="38" y="8" width="18" height="14" />
          <rect x="38" y="42" width="18" height="14" />
          <rect x="8" y="42" width="18" height="14" fill="currentColor" fillOpacity="0.2" />
          <path d="M26 15h12M47 22v20M38 49H26M17 42V22" />
          <path d="M33 11l5 4-5 4" />
          <path d="M13 27l4-5 4 5" />
        </svg>
      );
    case "rag":
      return (
        <svg {...comum}>
          <circle cx="32" cy="32" r="22" strokeDasharray="4 4" strokeWidth="1.6" />
          <path d="M32 32L50 18" />
          <path d="M32 32L48 26" strokeWidth="1.6" />
          <path d="M32 32L14 42" strokeOpacity="0.4" strokeWidth="1.6" />
          <circle cx="50" cy="18" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="48" cy="26" r="3" fill="currentColor" stroke="none" />
          <circle cx="14" cy="42" r="2.5" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <circle cx="32" cy="32" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "mcp":
      return (
        <svg {...comum}>
          <rect x="27" y="10" width="10" height="44" fill="currentColor" fillOpacity="0.18" />
          <rect x="6" y="14" width="12" height="12" />
          <rect x="6" y="38" width="12" height="12" />
          <rect x="46" y="10" width="12" height="10" />
          <rect x="46" y="27" width="12" height="10" />
          <rect x="46" y="44" width="12" height="10" />
          <path d="M18 20h9M18 44h9M37 15h9M37 32h9M37 49h9" />
        </svg>
      );
    default:
      return (
        <svg {...comum}>
          <rect x="8" y="18" width="34" height="34" />
          <rect x="24" y="10" width="32" height="30" strokeDasharray="5 4" />
          <rect x="24" y="18" width="18" height="22" fill="currentColor" fillOpacity="0.3" stroke="none" />
        </svg>
      );
  }
}
