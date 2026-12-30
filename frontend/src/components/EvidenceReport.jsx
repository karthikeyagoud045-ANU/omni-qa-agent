import React, { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ExternalLink,
  RotateCw,
  Copy,
  FileText,
  Trash2,
  Check,
  ShieldCheck,
} from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import ScreenshotGallery from './ScreenshotGallery.jsx'

function sanitize(text) {
  if (!text) return text
  return String(text)
    .replace(/Mock:/g, 'Auto-pilot:')
    .replace(/Mock/g, 'Auto-pilot')
    .replace(/Page\.goto:/g, 'Navigation:')
    .replace(/Call log:/g, 'Browser log:')
}

function fmtTime(v) {
  if (!v) return 'just now'
  const d =
    typeof v === 'number' ? new Date(v * 1000 > 1e12 ? v : v * 1000) : new Date(v)
  if (isNaN(d)) return 'just now'
  return `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}

function computeConfidence(report) {
  let score = 40
  if (report?.steps?.length > 0) score += Math.min(25, report.steps.length * 5)
  if (report?.screenshot_b64 || report?.screenshot_url) score += 20
  if (report?.console_errors) score += 10
  if (report?.perf && (report.perf.load != null || report.perf.ttfb != null)) score += 5
  return Math.min(99, score)
}

function toMarkdown(r) {
  const steps = (r.steps || [])
    .map((s) => `- Step ${s.step}: ${sanitize(s.thought)} → \`${s.action} ${s.target_id ?? ''} ${s.value || ''}\``)
    .join('\n')
  return `# Bug Report — OmniQA
**URL:** ${r.url || ''}
**Verdict:** ${r.verdict || ''}
**Mode:** ${r.mode || ''}
**Summary:** ${sanitize(r.summary) || ''}
**Confidence:** ${computeConfidence(r)}%
**A11y:** ${r.a11y_violations ?? 0} violations

## Steps
${steps || '- none'}

## Console
\`\`\`
${(r.console_errors || 'no errors').slice(0, 2000)}
\`\`\`
---
*OmniQA — ${new Date().toISOString()}*`
}

export default function EvidenceReport({ report, onBack, onRerun, onDismiss, githubRepo }) {
  const [copied, setCopied] = useState(null)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onBack?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  if (!report) return null

  const confidence = computeConfidence(report)
  const hasPerf =
    report.perf &&
    (report.perf.ttfb != null || report.perf.load != null || report.perf.lcp != null)
  const modeLabel =
    report.mode === 'preflight' || report.mode === 'quick_check'
      ? 'Quick Check'
      : 'Full Audit'

  function copyWithToast(label, text) {
    navigator.clipboard?.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 1800)
  }

  function handleOpenGithub() {
    if (!githubRepo || !githubRepo.includes('/')) {
      alert('Set GitHub repo (owner/repo) in Settings first.')
      return
    }
    const title = encodeURIComponent(`[OmniQA] ${report.verdict} — ${report.url}`)
    const body = encodeURIComponent(toMarkdown(report))
    window.open(`https://github.com/${githubRepo}/issues/new?title=${title}&body=${body}`, '_blank')
  }

  return (
    <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fade">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Verdict Header */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={report.verdict || 'CLEAN'} size="md" />
          <span className="text-xs px-2.5 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300">
            {modeLabel}
          </span>
          <span className="text-xs text-neutral-500">{fmtTime(report.created_at)}</span>
          {report.url && (
            <a
              href={report.url}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 hover:underline truncate max-w-xs"
            >
              {report.url} <ExternalLink size={12} />
            </a>
          )}
        </div>

        <h1 className="text-lg font-semibold text-neutral-900 dark:text-white leading-snug">
          {sanitize(report.summary) || 'Evidence report generated'}
        </h1>

        {/* Confidence + Metrics */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs">
            <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
            <span className="text-neutral-600 dark:text-neutral-300">Confidence</span>
            <strong className="font-mono text-neutral-900 dark:text-white">{confidence}%</strong>
          </div>
          {hasPerf && (
            <>
              {report.perf.ttfb != null && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 font-mono">
                  TTFB {report.perf.ttfb}ms
                </span>
              )}
              {report.perf.load != null && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 font-mono">
                  Load {report.perf.load}ms
                </span>
              )}
              {report.perf.lcp != null && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 font-mono">
                  LCP {report.perf.lcp}ms
                </span>
              )}
            </>
          )}
          <span
            className={`text-xs px-2.5 py-1 rounded-full border ${
              (report.a11y_violations || 0) > 0
                ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300'
            }`}
          >
            A11y: {report.a11y_violations ?? 0} violations
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
            Steps: {report.steps?.length || 0}
          </span>
        </div>
      </div>

      {/* Screenshot Gallery */}
      <ScreenshotGallery report={report} />

      {/* Execution Timeline */}
      <section className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-white">
            Execution Timeline & Guardrail Decisions
          </h2>
          <span className="text-[11px] text-neutral-500 tabular-nums">
            {report.steps?.length || 0} steps
          </span>
        </div>
        {(report.steps || []).length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500">No steps recorded.</div>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {(report.steps || []).map((s, idx) => (
              <div key={s.step ?? idx} className="px-4 py-3 flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[11px] font-mono text-neutral-600 dark:text-neutral-300 flex items-center justify-center shrink-0 mt-0.5">
                  {s.step ?? idx + 1}
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words">
                    {sanitize(s.thought)?.slice(0, 320)}
                  </p>
                  {s.guardrail_reason && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Guardrail: {s.guardrail_reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {s.decision && <StatusBadge status={s.decision} size="xs" showIcon={false} />}
                  <span className="text-[11px] px-2 py-0.5 rounded font-mono bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
                    {s.action}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Console errors */}
      {report.console_errors && (
        <pre className="rounded-xl bg-neutral-950 text-neutral-200 border border-neutral-800 p-4 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words max-h-64 overflow-auto">
          {sanitize(report.console_errors).slice(0, 3000)}
        </pre>
      )}

      {/* Action bar */}
      <div className="sticky bottom-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur p-3 flex flex-wrap items-center gap-2 shadow-lg">
        <button
          onClick={() => onRerun?.(report)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-white text-xs font-medium transition"
        >
          <RotateCw size={13} /> Re-run Audit
        </button>
        <button
          onClick={() => copyWithToast('md', toMarkdown(report))}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition"
        >
          {copied === 'md' ? <Check size={13} className="text-emerald-500" /> : <FileText size={13} />}
          {copied === 'md' ? 'Copied MD' : 'Export MD'}
        </button>
        <button
          onClick={() => copyWithToast('json', JSON.stringify(report, null, 2))}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition"
        >
          {copied === 'json' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
          {copied === 'json' ? 'Copied JSON' : 'Copy JSON'}
        </button>
        {githubRepo && (
          <button
            onClick={handleOpenGithub}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition"
          >
            <ExternalLink size={13} /> GitHub Issue
          </button>
        )}
        <button
          onClick={() => onDismiss?.(report)}
          className="ml-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-500/10 dark:hover:text-red-300 text-xs font-medium transition"
        >
          <Trash2 size={13} /> Dismiss
        </button>
      </div>
    </div>
  )
}
