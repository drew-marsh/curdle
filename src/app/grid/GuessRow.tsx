import { Guess } from '../../shared/rules'
import { LetterCard } from '../ui/LetterCard'

export function GuessRow(props: { guess: Guess }) {
  const { word, pattern } = props.guess
  return (
    <div className="flex content-center space-x-1">
      {pattern.map((color, index) => (
        <LetterCard letter={word[index]} color={color} key={index} />
      ))}
    </div>
  )
}
