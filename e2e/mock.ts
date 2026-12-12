import type { Page } from "@playwright/test";
import type { GraphRagResult } from "../lib/types";

const user = {
  id: 1, name: "E2E User", email: "e2e@example.com", email_verified_at: "2026-01-01", role: "student", consent_required: false,
  avatar_url: null, profile_completed_at: "2026-01-01", faculty: "เกษตร", department: null, student_id: null,
  employee_id: null, research_affiliation: null, created_at: "", updated_at: "",
};

// Deliberately not imported from topics.ts: the spec must be able to fail when a faculty is missing.
// Same per-topic mapping the backend returns; any other query gets all four.
const FACULTIES = ["เกษตร", "อุตสาหกรรมเกษตร", "วนศาสตร์", "ประมง"];
const FACULTIES_BY_TOPIC: Record<string, string[]> = {
  "ชีวมวลและพลังงานทดแทน": ["เกษตร", "อุตสาหกรรมเกษตร", "วนศาสตร์"],
  "ไคโตซานและบรรจุภัณฑ์ชีวภาพ": ["ประมง", "อุตสาหกรรมเกษตร", "เกษตร"],
  "Microplastics": ["ประมง", "อุตสาหกรรมเกษตร", "เกษตร"],
  "Carbon Footprint": ["วนศาสตร์", "เกษตร", "อุตสาหกรรมเกษตร", "ประมง"],
  "การเพาะเลี้ยงสัตว์น้ำที่ยั่งยืน": ["ประมง", "อุตสาหกรรมเกษตร"],
  "วนเกษตร": ["วนศาสตร์", "เกษตร", "ประมง"],
};

const node = (label: string, type: "topic" | "faculty" | "course" | "bcg_pillar") => ({ label, color: "#2D5A43", type });

// The backend's real description string, which is English and must never reach the screen.
const BACKEND_DESCRIPTION = "GraphRAG subgraph from KU BCG relations (KUKR + KU Forest + KU MOOC).";

// What the backend sends once the AI Thai translations are imported (originals stay in `title`, `abstract`, `keywords`).
const AI = { model: "claude-sonnet-5-5", translated_at: "2026-10-30T09:00:00Z", reviewed: false };
const AI_MODULE = {
  title: "Chitosan edible coating for bananas", title_ai_th: "สารเคลือบไคโตซานที่กินได้สำหรับกล้วย",
  hours: "5 ชั่วโมง", desc: "รายละเอียด",
  abstract: "Chitosan coating extended shelf life by 40%.", abstract_ai_th: "สารเคลือบไคโตซานช่วยยืดอายุการเก็บรักษาได้ 40%",
  keywords: ["Chitosan", "Banana"], keywords_ai_th: ["ไคโตซาน", "กล้วย"], ai_translation: AI,
};
const THAI_WITH_EN_KEYWORDS_MODULE = {
  title: "ปริมาณคาร์บอนของซากพืชร่วงหล่นในป่าชายเลน",
  hours: "5 ชั่วโมง", desc: "รายละเอียด",
  keywords: ["Mangroves", "Biomass", "ป่าชายเลน"], keywords_ai_th: ["ป่าชายเลน", "ชีวมวล", "ป่าชายเลน"], ai_translation: AI,
};

