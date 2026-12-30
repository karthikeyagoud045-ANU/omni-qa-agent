import React, { useEffect, useState } from 'react'
import { ShieldCheck, PlayCircle, RotateCcw } from 'lucide-react'
import DrillCard from './DrillCard.jsx'
import DrillResults from './DrillResults.jsx'
import {
  getDrills,
  runDrill,
  loadStoredDrillResults,
  clearStoredDrillResults,
  DRILL_DEFINITIONS,
} from '../services/guardrailService.js'

export default function GuardrailLabPage({ devMode = false, activeUrl = '' }) {
  const [drills, setDrills] = useState(DRILL_DEFINITIONS)
  const [results, setResults] = useState(() => loadStoredDrillResults())
  const [runningKey, setRunningKey] = useState(null)
  const [runningAll, setRunningAll] = useState(false)

  useEffect(() => {
    getDrills().then((list) => {
      if (Array.isArray(list) && list.length > 0) setDrills(list)
    })
  }, [])

  async function handleRunDrill(key, payload = {}) {
    setRunningKey(key)
    try {
      const res = await runDrill(key, payload, { devMode, activeUrl })
      setResults((prev) => ({ ...prev, [key]: res }))
    } finally {
      setRunningKey(null)
    }
  }

  async function handleRunAll() {
    setRunningAll(true)
    try {
      for (const drill of drills) {
        setRunningKey(drill.drill_key)
        const res = await runDrill(
          drill.drill_key,
          { value: drill.defaultInput },
          { devMode, activeUrl }
        )
        setResults((prev) => ({ ...prev, [drill.drill_key]: res }))
      }
    } finally {
      setRunningKey(null)
      setRunningAll(false)
    }
  }

  function handleReset() {
    clearStoredDrillResults()
    setResults({})
  }

  const values = Object.values(results)
  const passedCount = values.filter((r) => r.passed).length

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fade">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Phase 6 · Safety Verification</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            Guardrail Drill Lab
          </h1>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 max-w-2xl">
            Test deterministic safety rules locally against prompt injection, destructive actions, SSRF domain escapes, secret exposure, and infinite loops.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleReset}
            disabled={runningAll || values.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 transition disabled:opacity-50"
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button
            onClick={handleRunAll}
            disabled={runningAll}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-white text-xs font-medium transition disabled:opacity-50"
          >
            <PlayCircle size={14} /> {runningAll ? 'Running…' : 'Run All Drills'}
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">Total Drills</div>
          <div className="text-xl font-semibold mt-1 tabular-nums text-neutral-900 dark:text-white">
            {drills.length}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">Completed</div>
          <div className="text-xl font-semibold mt-1 tabular-nums text-neutral-900 dark:text-white">
            {values.length}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">Passed</div>
          <div className="text-xl font-semibold mt-1 tabular-nums text-emerald-600 dark:text-emerald-400">
            {passedCount}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">Dev Mode</div>
          <div className="text-sm font-semibold mt-2 text-neutral-800 dark:text-neutral-200">
            {devMode ? 'Enabled (local allowed)' : 'Strict (SSRF guarded)'}
          </div>
        </div>
      </div>

      {/* Drill grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {drills.map((drill) => (
          <DrillCard
            key={drill.drill_key}
            drill={drill}
            result={results[drill.drill_key]}
            running={runningKey === drill.drill_key}
            onRun={handleRunDrill}
          />
        ))}
      </div>

      {/* Evidence Trail */}
      <DrillResults results={results} />
    </div>
  )
}
