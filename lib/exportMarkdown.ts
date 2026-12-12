import { shownKeywords, shownText } from "./aiTranslation";
import { parseScrapedTitle } from "./docClean";
import { DIFFICULTY_TH, edgeSentence, humanLabel, learningConceptName, originText } from "./kgText";
import { resultTags, safeHref, SOURCE_LABELS } from "./resultView";
import type { TopicDetail } from "./topic";
import type { GraphRagResult } from "./types";

const MAX_FILENAME_STEM = 60;

/** Safe `.md` filename keeping Thai/Latin letters and digits. */
export function exportFilename(name: string): string {
  const stem = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_FILENAME_STEM);
  return `ku-phumpanya-${stem || "export"}.md`;
}

/** True when the backend used an LLM to synthesize overview/learning path (default true for legacy rows without `_meta`). */
export function isAiSynthesized(result: GraphRagResult): boolean {
  return result._meta?.calls !== 0 && result._meta?.mode !== "fast";
}

/**
 * Formats a GraphRAG search result as clean Markdown designed to be pasted or uploaded into an AI assistant.
 * Explicitly separates source facts (with URLs) from AI-synthesized or AI-translated text.
 */
export function resultToMarkdown(result: GraphRagResult, query?: string, exportedAt?: string): string {
  const title = result.title?.trim() || query?.trim() || "KU Phumpanya";
  const { bcgPillars, faculties } = resultTags(result);
  const aiSynth = isAiSynthesized(result);
  const date = exportedAt ?? new Date().toISOString().slice(0, 10);

  const lines: string[] = [
    `# ${title}`,
    "",
    `- **แหล่งข้อมูล:** KU Phumpanya (https://phumpanya.ku.ac.th)`,
  ];
  if (query?.trim()) lines.push(`- **คำค้นหา:** ${query.trim()}`);
  if (bcgPillars.length > 0) lines.push(`- **เสาหลัก BCG:** ${bcgPillars.map(humanLabel).join(", ")}`);
  if (faculties.length > 0) lines.push(`- **คณะที่เกี่ยวข้อง:** ${faculties.map(humanLabel).join(", ")}`);
  lines.push(`- **โหมดการสรุป:** ${aiSynth ? "เรียบเรียงโดย AI จากแหล่งข้อมูล มก." : "ค้นหาตรงจากฐานข้อมูล (ไม่ใช้ AI สรุป)"}`);
  lines.push(`- **วันที่ส่งออก:** ${date}`);

  const { intro, analogy, research_basis, expert } = result.overview ?? {};
  if (intro || analogy || research_basis || expert) {
    lines.push("", "## ภาพรวม");
    if (aiSynth) lines.push("", "> หมายเหตุ: ข้อความในส่วนภาพรวมเรียบเรียงโดย AI โปรดตรวจสอบกับแหล่งข้อมูลต้นทางด้านล่าง");
    if (intro) lines.push("", intro.trim());
    if (analogy) lines.push("", `**คำอธิบายเปรียบเทียบ:** ${analogy.trim()}`);
    if (research_basis) lines.push("", `**พื้นฐานงานวิจัย:** ${research_basis.trim()}`);
    if (expert) lines.push("", `**ผู้เชี่ยวชาญ/แหล่งความรู้:** ${expert.trim()}`);
  }

  const phases = result.learning_path?.phases ?? [];
  if (phases.length > 0) {
    lines.push("", "## เส้นทางการเรียนรู้");
    if (result.learning_path?.subtitle) lines.push("", result.learning_path.subtitle.trim());
    phases.forEach((phase, pi) => {
      lines.push("", `### Phase ${pi + 1}: ${phase.name}`);
      if (phase.intro) lines.push(`_${phase.intro.trim()}_`);
      for (const mod of phase.modules ?? []) {
        const scraped = parseScrapedTitle(mod.title);
        const t = shownText(scraped.title, mod.title_ai_th);
        const abs = mod.abstract ? shownText(mod.abstract, mod.abstract_ai_th) : undefined;
        const kw = shownKeywords(mod.keywords ?? [], mod.keywords_ai_th);
        const url = safeHref(mod.url);

        lines.push("", `#### ${t.text}`);
        if (t.original) lines.push(`- **ชื่อต้นฉบับ (EN) — ชื่อไทยแปลโดย AI:** ${t.original}`);
        const meta: string[] = [];
        if (mod.source) meta.push(SOURCE_LABELS[mod.source as keyof typeof SOURCE_LABELS] ?? mod.source);
        if (mod.year) meta.push(`ปี ${mod.year}`);
        const diff = mod.difficulty ? DIFFICULTY_TH[mod.difficulty] : undefined;
        if (diff) meta.push(`ระดับ${diff}`);
        if (meta.length > 0) lines.push(`- **ข้อมูล:** ${meta.join(" · ")}`);
        if (mod.authors?.length) lines.push(`- **ผู้จัดทำ:** ${mod.authors.join(", ")}`);
        const teaches = (mod.teaches ?? []).flatMap((id) => learningConceptName(id) ?? []);
        const needs = (mod.needs ?? []).flatMap((id) => learningConceptName(id) ?? []);
        if (teaches.length > 0) lines.push(`- **สอนเรื่อง:** ${teaches.join(", ")}`);
        if (needs.length > 0) lines.push(`- **ควรรู้ก่อน:** ${needs.join(", ")}`);
        if (kw.tags.length > 0) lines.push(`- **คำสำคัญ:** ${kw.tags.join(", ")}`);
        if (url) lines.push(`- **ลิงก์ต้นทาง:** ${url}`);
        if (abs?.text) {
          lines.push("", abs.text.trim());
          if (abs.original) lines.push("", `> บทคัดย่อต้นฉบับ (EN): ${abs.original.trim()}`);
        } else if (mod.desc && !/^https?:\/\//i.test(mod.desc.trim())) {
          lines.push("", mod.desc.trim());
        }
      }
    });
  }

  const edges = result.knowledge_graph?.edges ?? [];
  if (edges.length > 0) {
    lines.push("", "## ความสัมพันธ์ในแผนที่ความรู้", "");
    const seen = new Set<string>();
    for (const e of edges) {
      const sentence = edgeSentence(e.from, e.type, e.to);
      if (seen.has(sentence)) continue;
      seen.add(sentence);
      lines.push(`- ${sentence} _(${originText(e.origin)})_`);
    }
  }

  const evidence = result.evidence ?? [];
  if (evidence.length > 0) {
    lines.push("", "## หลักฐานอ้างอิงจากแหล่งข้อมูล มก.", "");
    evidence.forEach((item, i) => {
      const t = shownText(parseScrapedTitle(item.title).title, item.title_ai_th);
      const snip = item.snippet ? shownText(item.snippet, item.snippet_ai_th) : undefined;
      const source = SOURCE_LABELS[item.source] ?? item.source;
      const url = safeHref(item.url);
      lines.push(`${i + 1}. **[${source}] ${t.text}**${url ? ` — ${url}` : ""}`);
      if (t.original) lines.push(`   - ชื่อต้นฉบับ (EN): ${t.original}`);
      if (snip?.text) lines.push(`   - ${snip.text.trim()}`);
    });
  }

  return lines.join("\n") + "\n";
}

