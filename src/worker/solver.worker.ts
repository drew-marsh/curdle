// runs hurdle's search off the main thread. the app starts this worker as
// soon as it loads, so the pattern table is building while the player makes
// their first guess, which needs no table
import {
  makeSolver,
  type SolveReply,
  type SolveRequest,
} from '../shared/solver'

const solver = makeSolver()
// requests that arrive while the table builds wait in the queue
solver.prepareHurdle()

// on self, not a bare onmessage, which @vitest/web-worker doesn't support
self.onmessage = ({ data }: MessageEvent<SolveRequest>) => {
  const { id, strategy, guess, previousGuesses } = data
  let reply: SolveReply
  try {
    reply = { id, pattern: solver.solve(strategy, guess, previousGuesses) }
  } catch (error) {
    reply = { id, error: String(error) }
  }
  postMessage(reply)
}
