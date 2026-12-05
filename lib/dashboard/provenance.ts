import type { ProvenanceKind } from "../data/types"

const strength: Record<ProvenanceKind, number> = {
  sample: 0,
  public: 1,
  measured: 2,
}

/**
 * The weakest provenance among the rows behind a number, so a card that mixes
 * sample and measured rows still says "Sample data". Defaults to "sample"
 * when there are no rows.
 */
export function weakestProvenance(
  rows: ReadonlyArray<{ provenance: ProvenanceKind }>
): ProvenanceKind {
  let weakest: ProvenanceKind | null = null
  for (const row of rows) {
    if (weakest === null || strength[row.provenance] < strength[weakest]) {
      weakest = row.provenance
    }
  }
  return weakest ?? "sample"
}
