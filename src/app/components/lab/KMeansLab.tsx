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
  hexToRgb,
  mixRgb,
  mulberry32,
  useLabPalette,
} from "./shared";

type DistId = "grupos" | "alongado" | "uniforme";
type FaseKm = "atribuir" | "mover";
type Ponto = [number, number];

const VIEW = 600;
const GRID_VORONOI = 150;
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");

/** Cinco cores inspiradas na carta de calibração do laboratório (alto contraste em claro e escuro). */
const CORES_LIGHT = ["#1d4f91", "#008a80", "#c9652b", "#8a5a2b", "#6f4b8e"];
const CORES_DARK = ["#7fb0ea", "#2ea198", "#cc7a38", "#c99555", "#b28cd4"];

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

function gerarPontos(dist: DistId, seed: number): Ponto[] {
  const rng = mulberry32(seed);
  const pts: Ponto[] = [];
  if (dist === "grupos") {
    const centros: Ponto[] = [
      [0.26, 0.72],
      [0.74, 0.7],
      [0.48, 0.25],
    ];
    for (let i = 0; i < 66; i++) {
      const c = centros[i % 3];
      const x = Math.max(0.05, Math.min(0.95, c[0] + gauss(rng) * 0.095));
      const y = Math.max(0.05, Math.min(0.95, c[1] + gauss(rng) * 0.095));
      pts.push([r4(x), r4(y)]);
    }
  } else if (dist === "alongado") {
    const centros: [number, number, number][] = [
      [0.32, 0.68, 0.16],
      [0.68, 0.34, 0.16],
    ];
    for (let i = 0; i < 66; i++) {
      const [cx, cy, sx] = centros[i % 2];
      const u = gauss(rng) * sx;
      const v = gauss(rng) * 0.045;
      const x = Math.max(0.05, Math.min(0.95, cx + u * 0.85 - v * 0.5));
      const y = Math.max(0.05, Math.min(0.95, cy + u * 0.5 + v * 0.85));
      pts.push([r4(x), r4(y)]);
    }
  } else {
    for (let i = 0; i < 66; i++) {
      pts.push([r4(0.07 + rng() * 0.86), r4(0.07 + rng() * 0.86)]);
    }
  }
  return pts;
}

function sortearCentroides(pontos: Ponto[], k: number, seed: number): Ponto[] {
  const rng = mulberry32(seed);
  const indices = new Set<number>();
  const out: Ponto[] = [];
  let tentativas = 0;
  while (out.length < k && tentativas < 200) {
    tentativas++;
    const idx = Math.floor(rng() * pontos.length);
    if (!indices.has(idx)) {
      indices.add(idx);
      out.push([pontos[idx][0], pontos[idx][1]]);
    }
  }
  return out;
}

function atribuirGrupos(pontos: Ponto[], centroides: Ponto[]): number[] {
  return pontos.map(([x, y]) => {
    let melhor = 0;
    let menorD = Infinity;
    centroides.forEach(([cx, cy], k) => {
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d < menorD) {
        menorD = d;
        melhor = k;
      }
    });
    return melhor;
  });
}

function calcularInercia(pontos: Ponto[], centroides: Ponto[], grupos: number[]): number {
  let sse = 0;
  for (let i = 0; i < pontos.length; i++) {
    const c = centroides[grupos[i]];
    if (!c) continue;
    sse += (pontos[i][0] - c[0]) ** 2 + (pontos[i][1] - c[1]) ** 2;
  }
  return sse;
}

interface EstadoKm {
  centroides: Ponto[];
  anteriores: Ponto[] | null;
  grupos: number[];
  fase: FaseKm;
  iteracao: number;
  mudaram: number;
  convergiu: boolean;
  historicoSse: number[];
}

function iniciarEstado(pontos: Ponto[], k: number, initSeed: number): EstadoKm {
  const centroides = sortearCentroides(pontos, k, initSeed);
  const grupos = atribuirGrupos(pontos, centroides);
  const sse0 = calcularInercia(pontos, centroides, grupos);
  return {
    centroides,
    anteriores: null,
    grupos,
    fase: "mover",
    iteracao: 0,
    mudaram: pontos.length,
    convergiu: false,
    historicoSse: [sse0],
  };
}

