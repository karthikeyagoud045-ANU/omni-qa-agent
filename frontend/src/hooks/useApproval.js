import { useEffect, useState, useCallback, useRef } from 'react'
import {
  getApprovals,
  approve as approveApi,
  reject as rejectApi,
  getApprovalStatus,
} from '../services/approvalService.js'

/**
 * Polls pending human-in-the-loop approvals for a mission, tracks countdown
 * timers, and provides approve/reject actions.
 */
export function useApproval({ missionId, active = false, pollIntervalMs = 2500, onResolved }) {
  const [approvals, setApprovals] = useState([])
  const [activeApproval, setActiveApproval] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [error, setError] = useState(null)

  const onResolvedRef = useRef(onResolved)
  onResolvedRef.current = onResolved

  const fetchPending = useCallback(async () => {
    if (!missionId) return
    try {
      const data = await getApprovals(missionId)
      const list = Array.isArray(data?.approvals) ? data.approvals : []
      setApprovals(list)
      setActiveApproval(list[0] || null)
      setError(null)
    } catch {
      // Silently ignore polling hiccups when offline
    }
  }, [missionId])

  useEffect(() => {
    if (!missionId || !active) {
      setApprovals([])
      setActiveApproval(null)
      setSecondsLeft(null)
      return
    }
    fetchPending()
    const id = setInterval(fetchPending, pollIntervalMs)
    return () => clearInterval(id)
  }, [missionId, active, pollIntervalMs, fetchPending])

  // Countdown timer for active approval expiry
  useEffect(() => {
    if (!activeApproval?.expires_at) {
      setSecondsLeft(null)
      return
    }
    const expiresMs =
      typeof activeApproval.expires_at === 'number'
        ? activeApproval.expires_at * 1000 > 1e12
          ? activeApproval.expires_at
          : activeApproval.expires_at * 1000
        : new Date(activeApproval.expires_at).getTime()

    function tick() {
      const diff = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000))
      setSecondsLeft(diff)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [activeApproval])

  const injectApproval = useCallback((approval) => {
    if (!approval?.approval_id) return
    setApprovals((prev) => {
      if (prev.some((a) => a.approval_id === approval.approval_id)) return prev
      return [approval, ...prev]
    })
    setActiveApproval(approval)
  }, [])

  const handleDecision = useCallback(
    async (approvalId, decision) => {
      setSubmitting(true)
      setError(null)
      try {
        const res =
          decision === 'approve'
            ? await approveApi(approvalId)
            : await rejectApi(approvalId)
        setApprovals((prev) => prev.filter((a) => a.approval_id !== approvalId))
        setActiveApproval((prev) => (prev?.approval_id === approvalId ? null : prev))
        onResolvedRef.current?.(approvalId, decision, res)
        return res
      } catch (err) {
        setError(err?.message || 'Failed to submit decision')
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  return {
    approvals,
    activeApproval,
    secondsLeft,
    submitting,
    error,
    approve: (id) => handleDecision(id, 'approve'),
    reject: (id) => handleDecision(id, 'reject'),
    checkStatus: getApprovalStatus,
    injectApproval,
    refresh: fetchPending,
  }
}
