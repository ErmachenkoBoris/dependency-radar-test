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
  peerOnlyMajors: Map<number | null, number>
  absent: number
}

export function aggregate(names: string[], results: Result[]) {
  const packages = names.map((name): PackageReport => ({
    name, found: new Set(), majors: new Map(), entries: [], unknown: new Set(), peers: new Set(),
    peerOnlyCount: 0, peerOnlyMajors: new Map(), absent: 0
  }))
  const byName = new Map(packages.map(p => [p.name, p]))
  for (const result of results) {
    const id = result.project.id
    const declared = new Set<string>()
    const regular = new Set<string>()
    const peerMajors = new Map<string, Set<number | null>>()
    for (const hit of result.hits) {
      const pkg = byName.get(hit.name)!
      declared.add(hit.name)
      pkg.found.add(id)
      pkg.entries.push({ result, hit })
      if (hit.section === "peerDependencies") {
        pkg.peers.add(id)
        const majors = peerMajors.get(hit.name) ?? new Set<number | null>()
        majors.add(hit.major)
        peerMajors.set(hit.name, majors)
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
      for (const [name, majors] of peerMajors) {
        if (regular.has(name)) continue
        const pkg = byName.get(name)!
        pkg.peerOnlyCount++
        for (const major of majors) pkg.peerOnlyMajors.set(major, (pkg.peerOnlyMajors.get(major) ?? 0) + 1)
      }
      for (const pkg of packages) if (!declared.has(pkg.name)) pkg.absent++
    }
  }
  return packages.sort((a, b) => b.found.size - a.found.size || a.name.localeCompare(b.name, "en"))
}
