// Invariantes de conteúdo: as contagens que o PRD e o SDD publicam, a fidelidade
// dos diagramas e a regra de honestidade do JSON-LD — que já foi violada uma vez,
// com quatro termos declarados sem lastro no texto visível.

import { test } from "node:test";
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, DIST, read, pages, visibleText, TOKENS } from "./helpers.mjs";

const projectFiles = globSync("src/content/projetos/*.md", { cwd: ROOT }).map(
  (rel) => [rel, readFileSync(join(ROOT, rel), "utf8")],
);

/** O texto do estudo de caso, sem o frontmatter. */
const corpo = (md) => md.slice(md.indexOf("\n---", 3) + 4);

/** Sinônimos de busca aceitos no schema: o site mostra o equivalente, não o termo. */
const SEARCH_SYNONYMS = new Set(["Data Engineering", "Apache Spark"]);

/**
 * Números por extenso que a prosa dos documentos usa, em pt e en. Só os que
 * aparecem: uma tabela maior daria a impressão de cobertura que ela não tem.
 */
const POR_EXTENSO = {
  três: 3,
  quatro: 4,
  nove: 9,
  quinze: 15,
  three: 3,
  four: 4,
  nine: 9,
  fifteen: 15,
};

/** O grupo de captura das contagens: numeral ou número por extenso. */
const N = [String.raw`\d+`, ...Object.keys(POR_EXTENSO)].join("|");

const valor = (bruto) => POR_EXTENSO[bruto.toLowerCase()] ?? Number(bruto);

/** O que o projeto publica sobre si mesmo, em uma linha só por arquivo. */
const documentos = () =>
  [
    "docs/prd.md",
    "docs/sdd.md",
    "docs/novo-projeto.md",
    "README.md",
    "CLAUDE.md",
    "src/data/profile.ts",
    "scripts/dossier-content.json",
  ].map((arquivo) => [arquivo, read(arquivo).replace(/\s+/g, " ")]);

const contaEm = (arquivo, padrao) => read(arquivo).match(padrao)?.length ?? 0;

test("a ordem do catálogo não tem empate", () => {
  const ordens = projectFiles.map(([rel, md]) => [
    Number(md.match(/^order:\s*(\d+)/m)?.[1]),
    rel,
  ]);
  const vistos = new Map();
  for (const [ordem, rel] of ordens) {
    assert.ok(
      !vistos.has(ordem),
      `${rel} e ${vistos.get(ordem)} têm o mesmo order (${ordem})`,
    );
    vistos.set(ordem, rel);
  }
});

