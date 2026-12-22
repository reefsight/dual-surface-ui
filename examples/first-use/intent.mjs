// A tiny nearest-neighbour text classifier. Character features work with
// Thai script without requiring spaces or a tokenizer download.
const examples = {
  status: [
    "ยังขาดอะไรบ้าง", "เช็กสถานะเอกสาร", "ดูสถานะ", "ตรวจสอบรายการที่ยังไม่ได้ติ๊ก",
    "ครบหรือยัง", "ต้องทำอะไรต่อ", "พร้อมอนุมัติไหม", "มีอะไรค้างอยู่",
    "what is missing", "show status", "is it ready", "what is left to do",
  ],
  check: [
    "ติ๊กให้ครบ", "ติ๊กทุกช่อง", "เลือกทั้งหมด", "ติ๊กช่องที่เหลือ", "ติ๊กยอมรับเงื่อนไข",
    "ยอมรับเงื่อนไข", "ติ๊ก terms accepted", "เลือกช่องยืนยันตัวตน", "ยืนยันตัวตน",
    "ติ๊กยืนยันตัวตน", "ติ๊กเงื่อนไข", "ติ๊กทั้งหมด", "ติ๊กให้ครบทุกช่อง",
    "ติ๊กช่องที่ยังว่าง", "ติ๊กทั้งสองช่อง", "ติ๊กให้หมด", "ติ๊กช่องที่ยังไม่ได้ติ๊ก",
    "check all", "check all boxes", "select all", "check the missing boxes", "accept terms",
    "check terms", "check identity", "confirm identity",
  ],
  clear: [
    "เอาติ๊กออกทั้งหมด", "เอาเครื่องหมายถูกออก", "ล้างทุกช่อง", "ยกเลิกการเลือกทั้งหมด",
    "เอาติ๊กช่องเงื่อนไขออก", "เอาติ๊กยืนยันตัวตนออก", "เอาติ๊ก terms ออก",
    "เอาติ๊กออกจากเงื่อนไข", "ยกเลิกการยอมรับเงื่อนไข", "เอาติ๊กออกจาก identity",
    "เอาติ๊กออกจากช่องยืนยันตัวตน", "เอาติ๊กออกจากช่องเงื่อนไข", "เอาติ๊กออกจากทุกช่อง",
    "uncheck all", "clear all boxes", "uncheck terms", "uncheck terms accepted", "uncheck identity", "clear terms",
  ],
  approve: [
    "อนุมัติ", "อนุมัติเอกสารนี้", "ขออนุมัติเอกสาร", "กดอนุมัติให้หน่อย",
    "ส่งคำขออนุมัติ", "approve", "approve the document", "request approval", "approve this agreement",
  ],
};

function features(text) {
  const grams = new Set();
  const padded = "^" + text.replaceAll(" ", "") + "$";
  for (const size of [2, 3]) {
    for (let i = 0; i <= padded.length - size; i++) grams.add(padded.slice(i, i + size));
  }
  return grams;
}

const training = Object.entries(examples).map(([intent, phrases]) => ({
  intent, vectors: phrases.map(features),
}));

function classify(text) {
  const query = features(text);
  const scores = training.map(({ intent, vectors }) => {
    const score = Math.max(...vectors.map((vector) => {
      let matches = 0;
      for (const gram of query) if (vector.has(gram)) matches++;
      return 2 * matches / (query.size + vector.size);
    }));
    return { intent, score };
  }).sort((a, b) => b.score - a.score);
  if (scores[0].score < 0.42 || scores[0].score - scores[1].score < 0.075) return null;
  return scores[0].intent;
}

// Prediction is only a proposal. Bound both the vocabulary and the target
// before allowing even reversible writes to the local sample.
function parseStep(text) {
  text = text.trim().replace(/\s*doc-1042$/, "")
    .replace(/ช่องที่ยังไม่ได้ติ๊ก|ช่องที่ยังว่าง/, "ช่องที่เหลือ")
    .replace(/ทั้งสองช่อง|ให้หมด/, "ทุกช่อง");
  const intent = classify(text);
  if (intent === "status") return { intent };
  if (!intent || /[?？]|ไหม|มั้ย|หรือ|ยังไง|ทำไม|ไม่|อย่า|ห้าม|ถ้า/.test(text)) return null;
  if (intent === "approve") {
    return /^(?:(?:กด|ขอ|ส่งคำขอ)?อนุมัติ(?:เอกสาร)?(?:นี้)?|(?:request approval|approve)(?: (?:the |this )?(?:document|agreement))?)$/.test(text)
      ? { intent } : null;
  }
  const clear = /^(?:เอา|ล้าง|ยกเลิก|uncheck |clear )/.test(text);
  if (clear !== (intent === "clear")) return null;
  if ((text.match(/\b(?:uncheck|clear|check|select|accept|confirm)\b/g) ?? []).length > 1) return null;
  if (/^(?:ล้าง|ยกเลิก|เอา).*(?:แล้ว|และ|ล้าง|ยกเลิก|เอา)|ติ๊ก.*ติ๊ก/.test(text)) return null;
  if (clear && text.startsWith("เอา") && !text.includes("ออก")) return null;
  if (!clear && !/^(?:ติ๊ก|เลือก|ยอมรับ|ยืนยัน|check |select |accept |confirm )/.test(text)) return null;
  const targets = [
    [/เงื่อนไข|\bterms\b/, "accept-terms"],
    [/ตัวตน|\bidentity\b/, "confirm-identity"],
    [/ครบ|ทั้งหมด|ทุกช่อง|ที่เหลือ|ทุกข้อ|\ball\b|\bmissing\b/, "all"],
  ].filter(([pattern]) => pattern.test(text));
  const rest = text.replace(/ทุกช่อง|ทุกข้อ|ทั้งหมด|ที่เหลือ|ให้ครบ|ครบ|เอา|ติ๊ก|ออก|เครื่องหมายถูก|ล้าง|ยกเลิก|การ|เลือก|ช่อง|ข้อ|จาก|ยอมรับ|เงื่อนไข|ยืนยัน|ตัวตน|\b(?:uncheck|check|clear|select|accept|confirm|all|the|missing|boxes|box|checkbox|terms|accepted|identity|confirmed)\b|\s/g, "");
  if (!clear && /ออก|ยกเลิก|ล้าง|uncheck|clear/.test(text)) return null;
  if (rest || targets.length !== 1) return null;
  return { intent, target: targets[0][1] };
}

export function planCommand(input) {
  if (!input || input.length > 180) return null;
  const text = input.toLowerCase().replaceAll("ติ้ก", "ติ๊ก").replaceAll("ติ๊กถูก", "ติ๊ก")
    .replace(/\s+/g, " ").trim().replace(/[.!]+$/, "")
    .replace(/^(?:ช่วย|กรุณา|รบกวน|please )/, "")
    .replace(/(?:ให้หน่อย|ให้ที|ทีนะ|หน่อย|ด้วย|ที|เลย|นะ|ครับ|ค่ะ|คะ| please|ๆ)+$/, "").trim();
  const parts = text.split(/\s*(?:แล้ว(?:ค่อย)?|และ| and (?:then )?| then )\s*/);
  if (parts.length > 2) return null;
  const steps = parts.map(parseStep);
  if (steps.some((step) => !step)) return null;
  if (steps.length === 2 && (steps[0].intent !== "check" || steps[1].intent !== "approve")) return null;
  return steps;
}
