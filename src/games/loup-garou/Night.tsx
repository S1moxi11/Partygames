import { Moon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Stage, Title } from '@/ui/layout'
import { PlayerPicker, WaitingFor } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { SecretCard } from '@/ui/words'
import { CENTER, type LoupGarouAction, type LoupGarouView, type Role } from './engine'
import { ROLES } from './roles'

type Props = ScreenProps<LoupGarouView, LoupGarouAction>
type Mine = NonNullable<LoupGarouView['mine']>

export function RoleFace({ role, children }: { role: Role; children?: ReactNode }) {
  const { emoji, nom, texte, tone } = ROLES[role]
  return (
    <>
      <span className="text-[5.5rem] leading-none">{emoji}</span>
      <span className={cx('mt-4 text-3xl leading-tight font-extrabold', tone)}>{nom}</span>
      <span className="mt-3 text-ink-2">{children ?? texte}</span>
    </>
  )
}

/** Carte découverte pendant la nuit, posée à côté de son nom. */
function Seen({ label, role }: { label: ReactNode; role: Role }) {
  const { emoji, nom, tone } = ROLES[role]
  return (
    <div className="flex animate-pop items-center gap-4 rounded-3xl border border-accent/50 bg-accent/12 p-4">
      <span className="text-5xl leading-none">{emoji}</span>
      <span className="min-w-0">
        <span className="block text-ink-2">{label}</span>
        <span className={cx('block text-2xl font-extrabold', tone)}>{nom}</span>
      </span>
    </div>
  )
}

