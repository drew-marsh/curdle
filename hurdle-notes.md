# algorithm

```
partition(answerSet, guess) : {pattern, set} {
  foreach answer of answerSet, find pattern for answer/guess.
  group by pattern
}

guessSolves(guess, answerSet, numGuesses){
  partition answerSet -> nextAnswerSets
  solves = nextAnswerSets.every(set => solvable(set, numGuesses - 1))
}

solvable(answerSet, numGuesses){
  numGuesses = 0 ? false
  |answerSet| = 1 ? true

  solvable = guesses.any(guessSolves)
}

guessesNeeded(set){
  numGuesses = 1
  while(!solvable(set, numGuesses)){
    numGuesses++
  }
}

choosePattern(answerSet, guess) : Pattern {
  partition answerSet by pattern for guess
  foreach {pattern, set} {
    guessesNeeded(set)
  } return pattern w/max guesses
}
```

# nodes:

(GP)^D
= 6e32 (600 nonillion)

# constants

G - 15_000

A - 2000

P - 243 possible patterns

D - 5 max guesses solved elsewhere

G\*A = 34M guess-answer patterns

# log

## 1

- worked out naive algo.
- Most time will likely be spent in partition function.
- benchmarked partition @ 1.8ms / guess for all answers
- nodes to visit: (PG)^D = 6e32
- total time: 36 sextillion years (yes really)

## 2

- goal: precompute all patterns (obvious improvement)
- 34M patterns
- pattern is array - 5 strings up to 6 chars each = 30 bytes
- 850 MB
- size problem. solution: encode
- pattern can encode as 5-digit base 3, max 243 conveniently fits in 1 byte
- 34MB
- save pattern as #
- create pattern table indexed by answerId\*numGuessWords + guessId
- 10s for whole answer/guess list
- store as file for now
- new bench for partition: 1.8 -> .04 ms
- estimated time: 800 quintillion years (much faster)

## 3

- naive implementation
- ideas:
  - choosePattern:
    - sort options by heuristic (bucket size?) for likely early find & tie-breaker
    - fail fast on other options when solvable(maxGuesses)
  - solvable:
    - failfast: set 2, guesses 2
    - failfast: separable, guesses 2
    - sort guesses? not sure if there's a good heuristic
  - partition:
    - map seems expensive
  - count node visits

## 4

- optimize choosePattern a bit.
- count node visits & run some benchmarks:

| set                      | size | guesses |   time | guess nodes |   set nodes |
| ------------------------ | ---: | ------: | -----: | ----------: | ----------: |
| \_ATCH                   |    7 |       3 |  0.10s |     135,480 |      90,116 |
| \_IGHT                   |    9 |       3 |  1.03s |   2,254,212 |   2,656,156 |
| \_IGHT + \_OUND          |   17 |       3 | 18.91s |  49,121,167 |  58,407,756 |
| \_IGHT + \_OUND + \_ATCH |   24 |       4 | 87.94s | 224,240,990 | 269,853,396 |

## 5

- add optimization: if 2 guesses, 2 answers, solvable
  - only makes .0001% difference in bench script node visits. expected more
- add separable function
  - to solve in 2, there must be a guess that separates the answer set into subsets of 1
  - could be a big win because it removes a layer of partitioning from the tree
  - hopefully this is more efficient than splitting
  - hopefully this saves more node visits than the last idea
  - iterate through answers, look up pattern, stop at first collision
  - use generation counter to avoid allocating
  - result: separable benchmarks at 20-30x faster than solvable in 2

| set                      | size | guesses | time  | guess nodes | set nodes |
| ------------------------ | ---- | ------- | ----- | ----------- | --------- |
| \_ATCH                   | 7    | 3       | 0.00s | 12          | 21        |
| \_IGHT                   | 9    | 3       | 0.04s | 171         | 224       |
| \_IGHT + \_OUND          | 17   | 3       | 0.78s | 3,302       | 4,854     |
| \_IGHT + \_OUND + \_ATCH | 24   | 4       | 3.45s | 15,047      | 22,790    |

