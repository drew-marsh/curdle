import { LetterCard } from '../ui/LetterCard'
import { Game } from '../hooks'
import type { Strategy } from '../../shared/solver'

export function Win(props: { game: Game }) {
  const { game } = props
  const numGuesses = game.guesses.length
  const guessesColor = getWinTileColor(numGuesses, game.strategy)
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-1">
        <p className="text-center text-2xl">You won in</p>
        <LetterCard
          color={guessesColor}
          letter={`${numGuesses}`}
          className="text-base"
        />
        <p className="text-center text-2xl">guesses!</p>
      </div>
      <button
        onClick={game.reset}
        className="rounded-md bg-green-700 px-2 py-1 text-white"
      >
        Play Again
      </button>
    </div>
  )
}

function getWinTileColor(numGuesses: number, strategy: Strategy) {
  if (strategy === 'hurdle') {
    if (numGuesses === 5) {
      return 'green'
    }
    if (numGuesses === 6) {
      return 'yellow'
    }
    return 'grey'
  }
  if (numGuesses === 4) {
    return 'green'
  }
  if (numGuesses === 5) {
    return 'yellow'
  }
  return 'grey'
}
