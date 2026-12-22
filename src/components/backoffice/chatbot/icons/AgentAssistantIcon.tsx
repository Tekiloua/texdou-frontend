import type { SVGProps } from "react"

/**
 * Icône chatbot : agent douanier inspiré d'un pictogramme d'uniforme.
 * - Silhouette proche de la référence fournie par l'utilisateur.
 * - Pas de texte ni de watermark.
 * - Couleurs adaptées au thème : le bleu principal suit currentColor,
 *   les détails utilisent des variables de thème pour rester lisibles.
 */
export function AgentAssistantIcon({
  className = "size-7 text-primary",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {/* képi */}
      <path
        d="M34 33C40 18 53 10 64 10C75 10 88 18 94 33C97 40 95 45 91 47C84 51 75 54 64 54C53 54 44 51 37 47C33 45 31 40 34 33Z"
        fill="currentColor"
      />
      <path
        d="M39 31C46 26 55 23 64 23C73 23 82 26 89 31V40C81 35 73 32 64 32C55 32 47 35 39 40V31Z"
        fill="color-mix(in srgb, currentColor 78%, white 22%)"
      />
      <path
        d="M39 40C46 35 55 32 64 32C73 32 82 35 89 40V45C83 43 75 41 64 41C53 41 45 43 39 45V40Z"
        fill="var(--primary-foreground)"
        opacity="0.16"
      />
      <ellipse
        cx="64"
        cy="42.5"
        rx="26"
        ry="9.5"
        fill="#0A0A0A"
        opacity="0.92"
      />
      <path
        d="M61 19.5H67"
        stroke="var(--primary-foreground)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.5"
      />
      <path
        d="M60 20.5C61.8 18.9 63.6 18.2 64 18.2C64.4 18.2 66.2 18.9 68 20.5C69.3 21.7 70.8 22 72.2 22H73.8C73.2 23.8 71.8 25 70 25H58C56.2 25 54.8 23.8 54.2 22H55.8C57.2 22 58.7 21.7 60 20.5Z"
        fill="#F6C915"
      />
      <circle cx="64" cy="21.6" r="1.7" fill="#7A5A00" />

      {/* tête */}
      <path
        d="M46 48C46 38 54 33 64 33C74 33 82 38 82 48V68C82 78 74 88 64 88C54 88 46 78 46 68V48Z"
        fill="#EAD0B3"
      />
      <path
        d="M64 33C74 33 82 38 82 48V67C76 76 70 81 64 83C58 81 52 76 46 67V48C46 38 54 33 64 33Z"
        fill="#E8CCAE"
      />
      <ellipse cx="45.3" cy="54" rx="3.3" ry="5.2" fill="#E8CCAE" />
      <ellipse cx="82.7" cy="54" rx="3.3" ry="5.2" fill="#E8CCAE" />

      {/* col / chemise */}
      <path d="M55 82H73L70 96H58L55 82Z" fill="var(--primary-foreground)" />
      <path d="M60.5 82H67.5L71 104H57L60.5 82Z" fill="#2C0D6B" />
      <path d="M64 89 68.5 94 64 98.5 59.5 94 64 89Z" fill="#2C0D6B" />

      {/* veste */}
      <path
        d="M33 112C33 101 39 91 50 86L58 82L64 107L70 82L78 86C89 91 95 101 95 112V116H33V112Z"
        fill="currentColor"
      />
      <path
        d="M50 86 39 101 52 101 45.5 116H33V112C33 101 39 91 50 86Z"
        fill="color-mix(in srgb, currentColor 78%, black 22%)"
      />
      <path
        d="M78 86 89 101 76 101 82.5 116H95V112C95 101 89 91 78 86Z"
        fill="color-mix(in srgb, currentColor 78%, black 22%)"
      />
      <path
        d="M58 82 48 88 56.5 116H64L58 82Z"
        fill="var(--primary-foreground)"
      />
      <path
        d="M70 82 80 88 71.5 116H64L70 82Z"
        fill="var(--primary-foreground)"
      />

      {/* épaulettes */}
      <path d="M45 85H32L26 91L38 95L45 85Z" fill="#0D0D10" />
      <path d="M83 85H96L102 91L90 95L83 85Z" fill="#0D0D10" />
      <path d="M31.5 89.2 36.4 87 38.1 89.6 33.2 91.8Z" fill="#F6C915" />
      <path d="M35.9 91 40.8 88.8 42.5 91.4 37.6 93.6Z" fill="#F6C915" />
      <path d="M40.3 92.9 45.2 90.7 46.9 93.3 42 95.5Z" fill="#F6C915" />
      <path d="M96.5 89.2 91.6 87 89.9 89.6 94.8 91.8Z" fill="#F6C915" />
      <path d="M92.1 91 87.2 88.8 85.5 91.4 90.4 93.6Z" fill="#F6C915" />
      <path d="M87.7 92.9 82.8 90.7 81.1 93.3 86 95.5Z" fill="#F6C915" />

      {/* insigne poitrine */}
      <path
        d="M77.8 103.4C79.1 102.2 80.5 101.7 80.8 101.7C81.1 101.7 82.5 102.2 83.8 103.4C84.7 104.2 85.8 104.4 86.8 104.4H88C87.6 105.8 86.6 106.7 85.3 106.7H76.3C75 106.7 74 105.8 73.6 104.4H74.8C75.8 104.4 76.9 104.2 77.8 103.4Z"
        fill="#F6C915"
      />
      <circle cx="80.8" cy="104.1" r="1.1" fill="#7A5A00" />
    </svg>
  )
}
