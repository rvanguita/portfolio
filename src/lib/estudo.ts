// O estudo de caso: as seções que todo projeto tem e os números que as provam.

/** Os quatro tempos do estudo de caso, na ordem em que o texto os traz. */
export const SECOES = ["Problema", "Dados", "Método", "Resultado"] as const;

/**
 * Corta o HTML do Markdown em cada <h2>, para que a figura fique ao lado da
 * seção que ela prova. Partir o HTML pronto evita MDX: o texto continua Markdown
 * puro e a figura continua dado validado no frontmatter.
 */
export function secoesDe(html: string) {
  return html
    .split(/(?=<h2\b)/)
    .filter((trecho) => trecho.trim())
    .map((trecho) => ({
      titulo: trecho.match(/<h2\b[^>]*>(.*?)<\/h2>/s)?.[1] ?? "",
      html: trecho,
    }));
}

/** As linhas de uma figura, um bloco por grupo, na ordem em que os grupos aparecem. */
export const porGrupo = <T extends { grupo?: string }>(linhas: T[]) => [
  ...Map.groupBy(linhas, ({ grupo }) => grupo),
];

/** O número como o site escreve: vírgula decimal, ponto de milhar, unidade colada. */
export const formata = (valor: number, casas = 0, unidade = "") =>
  valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }) + unidade;
