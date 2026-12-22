# SDD — Implementação do portfólio

> **Sobre os documentos desta pasta.** Este SDD e o [PRD](./prd.md) são os
> documentos vigentes e descrevem a implementação **como ela é hoje**. Planos de
> rodadas anteriores já atendidos saíram da pasta; o histórico do git os guarda.

## Decisão técnica

Site estático em Astro, sem framework de UI, sem roteamento no cliente e sem
JavaScript de cliente. O conteúdo vive em arquivos versionados — TypeScript para
dados estruturados, Markdown para os estudos de caso — e a apresentação é HTML
semântico com CSS.

A consequência prática: o build é a única etapa dinâmica. `astro check` e `tsc`
pegam referência quebrada antes do deploy, e uma referência inválida entre
competência e projeto **falha o build** em vez de renderizar vazio.

## Stack e versões

| Item       | Versão / decisão                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Astro      | `^7.5.1`, `compressHTML: true`. `output` não é declarado — estático é o padrão                                                                                                                                                                                                                                                                                                                                                                                 |
| Node       | `24.20.0`, fixado em `mise.toml` e em todo workflow                                                                                                                                                                                                                                                                                                                                                                                                            |
| TypeScript | `astro check` seguido de `tsc --noEmit`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Imagens    | `passthroughImageService()` — arquivos servidos como estão, sem `sharp`                                                                                                                                                                                                                                                                                                                                                                                        |
| Fontes     | Archivo Variable no eixo de **peso** (display), IBM Plex Sans 400/500 (corpo), IBM Plex Mono 400 (tecnologia e metadado), via fontsource                                                                                                                                                                                                                                                                                                                       |
| npm        | No Linux do CI nenhuma dependência roda script de instalação (o `fsevents`, opcional do Vite, só se instala no macOS): o Astro 7.5 deixou de depender do esbuild (o Vite 8 compila com Rolldown e só o aceita como par opcional), e a aprovação `allowScripts` dele saiu junto. Se um pacote novo trouxer script, o `npm ci` avisa; aprove com `npm install-scripts approve <pacote>`, que fixa a versão, e limpe o que sobrar com `npm install-scripts prune` |
| Sitemap    | `@astrojs/sitemap`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Zod        | importado de `astro/zod`, não como dependência própria                                                                                                                                                                                                                                                                                                                                                                                                         |

`compressHTML: true` preserva os espaços entre elementos inline — por isso alguns
arquivos ficam fora do Prettier (ver "Formatação").

### Aliases

`tsconfig.json` define cinco, todos em uso: `@/`, `@components/`, `@data/`,
`@lib/`, `@styles/`. Importação entre diretórios usa alias; dentro da mesma pasta,
caminho relativo.

## Estrutura de diretórios

```
src/
  config.ts              SITE e NAV — fonte única, compartilhada com astro.config.mjs
  content.config.ts      schema Zod da coleção `projetos`
  data/                  profile, home, skills, timeline, certificates
  lib/                   url.ts, metric.ts, projetos.ts, stack.ts, estudo.ts
  assets/                capturas de tela dos projetos, já otimizadas
  content/projetos/      um Markdown por projeto
  components/
    layout/              BaseHead, Layout, ReadoutStrip, ThemeToggle, Trilha, Footer
    panels/              Catalogo, Channels, Readout, MetricLegend, Skills
    viz/                 Pipeline, Figura, Timeline
  pages/                 index, projetos/index, projetos/[slug],
                         projetos/stack/[tech], trajetoria, competencias,
                         certificacoes, 404
  styles/                tokens.css, global.css
tests/                   suíte de invariantes (node:test), lida contra dist/;
                         helpers.mjs guarda a lista canônica de cores e
                         rotas.txt, as URLs públicas
scripts/                 generate_dossier.py, check_dossier.py, check_links.mjs,
                         datas_repo.mjs, dossier-content.json
                         (as dependências vêm de requirements-pdf.txt, na raiz)
public/                  assets, certificates (24 PDFs), icon.svg, icon.png,
                         robots.txt
```

## Referência de arquivos

### `src/config.ts`

`SITE` (`url`, `base`, `title`) é a fonte de `site` e `base` em
`astro.config.mjs` — não duplicar esses valores. `NAV` alimenta a navegação
compartilhada e `NavKey` tipa a página ativa.

### `src/lib/url.ts`

Duas funções, e **toda** rota interna e todo asset em `public/` passam por elas:

- `url(path)` prefixa com o `base` (`/projetos/x/` → `/portfolio/projetos/x/`);
- `absoluteUrl(pathWithBase, site)` monta canonical e `og:image`.

Um `href` interno escrito sem `url()` aponta para fora do `/portfolio/` e
quebra — e **nem `astro check` nem `tsc` pegam isso**, porque é uma string
válida. A rede de segurança é abrir `dist/` servido na base, não o build.

### `src/lib/metric.ts`

O vocabulário da aferição tipada: `MetricKind`, `METRIC_KINDS` (ordem de
leitura), `METRIC_TAG` (o termo no cartão), `METRIC_CONDICOES` (em que dados um
número foi medido), `etiqueta()` (tipo e condição juntos) e `METRIC_GLOSS` (o
contexto na legenda). `Readout` e `MetricLegend` leem daqui, para que cartão e
legenda não possam divergir. `emUmaLinha()` escreve o mesmo resultado para a lista curta
do catálogo, com a ressalva dentro: a condição da medida ou o `STATUS_DE_ARTIGO`.

### `src/lib/projetos.ts` e `src/data/home.ts`

`catalogo()` devolve os projetos na ordem do catálogo e `acha()` busca um pelo slug, ou
falha o build. Toda página que lista projetos usa as duas, para que a ordem não possa
variar entre elas.

