import React from 'react'
import { ShieldAlert, Check, X, Clock } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

export default function ApprovalCard({
  approval,
  secondsLeft = null,
  submitting = false,
  error = null,
  onApprove,
  onReject,
}) {
  if (!approval) return null

  const proposal = approval.proposal || approval.proposal_summary || {}
  const expired = secondsLeft === 0 || approval.status === 'EXPIRED'

  function fmtCountdown(sec) {
    if (sec == null) return null
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="approval-card-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden animate-fade">
        <div className="px-5 py-4 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/20 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="approval-card-title"
                className="text-sm font-semibold text-neutral-900 dark:text-white"
              >
                Human Approval Required
              </h2>
              <StatusBadge status={expired ? 'EXPIRED' : 'PENDING'} size="xs" />
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
              {approval.reason || 'A potentially destructive or sensitive action paused for review.'}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-3 space-y-2 text-xs font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Approval ID</span>
              <span className="text-neutral-900 dark:text-neutral-200 truncate">
                {approval.approval_id}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Action</span>
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {proposal.action || 'action'}
              </span>
            </div>
            {proposal.target_id != null && (
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500">Target ID</span>
                <span className="text-neutral-800 dark:text-neutral-200">{proposal.target_id}</span>
              </div>
            )}
            {(proposal.value_preview || proposal.value) && (
              <div className="pt-1 border-t border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-500 block mb-0.5">Payload Preview</span>
                <span className="text-neutral-800 dark:text-neutral-200 break-all">
                  {String(proposal.value_preview || proposal.value).slice(0, 140)}
                </span>
              </div>
            )}
          </div>

          {secondsLeft != null && (
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Clock size={13} aria-hidden="true" />
              <span>
                {expired
                  ? 'Approval request expired — action will be auto-rejected.'
                  : `Expires in ${fmtCountdown(secondsLeft)}`}
              </span>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              onClick={() => onReject?.(approval.approval_id)}
              disabled={submitting}
              className="flex-1 h-10 rounded-lg border border-red-200 dark:border-red-500/40 bg-white dark:bg-neutral-800 hover:bg-red-50 dark:hover:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <X size={14} /> Reject
            </button>
            <button
              onClick={() => onApprove?.(approval.approval_id)}
              disabled={submitting || expired}
              className="flex-1 h-10 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <Check size={14} /> Approve & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
