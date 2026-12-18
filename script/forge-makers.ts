/* eslint-disable no-sync */

import { createReadStream } from 'fs'
import { writeFile, chmod, readFile } from 'fs/promises'
import * as path from 'path'
import type * as electronInstaller from 'electron-winstaller'
import type { ForgeMakeResult } from '@electron-forge/shared-types'
import * as crypto from 'crypto'
import {
  getVersion,
  getProductName,
  getCompanyName,
  getSemverCompatibleVersion,
} from '../app/package-info'
import {
  getOSXZipName,
  getWindowsIdentifierName,
  getWindowsReleaseNugetPackageName,
  getWindowsStandaloneName,
  getWindowsInstallerName,
  shouldMakeDelta,
  getUpdatesURL,
  isPublishable,
  getBundleSizes,
  getDistPath,
  getDistRoot,
  getIconDirectory,
} from './dist-info'
import { isGitHubActions } from './build-platforms'
import { existsSync, writeFileSync } from 'fs'
import { computeBundleHashSync } from '../app/src/lib/compute-bundle-hash'
import { copyFile } from 'fs/promises'
import { basename, join } from 'path'
import { assertNonNullable } from '../app/src/lib/fatal-error'

import { rewriteWindowsReleasesFile } from './windows-releases'
import { packageAppImage } from './package-appimage'
import { packageDebian, packageTransitionalDebian } from './package-debian'
import { packageRedhat } from './package-redhat'

const productName = getProductName()
const outputDir = getDistRoot()

const assertExistsSync = (path: string) => {
  if (!existsSync(path)) {
    throw new Error(`Expected ${path} to exist`)
  }
}

/** Preserve Squirrel identity, delta updates, MSI/EXE names and Azure signing. */
export function getWindowsInstallerOptions(): Omit<
  electronInstaller.Options,
  'appDirectory' | 'outputDirectory'
