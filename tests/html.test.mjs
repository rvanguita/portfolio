// Invariantes do HTML construído: base das rotas, ausência de JavaScript de
// cliente e hierarquia de heading. O build e o type-check não pegam nenhum
// destes — um href sem url() é uma string válida.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, globSync } from "node:fs";
import { join } from "node:path";
import { DIST, ROOT, pages, read, routes, visibleText } from "./helpers.mjs";

const BASE = "/portfolio/";

/** Todas as referências internas do build, como [página, href]. */
function internalRefs() {
  const refs = [];
  for (const [rel, html] of pages()) {
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const href = match[1];
      if (/^(https?:|mailto:|data:|#)/.test(href)) continue;
      refs.push([rel, href]);
    }
  }
  return refs;
}

test("toda referência interna carrega o prefixo da base", () => {
  for (const [page, href] of internalRefs()) {
    assert.ok(
      href.startsWith(BASE),
      `${page}: "${href}" não passa por url() — aponta para fora de ${BASE}`,
    );
  }
});

test("toda referência interna resolve para um arquivo real", () => {
  for (const [page, href] of internalRefs()) {
    // Sem decodificar, os 24 PDFs de certificado — que têm espaço e pontuação
    // no caminho — dão 24 falsos positivos.
    const clean = decodeURIComponent(href.slice(BASE.length).split(/[?#]/)[0]);
    if (clean === "") continue;
    const target = href.endsWith("/") ? join(clean, "index.html") : clean;
    const full = join(DIST, target);
    const asDir = join(DIST, clean, "index.html");
    assert.ok(
      existsSync(full) || existsSync(asDir),
      `${page}: "${href}" não resolve para nenhum arquivo em dist/`,
    );
  }
});

test("todo script do build é JSON-LD estático, nenhum é executável", () => {
  // A regra do PRD é sobre TIPO, não sobre contagem por página: "nenhum
  // JavaScript de cliente; o único script no HTML de produção é o JSON-LD".
  // A primeira versão deste teste fixou o fato incidental de que só a abertura
  // tinha script, e passou a reprovar quando as fichas ganharam o schema delas.
  for (const [rel, html] of pages()) {
    for (const [, attrs] of html.matchAll(/<script\b([^>]*)>/g)) {
      assert.match(
        attrs,
        /type="application\/ld\+json"/,
        `${rel}: script que não é JSON-LD — o site não leva JavaScript de cliente`,
      );
    }
  }
});

test("todo JSON-LD do build é JSON válido", () => {
  for (const [rel, html] of pages()) {
    for (const [, body] of html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    )) {
      let parsed;
      assert.doesNotThrow(() => {
        parsed = JSON.parse(body);
      }, `${rel}: JSON-LD não parseia`);
      assert.ok(parsed["@type"], `${rel}: JSON-LD sem @type`);
    }
  }
});

test("o codeRepository de cada projeto é a raiz de um repositório linkado", () => {
  // `repos` também aponta para um script ou um relatório dentro do repositório. O
  // schema chegou a declarar o endereço de um notebook como repositório.
  let vistos = 0;
  for (const [rel, html] of pages()) {
    for (const [, body] of html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    )) {
      const { codeRepository } = JSON.parse(body);
      if (!codeRepository) continue;
      vistos++;
      assert.match(
        codeRepository,
        /^https:\/\/github\.com\/[^/]+\/[^/]+$/,
        `${rel}: codeRepository não é a raiz de um repositório`,
      );
      assert.ok(
        html.includes(`href="${codeRepository}"`),
        `${rel}: codeRepository declara um repositório que a página não mostra`,
      );
    }
  }
  assert.ok(
    vistos > 0,
    "nenhum codeRepository no build: o teste não olhou nada",
  );
});

test("um <h1> por página, sem pular nível de heading", () => {
  for (const [rel, html] of pages()) {
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(
      levels.filter((l) => l === 1).length,
      1,
      `${rel}: esperava exatamente um <h1>`,
    );
    assert.equal(levels[0], 1, `${rel}: a página não começa pelo <h1>`);
    for (let i = 1; i < levels.length; i++) {
      assert.ok(
        levels[i] <= levels[i - 1] + 1,
        `${rel}: salto de h${levels[i - 1]} para h${levels[i]}`,
      );
    }
  }
});

test("as rotas publicadas são exatamente as de rotas.txt", () => {
  // Uma URL que some quebra o link de quem já a recebeu, e uma que aparece sem
  // querer entra no sitemap. As duas exigem mudar a lista de propósito.
  const publicadas = routes().map(
    ([rel]) => `/${rel.replace("index.html", "")}`,
  );
  const listadas = read("tests/rotas.txt").split("\n").filter(Boolean);
  const sem = (a, b) => a.filter((rota) => !b.includes(rota));
  assert.deepEqual(
    { novas: sem(publicadas, listadas), sumiram: sem(listadas, publicadas) },
    { novas: [], sumiram: [] },
  );
});

test("toda página declara canonical e título próprio", () => {
  const titles = new Set();
  for (const [rel, html] of pages()) {
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical, `${rel}: sem canonical`);
    assert.ok(canonical[1].includes(BASE), `${rel}: canonical fora da base`);

    const title = html.match(/<title>([^<]*)<\/title>/);
    assert.ok(title && title[1].trim(), `${rel}: sem <title>`);
    assert.ok(
      !titles.has(title[1]),
      `título repetido entre páginas: "${title[1]}"`,
    );
    titles.add(title[1]);
  }
});

test("↗ não marca link para página interna", () => {
  // A seta ↗ diz "isto sai do site": outro domínio, e-mail ou um PDF aberto
  // em outra aba. Link para página do próprio site leva →. As competências
  // apontaram fichas internas com ↗ até a revisão de 2026-12-15.
  let vistos = 0;
  for (const [rel, html] of pages()) {
    for (const [, attrs, body] of html.matchAll(
      /<a\b([^>]*)>([\s\S]*?)<\/a>/g,
    )) {
      if (!body.includes("↗")) continue;
      vistos++;
      const href = attrs.match(/href="([^"]*)"/)?.[1] ?? "";
      const caminho = href.split(/[?#]/)[0];
      const interna = href.startsWith(BASE) && !/\.pdf$/i.test(caminho);
      assert.ok(!interna, `${rel}: "${href}" é página interna e leva ↗`);
    }
  }
  // Sem isso, um build sem nenhuma seta passaria em silêncio.
  assert.ok(vistos > 0, "nenhum link com ↗ no build: o teste não olhou nada");
});

/** As fichas dos projetos: toda página de projeto, menos o índice e as de tecnologia. */
const fichas = pages().filter(([rel]) =>
  /^projetos\/(?!stack\/)[^/]+\/index\.html$/.test(rel),
);

test("o resultado do projeto vem antes do texto, e a ficha técnica está completa", () => {
  assert.ok(fichas.length > 0, "nenhuma ficha de projeto encontrada no build");
  for (const [rel, html] of fichas) {
    const [titulo, resultado, resumo] = [
      "<h1",
      'class="metric',
      'class="lead',
    ].map((marca) => html.indexOf(marca));
    assert.ok(
      0 < titulo && titulo < resultado && resultado < resumo,
      `${rel}: o resultado precisa ficar entre o título e o resumo`,
    );
    const ficha = html.match(/<aside class="ficha.*?<\/aside>/s)?.[0] ?? "";
    assert.deepEqual(
      [...ficha.matchAll(/<dt[^>]*>(.*?)<\/dt>/gs)].map((m) => m[1].trim()),
      ["Contexto", "Dados", "Entrega", "Tecnologias"],
      `${rel}: ficha técnica incompleta`,
    );
    for (const [, valor] of ficha.matchAll(/<dd[^>]*>(.*?)<\/dd>/gs)) {
      assert.ok(visibleText(valor), `${rel}: campo vazio na ficha técnica`);
    }
  }
});

test("todo estudo de caso tem as quatro seções, na ordem", () => {
  // Uma seção que falta só derruba o build quando alguma figura a pede.
  const secoes = ["Problema", "Dados", "Método", "Resultado"];
  const completos = fichas.filter(([rel]) =>
    /^kind: full$/m.test(read(`src/content/projetos/${rel.split("/")[1]}.md`)),
  );
  assert.ok(completos.length > 0, "nenhum estudo de caso encontrado no build");
  for (const [rel, html] of completos) {
    const titulos = [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/gs)].map((m) =>
      visibleText(m[1]),
    );
    assert.deepEqual(
      titulos.filter((titulo) => secoes.includes(titulo)),
      secoes,
      `${rel}: seção faltando ou fora de ordem`,
    );
  }
});

test("toda figura traz o dado escrito e a fonte num commit fixo", () => {
  const figuras = fichas.flatMap(([rel, html]) =>
    [...html.matchAll(/<figure class="fig[ "].*?<\/figure>/gs)].map((m) => [
      rel,
      m[0],
    ]),
  );
  const declaradas = globSync("src/content/projetos/*.md", { cwd: ROOT })
    .map((rel) => read(rel).match(/^  - forma: /gm)?.length ?? 0)
    .reduce((soma, n) => soma + n, 0);
  assert.ok(declaradas > 0, "nenhum projeto declara figura");
  assert.equal(figuras.length, declaradas, "figura declarada e não publicada");

  for (const [rel, html] of figuras) {
    if (html.includes("<table")) {
      const corpo = [...html.matchAll(/<tbody>(.*?)<\/tbody>/gs)];
      const celulas = corpo.flatMap(([, linhas]) =>
        [...linhas.matchAll(/<t[hd]\b[^>]*>(.*?)<\/t[hd]>/gs)].map((m) =>
          visibleText(m[1]),
        ),
      );
      assert.ok(celulas.length > 1, `${rel}: tabela sem linhas`);
      assert.ok(celulas.every(Boolean), `${rel}: célula vazia na figura`);
      const nome = html.match(/<table[^>]+aria-labelledby="([^"]+)"/)?.[1];
      assert.ok(
        nome && html.includes(`id="${nome}"`),
        `${rel}: tabela sem nome`,
      );
    } else {
      assert.match(
        html,
        /<img[^>]+alt="[^"]{40,}"/,
        `${rel}: figura sem tabela e sem descrição`,
      );
    }
    const fontes = html.match(/<ul class="fig-fontes">.*?<\/ul>/s)?.[0] ?? "";
    const links = [...fontes.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(links.length > 0, `${rel}: figura sem fonte`);
    for (const link of links) {
      assert.match(link, /\/(?:blob|tree)\/[0-9a-f]{40}(?:\/|$)/, rel);
    }
  }
});

test("o comprimento da barra é proporcional ao número ao lado", () => {
  let barras = 0;
  for (const [rel, html] of fichas) {
    for (const [tabela] of html.matchAll(/<table.*?<\/table>/gs)) {
      const trilhos = tabela.match(/class="fig-barra"/g)?.length ?? 0;
      const razoes = [
        ...tabela.matchAll(/fig-valor"[^>]*>\s*([\d.,]+).*?--p:([\d.]+)%/gs),
      ].map(([, escrito, parte]) => {
        const valor = Number(escrito.replaceAll(".", "").replace(",", "."));
        return Number(parte) / valor;
      });
      assert.equal(razoes.length, trilhos, `${rel}: barra sem número ao lado`);
      barras += razoes.length;
      for (const razao of razoes) {
        // O número impresso é arredondado, então a razão varia um pouco.
        assert.ok(
          Math.abs(razao / razoes[0] - 1) < 0.01,
          `${rel}: barra fora de proporção (${razoes.join(", ")})`,
        );
      }
    }
  }
  assert.ok(barras > 0, "nenhuma barra encontrada: o teste ficou cego");
});
