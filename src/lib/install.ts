import { create } from 'zustand'

interface InstallPrompt extends Event {
  prompt(): Promise<void>
}

interface InstallStore {
  prompt: InstallPrompt | null
  installed: boolean
}

/** Lancée depuis l'écran d'accueil, sans barre de navigateur. */
export function isStandalone(): boolean {
  const { standalone } = navigator as Navigator & { standalone?: boolean }
  return standalone === true || matchMedia('(display-mode: standalone)').matches
}

export function isIphone(): boolean {
  return /iPhone|iPod/.test(navigator.userAgent)
}

/** iPhone et iPad, y compris les iPad qui se présentent comme des Mac. */
export function isIos(): boolean {
  return (
    isIphone() ||
    navigator.userAgent.includes('iPad') ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  )
}

export const useInstall = create<InstallStore>(() => ({
  prompt: null,
  installed: isStandalone(),
}))

/** Chrome et Edge annoncent eux-mêmes que l'application est installable. */
export function watchInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    useInstall.setState({ prompt: event as InstallPrompt })
  })
  window.addEventListener('appinstalled', () => {
    useInstall.setState({ prompt: null, installed: true })
  })
}

export async function install(): Promise<void> {
  const { prompt } = useInstall.getState()
  if (!prompt) return
  // L'invitation ne peut servir qu'une fois.
  useInstall.setState({ prompt: null })
  await prompt.prompt()
}
