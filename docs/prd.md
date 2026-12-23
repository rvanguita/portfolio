# PRD — Portfólio de Engenharia de Dados

> **Sobre os documentos desta pasta.** Este PRD e o [SDD](./sdd.md) são os
> documentos vigentes e descrevem o produto **como ele é hoje**. Planos de
> rodadas anteriores já atendidos saíram da pasta; o histórico do git os guarda.

## Contexto

Portfólio profissional de Rene Verinaud Anguita Junior, Ph.D. em Engenharia
Elétrica pela UNICAMP, publicado em <https://rvanguita.github.io/portfolio/>.

O produto tem um leitor específico: alguém que recruta para Engenharia de Dados e
decide em segundos se vale abrir conversa. Não é um blog, não é um currículo
narrativo e não tenta ser um site institucional.

A trajetória documentada é acadêmica e de engenharia elétrica — **não há emprego
formal em dados**. A abertura não declara essa ausência em palavras; ela enquadra
o Ph.D. como método aplicado a pipelines e lakehouses e lidera pela evidência dos
projetos públicos, todos com repositório aberto. O posicionamento escolhido
foi assumir a transição de carreira em vez de silenciar sobre ela, e o texto a
sustenta por enquadramento, não por declaração.

## Problema

Um recrutador precisa responder três perguntas nos primeiros dez segundos:

1. qual é a especialidade;
2. o que existe de evidência concreta;
3. como contratar — disponibilidade, modelo, alcance, idiomas.

Um portfólio que exige rolagem e navegação para responder qualquer uma das três
perde o leitor antes de provar competência.

## Objetivo do produto

Apresentar capacidade em Engenharia de Dados de forma verificável: cada
afirmação técnica aponta para um projeto, cada projeto aponta para o código, e
cada resultado declara o que ele é — medido, construído, publicado ou em
andamento.

## Público

- recrutadores e headhunters de dados;
- gestores e líderes técnicos de Engenharia de Dados;
- pares técnicos avaliando o trabalho;
- quem procura exemplos aplicados de pipeline, lakehouse e MLOps.

## Escopo atual

As URLs públicas estão listadas em `tests/rotas.txt`. São estas famílias, mais uma
página de erro:

| Rota                      | Conteúdo                                                                 |
| ------------------------- | ------------------------------------------------------------------------ |
| `/`                       | abertura, projeto em destaque, projetos, competências, formação, contato |
| `/projetos/`              | catálogo em cartões e lista curta, e a legenda dos tipos de resultado    |
| `/projetos/<slug>/`       | uma ficha por projeto                                                    |
| `/projetos/stack/<tech>/` | uma página por tecnologia usada em dois ou mais projetos                 |
| `/trajetoria/`            | formação e experiência, 9 entradas de trajetória                         |
| `/competencias/`          | 4 grupos de capacidade, com os itens ligados a projetos                  |
| `/certificacoes/`         | 24 certificados em 3 grupos, com PDF de cada um                          |
| `/404.html`               | endereço inexistente, com caminho de volta — não entra no sitemap        |

Complementos: currículo em PDF de 3 páginas (`/assets/dossie-rene-anguita.pdf`),
gerado a partir de manifesto versionado; `sitemap-index.xml`; `robots.txt`;
JSON-LD `Person` na abertura.

### Fora do escopo

- backend, CMS, autenticação ou área administrativa;
- versão em outro idioma (rotas `/en/` ou equivalentes);
- blog, comentários ou qualquer conteúdo periódico;
- JavaScript de cliente para o que HTML e CSS resolvem;
- framework de UI, roteamento no cliente ou integração externa nova;
- alteração das URLs públicas existentes.

## Requisitos funcionais

1. A abertura exibe nome, cargo, credencial, localização, os três filtros mais
   duros (idioma, modelo de contratação e trabalho remoto ou híbrido) e três ações:
   ver projetos, contato e currículo em PDF.
2. A abertura destaca um projeto com resumo, diagrama de arquitetura, tipo de
   resultado e links para ficha e código.
3. A página inicial mostra dois projetos de apoio, as quatro capacidades e um
   bloco de formação com acesso às certificações. O destaque e os dois de apoio são
   escolhidos à parte, sem depender da ordem do catálogo.
4. O bloco de contato publica a **ficha de triagem** — cargos-alvo, modelo de
   contratação, alcance geográfico e idiomas — além do e-mail e do LinkedIn.
