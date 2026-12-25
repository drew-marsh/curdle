import { type ComponentType, type ReactNode, useEffect, useRef } from 'react'
import type { Strategy } from '../../shared/solver'
import { games } from '../games'

const POST_URL = 'https://drewmarshall.dev/posts/curdle/'
const ABSURDLE_URL = 'https://qntm.org/files/absurdle/absurdle.html'

const contents: Record<Strategy, ComponentType> = {
  curdle: CurdleContent,
  hurdle: HurdleContent,
}

export function Info(props: {
  visible: boolean
  setVisible: (v: boolean) => void
  strategy: Strategy
}) {
  const { ref, backRef, hide } = useInfo(props.visible, props.setVisible)
  const Content = contents[props.strategy]
  return (
    <dialog
      ref={ref}
      className="m-auto max-w-[430px] rounded-lg bg-white p-7 text-black dark:bg-neutral-800 dark:text-neutral-100 dark:backdrop:bg-black/60"
    >
      <Content />
      <div className="flex justify-end">
        <button
          ref={backRef}
          onClick={hide}
          className="rounded-md bg-neutral-300 p-2 font-bold active:bg-neutral-500 dark:bg-neutral-500 dark:active:bg-neutral-700"
        >
          Back to {games[props.strategy].verb}
        </button>
      </div>
    </dialog>
  )
}

function useInfo(visible: boolean, setVisible: (v: boolean) => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (visible) {
      ref.current?.showModal()
      // not the first link, which showModal focuses
      backRef.current?.focus()
    }
  }, [visible])

  function hide() {
    ref.current?.close()
    setVisible(false)
  }

  return { ref, backRef, hide }
}

// plain text when there's no href
function Link(props: { href?: string; children: ReactNode }) {
  if (!props.href) return props.children
  return (
    <a
      href={props.href}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-blue-700 underline hover:opacity-70 dark:text-blue-300"
    >
      {props.children}
    </a>
  )
}

function PostLink() {
  return (
    <p>
      Read about <Link href={POST_URL}>how I made it</Link>.
    </p>
  )
}

function CurdleContent() {
  return (
    <div>
      <h1 className="text-xl font-bold">Welcome to Curdle</h1>
      <br />
      <p>The Wordle that doesn't want you to win.</p>
      <br />
      <p>
        Instead of picking an answer at the start and sticking with it, Curdle
        waits for you to guess and works against you to the end. It's just{' '}
        <i>barely</i> possible to solve in four guesses.
      </p>
      <br />
      <p>
        Not hard enough? Try{' '}
        <Link href={import.meta.env.VITE_HURDLE_URL}>Hurdle</Link>!
      </p>
      <br />
      <p>
        Credit to qntm for coming up with it first:{' '}
        <Link href={ABSURDLE_URL}>Absurdle</Link>
      </p>
      <br />
      <PostLink />
      <br />
    </div>
  )
}

function HurdleContent() {
  return (
    <div>
      <h1 className="text-xl font-bold">Welcome to Hurdle</h1>
      <br />
      <p>
        The Wordle that <i>really</i> doesn't want you to win.
      </p>
      <br />
      <p>
        The Hurdle adversary will drag out the game as long as is mathematically
        possible. This one cannot be solved in under five guesses. If you want a
        challenge, try starting with SUSUS.
      </p>
      <br />
      <p>
        Too hard? Go back to{' '}
        <Link href={import.meta.env.VITE_CURDLE_URL}>Curdle</Link>.
      </p>
      <br />
      <PostLink />
      <br />
      <p>Happy Hurdling</p>
      <br />
    </div>
  )
}