function resultFor(query: string): GraphRagResult {
  const faculties = FACULTIES_BY_TOPIC[query] ?? FACULTIES;
  // Relations as ku_bcg_relations stores them: developer slugs and camelCase predicates.
  const relations = [
    { from: "forest", to: "carbon_stock", type: "mitigatesCarbonVia" },
    { from: "kumooc005", to: "carbon_footprint_learners", type: "isEntryPointFor" },
    // The backend names topics in English; the page must show the Thai name.
    { from: "kumooc005", to: "Biomass & Bioenergy", type: "isCourseFor" },
  ];
  const draft = query === "ai-draft" ? [{ from: "sugarcane_residue", to: "Biomass", type: "providesBackgroundFor", origin: "ai_suggested" as const }] : [];
  const many = query === "many-edges" ? Array.from({ length: 12 }, (_, i) => ({ from: query, to: `topic_${i + 1}`, type: "relatedTo" })) : [];
  return {
    // C1 as deployed: pillars are Bio / Circular / Green with no BCG_ prefix.
    tags: { bcg_pillars: ["Green", "Bio"], faculties },
    title: query,
    overview: { intro: `${query}: ภาพรวมโดยย่อ`, analogy: "เปรียบเทียบให้เข้าใจง่าย", research_basis: "อ้างอิงงานวิจัย KU", expert: "ผู้เชี่ยวชาญตัวอย่าง" },
    knowledge_graph: {
      center: node(query, "topic"),
      description: query === "english-description" ? BACKEND_DESCRIPTION : `แผนที่ความรู้ของ ${query}`,
      nodes: [node("BCG_Green", "bcg_pillar"), ...faculties.map((f) => node(f, "faculty")), node("kumooc-1", "course")],
      edges: [{ from: query, to: "BCG_Green", type: "relatedTo" }, ...faculties.map((f) => ({ from: query, to: f, type: "studiedBy" })), ...relations, ...draft, ...many],
    },
    learning_path: {
      estimated_hours: "20 ชั่วโมง",
      subtitle: "เส้นทางตัวอย่าง",
      phases: [
        { name: "รากฐาน", intro: "เริ่มต้น", modules: [query === "ai-translation" ? AI_MODULE : { title: "โมดูลแรก", hours: "5 ชั่วโมง", desc: "รายละเอียด", teaches: ["carbon_footprint_basics"], difficulty: 1, concept_source: "ai" }, query === "ai-translation" ? THAI_WITH_EN_KEYWORDS_MODULE : { title: "โมดูลสอง", hours: "5 ชั่วโมง", desc: "รายละเอียด", teaches: ["not_a_known_concept"] }] },
        { name: "ต่อยอด", intro: "ลึกขึ้น", modules: [{ title: "โมดูลสาม", hours: "10 ชั่วโมง", desc: "รายละเอียด", teaches: ["carbon_neutrality_process"], needs: ["carbon_footprint_basics"], difficulty: 2, concept_source: "curated" }] },
      ],
    },
    evidence: [
      { title: `KU Forest: ${query}`, source: "KU_Forest", url: "https://example.com/forest", snippet: "สรุปย่อ" },
      { title: `KUKR: ${query}`, source: "KUKR", url: "https://example.com/kukr", snippet: "สรุปย่อ" },
      { title: `KU MOOC: ${query}`, source: "KU_MOOC", url: "https://example.com/mooc" },
      ...(query === "ai-translation"
        ? [
            { title: "Chitosan edible coating for bananas", title_ai_th: "สารเคลือบไคโตซานที่กินได้สำหรับกล้วย", snippet: "Shelf life extended.", snippet_ai_th: "ยืดอายุการเก็บรักษา", ai_translation: AI, source: "KUKR" as const, url: "https://example.com/chitosan" },
            // Already Thai: a stray translation must not replace it or add a badge.
            { title: "งานวิจัยที่เป็นไทยอยู่แล้ว", title_ai_th: "ไม่ควรถูกใช้", source: "KUKR" as const, url: "https://example.com/thai" },
          ]
        : []),
      ...(query === "non-degree" ? [{ title: "ธุรกิจการป่าไม้", source: "KU_NonDegree" as const, url: "https://sis.ku.ac.th/forest-based-enterprises/" }] : []),
    ],
  };
}

