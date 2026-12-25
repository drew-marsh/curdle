import type { Strategy } from '../shared/solver'

type GameInfo = {
  // the title's first letter. the header spells out the rest, which both share
  initial: string
  // what the player is doing
  verb: string
  // the fewest guesses it can be won in
  fewestGuesses: number
}

// what differs between the games, besides the strategy itself
export const games: Record<Strategy, GameInfo> = {
  curdle: { initial: 'C', verb: 'Curdling', fewestGuesses: 4 },
  hurdle: { initial: 'H', verb: 'Hurdling', fewestGuesses: 5 },
}
