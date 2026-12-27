import type { ScreenProps } from '@/games/types'
import { Announce } from './Announce'
import { Choose } from './Choose'
import type { CocoAction, CocoView } from './engine'
import { Read } from './Read'
import { End, Verdict } from './Results'

export function Screen(props: ScreenProps<CocoView, CocoAction>) {
  const { phase, round, turn, blue } = props.view
  const key = `${round}:${turn}`
  switch (phase) {
    case 'annonce':
      return <Announce key={key} {...props} />
    case 'choix':
      return <Choose key={`${key}:${blue}`} {...props} />
    case 'lecture':
      return <Read key={key} {...props} />
    case 'verdict':
      return <Verdict key={key} {...props} />
    case 'fin':
      return <End {...props} />
  }
}
