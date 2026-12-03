import * as React from 'react'
import { Account, isDotComAccount, isSameAccount } from '../../models/account'
import { PreferencesTab } from '../../models/preferences'
import { Dispatcher } from '../dispatcher'
import { TabBar, TabBarType } from '../tab-bar'
import { Accounts } from './accounts'
import { SelfHostedApiType } from '../../lib/stores/sign-in-store'
import { Advanced } from './advanced'
import { Git } from './git'
import { assertNever } from '../../lib/fatal-error'
import { Dialog, DialogFooter, DialogError } from '../dialog'
import {
  getGlobalConfigValue,
  setGlobalConfigValue,
} from '../../lib/git/config'
import { lookupPreferredEmail } from '../../lib/email'
import { Shell, getAvailableShells } from '../../lib/shells'
import { getAvailableEditors } from '../../lib/editors/lookup'
import {
  gitAuthorNameIsValid,
  InvalidGitAuthorNameMessage,
} from '../lib/identifier-rules'
import { Appearance } from './appearance'
import { ApplicationTheme } from '../lib/application-theme'
import { TitleBarStyle } from '../lib/title-bar-style'
import { OkCancelButtonGroup } from '../dialog/ok-cancel-button-group'
import { Integrations } from './integrations'
import { BranchSortOrder } from '../../models/branch-sort-order'
import { DiffFontFamily } from '../../models/diff-font'
import {
  UncommittedChangesStrategy,
  defaultUncommittedChangesStrategy,
} from '../../models/uncommitted-changes-strategy'
import { Octicon } from '../octicons'
import * as octicons from '../octicons/octicons.generated'
import {
  isConfigFileLockError,
  parseConfigLockFilePathFromError,
} from '../../lib/git'
import { ConfigLockFileExists } from '../lib/config-lock-file-exists'
import {
  setDefaultBranch,
  getDefaultBranch,
} from '../../lib/helpers/default-branch'
import { Prompts } from './prompts'
import { Repository } from '../../models/repository'
import { Notifications } from './notifications'
import { Accessibility } from './accessibility'
import { ShowBranchNameInRepoListSetting } from '../../models/show-branch-name-in-repo-list'
import {
  CopyPathNormalization,
  defaultCopyPathNormalization,
} from '../../models/copy-path-normalization'
import { CopilotPreferences } from './copilot'
import type {
  CopilotFeature,
  CopilotModelsByAccount,
  CopilotModelSelectionsByAccount,
  CopilotQuotaSnapshotsByAccount,
} from '../../lib/stores/copilot-store'
import { getCopilotAccountCacheKey } from '../../lib/stores/copilot-store'
import type { IBYOKProvider } from '../../lib/copilot/byok'
import { PopupType } from '../../models/popup'
import {
  ICustomIntegration,
  TargetPathArgument,
  isValidCustomIntegration,
} from '../../lib/custom-integration'
import {
  defaultGitHookEnvShell,
  defaultHooksEnvEnabledValue,
  getCacheHooksEnv,
  getGitHookEnvShell,
  getHooksEnvEnabled,
  setCacheHooksEnv,
  setGitHookEnvShell,
  setHooksEnvEnabled,
} from '../../lib/hooks/config'
import {
  DateFormat,
  TimeFormat,
  INumberFormat,
  getPreferAbsoluteDates,
  getDateFormatPreference,
  getTimeFormatPreference,
  getNumberFormatPreference,
  setDateFormatPreference,
  setTimeFormatPreference,
  setNumberFormatPreference,
} from '../../models/formatting-preferences'
import { validateCopilotAppPath } from '../../lib/copilot-app'
import {
  CommitIdentityMode,
  ICommitIdentityEdit,
  ICommitIdentitySettings,
  isValidManagedCommitIdentity,
} from '../../lib/managed-commit-identity'

interface IPreferencesProps {
  readonly commitIdentitySettings: ICommitIdentitySettings
  readonly dispatcher: Dispatcher
  readonly accounts: ReadonlyArray<Account>
  readonly repository: Repository | null
  readonly onDismissed: () => void
  readonly useWindowsOpenSSH: boolean
  readonly showCommitLengthWarning: boolean
  readonly showCommitAuthorInfo: boolean
  readonly notificationsEnabled: boolean
  readonly optOutOfUsageTracking: boolean
  readonly useExternalCredentialHelper: boolean
  readonly initialSelectedTab?: PreferencesTab
  readonly confirmRepositoryRemoval: boolean
  readonly confirmDiscardChanges: boolean
  readonly confirmDiscardChangesPermanently: boolean
  readonly confirmDiscardStash: boolean
  readonly confirmCheckoutCommit: boolean
  readonly confirmForcePush: boolean
  readonly confirmUndoCommit: boolean
  readonly askForConfirmationOnCommitFilteredChanges: boolean
  readonly confirmCommitMessageOverride: boolean
  readonly confirmWorktreeRemoval: boolean
  readonly uncommittedChangesStrategy: UncommittedChangesStrategy
  readonly selectedExternalEditor: string | null
  readonly selectedShell: Shell
  readonly selectedTheme: ApplicationTheme
  readonly selectedTabSize: number
  readonly alwaysShowWorktreeList: boolean
  readonly recentRepositoriesCount: number
  readonly selectedDiffFontSize: number
  readonly selectedDiffFontFamily: DiffFontFamily
  readonly useCustomEditor: boolean
  readonly customEditor: ICustomIntegration | null
  readonly useSystemDefaultProgram: boolean
  readonly useCustomShell: boolean
  readonly customShell: ICustomIntegration | null
  readonly copilotAppPath: string | null
  readonly branchPresetScript: ICustomIntegration | null
  readonly titleBarStyle: TitleBarStyle
  readonly showChangedFileCount: boolean
  readonly showWorktrees: boolean
  readonly showWorktreesInRepoList: boolean
  readonly showCompareTab: boolean
  readonly showConventionalCommitBadges: boolean
  readonly repositoryIndicatorsEnabled: boolean
  readonly showBranchNameInRepoList: ShowBranchNameInRepoListSetting
  readonly branchSortOrder: BranchSortOrder
  readonly hideWindowOnQuit: boolean
  readonly autoInstallUpdates: boolean
  readonly onEditGlobalGitConfig: () => void
  readonly underlineLinks: boolean
  readonly showDiffCheckMarks: boolean
  readonly copyPathNormalization: CopyPathNormalization
  readonly selectedCopilotModelsByAccount: CopilotModelSelectionsByAccount
  readonly copilotModelsByAccount: CopilotModelsByAccount
  readonly copilotQuotaSnapshotsByAccount: CopilotQuotaSnapshotsByAccount
  readonly byokProviders: ReadonlyArray<IBYOKProvider>
  readonly alwaysUseCopilotForConflictResolution: boolean
}

