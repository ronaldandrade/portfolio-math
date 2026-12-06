export type EvidenceKind = "benchmark" | "traffic";

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface BenchmarkRow {
  model: string;
  map: string;
  msFp32: number;
  msFp16: number;
  pareto: boolean;
}

export interface FeaturedProject {
  number: string;
  slug: string;
  year: string;
  domain: string;
  title: string;
  problem: string;
  approach: string;
  result: string;
  metrics: ProjectMetric[];
  stack: string[];
  articleHref: string;
  articleLabel: string;
  repoHref?: string;
  cover?: string;
  coverAlt?: string;
  evidenceKind: EvidenceKind;
}

export const BENCHMARK_ROWS: BenchmarkRow[] = [
  { model: "RF-DETR-Medium", map: "0,547", msFp32: 38.2, msFp16: 23.3, pareto: true },
  { model: "YOLO12m", map: "0,514", msFp32: 24.4, msFp16: 16.6, pareto: true },
  { model: "YOLO11m", map: "0,505", msFp32: 20.5, msFp16: 13.3, pareto: true },
  { model: "YOLO11s", map: "0,456", msFp32: 10.6, msFp16: 7.6, pareto: true },
  { model: "YOLO11n", map: "0,387", msFp32: 6.6, msFp16: 6.2, pareto: true },
  { model: "Faster R-CNN v2", map: "0,469", msFp32: 158.3, msFp16: 93.6, pareto: false },
];

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    number: "01",
    slug: "benchmark-detectores",
    year: "2026",
    domain: "Detecção de Objetos · Benchmark",
    title: "28 detectores de objetos em uma GPU de 4 GB",
    problem:
      "Artigos reportam latência em GPUs, resoluções e protocolos incompatíveis — compará-los pela tabela oficial gera decisões erradas.",
    approach:
      "Avaliei 28 modelos de 7 famílias (YOLO, RT-DETR, RF-DETR e clássicos) no COCO val2017 em uma RTX 3050 Laptop (4 GB), batch 1, com sincronização CUDA e latência mediana em FP32 e FP16.",
    result:
      "Apenas 10 modelos formam a fronteira de Pareto. FP16 cortou 30 a 40% da latência em modelos médios sem perder mAP — com exceção do FCOS, cuja queda numérica foi isolada e diagnosticada.",
    metrics: [
      { value: "28 modelos", label: "7 famílias · COCO val2017" },
      { value: "0,547 mAP", label: "RF-DETR-Medium (topo)" },
      { value: "6,2 ms", label: "YOLO11n mediana FP16" },
    ],
    stack: ["Python", "PyTorch", "COCO val2017", "YOLO", "RF-DETR", "FP16"],
    articleHref: "/blog/benchmark_detectores_objetos",
    articleLabel: "Ler estudo completo",
    cover: "/pareto_benchmark.png",
    coverAlt:
      "Gráfico de dispersão comparando mAP no COCO val2017 e latência mediana por imagem em FP32 e FP16, destacando a fronteira de Pareto formada por modelos YOLO e RF-DETR.",
    evidenceKind: "benchmark",
  },
  {
    number: "02",
    slug: "contagem-veiculos",
    year: "2026",
    domain: "Rastreamento & Geometria 2D",
    title: "Contagem de veículos em gravação noturna",
    problem:
      "Um detector quadro a quadro a 30 fps aponta o mesmo carro dezenas de vezes — somar detecções produz ruído, não contagem.",
    approach:
      "Montei um pipeline unindo YOLOv8, ByteTrack (IDs persistentes entre quadros) e uma linha virtual em coordenadas relativas via produto vetorial 2D sobre vídeo real noturno com oclusão de galhos e grades.",
    result:
      "67 veículos contabilizados em 5 minutos sem duplicidade (35 descendo e 32 subindo), revelando tráfego em rajadas de até 11 carros em 30 s e pausas de 64 s que a média simples escondia.",
    metrics: [
      { value: "67 veículos", label: "5 min reais · noturno" },
      { value: "35 / 32", label: "descendo / subindo" },
      { value: "64 s", label: "maior gap sem veículos" },
    ],
    stack: ["Python", "YOLOv8", "ByteTrack", "OpenCV", "Geometria 2D"],
    articleHref: "/blog/contagem_carros_visao_computacional",
    articleLabel: "Ler estudo completo",
    evidenceKind: "traffic",
  },
];
