import { Scope } from "../../src/report/run"
import { Repository } from "../../src/scan/source"
import { publicProject, publicProjects } from "./source"

function selectors(value: string | undefined, repo = false) {
  if (!value?.trim()) return []
  const parts = value.split(",").map(item => item.trim().toLowerCase())
  const pattern = repo ? /^[a-z0-9-]+\/[a-z0-9_.-]+$/ : /^[a-z0-9-]+$/
  if (parts.some(s => !pattern.test(s) || /\/(?:\.|\.\.)$/.test(s))) throw new Error("Проверьте имена владельцев и пути в формате владелец/репозиторий")
  return [...new Set(parts)]
}

export function selection(env: Record<string, string | undefined>): Scope {
  const groups = selectors(env.GITHUB_OWNER)
  const projects = selectors(env.RADAR_PROJECTS, true)
  if (!groups.length && !projects.length) groups.push(...selectors(env.GITHUB_REPOSITORY_OWNER))
  if (!groups.length && !projects.length) throw new Error("Укажите владельца или репозитории")
  return { groups, projects, excludedGroups: selectors(env.RADAR_EXCLUDE_OWNERS),
    excludedProjects: selectors(env.RADAR_EXCLUDE_PROJECTS, true) }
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
