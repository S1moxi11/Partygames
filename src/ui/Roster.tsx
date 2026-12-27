import { Camera, Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { hasFace, NAME_MAX, type Profile } from '@/core/players'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { keepPhoto } from '@/store/photos'
import { ROSTER_MAX, useRoster, type RosterPlayer } from '@/store/players'
import { Avatar } from './Avatar'
import { Button, IconButton } from './Button'
import { ProfileForm } from './ProfileForm'
import { SelfieSheet } from './Selfie'
import { Sheet } from './Sheet'

/** Liste des joueurs du téléphone : on ajoute, on coche les présents, on range. */
export function Roster() {
  const { players, add, toggle } = useRoster()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [shooting, setShooting] = useState(false)
  const faceless = players.filter((player) => player.active && !hasFace(player)).length
  const full = players.length >= ROSTER_MAX

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim() || full) return
          play('join')
          buzz('tap')
          add(name)
          setName('')
        }}
      >
        <input
          type="text"
          value={name}
          maxLength={NAME_MAX}
          disabled={full}
          placeholder={full ? 'Liste complète' : 'Ajouter un prénom'}
          aria-label="Ajouter un joueur"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="done"
          className="h-14 min-w-0 flex-1 rounded-2xl border border-white/15 bg-black/30 px-4 text-lg font-semibold placeholder:font-medium placeholder:text-ink-3 focus:border-accent focus:outline-none"
          onChange={(event) => setName(event.target.value)}
        />
        <button
          type="submit"
          aria-label="Ajouter"
          disabled={!name.trim() || full}
          className="btn-fill grid size-14 shrink-0 place-items-center rounded-2xl transition-transform [--fill:var(--accent)] active:scale-90"
        >
          <Plus strokeWidth={3} />
        </button>
      </form>

      <ul className="mt-3 flex flex-col gap-2">
        {players.map((player) => (
          <li
            key={player.id}
            className="flex min-h-15 animate-rise items-center rounded-2xl bg-white/7 pr-1"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={player.active}
              aria-label={`${player.name} joue`}
              className="flex min-h-15 min-w-0 flex-1 items-center gap-3 px-3 text-left"
              onClick={() => {
                play('tap')
                buzz('tap')
                toggle(player.id)
              }}
            >
              <span
                className={cx(
                  'grid size-7 shrink-0 place-items-center rounded-lg border-2 transition-colors',
                  player.active ? 'border-accent bg-accent text-night' : 'border-white/25',
                )}
              >
                {player.active && <Check className="size-4.5" strokeWidth={3.5} />}
              </span>
              <Avatar player={player} size="sm" dim={!player.active} />
              <span className={cx('truncate text-lg font-semibold', !player.active && 'text-ink-3')}>
                {player.name}
              </span>
            </button>
            <IconButton label={`Modifier ${player.name}`} onClick={() => setEditing(player.id)}>
              <Pencil className="size-4.75" />
            </IconButton>
          </li>
        ))}
      </ul>

      {faceless > 0 && (
        <Button
          tone="glass"
          className="mt-3"
          icon={<Camera className="size-5.25" />}
          onClick={() => setShooting(true)}
        >
          {faceless > 1 ? `Prendre les ${faceless} selfies` : 'Prendre le selfie'}
        </Button>
      )}

      <EditSheet player={players.find(({ id }) => id === editing)} onClose={() => setEditing(null)} />
      <RosterSelfies open={shooting} onClose={() => setShooting(false)} />
    </div>
  )
}

/** Fait passer devant la caméra, l'un après l'autre, les présents encore sans visage. */
export function RosterSelfies({ open, onClose }: { open: boolean; onClose(): void }) {
  const { players, update } = useRoster()
  const queue = players.filter((player) => player.active && !hasFace(player))
  const sitter = queue[0]
  const settle = (photo: string | null) => {
    if (!sitter) return
    update(sitter.id, { photo })
    if (queue.length === 1) onClose()
  }
  return (
    <SelfieSheet
      open={open && sitter !== undefined}
      onClose={onClose}
      title={`Selfie de ${sitter?.name ?? ''}`}
      onPhoto={(data) => settle(keepPhoto(data))}
      onAvatar={() => settle(null)}
      queue={{
        left: queue.length,
        onSkipAll() {
          for (const { id } of queue) update(id, { photo: null })
          onClose()
        },
      }}
    />
  )
}

function EditSheet({ player, onClose }: { player: RosterPlayer | undefined; onClose(): void }) {
  // Garde le dernier joueur affiché pendant que le panneau se referme.
  const [last, setLast] = useState(player)
  if (player && player !== last) setLast(player)
  return (
    <Sheet open={player !== undefined} onClose={onClose} title={last?.name ?? ''}>
      {last && <Editor key={last.id} player={last} onClose={onClose} />}
    </Sheet>
  )
}

function Editor({ player, onClose }: { player: RosterPlayer; onClose(): void }) {
  const { players, update, move, remove } = useRoster()
  const [draft, setDraft] = useState<Profile>(player)
  const [camera, setCamera] = useState(false)
  const index = players.findIndex(({ id }) => id === player.id)

  return (
    <div className="flex flex-col gap-4">
      <ProfileForm
        value={draft}
        onChange={(patch) => {
          setDraft({ ...draft, ...patch })
          update(player.id, patch)
        }}
        onSubmit={onClose}
        camera={camera}
        onCamera={setCamera}
        sitter={player.name}
      />
      <div className="flex items-center gap-2">
        <span className="flex-1 px-1 font-semibold text-ink-2">Place autour de la table</span>
        <IconButton
          label="Avancer d’une place"
          className="bg-white/8"
          disabled={index <= 0}
          onClick={() => move(player.id, -1)}
        >
          <ChevronUp />
        </IconButton>
        <IconButton
          label="Reculer d’une place"
          className="bg-white/8"
          disabled={index >= players.length - 1}
          onClick={() => move(player.id, 1)}
        >
          <ChevronDown />
        </IconButton>
      </div>
      <Button
        tone="ghost"
        className="text-bad!"
        icon={<Trash2 className="size-5" />}
        onClick={() => {
          remove(player.id)
          onClose()
        }}
      >
        Retirer de la liste
      </Button>
    </div>
  )
}
