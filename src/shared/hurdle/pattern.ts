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

// a letter as a number: a to z, either case, are 1 to 26
const letterAt = (word: string, i: number) => word.charCodeAt(i) & 31

/**
 * Where each letter sits in each answer, as a mask of positions
 * e.g. anwer = 'BOBBY' & letter = 'B'
 * index: a * 32 + l
 * value: 0b10110
 *
 */
function letterPositions(answerWords: string[]): Uint8Array {
  const positions = new Uint8Array(answerWords.length * 32)
  answerWords.forEach((answer, a) => {
    for (let i = 0; i < 5; i++) {
      positions[a * 32 + letterAt(answer, i)] |= 1 << i
    }
  })
  return positions
}

// the component of a pattern contributed by a given color mask.
// pattern = yellow part + green part
function patternPartsByMask(color: number): Uint8Array {
  const patterns = new Uint8Array(32)
  for (let mask = 0; mask < 32; mask++) {
    for (let i = 0; i < 5; i++) {
      if (mask & (1 << i)) patterns[mask] += color * Math.pow(3, i)
    }
  }
  return patterns
}
const greenPatternParts = patternPartsByMask(GREEN)
const yellowPatternParts = patternPartsByMask(YELLOW)

// a guess position claims a yellow answer position
// (first unused)
// bit if available
// 0 if already green
// 0 if none available
function claimYellow(
  positions: number,
  taken: number,
  posIsGreen: number
): number {
  const freeSpots = positions & ~taken & (posIsGreen - 1)
  // only lowest bit of free (first yellow)
  return freeSpots & -freeSpots
}
// 1 when a guess position claimed an answer position, else 0
const isClaimed = (position: number) => -position >>> 31

/**
 * patternOf for every guess and answer.
 * approach:
 * - prebuild array of answer letter positions
 * - for each guess/answer combo:
 * - determine position of each guess letter in answer
 * - find color mask of greens
 * - let guess letters claim yellow spots in order
 * - build color mask of yellows
 * - calculate pattern from yellow & green color masks
 */
export function buildPatternTable(
  guessWords: string[],
  answerWords: string[]
): PatternTable {
  const guessCount = guessWords.length
  const answerCount = answerWords.length
  const patternTable: PatternTable = new Uint8Array(
    new ArrayBuffer(guessCount * answerCount)
  )
  const ansLetterPos = letterPositions(answerWords)
  for (let g = 0; g < guessCount; g++) {
    // e.g. guess: BOBBY
    // 1 14 1 1 24
    const guess = guessWords[g]
    const gl0 = letterAt(guess, 0)
    const gl1 = letterAt(guess, 1)
    const gl2 = letterAt(guess, 2)
    const gl3 = letterAt(guess, 3)
    const gl4 = letterAt(guess, 4)
    const patternRow = g * answerCount
    for (let a = 0; a < answerCount; a++) {
      // where the guess's letter at each position sits in the answer
      // e.g. answer: ABBEY
      // 0b00110
      // 0b00000
      // 0b00110
      // 0b00110
      // 0b10000
      const ansRow = a * 32
      const pgl0 = ansLetterPos[ansRow + gl0]
      const pgl1 = ansLetterPos[ansRow + gl1]
      const pgl2 = ansLetterPos[ansRow + gl2]
      const pgl3 = ansLetterPos[ansRow + gl3]
      const pgl4 = ansLetterPos[ansRow + gl4]
      // e.g. 0b10100
      const greens =
        (pgl0 & 1) | (pgl1 & 2) | (pgl2 & 4) | (pgl3 & 8) | (pgl4 & 16)
      let taken = greens
      // e.g 0b00001, 0b00000, 0b00000, 0b0000, 0b00000
      const yc0 = claimYellow(pgl0, taken, greens & 1)
      taken |= yc0
      const yc1 = claimYellow(pgl1, taken, (greens >> 1) & 1)
      taken |= yc1
      const yc2 = claimYellow(pgl2, taken, (greens >> 2) & 1)
      taken |= yc2
      const yc3 = claimYellow(pgl3, taken, (greens >> 3) & 1)
      taken |= yc3
      const yc4 = claimYellow(pgl4, taken, (greens >> 4) & 1)
      // e.g. 0b00001
      const yellows =
        isClaimed(yc0) |
        (isClaimed(yc1) << 1) |
        (isClaimed(yc2) << 2) |
        (isClaimed(yc3) << 3) |
        (isClaimed(yc4) << 4)
      // compute pattern from color masks
      patternTable[patternRow + a] =
        greenPatternParts[greens] + yellowPatternParts[yellows]
    }
  }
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
