import React from 'react'
import {
  PanelLeft,
  Square,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Loader2,
  Globe,
} from 'lucide-react'

function Logo({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-neutral-900 dark:fill-white" />
      <circle
        cx="16"
        cy="16"
        r="9"
        fill="none"
        className="stroke-white dark:stroke-neutral-900"
        strokeWidth="1.5"
      />
      <path
        d="M16 16 L16 7 A9 9 0 0 1 22 11"
        fill="none"
        className="stroke-white dark:stroke-neutral-900"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="1.5" className="fill-white dark:fill-neutral-900" />
    </svg>
  )
}

export default function Topbar({
  onToggleSidebar,
  aiStatus = { live: false, provider: 'Auto-pilot' },
  currentUrl = '',
  running = false,
  elapsed = 0,
  onStop,
  streamStatus = 'disconnected',
  theme = 'light',
  onToggleTheme,
}) {
  const connectionConfig =
    streamStatus === 'connected'
      ? { Icon: Wifi, text: 'Live', cls: 'text-emerald-600 dark:text-emerald-400' }
      : streamStatus === 'connecting'
        ? { Icon: Loader2, text: 'Connecting', cls: 'text-blue-600 dark:text-blue-400', spin: true }
        : streamStatus === 'error'
          ? { Icon: WifiOff, text: 'Offline', cls: 'text-red-600 dark:text-red-400' }
          : { Icon: WifiOff, text: 'Ready', cls: 'text-neutral-500 dark:text-neutral-400' }

  const ConnIcon = connectionConfig.Icon

  return (
    <header className="h-14 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur sticky top-0 z-20 px-4 lg:px-6 flex items-center gap-3 shrink-0">
      <button
        onClick={onToggleSidebar}
        aria-label="Toggle navigation sidebar"
        className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
      >
        <PanelLeft size={18} />
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <Logo size={24} />
        <span className="font-semibold tracking-tight text-sm text-neutral-900 dark:text-white">
          OmniQA
        </span>
      </div>

      {/* Current URL pill */}
      <div className="hidden md:flex items-center gap-1.5 min-w-0 max-w-md flex-1 ml-2 px-3 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-700/80 text-xs text-neutral-600 dark:text-neutral-300">
        <Globe size={13} className="shrink-0 text-neutral-400" aria-hidden="true" />
        <span className="truncate font-mono" title={currentUrl}>
          {currentUrl || 'No active target URL'}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2.5 shrink-0">
        {/* Connection status */}
        <span
          className={`hidden sm:inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 ${connectionConfig.cls}`}
          title={`Stream status: ${streamStatus}`}
        >
          <ConnIcon size={12} className={connectionConfig.spin ? 'animate-spin' : ''} aria-hidden="true" />
          <span>{connectionConfig.text}</span>
        </span>

        {/* Provider/Model status */}
        <span
          className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
          title={aiStatus.model ? `Model: ${aiStatus.model}` : 'Deterministic auto-pilot'}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              aiStatus.live ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'
            }`}
            aria-hidden="true"
          />
          <span className="max-w-[120px] truncate">
            {aiStatus.live ? aiStatus.provider || 'AI Live' : 'Auto-pilot'}
          </span>
        </span>

        {/* Stop mission button */}
        {running && (
          <button
            onClick={onStop}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <Square size={11} fill="currentColor" aria-hidden="true" />
            <span>Stop</span>
            <span className="tabular-nums opacity-85">{elapsed}s</span>
          </button>
        )}

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 flex items-center justify-center text-neutral-600 dark:text-neutral-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  )
}