WOW time for new benchmarks

| set              | size | guesses |  time | guess nodes | set nodes |
| ---------------- | ---: | ------: | ----: | ----------: | --------: |
| \_ATCH           |    7 |       3 | 0.01s |          12 |        21 |
| families of 6+   |   80 |       4 | 4.06s |      16,392 |    22,609 |
| every 5th answer |  462 |       4 | 6.39s |      15,036 |    30,777 |

- every 2nd answer comes in @ 250s
- good progress!

## 6

- a poor guess QAJAQ leaves an answer set over half the table - so we're looking at 10s of minutes for response time
- a good guess, CRANE has largest group around 263 answers
- will be less random than 'every 5th answer' but might still be reasonable to benchmark now

| choosePattern | answers | pattern | left |   time | guess nodes | set nodes |
| ------------- | ------: | ------: | ---: | -----: | ----------: | --------: |
| CRANE         |    2309 |       9 |  133 | 83.77s |     219,783 |   374,350 |

- added group-sorting optimization in choosePattern:

| choosePattern | answers | pattern | left |   time | guess nodes | set nodes |
| ------------- | ------: | ------: | ---: | -----: | ----------: | --------: |
| CRANE         |    2309 |       0 |  263 | 52.82s |     151,897 |   247,868 |

## 7

- order guesses
- reasoning:
  - splittable returns on first solvable guess
  - try likely guesses first
- strategy:
  - use curdle heuristic - minimize size of the largest partition
- naive implementation benchmarks @ 200ms
- it slows down response overall but drastically reduces number of nodes
- so, worth pursuing

| choosePattern | answers | pattern | left |    time | guess nodes | set nodes |
| ------------- | ------: | ------: | ---: | ------: | ----------: | --------: |
| CRANE         |    2309 |       0 |  263 | 114.54s |      15,410 |    26,389 |

## 8

- optimize orderGuesses
- reuse arrays to avoid allocating: down to 8ms

choosePattern answers pattern left time guess nodes set nodes
CRANE 2309 0 263 8.12s 15,416 26,404

- 8s is getting close to usable! I tested a slow guess, QAJAQ, which still took 200s
- added cpu profiling. hot paths found:
  - separable
    - pretty optimized already but this is the hottest path
    - order guesses to detect likely separators early
  - orderGuesses
    - avoid nlogn sort - could use O(n) counting sort
    - filter non-splitting guesses at this stage
  - lookupPattern
    - easy win here - inline the table lookup
- other ideas:
  - make pattern table guess-major. many steps scan per-guess so keep that memory close together
  - memoize answer sets' solvability lower bounds to avoid recomputing
  - in guessSolves try large groups first - the likeliest to fail
- it's now viable to precompute all first guess responses which is probably the biggest optimization
- are _all_ guesses solvable in 5?

## 9

- index the pattern table guess-major answer-minor
- should bring patterns accessed in order closer together
- 8s down to 7.4s
- removed unnecessary index calculation function on the hot path - down to 7.1

## 10

- memoize lower solvability bound for candidate set
- with guessesNeeded(), the tree is walked to depth 1, and if it's unsolvable it walks to depth 2 etc
- this revisits the shallow layers, recomputing nodes
- different nodes will also end up with the same candidate sets to compute.
- remember computed candidate set solvabilities so the work does not have to be redone
- 4.5s
- bounds map ends up with 4000 entries, about 1MB

## 11

- orderGuesses is a good candidate for an O(n) counting sort
- scores only go as high as 243, so they are a good basis for use as an array index
- also use ordering step as an earlier opportunity to filter out guesses that don't progress the game
- 2.1s

## 12

- when checking guessSolves, order candidate sets to test largest first
- using same heuristic as everywhere
- 1.6s
- profile for good guess:
  - 60% separable
  - 40% orderGuesses
