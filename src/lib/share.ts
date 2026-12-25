import { toast } from '@/store/toast'

/** Lien d'invitation, identique à celui du QR code. */
export function inviteLink(code: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}#/rejoindre/${code}`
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
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    toast('Lien copié')
  } catch {
    toast(url)
  }
}
