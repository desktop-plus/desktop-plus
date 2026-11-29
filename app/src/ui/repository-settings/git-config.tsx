import * as React from 'react'
import { DialogContent } from '../dialog'
import { Account } from '../../models/account'
import { GitConfigUserForm } from '../lib/git-config-user-form'
import { Row } from '../lib/row'
import { RadioGroup } from '../lib/radio-group'
import { LinkButton } from '../lib/link-button'
import { assertNever } from '../../lib/fatal-error'
import {
  IConfigValueOrigin,
  getOriginFilePath,
  formatConfigScope,
  formatConfigPath,
} from '../../lib/git/config'
import { showItemInFolder } from '../main-process-proxy'
import memoizeOne from 'memoize-one'
import { UpdateBranchStrategy } from '../../lib/update-branch-strategy'
import { IManagedCommitIdentity } from '../../lib/managed-commit-identity'

interface IGitConfigProps {
  readonly managedCommitIdentityEnabled?: boolean
  readonly managedCommitIdentity?: IManagedCommitIdentity
  readonly account: Account | null

  readonly gitConfigLocation: GitConfigLocation
  readonly updateBranchStrategy: UpdateBranchStrategy
  readonly name: string
  readonly email: string
  readonly globalName: string
  readonly globalEmail: string
  readonly isLoadingGitConfig: boolean

  readonly nameOrigin?: IConfigValueOrigin | null
  readonly emailOrigin?: IConfigValueOrigin | null
  readonly repositoryPath: string

  readonly onGitConfigLocationChanged: (value: GitConfigLocation) => void
  readonly onUpdateBranchStrategyChanged: (value: UpdateBranchStrategy) => void
  readonly onNameChanged: (name: string) => void
  readonly onEmailChanged: (email: string) => void
}

export enum GitConfigLocation {
  Global = 'Global',
  Local = 'Local',
}

/** A view for creating or modifying the repository's gitignore file */
export class GitConfig extends React.Component<IGitConfigProps> {
  // To avoid recreating the accounts array on every render
  private getAccounts = memoizeOne((account: Account | null) =>
    account ? [account] : []
  )

  private onGitConfigLocationChanged = (value: GitConfigLocation) => {
    this.props.onGitConfigLocationChanged(value)
  }

  private onUpdateBranchStrategyChanged = (value: UpdateBranchStrategy) => {
    this.props.onUpdateBranchStrategyChanged(value)
  }

  private renderUpdateBranchStrategyLabel = (key: UpdateBranchStrategy) => {
    switch (key) {
      case UpdateBranchStrategy.Merge:
        return 'Merge the default branch into my current branch'
      case UpdateBranchStrategy.Rebase:
        return 'Rebase my current branch onto the default branch'
      default:
        return assertNever(key, `Unknown update branch strategy: ${key}`)
    }
  }

  private renderConfigOptionLabel = (key: GitConfigLocation) => {
    switch (key) {
      case GitConfigLocation.Global:
        return 'Use my global Git config'
      case GitConfigLocation.Local:
        return 'Use a local Git config'
      default:
        return assertNever(key, `Unknown git config location: ${key}`)
    }
  }

  private renderUpdateBranchStrategy() {
    return (
      <div className="advanced-section update-branch-strategy">
        <h2 id="update-branch-strategy-heading">
          When updating from the default branch, I wish to
        </h2>
        <Row>
          <RadioGroup<UpdateBranchStrategy>
            ariaLabelledBy="update-branch-strategy-heading"
            selectedKey={this.props.updateBranchStrategy}
            radioButtonKeys={[
              UpdateBranchStrategy.Merge,
              UpdateBranchStrategy.Rebase,
            ]}
            onSelectionChanged={this.onUpdateBranchStrategyChanged}
            renderRadioButtonLabelContents={
              this.renderUpdateBranchStrategyLabel
            }
          />
        </Row>
      </div>
    )
  }