- for bad guess:
  - 90% separable
  - 10% orderGuess

## 13

- precompute first moves
- use node. allow for a bounds memo & pattern table shared between worker threads
- took 1.5 hours using 20 threads
- interesting results:
  - _all_ starting guesses are solvable in exactly 5 guesses
  - slowest guess: SUSUS
  - guess w/ biggest pool: XVIII (1549). why is that even allowed?
  - guess w/ smallest pool: olate (160)
  - only two guesses yield different results from the curdle algorithm: CRYNE and YRENT
    - this suggests that the curdle algo is a good heuristic for fail-fasts

## 14

- new benchmarks.
- since first guess is now precomputed & instantaneous the second guess is what's relevant

guesses answers pattern left needed time guess nodes set nodes
OLATE/PIRNS 160 0 10 3 0.05s 32 184
HOUSE/ADIEU 324 55 42 4 0.70s 14,753 15,044
GHOST/AUDIO 585 1 133 4 2.06s 14,851 15,457

- it looks like most good guesses come in under .1s
- some reasonable guesses have a 6-guess solution
- these ones take 1-2s to solve

## 15

- add hurdle strategy to client
- use web worker to avoid blocking main thread
- start building full pattern table on page load
- solve locally when possible - curdle mode or precomputed first guesses

## 16

- count sets computed for the first time (memo misses), split by separable and splittable
- set nodes include memo hits and trivial sets, which are cheap, so node counts overstate savings from deduplicating work the memo already skips
- e.g. skipping guesses that split the candidates the same way cut guess nodes 14,851 → 8,009 on GHOST/AUDIO, but computed sets stayed at 3,693 / 150 and time got slightly worse

guesses answers pattern left needed time guess nodes set nodes separable splittable
OLATE/PIRNS 160 0 10 3 0.04s 32 184 1 32
HOUSE/ADIEU 324 55 42 4 0.53s 14,753 15,044 1,379 73
GHOST/AUDIO 585 1 133 4 1.61s 14,851 15,457 3,693 150

## 17

- superset pruning: a superset of an unsolvable set is unsolvable too
- allows splittable to skip many branches
- removed an optimization from guessSolves, where a non-splitting guess was an early return
  - since those are removed in orderGuesses now it was unreachable anyway

guesses answers pattern left needed time guess nodes set nodes separable splittable
OLATE/PIRNS 160 0 10 3 0.05s 32 184 1 32
HOUSE/ADIEU 324 55 42 4 0.29s 423 714 363 73
GHOST/AUDIO 585 1 133 4 0.49s 758 1,351 627 150
XVIII/QAJAQ 1549 0 816 4 1.91s 2,524 3,718 2,424 185

## 18

- trap memo
- separable is dominating cpu time
- during separable, we can identify a set of candidates that are not separable by any guess - a 'trap'
- any set containing the trap is unseparable
- decent gains here but we may have reached the point where the complexity is not worth the performance
- getting into the weeds

guesses answers pattern left needed time guess nodes set nodes trap separable splittable
OLATE/PIRNS 160 0 10 3 0.04s 32 184 0 1 32
HOUSE/ADIEU 324 55 42 4 0.15s 423 714 199 164 73
GHOST/AUDIO 585 1 133 4 0.36s 758 1,351 242 385 150
XVIII/QAJAQ 1549 0 816 4 1.11s 2,524 3,718 1,509 915 185

## 19

- let's see how fast we can get the pattern table build - currently a problematic 10s
- runs for the whole table once on load, so player must wait
- patternOf is called 34M times so there's obvious room for improvement
- simple optimizations (remove optimization, precompute Math.pow values) bring it to 2s
- (many hours & claude conversations later)
  - replaced all unnecessary loops & ifs with fancy bit operations.
  - eliminated redundant letter position lookups
  - down to 0.04s

## 20

- prevent the bounds memo from overflowing
- memo now rolls over in two generations of 100k entries
