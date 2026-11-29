import { useEffect, useRef } from 'react'
import { LetterCard } from '../ui/LetterCard'
import type { Strategy } from '../../shared/solver'

export function Info(props: {
  visible: boolean
  setVisible: (v: boolean) => void
  strategy: Strategy
}) {
  const { ref, hide } = useInfo(props.visible, props.setVisible)
  return (
    <dialog ref={ref} className="max-w-[430px] rounded-lg p-7">
      {props.strategy === 'hurdle' ? <HurdleContent /> : <CurdleContent />}
      <div className="flex justify-end">
        <button
          onClick={hide}
          className="rounded-md bg-neutral-300 p-2 font-bold active:bg-neutral-500"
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
      <h1 className="text-xl font-bold">Welcome to Curdle.</h1>
      <br />
      <p>
        Curdle is Wordle that doesn't want you to win. Instead of picking an
        answer at the start and sticking with it, Curdle waits for you to guess
        and works against you to the bitter end.
      </p>
      <br />
      <div>
        If you see the green number tile{' '}
        <div className="inline-block">
          <LetterCard letter="?" color="green" fontSize="text-base" />
        </div>{' '}
        then you've solved the Curdle in the fewest possible guesses!
      </div>
      <br />
      <p>Happy Curdling!</p>
      <br />
    </div>
  )
}

function HurdleContent() {
  return (
    <div>
      <h1 className="text-xl font-bold">Welcome to Hurdle.</h1>
      <br />
      <p>
        Curdle walked so Hurdle could run. The Hurdle adversary will drag out
        the game as long as is mathematically possible
      </p>
      <br />
      <div>
        If you see the green number tile{' '}
        <div className="inline-block">
          <LetterCard letter="?" color="green" fontSize="text-base" />
        </div>{' '}
        then you've found an optimal solution!
      </div>
      <br />
      <p>Happy Hurdling!</p>
      <br />
    </div>
  )
}
