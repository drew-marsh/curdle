import { describe, expect, it } from 'vitest'
import {
  answerWords as allAnswerWords,
  guessWords as allGuessWords,
} from '../../../src/shared/rules'
import { makeBoundsMemo, makeHurdle } from '../../../src/shared/hurdle/hurdle'
import {
  ALL_GREEN,
  buildPatternTable,
  decodePattern,
  patternOf,
} from '../../../src/shared/hurdle/pattern'

const smallGuessWords = ['CRANE', 'SLATE', 'SLOTH', 'PLATE', 'ABBEY', 'BOBBY']
const smallAnswerWords = ['CRANE', 'SLATE', 'SLOTH', 'PLATE', 'ABBEY']
const smallHurdle = makeHurdle(smallGuessWords, smallAnswerWords)

describe('guessId', () => {
  it('finds the first word', () => {
    expect(smallHurdle.guessId('CRANE')).toBe(0)
  })

  it('throws for a word not in the list', () => {
    expect(() => smallHurdle.guessId('RAISE')).toThrow()
  })
})

describe('answerId', () => {
  it('indexes the answer list, not the guess list', () => {
    expect(smallHurdle.answerId('ABBEY')).toBe(4)
    expect(() => smallHurdle.answerId('BOBBY')).toThrow()
  })
})

describe('patternTable', () => {
  it('matches patternOf for every guess and answer', () => {
    for (const guess of smallGuessWords) {
      for (const answer of smallAnswerWords) {
        const g = smallHurdle.guessId(guess)
        const a = smallHurdle.answerId(answer)
        expect(smallHurdle.patternTable[g * smallAnswerWords.length + a]).toBe(
          patternOf(guess, answer)
        )
      }
    }
  })

  // every 50th guess against every answer: repeated letters in all their
  // arrangements, and both lists' full spread of letters
  it('matches patternOf across the word lists', () => {
    const guessWords = allGuessWords.filter((_, g) => g % 50 === 0)
    const expected = new Uint8Array(guessWords.length * allAnswerWords.length)
    guessWords.forEach((guess, g) => {
      allAnswerWords.forEach((answer, a) => {
        expected[g * allAnswerWords.length + a] = patternOf(guess, answer)
      })
    })
    expect(buildPatternTable(guessWords, allAnswerWords)).toEqual(expected)
  })
})

describe('partition', () => {
  it('returns no groups for no answers', () => {
    expect(smallHurdle.partition([], smallHurdle.guessId('CRANE'))).toEqual([])
  })

  it('groups answers that get the same pattern', () => {
    // SLATE and PLATE color CRANE the same way; SLOTH differs
    expect(
      smallHurdle.partition(
        ['SLATE', 'SLOTH', 'PLATE'].map(smallHurdle.answerId),
        smallHurdle.guessId('CRANE')
      )
    ).toEqual([
      {
        pattern: patternOf('CRANE', 'SLATE'),
        candidates: ['SLATE', 'PLATE'].map(smallHurdle.answerId),
      },
      {
        pattern: patternOf('CRANE', 'SLOTH'),
        candidates: [smallHurdle.answerId('SLOTH')],
      },
    ])
  })

  it('gives the guess itself an all-green group', () => {
    const groups = smallHurdle.partition(
      ['SLOTH', 'CRANE'].map(smallHurdle.answerId),
      smallHurdle.guessId('CRANE')
    )
    expect(groups[1]).toEqual({
      pattern: ALL_GREEN,
      candidates: [smallHurdle.answerId('CRANE')],
    })
  })

  it('colors duplicate letters like wordle', () => {
    expect(
      smallHurdle.partition(
        [smallHurdle.answerId('ABBEY')],
        smallHurdle.guessId('BOBBY')
      )
    ).toEqual([
      {
        pattern: patternOf('BOBBY', 'ABBEY'),
        candidates: [smallHurdle.answerId('ABBEY')],
      },
    ])
  })

  describe('on the full answer list', () => {
    // a one-guess table keeps this fast; the full table takes seconds to build
    const full = makeHurdle(['RAISE'], allAnswerWords)
    const allAnswers = allAnswerWords.map((_, index) => index)
    const groups = full.partition(allAnswers, full.guessId('RAISE'))

    it('puts every answer in exactly one group, in order', () => {
      expect(
        groups.flatMap(group => group.candidates).sort((a1, a2) => a1 - a2)
      ).toEqual(allAnswers)
      for (const group of groups) {
        expect(group.candidates).toEqual(
          group.candidates.slice().sort((a1, a2) => a1 - a2)
        )
      }
    })

    it('gives each group a distinct pattern matching its answers', () => {
      const keys = groups.map(group => group.pattern)
      expect(new Set(keys).size).toBe(groups.length)
      for (const { pattern, candidates } of groups) {
        for (const a of candidates) {
          expect(patternOf('RAISE', allAnswerWords[a])).toEqual(pattern)
        }
      }
    })

    it('orders groups by their first answer', () => {
      const firsts = groups.map(group => group.candidates[0])
      expect(firsts).toEqual(firsts.slice().sort((a1, a2) => a1 - a2))
    })
  })
})

