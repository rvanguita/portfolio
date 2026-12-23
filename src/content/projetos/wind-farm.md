---
title: Modelagem da Geração de Energia Eólica
order: 70
category: Regressão · Energia
periodo: "2024–26"
atualizadoEm: "2026-12-22"
kind: full
metricKind: medida
summary: >-
  Estimar a potência de turbinas eólicas pelas condições do vento, com validação
  na ordem do tempo: cada mês é previsto só com os meses anteriores.
leadHtml: >-
  Estimar a potência de turbinas eólicas onshore pelas condições do vento no mesmo
  instante. A curva de potência é <strong>não linear</strong>, o que favorece
  modelos de árvore; e, como as linhas formam uma <strong>série temporal</strong>,
  embaralhá-las torna o teste mais fácil do que a realidade.
metric:
  label: R²
  value: "0,867"
  sub: RMSE 11,6% · MAE 8,3% da potência nominal
  condicao: validação temporal
stack: Python · XGBoost · SHAP · Pandas · Matplotlib
ficha:
  contexto: Estudo individual sobre base pública
  dados: "Duas turbinas onshore, com leituras a cada 10 minutos, do Zenodo"
  entrega: Modelo, esquemas de validação comparados e leitura por SHAP
figuras:
  - forma: barras
    secao: Método
    titulo: Embaralhar as linhas esconde parte do erro
    leitura: >-
      Com as linhas embaralhadas, o modelo treina em instantes vizinhos aos do teste.
      Na ordem do tempo o erro cresce, e cresce mais quando ele só vê um mês.
    condicao: >-
      Erro em % da potência nominal, sempre nas mesmas 82.508 linhas: julho de 2010 a
      abril de 2011.
    colunas: [Treina com, Erro (RMSE)]
    casas: 1
    unidade: "%"
    series:
      - { rotulo: Linhas embaralhadas, valor: 10.8787 }
      - { rotulo: Todos os meses anteriores, valor: 11.6227, destaque: true }
      - { rotulo: Só o mês anterior, valor: 12.0744 }
      - { rotulo: Só o mês retrasado, valor: 12.7909 }
    fontes:
      - label: Métricas de cada esquema
        url: https://github.com/rvanguita/wind-farm/blob/f6b7e9a54dd5a640f528ed579026fb07b6112830/results/metrics.json
repos:
  - label: Script que produz a métrica
    url: https://github.com/rvanguita/wind-farm/blob/f6b7e9a54dd5a640f528ed579026fb07b6112830/scripts/evaluate.py
  - label: Código no GitHub
    url: https://github.com/rvanguita/wind-farm
description: >-
  Estudo de caso: potência de turbinas eólicas onshore com XGBRegressor,
  validação temporal por janela expansível e interpretabilidade via SHAP. Dataset
  público do Zenodo; R² 0,867.
---

## Problema

A geração eólica responde de forma não linear ao vento e varia bastante entre os
meses do ano. O objetivo é um modelo que estime a potência de turbinas onshore
pelas condições do vento, e uma medida honesta do erro em meses que ele nunca viu.

## Dados

Os dados vêm do repositório público do **Zenodo**: séries amostradas a cada 10
minutos de seis turbinas (WT1–WT6) e três mastros meteorológicos. Foram modeladas
as turbinas onshore WT3 e WT4: 104.501 linhas, com seis variáveis — velocidade e
direção do vento, densidade do ar, intensidade de turbulência, cisalhamento
vertical e o mês. A potência acompanha de perto a velocidade do vento (correlação
de 0,87) e pouco o mês do ano (0,21).

Os arquivos não trazem data. Ela, e o mês que sai dela, são reconstruídos pela
ordem das linhas. As duas turbinas dividem o mesmo mastro, e são as leituras em
comum que alinham os relógios delas.

## Método

Como a curva de potência é não linear, um modelo baseado em árvores leva
vantagem: o **XGBRegressor** constrói árvores em sequência, cada uma corrigindo
os resíduos da anterior. Seis esquemas de validação foram comparados: dois
embaralham as linhas e quatro seguem a ordem do tempo. Na **janela expansível**
(expanding window), cada mês de julho de 2010 a abril de 2011 é previsto com todos
os meses anteriores.

## Resultado

Juntando as previsões dos dez meses, a janela expansível chega a **R² de 0,867**,
com RMSE de 11,6 e MAE de 8,3 pontos percentuais da potência nominal. É a melhor
das três janelas, que testam os mesmos meses. Nas mesmas linhas, o teste
embaralhado daria R² de 0,884 e RMSE de 10,9: um número melhor, que não se
sustenta num mês que o modelo nunca viu. Mês a mês, o R² vai de 0,782 em agosto a
0,902 em janeiro, com média de 0,845.

A análise **SHAP** mostra a velocidade do vento como a variável de maior peso. O
modelo ainda não sabe de qual turbina é cada leitura, e as duas produzem potências
diferentes com o mesmo vento: informar a turbina é o próximo passo. Os
hiperparâmetros vieram de uma busca avaliada na divisão aleatória, e as datas são
aproximadas.
