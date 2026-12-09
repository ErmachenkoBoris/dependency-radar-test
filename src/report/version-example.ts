import { Entry, PackageReport } from "./aggregate"

function declaration({ hit }: Entry) {
  // URLs, file paths and other opaque specs may contain credentials.
  const safe = hit.spec.length <= 256 && /^(?:(?:catalog|workspace):)?[a-z0-9.*+~^<>=|_ -]*$/i.test(hit.spec)
  const label = safe && hit.spec ? "`" + hit.spec + "`" : "запись в манифесте"
  return "[" + label + "](<" + hit.fileUrl + ">)"
}

export function versionExample(pkg: PackageReport, projectId: number) {
  let known: Entry | undefined
  let unknown: Entry | undefined
  for (const entry of pkg.entries) {
    if (entry.result.project.id !== projectId || entry.hit.section === "peerDependencies") continue
    if (entry.hit.major === null) unknown ??= entry
    else known ??= entry
    if (known && unknown) {
      return "Например, проект `" + known.result.project.fullName + "` учтён в строке мажора " + known.hit.major +
        " по объявлению " + declaration(known) + ". У той же зависимости в этом проекте есть ещё одно объявление — " +
        declaration(unknown) + ". По нему радар не определил мажор."
    }
  }
}
