import { Camera, ScanLine } from 'lucide-react'
import { useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { hasFace } from '@/core/players'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { supportsWebRTC } from '@/net/peer'
import { CODE_LENGTH, parseCode } from '@/net/protocol'
import { useProfile } from '@/store/players'
import { joinRoom, resumableRoom, useRoom } from '@/store/room'
import { Button } from '@/ui/Button'
import { Page, Title } from '@/ui/layout'
import { ProfileForm } from '@/ui/ProfileForm'
import { Scanner } from '@/ui/Scanner'
import { Sheet } from '@/ui/Sheet'
import { NoWebRtc } from './CreateRoom'

export function Join() {
  const { code: param } = useParams()
  const navigate = useNavigate()
  const { profile, setProfile } = useProfile()
  const [code, setCode] = useState(() => (param ? (parseCode(param) ?? '') : ''))
  const [scanning, setScanning] = useState(false)
  const [camera, setCamera] = useState(false)
  // Déjà dans ce salon : rouvrir le lien d'invitation y ramène simplement.
  const [inside] = useState(() => {
    const { role, code: current } = useRoom.getState()
    return role !== null && current === code
  })
  // Son propre lien, ouvert dans un nouvel onglet : on reprend le salon en tant qu'hôte.
  const [saved] = useState(resumableRoom)
  const mine = saved?.role === 'hote' && saved.code === code
  const hosted = useRoom((state) => (state.role === 'hote' ? state.code : null))
  if (inside) return <Navigate to="/salon" replace />

  const ready = code.length === CODE_LENGTH && profile.name.trim() !== '' && supportsWebRTC()
  // De retour dans son propre salon, on y garde le visage qu'on y avait.
  const posed = hasFace(profile) || mine
  const enter = () => {
    if (!ready) return
    if (!posed) {
      setCamera(true)
      return
    }
    if (!mine) joinRoom(code, profile)
    void navigate('/salon', { replace: true })
  }

  return (
    <Page
      back="/"
      footer={
        <>
          {hosted && (
            <p className="text-center text-warn">Ton salon {hosted} sera fermé si tu rejoins celui-ci.</p>
          )}
          <Button size="lg" disabled={!ready} icon={!posed && <Camera />} onClick={enter}>
            {mine ? 'Revenir dans ton salon' : posed ? 'Rejoindre' : 'Prendre mon selfie'}
          </Button>
        </>
      }
    >
      <Title>Rejoindre un salon</Title>
      {!supportsWebRTC() && <NoWebRtc />}
      <CodeInput value={code} onChange={setCode} autoFocus={code === ''} />
      <Button tone="glass" className="mt-3 mb-7" icon={<ScanLine />} onClick={() => setScanning(true)}>
        Scanner le QR code
      </Button>
      <ProfileForm
        value={profile}
        onChange={setProfile}
        onSubmit={enter}
        camera={camera}
        onCamera={setCamera}
      />

      <Sheet open={scanning} onClose={() => setScanning(false)} title="Vise le QR code">
        <Scanner
          onRead={(text) => {
            const found = parseCode(text)
            if (!found) return false
            play('good')
            buzz('good')
            setCode(found)
            setScanning(false)
            return true
          }}
        />
        <p className="mt-4 text-center text-ink-2">Il s’affiche sur le téléphone de l’hôte.</p>
      </Sheet>
    </Page>
  )
}

interface CodeInputProps {
  value: string
  onChange(code: string): void
  autoFocus: boolean
}

/** Quatre grandes cases, une seule vraie zone de saisie par-dessus. */
function CodeInput({ value, onChange, autoFocus }: CodeInputProps) {
  const input = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  return (
    <label className="relative mx-auto block w-full max-w-80">
      <span className="sr-only">Code du salon</span>
      <span aria-hidden className="grid grid-cols-4 gap-2.5">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={cx(
              'neon grid aspect-[4/5] place-items-center rounded-2xl border-2 bg-black/30 text-5xl',
              focused && i === Math.min(value.length, CODE_LENGTH - 1)
                ? 'border-accent'
                : 'border-white/15',
            )}
          >
            {value[i]}
          </span>
        ))}
      </span>
      <input
        ref={input}
        type="text"
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="next"
        className="absolute inset-0 size-full cursor-text opacity-0"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={({ target }) => {
          // Un lien d'invitation collé est accepté aussi bien que le code seul.
          const typed = target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
          const next = parseCode(target.value) ?? typed.slice(0, CODE_LENGTH)
          if (next.length > value.length) play('letter')
          onChange(next)
          if (next.length === CODE_LENGTH) input.current?.blur()
        }}
      />
    </label>
  )
}
