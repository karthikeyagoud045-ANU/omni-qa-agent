import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import App from '../../App.jsx'

vi.mock('../../lib/supabase.js', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({}),
    },
  },
}))

describe('App', () => {
  beforeEach(() => {
    global.fetch = vi.fn((url) => {
      if (url.includes('/api/reports')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
      }
      if (url.includes('/api/ai-status')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ live: false, model: null, provider: 'Auto-pilot' }),
        })
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
    })
  })

  it('renders login screen and allows continuing as guest into dashboard', async () => {
    render(<App />)
    expect(await screen.findByText(/Log into your account/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Continue as guest/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /\+ New Audit/i })).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/Filter by URL/i)).toBeInTheDocument()
    })
  })
})
