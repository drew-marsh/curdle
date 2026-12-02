import { GameGrid } from './grid/GameGrid'
import { Keyboard } from './keyboard/Keyboard'
import { Header } from './header/Header'
import { Win } from './header/Win'
import { getKeyHandler, useGame, useKeyDownListener } from './hooks'

function App() {
  const game = useGame()

  useKeyDownListener(game)

  return (
    <div className="flex h-dvh items-center justify-center">
      <div className="flex h-dvh w-full max-w-[430px] flex-col sm:h-auto">
        <Header game={game} />
        <div className="flex h-full flex-col items-center justify-between sm:h-auto sm:justify-start sm:gap-4">
          <GameGrid game={game} />
          {game.win && <Win game={game} />}
          <Keyboard guesses={game.guesses} handleKey={getKeyHandler(game)} />
        </div>
      </div>
    </div>
  )
}

export default App
