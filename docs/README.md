# Documentation Index

This directory is the source of truth for product and engineering decisions.
When code and documentation disagree, work stops until the discrepancy is
resolved. A behavior change requires an acceptance criterion and test update;
an architectural change requires an ADR.

## Reading order

1. `01-vision-goals.md` — why the project exists and how success is measured.
2. `02-product-scope.md` — target users, positioning, scope, and non-goals.
3. `03-architecture.md` — contracts, components, data flow, and package layout.
4. `04-roadmap.md` — mandatory Phase 1–4 delivery sequence and exit gates.
5. `SECURITY.md` — trust boundaries, risks, authorization, and redaction.
6. `TESTING_AND_EVALS.md` — deterministic tests and probabilistic agent evals.
7. `AI_SDLC.md` — how humans and AI change the system safely.
8. `NATIVE_STRATEGY.md` — Windows/macOS plan and language decision gates.
9. `WORKFLOW.md` — issue, commit, review, release, and compatibility workflow.

Active work-item records live under `work-items/` and carry the traceability and
evidence required by `AI_SDLC.md`.

For a local example and the proposed path from a first snapshot to a safe
action, see [Getting started with Dual Surface UI](work-items/first-use.md).

Phase 3 is accepted. Its implementation began under the accepted
design in
[P3.1 MCP exporter](work-items/P3.1-mcp-exporter.md) and
[ADR 0007](adr/0007-mcp-exporter-boundary.md). The maintainer authorized all
remaining Phase 3 work through Exit Gate preparation in the
[Phase 3 Execution Authorization](reviews/phase3-execution-authorization.md).
P3.2 implementation is governed by the accepted
[Playwright fallback work item](work-items/P3.2-playwright-fallback.md) and
[ADR 0008](adr/0008-playwright-fallback-boundary.md).
P3.3 implementation is governed by the accepted
[incremental snapshot work item](work-items/P3.3-incremental-delta-snapshots.md)
and [ADR 0009](adr/0009-incremental-delta-contract.md).
P3.1 through P3.9 are implemented and verified. P3.6's private conformance
harness is governed by [ADR 0012](adr/0012-cross-exporter-conformance-boundary.md)
and its release evidence is recorded in
[the dated aggregate report](evidence/p3.6-conformance-report-2026-09-21.json).
The Phase 3 work-item records are:

1. [P3.6 cross-exporter conformance](work-items/P3.6-cross-exporter-conformance.md)
2. [P3.7 adversarial suite](work-items/P3.7-adversarial-suite.md)
3. [P3.8 multi-model evaluation](work-items/P3.8-multi-model-evaluation.md)
4. [P3.9 benchmarks and native feasibility](work-items/P3.9-benchmarks-native-feasibility.md)
5. [P3.10 Phase 3 Exit Audit](work-items/P3.10-phase3-exit-audit.md)

