import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { countDiffLines } from '../../src/lib/diff-line-counts'
import { DiffParser } from '../../src/lib/diff-parser'

describe('countDiffLines', () => {
  it('counts changes across hunks without counting headers or context', () => {
    const diff = new DiffParser().parse(`diff --git a/file b/file
--- a/file
+++ b/file
@@ -1,2 +1,3 @@
 context
-old
+new
+
@@ -10,1 +11,2 @@
 context
+last
\\ No newline at end of file
`)
    assert.deepEqual(countDiffLines(diff.hunks), { added: 3, removed: 1 })
  })

  it('returns zero counts for an empty diff', () => {
    assert.deepEqual(countDiffLines([]), { added: 0, removed: 0 })
  })
})
