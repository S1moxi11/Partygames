import { toast } from '@/store/toast'

/** Lien d'invitation, identique à celui du QR code. */
export function inviteLink(code: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}#/rejoindre/${code}`
}

const cancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

/** Feuille de partage du téléphone. Un ordinateur en a parfois une, mais on y préfère un fichier. */
export const canShareFile = (file: File): boolean =>
  matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }) === true

/**
 * Enregistre une image. Sur téléphone, la feuille de partage mène à la
 * photothèque ; ailleurs, un simple téléchargement suffit.
 */
export async function saveImage(file: File): Promise<void> {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (cancelled(error)) return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  toast('Image enregistrée')
}

export async function shareInvite(code: string): Promise<void> {
  const url = inviteLink(code)
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'PartyGames',
        text: `Rejoins le salon ${code} sur PartyGames`,
        url,
      })
      return
    } catch (error) {
      // Feuille de partage refermée : ce n'est pas une erreur.
      if (cancelled(error)) return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    toast('Lien copié')
  } catch {
    toast(url)
  }
}
