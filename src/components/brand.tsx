import { BUSINESS } from "@/lib/business";

export function BusinessMark({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="grid size-9 place-items-center rounded-lg bg-malva font-display text-sm font-bold text-white">
        {BUSINESS.initials}
      </div>
      <div className="leading-tight">
        <div className="font-display text-[15px] font-bold">{BUSINESS.name}</div>
        <div className={`text-xs ${tone === "light" ? "opacity-70" : "text-gris"}`}>{BUSINESS.tagline}</div>
      </div>
    </div>
  );
}