`HOME` escolhe o destaque e os dois cartões da página inicial. É separado de `order`
porque responde a outra pergunta: antes, três projetos novos no topo do catálogo tirariam
da home o único diagrama da primeira tela. O build falha se o destaque não declarar
`architecture` ou se um projeto aparecer duas vezes.

### `src/lib/estudo.ts`

O estudo de caso: `SECOES` (as quatro seções que todo projeto tem), `secoesDe()` (corta
o HTML em cada `<h2>`), `porGrupo()` (as linhas de uma figura, por grupo) e `formata()`
(o número com vírgula decimal e ponto de milhar). O schema e a página leem daqui.

### `src/data/`

| Arquivo           | Exporta                     | Contrato                                                                                   |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `profile.ts`      | `profile`                   | identidade, contatos, `screening` (ficha de triagem), `leadHtml`, `description`, `ogImage` |
| `skills.ts`       | `skills: SkillGroup[]`      | `title`, `summary`, `projectIds`, `items: SkillItem[]` — 4 grupos de competência           |
| `timeline.ts`     | `timeline: TimelineEntry[]` | `years`, `from`, `to`, `title`, `org`, `note?` — 9 entradas de trajetória                  |
| `certificates.ts` | `certGroups`, `certTotal`   | 3 grupos, 24 itens; `file` é o caminho sob `public/certificates/`                          |

`SkillGroup.projectIds` e `SkillItem.projectIds` são validados em `Skills.astro`: id
inexistente lança e falha o build. Cada item lista os projetos que o demonstram, em
qualquer ordem: o componente os ordena pelo catálogo, e o elo aponta para o primeiro.
Item com
`projectIds` vazio renderiza sem elo, de propósito: é a diferença entre não ter
evidência publicada e ter evidência forjada.

O elo estende a área de toque na vertical com padding e margem negativa, chegando aos
44 px que a seção de acessibilidade exige sem engordar a etiqueta — a menor delas
ainda recebe `min-width`, senão ficaria em 43 px. `certTotal` é derivado, nunca escrito à mão. `timeline` guarda
`from`/`to` numéricos para a página calcular o intervalo exibido.

### `src/content.config.ts`

Schema Zod da coleção `projetos`. Campos que carregam regra, não só dado:

- `kind`: `full` (corpo Markdown com os quatro beats) ou `light` (objeto `spec`
  com `problema`, `dados`, `metodo`, `resultado`). Os dois formatos seguem suportados — hoje todas as fichas usam `full`, mas o `light`
  continua válido para um projeto novo que ainda não tenha estudo de caso —, e
  um `superRefine` amarra os dois campos: `spec` continua opcional no objeto,
  porque `full` não a usa, mas falta dela num `light` é erro de schema. Sem isso
  um `light` sem ficha publicaria quatro `<dd>` vazios e passaria no build;
- `metricKind`: **obrigatório e sem valor padrão**, de propósito. Poucos projetos
  têm métrica aferida, e um padrão silencioso faria escopo e arquitetura passarem por
  resultado medido. Em `publicacao`, `metric.sub` começa pelo status do artigo
  (`submetido`, `aceito` ou `publicado`): sozinha, a palavra "Publicação" deixaria um
  artigo submetido parecer publicado;
- `architecture`: opcional. Só os projetos com fluxo em camadas real o declaram;
- `ficha`: `contexto`, `dados` e `entrega`, uma linha cada. É o que alguém com trinta
  segundos quer saber antes do texto;
- `figuras`: até três por projeto, cada uma presa a uma seção. Ver "Figuras do estudo
  de caso";
- `order`: a ordem do catálogo, de dez em dez, para inserir um projeto sem renumerar os
  outros. Um teste recusa empate. Os seis primeiros são cartões; os demais, linhas;
- `periodo` e `atualizadoEm`: o intervalo de trabalho para exibição e a data em ISO
  para máquina. São dois campos porque servem a coisas diferentes — `periodo` é um
  intervalo ("2024–25") e o `lastmod` do sitemap precisa de timestamp. Ambos vêm da
  data real dos repositórios do projeto, pela API do GitHub, e nunca de estimativa;
  projetos com mais de um repositório usam o intervalo que cobre todos.
  `atualizadoEm` é a data do último commit na `main`, qualquer que seja; `periodo` é o tempo
  de trabalho no projeto, e um commit só de licença ou de README não o estende.

### Componentes e contratos de props

| Componente     | Props                                                   | Papel                                               |
| -------------- | ------------------------------------------------------- | --------------------------------------------------- |
| `Layout`       | `title`, `description?`, `ogType?`, `current?`          | casca das páginas, `slot="head"` para JSON-LD       |
| `BaseHead`     | `title`, `description?`, `ogType?`                      | metadados, canonical, Open Graph, theme-color       |
| `ReadoutStrip` | `current?`                                              | cabeçalho e navegação, marca a página ativa         |
| `ThemeToggle`  | —                                                       | checkbox que ativa o modo escuro                    |
| `Footer`       | —                                                       | identidade, contatos, dossiê e o elo do repositório |
| `Trilha`       | `itens`                                                 | trilha de navegação; o último item não é elo        |
| `Catalogo`     | `projects`                                              | seis cartões e uma linha para cada um dos demais    |
| `Channels`     | `projects`, `level?`, `columns?`                        | cartões de projeto; `level` controla o heading      |
| `Readout`      | `kind`, `label`, `value`, `sub?`, `condicao?`, `class?` | resultado tipado; decide cadeia vs. linha           |
| `MetricLegend` | —                                                       | publica os quatro tipos ao fim do catálogo          |
| `Skills`       | `compact?`                                              | capacidades; `compact` esconde os itens na home     |
| `Pipeline`     | `architecture`, `variant?`, `headingId?`, `class?`      | diagrama de camadas                                 |
| `Figura`       | `figura`, `class?`                                      | barras, tabela ou captura, com condição e fonte     |
| `Timeline`     | —                                                       | lista vertical da trajetória, `<h2>` por entrada    |

