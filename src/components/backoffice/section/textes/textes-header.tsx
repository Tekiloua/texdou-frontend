import { FileText, Plus } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"

const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"

export function TextesHeader({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="flex flex-col gap-4 border-b px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Textes juridiques
          </h1>
          <p className="text-sm text-muted-foreground">
            Gérez et classifiez vos textes douaniers
          </p>
        </div>
      </div>
      {isAdmin && (
        <Link to="/douane/backoffice/add-texte">
          <Button className={`gap-1.5 ${BTN_PRIMARY}`}>
            <Plus className="h-4 w-4" />
            Ajouter
          </Button>
        </Link>
      )}
    </div>
  )
}