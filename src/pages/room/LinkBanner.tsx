import { WifiOff } from 'lucide-react'
import { useRoom } from '@/store/room'

/** Bandeau affiché tant que la liaison n'est pas rétablie. */
export function LinkBanner() {
  const status = useRoom((state) => state.status)
  if (status !== 'reconnexion' && status !== 'coupure') return null
  return (
    <div
      role="status"
      className="mx-4 flex shrink-0 animate-fade items-center justify-center gap-2 rounded-2xl bg-warn/18 px-4 py-2 text-center text-base font-semibold text-warn"
    >
      <WifiOff size={18} className="shrink-0" />
      <span className="text-balance">
        {status === 'reconnexion'
          ? 'Connexion perdue, on y retourne…'
          : 'Réseau coupé : personne ne peut entrer pour l’instant.'}
      </span>
    </div>
  )
}
