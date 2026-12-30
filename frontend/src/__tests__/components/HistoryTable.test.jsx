import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import HistoryTable, { RecentMissions } from '../../components/HistoryTable.jsx'

const sampleReports = [
  {
    id: 'r1',
    url: 'https://shop.example.com',
    verdict: 'BUG_FOUND',
    mode: 'bug_hunter',
    summary: '500 on checkout',
    created_at: '2026-12-30T10:00:00Z',
    steps: [{ step: 1, thought: 'Click pay', action: 'click' }],
  },
  {
    id: 'r2',
    url: 'https://docs.example.com',
    verdict: 'CLEAN',
    mode: 'preflight',
    summary: 'No bugs found',
    created_at: '2026-12-30T09:00:00Z',
    steps: [],
  },
]

describe('HistoryTable', () => {
  it('renders empty state when reports list is empty', () => {
    render(<HistoryTable reports={[]} onRerun={vi.fn()} filter="All" search="" />)
    expect(screen.getByText(/No audits yet/i)).toBeInTheDocument()
  })

  it('filters reports by verdict and search query', () => {
    render(<HistoryTable reports={sampleReports} onRerun={vi.fn()} filter="BUG_FOUND" search="shop" />)
    expect(screen.getByText('https://shop.example.com')).toBeInTheDocument()
    expect(screen.queryByText('https://docs.example.com')).not.toBeInTheDocument()
  })

  it('expands row details on click and triggers onRerun', () => {
    const onRerun = vi.fn()
    render(<HistoryTable reports={sampleReports} onRerun={onRerun} filter="All" search="" />)

    fireEvent.click(screen.getByText('https://shop.example.com'))
    expect(screen.getByText(/Click pay/)).toBeInTheDocument()

    const rerunBtns = screen.getAllByTitle('Re-run')
    fireEvent.click(rerunBtns[0])
    expect(onRerun).toHaveBeenCalledWith(sampleReports[0])
  })
})

describe('RecentMissions', () => {
  it('renders recent missions and invokes onRerun when clicked', () => {
    const onRerun = vi.fn()
    render(<RecentMissions reports={sampleReports} onRerun={onRerun} />)
    fireEvent.click(screen.getByText('https://shop.example.com'))
    expect(onRerun).toHaveBeenCalledWith(sampleReports[0])
  })
})
