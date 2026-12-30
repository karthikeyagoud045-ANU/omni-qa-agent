import React, { useEffect, useRef, useState, memo } from 'react'
import {
  ShieldAlert,
  ShieldCheck,
  Ban,
  ArrowDown,
  Terminal,
  Eye,
  MousePointerClick,
  Brain,
  Info,
  AlertTriangle,
} from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

function eventMeta(type = '') {
  switch (type) {
    case 'thought':
    case 'think':
      return {
        label: 'Thought',
        Icon: Brain,
        color: 'text-neutral-600 dark:text-neutral-300',
        border: 'border-l-neutral-300 dark:border-l-neutral-600',
      }
    case 'action':
    case 'act_result':
      return {
        label: type === 'action' ? 'Action' : 'Result',
        Icon: MousePointerClick,
        color: 'text-blue-700 dark:text-blue-400',
        border: 'border-l-blue-500',
      }
    case 'observe':
    case 'dom':
      return {
        label: 'Observe',
        Icon: Eye,
        color: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-l-emerald-500',
      }
    case 'approval_pending':
    case 'approval_wait':
      return {
        label: 'Approval',
        Icon: ShieldAlert,
        color: 'text-amber-700 dark:text-amber-400',
        border: 'border-l-amber-500 bg-amber-50/50 dark:bg-amber-500/10',
        badge: 'PENDING',
      }
    case 'approval_granted':
    case 'guardrail_allow':
      return {
        label: 'Guardrail',
        Icon: ShieldCheck,
        color: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-l-emerald-500 bg-emerald-50/40 dark:bg-emerald-500/10',
        badge: 'APPROVED',
      }
    case 'guardrail_blocked':
    case 'guardrail_rejected':
    case 'guardrail_expired':
      return {
        label: type === 'guardrail_expired' ? 'Expired' : 'Blocked',
        Icon: Ban,
        color: 'text-red-700 dark:text-red-400',
        border: 'border-l-red-500 bg-red-50/50 dark:bg-red-500/10',
        badge: type === 'guardrail_expired' ? 'EXPIRED' : 'BLOCKED',
      }
    case 'error':
      return {
        label: 'Error',
        Icon: AlertTriangle,
        color: 'text-red-700 dark:text-red-400',
        border: 'border-l-red-500 bg-red-50/40 dark:bg-red-500/10',
      }
    default:
      return {
        label: type ? type.toUpperCase() : 'Info',
        Icon: Info,
        color: 'text-neutral-600 dark:text-neutral-400',
        border: 'border-l-neutral-300 dark:border-l-neutral-700',
      }
  }
}

function AgentTimelineInner({ events = [], running = false, maxHeightClass = 'max-h-[460px]' }) {
  const scrollRef = useRef(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const [filter, setFilter] = useState('all')

  const filtered = events.filter((e) => {
    const t = e.event_type || e.type || 'info'
    if (filter === 'guardrail') {
      return t.startsWith('guardrail') || t.startsWith('approval')
    }
    if (filter === 'actions') {
      return t === 'action' || t === 'act_result' || t === 'observe'
    }
    return true
  })

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [filtered.length, autoScroll])

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48
    setAutoScroll(isNearBottom)
  }

  function scrollToBottom() {
    setAutoScroll(true)
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }

  return (
    <section
      aria-label="Agent execution timeline"
      className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col overflow-hidden h-full"
    >
      <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-neutral-500" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Agent Timeline
          </h3>
          <span className="text-[11px] text-neutral-400 tabular-nums">({filtered.length})</span>
        </div>
        <div className="inline-flex rounded-md border border-neutral-200 dark:border-neutral-700 overflow-hidden text-[11px]">
          {[
            ['all', 'All'],
            ['actions', 'Actions'],
            ['guardrail', 'Guardrails'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-2 py-0.5 transition ${
                filter === k
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                  : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={`relative flex-1 overflow-y-auto p-3 space-y-2 min-h-[260px] ${maxHeightClass}`}
      >
        {filtered.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-neutral-400 dark:text-neutral-500 gap-1.5">
            <Terminal size={20} aria-hidden="true" />
            <p className="text-xs font-medium">
              {running ? 'Listening for agent events…' : 'No timeline events yet'}
            </p>
            <p className="text-[11px]">
              Step-by-step reasoning and guardrail decisions appear here.
            </p>
          </div>
        ) : (
          filtered.map((item, idx) => {
            const type = item.event_type || item.type || 'info'
            const meta = eventMeta(type)
            const Icon = meta.Icon
            const text = item.msg || item.action_summary || ''
            return (
              <div
                key={item.sequence || `${idx}-${type}`}
                className={`border-l-2 rounded-r-lg px-3 py-2 text-xs transition ${meta.border}`}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <Icon size={12} className={`${meta.color} shrink-0`} aria-hidden="true" />
                  <span className={`font-semibold text-[11px] uppercase tracking-wide ${meta.color}`}>
                    {meta.label}
                  </span>
                  {meta.badge && <StatusBadge status={meta.badge} size="xs" showIcon={false} />}
                  <span className="ml-auto font-mono text-[10px] text-neutral-400 tabular-nums shrink-0">
                    {item.ts || '--:--:--'}
                  </span>
                </div>
                <p className="text-neutral-700 dark:text-neutral-300 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                  {String(text).slice(0, 600)}
                </p>
              </div>
            )
          })
        )}
      </div>

      {!autoScroll && filtered.length > 0 && (
        <div className="px-3 py-1.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 flex justify-center">
          <button
            onClick={scrollToBottom}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:underline"
          >
            <ArrowDown size={12} /> Jump to latest
          </button>
        </div>
      )}
    </section>
  )
}

export default memo(AgentTimelineInner)