interface IPreferencesState {
  readonly commitIdentityMode: CommitIdentityMode
  readonly manageExternalApplications: boolean
  readonly commitIdentityEdits: ReadonlyArray<ICommitIdentityEdit>
  readonly selectedIndex: PreferencesTab
  readonly committerName: string
  readonly committerEmail: string
  readonly defaultBranch: string
  readonly initialCommitterName: string | null
  readonly initialCommitterEmail: string | null
  readonly initialDefaultBranch: string | null
  /** Prevents saving prefilled account defaults over an includeIf identity. */
  readonly committerNameEdited: boolean
  readonly committerEmailEdited: boolean
  readonly disallowedCharactersMessage: string | null
  readonly useWindowsOpenSSH: boolean
  readonly showCommitLengthWarning: boolean
  readonly showCommitAuthorInfo: boolean
  readonly notificationsEnabled: boolean
  readonly optOutOfUsageTracking: boolean
  readonly useExternalCredentialHelper: boolean
  readonly confirmRepositoryRemoval: boolean
  readonly confirmDiscardChanges: boolean
  readonly confirmDiscardChangesPermanently: boolean
  readonly confirmDiscardStash: boolean
  readonly confirmCheckoutCommit: boolean
  readonly confirmForcePush: boolean
  readonly confirmUndoCommit: boolean
  readonly askForConfirmationOnCommitFilteredChanges: boolean
  readonly confirmCommitMessageOverride: boolean
  readonly confirmWorktreeRemoval: boolean
  readonly uncommittedChangesStrategy: UncommittedChangesStrategy
  readonly availableEditors: ReadonlyArray<string>
  readonly useCustomEditor: boolean
  readonly customEditor: ICustomIntegration
  readonly useSystemDefaultProgram: boolean
  readonly useCustomShell: boolean
  readonly customShell: ICustomIntegration
  readonly copilotAppPath: string
  readonly copilotAppPathError?: string
  readonly branchPresetScript: ICustomIntegration
  readonly selectedExternalEditor: string | null
  readonly availableShells: ReadonlyArray<Shell>
  readonly selectedShell: Shell
  readonly titleBarStyle: TitleBarStyle
  readonly showChangedFileCount: boolean
  readonly recentRepositoriesCount: number
  readonly showWorktrees: boolean
  readonly showWorktreesInRepoList: boolean
  readonly showCompareTab: boolean
  readonly showConventionalCommitBadges: boolean
  /**
   * If unable to save Git configuration values (name, email)
   * due to an existing configuration lock file this property
   * will contain the (fully qualified) path to said lock file
   * such that an error may be presented and the user given a
   * choice to delete the lock file.
   */
  readonly existingLockFilePath?: string
  readonly repositoryIndicatorsEnabled: boolean
  readonly showBranchNameInRepoList: ShowBranchNameInRepoListSetting
  readonly branchSortOrder: BranchSortOrder
  readonly hideWindowOnQuit: boolean
  readonly autoInstallUpdates: boolean

  readonly initiallySelectedTheme: ApplicationTheme
  readonly initiallySelectedTabSize: number
  readonly alwaysShowWorktreeList: boolean
  readonly initiallySelectedDiffFontSize: number
  readonly initiallySelectedDiffFontFamily: DiffFontFamily

  readonly isLoadingGitConfig: boolean

  readonly underlineLinks: boolean

  readonly showDiffCheckMarks: boolean

  readonly selectedGitTabIndex?: number
  readonly enableGitHookEnv: boolean | undefined
  readonly cacheGitHookEnv: boolean | undefined
  readonly selectedGitHookEnvShell: string | undefined
  // Whether the preferences related to Git hooks environment have been changed
  readonly hooksPreferencesDirty: boolean
  readonly copyPathNormalization: CopyPathNormalization

  readonly selectedCopilotModelsByAccount: CopilotModelSelectionsByAccount
  readonly alwaysUseCopilotForConflictResolution: boolean
  readonly selectedDateFormat?: DateFormat
  readonly selectedTimeFormat?: TimeFormat
  readonly selectedNumberFormat?: INumberFormat
  readonly preferAbsoluteDates?: boolean
}

/**
 * Default custom integration values to coalesce with. We can't make up a path
 * nor a bundle ID, but we can at least provide a default argument.
 */
const DefaultCustomIntegration: ICustomIntegration = {
  path: '',
  bundleID: undefined,
  arguments: TargetPathArgument,
}

/** The app-level preferences component. */
export class Preferences extends React.Component<
  IPreferencesProps,
  IPreferencesState
