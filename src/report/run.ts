import { Result } from "../scan/scan"
import { PackageReport } from "./aggregate"

export interface Scope {
  groups: string[]
  projects: string[]
  excludedGroups: string[]
  excludedProjects: string[]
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

function labels(values: string[]) {
  // Selectors and package names are validated identifiers, paths or numeric IDs.
  return values.length ? values.map(value => "`" + value + "`").join(", ") : "—"
}

export function runSummary(run: RunInfo, results: Result[], packages: PackageReport[]) {
  const total = results.length
  const partial = results.filter(r => r.errors.length).length
  const lines = [
    "# Какие версии npm-пакетов используют проекты?", "",
    "Dependency Radar проверяет объявления в `package.json`, чтобы найти проекты для обновления.", "",
    "## Параметры запуска", "",
    "| Параметр | Значение |", "|---|---|",
    "| Группы и подгруппы | " + labels(run.scope.groups) + " |",
    "| Отдельные проекты | " + labels(run.scope.projects) + " |",
    "| Исключённые группы | " + labels(run.scope.excludedGroups) + " |",
    "| Исключённые проекты | " + labels(run.scope.excludedProjects) + " |",
    "| Искомые пакеты | " + labels(run.dependencies) + " |", "",
    "## В каких проектах нашли пакеты", "",
    "Проектов для проверки — **" + total + "** после исключений. В эту выборку входят и проекты без искомого пакета.", "",
    "| Пакет | Проектов с объявлением | Доля от всех выбранных (из " + total + ") |", "|---|---:|---:|"
  ]
  for (const pkg of packages) {
    lines.push("| " + labels([pkg.name]) + " | " + pkg.found.size + " | " + share(pkg.found.size, total) + " |")
  }
  if (!total) lines.push("", "После применения фильтров доступных активных проектов нет.")
  if (partial) lines.push("", "**Неполные данные.** Ошибки чтения в " + partial + " из " + total + " проектов. Учтены только прочитанные объявления.")
  lines.push("", "## Распределение по мажорам", "",
    "Доля мажора считается среди всех проектов, где найден пакет в любой секции, включая `peerDependencies`. Мажор берётся из `dependencies`, " +
    "`devDependencies` или `optionalDependencies`. В монорепозитории могут встретиться сразу несколько мажоров.")
  for (const pkg of packages) {
    lines.push("", "### " + labels([pkg.name]), "")
    if (!pkg.found.size) {
      lines.push(total ? "В прочитанных манифестах совпадений нет." : "Нет проектов для проверки.")
      continue
    }
    if (pkg.majors.size) {
      lines.push("| Мажор | Проектов | Доля среди проектов с пакетом (из " + pkg.found.size + ") |", "|---:|---:|---:|")
      for (const [major, ids] of [...pkg.majors].sort(([a, x], [b, y]) => y.size - x.size || b - a)) {
        lines.push("| " + major + " | " + ids.size + " | " + share(ids.size, pkg.found.size) + " |")
      }
    } else {
      lines.push("Однозначных мажоров в основных секциях не найдено.")
    }
    if (pkg.unknown.size) lines.push("", "Проектов с неоднозначной версией в основных секциях: " + pkg.unknown.size + ".")
    if (pkg.peerOnlyCount) {
      lines.push("", "#### Только в `peerDependencies`", "",
        "Проектов с пакетом — **" + pkg.found.size + "**. Из них **" + pkg.peerOnlyCount +
        "** объявляют его исключительно как peer во всех манифестах. Учитываются полностью проверенные проекты.", "",
        "| Запись в peerDependencies | Проектов с таким требованием | Доля среди проектов только с peer (из " + pkg.peerOnlyCount + ") |",
        "|---|---:|---:|")
      const rows = [...pkg.peerRequirements].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "en"))
      for (const [spec, count] of rows) {
        const label = spec === "*" ? "`*` (любой мажор)" : "`" + spec.replace(/\|/g, "\\|") + "`"
        lines.push("| " + label + " | " + count + " | " + share(count, pkg.peerOnlyCount) + " |")
      }
    }
  }
  lines.push("", "[Список проектов и ссылки на package.json](" + run.artifact + ")")
  if (run.url) lines.push("", "[Прогон №" + run.number + "](" + run.url + ")")
  return lines.join("\n") + "\n"
}
