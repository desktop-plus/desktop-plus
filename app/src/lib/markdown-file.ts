import * as Path from 'path'

import { getBlobImage, getWorkingDirectoryImage } from './git/diff'
import { resolveWithin } from './path'
import { Image } from '../models/diff'
import { Repository } from '../models/repository'
import {
  AppFileStatusKind,
  CommittedFileChange,
  WorkingDirectoryFileChange,
} from '../models/status'

const markdownExtensions = new Set(['.md', '.markdown', '.mdx'])

/** Whether the file is a Markdown document, judging by its extension. */
export const isMarkdownFile = (path: string) =>
  markdownExtensions.has(Path.extname(path).toLowerCase())

/**
 * Matches YAML front matter. It has to begin with a key as otherwise it is a
 * document which happens to start with a horizontal rule.
 */
const frontMatterRegex =
  /^---[ \t]*\n(?=[\w-]+[ \t]*:)([\s\S]*?\n)---[ \t]*(?:\n|$)/

/**
 * Prepares the contents of a Markdown file for rendering.
 *
 * Front matter isn't part of Markdown and would be rendered as a heading, so
 * it's turned into a code block.
 */
export function getMarkdownFromLines(lines: ReadonlyArray<string>): string {
  return lines
    .join('\n')
    .replace(/^\uFEFF/, '')
    .replace(
      frontMatterRegex,
      (_, frontMatter) => `\`\`\`yaml\n${frontMatter}\`\`\`\n`
    )
}

/**
 * Loads an image that a Markdown file refers to with a relative path. The image
 * comes from the same place as the file, i.e. a commit or the working directory.
 *
 * @param src The path as written in the file. It's relative to the folder of the
 *            file or, when it starts with a slash, to the root of the repository.
 *
 * @returns The image as a data URI, or null if it can't be loaded
 */
export async function loadMarkdownImage(
  repository: Repository,
  file: WorkingDirectoryFileChange | CommittedFileChange,
  src: string
): Promise<string | null> {
  try {
    const srcPath = decodeURIComponent(src.replace(/[?#].*$/, ''))
    const folder = srcPath.startsWith('/') ? '.' : Path.posix.dirname(file.path)
    const path = Path.posix.join(folder, srcPath)
    const isDeleted = file.status.kind === AppFileStatusKind.Deleted

    if (file instanceof WorkingDirectoryFileChange && !isDeleted) {
      if ((await resolveWithin(repository.path, path)) === null) {
        return null
      }
      return toDataUri(await getWorkingDirectoryImage(repository, { path }))
    }

    const commitish =
      file instanceof WorkingDirectoryFileChange
        ? 'HEAD'
        : isDeleted
        ? file.parentCommitish
        : file.commitish
    return toDataUri(await getBlobImage(repository, path, commitish))
  } catch (e) {
    log.debug(`Could not load the image '${src}' of '${file.path}'`, e)
    return null
  }
}

const toDataUri = (image: Image) =>
  `data:${image.mediaType};base64,${image.contents}`
