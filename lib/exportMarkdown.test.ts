import test from "node:test";
import assert from "node:assert/strict";
import { exportFilename, isAiSynthesized, resultToMarkdown, topicToMarkdown } from "./exportMarkdown";
import type { GraphRagResult } from "./types";

const sample: GraphRagResult = {
  title: "ชีวมวลและพลังงานทดแทน",
  tags: { bcg_pillars: ["Bio", "Green"], faculties: ["เกษตร", "วนศาสตร์"] },
  overview: {
    intro: "การแปรรูปเศษวัสดุเกษตรเป็นพลังงานชีวมวล",
    research_basis: "อ้างอิงจากคลังข้อมูล KU BCG",
  },
  knowledge_graph: {
    center: { label: "Biomass", color: "#2D5A43", type: "topic" },
    nodes: [{ label: "Faculty_เกษตร", color: "#22C55E", type: "faculty" }],
    edges: [{ from: "forest", to: "carbon_stock", type: "mitigatesCarbonVia" }],
  },
  learning_path: {
    subtitle: "เส้นทางเรียนแนะนำ",
    phases: [
      {
        name: "พื้นฐาน",
        modules: [
          {
            title: "Biomass energy",
            title_ai_th: "พลังงานชีวมวล",
            desc: "desc",
            source: "KUKR",
            year: "2025",
            authors: ["สมชาย ใจดี"],
            url: "https://kukr.lib.ku.ac.th/KUKR/Detail/info/1",
            abstract: "Biomass yields 40% energy.",
            abstract_ai_th: "ชีวมวลให้พลังงาน 40%",
          },
        ],
      },
    ],
  },
  evidence: [
    { title: "โครงการชีวมวล", source: "KU_Forest", url: "https://research.ku.ac.th/forest/1", snippet: "รายละเอียดโครงการ" },
  ],
};

test("exportFilename keeps Thai/Latin characters and strips unsafe characters", () => {
  assert.equal(exportFilename("ไคโตซาน / บรรจุภัณฑ์?"), "ku-phumpanya-ไคโตซาน-บรรจุภัณฑ์.md");
  assert.equal(exportFilename("   "), "ku-phumpanya-export.md");
});

test("isAiSynthesized distinguishes fast no-AI results from AI results", () => {
  assert.equal(isAiSynthesized(sample), true);
  assert.equal(isAiSynthesized({ ...sample, _meta: { calls: 0, mode: "fast" } }), false);
  assert.equal(isAiSynthesized({ ...sample, _meta: { calls: 1 } }), true);
});

test("resultToMarkdown includes overview, phases, Thai relations, and evidence links", () => {
  const md = resultToMarkdown(sample, "ชีวมวล", "2026-12-12");
  assert.match(md, /^# ชีวมวลและพลังงานทดแทน/m);
  assert.match(md, /คำค้นหา:\*\* ชีวมวล/);
  assert.match(md, /วันที่ส่งออก:\*\* 2026-12-12/);
  assert.match(md, /#### พลังงานชีวมวล/);
  assert.match(md, /ชื่อต้นฉบับ \(EN\) — ชื่อไทยแปลโดย AI:\*\* Biomass energy/);
  assert.match(md, /ป่าไม้ ช่วยลดคาร์บอนผ่าน คาร์บอนที่สะสมไว้/);
  assert.match(md, /\[KU Forest\] โครงการชีวมวล\*\* — https:\/\/research\.ku\.ac\.th\/forest\/1/);
});

test("resultToMarkdown omits AI-synthesis note for fast no-AI results", () => {
  const md = resultToMarkdown({ ...sample, _meta: { calls: 0, mode: "fast" } }, "ชีวมวล", "2026-12-12");
  assert.match(md, /ค้นหาตรงจากฐานข้อมูล \(ไม่ใช้ AI สรุป\)/);
  assert.doesNotMatch(md, /ข้อความในส่วนภาพรวมเรียบเรียงโดย AI/);
});

test("topicToMarkdown formats a single topic detail card", () => {
  const md = topicToMarkdown(
    {
      badge: "ชีวมวล",
      estimatedHours: "",
      hoursCaption: "",
      tags: [{ label: "ชีวมวล" }],
      sectionLabel: "Phase 1",
      title: "พลังงานชีวมวล",
      titleOriginal: "Biomass energy",
      summary: "สรุปสั้น",
      body: ["ย่อหน้าแรก"],
      sourceUrl: "https://kukr.lib.ku.ac.th/KUKR/Detail/info/1",
      mapTitle: "แผนที่ความรู้",
      mapNodes: [],
      mapEdges: [{ from: "forest", to: "carbon_stock", type: "mitigatesCarbonVia" }],
    },
    "ชีวมวล",
    "2026-12-12",
  );
  assert.match(md, /^# พลังงานชีวมวล/m);
  assert.match(md, /ลิงก์ต้นทาง:\*\* https:\/\/kukr\.lib\.ku\.ac\.th\/KUKR\/Detail\/info\/1/);
  assert.match(md, /ป่าไม้ ช่วยลดคาร์บอนผ่าน คาร์บอนที่สะสมไว้/);
});
