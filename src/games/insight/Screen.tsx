import { useEffect } from 'react'
import type { ScreenProps } from '@/games/types'
import { Answer } from './Answer'
import { End } from './End'
import type { InsightAction, InsightView } from './engine'
import { keepMoments } from './journal'
import { Judge } from './Judge'
import { Match } from './Match'
import { Reveal } from './Reveal'
import { momentsOf } from './souvenir'
import { Table } from './Table'

export function Screen(props: ScreenProps<InsightView, InsightAction>) {
  const { view, me, mode, match, players } = props
  // Ce qui vient d'être révélé, gardé sur ce téléphone pour la carte souvenir.
  useEffect(() => {
    keepMoments(match, momentsOf(view, players.length, mode === 'local'))
  }, [match, view, players.length, mode])
  // Une question ne laisse rien traîner sur la suivante.
  const key = `${view.round}:${view.index}`
  if (view.phase === 'fin') return <End {...props} />
  if (view.phase === 'revele') return <Reveal key={key} {...props} />
  if (mode === 'local' && me === null) return <Table key={`${key}:${view.phase}`} {...props} />
  if (view.phase === 'devine') return <Match key={key} {...props} />
  if (view.phase === 'juge') return <Judge key={key} {...props} />
  return <Answer key={key} {...props} />
}
