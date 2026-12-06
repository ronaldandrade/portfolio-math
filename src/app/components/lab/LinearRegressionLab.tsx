"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Controles,
  Formula,
  LabButton,
  Painel,
  Segmented,
  Slider,
  canvasClass,
  gauss,
  mulberry32,
  relPos,
  useLabPalette,
} from "./shared";

type Ponto = [number, number];
type ModoErro = "quadrados" | "linhas" | "oculto";

const VIEW = 600;
const MIN_X = 0;
const MAX_X = 10;
const MIN_Y = 0;
const MAX_Y = 10;
const MAX_PONTOS = 60;

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");

/** Gera nuvem linear sintética determinística (mesma no SSR e no navegador). */
function gerarAmostra(seed: number): Ponto[] {
  const rng = mulberry32(seed);
  const pts: Ponto[] = [];
  for (let i = 0; i < 18; i++) {
    const x = 0.8 + (i / 17) * 8.2 + (rng() - 0.5) * 0.35;
    const y = 1.85 + 0.62 * x + gauss(rng) * 0.72;
    pts.push([
      r3(Math.max(0.4, Math.min(9.6, x))),
      r3(Math.max(0.4, Math.min(9.6, y))),
    ]);
  }
  return pts;
}

interface AjusteOls {
  w: number;
  b: number;
  mse: number;
  r2: number;
}

/** Mínimos quadrados ordinários (solução fechada) para um conjunto de pontos. */
function calcularOls(pontos: Ponto[]): AjusteOls | null {
  const n = pontos.length;
  if (n < 2) return null;
  let mx = 0;
  let my = 0;
  for (const [x, y] of pontos) {
    mx += x;
    my += y;
  }
  mx /= n;
  my /= n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const [x, y] of pontos) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
    syy += (y - my) ** 2;
  }
  if (sxx < 1e-9) return null;
  const w = sxy / sxx;
  const b = my - w * mx;
  let sse = 0;
  for (const [x, y] of pontos) {
    sse += (y - (w * x + b)) ** 2;
  }
  const mse = sse / n;
  const r2 = syy > 1e-9 ? 1 - sse / syy : 1;
  return { w, b, mse, r2 };
}

function avaliarReta(pontos: Ponto[], w: number, b: number) {
  const n = pontos.length;
  if (n < 2) return null;
  const my = pontos.reduce((s, p) => s + p[1], 0) / n;
  let sse = 0;
  let sst = 0;
  for (const [x, y] of pontos) {
    sse += (y - (w * x + b)) ** 2;
    sst += (y - my) ** 2;
  }
  const mse = sse / n;
  const rmse = Math.sqrt(mse);
  const r2 = sst > 1e-9 ? 1 - sse / sst : 1;
  return { mse, rmse, r2, sse };
}

const INICIAL = gerarAmostra(17);
const OLS_INICIAL = calcularOls(INICIAL)!;

/**
 * Regressão linear interativa: adicione ou arraste pontos, ajuste w e b manualmente
 * observando os quadrados dos resíduos, ou encontre a reta ótima por mínimos quadrados.
 */
