import { TaxonomyTable } from "../taxonomy-table"
import type { CategoryRow } from "./types/categorie-types"

export function CategoryTableCard({ flatRows }: { flatRows: CategoryRow[] }) {
  return <TaxonomyTable kind="categorie" flatRows={flatRows} />
}
