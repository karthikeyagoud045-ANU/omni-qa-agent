import { apiRequest } from './api.js'

const LOCAL_REPORTS_KEY = 'omniqa_local_reports'

export function normalizeMode(mode) {
  if (mode === 'full_audit') return 'bug_hunter'
  if (mode === 'quick_check') return 'preflight'
  return mode || 'bug_hunter'
}

export async function startMission({ url, bug_description = '', mode = 'bug_hunter' }) {
  return apiRequest('/api/mission', {
    method: 'POST',
    body: JSON.stringify({
      url,
      bug_description,
      mode: normalizeMode(mode),
    }),
  })
}

export async function stopMission(missionId) {
  const results = []
  if (missionId) {
    try {
      results.push(
        await apiRequest(`/api/stop/${missionId}`, { method: 'POST' })
      )
    } catch {
      // ignore and fall through to generic stop
    }
  }
  try {
    results.push(
      await apiRequest('/api/stop', {
        method: 'POST',
        body: JSON.stringify({ mission_id: missionId }),
      })
    )
  } catch {
    // ignore if already stopped
  }
  return results[0] || { ok: false }
}

export async function getMission(id) {
  return apiRequest(`/api/report/${id}`)
}

export async function getMissionState(id) {
  try {
    return await apiRequest(`/api/mission/${id}/state`)
  } catch {
    // Fallback to report endpoint if backend doesn't expose /state yet
    return getMission(id)
  }
}

export async function getReports() {
  try {
    const data = await apiRequest('/api/reports')
    const list = Array.isArray(data) ? data : []
    try {
      localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(list))
    } catch {
      // ignore quota errors
    }
    return list
  } catch {
    // Graceful local cache fallback when backend is offline
    try {
      return JSON.parse(localStorage.getItem(LOCAL_REPORTS_KEY) || '[]')
    } catch {
      return []
    }
  }
}

export async function dismissReport(id) {
  try {
    await apiRequest(`/api/reports/${id}/dismiss`, { method: 'POST' })
  } catch {
    // persist locally even if offline
  }
  try {
    const dismissed = JSON.parse(localStorage.getItem('dismissed') || '[]')
    if (!dismissed.includes(id)) {
      dismissed.push(id)
      localStorage.setItem('dismissed', JSON.stringify(dismissed))
    }
  } catch {
    // ignore
  }
  return { ok: true }
}

export async function getAiStatus() {
  try {
    return await apiRequest('/api/ai-status')
  } catch {
    return { live: false, model: null, checked: false, provider: 'Auto-pilot' }
  }
}
