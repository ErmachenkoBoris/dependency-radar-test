import { Hit, Result } from "../scan/scan"

export interface Entry { hit: Hit; result: Result }
export interface PackageReport {
  name: string
  found: Set<number>
  majors: Map<number, Set<number>>
  entries: Entry[]
  unknown: Set<number>
  peers: Set<number>
  peerOnlyCount: number
  peerRequirements: Map<string, number>
  absent: number
}

export function aggregate(names: string[], results: Result[]) {
  const packages = names.map((name): PackageReport => ({
    name, found: new Set(), majors: new Map(), entries: [], unknown: new Set(), peers: new Set(),
    peerOnlyCount: 0, peerRequirements: new Map(), absent: 0
  }))
  const byName = new Map(packages.map(p => [p.name, p]))
  for (const result of results) {
    const id = result.project.id
    const declared = new Set<string>()
    const regular = new Set<string>()
    const requirements = new Map<string, Set<string>>()
    for (const hit of result.hits) {
      const pkg = byName.get(hit.name)!
      declared.add(hit.name)
      pkg.found.add(id)
      pkg.entries.push({ result, hit })
      if (hit.section === "peerDependencies") {
        pkg.peers.add(id)
        const specs = requirements.get(hit.name) ?? new Set<string>()
        specs.add(hit.spec.length <= 256 && /^[a-z0-9.*+~^<>=|_ -]+$/i.test(hit.spec) ? hit.spec : "см. манифест")
        requirements.set(hit.name, specs)
        continue
      }
      regular.add(hit.name)
      if (hit.major === null) {
        pkg.unknown.add(id)
      } else {
        const ids = pkg.majors.get(hit.major) ?? new Set<number>()
        ids.add(id)
        pkg.majors.set(hit.major, ids)
      }
    }
    if (!result.errors.length) {
      for (const [name, specs] of requirements) {
        if (regular.has(name)) continue
        const pkg = byName.get(name)!
        pkg.peerOnlyCount++
        for (const spec of specs) pkg.peerRequirements.set(spec, (pkg.peerRequirements.get(spec) ?? 0) + 1)
      }
      for (const pkg of packages) if (!declared.has(pkg.name)) pkg.absent++
    }
  }
  return packages.sort((a, b) => b.found.size - a.found.size || a.name.localeCompare(b.name, "en"))
}
