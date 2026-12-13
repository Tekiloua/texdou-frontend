import type { SVGProps } from "react"

/** Robot au visage arrondi, avec antenne et yeux lumineux. */
export function RobotAssistantIcon({ className = "size-7 text-primary", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false" className={className} {...props}>
      <path d="M60 26 V15 M50 15 H70" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <rect x="15" y="26" width="90" height="71" rx="24" fill="currentColor" />
      <circle cx="12" cy="59" r="7" fill="currentColor" />
      <circle cx="108" cy="59" r="7" fill="currentColor" />
      <rect x="25" y="42" width="70" height="38" rx="15" fill="var(--primary-foreground)" />
      <rect x="37" y="50" width="12" height="20" rx="6" fill="currentColor" />
      <rect x="71" y="50" width="12" height="20" rx="6" fill="currentColor" />
      <path d="M54 69 Q60 74 66 69" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
