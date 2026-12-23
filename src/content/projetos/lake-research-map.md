---
title: Lake Research Map
order: 60
category: Engenharia de Dados · RAG
periodo: "2026"
atualizadoEm: "2026-12-15"
kind: full
metricKind: arquitetura
summary: >-
  Pipeline medalhão em MySQL que leva exports da IEEE Xplore e da Elsevier a um
  corpus versionado para revisão sistemática, com Airflow, busca híbrida e
  painel Streamlit.
leadHtml: >-
  Transformar exports de duas bases de publicadores num corpus confiável para
  uma revisão sistemática. Uma esteira <strong>raw → bronze → silver → gold →
  embed → semantic</strong> em MySQL publica cada versão do corpus só depois de
  passar pelas próprias checagens — e cada número do painel diz de qual
  <strong>versão</strong> saiu.
metric:
  label: escopo
  value: medalhão versionado
  sub: Raw · Bronze · Silver · Gold · Embed · Semantic
architecture:
  caption: Dos exports da IEEE Xplore e Elsevier/ScienceDirect ao corpus versionado — medalhão em quatro bancos MySQL.
  orchestrator: Apache Airflow · 7 DAGs
  stages:
    - layer: source
      name: Ingestão
      detail: Exports IEEE Xplore e ScienceDirect, enriquecidos pela OpenAlex
      tech: CSV · BibTeX · REST
    - layer: raw
      name: Raw
      detail: Arquivos retidos pelo hash do conteúdo, sem duplicar carga
      tech: MySQL
    - layer: bronze
      name: Bronze
      detail: Schema comum entre publicadores e observações de citação
      tech: SQLAlchemy
    - layer: silver
      name: Silver
      detail: Deduplicado por DOI, PDFs ligados por fuzzy match, rejeitos auditados
      tech: rapidfuzz
    - layer: gold
      name: Gold
      detail: Versão imutável com chunks, embeddings e triagem semântica
      tech: fastembed
  outputs:
    - role: Painel
      tech: Streamlit
stack: Python · Apache Airflow · MySQL · SQLAlchemy · Streamlit · fastembed · Docker · Scikit-Learn · NumPy · Statsmodels · pytest · uv
ficha:
  contexto: Revisão sistemática na área da minha pesquisa de doutorado
  dados: "Exports da IEEE Xplore e da ScienceDirect, com citações da OpenAlex"
  entrega: Corpus versionado, 7 DAGs e painel de 10 páginas
figuras:
  - forma: barras
    secao: Dados
    titulo: A Silver fica com um registro por DOI
    leitura: >-
      Metade das linhas da Elsevier vinha de buscas que se sobrepõem. A queda mede essa
      repetição, não artigo descartado: só 48 linhas saíram por falta de DOI.
    condicao: Contagem da versão ativa do corpus, conferida em 22/09/2026.
    colunas: [Camada, Registros]
    series:
      - { grupo: Elsevier, rotulo: Bronze, valor: 3289, camada: bronze }
      - { grupo: Elsevier, rotulo: Silver, valor: 1647, camada: silver }
      - { grupo: IEEE, rotulo: Bronze, valor: 1588, camada: bronze }
      - { grupo: IEEE, rotulo: Silver, valor: 1468, camada: silver }
    fontes:
      - label: Reconciliação do corpus
        url: https://github.com/rvanguita/lake-research-map/blob/5b1ba4b1f15d572d3475208a1def72426500a9ea/docs/evidence/2026-09-22-spec-reconciliation.md
repos:
  - label: Código no GitHub
    url: https://github.com/rvanguita/lake-research-map
description: >-
  Estudo de caso do Lake Research Map: pipeline medalhão em MySQL que leva
  exports da IEEE Xplore e da Elsevier, enriquecidos pela OpenAlex, a um corpus
  versionado para revisão sistemática — com Airflow, embeddings locais e painel
  Streamlit.
---

## Problema

Uma revisão sistemática sobre planejamento de sistemas de distribuição elétrica —
a área da minha pesquisa de doutorado — começa com exports de publicadores que
não conversam entre si. A IEEE Xplore entrega CSV de metadados, BibTeX paginado e PDFs; a
ScienceDirect, só BibTeX. O DOI vem com prefixo de URL de um lado e cru do outro,
e o BibTeX da IEEE cola uma entrada na seguinte sem separador, o que quebra os
parsers comuns.