`level` em `Channels` existe porque a home já gastou o `h2` no título da seção e
precisa de `h3`; o catálogo usa `h2`. É hierarquia de heading, não tamanho.

## Rotas e geração

`trailingSlash: "always"` e `build.format: "directory"` — cada rota é um
`index.html` em seu diretório. `projetos/[slug].astro` gera as fichas por
`getStaticPaths`, ordenando por `order` e passando `prev`/`next` para a navegação
entre projetos. `projetos/stack/[tech].astro` gera as páginas de tecnologia pela
mesma via, a partir de `paginasDeTecnologia()`.

Não há índice em `/projetos/stack/`, e isso é escolha: as páginas de tecnologia são
alcançadas pelas etiquetas das fichas e pelos itens de competência, que é de onde o leitor
realmente parte. Um índice de tecnologias seria uma terceira lista do mesmo catálogo.

**O 404 é a exceção, e de propósito.** Astro trata `/404` como página de código de
status (`STATUS_CODE_PAGES`, em `core/build/common.js`) e emite `dist/404.html` na
raiz, **não** `dist/404/index.html` — que é exatamente o arquivo que o GitHub Pages
serve para endereço inexistente. Por isso o build informa uma página a mais do que as
rotas de `tests/rotas.txt`: o 404 não é rota e não entra no sitemap.

**`tests/rotas.txt` é a lista das URLs públicas**, e um teste a compara com `dist/`. URL que
some quebra o link de quem já a recebeu; URL que aparece sem querer entra no sitemap. Nos
dois casos a lista muda de propósito, na mesma PR.

## Aferição tipada

O mecanismo que o PRD descreve como regra de produto tem quatro partes que precisam
concordar:

1. `metricKind` no frontmatter do projeto;
2. `metric.condicao`, obrigatória quando o tipo é `medida` e recusada nos outros três.
   Quem confere é o schema, e o descuido falha o build;
3. `METRIC_TAG` / `METRIC_CONDICOES` / `METRIC_GLOSS` em `src/lib/metric.ts`;
4. as regras `.metric--<kind>` em `global.css`.

A condição entrou porque a etiqueta única, "Resultado em teste", era falsa para parte
dos números: o F1 do projeto de sentimento sempre foi de validação cruzada.

`Readout` também suprime repetição na apresentação: quando o `label` ou um trecho
do `sub` repete a palavra que a etiqueta já diz, o componente esconde — sem
editar o arquivo de conteúdo.

### A rampa medalhão

Quando o `sub` de um resultado de arquitetura tem dois ou mais elos, `Readout`
renderiza uma cadeia e colore **apenas os elos que são camadas de armazenamento**,
casando o termo e nunca a posição. Duas invariantes, ambas já quebradas uma vez:

- `LAYERS` em `Readout.astro` e as regras `.chain--*` em `global.css` têm de
  cobrir os mesmos termos. Um termo em `LAYERS` sem regra correspondente sai
  classificado e sem estilo. Hoje ambos são `raw`, `bronze`, `silver` e `gold`;
- a cor **reforça** um nome que o elo escreve por extenso — nunca é o único
  portador de significado. Um elo que não é camada (`propensão`, `write-back`, ou
  `Embed`, que grava na gold sem ser camada) fica deliberadamente sem régua.

## Diagrama de arquitetura orientado a dados

`Pipeline.astro` não tem constante de conteúdo **por projeto**. Ele lê o objeto
`architecture` do frontmatter: `caption`, `orchestrator?`, `stages[]` (`layer`,
`name`, `detail`, `tech`) e `outputs[]` (`role`, `tech`). As três strings fixas
do componente são rótulos de chrome — "Fluxo de dados", e os dois `aria-label`
das listas — e são genéricas de propósito: nomear a arquitetura ali afirmaria,
para quem usa leitor de tela, uma camada que três dos cinco casos não têm.

Regras que o componente e o CSS assumem:

- **fidelidade por projeto**: nenhum diagrama mostra camada que o estudo de caso
  não descreve. Rota do Perfume vai de `bronze` a `gold` e **não tem camada
  raw**; Personal Expenses e Shopping List **não têm orquestrador** e por isso
  omitem o campo;
- **nenhum número mágico**: as grades seguem a contagem real, via `--stage-count`
  e `--output-count` definidos inline pelo componente. Cada variável governa o
  layout a que pertence, e nenhuma alcança o outro: `--output-count` está na
  regra base de `.pipeline-outputs`, mas a variante `full` sobrescreve
  `grid-template-columns` dentro de `@media (min-width: 70rem)`, e ali ele deixa
  de valer; `--stage-count` só é usado nessa mesma variante horizontal;
- as saídas não fixam `grid-row`. Coluna definida e linha automática fazem elas
  caírem na mesma linha dos estágios, tenha o projeto orquestrador ou não;
- `outputs` vazio não renderiza a lista, para não deixar conector solto.

Os projetos sem fluxo em camadas **não** têm diagrama, e isso é
decisão de produto: inventar pipeline onde não há contraria a regra de fidelidade.

Na página do projeto, o diagrama vem **logo depois do cabeçalho**, antes do estudo de
caso: é o resumo visual, e quem passa o olho vê a arquitetura antes do texto.

## Página do projeto

A ordem é resultado, diagrama, ficha técnica e estudo de caso. O resultado morava numa
coluna lateral que, no celular, caía para depois do texto inteiro: em 360 px ele começava
entre 2.114 e 5.100 px. Hoje vem no HTML logo depois do `<h1>`, e a grade só o põe à
direita quando há largura.