describe('order guesses', () => {
  const { answerWords, answerId, guessId } = smallHurdle
  const candidates = answerWords.map(answerId)
  const orderGuesses = (candidates: number[]) => {
    const { guessOrder, kept } = smallHurdle.orderGuesses(candidates, 3)
    return guessOrder.slice(0, kept)
  }
  it('orders by largest bucket size then by guess id', () => {
    const order = orderGuesses(candidates)
    expect(order).toEqual([
      guessId('SLATE'),
      guessId('PLATE'),
      guessId('CRANE'),
      guessId('SLOTH'),
      guessId('ABBEY'),
      guessId('BOBBY'),
    ])
  })

  it('leaves out guesses that do not split the candidates', () => {
    // CRANE, ABBEY and BOBBY color SLATE and PLATE the same way
    const order = orderGuesses(['SLATE', 'PLATE'].map(answerId))
    expect(order).toEqual([
      guessId('SLATE'),
      guessId('SLOTH'),
      guessId('PLATE'),
    ])
  })

  it('leaves out every guess for a single candidate', () => {
    expect(orderGuesses([answerId('CRANE')])).toHaveLength(0)
  })
})

// solvable and splittable try every word in the guess list, so their table
// needs the full guess list. a few answers keep it small
const atch = ['BATCH', 'CATCH', 'HATCH', 'LATCH', 'MATCH', 'PATCH', 'WATCH']
const fullGuessAnswers = ['CRANE', 'SLOTH', 'ABBEY', 'SLATE', 'PLATE', ...atch]
const hurdle = makeHurdle(allGuessWords, fullGuessAnswers)

describe('solvable', () => {
  const isSolvable = (answers: string[], numGuesses: number) =>
    hurdle.solvable(answers.map(hurdle.answerId), numGuesses)

  it('needs at least one guess', () => {
    expect(() => isSolvable(['CRANE'], 0)).throws()
  })

  it('solves a single answer in one guess', () => {
    expect(isSolvable(['CRANE'], 1)).toBe(true)
  })

  it('cannot solve two answers in one guess', () => {
    expect(isSolvable(['SLATE', 'PLATE'], 1)).toBe(false)
  })

  it('solves two answers in two guesses', () => {
    // guess one; if it's wrong, the other is left
    expect(isSolvable(['SLATE', 'PLATE'], 2)).toBe(true)
  })

  it('solves in two when one guess splits every answer apart', () => {
    // CRANE colors CRANE, SLOTH and ABBEY three different ways
    expect(isSolvable(['CRANE', 'SLOTH', 'ABBEY'], 2)).toBe(true)
    expect(isSolvable(['CRANE', 'SLOTH', 'ABBEY'], 1)).toBe(false)
  })

  it('needs three guesses for the _ATCH trap', () => {
    // no guess colors all seven _ATCH words differently, but ABAMP splits
    // them into groups that a second guess can each split apart
    expect(isSolvable(atch, 3)).toBe(true)
    expect(isSolvable(atch, 2)).toBe(false)
  })

  it('remembers a set it could not solve', () => {
    // a fresh instance, so no earlier test has searched these sets
    const fresh = makeHurdle(allGuessWords, atch)
    const candidates = atch.map(fresh.answerId)
    expect(fresh.solvable(candidates, 2)).toBe(false)

    fresh.nodeVisits.set = 0
    expect(fresh.solvable(candidates, 2)).toBe(false)
    expect(fresh.solvable(candidates, 1)).toBe(false)
    expect(fresh.nodeVisits.set).toBe(2)

    expect(fresh.solvable(candidates, 3)).toBe(true)
    expect(fresh.guessesNeeded(candidates)).toBe(3)
  })

  it('remembers a set it solved', () => {
    const fresh = makeHurdle(allGuessWords, atch)
    const candidates = atch.map(fresh.answerId)
    expect(fresh.solvable(candidates, 3)).toBe(true)

    fresh.nodeVisits.set = 0
    expect(fresh.solvable(candidates, 3)).toBe(true)
    expect(fresh.solvable(candidates, 4)).toBe(true)
    expect(fresh.nodeVisits.set).toBe(2)

    expect(fresh.solvable(candidates, 2)).toBe(false)
  })

  it('counts only sets it computes, not memo hits or trivial sets', () => {
    const fresh = makeHurdle(allGuessWords, atch)
    const candidates = atch.map(fresh.answerId)

    // too few guesses, or too few answers, to need the memo
    fresh.solvable(candidates, 1)
    fresh.solvable(candidates.slice(0, 2), 2)
    expect(fresh.computed).toEqual({
      trap: 0,
      separable: 0,
      splittable: 0,
    })

    fresh.solvable(candidates, 2)
    fresh.solvable(candidates, 2)
    expect(fresh.computed).toEqual({
      trap: 0,
      separable: 1,
      splittable: 0,
    })

    fresh.solvable(candidates, 3)
    fresh.solvable(candidates, 3)
    expect(fresh.computed.splittable).toBe(1)
  })

  it('fails a superset of a set it could not separate without scanning', () => {
    const fresh = makeHurdle(allGuessWords, fullGuessAnswers)
    const withAtch = (words: string[]) =>
      [...atch, ...words].map(fresh.answerId).sort((a1, a2) => a1 - a2)

    expect(fresh.solvable(withAtch([]), 2)).toBe(false)
    expect(fresh.computed).toEqual({
      trap: 0,
      separable: 1,
      splittable: 0,
    })

    // not in the memo, but containing _ATCH means no guess separates them
    expect(fresh.solvable(withAtch(['CRANE']), 2)).toBe(false)
    expect(fresh.solvable(withAtch(['SLOTH', 'ABBEY']), 2)).toBe(false)
    expect(fresh.computed).toEqual({
      trap: 2,
      separable: 1,
      splittable: 0,
    })
  })

  it('still separates sets that contain only part of a trap', () => {
    const fresh = makeHurdle(allGuessWords, fullGuessAnswers)
    const ids = (words: string[]) =>
      words.map(fresh.answerId).sort((a1, a2) => a1 - a2)

    expect(fresh.solvable(ids(atch), 2)).toBe(false)
    expect(fresh.solvable(ids(['BATCH', 'CATCH', 'CRANE']), 2)).toBe(true)
    expect(fresh.computed.trap).toBe(0)
  })
})

