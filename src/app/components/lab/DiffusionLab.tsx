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
  prefersReducedMotion,
  useLabPalette,
} from "./shared";

type MetodoGen = "flow" | "difusao";
type FormaAlvo = "anel" | "modos";
type Ponto = [number, number];

interface Par {
  x0: Ponto;
  eps: Ponto;
  curvaSinal: number;
}

const VIEW = 580;
const LIM = 2.9;
const N_PARTICULAS = 42;
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** Gera pares determinísticos (dado x0, ruído gaussiano ε). */
function gerarPares(forma: FormaAlvo): Par[] {
  const rng = mulberry32(forma === "anel" ? 41 : 73);
  const pares: Par[] = [];
  for (let i = 0; i < N_PARTICULAS; i++) {
    let x0: Ponto;
    if (forma === "anel") {
      const ang = (i / N_PARTICULAS) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const raio = 1.65 + gauss(rng) * 0.08;
      x0 = [r4(Math.cos(ang) * raio), r4(Math.sin(ang) * raio)];
    } else {
      const lado = i % 2 === 0 ? -1 : 1;
      x0 = [
        r4(lado * 1.35 + gauss(rng) * 0.24),
        r4(lado * 0.95 + gauss(rng) * 0.24),
      ];
    }
    const eps: Ponto = [r4(gauss(rng) * 0.85), r4(gauss(rng) * 0.85)];
    const curvaSinal = i % 2 === 0 ? 1 : -1;
    pares.push({ x0, eps, curvaSinal });
  }
  return pares;
}

/**
 * Trajetória exata x(t) para t ∈ [0, 1] (0 = dado limpo, 1 = ruído).
 * - Flow Matching: interpolação linear reta x(t) = (1 - t) x0 + t ε (velocidade constante).
 * - Difusão clássica: agendamento trigonométrico VP + curvatura transversal sen(πt)
 *   que exige passos pequenos para o integrador de Euler acompanhar a curva.
 */
function velocidadeExata(par: Par, t: number, metodo: MetodoGen): Ponto {
  const { x0, eps, curvaSinal } = par;
  if (metodo === "flow") {
    return [eps[0] - x0[0], eps[1] - x0[1]];
  }
  const halfPi = Math.PI / 2;
  const dAlpha = -halfPi * Math.sin(halfPi * t);
  const dSigma = halfPi * Math.cos(halfPi * t);
  // Componente transversal proporcional a cos(πt) gera curva em arco típica de caminhos VP/score
  const dx = eps[0] - x0[0];
  const dy = eps[1] - x0[1];
  const perpX = -dy * curvaSinal;
  const perpY = dx * curvaSinal;
  const curv = 0.52 * Math.PI * Math.cos(Math.PI * t);
  return [
    dAlpha * x0[0] + dSigma * eps[0] + curv * perpX,
    dAlpha * x0[1] + dSigma * eps[1] + curv * perpY,
  ];
}

/** Integra de t = 1 até t = 0 em N passos de Euler e devolve todos os vértices + erro final. */
function integrarEuler(pares: Par[], passos: number, metodo: MetodoGen) {
  const dt = 1 / passos;
  const trajetorias: Ponto[][] = [];
  let somaErro = 0;

  for (const par of pares) {
    let px = par.eps[0];
    let py = par.eps[1];
    const tr: Ponto[] = [[px, py]];

    for (let s = 0; s < passos; s++) {
      const t = 1 - s * dt;
      const [vx, vy] = velocidadeExata(par, t, metodo);
      px -= vx * dt;
      py -= vy * dt;
      tr.push([px, py]);
    }
    trajetorias.push(tr);
    somaErro += Math.hypot(px - par.x0[0], py - par.x0[1]);
  }

  return {
    trajetorias,
    erroMedio: somaErro / pares.length,
  };
}