5. O catálogo mostra os seis primeiros projetos em cartões, com categoria, período,
   resumo, resultado tipado, até cinco tecnologias e links para ficha e repositório.
   Quando o resultado é medido, um dos links aponta para o arquivo que produz a
   métrica. Do sétimo em diante, cada projeto ocupa uma linha: nome, categoria,
   período e resultado. A linha mantém a ressalva: a condição da medida, o status do
   artigo ou "em desenvolvimento".
6. Cada ficha de projeto abre com o resultado, junto do título. Depois vêm a ficha
   técnica — contexto, dados, entrega e a stack completa — e o estudo de caso:
   problema, dados, método e resultado.
7. A seção do estudo de caso que tem número ou tela para mostrar ganha uma figura ao
   lado: gráfico de barras, tabela ou captura. Ela diz em uma ou duas frases o que se lê, em
   que condição foi medido e onde está a fonte. Projeto sem resultado válido, ou cujos
   valores são pessoais, fica sem figura.
8. Projetos que têm arquitetura em camadas real exibem um diagrama fiel ao
   próprio estudo de caso. Os que não têm, não exibem diagrama nenhum.
9. Cada grupo de competência tem um resumo, os itens e link para os projetos que
   o comprovam. Referência inválida quebra o build.
10. O catálogo publica a legenda dos quatro tipos de resultado, para o leitor
    entender o código visual em vez de adivinhá-lo.
11. O padrão do site é o modo claro, independentemente da preferência do sistema.
    Um controle no cabeçalho liga o escuro, sem JavaScript de cliente.
12. Páginas a mais de um nível da abertura — fichas e páginas de tecnologia —
    publicam trilha de navegação, com a página atual marcada e sem ser elo. O
    dado estruturado correspondente espelha a trilha visível, item a item.
13. Toda tecnologia usada por dois projetos ou mais tem página própria, listando
    esses projetos. Com um só, não tem: a página repetiria a ficha. A etiqueta de
    tecnologia vira elo onde a página existe, e o item de competência aponta para
    ela em vez de para um único projeto.

## Requisitos não funcionais

- geração estática com Astro, sem renderização em servidor;
- nenhum JavaScript de cliente: **todo** `<script>` do HTML de produção é JSON-LD
  estático — um na abertura e um em cada ficha de projeto;
- responsividade sem overflow horizontal em 360, 768 e 1440 px;
- texto a 4,5:1 e bordas de controle a 3:1, nos dois temas;
- foco de teclado visível, navegação por atalho de conteúdo, alvos de 44 px;
- cor nunca é o único portador de significado;
- movimento restrito a transições de borda e sombra (0,16 s) em links, botão de
  tema e cartões, declaradas dentro de `prefers-reduced-motion: no-preference` —
  quem pede menos movimento não as recebe;
- fontes auto-hospedadas, sem requisição a terceiros;
- estilos de impressão com fundo branco;
- todas as rotas sob o prefixo `/portfolio/`.

## Regras de conteúdo e honestidade

Esta seção é a mais importante de preservar. Ela é o diferencial do produto, e
já orientou decisões concretas de implementação.

**Aferição tipada.** Toda afirmação declara o que ela é, através de quatro tipos:
`medida` (métrica calculada em dados fora do treino), `arquitetura` (componentes e
fluxo construídos, com código disponível), `publicacao` (artigo e referência de
pesquisa) e `desenvolvimento` (entregas ainda incompletas). **Só resultado
medido recebe numeral grande**, e a etiqueta dele diz a condição: conjunto de
teste, validação cruzada ou validação temporal. A legenda publica o código ao final
do catálogo.

**Nada de invenção.** O produto não afirma escala de produção, senioridade,
impacto de negócio ou vínculo empregatício que não existam. "Engenheiro de Dados
pleno" aparece apenas como **cargo procurado** ("Busco posições de…"), nunca como
cargo exercido ou tempo de casa.

**Ressalvas preservadas literalmente.** O modelo do FastF1 segue `experimental` e
sem métrica de referência publicada; o artigo da INDUSCON 2025 está `submetido`,
nunca aceito ou revisado por pares; o fraud-detection e o Lake Research Map estão
`em desenvolvimento`, e o benchmark de recuperação do segundo não tem números
aprovados; a ficha do bank-churn mantém a ressalva de que a busca de
hiperparâmetros usou também as linhas de teste, que podem dar um resultado um pouco
otimista; a malha de transporte é de uma operação hipotética, e o que ela conclui sobre
hubs só vale se a loja recebe carreta. Nenhuma ficha afirma produção, nem quando o README do próprio projeto se descreve como
"production-grade".

