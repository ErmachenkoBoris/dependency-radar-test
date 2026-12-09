import { mkdirSync, writeFileSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { packageNames, required } from "../../src/config"
import { scanRepositories } from "../../src/scan/scan"
import { aggregate } from "../../src/report/aggregate"
import { details } from "../../src/report/markdown"
import { runSummary } from "../../src/report/run"
import { selection, selectProjects } from "./selection"
import { githubSource } from "./source"

async function main() {
  const scope = selection(process.env)
  const names = packageNames(required("DEPENDENCIES"))
  const repos = await selectProjects(scope)
  const scratch = await mkdtemp(join(tmpdir(), "dependency-radar-github-"))
  try {
    console.log("Публичных активных репозиториев: " + repos.length)
    const results = await scanRepositories(githubSource(scratch), repos, names)
    const packages = aggregate(names, results)
    const runUrl = process.env.GITHUB_ACTIONS ? required("GITHUB_SERVER_URL") + "/" +
      required("GITHUB_REPOSITORY") + "/actions/runs/" + required("GITHUB_RUN_ID") : undefined
    const projectLinks = Object.fromEntries([...scope.projects, ...scope.excludedProjects]
      .map(path => [path, "https://github.com/" + path]))
    const markdown = runSummary({ scope: { ...scope, projectLinks }, number: process.env.GITHUB_RUN_NUMBER || "",
      dependencies: names, artifact: "projects.md", url: runUrl }, results, packages)
    mkdirSync("testing/github/report", { recursive: true })
    writeFileSync("testing/github/report/summary.md", markdown)
    writeFileSync("testing/github/report/projects.md", details("публичные проекты · " + (process.env.GITHUB_RUN_NUMBER || "локальный прогон"), results, packages))
    console.log(markdown)
    if (results.some(r => r.errors.length)) process.exitCode = 1
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
