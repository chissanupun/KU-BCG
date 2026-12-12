"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { googleLoginUrl } from "@/lib/api";
import { useSearchResult } from "@/lib/useSearchResult";
import { useLearningProgress } from "@/lib/useLearningProgress";
import { isAiSynthesized } from "@/lib/exportMarkdown";
import { topicFromGraphRag } from "@/lib/topic";
import AiGeneratedNote from "../components/AiGeneratedNote";
import TopicView from "../components/topic/TopicView";

const PRIMARY = "#3b6347";

function toIndex(raw: string | null): number {
  const value = raw?.trim();
  return value && /^\d+$/.test(value) ? Number(value) : 0;
}

function TopicPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawHistoryId = searchParams.get("h")?.trim();
  const historyId = rawHistoryId && /^\d+$/.test(rawHistoryId) ? Number(rawHistoryId) : undefined;
  const phaseIndex = toIndex(searchParams.get("p"));
  const cardIndex = toIndex(searchParams.get("c"));

  // Read-only page: it replays a stored result and never runs a search, so no
  // `query` and no URL rewrite.
  const { result, query, loading, error } = useSearchResult({ historyId });

  const detail = useMemo(
    () => (result ? topicFromGraphRag(result, phaseIndex, cardIndex) : null),
    [result, phaseIndex, cardIndex],
  );

  // Same rows the roadmap reads, so ticking here moves the bar on /learn too.
  const { percent, completedCount, total, done, toggle, enabled } = useLearningProgress(historyId);
  const progress = enabled
    ? {
        percent,
        completedCount,
        total,
        completed: done(phaseIndex, cardIndex),
        onToggle: () => toggle(phaseIndex, cardIndex),
      }
    : undefined;

  // A topic is a card of a stored result; without `h` there is nothing to replay.
  useEffect(() => {
    if (historyId === undefined) router.replace("/");
  }, [historyId, router]);
  if (historyId === undefined) return null;

  if (loading) {
    return <TopicView notice={<span style={{ color: "var(--ku-text-muted)" }}>กำลังโหลด...</span>} />;
  }

  if (error) {
    return (
      <TopicView
        notice={
          <div>
            <p style={{ color: "#dc2626" }}>{error.message}</p>
            {error.status === 401 && (
              <button
                onClick={() => {
                  window.location.href = googleLoginUrl();
                }}
                className="hover:opacity-90 active:scale-[0.98] transition-all"
                style={{ marginTop: 12, background: PRIMARY, color: "white", fontSize: 14, borderRadius: 8, padding: "10px 20px" }}
              >
                เข้าสู่ระบบด้วย Google
              </button>
            )}
            {error.status === 403 && (
              <button
                onClick={() => router.push("/register")}
                className="hover:opacity-90 active:scale-[0.98] transition-all"
                style={{ marginTop: 12, background: PRIMARY, color: "white", fontSize: 14, borderRadius: 8, padding: "10px 20px" }}
              >
                ไปกรอกโปรไฟล์
              </button>
            )}
          </div>
        }
      />
    );
  }

  if (!detail) {
    return <TopicView notice={<span style={{ color: "var(--ku-text-muted)" }}>ไม่พบหัวข้อนี้ในเส้นทางการเรียนรู้</span>} />;
  }

  const trail = {
    query: query || result?.title || "",
    queryHref: `/learn?h=${historyId}`,
    pathHref: `/learn?h=${historyId}&tab=path`,
    phase: detail.badge,
    phaseHref: `/learn?h=${historyId}&tab=path#phase-${phaseIndex + 1}`,
    card: detail.title,
  };

  const aiNote =
    result && isAiSynthesized(result) ? (
      <AiGeneratedNote what="เนื้อหาที่เชื่อมโยงจากคำค้นนี้" evidence={result.evidence} model={result._meta?.models?.synth} />
    ) : undefined;

  return <TopicView detail={detail} progress={progress} trail={trail} aiNote={aiNote} />;
}

export default function TopicPage() {
  return (
    <Suspense fallback={null}>
      <TopicPageInner />
    </Suspense>
  );
}
