const markdownDiffShowCodeKey = 'markdown-diff-show-code'

/** Returns the persisted user preference for showing Markdown diffs as code (true) or preview (false). Defaults to true. */
export function getMarkdownDiffShowCode(): boolean {
  return localStorage.getItem(markdownDiffShowCodeKey) !== 'false'
}

export function saveMarkdownDiffShowCode(showCode: boolean): void {
  localStorage.setItem(markdownDiffShowCodeKey, String(showCode))
}
