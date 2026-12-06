import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./lab.css";
import { LabFooter, LabHeader } from "../components/lab/LabChrome";

// Tipos próprios do laboratório; a mono do blog (Plex Mono) segue nos rótulos técnicos
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-lab-display",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-lab-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rams.Lab | Laboratório de ML, Visão Computacional e IA",
  description:
    "Experimentos interativos dos primeiros algoritmos de machine learning (regressão linear, árvore de decisão, K-Means), visão computacional (pixels, convolução, PCA, gradiente, redes neurais e IoU) e agentes de IA (ciclo, RAG e MCP).",
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`lab ${archivo.variable} ${plexSans.variable} w-full flex-grow flex flex-col`}>
      <LabHeader />
      <div className="flex-grow">{children}</div>
      <LabFooter />
    </div>
  );
}