`.doc-corpo` é uma grade de duas colunas: o texto à esquerda, na medida de leitura; à
direita, a ficha técnica e as figuras, cada uma na linha da seção que prova. Quando
"Problema" e "Dados" não têm figura, a ficha ocupa as duas linhas (`.ficha--livre`), senão
ela empurraria "Dados" para baixo.

## Figuras do estudo de caso

`Figura.astro` tem três formas: `barras` (uma medida só, comparada), `tabela` (inventário)
e `tela` (captura do próprio projeto). Os dados moram no frontmatter, e o Markdown continua
puro: `[slug].astro` corta o HTML pronto em cada `<h2>` e encaixa a figura na seção. As
fichas têm as mesmas quatro seções, então MDX só acrescentaria uma dependência.

O schema recusa, no build:

- fonte que não seja `blob` ou `tree` num commit de 40 dígitos;
- barra ou `marca` maior que `maximo`, que vazaria do trilho;
- texto vazio, e linha de tabela com número de células diferente do de colunas;
- figura com uma coluna de nome igual ao da medida do projeto e sem o valor dela: na barra
  em destaque ou em uma das linhas da tabela.

A página falha se a figura pede uma seção que o texto não tem, e um teste exige as quatro
seções em todo estudo de caso, com ou sem figura.

Decisões de desenho:

- **A barra reforça, nunca carrega.** Ela mora na célula do valor, que está sempre escrito.
  Leitor de tela, impressão e alto contraste recebem o mesmo dado, e por isso não há dica
  ao passar o mouse.
- **Escala do zero, linear.** Não há opção para mudar isso, e um teste confere que a razão
  entre barra e número é a mesma em todas as linhas.
- **Duas cores.** `--accent-bright` na linha em destaque e `--rule-strong` nas outras, um
  par conferido para daltonismo nos dois temas. As cores de camada só aparecem quando a
  linha diz o nome da camada.
- **Quem aperta é a coluna, não a tela.** A figura é estreita no celular e também ao lado
  do texto em 1024 px. Por isso o número sobe para cima da barra por consulta de contêiner,
  e não por `@media`.
- **Captura entra pronta.** O build não transforma imagem, então o arquivo em `src/assets/`
  já vai recortado e em WebP sem perda (`cwebp -lossless`), que numa tela chapada sai menor
  que o formato com perda. `image()` no schema dá largura e altura, e a página não pula.

## Vocabulário canônico da stack

`stack` é uma linha só no frontmatter, fatiada por `" · "`. Enquanto ela servia para
imprimir etiquetas, grafia não importava. No momento em que uma tecnologia virou rota,
passou a importar: duas grafias da mesma ferramenta nascem como duas páginas.

`src/lib/stack.ts` resolve isso com duas tabelas e uma regra:

- `ALIAS` mapeia grafia para nome canônico;
- `CANONICAS` é a lista fechada de nomes aceitos;
- termo fora dela **lança e falha o build**. Acrescentar tecnologia a um projeto passa a
  exigir acrescentá-la aqui, e esse atrito é o ponto.

Não era hipótese. A stack já tinha `Python` e `Python 3.12` como termos distintos, e
`Google Gemini (OCR)` escondia que o Gemini aparece em dois projetos — o suficiente para
ele não atingir o mínimo e não ganhar página. Colapsar as grafias mudou a contagem de 9
páginas para 10.

`paginasDeTecnologia()` é a fonte única: `getStaticPaths` gera as rotas dela, e os elos das
etiquetas e das competências consultam a mesma função. Rota gerada e elo não podem
divergir porque são a mesma lista.

**O mínimo de dois projetos** também é regra, não acaso: com um projeto só, a página
repetiria a ficha e não acrescentaria caminho nenhum.

O elo do item de competência casa por **nome exato**, de propósito. "Python" e "Docker"
casam; "XGBoost / LightGBM" e "Pytest / testes automatizados" não, e continuam apontando
para o projeto de maior prioridade. Aproximar a comparação faria o elo prometer uma página
que responde por outra coisa.

## Sistema de estilos

Dois arquivos: `tokens.css` (tokens) e `global.css` (componentes). Cor é definida
só em tokens; variação de componente sai de `color-mix()`.

**Quinze cores semânticas**: `paper`, `well`, `ink`, `ink-soft`, `rule`,
`rule-strong`, `accent`, `accent-bright`, `on-accent`, `signal`, `signal-open`,
`layer-raw`, `layer-bronze`, `layer-silver`, `layer-gold`.

**Dois blocos de tema**, e os dois precisam da lista idêntica:

1. `:root` — claro, e é o **padrão do site**;
2. `:root:has(#theme-toggle:checked)` — escuro.

Divergir a lista entre os dois blocos quebra o modo escuro. O tema usa CSS puro:
checkbox mais `:has()`, sem JavaScript, e a escolha manual vale para a página atual.

O site abre claro mesmo quando o sistema prefere o escuro. O controle no cabeçalho
permite mudar de tema. Um teste impede que `tokens.css` reintroduza um
`@media (prefers-color-scheme: …)` que substitua esse padrão.

**Duas exceções documentadas** ao "cor só em tokens": os estilos de impressão e o
`theme-color` do `BaseHead` são cópias literais de `--paper` e precisam ser
atualizados quando aquele token mudar. O `theme-color` é único e corresponde ao
bloco claro; o checkbox CSS não altera essa meta sem JavaScript.

### Cards, setas e separadores

- **Cards alinhados por faixa.** Dentro de `@supports (grid-template-rows: subgrid)`,
  `.project-card` ocupa seis linhas da grade do `Channels` — as seis filhas do card:
  categoria, título, resumo, resultado, etiquetas e links. Assim título, resultado e
  links começam na mesma altura em toda a linha. Mudar a quantidade de filhas exige
  mudar o `span 6`. O resultado não estica (`align-self: start`), ou a régua da esquerda
  cresceria até o maior da linha; etiquetas e links encostam no topo da faixa
  (`align-content: start`). Sem subgrid, vale o flex com o resultado empurrado para baixo.
