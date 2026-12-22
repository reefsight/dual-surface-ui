import { createAgentSurface } from "dual-surface-ui";

const root = document.querySelector("#checkout");
if (!root) throw new Error("Missing #checkout form");

const surface = createAgentSurface({
  root,
  surfaceId: "checkout",
  policy: () => ({ outcome: "deny" }),
});

function readTerms() {
  const { revision, nodes } = surface.snapshot();
  const terms = nodes.find(node => node.id === "terms");
  if (terms?.role !== "checkbox" || terms.state.sensitive ||
      typeof terms.state.checked !== "boolean") return;
  console.log({ revision, checked: terms.state.checked });
}

root.addEventListener("change", readTerms);
readTerms();
