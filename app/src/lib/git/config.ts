import { git } from './core'
import { Repository } from '../../models/repository'
import { isAbsolute, normalize, resolve } from 'path'
import { realpath } from 'fs/promises'
import { isErrnoException } from '../errno-exception'

/**
 * Look up a config value by name in the repository.
 *
 * @param onlyLocal Whether or not the value to be retrieved should stick to
 *                  the local repository settings. It is false by default. This
 *                  is equivalent to using the `--local` argument in the
 *                  `git config` invocation.
 */
export function getConfigValue(
  repository: Repository,
  name: string,
  onlyLocal: boolean = false
): Promise<string | null> {
  return getConfigValueInPath(name, repository.path, onlyLocal)
}

/** Look up a global config value by name. */
export function getGlobalConfigValue(
  name: string,
  env?: {
    HOME: string
  }
): Promise<string | null> {
  return getConfigValueInPath(name, null, false, undefined, env)
}

/**
 * Look up a config value by name.
 *
 * Treats the returned value as a boolean as per Git's
 * own definition of a boolean configuration value (i.e.
 * 0 -> false, "off" -> false, "yes" -> true etc)
 */
export async function getBooleanConfigValue(
  repository: Repository,
  name: string,
  onlyLocal: boolean = false,
  env?: {
    HOME: string
  }
): Promise<boolean | null> {
  const value = await getConfigValueInPath(
    name,
    repository.path,
    onlyLocal,
    'bool',
    env
  )
  return value === null ? null : value !== 'false'
}

/**
 * Look up a global config value by name.
 *
 * Treats the returned value as a boolean as per Git's
 * own definition of a boolean configuration value (i.e.
 * 0 -> false, "off" -> false, "yes" -> true etc)
 */
export async function getGlobalBooleanConfigValue(
  name: string,
  env?: {
    HOME: string
  }
): Promise<boolean | null> {
  const value = await getConfigValueInPath(name, null, false, 'bool', env)
  return value === null ? null : value !== 'false'
}

/**
 * Look up a config value by name
 *
 * @param path      The path to execute the `git` command in. If null
 *                  we'll use the global configuration (i.e. --global)
 *                  and execute the Git call from the same location that
 *                  GitHub Desktop is installed in.
 * @param onlyLocal Whether or not the value to be retrieved should stick to
 *                  the local repository settings (if a path is specified). It
 *                  is false by default. It is equivalent to using the `--local`
 *                  argument in the `git config` invocation.
 * @param type      Canonicalize configuration values according to the
 *                  expected type (i.e. 0 -> false, "on" -> true etc).
 *                  See `--type` documentation in `git config`
 */
async function getConfigValueInPath(
  name: string,
  path: string | null,
  onlyLocal: boolean = false,
  type?: 'bool' | 'int' | 'bool-or-int' | 'path' | 'expiry-date' | 'color',
  env?: {
    HOME: string
  }
): Promise<string | null> {
  const flags = ['config', '-z']
  if (!path) {
    flags.push('--global')
  } else if (onlyLocal) {
    flags.push('--local')
  }

  if (type !== undefined) {
    flags.push('--type', type)
  }

  flags.push(name)

  const result = await git(flags, path || __dirname, 'getConfigValueInPath', {
    successExitCodes: new Set([0, 1]),
    env,
  })

  // Git exits with 1 if the value isn't found. That's OK.
  if (result.exitCode === 1) {
    return null
  }

  const output = result.stdout
  const pieces = output.split('\0')
  return pieces[0]
}

/**
 * Get the path to the global git config
 *
 * Note: this uses git config --edit which will automatically create the global
 * config file if it doesn't exist yet. The primary purpose behind this method
 * is to support opening the global git config for editing.
 */
export const getGlobalConfigPath = (env?: { HOME: string }) =>
  git(['config', '--edit', '--global'], __dirname, 'getGlobalConfigPath', {
    // We're using printf instead of echo because echo could attempt to decode
    // escape sequences like \n which would be bad in a case like
    // c:\Users\niik\.gitconfig
    //         ^^
    env: { ...env, GIT_EDITOR: 'printf %s' },
  }).then(x => normalize(x.stdout))