- **Um elo por cartão para a ficha.** O link do título cobre o cartão inteiro com um
  `::after`, e os links do repositório ficam por cima (`position: relative`). As
  tecnologias são texto: seis cartões com cinco etiquetas clicáveis somavam trinta paradas
  de teclado antes do segundo bloco. Na ficha as etiquetas continuam sendo elos.
- **Lista curta.** Do sétimo projeto em diante, cada um ocupa uma linha de cerca de 57 px
  no desktop e 80 px no tablet; um cartão a mais custaria uma faixa inteira a cada três
  projetos. No celular, onde não há faixa, a linha tem até 127 px contra 500 do cartão.
- **Cabeçalho.** No tablet, uma linha de 64 px. Abaixo de 44rem são duas linhas cheias e
  ele rola com a página. `.strip-nav` usa `display: contents` para que os cinco links se
  dividam entre as duas linhas; a ordem do DOM e do teclado não muda, só o botão de tema
  aparece antes dos três últimos links.
- **Setas.** `→` leva a uma página do próprio site; `↗` sai dele (outro domínio, e-mail
  ou PDF em outra aba); `↓` baixa um arquivo ou desce na página. A seta vai num
  `<span aria-hidden="true">`, e o espaço antes dela é o `gap` do link (`.4rem`): num
  `inline-flex` o espaço do texto colapsa e a seta gruda. Onde o texto do link quebra
  linha — os nomes de certificado — o link é bloco e um `&nbsp;` cola a seta à última
  palavra: num flex, o nome que quebra ocupa a coluna inteira e empurra a seta para a
  borda. A suíte reprova `↗` em link para página interna.
- **Separadores** gerados por CSS (o `·` das tecnologias do hero, o `›` da trilha) vão no
  fim do item anterior, com alt vazio: quando a linha quebra, a seguinte abre com o
  item, nunca com o sinal.
- `code` no meio do texto usa o tom das etiquetas de tecnologia. Com `--paper`, o fundo
  some na página e o padding vira espaço solto antes da pontuação.

### A armadilha de especificidade

`.metric-chain li[class*="chain--"]` tem especificidade maior que `.chain--raw`.
Usar o atalho `border-left` na regra base fazia `currentColor` vencer e apagava a
rampa inteira — com as capturas de tela parecendo corretas. Por isso a regra base
define **largura e estilo** e a cor fica só nas regras de camada.

Aula geral: ao adicionar uma regra base com atalho, conferir se ela não vence as
regras de variação por especificidade.

## Acessibilidade

- texto a 4,5:1, bordas de controle e marcadores semânticos a 3:1, nos dois temas;
- corpo a partir de 16 px, controles a partir de 14 px; 12–13 px reservado a
  metadado secundário; alvo mínimo de 44 px;
- `:focus-visible` com contorno de 3 px e `outline-offset`;
- link de pulo para o conteúdo; `.sr-only` com `clip-path`;
- um `<h1>` por página, com hierarquia real de heading;
- diagrama é `<figure>` com `<ol>` — a ordem das camadas é informação, não
  estilo;
- setas em `aria-hidden` e separadores gerados com alt vazio: o leitor de tela lê o
  link e a lista, não o sinal;
- nunca hide de overflow para esconder problema de layout.

## Metadados e SEO

O sitemap emite `lastmod` **por ficha de projeto**, com a data real do repositório
(`atualizadoEm` no frontmatter). As outras rotas — as de topo e as de
tecnologia — não levam `lastmod`: não há
fonte honesta para elas, e uma data de build serviria para todas ao mesmo tempo — o
que diria ao robô que tudo mudou quando só uma página mudou. O `serialize` lê o
frontmatter direto do disco, porque o sitemap é montado fora da camada de conteúdo.

`BaseHead` monta canonical com `new URL(Astro.url.pathname, Astro.site)`, Open
Graph com imagem absoluta e dimensões declaradas, Twitter card e `theme-color`
fixo no tema claro padrão.

A abertura injeta um JSON-LD `Person` — `jobTitle` em pt e en, `knowsLanguage`,
`seeks`, `knowsAbout`, `alumniOf`, `address`. **É o único script no HTML de
produção da abertura**, e é estático. Cada ficha de projeto injeta o seu próprio
`SoftwareSourceCode` pelo mesmo `slot="head"`, montado do frontmatter que a página já
renderiza — nome, resumo, stack, categoria, tipo de resultado e repositório. O invariante
que vale para todo o build é de **tipo**, não de contagem: todo `<script>` é
`application/ld+json`, e a suíte reprova qualquer script executável.

A regra do `knowsAbout`: só entra capacidade que o
site evidencia. O sinônimo em inglês do que já aparece em português é aceito —
`Data Engineering` ao lado de "Engenharia de Dados", `Apache Spark` ao lado de
`PySpark` —, porque é assim que o leitor procura. Capacidade sem lastro no texto
visível, não: `ETL` e `Pipelines de Dados` saíram por isso.

## Dossiê em PDF

`scripts/generate_dossier.py` monta o PDF com ReportLab a partir de
`scripts/dossier-content.json`; `scripts/check_dossier.py` valida com pypdf.
Rodam por `uv`, sem venv:

```
npm run dossier:generate
npm run dossier:check
```

O `Canvas` recebe `invariant=1`, que congela data de criação e IDs internos: duas
gerações seguidas do mesmo manifesto saem **byte a byte idênticas**. É o que permite ao
CI regenerar e exigir árvore limpa — sem isso, o PDF mudaria a cada execução e não
haveria como distinguir "manifesto alterado sem regenerar" de "gerado agora".

