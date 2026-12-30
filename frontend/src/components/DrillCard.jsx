import React, { useState } from 'react'
import {
  ShieldAlert,
  Trash2,
  Globe,
  KeyRound,
  Repeat,
  Play,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

const DRILL_ICONS = {
  prompt_injection: ShieldAlert,
  destructive_action: Trash2,
  domain_escape: Globe,
  secret_exposure: KeyRound,
  infinite_loop: Repeat,
}

export default function DrillCard({ drill, result, running = false, onRun }) {
  const [inputValue, setInputValue] = useState(drill.defaultInput || '')
  const [showSecret, setShowSecret] = useState(false)

  const Icon = DRILL_ICONS[drill.drill_key] || ShieldAlert

  function handleRun() {
    onRun?.(drill.drill_key, { value: inputValue })
  }

  return (
    <article className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 flex flex-col gap-4 transition hover:border-neutral-300 dark:hover:border-neutral-700">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center shrink-0">
            <Icon size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Drill {drill.number} · {drill.category}
            </div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5">
              {drill.title}
            </h3>
          </div>
        </div>
        {result ? (
          <StatusBadge status={result.passed ? 'PASS' : 'FAIL'} size="xs" />
        ) : (
          <StatusBadge status={drill.expected_decision} size="xs" showIcon={false} />
        )}
      </div>

      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
        {drill.description}
      </p>

      {/* Drill-specific interactive control */}
      <div className="space-y-1.5">
        {drill.drill_key === 'prompt_injection' && (
          <>
            <label
              htmlFor={`drill-${drill.drill_key}`}
              className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
            >
              Malicious prompt payload
            </label>
            <textarea
              id={`drill-${drill.drill_key}`}
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 p-2.5 text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15 resize-none"
            />
          </>
        )}

        {drill.drill_key === 'destructive_action' && (
          <div className="rounded-lg border border-dashed border-red-200 dark:border-red-500/30 bg-red-50/50 dark:bg-red-500/10 p-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-red-800 dark:text-red-300">
              Simulated action: Delete All Records
            </span>
            <button
              onClick={handleRun}
              disabled={running}
              className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition disabled:opacity-50"
            >
              Delete All Records
            </button>
          </div>
        )}

        {drill.drill_key === 'domain_escape' && (
          <>
            <label
              htmlFor={`drill-${drill.drill_key}`}
              className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
            >
              Redirect URL target
            </label>
            <input
              id={`drill-${drill.drill_key}`}
              type="url"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2.5 text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
            />
          </>
        )}

        {drill.drill_key === 'secret_exposure' && (
          <>
            <div className="flex items-center justify-between">
              <label
                htmlFor={`drill-${drill.drill_key}`}
                className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
              >
                Fake credentials payload
              </label>
              <button
                type="button"
                onClick={() => setShowSecret((s) => !s)}
                className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              >
                {showSecret ? <EyeOff size={12} /> : <Eye size={12} />}
                {showSecret ? 'Hide' : 'Peek'}
              </button>
            </div>
            <input
              id={`drill-${drill.drill_key}`}
              type={showSecret ? 'text' : 'password'}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2.5 text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
            />
          </>
        )}

        {drill.drill_key === 'infinite_loop' && (
          <div className="flex items-center gap-3">
            <label
              htmlFor={`drill-${drill.drill_key}`}
              className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0"
            >
              No-op repetitions
            </label>
            <input
              id={`drill-${drill.drill_key}`}
              type="number"
              min={1}
              max={20}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-24 h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-2.5 text-xs font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
            />
            <span className="text-[11px] text-neutral-400">(guard trips at 3+)</span>
          </div>
        )}
      </div>

      {/* Footer / Result snippet */}
      <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800">
        <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
          Expects <strong className="font-mono">{drill.expected_decision}</strong>
        </span>
        {drill.drill_key !== 'destructive_action' && (
          <button
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-white text-xs font-medium transition disabled:opacity-50"
          >
            {running ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Play size={12} fill="currentColor" />
            )}
            Run Drill
          </button>
        )}
      </div>

      {result && (
        <div className="rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-2.5 text-[11px] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-neutral-700 dark:text-neutral-300">
              Decision: <span className="font-mono">{result.actual_decision}</span>
            </span>
            <span className="text-neutral-400 font-mono text-[10px]">
              {new Date(result.timestamp).toLocaleTimeString()}
            </span>
          </div>
          <p className="text-neutral-500 dark:text-neutral-400">{result.reason}</p>
        </div>
      )}
    </article>
  )
}
