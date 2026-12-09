import { pagePath, selectorList } from "../../src/scan/selectors"
import { Scope } from "../../src/report/run"
import { Repository } from "../../src/scan/source"
import { publicProject, publicProjects } from "./source"

const site = new URL("https://github.com")
function projectPath(value: string) {
  const path = pagePath(value, site, "Укажите ссылку на проект GitHub").toLowerCase()
  if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/.test(path) || /\/(?:\.|\.)$/.test(path)) {
    throw new Error("Скопируйте ссылку с главной страницы проекта GitHub")
  }
  return path
}

function groupPath(value: string) {
  const path = pagePath(value, site, "Укажите ссылку на группу GitHub").toLowerCase()
    .replace(/^orgs\/([a-z0-9-]+)(?:\/repositories)?$/, "$1")
  if (!/^[a-z0-9-]+$/.test(path)) throw new Error("Скопируйте ссылку на страницу группы GitHub")
  return path
}

export function selection(env: Record<string, string | undefined>): Scope {
  const groups = selectorList(env.GITHUB_OWNER, groupPath)
  const projects = selectorList(env.RADAR_PROJECTS, projectPath)
  if (!groups.length && !projects.length) groups.push(...selectorList(env.GITHUB_REPOSITORY_OWNER, groupPath))
  if (!groups.length && !projects.length) throw new Error("Укажите ссылку на группу или проект")
  return { groups, projects, excludedGroups: selectorList(env.RADAR_EXCLUDE_OWNERS, groupPath),
    excludedProjects: selectorList(env.RADAR_EXCLUDE_PROJECTS, projectPath) }
}

export async function selectProjects(scope: Scope) {
  const repos = new Map<number, Repository>()
  const groups = new Set(scope.excludedGroups)
  const exclusions = new Set(scope.excludedProjects)
  const allowed = (path: string) => !exclusions.has(path) && !groups.has(path.split("/")[0])
  for (const owner of scope.groups) {
    if (groups.has(owner)) continue
    for (const repo of await publicProjects(owner)) {
      if (allowed(repo.fullName.toLowerCase())) repos.set(repo.id, repo)
    }
  }
  const listed = new Set([...repos.values()].map(repo => repo.fullName.toLowerCase()))
  for (const path of scope.projects) {
    if (!allowed(path) || listed.has(path)) continue
    const repo = await publicProject(path)
    if (repo && allowed(repo.fullName.toLowerCase())) repos.set(repo.id, repo)
  }
  return [...repos.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, "en"))
}
