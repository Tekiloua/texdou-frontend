import { ArrowRight, FileText, Landmark, Scale } from "lucide-react"
import { Link } from "react-router"

const HIGHLIGHTS = [
  {
    icon: FileText,
    title: "Textes officiels",
    description: "Consultez les lois, décrets, circulaires et autres textes douaniers.",
  },
  {
    icon: Scale,
    title: "Cadre réglementaire",
    description: "Retrouvez les dispositions et procédures qui encadrent la douane.",
  },
  {
    icon: Landmark,
    title: "Référence institutionnelle",
    description: "Un espace dédié aux textes de la Direction Générale des Douanes.",
  },
] as const

export default function Home() {
  return (
    <main className="flex h-screen h-dvh max-h-screen max-h-dvh w-full flex-col overflow-x-hidden overflow-y-hidden bg-background text-foreground">
      {/* En-tête institutionnel */}
      <header className="shrink-0 border-b border-border/70 bg-background/95">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-8 sm:py-3">
          <img
            src="/logo-dgd.png"
            alt="Logo de la Direction Générale des Douanes"
            className="size-10 shrink-0 object-contain sm:size-12"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight sm:text-base">
              Direction Générale des Douanes
            </p>
            <p className="text-xs text-muted-foreground">
              République de Madagascar
            </p>
          </div>
        </div>
      </header>

      {/* Le contenu s'adapte à la hauteur disponible, sans provoquer de défilement Y. */}
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-center gap-6 px-4 py-4 sm:gap-8 sm:px-8 sm:py-6 lg:gap-10 [@media(max-height:700px)]:gap-4 [@media(max-height:700px)]:py-2">
        <section aria-labelledby="texdou-title" className="mx-auto w-full max-w-3xl shrink-0 text-center">
          <h1
            id="texdou-title"
            className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl [@media(max-height:700px)]:text-4xl"
          >
            TEXDOU
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base font-medium leading-snug sm:text-lg [@media(max-height:700px)]:mt-2">
            Les textes douaniers, accessibles dans un espace de consultation unique.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base [@media(max-height:700px)]:mt-2 [@media(max-height:700px)]:text-sm">
            Explorez les lois, décrets, circulaires et dispositions réglementaires
            douanières de Madagascar, dans une interface claire et structurée,
            destinée aux agents, aux opérateurs économiques et au grand public.
          </p>

          <Link
            to="/douane/texdou"
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [@media(max-height:700px)]:mt-3"
          >
            Consulter les textes
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Sur les écrans très bas, préserver l'accès principal plutôt que couper le bouton. */}
        <section
          aria-label="Les ressources de TEXDOU"
          className="shrink-0 [@media(max-height:590px)]:hidden"
        >
          <div className="mb-4 text-center [@media(max-height:700px)]:mb-2">
            <h2 className="text-base font-semibold tracking-tight sm:text-lg">
              Un accès simplifié à l'information douanière
            </h2>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm [@media(max-height:700px)]:hidden">
              Une plateforme pensée pour faciliter la consultation des textes.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm transition-colors hover:border-primary/30 sm:block sm:p-4 [@media(max-height:700px)]:p-2.5"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:mb-3">
                  <Icon className="size-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground [@media(max-height:700px)]:hidden">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <footer className="shrink-0 border-t border-border/70 [@media(max-height:590px)]:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-xs text-muted-foreground sm:px-8">
          <span>Direction Générale des Douanes · Madagascar</span>
          <span>TEXDOU — Consultation des textes réglementaires</span>
        </div>
      </footer>
    </main>
  )
}
