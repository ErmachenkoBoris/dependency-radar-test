const test = require("node:test")
const assert = require("node:assert/strict")
const { aggregate } = require("../dist/report/aggregate")
const { runSummary } = require("../dist/report/run")

test("peer-only is determined across all manifests of a fully scanned project", () => {
  const peer = major => ({ name: "ui", path: "lib/package.json", section: "peerDependencies", spec: major === null ? "*" : "^" + major, major })
  const dev = { ...peer(null), path: "app/package.json", section: "devDependencies" }
  const projects = [[peer(0), peer(0), peer(2)], [peer(null)], [dev, peer(2)], [peer(3)]]
  const results = projects.map((hits, id) => ({ project: { id }, hits, errors: id === 3 ? ["read error"] : [] }))
  const packages = aggregate(["ui"], results)
  const [pkg] = packages
  assert.equal(pkg.found.size, 4)
  assert.equal(pkg.peerOnlyCount, 2)
  assert.deepEqual([...pkg.peerRequirements], [["^0", 1], ["^2", 1], ["*", 1]])
  const scope = {groups:["team"],projects:[],excludedGroups:[],excludedProjects:[]}
  const run = {number:"1",scope,dependencies:["ui"],artifact:"projects.md"}
  const md = runSummary(run, results, packages)
  assert.match(md, /#### Только в `peerDependencies`/)
  assert.match(md, /\| `\^0` \| 1 \| 50% \|/)
  assert.match(md, /\| `\*` \(любой мажор\) \| 1 \| 50% \|/)
  const mixed = results.slice(2)
  assert.doesNotMatch(runSummary(run, mixed, aggregate(["ui"], mixed)), /#### Только в/)
})
