// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  Game,
  getKeyHandler,
  useGame,
  useKeyDownListener,
} from '../../src/app/hooks'
import { type Solve } from '../../src/app/solver-client'
import { Letter, wordlePattern } from '../../src/shared/rules'

// answers as if CRANE were the answer, in either mode, so no pattern table
// is ever built
const fakeSolve: Solve = async (_strategy, guess) =>
  wordlePattern(guess, 'CRANE')

function setup(solve: Solve = fakeSolve) {
  const { result } = renderHook(() => useGame(solve))
  const type = (word: string) => {
    for (const letter of word) {
      act(() => result.current.addLetter(letter as Letter))
    }
  }
  const submit = () =>
    act(async () => {
      await result.current.submitEntry()
    })
  const guess = async (word: string) => {
    type(word)
    await submit()
  }
  const guessWords = () => result.current.guesses.map(g => g.word)
  return { result, type, submit, guess, guessWords }
}

describe('useGame', () => {
  it('starts empty', () => {
    const { result } = setup()
    expect(result.current.entry).toBe('')
    expect(result.current.guesses).toEqual([])
    expect(result.current.win).toBe(false)
    expect(result.current.strategy).toBe('curdle')
  })

  describe('entry', () => {
    it('adds letters up to five', () => {
      const { result, type } = setup()
      type('CRANES')
      expect(result.current.entry).toBe('CRANE')
    })

    it('removes the last letter', () => {
      const { result, type } = setup()
      type('CRA')
      act(() => result.current.removeLetter())
      expect(result.current.entry).toBe('CR')
    })

    it('does nothing when removing from an empty entry', () => {
      const { result } = setup()
      act(() => result.current.removeLetter())
      expect(result.current.entry).toBe('')
    })
  })

  describe('submitEntry', () => {
    it('ignores invalid words', async () => {
      const { result, guess } = setup()
      await guess('XXXXX')
      expect(result.current.guesses).toEqual([])
      expect(result.current.entry).toBe('XXXXX')
    })

    it('ignores incomplete entries', async () => {
      const { result, guess } = setup()
      await guess('CRAN')
      expect(result.current.guesses).toEqual([])
    })

    it('adds a colored guess and clears the entry', async () => {
      const { result, guess, guessWords } = setup()
      await guess('CRANE')
      expect(guessWords()).toEqual(['CRANE'])
      expect(result.current.guesses[0].pattern).toHaveLength(5)
      expect(result.current.entry).toBe('')
    })
  })

  describe('undo / redo', () => {
    it('undo clears a non-empty entry before removing guesses', async () => {
      const { result, guess, type, guessWords } = setup()
      await guess('CRANE')
      type('SL')
      act(() => result.current.undo())
      expect(result.current.entry).toBe('')
      expect(guessWords()).toEqual(['CRANE'])
    })

    it('undo removes the last guess and redo restores it', async () => {
      const { result, guess, guessWords } = setup()
      await guess('CRANE')
      await guess('SLOTH')
      const before = result.current.guesses

      act(() => result.current.undo())
      expect(guessWords()).toEqual(['CRANE'])

      act(() => result.current.redo())
      expect(result.current.guesses).toEqual(before)
    })

    it('undo with no guesses does nothing', () => {
      const { result } = setup()
      act(() => result.current.undo())
      expect(result.current.guesses).toEqual([])
    })

    it('redo does nothing while an entry is being typed', async () => {
      const { result, guess, type, guessWords } = setup()
      await guess('CRANE')
      act(() => result.current.undo())
      type('S')
      act(() => result.current.redo())
      expect(guessWords()).toEqual([])
    })

    it('a different new guess clears the redo stack', async () => {
      const { result, guess, guessWords } = setup()
      await guess('CRANE')
      act(() => result.current.undo())
      await guess('SLOTH')
      act(() => result.current.redo())
      expect(guessWords()).toEqual(['SLOTH'])
    })

    it('toggling the strategy clears the redo stack', async () => {
      const { result, guess, guessWords } = setup()
      await guess('CRANE')
      act(() => result.current.undo())
      act(() => result.current.toggleStrategy())
      expect(result.current.strategy).toBe('hurdle')
      act(() => result.current.redo())
      expect(guessWords()).toEqual([])
    })

    it('cannot toggle the strategy mid-game', async () => {
      const { result, guess } = setup()
      expect(result.current.canToggleStrategy).toBe(true)
      await guess('CRANE')
      expect(result.current.canToggleStrategy).toBe(false)
      act(() => result.current.toggleStrategy())
      expect(result.current.strategy).toBe('curdle')
    })
  })

  describe('strategy', () => {
    it('solves with the chosen strategy', async () => {
      const solve = vi.fn(fakeSolve)
      const curdle = setup(solve)
      await curdle.guess('CRANE')
      expect(solve).toHaveBeenLastCalledWith('curdle', 'CRANE', [])

      const hurdle = setup(solve)
      act(() => hurdle.result.current.toggleStrategy())
      await hurdle.guess('CRANE')
      expect(solve).toHaveBeenLastCalledWith('hurdle', 'CRANE', [])
    })
  })

  describe('thinking', () => {
    // a solver that answers only when told to
    function slowSolve() {
      let answer = () => {}
      const solve: Solve = (strategy, guess, previous) =>
        new Promise(resolve => {
          answer = () => resolve(fakeSolve(strategy, guess, previous))
        })
      return { solve, answer: () => answer() }
    }

    it('ignores input until the pattern arrives', async () => {
      const { solve, answer } = slowSolve()
      const { result, type, guessWords } = setup(solve)
      type('SLOTH')
      let submitted!: Promise<void>
      act(() => {
        submitted = result.current.submitEntry() ?? Promise.resolve()
      })
      expect(result.current.thinking).toBe(true)
      expect(result.current.canToggleStrategy).toBe(false)

      act(() => result.current.removeLetter())
      act(() => result.current.undo())
      act(() => result.current.toggleStrategy())
      expect(result.current.entry).toBe('SLOTH')
      expect(result.current.strategy).toBe('curdle')

      await act(async () => {
        answer()
        await submitted
      })
      expect(result.current.thinking).toBe(false)
      expect(guessWords()).toEqual(['SLOTH'])
      expect(result.current.entry).toBe('')
    })

    it('keeps the entry when the solver fails', async () => {
      const failing: Solve = async () => {
        throw new Error('no pattern')
      }
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { result, guess } = setup(failing)
      await guess('SLOTH')
      expect(result.current.guesses).toEqual([])
      expect(result.current.entry).toBe('SLOTH')
      expect(result.current.thinking).toBe(false)
      error.mockRestore()
    })
  })

  it('reset clears guesses', async () => {
    const { result, guess } = setup()
    await guess('CRANE')
    act(() => result.current.reset())
    expect(result.current.guesses).toEqual([])
  })
})