> {
  const iconSource = join(getIconDirectory(), 'icon-logo.ico')

  if (!existsSync(iconSource)) {
    console.error(`expected setup icon not found at location: ${iconSource}`)
    throw new Error(`Missing installer icon: ${iconSource}`)
  }

  const splashScreenPath = path.resolve(
    __dirname,
    '../app/static/logos/win32-installer-splash.gif'
  )

  if (!existsSync(splashScreenPath)) {
    console.error(
      `expected setup splash screen gif not found at location: ${splashScreenPath}`
    )
    throw new Error(`Missing installer splash screen: ${splashScreenPath}`)
  }

  const iconUrl = 'https://desktop.githubusercontent.com/app-icon.ico'

  const nugetPkgName = getWindowsIdentifierName()
  const options: Omit<
    electronInstaller.Options,
    'appDirectory' | 'outputDirectory'
  > = {
    name: nugetPkgName,
    version: getSemverCompatibleVersion(),
    description: productName, // Required by SignPath
    authors: getCompanyName(),
    iconUrl: iconUrl,
    setupIcon: iconSource,
    loadingGif: splashScreenPath,
    exe: `${nugetPkgName}.exe`,
    title: productName,
    setupExe: getWindowsStandaloneName(),
    setupMsi: getWindowsInstallerName(),
    noMsi: process.env.DESKTOP_SKIP_MSI === '1',
  }

  if (shouldMakeDelta()) {
    const url = new URL(getUpdatesURL())
    // Make sure Squirrel.Windows isn't affected by partially or completely
    // disabled releases.
    url.searchParams.set('bypassStaggeredRelease', '1')
    options.remoteReleases = url.toString()
  }

  if (isGitHubActions() && isPublishable()) {
    assertNonNullable(process.env.RUNNER_TEMP, 'Missing RUNNER_TEMP env var')

    const acsPath = join(process.env.RUNNER_TEMP, 'acs')
    const dlibPath = join(acsPath, 'bin', 'x64', 'Azure.CodeSigning.Dlib.dll')

    assertExistsSync(dlibPath)

    const metadataPath = join(acsPath, 'metadata.json')
    const acsMetadata = {
      Endpoint: 'https://wus3.codesigning.azure.net/',
      CodeSigningAccountName: 'GitHubInc',
      CertificateProfileName: 'GitHubInc',
      CorrelationId: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`,
    }
    writeFileSync(metadataPath, JSON.stringify(acsMetadata))

    options.signWithParams = `/v /fd SHA256 /tr "http://timestamp.acs.microsoft.com" /td SHA256 /dlib "${dlibPath}" /dmdf "${metadataPath}"`
  }

  return options
}

/** Copy Forge artifacts to the paths consumed by Desktop's release service. */
export async function collectArtifacts(
  results: ForgeMakeResult[],
  outputDir: string
) {
  for (const result of results) {
    const names = new Map<string, string>()
    const releaseUrls = new Map<string, string>()
    for (const artifact of result.artifacts) {
      const name = basename(artifact)
      let destinationName = name
      if (result.platform === 'darwin' && name.endsWith('.zip')) {
        destinationName = getOSXZipName()
      } else if (result.platform === 'win32') {
        const match = /-(full|delta)\.nupkg$/.exec(name)
        if (match) {
          destinationName = getWindowsReleaseNugetPackageName(
            result.arch,
            match[1]
          )
          releaseUrls.set(name, getGitHubReleaseAssetURL(destinationName))
        }
      }
      const destination = join(outputDir, destinationName)
      await copyFile(artifact, destination)
      names.set(name, destinationName)
    }

    if (result.platform === 'win32') {
      const releases = join(outputDir, 'RELEASES')
      const contents = await readFile(releases, 'utf8')
      await writeFile(
        releases,
        rewriteWindowsReleasesFile(contents, releaseUrls)
      )
    }
    result.artifacts = result.artifacts.map(artifact =>
      join(outputDir, names.get(basename(artifact)) ?? basename(artifact))
    )
  }
  return results
}

/** Record release-service metadata only after every maker succeeds. */
export async function finishMaking(results: ForgeMakeResult[]) {
  await collectArtifacts(results, outputDir)
  await writeFile(
    join(outputDir, 'bundle-size.json'),
    JSON.stringify(getBundleSizes())
  )
  await writeFile(
    join(outputDir, 'bundle-hash.json'),
    JSON.stringify({
      bundleHash: computeBundleHashSync(path.join(__dirname, '..', 'out')),
    })
  )
  return results
}

function getSha256Checksum(fullPath: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const algo = 'sha256'
    const shasum = crypto.createHash(algo)

    const s = createReadStream(fullPath)
    s.on('data', function (d) {
      shasum.update(d)
    })
    s.on('error', err => {
      reject(err)
    })
    s.on('end', function () {
      const d = shasum.digest('hex')
      resolve(d)
    })
  })
}

async function generateChecksums(files: Array<string>) {
  const distRoot = getDistRoot()

  const checksums = new Map<string, string>()

  for (const f of files) {
    const checksum = await getSha256Checksum(f)
    checksums.set(f, checksum)
  }

  let checksumsText = `Checksums: \n`

  for (const [fullPath, checksum] of checksums) {
    const fileName = path.basename(fullPath)
    checksumsText += `${checksum} - ${fileName}\n`

    const checksumFilePath = `${fullPath}.sha256`
    await writeFile(checksumFilePath, checksum)
  }

  const checksumFile = path.join(distRoot, 'checksums.txt')

  await writeFile(checksumFile, checksumsText)
}

export async function packageLinux() {
  const helperPath = path.join(getDistPath(), 'chrome-sandbox')
  const exists = existsSync(helperPath)

  if (exists) {
    console.log('Updating file mode for chrome-sandbox…')
    await chmod(helperPath, 0o4755)
  }
  const appImagePackage = await packageAppImage()
  const debianPackage = await packageDebian()
  const transitionalDebianPackage = await packageTransitionalDebian()
  const redhatPackage = await packageRedhat()

  const installers = [
    appImagePackage,
    debianPackage,
    transitionalDebianPackage,
    redhatPackage,
  ]

  console.log(`Installers created:`)
  for (const installer of installers) {
    console.log(` - ${installer}`)
  }

  await generateChecksums(installers)
}

/** URL from which a file attached to this version's GitHub release is downloaded. */
function getGitHubReleaseAssetURL(fileName: string) {
  return `https://github.com/desktop-plus/desktop-plus/releases/download/v${getVersion()}/${fileName}`
}