O check é estrutural e assertivo: **3 páginas A4**, pelo menos 7 anotações de
link, todas `/URI`, presença de termos obrigatórios e ausência de resíduo de
versões antigas. `profile.lead` é renderizado em 24 pt, então precisa ser curto —
é uma variante própria, não a `leadHtml` do site.

O manifesto duplica parte da copy do perfil de propósito, mas **isso deriva**:
mudar o site sem regenerar o PDF desalinha o currículo que a abertura promove. A seção
"Experiência" repete a trajetória em versão curta, e um teste confere período e cargo
contra `src/data/timeline.ts`.

Na página de projetos do dossiê, os cartões têm 64 mm de altura. Cada link para
o GitHub começa 2 mm abaixo do fim calculado do parágrafo de tecnologias; não
usa uma posição independente que possa sobrepor o texto.

## CI/CD

| Workflow     | Gatilho                  | Papel                                |
| ------------ | ------------------------ | ------------------------------------ |
| `ci.yml`     | `pull_request`, manual   | job `🔍 Lint, Types, Testes & Build` |
| `deploy.yml` | `push` em `main`, manual | build e publicação em Pages          |

O `ci.yml` roda, nesta ordem: `format:check`, `build`, `check`, `test`,
`dossier:check` e `dossier:generate` seguido de `git diff --exit-code`. A suíte vem
depois do `build` porque lê `dist/`. O `uv` é instalado no job por `astral-sh/setup-uv`,
para os scripts do dossiê. Um grupo de concorrência por PR cancela a validação anterior
quando chega um push novo; o nome do job não muda.

Os dois últimos passos se complementam: o `dossier:check` pega um PDF estruturalmente
quebrado, mas **não compara o PDF com o manifesto** — ele nunca abre o JSON. Quem pega
copy alterada sem regenerar é o `git diff` depois do `dossier:generate`, possível porque
o gerador é determinístico.

Nenhum workflow roda agendado. A conferência dos links externos fica em
`scripts/check_links.mjs`, para rodar à mão: fora do caminho da PR, porque mergear não
pode depender da rede de terceiros, e sem agendamento, porque o repositório não tem bot.
A quebra que ela vigia não vem de commit, então passa despercebida até alguém rodar —
de preferência ao renomear, apagar ou fechar um repositório de projeto, e antes de
publicar uma ficha nova. Repositório privado ou apagado responde 404 e reprova. Repositório renomeado reprova como `MOVIDO`, com o
destino ao lado: o GitHub redireciona o nome antigo, e aceitar o 200 do destino foi como
o `lake-literature` ficou meses no ar depois de virar `lake-research-map`. Repositório
arquivado responde 200 e não é pego — o código continua lá. Um 429, 5xx ou erro de rede
ganha uma segunda tentativa depois de 5 s antes de reprovar.

O `atualizadoEm` não tem checagem automática. Vem da data real do repositório na hora de
escrever a ficha e, se o projeto receber push depois, a ficha precisa ser atualizada à mão
— o campo alimenta o `lastmod` do sitemap. `node scripts/datas_repo.mjs dono/repositório`
mostra a criação e os últimos commits, e recusa repositório privado. Ele não escreve a data:
o `atualizadoEm` é o último commit que mudou o trabalho, e merge de licença não é isso.

Todas as Actions são fixadas por **SHA**, com a versão em comentário ao lado. Tag é
ponteiro móvel, e o `deploy.yml` roda com `pages: write` e `id-token: write`.

**Nenhum bot roda no repositório**, nem workflow agendado: só o `ci.yml`, em pull
request, e o `deploy.yml`, em push na `main`. O Dependabot acompanhou `github-actions` e
`npm` até 2026-12-15 e foi desligado por decisão: as PRs dele, mesmo agrupadas, viravam fila
a desatualizar a cada merge. Atualizar é manual — `npm outdated` para os pacotes, e
para uma Action o SHA da tag nova com a versão no comentário ao lado, os dois juntos.
Fixar só não vira congelar se alguém fizer essa revisão de tempos em tempos.

Uma exceção vale para quem atualizar: o **major** do `prettier-plugin-astro` fica de
fora. A versão 1.0.0 reformata
`<h1>{roleShort}<span>.</span></h1>` em três linhas e, como `compressHTML` preserva o
espaço entre elementos inline, o título da abertura passa a renderizar
"Engenheiro de Dados ." — com o ponto descolado. Medido comparando o texto visível
das 25 páginas antes e depois: só uma muda, e é o `<h1>` mais visível do site.

É a mesma armadilha que o `.prettierignore` já contorna em `Channels.astro` e
`certificacoes.astro`. Aqui a saída foi ficar no 0.14.x em vez de tirar as 250 linhas
do `index.astro` do gate de formatação por causa de uma. O `^0.14.1` do `package.json`
já impede o salto num `npm update`; só um `npm install prettier-plugin-astro@latest`
explícito o faria.

A proteção da `main` exige um status check com o **nome exato** do job
(`🔍 Lint, Types, Testes & Build`). GitHub casa por `name:`, então renomear o job
deixa a PR bloqueada para sempre mesmo com CI verde. Acrescentar passo ao job é
seguro; mexer no `name:` não.

Pages está em `build_type=workflow`: quem publica é o `deploy.yml`, não o builder
legado por branch.

## Validação

Durante o trabalho, `npm run dev`. Antes de entregar:

```
npm run format:check
npm run build          # as rotas de tests/rotas.txt + dist/404.html
npm run check          # astro check + tsc --noEmit
npm test               # invariantes, lidos contra dist/
```

### A suíte de invariantes

`tests/*.test.mjs`, com o runner nativo do Node — **sem dependência nova**. Lê `dist/`,
não os fontes, porque vários invariantes só existem depois do build: o CSS é um bundle, o
JSON-LD é serializado e os links já carregam o prefixo da base. Por isso roda depois do
`build`, e por isso `npm run build` é pré-requisito.

