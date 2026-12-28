import { ChevronRight, Download, QrCode, Radio, Settings2, Share, Smartphone, Users, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { GAME_LIST, GAMES } from '@/games/registry'
import { cx } from '@/lib/cx'
import { canVibrate } from '@/lib/haptics'
import { install, isIos, useInstall } from '@/lib/install'
import { load, save } from '@/lib/storage'
import { measureScreen } from '@/lib/viewport'
import { savedLocal, stopLocal, useLocal } from '@/store/local'
import { useRoster } from '@/store/players'
import { forgetRoom, leaveRoom, resumableRoom, useRoom } from '@/store/room'
import { useSettings } from '@/store/settings'
import { Button, ButtonLink, IconButton } from '@/ui/Button'
import { Fields, Toggle } from '@/ui/fields'
import { GameCard, GameGrid } from '@/ui/GameParts'
import { Page, SectionTitle } from '@/ui/layout'
import { Logo } from '@/ui/neon'
import { Sheet } from '@/ui/Sheet'

export function Home() {
  const [settings, setSettings] = useState(false)
  return (
    <Page
      wide
      hint={false}
      left={
        <IconButton label="Réglages" onClick={() => setSettings(true)}>
          <Settings2 />
        </IconButton>
      }
      actions={null}
    >
      <div className="mx-auto w-full max-w-[30.25rem] flat:grid flat:max-w-none flat:grid-cols-2 flat:items-center flat:gap-8">
        <div className="flex flex-col items-center pt-1 text-center">
          <Logo className="h-24" />
          <h1 className="neon mt-1 animate-flicker text-[2.75rem] leading-none">PartyGames</h1>
          <p className="mt-3 text-ink-2">Un téléphone, ou chacun le sien.</p>
        </div>

        <div>
          <ResumeCard />
          <div className="mt-6 flex flex-col gap-2.5">
            <ButtonLink to="/salon/nouveau" size="lg" icon={<Radio />}>
              Créer un salon
            </ButtonLink>
            <div className="grid grid-cols-2 gap-2.5">
              <ButtonLink
                to="/rejoindre"
                tone="glass"
                size="lg"
                className="gap-2! px-2! text-lg!"
                icon={<QrCode className="size-5.5" />}
              >
                Rejoindre
              </ButtonLink>
              <ButtonLink
                to="/telephone"
                tone="glass"
                size="lg"
                className="gap-2! px-2! text-lg!"
                icon={<Smartphone className="size-5.5" />}
              >
                1 téléphone
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>

      <SectionTitle aside={`${GAME_LIST.length} jeux`}>À quoi on joue ?</SectionTitle>
      <GameGrid>
        {GAME_LIST.map((game) => (
          <GameCard key={game.id} game={game} to={`/jeu/${game.id}`} />
        ))}
      </GameGrid>

      <div className="mx-auto w-full max-w-[30.25rem]">
        <InstallCard />
        <RosterLink />
      </div>

      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </Page>
  )
}

function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'mt-6 flex animate-rise items-center gap-3 rounded-3xl border border-accent/50 bg-accent/12 p-3 pl-4',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Salon ou partie laissés en plan : on y retourne en un geste. */
function ResumeCard() {
  const navigate = useNavigate()
  const live = useRoom((state) => state.code)
  const match = useLocal((state) => state.match)
  const [room, setRoom] = useState(resumableRoom)
  const [local, setLocal] = useState(savedLocal)

  const code = live ?? room?.code
  const game = match?.data.game ?? local?.game
  if (!code && !game) return null

  return (
    <>
      {code && (
        <Row>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Salon {code}</span>
            <span className="block text-base text-ink-2">Il t’attend toujours.</span>
          </span>
          <Button size="sm" block={false} onClick={() => navigate('/salon')}>
            Revenir
          </Button>
          <IconButton
            label="Quitter le salon"
            className="-ml-2"
            onClick={() => {
              if (live) leaveRoom()
              else forgetRoom()
              setRoom(null)
            }}
          >
            <X className="size-5" />
          </IconButton>
        </Row>
      )}
      {game && (
        <Row>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{GAMES[game].name}</span>
            <span className="block text-base text-ink-2">Partie en pause sur ce téléphone.</span>
          </span>
          <Button size="sm" block={false} onClick={() => navigate('/partie')}>
            Reprendre
          </Button>
          <IconButton
            label="Abandonner la partie"
            className="-ml-2"
            onClick={() => {
              stopLocal()
              setLocal(null)
            }}
          >
            <X className="size-5" />
          </IconButton>
        </Row>
      )}
    </>
  )
}

function RosterLink() {
  const count = useRoster((state) => state.players.length)
  return (
    <ButtonLink to="/joueurs" tone="glass" className="mt-3 mb-2 justify-start! px-4!">
      <Users className="size-5.5" />
      <span className="flex-1 text-left">Mes joueurs</span>
      {count > 0 && <span className="text-ink-2">{count}</span>}
      <ChevronRight className="size-5 text-ink-3" />
    </ButtonLink>
  )
}

/** Proposition d'installation, adaptée à l'appareil et masquable. */
function InstallCard() {
  const { prompt, installed } = useInstall()
  const [hidden, setHidden] = useState(() => load<boolean>('installation-masquee') ?? false)
  const ios = isIos()
  if (installed || hidden || (!prompt && !ios)) return null

  return (
    <div className="glass relative mt-6 rounded-3xl p-4 pr-13">
      <h2 className="font-bold">Garde PartyGames sous la main</h2>
      {ios ? (
        <p className="mt-1 text-base text-ink-2">
          Dans Safari, touche <Share className="size-4.5 mx-0.5 inline -translate-y-0.5 text-ink" />
          <strong className="text-ink"> Partager</strong>, puis
          <strong className="text-ink"> Sur l’écran d’accueil</strong>.
        </p>
      ) : (
        <>
          <p className="mt-1 text-base text-ink-2">L’application s’ouvre alors même sans réseau.</p>
          <Button size="sm" block={false} className="mt-3" icon={<Download className="size-4.75" />} onClick={() => void install()}>
            Installer
          </Button>
        </>
      )}
      <IconButton
        label="Masquer"
        className="absolute top-1 right-1"
        onClick={() => {
          save('installation-masquee', true)
          setHidden(true)
        }}
      >
        <X className="size-5" />
      </IconButton>
    </div>
  )
}

function SettingsSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  const { muted, haptics, toggleMuted, toggleHaptics } = useSettings()
  return (
    <Sheet open={open} onClose={onClose} title="Réglages">
      <Fields>
        <Toggle label="Sons" checked={!muted} onChange={toggleMuted} />
        <Toggle
          label="Vibrations"
          hint={canVibrate ? undefined : 'Ce navigateur ne sait pas faire vibrer le téléphone.'}
          checked={haptics}
          onChange={toggleHaptics}
        />
      </Fields>
      <p className="mt-4 px-1 text-[0.9375rem] text-ink-3">
        Aucun compte, aucun serveur de jeu : les joueurs et les réglages restent sur ce téléphone.
      </p>
      <Version />
    </Sheet>
  )
}

/** De quoi comprendre, sur une simple capture, pourquoi un écran s'affiche mal. */
function Version() {
  const [screen] = useState(measureScreen)
  return (
    <p className="mt-3 px-1 text-xs text-ink-3">
      Version {__VERSION__}
      <br />
      {screen}
    </p>
  )
}
