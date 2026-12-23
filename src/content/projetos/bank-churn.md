---
title: Bank Customer Churn Prediction
order: 20
category: Classificação · Risco
periodo: "2024–26"
atualizadoEm: "2026-12-22"
kind: full
metricKind: medida
summary: >-
  Antecipar quais clientes de um banco europeu vão encerrar a conta: três
  modelos de gradient boosting comparados, com SHAP explicando cada risco.
leadHtml: >-
  Identificar, antes do cancelamento, quais clientes de um banco europeu têm
  maior propensão a encerrar a conta. No dataset analisado,
  <strong>20,4%</strong> da base havia deixado o banco.
metric:
  label: ROC AUC
  value: "0,875"
  sub: acurácia 0,87 · MCC 0,55
  condicao: conjunto de teste
stack: Python · CatBoost · LightGBM · XGBoost · SHAP · Pandas · MLflow · Docker
ficha:
  contexto: Estudo individual sobre base pública
  dados: "10 mil clientes de um banco europeu, do Kaggle"
  entrega: Três modelos comparados e leitura de cada risco por SHAP
figuras:
  - forma: tabela
    secao: Resultado
    titulo: Achar mais clientes custa mais alertas falsos
    leitura: >-
      O LightGBM, treinado para dar mais peso a quem sai, encontra mais gente e dá o
      triplo de alertas falsos. CatBoost e XGBoost praticamente empatam.
    condicao: >-
      Medido em 2.000 clientes de teste, dos quais 393 saíram, com alerta a partir de
      50% de probabilidade.
    colunas: [Modelo, ROC AUC, Alertas certos, Alertas falsos]
    linhas:
      - { celulas: [CatBoost, "0,875", "198", "64"] }
      - { celulas: [XGBoost, "0,874", "202", "73"] }
      - { celulas: [LightGBM, "0,861", "270", "199"] }
    fontes:
      - label: Métricas dos três modelos
        url: https://github.com/rvanguita/bank-customer-churn/blob/2940aeccac246fb12ed4a212f0a05fb05a1cb032/results/metrics.json
repos:
  - label: Script que produz a métrica
    url: https://github.com/rvanguita/bank-customer-churn/blob/2940aeccac246fb12ed4a212f0a05fb05a1cb032/scripts/evaluate.py
  - label: Código no GitHub
    url: https://github.com/rvanguita/bank-customer-churn
description: >-
  Estudo de caso: previsão de evasão de clientes de um banco europeu com CatBoost
  (ROC AUC 0,875 em teste), comparado a XGBoost e LightGBM, com engenharia de
  features e interpretabilidade via SHAP.
---

## Problema

O banco precisa de uma lista priorizada de contas em risco para direcionar ações
de retenção, e de uma leitura do _porquê_ de cada risco — não só um rótulo. O
alvo é a probabilidade de evasão por cliente, com os fatores que a explicam.

## Dados

Base pública do Kaggle com cerca de 10 mil clientes e 20,4% de evasão. Uma
decisão deliberada: a coluna de reclamações foi **excluída** do treinamento,
porque praticamente todo cliente que reclamou também saiu do banco — mantê-la
tornaria a previsão artificialmente trivial, escondida atrás de uma variável de
vazamento em vez de um padrão de comportamento real.

## Método

A engenharia de features agrupou **idade** em faixas e **saldo** em categorias, e
cruzou as duas variáveis via features polinomiais (idade², saldo², idade×saldo) —
combinação que a análise exploratória já apontava como relevante.

Três modelos de gradient boosting — **CatBoost**, **LightGBM** e **XGBoost** —
foram comparados por validação cruzada de cinco dobras, só com as 8.000 linhas de
treino. O CatBoost foi escolhido, mas por pouco: ROC AUC médio de 0,868 contra
0,865 do XGBoost, diferença menor que a variação entre as dobras. Ele demora mais
para treinar (2,8 s contra 0,4 s) e prevê praticamente na mesma velocidade, cerca
de 30 ms para 2.000 clientes. As 2.000 linhas de teste só entraram depois da
escolha.

## Resultado

No conjunto de teste, o CatBoost atinge **ROC AUC de 0,875**, acurácia de 0,87 e
Coeficiente de Matthews de 0,55. Dos 393 clientes que saíram, ele encontra
**198**, e três em cada quatro alertas estão certos. Na análise **SHAP**, os
fatores de maior peso são ter exatamente dois produtos e ser cliente ativo, que
reduzem o risco, e a idade, que o aumenta.

Vale a ressalva: os hiperparâmetros vieram de uma busca anterior que usou as 10
mil linhas, então a validação e o teste ainda podem ser um pouco otimistas. Uma
versão antiga media o modelo nas linhas em que ele treinou e chegava a 0,929; a
avaliação foi refeita com dados que ele não viu.