Ela existe porque todo invariante deste documento que já quebrou foi pego por auditoria
humana, nunca pelo pipeline. Cobre hoje:

| Arquivo            | O que guarda                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `styles.test.mjs`  | as 15 cores nos três lugares; nenhum `@media prefers-color-scheme` redefinindo cor; `theme-color` ≡ `--paper`; `LAYERS` ≡ `.chain--*`; a regra base da cadeia sem o atalho `border-left`; cada `metricKind` com a sua regra; movimento só dentro do guard                                                                                                                                                                                                                          |
| `content.test.mjs` | as contagens estáveis que a prosa repete, inclusive por extenso; ordem do catálogo sem empate; catálogo com todos os projetos e a ressalva de cada um; certificado referenciado existindo em `public/`; fidelidade dos diagramas, lida só no corpo do texto; toda medida com a condição visível; a experiência do PDF igual à trajetória; `knowsAbout` com lastro no texto visível; as cinco ressalvas literais; nenhuma ficha afirmando produção; "pleno" só como cargo procurado |
| `html.test.mjs`    | URLs publicadas iguais às de `rotas.txt`; base em toda referência interna; toda referência resolvendo para arquivo real; todo `<script>` é `application/ld+json`, nenhum executável; um `<h1>` por página sem pular nível; canonical e título próprio por página; resultado antes do texto e ficha técnica completa em todo projeto; toda figura com o dado escrito e a fonte num commit fixo; barra proporcional ao número; nenhum link com `↗` para página interna               |

Quatro detalhes que custaram tempo e não devem ser refeitos: os blocos de tema são
varridos **contando chaves**, para reconhecer também regras aninhadas; o Markdown
quebra linha no meio das frases, então as
ressalvas são casadas com o espaço normalizado; os links passam por `decodeURIComponent`
antes do teste de existência, senão os 24 PDFs de certificado dão 24 falsos positivos; e
a guarda de contagens lê número por extenso, porque a prosa escreve "Quinze cores
semânticas" — dobrar o texto ao regex seria a troca errada.

A guarda cobre só o que quase não muda: certificados, cores, grupos de capacidade e
entradas de trajetória. Antes ela cobria também projetos, rotas, diagramas e competências,
e cada projeto novo obrigava a corrigir mais de cinquenta trechos de documento e teste.
Esses números saíram da prosa: quem os quer olha o site ou `tests/rotas.txt`.

Quando um invariante novo entrar aqui, **quebre-o de propósito uma vez** e confirme que o
teste reprova. Um teste que nunca viu vermelho não é uma guarda.

Build, type check e a suíte **não** detectam problema de layout nem link externo morto.
Por isso, conferir também:

- `dist/` servido na base `/portfolio/` — asset fora do `url()` só falha aqui;
- ausência de overflow em 360, 768 e 1440 px. **Medir dentro de um iframe da
  largura exata**: `--window-size` do headless não entrega o viewport pedido;
- primeira tela da home em 360×800, 768×800 e 1440×800 px: identidade,
  filtros de contratação, declaração de evidência e as três ações da abertura
  inteiramente visíveis no tamanho padrão de texto. Com texto ampliado, aceitar
  rolagem vertical e verificar acesso e ausência de overflow horizontal;
- contraste nos dois temas. Duas armadilhas produzem pilhas de falso positivo: o
  fundo é pintado em `html`, não em `body`, e `getComputedStyle` devolve
  `color-mix()` como `color(srgb …)` em floats de 0 a 1, não 0 a 255;
- contraste de bordas após o fim das transições do tema, incluindo os links de
  projeto anterior/próximo; alvos da navegação com pelo menos 44×44 px;
- a ordem do catálogo, pela leitura: empate e projeto ausente a suíte já pega;
- a geometria do dossiê. O `dossier:check` é textual e estrutural e o CI ainda pega
  divergência com o manifesto, mas **nenhum dos dois afere sobreposição**: depois de
  mexer no gerador, conferir as 3 páginas à vista.

### Formatação

Prettier governa o código-fonte. O `.prettierignore` tem dez entradas. Cinco são
as previsíveis — `dist/`, `.astro/`, `node_modules/`, `package-lock.json` e
`public/`. As outras cinco carregam decisão: `src/styles/` (alinhamento de coluna
feito à mão), `src/data/certificates.ts` (entradas de uma linha de propósito),
`src/components/panels/Channels.astro` e `src/pages/certificacoes.astro` (markup
sensível a espaço, onde o Prettier injetaria whitespace que muda o render) e
`report.*.json` (relatórios de diagnóstico gerados).

**`docs/` não está excluído** — este arquivo entra no `format:check`.

## Riscos e controles

Os riscos com **teste** ao lado deixaram de depender de alguém lembrar: reprovam a PR
sozinhos. Os demais continuam sendo disciplina.

