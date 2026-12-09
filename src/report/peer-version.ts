import { compare, Range } from "semver"
import { boundaryVersions } from "../scan/version"

export function minimumPeerVersion(spec: string): string {
  try {
    let earliest: string | undefined
    for (const clause of new Range(spec).set) {
      const range = new Range(clause.map(c => c.value).join(" "))
      for (const version of boundaryVersions(clause)) {
        if (version.length > 256 || !range.test(version)) continue
        if (clause.every(c => !c.value || c.operator.startsWith("<"))) return "Не задана"
        if (!earliest || compare(version, earliest) < 0) earliest = version
      }
    }
    return earliest ?? "Нет допустимой версии"
  } catch {
    return "Не определена"
  }
}
