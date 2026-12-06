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

type ModoMcp = "fluxo" | "arquitetura";
type ServidorId = "arquivos" | "sql" | "github";
type PrimitivaId = "tools" | "resources" | "prompts";
type StatusSim = "ok" | "erro";

interface EtapaRpc {
  id: number;
  nome: string;
  direcao: "req" | "res";
  metodo: string;
  resumo: string;
  payload: string;
  erro?: boolean;
}

const SERVIDORES: { id: ServidorId; nome: string; sub: string; transporte: string }[] = [
  { id: "arquivos", nome: "MCP Arquivos", sub: "fs://projeto", transporte: "stdio" },
  { id: "sql", nome: "MCP Banco SQL", sub: "postgres://ro", transporte: "HTTP" },
  { id: "github", nome: "MCP GitHub", sub: "api.github.com", transporte: "HTTP" },
];

function montarEtapas(
  servidor: ServidorId,
  primitiva: PrimitivaId,
  status: StatusSim,
): EtapaRpc[] {
  const srv = SERVIDORES.find((s) => s.id === servidor)!;

  const listMethod =
    primitiva === "tools"
      ? "tools/list"
      : primitiva === "resources"
        ? "resources/list"
        : "prompts/list";

  const callMethod =
    primitiva === "tools"
      ? "tools/call"
      : primitiva === "resources"
        ? "resources/read"
        : "prompts/get";

  const exemplos: Record<
    ServidorId,
    Record<PrimitivaId, { lista: string; chamada: string; ok: string; erro: string }>
  > = {
    arquivos: {
      tools: {
        lista: `{\n  "tools": [\n    { "name": "read_file", "inputSchema": { "path": "string" } },\n    { "name": "list_dir", "inputSchema": { "dir": "string" } }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "tools/call",\n  "params": { "name": "read_file", "arguments": { "path": "DESIGN.md" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "content": [{ "type": "text", "text": "# DESIGN.md · Rams.Log..." }], "isError": false }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "isError": true, "content": [{ "type": "text", "text": "Acesso negado: caminho fora da raiz permitida." }] }\n}`,
      },
      resources: {
        lista: `{\n  "resources": [\n    { "uri": "file:///DESIGN.md", "mimeType": "text/markdown" },\n    { "uri": "file:///README.MD", "mimeType": "text/markdown" }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "resources/read",\n  "params": { "uri": "file:///DESIGN.md" }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "contents": [{ "uri": "file:///DESIGN.md", "text": "Briefing e decisões de design..." }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32002, "message": "Resource não encontrado ou sem permissão de leitura." }\n}`,
      },
      prompts: {
        lista: `{\n  "prompts": [\n    { "name": "revisar-readme", "arguments": [{ "name": "arquivo", "required": true }] }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "prompts/get",\n  "params": { "name": "revisar-readme", "arguments": { "arquivo": "README.MD" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "messages": [{ "role": "user", "content": "Revise README.MD conferindo se os comandos existem no código." }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32602, "message": "Argumento obrigatório 'arquivo' ausente." }\n}`,
      },
    },
    sql: {
      tools: {
        lista: `{\n  "tools": [\n    { "name": "query_readonly", "inputSchema": { "sql": "string" } }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "tools/call",\n  "params": { "name": "query_readonly", "arguments": { "sql": "SELECT model, map FROM bench ORDER BY map DESC LIMIT 3" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "content": [{ "type": "text", "text": "RF-DETR-Medium: 0.547 | YOLO12m: 0.514 | YOLO11m: 0.505" }], "isError": false }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "isError": true, "content": [{ "type": "text", "text": "Operação bloqueada: servidor configurado em modo somente leitura." }] }\n}`,
      },
      resources: {
        lista: `{\n  "resources": [\n    { "uri": "postgres://bench/schema", "mimeType": "application/json" }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "resources/read",\n  "params": { "uri": "postgres://bench/schema" }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "contents": [{ "uri": "postgres://bench/schema", "text": "tabela bench(model text, map float, ms_fp16 float)" }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32001, "message": "Sessão expirada no servidor SQL." }\n}`,
      },
      prompts: {
        lista: `{\n  "prompts": [\n    { "name": "analisar-pareto", "arguments": [{ "name": "precisao", "required": true }] }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "prompts/get",\n  "params": { "name": "analisar-pareto", "arguments": { "precisao": "fp16" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "messages": [{ "role": "user", "content": "Calcule a fronteira de Pareto em FP16 usando a tabela bench." }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32602, "message": "Precisão inválida: use fp16 ou fp32." }\n}`,
      },
    },
    github: {
      tools: {
        lista: `{\n  "tools": [\n    { "name": "create_pr", "inputSchema": { "branch": "string", "title": "string" } },\n    { "name": "list_issues", "inputSchema": { "state": "open|closed" } }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "tools/call",\n  "params": { "name": "list_issues", "arguments": { "state": "open" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "content": [{ "type": "text", "text": "#12 Corrigir imagem quebrada em redes_neurais_profundas" }], "isError": false }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "isError": true, "content": [{ "type": "text", "text": "403 Forbidden: token sem escopo de escrita no repositório." }] }\n}`,
      },
      resources: {
        lista: `{\n  "resources": [\n    { "uri": "github://portfolio-math/pulls/open", "mimeType": "application/json" }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "resources/read",\n  "params": { "uri": "github://portfolio-math/pulls/open" }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "contents": [{ "uri": "github://portfolio-math/pulls/open", "text": "[{ id: 18, title: 'feat: nova home portfolio' }]" }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32003, "message": "Limite de taxa da API do GitHub atingido." }\n}`,
      },
      prompts: {
        lista: `{\n  "prompts": [\n    { "name": "checklist-pr", "arguments": [{ "name": "pr", "required": true }] }\n  ]\n}`,
        chamada: `{\n  "jsonrpc": "2.0", "id": 3, "method": "prompts/get",\n  "params": { "name": "checklist-pr", "arguments": { "pr": "18" } }\n}`,
        ok: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": { "messages": [{ "role": "user", "content": "Revise o PR #18 conferindo build, KaTeX e links quebrados." }] }\n}`,
        erro: `{\n  "jsonrpc": "2.0", "id": 3,\n  "error": { "code": -32602, "message": "PR #18 não encontrado neste repositório." }\n}`,
      },
    },
  };

  const ex = exemplos[servidor][primitiva];

  return [
    {
      id: 0,
      nome: "1 · Handshake",
      direcao: "req",
      metodo: "initialize",
      resumo: `Cliente MCP negocia versão e capacidades com ${srv.nome} via ${srv.transporte}.`,
      payload: `{\n  "jsonrpc": "2.0", "id": 1, "method": "initialize",\n  "params": {\n    "protocolVersion": "2025-03-26",\n    "clientInfo": { "name": "agente-host", "version": "1.0" }\n  }\n}`,
    },
    {
      id: 1,
      nome: "2 · Descoberta",
      direcao: "res",
      metodo: listMethod,
      resumo: `${srv.nome} declara o catálogo disponível em formato padronizado (sem código sob medida).`,
      payload: ex.lista,
    },
    {
      id: 2,
      nome: "3 · Requisição",
      direcao: "req",
      metodo: callMethod,
      resumo: `O cliente envia a chamada tipada para ${srv.nome} seguindo o schema descoberto.`,
      payload: ex.chamada,
    },
    {
      id: 3,
      nome: "4 · Retorno",
      direcao: "res",
      metodo: callMethod,
      resumo:
        status === "erro"
          ? "Falha devolvida de forma estruturada — o agente recebe o motivo real em vez de travar."
          : "Resultado volta estruturado ao Host e entra no contexto do agente.",
      payload: status === "erro" ? ex.erro : ex.ok,
      erro: status === "erro",
    },
  ];
}

