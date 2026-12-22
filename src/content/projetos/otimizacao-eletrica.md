---
title: Otimização de Sistemas de Distribuição Elétrica
order: 80
category: Pesquisa Operacional
periodo: "2025–26"
atualizadoEm: "2026-12-15"
kind: full
metricKind: publicacao
summary: >-
  Planejar investimento e expansão de redes de distribuição de energia —
  alimentadores, condutores e subestações — sob múltiplos critérios de decisão.
metric:
  label: publicação
  value: INDUSCON
  sub: submetido · 2025 · Anguita Jr., Castro, Lavorato
stack: AMPL · CPLEX · Python · Busca Tabu · Metaheurísticas
ficha:
  contexto: Pesquisa do mestrado (PUC-Campinas) e do doutorado (UNICAMP)
  dados: "Sete sistemas-teste abertos, de 24 a 138 nós"
  entrega: Planilhas publicadas em três repositórios e artigo submetido
figuras:
  - forma: tabela
    secao: Dados
    titulo: Os sete sistemas-teste
    leitura: >-
      O de 27 nós é o do artigo. Os outros já foram usados por outros grupos, o que
      permite comparar resultados.
    condicao: Contagem feita nas planilhas publicadas; os nós incluem as subestações.
    colunas: [Sistema, Trechos, Subestações]
    linhas:
      - { grupo: Do artigo submetido, celulas: [27 nós, "39", "3"] }
      - { grupo: De Tabares et al. (2019), celulas: [37 nós, "36", "1"] }
      - { grupo: De Tabares et al. (2019), celulas: [85 nós, "83", "2"] }
      - { grupo: De Tabares et al. (2019), celulas: [137 nós, "135", "2"] }
      - { grupo: De Jooshaki et al., celulas: [24 nós, "33", "4"] }
      - { grupo: De Jooshaki et al., celulas: [54 nós, "63", "4"] }
      - { grupo: De Jooshaki et al., celulas: [138 nós, "151", "3"] }
    fontes:
      - label: 27 nós
        url: https://github.com/rvanguita/induscon_2025/tree/71ccce9fc9c801f94149b57b4f382f1fa3eb5526
      - label: 37, 85 e 137 nós
        url: https://github.com/rvanguita/reliability-systems/tree/becde7f2b6671b81da7cffff86792878bb0b7626
      - label: 24, 54 e 138 nós
        url: https://github.com/rvanguita/DEP-TS-MDM/tree/d3c780570c0d6a79932674b15f79f3b62cecac13
repos:
  - label: Dados do artigo submetido (27 nós)
    url: https://github.com/rvanguita/induscon_2025
  - label: Dados de 37, 85 e 137 nós
    url: https://github.com/rvanguita/reliability-systems
  - label: Dados de 24, 54 e 138 nós
    url: https://github.com/rvanguita/DEP-TS-MDM
description: >-
  Pesquisa operacional do mestrado e do doutorado: planejamento multicritério da
  expansão de sistemas de distribuição de energia com metaheurística de Busca
  Tabu, apoio à decisão e modelagem em AMPL/CPLEX. Artigo submetido à INDUSCON 2025.
---

## Problema

Expandir uma rede de distribuição de energia é decidir onde construir alimentador, qual
bitola de condutor usar em cada trecho e quais subestações construir ou repotenciar — com
o custo de cada escolha amarrado às demais e restrições elétricas a respeitar.

O que torna o problema interessante não é minimizar custo, é que **não existe um critério
só**. Custo de construção, perdas ao longo da operação e confiabilidade puxam a solução
para lados diferentes, e a resposta útil não é um número: é o conjunto de alternativas e o
que cada uma sacrifica.

## Dados

Sete sistemas-teste, de **24 a 138 nós**, publicados abertamente em três repositórios —
que é o que permite a outro grupo reproduzir ou contestar o resultado. O de 27 nós é o do
artigo. Os outros seis partem de dados publicados por outros grupos: os de 37, 85 e 137
nós vêm de [Tabares et al. (2019)](https://doi.org/10.1109/TPWRS.2019.2892507), e os de
24, 54 e 138 nós, de [Jooshaki et al.](https://doi.org/10.21227/81n1-zp95)

O que cada planilha traz, para o sistema de 27 nós: diagrama unifilar da topologia
inicial, parâmetros gerais, demanda aparente de pico e número de usuários por nó,
comprimento dos trechos a construir, e — o que define o espaço de busca — a tabela de
tipos de condutor com resistência, reatância, corrente máxima e custo de construção de
cada um, mais a potência aparente máxima e o custo de construir ou repotenciar cada
subestação.

## Método

Planejamento multicritério da expansão, com **Busca Tabu** como metaheurística e métodos
de apoio à decisão para ordenar as alternativas. A modelagem matemática é em **AMPL**,
resolvida com **CPLEX**.

A escolha da metaheurística tem motivo: o problema combina variáveis inteiras de decisão
(construir ou não, qual condutor) com o comportamento elétrico da rede, e cresce rápido
demais para enumeração à medida que os nós aumentam — daí a faixa até 138 nós nos casos
maiores.

## Resultado

O artigo **_Multicriteria-Based Expansion Planning in Distribution Systems_** (Anguita
Jr., Castro, Lavorato) foi **submetido** à INDUSCON 2025. Submetido, não aceito: o status
está aqui como está no repositório.

Uma ressalva sobre o que os repositórios publicam. Eles trazem **os dados**, não o código
do solver — a intenção declarada é dar acesso ao conjunto original para que os resultados
possam ser replicados ou estendidos. Reproduzir o trabalho significa remodelar a partir do
artigo, com os dados em mãos, e não rodar um script.
