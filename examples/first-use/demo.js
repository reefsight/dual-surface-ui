import { createAgentSurface } from "dual-surface-ui";

const byId = (id) => document.getElementById(id);
const form = byId("approval");
const surface = createAgentSurface({
  root: form,
  surfaceId: "document-approval-example",
  policy: () => ({ outcome: "deny" }),
});

// The inspector and clipboard share this projection. Never serialize the
// entire snapshot (location, values, bounds, actions, etc.) for display.
export function readChecks() {
  const { revision, nodes } = surface.snapshot();
  const checks = ["confirm-identity", "accept-terms"].map((id) => {
    const node = nodes.find((item) => item.id === id);
    if (node?.role !== "checkbox" || node.state.sensitive ||
        typeof node.state.checked !== "boolean") {
      throw new Error("Expected a visible sample checkbox");
    }
    return { id, role: node.role, name: node.name, state: { checked: node.state.checked } };
  });
  return { revision, nodes: checks };
}

function element(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function card({ id, name, role, state }) {
  const row = document.createElement("article");
  row.dataset.id = id;
  row.dataset.checked = String(state.checked);
  const line = element("div", "state.checked ");
  line.append(element("b", String(state.checked)));
  row.append(element("small", role), element("h3", name), element("code", id), line);
  return row;
}

let jsonMode = false;
function update() {
  const target = byId("nodes");
  byId("feedback").textContent = "";
  let snapshot;
  try {
    snapshot = readChecks();
  } catch {
    target.replaceChildren();
    byId("revision").textContent = "–";
    byId("count").textContent = "";
    byId("summary").textContent = "Snapshot unavailable";
    byId("hint").textContent = "Reload the demo to restore the sample form.";
    byId("copy").disabled = true;
    return;
  }
  const { revision, nodes } = snapshot;
  const missing = nodes.filter((node) => !node.state.checked);
  byId("count").textContent = (nodes.length - missing.length) + " of " + nodes.length;
  byId("summary").textContent = missing.length ? "Pending review" : "Ready for review";
  byId("summary").parentElement.classList.toggle("complete", !missing.length);
  byId("hint").textContent = missing.length
    ? "Missing: " + missing.map((node) => node.name).join(", ")
    : "Both checks are complete. Try clearing one.";
  byId("revision").textContent = revision;
  byId("copy").disabled = false;
  const json = JSON.stringify(snapshot, null, 2);
  if (jsonMode) target.replaceChildren(element("pre", json));
  else target.replaceChildren(...nodes.map(card));
  return json;
}

form.addEventListener("change", update);
byId("reset").addEventListener("click", () => {
  form.reset();
  update();
});
byId("mode").addEventListener("click", (event) => {
  jsonMode = !jsonMode;
  event.currentTarget.textContent = jsonMode ? "View cards" : "View JSON";
  event.currentTarget.setAttribute("aria-pressed", String(jsonMode));
  update();
});
byId("copy").addEventListener("click", async () => {
  const json = update();
  if (!json) return;
  try {
    await navigator.clipboard.writeText(json);
    byId("feedback").textContent = "Copied";
  } catch {
    byId("feedback").textContent = "Select and copy from JSON view.";
  }
});
window.addEventListener("pageshow", update);
update();
