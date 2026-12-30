import React from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[260px] m-6 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/60 dark:bg-red-950/20 p-6 flex flex-col items-center justify-center text-center gap-3">
          <AlertTriangle size={28} className="text-red-600 dark:text-red-400" />
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
            Something went wrong in the workspace UI
          </h2>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md font-mono">
            {this.state.error?.message || 'Unexpected rendering error.'}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-medium"
          >
            <RotateCw size={13} /> Reload View
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
