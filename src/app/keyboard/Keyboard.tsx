import { twMerge } from 'tailwind-merge'
import { alphabet, Guess, Letter } from '../../shared/rules'
import { KeyColor } from '../ui/colors'
import { BackspaceKey } from './BackspaceKey'
import { EnterKey } from './EnterKey'
import { LetterKey } from './LetterKey'

export function Keyboard(props: {
  guesses: Guess[]
  handleKey: (key: string) => void
  className?: string
}) {
  const keyColors = keyColorsFor(props.guesses)

  return (
    <div className={twMerge('flex flex-col gap-1', props.className)}>
      <div className="flex gap-1">
        {keysFromLetters('QWERTYUIOP', keyColors, props.handleKey)}
      </div>
      <div className="flex gap-1">
        <div className="flex-[0.5]" />
        {keysFromLetters('ASDFGHJKL', keyColors, props.handleKey)}
        <div className="flex-[0.5]" />
      </div>
      <div className="flex gap-1">
        <EnterKey onClick={() => props.handleKey('Enter')} />
        {keysFromLetters('ZXCVBNM', keyColors, props.handleKey)}
        <BackspaceKey onClick={() => props.handleKey('Backspace')} />
      </div>
    </div>
  )
}

function keysFromLetters(
  letters: string,
  keyColors: Record<string, KeyColor>,
  handleKey: (key: string) => void
) {
  return (letters.split('') as Letter[]).map(letter => (
    <LetterKey
      letter={letter}
      color={keyColors[letter]}
      key={letter}
      onClick={() => handleKey(letter)}
    />
  ))
}

const colorPriority: KeyColor[] = ['unused', 'grey', 'yellow', 'green']

// each key shows the best color its letter has received in any guess
function keyColorsFor(guesses: Guess[]) {
  const keyColors: Record<string, KeyColor> = Object.fromEntries(
    alphabet.map(letter => [letter, 'unused'])
  )
  for (const { word, pattern } of guesses) {
    pattern.forEach((color, index) => {
      const letter = word[index]
      if (
        colorPriority.indexOf(color) > colorPriority.indexOf(keyColors[letter])
      ) {
        keyColors[letter] = color
      }
    })
  }
  return keyColors
}
