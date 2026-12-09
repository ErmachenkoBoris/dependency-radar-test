import { versionExample } from "./version-example"
import { minimumPeerVersion } from "./peer-version"
import { Result } from "../scan/scan"
import { PackageReport } from "./aggregate"

export interface Scope {
  groups: string[]
  projects: string[]
  excludedGroups: string[]
  excludedProjects: string[]
  projectLinks?: Record<string, string>
}

export interface RunInfo {
  number: string
  url?: string
  scope: Scope
  dependencies: string[]
  artifact: string
}

const percentFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 })
function share(count: number, total: number) {
  return total ? percentFormat.format(100 * count / total) + "%" : "—"
}

function labels(values: string[], links?: Record<string, string>) {
  // Selectors and package names are validated identifiers, paths or numeric IDs.
  if (!values.length) return "—"
  return values.map(value => {
    const label = "`" + value + "`"
    const url = links?.[value]
    return url ? "[" + label + "](<" + url + ">)" : label
  }).join(", ")
}

export function runSummary(run: RunInfo, results: Result[], packages: PackageReport[]) {
  const total = results.length
  const partial = results.filter(r => r.errors.length).length
  const lines = [
    "# 🔎 Версии зависимостей в проектах", "",
    "Отчёт показывает, в скольких проектах объявлена каждая выбранная зависимость и какие мажоры указаны в `package.json`. " +
    "По нему можно сравнить версии одной зависимости в разных проектах.", "",
    "## ⚙️ Параметры запуска", "",
    "| Параметр | Значение |", "|---|---|",
    "| Группы и подгруппы | " + labels(run.scope.groups) + " |",
    "| Отдельные проекты | " + labels(run.scope.projects, run.scope.projectLinks) + " |",
    "| Исключённые группы | " + labels(run.scope.excludedGroups) + " |",
    "| Исключённые проекты | " + labels(run.scope.excludedProjects, run.scope.projectLinks) + " |",
    "| Искомые зависимости | " + labels(run.dependencies) + " |", "",
    "## 📊 Сколько проектов используют каждую зависимость", "",
    "Всего проектов — **" + total + "**.", "",
    "| Зависимость | Проектов с зависимостью | Доля от всех выбранных (из " + total + ") |", "|---|---:|---:|"
  ]
  for (const pkg of packages) {
    lines.push("| " + labels([pkg.name]) + " | " + pkg.found.size + " | " + share(pkg.found.size, total) + " |")
  }
  if (!total) lines.push("", "После применения фильтров доступных активных проектов нет.")
  if (partial) lines.push("", "**Неполные данные.** Ошибки чтения в " + partial + " из " + total + " проектов. Учтены только прочитанные объявления.")
  lines.push("", "## 🧩 Распределение по мажорам", "",
    "Доля мажора считается среди всех проектов, где найдена зависимость в любой секции, включая `peerDependencies`. Мажор берётся из `dependencies`, " +
    "`devDependencies` или `optionalDependencies`. В монорепозитории могут встретиться сразу несколько мажоров.")
  for (const pkg of packages) {
    lines.push("", "### " + labels([pkg.name]), "")
    if (!pkg.found.size) {
      lines.push(total ? "В прочитанных манифестах совпадений нет." : "Нет проектов для проверки.")
      continue
    }
    if (pkg.majors.size) {
      lines.push("| Мажор | Проектов | Доля среди проектов с зависимостью (из " + pkg.found.size + ") |", "|---:|---:|---:|")
      for (const [major, ids] of [...pkg.majors].sort(([a, x], [b, y]) => y.size - x.size || b - a)) {
        lines.push("| " + major + " | " + ids.size + " | " + share(ids.size, pkg.found.size) + " |")
      }
    } else {
      lines.push("Однозначных мажоров в основных секциях не найдено.")
    }
    if (pkg.unknown.size) {
      const counted = new Set<number>()
      for (const ids of pkg.majors.values()) {
        for (const id of ids) if (pkg.unknown.has(id)) counted.add(id)
      }
      lines.push("", "Проектов, где хотя бы одна запись в `package.json` не указывает на конкретный мажор, — **" +
        pkg.unknown.size + "**." + (pkg.majors.size ? " Из них уже учтено в таблице по другим записям — **" + counted.size + "**." : ""))
      const projectId = counted.values().next().value
      if (projectId !== undefined) {
        const example = versionExample(pkg, projectId)
        if (example) lines.push("", example)
      }
    }
    if (pkg.peerOnlyCount) {
      lines.push("", "#### 🤝 Только в `peerDependencies`", "",
        "Проектов с зависимостью — **" + pkg.found.size + "**. Из них **" + pkg.peerOnlyCount +
        "** объявляют его исключительно как peer во всех манифестах. Учитываются полностью проверенные проекты.", "",
        "| Требование из package.json | Минимальная версия | Проектов с таким требованием | Доля среди проектов только с peer (из " + pkg.peerOnlyCount + ") |",
        "|---|---|---:|---:|")
      const rows = [...pkg.peerRequirements].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "en"))
      for (const [spec, count] of rows) {
        const label = spec === "*" ? "`*` (любой мажор)" : "`" + spec.replace(/\|/g, "\\|") + "`"
        lines.push("| " + label + " | " + minimumPeerVersion(spec) + " | " + count + " | " + share(count, pkg.peerOnlyCount) + " |")
      }
    }
  }
  lines.push("", "[Список проектов и ссылки на package.json](" + run.artifact + ")")
  if (run.url) lines.push("", "[Прогон №" + run.number + "](" + run.url + ")")
  return lines.join("\n") + "\n"
}
