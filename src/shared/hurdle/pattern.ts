import type { Color, Pattern } from '../rules'

const GREY = 0
const YELLOW = 1
const GREEN = 2

export const PATTERNS = 243
export const ALL_GREEN = 242

// wordlePattern, encoded as a number: digit i is position i's color
export function patternOf(guess: string, answer: string): number {
  const digits: number[] = Array(5).fill(GREY)
  const unmatched: string[] = []
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) digits[i] = GREEN
    else unmatched.push(answer[i])
  }
  for (let i = 0; i < 5; i++) {
    if (digits[i] === GREEN) continue
    const j = unmatched.indexOf(guess[i])
    if (j !== -1) {
      digits[i] = YELLOW
      unmatched.splice(j, 1)
    }
  }
  let pattern = 0
  for (let i = 0; i < 5; i++) {
    pattern += digits[i] * Math.pow(3, i)
  }
  return pattern
}

/**
 * usage:
 *
 * ```ts
 * const row = g * answerCount
 * const pattern = patternTable[row + a]
 * ```
 *
 * The pattern for every guess against every answer, one byte each.
 *
 * Guess-major: guess id `g` and answer id `a` are at `g * answerCount + a`, so
 * a guess's patterns against all answers sit together in one row.
 *
 * Length is `guessCount * answerCount`. Values are 0 to `ALL_GREEN`.
 */
export type PatternTable = Uint8Array

export function buildPatternTable(
  guessWords: string[],
  answerWords: string[]
): PatternTable {
  const guessCount = guessWords.length
  const answerCount = answerWords.length
  const patternTable: PatternTable = new Uint8Array(
    new ArrayBuffer(guessCount * answerCount)
  )
  guessWords.forEach((guess, g) => {
    answerWords.forEach((answer, a) => {
      patternTable[g * answerCount + a] = patternOf(guess, answer)
    })
  })
  return patternTable
}

const digitColors: Record<number, Color> = {
  [GREY]: 'grey',
  [YELLOW]: 'yellow',
  [GREEN]: 'green',
}

// the wordle pattern a number encodes: position i is digit i
export function decodePattern(pattern: number): Pattern {
  const colors: Pattern = []
  for (let i = 0; i < 5; i++) {
    colors.push(digitColors[pattern % 3])
    pattern = Math.floor(pattern / 3)
  }
  return colors
}
