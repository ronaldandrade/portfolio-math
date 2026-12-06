"use client";

import { useState } from "react";
import Image from "next/image";
import { BENCHMARK_ROWS, type EvidenceKind } from "@/lib/projects";

interface ProjectEvidencePanelProps {
  kind: EvidenceKind;
  cover?: string;
  coverAlt?: string;
}

function BenchmarkPanel({ cover, coverAlt }: { cover?: string; coverAlt?: string }) {
  const [tab, setTab] = useState<"chart" | "table">("chart");
  const [precision, setPrecision] = useState<"fp16" | "fp32">("fp16");

  const maxMs = precision === "fp16" ? 95 : 160;

  return (
    <div className="flex h-full flex-col border-t border-border bg-background/60 lg:border-l lg:border-t-0">
      {/* Barra superior com altura mínima fixa para evitar qualquer salto ao trocar aba */}
      <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/50 px-4 py-2">
        <div
          role="tablist"
          aria-label="Visualização do benchmark"
          className="inline-flex border border-border bg-background p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "chart"}
            onClick={() => setTab("chart")}
            className={`bench-mono px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
              tab === "chart"
                ? "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Fronteira
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "table"}
            onClick={() => setTab("table")}
            className={`bench-mono px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
              tab === "table"
                ? "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Tabela
          </button>
        </div>

        <div className="flex items-center">
          {tab === "table" ? (
            <div
              role="group"
              aria-label="Precisão numérica"
              className="inline-flex border border-border bg-background p-0.5"
            >
              {(["fp16", "fp32"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={precision === mode}
                  onClick={() => setPrecision(mode)}
                  className={`bench-mono px-2 py-1 text-[11px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                    precision === mode
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          ) : (
            <span className="bench-mono py-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              RTX 3050 · 4 GB
            </span>
          )}
        </div>
      </div>

      {/* Área de conteúdo com altura fixa confortável para 6 linhas + legenda sem overflow */}
      <div className="flex h-[368px] flex-col justify-between p-4 sm:h-[388px] sm:p-5">
        {tab === "chart" ? (
          <>
            <div className="relative flex-1 w-full overflow-hidden border border-border bg-white">
              {cover ? (
                <Image
                  src={cover}
                  alt={coverAlt ?? "Gráfico da fronteira de Pareto dos detectores"}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-contain p-2"
                />
              ) : (
                <div className="flex h-full items-center justify-center bench-mono text-xs text-muted-foreground">
                  Visualização indisponível
                </div>
              )}
            </div>
            <p className="bench-mono mt-3 text-[11px] leading-relaxed text-muted-foreground">
              mAP (COCO val2017) × latência mediana por imagem (escala log). Linha cinza: fronteira de Pareto.
            </p>
          </>
        ) : (
          <div className="flex h-full flex-col justify-between">
            <div>
              <div className="bench-mono grid grid-cols-[minmax(0,1fr)_48px_54px] gap-2 border-b border-border pb-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <span>Modelo</span>
                <span className="text-right">mAP</span>
                <span className="text-right">ms</span>
              </div>
              <ul className="divide-y divide-border/70">
                {BENCHMARK_ROWS.map((row) => {
                  const ms = precision === "fp16" ? row.msFp16 : row.msFp32;
                  const pct = Math.max(4, Math.min(100, (ms / maxMs) * 100));
                  return (
                    <li key={row.model} className="py-2">
                      <div className="grid grid-cols-[minmax(0,1fr)_48px_54px] items-baseline gap-2 text-xs">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-medium text-foreground">{row.model}</span>
                          {!row.pareto && (
                            <span className="bench-mono shrink-0 border border-border px-1 py-0.25 text-[9px] uppercase tracking-wider text-muted-foreground">
                              fora
                            </span>
                          )}
                        </span>
                        <span className="bench-mono text-right text-xs text-foreground">
                          {row.map}
                        </span>
                        <span className="bench-mono text-right text-xs text-muted-foreground">
                          {ms.toFixed(1).replace(".", ",")}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full bg-secondary">
                        <div
                          className={`h-full transition-[width] duration-200 ${
                            row.pareto ? "bg-primary" : "bg-muted-foreground/45"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <p className="bench-mono text-[11px] leading-relaxed text-muted-foreground">
              6 dos 28 modelos (batch 1). Em {precision.toUpperCase()}, Faster R-CNN v2 segue fora da fronteira.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* Janelas coerentes com o relato real (0 carros em 0:30-1:30, rajada de 11 em 30s, média 7,3/30s) */
const BURST_WINDOWS = [
  { label: "0:00", count: 6 },
  { label: "0:30", count: 0 },
  { label: "1:00", count: 0 },
  { label: "1:30", count: 11 },
  { label: "2:00", count: 9 },
  { label: "2:30", count: 4 },
  { label: "3:00", count: 8 },
  { label: "3:30", count: 10 },
  { label: "4:00", count: 9 },
  { label: "4:30", count: 10 },
];

function TrafficPanel() {
  const [tab, setTab] = useState<"pipeline" | "bursts">("pipeline");

  return (
    <div className="flex h-full flex-col border-t border-border bg-background/60 lg:border-l lg:border-t-0">
      <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/50 px-4 py-2">
        <div
          role="tablist"
          aria-label="Visualização da contagem de veículos"
          className="inline-flex border border-border bg-background p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pipeline"}
            onClick={() => setTab("pipeline")}
            className={`bench-mono px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
              tab === "pipeline"
                ? "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Geometria
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "bursts"}
            onClick={() => setTab("bursts")}
            className={`bench-mono px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
              tab === "bursts"
                ? "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Rajadas
          </button>
        </div>

        <span className="bench-mono py-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          YOLOv8 + ByteTrack
        </span>
      </div>

      <div className="flex h-[368px] flex-col justify-between p-4 sm:h-[388px] sm:p-5">
        {tab === "pipeline" ? (
          <>
            <div className="flex-1 w-full border border-border bg-card p-3">
              <svg
                viewBox="0 0 460 250"
                className="h-full w-full"
                role="img"
                aria-label="Diagrama geométrico do rastreamento de veículos cruzando a linha virtual y igual a 0,78 com mudança de sinal do produto vetorial"
              >
                <defs>
                  <pattern id="traffic-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="hsl(var(--border))"
                      strokeWidth="0.6"
                      opacity="0.55"
                    />
                  </pattern>
                </defs>
                <rect x="0" y="0" width="460" height="250" fill="url(#traffic-grid)" />

                {/* Divisória entre faixas */}
                <line
                  x1="230"
                  y1="14"
                  x2="230"
                  y2="236"
                  stroke="hsl(var(--border))"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                />

                {/* Rótulos das faixas */}
                <text
                  x="22"
                  y="24"
                  fill="hsl(var(--muted-foreground))"
                  fontSize="10"
                  fontFamily="var(--font-body), monospace"
                >
                  SUBINDO (32)
                </text>
                <text
                  x="248"
                  y="24"
                  fill="hsl(var(--muted-foreground))"
                  fontSize="10"
                  fontFamily="var(--font-body), monospace"
                >
                  DESCENDO (35)
                </text>

                {/* Trajetória carro #25 (cruzou subindo) */}
                <path
                  d="M 118 224 L 118 112"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <rect
                  x="82"
                  y="62"
                  width="72"
                  height="46"
                  fill="hsl(var(--primary) / 0.1)"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.6"
                />
                <circle cx="118" cy="85" r="3" fill="hsl(var(--primary))" />
                <text
                  x="82"
                  y="54"
                  fill="hsl(var(--primary))"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-body), monospace"
                >
                  ID #25 · conf 0.81
                </text>

                {/* Carro #56 antes da linha (ainda não contado) */}
                <rect
                  x="294"
                  y="58"
                  width="64"
                  height="42"
                  fill="none"
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth="1.2"
                  strokeDasharray="4 2"
                />
                <text
                  x="294"
                  y="50"
                  fill="hsl(var(--muted-foreground))"
                  fontSize="10"
                  fontFamily="var(--font-body), monospace"
                >
                  ID #56 · rastreado
                </text>

                {/* Linha virtual y = 0.78 (posicionada com folga vertical dos rótulos) */}
                <line
                  x1="22"
                  y1="146"
                  x2="438"
                  y2="146"
                  stroke="hsl(var(--visor-mark))"
                  strokeWidth="2.5"
                />
                <rect x="22" y="126" width="194" height="16" fill="hsl(var(--card))" />
                <text
                  x="26"
                  y="138"
                  fill="hsl(var(--foreground))"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-body), monospace"
                >
                  LINHA VIRTUAL y = 0.78 · (− → +)
                </text>

                {/* Trajetória carro #37 (cruzou descendo, claramente abaixo da linha) */}
                <path
                  d="M 336 106 L 336 196"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <rect
                  x="300"
                  y="182"
                  width="72"
                  height="44"
                  fill="hsl(var(--primary) / 0.14)"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.8"
                />
                <circle cx="336" cy="204" r="3.5" fill="hsl(var(--primary))" />
                <text
                  x="300"
                  y="174"
                  fill="hsl(var(--primary))"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-body), monospace"
                >
                  ID #37 · +1 contado
                </text>
              </svg>
            </div>
            <p className="bench-mono mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Contagem dispara apenas na troca de sinal do produto vetorial 2D por ID único (ja_contados).
            </p>
          </>
        ) : (
          <div className="flex h-full flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">Fluxo em janelas de 30 s</span>
              <span className="bench-mono text-[11px] text-muted-foreground">
                Média: 7,3 / 30 s (14,6/min)
              </span>
            </div>

            <div className="relative my-3 flex-1 border border-border bg-card px-2.5 pt-7 pb-6 sm:px-4">
              {/* Linha tracejada da média posicionada sem colidir com rótulos */}
              <div
                className="pointer-events-none absolute inset-x-2.5 border-t border-dashed border-foreground/45 sm:inset-x-4"
                style={{ bottom: "calc(24px + (100% - 52px) * 0.61)" }}
              >
                <span className="bench-mono absolute left-0 -top-4 bg-card px-1 text-[10px] text-muted-foreground">
                  média 7,3
                </span>
              </div>

              <div className="grid h-full grid-cols-10 items-end gap-1 sm:gap-2">
                {BURST_WINDOWS.map((w, idx) => {
                  const pct = (w.count / 12) * 100;
                  const isGap = w.count === 0;
                  const isPeak = w.count === 11;
                  return (
                    <div key={w.label} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className="bench-mono text-[10px] text-muted-foreground">
                        {w.count}
                      </span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={`w-full ${
                            isPeak
                              ? "bg-primary"
                              : isGap
                                ? "h-[2px] bg-border"
                                : "bg-primary/65"
                          }`}
                          style={isGap ? undefined : { height: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`bench-mono h-3 text-[9px] text-muted-foreground ${
                          idx % 2 === 1 ? "invisible sm:visible" : ""
                        }`}
                      >
                        {w.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="bench-mono text-[11px] leading-relaxed text-muted-foreground">
              Pausa de 64 s sem veículos (0:30–1:30) seguida de rajada de 11 carros/30 s — assinatura de semáforo coordenado.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectEvidencePanel({
  kind,
  cover,
  coverAlt,
}: ProjectEvidencePanelProps) {
  if (kind === "benchmark") {
    return <BenchmarkPanel cover={cover} coverAlt={coverAlt} />;
  }
  return <TrafficPanel />;
}
