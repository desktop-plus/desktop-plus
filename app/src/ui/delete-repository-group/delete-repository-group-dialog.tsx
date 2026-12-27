import * as React from 'react'
import { Checkbox, CheckboxValue } from '../lib/checkbox'
import { Dialog, DialogContent, DialogFooter } from '../dialog'
import { OkCancelButtonGroup } from '../dialog/ok-cancel-button-group'
import { Dispatcher } from '../dispatcher'
import { Repository } from '../../models/repository'
import { TrashNameLabel } from '../lib/context-menu'

export interface IDeleteRepositoryGroupProps {
  readonly dispatcher: Dispatcher
  readonly groupName: string
  readonly repositories: ReadonlyArray<Repository>
  readonly onDismissed: () => void
}

interface IDeleteRepositoryGroupState {
  readonly removeRepositories: boolean
  readonly moveRepositoriesToTrash: boolean
  readonly isDeletingGroup: boolean
}

export class DeleteRepositoryGroup extends React.Component<
  IDeleteRepositoryGroupProps,
  IDeleteRepositoryGroupState
> {
  public constructor(props: IDeleteRepositoryGroupProps) {
    super(props)

    this.state = {
      removeRepositories: false,
      moveRepositoriesToTrash: false,
      isDeletingGroup: false,
    }
  }

  public render() {
    const { groupName, repositories } = this.props
    const count = repositories.length

    return (
      <Dialog
        id="delete-repository-group"
        key="delete-repository-group-confirmation"
        type="warning"
        title={__DARWIN__ ? 'Delete Group' : 'Delete group'}
        dismissDisabled={this.state.isDeletingGroup}
        loading={this.state.isDeletingGroup}
        disabled={this.state.isDeletingGroup}
        onDismissed={this.props.onDismissed}
        onSubmit={this.onSubmit}
      >
        <DialogContent>
          <p>
            Are you sure you want to delete the group "{groupName}"? This will
            move its {count} {count === 1 ? 'repository' : 'repositories'} to
            their default groups.
          </p>

          <div>
            <Checkbox
              label={'Also remove these repositories from Desktop Plus'}
              value={
                this.state.removeRepositories
                  ? CheckboxValue.On
                  : CheckboxValue.Off
              }
              onChange={this.onRemoveRepositoriesChanged}
            />
            <Checkbox
              label={'Also move these repositories to ' + TrashNameLabel}
              value={
                this.state.moveRepositoriesToTrash
                  ? CheckboxValue.On
                  : CheckboxValue.Off
              }
              onChange={this.onMoveRepositoriesToTrashChanged}
              disabled={!this.state.removeRepositories}
            />
          </div>
        </DialogContent>
        <DialogFooter>
          <OkCancelButtonGroup destructive={true} okButtonText="Delete" />
        </DialogFooter>
      </Dialog>
    )
  }

  private onRemoveRepositoriesChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.setState({
      removeRepositories: event.currentTarget.checked,
      moveRepositoriesToTrash: false,
    })
  }

  private onMoveRepositoriesToTrashChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.setState({ moveRepositoriesToTrash: event.currentTarget.checked })
  }

  private onSubmit = async () => {
    const { isDeletingGroup, removeRepositories, moveRepositoriesToTrash } =
      this.state
    if (isDeletingGroup) {
      return
    }

    this.setState({ isDeletingGroup: true })
    const { dispatcher, repositories } = this.props
    try {
      if (removeRepositories) {
        await dispatcher.removeRepositories(
          repositories.map(repository => ({
            repository,
            moveToTrash: moveRepositoriesToTrash,
          }))
        )
      } else {
        await dispatcher.changeRepositoriesGroupName(repositories, null)
      }
    } catch (error) {
      await dispatcher.postError(
        error instanceof Error ? error : new Error(String(error))
      )
    } finally {
      this.props.onDismissed()
    }
  }
}
