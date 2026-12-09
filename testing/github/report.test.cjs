const test = require("node:test")
const assert = require("node:assert/strict")
const { aggregate } = require("./.build/src/report/aggregate")
const { runSummary } = require("./.build/src/report/run")
const { selection, selectProjects } = require("./.build/testing/github/selection")

test("разные знаменатели, порядок и повторные объявления", () => {
  const hit = (name, major, section = "dependencies") => ({ name, major, section, spec: major === null ? "*" : String(major) })
  const results = [
    [hit("z", 1), hit("z", 1), hit("z", 2), hit("a", null, "peerDependencies")],
    [hit("z", 1)], [hit("z", null)], []
  ].map((hits, i) => ({ project: { id: i }, hits, errors: [] }))
  const names = ["a", "missing", "z"]
  const packages = aggregate(names, results)
  const scope = selection({ RADAR_PROJECTS: "owner/repo" })
  const report = runSummary({ scope, number: "7", dependencies: names, artifact: "projects.md" }, results, packages)
  assert.deepEqual(packages.map(p => p.name), ["z", "a", "missing"])
  assert.match(report, /\| `z` \| 3 \| 75% \|/)
  assert.match(report, /\| 1 \| 2 \| 66,67% \|\n\| 2 \| 1 \| 33,33% \|/)
  assert.match(report, /\| `a` \| 1 \| 25% \|/)
  assert.doesNotMatch(runSummary({scope, number:"8", dependencies:names, artifact:"projects.md"}, [], aggregate(names, [])), /NaN|Infinity/)
})

test("объединение владельцев и репозиториев и приоритет исключений", async t => {
  const repo = (id, name) => ({ id, full_name: name, private: false, archived: false, default_branch: "main" })
  const calls = []
  t.mock.method(global, "fetch", async url => {
    calls.push(url)
    return { ok: true, json: async () => url.includes("/users/") ?
      [repo(1,"a/one"),repo(2,"a/excluded")] : repo(3,"c/three") }
  })
  const scope = selection({ GITHUB_OWNER: "a,B", RADAR_PROJECTS: "a/one,b/two,c/three",
    RADAR_EXCLUDE_OWNERS: "b", RADAR_EXCLUDE_PROJECTS: "A/excluded" })
  assert.deepEqual((await selectProjects(scope)).map(p => p.fullName), ["a/one", "c/three"])
  assert.equal(calls.length, 2)
  assert.deepEqual(selection({ RADAR_PROJECTS: "a/one", GITHUB_REPOSITORY_OWNER: "other" }).groups, [])
})

test("явно указанный репозиторий того же владельца проверяется даже при отсутствии в списке", async t => {
  t.mock.method(global, "fetch", async url => url.includes("/users/") ?
    { ok: true, json: async () => [] } :
    { ok: false, status: 404, headers: new Headers(), json: async () => ({ message: "Not Found" }) })
  await assert.rejects(selectProjects(selection({ GITHUB_OWNER: "a", RADAR_PROJECTS: "a/missing" })), /\/repos\/a\/missing.*404/)
})
