// Confere se os links externos dos projetos continuam respondendo.
//
// Roda à mão: `node scripts/check_links.mjs`. Fica fora do CI de PR de
// propósito — mergear não pode depender da rede de terceiros — e não tem
// agendamento, porque o repositório não tem bot. A quebra aqui não vem de um
// commit — vem de alguém renomear, apagar ou tornar privado um repositório, e
// isso desmente em silêncio a promessa central do site, "cada projeto aponta
// para o código". Rode ao mexer num repositório de projeto e antes de publicar
// uma ficha nova.
//
// O que cada caso devolve, e por isso o que este script pega:
// - privado ou apagado: 404, reprova;
// - renomeado: o GitHub redireciona o nome antigo para o novo. Seguir o
//   redirecionamento e aceitar o 200 do destino foi como o lake-literature
//   passou meses no ar depois de virar lake-research-map. Redirecionamento
//   reprova como MOVIDO, com o destino ao lado, para corrigir a ficha;
// - arquivado: responde 200 com um aviso na página. Não é link quebrado — o
//   código continua lá — e este script não tenta pegar.
//
// Erro do lado do GitHub (429, 5xx) ou da rede é transitório: já reprovou a
// rodada por dois notebooks que respondiam 503 num minuto e 200 no seguinte.
// Ganha uma segunda tentativa antes de virar falha.

import { globSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { setTimeout as esperar } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SEGUNDA_TENTATIVA_MS = 5000;

const urls = new Map();
for (const rel of globSync("src/content/projetos/*.md", { cwd: ROOT })) {
  const md = readFileSync(join(ROOT, rel), "utf8");
  for (const [, url] of md.matchAll(/url:\s*(https?:\/\/\S+)/g)) {
    if (!urls.has(url)) urls.set(url, []);
    urls.get(url).push(rel.split("/").pop());
  }
}

const transitorio = (status) => status === 429 || status >= 500;

async function verificar(url) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    if (response.redirected) {
      return { tipo: "MOVIDO", status: response.status, destino: response.url };
    }
    if (response.ok) return { tipo: "ok", status: response.status };
    return {
      tipo: "FALHA",
      status: response.status,
      transitorio: transitorio(response.status),
    };
  } catch (error) {
    const status =
      error.name === "TimeoutError" ? "tempo esgotado" : error.message;
    return { tipo: "FALHA", status, transitorio: true };
  }
}

const failures = [];
for (const [url, projects] of urls) {
  let resultado = await verificar(url);
  if (resultado.transitorio) {
    await esperar(SEGUNDA_TENTATIVA_MS);
    resultado = await verificar(url);
  }
  const { tipo, status, destino } = resultado;
  if (tipo === "ok") {
    console.log(`ok     ${status}  ${url}`);
    continue;
  }
  const alvo = destino ? `${url} → ${destino}` : url;
  console.log(`${tipo.padEnd(6)} ${status}  ${alvo}  (${projects.join(", ")})`);
  failures.push({ url, tipo, status, destino, projects });
}

console.log(
  `\n${urls.size} links verificados, ${failures.length} com problema.`,
);
if (failures.length > 0) process.exit(1);
