"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Controles,
  Formula,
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

type DatasetId = "quadrantes" | "ruido" | "diagonal";
type Criterio = "entropia" | "gini";

interface Amostra {
  x1: number;
  x2: number;
  y: 0 | 1;
}

interface NoArvore {
  folha: boolean;
  profundidade: number;
  n: number;
  n1: number;
  impureza: number;
  pred: 0 | 1;
  prob1: number;
  feature?: 0 | 1;
  limiar?: number;
  ganho?: number;
  esq?: NoArvore;
  dir?: NoArvore;
}

interface Retangulo {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const VIEW = 600;
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");

function impureza(n0: number, n1: number, criterio: Criterio): number {
  const n = n0 + n1;
  if (n === 0) return 0;
  const p0 = n0 / n;
  const p1 = n1 / n;
  if (criterio === "gini") return 1 - (p0 * p0 + p1 * p1);
  let h = 0;
  if (p0 > 0) h -= p0 * Math.log2(p0);
  if (p1 > 0) h -= p1 * Math.log2(p1);
  return h;
}

/** Gera conjuntos determinísticos de treino e teste para cada cenário. */
function gerarDataset(id: DatasetId): { treino: Amostra[]; teste: Amostra[] } {
  const rng = mulberry32(id === "quadrantes" ? 31 : id === "ruido" ? 57 : 83);
  const criar = (total: number): Amostra[] => {
    const out: Amostra[] = [];
    for (let i = 0; i < total; i++) {
      let x1 = 0.06 + rng() * 0.88;
      let x2 = 0.06 + rng() * 0.88;
      let y: 0 | 1 = 0;
      if (id === "quadrantes") {
        y = (x1 > 0.5) === (x2 > 0.5) ? 1 : 0;
        if (rng() < 0.04) y = y === 1 ? 0 : 1;
      } else if (id === "ruido") {
        // Fronteira suave + ruído de rótulo para expor overfitting em profundidades altas
        const curva = 0.5 + 0.16 * Math.sin(x1 * Math.PI * 1.4);
        y = x2 > curva ? 1 : 0;
        if (rng() < 0.18) y = y === 1 ? 0 : 1;
      } else {
        // Fronteira diagonal: expõe a "escada" dos cortes ortogonais
        const jitter = gauss(rng) * 0.03;
        x1 = Math.max(0.05, Math.min(0.95, x1));
        x2 = Math.max(0.05, Math.min(0.95, x2));
        y = x1 + x2 + jitter > 1.0 ? 1 : 0;
      }
      out.push({
        x1: Math.round(x1 * 1000) / 1000,
        x2: Math.round(x2 * 1000) / 1000,
        y,
      });
    }
    return out;
  };
  return { treino: criar(64), teste: criar(48) };
}

/** Treinamento guloso recursivo de árvore de decisão (CART 2D). */
function treinarArvore(
  dados: Amostra[],
  maxProf: number,
  criterio: Criterio,
  prof = 0,
): NoArvore {
  const n = dados.length;
  const n1 = dados.reduce((s, d) => s + d.y, 0);
  const n0 = n - n1;
  const imp = impureza(n0, n1, criterio);
  const pred: 0 | 1 = n1 >= n0 ? 1 : 0;
  const prob1 = n > 0 ? n1 / n : 0.5;

  if (prof >= maxProf || imp < 1e-6 || n < 3) {
    return { folha: true, profundidade: prof, n, n1, impureza: imp, pred, prob1 };
  }

  let melhorGanho = 0;
  let melhorFeat: 0 | 1 = 0;
  let melhorT = 0.5;

  for (const feat of [0, 1] as const) {
    const valores = [...new Set(dados.map((d) => (feat === 0 ? d.x1 : d.x2)))].sort(
      (a, b) => a - b,
    );
    for (let i = 0; i < valores.length - 1; i++) {
      const t = (valores[i] + valores[i + 1]) / 2;
      let e0 = 0;
      let e1 = 0;
      let d0 = 0;
      let d1 = 0;
      for (const p of dados) {
        const v = feat === 0 ? p.x1 : p.x2;
        if (v <= t) {
          if (p.y === 1) e1++;
          else e0++;
        } else {
          if (p.y === 1) d1++;
          else d0++;
        }
      }
      const nE = e0 + e1;
      const nD = d0 + d1;
      if (nE === 0 || nD === 0) continue;
      const ganho =
        imp -
        (nE / n) * impureza(e0, e1, criterio) -
        (nD / n) * impureza(d0, d1, criterio);
      if (ganho > melhorGanho + 1e-9) {
        melhorGanho = ganho;
        melhorFeat = feat;
        melhorT = t;
      }
    }
  }

  if (melhorGanho <= 1e-6) {
    return { folha: true, profundidade: prof, n, n1, impureza: imp, pred, prob1 };
  }

  const esqDados = dados.filter((d) => (melhorFeat === 0 ? d.x1 : d.x2) <= melhorT);
  const dirDados = dados.filter((d) => (melhorFeat === 0 ? d.x1 : d.x2) > melhorT);

  return {
    folha: false,
    profundidade: prof,
    n,
    n1,
    impureza: imp,
    pred,
    prob1,
    feature: melhorFeat,
    limiar: melhorT,
    ganho: melhorGanho,
    esq: treinarArvore(esqDados, maxProf, criterio, prof + 1),
    dir: treinarArvore(dirDados, maxProf, criterio, prof + 1),
  };
}

function prever(no: NoArvore, x1: number, x2: number): 0 | 1 {
  let atual = no;
  while (!atual.folha && atual.esq && atual.dir && atual.limiar !== undefined) {
    const v = atual.feature === 0 ? x1 : x2;
    atual = v <= atual.limiar ? atual.esq : atual.dir;
  }
  return atual.pred;
}

function acuracia(no: NoArvore, dados: Amostra[]): number {
  const certos = dados.reduce((s, d) => s + (prever(no, d.x1, d.x2) === d.y ? 1 : 0), 0);
  return dados.length > 0 ? certos / dados.length : 0;
}

function estatisticas(no: NoArvore): { nos: number; folhas: number; impFolhas: number; total: number } {
  if (no.folha || !no.esq || !no.dir) {
    return { nos: 1, folhas: 1, impFolhas: no.impureza * no.n, total: no.n };
  }
  const e = estatisticas(no.esq);
  const d = estatisticas(no.dir);
  return {
    nos: 1 + e.nos + d.nos,
    folhas: e.folhas + d.folhas,
    impFolhas: e.impFolhas + d.impFolhas,
    total: e.total + d.total,
  };
}

interface CorteDesenho {
  feature: 0 | 1;
  limiar: number;
  rect: Retangulo;
  prof: number;
}

interface FolhaDesenho {
  rect: Retangulo;
  prob1: number;
}

function coletarRegioes(
  no: NoArvore,
  rect: Retangulo,
  folhas: FolhaDesenho[],
  cortes: CorteDesenho[],
) {
  if (no.folha || !no.esq || !no.dir || no.limiar === undefined || no.feature === undefined) {
    folhas.push({ rect, prob1: no.prob1 });
    return;
  }
  cortes.push({ feature: no.feature, limiar: no.limiar, rect, prof: no.profundidade });
  if (no.feature === 0) {
    coletarRegioes(no.esq, { ...rect, x1: no.limiar }, folhas, cortes);
    coletarRegioes(no.dir, { ...rect, x0: no.limiar }, folhas, cortes);
  } else {
    coletarRegioes(no.esq, { ...rect, y1: no.limiar }, folhas, cortes);
    coletarRegioes(no.dir, { ...rect, y0: no.limiar }, folhas, cortes);
  }
}

/**
 * Árvore de decisão interativa: treina CART ao vivo em 2D por Entropia ou Gini,
 * mostra os cortes ortogonais no espaço de features e o overfitting ao aumentar a profundidade.
 */
export default function DecisionTreeLab() {
  const palette = useLabPalette();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [datasetId, setDatasetId] = useState<DatasetId>("ruido");
  const [maxProf, setMaxProf] = useState(2);
  const [criterio, setCriterio] = useState<Criterio>("entropia");
  const [mostrarTeste, setMostrarTeste] = useState<"sim" | "nao">("sim");

  const { treino, teste } = useMemo(() => gerarDataset(datasetId), [datasetId]);
  const arvore = useMemo(
    () => treinarArvore(treino, maxProf, criterio),
    [treino, maxProf, criterio],
  );

  const accTreino = useMemo(() => acuracia(arvore, treino), [arvore, treino]);
  const accTeste = useMemo(() => acuracia(arvore, teste), [arvore, teste]);
  const stats = useMemo(() => estatisticas(arvore), [arvore]);
  const impMediaFolhas = stats.total > 0 ? stats.impFolhas / stats.total : 0;
  const gapOverfit = accTreino - accTeste;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const X = (v: number) => v * VIEW;
    const Y = (v: number) => (1 - v) * VIEW;

    const folhas: FolhaDesenho[] = [];
    const cortes: CorteDesenho[] = [];
    coletarRegioes(arvore, { x0: 0, x1: 1, y0: 0, y1: 1 }, folhas, cortes);

    const corA = hexToRgb(palette.a);
    const corB = hexToRgb(palette.b);
    const corCard = hexToRgb(palette.card);

    ctx.fillStyle = palette.card;
    ctx.fillRect(0, 0, VIEW, VIEW);

    // Regiões retangulares coloridas conforme a proporção de classes na folha
    for (const f of folhas) {
      const alvo = f.prob1 >= 0.5 ? corB : corA;
      const forca = Math.abs(f.prob1 - 0.5) * 2; // 0 = empata, 1 = folha pura
      const rgb = mixRgb(corCard, alvo, 0.12 + forca * 0.24);
      ctx.fillStyle = `rgb(${rgb[0].toFixed(0)}, ${rgb[1].toFixed(0)}, ${rgb[2].toFixed(0)})`;
      const x = X(f.rect.x0);
      const y = Y(f.rect.y1);
      const w = X(f.rect.x1) - x;
      const h = Y(f.rect.y0) - y;
      ctx.fillRect(x, y, w, h);
    }

    // Linhas de corte da árvore (mais grossas quanto mais próximas da raiz)
    for (const c of cortes) {
      ctx.strokeStyle = palette.fg;
      ctx.globalAlpha = Math.max(0.32, 0.9 - c.prof * 0.14);
      ctx.lineWidth = Math.max(1.2, 2.8 - c.prof * 0.4);
      ctx.beginPath();
      if (c.feature === 0) {
        ctx.moveTo(X(c.limiar), Y(c.rect.y0));
        ctx.lineTo(X(c.limiar), Y(c.rect.y1));
      } else {
        ctx.moveTo(X(c.rect.x0), Y(c.limiar));
        ctx.lineTo(X(c.rect.x1), Y(c.limiar));
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Pontos de treino (círculos)
    for (const p of treino) {
      ctx.fillStyle = p.y === 1 ? palette.b : palette.a;
      ctx.beginPath();
      ctx.arc(X(p.x1), Y(p.x2), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.card;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Pontos de teste (losangos vazados/destacados)
    if (mostrarTeste === "sim") {
      for (const p of teste) {
        const px = X(p.x1);
        const py = Y(p.x2);
        const r = 5.5;
        ctx.fillStyle = palette.card;
        ctx.strokeStyle = p.y === 1 ? palette.b : palette.a;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px, py - r);
        ctx.lineTo(px + r, py);
        ctx.lineTo(px, py + r);
        ctx.lineTo(px - r, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Rótulos dos eixos x1 e x2
    ctx.font = "600 12px ui-monospace, monospace";
    ctx.fillStyle = palette.fg;
    ctx.textAlign = "right";
    ctx.fillText("x₁ →", VIEW - 10, VIEW - 10);
    ctx.textAlign = "left";
    ctx.fillText("↑ x₂", 10, 18);
  }, [palette, arvore, treino, teste, mostrarTeste]);

  // Coleta nós até profundidade 2 para desenhar um SVG limpo e sempre legível
  interface NoSvg {
    no: NoArvore;
    x: number;
    y: number;
    paiX?: number;
    paiY?: number;
    ramo?: string;
  }

  const nosSvg = useMemo(() => {
    const lista: NoSvg[] = [];
    const visitar = (
      no: NoArvore,
      x: number,
      y: number,
      span: number,
      paiX?: number,
      paiY?: number,
      ramo?: string,
    ) => {
      lista.push({ no, x, y, paiX, paiY, ramo });
      if (no.folha || no.profundidade >= 2 || !no.esq || !no.dir) return;
      visitar(no.esq, x - span / 2, y + 72, span / 2, x, y, "≤");
      visitar(no.dir, x + span / 2, y + 72, span / 2, x, y, ">");
    };
    visitar(arvore, 240, 32, 224);
    return lista;
  }, [arvore]);

  return (
    <div>
      <Controles>
        <Segmented<DatasetId>
          label="Conjunto de dados"
          value={datasetId}
          onChange={setDatasetId}
          options={[
            { value: "ruido", label: "Com ruído" },
            { value: "quadrantes", label: "Quadrantes" },
            { value: "diagonal", label: "Diagonal" },
          ]}
        />
        <Slider
          label="Profundidade máxima (D)"
          value={maxProf}
          min={1}
          max={6}
          step={1}
          onChange={setMaxProf}
          display={`D = ${maxProf}`}
        />
        <Segmented<Criterio>
          label="Critério de corte"
          value={criterio}
          onChange={setCriterio}
          options={[
            { value: "entropia", label: "Entropia" },
            { value: "gini", label: "Gini" },
          ]}
        />
        <Segmented<"sim" | "nao">
          label="Amostra de teste"
          value={mostrarTeste}
          onChange={setMostrarTeste}
          options={[
            { value: "sim", label: "Mostrar" },
            { value: "nao", label: "Ocultar" },
          ]}
        />
      </Controles>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Painel
          rotulo="Espaço de features"
          titulo="Partições retangulares e cortes alinhados aos eixos"
        >
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            className={canvasClass}
            aria-label={`Regiões de decisão da árvore de profundidade ${maxProf} com critério ${criterio}.`}
          />
          <div className="lab-mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span>● Treino ({treino.length})</span>
            {mostrarTeste === "sim" && <span>◇ Teste ({teste.length})</span>}
            <span className="text-[#008a80] dark:text-[#2ea198]">■ Classe A</span>
            <span className="text-[#c9652b] dark:text-[#cc7a38]">■ Classe B</span>
          </div>
        </Painel>

        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Acurácia Treino vs Teste */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-1.5">
                <span>Acerto no treino</span>
                <span className="lab-mono text-foreground">{num(accTreino * 100, 1)}%</span>
              </div>
              <div className="h-3.5 border border-border bg-card p-0.5">
                <div
                  className="h-full bg-primary transition-[width] duration-150"
                  style={{ width: `${(accTreino * 100).toFixed(1)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-1.5">
                <span>Acerto no teste (generalização)</span>
                <span
                  className={`lab-mono font-semibold ${
                    gapOverfit > 0.14
                      ? "text-[#c9652b] dark:text-[#cc7a38]"
                      : "text-[#008a80] dark:text-[#2ea198]"
                  }`}
                >
                  {num(accTeste * 100, 1)}%
                  {gapOverfit > 0.14 ? " · overfitting" : ""}
                </span>
              </div>
              <div className="h-3.5 border border-border bg-card p-0.5">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    gapOverfit > 0.14
                      ? "bg-[#c9652b] dark:bg-[#cc7a38]"
                      : "bg-[#008a80] dark:bg-[#2ea198]"
                  }`}
                  style={{ width: `${(accTeste * 100).toFixed(1)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Diagrama SVG dos níveis superiores da árvore */}
          <div className="border border-border bg-card p-3">
            <div className="lab-mono mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <span>Estrutura da árvore</span>
              <span>
                {stats.nos} nós · {stats.folhas} folhas
              </span>
            </div>
            <svg
              viewBox="0 0 480 212"
              className="block h-auto w-full"
              role="img"
              aria-label={`Árvore de decisão com ${stats.nos} nós e ${stats.folhas} folhas.`}
            >
              {nosSvg.map((item, idx) =>
                item.paiX !== undefined && item.paiY !== undefined ? (
                  <g key={`edge-${idx}`}>
                    <line
                      x1={item.paiX}
                      y1={item.paiY + 18}
                      x2={item.x}
                      y2={item.y - 18}
                      stroke={palette.grid}
                      strokeWidth="1.5"
                    />
                    <text
                      x={(item.paiX + item.x) / 2 + (item.ramo === "≤" ? -8 : 8)}
                      y={(item.paiY + item.y) / 2 + 2}
                      textAnchor="middle"
                      fill={palette.muted}
                      fontSize="10"
                      fontFamily="var(--font-body), monospace"
                    >
                      {item.ramo}
                    </text>
                  </g>
                ) : null,
              )}

              {nosSvg.map((item, idx) => {
                const { no } = item;
                const truncado = !no.folha && no.profundidade >= 2;
                const corBorda = no.folha
                  ? no.pred === 1
                    ? palette.b
                    : palette.a
                  : palette.primary;
                const titulo =
                  !no.folha && no.limiar !== undefined
                    ? `x${no.feature === 0 ? "₁" : "₂"} ≤ ${num(no.limiar)}`
                    : no.pred === 1
                      ? "Classe B"
                      : "Classe A";
                const sub = truncado
                  ? `continua (${no.n})`
                  : `${criterio === "entropia" ? "H" : "G"}=${num(no.impureza)} · n=${no.n}`;
                return (
                  <g key={`node-${idx}`}>
                    <rect
                      x={item.x - 52}
                      y={item.y - 18}
                      width="104"
                      height="36"
                      fill={palette.bg}
                      stroke={corBorda}
                      strokeWidth={no.profundidade === 0 ? 2 : 1.5}
                      strokeDasharray={truncado ? "3 2" : undefined}
                    />
                    <text
                      x={item.x}
                      y={item.y - 3}
                      textAnchor="middle"
                      fill={palette.fg}
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="var(--font-body), monospace"
                    >
                      {titulo}
                    </text>
                    <text
                      x={item.x}
                      y={item.y + 11}
                      textAnchor="middle"
                      fill={palette.muted}
                      fontSize="9"
                      fontFamily="var(--font-body), monospace"
                    >
                      {sub}
                    </text>
                  </g>
                );
              })}
            </svg>
            {maxProf > 2 && (
              <p className="lab-mono mt-1 text-[10px] text-muted-foreground">
                Exibindo os 3 primeiros níveis no diagrama; a partição à esquerda mostra todas as{" "}
                {stats.folhas} folhas até D = {maxProf}.
              </p>
            )}
          </div>

          {/* Métricas de impureza */}
          <table className="w-full tabular-nums border-t border-border">
            <tbody>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Impureza na raiz
                </th>
                <td className="lab-mono py-2 text-right text-foreground">
                  {num(arvore.impureza, 3)}
                </td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Impureza média nas folhas
                </th>
                <td className="lab-mono py-2 text-right text-foreground">
                  {num(impMediaFolhas, 3)}
                </td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-muted-foreground">
                  Redução total (ganho)
                </th>
                <td className="lab-mono py-2 text-right text-primary font-semibold">
                  {num(arvore.impureza - impMediaFolhas, 3)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="text-muted-foreground leading-relaxed">
            <Formula
              block
              tex={
                criterio === "entropia"
                  ? String.raw`H(S) = -\sum_{c} p_c \log_2 p_c, \qquad IG = H(S) - \sum_{j} \frac{|S_j|}{|S|}\, H(S_j)`
                  : String.raw`G(S) = 1 - \sum_{c} p_c^{2}, \qquad \Delta G = G(S) - \sum_{j} \frac{|S_j|}{|S|}\, G(S_j)`
              }
            />
            <p className="mt-2">
              Em <strong className="text-foreground">Com ruído</strong>, suba a profundidade de{" "}
              <span className="lab-mono text-foreground">D = 2</span> para{" "}
              <span className="lab-mono text-foreground">D = 6</span>: o treino sobe até quase
              100%, mas o teste piora porque a árvore cria caixas minúsculas para decorar pontos
              errados.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
