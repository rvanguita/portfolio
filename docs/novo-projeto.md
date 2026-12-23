# Publicar um projeto novo

O [PRD](./prd.md#critério-de-entrada-de-projeto) diz **quando** um projeto entra: repositório
público, versão mínima entregue e resultado que se sustenta. Este guia diz **como**.

## Passos

1. **Datas.** `node scripts/datas_repo.mjs dono/repositório` dá o `atualizadoEm` e o começo
   do `periodo`, mostra os últimos commits e recusa repositório privado.
2. **Página.** Crie `src/content/projetos/<slug>.md` com o modelo abaixo. O slug vira a URL
   e não muda depois.
3. **Lugar no catálogo.** `order` vai de dez em dez: para entrar entre 20 e 30, use 25. Os
   seis primeiros são cartões; os outros, linhas.
4. **Tecnologias.** Nome novo em `stack` entra também em `CANONICAS`, em `src/lib/stack.ts`.
   Outra grafia de um nome que já existe, como "Python 3.12", entra em `ALIAS`.
5. **Competências.** Acrescente o slug em `projectIds`, em `src/data/skills.ts`, só nos
   itens que o repositório comprova.
6. **Rotas.** Acrescente `/projetos/<slug>/` em `tests/rotas.txt`. Se uma tecnologia chegou
   ao segundo projeto, ela ganhou página: acrescente essa rota também.
7. **Conferência.** `npm run format:check`, `npm run build`, `npm run check`, `npm test` e
   `node scripts/check_links.mjs`. O build vem antes dos testes, que leem `dist/`.

Só quando for o caso:

- **Home:** o destaque e os dois cartões são escolhidos em `src/data/home.ts`.
- **PDF:** se o projeto entrar no currículo, edite `scripts/dossier-content.json` e regenere
  com `npm run dossier:generate`.
- **Tema novo:** se ele provar uma capacidade que ninguém provava, veja `knowsAbout` em
  `src/pages/index.astro`.

## Modelo

Para projeto com estudo de caso escrito. Sem ele, use `kind: light` com o campo `spec`, que
está em `src/content.config.ts`.

```yaml
---
title: Nome do Projeto
order: 25
category: Engenharia de Dados · Tema
periodo: "2026"
atualizadoEm: "2026-12-22"
kind: full
summary: O que ele faz, em uma ou duas frases.
metricKind: medida # ou arquitetura, publicacao, desenvolvimento
metric:
  label: Nome da métrica
  value: "0,000"
  sub: outra métrica 0,00 # em publicacao, começa com submetido, aceito ou publicado
  condicao: conjunto de teste # só em medida
stack: Python · SQL · Docker
ficha:
  contexto: Projeto individual de …
  dados: De onde vêm e quantos são
  entrega: O que existe hoje e dá para abrir
figuras: # opcional
  - forma: barras
    secao: Resultado
    titulo: A conclusão, não o nome do gráfico
    leitura: O que se vê, em uma ou duas frases.
    condicao: Em que dados foi medido.
    colunas: [O que se compara, Nome da métrica]
    casas: 3
    series:
      - { rotulo: Modelo, valor: 0.000, destaque: true }
      - { rotulo: Regra simples, valor: 0.000 }
    fontes:
      - label: Relatório de avaliação
        url: https://github.com/dono/repositório/blob/<commit de 40 dígitos>/docs/avaliacao.md
repos:
  - label: Código no GitHub
    url: https://github.com/dono/repositório
description: O texto que a busca mostra, até 160 caracteres.
---
## Problema

## Dados

## Método

## Resultado
```

`architecture` só entra se o texto descrever camadas de verdade; copie o formato de
`fastf1.md`.

## Antes de escrever um número

- Abra o arquivo que o produz e confira em que dados ele foi medido. Modelo avaliado nas
  linhas em que treinou não é resultado; divisão aleatória em série temporal também não.
- Copie do arquivo, não do README do projeto.
- O elo da figura leva ao commit em que você leu o número, nunca à `main`.
- Dado pessoal não vira figura nem captura.

## O que falha sozinho

| Esquecimento                                            | Quem avisa                     |
| ------------------------------------------------------- | ------------------------------ |
| Campo faltando, medida sem condição, artigo sem status  | build                          |
| Tecnologia fora de `CANONICAS`                          | build                          |
| Slug errado em `skills.ts` ou `home.ts`                 | build                          |
| Fonte de figura fora de um commit, barra fora da escala | build                          |
| Rota nova ou sumida, `order` repetido                   | `npm test`                     |
| Camada no diagrama que o texto não cita                 | `npm test`                     |
| Repositório privado, renomeado ou apagado               | `node scripts/check_links.mjs` |

O que **ninguém** avisa: afirmação que o código não sustenta, layout quebrado e
`atualizadoEm` velho. Leia a página ao lado do repositório e abra em 360, 768 e 1440 px,
nos dois temas.
