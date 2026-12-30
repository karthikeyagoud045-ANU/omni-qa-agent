import React, { useState } from 'react'
import { Download, Columns2, AlertTriangle, Maximize2, X, Image as ImageIcon } from 'lucide-react'

export default function ScreenshotGallery({ report }) {
  const [mode, setMode] = useState('after') // after | before | compare
  const [lightboxSrc, setLightboxSrc] = useState(null)

  const afterSrc = report?.after_screenshot_url || report?.screenshot_b64 || report?.screenshot_url
  const beforeSrc = report?.before_screenshot_url || null
  const consoleLines = (report?.console_errors || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4)

  if (!afterSrc && !beforeSrc) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-6 text-center text-xs text-neutral-500">
        <ImageIcon size={20} className="mx-auto mb-1.5 text-neutral-400" aria-hidden="true" />
        No screenshots captured for this audit.
      </div>
    )
  }

  function handleDownload(src, name = 'omniqa-evidence.png') {
    if (!src) return
    const a = document.createElement('a')
    a.href = src
    a.download = name
    a.target = '_blank'
    a.rel = 'noreferrer'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return (
    <section
      aria-label="Screenshot evidence gallery"
      className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Columns2 size={14} className="text-neutral-500" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-white">
            Screenshot Evidence
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {beforeSrc && afterSrc && (
            <div className="inline-flex rounded-md border border-neutral-200 dark:border-neutral-700 overflow-hidden text-[11px]">
              {[
                ['before', 'Before'],
                ['after', 'After'],
                ['compare', 'Compare'],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => setMode(k)}
                  className={`px-2 py-0.5 transition ${
                    mode === k
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                      : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => handleDownload(afterSrc || beforeSrc, `omniqa-${report?.id || 'evidence'}.png`)}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 transition"
          >
            <Download size={12} /> Download
          </button>
        </div>
      </div>

      <div className="p-3 bg-neutral-100 dark:bg-neutral-950">
        {mode === 'compare' && beforeSrc && afterSrc ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { label: 'Before Action', src: beforeSrc },
              { label: 'After Action', src: afterSrc },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              >
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                  {item.label}
                </div>
                <img
                  src={item.src}
                  alt={item.label}
                  onClick={() => setLightboxSrc(item.src)}
                  className="w-full max-h-[300px] object-contain cursor-zoom-in"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="relative rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <img
              src={mode === 'before' && beforeSrc ? beforeSrc : afterSrc}
              alt="Audit screenshot evidence"
              onClick={() => setLightboxSrc(mode === 'before' && beforeSrc ? beforeSrc : afterSrc)}
              className="w-full max-h-[420px] object-contain cursor-zoom-in"
            />
            <button
              onClick={() => setLightboxSrc(mode === 'before' && beforeSrc ? beforeSrc : afterSrc)}
              aria-label="Zoom screenshot"
              className="absolute top-2 right-2 p-1.5 rounded-md bg-black/60 text-white hover:bg-black/80 transition"
            >
              <Maximize2 size={13} />
            </button>
          </div>
        )}

        {/* Console error annotations */}
        {consoleLines.length > 0 && (
          <div className="mt-3 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-red-800 dark:text-red-300">
              <AlertTriangle size={12} aria-hidden="true" />
              <span>Annotated Console Errors ({consoleLines.length})</span>
            </div>
            {consoleLines.map((line, i) => (
              <div key={i} className="text-[11px] font-mono text-red-700 dark:text-red-300 truncate">
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <img
            src={lightboxSrc}
            alt="Expanded evidence screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-w-[92vw] max-h-[88vh] rounded-lg"
          />
          <button
            onClick={() => setLightboxSrc(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-neutral-900 flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>
      )}
    </section>
  )
}
