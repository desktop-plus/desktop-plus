import * as React from 'react'
import { Account, isDotComAccount } from '../../models/account'
import { IAvatarUser } from '../../models/avatar'
import { lookupPreferredEmail } from '../../lib/email'
import { getHTMLURL } from '../../lib/api'
import { Button } from '../lib/button'
import { DialogContent, DialogPreferredFocusClassName } from '../dialog'
import { Avatar } from '../lib/avatar'
import { IMenuItem, showContextualMenu } from '../../lib/menu-item'
import { Octicon } from '../octicons'
import * as octicons from '../octicons/octicons.generated'
import {
  isCodebergCloud,
  isGitLabCloud,
  isGiteaCloud,
} from '../../lib/endpoint-capabilities'
import { SelfHostedApiType } from '../../lib/stores/sign-in-store'

interface IAccountsProps {
  readonly accounts: ReadonlyArray<Account>

  readonly onDotComSignIn: () => void
  readonly onEnterpriseSignIn: () => void
  readonly onBitbucketSignIn: () => void
  readonly onGitLabSignIn: () => void
  readonly onCodebergSignIn: () => void
  readonly onGiteaSignIn: () => void
  readonly onSelfHostedSignIn: (apiType: SelfHostedApiType) => void
  readonly onLogout: (account: Account) => void
  readonly onManageRepositories: (account: Account) => void
}

const selfHostedProviderNames: Partial<Record<Account['apiType'], string>> = {
  gitlab: 'GitLab',
  forgejo: 'Forgejo',
  gitea: 'Gitea',
}

const isSelfHostedAccount = (account: Account) =>
  (account.apiType === 'gitlab' && !isGitLabCloud(account.endpoint)) ||
  (account.apiType === 'forgejo' && !isCodebergCloud(account.endpoint)) ||
  (account.apiType === 'gitea' && !isGiteaCloud(account.endpoint))

/** Providers in the order their accounts are listed, by popularity. */
const providerOrder: ReadonlyArray<Account['apiType']> = [
  'dotcom',
  'enterprise',
  'bitbucket',
  'gitlab',
  'forgejo',
  'gitea',
]

const compareProviders = (x: Account, y: Account) =>
  providerOrder.indexOf(x.apiType) - providerOrder.indexOf(y.apiType) ||
  Number(isSelfHostedAccount(x)) - Number(isSelfHostedAccount(y))

/**
 * Get the host to show for an account: GitHub.com, or the Enterprise host
 * including any non-default port.
 */
function getAccountHost(account: Account): string {
  return isDotComAccount(account)
    ? 'GitHub.com'
    : new URL(getHTMLURL(account.endpoint)).host
}

/**
 * Sort accounts with GitHub.com first, then by host alphabetically.
 *
 * Accounts on the same host keep their relative order.
 */
export function sortAccountsForDisplay(
  accounts: ReadonlyArray<Account>
): ReadonlyArray<Account> {
  return [...accounts].sort((x, y) => {
    const xDotCom = isDotComAccount(x)
    if (xDotCom !== isDotComAccount(y)) {
      return xDotCom ? -1 : 1
    }
    const byProvider = compareProviders(x, y)
    if (byProvider !== 0) {
      return byProvider
    }
    return getAccountHost(x).localeCompare(getAccountHost(y))
  })
}

export class Accounts extends React.Component<IAccountsProps, {}> {
  public render() {
    const accounts = sortAccountsForDisplay(this.props.accounts)

    return (
      <DialogContent className="accounts-tab">
        <div className="accounts-header">
          <div className="accounts-header-text">
            <h2 id="accounts-heading">Accounts</h2>
            <p className="accounts-description">
              Sign in to access your repositories.
            </p>
          </div>
          <Button
            className={`add-account-button ${DialogPreferredFocusClassName}`}
            onClick={this.showAddAccountMenu}
            ariaHaspopup="menu"
          >
            <Octicon symbol={octicons.plus} className="mr" />
            {__DARWIN__ ? 'Add Account' : 'Add account'}
            <Octicon symbol={octicons.triangleDown} />
          </Button>
        </div>
        {accounts.length === 0 ? (
          <div className="accounts-list accounts-empty">
            You are not signed in to any accounts.
          </div>
        ) : (
          <ul className="accounts-list" aria-labelledby="accounts-heading">
            {accounts.map(this.renderAccount)}
          </ul>
        )}
      </DialogContent>
    )
  }

  private renderAccount = (account: Account) => {
    const avatarUser: IAvatarUser = {
      name: account.name,
      email: lookupPreferredEmail(account),
      avatarURL: account.avatarURL,
      endpoint: account.endpoint,
    }

    return (
      <li
        key={JSON.stringify([
          account.endpoint.toLowerCase(),
          account.login.toLowerCase(),
        ])}
        className="account-info"
      >
        <Avatar accounts={this.props.accounts} user={avatarUser} />
        <div className="user-info">
          <div className="name">{account.name}</div>
          <div className="login">
            @{account.login}
            <span className="host"> · {getAccountHost(account)}</span>
            {this.renderSelfHostedProvider(account)}
          </div>
        </div>
        <Button
          className="account-actions-button"
          onClick={this.showAccountMenu(account)}
          ariaLabel={`Actions for @${account.login}`}
          ariaHaspopup="menu"
          tooltip={`Actions for @${account.login}`}
          applyTooltipAriaDescribedBy={false}
        >
          <Octicon symbol={octicons.kebabHorizontal} />
        </Button>
      </li>
    )
  }

  private showAddAccountMenu = () => {
    const items: ReadonlyArray<IMenuItem> = [
      {
        label: 'GitHub.com',
        action: () => this.props.onDotComSignIn(),
      },
      {
        label: 'GitHub Enterprise',
        action: () => this.props.onEnterpriseSignIn(),
      },
      ...this.getOtherProviderMenuItems(),
    ]
    showContextualMenu(items)
  }

  private showAccountMenu = (account: Account) => {
    return () => {
      const items: ReadonlyArray<IMenuItem> = [
        {
          label: __DARWIN__ ? 'Manage Repositories…' : 'Manage repositories…',
          action: () => this.props.onManageRepositories(account),
        },
        { type: 'separator' },
        {
          label: __DARWIN__ ? 'Sign Out' : 'Sign out',
          action: () => this.props.onLogout(account),
        },
      ]
      showContextualMenu(items)
    }
  }

  private renderSelfHostedProvider(account: Account) {
    if (!isSelfHostedAccount(account)) {
      return null
    }
    return (
      <span className="host">
        {' '}
        ({selfHostedProviderNames[account.apiType]})
      </span>
    )
  }

  private getOtherProviderMenuItems(): ReadonlyArray<IMenuItem> {
    return [
      { label: 'Bitbucket', action: () => this.props.onBitbucketSignIn() },
      { label: 'GitLab', action: () => this.props.onGitLabSignIn() },
      { label: 'Codeberg', action: () => this.props.onCodebergSignIn() },
      { label: 'Gitea', action: () => this.props.onGiteaSignIn() },
      { type: 'separator' },
      {
        label: __DARWIN__ ? 'Self-Hosted GitLab' : 'Self-hosted GitLab',
        action: () => this.props.onSelfHostedSignIn('gitlab'),
      },
      {
        label: __DARWIN__ ? 'Self-Hosted Forgejo' : 'Self-hosted Forgejo',
        action: () => this.props.onSelfHostedSignIn('forgejo'),
      },
      {
        label: __DARWIN__ ? 'Self-Hosted Gitea' : 'Self-hosted Gitea',
        action: () => this.props.onSelfHostedSignIn('gitea'),
      },
    ]
  }
}