test("o catálogo leva a todos os projetos, e a versão curta mantém a ressalva", () => {
  const html = read("dist/projetos/index.html");
  // Cada projeto é um <article> (cartão) ou um <li> da lista compacta.
  const blocos = [
    ...html.matchAll(/<article class="project-card".*?<\/article>/gs),
    ...(html.match(/<section class="mais".*?<\/section>/s)?.[0] ?? "").matchAll(
      /<li>.*?<\/li>/gs,
    ),
  ].map(([bloco]) => bloco);
  assert.equal(blocos.length, projectFiles.length);

  for (const [rel, md] of projectFiles) {
    const slug = rel.split("/").pop().replace(".md", "");
    const bloco = blocos.find((b) => b.includes(`/projetos/${slug}/"`));
    assert.ok(bloco, `${slug} não aparece no catálogo`);
    const texto = visibleText(bloco);
    const tipo = md.match(/^metricKind:\s*(\w+)/m)[1];
    // Sem o comentário: o modelo de docs/novo-projeto.md anota alguns campos.
    const campo = (nome) =>
      md
        .match(new RegExp(`^  ${nome}:\\s*(.+?)(?:\\s+#.*)?$`, "m"))?.[1]
        .replace(/^(["'])(.*)\1$/, "$2");
    const ressalva = {
      medida: campo("condicao"),
      publicacao: campo("sub")?.split(" · ")[0],
      desenvolvimento: "Em desenvolvimento",
      arquitetura: "Arquitetura implementada",
    }[tipo];
    assert.ok(
      ressalva && texto.includes(ressalva),
      `${slug}: o catálogo não diz "${ressalva}"`,
    );
  }
});

test("cada certificado referenciado existe em public/", () => {
  const certs = read("src/data/certificates.ts");
  for (const [, file] of certs.matchAll(/file:\s*"([^"]+)"/g)) {
    const path = join(ROOT, "public", "certificates", file);
    assert.ok(
      globSync(file, { cwd: join(ROOT, "public/certificates") }).length > 0,
      `certificado ausente em public/certificates: ${file} (${path})`,
    );
  }
});

test("nenhum diagrama mostra camada que o projeto não descreve", () => {
  for (const [rel, md] of projectFiles) {
    const arch = md.match(/^architecture:[\s\S]*?(?=^[a-z_]+:|^---)/m);
    if (!arch) continue;
    const layers = [...arch[0].matchAll(/^\s*-?\s*layer:\s*(\w+)/gm)].map(
      (m) => m[1],
    );
    // O frontmatter contém a própria declaração `layer: raw`, e procurar nele
    // fazia o teste passar com qualquer camada inventada.
    const texto = corpo(md);
    for (const layer of layers) {
      if (layer === "source") continue; // "source" é a origem, não uma camada nomeada no texto
      assert.match(
        texto,
        new RegExp(`\\b${layer}\\b`, "i"),
        `${rel}: o diagrama declara a camada "${layer}", que o texto do projeto não menciona`,
      );
    }
  }
});

test("todo resultado medido diz em que condição foi medido", () => {
  // O schema exige `metric.condicao`; isto confere que ela chega à página. Um
  // número sem a condição não se compara com nada, e a etiqueta antiga
  // ("Resultado em teste") era falsa para o que era validação cruzada.
  const condicoes = [
    ...read("src/lib/metric.ts")
      .match(/METRIC_CONDICOES = \[([\s\S]*?)\]/)[1]
      .matchAll(/"([^"]+)"/g),
  ].map((m) => m[1]);
  assert.ok(condicoes.length > 0, "METRIC_CONDICOES não encontrada");

  let vistas = 0;
  for (const [rel, html] of pages()) {
    for (const [, etiqueta] of html.matchAll(
      /class="metric metric--medida[^"]*"[^>]*>\s*<span class="metric-tag"[^>]*>([^<]*)</g,
    )) {
      vistas++;
      assert.ok(
        condicoes.some((c) => etiqueta.endsWith(` · ${c}`)),
        `${rel}: "${etiqueta}" não diz a condição da medida`,
      );
    }
  }
  assert.ok(vistas > 0, "nenhum resultado medido encontrado nas páginas");
});

