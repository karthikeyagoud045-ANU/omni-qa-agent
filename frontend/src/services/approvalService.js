import { apiRequest } from './api.js'

export async function getApprovals(missionId) {
  if (!missionId) return { approvals: [], count: 0 }
  return apiRequest(`/api/approvals/${missionId}`)
}

export async function approve(approvalId) {
  return apiRequest('/api/approval', {
    method: 'POST',
    body: JSON.stringify({ approval_id: approvalId, decision: 'approve' }),
  })
}

export async function reject(approvalId) {
  return apiRequest('/api/approval', {
    method: 'POST',
    body: JSON.stringify({ approval_id: approvalId, decision: 'reject' }),
  })
}

export async function getApprovalStatus(approvalId) {
  return apiRequest(`/api/approval/${approvalId}/status`)
}
