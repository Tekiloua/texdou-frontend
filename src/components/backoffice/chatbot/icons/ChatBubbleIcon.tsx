import type { SVGProps } from "react"

/** Bulle de conversation expressive : une forme distincte du T et du robot. */
export function ChatBubbleIcon({ className = "size-7 text-primary", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false" className={className} {...props}>
      <path d="M60 12 C88 12 109 32 109 57 C109 85 88 104 60 104 C52 104 44 102 38 99 L17 106 L23 83 C15 74 11 66 11 57 C11 32 32 12 60 12Z" fill="currentColor" />
      <rect x="26" y="37" width="68" height="38" rx="17" fill="var(--primary-foreground)" />
      <ellipse cx="44" cy="56" rx="7" ry="10" fill="currentColor" />
      <ellipse cx="76" cy="56" rx="7" ry="10" fill="currentColor" />
      <path d="M53 66 Q60 71 67 66" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
