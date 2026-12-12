"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AI_ABSTRACT_BADGE_TEXT } from "@/lib/aiTranslation";
import { topicToMarkdown } from "@/lib/exportMarkdown";
import { toKnowledgeGraph, type TopicDetail } from "@/lib/topic";
import AiBadge from "../AiBadge";
import ExportMarkdownButton from "../ExportMarkdownButton";
import AppShell from "../AppShell";
import { PRIMARY, FONT, fadeIn } from "../roadmap/tokens";
import CompleteToggle from "../roadmap/CompleteToggle";
import MapTab from "@/app/learn/MapTab";

/**
 * Progress for the roadmap this card belongs to. `completed` is this card alone;
 * the percentage and counts cover the whole roadmap, so the bar here reads the
 * same as the one on /learn.
 */
export type TopicProgress = {
  percent?: number;
  completedCount: number;
  total: number;
  completed: boolean;
  onToggle: () => void;
};

/** Where this card was opened from: search → learning-path tab → phase → this card. Each step but the last links back. */
export type TopicTrail = {
  query: string;
  queryHref: string;
  pathHref: string;
  phase: string;
  /** The learning-path tab scrolled to this card's phase; also where the back button goes. */
  phaseHref: string;
  card: string;
};

function Breadcrumb({ trail, action }: { trail: TopicTrail; action?: ReactNode }) {
  const sep = <span aria-hidden style={{ margin: "0 6px", color: "var(--ku-text-muted)", fontWeight: 400 }}>›</span>;
  const headingLink = { color: "var(--ku-text)", textDecoration: "none" } as const;
  return (
    <motion.header
      {...fadeIn(0)}
      className="flex items-center"
      style={{ marginBottom: 20, gap: 8, maxWidth: 569 }}
    >
      <Link
        href={trail.phaseHref}
        data-testid="topic-back"
        aria-label="กลับไปเส้นทางการเรียนรู้"
        title="กลับไปเส้นทางการเรียนรู้"
        className="hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.96] transition-all shrink-0"
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 32, height: 32, borderRadius: 8, color: "var(--ku-text-muted)", textDecoration: "none",
        }}
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </Link>
      <nav
        aria-label="ตำแหน่งของหน้านี้"
        data-testid="topic-breadcrumb"
        style={{
          flex: "1 1 0%", minWidth: 0,
          fontFamily: FONT, fontSize: 16, fontWeight: 600, lineHeight: "24px",
          color: "var(--ku-text)", overflowWrap: "anywhere",
        }}
      >
        <Link href={trail.queryHref} className="hover:underline" style={headingLink}>ค้นหา “{trail.query}”</Link>
        {sep}
        <Link href={trail.phaseHref} className="hover:underline" style={headingLink}>{trail.phase}</Link>
      </nav>
      {action && <div className="shrink-0">{action}</div>}
    </motion.header>
  );
}

/**
 * The single topic-detail renderer. The curated default and any GraphRAG card
 * flow through here — only the `detail` prop differs. `notice` swaps the body for
 * a loading/error message while keeping the chrome identical.
 *
 * Blocks with no data (research, expert, tags, mind map) are omitted rather than
 * rendered empty, the same rule the roadmap's progress track follows.
 */
