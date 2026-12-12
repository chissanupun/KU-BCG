"use client";

import { useEffect, useRef, useState } from "react";
import { FONT } from "./roadmap/tokens";

export default function ExportMarkdownButton({
  getMarkdown,
  inline = false,
}: {
  getMarkdown: () => string;
  inline?: boolean;
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const flash = (next: "copied" | "failed") => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopyState(next);
    timerRef.current = setTimeout(() => setCopyState("idle"), 1800);
  };

  const copy = async () => {
    const md = getMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      flash("copied");
    } catch {
      flash("failed");
    }
  };

  const label =
    copyState === "copied"
      ? "คัดลอกแล้ว"
      : copyState === "failed"
        ? "คัดลอกไม่สำเร็จ"
        : "คัดลอกข้อมูลเป็น Markdown สำหรับ AI";

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: inline ? 0 : 16 }}>
      <button
        type="button"
        onClick={copy}
        data-testid="export-md-copy"
        aria-label={label}
        title={label}
        className="hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.96] transition-all"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 32,
          height: 32,
          borderRadius: 8,
          border: "none",
          background: "transparent",
          color: copyState === "copied" ? "#3b6347" : "var(--ku-text-muted)",
          cursor: "pointer",
        }}
      >
        {copyState === "copied" ? (
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="9" width="11" height="11" rx="2.5" />
            <path d="M9 9V6.5A2.5 2.5 0 0 1 11.5 4h6A2.5 2.5 0 0 1 20 6.5v6A2.5 2.5 0 0 1 17.5 15H15" />
          </svg>
        )}
      </button>
      {copyState !== "idle" && (
        <span style={{ fontFamily: FONT, fontSize: 12, color: copyState === "failed" ? "#dc2626" : "var(--ku-text-muted)" }}>
          {copyState === "copied" ? "คัดลอกเป็น Markdown แล้ว" : "คัดลอกไม่สำเร็จ"}
        </span>
      )}
    </div>
  );
}
