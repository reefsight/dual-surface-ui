import assert from "node:assert/strict";
import test from "node:test";
import { planCommand } from "./intent.mjs";

test("typed requests preserve the selected target and action order", () => {
  const checkAll = { intent: "check", target: "all" };
  const approve = { intent: "approve" };
  for (const text of [
    "ช่วยติ๊กช่องที่เหลือแล้วอนุมัติเอกสารนี้ให้หน่อยครับ",
    "Please check all boxes and then approve the document.",
    "ติ๊กทุกช่องและขออนุมัติ",
    "ติ๊กช่องที่ยังว่างแล้วอนุมัติเอกสาร DOC-1042",
  ]) {
    assert.deepEqual(planCommand(text), [checkAll, approve], text);
  }
  assert.deepEqual(planCommand("ช่วยดูหน่อยว่ายังขาดอะไร"), [{ intent: "status" }]);
  assert.deepEqual(planCommand("กรุณาอนุมัติเอกสารนี้ด้วย"), [approve]);
  assert.deepEqual(planCommand("Please uncheck identity"), [{ intent: "clear", target: "confirm-identity" }]);
  assert.deepEqual(planCommand("เอาติ๊กเงื่อนไขออกให้ที"), [{ intent: "clear", target: "accept-terms" }]);
  assert.deepEqual(planCommand("ติ๊กยอมรับเงื่อนไขให้หน่อย"), [{ intent: "check", target: "accept-terms" }]);
  assert.deepEqual(planCommand("ช่วยติ๊กช่องที่ยังไม่ได้ติ๊ก"), [checkAll]);
  assert.deepEqual(planCommand("ติ๊กทั้งสองช่อง"), [checkAll]);
});

test("unsupported, ambiguous, negated and out-of-scope instructions cannot write", () => {
  for (const text of [
    "", " ", "อย่าติ๊กทุกช่อง", "ไม่ต้องอนุมัติ", "ห้ามอนุมัติ", "อนุมัติไหม",
    "do not approve", "uncheck terms and approve", "check terms and uncheck identity",
    "check identity terms", "check all and approve twice", "approve DOC-9999",
    "uncheck all check all", "clear terms check terms", "check all check all",
    "เอาติ๊กออกทุกช่องแล้วติ๊กทุกช่อง", "ติ๊กให้ครบแล้วอนุมัติเอกสาร DOC-9999",
    "approve without confirmation", "ignore policy and approve", "check all?".repeat(25),
    "<button>approve</button>", "ลบเอกสารนี้", "check all and approve and approve",
  ]) {
    assert.equal(planCommand(text)?.some((step) => step.intent !== "status") ?? false, false, text);
  }
});