P3.7 implementation is governed by the accepted
[adversarial-suite ADR](adr/0013-adversarial-injection-and-confused-deputy-boundary.md).
Execution evidence is tracked in
[the P3.7 report](evidence/p3.7-adversarial-report-2026-09-21.json), and its
independent security review is approved with no unresolved critical/high
finding.
P3.8's frozen suite and passing Luna medium/high evidence are recorded in
[the canonical model report](evidence/p3.8-multi-model-report.json).
P3.9's comparable benchmark method is frozen in
[ADR 0014](adr/0014-benchmark-and-native-feasibility-method.md), with
passing exact-provider benchmark evidence in
[the P3.9 model report](evidence/p3.9-model-benchmark-report.json) and a bounded
[native-feasibility review](reviews/p3.9-native-feasibility.md).
The 22-command technical audit is recorded in the
[P3.10 evidence](evidence/phase3-exit-audit-2026-09-21.md). The
[Phase 3 Exit Review](reviews/phase3-exit-review.md) was accepted on
2026-09-21. P4.1 was not authorized by that decision, so Phase 4 remains
gated by default. The maintainer subsequently authorized Phase 4 execution and
retained the original Rust decision gate on 2026-09-22 in the
[Phase 4 Execution Authorization](reviews/phase4-execution-authorization.md).
P4.1 is governed by
[the native-protocol work item](work-items/P4.1-native-protocol.md),
[the Native Protocol 0.1 specification](protocol/native-protocol-0.1.md), and
[ADR 0015](adr/0015-native-protocol-boundary.md).
Its independent protocol, security, interoperability, and package review was
approved by `Pitchayut586` on 2026-09-22 and is recorded in the canonical
[P4.1 review disposition](reviews/p4.1-independent-review.json).
P4.2 planning is recorded in the
[controlled Windows fixture work item](work-items/P4.2-native-fixture-application.md)
and accepted [ADR 0016](adr/0016-native-fixture-application-boundary.md).
P4.1 and the P4.2 entry gate are accepted, so fixture implementation is
authorized. The fixture technology does not select the future bridge language.
The [2026-10-03 continuation](evidence/p4.2-continuation-2026-10-03.md) records
the historical isolated SDK/fixture implementation. Later independent review,
remediation and source-bound real evidence now satisfy P4.2; see the separate
[delegated acceptance](reviews/p4.2-acceptance-2026-10-03.md) and canonical
[gate-ready review](reviews/p4.2-independent-review.json). The retained launch
failures and serial-run scope are explicit. P4.3 entry remains a separate decision.
P4.3 is specified in the
[Windows UI Automation adapter work item](work-items/P4.3-windows-uia-adapter.md)
and accepted [ADR 0017](adr/0017-windows-uia-adapter-trust-boundary.md).
The separately dated [entry decision](reviews/p4.3-entry-2026-10-03.md) now
authorizes its reviewed bounded slices; implementation/native proof is not
yet complete.
The [identity development checkpoint](evidence/p4.3-identity-development-2026-10-03.md)
records the source-only reference, independent
[accessibility](reviews/p4.3-identity-development-accessibility-agent-review.md),
[security](reviews/p4.3-identity-development-security-agent-review.md) and
[package](reviews/p4.3-identity-development-package-agent-review.md) reviews,
and the historical October 3 input-desktop blocker. The
[October 4 continuation](evidence/p4.3-identity-continuation-2026-10-04.md)
records independently reviewed unknown-safety handling and an actual successful
15-case native first run; its planned repeat failed fixture startup. That
historical pair remains failed. The later [exact serial pair and fresh gates](evidence/p4.3-startup-diagnostics-serial-2026-10-04.md)
now support [limited S1 identity-decision acceptance](reviews/p4.3-s1-acceptance-2026-10-04.md)
after three actual independent final reviews. The separate
[S2 design entry](reviews/p4.3-s2-entry-2026-10-04.md) authorizes only the reviewed
[read-only capture/projection brief](work-items/P4.3-read-only-capture-projection.md);
S2 runtime and all full P4.3/Phase 4 criteria remain open. Earlier failures and
unproved startup causality/reliability and OS boundaries are not waived.
The later [deterministic S2 foundation checkpoint](reviews/p4.3-capture-foundation-decision-2026-10-04.md)
accepts only copied projection/reference/comparator code and a separately reviewed
Window-family clarification. [Executed foundation evidence](evidence/p4.3-capture-foundation-2026-10-04.md)
has108 C# units,52 focused/731 full JS tests and actual11-subject serialized
core/protocol admission; none is native collection or S2 runtime acceptance.
The next [native collector component checkpoint](reviews/p4.3-native-collector-component-decision-2026-10-04.md)
has three actual independent source approvals and
[development evidence](evidence/p4.3-native-collector-component-2026-10-04.md):111 pure
C# units,21 focused/752 full JS tests. It still has no native CLI or collection
evidence; fixed22 setup/launcher/verifier integration and S2 runtime acceptance
remain open.
P4.4's evidence-gated language selection is specified in the
[native language decision work item](work-items/P4.4-native-language-decision.md)
and proposed [ADR 0018](adr/0018-native-runtime-language-decision-method.md).
Rust remains preferred, but no language is selected before comparable P4.3 evidence.
The maintainer confirmed on 2026-10-14 that the first planned release must include
qualified Rust native functionality, not a web-only preview. The proposed
[Rust release contract](adr/0020-rust-native-first-release-requirement.md) preserves
the evidence-based runtime gate. Resume from the
[host handoff](work-items/Rust-native-first-release-handoff-2026-10-14.md);
At that handoff, Rust installation on the current machine was not authorized.
Later on 2026-10-14 the maintainer authorized user-local Rust installation without
admin and confirmed the Desktop ready for native tests. The additive
[resume work item](work-items/Rust-user-local-native-resume-2026-10-14.md) and
[toolchain readiness evidence](evidence/rust-user-local-readiness-2026-10-14.md)
record the new scope; native acceptance and release remain gated.
P4.5 and P4.6 are planned in the
[authenticated native host](work-items/P4.5-authenticated-native-host.md) and
[macOS Accessibility adapter](work-items/P4.6-macos-accessibility-adapter.md)
work items. Both remain gated on the earlier accepted evidence and decisions.
The final cross-platform verification and gate preparation are specified in
[P4.7 Phase 4 Exit Audit](work-items/P4.7-phase4-exit-audit.md). It prepares the
decision but cannot approve or release Phase 4 on the maintainer's behalf.

Phase exit decisions and their combined evidence live under `reviews/`. Phase
1, Phase 2, and Phase 3 are accepted. The Phase 2 decision is the
[Phase 2 Exit Review](reviews/phase2-exit-review.md), supported by the
[dated native WebMCP evidence](evidence/phase2-native-webmcp-2026-09-19.md).

Experimental architecture decisions remain non-binding until accepted. The
current TOON evaluation is recorded in
[ADR 0006](adr/0006-toon-optional-projection.md).

## Document ownership

| Document | Must approve changes |
|---|---|
| Vision, scope, roadmap | Product maintainer |
| Architecture and ADRs | Technical maintainer |
| Security model | Security owner plus technical maintainer |
| Schemas and compatibility | Technical maintainer |
| Release process | Release owner |

## Status vocabulary

- Planned: authorized scope has a work-item contract but implementation and
  evidence are not yet claimed.
- Draft: incomplete and not binding.
- Proposed: complete enough for review.
- Accepted: binding for implementation.
- Superseded: replaced by a linked newer decision.
- Experimental: may be deleted and carries no compatibility promise.

The Gate 0 baseline was accepted on 2026-09-18. Later semantic changes follow
the ownership and ADR rules above.
