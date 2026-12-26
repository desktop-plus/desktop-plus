import { INodeFilter } from './node-filter'
import { isElement } from './is-element'
import {
  alert,
  info,
  lightBulb,
  report,
  stop,
} from '../../ui/octicons/octicons.generated'

const alertTypes = new Map([
  ['note', { title: 'Note', icon: info }],
  ['tip', { title: 'Tip', icon: lightBulb }],
  ['important', { title: 'Important', icon: report }],
  ['warning', { title: 'Warning', icon: alert }],
  ['caution', { title: 'Caution', icon: stop }],
])

/** Matches an alert marker which has the first line of a text to itself. */
const alertMarkerRegex = /^\s*\[!([a-z]+)\][ \t]*(?:\n|$)/i

const svgNamespace = 'http://www.w3.org/2000/svg'

/**
 * The Alert filter turns blockquotes that start with an alert marker into
 * GitHub's alerts, also known as callouts or admonitions.
 *
 * Example:
 *
 * > [!WARNING]
 * > This cannot be undone.
 *
 * https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts
 */
export class AlertFilter implements INodeFilter {
  /**
   * Alert filter iterates on all blockquotes.
   */
  public createFilterTreeWalker(doc: Document): TreeWalker {
    return doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT, {
      acceptNode: node =>
        isElement(node, 'blockquote')
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP,
    })
  }

  /**
   * Takes a blockquote and, if it is an alert, returns the alert element which
   * replaces it. The contents of the blockquote are moved to the alert.
   */
  public async filter(node: Node): Promise<ReadonlyArray<Node> | null> {
    // Like on GitHub, alerts can't be nested within quotes, lists or alerts.
    if (
      !isElement(node, 'blockquote') ||
      node.parentElement?.closest('blockquote, li, .markdown-alert')
    ) {
      return null
    }

    const paragraph = node.firstElementChild
    const marker = paragraph?.firstChild
    if (
      !paragraph ||
      !isElement(paragraph, 'p') ||
      marker?.nodeType !== Node.TEXT_NODE
    ) {
      return null
    }

    const text = marker.textContent ?? ''
    const match = alertMarkerRegex.exec(text)
    const type = match?.[1].toLowerCase() ?? ''
    const alertType = alertTypes.get(type)
    if (match === null || alertType === undefined) {
      return null
    }

    const remainingText = text.slice(match[0].length)
    const lineBreak = marker.nextSibling
    if (remainingText === '' && lineBreak !== null) {
      // The marker is the whole text node, so unless a line break follows there
      // is something else on the same line, such as a link or bold text.
      if (!isElement(lineBreak, 'br')) {
        return null
      }
      lineBreak.remove()
    }

    const isEmpty = remainingText === '' && marker.nextSibling === null
    if (isEmpty && paragraph.nextElementSibling === null) {
      return null
    }

    if (isEmpty) {
      paragraph.remove()
    } else {
      marker.textContent = remainingText
    }

    const title = document.createElement('p')
    title.classList.add('markdown-alert-title')
    title.append(this.createIcon(alertType.icon['16'].p), alertType.title)

    const alertElement = document.createElement('div')
    alertElement.classList.add('markdown-alert', `markdown-alert-${type}`)
    alertElement.append(title, ...node.childNodes)

    return [alertElement]
  }

  private createIcon(paths: ReadonlyArray<string>): SVGSVGElement {
    const svg = document.createElementNS(svgNamespace, 'svg')
    svg.classList.add('octicon')
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('width', '16')
    svg.setAttribute('height', '16')
    svg.setAttribute('aria-hidden', 'true')

    for (const d of paths) {
      const path = document.createElementNS(svgNamespace, 'path')
      path.setAttribute('d', d)
      svg.append(path)
    }

    return svg
  }
}
