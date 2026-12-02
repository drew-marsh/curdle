import type { Respond } from '../rules'
import {
  ALL_GREEN,
  buildPatternTable,
  type PatternTable,
  PATTERNS,
  decodePattern,
} from './pattern'

export function makeWordIndex(words: string[]): (word: string) => number {
  const wordIndices = new Map<string, number>(
    words.map((word, index) => [word, index])
  )
  function indexOf(word: string) {
    const index = wordIndices.get(word)
    if (index === undefined) {
      throw new Error('word not indexed')
    }
    return index
  }
  return indexOf
}

export type Partition = { pattern: number; candidates: number[] }

/** whether a guess solves its candidates, and if not, a group it can't */
export type GuessResult =
  | { solves: true }
  | { solves: false; unsolvableGroup: number[] }

/** the solvability bounds remembered for one candidate set */
export type SetBounds = {
  unsolvableIn(numGuesses: number): boolean
  solvableIn(numGuesses: number): boolean
  setUnsolvableIn(numGuesses: number): void
  setSolvableIn(numGuesses: number): void
}

/** looks up a candidate set's bounds in a memo */
export type BoundsMemo = (candidates: number[]) => SetBounds

// lower: fewest guesses it might be solved in (unsolvable below it)
// upper: guesses it is known to be solvable in
type Bounds = { lower: number; upper: number }
const MEMO_GENERATION_SIZE = 100_000

// memo of solvability bounds for a candidate set
// prevents recomputing of set solvability
// rolls over to avoid overgrowth
export function makeBoundsMemo(
  generationSize = MEMO_GENERATION_SIZE
): BoundsMemo {
  let current = new Map<string, Bounds>()
  let previous = new Map<string, Bounds>()
  function store(key: string, entry: Bounds) {
    if (current.size >= generationSize) {
      previous = current
      current = new Map()
    }
    current.set(key, entry)
  }
  return function boundsFor(candidates: number[]) {
    const key = candidates.join(',')
    let entry = current.get(key)
    if (!entry) {
      entry = previous.get(key)
      // a set still in use moves to current, so it survives the next rollover
      if (entry) store(key, entry)
    }
    return {
      unsolvableIn(numGuesses: number) {
        return numGuesses < (entry?.lower ?? 0)
      },
      solvableIn(numGuesses: number) {
        return numGuesses >= (entry?.upper ?? Infinity)
      },
      setUnsolvableIn(numGuesses: number) {
        if (entry) entry.lower = numGuesses + 1
        else {
          entry = { lower: numGuesses + 1, upper: Infinity }
          store(key, entry)
        }
      },
      setSolvableIn(numGuesses: number) {
        if (entry) entry.upper = numGuesses
        else {
          entry = { lower: 0, upper: numGuesses }
          store(key, entry)
        }
      },
    }
  }
}

