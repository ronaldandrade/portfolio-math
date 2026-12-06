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
  relPos,
  useLabPalette,
} from "./shared";

type ConsultaId = "fp16" | "contagem" | "skills" | "fora";

interface Chunk {
  id: string;
  fonte: string;
  anguloDeg: number;
  x: number;
  y: number;
  texto: string;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const unit = (deg: number): [number, number] => [Math.cos(rad(deg)), Math.sin(rad(deg))];

const CHUNKS: Chunk[] = [
  {
    id: "C1",
    fonte: "benchmark.mdx",
    anguloDeg: 24,
    x: unit(24)[0],
    y: unit(24)[1],
    texto:
      "28 detectores medidos na RTX 3050 (4 GB): FP16 corta 30–40% da latência em modelos médios sem perder mAP.",
  },
  {
    id: "C2",
    fonte: "benchmark.mdx",
    anguloDeg: 48,
    x: unit(48)[0],
    y: unit(48)[1],
    texto:
      "Na fronteira de Pareto, RF-DETR-Medium lidera com 0,547 de mAP e YOLO11n atinge 6,2 ms em FP16.",
  },
  {
    id: "C3",
    fonte: "benchmark.mdx",
    anguloDeg: 70,
    x: unit(70)[0],
    y: unit(70)[1],
    texto:
      "Exceção numérica em FP16: o FCOS cai de 0,392 para 0,310 de mAP, concentrando o erro em objetos pequenos.",
  },
  {
    id: "C4",
    fonte: "contagem.mdx",
    anguloDeg: 118,
    x: unit(118)[0],
    y: unit(118)[1],
    texto:
      "YOLOv8 + ByteTrack com persist=True mantém um ID único por veículo quadro a quadro ao longo do vídeo.",
  },
  {
    id: "C5",
    fonte: "contagem.mdx",
    anguloDeg: 148,
    x: unit(148)[0],
    y: unit(148)[1],
    texto:
      "Uma linha virtual usa produto vetorial 2D: só incrementa a contagem quando o sinal troca e o ID é inédito.",
  },
  {
    id: "C6",
    fonte: "agentes.mdx",
    anguloDeg: 204,
    x: unit(204)[0],
    y: unit(204)[1],
    texto:
      "Skills expõem apenas uma linha de descrição na partida; o manual completo só entra no contexto quando é chamado.",
  },
  {
    id: "C7",
    fonte: "agentes.mdx",
    anguloDeg: 230,
    x: unit(230)[0],
    y: unit(230)[1],
    texto:
      "Subagente isolado de checagem não vê o rascunho para evitar o viés de concordar com o próprio texto.",
  },
  {
    id: "C8",
    fonte: "agentes.mdx",
    anguloDeg: 256,
    x: unit(256)[0],
    y: unit(256)[1],
    texto:
      "Regra determinística vira script e hook automático; depender de pedido no prompt falha sob pressa.",
  },
];

const CONSULTAS: Record<ConsultaId, { rotulo: string; texto: string; anguloDeg: number }> = {
  fp16: {
    rotulo: "GPU 4 GB + FP16",
    texto: "Qual detector cabe em uma GPU de 4 GB usando FP16?",
    anguloDeg: 38,
  },
  contagem: {
    rotulo: "Contar carros",
    texto: "Como evitar contar o mesmo carro várias vezes no vídeo?",
    anguloDeg: 132,
  },
  skills: {
    rotulo: "Skills e hooks",
    texto: "Por que separar instruções em skills e travas em scripts?",
    anguloDeg: 222,
  },
  fora: {
    rotulo: "Fora da base",
    texto: "Qual a temperatura ideal do forno para assar pão de queijo?",
    anguloDeg: 318,
  },
};

const VIEW = 560;
const LIM = 1.38;
const num = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");

/**
 * RAG (Retrieval-Augmented Generation): vetores de chunks no círculo unitário,
 * busca por similaridade de cosseno, filtro Top-K + limiar τ e montagem do prompt aumentado.
 */
export default function RagLab() {
  const palette = useLabPalette();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arrastando = useRef(false);

  const [consultaId, setConsultaId] = useState<ConsultaId>("fp16");
  const [queryVec, setQueryVec] = useState<[number, number]>(() => unit(CONSULTAS.fp16.anguloDeg));
  const [customizada, setCustomizada] = useState(false);
  const [topK, setTopK] = useState(3);
  const [limiar, setLimiar] = useState(0.55);

  const escolherConsulta = (id: ConsultaId) => {
    setConsultaId(id);
    setQueryVec(unit(CONSULTAS[id].anguloDeg));
    setCustomizada(false);
  };

  // Similaridade de cosseno real entre q e cada chunk d_i
  const qUnit = useMemo<[number, number]>(() => {
    const normaQ = Math.hypot(queryVec[0], queryVec[1]) || 1;
    return [queryVec[0] / normaQ, queryVec[1] / normaQ];
  }, [queryVec]);

  const ranqueados = useMemo(
    () =>
      CHUNKS.map((c) => {
        const score = qUnit[0] * c.x + qUnit[1] * c.y;
        const angulo = Math.acos(Math.max(-1, Math.min(1, score))) * (180 / Math.PI);
        return { ...c, score, angulo };
      }).sort((a, b) => b.score - a.score),
    [qUnit],
  );

  const recuperados = useMemo(
    () => ranqueados.filter((c) => c.score >= limiar).slice(0, topK),
    [ranqueados, limiar, topK],
  );
  const idsRecuperados = useMemo(
    () => new Set(recuperados.map((c) => c.id)),
    [recuperados],
  );
  const melhor = ranqueados[0];

  const atualizarPonteiro = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { u, v } = relPos(e, e.currentTarget);
    const x = (u * 2 - 1) * LIM;
    const y = (1 - v * 2) * LIM;
    const n = Math.hypot(x, y);
    if (n < 0.08) return;
    setQueryVec([x / n, y / n]);
    setCustomizada(true);
  };

