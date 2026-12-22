import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  Layers,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
} from "lucide-react"
import type {
  Article,
  Chapitre,
  SectionDouane,
  Titre,
} from "./types/code-douane-types"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"
import { ArticleIndexDialog } from "./article-index-dialog"

interface Props {
  titres: Titre[]
  onAddTitre: () => void
  onEditTitre: (t: Titre) => void
  onDeleteTitre: (t: Titre) => void
  onAddChapitre: (titreId?: number) => void
  onEditChapitre: (c: Chapitre, titreId: number) => void
  onDeleteChapitre: (c: Chapitre) => void
  onAddSection: (chapitreId?: number) => void
  onEditSection: (section: SectionDouane) => void
  onDeleteSection: (section: SectionDouane) => void
  onAddArticle: (chapitreId?: number, sectionId?: number | null) => void
  onEditArticle: (a: Article, chapitreId: number) => void
  onDeleteArticle: (a: Article, chapitreId: number) => void
}

const ICON_BTN =
  "size-8 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-sm"
const ICON_BTN_DANGER =
  "size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"

const plural = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`

/** Filtre l'arborescence selon la requête (déjà trim) ; requête vide = tout. */
function filterTitres(titres: Titre[], query: string): Titre[] {
  const q = query.toLowerCase()
  if (!q) return titres
  // Le titre d'un article est facultatif (null) : on ignore les valeurs vides
  const has = (...vals: (string | null | undefined)[]) =>
    vals.some((v) => !!v && v.toLowerCase().includes(q))

  return titres
    .map((t) => {
      if (has(t.titre, t.numero)) return t
      const chapitres = t.chapitres.flatMap((c) => {
        if (has(c.titre, c.numero)) return [c]
        const articles = c.articles.filter((a) =>
          has(a.titre, a.numero, a.contenu)
        )
        const sections = c.sections.flatMap((sec) => {
          if (has(sec.titre, sec.numero)) return [sec]
          const matches = sec.articles.filter((a) =>
            has(a.titre, a.numero, a.contenu)
          )
          return matches.length ? [{ ...sec, articles: matches }] : []
        })
        return articles.length || sections.length
          ? [{ ...c, articles, sections }]
          : []
      })
      return { ...t, chapitres }
    })
    .filter((t) => has(t.titre, t.numero) || t.chapitres.length > 0)
}

/** Arborescence : Titres > Chapitres > Articles (dépliables), avec recherche */
export const CodeDouanesListCard = ({
  titres,
  onAddTitre,
  onEditTitre,
  onDeleteTitre,
  onAddChapitre,
  onEditChapitre,
  onDeleteChapitre,
  onAddSection,
  onEditSection,
  onDeleteSection,
  onAddArticle,
  onEditArticle,
  onDeleteArticle,
}: Props) => {
  // `draft` = texte saisi ; `search` = recherche validée (bouton / Entrée)
  const [draft, setDraft] = useState("")
  const [search, setSearch] = useState("")
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  // Article en cours d'indexation (dialog de simulation)
  const [indexTarget, setIndexTarget] = useState<{
    open: boolean
    titre?: Titre
    chapitre?: Chapitre
    article?: Article
    section?: SectionDouane
  }>({ open: false })

  // Articles dont le contenu est déplié (repliés par défaut)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggleArticle(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const visible = useMemo<Titre[]>(
    () => filterTitres(titres, search),
    [titres, search]
  )

  // Valide la recherche : les résultats s'affichent dépliés, mais restent
  // repliables / dépliables à la main (comme la liste normale).
  function applySearch(raw: string) {
    const q = raw.trim()
    setSearch(q)
    setCollapsed(new Set())
    setExpanded(
      q
        ? new Set(
            filterTitres(titres, q).flatMap((t) =>
              t.chapitres.flatMap((c) =>
                [...c.articles, ...c.sections.flatMap((s) => s.articles)].map(
                  (a) => `a-${a.id}`
                )
              )
            )
          )
        : new Set()
    )
  }

  function toggle(key: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
        <form
          role="search"
          className="flex w-full max-w-lg items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            applySearch(draft)
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                // Champ vidé : on réaffiche directement la liste complète
                if (e.target.value === "" && search !== "") applySearch("")
              }}
              placeholder="Rechercher un titre, un chapitre ou un article…"
              className={`h-9 pl-9 ${INPUT}`}
            />
          </div>
          <Button type="submit" className={BTN_PRIMARY}>
            <Search /> Rechercher
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          <Button className={BTN_PRIMARY} onClick={() => onAddArticle()}>
            <Plus /> Article
          </Button>
          <Button className={BTN_PRIMARY} onClick={() => onAddSection()}>
            <Plus /> Section
          </Button>
          <Button className={BTN_PRIMARY} onClick={() => onAddChapitre()}>
            <Plus /> Chapitre
          </Button>
          <Button className={BTN_PRIMARY} onClick={onAddTitre}>
            <Plus /> Titre
          </Button>
        </div>
      </div>

      <CardContent className="max-h-[70vh] space-y-5 overflow-y-auto bg-muted/30 p-4">
        {visible.map((t) => {
          const tKey = `t-${t.id}`
          const tOpen = !collapsed.has(tKey)
          return (
            <div
              key={t.id}
              className="overflow-hidden rounded-lg border-2 border-primary/30 bg-card shadow-sm"
            >
              {/* ───── TITRE (niveau le plus visible) ───── */}
              <div className="flex items-center gap-1 border-primary bg-primary/10 px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggle(tKey)}
                  className="flex items-center justify-between gap-3 rounded-md py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  aria-expanded={tOpen}
                >
                  {tOpen ? (
                    <ChevronDown className="size-5 shrink-0 text-primary" />
                  ) : (
                    <ChevronRight className="size-5 shrink-0 text-primary" />
                  )}
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    <Layers className="size-4" />
                  </span>
                  <span className="text-sm font-bold tracking-wide">
                    <span className="text-primary">TITRE {t.numero}</span>
                    {" : "}
                    {t.titre}
                  </span>
                  <Badge variant="default" className="ml-1">
                    {plural(t.chapitres.length, "chapitre")}
                  </Badge>
                </button>
                <Button
                  size="icon"
                  className={ICON_BTN}
                  title="Ajouter un chapitre"
                  aria-label="Ajouter un chapitre"
                  onClick={() => onAddChapitre(t.id)}
                >
                  <Plus />
                </Button>
                <Button
                  size="icon"
                  className={ICON_BTN}
                  title="Modifier le titre"
                  aria-label="Modifier le titre"
                  onClick={() => onEditTitre(t)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={ICON_BTN_DANGER}
                  title="Supprimer le titre"
                  aria-label="Supprimer le titre"
                  onClick={() => onDeleteTitre(t)}
                >
                  <Trash2 />
                </Button>
              </div>

              {tOpen && (
                <div className="space-y-3 border-t border-primary/20 bg-muted/20 p-3">
                  {t.description && (
                    <p className="px-1 text-sm text-muted-foreground">
                      {t.description}
                    </p>
                  )}

                  {/* ───── CHAPITRES (niveau intermédiaire) ───── */}
                  {t.chapitres.map((c) => {
                    const cKey = `c-${c.id}`
                    const cOpen = !collapsed.has(cKey)
                    const renderArticles = (
                      articles: Article[],
                      section?: SectionDouane
                    ) => (
                      <>
                        {articles.map((a) => {
                          const aKey = `a-${a.id}`
                          // Contenu replié par défaut ; déplié à la validation d'une recherche
                          const aOpen = expanded.has(aKey)
                          return (
                            <div
                              key={a.id}
                              className="px-4 py-1.5 transition-colors hover:bg-muted/40"
                            >
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => toggleArticle(aKey)}
                                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                                  aria-expanded={aOpen}
                                >
                                  {aOpen ? (
                                    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                                  ) : (
                                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                                  )}
                                  <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                                  <span className="truncate text-[13px] font-normal">
                                    <span className="font-medium">
                                      Article {a.numero}
                                    </span>
                                    {/* <span className="text-muted-foreground">
                                      {" — "}
                                      {a.titre}
                                    </span> */}
                                  </span>
                                </button>
                                {a.indexed === false && (
                                  <Badge
                                    variant="outline"
                                    className="shrink-0 text-[10px] font-normal text-muted-foreground"
                                  >
                                    Non indexé
                                  </Badge>
                                )}
                                <Button
                                  size="icon"
                                  className={ICON_BTN}
                                  title="Indexer l'article"
                                  aria-label="Indexer l'article"
                                  onClick={() =>
                                    setIndexTarget({
                                      open: true,
                                      titre: t,
                                      chapitre: c,
                                      article: a,
                                      section: section,
                                    })
                                  }
                                >
                                  <Database />
                                </Button>
                                <Button
                                  size="icon"
                                  className={ICON_BTN}
                                  title="Modifier l'article"
                                  aria-label="Modifier l'article"
                                  onClick={() => onEditArticle(a, c.id)}
                                >
                                  <Pencil />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className={ICON_BTN_DANGER}
                                  title="Supprimer l'article"
                                  aria-label="Supprimer l'article"
                                  onClick={() => onDeleteArticle(a, c.id)}
                                >
                                  <Trash2 />
                                </Button>
                              </div>
                              {aOpen && (
                                <p className="mt-1 mb-1 ml-10 text-[13px] leading-relaxed whitespace-pre-line text-muted-foreground">
                                  {a.contenu}
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </>
                    )
                    return (
                      <div
                        key={c.id}
                        className="ml-3 overflow-hidden rounded-md border bg-card"
                      >
                        <div className="flex items-center gap-1 border-primary/60 bg-muted/60 px-3 py-2">
                          <button
                            type="button"
                            onClick={() => toggle(cKey)}
                            className="flex flex-1 items-center gap-2 rounded-md py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            aria-expanded={cOpen}
                          >
                            {cOpen ? (
                              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                            )}
                            <BookOpen className="size-4 shrink-0 text-primary" />
                            <span className="text-sm font-semibold">
                              <span className="text-primary/90">
                                CHAPITRE {c.numero}
                              </span>
                              {" : "}
                              {c.titre}
                            </span>
                            <Badge variant="secondary" className="ml-1">
                              {plural(
                                c.articles.length +
                                  c.sections.reduce(
                                    (n, s) => n + s.articles.length,
                                    0
                                  ),
                                "article"
                              )}
                            </Badge>
                          </button>
                          <Button
                            size="icon"
                            className={ICON_BTN}
                            title="Ajouter une section"
                            aria-label="Ajouter une section"
                            onClick={() => onAddSection(c.id)}
                          >
                            <Plus />
                          </Button>
                          <Button
                            size="icon"
                            className={ICON_BTN}
                            title="Ajouter un article"
                            aria-label="Ajouter un article"
                            onClick={() => onAddArticle(c.id, null)}
                          >
                            <Plus />
                          </Button>
                          <Button
                            size="icon"
                            className={ICON_BTN}
                            title="Modifier le chapitre"
                            aria-label="Modifier le chapitre"
                            onClick={() => onEditChapitre(c, t.id)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={ICON_BTN_DANGER}
                            title="Supprimer le chapitre"
                            aria-label="Supprimer le chapitre"
                            onClick={() => onDeleteChapitre(c)}
                          >
                            <Trash2 />
                          </Button>
                        </div>

                        {/* ───── ARTICLES + CONTENU (niveau le plus discret) ───── */}
                        {cOpen && (
                          <div className="divide-y border-t">
                            {c.description && (
                              <p className="px-4 py-2.5 text-sm text-muted-foreground">
                                {c.description}
                              </p>
                            )}
                            {renderArticles(c.articles)}
                            {c.sections.map((sec) => {
                              const secKey = `s-${sec.id}`
                              const secOpen = !collapsed.has(secKey)
                              return (
                                <div
                                  key={sec.id}
                                  className="ml-5 border-l-2 border-primary/25"
                                >
                                  <div className="flex items-center gap-1 bg-primary/5 px-3 py-2">
                                    <button
                                      type="button"
                                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                      onClick={() => toggle(secKey)}
                                      aria-expanded={secOpen}
                                    >
                                      {secOpen ? (
                                        <ChevronDown className="size-4" />
                                      ) : (
                                        <ChevronRight className="size-4" />
                                      )}
                                      <BookOpen className="size-4 text-primary" />
                                      <span className="truncate text-sm font-medium">
                                        SECTION {sec.numero} : {sec.titre}
                                      </span>
                                      <Badge variant="outline">
                                        {plural(sec.articles.length, "article")}
                                      </Badge>
                                    </button>
                                    <Button
                                      size="icon"
                                      className={ICON_BTN}
                                      title="Ajouter un article dans la section"
                                      aria-label="Ajouter un article dans la section"
                                      onClick={() => onAddArticle(c.id, sec.id)}
                                    >
                                      <Plus />
                                    </Button>
                                    <Button
                                      size="icon"
                                      className={ICON_BTN}
                                      title="Modifier la section"
                                      aria-label="Modifier la section"
                                      onClick={() => onEditSection(sec)}
                                    >
                                      <Pencil />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className={ICON_BTN_DANGER}
                                      title="Supprimer la section"
                                      aria-label="Supprimer la section"
                                      onClick={() => onDeleteSection(sec)}
                                    >
                                      <Trash2 />
                                    </Button>
                                  </div>
                                  {secOpen && (
                                    <div className="pl-3">
                                      {sec.description && (
                                        <p className="px-3 py-2 text-xs text-muted-foreground">
                                          {sec.description}
                                        </p>
                                      )}
                                      {renderArticles(sec.articles, sec)}
                                      {sec.articles.length === 0 && (
                                        <p className="p-3 text-xs text-muted-foreground">
                                          Aucun article dans cette section.
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                            {c.articles.length === 0 &&
                              c.sections.length === 0 && (
                                <p className="px-4 py-5 text-center text-sm text-muted-foreground">
                                  Aucun article dans ce chapitre.
                                </p>
                              )}
                          </div>
                        )}
                      </div>
                    )
                  })}

                  {t.chapitres.length === 0 && (
                    <p className="px-4 py-5 text-center text-sm text-muted-foreground">
                      Aucun chapitre dans ce titre.
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {visible.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <SearchX className="size-5" />
            </div>
            <p className="text-sm font-medium">Aucun résultat</p>
            <p className="text-sm text-muted-foreground">
              Essayez un autre mot-clé.
            </p>
          </div>
        )}
      </CardContent>

      <ArticleIndexDialog
        open={indexTarget.open}
        onOpenChange={(open) => setIndexTarget((s) => ({ ...s, open }))}
        titre={indexTarget.titre}
        chapitre={indexTarget.chapitre}
        article={indexTarget.article}
        section={indexTarget.section}
      />
    </Card>
  )
}
