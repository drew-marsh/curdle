# hurdle

The hurdle adversary, a minimax search. Given a guess and the answers still possible, it picks
the pattern that leaves the player the most guesses to go.

## Naming Conventions

Words and ids are kept apart by name. An id is a word's index in its list, and
most of the search works on ids.

| Name             | Meaning                                                  |
| ---------------- | -------------------------------------------------------- |
| `guessWords`     | the guess list                                           |
| `answerWords`    | the answer list                                          |
| `guess`          | a guess word, e.g. `'CRANE'`                             |
| `answer`         | an answer word                                           |
| `g`              | a guess id, an index into `guessWords`                   |
| `a`              | an answer id, an index into `answerWords`                |
| `candidates`     | the answer ids still possible, as a `number[]`           |
| `guessCount`     | `guessWords.length`                                      |
| `answerCount`    | `answerWords.length`                                     |
| `candidateCount` | `candidates.length`                                      |
| `guessId`        | looks up a guess word's id (`answerId` for answer words) |

## Precomputed response table

The solution to the first word is precomputed.
It lives in [hurdle-first-response](src/shared/hurdle-first-response.ts).
If the algo changes, regenerate this with `npm run precompute`.
It takes several hours.

## License

The code is under the [MIT license](LICENSE). The word lists in
[rules](src/shared/rules.ts) come from [Wordle](https://www.nytimes.com/games/wordle)
and aren't covered by it.