export type Hurdle = ReturnType<typeof makeHurdle>
export function makeHurdle(
  guessWords: string[],
  answerWords: string[],
  patternTable: PatternTable = buildPatternTable(guessWords, answerWords),
  boundsFor: BoundsMemo = makeBoundsMemo()
) {
  const guessCount = guessWords.length
  const answerCount = answerWords.length
  const guessId = makeWordIndex(guessWords)
  const answerId = makeWordIndex(answerWords)

  // guess nodes are guessSolves calls, set nodes are solvable calls
  const nodeVisits = { guess: 0, set: 0 }
  // sets solved for the first time, by the strategy that solved them.
  // set nodes include memo hits and trivial sets, which are cheap; these
  // memo misses are the real work. trap counts early trap detection
  const computed = { trap: 0, separable: 0, splittable: 0 }

  const groupByPattern: (Partition | undefined)[] = new Array(ALL_GREEN + 1)

  function partition(candidates: number[], g: number): Partition[] {
    const groups: Partition[] = []
    const row = g * answerCount
    for (const a of candidates) {
      const pattern = patternTable[row + a]
      const group = groupByPattern[pattern]
      if (group) group.candidates.push(a)
      else {
        const created = { pattern, candidates: [a] }
        groupByPattern[pattern] = created
        groups.push(created)
      }
    }
    for (const { pattern } of groups) groupByPattern[pattern] = undefined
    return groups
  }

  /**
   * the guess solves the remaining candidates in the allotted guesses.
   * when it doesn't, the result has the first group found that can't be
   * solved in the guesses left after it.
   */
  function guessSolves(
    g: number,
    candidates: number[],
    numGuesses: number
  ): GuessResult {
    nodeVisits.guess++
    // redundant at time of writing
    if (numGuesses < 1) {
      throw new Error(`bad state: ${numGuesses}`)
    }

    const subsets = partition(candidates, g)

    // largest first: the hardest subset is the likeliest to fail, so a bad
    // guess is rejected sooner
    subsets.sort((s1, s2) => s2.candidates.length - s1.candidates.length)

    for (const { candidates: group } of subsets) {
      if (!solvable(group, numGuesses - 1)) {
        return { solves: false, unsolvableGroup: group }
      }
    }
    return { solves: true }
  }

  // does the guess give every candidate in the group the same color? then
  // the group stays together, inside one of the guess's groups
  function keepsTogether(g: number, group: number[]): boolean {
    const row = g * answerCount
    const color = patternTable[row + group[0]]
    for (let i = 1; i < group.length; i++) {
      if (patternTable[row + group[i]] !== color) {
        return false
      }
    }
    return true
  }

  let collisionGen = 0
  const collisionStamps = new Array<number>(PATTERNS).fill(0)
  const stampedBy = new Array<number>(PATTERNS).fill(0)

  /**
   * traps: candidate sets that are not separable
   * a set containing one isn't separable either
   * collected by observation during separable
   * used for an early return during solvable
   * trapsByFirst[a] lists the traps whose first member is a
   * map gives each answer its own list. fill([]) alone would share one
   */
  const trapsByFirst = new Array<number[][]>(answerCount)
    .fill([])
    .map((): number[][] => [])
  // answers in the set being checked, during a containsTrap call
  const isTrapMember = new Array<boolean>(answerCount).fill(false)

  /**
   * do the candidates contain a known trap?
   * if so they are unseparable
   */
  function containsTrap(candidates: number[]): boolean {
    isTrapMember.fill(false)
    for (const a of candidates) {
      isTrapMember[a] = true
    }
    for (const a of candidates) {
      for (const trap of trapsByFirst[a]) {
        let contained = true
        for (let i = 1; i < trap.length; i++) {
          if (!isTrapMember[trap[i]]) {
            contained = false
            break
          }
        }
        if (contained) {
          return true
        }
      }
    }
    return false
  }

  // candidate indexes in a colliding pair, during a separable call
  const inTrap = new Array<boolean>(answerCount).fill(false)

  /**
   * is it solvable by separation strategy?
   * only applies when 2 guesses remain
   * is there a guess that splits the candidates into subsets of 1?
   */
  function separable(candidates: number[]): boolean {
    inTrap.fill(false)
    for (let g = 0; g < guessCount; g++) {
      let collided = false
      collisionGen++
      const row = g * answerCount
      for (let i = 0; i < candidates.length; i++) {
        const pattern = patternTable[row + candidates[i]]
        if (collisionStamps[pattern] === collisionGen) {
          inTrap[i] = true
          inTrap[stampedBy[pattern]] = true
          collided = true
          break
        }
        collisionStamps[pattern] = collisionGen
        stampedBy[pattern] = i
      }
      if (!collided) {
        return true
      }
    }

    // every guess has a colliding candidate pair
    // the union of those candidates is a trap
    const trap: number[] = []
    for (let i = 0; i < candidates.length; i++) {
      if (inTrap[i]) {
        trap.push(candidates[i])
      }
    }
    trapsByFirst[trap[0]].push(trap)
    return false
  }

  // reuse one set of arrays for each tree level
  const levelOrderArrays = new Map<
    number,
    {
      guessScores: number[]
      patternCounts: number[]
      scoreStarts: number[]
      guessOrder: number[]
    }
  >()
  /**
   * order guesses using heuristic: minimize largest partition size.
   * ties keep guess id order.
   * guesses that don't split candidates are omitted.
   * entries after kept are stale.
   */

  function orderGuesses(
    candidates: number[],
    numGuesses: number
  ): { guessOrder: number[]; kept: number } {
    let orderArrays = levelOrderArrays.get(numGuesses)
    if (!orderArrays) {
      orderArrays = {
        guessScores: new Array<number>(guessCount).fill(0),
        patternCounts: new Array<number>(PATTERNS).fill(0),
        scoreStarts: new Array<number>(answerCount + 1).fill(0),
        guessOrder: new Array<number>(guessCount).fill(0),
      }
      levelOrderArrays.set(numGuesses, orderArrays)
    }
    const { guessScores, patternCounts, scoreStarts, guessOrder } = orderArrays
    const candidateCount = candidates.length

    // score each guess by its largest group, counting guesses per score
    scoreStarts.fill(0, 0, candidateCount + 1)
    for (let g = 0; g < guessCount; g++) {
      let largest = 0
      const row = g * answerCount
      for (let i = 0; i < candidateCount; i++) {
        const count = ++patternCounts[patternTable[row + candidates[i]]]
        if (count > largest) {
          largest = count
        }
      }
      // clear patterns
      for (let i = 0; i < candidateCount; i++) {
        patternCounts[patternTable[row + candidates[i]]] = 0
      }
      guessScores[g] = largest
      // scoreStarts currently stores score counts
      scoreStarts[largest]++
    }

    // counting sort: turn each score's count into its start position.
    // skip non-splitting case of score === candidateCount
    let kept = 0
    for (let score = 1; score < candidateCount; score++) {
      const count = scoreStarts[score]
      scoreStarts[score] = kept
      kept += count
    }
    for (let g = 0; g < guessCount; g++) {
      const score = guessScores[g]
      if (score < candidateCount) {
        guessOrder[scoreStarts[score]++] = g
      }
    }

    return { guessOrder, kept }
  }

  // is it solvable with partitioning strategy
  function splittable(candidates: number[], numGuesses: number): boolean {
    const { guessOrder, kept } = orderGuesses(candidates, numGuesses)
    // groups that earlier guesses left unsolvable in numGuesses - 1.
    // a superset of an unsolvable set is unsolvable too, so a guess that
    // keeps one of them together fails without searching
    const unsolvableGroups: number[][] = []
    for (let i = 0; i < kept; i++) {
      const g = guessOrder[i]
      if (unsolvableGroups.some(group => keepsTogether(g, group))) {
        continue
      }
      const result = guessSolves(g, candidates, numGuesses)
      if (result.solves) {
        return true
      }
      unsolvableGroups.push(result.unsolvableGroup)
    }
    return false
  }

  function solvable(candidates: number[], numGuesses: number): boolean {
    nodeVisits.set++
    const candidateCount = candidates.length
    if (numGuesses < 1 || candidateCount < 1) {
      throw new Error(
        `bad state: ${JSON.stringify({ numGuesses, candidateCount })}`
      )
    }

    if (candidateCount === 1) {
      return true
    }

    if (numGuesses === 1) {
      return false
    }

    if (numGuesses === 2 && candidateCount === 2) {
      return true
    }

    const setBounds = boundsFor(candidates)
    if (setBounds.unsolvableIn(numGuesses)) {
      return false
    }
    if (setBounds.solvableIn(numGuesses)) {
      return true
    }

    let solved: boolean
    if (numGuesses === 2 && containsTrap(candidates)) {
      computed.trap++
      solved = false
    } else if (numGuesses === 2) {
      computed.separable++
      solved = separable(candidates)
    } else {
      computed.splittable++
      solved = splittable(candidates, numGuesses)
    }
    if (solved) {
      setBounds.setSolvableIn(numGuesses)
    } else {
      setBounds.setUnsolvableIn(numGuesses)
    }
    return solved
  }

  function guessesNeeded(candidates: number[]) {
    let numGuesses = 1
    while (!solvable(candidates, numGuesses)) {
      numGuesses++
    }
    return numGuesses
  }

  /**
   * the adversary's response to a guess: the pattern it picks, and how many
   * more guesses the player then needs (0 when the guess is the answer)
   */
  function chooseResponse(
    guess: string,
    candidates: string[]
  ): { pattern: number; guessesLeft: number } {
    const options = partition(candidates.map(answerId), guessId(guess))

    // the guess is the only answer left. any other lone option is forced,
    // and the search below handles it
    if (options.length === 1 && options[0].pattern === ALL_GREEN) {
      return { pattern: ALL_GREEN, guessesLeft: 0 }
    }

    // heuristic for tie-breaker: assume biggest set is the hardest
    // also allows for fail-fast optimization
    const hardestFirst = options
      .filter(({ pattern }) => pattern !== ALL_GREEN)
      .sort((o1, o2) => o2.candidates.length - o1.candidates.length)

    let highestGuesses: number = 0
    let patternChoice: number | undefined = undefined

    for (const { candidates, pattern } of hardestFirst) {
      if (patternChoice !== undefined && solvable(candidates, highestGuesses)) {
        continue
      }
      const numGuesses = guessesNeeded(candidates)
      highestGuesses = numGuesses
      patternChoice = pattern
    }

    if (patternChoice === undefined) {
      throw new Error(`no pattern was chosen 🤔`)
    }

    if (patternChoice === ALL_GREEN) {
      throw new Error(
        `solution was chosen when multiple options were available 🤔`
      )
    }

    return { pattern: patternChoice, guessesLeft: highestGuesses }
  }

  function choosePattern(guess: string, answers: string[]): number {
    return chooseResponse(guess, answers).pattern
  }

  // the strategy contract: the response as a wordle pattern
  const respond: Respond = (guess, answers) =>
    decodePattern(choosePattern(guess, answers))

  return {
    guessWords,
    guessId,
    answerWords,
    answerId,
    patternTable,
    nodeVisits,
    computed,
    partition,
    orderGuesses,
    separable,
    splittable,
    solvable,
    guessesNeeded,
    chooseResponse,
    choosePattern,
    respond,
  }
}
