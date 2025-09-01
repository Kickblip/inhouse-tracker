export type MultiplierIconProps = {
  // 2x, 3x, etc.
  value?: number | string
  color?: "indigo" | "emerald" | "amber" | "rose" | "slate"
  className?: string
}

const colorMap = {
  indigo: "text-indigo-700 dark:text-indigo-300 ring-1 ring-inset ring-indigo-500/60",
  emerald: "text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/60",
  amber: "text-amber-800 dark:text-amber-300 ring-1 ring-inset ring-amber-500/60",
  rose: "text-rose-700 dark:text-rose-300 ring-1 ring-inset ring-rose-500/60",
  slate: "text-slate-800 dark:text-slate-200 ring-1 ring-inset ring-slate-500/60",
}

export default function MultiplierIcon({ value = 2, color = "indigo", className }: MultiplierIconProps) {
  return (
    <span
      role="img"
      className={`inline-flex select-none items-center justify-center font-semibold text-[11px] px-1.5 py-0.5 rounded-md shadow-sm ${colorMap[color]} ${className}`}
    >
      {value}
      <span className="ml-[1px]">×</span>
    </span>
  )
}
