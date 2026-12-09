import { Range } from "semver"

// Within an AND clause, the first admitted version and each possible major
// transition occur at a comparator boundary or its immediate successor.
export function boundaryVersions(clause: Range["set"][number]) {
  const candidates = new Set(["0.0.0", "1.0.0"])
  for (const comparator of clause) {
    if (!comparator.value) continue // The wildcard has no version.
    const v = comparator.semver
    const base = v.major + "." + v.minor + "." + v.patch
    candidates.add(v.version)
    candidates.add(base)
    if (v.major < Number.MAX_SAFE_INTEGER) candidates.add((v.major + 1) + ".0.0")
    if (comparator.operator === ">") {
      if (v.prerelease.length) candidates.add(v.version + ".0")
      else if (v.patch < Number.MAX_SAFE_INTEGER) candidates.add(v.major + "." + v.minor + "." + (v.patch + 1))
      else if (v.minor < Number.MAX_SAFE_INTEGER) candidates.add(v.major + "." + (v.minor + 1) + ".0")
    }
    if (v.prerelease.length) candidates.add(base + "-0")
  }
  return candidates
}

export function singleMajor(spec: string): number | null {
  if (spec.length > 256 || !spec.trim()) return null
  try {
    const range = new Range(spec)

    let major: number | null = null
    for (const candidate of new Set(range.set.flatMap(clause => [...boundaryVersions(clause)]))) {
      if (candidate.length > 256 || !range.test(candidate)) continue
      const current = Number(candidate.split(".", 1)[0])
      if (major !== null && major !== current) return null
      major = current
    }
    return major
  } catch {
    return null
  }
}
