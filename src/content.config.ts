import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import type { SchemaContext } from "astro:content";
import { STATUS_DE_ARTIGO, METRIC_CONDICOES } from "./lib/metric";
import { SECOES, formata } from "./lib/estudo";

/** Texto que a página mostra: vazio, passaria no build e só se veria na tela. */
const texto = z.string().trim().min(1, "texto vazio");

// Commit fixo, e não `main`: o número citado continua conferível mesmo que o
// repositório mude depois.
const fonte = z.object({
  label: texto,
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
    titulo: texto,
    // O que a figura mostra, em uma ou duas frases: quem não lê o gráfico lê isto.
    leitura: texto,
    // Em que dados o número foi medido, ou de quando é a captura.
    condicao: texto,
    fontes: z.array(fonte).min(1),
  };
  return z.discriminatedUnion("forma", [
    z.object({
      ...comum,
      forma: z.literal("barras"),
      // O que se compara e a medida, nessa ordem.
      colunas: z.tuple([texto, texto]),
      casas: z.number().int().min(0).default(0),
      unidade: z.string().default(""),
      // Fim da escala, que começa sempre no zero. Sem ele, vale a maior barra.
      maximo: z.number().positive().optional(),
      marca: z.object({ valor: z.number().min(0), rotulo: texto }).optional(),
      series: z
        .array(
          z.object({
            rotulo: texto,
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
      colunas: z.array(texto).min(2),
      linhas: z
        .array(
          z.object({
            celulas: z.array(texto).min(2),
            grupo: z.string().optional(),
          }),
        )
        .min(2),
    }),
    z.object({
      ...comum,
      forma: z.literal("tela"),
      imagem: image(),
      alt: texto,
    }),
  ]);
};

type Figura = z.infer<ReturnType<typeof figura>>;

/** O que o formato aceita e a página mostraria errado. */
function defeito(figura: Figura, resultado: { label: string; value: string }) {
  let repetidos: (string | undefined)[] | undefined;
  if (figura.forma === "barras") {
    const { series, marca, casas, unidade } = figura;
    const maximo = figura.maximo ?? Math.max(...series.map((s) => s.valor));
    if (series.some((s) => s.valor > maximo))
      return "há barra maior que `maximo`.";
    if (marca && marca.valor > maximo) return "`marca` fica fora da escala.";
    if (figura.colunas[1] === resultado.label)
      repetidos = series
        .filter((s) => s.destaque)
        .map((s) => formata(s.valor, casas, unidade));
  }
  if (figura.forma === "tabela") {
    const { colunas, linhas } = figura;
    if (linhas.some((l) => l.celulas.length !== colunas.length))
      return "cada linha precisa de uma célula por coluna.";
    const coluna = colunas.indexOf(resultado.label);
    if (coluna > 0) repetidos = linhas.map((l) => l.celulas[coluna]);
  }
  // A mesma medida não pode sair com dois valores na mesma página: a barra em
  // destaque, ou uma linha da tabela, repete o número do topo.
  if (repetidos && !repetidos.includes(resultado.value))
    return `${resultado.label} mostra ${repetidos.join(", ") || "nenhum destaque"}, e o resultado do projeto é ${resultado.value}.`;
}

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
        // poucos projetos têm métrica aferida, e um padrão silencioso faria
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
          contexto: texto,
          dados: texto,
          entrega: texto,
        }),
        // Figuras do estudo de caso. Opcional de propósito, como `architecture`:
        // projeto sem resultado válido, ou com dado pessoal, fica sem nenhuma.
        figuras: z.array(figura(contexto)).max(3).default([]),
        // Arquitetura em camadas, quando o projeto tem uma de verdade. Opcional de
        // propósito: metade dos projetos não tem fluxo em camadas, e um diagrama genérico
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
        // "Publicação" sozinha deixaria um artigo submetido parecer publicado.
        if (
          project.metricKind === "publicacao" &&
          !STATUS_DE_ARTIGO.some((s) => project.metric.sub?.startsWith(s))
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["metric", "sub"],
            message: `metricKind: publicacao abre \`sub\` com o status do artigo: ${STATUS_DE_ARTIGO.join(", ")}.`,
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
        project.figuras.forEach((figura, i) => {
          const message = defeito(figura, project.metric);
          if (message)
            ctx.addIssue({ code: "custom", path: ["figuras", i], message });
        });
      }),
});

export const collections = { projetos };
