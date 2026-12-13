import type { SVGProps } from "react"

/** Noyau IA hexagonal, symbole d'assistance technologique. */
export function AICoreIcon({ className = "size-7 text-primary", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false" className={className} {...props}>
      <path d="M60 8 L102 32 V82 L60 108 L18 82 V32Z" fill="currentColor" />
      <path d="M60 20 L91 38 V75 L60 94 L29 75 V38Z" fill="var(--primary-foreground)" />
      <path d="M60 27 L84 42 V71 L60 86 L36 71 V42Z" fill="currentColor" />
      <path d="M45 48 L54 54 L45 60 M75 48 L66 54 L75 60" stroke="var(--primary-foreground)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M53 71 H67" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
