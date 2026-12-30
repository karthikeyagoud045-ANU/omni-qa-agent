import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// Mock clipboard API for export button tests
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
})
