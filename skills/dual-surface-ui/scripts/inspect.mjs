import { lstatSync, readFileSync } from "node:fs";

const sampleIds = ["confirm-identity", "accept-terms"];
const roles = new Set([
  "button", "checkbox", "combobox", "dialog", "form", "grid", "heading", "link",
  "listbox", "menuitem", "option", "radio", "searchbox", "slider", "spinbutton",
  "switch", "tab", "textbox", "treeitem",
]);
const risks = ["read", "write", "consequential", "destructive", "credential"];
const flags = ["disabled", "checked", "expanded", "selected"];
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value) => typeof value === "string" && value.trim().length > 0;
const invalid = "Expected a Dual Surface UI 0.1 snapshot or a Playground checkbox export.";

function check(condition, message = invalid) {
  if (!condition) throw new Error(message);
}

function load(path) {
  let json;
  try {
    const file = lstatSync(path);
    if (file.isFile() && file.size <= 1024 * 1024) {
      const bytes = readFileSync(path);
      if (bytes.length <= 1024 * 1024) json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    }
  } catch {
    // Parser and filesystem errors may contain private text or paths.
  }
  check(json !== undefined, "Provide a regular UTF-8 JSON file up to 1 MiB.");
  return json;
}

function parse(data) {
  check(object(data) && text(data.revision) && Array.isArray(data.nodes));
  const sample = !("schemaVersion" in data) && !("surfaceId" in data);
  if (sample) {
    check(data.nodes.length === 2 && /^\d{1,16}$/.test(data.revision));
  } else {
    check(data.schemaVersion === "0.1" && text(data.surfaceId));
  }
  const nodes = new Map();
  for (const node of data.nodes) {
    check(object(node) && text(node.id) && text(node.role) && object(node.state));
    check(!nodes.has(node.id), "Duplicate node ID. Export a fresh snapshot.");
    for (const key of [...flags, "sensitive"]) {
      check(!(key in node.state) || typeof node.state[key] === "boolean");
    }
    if (sample) {
      check(sampleIds.includes(node.id) && node.role === "checkbox" &&
        !node.state.sensitive && typeof node.state.checked === "boolean");
    } else {
      check(typeof node.name === "string" && Array.isArray(node.actions));
      for (const action of node.actions) {
        check(object(action) && text(action.name) && risks.includes(action.risk) &&
          (action.requiresConfirmation === undefined || typeof action.requiresConfirmation === "boolean"));
      }
    }
    nodes.set(node.id, node);
  }
  return { sample, nodes, surfaceId: data.surfaceId, revision: data.revision };
}

// Keep all strings from the page internal. Only emit fixed vocabulary,
// one-based positions, boolean states, counts and numeric demo revisions.
function describe(snapshot, hidden) {
  const rows = new Map();
  const names = new Map();
  let index = 0;
  for (const [id, node] of snapshot.nodes) {
    index++;
    if (hidden.has(id)) continue;
    if (snapshot.sample) {
      rows.set(id, { index, sampleControl: id, checked: node.state.checked });
      continue;
    }
    const row = {
      index,
      role: roles.has(node.role) ? node.role : "other",
      ...Object.fromEntries(flags.filter((key) => key in node.state).map((key) => [key, node.state[key]])),
      actions: node.actions.map(({ risk, requiresConfirmation }) => ({ risk, requiresConfirmation })),
      issues: [],
    };
    if (!text(node.name)) {
      row.issues.push("missing-name");
    } else {
      const key = JSON.stringify([node.role, node.name.trim().toLowerCase()]);
      if (!names.has(key)) names.set(key, []);
      names.get(key).push(row);
    }
    if (["checkbox", "radio", "switch"].includes(row.role) && row.checked === undefined) {
      row.issues.push("unknown-checked");
    }
    rows.set(id, row);
  }
  for (const group of names.values()) {
    if (group.length > 1) for (const row of group) row.issues.push("shared-role-and-name");
  }
  return rows;
}

function report(before, after) {
  check(!after || before.surfaceId === after.surfaceId, "Use snapshots from the same surface.");
  const hidden = new Set();
  for (const snapshot of [before, after]) {
    if (!snapshot) continue;
    for (const [id, node] of snapshot.nodes) if (node.state.sensitive) hidden.add(id);
  }
  const current = after ?? before;
  const rows = describe(current, hidden);
  const result = {
    source: current.sample ? "playground" : "sdk",
    ...(current.sample && { revision: current.revision }),
    excludedSensitiveIds: hidden.size,
    nodes: [...rows.values()],
  };
  if (!after) return result;

  const previous = describe(before, hidden);
  result.revisionChanged = before.revision !== after.revision;
  if (before.sample) {
    result.beforeRevision = before.revision;
    result.sameSession = "unverified";
  }
  result.changes = [];
  result.positionChanges = [];
  for (const [id, row] of previous) {
    const next = rows.get(id);
    if (!next) {
      result.changes.push({ removed: row });
      continue;
    }
    if (row.index !== next.index) {
      result.positionChanges.push({ beforeIndex: row.index, afterIndex: next.index });
    }
    const oldNode = before.nodes.get(id);
    const newNode = after.nodes.get(id);
    const fields = Object.keys({ ...row, ...next }).filter((key) =>
      key !== "index" && JSON.stringify(row[key]) !== JSON.stringify(next[key]));
    if (!before.sample) {
      if (oldNode.name !== newNode.name) fields.push("name");
      if (oldNode.role !== newNode.role && !fields.includes("role")) fields.push("role");
      if (!fields.includes("actions") && oldNode.actions.some((a, i) => a.name !== newNode.actions[i].name)) {
        fields.push("actions");
      }
    }
    if (fields.length) result.changes.push({ before: row, afterIndex: next.index, fields });
  }
  for (const [id, row] of rows) if (!previous.has(id)) result.changes.push({ addedIndex: row.index });
  return result;
}

function example(checked) {
  return parse({
    revision: checked ? "1" : "0",
    nodes: sampleIds.map((id, i) => ({ id, role: "checkbox", state: { checked: i === 0 || checked } })),
  });
}

const usage = "Usage: node inspect.mjs <before.json> [after.json] | --demo";
try {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
  } else if (args.length === 1 && args[0] === "--demo") {
    console.log(JSON.stringify({ simulated: true, ...report(example(false), example(true)) }, null, 2));
  } else {
    check(args.length === 1 || args.length === 2, usage);
    console.log(JSON.stringify(report(...args.map((path) => parse(load(path)))), null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