O termo de busca também é ambíguo: "distribution system planning" traz junto
literatura de logística e cadeia de suprimentos, cerca de 9% dos resultados
brutos. O que eu precisava não era só um corpus limpo, e sim decisões
defensáveis: quais registros são o mesmo trabalho, quais entram na revisão e
quais pedem triagem manual, e se cada número pode ser reproduzido a partir de uma
versão conhecida das fontes e das decisões humanas.

## Dados

O universo é a união dos exports feitos à mão — não um censo da área —, e o
projeto guarda a procedência de cada busca para deixar isso explícito. A versão
ativa do corpus, publicada em 21/09/2026, tem **3.115 artigos** na camada Gold e
7.552 chunks de texto; os números pertencem a essa versão, não à arquitetura.

Os dados de citação vêm da **OpenAlex**, que respondeu por 3.099 dos 3.115 DOIs
(99,5%), e o ano das referências citadas, dos depósitos da **Crossref**. Como a
OpenAlex é consultada sob cota, a coleta segue ordem proporcional por publicador
— senão uma coleta parcial vira amostra enviesada — e a cobertura é reportada
por fonte, nunca só no agregado.

Duas lacunas ficam declaradas em vez de escondidas. Registro sem DOI sai da
Silver e fica auditável numa tabela de rejeitados, um viés de seleção possível.
E os PDFs cobrem um subconjunto pequeno e não aleatório, então a análise de texto
completo é comparada com a dos artigos que só têm resumo.

## Método

Seis etapas sobre quatro bancos MySQL — `raw`, `bronze`, `silver` e `gold` —,
modelados em SQLAlchemy 2.0. **Raw** retém cada arquivo pelo hash do conteúdo,
então reprocessar não duplica carga. **Bronze** harmoniza o schema dos dois
publicadores e guarda as observações de citação com a data em que foram lidas,
sem sobrescrever. **Silver** deduplica pelo DOI normalizado (sem prefixo, sem
espaços, em minúsculas), marca o que não é artigo em vez de apagar e liga os PDFs
por fuzzy match. **Gold** monta uma versão candidata imutável, com as decisões
humanas de mesclagem já aplicadas.

A etapa **embed** vetoriza os chunks localmente com fastembed (ONNX,
BAAI/bge-small-en-v1.5, 384 dimensões), sem chave de API nem GPU, e grava cada
vetor como float32 binário: 1.536 bytes, contra cerca de 8,5 KB em JSON. A etapa
**semantic** faz a triagem contrastiva — a margem entre uma âncora de energia
elétrica e outra de logística —, além de temas, projeções e candidatos a
duplicata. O modelo prioriza e o revisor decide: nenhuma exclusão é automática.

A versão nova só substitui a ativa depois de passar pelas checagens de schema,
unicidade, integridade referencial e cobertura; se alguma falha, a anterior
continua valendo. O **Apache Airflow** orquestra com 7 DAGs — uma por etapa e uma
de ponta a ponta — que chamam a mesma linha de comando usada à mão.

Spark e banco vetorial ficaram de fora por decisão medida. Com pandas, NumPy e
scikit-learn, a matriz de vetores ocupa 11 MiB e a busca aquecida tem P95 de
92,7 ms; o próprio projeto registra os limites que reabririam a questão — 512 MiB,
250 ms ou concorrência comprovada.

## Resultado

O pipeline roda de ponta a ponta pela linha de comando ou pelo Airflow, e um
painel **Streamlit** de 10 páginas, só de leitura, cobre produção científica,
citações, colaboração, tendências, triagem e a procedência de cada etapa. Toda
página diz de qual versão do corpus e de que população sai o número que mostra.
Por trás dele estão a busca híbrida (BM25, vetores densos e RRF), modelos de
contagem de citações em Statsmodels e previsões de volume anual sempre
comparadas com a persistência, com validação móvel e bandas conformais. A suíte
tem mais de 400 testes automatizados, contra SQLite em memória.

O projeto está **em desenvolvimento**, e o que falta é evidência humana, não
código. O benchmark de recuperação — Recall@k, MRR, nDCG e latência para os modos
denso, BM25 e RRF — está implementado, mas os números **não estão aprovados**: só
existe uma rotulação de rascunho assistida por IA, à espera de duas revisões
humanas independentes, e nenhum modo é declarado vencedor. O limiar da triagem e a
precisão das taxonomias de engenharia também dependem de rótulos humanos que
ainda não existem; até lá, a triagem não exclui nada sozinha e as taxonomias
aparecem como exploratórias.
