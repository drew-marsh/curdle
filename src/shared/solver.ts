// one entry point for every strategy: the pattern the adversary gives a guess.
// the client owns the game: it passes in the guesses so far, each with the
// pattern it was given, and the solver keeps no game state between calls
import { choosePattern as curdle } from './curdle'
import { makeHurdle, type Hurdle } from './hurdle/hurdle'
import { type PatternTable, decodePattern } from './hurdle/pattern'
import { hurdleFirstResponse } from './hurdle-first-response'
import {
  answerWords,
  candidatesFor,
  type Pattern,
  type Guess,
  guessWords,
  makesValidWord,
  type Respond,
} from './rules'

export type Strategy = 'curdle' | 'hurdle'

// each solver has its own hurdle, built on first use: the pattern table takes
// seconds. node scripts pass the table saved on disk
export function makeSolver(patternTable?: PatternTable) {
  let hurdle: Hurdle | undefined
  const getHurdle = () =>
    (hurdle ??= makeHurdle(guessWords, answerWords, patternTable))
  const strategies: Record<Strategy, Respond> = {
    curdle,
    hurdle: (guess, candidates) => getHurdle().respond(guess, candidates),
  }

  function solve(
    strategy: Strategy,
    guess: string,
    previousGuesses: Guess[]
  ): Pattern {
    for (const word of [...previousGuesses.map(({ word }) => word), guess]) {
      if (!makesValidWord(word)) throw new Error(`not a valid guess: ${word}`)
    }
    // hurdle's first moves are precomputed
    if (strategy === 'hurdle' && previousGuesses.length === 0) {
      return decodePattern(hurdleFirstResponse[guess])
    }
    return strategies[strategy](guess, candidatesFor(previousGuesses))
  }

  return {
    solve,
    // builds hurdle, and its pattern table, ahead of its first search
    prepareHurdle() {
      getHurdle()
    },
    get hurdle() {
      return getHurdle()
    },
  }
}

// messages between the app and the solver's web worker
export type SolveRequest = {
  id: number
  strategy: Strategy
  guess: string
  previousGuesses: Guess[]
}
export type SolveReply =
  | { id: number; pattern: Pattern }
  | { id: number; error: string }
