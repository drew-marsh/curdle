import { loadPatternTable } from './pattern-io'
import { type Hurdle } from '../src/shared/hurdle/hurdle'
import { buildPatternTable, patternOf } from '../src/shared/hurdle/pattern'
import {
  answerWords,
  candidatesFor,
  type Guess,
  guessWords,
} from '../src/shared/rules'
import { makeSolver } from '../src/shared/solver'

const patternTable = loadPatternTable()

// prints a text table: columns padded to a width, the first left aligned and
// the rest right. returns a function that prints one row
function table(columns: [header: string, width: number][]) {
  const line = (cells: (string | number)[]) =>
    console.log(
      cells
        .map((cell, i) =>
          i === 0
            ? String(cell).padEnd(columns[i][1])
            : String(cell).padStart(columns[i][1])
        )
        .join('  ')
    )
  line(columns.map(([header]) => header))
  return line
}

const timeSince = (start: number) =>
  `${((performance.now() - start) / 1000).toFixed(2)}s`
// node visits, then the sets computed for the first time: the real work
const nodeCounts = ({ nodeVisits, computed }: Hurdle) => [
  nodeVisits.guess.toLocaleString(),
  nodeVisits.set.toLocaleString(),
  computed.trap.toLocaleString(),
  computed.separable.toLocaleString(),
  computed.splittable.toLocaleString(),
]

// building the table: every 10th guess against every answer, a tenth of the
// full table spread across the whole guess list. the median of several builds
const tableGuessWords = guessWords.filter((_, g) => g % 10 === 0)
const buildTimes = Array.from({ length: 5 }, () => {
  const start = performance.now()
  buildPatternTable(tableGuessWords, answerWords)
  return performance.now() - start
}).sort((a, b) => a - b)
console.log()
table([
  ['pattern table', 13],
  ['guesses', 7],
  ['answers', 7],
  ['patterns', 9],
  ['time', 8],
])([
  'build',
  tableGuessWords.length,
  answerWords.length,
  (tableGuessWords.length * answerWords.length).toLocaleString(),
  `${(buildTimes[2] / 1000).toFixed(3)}s`,
])

// the first response is precomputed, so each case times the second guess.
// OLATE then PIRNS is fast. HOUSE then ADIEU, and GHOST then AUDIO, leave
// sets needing 4 more guesses, so they are slow and slower. XVIII leaves the
// biggest pool of any first guess, and QAJAQ leaves over half of it: the
// largest sets to search
const cases: [first: string, second: string][] = [
  ['OLATE', 'PIRNS'],
  ['HOUSE', 'ADIEU'],
  ['GHOST', 'AUDIO'],
  ['XVIII', 'QAJAQ'],
]

console.log()
const caseRow = table([
  ['guesses', 11],
  ['answers', 7],
  ['pattern', 7],
  ['left', 4],
  ['needed', 6],
  ['time', 8],
  ['guess nodes', 12],
  ['set nodes', 12],
  ['trap', 5],
  ['separable', 9],
  ['splittable', 10],
])
for (const [first, second] of cases) {
  // a fresh solver per case, so no case starts from another's memo
  const { solve, hurdle } = makeSolver(patternTable)
  const previous: Guess[] = [
    { word: first, pattern: solve('hurdle', first, []) },
  ]
  const answers = candidatesFor(previous)
  const start = performance.now()
  const response = solve('hurdle', second, previous)
  const seconds = timeSince(start)
  // counted before guessesNeeded adds its own visits and computed sets. the
  // memo makes it quick
  const nodes = nodeCounts(hurdle)
  const left = candidatesFor([...previous, { word: second, pattern: response }])
  const needed = hurdle.guessesNeeded(left.map(hurdle.answerId))
  caseRow([
    `${first}/${second}`,
    answers.length,
    patternOf(second, left[0]),
    left.length,
    needed,
    seconds,
    ...nodes,
  ])
}
