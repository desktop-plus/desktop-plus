import * as React from 'react'
import * as octicons from './octicons.generated'
import { OcticonSymbol } from './octicons.generated'
import { CloningRepository } from '../../models/cloning-repository'
import { Repository } from '../../models/repository'

/** Palette icon colors. Their tones depend on the theme, see `_repository-icon-colors.scss`. */
export const RepositoryIconColors: ReadonlyArray<string> = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'cyan',
  'blue',
  'indigo',
  'purple',
  'pink',
  'brown',
  'gray',
]

/** The octicons that can be chosen as a custom repository icon. */
export const RepositoryIcons = [
  'repo',
  'repoForked',
  'lock',
  'deviceDesktop',
  'markGithub',
  'book',
  'bookmark',
  'briefcase',
  'beaker',
  'bug',
  'code',
  'codeSquare',
  'codeReview',
  'terminal',
  'database',
  'server',
  'cloud',
  'container',
  'cpu',
  'package_',
  'stack',
  'cache',
  'rocket',
  'flame',
  'zap',
  'star',
  'heart',
  'sparkle',
  'diamond',
  'gear',
  'tools',
  'sliders',
  'plug',
  'globe',
  'home',
  'organization',
  'people',
  'person',
  'mail',
  'bell',
  'megaphone',
  'broadcast',
  'calendar',
  'clock',
  'stopwatch',
  'archive',
  'fileDirectory',
  'file',
  'fileCode',
  'image',
  'video',
  'deviceMobile',
  'deviceCamera',
  'browser',
  'apps',
  'graph',
  'pulse',
  'shield',
  'shieldLock',
  'key',
  'telescope',
  'lightBulb',
  'northStar',
  'paintbrush',
  'pencil',
  'note',
  'typography',
  'project',
  'table',
  'checklist',
  'workflow',
  'hubot',
  'copilot',
  'dependabot',
  'squirrel',
  'ruby',
  'mortarBoard',
  'trophy',
  'gift',
  'tag',
  'milestone',
  'flag',
  'goal',
  'moon',
  'sun',
  'gitBranch',
  'gitMerge',
  'infinity',
  'eye',
  'link',
  'pin',
  'smiley',
  'thumbsup',
  'commentDiscussion',
  'verified',
] as const

/**
 * Resolve a stored icon name to its octicon, or null if it isn't offered.
 */
export function getRepositoryIconSymbol(
  name: string | null
): OcticonSymbol | null {
  return name !== null &&
    (RepositoryIcons as ReadonlyArray<string>).includes(name)
    ? octicons[name as typeof RepositoryIcons[number]]
    : null
}

/** The CSS color of a stored icon color, or null if it's not a palette id or `#rrggbb`. */
export function getRepositoryIconColorCss(color: string | null): string | null {
  if (color !== null && RepositoryIconColors.includes(color)) {
    return `var(--repository-icon-color-${color})`
  }
  return color !== null && /^#[0-9a-f]{6}$/i.test(color) ? color : null
}

/**
 * Inline style exposing a stored icon color as `--repository-icon-color`
 * rather than `color`, so stylesheets can fall back to the text color where
 * the custom color would lack contrast (e.g. focused selected list rows).
 */
export function getRepositoryIconColorStyle(
  color: string | null
): React.CSSProperties | undefined {
  const css = getRepositoryIconColorCss(color)
  return css === null
    ? undefined
    : ({ '--repository-icon-color': css } as React.CSSProperties)
}

/** Octicon props overriding the default repository icon with its custom icon and color. */
export function getCustomRepositoryIconProps(
  repository: Repository | CloningRepository,
  iconColor?: string | null
): { symbol?: OcticonSymbol; style?: React.CSSProperties } {
  if (repository instanceof CloningRepository || repository.missing) {
    return {}
  }

  const symbol = getRepositoryIconSymbol(repository.icon)
  const style = getRepositoryIconColorStyle(
    iconColor === undefined ? repository.iconColor : iconColor
  )
  return symbol === null ? { style } : { symbol, style }
}
