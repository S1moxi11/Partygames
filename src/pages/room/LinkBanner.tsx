import { WifiOff } from 'lucide-react'
import { useRoom } from '@/store/room'

/** Bandeau affiché tant que la liaison n'est pas rétablie. */
export function LinkBanner() {
  const status = useRoom((state) => state.status)
  if (status !== 'reconnexion' && status !== 'coupure') return null
  return (
    <div className="px-safe shrink-0">
      <div
        role="status"
        className="flex animate-fade items-center justify-center gap-2 rounded-2xl bg-warn/18 px-4 py-2 text-center text-base font-semibold text-warn"
      >
        <WifiOff className="size-4.5 shrink-0" />
        <span className="text-balance">
          {status === 'reconnexion'
            ? 'Connexion perdue, on y retourne…'
            : 'Réseau coupé : personne ne peut entrer pour l’instant.'}
        </span>
      </div>
    </div>
  )
}
