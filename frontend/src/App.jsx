import { useState, useEffect, useRef, memo, useCallback } from 'react'
import { Play, Square, HardDrive, ShieldCheck, FileBarChart2, Trash2 } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import BrowserPreview from './components/BrowserPreview.jsx'
import AgentTimeline from './components/AgentTimeline.jsx'
import ApprovalCard from './components/ApprovalCard.jsx'
import GuardrailLabPage from './components/GuardrailLabPage.jsx'
import EvidenceReport from './components/EvidenceReport.jsx'
import StatusBadge from './components/StatusBadge.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import {
  startMission,
  stopMission,
  getReports,
  dismissReport,
  getAiStatus,
} from './services/missionService.js'
import { useMissionStream } from './hooks/useMissionStream.js'
import { useBrowserFrames } from './hooks/useBrowserFrames.js'
import { useApproval } from './hooks/useApproval.js'

function fmtTime(v) {
  if (!v) return '—'
  const d = typeof v === 'number' ? new Date(v * 1000 > 1e12 ? v : v * 1000) : new Date(v)
  if (isNaN(d)) return '—'
  return `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}

const StatsRow = memo(function StatsRow({ reports, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[74px] rounded-xl border border-neutral-200 dark:border-neutral-800 skeleton" />
        ))}
      </div>
    )
  }
  const active = reports.filter((r) => !r.dismissed)
  const missionsRun = reports.length
  const bugsFound = active.filter((r) => r.verdict === 'BUG_FOUND').length
  const totalSteps = active.reduce((a, r) => a + (r.steps?.length || 0), 0)
  const avgSteps = active.length ? (totalSteps / active.length).toFixed(1) : '0'
  const tokensSaved = totalSteps * 1200

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-neutral-500">Audits</div>
        <div className="text-2xl font-semibold mt-1 tabular-nums text-neutral-900 dark:text-white">{missionsRun}</div>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-neutral-500">Bugs Found</div>
        <div className="text-2xl font-semibold mt-1 tabular-nums text-red-600 dark:text-red-400">{bugsFound}</div>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-neutral-500">Tokens Saved</div>
        <div className="text-2xl font-semibold mt-1 tabular-nums text-neutral-900 dark:text-white">~{tokensSaved.toLocaleString()}</div>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-neutral-500">Avg Steps</div>
        <div className="text-2xl font-semibold mt-1 tabular-nums text-neutral-900 dark:text-white">{avgSteps}</div>
      </div>
    </div>
  )
})

function ReportsListView({ reports, filter, onFilterChange, search, onSearchChange, onOpen, onRerun, onDismiss }) {
  const filtered = reports.filter((r) => {
    if (r.dismissed) return false
    if (filter !== 'All' && r.verdict !== filter) return false
    if (search) {
      const q = search.toLowerCase()
      if (
        !(
          (r.url || '').toLowerCase().includes(q) ||
          (r.summary || '').toLowerCase().includes(q) ||
          (r.bug_description || '').toLowerCase().includes(q)
        )
      ) {
        return false
      }
    }
    return true
  })

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-5 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            Missions & Reports
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Local mission archive stored in <code className="font-mono">reports.json</code> — no Supabase required.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search URL or summary…"
            className="h-9 w-52 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
          />
          <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden text-xs">
            {[
              ['All', 'All'],
              ['BUG_FOUND', 'Bugs'],
              ['CLEAN', 'Clean'],
              ['FAILED', 'Failed'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => onFilterChange(k)}
                className={`px-3 h-9 transition ${
                  filter === k
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                    : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-12 text-center space-y-2">
          <FileBarChart2 size={28} className="mx-auto text-neutral-400" aria-hidden="true" />
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            No matching reports found
          </p>
          <p className="text-xs text-neutral-500">
            Run an audit from the Dashboard to generate local evidence reports.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Verdict</th>
                  <th className="py-2.5 px-4 font-medium">Target URL</th>
                  <th className="py-2.5 px-4 font-medium">Summary</th>
                  <th className="py-2.5 px-4 font-medium">Steps</th>
                  <th className="py-2.5 px-4 font-medium">Created</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                {filtered.map((r) => {
                  const id = r.id || r.session_id
                  return (
                    <tr
                      key={id}
                      onClick={() => onOpen(id)}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={r.verdict || 'CLEAN'} size="xs" />
                      </td>
                      <td className="py-3 px-4 font-mono text-neutral-700 dark:text-neutral-300 max-w-[200px] truncate">
                        {r.url || '—'}
                      </td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 max-w-[260px] truncate">
                        {r.summary || '—'}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-neutral-500">
                        {r.steps?.length || 0}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-neutral-500">
                        {fmtTime(r.created_at)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => onRerun(r)}
                            className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium transition"
                          >
                            Re-run
                          </button>
                          <button
                            onClick={() => onDismiss(r)}
                            aria-label="Dismiss report"
                            className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-500/10 transition"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function SettingsView({ devMode, onToggleDevMode, theme, onToggleTheme, githubRepo, onGithubRepoChange, onClearLocal }) {
  return (
    <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fade">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Local-only configuration. Auth and Supabase are turned off.
        </p>
      </div>

      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-800">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-white">Storage & Authentication</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 flex items-center gap-1.5">
              <HardDrive size={12} /> Local mode active — data saved to <code className="font-mono">localStorage</code> &amp; <code className="font-mono">reports.json</code>
            </div>
          </div>
          <StatusBadge status="COMPLETE" label="Local Only" size="xs" />
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-white">Dev Mode (localhost targets)</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Allows guardrail drills and audits to target local/private addresses during development.
            </div>
          </div>
          <button
            role="switch"
            aria-checked={devMode}
            onClick={() => onToggleDevMode(!devMode)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              devMode ? 'bg-neutral-900 dark:bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                devMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-white">Appearance</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Switch between brand-neutral light and dark workspace themes.
            </div>
          </div>
          <button
            onClick={onToggleTheme}
            className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
          >
            {theme === 'dark' ? 'Use Light Mode' : 'Use Dark Mode'}
          </button>
        </div>

        <div className="p-4 space-y-2">
          <label htmlFor="settings-gh" className="text-sm font-medium text-neutral-900 dark:text-white block">
            GitHub Issue Export Repository
          </label>
          <input
            id="settings-gh"
            value={githubRepo}
            onChange={(e) => onGithubRepoChange(e.target.value)}
            placeholder="owner/repo"
            className="w-full h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
          />
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-white">Reset Local UI Cache</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Clears cached drill results and dismissed report IDs in this browser.
            </div>
          </div>
          <button
            onClick={onClearLocal}
            className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-500/10 transition"
          >
            Clear Cache
          </button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [url, setUrl] = useState('https://www.saucedemo.com')
  const [bug, setBug] = useState('Test login flow — try standard_user / secret_sauce, check for errors')
  const [mode, setMode] = useState('bug_hunter')
  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [runningId, setRunningId] = useState(null)
  const [aiStatus, setAiStatus] = useState({ live: false, model: null, checked: false, provider: 'Auto-pilot' })
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [githubRepo, setGithubRepo] = useState(() => localStorage.getItem('github_repo') || '')
  const [devMode, setDevMode] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('omniqa_dev_mode') ?? 'false')
    } catch {
      return false
    }
  })
  const [theme, setTheme] = useState(() => localStorage.getItem('omniqa_theme') || 'light')
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sidebarOpen') ?? 'true')
    } catch {
      return true
    }
  })
  const [toast, setToast] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef(null)

  const showToast = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2200)
  }, [])

  // Theme class on <html>
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    localStorage.setItem('omniqa_theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('omniqa_dev_mode', JSON.stringify(devMode))
  }, [devMode])

  useEffect(() => {
    localStorage.setItem('github_repo', githubRepo)
  }, [githubRepo])

  useEffect(() => {
    localStorage.setItem('sidebarOpen', JSON.stringify(sidebarOpen))
  }, [sidebarOpen])

  useEffect(() => {
    if (running) {
      const t0 = Date.now()
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000)
    } else {
      clearInterval(timerRef.current)
      setElapsed(0)
    }
    return () => clearInterval(timerRef.current)
  }, [running])

  const loadReports = useCallback(async () => {
    setReportsLoading(true)
    const list = await getReports()
    setReports(Array.isArray(list) ? list : [])
    setReportsLoading(false)
  }, [])

  useEffect(() => {
    loadReports()
    getAiStatus().then(setAiStatus)
  }, [loadReports])

  // Approvals hook
  const approvalState = useApproval({
    missionId: runningId,
    active: running && !!runningId,
    onResolved: (_id, decision) => {
      showToast(decision === 'approve' ? 'Action approved — resuming' : 'Action rejected')
    },
  })

  // SSE mission stream hook
  const stream = useMissionStream({
    missionId: runningId,
    enabled: running && !!runningId,
    onApprovalPending: (data) => {
      approvalState.injectApproval(data)
    },
    onDone: () => {
      setRunning(false)
      setRunningId(null)
      loadReports()
    },
  })

  // Latest report screenshot fallback for browser preview
  const latestShot =
    reports.find((r) => (r.screenshot_b64 || r.screenshot_url) && !r.dismissed)?.screenshot_b64 ||
    reports.find((r) => (r.screenshot_b64 || r.screenshot_url) && !r.dismissed)?.screenshot_url ||
    null

  const frames = useBrowserFrames({
    missionId: runningId,
    active: running && !!runningId,
    fallbackSrc: latestShot,
  })

  async function handleStartAudit(prefill) {
    const _url = prefill?.url || url
    const _bug = prefill?.bug_description ?? bug
    const _mode = prefill?.mode || mode
    if (prefill) {
      setUrl(_url)
      setBug(_bug)
      setMode(_mode)
    }
    setActivePage('dashboard')
    setSelectedId(null)
    stream.clearEvents()
    frames.clearFrames()
    setRunning(true)

    try {
      const { mission_id } = await startMission({ url: _url, bug_description: _bug, mode: _mode })
      setRunningId(mission_id)
      stream.pushEvent('info', {
        type: 'info',
        msg: `Audit ${mission_id} started (${_mode})`,
      })
    } catch (err) {
      stream.pushEvent('error', {
        type: 'error',
        msg: err?.message || 'Failed to start audit — is backend running on :8000?',
      })
      setRunning(false)
      setRunningId(null)
    }
  }

  async function handleStop() {
    const id = runningId
    setRunning(false)
    stream.disconnect()
    stream.pushEvent('info', { type: 'info', msg: 'Audit stopped by user.' })
    if (id) {
      await stopMission(id)
    }
    setRunningId(null)
  }

  function handleRerun(r) {
    showToast('Re-running audit…')
    handleStartAudit({
      url: r.url,
      bug_description: r.bug_description || '',
      mode: r.mode || 'bug_hunter',
    })
  }

  async function handleDismiss(r) {
    const id = r.id || r.session_id
    setReports((prev) => prev.map((x) => ((x.id || x.session_id) === id ? { ...x, dismissed: true } : x)))
    await dismissReport(id)
    setSelectedId(null)
    showToast('Report dismissed')
  }

  function handleExportCSV() {
    const header = ['id', 'url', 'verdict', 'mode', 'summary', 'created_at', 'steps', 'screenshot_url']
    const rows = reports
      .filter((r) => !r.dismissed)
      .map((r) =>
        [
          r.id || r.session_id,
          `"${(r.url || '').replace(/"/g, '""')}"`,
          r.verdict,
          r.mode,
          `"${(r.summary || '').replace(/"/g, '""')}"`,
          r.created_at,
          r.steps?.length || 0,
          r.screenshot_url || '',
        ].join(',')
      )
    navigator.clipboard?.writeText([header.join(','), ...rows].join('\n'))
    showToast('CSV copied to clipboard')
  }

  function handleNewAudit() {
    setSelectedId(null)
    setActivePage('dashboard')
    setBug('')
    stream.clearEvents()
  }

  const selectedReport = selectedId ? reports.find((r) => (r.id || r.session_id) === selectedId) : null

  return (
    <div className="min-h-screen flex bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => {
          setSelectedId(null)
          setActivePage(page)
        }}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewAudit={handleNewAudit}
        reports={reports}
        selectedReportId={selectedId}
        onSelectReport={(id) => {
          setSelectedId(id)
          setActivePage('reports')
        }}
        devMode={devMode}
        onToggleDevMode={setDevMode}
        search={search}
        onSearchChange={setSearch}
        onExportCSV={handleExportCSV}
        pendingApprovalCount={approvalState.approvals.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
          aiStatus={aiStatus}
          currentUrl={url}
          running={running}
          elapsed={elapsed}
          onStop={handleStop}
          streamStatus={stream.status}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />

        <main className="flex-1 flex flex-col">
          <ErrorBoundary>
            {selectedReport ? (
              <EvidenceReport
                report={selectedReport}
                onBack={() => setSelectedId(null)}
                onRerun={handleRerun}
                onDismiss={handleDismiss}
                githubRepo={githubRepo}
              />
            ) : activePage === 'drills' ? (
              <GuardrailLabPage devMode={devMode} activeUrl={url} />
            ) : activePage === 'missions' || activePage === 'reports' ? (
              <ReportsListView
                reports={reports}
                filter={filter}
                onFilterChange={setFilter}
                search={search}
                onSearchChange={setSearch}
                onOpen={(id) => setSelectedId(id)}
                onRerun={handleRerun}
                onDismiss={handleDismiss}
              />
            ) : activePage === 'settings' ? (
              <SettingsView
                devMode={devMode}
                onToggleDevMode={setDevMode}
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                githubRepo={githubRepo}
                onGithubRepoChange={setGithubRepo}
                onClearLocal={() => {
                  localStorage.removeItem('omniqa_drill_results')
                  localStorage.removeItem('dismissed')
                  showToast('Local UI cache cleared')
                }}
              />
            ) : (
              /* Dashboard — Live Agent Workspace */
              <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-5 animate-fade">
                {/* Mission launcher strip */}
                <section
                  aria-label="Start new QA mission"
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <h1 className="text-sm font-semibold text-neutral-900 dark:text-white">
                        Live Agent Workspace
                      </h1>
                      <StatusBadge
                        status={approvalState.activeApproval ? 'PENDING' : running ? 'RUNNING' : 'IDLE'}
                        size="xs"
                      />
                    </div>
                    <button
                      onClick={() => setActivePage('drills')}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition"
                    >
                      <ShieldCheck size={14} /> Open Guardrail Lab
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-4">
                      <label htmlFor="target-url" className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                        Target URL
                      </label>
                      <input
                        id="target-url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="mt-1 w-full h-10 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
                      />
                    </div>
                    <div className="lg:col-span-4">
                      <label htmlFor="bug-desc" className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                        Test Objective
                      </label>
                      <input
                        id="bug-desc"
                        value={bug}
                        onChange={(e) => setBug(e.target.value)}
                        placeholder="Describe what to test…"
                        className="mt-1 w-full h-10 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label htmlFor="audit-mode" className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                        Mode
                      </label>
                      <select
                        id="audit-mode"
                        value={mode}
                        onChange={(e) => setMode(e.target.value)}
                        className="mt-1 w-full h-10 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-white/15"
                      >
                        <option value="bug_hunter">Full Audit</option>
                        <option value="preflight">Quick Check</option>
                      </select>
                    </div>
                    <div className="lg:col-span-2 flex items-end">
                      {!running ? (
                        <button
                          onClick={() => handleStartAudit()}
                          className="w-full h-10 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
                        >
                          <Play size={14} fill="currentColor" /> Start Audit
                        </button>
                      ) : (
                        <button
                          onClick={handleStop}
                          className="w-full h-10 rounded-lg border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 hover:bg-red-100 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <Square size={12} fill="currentColor" /> Stop ({elapsed}s)
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* Live Browser Preview + Agent Timeline split view */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                  <div className="xl:col-span-7 flex flex-col">
                    <BrowserPreview
                      url={url}
                      frameSrc={frames.frameSrc}
                      fallbackSrc={latestShot}
                      loading={frames.loading}
                      error={frames.error}
                      running={running}
                      paused={!!approvalState.activeApproval}
                      frameCount={frames.frameCount}
                    />
                  </div>
                  <div className="xl:col-span-5 flex flex-col">
                    <AgentTimeline events={stream.events} running={running} maxHeightClass="max-h-[420px]" />
                  </div>
                </div>

                {/* Metrics */}
                <StatsRow reports={reports} loading={reportsLoading} />

                <footer className="text-[11px] text-neutral-400 dark:text-neutral-500 text-center pt-1">
                  Local-only mode · Auth &amp; Supabase disabled · OpenRouter GLM / Auto-pilot
                </footer>
              </div>
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* Human-in-the-loop Approval Modal */}
      <ApprovalCard
        approval={approvalState.activeApproval}
        secondsLeft={approvalState.secondsLeft}
        submitting={approvalState.submitting}
        error={approvalState.error}
        onApprove={approvalState.approve}
        onReject={approvalState.reject}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3.5 py-2 text-xs font-medium shadow-xl animate-fade"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
