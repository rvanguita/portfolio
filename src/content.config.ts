import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import type { SchemaContext } from "astro:content";
import { METRIC_CONDICOES } from "./lib/metric";
import { SECOES, formata } from "./lib/estudo";

// Commit fixo, e não `main`: o número citado continua conferível mesmo que o
// repositório mude depois.
const fonte = z.object({
  label: z.string(),
  url: z
    .string()
    .regex(
      /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/[0-9a-f]{40}(?:\/|$)/,
      "a fonte de uma figura aponta para um arquivo num commit (40 dígitos)",
    ),
});

/** Uma evidência do estudo de caso. As formas estão descritas em Figura.astro. */
const figura = ({ image }: SchemaContext) => {
  const comum = {
    // O <h2> ao lado do qual a figura aparece.
    secao: z.enum(SECOES),
    titulo: z.string(),
    // O que a figura mostra, em uma ou duas frases: quem não lê o gráfico lê isto.
    leitura: z.string(),
    // Em que dados o número foi medido, ou de quando é a captura.
    condicao: z.string(),
    fontes: z.array(fonte).min(1),
  };
  return z.discriminatedUnion("forma", [
    z.object({
      ...comum,
      forma: z.literal("barras"),
      // O que se compara e a medida, nessa ordem.
      colunas: z.tuple([z.string(), z.string()]),
      casas: z.number().int().min(0).default(0),
      unidade: z.string().default(""),
      // Fim da escala, que começa sempre no zero. Sem ele, vale a maior barra.
      maximo: z.number().positive().optional(),
      marca: z.object({ valor: z.number(), rotulo: z.string() }).optional(),
      series: z
        .array(
          z.object({
            rotulo: z.string(),
            valor: z.number().min(0),
            grupo: z.string().optional(),
            // Só para barra que É uma camada de armazenamento, como no diagrama.
            camada: z.enum(["raw", "bronze", "silver", "gold"]).optional(),
            destaque: z.boolean().default(false),
          }),
        )
        .min(2),
    }),
    z.object({
      ...comum,
      forma: z.literal("tabela"),
      colunas: z.array(z.string()).min(2),
      linhas: z
        .array(
          z.object({
            celulas: z.array(z.string()).min(2),
            grupo: z.string().optional(),
          }),
        )
        .min(2),
    }),
    z.object({
      ...comum,
      forma: z.literal("tela"),
      imagem: image(),
      alt: z.string(),
    }),
  ]);
};

