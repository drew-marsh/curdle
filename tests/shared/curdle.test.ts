import { describe, expect, it } from 'vitest'
import { choosePattern } from '../../src/shared/curdle'
import { wordlePattern } from '../../src/shared/rules'

describe('choosePattern', () => {
  it('colors against the only possible answer', () => {
    expect(choosePattern('SLATE', ['CRANE'])).toEqual(
      wordlePattern('SLATE', 'CRANE')
    )
    expect(choosePattern('CRANE', ['CRANE'])).toEqual(Array(5).fill('green'))
  })

  it('colors duplicate letters like wordle', () => {
    expect(choosePattern('BOBBY', ['ABBEY'])).toEqual(
      wordlePattern('BOBBY', 'ABBEY')
    )
  })

  it('picks the pattern shared by the most candidates', () => {
    // SLATE and PLATE color CRANE the same way; SLOTH differs
    expect(choosePattern('CRANE', ['SLATE', 'SLOTH', 'PLATE'])).toEqual(
      wordlePattern('CRANE', 'SLATE')
    )
  })

  it('avoids a win when tied with another pattern', () => {
    expect(choosePattern('CRANE', ['CRANE', 'SLOTH'])).toEqual(
      wordlePattern('CRANE', 'SLOTH')
    )
  })

  it('throws when there are no candidates', () => {
    expect(() => choosePattern('SLATE', [])).toThrow()
  })
})
