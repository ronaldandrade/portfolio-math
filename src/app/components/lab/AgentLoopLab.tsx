"use client";

import { useEffect, useState } from "react";
import {
  Controles,
  Formula,
  LabButton,
  Painel,
  Segmented,
  Slider,
  prefersReducedMotion,
  useLabPalette,
} from "./shared";

type CenarioId = "bug" | "checagem" | "loop";
type Fase = "pensar" | "agir" | "observar" | "decidir";

interface PassoAgente {
  volta: number;
  fase: Fase;
  titulo: string;
  ferramenta?: string;
  detalhe: string;
  saida?: string;
  erro?: boolean;
  conclui?: boolean;
  tokensDelta: number;
}

interface Cenario {
  nome: string;
  objetivo: string;
  tokensBase: number;
  passos: PassoAgente[];
}

const CENARIOS: Record<CenarioId, Cenario> = {
  bug: {
    nome: "Corrigir bug com teste",
    objetivo: "Corrigir a função lado_da_linha() que está invertendo o sentido dos veículos.",
    tokensBase: 420,
    passos: [
      {
        volta: 1,
        fase: "pensar",
        titulo: "Planeja ler o código e rodar o teste",
        detalhe: "Antes de editar, preciso inspecionar o cálculo do produto vetorial e reproduzir o erro.",
        tokensDelta: 140,
      },
      {
        volta: 1,
        fase: "agir",
        titulo: "Chama ferramenta de teste",
        ferramenta: "run_command(\"pytest tests/test_linha.py\")",
        detalhe: "Executa o teste determinístico para confirmar o sintoma real.",
        tokensDelta: 85,
      },
      {
        volta: 1,
        fase: "observar",
        titulo: "Recebe falha do terminal",
        saida: "AssertionError: esperado 'subindo', recebido 'descendo' (sinal invertido no eixo Y).",
        detalhe: "Em imagens, o eixo Y cresce para baixo; a fórmula assumia Y crescendo para cima.",
        erro: true,
        tokensDelta: 210,
      },
      {
        volta: 1,
        fase: "decidir",
        titulo: "Ainda não resolveu — abre volta 2",
        detalhe: "Causa identificada. Precisa editar o sinal e validar novamente no teste.",
        tokensDelta: 90,
      },
      {
        volta: 2,
        fase: "pensar",
        titulo: "Define ajuste mínimo na função",
        detalhe: "Inverte a subtração em lado_da_linha() preservando coordenadas relativas.",
        tokensDelta: 130,
      },
      {
        volta: 2,
        fase: "agir",
        titulo: "Edita arquivo e reexecuta pytest",
        ferramenta: "edit_file(\"contagem.py\") → run_command(\"pytest\")",
        detalhe: "Aplica o patch e roda a verificação automática.",
        tokensDelta: 120,
      },
      {
        volta: 2,
        fase: "observar",
        titulo: "Testes verdes",
        saida: "4 passed in 0.18s — sentidos 'subindo' e 'descendo' batem com o gabarito.",
        detalhe: "O ambiente confirmou a correção de forma objetiva.",
        tokensDelta: 150,
      },
      {
        volta: 2,
        fase: "decidir",
        titulo: "Critério satisfeito — encerra o ciclo",
        detalhe: "Teste passou após a edição. Devolve a resposta final ao usuário.",
        conclui: true,
        tokensDelta: 110,
      },
    ],
  },
  checagem: {
    nome: "Checar afirmação de post",
    objetivo: "Verificar se o post cita a latência correta do RF-DETR-Medium em FP16.",
    tokensBase: 380,
    passos: [
      {
        volta: 1,
        fase: "pensar",
        titulo: "Extrai a afirmação numérica do rascunho",
        detalhe: "Rascunho afirma: 'RF-DETR-Medium faz 19,4 ms em FP16'. Preciso conferir no JSON bruto.",
        tokensDelta: 125,
      },
      {
        volta: 1,
        fase: "agir",
        titulo: "Lê arquivo de resultados do benchmark",
        ferramenta: "read_file(\"resultados/rf_detr_medium_fp16.json\")",
        detalhe: "Consulta a fonte primária em vez de confiar na memória do modelo.",
        tokensDelta: 75,
      },
      {
        volta: 1,
        fase: "observar",
        titulo: "Encontra divergência nos dados",
        saida: "{\"model\": \"rf-detr-medium\", \"precision\": \"fp16\", \"median_ms\": 23.3, \"mAP\": 0.547}",
        detalhe: "19,4 ms era o RF-DETR-Small; o Medium marcou 23,3 ms.",
        erro: true,
        tokensDelta: 195,
      },
      {
        volta: 1,
        fase: "decidir",
        titulo: "Confirma qual modelo marcou 19,4 ms — volta 2",
        detalhe: "Antes de apontar o erro, confirma o valor do Small para sugerir a correção exata.",
        tokensDelta: 95,
      },
      {
        volta: 2,
        fase: "pensar",
        titulo: "Abre o JSON do RF-DETR-Small",
        detalhe: "Verificação cruzada evita trocar um erro por outro.",
        tokensDelta: 90,
      },
      {
        volta: 2,
        fase: "agir",
        titulo: "Consulta segundo arquivo bruto",
        ferramenta: "read_file(\"resultados/rf_detr_small_fp16.json\")",
        detalhe: "Lê a mediana registrada para o porte Small.",
        tokensDelta: 70,
      },
      {
        volta: 2,
        fase: "observar",
        titulo: "Divergência explicada",
        saida: "{\"model\": \"rf-detr-small\", \"precision\": \"fp16\", \"median_ms\": 19.4, \"mAP\": 0.528}",
        detalhe: "Ficou claro: o rascunho misturou o nome de um modelo com o tempo do outro.",
        tokensDelta: 185,
      },
      {
        volta: 2,
        fase: "decidir",
        titulo: "Marca ❌ com fonte e encerra no portão",
        detalhe: "Entrega o relatório auditável para o autor decidir o ajuste.",
        conclui: true,
        tokensDelta: 130,
      },
    ],
  },
  loop: {
    nome: "Erro repetido (trava)",
    objetivo: "Consultar uma API externa sem credencial configurada no ambiente.",
    tokensBase: 400,
    passos: [
      {
        volta: 1,
        fase: "pensar",
        titulo: "Tenta consultar endpoint de vídeos",
        detalhe: "Precisa buscar os últimos 3 vídeos publicados no canal.",
        tokensDelta: 110,
      },
      {
        volta: 1,
        fase: "agir",
        titulo: "Chama ferramenta HTTP",
        ferramenta: "fetch_youtube(limit=3)",
        detalhe: "Executa requisição para a API.",
        tokensDelta: 65,
      },
      {
        volta: 1,
        fase: "observar",
        titulo: "Recebe HTTP 400 — API Key ausente",
        saida: "400 INVALID_ARGUMENT: API Key not found. Please pass a valid API key.",
        detalhe: "A credencial não existe no ambiente; repetir a chamada não vai criar a chave.",
        erro: true,
        tokensDelta: 240,
      },
      {
        volta: 1,
        fase: "decidir",
        titulo: "Tenta outra variação de parâmetro (volta 2)",
        detalhe: "Sem regra explícita de bloqueio, o agente insiste tentando outro parâmetro.",
        tokensDelta: 95,
      },
      {
        volta: 2,
        fase: "pensar",
        titulo: "Tenta reduzir o limite para 1 vídeo",
        detalhe: "Hipótese equivocada: supõe que o erro veio do parâmetro limit.",
        tokensDelta: 120,
      },
      {
        volta: 2,
        fase: "agir",
        titulo: "Repete chamada HTTP",
        ferramenta: "fetch_youtube(limit=1)",
        detalhe: "Consome mais uma volta com a mesma causa raiz.",
        tokensDelta: 65,
      },
      {
        volta: 2,
        fase: "observar",
        titulo: "Mesmo erro HTTP 400",
        saida: "400 INVALID_ARGUMENT: API Key not found.",
        detalhe: "O histórico já dobrou e nenhum progresso real aconteceu.",
        erro: true,
        tokensDelta: 230,
      },
      {
        volta: 2,
        fase: "decidir",
        titulo: "Insiste novamente (volta 3)",
        detalhe: "Sem trava de max_steps, o custo de contexto cresce a cada volta em vão.",
        tokensDelta: 95,
      },
      {
        volta: 3,
        fase: "pensar",
        titulo: "Tenta trocar ordenação da query",
        detalhe: "Mais uma tentativa sem credencial válida.",
        tokensDelta: 115,
      },
      {
        volta: 3,
        fase: "agir",
        titulo: "Repete chamada HTTP",
        ferramenta: "fetch_youtube(order=\"date\")",
        detalhe: "Executa terceira chamada idêntica na prática.",
        tokensDelta: 70,
      },
      {
        volta: 3,
        fase: "observar",
        titulo: "Terceira falha consecutiva",
        saida: "400 INVALID_ARGUMENT: API Key not found.",
        detalhe: "Erro determinístico confirmado em 3 voltas seguidas.",
        erro: true,
        tokensDelta: 235,
      },
      {
        volta: 3,
        fase: "decidir",
        titulo: "Continuaria em loop se não houvesse limite",
        detalhe: "É aqui que max_steps + trava de erro interrompem o gasto de tokens.",
        tokensDelta: 100,
      },
    ],
  },
};

