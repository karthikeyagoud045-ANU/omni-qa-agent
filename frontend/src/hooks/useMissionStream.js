import { useEffect, useRef, useState, useCallback } from 'react'
import { getStreamUrl } from '../services/api.js'

function sanitize(text) {
  if (!text) return text
  return String(text)
    .replace(/Mock:/g, 'Auto-pilot:')
    .replace(/Mock/g, 'Auto-pilot')
    .replace(/Page\.goto:/g, 'Navigation:')
    .replace(/Call log:/g, 'Browser log:')
}

const GUARDRAIL_EVENTS = [
  'approval_pending',
  'approval_wait',
  'approval_granted',
  'guardrail_blocked',
  'guardrail_rejected',
  'guardrail_expired',
]

/**
 * Manages SSE connection for a running mission with reconnection
 * and full guardrail/approval event handling.
 */
export function useMissionStream({
  missionId,
  enabled = true,
  maxRetries = 3,
  onEvent,
  onApprovalPending,
  onApprovalWait,
  onApprovalGranted,
  onGuardrailEvent,
  onDone,
}) {
  const [status, setStatus] = useState('disconnected') // disconnected | connecting | connected | error
  const [events, setEvents] = useState([])
  const [lastError, setLastError] = useState(null)

  const esRef = useRef(null)
  const retryRef = useRef(0)
  const retryTimerRef = useRef(null)
  const seqRef = useRef(0)
  const closedByUserRef = useRef(false)

  const callbacksRef = useRef({
    onEvent,
    onApprovalPending,
    onApprovalWait,
    onApprovalGranted,
    onGuardrailEvent,
    onDone,
  })
  callbacksRef.current = {
    onEvent,
    onApprovalPending,
    onApprovalWait,
    onApprovalGranted,
    onGuardrailEvent,
    onDone,
  }

  const pushEvent = useCallback((rawType, payload = {}) => {
    seqRef.current += 1
    const event = {
      event_type: payload.type || rawType,
      msg: sanitize(payload.msg || payload.action_summary || payload.reason || ''),
      action_summary: sanitize(payload.action_summary || payload.msg || ''),
      payload,
      sequence: payload.sequence || seqRef.current,
      ts: payload.ts || new Date().toLocaleTimeString(),
    }
    setEvents((prev) => [...prev.slice(-299), event])
    callbacksRef.current.onEvent?.(event)
    return event
  }, [])

  const clearEvents = useCallback(() => {
    seqRef.current = 0
    setEvents([])
    setLastError(null)
  }, [])

  const disconnect = useCallback(() => {
    closedByUserRef.current = true
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
    if (esRef.current) {
      esRef.current.close()
      esRef.current = null
    }
    setStatus('disconnected')
  }, [])

  useEffect(() => {
    if (!missionId || !enabled) {
      disconnect()
      return
    }

    closedByUserRef.current = false
    retryRef.current = 0

    function connect() {
      if (closedByUserRef.current) return
      setStatus('connecting')
      setLastError(null)

      const es = new EventSource(getStreamUrl(missionId))
      esRef.current = es

      es.onopen = () => {
        retryRef.current = 0
        setStatus('connected')
      }

      es.addEventListener('log', (e) => {
        try {
          const data = JSON.parse(e.data)
          const ev = pushEvent(data.type || 'log', data)

          if (ev.event_type === 'approval_pending') {
            callbacksRef.current.onApprovalPending?.(data)
          } else if (ev.event_type === 'approval_wait') {
            callbacksRef.current.onApprovalWait?.(data)
          } else if (ev.event_type === 'approval_granted') {
            callbacksRef.current.onApprovalGranted?.(data)
          } else if (
            ev.event_type === 'guardrail_blocked' ||
            ev.event_type === 'guardrail_rejected' ||
            ev.event_type === 'guardrail_expired'
          ) {
            callbacksRef.current.onGuardrailEvent?.(ev.event_type, data)
          }
        } catch {
          // ignore malformed event
        }
      })

      GUARDRAIL_EVENTS.forEach((evtName) => {
        es.addEventListener(evtName, (e) => {
          try {
            const data = JSON.parse(e.data)
            pushEvent(evtName, { ...data, type: evtName })
            if (evtName === 'approval_pending') callbacksRef.current.onApprovalPending?.(data)
            else if (evtName === 'approval_wait') callbacksRef.current.onApprovalWait?.(data)
            else if (evtName === 'approval_granted') callbacksRef.current.onApprovalGranted?.(data)
            else callbacksRef.current.onGuardrailEvent?.(evtName, data)
          } catch {
            // ignore
          }
        })
      })

      es.addEventListener('done', (e) => {
        let data = {}
        try {
          data = JSON.parse(e.data)
        } catch {
          // ignore
        }
        closedByUserRef.current = true
        es.close()
        esRef.current = null
        setStatus('disconnected')
        callbacksRef.current.onDone?.(data)
      })

      es.onerror = () => {
        es.close()
        esRef.current = null
        if (closedByUserRef.current) return

        if (retryRef.current < maxRetries) {
          retryRef.current += 1
          const delay = Math.min(1000 * retryRef.current, 4000)
          setStatus('connecting')
          retryTimerRef.current = setTimeout(connect, delay)
        } else {
          const msg = 'Stream error — is backend running on :8000?'
          setStatus('error')
          setLastError(msg)
          pushEvent('error', { type: 'error', msg })
          callbacksRef.current.onDone?.({ error: msg })
        }
      }
    }

    connect()

    return () => {
      disconnect()
    }
  }, [missionId, enabled, maxRetries, pushEvent, disconnect])

  return {
    status,
    events,
    lastError,
    pushEvent,
    clearEvents,
    disconnect,
  }
}