  public render() {
    const identity = this.props.managedCommitIdentity
    if (this.props.managedCommitIdentityEnabled) {
      return (
        <DialogContent>
          {this.renderUpdateBranchStrategy()}
          <h2>GitHub Desktop manages this repository's commit identity</h2>
          {identity === undefined ? (
            <p role="alert">
              Sign in to this repository's account once to initialize its commit
              identity.
            </p>
          ) : (
            <p>
              {identity.name} &lt;{identity.email}&gt;
            </p>
          )}
          <p className="settings-description">
            Edit this account's identity in{' '}
            {__DARWIN__ ? 'Preferences' : 'Options'} &gt; Git. External
            applications continue using the repository's existing Git
            configuration.
          </p>
        </DialogContent>
      )
    }
    const configOptions = [GitConfigLocation.Global, GitConfigLocation.Local]
    const selectionOption =
      configOptions.find(o => o === this.props.gitConfigLocation) ??
      GitConfigLocation.Global

    return (
      <DialogContent className="git-config-tab">
        {this.renderUpdateBranchStrategy()}
        <div className="advanced-section">
          <h2 id="git-config-heading">For this repository I wish to</h2>
          <Row>
            <RadioGroup<GitConfigLocation>
              ariaLabelledBy="git-config-heading"
              selectedKey={selectionOption}
              radioButtonKeys={configOptions}
              onSelectionChanged={this.onGitConfigLocationChanged}
              renderRadioButtonLabelContents={this.renderConfigOptionLabel}
            />
          </Row>
          <GitConfigUserForm
            email={
              this.props.gitConfigLocation === GitConfigLocation.Global
                ? this.props.globalEmail
                : this.props.email
            }
            name={
              this.props.gitConfigLocation === GitConfigLocation.Global
                ? this.props.globalName
                : this.props.name
            }
            accounts={this.getAccounts(this.props.account)}
            disabled={this.props.gitConfigLocation === GitConfigLocation.Global}
            onEmailChanged={this.props.onEmailChanged}
            onNameChanged={this.props.onNameChanged}
            isLoadingGitConfig={this.props.isLoadingGitConfig}
          />
        </div>
        {this.renderConfigOrigin()}
      </DialogContent>
    )
  }

  private onRevealNameConfigFile = () => {
    if (this.props.nameOrigin) {
      showItemInFolder(
        getOriginFilePath(this.props.nameOrigin, this.props.repositoryPath)
      )
    }
  }

  private onRevealEmailConfigFile = () => {
    if (this.props.emailOrigin) {
      showItemInFolder(
        getOriginFilePath(this.props.emailOrigin, this.props.repositoryPath)
      )
    }
  }

  private renderOriginEntry(
    key: string,
    origin: IConfigValueOrigin,
    onReveal: () => void
  ) {
    const repoPath = this.props.repositoryPath
    return (
      <div className="config-origin-card">
        <div className="config-origin-key">
          {key} = {origin.value}
        </div>
        <div className="config-origin-detail">
          Scope: {formatConfigScope(origin)}
        </div>
        <div className="config-origin-detail">
          File:{' '}
          <LinkButton onClick={onReveal}>
            {formatConfigPath(origin, repoPath)}
          </LinkButton>
        </div>
      </div>
    )
  }

  private renderConfigOrigin() {
    const { nameOrigin, emailOrigin } = this.props
    if (!nameOrigin && !emailOrigin) {
      return null
    }

    return (
      <div className="config-origin-hint">
        <h2>Resolved effective identity</h2>
        {nameOrigin &&
          this.renderOriginEntry(
            'user.name',
            nameOrigin,
            this.onRevealNameConfigFile
          )}
        {emailOrigin &&
          this.renderOriginEntry(
            'user.email',
            emailOrigin,
            this.onRevealEmailConfigFile
          )}
      </div>
    )
  }
}
