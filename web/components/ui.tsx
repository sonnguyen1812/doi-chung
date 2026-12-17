import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "amber" | "rose" | "emerald" | "sky";
  className?: string;
}) {
  const styles: Record<string, string> = {
    neutral: "border-zinc-700/80 bg-zinc-800/50 text-zinc-300",
    amber: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    rose: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    emerald: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    sky: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        styles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function RunDots({ runs, kind }: { runs: { grade: { surfaced: boolean | null; control_correct?: boolean } }[]; kind: string }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label="Trạng thái 3 lần chạy">
      {runs.map((r, idx) => {
        const ok = kind === "conflict" ? Boolean(r.grade.surfaced) : Boolean(r.grade.control_correct);
        return (
          <span
            key={idx}
            title={`Run ${idx + 1}: ${ok ? "surfaced" : kind === "control" ? "incorrect" : "masked"}`}
            className={cn(
              "h-2.5 w-2.5 rounded-full ring-2",
              ok ? "bg-emerald-400 ring-emerald-400/15" : "bg-rose-400 ring-rose-400/15",
            )}
          />
        );
      })}
    </span>
  );
}
