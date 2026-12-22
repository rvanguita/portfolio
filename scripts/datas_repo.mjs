// Mostra as datas reais de um repositório, para preencher `periodo` e `atualizadoEm`.
//
//   node scripts/datas_repo.mjs rvanguita/lake-fastf1 [outro/repo …]
//
// Só lê e imprime: quem escolhe a data é quem escreve a ficha. `atualizadoEm` é o
// último commit que mudou o trabalho, e um script não distingue isso de um merge ou
// da troca de uma licença.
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
const anos = [];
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
  anos.push(
    repo.created_at.slice(0, 4),
    commits[0].commit.committer.date.slice(0, 4),
  );
}

if (anos.length > 0) {
  const [inicio, fim] = [anos.toSorted()[0], anos.toSorted().at(-1)];
  const periodo = inicio === fim ? inicio : `${inicio}–${fim.slice(2)}`;
  console.log(`\nperiodo: "${periodo}"`);
  console.log("atualizadoEm: o último commit acima que mudou o trabalho");
}
process.exit(falhas > 0 ? 1 : 0);