/**
 * K-Means passo a passo: alterne entre atribuir cada ponto ao centroide mais próximo
 * e mover cada centroide para a média do seu grupo até a inércia (SSE) convergir.
 */
export default function KMeansLab() {
  const palette = useLabPalette();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [dist, setDist] = useState<DistId>("grupos");
  const [k, setK] = useState(3);
  const [dataSeed, setDataSeed] = useState(21);
  const [initSeed, setInitSeed] = useState(101);

  const pontos = useMemo(() => gerarPontos(dist, dataSeed), [dist, dataSeed]);
  const [estado, setEstado] = useState<EstadoKm>(() =>
    iniciarEstado(gerarPontos("grupos", 21), 3, 101),
  );

  const reiniciarCom = (novoDist: DistId, novoK: number, dSeed: number, iSeed: number) => {
    const novosPontos = gerarPontos(novoDist, dSeed);
    setDist(novoDist);
    setK(novoK);
    setDataSeed(dSeed);
    setInitSeed(iSeed);
    setEstado(iniciarEstado(novosPontos, novoK, iSeed));
  };

  const avancarPasso = () => {
    if (estado.convergiu) {
      setEstado(iniciarEstado(pontos, k, initSeed));
      return;
    }

    if (estado.fase === "mover") {
      // Recalcula cada centroide como a média dos pontos atribuídos
      const somas = Array.from({ length: k }, () => [0, 0, 0]);
      pontos.forEach(([x, y], i) => {
        const g = estado.grupos[i];
        somas[g][0] += x;
        somas[g][1] += y;
        somas[g][2] += 1;
      });
      const novosCentroides: Ponto[] = estado.centroides.map((c, idx) =>
        somas[idx][2] > 0
          ? [r4(somas[idx][0] / somas[idx][2]), r4(somas[idx][1] / somas[idx][2])]
          : c,
      );
      const deslocamento = novosCentroides.reduce(
        (acc, c, idx) => acc + Math.hypot(c[0] - estado.centroides[idx][0], c[1] - estado.centroides[idx][1]),
        0,
      );
      const sse = calcularInercia(pontos, novosCentroides, estado.grupos);
      const parou = deslocamento < 1e-4;
      setEstado({
        ...estado,
        anteriores: estado.centroides,
        centroides: novosCentroides,
        fase: "atribuir",
        iteracao: estado.iteracao + 1,
        convergiu: parou,
        historicoSse: [...estado.historicoSse, sse],
      });
    } else {
      // Reatribui cada ponto ao centroide mais próximo
      const novosGrupos = atribuirGrupos(pontos, estado.centroides);
      let mudaram = 0;
      for (let i = 0; i < novosGrupos.length; i++) {
        if (novosGrupos[i] !== estado.grupos[i]) mudaram++;
      }
      const sse = calcularInercia(pontos, estado.centroides, novosGrupos);
      setEstado({
        ...estado,
        anteriores: null,
        grupos: novosGrupos,
        fase: "mover",
        mudaram,
        convergiu: mudaram === 0,
        historicoSse: [...estado.historicoSse, sse],
      });
    }
  };

  const ehEscuro = palette.bg === "#15171a";
  const cores = ehEscuro ? CORES_DARK : CORES_LIGHT;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const X = (x: number) => x * VIEW;
    const Y = (y: number) => (1 - y) * VIEW;

    // 1. Regiões de Voronoi em resolução 150×150 escaladas com suavidade
    const off = document.createElement("canvas");
    off.width = GRID_VORONOI;
    off.height = GRID_VORONOI;
    const octx = off.getContext("2d");
    if (octx) {
      const img = octx.createImageData(GRID_VORONOI, GRID_VORONOI);
      const baseRgb = hexToRgb(palette.card);
      const clusterRgbs = estado.centroides.map((_, idx) =>
        mixRgb(baseRgb, hexToRgb(cores[idx % cores.length]), ehEscuro ? 0.19 : 0.14),
      );
      for (let py = 0; py < GRID_VORONOI; py++) {
        const y = 1 - (py + 0.5) / GRID_VORONOI;
        for (let px = 0; px < GRID_VORONOI; px++) {
          const x = (px + 0.5) / GRID_VORONOI;
          let melhor = 0;
          let menor = Infinity;
          for (let c = 0; c < estado.centroides.length; c++) {
            const dx = x - estado.centroides[c][0];
            const dy = y - estado.centroides[c][1];
            const d = dx * dx + dy * dy;
            if (d < menor) {
              menor = d;
              melhor = c;
            }
          }
          const rgb = clusterRgbs[melhor];
          const idx = (py * GRID_VORONOI + px) * 4;
          img.data[idx] = rgb[0];
          img.data[idx + 1] = rgb[1];
          img.data[idx + 2] = rgb[2];
          img.data[idx + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.drawImage(off, 0, 0, VIEW, VIEW);
    }

    // 2. Linhas sutis ligando cada ponto ao seu centroide
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < pontos.length; i++) {
      const g = estado.grupos[i];
      const c = estado.centroides[g];
      if (!c) continue;
      ctx.strokeStyle = cores[g % cores.length];
      ctx.beginPath();
      ctx.moveTo(X(pontos[i][0]), Y(pontos[i][1]));
      ctx.lineTo(X(c[0]), Y(c[1]));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3. Pontos coloridos por grupo atribuído
    for (let i = 0; i < pontos.length; i++) {
      const g = estado.grupos[i];
      ctx.fillStyle = cores[g % cores.length];
      ctx.beginPath();
      ctx.arc(X(pontos[i][0]), Y(pontos[i][1]), 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.card;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 4. Rastro da movimentação recente dos centroides
    if (estado.anteriores) {
      estado.centroides.forEach((c, idx) => {
        const ant = estado.anteriores![idx];
        if (!ant) return;
        ctx.strokeStyle = palette.fg;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(X(ant[0]), Y(ant[1]));
        ctx.lineTo(X(c[0]), Y(c[1]));
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // 5. Centroides destacados (quadrado com cruz central)
    estado.centroides.forEach(([cx, cy], idx) => {
      const px = X(cx);
      const py = Y(cy);
      const cor = cores[idx % cores.length];
      ctx.fillStyle = palette.card;
      ctx.strokeStyle = cor;
      ctx.lineWidth = 3;
      ctx.fillRect(px - 10, py - 10, 20, 20);
      ctx.strokeRect(px - 10, py - 10, 20, 20);
      ctx.beginPath();
      ctx.moveTo(px - 5, py);
      ctx.lineTo(px + 5, py);
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px, py + 5);
      ctx.stroke();
    });
  }, [palette, pontos, estado, cores, ehEscuro]);

  const sseAtual = estado.historicoSse[estado.historicoSse.length - 1] ?? 0;
  const sseMax = Math.max(...estado.historicoSse, 0.01);
  const tamanhos = Array.from({ length: k }, (_, idx) =>
    estado.grupos.filter((g) => g === idx).length,
  );

  return (
    <div>
      <Controles>
        <Slider
          label="Número de grupos (K)"
          value={k}
          min={2}
          max={5}
          step={1}
          onChange={(novoK) => reiniciarCom(dist, novoK, dataSeed, initSeed)}
          display={`K = ${k}`}
        />
        <Segmented<DistId>
          label="Distribuição"
          value={dist}
          onChange={(novoDist) => reiniciarCom(novoDist, k, dataSeed, initSeed)}
          options={[
            { value: "grupos", label: "3 nuvens" },
            { value: "alongado", label: "Elipses" },
            { value: "uniforme", label: "Espalhado" },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={avancarPasso}
            className="inline-grid place-items-center border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span className={`col-start-1 row-start-1 ${estado.convergiu ? "invisible" : "visible"}`}>
              Próximo passo
            </span>
            <span className={`col-start-1 row-start-1 ${estado.convergiu ? "visible" : "invisible"}`}>
              Rodar de novo
            </span>
          </button>
          <LabButton onClick={() => reiniciarCom(dist, k, dataSeed, initSeed + 17)}>
            Novos centroides
          </LabButton>
          <LabButton onClick={() => reiniciarCom(dist, k, dataSeed + 7, initSeed + 3)}>
            Nova amostra
          </LabButton>
        </div>
      </Controles>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Painel
          rotulo={
            estado.convergiu
              ? `Convergiu (${estado.iteracao} ${estado.iteracao === 1 ? "iteração" : "iterações"})`
              : `Próxima ação: ${estado.fase === "mover" ? "mover centroides" : "atribuir pontos"}`
          }
          titulo="Células de Voronoi e deslocamento dos centroides"
        >
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            className={canvasClass}
            aria-label={`Agrupamento K-Means com ${k} grupos, iteração ${estado.iteracao}.`}
          />
          <p className="lab-mono mt-1 text-[11px] text-muted-foreground">
            Cada quadrado com cruz é um centroide μₖ. O fundo colorido marca a região mais próxima
            de cada centroide.
          </p>
        </Painel>

        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Status do passo */}
          <div className="border border-border bg-card p-4 space-y-1.5">
            <span
              className={`lab-mono text-xs uppercase tracking-[0.15em] font-semibold ${
                estado.convergiu ? "text-[#008a80] dark:text-[#2ea198]" : "text-primary"
              }`}
            >
              {estado.convergiu
                ? `Convergiu após ${estado.iteracao} ${estado.iteracao === 1 ? "iteração" : "iterações"}`
                : estado.fase === "mover"
                  ? "Etapa 2 · Mover centroides"
                  : "Etapa 1 · Atribuir pontos"}
            </span>
            <p className="text-muted-foreground leading-relaxed">
              {estado.convergiu
                ? "Nenhum ponto trocou de grupo e os centroides estabilizaram. Teste 'Novos centroides' para ver se outra partida encontra um mínimo diferente."
                : estado.fase === "mover"
                  ? "Os pontos já estão ligados ao centroide mais próximo. No próximo passo, cada μₖ vai para a média do seu grupo."
                  : "Os centroides se moveram para o centro dos seus grupos. No próximo passo, cada ponto verifica se ficou mais perto de outro μₖ."}
            </p>
          </div>

          {/* Queda da inércia (SSE) por passo */}
          <div>
            <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">
              <span>Histórico da inércia (SSE)</span>
              <span className="lab-mono text-foreground">{num(sseAtual, 3)}</span>
            </div>
            <div className="grid h-20 grid-cols-12 items-end gap-1.5 border border-border bg-card p-3">
              {estado.historicoSse.slice(-12).map((val, i, arr) => (
                <div
                  key={i}
                  className={`w-full ${
                    i === arr.length - 1 ? "bg-primary" : "bg-primary/45"
                  }`}
                  style={{ height: `${Math.max(10, (val / sseMax) * 100)}%` }}
                  title={`Passo ${i}: SSE = ${num(val, 3)}`}
                />
              ))}
            </div>
          </div>

          {/* Tabela de métricas */}
          <table className="w-full tabular-nums border-t border-border">
            <tbody>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Iteração atual
                </th>
                <td className="lab-mono py-2 text-right text-foreground">{estado.iteracao}</td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Inércia atual (SSE)
                </th>
                <td className="lab-mono py-2 text-right text-foreground">{num(sseAtual, 3)}</td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Pontos por grupo
                </th>
                <td className="lab-mono py-2 text-right text-foreground">
                  {tamanhos.map((n, i) => `G${i + 1}:${n}`).join(" · ")}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="text-muted-foreground leading-relaxed">
            <Formula
              block
              tex={String.raw`J = \sum_{k=1}^{K} \sum_{x_i \in C_k} \|x_i - \mu_k\|^2, \qquad \mu_k = \frac{1}{|C_k|}\sum_{x_i \in C_k} x_i`}
            />
            <p className="mt-2">
              A inércia <Formula tex="J" /> nunca sobe de um passo para o outro, por isso o K-Means
              sempre converge. Ainda assim, ele pode estacionar num mínimo local ruim — clique em{" "}
              <strong className="text-foreground">Novos centroides</strong> para comparar partidas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
