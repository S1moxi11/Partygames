import { Share2 } from 'lucide-react'
import { useState } from 'react'
import { inviteLink, shareInvite } from '@/lib/share'
import { Button } from '@/ui/Button'
import { QrCode } from '@/ui/QrCode'
import { Sheet } from '@/ui/Sheet'

/** Code et QR code du salon. Le QR s'agrandit pour être lu de loin. */
export function Invite({ code }: { code: string }) {
  const [large, setLarge] = useState(false)
  const link = inviteLink(code)
  const label = `QR code du salon ${code}`
  return (
    <div className="glass flex items-center gap-4 rounded-[1.75rem] p-4">
      <div className="@container min-w-0 flex-1">
        <div className="text-base font-semibold text-ink-2">Code du salon</div>
        {/* La taille suit la place disponible : « MQHN » est bien plus large que « JTFS ». */}
        <div className="neon mt-1 text-[min(3.1rem,28cqw)] leading-none tracking-[0.06em]">
          {code}
        </div>
        <Button
          tone="glass"
          size="sm"
          className="mt-3"
          icon={<Share2 className="size-4.75" />}
          onClick={() => void shareInvite(code)}
        >
          Inviter
        </Button>
      </div>
      <button
        type="button"
        aria-label="Agrandir le QR code"
        className="shrink-0 overflow-hidden rounded-2xl transition-transform active:scale-95"
        onClick={() => setLarge(true)}
      >
        <QrCode text={link} label={label} className="size-34 max-[350px]:size-28" />
      </button>

      <Sheet open={large} onClose={() => setLarge(false)} title={`Salon ${code}`}>
        <QrCode
          text={link}
          label={label}
          className="mx-auto w-full max-w-80 overflow-hidden rounded-3xl"
        />
        <p className="mt-4 mb-2 text-center text-ink-2">
          Vise-le avec l’appareil photo, la page s’ouvre toute seule.
        </p>
      </Sheet>
    </div>
  )
}