describe('splittable', () => {
  const isSplittable = (answers: string[], numGuesses: number) =>
    hurdle.splittable(answers.map(hurdle.answerId), numGuesses)

  it('cannot split a single answer', () => {
    // no guess breaks one answer into more than one group. solvable handles
    // single answers before trying to split
    expect(isSplittable(['CRANE'], 2)).toBe(false)
  })

  it('splits two answers in two guesses', () => {
    expect(isSplittable(['SLATE', 'PLATE'], 2)).toBe(true)
  })

  it('splits in two when one guess splits every answer apart', () => {
    expect(isSplittable(['CRANE', 'SLOTH', 'ABBEY'], 2)).toBe(true)
  })

  it('needs three guesses for the _ATCH trap', () => {
    expect(isSplittable(atch, 3)).toBe(true)
    expect(isSplittable(atch, 2)).toBe(false)
  })

  it('agrees with solvable for more than one answer', () => {
    const sets = [
      ['SLATE', 'PLATE'],
      ['CRANE', 'SLOTH', 'ABBEY'],
      ['SLOTH', 'SLATE', 'PLATE'],
      atch,
    ]
    for (const answers of sets) {
      const candidates = answers.map(hurdle.answerId)
      for (const numGuesses of [2, 3]) {
        expect(hurdle.splittable(candidates, numGuesses)).toBe(
          hurdle.solvable(candidates, numGuesses)
        )
      }
    }
  })
})

describe('separable', () => {
  const isSeparable = (answers: string[]) =>
    hurdle.separable(answers.map(hurdle.answerId))

  it('separates a single answer', () => {
    expect(isSeparable(['CRANE'])).toBe(true)
  })

  it('separates two answers', () => {
    // guessing either one gives all green for it and something else for the other
    expect(isSeparable(['SLATE', 'PLATE'])).toBe(true)
  })

  it('separates answers one guess colors all differently', () => {
    expect(isSeparable(['CRANE', 'SLOTH', 'ABBEY'])).toBe(true)
  })

  it('does not separate the _ATCH trap', () => {
    expect(isSeparable(atch)).toBe(false)
  })
})

describe('guessesNeeded', () => {
  const guessesNeeded = (answers: string[]) =>
    hurdle.guessesNeeded(answers.map(hurdle.answerId))

  it('throws for no answers', () => {
    expect(() => guessesNeeded([])).toThrow()
  })

  it('needs one guess for a single answer', () => {
    expect(guessesNeeded(['CRANE'])).toBe(1)
  })

  it('needs two guesses for two answers', () => {
    expect(guessesNeeded(['SLATE', 'PLATE'])).toBe(2)
  })

  it('needs two guesses when one guess splits every answer apart', () => {
    expect(guessesNeeded(['CRANE', 'SLOTH', 'ABBEY'])).toBe(2)
  })

  it('needs three guesses for the _ATCH trap', () => {
    expect(guessesNeeded(atch)).toBe(3)
  })
})