/** Interpola a posição ao longo da poligonal de Euler para um instante t ∈ [0, 1]. */
function posicaoEmT(tr: Ponto[], t: number): Ponto {
  const passos = tr.length - 1;
  const progresso = Math.max(0, Math.min(1, 1 - t)) * passos;
  const i = Math.min(passos - 1, Math.floor(progresso));
  const f = progresso - i;
  const a = tr[i];
  const b = tr[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * Difusão vs. Flow Matching: simula a reconstrução de partículas do ruído (t = 1)
 * até os dados (t = 0) em N passos de Euler, contrastando trajetórias curvas e retas.
 */
export default function DiffusionLab() {
  const palette = useLabPalette();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [metodo, setMetodo] = useState<MetodoGen>("difusao");
  const [forma, setForma] = useState<FormaAlvo>("anel");
  const [passos, setPassos] = useState(4);
  const [tempoT, setTempoT] = useState(0);
  const [animando, setAnimando] = useState(false);

  const pares = useMemo(() => gerarPares(forma), [forma]);
  const simFlow = useMemo(() => integrarEuler(pares, passos, "flow"), [pares, passos]);
  const simDif = useMemo(() => integrarEuler(pares, passos, "difusao"), [pares, passos]);
  const simAtiva = metodo === "flow" ? simFlow : simDif;

  const alternarAnimacao = () => {
    if (animando) {
      setAnimando(false);
      return;
    }
    if (prefersReducedMotion()) {
      setTempoT(tempoT > 0.5 ? 0 : 1);
      return;
    }
    setTempoT(1);
    setAnimando(true);
  };

  useEffect(() => {
    if (!animando) return;
    let raf = 0;
    let ultimo = performance.now();
    const tick = (agora: number) => {
      const delta = (agora - ultimo) / 1000;
      ultimo = agora;
      setTempoT((atual) => {
        const prox = atual - delta * 0.42;
        if (prox <= 0) {
          setAnimando(false);
          return 0;
        }
        return prox;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animando]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const X = (x: number) => ((x + LIM) / (2 * LIM)) * VIEW;
    const Y = (y: number) => ((LIM - y) / (2 * LIM)) * VIEW;

    ctx.fillStyle = palette.card;
    ctx.fillRect(0, 0, VIEW, VIEW);

    // Grade cartesiana sutil
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(X(k), 0);
      ctx.lineTo(X(k), VIEW);
      ctx.moveTo(0, Y(k));
      ctx.lineTo(VIEW, Y(k));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Alvos reais x0 (círculos vazados de referência)
    for (const par of pares) {
      ctx.strokeStyle = palette.muted;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(X(par.x0[0]), Y(par.x0[1]), 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Trajetórias de Euler de t = 1 até o instante atual t
    const corAtiva = metodo === "flow" ? palette.a : palette.b;
    const progresso = (1 - tempoT) * passos;
    const idxMax = Math.floor(progresso);

    simAtiva.trajetorias.forEach((tr) => {
      ctx.strokeStyle = corAtiva;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(X(tr[0][0]), Y(tr[0][1]));
      for (let k = 1; k <= Math.min(idxMax, tr.length - 1); k++) {
        ctx.lineTo(X(tr[k][0]), Y(tr[k][1]));
      }
      const posAtual = posicaoEmT(tr, tempoT);
      ctx.lineTo(X(posAtual[0]), Y(posAtual[1]));
      ctx.stroke();

      // Pontinhos discretos nos vértices dos passos de Euler
      ctx.fillStyle = corAtiva;
      ctx.globalAlpha = 0.45;
      for (let k = 1; k <= Math.min(idxMax, tr.length - 1); k++) {
        ctx.beginPath();
        ctx.arc(X(tr[k][0]), Y(tr[k][1]), 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;

    // Partículas reconstruídas no instante atual t
    simAtiva.trajetorias.forEach((tr) => {
      const [px, py] = posicaoEmT(tr, tempoT);
      ctx.fillStyle = corAtiva;
      ctx.beginPath();
      ctx.arc(X(px), Y(py), 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.card;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });

    // Rótulo de tempo no canto
    ctx.font = "600 11px ui-monospace, monospace";
    ctx.fillStyle = palette.fg;
    ctx.textAlign = "left";
    ctx.fillText(
      `t = ${num(tempoT)}  (${tempoT > 0.85 ? "ruído puro" : tempoT < 0.05 ? "saída gerada" : "reconstruindo..."})`,
      14,
      22,
    );
  }, [palette, pares, simAtiva, metodo, tempoT, passos]);

  const maxErroBarra = Math.max(simDif.erroMedio, simFlow.erroMedio, 0.5);

  return (
    <div>
      <Controles>
        <Segmented<MetodoGen>
          label="Trajetória"
          value={metodo}
          onChange={setMetodo}
          options={[
            { value: "difusao", label: "Difusão (curva)" },
            { value: "flow", label: "Flow Matching (reta)" },
          ]}
        />
        <Segmented<FormaAlvo>
          label="Distribuição alvo"
          value={forma}
          onChange={setForma}
          options={[
            { value: "anel", label: "Anel" },
            { value: "modos", label: "Dois modos" },
          ]}
        />
        <Slider
          label="Passos de amostragem (N)"
          value={passos}
          min={2}
          max={24}
          step={1}
          onChange={setPassos}
          display={`N = ${passos}`}
        />
        <Slider
          label="Tempo (1=ruído → 0=dado)"
          value={tempoT}
          min={0}
          max={1}
          step={0.02}
          onChange={(v) => {
            setAnimando(false);
            setTempoT(v);
          }}
          display={`t = ${num(tempoT)}`}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={alternarAnimacao}
            className="inline-grid place-items-center border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span className={`col-start-1 row-start-1 ${animando ? "invisible" : "visible"}`}>
              Animar 1 → 0
            </span>
            <span className={`col-start-1 row-start-1 ${animando ? "visible" : "invisible"}`}>
              Pausar
            </span>
          </button>
          <LabButton
            onClick={() => {
              setAnimando(false);
              setTempoT(0);
            }}
          >
            Ir para t = 0
          </LabButton>
        </div>
      </Controles>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Painel
          rotulo={metodo === "flow" ? "Flow Matching" : "Difusão clássica"}
          titulo={`Integração em ${passos} passos (Δt = ${num(1 / passos, 3)})`}
        >
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            className={canvasClass}
            aria-label={`Simulação de ${metodo === "flow" ? "Flow Matching" : "Difusão"} reconstruindo a forma ${forma} em ${passos} passos.`}
          />
          <div className="lab-mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span>○ Alvo real x₀</span>
            <span
              className={
                metodo === "flow"
                  ? "text-[#008a80] dark:text-[#2ea198]"
                  : "text-[#c9652b] dark:text-[#cc7a38]"
              }
            >
              ● Partícula gerada (passo Δt = {num(1 / passos)})
            </span>
          </div>
        </Painel>

        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Comparador direto de erro para o mesmo N */}
          <div className="border border-border bg-card p-4 space-y-3">
            <span className="lab-mono block text-xs uppercase tracking-[0.15em] text-muted-foreground">
              Erro médio em t = 0 usando exatamente N = {passos} passos
            </span>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-foreground">Difusão (trajetória curva)</span>
                <span className="lab-mono text-[#c9652b] dark:text-[#cc7a38] font-semibold">
                  {num(simDif.erroMedio, 3)}
                </span>
              </div>
              <div className="h-3 border border-border bg-background p-0.5">
                <div
                  className="h-full bg-[#c9652b] dark:bg-[#cc7a38] transition-[width] duration-150"
                  style={{ width: `${Math.max(2, (simDif.erroMedio / maxErroBarra) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-foreground">Flow Matching (trajetória reta)</span>
                <span className="lab-mono text-[#008a80] dark:text-[#2ea198] font-semibold">
                  {num(simFlow.erroMedio, 3)}
                </span>
              </div>
              <div className="h-3 border border-border bg-background p-0.5">
                <div
                  className="h-full bg-[#008a80] dark:bg-[#2ea198] transition-[width] duration-150"
                  style={{ width: `${Math.max(2, (simFlow.erroMedio / maxErroBarra) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Tabela resumo */}
          <table className="w-full tabular-nums border-t border-border">
            <tbody>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Passos de inferência (NFE)
                </th>
                <td className="lab-mono py-2 text-right text-foreground">{passos}</td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Tamanho do passo Δt
                </th>
                <td className="lab-mono py-2 text-right text-foreground">
                  {num(1 / passos, 3)}
                </td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Erro do método ativo
                </th>
                <td className="lab-mono py-2 text-right font-semibold text-foreground">
                  {num(simAtiva.erroMedio, 3)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="text-muted-foreground leading-relaxed">
            <Formula
              block
              tex={
                metodo === "flow"
                  ? String.raw`x_t = (1 - t)\,x_0 + t\,\varepsilon, \qquad v_\theta(x_t, t) \approx \varepsilon - x_0`
                  : String.raw`x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1 - \bar{\alpha}_t}\,\varepsilon, \qquad x_{t-\Delta t} = x_t - \Delta t\, f_\theta(x_t, t)`
              }
            />
            <p className="mt-2">
              Com <span className="lab-mono text-foreground">N = 4</span> passos, o passo largo de
              Euler sai pela tangente nas trajetórias curvas da difusão e desmancha o anel. Em
              trajetórias retas (Flow Matching), a velocidade é constante — por isso modelos como
              Flux e SD3 geram imagens nítidas com muito menos passos.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
