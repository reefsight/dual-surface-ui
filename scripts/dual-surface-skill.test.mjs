import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const helper = fileURLToPath(new URL("../skills/dual-surface-ui/scripts/inspect.mjs", import.meta.url));
const installer = fileURLToPath(new URL("./install-dual-surface-skill.mjs", import.meta.url));
const base = JSON.parse(readFileSync(new URL("../fixtures/contracts/valid/minimal-snapshot.json", import.meta.url)));
const demo = {
  revision: "0",
  nodes: [
    { id: "confirm-identity", role: "checkbox", state: { checked: true } },
    { id: "accept-terms", role: "checkbox", state: { checked: false } },
  ],
};
function control(id, checked) {
  return { id, role: "checkbox", name: "Shared", state: { checked }, actions: [] };
}
function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), "dual surface test "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function run(script, ...args) {
    return spawnSync(process.execPath, [script, ...args], {
      cwd: dir, encoding: "utf8", env: { ...process.env, CODEX_HOME: dir },
    });
  }
  function inspect(...inputs) {
    const paths = inputs.map((value, i) => {
      const path = join(dir, "private file " + i + ".json");
      writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
      return path;
    });
    return run(helper, ...paths);
  }
  return { dir, run, inspect };
}

function output(result) {
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("reads real SDK fixture and both Playground copy formats without fetching anything", (t) => {
  const { inspect } = workspace(t);
  assert.deepEqual(output(inspect(base)).nodes, []);
  const snapshot = structuredClone(demo);
  snapshot.nodes[1].name = "private-label";
  assert.deepEqual(output(inspect(snapshot)), output(inspect(demo)));
  snapshot.nodes[1].state.checked = true;
  snapshot.revision = "1";
  const diff = output(inspect(demo, snapshot));
  assert.equal(diff.beforeRevision, "0");
  assert.equal(diff.revision, "1");
  assert.equal(diff.sameSession, "unverified");
  assert.equal(diff.nodes[1].checked, true);
  assert.deepEqual(diff.changes, [{ before: { index: 2, sampleControl: "accept-terms", checked: false },
    afterIndex: 2, fields: ["checked"] }]);
});

test("matches IDs across reorder, treats missing checked as unknown and compares even at equal revisions", (t) => {
  const { inspect } = workspace(t);
  const a = control("a", true);
  const b = control("b", false);
  const before = { ...base, nodes: [a, b] };
  const reordered = output(inspect(before, { ...base, nodes: [b, a] }));
  assert.deepEqual(reordered.changes, []);
  assert.deepEqual(reordered.positionChanges, [
    { beforeIndex: 1, afterIndex: 2 }, { beforeIndex: 2, afterIndex: 1 },
  ]);
  const result = output(inspect(before, { ...base, nodes: [b, control("a")] }));
  assert.equal(result.revisionChanged, false);
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].before.index, 1);
  assert.equal(result.changes[0].afterIndex, 2);
  assert.deepEqual(result.nodes[1].issues, ["unknown-checked", "shared-role-and-name"]);
  assert.equal("checked" in result.nodes[1], false);
});

test("reports a removed node, a new node, a missing name and changed action metadata", (t) => {
  const { inspect } = workspace(t);
  const old = { ...control("a", true), name: " ", actions: [{ name: "private", risk: "write" }] };
  const next = { ...old, actions: [{ name: "private", risk: "consequential", requiresConfirmation: true }] };
  const diff = output(inspect({ ...base, nodes: [old, control("b", true)] },
    { ...base, nodes: [next, control("c", true)] }));
  assert.deepEqual(diff.nodes[0].issues, ["missing-name"]);
  assert.deepEqual(diff.changes[0].fields, ["actions"]);
  assert.equal(diff.changes[1].removed.index, 2);
  assert.equal(diff.changes[2].addedIndex, 2);
  assert.deepEqual(diff.nodes[0].actions, [{ risk: "consequential", requiresConfirmation: true }]);
});

test("never echoes page content and hides a sensitive ID on both sides of a comparison", (t) => {
  const { inspect } = workspace(t);
  const injected = { id: "private-id", name: "private-label", role: "private-role",
    state: { value: "private-value" }, actions: [{ name: "private-action", risk: "read" }] };
  const a = control("secret", false);
  const b = { ...a, state: { sensitive: true, checked: true } };
  const first = { ...base, revision: "private-revision", url: "private-url", nodes: [injected, a] };
  const result = inspect(first, { ...first, nodes: [injected, b] });
  assert.doesNotMatch(result.stdout + result.stderr, /private|secret/);
  const diff = output(result);
  assert.equal(diff.nodes.length, 1);
  assert.equal(diff.excludedSensitiveIds, 1);
  assert.deepEqual(diff.changes, []);
});

test("rejects bad files, ambiguous inputs, mixed formats and cross-surface comparisons privately", (t) => {
  const { inspect } = workspace(t);
  const a = control("private", true);
  for (const inputs of [
    ["private-invalid"], [" ".repeat(1024 * 1024 + 1)], [{ ...base, schemaVersion: "2" }],
    [{ ...base, nodes: [a, a] }], [{ ...base, nodes: [{ ...a, state: { checked: "false" } }] }],
    [{ ...demo, nodes: [demo.nodes[0], a] }], [{ ...demo, revision: "private-instruction" }],
    [base, demo], [base, { ...base, surfaceId: "private" }],
  ]) {
    const result = inspect(...inputs);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /private|Error:|\.mjs/);
  }
});

test("installs a standalone skill once and refuses to overwrite local edits", (t) => {
  const { dir, run } = workspace(t);
  const target = join(dir, "skills", "dual-surface-ui");
  assert.equal(run(installer).status, 0);
  assert.match(run(installer).stdout, /Already installed/);
  assert.equal(output(run(join(target, "scripts", "inspect.mjs"), "--demo")).simulated, true);
  assert.match(readFileSync(join(target, "agents", "openai.yaml"), "utf8"), /\$dual-surface-ui/);
  const skill = join(target, "SKILL.md");
  writeFileSync(skill, "customized");
  assert.equal(run(installer).status, 1);
  assert.equal(readFileSync(skill, "utf8"), "customized");
});