> {
  public constructor(props: IPreferencesProps) {
    super(props)

    this.state = {
      commitIdentityMode: props.commitIdentitySettings.mode,
      manageExternalApplications:
        props.commitIdentitySettings.manageExternalApplications ?? false,
      commitIdentityEdits: [],
      selectedIndex: this.props.initialSelectedTab || PreferencesTab.Accounts,
      committerName: '',
      committerEmail: '',
      defaultBranch: '',
      initialCommitterName: null,
      initialCommitterEmail: null,
      initialDefaultBranch: null,
      committerNameEdited: false,
      committerEmailEdited: false,
      disallowedCharactersMessage: null,
      availableEditors: [],
      useCustomEditor: this.props.useCustomEditor,
      customEditor: this.props.customEditor ?? DefaultCustomIntegration,
      useSystemDefaultProgram: this.props.useSystemDefaultProgram,
      useCustomShell: this.props.useCustomShell,
      customShell: this.props.customShell ?? DefaultCustomIntegration,
      copilotAppPath: this.props.copilotAppPath ?? '',
      branchPresetScript:
        this.props.branchPresetScript ?? DefaultCustomIntegration,
      useWindowsOpenSSH: false,
      showCommitLengthWarning: false,
      showCommitAuthorInfo: false,
      notificationsEnabled: true,
      optOutOfUsageTracking: false,
      useExternalCredentialHelper: false,
      confirmRepositoryRemoval: false,
      confirmDiscardChanges: false,
      confirmDiscardChangesPermanently: false,
      confirmDiscardStash: false,
      confirmCheckoutCommit: false,
      confirmForcePush: false,
      confirmUndoCommit: false,
      askForConfirmationOnCommitFilteredChanges: false,
      confirmCommitMessageOverride: true,
      confirmWorktreeRemoval: true,
      uncommittedChangesStrategy: defaultUncommittedChangesStrategy,
      selectedExternalEditor: this.props.selectedExternalEditor,
      availableShells: [],
      selectedShell: this.props.selectedShell,
      titleBarStyle: this.props.titleBarStyle,
      showChangedFileCount: this.props.showChangedFileCount,
      recentRepositoriesCount: this.props.recentRepositoriesCount,
      showWorktrees: this.props.showWorktrees,
      showWorktreesInRepoList: this.props.showWorktreesInRepoList,
      showCompareTab: this.props.showCompareTab,
      showConventionalCommitBadges: this.props.showConventionalCommitBadges,
      repositoryIndicatorsEnabled: this.props.repositoryIndicatorsEnabled,
      showBranchNameInRepoList: this.props.showBranchNameInRepoList,
      branchSortOrder: this.props.branchSortOrder,
      hideWindowOnQuit: this.props.hideWindowOnQuit,
      autoInstallUpdates: this.props.autoInstallUpdates,
      initiallySelectedTheme: this.props.selectedTheme,
      initiallySelectedTabSize: this.props.selectedTabSize,
      alwaysShowWorktreeList: this.props.alwaysShowWorktreeList,
      initiallySelectedDiffFontSize: this.props.selectedDiffFontSize,
      initiallySelectedDiffFontFamily: this.props.selectedDiffFontFamily,
      isLoadingGitConfig: true,
      underlineLinks: this.props.underlineLinks,
      showDiffCheckMarks: this.props.showDiffCheckMarks,
      enableGitHookEnv: getHooksEnvEnabled(),
      cacheGitHookEnv: getCacheHooksEnv(),
      selectedGitHookEnvShell: getGitHookEnvShell(),
      hooksPreferencesDirty: false,
      copyPathNormalization:
        this.props.copyPathNormalization ?? defaultCopyPathNormalization,
      selectedCopilotModelsByAccount: this.props.selectedCopilotModelsByAccount,
      alwaysUseCopilotForConflictResolution:
        this.props.alwaysUseCopilotForConflictResolution,
      selectedDateFormat: getDateFormatPreference(),
      selectedTimeFormat: getTimeFormatPreference(),
      selectedNumberFormat: getNumberFormatPreference(),
      preferAbsoluteDates: getPreferAbsoluteDates(),
    }
  }

  public async componentWillMount() {
    const initialCommitterName = await getGlobalConfigValue('user.name')
    const initialCommitterEmail = await getGlobalConfigValue('user.email')
    const initialDefaultBranch = await getDefaultBranch()

    let committerName = initialCommitterName
    let committerEmail = initialCommitterEmail

    if (!committerName || !committerEmail) {
      const { accounts } = this.props
      const account = accounts.find(isDotComAccount) ?? accounts.at(0)

      if (account) {
        if (!committerName) {
          committerName = account.login
        }

        if (!committerEmail) {
          committerEmail = lookupPreferredEmail(account)
        }
      }
    }

    committerName = committerName || ''
    committerEmail = committerEmail || ''

    const [editors, shells] = await Promise.all([
      getAvailableEditors(),
      getAvailableShells(),
    ])

    // Kick off Copilot model list fetch (non-blocking)
    this.props.dispatcher.fetchCopilotModels()
    this.props.dispatcher.fetchCopilotQuotaSnapshots()

    const availableEditors = editors.map(e => e.editor) ?? null
    const availableShells = shells.map(e => e.shell) ?? null

    this.setState({
      committerName,
      committerEmail,
      defaultBranch: initialDefaultBranch,
      initialCommitterName,
      initialCommitterEmail,
      initialDefaultBranch,
      useWindowsOpenSSH: this.props.useWindowsOpenSSH,
      showCommitLengthWarning: this.props.showCommitLengthWarning,
      showCommitAuthorInfo: this.props.showCommitAuthorInfo,
      notificationsEnabled: this.props.notificationsEnabled,
      optOutOfUsageTracking: this.props.optOutOfUsageTracking,
      useExternalCredentialHelper: this.props.useExternalCredentialHelper,
      confirmRepositoryRemoval: this.props.confirmRepositoryRemoval,
      confirmDiscardChanges: this.props.confirmDiscardChanges,
      confirmDiscardChangesPermanently:
        this.props.confirmDiscardChangesPermanently,
      confirmDiscardStash: this.props.confirmDiscardStash,
      confirmCheckoutCommit: this.props.confirmCheckoutCommit,
      confirmForcePush: this.props.confirmForcePush,
      confirmUndoCommit: this.props.confirmUndoCommit,
      askForConfirmationOnCommitFilteredChanges:
        this.props.askForConfirmationOnCommitFilteredChanges,
      confirmCommitMessageOverride: this.props.confirmCommitMessageOverride,
      confirmWorktreeRemoval: this.props.confirmWorktreeRemoval,
      uncommittedChangesStrategy: this.props.uncommittedChangesStrategy,
      availableShells,
      availableEditors,
      useCustomEditor: this.props.useCustomEditor,
      customEditor: this.props.customEditor ?? DefaultCustomIntegration,
      useSystemDefaultProgram: this.props.useSystemDefaultProgram,
      useCustomShell: this.props.useCustomShell,
      customShell: this.props.customShell ?? DefaultCustomIntegration,
      copilotAppPath: this.props.copilotAppPath ?? '',
      branchPresetScript:
        this.props.branchPresetScript ?? DefaultCustomIntegration,
      isLoadingGitConfig: false,
    })
  }

  public componentDidUpdate(prevProps: IPreferencesProps) {
    if (
      prevProps.selectedCopilotModelsByAccount !==
      this.props.selectedCopilotModelsByAccount
    ) {
      this.setState({
        selectedCopilotModelsByAccount:
          this.props.selectedCopilotModelsByAccount,
      })
    }

    if (
      prevProps.alwaysUseCopilotForConflictResolution !==
      this.props.alwaysUseCopilotForConflictResolution
    ) {
      this.setState({
        alwaysUseCopilotForConflictResolution:
          this.props.alwaysUseCopilotForConflictResolution,
      })
    }
  }

  private onCancel = () => {
    if (this.state.initiallySelectedTheme !== this.props.selectedTheme) {
      this.onSelectedThemeChanged(this.state.initiallySelectedTheme)
    }
    if (this.state.initiallySelectedTabSize !== this.props.selectedTabSize) {
      this.onSelectedTabSizeChanged(this.state.initiallySelectedTabSize)
    }
    if (
      this.state.initiallySelectedDiffFontSize !==
      this.props.selectedDiffFontSize
    ) {
      this.onSelectedDiffFontSizeChanged(
        this.state.initiallySelectedDiffFontSize
      )
    }
    if (
      this.state.initiallySelectedDiffFontFamily !==
      this.props.selectedDiffFontFamily
    ) {
      this.onSelectedDiffFontFamilyChanged(
        this.state.initiallySelectedDiffFontFamily
      )
    }

    this.props.onDismissed()
  }

  public render() {
    return (
      <Dialog
        id="preferences"
        title={__DARWIN__ ? 'Settings' : 'Options'}
        onDismissed={this.onCancel}
        onSubmit={this.onSave}
      >
        {this.renderDisallowedCharactersError()}
        <div className="preferences-container">
          <TabBar
            onTabClicked={this.onTabClicked}
            selectedIndex={this.state.selectedIndex}
            type={TabBarType.Vertical}
          >
            <span id={this.getTabId(PreferencesTab.Accounts)}>
              <Octicon className="icon" symbol={octicons.home} />
              Accounts
            </span>
            <span id={this.getTabId(PreferencesTab.Integrations)}>
              <Octicon className="icon" symbol={octicons.person} />
              Integrations
            </span>
            <span id={this.getTabId(PreferencesTab.Copilot)}>
              <Octicon className="icon" symbol={octicons.copilot} />
              Copilot
            </span>
            <span id={this.getTabId(PreferencesTab.Git)}>
              <Octicon className="icon" symbol={octicons.gitCommit} />
              Git
            </span>
            <span id={this.getTabId(PreferencesTab.Appearance)}>
              <Octicon className="icon" symbol={octicons.paintbrush} />
              Appearance
            </span>
            <span id={this.getTabId(PreferencesTab.Notifications)}>
              <Octicon className="icon" symbol={octicons.bell} />
              Notifications
            </span>
            <span id={this.getTabId(PreferencesTab.Prompts)}>
              <Octicon className="icon" symbol={octicons.question} />
              Prompts
            </span>
            <span id={this.getTabId(PreferencesTab.Advanced)}>
              <Octicon className="icon" symbol={octicons.gear} />
              Advanced
            </span>
            <span id={this.getTabId(PreferencesTab.Accessibility)}>
              <Octicon className="icon" symbol={octicons.accessibility} />
              Accessibility
            </span>
          </TabBar>

          {this.renderActiveTab()}
        </div>
        {this.renderFooter()}
      </Dialog>
    )
  }

  private getTabId = (tab: PreferencesTab) => {
    let suffix
    switch (tab) {
      case PreferencesTab.Accounts:
        suffix = 'accounts'
        break
      case PreferencesTab.Integrations:
        suffix = 'integrations'
        break
      case PreferencesTab.Copilot:
        suffix = 'copilot'
        break
      case PreferencesTab.Git:
        suffix = 'git'
        break
      case PreferencesTab.Appearance:
        suffix = 'appearance'
        break
      case PreferencesTab.Notifications:
        suffix = 'notifications'
        break
      case PreferencesTab.Prompts:
        suffix = 'prompts'
        break
      case PreferencesTab.Advanced:
        suffix = 'advanced'
        break
      case PreferencesTab.Accessibility:
        suffix = 'accessibility'
        break
      default:
        return assertNever(tab, `Unknown tab type: ${tab}`)
    }

    return `preferences-tab-${suffix}`
  }

  private onDotComSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('dotcom')
  }

  private onEnterpriseSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('enterprise')
  }

  private onManageRepositories = (account: Account) => {
    this.props.dispatcher.showManageAccountRepositories(account)
  }

  private onBitbucketSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('bitbucket')
  }

  private onGitLabSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('gitlab')
  }

  private onCodebergSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('codeberg')
  }

  private onGiteaSignIn = () => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn('gitea')
  }

  private onSelfHostedSignIn = (apiType: SelfHostedApiType) => {
    this.props.onDismissed()
    this.props.dispatcher.showAccountSettingsSignIn({ selfHosted: apiType })
  }

  private onCopilotSignIn = () => {
    this.setState({ selectedIndex: PreferencesTab.Accounts })
  }

  private onOpenCopilotPlans = () => {
    this.props.dispatcher.openInBrowser(
      'https://github.com/features/copilot/plans'
    )
  }

  private onOpenCopilotFeatureSettings = () => {
    this.props.dispatcher.openInBrowser(
      'https://github.com/settings/copilot/features'
    )
  }

  private onLogout = (account: Account) => {
    this.props.dispatcher.removeAccount(account)
  }

  private renderDisallowedCharactersError() {
    const message = this.state.disallowedCharactersMessage
    if (message != null) {
      return <DialogError>{message}</DialogError>
    } else {
      return null
    }
  }

  private onSelectedGitTabIndexChanged = (index: number) => {
    this.setState({ selectedGitTabIndex: index })
  }

  private onEnableGitHookEnvChanged = (enableGitHookEnv: boolean) => {
    this.setState({ enableGitHookEnv, hooksPreferencesDirty: true })
  }

  private onCacheGitHookEnvChanged = (cacheGitHookEnv: boolean) => {
    this.setState({ cacheGitHookEnv, hooksPreferencesDirty: true })
  }

  private onSelectedGitHookEnvShellChanged = (selectedShell: string) => {
    this.setState({
      selectedGitHookEnvShell: selectedShell,
      hooksPreferencesDirty: true,
    })
  }

  private renderActiveTab() {
    const index = this.state.selectedIndex
    let View
    switch (index) {
      case PreferencesTab.Accounts:
        View = (
          <Accounts
            accounts={this.props.accounts}
            onDotComSignIn={this.onDotComSignIn}
            onEnterpriseSignIn={this.onEnterpriseSignIn}
            onBitbucketSignIn={this.onBitbucketSignIn}
            onGitLabSignIn={this.onGitLabSignIn}
            onCodebergSignIn={this.onCodebergSignIn}
            onGiteaSignIn={this.onGiteaSignIn}
            onSelfHostedSignIn={this.onSelfHostedSignIn}
            onLogout={this.onLogout}
            onManageRepositories={this.onManageRepositories}
          />
        )
        break
      case PreferencesTab.Integrations: {
        View = (
          <Integrations
            availableEditors={this.state.availableEditors}
            selectedExternalEditor={this.state.selectedExternalEditor}
            onSelectedEditorChanged={this.onSelectedEditorChanged}
            availableShells={this.state.availableShells}
            selectedShell={this.state.selectedShell}
            useCustomEditor={this.state.useCustomEditor}
            customEditor={this.state.customEditor}
            useSystemDefaultProgram={this.state.useSystemDefaultProgram}
            useCustomShell={this.state.useCustomShell}
            customShell={this.state.customShell}
            copilotAppPath={this.state.copilotAppPath}
            copilotAppPathError={this.state.copilotAppPathError}
            branchPresetScript={this.state.branchPresetScript}
            onSelectedShellChanged={this.onSelectedShellChanged}
            onUseCustomEditorChanged={this.onUseCustomEditorChanged}
            onCustomEditorChanged={this.onCustomEditorChanged}
            onUseSystemDefaultProgramChanged={
              this.onUseSystemDefaultProgramChanged
            }
            onUseCustomShellChanged={this.onUseCustomShellChanged}
            onCustomShellChanged={this.onCustomShellChanged}
            onCopilotAppPathChanged={this.onCopilotAppPathChanged}
            onBranchPresetScriptChanged={this.onBranchPresetScriptChanged}
            copyPathNormalization={this.state.copyPathNormalization}
            onCopyPathNormalizationChanged={this.onCopyPathNormalizationChanged}
          />
        )
        break
      }
      case PreferencesTab.Copilot:
        View = (
          <CopilotPreferences
            selectedCopilotModelsByAccount={
              this.state.selectedCopilotModelsByAccount
            }
            copilotModelsByAccount={this.props.copilotModelsByAccount}
            copilotQuotaSnapshotsByAccount={
              this.props.copilotQuotaSnapshotsByAccount
            }
            accounts={this.props.accounts}
            byokProviders={this.props.byokProviders}
            showBYOKSettings={true}
            onSignIn={this.onCopilotSignIn}
            onOpenCopilotPlans={this.onOpenCopilotPlans}
            onOpenCopilotFeatureSettings={this.onOpenCopilotFeatureSettings}
            alwaysUseCopilotForConflictResolution={
              this.state.alwaysUseCopilotForConflictResolution
            }
            onSelectedCopilotModelChanged={this.onSelectedCopilotModelChanged}
            onAlwaysUseCopilotForConflictResolutionChanged={
              this.onAlwaysUseCopilotForConflictResolutionChanged
            }
            onConfigureCustomProviders={this.onConfigureCustomProviders}
            onConfigureModels={this.onConfigureCopilotModels}
          />
        )
        break
      case PreferencesTab.Git: {
        const { existingLockFilePath } = this.state
        const error =
          existingLockFilePath !== undefined ? (
            <DialogError>
              <ConfigLockFileExists
                lockFilePath={existingLockFilePath}
                onLockFileDeleted={this.onLockFileDeleted}
                onError={this.onLockFileDeleteError}
              />
            </DialogError>
          ) : null

        View = (
          <>
            {error}
            <Git
              commitIdentityMode={this.state.commitIdentityMode}
              manageExternalApplications={this.state.manageExternalApplications}
              onManageExternalApplicationsChanged={
                this.onManageExternalApplicationsChanged
              }
              managedIdentities={this.getManagedIdentities()}
              onCommitIdentityModeChanged={this.onCommitIdentityModeChanged}
              onManagedIdentityChanged={this.onManagedIdentityChanged}
              name={this.state.committerName}
              email={this.state.committerEmail}
              accounts={this.props.accounts}
              defaultBranch={this.state.defaultBranch}
              onNameChanged={this.onCommitterNameChanged}
              onEmailChanged={this.onCommitterEmailChanged}
              onDefaultBranchChanged={this.onDefaultBranchChanged}
              isLoadingGitConfig={this.state.isLoadingGitConfig}
              onEditGlobalGitConfig={this.props.onEditGlobalGitConfig}
              selectedTabIndex={this.state.selectedGitTabIndex}
              onSelectedTabIndexChanged={this.onSelectedGitTabIndexChanged}
              onEnableGitHookEnvChanged={this.onEnableGitHookEnvChanged}
              onCacheGitHookEnvChanged={this.onCacheGitHookEnvChanged}
              onSelectedShellChanged={this.onSelectedGitHookEnvShellChanged}
              enableGitHookEnv={
                this.state.enableGitHookEnv ?? defaultHooksEnvEnabledValue
              }
              cacheGitHookEnv={this.state.cacheGitHookEnv ?? true}
              selectedShell={
                this.state.selectedGitHookEnvShell ?? defaultGitHookEnvShell
              }
              showCommitAuthorInfo={this.state.showCommitAuthorInfo}
              onShowCommitAuthorInfoChanged={this.onShowCommitAuthorInfoChanged}
            />
          </>
        )
        break
      }
      case PreferencesTab.Appearance:
        View = (
          <Appearance
            selectedTheme={this.props.selectedTheme}
            onSelectedThemeChanged={this.onSelectedThemeChanged}
            selectedTabSize={this.props.selectedTabSize}
            onSelectedTabSizeChanged={this.onSelectedTabSizeChanged}
            alwaysShowWorktreeList={this.state.alwaysShowWorktreeList}
            onAlwaysShowWorktreeListChanged={
              this.onAlwaysShowWorktreeListChanged
            }
            showChangedFileCount={this.state.showChangedFileCount}
            onShowChangedFileCountChange={this.onShowChangedFileCountChange}
            recentRepositoriesCount={this.state.recentRepositoriesCount}
            onRecentRepositoriesCountChanged={
              this.onRecentRepositoriesCountChanged
            }
            selectedDiffFontSize={this.props.selectedDiffFontSize}
            onSelectedDiffFontSizeChanged={this.onSelectedDiffFontSizeChanged}
            selectedDiffFontFamily={this.props.selectedDiffFontFamily}
            onSelectedDiffFontFamilyChanged={
              this.onSelectedDiffFontFamilyChanged
            }
            titleBarStyle={this.props.titleBarStyle}
            onTitleBarStyleChanged={this.onTitleBarStyleChanged}
            showWorktrees={this.state.showWorktrees}
            onShowWorktreesChanged={this.onShowWorktreesChanged}
            showWorktreesInRepoList={this.state.showWorktreesInRepoList}
            onShowWorktreesInRepoListChanged={
              this.onShowWorktreesInRepoListChanged
            }
            showCompareTab={this.state.showCompareTab}
            onShowCompareTabChanged={this.onShowCompareTabChanged}
            showConventionalCommitBadges={
              this.state.showConventionalCommitBadges
            }
            onShowConventionalCommitBadgesChanged={
              this.onShowConventionalCommitBadgesChanged
            }
            showBranchNameInRepoList={this.state.showBranchNameInRepoList}
            onShowBranchNameInRepoListChanged={
              this.onShowBranchNameInRepoListChanged
            }
            branchSortOrder={this.state.branchSortOrder}
            onBranchSortOrderChanged={this.onBranchSortOrderChanged}
            selectedDateFormat={
              this.state.selectedDateFormat ?? getDateFormatPreference()
            }
            onSelectedDateFormatChanged={this.onSelectedDateFormatChanged}
            selectedTimeFormat={
              this.state.selectedTimeFormat ?? getTimeFormatPreference()
            }
            onSelectedTimeFormatChanged={this.onSelectedTimeFormatChanged}
            selectedNumberFormat={
              this.state.selectedNumberFormat ?? getNumberFormatPreference()
            }
            onSelectedNumberFormatChanged={this.onSelectedNumberFormatChanged}
            preferAbsoluteDates={
              this.state.preferAbsoluteDates ?? getPreferAbsoluteDates()
            }
            onPreferAbsoluteDatesChanged={this.onPreferAbsoluteDatesChanged}
          />
        )
        break
      case PreferencesTab.Notifications:
        View = (
          <Notifications
            notificationsEnabled={this.state.notificationsEnabled}
            onNotificationsEnabledChanged={this.onNotificationsEnabledChanged}
          />
        )
        break
      case PreferencesTab.Prompts: {
        View = (
          <Prompts
            confirmRepositoryRemoval={this.state.confirmRepositoryRemoval}
            confirmDiscardChanges={this.state.confirmDiscardChanges}
            confirmDiscardChangesPermanently={
              this.state.confirmDiscardChangesPermanently
            }
            confirmDiscardStash={this.state.confirmDiscardStash}
            confirmCheckoutCommit={this.state.confirmCheckoutCommit}
            confirmForcePush={this.state.confirmForcePush}
            confirmUndoCommit={this.state.confirmUndoCommit}
            askForConfirmationOnCommitFilteredChanges={
              this.state.askForConfirmationOnCommitFilteredChanges
            }
            confirmCommitMessageOverride={
              this.state.confirmCommitMessageOverride
            }
            confirmWorktreeRemoval={this.state.confirmWorktreeRemoval}
            onConfirmRepositoryRemovalChanged={
              this.onConfirmRepositoryRemovalChanged
            }
            onConfirmDiscardChangesChanged={this.onConfirmDiscardChangesChanged}
            onConfirmDiscardStashChanged={this.onConfirmDiscardStashChanged}
            onConfirmCheckoutCommitChanged={this.onConfirmCheckoutCommitChanged}
            onConfirmForcePushChanged={this.onConfirmForcePushChanged}
            onConfirmDiscardChangesPermanentlyChanged={
              this.onConfirmDiscardChangesPermanentlyChanged
            }
            onConfirmUndoCommitChanged={this.onConfirmUndoCommitChanged}
            onAskForConfirmationOnCommitFilteredChanges={
              this.onAskForConfirmationOnCommitFilteredChanges
            }
            onConfirmCommitMessageOverrideChanged={
              this.onConfirmCommitMessageOverrideChanged
            }
            onConfirmWorktreeRemovalChanged={
              this.onConfirmWorktreeRemovalChanged
            }
            uncommittedChangesStrategy={this.state.uncommittedChangesStrategy}
            onUncommittedChangesStrategyChanged={
              this.onUncommittedChangesStrategyChanged
            }
            showCommitLengthWarning={this.state.showCommitLengthWarning}
            onShowCommitLengthWarningChanged={
              this.onShowCommitLengthWarningChanged
            }
          />
        )
        break
      }
      case PreferencesTab.Advanced: {
        View = (
          <Advanced
            useWindowsOpenSSH={this.state.useWindowsOpenSSH}
            optOutOfUsageTracking={this.state.optOutOfUsageTracking}
            useExternalCredentialHelper={this.state.useExternalCredentialHelper}
            repositoryIndicatorsEnabled={this.state.repositoryIndicatorsEnabled}
            hideWindowOnQuit={this.state.hideWindowOnQuit}
            autoInstallUpdates={this.state.autoInstallUpdates}
            onUseWindowsOpenSSHChanged={this.onUseWindowsOpenSSHChanged}
            onOptOutofReportingChanged={this.onOptOutofReportingChanged}
            onUseExternalCredentialHelperChanged={
              this.onUseExternalCredentialHelperChanged
            }
            onRepositoryIndicatorsEnabledChanged={
              this.onRepositoryIndicatorsEnabledChanged
            }
            onHideWindowOnQuitChanged={this.onHideWindowOnQuitChanged}
            onAutoInstallUpdatesChanged={this.onAutoInstallUpdatesChanged}
          />
        )
        break
      }
      case PreferencesTab.Accessibility:
        View = (
          <Accessibility
            underlineLinks={this.state.underlineLinks}
            showDiffCheckMarks={this.state.showDiffCheckMarks}
            onShowDiffCheckMarksChanged={this.onShowDiffCheckMarksChanged}
            onUnderlineLinksChanged={this.onUnderlineLinksChanged}
          />
        )
        break
      default:
        return assertNever(index, `Unknown tab index: ${index}`)
    }

    return (
      <div
        className="tab-container"
        role="tabpanel"
        aria-labelledby={this.getTabId(index)}
      >
        {View}
      </div>
    )
  }

  private onRepositoryIndicatorsEnabledChanged = (
    repositoryIndicatorsEnabled: boolean
  ) => {
    this.setState({ repositoryIndicatorsEnabled })
  }

  private onHideWindowOnQuitChanged = (hideWindowOnQuit: boolean) => {
    this.setState({ hideWindowOnQuit })
  }

  private onAutoInstallUpdatesChanged = (autoInstallUpdates: boolean) => {
    this.setState({ autoInstallUpdates })
  }

  private onLockFileDeleted = () => {
    this.setState({ existingLockFilePath: undefined })
  }

  private onLockFileDeleteError = (e: Error) => {
    this.props.dispatcher.postError(e)
  }

  private onUseWindowsOpenSSHChanged = (useWindowsOpenSSH: boolean) => {
    this.setState({ useWindowsOpenSSH })
  }

  private onShowCommitLengthWarningChanged = (
    showCommitLengthWarning: boolean
  ) => {
    this.setState({ showCommitLengthWarning })
  }

  private onShowCommitAuthorInfoChanged = (showCommitAuthorInfo: boolean) => {
    this.setState({ showCommitAuthorInfo })
  }

  private onNotificationsEnabledChanged = (notificationsEnabled: boolean) => {
    this.setState({ notificationsEnabled })
  }

  private onOptOutofReportingChanged = (value: boolean) => {
    this.setState({ optOutOfUsageTracking: value })
  }

  private onUseExternalCredentialHelperChanged = (value: boolean) => {
    this.setState({ useExternalCredentialHelper: value })
  }

  private onConfirmRepositoryRemovalChanged = (value: boolean) => {
    this.setState({ confirmRepositoryRemoval: value })
  }

  private onConfirmDiscardChangesChanged = (value: boolean) => {
    this.setState({ confirmDiscardChanges: value })
  }

  private onConfirmDiscardStashChanged = (value: boolean) => {
    this.setState({ confirmDiscardStash: value })
  }

  private onConfirmCheckoutCommitChanged = (value: boolean) => {
    this.setState({ confirmCheckoutCommit: value })
  }

  private onConfirmDiscardChangesPermanentlyChanged = (value: boolean) => {
    this.setState({ confirmDiscardChangesPermanently: value })
  }

  private onConfirmForcePushChanged = (value: boolean) => {
    this.setState({ confirmForcePush: value })
  }

  private onConfirmUndoCommitChanged = (value: boolean) => {
    this.setState({ confirmUndoCommit: value })
  }

  private onAskForConfirmationOnCommitFilteredChanges = (value: boolean) => {
    this.setState({ askForConfirmationOnCommitFilteredChanges: value })
  }

  private onConfirmCommitMessageOverrideChanged = (value: boolean) => {
    this.setState({ confirmCommitMessageOverride: value })
  }

  private onConfirmWorktreeRemovalChanged = (value: boolean) => {
    this.setState({ confirmWorktreeRemoval: value })
  }

  private onUncommittedChangesStrategyChanged = (
    uncommittedChangesStrategy: UncommittedChangesStrategy
  ) => {
    this.setState({ uncommittedChangesStrategy })
  }

  private onCommitterNameChanged = (committerName: string) => {
    this.setState({
      committerName,
      committerNameEdited: true,
      disallowedCharactersMessage: gitAuthorNameIsValid(committerName)
        ? null
        : InvalidGitAuthorNameMessage,
    })
  }

  private onCommitterEmailChanged = (committerEmail: string) => {
    this.setState({ committerEmail, committerEmailEdited: true })
  }

  private onDefaultBranchChanged = (defaultBranch: string) => {
    this.setState({ defaultBranch })
  }

  private onSelectedEditorChanged = (editor: string) => {
    this.setState({ selectedExternalEditor: editor })
  }

  private onSelectedShellChanged = (shell: Shell) => {
    this.setState({ selectedShell: shell })
  }

  private onSelectedDateFormatChanged = (selectedDateFormat: DateFormat) => {
    this.setState({ selectedDateFormat })
  }

  private onSelectedTimeFormatChanged = (selectedTimeFormat: TimeFormat) => {
    this.setState({ selectedTimeFormat })
  }

  private onSelectedNumberFormatChanged = (
    selectedNumberFormat: INumberFormat
  ) => {
    this.setState({ selectedNumberFormat })
  }

  private onPreferAbsoluteDatesChanged = (preferAbsoluteDates: boolean) => {
    this.setState({ preferAbsoluteDates })
  }

  private onCopyPathNormalizationChanged = (
    copyPathNormalization: CopyPathNormalization
  ) => {
    this.setState({ copyPathNormalization })
  }

  private onUseCustomEditorChanged = (useCustomEditor: boolean) => {
    this.setState({ useCustomEditor })
  }

  private onCustomEditorChanged = (customEditor: ICustomIntegration) => {
    this.setState({ customEditor })
  }

  private onUseSystemDefaultProgramChanged = (
    useSystemDefaultProgram: boolean
  ) => {
    this.setState({ useSystemDefaultProgram })
  }

  private onUseCustomShellChanged = (useCustomShell: boolean) => {
    this.setState({ useCustomShell })
  }

  private onCustomShellChanged = (customShell: ICustomIntegration) => {
    this.setState({ customShell })
  }

  private onCopilotAppPathChanged = (copilotAppPath: string) => {
    this.setState({ copilotAppPath, copilotAppPathError: undefined })
  }

  private onBranchPresetScriptChanged = (
    branchPresetScript: ICustomIntegration
  ) => {
    this.setState({ branchPresetScript })
  }

  private onSelectedThemeChanged = (theme: ApplicationTheme) => {
    this.props.dispatcher.setSelectedTheme(theme)
  }

  private onUnderlineLinksChanged = (underlineLinks: boolean) => {
    this.setState({ underlineLinks })
  }

  private onShowDiffCheckMarksChanged = (showDiffCheckMarks: boolean) => {
    this.setState({ showDiffCheckMarks })
  }

  private onShowBranchNameInRepoListChanged = (
    showBranchNameInRepoList: ShowBranchNameInRepoListSetting
  ) => {
    this.setState({ showBranchNameInRepoList })
  }

  private onBranchSortOrderChanged = (branchSortOrder: BranchSortOrder) => {
    this.setState({ branchSortOrder })
  }

  private onSelectedCopilotModelChanged = (
    account: Account,
    feature: CopilotFeature,
    model: string | null
  ) => {
    this.setState(state => {
      const accountKey = getCopilotAccountCacheKey(account)
      const selections = {
        ...state.selectedCopilotModelsByAccount.get(accountKey),
      }
      if (model === null) {
        delete selections[feature]
      } else {
        selections[feature] = model
      }

      const selectedCopilotModelsByAccount = new Map(
        state.selectedCopilotModelsByAccount
      )
      if (Object.keys(selections).length === 0) {
        selectedCopilotModelsByAccount.delete(accountKey)
      } else {
        selectedCopilotModelsByAccount.set(accountKey, selections)
      }

      return { selectedCopilotModelsByAccount }
    })
  }

  private onAlwaysUseCopilotForConflictResolutionChanged = (
    checked: boolean
  ) => {
    this.setState({ alwaysUseCopilotForConflictResolution: checked })
  }

  private onConfigureCustomProviders = () => {
    this.props.dispatcher.showPopup({
      type: PopupType.CopilotCustomProviders,
    })
  }

  private onConfigureCopilotModels = (account: Account) => {
    this.props.dispatcher.showPopup({
      type: PopupType.CopilotUserSettings,
      account,
    })
  }

  private onSelectedTabSizeChanged = (tabSize: number) => {
    this.props.dispatcher.setSelectedTabSize(tabSize)
  }

  private onAlwaysShowWorktreeListChanged = (
    alwaysShowWorktreeList: boolean
  ) => {
    this.setState({ alwaysShowWorktreeList })
  }

  private onSelectedDiffFontSizeChanged = (diffFontSize: number) => {
    this.props.dispatcher.setSelectedDiffFontSize(diffFontSize)
  }

  private onSelectedDiffFontFamilyChanged = (
    diffFontFamily: DiffFontFamily
  ) => {
    this.props.dispatcher.setSelectedDiffFontFamily(diffFontFamily)
  }

  private onTitleBarStyleChanged = (titleBarStyle: TitleBarStyle) => {
    this.setState({ titleBarStyle })
  }

  private onShowChangedFileCountChange = (showChangedFileCount: boolean) => {
    this.setState({ showChangedFileCount })
  }

  private onRecentRepositoriesCountChanged = (
    recentRepositoriesCount: number
  ) => {
    this.setState({ recentRepositoriesCount })
  }

  private onShowWorktreesChanged = (showWorktrees: boolean) => {
    this.setState({ showWorktrees })
  }

  private onShowWorktreesInRepoListChanged = (
    showWorktreesInRepoList: boolean
  ) => {
    this.setState({ showWorktreesInRepoList })
  }

  private onShowCompareTabChanged = (showCompareTab: boolean) => {
    this.setState({ showCompareTab })
  }

  private onShowConventionalCommitBadgesChanged = (
    showConventionalCommitBadges: boolean
  ) => {
    this.setState({ showConventionalCommitBadges })
  }

  private renderFooter() {
    const hasDisabledError =
      this.state.commitIdentityMode === 'git'
        ? this.state.disallowedCharactersMessage != null
        : this.getManagedIdentities().some(
            identity => !isValidManagedCommitIdentity(identity)
          )

    return (
      <DialogFooter>
        <OkCancelButtonGroup
          okButtonText="Save"
          okButtonDisabled={hasDisabledError}
        />
      </DialogFooter>
    )
  }

  private onCommitIdentityModeChanged = (
    commitIdentityMode: CommitIdentityMode
  ) => {
    this.setState({ commitIdentityMode })
  }

  private onManageExternalApplicationsChanged = (
    manageExternalApplications: boolean
  ) => {
    this.setState({ manageExternalApplications })
  }

  private getManagedIdentities() {
    return this.props.commitIdentitySettings.identities.map(identity => {
      const edit = this.state.commitIdentityEdits.find(e =>
        isSameAccount(e, identity)
      )
      // Mirror how saving turns staged edits into overrides.
      return {
        ...identity,
        ...edit,
        nameOverridden: identity.nameOverridden || edit?.name !== undefined,
        emailOverridden: identity.emailOverridden || edit?.email !== undefined,
      }
    })
  }

  private onManagedIdentityChanged = (edit: ICommitIdentityEdit) => {
    this.setState(state => ({
      commitIdentityEdits: [
        ...state.commitIdentityEdits.filter(i => !isSameAccount(i, edit)),
        {
          ...state.commitIdentityEdits.find(i => isSameAccount(i, edit)),
          ...edit,
        },
      ],
    }))
  }

  private onSave = async () => {
    const { dispatcher } = this.props
    const copilotAppPath = this.state.copilotAppPath.trim()
    const initialCopilotAppPath = this.props.copilotAppPath?.trim() ?? ''
    const copilotAppPathChanged = copilotAppPath !== initialCopilotAppPath

    if (
      copilotAppPathChanged &&
      copilotAppPath.length > 0 &&
      !(await validateCopilotAppPath(copilotAppPath))
    ) {
      this.setState({
        selectedIndex: PreferencesTab.Integrations,
        copilotAppPathError: __DARWIN__
          ? 'Choose the GitHub Copilot application (.app).'
          : 'Choose the GitHub Copilot executable (github.exe).',
      })
      return
    }

    try {
      let shouldRefreshAuthor = false

      if (
        this.state.commitIdentityMode === 'git' &&
        this.state.committerNameEdited &&
        this.state.committerName !== this.state.initialCommitterName
      ) {
        await setGlobalConfigValue('user.name', this.state.committerName)
        shouldRefreshAuthor = true
      }

      if (
        this.state.commitIdentityMode === 'git' &&
        this.state.committerEmailEdited &&
        this.state.committerEmail !== this.state.initialCommitterEmail
      ) {
        await setGlobalConfigValue('user.email', this.state.committerEmail)
        shouldRefreshAuthor = true
      }

      await dispatcher.updateCommitIdentitySettings(
        this.state.commitIdentityMode,
        this.state.commitIdentityMode === 'desktop'
          ? this.state.commitIdentityEdits
          : [],
        this.state.manageExternalApplications
      )

      if (this.props.repository !== null && shouldRefreshAuthor) {
        dispatcher.refreshAuthor(this.props.repository)
      }

      // If the entered default branch is empty, we don't store it and keep
      // the previous value.
      // We do this because the preferences dialog doesn't have error states,
      // and since the preferences dialog have a global "Save" button (that will
      // save all the changes performed in every single tab), we cannot
      // block the user from clicking "Save" because the entered branch is not valid
      // (they will not be able to know the issue if they are in a different tab).
      if (
        this.state.defaultBranch.length > 0 &&
        this.state.defaultBranch !== this.state.initialDefaultBranch
      ) {
        await setDefaultBranch(this.state.defaultBranch)
      }

      if (
        this.props.repositoryIndicatorsEnabled !==
        this.state.repositoryIndicatorsEnabled
      ) {
        dispatcher.setRepositoryIndicatorsEnabled(
          this.state.repositoryIndicatorsEnabled
        )
      }

      if (this.state.showChangedFileCount !== this.props.showChangedFileCount) {
        dispatcher.setShowChangedFileCount(this.state.showChangedFileCount)
      }

      if (
        this.state.recentRepositoriesCount !==
        this.props.recentRepositoriesCount
      ) {
        dispatcher.setRecentRepositoriesCount(
          this.state.recentRepositoriesCount
        )
      }

      if (this.state.showWorktrees !== this.props.showWorktrees) {
        dispatcher.setShowWorktrees(this.state.showWorktrees)
      }

      if (
        this.state.showWorktreesInRepoList !==
        this.props.showWorktreesInRepoList
      ) {
        dispatcher.setShowWorktreesInRepoList(
          this.state.showWorktreesInRepoList
        )
      }

      if (this.state.showCompareTab !== this.props.showCompareTab) {
        dispatcher.setShowCompareTab(this.state.showCompareTab)
      }

      if (
        this.state.showConventionalCommitBadges !==
        this.props.showConventionalCommitBadges
      ) {
        dispatcher.setShowConventionalCommitBadges(
          this.state.showConventionalCommitBadges
        )
      }

      if (this.state.hideWindowOnQuit !== this.props.hideWindowOnQuit) {
        dispatcher.setHideWindowOnQuit(this.state.hideWindowOnQuit)
      }

      if (this.state.autoInstallUpdates !== this.props.autoInstallUpdates) {
        dispatcher.setAutoInstallUpdates(this.state.autoInstallUpdates)
      }

      if (this.state.hooksPreferencesDirty) {
        if (this.state.enableGitHookEnv !== undefined) {
          setHooksEnvEnabled(this.state.enableGitHookEnv)
        }

        if (this.state.cacheGitHookEnv !== undefined) {
          setCacheHooksEnv(this.state.cacheGitHookEnv)
        }

        if (this.state.selectedGitHookEnvShell !== undefined) {
          setGitHookEnvShell(this.state.selectedGitHookEnvShell)
        }
      }
    } catch (e) {
      if (isConfigFileLockError(e)) {
        const lockFilePath = parseConfigLockFilePathFromError(e.result)

        if (lockFilePath !== null) {
          this.setState({
            existingLockFilePath: lockFilePath,
            selectedIndex: PreferencesTab.Git,
          })
          return
        }
      }

      this.props.onDismissed()
      dispatcher.postError(e)
      return
    }

    dispatcher.setUseWindowsOpenSSH(this.state.useWindowsOpenSSH)
    dispatcher.setShowCommitLengthWarning(this.state.showCommitLengthWarning)
    dispatcher.setShowCommitAuthorInfo(this.state.showCommitAuthorInfo)
    dispatcher.setNotificationsEnabled(this.state.notificationsEnabled)

    await dispatcher.setStatsOptOut(this.state.optOutOfUsageTracking, false)

    const {
      useCustomEditor,
      customEditor,
      useCustomShell,
      customShell,
      branchPresetScript,
    } = this.state

    dispatcher.setUseSystemDefaultProgram(this.state.useSystemDefaultProgram)

    const isValidCustomEditor =
      customEditor && (await isValidCustomIntegration(customEditor))
    dispatcher.setUseCustomEditor(useCustomEditor && isValidCustomEditor)
    if (isValidCustomEditor) {
      dispatcher.setCustomEditor(customEditor)
    }

    const isValidCustomShell =
      customShell && (await isValidCustomIntegration(customShell))
    dispatcher.setUseCustomShell(useCustomShell && isValidCustomShell)
    if (isValidCustomShell) {
      dispatcher.setCustomShell(customShell)
    }

    if (copilotAppPathChanged) {
      await dispatcher.setCopilotAppPath(
        copilotAppPath.length === 0 ? null : copilotAppPath
      )
    }

    const isValidBranchPresetScript =
      branchPresetScript && (await isValidCustomIntegration(branchPresetScript))
    if (isValidBranchPresetScript) {
      dispatcher.setBranchPresetScript(branchPresetScript)
    }

    if (
      this.props.useExternalCredentialHelper !==
      this.state.useExternalCredentialHelper
    ) {
      dispatcher.setUseExternalCredentialHelper(
        this.state.useExternalCredentialHelper
      )
    }

    await dispatcher.setConfirmRepoRemovalSetting(
      this.state.confirmRepositoryRemoval
    )

    await dispatcher.setConfirmForcePushSetting(this.state.confirmForcePush)

    await dispatcher.setConfirmDiscardStashSetting(
      this.state.confirmDiscardStash
    )

    await dispatcher.setConfirmCheckoutCommitSetting(
      this.state.confirmCheckoutCommit
    )

    await dispatcher.setConfirmUndoCommitSetting(this.state.confirmUndoCommit)
    await dispatcher.setConfirmCommitFilteredChanges(
      this.state.askForConfirmationOnCommitFilteredChanges
    )
    await dispatcher.setConfirmCommitMessageOverrideSetting(
      this.state.confirmCommitMessageOverride
    )
    await dispatcher.setConfirmWorktreeRemovalSetting(
      this.state.confirmWorktreeRemoval
    )

    if (this.state.selectedExternalEditor) {
      await dispatcher.setExternalEditor(this.state.selectedExternalEditor)
    }

    await dispatcher.setShell(this.state.selectedShell)
    await dispatcher.setTitleBarStyle(this.state.titleBarStyle)
    await dispatcher.setConfirmDiscardChangesSetting(
      this.state.confirmDiscardChanges
    )
    await dispatcher.setConfirmDiscardChangesPermanentlySetting(
      this.state.confirmDiscardChangesPermanently
    )

    await dispatcher.setUncommittedChangesStrategySetting(
      this.state.uncommittedChangesStrategy
    )

    dispatcher.setUnderlineLinksSetting(this.state.underlineLinks)

    dispatcher.setDiffCheckMarksSetting(this.state.showDiffCheckMarks)
    dispatcher.setAlwaysShowWorktreeList(this.state.alwaysShowWorktreeList)

    dispatcher.setShowBranchNameInRepoList(this.state.showBranchNameInRepoList)
    dispatcher.setBranchSortOrder(this.state.branchSortOrder)

    dispatcher.setCopyPathNormalization(this.state.copyPathNormalization)

    dispatcher.setSelectedCopilotModelsByAccount(
      this.state.selectedCopilotModelsByAccount
    )

    dispatcher.setAlwaysUseCopilotForConflictResolution(
      this.state.alwaysUseCopilotForConflictResolution
    )

    if (this.state.selectedDateFormat !== undefined) {
      setDateFormatPreference(this.state.selectedDateFormat)
    }

    if (this.state.selectedTimeFormat !== undefined) {
      setTimeFormatPreference(this.state.selectedTimeFormat)
    }

    if (this.state.selectedNumberFormat !== undefined) {
      setNumberFormatPreference(this.state.selectedNumberFormat)
    }

    if (this.state.preferAbsoluteDates !== undefined) {
      dispatcher.setPreferAbsoluteDates(this.state.preferAbsoluteDates)
    }

    this.props.onDismissed()
  }

  private onTabClicked = (selectedIndex: number) => {
    this.setState({ selectedIndex })
  }
}