/** Stands in for the Laravel API when the suite runs against the local static export. */
export async function mockApi(
  page: Page,
  opts: { seed?: string[]; profileIncomplete?: boolean; consentRequired?: boolean; deleteFails?: boolean } = {},
) {
  const stored: string[] = [...(opts.seed ?? [])]; // history id = index + 1
  const removed = new Set<number>();
  let signedIn = true;
  let consentRequired = opts.consentRequired ?? false;
  const calls: { method: string; path: string; body: unknown }[] = []; // for specs that assert on writes
  await page.route("**/sanctum/**", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const json = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

    if (request.method() !== "GET") calls.push({ method: request.method(), path, body: request.postDataJSON() });

    if (path === "/api/user") {
      if (!signedIn) return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "Unauthenticated." }) });
      return json({ ...user, consent_required: consentRequired, ...(opts.profileIncomplete && { profile_completed_at: null }) });
    }
    if (path === "/api/consent") {
      consentRequired = false;
      return json({ ...user, consent_required: false });
    }
    if (path === "/api/logout") {
      signedIn = false;
      return route.fulfill({ status: 204 });
    }
    if (path === "/api/profile" && request.method() === "DELETE") {
      const { confirm_email } = request.postDataJSON() as { confirm_email: string };
      if (opts.deleteFails || confirm_email.toLowerCase() !== user.email) {
        return route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ message: "The given data was invalid.", errors: { confirm_email: ["อีเมลไม่ตรงกับบัญชีของคุณ"] } }) });
      }
      signedIn = false;
      return route.fulfill({ status: 204 });
    }
    if (path === "/api/reference/faculties") return json({ faculties: FACULTIES });
    if (path === "/api/reference/roles") return json({ roles: [{ value: "student", label: "นิสิต" }, { value: "teacher", label: "อาจารย์" }, { value: "researcher", label: "นักวิจัย" }] });
    if (path === "/api/smart-picks") {
      return json({
        smart_picks: {
          headline: "คำแนะนำ", reason: "จากประวัติการค้นหาของคุณ", generated_at: "2026-10-29",
          items: [{ title: "งานวิจัยตัวอย่างที่ชื่อยาวมากมากมากมากมากมากมากมากมากมากมากมากมาก", info: "2024 · หัวข้อ", source: "KUKR", match: 90, reasons: ["เหตุผล"], keywords: ["a", "b"], url: "https://example.com", query: "Carbon Footprint" }],
        },
      });
    }
    if (path === "/api/search/recent" && request.method() === "DELETE") {
      const deleted = stored.filter((_, i) => !removed.has(i + 1)).length;
      stored.forEach((_, i) => removed.add(i + 1));
      return json({ deleted });
    }
    if (path === "/api/search/recent") return json({ data: stored.map((query, i) => ({ id: i + 1, query, created_at: "2026-10-29" })).filter((r) => !removed.has(r.id)).reverse() });
    const removeOne = request.method() === "DELETE" && path.match(/^\/api\/search\/history\/(\d+)$/);
    if (removeOne) {
      if (opts.deleteFails) return route.fulfill({ status: 500, body: "{}" });
      removed.add(Number(removeOne[1]));
      return json({ deleted: 1 });
    }
    if (path === "/api/search" && request.method() === "POST") {
      const { query } = request.postDataJSON() as { query: string };
      stored.push(query);
      return json({ data: { id: stored.length, user_id: 1, query, result: resultFor(query), created_at: "", updated_at: "" } });
    }
    if (path === "/api/progress") {
      return json({ data: stored.map((query, i) => ({ id: i + 1, query, title: null, completed_count: 0, total: 3, percent: 0, created_at: "2026-10-29" })).reverse() });
    }
    const progress = path.match(/^\/api\/search\/history\/(\d+)\/progress$/);
    if (progress) return json({ data: { completed: [], completed_count: 0, total: 3, percent: 0 } });
    const history = path.match(/^\/api\/search\/history\/(\d+)$/);
    if (history) {
      const query = stored[Number(history[1]) - 1];
      if (!query) return route.fulfill({ status: 404, body: "{}" });
      return json({ data: { id: Number(history[1]), query, tab: "overview", result: resultFor(query), created_at: "" } });
    }
    return route.fulfill({ status: 404, body: "{}" });
  });
  return { calls };
}
