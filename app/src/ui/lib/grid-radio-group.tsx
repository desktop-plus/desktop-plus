import * as React from 'react'
import classNames from 'classnames'
import { createObservableRef } from './observable-ref'
import { Tooltip, TooltipDirection } from './tooltip'

interface IGridRadioItemProps {
  readonly itemKey: string
  readonly label: string
  readonly checked: boolean
  readonly focusable: boolean
  readonly onSelected: (key: string) => void
  readonly onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void
}

class GridRadioItem extends React.Component<IGridRadioItemProps> {
  private readonly buttonRef = createObservableRef<HTMLButtonElement>()

  public render() {
    return (
      <button
        type="button"
        role="radio"
        aria-checked={this.props.checked}
        aria-label={this.props.label}
        tabIndex={this.props.focusable ? 0 : -1}
        className={classNames('grid-radio-item', {
          selected: this.props.checked,
        })}
        ref={this.buttonRef}
        onClick={this.onClick}
        onKeyDown={this.props.onKeyDown}
      >
        <Tooltip
          target={this.buttonRef}
          direction={TooltipDirection.NORTH}
          applyAriaDescribedBy={false}
        >
          {this.props.label}
        </Tooltip>
        {this.props.children}
      </button>
    )
  }

  private onClick = () => {
    this.props.onSelected(this.props.itemKey)
  }
}

interface IGridRadioGroupProps {
  /** The id of the element labelling the group */
  readonly ariaLabelledBy: string
  readonly keys: ReadonlyArray<string>
  readonly selectedKey: string | null
  readonly onSelectionChanged: (key: string) => void
  /** The accessible label and tooltip of an item */
  readonly getItemLabel: (key: string) => string
  readonly renderItem: (key: string) => JSX.Element
}

/**
 * A radio group laid out as a wrapping grid of buttons, with a roving tab
 * index. Arrow keys move the selection, vertically by the visual column count.
 */
export class GridRadioGroup extends React.Component<IGridRadioGroupProps> {
  public render() {
    const { keys, selectedKey } = this.props
    const focusableKey =
      selectedKey !== null && keys.includes(selectedKey) ? selectedKey : keys[0]

    return (
      <div
        role="radiogroup"
        aria-labelledby={this.props.ariaLabelledBy}
        className="grid-radio-group"
      >
        {keys.map(key => (
          <GridRadioItem
            key={key}
            itemKey={key}
            label={this.props.getItemLabel(key)}
            checked={key === selectedKey}
            focusable={key === focusableKey}
            onSelected={this.props.onSelectionChanged}
            onKeyDown={this.onItemKeyDown}
          >
            {this.props.renderItem(key)}
          </GridRadioItem>
        ))}
      </div>
    )
  }

  private onItemKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const buttons = Array.from(
      event.currentTarget.parentElement?.children ?? []
    ) as HTMLElement[]
    const current = buttons.indexOf(event.currentTarget)
    const firstRowLength = buttons.findIndex(
      b => b.offsetTop !== buttons[0].offsetTop
    )
    const columns = firstRowLength > 0 ? firstRowLength : buttons.length

    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        next = current - 1
        break
      case 'ArrowRight':
        next = current + 1
        break
      case 'ArrowUp':
        next = current - columns
        break
      case 'ArrowDown':
        next = current + columns
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = buttons.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    event.stopPropagation()

    const nextKey = this.props.keys.at(next)
    if (next < 0 || nextKey === undefined) {
      return
    }

    buttons[next].focus()
    this.props.onSelectionChanged(nextKey)
  }
}
