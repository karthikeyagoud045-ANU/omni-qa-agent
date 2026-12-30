// Base API client — configured for local-only mode (no external auth required).

export const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000'

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export async function apiRequest(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  let response
  try {
    response = await fetch(url, { ...options, headers })
  } catch (err) {
    throw new ApiError(
      err?.message || 'Network error — is the backend running on :8000?',
      0,
      null
    )
  }

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const data = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '')

  if (!response.ok) {
    const message =
      (data && (data.detail || data.error || data.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed (${response.status})`
    throw new ApiError(message, response.status, data)
  }

  return data
}

export function getStreamUrl(missionId) {
  return `${API_BASE_URL}/api/stream/${missionId}`
}

export function getFrameStreamUrl(missionId) {
  return `${API_BASE_URL}/api/frames/${missionId}`
}
