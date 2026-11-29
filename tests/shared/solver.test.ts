import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadPatternTable, patternTablePath } from '../../scripts/pattern-io'
import { choosePattern } from '../../src/shared/curdle'
import { makeHurdle } from '../../src/shared/hurdle/hurdle'
import {
  ALL_GREEN,
  decodePattern,
  patternOf,
} from '../../src/shared/hurdle/pattern'
import { hurdleFirstResponse } from '../../src/shared/hurdle-first-response'
import { makeSolver } from '../../src/shared/solver'
import {
  answerWords,
  type Guess,
  guessWords,
  wordlePattern,
} from '../../src/shared/rules'

// the hurdle tests load the saved pattern table, or build it if it isn't
// saved, which takes seconds
const SLOW = 60_000
const patternTable = existsSync(patternTablePath)
  ? loadPatternTable()
  : undefined

// the answers consistent with every guess's pattern
function consistentAnswers(guesses: Guess[]) {
  return answerWords.filter(answer =>
    guesses.every(
      ({ word, pattern }) =>
        wordlePattern(word, answer).join() === pattern.join()
    )
  )
}

describe('decodePattern', () => {
  it('maps the extremes', () => {
    expect(decodePattern(0)).toEqual(Array(5).fill('grey'))
    expect(decodePattern(ALL_GREEN)).toEqual(Array(5).fill('green'))
  })

  it('agrees with wordlePattern', () => {
    for (const [guess, answer] of [
      ['LEAST', 'SLATE'],
      ['SPEED', 'ABIDE'],
      ['EERIE', 'CRANE'],
      ['BOBBY', 'ABBEY'],
      ['CRANE', 'CRANE'],
    ]) {
      expect(decodePattern(patternOf(guess, answer))).toEqual(
        wordlePattern(guess, answer)
      )
    }
  })
})

describe('solve', () => {
  // one solver for the file, so the pattern table is built at most once
  const { solve } = makeSolver(patternTable)

  it('rejects words that are not valid guesses', () => {
    expect(() => solve('curdle', 'XXXXX', [])).toThrow()
    const grey = wordlePattern('XXXXX', 'CRANE')
    expect(() =>
      solve('hurdle', 'CRANE', [{ word: 'XXXXX', pattern: grey }])
    ).toThrow()
  })

  it('rejects a pattern that no answer fits', () => {
    const green = wordlePattern('CRANE', 'CRANE')
    const previous = [
      { word: 'CRANE', pattern: green },
      { word: 'SLATE', pattern: green },
    ]
    expect(() => solve('curdle', 'CRANE', previous)).toThrow()
  })

  it('only considers candidates that fit the previous patterns', () => {
    // SLOTH all grey rules out every answer with S, L, O, T or H
    const previous = [
      { word: 'SLOTH', pattern: wordlePattern('SLOTH', 'CRANE') },
    ]
    const candidates = consistentAnswers(previous)
    expect(solve('curdle', 'CRANE', previous)).toEqual(
      choosePattern('CRANE', candidates)
    )
  })

  it('curdle always leaves a candidate consistent with every pattern', () => {
    // deterministic pseudo-random guesses
    let seed = 1
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }

    for (let game = 0; game < 10; game++) {
      const guesses: Guess[] = []
      for (let turn = 0; turn < 6; turn++) {
        const word = guessWords[Math.floor(random() * guessWords.length)]
        guesses.push({ word, pattern: solve('curdle', word, guesses) })
        expect(consistentAnswers(guesses).length).toBeGreaterThan(0)
      }
    }
  })

  it('hurdle answers a first guess from the precomputed table', () => {
    expect(solve('hurdle', 'CRANE', [])).toEqual(
      decodePattern(hurdleFirstResponse.CRANE)
    )
  })

  it('curdle and hurdle can differ on the first guess', () => {
    // hurdle leaves CRYNE 190 answers rather than the largest group of 272
    expect(solve('hurdle', 'CRYNE', [])).not.toEqual(
      solve('curdle', 'CRYNE', [])
    )
  })

  it(
    'the precomputed first response matches a live search',
    () => {
      const hurdle = makeHurdle(guessWords, answerWords, patternTable)
      expect(hurdle.choosePattern('RAISE', answerWords)).toBe(
        hurdleFirstResponse.RAISE
      )
    },
    SLOW
  )

  it(
    'hurdle searches later guesses, leaving answers consistent',
    () => {
      const words = ['RAISE', 'CLOUT', 'NYMPH']
      const guesses: Guess[] = []
      for (const word of words) {
        guesses.push({ word, pattern: solve('hurdle', word, guesses) })
        expect(consistentAnswers(guesses).length).toBeGreaterThan(0)
      }
    },
    SLOW
  )

  it.each(['curdle', 'hurdle'] as const)(
    '%s gives the only possible pattern to a guess that cannot split',
    strategy => {
      // repeating a guess can't split the answers it already narrowed to
      const first = solve(strategy, 'RAISE', [])
      const previous = [{ word: 'RAISE', pattern: first }]
      expect(solve(strategy, 'RAISE', previous)).toEqual(first)
    },
    SLOW
  )
})
