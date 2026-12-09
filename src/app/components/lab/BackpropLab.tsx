"use client";

import { useState } from "react";
import {
  Controles,
  Formula,
  LabButton,
  Painel,
  Segmented,
  Slider,
  useLabPalette,
} from "./shared";

type Ativacao = "relu" | "sigmoide" | "tanh";
type ModoFluxo = "ambos" | "ida" | "volta";

const num = (v: number, casas = 3) => v.toFixed(casas).replace(".", ",");
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

function ativar(z: number, tipo: Ativacao): { y: number; dy: number } {
  if (tipo === "relu") {
    return z > 0 ? { y: z, dy: 1 } : { y: 0, dy: 0 };
  }
  if (tipo === "sigmoide") {
    const s = 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
    return { y: s, dy: s * (1 - s) };
  }
  const t = Math.tanh(z);
  return { y: t, dy: 1 - t * t };
}

const NOME_ATIV: Record<Ativacao, string> = {
  relu: "ReLU",
  sigmoide: "Sigmoide",
  tanh: "Tanh",
};

const ALVO_Y = 1.0;
const BIAS_1 = 0.2;

/**
 * Backpropagation e Regra da Cadeia: grafo computacional de 2 camadas mostrando
 * forward pass, derivada local da ativação, backward pass e atualização dos pesos.
 */
