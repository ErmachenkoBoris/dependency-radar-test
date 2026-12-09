import { compare, minVersion, Range, satisfies } from "semver"

export function minimumPeerVersion(spec: string): string {
  try {
    let earliest: string | undefined
    // semver 7.0.0 combines lower bounds across OR branches in minVersion.
    // Evaluate the alternatives independently before choosing the earliest.
    for (const clause of new Range(spec).set) {
      const expression = clause.map(c => c.value).join(" ")
      const min = minVersion(expression)
      const candidates = min ? [min.version] : []
      for (const c of clause) {
        if (c.value && c.semver.prerelease.length) {
          if (c.operator === ">") candidates.push(c.semver.version + ".0")
          candidates.push(c.semver.version, c.semver.version.split("-")[0] + "-0")
        }
      }
      for (const version of candidates) {
        if (!satisfies(version, expression)) continue
        if (clause.every(c => !c.value || c.operator.startsWith("<"))) return "Не задана"
        if (!earliest || compare(version, earliest) < 0) earliest = version
      }
    }
    return earliest ?? "Нет допустимой версии"
  } catch {
    return "Не определена"
  }
}
