---
title: Sentiment Identification NLP
order: 100
category: NLP · Classificação
periodo: "2025"
atualizadoEm: "2026-12-15"
kind: full
metricKind: medida
summary: >-
  Classificar o sentimento de avaliações de um e-commerce brasileiro e medir o
  custo-benefício de incluir a classe "neutro".
metric:
  label: F1 macro · binário
  value: "0,885"
  sub: ROC AUC 0,948 · com a classe neutra, F1 0,621
  condicao: validação cruzada
stack: Python · NLTK/RSLP · TF-IDF · XGBoost · Optuna
ficha:
  contexto: Estudo individual sobre base pública
  dados: "36.159 avaliações de e-commerce em português, da Olist"
  entrega: Experimento com e sem a classe neutra, e função que mostra rótulo e confiança
figuras:
  - forma: barras
    secao: Resultado
    titulo: O modelo quase nunca reconhece o neutro
    leitura: >-
      De cada 100 avaliações neutras, ele acerta 9. As outras se dividem quase ao meio:
      47 viram negativas e 44, positivas.
    condicao: >-
      Modelo de três classes, antes da calibração, em validação cruzada com 36.159
      avaliações.
    colunas: [Classe real, Acerto na classe]
    casas: 1
    unidade: "%"
    maximo: 100
    series:
      - { rotulo: Positivo, valor: 93.05 }
      - { rotulo: Negativo, valor: 86.48 }
      - { rotulo: Neutro, valor: 9.05, destaque: true }
    fontes:
      - label: Matriz de confusão no notebook
        url: https://github.com/rvanguita/sentiment-identification-nlp/blob/bcdcd5e7dc1edf35c9d9c74a680dc7096e8b61cc/main.ipynb
repos:
  - label: Resultados no README
    url: https://github.com/rvanguita/sentiment-identification-nlp#model-training-and-evaluation
  - label: Código no GitHub
    url: https://github.com/rvanguita/sentiment-identification-nlp
description: >-
  Classificação de sentimento de avaliações de e-commerce (dataset Olist):
  pipeline de texto (RSLP, TF-IDF) + XGBoost por Optuna. F1 macro de 0,885 no
  recorte binário; incluir "neutro" derruba para 0,621.
---

## Problema

Avaliação de e-commerce vem com nota e com texto, e as duas nem sempre contam a mesma
história. A pergunta era classificar o sentimento do comentário — e, principalmente,
medir **o que custa acrescentar a classe "neutro"**.

Por isso o projeto foi montado como um experimento A/B: o modelo binário é a variante A,
o multiclasse é a B, e o objeto de estudo é a diferença entre elas.

## Dados

Avaliações de um marketplace brasileiro, com duas colunas aproveitadas: o texto do
comentário e a nota de 1 a 5.

A conversão para rótulo é uma decisão de modelagem, não um dado: notas 1 a 3 viraram
negativo e 4 a 5 positivo. A distribuição resultante é **62% positivo contra 38%
negativo** — desequilíbrio moderado, que já pende a balança antes de qualquer modelo. Há
uma razão cultural plausível para isso: cliente satisfeito raramente escreve sem ser
provocado, enquanto pedido com problema puxa avaliação.

Texto em português exigiu o tratamento correspondente: remoção de stopwords,
**stemming com RSLP** — que é específico do português, não o Snowball genérico — e
vetorização **TF-IDF**.

## Método

Fase 1, binário. Fase 2, o mesmo pipeline com a classe **neutro** separada, agora
sub-representada frente às outras duas.

A parte interessante é o que a fase 2 obrigou a olhar: **calibração de probabilidade**
(via `CalibratedClassifierCV`), métrica **macro**, que dá o mesmo peso às três classes em
vez de esconder o desempenho ruim na mais rara, e a matriz de confusão especificamente
entre neutro e as outras duas.

No fim, uma função usa o modelo binário: recebe uma frase e mostra o rótulo **junto com o
grau de confiança**, em vez de só o rótulo. É o que permite a quem consome decidir quando
não confiar.

## Resultado

No recorte binário, em validação cruzada estratificada: **F1 macro de 0,885** e **ROC AUC
de 0,948**. Duas ressalvas: os hiperparâmetros foram escolhidos nas mesmas dobras, então o
resultado pode ser um pouco otimista; e a célula que mede esse recorte está desativada no
notebook, por isso os números vêm da tabela do README.

No multiclasse, o F1 macro cai para **0,621**. Essa queda é o resultado do experimento, não
um efeito colateral dele — acrescentar uma classe sub-representada custa caro, e o número
mostra quanto. A acurácia do multiclasse permanece em 0,836, o que ilustra de novo por
que ela não serve sozinha: ela é sustentada pelas duas classes grandes enquanto a terceira
vai mal.

A calibração repetiu a lição: com ela, a acurácia sobe para 0,840 e o F1 macro cai para
0,589.
