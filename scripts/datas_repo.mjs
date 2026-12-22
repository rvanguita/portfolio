// Mostra as datas reais de um repositório, para preencher `periodo` e `atualizadoEm`.
//
//   node scripts/datas_repo.mjs rvanguita/lake-fastf1 [outro/repo …]
//
// Só lê e imprime. `atualizadoEm` é a data do último commit, qualquer que seja. O fim
// do `periodo` quem escolhe é quem escreve a ficha: conta o trabalho no projeto, e um
// script não distingue isso da troca de uma licença.
//
// Repositório privado ou inexistente reprova: o projeto só entra no site público.
// Usa a API sem credencial, que permite 60 consultas por hora; GITHUB_TOKEN, se
// existir no ambiente, aumenta o limite.

const repos = process.argv.slice(2);
if (repos.length === 0 || repos.some((r) => !/^[\w.-]+\/[\w.-]+$/.test(r))) {
  console.error("Uso: node scripts/datas_repo.mjs <dono/repositório> […]");
  process.exit(2);
}

const headers = { accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN)
  headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(caminho) {
  const resposta = await fetch(`https://api.github.com/repos/${caminho}`, {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (resposta.status === 404)
    throw new Error("não é público, ou não existe. Fora do site até ser.");
  if (!resposta.ok) throw new Error(`o GitHub respondeu ${resposta.status}`);
  return resposta.json();
}

const dia = (iso) => iso.slice(0, 10);
const inicios = [];
const ultimos = [];
let falhas = 0;

const lidos = await Promise.allSettled(
  repos.map(async (nome) => {
    const repo = await api(nome);
    if (repo.private)
      throw new Error("é privado. Fora do site até ser público.");
    return { repo, commits: await api(`${nome}/commits?per_page=12`) };
  }),
);

for (const [i, lido] of lidos.entries()) {
  if (lido.status === "rejected") {
    falhas += 1;
    console.error(`✗ ${repos[i]}: ${lido.reason.message}`);
    continue;
  }
  const { repo, commits } = lido.value;
  console.log(`\n${repo.full_name}`);
  console.log(`  criado em    ${dia(repo.created_at)}`);
  console.log(`  último push  ${dia(repo.pushed_at)}`);
  console.log(`  últimos commits na ${repo.default_branch}:`);
  for (const { commit } of commits)
    console.log(
      `    ${dia(commit.committer.date)}  ${commit.message.split("\n")[0]}`,
    );
  inicios.push(repo.created_at.slice(0, 4));
  ultimos.push(dia(commits[0].commit.committer.date));
}

if (ultimos.length > 0) {
  console.log(`\natualizadoEm: "${ultimos.toSorted().at(-1)}"`);
  console.log(
    `periodo: começa em ${inicios.toSorted()[0]} e vai até o ano do último commit de trabalho.`,
  );
  console.log("         Commit só de licença ou de README não conta.");
}
process.exit(falhas > 0 ? 1 : 0);
