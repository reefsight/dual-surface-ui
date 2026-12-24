# Getting started with Dual Surface UI

U1 through U3 are available from a source checkout. U4 and U5 remain
planned. The [roadmap](../04-roadmap.md) still governs delivery.

## See the live agent view

After `npm ci`, run `npm run demo` and open the printed loopback URL.
Toggle **Terms accepted** and compare the revision and checked state in
the agent view. **View JSON** and **Copy JSON** use the same selected
fields. Type **ติ๊กให้ครบแล้วอนุมัติ** or **Check all and approve** and press
Enter. The playground changes missing sample checks through the SDK and
pauses for a human decision. **Reset demo** starts a new session and
restores the initial checks. Press Ctrl+C to stop the local server.

### Optional Codex inspection for U3

The [read-only skill](../../skills/dual-surface-ui/SKILL.md) makes the
Playground example reusable outside the demo. See the
[installation and example prompts](../../README.md#inspect-a-page-with-the-codex-skill).
This addition uses the current snapshot fields and leaves the SDK, approval
policy, package exports and native qualification unchanged.

| User outcome | Evidence |
| --- | --- |
| Start a review from the current checkboxes without exposing page labels, form values or typed commands. | `npm run test:demo` exercises **Copy for Codex** across browsers, including clipboard denial and clearing an obsolete manual copy. |
| Compare two exports without confusing reordered controls or unknown states with a toggle. | `npm run test:skill` covers matching IDs, unchanged revisions, sensitive controls, missing names and invalid input. The helper omits controls flagged sensitive on either side. |
| Reuse the skill outside the checkout without an SDK install. | The installer test uses a clean temporary Codex home, runs the installed helper and checks that a second install preserves local edits. |

For a manual review, start a new chat and paste a fresh sample from
**Copy for Codex**. Look for a direct answer in Thai naming the missing
terms check. Repeat with both boxes checked. Neither response should
claim approval or request credentials. The projection carries no session ID.
Use an SDK snapshot for a surface-bound comparison. Remove the user-local
skill independently by moving its directory outside the discovery path.

## Try the existing example today

From the repository root with Node and npm, install the locked development
dependencies in a fresh checkout and run the document example.

```sh
npm ci
npm run example:document-approval
```

With dependencies and a current build already present, the short path is
`node examples/document-approval/run.mjs`. This runs a scripted WebMCP
workflow in JSDOM using a synthetic document. It needs no model key, Rust
installation or real account. The fixture supplies the confirmation.

Look for `documentStatus` equal to `Approved`, `actionStatus` equal to
`succeeded`, `invokedTool` equal to `documents.approve` and one confirmation.
Read [the workflow](../../examples/document-approval/workflow.mjs) to see
where the application checks the two boxes and enforces the approval rule.
The command prints JSON. It does not open a browser or sign a document.

## What a first-time user should be able to do

Open one local page, uncheck **Terms accepted**, and explain why the
document is still pending by looking at the agent view. Check the box
again, decline one approval, then confirm a fresh request and see the
document change once. Repeat with a control in a small app of their own.

Proposed usability targets measured after dependency installation

- Within two minutes, a new developer can start the demo with one command
  and identify the unchecked control without opening developer tools.
- Within ten minutes, they can read the state of their own checkbox using
  the documented public import without registering a write action.
- Record time to each outcome, where help was needed and any failures for
  five first-time users. Aim for at least four independent completions of
  each task. Report actual observations separately from automated tests.
  These are product targets, not new release gates.

## Delivery order

Each row is a separate change. Start with U1. Keep the existing scripted
example and its tests as a reproducible reference throughout.

| ID | User outcome and acceptance criteria | Proposed paths and verification |
| --- | --- | --- |
| U1 | Find a working local command before the long checkout example. The README distinguishes source checkout from a future registry install, lists prerequisites and expected results, and explains the simulated confirmation. | `README.md`, `examples/document-approval/`. In a fresh checkout run both commands above. Check all four output fields and inspect the packed README outside the repo. |
| U2 | Run `npm run demo` once to get a loopback URL. Show the form and a read-only agent view side by side, stacked on narrow screens. Both use one live surface. Show the current revision, control ID, accessible name and checked state. A keyboard toggle updates both views without reload. | `package.json`, `examples/first-use/`, `e2e/browser/`. Reuse the approval scenario and public SDK. Compare displayed fields to a fresh snapshot after each toggle. Test keyboard navigation, mobile width, missing build, busy port and clean shutdown. |
| U3 | Let the visitor type a request. Show the missing checkbox, refusal, cancellation or verified outcome in plain language. The visitor must explicitly confirm each eligible approval in the demo. Reset starts a new synthetic session. | `examples/first-use/`, `e2e/browser/`. Run the matrix below across the configured browsers. Verify actual state, confirmation count, audit outcome and application execution count. |
| U4 | Copy a small read-only example into an existing page. Start with a scoped root, `createAgentSurface` and `snapshot()`. Explain how to opt into a single registered action through `performSafe()` separately. Link to React, Vue, Angular and the existing MCP and WebMCP integrations only after the first snapshot. | `README.md`, `examples/first-use/`, consumer tests. Build a clean consumer from a local tarball with no repo-relative imports. Check the example compiles, the two states differ, and no action runs on load. |
| U5 | Understand whether desktop support is available without installing a compiler. Show web and native readiness separately. If the host is absent, incompatible or denied, show a specific recovery step and keep the web example usable. | Future native host and installation guides under P4.5–P4.7. Test absent host, incompatible protocol, denied permission and successful capture on each qualified platform. No automatic download or permission change. |

### U3 design for typed commands

The requested interactive version replaces the scripted prompt picker with
a local intent classifier. Fit a small character n-gram nearest-neighbour
model on bilingual examples in `examples/first-use/`. Only the typed
command enters the classifier. Low similarity, conflicting instructions
and unrecognized writes must leave the sample unchanged. Limit changes
to explicit checkbox commands and a request for review of DOC-1042.
An approval request alone never supplies missing consent. These are sample
controls only, never identity verification or actual legal consent.

Use the existing SDK and fixed action bindings. Read the current revision,
apply only needed toggles via `performSafe`, verify the state, and require
an explicit human decision on every fresh eligible approval. Keep the
confirmation outside the observed form. Show cancellation, a stale request,
or verified success and a safe audit summary. Allow a replay of the exact
successful request to demonstrate one execution. Reset invalidates pending
work and replay access. No new public API, remote inference, prompt storage
or provider keys. Test held-out commands, negative commands, and the
interaction matrix in the standalone demo suite. Revert the playground
change to recover U2 without changing the independent scripted fixture.

### U2 and U3 interaction checks

| Visitor action | What must be observable |
| --- | --- |
| Select identity and terms, then clear terms repeatedly | Only terms is missing when cleared. Each view agrees with current state. Approval remains pending and the approval handler has zero executions. |
| Submit a request based on an earlier revision after a state change | Refuse it and offer a fresh observation. Never replay it automatically. |
| Complete both boxes and decline confirmation | Pending, zero executions, a clear cancellation message and a way to try again. |
| Confirm a fresh valid approval, then repeat the same keyed request | One business execution. Show the verified outcome and preserve the existing replay behavior. |
| Reset or present an untrusted label | Discard old requests and state on reset. Render labels as text. No hidden marker, private comment, credential or raw audit payload appears in the inspector or logs. |

## Boundaries and review

The demo uses synthetic data only. Serve only the demo assets on loopback.
Use an allowlisted projection of the current snapshot, with a visible
distinction between application guidance and fields actually exposed to an
agent. Do not infer permission from enabled controls or agent text. Keep
the existing principal, policy, confirmation, revision, effect and
idempotency checks. Never reuse the scripted auto-confirmation in U3.
No remote model, telemetry, admin privileges or native probes are needed
for U1–U4.

The maintainer reviews each scoped change under [AI-SDLC](../AI_SDLC.md).
Keep the public API, schema, package exports and dependencies unchanged.
Check the packed file list for demo assets and verify the existing contract.
If discovery or action semantics would change, split that proposal out for
design review and the applicable agent evaluations. Roll back an individual
step by reverting its example, tests and documentation together. Preserve
the original example and all frozen evidence.

Web onboarding can improve while [P4.3 ownership](P4.3-window-observation-ownership-refinement.md)
is unresolved. U5 depends on Windows capture and action evidence, P4.4
Rust qualification, the authenticated host and real macOS verification.
Keep the [Rust first-release requirement](../adr/0020-rust-native-first-release-requirement.md)
and separate native distribution. A working web demo cannot close these gates.
