import { LogOut, Menu, Square, WifiOff } from 'lucide-react'
import { Component, useState, type ReactNode } from 'react'
import type { GameInfo } from '@/games/registry'
import { Button, IconButton } from './Button'
import { Rules } from './GameParts'
import { SectionTitle, Spinner, Stage } from './layout'
import { Sheet } from './Sheet'

/** Un écran de jeu qui plante ne doit pas emporter toute la soirée. */
export class GameBoundary extends Component<
  { onLeave(): void; children: ReactNode },
  { crashed: boolean }
> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <Stage
        center
        footer={
          <>
            <Button onClick={() => this.setState({ crashed: false })}>Réafficher la partie</Button>
            <Button tone="ghost" onClick={this.props.onLeave}>
              Quitter
            </Button>
          </>
        }
      >
        <h1 className="text-center text-2xl font-bold">Cet écran s’est emmêlé</h1>
        <p className="mt-2 text-center text-ink-2">La partie, elle, est toujours en mémoire.</p>
      </Stage>
    )
  }
}

/** Attente du chargement d'un jeu, avec une issue si le réseau manque. */
export function GameLoading({ failed, retry }: { failed: boolean; retry(): void }) {
  if (!failed) return <Spinner label="Chargement du jeu…" />
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center text-ink-2">
      <WifiOff className="size-9" />
      <p>Le jeu n’a pas pu être téléchargé. Vérifie ta connexion.</p>
      <Button size="sm" block={false} onClick={retry}>
        Réessayer
      </Button>
    </div>
  )
}

interface MenuProps {
  game: GameInfo
  /** Retour au choix du jeu, réservé à l'animateur. */
  onStop?: () => void
  onLeave(): void
  leaveLabel: string
  /** Invitation au salon, affichée en tête. */
  children?: ReactNode
}

/** Menu de partie : règles, arrêt et départ. */
export function GameMenu({ game, onStop, onLeave, leaveLabel, children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <IconButton label="Menu de la partie" onClick={() => setOpen(true)}>
        <Menu />
      </IconButton>
      <Sheet
        open={open}
        onClose={close}
        title={game.name}
        footer={
          <>
            {onStop && (
              <Button
                tone="glass"
                icon={<Square className="size-4.75" />}
                onClick={() => {
                  close()
                  onStop()
                }}
              >
                Arrêter et changer de jeu
              </Button>
            )}
            <Button
              tone="ghost"
              className="text-bad!"
              icon={<LogOut className="size-5" />}
              onClick={() => {
                close()
                onLeave()
              }}
            >
              {leaveLabel}
            </Button>
          </>
        }
      >
        {children}
        <SectionTitle>Règles</SectionTitle>
        <Rules game={game} />
      </Sheet>
    </>
  )
}
