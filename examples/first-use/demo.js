import { createAgentSurface } from "dual-surface-ui";
import { planCommand } from "./intent.mjs";
import { mountSignal } from "./signal.js";
import snippet from "./checkout.js?raw";

const byId = (id) => document.getElementById(id);
const pulse = mountSignal(byId("signal"));
const guide = byId("guide");
byId("snippet").textContent = snippet;
byId("sdk").addEventListener("click", () => {
  byId("sdk-feedback").textContent = "";
  guide.showModal();
});
byId("close").addEventListener("click", () => guide.close());
byId("copy-sdk").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(snippet);
    byId("sdk-feedback").textContent = "คัดลอกแล้ว";
  } catch {
    byId("sdk-feedback").textContent = "เลือกโค้ดด้านบนแล้วคัดลอกด้วยตนเอง";
  }
});
const form = byId("approval");
const controls = ["confirm-identity", "accept-terms"].map((id) =>
  form.querySelector('[data-agent-id="' + id + '"]'));
const approve = byId("approve");
const command = byId("command");
const result = byId("result");
const steps = byId("steps");
const origin = location.origin;
const principal = { id: "sample-reviewer", roles: ["reviewer"] };
let session;

function step(message) {
  steps.append(element("li", message));
}

function complete() {
  return controls.every((input) => input.checked && !input.disabled && form.contains(input));
}

function newSession() {
  const state = {
    executions: 0, confirmations: 0, pending: null, last: null, busy: false, audit: "",
  };
  const surface = createAgentSurface({
    root: form,
    surfaceId: "sample-" + crypto.randomUUID(),
    getPrincipal: () => principal,
    policy(request) {
      if (state !== session || state.executions || request.origin !== origin ||
          request.principal?.id !== principal.id || !request.principal.roles?.includes("reviewer")) {
        return { outcome: "deny" };
      }
      if (request.action === "toggle" && request.risk === "write" &&
          controls.some((input) => input.dataset.agentId === request.elementId && form.contains(input))) {
        return { outcome: "allow" };
      }
      if (request.action === "approve_document" && request.elementId === "approve-document" &&
          request.risk === "consequential" && complete()) {
        return { outcome: "require_confirmation" };
      }
      return { outcome: "deny" };
    },
    confirm() {
      if (session !== state || !complete() || state.pending) return false;
      state.confirmations++;
      result.textContent = "ตรวจครบทั้งสองช่องแล้ว รอคุณยืนยัน";
      byId("decision").hidden = false;
      byId("cancel").focus();
      return new Promise((resolve) => { state.pending = { resolve }; });
    },
    checkPrecondition: ({ precondition }) => session === state && !state.executions &&
      precondition === "required_widgets_complete" && complete(),
    verifyEffect: ({ effect }) => session === state && effect === "document_approved" &&
      state.executions === 1 && approve.disabled,
    onAudit({ event, outcome }) {
      if (event === "action_verified" || event === "action_failed") state.audit = outcome;
    },
  });
  surface.register(approve, {
    id: "approve-document",
    actions: {
      approve_document: {
        risk: "consequential",
        requiresConfirmation: true,
        preconditions: ["required_widgets_complete"],
        effects: ["document_approved"],
        idempotency: "keyed",
        handler() {
          if (session !== state || state.executions || !complete()) throw new Error("Not ready");
          state.executions++;
          approve.disabled = true;
          for (const input of controls) input.disabled = true;
        },
      },
    },
  });
  state.surface = surface;
  return state;
}

