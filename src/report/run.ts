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
  const found = packages.filter(p => p.found.size).length
  const lines = [
    "# Dependency Radar · " + (run.number ? "Прогон №" + run.number : "Локальный прогон"), "",
    "Пакеты с совпадениями: **" + found + " из " + packages.length + "**. " +
      "Проектов в выборке: **" + total + "**. Полностью проверено: **" + (total - partial) + "**. С ошибками: **" + partial + "**.", "",
    ...(run.url ? ["[Открыть запуск CI](" + run.url + ")", ""] : []),
    "[Проекты, манифесты и ошибки](" + run.artifact + ")", "",
    "## Область поиска", "",
    "| Параметр | Значение |", "|---|---|",
    "| Группы и их подгруппы | " + labels(run.scope.groups) + " |",
    "| Отдельные проекты | " + labels(run.scope.projects) + " |",
    "| Исключённые группы и их подгруппы | " + labels(run.scope.excludedGroups) + " |",
    "| Исключённые проекты | " + labels(run.scope.excludedProjects) + " |",
    "| Искомые npm-пакеты | " + labels(run.dependencies) + " |", "",
    "## Распространённость зависимостей", "",
    "| Зависимость | Проектов с пакетом | Доля от всех " + total + " проектов выборки |", "|---|---:|---:|"
  ]
  for (const pkg of packages) {
    lines.push("| " + labels([pkg.name]) + " | " + pkg.found.size + " | " + share(pkg.found.size, total) + " |")
  }
  if (!total) lines.push("", "После применения фильтров доступных активных проектов нет.")
  if (partial) lines.push("", "В проектах с ошибками учтены только подтверждённые находки. Фактический охват может быть выше.")
  lines.push("", "## Распределение по мажорам", "",
    "**Проекты с пакетом.** Проект входит в общее число для пакета, если объявил его хотя бы в одной из секций " +
    "`dependencies`, `devDependencies`, `optionalDependencies` или `peerDependencies`. Это число служит знаменателем для каждой строки мажора.", "",
    "**Проекты с конкретным мажором.** Для строки мажора радар берёт однозначные версии из `dependencies`, " +
    "`devDependencies` и `optionalDependencies`. Запись в `peerDependencies` описывает требование совместимости. " +
    "Если пакет указан только там, проект входит только в знаменатель. То же правило действует, если все объявления пакета " +
    "в остальных секциях имеют неоднозначный мажор. Проект с двумя определёнными мажорами входит в обе строки.")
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
    if (pkg.unknown.size || pkg.peers.size) {
      lines.push("", "Проектов с неоднозначной версией в основных секциях: " + pkg.unknown.size +
        ". С объявлением в `peerDependencies`: " + pkg.peers.size + ".")
    }
  }
  return lines.join("\n") + "\n"
}