**Idioma.** Toda a interface é em português. Nomes oficiais de tecnologia,
projeto e certificado ficam como são, e o mesmo vale para os empréstimos já
correntes no português técnico — machine learning, pipeline, lakehouse, dataset,
dashboard —, que permanecem como são porque traduzi-los soaria pior e afastaria o
termo que o leitor procura. O que a regra proíbe é outra coisa: escrever a
interface em inglês, ou plantar na copy visível termo de busca que só existe para
ser indexado. Esses ficam nos metadados — `title`, `description` e JSON-LD.

**Evidência é elo, não requisito de existência.** Cada item de competência aponta para
o projeto que o demonstra, quando existe um. Os que não têm projeto público atrás ficam
sem elo — e continuam na lista. Saber uma ferramenta sem ter publicado projeto com ela
não é invenção; a regra deste produto é não inflar escala, senioridade ou impacto. O que
o site não faz é simular evidência: o elo só aparece onde há projeto que o sustente.

**Fidelidade dos diagramas.** Nenhum diagrama pode mostrar uma camada que o texto
do projeto não descreve.

**Toda figura leva à fonte, num commit fixo.** O elo aponta para o arquivo como ele
estava quando o número foi lido, e não para a `main`, para continuar conferível mesmo
que o repositório mude. A barra parte sempre do zero, e a medida do resultado não pode
sair com dois valores na mesma página.

**O repositório manda.** A ficha descreve o que o código faz hoje, não o que o README
do projeto planeja nem o que já esteve pronto. Etapa comentada no notebook, laço que
ninguém lê e serviço configurado à parte aparecem como são. Dado de outros autores leva
o crédito, e repositório que só tem dados não é chamado de código.

## Critérios de aceitação

Esta lista já se chamou "métricas de sucesso", e o nome estava errado: toda linha dela é
verificável **antes** de publicar. São critérios de aceitação, e a seção seguinte trata do
que eles não alcançam.

- especialidade e evidência identificáveis sem rolagem;
- os três filtros mais duros — idioma, modelo de contratação e trabalho remoto ou
  híbrido — na abertura; cargos-alvo e alcance geográfico na ficha do bloco de
  contato;
- identidade, filtros de contratação, declaração de evidência e as três ações
  da abertura inteiramente visíveis na primeira tela: viewports de 360×800,
  768×800 e 1440×800 px, com texto no tamanho padrão. Com texto ampliado, a
  leitura pode exigir rolagem vertical, preservando acesso e sem overflow
  horizontal;
- `npm run format:check`, `npm run build`, `npm run check` e `npm test` sem erro —
  a suíte de invariantes é o que guarda, no CI, as regras que este documento define;
- nenhuma rota, âncora ou asset público quebrado;
- revisão visual sem overflow em 360, 768 e 1440 px, nos dois temas;
- termos que um headhunter pesquisa presentes nos metadados, em pt e en.

## Como o sucesso é observado

Não é — e isso é decisão, não descuido.

Medir leitura exigiria analítica, e analítica exigiria JavaScript de cliente e requisição
a terceiros. Os dois estão proibidos nos requisitos não funcionais, duas seções acima, e
nenhum ganho de medição paga tirar a proibição: o produto conversa com poucas dezenas de
leitores por mês, faixa em que qualquer número seria ruído, e o custo seria carregar
rastreamento para cada pessoa que abre a página.

O único sinal real é **contato recebido** — e-mail ou LinkedIn. O produto não consegue
atribuí-lo a uma página nem a uma origem, e não vai tentar.

O que fica, então, é a honestidade sobre o que os critérios acima são: proxy de qualidade.
Eles garantem que o site não está quebrado, não mente e não perde o leitor na primeira
tela. Nenhum deles prova que alguém foi contratado.

## Critério de entrada de projeto

O catálogo tem os projetos que passaram na barra abaixo, não uma quantidade escolhida.
O passo a passo para publicar está em [novo-projeto.md](./novo-projeto.md).

Um projeto entra quando:

1. **o repositório é público e acessível** — a promessa central é que cada projeto aponta
   para o código, e um link morto a desmente sozinho;
2. **existe estudo de caso com os quatro beats** — problema, dados, método, resultado — ou,
   se ainda não existe, o projeto entra como `light` com a `spec` estruturada preenchida;
3. **`metricKind` é declarado à mão.** Não há valor padrão, de propósito: um padrão
   silencioso faria escopo e arquitetura passarem por resultado medido;
4. **`periodo` e `atualizadoEm` vêm da data real do repositório**, pela API do GitHub e
   nunca de estimativa. Projeto com vários repositórios usa o intervalo que cobre todos;