test("a experiência do PDF é a da trajetória", () => {
  // O manifesto do PDF repete a trajetória de propósito, em versão curta. O que
  // não pode divergir é o fato: período e cargo.
  const trajetoria = read("src/data/timeline.ts").replaceAll("–", "-");
  const dossie = JSON.parse(read("scripts/dossier-content.json"));
  assert.ok(dossie.experience.length > 0, "o PDF ficou sem experiência");
  const noPdf = [...dossie.experience, ...dossie.trajectory];
  assert.equal(
    noPdf.length,
    [...trajetoria.matchAll(/^\s*years: "/gm)].length,
    "o PDF e a trajetória têm quantidades diferentes de entradas",
  );
  for (const [anos, cargo] of noPdf) {
    const inicio = cargo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(
      trajetoria,
      new RegExp(`years: "${anos}",[^}]*title: "${inicio}`),
      `o PDF traz "${cargo}" (${anos}), que não está na trajetória`,
    );
  }
});

test("o schema da abertura só declara o que a página mostra", () => {
  const home = readFileSync(join(DIST, "index.html"), "utf8");
  const json = home.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(json, "JSON-LD não encontrado na abertura");
  const schema = JSON.parse(json[1]);

  const allVisible = pages().map(([, html]) => visibleText(html).toLowerCase());
  for (const term of schema.knowsAbout) {
    if (SEARCH_SYNONYMS.has(term)) continue;
    const found = allVisible.some((text) => text.includes(term.toLowerCase()));
    assert.ok(
      found,
      `knowsAbout declara "${term}", que não aparece no texto visível de nenhuma página. ` +
        `Ou o site passa a mostrar, ou o termo sai, ou entra em SEARCH_SYNONYMS com justificativa.`,
    );
  }
});

test("as ressalvas de honestidade continuam literais", () => {
  const cases = [
    ["fastf1.md", /experimental/i, "o modelo do FastF1 segue experimental"],
    [
      "otimizacao-eletrica.md",
      /submetido/i,
      "o artigo da INDUSCON está submetido, nunca aceito",
    ],
    [
      "fraud-detection.md",
      /em desenvolvimento/i,
      "o fraud-detection está em desenvolvimento",
    ],
    [
      "bank-churn.md",
      /o teste ainda podem ser um pouco otimistas/i,
      "o bank-churn diz que a busca de hiperparâmetros viu as linhas de teste",
    ],
    [
      "lake-research-map.md",
      /em desenvolvimento/i,
      "o Lake Research Map está em desenvolvimento",
    ],
    [
      "middle-mile.md",
      /a operação é hipotética/i,
      "a malha de transporte é de uma operação hipotética",
    ],
    [
      "middle-mile.md",
      /a loja precisa receber carreta/i,
      "a conclusão sobre hubs só vale se a loja recebe carreta",
    ],
  ];
  for (const [file, pattern, why] of cases) {
    const entry = projectFiles.find(([rel]) => rel.endsWith(file));
    assert.ok(entry, `${file} não encontrado`);
    // Só o corpo: a palavra também está no frontmatter, e a ressalva apagada do
    // texto passava. O Markdown quebra linha no meio das frases: normalizar antes,
    // senão uma ressalva partida em duas linhas escapa do teste.
    assert.match(corpo(entry[1]).replace(/\s+/g, " "), pattern, why);
  }
});

test("nenhuma ficha afirma produção", () => {
  // O bank-churn dizia que o XGBoost foi "levado a produção" quando o README do
  // projeto diz só que ele foi escolhido por ser o mais adequado para implantar.
  // E o README do Lake Research Map se chama de "production-grade". Nenhum
  // projeto roda em produção, então frase que afirme isso é inflação de escala —
  // copiar a autodescrição de um README não a torna verdadeira.
  const afirmaProducao =
    /levad[oa] (?:a|à|para) produção|em produção|production[- ]grade|pronto para produção/i;
  for (const [rel, md] of projectFiles) {
    const match = md.replace(/\s+/g, " ").match(afirmaProducao);
    assert.equal(
      match,
      null,
      `${rel}: "${match?.[0]}" afirma produção que o projeto não tem`,
    );
  }
});

test('"pleno" aparece só como cargo procurado', () => {
  for (const [rel, html] of pages()) {
    const text = visibleText(html);
    for (const match of text.matchAll(/pleno/gi)) {
      const before = text.slice(Math.max(0, match.index - 120), match.index);
      assert.match(
        before,
        /busco|cargos/i,
        `${rel}: "pleno" sem o enquadramento de cargo procurado — vira cargo exercido`,
      );
    }
  }
});

test("nenhum documento publica o tamanho do catálogo", () => {
  // Esse número muda a cada projeto e envelhece em silêncio. Só de dez para cima:
  // abaixo disso ele costuma ser regra, como "os seis primeiros projetos".
  const total =
    /(?<![\p{L}\d])(?:\d{2,}|dez|onze|doze|treze|catorze|quinze|dezesseis|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen) (?:projetos|fichas|rotas|projects|routes)\b/iu;
  for (const [arquivo, texto] of documentos()) {
    const achado = texto.match(total)?.[0];
    assert.equal(
      achado,
      undefined,
      `${arquivo}: "${achado}" fica errado no próximo projeto`,
    );
  }
});

test("as contagens que os documentos publicam batem com o código", () => {
  // Só as que quase não mudam. O número de projetos, rotas, diagramas e competências
  // saiu da prosa: cada projeto novo obrigava a corrigir mais de cinquenta trechos, e
  // nenhum deles dizia algo que o catálogo não diga. As rotas estão em rotas.txt.
  //
  // Três armadilhas já vividas. O Markdown quebra linha no meio da frase, daí a
  // normalização do espaço. Um padrão que não casa com nada passa em silêncio, daí a
  // exigência de ao menos uma ocorrência. E o número tem de começar onde começa a
  // palavra: "dezenove" contém "nove".
  const certificados = contaEm("src/data/certificates.ts", /file:\s*"/g);
  const checagens = [
    ["(?:certificados|certificate entries)", certificados],
    ["(?:cores|semantic colors)", TOKENS.length],
    [
      "grupos de (?:capacidade|compet[êe]ncias?)",
      contaEm("src/data/skills.ts", /items:\s*\[/g),
    ],
    // `years: "` e não `years:`, senão a declaração da interface entra na conta.
    ["entradas de trajetória", contaEm("src/data/timeline.ts", /years:\s*"/g)],
  ];
  const textos = documentos();

  for (const [substantivo, esperado] of checagens) {
    const padrao = new RegExp(
      String.raw`(?<![\p{L}\d])(${N}) ${substantivo}`,
      "giu",
    );
    let vistos = 0;
    for (const [arquivo, texto] of textos) {
      for (const [trecho, numero] of texto.matchAll(padrao)) {
        vistos += 1;
        assert.equal(
          valor(numero),
          esperado,
          `${arquivo}: "${trecho}" não bate com o código (${esperado})`,
        );
      }
    }
    assert.ok(vistos > 0, `nenhum documento diz "N ${substantivo}"`);
  }
});
