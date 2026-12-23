---
title: FastF1 Data Platform
order: 10
category: Lakehouse · MLOps
periodo: "2026"
atualizadoEm: "2026-12-22"
kind: full
metricKind: arquitetura
summary: >-
  Lakehouse medalhão em Delta Lake com DAG semanal no Airflow, API FastAPI e
  painel: ingestão, curadoria e serving de dados de Fórmula 1 num fluxo único.
leadHtml: >-
  Transformar dados de corridas de Fórmula 1 numa base confiável para análise e
  previsão. A plataforma combina um <strong>Data Lakehouse</strong>, práticas de
  <strong>MLOps</strong> e interfaces analíticas num fluxo ponta a ponta.
metric:
  label: escopo
  value: ponta a ponta
  sub: modelo preditivo experimental
architecture:
  caption: Dos resultados de corrida ao painel — o fluxo completo do FastF1.
  orchestrator: Orquestração semanal · Apache Airflow
  stages:
    - layer: source
      name: Ingestão
      detail: Resultados de corridas e sprints
      tech: FastF1
    - layer: raw
      name: Raw
      detail: Um arquivo por sessão
      tech: Parquet
    - layer: bronze
      name: Bronze
      detail: Tabelas com versionamento ACID
      tech: Delta Lake
    - layer: silver
      name: Silver
      detail: Dados curados e agregados
      tech: PySpark
  outputs:
    - role: API
      tech: FastAPI
    - role: Painel
      tech: Streamlit
stack: FastF1 · Delta Lake · PySpark · Apache Airflow · Scikit-Learn · MLflow · FastAPI · Streamlit · Docker · AWS S3 (opcional) · Python · SQL · Pandas · pytest · GitHub Actions
ficha:
  contexto: Projeto individual de plataforma de dados
  dados: "Resultados de corridas e sprints da Fórmula 1, pela biblioteca FastF1"
  entrega: DAG semanal, API, painel de seis telas e testes a cada PR
figuras:
  - forma: tela
    secao: Resultado
    titulo: Uma temporada inteira no painel Paddock
    leitura: >-
      Cada linha é um piloto e cada coluna, uma corrida de 2024. O painel lê esse
      mapa direto da camada Silver.
    condicao: Captura da aba Corridas, com dados até 06/12/2026.
    imagem: ../../assets/fastf1-paddock.webp
    alt: >-
      Aba Corridas do painel Paddock, na temporada de 2024: mapa com a posição de
      chegada de 24 pilotos em 24 corridas, colorido por vitória, pódio, zona de
      pontos e abandono.
    fontes:
      - label: Telas do painel no repositório
        url: https://github.com/rvanguita/lake-fastf1/tree/cb615287751ab0f9e7a05e49f795766e75c81dc2/img
repos:
  - label: Código no GitHub
    url: https://github.com/rvanguita/lake-fastf1
description: >-
  Estudo de caso da FastF1 Data Platform: ingestão de dados de Fórmula 1,
  arquitetura Raw/Bronze/Silver com Delta Lake, orquestração no Airflow, MLOps
  com MLflow, API FastAPI e painel Streamlit.
---

## Problema

Resultados de Fórmula 1 estão espalhados por sessões e formatos diferentes. O
objetivo é uma base única, versionada e reproduzível — da ingestão bruta até uma
camada curada — servida por uma API e um painel, não apenas um notebook isolado.

## Dados

A ingestão usa a biblioteca **FastF1** para buscar os resultados de corridas e
sprints, e grava um arquivo Parquet por sessão na camada Raw. Telemetria e tempos
de volta ainda não entram na base.

## Método

Uma DAG semanal do **Apache Airflow** consolida esses arquivos em tabelas **Delta
Lake**: a camada Bronze com versionamento ACID e a camada Silver, escrita em
**SQL** sobre Spark, com estatísticas de pilotos, a classificação de cada
temporada e as features do modelo. No fim, a DAG atualiza um espelho em MySQL. O
envio da Raw ao S3 é manual e opcional.

Sobre a camada Silver, um modelo para predição de campeonatos é treinado com
Scikit-Learn e rastreado no **MLflow**, servido por uma API **FastAPI** e
explorado num painel **Streamlit**. Airflow, API e painel sobem com Docker
Compose; MLflow e MySQL são configurados à parte.

## Resultado

A plataforma funciona de ponta a ponta — pipeline medalhão, API e painel —, e o
GitHub Actions roda os testes das três partes a cada PR.

O modelo de campeonato usa um Random Forest calibrado, com backtest de origem móvel
(cada temporada avaliada só com as anteriores), mas segue **experimental**: o
código só o marca como validado quando ele acerta mais campeões do que uma regra
simples baseada nos pontos recentes. A API serve a última versão registrada em
qualquer caso, com esse status à vista. Até lá, esta página não cita número dele.
