---
title: Credit Card Fraud Detection
order: 90
category: Detecção de Fraude
periodo: "2025"
atualizadoEm: "2026-12-15"
kind: full
metricKind: desenvolvimento
summary: >-
  Detectar transações fraudulentas de cartão num dataset real fortemente
  desbalanceado, sem se deixar enganar por métricas infladas.
metric:
  label: fraude nos dados
  value: "0,17%"
  sub: 284.807 registros · em desenvolvimento
stack: Python · XGBoost · Optuna · SMOTE · TensorFlow (LSTM)
ficha:
  contexto: Estudo individual, em desenvolvimento
  dados: "284.807 transações reais de cartão, do Kaggle; 0,17% são fraude"
  entrega: Código dos dois caminhos de modelo; resultado ainda não medido
repos:
  - label: Código no GitHub
    url: https://github.com/rvanguita/fraud-detection
description: >-
  Detecção de fraude em transações de cartão num dataset real fortemente
  desbalanceado (ULB, ~0,17% de fraude): XGBoost com SMOTE e Optuna de um lado,
  LSTM com focal loss do outro. Em desenvolvimento, sem resultado consolidado.
---

## Problema

Fraude em cartão é o caso didático de classificação desbalanceada: menos de 0,2% das
transações são fraudulentas. O problema real não é treinar um modelo — é **não se
enganar com a métrica**.

Num conjunto com 99,8% de uma classe, um modelo que responde "legítimo" para tudo acerta
99,8%. Acurácia deixa de significar qualquer coisa, e ROC AUC infla, porque o enorme
número de verdadeiros negativos domina a conta. O trabalho aqui é montar o pipeline de
tratamento do desbalanceamento e escolher a métrica que sobrevive a ele.

## Dados

Base pública de transações reais de um banco europeu: **284.807 registros, 31 colunas**,
com fraude em **0,17%** dos casos.

As colunas `V1` a `V28` passaram por PCA antes da publicação — não se sabe o que cada uma
significa. É anonimização, não escolha de modelagem: preserva a privacidade de quem
transacionou, ao custo de tornar a interpretação por variável impossível. Sobram legíveis
apenas `Time`, em segundos desde o primeiro registro, e `Amount`.

A checagem inicial encontrou **1.081 linhas repetidas**. Elas foram mantidas, e o efeito
disso na validação ainda precisa ser medido: uma transação repetida pode cair no treino e
no teste ao mesmo tempo.

## Método

Dois caminhos de modelo, deliberadamente diferentes. O primeiro é **XGBoost**, com
hiperparâmetros buscados por **Optuna** em validação estratificada. Na busca, o **SMOTE**
fica dentro do pipeline, para que a amostra sintética nasça só na partição de treino de
cada dobra e não vaze para a validação. O segundo é uma rede **LSTM** com **focal loss**, que ataca o
mesmo problema pelo lado da função de custo: dá peso ao caso raro em vez de reequilibrar a
amostra.

Um acerto já está na fila: a busca do Optuna ainda otimiza ROC AUC, justamente a métrica
que a seção Problema descarta. A troca pela área sob a curva de precisão e revocação vem
antes de qualquer número.

O código de apoio está em `src/` como classes reutilizáveis — o afinador de
hiperparâmetros, a avaliação e os gráficos —, não espalhado pelo notebook.

## Resultado

**Em desenvolvimento.** O código dos dois caminhos está escrito, mas no notebook a busca
do Optuna e a avaliação do XGBoost estão desativadas, e o pipeline final ainda não usa o
SMOTE nem os parâmetros da busca. A LSTM só passou por um treino curto, de uma época.
**Não há resultado consolidado** para publicar.

Não vou anunciar número aqui antes de ter a métrica certa medida do jeito certo — que é
exatamente o erro contra o qual este projeto foi construído.
