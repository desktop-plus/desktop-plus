import assert from 'node:assert/strict'
import { it } from 'node:test'
import { mkdir, readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import { ForgeMakeResult } from '@electron-forge/shared-types'
import { createTempDirectory } from '../app/test/helpers/temp'
import { getSemverCompatibleVersion, getVersion } from '../app/package-info'
import { collectArtifacts, getWindowsInstallerOptions } from './forge-makers'

it('preserves installer artifacts and rewrites Squirrel manifests to architecture-qualified packages', async t => {
  const root = await createTempDirectory(t)
  const makerDir = join(root, 'make')
  await mkdir(makerDir)
  const prefix = `https://github.com/desktop-plus/desktop-plus/releases/download/v${getVersion()}/DesktopPlus-arm64-${getSemverCompatibleVersion()}`
  const hash = 'a'.repeat(40)
  const names = [
    'DesktopPlusSetup-arm64.exe',
    'DesktopPlusSetup-arm64.msi',
    'DesktopPlus-3.7.3-beta1-full.nupkg',
    'DesktopPlus-3.7.3-beta1-delta.nupkg',
    'RELEASES',
  ]
  for (const name of names) {
    await writeFile(
      join(makerDir, name),
      name === 'RELEASES'
        ? `${hash} DesktopPlus-3.7.3-beta1-full.nupkg 123\r\n${hash} DesktopPlus-3.7.3-beta1-delta.nupkg 45\r\n`
        : name
    )
  }
  const result: ForgeMakeResult = {
    platform: 'win32',
    arch: 'arm64',
    artifacts: names.map(name => join(makerDir, name)),
    packageJSON: {},
  }
  await collectArtifacts([result], root)
  assert.equal(
    await readFile(join(root, 'RELEASES'), 'utf8'),
    `${hash} ${prefix}-full.nupkg 123\r\n${hash} ${prefix}-delta.nupkg 45\r\n`
  )
  for (const kind of ['full', 'delta']) {
    const name = `DesktopPlus-arm64-${getSemverCompatibleVersion()}-${kind}.nupkg`
    assert.ok(result.artifacts.includes(join(root, name)))
    assert.equal(
      await readFile(join(root, name), 'utf8'),
      `DesktopPlus-3.7.3-beta1-${kind}.nupkg`
    )
  }
  assert.equal(await readFile(join(root, names[0]), 'utf8'), names[0])
})

it('skips Windows MSI generation only when DESKTOP_SKIP_MSI=1', t => {
  const previousSkipMsi = process.env.DESKTOP_SKIP_MSI
  const previousReleaseChannel = process.env.RELEASE_CHANNEL
  t.after(() => {
    if (previousSkipMsi === undefined) {
      delete process.env.DESKTOP_SKIP_MSI
    } else {
      process.env.DESKTOP_SKIP_MSI = previousSkipMsi
    }
    if (previousReleaseChannel === undefined) {
      delete process.env.RELEASE_CHANNEL
    } else {
      process.env.RELEASE_CHANNEL = previousReleaseChannel
    }
  })

  // Keep the test isolated from release signing checks when CI runs with
  // RELEASE_CHANNEL set to test/beta/production.
  process.env.RELEASE_CHANNEL = 'development'

  delete process.env.DESKTOP_SKIP_MSI
  assert.equal(getWindowsInstallerOptions().noMsi, false)

  process.env.DESKTOP_SKIP_MSI = '1'
  assert.equal(getWindowsInstallerOptions().noMsi, true)
})