export default function TopicView({
  detail,
  notice,
  progress,
  trail,
  aiNote,
}: {
  detail?: TopicDetail | null;
  notice?: ReactNode;
  /** Absent on curated topics, which have no stored roadmap to record against. */
  progress?: TopicProgress;
  /** Replaces the phase badge with a path back to the search and its learning-path tab. */
  trail?: TopicTrail;
  /** Shown only inside the detail page when the parent search was AI-synthesized (specific query). */
  aiNote?: ReactNode;
}) {
  // Collapsed by default: the shortened body is the point, and a card that opens
  // already expanded would be the wall of text it replaced.
  const [showFull, setShowFull] = useState(false);
  const showTrail = Boolean(trail && detail) && !notice;
  const hasBadge = !showTrail && Boolean(detail?.badge) && !notice;
  const paragraphs = (showFull && detail?.bodyFull ? detail.bodyFull : detail?.body) ?? [];
  return (
    <AppShell>
      <div style={{ fontFamily: FONT, paddingBottom: 60 }} className={hasBadge || showTrail ? "pt-6! min-[1025px]:pt-[134px]!" : "pt-6! min-[1025px]:pt-[209px]!"}>
        <div style={{ marginLeft: "clamp(24px, 16vw, 226px)", marginRight: 24, maxWidth: 606 }}>
        {showTrail && trail && detail && (
          <Breadcrumb
            trail={trail}
            action={<ExportMarkdownButton inline getMarkdown={() => topicToMarkdown(detail, trail.query)} />}
          />
        )}
        {hasBadge && detail?.badge && (
          <motion.div
            {...fadeIn(0)}
            style={{
              marginBottom: 20, marginLeft: "auto", minHeight: 44, maxWidth: "100%",
              ...(detail.badgeWidth
                ? { width: detail.badgeWidth }
                : { minWidth: 139, padding: "0 16px", width: "fit-content" }),
              background: "var(--ku-tag-bg)", border: "0.5px solid var(--ku-tag-border)",
              borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <p style={{ fontFamily: FONT, fontSize: 13, fontWeight: 500, lineHeight: "20px", color: "var(--ku-text)", textAlign: "center" }}>
              {detail.badge}
            </p>
          </motion.div>
        )}

          {notice ? (
            <div style={{ fontFamily: FONT, fontSize: 14, lineHeight: "22px" }}>{notice}</div>
          ) : detail ? (
            <>
              {aiNote}
              <motion.div
                {...fadeIn(0.06)}
                style={{
                  width: "100%", maxWidth: 569, marginBottom: 20,
                  background: "var(--ku-overview-bg)", border: "0.5px solid var(--ku-overview-border)", borderRadius: 8,
                  padding: "25px 24px 16px", position: "relative",
                }}
              >
                {detail.estimatedHours && (
                  <p style={{ fontFamily: FONT, fontSize: 14, fontWeight: 500, lineHeight: "20px", color: "var(--ku-text-muted)" }}>
                    {detail.estimatedHours}
                  </p>
                )}
                {detail.hoursCaption && (
                  <p style={{ fontFamily: FONT, fontSize: 13, lineHeight: "20px", color: "var(--ku-text-muted)", marginTop: 2 }}>
                    {detail.hoursCaption}
                  </p>
                )}
                <div style={{ marginTop: 16, width: 375, maxWidth: "100%", height: 4, background: "var(--ku-progress-track)", borderRadius: 12 }}>
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, progress?.percent ?? detail.progress ?? 0))}%`,
                      height: "100%", background: "var(--ku-progress-fill)", borderRadius: 12,
                    }}
                  />
                </div>
                {progress && progress.total > 0 && (
                  <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", width: 375, maxWidth: "100%" }}>
                    <CompleteToggle
                      completed={progress.completed}
                      onToggle={progress.onToggle}
                      label={progress.completed ? "เรียนจบแล้ว" : "ทำเครื่องหมายว่าเรียนจบ"}
                      size={20}
                    />
                    <span style={{ fontFamily: FONT, fontSize: 12, lineHeight: "18px", color: "var(--ku-text-muted)" }}>
                      {`${progress.completedCount}/${progress.total} หัวข้อ · ${progress.percent ?? 0}%`}
                    </span>
                  </div>
                )}
              </motion.div>

              {detail.tags.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20, maxWidth: 569 }}>
                  {detail.tags.map((tag, i) => (
                    <motion.div
                      key={`${tag.label}-${i}`}
                      {...fadeIn(0.1 + i * 0.055)}
                      style={{
                        height: 30,
                        ...(tag.width ? { width: tag.width } : { minWidth: 98, padding: "0 14px" }),
                        background: "var(--ku-tag-bg)", border: "0.5px solid var(--ku-tag-border)",
                        borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <span style={{ fontFamily: FONT, fontSize: 13, lineHeight: "20px", color: "var(--ku-text)", whiteSpace: "nowrap" }}>
                        {tag.label}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                <motion.div
                  {...fadeIn(0.14)}
                  style={{
                    minWidth: 121, height: 30, padding: "0 12px",
                    background: PRIMARY, borderRadius: 6,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "var(--ku-badge-shadow)", flexShrink: 0,
                  }}
                >
                  <span style={{ fontFamily: FONT, fontSize: 13, fontWeight: 600, color: "#ffffff" }}>{detail.sectionLabel}</span>
                </motion.div>
                <motion.p
                  {...fadeIn(0.14)}
                  style={{ fontFamily: FONT, fontSize: 15, fontWeight: 600, lineHeight: "24px", color: "var(--ku-text)", maxWidth: 434 }}
                >
                  {detail.title}
                </motion.p>
              </div>

              {(detail.titleOriginal || detail.aiTranslated) && (
                <motion.div {...fadeIn(0.16)} style={{ marginBottom: 12, maxWidth: 448 }}>
                  {detail.titleOriginal && (
                    <p lang="en" style={{ fontFamily: FONT, fontSize: 12, lineHeight: "18px", color: "var(--ku-text-muted)", marginBottom: 4 }}>
                      {detail.titleOriginal}
                    </p>
                  )}
                  {detail.aiTranslated && <AiBadge translation={detail.aiTranslation} />}
                </motion.div>
              )}

              {detail.summary && (
                <motion.p
                  {...fadeIn(0.18)}
                  style={{
                    fontFamily: FONT, fontSize: 13, lineHeight: "21px", color: "var(--ku-text-muted)",
                    marginBottom: 20, maxWidth: 448,
                    // The gist is built as two lines: what the record is, then what it measured.
                    whiteSpace: "pre-line",
                  }}
                >
                  {detail.summary}
                </motion.p>
              )}

              {paragraphs.length > 0 && (
                <motion.div {...fadeIn(0.2)} style={{ maxWidth: 507, marginBottom: 32 }}>
                  {!detail.aiTranslated && detail.bodyOriginal && (
                    <div style={{ marginBottom: 8 }}>
                      <AiBadge text={AI_ABSTRACT_BADGE_TEXT} translation={detail.aiTranslation} />
                    </div>
                  )}
                  {paragraphs.map((paragraph, i) => (
                    <p
                      key={i}
                      style={{
                        fontFamily: FONT, fontSize: 14, lineHeight: "24px", color: "var(--ku-text)",
                        marginBottom: i === paragraphs.length - 1 ? 0 : 8,
                      }}
                    >
                      {paragraph}
                    </p>
                  ))}
                  {detail.bodyOriginal && (
                    <details style={{ marginTop: 10 }}>
                      <summary style={{ cursor: "pointer", fontFamily: FONT, fontSize: 13, lineHeight: "21px", color: "var(--ku-text-muted)" }}>
                        ดูต้นฉบับภาษาอังกฤษ
                      </summary>
                      <p lang="en" style={{ fontFamily: FONT, fontSize: 13, lineHeight: "21px", color: "var(--ku-text-muted)", marginTop: 6 }}>
                        {detail.bodyOriginal}
                      </p>
                    </details>
                  )}
                  {detail.bodyFull && (
                    <button
                      type="button"
                      onClick={() => setShowFull((open) => !open)}
                      style={{
                        marginTop: 10, background: "transparent", border: "none", padding: 0,
                        cursor: "pointer", fontFamily: FONT, fontSize: 13, lineHeight: "21px",
                        color: "var(--ku-text-muted)", textDecoration: "underline",
                      }}
                    >
                      {showFull ? "ย่อบทคัดย่อ" : "ดูบทคัดย่อเต็ม"}
                    </button>
                  )}
                </motion.div>
              )}

              {detail.research && (
                <>
                  <motion.div {...fadeIn(0.24)} style={{ width: "100%", maxWidth: 562, height: 1, background: "var(--ku-divider-line)", opacity: 0.5, marginBottom: 22 }} />
                  <motion.div {...fadeIn(0.26)} style={{ maxWidth: 507, marginBottom: 40 }}>
                    <p style={{ fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: "22px", color: "var(--ku-text)", marginBottom: 8 }}>
                      {detail.research.heading}
                    </p>
                    {detail.research.paragraphs.map((paragraph, i) => (
                      <p
                        key={i}
                        style={{
                          fontFamily: FONT, fontSize: 13, lineHeight: "21px", color: "var(--ku-text-muted)",
                          marginBottom: i === detail.research!.paragraphs.length - 1 ? 0 : 8,
                        }}
                      >
                        {paragraph}
                      </p>
                    ))}
                  </motion.div>
                </>
              )}

              {(detail.expert || detail.sourceUrl) && (
                <>
                  <motion.div {...fadeIn(0.3)} style={{ width: "100%", maxWidth: 562, height: 1, background: "var(--ku-divider-line)", opacity: 0.5, marginBottom: 22 }} />
                  <motion.div {...fadeIn(0.32)} style={{ maxWidth: 477, marginBottom: 48 }}>
                    {detail.expert && (
                      <p style={{ fontFamily: FONT, fontSize: 14, lineHeight: "24px", color: "var(--ku-text)" }}>
                        <span style={{ fontWeight: 600 }}>{detail.expert.heading}</span>
                        <span style={{ fontWeight: 400, color: "var(--ku-text-muted)" }}>{detail.expert.value}</span>
                      </p>
                    )}
                    {detail.sourceUrl && (
                      <a
                        href={detail.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={detail.sourceUrl}
                        style={{
                          display: "inline-block", marginTop: detail.expert ? 8 : 0,
                          fontFamily: FONT, fontSize: 13, lineHeight: "21px",
                          color: "var(--ku-text-muted)", textDecoration: "underline",
                        }}
                      >
                        เปิดแหล่งข้อมูลต้นฉบับ
                      </a>
                    )}
                  </motion.div>
                </>
              )}

              {detail.mapNodes.length > 1 && (
                <motion.div {...fadeIn(0.36)}>
                  <p style={{ fontFamily: FONT, fontSize: 15, fontWeight: 600, color: "var(--ku-text)", marginBottom: 16 }}>{detail.mapTitle}</p>
                  <MapTab graph={toKnowledgeGraph(detail.mapNodes, detail.mapEdges)} />
                </motion.div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
