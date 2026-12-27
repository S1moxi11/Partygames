import { useLocation } from 'react-router'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './Button'

const CHECK_EVERY = 30 * 60_000

/** Propose la nouvelle version, seulement sur l'accueil pour ne couper personne. */
export function UpdateBanner() {
  const { pathname } = useLocation()
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // Installée sur l'écran d'accueil, l'application peut rester ouverte des jours.
      let last = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - last < CHECK_EVERY) return
        last = Date.now()
        registration.update().catch(() => {})
      })
    },
  })

  if (!ready || pathname !== '/') return null
  return (
    <div className="px-safe pb-safe absolute inset-x-0 bottom-0 z-30 mx-auto max-w-[32.5rem]">
      <div className="flex animate-rise items-center gap-3 rounded-3xl border border-white/15 bg-night-3 p-3 pl-4 shadow-[0_12px_40px_rgb(0_0_0/0.6)]">
        <span className="flex-1 font-semibold">Une nouvelle version est prête.</span>
        <Button size="sm" block={false} onClick={() => void updateServiceWorker(true)}>
          Mettre à jour
        </Button>
      </div>
    </div>
  )
}
