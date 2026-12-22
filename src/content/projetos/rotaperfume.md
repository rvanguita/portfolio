---
title: Rota do Perfume
order: 30
category: MLOps · Vendas
periodo: "2026"
atualizadoEm: "2026-12-22"
kind: full
metricKind: arquitetura
summary: >-
  Lakehouse DuckDB 100% local com modelo de propensão de compra, fila semanal de
  contatos, previsão de faturamento e registro do retorno das ligações.
leadHtml: >-
  Uma esteira de dados e ML <strong>100% local</strong> para priorizar contatos
  comerciais: dos CSVs de CRM e ERP a um lakehouse DuckDB medalhão, um modelo de
  <strong>propensão de compra</strong> versionado no MLflow, uma fila semanal e
  o registro do desfecho de cada ligação. Nenhum comando toca a nuvem.
metric:
  label: escopo
  value: "lakehouse local"
  sub: propensão · previsão · write-back
architecture:
  caption: Dos CSVs de CRM e ERP ao lakehouse local — bronze, silver e gold em DuckDB.
  orchestrator: rota pipeline · 17 tarefas
  stages:
    - layer: source
      name: Origem
      detail: Fixtures CSV de CRM e ERP
      tech: CSV
    - layer: bronze
      name: Bronze
      detail: Preserva a origem
      tech: DuckDB
    - layer: silver
      name: Silver
      detail: Contratos de dados aplicados
      tech: DuckDB
    - layer: gold
      name: Gold
      detail: Dimensões, fato_vendas e marts
      tech: DuckDB
  outputs:
    - role: Modelo
      tech: MLflow
    - role: Painel
      tech: Streamlit
stack: Python 3.12 · DuckDB · MLflow · Streamlit · uv · ruff · pytest · Docker · Ollama (opcional) · GitHub Actions
ficha:
  contexto: Projeto individual, referência de arquitetura sem nuvem
  dados: "CSVs de demonstração de CRM e ERP: 313.551 linhas e 3.000 clientes"
  entrega: Pipeline de 17 tarefas, fila semanal de 200 contatos, previsão e painel
figuras:
  - forma: barras
    secao: Método
    titulo: O modelo ordena melhor do que as regras simples
    leitura: >-
      O atraso na recompra já é um bom sinal. Ligar primeiro para quem comprou há
      menos tempo é pior do que sortear.
    condicao: >-
      Medido em um quarto dos 2.815 clientes, separado ao acaso e fora do treino.
    colunas: [Critério para ordenar, ROC AUC]
    casas: 3
    maximo: 1
    marca: { valor: 0.5, rotulo: o acaso }
    series:
      - { rotulo: Modelo de propensão, valor: 0.8856, destaque: true }
      - { rotulo: Atraso na recompra, valor: 0.7721 }
      - { rotulo: Valor total comprado, valor: 0.6098 }
      - { rotulo: Compra mais recente, valor: 0.3577 }
    fontes:
      - label: Relatório de execução
        url: https://github.com/rvanguita/rotaperfume/blob/9f6a600f9ae863be36985b2574d9c9b09d40cd16/docs/execution-report.md
  - forma: barras
    secao: Resultado
    titulo: Na previsão de faturamento, a regra simples ficou
    leitura: >-
      O pipeline repete o mesmo mês do ano anterior. O melhor de 13 modelos erra um
      pouco menos, mas a diferença não é significativa (p = 0,81).
    condicao: >-
      33 previsões de um a três meses, sempre com os meses anteriores, em 24 meses de
      histórico. WAPE é a soma dos erros dividida pelo faturamento real.
    colunas: [Modelo, Erro (WAPE)]
    casas: 1
    unidade: "%"
    series:
      - { rotulo: Melhor de 13 modelos, valor: 9.7986 }
      - { rotulo: Mesmo mês do ano anterior, valor: 10.3261, destaque: true }
      - { rotulo: Média de três meses, valor: 37.7920 }
      - { rotulo: Último mês, valor: 39.8477 }
    fontes:
      - label: Relatório da previsão
        url: https://github.com/rvanguita/rotaperfume/blob/9f6a600f9ae863be36985b2574d9c9b09d40cd16/docs/forecast-analysis.md
repos:
  - label: Código no GitHub
    url: https://github.com/rvanguita/rotaperfume
description: >-
  Rota do Perfume: lakehouse DuckDB 100% local com modelo de propensão de compra
  no MLflow, fila semanal, previsão de faturamento e retorno das ligações;
  pipeline de 17 tarefas com make check e CI no GitHub Actions.
---

## Problema

Priorizar a semana de um time comercial: quais clientes ligar primeiro. Além
disso, o projeto é uma **referência de arquitetura** — todo o lakehouse, o
modelo, o dashboard e o registro das ligações rodam localmente, sem Databricks
nem qualquer serviço de nuvem.

## Dados

Fixtures CSV de CRM e ERP (`data/crm/`, `data/erp/`), com anomalias intencionais
preservadas para exercitar os contratos de dados. Os totais de controle são
**313.551 linhas de origem** e **3.000 clientes** após a consolidação. Tudo é
materializado em `var/lakehouse_rotaperfume.duckdb`.

## Método

Arquitetura medalhão **bronze → silver → gold** em DuckDB: o bronze preserva a
origem, o silver aplica os contratos e o gold serve dimensões, `fato_vendas`,
marts e views. Sobre o gold roda um modelo de propensão de compra, registrado no
MLflow como `propensao_compra@prod`, que alimenta a `fila_semanal`; junto vêm uma
previsão de faturamento e um assistente de perguntas curadas (SQL). O
`rota pipeline` encadeia **17 tarefas** e termina numa auditoria de metadados,
que falha se um objeto `gold` ficar sem `COMMENT`, ou uma coluna das 31 tabelas e
views do contrato.

O modelo precisa merecer o lugar das regras simples que um vendedor usaria. Em
clientes fora do treino, ele ordena com **ROC AUC de 0,886**, contra 0,772 da
melhor delas; se a vantagem cair abaixo de 0,05, o próprio treino falha.

## Resultado

A fila da semana tem 200 contatos. Em validação cruzada, **83 dos 200 primeiros**
da lista compraram na semana seguinte, 4,1 vezes a taxa média. Na previsão de
faturamento, o pipeline testa seis regras simples e fica com a de menor erro.

Os dados são de demonstração: esses números mostram que o método funciona, não um
ganho comercial.

O pipeline é reprodutível por `make check` (pipeline → validação → pytest →
ruff), com CI no GitHub Actions a cada PR. O dashboard Streamlit (`:8501`) lê o
gold e a fila; a aba **Acompanhamento** grava o desfecho de cada ligação em
`gold.retorno_ligacao`. Usar esse desfecho no treino ainda não está implementado.
Perguntas livres podem ser respondidas por um LLM local via Ollama (`:11434`,
opcional).
