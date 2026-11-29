// the curdle adversary: answer each guess with the pattern that leaves the
// most answers possible
import { type Pattern, type Respond, wordlePattern } from './rules'

const allGreen = 'green,green,green,green,green'

// the pattern shared by the most answers, avoiding a win while there's a
// choice
export const choosePattern: Respond = (word, answers) => {
  const groupSizes = new Map<string, number>()
  for (const answer of answers) {
    const pattern = wordlePattern(word, answer).join()
    groupSizes.set(pattern, (groupSizes.get(pattern) ?? 0) + 1)
  }
  if (groupSizes.size > 1) {
    groupSizes.delete(allGreen)
  }

  let best: string | undefined
  let bestSize = 0
  for (const [pattern, size] of groupSizes) {
    if (size > bestSize) {
      best = pattern
      bestSize = size
    }
  }
  if (best === undefined) {
    throw new Error('No pattern could be determined 🤔')
  }
  return best.split(',') as Pattern
}
