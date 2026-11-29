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

## Precomputed Pattern table

Hurdle builds a table mapping every guess & answer to their pattern.
This is expensive so a precomputed pattern table is available to speed up some node scripts.
The developer must generate the table:

```sh
npm run generate:table
```

`npm run bench:hurdle` and `npm run profile` both load the table this way, so
generate it before running them.

Regenerate the table if it changes

## Precomputed response table

The solution to the first word is precomputed.
It lives in [hurdle-first-response](src/shared/hurdle-first-response.ts).
If the algo changes, regenerate this with `npm run precompute`.
It takes several hours.