function fakeGame(overrides: Partial<Game> = {}): Game {
  return {
    entry: '',
    guesses: [],
    win: false,
    strategy: 'curdle',
    canToggleStrategy: true,
    thinking: false,
    reset: vi.fn(),
    toggleStrategy: vi.fn(),
    addLetter: vi.fn(),
    removeLetter: vi.fn(),
    submitEntry: vi.fn(),
    undo: vi.fn(),
    redo: vi.fn(),
    ...overrides,
  }
}

describe('getKeyHandler', () => {
  it('adds letters, uppercasing them', () => {
    const game = fakeGame()
    getKeyHandler(game)('a')
    getKeyHandler(game)('B')
    expect(game.addLetter).toHaveBeenNthCalledWith(1, 'A')
    expect(game.addLetter).toHaveBeenNthCalledWith(2, 'B')
  })

  it('ignores other keys', () => {
    const game = fakeGame()
    getKeyHandler(game)('1')
    getKeyHandler(game)('Shift')
    expect(game.addLetter).not.toHaveBeenCalled()
  })

  it('maps special keys to actions', () => {
    const game = fakeGame()
    const handle = getKeyHandler(game)
    handle('Backspace')
    handle('Enter')
    handle('ArrowLeft')
    handle('ArrowRight')
    expect(game.removeLetter).toHaveBeenCalledOnce()
    expect(game.submitEntry).toHaveBeenCalledOnce()
    expect(game.undo).toHaveBeenCalledOnce()
    expect(game.redo).toHaveBeenCalledOnce()
  })

  it('Enter resets instead of submitting after a win', () => {
    const game = fakeGame({ win: true })
    getKeyHandler(game)('Enter')
    expect(game.reset).toHaveBeenCalledOnce()
    expect(game.submitEntry).not.toHaveBeenCalled()
  })
})

describe('useKeyDownListener', () => {
  const press = (key: string, init: KeyboardEventInit = {}) =>
    document.dispatchEvent(new KeyboardEvent('keydown', { key, ...init }))

  it('handles document keydown events', () => {
    const game = fakeGame()
    renderHook(() => useKeyDownListener(game))
    press('a')
    expect(game.addLetter).toHaveBeenCalledWith('A')
  })

  it('ignores keys with ctrl or alt held', () => {
    const game = fakeGame()
    renderHook(() => useKeyDownListener(game))
    press('a', { ctrlKey: true })
    press('a', { altKey: true })
    expect(game.addLetter).not.toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const game = fakeGame()
    const { unmount } = renderHook(() => useKeyDownListener(game))
    unmount()
    press('a')
    expect(game.addLetter).not.toHaveBeenCalled()
  })
})
