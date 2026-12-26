import * as React from 'react'
import { clamp } from '../../lib/clamp'
import { getNumber, setNumber } from '../../lib/local-storage'
import { AriaLiveContainer } from '../accessibility/aria-live-container'
import { IResizableState } from './resizable'

interface IVerticalPanelProps {
  readonly edge?: 'top' | 'bottom'
  /** Let content shrink below the chosen height. */
  readonly maxHeightOnly?: boolean
  readonly minimumHeight?: number
  readonly maximumHeight?: number
  readonly id?: string
  readonly description: string
}

export interface IVerticalResizableProps extends IVerticalPanelProps {
  /** Leave undefined to use the natural height of the content. */
  readonly height?: number
  readonly onResize: (newHeight: number) => void
  readonly onReset: () => void
}

/** A controlled panel resized by dragging its top or bottom edge. */
export class VerticalResizable extends React.Component<
  IVerticalResizableProps,
  IResizableState
> {
  private readonly resizeContainer = React.createRef<HTMLDivElement>()
  private startHeight: number | null = null
  private startY: number | null = null

  public constructor(props: IVerticalResizableProps) {
    super(props)
    this.state = { resizeMessage: '' }
  }

  private clampHeight(height: number) {
    const { minimumHeight = 0, maximumHeight = Infinity } = this.props
    return clamp(height, minimumHeight, maximumHeight)
  }

  private handleDragStart = (e: React.MouseEvent<HTMLButtonElement>) => {
    const panel = this.resizeContainer.current
    if (e.button !== 0 || panel === null) {
      return
    }

    this.startY = e.clientY
    this.startHeight = panel.offsetHeight

    document.addEventListener('mousemove', this.handleDragMove)
    document.addEventListener('mouseup', this.handleDragStop)
    e.preventDefault()
  }

  private resizeFrom(startHeight: number, deltaY: number) {
    const delta = this.props.edge === 'bottom' ? deltaY : -deltaY
    this.props.onResize(this.clampHeight(startHeight + delta))
  }

  private handleDragMove = (e: MouseEvent) => {
    if (this.startHeight === null || this.startY === null) {
      return
    }

    this.resizeFrom(this.startHeight, e.clientY - this.startY)
    e.preventDefault()
  }

  public componentWillUnmount() {
    this.unsubscribeFromGlobalEvents()
  }

  private unsubscribeFromGlobalEvents() {
    document.removeEventListener('mousemove', this.handleDragMove)
    document.removeEventListener('mouseup', this.handleDragStop)
  }

  private handleDragStop = (e: MouseEvent) => {
    this.unsubscribeFromGlobalEvents()
    e.preventDefault()
  }

  private onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const panel = this.resizeContainer.current
    if (panel === null || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) {
      return
    }

    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowDown': {
        const { maxHeightOnly, height } = this.props
        const startHeight =
          maxHeightOnly && height !== undefined
            ? this.clampHeight(height)
            : panel.offsetHeight
        this.resizeFrom(startHeight, e.key === 'ArrowUp' ? -5 : 5)
        break
      }
      case 'Enter':
      case ' ':
        this.props.onReset()
        break
      default:
        return
    }

    e.preventDefault()
    e.stopPropagation()
  }

  public componentDidUpdate(prevProps: IVerticalResizableProps) {
    const panel = this.resizeContainer.current
    if (prevProps.height !== this.props.height && panel !== null) {
      const { maxHeightOnly, height, description } = this.props
      this.setState({
        resizeMessage:
          maxHeightOnly && height !== undefined
            ? `${description} maximum height set to ${this.clampHeight(
                height
              )} pixels`
            : `${description} height set to ${panel.offsetHeight} pixels`,
      })
    }
  }

  public render() {
    const { height, minimumHeight, maximumHeight, description, maxHeightOnly } =
      this.props
    const size = height === undefined ? undefined : this.clampHeight(height)
    const style: React.CSSProperties = {
      height: maxHeightOnly ? undefined : size,
      maxHeight: maxHeightOnly ? size ?? maximumHeight : maximumHeight,
      minHeight: maxHeightOnly ? undefined : minimumHeight,
    }

    return (
      <div
        id={this.props.id}
        className="vertical-resizable-component"
        data-resized={height === undefined ? undefined : true}
        style={style}
        ref={this.resizeContainer}
      >
        <button
          type="button"
          onMouseDown={this.handleDragStart}
          onDoubleClick={this.props.onReset}
          onKeyDown={this.onKeyDown}
          className="vertical-resize-handle"
          data-edge={this.props.edge}
          aria-label={`Resize ${description}. Use Up or Down to resize and Enter to reset.`}
        />
        {this.props.children}
        <AriaLiveContainer
          message={this.state.resizeMessage}
          trackedUserInput={this.state.resizeMessage}
        />
      </div>
    )
  }
}

interface IPersistedVerticalResizableProps extends IVerticalPanelProps {
  readonly storageKey: string
  readonly children: React.ReactNode
}

/** Remember this panel's height across sessions. */
export function PersistedVerticalResizable({
  storageKey,
  ...props
}: IPersistedVerticalResizableProps) {
  const [height, setHeight] = React.useState(() => getNumber(storageKey))

  const resize = React.useCallback(
    (value: number) => {
      setNumber(storageKey, value)
      setHeight(value)
    },
    [storageKey]
  )

  const reset = React.useCallback(() => {
    localStorage.removeItem(storageKey)
    setHeight(undefined)
  }, [storageKey])

  return (
    <VerticalResizable
      {...props}
      height={height}
      onResize={resize}
      onReset={reset}
    />
  )
}