/**
 * Get the logical global config path used to resolve relative includes.
 *
 * The editor resolves file symlinks, whereas Git resolves relative includes
 * beside the logical path. Ask Git for its candidates and match the edit target,
 * preferring the home config over XDG when both point to the same file.
 */
export async function getGlobalConfigPathForIncludes(): Promise<string> {
  const target = await realpath(await getGlobalConfigPath())
  const { stdout } = await git(
    ['var', 'GIT_CONFIG_GLOBAL'],
    __dirname,
    'getGlobalConfigPathForIncludes'
  )
  const candidates = stdout
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .reverse()
  for (const value of candidates) {
    const candidate = resolve(__dirname, value)
    try {
      if ((await realpath(candidate)) === target) {
        return normalize(candidate)
      }
    } catch (error) {
      if (!isErrnoException(error) || error.code !== 'ENOENT') {
        throw error
      }
    }
  }
  throw new Error('Unable to locate the logical global Git configuration path.')
}

/** Set the local config value by name. */
export async function setConfigValue(
  repository: Repository,
  name: string,
  value: string,
  env?: {
    HOME: string
  }
): Promise<void> {
  return setConfigValueInPath(name, value, repository.path, env)
}

/** Set the global config value by name. */
export async function setGlobalConfigValue(
  name: string,
  value: string,
  env?: {
    HOME: string
  }
): Promise<void> {
  return setConfigValueInPath(name, value, null, env)
}

/** Set the global config value by name. */
export async function addGlobalConfigValue(
  name: string,
  value: string
): Promise<void> {
  await git(
    ['config', '--global', '--add', name, value],
    __dirname,
    'addGlobalConfigValue'
  )
}

/**
 * Adds an existing absolute directory to `safe.directory` if it's not already
 * present, allowing Git to use that directory when it belongs to another user.
 *
 * Resolves the canonical path and rejects values that Git would interpret as
 * an exception for multiple directories.
 */
export async function addSafeDirectory(path: string) {
  if (!isAbsolute(path)) {
    throw new Error('A directory exception requires an absolute path.')
  }

  path = await realpath(path)
  path = __WIN32__ ? path.replaceAll('\\', '/') : path
  if (path.endsWith('/*')) {
    throw new Error('A directory exception must refer to a single directory.')
  }

  // UNC-paths on Windows need to be prefixed with `%(prefix)/`, see
  // https://github.com/git-for-windows/git/commit/e394a16023cbb62784e380f70ad8a833fb960d68
  if (__WIN32__ && path[0] === '/') {
    path = `%(prefix)/${path}`
  }

  await addGlobalConfigValueIfMissing('safe.directory', path)
}

/** Set the global config value by name. */
export async function addGlobalConfigValueIfMissing(
  name: string,
  value: string
): Promise<void> {
  const { stdout, exitCode } = await git(
    ['config', '--global', '-z', '--fixed-value', '--get-all', name, value],
    __dirname,
    'addGlobalConfigValue',
    { successExitCodes: new Set([0, 1]) }
  )

  if (exitCode === 1 || !stdout.split('\0').includes(value)) {
    await addGlobalConfigValue(name, value)
  }
}

/**
 * Set config value by name
 *
 * @param path The path to execute the `git` command in. If null
 *             we'll use the global configuration (i.e. --global)
 *             and execute the Git call from the same location that
 *             GitHub Desktop is installed in.
 */
async function setConfigValueInPath(
  name: string,
  value: string,
  path: string | null,
  env?: {
    HOME: string
  }
): Promise<void> {
  const options = env ? { env } : undefined

  const flags = ['config']

  if (!path) {
    flags.push('--global')
  }

  flags.push('--replace-all', name, value)

  await git(flags, path || __dirname, 'setConfigValueInPath', options)
}

/** Remove the local config value by name. */
export async function removeConfigValue(
  repository: Repository,
  name: string,
  env?: {
    HOME: string
  }
): Promise<void> {
  return removeConfigValueInPath(name, repository.path, env)
}

