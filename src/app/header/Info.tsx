import { useEffect, useRef } from 'react'
import type { Strategy } from '../../shared/solver'

export function Info(props: {
  visible: boolean
  setVisible: (v: boolean) => void
  strategy: Strategy
}) {
  const { ref, hide } = useInfo(props.visible, props.setVisible)
  return (
    <dialog
      ref={ref}
      className="m-auto max-w-[430px] rounded-lg bg-white p-7 text-black dark:bg-neutral-800 dark:text-neutral-100 dark:backdrop:bg-black/60"
    >
      {props.strategy === 'hurdle' ? <HurdleContent /> : <CurdleContent />}
      <div className="flex justify-end">
        <button
          onClick={hide}
          className="rounded-md bg-neutral-300 p-2 font-bold active:bg-neutral-500 dark:bg-neutral-500 dark:active:bg-neutral-700"
        >
          Back to {props.strategy === 'hurdle' ? 'Hurdling' : 'Curdling'}
        </button>
      </div>
    </dialog>
  )
}

function useInfo(visible: boolean, setVisible: (v: boolean) => void) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (visible) {
      ref.current?.showModal()
    }
  }, [visible])

  function hide() {
    ref.current?.close()
    setVisible(false)
  }

  return { ref, hide }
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
      <p>If Curdle isn't hard enough for you, try Hurdle mode!</p>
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
      <p>Happy Hurdling</p>
      <br />
    </div>
  )
}
