import { LetterCard } from '../ui/LetterCard'
import { games } from '../games'
import { Game } from '../hooks'

export function Win(props: { game: Game }) {
  const { game } = props
  const numGuesses = game.guesses.length
  const guessesColor = getWinTileColor(
    numGuesses,
    games[game.strategy].fewestGuesses
  )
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

function getWinTileColor(numGuesses: number, fewestGuesses: number) {
  if (numGuesses === fewestGuesses) {
    return 'green'
  }
  if (numGuesses === fewestGuesses + 1) {
    return 'yellow'
  }
  return 'grey'
}