/**
 * Model Context Protocol (MCP): simulador do fluxo JSON-RPC (Handshake → Descoberta → Chamada → Retorno)
 * e comparador visual da redução combinatória N×M para N+M.
 */
export default function McpLab() {
  const palette = useLabPalette();

  const [modo, setModo] = useState<ModoMcp>("fluxo");
  const [servidor, setServidor] = useState<ServidorId>("arquivos");
  const [primitiva, setPrimitiva] = useState<PrimitivaId>("tools");
  const [statusSim, setStatusSim] = useState<StatusSim>("ok");
  const [etapaIdx, setEtapaIdx] = useState(0);

  // Parâmetros do modo arquitetura (N x M vs N + M)
  const [nHosts, setNHosts] = useState(3);
  const [mServidores, setMServidores] = useState(4);

  const etapas = montarEtapas(servidor, primitiva, statusSim);
  const etapa = etapas[etapaIdx];

  const avancar = () => setEtapaIdx((i) => (i + 1) % etapas.length);
  const reiniciar = () => setEtapaIdx(0);

  const semMcp = nHosts * mServidores;
  const comMcp = nHosts + mServidores;
  const economia = Math.round(((semMcp - comMcp) / semMcp) * 100);

  // Posições Y dos 3 servidores no SVG do modo fluxo
  const yServidores: Record<ServidorId, number> = {
    arquivos: 74,
    sql: 180,
    github: 286,
  };
  const yAtivo = yServidores[servidor];

  return (
    <div>
      <Controles>
        <Segmented<ModoMcp>
          label="Modo"
          value={modo}
          onChange={setModo}
          options={[
            { value: "fluxo", label: "Fluxo JSON-RPC" },
            { value: "arquitetura", label: "N×M vs. N+M" },
          ]}
        />

        {modo === "fluxo" ? (
          <>
            <Segmented<ServidorId>
              label="Servidor MCP"
              value={servidor}
              onChange={(v) => {
                setServidor(v);
                setEtapaIdx(1);
              }}
              options={[
                { value: "arquivos", label: "Arquivos" },
                { value: "sql", label: "SQL" },
                { value: "github", label: "GitHub" },
              ]}
            />
            <Segmented<PrimitivaId>
              label="Primitiva"
              value={primitiva}
              onChange={(v) => {
                setPrimitiva(v);
                setEtapaIdx(1);
              }}
              options={[
                { value: "tools", label: "Tool" },
                { value: "resources", label: "Resource" },
                { value: "prompts", label: "Prompt" },
              ]}
            />
            <Segmented<StatusSim>
              label="Retorno"
              value={statusSim}
              onChange={(v) => {
                setStatusSim(v);
                if (etapaIdx < 3 && v === "erro") setEtapaIdx(3);
              }}
              options={[
                { value: "ok", label: "Normal" },
                { value: "erro", label: "Erro" },
              ]}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={avancar}
                className="inline-grid place-items-center border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span
                  className={`col-start-1 row-start-1 ${
                    etapaIdx === etapas.length - 1 ? "invisible" : "visible"
                  }`}
                >
                  Próxima etapa
                </span>
                <span
                  className={`col-start-1 row-start-1 ${
                    etapaIdx === etapas.length - 1 ? "visible" : "invisible"
                  }`}
                >
                  Voltar ao início
                </span>
              </button>
              <LabButton onClick={reiniciar}>Reiniciar</LabButton>
            </div>
          </>
        ) : (
          <>
            <Slider
              label="Hosts / Agentes (N)"
              value={nHosts}
              min={2}
              max={6}
              step={1}
              onChange={setNHosts}
              display={`N = ${nHosts}`}
            />
            <Slider
              label="Ferramentas / Fontes (M)"
              value={mServidores}
              min={2}
              max={6}
              step={1}
              onChange={setMServidores}
              display={`M = ${mServidores}`}
            />
          </>
        )}
      </Controles>

      {modo === "fluxo" ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* Esquerda: diagrama das 3 camadas do MCP */}
          <Painel
            rotulo={etapa.nome}
            titulo={`Troca JSON-RPC 2.0 · método ${etapa.metodo}`}
          >
            <div className="border border-border bg-card p-3 sm:p-4">
              <svg
                viewBox="0 0 560 356"
                className="block h-auto w-full"
                role="img"
                aria-label={`Diagrama do protocolo MCP: Host e Cliente MCP conectados ao servidor ${servidor} na etapa ${etapa.nome}.`}
              >
                <defs>
                  <marker
                    id="mcp-arrow-req"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.primary} />
                  </marker>
                  <marker
                    id="mcp-arrow-res"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 0 1 L 10 5 L 0 9 z"
                      fill={etapa.erro ? palette.b : palette.a}
                    />
                  </marker>
                </defs>

                {/* Bloco esquerdo: Host (Agente / IDE) */}
                <rect
                  x="16"
                  y="32"
                  width="174"
                  height="292"
                  fill={palette.bg}
                  stroke={palette.fg}
                  strokeWidth="1.8"
                />
                <text
                  x="30"
                  y="56"
                  fill={palette.fg}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  HOST (AGENTE / IDE)
                </text>

                {/* LLM dentro do Host */}
                <rect
                  x="30"
                  y="74"
                  width="146"
                  height="92"
                  fill={palette.card}
                  stroke={palette.grid}
                  strokeWidth="1.5"
                />
                <text
                  x="42"
                  y="102"
                  fill={palette.fg}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  Modelo (LLM)
                </text>
                <text x="42" y="124" fill={palette.muted} fontSize="11">
                  Decide qual tool
                </text>
                <text x="42" y="140" fill={palette.muted} fontSize="11">
                  chamar e lê retorno
                </text>

                {/* Seta interna LLM <-> Cliente MCP */}
                <line
                  x1="103"
                  y1="166"
                  x2="103"
                  y2="206"
                  stroke={palette.muted}
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* MCP Client dentro do Host */}
                <rect
                  x="30"
                  y="206"
                  width="146"
                  height="100"
                  fill={palette.card}
                  stroke={palette.primary}
                  strokeWidth="2"
                />
                <text
                  x="42"
                  y="234"
                  fill={palette.primary}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  MCP CLIENT
                </text>
                <text x="42" y="256" fill={palette.muted} fontSize="11">
                  Fala JSON-RPC 2.0
                </text>
                <text x="42" y="272" fill={palette.muted} fontSize="11">
                  com qualquer servidor
                </text>
                <text x="42" y="288" fill={palette.muted} fontSize="11">
                  compatível
                </text>

                {/* Faixa central: protocolo JSON-RPC */}
                <rect
                  x="214"
                  y="144"
                  width="132"
                  height="72"
                  fill={palette.card}
                  stroke={
                    etapa.erro
                      ? palette.b
                      : etapa.direcao === "req"
                        ? palette.primary
                        : palette.a
                  }
                  strokeWidth="2"
                />
                <text
                  x="280"
                  y="168"
                  textAnchor="middle"
                  fill={palette.fg}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  JSON-RPC 2.0
                </text>
                <text
                  x="280"
                  y="188"
                  textAnchor="middle"
                  fill={
                    etapa.erro
                      ? palette.b
                      : etapa.direcao === "req"
                        ? palette.primary
                        : palette.a
                  }
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  {etapa.metodo}
                </text>
                <text
                  x="280"
                  y="205"
                  textAnchor="middle"
                  fill={etapa.erro ? palette.b : palette.muted}
                  fontSize="9"
                  fontFamily="var(--font-body), monospace"
                >
                  {etapa.erro
                    ? "← erro estruturado"
                    : etapa.direcao === "req"
                      ? "Cliente → Servidor"
                      : "Servidor → Cliente"}
                </text>

                {/* Conexão Client <-> JSON-RPC */}
                {etapa.direcao === "req" ? (
                  <line
                    x1="176"
                    y1="248"
                    x2="210"
                    y2="188"
                    stroke={palette.primary}
                    strokeWidth="2.4"
                    markerEnd="url(#mcp-arrow-req)"
                  />
                ) : (
                  <line
                    x1="214"
                    y1="188"
                    x2="180"
                    y2="248"
                    stroke={etapa.erro ? palette.b : palette.a}
                    strokeWidth="2.4"
                    markerEnd="url(#mcp-arrow-res)"
                  />
                )}

                {/* Conexões JSON-RPC <-> 3 servidores */}
                {SERVIDORES.map((s) => {
                  const y = yServidores[s.id];
                  const ativo = s.id === servidor;
                  if (!ativo) {
                    return (
                      <line
                        key={s.id}
                        x1="346"
                        y1="180"
                        x2="376"
                        y2={y}
                        stroke={palette.grid}
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                    );
                  }
                  return etapa.direcao === "req" ? (
                    <line
                      key={s.id}
                      x1="346"
                      y1="180"
                      x2="372"
                      y2={y}
                      stroke={palette.primary}
                      strokeWidth="2.4"
                      markerEnd="url(#mcp-arrow-req)"
                    />
                  ) : (
                    <line
                      key={s.id}
                      x1="376"
                      y1={y}
                      x2="350"
                      y2="180"
                      stroke={etapa.erro ? palette.b : palette.a}
                      strokeWidth="2.4"
                      markerEnd="url(#mcp-arrow-res)"
                    />
                  );
                })}

                {/* Servidores MCP à direita */}
                {SERVIDORES.map((s) => {
                  const y = yServidores[s.id];
                  const ativo = s.id === servidor;
                  return (
                    <g key={s.id}>
                      <rect
                        x="376"
                        y={y - 40}
                        width="168"
                        height="80"
                        fill={ativo ? palette.card : palette.bg}
                        stroke={
                          ativo
                            ? etapa.erro
                              ? palette.b
                              : palette.primary
                            : palette.grid
                        }
                        strokeWidth={ativo ? 2.2 : 1.2}
                      />
                      <text
                        x="390"
                        y={y - 14}
                        fill={ativo ? palette.fg : palette.muted}
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="var(--font-body), monospace"
                      >
                        {s.nome.toUpperCase()}
                      </text>
                      <text
                        x="390"
                        y={y + 6}
                        fill={palette.muted}
                        fontSize="10"
                        fontFamily="var(--font-body), monospace"
                      >
                        {s.sub} · {s.transporte}
                      </text>
                      <text
                        x="390"
                        y={y + 24}
                        fill={ativo ? palette.primary : palette.muted}
                        fontSize="10"
                        fontFamily="var(--font-body), monospace"
                      >
                        {ativo ? `ativo · ${primitiva}` : "tools · resources · prompts"}
                      </text>
                    </g>
                  );
                })}

                {/* Indicador sutil de conexão ativa */}
                <circle
                  cx="376"
                  cy={yAtivo}
                  r="4"
                  fill={etapa.erro ? palette.b : palette.primary}
                />
              </svg>

              {/* Seletor direto das 4 etapas do protocolo */}
              <ol className="mt-3 grid grid-cols-2 gap-1.5 border-t border-border pt-3 sm:grid-cols-4">
                {etapas.map((e, i) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setEtapaIdx(i)}
                      className={`lab-mono w-full border px-2 py-1.5 text-left text-[11px] transition-colors ${
                        i === etapaIdx
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground"
                      }`}
                    >
                      {e.nome}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </Painel>

          {/* Direita: pacote JSON-RPC e tabela de primitivas */}
          <div className="min-w-0 flex flex-col gap-5 text-sm">
            <div className="border border-border bg-card p-5 flex flex-col gap-3 min-h-[264px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`lab-mono text-xs uppercase tracking-[0.15em] font-semibold ${
                    etapa.erro
                      ? "text-[#c9652b] dark:text-[#cc7a38]"
                      : etapa.direcao === "req"
                        ? "text-primary"
                        : "text-[#008a80] dark:text-[#2ea198]"
                  }`}
                >
                  {etapa.direcao === "req" ? "Requisição →" : "← Resposta"} · {etapa.metodo}
                </span>
                <span className="lab-mono text-[11px] text-muted-foreground">JSON-RPC 2.0</span>
              </div>

              <p className="text-muted-foreground leading-relaxed">{etapa.resumo}</p>

              <pre
                className={`lab-mono mt-auto min-h-[124px] overflow-x-auto border bg-background p-3 text-xs leading-relaxed ${
                  etapa.erro ? "border-[#c9652b]" : "border-border"
                }`}
              >
                {etapa.payload}
              </pre>
            </div>

            {/* As 3 primitivas do MCP */}
            <table className="w-full border-t border-border text-xs">
              <tbody>
                <tr className="border-b border-border">
                  <th scope="row" className="lab-mono py-2.5 pr-4 text-left font-semibold text-foreground">
                    Tools
                  </th>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    Funções executáveis (ler, rodar, consultar)
                  </td>
                  <td className="lab-mono py-2.5 text-right text-primary">controla: modelo</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="lab-mono py-2.5 pr-4 text-left font-semibold text-foreground">
                    Resources
                  </th>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    Dados somente leitura identificados por URI
                  </td>
                  <td className="lab-mono py-2.5 text-right text-muted-foreground">controla: app</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="lab-mono py-2.5 pr-4 text-left font-semibold text-foreground">
                    Prompts
                  </th>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    Modelos reutilizáveis de instrução/fluxo
                  </td>
                  <td className="lab-mono py-2.5 text-right text-muted-foreground">controla: usuário</td>
                </tr>
              </tbody>
            </table>

            <p className="text-muted-foreground leading-relaxed">
              O ganho do MCP não é mágica no modelo — é desacoplamento: um servidor MCP bem feito
              funciona em qualquer Host compatível sem reescrever adaptadores para cada ferramenta.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          {/* Esquerda: grafo N x M vs N + M */}
          <Painel
            rotulo="Topologia de integração"
            titulo={`Sem padrão (${semMcp} conectores) vs. com MCP (${comMcp} conectores)`}
          >
            <div className="border border-border bg-card p-3 sm:p-4">
              <svg
                viewBox="0 0 560 320"
                className="block h-auto w-full"
                role="img"
                aria-label={`Comparação de grafos: ${semMcp} conectores sem padrão contra ${comMcp} conectores com MCP para ${nHosts} agentes e ${mServidores} ferramentas.`}
              >
                {/* Divisor central */}
                <line
                  x1="280"
                  y1="16"
                  x2="280"
                  y2="304"
                  stroke={palette.grid}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />

                {/* Títulos das metades */}
                <text
                  x="140"
                  y="28"
                  textAnchor="middle"
                  fill={palette.b}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  SEM PADRÃO · {nHosts} × {mServidores} = {semMcp}
                </text>
                <text
                  x="420"
                  y="28"
                  textAnchor="middle"
                  fill={palette.a}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-body), monospace"
                >
                  COM MCP · {nHosts} + {mServidores} = {comMcp}
                </text>

                {/* Lado esquerdo: grafo bipartido completo N x M */}
                {(() => {
                  const yH = Array.from({ length: nHosts }, (_, i) => 66 + (i * 210) / Math.max(1, nHosts - 1));
                  const yS = Array.from({ length: mServidores }, (_, i) => 66 + (i * 210) / Math.max(1, mServidores - 1));
                  return (
                    <>
                      {yH.map((yh, i) =>
                        yS.map((ys, j) => (
                          <line
                            key={`nm-${i}-${j}`}
                            x1="78"
                            y1={yh}
                            x2="202"
                            y2={ys}
                            stroke={palette.b}
                            strokeWidth="1.25"
                            opacity="0.65"
                          />
                        )),
                      )}
                      {yH.map((yh, i) => (
                        <g key={`lh-${i}`}>
                          <rect
                            x="24"
                            y={yh - 13}
                            width="54"
                            height="26"
                            fill={palette.card}
                            stroke={palette.fg}
                            strokeWidth="1.4"
                          />
                          <text
                            x="51"
                            y={yh + 4}
                            textAnchor="middle"
                            fill={palette.fg}
                            fontSize="10"
                            fontFamily="var(--font-body), monospace"
                          >
                            Host {i + 1}
                          </text>
                        </g>
                      ))}
                      {yS.map((ys, j) => (
                        <g key={`ls-${j}`}>
                          <rect
                            x="202"
                            y={ys - 13}
                            width="56"
                            height="26"
                            fill={palette.card}
                            stroke={palette.muted}
                            strokeWidth="1.4"
                          />
                          <text
                            x="230"
                            y={ys + 4}
                            textAnchor="middle"
                            fill={palette.muted}
                            fontSize="10"
                            fontFamily="var(--font-body), monospace"
                          >
                            Tool {j + 1}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}

                {/* Lado direito: barramento MCP (N + M) */}
                {(() => {
                  const yH = Array.from({ length: nHosts }, (_, i) => 66 + (i * 210) / Math.max(1, nHosts - 1));
                  const yS = Array.from({ length: mServidores }, (_, i) => 66 + (i * 210) / Math.max(1, mServidores - 1));
                  return (
                    <>
                      {/* Barra vertical MCP */}
                      <rect
                        x="404"
                        y="52"
                        width="32"
                        height="238"
                        fill={palette.a}
                        fillOpacity="0.16"
                        stroke={palette.a}
                        strokeWidth="2"
                      />
                      <text
                        x="420"
                        y="175"
                        textAnchor="middle"
                        fill={palette.a}
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="var(--font-body), monospace"
                        transform="rotate(-90 420 175)"
                      >
                        PROTOCOLO MCP
                      </text>

                      {yH.map((yh, i) => (
                        <g key={`rh-${i}`}>
                          <line
                            x1="358"
                            y1={yh}
                            x2="404"
                            y2={yh}
                            stroke={palette.a}
                            strokeWidth="2"
                          />
                          <rect
                            x="304"
                            y={yh - 13}
                            width="54"
                            height="26"
                            fill={palette.card}
                            stroke={palette.fg}
                            strokeWidth="1.4"
                          />
                          <text
                            x="331"
                            y={yh + 4}
                            textAnchor="middle"
                            fill={palette.fg}
                            fontSize="10"
                            fontFamily="var(--font-body), monospace"
                          >
                            Host {i + 1}
                          </text>
                        </g>
                      ))}

                      {yS.map((ys, j) => (
                        <g key={`rs-${j}`}>
                          <line
                            x1="436"
                            y1={ys}
                            x2="482"
                            y2={ys}
                            stroke={palette.a}
                            strokeWidth="2"
                          />
                          <rect
                            x="482"
                            y={ys - 13}
                            width="56"
                            height="26"
                            fill={palette.card}
                            stroke={palette.a}
                            strokeWidth="1.4"
                          />
                          <text
                            x="510"
                            y={ys + 4}
                            textAnchor="middle"
                            fill={palette.fg}
                            fontSize="10"
                            fontFamily="var(--font-body), monospace"
                          >
                            Srv {j + 1}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          </Painel>

          {/* Direita: tabela comparativa e fórmula */}
          <div className="min-w-0 flex flex-col gap-6 text-sm">
            <table className="w-full tabular-nums border-t border-border">
              <tbody>
                <tr className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                    Hosts / Agentes (N)
                  </th>
                  <td className="lab-mono py-2.5 text-right text-foreground">{nHosts}</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                    Ferramentas / Servidores (M)
                  </th>
                  <td className="lab-mono py-2.5 text-right text-foreground">{mServidores}</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                    Conectores sob medida (N × M)
                  </th>
                  <td className="lab-mono py-2.5 text-right font-semibold text-[#c9652b] dark:text-[#cc7a38]">
                    {semMcp}
                  </td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                    Implementações com MCP (N + M)
                  </th>
                  <td className="lab-mono py-2.5 text-right font-semibold text-[#008a80] dark:text-[#2ea198]">
                    {comMcp}
                  </td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-4 text-left font-medium text-muted-foreground">
                    Redução de integrações
                  </th>
                  <td className="lab-mono py-2.5 text-right text-foreground">
                    {economia > 0 ? `-${economia}%` : "0%"}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="text-muted-foreground leading-relaxed">
              <Formula
                block
                tex={String.raw`\text{Sem padrão: } \mathcal{O}(N \cdot M) \qquad\longrightarrow\qquad \text{Com MCP: } \mathcal{O}(N + M)`}
              />
              <p className="mt-2">
                Sem um contrato comum, cada novo agente precisa de um adaptador específico para cada
                banco, repositório ou API. Com MCP, cada Host implementa um cliente uma única vez e
                passa a enxergar qualquer servidor que fale o mesmo protocolo.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
