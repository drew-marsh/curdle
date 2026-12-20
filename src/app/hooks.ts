import { useEffect, useState } from 'react'
import { Guess, isLetter, Letter, makesValidWord } from '../shared/rules'
import type { Strategy } from '../shared/solver'
import { type Solve, solve as solveWithClient } from './solver-client'

// set with VITE_DEFAULT_STRATEGY when running dev or build
const defaultStrategy: Strategy =
  import.meta.env.VITE_DEFAULT_STRATEGY ?? 'curdle'

export function useGame(solve: Solve = solveWithClient) {
  const [strategy, setStrategy] = useState<Strategy>(defaultStrategy)
  // each strategy has its own board, kept while the other is shown
  const boards: Record<Strategy, Board> = {
    curdle: useBoard('curdle', solve),
    hurdle: useBoard('hurdle', solve),
  }

  function toggleStrategy() {
    setStrategy(strategy === 'curdle' ? 'hurdle' : 'curdle')
  }

  return { ...boards[strategy], strategy, toggleStrategy }
}

export type Game = ReturnType<typeof useGame>

type Board = ReturnType<typeof useBoard>

function useBoard(strategy: Strategy, solve: Solve) {
  const { entry, addLetter, removeLetter, clearEntry } = useEntry()
  const { guesses, addGuess, undoGuess, redoGuess, clearGuesses } = useGuesses()
  const [thinking, setThinking] = useState(false)
  const win = !!guesses.at(-1)?.pattern.every(color => color === 'green')

  async function submitEntry() {
    if (!makesValidWord(entry)) {
      return
    }
    setThinking(true)
    try {
      addGuess({ word: entry, pattern: await solve(strategy, entry, guesses) })
      clearEntry()
    } catch (error) {
      // keep the entry so the player can try again
      console.error(error)
    } finally {
      setThinking(false)
    }
  }

  function undo() {
    if (entry.length > 0) {
      clearEntry()
      return
    }
    undoGuess()
  }

  function redo() {
    if (entry.length > 0) {
      return
    }
    redoGuess()
  }

  // an action that does nothing while thinking
  function idle<Args extends unknown[], Result>(
    action: (...args: Args) => Result
  ) {
    return (...args: Args) => {
      if (!thinking) return action(...args)
    }
  }

  return {
    entry,
    guesses,
    win,
    thinking,
    reset: idle(clearGuesses),
    addLetter: idle(addLetter),
    removeLetter: idle(removeLetter),
    submitEntry: idle(submitEntry),
    undo: idle(undo),
    redo: idle(redo),
  }
}

function sameGuess(a: Guess, b: Guess | undefined) {
  return a.word === b?.word && a.pattern.join() === b.pattern.join()
}

function useGuesses() {
  const [guesses, setGuesses] = useState<Guess[]>([])
  const [undone, setUndone] = useState<Guess[]>([])

  function addGuess(guess: Guess) {
    setGuesses([...guesses, guess])
    if (sameGuess(guess, undone.at(-1))) {
      setUndone(undone.slice(0, -1))
      return
    }
    setUndone([])
  }

  function undoGuess() {
    const last = guesses.at(-1)
    if (!last) {
      return
    }
    setGuesses(guesses.slice(0, -1))
    setUndone([...undone, last])
  }

  function redoGuess() {
    const last = undone.at(-1)
    if (!last) {
      return
    }
    addGuess(last)
  }

  function clearGuesses() {
    setGuesses([])
  }

  return {
    guesses,
    addGuess,
    undoGuess,
    redoGuess,
    clearGuesses,
  }
}

function useEntry() {
  const [entry, setEntry] = useState('')
  function addLetter(letter: Letter) {
    if (entry.length < 5) setEntry(entry + letter)
  }

  function removeLetter() {
    setEntry(entry.slice(0, -1))
  }

  function clearEntry() {
    setEntry('')
  }

  return { entry, addLetter, removeLetter, clearEntry }
}

export function useKeyDownListener(game: Game) {
  function handleKeydown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey) {
      return
    }

    getKeyHandler(game)(e.key)
  }

  useEffect(() => {
    document.addEventListener('keydown', handleKeydown)
    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  })
}

export function getKeyHandler(game: Game) {
  const { win, reset, addLetter, removeLetter, submitEntry, undo, redo } = game
  return function (key: string) {
    if (key === 'Enter' && win) {
      reset()
    }
    if (key === 'ArrowLeft') {
      undo()
    }
    if (win) {
      return
    }
    const keyUpper = key.toUpperCase()
    if (isLetter(keyUpper)) {
      addLetter(keyUpper)
    }
    if (key === 'Backspace') {
      removeLetter()
    }
    if (key === 'Enter') {
      submitEntry()
    }
    if (key === 'ArrowRight') {
      redo()
    }
  }
}
