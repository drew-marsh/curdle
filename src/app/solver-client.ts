// the app's way to ask for a pattern. curdle, and hurdle's precomputed first
// moves, need no pattern table, so they're answered here at once. the rest of
// hurdle goes to the web worker, which may still be building the table
import type { Guess, Pattern } from '../shared/rules'
import {
  makeSolver,
  type SolveReply,
  type SolveRequest,
  type Strategy,
} from '../shared/solver'

export type Solve = (
  strategy: Strategy,
  guess: string,
  previousGuesses: Guess[]
) => Promise<Pattern>

const { solve: solveHere } = makeSolver()

type Pending = {
  resolve: (pattern: Pattern) => void
  reject: (error: Error) => void
}
const pending = new Map<number, Pending>()
let nextId = 0
let worker: Worker | undefined

function createWorker(): Worker {
  const created = new Worker(
    new URL('../worker/solver.worker.ts', import.meta.url),
    { type: 'module' }
  )
  created.onmessage = ({ data }: MessageEvent<SolveReply>) => {
    const request = pending.get(data.id)
    pending.delete(data.id)
    if ('error' in data) request?.reject(new Error(data.error))
    else request?.resolve(data.pattern)
  }
  created.onerror = event => {
    for (const { reject } of pending.values()) reject(new Error(event.message))
    pending.clear()
  }
  return created
}

// the one worker, created on first use
function getWorker(): Worker {
  worker ??= createWorker()
  return worker
}

// starts the pattern table build early so hurdle's later guesses
// don't wait for it. calling it again does nothing
export function prepareSolver(): void {
  getWorker()
}

export const solve: Solve = async (strategy, guess, previousGuesses) => {
  if (strategy === 'curdle' || previousGuesses.length === 0) {
    return solveHere(strategy, guess, previousGuesses)
  }
  const request: SolveRequest = {
    id: nextId++,
    strategy,
    guess,
    previousGuesses,
  }
  return new Promise((resolve, reject) => {
    pending.set(request.id, { resolve, reject })
    getWorker().postMessage(request)
  })
}
