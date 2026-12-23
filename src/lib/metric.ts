// O vocabulário da aferição tipada, num lugar só.
//
// Cada afirmação do portfólio declara o que ela é. Um número aferido em teste e
// um escopo de arquitetura não podem receber o mesmo tratamento — é essa
// distinção que o site assume como assinatura, e ela precisa da mesma lista de
// termos no cartão (Readout) e na legenda (MetricLegend).
export type MetricKind =
  "medida" | "arquitetura" | "publicacao" | "desenvolvimento";

/** Ordem de leitura da legenda: do mais forte ao declaradamente incompleto. */
export const METRIC_KINDS: readonly MetricKind[] = [
  "medida",
  "arquitetura",
  "publicacao",
  "desenvolvimento",
];

/**
 * Em que dados uma métrica foi medida. Um número sem isso não se compara com
 * nada, e "em teste" era falso para metade deles: o do sentimento sempre foi de
 * validação cruzada.
 */
export const METRIC_CONDICOES = [
  "conjunto de teste",
  "validação cruzada",
  "validação temporal",
] as const;
export type MetricCondicao = (typeof METRIC_CONDICOES)[number];

/** O termo que aparece na etiqueta do cartão. */
export const METRIC_TAG: Record<MetricKind, string> = {
  medida: "Resultado medido",
  arquitetura: "Arquitetura implementada",
  publicacao: "Publicação",
  desenvolvimento: "Em desenvolvimento",
};

/** Contexto de cada tipo na legenda ao final do catálogo. */
export const METRIC_GLOSS: Record<MetricKind, string> = {
  medida:
    "Métrica calculada em dados fora do treino; a etiqueta diz em qual condição.",
  arquitetura: "Componentes e fluxo construídos, com código disponível.",
  publicacao: "Artigo e referência de pesquisa; consulte o status na ficha.",
  desenvolvimento: "Projeto em andamento, com entregas ainda incompletas.",
};

/** A etiqueta completa: o tipo e, quando há medida, a condição dela. */
export const etiqueta = (kind: MetricKind, condicao?: MetricCondicao) =>
  [METRIC_TAG[kind], condicao].filter(Boolean).join(" · ");

/** Em que pé está um artigo. Abre o `sub` de toda publicação; o schema exige. */
export const STATUS_DE_ARTIGO = ["submetido", "aceito", "publicado"] as const;

interface Resultado {
  metricKind: MetricKind;
  metric: {
    label: string;
    value: string;
    sub?: string;
    condicao?: MetricCondicao;
  };
}

/**
 * O resultado em uma linha, para a lista compacta do catálogo. A ressalva vai junto:
 * a medida leva a condição, e o artigo leva o status.
 */
export function emUmaLinha({ metricKind, metric }: Resultado): string {
  const tipo = METRIC_TAG[metricKind];
  switch (metricKind) {
    case "medida": {
      // O número vem logo depois do nome: "F1 macro 0,885 · binário · validação cruzada".
      const [nome, ...recorte] = metric.label.split(" · ");
      return [`${nome} ${metric.value}`, ...recorte, metric.condicao].join(
        " · ",
      );
    }
    case "publicacao":
      return `${tipo} · ${metric.value} · ${metric.sub?.split(" · ")[0]}`;
    case "arquitetura":
      return `${tipo} · ${metric.value}`;
    case "desenvolvimento":
      return tipo;
  }
}
