import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { answerWords, guessWords } from '../src/shared/rules'
import {
  buildPatternTable,
  type PatternTable,
} from '../src/shared/hurdle/pattern'

export const patternTablePath = new URL(
  '../data/pattern-table.bin',
  import.meta.url
)

// builds the table for the full guess and answer lists and writes it to path
export function savePatternTable(path: URL = patternTablePath): PatternTable {
  const patternTable = buildPatternTable(guessWords, answerWords)
  mkdirSync(new URL('.', path), { recursive: true })
  writeFileSync(path, patternTable)
  return patternTable
}

// the saved table covers the full guess and answer lists
export function loadPatternTable(
  path: URL | string = patternTablePath
): PatternTable {
  const buffer = readFileSync(path)
  const expected = guessWords.length * answerWords.length
  if (buffer.byteLength !== expected) {
    throw new Error(
      `pattern table at ${path} has ${buffer.byteLength} bytes, expected ${expected}; rerun save-pattern-table`
    )
  }
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
}
