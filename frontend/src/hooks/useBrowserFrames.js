import { useEffect, useRef, useState, useCallback } from 'react'
import { getFrameStreamUrl } from '../services/api.js'

const MAX_BUFFER_FRAMES = 8

/**
 * Manages live browser frame streaming with ring-buffer management,
 * graceful fallback to screenshots, and cleanup on unmount.
 */
export function useBrowserFrames({ missionId, active = false, fallbackSrc = null }) {
  const [frameSrc, setFrameSrc] = useState(fallbackSrc || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [frameCount, setFrameCount] = useState(0)

  const bufferRef = useRef([])
  const esRef = useRef(null)

  const clearFrames = useCallback(() => {
    bufferRef.current = []
    setFrameSrc(null)
    setFrameCount(0)
    setError(null)
    setLoading(false)
  }, [])

  // Keep fallback screenshot synced when stream has no live frames
  useEffect(() => {
    if (fallbackSrc && bufferRef.current.length === 0) {
      setFrameSrc(fallbackSrc)
    }
  }, [fallbackSrc])

  useEffect(() => {
    if (!missionId || !active) {
      if (esRef.current) {
        esRef.current.close()
        esRef.current = null
      }
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    let es
    try {
      es = new EventSource(getFrameStreamUrl(missionId))
      esRef.current = es

      es.addEventListener('frame', (e) => {
        try {
          const data = JSON.parse(e.data)
          const src = data.frame_b64 || data.url || data.src
          if (!src) return
          bufferRef.current = [...bufferRef.current.slice(-(MAX_BUFFER_FRAMES - 1)), src]
          setFrameSrc(src)
          setFrameCount((c) => c + 1)
          setLoading(false)
          setError(null)
        } catch {
          // ignore malformed frame
        }
      })

      es.onerror = () => {
        // Gracefully degrade — many missions only provide end-of-run screenshots
        es.close()
        esRef.current = null
        setLoading(false)
        if (!fallbackSrc && bufferRef.current.length === 0) {
          setError('Live frame stream unavailable — showing screenshot fallback when ready.')
        }
      }
    } catch {
      setLoading(false)
      setError('Unable to open browser frame stream.')
    }

    return () => {
      if (es) es.close()
      esRef.current = null
      // release large base64 buffers on teardown
      bufferRef.current = []
    }
  }, [missionId, active, fallbackSrc])

  return {
    frameSrc,
    loading,
    error,
    frameCount,
    buffer: bufferRef.current,
    clearFrames,
  }
}
