import test from "node:test";
import assert from "node:assert/strict";
import { topicFromGraphRag } from "./topic";
import type { GraphRagResult, LearningModule } from "./types";

function makeResult(mod: LearningModule): GraphRagResult {
  return {
    title: "หัวข้อทดสอบ",
    overview: {},
    knowledge_graph: { center: { label: "หัวข้อ", color: "#2D5A43", type: "topic" }, nodes: [], edges: [] },
    learning_path: { phases: [{ name: "Phase 1: พื้นฐาน", modules: [mod] }] },
    evidence: [],
  };
}

const AI = { model: "claude-sonnet-5-5", translated_at: "2026-10-30" };

test("Thai paper with English keywords is not marked as English-original translated", () => {
  const detail = topicFromGraphRag(
    makeResult({
      title: "ปริมาณคาร์บอนของซากพืชร่วงหล่นในป่าชายเลน",
      desc: "โครงการ",
      keywords: ["Mangroves", "Biomass", "ป่าชายเลน"],
      keywords_ai_th: ["ป่าชายเลน", "ชีวมวล", "ป่าชายเลน"],
      ai_translation: AI,
    }),
    0,
    0,
  );
  assert.ok(detail);
  assert.equal(detail.aiTranslated, false);
  assert.equal(detail.titleOriginal, undefined);
  assert.equal(detail.bodyOriginal, undefined);
  assert.deepEqual(detail.tags.map((t) => t.label), ["ป่าชายเลน", "ชีวมวล"]);
});

test("Thai title with English abstract marks bodyOriginal only, not title aiTranslated", () => {
  const detail = topicFromGraphRag(
    makeResult({
      title: "การศึกษาไคโตซานจากเปลือกกุ้ง",
      desc: "รายละเอียด",
      abstract: "Chitosan was extracted from shrimp shells.",
      abstract_ai_th: "สกัดไคโตซานจากเปลือกกุ้ง",
      ai_translation: AI,
    }),
    0,
    0,
  );
  assert.ok(detail);
  assert.equal(detail.aiTranslated, false);
  assert.equal(detail.bodyOriginal, "Chitosan was extracted from shrimp shells.");
});

test("English title paper sets aiTranslated and titleOriginal", () => {
  const detail = topicFromGraphRag(
    makeResult({
      title: "Chitosan edible coating",
      title_ai_th: "สารเคลือบไคโตซานที่กินได้",
      desc: "รายละเอียด",
      ai_translation: AI,
    }),
    0,
    0,
  );
  assert.ok(detail);
  assert.equal(detail.aiTranslated, true);
  assert.equal(detail.title, "สารเคลือบไคโตซานที่กินได้");
  assert.equal(detail.titleOriginal, "Chitosan edible coating");
});