5. **`architecture` só é declarada se o texto descrever camadas.** Diagrama genérico
   inventaria um pipeline que o estudo de caso não tem;
6. **as ressalvas do próprio projeto vêm junto** — experimental, submetido, em
   desenvolvimento, viés de dataset —, literais e não suavizadas na passagem.

O que **não** é critério: ter dado grande, ter métrica boa ou ter terminado. Poucos projetos
têm métrica aferida, e há os que estão em desenvolvimento. O tipo de resultado existe
justamente para que esses entrem sem precisar fingir o que não são.

Acrescentar um projeto não obriga a mexer nestes documentos: eles não dizem quantos são.

## Estado atual

Entregue e publicado: as rotas de `tests/rotas.txt` e a página de erro, os projetos
(todos com estudo de caso em Markdown), as competências, 24 certificados, os diagramas
de arquitetura e as figuras dos estudos de caso, a ficha de triagem, o dossiê em PDF e o
deploy automático em cada push para `main`.

Cada projeto publica o período em que foi trabalhado e, quando o resultado é
medido, o link para o arquivo que produz a métrica. Cada ficha injeta o próprio
dado estruturado, e o sitemap leva `lastmod` por ficha. Uma suíte de invariantes
guarda no CI as regras que este documento define — contagens, ressalvas literais,
schema com lastro e ausência de JavaScript de cliente.

Nenhuma verificação roda agendada. A que confere os links dos repositórios vigia
quebra que não vem de commit, e roda à mão.

A evidência também é percorrível nos dois sentidos: as páginas de tecnologia reúnem os
projetos que usam cada ferramenta, as etiquetas e os itens de competência apontam para
elas, e a trilha de navegação diz ao leitor que caiu de busca numa ficha que existe um
catálogo atrás dela. O rodapé aponta para o repositório deste site — a prática de
engenharia que ele mostra é verificável, e o elo é o que a sustenta.

## Melhorias propostas

**Nada pendente aqui.** As três que esta seção guardava — página de tecnologia, trilha de
navegação e o repositório como evidência — estão implementadas e descritas em "Escopo
atual" e "Estado atual".

A seção fica de pé, vazia, porque é onde a próxima entra. O critério que ela cobra de cada
proposta continua valendo: problema observado, custo honesto e a frase que diz quando está
pronta.

## Decisões fechadas

O que foi avaliado e recusado, com o motivo ao lado. Fica registrado porque "não fizemos"
sem a razão convida a refazer a discussão daqui a seis meses — e porque as três abaixo
parecem, de fora, esquecimento.

### Cartão social por ficha

Todas as fichas de projeto declaram o mesmo `og:image`. Mas a medição desfez metade do
problema: `og:title` e `og:description` **já são distintos nas dez** e descrevem o caso
— a prévia de um link de projeto identifica o projeto pelo texto, que é o que mais pesa
na leitura de quem recebe.

Gerar imagem por projeto no build não é opção barata: o site usa
`passthroughImageService()` e não tem `sharp`. Dez peças versionadas seriam trabalho de
design, não de código.

**Decisão: aceitar o texto.** O critério anterior pedia mais do que o problema exige. Se
um dia houver direção de design para cartões por projeto, o caminho é `public/` mais uma
prop de imagem no `BaseHead`.

### Versão em inglês

O leitor estrangeiro já é alcançado: `title`, `description` e o `knowsAbout` do JSON-LD
levam os termos em inglês, e é assim que a busca chega ao site. Uma árvore `/en/`
duplicaria toda a copy — cada estudo de caso, cada competência, as ressalvas de
honestidade literais — e cada correção passaria a ter dois lugares para envelhecer.

**Decisão: manter a interface só em português.** O alcance que a tradução traria já vem
pelos metadados; o custo dela é permanente.

### Preload da fonte crítica

Medido e descartado, com os números no [SDD](./sdd.md#preload-da-fonte-crítica--medido-e-descartado).

## Onde este documento envelhece

Quantos projetos, rotas, diagramas e competências existem não se escreve aqui, nem no
[SDD](./sdd.md), no README e no CLAUDE.md: muda a cada projeto novo, e o site já mostra.
As contagens que quase não mudam — certificados, cores, grupos de capacidade e entradas de
trajetória — continuam no texto, e a suíte reprova a PR quando uma fica para trás, mesmo
escrita por extenso.

O que continua sendo disciplina são as regras. O código é a fonte da verdade sobre o que
o site tem; este PRD registra a intenção e o critério de honestidade — e nenhum teste
percebe quando a intenção muda e o texto não acompanha.
