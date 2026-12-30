import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import IssueCards from '../../components/IssueCards.jsx'

const sampleBugReport = {
  session_id: 'sess-1',
  url: 'https://example.com/checkout',
  verdict: 'BUG_FOUND',
  summary: 'Checkout returns HTTP 500 on coupon submit',
  steps: [
    { step: 1, thought: 'Click checkout button', action: 'click', target_id: 2, value: '' },
  ],
  console_errors: 'HTTP 500 https://example.com/api/coupon',
  screenshot_url: '/api/screenshot/abc.png',
}

describe('IssueCards', () => {
  it('renders empty state when no report is provided', () => {
    render(<IssueCards reports={[]} />)
    expect(screen.getByText(/No issues yet/i)).toBeInTheDocument()
  })

  it('renders bug card with severity badge, summary, and toggles steps', () => {
    render(<IssueCards report={sampleBugReport} />)
    expect(screen.getByText('BUG_FOUND')).toBeInTheDocument()
    expect(screen.getByText('HIGH severity')).toBeInTheDocument()
    expect(screen.getByText(/Checkout returns HTTP 500/)).toBeInTheDocument()

    const stepsBtn = screen.getByRole('button', { name: /Steps \(1\)/i })
    fireEvent.click(stepsBtn)
    expect(screen.getByText(/Click checkout button/)).toBeInTheDocument()
  })

  it('copies markdown report to clipboard on Export click', async () => {
    render(<IssueCards report={sampleBugReport} />)
    const exportBtn = screen.getByRole('button', { name: /Export/i })
    fireEvent.click(exportBtn)
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('# Bug Report — Omni-QA Agent')
    )
  })
})