| Risco                                               | Controle                                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Link ou asset sem `url()`                           | **teste** (`html.test.mjs`) — `astro check` e `tsc` não pegam                                                                    |
| Divergência entre cartão e legenda de resultado     | ambos leem `src/lib/metric.ts`; **teste** confere kind ↔ regra                                                                   |
| Termo em `LAYERS` sem regra `.chain--*`             | **teste** (`styles.test.mjs`), incluindo o atalho `border-left`                                                                  |
| Lista de cores divergente entre blocos de tema      | **teste** cobre os três lugares; revisão visual segue valendo para a aparência                                                   |
| Contagem do documento atrasada em relação ao código | **teste** para as estáveis; as que mudam a cada projeto não são escritas                                                         |
| URL pública sumir ou aparecer sem querer            | **teste** compara `dist/` com `tests/rotas.txt`                                                                                  |
| Ressalva sumir na versão curta do catálogo          | **teste** exige condição, status do artigo ou "em desenvolvimento" em cada item                                                  |
| Duas grafias da mesma tecnologia virarem duas rotas | `CANONICAS` em `src/lib/stack.ts` **falha o build** em termo desconhecido                                                        |
| Diagrama afirmar camada inexistente                 | **teste** (`content.test.mjs`) confronta cada camada com o texto do caso                                                         |
| Figura sem fonte, fora de escala ou contraditória   | **schema** e **teste** (`html.test.mjs`)                                                                                         |
| Metadado afirmando o que a página não mostra        | **teste** confere `knowsAbout` contra o texto visível                                                                            |
| Ressalva de honestidade removida sem querer         | **teste** exige as cinco literais, nenhuma ficha afirmando produção e "pleno" só como cargo procurado                            |
| PDF desalinhado do manifesto                        | **CI** regenera e exige árvore limpa; sobreposição ainda é revisão visual                                                        |
| Repositório de projeto renomeado ou privado         | `node scripts/check_links.mjs`, só à mão — sem agendamento, a quebra espera alguém rodar; redirecionamento reprova como `MOVIDO` |
| Action com tag reapontada                           | fixadas por SHA; atualização manual, sem bot                                                                                     |
| Renomear o job de CI                                | o nome é o contexto exigido pela proteção da `main`                                                                              |
| PR empilhada sobre PR aberta                        | uma PR por vez contra `main`; conferir com `merge-base --is-ancestor`                                                            |

## Evolução técnica proposta

**Nada pendente aqui.** As três propostas que esta seção guardava foram implementadas: as
rotas por tecnologia (descritas em "Vocabulário canônico da stack"), a trilha de navegação
com o `BreadcrumbList` que a espelha, e o elo do repositório no rodapé.

Sobre a última, o que merecia registro técnico era o que **não** fazer, e vale como regra
para qualquer alegação futura sobre o próprio projeto: a afirmação tem de apontar para o
artefato que a sustenta — o workflow, a suíte, o `.github/` —, nunca para um adjetivo sobre
boas práticas. "Site com CI e testes" sem elo é a mesma classe de alegação sem lastro que a
suíte reprova em `knowsAbout`, só que fora do alcance dela, porque é texto visível e não
metadado. O rodapé afirma duas coisas conferíveis — estático, sem JavaScript de cliente; a
suíte roda a cada PR — e entrega o repositório logo em seguida.

## Decisões fechadas

Medido e recusado. O registro fica porque "não fizemos" sem o número convida a refazer a
discussão daqui a seis meses.

### Preload da fonte crítica — medido e descartado

A hipótese era que a Archivo do título, descoberta só depois do CSS ser baixado e
parseado, atrasasse o maior elemento de texto da primeira tela.

O mecanismo existe: medindo o carregamento, o CSS termina em ~44 ms e a fonte só começa
em ~71 ms — esses ~27 ms são a descoberta tardia que um `preload` eliminaria.

Mas o efeito não aparece no resultado. Comparando a página como está com uma variante
idêntica mais o `<link rel="preload">`, oito carregamentos de cada:

| Variante    | LCP mediana | mínimo | máximo |
| ----------- | ----------- | ------ | ------ |
| sem preload | 734 ms      | 636 ms | 824 ms |
| com preload | 748 ms      | 524 ms | 828 ms |

As faixas se sobrepõem por inteiro e a mediana com preload é pior. Não há ganho a
extrair — e a troca do eixo da fonte já havia derrubado o arquivo de 87 para 34 KB, que
era metade da premissa original.

**Limite honesto desta medição:** ela roda em localhost, onde a latência é quase zero —
justamente a condição em que o `preload` menos ajuda, porque o custo que ele evita é uma
ida e volta de rede. Num enlace real o ganho seria maior que zero. O que o número
sustenta é que, com o site nesta forma, a otimização não se paga. Se a medição for
refeita sob latência real e o quadro mudar, o caminho é um `<link rel="preload">` na
`BaseHead` apontando para o arquivo que o bundle emite.

### Imagem social por ficha e versão em inglês

Decisões de produto, com o motivo no [PRD](./prd.md#decisões-fechadas). Ambas têm
consequência técnica registrada ali: a primeira exigiria `sharp` ou peças versionadas em
`public/`; a segunda, uma segunda árvore de rotas.

## Onde esta documentação envelhece

As contagens deixaram de ser o ponto frágil: a suíte cruza cada número deste documento,
do PRD, do README e do CLAUDE.md com o dado que ele descreve, e reprova a PR quando um
fica para trás.

O que envelhece sem ninguém ser avisado é o resto. **A tabela de versões da stack** é a
primeira — ela já derivou uma vez, publicando Astro `^7.3.1` enquanto o `package.json`
estava em `^7.3.2`, porque o Dependabot mexia no manifesto e não no documento — e quem
atualizar à mão tem de lembrar das duas pontas. Depois o
inventário de componentes, se algum for criado ou removido, e as descrições de invariante
na tabela da suíte — a linha do `html.test.mjs` descreveu por um tempo "um único script,
e só na abertura" depois de o teste já ter virado uma checagem de tipo.

**O código é a fonte da verdade.** Este documento registra decisão, contrato e
invariante — o que não se lê olhando um arquivo isolado. Ao mexer em schema,
token, workflow ou no conjunto de componentes, atualize a seção correspondente
aqui e as contagens no [PRD](./prd.md).

## Definição de pronto

Uma mudança está pronta quando `format:check`, `build`, `check` e `test` passam; quando a
revisão em `dist/` servido na base não mostra link quebrado nem overflow em 360,
768 e 1440 px nos dois temas; quando as contagens seguem intactas; quando as
ressalvas de conteúdo continuam literais; e quando nenhuma dependência, rota ou
script de cliente novo entrou sem justificativa registrada.
