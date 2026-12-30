import React, { useState } from 'react'
import { Monitor, Maximize2, X, AlertCircle, Globe, Loader2 } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'

export default function BrowserPreview({
  url = '',
  frameSrc = null,
  fallbackSrc = null,
  loading = false,
  error = null,
  running = false,
  paused = false,
  frameCount = 0,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const [lightbox, setLightbox] = useState(false)

  const displaySrc = !imgFailed ? frameSrc || fallbackSrc : null

  return (
    <section
      aria-label="Live browser preview"
      className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden flex flex-col"
    >
      {/* Browser chrome header */}
      <div className="h-10 px-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 flex items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>
        <div className="flex-1 min-w-0 h-6 px-2.5 rounded bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300 font-mono">
          <Globe size={11} className="shrink-0 text-neutral-400" aria-hidden="true" />
          <span className="truncate">{url || 'about:blank'}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {paused ? (
            <StatusBadge status="PENDING" label="Paused" size="xs" />
          ) : running ? (
            <StatusBadge status="RUNNING" label={frameCount > 0 ? `Live · ${frameCount}` : 'Live'} size="xs" />
          ) : (
            <StatusBadge status="IDLE" label={displaySrc ? 'Snapshot' : 'Idle'} size="xs" showIcon={false} />
          )}
          {displaySrc && (
            <button
              onClick={() => setLightbox(true)}
              aria-label="Expand browser preview"
              className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-500 transition"
            >
              <Maximize2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Viewport */}
      <div className="relative bg-neutral-100 dark:bg-neutral-950 min-h-[280px] sm:min-h-[340px] flex items-center justify-center overflow-hidden">
        {displaySrc ? (
          <img
            src={displaySrc}
            alt="Live browser frame or screenshot evidence"
            onClick={() => setLightbox(true)}
            onError={() => setImgFailed(true)}
            className="w-full h-full max-h-[420px] object-contain cursor-zoom-in"
          />
        ) : loading ? (
          <div className="w-full h-full p-6 flex flex-col items-center justify-center gap-3">
            <div className="w-full max-w-md space-y-2.5">
              <div className="h-4 w-1/3 rounded skeleton" />
              <div className="h-32 w-full rounded-lg skeleton" />
              <div className="h-3 w-2/3 rounded skeleton" />
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              <span>Waiting for browser frames…</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-6 max-w-sm text-center space-y-2">
            <AlertCircle size={24} className="mx-auto text-amber-500" aria-hidden="true" />
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Frame stream unavailable
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{error}</p>
          </div>
        ) : (
          <div className="p-8 text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
              <Monitor size={22} aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Browser viewport idle
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs mx-auto">
              Start an audit to stream live browser activity or inspect the final screenshot snapshot here.
            </p>
          </div>
        )}
      </div>

      {/* Lightbox modal */}
      {lightbox && displaySrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded browser screenshot"
          onClick={() => setLightbox(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <img
            src={displaySrc}
            alt="Expanded evidence preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-[92vw] max-h-[88vh] rounded-lg shadow-2xl border border-white/10"
          />
          <button
            onClick={() => setLightbox(false)}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-neutral-900 flex items-center justify-center hover:bg-neutral-200 transition"
          >
            <X size={18} />
          </button>
        </div>
      )}
    </section>
  )
}
