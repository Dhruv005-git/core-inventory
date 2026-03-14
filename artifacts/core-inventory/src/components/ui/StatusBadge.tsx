import { cn } from "@/lib/utils";

type Status = "draft" | "waiting" | "ready" | "done" | "cancelled";

const statusStyles: Record<Status, string> = {
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  waiting: "bg-amber-50 text-amber-700 border-amber-200",
  ready: "bg-blue-50 text-blue-700 border-blue-200",
  done: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const normalizedStatus = (status.toLowerCase() as Status) || "draft";
  const style = statusStyles[normalizedStatus] || statusStyles.draft;
  
  return (
    <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium border capitalize", style, className)}>
      {status}
    </span>
  );
}
