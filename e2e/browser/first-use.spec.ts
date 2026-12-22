import { expect, test } from "@playwright/test";
import { startDemo } from "../../examples/first-use/server.mjs";

let demo: Awaited<ReturnType<typeof startDemo>>;
test.beforeAll(async () => { demo = await startDemo(0); });
test.afterAll(async () => { await demo?.close(); });

test("keyboard and pointer updates agree with a fresh surface snapshot", async ({ page }) => {
  await page.goto(demo.url);
  const terms = page.getByRole("checkbox", { name: "Terms accepted" });
  const identity = page.getByRole("checkbox", { name: "Identity confirmed" });
  const assertView = async (revision: number, identityChecked: boolean, termsChecked: boolean) => {
    // Compare all three representations in the same browser turn.
    const view = await page.evaluate(async () => {
      const modulePath = "/demo.js";
      const { readChecks } = await import(modulePath);
      return {
        fresh: readChecks(),
        revision: document.querySelector("#revision")?.textContent,
        inputs: Array.from(document.querySelectorAll<HTMLInputElement>("form input"), (input) => input.checked),
        cards: Array.from(document.querySelectorAll("article"), (card) => ({
          id: card.dataset.id,
          code: card.querySelector("code")?.textContent,
          role: card.querySelector("small")?.textContent,
          name: card.querySelector("h3")?.textContent,
          checked: card.querySelector("b")?.textContent,
        })),
      };
    });
    const nodes = [
      { id: "confirm-identity", role: "checkbox", name: "Identity confirmed", state: { checked: identityChecked } },
      { id: "accept-terms", role: "checkbox", name: "Terms accepted", state: { checked: termsChecked } },
    ];
    expect(view).toEqual({
      fresh: { revision: String(revision), nodes },
      revision: String(revision),
      inputs: [identityChecked, termsChecked],
      cards: nodes.map(({ id, role, name, state }) => ({
        id, code: id, role, name, checked: String(state.checked),
      })),
    });
  };
  await assertView(0, true, false);
  await expect(page.locator("#hint")).toHaveText("Missing: Terms accepted");
  await identity.focus();
  await page.keyboard.press("Tab");
  await expect(terms).toBeFocused();
  await page.keyboard.press("Space");
  await assertView(1, true, true);
  await expect(page.locator("#summary")).toHaveText("Ready for review");
  await terms.click();
  await assertView(2, true, false);
  await identity.click();
  await assertView(3, false, false);
  await expect(page.locator("#count")).toHaveText("0 of 2");
  await page.getByText("Reset demo").click();
  await assertView(4, true, false);
  await expect(page.locator("#count")).toHaveText("1 of 2");
});

test("mobile JSON is scoped, live and rendered as text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto(demo.url);
  await expect(page.locator("article")).toHaveCount(2);
  expect(await page.evaluate(() => {
    const [left, right] = document.querySelectorAll("section");
    return left.getBoundingClientRect().bottom < right.getBoundingClientRect().top &&
      document.documentElement.scrollWidth <= innerWidth;
  })).toBe(true);
  await page.evaluate(() => {
    const input = document.createElement("input");
    input.value = "private-sample";
    input.type = "password";
    document.querySelector("form")!.append(input);
    document.querySelector("input")!.setAttribute("aria-label", "<em>literal</em>");
  });
  await page.getByText("Terms accepted", { exact: true }).first().click();
  await expect(page.locator("article h3").first()).toHaveText("<em>literal</em>");
  await expect(page.locator("article em")).toHaveCount(0);
  await page.getByText("View JSON").click();
  const json = page.locator("pre");
  await expect(json).not.toContainText("private-sample");
  const projection = JSON.parse(await json.innerText());
  expect(Object.keys(projection)).toEqual(["revision", "nodes"]);
  expect(projection.nodes).toHaveLength(2);
  expect(projection.nodes[1].state).toEqual({ checked: true });
  await page.getByRole("checkbox", { name: "Terms accepted" }).uncheck();
  expect(JSON.parse(await json.innerText()).nodes[1].state).toEqual({ checked: false });
  await page.getByText("View cards").click();
  await expect(page.locator("article b").last()).toHaveText("false");
});
