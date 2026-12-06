import { twMerge } from 'tailwind-merge'
import { Game } from '../hooks'
import { EntryRow } from './EntryRow'
import { GuessRow } from './GuessRow'

export function GameGrid(props: { game: Game; className?: string }) {
  const { guesses, entry, win, thinking } = props.game
  const numSkeletons = 6 - guesses.length - (win ? 0 : 1)

  return (
    <div className={twMerge('flex flex-col gap-1', props.className)}>
      {guesses.map((guess, index) => (
        <GuessRow guess={guess} key={index} />
      ))}
      {!win && <EntryRow entry={entry} thinking={thinking} />}
      {numSkeletons > 0 &&
        Array(numSkeletons)
          .fill(undefined)
          .map((_, index) => <EntryRow key={index} entry="" />)}
    </div>
  )
}
