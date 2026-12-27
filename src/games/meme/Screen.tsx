import type { ScreenProps } from '@/games/types'
import { Create } from './Create'
import type { MemeAction, MemeView } from './engine'
import { End, Round } from './Results'
import { Vote } from './Vote'

export function Screen(props: ScreenProps<MemeView, MemeAction>) {
  const { phase, round, turn, template } = props.view
  const key = `${round}:${turn}:${template}`
  switch (phase) {
    case 'creation':
      return <Create key={key} {...props} />
    case 'vote':
      return <Vote {...props} />
    case 'podium':
      return <Round key={key} {...props} />
    case 'fin':
      return <End {...props} />
  }
}