const FASE_LABEL: Record<Fase, string> = {
  pensar: "1 · Pensar",
  agir: "2 · Agir (Tool)",
  observar: "3 · Observar",
  decidir: "4 · Decidir",
};

/**
 * Representação visual do ciclo de trabalho de um agente (Pensar → Agir → Observar → Decidir),
 * mostrando o acúmulo de contexto a cada volta e o papel do limite de passos (max_steps).
 */
export default function AgentLoopLab() {
  const palette = useLabPalette();

  const [cenarioId, setCenarioId] = useState<CenarioId>("bug");
  const [maxVoltas, setMaxVoltas] = useState(3);
  const [indice, setIndice] = useState(0);
  const [rodando, setRodando] = useState(false);

  const cenario = CENARIOS[cenarioId];
  const passosPermitidos = cenario.passos.filter((p) => p.volta <= maxVoltas);
  const idxSeguro = Math.min(indice, passosPermitidos.length - 1);
  const passoAtual = passosPermitidos[idxSeguro];
  const noUltimoPasso = idxSeguro >= passosPermitidos.length - 1;

  const concluiu = Boolean(passoAtual?.conclui);
  const bloqueadoPorLimite = noUltimoPasso && !concluiu;

  const mudarCenario = (novo: CenarioId) => {
    setCenarioId(novo);
    setIndice(0);
    setRodando(false);
    setMaxVoltas(novo === "loop" ? 2 : 3);
  };

  const mudarLimite = (v: number) => {
    setMaxVoltas(v);
    setRodando(false);
    setIndice((atual) => {
      const novoTotal = CENARIOS[cenarioId].passos.filter((p) => p.volta <= v).length;
      return Math.min(atual, Math.max(0, novoTotal - 1));
    });
  };

  const proximoPasso = () => {
    if (idxSeguro < passosPermitidos.length - 1) {
      setIndice(idxSeguro + 1);
    } else {
      setIndice(0);
      setRodando(false);
    }
  };

  const reiniciar = () => {
    setIndice(0);
    setRodando(false);
  };

  const alternarAuto = () => {
    if (noUltimoPasso) {
      setIndice(0);
      setRodando(!prefersReducedMotion());
      return;
    }
    setRodando((r) => !r);
  };

  useEffect(() => {
    if (!rodando) return;
    if (idxSeguro >= passosPermitidos.length - 1) {
      setRodando(false);
      return;
    }
    const id = setTimeout(() => setIndice((i) => i + 1), 1100);
    return () => clearTimeout(id);
  }, [rodando, idxSeguro, passosPermitidos.length]);

  // Cálculo honesto do contexto acumulado e do total faturado em todas as voltas
  const executados = passosPermitidos.slice(0, idxSeguro + 1);
  let tokensRaciocinio = 0;
  let tokensSaida = 0;
  for (const p of executados) {
    if (p.fase === "observar") tokensSaida += p.tokensDelta;
    else tokensRaciocinio += p.tokensDelta;
  }
  const contextoAtual = cenario.tokensBase + tokensRaciocinio + tokensSaida;
  const tetoBarra = 2400;

  // Tokens enviados em todas as chamadas ao LLM até agora (cada volta reenvia o histórico anterior)
  let totalReenviado = 0;
  let acumuladoVolta = cenario.tokensBase;
  for (let v = 1; v <= passoAtual.volta; v++) {
    totalReenviado += acumuladoVolta;
    const daVolta = executados.filter((p) => p.volta === v);
    for (const p of daVolta) acumuladoVolta += p.tokensDelta;
  }

  const corNo = (fase: Fase) => {
    const ativo = passoAtual.fase === fase;
    if (!ativo) return { stroke: palette.grid, fill: palette.card, text: palette.fg };
    if (bloqueadoPorLimite && fase === "decidir") {
      return { stroke: palette.b, fill: palette.b, text: "#ffffff" };
    }
    if (concluiu && fase === "decidir") {
      return { stroke: palette.a, fill: palette.a, text: "#ffffff" };
    }
    if (passoAtual.erro && fase === "observar") {
      return { stroke: palette.b, fill: palette.b, text: "#ffffff" };
    }
    return { stroke: palette.primary, fill: palette.primary, text: "#ffffff" };
  };

  const nPensar = corNo("pensar");
  const nAgir = corNo("agir");
  const nObservar = corNo("observar");
  const nDecidir = corNo("decidir");

  return (
    <div>
      <Controles>
        <Segmented<CenarioId>
          label="Cenário"
          value={cenarioId}
          onChange={mudarCenario}
          options={[
            { value: "bug", label: "Corrigir bug" },
            { value: "checagem", label: "Checar dados" },
            { value: "loop", label: "Erro repetido" },
          ]}
        />
        <Slider
          label="Limite (max_steps)"
          value={maxVoltas}
          min={1}
          max={3}
          step={1}
          onChange={mudarLimite}
          display={`${maxVoltas} ${maxVoltas === 1 ? "volta" : "voltas"}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={proximoPasso}
            className="inline-grid place-items-center border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span className={`col-start-1 row-start-1 ${noUltimoPasso ? "invisible" : "visible"}`}>
              Próximo passo
            </span>
            <span className={`col-start-1 row-start-1 ${noUltimoPasso ? "visible" : "invisible"}`}>
              Rodar de novo
            </span>
          </button>
          <button
            type="button"
            onClick={alternarAuto}
            className="inline-grid place-items-center border border-foreground px-4 py-2 text-xs font-medium transition-colors hover:bg-foreground hover:text-background"
          >
            <span className={`col-start-1 row-start-1 ${rodando ? "invisible" : "visible"}`}>
              Executar
            </span>
            <span className={`col-start-1 row-start-1 ${rodando ? "visible" : "invisible"}`}>
              Pausar
            </span>
          </button>
          <LabButton onClick={reiniciar}>Reiniciar</LabButton>
        </div>
      </Controles>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Esquerda: diagrama vetorial do ciclo */}
        <Painel
          rotulo={`Volta ${passoAtual.volta} de ${maxVoltas}`}
          titulo="Objetivo → ciclo de decisão → saída"
        >
          <div className="border border-border bg-card p-3 sm:p-4">
            <p className="lab-mono mb-3 border-b border-border pb-2.5 text-xs text-muted-foreground">
              <strong className="text-foreground">Objetivo:</strong> {cenario.objetivo}
            </p>
            <svg
              viewBox="0 0 560 400"
              className="block h-auto w-full"
              role="img"
              aria-label={`Diagrama do ciclo de um agente. Fase ativa: ${FASE_LABEL[passoAtual.fase]}, volta ${passoAtual.volta} de ${maxVoltas}.`}
            >
              <defs>
                <marker
                  id="agent-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.muted} />
                </marker>
                <marker
                  id="agent-arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.primary} />
                </marker>
              </defs>

              {/* Setas do ciclo horário */}
              {/* Pensar -> Agir */}
              <line
                x1="234"
                y1="74"
                x2="318"
                y2="74"
                stroke={passoAtual.fase === "agir" ? palette.primary : palette.grid}
                strokeWidth={passoAtual.fase === "agir" ? 2.5 : 1.5}
                markerEnd={
                  passoAtual.fase === "agir" ? "url(#agent-arrow-active)" : "url(#agent-arrow)"
                }
              />
              {/* Agir -> Observar */}
              <line
                x1="430"
                y1="114"
                x2="430"
                y2="196"
                stroke={passoAtual.fase === "observar" ? palette.primary : palette.grid}
                strokeWidth={passoAtual.fase === "observar" ? 2.5 : 1.5}
                markerEnd={
                  passoAtual.fase === "observar"
                    ? "url(#agent-arrow-active)"
                    : "url(#agent-arrow)"
                }
              />
              {/* Observar -> Decidir */}
              <line
                x1="326"
                y1="242"
                x2="242"
                y2="242"
                stroke={passoAtual.fase === "decidir" ? palette.primary : palette.grid}
                strokeWidth={passoAtual.fase === "decidir" ? 2.5 : 1.5}
                markerEnd={
                  passoAtual.fase === "decidir"
                    ? "url(#agent-arrow-active)"
                    : "url(#agent-arrow)"
                }
              />
              {/* Decidir -> Pensar (nova volta) */}
              <line
                x1="130"
                y1="202"
                x2="130"
                y2="120"
                stroke={
                  passoAtual.fase === "pensar" && passoAtual.volta > 1
                    ? palette.primary
                    : palette.grid
                }
                strokeWidth={passoAtual.fase === "pensar" && passoAtual.volta > 1 ? 2.5 : 1.5}
                strokeDasharray="5 4"
                markerEnd={
                  passoAtual.fase === "pensar" && passoAtual.volta > 1
                    ? "url(#agent-arrow-active)"
                    : "url(#agent-arrow)"
                }
              />
              <text
                x="118"
                y="164"
                textAnchor="end"
                fill={palette.muted}
                fontSize="11"
                fontFamily="var(--font-body), monospace"
              >
                continua
              </text>

              {/* Saída de Decidir -> Resposta final ou Trava */}
              <line
                x1="130"
                y1="282"
                x2="130"
                y2="326"
                stroke={concluiu ? palette.a : bloqueadoPorLimite ? palette.b : palette.grid}
                strokeWidth={concluiu || bloqueadoPorLimite ? 2.5 : 1.5}
                markerEnd="url(#agent-arrow)"
              />

              {/* Indicador central da volta */}
              <rect
                x="212"
                y="136"
                width="136"
                height="46"
                fill={palette.bg}
                stroke={palette.grid}
                strokeWidth="1"
              />
              <text
                x="280"
                y="156"
                textAnchor="middle"
                fill={palette.fg}
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-body), monospace"
              >
                VOLTA {passoAtual.volta} / {maxVoltas}
              </text>
              <text
                x="280"
                y="173"
                textAnchor="middle"
                fill={palette.muted}
                fontSize="10"
                fontFamily="var(--font-body), monospace"
              >
                {contextoAtual} tokens
              </text>

              {/* Nó 1: Pensar */}
              <g>
                <rect
                  x="28"
                  y="34"
                  width="204"
                  height="80"
                  fill={nPensar.fill}
                  stroke={nPensar.stroke}
                  strokeWidth="2"
                />
                <text
                  x="44"
                  y="62"
                  fill={nPensar.text}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  1. PENSAR (LLM)
                </text>
                <text
                  x="44"
                  y="84"
                  fill={nPensar.text}
                  opacity={passoAtual.fase === "pensar" ? 0.92 : 0.72}
                  fontSize="12"
                >
                  Lê histórico e escolhe ação
                </text>
              </g>

              {/* Nó 2: Agir */}
              <g>
                <rect
                  x="328"
                  y="34"
                  width="204"
                  height="80"
                  fill={nAgir.fill}
                  stroke={nAgir.stroke}
                  strokeWidth="2"
                />
                <text
                  x="344"
                  y="62"
                  fill={nAgir.text}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  2. AGIR (FERRAMENTA)
                </text>
                <text
                  x="344"
                  y="84"
                  fill={nAgir.text}
                  opacity={passoAtual.fase === "agir" ? 0.92 : 0.72}
                  fontSize="12"
                >
                  Chama código, terminal ou API
                </text>
              </g>

              {/* Nó 3: Observar */}
              <g>
                <rect
                  x="328"
                  y="202"
                  width="204"
                  height="80"
                  fill={nObservar.fill}
                  stroke={nObservar.stroke}
                  strokeWidth="2"
                />
                <text
                  x="344"
                  y="230"
                  fill={nObservar.text}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  3. OBSERVAR (AMBIENTE)
                </text>
                <text
                  x="344"
                  y="252"
                  fill={nObservar.text}
                  opacity={passoAtual.fase === "observar" ? 0.92 : 0.72}
                  fontSize="12"
                >
                  Anexa saída real ao contexto
                </text>
              </g>

              {/* Nó 4: Decidir */}
              <g>
                <rect
                  x="28"
                  y="202"
                  width="204"
                  height="80"
                  fill={nDecidir.fill}
                  stroke={nDecidir.stroke}
                  strokeWidth="2"
                />
                <text
                  x="44"
                  y="230"
                  fill={nDecidir.text}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  4. DECIDIR
                </text>
                <text
                  x="44"
                  y="252"
                  fill={nDecidir.text}
                  opacity={passoAtual.fase === "decidir" ? 0.92 : 0.72}
                  fontSize="12"
                >
                  Conclui ou abre nova volta?
                </text>
              </g>

              {/* Nó final: Resposta ou Trava */}
              <g>
                <rect
                  x="28"
                  y="332"
                  width="504"
                  height="52"
                  fill={
                    concluiu
                      ? palette.a
                      : bloqueadoPorLimite
                        ? palette.b
                        : palette.bg
                  }
                  stroke={
                    concluiu
                      ? palette.a
                      : bloqueadoPorLimite
                        ? palette.b
                        : palette.grid
                  }
                  strokeWidth="2"
                />
                <text
                  x="44"
                  y="363"
                  fill={concluiu || bloqueadoPorLimite ? "#ffffff" : palette.muted}
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="var(--font-body), monospace"
                >
                  {concluiu
                    ? "SAÍDA · Critério atendido: resposta devolvida ao usuário"
                    : bloqueadoPorLimite
                      ? `TRAVA · Limite de ${maxVoltas} ${maxVoltas === 1 ? "volta" : "voltas"} atingido sem concluir`
                      : "SAÍDA · Aguardando conclusão ou limite de passos"}
                </text>
              </g>
            </svg>
          </div>
        </Painel>

        {/* Direita: inspetor do passo, janela de contexto e matemática */}
        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Inspetor do passo atual */}
          <div className="border border-border bg-card p-5 min-h-[178px] flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span
                  className={`lab-mono text-xs uppercase tracking-[0.15em] font-semibold ${
                    bloqueadoPorLimite || passoAtual.erro
                      ? "text-[#c9652b] dark:text-[#cc7a38]"
                      : concluiu
                        ? "text-[#008a80] dark:text-[#2ea198]"
                        : "text-primary"
                  }`}
                >
                  {FASE_LABEL[passoAtual.fase]} · Volta {passoAtual.volta}
                </span>
                <span className="lab-mono text-xs text-muted-foreground">
                  +{passoAtual.tokensDelta} tokens
                </span>
              </div>
              <h3 className="text-lg mb-1.5">{passoAtual.titulo}</h3>
              <p className="text-muted-foreground leading-relaxed">{passoAtual.detalhe}</p>
            </div>

            {passoAtual.ferramenta && (
              <pre className="lab-mono overflow-x-auto border border-border bg-background px-3 py-2 text-xs text-foreground">
                $ {passoAtual.ferramenta}
              </pre>
            )}
            {passoAtual.saida && (
              <pre
                className={`lab-mono overflow-x-auto border px-3 py-2 text-xs ${
                  passoAtual.erro
                    ? "border-[#c9652b] bg-background text-foreground"
                    : "border-[#008a80] bg-background text-foreground"
                }`}
              >
                {passoAtual.saida}
              </pre>
            )}

            {bloqueadoPorLimite && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-xs text-[#c9652b] dark:text-[#cc7a38] font-medium">
                  Execução interrompida pela trava de segurança ({maxVoltas}{" "}
                  {maxVoltas === 1 ? "volta" : "voltas"}).
                </span>
                <div className="flex gap-2">
                  {maxVoltas < 3 && (
                    <LabButton onClick={() => mudarLimite(maxVoltas + 1)}>
                      Aumentar limite
                    </LabButton>
                  )}
                  <LabButton onClick={reiniciar}>Reiniciar</LabButton>
                </div>
              </div>
            )}
          </div>

          {/* Barra da janela de contexto */}
          <div>
            <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">
              <span>Contexto acumulado</span>
              <span className="tabular-nums text-foreground">
                {contextoAtual} tokens (reenviado: {totalReenviado})
              </span>
            </div>
            <div
              className="flex h-5 gap-0.5 border border-border bg-card p-0.5"
              role="img"
              aria-label={`Contexto atual com ${contextoAtual} tokens`}
            >
              <div
                className="bg-foreground/70"
                style={{ width: `${Math.min(100, (cenario.tokensBase / tetoBarra) * 100)}%` }}
                title={`Base + objetivo: ${cenario.tokensBase} tokens`}
              />
              <div
                className="bg-primary"
                style={{ width: `${Math.min(100, (tokensRaciocinio / tetoBarra) * 100)}%` }}
                title={`Raciocínio e chamadas: ${tokensRaciocinio} tokens`}
              />
              <div
                className="bg-[#008a80] dark:bg-[#2ea198]"
                style={{ width: `${Math.min(100, (tokensSaida / tetoBarra) * 100)}%` }}
                title={`Saídas de ferramentas: ${tokensSaida} tokens`}
              />
            </div>
            <div className="lab-mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span>■ Base ({cenario.tokensBase})</span>
              <span className="text-primary">■ Decisões/Tools ({tokensRaciocinio})</span>
              <span className="text-[#008a80] dark:text-[#2ea198]">
                ■ Saídas ({tokensSaida})
              </span>
            </div>
          </div>

          {/* Trilha clicável de passos */}
          <div className="border-t border-border pt-3">
            <p className="lab-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground mb-2">
              Histórico da execução (clique para inspecionar)
            </p>
            <ol className="flex flex-wrap gap-1.5">
              {passosPermitidos.map((p, i) => {
                const atual = i === idxSeguro;
                const passado = i < idxSeguro;
                return (
                  <li key={`${p.volta}-${p.fase}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setRodando(false);
                        setIndice(i);
                      }}
                      className={`lab-mono px-2 py-1 text-[11px] border transition-colors ${
                        atual
                          ? "bg-foreground text-background border-foreground"
                          : passado
                            ? "bg-card text-foreground border-border hover:border-foreground"
                            : "text-muted-foreground border-border/60 hover:border-foreground"
                      }`}
                    >
                      V{p.volta}·{p.fase.slice(0, 3)}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Fórmula de custo cumulativo */}
          <div className="text-muted-foreground leading-relaxed border-t border-border pt-4">
            <Formula
              block
              tex={String.raw`T_{\text{total}} = \sum_{k=1}^{K}\left(C_0 + \sum_{j=1}^{k-1} \Delta_j\right) \;\sim\; \mathcal{O}(K^2)`}
            />
            <p className="mt-2">
              Cada nova volta reenvia o histórico inteiro para o modelo. Por isso um loop sem trava
              de <span className="lab-mono text-foreground">max_steps</span> ou sem verificação
              determinística desperdiça contexto rapidamente.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