describe('choosePattern', () => {
  const { choosePattern } = hurdle

  it('throws for no answers', () => {
    expect(() => choosePattern('CRANE', [])).toThrow()
  })

  it('gives all green when last answer is guessed', () => {
    expect(choosePattern('CRANE', ['CRANE'])).toBe(ALL_GREEN)
  })

  it('picks the pattern that leaves the most guesses', () => {
    // CRANE lumps SLATE and PLATE together (2 guesses left) and leaves SLOTH
    // alone (1 guess left)
    expect(choosePattern('CRANE', ['SLOTH', 'SLATE', 'PLATE'])).toBe(
      patternOf('CRANE', 'SLATE')
    )
  })

  it('picks the _ATCH group over an easy one', () => {
    // SLOTH colors every _ATCH word the same way, leaving 3 guesses
    expect(choosePattern('SLOTH', ['CRANE', ...atch])).toBe(
      patternOf('SLOTH', 'BATCH')
    )
  })

  it('does not give away the answer when another pattern is as hard', () => {
    // CRANE and SLOTH each leave one answer, but all green ends the game
    expect(choosePattern('CRANE', ['CRANE', 'SLOTH'])).toBe(
      patternOf('CRANE', 'SLOTH')
    )
  })
})

describe('chooseResponse', () => {
  const { chooseResponse } = hurdle

  it('ends the game when the last answer is guessed', () => {
    expect(chooseResponse('CRANE', ['CRANE'])).toEqual({
      pattern: ALL_GREEN,
      guessesLeft: 0,
    })
  })

  it('gives the only pattern to a wrong guess at the last answer', () => {
    expect(chooseResponse('SLOTH', ['CRANE'])).toEqual({
      pattern: patternOf('SLOTH', 'CRANE'),
      guessesLeft: 1,
    })
  })

  it('gives the only pattern to a guess that does not split the answers', () => {
    // SLOTH colors every _ATCH word the same way
    expect(chooseResponse('SLOTH', atch)).toEqual({
      pattern: patternOf('SLOTH', 'BATCH'),
      guessesLeft: 3,
    })
  })
})

describe('respond', () => {
  it('gives the chosen pattern as a wordle pattern', () => {
    expect(hurdle.respond('SLOTH', ['CRANE', ...atch])).toEqual(
      decodePattern(patternOf('SLOTH', 'BATCH'))
    )
    expect(hurdle.respond('CRANE', ['CRANE'])).toEqual(Array(5).fill('green'))
  })
})

describe('makeBoundsMemo', () => {
  // each set is a lone answer id, so set i is [i]
  const remember = (boundsFor: ReturnType<typeof makeBoundsMemo>, i: number) =>
    boundsFor([i]).setSolvableIn(3)
  const remembered = (
    boundsFor: ReturnType<typeof makeBoundsMemo>,
    i: number
  ) => boundsFor([i]).solvableIn(3)

  it('remembers bounds', () => {
    const boundsFor = makeBoundsMemo()
    boundsFor([0, 1]).setSolvableIn(3)
    expect(boundsFor([0, 1]).solvableIn(2)).toBe(false)
    expect(boundsFor([0, 1]).solvableIn(3)).toBe(true)
    expect(boundsFor([0, 1]).solvableIn(4)).toBe(true)
    boundsFor([0, 1]).setUnsolvableIn(2)
    expect(boundsFor([0, 1]).unsolvableIn(2)).toBe(true)
    expect(boundsFor([0, 1]).unsolvableIn(3)).toBe(false)
    expect(boundsFor([0, 2]).solvableIn(3)).toBe(false)
    expect(boundsFor([0, 2]).unsolvableIn(2)).toBe(false)
  })

  it('keeps the previous generation when it rolls over', () => {
    const boundsFor = makeBoundsMemo(2)
    for (const i of [0, 1, 2]) remember(boundsFor, i)
    expect(remembered(boundsFor, 0)).toBe(true)
  })

  it('forgets a set after two rollovers', () => {
    const boundsFor = makeBoundsMemo(2)
    for (const i of [0, 1, 2, 3, 4]) remember(boundsFor, i)
    expect(remembered(boundsFor, 0)).toBe(false)
    expect(remembered(boundsFor, 1)).toBe(false)
    expect(remembered(boundsFor, 2)).toBe(true)
  })

  it('carries a set looked up in the previous generation forward', () => {
    const boundsFor = makeBoundsMemo(2)
    // 0 and 1 roll over when 2 is added
    for (const i of [0, 1, 2]) remember(boundsFor, i)
    // the lookup moves 0 into the current generation, which rolls over when 3
    // is added, dropping 1
    boundsFor([0])
    for (const i of [3, 4]) remember(boundsFor, i)
    expect(remembered(boundsFor, 0)).toBe(true)
    expect(remembered(boundsFor, 1)).toBe(false)
  })
})
