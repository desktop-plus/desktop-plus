import * as React from 'react'
import classNames from 'classnames'
import { DialogContent } from '../dialog'
import { Row } from '../lib/row'
import { TextBox } from '../lib/text-box'
import { GridRadioGroup } from '../lib/grid-radio-group'
import { Octicon, OcticonSymbol, iconForRepository } from '../octicons'
import * as octicons from '../octicons/octicons.generated'
import {
  getRepositoryIconColorCss,
  getRepositoryIconColorStyle,
  getRepositoryIconSymbol,
  RepositoryIconColors,
  RepositoryIcons,
} from '../octicons/repository-icon'
import { Repository } from '../../models/repository'

const DefaultKey = 'default'
const ColorKeys = [DefaultKey, ...RepositoryIconColors]
const IconKeys = [DefaultKey, ...RepositoryIcons]

const DefaultCustomColor = '#808080'

/** Turns a color or icon key into a label, e.g. 'repoForked' into 'Repo forked'. */
function getLabel(key: string) {
  const words = key
    .replace(/_+$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

interface IAppearanceProps {
  readonly repository: Repository

  /** The alias being edited ('' to use the repository name) */
  readonly alias: string

  /** The icon color (palette id or `#rrggbb`), or null for the default */
  readonly iconColor: string | null

  /** The octicon name, or null for the default icon */
  readonly icon: string | null

  readonly onAliasChanged: (alias: string) => void
  readonly onIconColorChanged: (iconColor: string | null) => void
  readonly onIconChanged: (icon: string | null) => void
}

interface IAppearanceState {
  search: string
}

/** The repository settings tab for the repository alias, icon and color. */
export class Appearance extends React.Component<
  IAppearanceProps,
  IAppearanceState
> {
  constructor(props: IAppearanceProps) {
    super(props)
    this.state = { search: '' }
  }
  public render() {
    const { repository, icon } = this.props
    const alias = this.props.alias.trim()
    const shownIcons = IconKeys.filter(icon =>
      getLabel(icon).toLowerCase().includes(this.state.search.toLowerCase())
    )

    return (
      <DialogContent className="appearance-tab">
        <div className="appearance-preview" aria-hidden="true">
          {this.renderIcon(getRepositoryIconSymbol(icon))}
          <span className={classNames('name', { alias: alias !== '' })}>
            {alias !== '' ? alias : repository.name}
          </span>
        </div>
        <Row>
          <TextBox
            label="Alias"
            placeholder={repository.name}
            value={this.props.alias}
            onValueChanged={this.props.onAliasChanged}
            ariaDescribedBy="repository-alias-description"
          />
        </Row>
        <p id="repository-alias-description" className="appearance-description">
          Leave empty to use the repository name.
        </p>
        {this.renderColorPicker()}
        <div className="appearance-section">
          <h2 id="repository-icon-heading">Icon</h2>
          <div className="repository-icon-search">
            <TextBox
              prefixedIcon={octicons.search}
              displayClearButton={true}
              placeholder="Filter Icons"
              className="filter-list-filter-field"
              value={this.state.search}
              onValueChanged={search => this.setState({ search })}
            />
          </div>
          {shownIcons.length ? (
            <GridRadioGroup
              ariaLabelledBy="repository-icon-heading"
              keys={shownIcons}
              selectedKey={
                getRepositoryIconSymbol(icon) === null ? DefaultKey : icon
              }
              onSelectionChanged={this.onIconSelected}
              getItemLabel={getLabel}
              renderItem={this.renderIconOption}
            />
          ) : (
            <span className="repository-icons-empty">No results found</span>
          )}
        </div>
      </DialogContent>
    )
  }

  private renderColorPicker() {
    const { iconColor } = this.props
    const isValidColor = getRepositoryIconColorCss(iconColor) !== null
    const customColor =
      isValidColor && iconColor?.startsWith('#') ? iconColor : null

    return (
      <div className="appearance-section">
        <h2 id="repository-icon-color-heading">Icon color</h2>
        <div className="color-picker">
          <GridRadioGroup
            ariaLabelledBy="repository-icon-color-heading"
            keys={ColorKeys}
            selectedKey={isValidColor ? iconColor : DefaultKey}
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
        </div>
      </div>
    )
  }

  private renderIcon(symbol: OcticonSymbol | null) {
    return (
      <Octicon
        className="repository-icon"
        symbol={symbol ?? iconForRepository(this.props.repository)}
        style={getRepositoryIconColorStyle(this.props.iconColor)}
      />
    )
  }

  private renderIconOption = (key: string) =>
    this.renderIcon(getRepositoryIconSymbol(key))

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

  private onIconSelected = (key: string) => {
    this.props.onIconChanged(key === DefaultKey ? null : key)
  }
}
