import React, { useState } from 'react'
import { twMerge } from 'tailwind-merge'
import { Info } from './Info'
import { Game } from '../hooks'
import { useTheme } from '../theme'
import { DarkModeOutlined, HelpOutline, LightModeOutlined } from '../ui/icons'
import type { Strategy } from '../../shared/solver'

type HeaderProps = {
  game: Game
}

export function Header(props: HeaderProps) {
  const { game } = props

  const [dialogVisible, setDialogVisible] = useState(false)
  const { theme, toggleTheme } = useTheme()

  const otherStrategy = game.strategy === 'curdle' ? 'Hurdle' : 'Curdle'
  const modeLetter = game.strategy === 'hurdle' ? 'H' : 'C'
  const otherTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="sticky top-0 z-10 bg-white pt-4 dark:bg-neutral-900">
      <Info
        visible={dialogVisible}
        setVisible={setDialogVisible}
        strategy={game.strategy}
      />
      <div className="flex items-start justify-between px-4 pb-3">
        <button
          className={iconClasses}
          aria-label="About"
          title="About"
          onClick={clickHandler(() => setDialogVisible(true))}
        >
          <HelpOutline width={24} height={24} />
        </button>
        <div className="flex gap-1">
          {game.canToggleStrategy ? (
            <HeaderButton
              letter={modeLetter}
              caption="mode"
              label={`Switch to ${otherStrategy}`}
              onClick={game.toggleStrategy}
            />
          ) : (
            <HeaderLetter letter={modeLetter} />
          )}
          <HeaderButton
            letter="U"
            caption="undo"
            label="Undo (←)"
            onClick={game.undo}
          />
          <HeaderButton
            letter="R"
            caption="redo"
            label="Redo (→)"
            onClick={game.redo}
          />
          <HeaderButton
            letter="D"
            caption="dev"
            label="Curdle on GitHub"
            href="https://github.com/drew-marsh/curdle"
          />
          <HeaderLetter letter="L" />
          <HeaderLetter letter="E" />
        </div>
        {/* shows the theme it switches to */}
        <button
          className={iconClasses}
          aria-label={`Switch to ${otherTheme} mode`}
          title={`Switch to ${otherTheme} mode`}
          onClick={clickHandler(toggleTheme)}
        >
          {otherTheme === 'dark' ? (
            <DarkModeOutlined width={24} height={24} />
          ) : (
            <LightModeOutlined width={24} height={24} />
          )}
        </button>
      </div>
      <ModeDivider strategy={game.strategy} />
    </header>
  )
}

// the full-width line under the header, labelled with the current mode
function ModeDivider(props: { strategy: Strategy }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
      <span className="font-sans text-[10px] leading-3 font-medium tracking-widest text-slate-400 uppercase dark:text-slate-500">
        {props.strategy} mode
      </span>
      <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
    </div>
  )
}

// the about and theme icons either side of the letters, as tall as a tile
const iconClasses =
  'flex h-8 w-8 items-center justify-center text-slate-700 hover:opacity-70 dark:text-slate-300'

const tileClasses =
  'flex h-8 w-8 items-center justify-center rounded-md border-2 border-slate-700 font-sans text-lg font-bold text-slate-700 dark:border-slate-300 dark:text-slate-300'

// a plain letter, with an empty caption line so it lines up with the buttons
function HeaderLetter(props: { letter: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className={tileClasses}>{props.letter}</span>
      <Caption text="" />
    </div>
  )
}

const buttonClasses = 'group flex w-8 flex-col items-center'

// a letter that's also a button (or a link): shaded like a key, labelled
// underneath
function HeaderButton(
  props: {
    letter: string
    caption: string
    label: string
  } & ({ onClick: () => void } | { href: string })
) {
  const content = (
    <>
      <span
        className={twMerge(
          tileClasses,
          'bg-slate-100 shadow-[0_2px_0_var(--color-slate-700)] group-hover:bg-slate-200 group-active:translate-y-0.5 group-active:shadow-none dark:bg-slate-800 dark:shadow-[0_2px_0_var(--color-slate-300)] dark:group-hover:bg-slate-700'
        )}
      >
        {props.letter}
      </span>
      <Caption text={props.caption} />
    </>
  )
  if ('href' in props) {
    return (
      <a
        className={buttonClasses}
        aria-label={props.label}
        title={props.label}
        href={props.href}
        target="_blank"
        rel="noreferrer"
      >
        {content}
      </a>
    )
  }
  return (
    <button
      className={buttonClasses}
      aria-label={props.label}
      title={props.label}
      onClick={clickHandler(props.onClick)}
    >
      {content}
    </button>
  )
}

function Caption(props: { text: string }) {
  return (
    <span className="mt-1 h-3 font-sans text-[10px] leading-3 font-medium tracking-wide whitespace-nowrap text-slate-500 uppercase dark:text-slate-400">
      {props.text}
    </span>
  )
}

function clickHandler(fn: () => void) {
  return (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.currentTarget.blur()
    fn()
  }
}
