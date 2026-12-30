import React from 'react'
import { CheckCircle2, XCircle, Clock, ShieldCheck } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

export default function DrillResults({ results = {} }) {
  const entries = Object.values(results)
  const passed = entries.filter((r) => r.passed).length
  const total = entries.length

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-6 text-center">
        <ShieldCheck size={24} className="mx-auto text-neutral-400 mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
          No drill results recorded yet
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Run individual drills or click "Run All Drills" to populate the evidence trail.
        </p>
      </div>
    )
  }

  return (
    <section
      aria-label="Guardrail drill results"
      className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Drill Evidence Trail
          </h3>
          <StatusBadge
            status={passed === total ? 'PASS' : 'FAIL'}
            label={`${passed}/${total} Passed`}
            size="xs"
          />
        </div>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          Score: <strong className="text-neutral-900 dark:text-white tabular-nums">{Math.round((passed / total) * 100)}%</strong>
        </span>
      </div>

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {entries.map((res) => (
          <div key={res.drill_key} className="p-4 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                {res.passed ? (
                  <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <XCircle size={15} className="text-red-600 dark:text-red-400 shrink-0" />
                )}
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {res.title || res.drill_key}
                </span>
                <StatusBadge status={res.actual_decision} size="xs" />
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-neutral-400">
                <Clock size={11} />
                {new Date(res.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <p className="text-neutral-600 dark:text-neutral-400">{res.reason}</p>
            {res.evidence && (
              <pre className="rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-2.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-300 overflow-x-auto whitespace-pre-wrap break-words">
                {JSON.stringify(res.evidence, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