// Coleção 'projetos'. `kind: full` traz corpo Markdown (estudo de
// caso migrado verbatim); `kind: light` traz só a ficha `spec` estruturada.
const projetos = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projetos" }),
  schema: (contexto) =>
    z
      .object({
        title: z.string(),
        order: z.number(),
        category: z.string(),
        // Período do trabalho, para o leitor situar recência. Vem da data real dos
        // repositórios do projeto (criação → último push), nunca de estimativa.
        periodo: z.string(),
        // Data do último trabalho no projeto, em ISO. Alimenta o `lastmod` do
        // sitemap, que precisa de timestamp — `periodo` é intervalo de exibição.
        atualizadoEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        kind: z.enum(["full", "light"]),
        summary: z.string(),
        leadHtml: z.string().optional(),
        metric: z.object({
          label: z.string(),
          value: z.string(),
          sub: z.string().optional(),
          // Em que dados o número foi medido. Exigida de toda `medida` e recusada
          // nas demais, no superRefine abaixo.
          condicao: z.enum(METRIC_CONDICOES).optional(),
        }),
        // O que `metric` de fato é. Obrigatório e sem valor padrão de propósito:
        // só 3 dos 10 projetos têm métrica aferida, e um padrão silencioso faria
        // escopo, arquitetura e propriedade de dataset passarem por resultado.
        metricKind: z.enum([
          "medida",
          "arquitetura",
          "publicacao",
          "desenvolvimento",
        ]),
        stack: z.string(),
        // A leitura de dez segundos, ao lado do texto: para que o projeto existe,
        // com que dados trabalha e o que entrega hoje.
        ficha: z.object({
          contexto: z.string(),
          dados: z.string(),
          entrega: z.string(),
        }),
        // Figuras do estudo de caso. Opcional de propósito, como `architecture`:
        // projeto sem resultado válido, ou com dado pessoal, fica sem nenhuma.
        figuras: z.array(figura(contexto)).max(3).default([]),
        // Arquitetura em camadas, quando o projeto tem uma de verdade. Opcional de
        // propósito: só 5 dos 10 projetos têm fluxo medalhão, e um diagrama genérico
        // nos outros inventaria um pipeline que o estudo de caso não descreve.
        // Cada diagrama tem de ser fiel ao seu próprio caso — o Rota do Perfume,
        // por exemplo, vai de bronze a gold e não tem camada raw.
        architecture: z
          .object({
            caption: z.string(),
            orchestrator: z.string().optional(),
            stages: z
              .array(
                z.object({
                  layer: z.enum(["source", "raw", "bronze", "silver", "gold"]),
                  name: z.string(),
                  detail: z.string(),
                  tech: z.string(),
                }),
              )
              .min(2),
            outputs: z
              .array(z.object({ role: z.string(), tech: z.string() }))
              .default([]),
          })
          .optional(),
        repos: z
          .array(z.object({ label: z.string(), url: z.string() }))
          .default([]),
        spec: z
          .object({
            problema: z.string(),
            dados: z.string(),
            metodo: z.string(),
            resultado: z.string(),
          })
          .optional(),
        description: z.string(),
      })
      // `spec` é opcional no objeto porque `kind: full` não a usa — mas um projeto
      // `light` sem ela publicaria quatro <dd> vazios e passaria no build. Amarrar
      // as duas coisas aqui transforma esse descuido em erro de schema.
      .superRefine((project, ctx) => {
        if (project.kind === "light" && !project.spec) {
          ctx.addIssue({
            code: "custom",
            path: ["spec"],
            message:
              "kind: light exige a ficha `spec` (problema, dados, metodo, resultado).",
          });
        }
        if ((project.metricKind === "medida") !== !!project.metric.condicao) {
          ctx.addIssue({
            code: "custom",
            path: ["metric", "condicao"],
            message:
              "metricKind: medida exige `metric.condicao`, e só ela pode declarar uma.",
          });
        }
        if (project.kind === "light" && project.figuras.length > 0) {
          ctx.addIssue({
            code: "custom",
            path: ["figuras"],
            message:
              "kind: light não tem seções de texto onde uma figura possa aparecer.",
          });
        }
        // Barra maior que a escala vazaria do trilho; linha com célula a menos
        // desalinharia a tabela. Os dois passariam no build e só se veriam na tela.
        project.figuras.forEach((figura, i) => {
          const problema =
            figura.forma === "barras" &&
            figura.series.some((s) => s.valor > (figura.maximo ?? Infinity))
              ? "há barra maior que `maximo`."
              : figura.forma === "tabela" &&
                  figura.linhas.some(
                    (l) => l.celulas.length !== figura.colunas.length,
                  )
                ? "cada linha precisa de uma célula por coluna."
                : undefined;
          if (problema) {
            ctx.addIssue({
              code: "custom",
              path: ["figuras", i],
              message: problema,
            });
          }
        });
        // A mesma medida não pode sair com dois valores na mesma página: a barra em
        // destaque repete o número do topo.
        project.figuras.forEach((figura, i) => {
          if (figura.forma !== "barras") return;
          if (figura.colunas[1] !== project.metric.label) return;
          const escolhida = figura.series.find((serie) => serie.destaque);
          const valor =
            escolhida && formata(escolhida.valor, figura.casas, figura.unidade);
          if (valor !== project.metric.value) {
            ctx.addIssue({
              code: "custom",
              path: ["figuras", i, "series"],
              message: `a barra em destaque mostra "${valor}", e o resultado do projeto é "${project.metric.value}".`,
            });
          }
        });
      }),
});

export const collections = { projetos };
