import { TaxonomyTable } from "../taxonomy-table"
import type { ThemeRow } from "./types/theme-types"

export function ThemeTableCard({ flatRows }: { flatRows: ThemeRow[] }) {
  return <TaxonomyTable kind="theme" flatRows={flatRows} />
}
