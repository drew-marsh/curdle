import { twMerge } from 'tailwind-merge'
import { CardColor, cardColors } from './colors'

export function LetterCard(props: {
  letter?: string
  color: CardColor
  className?: string
}) {
  const { bg, text } = cardColors[props.color]
  return (
    <div
      className={twMerge(
        'flex size-[1.5em] items-center justify-center rounded-md border text-3xl',
        bg,
        text,
        props.className
      )}
    >
      {props.letter}
    </div>
  )
}