/** Formats a single topic detail card as Markdown for pasting into an AI assistant. */
export function topicToMarkdown(detail: TopicDetail, query?: string, exportedAt?: string): string {
  const date = exportedAt ?? new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# ${detail.title}`,
    "",
    `- **แหล่งข้อมูล:** KU Phumpanya (https://phumpanya.ku.ac.th)`,
  ];
  if (query?.trim()) lines.push(`- **คำค้นหา:** ${query.trim()}`);
  if (detail.badge) lines.push(`- **หมวด/หัวข้อ:** ${detail.badge}`);
  if (detail.titleOriginal) lines.push(`- **ชื่อต้นฉบับ (EN) — ชื่อไทยแปลโดย AI:** ${detail.titleOriginal}`);
  if (detail.tags.length > 0) lines.push(`- **คำสำคัญ:** ${detail.tags.map((t) => t.label).join(", ")}`);
  if (detail.sourceUrl) lines.push(`- **ลิงก์ต้นทาง:** ${detail.sourceUrl}`);
  lines.push(`- **วันที่ส่งออก:** ${date}`);

  if (detail.summary) lines.push("", "## สรุปย่อ", "", detail.summary);

  const body = detail.bodyFull ?? detail.body;
  if (body.length > 0) {
    lines.push("", "## รายละเอียด");
    if (detail.bodyOriginal) lines.push("", "> บทคัดย่อภาษาไทยด้านล่างแปลโดย AI จากต้นฉบับภาษาอังกฤษ");
    for (const p of body) lines.push("", p);
    if (detail.bodyOriginal) lines.push("", "### ต้นฉบับภาษาอังกฤษ", "", detail.bodyOriginal);
  }

  if (detail.research) {
    lines.push("", `## ${detail.research.heading}`, "", ...detail.research.paragraphs);
  }
  if (detail.expert) {
    lines.push("", `**${detail.expert.heading}**${detail.expert.value}`);
  }
  if (detail.mapEdges.length > 0) {
    lines.push("", "## ความสัมพันธ์ที่เกี่ยวข้อง", "");
    const seen = new Set<string>();
    for (const e of detail.mapEdges) {
      const sentence = edgeSentence(e.from, e.type, e.to);
      if (seen.has(sentence)) continue;
      seen.add(sentence);
      lines.push(`- ${sentence}`);
    }
  }

  return lines.join("\n") + "\n";
}
