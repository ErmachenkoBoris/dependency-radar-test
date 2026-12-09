const test = require("node:test")
const assert = require("node:assert/strict")
const { aggregate } = require("../dist/report/aggregate")
const { runSummary } = require("../dist/report/run")

test("пример связывает реальные объявления одной зависимости в одном проекте", () => {
  const declaration = (name, spec, major, fileUrl, section = "dependencies") =>
    ({ name, spec, major, fileUrl, section })
  const known = declaration("theme", "~9.1", 9, "https://example.test/a")
  const unknown = declaration("theme", "workspace:*", null, "https://example.test/b")
  const project = (id, hits) => ({ project: { id, fullName: "ui/site-" + id }, hits, errors: [] })
  const names = ["theme", "tools"]
  const render = results => runSummary({ scope: {groups:[], projects:[], excludedGroups:[], excludedProjects:[]},
    dependencies: names, artifact: "details.md" }, results, aggregate(names, results))
  const separate = [project(1, [known]), project(2, [unknown, {...known, name:"tools"}, {...known, section:"peerDependencies"}])]
  assert.doesNotMatch(render(separate), /Например, проект/)
  const mixed = render([...separate, project(3, [unknown, known]), project(4, [known, unknown])])
  assert.match(mixed, /проект `ui\/site-3` учтён в строке мажора 9/)
  assert.match(mixed, /\[`~9\.1`\]\(<https:\/\/example.test\/a>\)/)
  assert.match(mixed, /\[`workspace:\*`\]\(<https:\/\/example.test\/b>\)/)
  assert.equal(mixed.match(/Например, проект/g).length, 1)
  assert.doesNotMatch(render([project(3, [known, {...unknown, spec:"https://user:secret@example.test"}])]), /secret/)
})

test("подробный отчёт сохраняет номер версии и скрывает полномочия из ссылки", () => {
  const { details } = require("../dist/report/markdown")
  const hits = ["catalog:frontend", "^5.1", "https://example.test/lib?token=sample-secret"].map(spec =>
    ({ name: "theme", path: "package.json", section: "dependencies", major: null, spec, fileUrl: "https://example.test/file" }))
  const results = [{ project: { id: 1, fullName: "app/web", webUrl: "https://example.test/project" }, errors: [], hits }]
  const report = details("проверка", results, aggregate(["theme"], results))
  assert.match(report, /catalog:frontend/)
  assert.match(report, /\^5\.1/)
  assert.doesNotMatch(report, /sample-secret/)
})
