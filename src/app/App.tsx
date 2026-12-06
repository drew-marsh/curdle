import { GameGrid } from './grid/GameGrid'
import { Keyboard } from './keyboard/Keyboard'
import { Header } from './header/Header'
import { Win } from './header/Win'
import { getKeyHandler, useGame, useKeyDownListener } from './hooks'

function App() {
  const game = useGame()

  useKeyDownListener(game)

  return (
    <div className="flex h-dvh flex-col">
      <Header game={game} />
      <main className="flex min-h-0 flex-1 justify-center sm:items-center">
        <div className="flex w-full max-w-[430px] flex-col items-center justify-between sm:justify-start sm:gap-4">
          <GameGrid game={game} className="p-2" />
          {game.win && <Win game={game} />}
          <Keyboard
            guesses={game.guesses}
            handleKey={getKeyHandler(game)}
            className="self-stretch p-2 pb-4"
          />
        </div>
      </main>
    </div>
  )
}

export default App