export default function LinearRegressionLab() {
  const palette = useLabPalette();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arrastando = useRef<number | null>(null);

  const [seed, setSeed] = useState(17);
  const [pontos, setPontos] = useState<Ponto[]>(INICIAL);
  const [w, setW] = useState(() => Math.round(OLS_INICIAL.w * 20) / 20);
  const [b, setB] = useState(() => Math.round(OLS_INICIAL.b * 10) / 10);
  const [modoErro, setModoErro] = useState<ModoErro>("quadrados");
  const [seguirOls, setSeguirOls] = useState(true);

  const ols = useMemo(() => calcularOls(pontos), [pontos]);
  const wAtivo = seguirOls && ols ? ols.w : w;
  const bAtivo = seguirOls && ols ? ols.b : b;
  const metricas = useMemo(
    () => avaliarReta(pontos, wAtivo, bAtivo),
    [pontos, wAtivo, bAtivo],
  );

  const paraPlano = (e: React.PointerEvent<HTMLCanvasElement>): Ponto => {
    const { u, v } = relPos(e, e.currentTarget);
    const x = MIN_X + u * (MAX_X - MIN_X);
    const y = MAX_Y - v * (MAX_Y - MIN_Y);
    return [r3(Math.max(0.2, Math.min(9.8, x))), r3(Math.max(0.2, Math.min(9.8, y)))];
  };

  const aoPressionar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = paraPlano(e);
    let alvo = -1;
    let menorDist = 0.42;
    pontos.forEach((p, i) => {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < menorDist) {
        menorDist = d;
        alvo = i;
      }
    });
    if (alvo >= 0) {
      arrastando.current = alvo;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (pontos.length >= MAX_PONTOS) return;
    setPontos((prev) => [...prev, [x, y]]);
  };

  const aoMover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = arrastando.current;
    if (i === null) return;
    const novo = paraPlano(e);
    setPontos((prev) => prev.map((p, j) => (j === i ? novo : p)));
  };

  const aoSoltar = () => {
    arrastando.current = null;
  };

  const ajustarManualW = (v: number) => {
    if (seguirOls && ols) setB(r3(ols.b));
    setSeguirOls(false);
    setW(v);
  };

  const ajustarManualB = (v: number) => {
    if (seguirOls && ols) setW(r3(ols.w));
    setSeguirOls(false);
    setB(v);
  };

  const aplicarOls = () => {
    if (!ols) return;
    setW(r3(ols.w));
    setB(r3(ols.b));
    setSeguirOls(true);
  };

  const plantarOutlier = () => {
    if (pontos.length >= MAX_PONTOS) return;
    setPontos((prev) => [...prev, [8.9, 1.3]]);
  };

  const novaAmostra = () => {
    const prox = seed + 1;
    setSeed(prox);
    setPontos(gerarAmostra(prox));
    setSeguirOls(true);
  };

  const limpar = () => {
    setPontos([]);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const X = (x: number) => ((x - MIN_X) / (MAX_X - MIN_X)) * VIEW;
    const Y = (y: number) => ((MAX_Y - y) / (MAX_Y - MIN_Y)) * VIEW;

    ctx.fillStyle = palette.card;
    ctx.fillRect(0, 0, VIEW, VIEW);

    // Grade 1 × 1
    ctx.lineWidth = 1;
    for (let k = 0; k <= 10; k++) {
      ctx.strokeStyle = palette.grid;
      ctx.globalAlpha = k === 0 || k === 10 ? 0.85 : 0.45;
      ctx.beginPath();
      ctx.moveTo(X(k), 0);
      ctx.lineTo(X(k), VIEW);
      ctx.moveTo(0, Y(k));
      ctx.lineTo(VIEW, Y(k));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Rótulos discretos dos eixos
    ctx.font = "500 11px ui-monospace, monospace";
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "right";
    ctx.fillText("x →", VIEW - 10, VIEW - 10);
    ctx.textAlign = "left";
    ctx.fillText("↑ y", 10, 18);

    // Resíduos (quadrados ou segmentos)
    if (pontos.length >= 2 && modoErro !== "oculto") {
      for (const [x, y] of pontos) {
        const yHat = wAtivo * x + bAtivo;
        const px = X(x);
        const py = Y(y);
        const pyHat = Y(yHat);
        const lado = Math.abs(py - pyHat);
        const top = Math.min(py, pyHat);

        if (modoErro === "quadrados") {
          ctx.fillStyle = palette.b;
          ctx.globalAlpha = 0.14;
          const xSq = px + lado <= VIEW - 4 ? px : px - lado;
          ctx.fillRect(xSq, top, lado, lado);
          ctx.globalAlpha = 0.45;
          ctx.strokeStyle = palette.b;
          ctx.lineWidth = 1;
          ctx.strokeRect(xSq, top, lado, lado);
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = palette.b;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, pyHat);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Reta OLS de referência (tracejada) quando o usuário está no ajuste manual
    if (ols && !seguirOls) {
      ctx.strokeStyle = palette.a;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(X(MIN_X), Y(ols.w * MIN_X + ols.b));
      ctx.lineTo(X(MAX_X), Y(ols.w * MAX_X + ols.b));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Reta ativa y = w x + b
    if (pontos.length >= 2) {
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(MIN_X), Y(wAtivo * MIN_X + bAtivo));
      ctx.lineTo(X(MAX_X), Y(wAtivo * MAX_X + bAtivo));
      ctx.stroke();
    }

    // Pontos de dados
    for (const [x, y] of pontos) {
      ctx.fillStyle = palette.fg;
      ctx.beginPath();
      ctx.arc(X(x), Y(y), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.card;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Estado com menos de 2 pontos
    if (pontos.length < 2) {
      ctx.fillStyle = palette.muted;
      ctx.font = "600 13px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        "Clique no plano para adicionar pelo menos 2 pontos",
        VIEW / 2,
        VIEW / 2,
      );
    }
  }, [palette, pontos, wAtivo, bAtivo, modoErro, ols, seguirOls]);

  const razaoOtimo =
    metricas && ols && metricas.mse > 1e-9
      ? Math.min(100, (ols.mse / metricas.mse) * 100)
      : 100;

  return (
    <div>
      <Controles>
        <Slider
          label="Inclinação (w)"
          value={Math.max(-1.5, Math.min(2.5, wAtivo))}
          min={-1.5}
          max={2.5}
          step={0.05}
          onChange={ajustarManualW}
          display={`w = ${num(wAtivo)}`}
        />
        <Slider
          label="Intercepto (b)"
          value={Math.max(-2, Math.min(8, bAtivo))}
          min={-2}
          max={8}
          step={0.1}
          onChange={ajustarManualB}
          display={`b = ${num(bAtivo)}`}
        />
        <Segmented<ModoErro>
          label="Resíduos"
          value={modoErro}
          onChange={setModoErro}
          options={[
            { value: "quadrados", label: "Quadrados" },
            { value: "linhas", label: "Linhas" },
            { value: "oculto", label: "Ocultar" },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={aplicarOls}
            disabled={!ols}
            className="border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Mínimos quadrados (OLS)
          </button>
          <LabButton onClick={plantarOutlier}>Plantar outlier</LabButton>
          <LabButton onClick={novaAmostra}>Nova amostra</LabButton>
          <LabButton onClick={limpar}>Limpar</LabButton>
        </div>
      </Controles>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Painel
          rotulo="Ajuste no plano"
          titulo="Clique para criar pontos ou arraste qualquer ponto"
        >
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            className={`${canvasClass} cursor-crosshair`}
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            aria-label="Plano de regressão linear interativo com pontos arrastáveis e quadrados dos resíduos."
          />
          <div className="lab-mono mt-1 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              <span className="text-primary">━</span> Reta atual ·{" "}
              <span className="text-[#c9652b] dark:text-[#cc7a38]">■</span> Erro (y − ŷ)²
              {!seguirOls && (
                <>
                  {" · "}
                  <span className="text-[#008a80] dark:text-[#2ea198]">┄</span> Ótimo OLS
                </>
              )}
            </span>
            <span>
              {pontos.length}/{MAX_PONTOS} pontos
            </span>
          </div>
        </Painel>

        <div className="min-w-0 flex flex-col gap-6 text-sm">
          {metricas && ols ? (
            <>
              {/* Comparador com o ótimo global */}
              <div>
                <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">
                  <span>Proximidade do ótimo OLS</span>
                  <span className="lab-mono text-foreground">
                    {seguirOls ? "Ótimo exato (100%)" : `${num(razaoOtimo, 0)}% do mínimo`}
                  </span>
                </div>
                <div className="h-4 border border-border bg-card p-0.5">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      seguirOls ? "bg-[#008a80] dark:bg-[#2ea198]" : "bg-primary"
                    }`}
                    style={{ width: `${razaoOtimo.toFixed(1)}%` }}
                  />
                </div>
              </div>

              <table className="w-full tabular-nums border-t border-border">
                <tbody>
                  <tr className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                      Equação atual
                    </th>
                    <td className="lab-mono py-2.5 text-right text-foreground">
                      ŷ = {num(wAtivo)}x {bAtivo >= 0 ? "+" : "−"} {num(Math.abs(bAtivo))}
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                      Erro quadrático médio (MSE)
                    </th>
                    <td className="lab-mono py-2.5 text-right text-foreground">
                      {num(metricas.mse, 3)}{" "}
                      {!seguirOls && (
                        <span className="text-muted-foreground">(mín. {num(ols.mse, 3)})</span>
                      )}
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                      Raiz do erro (RMSE)
                    </th>
                    <td className="lab-mono py-2.5 text-right text-foreground">
                      {num(metricas.rmse, 3)}
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                      Coeficiente R²
                    </th>
                    <td
                      className={`lab-mono py-2.5 text-right font-semibold ${
                        metricas.r2 >= 0.7
                          ? "text-[#008a80] dark:text-[#2ea198]"
                          : metricas.r2 < 0
                            ? "text-[#c9652b] dark:text-[#cc7a38]"
                            : "text-foreground"
                      }`}
                    >
                      {num(metricas.r2, 3)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <div className="border border-border bg-card p-5 space-y-3">
              <p className="font-semibold text-foreground">
                Faltam pontos para definir uma reta.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Clique em pelo menos dois locais do plano ao lado ou restaure a amostra inicial
                para calcular os mínimos quadrados.
              </p>
              <LabButton onClick={novaAmostra} primary>
                Restaurar amostra
              </LabButton>
            </div>
          )}

          <div className="text-muted-foreground leading-relaxed">
            <Formula
              block
              tex={String.raw`\text{MSE}(w, b) = \frac{1}{n}\sum_{i=1}^{n}(y_i - (w x_i + b))^2, \qquad w^* = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}`}
            />
            <p className="mt-2">
              Cada quadrado laranja no gráfico tem área <Formula tex={String.raw`(y_i - \hat{y}_i)^2`} />.
              Como o erro é elevado ao quadrado, clique em{" "}
              <strong className="text-foreground">Plantar outlier</strong> e veja como um único
              ponto distante puxa a reta inteira para baixo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
