import type { SVGProps } from "react"

/**
 * Identité visuelle du chatbot TEXDOU : lettre T sculptée, yeux expressifs,
 * reflets et sourire discret. Aucun coloris fixe : la silhouette utilise
 * text-primary et les détails utilisent --primary-foreground du thème Shadcn.
 *
 * Exemple : <TexdouAssistantIcon className="size-6 text-primary" />
 */
export function TexdouAssistantIcon({
  className = "size-5 text-primary",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {/* T légèrement cintré, coins doux et pied effilé. */}
      <path
        d="M22 19 Q60 12 98 19 Q108 21 108 32 L106 44 Q105 53 94 53 L76 52 L75 94 Q75 105 64 106 L56 106 Q45 105 45 94 L44 52 L26 53 Q15 53 14 44 L12 32 Q12 21 22 19Z"
        fill="currentColor"
      />
      {/* Reflet supérieur discret. */}
      <path
        d="M23 23 Q60 17 97 23"
        stroke="var(--primary-foreground)"
        strokeWidth="2.5"
        opacity="0.32"
        strokeLinecap="round"
      />
      {/* Deux grands yeux, visibles même dans les petites icônes. */}
      <ellipse cx="39" cy="37" rx="12" ry="12.5" fill="var(--primary-foreground)" />
      <ellipse cx="81" cy="37" rx="12" ry="12.5" fill="var(--primary-foreground)" />
      <ellipse cx="41.5" cy="38" rx="5.8" ry="7.2" fill="currentColor" />
      <ellipse cx="83.5" cy="38" rx="5.8" ry="7.2" fill="currentColor" />
      <circle cx="39.8" cy="35.5" r="2.2" fill="var(--primary-foreground)" />
      <circle cx="81.8" cy="35.5" r="2.2" fill="var(--primary-foreground)" />
      {/* Expression accueillante, sans excès. */}
      <path
        d="M53 77 Q60 81 67 77"
        stroke="var(--primary-foreground)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M51 96 Q60 100 69 96"
        stroke="var(--primary-foreground)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.4"
      />
    </svg>
  )
}
