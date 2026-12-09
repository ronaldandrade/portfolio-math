"use client";

import { useMemo, useState } from "react";
import {
  Controles,
  Formula,
  Painel,
  Segmented,
  Slider,
  hexToRgb,
  mixRgb,
  useLabPalette,
} from "./shared";

type FraseId = "pronome" | "banco";
type Mascara = "bidirecional" | "causal";

interface TokenSpec {
  palavra: string;
  /** Vetor Query q_i em R^4 */
  q: [number, number, number, number];
  /** Vetor Key k_i em R^4 */
  k: [number, number, number, number];
}

interface FraseSpec {
  nome: string;
  padraoIdx: number;
  nota: string;
  tokens: TokenSpec[];
}

const FRASES: Record<FraseId, FraseSpec> = {
  pronome: {
    nome: 'Pronome "ele"',
    padraoIdx: 6,
    nota: 'Selecione "ele" para ver a atenção ligar o pronome ao sujeito "gato" e ao verbo "viu".',
    tokens: [
      { palavra: "O", q: [0.2, 0.9, 0.1, 0.0], k: [0.3, 0.2, 0.1, 0.1] },
      { palavra: "gato", q: [1.1, 0.3, 0.2, 0.4], k: [2.4, 0.4, 0.3, 0.5] },
      { palavra: "subiu", q: [1.3, 0.1, 1.5, 0.2], k: [0.6, 0.2, 1.6, 0.2] },
      { palavra: "no", q: [0.1, 0.1, 0.9, 0.1], k: [0.1, 0.2, 0.5, 0.1] },
      { palavra: "muro", q: [0.3, 0.2, 1.4, 0.2], k: [0.5, 0.2, 1.9, 0.2] },
      { palavra: "porque", q: [0.4, 0.2, 0.4, 1.1], k: [0.2, 0.3, 0.2, 0.8] },
      { palavra: "ele", q: [2.2, 0.2, 0.1, 0.9], k: [1.6, 0.2, 0.1, 0.6] },
      { palavra: "viu", q: [1.6, 0.1, 0.3, 1.7], k: [0.8, 0.1, 0.3, 2.0] },
    ],
  },
  banco: {
    nome: 'Ambiguidade "banco"',
    padraoIdx: 1,
    nota: 'No modo bidirecional, "banco" olha para "conta" e "saldo" para resolver seu sentido financeiro; no causal, só vê o passado.',
    tokens: [
      { palavra: "O", q: [0.3, 0.8, 0.1, 0.0], k: [0.4, 0.3, 0.1, 0.1] },
      { palavra: "banco", q: [0.9, 1.9, 1.5, 0.4], k: [1.6, 1.2, 0.7, 0.3] },
      { palavra: "bloqueou", q: [1.4, 1.2, 0.5, 0.8], k: [0.9, 1.3, 0.5, 0.7] },
      { palavra: "a", q: [0.1, 0.4, 0.9, 0.1], k: [0.1, 0.2, 0.4, 0.1] },
      { palavra: "conta", q: [0.7, 2.1, 1.4, 0.6], k: [0.6, 2.3, 1.2, 0.5] },
      { palavra: "por", q: [0.2, 0.5, 0.8, 0.6], k: [0.1, 0.3, 0.5, 0.4] },
      { palavra: "saldo", q: [0.5, 1.7, 2.0, 1.1], k: [0.5, 1.8, 2.1, 0.9] },
      { palavra: "baixo", q: [0.2, 0.7, 1.8, 1.5], k: [0.2, 0.6, 1.6, 1.4] },
    ],
  },
};

const DK = 4;
const SQRT_DK = Math.sqrt(DK);
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

interface LinhaAtencao {
  scores: (number | null)[];
  pesos: number[];
}

