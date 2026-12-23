// O catálogo em ordem e a busca por id. As páginas leem daqui para que a ordem seja uma
// só, e para que um id errado quebre o build em vez de sumir com um elo.
import { getCollection, type CollectionEntry } from "astro:content";

export type Projeto = CollectionEntry<"projetos">;

/** Dois projetos na ordem do catálogo. */
export const porOrdem = (a: Projeto, b: Projeto) => a.data.order - b.data.order;

/** Todos os projetos, na ordem do catálogo. */
export const catalogo = async () =>
  (await getCollection("projetos")).sort(porOrdem);

/** O projeto de um id. Id que não existe é erro de quem escreveu. */
export function acha(projetos: Projeto[], id: string): Projeto {
  const projeto = projetos.find((entrada) => entrada.id === id);
  if (!projeto) throw new Error(`Projeto não encontrado: "${id}".`);
  return projeto;
}