/** Remove the global config value by name. */
export async function removeGlobalConfigValue(
  name: string,
  env?: {
    HOME: string
  }
): Promise<void> {
  return removeConfigValueInPath(name, null, env)
}

/**
 * Remove config value by name
 *
 * @param path The path to execute the `git` command in. If null
 *             we'll use the global configuration (i.e. --global)
 *             and execute the Git call from the same location that
 *             GitHub Desktop is installed in.
 */
async function removeConfigValueInPath(
  name: string,
  path: string | null,
  env?: {
    HOME: string
  }
): Promise<void> {
  const options = env ? { env } : undefined

  const flags = ['config']

  if (!path) {
    flags.push('--global')
  }

  flags.push('--unset-all', name)

  await git(flags, path || __dirname, 'removeConfigValueInPath', options)
}

export interface IConfigValueOrigin {
  readonly value: string
  readonly scope: string
  readonly origin: string
}

/**
 * Look up a config value along with its source file and scope.
 * Requires Git 2.26+ for --show-scope.
 */
export async function getConfigValueWithOrigin(
  repository: Repository,
  name: string
): Promise<IConfigValueOrigin | null> {
  const result = await git(
    ['config', '--show-origin', '--show-scope', '-z', name],
    repository.path,
    'getConfigValueWithOrigin',
    // 0 = found, 1 = key not set, 128 = not a git repo or git error
    { successExitCodes: new Set([0, 1, 128]) }
  )

  if (result.exitCode !== 0) {
    return null
  }

  const parts = result.stdout.split('\0')
  if (parts.length >= 3) {
    return {
      scope: parts[0],
      origin: parts[1],
      value: parts[2],
    }
  }

  return null
}

/**
 * Extract the file path from a config value origin, stripping the `file:` prefix.
 * When repositoryPath is provided, relative paths (e.g. `.git/config` for local
 * scope) are resolved to absolute paths.
 */
export function getOriginFilePath(
  origin: IConfigValueOrigin,
  repositoryPath?: string
): string {
  const filePath = origin.origin.replace(/^file:/, '')
  // Git returns relative paths for local/worktree scope (e.g. `.git/config`)
  if (repositoryPath && !/^([a-zA-Z]:|[/\\])/.test(filePath)) {
    const base = repositoryPath.replace(/[\\/]+$/, '')
    return `${base}/${filePath}`
  }
  return filePath
}

/**
 * Check whether a global-scoped config value comes from a conditionally
 * included file (via includeIf directive) rather than a standard location.
 */
export function isConditionalInclude(origin: IConfigValueOrigin): boolean {
  if (origin.scope !== 'global') {
    return false
  }
  const filePath = getOriginFilePath(origin)
  return (
    !/[/\\]\.gitconfig$/i.test(filePath) &&
    !/[/\\]\.config[/\\]git[/\\]config$/i.test(filePath)
  )
}

/** Format a human-readable scope description for a config value origin. */
export function formatConfigScope(origin: IConfigValueOrigin): string {
  if (origin.scope === 'local') {
    return 'local'
  } else if (origin.scope === 'system') {
    return 'system'
  } else if (origin.scope === 'worktree') {
    return 'worktree'
  } else if (origin.scope === 'global') {
    return isConditionalInclude(origin) ? 'global, via [includeIf]' : 'global'
  }
  return origin.scope
}

/**
 * Format the file path for a config value origin.
 * For local/worktree scope, displays the path with a `<repo>` prefix.
 */
export function formatConfigPath(
  origin: IConfigValueOrigin,
  repositoryPath: string
): string {
  const rawPath = origin.origin.replace(/^file:/, '')
  if (origin.scope === 'local' || origin.scope === 'worktree') {
    // Git returns relative paths for local scope (e.g. `.git/config`)
    if (!/^([a-zA-Z]:|[/\\])/.test(rawPath)) {
      return '<repo>/' + rawPath
    }
    // Absolute path — strip repo prefix
    const normalized = repositoryPath.replace(/[\\/]+$/, '')
    if (rawPath.toLowerCase().startsWith(normalized.toLowerCase())) {
      return '<repo>' + rawPath.slice(normalized.length)
    }
  }
  return rawPath
}
