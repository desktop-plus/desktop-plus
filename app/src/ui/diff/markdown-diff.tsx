import * as React from 'react'

import { shell } from '../../lib/app-shell'
import { Emoji } from '../../lib/emoji'
import { getBoolean } from '../../lib/local-storage'
import {
  getMarkdownFromLines,
  loadMarkdownImage,
} from '../../lib/markdown-file'
import {
  underlineLinksDefault,
  underlineLinksKey,
} from '../../lib/stores/app-store'
import { Repository } from '../../models/repository'
import { AppFileStatusKind } from '../../models/status'
import { SandboxedMarkdown } from '../lib/sandboxed-markdown'
import { TabBar, TabBarType } from '../tab-bar'
import {
  getMarkdownDiffShowCode,
  saveMarkdownDiffShowCode,
} from './markdown-diff-preferences'
import { IFileContents } from './syntax-highlighting'

/**
 * Files use a bigger font than the interface of the app, and their tables and
 * images have the same background as the text around them.
 */
const previewCSS = `
  :root {
    --font-size: 14px;
    --font-size-sm: 12px;
    --md-canvas-default-color: var(--background-color);
  }
`

interface IMarkdownDiffProps {
  readonly repository: Repository

  /** Contents of the old and new files, or null while they are loading. */
  readonly fileContents: IFileContents | null

  /** Map from the emoji shortcut (e.g., :+1:) to the image's local path. */
  readonly emoji: Map<string, Emoji>

  /** Renders the text diff of the file for the "Code" tab. */
  readonly renderCodeDiff: () => React.ReactNode
}

interface IMarkdownDiffState {
  /** Whether the code (text) view is active. */
  readonly showCode: boolean

  /**
   * The most recently loaded contents. They stay on screen while the next file
   * is loading so that the preview doesn't flicker.
   */
  readonly fileContents: IFileContents | null
}

/**
 * A component which renders the changes to a Markdown file, either as a text
 * diff or as a preview of the new version (the old one if it was deleted).
 */
export class MarkdownDiff extends React.Component<
  IMarkdownDiffProps,
  IMarkdownDiffState
> {
  public static getDerivedStateFromProps(
    props: IMarkdownDiffProps
  ): Partial<IMarkdownDiffState> | null {
    return props.fileContents && { fileContents: props.fileContents }
  }

  public constructor(props: IMarkdownDiffProps) {
    super(props)
    this.state = {
      showCode: getMarkdownDiffShowCode(),
      fileContents: props.fileContents,
    }
  }

  private onTabClicked = (index: number) => {
    const showCode = index === 0
    saveMarkdownDiffShowCode(showCode)
    this.setState({ showCode })
  }

  private onLinkClicked = (url: string) => {
    shell.openInBrowser(url)
  }

  private loadRelativeImage = async (path: string) =>
    this.state.fileContents &&
    loadMarkdownImage(this.props.repository, this.state.fileContents.file, path)

  public render() {
    const { showCode } = this.state

    return (
      <div className="panel markdown-diff-container">
        <TabBar
          selectedIndex={showCode ? 0 : 1}
          onTabClicked={this.onTabClicked}
          type={TabBarType.Switch}
        >
          <span>Code</span>
          <span>Preview</span>
        </TabBar>
        {showCode ? this.props.renderCodeDiff() : this.renderPreview()}
      </div>
    )
  }

  private renderPreview() {
    const { fileContents } = this.state
    if (fileContents === null) {
      return null
    }

    const { file, oldContents, newContents, canBeExpanded } = fileContents
    const isDeleted = file.status.kind === AppFileStatusKind.Deleted
    const markdown = getMarkdownFromLines(isDeleted ? oldContents : newContents)

    if (markdown.trim() === '') {
      return <div className="panel empty">The file is empty</div>
    }

    // Only the beginning of big files gets loaded
    if (!isDeleted && !canBeExpanded) {
      return (
        <div className="panel empty">The file is too large to be previewed</div>
      )
    }

    return (
      // The key makes every file start at the top
      <div className="markdown-preview" key={file.id}>
        <SandboxedMarkdown
          markdown={markdown}
          emoji={this.props.emoji}
          breaks={false}
          customCSS={previewCSS}
          loadRelativeImage={this.loadRelativeImage}
          onMarkdownLinkClicked={this.onLinkClicked}
          underlineLinks={getBoolean(underlineLinksKey, underlineLinksDefault)}
          title={`Preview of ${file.path}`}
        />
      </div>
    )
  }
}
