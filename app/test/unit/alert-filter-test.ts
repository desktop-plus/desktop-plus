import assert from 'node:assert'
import { describe, it } from 'node:test'
import { marked } from 'marked'
import { AlertFilter } from '../../src/lib/markdown-filters/alert-filter'

/** Renders the markdown and applies the filter like SandboxedMarkdown does. */
async function render(markdown: string, breaks = false) {
  const doc = document.implementation.createHTMLDocument()
  doc.body.innerHTML = marked(markdown, { gfm: true, breaks })

  const filter = new AlertFilter()
  const walker = filter.createFilterTreeWalker(doc)
  let node = walker.nextNode()
  while (node !== null) {
    const currentNode = node
    const replacement = await filter.filter(currentNode)
    node = walker.nextNode()
    if (replacement !== null) {
      for (const element of replacement) {
        currentNode.parentNode?.insertBefore(element, currentNode)
      }
      currentNode.parentNode?.removeChild(currentNode)
    }
  }

  return doc.body
}

describe('AlertFilter', () => {
  for (const title of ['Note', 'Tip', 'Important', 'Warning', 'Caution']) {
    it(`renders the ${title} alert`, async () => {
      const type = title.toLowerCase()
      const body = await render(`> [!${title.toUpperCase()}]\n> Some **text**.`)
      const alert = body.querySelector(`.markdown-alert-${type}`)

      assert.strictEqual(body.querySelector('blockquote'), null)
      assert.strictEqual(alert?.children.length, 2)
      assert.strictEqual(alert.children[0].textContent, title)
      assert.notStrictEqual(alert.children[0].querySelector('svg path'), null)
      assert.strictEqual(
        alert.children[1].outerHTML,
        '<p>Some <strong>text</strong>.</p>'
      )
    })
  }

  it('ignores the case of the marker', async () => {
    const body = await render('> [!note]\n> Text')
    assert.notStrictEqual(body.querySelector('.markdown-alert-note'), null)
  })

  it('removes the line break after the marker', async () => {
    const body = await render('> [!TIP]\n> First\n> Second', true)
    const text = body.querySelector('.markdown-alert-tip')?.children[1]
    assert.strictEqual(text?.innerHTML, 'First<br>Second')
  })

  it('keeps the other blocks of the quote', async () => {
    const body = await render('> [!TIP]\n>\n> Text\n>\n> - Item')
    const alert = body.querySelector('.markdown-alert-tip')
    assert.deepStrictEqual(
      Array.from(alert?.children ?? [], e => e.tagName),
      ['P', 'P', 'UL']
    )
  })

  const quotes = [
    ['a quote without a marker', '> Text'],
    ['an unknown type', '> [!DANGER]\n> Text'],
    ['a marker followed by text', '> [!NOTE] Text'],
    ['a marker followed by formatted text', '> [!NOTE] **Text**'],
    ['a marker without contents', '> [!NOTE]'],
    ['a marker in a list', '- > [!NOTE]\n  > Text'],
    ['a marker in a nested quote', '> Text\n>\n> > [!NOTE]\n> > Text'],
  ]

  for (const [name, markdown] of quotes) {
    it(`leaves ${name} alone`, async () => {
      const body = await render(markdown)
      assert.strictEqual(body.innerHTML, marked(markdown))
    })
  }

  it('does not nest alerts', async () => {
    const body = await render('> [!NOTE]\n> Text\n>\n> > [!TIP]\n> > Text')
    assert.strictEqual(body.querySelectorAll('.markdown-alert').length, 1)
    assert.strictEqual(body.querySelectorAll('blockquote').length, 1)
  })
})
