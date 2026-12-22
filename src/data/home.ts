/**
 * Os três projetos da abertura.
 *
 * Separados de `order`, que só ordena o catálogo: um projeto novo no começo da lista
 * não pode trocar o destaque da home sem alguém decidir. O destaque precisa declarar
 * `architecture`, porque o diagrama é a imagem da abertura.
 */
export const HOME = {
  destaque: "fastf1",
  apoio: ["bank-churn", "rotaperfume"],
} as const;
