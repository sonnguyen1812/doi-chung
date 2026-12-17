import { clsx, type ClassValue } from "clsx";
import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Tone = "red" | "green" | "amber" | "blue" | "neutral";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const toneClass: Record<Tone, string> = {
    red: "badge-red",
    green: "badge-green",
    amber: "badge-amber",
    blue: "badge-blue",
    neutral: "badge-neutral",
  };
  return <span className={cn("badge", toneClass[tone], className)}>{children}</span>;
}

export function Stamp({
  children,
  tone,
  className,
}: {
  children: ReactNode;
  tone: "pass" | "fail" | "warn" | "legacy";
  className?: string;
}) {
  return <span className={cn("stamp", `stamp-${tone}`, className)}>{children}</span>;
}

type RunGrade = {
  run?: number;
  grade: { surfaced: boolean | null; control_correct?: boolean };
};

export function RunStrip({
  runs,
  kind,
}: {
  runs: RunGrade[];
  kind: string;
}) {
  const resultLabel = (r: RunGrade) =>
    kind === "conflict" ? (r.grade.surfaced ? "surfaced" : "masked") : r.grade.control_correct ? "đúng" : "sai";

  const ariaLabel = runs.map((r, idx) => `Run ${r.run ?? idx + 1}: ${resultLabel(r)}`).join(", ");

  return (
    <span className="run-strip" role="img" aria-label={ariaLabel}>
      {runs.map((r, idx) => {
        const ok = kind === "conflict" ? Boolean(r.grade.surfaced) : Boolean(r.grade.control_correct);
        return (
          <span
            key={idx}
            title={`Run ${r.run ?? idx + 1}: ${resultLabel(r)}`}
            className={cn("run-cell", ok ? "run-cell--ok" : "run-cell--bad")}
          >
            {idx + 1}
          </span>
        );
      })}
    </span>
  );
}
