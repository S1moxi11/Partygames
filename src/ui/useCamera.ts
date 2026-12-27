import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraState = 'demarrage' | 'pret' | 'refus' | 'absente' | 'panne'

function reasonOf(error: unknown): CameraState {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'refus'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'absente'
  return 'panne'
}

/** Caméra avant, allumée tant que le composant est affiché et rendue aussitôt après. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<CameraState>('demarrage')
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setState('demarrage')
    setAttempt((count) => count + 1)
  }, [])

  useEffect(() => {
    let stream: MediaStream | null = null
    let stopped = false
    const release = () => stream?.getTracks().forEach((track) => track.stop())

    const run = async (): Promise<CameraState> => {
      // Absent sans HTTPS : les navigateurs réservent la caméra aux pages sûres.
      if (!navigator.mediaDevices?.getUserMedia) return 'absente'
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      })
      const element = video.current
      if (stopped || !element) {
        release()
        return 'demarrage'
      }
      element.srcObject = stream
      await element.play()
      return 'pret'
    }
    run()
      .catch((error: unknown) => {
        release()
        return reasonOf(error)
      })
      .then((next) => {
        if (!stopped) setState(next)
      })

    // Au retour d'une mise en veille, iOS rend parfois une caméra éteinte.
    const onVisible = () => {
      const track = stream?.getVideoTracks()[0]
      if (document.visibilityState !== 'visible' || !track) return
      if (track.readyState === 'ended' || track.muted) retry()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisible)
      release()
    }
  }, [attempt, retry])

  return { video, state, retry }
}
