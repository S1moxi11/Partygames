import { useMemo } from 'react'
import { encode } from 'uqr'

/** QR code en un seul tracé vectoriel, net à toutes les tailles. */
export function QrCode({ text, label, className }: { text: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(text, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) => {
      let start = -1
      for (let x = 0; x <= row.length; x++) {
        if (row[x]) {
          if (start < 0) start = x
        } else if (start >= 0) {
          d += `M${start} ${y}h${x - start}v1H${start}z`
          start = -1
        }
      }
    })
    return { size: qr.size, path: d }
  }, [text])

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className={className}
    >
      <path d={`M0 0h${size}v${size}H0z`} fill="#fff" />
      <path d={path} fill="#0b0a14" />
    </svg>
  )
}
