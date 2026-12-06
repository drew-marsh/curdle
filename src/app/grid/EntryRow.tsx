import { twMerge } from 'tailwind-merge'
import { CardColor } from '../ui/colors'
import { LetterCard } from '../ui/LetterCard'
import { guessWords } from '../../shared/rules'

// pulses while thinking: the guess is submitted and its pattern is on the way
export function EntryRow(props: { entry: string; thinking?: boolean }) {
  const color = getColor(props.entry)
  return (
    <div className={twMerge('flex gap-1', props.thinking && 'animate-pulse')}>
      {Array.from({ length: 5 }, (_, index) => (
        <LetterCard letter={props.entry[index]} color={color} key={index} />
      ))}
    </div>
  )
}

function getColor(entry: string): CardColor {
  return guessWords.some(word => word.startsWith(entry)) ? 'blank' : 'invalid'
}
