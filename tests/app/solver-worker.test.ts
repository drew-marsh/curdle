// gives node a Worker that runs the worker file on this thread, so requests
// past hurdle's first move go through the real worker and back. kept apart
// from solver-client.test, which checks what's answered without a worker
import '@vitest/web-worker'
import { describe, expect, it, vi } from 'vitest'
import { solve } from '../../src/app/solver-client'
import { type Pattern, wordlePattern } from '../../src/shared/rules'

// no real solver gives this for SLOTH after CRANE, so it shows the stub answered
const STUB_PATTERN: Pattern = Array(5).fill('yellow')

// the worker shares this file's mocks. this tests the messaging, not the
// solver, so the worker gets a stub instead of building a pattern table
vi.mock('../../src/shared/solver', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/shared/solver')>()),
  makeSolver: () => ({
    prepareHurdle() {},
    solve(_strategy: string, guess: string) {
      if (guess === 'XXXXX') throw new Error('not a valid guess: XXXXX')
      return STUB_PATTERN
    },
  }),
}))

describe('solver worker', () => {
  const previous = [{ word: 'CRANE', pattern: wordlePattern('CRANE', 'SLOTH') }]

  it('answers hurdle past the first move', async () => {
    expect(await solve('hurdle', 'SLOTH', previous)).toEqual(STUB_PATTERN)
  })

  it("passes back the worker's errors", async () => {
    await expect(solve('hurdle', 'XXXXX', previous)).rejects.toThrow(
      'not a valid guess: XXXXX'
    )
  })
})
