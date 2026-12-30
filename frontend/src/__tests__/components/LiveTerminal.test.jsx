import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import LiveTerminal from '../../components/LiveTerminal.jsx'

describe('LiveTerminal', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders awaiting state when logs are empty', () => {
    render(<LiveTerminal logs={[]} />)
    expect(screen.getByText(/Awaiting audit/i)).toBeInTheDocument()
  })

  it('flushes buffered logs on 200ms interval and renders log types', () => {
    const logs = [
      { ts: '10:00:01', type: 'observe', msg: 'Step 1: OBSERVING' },
      { ts: '10:00:02', type: 'error', msg: 'HTTP 500 on /api/checkout' },
    ]
    render(<LiveTerminal logs={logs} />)

    act(() => {
      vi.advanceTimersByTime(250)
    })

    expect(screen.getByText(/Step 1: OBSERVING/)).toBeInTheDocument()
    expect(screen.getByText(/HTTP 500 on \/api\/checkout/)).toBeInTheDocument()
  })

  it('clears rendered logs when logs prop is reset to empty array', () => {
    const { rerender } = render(
      <LiveTerminal logs={[{ ts: '10:00:01', type: 'info', msg: 'Started' }]} />
    )
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(screen.getByText(/Started/)).toBeInTheDocument()

    rerender(<LiveTerminal logs={[]} />)
    expect(screen.getByText(/Awaiting audit/i)).toBeInTheDocument()
  })
})
