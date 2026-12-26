import assert from 'node:assert'
import { before, beforeEach, describe, it, mock } from 'node:test'
import * as React from 'react'
import { Repository } from '../../../src/models/repository'
import {
  AppFileStatus,
  AppFileStatusKind,
  CommittedFileChange,
} from '../../../src/models/status'
import type { IFileContents } from '../../../src/ui/diff/syntax-highlighting'
import { fireEvent, render, screen } from '../../helpers/ui/render'

const repository = new Repository('/repo', 1, null, false)

const getContents = (
  status: AppFileStatus,
  oldContents: ReadonlyArray<string>,
  newContents: ReadonlyArray<string>,
  canBeExpanded = true
): IFileContents => ({
  file: new CommittedFileChange('README.md', status, 'HEAD', 'HEAD^'),
  oldContents,
  newContents,
  canBeExpanded,
})

const modified = { kind: AppFileStatusKind.Modified } as const

describe('MarkdownDiff', () => {
  before(() => {
    mock.module('../../../src/ui/lib/sandboxed-markdown.tsx', {
      namedExports: {
        SandboxedMarkdown: (props: { markdown: string }) => (
          <div data-testid="preview">{props.markdown}</div>
        ),
      },
    })
  })

  beforeEach(() => localStorage.clear())

  async function getElement(fileContents: IFileContents | null) {
    const { MarkdownDiff } = await import('../../../src/ui/diff/markdown-diff')
    return (
      <MarkdownDiff
        repository={repository}
        fileContents={fileContents}
        emoji={new Map()}
        renderCodeDiff={() => <div>Text diff</div>}
      />
    )
  }

  const showPreview = () =>
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))

  it('switches between the code and the preview', async () => {
    render(await getElement(getContents(modified, ['Old'], ['New'])))
    assert.notStrictEqual(screen.queryByText('Text diff'), null)
    assert.strictEqual(screen.queryByTestId('preview'), null)

    showPreview()
    assert.strictEqual(screen.queryByText('Text diff'), null)
    assert.strictEqual(screen.getByTestId('preview').textContent, 'New')

    fireEvent.click(screen.getByRole('tab', { name: 'Code' }))
    assert.notStrictEqual(screen.queryByText('Text diff'), null)
  })

  it('remembers the selected tab', async () => {
    const element = await getElement(getContents(modified, ['Old'], ['New']))
    const view = render(element)
    showPreview()
    view.unmount()

    render(element)
    assert.notStrictEqual(screen.queryByTestId('preview'), null)
  })

  it('previews the old version of a deleted file', async () => {
    const deleted = { kind: AppFileStatusKind.Deleted } as const
    render(await getElement(getContents(deleted, ['Old'], [], false)))
    showPreview()
    assert.strictEqual(screen.getByTestId('preview').textContent, 'Old')
  })

  it('keeps the preview while the next file is loading', async () => {
    const view = render(await getElement(getContents(modified, [], ['New'])))
    showPreview()
    view.rerender(await getElement(null))
    assert.strictEqual(screen.getByTestId('preview').textContent, 'New')
  })

  it('does not preview files that are empty or too large', async () => {
    const view = render(await getElement(getContents(modified, ['Old'], [''])))
    showPreview()
    assert.notStrictEqual(screen.queryByText('The file is empty'), null)

    view.rerender(await getElement(getContents(modified, [], ['New'], false)))
    assert.notStrictEqual(
      screen.queryByText('The file is too large to be previewed'),
      null
    )
  })
})