  const aoPressionar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    arrastando.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    atualizarPonteiro(e);
  };

  const aoMover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!arrastando.current) return;
    atualizarPonteiro(e);
  };

  const aoSoltar = () => {
    arrastando.current = false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const X = (x: number) => ((x + LIM) / (2 * LIM)) * VIEW;
    const Y = (y: number) => ((LIM - y) / (2 * LIM)) * VIEW;
    const ox = X(0);
    const oy = Y(0);
    const rPx = X(1) - ox;

    ctx.fillStyle = palette.card;
    ctx.fillRect(0, 0, VIEW, VIEW);

    // Eixos cartesianos sutis
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(VIEW, oy);
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, VIEW);
    ctx.stroke();

    // Círculo unitário ||v|| = 1
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(ox, oy, rPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Rótulos discretos de região semântica
    ctx.font = "600 11px ui-monospace, monospace";
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "right";
    ctx.fillText("DETECÇÃO & BENCHMARK", VIEW - 14, 24);
    ctx.textAlign = "left";
    ctx.fillText("RASTREAMENTO", 14, 24);
    ctx.fillText("AGENTES & SKILLS", 14, VIEW - 14);
    ctx.textAlign = "right";
    ctx.fillText("FORA DO DOMÍNIO", VIEW - 14, VIEW - 14);

    // Arco de ângulo θ até o chunk mais próximo
    const angQ = Math.atan2(-qUnit[1], qUnit[0]);
    const angBest = Math.atan2(-melhor.y, melhor.x);
    let diff = angBest - angQ;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, rPx * 0.28, angQ, angQ + diff, diff < 0);
    ctx.stroke();

    // Cone/setor do limiar τ ao redor de q
    const halfAngle = Math.acos(Math.max(-1, Math.min(1, limiar)));
    ctx.fillStyle = palette.a;
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, rPx, angQ - halfAngle, angQ + halfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Vetores dos chunks
    for (const c of ranqueados) {
      const ativo = idsRecuperados.has(c.id);
      const px = X(c.x);
      const py = Y(c.y);

      ctx.strokeStyle = ativo ? palette.a : palette.grid;
      ctx.lineWidth = ativo ? 2.5 : 1.25;
      ctx.globalAlpha = ativo ? 0.9 : 0.65;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = ativo ? palette.a : palette.muted;
      ctx.beginPath();
      ctx.arc(px, py, ativo ? 7.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Etiqueta deslocada radialmente para fora do círculo
      const lx = X(c.x * 1.15);
      const ly = Y(c.y * 1.15);
      ctx.globalAlpha = 1;
      ctx.font = `${ativo ? "700" : "500"} 12px ui-monospace, monospace`;
      ctx.fillStyle = ativo ? palette.fg : palette.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.id, lx, ly);
    }

    // Vetor da consulta q (laranja arrastável)
    const qx = X(qUnit[0]);
    const qy = Y(qUnit[1]);
    ctx.strokeStyle = palette.b;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(qx, qy);
    ctx.stroke();

    ctx.fillStyle = palette.card;
    ctx.beginPath();
    ctx.arc(qx, qy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.b;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = palette.b;
    ctx.beginPath();
    ctx.arc(qx, qy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Rótulo "q" posicionado no interior do vetor com cápsula de fundo para nunca colidir com C1..C8
    const qlx = X(qUnit[0] * 0.74);
    const qly = Y(qUnit[1] * 0.74);
    ctx.fillStyle = palette.card;
    ctx.beginPath();
    ctx.arc(qlx, qly, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.b;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = "700 12px ui-monospace, monospace";
    ctx.fillStyle = palette.b;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("q", qlx, qly);
  }, [palette, qUnit, ranqueados, idsRecuperados, limiar, melhor]);

  const perguntaAtual = customizada
    ? `Consulta arrastada manualmente (ângulo θ mínimo = ${num(melhor.angulo, 0)}°)`
    : CONSULTAS[consultaId].texto;

  return (
    <div>
      <Controles>
        <Segmented<ConsultaId>
          label="Pergunta de teste"
          value={consultaId}
          onChange={escolherConsulta}
          options={[
            { value: "fp16", label: "GPU 4 GB + FP16" },
            { value: "contagem", label: "Contar carros" },
            { value: "skills", label: "Skills e hooks" },
            { value: "fora", label: "Fora da base" },
          ]}
        />
        <Slider
          label="Top-K trechos"
          value={topK}
          min={1}
          max={5}
          step={1}
          onChange={setTopK}
          display={`k = ${topK}`}
        />
        <Slider
          label="Limiar de corte τ"
          value={limiar}
          min={0.2}
          max={0.9}
          step={0.05}
          onChange={setLimiar}
          display={`τ = ${num(limiar)}`}
        />
      </Controles>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Esquerda: espaço vetorial 2D interativo */}
        <Painel
          rotulo="Embeddings 2D"
          titulo="Clique ou arraste q para mover a consulta no espaço"
        >
          <canvas
            ref={canvasRef}
            width={VIEW}
            height={VIEW}
            className={`${canvasClass} cursor-grab active:cursor-grabbing`}
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            aria-label="Mapa vetorial 2D com 8 chunks de documentos e o vetor arrastável da consulta q."
          />
          <div className="lab-mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span className="text-[#c9652b] dark:text-[#cc7a38]">● Consulta (q)</span>
            <span className="text-[#008a80] dark:text-[#2ea198]">
              ● Recuperados ({recuperados.length}/{topK})
            </span>
            <span>● Ignorados (abaixo de τ ou fora do top-k)</span>
          </div>
        </Painel>

        {/* Direita: ranking de similaridade + prompt aumentado + fórmula */}
        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Ranking de cosseno */}
          <div>
            <div className="flex items-baseline justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">
              <span>Busca por similaridade</span>
              <span className="lab-mono text-foreground">
                Melhor: {melhor.id} (cos = {num(melhor.score)})
              </span>
            </div>
            <div className="border-t border-border">
              <ul className="divide-y divide-border/80">
                {ranqueados.slice(0, 5).map((c) => {
                  const entrou = idsRecuperados.has(c.id);
                  const pct = Math.max(0, Math.min(100, c.score * 100));
                  return (
                    <li key={c.id} className="py-2">
                      <div className="grid grid-cols-[36px_minmax(0,1fr)_56px_74px] items-baseline gap-2 text-xs">
                        <span className="lab-mono font-semibold text-foreground">{c.id}</span>
                        <span className="truncate text-muted-foreground">{c.fonte}</span>
                        <span className="lab-mono text-right text-foreground">
                          {num(c.score)}
                        </span>
                        <span
                          className={`lab-mono text-right text-[10px] uppercase tracking-wider ${
                            entrou
                              ? "text-[#008a80] dark:text-[#2ea198] font-semibold"
                              : "text-muted-foreground"
                          }`}
                        >
                          {entrou ? "entrou" : c.score < limiar ? "< limiar" : "fora k"}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-secondary">
                        <div
                          className={
                            entrou
                              ? "h-full bg-[#008a80] dark:bg-[#2ea198]"
                              : "h-full bg-muted-foreground/35"
                          }
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Prompt aumentado enviado ao LLM */}
          <div className="border border-border bg-card p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <span className="lab-mono text-xs uppercase tracking-[0.15em] text-foreground font-semibold">
                Prompt aumentado enviado ao LLM
              </span>
              <span className="lab-mono text-[11px] text-muted-foreground">
                {recuperados.length} {recuperados.length === 1 ? "trecho injetado" : "trechos injetados"}
              </span>
            </div>

            <div className="lab-mono text-xs space-y-2.5">
              <div>
                <span className="text-muted-foreground">[PERGUNTA] </span>
                <span className="text-foreground">{perguntaAtual}</span>
              </div>

              {recuperados.length > 0 ? (
                <div className="space-y-2">
                  <span className="block text-[#008a80] dark:text-[#2ea198]">
                    [CONTEXTO RECUPERADO]
                  </span>
                  <ul className="space-y-2 max-h-[172px] overflow-y-auto pr-1">
                    {recuperados.map((c) => (
                      <li
                        key={c.id}
                        className="border-l-2 border-[#008a80] dark:border-[#2ea198] bg-background px-2.5 py-1.5 text-[11px] leading-relaxed text-foreground"
                      >
                        <strong className="text-primary">
                          [{c.id} · {c.fonte} · {num(c.score)}]
                        </strong>{" "}
                        {c.texto}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="border border-[#c9652b] bg-background p-3 space-y-2.5">
                  <p className="text-xs text-[#c9652b] dark:text-[#cc7a38] font-semibold">
                    Nenhum trecho passou pelo limiar τ = {num(limiar)}.
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Sem evidência na base, a RAG deve instruir o modelo a admitir que não encontrou
                    a resposta — evitando alucinação com contexto irrelevante.
                  </p>
                  <LabButton onClick={() => setLimiar(0.35)}>Baixar limiar para 0,35</LabButton>
                </div>
              )}
            </div>
          </div>

          {/* Fórmula KaTeX */}
          <div className="text-muted-foreground leading-relaxed border-t border-border pt-4">
            <Formula
              block
              tex={String.raw`\cos(\theta) = \frac{q \cdot d}{\|q\|\,\|d\|} \in [-1,\, 1], \qquad \text{recupera } d_i \text{ se } \cos(\theta_i) \ge \tau`}
            />
            <p className="mt-2">
              Em produção, embeddings têm centenas ou milhares de dimensões, mas a geometria é a
              mesma: quanto menor o ângulo <Formula tex={String.raw`\theta`} /> entre a consulta e
              o trecho, maior a similaridade.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