/** Les trois cartes du centre, à retourner. */
function CenterCards({ mine, onPick }: { mine: Mine; onPick(index: number): void }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {Array.from({ length: CENTER }, (_, index) => {
        const seen = mine.center.find((card) => card.index === index)
        return (
          <button
            key={index}
            type="button"
            disabled={!seen && mine.peeks === 0}
            aria-label={seen ? ROLES[seen.role].nom : `Carte ${index + 1} du centre`}
            className={cx(
              'flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-3xl border-2 px-1 text-center transition-transform active:scale-95 disabled:opacity-35',
              seen
                ? 'animate-pop border-accent bg-accent/15'
                : 'border-dashed border-white/30 bg-white/5',
            )}
            onClick={() => {
              if (seen) return
              play('flip')
              buzz('reveal')
              onPick(index)
            }}
          >
            {seen ? (
              <>
                <span className="text-4xl leading-none">{ROLES[seen.role].emoji}</span>
                <span className="text-[0.9375rem] leading-tight font-bold">{ROLES[seen.role].nom}</span>
              </>
            ) : (
              <Moon className="text-ink-3" />
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Night(props: Props) {
  const { view, me, players, host, send } = props
  const [ready, setReady] = useState(false)
  const { mine } = view

  if (!mine || mine.asleep) {
    return (
      <Stage center>
        <div className="mb-4 text-center text-7xl">🌙</div>
        <Title sub="Pas un bruit, la nuit n’est pas finie.">Le village dort</Title>
        <WaitingFor
          waiting={view.waiting}
          players={players}
          me={me}
          host={host}
          onForce={() => send({ type: 'force' })}
          label="Encore debout :"
        />
      </Stage>
    )
  }
  if (!ready) {
    return (
      <SecretCard game="loup-garou" confirm="La nuit tombe" onSeen={() => setReady(true)}>
        <RoleFace role={mine.role} />
      </SecretCard>
    )
  }
  return <Power {...props} mine={mine} />
}

/** Ce que chaque rôle fait de sa nuit. Tout le monde a quelque chose à lire. */
function Power({ view, mine, me, players, send }: Props & { mine: Mine }) {
  const [target, setTarget] = useState<string | null>(null)
  const others = players.filter((player) => player.id !== me)
  useCue('nuit', () => {
    if (mine.role === 'loup') play('howl')
  })
  const sleep = (
    <Button size="lg" icon={<Moon />} onClick={() => send({ type: 'dormir' })}>
      Se rendormir
    </Button>
  )
  const peek = (index: number) => send({ type: 'centre', index })

  if (mine.role === 'loup') {
    const alone = mine.pack.length === 0
    return (
      <Stage center footer={sleep}>
        <Title
          sub={
            alone
              ? 'Aucun autre loup autour de la table. En consolation, regarde une carte du centre.'
              : 'Retiens bien ces visages, et couvrez-vous demain.'
          }
        >
          {alone ? 'Loup solitaire' : 'Ta meute'}
        </Title>
        {alone ? (
          <CenterCards mine={mine} onPick={peek} />
        ) : (
          <div className="flex flex-wrap justify-center gap-5">
            {mine.pack.map((id) => (
              <div key={id} className="flex animate-pop flex-col items-center gap-2">
                <Avatar player={findPlayer(players, id)} size="xl" />
                <span className="text-xl font-bold">{findPlayer(players, id).name}</span>
              </div>
            ))}
          </div>
        )}
      </Stage>
    )
  }

  if (mine.role === 'voyante') {
    const used = mine.spied !== null || mine.center.length > 0
    return (
      <Stage footer={sleep}>
        <Title sub="Touche une personne, ou deux cartes du centre.">Que veux-tu voir ?</Title>
        <CenterCards mine={mine} onPick={peek} />
        <div className="my-4 text-center font-semibold text-ink-3">ou</div>
        {mine.spied ? (
          <Seen label={`Carte de ${findPlayer(players, mine.spied.id).name}`} role={mine.spied.role} />
        ) : (
          <PlayerPicker
            players={others}
            selected={[]}
            disabled={used ? others.map((player) => player.id) : []}
            onPick={(id) => {
              play('flip')
              send({ type: 'espionner', target: id })
            }}
          />
        )}
      </Stage>
    )
  }

  if (mine.role === 'voleur') {
    return (
      <Stage
        center={mine.stole !== null}
        footer={
          <>
            {!mine.stole && (
              <Button
                size="lg"
                disabled={!target}
                sound="flip"
                onClick={() => target && send({ type: 'voler', target })}
              >
                {target ? `Voler la carte de ${findPlayer(players, target).name}` : 'Choisis une personne'}
              </Button>
            )}
            {mine.stole ? (
              sleep
            ) : (
              <Button tone="ghost" onClick={() => send({ type: 'dormir' })}>
                Rester honnête cette nuit
              </Button>
            )}
          </>
        }
      >
        <Title sub={mine.stole ? undefined : 'Tu prends sa carte, et tu lui laisses la tienne.'}>
          {mine.stole ? 'Joli coup' : 'Qui veux-tu voler ?'}
        </Title>
        {mine.stole ? (
          <>
            <Seen
              label={`Volé à ${findPlayer(players, mine.stole.id).name}, tu es maintenant`}
              role={mine.stole.role}
            />
            <p className="mt-4 text-center text-ink-2">
              Tu joues désormais avec ce rôle. {findPlayer(players, mine.stole.id).name} l’ignore.
            </p>
          </>
        ) : (
          <PlayerPicker
            players={others}
            selected={target ? [target] : []}
            onPick={setTarget}
          />
        )}
      </Stage>
    )
  }

  return (
    <Stage center footer={sleep}>
      <div className="mb-5 text-center text-7xl">{ROLES[mine.role].emoji}</div>
      <Title sub={mine.dream}>
        {mine.role === 'insomniaque'
          ? 'Tu dors mal'
          : mine.role === 'tanneur'
            ? 'Demain, fais-toi remarquer'
            : 'Tu dors'}
      </Title>
      {view.deck.includes('voleur') && (
        <p className="text-center text-ink-3">
          Ta carte peut changer pendant la nuit
          {mine.role === 'insomniaque' ? ' : tu le verras au réveil.' : '.'}
        </p>
      )}
    </Stage>
  )
}
