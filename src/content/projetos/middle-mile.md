---
title: Malha de Transporte de Produtos Pesados
order: 65
category: Pesquisa Operacional · Logística
periodo: "2026"
atualizadoEm: "2026-12-23"
kind: full
metricKind: arquitetura
summary: >-
  Decide num modelo só de onde sai cada produto, por quais hubs ele passa, em que
  veículo, em que rota e em quantos dias da semana. Operação hipotética, sobre
  distâncias e piso de frete públicos.
leadHtml: >-
  Decide <strong>num modelo só</strong> de onde sai cada produto, por quais hubs ele
  passa, em que veículo, em que rota e em quantos dias da semana, e testa a resposta
  numa simulação do dia a dia. A <strong>operação é hipotética</strong>, sobre
  distâncias, piso de frete e limites de peso públicos.
metric:
  label: escopo
  value: otimização e simulação
  sub: operação hipotética
stack: Python · Pyomo · HiGHS · PyVRP · SimPy · DuckDB · SQL · Pandas · NumPy · Streamlit · Plotly · Matplotlib · Docker · pytest · uv · ruff · GitHub Actions
ficha:
  contexto: Projeto individual de pesquisa operacional
  dados: "Operação hipotética: 60 lojas, quatro CDs e 14 hubs possíveis, em cidades reais"
  entrega: Nove etapas num comando Docker, painel, estudo dos resultados e testes a cada PR
figuras:
  - forma: tabela
    secao: Método
    titulo: Cada método acerta o que já tem resposta
    leitura: >-
      Antes de decidir a malha, cada método resolve casos de resposta conhecida, e
      acerta todos.
    condicao: >-
      Limpeza: erros inseridos de propósito. Transporte: exemplo de Hillier e
      Lieberman. Hubs e rotas: ótimos publicados na OR-Library.
    colunas: [Método, Casos, Acertos]
    linhas:
      - { celulas: [Limpeza dos dados, "2.640", "2.640"] }
      - { celulas: [Problema de transporte, "1", "1"] }
      - { celulas: [Localização de hubs, "37", "37"] }
      - { celulas: [Decomposição de Benders, "37", "37"] }
      - { celulas: [Roteirização, "1", "1"] }
    fontes:
      - label: Limpeza
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/diagnostico.json
      - label: Transporte
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/transporte.json
      - label: Hubs
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/orlib.csv
      - label: Rotas
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/rotas.json
  - forma: barras
    secao: Resultado
    titulo: Juntar lojas na viagem tira a vantagem do hub
    leitura: >-
      Com até três lojas por viagem, abrir hubs quase não economiza. A vantagem volta
      quando a loja não recebe carreta.
    condicao: >-
      Operação hipotética, com hub a R$ 60 mil por semana e a até 700 km da loja. É o
      máximo possível: compara a melhor malha sem hub com o limite inferior das que têm.
    colunas: [Lojas por viagem, Economia máxima com hubs]
    casas: 1
    unidade: "%"
    series:
      - { rotulo: Uma, valor: 15.0 }
      - { rotulo: Até duas, valor: 2.8 }
      - { rotulo: Até três, valor: 0.9, destaque: true }
      - { rotulo: "Até três, sem carreta na loja", valor: 5.7 }
    fontes:
      - label: Lojas por viagem
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/quando_vale_o_hub.csv
      - label: Sem carreta
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/sensibilidade.csv
  - forma: tela
    secao: Resultado
    titulo: De 184 linhas de entrega para 99
    leitura: >-
      Hoje cada linha vai de um CD a uma loja. Na proposta, 60 das 99 passam por duas
      ou três.
    condicao: Operação hipotética, com lojas e CDs em cidades reais. Mapa gerado pelo projeto.
    imagem: ../../assets/middle-mile-mapa.webp
    alt: >-
      Dois mapas do Centro-Sul do Brasil e da Bahia, com quatro CDs e 60 lojas. À
      esquerda, a malha de hoje: 184 linhas saem dos CDs direto para cada loja. À
      direita, a proposta: 99 linhas, muitas delas passando por mais de uma loja.
    fontes:
      - label: Mapa no repositório
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/docs/figuras/mapa.png
      - label: Linhas da proposta
        url: https://github.com/rvanguita/middle-mile-optimization/blob/4d879c9f9c036ed8739033cb97c9785483b9d628/data/resultados/linhas.csv
repos:
  - label: Código no GitHub
    url: https://github.com/rvanguita/middle-mile-optimization
  - label: Estudo completo dos resultados
    url: https://github.com/rvanguita/middle-mile-optimization/blob/main/docs/estudo.md
description: >-
  Malha de transporte de produtos pesados: hubs, rotas, frota e prazo decididos num
  só modelo (MILP em Pyomo e HiGHS), com simulação e painel em Docker.
---

## Problema

Uma rede de material de construção abastece 60 lojas direto de quatro centros de
distribuição (CDs), o trecho que a logística chama de _middle mile_. Os veículos
rodam, em média, com metade da capacidade vazia, e **55% do frete paga esse vazio**.

Há quatro saídas: usar o veículo certo, trocar o CD que atende cada loja, abrir hubs
e juntar lojas na mesma viagem. Cada uma muda o valor das outras, e quase todas
mexem no prazo. O projeto decide as quatro juntas, num plano que não passa do prazo
médio de hoje.

## Dados

**A operação é hipotética**: lojas, demanda, hubs, custos fixos e a malha de hoje
seguem regras declaradas num arquivo de configuração. São públicos as distâncias por
estrada, a população dos municípios, o piso de frete da ANTT e os limites de peso do
CONTRAN.

Um ano de histórico sai de uma simulação com semente fixa: 104.974 remessas, com sete
tipos de erro inseridos de propósito, como peso em quilos no lugar de toneladas e
remessa duplicada. A limpeza, a matriz origem-destino e os indicadores são feitos em
**SQL** no DuckDB.

## Método

O modelo central é de **programação inteira mista**, escrito em Pyomo e resolvido com
**HiGHS**. Ele escolhe os hubs, o CD de cada produto, os veículos, os dias de entrega e
as rotas de até três lojas, com o prazo médio de hoje como limite. São milhões de rotas
possíveis. A **geração de colunas** traz para o modelo só as que podem baixar o custo, e
dá o limite inferior que mede a distância até o ótimo.

Um conferidor separado, que não usa o modelo, refaz custo, prazo e restrições de cada
plano. Depois, uma simulação em **SimPy** põe as malhas à prova: pedidos que variam,
tempo de estrada incerto, veículo que falta e hub parado.

## Resultado

A malha proposta custa R$ 2,36 milhões por semana, contra R$ 4,00 milhões da de hoje, e
está a no máximo 0,9% do ótimo. O prazo médio é quase o mesmo: um pouco menor no plano e
0,11 dia maior na simulação. A redução de 41% depende de uma malha de hoje inventada. O
que o projeto mostra é como uma decisão muda a outra:

- **O hub perde a vez.** Com uma loja por viagem, a melhor malha abre quatro hubs e
  economiza 15%. Quando a viagem pode parar em até três lojas, ela não abre nenhum.
- **A ordem importa.** Decidir tudo junto custa 9% menos do que escolher os hubs
  primeiro.
- **Há uma condição.** A loja precisa receber carreta. Se só entram veículos menores, a
  melhor malha volta a abrir três hubs e economiza 5%.
- **A folga diminui.** Com a demanda 10% acima do plano, 90,6% dos pedidos chegam
  inteiros e no prazo, contra 99,2% na malha de hoje. E metade das lojas passa a esperar
  mais.
