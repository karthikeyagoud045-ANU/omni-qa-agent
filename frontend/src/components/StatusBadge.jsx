import React from 'react'
import {
  Clock,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Ban,
  AlertTriangle,
  Square,
  Sparkles,
} from 'lucide-react'

const STATUS_STYLES = {
  PENDING: {
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    Icon: Clock,
    label: 'Pending',
  },
  REQUIRE_APPROVAL: {
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    Icon: ShieldAlert,
    label: 'Approval Needed',
  },
  RUNNING: {
    classes:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    dot: 'bg-blue-500',
    Icon: Loader2,
    spin: true,
    label: 'Running',
  },
  APPROVED: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
    label: 'Approved',
  },
  ALLOW: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
    label: 'Allow',
  },
  COMPLETE: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
    label: 'Complete',
  },
  CLEAN: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
    label: 'Clean',
  },
  PASS: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
    label: 'Pass',
  },
  BLOCKED: {
    classes:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500',
    Icon: Ban,
    label: 'Blocked',
  },
  BLOCK: {
    classes:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500',
    Icon: Ban,
    label: 'Block',
  },
  REJECTED: {
    classes:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500',
    Icon: Ban,
    label: 'Rejected',
  },
  BUG_FOUND: {
    classes:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500',
    Icon: AlertTriangle,
    label: 'Bug Found',
  },
  FAILED: {
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    Icon: AlertTriangle,
    label: 'Failed',
  },
  FAIL: {
    classes:
      'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500',
    Icon: AlertTriangle,
    label: 'Fail',
  },
  EXPIRED: {
    classes:
      'bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
    dot: 'bg-neutral-400',
    Icon: Clock,
    label: 'Expired',
  },
  STOPPED: {
    classes:
      'bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
    dot: 'bg-neutral-400',
    Icon: Square,
    label: 'Stopped',
  },
  IDLE: {
    classes:
      'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800/80 dark:text-neutral-400 dark:border-neutral-700',
    dot: 'bg-neutral-400',
    Icon: Sparkles,
    label: 'Idle',
  },
}

export default function StatusBadge({
  status = 'IDLE',
  label,
  showIcon = true,
  size = 'sm',
  className = '',
}) {
  const key = String(status || 'IDLE').toUpperCase()
  const config = STATUS_STYLES[key] || STATUS_STYLES.IDLE
  const Icon = config.Icon
  const sizeClasses =
    size === 'xs'
      ? 'text-[10px] px-1.5 py-0.5 gap-1'
      : size === 'md'
        ? 'text-xs px-3 py-1 gap-1.5'
        : 'text-[11px] px-2 py-0.5 gap-1.5'

  return (
    <span
      role="status"
      aria-label={`Status: ${label || config.label}`}
      className={`inline-flex items-center font-medium rounded-full border whitespace-nowrap ${sizeClasses} ${config.classes} ${className}`}
    >
      {showIcon ? (
        <Icon
          size={size === 'xs' ? 10 : 12}
          className={config.spin ? 'animate-spin shrink-0' : 'shrink-0'}
          aria-hidden="true"
        />
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} aria-hidden="true" />
      )}
      <span>{label || config.label}</span>
    </span>
  )
}
