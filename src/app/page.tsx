import Link from "next/link";
import { ArrowRight, ArrowUpRight, FlaskConical, Github, BookOpen } from "lucide-react";
import { getSortedPostsData } from "@/lib/posts";
import { FEATURED_PROJECTS } from "@/lib/projects";
import { EXPERIMENTOS } from "./components/lab/registry";
import ProjectEvidencePanel from "./components/home/ProjectEvidencePanel";

const GITHUB_URL = "https://github.com/ronaldandrade";

const SPEC_ROWS = [
  { label: "Foco", value: "Visão Computacional, Deep Learning e Dados" },
  { label: "Formação", value: "Pós-graduação em Ciência de Dados e IA" },
  { label: "Stack", value: "Python, PyTorch, OpenCV, Ultralytics, SQL" },
];

export default function Home() {
  const totalPosts = getSortedPostsData().length;
  const totalExperiments = EXPERIMENTOS.length;
  const projectCount = FEATURED_PROJECTS.length;

  return (
    <div className="home-bench w-full flex-grow flex flex-col">
      <div className="w-full max-w-[1280px] mx-auto px-6 md:px-10">
        <h1 className="sr-only">
          Ronald Andrade — Portfólio de Visão Computacional, Dados e Inteligência Artificial
        </h1>

        {/* ===== 01. FICHA TÉCNICA ===== */}
        <section className="py-10 md:py-14">
          <aside
            aria-label="Ficha técnica"
            className="bench-visor mx-auto w-full max-w-3xl border border-border bg-card p-6 sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
              <span className="bench-mono text-[11px] uppercase tracking-[0.18em] text-foreground">
                Ficha técnica
              </span>
              <span className="bench-mono text-[11px] uppercase tracking-[0.16em] text-primary">
                Portfólio · 2026
              </span>
            </div>

            <dl className="divide-y divide-border/70 text-sm">
              {SPEC_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[92px_minmax(0,1fr)] gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <dt className="bench-mono pt-0.5 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd className="min-w-0 leading-snug text-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>

            {/* Atalhos discretos para o restante do ecossistema técnico */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-4">
              <Link
                href="/blog"
                className="group flex flex-col gap-1 border border-border bg-background/70 p-2.5 transition-colors duration-150 hover:border-foreground"
              >
                <span className="flex items-center justify-between text-muted-foreground group-hover:text-primary">
                  <BookOpen size={14} aria-hidden="true" />
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
                <span className="bench-mono text-[11px] text-foreground">
                  Artigos ({totalPosts})
                </span>
              </Link>

              <Link
                href="/laboratorio"
                className="group flex flex-col gap-1 border border-border bg-background/70 p-2.5 transition-colors duration-150 hover:border-foreground"
              >
                <span className="flex items-center justify-between text-muted-foreground group-hover:text-primary">
                  <FlaskConical size={14} aria-hidden="true" />
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
                <span className="bench-mono text-[11px] text-foreground">
                  Lab ({totalExperiments})
                </span>
              </Link>

              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col gap-1 border border-border bg-background/70 p-2.5 transition-colors duration-150 hover:border-foreground"
              >
                <span className="flex items-center justify-between text-muted-foreground group-hover:text-primary">
                  <Github size={14} aria-hidden="true" />
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
                <span className="bench-mono text-[11px] text-foreground">GitHub</span>
              </a>
            </div>
          </aside>
        </section>

        {/* ===== 02. PROJETOS EM DESTAQUE ===== */}
        <section id="projetos" className="scroll-mt-24 border-t border-rule pt-12 pb-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="bench-mono mb-2 text-xs uppercase tracking-[0.2em] text-primary">
                01 · Projetos em destaque
              </p>
              <h2 className="text-3xl md:text-4xl">Trabalhos selecionados</h2>
              <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                Estudos completos em visão computacional com dados reais, protocolo documentado e
                análise crítica das limitações.
              </p>
            </div>
            <p className="bench-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              {projectCount} {projectCount === 1 ? "projeto" : "projetos"} · Visão Computacional
            </p>
          </div>

          <div className="space-y-8">
            {FEATURED_PROJECTS.map((project) => (
              <article
                key={project.slug}
                className="grid border border-border bg-card lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
              >
                {/* Lado esquerdo: problema -> abordagem -> resultado */}
                <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="bench-mono mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                      <span className="text-primary">Projeto {project.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.domain}</span>
                    </div>

                    <h3 className="mb-5 text-2xl leading-snug sm:text-[1.75rem]">
                      {project.title}
                    </h3>

                    <dl className="space-y-3 text-sm leading-relaxed">
                      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-3">
                        <dt className="bench-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:pt-0.5">
                          Problema
                        </dt>
                        <dd className="text-muted-foreground">{project.problem}</dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-3">
                        <dt className="bench-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:pt-0.5">
                          Abordagem
                        </dt>
                        <dd className="text-muted-foreground">{project.approach}</dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-3">
                        <dt className="bench-mono text-[11px] uppercase tracking-[0.14em] text-foreground sm:pt-0.5">
                          Resultado
                        </dt>
                        <dd className="text-foreground">{project.result}</dd>
                      </div>
                    </dl>

                    {/* Faixa de métricas chave */}
                    <dl className="mt-6 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-3">
                      {project.metrics.map((m) => (
                        <div key={m.label} className="bg-background/75 px-3.5 py-3">
                          <dt className="bench-mono text-base font-semibold text-foreground">
                            {m.value}
                          </dt>
                          <dd className="mt-0.5 text-xs text-muted-foreground">{m.label}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {/* Rodapé do card: stack e ação */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                    <ul className="flex flex-wrap gap-1.5" aria-label="Tecnologias utilizadas">
                      {project.stack.map((tech) => (
                        <li
                          key={tech}
                          className="bench-mono border border-border bg-background/70 px-2 py-1 text-[11px] text-muted-foreground"
                        >
                          {tech}
                        </li>
                      ))}
                    </ul>

                    <Link
                      href={project.articleHref}
                      className="group inline-flex shrink-0 items-center gap-2 border border-foreground/30 bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover:border-foreground hover:text-primary"
                    >
                      <span>{project.articleLabel}</span>
                      <ArrowRight
                        size={15}
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </div>

                {/* Lado direito: painel demonstrativo com interatividade leve */}
                <ProjectEvidencePanel
                  kind={project.evidenceKind}
                  cover={project.cover}
                  coverAlt={project.coverAlt}
                />
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
