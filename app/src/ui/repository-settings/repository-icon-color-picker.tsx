import * as React from 'react'
import classNames from 'classnames'
import { GridRadioGroup } from '../lib/grid-radio-group'
import {
  getRepositoryIconColorCss,
  RepositoryIconColors,
} from '../octicons/repository-icon'
import { DefaultKey, getLabel } from './icon-search'

const ColorKeys = [DefaultKey, ...RepositoryIconColors]
const DefaultCustomColor = '#808080'

interface IRepositoryIconColorPickerProps {
  readonly heading?: string
  /** A palette key or hex color, null for default, undefined for mixed colors. */
  readonly iconColor: string | null | undefined
  readonly onMixedSelected?: () => void
  readonly onIconColorChanged: (iconColor: string | null) => void
}

export class RepositoryIconColorPicker extends React.Component<IRepositoryIconColorPickerProps> {
  public render() {
    const { iconColor } = this.props
    const isValidColor = getRepositoryIconColorCss(iconColor ?? null) !== null
    const customColor =
      isValidColor && iconColor?.startsWith('#') ? iconColor : null

    return (
      <div className="repository-icon-color-picker">
        <h2 id="repository-icon-color-heading">
          {this.props.heading ?? 'Icon color'}
        </h2>
        <div className="color-picker">
          <GridRadioGroup
            ariaLabelledBy="repository-icon-color-heading"
            keys={ColorKeys}
            selectedKey={
              iconColor === undefined
                ? null
                : isValidColor
                ? iconColor
                : DefaultKey
            }
            onSelectionChanged={this.onColorSelected}
            getItemLabel={getLabel}
            renderItem={this.renderColorSwatch}
          />
          <label
            className={classNames('custom-color', {
              selected: customColor !== null,
            })}
          >
            <input
              type="color"
              aria-label={
                customColor !== null
                  ? `Custom color, selected: ${customColor}`
                  : 'Custom color'
              }
              value={customColor ?? DefaultCustomColor}
              onChange={this.onCustomColorChanged}
            />
            Custom
          </label>
          {this.props.onMixedSelected && (
            <button
              type="button"
              className={classNames('mixed-color', {
                selected: iconColor === undefined,
              })}
              aria-pressed={iconColor === undefined}
              onClick={this.props.onMixedSelected}
            >
              Mixed
            </button>
          )}
        </div>
      </div>
    )
  }

  private renderColorSwatch = (key: string) => (
    <span
      className={classNames('swatch-fill', { default: key === DefaultKey })}
      style={{ backgroundColor: getRepositoryIconColorCss(key) ?? undefined }}
    />
  )

  private onColorSelected = (key: string) => {
    this.props.onIconColorChanged(key === DefaultKey ? null : key)
  }

  private onCustomColorChanged = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    this.props.onIconColorChanged(event.currentTarget.value)
  }
}
