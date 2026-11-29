import { describe, expect, it } from 'vitest'
import { solve } from '../../src/app/solver-client'
import { decodePattern } from '../../src/shared/hurdle/pattern'
import { hurdleFirstResponse } from '../../src/shared/hurdle-first-response'
import { wordlePattern } from '../../src/shared/rules'

// there is no Worker here, so these pass only if answered on the main thread
describe('solveInBackground', () => {
  it('answers curdle without the worker', async () => {
    const pattern = await solve('curdle', 'CRANE', [])
    expect(pattern).toHaveLength(5)
  })

  it("answers hurdle's first move from the precomputed table", async () => {
    expect(await solve('hurdle', 'CRANE', [])).toEqual(
      decodePattern(hurdleFirstResponse.CRANE)
    )
  })

  it('rejects invalid guesses', async () => {
    const previous = [
      { word: 'CRANE', pattern: wordlePattern('CRANE', 'SLOTH') },
    ]
    await expect(solve('curdle', 'XXXXX', previous)).rejects.toThrow()
  })
})
