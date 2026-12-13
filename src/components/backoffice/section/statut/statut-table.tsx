import { TaxonomyTable } from "../taxonomy-table"
import type { StatutRow } from "./types/statut-types"

export function StatutTable({ flatRows }: { flatRows: StatutRow[] }) {
  return <TaxonomyTable kind="statut" flatRows={flatRows} />
}