// The inspector and clipboard share this projection. Never serialize the
// entire snapshot (location, values, bounds, actions, etc.) for display.
export function readChecks() {
  const { revision, nodes } = session.surface.snapshot();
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

function codexRequest({ revision, nodes }) {
  // Only readChecks' fixed IDs and booleans may cross into the prompt.
  // A page-supplied accessible name can contain arbitrary instructions.
  const sample = {
    revision,
    nodes: nodes.map(({ id, state }) => ({ id, role: "checkbox", state: { checked: state.checked } })),
  };
  return "$dual-surface-ui ตรวจตัวอย่างนี้แบบอ่านอย่างเดียว ระบุ revision และบอกว่าช่องบังคับใดยังไม่ได้ติ๊ก ห้ามเปลี่ยนข้อมูลหรืออนุมัติ\n\n" +
    JSON.stringify(sample, null, 2);
}

let jsonMode = false;
let viewVersion = 0;
const manualCopy = byId("codex-text");
function update() {
  viewVersion++;
  const target = byId("nodes");
  byId("feedback").textContent = "";
  manualCopy.hidden = true;
  manualCopy.value = "";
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
    byId("codex").disabled = true;
    return;
  }
  const { revision, nodes } = snapshot;
  const missing = nodes.filter((node) => !node.state.checked);
  byId("count").textContent = (nodes.length - missing.length) + " of " + nodes.length;
  byId("summary").textContent = session.executions ? "Approved" : missing.length ? "Pending review" : "Ready for review";
  byId("summary").parentElement.classList.toggle("complete", !missing.length);
  byId("hint").textContent = session.executions ? "DOC-1042 · Sample approval only" : missing.length
    ? "Missing: " + missing.map((node) => node.name).join(", ")
    : "Both checks are complete. Try clearing one.";
  byId("revision").textContent = revision;
  byId("copy").disabled = false;
  byId("codex").disabled = false;
  if (jsonMode) target.replaceChildren(element("pre", JSON.stringify(snapshot, null, 2)));
  else target.replaceChildren(...nodes.map(card));
  return snapshot;
}

function decide(yes) {
  const pending = session.pending;
  if (!pending) return;
  session.pending = null;
  byId("decision").hidden = true;
  pending.resolve(yes);
}

byId("cancel").addEventListener("click", () => decide(false));
byId("confirm").addEventListener("click", (event) => {
  if (event.isTrusted) decide(true);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") decide(false);
});
form.addEventListener("change", () => {
  pulse();
  const available = update();
  // A changed form invalidates the pending decision even if later restored.
  if (session.pending) {
    session.stale = true;
    decide(false);
  } else if (!session.busy) {
    steps.replaceChildren();
    result.textContent = available ? describe() : "อ่านฟอร์มไม่ได้ ลอง Reset demo";
  }
});
byId("reset").addEventListener("click", () => {
  decide(false);
  form.reset();
  for (const control of [...controls, approve]) control.disabled = false;
  session = newSession();
  setBusy(false);
  command.value = "";
  byId("replay").hidden = true;
  steps.replaceChildren();
  result.textContent = "เริ่มใหม่แล้ว ลองพิมพ์คำสั่งได้เลย";
  update();
  command.focus();
});
byId("mode").addEventListener("click", (event) => {
  jsonMode = !jsonMode;
  event.currentTarget.textContent = jsonMode ? "View cards" : "View JSON";
  event.currentTarget.setAttribute("aria-pressed", String(jsonMode));
  update();
});
async function copySnapshot(forCodex) {
  const snapshot = update();
  if (!snapshot) return;
  const version = viewVersion;
  const text = forCodex ? codexRequest(snapshot) : JSON.stringify(snapshot, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    if (version !== viewVersion) return;
    byId("feedback").textContent = forCodex ? "Copied · Paste into Codex" : "Copied";
  } catch {
    if (version !== viewVersion) return;
    if (!forCodex) {
      byId("feedback").textContent = "Select and copy from JSON view.";
      return;
    }
    byId("feedback").textContent = "Copy the selected request and paste it into Codex.";
    manualCopy.value = text;
    manualCopy.hidden = false;
    manualCopy.focus();
    manualCopy.select();
  }
}
byId("copy").addEventListener("click", () => copySnapshot(false));
byId("codex").addEventListener("click", () => copySnapshot(true));
function setBusy(busy) {
  session.busy = busy;
  for (const button of document.querySelectorAll("#run, #suggestions button, #replay")) {
    button.disabled = busy;
  }
  command.readOnly = busy;
}

