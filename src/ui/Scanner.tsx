import { CameraOff } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

type Reader = (video: HTMLVideoElement) => Promise<string | null>

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>
}

type DetectorClass = (new (options: { formats: string[] }) => Detector) & {
  getSupportedFormats(): Promise<string[]>
}

/** Détecteur du système quand il existe (Android), sinon lecture logicielle. */
async function createReader(): Promise<Reader> {
  const { BarcodeDetector } = window as Window & { BarcodeDetector?: DetectorClass }
  if (BarcodeDetector) {
    const formats = await BarcodeDetector.getSupportedFormats().catch(() => [] as string[])
    if (formats.includes('qr_code')) {
      const detector = new BarcodeDetector({ formats: ['qr_code'] })
      return async (video) => (await detector.detect(video))[0]?.rawValue ?? null
    }
  }

  const { default: jsQR } = await import('jsqr')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  return async (video) => {
    const { videoWidth, videoHeight } = video
    if (!ctx || !videoWidth) return null
    // 480 px suffisent pour lire un code tenu à bout de bras.
    const scale = Math.min(1, 480 / Math.min(videoWidth, videoHeight))
    canvas.width = Math.round(videoWidth * scale)
    canvas.height = Math.round(videoHeight * scale)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })?.data ?? null
  }
}

function explain(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') {
    return 'L’accès à la caméra est refusé. Autorise-la dans les réglages du navigateur, ou tape le code.'
  }
  if (name === 'NotFoundError') return 'Aucune caméra trouvée sur cet appareil. Tape le code.'
  return 'La caméra ne démarre pas. Tape le code affiché sur le téléphone de l’hôte.'
}

interface Props {
  /** Renvoie `true` quand le texte lu convient : la lecture s'arrête. */
  onRead(text: string): boolean
}

export function Scanner({ onRead }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)
  const read = useEffectEvent(onRead)

  useEffect(() => {
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const release = () => stream?.getTracks().forEach((track) => track.stop())

    const run = async () => {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      const video = ref.current
      if (stopped || !video) {
        release()
        return
      }
      video.srcObject = stream
      await video.play()
      const reader = await createReader()
      const loop = async () => {
        if (stopped) return
        const text = await reader(video).catch(() => null)
        if (stopped || (text && read(text))) return
        timer = setTimeout(() => void loop(), 130)
      }
      await loop()
    }

    run().catch((reason: unknown) => {
      if (!stopped) setError(explain(reason))
    })
    return () => {
      stopped = true
      clearTimeout(timer)
      release()
    }
  }, [])

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-black">
      {error ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-ink-2">
          <CameraOff className="size-10" />
          <p role="alert">{error}</p>
        </div>
      ) : (
        <>
          <video ref={ref} muted playsInline className="size-full object-cover" />
          <div className="absolute inset-[14%] rounded-3xl border-4 border-white/85 shadow-[0_0_0_100vmax_rgb(0_0_0/0.45)]" />
        </>
      )}
    </div>
  )
}
