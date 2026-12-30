import React from 'react'
import {
  LayoutDashboard,
  PlayCircle,
  ShieldCheck,
  FileBarChart2,
  Settings,
  Plus,
  Download,
  HardDrive,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'missions', label: 'Missions', Icon: PlayCircle },
  { id: 'drills', label: 'Guardrail Drills', Icon: ShieldCheck },
  { id: 'reports', label: 'Reports', Icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', Icon: Settings },
]

function verdictDot(verdict) {
  if (verdict === 'BUG_FOUND' || verdict === 'BLOCKED') return 'bg-red-500'
  if (verdict === 'FAILED') return 'bg-amber-500'
  if (verdict === 'STOPPED') return 'bg-neutral-400'
  return 'bg-emerald-500'
}

export default function Sidebar({
  activePage,
  onNavigate,
  open,
  onClose,
  onNewAudit,
  reports = [],
  selectedReportId,
  onSelectReport,
  devMode,
  onToggleDevMode,
  search,
  onSearchChange,
  onExportCSV,
  pendingApprovalCount = 0,
}) {
  const recentReports = reports
    .filter((r) => !r.dismissed)
    .filter((r) => {
      if (!search) return true
      const q = search.toLowerCase()
      return (
        (r.url || '').toLowerCase().includes(q) ||
        (r.summary || '').toLowerCase().includes(q)
      )
    })
    .slice(0, 8)

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-30 lg:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary navigation"
        className={`bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col shrink-0 transition-all duration-200 ease-out
          ${open ? 'w-[260px] translate-x-0' : 'w-[260px] -translate-x-full lg:w-0 lg:border-r-0 lg:overflow-hidden'}
          max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:shadow-2xl`}
      >
        <div className="p-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between lg:hidden mb-2 px-1">
            <span className="text-xs font-semibold tracking-tight text-neutral-600 dark:text-neutral-400">
              Navigation
            </span>
            <button
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500"
            >
              <X size={16} />
            </button>
          </div>
          <button
            onClick={() => {
              onNewAudit?.()
              if (window.innerWidth < 1024) onClose?.()
            }}
            className="w-full h-9 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
          >
            <Plus size={15} /> New Audit
          </button>
        </div>

        <nav className="p-2 space-y-0.5 border-b border-neutral-200 dark:border-neutral-800">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activePage === id
            return (
              <button
                key={id}
                onClick={() => {
                  onNavigate(id)
                  if (window.innerWidth < 1024) onClose?.()
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                  isActive
                    ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                <Icon size={16} className="shrink-0" aria-hidden="true" />
                <span className="flex-1 text-left">{label}</span>
                {id === 'dashboard' && pendingApprovalCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-amber-500 text-white">
                    {pendingApprovalCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 min-h-0">
          <div className="flex items-center gap-1.5">
            <input
              value={search}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Filter audits…"
              aria-label="Filter recent audits"
              className="flex-1 min-w-0 h-8 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-2.5 text-xs placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
            />
            <button
              onClick={onExportCSV}
              title="Export CSV"
              aria-label="Export audits to CSV"
              className="h-8 w-8 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 flex items-center justify-center text-neutral-600 dark:text-neutral-300 transition shrink-0"
            >
              <Download size={14} />
            </button>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider font-medium text-neutral-400 dark:text-neutral-500 px-1 mb-1.5">
              Recent Audits
            </div>
            {recentReports.length === 0 ? (
              <div className="text-xs text-neutral-400 dark:text-neutral-500 px-1 py-2">
                No local audits yet
              </div>
            ) : (
              <div className="space-y-1">
                {recentReports.map((r) => {
                  const id = r.id || r.session_id
                  const selected = selectedReportId === id
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        onSelectReport?.(id)
                        if (window.innerWidth < 1024) onClose?.()
                      }}
                      className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md border text-xs transition ${
                        selected
                          ? 'bg-neutral-100 border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700'
                          : 'border-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${verdictDot(r.verdict)}`}
                        aria-hidden="true"
                      />
                      <span className="truncate flex-1 text-neutral-700 dark:text-neutral-300">
                        {r.url || 'Untitled'}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5 bg-neutral-50/70 dark:bg-neutral-900/80">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sidebar-dev-mode"
              className="text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer"
            >
              Dev Mode (localhost)
            </label>
            <button
              id="sidebar-dev-mode"
              role="switch"
              aria-checked={devMode}
              onClick={() => onToggleDevMode?.(!devMode)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                devMode ? 'bg-neutral-900 dark:bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                  devMode ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
            <HardDrive size={12} aria-hidden="true" />
            <span>Local-only mode · Auth off</span>
          </div>
        </div>
      </aside>
    </>
  )
}
