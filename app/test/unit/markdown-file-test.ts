import assert from 'node:assert'
import { describe, it, TestContext } from 'node:test'
import { mkdir, symlink, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  getMarkdownFromLines,
  isMarkdownFile,
  loadMarkdownImage,
} from '../../src/lib/markdown-file'
import {
  AppFileStatusKind,
  CommittedFileChange,
  WorkingDirectoryFileChange,
} from '../../src/models/status'
import { DiffSelection, DiffSelectionType } from '../../src/models/diff'
import { setupEmptyRepository } from '../helpers/repositories'
import { makeCommit } from '../helpers/repository-scaffolding'
import { createTempDirectory } from '../helpers/temp'

const toDataUri = (contents: string) =>
  `data:image/png;base64,${Buffer.from(contents).toString('base64')}`

const modified = { kind: AppFileStatusKind.Modified } as const
const deleted = { kind: AppFileStatusKind.Deleted } as const

/** A repository with an image that has other contents in every version. */
async function setupRepository(t: TestContext) {
  const repository = await setupEmptyRepository(t)
  await mkdir(join(repository.path, 'docs', 'my images'), { recursive: true })
  const path = 'docs/my images/logo.png'
  await makeCommit(repository, { entries: [{ path, contents: 'first' }] })
  await makeCommit(repository, { entries: [{ path, contents: 'second' }] })
  await writeFile(join(repository.path, path), 'working directory')
  return repository
}

const workingDirectoryFile = (status: typeof modified | typeof deleted) =>
  new WorkingDirectoryFileChange(
    'docs/README.md',
    status,
    DiffSelection.fromInitialSelection(DiffSelectionType.All)
  )

describe('isMarkdownFile', () => {
  it('goes by the extension', () => {
    assert.ok(isMarkdownFile('docs/README.md'))
    assert.ok(isMarkdownFile('README.MARKDOWN'))
    assert.ok(!isMarkdownFile('docs.md/index.html'))
    assert.ok(!isMarkdownFile('md'))
  })
})

describe('getMarkdownFromLines', () => {
  it('turns front matter into a code block', () => {
    assert.strictEqual(
      getMarkdownFromLines(['---', 'title: Test', '---', '# Heading']),
      '```yaml\ntitle: Test\n```\n# Heading'
    )
  })

  it('leaves horizontal rules alone', () => {
    const lines = ['---', 'Text', '', '---', 'Text']
    assert.strictEqual(getMarkdownFromLines(lines), lines.join('\n'))
  })

  it('removes the byte order mark', () => {
    assert.strictEqual(getMarkdownFromLines(['\uFEFF# Heading']), '# Heading')
  })
})

describe('loadMarkdownImage', () => {
  it('loads images from the working directory', async t => {
    const repository = await setupRepository(t)
    const file = workingDirectoryFile(modified)

    for (const src of [
      'my%20images/logo.png',
      './my images/logo.png?raw=true#logo',
      '../docs/my images/logo.png',
      '/docs/my images/logo.png',
    ]) {
      assert.strictEqual(
        await loadMarkdownImage(repository, file, src),
        toDataUri('working directory')
      )
    }
  })

  it('loads images from the version that the file is from', async t => {
    const repository = await setupRepository(t)
    const src = 'my%20images/logo.png'
    const load = (file: WorkingDirectoryFileChange | CommittedFileChange) =>
      loadMarkdownImage(repository, file, src)
    const committedFile = (status: typeof modified | typeof deleted) =>
      new CommittedFileChange('docs/README.md', status, 'HEAD', 'HEAD^')

    assert.strictEqual(await load(committedFile(modified)), toDataUri('second'))
    assert.strictEqual(await load(committedFile(deleted)), toDataUri('first'))
    assert.strictEqual(
      await load(workingDirectoryFile(deleted)),
      toDataUri('second')
    )
  })

  it('does not load files from outside of the repository', async t => {
    const repository = await setupRepository(t)
    const outside = join(await createTempDirectory(t), 'secret.png')
    await writeFile(outside, 'secret')
    await symlink(outside, join(repository.path, 'docs', 'link.png'))
    const file = workingDirectoryFile(modified)

    for (const src of [`../../../../../../../..${outside}`, 'link.png']) {
      assert.strictEqual(await loadMarkdownImage(repository, file, src), null)
    }
  })

  it('returns null for images that do not exist', async t => {
    const repository = await setupRepository(t)
    const file = workingDirectoryFile(modified)

    for (const src of ['missing.png', '%zz.png']) {
      assert.strictEqual(await loadMarkdownImage(repository, file, src), null)
    }
  })
})