function calcularMatriz(tokens: TokenSpec[], mascara: Mascara, temperatura: number): LinhaAtencao[] {
  return tokens.map((ti, i) => {
    const scores = tokens.map((tj, j) => {
      if (mascara === "causal" && j > i) return null;
      return dot(ti.q, tj.k) / (SQRT_DK * temperatura);
    });
    const validos = scores.filter((v): v is number => v !== null);
    const maxS = Math.max(...validos);
    const exps = scores.map((v) => (v === null ? 0 : Math.exp(v - maxS)));
    const soma = exps.reduce((a, b) => a + b, 0) || 1;
    return {
      scores,
      pesos: exps.map((e) => e / soma),
    };
  });
}

/**
 * Autoatenção (Scaled Dot-Product Self-Attention): arcos proporcionais entre tokens,
 * matriz heatmap QK^T/sqrt(d_k), máscara causal vs. bidirecional e controle de temperatura.
 */
export default function AttentionLab() {
  const palette = useLabPalette();

  const [fraseId, setFraseId] = useState<FraseId>("pronome");
  const [mascara, setMascara] = useState<Mascara>("bidirecional");
  const [temperatura, setTemperatura] = useState(0.8);
  const [queryIdx, setQueryIdx] = useState(FRASES.pronome.padraoIdx);

  const frase = FRASES[fraseId];
  const matriz = useMemo(
    () => calcularMatriz(frase.tokens, mascara, temperatura),
    [frase.tokens, mascara, temperatura],
  );

  const linhaAtiva = matriz[queryIdx] ?? matriz[0];
  const tokenAtivo = frase.tokens[queryIdx] ?? frase.tokens[0];

  const mudarFrase = (nova: FraseId) => {
    setFraseId(nova);
    setQueryIdx(FRASES[nova].padraoIdx);
  };

  // Encontra o token Key com maior atenção para a Query atual
  let melhorKeyIdx = 0;
  linhaAtiva.pesos.forEach((p, j) => {
    if (p > linhaAtiva.pesos[melhorKeyIdx]) melhorKeyIdx = j;
  });

  const corCardRgb = hexToRgb(palette.card);
  const corPrimRgb = hexToRgb(palette.primary);
  const ehEscuro = palette.bg === "#15171a";
  const textoSobrePrimary = ehEscuro ? "#15171a" : "#ffffff";

  const corCelula = (peso: number) => {
    const rgb = mixRgb(corCardRgb, corPrimRgb, Math.min(1, peso * 1.15));
    return `rgb(${rgb[0].toFixed(0)}, ${rgb[1].toFixed(0)}, ${rgb[2].toFixed(0)})`;
  };

  return (
    <div>
      <Controles>
        <Segmented<FraseId>
          label="Frase"
          value={fraseId}
          onChange={mudarFrase}
          options={[
            { value: "pronome", label: 'Pronome "ele"' },
            { value: "banco", label: 'Sentido de "banco"' },
          ]}
        />
        <Segmented<Mascara>
          label="Máscara de atenção"
          value={mascara}
          onChange={setMascara}
          options={[
            { value: "bidirecional", label: "Bidirecional (Encoder)" },
            { value: "causal", label: "Causal (Decoder / LLM)" },
          ]}
        />
        <Slider
          label="Temperatura (T)"
          value={temperatura}
          min={0.35}
          max={2.2}
          step={0.05}
          onChange={setTemperatura}
          display={`T = ${num(temperatura)}`}
        />
      </Controles>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        {/* Esquerda: arcos entre tokens + matriz de atenção clicável */}
        <Painel
          rotulo={`Query ativa: "${tokenAtivo.palavra}"`}
          titulo="Clique em qualquer token ou linha da matriz para trocar a Query"
        >
          <div className="border border-border bg-card p-3 sm:p-4 space-y-4">
            {/* Arcos de atenção da Query selecionada para todas as Keys */}
            <svg
              viewBox="0 0 560 148"
              className="block h-auto w-full"
              role="img"
              aria-label={`Arcos de atenção saindo do token ${tokenAtivo.palavra} para os demais tokens da frase.`}
            >
              {frase.tokens.map((t, j) => {
                const peso = linhaAtiva.pesos[j];
                const bloqueado = linhaAtiva.scores[j] === null;
                const xQ = 38 + queryIdx * 69;
                const xK = 38 + j * 69;
                const dist = Math.abs(j - queryIdx);
                const yBase = 104;
                if (bloqueado || peso < 0.015) return null;

                if (dist === 0) {
                  return (
                    <path
                      key={`arc-${j}`}
                      d={`M ${xQ - 10} ${yBase} C ${xQ - 14} ${yBase - 38}, ${xQ + 14} ${yBase - 38}, ${xQ + 10} ${yBase}`}
                      fill="none"
                      stroke={palette.a}
                      strokeWidth={Math.max(1.2, peso * 7)}
                      opacity={Math.max(0.25, Math.min(1, peso * 1.4))}
                    />
                  );
                }

                const altura = 22 + dist * 13;
                const midX = (xQ + xK) / 2;
                const destaque = j === melhorKeyIdx;
                return (
                  <path
                    key={`arc-${j}`}
                    d={`M ${xQ} ${yBase} Q ${midX} ${yBase - altura}, ${xK} ${yBase}`}
                    fill="none"
                    stroke={destaque ? palette.primary : palette.a}
                    strokeWidth={Math.max(1.1, peso * 8)}
                    opacity={Math.max(0.2, Math.min(1, peso * 1.6))}
                  />
                );
              })}

              {/* Caixas dos 8 tokens clicáveis */}
              {frase.tokens.map((t, idx) => {
                const x = 38 + idx * 69;
                const ehQuery = idx === queryIdx;
                const bloqueado = mascara === "causal" && idx > queryIdx;
                return (
                  <g
                    key={`tok-${idx}`}
                    onClick={() => setQueryIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - 31}
                      y="108"
                      width="62"
                      height="30"
                      fill={ehQuery ? palette.primary : palette.bg}
                      stroke={ehQuery ? palette.primary : palette.grid}
                      strokeWidth={ehQuery ? 2 : 1.2}
                      opacity={bloqueado ? 0.45 : 1}
                    />
                    <text
                      x={x}
                      y="127"
                      textAnchor="middle"
                      fill={ehQuery ? textoSobrePrimary : palette.fg}
                      fontSize="11"
                      fontWeight={ehQuery ? "700" : "500"}
                      fontFamily="var(--font-body), monospace"
                    >
                      {t.palavra}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Heatmap 8x8 interativo */}
            <div className="overflow-x-auto border-t border-border pt-3">
              <table className="w-full min-w-[440px] border-collapse text-center">
                <thead>
                  <tr>
                    <th className="lab-mono pb-1.5 pr-2 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                      Q \ K
                    </th>
                    {frase.tokens.map((t, j) => (
                      <th
                        key={`h-${j}`}
                        className="lab-mono pb-1.5 text-[10px] font-medium text-muted-foreground"
                      >
                        {t.palavra}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {frase.tokens.map((t, i) => {
                    const linha = matriz[i];
                    const ativa = i === queryIdx;
                    return (
                      <tr
                        key={`r-${i}`}
                        onClick={() => setQueryIdx(i)}
                        className={`cursor-pointer ${
                          ativa ? "outline outline-2 outline-primary" : ""
                        }`}
                      >
                        <th
                          scope="row"
                          className={`lab-mono py-1 pr-2 text-left text-[11px] ${
                            ativa ? "font-bold text-primary" : "font-normal text-muted-foreground"
                          }`}
                        >
                          {t.palavra}
                        </th>
                        {linha.pesos.map((p, j) => {
                          const mascarado = linha.scores[j] === null;
                          const destaqueForte = p > 0.45;
                          return (
                            <td
                              key={`c-${i}-${j}`}
                              className="lab-mono border border-border/60 py-1.5 text-[10px] tabular-nums"
                              style={
                                mascarado
                                  ? undefined
                                  : {
                                      backgroundColor: corCelula(p),
                                      color: destaqueForte ? textoSobrePrimary : palette.fg,
                                    }
                              }
                            >
                              {mascarado ? (
                                <span className="text-muted-foreground/60">−∞</span>
                              ) : (
                                `${Math.round(p * 100)}%`
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="lab-mono mt-1 text-[11px] text-muted-foreground">{frase.nota}</p>
        </Painel>

        {/* Direita: distribuição exata da linha selecionada e fórmula */}
        <div className="min-w-0 flex flex-col gap-5 text-sm">
          <div className="border border-border bg-card p-4 space-y-1.5">
            <span className="lab-mono text-xs uppercase tracking-[0.15em] text-primary font-semibold">
              Foco dominante para &ldquo;{tokenAtivo.palavra}&rdquo;
            </span>
            <p className="text-foreground leading-relaxed">
              Maior peso em{" "}
              <strong className="lab-mono text-primary">
                &ldquo;{frase.tokens[melhorKeyIdx].palavra}&rdquo;
              </strong>{" "}
              ({num(linhaAtiva.pesos[melhorKeyIdx] * 100, 1)}%).{" "}
              {mascara === "causal" && queryIdx < frase.tokens.length - 1
                ? `Com máscara causal, os ${frase.tokens.length - 1 - queryIdx} tokens à direita recebem −∞ antes do softmax e ficam com 0%.`
                : "No modo bidirecional, o token enxerga toda a sequência antes e depois dele."}
            </p>
          </div>

          {/* Tabela detalhada q·k / sqrt(d_k) -> softmax */}
          <div>
            <div className="lab-mono grid grid-cols-[84px_70px_minmax(0,1fr)_52px] gap-2 border-b border-border pb-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <span>Key (kⱼ)</span>
              <span className="text-right">Score</span>
              <span>Peso α</span>
              <span className="text-right">%</span>
            </div>
            <ul className="divide-y divide-border/75">
              {frase.tokens.map((t, j) => {
                const score = linhaAtiva.scores[j];
                const peso = linhaAtiva.pesos[j];
                const mascarado = score === null;
                return (
                  <li
                    key={`row-${j}`}
                    className="grid grid-cols-[84px_70px_minmax(0,1fr)_52px] items-center gap-2 py-2 text-xs"
                  >
                    <span
                      className={`lab-mono truncate ${
                        j === melhorKeyIdx
                          ? "font-semibold text-primary"
                          : mascarado
                            ? "text-muted-foreground/60"
                            : "text-foreground"
                      }`}
                    >
                      {t.palavra}
                    </span>
                    <span className="lab-mono text-right text-muted-foreground">
                      {mascarado ? "−∞" : num(score, 2)}
                    </span>
                    <div className="h-2 w-full bg-secondary">
                      <div
                        className={
                          j === melhorKeyIdx
                            ? "h-full bg-primary"
                            : "h-full bg-[#008a80] dark:bg-[#2ea198]"
                        }
                        style={{ width: `${(peso * 100).toFixed(1)}%` }}
                      />
                    </div>
                    <span className="lab-mono text-right text-foreground">
                      {num(peso * 100, 1)}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="text-muted-foreground leading-relaxed border-t border-border pt-4">
            <Formula
              block
              tex={String.raw`\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^\top}{T\sqrt{d_k}} + M\right) V`}
            />
            <p className="mt-2">
              Cada token consulta todos os outros via produto escalar{" "}
              <Formula tex="q_i \cdot k_j" />. A escala <Formula tex="\sqrt{d_k}" /> impede o
              softmax de saturar quando a dimensão cresce; a máscara <Formula tex="M" /> bloqueia
              o futuro em modelos geradores de texto.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
