import { describe, expect, it } from 'vitest'
import {
  answerWords,
  candidatesFor,
  isLetter,
  makesValidWord,
  wordlePattern,
} from '../../src/shared/rules'

describe('isLetter', () => {
  it('accepts uppercase A-Z', () => {
    expect(isLetter('A')).toBe(true)
    expect(isLetter('Z')).toBe(true)
  })

  it('rejects lowercase, multi-char and non-letters', () => {
    expect(isLetter('a')).toBe(false)
    expect(isLetter('AB')).toBe(false)
    expect(isLetter('1')).toBe(false)
    expect(isLetter('Enter')).toBe(false)
  })
})

describe('makesValidWord', () => {
  it('accepts words in the guess list', () => {
    expect(makesValidWord('SPAIN')).toBe(true)
  })

  it('rejects non-words and incomplete entries', () => {
    expect(makesValidWord('XXXXX')).toBe(false)
    expect(makesValidWord('CRAN')).toBe(false)
  })
})

describe('wordlePattern', () => {
  it('colors an exact match all green', () => {
    expect(wordlePattern('CRANE', 'CRANE')).toEqual(Array(5).fill('green'))
  })

  it('colors letters not in the answer grey', () => {
    expect(wordlePattern('CRANE', 'SLOTH')).toEqual(Array(5).fill('grey'))
  })

  it('colors misplaced letters yellow', () => {
    expect(wordlePattern('LEAST', 'SLATE')).toEqual([
      'yellow',
      'yellow',
      'green',
      'yellow',
      'yellow',
    ])
  })

  it('only marks as many repeats as the answer contains', () => {
    // ABIDE has one E, so only the first E in SPEED is yellow
    expect(wordlePattern('SPEED', 'ABIDE')).toEqual([
      'grey',
      'grey',
      'yellow',
      'grey',
      'yellow',
    ])
  })

  it('gives greens priority over earlier yellows', () => {
    // CRANE's only E is matched green at the end, so the earlier Es are grey
    expect(wordlePattern('EERIE', 'CRANE')).toEqual([
      'grey',
      'grey',
      'yellow',
      'grey',
      'green',
    ])
  })

  it('handles repeats in both guess and answer', () => {
    // ABBEY has two Bs: one green, one left for a yellow
    expect(wordlePattern('BOBBY', 'ABBEY')).toEqual([
      'yellow',
      'grey',
      'green',
      'grey',
      'green',
    ])
  })
})

describe('candidatesFor', () => {
  // pattern as if the answer were CRANE
  const guessed = (word: string) => ({
    word,
    pattern: wordlePattern(word, 'CRANE'),
  })

  it('starts from the full answer list', () => {
    expect(candidatesFor([])).toEqual(answerWords)
  })

  it('keeps only answers that fit every guess', () => {
    const guesses = [guessed('SLATE'), guessed('CRONY')]
    const candidates = candidatesFor(guesses)
    expect(candidates).toContain('CRANE')
    expect(candidates.length).toBeLessThan(answerWords.length)
    for (const answer of candidates) {
      for (const { word, pattern } of guesses) {
        expect(wordlePattern(word, answer)).toEqual(pattern)
      }
    }
  })

  it('narrows to the answer once it is guessed', () => {
    expect(candidatesFor([guessed('SLATE'), guessed('CRANE')])).toEqual([
      'CRANE',
    ])
  })

  it('throws when no answer fits', () => {
    const green = wordlePattern('CRANE', 'CRANE')
    expect(() =>
      candidatesFor([
        { word: 'CRANE', pattern: green },
        { word: 'SLATE', pattern: green },
      ])
    ).toThrow()
  })
})
