"use client";

import { motion } from "framer-motion";
import { AI_ABSTRACT_BADGE_TEXT, AI_BADGE_TEXT, shownText } from "@/lib/aiTranslation";
import { parseScrapedTitle } from "@/lib/docClean";
import { SOURCE_LABELS, safeHref } from "@/lib/resultView";
import type { EvidenceItem } from "@/lib/types";
import AiBadge from "../components/AiBadge";
import { FONT, fadeIn } from "../components/roadmap/tokens";

export default function EvidenceCard({ item, index }: { item: EvidenceItem; index: number }) {
  const href = safeHref(item.url);
  const title = shownText(parseScrapedTitle(item.title).title, item.title_ai_th);
  const snippet = item.snippet ? shownText(item.snippet, item.snippet_ai_th) : undefined;
  const translated = Boolean(title.original || snippet?.original);
  return (
    <motion.article
      {...fadeIn(0.16 + index * 0.02)}
      style={{
        background: "var(--ku-card-bg)", border: "0.5px solid var(--ku-card-border)",
        borderRadius: 10, padding: "16px 20px", overflowWrap: "anywhere",
      }}
    >
      <span
        style={{
          display: "inline-block", fontFamily: FONT, fontSize: 12, color: "var(--ku-text)",
          background: "var(--ku-tag-bg)", border: "0.5px solid var(--ku-tag-border)", borderRadius: 6, padding: "2px 8px",
        }}
      >
        {SOURCE_LABELS[item.source] ?? item.source}
      </span>
      {item.source === "KU_NonDegree" && (
        <span
          style={{
            display: "inline-block", marginLeft: 6, fontFamily: FONT, fontSize: 12, color: "var(--ku-text-muted)",
            border: "0.5px solid var(--ku-tag-border)", borderRadius: 6, padding: "2px 8px",
          }}
        >
          ชุดวิชาระยะสั้น
        </span>
      )}
      <p style={{ fontFamily: FONT, fontSize: 14, fontWeight: 600, color: "var(--ku-text)", marginTop: 8 }}>{title.text}</p>
      {title.original && (
        <p lang="en" style={{ fontFamily: FONT, fontSize: 12, lineHeight: "18px", color: "var(--ku-text-muted)", marginTop: 2 }}>{title.original}</p>
      )}
      {snippet && (
        <p style={{ fontFamily: FONT, fontSize: 13, lineHeight: "20px", color: "var(--ku-text-muted)", marginTop: 6 }}>
          {snippet.text}
        </p>
      )}
      {translated && (
        <div style={{ marginTop: 6 }}>
          <AiBadge
            text={title.original ? AI_BADGE_TEXT : AI_ABSTRACT_BADGE_TEXT}
            translation={item.ai_translation}
          />
        </div>
      )}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-80 transition-opacity"
          style={{
            display: "inline-block", marginTop: 12, fontFamily: FONT, fontSize: 13, fontWeight: 500,
            color: "var(--ku-text)", border: "0.5px solid var(--ku-nav-active-border)", borderRadius: 6, padding: "4px 12px", textDecoration: "none",
          }}
        >
          {item.source === "KU_NonDegree" ? "ดูชุดวิชาที่ sis.ku.ac.th →" : "ดูแหล่งข้อมูลต้นทาง →"}
        </a>
      )}
    </motion.article>
  );
}