export default function BackpropLab() {
  const palette = useLabPalette();

  const [ativacao, setAtivacao] = useState<Ativacao>("sigmoide");
  const [modo, setModo] = useState<ModoFluxo>("ambos");
  const [x, setX] = useState(1.5);
  const [eta, setEta] = useState(0.2);
  const [w1, setW1] = useState(0.8);
  const [w2, setW2] = useState(0.7);
  const [passos, setPassos] = useState(0);
  const [histPerda, setHistPerda] = useState<number[]>(() => {
    const z0 = 0.8 * 1.5 + BIAS_1;
    const { y: a0 } = ativar(z0, "sigmoide");
    const yh = 0.7 * a0;
    return [0.5 * (yh - ALVO_Y) ** 2];
  });

  // Forward pass exato
  const z1 = w1 * x + BIAS_1;
  const { y: a1, dy: da1dz1 } = ativar(z1, ativacao);
  const yHat = w2 * a1;
  const perda = 0.5 * (yHat - ALVO_Y) ** 2;

  // Backward pass pela regra da cadeia
  const dLdyHat = yHat - ALVO_Y;
  const dLdw2 = dLdyHat * a1;
  const dLda1 = dLdyHat * w2;
  const dLdz1 = dLda1 * da1dz1;
  const dLdw1 = dLdz1 * x;

  const gradienteMorto = ativacao === "relu" && da1dz1 === 0;
  const gradienteDesvanecendo = ativacao !== "relu" && Math.abs(da1dz1) < 0.03;

  const aplicarPasso = () => {
    const clamp = (v: number) => Math.max(-10, Math.min(10, v));
    const nw1 = r4(clamp(w1 - eta * dLdw1));
    const nw2 = r4(clamp(w2 - eta * dLdw2));
    const nz1 = nw1 * x + BIAS_1;
    const { y: na1 } = ativar(nz1, ativacao);
    const nyh = nw2 * na1;
    const nPerda = 0.5 * (nyh - ALVO_Y) ** 2;
    setW1(nw1);
    setW2(nw2);
    setPassos((p) => p + 1);
    setHistPerda((h) => [...h.slice(-11), nPerda]);
  };

  const reiniciar = (novaAtiv: Ativacao = ativacao) => {
    const iw1 = 0.8;
    const iw2 = 0.7;
    const ix = 1.5;
    const iz = iw1 * ix + BIAS_1;
    const { y: ia } = ativar(iz, novaAtiv);
    const iyh = iw2 * ia;
    setX(ix);
    setW1(iw1);
    setW2(iw2);
    setPassos(0);
    setHistPerda([0.5 * (iyh - ALVO_Y) ** 2]);
  };

  const mudarAtivacao = (nova: Ativacao) => {
    setAtivacao(nova);
    reiniciar(nova);
  };

  const forcarSaturacao = () => {
    // Na ReLU, empurra z1 < 0 (neurônio morto); na Sigmoide/Tanh, empurra z1 >> 0 (platô saturado)
    const nw1 = ativacao === "relu" ? -1.4 : 3.8;
    const nx = 1.5;
    const nz = nw1 * nx + BIAS_1;
    const { y: na } = ativar(nz, ativacao);
    const nyh = w2 * na;
    setX(nx);
    setW1(nw1);
    setPassos(0);
    setHistPerda([0.5 * (nyh - ALVO_Y) ** 2]);
  };

  const mostrarIda = modo === "ambos" || modo === "ida";
  const mostrarVolta = modo === "ambos" || modo === "volta";

  // Pontos da curva f(z) e derivada f'(z) para o mini-gráfico em z ∈ [-5, 5]
  const curva = (() => {
    const ptsF: string[] = [];
    const ptsD: string[] = [];
    const Z_MIN = -5;
    const Z_MAX = 5;
    const W = 240;
    const H = 104;
    const mapX = (z: number) => ((z - Z_MIN) / (Z_MAX - Z_MIN)) * (W - 24) + 12;
    const yMax = ativacao === "relu" ? 5 : 1.25;
    const yMin = ativacao === "tanh" ? -1.25 : -0.25;
    const mapY = (v: number) => H - 12 - ((v - yMin) / (yMax - yMin)) * (H - 24);
    for (let i = 0; i <= 60; i++) {
      const z = Z_MIN + (i / 60) * (Z_MAX - Z_MIN);
      const { y, dy } = ativar(z, ativacao);
      ptsF.push(`${mapX(z).toFixed(1)},${mapY(Math.min(yMax, y)).toFixed(1)}`);
      ptsD.push(`${mapX(z).toFixed(1)},${mapY(dy).toFixed(1)}`);
    }
    const zClamp = Math.max(Z_MIN, Math.min(Z_MAX, z1));
    return {
      ptsF: ptsF.join(" "),
      ptsD: ptsD.join(" "),
      px: mapX(zClamp),
      pyF: mapY(Math.min(yMax, a1)),
      pyD: mapY(da1dz1),
      zeroY: mapY(0),
      zeroX: mapX(0),
    };
  })();

  const maxHist = Math.max(...histPerda, 0.05);

  return (
    <div>
      <Controles>
        <Segmented<Ativacao>
          label="Função de ativação"
          value={ativacao}
          onChange={mudarAtivacao}
          options={[
            { value: "sigmoide", label: "Sigmoide" },
            { value: "tanh", label: "Tanh" },
            { value: "relu", label: "ReLU" },
          ]}
        />
        <Segmented<ModoFluxo>
          label="Fluxo exibido"
          value={modo}
          onChange={setModo}
          options={[
            { value: "ambos", label: "Ida + Volta" },
            { value: "ida", label: "Só Forward" },
            { value: "volta", label: "Só Backward" },
          ]}
        />
        <Slider
          label="Entrada (x)"
          value={x}
          min={-3}
          max={3}
          step={0.25}
          onChange={setX}
          display={`x = ${num(x, 2)}`}
        />
        <Slider
          label="Passo (η)"
          value={eta}
          min={0.05}
          max={0.5}
          step={0.05}
          onChange={setEta}
          display={`η = ${num(eta, 2)}`}
        />
        <div className="flex flex-wrap gap-2">
          <LabButton onClick={aplicarPasso} primary>
            Aplicar 1 passo
          </LabButton>
          <LabButton onClick={forcarSaturacao}>
            {ativacao === "relu" ? "Testar ReLU morta" : "Testar saturação"}
          </LabButton>
          <LabButton onClick={() => reiniciar()}>Reiniciar</LabButton>
        </div>
      </Controles>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        {/* Esquerda: grafo computacional Forward & Backward */}
        <Painel
          rotulo={`Passo ${passos} · alvo y = 1,00`}
          titulo="Grafo computacional: ida (valores) e volta (gradientes locais)"
        >
          <div className="border border-border bg-card p-3 sm:p-4">
            <svg
              viewBox="0 0 580 318"
              className="block h-auto w-full"
              role="img"
              aria-label={`Grafo de backpropagation com ativação ${NOME_ATIV[ativacao]}. Perda atual ${num(perda, 4)}.`}
            >
              <defs>
                <marker
                  id="bp-fwd"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.primary} />
                </marker>
                <marker
                  id="bp-bwd"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.b} />
                </marker>
              </defs>

              {/* Faixa superior: legenda Forward / Backward */}
              <text
                x="18"
                y="24"
                fill={mostrarIda ? palette.primary : palette.grid}
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-body), monospace"
              >
                → FORWARD (calcula ŷ e perda L)
              </text>
              <text
                x="562"
                y="24"
                textAnchor="end"
                fill={mostrarVolta ? palette.b : palette.grid}
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-body), monospace"
              >
                ← BACKWARD (regra da cadeia ∂L/∂·)
              </text>

              {/* Setas Forward (linha superior dos nós) */}
              {[
                [90, 128],
                [214, 252],
                [338, 376],
                [462, 496],
              ].map(([x1, x2], idx) => (
                <line
                  key={`fwd-${idx}`}
                  x1={x1}
                  y1="82"
                  x2={x2}
                  y2="82"
                  stroke={palette.primary}
                  strokeWidth={mostrarIda ? 2.2 : 1}
                  opacity={mostrarIda ? 1 : 0.2}
                  markerEnd={mostrarIda ? "url(#bp-fwd)" : undefined}
                />
              ))}

              {/* Setas Backward (linha inferior retornando da perda até w1) */}
              {[
                [496, 462, num(dLdyHat, 2)],
                [376, 338, num(dLda1, 2)],
                [252, 214, num(dLdz1, 3)],
                [128, 90, num(dLdw1, 3)],
              ].map(([x1, x2, lbl], idx) => (
                <g key={`bwd-${idx}`} opacity={mostrarVolta ? 1 : 0.16}>
                  <line
                    x1={x1 as number}
                    y1="158"
                    x2={x2 as number}
                    y2="158"
                    stroke={palette.b}
                    strokeWidth={mostrarVolta ? 2.2 : 1}
                    strokeDasharray="4 3"
                    markerEnd={mostrarVolta ? "url(#bp-bwd)" : undefined}
                  />
                  <text
                    x={((x1 as number) + (x2 as number)) / 2}
                    y="175"
                    textAnchor="middle"
                    fill={palette.b}
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="var(--font-body), monospace"
                  >
                    {lbl as string}
                  </text>
                </g>
              ))}

              {/* Nó 0: Entrada x */}
              <rect x="16" y="48" width="74" height="70" fill={palette.bg} stroke={palette.grid} strokeWidth="1.6" />
              <text x="53" y="72" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                ENTRADA
              </text>
              <text x="53" y="96" textAnchor="middle" fill={palette.fg} fontSize="13" fontWeight="700" fontFamily="var(--font-body), monospace">
                x={num(x, 2)}
              </text>

              {/* Nó 1: Camada linear z1 */}
              <rect
                x="130"
                y="48"
                width="84"
                height="70"
                fill={palette.card}
                stroke={mostrarIda ? palette.primary : palette.grid}
                strokeWidth="1.8"
              />
              <text x="172" y="70" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                z₁ = w₁x+b
              </text>
              <text x="172" y="94" textAnchor="middle" fill={palette.fg} fontSize="13" fontWeight="700" fontFamily="var(--font-body), monospace">
                {num(z1, 2)}
              </text>

              {/* Nó 2: Ativação a1 = f(z1) */}
              <rect
                x="254"
                y="48"
                width="84"
                height="70"
                fill={palette.card}
                stroke={
                  gradienteMorto || gradienteDesvanecendo
                    ? palette.b
                    : mostrarIda
                      ? palette.primary
                      : palette.grid
                }
                strokeWidth="2"
              />
              <text x="296" y="68" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                {NOME_ATIV[ativacao]}
              </text>
              <text x="296" y="88" textAnchor="middle" fill={palette.fg} fontSize="12" fontWeight="700" fontFamily="var(--font-body), monospace">
                a₁={num(a1, 2)}
              </text>
              <text
                x="296"
                y="107"
                textAnchor="middle"
                fill={gradienteMorto || gradienteDesvanecendo ? palette.b : palette.a}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="var(--font-body), monospace"
              >
                f&apos;={num(da1dz1, 3)}
              </text>

              {/* Nó 3: Saída yHat = w2 * a1 */}
              <rect
                x="378"
                y="48"
                width="84"
                height="70"
                fill={palette.card}
                stroke={mostrarIda ? palette.primary : palette.grid}
                strokeWidth="1.8"
              />
              <text x="420" y="70" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                ŷ = w₂·a₁
              </text>
              <text x="420" y="94" textAnchor="middle" fill={palette.fg} fontSize="13" fontWeight="700" fontFamily="var(--font-body), monospace">
                {num(yHat, 2)}
              </text>

              {/* Nó 4: Perda L */}
              <rect
                x="498"
                y="48"
                width="68"
                height="70"
                fill={palette.bg}
                stroke={palette.b}
                strokeWidth="2"
              />
              <text x="532" y="70" textAnchor="middle" fill={palette.b} fontSize="10" fontWeight="700" fontFamily="var(--font-body), monospace">
                PERDA L
              </text>
              <text x="532" y="94" textAnchor="middle" fill={palette.fg} fontSize="12" fontWeight="700" fontFamily="var(--font-body), monospace">
                {num(perda, 3)}
              </text>

              {/* Caixas dos pesos treináveis w1 e w2 abaixo do grafo */}
              <line x1="172" y1="118" x2="172" y2="206" stroke={palette.grid} strokeWidth="1.4" strokeDasharray="3 3" />
              <rect x="92" y="206" width="160" height="88" fill={palette.bg} stroke={mostrarVolta ? palette.b : palette.grid} strokeWidth="1.8" />
              <text x="172" y="228" textAnchor="middle" fill={palette.fg} fontSize="11" fontWeight="700" fontFamily="var(--font-body), monospace">
                PESO w₁ = {num(w1, 3)}
              </text>
              <text x="172" y="250" textAnchor="middle" fill={palette.b} fontSize="11" fontWeight="700" fontFamily="var(--font-body), monospace">
                ∂L/∂w₁ = {num(dLdw1, 4)}
              </text>
              <text x="172" y="274" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                próximo: {num(w1 - eta * dLdw1, 3)}
              </text>

              <line x1="420" y1="118" x2="420" y2="206" stroke={palette.grid} strokeWidth="1.4" strokeDasharray="3 3" />
              <rect x="340" y="206" width="160" height="88" fill={palette.bg} stroke={mostrarVolta ? palette.b : palette.grid} strokeWidth="1.8" />
              <text x="420" y="228" textAnchor="middle" fill={palette.fg} fontSize="11" fontWeight="700" fontFamily="var(--font-body), monospace">
                PESO w₂ = {num(w2, 3)}
              </text>
              <text x="420" y="250" textAnchor="middle" fill={palette.b} fontSize="11" fontWeight="700" fontFamily="var(--font-body), monospace">
                ∂L/∂w₂ = {num(dLdw2, 4)}
              </text>
              <text x="420" y="274" textAnchor="middle" fill={palette.muted} fontSize="10" fontFamily="var(--font-body), monospace">
                próximo: {num(w2 - eta * dLdw2, 3)}
              </text>
            </svg>
          </div>

          {/* Alerta explícito de vanishing gradient ou neurônio morto */}
          {(gradienteMorto || gradienteDesvanecendo) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#c9652b] bg-card p-3.5 text-xs">
              <p className="min-w-0 flex-1 leading-relaxed text-foreground">
                <strong className="text-[#c9652b] dark:text-[#cc7a38]">
                  {gradienteMorto ? "Neurônio morto (ReLU): " : "Gradiente desvanecendo: "}
                </strong>
                {gradienteMorto
                  ? `z₁ = ${num(z1, 2)} ≤ 0 zera a derivada f'(z₁) = 0, bloqueando o ajuste de w₁.`
                  : `Em z₁ = ${num(z1, 2)}, a derivada caiu para f'(z₁) = ${num(da1dz1, 4)}; o sinal quase não alcança w₁.`}
              </p>
              <LabButton onClick={() => reiniciar()}>Restaurar pesos</LabButton>
            </div>
          )}
        </Painel>

        {/* Direita: curva da ativação/derivada, histórico da perda e fórmula */}
        <div className="min-w-0 flex flex-col gap-5 text-sm">
          {/* Curva f(z) e derivada f'(z) */}
          <div className="border border-border bg-card p-3.5">
            <div className="lab-mono mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <span>{NOME_ATIV[ativacao]}: f(z) e derivada f&apos;(z)</span>
              <span className="text-foreground">z₁ = {num(z1, 2)}</span>
            </div>
            <svg viewBox="0 0 240 104" className="block h-auto w-full" aria-hidden="true">
              <line x1="12" y1={curva.zeroY} x2="228" y2={curva.zeroY} stroke={palette.grid} strokeWidth="1" />
              <line x1={curva.zeroX} y1="8" x2={curva.zeroX} y2="96" stroke={palette.grid} strokeWidth="1" />
              <polyline fill="none" stroke={palette.primary} strokeWidth="2" points={curva.ptsF} />
              <polyline
                fill="none"
                stroke={palette.a}
                strokeWidth="1.8"
                strokeDasharray="4 3"
                points={curva.ptsD}
              />
              <line
                x1={curva.px}
                y1="8"
                x2={curva.px}
                y2="96"
                stroke={palette.b}
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle cx={curva.px} cy={curva.pyF} r="3.5" fill={palette.primary} />
              <circle cx={curva.px} cy={curva.pyD} r="3.5" fill={palette.a} />
            </svg>
            <div className="lab-mono mt-1.5 flex gap-4 text-[11px] text-muted-foreground">
              <span className="text-primary">━ f(z₁) = {num(a1, 3)}</span>
              <span className="text-[#008a80] dark:text-[#2ea198]">
                ┄ f&apos;(z₁) = {num(da1dz1, 3)}
              </span>
            </div>
          </div>

          {/* Histórico da perda em grade fixa de 12 colunas */}
          <div>
            <div className="flex justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground mb-1.5">
              <span>Histórico da perda L</span>
              <span className="lab-mono text-foreground">{num(perda, 4)}</span>
            </div>
            <div className="grid h-16 grid-cols-12 items-end gap-1.5 border border-border bg-card p-2.5">
              {histPerda.map((v, i) => (
                <div
                  key={i}
                  className={`w-full ${i === histPerda.length - 1 ? "bg-primary" : "bg-primary/45"}`}
                  style={{ height: `${Math.max(8, (v / maxHist) * 100)}%` }}
                  title={`Passo ${i}: L = ${num(v, 4)}`}
                />
              ))}
            </div>
          </div>

          {/* Tabela da regra da cadeia */}
          <table className="w-full tabular-nums border-t border-border text-xs">
            <tbody>
              <tr className="border-b border-border">
                <th scope="row" className="lab-mono py-2 pr-3 text-left font-medium text-muted-foreground">
                  ∂L / ∂ŷ = (ŷ − y)
                </th>
                <td className="lab-mono py-2 text-right text-foreground">{num(dLdyHat, 4)}</td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="lab-mono py-2 pr-3 text-left font-medium text-muted-foreground">
                  ∂L / ∂w₂ = (ŷ − y)·a₁
                </th>
                <td className="lab-mono py-2 text-right text-foreground">{num(dLdw2, 4)}</td>
              </tr>
              <tr className="border-b border-border">
                <th scope="row" className="lab-mono py-2 pr-3 text-left font-medium text-muted-foreground">
                  ∂L / ∂w₁ = (ŷ − y)·w₂·f&apos;(z₁)·x
                </th>
                <td className="lab-mono py-2 text-right font-semibold text-[#c9652b] dark:text-[#cc7a38]">
                  {num(dLdw1, 4)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="text-muted-foreground leading-relaxed">
            <Formula
              block
              tex={String.raw`\frac{\partial L}{\partial w_1} = \frac{\partial L}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial a_1} \cdot f'(z_1) \cdot x, \qquad w \leftarrow w - \eta\,\frac{\partial L}{\partial w}`}
            />
            <p className="mt-2">
              Em redes profundas, o gradiente multiplica várias derivadas{" "}
              <Formula tex="f'(z_\ell)" /> em sequência. Se cada derivada for menor que 0,25 (como o
              máximo da Sigmoide), o sinal encolhe exponencialmente até a primeira camada.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
