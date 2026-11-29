import { HelpOutline } from '../ui/icons'
import React, { useState } from 'react'
import { LetterCard } from '../ui/LetterCard'
import { Info } from './Info'
import { twMerge } from 'tailwind-merge'
import { Game } from '../hooks'
import type { Strategy } from '../../shared/solver'

type HeaderProps = {
  game: Game
}

export function Header(props: HeaderProps) {
  const { game } = props

  const [dialogVisible, setDialogVisible] = useState(false)

  const { topRight, bottomLeft } = marginText(game.strategy)

  return (
    <div className={'flex justify-between pb-6'}>
      <Info
        visible={dialogVisible}
        setVisible={setDialogVisible}
        strategy={game.strategy}
      />
      <button
        className="flex w-5 items-start justify-start py-1"
        onClick={clickHandler(() => setDialogVisible(true))}
      >
        <HelpOutline width={24} height={15} className="text-red-900" />
      </button>
      <div className="flex-col">
        <div className="flex">
          <div className="h-4 w-1/2" />
          <p className="ml-2 flex w-1/2 items-end text-left font-sans text-xs font-bold text-red-900">
            {topRight.text}
          </p>
        </div>
        <div className="flex space-x-1">
          <FirstLetterCard {...game} />
          <button onClick={clickHandler(game.undo)}>
            <LetterCard color="black" letter="U" />
          </button>
          <button onClick={clickHandler(game.redo)}>
            <LetterCard color="red" letter="R" />
          </button>
          <LetterCard color="black" letter="D" />
          <LetterCard color="red" letter="L" />
          <LetterCard color="black" letter="E" />
        </div>
        <div className="flex">
          <p
            className={twMerge(
              'mr-2 w-1/2 text-xs font-bold',
              bottomLeft.alignment
            )}
          >
            {bottomLeft.text}
          </p>
          <div className="w-1/2" />
        </div>
      </div>
      <div className="w-5" />
    </div>
  )
}

function FirstLetterCard(game: Game) {
  const card = (
    <LetterCard color="red" letter={game.strategy === 'hurdle' ? 'H' : 'C'} />
  )
  if (!game.canToggleStrategy) {
    return card
  }
  return <button onClick={clickHandler(game.toggleStrategy)}>{card}</button>
}

function marginText(strategy: Strategy) {
  if (strategy === 'curdle') {
    return {
      topRight: { text: 'wor' },
      bottomLeft: { text: 'sed', alignment: 'text-right' },
    }
  }
  return {
    topRight: { text: ' ' },
    bottomLeft: { text: 'ard mode', alignment: 'text-left' },
  }
}

function clickHandler(fn: () => void) {
  return (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.currentTarget.blur()
    fn()
  }
}
