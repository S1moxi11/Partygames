import { BookOpen, Crown, LogOut, Pencil, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Player } from '@/core/engine'
import { asPlayer } from '@/core/players'
import { countProblem } from '@/games/count'
import { GAME_LIST, GAMES } from '@/games/registry'
import { useGame } from '@/games/useGame'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import type { MemberView, Snapshot } from '@/net/protocol'
import { useConfig } from '@/store/configs'
import { useProfile } from '@/store/players'
import {
  changeProfile,
  kick,
  resetRoomScores,
  roomScores,
  selectGame,
  startGame,
  useRoom,
} from '@/store/room'
import { toast } from '@/store/toast'
import { Avatar } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { GameLoading } from '@/ui/GameFrame'
import { GameBadges, GameCard, GameGrid, Rules } from '@/ui/GameParts'
import { Panes, SectionTitle, Stage, TopBar, useAccent } from '@/ui/layout'
import { GameIcon } from '@/ui/neon'
import { ProfileForm } from '@/ui/ProfileForm'
import { Sheet } from '@/ui/Sheet'
import { Invite } from './Invite'
import { LinkBanner } from './LinkBanner'
import { Linking } from './Linking'

interface Props {
  snapshot: Snapshot
  host: boolean
  onLeave(): void
}

/** Salon entre deux parties : on s'y retrouve et on choisit le jeu. */
export function Lobby({ snapshot, host, onLeave }: Props) {
  const { code, members, selected, you, hostId } = snapshot
  const opening = useRoom((state) => state.status === 'ouverture')
  const game = selected ? GAMES[selected] : null
  useAccent(game?.accent)

  const players = useMemo<Player[]>(
    () =>
      members
        .filter((member) => member.online)
        .map(asPlayer),
    [members],
  )
  const { module, failed, retry } = useGame(selected)
  const [config, setConfig] = useConfig(selected, module, players, 'online')
  const [sheet, setSheet] = useState<'jeux' | 'regles' | 'profil' | 'quitter' | null>(null)
  const [target, setTarget] = useState<MemberView | null>(null)
  const close = () => setSheet(null)

  const waiting = players.length < 2 ? 'Fais scanner le QR code aux autres' : 'Choisis un jeu'
  const problem = selected
    ? (countProblem(selected, players.length) ?? module?.problem?.(config, players, 'online') ?? null)
    : waiting

  const pickGame = (
    <GameGrid>
      {GAME_LIST.filter((item) => item.modes.includes('online')).map((item) => (
        <GameCard
          key={item.id}
          game={item}
          blocked={countProblem(item.id, players.length)}
          onPick={() => {
            selectGame(item.id)
            close()
          }}
        />
      ))}
    </GameGrid>
  )

  return (
    <div data-wide className="flex h-full animate-fade flex-col">
      <TopBar
        left={
          <IconButton label="Quitter le salon" onClick={() => setSheet('quitter')}>
            <LogOut className="size-5.5 rotate-180" />
          </IconButton>
        }
        title="Salon"
      />
      <LinkBanner />
      <Stage
        footer={
          host ? (
            <>
              {problem && !opening && <p className="text-center text-warn">{problem}</p>}
              <Button
                size="lg"
                disabled={!module || problem !== null || opening}
                onClick={() => {
                  if (!selected) return
                  play('go')
                  startGame(selected, config).catch(() => toast('La partie n’a pas pu démarrer'))
                }}
              >
                Lancer la partie
              </Button>
            </>
          ) : (
            <p className="py-3 text-center text-ink-2">
              {game ? 'L’hôte lance la partie quand tout le monde est là.' : 'L’hôte choisit un jeu…'}
            </p>
          )
        }
      >
        <Panes>
          <section>
            {opening ? (
              <Linking
                label="Ouverture du salon…"
                slow="Le serveur qui met les téléphones en relation ne répond pas. Vérifie ta connexion, l’essai suivant est automatique."
              />
            ) : (
              <Invite code={code} />
            )}

            <SectionTitle aside={`${players.length} présent${players.length > 1 ? 's' : ''}`}>
              Autour de la table
            </SectionTitle>
            <ul className="flex flex-wrap gap-2">
              {members.map((member) => (
                <li key={member.id} className="max-w-full">
                  <Member
                    member={member}
                    mine={member.id === you}
                    crown={member.id === hostId}
                    onTap={
                      member.id === you
                        ? () => setSheet('profil')
                        : host
                          ? () => setTarget(member)
                          : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
          <section>
            {game ? (
              <>
                <SectionTitle
                  aside={
                    host && (
                      <button
                        type="button"
                        className="min-h-12 px-2 font-semibold text-ink"
                        onClick={() => setSheet('jeux')}
                      >
                        Changer
                      </button>
                    )
                  }
                >
                  Au programme
                </SectionTitle>
                <div className="glass flex items-center gap-3 rounded-[1.75rem] p-3.5">
                  <GameIcon game={game.id} className="size-20 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl leading-tight font-bold">{game.name}</h3>
                    <GameBadges game={game} className="mt-2" />
                  </div>
                  <IconButton label="Règles" className="self-start" onClick={() => setSheet('regles')}>
                    <BookOpen className="size-5.5" />
                  </IconButton>
                </div>
                {host && (
                  <>
                    <SectionTitle>Réglages</SectionTitle>
                    {module && config !== null ? (
                      <module.Settings config={config} onChange={setConfig} players={players} mode="online" />
                    ) : (
                      <GameLoading failed={failed} retry={retry} />
                    )}
                    <ScoreReset key={game.id} game={game.id} />
                  </>
                )}
              </>
            ) : (
              host && (
                <>
                  <SectionTitle>À quoi on joue ?</SectionTitle>
                  {pickGame}
                </>
              )
            )}
          </section>
        </Panes>
      </Stage>

      <Sheet open={sheet === 'jeux'} onClose={close} title="À quoi on joue ?">
        {pickGame}
      </Sheet>
      <Sheet open={sheet === 'regles' && game !== null} onClose={close} title={game?.name ?? ''}>
        {game && <Rules game={game} />}
      </Sheet>
      <Sheet
        open={sheet === 'profil'}
        onClose={close}
        title="Ton profil"
        footer={<Button onClick={close}>C’est bon</Button>}
      >
        <ProfileEditor members={members} you={you} onSubmit={close} />
      </Sheet>
      <Sheet
        open={sheet === 'quitter'}
        onClose={close}
        title={host ? 'Fermer le salon ?' : 'Quitter le salon ?'}
        footer={
          <>
            <Button tone="bad" onClick={onLeave}>
              {host ? 'Fermer pour tout le monde' : 'Quitter'}
            </Button>
            <Button tone="ghost" onClick={close}>
              Rester
            </Button>
          </>
        }
      >
        <p className="text-ink-2">
          {host
            ? 'La partie tourne sur ton téléphone : sans lui, le salon s’arrête et les scores sont perdus.'
            : 'Ta place se libère. Tu pourras revenir avec le même code.'}
        </p>
      </Sheet>
      <Sheet
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target?.name ?? ''}
        footer={
          <Button
            tone="bad"
            icon={<UserX className="size-5" />}
            onClick={() => {
              if (target) kick(target.id)
              setTarget(null)
            }}
          >
            Retirer du salon
          </Button>
        }
      >
        <p className="text-ink-2">Cette personne ne pourra plus revenir dans ce salon.</p>
      </Sheet>
    </div>
  )
}

interface MemberProps {
  member: MemberView
  mine: boolean
  crown: boolean
  onTap?: () => void
}

function Member({ member, mine, crown, onTap }: MemberProps) {
  return (
    <button
      type="button"
      disabled={!onTap}
      className={cx(
        'flex min-h-13 max-w-full animate-pop items-center gap-2.5 rounded-full bg-white/8 py-1.5 pr-4 pl-1.5 text-left',
        mine && 'ring-1 ring-white/35',
      )}
      onClick={() => {
        play('tap')
        buzz('tap')
        onTap?.()
      }}
    >
      <Avatar player={member} size="sm" dim={!member.online} />
      <span className={cx('truncate font-semibold', !member.online && 'text-ink-3')}>
        {member.name}
      </span>
      {crown && <Crown className="size-4.25 shrink-0 text-warn" aria-label="Hôte" />}
      {mine && <Pencil className="size-4 shrink-0 text-ink-3" aria-label="Modifier" />}
      {!member.online && <span className="shrink-0 text-sm text-ink-3">absent</span>}
    </button>
  )
}

function ProfileEditor({
  members,
  you,
  onSubmit,
}: {
  members: MemberView[]
  you: string
  onSubmit(): void
}) {
  const profile = useProfile((state) => state.profile)
  const [camera, setCamera] = useState(false)
  // L'hôte a pu changer l'avatar ou la couleur à l'arrivée, s'ils étaient pris.
  const mine = members.find((member) => member.id === you) ?? profile
  return (
    <ProfileForm
      value={{ ...profile, avatar: mine.avatar, color: mine.color }}
      onChange={(patch) => changeProfile({ ...profile, ...patch })}
      onSubmit={onSubmit}
      taken={members.filter((member) => member.id !== you)}
      camera={camera}
      onCamera={setCamera}
    />
  )
}

function ScoreReset({ game }: { game: NonNullable<Snapshot['selected']> }) {
  const [scored, setScored] = useState(() =>
    Object.values(roomScores(game)).some((score) => score > 0),
  )
  if (!scored) return null
  return (
    <Button
      tone="ghost"
      size="sm"
      className="mt-4"
      onClick={() => {
        resetRoomScores(game)
        setScored(false)
        toast('Scores remis à zéro')
      }}
    >
      Remettre les scores à zéro
    </Button>
  )
}
