import * as React from 'react'
import { clamp } from '../../lib/clamp'
import { AriaLiveContainer } from '../accessibility/aria-live-container'
import { IResizableState } from './resizable'

export interface IVerticalResizableProps {
  /** Leave undefined to use the natural height of the content. */
  readonly height?: number
  readonly minimumHeight?: number
  readonly maximumHeight?: number
  readonly id?: string
  readonly description: string
  readonly onResize: (newHeight: number) => void
  readonly onReset: () => void
}

/** A controlled panel resized by dragging its top edge. */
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

  private handleDragMove = (e: MouseEvent) => {
    if (this.startHeight === null || this.startY === null) {
      return
    }

    const deltaY = this.startY - e.clientY
    this.props.onResize(this.clampHeight(this.startHeight + deltaY))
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
        const delta = e.key === 'ArrowUp' ? 5 : -5
        this.props.onResize(this.clampHeight(panel.offsetHeight + delta))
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
      this.setState({
        resizeMessage: `${this.props.description} height set to ${panel.offsetHeight} pixels`,
      })
    }
  }

  public render() {
    const { height, minimumHeight, maximumHeight, description } = this.props
    const style: React.CSSProperties = {
      height: height === undefined ? undefined : this.clampHeight(height),
      maxHeight: maximumHeight,
      minHeight: minimumHeight,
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