function describe() {
  const missing = readChecks().nodes.filter((node) => !node.state.checked);
  if (session.executions) return "อนุมัติเอกสารจำลอง DOC-1042 แล้ว";
  return missing.length ? "ยังขาด " + missing.map((node) => node.name).join(", ") : "ครบแล้ว พร้อมขออนุมัติ";
}

async function execute(state, request) {
  const outcome = await state.surface.performSafe(request);
  if (state !== session) return false;
  update();
  if (outcome.status === "succeeded") return true;
  if (state.stale || outcome.error.code === "stale_revision") {
    result.textContent = "ข้อมูลเปลี่ยนแล้ว กรุณาตรวจอีกครั้งและสั่งใหม่";
  } else if (outcome.error.code === "confirmation_required") {
    result.textContent = "ยกเลิกแล้ว เอกสารยังไม่ได้รับอนุมัติ";
  } else {
    result.textContent = "ดำเนินการไม่สำเร็จ (" + outcome.error.code + ") กรุณาตรวจสถานะ";
  }
  return false;
}

async function run(plan, replay = false) {
  const state = session;
  if (state.busy) return;
  steps.replaceChildren();
  if (!plan && !replay) {
    result.textContent = "ไม่เข้าใจคำสั่งนี้ ลองเลือกตัวอย่างด้านบน ยังไม่มีการเปลี่ยนแปลง";
    return;
  }
  state.stale = false;
  pulse();
  setBusy(true);
  try {
    if (replay) {
      if (state.last && await execute(state, state.last)) {
        result.textContent = "ใช้ผลเดิม ไม่ได้อนุมัติซ้ำ";
        step("บันทึกผล · " + state.audit);
      }
      return;
    }
    const { surfaceId } = state.surface.snapshot();
    let observed = readChecks();
    step("อ่านฟอร์ม · revision " + observed.revision);
    if (state.executions) {
      result.textContent = describe() + " กด Reset demo เพื่อเริ่มใหม่";
      return;
    }
    for (const { intent, target } of plan) {
      if (intent === "status") continue;
      if (intent === "approve") {
        if (observed.nodes.some((node) => !node.state.checked) || !complete()) {
          result.textContent = "ขออนุมัติไม่ได้ · " + describe();
          return;
        }
        const request = {
          surfaceId, revision: observed.revision, action: "approve_document",
          elementId: "approve-document", idempotencyKey: crypto.randomUUID(),
        };
        if (!await execute(state, request)) return;
        state.last = request;
        byId("replay").hidden = false;
        step("ตรวจผล · " + state.audit);
        continue;
      }
      for (const node of observed.nodes) {
        if (target !== "all" && node.id !== target) continue;
        const desired = intent === "check";
        if (node.state.checked === desired) continue;
        const revision = observed.revision;
        if (!await execute(state, { surfaceId, revision, action: "toggle", elementId: node.id })) return;
        const current = readChecks();
        if (current.nodes.some((item, i) => item.state.checked !==
            (item.id === node.id ? desired : observed.nodes[i].state.checked))) {
          result.textContent = "ข้อมูลเปลี่ยนระหว่างทำงาน กรุณาตรวจแล้วสั่งใหม่";
          return;
        }
        observed = current;
        step(node.id + " → " + desired);
      }
    }
    result.textContent = describe();
  } catch {
    if (session === state) result.textContent = "อ่านฟอร์มไม่ได้ ลอง Reset demo";
  } finally {
    if (session === state) {
      if (state.confirmations) step("ขอยืนยัน " + state.confirmations + " · อนุมัติ " + state.executions + " ครั้ง");
      setBusy(false);
    }
  }
}

function submit() {
  if (session.busy) return;
  const plan = planCommand(command.value);
  command.value = "";
  void run(plan);
}
command.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.isComposing && !event.repeat) submit();
});
byId("run").addEventListener("click", submit);
for (const button of byId("suggestions").children) {
  button.addEventListener("click", () => {
    command.value = button.textContent;
    command.focus();
  });
}
approve.addEventListener("click", () => void run([{ intent: "approve" }]));
byId("replay").addEventListener("click", () => void run(null, true));
session = newSession();
window.addEventListener("pageshow", update);
update();
