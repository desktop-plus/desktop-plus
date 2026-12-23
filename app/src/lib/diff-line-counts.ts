import { DiffHunk, DiffLineType } from '../models/diff'

/** Count added and removed lines across all hunks of a file. */
export function countDiffLines(hunks: ReadonlyArray<DiffHunk>) {
  let added = 0
  let removed = 0
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.type === DiffLineType.Add) {
        added++
      } else if (line.type === DiffLineType.Delete) {
        removed++
      }
    }
  }

  return { added, removed }
}
